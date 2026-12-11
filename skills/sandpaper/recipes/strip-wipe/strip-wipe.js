/* Sandpaper recipe: strip wipe. Load after sandpaper.js.
 *
 * Two ways to change from one scene to the next, taken from 2025 award-winning sites, where the
 * change of scene is itself the transition:
 *
 *   turn   the picture splits into vertical slats that turn like blinds, with the next scene on their backs
 *   bars   solid bars rise one after another to cover the picture, then keep going up to uncover the next scene
 *
 * Only transform and opacity move, and every frame is a pure function of t, so the same code
 * plays live, scrubs with scroll (drive: 'scroll') and renders to video frame for frame.
 *
 *   const w = Sandpaper.stripWipe(sp, { from: '.scene.a', to: '.scene.b', kind: 'turn', at: 2.6 });
 *   w.end       when the last strip lands (seconds)
 *   w.covered   bars only: the moment the old scene is fully hidden
 *
 * Options
 *   from, to   the two scenes: elements or selectors, both absolutely filling the same parent
 *   kind       'turn' (default) or 'bars'
 *   at         start time in seconds
 *   count      number of strips: 8 for turn, 6 for bars
 *   dur        seconds per strip: 0.8 for turn, 0.5 for a bar to rise (it leaves in 70% of that)
 *   each       stagger between strips: 0.055 for turn, 0.06 for bars
 *   order      'left' (default), 'right', 'center', 'edges' or 'random' (seeded by `seed`)
 *   pose       (root, t) => {}: re-applies your scene's own motion inside the slat copies, so the
 *              picture keeps moving while it turns. Query inside `root`, never the whole document
 *   color      bars: their colour (default the look's accent)
 *   dir        bars: 'up' (default) or 'down'
 *   gap        bars: seconds to hold full cover before they leave (default 0.08)
 *   back       turn: what shows between turning slats (default a near black)
 *   depth      turn: px a slat lifts toward you at the middle of its turn (default 60)
 *   perspective  turn: camera distance in px (default 1.6 stage widths; keep it longer than your widest scene)
 *   shade      turn: how dark a face gets as it turns away from the light, 0 to 1 (default 0.45)
 *   clock      't' (default: replays with every loop) or 'elapsed' (plays once)
 *
 * The wipe owns the opacity of both scenes (and marks the hidden one inert). Chain wipes by passing
 * one wipe's `to` as the next one's `from`, and create them in time order. To loop, end on a wipe
 * back to the first scene that lands before the loop does.
 * Style scenes with classes. Slat copies are clones: ids and data-depth are copied but never move.
 */
(function (root) {
  'use strict';
  const SP = root.Sandpaper; if (!SP) throw new Error('Load sandpaper.js before strip-wipe.js');
  const doc = root.document;
  // Every wipe on the page, so each knows which scenes an earlier wipe already looks after. That lets
  // wipes chain (A to B to C) and close a loop (C back to A) without fighting over a scene's opacity.
  const wipes = [];
  const arrivesBefore = (scene, at) => wipes.some((w) => w.to === scene && w.at < at);   // brought in by an earlier wipe
  const leavesBefore = (scene, at) => wipes.some((w) => w.from === scene && w.at < at);  // shown, then taken away, by an earlier wipe
  const find = (x, within) => (typeof x === 'string' ? (within || doc).querySelector(x) : x);

  // the stagger slot of each strip, starting at 0
  function ranks(n, order, seed) {
    const c = (n - 1) / 2;
    let r = Array.from({ length: n }, (_, i) => (order === 'right' ? n - 1 - i : order === 'center' ? Math.abs(i - c) : order === 'edges' ? c - Math.abs(i - c) : i));
    if (order === 'random') {
      const rnd = SP.rand(seed); r = r.map((_, i) => i);
      for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
    }
    const lo = Math.min(...r); return r.map((v) => v - lo);
  }

  function show(el, on) {
    const v = on ? '' : '0';
    if (el.style.opacity !== v) el.style.opacity = v;
    if (el.inert === on) el.inert = !on;
  }

  SP.stripWipe = function (sp, o = {}) {
    const from = find(o.from, sp.el), to = find(o.to, sp.el);
    if (!from || !to) throw new Error('stripWipe: from and to must both be scenes on the page');
    const stage = find(o.stage) || from.parentElement;
    const kind = o.kind === 'bars' ? 'bars' : 'turn', E = SP.ease;
    const n = Math.max(2, Math.round(o.count || (kind === 'turn' ? 8 : 6)));
    const at = o.at || 0, dur = o.dur != null ? o.dur : kind === 'turn' ? 0.8 : 0.5, each = o.each != null ? o.each : kind === 'turn' ? 0.055 : 0.06;
    const rank = ranks(n, o.order || 'left', o.seed || 7), last = Math.max(...rank);
    // bars: rise, hold full cover, then leave faster than they came (exits take about 70% of the entrance)
    const gap = o.gap != null ? o.gap : 0.08, durOut = dur * 0.7, eachOut = each * 0.7;
    const covered = at + each * last + dur, outAt = covered + gap;
    const end = kind === 'turn' ? at + dur + each * last : outAt + eachOut * last + durOut;
    wipes.push({ from, to, at });

    // the strips live in one layer placed just after the later scene: over both, under anything after them
    // data-tilt tells flow these strips turn in 3D on purpose: the text copies inside them are a picture
    // being turned, not titles landing, so its settle checks leave them alone (jumps are still checked)
    const layer = doc.createElement('div');
    layer.className = 'sp-wipe'; layer.setAttribute('aria-hidden', 'true'); layer.setAttribute('data-tilt', '');
    layer.style.cssText = 'position:absolute;inset:0;pointer-events:none';
    (from.compareDocumentPosition(to) & Node.DOCUMENT_POSITION_FOLLOWING ? to : from).after(layer);

    let built = null;
    function build(W, H) {
      layer.textContent = '';
      const strips = [], copies = [];
      // Each slat holds a full copy of the scene, clipped to the slat. Turned edge-on, that copy reaches
      // about a stage width toward the camera, so the camera must sit further back than that or the
      // projection blows up behind it. 1.6 stage widths clears scenes up to 120% wide.
      if (kind === 'turn') { layer.style.perspective = (o.perspective || Math.round(W * 1.6)) + 'px'; layer.style.background = o.back || '#0b0d10'; }
      for (let i = 0; i < n; i++) {
        const L = Math.round((i * W) / n), R = Math.round(((i + 1) * W) / n);    // whole-pixel edges, so the slats meet with no seam
        const s = doc.createElement('div');
        s.style.cssText = `position:absolute;top:0;height:100%;left:${L}px;width:${R - L + (kind === 'bars' ? 1 : 0)}px`;
        if (kind === 'turn') {
          s.style.transformStyle = 'preserve-3d';
          const face = (scene, back) => {
            const f = doc.createElement('div');
            f.style.cssText = 'position:absolute;inset:0;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden' + (back ? ';transform:rotateY(180deg)' : '');
            const c = scene.cloneNode(true);
            c.inert = true; c.style.opacity = ''; c.style.position = 'absolute';
            c.style.left = -L + 'px'; c.style.top = '0px'; c.style.right = 'auto'; c.style.bottom = 'auto'; c.style.width = W + 'px'; c.style.height = H + 'px';
            const shade = doc.createElement('i');
            shade.style.cssText = 'position:absolute;inset:0;background:#000;opacity:0';
            f.append(c, shade); s.appendChild(f); copies.push(c);
            return shade;
          };
          s._front = face(from, false); s._back = face(to, true);
        } else {
          s.style.background = o.color || 'var(--sp-accent)';
        }
        layer.appendChild(s); strips.push(s);
      }
      built = { W, H, strips, copies };
    }
    function clear() { if (built) { layer.textContent = ''; layer.style.background = ''; built = null; } }

    sp.update((tt) => {
      const t = o.clock === 'elapsed' ? sp.elapsed : tt;
      if (t < at) {                                         // before: the old scene, unless an earlier wipe owns either one
        clear(); if (!leavesBefore(to, at)) show(to, false); if (!arrivesBefore(from, at)) show(from, true); return;
      }
      if (t >= end) { clear(); show(from, false); show(to, true); return; }

      const W = stage.clientWidth, H = stage.clientHeight;
      if (!built || built.W !== W || built.H !== H) build(W, H);

      if (kind === 'turn') {
        show(from, false); show(to, false);                 // the slats carry both pictures while they turn
        if (o.pose) for (const c of built.copies) o.pose(c, t);
        const lift = o.depth != null ? o.depth : 60, dark = o.shade != null ? o.shade : 0.45;
        built.strips.forEach((s, i) => {
          const p = SP.clamp((t - at - rank[i] * each) / dur), a = E.inOut(p) * 180;
          s.style.transform = p <= 0 ? '' : `translateZ(${(Math.sin((a * Math.PI) / 180) * lift).toFixed(2)}px) rotateY(${a.toFixed(3)}deg)`;
          s._front.style.opacity = (dark * SP.clamp(a / 90)).toFixed(3);          // the face turning away loses the light
          s._back.style.opacity = (dark * SP.clamp((180 - a) / 90)).toFixed(3);   // the face turning in gains it
        });
      } else {
        show(from, t < covered); show(to, t >= covered);    // the swap happens under full cover, so it is never seen
        const sign = o.dir === 'down' ? -1 : 1;
        built.strips.forEach((s, i) => {
          const up = SP.clamp((t - at - rank[i] * each) / dur), out = SP.clamp((t - outAt - rank[i] * eachOut) / durOut);
          const y = out > 0 ? -E.exit(out) * 101 : (1 - E.enter(up)) * 101;
          s.style.transform = `translateY(${(sign * y).toFixed(3)}%)`;
        });
      }
    });

    return { at, end, covered: kind === 'bars' ? covered : end, layer };
  };
})(typeof window !== 'undefined' ? window : globalThis);
