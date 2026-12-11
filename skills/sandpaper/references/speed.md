# Speed: smooth on a phone, rich on a desktop

Read this before you ship anything live (a website, an app screen, a Claude.ai page). For video, speed per frame doesn't matter; see "Offline" at the end.

## The budget

| Display | Frame budget | Notes |
|---|---|---|
| 60 Hz | 16.7 ms | Most laptops, most phones in Safari |
| 120 Hz | 8.3 ms | ProMotion Macs, many Android phones. iOS Safari caps rAF at 60 fps by default |
| First load on a phone | about 2.5 MB | Before the first screen is fully there, including fonts and the first frames |

Always animate from elapsed time, never per frame, so 60 and 120 Hz look the same.

## Device tiers

Pick a tier when the page loads, then let a governor nudge the pixel ratio up or down while it runs.

| Tier | Who | What they get |
|---|---|---|
| 0 | No WebGL, a blocked GPU, or Save-Data on | A poster image (the scene's best still) and the DOM layers |
| 1 | Older or low-memory phones, software GL | Pixel ratio 1 to 1.25, no blur passes, half the frames, fewer particles |
| 2 | Most phones, most laptops | Pixel ratio up to 2, light post effects |
| 3 | Desktops and strong laptops | Everything: full post, depth of field, more samples |

Rules:
* **Clamp the pixel ratio.** Never more than 2, even on a 3x phone, and lower it by tier and by viewport size.
* **Cap the total pixels too.** A full-width window on a wide laptop at pixel ratio 2 is about 2.4 million pixels. In testing, a glass and chrome scene dropped to 30 fps there in Safari, while it held 60 fps at 1.2 million pixels. Keep the drawing buffer to about 2 million pixels on tier 2 and 3.5 million on tier 3, and lower still for glass (transmission draws the scene twice) or heavy post effects. Soft scenes like gradients and bokeh can go far lower without anyone noticing.
* **A governor watches real frame times.** If frames run long, step the pixel ratio down a little; if they've been fast for a few seconds, step it back up. Measuring frames beats guessing from the user agent.
* **Write per-tier choices once,** e.g. a particle count of 3000 / 1500 / 600 for tiers 3 / 2 / 1.

## Load in the right order

1. **Poster first.** A still of the scene shows at once, as a plain `<img>`. It is also the reduced-motion and tier 0 fallback.
2. **Compile while the poster shows.** Shaders compile in the background (three.js `compileAsync`). Swap the poster out only once the first real frame is drawn.
3. **Stream the rest.** Frame sequences load 10 frames first, then the rest in the background, nearest first.
4. **Fonts** load with `font-display: swap`, and a page that renders video waits for `document.fonts.ready`.

## Don't draw what nobody sees

* Pause the render loop when the stage is off screen (IntersectionObserver) or the tab is hidden.
* Start drawing a little before a section scrolls in (a 30% root margin), so it's ready when it appears.
* On long pages, keep only the active section and its neighbours alive. Dispose the rest.
* Recover from a lost WebGL context: listen for `webglcontextlost` and rebuild, or fall back to the poster.

## Phone cuts that nobody notices

* Pre-blurred textures instead of live blur passes.
* No depth of field, no screen-space ambient occlusion, half-resolution bloom.
* Serve every other frame of a frame sequence.
* Fewer, larger particles.
* Bake lighting into textures or an environment map. One live highlight is enough to sell it.

## Hard limits on iOS Safari

These come from WebKit bug reports and real sites crashing:
* **About 20 large images decoded at once crashes the tab.** 20 images at 4000×4000 is about 1 GB of memory. Keep a decode budget (about 160 MB on phones) and release the decoded frames farthest from the one on screen.
* **About 70 `translateZ` layers lags and can crash in landscape.** Keep 3D CSS layers to a handful per section.
* Tilt needs a tap to grant permission, and only over HTTPS.

## Weight

* Images: AVIF or WebP. A 1920-wide WebP at quality 80 is about 40 to 80 KB.
* Frame sequences: 120 frames is often 4 to 7 MB. Use a smaller set for phones (960 wide), load progressively, and consider a scrubbable MP4 (one file, range requests) when frames are too heavy.
* three.js core is about 700 KB raw and 170 KB gzipped from cdnjs. Use the Layers or Shader engine when you don't need real geometry.
* Host every asset yourself. Pages that link to someone else's CDN for images break when those links vanish.

## Never hijack the scroll

Native scroll only. Pinned sections are fine, but keep each one to about 4 screens of scroll at most. People should get through a story in a few flicks, not eight heavy scrolls.

## Offline (video and pre-rendered frames)

The opposite rule applies: spend time freely. Supersample at 2x, use full post, and add motion blur from 8 sub-frames. A frame can take 200 ms to render and nobody will ever know. This is why Sandpaper can render heavy 3D offline and scrub the frames live. You get offline quality at live speed.
