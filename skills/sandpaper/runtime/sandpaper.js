/* Sandpaper runtime core. MIT licence. No dependencies. A classic script: works inline, from a file or a CDN.
 *
 * One idea runs through all of it: the viewer is a variable. A live page reads the eye position
 * from the pointer, touch, phone tilt or scroll. A video reads it from a camera path. Scene code
 * is a pure function of time `t` and the viewer, so the same code plays live and renders to MP4.
 *
 *   const sp = Sandpaper.create({ el: '#stage', look: 'studio', duration: 8 });
 *   sp.scene((sp) => (t, dt) => { ...draw for time t... });
 *
 * The one rule: draw from t and sp.viewer. Never from Date.now(), performance.now() or Math.random()
 * (use sp.rand(seed) and sp.noise()). Then every frame can be rendered again, exactly.
 *
 * Core gives you: clock and seek(t), seeded random and noise, easing and keyframes, camera moves,
 * the viewer, device tiers and a quality governor, poster first loading, reduced motion, looks,
 * the Layers engine (CSS 3D) and the capture hooks the renderer drives (window.SANDPAPER).
 * Other engines live in their own files: shader.js, scene.js, frames.js, plus finish.js, type.js, export.js.
 */
(function (root) {
  'use strict';
  if (root.Sandpaper) return;
  const doc = root.document;
  const SP = { version: '0.1.0', instances: [], glsl: {} };

  // The renderer sets __SANDPAPER_RENDER__ before the page loads. ?render=1 does the same by hand.
  const RENDER = root.__SANDPAPER_RENDER__ || (/[?&]render=1\b/.test(root.location.search) ? {} : null);
  SP.rendering = !!RENDER;

  // ------------------------------------------------------------------ maths
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const remap = (x, a, b, c = 0, d = 1) => lerp(c, d, clamp((x - a) / (b - a)));
  // frame rate independent smoothing: move a toward b, reaching ~63% in `tau` seconds
  const damp = (a, b, tau, dt) => (tau <= 0 ? b : b + (a - b) * Math.exp(-dt / tau));
  Object.assign(SP, { clamp, lerp, smoothstep, remap, damp });

  // ------------------------------------------------------------------ easing
  // bezier(x1,y1,x2,y2) matches CSS cubic-bezier exactly, so numbers from a design spec carry over.
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const fx = (t) => ((ax * t + bx) * t + cx) * t, fy = (t) => ((ay * t + by) * t + cy) * t;
    return (x) => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 6; i++) { const d = (3 * ax * t + 2 * bx) * t + cx; if (Math.abs(d) < 1e-6) break; t -= (fx(t) - x) / d; }
      if (!(t >= 0 && t <= 1) || Math.abs(fx(t) - x) > 1e-4) { let lo = 0, hi = 1; t = x; for (let i = 0; i < 24; i++) { fx(t) < x ? (lo = t) : (hi = t); t = (lo + hi) / 2; } }
      return fy(t);
    };
  }
  const ease = {
    linear: (x) => x,
    enter: bezier(0.16, 1, 0.3, 1),      // the default entrance: fast start, long soft landing
    exit: bezier(0.7, 0, 0.84, 0),       // exits accelerate away; give them about 70% of the entrance time
    inOut: bezier(0.65, 0, 0.35, 1),     // moves that start and end on screen
    soft: bezier(0.25, 1, 0.5, 1),       // a gentler entrance
    back: bezier(0.34, 1.56, 0.64, 1),   // overshoot. Use rarely: premium motion is restrained
    // analytic spring from 0 to 1. bounce 0 is critically damped, 0.3 is lively
    spring: (x, bounce = 0.2) => { x = clamp(x); return 1 - Math.exp(-7 * x) * Math.cos(x * Math.PI * 5 * bounce) * (1 - x * x * x); },
    bezier,
  };
  SP.ease = ease;
  const easeOf = (e) => (typeof e === 'function' ? e : ease[e] || ease.enter);
  // span(t, start, duration, ease): 0 before, 1 after, eased in between. The workhorse of timelines.
  // cssSpring(bounce, points): the same spring as ease.spring, written as a CSS linear() easing, so a CSS or
  // Web Animations animation can share it: el.animate(keyframes, { duration: 700, easing: Sandpaper.cssSpring(0.2) })
  SP.cssSpring = (bounce = 0.2, points = 32) => 'linear(' + Array.from({ length: points + 1 }, (_, i) => +ease.spring(i / points, bounce).toFixed(4)).join(', ') + ')';
  SP.span = (t, start, dur, e) => easeOf(e)(clamp((t - start) / (dur || 1e-6)));
  // stagger(i, each): the start delay for item i
  SP.stagger = (i, each = 0.03, from = 0) => from + i * each;
  // key(t, [[0, 0], [1.2, 1, 'enter'], [3, [1, 2, 3]]]): keyframes, numbers or arrays. The ease on a
  // key shapes the move that ends at that key. Holds before the first key and after the last.
  SP.key = function (t, keys) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const k = keys[i];
      if (t <= k[0]) { const p = keys[i - 1], u = easeOf(k[2] || 'inOut')((t - p[0]) / (k[0] - p[0] || 1)); return Array.isArray(p[1]) ? p[1].map((v, j) => lerp(v, k[1][j], u)) : lerp(p[1], k[1], u); }
    }
    return keys[keys.length - 1][1];
  };

  // ------------------------------------------------------------------ seeded random and noise
  // Never call Math.random() in a scene: frames must come out the same every time they are rendered.
  function rand(seed = 1) {
    let s = (seed >>> 0) || 1;
    const next = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    next.range = (a, b) => a + (b - a) * next();
    next.int = (a, b) => Math.floor(next.range(a, b + 1));
    next.pick = (arr) => arr[Math.floor(next() * arr.length)];
    next.sign = () => (next() < 0.5 ? -1 : 1);
    next.gauss = () => { let u = 0; for (let i = 0; i < 4; i++) u += next(); return u / 2 - 1; };
    return next;
  }
  const hash3 = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // smooth value noise, -1 to 1. noise(x), noise(x, y) or noise(x, y, z)
  function noise(x, y = 0, z = 0) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    let xf = x - xi, yf = y - yi, zf = z - zi;
    xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf); zf = zf * zf * (3 - 2 * zf);
    const c = (a, b, d) => hash3(xi + a, yi + b, zi + d);
    const x00 = lerp(c(0, 0, 0), c(1, 0, 0), xf), x10 = lerp(c(0, 1, 0), c(1, 1, 0), xf);
    const x01 = lerp(c(0, 0, 1), c(1, 0, 1), xf), x11 = lerp(c(0, 1, 1), c(1, 1, 1), xf);
    return lerp(lerp(x00, x10, yf), lerp(x01, x11, yf), zf) * 2 - 1;
  }
  SP.rand = rand; SP.noise = noise;

  // ------------------------------------------------------------------ camera moves
  // Each returns a number or offsets for time t. Add them to whatever places your camera or layer.
  SP.camera = {
    // push(t, start, dur, amount): a slow move in. 0.03 to 0.08 over a shot reads as "alive", more reads as a zoom
    push: (t, start, dur, amount = 0.05) => 1 + amount * clamp((t - start) / dur),
    // punch(t, at, amount, frames, fps): a 2 to 4 frame snap zoom that settles back. Put it on the beat
    punch: (t, at, amount = 0.12, frames = 3, fps = 60) => { const u = (t - at) * fps / frames; return u < 0 ? 1 : 1 + amount * (u < 1 ? ease.soft(u) : Math.exp(-(u - 1) * 0.9)); },
    // shake(t, amount, speed, seed): handheld drift from layered noise, with a little roll. { x, y, r } in -1..1
    shake: (t, amount = 1, speed = 1, seed = 0) => { const f = (o) => noise(t * speed * 1.3 + o, seed) * 0.65 + noise(t * speed * 3.1 + o, seed + 9) * 0.35; return { x: f(0) * amount, y: f(40) * amount, r: f(80) * amount * 0.5 }; },
    // whip(t, at, frames, fps): 0 to 1 across a whip pan (8 frames at 24 fps, 20 at 60), fastest in the middle
    whip: (t, at, frames = 20, fps = 60) => ease.inOut(clamp((t - at) * fps / frames)),
    // beat(bpm): seconds per beat. beat(120) is 0.5, so cuts land at t = n * 0.5
    beat: (bpm) => 60 / bpm,
  };

  // ------------------------------------------------------------------ colour
  // '#rrggbb' or '#rgb' to [r, g, b] in 0..1 (sRGB). toLinear() converts for lighting maths.
  function color(hex) {
    if (Array.isArray(hex)) return hex;
    let h = String(hex).replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&');
    const n = parseInt(h, 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }
  const toLinear = (c) => c.map((v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  SP.color = color; SP.toLinear = toLinear;

  // ------------------------------------------------------------------ looks
  // A look is a palette, type, light rig, default material and finishing amounts. Engines read it.
  // post: exposure, bloom, halation, vignette, grain, ca (chromatic aberration), streak, leak: 0 = off.
  const SANS = '-apple-system,BlinkMacSystemFont,"SF Pro Display","Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';
  const SERIF = 'ui-serif,"New York","Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif';
  const MONO = 'ui-monospace,"SF Mono",Menlo,Consolas,monospace';
  SP.fonts = { sans: SANS, serif: SERIF, mono: MONO };
  // Every look names a chosen pairing (a headline face and a reading face), with the system faces behind
  // it only as fallbacks. The page loads the faces it uses: a Google Fonts <link> (fontsHref() writes the
  // address) or @font-face with woff2 files beside the page for renders that must work offline.
  const FACES = { 'Archivo': 'Archivo:wdth,wght@62..125,100..900', 'Hanken Grotesk': 'Hanken+Grotesk:wght@400..700', 'Bodoni Moda': 'Bodoni+Moda:opsz,wght@6..96,400..900', 'Jost': 'Jost:wght@400..700',
    'Sora': 'Sora:wght@300..800', 'Figtree': 'Figtree:wght@400..700', 'Fredoka': 'Fredoka:wght@400..700', 'Big Shoulders Display': 'Big+Shoulders+Display:wght@400..900',
    'IBM Plex Sans': 'IBM+Plex+Sans:wght@400..700', 'Fraunces': 'Fraunces:opsz,wght@9..144,400..900', 'Libre Franklin': 'Libre+Franklin:wght@400..700' };
  const firstFace = (stack) => { const m = /^\s*"([^"]+)"/.exec(stack || ''); return m ? m[1] : null; };
  const loadFaces = (names, ms = 3000) => {
    names = [...new Set(names.filter(Boolean))];
    if (!doc.fonts || !doc.fonts.load || !names.length) return Promise.resolve();
    const want = Promise.all(names.flatMap((n) => [400, 700, 900].map((w) => doc.fonts.load(`${w} 16px "${n}"`)))).catch(() => {});
    return Promise.race([want, new Promise((r) => root.setTimeout(r, ms))]);
  };
  // fontsHref('studio', 'noir'): the Google Fonts stylesheet address for those looks' faces (all six looks if none are named)
  SP.fontsHref = (...looks) => {
    const names = new Set(); for (const n of looks.length ? looks : Object.keys(SP.looks)) { const k = SP.looks[n]; if (k) { names.add(firstFace(k.display)); names.add(firstFace(k.text)); } }
    return 'https://fonts.googleapis.com/css2?' + [...names].filter((n) => FACES[n]).map((n) => 'family=' + FACES[n]).join('&') + '&display=swap';
  };
  // fontsReady('noir'): settles when that look's faces have loaded (or after 3 s). Await it before measuring or splitting text.
  SP.fontsReady = (look) => { const k = SP.look(look); return loadFaces([firstFace(k.display), firstFace(k.text)]); };
  SP.looks = {
    studio: { dark: false, bg: '#f3f4f6', bg2: '#d9dde5', fg: '#0c0e13', muted: '#5d6675', accent: '#2f6bff', accent2: '#9fc0ff', accent3: '#ffd9b0',
      display: '"Archivo",' + SANS, text: '"Hanken Grotesk",' + SANS, material: 'glass',
      env: { sky: '#ffffff', key: '#ffffff', rim: '#cfe0ff', fill: '#fff1e0', floor: '#c9ced8', power: 1.0 },
      post: { exposure: 1.0, bloom: 0.05, halation: 0, vignette: 0.05, grain: 0.022, ca: 0, streak: 0, leak: 0 }, haze: 0.12 },
    noir: { dark: true, bg: '#050507', bg2: '#15161c', fg: '#f4f1ea', muted: '#8b8d96', accent: '#ffb86b', accent2: '#ff6a3d', accent3: '#7aa2ff',
      display: '"Bodoni Moda",' + SERIF, text: '"Jost",' + SANS, material: 'metal',
      env: { sky: '#0b0c10', key: '#fff2dc', rim: '#ff9a52', fill: '#27324d', floor: '#050506', power: 1.25 },
      post: { exposure: 1.05, bloom: 0.10, halation: 0.45, vignette: 0.42, grain: 0.07, ca: 0.25, streak: 0.25, leak: 0.25 }, haze: 0.35 },
    aurora: { dark: true, bg: '#060714', bg2: '#17124a', fg: '#f5f4ff', muted: '#a09fc7', accent: '#7c5cff', accent2: '#21e6c1', accent3: '#ff4fa3',
      display: '"Sora",' + SANS, text: '"Figtree",' + SANS, material: 'glass',
      env: { sky: '#12103a', key: '#8f7bff', rim: '#21e6c1', fill: '#ff4fa3', floor: '#06061a', power: 1.5 },
      post: { exposure: 1.1, bloom: 0.16, halation: 0.15, vignette: 0.30, grain: 0.04, ca: 0.45, streak: 0.1, leak: 0 }, haze: 0.4 },
    clay: { dark: false, bg: '#f1e9df', bg2: '#e2d3c2', fg: '#2a211b', muted: '#7d6d60', accent: '#e8674a', accent2: '#f2b56b', accent3: '#6fa58f',
      display: '"Fredoka",' + SANS, text: '"Figtree",' + SANS, material: 'clay',
      env: { sky: '#fff7ee', key: '#fffaf2', rim: '#ffe2c4', fill: '#e9efff', floor: '#d9c7b3', power: 0.95 },
      post: { exposure: 1.0, bloom: 0.02, halation: 0, vignette: 0.08, grain: 0.03, ca: 0, streak: 0, leak: 0 }, haze: 0.1 },
    chrome: { dark: true, bg: '#0a0c10', bg2: '#1b2029', fg: '#eef2f7', muted: '#8d97a6', accent: '#c9d4e3', accent2: '#5ee1ff', accent3: '#ff7ad9',
      display: '"Big Shoulders Display",' + SANS, text: '"IBM Plex Sans",' + SANS, material: 'chrome',
      env: { sky: '#4a5a75', key: '#ffffff', rim: '#5ee1ff', fill: '#ff7ad9', floor: '#0d1016', power: 1.9 },
      post: { exposure: 1.0, bloom: 0.09, halation: 0.1, vignette: 0.32, grain: 0.035, ca: 0.3, streak: 0.45, leak: 0 }, haze: 0.25 },
    editorial: { dark: false, bg: '#f3ede3', bg2: '#e6dccb', fg: '#1d1a16', muted: '#7a7064', accent: '#b4452b', accent2: '#d9a441', accent3: '#3d5a47',
      display: '"Fraunces",' + SERIF, text: '"Libre Franklin",' + SANS, material: 'matte',
      env: { sky: '#fffaf0', key: '#fff3dd', rim: '#ffd9a8', fill: '#e6ecf5', floor: '#e0d4c1', power: 1.0 },
      post: { exposure: 1.0, bloom: 0.03, halation: 0.12, vignette: 0.14, grain: 0.05, ca: 0, streak: 0, leak: 0.18 }, haze: 0.12 },
  };
  // A page with its own typefaces (a brand, or a brief that calls for something else) loads them and names them once:
  //   Sandpaper.setFonts({ display: 'Archivo', text: 'Archivo' })      before create(); every look on the page then uses them
  let pageFonts = null;
  const stack = (name, fallback) => (!name ? fallback : /,/.test(name) ? name : '"' + String(name).replace(/"/g, '') + '",' + fallback);
  // It returns a promise that settles when those faces have loaded (or after 3 s), so a page can wait
  // before it measures or splits any text:   await Sandpaper.setFonts({ display: 'Archivo' })
  SP.setFonts = (f) => { pageFonts = f || null; return loadFaces(Object.values(f || {}).filter((n) => n && !/,/.test(n))); };
  // look('noir'), look({ base: 'studio', accent: '#f40' }), or a brand file as in visuals/brand.json:
  //   { name, base, palette: { bg, ink, accent, accent2 }, fonts: { display, body } }
  SP.look = function (l) {
    if (!l) l = 'studio';
    const lum = (hex) => { const c = toLinear(color(hex)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    let out, base;
    if (typeof l === 'string') {
      if (!SP.looks[l]) console.warn('Sandpaper: no look named "' + l + '", using studio');
      base = SP.looks[l] || SP.looks.studio; out = Object.assign({ name: SP.looks[l] ? l : 'studio' }, base);
    } else {
      const flat = Object.assign({}, l, l.palette); delete flat.palette; delete flat.fonts;
      if (flat.ink && !flat.fg) flat.fg = flat.ink;
      base = SP.looks[l.base] || (flat.bg && lum(flat.bg) < 0.18 ? SP.looks.noir : SP.looks.studio);
      out = Object.assign({ name: l.name || 'brand' }, base, flat);
      if (flat.bg && !Object.prototype.hasOwnProperty.call(flat, 'dark')) out.dark = lum(flat.bg) < 0.18;
      out.env = Object.assign({}, base.env, l.env); out.post = Object.assign({}, base.post, l.post);
      if (l.fonts) { out.display = stack(l.fonts.display, base.display); out.text = stack(l.fonts.body || l.fonts.text, base.text); out.chosenFonts = true; }
    }
    if (pageFonts && !out.chosenFonts) { out.display = stack(pageFonts.display, base.display); out.text = stack(pageFonts.text || pageFonts.body, base.text); }
    return out;
  };

  // ------------------------------------------------------------------ base styles
  const CSS = `
.sp-stage{position:relative;overflow:hidden;isolation:isolate;background:var(--sp-bg);color:var(--sp-fg);font-family:var(--sp-text);-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
.sp-stage .sp-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:var(--sp-canvas-z,1);opacity:0;transition:opacity .6s ease}
.sp-stage.sp-live .sp-canvas{opacity:1}
.sp-poster{position:absolute;inset:0;background:center/cover no-repeat;z-index:var(--sp-canvas-z,1);pointer-events:none;transition:opacity .6s ease}
.sp-live>.sp-poster{opacity:0}.sp-static>.sp-poster{opacity:1}
.sp-back{position:absolute;inset:0;z-index:0}.sp-front{position:absolute;inset:0;z-index:2}
.sp-chip{position:absolute;left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:5;box-sizing:border-box;min-height:44px;min-width:44px;font:600 13px/1 var(--sp-text);letter-spacing:.01em;padding:10px 16px;border-radius:999px;border:1px solid color-mix(in srgb,var(--sp-fg) 18%,transparent);background:color-mix(in srgb,var(--sp-bg) 70%,transparent);color:var(--sp-fg);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);cursor:pointer}
.sp-chip.sp-at-top{bottom:auto;top:max(18px,env(safe-area-inset-top))}.sp-chip.sp-at-left{left:max(18px,env(safe-area-inset-left));transform:none}.sp-chip.sp-at-right{left:auto;right:max(18px,env(safe-area-inset-right));transform:none}
.sp-tilt-shadow::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:-1;box-shadow:0 26px 48px -14px rgba(0,0,0,.42);opacity:var(--sp-lift,0)}
.sp-glare{position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:radial-gradient(circle at var(--sp-gx,50%) var(--sp-gy,30%),rgba(255,255,255,.55),rgba(255,255,255,0) 55%);mix-blend-mode:soft-light;opacity:var(--sp-glare,.9)}
.sp-fit{position:absolute!important;left:50%;top:50%;transform-origin:center}
.sp-render .sp-canvas,.sp-render .sp-poster{transition:none}.sp-render .sp-canvas{opacity:1}.sp-render .sp-poster,.sp-render .sp-chip,.sp-render .sp-ui{display:none!important}
@media (prefers-reduced-motion:reduce){.sp-chip{display:none}}`;
  function injectCSS() { if (doc.getElementById('sp-css')) return; const s = doc.createElement('style'); s.id = 'sp-css'; s.textContent = CSS; doc.head.appendChild(s); }

  // ------------------------------------------------------------------ device tier
  // 0 static poster · 1 low · 2 mid (phones) · 3 high. Engines read sp.tier and scale effects.
  function guessTier() {
    const n = root.navigator || {}, coarse = root.matchMedia && root.matchMedia('(pointer:coarse)').matches;
    const cores = n.hardwareConcurrency || 4, mem = n.deviceMemory || 4;
    if (cores <= 2 || mem <= 2) return 1;
    if (coarse || cores <= 4 || mem <= 4) return 2;
    return 3;
  }
  const DPR_CAP = [1, 1, 1.5, 2];                       // never above 2: past that you pay for pixels nobody sees
  // Canvas pixel budget per tier. Measured: Safari on an M-series Mac draws a glass scene at 60 fps near
  // 1.2 megapixels and at 30 fps at 2.4, so the cap is on total pixels, not only on the pixel ratio.
  // An engine with a costly picture lowers it further through sp.pixelScale (glass draws the scene twice).
  const PIXELS = [0, 1.1e6, 2.0e6, 3.5e6];
  const SAFARI = /Safari\//.test((root.navigator || {}).userAgent || '') && !/Chrom(e|ium)\//.test((root.navigator || {}).userAgent || '');

  // ------------------------------------------------------------------ create
  SP.create = function (o = {}) {
    injectCSS();
    let el = typeof o.el === 'string' ? doc.querySelector(o.el) : o.el;
    if (!el) el = doc.querySelector('.sp-stage');
    if (!el) { el = doc.createElement('div'); el.style.cssText = 'width:100vw;height:100vh;height:100svh'; doc.body.appendChild(el); }
    el.classList.add('sp-stage'); if (RENDER) el.classList.add('sp-render');

    const listeners = {};
    const sp = {
      el, opts: o, t: 0, elapsed: 0, dt: 0, frame: 0,
      duration: o.duration || 0, fps: o.fps || 60, loop: o.loop !== false, drive: o.drive || 'time', speed: 1, playing: true,
      width: 1, height: 1, dpr: 1, tier: 3, scroll: 0, visible: true, ready: false, live: false, settled: true,
      rendering: !!RENDER, viewer: { x: 0, y: 0, z: 0 }, steady: { x: 0, y: 0 }, pointer: { x: 0, y: 0, down: false, inside: false },
      on(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); return sp; },
      emit(ev, a) { (listeners[ev] || []).forEach((f) => f(a, sp)); },
      rand, noise, ease, span: SP.span, key: SP.key, camera: SP.camera, clamp, lerp, remap, smoothstep, damp, color,
      _prepare: [],
    };
    Object.defineProperty(sp, 'progress', { get: () => (sp.duration ? clamp(sp.t / sp.duration) : 0) });
    const mq = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    sp.reduced = !RENDER && o.motion !== 'force' && (mq.matches || /[?&]reduced=1\b/.test(root.location.search));

    // ---- look
    sp.setLook = function (l) {
      const k = sp.look = SP.look(l); const st = el.style;
      for (const key of ['bg', 'bg2', 'fg', 'muted', 'accent', 'accent2', 'accent3', 'display', 'text']) st.setProperty('--sp-' + key, k[key]);
      el.dataset.look = k.name; el.classList.toggle('sp-dark', !!k.dark);
      sp.emit('look', k); if (sp.invalidate) sp.invalidate();
      return k;
    };
    sp.setLook(o.look);

    // ---- poster first: something correct is on screen from the first paint
    if (o.poster && !RENDER) { const p = doc.createElement('div'); p.className = 'sp-poster'; p.style.backgroundImage = `url("${o.poster}")`; el.prepend(p); }

    // ---- size. Fixed size (video, app frame): the stage is authored at size px and scaled to fit.
    const fixed = Array.isArray(o.size) ? o.size : null;
    sp.fixed = fixed;
    // Safari starts lower and steps up when it has room, rather than starting high and stuttering down
    let governorScale = SAFARI && !RENDER ? 0.78 : 1, forced = null;
    sp.pixelScale = 1;
    function measure() {
      let w, h, fit = 1;
      if (fixed) {
        [w, h] = fixed;
        // a fixed-size stage scales to fit its parent. When the renderer draws a page that is only the stage, it fills the window's width
        const host = el.parentElement || doc.body, page = RENDER && host === doc.body, hw = page ? root.innerWidth : host.clientWidth || root.innerWidth, hh = page ? root.innerHeight : host.clientHeight || root.innerHeight;
        fit = page ? hw / w : Math.min(hw / w, hh / h);
        el.classList.add('sp-fit'); el.style.width = w + 'px'; el.style.height = h + 'px';
        el.style.transform = `translate(-50%,-50%) scale(${fit})`;
      } else { w = el.clientWidth || root.innerWidth; h = el.clientHeight || root.innerHeight; }
      const native = (root.devicePixelRatio || 1) * fit;
      let dpr = RENDER ? native : Math.min(native, DPR_CAP[sp.tier] || 1) * governorScale;
      if (!RENDER) { const px = w * h * dpr * dpr, budget = (o.pixels || PIXELS[sp.tier] || PIXELS[1]) * (sp.pixelScale || 1); if (px > budget) dpr *= Math.sqrt(budget / px); dpr = Math.max(dpr, 0.5); }
      if (forced) dpr = forced;
      const changed = w !== sp.width || h !== sp.height || Math.abs(dpr - sp.dpr) > 0.01;
      sp.width = w; sp.height = h; sp.dpr = dpr; sp.fit = fit; sp.aspect = w / h;
      if (changed) { sp.emit('resize', sp); sp.invalidate(); }
    }
    // canvas backing size in device pixels
    sp.pixels = () => [Math.max(1, Math.round(sp.width * sp.dpr)), Math.max(1, Math.round(sp.height * sp.dpr))];
    // forceDpr(2) draws canvases at an exact density (the export panel uses it); forceDpr() goes back to automatic
    sp.forceDpr = (d) => { forced = d || null; measure(); };
    sp.remeasure = () => measure();

    // ---- tier
    // A tier can be forced, to look at the picture a phone (2) or a slow machine (1) gets: the renderer's --tier flag, or ?sp-tier=2 on the page's address by hand.
    const askedTier = RENDER && RENDER.tier != null ? RENDER.tier : root.__SANDPAPER_TIER__ != null ? root.__SANDPAPER_TIER__ : (/[?&]sp-tier=([0-3])\b/.exec(root.location.search) || [])[1];
    sp.tier = askedTier != null ? clamp(Math.round(+askedTier), 0, 3) : RENDER ? 3 : o.tier != null ? o.tier : guessTier(); el.dataset.tier = sp.tier;      // [data-tier="0"], [data-tier="1"]: CSS can drop costly finishes such as backdrop blur
    const maxTier = sp.tier;
    sp.setTier = function (n) { n = clamp(Math.round(n), 0, 3); if (n === sp.tier) return; sp.tier = n; el.dataset.tier = n; governorScale = SAFARI ? 0.78 : 1; measure(); sp.emit('tier', n); sp.invalidate(); };
    // pick({ 3: high, 2: mid, 1: low }): a value by tier, falling back to the next lower one given
    sp.pick = (m) => { for (let i = sp.tier; i >= 0; i--) if (m[i] !== undefined) return m[i]; return m[Object.keys(m)[0]]; };
    // an engine calls fail() when it cannot run (no WebGL, lost context): the poster or look colour stays up
    sp.fail = function (why) { console.warn('Sandpaper: ' + why + '. Showing the still.'); sp.tier = 0; el.dataset.tier = 0; el.classList.add('sp-static'); el.classList.remove('sp-live'); sp.emit('tier', 0); };

    // ---- scene functions and engine draw calls
    const updaters = [], draws = [], pending = [];
    // scene(setup): setup(sp) may be async and returns update(t, dt). Runs before every draw.
    sp.scene = function (setup) {
      const p = Promise.resolve().then(() => setup(sp)).then((fn) => { if (typeof fn === 'function') updaters.push(fn); });
      pending.push(p.catch((e) => { console.error(e); G.error = String((e && e.message) || e); }));
      return sp;
    };
    sp.update = (fn) => { updaters.push(fn); return sp; };
    sp._draw = (fn) => { draws.push(fn); };          // engines register their render here
    sp._wait = (p) => { pending.push(p); };          // engines register async setup (textures, images)
    let dirty = true;
    sp.invalidate = () => { dirty = true; };

    // ---- viewer: where the eye is, -1..1 on each axis
    const vo = Object.assign({ pointer: true, tilt: true, touch: true, drift: 0.12, smooth: 0.14, path: null }, o.viewer === false ? { pointer: false, tilt: false, touch: false, drift: 0 } : o.viewer);
    const target = { x: 0, y: 0 }, tiltV = { x: 0, y: 0, on: false, bx: null, by: null }, drag = { x: 0, y: 0 };
    let lastInput = -1e9, inputW = 0;
    const now = () => root.performance.now() / 1000;
    // The idle drift. On a stage with a duration each speed is moved to the nearest whole number of turns per
    // loop, so the eye is in the same place at t = duration as at t = 0 and a rendered loop has no jump.
    const TURN = Math.PI * 2, whole = (w) => (sp.duration ? (Math.max(1, Math.round((w * sp.duration) / TURN)) * TURN) / sp.duration : w);
    const drift = (t) => ({ x: Math.sin(t * whole(0.47)) * vo.drift, y: Math.sin(t * whole(0.33) + 1.3) * vo.drift * 0.6 });
    function onPointer(e) {
      const r = el.getBoundingClientRect();
      const nx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1.4, 1.4), ny = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1.4, 1.4);
      sp.pointer.x = nx; sp.pointer.y = -ny; sp.pointer.inside = Math.abs(nx) <= 1 && Math.abs(ny) <= 1;
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') { if (vo.pointer) { target.x = clamp(nx, -1, 1); target.y = clamp(-ny, -1, 1); lastInput = now(); } }
      else if (vo.touch && sp.pointer.down && !tiltV.on) { drag.x = clamp(drag.x + (e.movementX / r.width) * 2.2, -1, 1); drag.y = clamp(drag.y - (e.movementY / r.height) * 2.2, -1, 1); target.x = drag.x; target.y = drag.y; lastInput = now(); }
    }
    function onTilt(e) {
      if (e.gamma == null || e.beta == null) return;
      const ang = (root.screen && root.screen.orientation && root.screen.orientation.angle) || root.orientation || 0;
      let gx = e.gamma, gy = e.beta; if (ang === 90) { gx = e.beta; gy = -e.gamma; } else if (ang === -90 || ang === 270) { gx = -e.beta; gy = e.gamma; }
      if (tiltV.bx == null) { tiltV.bx = gx; tiltV.by = gy; }
      tiltV.bx = lerp(tiltV.bx, gx, 0.004); tiltV.by = lerp(tiltV.by, gy, 0.004);   // slowly re-centre on how the phone is held
      tiltV.x = clamp((gx - tiltV.bx) / 16, -1, 1); tiltV.y = clamp(-(gy - tiltV.by) / 16, -1, 1); tiltV.on = true;
      target.x = tiltV.x; target.y = tiltV.y; lastInput = now();
    }
    const listenTilt = () => root.addEventListener('deviceorientation', onTilt, { passive: true });
    if (!RENDER && !sp.reduced) {
      root.addEventListener('pointermove', onPointer, { passive: true });
      el.addEventListener('pointerdown', (e) => { sp.pointer.down = true; onPointer(e); }, { passive: true });
      root.addEventListener('pointerup', () => { sp.pointer.down = false; }, { passive: true });
      root.addEventListener('pointercancel', () => { sp.pointer.down = false; }, { passive: true });
      const DOE = root.DeviceOrientationEvent;
      if (vo.tilt && DOE && root.matchMedia('(pointer:coarse)').matches) {
        if (typeof DOE.requestPermission === 'function') {          // iOS: must be asked from a tap
          const chip = doc.createElement('button'); chip.className = 'sp-chip' + String(vo.tiltAt || '').split(/[\s-]+/).filter((w) => /^(top|left|right)$/.test(w)).map((w) => ' sp-at-' + w).join(''); chip.type = 'button';      // viewer: { tiltAt: 'top' | 'top-right' | 'bottom-left' ... } moves it clear of a docked panel
           chip.textContent = vo.tiltLabel || 'Tilt to explore';
          chip.addEventListener('click', () => { DOE.requestPermission().then((s) => { if (s === 'granted') listenTilt(); }).catch(() => {}).finally(() => chip.remove()); });
          el.appendChild(chip); sp.tiltChip = chip;
        } else listenTilt();
      }
    }
    function stepViewer(dt) {
      const v = sp.viewer;
      // sp.steady is the eye without the idle drift: where the visitor put it, and nothing else. Text that is meant
      // to be read follows this one, so it answers the pointer but comes to a full stop on whole pixels when left alone.
      // An authored camera path is a deliberate move, so steady follows it too.
      const st = sp.steady;
      if (RENDER || vo.live === false) { const p = vo.path ? vo.path(sp.t, sp) : drift(sp.t); v.x = p.x || 0; v.y = p.y || 0; v.z = p.z || 0; st.x = vo.path ? v.x : 0; st.y = vo.path ? v.y : 0; return; }
      if (sp.reduced) { v.x = v.y = v.z = st.x = st.y = 0; return; }
      const idle = now() - lastInput;
      inputW = damp(inputW, idle < 2.5 ? 1 : 0, idle < 2.5 ? 0.15 : 1.2, dt);
      if (!sp.pointer.down && !tiltV.on) { drag.x = damp(drag.x, 0, 1.5, dt); drag.y = damp(drag.y, 0, 1.5, dt); }
      const d = vo.path ? vo.path(sp.t, sp) : drift(now());          // never dead: with no input the eye drifts a little
      const gx = lerp(d.x || 0, target.x, inputW), gy = lerp(d.y || 0, target.y, inputW);
      v.x = damp(v.x, gx, vo.smooth, dt); v.y = damp(v.y, gy, vo.smooth, dt); v.z = d.z || 0;
      if (vo.path) { st.x = v.x; st.y = v.y; }
      else { st.x = damp(st.x, target.x * inputW, vo.smooth, dt); st.y = damp(st.y, target.y * inputW, vo.smooth, dt); if (inputW < 0.5 && Math.abs(st.x) + Math.abs(st.y) < 2e-3) st.x = st.y = 0; }      // close enough to rest (well under a tenth of a pixel): stop, so the text is redrawn sharp
    }
    sp.viewerOptions = vo;

    // ---- scroll progress, 0..1. Native scroll only: nothing here ever takes over the wheel.
    // A tall .sp-pin wrapper with a sticky stage inside gives a pinned section; progress runs across it.
    const pin = o.pin ? (typeof o.pin === 'string' ? doc.querySelector(o.pin) : o.pin) : el.closest('.sp-pin');
    sp.pin = pin || null;
    let scrollRaw = 0;
    function readScroll() {
      const box = pin || el, r = box.getBoundingClientRect(), vh = root.innerHeight;
      scrollRaw = r.height > vh + 1 ? clamp(-r.top / (r.height - vh)) : clamp((vh - r.top) / (vh + r.height));
    }

    // ---- quality governor: hold the frame rate by giving up pixels first, then effects
    const gov = { ema: 0, refresh: 1 / 60, minDt: 1, slow: 0, fast: 0, ups: 0, warm: 0, lastDown: -1e9 };
    function govern(dt) {
      if (RENDER || o.governor === false || sp.tier === 0) return;
      if (++gov.warm < 30) { if (dt > 0.002) gov.minDt = Math.min(gov.minDt, dt); gov.ema = dt; return; }
      if (gov.warm === 30) gov.refresh = clamp(gov.minDt, 1 / 144, 1 / 50);
      gov.ema = lerp(gov.ema, dt, 0.08);
      const budget = Math.max(gov.refresh * 1.4, 1 / 52);     // "slow" means under about 52 fps, even on a 120 Hz screen
      if (gov.ema > budget) { gov.fast = 0; if (++gov.slow > 40) { gov.slow = 0; gov.lastDown = now(); if (governorScale > 0.72) { governorScale *= 0.85; measure(); } else if (sp.tier > 1) sp.setTier(sp.tier - 1); } }
      else if (gov.ema < gov.refresh * 1.12) { gov.slow = 0; if (++gov.fast > 300 && gov.ups < 2 && now() - gov.lastDown > 6) { gov.fast = 0; if (governorScale < 0.99) { governorScale = Math.min(1, governorScale / 0.85); gov.ups++; measure(); } else if (sp.tier < maxTier) { gov.ups++; sp.setTier(sp.tier + 1); } } }
      else { gov.slow = Math.max(0, gov.slow - 1); gov.fast = 0; }
    }
    sp.stats = () => ({ tier: sp.tier, dpr: +sp.dpr.toFixed(2), ms: gov.warm >= 30 ? +(gov.ema * 1000).toFixed(1) : 0, refresh: Math.round(1 / gov.refresh), size: sp.pixels(), canvas: !!el.querySelector('canvas') });

    // ---- one frame
    let lastT = -1, lastVX = 9, lastVY = 9, lastSX = 9, lastSY = 9, lastScroll = -1;
    function frame(dt, force) {
      stepViewer(dt);
      if ((o.scroll || sp.drive === 'scroll' || pin) && !RENDER && !sp.reduced) { readScroll(); sp.scroll = o.scrollSmooth === 0 ? scrollRaw : damp(sp.scroll, scrollRaw, o.scrollSmooth || 0.09, dt); if (Math.abs(sp.scroll - scrollRaw) < 1e-4) sp.scroll = scrollRaw; }
      if (sp.drive === 'scroll' && !RENDER && !sp.reduced) sp.t = sp.elapsed = sp.scroll * (sp.duration || 1);
      const v = sp.viewer, movedS = Math.abs(sp.steady.x - lastSX) + Math.abs(sp.steady.y - lastSY) > 2e-4, moved = movedS || Math.abs(v.x - lastVX) + Math.abs(v.y - lastVY) > 2e-4;
      sp.settled = RENDER ? !!root.__SANDPAPER_STILL__ : !moved;
      sp.steadySettled = RENDER ? !!root.__SANDPAPER_STILL__ || !vo.path : !movedS;      // with no camera path a steady plane does not move in a render at all      // in a render, frame t must not depend on the frame drawn before it
      // draw only when something changed: a still scene at rest costs nothing
      if (!force && !dirty && !moved && sp.t === lastT && sp.scroll === lastScroll) return false;
      dirty = false; lastT = sp.t; lastVX = v.x; lastVY = v.y; lastSX = sp.steady.x; lastSY = sp.steady.y; lastScroll = sp.scroll; sp.dt = dt;
      const st = el.style; st.setProperty('--sp-vx', v.x.toFixed(4)); st.setProperty('--sp-vy', v.y.toFixed(4)); st.setProperty('--sp-p', sp.progress.toFixed(4)); st.setProperty('--sp-scroll', sp.scroll.toFixed(4));
      for (const u of updaters) u(sp.t, dt, sp);
      for (const d of draws) d(sp.t, dt, sp);
      sp.frame++;
      if (!sp.live) { sp.live = true; if (sp.tier > 0) el.classList.add('sp-live'); }
      return true;
    }

    // ---- live loop: runs only while on screen and the tab is visible, on real elapsed time
    let raf = 0, prev = 0;
    function tick(ms) {
      raf = root.requestAnimationFrame(tick);
      const n = ms / 1000; let dt = prev ? n - prev : 1 / 60; prev = n;
      govern(dt); dt = Math.min(dt, 0.1);                       // a long pause never makes the scene jump
      if (sp.drive === 'time' && sp.playing && !sp.reduced) { sp.elapsed += dt * sp.speed; sp.t += dt * sp.speed; if (sp.duration) sp.t = sp.loop ? sp.t % sp.duration : Math.min(sp.t, sp.duration); }
      frame(dt, false);
    }
    function start() { if (!raf && !held && !RENDER && sp.ready && sp.visible && !doc.hidden) { prev = 0; raf = root.requestAnimationFrame(tick); } }
    // hold(true): something else drives the stage frame by frame with seek() (the export panel). The live loop and the
    // governor stop, and the stage draws at the best quality this device started with, since speed no longer matters.
    // hold(false) puts the quality back as it was and picks the loop up again.
    let held = null;
    sp.hold = function (on) {
      if (on && !held) { held = { tier: sp.tier }; stop(); if (sp.tier > 0 && sp.tier < maxTier) sp.setTier(maxTier); }
      else if (!on && held) { const was = held.tier; held = null; if (sp.tier > 0) sp.setTier(was); gov.slow = gov.fast = 0; gov.ema = gov.refresh; start(); }
    };
    function stop() { if (raf) { root.cancelAnimationFrame(raf); raf = 0; } }
    sp.play = () => { sp.playing = true; }; sp.pause = () => { sp.playing = false; };
    if (!RENDER) {
      doc.addEventListener('visibilitychange', () => (doc.hidden ? stop() : start()));
      if (root.IntersectionObserver) new IntersectionObserver((es) => { sp.visible = es[0].isIntersecting; sp.emit('visible', sp.visible); sp.visible ? start() : stop(); }, { rootMargin: '25% 0px' }).observe(pin || el);   // warm up just before it scrolls in
      if (root.ResizeObserver) new ResizeObserver(() => measure()).observe(fixed ? (el.parentElement || doc.body) : el);
      root.addEventListener('resize', measure, { passive: true });
      if (mq.addEventListener) mq.addEventListener('change', () => root.location.reload());
    }

    // ---- seek: put the whole stage at time t. Deterministic, and what the renderer calls per frame.
    // An engine that must load something for time t (Frames decoding a picture) sets sp._seekWait.
    sp.seek = async function (t) {
      sp.t = sp.duration && sp.drive === 'time' && !sp.loop ? Math.min(t, sp.duration) : t; sp.elapsed = t;
      if (sp.drive === 'scroll') sp.scroll = sp.duration ? clamp(t / sp.duration) : 0;
      measure();
      frame(1 / sp.fps, true);
      if (sp._seekWait) { await sp._seekWait(sp.t); frame(1 / sp.fps, true); }
      return sp.t;
    };

    // ---- ready: setup finished, shaders compiled, first frame drawn
    sp.whenReady = new Promise((ok) => {
      const go = async () => {
        measure();
        let n = 0; while (n < pending.length) { n = pending.length; await Promise.all(pending).catch(() => {}); }   // setup may queue more work
        if (doc.fonts && doc.fonts.ready) await Promise.race([doc.fonts.ready, new Promise((r) => root.setTimeout(r, RENDER ? 8000 : 2500))]);   // the page's web fonts, so the first frame (and every rendered frame) is set in the real type
        measure();
        for (const prep of sp._prepare) await prep();                  // engines compile shaders here, behind the poster
        if (sp.reduced) { sp.t = sp.elapsed = o.still != null ? o.still : sp.duration ? sp.duration * 0.6 : 0; if (sp.drive === 'scroll') sp.scroll = sp.duration ? sp.t / sp.duration : 0.5; }
        frame(1 / 60, true);
        if (sp._seekWait) { await sp._seekWait(sp.t); frame(1 / 60, true); }
        sp.ready = true; sp.emit('ready', sp); ok(sp); checkAllReady(); start();
      };
      root.setTimeout(go, 0);     // one macrotask, so the page's script can register scene() and engines first
    });

    sp.layers = (lo) => layers(sp, lo); sp.tilt = (target_, to) => tilt(sp, target_, to);
    SP.instances.push(sp); syncGlobal();
    return sp;
  };

  // ------------------------------------------------------------------ Layers engine (CSS 3D)
  // Any element with data-depth is a plane. 0 is the screen, negative is behind it, positive is in
  // front. Planes shift against the eye by depth, which is real parallax with text left untouched:
  // no scaling, no 3D rasterising, whole pixels at rest. Uses the `translate` property, so an
  // element keeps its own `transform` for layout and animation.
  function layers(sp, o = {}) {
    const strengthOpt = o.strength != null ? o.strength : 36, vertical = o.vertical != null ? o.vertical : 0.7, zoom = o.zoom || 0;
    const rootEl = o.root || sp.el;
    let items = [];
    // depth of field and haze for DOM planes: blur and wash out by distance from the focus plane.
    // Planes within `range` of the focus stay sharp, and so does anything marked data-sharp (text you
    // want read: blurred type looks broken, not far away).
    function focus(f, aperture, haze, range = o.range != null ? o.range : 0.5) {
      for (const it of items) {
        const off = Math.max(0, Math.abs(it.d - f) - range), far = Math.max(0, -it.d);
        const blur = sp.tier >= 2 && it.n.dataset.sharp == null ? off * aperture : 0;
        const s = (blur > 0.05 ? `blur(${blur.toFixed(2)}px) ` : '') + (haze && far ? `saturate(${(1 - clamp(far * haze * 0.6)).toFixed(3)}) contrast(${(1 - clamp(far * haze * 0.35)).toFixed(3)})` : '');
        if (s !== it.f) { it.f = s; it.n.style.filter = s.trim() || ''; }
      }
    }
    // A plane holding text that is meant to be read (data-sharp with words in it, or data-steady on anything) is steady:
    // it follows the visitor's pointer or tilt but not the idle drift, so it rests on whole pixels when left alone.
    const collect = () => { items = [...rootEl.querySelectorAll('[data-depth]')].map((n) => ({ n, d: parseFloat(n.dataset.depth) || 0, hot: false, f: '', steady: n.dataset.steady != null || (n.dataset.sharp != null && n.textContent.trim() !== '') })); focus(o.focus || 0, o.aperture || 0, o.haze || 0); };
    collect();
    sp.update(() => {
      const v = sp.viewer, snapAll = sp.settled || root.__SANDPAPER_STILL__ ? sp.dpr * (sp.fit || 1) : 0;   // whole device pixels at rest (and in every still), sub-pixel while moving
      const strength = typeof strengthOpt === 'function' ? strengthOpt(sp) : strengthOpt;   // px of travel per unit of depth
      const st = sp.steady, snapS = sp.steadySettled || root.__SANDPAPER_STILL__ ? sp.dpr * (sp.fit || 1) : 0;
      for (const it of items) {
        const e = it.steady ? st : v, snap = it.steady ? snapS : snapAll;
        let x = -e.x * it.d * strength, y = e.y * it.d * strength * vertical;
        if (snap) { x = Math.round(x * snap) / snap; y = Math.round(y * snap) / snap; }
        it.n.style.translate = `${x.toFixed(3)}px ${y.toFixed(3)}px`;
        if (zoom) it.n.style.scale = (1 + v.z * it.d * zoom).toFixed(5);
        // promote to its own layer only while moving, so text is re-rasterised crisp at rest
        const hot = !(it.steady ? sp.steadySettled : sp.settled) && !sp.rendering; if (hot !== it.hot) { it.hot = hot; it.n.style.willChange = hot ? 'translate' : ''; }
      }
    });
    return { refresh: collect, focus, get items() { return items; } };
  }

  // Tilt: a card that turns in real perspective, with a glare that tracks it (a .sp-glare child).
  //   sp.tilt(cards, { max: 9, lift: 12, ambient: 0.5, perspective: 900, source: 'viewer', shadow: false })
  // A pointer or finger on a card leans it toward that point and, with lift, raises it that many px with a deeper
  // shadow. With nothing on it, it follows the visitor's tilt or pointer (never the idle drift) at `ambient` strength
  // and comes to rest with no transform, so its text is sharp. While pressed, by pointer or keyboard, the card has
  // the class sp-pressed. --sp-lift (0 to 1), --sp-rx and --sp-ry are set on the card for your own styles.
  // source: 'viewer' makes every card follow the eye at full strength instead.
  // Children with data-z sit at that many px. Keep text at 0 and push backing layers negative,
  // so type is never magnified (magnified text goes soft).
  function tilt(sp, target, o = {}) {
    const els = typeof target === 'string' ? [...sp.el.querySelectorAll(target)] : target.length != null ? [...target] : [target];
    const max = o.max != null ? o.max : 9, persp = o.perspective || 900, lift = o.lift || 0, ambient = o.ambient != null ? o.ambient : 0.5, eye = o.source === 'viewer';
    const passive = { passive: true };
    const st = els.map((n) => {
      n.classList.add('sp-tilt');
      if (lift && o.shadow !== false) { n.classList.add('sp-tilt-shadow'); if (root.getComputedStyle(n).position === 'static') n.style.position = 'relative'; }
      const s = { n, x: 0, y: 0, l: 0, tx: 0, ty: 0, over: false, down: false, flat: null, kids: [...n.querySelectorAll('[data-z]')] };
      // Where the pointer is on the card, and the pressed state. The pressed state is a class (sp-pressed) set by the
      // pointer or the keyboard, so it is there for every visitor, including one who asked for reduced motion.
      const at = (e) => { const r = n.getBoundingClientRect(); s.tx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1); s.ty = clamp(-(((e.clientY - r.top) / r.height) * 2 - 1), -1, 1); sp.invalidate(); };
      const press = (on) => { if (s.down !== on) { s.down = on; n.classList.toggle('sp-pressed', on); sp.invalidate(); } };
      n.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { s.over = true; at(e); } }, passive);
      n.addEventListener('pointermove', (e) => { if (s.over) at(e); }, passive);
      n.addEventListener('pointerdown', (e) => { press(true); s.over = true; at(e); }, passive);
      n.addEventListener('pointerup', (e) => { press(false); if (e.pointerType === 'touch') s.over = false; }, passive);
      n.addEventListener('pointercancel', () => { press(false); s.over = false; }, passive);
      n.addEventListener('pointerleave', () => { press(false); s.over = false; }, passive);
      n.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') press(true); });
      n.addEventListener('keyup', () => press(false)); n.addEventListener('blur', () => press(false));
      return s;
    });
    sp.update((t, dt) => {
      for (const s of st) {
        // What the card leans toward. A pointer or finger on the card: that point, and the card lifts. Nothing on it:
        // the visitor's tilt or pointer elsewhere on the stage (sp.steady, so never the idle drift) at half strength,
        // which lets every card come to a full rest. A render follows the camera. Reduced motion: no lean at all.
        let gx = 0, gy = 0, gl = 0, ease = !sp.rendering && !sp.reduced;
        if (sp.reduced) { /* the resting state */ }
        else if (sp.rendering) { gx = sp.viewer.x; gy = sp.viewer.y; }
        else if (eye) { gx = sp.steady.x; gy = sp.steady.y; }
        else if (s.over) { gx = s.tx; gy = s.ty; gl = 1; }
        else { gx = sp.steady.x * ambient; gy = sp.steady.y * ambient; gl = s.down ? 1 : 0; }
        if (ease && Math.abs(s.x - gx) + Math.abs(s.y - gy) + Math.abs(s.l - gl) > 2e-3) { s.x = damp(s.x, gx, 0.1, dt); s.y = damp(s.y, gy, 0.1, dt); s.l = damp(s.l, gl, 0.12, dt); sp.invalidate(); }
        else { s.x = gx; s.y = gy; s.l = gl; }
        // At rest the card has no transform at all (and neither do its raised children), so its text is drawn sharp
        const flat = Math.abs(s.x) + Math.abs(s.y) < 1e-3 && s.l < 1e-3;
        if (flat !== s.flat) { s.flat = flat; s.n.style.transformStyle = flat ? '' : 'preserve-3d'; for (const c of s.kids) c.style.transform = flat ? '' : `translateZ(${parseFloat(c.dataset.z) || 0}px)`; if (flat) s.n.style.transform = ''; }
        if (!flat) s.n.style.transform = `perspective(${persp}px)${s.l > 1e-3 && lift ? ` translateZ(${(s.l * lift).toFixed(2)}px)` : ''} rotateX(${(s.y * max).toFixed(3)}deg) rotateY(${(s.x * max).toFixed(3)}deg)`;
        s.n.style.setProperty('--sp-gx', (50 + s.x * 45).toFixed(1) + '%'); s.n.style.setProperty('--sp-gy', (50 - s.y * 45).toFixed(1) + '%');
        s.n.style.setProperty('--sp-rx', s.x.toFixed(4)); s.n.style.setProperty('--sp-ry', s.y.toFixed(4)); s.n.style.setProperty('--sp-lift', s.l.toFixed(3));
      }
    });
    return st;
  }

  // ------------------------------------------------------------------ capture hooks
  // window.SANDPAPER is what scripts/sandpaper.mjs (and the export panel) drive. Keep it stable.
  //   ready     true once every stage has drawn its first frame
  //   error     a message if the page failed
  //   duration, fps, size   taken from the stages
  //   seek(t)   puts every stage, and every CSS or Web Animations animation on the page, at time t.
  //             When it resolves, the canvases hold frame t.
  const G = root.SANDPAPER = { ready: false, error: null, duration: 0, fps: 60, size: null, rendering: !!RENDER, version: SP.version };
  function syncGlobal() {
    const main = SP.instances.find((s) => s.duration) || SP.instances[0]; if (!main) return;
    G.duration = Math.max(0, ...SP.instances.map((s) => s.duration || 0)); G.fps = main.fps; G.size = main.fixed || null; G.drive = main.drive;
  }
  function checkAllReady() { syncGlobal(); if (SP.instances.length && SP.instances.every((s) => s.ready)) { if (RENDER) freezeAnimations(0); G.ready = true; } }
  function freezeAnimations(t) {
    if (!doc.getAnimations) return;
    for (const a of doc.getAnimations()) { try { a.pause(); a.currentTime = t * 1000; } catch (e) { /* scroll timelines have no settable time */ } }
  }
  // A scroll driven page is rendered by really scrolling it: the page sits where a visitor's would at time t
  function scrollTo(t) {
    // SANDPAPER.stage = '#id' picks which stage of a long page the renderer looks at
    const want = G.stage ? SP.instances.find((i) => i.el.matches(G.stage)) : null;
    if (want && want.drive !== 'scroll') { want.el.scrollIntoView({ block: 'start', behavior: 'instant' }); return; }
    const s = want || SP.instances.find((i) => i.drive === 'scroll'); if (!s) return;
    const r = (s.pin || s.el).getBoundingClientRect(), vh = root.innerHeight, top = r.top + root.scrollY, p = s.duration ? clamp(t / s.duration) : 0;
    root.scrollTo({ top: r.height > vh + 1 ? top + p * (r.height - vh) : top - vh + p * (vh + r.height), behavior: 'instant' });
  }
  G.seek = async function (t) { if (RENDER) scrollTo(t); freezeAnimations(t); await Promise.all(SP.instances.map((s) => s.seek(t))); return t; };
  G.stats = () => SP.instances.map((s) => s.stats());
  root.addEventListener('error', (e) => { if (RENDER) G.error = (e.message || 'script error') + (e.filename ? ' at ' + e.filename.split('/').pop() + ':' + e.lineno : ''); });
  root.addEventListener('unhandledrejection', (e) => { if (RENDER) G.error = String((e.reason && e.reason.message) || e.reason); });

  // ------------------------------------------------------------------ shared GLSL
  // Used by the Shader engine and by the Scene engine's finish pass, so both grade the same way.
  SP.glsl.common = `
#define PI 3.14159265359
#define TAU 6.28318530718
#define sat(x) clamp(x, 0., 1.)
float hash11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hash22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
vec3 hash33(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float luma(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
vec3 toLinear(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 toSRGB(vec3 c){ c = max(c, 0.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
// filmic tone map (ACES fit by Stephen Hill): linear HDR in, linear 0..1 out
vec3 aces(vec3 c){
  c = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * c;
  c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081);
  return sat(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c);
}
// mix two sRGB colours through Oklab, so gradients stay clean instead of going grey in the middle
vec3 toOklab(vec3 c){ c = toLinear(c); vec3 l = pow(mat3(.4122214708, .2119034982, .0883024619, .5363325363, .6806995451, .2817188376, .0514459929, .1073969566, .6299787005) * c, vec3(1. / 3.)); return mat3(.2104542553, 1.9779984951, .0259040371, .7936177850, -2.4285922050, .7827717662, -.0040720468, .4505937099, -.8086757660) * l; }
vec3 fromOklab(vec3 c){ vec3 l = mat3(1., 1., 1., .3963377774, -.1055613458, -.0894841775, .2158037573, -.0638541728, -1.2914855480) * c; l = l * l * l; return toSRGB(mat3(4.0767416621, -1.2684380046, -.0041960863, -3.3077115913, 2.6097574011, -.7034186147, .2309699292, -.3413193965, 1.7076147010) * l); }
vec3 mixOk(vec3 a, vec3 b, float t){ return fromOklab(mix(toOklab(a), toOklab(b), t)); }
`;
  // The finishing touches, in display (sRGB) space. px is gl_FragCoord.xy, uv is 0..1, res is the canvas size.
  SP.glsl.finish = `
// film grain: brightness only, strongest in shadows and midtones, light in highlights, new every frame (24 a second)
vec3 spGrain(vec3 c, vec2 px, vec2 res, float amt, float t){
  float cell = max(1., res.y / 1080. * 1.25), seed = floor(t * 24.);
  vec2 q = floor(px / cell) + seed * vec2(37.17, 91.73);
  float g = hash21(q) + hash21(q + 19.19) - 1., l = luma(c);
  return c + g * amt * mix(.55, 1., smoothstep(0., .12, l)) * (1. - .75 * smoothstep(.5, 1., l));
}
// vignette: elliptical falloff that darkens the corners by amt
vec3 spVignette(vec3 c, vec2 uv, float amt){ vec2 d = (uv - .5) * vec2(1.15, 1.35); return c * (1. - amt * smoothstep(.25, 1.05, dot(d, d) * 2.)); }
// light leak: drifting warm blobs from the edges, screen blended. amt 0..1
vec3 spLeak(vec3 c, vec2 uv, float amt, float t, vec3 tint){
  vec2 q = uv * vec2(1.3, .9) + vec2(t * .05, -t * .03);
  float n = sin(q.x * 3.1 + sin(q.y * 2.3 + t * .21) * 1.7) * .5 + .5; n *= sin(q.y * 2.7 - q.x * 1.3 + t * .17) * .5 + .5;
  float edge = smoothstep(.15, 1., length((uv - .5) * vec2(1., 1.2)) * 1.6);
  vec3 leak = tint * pow(n, 2.2) * edge * amt * (.75 + .25 * sin(t * .9));
  return 1. - (1. - c) * (1. - sat(leak));
}
// dither: half a code value of noise, so 8-bit gradients never band
vec3 spDither(vec3 c, vec2 px){ return c + (hash21(px + .5) + hash21(px + 7.7) - 1.) / 255.; }
`;
  // JS copies of the tone curve, so a scene colour can be chosen to land on an exact page hex after
  // tone mapping. exactLinear('#f3f4f6', exposure) is the linear colour that displays as that hex:
  // use it for scene backgrounds so the canvas edge never shows as a seam against the page.
  const mul3 = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
  SP.aces = function (c) {
    c = mul3([0.59719, 0.076, 0.0284, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777], c);
    c = c.map((v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081));
    return mul3([1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602], c).map((v) => clamp(v));
  };
  SP.exactLinear = function (hex, exposure = 1) {
    const want = toLinear(color(hex)), x = want.slice();
    for (let i = 0; i < 60; i++) { const y = SP.aces(x.map((v) => v * exposure)); let err = 0; for (let k = 0; k < 3; k++) { const e = want[k] - y[k]; err += Math.abs(e); x[k] = Math.max(0, x[k] + e * 1.1); } if (err < 1e-6) break; }
    return x;
  };

  root.Sandpaper = SP;
})(typeof window !== 'undefined' ? window : globalThis);
