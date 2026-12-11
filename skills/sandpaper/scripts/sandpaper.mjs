#!/usr/bin/env node
// Sandpaper renderer: looks at, checks and renders a Sandpaper page.
// Nothing to install from npm. It needs Node 22 or newer, ffmpeg, and a Chrome style browser
// (Chrome, Edge, Brave or Chromium) that is already on the computer.
// It works offline: it serves the page's folder to a private headless browser with a throwaway
// profile, writes next to the page, and sends nothing anywhere.
//
//   node sandpaper.mjs doctor                              check this computer has what rendering needs
//   node sandpaper.mjs new scene visuals/hero              start a page from a template (layers, shader, scene, frames)
//   node sandpaper.mjs new --recipe strip-wipe visuals/ad  start from a recipe (a finished page in recipes/) instead
//   node sandpaper.mjs stills page.html --at 0,2.5,5       PNG stills plus one contact sheet to look over
//   node sandpaper.mjs render page.html                    render the timeline to MP4
//   node sandpaper.mjs scrub page.html --frames 120        a frame set + manifest + scrubbable MP4 for the Frames engine
//   node sandpaper.mjs scrub clip.mp4 --frames 120         the same from any video
//   node sandpaper.mjs poster page.html                    the first frame as a small JPEG beside the page (--size phone for a tall one)
//   node sandpaper.mjs check page.html                     errors, weight, frame times, reduced motion, determinism, lint
//   node sandpaper.mjs flow page.html                      every frame read for stutters, flashes, jumps, hard landings, soft rests
//   node sandpaper.mjs concepts a.html b.html c.html       the same moments of 2 to 6 concepts, one row each, in one sheet
//   node sandpaper.mjs bundle page.html                    one self contained HTML file
//   node sandpaper.mjs bundle page.html --folder out/      or a folder that stands on its own, to publish as files
//   node sandpaper.mjs preview page.html                   serve the page to open in a browser
//
// Shared flags: --size 1920x1080 (or 16:9, 9:16, 1:1, 4:5, 4k, phone)  --out path
//               --tier 2 (draw as that quality tier: 2 is the picture a phone gets, 1 a slow machine; stills and renders draw tier 3 otherwise)
// stills: --at 0,1,2 | --count 6   --scale 2 (pixel density)   --reduced (the one still frame a reduced motion visitor sees)
//         written to .review/<page>-stills beside the page's folder, so review files never ship with the page; --out to choose
//         (--reduced writes to .review/<page>-reduced, and deletes nothing)
// poster: --at 0  --quality 78  --out poster.jpg
// render: --fps 60  --duration 8  --from 0 --to 8  --format mp4|hevc|prores|webm-alpha|gif|png
//         --supersample 2 (draw at 2x, scale down)  --motion-blur 8 (sub-frames)  --shutter 180
//         --stage "#id" (stills: scroll this stage into view first)   --scroll-to "footer" (stills: any part of the page, stage or not)
//         --crf 16  --master (also write a ProRes 4444 master)  --lossless (PNG frames)  --fast (a quick draft)
//         --web (a small MP4 to ship in a page: crf 24 and a lighter poster, about a tenth of the size)
// scrub:  --frames 120  --width 1600  --image webp|avif|jpg  --quality 82

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeFlow, warnSmallText } from './flow.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.resolve(HERE, '..');
const argv = process.argv.slice(2);
const cmd = (argv[0] || '').replace(/^--/, '');
const has = (f) => argv.includes(f);
const opt = (f, d) => { const i = argv.indexOf(f); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const num = (f, d) => { const v = opt(f, null); return v == null ? d : Number(v); };
const die = (msg) => { console.error('\n' + msg + '\n'); process.exit(1); };
const log = (...a) => console.log(...a);
const rel = (p) => path.relative(process.cwd(), p) || '.';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const INSTALL = {
  node: { darwin: 'brew install node   (or the installer from nodejs.org)', win32: 'winget install OpenJS.NodeJS', linux: 'sudo apt install nodejs   (or nodejs.org)' },
  ffmpeg: { darwin: 'brew install ffmpeg   (Homebrew is free at brew.sh)', win32: 'winget install Gyan.FFmpeg', linux: 'sudo apt install ffmpeg' },
  browser: { darwin: 'install Google Chrome from google.com/chrome', win32: 'Microsoft Edge is already there; if not, install Google Chrome', linux: 'sudo apt install chromium   (or install Google Chrome)' },
};
const how = (k) => INSTALL[k][process.platform] || INSTALL[k].linux;
const nodeOk = Number(process.versions.node.split('.')[0]) >= 22;
const ffmpegOk = spawnSync('ffmpeg', ['-version']).status === 0;
const encoders = ffmpegOk ? spawnSync('ffmpeg', ['-hide_banner', '-encoders']).stdout.toString() : '';
const hasEnc = (n) => new RegExp('\\b' + n + '\\b').test(encoders);

const SIZES = { '16:9': [1920, 1080], '9:16': [1080, 1920], '1:1': [1080, 1080], '4:5': [1080, 1350], '4k': [3840, 2160], '4k-vertical': [2160, 3840], phone: [390, 844], tablet: [820, 1180], desktop: [1440, 900] };
function parseSize(s, d) { if (!s) return d; if (SIZES[s]) return SIZES[s]; const m = /^(\d+)x(\d+)$/.exec(s); if (!m) die(`--size ${s} is not a size. Use 1920x1080 or one of: ${Object.keys(SIZES).join(', ')}`); return [Number(m[1]), Number(m[2])]; }

// flow, concepts and lint live in flow.mjs; they get the browser and page helpers from here
// Review files (stills, flow reports) are for looking at, not for shipping, so by default they go in a .review folder
// beside the page's folder, never inside it: visuals/hero/index.html -> visuals/.review/hero-stills. If that would
// land outside the working folder, they go in a .review folder inside the page's folder instead. --out overrides.
// When a size is asked for, it goes in every default name (index-1080x1920.mp4, .review/hero-1080x1920-stills), so a
// second shape of the same page never overwrites the first. With no --size, names stay plain.
const sizeTag = () => (opt('--size', null) ? '-' + parseSize(opt('--size', null), [0, 0]).join('x') : '');
function reviewDir(html, kind) {
  const real = (p) => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };
  const dir = path.dirname(path.resolve(html)), name = path.basename(html, path.extname(html)), up = path.dirname(dir), cwd = real(process.cwd());
  const inside = real(up) === cwd || real(up).startsWith(cwd + path.sep);
  return path.join(inside ? up : dir, '.review', (name === 'index' ? path.basename(dir) : path.basename(dir) + '-' + name) + sizeTag() + '-' + kind);
}
const FX = () => makeFlow({ openPage, peekSize, parseSize, pageArg, opt, num, has, log, rel, die, argv, ffmpegOk, SKILL, reviewDir });
const COMMANDS = { doctor, new: newPage, stills, poster, render, scrub, check, bundle, preview, flow: () => FX().flow(), concepts: () => FX().concepts() };
if (!COMMANDS[cmd]) { log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).map((l) => l.slice(3)).join('\n')); process.exit(cmd ? 1 : 0); }
if (cmd !== 'doctor' && !nodeOk) die(`Node 22 or newer is needed (this is ${process.version}). Install: ${how('node')}`);

// ---------------------------------------------------------------- doctor
async function doctor() {
  const b = findBrowser();
  const line = (ok, name, detail) => log(`${ok ? '  ok      ' : '  MISSING '} ${name}${detail ? ': ' + detail : ''}`);
  log('Sandpaper setup check\n');
  line(nodeOk, 'Node 22 or newer', nodeOk ? process.version : `found ${process.version}. Install: ${how('node')}`);
  line(ffmpegOk, 'ffmpeg', ffmpegOk ? spawnSync('ffmpeg', ['-version']).stdout.toString().split('\n')[0].split(' Copyright')[0] : `Install: ${how('ffmpeg')}`);
  line(!!b, 'Chrome style browser', b || `Install: ${how('browser')}. Or set CHROME_PATH to one.`);
  let gpu = null;
  if (b && nodeOk) {
    try {
      const br = await openBrowser(640, 360, 1);
      gpu = await br.evaluate(`(() => { const c = document.createElement('canvas'), gl = c.getContext('webgl2'); if (!gl) return null; const e = gl.getExtension('WEBGL_debug_renderer_info'); return { renderer: e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown', float: !!gl.getExtension('EXT_color_buffer_float'), max: gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) }; })()`);
      br.close();
    } catch (e) { gpu = null; }
    const soft = gpu && /swiftshader|llvmpipe|software/i.test(gpu.renderer);
    line(!!gpu, 'WebGL2 in the headless browser', gpu ? `${gpu.renderer}${soft ? '  (software: renders are correct but slow)' : ''}` : 'not available: Layers pages still render, Shader and Scene pages will not');
  }
  if (ffmpegOk) log(`  ok       video formats: ${[hasEnc('libx264') && 'mp4 (H.264)', (hasEnc('libx265') || hasEnc('hevc_videotoolbox')) && 'hevc 10-bit', hasEnc('prores_ks') && 'prores 4444 with alpha', hasEnc('libvpx-vp9') && 'webm with alpha', 'gif', 'png'].filter(Boolean).join(', ')}`);
  const ready = nodeOk && ffmpegOk && b;
  log(ready ? '\nReady: stills, check, render and scrub all work here.' : '\nInstall what is missing, then run this again. Until then Sandpaper can still write pages that run in any browser.');
  process.exit(ready ? 0 : 1);
}

// ---------------------------------------------------------------- browser (Chrome DevTools Protocol, no puppeteer)
function findBrowser() {
  const env = process.env.CHROME_PATH;
  const c = env ? [env] : [];
  if (process.platform === 'darwin') c.push(
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    path.join(os.homedir(), 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome'));
  else if (process.platform === 'win32') {
    for (const base of [process.env['PROGRAMFILES'], process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean)) c.push(
      path.join(base, 'Google/Chrome/Application/chrome.exe'), path.join(base, 'Microsoft/Edge/Application/msedge.exe'), path.join(base, 'BraveSoftware/Brave-Browser/Application/brave.exe'));
  } else {
    for (const name of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser']) {
      const r = spawnSync('which', [name]); if (r.status === 0) c.push(r.stdout.toString().trim());
    }
  }
  return c.find((p) => p && fs.existsSync(p));
}

// Runs before any page script. Marks the page as being rendered, and once frozen puts the page's
// own clocks (requestAnimationFrame, performance.now, Date.now) on the renderer's time, so even
// code that does not use Sandpaper's clock comes out the same on every render.
const INJECT = (o) => `(() => {
  window.__SANDPAPER_RENDER__ = ${JSON.stringify(o)};
  let frozen = false, vt = 0, q = [], id = 0;
  const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window);
  const pnow = performance.now.bind(performance), dnow = Date.now.bind(Date), t0 = dnow();
  window.requestAnimationFrame = (fn) => { if (!frozen) return raf(fn); q.push([++id, fn]); return id; };
  window.cancelAnimationFrame = (i) => { if (!frozen) return caf(i); q = q.filter((e) => e[0] !== i); };
  performance.now = () => (frozen ? vt : pnow());
  Date.now = () => (frozen ? t0 + vt : dnow());
  window.__spFreeze = () => { frozen = true; };
  window.__spTime = (ms) => { vt = ms; const run = q; q = []; for (const e of run) { try { e[1](ms); } catch (err) { console.error(err); } } };
})();`;

async function openBrowser(W, H, scale = 1, { reduced = false, transparent = false, mobile = false, inject = null, flags = [] } = {}) {
  const exe = findBrowser();
  if (!exe) die(`No Chrome style browser found. ${how('browser')}, or set CHROME_PATH to Chrome, Edge, Brave or Chromium.`);
  // a throwaway profile, so your own browser's logins, cookies and history are never touched
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'sandpaper-'));
  const quiet = ['--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-default-apps', '--disable-extensions',
    '--disable-client-side-phishing-detection', '--disable-domain-reliability', '--no-pings', '--metrics-recording-only', '--disable-features=Translate,OptimizationHints,MediaRouter'];
  const proc = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--hide-scrollbars', '--mute-audio', ...quiet,
    '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', `--window-size=${W},${H}`, '--no-first-run', '--no-default-browser-check', ...flags, 'about:blank'],
    { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsUrl = await new Promise((ok, bad) => {
    let buf = '';
    const timer = setTimeout(() => bad(new Error('the browser did not start')), 30000);
    proc.stderr.on('data', (d) => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(timer); ok(m[1]); } });
    proc.on('exit', () => bad(new Error('the browser closed while starting')));
  });
  let closed = false;
  const close = () => { if (closed) return; closed = true; try { proc.kill(); } catch {} setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 6, retryDelay: 250 }); } catch { /* the browser was still writing: a temp folder is left for the system to clear */ } }, 400); };
  process.on('exit', () => { try { proc.kill(); } catch {} try { fs.rmSync(profile, { recursive: true, force: true }); } catch {} });
  // However this run ends, its browser ends with it. A signal closes it here; if this process is killed outright
  // (no handler runs), a small watcher notices within two seconds, closes the browser and removes its profile.
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { close(); process.exit(sig === 'SIGINT' ? 130 : 143); });
  if (process.platform !== 'win32') {
    const guard = spawn('/bin/sh', ['-c', `while kill -0 ${process.pid} 2>/dev/null && kill -0 ${proc.pid} 2>/dev/null; do sleep 2; done; kill -0 ${process.pid} 2>/dev/null || { kill ${proc.pid} 2>/dev/null; sleep 1; kill -9 ${proc.pid} 2>/dev/null; rm -rf "${profile}"; }`], { detached: true, stdio: 'ignore' });
    guard.unref();
  }

  // On a busy machine the browser can print its address a moment before it accepts a connection, so a
  // refused first try is tried again a few times before it counts as a failure.
  let ws = null;
  for (let tries = 0; ; tries++) {
    ws = new WebSocket(wsUrl);
    const up = await new Promise((ok) => { ws.onopen = () => ok(true); ws.onerror = () => ok(false); });
    if (up) break;
    if (tries >= 5) { close(); throw new Error('could not talk to the browser'); }
    await sleep(300 * (tries + 1));
  }
  let id = 0; const waiting = new Map(), handlers = {};
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && waiting.has(m.id)) { const w = waiting.get(m.id); waiting.delete(m.id); m.error ? w.bad(new Error(m.error.message)) : w.ok(m.result); }
    else if (m.method && handlers[m.method]) handlers[m.method].forEach((f) => f(m.params));
  };
  // A browser that stops answering (it can happen when the machine is out of memory) must not hang a run for ever:
  // any one request left unanswered for three minutes ends the run with a clear message, and the browser is closed.
  const STALL = Number(process.env.SANDPAPER_STALL_MS) || 180000;
  const send = (method, params = {}, sessionId) => new Promise((ok, bad) => {
    const i = ++id, timer = setTimeout(() => { waiting.delete(i); bad(new Error(`The browser stopped answering (${method}, no reply in ${Math.round(STALL / 1000)} s). The machine may be overloaded: close other renders and run this again.`)); }, STALL);
    waiting.set(i, { ok: (v) => { clearTimeout(timer); ok(v); }, bad: (e) => { clearTimeout(timer); bad(e); } });
    ws.send(JSON.stringify({ id: i, method, params, sessionId }));
  });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const page = (method, params) => send(method, params, sessionId);
  const on = (method, fn) => { (handlers[method] = handlers[method] || []).push(fn); };
  await page('Page.enable'); await page('Runtime.enable'); await page('Network.enable');
  const problems = [], requests = new Map();
  on('Runtime.exceptionThrown', (p) => problems.push('error: ' + ((p.exceptionDetails.exception && p.exceptionDetails.exception.description) || p.exceptionDetails.text).split('\n').slice(0, 2).join(' ')));
  on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error' || p.type === 'warning') problems.push(`${p.type}: ` + p.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300)); });
  on('Network.responseReceived', (p) => { requests.set(p.requestId, { url: p.response.url, status: p.response.status, type: p.type, bytes: 0 }); });
  on('Network.loadingFinished', (p) => { const r = requests.get(p.requestId); if (r) r.bytes = p.encodedDataLength; });
  on('Network.loadingFailed', (p) => { if (!p.canceled) problems.push('failed to load: ' + (requests.get(p.requestId)?.url || p.errorText)); });
  const setSize = (w, h, s = scale, mob = mobile) => page('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: s, mobile: mob });
  await setSize(W, H);
  // a phone-sized page is opened as a phone: it has touch and a coarse pointer and no hover, so the page's own device
  // logic (the quality tier, tilt in place of hover) runs as it would in someone's hand
  if (mobile) { try { await page('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); } catch { /* an older browser: sized as a phone only */ } }
  if (reduced) await page('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  if (transparent) await page('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  if (inject) await page('Page.addScriptToEvaluateOnNewDocument', { source: inject });
  const evaluate = async (expression) => {
    const r = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text);
    return r.result.value;
  };
  const shot = async (format = 'png', quality = 95) => Buffer.from((await page('Page.captureScreenshot', { format, quality: format === 'jpeg' ? quality : undefined, optimizeForSpeed: true, captureBeyondViewport: false })).data, 'base64');
  return { page, evaluate, shot, on, close, problems, requests, setSize };
}

// ---------------------------------------------------------------- a small file server
// Serves the page's own folder and nothing else, with one exception: a page may reach into a named folder or
// file a few levels up (templates use ../runtime), and only when that place is inside the folder the command
// was run from or inside this skill. A page cannot widen what is served by containing "../../../" strings:
// pages are often written by a model, so the page is not trusted to choose the root.
function serveRoot(html) {
  const real = (p) => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };
  const dir = real(path.dirname(html)), src = fs.readFileSync(html, 'utf8');
  const bounds = [real(process.cwd()), real(SKILL)];
  const within = (p, base) => p === base || p.startsWith(base + path.sep);
  const allow = [dir]; let root = dir;
  for (const m of src.matchAll(/["'`(]((?:\.\.\/){1,4})([\w.-]+)/g)) {
    if (/^\.+$/.test(m[2])) continue;                                                  // "..", "." and the like are not names: a page cannot name its way further up
    const top = real(path.resolve(dir, m[1])), target = real(path.resolve(dir, m[1], m[2]));
    // The thing named (after links are followed) must be inside the working folder or the skill, or it is not
    // served. The folder it was reached through may be outside both (a page in another folder reaching ../sandpaper/runtime):
    // that only moves where addresses start from, and every request is still held to the allow list below.
    if (!fs.existsSync(target) || !bounds.some((b) => within(target, b))) continue;
    if (!allow.includes(target)) allow.push(target);
    if (within(root, top)) root = top;
  }
  serveRoot.allow = allow;
  return root;
}
function serve(root, port = 0) {
  const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf', '.glsl': 'text/plain', '.hdr': 'application/octet-stream', '.glb': 'model/gltf-binary' };
  const allow = (serveRoot.allow || [root]).map((a) => { try { return fs.realpathSync(a); } catch { return a; } });
  const server = http.createServer((req, res) => {
    let relp; try { relp = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400); return res.end(); }
    if (relp.split(/[\\/]/).includes('..') || relp.includes('\0')) { res.writeHead(403); return res.end(); }      // no request may step upward, however it is spelled
    let file = path.join(root, relp);
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    file = fs.realpathSync(file);                                                        // a link cannot point out of the allowed folders either
    if (!allow.some((a) => file === a || file.startsWith(a + path.sep))) { res.writeHead(404); return res.end(); }      // the same answer as a missing file, so a page cannot learn what exists outside its reach
    const size = fs.statSync(file).size;
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
    if (range) {
      const start = range[1] ? Number(range[1]) : 0, end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
      res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1, 'Cache-Control': 'no-store' });
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok(server)));
}

function pageArg() {
  const a = argv.slice(1).find((x) => !x.startsWith('--') && /\.html?$/i.test(x));
  if (!a) die(`Give the page: node sandpaper.mjs ${cmd} path/to/page.html`);
  const html = path.resolve(a);
  if (!fs.existsSync(html)) die('Not found: ' + html);
  return html;
}

// open a page in render mode and wait until every stage has drawn its first frame
async function openPage(html, W, H, scale, o = {}) {
  const root = serveRoot(html);
  const server = await serve(root);
  const url = `http://127.0.0.1:${server.address().port}/${path.relative(root, html).split(path.sep).map(encodeURIComponent).join('/')}`;
  // --tier 2: draw as that quality tier (2 is what a phone gets, 1 a slow machine), to look at its picture and not only its layout
  const tier = opt('--tier', null) != null ? Math.max(0, Math.min(3, Math.round(Number(opt('--tier'))))) : null;
  const b = await openBrowser(W, H, scale, { ...o, inject: o.live ? (tier != null ? `window.__SANDPAPER_TIER__ = ${tier};` : null) : INJECT(tier != null ? { scale, tier } : { scale }) });
  await b.page('Page.navigate', { url });
  const t0 = Date.now();
  for (;;) {
    const st = await b.evaluate('window.SANDPAPER ? (window.SANDPAPER.error || window.SANDPAPER.ready === true) : (document.readyState === "complete" ? "none" : false)').catch(() => false);
    if (st === true) break;
    if (st === 'none' && Date.now() - t0 > 4000) { b.close(); server.close(); die('This page does not load the Sandpaper runtime (no window.SANDPAPER). Start from a template: node sandpaper.mjs new scene <folder>'); }
    if (typeof st === 'string' && st !== 'none') { b.close(); server.close(); die('The page has an error: ' + st + (b.problems.length ? '\n  ' + b.problems.join('\n  ') : '')); }
    if (Date.now() - t0 > 90000) { b.close(); server.close(); die('The page did not get ready in 90 seconds.' + (b.problems.length ? '\n  ' + b.problems.join('\n  ') : ' Open it in a browser and look at the console.')); }
    await sleep(100);
  }
  if (!o.live) await b.evaluate('window.__spFreeze && window.__spFreeze()');
  // --hide ".ui, .nav": leave these out of the picture (a clean plate for a scrub pack or a video)
  const hide = opt('--hide', null);
  if (hide) await b.evaluate(`(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(hide + '{visibility:hidden!important}')}; document.head.appendChild(s); })()`);
  const info = await b.evaluate('({ duration: SANDPAPER.duration, fps: SANDPAPER.fps, size: SANDPAPER.size, drive: SANDPAPER.drive, stats: SANDPAPER.stats ? SANDPAPER.stats() : [] })');
  const seek = (t) => b.evaluate(`(window.__spTime && window.__spTime(${t * 1000}), window.SANDPAPER.seek(${t}))`);
  const done = () => { b.close(); server.close(); };
  return { b, server, url, info, seek, done };
}
// read the page's own size without running it, so the browser can open at the right size first time
function peekSize(html) {
  const src = fs.readFileSync(html, 'utf8');
  const m = /\bsize\s*:\s*\[\s*(\d+)\s*,\s*(\d+)\s*\]/.exec(src);
  return m ? [Number(m[1]), Number(m[2])] : null;
}
function reportProblems(b) { const p = [...new Set(b.problems)]; if (p.length) { log(`\n  ${p.length} thing${p.length > 1 ? 's' : ''} from the page's console:`); p.slice(0, 12).forEach((x) => log('   ' + x)); } return p.length; }
function sheet(files, out, W, H) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sandpaper-sheet-'));
  files.forEach((f, i) => fs.copyFileSync(f, path.join(tmp, String(i).padStart(3, '0') + path.extname(f))));
  const cols = W >= H ? Math.min(3, files.length) : Math.min(5, files.length), rows = Math.ceil(files.length / cols), tw = W >= H ? 640 : 300;
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '1', '-i', path.join(tmp, '%03d' + path.extname(files[0])), '-vf', `scale=${tw}:-2:flags=lanczos,tile=${cols}x${rows}:padding=8:margin=8:color=0x808080`, '-frames:v', '1', '-update', '1', '-q:v', '3', out]);
  fs.rmSync(tmp, { recursive: true, force: true });
}

// ---------------------------------------------------------------- new
async function newPage() {
  // new <template> <folder>   or   new --recipe <name> <folder>: a recipe is a finished, proven page to start from
  const recipe = opt('--recipe', null), names = (d, keep) => (fs.existsSync(d) ? fs.readdirSync(d).filter(keep) : []);
  const rest = argv.slice(1).filter((a, i, all) => !a.startsWith('--') && all[i - 1] !== '--recipe');
  const kind = recipe ? null : rest[0], to = recipe ? rest[0] : rest[1];
  const templates = names(path.join(SKILL, 'templates'), (f) => f.endsWith('.html')).map((f) => f.replace('.html', ''));
  const recipes = names(path.join(SKILL, 'recipes'), (f) => fs.existsSync(path.join(SKILL, 'recipes', f, 'index.html')));
  const from = recipe ? path.join(SKILL, 'recipes', recipe) : path.join(SKILL, 'templates');
  const src = recipe ? path.join(from, 'index.html') : path.join(from, kind + '.html');
  if (!to || (recipe ? !recipes.includes(recipe) : !templates.includes(kind))) die(`Usage: node sandpaper.mjs new <${templates.join('|')}> <folder>\n       node sandpaper.mjs new --recipe <${recipes.join('|')}> <folder>`);
  const dir = path.resolve(to); fs.mkdirSync(path.join(dir, 'sandpaper'), { recursive: true });
  const out = path.join(dir, 'index.html');
  if (fs.existsSync(out) && !has('--force')) die(`${rel(out)} already exists. Pass --force to replace it.`);
  let html = fs.readFileSync(src, 'utf8');
  // every runtime kit comes along, not only the ones this page loads: adding the finish or type kit later is then one script tag
  for (const f of fs.readdirSync(path.join(SKILL, 'runtime')).filter((f) => f.endsWith('.js'))) fs.copyFileSync(path.join(SKILL, 'runtime', f), path.join(dir, 'sandpaper', f));
  if (/(?:\.\.\/)+vendor\//.test(html)) { for (const f of fs.readdirSync(path.join(SKILL, 'vendor'))) fs.copyFileSync(path.join(SKILL, 'vendor', f), path.join(dir, 'sandpaper', f)); }
  html = html.replace(/(?:\.\.\/)+(?:runtime|vendor)\//g, './sandpaper/');
  // whatever else the page loads from beside itself (a recipe's own script, a template's demo frames) comes along
  const beside = fs.readdirSync(from).filter((f) => !f.endsWith('.html') && !/^(README\.md|preview\.mp4|still\.jpg)$/.test(f) && !f.startsWith('.') && html.includes(f));
  for (const f of beside) fs.cpSync(path.join(from, f), path.join(dir, f), { recursive: true });
  fs.writeFileSync(out, html);
  log(`Created ${rel(out)}${recipe ? ` from the ${recipe} recipe` : ''} with its runtime in ${rel(path.join(dir, 'sandpaper'))}/${beside.length ? ` (also copied: ${beside.join(', ')})` : ''}`);
  log(`Look at it:  node ${rel(fileURLToPath(import.meta.url))} stills ${rel(out)}`);
}

// ---------------------------------------------------------------- stills
// Scroll any element to the top of the window before a still (as far as the page allows). Stops with a clear message if nothing matches.
async function scrollToSel(b, sel) {
  const ok = await b.evaluate(`(() => { let n = null; try { n = document.querySelector(${JSON.stringify(sel)}); } catch (e) {} if (!n) return false; n.scrollIntoView({ block: 'start', behavior: 'instant' }); return true; })()`);
  if (!ok) { b.close(); die(`Nothing on the page matches ${sel}. Give a CSS selector, for example --scroll-to "footer" or --scroll-to "#pricing".`); }
}
// poster: the first frame as a small JPEG beside the page, for Sandpaper.create({ poster: 'poster.jpg' }). It shows while the
// scene loads and is all a visitor without WebGL sees, so it is taken at t = 0: the live page then starts from the same picture.
async function poster() {
  const html = pageArg();
  const [W, H] = parseSize(opt('--size', null), peekSize(html) || [1280, 720]);
  const scale = num('--scale', W < 500 ? 2 : 1), at = num('--at', 0), q = num('--quality', 78);
  const out = path.resolve(opt('--out', path.join(path.dirname(html), H > W ? 'poster-tall.jpg' : 'poster.jpg')));
  const p = await openPage(html, W, H, scale, { mobile: W < 500 });
  await p.seek(at);
  fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, await p.b.shot('jpeg', q));
  const kb = fs.statSync(out).size / 1024;
  log(`poster: ${rel(out)}  (${W * scale}x${H * scale}, t = ${at}, ${kb.toFixed(0)} KB)`);
  if (kb > 300) log('  note:  over 300 KB. A poster is on screen for a moment: try --quality 65 or a smaller --size.');
  reportProblems(p.b);
  p.done(); process.exit(0);
}

async function stills() {
  const html = pageArg();
  const [W, H] = parseSize(opt('--size', null), peekSize(html) || [1440, 900]);
  const scale = num('--scale', 2);
  const name = path.basename(html, path.extname(html)), to = opt('--scroll-to', null);
  const dir = path.resolve(opt('--out', reviewDir(html, 'stills')));
  if (has('--reduced')) {
    // What a visitor who asked for reduced motion sees: the page runs live (not stepped), with that setting on, and
    // shows its one still frame. There is no timeline to step through, so --at and --count do not apply.
    const p = await openPage(html, W, H, scale, { live: true, reduced: true, mobile: W < 500 });
    await p.b.evaluate('window.__SANDPAPER_STILL__ = true');
    if (opt('--eval', null)) await p.b.evaluate(opt('--eval', ''));
    if (opt('--stage', null) || to) await scrollToSel(p.b, to || opt('--stage', ''));
    await sleep(900);
    // its own folder, and nothing in it is deleted: the timeline stills of the same page are a different kind and stay
    const rdir = path.resolve(opt('--out', reviewDir(html, 'reduced'))); fs.mkdirSync(rdir, { recursive: true });
    const f = path.join(rdir, 'reduced.png'); fs.writeFileSync(f, await p.b.shot('png'));
    log('still: ' + rel(f));
    log(`${W}x${H} at ${scale}x, as a reduced motion visitor sees it: one still frame${opt('--at', null) || opt('--count', null) ? ' (--at and --count are not used here)' : ''}`);
    reportProblems(p.b);
    p.done(); process.exit(0);
  }
  const p = await openPage(html, W, H, scale, { mobile: W < 500 });
  const dur = p.info.duration || 0;
  if (opt('--size', null) && p.info.size) await warnSmallText(p, W, H, 0, dur, log);      // the video-size warning: only for a stage with a fixed size (a video or a social card), never a live web or app page
  // A long page can hold several stages, and one run of stills looks at one of them: the scroll-driven stage if there
  // is one, otherwise the top of the page. Say which, and how to see the rest, so no section goes unlooked at.
  let skipped = '';
  if (!opt('--stage', null) && !to) {
    const st = await p.b.evaluate(`(window.Sandpaper && Sandpaper.instances || []).map((s) => { const e = s.el, r = e.getBoundingClientRect(); return { sel: e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.classList[0] ? '.' + e.classList[0] : ''), scroll: s.drive === 'scroll', top: r.top + scrollY, bottom: r.bottom + scrollY }; })`).catch(() => []);
    if (st.length > 1) {
      const lead = st.find((s) => s.scroll), shown = lead ? [lead] : st.filter((s) => s.top < H && s.bottom > 0), rest = st.filter((s) => !shown.includes(s));
      if (rest.length) skipped = `note: this page has ${st.length} stages and these stills show only ${shown.map((s) => s.sel).join(', ') || 'the top of the page'}${lead ? ' (the scroll-driven one)' : ''}. Not shown: ${rest.map((s) => s.sel).join(', ')}. Take each of them too:  --stage "${rest[0].sel}"`;
    }
  }
  await p.b.evaluate('window.__SANDPAPER_STILL__ = true');     // a still is a frame at rest: layers sit on whole pixels, so type is crisp
  let times;
  if (opt('--at', null)) times = opt('--at').split(',').map(Number);
  else { const n = num('--count', dur ? 6 : 1); times = dur ? Array.from({ length: n }, (_, i) => +(dur * (i + 0.5) / n).toFixed(3)) : [0]; }
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const files = [];
  for (const t of times) {
    if (opt('--eval', null)) await p.b.evaluate(opt('--eval', ''));          // --eval "setLook('noir')": run something in the page first
    if (opt('--stage', null)) await p.b.evaluate(`window.SANDPAPER.stage = ${JSON.stringify(opt('--stage', ''))}`);     // a scroll driven stage is scrolled to time t; any other is scrolled into view
    await p.seek(t);
    if (to) await scrollToSel(p.b, to);                                    // --scroll-to ".footer": any part of the page, stage or not
    const f = path.join(dir, `t${t.toFixed(2).padStart(6, '0')}.png`);
    fs.writeFileSync(f, await p.b.shot('png')); files.push(f);
    log('still: ' + rel(f));
  }
  if (files.length > 1) { const s = path.join(dir, 'sheet.jpg'); sheet(files, s, W, H); log('sheet: ' + rel(s) + '  (left to right, top to bottom)'); }
  log(`${W}x${H} at ${scale}x${dur ? `, timeline ${dur}s` : ''}`);
  if (skipped) log(skipped);
  reportProblems(p.b);
  p.done(); process.exit(0);
}

// ---------------------------------------------------------------- render
function encoderArgs(format, W, H, fps, alpha) {
  const crf = opt('--crf', null);
  const bt709 = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'];
  // The tags are set on the frames themselves: newer ffmpeg takes the colour description from the frames it is handed
  // and ignores the output flags, which left primaries and transfer "unknown". The flags stay for older ffmpeg.
  const tag709 = ',setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709';
  const scaleF = `scale=${W}:${H}:flags=lanczos+accurate_rnd+full_chroma_int:out_color_matrix=bt709:out_range=tv${tag709}:range=tv`;
  switch (format) {
    case 'mp4': {
      const enc = hasEnc('libx264') ? ['-c:v', 'libx264', '-preset', 'slow', '-crf', crf || (has('--web') ? '24' : '16'), '-profile:v', 'high'] : hasEnc('h264_videotoolbox') ? ['-c:v', 'h264_videotoolbox', '-b:v', '16M'] : ['-c:v', 'mpeg4', '-q:v', '3'];
      return { ext: '.mp4', vf: scaleF, args: [...enc, '-pix_fmt', 'yuv420p', ...bt709, '-movflags', '+faststart'] };
    }
    case 'hevc': {
      const enc = hasEnc('libx265') ? ['-c:v', 'libx265', '-preset', 'medium', '-crf', crf || '18', '-x265-params', 'log-level=error'] : hasEnc('hevc_videotoolbox') ? ['-c:v', 'hevc_videotoolbox', '-q:v', '60'] : die('This ffmpeg has no HEVC encoder. Use --format mp4.');
      return { ext: '.mp4', suffix: '.hevc', vf: scaleF, args: [...enc, '-pix_fmt', 'yuv420p10le', '-tag:v', 'hvc1', ...bt709, '-movflags', '+faststart'] };
    }
    case 'prores':
      if (!hasEnc('prores_ks')) die('This ffmpeg has no ProRes encoder. Use --format webm-alpha or png.');
      return { ext: '.mov', vf: `scale=${W}:${H}:flags=lanczos+accurate_rnd+full_chroma_int:out_color_matrix=bt709${tag709}`, args: ['-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', alpha ? 'yuva444p10le' : 'yuv444p10le', '-vendor', 'apl0', ...bt709] };
    case 'webm-alpha':
      if (!hasEnc('libvpx-vp9')) die('This ffmpeg has no VP9 encoder. Use --format prores or png.');
      return { ext: '.webm', vf: `scale=${W}:${H}:flags=lanczos`, args: ['-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', crf || '24', '-row-mt', '1', '-auto-alt-ref', '0'] };
    case 'gif': {
      const gw = Math.min(W, num('--width', 720)), gfps = Math.min(fps, num('--gif-fps', 20));
      return { ext: '.gif', vf: `fps=${gfps},scale=${gw}:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors=200:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`, args: [], noRate: true };
    }
    default: die(`--format ${format} is not one of mp4, hevc, prores, webm-alpha, gif, png`);
  }
}
async function render() {
  if (!ffmpegOk) die(`ffmpeg is needed and was not found. Install: ${how('ffmpeg')}`);
  const html = pageArg();
  const format = opt('--format', 'mp4');
  const alpha = format === 'prores' && !has('--opaque') || format === 'webm-alpha';
  const [W, H] = parseSize(opt('--size', null), peekSize(html) || [1920, 1080]);
  const ss = num('--supersample', has('--fast') ? 1 : W * H <= 2304000 ? 2 : 1);        // 1080p draws at 2x by default; 4K at 1x
  const p = await openPage(html, W, H, ss, { transparent: alpha });
  const fps = num('--fps', p.info.fps || 60);
  const from = num('--from', 0), to = num('--to', from + num('--duration', (p.info.duration || 0) - from));
  if (!(to > from)) { p.done(); die('This page has no timeline length. Set duration in Sandpaper.create({ duration: 8 }) or pass --duration 8.'); }
  const mb = Math.max(1, Math.round(num('--motion-blur', 1))), shutter = num('--shutter', 180) / 360;
  const total = Math.round((to - from) * fps);
  await warnSmallText(p, W, H, from, to, log);
  const name = path.basename(html, path.extname(html));
  // Frames travel from the browser as JPEG at quality 97 when the output is 4:2:0 video anyway: on film
  // grain Chrome writes a JPEG about four times faster than a PNG, and drawn at 2x the difference
  // cannot be seen. Masters, alpha and --lossless use PNG.
  const jpeg = !alpha && !has('--lossless') && !has('--master') && (format === 'mp4' || format === 'gif');
  const start = Date.now(), spent = { draw: 0, capture: 0, encode: 0 };

  if (format === 'png') {
    const dir = path.resolve(opt('--out', path.join(path.dirname(html), name + sizeTag() + '-frames')));
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    log(`Rendering ${total} PNG frames at ${W * ss}x${H * ss}...`);
    for (let i = 0; i < total; i++) { await p.seek(from + i / fps); fs.writeFileSync(path.join(dir, `f_${String(i + 1).padStart(5, '0')}.png`), await p.b.shot('png')); progress(i, total, start); }
    log(`\nDone: ${rel(dir)}/f_00001.png to f_${String(total).padStart(5, '0')}.png`);
    reportProblems(p.b); p.done(); process.exit(0);
  }

  const enc = encoderArgs(format, W, H, fps, alpha);
  const out = path.resolve(opt('--out', path.join(path.dirname(html), name + sizeTag() + (enc.suffix || '') + enc.ext)));
  // motion blur: draw N sub-frames across the open shutter and average each group into one frame
  const blur = mb > 1 ? `tmix=frames=${mb},select='eq(mod(n\\,${mb})\\,${mb - 1})',setpts=N/(${fps}*TB),` : '';
  const input = ['-f', 'image2pipe', '-framerate', String(fps * mb), '-c:v', jpeg ? 'mjpeg' : 'png', '-i', '-'];
  const outs = [{ file: out, args: ['-vf', blur + enc.vf, ...enc.args, ...(enc.noRate ? [] : ['-r', String(fps)])] }];
  if (has('--master') && format !== 'prores') { const m = encoderArgs('prores', W, H, fps, false); outs.push({ file: out.replace(/\.[^.]+$/, '.master.mov'), args: ['-vf', blur + m.vf, ...m.args, '-r', String(fps)] }); }
  // Each file is written beside its final name and moved into place only when the encoder has finished, so a
  // render that is stopped or fails never leaves a cut-off video where a good one used to be.
  for (const o of outs) o.part = o.file.replace(/(\.[^.\/]+)$/, '.part$1');
  const sweep = () => { for (const o of outs) { try { fs.rmSync(o.part, { force: true }); } catch {} } };
  process.on('exit', sweep); process.on('SIGTERM', () => process.exit(143));
  const procs = outs.map((o) => spawn('ffmpeg', ['-y', '-loglevel', 'error', ...input, ...o.args, o.part], { stdio: ['pipe', 'inherit', 'inherit'] }));
  const dones = procs.map((f) => new Promise((ok) => f.on('close', ok)));
  procs.forEach((f) => f.stdin.on('error', () => {}));
  log(`Rendering ${total} frames, ${W}x${H} at ${fps} fps${ss > 1 ? `, drawn at ${ss}x` : ''}${mb > 1 ? `, ${mb} sub-frames of motion blur` : ''}...`);
  for (let i = 0; i < total; i++) {
    for (let k = 0; k < mb; k++) {
      const t = from + (i + (mb > 1 ? ((k + 0.5) / mb - 0.5) * shutter : 0)) / fps;
      const a = Date.now(); await p.seek(Math.max(0, t));
      const b0 = Date.now(); const buf = await p.b.shot(jpeg ? 'jpeg' : 'png', has('--fast') ? 90 : 97);
      const c0 = Date.now(); for (const f of procs) if (!f.stdin.write(buf)) await new Promise((r) => f.stdin.once('drain', r));
      spent.draw += b0 - a; spent.capture += c0 - b0; spent.encode += Date.now() - c0;
    }
    progress(i, total, start);
  }
  procs.forEach((f) => f.stdin.end());
  const codes = await Promise.all(dones);
  if (codes.some((c) => c !== 0)) { p.done(); die('ffmpeg could not write the video.'); }
  for (const o of outs) fs.renameSync(o.part, o.file);

  // a poster frame and a strip of the whole thing to look over in one image
  const poster = out.replace(/\.[^.]+$/, '.poster.jpg');
  await p.seek(from + (to - from) * 0.6); fs.writeFileSync(poster, await p.b.shot('jpeg', has('--web') ? 78 : 92));
  const strip = out.replace(/\.[^.]+$/, '.strip.jpg');
  if (format !== 'gif') {
    const tiles = Math.min(24, Math.max(4, Math.ceil((to - from) * 2))), cols = W >= H ? 4 : 8, rows = Math.ceil(tiles / cols);
    spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', out, '-vf', `fps=${(tiles / (to - from)).toFixed(4)},scale=${W >= H ? 480 : 240}:-2,tile=${cols}x${rows}:padding=4:color=0x808080`, '-frames:v', '1', '-update', '1', strip]);
  }
  const probe = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate,pix_fmt,nb_frames,codec_name,color_primaries,color_transfer,color_space:format=duration', '-of', 'default=nw=1', out]).stdout.toString().trim().split('\n').map((l) => l.split('=')[1]);
  log(`\nDone in ${((Date.now() - start) / 1000).toFixed(0)}s  (per frame: draw ${(spent.draw / total / mb).toFixed(0)} ms, capture ${(spent.capture / total / mb).toFixed(0)} ms, encode ${(spent.encode / total / mb).toFixed(0)} ms)`);
  for (const o of outs) log(`  video:   ${rel(o.file)}  (${(fs.statSync(o.file).size / 1e6).toFixed(1)} MB)`);
  log(`  checked: ${probe.join(' · ')}`);
  log(`  poster:  ${rel(poster)}`);
  if (fs.existsSync(strip)) log(`  strip:   ${rel(strip)}  (the whole video, left to right, top to bottom)`);
  reportProblems(p.b);
  p.done(); process.exit(0);
}
let lastLog = 0;
function progress(i, total, start) { if (Date.now() - lastLog > 3000 || i === total - 1) { lastLog = Date.now(); const rate = (i + 1) / ((Date.now() - start) / 1000); process.stdout.write(`  frame ${i + 1}/${total}, ${rate.toFixed(1)} fps${i < total - 1 ? `, about ${Math.round((total - i) / rate)}s left` : ''}\n`); } }

// ---------------------------------------------------------------- scrub pack
// Offline quality at live speed: render the heavy scene once, then let the Frames engine scrub it.
// Writes <out>/f_0001.webp..., manifest.json and scrub.mp4 (a keyframe every 8 frames, so seeking is smooth).
async function scrub() {
  if (!ffmpegOk) die(`ffmpeg is needed and was not found. Install: ${how('ffmpeg')}`);
  const srcArg = argv.slice(1).find((x) => !x.startsWith('--') && fs.existsSync(x));
  if (!srcArg) die('Give a Sandpaper page or a video: node sandpaper.mjs scrub page.html --frames 120');
  const src = path.resolve(srcArg), isPage = /\.html?$/i.test(src);
  const name = path.basename(src, path.extname(src));
  const dir = path.resolve(opt('--out', path.join(path.dirname(src), name + '-scrub')));
  const count = num('--frames', 120), q = num('--quality', 82);
  // webp where this ffmpeg can write it, else jpg, which every ffmpeg can
  const image = opt('--image', hasEnc('libwebp') ? 'webp' : 'jpg');
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sandpaper-scrub-'));
  let W, H, dur;
  if (isPage) {
    [W, H] = parseSize(opt('--size', null), peekSize(src) || [1920, 1080]);
    const ss = num('--supersample', 2);
    const p = await openPage(src, W, H, ss);
    dur = num('--duration', p.info.duration || 0);
    if (!dur) { p.done(); die('This page has no timeline length. Set duration in Sandpaper.create() or pass --duration.'); }
    log(`Rendering ${count} frames of ${rel(src)}...`);
    const start = Date.now();
    for (let i = 0; i < count; i++) { await p.seek(dur * i / (count - 1)); fs.writeFileSync(path.join(tmp, `f_${String(i + 1).padStart(4, '0')}.jpg`), await p.b.shot('jpeg', 98)); progress(i, count, start); }
    reportProblems(p.b); p.done();
  } else {
    const pr = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'csv=p=0', src]).stdout.toString().trim().split(/[\n,]/).map(Number);
    [W, H, dur] = pr; if (!W || !dur) die('Could not read that video.');
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-vf', `fps=${((count - 0.001) / dur).toFixed(5)}`, '-frames:v', String(count), '-q:v', '1', path.join(tmp, 'f_%04d.jpg')], { stdio: 'inherit' });
    if (r.status !== 0) die('ffmpeg could not read that video.');
  }
  const have = fs.readdirSync(tmp).filter((f) => f.endsWith('.jpg')).length;
  const width = Math.min(num('--width', 1600), W), height = Math.round(width * H / W / 2) * 2;
  const mobileW = Math.min(width, num('--mobile-width', 828)), mobileH = Math.round(mobileW * H / W / 2) * 2;
  const codec = { webp: ['-c:v', 'libwebp', '-quality', String(q), '-compression_level', '5'], avif: ['-c:v', 'libaom-av1', '-still-picture', '1', '-crf', String(Math.round(63 - q * 0.45)), '-cpu-used', '6'], jpg: ['-q:v', String(Math.max(2, Math.round((100 - q) / 5)))] }[image] || die('--image must be webp, avif or jpg');
  const sets = [{ dir: '', w: width, h: height }]; if (mobileW < width) sets.push({ dir: 'm', w: mobileW, h: mobileH });
  let bytes = 0;
  for (const s of sets) {
    const d = path.join(dir, s.dir); fs.mkdirSync(d, { recursive: true });
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(tmp, 'f_%04d.jpg'), '-vf', `scale=${s.w}:${s.h}:flags=lanczos`, ...codec, path.join(d, `f_%04d.${image}`)], { stdio: 'inherit' });
    if (r.status !== 0) die(`This ffmpeg could not write ${image} frames. Use --image jpg.`);
    s.bytes = fs.readdirSync(d).filter((f) => f.endsWith('.' + image)).reduce((a, f) => a + fs.statSync(path.join(d, f)).size, 0); bytes += s.bytes;
  }
  const mp4 = path.join(dir, 'scrub.mp4');
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(tmp, 'f_%04d.jpg'), '-vf', `scale=${width}:${height}:flags=lanczos`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-g', '8', '-keyint_min', '8', '-sc_threshold', '0', '-an', '-movflags', '+faststart', mp4], { stdio: 'inherit' });
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(tmp, `f_${String(Math.max(1, Math.round(have * 0.5))).padStart(4, '0')}.jpg`), '-vf', `scale=${width}:${height}:flags=lanczos`, '-q:v', '3', path.join(dir, 'poster.jpg')]);
  const manifest = { count: have, width, height, duration: +dur.toFixed(3), pattern: `f_%04d.${image}`, mobile: sets[1] ? { pattern: `m/f_%04d.${image}`, width: mobileW, height: mobileH } : null, video: 'scrub.mp4', poster: 'poster.jpg' };
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  fs.rmSync(tmp, { recursive: true, force: true });
  log(`\nScrub pack: ${rel(dir)}/`);
  sets.forEach((s) => log(`  frames${s.dir ? ' (phones)' : ''}: ${have} × ${s.w}x${s.h} ${image}, ${(s.bytes / 1e6).toFixed(1)} MB, ${(s.bytes / have / 1024).toFixed(0)} KB each`));
  log(`  video:  scrub.mp4, ${(fs.statSync(mp4).size / 1e6).toFixed(1)} MB (a keyframe every 8 frames)`);
  log(`  use:    Sandpaper.frames(sp, { manifest: '${path.basename(dir)}/manifest.json' })`);
  if (sets[sets.length - 1].bytes > 2.5e6) log(`  note:   the phone set is over the 2.5 MB first-load budget. Use fewer frames, a smaller --mobile-width, or --quality 70.`);
  process.exit(0);
}

// ---------------------------------------------------------------- check
// How much of a stage's text a visitor can see right now. Text counts as part of the frame if its stage is on screen;
// it counts as seen if it is on screen, not hidden, at least a third opaque, and not clipped away by a parent.
const REDUCED_WORDS = `(async () => {
  const vw = innerWidth, vh = innerHeight, out = [], y0 = scrollY;
  const quiet = (el, stage) => { for (let e = el; e && e !== stage.parentElement; e = e.parentElement) { if (e.dataset && e.dataset.optional != null) return true; const cs = getComputedStyle(e); if (/inset\\(\\s*50%/.test(cs.clipPath) || /rect\\(0(px)?[ ,]+0(px)?[ ,]+0(px)?[ ,]+0(px)?\\)/.test(cs.clip) || (cs.position === 'absolute' && e.offsetWidth <= 1 && e.offsetHeight <= 1)) return true; } return false; };
  for (const sp of (window.Sandpaper && Sandpaper.instances || []).slice(0, 16)) {
    const stage = sp.el; let seen = 0, all = 0;
    stage.scrollIntoView({ block: 'start', behavior: 'instant' });            // each stage is judged where a visitor would look at it
    await new Promise((r) => setTimeout(r, 120));
    const w = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) {
      const s = n.textContent.trim(), el = n.parentElement; if (!s || !el || el.closest('script,style,noscript,template,.sp-chip,.sp-ui')) continue;
      if ([...Sandpaper.instances].some((o) => o !== sp && stage.contains(o.el) && o.el.contains(el))) continue;      // a stage inside this one answers for its own words
      const range = document.createRange(); range.selectNodeContents(n); const r = range.getBoundingClientRect();
      if (!r.width || !r.height || quiet(el, stage)) continue;               // not laid out at all, for screen readers only, or marked data-optional
      all += s.length;
      let x0 = Math.max(0, r.left), y0 = Math.max(0, r.top), x1 = Math.min(vw, r.right), y1 = Math.min(vh, r.bottom), a = 1;
      if (getComputedStyle(el).visibility !== 'visible') continue;
      for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
        const cs = getComputedStyle(e); a *= parseFloat(cs.opacity);
        if (e !== el && /hidden|clip|scroll|auto/.test(cs.overflowX + cs.overflowY)) { const c = e.getBoundingClientRect(); x0 = Math.max(x0, c.left); y0 = Math.max(y0, c.top); x1 = Math.min(x1, c.right); y1 = Math.min(y1, c.bottom); }
      }
      if (a >= 0.33 && x1 - x0 > 1 && y1 - y0 > 1) seen += s.length;
    }
    out.push({ sel: stage.id ? '#' + stage.id : stage.tagName.toLowerCase() + (stage.classList[0] ? '.' + stage.classList[0] : ''), seen, all });
  }
  scrollTo({ top: y0, behavior: 'instant' });
  return out;
})()`;
// Every piece of text in one stage, and whether a visitor can see it at this moment. Text is grouped into blocks (a
// headline, a paragraph, a button, a card line). Seen means: laid out, not hidden, at least a third opaque, inside the
// page's width and the stage's height, and not clipped away by a parent. Left out by rule: text for screen readers only
// (a 1 px box, clip or clip-path), and anything marked data-optional (text that shows on hover or in another state).
const STAGE_WORDS = (i) => `(() => {
  const sp = Sandpaper.instances[${i}], stage = sp.el, vw = innerWidth, vh = innerHeight, sr = stage.getBoundingClientRect();
  const top = Math.min(0, sr.top), bottom = Math.max(vh, sr.bottom);
  const ids = (window.__spWordIds = window.__spWordIds || new Map()), id = (k) => { if (!ids.has(k)) ids.set(k, ids.size); return ids.get(k); };
  const quiet = (el) => { for (let e = el; e && e !== stage.parentElement; e = e.parentElement) { if (e.dataset && e.dataset.optional != null) return true; const cs = getComputedStyle(e); if (/inset\\(\\s*50%/.test(cs.clipPath) || /rect\\(0(px)?[ ,]+0(px)?[ ,]+0(px)?[ ,]+0(px)?\\)/.test(cs.clip) || (cs.position === 'absolute' && e.offsetWidth <= 1 && e.offsetHeight <= 1)) return true; } return false; };
  const out = [], w = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) {
    const s = n.textContent.trim(), el = n.parentElement; if (!s || !el || el.closest('script,style,noscript,template,.sp-chip,.sp-ui,.sp-soft')) continue;      // .sp-soft is the type kit's blurred double of each letter
    if (Sandpaper.instances.some((o) => o !== sp && stage.contains(o.el) && o.el.contains(el))) continue;      // a stage inside this one answers for its own words
    const range = document.createRange(); range.selectNodeContents(n); const r = range.getBoundingClientRect();
    if (!r.width || !r.height || quiet(el)) continue;
    let block = el.closest('h1,h2,h3,h4,h5,h6,p,li,a,button,figcaption,blockquote,label,dt,dd,td,th,summary,[data-block]'); if (!block || !stage.contains(block) || block === stage) block = el;
    let x0 = Math.max(0, r.left), y0 = Math.max(top, r.top), x1 = Math.min(vw, r.right), y1 = Math.min(bottom, r.bottom), a = 1, seen = getComputedStyle(el).visibility === 'visible';
    for (let e = el; seen && e && e !== document.documentElement; e = e.parentElement) {
      const cs = getComputedStyle(e); a *= parseFloat(cs.opacity);
      if (e !== el && /hidden|clip|scroll|auto/.test(cs.overflowX + cs.overflowY)) { const c = e.getBoundingClientRect(); x0 = Math.max(x0, c.left); y0 = Math.max(y0, c.top); x1 = Math.min(x1, c.right); y1 = Math.min(y1, c.bottom); }
    }
    seen = seen && a >= 0.33 && x1 - x0 > 1 && y1 - y0 > 1;
    out.push([id(block), s.replace(/\\s+/g, ''), seen ? 1 : 0, block.tagName.toLowerCase(), (block.id ? '#' + block.id : block.classList[0] ? '.' + block.classList[0] : '') + ' "' + (block.getAttribute('aria-label') || block.textContent).replace(/\\s+/g, ' ').trim().slice(0, 32) + '"']);
  }
  return out;
})()`;
// The share of a screenshot taken up by its single most common colour (the page decodes the picture itself)
const ONE_COLOUR = (b64) => `(async () => {
  const img = await createImageBitmap(await (await fetch('data:image/png;base64,${b64}')).blob(), { resizeWidth: 240, resizeHeight: 150 });
  const g = new OffscreenCanvas(240, 150).getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, 240, 150).data, m = new Map();
  for (let i = 0; i < d.length; i += 4) { const k = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3); m.set(k, (m.get(k) || 0) + 1); }
  return Math.max(...m.values()) / (d.length / 4);
})()`;
// The quality bar, measured: console, weight, frame times at phone and desktop size, reduced motion,
// and whether the same time always draws the same frame.
async function check() {
  const html = pageArg();
  const results = []; let fails = 0;
  const rec = (ok, name, detail) => { results.push([ok, name, detail]); if (ok === false) fails++; };
  const crypto = await import('node:crypto');
  const md5 = (b) => crypto.createHash('md5').update(b).digest('hex');

  // 1. live, desktop and phone: errors, weight, frame times
  for (const [label, W, H, scale, mobile] of [['desktop', 1440, 900, 2, false], ['phone', 390, 844, 3, true]]) {
    const p = await openPage(html, W, H, scale, { live: true, mobile });
    await sleep(2500);
    const st = await p.b.evaluate('SANDPAPER.stats()');
    const errs = [...new Set(p.b.problems)];
    const reqs = [...p.b.requests.values()], bytes = reqs.reduce((a, r) => a + (r.bytes || 0), 0);
    if (label === 'desktop') {
      rec(errs.filter((e) => !e.startsWith('warning')).length === 0, 'no console errors', errs.length ? errs.slice(0, 5).join(' | ') : '');
      const big = reqs.filter((r) => r.bytes > 500e3).map((r) => `${path.basename(r.url.split('?')[0])} ${(r.bytes / 1e6).toFixed(1)} MB`);
      rec(bytes < 2.5e6 ? true : null, `first load ${(bytes / 1e6).toFixed(2)} MB over ${reqs.length} requests`, bytes < 2.5e6 ? '' : 'over the 2.5 MB phone budget: ' + big.join(', '));
    }
    for (const s of st) {
      rec(s.tier === 0 || s.ms < 20 ? true : null, `${label}: ${s.ms} ms a frame, tier ${s.tier}, ${s.size[0]}x${s.size[1]} ${s.canvas === false ? 'stage (no canvas)' : 'canvas'} at dpr ${s.dpr}`, s.ms >= 20 ? 'headless timing can be slower than a real screen; look at it on the device' : '');
      rec(s.dpr <= 2.001, `${label}: pixel ratio capped (${s.dpr})`, '');
    }
    const hijack = await p.b.evaluate(`(() => { const s = getComputedStyle(document.documentElement), b = getComputedStyle(document.body); return (s.overflow === 'hidden' || b.overflow === 'hidden') && document.documentElement.scrollHeight > innerHeight * 1.5; })()`);
    if (label === 'desktop') rec(!hijack, 'native scrolling left alone', hijack ? 'the page hides overflow on a tall document: scrolling has been taken over' : '');
    if (label === 'desktop') {
      const soft = await p.b.evaluate(`[...document.querySelectorAll('[data-depth]')].filter((n) => { const t = getComputedStyle(n).translate; if (!t || t === 'none') return false; return t.split(' ').some((v) => Math.abs(parseFloat(v) * devicePixelRatio - Math.round(parseFloat(v) * devicePixelRatio)) > 0.02); }).length`);
      rec(true, 'layers checked for whole-pixel rest positions', soft ? `${soft} layer(s) were mid-move when sampled` : '');
    }
    p.done();
  }
  // 2. reduced motion: must still show a finished frame, and must hold still
  {
    const p = await openPage(html, 1440, 900, 1, { live: true, reduced: true });
    await sleep(600); const a = md5(await p.b.shot('png')); await sleep(900); const b2 = md5(await p.b.shot('png'));
    rec(a === b2, 'reduced motion: holds a still frame', a === b2 ? '' : 'the page keeps moving when the visitor asked for reduced motion');
    // ...and that frame must show something. A page whose entrance never plays for this visitor holds perfectly still
    // and is blank. Two tests: the stage's words must be visible, and the picture must not be one flat colour.
    const flat = await p.b.evaluate(ONE_COLOUR((await p.b.shot('png')).toString('base64'))).catch(() => null);
    const words = ((await p.b.evaluate(REDUCED_WORDS).catch(() => null)) || []).filter((s) => s.all > 0);
    if (words.length) {
      const none = words.filter((s) => s.seen === 0), few = words.filter((s) => s.seen > 0 && s.seen < s.all * 0.25), sum = (k) => words.reduce((n, s) => n + s[k], 0);
      rec(none.length ? false : few.length ? null : true, `reduced motion: ${words.length > 1 ? `each of the ${words.length} stages shows` : 'the still frame shows'} its words (${sum('seen')} of ${sum('all')} characters visible)`,
        none.length ? `${none.map((s) => `${s.sel} shows none of its ${s.all} characters`).join('; ')}. Set \`still\` in Sandpaper.create to a time when the piece has landed and its words are on screen, and draw entrances from the timeline (t), not from a clock that reduced motion never starts`
          : few.length ? `${few.map((s) => `${s.sel} shows ${s.seen} of ${s.all}`).join('; ')}: most of the text is hidden in this frame. Look at it: node sandpaper.mjs stills page.html --reduced` : '');
    }
    if (flat != null) rec(flat < 0.995, 'reduced motion: the still frame is not blank', flat < 0.995 ? '' : `${(flat * 100).toFixed(1)}% of the frame is one flat colour. Look at it: node sandpaper.mjs stills page.html --reduced`);
    p.done();
  }
  // 3. determinism: the same time must draw the same pixels, whatever was drawn before it
  {
    const [W, H] = peekSize(html) || [1280, 720];
    const p = await openPage(html, W, H, 1);
    const d = p.info.duration || 4, ta = d * 0.3, tb = d * 0.7;
    await p.seek(ta); const shotA = await p.b.shot('png'), a = md5(shotA); await p.seek(tb); const b2 = md5(await p.b.shot('png')); await p.seek(ta); const shotC = await p.b.shot('png'), c = md5(shotC);
    // Identical bytes is the bar. DOM layers resting on fractional pixels can differ by a hair between two
    // draws of the same state (the browser reuses a layer it rasterised at another offset), so when the
    // bytes differ the two frames are compared: a faint edge difference is reported, a real one fails.
    let same = a === c, note = '';
    if (!same && ffmpegOk) {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sandpaper-det-')); fs.writeFileSync(path.join(tmp, 'a.png'), shotA); fs.writeFileSync(path.join(tmp, 'c.png'), shotC);
      const out = spawnSync('ffmpeg', ['-loglevel', 'error', '-i', path.join(tmp, 'a.png'), '-i', path.join(tmp, 'c.png'), '-filter_complex', '[0][1]psnr=stats_file=-', '-f', 'null', '-']).stdout.toString();
      fs.rmSync(tmp, { recursive: true, force: true });
      const m = /psnr_avg:(\S+)/.exec(out), db = m ? (m[1] === 'inf' ? 99 : Number(m[1])) : 0;
      if (db >= 44) { same = null; note = `two draws of the same moment differ by under 2 levels of 255 (${db.toFixed(0)} dB): the browser compositing DOM layers, not visible`; }
      else note = `two draws of the same moment differ visibly (${db.toFixed(0)} dB): something reads the clock, Math.random() or the previous frame. Use t and sp.rand(seed)`;
    }
    rec(same, 'deterministic: seek(t) draws the same frame every time', same === true ? '' : note || 'something reads the clock or Math.random(): use t and sp.rand(seed)');
    if (p.info.duration) rec(a !== b2 ? true : null, 'the timeline moves', a !== b2 ? '' : 'two different times drew the same frame');
    // 3b. every block of text must show at some point. Each stage is brought into view and stepped through 13 moments
    // of its own timeline; a headline, caption or card whose words are never visible at any of them is a fault that
    // a single still can miss (an entrance that never finishes, an opacity left at 0, text parked off screen).
    {
      const stages = await p.b.evaluate(`Sandpaper.instances.slice(0, 16).map((s, i) => { s.el.setAttribute('data-sp-check', i); return { sel: s.el.id ? '#' + s.el.id : s.el.tagName.toLowerCase() + (s.el.classList[0] ? '.' + s.el.classList[0] : ''), duration: s.duration || 0 }; })`).catch(() => []);
      const never = []; let blocks = 0, withWords = 0; const N = 12;
      for (let i = 0; i < stages.length; i++) {
        // The same words can be on the page more than once: a wipe that cuts a scene into strips, each a copy showing
        // its own slice, or one title in four styles with one shown at a time. So text is judged by what it says:
        // every block with the same tag and the same words is one group, and each letter counts once it has shown
        // in any of them.
        const dur = stages[i].duration || 6, times = [...Array.from({ length: N }, (_, k) => (dur * (k + 0.5)) / N), dur], groups = new Map();
        await p.b.evaluate(`window.SANDPAPER.stage = '[data-sp-check="${i}"]'`);
        for (const t of times) {
          await p.seek(t);
          const byBlock = new Map();
          for (const [b, text, on, tag, label] of await p.b.evaluate(STAGE_WORDS(i)).catch(() => [])) { if (!byBlock.has(b)) byBlock.set(b, { tag, label, nodes: [] }); byBlock.get(b).nodes.push([text, on]); }
          for (const b of byBlock.values()) {
            const words = b.nodes.map((n) => n[0]).join(''), key = b.tag + '|' + words;
            if (!groups.has(key)) groups.set(key, { label: b.tag + b.label, marks: new Uint8Array(words.length) });
            const g = groups.get(key); let off = 0;
            for (const [text, on] of b.nodes) { if (on) g.marks.fill(1, off, off + text.length); off += text.length; }
          }
        }
        if (groups.size) withWords++;
        for (const g of groups.values()) {
          blocks++;
          const on = g.marks.reduce((x, v) => x + v, 0);
          if (on < g.marks.length * 0.5) never.push(`${stages[i].sel}: ${g.label} (${on} of ${g.marks.length} characters ever visible)`);
        }
      }
      await p.b.evaluate('window.SANDPAPER.stage = null');
      if (blocks) rec(never.length === 0, `timeline: every block of text shows at some point (${blocks} block${blocks > 1 ? 's' : ''} in ${withWords} stage${withWords > 1 ? 's' : ''}, ${N + 1} moments each)`,
        never.length ? `never visible on the timeline: ${never.slice(0, 6).join('; ')}${never.length > 6 ? `; and ${never.length - 6} more` : ''}. Look for an entrance that never finishes, an opacity left at 0, or text parked off screen or clipped. Text meant to show only on hover or in another state: mark it data-optional` : '');
    }
    p.done();
  }
  // 4. lint (scripts/flow.mjs): clocks, random, timers, transitions, fonts that did not load
  await FX().lint(html, rec);
  log(`Sandpaper check: ${rel(html)}\n`);
  for (const [ok, name, detail] of results) log(`  ${ok === true ? 'pass' : ok === false ? 'FAIL' : 'look'}  ${name}${detail ? '\n        ' + detail : ''}`);
  log(fails ? `\n${fails} to fix.` : '\nAll hard checks pass.');
  process.exit(fails ? 1 : 0);
}

// ---------------------------------------------------------------- bundle --folder
// A folder that stands on its own: the page as index.html with everything it loads beside it under relative
// paths, nothing reaching up with ../. This is the shape to publish as a multi-file page (a Claude artifact made
// from files, or any static host). three.js comes from the CDN unless --offline copies the vendored files in.
function folder(html, dir, src) {
  const out = path.resolve(opt('--folder', ''));
  if (out === dir || dir.startsWith(out + path.sep)) die('--folder must be a new folder, not the page\'s own or one above it.');
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  const local = (u) => !/^(https?:|data:|blob:|\/\/|#)/.test(u) && fs.existsSync(path.resolve(dir, u.split('?')[0]));
  const flat = (u) => u.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '');                  // ../runtime/x.js becomes runtime/x.js
  const copied = new Set();
  const copy = (u) => { const to = path.join(out, flat(u.split('?')[0])); if (!copied.has(to)) { copied.add(to); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.cpSync(path.resolve(dir, u.split('?')[0]), to, { recursive: true }); } return flat(u); };
  // three.js: a quoted path into vendor/
  src = src.replace(/(['"])((?:\.\.?\/)*vendor\/three\.module\.min\.js)\1/g, (m, q, u) => {
    if (!has('--offline')) return q + 'https://cdnjs.cloudflare.com/ajax/libs/three.js/0.187.0/three.module.min.js' + q;
    copy(u); copy(u.replace('three.module.min.js', 'three.core.js')); return q + flat(u) + q;
  });
  src = src.replace(/(<(?:script|img|source|video|a|link)\b[^>]*?\s(?:src|href|poster)=["'])([^"']+)(["'])/g, (m, a, u, z) => (local(u) ? a + copy(u) + z : m));
  src = src.replace(/url\((["']?)([^"')]+)\1\)/g, (m, q, u) => (local(u) ? `url("${copy(u)}")` : m));
  // frame sets: the manifest's whole folder goes along
  src = src.replace(/manifest:\s*(['"])([^'"]+\.json)\1/g, (m, q, u) => { if (!local(u)) return m; copy(path.dirname(u) + '/'); return `manifest: ${q}${flat(u)}${q}`; });
  fs.writeFileSync(path.join(out, 'index.html'), src);
  const files = fs.readdirSync(out, { recursive: true }).filter((f) => fs.statSync(path.join(out, f)).isFile());
  const bytes = files.reduce((n, f) => n + fs.statSync(path.join(out, f)).size, 0);
  log(`Folder: ${rel(out)}/  (${files.length} files, ${(bytes / 1048576).toFixed(1)} MB)  open index.html from a server, or publish the folder`);
  const up = [...src.matchAll(/["'`(]((?:\.\.\/)+[\w.\/-]+)/g)].map((m) => m[1]);
  if (up.length) log(`  still reaching outside the folder: ${[...new Set(up)].join(', ')}`);
  process.exit(0);
}

// ---------------------------------------------------------------- bundle
// One self contained HTML file: local scripts, styles and images are inlined. three.js stays on the
// CDN unless --offline, which inlines the vendored copy too (about 750 KB).
async function bundle() {
  const html = pageArg(); const dir = path.dirname(html);
  let src = fs.readFileSync(html, 'utf8');
  if (opt('--folder', null)) return folder(html, dir, src);
  const local = (u) => !/^(https?:|data:|blob:|\/\/)/.test(u) && fs.existsSync(path.resolve(dir, u.split('?')[0]));
  const read = (u) => fs.readFileSync(path.resolve(dir, u.split('?')[0]));
  const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml', '.gif': 'image/gif', '.mp4': 'video/mp4' };
  const dataURI = (u) => `data:${MIME[path.extname(u.split('?')[0]).toLowerCase()] || 'application/octet-stream'};base64,${read(u).toString('base64')}`;
  src = src.replace(/<head>/i, (m) => m + '\n<script>window.__SANDPAPER_BUNDLE__ = true;</script>');     // a page can tell it has no files beside it
  src = src.replace(/<script([^>]*?)\ssrc=["']([^"']+)["']([^>]*)><\/script>/g, (m, a, u, b) => (local(u) ? `<script${a}${b}>\n${read(u).toString().replace(/<\/script/g, '<\\/script')}\n</script>` : m));
  src = src.replace(/<link([^>]*?)rel=["']stylesheet["']([^>]*?)href=["']([^"']+)["']([^>]*)>/g, (m, a, b, u) => (local(u) ? `<style>\n${read(u)}\n</style>` : m));
  src = src.replace(/(<(?:img|source|video)[^>]*?\s(?:src|poster)=["'])([^"']+)(["'])/g, (m, a, u, z) => (local(u) ? a + dataURI(u) + z : m));
  src = src.replace(/url\((["']?)([^"')]+)\1\)/g, (m, q, u) => (local(u) && MIME[path.extname(u).toLowerCase()] ? `url("${dataURI(u)}")` : m));
  // --inline-frames: pack a frame set into the page too (the phone set by default, --inline-frames full for the large one)
  if (has('--inline-frames')) {
    src = src.replace(/manifest:\s*(['"])([^'"]+\.json)\1/g, (m0, q, u) => {
      if (!local(u)) return m0;
      const mf = JSON.parse(read(u)), mdir = path.dirname(u), full = opt('--inline-frames', '') === 'full';
      const set = !full && mf.mobile ? mf.mobile : mf;
      const at = (pat, i) => path.join(mdir, pat.replace(/%0(\d)d/, (_, n) => String(i + 1).padStart(Number(n), '0')));
      const frames = []; for (let i = 0; i < mf.count; i++) frames.push(dataURI(at(set.pattern, i)));
      const packed = { count: mf.count, width: set.width, height: set.height, duration: mf.duration, frames, poster: mf.poster ? dataURI(path.join(mdir, mf.poster)) : undefined };
      return 'manifest: ' + JSON.stringify(packed).replace(/<\/script/g, '<\\/script');
    });
  }
  if (has('--offline')) {
    const v = path.join(SKILL, 'vendor');
    const tag = (id, f) => `<script type="text/plain" id="${id}">${fs.readFileSync(path.join(v, f), 'utf8').replace(/<\/script/g, '<\\/script')}</script>`;
    src = src.replace(/<\/head>/i, () => `${tag('sp-three-core', 'three.core.js')}\n${tag('sp-three-module', 'three.module.min.js')}\n</head>`);   // a function, so `$&` and friends inside the library are not read as replacement patterns
  }
  const out = path.resolve(opt('--out', html.replace(/\.html?$/i, '.bundle.html')));
  fs.writeFileSync(out, src);
  const left = [...src.matchAll(/(?:src|href)=["'](?!https?:|data:|#|blob:)([^"']+\.(?:js|css|png|jpe?g|webp|avif|svg|mp4|json))["']/g)].map((m) => m[1]);
  log(`Bundled: ${rel(out)}  (${(fs.statSync(out).size / 1024).toFixed(0)} KB)`);
  if (left.length) log(`  still separate files: ${[...new Set(left)].join(', ')}`);
  if (/Sandpaper\.frames\(/.test(src) && !has('--inline-frames')) log('  note: frame sets are loaded at run time and stay as separate files. Pass --inline-frames to pack them in.');
  process.exit(0);
}

// ---------------------------------------------------------------- preview
async function preview() {
  const html = pageArg(); const root = serveRoot(html);
  const server = await serve(root, num('--port', 8791));
  log(`Preview: http://127.0.0.1:${server.address().port}/${path.relative(root, html).split(path.sep).map(encodeURIComponent).join('/')}\nCtrl+C to stop.`);
}

// ---------------------------------------------------------------- go
try { await COMMANDS[cmd](); } catch (e) { die(e && e.message ? e.message : String(e)); }      // the exit handlers close the browser
