/* Sandpaper Scene engine: three.js with the defaults that make 3D look expensive. Load after sandpaper.js.
 *
 * Bare three.js looks cheap: flat light, no reflections, no tone mapping, jagged edges, no shadows.
 * This sets up what a lighting artist would: a studio light rig baked into an environment map, a
 * filmic finish pass (bloom, halation, streaks, depth of field, vignette, grain), contact shadows,
 * a light that follows the viewer, and an off-axis "window" camera. Only three.js core is needed
 * (cdnjs hosts no add-ons), so everything here is built from core.
 *
 *   const THREE = await Sandpaper.three();                 // CDN, or the inlined copy in a bundle
 *   const S = Sandpaper.scene(sp, THREE, { frame: [6, 3.6], fov: 28 });
 *   S.add(new THREE.Mesh(S.roundedBox(1.4, 1.4, 1.4, 0.3), S.material('glass')));
 *   S.contactShadow({ y: -1.1 });
 *   return (t) => { ...move things for time t... };        // from inside sp.scene()
 *
 * The camera: the screen is a pane of glass at z = 0. `frame` is the least world width and height
 * that must stay visible on it at any aspect ratio. Things at z < 0 are behind the glass, z > 0 pokes
 * out toward the viewer. The viewer moves the eye, and the frustum is skewed to keep the glass fixed.
 */
(function (root) {
  'use strict';
  const SP = root.Sandpaper; if (!SP) throw new Error('Load sandpaper.js before scene.js');
  const doc = root.document;

  SP.THREE_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/0.187.0/three.module.min.js';
  // three(local?): the inlined copy if the page was bundled --offline, else a local file if given, else the CDN.
  let threeOnce = null;                                  // one copy per page, however many scenes ask
  SP.three = (local) => threeOnce || (threeOnce = loadThree(local).catch((e) => { threeOnce = null; throw e; }));
  async function loadThree(local) {
    if (root.THREE && root.THREE.WebGLRenderer) return root.THREE;
    const core = doc.getElementById('sp-three-core'), mod = doc.getElementById('sp-three-module');
    if (core && mod) {
      const blob = (text) => URL.createObjectURL(new Blob([text], { type: 'text/javascript' }));
      const coreUrl = blob(core.textContent);
      return import(blob(mod.textContent.replace(/from\s*["']\.\/three\.core(?:\.min)?\.js["']/g, `from"${coreUrl}"`)));
    }
    const list = (local ? [].concat(local) : []).concat(SP.THREE_CDN); let last;
    for (const u of list) { try { return await import(new URL(u, doc.baseURI).href); } catch (e) { last = e; } }
    throw new Error('Sandpaper: three.js did not load (' + (last && last.message) + ')');
  };

  const QUAD_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const DOWN_FS = 'uniform sampler2D tMap; uniform vec2 uTexel; varying vec2 vUv; void main(){ vec2 h = uTexel * .5; vec4 s = texture2D(tMap, vUv) * 4.; s += texture2D(tMap, vUv - h); s += texture2D(tMap, vUv + h); s += texture2D(tMap, vUv + vec2(h.x, -h.y)); s += texture2D(tMap, vUv - vec2(h.x, -h.y)); gl_FragColor = s / 8.; }';
  const UP_FS = 'uniform sampler2D tMap, tAdd; uniform vec2 uTexel; varying vec2 vUv; void main(){ vec2 h = uTexel * .5; vec4 s = texture2D(tMap, vUv + vec2(-h.x * 2., 0.)); s += texture2D(tMap, vUv + vec2(-h.x, h.y)) * 2.; s += texture2D(tMap, vUv + vec2(0., h.y * 2.)); s += texture2D(tMap, vUv + h) * 2.; s += texture2D(tMap, vUv + vec2(h.x * 2., 0.)); s += texture2D(tMap, vUv + vec2(h.x, -h.y)) * 2.; s += texture2D(tMap, vUv + vec2(0., -h.y * 2.)); s += texture2D(tMap, vUv - h) * 2.; gl_FragColor = s / 12. + texture2D(tAdd, vUv); }';
  // anamorphic streak: a long horizontal smear of only the brightest pixels. uHot is how bright counts as a light:
  // set just above page white, so white type and a white background never streak, only lamps and glints do.
  const STREAK_FS = 'uniform sampler2D tMap; uniform vec2 uTexel; uniform float uHot; varying vec2 vUv; void main(){ vec3 s = vec3(0.); float w = 0.; for (int i = -14; i <= 14; i++){ float f = float(i), k = exp(-f * f / 90.); vec3 c = texture2D(tMap, vUv + vec2(f * uTexel.x * 2.6, 0.)).rgb; float l = dot(c, vec3(.2126, .7152, .0722)); s += c * (max(l - uHot, 0.) / max(l, 1e-4)) * k; w += k; } gl_FragColor = vec4(s / w, 1.); }';
  const BLUR_FS = 'uniform sampler2D tMap; uniform vec2 uDir; varying vec2 vUv; void main(){ vec4 s = texture2D(tMap, vUv) * .227; s += (texture2D(tMap, vUv + uDir * 1.385) + texture2D(tMap, vUv - uDir * 1.385)) * .316; s += (texture2D(tMap, vUv + uDir * 3.231) + texture2D(tMap, vUv - uDir * 3.231)) * .0703; gl_FragColor = s; }';
  // The lens blur for phones, drawn at half the picture's size. Each pixel takes 16 samples on a disc, and each pixel of
  // a 4 by 4 block turns and spreads its 16 differently, in a set order (no random turn). The finish pass then averages
  // whole 4 by 4 blocks, so every disc is built from 256 samples and a bright point opens into a smooth soft disc, with
  // no grain and no petals.
  // A sample counts only when its own blur reaches this pixel, so sharp things stay out of the soft ground behind them.
  // rgb: the blurred picture. a: how far a soft thing in front spills over this pixel.
  const LENS_FS = () => `
uniform sampler2D tBlurA, tNear, tDepth; uniform vec2 uRes, uTexel; uniform float uFocus, uAperture, uNear, uFar, uDofR;
varying vec2 vUv;
${SP.glsl.common}
float spDepth(vec2 q){ float d = texture2D(tDepth, q).x; return uNear * uFar / (uFar - d * (uFar - uNear)); }
float spCoc(float z){ return sat(abs(z - uFocus) / uFocus * uAperture); }
float spM(vec2 v){ return 2. * v.x + 3. * v.y - 4. * v.x * v.y; }
void main(){
  vec2 uv = vUv, asp = vec2(uRes.y / uRes.x, 1.);
  vec2 ph = mod(floor(gl_FragCoord.xy), 4.); float turn = (4. * spM(mod(ph, 2.)) + spM(floor(ph * .5)) + .5) / 16., spread = (4. * spM(floor(ph * .5)) + spM(mod(ph, 2.)) + .5) / 16.;     // this pixel's place in its 4 by 4 block, two orders
  float z = spDepth(uv), own = spCoc(z), wide = own, spill = 0., round = 0.;
  for (int i = 0; i < 4; i++){                                  // on a sharp thing, hold the blur of the ground beside it: the sharp thing itself is drawn from the full picture, and this keeps its colour out of the soft ground at its edge
    float th = float(i) * 1.5708 + .7854; round = max(round, spCoc(spDepth(uv + vec2(cos(th), sin(th)) * uTexel * 2.)));
  }
  wide = max(wide, round * (1. - sat(own * 12.)));
  for (int i = 0; i < 8; i++){                                  // soft things in front spill over what is behind them
    float th = float(i) * .7854 + .3927; vec2 q = uv + vec2(cos(th), sin(th)) * asp * uDofR * .55;
    float zq = spDepth(q); if (zq < z) spill = max(spill, spCoc(zq) * .85);
  }
  wide = max(wide, spill);
  vec3 acc = texture2D(tBlurA, uv).rgb * .02; float ws = .02;
  // Which copy to read: with a block's samples together about a ninth of the disc's radius apart, the half-size copy
  // does until the disc is wide, then the quarter-size one. A thin bright line then spreads evenly, with no ghost lines.
  float ka = sat(log2(max(wide * uDofR * uRes.y * .1, 1.)));
  for (int i = 0; i < 16; i++){
    float r = sqrt((float(i) + spread) / 16.), th = float(i) * 2.39996 + turn * 6.2832;
    vec2 q = uv + vec2(cos(th), sin(th)) * asp * r * wide * uDofR;
    vec3 c = ka >= 1. ? texture2D(tNear, q).rgb : ka > 0. ? mix(texture2D(tBlurA, q).rgb, texture2D(tNear, q).rgb, ka) : texture2D(tBlurA, q).rgb;
    float cq = spCoc(spDepth(q));
    float w = sat((cq - r * wide) * 14. + 1.) * (1. + min(luma(c), 4.) * .3);
    acc += c * w; ws += w;
  }
  gl_FragColor = vec4(acc / ws, spill);
}`;
  const FINISH_FS = () => `
uniform sampler2D tScene, tBloom, tNear, tStreak, tDepth, tBlurA, tBlurB, tLens;
uniform vec2 uRes; uniform vec3 uLeakTint;
uniform float uTime, uBloom, uHalation, uStreak, uVignette, uGrain, uCA, uLeak, uExposure, uLevels, uFocus, uAperture, uNear, uFar, uOpaque, uHot, uDofR;
varying vec2 vUv;
${SP.glsl.common}${SP.glsl.finish}
float spDepth(vec2 q){ float d = texture2D(tDepth, q).x; return uNear * uFar / (uFar - d * (uFar - uNear)); }
float spCoc(float z){ return sat(abs(z - uFocus) / uFocus * uAperture); }
void main(){
  vec2 uv = vUv, d = uv - .5;
  vec4 s = texture2D(tScene, uv);
  if (uCA > 0.){ float k = uCA * .012 * dot(d, d); s.r = texture2D(tScene, uv + d * k).r; s.b = texture2D(tScene, uv - d * k).b; }   // lens fringing, growing toward the corners
#ifdef SP_DOF
  float z = spDepth(uv), coc = spCoc(z);                                                      // how far out of focus this pixel is
 #ifdef SP_DOF_LOW
  // A phone: the lens blur was made beforehand at half the size (see LENS_FS), where many samples are cheap, and
  // is laid in here. Its alpha says how far a soft thing in front spills over this pixel.
  // the average of the 4 by 4 block of lens pixels round the nearest corner: four reads, each halfway between four pixels
  vec2 lr = vec2(textureSize(tLens, 0)), lc = floor(uv * lr + .5);
  vec4 lens = (texture2D(tLens, (lc + vec2(1., 1.)) / lr) + texture2D(tLens, (lc + vec2(-1., 1.)) / lr) + texture2D(tLens, (lc + vec2(1., -1.)) / lr) + texture2D(tLens, (lc - vec2(1., 1.)) / lr)) * .25;
  float wide = max(coc, lens.a);
  s.rgb = mix(s.rgb, texture2D(tBlurA, uv).rgb, sat(wide * 10.) * (1. - sat((wide - .08) * 7.)));     // barely soft: the half-size copy
  s.rgb = mix(s.rgb, lens.rgb, sat((wide - .08) * 7.));
 #elif defined(SP_DOF_TAPS)
  // A lens blur: gather from a disc as wide as this pixel is out of focus. A sample counts only when its own blur
  // reaches this pixel, so a sharp thing never smears into the soft things behind it. Bright points open into discs.
  float rot = hash21(gl_FragCoord.xy) * 6.2832, wide = coc;
  for (int i = 0; i < SP_DOF_SPILL; i++){                                                      // soft things in front spill over what is behind them
    float th = float(i) * 6.2832 / float(SP_DOF_SPILL) + rot; vec2 q = uv + vec2(cos(th) * uRes.y / uRes.x, sin(th)) * uDofR * .55;
    float zq = spDepth(q); if (zq < z) wide = max(wide, spCoc(zq) * .85);
  }
  if (wide > .012){
    vec3 acc = s.rgb; float ws = 1.;
    for (int i = 0; i < SP_DOF_TAPS; i++){
      float r = sqrt((float(i) + .5) / float(SP_DOF_TAPS)), th = float(i) * 2.39996 + rot;
      vec2 q = uv + vec2(cos(th) * uRes.y / uRes.x, sin(th)) * r * wide * uDofR;
      vec3 c = texture2D(SP_DOF_SRC, q).rgb; float cq = spCoc(spDepth(q));                      // a smaller copy of the picture: each sample is already an average, so the blur is smooth and not speckled
      float w = sat((cq - r * wide) * 14. + 1.) * (1. + min(luma(c), 4.) * .3);
      acc += c * w; ws += w;
    }
    s.rgb = mix(s.rgb, acc / ws, sat(wide * 9.));                                               // eased in, so nothing snaps from sharp to soft
  }
 #else
  s.rgb = mix(s.rgb, mix(texture2D(tBlurA, uv).rgb, texture2D(tBlurB, uv).rgb, sat(coc * 2. - 1.)), sat(coc * 2.));
 #endif
#endif
  vec3 bl = texture2D(tBloom, uv).rgb / uLevels, c = mix(s.rgb, bl, uBloom);                  // bloom that keeps the total light the same
  vec3 nr = texture2D(tNear, uv).rgb; float nl = luma(nr);
  c += nr * (max(nl - uHot, 0.) / max(nl, 1e-4)) * vec3(1., .3, .1) * uHalation;               // halation: a red-orange halo round hot highlights
#ifdef SP_STREAK
  c += texture2D(tStreak, uv).rgb * vec3(.35, .62, 1.) * uStreak;
#endif
  float glow = sat(luma(max(c - s.rgb, 0.)) * 3.), a = mix(sat(s.a + glow * (1. - s.a)), 1., uOpaque);
  c = toSRGB(aces(c / max(a, .001) * uExposure / .6));
  if (uLeak > 0.) c = spLeak(c, uv, uLeak, uTime, uLeakTint);
  c = spVignette(c, uv, uVignette); c = spGrain(c, gl_FragCoord.xy, uRes, uGrain, uTime); c = spDither(c, gl_FragCoord.xy);
  gl_FragColor = vec4(sat(c) * a, a);
}`;

  SP.scene = function (sp, T, o = {}) {
    const canvas = o.canvas || doc.createElement('canvas');
    if (!o.canvas) { canvas.className = 'sp-canvas'; sp.el.prepend(canvas); }
    let renderer;
    try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: sp.rendering }); }
    catch (e) { sp.fail('WebGL is not available'); return null; }
    renderer.setPixelRatio(1); renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping;
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(o.fov || 28, 1, 0.1, 200);
    const S = { THREE: T, renderer, scene, camera, canvas, mode: o.camera || 'window', travel: o.travel || [0.9, 0.55], dolly: o.dolly != null ? o.dolly : 0.25,
      frame: o.frame || [6, 3.6], centre: o.centre || [0, 0], post: Object.assign({}, o.post), dof: o.dof || null, shadows: [], add: (...m) => { scene.add(...m); return m[0]; } };
    // The page colour as a scene colour: the linear value that comes out as exactly that hex after the
    // tone map, so a filled background never shows a seam against the page around it.
    const exact = (hex) => { const c = SP.exactLinear(hex, (S.post.exposure || sp.look.post.exposure || 1) / 0.6); return new T.Color().setRGB(c[0], c[1], c[2]); };
    S.exact = exact;
    const bgHex = () => (o.background === true ? sp.look.bg : o.background);
    if (o.background) scene.background = exact(bgHex());

    // ---------------------------------------------------------------- the light rig, from the look
    // A studio in a box: a big key softbox, a rim strip, a fill and a floor bounce, prefiltered into
    // an environment map. This one step is most of what makes glass and metal look real.
    const key = new T.DirectionalLight(0xffffff, 1.6); key.position.set(-3.5, 5, 4); scene.add(key);
    const follow = new T.PointLight(0xffffff, 0, 0, 1.6); scene.add(follow);                 // the highlight that moves as you move
    let envRT = null;
    function rig() {
      const e = sp.look.env, env = new T.Scene(), col = (hex, k) => new T.Color(hex).multiplyScalar(k);
      const box = (hex, k, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col(hex, k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
      env.add(new T.Mesh(new T.SphereGeometry(30, 32, 16), new T.MeshBasicMaterial({ color: col(e.sky, sp.look.dark ? 0.55 : 0.85), side: T.BackSide })));
      const floor = new T.Mesh(new T.CircleGeometry(30, 32), new T.MeshBasicMaterial({ color: col(e.floor, 0.8) })); floor.rotation.x = -Math.PI / 2; floor.position.y = -6; env.add(floor);
      const p = e.power || 1;
      box(e.key, 14 * p, 9, 6, -7, 9, 7);          // key: big, high, front left
      box(e.key, 5 * p, 14, 2.5, 0, 12, -2);        // top strip: a long clean reflection across the top of curved surfaces
      box(e.rim, 11 * p, 2.2, 10, 9, 3, -7);        // rim: a tall strip behind and to the right, for the edge light
      box(e.fill, 3.2 * p, 8, 8, 9, 1, 8);          // fill: soft, front right
      box(e.rim, 5 * p, 3, 6, -10, 0, -5);          // kicker: back left
      box('#000000', 1, 5, 9, -11, 1, 3);           // black cards, as in product photography: shiny things need something dark
      box('#000000', 1, 16, 3, 0, -3, 10);          // to reflect or they read as flat white. These give chrome and glass their edges
      box('#000000', 1, 4, 7, 6, 4, 11);
      const pm = new T.PMREMGenerator(renderer); const rt = pm.fromScene(env, 0.03); pm.dispose();
      env.traverse((m) => { if (m.geometry) { m.geometry.dispose(); m.material.dispose(); } });
      if (envRT) envRT.dispose(); envRT = rt; scene.environment = rt.texture;
      key.color.set(e.key); key.intensity = (sp.look.dark ? 1.1 : 1.5) * p; follow.color.set(e.key);
      if (scene.fog) scene.fog.color.copy(exact(sp.look.bg));
      if (o.background) scene.background = exact(bgHex());
    }
    rig(); sp.on('look', () => { rig(); for (const m of lookMats) tune(m); });
    // haze(amount): air between you and far things. They fade toward the page colour with distance.
    // The amount is measured at the glass, so a scene keeps the same haze when the eye stands further back (a phone held upright).
    let hazeAmount = 0;
    S.haze = (amount = sp.look.haze) => { hazeAmount = amount; scene.fog = amount > 0 ? new T.FogExp2(exact(sp.look.bg), amount * 0.09) : null; return S; };

    // ---------------------------------------------------------------- materials that follow the look
    // glass · tissue · metal · chrome · clay · matte · glow. Pass { color } to override the look's accent.
    const lookMats = [];
    function tune(m) {
      const k = m.userData.sp, look = sp.look, c = new T.Color(k.color || (k.kind === 'chrome' ? '#ffffff' : look[k.slot || 'accent']));
      if (m.isMeshPhysicalMaterial) { m.emissive.set(0); Object.assign(m, { transmission: 0, transparent: false, opacity: 1, thickness: 0, dispersion: 0, metalness: 0, roughness: 0.5, clearcoat: 0, sheen: 0, envMapIntensity: 1 }); }   // a clean slate, so a material can change kind
      if (k.kind === 'glass') { const lite = sp.tier <= 1; Object.assign(m, { transmission: lite ? 0 : 1, transparent: lite, opacity: lite ? 0.42 : 1, thickness: k.thickness || 0.9, ior: 1.45, roughness: k.roughness != null ? k.roughness : 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, attenuationDistance: k.clear != null ? k.clear : 7, envMapIntensity: 1.2, dispersion: sp.tier >= 3 ? 0.15 : 0 }); m.color.set('#ffffff'); m.attenuationColor.copy(c);
        // milk (0 to 1): glass that holds a little light, like a living membrane, a jellyfish or frosted ice: a soft sheen at glancing
        // angles and a faint glow of its own tint. In a dark scene clear glass is nearly black; this is what makes it read as a pale body.
        if (k.milk) { m.sheen = Math.min(1, k.milk); m.sheenRoughness = 0.45; m.sheenColor.copy(c); m.emissive.copy(c).multiplyScalar(0.035 * k.milk); m.envMapIntensity = 1.2 + 0.4 * k.milk; } }
      // tissue: soft, translucent and alive. Light passes through it and comes out blurred, it has a wet sheen and not a
      // mirror shine, and it holds its own colour. For cells, petals, jellyfish, fruit, skin, wax, frosted or sea glass.
      else if (k.kind === 'tissue') { const lite = sp.tier <= 1; Object.assign(m, { transmission: lite ? 0 : 0.9, transparent: lite, opacity: lite ? 0.7 : 1, thickness: k.thickness || 0.4, ior: 1.33, roughness: k.roughness != null ? k.roughness : 0.3, metalness: 0, clearcoat: 0.45, clearcoatRoughness: 0.28, attenuationDistance: k.clear != null ? k.clear : 1.6, sheen: 0.55, sheenRoughness: 0.5, envMapIntensity: 1.05 }); m.color.copy(c); m.attenuationColor.copy(c); m.sheenColor.copy(c); m.emissive.copy(c).multiplyScalar(0.022); }
      else if (k.kind === 'metal') { Object.assign(m, { metalness: 1, roughness: k.roughness != null ? k.roughness : 0.24, envMapIntensity: 1.1 }); m.color.copy(c); }
      else if (k.kind === 'chrome') { Object.assign(m, { metalness: 1, roughness: k.roughness != null ? k.roughness : 0.03, envMapIntensity: 1.3 }); m.color.copy(c); }
      else if (k.kind === 'clay') { Object.assign(m, { metalness: 0, roughness: 0.82, sheen: 0.6, sheenRoughness: 0.5, envMapIntensity: 0.7 }); m.color.copy(c); m.sheenColor.set('#ffffff'); }
      else if (k.kind === 'matte') { Object.assign(m, { metalness: 0, roughness: k.roughness != null ? k.roughness : 0.55, clearcoat: 0.25, clearcoatRoughness: 0.5, envMapIntensity: 0.85 }); m.color.copy(c); }
      else if (k.kind === 'glow') { m.color.copy(c).multiplyScalar(k.power || 4); }
      m.needsUpdate = true;
      // glass draws everything behind it a second time: ask the stage for fewer pixels while any is in the scene
      const glassy = sp.tier > 1 && lookMats.concat(m).some((x) => x.userData.sp.kind === 'glass' || x.userData.sp.kind === 'tissue'), scale = glassy ? (sp.tier >= 3 ? 0.46 : 0.6) : 0.75;   // glass: about 1.6 and 1.2 megapixels. Any other 3D scene: 2.6 and 1.5
      if (sp.pixelScale !== scale) { sp.pixelScale = scale; if (sp.remeasure) sp.remeasure(); }
    }
    S.material = function (kind, opts = {}) {
      kind = kind || sp.look.material || 'matte';
      const m = kind === 'glow' ? new T.MeshBasicMaterial() : new T.MeshPhysicalMaterial();
      m.userData.sp = Object.assign({ kind }, opts); tune(m); lookMats.push(m); return m;
    };
    sp.on('tier', () => { for (const m of lookMats) tune(m); });
    // restyle(material, kind or options): change what a material is made of, live. restyle(m) with no kind follows the look.
    S.restyle = function (m, kind) { const k = m.userData.sp; if (kind && typeof kind === 'object') Object.assign(k, kind); else k.kind = kind || sp.look.material || 'matte'; tune(m); sp.invalidate(); return m; };

    // ---------------------------------------------------------------- shapes
    // roundedBox: a box with every edge rounded. Sharp 90 degree edges catch no light and look fake.
    S.roundedBox = function (w, h, d, r = 0.1, seg = 6) {
      r = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3);
      const x = w / 2 - r, y = h / 2 - r, s = new T.Shape();
      s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath();
      const g = new T.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: seg, curveSegments: seg });
      g.center(); return g;
    };
    // tube(points, { radius, closed }): a round rope through a list of [x, y, z] points, with rounded ends.
    // For anything bent out of one strand: a pretzel, a knot, a handle, a neon stroke, a paperclip.
    S.tube = function (pts, e = {}) {
      const r = e.radius || 0.12, closed = !!e.closed, sides = e.sides || 32;
      const curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2] || 0)), closed, 'centripetal');
      const len = curve.getLength(), n = e.segments || Math.max(48, Math.ceil((len / r) * 8)), g = new T.TubeGeometry(curve, n, r, sides, closed);
      if (closed) return g;
      // round each end off into half a ball: the last few rings are moved along the curve and shrunk, and their normals lean outward
      const m = Math.max(2, Math.round((r / len) * n)), cap = (m / n) * len, pos = g.attributes.position, nor = g.attributes.normal;
      const P = new T.Vector3(), Q = new T.Vector3(), tan = new T.Vector3(), v = new T.Vector3();
      for (let end = 0; end < 2; end++) for (let k = 0; k < m; k++) {
        const i = end ? n - k : k, th = (k / m) * Math.PI / 2, s = cap * (1 - Math.cos(th)) / len, u = end ? 1 - s : s;
        curve.getPointAt(i / n, P); curve.getPointAt(u, Q); curve.getTangentAt(u, tan).multiplyScalar(end ? 1 : -1);
        for (let j = 0; j <= sides; j++) {
          const q = i * (sides + 1) + j;
          v.fromBufferAttribute(pos, q).sub(P).multiplyScalar(Math.sin(th)).add(Q); pos.setXYZ(q, v.x, v.y, v.z);
          v.fromBufferAttribute(nor, q).multiplyScalar(Math.sin(th)).addScaledVector(tan, Math.cos(th)).normalize(); nor.setXYZ(q, v.x, v.y, v.z);
        }
      }
      pos.needsUpdate = nor.needsUpdate = true; g.computeBoundingSphere(); return g;
    };
    // innerLight(material): the thing itself lights up, along its length. For a signal in a nerve, sap in a stem, current
    // in a wire, a charge in a tube. Set material.userData.light.color (bright values glow), .at (0 to 1 along the limb
    // or tube) and .width (in the same measure; a large width lights the whole thing, as for a body). The light is part of
    // the surface's own shading, brightest where the surface faces you, so it sits in the object and never over it.
    // .root (a colour) and .rootWidth light the start of a limb as well, for a limb that leaves a lit body: the two then
    // share one glow across the join while a signal travels further along.
    S.innerLight = function (m) {
      const u = { uSpGlow: { value: new T.Color(0, 0, 0) }, uSpAt: { value: new T.Vector2(0.5, 1e3) }, uSpRoot: { value: new T.Color(0, 0, 0) }, uSpRootW: { value: 0.1 } };
      m.userData.light = { color: u.uSpGlow.value, set at(v) { u.uSpAt.value.x = v; }, get at() { return u.uSpAt.value.x; }, set width(v) { u.uSpAt.value.y = Math.max(v, 1e-4); }, get width() { return u.uSpAt.value.y; }, root: u.uSpRoot.value, set rootWidth(v) { u.uSpRootW.value = Math.max(v, 1e-4); }, get rootWidth() { return u.uSpRootW.value; } };
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, u);
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vSpU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpU = uv.x;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSpU; uniform vec3 uSpGlow, uSpRoot; uniform vec2 uSpAt; uniform float uSpRootW;')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float spD = (vSpU - uSpAt.x) / uSpAt.y, spF = max(dot(normal, normalize(vViewPosition)), 0.); float spR = vSpU / uSpRootW; totalEmissiveRadiance += (uSpGlow * exp(-spD * spD) + uSpRoot * exp(-spR * spR)) * (.2 + .8 * spF * spF); }');
      };
      m.customProgramCacheKey = () => 'sp-inner-light-2'; m.needsUpdate = true; return m;
    };
    // aboveGlass(mesh): draw this mesh only in the finished picture, never in the copy of the scene that glass looks
    // through. For a glow or a light that sits inside or beside glass: left in that copy, a lens-shaped piece of glass
    // spreads it across its whole width, with hard ends. three.js builds that copy in a target that makes mipmaps.
    S.aboveGlass = function (mesh) {
      mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); mesh.material.colorWrite = !(rt && rt.texture && rt.texture.generateMipmaps); };
      return mesh;
    };
    // limb(points, { from, to, lumps }): a strand that tapers, for anything grown rather than made: a branch, a root, a
    // tendril, a nerve fibre. `from` is the radius at the first point and `to` at the last (rounded off). `lumps` (0 to
    // about 0.3) makes it swell and thin along its length, as living things do. The curve it follows is
    // kept on geometry.userData.curve, so something can travel along it: curve.getPointAt(0 to 1).
    S.limb = function (pts, e = {}) {
      const r0 = e.from != null ? e.from : 0.2, r1 = e.to != null ? e.to : r0 * 0.15, pow = e.ease || 1.8, sides = e.sides || 20;
      const curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2] || 0)), false, 'centripetal');
      const len = curve.getLength(), n = e.segments || Math.max(24, Math.min(160, Math.ceil((len / r0) * 3))), g = new T.TubeGeometry(curve, n, 1, sides, false);
      const pos = g.attributes.position, P = new T.Vector3(), v = new T.Vector3(), cap = Math.min(0.2, (r1 * 1.5) / len), lumps = e.lumps || 0, seed = e.seed || 1;
      const root = e.root || 0, rootLen = e.rootLength || r0 * 2;        // root: the limb swells where it starts (1 doubles it), easing off over rootLength, so it grows out of a body and does not sit on it
      const rad = (u) => (r1 + (r0 - r1) * Math.pow(1 - u, pow)) * (1 + lumps * SP.noise(u * len * 2.6, seed * 7.31) * Math.min(1, u * 6)) * (1 + root * Math.exp(-Math.pow((u * len) / rootLen, 2)));
      for (let i = 0; i <= n; i++) {
        const u = i / n; curve.getPointAt(u, P);
        let r = rad(u);
        if (u > 1 - cap) r *= Math.sqrt(Math.max(0.0004, 1 - Math.pow((u - (1 - cap)) / cap, 2)));       // the tip closes into a rounded end
        for (let j = 0; j <= sides; j++) { const q = i * (sides + 1) + j; v.fromBufferAttribute(pos, q).sub(P).multiplyScalar(r).add(P); pos.setXYZ(q, v.x, v.y, v.z); }
      }
      pos.needsUpdate = true;
      // true normals, so swells, lumps and the taper catch the light as shapes. The tube has a seam (its first and last
      // column are the same points), so those two share one normal.
      g.computeVertexNormals(); const nor = g.attributes.normal;
      for (let i = 0; i <= n; i++) { const q0 = i * (sides + 1), q1 = q0 + sides; v.set(nor.getX(q0) + nor.getX(q1), nor.getY(q0) + nor.getY(q1), nor.getZ(q0) + nor.getZ(q1)).normalize(); nor.setXYZ(q0, v.x, v.y, v.z); nor.setXYZ(q1, v.x, v.y, v.z); }
      g.computeBoundingSphere(); g.userData.curve = curve; g.userData.radius = rad; return g;
    };
    // blob(radius, { pulls }): a soft, lumpy ball, for anything alive or liquid: a cell body, a drop, a pebble, a bud.
    // Each pull is [x, y, z, amount, width]: the surface swells toward that direction by `amount` radii (default 0.6),
    // over `width` radians (default 0.4). Start a limb inside each swell and the two read as one grown shape.
    // apart (default 1): swells that sit close together add up into one ridge. From 2 to 4 each keeps its own shape,
    // with a valley between, which is what necks reaching out along separate limbs need.
    S.blob = function (r = 1, e = {}) {
      const g = new T.SphereGeometry(1, e.segments || 72, e.rings || 48), base = e.base != null ? e.base : 1;
      const pulls = (e.pulls || []).map((p) => ({ d: new T.Vector3(p[0], p[1], p[2] || 0).normalize(), k: p[3] != null ? p[3] : 0.6, w: p[4] || 0.4 }));
      const apart = e.apart || 1;
      const f = (d) => { let s = 0; for (const p of pulls) { const th = Math.acos(Math.max(-1, Math.min(1, d.dot(p.d)))); s += Math.pow(Math.abs(p.k) * Math.exp(-(th * th) / (p.w * p.w)), apart) * Math.sign(p.k); } return r * (base + Math.sign(s) * Math.pow(Math.abs(s), 1 / apart)); };
      const pos = g.attributes.position, nor = g.attributes.normal, d = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), p0 = new T.Vector3(), pa = new T.Vector3(), pb = new T.Vector3(), up = new T.Vector3(0, 1, 0), side = new T.Vector3(1, 0, 0), eps = 0.01;
      for (let i = 0; i < pos.count; i++) {
        d.fromBufferAttribute(pos, i).normalize();
        a.crossVectors(d, Math.abs(d.y) > 0.95 ? side : up).normalize(); b.crossVectors(d, a);
        p0.copy(d).multiplyScalar(f(d));
        pa.copy(d).addScaledVector(a, eps).normalize(); pa.multiplyScalar(f(pa)).sub(p0);
        pb.copy(d).addScaledVector(b, eps).normalize(); pb.multiplyScalar(f(pb)).sub(p0);
        a.crossVectors(pa, pb).normalize(); if (a.dot(d) < 0) a.negate();                    // the true surface normal, so the swells catch the light
        pos.setXYZ(i, p0.x, p0.y, p0.z); nor.setXYZ(i, a.x, a.y, a.z);
      }
      pos.needsUpdate = nor.needsUpdate = true; g.computeBoundingSphere(); return g;
    };
    // extrudeSVG(d or whole <svg> text): a logo or icon as a solid with bevelled edges, `size` tall, centred.
    S.extrudeSVG = function (svg, e = {}) {
      const ds = /<\w/.test(svg) ? [...svg.matchAll(/\sd=["']([^"']+)["']/g)].map((m) => m[1]) : [svg];
      const shapes = []; for (const d of ds) shapes.push(...pathToShapes(T, d));
      if (!shapes.length) throw new Error('Sandpaper: no <path d="..."> found in that SVG. Convert shapes and text to paths first.');
      const box = new T.Box2(); shapes.forEach((s) => s.getPoints(8).forEach((p) => box.expandByPoint(p)));
      const k = (e.size || 2) / Math.max(1e-6, box.max.y - box.min.y), depth = (e.depth != null ? e.depth : 0.35) / k, bevel = (e.bevel != null ? e.bevel : 0.04) / k;
      const g = new T.ExtrudeGeometry(shapes, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.9, bevelSegments: 4, curveSegments: e.curveSegments || 20 });
      g.scale(k, k, k); g.center(); return g;
    };

    // text(str): type as a plane inside the scene, so glass can bend it and objects can pass in front of it.
    // Keep a real heading in the DOM as well (visually hidden is fine) so the words stay readable to everyone.
    S.text = function (str, e = {}) {
      const c = doc.createElement('canvas'), g = c.getContext('2d'), px = e.px || (sp.tier >= 3 ? 880 : 420), h = e.height || 1;
      const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      // Drawn with the solid objects, so glass in front of it refracts it. { backdrop: true } is for type that
      // has only the background behind it: the plane is painted in the page colour and the letters blended on
      // top, which gives perfectly smooth edges. Without it the edges are cut out (slightly rougher, but things
      // can pass behind the words).
      const solid = !!e.backdrop, back = { value: new T.Color() };
      const material = new T.MeshBasicMaterial(solid ? { map: tex } : { map: tex, alphaTest: 0.5, alphaToCoverage: true });
      if (solid) material.onBeforeCompile = (sh) => { sh.uniforms.uBack = back; sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 uBack;\nvoid main() {').replace('#include <map_fragment>', '#include <map_fragment>\n\tdiffuseColor = vec4( mix( uBack, diffuse, diffuseColor.a ), 1.0 );'); };
      const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), material);
      mesh.userData.shadow = false;
      const draw = () => {
        const font = `${e.weight || 700} ${e.stretch || ''} ${px}px ${e.font || sp.look.display}`, track = (e.tracking != null ? e.tracking : -0.04) * px;
        g.font = font; if ('letterSpacing' in g) g.letterSpacing = track + 'px';
        const w = Math.ceil(g.measureText(str).width + px * 0.2), H = Math.ceil(px * 1.3);
        c.width = w; c.height = H; g.font = font; if ('letterSpacing' in g) g.letterSpacing = track + 'px';
        g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(str, px * 0.1, H * 0.52);
        mesh.material.color.copy(exact(e.color || sp.look[e.slot || 'fg']));     // lands on the exact hex after the tone map
        back.value.copy(exact((typeof o.background === 'string' && o.background) || sp.look.bg));
        mesh.scale.set((h * 1.3 * w) / H, h * 1.3, 1); tex.dispose(); tex.needsUpdate = true;
      };
      // canvas type does not trigger a web font to load, so ask for it, then draw again in the real face
      const need = () => { const f = `${e.weight || 700} ${e.stretch || ''} 100px ${e.font || sp.look.display}`; return doc.fonts && doc.fonts.load ? doc.fonts.load(f, str).then(draw).then(() => sp.invalidate()).catch(() => {}) : Promise.resolve(); };
      draw(); sp._wait(need()); sp.on('look', () => { draw(); need(); }); return mesh;
    };

    // ---------------------------------------------------------------- contact shadow
    // The soft dark patch under an object that pins it to a surface. Without it, things float.
    // Drawn by looking up at the scene from below the ground and blurring what blocks the view.
    S.contactShadow = function (c = {}) {
      const size = c.size || 6, far = c.height || 2.5, res = sp.tier >= 3 ? 512 : 256, y = c.y != null ? c.y : -1;
      const cam = new T.OrthographicCamera(-size / 2, size / 2, size / 2, -size / 2, 0, far); cam.rotation.x = Math.PI / 2; cam.position.set(c.x || 0, y, c.z || 0);
      const rtA = new T.WebGLRenderTarget(res, res), rtB = new T.WebGLRenderTarget(res, res); rtA.texture.generateMipmaps = rtB.texture.generateMipmaps = false;
      const depth = new T.MeshDepthMaterial({ depthTest: false, depthWrite: false });
      depth.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );', 'gl_FragColor = vec4( vec3( 0.0 ), ( 1.0 - fragCoordZ ) * 1.4 );'); };
      const plane = new T.Mesh(new T.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: rtA.texture, transparent: true, opacity: c.opacity != null ? c.opacity : sp.look.dark ? 0.75 : 0.5, depthWrite: false, toneMapped: false, color: c.color || 0x000000 }));
      plane.scale.z = -1; plane.position.copy(cam.position); plane.renderOrder = -1; plane.userData.shadow = false; scene.add(plane);
      const blurMat = new T.ShaderMaterial({ uniforms: { tMap: { value: null }, uDir: { value: new T.Vector2() } }, vertexShader: QUAD_VS, fragmentShader: BLUR_FS, depthTest: false, depthWrite: false });
      const sh = { plane, blur: c.blur != null ? c.blur : 2.4, live: c.live !== false, done: false,
        update() {
          if (sh.done && !sh.live) return;
          const hidden = []; scene.traverse((m) => { if (m.visible && m.userData.shadow === false) { m.visible = false; hidden.push(m); } });
          const bg = scene.background, fog = scene.fog; scene.background = null; scene.fog = null; scene.overrideMaterial = depth;
          const clear = renderer.getClearAlpha(); renderer.setClearAlpha(0);
          renderer.setRenderTarget(rtA); renderer.clear(); renderer.render(scene, cam);
          scene.overrideMaterial = null; scene.background = bg; scene.fog = fog; hidden.forEach((m) => (m.visible = true));
          for (let i = 0; i < 2; i++) {                                    // two rounds of blur: wide, then a tighter clean-up
            const r = sh.blur * (i ? 0.45 : 1) / res * 2.2;
            quad.material = blurMat; blurMat.uniforms.tMap.value = rtA.texture; blurMat.uniforms.uDir.value.set(r, 0); renderer.setRenderTarget(rtB); renderer.render(quad, quadCam);
            blurMat.uniforms.tMap.value = rtB.texture; blurMat.uniforms.uDir.value.set(0, r); renderer.setRenderTarget(rtA); renderer.render(quad, quadCam);
          }
          renderer.setRenderTarget(null); renderer.setClearAlpha(clear); sh.done = true;
        } };
      S.shadows.push(sh); return sh;
    };

    // ---------------------------------------------------------------- finish pass
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), null), quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false;
    const mat = (fs, uniforms, defines) => new T.ShaderMaterial({ uniforms, vertexShader: QUAD_VS, fragmentShader: fs, defines: defines || {}, depthTest: false, depthWrite: false, toneMapped: false });
    const downMat = mat(DOWN_FS, { tMap: { value: null }, uTexel: { value: new T.Vector2() } });
    const upMat = mat(UP_FS, { tMap: { value: null }, tAdd: { value: null }, uTexel: { value: new T.Vector2() } });
    const streakMat = mat(STREAK_FS, { tMap: { value: null }, uTexel: { value: new T.Vector2() }, uHot: { value: 1.1 } });
    const fu = {}; for (const n of ['tScene', 'tBloom', 'tNear', 'tStreak', 'tDepth', 'tBlurA', 'tBlurB', 'tLens']) fu[n] = { value: null };
    for (const n of ['uTime', 'uBloom', 'uHalation', 'uStreak', 'uVignette', 'uGrain', 'uCA', 'uLeak', 'uExposure', 'uLevels', 'uFocus', 'uAperture', 'uNear', 'uFar', 'uOpaque', 'uHot', 'uDofR']) fu[n] = { value: 0 };
    fu.uRes = { value: new T.Vector2() }; fu.uLeakTint = { value: new T.Color() };
    let finishMat = null, lensMat = null, rtLens = null, rtScene = null, down = [], up = [], rtStreak = null, builtKey = '';
    const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(quad, quadCam); };
    function buildTargets(w, h) {
      const usePost = o.post !== false && sp.tier >= 2;
      const keyNow = [w, h, sp.tier, usePost, !!S.dof].join();
      if (keyNow === builtKey) return usePost; builtKey = keyNow;
      [rtScene, rtStreak, rtLens, ...down, ...up].forEach((r) => r && r.dispose()); down = []; up = []; rtScene = rtStreak = rtLens = null;
      renderer.setSize(w, h, false);
      if (!usePost) return false;
      const opt = { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false };
      rtScene = new T.WebGLRenderTarget(w, h, Object.assign({}, opt, { depthBuffer: true, samples: sp.tier >= 3 ? 4 : 2 }));
      if (S.dof) { rtScene.depthTexture = new T.DepthTexture(w, h); rtScene.depthTexture.type = T.UnsignedIntType; }
      const levels = sp.tier >= 3 ? 6 : 4; let lw = w, lh = h;
      for (let i = 0; i < levels; i++) { lw = Math.max(2, lw >> 1); lh = Math.max(2, lh >> 1); down.push(new T.WebGLRenderTarget(lw, lh, opt)); if (i < levels - 1) up.push(new T.WebGLRenderTarget(lw, lh, opt)); }
      rtStreak = new T.WebGLRenderTarget(down[1].width, down[1].height, opt);
      if (finishMat) finishMat.dispose();
      const defs = {}; defs.SP_STREAK = 1;
      // The lens blur. Tier 3: 28 samples of the half-size picture (48 in a render) and 8 for the spill, for every pixel. Tier 2
      // (phones): made once at half the size, 16 samples a pixel in a set 4 by 4 order that the finish averages into 256, then laid into the picture: far less work, and
      // smooth, where a few random samples for every pixel showed as grain. Tier 1: a two-level blur.
      if (S.dof) {
        defs.SP_DOF = 1;
        if (sp.tier >= 3) { defs.SP_DOF_TAPS = sp.rendering ? 48 : 28; defs.SP_DOF_SPILL = 8; defs.SP_DOF_SRC = 'tBlurA'; }
        else if (sp.tier === 2) { defs.SP_DOF_LOW = 1; rtLens = new T.WebGLRenderTarget(down[0].width, down[0].height, opt); if (!lensMat) lensMat = mat(LENS_FS(), { tBlurA: fu.tBlurA, tNear: fu.tNear, tDepth: fu.tDepth, uRes: fu.uRes, uTexel: { value: new T.Vector2() }, uFocus: fu.uFocus, uAperture: fu.uAperture, uNear: fu.uNear, uFar: fu.uFar, uDofR: fu.uDofR }); }
      }
      finishMat = mat(FINISH_FS(), fu, defs);
      return true;
    }

    // ---------------------------------------------------------------- camera
    const cam = { hw: 1, hh: 1, dist: 1 };
    function placeCamera() {
      const aspect = sp.width / sp.height, v = sp.viewer, f = S.frame;
      cam.hh = Math.max(f[1] / 2, f[0] / 2 / aspect); cam.hw = cam.hh * aspect; cam.dist = cam.hh / Math.tan((camera.fov * Math.PI) / 360);
      if (S.mode === 'free') { camera.aspect = aspect; camera.updateProjectionMatrix(); return; }
      const cx = S.centre[0], cy = S.centre[1], ez = cam.dist * (1 - v.z * S.dolly);
      if (S.mode === 'orbit') {                                           // the eye swings round the subject: shows its sides
        const az = v.x * (S.travel[0] * 0.35), el = v.y * (S.travel[1] * 0.35);
        camera.position.set(cx + Math.sin(az) * Math.cos(el) * ez, cy + Math.sin(el) * ez, Math.cos(az) * Math.cos(el) * ez);
        camera.aspect = aspect; camera.lookAt(cx, cy, 0); camera.updateProjectionMatrix(); return;
      }
      // window: the eye slides, the glass stays put. An asymmetric frustum through the screen rectangle.
      const ex = v.x * S.travel[0], ey = v.y * S.travel[1], n = camera.near, s = n / ez;
      camera.position.set(cx + ex, cy + ey, ez); camera.quaternion.identity(); camera.updateMatrixWorld();
      camera.projectionMatrix.makePerspective((-cam.hw - ex) * s, (cam.hw - ex) * s, (cam.hh - ey) * s, (-cam.hh - ey) * s, n, camera.far);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    const fogForView = () => { if (scene.fog) scene.fog.density = hazeAmount * 0.78 / cam.dist; };
    S.view = cam;       // half width, half height and distance of the glass, for laying things out to the frame

    // ---------------------------------------------------------------- draw
    S.render = function (t) {
      if (sp.tier === 0 || renderer.getContext().isContextLost()) return;
      const [w, h] = sp.pixels();
      const usePost = buildTargets(w, h);
      placeCamera(); fogForView();
      if (o.pointerLight !== false) { follow.intensity = sp.look.dark ? 9 : 5; follow.position.set(S.centre[0] + sp.viewer.x * cam.hw * 1.1, S.centre[1] + sp.viewer.y * cam.hh * 1.1 + cam.hh * 0.4, cam.dist * 0.45); }
      for (const sh of S.shadows) sh.update();
      if (!usePost) { renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = (S.post.exposure || sp.look.post.exposure || 1); renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
      const p = Object.assign({}, sp.look.post, S.post);
      renderer.toneMapping = T.NoToneMapping;
      renderer.setRenderTarget(rtScene); renderer.clear(); renderer.render(scene, camera);
      let src = rtScene;                                                   // blur pyramid: halve down, then add back up
      for (const d of down) { downMat.uniforms.tMap.value = src.texture; downMat.uniforms.uTexel.value.set(1 / src.width, 1 / src.height); pass(downMat, d); src = d; }
      let acc = down[down.length - 1];
      for (let i = up.length - 1; i >= 0; i--) { upMat.uniforms.tMap.value = acc.texture; upMat.uniforms.tAdd.value = down[i].texture; upMat.uniforms.uTexel.value.set(1 / acc.width, 1 / acc.height); pass(upMat, up[i]); acc = up[i]; }
      const white = exact(sp.look.dark ? sp.look.fg : sp.look.bg), hot = Math.max(1.1, (0.2126 * white.r + 0.7152 * white.g + 0.0722 * white.b) * 1.18);   // just above page white
      streakMat.uniforms.uHot.value = fu.uHot.value = hot;
      if (p.streak > 0) { streakMat.uniforms.tMap.value = down[1].texture; streakMat.uniforms.uTexel.value.set(1 / down[1].width, 1 / down[1].height); pass(streakMat, rtStreak); }
      fu.tScene.value = rtScene.texture; fu.tBloom.value = acc.texture; fu.tNear.value = down[1].texture; fu.tStreak.value = rtStreak.texture;
      fu.tBlurA.value = down[0].texture; fu.tBlurB.value = down[2].texture; fu.tDepth.value = rtScene.depthTexture || null; fu.tLens.value = rtLens ? rtLens.texture : null;
      fu.uRes.value.set(w, h); fu.uTime.value = t; fu.uLevels.value = down.length;
      fu.uBloom.value = p.bloom; fu.uHalation.value = p.halation; fu.uStreak.value = p.streak > 0 ? p.streak : 0; fu.uVignette.value = p.vignette; fu.uGrain.value = p.grain; fu.uCA.value = p.ca; fu.uLeak.value = p.leak; fu.uExposure.value = p.exposure;
      fu.uLeakTint.value.set(sp.look.accent).lerp(new T.Color(1, 0.62, 0.28), 0.7);
      fu.uOpaque.value = scene.background ? 1 : 0; fu.uNear.value = camera.near; fu.uFar.value = camera.far;
      if (S.dof) { fu.uFocus.value = S.dof.focus != null ? S.dof.focus : cam.dist; fu.uAperture.value = S.dof.aperture != null ? S.dof.aperture : 1.2; fu.uDofR.value = S.dof.blur != null ? S.dof.blur : 0.02; if (rtLens) { lensMat.uniforms.uTexel.value.set(1 / rtLens.width, 1 / rtLens.height); pass(lensMat, rtLens); } }   // blur: the widest disc, as a share of the frame's height
      renderer.setRenderTarget(null); renderer.clear(); pass(finishMat, null);
    };
    sp._draw((t) => S.render(t));
    // compile every shader while the poster is still showing, so the first live frame does not hitch
    (sp._prepare = sp._prepare || []).push(async () => { placeCamera(); try { await renderer.compileAsync(scene, camera); } catch (e) { /* older three: compile on first draw */ } });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); }); canvas.addEventListener('webglcontextrestored', () => { builtKey = ''; rig(); sp.invalidate(); });
    return S;
  };

  // ------------------------------------------------------------------ SVG path data to three.js shapes
  // Handles M L H V C S Q T A Z in absolute and relative form. Arcs become short line segments.
  function pathToShapes(T, d) {
    const sp = new T.ShapePath(), tok = d.match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) || [];
    let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0;           // current point, sub-path start, last control point
    const num = () => parseFloat(tok[i++]), more = () => i < tok.length && !/[a-zA-Z]/.test(tok[i]);
    const Y = (v) => -v;                                                          // SVG y runs down, the scene's runs up
    while (i < tok.length) {
      if (/[a-zA-Z]/.test(tok[i])) cmd = tok[i++];
      const rel = cmd === cmd.toLowerCase(), c = cmd.toUpperCase(), ox = rel ? x : 0, oy = rel ? y : 0;
      if (c === 'M') { x = ox + num(); y = oy + num(); sx = x; sy = y; sp.moveTo(x, Y(y)); cmd = rel ? 'l' : 'L'; px = x; py = y; }
      else if (c === 'L') { x = ox + num(); y = oy + num(); sp.lineTo(x, Y(y)); px = x; py = y; }
      else if (c === 'H') { x = ox + num(); sp.lineTo(x, Y(y)); px = x; py = y; }
      else if (c === 'V') { y = oy + num(); sp.lineTo(x, Y(y)); px = x; py = y; }
      else if (c === 'C') { const a = ox + num(), b = oy + num(), e = ox + num(), f = oy + num(); x = ox + num(); y = oy + num(); sp.bezierCurveTo(a, Y(b), e, Y(f), x, Y(y)); px = e; py = f; }
      else if (c === 'S') { const a = 2 * x - px, b = 2 * y - py, e = ox + num(), f = oy + num(); x = ox + num(); y = oy + num(); sp.bezierCurveTo(a, Y(b), e, Y(f), x, Y(y)); px = e; py = f; }
      else if (c === 'Q') { const a = ox + num(), b = oy + num(); x = ox + num(); y = oy + num(); sp.quadraticCurveTo(a, Y(b), x, Y(y)); px = a; py = b; }
      else if (c === 'T') { const a = 2 * x - px, b = 2 * y - py; x = ox + num(); y = oy + num(); sp.quadraticCurveTo(a, Y(b), x, Y(y)); px = a; py = b; }
      else if (c === 'A') {
        let rx = Math.abs(num()), ry = Math.abs(num()); const phi = (num() * Math.PI) / 180, large = num(), sweep = num(), x1 = x, y1 = y; x = ox + num(); y = oy + num();
        if (rx && ry) {                                                           // endpoint to centre form (SVG spec, appendix F.6)
          const cp = Math.cos(phi), sn = Math.sin(phi), dx = (x1 - x) / 2, dy = (y1 - y) / 2, xp = cp * dx + sn * dy, yp = -sn * dx + cp * dy;
          const lam = (xp * xp) / (rx * rx) + (yp * yp) / (ry * ry); if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
          const q = Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp) / (rx * rx * yp * yp + ry * ry * xp * xp))) * (large === sweep ? -1 : 1);
          const cxp = (q * rx * yp) / ry, cyp = (-q * ry * xp) / rx, cx = cp * cxp - sn * cyp + (x1 + x) / 2, cy = sn * cxp + cp * cyp + (y1 + y) / 2;
          const ang = (ux, uy) => Math.atan2(uy, ux), a0 = ang((xp - cxp) / rx, (yp - cyp) / ry); let da = ang((-xp - cxp) / rx, (-yp - cyp) / ry) - a0;
          if (sweep && da < 0) da += Math.PI * 2; if (!sweep && da > 0) da -= Math.PI * 2;
          const n = Math.max(2, Math.ceil(Math.abs(da) / (Math.PI / 18)));
          for (let k = 1; k <= n; k++) { const a = a0 + (da * k) / n, ex = rx * Math.cos(a), ey = ry * Math.sin(a); sp.lineTo(cp * ex - sn * ey + cx, Y(sn * ex + cp * ey + cy)); }
        } else sp.lineTo(x, Y(y));
        px = x; py = y;
      }
      else if (c === 'Z') { x = sx; y = sy; px = x; py = y; if (sp.currentPath) sp.currentPath.closePath(); if (!more()) cmd = ''; }
      else i++;
      if (c !== 'C' && c !== 'S' && c !== 'Q' && c !== 'T') { px = x; py = y; }
    }
    return sp.toShapes(true);
  }
  SP.pathToShapes = pathToShapes;
})(typeof window !== 'undefined' ? window : globalThis);
