# Flow: smooth, controlled, sharp, and not generic

Read this before you write any timeline, and again before every render. `motion.md` has the curves, durations and camera moves. This file sets the bar a piece must clear, how that bar is measured, and how to keep the result from looking like every other piece of generated motion.

## The bar

A piece is done when:

1. `check` passes, including its lint.
2. `flow` reports **zero FAIL**, and every "look" is either fixed or deliberate. Tell the user which ones you kept and why.
3. You have looked at stills of the open, the hit and the hold.

```
node <skill>/scripts/sandpaper.mjs flow visuals/hero/index.html          # every frame of the timeline
node <skill>/scripts/sandpaper.mjs flow visuals/hero/index.html --loop   # also checks that the loop seam is clean
node <skill>/scripts/sandpaper.mjs check visuals/hero/index.html         # errors, speed, determinism, lint
```

## How flow measures smoothness

`flow` steps through every frame at the page's fps and reads the motion two ways. It tracks every text, image and svg element in the DOM: position, size, opacity, blur and scale. It also keeps a small grey copy of every frame, so it can read canvas and WebGL motion too. The small copies only find candidates: at that size text snaps to whole pixels and a slow move can look like a repeat. So every picture stutter or hard change is captured again at the render's own scale and judged there. A stutter must be a frame where nothing visibly changes, between frames where something visibly does. It prints a motion graph of the whole timeline and writes `flow.json`, plus a sheet of the frames around each picture finding. On a scroll-driven page (`drive: 'scroll'`), the stage is measured in its own frame: each capture is clipped at the stage's box where it is at that moment, and only elements inside the stage are tracked. Page content outside the stage just scrolls by. These go in a `.review` folder beside the page's folder (`visuals/hero/index.html` gives `visuals/.review/hero-flow`), so they never ship with the page. `--out` puts them elsewhere.

| Finding | What it means | Usual cause | Fix |
|---|---|---|---|
| **FAIL stutter** | A frame repeats in the middle of a move (the picture moves for two frames before and after it) | Two keys meeting at zero speed, a stepped or rounded time, or a value updated a frame late | Key from continuous `t`. Merge the keys, or ease through the middle with `inOut` |
| **FAIL flash** | One frame differs from both of its neighbours | A texture or font arriving late, a reset, a value that is briefly wrong | Preload before `ready`. Look for an `if` that fires on one exact frame |
| **FAIL jump** | One frame moves far further than the frames around it | A key with no ease into it, or two animations writing one property | One writer per property. Ease into every key |
| **FAIL soft at rest: blur** | Text lands with a small leftover blur (0 to 1.5 px) | The blur eases toward 0 but never reaches it, or a fixed offset is added | Write `filter: none` once the move is done |
| **FAIL soft at rest: scaled** | Text rests at a scale between 0.97 and 1.03 (not exactly 1), or above 1 | An entrance that stops short, or a scale-up | Land on exactly 1, then `transform: none`. Never scale text up |
| **FAIL animates a property other than transform or opacity** | The page changes a layout property (width, height, top, left, margins, padding, font size, line height, letter or word spacing) or a paint property (filter, shadows, colours, background, clip-path, radius) over time, inline or in an animation | Moving or sizing with layout, a blur-in, tracking that closes, a colour fade | Animate `transform` and `opacity` only (video.md). Close tracking by moving each letter with `translateX`. Do a blur-in by cross-fading a pre-blurred copy with opacity, or drop the blur. A line draw-on (`stroke-dashoffset`) is only a look, since nothing else can draw a line |
| **FAIL loop seam** (with `--loop`) | The last frame doesn't lead into the first | Cyclic motion that isn't driven by the loop length | Drive it from `(t / duration) × 2π` |
| **FAIL blank capture** | Frames capture one flat colour while the DOM has text or images in view | flow is measuring the wrong place, such as a page that moves its stage in a way flow doesn't follow | This is never a pass. Report it, and judge the piece from stills until it's fixed |
| look **steps** | Part of the picture changes on a steady cadence slower than the timeline, such as 24 fps grain on 60 fps (a 2-3 cadence), or the whole picture jumps on a steady beat, such as an image sequence with too few frames for its length | A layer keyed to `floor(t × rate)`, or a short frame sequence scrubbed over a long timeline | Fine for grain or a stepped look. Motion should change every frame. For an even cadence, pick a rate that divides the fps (30 on 60) |
| look **stops dead** | A move is still at more than 35% of its top speed on its last frame | Linear motion, or a hard clamp | `enter` or `inOut`. Linear is only for motion that never stops in view |
| look **all at once** | Three or more separate moves start within 35 ms of each other | Everything keyed to the same `at` | Lead with one. Start the rest 30 to 50% into it, or stagger them (motion.md) |
| look **never settles** | A title (28 px or larger) never holds still for 0.75 s | Idle floating, breathing or pulsing | Hold it. Put the life in the background or the camera |
| look **pops in** | Something appears at full opacity in one frame | No entrance | Fine on a hard cut. Otherwise give it one |
| look **hard change** | The whole picture jumps in one frame | A cut, or a pop | Fine if it's a cut (see transitions below) |
| look **sub-pixel rest** | Text rests on a fractional translate | A translate that ends between pixels | Round the resting translate, or use `none` |
| look **fade stops short** | Text rests at 90 to 99.5% opacity | An ease that never lands | Land on exactly 1, unless the dimming is meant |
| look **rests part-faded** | Text holds at 2 to 90% opacity for 0.75 s or more, after being brighter earlier | A fade that stopped partway, or a dim-down | Land it on 1 or 0. A dim-down that's meant (the last bullet stepping back) can stay. Text that fades up to a muted level and stays there is never flagged |
| look **covered** | Text is partly hidden (2 to 7 of 9 sampled points) under a solid layer stacked above it for at least half a second | A card or photo panel resting on the words | Move one of them, or let the layer pass by. Glass, gradients and cutout images don't count, and text that is hidden completely is treated as a scene behind the current one |
| look **opens still** | Nothing moves in the first half second | A still start | Open on something already moving |
| look **no motion for a long stretch** | The picture doesn't change at all for more than a quarter of the timeline | A hold or an end card, or motion that isn't reaching the screen | Fine for a hold. If things should move there, find out why they don't show |

Elements inside `data-depth` or `data-tilt` layers, or turned or placed in 3D (a 3D transform, `preserve-3d`, or a `rotate` around x or y), are depth. They move with the eye or the space on purpose, and perspective changes their size, so the landing, settle and blur checks leave them alone (their blur is depth of field), and a scale on them is only a look.

The lint inside `check`:

| Code | Level | What |
|---|---|---|
| SP101 | FAIL | `Math.random()`. Use `sp.rand()` or `Sandpaper.noise()` |
| SP102 | FAIL | `Date.now()`, `performance.now()`, `new Date()`. Draw from `t`, or `sp.elapsed` |
| SP103 | FAIL | `setTimeout` or `setInterval`. The renderer can't step a timer |
| SP104 | look | A private `requestAnimationFrame` loop. Use `sp.update` or `sp.on('frame')` |
| SP105 | look | A CSS `transition`. It starts on an event, not on `t`, so in a render it lags or snaps. Fine for hover UI |
| SP106 | FAIL | A named font that didn't load, so the text falls back |
| SP107 | look | Faux bold: a weight the page asks for that isn't loaded |
| SP108 | look | A default font no brand asked for. That covers the system stack (-apple-system, SF Pro, Segoe UI, Roboto, Helvetica, Arial, Georgia, plain serif or sans-serif) and the generated-design defaults (Inter, Space Grotesk, Geist, Bricolage Grotesque and the like, unless the page's look names them). Choose a face for the brief (taste.md), load it, and name it in `brand.json` |
| SP109 | look | Small text in a video: text in a fixed-size stage (`Sandpaper.create({ size })`) rendered under 2.5% of the stage's short side, 27 px at 1920×1080 or 1080×1920. It's measured in stage pixels at its largest, so an entrance that scales up isn't flagged. A responsive page has no fixed stage, so `render` and `stills --size` run the same measure on the whole page at the render size and print it as a warning before they start. It never blocks. Give the text a real size, or cut it |
| SP110 | look | A glow cut by a mask: an element with `mask-image` or `clip-path` that also has a `text-shadow`, an outer `box-shadow` or a `drop-shadow()` filter, or an element with `overflow` other than visible that has a `text-shadow`. The glow ends in a hard-edged box. Put the glow on a wrapper outside the mask, or on its own layer |
| SP111 | look | Faint text: text under 1.5:1 contrast against what is behind its words, meaning the nearest solid background below it, with any see-through layers laid over it. It's judged at rest (still faint a third of a second later). Where the ground is a canvas, image, video or gradient, it can't be known, so that text is left alone, as is outlined, gradient-filled, shadowed or blended text. Even giant type set back behind a subject needs about 1.5:1 |
| SP112 | look | Crowded at phone size: at 390×844, two visible texts or controls whose boxes overlap (by a quarter of the smaller one) where neither holds the other, at rest for a third of a second. Text is measured by its words, not its block, and anything an `overflow` or `clip-path` hides doesn't count, nor does a pair with a solid layer between them (a wipe or a scene in front). When a stage has tilt on (the default), the "Tilt to explore" chip an iPhone shows is counted where it sits (bottom centre, or `viewer.tiltAt`). Give the phone layout its own place for each |
| SP113 | look | Small touch target: at 390×844, a visible button, link, input, select, `[role=button]` or `[role=link]`, or a label for an input, under 44 px tall at its largest. Skipped: a link inside running text, an input whose label is tall enough, controls inside a fixed-size video frame, and anything hidden. The "Tilt to explore" chip counts too. Make the box at least 44 px tall with padding or `min-height`, even if the text stays small |
| SP114 | look | See-through layer over a subject: a glow or faded shape laid on top of a thing instead of being part of it. In the page, a lone element (no words, no children), painted see-through (part opacity, a fading gradient, a part-alpha colour, a blend mode, a blur or a glow), above an img, video, canvas, svg or `url()` background, and covering at least a quarter of itself there, still there a third of a second later. Glass panes (`backdrop-filter`), full-screen finishes, the runtime's glare, a sheen inside a pane that paints its own surface, and a dark contact shadow at a thing's foot don't count. In a 3D scene, a set of unlit see-through meshes or sprites whose bodies sit on the surface of a lit thing for 30% or more of the time they're in view, at two or more of five times (read through three.js's devtools hook, so the page opens a second time). Dust drifting through the depth touches a surface only now and then, so it doesn't count. Make the light part of the thing: `S.innerLight` on its material, or the element's own background, gradient or mask |

## Control: the rules, with numbers

1. **One lead per moment.** Every beat has one primary move. Secondary moves travel at most half as far, and start 30 to 50% into the lead. Fully sequential motion looks robotic; everything at once looks cheap.
2. **Ease by role,** with the runtime's names: `enter` (expo out) for arrivals, `exit` (ease in) for departures, `inOut` for moves that start and end on screen, `soft` for a gentler arrival, and `back` rarely. One curve on everything is the most common giveaway.
3. **Exits run about 70% of the entrance time.** They accelerate away, and they leave in the direction the next thing comes from.
4. **Springs bounce only position and scale,** never opacity, colour or blur. Use `bounce` 0 for products, titles and logos, and up to 0.2 for app UI.
5. **Land exactly, then hold.** Opacity 1, blur 0, scale 1, a whole-pixel translate, then `transform: none` and `filter: none`. Write the end state out; don't leave an ease at 0.999.
6. **Readable text holds still.** No breathing, floating or pulsing on a title once it lands. If the frame needs life, give it a push-in of 3 to 8% across the shot, a drifting background, or light moving across a surface.
7. **Every frame comes from `t`.** No timers, no clock, no unseeded random, and no CSS transitions for timeline motion. That is what makes a live page and a render match frame for frame.
8. **Transitions are caused by something.** Use 3 to 5 kinds in a piece, each motivated by what's on screen. A wipe follows the object's direction. A match cut joins two matching shapes or two matching moves. Cut in the middle of a move at its fastest point, with the same direction and speed on both sides. Keep hard cuts to about a third of all transitions.
9. **Blur shows speed, not rest.** Use motion blur (`--motion-blur 8`) for fast moves, and keep anything at rest pin-sharp.
10. **Loops are seamless by construction.** Drive cyclic motion from `(t / duration) × 2π`, then check it with `flow --loop`.

## Creative, not generic

Left alone, a model makes the same piece every time. These are its defaults. Avoid them unless someone chose them:

* a dark background, a glowing headline, a soft gradient blob and pill buttons
* the same fade-and-rise on every element
* everything arriving at once, or everything in a fixed queue
* idle floating and breathing in place of real motion
* Inter, Space Grotesk, Geist, Instrument Serif or JetBrains Mono, with no brand asking for them
* type filling the frame because there are no other assets
* invented UI labels and placeholder copy in product shots

Do this instead:

* **Start from `brand.json` and a look** (looks.md). Write down the palette, faces and sizes before the first scene.
* **One signature move per piece.** This is the move someone would describe afterwards, such as "the title sharpens out of the glass" or "the shoe splits into its layers". Build it first and make everything else quieter.
* **Vary entrances by role.** Titles arrive one way, supporting text another, and objects through depth.
* **Use real assets.** The product, real screens with their real text, the user's photos. Real material beats generated decoration.
* **Give it depth** (depth.md). Foreground, subject and background move at different rates.

## Concepts first

When the brief is open, or the piece is longer than one move, never one-shot it:

1. Write three directions, one line each: the look, the signature move and the pacing.
2. Build each one as a quick page, `visuals/<piece>/concept-a/index.html` and so on. Three or four seconds of the key moment is enough.
3. Put them side by side and show the user:
   ```
   node <skill>/scripts/sandpaper.mjs concepts visuals/hero/concept-a/index.html visuals/hero/concept-b/index.html visuals/hero/concept-c/index.html
   ```
   This makes one sheet, `visuals/.review/hero-concepts.jpg`, with each concept as a row and the same moments in time left to right.
4. Build the one they pick, or a mix, in full. Then run `flow`, `check` and stills, then render.
