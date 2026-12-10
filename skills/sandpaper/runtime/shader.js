/* Sandpaper Shader engine: one raw WebGL2 fragment shader, full canvas. Load after sandpaper.js.
 *
 * For gradients, fluid, raymarched objects, bokeh fields and depth-map photo parallax. A shader
 * is sharp at any resolution and costs one draw call, so it is the fastest way to fill a screen.
 *
 *   Sandpaper.shader(sp, {
 *     fragment: `vec4 image(vec2 p, vec2 uv) { return vec4(mixOk(uBg, uAccent, uv.y), 1.); }`,
 *     uniforms: { uWarp: 0.4, uTint: [1, .5, .2], uPulse: (t) => Math.sin(t) },
 *     textures: { uPhoto: 'photo.jpg' },      // also declares vec2 uPhotoSize
 *     tonemap: false,                          // true when image() returns linear light (raymarching)
 *   });
 *
 * You write image(p, uv). p is centred with y up: the height always runs -1 to 1 and x runs
 * -aspect to aspect, so shapes keep their proportions at any size. uv is 0..1 from the bottom left.
 * Always there: uTime uRes uAspect uViewer(vec3) uPointer uScroll uProgress uSeed, the look's
 * colours uBg uBg2 uFg uAccent uAccent2 uAccent3 (sRGB), and SP_TIER (1 to 3) as a #define.
 * #include <noise>, <sdf> or <ray> pulls in the library below. The look's grain, vignette, light
 * leak and dither are applied after image() unless finish: false.
 */
(function (root) {
  'use strict';
  const SP = root.Sandpaper; if (!SP) throw new Error('Load sandpaper.js before shader.js');

  SP.glsl.noise = `
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y); }
float noise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  float n = i.x + i.y * 57. + i.z * 113.;
  return mix(mix(mix(hash11(n), hash11(n + 1.), f.x), mix(hash11(n + 57.), hash11(n + 58.), f.x), f.y),
             mix(mix(hash11(n + 113.), hash11(n + 114.), f.x), mix(hash11(n + 170.), hash11(n + 171.), f.x), f.y), f.z); }
// simplex noise, -1..1 (Ian McEwan, Ashima Arts, MIT)
vec3 _perm(vec3 x){ return mod(((x * 34.) + 1.) * x, 289.); }
float snoise(vec2 v){ const vec4 C = vec4(.211324865405187, .366025403784439, -.577350269189626, .024390243902439);
  vec2 i = floor(v + dot(v, C.yy)), x0 = v - i + dot(i, C.xx); vec2 i1 = (x0.x > x0.y) ? vec2(1., 0.) : vec2(0., 1.);
  vec4 x12 = x0.xyxy + C.xxzz; x12.xy -= i1; i = mod(i, 289.);
  vec3 p = _perm(_perm(i.y + vec3(0., i1.y, 1.)) + i.x + vec3(0., i1.x, 1.));
  vec3 m = max(.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.); m = m * m; m = m * m;
  vec3 x = 2. * fract(p * C.www) - 1., h = abs(x) - .5, ox = floor(x + .5), a0 = x - ox;
  m *= 1.79284291400159 - .85373472095314 * (a0 * a0 + h * h);
  vec3 g; g.x = a0.x * x0.x + h.x * x0.y; g.yz = a0.yz * x12.xz + h.yz * x12.yw; return 130. * dot(m, g); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * noise(p); p = p * 2.02 + 17.3; a *= .5; } return s; }
float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * noise(p); p = p * 2.02 + 17.3; a *= .5; } return s; }
`;
  SP.glsl.sdf = `
float sdSphere(vec3 p, float r){ return length(p) - r; }
float sdBox(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.); }
float sdRoundBox(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float sdTorus(vec3 p, vec2 t){ vec2 q = vec2(length(p.xz) - t.x, p.y); return length(q) - t.y; }
float sdCapsule(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; return length(pa - ba * sat(dot(pa, ba) / dot(ba, ba))) - r; }
float sdCylinder(vec3 p, float h, float r){ vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h); return min(max(d.x, d.y), 0.) + length(max(d, 0.)); }
float sdPlane(vec3 p, float h){ return p.y - h; }
// smooth union: blends two shapes like soft clay. k is the blend radius
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k){ return -smin(-a, -b, k); }
`;
  // Raymarching. Define  float map(vec3 p)  before  #include <ray>.
  // The camera is an off-axis window: the screen is a pane of glass at z = 0 (height -1..1) and the
  // eye sits uCamera.z in front of it, moved sideways by the viewer. Things at z < 0 are behind the glass.
  SP.glsl.ray = `
void spCamera(vec2 p, out vec3 ro, out vec3 rd){ ro = vec3(uViewer.xy * uCamera.xy, uCamera.z); rd = normalize(vec3(p, 0.) - ro); }
float spMarch(vec3 ro, vec3 rd, float tmax){ float t = 0.;
  for (int i = 0; i < 48 + SP_TIER * 24; i++){ float d = map(ro + rd * t); if (d < .0008 * t + .0004) break; t += d; if (t > tmax) break; } return t; }
vec3 spNormal(vec3 p){ const vec2 e = vec2(.0012, -.0012); return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx)); }
float spShadow(vec3 ro, vec3 rd, float k){ float res = 1., t = .02;
  for (int i = 0; i < 12 + SP_TIER * 8; i++){ float h = map(ro + rd * t); res = min(res, k * h / t); t += clamp(h, .01, .25); if (res < .003 || t > 6.) break; } return sat(res); }
float spAO(vec3 p, vec3 n){ float o = 0., s = 1.; for (int i = 0; i < 5; i++){ float h = .01 + .12 * float(i) / 4.; o += (h - map(p + n * h)) * s; s *= .9; } return sat(1. - 2.2 * o); }
`;

  SP.shader = function (sp, o = {}) {
    // Every pixel of a shader is worked out from scratch each frame, and soft shapes hide a lower resolution well,
    // so a shader stage asks for half the usual pixel budget. { pixelScale: 1 } gives it all back for fine detail.
    sp.pixelScale = o.pixelScale != null ? o.pixelScale : 0.5; if (sp.remeasure) sp.remeasure();
    const canvas = o.canvas || document.createElement('canvas');
    if (!o.canvas) { canvas.className = 'sp-canvas'; sp.el.prepend(canvas); }
    const gl = canvas.getContext('webgl2', { alpha: !!o.alpha, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: sp.rendering });
    if (!gl) { sp.fail('WebGL2 is not available'); return null; }
    const user = Object.assign({}, o.uniforms), texSpec = o.textures || {}, textures = {};
    const camera = o.camera || [0.45, 0.3, 3.2];    // viewer travel in x and y, and eye distance
    let prog = null, loc = {}, builtTier = -1;

    const kind = (v) => { v = typeof v === 'function' ? v(0, sp) : v; return typeof v === 'number' ? 'float' : 'vec' + v.length; };
    function source() {
      let body = o.fragment || 'vec4 image(vec2 p, vec2 uv){ return vec4(mixOk(uBg, uBg2, uv.y), 1.); }';
      body = body.replace(/#include\s*<(\w+)>/g, (m, n) => { if (!SP.glsl[n]) throw new Error('Sandpaper: no shader chunk <' + n + '>'); return SP.glsl[n]; });
      return `#version 300 es
precision highp float;
#define SP_TIER ${Math.max(1, sp.tier)}
uniform float uTime, uAspect, uScroll, uProgress, uSeed, uGrain, uVignette, uLeak, uExposure;
uniform vec2 uRes, uPointer; uniform vec3 uViewer, uCamera, uBg, uBg2, uFg, uAccent, uAccent2, uAccent3;
${Object.keys(user).map((k) => `uniform ${kind(user[k])} ${k};`).join('\n')}
${Object.keys(texSpec).map((k) => `uniform sampler2D ${k}; uniform vec2 ${k}Size;`).join('\n')}
out vec4 fragColor;
${SP.glsl.common}${SP.glsl.finish}
#line 1
${body}
void main(){
  vec2 px = gl_FragCoord.xy, uv = px / uRes, p = (px * 2. - uRes) / uRes.y;
  vec4 c = image(p, uv);
  ${o.tonemap ? 'c.rgb = toSRGB(aces(c.rgb * uExposure));' : ''}
  ${o.finish === false ? '' : 'if (uLeak > 0.) c.rgb = spLeak(c.rgb, uv, uLeak, uTime, mix(uAccent, vec3(1., .62, .28), .7)); c.rgb = spVignette(c.rgb, uv, uVignette); c.rgb = spGrain(c.rgb, px, uRes, uGrain, uTime);'}
  c.rgb = spDither(c.rgb, px);
  fragColor = vec4(sat(c.rgb) * c.a, c.a);
}`;
    }
    function compile(type, src) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { const log = gl.getShaderInfoLog(s); gl.deleteShader(s); throw new Error('Sandpaper shader did not compile:\n' + log); }
      return s;
    }
    function build() {
      const p = gl.createProgram();
      gl.attachShader(p, compile(gl.VERTEX_SHADER, '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
      gl.attachShader(p, compile(gl.FRAGMENT_SHADER, source()));
      gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Sandpaper shader did not link: ' + gl.getProgramInfoLog(p));
      if (prog) gl.deleteProgram(prog);
      prog = p; loc = {}; builtTier = sp.tier; gl.useProgram(p);
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    }
    const U = (n) => (n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(prog, n)));
    function set(n, v) { const l = U(n); if (!l) return; if (typeof v === 'number') gl.uniform1f(l, v); else if (v.length === 2) gl.uniform2f(l, v[0], v[1]); else if (v.length === 3) gl.uniform3f(l, v[0], v[1], v[2]); else gl.uniform4f(l, v[0], v[1], v[2], v[3]); }

    function loadTexture(name, url, unit) {
      return new Promise((ok) => {
        const img = new Image(); img.crossOrigin = 'anonymous'; img.decoding = 'async';
        img.onload = () => {
          const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          textures[name] = { t, unit, w: img.naturalWidth, h: img.naturalHeight }; sp.invalidate(); ok();
        };
        img.onerror = () => { console.error('Sandpaper: could not load texture ' + url); ok(); };
        img.src = url;
      });
    }

    try { build(); } catch (e) { console.error(e.message); if (root.SANDPAPER && sp.rendering) root.SANDPAPER.error = e.message.split('\n').slice(0, 3).join(' '); sp.fail('the shader has an error'); return null; }
    Object.keys(texSpec).forEach((k, i) => sp._wait(loadTexture(k, texSpec[k], i)));
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); prog = null; });
    canvas.addEventListener('webglcontextrestored', () => { try { build(); Object.keys(texSpec).forEach((k, i) => loadTexture(k, texSpec[k], i)); sp.invalidate(); } catch (e) { sp.fail('WebGL could not recover'); } });

    sp._draw((t) => {
      if (!prog || sp.tier === 0) return;
      if (builtTier !== sp.tier) build();
      const [w, h] = sp.pixels();
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h); gl.useProgram(prog);
      const k = sp.look, post = k.post, c = SP.color;
      set('uTime', t); set('uRes', [w, h]); set('uAspect', w / h); set('uScroll', sp.scroll); set('uProgress', sp.progress); set('uSeed', o.seed || 1);
      set('uViewer', [sp.viewer.x, sp.viewer.y, sp.viewer.z]); set('uPointer', [sp.pointer.x * (w / h), sp.pointer.y]); set('uCamera', camera);
      set('uBg', c(k.bg)); set('uBg2', c(k.bg2)); set('uFg', c(k.fg)); set('uAccent', c(k.accent)); set('uAccent2', c(k.accent2)); set('uAccent3', c(k.accent3));
      const f = Object.assign({}, post, o.post);
      set('uGrain', f.grain); set('uVignette', f.vignette); set('uLeak', f.leak); set('uExposure', f.exposure);
      for (const n in user) { const v = user[n]; set(n, typeof v === 'function' ? v(t, sp) : v); }
      for (const n in textures) { const x = textures[n]; gl.activeTexture(gl.TEXTURE0 + x.unit); gl.bindTexture(gl.TEXTURE_2D, x.t); gl.uniform1i(U(n), x.unit); set(n + 'Size', [x.w, x.h]); }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
    return { canvas, gl, uniforms: user, post: (o.post = o.post || {}), set(n, v) { user[n] = v; sp.invalidate(); } };
  };
})(typeof window !== 'undefined' ? window : globalThis);
