# Glass, gloss and liquid motion: the house finish

Read this for any layered (2.5D) piece, live or video: interfaces, type and diagrams. They're built with chosen fonts, finished in glass and gloss and moved with fluid, liquid motion. Two rules never bend: text stays sharp, and only `transform` and `opacity` are animated.

**This file is about the glass finish on flat layers, not about glass objects.** If the subject itself is made of glass ("a glass pretzel", "a glass logo", "a crystal ball"), don't draw it with strokes, gradients and a sheen: it comes out as a neon outline. Use the Scene engine's real glass, which bends what's behind it. Any subject that is a thing is a real object in a Scene, in the material that suits it (often not glass): start from `recipes/organic-in-space/` for anything grown or organic and `recipes/glass-object/` for one made object. Their READMEs carry what makes it read: a room brighter than the dark for it to reflect, thickness to match the part's real size, light that is part of the thing (never a glow laid over it), and no glass seen through other glass.

## Glass panels

A glass panel is a translucent plane in front of real content. It blurs and brightens what's behind it, catches a highlight on its top edge, and casts a soft shadow. Use it for the things that sit in front: a caption card, a price, a button bar, a control dock.

```css
.glass {
  position: relative; overflow: hidden; border-radius: 28px;
  background: color-mix(in oklab, var(--sp-bg) 55%, transparent);   /* tinted by the look */
  -webkit-backdrop-filter: blur(20px) saturate(160%);
  backdrop-filter: blur(20px) saturate(160%);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / .55),     /* the lit top edge */
    inset 0 -1px 0 rgb(0 0 0 / .06),          /* a faint lower edge */
    0 1px 2px rgb(0 0 0 / .06), 0 10px 28px rgb(0 0 0 / .08), 0 28px 70px rgb(0 0 0 / .10);
}
.glass::before {                                /* the specular sheen; it moves, the panel doesn't repaint */
  content: ""; position: absolute; inset: -50%; pointer-events: none;
  background: radial-gradient(closest-side, rgb(255 255 255 / .28), transparent 70%);
  transform: translate(calc(var(--sp-vx, 0) * 18%), calc(var(--sp-vy, 0) * 18%));
}
@supports not (backdrop-filter: blur(1px)) { .glass { background: color-mix(in oklab, var(--sp-bg) 88%, transparent); } }
@media (prefers-reduced-transparency: reduce) { .glass { background: var(--sp-bg); backdrop-filter: none; } }
[data-tier="0"] .glass, [data-tier="1"] .glass { background: var(--sp-bg); -webkit-backdrop-filter: none; backdrop-filter: none; }   /* the stage carries its tier */
```

* **Glass needs something behind it.** Over a flat ground it's just a grey box. Put colour, shapes or the subject behind every panel, bright and saturated enough that the frost shows at rest, not only when a hover lights it. If a panel reads as a dark box with an outline in the stills, the backdrop is too dim.
* **Few panels.** At most three in view at once, and none larger than about 40% of the screen. Backdrop blur is the most expensive thing on a 2.5D page, and Safari feels it first.
* **Blur from 12 to 24 px,** and never animate the blur amount. Move the panel or the things behind it, with transform only.
* **Text on glass** sits in the panel's own content, which stays sharp. Raise the tint until body text clears 4.5:1 against the busiest part of the backdrop (55 to 75% fill), and use the look's ink colour.
* **3D note:** an element with `backdrop-filter` is drawn flat. Give the panel its own `translateZ`, but don't expect its children to sit at different depths.
* **Low tiers** (`sp.tier` 1 or less, shown on the stage as `data-tier`) and reduced transparency get the solid fill. The governor can lower the tier while the page runs, and the CSS follows it.
* **Don't fade glass in.** While a panel's opacity (or any ancestor's) is under 1, Chrome draws what's behind it sharp, then snaps to frosted when the fade ends. Bring glass in with a move or a scale at full opacity, or fade in what's behind it instead.
* **Live pages only.** Backdrop blur never goes in a rendered video. In video, glass is a tinted pane with the bright top edge, the rim and a pre-made highlight slid by transform.
* **Fixed glass crosses every section.** A top bar or dock with backdrop blur sits over light and dark sections alike, and its text has to read over both. Check it over the darkest section, and switch its ink with the section or raise the tint.

## Gloss on solid shapes

Shapes (cards, sheets, discs, logos, buttons) stay flat vector shapes, but lit:

* **A face gradient,** 4 to 8% lighter at the top than the bottom, instead of one flat colour.
* **A specular highlight:** a soft white ellipse near the top edge, at 20 to 40% opacity, drawn as a radial gradient (not a blur filter). On a live page, it drifts a little with the viewer, by transform.
* **A rim:** a 1 px light inset edge on top, and the three stacked soft shadows underneath.
* **One sheen sweep:** a narrow diagonal band of white at 25 to 40% that slides across the shape once, clipped by the shape, by `translateX` only. Use it on arrival, on the hero object, or on the logo at the end of a video. Once per shape, not on a loop.
* **SVG shapes:** put the gradients in `<defs>`, and draw the highlight as its own path with opacity.

Gloss should read as light on a surface, not as plastic. If every shape shines, nothing does: give the strongest gloss to the one subject, and less to everything behind it.

## Liquid motion

Liquid motion means velocity never jumps. Things accelerate, glide and settle, and the layers of the stack move like one body of water rather than a rigid board.

* **Soft springs.** Use `Sandpaper.ease.spring` (or `Sandpaper.cssSpring()` in CSS) with a bounce from 0.1 to 0.2, so there's one small overshoot (bounce 0 for a logo or a product, which land without a wobble). Entrances take 700 to 1100 ms: longer than UI, because the settle is the liquid part.
* **Overlap.** Start each item when the one before it is 40 to 60% done (a stagger from 80 to 140 ms for 900 ms moves). Nothing waits for the previous thing to stop.
* **Follow-through.** Layers follow the pointer, scroll or camera with their own lag: near layers quickly (a time constant of about 0.12 s), far ones slowly (about 0.3 s). On a live page, use `Sandpaper.damp` in `sp.update`. In a video, delay each layer's move by 30 to 50 ms per step of depth, so it stays exact.
* **Squash on landing.** A shape that arrives can land with a slight squash (scaleX 1.03, scaleY 0.97) that relaxes over about 300 ms. Keep it subtle; it should read as weight, not a bounce.
* **Slow drift.** On live pages nothing is ever dead still: each layer drifts in a slow loop (8 to 14 s, 4 to 10 px, under 1.5°), out of phase with the others. In a video's held end card, drift drops to 2 px or less.
* **No morphing by filter or path.** A gooey filter or animated SVG paths repaint every frame. For a liquid blob, overlap a few round shapes and move them with transform.
* **Never linear** for anything that starts or stops in view, and never a dead stop. `flow` flags both.
* **Gone means hidden.** When an element fades fully out, also set `visibility: hidden`. Nothing then lingers at a sliver of opacity behind the next scene, or catches clicks.

## Check it

* In Safari, watch the frame time on the glass sections (`check` reports frame time, and the governor steps down past about 28 ms). If a glass section drops below 60 fps, cut the blur radius, the panel size or the number of panels, in that order.
* Take stills at the moments where things overlap and at every hold. Text must never be cut by a layer passing over it, and nothing from the scene before may still be visible. In a scroll story, look at the step changes too (a quarter, half and three quarters of the way through), not only the steps themselves.
* Reduced motion: no drift and no sheen sweep. Show the settled state.
