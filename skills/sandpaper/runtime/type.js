/* Sandpaper type kit: titles that arrive the way a keynote's do. Load after sandpaper.js.
 *
 * Every reveal is a function of sp.t, so it scrubs with scroll and renders to video frame for frame.
 * Text stays real text: the element gets an aria-label and the pieces are hidden from screen readers.
 *
 *   Sandpaper.type.reveal(sp, 'h1', { kind: 'keynote', at: 0.3 });
 *   Only transform and opacity are ever animated.
 *   kinds:  keynote  each letter sharpens out of a blur while it rises and the tracking closes
 *           rise     words slide up as they fade in
 *           mask     each line slides up from behind its own baseline, like a slot
 *           fade     a plain staggered fade
 *   options: at (seconds), dur (per piece), each (stagger), out (seconds: when it leaves), by ('chars' | 'words' | 'lines')
 *            clock: 'elapsed' (default: plays once, even when the stage loops) or 't' (replays with every loop)
 */
(function (root) {
  'use strict';
  const SP = root.Sandpaper; if (!SP) throw new Error('Load sandpaper.js before type.js');
  const doc = root.document, span = (cls, text) => { const s = doc.createElement('span'); s.className = cls; if (text != null) s.textContent = text; s.style.display = 'inline-block'; return s; };

  // split(el, by): wraps words (and letters) in spans without changing how the text wraps
  function split(el, by = 'chars') {
    if (el._sp) return el._sp[by] || el._sp.words;
    // the label a screen reader hears: the words as written, with a line break read as a space
    const read = (node) => [...node.childNodes].map((n) => (n.nodeType === 3 ? n.textContent : n.nodeType === 1 ? (n.tagName === 'BR' ? ' ' : read(n)) : '')).join('');
    el.setAttribute('aria-label', read(el).replace(/\s+/g, ' ').trim());
    const words = [], chars = [];
    const walk = (node) => {
      for (const n of [...node.childNodes]) {
        if (n.nodeType === 3) {
          const frag = doc.createDocumentFragment();
          for (const part of n.textContent.split(/(\s+)/)) {
            if (!part) continue;
            if (/^\s+$/.test(part)) { frag.appendChild(doc.createTextNode(' ')); continue; }
            const w = span('sp-word'); w.setAttribute('aria-hidden', 'true'); w.style.whiteSpace = 'nowrap';
            for (const ch of Array.from(part)) { const c = span('sp-char', ch); w.appendChild(c); chars.push(c); }
            words.push(w); frag.appendChild(w);
          }
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      }
    };
    walk(el);
    // lines: group words by where they landed, then give each line a clipping box
    const lines = []; let top = null, cur = null;
    for (const w of words) { const y = w.offsetTop; if (top === null || Math.abs(y - top) > 4) { top = y; cur = []; lines.push(cur); } cur.push(w); }
    el._sp = { chars, words, lines };
    return el._sp[by] || words;
  }

  // Every entrance animates transform and opacity only, so the graphics card does the work and frames
  // never hitch. The keynote "sharpens out of a blur" by cross-fading a soft copy of each letter (blurred
  // once, never re-blurred) into the sharp one; its tracking closes by sliding the letters, not by
  // changing letter-spacing; the mask slides each word up inside its own clipped window.
  function soften(chars) {                          // give each letter a sharp face and a pre-blurred twin
    for (const c of chars) {
      if (c._soft) continue;
      const sharp = span('sp-sharp', c.textContent), soft = span('sp-soft', c.textContent);
      soft.style.cssText = 'display:block;position:absolute;left:0;top:0;filter:blur(.14em);opacity:0;pointer-events:none;-webkit-user-select:none;user-select:none';
      c.textContent = ''; c.style.position = 'relative'; c.appendChild(sharp); c.appendChild(soft); c._sharp = sharp; c._soft = soft;
    }
  }
  function windows(words) {                         // wrap each word in a window that clips it, with room for descenders
    for (const w of words) {
      if (w._win) continue;
      const win = span('sp-win'); win.style.cssText = 'display:inline-block;overflow:hidden;vertical-align:bottom;padding:.12em .04em .2em;margin:-.12em -.04em -.2em';
      w.parentNode.insertBefore(win, w); win.appendChild(w); w._win = win;
    }
  }
  function reveal(sp, target, o = {}) {
    const els = typeof target === 'string' ? [...sp.el.querySelectorAll(target)] : target.length != null ? [...target] : [target];
    const kind = o.kind || 'keynote', at = o.at || 0, E = SP.ease;
    const by = o.by || (kind === 'keynote' ? 'chars' : kind === 'mask' ? 'lines' : 'words');
    const dur = o.dur != null ? o.dur : kind === 'keynote' ? 0.75 : 0.9, each = o.each != null ? o.each : by === 'chars' ? 0.028 : by === 'words' ? 0.06 : 0.11;
    const groups = els.map((el) => {
      const pieces = split(el, by), g = { el, pieces, last: -1, spread: null };
      if (kind === 'keynote' && by === 'chars') {
        soften(pieces);
        // how far along its own line each letter sits, from -0.5 to 0.5 letters either side of the middle
        g.spread = new Map();
        for (const line of el._sp.lines) { const cs = line.flatMap((w) => [...w.children]); cs.forEach((c, i) => g.spread.set(c, i - (cs.length - 1) / 2)); }
      }
      if (kind === 'mask') windows(el._sp.words);
      return g;
    });
    const tf = (n, x, y) => { n.style.transform = Math.abs(x) + Math.abs(y) < 0.01 ? '' : `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`; };
    const op = (n, v) => { n.style.opacity = v >= 0.999 ? '' : v.toFixed(3); };
    sp.update((tt) => {
      const t = o.clock === 't' ? tt : sp.elapsed;
      for (const g of groups) {
        const n = g.pieces.length, total = dur + each * (n - 1);
        const leaving = o.out != null && t >= o.out;
        const stamp = leaving ? t : Math.min(t, at + total + 0.05);
        if (stamp === g.last) continue; g.last = stamp;                           // nothing to do once it has landed
        const size = parseFloat(getComputedStyle(g.el).fontSize) || 48;
        const all = E.enter(SP.clamp((t - at) / total));
        for (let i = 0; i < n; i++) {
          let p = E.enter(SP.clamp((t - at - i * each) / dur));
          if (leaving) p *= 1 - E.exit(SP.clamp((t - o.out - i * each * 0.5) / (dur * 0.6)));   // exits are quicker than entrances
          const nodes = Array.isArray(g.pieces[i]) ? g.pieces[i] : [g.pieces[i]];
          for (const node of nodes) {
            if (kind === 'keynote') {
              tf(node, g.spread ? (1 - all) * size * 0.08 * g.spread.get(node) : 0, (1 - p) * size * 0.16);
              if (node._soft) { op(node._sharp, SP.smoothstep(0.3, 1, p)); node._soft.style.opacity = (SP.clamp(p * 3) * (1 - SP.smoothstep(0.35, 1, p))).toFixed(3); }
              else op(node, p);
            }
            else if (kind === 'rise') { tf(node, 0, (1 - p) * size * 0.5); op(node, p); }
            else if (kind === 'mask') {
              // Text can only be drawn on whole pixels, so a slide that creeps to a stop shows as stop-start steps.
              // This one never creeps: it eases out, but keeps at least 75 px a second until the moment it lands,
              // and it moves in whole device pixels so the letters are sharp on every frame. The same holds for the
              // first frames of an exit. The start is 1.5 em down, far enough to hide tall letters in a tight line box.
              const D = size * 1.5, k = Math.min(0.6, (75 * dur) / D), px = root.devicePixelRatio || 1;
              const u = SP.clamp((t - at - i * each) / dur), x = leaving ? SP.clamp((t - o.out - i * each * 0.5) / (dur * 0.6)) : 0;
              const q = ((1 - k) * (1 - Math.pow(1 - u, 3)) + k * u) * (1 - ((1 - k) * x * x * x + k * x));
              const y = Math.round((1 - q) * D * px) / px;
              node.style.transform = y ? `translateY(${y}px)` : '';
            }
            else op(node, p);
          }
        }
      }
    });
    return groups;
  }

  // glow(el, colour, strength): stacked shadows of growing radius, a white-hot core with a coloured fall-off
  function glow(el, color = 'currentColor', k = 1) {
    el.style.textShadow = [2, 8, 24, 64].map((r, i) => `0 0 ${r * k}px color-mix(in srgb, ${color} ${[90, 70, 45, 25][i]}%, transparent)`).join(', ');
  }
  SP.type = { split, reveal, glow };
})(typeof window !== 'undefined' ? window : globalThis);
