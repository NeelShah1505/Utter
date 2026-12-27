/**
 * ui.js — Download wiring (honest platform matrix) + Acoustic 3D field + Scroll choreography.
 *
 * Reuses detect.js and releases.js untouched (covered by the CI node tests).
 * Zero third-party libraries. Every visual effect degrades cleanly under
 * prefers-reduced-motion or touch input, and never blocks download wiring.
 */

import { detectPlatform, ASSETS } from './detect.js';
import { fetchLatestRelease, getAssetUrl, getDirectDownloadUrl, RELEASES_PAGE_URL } from './releases.js';

const ASSET_LABELS = Object.freeze({
  [ASSETS.MACOS_ARM64]:   'macOS · Apple Silicon',
  [ASSETS.MACOS_X64]:     'macOS · Intel',
  [ASSETS.WINDOWS_X64]:   'Windows',
  [ASSETS.WINDOWS_ARM64]: 'Windows · ARM',
});

const SHIPPED = new Set([ASSETS.MACOS_ARM64]);
const PLATFORM_ROWS = [
  { asset: ASSETS.MACOS_ARM64, name: 'macOS · Apple Silicon' },
  { asset: ASSETS.MACOS_X64,   name: 'macOS · Intel' },
  { asset: ASSETS.WINDOWS_X64, name: 'Windows' },
  { asset: null,               name: 'Linux' },
];

function formatSize(bytes) {
  if (!bytes || bytes <= 0) return null;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function sizeOf(release, filename) {
  if (!release || !Array.isArray(release.assets)) return null;
  const found = release.assets.find((a) => a.name === filename);
  return formatSize(found && found.size);
}

function setButton(btn, meta, filename, url, size, version) {
  if (!btn) return;
  btn.href = url;
  btn.setAttribute('download', filename);
  const label = btn.querySelector('.btn__label');
  const text = `Download for ${ASSET_LABELS[filename] || filename}`;
  if (label) label.textContent = text; else btn.textContent = text;
  if (meta) {
    const parts = [];
    if (version) parts.push(version);
    if (size) parts.push(size);
    parts.push('macOS 13+', 'Free · MIT · no account');
    meta.textContent = parts.join(' · ');
  }
}

function setButtonFallback(btn, meta) {
  if (!btn) return;
  btn.href = getDirectDownloadUrl(ASSETS.MACOS_ARM64);
  btn.setAttribute('download', ASSETS.MACOS_ARM64);
  const label = btn.querySelector('.btn__label');
  const text = 'Download for macOS · Apple Silicon';
  if (label) label.textContent = text; else btn.textContent = text;
  if (meta) meta.textContent = 'Apple Silicon only · macOS 13+ · Free · MIT';
}

function renderPlatforms(list, release, detected) {
  if (!list) return;
  list.innerHTML = '';
  for (const row of PLATFORM_ROWS) {
    const li = document.createElement('li');
    const name = document.createElement('span');
    name.className = 'plat__name';
    const state = document.createElement('span');
    state.className = 'plat__state';

    if (row.asset && SHIPPED.has(row.asset)) {
      const url = (release ? getAssetUrl(release, row.asset) : null) || getDirectDownloadUrl(row.asset);
      const a = document.createElement('a');
      a.href = url;
      a.setAttribute('download', row.asset);
      a.textContent = row.name;
      name.appendChild(a);
      const size = sizeOf(release, row.asset);
      if (size) {
        const s = document.createElement('span');
        s.className = 'asset-size';
        s.textContent = ` ${size}`;
        name.appendChild(s);
      }
      state.textContent = 'Available';
      state.classList.add('plat__state--yes');
      if (row.asset === detected) {
        li.setAttribute('aria-current', 'true');
        const badge = document.createElement('span');
        badge.className = 'badge-recommended';
        badge.textContent = 'your Mac';
        name.appendChild(badge);
      }
    } else {
      name.textContent = row.name;
      state.textContent = 'Not built yet';
    }
    li.append(name, state);
    list.appendChild(li);
  }
}

async function initDownload() {
  const buttons = [
    { btn: document.getElementById('download-btn'),   meta: document.getElementById('download-meta') },
    { btn: document.getElementById('download-btn-2'), meta: document.getElementById('download-meta-2') },
  ];
  const list = document.getElementById('other-platforms-list');
  const [detected, result] = await Promise.all([
    detectPlatform(),
    fetchLatestRelease().then((d) => ({ ok: true, data: d })).catch(() => ({ ok: false, data: null })),
  ]);
  const release = result.ok ? result.data : null;
  const shippable = detected && SHIPPED.has(detected) ? detected : null;
  for (const { btn, meta } of buttons) {
    if (shippable) {
      const url = (release ? getAssetUrl(release, shippable) : null) || getDirectDownloadUrl(shippable);
      setButton(btn, meta, shippable, url, sizeOf(release, shippable), release ? release.version : '');
    } else {
      setButtonFallback(btn, meta);
    }
  }
  renderPlatforms(list, release, detected);

  const gk = document.querySelector('.get__gatekeeper');
  if (gk && !gk.dataset.linked) {
    gk.dataset.linked = '1';
    const a = document.createElement('a');
    a.href = RELEASES_PAGE_URL;
    a.rel = 'noopener';
    a.textContent = 'All releases';
    gk.append(' · ', a);
  }
}

/* ───────────────────────── Motion & Acoustic Field ───────────────────────── */

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const wantsMotion = () => !reduced.matches;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function initHeaderAndProgress() {
  const header = document.getElementById('site-header');
  const supportsScrollTL = CSS.supports('(animation-timeline: scroll()) and (animation-range: 0% 100%)');

  const update = () => {
    if (header) header.classList.toggle('is-stuck', window.scrollY > 18);
    if (!supportsScrollTL) {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      document.documentElement.style.setProperty('--scroll-p', (window.scrollY / max).toFixed(4));
    }
  };
  update();
  window.addEventListener('scroll', update, { passive: true });
}

function initActiveNav() {
  const links = Array.from(document.querySelectorAll('.site-nav a[href^="#"]'));
  if (!links.length || !('IntersectionObserver' in window)) return;
  const map = new Map();
  links.forEach((a) => {
    const id = a.getAttribute('href').slice(1);
    const sec = document.getElementById(id);
    if (sec) map.set(sec, a);
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((l) => l.classList.remove('is-active'));
      const a = map.get(e.target);
      if (a) a.classList.add('is-active');
    });
  }, { rootMargin: '-35% 0px -55% 0px' });
  map.forEach((_, sec) => io.observe(sec));
}

function initMagnetic() {
  if (!finePointer.matches || !wantsMotion()) return;
  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
      const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      el.style.transform = `translate3d(${dx * 8}px, ${dy * 5}px, 0)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
}

function initTilt() {
  if (!finePointer.matches || !wantsMotion()) return;
  document.querySelectorAll('[data-tilt]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      const ry = (px - 0.5) * 6;
      const rx = (0.5 - py) * 6;
      card.style.transform = `perspective(950px) rotateX(${rx}deg) rotateY(${ry}deg)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });
}

/**
 * Scroll-pinned 3D depth journey. Four cards fly along the Z-axis from deep
 * space through focus and past the camera as you scroll.
 */
function initRail() {
  const rail = document.getElementById('rail');
  const depth = document.getElementById('rail-depth');
  if (!rail || !depth) return;
  const steps = Array.from(depth.querySelectorAll('.step'));
  if (!steps.length || !wantsMotion() || window.innerWidth < 780 || window.innerHeight < 580) return;

  rail.classList.add('is-3d');
  const n = steps.length;
  let raf = 0;

  const draw = () => {
    raf = 0;
    const rect = rail.getBoundingClientRect();
    const total = rail.offsetHeight - window.innerHeight;
    if (total <= 0) return;
    const p = clamp(-rect.top / total, 0, 1);

    steps.forEach((step, i) => {
      const u = p * (n - 0.2) - i;
      const z = -680 + u * 880;
      const fadeIn = clamp((u + 0.56) / 0.36, 0, 1);
      const fadeOut = 1 - clamp((u - 0.22) / 0.32, 0, 1);
      const opacity = clamp(fadeIn * fadeOut, 0, 1);
      step.style.transform = `translate3d(0, ${u * -24}px, ${z}px) rotateX(${u * -6}deg)`;
      step.style.opacity = opacity.toFixed(3);
      step.style.zIndex = String(Math.round(1000 - Math.abs(u) * 100));
      step.style.pointerEvents = opacity > 0.6 ? 'auto' : 'none';
    });
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(draw); };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  draw();
}

/**
 * Interactive 3D Acoustic Particle & Harmonic Ribbon Field (pure Canvas 2D).
 * Morphs subtly with scroll, ripples with pointer movement, and surges in
 * recording red (#FF3B30) when the playable Bubble demo or opt-in mic runs.
 */
function initAcousticField() {
  const canvas = document.getElementById('acoustic-field');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = 0;
  let h = 0;
  let dpr = 1;
  let raf = 0;
  let t = 0;
  let px = -9999;
  let py = -9999;

  // Deterministic Fibonacci-sphere acoustic particles
  const COUNT = 210;
  const pts = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < COUNT; i++) {
    const y = 1 - (i / (COUNT - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    pts.push({
      x: Math.cos(theta) * r,
      y,
      z: Math.sin(theta) * r,
      seed: i * 0.37,
    });
  }

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = Math.max(1, window.innerWidth);
    h = Math.max(1, window.innerHeight);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const render = () => {
    ctx.clearRect(0, 0, w, h);

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const sp = clamp(window.scrollY / maxScroll, 0, 1);
    const sig = window.__utterSignal || { demoEnergy: 0, micEnergy: 0, active: false };
    const energy = Math.max(sig.demoEnergy || 0, sig.micEnergy || 0);

    // Subtle harmonic acoustic ribbons across the hero horizon
    const ribbonCount = 4;
    const baseY = h * (0.56 - sp * 0.14);
    for (let k = 0; k < ribbonCount; k++) {
      ctx.beginPath();
      const isRec = k === ribbonCount - 1;
      const amp = (18 + k * 9 + energy * 52) * (1 - sp * 0.35);
      for (let x = 0; x <= w; x += 14) {
        const nx = x / w;
        const env = Math.sin(nx * Math.PI);
        const y = baseY
          + Math.sin(nx * 6.2 + t * (1 + k * 0.18) + k * 1.1) * amp * env
          + Math.cos(nx * 13.5 - t * 0.9 + k) * amp * 0.28 * env;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = isRec
        ? `rgba(255, 59, 48, ${(0.22 + energy * 0.55).toFixed(3)})`
        : `rgba(11, 11, 13, ${(0.045 + k * 0.015).toFixed(3)})`;
      ctx.lineWidth = isRec ? 1.6 : 1;
      ctx.stroke();
    }

    // 3D rotating Fibonacci acoustic orb anchored behind the right column.
    // On mobile viewports, keep it subtle in the upper corner so body copy stays crisp.
    const isNarrow = w <= 960;
    const cx = isNarrow ? w * 0.78 : w * (0.72 - sp * 0.22);
    const cy = isNarrow ? h * 0.26 : h * 0.48;
    const alphaScale = isNarrow ? 0.32 : 0.72;
    const radius = Math.min(w, h) * ((isNarrow ? 0.34 : 0.27) + energy * 0.06 + Math.sin(sp * Math.PI) * 0.04);
    const ry = t * 0.22 + sp * 2.2;
    const rx = 0.35 + Math.sin(t * 0.19) * 0.16;
    const cosY = Math.cos(ry), sinY = Math.sin(ry);
    const cosX = Math.cos(rx), sinX = Math.sin(rx);

    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const wobble = 1 + (0.04 + energy * 0.24) * Math.sin(t * 2.8 + p.seed + p.y * 5);
      const x0 = p.x * wobble;
      const y0 = p.y * wobble;
      const z0 = p.z * wobble;

      const x1 = x0 * cosY - z0 * sinY;
      const z1 = x0 * sinY + z0 * cosY;
      const y2 = y0 * cosX - z1 * sinX;
      const z2 = y0 * sinX + z1 * cosX;

      const depth = 2.6 / (2.6 - z2);
      let sx = cx + x1 * radius * depth;
      let sy = cy + y2 * radius * depth;

      // Subtle pointer acoustic deflection
      const dx = sx - px;
      const dy = sy - py;
      const d2 = dx * dx + dy * dy;
      if (d2 < 24000 && d2 > 1) {
        const push = (1 - d2 / 24000) * 18;
        const d = Math.sqrt(d2);
        sx += (dx / d) * push;
        sy += (dy / d) * push;
      }

      const alpha = clamp((z2 + 1.15) * 0.24, 0.04, 0.42) * alphaScale;
      const isHot = (i % 7 === 0) || (energy > 0.18 && i % 3 === 0);
      ctx.fillStyle = isHot
        ? `rgba(255, 59, 48, ${(alpha * (1.2 + energy)).toFixed(3)})`
        : `rgba(11, 11, 13, ${alpha.toFixed(3)})`;
      const size = (1.1 + depth * 0.85 + (isHot ? energy * 1.3 : 0));
      ctx.beginPath();
      ctx.arc(sx, sy, size, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const loop = () => {
    t += 0.014;
    render();
    raf = requestAnimationFrame(loop);
  };

  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; }, { passive: true });
  document.addEventListener('pointerleave', () => { px = -9999; py = -9999; });

  if (!wantsMotion()) {
    render();
    return;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && raf) { cancelAnimationFrame(raf); raf = 0; }
    else if (!document.hidden && !raf) raf = requestAnimationFrame(loop);
  });
  raf = requestAnimationFrame(loop);
}

function boot() {
  [initHeaderAndProgress, initActiveNav, initMagnetic, initTilt, initRail, initAcousticField].forEach((fn) => {
    try { fn(); } catch (e) { console.warn(fn.name, e); }
  });
  initDownload().catch((e) => console.warn('download wiring failed', e));
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
