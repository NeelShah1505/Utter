(() => {
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res, err) => function __init() {
    if (err) throw err[0];
    try {
      return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
    } catch (e) {
      throw err = [e], e;
    }
  };
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };

  // node_modules/@tauri-apps/api/external/tslib/tslib.es6.js
  function __classPrivateFieldGet(receiver, state, kind, f) {
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
    return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
  }
  function __classPrivateFieldSet(receiver, state, value, kind, f) {
    if (kind === "m") throw new TypeError("Private method is not writable");
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a setter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot write private member to an object whose class did not declare it");
    return kind === "a" ? f.call(receiver, value) : f ? f.value = value : state.set(receiver, value), value;
  }
  var init_tslib_es6 = __esm({
    "node_modules/@tauri-apps/api/external/tslib/tslib.es6.js"() {
    }
  });

  // node_modules/@tauri-apps/api/core.js
  function transformCallback(callback, once = false) {
    return window.__TAURI_INTERNALS__.transformCallback(callback, once);
  }
  async function invoke(cmd, args = {}, options) {
    return window.__TAURI_INTERNALS__.invoke(cmd, args, options);
  }
  var _Channel_onmessage, _Channel_nextMessageIndex, _Channel_pendingMessages, _Channel_messageEndIndex, _Resource_rid, SERIALIZE_TO_IPC_FN, Channel;
  var init_core = __esm({
    "node_modules/@tauri-apps/api/core.js"() {
      init_tslib_es6();
      SERIALIZE_TO_IPC_FN = "__TAURI_TO_IPC_KEY__";
      Channel = class {
        constructor(onmessage) {
          _Channel_onmessage.set(this, void 0);
          _Channel_nextMessageIndex.set(this, 0);
          _Channel_pendingMessages.set(this, []);
          _Channel_messageEndIndex.set(this, void 0);
          __classPrivateFieldSet(this, _Channel_onmessage, onmessage || (() => {
          }), "f");
          this.id = transformCallback((rawMessage) => {
            const index = rawMessage.index;
            if ("end" in rawMessage) {
              if (index == __classPrivateFieldGet(this, _Channel_nextMessageIndex, "f")) {
                this.cleanupCallback();
              } else {
                __classPrivateFieldSet(this, _Channel_messageEndIndex, index, "f");
              }
              return;
            }
            const message = rawMessage.message;
            if (index == __classPrivateFieldGet(this, _Channel_nextMessageIndex, "f")) {
              __classPrivateFieldGet(this, _Channel_onmessage, "f").call(this, message);
              __classPrivateFieldSet(this, _Channel_nextMessageIndex, __classPrivateFieldGet(this, _Channel_nextMessageIndex, "f") + 1, "f");
              while (__classPrivateFieldGet(this, _Channel_nextMessageIndex, "f") in __classPrivateFieldGet(this, _Channel_pendingMessages, "f")) {
                const message2 = __classPrivateFieldGet(this, _Channel_pendingMessages, "f")[__classPrivateFieldGet(this, _Channel_nextMessageIndex, "f")];
                __classPrivateFieldGet(this, _Channel_onmessage, "f").call(this, message2);
                delete __classPrivateFieldGet(this, _Channel_pendingMessages, "f")[__classPrivateFieldGet(this, _Channel_nextMessageIndex, "f")];
                __classPrivateFieldSet(this, _Channel_nextMessageIndex, __classPrivateFieldGet(this, _Channel_nextMessageIndex, "f") + 1, "f");
              }
              if (__classPrivateFieldGet(this, _Channel_nextMessageIndex, "f") === __classPrivateFieldGet(this, _Channel_messageEndIndex, "f")) {
                this.cleanupCallback();
              }
            } else {
              __classPrivateFieldGet(this, _Channel_pendingMessages, "f")[index] = message;
            }
          });
        }
        cleanupCallback() {
          window.__TAURI_INTERNALS__.unregisterCallback(this.id);
        }
        set onmessage(handler) {
          __classPrivateFieldSet(this, _Channel_onmessage, handler, "f");
        }
        get onmessage() {
          return __classPrivateFieldGet(this, _Channel_onmessage, "f");
        }
        [(_Channel_onmessage = /* @__PURE__ */ new WeakMap(), _Channel_nextMessageIndex = /* @__PURE__ */ new WeakMap(), _Channel_pendingMessages = /* @__PURE__ */ new WeakMap(), _Channel_messageEndIndex = /* @__PURE__ */ new WeakMap(), SERIALIZE_TO_IPC_FN)]() {
          return `__CHANNEL__:${this.id}`;
        }
        toJSON() {
          return this[SERIALIZE_TO_IPC_FN]();
        }
      };
      _Resource_rid = /* @__PURE__ */ new WeakMap();
    }
  });

  // node_modules/@tauri-apps/api/event.js
  async function _unlisten(event, eventId) {
    window.__TAURI_EVENT_PLUGIN_INTERNALS__.unregisterListener(event, eventId);
    await invoke("plugin:event|unlisten", {
      event,
      eventId
    });
  }
  async function listen(event, handler, options) {
    var _a;
    const target = typeof (options === null || options === void 0 ? void 0 : options.target) === "string" ? { kind: "AnyLabel", label: options.target } : (_a = options === null || options === void 0 ? void 0 : options.target) !== null && _a !== void 0 ? _a : { kind: "Any" };
    return invoke("plugin:event|listen", {
      event,
      target,
      handler: transformCallback(handler)
    }).then((eventId) => {
      return async () => _unlisten(event, eventId);
    });
  }
  var TauriEvent;
  var init_event = __esm({
    "node_modules/@tauri-apps/api/event.js"() {
      init_core();
      (function(TauriEvent2) {
        TauriEvent2["WINDOW_RESIZED"] = "tauri://resize";
        TauriEvent2["WINDOW_MOVED"] = "tauri://move";
        TauriEvent2["WINDOW_CLOSE_REQUESTED"] = "tauri://close-requested";
        TauriEvent2["WINDOW_DESTROYED"] = "tauri://destroyed";
        TauriEvent2["WINDOW_FOCUS"] = "tauri://focus";
        TauriEvent2["WINDOW_BLUR"] = "tauri://blur";
        TauriEvent2["WINDOW_SCALE_FACTOR_CHANGED"] = "tauri://scale-change";
        TauriEvent2["WINDOW_THEME_CHANGED"] = "tauri://theme-changed";
        TauriEvent2["WINDOW_CREATED"] = "tauri://window-created";
        TauriEvent2["WINDOW_SUSPENDED"] = "tauri://suspended";
        TauriEvent2["WINDOW_RESUMED"] = "tauri://resumed";
        TauriEvent2["WEBVIEW_CREATED"] = "tauri://webview-created";
        TauriEvent2["DRAG_ENTER"] = "tauri://drag-enter";
        TauriEvent2["DRAG_OVER"] = "tauri://drag-over";
        TauriEvent2["DRAG_DROP"] = "tauri://drag-drop";
        TauriEvent2["DRAG_LEAVE"] = "tauri://drag-leave";
      })(TauriEvent || (TauriEvent = {}));
    }
  });

  // src/assets/bubble.js
  var require_bubble = __commonJS({
    "src/assets/bubble.js"() {
      init_event();
      init_core();
      var body = document.body;
      var transcriptEl = document.getElementById("transcript-text");
      var statusLabel = document.getElementById("status-label");
      var hintText = document.getElementById("hint-text");
      var hintHotkey = document.getElementById("hint-hotkey");
      var errorBox = document.getElementById("error-box");
      var errorMessage = document.getElementById("error-message");
      var dismissBtn = document.getElementById("error-dismiss");
      var targetAppIcon = document.getElementById("target-app-icon");
      var targetAppName = document.getElementById("target-app-name");
      var bubbleWaveform = document.getElementById("bubble-waveform");
      var waveBars = bubbleWaveform ? Array.from(bubbleWaveform.querySelectorAll(".b-bar")) : [];
      var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
      var STATE_CLASSES = ["state-idle", "state-listening", "state-transcribing", "state-error"];
      var soundEffectsEnabled = true;
      var lastStatus = "Idle";
      var hideTimer = null;
      var LEVEL_WEIGHTS = [0.42, 0.62, 0.8, 0.94, 1, 0.94, 0.8, 0.62, 0.42];
      var barValues = new Float32Array(waveBars.length);
      var barTargets = new Float32Array(waveBars.length);
      var latestLevel = 0;
      var waveRaf = 0;
      var wavePhase = 0;
      function formatHotkeyShort(raw) {
        if (!raw) return "\u2318\u21E7D";
        return raw.replace(/CmdOrCtrl|CommandOrControl|Super|Cmd|Command/gi, "\u2318").replace(/Shift/gi, "\u21E7").replace(/Alt|Option/gi, "\u2325").replace(/Control|Ctrl/gi, "\u2303").replace(/\+/g, "");
      }
      var audioCtx = null;
      function playAudioCue(type) {
        if (!soundEffectsEnabled) return;
        try {
          if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
          }
          if (audioCtx.state === "suspended") audioCtx.resume();
          const now = audioCtx.currentTime;
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          if (type === "start") {
            osc.frequency.setValueAtTime(523.25, now);
            osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.065);
            gain.gain.setValueAtTime(0.05, now);
            gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.11);
            osc.start(now);
            osc.stop(now + 0.11);
          } else if (type === "stop") {
            osc.frequency.setValueAtTime(880, now);
            osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.075);
            gain.gain.setValueAtTime(0.05, now);
            gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.13);
            osc.start(now);
            osc.stop(now + 0.13);
          }
        } catch {
        }
      }
      function startWaveLoop() {
        if (waveRaf || reduceMotion.matches || !waveBars.length) return;
        const tick = () => {
          wavePhase += 0.14;
          const mid = Math.floor(waveBars.length / 2);
          for (let i = 0; i < waveBars.length; i++) {
            const dist = Math.abs(i - mid);
            const shimmer = 0.06 + 0.05 * Math.sin(wavePhase - dist * 0.7);
            const energy = Math.max(shimmer, latestLevel * LEVEL_WEIGHTS[i]);
            barTargets[i] = Math.min(1, energy);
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
          b.style.transform = "scaleY(0.18)";
          b.style.opacity = "0.6";
        });
      }
      var APP_ICONS = {
        code: '<svg viewBox="0 0 24 24" width="11" height="11" stroke="currentColor" stroke-width="2" fill="none"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>',
        chat: '<svg viewBox="0 0 24 24" width="11" height="11" stroke="currentColor" stroke-width="2" fill="none"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>',
        email: '<svg viewBox="0 0 24 24" width="11" height="11" stroke="currentColor" stroke-width="2" fill="none"><rect x="2" y="4" width="20" height="16" rx="2"></rect><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path></svg>',
        pro: '<svg viewBox="0 0 24 24" width="11" height="11" stroke="currentColor" stroke-width="2" fill="none"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>'
      };
      function updateAppBadge(app) {
        if (!app) return;
        if (targetAppIcon) {
          targetAppIcon.innerHTML = APP_ICONS[app.mode] || APP_ICONS.pro;
        }
        if (targetAppName) {
          targetAppName.textContent = app.mode_label ? `${app.name} \xB7 ${app.mode_label}` : app.name || "Active App";
        }
      }
      function applyState(status, message = "", app = null, { silent = false } = {}) {
        if (hideTimer) {
          clearTimeout(hideTimer);
          hideTimer = null;
        }
        STATE_CLASSES.forEach((c) => body.classList.remove(c));
        body.classList.add(`state-${status.toLowerCase()}`);
        const labels = {
          Idle: "Ready",
          Listening: "Listening",
          Transcribing: "Transcribing",
          Error: "Error"
        };
        if (statusLabel) statusLabel.textContent = labels[status] ?? status;
        if (bubbleWaveform) {
          bubbleWaveform.hidden = status !== "Listening";
        }
        if (status === "Listening") {
          startWaveLoop();
        } else {
          stopWaveLoop();
        }
        if (app) updateAppBadge(app);
        if (!silent && status !== lastStatus) {
          if (status === "Listening") playAudioCue("start");
          else if (status === "Idle" && (lastStatus === "Listening" || lastStatus === "Transcribing")) playAudioCue("stop");
        }
        lastStatus = status;
        if (hintText) hintText.hidden = status === "Listening" || status === "Transcribing" || status === "Error";
        if (errorBox) errorBox.hidden = status !== "Error";
        if (status === "Error" && errorMessage && message) {
          errorMessage.textContent = message;
        }
        if (status === "Idle" && transcriptEl) {
          transcriptEl.textContent = "";
        }
      }
      async function init() {
        await listen("state_change", ({ payload }) => {
          if (payload?.status) applyState(payload.status, payload.message, payload.app);
        });
        await listen("active_app_detected", ({ payload }) => {
          updateAppBadge(payload);
        });
        await listen("audio_level", ({ payload }) => {
          const level = typeof payload?.level === "number" && Number.isFinite(payload.level) ? Math.max(0, Math.min(1, payload.level)) : 0;
          if (level > latestLevel) latestLevel = level;
        });
        await listen("transcript_partial", ({ payload }) => {
          if (transcriptEl && typeof payload?.text === "string") {
            transcriptEl.textContent = payload.text;
          }
        });
        await listen("transcript_final", ({ payload }) => {
          if (transcriptEl) transcriptEl.textContent = payload?.text || "";
          if (payload?.insert_error) {
            applyState("Error", payload.insert_error);
            return;
          }
          if (statusLabel) statusLabel.textContent = payload?.text ? "Inserted" : "Done";
          if (hideTimer) clearTimeout(hideTimer);
          hideTimer = setTimeout(() => applyState("Idle"), 1400);
        });
        await listen("settings_updated", ({ payload }) => {
          if (typeof payload?.sound_effects === "boolean") {
            soundEffectsEnabled = payload.sound_effects;
          }
          if (typeof payload?.hotkey === "string" && hintHotkey) {
            hintHotkey.textContent = formatHotkeyShort(payload.hotkey);
          }
        });
        try {
          const settings = await invoke("get_settings");
          soundEffectsEnabled = settings?.sound_effects !== false;
          if (hintHotkey && settings?.hotkey) {
            hintHotkey.textContent = formatHotkeyShort(settings.hotkey);
          }
        } catch {
        }
        try {
          const app = await invoke("get_active_app");
          updateAppBadge(app);
        } catch {
        }
        try {
          const status = await invoke("get_status");
          applyState(status?.status ?? "Idle", status?.message ?? "", null, { silent: true });
        } catch {
          applyState("Idle", "", null, { silent: true });
        }
      }
      dismissBtn?.addEventListener("click", () => applyState("Idle", "", null, { silent: true }));
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && lastStatus === "Error") applyState("Idle", "", null, { silent: true });
      });
      init().catch(console.error);
    }
  });
  require_bubble();
})();
