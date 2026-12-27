// main.rs — Utter desktop app entry point.
//
// Responsibilities:
//   1. Initialise the logger.
//   2. Load settings from disk.
//   3. Build Tauri app with all plugins and managed state.
//   4. Register all IPC commands.
//   5. Register the global hotkey.
//   6. Run the event loop.
//
// WHY no #![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]:
//   Tauri 2.x handles this via the tauri.conf.json build settings.
//   We leave main.rs clean.

// Suppress dead_code warnings on Phase 2/3/4/5 stub items.
// These are forward declarations that will be used once each phase is implemented.
#![allow(dead_code)]

mod audio_file;
mod cleanup;
mod commands;
mod engine;
mod error;
mod history;
mod hotkey;
mod insert;
mod logic;
mod mic;
mod models;
mod persist;
mod settings;
mod state;

use state::new_shared_state;
use tauri::{Emitter, Manager};

#[cfg(target_os = "macos")]
extern "C" {
    fn activate_app_to_front();
}

fn crash_log_path() -> Option<std::path::PathBuf> {
    let base = if cfg!(target_os = "macos") {
        dirs::home_dir().map(|h| h.join("Library/Logs/Utter"))
    } else {
        dirs::config_dir().map(|d| d.join("Utter").join("logs"))
    }?;
    std::fs::create_dir_all(&base).ok()?;
    Some(base.join("crash.log"))
}

fn install_panic_hook() {
    let path = crash_log_path();
    std::panic::set_hook(Box::new(move |info| {
        let msg = format!("{info}\n");
        eprintln!(
            "Utter crashed. A local note was saved. Nothing was sent over the network.\n{msg}"
        );
        if let Some(path) = &path {
            let _ = std::fs::OpenOptions::new()
                .create(true)
                .append(true)
                .open(path)
                .and_then(|mut f| {
                    use std::io::Write;
                    writeln!(f, "----\n{msg}")
                });
        }
    }));
}

fn main() {
    install_panic_hook();
    // Initialise env_logger.
    // In release builds, default to 'info'. In debug builds, default to 'debug'.
    #[cfg(debug_assertions)]
    let default_level = "utter=debug,info";
    #[cfg(not(debug_assertions))]
    let default_level = "utter=info,warn";

    env_logger::Builder::from_env(env_logger::Env::default().default_filter_or(default_level))
        .init();

    log::info!("Utter v{} starting", env!("CARGO_PKG_VERSION"));

    let shared_state = new_shared_state();

    tauri::Builder::default()
        // --- Plugins ---
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            log::info!("Another instance attempted to launch. Focusing settings window...");
            if let Some(window) = app.get_webview_window("settings") {
                let _ = app.emit("navigate_tab", "home");
                let _ = window.show();
                let _ = window.set_focus();
            }
        }))
        // --- Managed state ---
        .manage(shared_state.clone())
        // --- IPC commands ---
        .invoke_handler(tauri::generate_handler![
            commands::start_dictation,
            commands::stop_dictation,
            commands::get_status,
            commands::get_settings,
            commands::set_settings,
            commands::set_smart_mode,
            commands::set_keychain_secret,
            commands::has_keychain_secret,
            commands::delete_keychain_secret,
            commands::list_audio_devices,
            commands::list_models,
            commands::list_model_catalog,
            commands::download_model,
            commands::pick_audio_file,
            commands::transcribe_file,
            commands::test_cleanup,
            commands::list_cleanup_models,
            commands::get_logs,
            commands::get_startup_warning,
            commands::diagnostics_report,
            commands::check_accessibility,
            commands::request_accessibility,
            commands::get_history,
            commands::delete_history_item,
            commands::update_history_item,
            commands::clear_history,
            commands::open_app_folder,
            commands::get_active_app,
        ])
        // --- Window event handler: hide settings window instead of closing it ---
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                if window.label() == "settings" {
                    let _ = window.hide();
                    api.prevent_close();
                }
            }
        })
        // --- Setup callback: runs once after the window is created ---
        .setup(move |app| {
            let handle = app.handle();

            // Register the global hotkey
            let hotkey_str = crate::state::unpoison(shared_state.lock()).settings.hotkey.clone();
            if let Err(e) = hotkey::register(handle, shared_state.clone(), &hotkey_str) {
                let message = format!(
                    "The hotkey {hotkey_str} is not active. Another app may be using it. Change it in Settings. {e}"
                );
                log::error!("{message}");
                crate::state::unpoison(shared_state.lock()).startup_warning = Some(message);
            }

            // Show and focus the studio dashboard on initial launch
            if let Some(window) = handle.get_webview_window("settings") {
                let _ = window.show();
                let _ = window.set_focus();
                #[cfg(target_os = "macos")]
                unsafe {
                    activate_app_to_front();
                }
            }

            // Setup Tray Menu
            use tauri::menu::{Menu, MenuItem};
            use tauri::{Emitter, Manager};

            let toggle_i = MenuItem::with_id(handle, "toggle", "Start / Stop Dictation (Cmd+Shift+D)", true, None::<&str>).unwrap();
            let dash_i = MenuItem::with_id(handle, "dash", "Open Studio Dashboard...", true, None::<&str>).unwrap();
            let settings_i = MenuItem::with_id(handle, "settings", "AI & Models Settings...", true, None::<&str>).unwrap();
            let quit_i = MenuItem::with_id(handle, "quit", "Quit Utter", true, None::<&str>).unwrap();
            let menu = Menu::with_items(handle, &[&toggle_i, &dash_i, &settings_i, &quit_i]).unwrap();

            let shared_state_for_tray = shared_state.clone();
            if let Some(tray) = handle.tray_by_id("main") {
                tray.set_menu(Some(menu)).unwrap();
                tray.on_menu_event(move |app, event| match event.id.as_ref() {
                    "toggle" => {
                        hotkey::toggle_dictation(app.clone(), shared_state_for_tray.clone());
                    }
                    "dash" => {
                        if let Some(window) = app.get_webview_window("settings") {
                            let _ = app.emit("navigate_tab", "home");
                            let _ = window.show();
                            let _ = window.set_focus();
                            #[cfg(target_os = "macos")]
                            unsafe {
                                activate_app_to_front();
                            }
                        }
                    }
                    "settings" => {
                        if let Some(window) = app.get_webview_window("settings") {
                            let _ = app.emit("navigate_tab", "ai");
                            let _ = window.show();
                            let _ = window.set_focus();
                            #[cfg(target_os = "macos")]
                            unsafe {
                                activate_app_to_front();
                            }
                        }
                    }
                    "quit" => std::process::exit(0),
                    _ => {}
                });
            } else {
                log::warn!("Tray icon 'main' not found. Check tauri.conf.json.");
            }

            log::info!("setup complete");
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("Tauri app error")
        .run(|app_handle, event| {
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Reopen { .. } = event {
                if let Some(window) = app_handle.get_webview_window("settings") {
                    let _ = window.show();
                    let _ = window.set_focus();
                    unsafe {
                        activate_app_to_front();
                    }
                }
            }
        });
}
