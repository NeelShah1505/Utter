// commands.rs — All Tauri IPC commands.
//
// Full pipeline (Phase 2):
//   start_dictation → open mic → feed audio → buffer samples
//   stop_dictation  → drop mic → engine.end_session() → cleanup → insert_text → emit event
//
// The engine is initialised lazily on first start_dictation call.

use crate::{
    cleanup,
    engine::{AsrEngine, EngineConfig, EngineError, EngineKind},
    error::{AppError, Result},
    insert, mic,
    settings::{self, Settings},
    state::{SharedState, Status},
};
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use tauri::{AppHandle, Emitter, Manager, State};

// ---------------------------------------------------------------------------
// Dictation control
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Core dictation logic (public so hotkey/mod.rs can call directly)
// ---------------------------------------------------------------------------

/// Core logic for starting dictation.
/// Called by both the IPC command and the hotkey handler.
pub async fn start_dictation_impl(app: &AppHandle, state: &SharedState) -> Result<()> {
    let (current_status, engine, settings) = {
        let locked = crate::state::unpoison(state.lock());
        (
            locked.status.clone(),
            locked.engine.clone(),
            locked.settings.clone(),
        )
    };

    match current_status {
        Status::Listening | Status::Transcribing => return Ok(()),
        _ => {}
    }

    // Initialise engine lazily on first use.
    let engine: Arc<dyn AsrEngine> = match engine {
        Some(e) => e,
        None => {
            // Dictionary words become the engine's recognition bias (whisper
            // initial_prompt), so proper nouns/code terms are heard correctly.
            let prompt_hint = dictionary_hint(&settings.dictionary);
            let config = EngineConfig {
                model_path: settings.model_path.clone(),
                prompt_hint,
            };
            let arc = match crate::engine::create_engine(settings.engine, &config) {
                Ok(e) => e,
                // Whisper selected but no model yet: fall back to Apple on-device
                // so dictation still works on first run, and tell the user how to
                // get the higher-accuracy engine. Only on macOS, where Apple exists.
                Err(e) if settings.engine == EngineKind::Whisper && cfg!(target_os = "macos") => {
                    log::warn!("whisper unavailable ({e}); falling back to Apple on-device");
                    let fallback = crate::engine::create_engine(EngineKind::Apple, &config)
                        .map_err(AppError::from)?;
                    // A genuinely missing model gets a "download" nudge; any other
                    // Whisper failure (e.g. a corrupt model) surfaces the real reason
                    // so the user is not told to download a model they already have.
                    let notice = if matches!(e, EngineError::ModelNotFound(_)) {
                        "Dictating with Apple on-device speech. Download a Whisper model in Settings → Transcription engine for higher accuracy.".to_string()
                    } else {
                        format!("Could not load the Whisper model, so Utter is using Apple on-device speech. Try re-downloading the model in Settings. ({e})")
                    };
                    crate::state::unpoison(state.lock()).startup_warning = Some(notice);
                    fallback
                }
                Err(e) => return Err(AppError::from(e)),
            };
            crate::state::unpoison(state.lock()).engine = Some(arc.clone());
            arc
        }
    };

    log::info!("Finding audio device...");
    let device = mic::find_device(&settings.audio_device)?;
    log::info!("Found device. Getting preferred config...");
    let mic_config = mic::preferred_config(&device)?;
    let sample_rate = mic_config.sample_rate().0;
    log::info!("Mic config: {sample_rate} Hz");

    let last_streamed_arc = {
        let locked = crate::state::unpoison(state.lock());
        crate::state::unpoison(locked.last_streamed.lock()).clear();
        locked.last_streamed.clone()
    };

    let live_typing = settings.live_typing;
    let app_handle = app.clone();
    let stream_buffer = last_streamed_arc.clone();
    let on_partial = Box::new(move |transcript: String, is_final: bool| {
        log::info!(
            "partial transcript, {} chars, final={is_final}",
            transcript.chars().count()
        );
        let _ = app_handle.emit(
            "transcript_partial",
            serde_json::json!({ "text": transcript, "is_final": is_final }),
        );

        if !live_typing || is_final {
            return;
        }
        let typed = crate::logic::sanitize_insertion(&transcript);
        let mut old = crate::state::unpoison(stream_buffer.lock());
        if !typed.is_empty() && *old != typed && crate::insert::insert_delta(&old, &typed).is_ok() {
            *old = typed;
        }
    });

    log::info!("Starting ASR session...");
    let session_id = engine
        .start_session(sample_rate, on_partial)
        .map_err(AppError::from)?;
    log::info!("ASR session started! ID: {session_id}");

    let audio_buffer = {
        let locked = crate::state::unpoison(state.lock());
        crate::state::unpoison(locked.audio_buffer.lock()).clear();
        locked.audio_buffer.clone()
    };

    let (tx, rx) = std::sync::mpsc::sync_channel::<Vec<f32>>(64);
    let engine_for_capture = engine.clone();
    let level_app = app.clone();
    let feeder = std::thread::Builder::new()
        .name("utter-audio-feed".into())
        .spawn(move || {
            let mut pending = Vec::<f32>::new();
            let level_every = std::time::Duration::from_millis(60);
            let mut last_level = std::time::Instant::now() - level_every;
            while let Ok(chunk) = rx.recv() {
                // Live loudness for the waveform, about 16 times a second. Done
                // here rather than in the audio callback so the real-time thread
                // never touches the event loop. One float; no samples leave.
                if last_level.elapsed() >= level_every {
                    last_level = std::time::Instant::now();
                    let _ = level_app.emit(
                        "audio_level",
                        serde_json::json!({ "level": crate::logic::audio_level(&chunk) }),
                    );
                }
                pending.extend_from_slice(&chunk);
                if pending.len() >= 8192 {
                    let _ = engine_for_capture.feed_audio(session_id, &pending);
                    pending.clear();
                }
            }
            if !pending.is_empty() {
                let _ = engine_for_capture.feed_audio(session_id, &pending);
            }
        })
        .map_err(|e| AppError::Internal(format!("Could not start the audio thread: {e}")))?;

    let mut announced_first_chunk = false;
    let capture = mic::CaptureHandle::start(&device, mic_config, move |chunk| {
        if !announced_first_chunk {
            log::info!("microphone delivered first chunk ({} samples)", chunk.len());
            announced_first_chunk = true;
        }
        if let Ok(mut buf) = audio_buffer.lock() {
            buf.extend_from_slice(chunk);
        }
        let _ = tx.try_send(chunk.to_vec());
    })?;

    {
        let mut locked = crate::state::unpoison(state.lock());
        locked.status = Status::Listening;
        locked.session_id = Some(session_id);
        locked.sample_rate = sample_rate;
        locked.capture_handle = Some(capture);
        locked.audio_feeder = Some(feeder);
    }

    let active_app = detect_active_app();
    log::info!(
        "Smart Routing detected target app: {} (mode: {})",
        active_app.name,
        active_app.mode_label
    );
    let _ = app.emit("active_app_detected", &active_app);

    log::info!("Emitting state_change 'Listening' to frontend...");
    let _ = app.emit(
        "state_change",
        serde_json::json!({
            "status": "Listening",
            "app": active_app
        }),
    );

    // Show the main bubble window without stealing focus from user's active editor!
    if let Some(window) = app.get_webview_window("main") {
        log::info!("Showing bubble window...");
        let _ = window.show();
        // Explicitly do not call window.set_focus() so cursor remains in Word/Browser/IDE
    } else {
        log::error!("CRITICAL: 'main' window not found!");
    }

    log::info!("start_dictation_impl completed successfully.");

    log::info!("start_dictation: mic open, session {session_id}");
    Ok(())
}

// ---------------------------------------------------------------------------
// IPC command wrappers (thin — just unwrap Tauri State and delegate)
// ---------------------------------------------------------------------------

/// Start dictation (IPC). Transitions: Idle → Listening.
#[tauri::command]
pub async fn start_dictation(app: AppHandle, state: State<'_, SharedState>) -> Result<()> {
    start_dictation_impl(&app, &state).await
}

/// Core logic for stopping dictation.
/// Called by both the IPC command and the hotkey handler.
pub async fn stop_dictation_impl(app: &AppHandle, state: &SharedState) -> Result<()> {
    // --- Grab what we need and stop the mic (brief lock) ---
    let (
        engine,
        session_id,
        sample_rate,
        audio_buffer,
        cleanup_cfg,
        dictionary,
        last_streamed_arc,
        smart_routing,
        smart_mode,
        capture,
        feeder,
    ) = {
        let mut locked = crate::state::unpoison(state.lock());

        if locked.status != Status::Listening {
            return Ok(()); // idempotent
        }

        let capture = locked.capture_handle.take();
        let feeder = locked.audio_feeder.take();
        locked.status = Status::Transcribing;

        (
            locked.engine.clone(),
            locked.session_id.take(),
            locked.sample_rate,
            locked.audio_buffer.clone(),
            locked.settings.cleanup.clone(),
            locked.settings.dictionary.clone(),
            locked.last_streamed.clone(),
            locked.settings.smart_routing,
            locked.settings.smart_mode.clone(),
            capture,
            feeder,
        )
    };
    drop(capture);
    if let Some(handle) = feeder {
        let _ = handle.join();
    }

    let _ = app.emit(
        "state_change",
        serde_json::json!({ "status": "Transcribing" }),
    );

    // --- Validate engine and session ---
    let engine = match engine {
        Some(e) => e,
        None => {
            let msg = "Engine not initialised".to_string();
            let _ = app.emit(
                "state_change",
                serde_json::json!({ "status": "Error", "message": msg }),
            );
            let mut locked = crate::state::unpoison(state.lock());
            locked.status = Status::Error(msg.clone());
            return Err(AppError::Internal(msg));
        }
    };

    let session_id = match session_id {
        Some(id) => id,
        None => {
            let mut locked = crate::state::unpoison(state.lock());
            locked.status = Status::Idle;
            return Ok(());
        }
    };

    // --- Run ASR finalization (read sample count without cloning PCM) ---
    let sample_count = crate::state::unpoison(audio_buffer.lock()).len();
    log::info!(
        "stop_dictation: {:.1}s of audio ({sample_rate} Hz), running ASR…",
        sample_count as f32 / sample_rate.max(1) as f32
    );

    let engine_clone = engine.clone();
    let raw = tokio::task::spawn_blocking(move || engine_clone.end_session(session_id))
        .await
        .unwrap_or_else(|e| Err(EngineError::Session(format!("spawn_blocking failed: {e}"))))
        .map_err(|e| {
            let err = AppError::from(e);
            let msg = err.to_string();
            let _ = app.emit(
                "state_change",
                serde_json::json!({ "status": "Error", "message": msg }),
            );
            let mut locked = crate::state::unpoison(state.lock());
            locked.status = Status::Error(msg);
            err
        })?;

    log::info!(
        "stop_dictation: raw transcript is {} chars",
        raw.chars().count()
    );

    // Snapshot what was actually typed to the cursor during real-time streaming
    let streamed_str = crate::state::unpoison(last_streamed_arc.lock()).clone();

    // --- Optional cleanup pass with Context-Aware Smart Routing ---
    let active_app = detect_active_app();
    let mut cleanup_cfg_effective = cleanup_cfg.clone();
    let chosen_kind = crate::logic::AppKind::from_override(&smart_mode).or_else(|| {
        smart_routing.then(|| crate::logic::classify_app(&active_app.bundle_id, &active_app.name))
    });
    let context_directive = match chosen_kind {
        Some(kind) => kind.cleanup_directive(),
        None => crate::logic::AppKind::Pro.cleanup_directive(),
    };

    // All three LLM backends share one default system prompt; fill it in only
    // when the user left the prompt blank.
    let prompt_slot = match cleanup_cfg_effective {
        settings::CleanupConfig::OpenAiCompat { ref mut prompt, .. }
        | settings::CleanupConfig::LocalOllama { ref mut prompt, .. }
        | settings::CleanupConfig::RemoteOllama { ref mut prompt, .. } => Some(prompt),
        settings::CleanupConfig::None => None,
    };
    if let Some(prompt) = prompt_slot {
        if prompt.is_none() || prompt.as_deref() == Some("") {
            *prompt = Some(format!("You are a transcript editor.{context_directive} Return ONLY the final corrected transcript — no explanations, no comments, no quotes."));
        }
    }

    let backend = cleanup::build_backend(&cleanup_cfg_effective);
    let mut final_text = if raw.is_empty() {
        String::new()
    } else {
        backend
            .refine(&raw)
            .await
            .map_err(|e| {
                let err = AppError::from(e);
                log::warn!("cleanup failed: {err} — using raw transcript");
                err
            })
            .unwrap_or(raw.clone())
    };

    let rules = dictionary_rules(&dictionary);
    final_text = crate::logic::apply_dictionary(&final_text, &rules);
    final_text = crate::logic::sanitize_insertion(&final_text);

    log::info!(
        "stop_dictation: final transcript is {} chars",
        final_text.chars().count()
    );

    let mut insert_error: Option<String> = None;
    if !final_text.is_empty() {
        if let Err(e) = insert::insert_delta(&streamed_str, &final_text) {
            log::warn!("text insertion failed: {e}");
            insert_error = Some(e.to_string());
        }
    } else if !streamed_str.is_empty() {
        if let Err(e) = insert::insert_delta(&streamed_str, "") {
            insert_error = Some(e.to_string());
        }
    }

    if !final_text.trim().is_empty() {
        let history_entry = crate::history::add_entry(&final_text).ok();
        let _ = app.emit(
            "transcript_final",
            serde_json::json!({
                "text": final_text,
                "entry": history_entry,
                "insert_error": insert_error,
            }),
        );
    } else {
        let _ = app.emit(
            "transcript_final",
            serde_json::json!({ "text": final_text, "insert_error": insert_error }),
        );
    }

    {
        let mut locked = crate::state::unpoison(state.lock());
        if let Some(msg) = insert_error.clone() {
            locked.status = Status::Error(msg);
        } else {
            locked.status = Status::Idle;
        }
        crate::state::unpoison(locked.last_streamed.lock()).clear();
    }
    if let Some(msg) = insert_error {
        let _ = app.emit(
            "state_change",
            serde_json::json!({ "status": "Error", "message": msg }),
        );
    } else {
        let _ = app.emit("state_change", serde_json::json!({ "status": "Idle" }));
        if let Some(window) = app.get_webview_window("main") {
            tokio::spawn(async move {
                tokio::time::sleep(std::time::Duration::from_millis(1500)).await;
                let _ = window.hide();
            });
        }
    }

    Ok(())
}

/// Stop dictation (IPC). Transitions: Listening → Transcribing → Idle.
#[tauri::command]
pub async fn stop_dictation(app: AppHandle, state: State<'_, SharedState>) -> Result<()> {
    stop_dictation_impl(&app, &state).await
}

// ---------------------------------------------------------------------------
// Status
// ---------------------------------------------------------------------------

#[tauri::command]
pub fn get_status(state: State<'_, SharedState>) -> Status {
    crate::state::unpoison(state.lock()).status.clone()
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

#[tauri::command]
pub fn get_settings(state: State<'_, SharedState>) -> Settings {
    crate::state::unpoison(state.lock()).settings.clone()
}

/// Update only the manual smart-routing mode chip without reloading the engine.
#[tauri::command]
pub fn set_smart_mode(state: State<'_, SharedState>, mode: String) -> Result<()> {
    let normalized = match mode.trim().to_ascii_lowercase().as_str() {
        "code" | "chat" | "email" | "pro" | "auto" => mode.trim().to_ascii_lowercase(),
        _ => "auto".into(),
    };
    let mut locked = crate::state::unpoison(state.lock());
    locked.settings.smart_mode = normalized;
    settings::save(&locked.settings)?;
    Ok(())
}

#[tauri::command]
pub fn set_settings(
    app: tauri::AppHandle,
    state: State<'_, SharedState>,
    new_settings: Settings,
) -> Result<()> {
    settings::save(&new_settings)?;

    let (old_hotkey, reload_engine) = {
        let locked = crate::state::unpoison(state.lock());
        let needs_reload = locked.settings.engine != new_settings.engine
            || locked.settings.model_path != new_settings.model_path
            || locked.settings.dictionary != new_settings.dictionary;
        (locked.settings.hotkey.clone(), needs_reload)
    };

    let hotkey_result = if old_hotkey != new_settings.hotkey {
        let _ = crate::hotkey::unregister_all(&app);
        crate::hotkey::register(&app, state.inner().clone(), &new_settings.hotkey)
    } else {
        Ok(())
    };

    let mut locked = crate::state::unpoison(state.lock());
    let hotkey_label = new_settings.hotkey.clone();
    locked.settings = new_settings;
    if reload_engine {
        locked.engine = None;
    }

    match hotkey_result {
        Ok(()) => {
            if old_hotkey != hotkey_label {
                locked.startup_warning = None;
            }
            let sound_effects = locked.settings.sound_effects;
            let engine = locked.settings.engine;
            let smart_mode = locked.settings.smart_mode.clone();
            let hotkey = locked.settings.hotkey.clone();
            drop(locked);
            let _ = app.emit(
                "settings_updated",
                serde_json::json!({
                    "sound_effects": sound_effects,
                    "engine": engine,
                    "smart_mode": smart_mode,
                    "hotkey": hotkey,
                }),
            );
            log::info!("settings updated via IPC");
            Ok(())
        }
        Err(e) => {
            let message = format!(
                "Settings were saved, but the hotkey {hotkey_label} could not be registered. Choose a different shortcut. {e}"
            );
            locked.startup_warning = Some(message.clone());
            Err(AppError::Internal(message))
        }
    }
}

#[tauri::command]
pub fn get_startup_warning(state: State<'_, SharedState>) -> Option<String> {
    crate::state::unpoison(state.lock()).startup_warning.clone()
}

/// Text the user can paste into a bug report. No transcripts, no API keys.
#[tauri::command]
pub fn diagnostics_report(state: State<'_, SharedState>) -> String {
    let locked = crate::state::unpoison(state.lock());
    let engine = match locked.settings.engine {
        EngineKind::Whisper => "whisper",
        EngineKind::Apple => "apple",
    };
    let cleanup = match &locked.settings.cleanup {
        crate::settings::CleanupConfig::None => "off",
        crate::settings::CleanupConfig::LocalOllama { .. } => "local Ollama",
        crate::settings::CleanupConfig::RemoteOllama { .. } => "remote Ollama",
        crate::settings::CleanupConfig::OpenAiCompat { .. } => "OpenAI-compatible",
    };
    let warning = locked
        .startup_warning
        .clone()
        .unwrap_or_else(|| "none".into());
    let status = format!("{:?}", locked.status);
    drop(locked);

    let crashes = get_logs()
        .into_iter()
        .map(|e| e.message)
        .collect::<Vec<_>>()
        .join("\n");
    let crashes = if crashes.is_empty() {
        "(no crash log)".into()
    } else {
        crashes
    };

    format!(
        "Utter {version}\nstatus: {status}\nengine: {engine}\ncleanup: {cleanup}\nstartup warning: {warning}\n\ncrash log:\n{crashes}\n",
        version = env!("CARGO_PKG_VERSION"),
    )
}

#[tauri::command]
pub fn has_keychain_secret(account: String) -> bool {
    crate::cleanup::load_keychain_secret(&account).is_some()
}

#[tauri::command]
pub fn set_keychain_secret(account: String, secret: String) -> Result<()> {
    crate::cleanup::store_keychain_secret(&account, &secret)
        .map_err(|e| crate::error::AppError::Internal(format!("keychain write: {e}")))
}

#[tauri::command]
pub fn delete_keychain_secret(account: String) -> Result<()> {
    crate::cleanup::delete_keychain_secret(&account)
        .map_err(|e| crate::error::AppError::Internal(format!("keychain delete: {e}")))
}

// ---------------------------------------------------------------------------
// Audio devices
// ---------------------------------------------------------------------------

#[tauri::command]
pub fn list_audio_devices() -> Result<Vec<String>> {
    mic::list_input_devices()
}

// ---------------------------------------------------------------------------
// Models
// ---------------------------------------------------------------------------

#[derive(Debug, Serialize, Deserialize)]
pub struct ModelInfo {
    pub name: String,
    pub path: String,
    pub size_bytes: u64,
}

#[tauri::command]
pub fn list_models() -> Vec<ModelInfo> {
    let base = match dirs::config_dir() {
        Some(d) => d.join("Utter").join("models"),
        None => return vec![],
    };
    if !base.exists() {
        return vec![];
    }

    std::fs::read_dir(&base)
        .ok()
        .into_iter()
        .flatten()
        .filter_map(|e| e.ok())
        .filter(|e| {
            let n = e.file_name();
            let n = n.to_string_lossy();
            n.ends_with(".bin") || n.ends_with(".gguf") || n.ends_with(".mlmodelc")
        })
        .map(|e| ModelInfo {
            name: e.file_name().to_string_lossy().into_owned(),
            path: e.path().to_string_lossy().into_owned(),
            size_bytes: e.metadata().map(|m| m.len()).unwrap_or(0),
        })
        .collect()
}

/// Dictionary entries that carry a replacement, as (word, replacement) pairs.
fn dictionary_rules(dictionary: &[settings::DictionaryItem]) -> Vec<(String, String)> {
    dictionary
        .iter()
        .filter_map(|item| {
            let repl = item.replacement.clone()?;
            if repl.is_empty() || item.word.is_empty() {
                None
            } else {
                Some((item.word.clone(), repl))
            }
        })
        .collect()
}

/// Dictionary words as the recognition bias handed to Whisper.
fn dictionary_hint(dictionary: &[settings::DictionaryItem]) -> String {
    dictionary
        .iter()
        .map(|d| d.word.clone())
        .filter(|w| !w.is_empty())
        .collect::<Vec<_>>()
        .join(", ")
}

// ---------------------------------------------------------------------------
// Transcribe a recording from disk
// ---------------------------------------------------------------------------

#[derive(Debug, Serialize)]
pub struct FileTranscriptResult {
    pub text: String,
    /// The history entry that was saved, if saving succeeded.
    pub entry: Option<crate::history::HistoryEntry>,
    pub audio_seconds: f32,
    pub elapsed_ms: u64,
}

/// Show the native open panel and return the chosen recording's path.
/// `None` when the user cancels.
#[tauri::command]
pub async fn pick_audio_file() -> Option<String> {
    rfd::AsyncFileDialog::new()
        .set_title("Choose a recording to transcribe")
        .add_filter(
            "Audio",
            &[
                "wav", "mp3", "m4a", "aac", "flac", "ogg", "oga", "aif", "aiff", "caf", "mp4",
                "mov",
            ],
        )
        .pick_file()
        .await
        .map(|f| f.path().to_string_lossy().into_owned())
}

/// Transcribe an audio file on this machine with the installed Whisper model.
/// Emits `file_transcribe_progress` ({ pct }) while it works, applies the
/// dictionary replacements, and saves the result to history.
#[tauri::command]
pub async fn transcribe_file(
    app: AppHandle,
    state: State<'_, SharedState>,
    path: String,
) -> Result<FileTranscriptResult> {
    let (model_path, dictionary) = {
        let locked = crate::state::unpoison(state.lock());
        (
            locked.settings.model_path.clone(),
            locked.settings.dictionary.clone(),
        )
    };
    let prompt_hint = dictionary_hint(&dictionary);
    let started = std::time::Instant::now();
    let _ = app.emit("file_transcribe_progress", serde_json::json!({ "pct": 0 }));

    let progress_app = app.clone();
    let file = std::path::PathBuf::from(&path);
    let transcript = tokio::task::spawn_blocking(move || {
        let mut last = -1;
        crate::audio_file::transcribe_path(
            &file,
            &model_path,
            &prompt_hint,
            Some(Box::new(move |pct: i32| {
                let pct = pct.clamp(0, 100);
                if pct != last {
                    last = pct;
                    let _ = progress_app.emit(
                        "file_transcribe_progress",
                        serde_json::json!({ "pct": pct }),
                    );
                }
            })),
        )
    })
    .await
    .map_err(|e| AppError::Internal(format!("The transcription task stopped unexpectedly: {e}")))?
    .map_err(AppError::Internal)?;

    let text =
        crate::logic::apply_dictionary(transcript.text.trim(), &dictionary_rules(&dictionary));
    if text.trim().is_empty() {
        return Err(AppError::Internal(
            "No speech was found in that recording.".into(),
        ));
    }

    let entry = crate::history::add_entry_with_source(&text, Some("file")).ok();
    let _ = app.emit(
        "file_transcribe_progress",
        serde_json::json!({ "pct": 100 }),
    );
    log::info!(
        "transcribe_file: {:.1}s of audio in {} ms, {} chars",
        transcript.audio_seconds,
        started.elapsed().as_millis(),
        text.chars().count()
    );

    Ok(FileTranscriptResult {
        text,
        entry,
        audio_seconds: transcript.audio_seconds,
        elapsed_ms: started.elapsed().as_millis() as u64,
    })
}

/// Ask the configured cleanup provider which models it can serve, so the UI can
/// offer the real list instead of a free-text guess.
#[tauri::command]
pub async fn list_cleanup_models(settings: Settings) -> Result<Vec<String>> {
    cleanup::list_models_for(&settings.cleanup)
        .await
        .map_err(AppError::from)
}

/// The downloadable Whisper model catalog, with an `installed` flag per entry.
#[tauri::command]
pub fn list_model_catalog() -> Result<Vec<crate::models::ModelCatalogEntry>> {
    crate::models::catalog()
}

/// Download a Whisper model by catalog id. Emits `model_download_progress`.
#[tauri::command]
pub async fn download_model(app: AppHandle, id: String) -> Result<String> {
    crate::models::download(&app, &id).await
}

// ---------------------------------------------------------------------------
// Cleanup test
// ---------------------------------------------------------------------------

#[derive(Debug, Serialize, Deserialize)]
pub struct CleanupTestResult {
    pub input: String,
    pub output: String,
    pub latency_ms: u128,
}

#[tauri::command]
pub async fn test_cleanup(settings: Settings) -> Result<CleanupTestResult> {
    if settings.cleanup == crate::settings::CleanupConfig::None {
        return Err(AppError::Internal(
            "Raw Transcription (None) is active. Select Local Ollama or Cloud AI to test connection.".into(),
        ));
    }

    let backend = cleanup::build_backend(&settings.cleanup);
    const TEST_INPUT: &str = "um hello uh this is a test you know";

    let start = std::time::Instant::now();
    let output = backend.refine(TEST_INPUT).await.map_err(AppError::from)?;
    let latency_ms = start.elapsed().as_millis();

    Ok(CleanupTestResult {
        input: TEST_INPUT.into(),
        output,
        latency_ms,
    })
}

// ---------------------------------------------------------------------------
// Logs
// ---------------------------------------------------------------------------

#[derive(Debug, Serialize, Deserialize)]
pub struct LogEntry {
    pub timestamp: String,
    pub level: String,
    pub message: String,
}

#[tauri::command]
pub fn get_logs() -> Vec<LogEntry> {
    let path = if cfg!(target_os = "macos") {
        dirs::home_dir().map(|h| h.join("Library/Logs/Utter/crash.log"))
    } else {
        dirs::config_dir().map(|d| d.join("Utter").join("logs").join("crash.log"))
    };
    let Some(path) = path else { return vec![] };
    let raw = std::fs::read_to_string(&path).unwrap_or_default();
    raw.lines()
        .rev()
        .take(200)
        .map(|line| LogEntry {
            timestamp: String::new(),
            level: "crash".into(),
            message: line.to_string(),
        })
        .collect::<Vec<_>>()
        .into_iter()
        .rev()
        .collect()
}

#[tauri::command]
pub fn check_accessibility() -> bool {
    insert::is_trusted()
}

#[tauri::command]
pub fn request_accessibility() -> bool {
    insert::request_permission()
}

#[tauri::command]
pub fn get_history() -> Vec<crate::history::HistoryEntry> {
    crate::history::load()
}

#[tauri::command]
pub fn delete_history_item(id: String) -> Result<Vec<crate::history::HistoryEntry>> {
    crate::history::delete_entry(&id)
}

#[tauri::command]
pub fn update_history_item(
    id: String,
    new_text: String,
) -> Result<Vec<crate::history::HistoryEntry>> {
    crate::history::update_entry(&id, &new_text)
}

#[tauri::command]
pub fn clear_history() -> Result<()> {
    crate::history::clear_all()
}

#[tauri::command]
pub fn open_app_folder() -> Result<()> {
    if let Ok(path) = settings::config_path() {
        if let Some(parent) = path.parent() {
            let _ = std::process::Command::new("open").arg(parent).spawn();
        }
    }
    Ok(())
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ActiveAppInfo {
    pub name: String,
    pub bundle_id: String,
    pub mode: String,
    pub mode_label: String,
    pub icon: String,
}

#[cfg(target_os = "macos")]
extern "C" {
    fn get_frontmost_app_info(
        name_buf: *mut std::os::raw::c_char,
        name_max: usize,
        bundle_buf: *mut std::os::raw::c_char,
        bundle_max: usize,
    ) -> bool;
}

pub fn detect_active_app() -> ActiveAppInfo {
    #[cfg(target_os = "macos")]
    {
        let mut name_buf = [0 as std::os::raw::c_char; 256];
        let mut bundle_buf = [0 as std::os::raw::c_char; 256];
        let ok = unsafe {
            get_frontmost_app_info(name_buf.as_mut_ptr(), 256, bundle_buf.as_mut_ptr(), 256)
        };
        if ok {
            let name = unsafe { std::ffi::CStr::from_ptr(name_buf.as_ptr()) }
                .to_string_lossy()
                .into_owned();
            let bundle_id = unsafe { std::ffi::CStr::from_ptr(bundle_buf.as_ptr()) }
                .to_string_lossy()
                .into_owned();

            let kind = crate::logic::classify_app(&bundle_id, &name);
            return ActiveAppInfo {
                name,
                bundle_id,
                mode: kind.as_str().to_string(),
                mode_label: kind.label().to_string(),
                icon: kind.icon().to_string(),
            };
        }
    }

    ActiveAppInfo {
        name: "Active App".to_string(),
        bundle_id: "com.apple.generic".to_string(),
        mode: "pro".to_string(),
        mode_label: "Pro Document".to_string(),
        icon: "pro".to_string(),
    }
}

#[tauri::command]
pub fn get_active_app() -> ActiveAppInfo {
    detect_active_app()
}
