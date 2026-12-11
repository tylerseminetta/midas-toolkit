# Video: rendering a Sandpaper page to a file

Read this when the output is a video: a logo reveal, a product turntable, a social clip, a slide-deck clip, or frames for a scroll film.

## The house style for video

This is the default for every product, brand, logo and personal animation video. Use something else only when the user asks for it (a shader, lifelike 3D, or footage), or when the subject is a thing with no photo of it: an object, a creature, a cell. That subject is a real object in 3D space on the Scene engine, in the material that suits it (SKILL.md, "What the subject is decides how it's built"); the timing and pacing rules here still apply.

**The look for type, logos and diagrams: modern 2.5D, not lifelike.** Flat, sharp vector shapes (SVG and CSS) sit on layers in real CSS 3D space. Depth comes from the space, not from 3D models:
* `perspective` on the stage, with each layer at its own `translateZ`
* gentle rotations: a few degrees, never a spin
* soft layered shadows: two or three stacked shadows, not one hard one
* slight blur on background layers (1 to 4 px), so the eye reads them as far away

Objects should feel like they move through space while staying flat graphics. This is the Layers engine.

**Finished in glass and gloss, moved like liquid.** Shapes get a face gradient, a specular highlight and a light rim. The subject gets one sheen sweep, and the logo usually gets it at the end. Captions and the call to action can sit on a glass pane over the scene: a tint, a bright top edge and a pre-made highlight, with no backdrop blur. Motion uses soft springs, overlapping arrivals and layers that lag each other slightly, so nothing starts or stops hard. The CSS and the numbers are in `references/glass.md`.

**The shape of the piece:**
* **6 to 15 seconds,** with a slow camera move through the layers: a push-in of 3 to 8%, or a slow drift sideways.
* **First 2 seconds:** the most striking image or line, already moving, to stop the scroll. A reveal starts from nothing or from light, never from a dark or dim copy of the words: a grey ghost of the logo before it lights up reads as a broken first second.
* **Middle:** one idea per scene, with items arriving one after another.
* **Last 2 to 3 seconds:** the logo or call to action, held still long enough to read. Only micro-motion.
* **Sound off:** it must make sense with no audio, so the words that matter are on screen, large.
* **Orientation:** vertical (9:16) for Reels and TikTok; horizontal (16:9) for YouTube and slides. Make both if the piece goes to both.
* **A loop is different.** When the user asks for a loop, a background or a screensaver, there's no hook, no scenes and no end card: one continuous move, 8 to 20 seconds, with every moving value (the idle viewer drift included, through `viewer.path`) completing whole cycles, so the last frame meets the first. It carries no words unless the user gave some.

**Plain HTML, CSS and JavaScript only.** No outside libraries: no three.js, GSAP or Lottie, and no CDN scripts. Only the Sandpaper runtime files, copied next to the page. The one exception is a piece whose subject is an object made of a material, such as "a glass pretzel" or "a chrome logo". That is built on the Scene engine with the three.js file from the skill's `vendor/` folder, copied next to the page too (`recipes/glass-object/`). Fonts are the one outside thing. Load them from Google Fonts, or better, keep the woff2 files in the piece's folder so the render works offline.

**Motion that feels buttery:**
* Animate only `transform` and `opacity`, so the graphics card does the work. Never animate width, height, top, left, margins, `filter` on large layers, or shadows frame by frame.
* Use spring easing: `Sandpaper.ease.spring` on the timeline, or `Sandpaper.cssSpring()` for a CSS `linear()` spring in CSS or a Web Animations call. Panels, cards and words arriving get a bounce of 0.1 to 0.2 (one small overshoot). Logos, products and the final title land with bounce 0, so they never wobble; more only if the brand is playful.
* Stagger elements so they arrive one after another, overlapping: start each when the one before is about half done (80 to 140 ms apart for 900 ms moves).
* Keep scenes short: 1.5 to 3 s each, and 6 to 15 s for most whole pieces.

**One timeline.** Everything is driven by one timeline (`t` in seconds) that can be set to any exact time. Each frame then renders the same way every time, at 60 fps. No timers, no CSS transitions on timeline motion, no clock reads, no unseeded random. `check` and `flow` both enforce this.

**Graphics:**
* Crisp and high-contrast.
* One consistent palette for the whole piece.
* A bold, readable font chosen for this brief (see `references/taste.md`), set large.
* Plenty of empty space.

If a frame looks cluttered, take something away. Don't add more.

**The process:**
1. **Plan the scenes first:** a numbered list of scenes with their times, what moves and what the viewer reads. Show it to the user for anything longer than a few seconds.
2. **Build** the page.
3. **Look at stills** from each scene (`stills`). Check for text running off screen, muddy contrast and crowding. Fix what you find.
4. **Run `flow`** and fix it until there are zero FAILs: stutters, flashes, dead stops, choppy timing. If the piece also plays live in a page, watch that too at every scene change and at the end card: leftovers from the scene before must be fully gone.
5. **Render:** the renderer steps the timeline frame by frame in a headless browser, saves PNG frames and encodes them with FFmpeg. Default 60 fps, H.264, plus a master if asked.
6. **Tell the user where the finished file is,** with the full path, and show a still.

## How it works

A video is a Sandpaper page with a timeline. The renderer opens the page in a private headless Chrome, seeks to each frame's time, captures it as a PNG, and hands the frames to ffmpeg. Because time comes from the frame number, every frame is exact: no dropped frames, no stutter, and the same result every run.

Nothing gets installed from npm. It needs Node 22+, ffmpeg and a Chrome-style browser already on the computer. The renderer's `doctor` command checks this and prints the install line for anything missing.

## Sizes and rates

| Use | Size | fps |
|---|---|---|
| YouTube, decks, websites | 1920×1080 (16:9), or 3840×2160 for 4K | 60 |
| Reels, TikTok, Shorts, Stories | 1080×1920 (9:16) | 60 (the app may show it at 30) |
| Feed posts | 1080×1080 (1:1) or 1080×1350 (4:5) | 60 |
| Cinematic, when asked | any of the above | 24 |
| Scroll-film source | 1920×1080 or the stage's aspect | 30 (it's scrubbed, not played) |

The house style renders at 60 fps everywhere. Use 24 or 30 only when the user asks, or for a scroll-film source. A deck clip should loop cleanly: the last frame should match the first.

## Making one piece for several shapes

Build one page with a fluid stage (no `size` in `Sandpaper.create`) and render each shape from it with `--size 16:9` and `--size 9:16`. A fixed `size: [1920, 1080]` stage keeps its own shape and comes out letterboxed in 9:16. With `--size`, every default name carries the size (`index-1920x1080.mp4`, `index-1080x1920.mp4`, and the same for stills and flow), so the two shapes never replace each other. `--out` names a file yourself.

Compose on a safe area, then let the scene reframe:
* Keep the subject and the title inside the centre square. It works in 16:9, 9:16 and 1:1.
* In 9:16, stack: title in the top third, subject in the middle, call to action in the bottom third, clear of the platform's own buttons (about the bottom 20%).
* The window camera keeps a minimum visible area at any aspect ratio, so the subject never gets cropped.

## Outputs

| Format | Use |
|---|---|
| MP4 (H.264, yuv420p, CRF 16 to 18, bt709, faststart) | Publishing anywhere. The default |
| Web MP4 (`--web`: CRF 24, a lighter poster) | A video that ships inside a web page, like a background loop: a 12 s 1080p loop comes to about 4 MB at 30 fps. Write it with `--out` outside the page's folder, then copy in only the MP4, so the master and its poster don't ship with the page |
| Master (yuv444, or ProRes 4444) | Editing, archiving, colour-critical text |
| HEVC 10-bit | Smooth gradients at a small size, Apple devices |
| ProRes 4444 or WebM with alpha | Overlays for an editor (a logo over other footage) |
| PNG sequence | Handing frames to another tool |
| GIF or WebP | Small previews in docs and chats |
| Scrub pack | Frames, manifest and a scrubbable MP4 for a website scroll film |

## Quality switches

* **Supersample 2x:** render at twice the size and scale down. Use it for anything with small text or thin lines.
* **Motion blur:** 8 sub-frames per frame across a 180° shutter. Use it for fast motion; skip it for slow, calm pieces.
* **Master:** a yuv444 or ProRes file alongside the MP4.
* **Drafts:** JPEG frames at 1x, for a quick look.

## Look before you render

1. Render **stills** at a few key times first (the open, the hit, the hold) and look at the contact sheet. Stills take seconds; a full render takes minutes.
2. Fix what looks cheap (see finish.md and depth.md). Look at every still at phone size for what `check` and `flow` can't see: text too small to read, a glow cut off in a straight line, a light with no source, and a dim or empty first second.
3. Render the video, then check it with `ffprobe` (size, fps, length, pixel format), and look at a frame from the middle.

## Text in video

DOM text is captured too, because the renderer screenshots the whole page. Still:
* Nothing smaller than 2.5% of the frame's short side: 27 px in a 1920x1080 or a 1080x1920 frame. Set every size in `vmin` or in px of the stage size, never by inheritance. A tagline that can't be that large is cut, not shrunk.
* Render at 2x if titles are small.
* Coloured text on a dark background smears in 4:2:0. Make it larger or bolder, or deliver the master.
* Keep titles inside the safe area and on screen long enough to read (see motion.md).

## In Claude.ai (no renderer)

In Claude.ai, build the piece as a live page the user can watch and scrub, and add the export panel (`runtime/export.js`, `Sandpaper.exporter(sp, { name })`; SKILL.md, "Only in Claude"). It saves an MP4 or a PNG of the timeline at 16:9, 9:16 or 1:1, encoded in the browser with WebCodecs, through the page's downloads capability. It saves only what is drawn on the canvas, so a Scene or Shader piece can save itself; a Layers piece, or words set in HTML over the canvas, need the renderer (level 1: Claude Code with Node, ffmpeg and Chrome). The panel's MP4 is H.264 at 30 fps by default; the renderer's is sharper (2x supersampled, 60 fps), so use it for a final master when you can.

## Audio

Sandpaper makes picture only. Add music in an editor, or mux a track with ffmpeg (`-i music.m4a -c:a aac -shortest`). If the user has a track, time the cuts to its beats (frames per beat = 60 / BPM × fps).

## Decks

Slides get clips and stills, not live scenes:
* A short loop (4 to 8 s) as MP4 for Keynote, PowerPoint or Google Slides.
* A 2x PNG still for the title slide or a PDF.
* Match the deck's aspect ratio (usually 16:9) and its background colour exactly.
