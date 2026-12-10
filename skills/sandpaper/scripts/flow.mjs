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
 *                                  Writes <page>-flow/flow.json, and a sheet of the frames around each pixel finding.
 *   concepts a.html b.html c.html  the same moments of 2 to 6 concept pages, one row per concept, in one sheet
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

export function makeFlow(ctx) {
  const { openPage, peekSize, parseSize, pageArg, opt, num, has, log, rel, die, argv, ffmpegOk, SKILL } = ctx;
  const fmtT = (i, fps, from = 0) => (from + i / fps).toFixed(2) + 's';

  // ------------------------------------------------------------------ the in-page probe
  // Elements that carry their own text, plus images and svgs. Ids live in a WeakMap, so the page is not changed.
  const PROBE = `(() => {
    const S = window.__spf || (window.__spf = { ids: new WeakMap(), n: 0 });
    const W = innerWidth, H = innerHeight, rows = [], labels = {};
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
    let count = 0;
    for (let e = walk.currentNode; e && count < 500; e = walk.nextNode()) {
      const tag = e.tagName.toUpperCase();
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'CANVAS' || tag === 'NOSCRIPT' || tag === 'TEMPLATE') continue;
      if (e.ownerSVGElement) continue;
      const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!own && tag !== 'IMG' && tag !== 'SVG' && tag !== 'VIDEO') continue;
      count++;
      const r = e.getBoundingClientRect();
      if (r.width < 3 || r.height < 3 || r.right < 0 || r.bottom < 0 || r.left > W || r.top > H) continue;
      let op = 1, blur = 0, tf = 0, depth = 0, sc = 1, tx = 0, ty = 0;
      for (let a = e; a && a.nodeType === 1; a = a.parentElement) {
        const cs = getComputedStyle(a);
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
      rows.push([id, +r.x.toFixed(3), +r.y.toFixed(3), +r.width.toFixed(3), +r.height.toFixed(3), +op.toFixed(4), blur, tf, depth, +sc.toFixed(4), fs, +tx.toFixed(3), +ty.toFixed(3)]);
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
    const SW = 320, scale = SW / W;
    const name = path.basename(html, path.extname(html));
    const out = path.resolve(opt('--out', path.join(path.dirname(html), name + '-flow')));
    fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });

    log(`Reading ${n} frames of ${rel(html)} at ${fps} fps (${W}x${H})...`);
    const frames = [], shots = [], labels = {}, changed = [], cover = []; let dpr = 1, last = Date.now();
    for (let i = 0; i < n; i++) {
      await p.seek(from + i / fps);
      const pr = await p.b.evaluate(PROBE);
      if (i % 3 === 0 || i === n - 1) for (const c of await p.b.evaluate(PROPS)) changed.push([i, ...c]);
      if (i % Math.max(1, Math.round(fps / 4)) === 0) cover.push([i, await p.b.evaluate(COVER)]);
      dpr = pr.dpr; Object.assign(labels, pr.labels);
      frames.push(new Map(pr.rows.map((r) => [r[0], r])));
      const shot = await p.b.page('Page.captureScreenshot', { format: 'jpeg', quality: 92, optimizeForSpeed: true, clip: { x: 0, y: 0, width: W, height: H, scale } });
      shots.push(Buffer.from(shot.data, 'base64'));
      if (Date.now() - last > 4000) { last = Date.now(); log(`  frame ${i + 1}/${n}`); }
    }
    // The small copies are for finding candidates. At 320 px wide Chrome snaps text to whole pixels, so a slow text
    // move can look like a repeat there. Every candidate is re-captured here at the render's own scale (2x, scaled
    // down, as render does) and judged on those frames, which are what the video shows.
    const ss = W * H <= 2304000 ? 2 : 1;
    const confirm = async (idxs) => {
      const want = [...new Set(idxs)].filter((k) => k >= 0 && k < n).sort((a, b) => a - b), pngs = [];
      for (const k of want) { await p.seek(from + k / fps); const s = await p.b.page('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: W, height: H, scale: ss } }); pngs.push(Buffer.from(s.data, 'base64')); }
      const raw = await grey(pngs, 'png', `scale=${W}:${H}:flags=area,format=gray`);
      return new Map(want.map((k, j) => [k, raw.subarray(j * W * H, (j + 1) * W * H)]));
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
    const px = await analysePixels(shots, fps, from, n, out, add, fail, look, html, confirm);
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
  async function analysePixels(shots, fps, from, n, out, add, fail, look, html, confirm) {
    const AW = 128;
    const meta = await grey(shots, 'jpeg', `scale=${AW}:-2:flags=area,format=gray`);
    const size = Math.floor(meta.length / n), F = (i) => meta.subarray(i * size, (i + 1) * size);
    const D = (a, b) => { const x = F(a), y = F(b); let s = 0; for (let k = 0; k < size; k++) s += Math.abs(x[k] - y[k]); return s / size; };
    const E = new Array(n).fill(0); for (let i = 1; i < n; i++) E[i] = D(i - 1, i);
    const sorted = E.slice(1).sort((a, b) => a - b), q = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] || 0;
    // Same time, same pixels: a page that is not changing differs by 0, so stutters and flashes use fixed thresholds.
    // floor (the quietest tenth) only sizes the looser checks; in a piece that moves throughout it is ordinary motion.
    const floor = q(0.1), med = q(0.5), M = 0.12, M2 = 0.8;
    const marks = [], reps = [];
    for (let i = 2; i < n - 1; i++) {
      const nb = Math.min(E[i - 1], E[i + 1]);
      // the picture must carry on, not come back: at a turn-around the frame before and the frame after match
      if (nb > M && E[i] < 0.2 * nb && D(i - 2, i + 1) > 0.5 * (E[i - 1] + E[i + 1])) reps.push(i);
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
      for (const i of cand) {
        const c = vis(full, i - 1, i), around = [vis(full, i - 3, i - 2), vis(full, i - 2, i - 1), vis(full, i, i + 1), vis(full, i + 1, i + 2)].sort((a, b) => a - b), m = (around[1] + around[2]) / 2;
        if (c >= 200 && c > 5 * m) { add(look, 'hard change: the picture jumps in one frame', i, `a cut, or something popping in without an entrance (${c} pixels change, against about ${Math.round(m)} on the frames around it). Fine if it is a cut`); marks.push(i); }
      }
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
    const out = path.resolve(opt('--out', path.join(path.dirname(path.dirname(pages[0])), 'concepts.jpg')));
    const tmp = fs.mkdtempSync(path.join(path.dirname(out), '.concepts-'));
    const TW = W >= H ? 480 : 270; let k = 0;
    for (const pg of pages) {
      const p = await openPage(pg, W, H, 1);
      const dur = p.info.duration || 0;
      const times = at ? at.split(',').map(Number) : fracs.map((f) => (dur ? +(f * dur).toFixed(3) : 0));
      for (const t of times) {
        await p.seek(t);
        const s = await p.b.page('Page.captureScreenshot', { format: 'jpeg', quality: 92, clip: { x: 0, y: 0, width: W, height: H, scale: TW / W } });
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
    const d = p.info.duration || 0, seen = new Map(); let lookFonts = '';
    for (const t of d ? [d * 0.5, d * 0.95] : [0]) {
      await p.seek(t);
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
      for (const x of r.out) { const k = x.first + '|' + x.used + '|' + x.faux; if (!seen.has(k)) seen.set(k, x); }
    }
    p.done();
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
  }

  return { flow, concepts, lint };
}
