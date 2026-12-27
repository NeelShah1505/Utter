/**
 * settings.js — Utter Studio dashboard logic.
 *
 * Every control maps to real Rust commands & events:
 *   - File transcription: `pick_audio_file`, `transcribe_file`, `file_transcribe_progress`, Tauri drag-drop
 *   - Live mic level: `audio_level` event (0..1 RMS from utter-audio-feed)
 *   - Smart context mode: `set_smart_mode` (persisted & applied in cleanup prompt)
 *   - Sound cues: `Settings.sound_effects` (persisted & synced to bubble)
 *   - Dictionary: real index-safe delete, filter tabs, inline edit, search
 *   - History: honest metrics, inline editor (no window.prompt), two-step clear confirm
 *   - Keychain: `has_keychain_secret` + `delete_keychain_secret`
 *   - Onboarding: native <dialog> with real accessibility check & live mic level
 */

import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { getCurrentWebview } from '@tauri-apps/api/webview';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

let currentSettings = {
  hotkey: 'CmdOrCtrl+Shift+D',
  engine: 'whisper',
  model_path: '',
  audio_device: '',
  cleanup: { type: 'None' },
  dictionary: [],
  live_typing: false,
  smart_routing: true,
  smart_mode: 'auto',
  sound_effects: true,
};

let dictHistory = [];
let dictFilter = 'all';
let editingDictIndex = null;
let editingHistoryId = null;
let currentDetectedApp = null;
let currentSmartMode = 'auto';
let isVoiceActive = false;
let isTranscribingFile = false;
let toastTimer = null;
let clearConfirmTimer = null;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatHotkeyShort(raw) {
  if (!raw) return '⌘⇧D';
  return raw
    .replace(/CmdOrCtrl|CommandOrControl|Super|Cmd|Command/gi, '⌘')
    .replace(/Shift/gi, '⇧')
    .replace(/Alt|Option/gi, '⌥')
    .replace(/Control|Ctrl/gi, '⌃')
    .replace(/\+/g, '');
}

function errorText(err, fallback = 'Something went wrong.') {
  if (!err) return fallback;
  if (typeof err === 'string') return err;
  return err.message || fallback;
}

const toastEl = document.getElementById('studio-toast');
function showToast(message, durationMs = 2800) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, durationMs);
}

// ---------------------------------------------------------------------------
// 1. Navigation & Tabs
// ---------------------------------------------------------------------------

const navItems = Array.from(document.querySelectorAll('.nav-item[data-tab]'));
const viewPanels = Array.from(document.querySelectorAll('.view-panel'));
const saveToolbar = document.getElementById('save-toolbar');

function switchTab(tabId) {
  if (!tabId) return;
  navItems.forEach((btn) => {
    const active = btn.getAttribute('data-tab') === tabId;
    btn.classList.toggle('active', active);
    if (active) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });
  viewPanels.forEach((panel) => {
    panel.classList.toggle('active', panel.id === `view-${tabId}`);
  });
  if (saveToolbar) {
    saveToolbar.hidden = !(tabId === 'settings' || tabId === 'ai');
  }
}

navItems.forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
});

listen('navigate_tab', ({ payload }) => {
  if (payload) switchTab(payload);
});

switchTab('home');

// ---------------------------------------------------------------------------
// 2. Engine Status Sync
// ---------------------------------------------------------------------------

function syncEngineCopy(engine) {
  const isWhisper = engine !== 'apple';
  const title = document.getElementById('sidebar-engine-title');
  const sub = document.getElementById('sidebar-engine-sub');
  const boxNoneDesc = document.getElementById('box-none-desc');
  const footerText = document.getElementById('about-footer-text');

  if (title) title.textContent = isWhisper ? 'Whisper · Local' : 'Apple · On-device';
  if (sub) sub.textContent = isWhisper ? 'Model local · no telemetry' : 'en-US · no download';
  if (boxNoneDesc) {
    boxNoneDesc.textContent = isWhisper
      ? 'Speech is transcribed locally by whisper.cpp (falling back to Apple on-device if no Whisper model is downloaded yet). Nothing leaves your Mac.'
      : 'Speech is transcribed locally by Apple on-device speech recognition (English US). Nothing leaves your Mac.';
  }
  if (footerText) {
    footerText.textContent = isWhisper
      ? 'Utter 0.1.0 · macOS Apple Silicon · local whisper.cpp · no telemetry'
      : 'Utter 0.1.0 · macOS Apple Silicon · Apple on-device en-US · no telemetry';
  }
}

function syncHotkeyBadges(raw) {
  const short = formatHotkeyShort(raw);
  const homeKbd = document.getElementById('home-hotkey-kbd');
  const voiceKbd = document.getElementById('voice-hotkey-kbd');
  if (homeKbd) homeKbd.textContent = short;
  if (voiceKbd) voiceKbd.textContent = short;
}

// ---------------------------------------------------------------------------
// 3. AI Engine Visibility, Styles & Presets
// ---------------------------------------------------------------------------

const engineRadios     = Array.from(document.querySelectorAll('input[name="engine-type"]'));
const boxNone          = document.getElementById('box-None');
const boxLocalOllama   = document.getElementById('box-LocalOllama');
const boxOpenAiCompat  = document.getElementById('box-OpenAiCompat');
const boxCustomPrompt  = document.getElementById('box-CustomPrompt');
const ollamaLocalUrl   = document.getElementById('ollama-local-url');
const ollamaLocalModel = document.getElementById('ollama-local-model');
const oaiUrl           = document.getElementById('oai-url');
const oaiModel         = document.getElementById('oai-model');
const oaiKey           = document.getElementById('oai-key');
const aiCustomPrompt   = document.getElementById('ai-custom-prompt');
const testBar          = document.getElementById('test-bar');
const testBtn          = document.getElementById('cleanup-test-btn');
const testResult       = document.getElementById('cleanup-test-result');
const aiStatusNotice   = document.getElementById('ai-status-notice');
const btnDeleteKey     = document.getElementById('btn-delete-key');
const keychainPill     = document.getElementById('keychain-status-pill');

document.getElementById('btn-goto-ai-tab')?.addEventListener('click', () => switchTab('ai'));

function updateAiEngineVisibility(type) {
  if (boxNone) boxNone.hidden = type !== 'None';
  if (boxLocalOllama) boxLocalOllama.hidden = type !== 'LocalOllama';
  if (boxOpenAiCompat) boxOpenAiCompat.hidden = type !== 'OpenAiCompat';
  if (boxCustomPrompt) boxCustomPrompt.hidden = type === 'None';
  if (testBar) testBar.hidden = type === 'None';
  if (aiStatusNotice) aiStatusNotice.hidden = type !== 'None';
  if (testResult) {
    testResult.textContent = '';
    testResult.className = 'test-result-msg';
  }
  if (type === 'OpenAiCompat') refreshKeychainStatus();
}

async function refreshKeychainStatus() {
  try {
    const saved = await invoke('has_keychain_secret', { account: 'cleanup_openai_compat_key' });
    if (keychainPill) keychainPill.textContent = saved ? 'Keychain: key saved' : 'Keychain: no key saved';
    if (btnDeleteKey) btnDeleteKey.hidden = !saved;
  } catch {
    if (btnDeleteKey) btnDeleteKey.hidden = true;
  }
}

btnDeleteKey?.addEventListener('click', async () => {
  try {
    await invoke('delete_keychain_secret', { account: 'cleanup_openai_compat_key' });
    if (oaiKey) oaiKey.value = '';
    await refreshKeychainStatus();
    showToast('Saved API key removed from Keychain.');
  } catch (e) {
    showToast(`Could not remove key: ${errorText(e)}`, 4000);
  }
});

engineRadios.forEach((radio) => {
  radio.addEventListener('change', () => updateAiEngineVisibility(radio.value));
});

[ollamaLocalUrl, ollamaLocalModel, oaiUrl, oaiModel, oaiKey, aiCustomPrompt].forEach((input) => {
  input?.addEventListener('input', () => {
    if (testResult) {
      testResult.textContent = '';
      testResult.className = 'test-result-msg';
    }
  });
});

document.querySelectorAll('.btn-preset[data-url]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (oaiUrl) oaiUrl.value = btn.dataset.url || '';
    if (oaiModel) oaiModel.value = btn.dataset.model || '';
    if (testResult) {
      testResult.textContent = '';
      testResult.className = 'test-result-msg';
    }
  });
});

const STYLE_PROMPTS = {
  natural: '',
  email: 'Format this voice dictation into a polished, professional email with clear structure and polite tone. Do not invent facts or recipients.',
  chat: 'Format this voice dictation into a concise, direct chat message without stiff salutations or sign-offs.',
  developer: 'Format this dictation for a software engineer, preserving variable names (camelCase, snake_case), flags, file paths, and terminal commands.',
};

function highlightActiveStyle(prompt) {
  const normalized = (prompt || '').trim();
  let matched = null;
  if (!normalized) {
    matched = 'natural';
  } else {
    for (const [k, text] of Object.entries(STYLE_PROMPTS)) {
      if (k !== 'natural' && normalized === text.trim()) {
        matched = k;
        break;
      }
    }
  }
  document.querySelectorAll('.style-card').forEach((card) => {
    const key = card.dataset.style;
    const isActive = key === matched;
    card.classList.toggle('active-style', isActive);
    card.setAttribute('aria-pressed', String(isActive));
    const badge = card.querySelector('.badge-status');
    const cta = card.querySelector('.style-cta');
    if (badge) badge.textContent = isActive ? 'Active' : (key === 'natural' ? 'Default' : 'Optional');
    if (cta) cta.textContent = isActive ? 'Active' : 'Apply style';
  });
}

async function selectStyle(styleKey) {
  const cur = (aiCustomPrompt?.value || '').trim();
  const nextKey = (styleKey !== 'natural' && cur === STYLE_PROMPTS[styleKey].trim()) ? 'natural' : styleKey;
  const promptText = STYLE_PROMPTS[nextKey] || '';
  if (aiCustomPrompt) aiCustomPrompt.value = promptText;
  highlightActiveStyle(promptText);
  await saveSettingsSilently();

  const cleanupType = document.querySelector('input[name="engine-type"]:checked')?.value || 'None';
  if (cleanupType === 'None' && nextKey !== 'natural') {
    showToast('Style saved. Enable AI Cleanup to use it.', 3600);
  } else {
    showToast(nextKey === 'natural' ? 'Switched to Natural & Clean.' : `Style saved: ${nextKey}.`);
  }
}

document.querySelectorAll('.style-card').forEach((card) => {
  card.addEventListener('click', () => selectStyle(card.dataset.style));
});

// ---------------------------------------------------------------------------
// 4. Dictionary Manager (index-safe delete, filter tabs, inline edit)
// ---------------------------------------------------------------------------

const dictTbody       = document.getElementById('dictionary-tbody');
const dictEmptyState  = document.getElementById('dict-empty-state');
const addDictBox      = document.getElementById('add-dict-box');
const newWordInput    = document.getElementById('new-word-input');
const newReplaceInput = document.getElementById('new-replace-input');
const dictSearchInput = document.getElementById('dict-search-input');
const filterBtns      = Array.from(document.querySelectorAll('.filter-btn[data-filter]'));

function renderDictionary() {
  if (!dictTbody) return;
  dictTbody.innerHTML = '';

  const query = (dictSearchInput?.value || '').trim().toLowerCase();
  const items = currentSettings.dictionary || [];

  const filtered = items
    .map((item, realIndex) => ({ item, realIndex }))
    .filter(({ item }) => {
      if (dictFilter === 'replacements' && !item.replacement) return false;
      if (!query) return true;
      return item.word.toLowerCase().includes(query)
        || (item.replacement && item.replacement.toLowerCase().includes(query));
    });

  if (dictEmptyState) {
    if (items.length === 0) {
      dictEmptyState.textContent = 'No dictionary entries yet. Add technical terms, names, or acronyms to bias Whisper decoding.';
      dictEmptyState.hidden = false;
    } else if (filtered.length === 0) {
      dictEmptyState.textContent = 'No dictionary entries match your current filter.';
      dictEmptyState.hidden = false;
    } else {
      dictEmptyState.hidden = true;
    }
  }

  filtered.forEach(({ item, realIndex }) => {
    const tr = document.createElement('tr');

    if (editingDictIndex === realIndex) {
      const tdWord = document.createElement('td');
      const wInput = document.createElement('input');
      wInput.type = 'text';
      wInput.value = item.word;
      wInput.setAttribute('aria-label', 'Spoken term');
      tdWord.appendChild(wInput);

      const tdRepl = document.createElement('td');
      const rInput = document.createElement('input');
      rInput.type = 'text';
      rInput.value = item.replacement || '';
      rInput.placeholder = 'Exact word (optional)';
      rInput.setAttribute('aria-label', 'Replacement');
      tdRepl.appendChild(rInput);

      const tdAct = document.createElement('td');
      tdAct.className = 'col-actions';
      const wrap = document.createElement('div');
      wrap.className = 'row-actions';

      const saveRow = document.createElement('button');
      saveRow.type = 'button';
      saveRow.className = 'btn-action-sm';
      saveRow.textContent = 'Save';
      saveRow.addEventListener('click', async () => {
        const w = wInput.value.trim();
        const r = rInput.value.trim();
        if (!w) return;
        currentSettings.dictionary[realIndex] = { word: w, replacement: r || null };
        editingDictIndex = null;
        renderDictionary();
        await saveSettingsSilently();
        showToast('Dictionary entry updated.');
      });

      const cancelRow = document.createElement('button');
      cancelRow.type = 'button';
      cancelRow.className = 'btn-action-sm';
      cancelRow.textContent = 'Cancel';
      cancelRow.addEventListener('click', () => {
        editingDictIndex = null;
        renderDictionary();
      });

      wrap.append(saveRow, cancelRow);
      tdAct.appendChild(wrap);
      tr.append(tdWord, tdRepl, tdAct);
      dictTbody.appendChild(tr);
      wInput.focus();
      return;
    }

    const tdWord = document.createElement('td');
    const strong = document.createElement('strong');
    strong.textContent = item.word;
    tdWord.appendChild(strong);

    const tdRepl = document.createElement('td');
    if (item.replacement) {
      tdRepl.textContent = item.replacement;
    } else {
      tdRepl.textContent = 'Bias recognition verbatim';
      tdRepl.className = 'td-muted';
    }

    const tdAct = document.createElement('td');
    tdAct.className = 'col-actions';
    const wrap = document.createElement('div');
    wrap.className = 'row-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn-action-sm';
    editBtn.textContent = 'Edit';
    editBtn.setAttribute('aria-label', `Edit ${item.word}`);
    editBtn.addEventListener('click', () => {
      editingDictIndex = realIndex;
      renderDictionary();
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn-action-sm btn-action-danger';
    delBtn.textContent = 'Delete';
    delBtn.setAttribute('aria-label', `Delete ${item.word}`);
    delBtn.addEventListener('click', async () => {
      currentSettings.dictionary.splice(realIndex, 1);
      editingDictIndex = null;
      renderDictionary();
      await saveSettingsSilently();
      showToast(`Removed "${item.word}".`);
    });

    wrap.append(editBtn, delBtn);
    tdAct.appendChild(wrap);
    tr.append(tdWord, tdRepl, tdAct);
    dictTbody.appendChild(tr);
  });
}

filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    dictFilter = btn.dataset.filter || 'all';
    filterBtns.forEach((b) => {
      const active = b === btn;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    renderDictionary();
  });
});

dictSearchInput?.addEventListener('input', renderDictionary);

document.getElementById('btn-show-add-modal')?.addEventListener('click', () => {
  if (!addDictBox) return;
  addDictBox.hidden = false;
  newWordInput?.focus();
});

document.getElementById('btn-cancel-word')?.addEventListener('click', () => {
  if (addDictBox) addDictBox.hidden = true;
  if (newWordInput) newWordInput.value = '';
  if (newReplaceInput) newReplaceInput.value = '';
});

addDictBox?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const word = (newWordInput?.value || '').trim();
  const replacement = (newReplaceInput?.value || '').trim();
  if (!word) return;
  if (!currentSettings.dictionary) currentSettings.dictionary = [];
  currentSettings.dictionary.push({ word, replacement: replacement || null });
  addDictBox.hidden = true;
  if (newWordInput) newWordInput.value = '';
  if (newReplaceInput) newReplaceInput.value = '';
  renderDictionary();
  await saveSettingsSilently();
  showToast(`Added "${word}" to Dictionary.`);
});

// ---------------------------------------------------------------------------
// 5. History Feed & Honest Metrics (inline edit, two-step clear)
// ---------------------------------------------------------------------------

async function loadHistoryFromBackend() {
  try {
    const entries = await invoke('get_history');
    if (Array.isArray(entries)) {
      dictHistory = entries;
      updateHistoryUI();
    }
  } catch (e) {
    console.error('get_history failed:', e);
  }
}

function sourceLabel(entry) {
  if (entry.source === 'file') return 'Audio file';
  if (entry.source === 'dictation') return 'Dictation';
  return 'Saved';
}

function updateHistoryUI() {
  const container = document.getElementById('history-list');
  const statWords = document.getElementById('stat-words');
  const statEntries = document.getElementById('stat-entries');
  const statAvg = document.getElementById('stat-avg');
  const clearBtn = document.getElementById('btn-clear-history');

  if (!container) return;
  container.innerHTML = '';

  const totalWords = dictHistory.reduce((sum, entry) => {
    const n = Number.isFinite(entry.word_count) && entry.word_count > 0
      ? entry.word_count
      : (entry.text || '').split(/\s+/).filter(Boolean).length;
    return sum + n;
  }, 0);
  const count = dictHistory.length;
  const avg = count ? Math.round(totalWords / count) : 0;

  if (statWords) statWords.textContent = totalWords.toLocaleString();
  if (statEntries) statEntries.textContent = count.toLocaleString();
  if (statAvg) statAvg.innerHTML = `${avg} <small>words</small>`;
  if (clearBtn) clearBtn.disabled = count === 0;

  if (count === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state-card';
    empty.innerHTML = `
      <svg viewBox="0 0 24 24" width="26" height="26" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path>
        <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
        <line x1="12" y1="19" x2="12" y2="22"></line>
      </svg>
      <h3>No transcriptions yet</h3>
      <p>Press ${escapeHtml(formatHotkeyShort(currentSettings.hotkey))} anywhere on your Mac, or drop an audio file above.</p>
    `;
    container.appendChild(empty);
    return;
  }

  dictHistory.forEach((entry) => {
    const card = document.createElement('article');
    card.className = 'history-card';

    const meta = document.createElement('div');
    meta.className = 'history-meta';
    const time = document.createElement('span');
    time.textContent = entry.timestamp || 'Saved';
    const src = document.createElement('span');
    src.textContent = `${sourceLabel(entry)} · ${entry.word_count || 0} words`;
    meta.append(time, src);
    card.appendChild(meta);

    if (editingHistoryId === entry.id) {
      const area = document.createElement('textarea');
      area.className = 'history-edit-area';
      area.value = entry.text;
      area.setAttribute('aria-label', 'Edit transcript');

      const actions = document.createElement('div');
      actions.className = 'history-actions';

      const commit = async () => {
        const next = area.value.trim();
        if (!next) return;
        try {
          dictHistory = await invoke('update_history_item', { id: entry.id, newText: next });
        } catch (e) {
          showToast(`Could not update: ${errorText(e)}`, 3600);
        }
        editingHistoryId = null;
        updateHistoryUI();
      };

      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'btn-action-sm';
      saveBtn.textContent = 'Save';
      saveBtn.addEventListener('click', commit);

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'btn-action-sm';
      cancelBtn.textContent = 'Cancel';
      cancelBtn.addEventListener('click', () => {
        editingHistoryId = null;
        updateHistoryUI();
      });

      area.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); commit(); }
        if (e.key === 'Escape') { editingHistoryId = null; updateHistoryUI(); }
      });

      actions.append(saveBtn, cancelBtn);
      card.append(area, actions);
      container.appendChild(card);
      area.focus();
      return;
    }

    const p = document.createElement('p');
    p.className = 'history-text';
    p.textContent = entry.text;
    card.appendChild(p);

    const actions = document.createElement('div');
    actions.className = 'history-actions';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn-action-sm';
    copyBtn.textContent = 'Copy';
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(entry.text);
        copyBtn.textContent = 'Copied';
        setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1600);
      } catch {
        showToast('Could not copy to clipboard.');
      }
    });

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn-action-sm';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => {
      editingHistoryId = entry.id;
      updateHistoryUI();
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn-action-sm btn-action-danger';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', async () => {
      try {
        dictHistory = await invoke('delete_history_item', { id: entry.id });
      } catch (e) {
        showToast(`Delete failed: ${errorText(e)}`, 3600);
      }
      updateHistoryUI();
    });

    actions.append(copyBtn, editBtn, delBtn);
    card.appendChild(actions);
    container.appendChild(card);
  });
}

// Two-step inline confirmation for Clear History (no accidental wipe)
const btnClearHistory = document.getElementById('btn-clear-history');
const btnClearConfirm = document.getElementById('btn-clear-confirm');
const btnClearCancel  = document.getElementById('btn-clear-cancel');

function resetClearConfirm() {
  if (clearConfirmTimer) { clearTimeout(clearConfirmTimer); clearConfirmTimer = null; }
  if (btnClearHistory) btnClearHistory.hidden = false;
  if (btnClearConfirm) btnClearConfirm.hidden = true;
  if (btnClearCancel) btnClearCancel.hidden = true;
}

btnClearHistory?.addEventListener('click', () => {
  if (!dictHistory.length) return;
  btnClearHistory.hidden = true;
  if (btnClearConfirm) btnClearConfirm.hidden = false;
  if (btnClearCancel) btnClearCancel.hidden = false;
  clearConfirmTimer = setTimeout(resetClearConfirm, 6000);
});

btnClearCancel?.addEventListener('click', resetClearConfirm);

btnClearConfirm?.addEventListener('click', async () => {
  resetClearConfirm();
  try {
    await invoke('clear_history');
    dictHistory = [];
    updateHistoryUI();
    showToast('History cleared.');
  } catch (e) {
    showToast(`Could not clear history: ${errorText(e)}`, 3600);
  }
});

listen('transcript_final', ({ payload }) => {
  if (!payload) return;
  if (payload.entry) {
    dictHistory = dictHistory.filter((e) => e.id !== payload.entry.id);
    dictHistory.unshift(payload.entry);
    updateHistoryUI();
  } else if (payload.text) {
    loadHistoryFromBackend();
  }
});

// ---------------------------------------------------------------------------
// 6. Settings Load / Save / Test / Whisper Models
// ---------------------------------------------------------------------------

const hotkeyInput  = document.getElementById('hotkey-input');
const audioSelect  = document.getElementById('audio-device-select');
const modelSelect  = document.getElementById('model-select');
const saveBtn      = document.getElementById('save-btn');
const cancelBtn    = document.getElementById('cancel-btn');
const saveStatus   = document.getElementById('save-status');
const toggleSound  = document.getElementById('toggle-sound-effects');
const toggleLive   = document.getElementById('toggle-live-typing');
const toggleRoute  = document.getElementById('toggle-smart-routing');

function currentSpeechEngine() {
  return document.querySelector('input[name="speech-engine"]:checked')?.value || 'whisper';
}

function updateWhisperCardVisibility() {
  const engine = currentSpeechEngine();
  const card = document.getElementById('whisper-models-card');
  if (card) card.hidden = engine !== 'whisper';
  syncEngineCopy(engine);
}

function setModelPath(path) {
  if (!modelSelect) return;
  let opt = Array.from(modelSelect.options).find((o) => o.value === path);
  if (!opt) {
    opt = document.createElement('option');
    opt.value = path;
    opt.textContent = path.split('/').pop() || path;
    modelSelect.appendChild(opt);
  }
  modelSelect.value = path;
}

async function renderWhisperModels() {
  const list = document.getElementById('whisper-models-list');
  if (!list) return;
  let catalog = [];
  try {
    catalog = await invoke('list_model_catalog');
  } catch {
    list.textContent = 'Could not load the model catalog.';
    return;
  }

  const chosen = currentSettings.model_path || '';
  list.innerHTML = '';
  catalog.forEach((m) => {
    const row = document.createElement('div');
    row.className = 'whisper-model-row';
    const isChosen = chosen ? (chosen === m.path) : (m.id === 'base.en');

    const info = document.createElement('div');
    info.className = 'whisper-model-info';
    const strong = document.createElement('strong');
    strong.textContent = m.label;
    const span = document.createElement('span');
    span.textContent = `${m.note} · ~${m.approx_mb} MB`;
    info.append(strong, span);

    const ctl = document.createElement('div');
    ctl.className = 'whisper-model-ctl';
    if (m.installed) {
      const lbl = document.createElement('label');
      lbl.className = 'whisper-model-use';
      const r = document.createElement('input');
      r.type = 'radio';
      r.name = 'whisper-model';
      r.value = m.path;
      r.checked = isChosen;
      if (r.checked) setModelPath(m.path);
      r.addEventListener('change', async () => {
        setModelPath(m.path);
        await saveSettingsSilently();
        showToast(`Selected ${m.id}.`);
      });
      lbl.append(r, document.createTextNode(' Active'));
      ctl.appendChild(lbl);
    } else {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-secondary btn-sm';
      btn.textContent = `Download (${m.approx_mb} MB)`;
      const prog = document.createElement('span');
      prog.className = 'whisper-model-prog';
      prog.id = `wprog-${m.id}`;
      btn.addEventListener('click', () => downloadWhisperModel(m, btn, prog));
      ctl.append(btn, prog);
    }
    row.append(info, ctl);
    list.appendChild(row);
  });
}

async function downloadWhisperModel(m, btn, prog) {
  btn.disabled = true;
  prog.textContent = 'Starting…';
  try {
    await invoke('download_model', { id: m.id });
    setModelPath(m.path);
    await renderWhisperModels();
    await saveSettingsSilently();
    showToast(`Downloaded & verified ${m.id}.`);
  } catch (e) {
    prog.textContent = 'Failed';
    btn.disabled = false;
    showToast(`Download failed: ${errorText(e)}`, 4500);
  }
}

listen('model_download_progress', ({ payload }) => {
  if (!payload?.id) return;
  const prog = document.getElementById(`wprog-${payload.id}`);
  if (prog) prog.textContent = payload.pct >= 0 ? `${payload.pct}%` : '…';
});

document.querySelectorAll('input[name="speech-engine"]').forEach((r) => {
  r.addEventListener('change', async () => {
    updateWhisperCardVisibility();
    await saveSettingsSilently();
    showToast(`Engine switched to ${currentSpeechEngine() === 'whisper' ? 'Whisper' : 'Apple on-device'}.`);
  });
});

function buildSettingsObject() {
  const selectedEngine = document.querySelector('input[name="engine-type"]:checked')?.value || 'None';
  let cleanup;
  if (selectedEngine === 'LocalOllama') {
    cleanup = {
      type: 'LocalOllama',
      url: ollamaLocalUrl.value.trim() || 'http://localhost:11434',
      model: ollamaLocalModel.value.trim() || 'llama3.1:8b',
      prompt: aiCustomPrompt.value.trim() || null,
    };
  } else if (selectedEngine === 'OpenAiCompat') {
    cleanup = {
      type: 'OpenAiCompat',
      url: oaiUrl.value.trim() || 'https://api.openai.com',
      model: oaiModel.value.trim() || 'gpt-4o-mini',
      keychain_account: 'cleanup_openai_compat_key',
      prompt: aiCustomPrompt.value.trim() || null,
    };
  } else {
    cleanup = { type: 'None' };
  }

  const speechEngine = currentSpeechEngine();
  return {
    hotkey: hotkeyInput?.value.trim() || 'CmdOrCtrl+Shift+D',
    engine: speechEngine,
    model_path: speechEngine === 'whisper' ? (modelSelect?.value || '') : '',
    audio_device: audioSelect?.value || '',
    cleanup,
    dictionary: currentSettings.dictionary || [],
    live_typing: toggleLive ? toggleLive.checked : false,
    smart_routing: toggleRoute ? toggleRoute.checked : true,
    smart_mode: currentSmartMode || 'auto',
    sound_effects: toggleSound ? toggleSound.checked : true,
  };
}

async function saveSettingsSilently() {
  try {
    const updated = buildSettingsObject();
    await invoke('set_settings', { newSettings: updated });
    currentSettings = updated;
    syncHotkeyBadges(updated.hotkey);
  } catch (e) {
    console.error('Silent save failed:', e);
    showToast(`Could not save: ${errorText(e)}`, 4000);
  }
}

async function loadSettings() {
  try {
    currentSettings = await invoke('get_settings');
  } catch (e) {
    console.error('get_settings failed:', e);
    return;
  }

  if (hotkeyInput) hotkeyInput.value = currentSettings.hotkey ?? 'CmdOrCtrl+Shift+D';
  syncHotkeyBadges(currentSettings.hotkey);

  // Audio devices (reset before repopulating so Discard does not duplicate options)
  if (audioSelect) {
    audioSelect.innerHTML = '<option value="">System Default Microphone</option>';
    try {
      const devices = await invoke('list_audio_devices');
      devices.forEach((name) => {
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        if (name === currentSettings.audio_device) opt.selected = true;
        audioSelect.appendChild(opt);
      });
    } catch (e) {
      console.warn('list_audio_devices failed:', e);
    }
  }

  if (modelSelect) {
    modelSelect.innerHTML = '<option value="">Default</option>';
    try {
      const models = await invoke('list_models');
      models.forEach((m) => {
        const opt = document.createElement('option');
        opt.value = m.path;
        opt.textContent = m.name;
        if (m.path === currentSettings.model_path) opt.selected = true;
        modelSelect.appendChild(opt);
      });
    } catch (e) {
      console.warn('list_models failed:', e);
    }
  }

  const engine = currentSettings.engine === 'apple' ? 'apple' : 'whisper';
  const sr = document.querySelector(`input[name="speech-engine"][value="${engine}"]`);
  if (sr) sr.checked = true;
  await renderWhisperModels();
  updateWhisperCardVisibility();

  const cleanup = currentSettings.cleanup ?? { type: 'None' };
  const engineType = cleanup.type ?? 'None';
  const radio = document.querySelector(`input[name="engine-type"][value="${engineType}"]`);
  if (radio) radio.checked = true;

  if (engineType === 'LocalOllama') {
    ollamaLocalUrl.value = cleanup.url ?? 'http://localhost:11434';
    ollamaLocalModel.value = cleanup.model ?? 'llama3.1:8b';
  } else if (engineType === 'OpenAiCompat') {
    oaiUrl.value = cleanup.url ?? 'https://api.openai.com';
    oaiModel.value = cleanup.model ?? 'gpt-4o-mini';
  }
  aiCustomPrompt.value = cleanup.prompt ?? '';
  highlightActiveStyle(cleanup.prompt);
  updateAiEngineVisibility(engineType);

  if (toggleLive) toggleLive.checked = currentSettings.live_typing === true;
  if (toggleRoute) toggleRoute.checked = currentSettings.smart_routing !== false;
  if (toggleSound) toggleSound.checked = currentSettings.sound_effects !== false;

  currentSmartMode = currentSettings.smart_mode || 'auto';
  syncSmartModeChips();
  renderDictionary();
  updateHistoryUI();
}

// Instant save when toggling Earcons so the Bubble updates immediately
toggleSound?.addEventListener('change', async () => {
  await saveSettingsSilently();
  showToast(toggleSound.checked ? 'Sound cues on.' : 'Sound cues muted.');
});

saveBtn?.addEventListener('click', async () => {
  if (saveStatus) {
    saveStatus.textContent = 'Saving…';
    saveStatus.className = 'save-status-msg';
  }
  try {
    const updated = buildSettingsObject();
    if (updated.cleanup.type === 'OpenAiCompat' && oaiKey && oaiKey.value.trim()) {
      await invoke('set_keychain_secret', {
        account: updated.cleanup.keychain_account,
        secret: oaiKey.value.trim(),
      });
      oaiKey.value = '';
      await refreshKeychainStatus();
    }
    await invoke('set_settings', { newSettings: updated });
    currentSettings = updated;
    syncHotkeyBadges(updated.hotkey);
    if (saveStatus) {
      saveStatus.textContent = 'Saved.';
      saveStatus.className = 'save-status-msg success';
      setTimeout(() => { if (saveStatus.textContent === 'Saved.') saveStatus.textContent = ''; }, 3000);
    }
  } catch (e) {
    if (saveStatus) {
      saveStatus.textContent = `Save failed: ${errorText(e)}`;
      saveStatus.className = 'save-status-msg error';
    }
  }
});

cancelBtn?.addEventListener('click', () => {
  loadSettings().catch(console.error);
  if (saveStatus) {
    saveStatus.textContent = 'Changes discarded.';
    saveStatus.className = 'save-status-msg';
    setTimeout(() => { saveStatus.textContent = ''; }, 2400);
  }
});

// Cleanup model discovery & connection test
const cleanupModelsBtn  = document.getElementById('cleanup-models-btn');
const cleanupModelsList = document.getElementById('cleanup-models-list');
const cleanupModelsData = document.getElementById('cleanup-models');

function activeModelInput() {
  const t = document.querySelector('input[name="engine-type"]:checked')?.value;
  if (t === 'LocalOllama') return ollamaLocalModel;
  if (t === 'OpenAiCompat') return oaiModel;
  return null;
}

cleanupModelsBtn?.addEventListener('click', async () => {
  const updated = buildSettingsObject();
  if (!updated.cleanup || updated.cleanup.type === 'None') {
    cleanupModelsList.textContent = 'Pick Local Ollama or Cloud AI first.';
    return;
  }
  cleanupModelsBtn.disabled = true;
  cleanupModelsList.textContent = 'Querying endpoint…';
  try {
    if (updated.cleanup.type === 'OpenAiCompat' && oaiKey && oaiKey.value.trim()) {
      await invoke('set_keychain_secret', {
        account: updated.cleanup.keychain_account,
        secret: oaiKey.value.trim(),
      });
      oaiKey.value = '';
      await refreshKeychainStatus();
    }
    const models = await invoke('list_cleanup_models', { settings: updated });
    cleanupModelsData.innerHTML = '';
    models.forEach((m) => {
      const o = document.createElement('option');
      o.value = m;
      cleanupModelsData.appendChild(o);
    });
    cleanupModelsList.innerHTML = '';
    if (!models.length) {
      cleanupModelsList.textContent = 'No usable chat models reported by that endpoint.';
      return;
    }
    const intro = document.createElement('span');
    intro.textContent = `${models.length} model${models.length === 1 ? '' : 's'}:`;
    cleanupModelsList.appendChild(intro);
    models.forEach((m) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'btn-preset';
      chip.textContent = m;
      chip.addEventListener('click', async () => {
        const input = activeModelInput();
        if (!input) return;
        input.value = m;
        cleanupModelsList.querySelectorAll('.btn-preset').forEach((b) => b.classList.remove('active'));
        chip.classList.add('active');
        await saveSettingsSilently();
        showToast(`Model set to ${m}.`);
      });
      cleanupModelsList.appendChild(chip);
    });
  } catch (e) {
    cleanupModelsList.textContent = `Could not list models: ${errorText(e)}`;
  } finally {
    cleanupModelsBtn.disabled = false;
  }
});

testBtn?.addEventListener('click', async () => {
  const settings = buildSettingsObject();
  if (settings.cleanup.type === 'None') {
    testResult.textContent = 'AI Cleanup is off.';
    testResult.className = 'test-result-msg';
    return;
  }
  testBtn.disabled = true;
  testResult.textContent = `Testing ${settings.cleanup.model}…`;
  testResult.className = 'test-result-msg';
  try {
    if (settings.cleanup.type === 'OpenAiCompat' && oaiKey && oaiKey.value.trim()) {
      await invoke('set_keychain_secret', {
        account: settings.cleanup.keychain_account,
        secret: oaiKey.value.trim(),
      });
      oaiKey.value = '';
      await refreshKeychainStatus();
    }
    const result = await invoke('test_cleanup', { settings });
    const sample = (result.output || '').replace(/[\r\n]+/g, ' ').trim();
    testResult.textContent = `${result.latency_ms} ms · "${sample}"`;
    testResult.className = 'test-result-msg success';
  } catch (e) {
    testResult.textContent = `Failed: ${errorText(e, 'Check endpoint URL and key.')}`;
    testResult.className = 'test-result-msg error';
  } finally {
    testBtn.disabled = false;
  }
});

// ---------------------------------------------------------------------------
// 7. Accessibility Permission & Local Folder / Diagnostics
// ---------------------------------------------------------------------------

const accessBadge    = document.getElementById('accessibility-badge');
const grantAccessBtn = document.getElementById('btn-grant-accessibility');

async function updateAccessibilityUI() {
  try {
    const ok = await invoke('check_accessibility');
    if (accessBadge) {
      accessBadge.className = ok ? 'perm-badge perm-badge-success' : 'perm-badge perm-badge-warning';
      accessBadge.innerHTML = `<span class="perm-dot" aria-hidden="true"></span><span>${ok ? 'Granted' : 'Action required'}</span>`;
    }
    const onboardBadge = document.getElementById('onboard-perm-badge');
    if (onboardBadge) {
      onboardBadge.className = ok ? 'perm-badge perm-badge-success' : 'perm-badge perm-badge-warning';
      onboardBadge.innerHTML = `<span class="perm-dot" aria-hidden="true"></span><span>${ok ? 'Granted' : 'Action required'}</span>`;
    }
  } catch (e) {
    console.warn('check_accessibility failed:', e);
  }
}

grantAccessBtn?.addEventListener('click', () => {
  invoke('request_accessibility').catch(console.error);
});

document.getElementById('btn-open-config-dir')?.addEventListener('click', () => {
  invoke('open_app_folder').catch(console.error);
});

document.getElementById('btn-copy-diagnostics')?.addEventListener('click', async () => {
  const status = document.getElementById('diagnostics-status');
  try {
    const report = await invoke('diagnostics_report');
    await navigator.clipboard.writeText(report);
    if (status) status.textContent = 'Copied (no transcripts or keys).';
    showToast('Diagnostics copied to clipboard.');
  } catch (e) {
    if (status) status.textContent = `Failed: ${errorText(e)}`;
  }
});

window.addEventListener('focus', () => {
  updateAccessibilityUI();
  loadHistoryFromBackend();
});

// ---------------------------------------------------------------------------
// 8. Real Live Voice Card + Real `audio_level` Visualizer
// ---------------------------------------------------------------------------

const voiceInputBtn    = document.getElementById('voice-input-btn');
const voiceFreqBars    = document.getElementById('voice-freq-bars');
const voiceTimerEl     = document.getElementById('voice-timer');
const voiceHintMsg     = document.getElementById('voice-hint-msg');
const voiceStatusLabel = document.getElementById('voice-status-label');
const voiceStatusDot   = document.getElementById('voice-status-dot');
const voiceZone        = document.getElementById('voice-interactive-zone');
const onboardMicBars   = document.getElementById('onboard-mic-bars');
const onboardTestMic   = document.getElementById('onboard-test-mic-btn');
const onboardTestHint  = document.getElementById('onboard-test-hint');
const onboardResult    = document.getElementById('onboard-live-result');

const BAR_COUNT = 14;
const BAR_WEIGHTS = [0.32, 0.48, 0.64, 0.78, 0.9, 0.98, 1.0, 1.0, 0.98, 0.9, 0.78, 0.64, 0.48, 0.32];
const barVals = new Float32Array(BAR_COUNT);
let liveLevel = 0;
let meterRaf = 0;
let meterPhase = 0;
let timerInterval = null;
let elapsedSec = 0;

function ensureBars(container, cls, count) {
  if (!container || container.children.length === count) return;
  container.innerHTML = '';
  for (let i = 0; i < count; i++) {
    const b = document.createElement('span');
    b.className = cls;
    container.appendChild(b);
  }
}

ensureBars(voiceFreqBars, 'voice-freq-bar', BAR_COUNT);
ensureBars(onboardMicBars, 'meter-bar', BAR_COUNT);

function startLiveMeter() {
  if (meterRaf || reduceMotion.matches) return;
  const tick = () => {
    meterPhase += 0.14;
    const mid = (BAR_COUNT - 1) / 2;
    const homeBars = voiceFreqBars ? voiceFreqBars.children : [];
    const wizBars = onboardMicBars ? onboardMicBars.children : [];
    for (let i = 0; i < BAR_COUNT; i++) {
      const dist = Math.abs(i - mid);
      const breath = 0.08 + 0.06 * Math.sin(meterPhase - dist * 0.55);
      const target = Math.min(1, Math.max(breath, liveLevel * BAR_WEIGHTS[i]));
      const rate = target > barVals[i] ? 0.42 : 0.15;
      barVals[i] += (target - barVals[i]) * rate;
      const t = `scaleY(${(0.16 + barVals[i] * 0.84).toFixed(3)})`;
      if (homeBars[i]) homeBars[i].style.transform = t;
      if (wizBars[i]) wizBars[i].style.transform = t;
    }
    liveLevel *= 0.88;
    meterRaf = requestAnimationFrame(tick);
  };
  meterRaf = requestAnimationFrame(tick);
}

function stopLiveMeter() {
  if (meterRaf) {
    cancelAnimationFrame(meterRaf);
    meterRaf = 0;
  }
  liveLevel = 0;
  barVals.fill(0);
  [voiceFreqBars, onboardMicBars].forEach((c) => {
    if (!c) return;
    Array.from(c.children).forEach((b) => { b.style.transform = 'scaleY(0.18)'; });
  });
}

function formatTimer(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function updateVoiceUI(status, message = '') {
  if (status === 'Listening') {
    isVoiceActive = true;
    voiceInputBtn?.classList.add('listening');
    voiceInputBtn?.setAttribute('aria-pressed', 'true');
    onboardTestMic?.classList.add('listening');
    onboardTestMic?.setAttribute('aria-pressed', 'true');
    voiceStatusDot?.classList.add('status-dot--live');
    if (voiceStatusLabel) voiceStatusLabel.textContent = 'Listening';
    if (voiceHintMsg) voiceHintMsg.textContent = 'Speak naturally. Click again to finish and insert.';
    if (onboardTestHint) onboardTestHint.textContent = 'Listening… click again to transcribe.';
    startLiveMeter();
    if (!timerInterval) {
      elapsedSec = 0;
      if (voiceTimerEl) voiceTimerEl.textContent = '00:00';
      timerInterval = setInterval(() => {
        elapsedSec++;
        if (voiceTimerEl) voiceTimerEl.textContent = formatTimer(elapsedSec);
      }, 1000);
    }
    return;
  }

  if (status === 'Transcribing') {
    isVoiceActive = false;
    stopLiveMeter();
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
    voiceInputBtn?.classList.remove('listening');
    voiceInputBtn?.setAttribute('aria-pressed', 'false');
    onboardTestMic?.classList.remove('listening');
    onboardTestMic?.setAttribute('aria-pressed', 'false');
    voiceStatusDot?.classList.remove('status-dot--live');
    if (voiceStatusLabel) voiceStatusLabel.textContent = 'Transcribing…';
    if (voiceHintMsg) voiceHintMsg.textContent = 'Running local transcription…';
    if (onboardTestHint) onboardTestHint.textContent = 'Transcribing…';
    return;
  }

  isVoiceActive = false;
  stopLiveMeter();
  if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
  elapsedSec = 0;
  if (voiceTimerEl) voiceTimerEl.textContent = '00:00';
  voiceInputBtn?.classList.remove('listening');
  voiceInputBtn?.setAttribute('aria-pressed', 'false');
  onboardTestMic?.classList.remove('listening');
  onboardTestMic?.setAttribute('aria-pressed', 'false');
  voiceStatusDot?.classList.remove('status-dot--live');

  if (status === 'Error') {
    if (voiceStatusLabel) voiceStatusLabel.textContent = 'Error';
    if (voiceHintMsg) voiceHintMsg.textContent = message || 'Dictation failed. Check permissions in Settings.';
    if (onboardTestHint) onboardTestHint.textContent = message || 'Dictation error.';
  } else {
    if (voiceStatusLabel) voiceStatusLabel.textContent = 'Ready to record';
    if (voiceHintMsg) {
      voiceHintMsg.innerHTML = `Click the mic or press <kbd>${escapeHtml(formatHotkeyShort(currentSettings.hotkey))}</kbd> anywhere on your Mac.`;
    }
  }
}

async function toggleVoiceDictation() {
  if (!isVoiceActive) {
    try {
      await invoke('start_dictation');
    } catch (e) {
      updateVoiceUI('Error', errorText(e, 'Could not start microphone.'));
    }
  } else {
    try {
      await invoke('stop_dictation');
    } catch (e) {
      updateVoiceUI('Error', errorText(e, 'Could not stop dictation.'));
    }
  }
}

voiceInputBtn?.addEventListener('click', (e) => {
  e.stopPropagation();
  toggleVoiceDictation();
});
voiceZone?.addEventListener('click', (e) => {
  if (e.target.closest('#voice-input-btn')) return;
  toggleVoiceDictation();
});
onboardTestMic?.addEventListener('click', toggleVoiceDictation);

listen('state_change', ({ payload }) => {
  if (payload?.status) updateVoiceUI(payload.status, payload.message);
});

listen('audio_level', ({ payload }) => {
  const level = typeof payload?.level === 'number' && Number.isFinite(payload.level)
    ? Math.max(0, Math.min(1, payload.level))
    : 0;
  if (level > liveLevel) liveLevel = level;
});

listen('transcript_partial', ({ payload }) => {
  if (payload?.text && isVoiceActive) {
    if (voiceHintMsg) voiceHintMsg.textContent = payload.text;
    if (onboardResult) onboardResult.textContent = payload.text;
  }
});

listen('transcript_final', ({ payload }) => {
  if (payload?.text && onboardResult) {
    onboardResult.textContent = `Captured: "${payload.text}"`;
    if (onboardTestHint) onboardTestHint.textContent = 'Dictation worked!';
  }
});

// ---------------------------------------------------------------------------
// 9. Real File Transcription (native open dialog + Tauri drag-drop + progress)
// ---------------------------------------------------------------------------

const audioDropzone      = document.getElementById('audio-dropzone');
const uploadIdle         = document.getElementById('upload-icon-bg');
const audioChipContainer = document.getElementById('audio-chip-container');
const btnRemoveAudio     = document.getElementById('btn-remove-audio');
const waveformContainer  = document.getElementById('waveform-container');
const audioFilename      = document.getElementById('audio-filename');
const uploadStatusText   = document.getElementById('upload-transcribe-status');
const uploadProgress     = document.getElementById('upload-progress');
const uploadProgressBar  = document.getElementById('upload-progress-bar');
const uploadResultBox    = document.getElementById('upload-result-box');
const uploadResultText   = document.getElementById('upload-result-text');
const uploadResultMeta   = document.getElementById('upload-result-meta');
const btnCopyFileResult  = document.getElementById('btn-copy-file-result');

function renderDeterministicWaveform(seedText, width = 240, height = 34, bars = 40) {
  if (!waveformContainer) return;
  let h = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    h ^= seedText.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const bw = 3;
  const gap = 3;
  const total = (bw + gap) * bars - gap;
  const ox = Math.max(0, (width - total) / 2);
  let rects = '';
  for (let i = 0; i < bars; i++) {
    h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
    const t = ((h >>> 0) % 1000) / 1000;
    const env = Math.sin((i / (bars - 1)) * Math.PI);
    const barH = Math.max(4, Math.round((0.18 + t * 0.82) * (0.45 + 0.55 * env) * (height - 4)));
    const x = ox + i * (bw + gap);
    const y = (height - barH) / 2;
    rects += `<rect x="${x}" y="${y}" width="${bw}" height="${barH}" rx="1.5" fill="currentColor" opacity="${(0.3 + t * 0.65).toFixed(2)}"/>`;
  }
  waveformContainer.innerHTML = `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${rects}</svg>`;
}

function resetFileCard() {
  if (audioChipContainer) audioChipContainer.hidden = true;
  if (uploadIdle) uploadIdle.hidden = false;
  if (uploadProgress) uploadProgress.hidden = true;
  if (uploadProgressBar) uploadProgressBar.style.width = '0%';
  if (uploadResultBox) uploadResultBox.hidden = true;
  if (uploadStatusText) {
    uploadStatusText.textContent = '';
    uploadStatusText.className = 'upload-status-text';
  }
}

async function runFileTranscription(path) {
  if (!path || isTranscribingFile) return;
  const name = path.split('/').pop() || path;
  isTranscribingFile = true;

  if (audioFilename) audioFilename.textContent = name;
  renderDeterministicWaveform(name);
  if (uploadIdle) uploadIdle.hidden = true;
  if (audioChipContainer) audioChipContainer.hidden = false;
  if (uploadResultBox) uploadResultBox.hidden = true;
  if (uploadProgress) uploadProgress.hidden = false;
  if (uploadProgressBar) uploadProgressBar.style.width = '2%';
  if (uploadStatusText) {
    uploadStatusText.textContent = 'Decoding and transcribing locally…';
    uploadStatusText.className = 'upload-status-text uploading';
  }

  try {
    const res = await invoke('transcribe_file', { path });
    if (uploadProgressBar) uploadProgressBar.style.width = '100%';
    if (uploadStatusText) {
      uploadStatusText.textContent = 'Done · saved to Recent transcriptions.';
      uploadStatusText.className = 'upload-status-text success';
    }
    if (uploadResultBox) uploadResultBox.hidden = false;
    if (uploadResultText) uploadResultText.textContent = res.text || '';
    if (uploadResultMeta) {
      uploadResultMeta.textContent = `${res.audio_seconds.toFixed(1)}s audio · ${(res.elapsed_ms / 1000).toFixed(2)}s`;
    }
    if (res.entry) {
      dictHistory = dictHistory.filter((e) => e.id !== res.entry.id);
      dictHistory.unshift(res.entry);
      updateHistoryUI();
    }
  } catch (e) {
    if (uploadProgress) uploadProgress.hidden = true;
    if (uploadStatusText) {
      uploadStatusText.textContent = errorText(e, 'Could not transcribe that file.');
      uploadStatusText.className = 'upload-status-text error';
    }
  } finally {
    isTranscribingFile = false;
  }
}

listen('file_transcribe_progress', ({ payload }) => {
  const pct = typeof payload?.pct === 'number' ? Math.max(0, Math.min(100, payload.pct)) : 0;
  if (uploadProgressBar) uploadProgressBar.style.width = `${pct}%`;
  if (uploadStatusText && isTranscribingFile) {
    uploadStatusText.textContent = pct > 0 && pct < 100
      ? `Transcribing locally… ${pct}%`
      : 'Decoding and transcribing locally…';
  }
});

async function openFilePicker() {
  if (isTranscribingFile) return;
  try {
    const chosen = await invoke('pick_audio_file');
    if (chosen) await runFileTranscription(chosen);
  } catch (e) {
    if (uploadStatusText) {
      uploadStatusText.textContent = errorText(e, 'Could not open file picker.');
      uploadStatusText.className = 'upload-status-text error';
    }
  }
}

audioDropzone?.addEventListener('click', (e) => {
  if (e.target.closest('#btn-remove-audio')) return;
  openFilePicker();
});
audioDropzone?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    openFilePicker();
  }
});

btnRemoveAudio?.addEventListener('click', (e) => {
  e.stopPropagation();
  if (!isTranscribingFile) resetFileCard();
});

btnCopyFileResult?.addEventListener('click', async () => {
  const text = uploadResultText?.textContent || '';
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    btnCopyFileResult.textContent = 'Copied';
    setTimeout(() => { btnCopyFileResult.textContent = 'Copy'; }, 1600);
  } catch {
    showToast('Could not copy to clipboard.');
  }
});

// Tauri native drag-and-drop delivers real filesystem paths
try {
  getCurrentWebview().onDragDropEvent((event) => {
    const p = event.payload;
    if (!p) return;
    if (p.type === 'enter' || p.type === 'over') {
      audioDropzone?.classList.add('dragover');
    } else if (p.type === 'leave') {
      audioDropzone?.classList.remove('dragover');
    } else if (p.type === 'drop') {
      audioDropzone?.classList.remove('dragover');
      const paths = Array.isArray(p.paths) ? p.paths : [];
      const audio = paths.find((fp) => /\.(wav|mp3|m4a|aac|flac|ogg|oga|aif|aiff|caf|mp4|mov)$/i.test(fp));
      if (audio) {
        switchTab('home');
        runFileTranscription(audio);
      } else if (paths.length) {
        showToast('Drop a WAV, MP3, M4A, AAC, FLAC, OGG, AIFF, or CAF file.', 3600);
      }
    }
  }).catch((e) => console.warn('drag-drop unavailable:', e));
} catch {
  // Opened outside Tauri runtime; native drag-drop is unavailable.
}

// ---------------------------------------------------------------------------
// 10. Smart Context Mode Bar (wired to Rust `set_smart_mode`)
// ---------------------------------------------------------------------------

const heroAppName    = document.getElementById('hero-app-name');
const heroAppMode    = document.getElementById('hero-app-mode');
const smartModeChips = Array.from(document.querySelectorAll('.mode-chip[data-mode]'));

const MODE_LABELS = {
  code: 'Code Mode',
  chat: 'Casual Chat',
  email: 'Email',
  pro: 'Pro Prose',
};

function syncSmartModeChips() {
  smartModeChips.forEach((chip) => {
    const active = chip.dataset.mode === currentSmartMode;
    chip.classList.toggle('active', active);
    chip.setAttribute('aria-pressed', String(active));
  });
  if (currentDetectedApp) updateSmartModeDisplay(currentDetectedApp);
}

function updateSmartModeDisplay(app) {
  if (!app) return;
  currentDetectedApp = app;
  if (heroAppName) heroAppName.textContent = app.name || 'Active App';
  if (heroAppMode) {
    heroAppMode.textContent = currentSmartMode === 'auto'
      ? (app.mode_label || 'Auto-Detect')
      : (MODE_LABELS[currentSmartMode] || 'Custom');
  }
}

smartModeChips.forEach((chip) => {
  chip.addEventListener('click', async () => {
    currentSmartMode = chip.dataset.mode || 'auto';
    syncSmartModeChips();
    try {
      await invoke('set_smart_mode', { mode: currentSmartMode });
      showToast(currentSmartMode === 'auto' ? 'Cleanup mode: Auto-Detect.' : `Cleanup mode: ${MODE_LABELS[currentSmartMode]}.`);
    } catch (e) {
      showToast(`Could not update mode: ${errorText(e)}`, 3600);
    }
  });
});

listen('active_app_detected', ({ payload }) => updateSmartModeDisplay(payload));

// ---------------------------------------------------------------------------
// 11. Onboarding Wizard (native <dialog>)
// ---------------------------------------------------------------------------

const onboardingDialog = document.getElementById('onboarding-modal');

function setOnboardStep(step) {
  document.querySelectorAll('.step-dot').forEach((dot) => {
    dot.classList.toggle('active', Number(dot.dataset.step) === step);
  });
  document.querySelectorAll('.onboarding-step').forEach((s, idx) => {
    const isCurrent = idx + 1 === step;
    s.hidden = !isCurrent;
  });
  if (step === 2) updateAccessibilityUI();
}

function openOnboarding() {
  if (!onboardingDialog) return;
  setOnboardStep(1);
  if (typeof onboardingDialog.showModal === 'function') onboardingDialog.showModal();
  else onboardingDialog.setAttribute('open', '');
}

function closeOnboarding() {
  if (!onboardingDialog) return;
  if (typeof onboardingDialog.close === 'function') onboardingDialog.close();
  else onboardingDialog.removeAttribute('open');
  localStorage.setItem('utter_onboarded', 'true');
}

document.getElementById('btn-open-tour')?.addEventListener('click', openOnboarding);
document.getElementById('btn-close-onboarding')?.addEventListener('click', closeOnboarding);
document.getElementById('btn-onboard-next-1')?.addEventListener('click', () => setOnboardStep(2));
document.getElementById('btn-onboard-back-2')?.addEventListener('click', () => setOnboardStep(1));
document.getElementById('btn-onboard-next-2')?.addEventListener('click', () => setOnboardStep(3));
document.getElementById('btn-onboard-back-3')?.addEventListener('click', () => setOnboardStep(2));
document.getElementById('btn-onboard-next-3')?.addEventListener('click', () => setOnboardStep(4));
document.getElementById('btn-onboard-back-4')?.addEventListener('click', () => setOnboardStep(3));
document.getElementById('btn-onboard-open-models')?.addEventListener('click', () => {
  closeOnboarding();
  switchTab('settings');
});
document.getElementById('btn-onboard-finish')?.addEventListener('click', closeOnboarding);
document.getElementById('btn-onboard-grant-access')?.addEventListener('click', () => {
  invoke('request_accessibility').catch(console.error);
});
onboardingDialog?.addEventListener('click', (e) => {
  if (e.target === onboardingDialog) closeOnboarding();
});

// ---------------------------------------------------------------------------
// 12. Startup Warning & Boot
// ---------------------------------------------------------------------------

async function showStartupWarning() {
  try {
    const message = await invoke('get_startup_warning');
    const banner = document.getElementById('startup-banner');
    const text = document.getElementById('startup-banner-text');
    if (message && banner && text) {
      text.textContent = message;
      banner.hidden = false;
    }
  } catch (e) {
    console.warn('get_startup_warning failed:', e);
  }
}

loadSettings().catch(console.error);
loadHistoryFromBackend().catch(console.error);
updateAccessibilityUI();
showStartupWarning();
invoke('get_active_app').then(updateSmartModeDisplay).catch(() => {});
