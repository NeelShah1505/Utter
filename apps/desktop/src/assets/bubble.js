/**
 * bubble.js — Floating glass transcript bubble.
 *
 * Consumes real Tauri backend events:
 *   state_change       { status, message?, app? }
 *   active_app_detected { name, mode, mode_label }
 *   audio_level        { level: 0..1 }   (RMS loudness from utter-audio-feed)
 *   transcript_partial { text }
 *   transcript_final   { text, insert_error? }
 *   settings_updated   { sound_effects, engine, smart_mode }
 */

import { listen } from '@tauri-apps/api/event';
import { invoke } from '@tauri-apps/api/core';

const body           = document.body;
const transcriptEl   = document.getElementById('transcript-text');
const statusLabel    = document.getElementById('status-label');
const hintText       = document.getElementById('hint-text');
const hintHotkey     = document.getElementById('hint-hotkey');
const errorBox       = document.getElementById('error-box');
const errorMessage   = document.getElementById('error-message');
const dismissBtn     = document.getElementById('error-dismiss');
const targetAppIcon  = document.getElementById('target-app-icon');
const targetAppName  = document.getElementById('target-app-name');
const bubbleWaveform = document.getElementById('bubble-waveform');
const waveBars       = bubbleWaveform ? Array.from(bubbleWaveform.querySelectorAll('.b-bar')) : [];

const reduceMotion   = window.matchMedia('(prefers-reduced-motion: reduce)');
const STATE_CLASSES  = ['state-idle', 'state-listening', 'state-transcribing', 'state-error'];

let soundEffectsEnabled = true;
let lastStatus = 'Idle';
let hideTimer = null;

// Real audio level history (9 bars, center-weighted) smoothed via rAF
const LEVEL_WEIGHTS = [0.42, 0.62, 0.80, 0.94, 1.0, 0.94, 0.80, 0.62, 0.42];
const barValues = new Float32Array(waveBars.length);
const barTargets = new Float32Array(waveBars.length);
let latestLevel = 0;
let waveRaf = 0;
let wavePhase = 0;

function formatHotkeyShort(raw) {
  if (!raw) return '⌘⇧D';
  return raw
    .replace(/CmdOrCtrl|CommandOrControl|Super|Cmd|Command/gi, '⌘')
    .replace(/Shift/gi, '⇧')
    .replace(/Alt|Option/gi, '⌥')
    .replace(/Control|Ctrl/gi, '⌃')
    .replace(/\+/g, '');
}

let audioCtx = null;
function playAudioCue(type) {
  if (!soundEffectsEnabled) return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    if (type === 'start') {
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.065);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.start(now);
      osc.stop(now + 0.11);
    } else if (type === 'stop') {
      osc.frequency.setValueAtTime(880.0, now);
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.075);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.start(now);
      osc.stop(now + 0.13);
    }
  } catch {
    // WebView may block audio until first gesture; fail silently.
  }
}

function startWaveLoop() {
  if (waveRaf || reduceMotion.matches || !waveBars.length) return;
  const tick = () => {
    wavePhase += 0.14;
    // Shift trailing bars outward slightly for an organic acoustic ripple
    const mid = Math.floor(waveBars.length / 2);
    for (let i = 0; i < waveBars.length; i++) {
      const dist = Math.abs(i - mid);
      const shimmer = 0.06 + 0.05 * Math.sin(wavePhase - dist * 0.7);
      const energy = Math.max(shimmer, latestLevel * LEVEL_WEIGHTS[i]);
      barTargets[i] = Math.min(1.0, energy);
      const rate = barTargets[i] > barValues[i] ? 0.42 : 0.16;
      barValues[i] += (barTargets[i] - barValues[i]) * rate;
      waveBars[i].style.transform = `scaleY(${(0.16 + barValues[i] * 0.84).toFixed(3)})`;
      waveBars[i].style.opacity = (0.45 + barValues[i] * 0.55).toFixed(2);
    }
    latestLevel *= 0.88;
    waveRaf = requestAnimationFrame(tick);
  };
  waveRaf = requestAnimationFrame(tick);
}

function stopWaveLoop() {
  if (waveRaf) {
    cancelAnimationFrame(waveRaf);
    waveRaf = 0;
  }
  latestLevel = 0;
  barValues.fill(0);
  barTargets.fill(0);
  waveBars.forEach((b) => {
    b.style.transform = 'scaleY(0.18)';
    b.style.opacity = '0.6';
  });
}

const APP_ICONS = {
  code: '<svg viewBox="0 0 24 24" width="11" height="11" stroke="currentColor" stroke-width="2" fill="none"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>',
  chat: '<svg viewBox="0 0 24 24" width="11" height="11" stroke="currentColor" stroke-width="2" fill="none"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>',
  email: '<svg viewBox="0 0 24 24" width="11" height="11" stroke="currentColor" stroke-width="2" fill="none"><rect x="2" y="4" width="20" height="16" rx="2"></rect><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path></svg>',
  pro: '<svg viewBox="0 0 24 24" width="11" height="11" stroke="currentColor" stroke-width="2" fill="none"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>',
};

function updateAppBadge(app) {
  if (!app) return;
  if (targetAppIcon) {
    targetAppIcon.innerHTML = APP_ICONS[app.mode] || APP_ICONS.pro;
  }
  if (targetAppName) {
    targetAppName.textContent = app.mode_label ? `${app.name} · ${app.mode_label}` : (app.name || 'Active App');
  }
}

function applyState(status, message = '', app = null, { silent = false } = {}) {
  if (hideTimer) {
    clearTimeout(hideTimer);
    hideTimer = null;
  }

  STATE_CLASSES.forEach((c) => body.classList.remove(c));
  body.classList.add(`state-${status.toLowerCase()}`);

  const labels = {
    Idle: 'Ready',
    Listening: 'Listening',
    Transcribing: 'Transcribing',
    Error: 'Error',
  };
  if (statusLabel) statusLabel.textContent = labels[status] ?? status;

  if (bubbleWaveform) {
    bubbleWaveform.hidden = status !== 'Listening';
  }
  if (status === 'Listening') {
    startWaveLoop();
  } else {
    stopWaveLoop();
  }

  if (app) updateAppBadge(app);

  if (!silent && status !== lastStatus) {
    if (status === 'Listening') playAudioCue('start');
    else if (status === 'Idle' && (lastStatus === 'Listening' || lastStatus === 'Transcribing')) playAudioCue('stop');
  }
  lastStatus = status;

  if (hintText) hintText.hidden = status === 'Listening' || status === 'Transcribing' || status === 'Error';
  if (errorBox) errorBox.hidden = status !== 'Error';
  if (status === 'Error' && errorMessage && message) {
    errorMessage.textContent = message;
  }
  if (status === 'Idle' && transcriptEl) {
    transcriptEl.textContent = '';
  }
}

async function init() {
  await listen('state_change', ({ payload }) => {
    if (payload?.status) applyState(payload.status, payload.message, payload.app);
  });

  await listen('active_app_detected', ({ payload }) => {
    updateAppBadge(payload);
  });

  await listen('audio_level', ({ payload }) => {
    const level = typeof payload?.level === 'number' && Number.isFinite(payload.level)
      ? Math.max(0, Math.min(1, payload.level))
      : 0;
    if (level > latestLevel) latestLevel = level;
  });

  await listen('transcript_partial', ({ payload }) => {
    if (transcriptEl && typeof payload?.text === 'string') {
      transcriptEl.textContent = payload.text;
    }
  });

  await listen('transcript_final', ({ payload }) => {
    if (transcriptEl) transcriptEl.textContent = payload?.text || '';
    if (payload?.insert_error) {
      applyState('Error', payload.insert_error);
      return;
    }
    if (statusLabel) statusLabel.textContent = payload?.text ? 'Inserted' : 'Done';
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = setTimeout(() => applyState('Idle'), 1400);
  });

  await listen('settings_updated', ({ payload }) => {
    if (typeof payload?.sound_effects === 'boolean') {
      soundEffectsEnabled = payload.sound_effects;
    }
    if (typeof payload?.hotkey === 'string' && hintHotkey) {
      hintHotkey.textContent = formatHotkeyShort(payload.hotkey);
    }
  });

  try {
    const settings = await invoke('get_settings');
    soundEffectsEnabled = settings?.sound_effects !== false;
    if (hintHotkey && settings?.hotkey) {
      hintHotkey.textContent = formatHotkeyShort(settings.hotkey);
    }
  } catch {
    // Ignore on non-Tauri preview
  }

  try {
    const app = await invoke('get_active_app');
    updateAppBadge(app);
  } catch {
    // Ignore
  }

  try {
    const status = await invoke('get_status');
    applyState(status?.status ?? 'Idle', status?.message ?? '', null, { silent: true });
  } catch {
    applyState('Idle', '', null, { silent: true });
  }
}

dismissBtn?.addEventListener('click', () => applyState('Idle', '', null, { silent: true }));
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && lastStatus === 'Error') applyState('Idle', '', null, { silent: true });
});

init().catch(console.error);
