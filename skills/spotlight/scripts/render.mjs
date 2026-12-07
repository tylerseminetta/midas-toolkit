#!/usr/bin/env node
// Spotlight renderer: turns a filled in video page (templates/video.html) into an MP4.
// Nothing to install from npm. It needs Node 22 or newer, ffmpeg, and a Chrome style browser
// (Chrome, Edge, Brave or Chromium) that is already on the computer.
// It works offline: it reads the page's folder, writes next to the page, and sends nothing anywhere.
//
//   node render.mjs --doctor                               check this computer has what rendering needs
//   node render.mjs videos/my-ad/video.html                render my-ad.mp4, captions, poster, strip and check sheet
//   node render.mjs videos/my-ad/video.html --voice Samantha   read each scene's say line aloud first (macOS voices)
//   node render.mjs videos/my-ad/video.html --stills mid   one PNG from the middle of every scene, fast
//   node render.mjs videos/my-ad/video.html --stills 0.5,3,9   or just those moments
//   node render.mjs videos/my-ad/video.html --preview      serve the page so you can watch it with sound
//   node render.mjs --prep raw/IMG_1.MOV raw/IMG_2.MOV --to videos/my-ad/clips
//                                                          make phone clips easy to edit, plus a frame sheet each
//   node render.mjs --voices                               list the voices this Mac has
//
// Flags for rendering: --out file.mp4, --fps 30, --crf 18, --no-check (skip the check sheet)

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const opt = (f, d) => { const i = argv.indexOf(f); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const die = (msg) => { console.error('\n' + msg + '\n'); process.exit(1); };
const log = (...a) => console.log(...a);

const INSTALL = {
  node: { darwin: 'brew install node   (or the installer from nodejs.org)', win32: 'winget install OpenJS.NodeJS', linux: 'sudo apt install nodejs   (or nodejs.org; Ubuntu may need a newer version from nodesource)' },
  ffmpeg: { darwin: 'brew install ffmpeg   (Homebrew is free at brew.sh)', win32: 'winget install Gyan.FFmpeg', linux: 'sudo apt install ffmpeg' },
  browser: { darwin: 'install Google Chrome from google.com/chrome', win32: 'Microsoft Edge is already there; if not, install Google Chrome', linux: 'sudo apt install chromium   (or install Google Chrome)' },
};
const how = (k) => INSTALL[k][process.platform] || INSTALL[k].linux;
const nodeOk = Number(process.versions.node.split('.')[0]) >= 22;
const ffmpegOk = spawnSync('ffmpeg', ['-version']).status === 0;

if (has('--doctor')) {
  const b = findBrowser();
  const voice = process.platform === 'darwin' && spawnSync('say', ['-v', '?']).status === 0;
  const line = (ok, name, detail) => log(`${ok ? '  ok      ' : '  MISSING '} ${name}${detail ? ': ' + detail : ''}`);
  log('Spotlight setup check\n');
  line(nodeOk, 'Node 22 or newer', nodeOk ? process.version : `found ${process.version}. Install: ${how('node')}`);
  line(ffmpegOk, 'ffmpeg', ffmpegOk ? spawnSync('ffmpeg', ['-version']).stdout.toString().split('\n')[0].split(' Copyright')[0] : `Install: ${how('ffmpeg')}`);
  line(!!b, 'Chrome style browser', b || `Install: ${how('browser')}. Or set CHROME_PATH to one.`);
  log(`  ${voice ? 'ok      ' : 'optional'} built in voiceover: ${voice ? 'macOS voices available' : 'only on a Mac. Captions work everywhere.'}`);
  const ready = nodeOk && ffmpegOk && b;
  log(ready ? '\nReady to render.' : '\nInstall what is missing, then run this again. Until then the skill can still write the script, the storyboard and a page that plays in any browser.');
  process.exit(ready ? 0 : 1);
}
if (!nodeOk) die(`Node 22 or newer is needed (this is ${process.version}). Install: ${how('node')}`);
if (!ffmpegOk) die(`ffmpeg is needed and was not found. Install: ${how('ffmpeg')}`);

if (has('--voices')) {
  if (process.platform !== 'darwin') die('Listing voices uses the macOS say command. On other systems, put your own voice/01.wav, 02.wav files next to the page.');
  const out = spawnSync('say', ['-v', '?']).stdout.toString().split('\n').filter((l) => /\ben_/.test(l));
  log(out.join('\n'));
  process.exit(0);
}
if (has('--prep')) await prep();
else await main();

// ---------------------------------------------------------------- prep phone clips
async function prep() {
  const i = argv.indexOf('--prep');
  const files = [];
  for (let k = i + 1; k < argv.length && !argv[k].startsWith('--'); k++) files.push(argv[k]);
  const to = path.resolve(opt('--to', 'clips'));
  const vertical = !has('--horizontal');
  if (!files.length) die('Give the clips to prepare: --prep a.mov b.mp4 --to videos/my-ad/clips');
  fs.mkdirSync(to, { recursive: true });
  const short = vertical ? 'scale=1080:1920:force_original_aspect_ratio=increase:force_divisible_by=2' : 'scale=1920:1080:force_original_aspect_ratio=increase:force_divisible_by=2';
  let n = fs.readdirSync(to).filter((f) => /^\d\d\.mp4$/.test(f)).length;
  for (const f of files) {
    n++;
    const name = String(n).padStart(2, '0');
    const out = path.join(to, name + '.mp4');
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-vf', `${short},fps=30,format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-g', '15',
      '-c:a', 'aac', '-b:a', '160k', '-ac', '2', '-movflags', '+faststart', out], { stdio: 'inherit' });
    if (r.status !== 0) { fs.rmSync(out, { force: true }); log(`  could not read ${f}, skipped`); n--; continue; }
    const dur = probeDuration(out);
    const sheet = path.join(to, name + '.sheet.jpg');
    const cols = 8, rows = Math.max(1, Math.ceil((Math.floor(dur) + 1) / cols));
    spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', out, '-vf', `fps=1,scale=${vertical ? 180 : 320}:-2,tile=${cols}x${rows}:padding=4:color=white`, '-frames:v', '1', '-update', '1', sheet]);
    const hasAudio = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', out]).stdout.toString().trim() !== '';
    log(`${path.relative(process.cwd(), out)}  ${dur.toFixed(1)}s${hasAudio ? '  has sound' : ''}  (from ${path.basename(f)})`);
    log(`   frame sheet: ${path.relative(process.cwd(), sheet)}  (one frame per second, left to right, so tile k is second k)`);
  }
}
function probeDuration(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]);
  return parseFloat(r.stdout.toString()) || 0;
}

// ---------------------------------------------------------------- browser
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

async function openBrowser(W, H) {
  const exe = findBrowser();
  if (!exe) die(`No Chrome style browser found. ${how('browser')}, or set CHROME_PATH to Chrome, Edge, Brave or Chromium.`);
  // a throwaway profile, so your own browser's logins, cookies and history are never touched
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'spotlight-'));
  const quiet = ['--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-default-apps', '--disable-extensions',
    '--disable-client-side-phishing-detection', '--disable-domain-reliability', '--no-pings', '--metrics-recording-only', '--disable-features=Translate,OptimizationHints,MediaRouter'];
  const proc = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--hide-scrollbars', '--mute-audio', ...quiet,
    '--autoplay-policy=no-user-gesture-required', '--force-device-scale-factor=1', `--window-size=${W},${H}`, '--no-first-run', '--no-default-browser-check', 'about:blank'],
    { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsUrl = await new Promise((ok, bad) => {
    let buf = '';
    const timer = setTimeout(() => bad(new Error('the browser did not start')), 30000);
    proc.stderr.on('data', (d) => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(timer); ok(m[1]); } });
    proc.on('exit', () => bad(new Error('the browser closed while starting')));
  });
  const close = () => { try { proc.kill(); } catch {} setTimeout(() => fs.rmSync(profile, { recursive: true, force: true }), 500); };
  process.on('exit', close);
  process.on('SIGINT', () => { close(); process.exit(130); });

  const ws = new WebSocket(wsUrl);
  await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = () => bad(new Error('could not talk to the browser')); });
  let id = 0; const waiting = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && waiting.has(m.id)) { const w = waiting.get(m.id); waiting.delete(m.id); m.error ? w.bad(new Error(m.error.message)) : w.ok(m.result); }
  };
  const send = (method, params = {}, sessionId) => new Promise((ok, bad) => { const i = ++id; waiting.set(i, { ok, bad }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const page = (method, params) => send(method, params, sessionId);
  await page('Page.enable');
  await page('Runtime.enable');
  await page('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  const evaluate = async (expression) => {
    const r = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text);
    return r.result.value;
  };
  return { page, evaluate, close };
}

// ---------------------------------------------------------------- a small file server for the page's folder
function serve(root, port = 0) {
  const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf' };
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]);
    const file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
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

// ---------------------------------------------------------------- voiceover with macOS say
function makeVoice(dir, scenes, voice, rate) {
  if (process.platform !== 'darwin') { log('Voiceover: the free built in voice needs a Mac. Skipping. You can drop your own voice/01.wav, 02.wav files next to the page.'); return false; }
  const vdir = path.join(dir, 'voice');
  fs.mkdirSync(vdir, { recursive: true });
  let made = 0;
  scenes.forEach((s, i) => {
    const base = path.join(vdir, String(i + 1).padStart(2, '0'));
    if (!s.say) { for (const ext of ['.wav', '.txt']) fs.rmSync(base + ext, { force: true }); return; }
    const key = `${voice}|${rate}|${s.say}`;
    if (fs.existsSync(base + '.wav') && fs.existsSync(base + '.txt') && fs.readFileSync(base + '.txt', 'utf8') === key) return;
    const aiff = base + '.aiff';
    const args = ['-v', voice, '-o', aiff];
    if (rate) args.push('-r', String(rate));
    const r = spawnSync('say', [...args, s.say.replace(/[*]/g, '')]);
    if (r.status !== 0) die(`The voice "${voice}" did not work. Run: node render.mjs --voices`);
    spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', aiff, '-ar', '48000', '-ac', '1', base + '.wav']);
    fs.rmSync(aiff, { force: true });
    fs.writeFileSync(base + '.txt', key);
    made++;
  });
  log(`Voiceover: ${voice}${made ? `, ${made} line${made > 1 ? 's' : ''} recorded` : ', up to date'}`);
  return true;
}

function pickEncoder() {
  const list = spawnSync('ffmpeg', ['-hide_banner', '-encoders']).stdout.toString();
  if (/\blibx264\b/.test(list)) return ['-c:v', 'libx264', '-preset', 'medium', '-crf', opt('--crf', '18'), '-profile:v', 'high'];
  if (/\bh264_videotoolbox\b/.test(list)) return ['-c:v', 'h264_videotoolbox', '-b:v', '12M'];
  if (/\blibopenh264\b/.test(list)) return ['-c:v', 'libopenh264', '-b:v', '12M'];
  return ['-c:v', 'mpeg4', '-q:v', '3'];
}

// ---------------------------------------------------------------- render
async function main() {
  const htmlArg = argv.find((a) => a.endsWith('.html'));
  if (!htmlArg) die('Usage: node render.mjs path/to/video.html [--voice Samantha] [--stills 1,4] [--preview]');
  const html = path.resolve(htmlArg);
  if (!fs.existsSync(html)) die('Not found: ' + html);
  const dir = path.dirname(html);
  const server = await serve(dir, has('--preview') ? Number(opt('--port', 8790)) : 0);
  const base = `http://127.0.0.1:${server.address().port}/${encodeURIComponent(path.basename(html))}`;
  const voiceFlag = opt('--voice', null);

  if (has('--preview')) {
    const withVoice = fs.existsSync(path.join(dir, 'voice', '01.wav')) ? '?voice=1' : '';
    log(`Preview: ${base}${withVoice}\nOpen it in a browser, press Play. Ctrl+C to stop.`);
    return;
  }

  // read the page once to learn its size, then (if asked) record the voice and load it again
  const peek = await readSpec(html);
  const [W, H] = peek.size;
  const b = await openBrowser(W, H);
  const load = async (query) => {
    await b.page('Page.navigate', { url: base + '?render=1' + query });
    const t0 = Date.now();
    for (;;) {
      const st = await b.evaluate('window.READY_ERROR || (window.READY === true)').catch(() => false);
      if (st === true) break;
      if (typeof st === 'string') die('The page has an error: ' + st);
      if (Date.now() - t0 > 90000) die('The page did not get ready in 90 seconds. Open it in a browser and look at the console.');
      await new Promise((r) => setTimeout(r, 150));
    }
  };
  await load('');
  const voice = voiceFlag || peek.voice;
  let query = '';
  if (voice) {
    const scenes = await b.evaluate('window.sceneList()');
    if (makeVoice(dir, scenes, voice, peek.rate)) { query = '&voice=1'; await load(query); }
  } else if (fs.existsSync(path.join(dir, 'voice', '01.wav')) && peek.voiceTrue) { query = '&voice=1'; await load(query); }

  const real = await b.evaluate('window.SIZE');
  if (real[0] !== W || real[1] !== H) die('Could not read the format from the page. Keep format: "vertical" (or horizontal, square, portrait) inside window.VIDEO.');
  const duration = await b.evaluate('window.DURATION');
  const fps = Number(opt('--fps', await b.evaluate('window.FPS')));
  const missing = await b.evaluate('window.missing()');
  if (missing.length) log('Warning, these files did not load: ' + missing.join(', '));
  const name = peek.name || path.basename(html, '.html');
  const shot = async (format = 'jpeg') => Buffer.from((await b.page('Page.captureScreenshot', { format, quality: format === 'jpeg' ? 92 : undefined, optimizeForSpeed: true, clip: { x: 0, y: 0, width: W, height: H, scale: 1 } })).data, 'base64');

  const sceneInfo = await b.evaluate('window.sceneList()');
  log(`${name}: ${W}x${H}, ${duration.toFixed(1)}s, ${sceneInfo.length} scenes`);
  sceneInfo.forEach((s, i) => log(`  ${String(i + 1).padStart(2)}  ${s.start.toFixed(1).padStart(5)}s to ${(s.start + s.dur).toFixed(1).padStart(5)}s  ${s.type.padEnd(8)} ${s.say ? '"' + s.say.slice(0, 50) + '"' : ''}`));

  const stills = opt('--stills', null);
  if (stills) {
    const sdir = path.join(dir, name + '-stills');
    fs.rmSync(sdir, { recursive: true, force: true });
    fs.mkdirSync(sdir, { recursive: true });
    if (has('--guides')) await b.evaluate('window.setGuides(true)');
    const times = stills === 'mid' ? sceneInfo.map((s) => +(s.start + s.dur * .6).toFixed(2)) : stills.split(',').map(Number);
    for (const t of times) {
      await b.evaluate(`window.seek(${t})`);
      const f = path.join(sdir, `t${t.toFixed(2).padStart(6, '0')}.png`);
      fs.writeFileSync(f, await shot('png'));
      log('still: ' + path.relative(process.cwd(), f));
    }
    b.close(); server.close(); return;
  }

  // sound
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spotlight-audio-'));
  const wav = path.join(tmp, 'mix.wav');
  const bytes = await b.evaluate('window.renderAudioWav()');
  const fd = fs.openSync(wav, 'w');
  for (let at = 0; at < bytes; at += 4 << 20) fs.writeSync(fd, Buffer.from(await b.evaluate(`window.audioChunk(${at}, ${4 << 20})`), 'base64'));
  fs.closeSync(fd);

  // picture
  const out = path.resolve(opt('--out', path.join(dir, name + '.mp4')));
  const total = Math.round(duration * fps);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-i', wav,
    '-map', '0:v', '-map', '1:a', ...pickEncoder(), '-pix_fmt', 'yuv420p', '-r', String(fps), '-c:a', 'aac', '-b:a', '192k',
    '-movflags', '+faststart', '-shortest', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const ffDone = new Promise((ok) => ff.on('close', ok));
  log(`Rendering ${total} frames...`);
  const start = Date.now(); let lastLog = 0;
  for (let i = 0; i < total; i++) {
    await b.evaluate(`window.seek(${i / fps})`);
    if (!ff.stdin.write(await shot())) await new Promise((r) => ff.stdin.once('drain', r));
    if (Date.now() - lastLog > 3000) { lastLog = Date.now(); const rate = (i + 1) / ((Date.now() - start) / 1000); process.stdout.write(`  frame ${i + 1}/${total}, ${rate.toFixed(0)} fps, about ${Math.round((total - i) / rate)}s left\n`); }
  }
  ff.stdin.end();
  const code = await ffDone;
  if (code !== 0) die('ffmpeg could not write the video.');

  // extras: captions file, poster frame, lint, check sheet
  const srt = path.join(dir, name + '.srt');
  const srtText = await b.evaluate('window.captionSRT()');
  if (srtText.trim()) fs.writeFileSync(srt, srtText);
  const poster = path.join(dir, name + '.poster.jpg');
  const scenes = await b.evaluate('window.sceneList()');
  await b.evaluate(`window.seek(${Math.min(duration - .05, scenes[0] ? scenes[0].dur * .75 : 1)})`);
  fs.writeFileSync(poster, await shot());
  const lint = await b.evaluate('window.lintReport()');

  let sheet = null;
  if (!has('--no-check')) {
    await b.evaluate('window.setGuides(true)');
    const sdir = path.join(tmp, 'check');
    fs.mkdirSync(sdir);
    const times = [];
    for (const s of scenes) times.push(s.start + Math.min(s.dur * .6, s.dur - .1));
    const count = times.length;
    for (let i = 0; i < count; i++) { await b.evaluate(`window.seek(${times[i]})`); fs.writeFileSync(path.join(sdir, String(i).padStart(3, '0') + '.jpg'), await shot()); }
    const cols = W > H ? Math.min(4, count) : Math.min(6, count), rows = Math.ceil(count / cols);
    sheet = path.join(dir, name + '.check.jpg');
    spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '1', '-i', path.join(sdir, '%03d.jpg'), '-vf', `scale=${W > H ? 480 : 270}:-2,tile=${cols}x${rows}:padding=6:color=white`, '-frames:v', '1', '-update', '1', sheet]);
  }
  b.close(); server.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.rmSync(path.join(dir, name + '-stills'), { recursive: true, force: true });   // stale once the video exists
  // a strip of the whole video, two frames a second, to look over in one image
  const strip = path.join(dir, name + '.strip.jpg');
  const tiles = Math.ceil(duration * 2), cols = W > H ? 8 : 12, rows = Math.max(1, Math.ceil(tiles / cols));
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', out, '-vf', `fps=2,scale=${W > H ? 240 : 150}:-2,tile=${cols}x${rows}:padding=3:color=white`, '-frames:v', '1', '-update', '1', strip]);

  const mb = (fs.statSync(out).size / 1e6).toFixed(1);
  const secs = ((Date.now() - start) / 1000).toFixed(0);
  log(`\nDone in ${secs}s`);
  log(`  video:    ${path.relative(process.cwd(), out)}  (${mb} MB, ${duration.toFixed(1)}s)`);
  if (srtText.trim()) log(`  captions: ${path.relative(process.cwd(), srt)}  (every say line, for the platform's caption upload)`);
  else log('  captions: none, because no scene has a say line');
  log(`  poster:   ${path.relative(process.cwd(), poster)}`);
  if (sheet) log(`  check:    ${path.relative(process.cwd(), sheet)}  (one frame per scene, red = platform buttons)`);
  if (fs.existsSync(strip)) log(`  strip:    ${path.relative(process.cwd(), strip)}  (two frames a second, left to right, top to bottom)`);
  if (lint.length) {
    log(`\n  ${lint.length} thing${lint.length > 1 ? 's' : ''} to look at:`);
    for (const l of lint) log(`   at ${l.t}s ${l.kind} "${l.text}": ${l.issue}`);
  } else log('  text check: everything sits inside the safe zone');
  process.exit(0);
}

// pull name, format and voice out of the page without running it
async function readSpec(html) {
  const src = fs.readFileSync(html, 'utf8');
  const get = (key) => { const m = new RegExp(`\\b${key}\\s*:\\s*["']([^"']+)["']`).exec(src); return m ? m[1] : null; };
  const SIZES = { vertical: [1080, 1920], horizontal: [1920, 1080], square: [1080, 1080], portrait: [1080, 1350] };
  const voiceM = /\bvoice\s*:\s*(true|null|false|["'][^"']*["'])/.exec(src);
  const rateM = /\bvoiceRate\s*:\s*(\d+)/.exec(src);
  const voiceRaw = voiceM ? voiceM[1] : 'null';
  return {
    name: get('name'),
    size: SIZES[get('format')] || SIZES.vertical,
    voice: /^["']/.test(voiceRaw) ? voiceRaw.slice(1, -1) || null : null,
    voiceTrue: voiceRaw === 'true',
    rate: rateM ? Number(rateM[1]) : null,
  };
}
