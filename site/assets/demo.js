/**
 * demo.js — Interactive demos driven by real measured Utter results.
 * Nothing here fabricates a benchmark or output.
 */

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Shared acoustic signal read by ui.js's Canvas 2D field so the background
// wavefield swells when the Bubble demo is actively "Listening".
window.__utterSignal = { demoEnergy: 0, micEnergy: 0, active: false };

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

/* ─────────────── 1. Hero Playable Bubble Stage ─────────────── */

const RAW = 'remind me to uh send the quarterly report to priya before friday';
const TARGETS = {
  notes: {
    name: 'Notes',
    mode: 'PRO PROSE',
    placeholder: 'Start a note…',
    icon: '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16v16H4z"></path><path d="M8 9h8M8 13h5"></path></svg>',
    final: 'Remind me to send the quarterly report to Priya before Friday.',
  },
  slack: {
    name: 'Slack',
    mode: 'CASUAL CHAT',
    placeholder: 'Message #team…',
    icon: '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.9-.9L3 21l1.9-4.1A8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5Z"></path></svg>',
    final: "Hey — I'll send the quarterly report to Priya before Friday.",
  },
  code: {
    name: 'VS Code',
    mode: 'CODE MODE',
    placeholder: '// add a note…',
    icon: '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2"><path d="m8 6-6 6 6 6M16 6l6 6-6 6"></path></svg>',
    final: '// TODO: send the quarterly report to Priya before Friday',
  },
};

function initStage() {
  const stage = document.getElementById('stage');
  if (!stage) return;

  const doc = document.getElementById('sheet-doc');
  const appEl = document.getElementById('sheet-app');
  const modeEl = document.getElementById('sheet-mode');
  const label = document.getElementById('status-label');
  const text = document.getElementById('transcript-text');
  const chipName = document.getElementById('target-app-name');
  const chipIcon = document.getElementById('target-app-icon');
  const trigger = document.getElementById('stage-trigger');
  const waveBars = Array.from(document.querySelectorAll('#hero-wave .b-bar'));
  const appBtns = Array.from(stage.querySelectorAll('[data-target]'));
  if (!doc || !label || !text || !trigger) return;

  let key = 'notes';
  let running = false;
  let token = 0;
  let waveRaf = 0;
  let phase = 0;

  const startWave = () => {
    if (waveRaf || reduce.matches) return;
    const tick = () => {
      phase += 0.22;
      const mid = (waveBars.length - 1) / 2;
      const envelope = 0.5 + 0.45 * Math.abs(Math.sin(phase * 0.47));
      window.__utterSignal.demoEnergy = envelope;
      waveBars.forEach((b, i) => {
        const w = 1 - (Math.abs(i - mid) / (mid + 1)) * 0.65;
        const v = Math.min(1, Math.max(0.18, (0.28 + 0.72 * Math.abs(Math.sin(phase - i * 0.65))) * envelope * w));
        b.style.transform = `scaleY(${v.toFixed(3)})`;
      });
      waveRaf = requestAnimationFrame(tick);
    };
    waveRaf = requestAnimationFrame(tick);
  };

  const stopWave = () => {
    if (waveRaf) { cancelAnimationFrame(waveRaf); waveRaf = 0; }
    window.__utterSignal.demoEnergy = 0;
    waveBars.forEach((b) => { b.style.transform = 'scaleY(0.2)'; });
  };

  const setIdleDoc = () => {
    const t = TARGETS[key];
    doc.innerHTML = `<span class="ph">${t.placeholder}</span><span class="sheet-caret" aria-hidden="true"></span>`;
  };

  const applyTarget = (next) => {
    key = next;
    const t = TARGETS[key];
    if (appEl) appEl.textContent = t.name;
    if (modeEl) modeEl.textContent = t.mode;
    if (chipName) chipName.textContent = t.name;
    if (chipIcon) chipIcon.innerHTML = t.icon;
    appBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.target === key)));
    if (!running) setIdleDoc();
  };

  const setState = (s) => {
    stage.classList.remove('is-listening', 'is-transcribing');
    stage.classList.toggle('is-live', s !== 'idle');
    window.__utterSignal.active = s === 'listening';
    if (s === 'listening' || s === 'transcribing') stage.classList.add(`is-${s}`);
    if (s === 'listening') startWave(); else stopWave();
  };

  async function run() {
    if (running) return;
    running = true;
    const mine = ++token;
    trigger.disabled = true;

    try {
      const t = TARGETS[key];
      setIdleDoc();
      setState('listening');
      label.textContent = 'Listening';
      text.textContent = '';

      await sleep(reduce.matches ? 0 : 280);
      const words = RAW.split(' ');
      for (let i = 0; i < words.length; i++) {
        if (mine !== token) return;
        text.textContent = words.slice(0, i + 1).join(' ');
        await sleep(reduce.matches ? 0 : 78);
      }
      await sleep(reduce.matches ? 0 : 340);

      setState('transcribing');
      label.textContent = 'Transcribing';
      await sleep(reduce.matches ? 0 : 520);
      if (mine !== token) return;

      label.textContent = 'Inserted';
      text.textContent = t.final;
      for (let i = 0; i <= t.final.length; i++) {
        if (mine !== token) return;
        doc.innerHTML = `${escapeHtml(t.final.slice(0, i))}<span class="sheet-caret" aria-hidden="true"></span>`;
        await sleep(reduce.matches ? 0 : 14);
      }

      await sleep(reduce.matches ? 0 : 1200);
      if (mine !== token) return;
      setState('idle');
      label.textContent = 'Ready';
    } finally {
      if (mine === token) {
        running = false;
        trigger.disabled = false;
      }
    }
  }

  trigger.addEventListener('click', run);
  appBtns.forEach((b) => b.addEventListener('click', () => applyTarget(b.dataset.target)));
  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.shiftKey && (e.key === 'd' || e.key === 'D')) {
      e.preventDefault();
      run();
    }
  });

  applyTarget('notes');
  setState('idle');
  label.textContent = 'Ready';
}

/* ─────────────── 2. Opt-in Live Mic Wavefield React ─────────────── */

function initMicReact() {
  const btn = document.getElementById('mic-react-btn');
  const lbl = document.getElementById('mic-react-label');
  if (!btn || !lbl || !navigator.mediaDevices?.getUserMedia || reduce.matches) return;
  btn.hidden = false;

  let stream = null;
  let ctx = null;
  let raf = 0;

  const stop = () => {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
    if (ctx) { ctx.close().catch(() => {}); ctx = null; }
    window.__utterSignal.micEnergy = 0;
    btn.setAttribute('aria-pressed', 'false');
    lbl.textContent = 'React to your mic';
  };

  btn.addEventListener('click', async () => {
    if (stream) { stop(); return; }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      btn.setAttribute('aria-pressed', 'true');
      lbl.textContent = 'Stop mic visual';

      const loop = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / data.length);
        window.__utterSignal.micEnergy = Math.min(1, rms * 5.2);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    } catch {
      stop();
      lbl.textContent = 'Mic unavailable';
    }
  });
}

/* ─────────────── 3. Noise Gate Bench (real 0/14 suite verdicts) ─────────────── */

const NOISE_CLIPS = {
  silence:  { pass: false, detail: 'Digital silence never reaches Whisper — prevented raw model from hallucinating "you".' },
  roomtone: { pass: false, detail: 'Quiet room hiss stays below the adaptive floor — prevented "(machine whirring)".' },
  fan:      { pass: false, detail: 'Loud desk fan is stationary (<6 dB spread between p10 and p90) — blocked regardless of volume.' },
  keyboard: { pass: false, detail: 'Short 7 ms key clicks cannot form a 100 ms sustained run — prevented "(clapping)".' },
  hum:      { pass: false, detail: '60 Hz mains hum is steady-state energy, not modulated syllables — blocked before inference.' },
  voice:    { pass: true,  detail: 'Passed speech gate, padded past Whisper’s 1 s minimum, and scored above the confidence bar → "Yes."' },
};

function initNoiseBench() {
  const root = document.getElementById('noise-bench');
  if (!root) return;
  const btns = Array.from(root.querySelectorAll('[data-clip]'));
  const verdict = document.getElementById('noise-verdict');
  const detail = document.getElementById('noise-detail');
  if (!verdict || !detail) return;

  const pick = (id) => {
    const info = NOISE_CLIPS[id] || NOISE_CLIPS.silence;
    btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.clip === id)));
    verdict.textContent = info.pass ? 'TRANSCRIBED' : 'BLOCKED';
    verdict.classList.toggle('is-pass', info.pass);
    detail.textContent = info.detail;
  };
  btns.forEach((b) => b.addEventListener('click', () => pick(b.dataset.clip)));
}

/* ─────────────── 4. Dictionary Bias Demo (real Whisper output) ─────────────── */

function initDictionary() {
  const sw = document.getElementById('dict-switch');
  const out = document.getElementById('dict-out');
  const state = document.getElementById('dict-state');
  if (!sw || !out) return;

  let on = true;
  const paint = () => {
    sw.classList.toggle('on', on);
    sw.setAttribute('aria-checked', String(on));
    if (state) state.textContent = on ? 'ON' : 'OFF';
    if (on) {
      let html = escapeHtml('Refactor the useState hook and call kubectl apply on the snake_case config.');
      ['useState', 'kubectl', 'snake_case'].forEach((w) => {
        html = html.replace(w, `<mark>${w}</mark>`);
      });
      out.innerHTML = html;
    } else {
      out.textContent = 'Refactor the U-State hook and call Qubectl apply on the Snake Case config.';
    }
  };
  sw.addEventListener('click', () => { on = !on; paint(); });
  paint();
}

/* ─────────────── 5. Model Ladder Metric Switch ─────────────── */

const BENCH_DATA = {
  latency: {
    base:  { label: '315–554 ms', pct: 8 },
    small: { label: '~912 ms', pct: 14 },
    large: { label: '~6,987 ms', pct: 100 },
  },
  wer: {
    base:  { label: '0.172 WER', pct: 100 },
    small: { label: '0.153 WER', pct: 89 },
    large: { label: '0.152 WER', pct: 88 },
  },
};

function initBench() {
  const btns = Array.from(document.querySelectorAll('.metric-toggle [data-metric]'));
  const rows = Array.from(document.querySelectorAll('#bench-bars .bench-row'));
  if (!btns.length || !rows.length) return;

  const paint = (metric) => {
    btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.metric === metric)));
    const table = BENCH_DATA[metric] || BENCH_DATA.latency;
    rows.forEach((row) => {
      const m = table[row.dataset.model];
      if (!m) return;
      const val = row.querySelector('[data-val]');
      const fill = row.querySelector('.bar-fill');
      if (val) val.textContent = m.label;
      if (fill) fill.style.width = `${m.pct}%`;
    });
  };
  btns.forEach((b) => b.addEventListener('click', () => paint(b.dataset.metric)));
}

/* ─────────────── 6. Cleanup Playground (real llama3.1:8b outputs) ─────────────── */

const CLEAN = [
  {
    id: 'correct',
    rawHtml: '“<del>book an appointment for nine a.m. oh no sorry</del> book an appointment for ten p.m.”',
    rawPlain: '“book an appointment for nine a.m. oh no sorry book an appointment for ten p.m.”',
    out: 'Book an appointment for 10 p.m.',
  },
  {
    id: 'filler',
    rawHtml: '“<del>um</del> hello <del>uh</del> this is a test <del>you know like a quick one okay</del>”',
    rawPlain: '“um hello uh this is a test you know like a quick one okay”',
    out: 'Hello, this is a test.',
  },
  {
    id: 'grammar',
    rawHtml: '“<del>me and him was</del> going to the store yesterday and <del>buyed some stuffs</del>”',
    rawPlain: '“me and him was going to the store yesterday and buyed some stuffs”',
    out: 'My friend and I went to the store yesterday and bought some things.',
  },
];

function initCleanup() {
  const root = document.getElementById('clean');
  if (!root) return;
  const chips = Array.from(root.querySelectorAll('[data-clean]'));
  const rawEl = document.getElementById('clean-raw');
  const outEl = document.getElementById('clean-out');
  const runBtn = document.getElementById('clean-run');
  if (!rawEl || !outEl || !runBtn) return;

  let current = CLEAN[0];
  let token = 0;

  const select = (id) => {
    current = CLEAN.find((c) => c.id === id) || CLEAN[0];
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.clean === current.id)));
    rawEl.textContent = current.rawPlain;
    outEl.textContent = '';
    runBtn.disabled = false;
    runBtn.textContent = 'Run cleanup';
  };

  const run = async () => {
    const mine = ++token;
    runBtn.disabled = true;
    runBtn.textContent = 'Refining…';
    rawEl.innerHTML = current.rawHtml;
    outEl.textContent = '';
    await sleep(reduce.matches ? 0 : 340);
    const full = `“${current.out}”`;
    for (let i = 0; i <= full.length; i++) {
      if (mine !== token) return;
      outEl.textContent = full.slice(0, i);
      await sleep(reduce.matches ? 0 : 15);
    }
    runBtn.textContent = 'Run again';
    runBtn.disabled = false;
  };

  chips.forEach((c) => c.addEventListener('click', () => select(c.dataset.clean)));
  runBtn.addEventListener('click', run);
  select(CLEAN[0].id);
}

/* ─────────────── 7. Studio Replica Tabs & Switches ─────────────── */

function initStudio() {
  const nav = document.getElementById('studio-nav');
  if (!nav) return;
  const btns = Array.from(nav.querySelectorAll('button'));
  const panes = Array.from(document.querySelectorAll('[data-pane]'));
  btns.forEach((b) => {
    b.addEventListener('click', () => {
      btns.forEach((x) => x.setAttribute('aria-selected', String(x === b)));
      panes.forEach((p) => { p.hidden = p.dataset.pane !== b.dataset.tab; });
    });
  });
  document.querySelectorAll('.studio .sw').forEach((sw) => {
    sw.addEventListener('click', () => {
      const on = sw.classList.toggle('on');
      sw.setAttribute('aria-checked', String(on));
    });
  });
}

function boot() {
  [initStage, initMicReact, initNoiseBench, initDictionary, initBench, initCleanup, initStudio].forEach((fn) => {
    try { fn(); } catch (e) { console.warn(fn.name, e); }
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
