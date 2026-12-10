/* Sandpaper finish kit for DOM pages: grain, vignette and light leaks as overlays. Load after sandpaper.js.
 *
 * The Shader and Scene engines apply the look's finishing inside the canvas. Use this when the stage
 * is DOM (Layers, Frames), or to grade DOM and canvas together as one picture.
 * Finishing is what makes a frame look photographed: subtle, alive (grain changes every frame),
 * and blended like light (screen and soft-light), never a flat tint.
 *
 *   Sandpaper.finish(sp);                                    // amounts come from the look
 *   Sandpaper.finish(sp, { grain: 0.06, vignette: 0.3, leak: 0.25 });
 */
(function (root) {
  'use strict';
  const SP = root.Sandpaper; if (!SP) throw new Error('Load sandpaper.js before finish.js');
  const doc = root.document;
  let tile = null;
  // one 160 px tile of brightness noise, built once from a fixed seed
  function grainTile() {
    if (tile) return tile;
    const n = 160, c = doc.createElement('canvas'); c.width = c.height = n;
    const g = c.getContext('2d'), img = g.createImageData(n, n), r = SP.rand(7);
    for (let i = 0; i < n * n; i++) { const v = 128 + (r() + r() - 1) * 110; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0); return (tile = c.toDataURL('image/png'));
  }
  SP.finish = function (sp, o = {}) {
    // Each overlay is a direct child of the stage. A wrapper with its own z-index would be a stacking
    // context, and blend modes inside one blend with nothing: the grain would turn into a grey wash.
    const els = [];
    const layer = (css) => { const d = doc.createElement('div'); d.className = 'sp-finish'; d.setAttribute('aria-hidden', 'true'); d.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:4;' + css; sp.el.appendChild(d); els.push(d); return d; };
    const leakA = layer('inset:-30%;mix-blend-mode:screen'), leakB = layer('inset:-30%;mix-blend-mode:screen');
    const vig = layer(''), grain = layer('inset:-160px;mix-blend-mode:soft-light');
    const amt = () => Object.assign({}, sp.look.post, o);
    function style() {
      const a = amt(), warm = `color-mix(in srgb, ${sp.look.accent} 30%, #ff9d47)`;
      vig.style.background = a.vignette > 0 ? `radial-gradient(ellipse 75% 70% at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,${(a.vignette * 0.9).toFixed(3)}) 115%)` : 'none';
      const px = 160 / Math.max(1, Math.round(sp.dpr));                           // one grain per device pixel: fine, never blocky
      grain.style.backgroundImage = a.grain > 0 ? `url(${grainTile()})` : 'none'; grain.style.backgroundSize = `${px}px ${px}px`; grain.style.opacity = Math.min(1, a.grain * 9).toFixed(3);
      leakA.style.background = a.leak > 0 ? `radial-gradient(ellipse 34% 42% at 22% 30%, ${warm}, transparent 70%)` : 'none';
      leakB.style.background = a.leak > 0 ? `radial-gradient(ellipse 30% 38% at 80% 74%, color-mix(in srgb, ${warm} 70%, #ff4d2e), transparent 70%)` : 'none';
      if (!(a.leak > 0)) leakA.style.opacity = leakB.style.opacity = '0';
    }
    style(); sp.on('look', style); sp.on('resize', style);
    sp.update((t) => {
      const a = amt();
      if (a.grain > 0) { const f = Math.floor(t * (sp.fps % 24 ? Math.max(12, sp.fps / 2) : 24) + 1e-6), r = SP.rand(f + 1); grain.style.transform = `translate(${Math.round(r() * 160)}px,${Math.round(r() * 160)}px)`; }   // a new grain about 24 times a second, at a rate that divides the frame rate so the cadence is even
      if (a.leak > 0) {
        const k = a.leak * 1.6, u = sp.duration ? (t / sp.duration) * Math.PI * 2 : t * 0.5;      // whole cycles per loop, so a loop has no seam
        leakA.style.opacity = (k * (0.55 + 0.45 * Math.sin(u * 2))).toFixed(3); leakA.style.transform = `translate(${(Math.sin(u) * 4).toFixed(2)}%,${(Math.cos(u) * 5).toFixed(2)}%)`;
        leakB.style.opacity = (k * (0.5 + 0.5 * Math.sin(u * 2 + 2))).toFixed(3); leakB.style.transform = `translate(${(Math.cos(u) * 4).toFixed(2)}%,${(Math.sin(u) * 4).toFixed(2)}%)`;
      }
    });
    // set({ grain: 0 }) changes amounts live; set({ grain: null }) puts one back to the look's own
    return { els, set(n) { for (const k in n) { if (n[k] == null) delete o[k]; else o[k] = n[k]; } style(); sp.invalidate(); }, remove() { els.forEach((e) => e.remove()); } };
  };
})(typeof window !== 'undefined' ? window : globalThis);
