# Glass object

A named thing made of real glass: thick, glossy, and bending whatever is behind it, like a lens. Use it whenever the subject is an object and its material ("a glass pretzel", "a glass logo", "a crystal heart"). Flat strokes with gradients don't read as glass. This does.

`index.html` is a 12 second seamless loop of a glass pretzel, with no words. The pretzel is one strand bent through a list of points. Its face leans round in a slow circle, so it never turns edge on, and a dark bar and a mustard disc sit behind it for the glass to bend.

## When to use it

- The brief names an object and a material: glass, crystal, ice, water. For metal or chrome objects, keep the scene and change the material.
- A loop, a background, a deck clip, or the subject of a hero. On a hero, put the headline where the bar is (`S.text`, as in `templates/scene.html`) so the glass bends the type.
- Not for glass panels, cards or UI. Those are the glass finish on flat layers (`references/glass.md`).

## Use it

Start a piece from it with `node <skill>/scripts/sandpaper.mjs new --recipe glass-object visuals/<name>`, which copies the page and puts the runtime and three.js beside it. Then change three things:

1. **The shape.** `S.tube(points, { radius })` makes a round strand through `[x, y, z]` points, with rounded ends. Bend it into the object: a pretzel, a knot, a handle, a letter. Where the strand crosses itself, lift one pass and lower the other by about the radius (the `z` values). Most named things read best as a thick strand round their outline (a heart, a star, a letter, a key), because glass needs round surfaces to bend light. For a solid, build it from round volumes: spheres, capsules, tori, `S.roundedBox`, or a `LatheGeometry` for anything turned (a bottle, a vase, a pawn). Avoid a flat extruded slab: its big flat face bends nothing, and its edges come out jagged.
2. **What's behind it.** Glass shows only what it bends. Keep two or three flat, bold shapes behind it (z from -2 to -4) in colours that contrast with the ground: one dark, one bright. A plain ground alone gives a pale ghost.
3. **The look.** Set the ground, the two backdrop colours and the glass tint (`accent`) from the subject's own world, and change the page background to match the ground.

Where `new --recipe` isn't available (an older copy of the skill), make the piece with `new scene` and replace the whole template page with this one (its headline and footer text go too). The runtime and three.js sit beside the page there, so the three paths become `sandpaper/sandpaper.js`, `sandpaper/scene.js` and `sandpaper/three.module.min.js`.

## Things to know

- **`thickness` is the strength of the bend.** Under 1 the backdrop passes almost straight through and the object looks painted. From 1.5 to 2 it bends like a lens. The demo uses 1.7.
- **Nothing opaque on the glass.** Glass bends everything solid on screen behind its outline, including things sitting on its own front, which then smear. Salt, labels and studs on a glass object look wrong. Leave them off, or make the whole object a solid material.
- **No words.** A loop of an object has none. If the brief has a headline, it goes behind the glass, never across it.
- **A lean, not a spin.** A flat shape like a pretzel is a thin line when it turns edge on. The demo leans its face round in a circle instead (`rotation.x` on a sine, `rotation.y` on a cosine). A ring, a ball or a knot can make a full turn.
- **It loops because everything completes whole cycles** in `DUR` seconds: the lean, the bob, the backdrop drift, and the idle viewer drift (`viewer.path`). Keep that true for anything you add.
- **Cost.** Glass draws the scene twice. Keep to one glass object, with small ones beside it at most, and let the runtime lower the pixel count as it does.

## Checked

- `check` passes every hard check on desktop and phone sizes (16.7 ms a frame at tier 3, 0.85 MB first load, deterministic seek, reduced motion holds a still).
- `flow --loop` at 1920×1080, 721 frames: no hard failures, and the seam is clean.
