/* Sandpaper flow: strict, measured checks that motion is smooth and controlled, and that what rests is sharp.
 * Loaded by sandpaper.mjs, which hands it the browser and page helpers. It does not run on its own.
 *
 *   flow page.html                 steps through every frame and reads the motion two ways:
 *                                  - the DOM: every text, image and svg element, frame by frame (position, size, opacity, blur)
 *                                  - the pixels: a small copy of every frame, so canvas and WebGL motion is read too
 *                                  FAIL: a frame that repeats mid-move (stutter), a one-frame flash, a jump inside a move,
 *                                        a leftover blur or a scale that never lands on resting text, a loop that jumps at its seam
 *                                  look: moves that stop dead, separate things starting on the same frame, titles that never
 *                                        settle, hard pops, a still opening frame, fades that stop short of full
 *                                  Writes flow.json and a sheet of the frames around each pixel finding to a .review
 *                                  folder beside the page's folder (visuals/.review/hero-flow), so they never ship. --out to change.
 *   concepts a.html b.html c.html  the same moments of 2 to 6 concept pages, one row per concept, in one sheet
 *                                  (visuals/hero/concept-a/index.html and so on give visuals/.review/hero-concepts.jpg)
 *   lint (run inside check)        clocks, unseeded random, timers, CSS transitions, fonts that did not load, faux bold
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

// Thresholds. Units are CSS pixels per frame for the DOM and mean grey levels (0 to 255) for the pixels.
const MOVE = 0.05;          // below this an element is at rest
const BIG = 1;              // a move whose fastest frame is under 1 px is a drift, not a move
const FADE_PX = 40;         // a full fade counts like a 40 px move
const BLUR_PX = 4;          // 1 px of blur counts like a 4 px move
const AI_FONTS = ['inter', 'space grotesk', 'instrument serif', 'geist', 'geist sans', 'jetbrains mono', 'dm sans', 'manrope', 'poppins', 'bricolage grotesque'];

// Rendered text sizes. In a stage with a fixed size (.sp-fit), in that stage's pixels against its short side (the
// lint). With page = true, every visible text on the page in viewport pixels against the window's short side: what a
// render at that size draws, for responsive pages rendered as video. Returns [label, px, short side] for each text.
const SIZES = (page) => `(() => {
  const out = [], fits = ${page ? '[]' : "[...document.querySelectorAll('.sp-stage.sp-fit')]"}, W = innerWidth, H = innerHeight;
  for (const e of document.querySelectorAll('body *')) {
    if (out.length > 300) break;
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const stage = ${page ? 'null' : 'fits.find((st) => st.contains(e))'}; if (!${page} && !stage) continue;
    const r = e.getBoundingClientRect(); if (r.width < 3 || r.height < 3 || r.right < 0 || r.bottom < 0 || r.left > W || r.top > H) continue;
    const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    let sc = 1, op = 1;
    for (let a = e; a && a.nodeType === 1 && a !== stage; a = a.parentElement) {
      const s = getComputedStyle(a); op *= +s.opacity;
      if (s.transform !== 'none') { const m = new DOMMatrixReadOnly(s.transform); if (m.is2D) sc *= Math.hypot(m.a, m.b); }
      if (s.scale && s.scale !== 'none') sc *= parseFloat(s.scale) || 1;
      if (+s.zoom) sc *= +s.zoom;
    }
    if (op <= 0.3) continue;
    const side = stage ? Math.min(stage.offsetWidth, stage.offsetHeight) : Math.min(W, H);
    const L = e.closest(':not(.sp-char):not(.sp-word):not(.sp-win)') || e;      // split text is named by its whole line, not letter by letter
    out.push([L.tagName.toLowerCase() + (L.id ? '#' + L.id : L.classList[0] ? '.' + L.classList[0] : '') + ' "' + L.textContent.replace(/\\s+/g, ' ').trim().slice(0, 24) + '"', parseFloat(cs.fontSize) * sc, side]);
  }
  return out;
})()`;
// keep each text's largest size, so an entrance that scales up is judged landed
const keepLargest = (into, rows) => { for (const [k, px, side] of rows) { const o = into.get(k); if (!o || px > o[0]) into.set(k, [px, side]); } };
const smallOf = (sizes) => [...sizes].filter(([, [px, side]]) => px < Math.ceil(0.025 * side) - 0.5).sort((a, b) => a[1][0] - b[1][0]);
const nameSmall = (small) => small.slice(0, 5).map(([k, [px]]) => `${k} at ${Math.round(px)} px`).join(', ') + (small.length > 5 ? ` and ${small.length - 5} more` : '');

// SP109 at render time, for a page with no fixed stage: render and stills call this on the open page before they start.
// It samples the timeline, measures every visible text at the render size, prints a warning and never blocks.
export async function warnSmallText(p, W, H, from, to, log) {
  try {
    const sizes = new Map(), d = Math.max(0, to - from);
    for (const f of d ? [0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1] : [0]) { await p.seek(from + d * f); keepLargest(sizes, await p.b.evaluate(SIZES(true))); }
    const small = smallOf(sizes), min = Math.ceil(0.025 * Math.min(W, H));
    if (small.length) log(`  look  SP109 small text at ${W}x${H}: ${nameSmall(small)}. Under ${min} px (2.5% of the short side) blurs away in a compressed video and on a phone. Carrying on; this never blocks.`);
    return small.length;
  } catch { return 0; }      // a warning only: it never stops a render
}

// The label a finding names an element by. Split text (.sp-char, .sp-word) is named by its whole line.
const LABEL = `const label = (e) => { const L = e.closest(':not(.sp-char):not(.sp-word):not(.sp-win)') || e, txt = (L.getAttribute('aria-label') || L.textContent || '').replace(/\\s+/g, ' ').trim(); return L.tagName.toLowerCase() + (L.id ? '#' + L.id : L.classList[0] ? '.' + L.classList[0] : '') + (txt ? ' "' + txt.slice(0, 24) + '"' : ''); };`;

// SP111: text too faint to see. Contrast of the text colour against what is under the middle of its words: the nearest
// solid background below it, with any see-through backgrounds in between laid over it. Where the ground is a canvas,
// image, video, svg or gradient, the real ground is unknown and the text is left alone; so is outlined, gradient-filled,
// shadowed or blended text. Returns [label, contrast] for each text under 1.5:1.
const FAINT = `(() => {
  ${LABEL}
  const st = document.createElement('style'); st.textContent = '*{pointer-events:auto!important}'; document.head.appendChild(st);
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const over = (top, a, bot) => top.map((v, k) => v * a + bot[k] * (1 - a));
  const opac = (e) => { let o = 1; for (let a = e; a && a.nodeType === 1; a = a.parentElement) o *= +getComputedStyle(a).opacity; return o; };
  const out = [], seen = new Set(), W = innerWidth, H = innerHeight;
  try {
    for (const e of document.querySelectorAll('body *')) {
      if (out.length > 40) break;
      if (e instanceof SVGElement) continue;
      const own = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()); if (!own.length) continue;
      const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      const rg = document.createRange(); rg.selectNodeContents(own[0]); const b = rg.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue;
      const x = b.left + b.width / 2, y = b.top + b.height / 2; if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const op = opac(e); if (op < 0.1) continue;
      if (parseFloat(cs.webkitTextStrokeWidth) > 0 || cs.textShadow !== 'none') continue;
      let blend = false; for (let a = e; a && a.nodeType === 1; a = a.parentElement) if (getComputedStyle(a).mixBlendMode !== 'normal') { blend = true; break; }
      if (blend) continue;
      const fill = rgba(cs.webkitTextFillColor || cs.color); if (fill[3] === 0) continue;
      const stack = document.elementsFromPoint(x, y), at = stack.indexOf(e); if (at < 0) continue;
      const layers = []; let ground = null, unknown = false;
      for (const s of stack.slice(at)) {
        if (s instanceof SVGElement || /^(CANVAS|IMG|VIDEO|IFRAME|PICTURE|OBJECT|EMBED)$/.test(s.tagName)) { if (opac(s) > 0.05) { unknown = true; break; } continue; }
        const ss = getComputedStyle(s); if (ss.backgroundImage !== 'none') { unknown = true; break; }
        const c = rgba(ss.backgroundColor); if (c[3] === 0) continue;
        const a = c[3] * opac(s); if (a >= 0.99) { ground = c.slice(0, 3); break; }
        layers.push([c.slice(0, 3), a]);
      }
      if (unknown) continue;
      ground = ground || [255, 255, 255];
      for (let k = layers.length - 1; k >= 0; k--) ground = over(layers[k][0], layers[k][1], ground);
      const ink = over(fill.slice(0, 3), fill[3] * op, ground), l1 = lum(ink), l2 = lum(ground), cr = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      const k = label(e); if (cr < 1.5 && !seen.has(k)) { seen.add(k); out.push([k, +cr.toFixed(2)]); }
    }
  } finally { st.remove(); }
  return out;
})()`;

// The "Tilt to explore" chip the runtime shows on an iPhone when a stage has tilt on (the default). check never runs on
// an iPhone, so the chip is placed unseen with the runtime's own classes and label, where its CSS puts it. Returns
// [name, box, element]; the caller removes the element.
const CHIPS = `const chips = () => {
    const out = [];
    for (const s of (window.Sandpaper && Sandpaper.instances) || []) {
      const vo = s.viewerOptions || {}; if (!vo.tilt || !s.el || !s.el.isConnected) continue;
      const c = document.createElement('button'); c.type = 'button';
      c.className = 'sp-chip' + String(vo.tiltAt || '').split(/[\\s-]+/).filter((w) => /^(top|left|right)$/.test(w)).map((w) => ' sp-at-' + w).join('');
      c.textContent = vo.tiltLabel || 'Tilt to explore'; c.style.setProperty('display', 'inline-block', 'important'); c.style.setProperty('visibility', 'hidden', 'important');
      s.el.appendChild(c); out.push(['the "' + c.textContent + '" chip an iPhone shows (viewer.tilt)', c.getBoundingClientRect(), c]);
    }
    return out;
  };`;

// SP113: touch targets under 44 px tall at phone size. Every visible button, link, input, select, [role=button] or
// [role=link], and every label that belongs to an input. Skipped: a link inside running text (its parent has words of
// its own), an input whose label is tall enough, anything a stage with a fixed size holds (a video frame is not
// tapped), and anything hidden or clipped away. Returns [label, height]; the caller keeps each one's largest.
const TARGETS = `(() => {
  ${LABEL}
  ${CHIPS}
  const CTL = 'a[href],button,input:not([type=hidden]),select,textarea,[role=button],[role=link],label';
  const opac = (e) => { let o = 1; for (let a = e; a && a.nodeType === 1; a = a.parentElement) { const s = getComputedStyle(a); if (s.visibility === 'hidden' || s.display === 'none' || (s.clip && s.clip !== 'auto')) return 0; o *= +s.opacity; } return o; };
  const words = (n) => [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
  const labelOf = (e) => e.closest('label') || (e.id && document.querySelector('label[for="' + CSS.escape(e.id) + '"]'));
  const out = [];
  for (const e of document.querySelectorAll(CTL)) {
    if (out.length > 200) break;
    if (e.closest('.sp-fit')) continue;
    if (e.parentElement && e.parentElement.closest(CTL)) continue;                                   // a control inside a control
    if (e.tagName === 'LABEL' && !(e.htmlFor || e.querySelector('input,select,textarea'))) continue;  // a label for nothing
    if (e.tagName === 'A' && e.parentElement && words(e.parentElement)) continue;                    // a link in running text
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName)) { const l = labelOf(e); if (l && l.getBoundingClientRect().height >= 44) continue; }
    if (opac(e) < 0.5) continue;
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    out.push([label(e), r.height]);
  }
  for (const [name, r, c] of chips()) { c.remove(); if (r.height >= 2) out.push([name, r.height]); }
  return out;
})()`;

// SP112: text and controls crowding each other. Every visible text (its words' own box, not its block) and every control
// (its box), clipped by any ancestor that hides overflow. Pairs whose boxes overlap by a quarter of the smaller one,
// where neither holds the other, are returned with both boxes. Where a stage has tilt on, the "Tilt to explore" chip an
// iPhone shows is placed unseen, measured where the runtime's own CSS puts it, and counted as taken.
const CROWD = `(() => {
  ${LABEL}
  ${CHIPS}
  const CTL = 'a[href],button,input:not([type=hidden]),select,textarea,[role=button],[role=link]';
  const opac = (e) => { let o = 1; for (let a = e; a && a.nodeType === 1; a = a.parentElement) { const s = getComputedStyle(a); if (s.visibility === 'hidden' || s.display === 'none' || (s.clip && s.clip !== 'auto')) return 0; o *= +s.opacity; } return o; };
  const clip = (e, r) => { let [x0, y0, x1, y1] = [r.left, r.top, r.right, r.bottom]; for (let a = e; a && a !== document.body; a = a.parentElement) { const s = getComputedStyle(a); if (s.overflowX !== 'visible' || s.overflowY !== 'visible' || s.clipPath !== 'none') { const q = a.getBoundingClientRect(); x0 = Math.max(x0, q.left); y0 = Math.max(y0, q.top); x1 = Math.min(x1, q.right); y1 = Math.min(y1, q.bottom); } } return x1 - x0 > 2 && y1 - y0 > 2 ? [x0, y0, x1 - x0, y1 - y0] : null; };
  const words = (L) => { const own = [...L.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()); const rg = document.createRange(); let u = null;
    for (const n of own.length ? own : [L]) { rg.selectNodeContents(n); const b = rg.getBoundingClientRect(); if (b.width < 1 || b.height < 1) continue; u = u ? { left: Math.min(u.left, b.left), top: Math.min(u.top, b.top), right: Math.max(u.right, b.right), bottom: Math.max(u.bottom, b.bottom) } : { left: b.left, top: b.top, right: b.right, bottom: b.bottom }; }
    return u; };
  const items = [], seen = new Set();
  for (const e of document.querySelectorAll('body *')) {
    if (items.length > 300) break;
    const ctl = e.matches(CTL);
    if (ctl ? e.parentElement && e.parentElement.closest(CTL) : (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || e.closest(CTL))) continue;
    const L = ctl ? e : e.closest(':not(.sp-char):not(.sp-word):not(.sp-win)') || e; if (seen.has(L)) continue; seen.add(L);
    if (opac(L) < 0.5) continue;
    const r = ctl ? L.getBoundingClientRect() : words(L); if (!r) continue;
    const b = clip(L, r); if (b) items.push({ el: L, name: label(L), b });
  }
  for (const [name, r, c] of chips()) { const b = clip(c, r); c.remove(); if (b) items.push({ el: null, name, b }); }
  // Two items crowd only where both can be hit at the overlap: if either is missing there, it is clipped or hidden (as
  // inside a wipe's strips), and if a solid layer (a background or gradient at least 90% opaque, an image, canvas or
  // video) lies between them, the lower one is covered. Hit-testing needs every element to take part.
  const st = document.createElement('style'); st.textContent = '*{pointer-events:auto!important}'; document.head.appendChild(st);
  const alpha = (c) => { const m = /rgba?\\(([^)]+)\\)/.exec(c); return m ? +(m[1].split(/[ ,\\/]+/).filter(Boolean)[3] ?? 1) : 0; };
  // an opaque background colour, or a gradient whose every stop is opaque (a scene's sky), covers what is below it
  const solid = (s) => { if (/^(IMG|CANVAS|VIDEO|PICTURE)$/.test(s.tagName)) return opac(s) > 0.9; if (opac(s) <= 0.9) return false; const cs = getComputedStyle(s);
    if (alpha(cs.backgroundColor) >= 0.9) return true;
    const g = cs.backgroundImage; if (!/gradient\\(/.test(g) || /url\\(|transparent/.test(g)) return false;
    const stops = g.match(/rgba?\\([^)]+\\)/g) || []; return stops.length > 0 && stops.every((c) => alpha(c) >= 0.9); };
  const covered = (A, B, x, y) => {
    if (!A.el || !B.el) return false;
    const stack = document.elementsFromPoint(x, y), ia = stack.findIndex((s) => A.el.contains(s)), ib = stack.findIndex((s) => B.el.contains(s));
    if (ia < 0 || ib < 0) return true;        // not both there to be hit at that spot: one is clipped or hidden (inside a wipe's strips)
    const lower = ia > ib ? A.el : B.el;      // the upper text's own panel or section counts: it is painted over the lower one
    return stack.slice(Math.min(ia, ib) + 1, Math.max(ia, ib)).some((s) => !s.contains(lower) && solid(s));
  };
  const out = [];
  try {
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const A = items[i], B = items[j];
    if (A.el && B.el && (A.el.contains(B.el) || B.el.contains(A.el))) continue;
    const w = Math.min(A.b[0] + A.b[2], B.b[0] + B.b[2]) - Math.max(A.b[0], B.b[0]), h = Math.min(A.b[1] + A.b[3], B.b[1] + B.b[3]) - Math.max(A.b[1], B.b[1]);
    if (w < 3 || h < 3 || w * h < 0.25 * Math.min(A.b[2] * A.b[3], B.b[2] * B.b[3])) continue;
    if (covered(A, B, Math.max(A.b[0], B.b[0]) + w / 2, Math.max(A.b[1], B.b[1]) + h / 2)) continue;
    out.push([A.name, B.name, A.b.map(Math.round), B.b.map(Math.round)]);
    if (out.length > 40) return out;
  }
  } finally { st.remove(); }
  return out;
})()`;

// Page.captureScreenshot takes its clip in page coordinates, not the window's. A scroll-driven page has scrolled by the
// time it is drawn, so clip at the current scroll to capture what is on screen.
const onScreen = async (p, W, H, scale) => { const [x, y] = await p.b.evaluate('[scrollX, scrollY]'); return { x, y, width: W, height: H, scale }; };

// SP114: a see-through layer laid over a subject, as a glow drawn across a fibre. Two halves.
// In the page: a lone element (no words, no children), painted see-through (part opacity, a part-alpha
// colour or gradient, a blend mode, a blur), over a picture (img, video, canvas, svg, a url() background) and above it in
// the stacking order, covering at least a quarter of itself there. Glass (backdrop-filter) is the method and never counts;
// nor do full-stage finishes, the runtime's glare, anything covering most of the screen, a sheen on the surface of a pane
// that paints (its nearest painted ancestor, when that does not hold the picture), or a dark shadow at a thing's foot.
const DOM_OVER = `(() => {
  const VW = innerWidth, VH = innerHeight, out = [], SKIP = '.sp-glare,.sp-finish,.sp-poster,.sp-chip,.sp-tilt-shadow,.sp-ui';
  const st = document.createElement('style'); st.textContent = '*{pointer-events:auto!important}'; document.head.appendChild(st);
  try {
    const area = (r) => Math.max(0, r.width) * Math.max(0, r.height);
    const hidden = (e, cs) => cs.display === 'none' || cs.visibility === 'hidden';
    const opac = (e) => { let o = 1; for (let x = e; x && x.nodeType === 1; x = x.parentElement) o *= +getComputedStyle(x).opacity; return o; };
    const alphas = (s) => [...s.matchAll(/rgba?\\(([^)]+)\\)/g)].map((m) => { const p = m[1].split(/[\\s,\\/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) * (p[3].endsWith('%') ? 0.01 : 1) : 1; });
    const isPic = (e, cs) => /^(IMG|VIDEO|CANVAS|PICTURE)$/.test(e.tagName) || (e.tagName.toLowerCase() === 'svg' && !e.parentElement.closest('svg')) || /url\\(/.test(cs.backgroundImage);
    const pics = [], cands = [];
    for (const e of document.querySelectorAll('body *')) {
      if (e.closest('svg') && e.tagName.toLowerCase() !== 'svg') continue;
      const cs = getComputedStyle(e); if (hidden(e, cs)) continue;
      const r = e.getBoundingClientRect(); if (r.right < 0 || r.bottom < 0 || r.left > VW || r.top > VH || area(r) < 24 * 24) continue;
      if (isPic(e, cs)) { if (area(r) >= 48 * 48 && opac(e) > 0.5) pics.push([e, r]); continue; }
      if (e.closest(SKIP) || (e.textContent || '').trim() || e.children.length) continue;      // a lone shape: a pane with parts of its own is a surface
      if ((cs.backdropFilter && cs.backdropFilter !== 'none') || (cs.webkitBackdropFilter && cs.webkitBackdropFilter !== 'none')) continue;
      if (area(r) > 0.6 * VW * VH) continue;
      const grad = /gradient/.test(cs.backgroundImage), bg = alphas(cs.backgroundColor)[0] || 0, shadow = cs.boxShadow !== 'none';
      if (!(grad || bg > 0.02 || shadow)) continue;                                    // paints nothing of its own
      const o = opac(e); if (o < 0.03) continue;
      const part = o < 0.9 || (bg > 0.02 && bg < 0.9) || (grad && (/transparent/.test(cs.backgroundImage) || alphas(cs.backgroundImage).some((a) => a < 0.9)))
        || cs.mixBlendMode !== 'normal' || /blur/.test(cs.filter) || (shadow && !grad && bg <= 0.02);
      const why = o < 0.9 ? Math.round(o * 100) + '% opacity' : cs.mixBlendMode !== 'normal' ? cs.mixBlendMode + ' blend' : /blur/.test(cs.filter) ? 'blurred' : grad ? 'a fading gradient' : bg > 0.02 && bg < 0.9 ? 'a see-through colour' : 'a glow';
      // dark all through (a shadow): only its centre matters, to tell a contact shadow at a thing's foot
      const cols = [...(cs.backgroundColor + ' ' + cs.backgroundImage + ' ' + cs.boxShadow).matchAll(/rgba?\\(([^)]+)\\)/g)].map((m) => m[1].split(/[\\s,\\/]+/).filter(Boolean).map(parseFloat)).filter((c) => (c.length < 4 || c[3] > 0.02));
      const dark = cols.length > 0 && cols.every((c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] < 50);
      // the surface it belongs to: the nearest ancestor that paints. A sheen inside a glass pane is that pane's own
      let host = null; for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if ((alphas(c.backgroundColor)[0] || 0) > 0.02 || /gradient|url\\(/.test(c.backgroundImage)) { host = x; break; } }
      if (part) cands.push([e, r, why, dark, host]);
    }
    const name = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : e.classList[0] ? '.' + e.classList[0] : '');
    for (const [e, r, why, dark, host] of cands) for (const [s, q] of pics) {
      if (s.contains(e) || e.contains(s) || (host && !host.contains(s))) continue;    // on its own surface, not over the picture
      const qh = s.clientHeight || s.offsetHeight || q.height, foot = (q.top + q.bottom + qh) / 2;   // its own height: a turning picture's box grows
      if (dark && (r.top + r.bottom) / 2 >= foot - 0.1 * qh) continue;                // a shadow at the thing's foot
      const x0 = Math.max(r.left, q.left, 0), y0 = Math.max(r.top, q.top, 0), x1 = Math.min(r.right, q.right, VW), y1 = Math.min(r.bottom, q.bottom, VH);
      const inter = Math.max(0, x1 - x0) * Math.max(0, y1 - y0); if (inter < Math.max(0.25 * area(r), 400)) continue;
      const at = document.elementsFromPoint((x0 + x1) / 2, (y0 + y1) / 2), ie = at.findIndex((x) => e.contains(x)), is = at.findIndex((x) => s.contains(x));
      if (ie < 0 || is < 0 || ie > is) continue;                                       // not above it where they meet
      out.push([name(e), name(s), why]); break;
    }
  } finally { st.remove(); }
  return out;
})()`;
// In a 3D scene (three.js, seen through its own devtools hook): a see-through light or sprite (unlit, transparent, not
// the runtime's floor reflection) whose body sits on the surface of a solid lit thing. A light that is one thing's own
// (S.innerLight) is part of its material and never counts; dust drifting through space touches a surface only now and then.
const THREE_HOOK = `(() => { if (window.__THREE_DEVTOOLS__) return; const t = new EventTarget(), seen = []; t.addEventListener('observe', (e) => seen.push(e.detail)); window.__THREE_DEVTOOLS__ = t; window.__spThreeSeen = seen; })();`;
const THREE_WATCH = `(() => { const seen = window.__spThreeSeen || []; window.__spThreePairs = window.__spThreePairs || new Map(); let n = 0;
  for (const r of seen) if (r && r.domElement && typeof r.render === 'function') { n++; if (r.__spWatched) continue; const f = r.render; r.render = function (s, c) { if (s && s.isScene && c && c.isPerspectiveCamera) window.__spThreePairs.set(s, c); return f.call(this, s, c); }; r.__spWatched = 1; }
  return n; })()`;
const SCENE_OVER = `(() => {
  const pairs = window.__spThreePairs; if (!pairs || !pairs.size) return [];
  const count = (s) => { let n = 0; s.traverse((o) => { if (o.isMesh) n++; }); return n; };
  const [scene, camera] = [...pairs].sort((a, b) => count(b[0]) - count(a[0]))[0];
  scene.updateMatrixWorld(); camera.updateMatrixWorld();
  const V3 = scene.position.constructor, M4 = scene.matrixWorld.constructor;
  const lit = (m) => m && (m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshToonMaterial);
  const mats = (o) => (Array.isArray(o.material) ? o.material : [o.material]).filter(Boolean);
  const shown = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
  const sphere = (g) => { if (!g.boundingSphere) g.computeBoundingSphere(); return g.boundingSphere; };
  const subs = [], ovs = [];
  scene.traverse((o) => {
    if (!(o.isMesh || o.isSprite) || !shown(o) || !o.geometry) return;
    const ms = mats(o);
    if (o.isMesh && !o.isInstancedMesh && ms.some(lit) && o.geometry.attributes.position) {
      const bs = sphere(o.geometry), c = bs.center.clone().applyMatrix4(o.matrixWorld), k = o.matrixWorld.getMaxScaleOnAxis();
      subs.push({ o, c, r: bs.radius * k, k, inv: new M4().copy(o.matrixWorld).invert(), pos: o.geometry.attributes.position, kind: (ms.find(lit).userData.sp || {}).kind || ms.find(lit).type });
    } else if (ms.length && ms.every((m) => !lit(m) && m.transparent && !(m.map && m.map.isRenderTargetTexture))) ovs.push(o);
  });
  const out = [], M = new M4(), P = new V3(), L = new V3(), ndc = new V3();
  for (const o of ovs) {
    const bs = sphere(o.geometry), n = o.isInstancedMesh ? o.count : 1, m0 = mats(o)[0]; let vis = 0, on = 0; const kinds = new Set();
    if (!o.isInstancedMesh && (m0.opacity < 0.02 || (m0.color && m0.color.r + m0.color.g + m0.color.b < 0.003 && m0.blending === 2))) continue;
    for (let i = 0; i < n; i++) {
      if (o.isInstancedMesh) { o.getMatrixAt(i, M); M.premultiply(o.matrixWorld); if (o.instanceColor) { const ca = o.instanceColor.array; if (ca[i * 3] + ca[i * 3 + 1] + ca[i * 3 + 2] < 0.003) continue; } } else M.copy(o.matrixWorld);
      const r = bs.radius * M.getMaxScaleOnAxis(); if (!(r > 1e-4)) continue;
      P.copy(bs.center).applyMatrix4(M); ndc.copy(P).project(camera); if (Math.abs(ndc.x) > 1.05 || Math.abs(ndc.y) > 1.05 || ndc.z > 1 || ndc.z < -1) continue;
      vis++;
      for (const s of subs) {
        if (P.distanceTo(s.c) > s.r + r) continue;
        L.copy(P).applyMatrix4(s.inv); const rl = r / s.k, rl2 = rl * rl, a = s.pos.array, st = s.pos.itemSize, step = Math.max(1, Math.floor(s.pos.count / 6000)) * st;
        let hit = false; for (let j = 0; j < a.length; j += step) { const dx = a[j] - L.x, dy = a[j + 1] - L.y, dz = a[j + 2] - L.z; if (dx * dx + dy * dy + dz * dz < rl2) { hit = true; break; } }
        if (hit) { on++; kinds.add(s.kind); break; }
      }
    }
    if (vis) out.push([o.uuid, (o.name ? o.name + ' ' : '') + (o.isInstancedMesh ? 'a set of ' + o.count : o.isSprite ? 'a sprite' : 'a mesh') + (m0.blending === 2 ? ' (additive light)' : ' (see-through)'), vis, on, [...kinds]]);
  }
  return out;
})()`;

export function makeFlow(ctx) {
  const { openPage, peekSize, parseSize, pageArg, opt, num, has, log, rel, die, argv, ffmpegOk, SKILL, reviewDir } = ctx;
  const fmtT = (i, fps, from = 0) => (from + i / fps).toFixed(2) + 's';

  // ------------------------------------------------------------------ the in-page probe
  // Elements that carry their own text, plus images and svgs. Ids live in a WeakMap, so the page is not changed.
  const PROBE = `(() => {
    const S = window.__spf || (window.__spf = { ids: new WeakMap(), n: 0 });
    // on a scroll-driven page flow measures the stage in its own frame (window.__spfStage), not the page scrolling by
    const ST = window.__spfStage, O = ST ? ST.getBoundingClientRect() : { left: 0, top: 0 };
    const W = ST ? O.width : innerWidth, H = ST ? O.height : innerHeight, rows = [], labels = {};
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
    let count = 0;
    for (let e = walk.currentNode; e && count < 500; e = walk.nextNode()) {
      const tag = e.tagName.toUpperCase();
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'CANVAS' || tag === 'NOSCRIPT' || tag === 'TEMPLATE') continue;
      if (e.ownerSVGElement) continue;
      const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!own && tag !== 'IMG' && tag !== 'SVG' && tag !== 'VIDEO') continue;
      if (ST && !ST.contains(e)) continue;
      count++;
      const r0 = e.getBoundingClientRect(), r = { x: r0.x - O.left, y: r0.y - O.top, left: r0.left - O.left, top: r0.top - O.top, right: r0.right - O.left, bottom: r0.bottom - O.top, width: r0.width, height: r0.height };
      if (r.width < 3 || r.height < 3 || r.right < 0 || r.bottom < 0 || r.left > W || r.top > H) continue;
      let op = 1, blur = 0, tf = 0, depth = 0, sc = 1, tx = 0, ty = 0, cx0 = r0.left, cy0 = r0.top, cx1 = r0.right, cy1 = r0.bottom;
      for (let a = e; a && a.nodeType === 1; a = a.parentElement) {
        const cs = getComputedStyle(a);
        if (a !== e && (cs.overflowX !== 'visible' || cs.overflowY !== 'visible' || cs.clipPath !== 'none')) { const q = a.getBoundingClientRect(); cx0 = Math.max(cx0, q.left); cy0 = Math.max(cy0, q.top); cx1 = Math.min(cx1, q.right); cy1 = Math.min(cy1, q.bottom); }
        if (cs.display === 'none' || cs.visibility === 'hidden') { op = 0; break; }
        op *= +cs.opacity;
        if (cs.filter && cs.filter !== 'none') { const m = /blur\\(([\\d.]+)px\\)/.exec(cs.filter); if (m) blur = Math.max(blur, +m[1]); }
        if (cs.transform !== 'none' || (cs.translate && cs.translate !== 'none') || (cs.scale && cs.scale !== 'none') || (cs.rotate && cs.rotate !== 'none')) tf = 1;
        // the scale the text is shown at, from the transforms themselves (layout widths are rounded, so they cannot tell)
        // a layer turned or placed in 3D is depth, like data-depth: its on-screen size comes from perspective, not a scale
        if (cs.transform !== 'none') { const m = new DOMMatrixReadOnly(cs.transform); if (!m.is2D) depth = 1; else { sc *= Math.hypot(m.a, m.b); tx += m.e; ty += m.f; } }
        if (cs.transformStyle === 'preserve-3d' || (cs.rotate && /[xy]|\s/.test(cs.rotate) && cs.rotate !== 'none')) depth = 1;
        if (cs.translate && cs.translate !== 'none') { const [a, b] = cs.translate.split(' ').map(parseFloat); tx += a || 0; ty += b || 0; }
        if (cs.scale && cs.scale !== 'none') sc *= parseFloat(cs.scale);
        if (a.hasAttribute('data-depth') || a.hasAttribute('data-tilt')) depth = 1;
      }
      if (op < 0.01) continue;
      let id = S.ids.get(e);
      if (id == null) {
        id = S.n++; S.ids.set(e, id);
        const txt = (e.getAttribute('aria-label') || e.textContent || e.getAttribute('alt') || '').replace(/\\s+/g, ' ').trim();
        labels[id] = tag.toLowerCase() + (e.id ? '#' + e.id : e.classList[0] ? '.' + e.classList[0] : '') + (txt ? ' "' + txt.slice(0, 28) + '"' : '');
      }
      const fs = own ? parseFloat(getComputedStyle(e).fontSize) : 0;
      const seen = Math.max(0, cx1 - cx0) * Math.max(0, cy1 - cy0) / Math.max(1, r0.width * r0.height);       // the part not clipped away
      rows.push([id, +r.x.toFixed(3), +r.y.toFixed(3), +r.width.toFixed(3), +r.height.toFixed(3), +op.toFixed(4), blur, tf, depth, +sc.toFixed(4), fs, +tx.toFixed(3), +ty.toFixed(3), +seen.toFixed(3)]);
    }
    return { dpr: devicePixelRatio, rows, labels };
  })()`;

  // Which CSS properties change over time, on every rendered element. The house rule for video is transform and
  // opacity only: layout properties re-flow the page each frame and snap glyphs to pixels (slow moves step), and
  // paint properties repaint every frame. Kept in the page between calls; returns only what changed this time.
  const PROPS_LAYOUT = ['width', 'height', 'top', 'left', 'right', 'bottom', 'margin-top', 'margin-left', 'margin-right', 'margin-bottom', 'padding-top', 'padding-left', 'padding-right', 'padding-bottom', 'font-size', 'line-height', 'letter-spacing', 'word-spacing', 'border-width'];
  const PROPS_PAINT = ['filter', 'backdrop-filter', 'box-shadow', 'text-shadow', 'color', 'background-color', 'background-position', 'background-size', 'clip-path', 'border-radius', 'mask-position', 'outline-width', 'stroke-dashoffset', 'fill', 'stroke'];
  const PROPS = `(() => {
    const L = ${JSON.stringify(PROPS_LAYOUT)}, P = ${JSON.stringify(PROPS_PAINT)}, ALL = L.concat(P);
    // What the page sets, not what it inherits: inline styles (sp.update and the runtime write these) and the
    // properties in running animations (WAAPI, CSS animations, transitions). Derived and inherited changes are ignored.
    const S = window.__spp || (window.__spp = { prev: new WeakMap(), seen: new Set() });
    const kebab = (k) => k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
    const label = (e) => { const tag = e.tagName.toLowerCase(), txt = (e.getAttribute('aria-label') || e.textContent || '').replace(/\\s+/g, ' ').trim(); return tag + (e.id ? '#' + e.id : e.classList && e.classList[0] ? '.' + e.classList[0] : '') + (txt ? ' "' + txt.slice(0, 24) + '"' : ''); };
    const key = (e, p) => p + '|' + (e.id || e.getAttribute('class') || e.tagName);
    const out = [];
    for (const a of document.getAnimations ? document.getAnimations() : []) {
      const e = a.effect && a.effect.target; if (!e || !a.effect.getKeyframes) continue;
      const props = new Set(); for (const f of a.effect.getKeyframes()) for (const k of Object.keys(f)) props.add(kebab(k));
      for (const p of props) { const i = ALL.indexOf(p); if (i < 0 || S.seen.has(key(e, p))) continue; S.seen.add(key(e, p)); out.push([p, i < L.length ? 1 : 0, label(e), 'animation', a.constructor.name]); }
    }
    let k = 0;
    for (const e of document.querySelectorAll('body *')) {
      if (++k > 4000) break;
      if (!e.style || !e.style.length) { S.prev.delete(e); continue; }
      const now = ALL.map((p) => e.style.getPropertyValue(p)), was = S.prev.get(e); S.prev.set(e, now);
      if (!was) continue;
      for (let i = 0; i < ALL.length; i++) if (now[i] !== was[i] && now[i] && was[i]) {
        if (S.seen.has(key(e, ALL[i]))) continue; S.seen.add(key(e, ALL[i]));
        out.push([ALL[i], i < L.length ? 1 : 0, label(e), was[i].slice(0, 40), now[i].slice(0, 40)]);
      }
    }
    return out;
  })()`;

  // Text partly hidden under a layer stacked above it. Samples a 3 x 3 grid of points on each visible text element and
  // counts the points where a layer above it is solid: a background colour at least 90% opaque, or a video, with the
  // layer itself at least 90% opaque. Glass, gradients and cutout images never count, so the glass-over-type look is
  // fine. Text hidden at every point is a scene behind the current one (after a wipe), so only partial cover is kept.
  const COVER = `(() => {
    const out = [], memo = new Map();
    const label = (e) => { const tag = e.tagName.toLowerCase(), txt = (e.getAttribute('aria-label') || e.textContent || '').replace(/\\s+/g, ' ').trim(); return tag + (e.id ? '#' + e.id : e.classList && e.classList[0] ? '.' + e.classList[0] : '') + (txt ? ' "' + txt.slice(0, 28) + '"' : ''); };
    const solid = (e) => {
      if (memo.has(e)) return memo.get(e);
      let op = 1; for (let a = e; a && a.nodeType === 1; a = a.parentElement) op *= +getComputedStyle(a).opacity;
      const cs = getComputedStyle(e), m = /rgba?\\(([^)]+)\\)/.exec(cs.backgroundColor), alpha = m ? (m[1].split(/[ ,\\/]+/).filter(Boolean)[3] ?? 1) : 0;
      const v = op >= 0.9 && (e.tagName === 'VIDEO' || +alpha >= 0.9); memo.set(e, v); return v;
    };
    const W = innerWidth, H = innerHeight;
    let n = 0;
    for (const el of document.querySelectorAll('body *')) {
      if (n >= 200) break;
      if (![...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) continue;
      const r = el.getBoundingClientRect(); if (r.width < 6 || r.height < 6 || r.right < 0 || r.bottom < 0 || r.left > W || r.top > H) continue;
      let op = 1; for (let a = el; a && a.nodeType === 1; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.visibility === 'hidden' || cs.display === 'none') { op = 0; break; } op *= +cs.opacity; }
      if (op < 0.5) continue;
      n++;
      const pe = el.style.pointerEvents; el.style.pointerEvents = 'auto';      // so the text itself is found by the hit test
      let hit = 0, by = null, inside = 0;
      for (const fx of [0.15, 0.5, 0.85]) for (const fy of [0.2, 0.5, 0.8]) {
        const x = r.left + fx * r.width, y = r.top + fy * r.height; if (x < 0 || y < 0 || x >= W || y >= H) continue;
        inside++;
        for (const s of document.elementsFromPoint(x, y)) { if (s === el || el.contains(s) || s.contains(el)) break; if (solid(s)) { hit++; by = by || s; break; } }
      }
      el.style.pointerEvents = pe;
      if (inside >= 6 && hit >= 2 && hit <= inside - 2) out.push([label(el), hit, inside, label(by)]);
    }
    return out;
  })()`;

  // A glow or shadow on an element that masks or clips itself. mask-image and clip-path cut everything the element
  // paints: its text-shadow, box-shadow and drop-shadow(). overflow cuts only its content, so its text-shadow; the
  // element's own box-shadow and filter are drawn outside its overflow clip. Inset box shadows are inside anyway.
  const GLOW = `(() => {
    const out = [], stage = document.querySelector('.sp-stage');
    for (const e of document.querySelectorAll('body *')) {
      if (e === stage) continue;
      const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
      const mask = [cs.maskImage, cs.webkitMaskImage].some((v) => v && v !== 'none'), clip = cs.clipPath && cs.clipPath !== 'none';
      const over = cs.overflowX !== 'visible' || cs.overflowY !== 'visible';
      if (!mask && !clip && !over) continue;
      const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4) continue;
      const by = mask ? 'mask-image' : clip ? 'clip-path' : 'overflow ' + (cs.overflowX !== 'visible' ? cs.overflowX : cs.overflowY);
      const glow = [];
      if (cs.textShadow !== 'none' && e.textContent.trim()) glow.push('text-shadow');
      if (mask || clip) {
        if (cs.boxShadow !== 'none' && cs.boxShadow.replace(/\\([^)]*\\)/g, '').split(',').some((x) => !x.includes('inset'))) glow.push('box-shadow');
        if (cs.filter.includes('drop-shadow')) glow.push('drop-shadow');
      }
      if (!glow.length) continue;
      const txt = (e.getAttribute('aria-label') || e.textContent || '').replace(/\\s+/g, ' ').trim();
      out.push([e.tagName.toLowerCase() + (e.id ? '#' + e.id : e.classList[0] ? '.' + e.classList[0] : '') + (txt ? ' "' + txt.slice(0, 24) + '"' : ''), glow.join(' and '), by]);
      if (out.length > 40) break;
    }
    return out;
  })()`;

  // ------------------------------------------------------------------ flow
  async function flow() {
    if (!ffmpegOk) die('ffmpeg is needed for flow. Run doctor to see how to install it.');
    const html = pageArg();
    const [W, H] = parseSize(opt('--size', null), peekSize(html) || [1920, 1080]);
    const p = await openPage(html, W, H, 1);
    const fps = num('--fps', p.info.fps || 60);
    const from = num('--from', 0), to = num('--to', from + num('--duration', (p.info.duration || 0) - from));
    if (!(to > from)) { p.done(); die('This page has no timeline length. Set duration in Sandpaper.create({ duration: 8 }) or pass --duration 8.'); }
    const n = Math.round((to - from) * fps) + 1;           // every frame, plus the frame at the end (the loop's next frame 0)
    // What is measured. A time-driven page: the window. A scroll-driven page: the stage, clipped at its box on every
    // frame. A render seek scrolls the window in whole pixels but sets t exactly, so page content outside the stage
    // creeps by in pixel steps that a visitor's own scroll would not show; the timeline's motion is the stage's.
    await p.seek(from);
    const stageBox = await p.b.evaluate(`(() => { const s = ((window.Sandpaper && Sandpaper.instances) || []).find((i) => i.drive === 'scroll'); if (!s) return null;
      window.__spfStage = s.el; const r = s.el.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })()`);
    const [CW, CH] = stageBox ? [Math.max(16, Math.min(W, stageBox[0])), Math.max(16, Math.min(H, stageBox[1]))] : [W, H];
    const area = stageBox
      ? async (sc) => { const [x, y] = await p.b.evaluate('(() => { const r = window.__spfStage.getBoundingClientRect(); return [r.left + scrollX, r.top + scrollY]; })()'); return { x, y, width: CW, height: CH, scale: sc }; }
      : (sc) => onScreen(p, W, H, sc);
    const SW = 320, scale = SW / CW;
    const name = path.basename(html, path.extname(html));
    const out = path.resolve(opt('--out', reviewDir ? reviewDir(html, 'flow') : path.join(path.dirname(html), name + '-flow')));
    fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });

    log(`Reading ${n} frames of ${rel(html)} at ${fps} fps (${W}x${H})${stageBox ? `. It is scroll-driven, so the stage is measured in its own frame (${CW}x${CH})` : ''}...`);
    const frames = [], shots = [], labels = {}, changed = [], cover = []; let dpr = 1, last = Date.now();
    for (let i = 0; i < n; i++) {
      await p.seek(from + i / fps);
      const pr = await p.b.evaluate(PROBE);
      if (i % 3 === 0 || i === n - 1) for (const c of await p.b.evaluate(PROPS)) changed.push([i, ...c]);
      if (i % Math.max(1, Math.round(fps / 4)) === 0) cover.push([i, await p.b.evaluate(COVER)]);
      dpr = pr.dpr; Object.assign(labels, pr.labels);
      frames.push(new Map(pr.rows.map((r) => [r[0], r])));
      const shot = await p.b.page('Page.captureScreenshot', { format: 'jpeg', quality: 92, optimizeForSpeed: true, clip: await area(scale) });
      shots.push(Buffer.from(shot.data, 'base64'));
      if (Date.now() - last > 4000) { last = Date.now(); log(`  frame ${i + 1}/${n}`); }
    }
    // The small copies are for finding candidates. At 320 px wide Chrome snaps text to whole pixels, so a slow text
    // move can look like a repeat there. Every candidate is re-captured here at the render's own scale (2x, scaled
    // down, as render does) and judged on those frames, which are what the video shows.
    const ss = W * H <= 2304000 ? 2 : 1;
    const confirm = async (idxs) => {
      const want = [...new Set(idxs)].filter((k) => k >= 0 && k < n).sort((a, b) => a - b), pngs = [];
      for (const k of want) { await p.seek(from + k / fps); const s = await p.b.page('Page.captureScreenshot', { format: 'png', clip: await area(ss) }); pngs.push(Buffer.from(s.data, 'base64')); }
      const raw = await grey(pngs, 'png', `scale=${CW}:${CH}:flags=area,format=gray`);
      return new Map(want.map((k, j) => [k, raw.subarray(j * CW * CH, (j + 1) * CW * CH)]));
    };

    const fail = [], look = [];
    const add = (list, key, t, text) => list.push({ key, t, text });
    analyseDom(frames, fps, from, labels, dpr, n, add, fail, look);
    {
      const run = new Map(), told = new Set();
      for (const [i, list] of cover) {
        const now = new Map(list.map((c) => [c[0], c]));
        for (const k of [...run.keys()]) if (!now.has(k)) run.delete(k);
        for (const [k, c] of now) {
          const r = run.get(k) || { from: i, n: 0 }; r.n++; run.set(k, r);
          if (r.n >= 3 && !told.has(k)) { told.add(k); add(look, 'covered: text partly hidden under a solid layer', r.from, `${k} is covered at ${c[1]} of ${c[2]} points by ${c[3]} for at least half a second. Move one of them, or let the layer pass by instead of resting on the words`); }
        }
      }
    }
    // animated properties other than transform and opacity (sampled every third frame)
    for (const [i, prop, layout, L, a, b] of changed) {
      if (prop === 'stroke-dashoffset') { add(look, 'animates stroke-dashoffset: a line draw-on', i, `${L} ${a === 'animation' ? 'in a ' + ({ CSSAnimation: 'CSS animation', CSSTransition: 'CSS transition' }[b] || 'Web Animations call') : a + ' → ' + b}. The one paint animation with no transform equivalent; keep the stroke thin and short`); continue; }
      add(fail, layout ? `animates ${prop}: a layout property` : `animates ${prop}: a paint property`, i, `${L} ${a === 'animation' ? 'in a ' + ({ CSSAnimation: 'CSS animation', CSSTransition: 'CSS transition' }[b] || 'Web Animations call') : a + ' → ' + b}. ${layout ? 'Layout re-flows every frame and snaps text to whole pixels, so slow moves step and letters shimmer.' : 'It repaints every frame and is not what the house style animates.'} Animate transform and opacity only (video.md)${prop === 'letter-spacing' ? '; for tracking, move each letter with translateX' : prop === 'filter' ? '; for a blur-in, cross-fade a pre-blurred copy with opacity, or drop the blur' : ''}`);
    }
    // text or images the DOM says are visible in the window, frame by frame (rows: id, x, y, w, h, opacity, ...)
    const shown = frames.map((m) => { let c = 0; for (const r of m.values()) if (r[5] > 0.5 && (r[13] ?? 1) > 0.5 && r[3] > 4 && r[4] > 4 && r[1] + r[3] > 0 && r[2] + r[4] > 0 && r[1] < CW && r[2] < CH) c++; return c; });
    const px = await analysePixels(shots, fps, from, n, out, add, fail, look, html, confirm, shown);
    p.done();

    // ---- report
    fs.writeFileSync(path.join(out, 'flow.json'), JSON.stringify({ page: rel(html), fps, from, to, frames: n, energy: px.E.map((e) => +e.toFixed(3)), fail, look }, null, 2));
    log(`\nSandpaper flow: ${rel(html)}  ${from}s to ${to}s, ${n} frames\n`);
    log('  motion ' + spark(px.E));
    log('         ' + axis(from, to, Math.min(72, px.E.length)) + '\n');
    const show = (tag, list) => {
      const byKey = new Map(); for (const f of list) { if (!byKey.has(f.key)) byKey.set(f.key, []); byKey.get(f.key).push(f); }
      for (const [key, items] of byKey) {
        log(`  ${tag}  ${key}  (${items.length})`);
        items.slice(0, 8).forEach((f) => log(`        ${f.t != null ? fmtT(f.t, fps, from).padEnd(7) : ''} ${f.text}`));
        if (items.length > 8) log(`        and ${items.length - 8} more in flow.json`);
      }
    };
    show('FAIL', fail); show('look', look);
    if (!fail.length && !look.length) log('  pass  every frame moves smoothly, every move lands, every rest is still and sharp');
    log(`\n  ${fail.length ? fail.length + ' to fix' : 'No hard failures'}${look.length ? `, ${look.length} to look at` : ''}.  Details: ${rel(path.join(out, 'flow.json'))}${px.sheets ? `  Frames around each finding: ${rel(out)}/` : ''}`);
    process.exit(fail.length ? 1 : 0);
  }

  // ------------------------------------------------------------------ the DOM: how each element moves
  function analyseDom(frames, fps, from, labels, dpr, n, add, fail, look) {
    const ids = new Set(); frames.forEach((f) => f.forEach((_, id) => ids.add(id)));
    const once = new Set(); const first = (k, id) => { const s = k + ':' + id; if (once.has(s)) return false; once.add(s); return true; };
    const starts = [], pops = new Map();
    const restMin = Math.max(3, Math.round(0.25 * fps));
    for (const id of ids) {
      const seq = frames.map((f) => f.get(id) || null);
      const L = labels[id] || 'element ' + id;
      const v = new Float64Array(n), sig = new Array(n).fill(''), dv = new Array(n).fill(null);
      for (let i = 1; i < n; i++) {
        const a = seq[i - 1], b = seq[i];
        if (!a && !b) continue;
        if (!a || !b) {
          const op = (a || b)[5]; v[i] = FADE_PX * op;
          if (!a && op > 0.6) { if (!pops.has(i)) pops.set(i, []); pops.get(i).push(L); }      // appears whole in one frame
          continue;
        }
        const dx = b[1] - a[1], dy = b[2] - a[2], dw = b[3] - a[3], dh = b[4] - a[4], dop = b[5] - a[5];
        v[i] = Math.hypot(dx, dy, dw / 2, dh / 2) + FADE_PX * Math.abs(dop) + BLUR_PX * Math.abs(b[6] - a[6]);
        sig[i] = [dx, dy, dw, dh].map((x) => Math.round(x * 4)).join(',') + ',' + Math.round(dop * 200);
        dv[i] = [dx, dy, dw / 2, dh / 2, FADE_PX * dop];
      }
      const depth = seq.some((r) => r && r[8]);
      // cosine between two frame steps: near 1 means the move carried on the same way, below 0 means it turned back
      const cos = (a, b) => { if (!a || !b) return 0; let d = 0, x = 0, y = 0; for (let k = 0; k < 5; k++) { d += a[k] * b[k]; x += a[k] * a[k]; y += b[k] * b[k]; } return x && y ? d / Math.sqrt(x * y) : 0; };
      // stutter: a frame where nothing moved, between two frames that moved the same way (a turn-around is not a stutter)
      for (let i = 2; i < n - 1; i++) {
        const nb = Math.min(v[i - 1], v[i + 1]);
        if (nb > 0.5 && v[i] < 0.1 * nb && seq[i] && seq[i - 1] && cos(dv[i - 1], dv[i + 1]) > 0.5) add(fail, 'stutter: a frame repeats in the middle of a move', i, `${L} holds for a frame mid-move (${v[i - 1].toFixed(1)} → ${v[i].toFixed(2)} → ${v[i + 1].toFixed(1)} px/frame). Two keys that meet with zero speed, or a value that is updated a frame late`);
      }
      // moves: runs of moving frames
      let i = 1;
      while (i < n) {
        if (v[i] <= MOVE) { i++; continue; }
        let s = i, e = i;
        while (e + 1 < n && (v[e + 1] > MOVE || (e + 2 < n && v[e + 2] > MOVE && v[e + 1] < 0.1 * Math.min(v[e], v[e + 2])))) e++;
        i = e + 1;
        let peak = 0, pk = s; for (let k = s; k <= e; k++) if (v[k] > peak) { peak = v[k]; pk = k; }
        if (peak < BIG) continue;
        if (seq[s - 1] && seq[s]) starts.push({ s, sig: sig[s] || sig[s + 1], L });
        // a jump: one frame far faster than both of its neighbours
        for (let k = s + 1; k < e; k++) {
          if (v[k] > 3 && v[k] > 2.5 * Math.max(v[k - 1], v[k + 1]) && seq[k - 1] && seq[k]) add(fail, 'jump: one frame leaps inside a move', k, `${L} moves ${v[k].toFixed(1)} px in one frame between frames of ${v[k - 1].toFixed(1)} and ${v[k + 1].toFixed(1)}. A key with no ease into it, or two animations fighting over one property`);
        }
        // landing: the last frame of a move should be far slower than its fastest
        const endsVisible = e < n - 1 && seq[e] && seq[e + 1] && seq[e + 1][5] > 0.05;
        if (endsVisible && !depth && (e > s || seq[s - 1]) && v[e] > 0.35 * peak && v[e] > 0.8 && first('dead', id + ':' + e)) add(look, 'stops dead: the move does not ease into its landing', e, `${L} is still moving at ${Math.round(100 * v[e] / peak)}% of its top speed on its last frame. Land it with expo out or in-out (motion.md)`);
      }
      // rests: still for at least a quarter second
      let r0 = -1, settled = false, firstSeen = seq.findIndex((r) => r && r[5] > 0.5);
      const opMax = Math.max(0, ...seq.map((r) => (r ? r[5] : 0)));
      for (let k = 1; k <= n; k++) {
        const still = k < n && seq[k] && seq[k - 1] && v[k] <= MOVE;
        if (still && r0 < 0) r0 = k - 1;
        if (!still && r0 >= 0) {
          if (k - r0 >= restMin) {
            const r = seq[Math.floor((r0 + k - 1) / 2)], mid = Math.floor((r0 + k - 1) / 2);
            if (k - r0 >= 0.75 * fps && r0 >= firstSeen) settled = true;
            if (!depth && r[6] > 0.05 && r[6] <= 1.5 && first('blur', id)) add(fail, 'soft at rest: a leftover blur', mid, `${L} rests with blur(${r[6]}px). Take blur all the way to 0 when the move lands`);
            const sc = r[9];
            if (Math.abs(sc - 1) > 0.002 && sc > 0.97 && first('scale', id)) add(depth ? look : fail, 'soft at rest: scaled, not landed', mid, `${L} rests at scale ${sc}: the text is drawn at one size and shown at another. Land scale on exactly 1${sc > 1 ? ', and never scale text up' : ''}`);
            const fr = (x) => Math.abs(x * dpr - Math.round(x * dpr));
            if (r[10] && (fr(r[11]) > 0.05 || fr(r[12]) > 0.05) && first('subpx', id)) add(look, 'soft at rest: a sub-pixel position', mid, `${L} rests on a translate of ${r[11]}, ${r[12]} px. Round the resting translate to whole device pixels, or set it to none (sharpness.md)`);
            if (r[10] && r[5] >= 0.02 && r[5] <= 0.9 && k - r0 >= 0.75 * fps && r[5] < 0.9 * opMax && first('partial', id)) add(look, 'rests part-faded: text held at partial opacity', mid, `${L} holds at ${Math.round(r[5] * 100)}% opacity after being at ${Math.round(opMax * 100)}%. A fade that stopped partway, or a dim-down: land it on 1 or 0 unless the dimming is meant`);
            if (r[10] && r[5] > 0.9 && r[5] < 0.995 && first('fade', id)) add(look, 'a fade that stops short of full', mid, `${L} rests at ${Math.round(r[5] * 100)}% opacity. Land fades on exactly 1 unless the dimming is meant`);
          }
          r0 = -1;
        }
      }
      const fsz = Math.max(...seq.map((r) => (r ? r[10] : 0)));
      if (fsz >= 28 && !depth && firstSeen >= 0 && !settled && seq.filter(Boolean).length > fps && first('settle', id)) add(look, 'never settles: a title that keeps moving', firstSeen, `${L} never holds still for 0.75 s once it is up. Once a title lands, hold it; idle floating and breathing read as filler`);
    }
    // separate things starting together, each with its own move. Starts within about 35 ms read as one moment;
    // things that move as one block (same step, same frame) count once.
    const win = Math.max(1, Math.round(0.035 * fps)), used = new Set();
    starts.sort((a, b) => a.s - b.s);
    for (let a = 0; a < starts.length; a++) {
      if (used.has(a)) continue;
      const m = new Map(); let b = a;
      for (; b < starts.length && starts[b].s - starts[a].s <= win; b++) { used.add(b); m.set(starts[b].sig + '@' + (starts[b].sig ? '' : b), starts[b].L); }
      const i = starts[a].s;
      if (m.size >= 3) add(look, 'all at once: separate moves start on the same frame', i, `${m.size} different moves start together (${[...m.values()].slice(0, 4).join(', ')}${m.size > 4 ? ', ...' : ''}). Lead with one, and overlap the rest 30 to 50% into it, or stagger 60 to 100 ms`);
    }
    for (const [i, ls] of pops) add(look, 'pops in: appears whole in one frame', i, `${ls.length > 1 ? ls.length + ' elements' : ls[0]}${ls.length > 1 ? ` (${ls.slice(0, 3).join(', ')}${ls.length > 3 ? ', ...' : ''})` : ''} appear at full opacity with no entrance. Fine on a hard cut; otherwise give it one`);
  }

  // images (jpeg or png buffers) to one buffer of raw grey frames
  function grey(images, codec, vf) {
    if (!images.length) return Promise.resolve(Buffer.alloc(0));
    return new Promise((ok) => {
      const f = spawn('ffmpeg', ['-loglevel', 'error', '-f', 'image2pipe', '-c:v', codec === 'png' ? 'png' : 'mjpeg', '-i', '-', '-vf', vf, '-f', 'rawvideo', '-'], { stdio: ['pipe', 'pipe', 'inherit'] });
      const bufs = []; f.stdout.on('data', (d) => bufs.push(d)); f.on('close', () => ok(Buffer.concat(bufs)));
      f.stdin.on('error', () => {}); for (const s of images) f.stdin.write(s); f.stdin.end();
    });
  }
  // pixels that visibly changed (more than 3 grey levels) between two full-scale frames
  const vis = (full, a, b) => { const x = full.get(a), y = full.get(b); if (!x || !y) return 0; let c = 0; for (let k = 0; k < x.length; k++) if (Math.abs(x[k] - y[k]) > 3) c++; return c; };

  // ------------------------------------------------------------------ the pixels: smoothness of the whole picture
  async function analysePixels(shots, fps, from, n, out, add, fail, look, html, confirm, shown = []) {
    const AW = 128;
    const meta = await grey(shots, 'jpeg', `scale=${AW}:-2:flags=area,format=gray`);
    const size = Math.floor(meta.length / n), F = (i) => meta.subarray(i * size, (i + 1) * size);
    const D = (a, b) => { const x = F(a), y = F(b); let s = 0; for (let k = 0; k < size; k++) s += Math.abs(x[k] - y[k]); return s / size; };
    const E = new Array(n).fill(0); for (let i = 1; i < n; i++) E[i] = D(i - 1, i);
    const sorted = E.slice(1).sort((a, b) => a - b), q = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] || 0;
    // Same time, same pixels: a page that is not changing differs by 0, so stutters and flashes use fixed thresholds.
    // floor (the quietest tenth) only sizes the looser checks; in a piece that moves throughout it is ordinary motion.
    const floor = q(0.1), med = q(0.5), M = 0.12, M2 = 0.8;
    // A capture that is one flat colour while the DOM has text or images in view is a broken measurement, not a quiet
    // frame: the motion graph would read zero and pass. That must never pass silently.
    const flat = (i) => { const x = F(i); let lo = 255, hi = 0; for (let k = 0; k < size; k++) { if (x[k] < lo) lo = x[k]; if (x[k] > hi) hi = x[k]; } return hi - lo <= 3; };
    const runs = (idx) => { const out = []; for (const i of idx) { const r = out[out.length - 1]; if (r && i === r[1] + 1) r[1] = i; else out.push([i, i]); } return out; };
    const sec = (i) => (from + i / fps).toFixed(2) + 's';
    // a lasting run (half a second or more): a single flat frame is a flash, which has its own finding
    const blank = runs([...Array(n).keys()].filter((i) => (shown[i] || 0) > 0 && flat(i))).filter(([a, b]) => b - a + 1 >= Math.max(3, Math.round(0.5 * fps)));
    if (blank.length) { const nb = blank.reduce((t, [a, b]) => t + b - a + 1, 0); add(fail, 'blank capture: the picture is empty while the page shows something', blank[0][0], `${nb} frames (${blank.slice(0, 3).map(([a, b]) => sec(a) + ' to ' + sec(b)).join(', ')}) capture one flat colour while ${shown[blank[0][0]]} text or image elements are in view. flow cannot measure them, so this is not a pass. If the page scrolls or moves its stage, report it`); }
    // A long stretch with no change at all. Fine for a hold; on a page that should be moving it means nothing is measured.
    { const still = []; for (let i = 1; i < n; i++) if (E[i] < 0.01) still.push(i);
      const long = runs(still).filter(([a, b]) => b - a + 1 > 0.25 * (n - 1));
      for (const [a, b] of long) add(look, 'no motion for a long stretch', a, `the picture does not change at all from ${sec(a - 1)} to ${sec(b)} (${((b - a + 1) / (n - 1) * 100).toFixed(0)}% of the timeline). Fine for a hold or an end card; if things should move there, they are not reaching the screen`); }
    const marks = [], reps = [];
    for (let i = 2; i < n - 1; i++) {
      const nb = Math.min(E[i - 1], E[i + 1]);
      // the picture must carry on, not come back: at a turn-around the frame before and the frame after match
      // mid-motion: the picture is still moving two or three frames before and after too (a 2-frame cadence counts).
      // A one-frame jump (an image sequence stepping) next to held frames is not a stutter.
      if (nb > M && E[i] < 0.2 * nb && i >= 4 && i + 3 < n && Math.max(E[i - 2], E[i - 3]) > M && Math.max(E[i + 2], E[i + 3]) > M && D(i - 2, i + 1) > 0.5 * (E[i - 1] + E[i + 1])) reps.push(i);
    }
    // Many repeats on a steady cadence mean one layer runs at a lower rate (24 fps grain on a 60 fps timeline repeats
    // on a 2-3 cadence). That is one finding, not hundreds. A few scattered repeats are real stutters.
    const gaps = reps.slice(1).map((x, k) => x - reps[k]).sort((a, b) => a - b), mg = gaps[Math.floor(gaps.length / 2)] || 0;
    if (reps.length >= 6 && mg <= 6 && reps.length > (n / mg) * 0.25) {
      const th = (floor + q(0.9)) / 2, changed = E.slice(1).filter((e) => e > th).length, raw = fps * changed / (n - 1);
      const rate = [8, 10, 12, 15, 20, 24, 25, 30, 48, 50].reduce((x, y) => (Math.abs(y - raw) < Math.abs(x - raw) ? y : x));
      add(look, 'steps: part of the picture updates slower than the timeline', reps[0], `${reps.length} frames repeat on a steady ${gaps.slice(0, 6).join('-')} cadence: something updates at about ${rate} fps on a ${fps} fps timeline. Fine for grain or a deliberate stepped look; motion should change every frame. ${fps % rate ? `For an even cadence use a rate that divides ${fps} (${fps % 24 ? fps / 2 : 24} fps)` : 'The rate divides the fps, so the cadence is even'}`);
      marks.push(reps[0]);
    } else if (reps.length) {
      // confirm at full scale: nothing visibly changed on frame i, while the frames either side changed visibly
      const cand = reps.slice(0, 30), full = await confirm(cand.flatMap((i) => [i - 2, i - 1, i, i + 1]));
      for (const i of cand) {
        const a = vis(full, i - 2, i - 1), b = vis(full, i - 1, i), c = vis(full, i, i + 1);
        if (Math.min(a, c) >= 20 && b <= 0.02 * Math.min(a, c)) { add(fail, 'stutter in the picture: a frame repeats mid-motion', i, `at full size, ${b} pixels change on this frame between frames that change ${a} and ${c}. Something is keyed to a rounded or stepped time`); marks.push(i); }
      }
    }
    for (let i = 1; i < n - 1; i++) {
      if (E[i] > M2 && E[i + 1] > M2 && D(i - 1, i + 1) < 0.3 * Math.min(E[i], E[i + 1])) { add(fail, 'flash: a single frame differs from both of its neighbours', i, `one frame that does not belong (a texture or font arriving late, a reset, a value briefly wrong)`); marks.push(i); }
    }
    const hard = [];
    for (let i = 1; i < n; i++) {
      const win = E.slice(Math.max(1, i - 6), i).concat(E.slice(i + 1, i + 7)).sort((a, b) => a - b), med = win[Math.floor(win.length / 2)] || 0;
      if (E[i] > Math.max(2, 8 * floor) && E[i] > 5 * med && !marks.includes(i) && !marks.includes(i - 1)) hard.push(i);
    }
    if (hard.length) {
      // confirm at full scale too: the jump must stand out against the frames around it in what the video shows
      const cand = hard.slice(0, 30), full = await confirm(cand.flatMap((i) => [i - 3, i - 2, i - 1, i, i + 1, i + 2]));
      const jumps = [];
      for (const i of cand) {
        const c = vis(full, i - 1, i), around = [vis(full, i - 3, i - 2), vis(full, i - 2, i - 1), vis(full, i, i + 1), vis(full, i + 1, i + 2)].sort((a, b) => a - b), m = (around[1] + around[2]) / 2;
        if (c >= 200 && c > 5 * m) jumps.push([i, c, m]);
      }
      // Jumps on a steady beat are one thing, a picture that steps (an image sequence with few frames for its length),
      // not a run of separate cuts.
      const jg = jumps.slice(1).map(([i], k) => i - jumps[k][0]), jm = [...jg].sort((a, b) => a - b)[Math.floor(jg.length / 2)] || 0;
      if (jumps.length >= 6 && jm > 1 && jg.filter((g) => Math.abs(g - jm) <= Math.max(1, 0.25 * jm)).length >= 0.8 * jg.length) {
        add(look, 'steps: the picture jumps on a steady beat', jumps[0][0], `${jumps.length} single-frame jumps about every ${jm} frames: something changes in steps at about ${(fps / jm).toFixed(1)} per second, such as an image sequence with too few frames for its length. Fine for a stepped look; for smooth motion give it a frame for every frame of the timeline (about ${n - 1} here)`);
        marks.push(jumps[0][0]);
      } else for (const [i, c, m] of jumps) { add(look, 'hard change: the picture jumps in one frame', i, `a cut, or something popping in without an entrance (${c} pixels change, against about ${Math.round(m)} on the frames around it). Fine if it is a cut`); marks.push(i); }
    }
    const openN = Math.min(n - 1, Math.round(0.5 * fps));
    if (from === 0 && openN > 2 && Math.max(...E.slice(1, openN + 1)) < Math.max(0.03, 0.2 * med)) add(look, 'opens still: nothing moves in the first half second', 0, 'start on something already moving, never a still frame (motion.md, rhythm of a short video)');
    const src = fs.readFileSync(html, 'utf8');
    const loops = has('--loop') || /\bloop\s*:\s*true\b/.test(src);
    if (loops && n > 3) {
      const seam = D(n - 1, 0), around = Math.max(E[n - 1], E[1], floor);
      if (seam > Math.max(M, 2.5 * around)) add(fail, 'loop seam: the last frame does not lead into the first', n - 1, `the loop jumps by ${seam.toFixed(2)} where neighbouring frames change by ${around.toFixed(2)}. Drive cyclic motion from (t / duration) × 2π so the end meets the start`);
    }
    // a sheet of the frames around each pixel finding, to look at
    let sheets = 0;
    for (const i of [...new Set(marks)].sort((a, b) => a - b).slice(0, 12)) {
      const idx = [i - 1, i, i + 1].filter((k) => k >= 0 && k < n);
      const tmp = fs.mkdtempSync(path.join(out, '.t-'));
      idx.forEach((k, j) => fs.writeFileSync(path.join(tmp, `${j}.jpg`), shots[k]));
      spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '1', '-i', path.join(tmp, '%d.jpg'), '-vf', `tile=${idx.length}x1:padding=6:color=0x808080`, '-frames:v', '1', '-update', '1', path.join(out, `frames-${(from + i / fps).toFixed(2)}s.jpg`)]);
      fs.rmSync(tmp, { recursive: true, force: true }); sheets++;
    }
    return { E, sheets };
  }
  const BARS = ' ▁▂▃▄▅▆▇█';
  function spark(E) {
    const cols = Math.min(72, E.length), per = E.length / cols, top = Math.max(1e-6, [...E].sort((a, b) => a - b)[Math.floor(E.length * 0.97)] || 1);
    let s = ''; for (let c = 0; c < cols; c++) { let m = 0; for (let k = Math.floor(c * per); k < Math.floor((c + 1) * per); k++) m = Math.max(m, E[k]); s += BARS[Math.min(8, Math.round(8 * Math.min(1, m / top)))]; }
    return s;
  }
  function axis(from, to, cols) { const a = from + 's', b = to + 's'; return a + ' '.repeat(Math.max(1, cols - a.length - b.length)) + b; }

  // ------------------------------------------------------------------ concepts: compare directions before building one
  async function concepts() {
    if (!ffmpegOk) die('ffmpeg is needed for concepts. Run doctor to see how to install it.');
    const pages = argv.slice(1).filter((x) => !x.startsWith('--') && /\.html?$/i.test(x)).map((x) => path.resolve(x));
    if (pages.length < 2 || pages.length > 6) die('Give 2 to 6 concept pages: node sandpaper.mjs concepts a/index.html b/index.html c/index.html');
    for (const pg of pages) if (!fs.existsSync(pg)) die('Not found: ' + pg);
    const [W, H] = parseSize(opt('--size', null), peekSize(pages[0]) || [1920, 1080]);
    const at = opt('--at', null);
    const fracs = at ? null : (opt('--fractions', '0.15,0.4,0.65,0.92')).split(',').map(Number);
    const cols = at ? at.split(',').length : fracs.length;
    // the sheet belongs to the piece the concepts are for (visuals/hero), so it goes in the review folder beside that one
    const piece = path.join(path.dirname(path.dirname(path.resolve(pages[0]))), 'index.html');
    const out = path.resolve(opt('--out', reviewDir ? reviewDir(piece, 'concepts') + '.jpg' : path.join(path.dirname(piece), 'concepts.jpg')));
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const tmp = fs.mkdtempSync(path.join(path.dirname(out), '.concepts-'));
    const TW = W >= H ? 480 : 270; let k = 0;
    for (const pg of pages) {
      const p = await openPage(pg, W, H, 1);
      const dur = p.info.duration || 0;
      const times = at ? at.split(',').map(Number) : fracs.map((f) => (dur ? +(f * dur).toFixed(3) : 0));
      for (const t of times) {
        await p.seek(t);
        const s = await p.b.page('Page.captureScreenshot', { format: 'jpeg', quality: 92, clip: await onScreen(p, W, H, TW / W) });
        fs.writeFileSync(path.join(tmp, String(k++).padStart(3, '0') + '.jpg'), Buffer.from(s.data, 'base64'));
      }
      log(`row ${pages.indexOf(pg) + 1}: ${rel(pg)}  at ${times.map((t) => t + 's').join(', ')}`);
      p.done();
    }
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '1', '-i', path.join(tmp, '%03d.jpg'), '-vf', `tile=${cols}x${pages.length}:padding=8:margin=8:color=0x808080`, '-frames:v', '1', '-update', '1', '-q:v', '3', out]);
    fs.rmSync(tmp, { recursive: true, force: true });
    if (r.status !== 0) die('ffmpeg could not write the sheet.');
    log(`\nconcepts: ${rel(out)}  (one row per concept, left to right in time)`);
    process.exit(0);
  }

  // ------------------------------------------------------------------ lint: run inside check
  // rec(true | false | null, name, detail): pass, FAIL, look
  async function lint(html, rec) {
    const dir = path.dirname(html);
    const ours = new Set([...fs.readdirSync(path.join(SKILL, 'runtime')), ...fs.readdirSync(path.join(SKILL, 'vendor'))]);
    const local = (u) => !/^(https?:|\/\/|data:|blob:)/.test(u) && fs.existsSync(path.resolve(dir, u.split('?')[0]));
    const blank = (s) => s.replace(/[^\n]/g, ' ');
    const page = fs.readFileSync(html, 'utf8');
    // a bundled file carries the runtime and three.js inline; their code is not the page's, so the script rules skip it
    const bundled = /__SANDPAPER_BUNDLE__\s*=\s*true/.test(page);
    // keep only inline scripts and styles, at their own line numbers
    let js = '', css = '';
    {
      let a = blank(page), b = blank(page);
      for (const m of page.matchAll(/(<script\b(?![^>]*\ssrc=)[^>]*>)([\s\S]*?)<\/script>/gi)) { const at = m.index + m[1].length; a = a.slice(0, at) + m[2] + a.slice(at + m[2].length); }
      for (const m of page.matchAll(/(<style\b[^>]*>)([\s\S]*?)<\/style>/gi)) { const at = m.index + m[1].length; b = b.slice(0, at) + m[2] + b.slice(at + m[2].length); }
      js = a; css = b;
    }
    const files = [{ name: rel(html), js, css }];
    for (const m of page.matchAll(/<script\b[^>]*\ssrc=["']([^"']+)["']/gi)) if (local(m[1]) && !ours.has(path.basename(m[1].split('?')[0])) && !/\.min\.js$/.test(m[1])) { const f = path.resolve(dir, m[1].split('?')[0]); files.push({ name: rel(f), js: fs.readFileSync(f, 'utf8'), css: '' }); }
    for (const m of page.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["']/gi)) if (local(m[1])) { const f = path.resolve(dir, m[1].split('?')[0]); files.push({ name: rel(f), js: '', css: fs.readFileSync(f, 'utf8') }); }
    const noComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, blank).replace(/(^|[^:\\'"])\/\/[^\n]*/g, (m, p1) => p1 + blank(m.slice(p1.length)));
    const RULES = [
      ['SP101', false, 'js', /\bMath\.random\s*\(/g, 'unseeded Math.random()', 'renders differ every time. Use sp.rand() or Sandpaper.noise()', 'no unseeded random'],
      ['SP102', false, 'js', /\b(?:Date\.now|performance\.now)\s*\(|\bnew\s+Date\s*\(/g, 'reads the clock', 'draw from t (or sp.elapsed), never the clock', 'no clock reads'],
      ['SP103', false, 'js', /\b(?:setTimeout|setInterval)\s*\(/g, 'a timer', 'timers run on wall time, so the renderer cannot step them. Key the change to t', 'no timers'],
      ['SP104', null, 'js', /\brequestAnimationFrame\s*\(/g, 'its own requestAnimationFrame loop', "use sp.on('frame', ...) so live and render share one clock", 'no private animation loop'],
      ['SP105', null, 'css', /(?:^|[;{\s])transition(?:-[a-z-]+)?\s*:/g, 'a CSS transition', 'transitions start on events, not on t, so in a render they lag or snap. Fine for hover UI; key timeline motion to t', 'no CSS transitions'],
    ];
    const hits = new Map();
    for (const f of files) {
      const src = { js: noComments(f.js), css: f.css.replace(/\/\*[\s\S]*?\*\//g, blank) };
      for (const [code, sev, kind, re, what] of RULES) for (const m of (bundled && kind === 'js' ? [] : src[kind].matchAll(re))) {
        const line = src[kind].slice(0, m.index).split('\n').length;
        if (!hits.has(code)) hits.set(code, []); hits.get(code).push(`${f.name}:${line}`);
      }
    }
    for (const [code, sev, kind, , what, why, ok] of RULES) {
      if (bundled && kind === 'js') { rec(true, `lint ${code}: skipped on a bundled file (lint the source page)`, ''); continue; }
      const h = hits.get(code);
      rec(h ? sev : true, `lint ${code}: ${h ? what + ' at ' + h.slice(0, 4).join(', ') + (h.length > 4 ? ` and ${h.length - 4} more` : '') : ok}`, h ? why : '');
    }

    // fonts, measured in the page: did each named family load, and is bold real bold
    const [W, H] = peekSize(html) || [1440, 900];
    const p = await openPage(html, W, H, 1);
    const d = p.info.duration || 0, seen = new Map(), sizes = new Map(), glows = new Map(); let lookFonts = '';
    const faint = new Map(), over = new Map(), lights = new Map();
    for (const f of d ? [0, 0.15, 0.3, 0.5, 0.95] : [0]) {
      await p.seek(d * f);
      for (const g of await p.b.evaluate(GLOW)) if (!glows.has(g[0])) glows.set(g[0], g);
      // faint text only counts at rest: faint now, and still faint a third of a second later
      const f1 = await p.b.evaluate(FAINT);
      if (f1.length && d) { await p.seek(Math.min(d, d * f + 1 / 3)); const f2 = new Map(await p.b.evaluate(FAINT)); for (const [k, cr] of f1) if (f2.has(k) && !faint.has(k)) faint.set(k, Math.max(cr, f2.get(k))); await p.seek(d * f); }
      else for (const [k, cr] of f1) if (!faint.has(k)) faint.set(k, cr);
      // a see-through layer over a picture counts only at rest: there now, and still there a third of a second later
      const o1 = await p.b.evaluate(DOM_OVER);
      if (o1.length) { const o2 = d ? (await p.seek(Math.min(d, d * f + 1 / 3)), await p.b.evaluate(DOM_OVER)) : o1; if (d) await p.seek(d * f);
        for (const a of o1) { const k = a[0] + ' over ' + a[1]; if (!over.has(k) && o2.some((b) => b[0] === a[0] && b[1] === a[1])) over.set(k, a); } }
      if (f < 0.5) continue;
      const r = await p.b.evaluate(`(async () => {
        await document.fonts.ready;
        const GEN = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-serif|ui-sans-serif|ui-monospace|ui-rounded|math|emoji|fangsong|-apple-system|blinkmacsystemfont)$/i;
        const c = document.createElement('canvas').getContext('2d'), probe = 'mmmmmmmmmlli WQ@#0123 Rg';
        const width = (f) => { c.font = '72px ' + f; return c.measureText(probe).width; };
        const avail = (fam) => ['monospace', 'serif'].some((b) => Math.abs(width('"' + fam + '", ' + b) - width(b)) > 0.01);
        const faces = [...document.fonts].filter((f) => f.status === 'loaded');
        let look = ''; for (const st of document.querySelectorAll('.sp-stage, [style*="--sp-"]')) { const cs = getComputedStyle(st); for (const k of ['--sp-text', '--sp-display', '--sp-font', '--sp-mono']) look += ' ' + cs.getPropertyValue(k); for (const k of st.style) if (k.startsWith('--sp-')) look += ' ' + st.style.getPropertyValue(k); }
        const covers = (fw, w) => { const n = (x) => (x === 'normal' ? 400 : x === 'bold' ? 700 : +x); const [a, b] = String(fw).split(' ').map(n); return w >= a && w <= (b || a); };
        const out = [];
        for (const e of document.querySelectorAll('body *')) {
          if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
          const rc = e.getBoundingClientRect(); if (rc.width < 3 || rc.height < 3) continue;
          const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
          const fams = cs.fontFamily.split(',').map((s) => s.trim().replace(/^["']|["']$/g, ''));
          const w = +cs.fontWeight || 400;
          let used = null, missing = [];
          for (const f of fams) { if (GEN.test(f)) { used = used || f; break; } if (avail(f)) { used = f; break; } missing.push(f); }
          const web = faces.filter((x) => x.family.replace(/["']/g, '') === used);
          out.push({ first: fams[0], used, missing, faux: web.length > 0 && !web.some((x) => covers(x.weight, w)) ? w : 0 });
          if (out.length > 300) break;
        }
        return { out, look: look.toLowerCase() };
      })()`);
      lookFonts += r.look;
      keepLargest(sizes, await p.b.evaluate(SIZES(false)));
      for (const x of r.out) { const k = x.first + '|' + x.used + '|' + x.faux; if (!seen.has(k)) seen.set(k, x); }
    }
    // SP114 in a 3D scene: open the page again with three.js's devtools hook, so the scene can be read
    if (await p.b.evaluate('!!(window.Sandpaper && Sandpaper.scene && document.querySelector("canvas"))')) {
      try {
        await p.b.page('Page.addScriptToEvaluateOnNewDocument', { source: THREE_HOOK });
        await p.b.page('Page.reload', {});
        for (let t0 = Date.now(); Date.now() - t0 < 60000; await new Promise((r) => setTimeout(r, 100))) if (await p.b.evaluate('!!(window.SANDPAPER && window.SANDPAPER.ready === true)').catch(() => false)) break;
        await p.b.evaluate('window.__spFreeze && window.__spFreeze()');
        if (await p.b.evaluate(THREE_WATCH)) for (const f of d ? [0.1, 0.3, 0.5, 0.7, 0.9] : [0]) {
          await p.seek(d * f + (d ? 0.01 : 0)); if (d) await p.seek(d * f);
          for (const [id, what, vis, on, kinds] of await p.b.evaluate(SCENE_OVER)) {
            const l = lights.get(id) || { what, vis: 0, on: 0, times: [], kinds: new Set() };
            l.vis += vis; l.on += on; if (on) l.times.push(d * f); kinds.forEach((k) => l.kinds.add(k)); lights.set(id, l);
          }
        }
      } catch { /* the scene could not be read: the page half still runs */ }
    }
    p.done();
    // SP112 at phone size: two probes a third of a second apart, and a pair counts only if it overlaps in both with
    // neither box moving, so an exit crossing an entrance never counts
    const crowd = new Map(), targets = new Map();
    {
      const q = await openPage(html, 390, 844, 1, { mobile: true }), qd = q.info.duration || 0;
      const same = (a, b) => a.every((v, k) => Math.abs(v - b[k]) <= 2);
      for (const f of qd ? [0, 0.15, 0.3, 0.5, 0.75, 0.95] : [0]) {
        await q.seek(qd * f);
        for (const [k, h] of await q.b.evaluate(TARGETS)) targets.set(k, Math.max(targets.get(k) || 0, h));   // its largest: an entrance mid-scale is not small
        const c1 = await q.b.evaluate(CROWD); if (!c1.length) continue;
        if (qd) await q.seek(Math.min(qd, qd * f + 1 / 3));
        const c2 = qd ? await q.b.evaluate(CROWD) : c1;
        for (const a of c1) { const k = a[0] + ' and ' + a[1]; if (!crowd.has(k) && c2.some((b) => b[0] === a[0] && b[1] === a[1] && same(a[2], b[2]) && same(a[3], b[3]))) crowd.set(k, a); }
      }
      q.done();
    }
    const list = [...seen.values()];
    const missing = [...new Set(list.filter((x) => x.missing.length && x.missing[0] === x.first).map((x) => `"${x.first}" (falls back to ${x.used || 'the browser default'})`))];
    rec(missing.length ? false : true, `lint SP106: ${missing.length ? 'fonts that did not load: ' + missing.join(', ') : 'every named font loaded'}`, missing.length ? 'a fallback font is the fastest way to look generic. Load the font (a local woff2 or Google Fonts link) and check a still' : '');
    const faux = [...new Set(list.filter((x) => x.faux).map((x) => `"${x.used}" at ${x.faux}`))];
    rec(faux.length ? null : true, `lint SP107: ${faux.length ? 'faux bold: ' + faux.join(', ') : 'no faux bold'}`, faux.length ? 'that weight is not loaded, so the browser smears the regular weight. Load the real weight' : '');
    const brand = [dir, path.dirname(dir), path.join(path.dirname(dir), 'visuals')].map((d2) => path.join(d2, 'brand.json')).find((f) => fs.existsSync(f));
    const brandFont = brand ? JSON.stringify(JSON.parse(fs.readFileSync(brand, 'utf8'))).toLowerCase() : '';
    const ai = [...new Set(list.map((x) => (x.used || '').toLowerCase()).filter((f) => AI_FONTS.includes(f) && !brandFont.includes(f) && !lookFonts.includes(f)))];
    const SYSTEM = ['-apple-system', 'blinkmacsystemfont', 'system-ui', 'ui-sans-serif', 'ui-serif', 'ui-monospace', 'ui-rounded', 'sf pro display', 'sf pro text', 'new york', 'segoe ui', 'roboto', 'helvetica neue', 'helvetica', 'arial', 'sans-serif', 'serif', 'monospace', 'times new roman', 'georgia', 'menlo', 'consolas'];
    const sys = [...new Set(list.map((x) => (x.used || '').toLowerCase()).filter((f) => SYSTEM.includes(f) && !brandFont.includes(f)))];
    const flagged = ai.concat(sys);
    rec(flagged.length ? null : true, `lint SP108: ${flagged.length ? 'default fonts with no brand file asking for them: ' + flagged.join(', ') : 'no default fonts'}`, flagged.length ? (sys.length ? 'the system stack (' + sys.join(', ') + ') is the browser default, not a choice. ' : '') + (ai.length ? ai.join(', ') + ' are where generated design lands by default. ' : '') + 'Choose a face for this brief (taste.md), load it, and name it in brand.json' : '');
    // SP109: text too small to read in a video. Only text inside a stage with a fixed size (Sandpaper.create size),
    // measured in that stage's pixels against 2.5% of its short side (27 px at 1920 x 1080 or 1080 x 1920)
    if (sizes.size) {
      const small = smallOf(sizes);
      const side = [...sizes.values()][0][1], min = Math.ceil(0.025 * side);
      rec(small.length ? null : true, `lint SP109: ${small.length ? 'small text in a video: ' + nameSmall(small) : 'no text under ' + min + ' px'}`, small.length ? `under 2.5% of the stage's short side (${min} px on ${side}) blurs away in a compressed video and on a phone. Give it at least that size, or cut it` : '');
    }
    // SP110: a glow or shadow on an element that also masks or clips itself, so the glow ends in a hard edge
    const cut = [...glows.values()];
    rec(cut.length ? null : true, `lint SP110: ${cut.length ? 'glow cut by a mask: ' + cut.slice(0, 4).map((g) => `${g[0]} (${g[1]} under ${g[2]})`).join(', ') + (cut.length > 4 ? ` and ${cut.length - 4} more` : '') : 'no glow cut by a mask'}`, cut.length ? 'the mask or clip cuts the glow off at the element\'s box, leaving a hard-edged rectangle. Put the glow on a wrapper outside the mask, or on a separate layer' : '');
    // SP111: faint text, under 1.5:1 against its ground
    const fa = [...faint].sort((a, b) => a[1] - b[1]);
    rec(fa.length ? null : true, `lint SP111: ${fa.length ? 'faint text: ' + fa.slice(0, 4).map(([k, cr]) => `${k} at ${cr.toFixed(2)}:1`).join(', ') + (fa.length > 4 ? ` and ${fa.length - 4} more` : '') : 'no text under 1.5:1 against its ground'}`, fa.length ? 'it can hardly be seen against what is behind it. Even giant type set back behind a subject needs about 1.5:1; reading text needs far more' : '');
    // SP112: text or controls on top of each other at phone size (390 x 844)
    const cr = [...crowd.values()];
    rec(cr.length ? null : true, `lint SP112: ${cr.length ? 'crowded at phone size: ' + cr.slice(0, 3).map((a) => `${a[0]} on ${a[1]}`).join('; ') + (cr.length > 3 ? ` and ${cr.length - 3} more` : '') : 'nothing crowded at phone size'}`, cr.length ? 'at 390 x 844 these sit on top of each other. Move one, or give the phone layout its own place for it' : '');
    // SP113: touch targets under 44 px tall at phone size
    const tg = [...targets].filter(([, h]) => h < 43.5).sort((a, b) => a[1] - b[1]);
    rec(tg.length ? null : true, `lint SP113: ${tg.length ? 'small touch targets: ' + tg.slice(0, 4).map(([k, h]) => `${k} at ${Math.round(h)} px tall`).join(', ') + (tg.length > 4 ? ` and ${tg.length - 4} more` : '') : 'every touch target is at least 44 px tall'}`, tg.length ? 'at 390 x 844, under 44 px is hard to hit with a thumb. Make the box at least 44 px tall (padding, or a min-height), even when the text stays small' : '');
    // SP114: a see-through layer laid over a subject
    // in a scene, a set of lights counts when it sits on a surface at two or more of the five times, and for 30% or more
    // of the times one of its lights was in view (dust through the whole depth touches a surface now and then, a glow laid
    // on a fibre all the time)
    const on3 = [...lights.values()].filter((l) => l.times.length >= (d ? 2 : 1) && l.on >= 0.3 * l.vis);
    const ov = [...over.values()].map((a) => `${a[0]} (${a[2]}) over ${a[1]}`);
    if (on3.length) {
      const sum = (k) => on3.reduce((n, l) => n + l[k], 0), kinds = [...new Set(on3.flatMap((l) => [...l.kinds]))], times = [...new Set(on3.flatMap((l) => l.times))].sort((a, b) => a - b);
      const add = on3.every((l) => /additive/.test(l.what));
      ov.unshift(`in the 3D scene, ${on3.length > 1 ? on3.length + ' sets of ' : ''}${add ? 'added lights' : 'see-through shapes'} sit on the surface of ${kinds.map((k) => /^[aeiou]/.test(k) ? 'an ' + k : 'a ' + k).join(' or ')} thing (${sum('on')} of the ${sum('vis')} seen at ${times.map((t) => t.toFixed(1) + 's').join(', ')})`);
    }
    rec(ov.length ? null : true, `lint SP114: ${ov.length ? 'see-through layer over a subject: ' + ov.slice(0, 3).join('; ') + (ov.length > 3 ? ` and ${ov.length - 3} more` : '') : 'nothing see-through laid over a subject'}`, ov.length ? 'a glow or faded shape on top of a thing reads as pasted on. Make the light part of the thing\'s own surface: S.innerLight on its material in a 3D scene; in the page, the element\'s own background, gradient or mask, not a layer above it' : '');
  }

  return { flow, concepts, lint };
}
