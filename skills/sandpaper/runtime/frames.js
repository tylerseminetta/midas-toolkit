/* Sandpaper Frames engine: scrub a frame sequence with scroll or time. Load after sandpaper.js.
 *
 * The move behind the best product pages: render the heavy picture offline at full quality, then
 * play the frames back live, where every device can keep up. Make the frames with
 *   node scripts/sandpaper.mjs scrub page.html --frames 120      (from any Sandpaper page)
 *   node scripts/sandpaper.mjs scrub clip.mp4 --frames 120       (from any video, AI made or shot)
 * and point this at the manifest it writes:
 *
 *   const sp = Sandpaper.create({ el: '#stage', drive: 'scroll', duration: 6 });   // inside a tall .sp-pin
 *   Sandpaper.frames(sp, { manifest: 'hero-scrub/manifest.json' });
 *
 * Built around where frame sequences break on phones:
 *   weight    phones get the smaller set and every other frame; frames load coarse to fine, so any
 *             scroll position has a picture straight away and detail fills in
 *   memory    only frames near the playhead stay decoded (iOS Safari dies around 20 big decoded
 *             images); the rest wait as compressed bytes
 *   sharpness the canvas is sized in device pixels and frames are drawn "cover" with no stretch
 *   motion    with reduced motion on, one still is loaded and nothing else
 */
(function (root) {
  'use strict';
  const SP = root.Sandpaper; if (!SP) throw new Error('Load sandpaper.js before frames.js');
  const doc = root.document;

  SP.frames = function (sp, o = {}) {
    const canvas = doc.createElement('canvas'); canvas.className = 'sp-canvas'; sp.el.prepend(canvas);
    const ctx = canvas.getContext('2d', { alpha: !!o.alpha || (o.fit != null && o.fit !== 'cover') });   // anything but plain cover can leave part of the stage showing
    const F = { canvas, count: 0, loaded: 0, ready: false, index: -1 };
    let m = null, base = '', urls = [], step = 1, blobs = [], bitmaps = new Map(), decoding = new Map(), maxDecoded = 24, want = 0;
    const phone = sp.tier <= 2 && root.matchMedia && root.matchMedia('(pointer:coarse)').matches;
    const url = (pattern, i) => base + pattern.replace(/%0(\d)d/, (_, n) => String(i + 1).padStart(Number(n), '0'));

    async function init() {
      m = o.manifest && typeof o.manifest === 'string' ? await fetch(o.manifest).then((r) => r.json()) : Object.assign({}, o.manifest || o);
      if (typeof o.manifest === 'string') base = o.manifest.replace(/[^/]*$/, '');
      const set = phone && m.mobile ? m.mobile : m;
      step = o.step || (phone && m.count > 60 ? 2 : 1);                           // every other frame on phones
      // a manifest lists its frames by pattern (f_%04d.webp) or outright (frames: [...], which is how `bundle --inline-frames` packs them into the page)
      urls = []; for (let i = 0; i < m.count; i += step) urls.push(set.frames ? set.frames[i] : url(set.pattern, i));
      F.count = urls.length; F.width = set.width || m.width; F.height = set.height || m.height;
      // keep decoded frames inside a memory budget: about 96 MB on phones, 384 MB elsewhere
      maxDecoded = Math.max(6, Math.min(F.count, Math.floor((phone || sp.tier <= 1 ? 96e6 : 384e6) / (F.width * F.height * 4))));
      if (m.poster && !sp.rendering && !sp.el.querySelector('.sp-poster')) { const p = doc.createElement('div'); p.className = 'sp-poster'; p.style.backgroundImage = `url("${m.poster.startsWith('data:') ? m.poster : base + m.poster}")`; p.style.backgroundSize = o.fit === 'contain' ? 'contain' : 'cover'; sp.el.prepend(p); }
      want = target();
      await get(want);                                                           // the first picture, before the stage goes live
      F.ready = true;
      if (!sp.reduced && !sp.rendering) loadRest();
    }
    const target = () => Math.round(SP.clamp(o.progress ? o.progress(sp) : sp.progress) * (F.count - 1));

    const inline = (u) => { const k = u.indexOf(','), bin = atob(u.slice(k + 1)), a = new Uint8Array(bin.length); for (let j = 0; j < bin.length; j++) a[j] = bin.charCodeAt(j); return new Blob([a], { type: u.slice(5, u.indexOf(';')) }); };
    function fetchBlob(i) { if (!blobs[i] && urls[i].startsWith('data:')) { F.loaded++; return (blobs[i] = Promise.resolve(inline(urls[i]))); } return blobs[i] || (blobs[i] = fetch(urls[i]).then((r) => { if (!r.ok) throw new Error('frame ' + urls[i] + ' ' + r.status); return r.blob(); }).then((b) => { F.loaded++; return b; })); }
    // decode frame i (if it is not already), evicting the decoded frame farthest from the playhead when over budget
    function get(i) {
      if (bitmaps.has(i)) return Promise.resolve(bitmaps.get(i));
      if (decoding.has(i)) return decoding.get(i);
      const p = fetchBlob(i).then((b) => createImageBitmap(b)).then((bmp) => {
        decoding.delete(i); bitmaps.set(i, bmp);
        while (bitmaps.size > maxDecoded) { let far = -1, d = -1; for (const k of bitmaps.keys()) { const dk = Math.abs(k - want); if (dk > d) { d = dk; far = k; } } if (far === i) break; bitmaps.get(far).close(); bitmaps.delete(far); }
        sp.invalidate(); return bmp;
      }).catch((e) => { decoding.delete(i); console.error('Sandpaper frames: ' + e.message); return null; });
      decoding.set(i, p); return p;
    }
    // fetch order: every 16th frame, then 8th, 4th, 2nd, then the rest. Six at a time.
    async function loadRest() {
      const order = [], seen = new Set();
      for (let s = 16; s >= 1; s = s >> 1) for (let i = 0; i < F.count; i += s) if (!seen.has(i)) { seen.add(i); order.push(i); }
      let next = 0;
      const worker = async () => { while (next < order.length) { const i = order[next++]; try { await fetchBlob(i); } catch (e) { /* reported when drawn */ } } };
      await Promise.all(Array.from({ length: 6 }, worker));
      F.complete = true; sp.emit('frames', F);
    }
    function nearest(i) { if (bitmaps.has(i)) return i; for (let d = 1; d < F.count; d++) { if (bitmaps.has(i - d)) return i - d; if (bitmaps.has(i + d)) return i + d; } return -1; }

    sp._wait(init().catch((e) => { console.error(e); sp.fail('the frame set did not load'); }));
    sp._seekWait = async () => { if (F.ready) { want = target(); await get(want); } };    // the renderer waits for the exact frame
    sp._draw(() => {
      if (!F.ready || sp.tier === 0) return;
      const [w, h] = sp.pixels();
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      want = target();
      if (!bitmaps.has(want)) get(want);
      if (!sp.reduced && !sp.rendering) for (let d = 1; d <= 5; d++) { if (want + d < F.count && blobs[want + d]) get(want + d); if (want - d >= 0 && blobs[want - d]) get(want - d); }   // keep 5 either side warm
      const i = nearest(want); if (i < 0) return;
      // fit: 'cover' (default) fills the stage, 'contain' shows the whole frame, a number is that many times
      // 'contain' (1.8 on an upright phone shows the middle of a wide frame at a useful size). It can be a
      // function of sp, to choose by the stage's shape. When the frame does not fill the stage its open
      // edges are feathered into the stage colour, so it never reads as a letterboxed video.
      const bmp = bitmaps.get(i), fit = typeof o.fit === 'function' ? o.fit(sp) : o.fit;
      const sc = Math.min(w / bmp.width, h / bmp.height), sv = Math.max(w / bmp.width, h / bmp.height);
      const s = typeof fit === 'number' ? Math.min(sv, sc * fit) : fit === 'contain' ? sc : sv, cover = s >= sv - 1e-6;
      const dw = Math.round(bmp.width * s), dh = Math.round(bmp.height * s);
      const x = Math.round((w - dw) * (o.anchorX != null ? o.anchorX : 0.5)), y = Math.round((h - dh) * (o.anchorY != null ? o.anchorY : 0.5));
      if (!cover) ctx.clearRect(0, 0, w, h);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bmp, x, y, dw, dh);
      const f = o.feather != null ? o.feather : 0.16;
      if (!cover && f > 0) {
        ctx.globalCompositeOperation = 'destination-out';
        const fade = (x0, y0, x1, y1, rx, ry, rw, rh) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(rx, ry, rw, rh); };
        if (dh < h) { const e = Math.round(dh * f); fade(0, y, 0, y + e, 0, y, w, e); fade(0, y + dh, 0, y + dh - e, 0, y + dh - e, w, e); }
        if (dw < w) { const e = Math.round(dw * f); fade(x, 0, x + e, 0, x, 0, e, h); fade(x + dw, 0, x + dw - e, 0, x + dw - e, 0, e, h); }
        ctx.globalCompositeOperation = 'source-over';
      }
      F.index = i;
    });
    return F;
  };
})(typeof window !== 'undefined' ? window : globalThis);
