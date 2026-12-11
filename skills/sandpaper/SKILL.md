---
name: sandpaper
description: Makes visuals that feel 3D and immersive on a flat laptop or phone screen, for websites, app screens, videos and slide-deck clips. A thing (an object, a creature, a cell) it builds as a real object in 3D space, in a material that suits it; interfaces, type and diagrams as sharp glassy layers in CSS 3D space, with liquid motion. On websites they respond to scroll and the pointer, as heroes and scroll stories. For video it makes 6 to 15 second motion graphics. It also builds shader backgrounds, extruded 3D logos, tilt cards and scroll-scrubbed frame films. It renders sharp 60 fps MP4s and stills with free tools. Use it whenever someone wants something to look 3D, glassy, immersive, premium, cinematic or "like an Apple page", or asks for a hero section, landing page animation, scroll animation, parallax, a three.js scene, a 3D product shot, a logo reveal, motion graphics, tilt or glass effects, an animated app screen, or a clip for a deck, even if they never say "3D".
---

# Sandpaper

Sandpaper makes a flat screen feel like a window into a real space. It gives you a small tested runtime with good defaults (studio light, filmic finish, sharp text, phone-safe speed), four engines, looks, recipes that already look right, and a renderer that turns any scene into a sharp video. You write only what belongs to the scene.

What the user gets, depending on the job:

* **A website section or page:** a live animation in the page itself, not a video file: its subject as a real object in 3D space if it has one, its type and interface on layers. It responds to scroll or the pointer, with one memorable moment and everything around it calm. It has a poster and a reduced-motion still.
* **An app screen:** tilt cards, a floating device, a shader background, as plain HTML or a React component.
* **A video:** a 6 to 15 second motion graphic with a slow camera move: its subject as a real object in 3D space, or flat vector layers in CSS 3D space for type, logos and diagrams. It's rendered frame by frame at 60 fps to MP4 (plus a master if wanted) in 16:9, 9:16, 1:1 or 4:5, with no dropped frames.
* **A scroll film (sparingly):** frames rendered offline and scrubbed live, only where realistic materials or a turning product need it.
* **Deck material:** a short looping clip and a 2x still.

## When to use this

* "Make our hero feel 3D, like those premium sneaker sites"
* "Build a scroll story for my bakery like the Apple product pages"
* "A 6 second logo reveal, horizontal and vertical"
* "Make the onboarding cards feel like glass that tilts"
* "I need a spinning product shot for my deck"

Don't use it for flat charts and dashboards, plain marketing copy, editing real footage (use a video editor), or generating photoreal images. Claude can't generate images; Sandpaper can write prompts for an image model, use the user's photos, or render its own 3D.

## Pick how far you can go

Check this first and tell the user which applies:

1. **Full (you can run commands, like Claude Code).** Run the setup check from the user's project folder:

   ```
   node <skill>/scripts/sandpaper.mjs doctor
   ```

   It looks for Node 22+, ffmpeg and a Chrome-style browser, and prints the install command for anything missing on Mac, Windows or Linux. Show that line and ask before installing anything. Until it passes, work at level 2. At level 1 you can make stills, check pages, render video and build frame sets.

2. **Page (you can make files but not run commands, like Claude.ai).** Build a single self-contained HTML page. Inline the runtime files you use (or use a bundled file), and load three.js from cdnjs only if the user asked for 3D. To let the user save a picture or an MP4, add the export panel (see "Only in Claude"). It saves only what is drawn on the canvas (Scene, Shader), so for a file of a Layers page, or of words set in HTML over the canvas, say it needs level 1. Inside Claude.ai, phone tilt is blocked, so touch drag and a gentle drift take its place. Remote images don't load there either, so use procedural visuals or files the user uploads.

3. **Code only.** Deliver the page as code blocks, with a note on where each runtime file goes.

`<skill>` means this skill's folder. Use the full path in commands, and run them from the user's project folder.

## What it reads, writes and sends

Tell the user if they ask, and keep to it:

* **Reads:** only files the user points to (photos, logos, screenshots, clips, a brand file) and the skill's own files.
* **Writes:** only inside a `visuals/` folder in the user's project (one folder per piece, e.g. `visuals/hero/`), plus temporary files it deletes.
* **Sends:** nothing. Pages load only three.js and Google Fonts from public CDNs, if they use them. The renderer runs a private headless browser with a throwaway profile, serves files only to itself, and never touches the user's logins or history.
* **Never without asking:** installing software, uploading or posting anything, or using an account.

## First time: the look

Look for `visuals/brand.json`. If there isn't one, ask in one short message, with your suggestion filled in so they can say yes: the brand or project name, one or two colours (or offer to pull them from their logo or site), fonts if they have them, and which look fits best (see the table). Save it and reuse it. If there's no brand, just pick a look and say which.

| Look | Feels like | Use for |
|---|---|---|
| `studio` | Clean product shot on a soft sweep | Tech, SaaS, app launches |
| `noir` | Night, rim light, warm halation | Cinematic reveals, fashion, music |
| `aurora` | Coloured light, glow | AI products, creative tools |
| `clay` | Soft, matte, friendly | Wellness, kids, explainers |
| `chrome` | Hard reflections, metal | Hardware, bold launches |
| `editorial` | Warm paper, big serif, cutouts | Food, craft, hospitality, scroll stories |

Details and the brand file format are in `references/looks.md`.

## Steps

### 1. Get the brief

Work out, asking only what you can't infer:
* **Where it goes:** website section, full page, app screen, video, deck.
* **Shape:** for video, which sizes (16:9, 9:16, 1:1, 4:5), length and fps. For web, desktop and phone both, always.
* **Assets:** none (procedural), the user's files, or prompts for an image model (see `references/assets.md`). When the user has no photos of a real product, build it procedurally and also hand over a short prompt pack, with the page's hex colours and the file names the page expects, so photoreal pictures can drop in later.
* **Don't draw food in code,** or anything else sold on its texture: bread, a dish, skin care, fabric. Shapes and gradients can't make it look edible, and a croissant drawn in CSS reads as a moon. Ask for a photo first (one phone shot on a plain background is enough; the renderer can cut it out). With none, build the piece around the process, the material or the type (layers, folds, steam, a giant word), give the prompt pack, and tell the user where in the page each photo goes when it comes.
* **Any other product drawn in code** must read as that product at a glance. Draw its real silhouette as an SVG path and look at it small. If it could pass for something else, treat it like food.
* **The one moment:** what should someone feel or remember? Every good piece has one signature moment.

### 2. Plan the depth stack and the engine, then show the plan

Write a short plan and show it to the user before you build anything bigger than one section:

```
Piece: a pottery studio, how a mug is thrown: website scroll story in 4 steps
Look: built from the studio's own glazes; a display face and a text face chosen for it
Moment: the clay rises off the wheel in depth as you scroll
Depth stack: object sandwich, layer parallax, soft layered shadows, blur on far layers, grain
Engine: Layers (2.5D), with SVG and cutout layers
Delivery: one page, about 1.2 MB first load
```

Use at least four depth cues (`references/depth.md`).

**What the subject is decides how it's built.**

**A thing is a real object in real 3D space.** When the piece has a subject that is a thing (an object, a creature, a cell, a plant, a molecule, a network of anything) and the user hasn't given a photo of it, build it on the Scene engine as a real object in space, even if the user never says "3D". Flat shapes with gradients, glows and parallax come out as a diagram, however many layers they sit on.

**Liquid glass is the method, not the material.** The method is real depth, one lens, light passing through things and liquid motion. The material follows the subject, and most subjects aren't glass: `tissue` for cells, petals, jellyfish, fruit, wax and sea glass; `metal`, `chrome` or `clay` for made things; `glass` only when the subject is glass or crystal. What makes it real:
* **Things at several depths:** one sharp near the lens and off centre, one or two behind it, a few far off, and one close to the lens, half out of frame.
* **One lens:** depth of field keeps the near one sharp, and far points of light open into soft discs.
* **Light inside the thing:** its own surface lights up (`S.innerLight`), with solid bright shapes inside that its body softens.
* **No faded overlays on a subject.** Light, glow and any effect that belongs to a thing is part of its own surface and shading. Never draw a glow, sprite or faded shape across it: it reads as pasted on. `check` notes one it finds (SP114).
* **An eye that travels:** a slow orbit or lean, never a locked camera.
* **Upright screens:** keep the cast in one group and turn it a quarter turn when the stage is taller than wide, so it fills a phone.
* **Look at the phone's picture, not only its layout.** Phones draw a cheaper tier: take `stills --size phone --tier 2` as well as the laptop stills.

Start from `recipes/organic-in-space/` for anything grown or organic, and from `recipes/glass-object/` for one made object ("a glass pretzel", "a chrome logo"; swap the material to suit it). Food and products sold on their look still want a photo (see Assets), and a photo or cutout the user gives is used as it is, never redrawn.

**Interfaces, type and diagrams are layered 2.5D,** finished in glass and gloss and moved with liquid motion. Use the Layers engine: flat, sharp SVG and CSS shapes (and photo cutouts) on layers in real CSS 3D space. Depth comes from perspective, translateZ, gentle rotations, soft layered shadows and slight blur on far layers.
* **Glass:** a few translucent panels in front of real content, with a backdrop blur, a lit top edge and a highlight that follows the viewer.
* **Gloss:** shapes get a face gradient, a specular highlight, a light rim and one sheen sweep on the subject.
* **Liquid motion:** soft springs, overlapping arrivals, layers that follow each other with their own lag, and a slow drift. Velocity never jumps.
* Text stays sharp, and only `transform` and `opacity` are animated.

How to build each, with the CSS, the budgets and the Safari limits, is in `references/glass.md`.

A page or video can hold both: the subject in a Scene behind, its headline and interface on layers in front. Cards, panels, buttons and other UI that should feel like glass are interface, even when the user says "real glass": they get the glass finish on layers.

| The piece needs | Engine | Template |
|---|---|---|
| **A thing with no photo of it:** an object, a creature, a cell, a plant, a molecule, a network. Or the user asks for real 3D models or an extruded logo ("feels 3D" alone is not that) | **Scene** (three.js), in the subject's material | `recipes/organic-in-space/`, `recipes/glass-object/`, `templates/scene.html` |
| **Interfaces, type and diagrams:** cards and UI (even "real glass" cards), heroes of type, scroll stories, logo reveals. Also the user's own photos and cutouts, and food | **Layers** (2.5D, CSS 3D) | `templates/layers.html` |
| The user asks for a shader: gradients, fluid, bokeh, depth-map photo parallax | **Shader** (WebGL2) | `templates/shader.html` |
| Realistic materials or a turning product scrubbed by scroll (sparingly) | **Frames** | `templates/frames.html` |

**Websites:**
* A live animation in the page, never a video file standing in for one. It responds to scroll or the pointer.
* One memorable moment per page; everything around it stays calm.
* A hero is the object sandwich: a large headline behind, the product in the middle, small details in front.
* To explain something, tell a 3 or 4 step scroll story.

See `references/web.md`.

**Videos:**
* A 6 to 15 second motion graphic with a slow camera move.
* The first 2 seconds hold the most striking image or line.
* The middle shows one idea per scene, with items arriving one after another.
* The last 2 to 3 seconds hold the logo or call to action still.
* It must read with the sound off.
* Vertical for Reels and TikTok, horizontal for YouTube and slides.
* Plain HTML, CSS and JavaScript only, with no outside libraries, on one timeline at 60 fps. The one exception is a thing in a Scene (above), which uses the Scene engine and the three.js file that ships in `vendor/`.

The rules and the process are in `references/video.md` under "The house style for video".

**Loops:** a loop ("an animated loop of…", a background, a screensaver, a deck clip) has no hook and no end card. It's one continuous move of 8 to 20 seconds, and everything in it turns or drifts a whole number of times, so the last frame meets the first. Check it with `flow --loop`.

**Words only when the brief has words.** A loop, a background or an object on its own gets no headline, caption or label. Never invent a title, a tagline or product copy to fill the frame. Add text when the user gives it or asks for it, or when the piece is a page, an ad or a reveal that can't work without it.

Engines layer: a Frames stage with DOM headlines and a grain overlay uses three.

**Recipes** are tested patterns, each a working demo with a README. Read the README before you use one, and give its demo the brief's own colours (and for the layered ones, its fonts and the glass finish):
* `recipes/strip-wipe/`: a change of scene in strips, either slats turning like blinds or colour bars rising. For video, or between the steps of a scroll story.
* `recipes/object-in-sentence/`: a small object stands in for a word in a headline and rolls, drops or pops into its gap. One per page, as its memorable moment.
* `recipes/organic-in-space/`: nerve cells of soft translucent tissue firing in a seamless loop with no words, seen through one lens: a near cell sharp, others soft behind it, each signal a stretch of the fibre's own light. On the Scene engine. Use it for anything grown or organic (cells, roots, coral, jellyfish, a molecule, a network), and change the subject with `S.blob` and `S.limb`.
* `recipes/glass-object/`: a named thing made of real glass (the demo is a pretzel), leaning in a seamless loop with no words. On the Scene engine. Use it for any "a glass X", and swap the material for metal or chrome objects.

**Open brief? Show concepts first.** When the user hasn't given a clear direction ("make it look amazing"), don't bet everything on one idea. At level 1, build 2 or 3 short concept pages that differ in look, layout or engine. Put them side by side with `node <skill>/scripts/sandpaper.mjs concepts a.html b.html c.html` and let the user pick. At level 2, describe 2 or 3 directions in a line each and ask. Skip this when the brief is already specific. See `references/flow.md`.

### 3. Build it

Start from the template or recipe. At level 1, `node <skill>/scripts/sandpaper.mjs new <engine> visuals/<name>` starts from a template, and `new --recipe <name> visuals/<name>` starts from a recipe's finished page, with its runtime, three.js and its own script copied beside it. Otherwise copy the file. Then write the scene: see **The runtime** below. Keep these in mind as you go:

* Time comes from `t` (seconds), never the clock, so the page renders to video exactly.
* Every block of text must show at some point in its stage's timeline, or `check` fails it. Mark text that shows only on hover or in another state `data-optional`.
* All readable text is DOM or SVG, not pixels in a canvas. Mark it `data-sharp`: depth blur never touches it, and on a `data-depth` plane it follows the pointer or tilt but not the idle drift, so it comes to rest on whole pixels. A headline moved by hand follows `sp.steady` instead of `sp.viewer` for the same reason.
* Take colours, fonts and finish from the look. Don't hand-tune thirty values.

### 4. Look at it

At level 1, render stills at key moments and look at the contact sheet before anything else:

```
node <skill>/scripts/sandpaper.mjs stills visuals/hero/index.html --count 6
node <skill>/scripts/sandpaper.mjs check visuals/hero/index.html
```

Always take stills at a laptop size and at a phone size (`--size 390x844`). On a page with several sections, take them of every section (`--stage "#hero"`, `--stage "#finale"`): without `--stage`, stills follow the page's scroll-driven stage and never show the others. `--scroll-to "footer"` shows anything else (an ending, a footer). A section nobody looked at is where the faults hide.

Stills and flow reports go in a `.review` folder beside the page's folder (`visuals/.review/hero-stills`), so they never ship with the page. `stills --reduced` saves the one frame a visitor with reduced motion sees, and `check` fails that frame if it's blank or hides the words.

`check` covers:
* console errors and page weight
* frame times at phone and desktop sizes
* reduced motion, the poster and pixel ratio
* whether seeking is deterministic
* a lint for code that breaks exact renders (unseeded random, clock reads, timers, private animation loops, CSS transitions on timeline motion) and for fonts that didn't load

For anything that moves, also run `flow`, and fix until it reports zero FAILs:

```
node <skill>/scripts/sandpaper.mjs flow visuals/hero/index.html          # add --loop for loops
```

It reads every frame for stutters, one-frame flashes, jumps, moves that stop dead, layers that update slower than the timeline, and text left blurred or scaled at rest. For loops it also checks the seam. The rules and numbers are in `references/flow.md`.

Look at the live page too, not only the stills or the rendered file. Stop it at every hold and every place where layers cross. Two things count as bugs even when the render looks fine:
* text cut by a layer that passes over it
* words or shapes from the scene before that are still visible

Then fix what looks cheap (flat light, floating objects, soft text, too much glow) using `references/glass.md`, `references/finish.md` and `references/depth.md`. At level 2, open the page yourself if you have a browser tool, or tell the user what to look for.

### 5. Deliver

* **Website or app:** run `check` until it's clean. Use `bundle` for a single self-contained file, or `bundle --folder` for a folder to publish as files (a Claude artifact with frame sets, for example). See `references/web.md` and `references/app.md`.
* **Video:** once `flow` shows zero FAILs, `render` with the sizes asked for. Then confirm size, fps and length with `ffprobe`, and look at a middle frame. See `references/video.md`.
* **Scroll film:** render the scene, then `scrub` it into a frame set for the page, or scrub the user's own clip.

### 6. Hand it over

Tell the user what was made and where, how to open or embed it, the weight on phones, and one or two things they could change (the look, the accent colour, the length). Show a still.

## The quality bar

Hold every piece to these. They come from where this genre usually fails:

* **Four or more depth cues** that agree. One cue alone looks like a gimmick.
* **Sharp text:** DOM or SVG on live pages; 2x render for small text in video. No layer ever cuts through a word, and no leftover text sits behind the next scene.
* **Fast on phones:** first load about 2.5 MB at most; pixel ratio capped at 2; rendering paused off screen and in hidden tabs; poster first.
* **No scroll hijacking.** Native scroll; pinned sections at most about 4 screens long.
* **Reduced motion** gets a still, with no parallax and no auto-play.
* **No text baked into images.** Set it in HTML.
* **Seamless backgrounds:** the scene or image background matches the page hex exactly.
* **iOS limits:** never decode more than about 20 large images at once; keep 3D CSS layers to a handful per section; tilt only behind a "Tilt to explore" tap.
* **Assets live with the page,** never hot-linked from someone else's server.
* **Glass within budget:** at most three glass panels in view, blur from 12 to 24 px, a solid fill on low tiers and for reduced transparency. Check the frame time in Safari.
* **Readable on a phone:** in video, no text smaller than 2.5% of the frame's short side (27 px at 1080p, the same on 9:16). Give every text element an explicit size; a line that can't be that big gets cut.
* **Every light has a source.** A glow, orb or halo sits on the thing that gives off the light (the logo, the spark, the start of the beam) and moves with it. A glow floating on its own reads as a mistake.
* **No straight edges on glows.** A mask, clip-path or overflow clips a glow or shadow at the element's box and leaves a hard line. Put the glow on its own layer without the mask, or pad the masked element by the glow's size.
* **Touch targets at least 44 px tall** on phones: buttons, cards, chips and links.
* **Restraint:** if the first thing a viewer notices is the grain, the glow, the gloss or the bounce, turn it down.

## Type and taste

Generic is the failure that hurts most, because the user has seen it a hundred times. These apply to every piece, whether or not another design skill is installed:

* **Ground it in the subject.** Distinctive choices come from the subject's own world: its materials, history, vernacular and audience. A bakery, a bank and a game studio should not share a palette or a typeface.
* **Choose the typefaces on purpose for this brief.** One family or two clearly different ones, a clear type scale, and real weights loaded (no faux bold). Never fall back on the usual defaults: Inter, Roboto, Arial, plain system stacks, Space Grotesk, Instrument Serif, Bricolage Grotesque, Geist, DM Sans, Manrope, Poppins. Use one only if the brand or the user asks for it. In a headline, treat the type as part of the picture, not just a container for words.
* **Plan before you build.** Write 4 to 6 named hex colours, the typefaces and their roles, the layout in a sentence, and what makes this piece unlike others. Then ask whether a similar brief would have landed in the same place. If it would, change that part and say what you changed.
* **Avoid the tells of generated design** unless the brief asks for them:
  * warm cream with a big serif and a terracotta accent
  * near-black with one acid-green or vermilion accent
  * the SaaS card kit: identical rounded cards, the same soft grey shadow, gradient washes
  * tracked-out ALL-CAPS eyebrow labels over every heading
  * one accented word in a headline
  * "A · B · C" meta strings
  * arrows tacked onto buttons
  * 01 / 02 / 03 markers on content that isn't really a sequence
* **One memorable moment.** Spend boldness in one place and keep the rest quiet. A single orchestrated reveal beats fade-and-slide-up on every section.
* **Words are design too.** Plain, specific copy in the user's language, in sentence case. A button says what it does. And no words at all on a loop or an object piece whose brief has none.

Details and font suggestions are in `references/taste.md`. `check` flags default fonts (lint SP108) and fonts that didn't load (SP106).

## The runtime

Plain script files in `runtime/`, with no build step and nothing from npm. Load `sandpaper.js` first, then only the kits you use: `type.js`, `finish.js`, and `shader.js`, `scene.js` or `frames.js` when the piece needs that engine, and `export.js` for a page that saves itself (below). The templates show each one working.

A 2.5D Layers stage, the default:

```html
<div id="stage">
  <div class="sp-back sky"></div>                                <!-- behind everything -->
  <h1 data-depth="-1.3" data-sharp>Bread, slowly</h1>             <!-- headline behind the subject -->
  <img src="loaf.svg" data-depth="0" alt="A sourdough loaf">      <!-- the subject -->
  <p class="sp-front" data-depth="0.6" data-sharp>Order by 8 pm</p>
</div>
<script src="runtime/sandpaper.js"></script>
<script>
const sp = Sandpaper.create({ el: '#stage', look: 'editorial', duration: 8 });
sp.layers({ strength: 30, focus: 0, aperture: 1.5 });           // parallax and depth blur by data-depth
sp.update((t) => { /* set transform and opacity from t only */ });
</script>
```

**Core.** `Sandpaper.create({ el, look, duration, fps, loop, drive, … })`:
* `drive: 'time'` (the default) or `'scroll'`. A tall `.sp-pin` wrapper around a sticky stage turns native scroll into progress from 0 to 1.
* `look` takes a look name or a brand object, such as `{ base: 'studio', bg, fg, accent }`.
* `viewer: { pointer, touch, tilt, drift }` sets what moves the eye; `false` turns it off.
* Also: `size`, `poster`, `still`, `tier`, `pixels` (the total-pixel cap) and `motion: 'force'`. A fixed `size: [1920, 1080]` stage scales to fit its parent, so a video can also play inside a page.

On the stage:
* `sp.update((t, dt) => …)` runs every frame. Set styles from `t` only.
* `sp.seek(t)`, `sp.play()`, `sp.pause()`, `sp.setLook(name)`, `sp.on('ready' | 'look' | 'tier' | 'resize' | 'visible', fn)`.
* State: `sp.t`, `sp.elapsed`, `sp.progress`, `sp.scroll`, `sp.viewer` (x, y, z from -1 to 1), `sp.width`, `sp.height`, `sp.tier` (0 still to 3 high), `sp.reduced`, `sp.rendering`.
* `sp.elapsed` never wraps with the loop. Use it for entrances that should play only once.

**Layout hooks:**
* Classes: `.sp-back` and `.sp-front` place a layer behind or in front of the canvas. `.sp-ui` is hidden in renders.
* Look colours and fonts arrive as CSS variables on the stage: `--sp-bg`, `--sp-fg`, `--sp-muted`, `--sp-accent`, `--sp-accent2`, `--sp-accent3`, `--sp-display`, `--sp-text`. Looks name system fonts only as fallbacks. Load the typefaces you chose for the brief (a Google Fonts link), then `await Sandpaper.setFonts({ display, text })` before `create()`. It settles once the fonts load (3 s at most), and the first frame waits for them. When you keep a look's own pairing instead, `Sandpaper.fontsHref('noir', 'clay')` gives the Google Fonts address for those looks, and `await Sandpaper.fontsReady('noir')` waits for that look's faces before you measure or split text.

**Timeline helpers on `Sandpaper`:**
* `span(t, start, dur, ease)`: 0 before, 1 after, eased in between.
* `stagger(i, each)`, `key(t, keyframes)`, `rand(seed)`, `noise`.
* `ease.spring`: the house spring. Also `ease.enter`, `exit`, `inOut` and `soft`.
* `cssSpring(bounce = 0.2, points = 32)`: the same spring as a CSS `linear()` string, for CSS or Web Animations.
* `camera.push`, `punch`, `shake`, `whip`, `beat`.
* `clamp`, `lerp`, `remap`, `smoothstep`, `damp`.

**Kits:**
* `sp.layers({ strength, focus, aperture, haze })`: every `data-depth` element becomes a plane (0 is the screen, negative is behind). At rest, planes sit on whole pixels.
* `sp.tilt(cards, { max: 9, lift: 12, ambient: 0.5 })`: tilt cards whose children carry `data-z`, with a `.sp-glare` child that tracks the light. A card leans toward the pointer or finger on it, the others follow the visitor at half strength, and all rest at `transform: none`. `lift` raises the active card with a deeper shadow (a card with `overflow: hidden` clips that shadow; pass `shadow: false` to style your own from `--sp-lift`). Style `.sp-pressed` for the pressed state.
* `Sandpaper.type.reveal(sp, 'h1', { kind: 'keynote' | 'rise' | 'mask' | 'fade', at, each })`: title entrances as a function of time, so they scrub and render exactly. They move only transform and opacity.
* `Sandpaper.finish(sp, { grain, vignette, leak })`: grain and lens finish over DOM, from the look.

**Other engines, used only when asked for or needed:**
* **Shader:** `Sandpaper.shader(sp, { fragment, uniforms })`. You write `vec4 image(vec2 p, vec2 uv)`, with the look colours, time, viewer and scroll built in. `#include <noise>`, `<sdf>` and `<ray>` add helpers.
* **Scene:** `const THREE = await Sandpaper.three(url)`, then `Sandpaper.scene(sp, THREE, { camera: 'window' })`. It gives studio materials (`S.material('glass' | 'chrome' | 'clay' | …)`), shapes (`S.roundedBox`; `S.tube(points, { radius })` for anything bent from one strand; `S.limb(points, { from, to, lumps })`, a tapering strand for anything grown; `S.blob(radius, { pulls })`, a lumpy ball), `S.text`, `S.contactShadow`, `S.haze` and a finish pass. Materials include `'tissue'` (soft, translucent, a wet sheen) and `S.material('glass', { milk: 0.8 })`, glass that holds a little light so it shows over a dark ground. Light that belongs to a thing goes in its own shading with `S.innerLight(material)`, never as a glow drawn over it. `S.aboveGlass(mesh)` keeps loose light that's on no subject (specks of dust) out of what glass bends. The option `dof: { aperture, blur }` is a lens blur. `S.extrudeSVG` isn't tested yet, so check it in stills before relying on it.
* **Frames:** `Sandpaper.frames(sp, { manifest })` plays a scrub pack made by `scrub`, loading coarse to fine within a memory budget.

**Render contract.** Every page exposes `window.SANDPAPER = { ready, duration, fps, size, drive, seek(t) }`, and the renderer drives that. Anything that moves must be a pure function of `t` (or of `sp.elapsed` for once-only entrances), so `seek` always draws the same frame. Scroll pages are really scrolled.

**Commands** (level 1, `node <skill>/scripts/sandpaper.mjs …`):

| Command | Does | Useful flags |
|---|---|---|
| `doctor` | Checks Node, ffmpeg and a browser | |
| `new <layers\|shader\|scene\|frames> <folder>` | Starts a piece from a template | `--recipe <name>` starts from a recipe instead, `--force` |
| `stills <page>` | Captures stills and a contact sheet, in `.review/` beside the page's folder | `--at 0,2.5,5` `--count` `--size 9:16` `--scale 2` `--reduced` (the reduced motion frame) `--tier 2` (a phone's picture) `--stage` `--scroll-to` `--out` |
| `check <page>` | Checks errors, weight, frame time, determinism and the lint | |
| `poster <page>` | Writes frame 0 as a small JPEG beside the page, for the page to show while it loads | `--size phone` (writes `poster-tall.jpg`) `--at` `--quality` `--out` |
| `flow <page>` | Checks motion frame by frame | `--loop` |
| `concepts a b c` | Shows concepts side by side | |
| `render <page>` | Renders video | `--size` `--fps` `--duration` `--format mp4\|gif\|png` `--supersample` `--motion-blur` `--crf` `--web` (a light MP4 for a page: about a tenth of the size) `--out` (write it outside the page's folder) |
| `scrub <page\|clip>` | Makes a frame set for scroll | `--frames 96` `--width` `--mobile-width` `--hide ".ui"` |
| `bundle <page>` | Builds one self-contained file, or with `--folder` a folder that stands on its own (relative paths, three.js from cdnjs), to publish as a multi-file page | `--folder out/` `--offline` `--inline-frames` `--out` |
| `preview <page>` | Serves the page locally | |

Not built or not tested yet, so don't promise them:
* the transition kit and a web component
* `hevc`, `prores`, `webm-alpha` and `--master` outputs, which are untested; use `mp4` and say so if the user needs another format

## References

Read the one you need, when you need it:

| File | Read when |
|---|---|
| `references/depth.md` | Planning any scene: depth cues, the object sandwich, the window camera |
| `references/speed.md` | Anything live: tiers, budgets, loading order, iOS limits |
| `references/sharpness.md` | Text or edges look soft; before a final render |
| `references/motion.md` | Writing a timeline: easing, durations, camera moves, beats |
| `references/flow.md` | Before any timeline and before every render: the smoothness bar `flow` measures, control rules, avoiding the generic look, concepts first |
| `references/finish.md` | The last pass: grain, bloom, halation, leaks, transitions |
| `references/glass.md` | Any default piece: glass panels, gloss, liquid motion, and their budgets |
| `references/taste.md` | Choosing typefaces and a palette for the brief; avoiding the generic look |
| `references/looks.md` | Picking or building a look; brand files; tone mapping |
| `references/layouts.md` | Page or frame composition: scroll films, dials, connector lines |
| `references/assets.md` | Photos, cutouts, depth maps, image-model prompts, frame sets |
| `references/web.md` | Shipping a website section; Claude.ai artifacts |
| `references/video.md` | Any video: the house 2.5D style and process, sizes, formats, decks |
| `references/app.md` | App screens: tilt cards, device float, shader backgrounds |

## Only in Claude

* **Claude.ai:** work at level 2. One HTML page with the runtime inlined, and three.js from cdnjs only for 3D. To let the user save the piece, load `runtime/export.js` after `sandpaper.js` and add the export panel. It puts a Save button on the stage that saves a PNG or an MP4 at the size picked (wide, tall or square), stepping the timeline frame by frame like the renderer and encoding H.264 in the browser. The artifact frame refuses downloads the page starts itself, so the panel saves through the downloads capability: declare it when publishing, and the viewer confirms each save. The button stays hidden until the capability answers.

  ```js
  Sandpaper.exporter(sp, { name: 'neurons' });       // after create(); the renderer never captures it
  ```

  It saves what is drawn on the stage's canvas (Scene, Shader). A Layers page, and words or shapes in HTML over the canvas, are not in the file: the panel says so, and the user needs level 1 for that file. A phone saves at its own quality tier. Keep the button off a page that ships to a website: guard it with `if (window.claude)`, as `recipes/organic-in-space/` does. Safari, a real phone and a live Claude.ai page are untested.

  Tilt is blocked there, so the page falls back to touch drag and a gentle drift. Remote images don't load; use procedural shapes or files the user uploads.
* **Claude Code:** work at level 1. The renderer runs locally, and `visuals/` stays in the user's repo.
