# Organic in space

A living or organic subject as a real object, placed in real three-dimensional space and seen through one lens: a near one in focus, others far behind it and soft, small lights at every depth, and light inside the thing itself. Its material follows the subject: these cells are soft translucent tissue. Use it when the brief names something organic or scientific and wants it to feel real: neurons, cells, coral, roots, jellyfish, a molecule, a network of anything.

`index.html` is a 12 second seamless loop of nerve cells firing, with no words. Warm light runs in along the fibres of the near cell, the cell flares, and a pulse runs down its long fibre to the next cell, which fires a moment later.

## Why it reads as real

Flat layers with gradients, glows and parallax come out as a diagram. This piece gets its depth from things a flat page cannot fake:

- **Real overlap.** Fibres pass in front of and behind each other, and the order changes as the eye moves.
- **One lens.** `dof: { aperture }` keeps the focus plane (z = 0) sharp and blurs what is nearer and further. Small lights out of focus open into soft discs.
- **A body that light passes through.** The light inside each cell is solid and bright, and the translucent body round it softens and spreads it, which is the whole effect.
- **An eye that travels.** `camera: 'orbit'` with a `viewer.path` swings the eye round the near cell and leans in and out.
- **Air.** `S.haze()` fades far things toward the dark.

## Use it

Start a piece from it with `node <skill>/scripts/sandpaper.mjs new --recipe organic-in-space visuals/<name>`. Then change:

1. **The subject.** `cell()` builds one nerve cell from two shapes: `S.blob(radius, { pulls })`, a lumpy ball that swells toward each fibre, and `S.limb(points, { from, to, lumps })`, a strand that tapers. Most grown things are those two shapes: a root or coral is limbs on limbs, a jellyfish is a blob with limbs below, a molecule is blobs joined by even limbs.
   Where a limb leaves a body, the body reaches out along it: each fibre gives the blob one pull in its own direction, and `apart: 3` keeps neighbouring pulls as separate necks with a valley between. The fibre starts inside that neck and leaves it straight before it bends, so the join reads as grown, with no lip. A side branch leaves its parent at 45 to 55 degrees and starts at 0.6 of the parent's radius: steeper or fatter and it breaks through the parent as a sleeve.
2. **The cast.** One subject in focus near z = 0, off centre. One or two behind it (z from -2 to -4) that it relates to. Two or three far off (z from -6 to -10). One close to the lens (z about 2.5), half out of frame, to frame the picture. Far ones take `far: true`, which lowers their detail.
3. **The light.** A solid bright core and a cloud of tiny sparks sit inside each body, and the body softens them. The signal on a fibre is the fibre's own light: `S.innerLight(material)` lets a stretch of a limb glow and move along it (`light.at`, `light.width`, `light.color`). The body and the roots of its fibres share one light (`light.root`, `light.rootWidth`), pulse or no pulse, so they glow as one piece. The colour is the one accent (`accent2`).
4. **The look.** `bg` is the dark you see. `env` is the room the surface reflects, and it must be brighter than the dark: glass or tissue in a black room is black. The finish's halation is a warm halo round the brightest light: with a cool accent (green, cyan, blue), turn `post.halation` down to about 0.1, or the highlights get a pink fringe.
5. **Saving.** Inside Claude.ai the page shows a Save button (`Sandpaper.exporter`) for a picture or the loop as an MP4. On a website it shows nothing; for a video file there, render one with `--web --out` outside the page's folder.
6. **The posters.** After any change to the picture, make them again:
   `node <skill>/scripts/sandpaper.mjs poster visuals/<name>/index.html --size 1280x720` writes `poster.jpg`, and the same with `--size phone` writes `poster-tall.jpg`. Both are frame 0, so the live page starts from the picture the poster shows. They are what is on screen while the scene loads, and all a visitor without WebGL sees.

## Things to know

- **For a subject that is glass, `milk` makes it visible in the dark.** Clear glass over a dark ground is nearly black. `S.material('glass', { milk: 0.8 })` gives it a soft sheen and a faint glow of its own tint, so it reads as a pale body.
- **`thickness` matches the real size of the part.** A fat body takes about 0.5, a thin fibre about 0.2. Too high and the light inside smears across the whole shape.
- **The material follows the subject. It is not always glass.** The cells here are `tissue`: soft, translucent, a wet sheen and no mirror shine. The same pipeline draws `glass`, `metal`, `chrome`, `clay` and `matte`. What stays the same from piece to piece is the method: real depth, one lens, light that passes through things, and motion like liquid.
- **Light that belongs to a thing is part of the thing.** A glow laid over a fibre reads as a faded patch on top of it, and a solid bead inside a thin fibre is spread into a flat-ended sleeve. So a travelling signal is the fibre's own light (`S.innerLight`), shaded with the fibre and brightest where it faces you. Only lights that are separate things in space (the dust) are drawn as soft discs, kept behind the subject and out of what it refracts (`S.aboveGlass`).
- **Upright screens get the scene turned a quarter turn.** Everything sits in one group (`world`). When the stage is taller than it is wide, the group turns and the frame becomes `[3.6, 6.4]`, so the chain of cells rises up the screen and the lens blur keeps its strength. Without this a wide scene on a phone is a thin band with empty thirds above and below.
- **Set colours at setup, not at `t === 0`.** The first frame drawn may be any time: a reduced motion visitor starts at the still.
- **Glass does not show other glass behind it.** Through a glass object you see only solid things: the lights inside, the far glow. A far glass cell vanishes where a near one covers it. Keep overlaps between glass things small, or accept it.
- **It loops because everything completes whole cycles** in `DUR` seconds: each cell's firing period divides `DUR`, and the dust, the sway and the eye's path all use whole multiples of one turn.
- **Cost.** This is the heaviest kind of piece: glass draws the scene twice and the lens blur samples it many times. It is for a hero, a loop or a video, on a capable machine. The runtime lowers the pixel count on slower ones, and a phone gets the lens blur made once at half the size, which is smooth and far less work. Look at the phone's picture, not only its layout: `stills --size phone --tier 2` draws what a phone draws (stills are tier 3 otherwise), and `check` reports the phone's frame time.
- **No words.** If the brief has a headline, set it in the page over the scene, on the side the subject leaves empty.
