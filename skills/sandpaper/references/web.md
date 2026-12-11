# Web: shipping a live Sandpaper section

Read this when the output is a website section, a landing page or a Claude.ai page.

## The shape of a live section

```
<section class="hero">                 ← a normal page section; the page scrolls natively
  <div class="stage">                  ← position: relative (or sticky inside a tall section)
    <img class="poster" ...>           ← the scene's best still; shows at once, and is the fallback
    <canvas>                           ← added by the engine
    <h1 data-depth="-0.4">...</h1>     ← real DOM text, layered for the object sandwich
  </div>
</section>
```

* The scene lives in one stage element, not the whole page. The rest of the page is normal HTML.
* The poster is a real `<img>` with `alt` text, so the section reads fine with no JavaScript, on tier 0, and for reduced motion.
* The canvas is decoration, so it gets `aria-hidden="true"`. Everything meaningful is DOM.

## Before you call it done

- [ ] No console errors, on desktop and at a phone size (390×844)
- [ ] Every button, card, chip and link is at least 44 px tall on a phone
- [ ] The poster shows at once and swaps out only after the first real frame
- [ ] Reduced motion shows one still and no parallax (test with the browser's reduced-motion emulation)
- [ ] Native scroll; pinned sections are at most about 4 screens of scroll
- [ ] Pixel ratio capped at 2; the frame time readout stays within budget at phone size
- [ ] First load under about 2.5 MB on a phone
- [ ] Rendering pauses when the stage is off screen and when the tab is hidden
- [ ] Text is DOM, sharp, and readable at 200% zoom
- [ ] The background matches the page exactly, with no visible box
- [ ] On iOS, tilt is behind a "Tilt to explore" chip, with touch drag as the fallback
- [ ] On a phone, nothing overlaps at the bottom of the screen: the tilt chip sits at the bottom centre, so move it (`viewer: { tiltAt: 'top' }`) or drop the scroll cue when a button or panel sits there
- [ ] Every asset is hosted with the page, not hot-linked from someone else's server

## A live page, in glass and layers

When the page has a subject that is a thing (an object, a creature, a cell) and the user hasn't given a photo of it, that subject is a real object in 3D space on the Scene engine, in the material that suits it, behind the page's type. A photo or cutout the user gives is used as it is, on layers, and food still wants a photo (SKILL.md, "What the subject is decides how it's built"). Everything else on a Sandpaper website is layered 2.5D. Flat, sharp SVG and CSS shapes and photo cutouts sit on layers in real CSS 3D space, and they move live in the page as people scroll or move the pointer. It's never a video file standing in for an animation.

* **One memorable moment per page.** Pick the one thing people should remember: the product separating into its parts, the headline the product sits in front of. Make it the only big motion, and keep everything around it calm: no fade-up on every section, no hover lift on every card.
* **The hero is the object sandwich.** A large headline behind, the product in the middle, small details in front (a price, a button, a caption). Each layer moves a different amount with the pointer and the scroll (`references/depth.md`).
* **To explain something, tell a 3 or 4 step scroll story.** A pinned stage whose layers rearrange as each step comes in, with real text for each step. Native scroll only.
* **Pre-made scroll frames only where layers can't do it.** Realistic materials (food, fabric, liquid) or a turning product use the Frames engine, and only for that one moment. Everything else stays layers.
* **Motion rules:**
  * Animate only `transform` and `opacity`, with spring easing.
  * Items arrive one after another.
  * Things at rest sit on whole pixels, so text stays sharp.
  * Scroll-linked layers can use CSS `animation-timeline: view()` with no JavaScript at all.

## Choosing the engine

| The section needs | Engine |
|---|---|
| **Default:** heroes, scroll stories, cards, UI, text, cutouts | Layers (2.5D CSS 3D, plus scroll-driven animation) |
| The user asks for 3D: an extruded logo, glass, a lifelike product, particles | Scene (three.js) |
| The user asks for a shader: gradient, fluid, glow, bokeh, depth-map parallax on one photo | Shader |
| Realistic materials or a turning product, scrubbed by scroll, used sparingly | Frames |

Engines can layer when there's a reason to: a Frames moment with DOM headlines on top and a grain overlay is three working together.

## Scroll

* Use the browser's own scroll. Read progress from the section's position. Don't intercept wheel or touch events.
* For simple parallax and reveals, CSS scroll-driven animations (`animation-timeline: view()` or `scroll()`) run on the compositor with no JavaScript. They're supported in Chrome, Edge and Safari 26, and recent Firefox.
* Ease scroll-linked values a little (about 0.1 s), so a fast flick doesn't jitter.
* A pinned section is `position: sticky; top: 0; height: 100svh` inside a taller parent.

## Phones

* Use `svh` or `dvh` for full-screen heights, not `vh`, so the address bar doesn't jump the layout.
* Respect safe areas with `env(safe-area-inset-*)` and `viewport-fit=cover`.
* Tilt needs a tap to grant permission on iOS, and only over HTTPS.
* Test the 120 Hz and 60 Hz cases: animate from elapsed time.
* Big touch targets (44 px).

## In a Claude.ai artifact

Claude.ai pages can load scripts from cdnjs (three.js 0.187.0 is there, core only). Keep everything else inline:

* Inline the Sandpaper runtime files in `<script>` tags (or use the bundled single file). A page published as several files can also load its own files by relative path, which keeps big frame sets out of the HTML. `bundle page.html --folder out/` builds that folder: relative paths only, frame folders copied, and three.js from cdnjs unless you pass `--offline`.
* Load three.js from cdnjs, not from an inlined blob: artifact pages may run scripts only inline or from the listed CDNs.
* Use procedural shapes, or ask the user to upload images: remote images and fetches to other sites are blocked. Frames must be JPEG, PNG or WebP (not AVIF), or the page can't be shared outside the user's organization.
* Saving goes through the export panel (`runtime/export.js`; SKILL.md, "Only in Claude"), which uses the downloads capability, and the viewer confirms each save. It saves a PNG or an MP4 of what is drawn on the canvas; a Layers page needs level 1 for a file.
* Tilt is blocked inside the artifact frame on every device tested. Pointer, touch drag and a gentle drift take its place.

## Hosting

* Any static host works (Netlify, Vercel, GitHub Pages, Cloudflare Pages).
* Video and scrubbable MP4s need HTTP range requests (206 responses). All of these hosts support them; some local dev servers don't.
* Set long cache headers on frames and videos, which never change once rendered.

## Frameworks

The runtime is plain script files with no build step. In React, Vue or Svelte, create the stage once in an effect on mount. The runtime has no teardown method yet, so keep one stage per mounted section and don't re-create it on every render. Put the runtime files in the public folder, or import them as side-effect modules.
