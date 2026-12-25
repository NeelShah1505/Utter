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
  function transformCallback(callback, once2 = false) {
    return window.__TAURI_INTERNALS__.transformCallback(callback, once2);
  }
  async function invoke(cmd, args = {}, options) {
    return window.__TAURI_INTERNALS__.invoke(cmd, args, options);
  }
  var _Channel_onmessage, _Channel_nextMessageIndex, _Channel_pendingMessages, _Channel_messageEndIndex, _Resource_rid, SERIALIZE_TO_IPC_FN, Channel, Resource;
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
      Resource = class {
        get rid() {
          return __classPrivateFieldGet(this, _Resource_rid, "f");
        }
        constructor(rid) {
          _Resource_rid.set(this, void 0);
          __classPrivateFieldSet(this, _Resource_rid, rid, "f");
        }
        /**
         * Destroys and cleans up this resource from memory.
         * **You should not call any method on this object anymore and should drop any reference to it.**
         */
        async close() {
          return invoke("plugin:resources|close", {
            rid: this.rid
          });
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
  async function once(event, handler, options) {
    return listen(event, (eventData) => {
      void _unlisten(event, eventData.id);
      handler(eventData);
    }, options);
  }
  async function emit(event, payload) {
    await invoke("plugin:event|emit", {
      event,
      payload
    });
  }
  async function emitTo(target, event, payload) {
    const eventTarget = typeof target === "string" ? { kind: "AnyLabel", label: target } : target;
    await invoke("plugin:event|emit_to", {
      target: eventTarget,
      event,
      payload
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

  // node_modules/@tauri-apps/api/dpi.js
  var LogicalSize, PhysicalSize, Size, LogicalPosition, PhysicalPosition, Position;
  var init_dpi = __esm({
    "node_modules/@tauri-apps/api/dpi.js"() {
      init_core();
      LogicalSize = class {
        constructor(...args) {
          this.type = "Logical";
          if (args.length === 1) {
            if ("Logical" in args[0]) {
              this.width = args[0].Logical.width;
              this.height = args[0].Logical.height;
            } else {
              this.width = args[0].width;
              this.height = args[0].height;
            }
          } else {
            this.width = args[0];
            this.height = args[1];
          }
        }
        /**
         * Converts the logical size to a physical one.
         * @example
         * ```typescript
         * import { LogicalSize } from '@tauri-apps/api/dpi';
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         *
         * const appWindow = getCurrentWindow();
         * const factor = await appWindow.scaleFactor();
         * const size = new LogicalSize(400, 500);
         * const physical = size.toPhysical(factor);
         * ```
         *
         * @since 2.0.0
         */
        toPhysical(scaleFactor) {
          return new PhysicalSize(this.width * scaleFactor, this.height * scaleFactor);
        }
        [SERIALIZE_TO_IPC_FN]() {
          return {
            width: this.width,
            height: this.height
          };
        }
        toJSON() {
          return this[SERIALIZE_TO_IPC_FN]();
        }
      };
      PhysicalSize = class {
        constructor(...args) {
          this.type = "Physical";
          if (args.length === 1) {
            if ("Physical" in args[0]) {
              this.width = args[0].Physical.width;
              this.height = args[0].Physical.height;
            } else {
              this.width = args[0].width;
              this.height = args[0].height;
            }
          } else {
            this.width = args[0];
            this.height = args[1];
          }
        }
        /**
         * Converts the physical size to a logical one.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * const appWindow = getCurrentWindow();
         * const factor = await appWindow.scaleFactor();
         * const size = await appWindow.innerSize(); // PhysicalSize
         * const logical = size.toLogical(factor);
         * ```
         */
        toLogical(scaleFactor) {
          return new LogicalSize(this.width / scaleFactor, this.height / scaleFactor);
        }
        [SERIALIZE_TO_IPC_FN]() {
          return {
            width: this.width,
            height: this.height
          };
        }
        toJSON() {
          return this[SERIALIZE_TO_IPC_FN]();
        }
      };
      Size = class {
        constructor(size) {
          this.size = size;
        }
        toLogical(scaleFactor) {
          return this.size instanceof LogicalSize ? this.size : this.size.toLogical(scaleFactor);
        }
        toPhysical(scaleFactor) {
          return this.size instanceof PhysicalSize ? this.size : this.size.toPhysical(scaleFactor);
        }
        [SERIALIZE_TO_IPC_FN]() {
          return {
            [`${this.size.type}`]: {
              width: this.size.width,
              height: this.size.height
            }
          };
        }
        toJSON() {
          return this[SERIALIZE_TO_IPC_FN]();
        }
      };
      LogicalPosition = class {
        constructor(...args) {
          this.type = "Logical";
          if (args.length === 1) {
            if ("Logical" in args[0]) {
              this.x = args[0].Logical.x;
              this.y = args[0].Logical.y;
            } else {
              this.x = args[0].x;
              this.y = args[0].y;
            }
          } else {
            this.x = args[0];
            this.y = args[1];
          }
        }
        /**
         * Converts the logical position to a physical one.
         * @example
         * ```typescript
         * import { LogicalPosition } from '@tauri-apps/api/dpi';
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         *
         * const appWindow = getCurrentWindow();
         * const factor = await appWindow.scaleFactor();
         * const position = new LogicalPosition(400, 500);
         * const physical = position.toPhysical(factor);
         * ```
         *
         * @since 2.0.0
         */
        toPhysical(scaleFactor) {
          return new PhysicalPosition(this.x * scaleFactor, this.y * scaleFactor);
        }
        [SERIALIZE_TO_IPC_FN]() {
          return {
            x: this.x,
            y: this.y
          };
        }
        toJSON() {
          return this[SERIALIZE_TO_IPC_FN]();
        }
      };
      PhysicalPosition = class {
        constructor(...args) {
          this.type = "Physical";
          if (args.length === 1) {
            if ("Physical" in args[0]) {
              this.x = args[0].Physical.x;
              this.y = args[0].Physical.y;
            } else {
              this.x = args[0].x;
              this.y = args[0].y;
            }
          } else {
            this.x = args[0];
            this.y = args[1];
          }
        }
        /**
         * Converts the physical position to a logical one.
         * @example
         * ```typescript
         * import { PhysicalPosition } from '@tauri-apps/api/dpi';
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         *
         * const appWindow = getCurrentWindow();
         * const factor = await appWindow.scaleFactor();
         * const position = new PhysicalPosition(400, 500);
         * const physical = position.toLogical(factor);
         * ```
         *
         * @since 2.0.0
         */
        toLogical(scaleFactor) {
          return new LogicalPosition(this.x / scaleFactor, this.y / scaleFactor);
        }
        [SERIALIZE_TO_IPC_FN]() {
          return {
            x: this.x,
            y: this.y
          };
        }
        toJSON() {
          return this[SERIALIZE_TO_IPC_FN]();
        }
      };
      Position = class {
        constructor(position) {
          this.position = position;
        }
        toLogical(scaleFactor) {
          return this.position instanceof LogicalPosition ? this.position : this.position.toLogical(scaleFactor);
        }
        toPhysical(scaleFactor) {
          return this.position instanceof PhysicalPosition ? this.position : this.position.toPhysical(scaleFactor);
        }
        [SERIALIZE_TO_IPC_FN]() {
          return {
            [`${this.position.type}`]: {
              x: this.position.x,
              y: this.position.y
            }
          };
        }
        toJSON() {
          return this[SERIALIZE_TO_IPC_FN]();
        }
      };
    }
  });

  // node_modules/@tauri-apps/api/image.js
  function transformImage(image) {
    const ret = image == null ? null : typeof image === "string" ? image : image instanceof Image ? image.rid : image;
    return ret;
  }
  var Image;
  var init_image = __esm({
    "node_modules/@tauri-apps/api/image.js"() {
      init_core();
      Image = class _Image extends Resource {
        /**
         * Creates an Image from a resource ID. For internal use only.
         *
         * @ignore
         */
        constructor(rid) {
          super(rid);
        }
        /** Creates a new Image using RGBA data, in row-major order from top to bottom, and with specified width and height. */
        static async new(rgba, width, height) {
          return invoke("plugin:image|new", {
            rgba: transformImage(rgba),
            width,
            height
          }).then((rid) => new _Image(rid));
        }
        /**
         * Creates a new image using the provided bytes by inferring the file format.
         * If the format is known, prefer [@link Image.fromPngBytes] or [@link Image.fromIcoBytes].
         *
         * Only `ico` and `png` are supported (based on activated feature flag).
         *
         * Note that you need the `image-ico` or `image-png` Cargo features to use this API.
         * To enable it, change your Cargo.toml file:
         * ```toml
         * [dependencies]
         * tauri = { version = "...", features = ["...", "image-png"] }
         * ```
         */
        static async fromBytes(bytes) {
          return invoke("plugin:image|from_bytes", {
            bytes: transformImage(bytes)
          }).then((rid) => new _Image(rid));
        }
        /**
         * Creates a new image using the provided path.
         *
         * Only `ico` and `png` are supported (based on activated feature flag).
         *
         * Note that you need the `image-ico` or `image-png` Cargo features to use this API.
         * To enable it, change your Cargo.toml file:
         * ```toml
         * [dependencies]
         * tauri = { version = "...", features = ["...", "image-png"] }
         * ```
         */
        static async fromPath(path) {
          return invoke("plugin:image|from_path", { path }).then((rid) => new _Image(rid));
        }
        /** Returns the RGBA data for this image, in row-major order from top to bottom.  */
        async rgba() {
          return invoke("plugin:image|rgba", {
            rid: this.rid
          }).then((buffer) => new Uint8Array(buffer));
        }
        /** Returns the size of this image.  */
        async size() {
          return invoke("plugin:image|size", { rid: this.rid });
        }
      };
    }
  });

  // node_modules/@tauri-apps/api/window.js
  function getCurrentWindow() {
    return new Window(window.__TAURI_INTERNALS__.metadata.currentWindow.label, {
      // @ts-expect-error `skip` is not defined in the public API but it is handled by the constructor
      skip: true
    });
  }
  async function getAllWindows() {
    return invoke("plugin:window|get_all_windows").then((windows) => windows.map((w) => new Window(w, {
      // @ts-expect-error `skip` is not defined in the public API but it is handled by the constructor
      skip: true
    })));
  }
  var UserAttentionType, CloseRequestedEvent, ProgressBarStatus, localTauriEvents, Window, BackgroundThrottlingPolicy, ScrollBarStyle, Effect, EffectState;
  var init_window = __esm({
    "node_modules/@tauri-apps/api/window.js"() {
      init_dpi();
      init_dpi();
      init_event();
      init_core();
      init_image();
      (function(UserAttentionType2) {
        UserAttentionType2[UserAttentionType2["Critical"] = 1] = "Critical";
        UserAttentionType2[UserAttentionType2["Informational"] = 2] = "Informational";
      })(UserAttentionType || (UserAttentionType = {}));
      CloseRequestedEvent = class {
        constructor(event) {
          this._preventDefault = false;
          this.event = event.event;
          this.id = event.id;
        }
        preventDefault() {
          this._preventDefault = true;
        }
        isPreventDefault() {
          return this._preventDefault;
        }
      };
      (function(ProgressBarStatus2) {
        ProgressBarStatus2["None"] = "none";
        ProgressBarStatus2["Normal"] = "normal";
        ProgressBarStatus2["Indeterminate"] = "indeterminate";
        ProgressBarStatus2["Paused"] = "paused";
        ProgressBarStatus2["Error"] = "error";
      })(ProgressBarStatus || (ProgressBarStatus = {}));
      localTauriEvents = ["tauri://created", "tauri://error"];
      Window = class {
        /**
         * Creates a new Window.
         * @example
         * ```typescript
         * import { Window } from '@tauri-apps/api/window';
         * const appWindow = new Window('my-label');
         * appWindow.once('tauri://created', function () {
         *  // window successfully created
         * });
         * appWindow.once('tauri://error', function (e) {
         *  // an error happened creating the window
         * });
         * ```
         *
         * @param label The unique window label. Must be alphanumeric: `a-zA-Z-/:_`.
         * @returns The {@link Window} instance to communicate with the window.
         */
        constructor(label, options = {}) {
          var _a;
          this.label = label;
          this.listeners = /* @__PURE__ */ Object.create(null);
          if (!(options === null || options === void 0 ? void 0 : options.skip)) {
            invoke("plugin:window|create", {
              options: {
                ...options,
                parent: typeof options.parent === "string" ? options.parent : (_a = options.parent) === null || _a === void 0 ? void 0 : _a.label,
                label
              }
            }).then(async () => this.emit("tauri://created")).catch(async (e) => this.emit("tauri://error", e));
          }
        }
        /**
         * Gets the Window associated with the given label.
         * @example
         * ```typescript
         * import { Window } from '@tauri-apps/api/window';
         * const mainWindow = Window.getByLabel('main');
         * ```
         *
         * @param label The window label.
         * @returns The Window instance to communicate with the window or null if the window doesn't exist.
         */
        static async getByLabel(label) {
          var _a;
          return (_a = (await getAllWindows()).find((w) => w.label === label)) !== null && _a !== void 0 ? _a : null;
        }
        /**
         * Get an instance of `Window` for the current window.
         */
        static getCurrent() {
          return getCurrentWindow();
        }
        /**
         * Gets a list of instances of `Window` for all available windows.
         */
        static async getAll() {
          return getAllWindows();
        }
        /**
         *  Gets the focused window.
         * @example
         * ```typescript
         * import { Window } from '@tauri-apps/api/window';
         * const focusedWindow = Window.getFocusedWindow();
         * ```
         *
         * @returns The Window instance or `undefined` if there is not any focused window.
         */
        static async getFocusedWindow() {
          for (const w of await getAllWindows()) {
            if (await w.isFocused()) {
              return w;
            }
          }
          return null;
        }
        /**
         * Listen to an emitted event on this window.
         *
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * const unlisten = await getCurrentWindow().listen<string>('state-changed', (event) => {
         *   console.log(`Got error: ${payload}`);
         * });
         *
         * // you need to call unlisten if your handler goes out of scope e.g. the component is unmounted
         * unlisten();
         * ```
         *
         * @param event Event name. Must include only alphanumeric characters, `-`, `/`, `:` and `_`.
         * @param handler Event handler.
         * @returns A promise resolving to a function to unlisten to the event.
         * Note that removing the listener is required if your listener goes out of scope e.g. the component is unmounted.
         */
        async listen(event, handler) {
          if (this._handleTauriEvent(event, handler)) {
            return () => {
              const listeners = this.listeners[event];
              listeners.splice(listeners.indexOf(handler), 1);
            };
          }
          return listen(event, handler, {
            target: { kind: "Window", label: this.label }
          });
        }
        /**
         * Listen to an emitted event on this window only once.
         *
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * const unlisten = await getCurrentWindow().once<null>('initialized', (event) => {
         *   console.log(`Window initialized!`);
         * });
         *
         * // you need to call unlisten if your handler goes out of scope e.g. the component is unmounted
         * unlisten();
         * ```
         *
         * @param event Event name. Must include only alphanumeric characters, `-`, `/`, `:` and `_`.
         * @param handler Event handler.
         * @returns A promise resolving to a function to unlisten to the event.
         * Note that removing the listener is required if your listener goes out of scope e.g. the component is unmounted.
         */
        async once(event, handler) {
          if (this._handleTauriEvent(event, handler)) {
            return () => {
              const listeners = this.listeners[event];
              listeners.splice(listeners.indexOf(handler), 1);
            };
          }
          return once(event, handler, {
            target: { kind: "Window", label: this.label }
          });
        }
        /**
         * Emits an event to all {@link EventTarget|targets}.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().emit('window-loaded', { loggedIn: true, token: 'authToken' });
         * ```
         *
         * @param event Event name. Must include only alphanumeric characters, `-`, `/`, `:` and `_`.
         * @param payload Event payload.
         */
        async emit(event, payload) {
          if (localTauriEvents.includes(event)) {
            for (const handler of this.listeners[event] || []) {
              handler({
                event,
                id: -1,
                payload
              });
            }
            return;
          }
          return emit(event, payload);
        }
        /**
         * Emits an event to all {@link EventTarget|targets} matching the given target.
         *
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().emit('main', 'window-loaded', { loggedIn: true, token: 'authToken' });
         * ```
         * @param target Label of the target Window/Webview/WebviewWindow or raw {@link EventTarget} object.
         * @param event Event name. Must include only alphanumeric characters, `-`, `/`, `:` and `_`.
         * @param payload Event payload.
         */
        async emitTo(target, event, payload) {
          if (localTauriEvents.includes(event)) {
            for (const handler of this.listeners[event] || []) {
              handler({
                event,
                id: -1,
                payload
              });
            }
            return;
          }
          return emitTo(target, event, payload);
        }
        /** @ignore */
        _handleTauriEvent(event, handler) {
          if (localTauriEvents.includes(event)) {
            if (!(event in this.listeners)) {
              this.listeners[event] = [handler];
            } else {
              this.listeners[event].push(handler);
            }
            return true;
          }
          return false;
        }
        // Getters
        /**
         * The scale factor that can be used to map physical pixels to logical pixels.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * const factor = await getCurrentWindow().scaleFactor();
         * ```
         *
         * @returns The window's monitor scale factor.
         */
        async scaleFactor() {
          return invoke("plugin:window|scale_factor", {
            label: this.label
          });
        }
        /**
         * The position of the top-left hand corner of the window's client area relative to the top-left hand corner of the desktop.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * const position = await getCurrentWindow().innerPosition();
         * ```
         *
         * @returns The window's inner position.
         */
        async innerPosition() {
          return invoke("plugin:window|inner_position", {
            label: this.label
          }).then((p) => new PhysicalPosition(p));
        }
        /**
         * The position of the top-left hand corner of the window relative to the top-left hand corner of the desktop.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * const position = await getCurrentWindow().outerPosition();
         * ```
         *
         * @returns The window's outer position.
         */
        async outerPosition() {
          return invoke("plugin:window|outer_position", {
            label: this.label
          }).then((p) => new PhysicalPosition(p));
        }
        /**
         * The physical size of the window's client area.
         * The client area is the content of the window, excluding the title bar and borders.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * const size = await getCurrentWindow().innerSize();
         * ```
         *
         * @returns The window's inner size.
         */
        async innerSize() {
          return invoke("plugin:window|inner_size", {
            label: this.label
          }).then((s) => new PhysicalSize(s));
        }
        /**
         * The physical size of the entire window.
         * These dimensions include the title bar and borders. If you don't want that (and you usually don't), use inner_size instead.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * const size = await getCurrentWindow().outerSize();
         * ```
         *
         * @returns The window's outer size.
         */
        async outerSize() {
          return invoke("plugin:window|outer_size", {
            label: this.label
          }).then((s) => new PhysicalSize(s));
        }
        /**
         * Gets the window's current fullscreen state.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * const fullscreen = await getCurrentWindow().isFullscreen();
         * ```
         *
         * @returns Whether the window is in fullscreen mode or not.
         */
        async isFullscreen() {
          return invoke("plugin:window|is_fullscreen", {
            label: this.label
          });
        }
        /**
         * Gets the window's current minimized state.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * const minimized = await getCurrentWindow().isMinimized();
         * ```
         */
        async isMinimized() {
          return invoke("plugin:window|is_minimized", {
            label: this.label
          });
        }
        /**
         * Gets the window's current maximized state.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * const maximized = await getCurrentWindow().isMaximized();
         * ```
         *
         * @returns Whether the window is maximized or not.
         */
        async isMaximized() {
          return invoke("plugin:window|is_maximized", {
            label: this.label
          });
        }
        /**
         * Gets the window's current focus state.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * const focused = await getCurrentWindow().isFocused();
         * ```
         *
         * @returns Whether the window is focused or not.
         */
        async isFocused() {
          return invoke("plugin:window|is_focused", {
            label: this.label
          });
        }
        /**
         * Gets the window's current decorated state.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * const decorated = await getCurrentWindow().isDecorated();
         * ```
         *
         * @returns Whether the window is decorated or not.
         */
        async isDecorated() {
          return invoke("plugin:window|is_decorated", {
            label: this.label
          });
        }
        /**
         * Gets the window's current resizable state.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * const resizable = await getCurrentWindow().isResizable();
         * ```
         *
         * @returns Whether the window is resizable or not.
         */
        async isResizable() {
          return invoke("plugin:window|is_resizable", {
            label: this.label
          });
        }
        /**
         * Gets the window's native maximize button state.
         *
         * #### Platform-specific
         *
         * - **Linux / iOS / Android:** Unsupported.
         *
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * const maximizable = await getCurrentWindow().isMaximizable();
         * ```
         *
         * @returns Whether the window's native maximize button is enabled or not.
         */
        async isMaximizable() {
          return invoke("plugin:window|is_maximizable", {
            label: this.label
          });
        }
        /**
         * Gets the window's native minimize button state.
         *
         * #### Platform-specific
         *
         * - **Linux / iOS / Android:** Unsupported.
         *
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * const minimizable = await getCurrentWindow().isMinimizable();
         * ```
         *
         * @returns Whether the window's native minimize button is enabled or not.
         */
        async isMinimizable() {
          return invoke("plugin:window|is_minimizable", {
            label: this.label
          });
        }
        /**
         * Gets the window's native close button state.
         *
         * #### Platform-specific
         *
         * - **iOS / Android:** Unsupported.
         *
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * const closable = await getCurrentWindow().isClosable();
         * ```
         *
         * @returns Whether the window's native close button is enabled or not.
         */
        async isClosable() {
          return invoke("plugin:window|is_closable", {
            label: this.label
          });
        }
        /**
         * Gets the window's current visible state.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * const visible = await getCurrentWindow().isVisible();
         * ```
         *
         * @returns Whether the window is visible or not.
         */
        async isVisible() {
          return invoke("plugin:window|is_visible", {
            label: this.label
          });
        }
        /**
         * Gets the window's current title.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * const title = await getCurrentWindow().title();
         * ```
         */
        async title() {
          return invoke("plugin:window|title", {
            label: this.label
          });
        }
        /**
         * Gets the window's current theme.
         *
         * #### Platform-specific
         *
         * - **macOS:** Theme was introduced on macOS 10.14. Returns `light` on macOS 10.13 and below.
         *
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * const theme = await getCurrentWindow().theme();
         * ```
         *
         * @returns The window theme.
         */
        async theme() {
          return invoke("plugin:window|theme", {
            label: this.label
          });
        }
        /**
         * Whether the window is configured to be always on top of other windows or not.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * const alwaysOnTop = await getCurrentWindow().isAlwaysOnTop();
         * ```
         *
         * @returns Whether the window is visible or not.
         */
        async isAlwaysOnTop() {
          return invoke("plugin:window|is_always_on_top", {
            label: this.label
          });
        }
        async activityName() {
          return invoke("plugin:window|activity_name", {
            label: this.label
          });
        }
        async sceneIdentifier() {
          return invoke("plugin:window|scene_identifier", {
            label: this.label
          });
        }
        // Setters
        /**
         * Centers the window.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().center();
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async center() {
          return invoke("plugin:window|center", {
            label: this.label
          });
        }
        /**
         *  Requests user attention to the window, this has no effect if the application
         * is already focused. How requesting for user attention manifests is platform dependent,
         * see `UserAttentionType` for details.
         *
         * Providing `null` will unset the request for user attention. Unsetting the request for
         * user attention might not be done automatically by the WM when the window receives input.
         *
         * #### Platform-specific
         *
         * - **macOS:** `null` has no effect.
         * - **Linux:** Urgency levels have the same effect.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().requestUserAttention();
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async requestUserAttention(requestType) {
          let requestType_ = null;
          if (requestType) {
            if (requestType === UserAttentionType.Critical) {
              requestType_ = { type: "Critical" };
            } else {
              requestType_ = { type: "Informational" };
            }
          }
          return invoke("plugin:window|request_user_attention", {
            label: this.label,
            value: requestType_
          });
        }
        /**
         * Updates the window resizable flag.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setResizable(false);
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async setResizable(resizable) {
          return invoke("plugin:window|set_resizable", {
            label: this.label,
            value: resizable
          });
        }
        /**
         * Enable or disable the window.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setEnabled(false);
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         *
         * @since 2.0.0
         */
        async setEnabled(enabled) {
          return invoke("plugin:window|set_enabled", {
            label: this.label,
            value: enabled
          });
        }
        /**
         * Whether the window is enabled or disabled.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setEnabled(false);
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         *
         * @since 2.0.0
         */
        async isEnabled() {
          return invoke("plugin:window|is_enabled", {
            label: this.label
          });
        }
        /**
         * Sets whether the window's native maximize button is enabled or not.
         * If resizable is set to false, this setting is ignored.
         *
         * #### Platform-specific
         *
         * - **macOS:** Disables the "zoom" button in the window titlebar, which is also used to enter fullscreen mode.
         * - **Linux / iOS / Android:** Unsupported.
         *
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setMaximizable(false);
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async setMaximizable(maximizable) {
          return invoke("plugin:window|set_maximizable", {
            label: this.label,
            value: maximizable
          });
        }
        /**
         * Sets whether the window's native minimize button is enabled or not.
         *
         * #### Platform-specific
         *
         * - **Linux / iOS / Android:** Unsupported.
         *
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setMinimizable(false);
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async setMinimizable(minimizable) {
          return invoke("plugin:window|set_minimizable", {
            label: this.label,
            value: minimizable
          });
        }
        /**
         * Sets whether the window's native close button is enabled or not.
         *
         * #### Platform-specific
         *
         * - **Linux:** GTK+ will do its best to convince the window manager not to show a close button. Depending on the system, this function may not have any effect when called on a window that is already visible
         * - **iOS / Android:** Unsupported.
         *
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setClosable(false);
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async setClosable(closable) {
          return invoke("plugin:window|set_closable", {
            label: this.label,
            value: closable
          });
        }
        /**
         * Sets the window title.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setTitle('Tauri');
         * ```
         *
         * @param title The new title
         * @returns A promise indicating the success or failure of the operation.
         */
        async setTitle(title) {
          return invoke("plugin:window|set_title", {
            label: this.label,
            value: title
          });
        }
        /**
         * Maximizes the window.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().maximize();
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async maximize() {
          return invoke("plugin:window|maximize", {
            label: this.label
          });
        }
        /**
         * Unmaximizes the window.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().unmaximize();
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async unmaximize() {
          return invoke("plugin:window|unmaximize", {
            label: this.label
          });
        }
        /**
         * Toggles the window maximized state.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().toggleMaximize();
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async toggleMaximize() {
          return invoke("plugin:window|toggle_maximize", {
            label: this.label
          });
        }
        /**
         * Minimizes the window.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().minimize();
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async minimize() {
          return invoke("plugin:window|minimize", {
            label: this.label
          });
        }
        /**
         * Unminimizes the window.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().unminimize();
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async unminimize() {
          return invoke("plugin:window|unminimize", {
            label: this.label
          });
        }
        /**
         * Sets the window visibility to true.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().show();
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async show() {
          return invoke("plugin:window|show", {
            label: this.label
          });
        }
        /**
         * Sets the window visibility to false.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().hide();
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async hide() {
          return invoke("plugin:window|hide", {
            label: this.label
          });
        }
        /**
         * Closes the window.
         *
         * Note this emits a closeRequested event so you can intercept it. To force window close, use {@link Window.destroy}.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().close();
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async close() {
          return invoke("plugin:window|close", {
            label: this.label
          });
        }
        /**
         * Destroys the window. Behaves like {@link Window.close} but forces the window close instead of emitting a closeRequested event.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().destroy();
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async destroy() {
          return invoke("plugin:window|destroy", {
            label: this.label
          });
        }
        /**
         * Whether the window should have borders and bars.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setDecorations(false);
         * ```
         *
         * @param decorations Whether the window should have borders and bars.
         * @returns A promise indicating the success or failure of the operation.
         */
        async setDecorations(decorations) {
          return invoke("plugin:window|set_decorations", {
            label: this.label,
            value: decorations
          });
        }
        /**
         * Whether or not the window should have shadow.
         *
         * #### Platform-specific
         *
         * - **Windows:**
         *   - `false` has no effect on decorated window, shadows are always ON.
         *   - `true` will make undecorated window have a 1px white border,
         * and on Windows 11, it will have a rounded corners.
         * - **Linux:** Unsupported.
         *
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setShadow(false);
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async setShadow(enable) {
          return invoke("plugin:window|set_shadow", {
            label: this.label,
            value: enable
          });
        }
        /**
         * Set window effects.
         */
        async setEffects(effects) {
          return invoke("plugin:window|set_effects", {
            label: this.label,
            value: effects
          });
        }
        /**
         * Clear any applied effects if possible.
         */
        async clearEffects() {
          return invoke("plugin:window|set_effects", {
            label: this.label,
            value: null
          });
        }
        /**
         * Whether the window should always be on top of other windows.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setAlwaysOnTop(true);
         * ```
         *
         * @param alwaysOnTop Whether the window should always be on top of other windows or not.
         * @returns A promise indicating the success or failure of the operation.
         */
        async setAlwaysOnTop(alwaysOnTop) {
          return invoke("plugin:window|set_always_on_top", {
            label: this.label,
            value: alwaysOnTop
          });
        }
        /**
         * Whether the window should always be below other windows.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setAlwaysOnBottom(true);
         * ```
         *
         * @param alwaysOnBottom Whether the window should always be below other windows or not.
         * @returns A promise indicating the success or failure of the operation.
         */
        async setAlwaysOnBottom(alwaysOnBottom) {
          return invoke("plugin:window|set_always_on_bottom", {
            label: this.label,
            value: alwaysOnBottom
          });
        }
        /**
         * Prevents the window contents from being captured by other apps.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setContentProtected(true);
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async setContentProtected(protected_) {
          return invoke("plugin:window|set_content_protected", {
            label: this.label,
            value: protected_
          });
        }
        /**
         * Resizes the window with a new inner size.
         * @example
         * ```typescript
         * import { getCurrentWindow, LogicalSize } from '@tauri-apps/api/window';
         * await getCurrentWindow().setSize(new LogicalSize(600, 500));
         * ```
         *
         * @param size The logical or physical inner size.
         * @returns A promise indicating the success or failure of the operation.
         */
        async setSize(size) {
          return invoke("plugin:window|set_size", {
            label: this.label,
            value: size instanceof Size ? size : new Size(size)
          });
        }
        /**
         * Sets the window minimum inner size. If the `size` argument is not provided, the constraint is unset.
         * @example
         * ```typescript
         * import { getCurrentWindow, PhysicalSize } from '@tauri-apps/api/window';
         * await getCurrentWindow().setMinSize(new PhysicalSize(600, 500));
         * ```
         *
         * @param size The logical or physical inner size, or `null` to unset the constraint.
         * @returns A promise indicating the success or failure of the operation.
         */
        async setMinSize(size) {
          return invoke("plugin:window|set_min_size", {
            label: this.label,
            value: size instanceof Size ? size : size ? new Size(size) : null
          });
        }
        /**
         * Sets the window maximum inner size. If the `size` argument is undefined, the constraint is unset.
         * @example
         * ```typescript
         * import { getCurrentWindow, LogicalSize } from '@tauri-apps/api/window';
         * await getCurrentWindow().setMaxSize(new LogicalSize(600, 500));
         * ```
         *
         * @param size The logical or physical inner size, or `null` to unset the constraint.
         * @returns A promise indicating the success or failure of the operation.
         */
        async setMaxSize(size) {
          return invoke("plugin:window|set_max_size", {
            label: this.label,
            value: size instanceof Size ? size : size ? new Size(size) : null
          });
        }
        /**
         * Sets the window inner size constraints.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setSizeConstraints({ minWidth: 300 });
         * ```
         *
         * @param constraints The logical or physical inner size, or `null` to unset the constraint.
         * @returns A promise indicating the success or failure of the operation.
         */
        async setSizeConstraints(constraints) {
          function logical(pixel) {
            return pixel ? { Logical: pixel } : null;
          }
          return invoke("plugin:window|set_size_constraints", {
            label: this.label,
            value: {
              minWidth: logical(constraints === null || constraints === void 0 ? void 0 : constraints.minWidth),
              minHeight: logical(constraints === null || constraints === void 0 ? void 0 : constraints.minHeight),
              maxWidth: logical(constraints === null || constraints === void 0 ? void 0 : constraints.maxWidth),
              maxHeight: logical(constraints === null || constraints === void 0 ? void 0 : constraints.maxHeight)
            }
          });
        }
        /**
         * Sets the window outer position.
         * @example
         * ```typescript
         * import { getCurrentWindow, LogicalPosition } from '@tauri-apps/api/window';
         * await getCurrentWindow().setPosition(new LogicalPosition(600, 500));
         * ```
         *
         * @param position The new position, in logical or physical pixels.
         * @returns A promise indicating the success or failure of the operation.
         */
        async setPosition(position) {
          return invoke("plugin:window|set_position", {
            label: this.label,
            value: position instanceof Position ? position : new Position(position)
          });
        }
        /**
         * Sets the window fullscreen state.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setFullscreen(true);
         * ```
         *
         * @param fullscreen Whether the window should go to fullscreen or not.
         * @returns A promise indicating the success or failure of the operation.
         */
        async setFullscreen(fullscreen) {
          return invoke("plugin:window|set_fullscreen", {
            label: this.label,
            value: fullscreen
          });
        }
        /**
         * On macOS, Toggles a fullscreen mode that doesn’t require a new macOS space. Returns a boolean indicating whether the transition was successful (this won’t work if the window was already in the native fullscreen).
         * This is how fullscreen used to work on macOS in versions before Lion. And allows the user to have a fullscreen window without using another space or taking control over the entire monitor.
         *
         * On other platforms, this is the same as {@link Window.setFullscreen}.
         *
         * @param fullscreen Whether the window should go to simple fullscreen or not.
         * @returns A promise indicating the success or failure of the operation.
         */
        async setSimpleFullscreen(fullscreen) {
          return invoke("plugin:window|set_simple_fullscreen", {
            label: this.label,
            value: fullscreen
          });
        }
        /**
         * Bring the window to front and focus.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setFocus();
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async setFocus() {
          return invoke("plugin:window|set_focus", {
            label: this.label
          });
        }
        /**
         * Sets whether the window can be focused.
         *
         * #### Platform-specific
         *
         * - **macOS**: If the window is already focused, it is not possible to unfocus it after calling `set_focusable(false)`.
         *   In this case, you might consider calling {@link Window.setFocus} but it will move the window to the back i.e. at the bottom in terms of z-order.
         *
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setFocusable(true);
         * ```
         *
         * @param focusable Whether the window can be focused.
         * @returns A promise indicating the success or failure of the operation.
         */
        async setFocusable(focusable) {
          return invoke("plugin:window|set_focusable", {
            label: this.label,
            value: focusable
          });
        }
        /**
         * Sets the window icon.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setIcon('/tauri/awesome.png');
         * ```
         *
         * Note that you may need the `image-ico` or `image-png` Cargo features to use this API.
         * To enable it, change your Cargo.toml file:
         * ```toml
         * [dependencies]
         * tauri = { version = "...", features = ["...", "image-png"] }
         * ```
         *
         * @param icon Icon bytes or path to the icon file.
         * @returns A promise indicating the success or failure of the operation.
         */
        async setIcon(icon) {
          return invoke("plugin:window|set_icon", {
            label: this.label,
            value: transformImage(icon)
          });
        }
        /**
         * Whether the window icon should be hidden from the taskbar or not.
         *
         * #### Platform-specific
         *
         * - **macOS:** Unsupported.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setSkipTaskbar(true);
         * ```
         *
         * @param skip true to hide window icon, false to show it.
         * @returns A promise indicating the success or failure of the operation.
         */
        async setSkipTaskbar(skip) {
          return invoke("plugin:window|set_skip_taskbar", {
            label: this.label,
            value: skip
          });
        }
        /**
         * Grabs the cursor, preventing it from leaving the window.
         *
         * There's no guarantee that the cursor will be hidden. You should
         * hide it by yourself if you want so.
         *
         * #### Platform-specific
         *
         * - **Linux:** Unsupported.
         * - **macOS:** This locks the cursor in a fixed location, which looks visually awkward.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setCursorGrab(true);
         * ```
         *
         * @param grab `true` to grab the cursor icon, `false` to release it.
         * @returns A promise indicating the success or failure of the operation.
         */
        async setCursorGrab(grab) {
          return invoke("plugin:window|set_cursor_grab", {
            label: this.label,
            value: grab
          });
        }
        /**
         * Modifies the cursor's visibility.
         *
         * #### Platform-specific
         *
         * - **Windows:** The cursor is only hidden within the confines of the window.
         * - **macOS:** The cursor is hidden as long as the window has input focus, even if the cursor is
         *   outside of the window.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setCursorVisible(false);
         * ```
         *
         * @param visible If `false`, this will hide the cursor. If `true`, this will show the cursor.
         * @returns A promise indicating the success or failure of the operation.
         */
        async setCursorVisible(visible) {
          return invoke("plugin:window|set_cursor_visible", {
            label: this.label,
            value: visible
          });
        }
        /**
         * Modifies the cursor icon of the window.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setCursorIcon('help');
         * ```
         *
         * @param icon The new cursor icon.
         * @returns A promise indicating the success or failure of the operation.
         */
        async setCursorIcon(icon) {
          return invoke("plugin:window|set_cursor_icon", {
            label: this.label,
            value: icon
          });
        }
        /**
         * Sets the window background color.
         *
         * #### Platform-specific:
         *
         * - **Windows:** alpha channel is ignored.
         * - **iOS / Android:** Unsupported.
         *
         * @returns A promise indicating the success or failure of the operation.
         *
         * @since 2.1.0
         */
        async setBackgroundColor(color) {
          return invoke("plugin:window|set_background_color", { color });
        }
        /**
         * Changes the position of the cursor in window coordinates.
         * @example
         * ```typescript
         * import { getCurrentWindow, LogicalPosition } from '@tauri-apps/api/window';
         * await getCurrentWindow().setCursorPosition(new LogicalPosition(600, 300));
         * ```
         *
         * @param position The new cursor position.
         * @returns A promise indicating the success or failure of the operation.
         */
        async setCursorPosition(position) {
          return invoke("plugin:window|set_cursor_position", {
            label: this.label,
            value: position instanceof Position ? position : new Position(position)
          });
        }
        /**
         * Changes the cursor events behavior.
         *
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setIgnoreCursorEvents(true);
         * ```
         *
         * @param ignore `true` to ignore the cursor events; `false` to process them as usual.
         * @returns A promise indicating the success or failure of the operation.
         */
        async setIgnoreCursorEvents(ignore) {
          return invoke("plugin:window|set_ignore_cursor_events", {
            label: this.label,
            value: ignore
          });
        }
        /**
         * Starts dragging the window.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().startDragging();
         * ```
         *
         * @return A promise indicating the success or failure of the operation.
         */
        async startDragging() {
          return invoke("plugin:window|start_dragging", {
            label: this.label
          });
        }
        /**
         * Starts resize-dragging the window.
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().startResizeDragging();
         * ```
         *
         * @return A promise indicating the success or failure of the operation.
         */
        async startResizeDragging(direction) {
          return invoke("plugin:window|start_resize_dragging", {
            label: this.label,
            value: direction
          });
        }
        /**
         * Sets the badge count. It is app wide and not specific to this window.
         *
         * #### Platform-specific
         *
         * - **Windows**: Unsupported. Use @{linkcode Window.setOverlayIcon} instead.
         *
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setBadgeCount(5);
         * ```
         *
         * @param count The badge count. Use `undefined` to remove the badge.
         * @return A promise indicating the success or failure of the operation.
         */
        async setBadgeCount(count) {
          return invoke("plugin:window|set_badge_count", {
            label: this.label,
            value: count
          });
        }
        /**
         * Sets the badge cont **macOS only**.
         *
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setBadgeLabel("Hello");
         * ```
         *
         * @param label The badge label. Use `undefined` to remove the badge.
         * @return A promise indicating the success or failure of the operation.
         */
        async setBadgeLabel(label) {
          return invoke("plugin:window|set_badge_label", {
            label: this.label,
            value: label
          });
        }
        /**
         * Sets the overlay icon. **Windows only**
         * The overlay icon can be set for every window.
         *
         *
         * Note that you may need the `image-ico` or `image-png` Cargo features to use this API.
         * To enable it, change your Cargo.toml file:
         *
         * ```toml
         * [dependencies]
         * tauri = { version = "...", features = ["...", "image-png"] }
         * ```
         *
         * @example
         * ```typescript
         * import { getCurrentWindow } from '@tauri-apps/api/window';
         * await getCurrentWindow().setOverlayIcon("/tauri/awesome.png");
         * ```
         *
         * @param icon Icon bytes or path to the icon file. Use `undefined` to remove the overlay icon.
         * @return A promise indicating the success or failure of the operation.
         */
        async setOverlayIcon(icon) {
          return invoke("plugin:window|set_overlay_icon", {
            label: this.label,
            value: icon ? transformImage(icon) : void 0
          });
        }
        /**
         * Sets the taskbar progress state.
         *
         * #### Platform-specific
         *
         * - **Linux / macOS**: Progress bar is app-wide and not specific to this window.
         * - **Linux**: Only supported desktop environments with `libunity` (e.g. GNOME).
         *
         * @example
         * ```typescript
         * import { getCurrentWindow, ProgressBarStatus } from '@tauri-apps/api/window';
         * await getCurrentWindow().setProgressBar({
         *   status: ProgressBarStatus.Normal,
         *   progress: 50,
         * });
         * ```
         *
         * @return A promise indicating the success or failure of the operation.
         */
        async setProgressBar(state) {
          return invoke("plugin:window|set_progress_bar", {
            label: this.label,
            value: state
          });
        }
        /**
         * Sets whether the window should be visible on all workspaces or virtual desktops.
         *
         * #### Platform-specific
         *
         * - **Windows / iOS / Android:** Unsupported.
         *
         * @since 2.0.0
         */
        async setVisibleOnAllWorkspaces(visible) {
          return invoke("plugin:window|set_visible_on_all_workspaces", {
            label: this.label,
            value: visible
          });
        }
        /**
         * Sets the title bar style. **macOS only**.
         *
         * @since 2.0.0
         */
        async setTitleBarStyle(style) {
          return invoke("plugin:window|set_title_bar_style", {
            label: this.label,
            value: style
          });
        }
        /**
         * Set window theme, pass in `null` or `undefined` to follow system theme
         *
         * #### Platform-specific
         *
         * - **Linux / macOS**: Theme is app-wide and not specific to this window.
         * - **iOS / Android:** Unsupported.
         *
         * @since 2.0.0
         */
        async setTheme(theme) {
          return invoke("plugin:window|set_theme", {
            label: this.label,
            value: theme
          });
        }
        // Listeners
        /**
         * Listen to window resize.
         *
         * @example
         * ```typescript
         * import { getCurrentWindow } from "@tauri-apps/api/window";
         * const unlisten = await getCurrentWindow().onResized(({ payload: size }) => {
         *  console.log('Window resized', size);
         * });
         *
         * // you need to call unlisten if your handler goes out of scope e.g. the component is unmounted
         * unlisten();
         * ```
         *
         * @returns A promise resolving to a function to unlisten to the event.
         * Note that removing the listener is required if your listener goes out of scope e.g. the component is unmounted.
         */
        async onResized(handler) {
          return this.listen(TauriEvent.WINDOW_RESIZED, (e) => {
            e.payload = new PhysicalSize(e.payload);
            handler(e);
          });
        }
        /**
         * Listen to window move.
         *
         * @example
         * ```typescript
         * import { getCurrentWindow } from "@tauri-apps/api/window";
         * const unlisten = await getCurrentWindow().onMoved(({ payload: position }) => {
         *  console.log('Window moved', position);
         * });
         *
         * // you need to call unlisten if your handler goes out of scope e.g. the component is unmounted
         * unlisten();
         * ```
         *
         * @returns A promise resolving to a function to unlisten to the event.
         * Note that removing the listener is required if your listener goes out of scope e.g. the component is unmounted.
         */
        async onMoved(handler) {
          return this.listen(TauriEvent.WINDOW_MOVED, (e) => {
            e.payload = new PhysicalPosition(e.payload);
            handler(e);
          });
        }
        /**
         * Listen to window close requested. Emitted when the user requests to closes the window.
         *
         * @example
         * ```typescript
         * import { getCurrentWindow } from "@tauri-apps/api/window";
         * import { confirm } from '@tauri-apps/api/dialog';
         * const unlisten = await getCurrentWindow().onCloseRequested(async (event) => {
         *   const confirmed = await confirm('Are you sure?');
         *   if (!confirmed) {
         *     // user did not confirm closing the window; let's prevent it
         *     event.preventDefault();
         *   }
         * });
         *
         * // you need to call unlisten if your handler goes out of scope e.g. the component is unmounted
         * unlisten();
         * ```
         *
         * @returns A promise resolving to a function to unlisten to the event.
         * Note that removing the listener is required if your listener goes out of scope e.g. the component is unmounted.
         */
        async onCloseRequested(handler) {
          return this.listen(TauriEvent.WINDOW_CLOSE_REQUESTED, async (event) => {
            const evt = new CloseRequestedEvent(event);
            await handler(evt);
            if (!evt.isPreventDefault()) {
              await this.destroy();
            }
          });
        }
        /**
         * Listen to a file drop event.
         * The listener is triggered when the user hovers the selected files on the webview,
         * drops the files or cancels the operation.
         *
         * @example
         * ```typescript
         * import { getCurrentWindow } from "@tauri-apps/api/webview";
         * const unlisten = await getCurrentWindow().onDragDropEvent((event) => {
         *  if (event.payload.type === 'over') {
         *    console.log('User hovering', event.payload.position);
         *  } else if (event.payload.type === 'drop') {
         *    console.log('User dropped', event.payload.paths);
         *  } else {
         *    console.log('File drop cancelled');
         *  }
         * });
         *
         * // you need to call unlisten if your handler goes out of scope e.g. the component is unmounted
         * unlisten();
         * ```
         *
         * @returns A promise resolving to a function to unlisten to the event.
         * Note that removing the listener is required if your listener goes out of scope e.g. the component is unmounted.
         */
        async onDragDropEvent(handler) {
          const unlistenDrag = await this.listen(TauriEvent.DRAG_ENTER, (event) => {
            handler({
              ...event,
              payload: {
                type: "enter",
                paths: event.payload.paths,
                position: new PhysicalPosition(event.payload.position)
              }
            });
          });
          const unlistenDragOver = await this.listen(TauriEvent.DRAG_OVER, (event) => {
            handler({
              ...event,
              payload: {
                type: "over",
                position: new PhysicalPosition(event.payload.position)
              }
            });
          });
          const unlistenDrop = await this.listen(TauriEvent.DRAG_DROP, (event) => {
            handler({
              ...event,
              payload: {
                type: "drop",
                paths: event.payload.paths,
                position: new PhysicalPosition(event.payload.position)
              }
            });
          });
          const unlistenCancel = await this.listen(TauriEvent.DRAG_LEAVE, (event) => {
            handler({ ...event, payload: { type: "leave" } });
          });
          return () => {
            unlistenDrag();
            unlistenDrop();
            unlistenDragOver();
            unlistenCancel();
          };
        }
        /**
         * Listen to window focus change.
         *
         * @example
         * ```typescript
         * import { getCurrentWindow } from "@tauri-apps/api/window";
         * const unlisten = await getCurrentWindow().onFocusChanged(({ payload: focused }) => {
         *  console.log('Focus changed, window is focused? ' + focused);
         * });
         *
         * // you need to call unlisten if your handler goes out of scope e.g. the component is unmounted
         * unlisten();
         * ```
         *
         * @returns A promise resolving to a function to unlisten to the event.
         * Note that removing the listener is required if your listener goes out of scope e.g. the component is unmounted.
         */
        async onFocusChanged(handler) {
          const unlistenFocus = await this.listen(TauriEvent.WINDOW_FOCUS, (event) => {
            handler({ ...event, payload: true });
          });
          const unlistenBlur = await this.listen(TauriEvent.WINDOW_BLUR, (event) => {
            handler({ ...event, payload: false });
          });
          return () => {
            unlistenFocus();
            unlistenBlur();
          };
        }
        /**
         * Listen to window scale change. Emitted when the window's scale factor has changed.
         * The following user actions can cause DPI changes:
         * - Changing the display's resolution.
         * - Changing the display's scale factor (e.g. in Control Panel on Windows).
         * - Moving the window to a display with a different scale factor.
         *
         * @example
         * ```typescript
         * import { getCurrentWindow } from "@tauri-apps/api/window";
         * const unlisten = await getCurrentWindow().onScaleChanged(({ payload }) => {
         *  console.log('Scale changed', payload.scaleFactor, payload.size);
         * });
         *
         * // you need to call unlisten if your handler goes out of scope e.g. the component is unmounted
         * unlisten();
         * ```
         *
         * @returns A promise resolving to a function to unlisten to the event.
         * Note that removing the listener is required if your listener goes out of scope e.g. the component is unmounted.
         */
        async onScaleChanged(handler) {
          return this.listen(TauriEvent.WINDOW_SCALE_FACTOR_CHANGED, handler);
        }
        /**
         * Listen to the system theme change.
         *
         * @example
         * ```typescript
         * import { getCurrentWindow } from "@tauri-apps/api/window";
         * const unlisten = await getCurrentWindow().onThemeChanged(({ payload: theme }) => {
         *  console.log('New theme: ' + theme);
         * });
         *
         * // you need to call unlisten if your handler goes out of scope e.g. the component is unmounted
         * unlisten();
         * ```
         *
         * @returns A promise resolving to a function to unlisten to the event.
         * Note that removing the listener is required if your listener goes out of scope e.g. the component is unmounted.
         */
        async onThemeChanged(handler) {
          return this.listen(TauriEvent.WINDOW_THEME_CHANGED, handler);
        }
      };
      (function(BackgroundThrottlingPolicy2) {
        BackgroundThrottlingPolicy2["Disabled"] = "disabled";
        BackgroundThrottlingPolicy2["Throttle"] = "throttle";
        BackgroundThrottlingPolicy2["Suspend"] = "suspend";
      })(BackgroundThrottlingPolicy || (BackgroundThrottlingPolicy = {}));
      (function(ScrollBarStyle2) {
        ScrollBarStyle2["Default"] = "default";
        ScrollBarStyle2["FluentOverlay"] = "fluentOverlay";
      })(ScrollBarStyle || (ScrollBarStyle = {}));
      (function(Effect2) {
        Effect2["AppearanceBased"] = "appearanceBased";
        Effect2["Light"] = "light";
        Effect2["Dark"] = "dark";
        Effect2["MediumLight"] = "mediumLight";
        Effect2["UltraDark"] = "ultraDark";
        Effect2["Titlebar"] = "titlebar";
        Effect2["Selection"] = "selection";
        Effect2["Menu"] = "menu";
        Effect2["Popover"] = "popover";
        Effect2["Sidebar"] = "sidebar";
        Effect2["HeaderView"] = "headerView";
        Effect2["Sheet"] = "sheet";
        Effect2["WindowBackground"] = "windowBackground";
        Effect2["HudWindow"] = "hudWindow";
        Effect2["FullScreenUI"] = "fullScreenUI";
        Effect2["Tooltip"] = "tooltip";
        Effect2["ContentBackground"] = "contentBackground";
        Effect2["UnderWindowBackground"] = "underWindowBackground";
        Effect2["UnderPageBackground"] = "underPageBackground";
        Effect2["Mica"] = "mica";
        Effect2["Blur"] = "blur";
        Effect2["Acrylic"] = "acrylic";
        Effect2["Tabbed"] = "tabbed";
        Effect2["TabbedDark"] = "tabbedDark";
        Effect2["TabbedLight"] = "tabbedLight";
      })(Effect || (Effect = {}));
      (function(EffectState2) {
        EffectState2["FollowsWindowActiveState"] = "followsWindowActiveState";
        EffectState2["Active"] = "active";
        EffectState2["Inactive"] = "inactive";
      })(EffectState || (EffectState = {}));
    }
  });

  // node_modules/@tauri-apps/api/webview.js
  function getCurrentWebview() {
    return new Webview(getCurrentWindow(), window.__TAURI_INTERNALS__.metadata.currentWebview.label, {
      // @ts-expect-error `skip` is not defined in the public API but it is handled by the constructor
      skip: true
    });
  }
  async function getAllWebviews() {
    return invoke("plugin:webview|get_all_webviews").then((webviews) => webviews.map((w) => new Webview(new Window(w.windowLabel, {
      // @ts-expect-error `skip` is not defined in the public API but it is handled by the constructor
      skip: true
    }), w.label, {
      // @ts-expect-error `skip` is not defined in the public API but it is handled by the constructor
      skip: true
    })));
  }
  var localTauriEvents2, Webview;
  var init_webview = __esm({
    "node_modules/@tauri-apps/api/webview.js"() {
      init_dpi();
      init_event();
      init_core();
      init_window();
      localTauriEvents2 = ["tauri://created", "tauri://error"];
      Webview = class {
        /**
         * Creates a new Webview.
         * @example
         * ```typescript
         * import { Window } from '@tauri-apps/api/window'
         * import { Webview } from '@tauri-apps/api/webview'
         * const appWindow = new Window('my-label')
         *
         * appWindow.once('tauri://created', async function() {
         *   const webview = new Webview(appWindow, 'my-label', {
         *     url: 'https://github.com/tauri-apps/tauri',
         *
         *     // create a webview with specific logical position and size
         *     x: 0,
         *     y: 0,
         *     width: 800,
         *     height: 600,
         *   });
         *
         *   webview.once('tauri://created', function () {
         *     // webview successfully created
         *   });
         *   webview.once('tauri://error', function (e) {
         *     // an error happened creating the webview
         *   });
         * });
         * ```
         *
         * @param window the window to add this webview to.
         * @param label The unique webview label. Must be alphanumeric: `a-zA-Z-/:_`.
         * @returns The {@link Webview} instance to communicate with the webview.
         */
        constructor(window2, label, options) {
          this.window = window2;
          this.label = label;
          this.listeners = /* @__PURE__ */ Object.create(null);
          if (!(options === null || options === void 0 ? void 0 : options.skip)) {
            invoke("plugin:webview|create_webview", {
              windowLabel: window2.label,
              options: {
                ...options,
                label
              }
            }).then(async () => this.emit("tauri://created")).catch(async (e) => this.emit("tauri://error", e));
          }
        }
        /**
         * Gets the Webview for the webview associated with the given label.
         * @example
         * ```typescript
         * import { Webview } from '@tauri-apps/api/webview';
         * const mainWebview = Webview.getByLabel('main');
         * ```
         *
         * @param label The webview label.
         * @returns The Webview instance to communicate with the webview or null if the webview doesn't exist.
         */
        static async getByLabel(label) {
          var _a;
          return (_a = (await getAllWebviews()).find((w) => w.label === label)) !== null && _a !== void 0 ? _a : null;
        }
        /**
         * Get an instance of `Webview` for the current webview.
         */
        static getCurrent() {
          return getCurrentWebview();
        }
        /**
         * Gets a list of instances of `Webview` for all available webviews.
         */
        static async getAll() {
          return getAllWebviews();
        }
        /**
         * Listen to an emitted event on this webview.
         *
         * @example
         * ```typescript
         * import { getCurrentWebview } from '@tauri-apps/api/webview';
         * const unlisten = await getCurrentWebview().listen<string>('state-changed', (event) => {
         *   console.log(`Got error: ${payload}`);
         * });
         *
         * // you need to call unlisten if your handler goes out of scope e.g. the component is unmounted
         * unlisten();
         * ```
         *
         * @param event Event name. Must include only alphanumeric characters, `-`, `/`, `:` and `_`.
         * @param handler Event handler.
         * @returns A promise resolving to a function to unlisten to the event.
         * Note that removing the listener is required if your listener goes out of scope e.g. the component is unmounted.
         */
        async listen(event, handler) {
          if (this._handleTauriEvent(event, handler)) {
            return () => {
              const listeners = this.listeners[event];
              listeners.splice(listeners.indexOf(handler), 1);
            };
          }
          return listen(event, handler, {
            target: { kind: "Webview", label: this.label }
          });
        }
        /**
         * Listen to an emitted event on this webview only once.
         *
         * @example
         * ```typescript
         * import { getCurrentWebview } from '@tauri-apps/api/webview';
         * const unlisten = await getCurrent().once<null>('initialized', (event) => {
         *   console.log(`Webview initialized!`);
         * });
         *
         * // you need to call unlisten if your handler goes out of scope e.g. the component is unmounted
         * unlisten();
         * ```
         *
         * @param event Event name. Must include only alphanumeric characters, `-`, `/`, `:` and `_`.
         * @param handler Event handler.
         * @returns A promise resolving to a function to unlisten to the event.
         * Note that removing the listener is required if your listener goes out of scope e.g. the component is unmounted.
         */
        async once(event, handler) {
          if (this._handleTauriEvent(event, handler)) {
            return () => {
              const listeners = this.listeners[event];
              listeners.splice(listeners.indexOf(handler), 1);
            };
          }
          return once(event, handler, {
            target: { kind: "Webview", label: this.label }
          });
        }
        /**
         * Emits an event to all {@link EventTarget|targets}.
         *
         * @example
         * ```typescript
         * import { getCurrentWebview } from '@tauri-apps/api/webview';
         * await getCurrentWebview().emit('webview-loaded', { loggedIn: true, token: 'authToken' });
         * ```
         *
         * @param event Event name. Must include only alphanumeric characters, `-`, `/`, `:` and `_`.
         * @param payload Event payload.
         */
        async emit(event, payload) {
          if (localTauriEvents2.includes(event)) {
            for (const handler of this.listeners[event] || []) {
              handler({
                event,
                id: -1,
                payload
              });
            }
            return;
          }
          return emit(event, payload);
        }
        /**
         * Emits an event to all {@link EventTarget|targets} matching the given target.
         *
         * @example
         * ```typescript
         * import { getCurrentWebview } from '@tauri-apps/api/webview';
         * await getCurrentWebview().emitTo('main', 'webview-loaded', { loggedIn: true, token: 'authToken' });
         * ```
         *
         * @param target Label of the target Window/Webview/WebviewWindow or raw {@link EventTarget} object.
         * @param event Event name. Must include only alphanumeric characters, `-`, `/`, `:` and `_`.
         * @param payload Event payload.
         */
        async emitTo(target, event, payload) {
          if (localTauriEvents2.includes(event)) {
            for (const handler of this.listeners[event] || []) {
              handler({
                event,
                id: -1,
                payload
              });
            }
            return;
          }
          return emitTo(target, event, payload);
        }
        /** @ignore */
        _handleTauriEvent(event, handler) {
          if (localTauriEvents2.includes(event)) {
            if (!(event in this.listeners)) {
              this.listeners[event] = [handler];
            } else {
              this.listeners[event].push(handler);
            }
            return true;
          }
          return false;
        }
        // Getters
        /**
         * The position of the top-left hand corner of the webview's client area relative to the top-left hand corner of the desktop.
         * @example
         * ```typescript
         * import { getCurrentWebview } from '@tauri-apps/api/webview';
         * const position = await getCurrentWebview().position();
         * ```
         *
         * @returns The webview's position.
         */
        async position() {
          return invoke("plugin:webview|webview_position", {
            label: this.label
          }).then((p) => new PhysicalPosition(p));
        }
        /**
         * The physical size of the webview's client area.
         * The client area is the content of the webview, excluding the title bar and borders.
         * @example
         * ```typescript
         * import { getCurrentWebview } from '@tauri-apps/api/webview';
         * const size = await getCurrentWebview().size();
         * ```
         *
         * @returns The webview's size.
         */
        async size() {
          return invoke("plugin:webview|webview_size", {
            label: this.label
          }).then((s) => new PhysicalSize(s));
        }
        // Setters
        /**
         * Closes the webview.
         * @example
         * ```typescript
         * import { getCurrentWebview } from '@tauri-apps/api/webview';
         * await getCurrentWebview().close();
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async close() {
          return invoke("plugin:webview|webview_close", {
            label: this.label
          });
        }
        /**
         * Resizes the webview.
         * @example
         * ```typescript
         * import { getCurrent, LogicalSize } from '@tauri-apps/api/webview';
         * await getCurrentWebview().setSize(new LogicalSize(600, 500));
         * ```
         *
         * @param size The logical or physical size.
         * @returns A promise indicating the success or failure of the operation.
         */
        async setSize(size) {
          return invoke("plugin:webview|set_webview_size", {
            label: this.label,
            value: size instanceof Size ? size : new Size(size)
          });
        }
        /**
         * Sets the webview position.
         * @example
         * ```typescript
         * import { getCurrent, LogicalPosition } from '@tauri-apps/api/webview';
         * await getCurrentWebview().setPosition(new LogicalPosition(600, 500));
         * ```
         *
         * @param position The new position, in logical or physical pixels.
         * @returns A promise indicating the success or failure of the operation.
         */
        async setPosition(position) {
          return invoke("plugin:webview|set_webview_position", {
            label: this.label,
            value: position instanceof Position ? position : new Position(position)
          });
        }
        /**
         * Bring the webview to front and focus.
         * @example
         * ```typescript
         * import { getCurrentWebview } from '@tauri-apps/api/webview';
         * await getCurrentWebview().setFocus();
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async setFocus() {
          return invoke("plugin:webview|set_webview_focus", {
            label: this.label
          });
        }
        /**
         * Sets whether the webview should automatically grow and shrink its size and position when the parent window resizes.
         * @example
         * ```typescript
         * import { getCurrentWebview } from '@tauri-apps/api/webview';
         * await getCurrentWebview().setAutoResize(true);
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async setAutoResize(autoResize) {
          return invoke("plugin:webview|set_webview_auto_resize", {
            label: this.label,
            value: autoResize
          });
        }
        /**
         * Hide the webview.
         * @example
         * ```typescript
         * import { getCurrentWebview } from '@tauri-apps/api/webview';
         * await getCurrentWebview().hide();
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async hide() {
          return invoke("plugin:webview|webview_hide", {
            label: this.label
          });
        }
        /**
         * Show the webview.
         * @example
         * ```typescript
         * import { getCurrentWebview } from '@tauri-apps/api/webview';
         * await getCurrentWebview().show();
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async show() {
          return invoke("plugin:webview|webview_show", {
            label: this.label
          });
        }
        /**
         * Set webview zoom level.
         * @example
         * ```typescript
         * import { getCurrentWebview } from '@tauri-apps/api/webview';
         * await getCurrentWebview().setZoom(1.5);
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async setZoom(scaleFactor) {
          return invoke("plugin:webview|set_webview_zoom", {
            label: this.label,
            value: scaleFactor
          });
        }
        /**
         * Moves this webview to the given label.
         * @example
         * ```typescript
         * import { getCurrentWebview } from '@tauri-apps/api/webview';
         * await getCurrentWebview().reparent('other-window');
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async reparent(window2) {
          return invoke("plugin:webview|reparent", {
            label: this.label,
            window: typeof window2 === "string" ? window2 : window2.label
          });
        }
        /**
         * Clears all browsing data for this webview.
         * @example
         * ```typescript
         * import { getCurrentWebview } from '@tauri-apps/api/webview';
         * await getCurrentWebview().clearAllBrowsingData();
         * ```
         *
         * @returns A promise indicating the success or failure of the operation.
         */
        async clearAllBrowsingData() {
          return invoke("plugin:webview|clear_all_browsing_data");
        }
        /**
         * Specify the webview background color.
         *
         * #### Platfrom-specific:
         *
         * - **macOS / iOS**: Not implemented.
         * - **Windows**:
         *   - On Windows 7, transparency is not supported and the alpha value will be ignored.
         *   - On Windows higher than 7: translucent colors are not supported so any alpha value other than `0` will be replaced by `255`
         *
         * @returns A promise indicating the success or failure of the operation.
         *
         * @since 2.1.0
         */
        async setBackgroundColor(color) {
          return invoke("plugin:webview|set_webview_background_color", { color });
        }
        // Listeners
        /**
         * Listen to a file drop event.
         * The listener is triggered when the user hovers the selected files on the webview,
         * drops the files or cancels the operation.
         *
         * @example
         * ```typescript
         * import { getCurrentWebview } from "@tauri-apps/api/webview";
         * const unlisten = await getCurrentWebview().onDragDropEvent((event) => {
         *  if (event.payload.type === 'over') {
         *    console.log('User hovering', event.payload.position);
         *  } else if (event.payload.type === 'drop') {
         *    console.log('User dropped', event.payload.paths);
         *  } else {
         *    console.log('File drop cancelled');
         *  }
         * });
         *
         * // you need to call unlisten if your handler goes out of scope e.g. the component is unmounted
         * unlisten();
         * ```
         *
         * When the debugger panel is open, the drop position of this event may be inaccurate due to a known limitation.
         * To retrieve the correct drop position, please detach the debugger.
         *
         * @returns A promise resolving to a function to unlisten to the event.
         * Note that removing the listener is required if your listener goes out of scope e.g. the component is unmounted.
         */
        async onDragDropEvent(handler) {
          const unlistenDragEnter = await this.listen(TauriEvent.DRAG_ENTER, (event) => {
            handler({
              ...event,
              payload: {
                type: "enter",
                paths: event.payload.paths,
                position: new PhysicalPosition(event.payload.position)
              }
            });
          });
          const unlistenDragOver = await this.listen(TauriEvent.DRAG_OVER, (event) => {
            handler({
              ...event,
              payload: {
                type: "over",
                position: new PhysicalPosition(event.payload.position)
              }
            });
          });
          const unlistenDragDrop = await this.listen(TauriEvent.DRAG_DROP, (event) => {
            handler({
              ...event,
              payload: {
                type: "drop",
                paths: event.payload.paths,
                position: new PhysicalPosition(event.payload.position)
              }
            });
          });
          const unlistenDragLeave = await this.listen(TauriEvent.DRAG_LEAVE, (event) => {
            handler({ ...event, payload: { type: "leave" } });
          });
          return () => {
            unlistenDragEnter();
            unlistenDragDrop();
            unlistenDragOver();
            unlistenDragLeave();
          };
        }
      };
    }
  });

  // src/assets/settings.js
  var require_settings = __commonJS({
    "src/assets/settings.js"() {
      init_core();
      init_event();
      init_webview();
      var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
      var currentSettings = {
        hotkey: "CmdOrCtrl+Shift+D",
        engine: "whisper",
        model_path: "",
        audio_device: "",
        cleanup: { type: "None" },
        dictionary: [],
        live_typing: false,
        smart_routing: true,
        smart_mode: "auto",
        sound_effects: true
      };
      var dictHistory = [];
      var dictFilter = "all";
      var editingDictIndex = null;
      var editingHistoryId = null;
      var currentDetectedApp = null;
      var currentSmartMode = "auto";
      var isVoiceActive = false;
      var isTranscribingFile = false;
      var toastTimer = null;
      var clearConfirmTimer = null;
      function escapeHtml(str) {
        return String(str ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
      }
      function formatHotkeyShort(raw) {
        if (!raw) return "\u2318\u21E7D";
        return raw.replace(/CmdOrCtrl|CommandOrControl|Super|Cmd|Command/gi, "\u2318").replace(/Shift/gi, "\u21E7").replace(/Alt|Option/gi, "\u2325").replace(/Control|Ctrl/gi, "\u2303").replace(/\+/g, "");
      }
      function errorText(err, fallback = "Something went wrong.") {
        if (!err) return fallback;
        if (typeof err === "string") return err;
        return err.message || fallback;
      }
      var toastEl = document.getElementById("studio-toast");
      function showToast(message, durationMs = 2800) {
        if (!toastEl) return;
        toastEl.textContent = message;
        toastEl.hidden = false;
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
          toastEl.hidden = true;
        }, durationMs);
      }
      var navItems = Array.from(document.querySelectorAll(".nav-item[data-tab]"));
      var viewPanels = Array.from(document.querySelectorAll(".view-panel"));
      var saveToolbar = document.getElementById("save-toolbar");
      function switchTab(tabId) {
        if (!tabId) return;
        navItems.forEach((btn) => {
          const active = btn.getAttribute("data-tab") === tabId;
          btn.classList.toggle("active", active);
          if (active) btn.setAttribute("aria-current", "page");
          else btn.removeAttribute("aria-current");
        });
        viewPanels.forEach((panel) => {
          panel.classList.toggle("active", panel.id === `view-${tabId}`);
        });
        if (saveToolbar) {
          saveToolbar.hidden = !(tabId === "settings" || tabId === "ai");
        }
      }
      navItems.forEach((btn) => {
        btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab")));
      });
      listen("navigate_tab", ({ payload }) => {
        if (payload) switchTab(payload);
      });
      switchTab("home");
      function syncEngineCopy(engine) {
        const isWhisper = engine !== "apple";
        const title = document.getElementById("sidebar-engine-title");
        const sub = document.getElementById("sidebar-engine-sub");
        const boxNoneDesc = document.getElementById("box-none-desc");
        const footerText = document.getElementById("about-footer-text");
        if (title) title.textContent = isWhisper ? "Whisper \xB7 Local" : "Apple \xB7 On-device";
        if (sub) sub.textContent = isWhisper ? "Model local \xB7 no telemetry" : "en-US \xB7 no download";
        if (boxNoneDesc) {
          boxNoneDesc.textContent = isWhisper ? "Speech is transcribed locally by whisper.cpp (falling back to Apple on-device if no Whisper model is downloaded yet). Nothing leaves your Mac." : "Speech is transcribed locally by Apple on-device speech recognition (English US). Nothing leaves your Mac.";
        }
        if (footerText) {
          footerText.textContent = isWhisper ? "Utter 0.1.0 \xB7 macOS Apple Silicon \xB7 local whisper.cpp \xB7 no telemetry" : "Utter 0.1.0 \xB7 macOS Apple Silicon \xB7 Apple on-device en-US \xB7 no telemetry";
        }
      }
      function syncHotkeyBadges(raw) {
        const short = formatHotkeyShort(raw);
        const homeKbd = document.getElementById("home-hotkey-kbd");
        const voiceKbd = document.getElementById("voice-hotkey-kbd");
        if (homeKbd) homeKbd.textContent = short;
        if (voiceKbd) voiceKbd.textContent = short;
      }
      var engineRadios = Array.from(document.querySelectorAll('input[name="engine-type"]'));
      var boxNone = document.getElementById("box-None");
      var boxLocalOllama = document.getElementById("box-LocalOllama");
      var boxOpenAiCompat = document.getElementById("box-OpenAiCompat");
      var boxCustomPrompt = document.getElementById("box-CustomPrompt");
      var ollamaLocalUrl = document.getElementById("ollama-local-url");
      var ollamaLocalModel = document.getElementById("ollama-local-model");
      var oaiUrl = document.getElementById("oai-url");
      var oaiModel = document.getElementById("oai-model");
      var oaiKey = document.getElementById("oai-key");
      var aiCustomPrompt = document.getElementById("ai-custom-prompt");
      var testBar = document.getElementById("test-bar");
      var testBtn = document.getElementById("cleanup-test-btn");
      var testResult = document.getElementById("cleanup-test-result");
      var aiStatusNotice = document.getElementById("ai-status-notice");
      var btnDeleteKey = document.getElementById("btn-delete-key");
      var keychainPill = document.getElementById("keychain-status-pill");
      document.getElementById("btn-goto-ai-tab")?.addEventListener("click", () => switchTab("ai"));
      function updateAiEngineVisibility(type) {
        if (boxNone) boxNone.hidden = type !== "None";
        if (boxLocalOllama) boxLocalOllama.hidden = type !== "LocalOllama";
        if (boxOpenAiCompat) boxOpenAiCompat.hidden = type !== "OpenAiCompat";
        if (boxCustomPrompt) boxCustomPrompt.hidden = type === "None";
        if (testBar) testBar.hidden = type === "None";
        if (aiStatusNotice) aiStatusNotice.hidden = type !== "None";
        if (testResult) {
          testResult.textContent = "";
          testResult.className = "test-result-msg";
        }
        if (type === "OpenAiCompat") refreshKeychainStatus();
      }
      async function refreshKeychainStatus() {
        try {
          const saved = await invoke("has_keychain_secret", { account: "cleanup_openai_compat_key" });
          if (keychainPill) keychainPill.textContent = saved ? "Keychain: key saved" : "Keychain: no key saved";
          if (btnDeleteKey) btnDeleteKey.hidden = !saved;
        } catch {
          if (btnDeleteKey) btnDeleteKey.hidden = true;
        }
      }
      btnDeleteKey?.addEventListener("click", async () => {
        try {
          await invoke("delete_keychain_secret", { account: "cleanup_openai_compat_key" });
          if (oaiKey) oaiKey.value = "";
          await refreshKeychainStatus();
          showToast("Saved API key removed from Keychain.");
        } catch (e) {
          showToast(`Could not remove key: ${errorText(e)}`, 4e3);
        }
      });
      engineRadios.forEach((radio) => {
        radio.addEventListener("change", () => updateAiEngineVisibility(radio.value));
      });
      [ollamaLocalUrl, ollamaLocalModel, oaiUrl, oaiModel, oaiKey, aiCustomPrompt].forEach((input) => {
        input?.addEventListener("input", () => {
          if (testResult) {
            testResult.textContent = "";
            testResult.className = "test-result-msg";
          }
        });
      });
      document.querySelectorAll(".btn-preset[data-url]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (oaiUrl) oaiUrl.value = btn.dataset.url || "";
          if (oaiModel) oaiModel.value = btn.dataset.model || "";
          if (testResult) {
            testResult.textContent = "";
            testResult.className = "test-result-msg";
          }
        });
      });
      var STYLE_PROMPTS = {
        natural: "",
        email: "Format this voice dictation into a polished, professional email with clear structure and polite tone. Do not invent facts or recipients.",
        chat: "Format this voice dictation into a concise, direct chat message without stiff salutations or sign-offs.",
        developer: "Format this dictation for a software engineer, preserving variable names (camelCase, snake_case), flags, file paths, and terminal commands."
      };
      function highlightActiveStyle(prompt) {
        const normalized = (prompt || "").trim();
        let matched = null;
        if (!normalized) {
          matched = "natural";
        } else {
          for (const [k, text] of Object.entries(STYLE_PROMPTS)) {
            if (k !== "natural" && normalized === text.trim()) {
              matched = k;
              break;
            }
          }
        }
        document.querySelectorAll(".style-card").forEach((card) => {
          const key = card.dataset.style;
          const isActive = key === matched;
          card.classList.toggle("active-style", isActive);
          card.setAttribute("aria-pressed", String(isActive));
          const badge = card.querySelector(".badge-status");
          const cta = card.querySelector(".style-cta");
          if (badge) badge.textContent = isActive ? "Active" : key === "natural" ? "Default" : "Optional";
          if (cta) cta.textContent = isActive ? "Active" : "Apply style";
        });
      }
      async function selectStyle(styleKey) {
        const cur = (aiCustomPrompt?.value || "").trim();
        const nextKey = styleKey !== "natural" && cur === STYLE_PROMPTS[styleKey].trim() ? "natural" : styleKey;
        const promptText = STYLE_PROMPTS[nextKey] || "";
        if (aiCustomPrompt) aiCustomPrompt.value = promptText;
        highlightActiveStyle(promptText);
        await saveSettingsSilently();
        const cleanupType = document.querySelector('input[name="engine-type"]:checked')?.value || "None";
        if (cleanupType === "None" && nextKey !== "natural") {
          showToast("Style saved. Enable AI Cleanup to use it.", 3600);
        } else {
          showToast(nextKey === "natural" ? "Switched to Natural & Clean." : `Style saved: ${nextKey}.`);
        }
      }
      document.querySelectorAll(".style-card").forEach((card) => {
        card.addEventListener("click", () => selectStyle(card.dataset.style));
      });
      var dictTbody = document.getElementById("dictionary-tbody");
      var dictEmptyState = document.getElementById("dict-empty-state");
      var addDictBox = document.getElementById("add-dict-box");
      var newWordInput = document.getElementById("new-word-input");
      var newReplaceInput = document.getElementById("new-replace-input");
      var dictSearchInput = document.getElementById("dict-search-input");
      var filterBtns = Array.from(document.querySelectorAll(".filter-btn[data-filter]"));
      function renderDictionary() {
        if (!dictTbody) return;
        dictTbody.innerHTML = "";
        const query = (dictSearchInput?.value || "").trim().toLowerCase();
        const items = currentSettings.dictionary || [];
        const filtered = items.map((item, realIndex) => ({ item, realIndex })).filter(({ item }) => {
          if (dictFilter === "replacements" && !item.replacement) return false;
          if (!query) return true;
          return item.word.toLowerCase().includes(query) || item.replacement && item.replacement.toLowerCase().includes(query);
        });
        if (dictEmptyState) {
          if (items.length === 0) {
            dictEmptyState.textContent = "No dictionary entries yet. Add technical terms, names, or acronyms to bias Whisper decoding.";
            dictEmptyState.hidden = false;
          } else if (filtered.length === 0) {
            dictEmptyState.textContent = "No dictionary entries match your current filter.";
            dictEmptyState.hidden = false;
          } else {
            dictEmptyState.hidden = true;
          }
        }
        filtered.forEach(({ item, realIndex }) => {
          const tr = document.createElement("tr");
          if (editingDictIndex === realIndex) {
            const tdWord2 = document.createElement("td");
            const wInput = document.createElement("input");
            wInput.type = "text";
            wInput.value = item.word;
            wInput.setAttribute("aria-label", "Spoken term");
            tdWord2.appendChild(wInput);
            const tdRepl2 = document.createElement("td");
            const rInput = document.createElement("input");
            rInput.type = "text";
            rInput.value = item.replacement || "";
            rInput.placeholder = "Exact word (optional)";
            rInput.setAttribute("aria-label", "Replacement");
            tdRepl2.appendChild(rInput);
            const tdAct2 = document.createElement("td");
            tdAct2.className = "col-actions";
            const wrap2 = document.createElement("div");
            wrap2.className = "row-actions";
            const saveRow = document.createElement("button");
            saveRow.type = "button";
            saveRow.className = "btn-action-sm";
            saveRow.textContent = "Save";
            saveRow.addEventListener("click", async () => {
              const w = wInput.value.trim();
              const r = rInput.value.trim();
              if (!w) return;
              currentSettings.dictionary[realIndex] = { word: w, replacement: r || null };
              editingDictIndex = null;
              renderDictionary();
              await saveSettingsSilently();
              showToast("Dictionary entry updated.");
            });
            const cancelRow = document.createElement("button");
            cancelRow.type = "button";
            cancelRow.className = "btn-action-sm";
            cancelRow.textContent = "Cancel";
            cancelRow.addEventListener("click", () => {
              editingDictIndex = null;
              renderDictionary();
            });
            wrap2.append(saveRow, cancelRow);
            tdAct2.appendChild(wrap2);
            tr.append(tdWord2, tdRepl2, tdAct2);
            dictTbody.appendChild(tr);
            wInput.focus();
            return;
          }
          const tdWord = document.createElement("td");
          const strong = document.createElement("strong");
          strong.textContent = item.word;
          tdWord.appendChild(strong);
          const tdRepl = document.createElement("td");
          if (item.replacement) {
            tdRepl.textContent = item.replacement;
          } else {
            tdRepl.textContent = "Bias recognition verbatim";
            tdRepl.className = "td-muted";
          }
          const tdAct = document.createElement("td");
          tdAct.className = "col-actions";
          const wrap = document.createElement("div");
          wrap.className = "row-actions";
          const editBtn = document.createElement("button");
          editBtn.type = "button";
          editBtn.className = "btn-action-sm";
          editBtn.textContent = "Edit";
          editBtn.setAttribute("aria-label", `Edit ${item.word}`);
          editBtn.addEventListener("click", () => {
            editingDictIndex = realIndex;
            renderDictionary();
          });
          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "btn-action-sm btn-action-danger";
          delBtn.textContent = "Delete";
          delBtn.setAttribute("aria-label", `Delete ${item.word}`);
          delBtn.addEventListener("click", async () => {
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
        btn.addEventListener("click", () => {
          dictFilter = btn.dataset.filter || "all";
          filterBtns.forEach((b) => {
            const active = b === btn;
            b.classList.toggle("active", active);
            b.setAttribute("aria-selected", String(active));
          });
          renderDictionary();
        });
      });
      dictSearchInput?.addEventListener("input", renderDictionary);
      document.getElementById("btn-show-add-modal")?.addEventListener("click", () => {
        if (!addDictBox) return;
        addDictBox.hidden = false;
        newWordInput?.focus();
      });
      document.getElementById("btn-cancel-word")?.addEventListener("click", () => {
        if (addDictBox) addDictBox.hidden = true;
        if (newWordInput) newWordInput.value = "";
        if (newReplaceInput) newReplaceInput.value = "";
      });
      addDictBox?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const word = (newWordInput?.value || "").trim();
        const replacement = (newReplaceInput?.value || "").trim();
        if (!word) return;
        if (!currentSettings.dictionary) currentSettings.dictionary = [];
        currentSettings.dictionary.push({ word, replacement: replacement || null });
        addDictBox.hidden = true;
        if (newWordInput) newWordInput.value = "";
        if (newReplaceInput) newReplaceInput.value = "";
        renderDictionary();
        await saveSettingsSilently();
        showToast(`Added "${word}" to Dictionary.`);
      });
      async function loadHistoryFromBackend() {
        try {
          const entries = await invoke("get_history");
          if (Array.isArray(entries)) {
            dictHistory = entries;
            updateHistoryUI();
          }
        } catch (e) {
          console.error("get_history failed:", e);
        }
      }
      function sourceLabel(entry) {
        if (entry.source === "file") return "Audio file";
        if (entry.source === "dictation") return "Dictation";
        return "Saved";
      }
      function updateHistoryUI() {
        const container = document.getElementById("history-list");
        const statWords = document.getElementById("stat-words");
        const statEntries = document.getElementById("stat-entries");
        const statAvg = document.getElementById("stat-avg");
        const clearBtn = document.getElementById("btn-clear-history");
        if (!container) return;
        container.innerHTML = "";
        const totalWords = dictHistory.reduce((sum, entry) => {
          const n = Number.isFinite(entry.word_count) && entry.word_count > 0 ? entry.word_count : (entry.text || "").split(/\s+/).filter(Boolean).length;
          return sum + n;
        }, 0);
        const count = dictHistory.length;
        const avg = count ? Math.round(totalWords / count) : 0;
        if (statWords) statWords.textContent = totalWords.toLocaleString();
        if (statEntries) statEntries.textContent = count.toLocaleString();
        if (statAvg) statAvg.innerHTML = `${avg} <small>words</small>`;
        if (clearBtn) clearBtn.disabled = count === 0;
        if (count === 0) {
          const empty = document.createElement("div");
          empty.className = "empty-state-card";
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
          const card = document.createElement("article");
          card.className = "history-card";
          const meta = document.createElement("div");
          meta.className = "history-meta";
          const time = document.createElement("span");
          time.textContent = entry.timestamp || "Saved";
          const src = document.createElement("span");
          src.textContent = `${sourceLabel(entry)} \xB7 ${entry.word_count || 0} words`;
          meta.append(time, src);
          card.appendChild(meta);
          if (editingHistoryId === entry.id) {
            const area = document.createElement("textarea");
            area.className = "history-edit-area";
            area.value = entry.text;
            area.setAttribute("aria-label", "Edit transcript");
            const actions2 = document.createElement("div");
            actions2.className = "history-actions";
            const commit = async () => {
              const next = area.value.trim();
              if (!next) return;
              try {
                dictHistory = await invoke("update_history_item", { id: entry.id, newText: next });
              } catch (e) {
                showToast(`Could not update: ${errorText(e)}`, 3600);
              }
              editingHistoryId = null;
              updateHistoryUI();
            };
            const saveBtn2 = document.createElement("button");
            saveBtn2.type = "button";
            saveBtn2.className = "btn-action-sm";
            saveBtn2.textContent = "Save";
            saveBtn2.addEventListener("click", commit);
            const cancelBtn2 = document.createElement("button");
            cancelBtn2.type = "button";
            cancelBtn2.className = "btn-action-sm";
            cancelBtn2.textContent = "Cancel";
            cancelBtn2.addEventListener("click", () => {
              editingHistoryId = null;
              updateHistoryUI();
            });
            area.addEventListener("keydown", (e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault();
                commit();
              }
              if (e.key === "Escape") {
                editingHistoryId = null;
                updateHistoryUI();
              }
            });
            actions2.append(saveBtn2, cancelBtn2);
            card.append(area, actions2);
            container.appendChild(card);
            area.focus();
            return;
          }
          const p = document.createElement("p");
          p.className = "history-text";
          p.textContent = entry.text;
          card.appendChild(p);
          const actions = document.createElement("div");
          actions.className = "history-actions";
          const copyBtn = document.createElement("button");
          copyBtn.type = "button";
          copyBtn.className = "btn-action-sm";
          copyBtn.textContent = "Copy";
          copyBtn.addEventListener("click", async () => {
            try {
              await navigator.clipboard.writeText(entry.text);
              copyBtn.textContent = "Copied";
              setTimeout(() => {
                copyBtn.textContent = "Copy";
              }, 1600);
            } catch {
              showToast("Could not copy to clipboard.");
            }
          });
          const editBtn = document.createElement("button");
          editBtn.type = "button";
          editBtn.className = "btn-action-sm";
          editBtn.textContent = "Edit";
          editBtn.addEventListener("click", () => {
            editingHistoryId = entry.id;
            updateHistoryUI();
          });
          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "btn-action-sm btn-action-danger";
          delBtn.textContent = "Delete";
          delBtn.addEventListener("click", async () => {
            try {
              dictHistory = await invoke("delete_history_item", { id: entry.id });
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
      var btnClearHistory = document.getElementById("btn-clear-history");
      var btnClearConfirm = document.getElementById("btn-clear-confirm");
      var btnClearCancel = document.getElementById("btn-clear-cancel");
      function resetClearConfirm() {
        if (clearConfirmTimer) {
          clearTimeout(clearConfirmTimer);
          clearConfirmTimer = null;
        }
        if (btnClearHistory) btnClearHistory.hidden = false;
        if (btnClearConfirm) btnClearConfirm.hidden = true;
        if (btnClearCancel) btnClearCancel.hidden = true;
      }
      btnClearHistory?.addEventListener("click", () => {
        if (!dictHistory.length) return;
        btnClearHistory.hidden = true;
        if (btnClearConfirm) btnClearConfirm.hidden = false;
        if (btnClearCancel) btnClearCancel.hidden = false;
        clearConfirmTimer = setTimeout(resetClearConfirm, 6e3);
      });
      btnClearCancel?.addEventListener("click", resetClearConfirm);
      btnClearConfirm?.addEventListener("click", async () => {
        resetClearConfirm();
        try {
          await invoke("clear_history");
          dictHistory = [];
          updateHistoryUI();
          showToast("History cleared.");
        } catch (e) {
          showToast(`Could not clear history: ${errorText(e)}`, 3600);
        }
      });
      listen("transcript_final", ({ payload }) => {
        if (!payload) return;
        if (payload.entry) {
          dictHistory = dictHistory.filter((e) => e.id !== payload.entry.id);
          dictHistory.unshift(payload.entry);
          updateHistoryUI();
        } else if (payload.text) {
          loadHistoryFromBackend();
        }
      });
      var hotkeyInput = document.getElementById("hotkey-input");
      var audioSelect = document.getElementById("audio-device-select");
      var modelSelect = document.getElementById("model-select");
      var saveBtn = document.getElementById("save-btn");
      var cancelBtn = document.getElementById("cancel-btn");
      var saveStatus = document.getElementById("save-status");
      var toggleSound = document.getElementById("toggle-sound-effects");
      var toggleLive = document.getElementById("toggle-live-typing");
      var toggleRoute = document.getElementById("toggle-smart-routing");
      function currentSpeechEngine() {
        return document.querySelector('input[name="speech-engine"]:checked')?.value || "whisper";
      }
      function updateWhisperCardVisibility() {
        const engine = currentSpeechEngine();
        const card = document.getElementById("whisper-models-card");
        if (card) card.hidden = engine !== "whisper";
        syncEngineCopy(engine);
      }
      function setModelPath(path) {
        if (!modelSelect) return;
        let opt = Array.from(modelSelect.options).find((o) => o.value === path);
        if (!opt) {
          opt = document.createElement("option");
          opt.value = path;
          opt.textContent = path.split("/").pop() || path;
          modelSelect.appendChild(opt);
        }
        modelSelect.value = path;
      }
      async function renderWhisperModels() {
        const list = document.getElementById("whisper-models-list");
        if (!list) return;
        let catalog = [];
        try {
          catalog = await invoke("list_model_catalog");
        } catch {
          list.textContent = "Could not load the model catalog.";
          return;
        }
        const chosen = currentSettings.model_path || "";
        list.innerHTML = "";
        catalog.forEach((m) => {
          const row = document.createElement("div");
          row.className = "whisper-model-row";
          const isChosen = chosen ? chosen === m.path : m.id === "base.en";
          const info = document.createElement("div");
          info.className = "whisper-model-info";
          const strong = document.createElement("strong");
          strong.textContent = m.label;
          const span = document.createElement("span");
          span.textContent = `${m.note} \xB7 ~${m.approx_mb} MB`;
          info.append(strong, span);
          const ctl = document.createElement("div");
          ctl.className = "whisper-model-ctl";
          if (m.installed) {
            const lbl = document.createElement("label");
            lbl.className = "whisper-model-use";
            const r = document.createElement("input");
            r.type = "radio";
            r.name = "whisper-model";
            r.value = m.path;
            r.checked = isChosen;
            if (r.checked) setModelPath(m.path);
            r.addEventListener("change", async () => {
              setModelPath(m.path);
              await saveSettingsSilently();
              showToast(`Selected ${m.id}.`);
            });
            lbl.append(r, document.createTextNode(" Active"));
            ctl.appendChild(lbl);
          } else {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn-secondary btn-sm";
            btn.textContent = `Download (${m.approx_mb} MB)`;
            const prog = document.createElement("span");
            prog.className = "whisper-model-prog";
            prog.id = `wprog-${m.id}`;
            btn.addEventListener("click", () => downloadWhisperModel(m, btn, prog));
            ctl.append(btn, prog);
          }
          row.append(info, ctl);
          list.appendChild(row);
        });
      }
      async function downloadWhisperModel(m, btn, prog) {
        btn.disabled = true;
        prog.textContent = "Starting\u2026";
        try {
          await invoke("download_model", { id: m.id });
          setModelPath(m.path);
          await renderWhisperModels();
          await saveSettingsSilently();
          showToast(`Downloaded & verified ${m.id}.`);
        } catch (e) {
          prog.textContent = "Failed";
          btn.disabled = false;
          showToast(`Download failed: ${errorText(e)}`, 4500);
        }
      }
      listen("model_download_progress", ({ payload }) => {
        if (!payload?.id) return;
        const prog = document.getElementById(`wprog-${payload.id}`);
        if (prog) prog.textContent = payload.pct >= 0 ? `${payload.pct}%` : "\u2026";
      });
      document.querySelectorAll('input[name="speech-engine"]').forEach((r) => {
        r.addEventListener("change", async () => {
          updateWhisperCardVisibility();
          await saveSettingsSilently();
          showToast(`Engine switched to ${currentSpeechEngine() === "whisper" ? "Whisper" : "Apple on-device"}.`);
        });
      });
      function buildSettingsObject() {
        const selectedEngine = document.querySelector('input[name="engine-type"]:checked')?.value || "None";
        let cleanup;
        if (selectedEngine === "LocalOllama") {
          cleanup = {
            type: "LocalOllama",
            url: ollamaLocalUrl.value.trim() || "http://localhost:11434",
            model: ollamaLocalModel.value.trim() || "llama3.1:8b",
            prompt: aiCustomPrompt.value.trim() || null
          };
        } else if (selectedEngine === "OpenAiCompat") {
          cleanup = {
            type: "OpenAiCompat",
            url: oaiUrl.value.trim() || "https://api.openai.com",
            model: oaiModel.value.trim() || "gpt-4o-mini",
            keychain_account: "cleanup_openai_compat_key",
            prompt: aiCustomPrompt.value.trim() || null
          };
        } else {
          cleanup = { type: "None" };
        }
        const speechEngine = currentSpeechEngine();
        return {
          hotkey: hotkeyInput?.value.trim() || "CmdOrCtrl+Shift+D",
          engine: speechEngine,
          model_path: speechEngine === "whisper" ? modelSelect?.value || "" : "",
          audio_device: audioSelect?.value || "",
          cleanup,
          dictionary: currentSettings.dictionary || [],
          live_typing: toggleLive ? toggleLive.checked : false,
          smart_routing: toggleRoute ? toggleRoute.checked : true,
          smart_mode: currentSmartMode || "auto",
          sound_effects: toggleSound ? toggleSound.checked : true
        };
      }
      async function saveSettingsSilently() {
        try {
          const updated = buildSettingsObject();
          await invoke("set_settings", { newSettings: updated });
          currentSettings = updated;
          syncHotkeyBadges(updated.hotkey);
        } catch (e) {
          console.error("Silent save failed:", e);
          showToast(`Could not save: ${errorText(e)}`, 4e3);
        }
      }
      async function loadSettings() {
        try {
          currentSettings = await invoke("get_settings");
        } catch (e) {
          console.error("get_settings failed:", e);
          return;
        }
        if (hotkeyInput) hotkeyInput.value = currentSettings.hotkey ?? "CmdOrCtrl+Shift+D";
        syncHotkeyBadges(currentSettings.hotkey);
        if (audioSelect) {
          audioSelect.innerHTML = '<option value="">System Default Microphone</option>';
          try {
            const devices = await invoke("list_audio_devices");
            devices.forEach((name) => {
              const opt = document.createElement("option");
              opt.value = name;
              opt.textContent = name;
              if (name === currentSettings.audio_device) opt.selected = true;
              audioSelect.appendChild(opt);
            });
          } catch (e) {
            console.warn("list_audio_devices failed:", e);
          }
        }
        if (modelSelect) {
          modelSelect.innerHTML = '<option value="">Default</option>';
          try {
            const models = await invoke("list_models");
            models.forEach((m) => {
              const opt = document.createElement("option");
              opt.value = m.path;
              opt.textContent = m.name;
              if (m.path === currentSettings.model_path) opt.selected = true;
              modelSelect.appendChild(opt);
            });
          } catch (e) {
            console.warn("list_models failed:", e);
          }
        }
        const engine = currentSettings.engine === "apple" ? "apple" : "whisper";
        const sr = document.querySelector(`input[name="speech-engine"][value="${engine}"]`);
        if (sr) sr.checked = true;
        await renderWhisperModels();
        updateWhisperCardVisibility();
        const cleanup = currentSettings.cleanup ?? { type: "None" };
        const engineType = cleanup.type ?? "None";
        const radio = document.querySelector(`input[name="engine-type"][value="${engineType}"]`);
        if (radio) radio.checked = true;
        if (engineType === "LocalOllama") {
          ollamaLocalUrl.value = cleanup.url ?? "http://localhost:11434";
          ollamaLocalModel.value = cleanup.model ?? "llama3.1:8b";
        } else if (engineType === "OpenAiCompat") {
          oaiUrl.value = cleanup.url ?? "https://api.openai.com";
          oaiModel.value = cleanup.model ?? "gpt-4o-mini";
        }
        aiCustomPrompt.value = cleanup.prompt ?? "";
        highlightActiveStyle(cleanup.prompt);
        updateAiEngineVisibility(engineType);
        if (toggleLive) toggleLive.checked = currentSettings.live_typing === true;
        if (toggleRoute) toggleRoute.checked = currentSettings.smart_routing !== false;
        if (toggleSound) toggleSound.checked = currentSettings.sound_effects !== false;
        currentSmartMode = currentSettings.smart_mode || "auto";
        syncSmartModeChips();
        renderDictionary();
        updateHistoryUI();
      }
      toggleSound?.addEventListener("change", async () => {
        await saveSettingsSilently();
        showToast(toggleSound.checked ? "Sound cues on." : "Sound cues muted.");
      });
      saveBtn?.addEventListener("click", async () => {
        if (saveStatus) {
          saveStatus.textContent = "Saving\u2026";
          saveStatus.className = "save-status-msg";
        }
        try {
          const updated = buildSettingsObject();
          if (updated.cleanup.type === "OpenAiCompat" && oaiKey && oaiKey.value.trim()) {
            await invoke("set_keychain_secret", {
              account: updated.cleanup.keychain_account,
              secret: oaiKey.value.trim()
            });
            oaiKey.value = "";
            await refreshKeychainStatus();
          }
          await invoke("set_settings", { newSettings: updated });
          currentSettings = updated;
          syncHotkeyBadges(updated.hotkey);
          if (saveStatus) {
            saveStatus.textContent = "Saved.";
            saveStatus.className = "save-status-msg success";
            setTimeout(() => {
              if (saveStatus.textContent === "Saved.") saveStatus.textContent = "";
            }, 3e3);
          }
        } catch (e) {
          if (saveStatus) {
            saveStatus.textContent = `Save failed: ${errorText(e)}`;
            saveStatus.className = "save-status-msg error";
          }
        }
      });
      cancelBtn?.addEventListener("click", () => {
        loadSettings().catch(console.error);
        if (saveStatus) {
          saveStatus.textContent = "Changes discarded.";
          saveStatus.className = "save-status-msg";
          setTimeout(() => {
            saveStatus.textContent = "";
          }, 2400);
        }
      });
      var cleanupModelsBtn = document.getElementById("cleanup-models-btn");
      var cleanupModelsList = document.getElementById("cleanup-models-list");
      var cleanupModelsData = document.getElementById("cleanup-models");
      function activeModelInput() {
        const t = document.querySelector('input[name="engine-type"]:checked')?.value;
        if (t === "LocalOllama") return ollamaLocalModel;
        if (t === "OpenAiCompat") return oaiModel;
        return null;
      }
      cleanupModelsBtn?.addEventListener("click", async () => {
        const updated = buildSettingsObject();
        if (!updated.cleanup || updated.cleanup.type === "None") {
          cleanupModelsList.textContent = "Pick Local Ollama or Cloud AI first.";
          return;
        }
        cleanupModelsBtn.disabled = true;
        cleanupModelsList.textContent = "Querying endpoint\u2026";
        try {
          if (updated.cleanup.type === "OpenAiCompat" && oaiKey && oaiKey.value.trim()) {
            await invoke("set_keychain_secret", {
              account: updated.cleanup.keychain_account,
              secret: oaiKey.value.trim()
            });
            oaiKey.value = "";
            await refreshKeychainStatus();
          }
          const models = await invoke("list_cleanup_models", { settings: updated });
          cleanupModelsData.innerHTML = "";
          models.forEach((m) => {
            const o = document.createElement("option");
            o.value = m;
            cleanupModelsData.appendChild(o);
          });
          cleanupModelsList.innerHTML = "";
          if (!models.length) {
            cleanupModelsList.textContent = "No usable chat models reported by that endpoint.";
            return;
          }
          const intro = document.createElement("span");
          intro.textContent = `${models.length} model${models.length === 1 ? "" : "s"}:`;
          cleanupModelsList.appendChild(intro);
          models.forEach((m) => {
            const chip = document.createElement("button");
            chip.type = "button";
            chip.className = "btn-preset";
            chip.textContent = m;
            chip.addEventListener("click", async () => {
              const input = activeModelInput();
              if (!input) return;
              input.value = m;
              cleanupModelsList.querySelectorAll(".btn-preset").forEach((b) => b.classList.remove("active"));
              chip.classList.add("active");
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
      testBtn?.addEventListener("click", async () => {
        const settings = buildSettingsObject();
        if (settings.cleanup.type === "None") {
          testResult.textContent = "AI Cleanup is off.";
          testResult.className = "test-result-msg";
          return;
        }
        testBtn.disabled = true;
        testResult.textContent = `Testing ${settings.cleanup.model}\u2026`;
        testResult.className = "test-result-msg";
        try {
          if (settings.cleanup.type === "OpenAiCompat" && oaiKey && oaiKey.value.trim()) {
            await invoke("set_keychain_secret", {
              account: settings.cleanup.keychain_account,
              secret: oaiKey.value.trim()
            });
            oaiKey.value = "";
            await refreshKeychainStatus();
          }
          const result = await invoke("test_cleanup", { settings });
          const sample = (result.output || "").replace(/[\r\n]+/g, " ").trim();
          testResult.textContent = `${result.latency_ms} ms \xB7 "${sample}"`;
          testResult.className = "test-result-msg success";
        } catch (e) {
          testResult.textContent = `Failed: ${errorText(e, "Check endpoint URL and key.")}`;
          testResult.className = "test-result-msg error";
        } finally {
          testBtn.disabled = false;
        }
      });
      var accessBadge = document.getElementById("accessibility-badge");
      var grantAccessBtn = document.getElementById("btn-grant-accessibility");
      async function updateAccessibilityUI() {
        try {
          const ok = await invoke("check_accessibility");
          if (accessBadge) {
            accessBadge.className = ok ? "perm-badge perm-badge-success" : "perm-badge perm-badge-warning";
            accessBadge.innerHTML = `<span class="perm-dot" aria-hidden="true"></span><span>${ok ? "Granted" : "Action required"}</span>`;
          }
          const onboardBadge = document.getElementById("onboard-perm-badge");
          if (onboardBadge) {
            onboardBadge.className = ok ? "perm-badge perm-badge-success" : "perm-badge perm-badge-warning";
            onboardBadge.innerHTML = `<span class="perm-dot" aria-hidden="true"></span><span>${ok ? "Granted" : "Action required"}</span>`;
          }
        } catch (e) {
          console.warn("check_accessibility failed:", e);
        }
      }
      grantAccessBtn?.addEventListener("click", () => {
        invoke("request_accessibility").catch(console.error);
      });
      document.getElementById("btn-open-config-dir")?.addEventListener("click", () => {
        invoke("open_app_folder").catch(console.error);
      });
      document.getElementById("btn-copy-diagnostics")?.addEventListener("click", async () => {
        const status = document.getElementById("diagnostics-status");
        try {
          const report = await invoke("diagnostics_report");
          await navigator.clipboard.writeText(report);
          if (status) status.textContent = "Copied (no transcripts or keys).";
          showToast("Diagnostics copied to clipboard.");
        } catch (e) {
          if (status) status.textContent = `Failed: ${errorText(e)}`;
        }
      });
      window.addEventListener("focus", () => {
        updateAccessibilityUI();
        loadHistoryFromBackend();
      });
      var voiceInputBtn = document.getElementById("voice-input-btn");
      var voiceFreqBars = document.getElementById("voice-freq-bars");
      var voiceTimerEl = document.getElementById("voice-timer");
      var voiceHintMsg = document.getElementById("voice-hint-msg");
      var voiceStatusLabel = document.getElementById("voice-status-label");
      var voiceStatusDot = document.getElementById("voice-status-dot");
      var voiceZone = document.getElementById("voice-interactive-zone");
      var onboardMicBars = document.getElementById("onboard-mic-bars");
      var onboardTestMic = document.getElementById("onboard-test-mic-btn");
      var onboardTestHint = document.getElementById("onboard-test-hint");
      var onboardResult = document.getElementById("onboard-live-result");
      var BAR_COUNT = 14;
      var BAR_WEIGHTS = [0.32, 0.48, 0.64, 0.78, 0.9, 0.98, 1, 1, 0.98, 0.9, 0.78, 0.64, 0.48, 0.32];
      var barVals = new Float32Array(BAR_COUNT);
      var liveLevel = 0;
      var meterRaf = 0;
      var meterPhase = 0;
      var timerInterval = null;
      var elapsedSec = 0;
      function ensureBars(container, cls, count) {
        if (!container || container.children.length === count) return;
        container.innerHTML = "";
        for (let i = 0; i < count; i++) {
          const b = document.createElement("span");
          b.className = cls;
          container.appendChild(b);
        }
      }
      ensureBars(voiceFreqBars, "voice-freq-bar", BAR_COUNT);
      ensureBars(onboardMicBars, "meter-bar", BAR_COUNT);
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
          Array.from(c.children).forEach((b) => {
            b.style.transform = "scaleY(0.18)";
          });
        });
      }
      function formatTimer(sec) {
        const m = String(Math.floor(sec / 60)).padStart(2, "0");
        const s = String(sec % 60).padStart(2, "0");
        return `${m}:${s}`;
      }
      function updateVoiceUI(status, message = "") {
        if (status === "Listening") {
          isVoiceActive = true;
          voiceInputBtn?.classList.add("listening");
          voiceInputBtn?.setAttribute("aria-pressed", "true");
          onboardTestMic?.classList.add("listening");
          onboardTestMic?.setAttribute("aria-pressed", "true");
          voiceStatusDot?.classList.add("status-dot--live");
          if (voiceStatusLabel) voiceStatusLabel.textContent = "Listening";
          if (voiceHintMsg) voiceHintMsg.textContent = "Speak naturally. Click again to finish and insert.";
          if (onboardTestHint) onboardTestHint.textContent = "Listening\u2026 click again to transcribe.";
          startLiveMeter();
          if (!timerInterval) {
            elapsedSec = 0;
            if (voiceTimerEl) voiceTimerEl.textContent = "00:00";
            timerInterval = setInterval(() => {
              elapsedSec++;
              if (voiceTimerEl) voiceTimerEl.textContent = formatTimer(elapsedSec);
            }, 1e3);
          }
          return;
        }
        if (status === "Transcribing") {
          isVoiceActive = false;
          stopLiveMeter();
          if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
          }
          voiceInputBtn?.classList.remove("listening");
          voiceInputBtn?.setAttribute("aria-pressed", "false");
          onboardTestMic?.classList.remove("listening");
          onboardTestMic?.setAttribute("aria-pressed", "false");
          voiceStatusDot?.classList.remove("status-dot--live");
          if (voiceStatusLabel) voiceStatusLabel.textContent = "Transcribing\u2026";
          if (voiceHintMsg) voiceHintMsg.textContent = "Running local transcription\u2026";
          if (onboardTestHint) onboardTestHint.textContent = "Transcribing\u2026";
          return;
        }
        isVoiceActive = false;
        stopLiveMeter();
        if (timerInterval) {
          clearInterval(timerInterval);
          timerInterval = null;
        }
        elapsedSec = 0;
        if (voiceTimerEl) voiceTimerEl.textContent = "00:00";
        voiceInputBtn?.classList.remove("listening");
        voiceInputBtn?.setAttribute("aria-pressed", "false");
        onboardTestMic?.classList.remove("listening");
        onboardTestMic?.setAttribute("aria-pressed", "false");
        voiceStatusDot?.classList.remove("status-dot--live");
        if (status === "Error") {
          if (voiceStatusLabel) voiceStatusLabel.textContent = "Error";
          if (voiceHintMsg) voiceHintMsg.textContent = message || "Dictation failed. Check permissions in Settings.";
          if (onboardTestHint) onboardTestHint.textContent = message || "Dictation error.";
        } else {
          if (voiceStatusLabel) voiceStatusLabel.textContent = "Ready to record";
          if (voiceHintMsg) {
            voiceHintMsg.innerHTML = `Click the mic or press <kbd>${escapeHtml(formatHotkeyShort(currentSettings.hotkey))}</kbd> anywhere on your Mac.`;
          }
        }
      }
      async function toggleVoiceDictation() {
        if (!isVoiceActive) {
          try {
            await invoke("start_dictation");
          } catch (e) {
            updateVoiceUI("Error", errorText(e, "Could not start microphone."));
          }
        } else {
          try {
            await invoke("stop_dictation");
          } catch (e) {
            updateVoiceUI("Error", errorText(e, "Could not stop dictation."));
          }
        }
      }
      voiceInputBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleVoiceDictation();
      });
      voiceZone?.addEventListener("click", (e) => {
        if (e.target.closest("#voice-input-btn")) return;
        toggleVoiceDictation();
      });
      onboardTestMic?.addEventListener("click", toggleVoiceDictation);
      listen("state_change", ({ payload }) => {
        if (payload?.status) updateVoiceUI(payload.status, payload.message);
      });
      listen("audio_level", ({ payload }) => {
        const level = typeof payload?.level === "number" && Number.isFinite(payload.level) ? Math.max(0, Math.min(1, payload.level)) : 0;
        if (level > liveLevel) liveLevel = level;
      });
      listen("transcript_partial", ({ payload }) => {
        if (payload?.text && isVoiceActive) {
          if (voiceHintMsg) voiceHintMsg.textContent = payload.text;
          if (onboardResult) onboardResult.textContent = payload.text;
        }
      });
      listen("transcript_final", ({ payload }) => {
        if (payload?.text && onboardResult) {
          onboardResult.textContent = `Captured: "${payload.text}"`;
          if (onboardTestHint) onboardTestHint.textContent = "Dictation worked!";
        }
      });
      var audioDropzone = document.getElementById("audio-dropzone");
      var uploadIdle = document.getElementById("upload-icon-bg");
      var audioChipContainer = document.getElementById("audio-chip-container");
      var btnRemoveAudio = document.getElementById("btn-remove-audio");
      var waveformContainer = document.getElementById("waveform-container");
      var audioFilename = document.getElementById("audio-filename");
      var uploadStatusText = document.getElementById("upload-transcribe-status");
      var uploadProgress = document.getElementById("upload-progress");
      var uploadProgressBar = document.getElementById("upload-progress-bar");
      var uploadResultBox = document.getElementById("upload-result-box");
      var uploadResultText = document.getElementById("upload-result-text");
      var uploadResultMeta = document.getElementById("upload-result-meta");
      var btnCopyFileResult = document.getElementById("btn-copy-file-result");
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
        let rects = "";
        for (let i = 0; i < bars; i++) {
          h ^= h << 13;
          h ^= h >>> 17;
          h ^= h << 5;
          const t = (h >>> 0) % 1e3 / 1e3;
          const env = Math.sin(i / (bars - 1) * Math.PI);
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
        if (uploadProgressBar) uploadProgressBar.style.width = "0%";
        if (uploadResultBox) uploadResultBox.hidden = true;
        if (uploadStatusText) {
          uploadStatusText.textContent = "";
          uploadStatusText.className = "upload-status-text";
        }
      }
      async function runFileTranscription(path) {
        if (!path || isTranscribingFile) return;
        const name = path.split("/").pop() || path;
        isTranscribingFile = true;
        if (audioFilename) audioFilename.textContent = name;
        renderDeterministicWaveform(name);
        if (uploadIdle) uploadIdle.hidden = true;
        if (audioChipContainer) audioChipContainer.hidden = false;
        if (uploadResultBox) uploadResultBox.hidden = true;
        if (uploadProgress) uploadProgress.hidden = false;
        if (uploadProgressBar) uploadProgressBar.style.width = "2%";
        if (uploadStatusText) {
          uploadStatusText.textContent = "Decoding and transcribing locally\u2026";
          uploadStatusText.className = "upload-status-text uploading";
        }
        try {
          const res = await invoke("transcribe_file", { path });
          if (uploadProgressBar) uploadProgressBar.style.width = "100%";
          if (uploadStatusText) {
            uploadStatusText.textContent = "Done \xB7 saved to Recent transcriptions.";
            uploadStatusText.className = "upload-status-text success";
          }
          if (uploadResultBox) uploadResultBox.hidden = false;
          if (uploadResultText) uploadResultText.textContent = res.text || "";
          if (uploadResultMeta) {
            uploadResultMeta.textContent = `${res.audio_seconds.toFixed(1)}s audio \xB7 ${(res.elapsed_ms / 1e3).toFixed(2)}s`;
          }
          if (res.entry) {
            dictHistory = dictHistory.filter((e) => e.id !== res.entry.id);
            dictHistory.unshift(res.entry);
            updateHistoryUI();
          }
        } catch (e) {
          if (uploadProgress) uploadProgress.hidden = true;
          if (uploadStatusText) {
            uploadStatusText.textContent = errorText(e, "Could not transcribe that file.");
            uploadStatusText.className = "upload-status-text error";
          }
        } finally {
          isTranscribingFile = false;
        }
      }
      listen("file_transcribe_progress", ({ payload }) => {
        const pct = typeof payload?.pct === "number" ? Math.max(0, Math.min(100, payload.pct)) : 0;
        if (uploadProgressBar) uploadProgressBar.style.width = `${pct}%`;
        if (uploadStatusText && isTranscribingFile) {
          uploadStatusText.textContent = pct > 0 && pct < 100 ? `Transcribing locally\u2026 ${pct}%` : "Decoding and transcribing locally\u2026";
        }
      });
      async function openFilePicker() {
        if (isTranscribingFile) return;
        try {
          const chosen = await invoke("pick_audio_file");
          if (chosen) await runFileTranscription(chosen);
        } catch (e) {
          if (uploadStatusText) {
            uploadStatusText.textContent = errorText(e, "Could not open file picker.");
            uploadStatusText.className = "upload-status-text error";
          }
        }
      }
      audioDropzone?.addEventListener("click", (e) => {
        if (e.target.closest("#btn-remove-audio")) return;
        openFilePicker();
      });
      audioDropzone?.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openFilePicker();
        }
      });
      btnRemoveAudio?.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!isTranscribingFile) resetFileCard();
      });
      btnCopyFileResult?.addEventListener("click", async () => {
        const text = uploadResultText?.textContent || "";
        if (!text) return;
        try {
          await navigator.clipboard.writeText(text);
          btnCopyFileResult.textContent = "Copied";
          setTimeout(() => {
            btnCopyFileResult.textContent = "Copy";
          }, 1600);
        } catch {
          showToast("Could not copy to clipboard.");
        }
      });
      try {
        getCurrentWebview().onDragDropEvent((event) => {
          const p = event.payload;
          if (!p) return;
          if (p.type === "enter" || p.type === "over") {
            audioDropzone?.classList.add("dragover");
          } else if (p.type === "leave") {
            audioDropzone?.classList.remove("dragover");
          } else if (p.type === "drop") {
            audioDropzone?.classList.remove("dragover");
            const paths = Array.isArray(p.paths) ? p.paths : [];
            const audio = paths.find((fp) => /\.(wav|mp3|m4a|aac|flac|ogg|oga|aif|aiff|caf|mp4|mov)$/i.test(fp));
            if (audio) {
              switchTab("home");
              runFileTranscription(audio);
            } else if (paths.length) {
              showToast("Drop a WAV, MP3, M4A, AAC, FLAC, OGG, AIFF, or CAF file.", 3600);
            }
          }
        }).catch((e) => console.warn("drag-drop unavailable:", e));
      } catch {
      }
      var heroAppName = document.getElementById("hero-app-name");
      var heroAppMode = document.getElementById("hero-app-mode");
      var smartModeChips = Array.from(document.querySelectorAll(".mode-chip[data-mode]"));
      var MODE_LABELS = {
        code: "Code Mode",
        chat: "Casual Chat",
        email: "Email",
        pro: "Pro Prose"
      };
      function syncSmartModeChips() {
        smartModeChips.forEach((chip) => {
          const active = chip.dataset.mode === currentSmartMode;
          chip.classList.toggle("active", active);
          chip.setAttribute("aria-pressed", String(active));
        });
        if (currentDetectedApp) updateSmartModeDisplay(currentDetectedApp);
      }
      function updateSmartModeDisplay(app) {
        if (!app) return;
        currentDetectedApp = app;
        if (heroAppName) heroAppName.textContent = app.name || "Active App";
        if (heroAppMode) {
          heroAppMode.textContent = currentSmartMode === "auto" ? app.mode_label || "Auto-Detect" : MODE_LABELS[currentSmartMode] || "Custom";
        }
      }
      smartModeChips.forEach((chip) => {
        chip.addEventListener("click", async () => {
          currentSmartMode = chip.dataset.mode || "auto";
          syncSmartModeChips();
          try {
            await invoke("set_smart_mode", { mode: currentSmartMode });
            showToast(currentSmartMode === "auto" ? "Cleanup mode: Auto-Detect." : `Cleanup mode: ${MODE_LABELS[currentSmartMode]}.`);
          } catch (e) {
            showToast(`Could not update mode: ${errorText(e)}`, 3600);
          }
        });
      });
      listen("active_app_detected", ({ payload }) => updateSmartModeDisplay(payload));
      var onboardingDialog = document.getElementById("onboarding-modal");
      function setOnboardStep(step) {
        document.querySelectorAll(".step-dot").forEach((dot) => {
          dot.classList.toggle("active", Number(dot.dataset.step) === step);
        });
        document.querySelectorAll(".onboarding-step").forEach((s, idx) => {
          const isCurrent = idx + 1 === step;
          s.hidden = !isCurrent;
        });
        if (step === 2) updateAccessibilityUI();
      }
      function openOnboarding() {
        if (!onboardingDialog) return;
        setOnboardStep(1);
        if (typeof onboardingDialog.showModal === "function") onboardingDialog.showModal();
        else onboardingDialog.setAttribute("open", "");
      }
      function closeOnboarding() {
        if (!onboardingDialog) return;
        if (typeof onboardingDialog.close === "function") onboardingDialog.close();
        else onboardingDialog.removeAttribute("open");
        localStorage.setItem("utter_onboarded", "true");
      }
      document.getElementById("btn-open-tour")?.addEventListener("click", openOnboarding);
      document.getElementById("btn-close-onboarding")?.addEventListener("click", closeOnboarding);
      document.getElementById("btn-onboard-next-1")?.addEventListener("click", () => setOnboardStep(2));
      document.getElementById("btn-onboard-back-2")?.addEventListener("click", () => setOnboardStep(1));
      document.getElementById("btn-onboard-next-2")?.addEventListener("click", () => setOnboardStep(3));
      document.getElementById("btn-onboard-back-3")?.addEventListener("click", () => setOnboardStep(2));
      document.getElementById("btn-onboard-next-3")?.addEventListener("click", () => setOnboardStep(4));
      document.getElementById("btn-onboard-back-4")?.addEventListener("click", () => setOnboardStep(3));
      document.getElementById("btn-onboard-open-models")?.addEventListener("click", () => {
        closeOnboarding();
        switchTab("settings");
      });
      document.getElementById("btn-onboard-finish")?.addEventListener("click", closeOnboarding);
      document.getElementById("btn-onboard-grant-access")?.addEventListener("click", () => {
        invoke("request_accessibility").catch(console.error);
      });
      onboardingDialog?.addEventListener("click", (e) => {
        if (e.target === onboardingDialog) closeOnboarding();
      });
      async function showStartupWarning() {
        try {
          const message = await invoke("get_startup_warning");
          const banner = document.getElementById("startup-banner");
          const text = document.getElementById("startup-banner-text");
          if (message && banner && text) {
            text.textContent = message;
            banner.hidden = false;
          }
        } catch (e) {
          console.warn("get_startup_warning failed:", e);
        }
      }
      loadSettings().catch(console.error);
      loadHistoryFromBackend().catch(console.error);
      updateAccessibilityUI();
      showStartupWarning();
      invoke("get_active_app").then(updateSmartModeDisplay).catch(() => {
      });
    }
  });
  require_settings();
})();
