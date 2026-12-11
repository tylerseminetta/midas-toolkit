# Glass in space

A living or organic subject made of real glass, placed in real three-dimensional space and seen through one lens: a near one in focus, others far behind it and soft, small lights at every depth, and light inside the glass. Use it when the brief names something organic or scientific and wants it to feel real: neurons, cells, coral, roots, jellyfish, a molecule, a network of anything.

`index.html` is a 12 second seamless loop of glass nerve cells firing, with no words. Warm light runs in along the fibres of the near cell, the cell flares, and a pulse runs down its long fibre to the next cell, which fires a moment later.

## Why it reads as real

Flat layers with gradients, glows and parallax come out as a diagram. This piece gets its depth from things a flat page cannot fake:

- **Real overlap.** Fibres pass in front of and behind each other, and the order changes as the eye moves.
- **One lens.** `dof: { aperture }` keeps the glass plane (z = 0) sharp and blurs what is nearer and further. Small lights out of focus open into soft discs.
- **Glass that bends light.** The light inside each cell is solid and bright. The glass round it bends and breaks it up, which is the whole effect.
- **An eye that travels.** `camera: 'orbit'` with a `viewer.path` swings the eye round the near cell and leans in and out.
- **Air.** `S.haze()` fades far things toward the dark.

## Use it

Start a piece from it with `node <skill>/scripts/sandpaper.mjs new --recipe glass-in-space visuals/<name>`. Then change:

1. **The subject.** `cell()` builds one nerve cell from two shapes: `S.blob(radius, { pulls })`, a lumpy ball that swells toward each fibre, and `S.limb(points, { from, to, lumps })`, a strand that tapers. Most grown things are those two shapes: a root or coral is limbs on limbs, a jellyfish is a blob with limbs below, a molecule is blobs joined by even limbs.
2. **The cast.** One subject in focus near z = 0, off centre. One or two behind it (z from -2 to -4) that it relates to. Two or three far off (z from -6 to -10). One close to the lens (z about 2.5), half out of frame, to frame the picture. Far ones take `far: true`, which lowers their detail.
3. **The light inside.** A solid bright core and a cloud of tiny sparks are plain bright meshes inside the glass body. The pulses on the fibres and the halo round each body are soft lights drawn over the glass (see below). Their colour is the one accent (`accent2`).
4. **The look.** `bg` is the dark you see. `env` is the room the glass reflects, and it must be brighter than the dark: glass in a black room is black.
5. **The posters.** After any change to the picture, make them again:
   `node <skill>/scripts/sandpaper.mjs poster visuals/<name>/index.html --size 1280x720` writes `poster.jpg`, and the same with `--size phone` writes `poster-tall.jpg`. Both are frame 0, so the live page starts from the picture the poster shows. They are what is on screen while the scene loads, and all a visitor without WebGL sees.

## Things to know

- **`milk` makes glass visible in the dark.** Clear glass over a dark ground is nearly black. `S.material('glass', { milk: 0.8 })` gives it a soft sheen and a faint glow of its own tint, so it reads as a pale body.
- **`thickness` matches the real size of the part.** A fat body takes about 0.5, a thin fibre about 0.2. Too high and the light inside smears across the whole shape.
- **A thin piece of glass is a lens, so keep travelling light out of it.** A solid bright bead inside a fibre is spread across the fibre's whole width and reads as a flat-ended sleeve, and a dim one as a dark ring. The pulses here are soft additive lights, kept out of what the glass sees through itself with `S.aboveGlass(mesh)` and drawn a little toward the eye. Light inside a fat body is fine: there the glass breaking it up is the point.
- **Upright screens get the scene turned a quarter turn.** Everything sits in one group (`world`). When the stage is taller than it is wide, the group turns and the frame becomes `[3.6, 6.4]`, so the chain of cells rises up the screen and the lens blur keeps its strength. Without this a wide scene on a phone is a thin band with empty thirds above and below.
- **Set colours at setup, not at `t === 0`.** The first frame drawn may be any time: a reduced motion visitor starts at the still.
- **Glass does not show other glass behind it.** Through a glass object you see only solid things: the lights inside, the far glow. A far glass cell vanishes where a near one covers it. Keep overlaps between glass things small, or accept it.
- **It loops because everything completes whole cycles** in `DUR` seconds: each cell's firing period divides `DUR`, and the dust, the sway and the eye's path all use whole multiples of one turn.
- **Cost.** This is the heaviest kind of piece: glass draws the scene twice and the lens blur samples it many times. It is for a hero, a loop or a video, on a capable machine. The runtime lowers the pixel count on slower ones, and a phone gets the same lens blur from fewer samples. Look at the phone's picture, not only its layout: `stills --size phone --tier 2` draws what a phone draws (stills are tier 3 otherwise), and `check` reports the phone's frame time.
- **No words.** If the brief has a headline, set it in the page over the scene, on the side the subject leaves empty.
