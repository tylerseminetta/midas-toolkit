/* Sandpaper export: save a picture (PNG) or the whole timeline (MP4) from the page itself, with no renderer.
 * Load after sandpaper.js. It is for pages people open where no command can run: a Claude.ai page, a shared link.
 *
 *   Sandpaper.exporter(sp, { name: 'neurons' });             // a Save button on the stage, with a small panel
 *   await Sandpaper.savePicture(sp, { name, size: [1920, 1080] });       // or call these from your own buttons
 *   await Sandpaper.saveVideo(sp, { name, size: [1920, 1080], fps: 30, onProgress: (done, total) => {} });
 *
 * How it works. The stage is put at the asked size, stepped through its timeline one frame at a time with sp.seek(t)
 * (the same call the renderer uses, so the file matches the page), and each frame goes to the browser's own H.264
 * encoder (WebCodecs). The frames are then wrapped as an MP4 here, in about a hundred lines, with no library.
 *
 * What it saves is what is drawn on the stage's canvas (Scene, Shader). Words and shapes set in HTML over the canvas are
 * not in the file: a page cannot photograph its own HTML. For those, and for a Layers page, use the renderer.
 *
 * In Claude.ai the frame refuses a download the page starts itself, so saving goes through the page's `downloads`
 * capability (declare it when publishing) and the viewer confirms each save. Anywhere else it is an ordinary download.
 */
(function (root) {
  'use strict';
  const SP = root.Sandpaper; if (!SP) throw new Error('Load sandpaper.js before export.js');
  const doc = root.document;

  // ------------------------------------------------------------------ saving a file
  const WHY = { declined: 'Not saved.', rate_limited: 'Another save is waiting. Try again in a moment.', too_large: 'That file is too large to save here. Try a smaller size.',
    host_unavailable: 'This app can\'t save files. Open the page in a browser to save.', rejected_extension: 'This kind of file can\'t be saved here.' };
  async function save(filename, blob) {
    if (root.claude && root.claude.use) {
      let d = null;
      try { d = await Promise.race([root.claude.use('downloads'), new Promise((r) => root.setTimeout(() => r(null), 8000))]); } catch (e) { d = null; }
      if (!d) return { ok: false, code: 'unavailable', message: 'Saving isn\'t switched on for this page.' };
      try { await d.save({ filename, data: blob }); return { ok: true }; }
      catch (e) { const code = (e && e.code) || 'unavailable'; return { ok: false, code, message: WHY[code] || 'Saving isn\'t available in this view.' }; }
    }
    const a = doc.createElement('a'), url = URL.createObjectURL(blob);                    // a plain page: an ordinary download
    a.href = url; a.download = filename; a.style.display = 'none'; doc.body.appendChild(a); a.click(); a.remove();
    root.setTimeout(() => URL.revokeObjectURL(url), 60000);
    return { ok: true };
  }

  // ------------------------------------------------------------------ the stage at an exact size
  // The stage is laid out at W x H (so a scene that answers to its shape, wide or tall, does so), drawn at one canvas
  // pixel per unit, and put back afterwards. A stage with a fixed size keeps its shape and only its density changes.
  async function atSize(sp, size, fn) {
    const el = sp.el, own = el.querySelectorAll('canvas.sp-canvas'), canvases = [...(own.length ? own : el.querySelectorAll('canvas'))].slice(0, own.length || 1);
    if (!canvases.length) throw Object.assign(new Error('This page is drawn with HTML, which a page can\'t photograph. Use the renderer for a file.'), { code: 'no_canvas' });
    let [W, H] = size || (sp.fixed ? sp.fixed : [Math.round(sp.width), Math.round(sp.height)]);
    if (sp.fixed) { const k = W / sp.fixed[0]; W = Math.round(sp.fixed[0] * k); H = Math.round(sp.fixed[1] * k); }
    W -= W % 2; H -= H % 2;                                                              // H.264 needs even sizes
    const was = { css: el.style.cssText, t: sp.t, playing: sp.playing, live: sp.viewerOptions && sp.viewerOptions.live };
    const out = doc.createElement('canvas'); out.width = W; out.height = H; const g = out.getContext('2d', { alpha: false });
    try {
      sp.hold(true); sp.pause(); if (sp.viewerOptions) sp.viewerOptions.live = false;                  // the eye follows the timeline, not the pointer
      if (sp.fixed) sp.forceDpr(W / sp.fixed[0]);
      else { const k = Math.min(root.innerWidth / W, root.innerHeight / H); el.style.cssText += `;position:fixed!important;left:0;top:0;margin:0;width:${W}px!important;height:${H}px!important;max-width:none;max-height:none;transform-origin:0 0;transform:scale(${k})`; sp.forceDpr(1); }
      const grab = async (t) => {                                                       // draw time t and copy it, in one go, before the browser shows (and clears) the canvas
        await sp.seek(t);
        g.fillStyle = sp.look.bg; g.fillRect(0, 0, W, H); for (const c of canvases) if (c.width && c.height) g.drawImage(c, 0, 0, W, H);
        return out;
      };
      return await fn(grab, W, H);
    } finally {
      el.style.cssText = was.css; sp.forceDpr(); if (sp.viewerOptions) sp.viewerOptions.live = was.live;
      sp.hold(false); await sp.seek(was.t); if (was.playing) sp.play();
    }
  }
  const stamp = (name, W, H, ext) => `${(name || doc.title || 'sandpaper').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'sandpaper'}-${W}x${H}.${ext}`;

  SP.savePicture = async function (sp, o = {}) {
    const made = await atSize(sp, o.size, async (grab, W, H) => {
      const c = await grab(o.at != null ? o.at : sp.t);
      return { blob: await new Promise((ok) => c.toBlob(ok, 'image/png')), W, H };
    });
    if (o.save === false) return made;
    return Object.assign(await save(stamp(o.name, made.W, made.H, 'png'), made.blob), made);
  };

  // ------------------------------------------------------------------ MP4, by hand
  // One video track of H.264 samples: ftyp, moov (the index) and mdat (the frames). The index comes first, so the file
  // starts playing before it has all arrived. Every frame lasts the same time.
  const enc = new TextEncoder();
  const u32 = (...n) => { const b = new Uint8Array(n.length * 4), v = new DataView(b.buffer); n.forEach((x, i) => v.setUint32(i * 4, x >>> 0)); return b; };
  const u16 = (...n) => { const b = new Uint8Array(n.length * 2), v = new DataView(b.buffer); n.forEach((x, i) => v.setUint16(i * 2, x)); return b; };
  const zero = (n) => new Uint8Array(n);
  function box(type, ...parts) {
    const len = 8 + parts.reduce((a, p) => a + p.length, 0), b = new Uint8Array(len); new DataView(b.buffer).setUint32(0, len); b.set(enc.encode(type), 4);
    let at = 8; for (const p of parts) { b.set(p, at); at += p.length; } return b;
  }
  const MATRIX = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);
  const COLOUR = { primaries: { bt709: 1, bt470bg: 5, smpte170m: 6 }, transfer: { bt709: 1, smpte170m: 6, 'iec61966-2-1': 13 }, matrix: { rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6 } };
  function mp4(samples, { W, H, fps, avcC, colour }) {
    const n = samples.length, scale = fps * 1000, step = 1000, dur = n * step, total = samples.reduce((a, s) => a + s.data.length, 0);
    const keys = []; samples.forEach((s, i) => { if (s.key) keys.push(i + 1); });
    // Samples are stored in the order they decode. An encoder that looks ahead hands some back out of order: then each
    // one also says how long after its decode time it shows (ctts), and an edit list takes out the delay that adds.
    const shows = samples.map((s, i) => (s.ts != null ? Math.round((s.ts * fps) / 1e6) : i)), reordered = shows.some((f, i) => f !== i);
    const lag = reordered ? Math.max(...shows.map((f, i) => i - f)) : 0;
    const ctts = reordered ? box('ctts', u32(0, n, ...shows.flatMap((f, i) => [1, (f - i + lag) * step]))) : zero(0);
    const edts = reordered ? box('edts', box('elst', u32(0, 1, dur, lag * step, 0x10000))) : zero(0);
    const cs = colour && COLOUR.primaries[colour.primaries] && COLOUR.transfer[colour.transfer] && COLOUR.matrix[colour.matrix] != null
      ? box('colr', enc.encode('nclx'), u16(COLOUR.primaries[colour.primaries], COLOUR.transfer[colour.transfer], COLOUR.matrix[colour.matrix]), new Uint8Array([colour.fullRange ? 0x80 : 0])) : zero(0);
    const avc1 = box('avc1', zero(6), u16(1), zero(16), u16(W, H), u32(0x480000, 0x480000, 0), u16(1), zero(32), u16(0x18, 0xffff), box('avcC', avcC), cs);
    const moov = (offset) => box('moov',
      box('mvhd', u32(0, 0, 0, scale, dur, 0x10000), u16(0x100, 0), zero(8), MATRIX, zero(24), u32(2)),
      box('trak',
        box('tkhd', u32(3, 0, 0, 1, 0, dur), zero(8), u16(0, 0, 0, 0), MATRIX, u32(W << 16, H << 16)), edts,
        box('mdia',
          box('mdhd', u32(0, 0, 0, scale, dur), u16(0x55c4, 0)),
          box('hdlr', u32(0, 0), enc.encode('vide'), zero(12), enc.encode('Sandpaper\0')),
          box('minf',
            box('vmhd', u32(1), zero(8)),
            box('dinf', box('dref', u32(0, 1), box('url ', u32(1)))),
            box('stbl',
              box('stsd', u32(0, 1), avc1),
              box('stts', u32(0, 1, n, step)), ctts,
              box('stss', u32(0, keys.length, ...keys)),
              box('stsc', u32(0, 1, 1, n, 1)),
              box('stsz', u32(0, 0, n, ...samples.map((s) => s.data.length))),
              box('stco', u32(0, 1, offset)))))));
    const ftyp = box('ftyp', enc.encode('isom'), u32(0x200), enc.encode('isomiso2avc1mp41'));
    const index = moov(ftyp.length + moov(0).length + 8);
    return new Blob([ftyp, index, u32(8 + total), enc.encode('mdat'), ...samples.map((s) => s.data)], { type: 'video/mp4' });
  }
  SP.mp4 = mp4;

  // ------------------------------------------------------------------ video
  SP.canSaveVideo = () => typeof root.VideoEncoder === 'function' && typeof root.VideoFrame === 'function';
  async function pickCodec(W, H, fps, bitrate) {
    const big = W * H > 1920 * 1088;
    for (const codec of big ? ['avc1.640033', 'avc1.4d0033'] : ['avc1.640028', 'avc1.4d0028', 'avc1.42e028']) {
      const cfg = { codec, width: W, height: H, bitrate, framerate: fps, latencyMode: 'quality', avc: { format: 'avc' } };
      try { const r = await root.VideoEncoder.isConfigSupported(cfg); if (r && r.supported) return cfg; } catch (e) { /* try the next */ }
    }
    return null;
  }
  SP.saveVideo = async function (sp, o = {}) {
    if (!SP.canSaveVideo()) throw Object.assign(new Error('This browser has no video encoder. Open the page in a current Chrome, Edge or Safari.'), { code: 'no_encoder' });
    const fps = o.fps || 30, dur = o.duration || sp.duration || 8, n = Math.max(1, Math.round(dur * fps));
    const made = await atSize(sp, o.size, async (grab, W, H) => {
      const cfg = await pickCodec(W, H, fps, o.bitrate || Math.round(W * H * fps * 0.14));
      if (!cfg) throw Object.assign(new Error(`This browser can't encode ${W}x${H}. Try a smaller size.`), { code: 'no_config' });
      const samples = []; let avcC = null, colour = null, failed = null;
      const coder = new root.VideoEncoder({ error: (e) => { failed = e; },
        output: (chunk, meta) => {
          const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data); samples.push({ data, key: chunk.type === 'key', ts: chunk.timestamp });
          const dc = meta && meta.decoderConfig; if (dc && dc.description && !avcC) { avcC = new Uint8Array(dc.description.buffer || dc.description, dc.description.byteOffset || 0, dc.description.byteLength).slice(); colour = dc.colorSpace ? (dc.colorSpace.toJSON ? dc.colorSpace.toJSON() : dc.colorSpace) : null; }
        } });
      coder.configure(cfg);
      try {
        for (let i = 0; i < n; i++) {
          if (failed) throw failed;
          if (o.signal && o.signal.aborted) throw Object.assign(new Error('Stopped.'), { code: 'stopped' });
          const frame = new root.VideoFrame(await grab(i / fps), { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) });
          coder.encode(frame, { keyFrame: i % (fps * 2) === 0 }); frame.close();
          if (o.onProgress) o.onProgress(i + 1, n);
          // let the encoder catch up, and the page breathe (so the bar moves and Stop works)
          while (coder.encodeQueueSize > 4 && !failed) await new Promise((r) => root.setTimeout(r, 4));
          if (i % 3 === 2) await new Promise((r) => root.setTimeout(r, 0));
        }
        await coder.flush(); if (failed) throw failed;
      } finally { if (coder.state !== 'closed') coder.close(); }
      if (!avcC || samples.length !== n) throw Object.assign(new Error('The encoder returned an incomplete video.'), { code: 'encode_failed' });
      return { blob: mp4(samples, { W, H, fps, avcC, colour }), W, H, frames: n, fps, codec: cfg.codec, colour };
    });
    if (o.save === false) return made;
    return Object.assign(await save(stamp(o.name, made.W, made.H, 'mp4'), made.blob), made);
  };

  // ------------------------------------------------------------------ the panel
  const CSS = `
.sp-save{position:absolute;z-index:6;top:max(18px,env(safe-area-inset-top));right:max(18px,env(safe-area-inset-right));font:600 13px/1.3 var(--sp-text);letter-spacing:.01em;color:var(--sp-fg);text-align:left}
.sp-save[hidden]{display:none}.sp-save.sp-at-left{right:auto;left:max(18px,env(safe-area-inset-left))}.sp-save.sp-at-bottom{top:auto;bottom:max(18px,env(safe-area-inset-bottom))}
.sp-save button,.sp-save select{font:inherit;color:inherit;box-sizing:border-box;min-height:44px;padding:10px 16px;border-radius:999px;border:1px solid color-mix(in srgb,var(--sp-fg) 18%,transparent);background:color-mix(in srgb,var(--sp-bg) 70%,transparent);cursor:pointer;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
.sp-save button:disabled{opacity:.45;cursor:default}.sp-save button:focus-visible,.sp-save select:focus-visible{outline:2px solid var(--sp-accent);outline-offset:2px}
.sp-save>button{display:block;margin-left:auto}.sp-save.sp-at-left>button{margin-left:0}
.sp-save-panel{margin-top:8px;width:min(280px,calc(100vw - 36px));padding:14px;border-radius:18px;border:1px solid color-mix(in srgb,var(--sp-fg) 16%,transparent);background:color-mix(in srgb,var(--sp-bg) 78%,transparent);-webkit-backdrop-filter:blur(18px) saturate(1.2);backdrop-filter:blur(18px) saturate(1.2);display:grid;gap:10px}
.sp-save.sp-at-bottom .sp-save-panel{position:absolute;bottom:52px;right:0;margin:0}.sp-save.sp-at-bottom.sp-at-left .sp-save-panel{right:auto;left:0}.sp-save-panel[hidden]{display:none}
.sp-save-row{display:grid;grid-template-columns:1fr 1fr;gap:8px}.sp-save select{width:100%;border-radius:12px;appearance:none;-webkit-appearance:none;padding-right:36px;background-image:linear-gradient(45deg,transparent 50%,var(--sp-fg) 50%),linear-gradient(135deg,var(--sp-fg) 50%,transparent 50%);background-position:calc(100% - 19px) 50%,calc(100% - 14px) 50%;background-size:5px 5px;background-repeat:no-repeat}
.sp-save-note{margin:0;font-weight:500;font-size:13px;color:var(--sp-fg);opacity:.82;min-height:1.3em}
.sp-save-bar{height:4px;border-radius:2px;background:color-mix(in srgb,var(--sp-fg) 16%,transparent);overflow:hidden}.sp-save-bar>i{display:block;height:100%;width:100%;background:var(--sp-accent);transform-origin:0 50%;transform:scaleX(0)}
.sp-save-cover{position:fixed;inset:0;z-index:2147483600;display:grid;place-items:center;background:var(--sp-bg,#000);color:var(--sp-fg,#fff);font:600 15px/1.4 var(--sp-text,sans-serif)}
.sp-save-cover>div{display:grid;gap:14px;justify-items:center;width:min(320px,80vw);text-align:center}.sp-save-cover .sp-save-bar{width:100%}
.sp-save-cover button{font:inherit;color:inherit;min-height:44px;padding:10px 20px;border-radius:999px;border:1px solid color-mix(in srgb,currentColor 30%,transparent);background:transparent;cursor:pointer}`;
  const node = (tag, props, ...kids) => { const n = doc.createElement(tag); Object.assign(n, props); for (const k of kids) n.append(k); return n; };

  // exporter(sp, { name, at: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left', fps, sizes: [[label, w, h], ...] })
  SP.exporter = function (sp, o = {}) {
    if (sp.rendering) return null;                                                       // the renderer makes its own files
    if (!doc.getElementById('sp-export-css')) doc.head.appendChild(node('style', { id: 'sp-export-css', textContent: CSS }));
    const hasCanvas = () => !!sp.el.querySelector('canvas');
    const sizes = o.sizes || (sp.fixed
      ? [[`${sp.fixed[0]} × ${sp.fixed[1]}`, sp.fixed[0], sp.fixed[1]]]
      : [['Wide 1920 × 1080', 1920, 1080], ['Wide 1280 × 720', 1280, 720], ['Tall 1080 × 1920', 1080, 1920], ['Square 1080 × 1080', 1080, 1080]]);
    // the size offered first is the one nearest the shape the viewer is looking at, read when the panel opens
    const nearest = () => { const shape = sp.width / sp.height || 1; let best = 0; sizes.forEach((s, i) => { if (Math.abs(Math.log(s[1] / s[2] / shape)) < Math.abs(Math.log(sizes[best][1] / sizes[best][2] / shape)) - 0.01) best = i; }); return best; };
    let chosen = false;

    const at = o.at || 'top-right';
    const wrap = node('div', { className: `sp-ui sp-save${at.includes('left') ? ' sp-at-left' : ''}${at.includes('bottom') ? ' sp-at-bottom' : ''}` });
    const open = node('button', { type: 'button', textContent: 'Save' }); open.setAttribute('aria-expanded', 'false');
    const pick = node('select', {}, ...sizes.map((s, i) => node('option', { value: String(i), textContent: s[0] }))); pick.setAttribute('aria-label', 'Size'); pick.addEventListener('change', () => { chosen = true; });
    const pic = node('button', { type: 'button', textContent: 'Picture' }), vid = node('button', { type: 'button', textContent: 'Video' });
    const note = node('p', { className: 'sp-save-note' }); note.setAttribute('role', 'status');
    const panel = node('div', { className: 'sp-save-panel', hidden: true }, pick, node('div', { className: 'sp-save-row' }, pic, vid), note); panel.setAttribute('data-optional', '');
    wrap.append(open, panel); sp.el.appendChild(wrap);
    // a fixed-size stage is scaled to fit its place; the panel is scaled back, so its buttons stay finger sized
    const unfit = () => { const k = sp.fit && Math.abs(sp.fit - 1) > 0.01 ? 1 / sp.fit : 1; wrap.style.transformOrigin = `${at.includes('left') ? '0' : '100%'} ${at.includes('bottom') ? '100%' : '0'}`; wrap.style.transform = k === 1 ? '' : `scale(${k.toFixed(4)})`; };
    unfit(); sp.on('resize', unfit);
    // In Claude.ai the frame refuses a plain download, so the button shows only once the page's downloads capability answers
    if (root.claude && root.claude.use) { wrap.hidden = true; Promise.resolve().then(() => root.claude.use('downloads')).then((d) => { if (d) wrap.hidden = false; else wrap.remove(); }, () => wrap.remove()); }
    for (const ev of ['pointerdown', 'pointermove', 'click']) wrap.addEventListener(ev, (e) => e.stopPropagation());   // using the panel doesn't move the scene

    const size = () => { const s = sizes[+pick.value] || sizes[0]; return [s[1], s[2]]; };
    const say = (t) => { note.textContent = t || ''; };
    const idle = () => { const c = hasCanvas(); pic.disabled = !c; vid.disabled = !c || !SP.canSaveVideo(); if (!c) say('This page is drawn with HTML, so it can\'t save itself. Ask for a rendered file.'); else if (!SP.canSaveVideo()) say('This browser can save pictures only.'); };
    open.addEventListener('click', () => { panel.hidden = !panel.hidden; open.setAttribute('aria-expanded', String(!panel.hidden)); if (!panel.hidden) { if (!chosen) pick.value = String(nearest()); say(''); idle(); } });
    doc.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { panel.hidden = true; open.setAttribute('aria-expanded', 'false'); open.focus(); } });

    // while it works the stage is resized, so a plain cover with the progress sits over the page
    let busy = false, last = null;
    async function run(kind) {
      if (busy) return; busy = true; pic.disabled = vid.disabled = true;
      const stop = new AbortController(), bar = node('i', {}), line = node('div', { textContent: kind === 'video' ? 'Drawing the video…' : 'Drawing the picture…' }); line.setAttribute('role', 'status');
      const cover = node('div', { className: 'sp-ui sp-save-cover' }, node('div', {}, line, node('div', { className: 'sp-save-bar' }, bar), ...(kind === 'video' ? [node('button', { type: 'button', textContent: 'Stop', onclick: () => stop.abort() })] : [])));
      doc.body.appendChild(cover);
      let made = null, problem = null;
      try {
        await new Promise((r) => root.requestAnimationFrame(() => r()));                 // the cover is on screen before the work starts
        const common = { name: o.name, size: size(), save: false };
        made = kind === 'video'
          ? await SP.saveVideo(sp, Object.assign(common, { fps: o.fps || 30, duration: o.duration, signal: stop.signal, onProgress: (d, n) => { bar.style.transform = `scaleX(${(d / n).toFixed(3)})`; line.textContent = `Drawing frame ${d} of ${n}`; } }))
          : await SP.savePicture(sp, common);
      } catch (e) { problem = e; }
      cover.remove(); busy = false; idle();
      if (problem) { say(problem.code === 'stopped' ? 'Stopped.' : problem.message || 'That didn\'t work.'); return; }
      last = { kind, made }; await hand();
    }
    async function hand() {                                                              // offer the finished file; a declined video can be offered again without drawing it again
      const { kind, made } = last, ext = kind === 'video' ? 'mp4' : 'png', mb = made.blob.size / 1048576;
      say('Saving…');
      const r = await save(stamp(o.name, made.W, made.H, ext), made.blob);
      say(r.ok ? `Saved ${made.W} × ${made.H}${kind === 'video' ? `, ${(made.frames / made.fps).toFixed(made.frames % made.fps ? 1 : 0)} s` : ''}, ${mb < 1 ? Math.max(1, Math.round(mb * 1024)) + ' KB' : mb.toFixed(1) + ' MB'}.` : r.message);
      again.hidden = r.ok || kind !== 'video' || r.code === 'unavailable';
    }
    const again = node('button', { type: 'button', textContent: 'Offer the video again', hidden: true, onclick: () => hand() }); panel.appendChild(again);
    pic.addEventListener('click', () => run('picture')); vid.addEventListener('click', () => run('video'));
    return { el: wrap, savePicture: () => run('picture'), saveVideo: () => run('video'), remove: () => wrap.remove() };
  };
})(typeof window !== 'undefined' ? window : globalThis);
