# Finish: what makes it look expensive

Read this before the last pass on any visual. Finishing is a set of layers on top of the image: grain, glow, light leaks, vignette and transitions.

## The common thread

The finishes that look expensive all share four traits:
1. **Driven by brightness.** Glow comes from bright parts, grain sits in the shadows, halation hugs hard highlights.
2. **Animated.** Grain gets a new seed every frame. Leaks drift. A static overlay looks like a sticker.
3. **Subtle.** If you notice it on first look, turn it down by half.
4. **Blended, not pasted.** Use screen or add for light, multiply for darkening, and overlay or soft light for grain.

Cheap finishing is a fixed noise PNG at 30%, a heavy black vignette, and lens flares on everything.

## Grain

* Mostly brightness grain with very little colour grain.
* Stronger in shadows and midtones, lighter in highlights.
* About 1 to 2 px at 1080p. Coarser for a 16mm feel, finer for 35mm.
* A new seed every frame. On live pages, about 24 new seeds a second is enough.
* **Amount:** 4 to 8% on video, 3 to 5% on live pages. Light pages need less than dark ones.
* It also hides banding in gradients, which helps sharpness.

## Bloom and halation

* **Bloom:** blur the bright parts at several sizes and add them back. A white core with a coloured falloff. Threshold it so only real highlights glow; a soft knee (smooth threshold) avoids a hard edge.
* **Halation:** a red-orange halo on hard edges of bright highlights, mostly against dark backgrounds. It's what film does. Build it like bloom but tint it warm and keep it tighter. Use it on dark, cinematic looks, not on light pages.
* Too much bloom makes everything look foggy and low-contrast. Keep strength under about 0.6 unless the look is neon.

## Vignette

* An elliptical falloff that darkens the corners 15 to 30%, blended with multiply.
* Add dither or grain, or it bands.
* On light pages use a very light vignette, or none at all. A grey vignette on white looks dirty.

## Light leaks

* Seeded noise mapped to a warm gradient (yellow-orange to red), blended with screen.
* The leak reveals over the first half of its life and retracts over the second.
* Good as a transition: a 20-frame leak over a cut between two clips.
* Keep them rare. One or two in a 30 s video, not on every cut.

## Anamorphic streaks

* Threshold the brightest pixels, blur them very long horizontally, tint them blue-cyan and add them.
* Only on point lights and hard specular hits. Use them for tech, night and sci-fi looks.

## Chromatic aberration

* A tiny red and blue split toward the edges of the frame, under 1 px at the centre and 2 to 3 px at the corners.
* More only as a glitch accent for a few frames.

## Glow titles

* Stack glows of growing radius: in CSS, text-shadows at about 2, 8, 24 and 64 px in the accent colour, the inner ones brighter.
* The core of the text stays nearly white, and the colour lives in the glow.
* Glow titles need a dark background.

## Transitions

| Transition | How | When |
|---|---|---|
| Light wipe | An expanding shape with a glowing edge, plus bloom on the seam | Reveals, product launches |
| Glitch | RGB split, block offsets and scanline jumps from seeded noise, over 6 to 12 frames | Tech, music, fast edits |
| Film roll | A vertical slide with frame lines, gate weave and flicker | Retro, editorial |
| Zoom-through | Push into a bright or dark part of shot A, come out of shot B | Energy, scene changes |
| Whip pan | See motion.md | Fast cuts between related shots |
| Fade through black or white | 8 to 12 frames each way | Calm, endings |

Use one or two transition styles per piece, not a sampler of all of them.

## Order of the layers

1. The scene, in linear light
2. Bloom and halation (added in linear light)
3. Tone map to the display (Sandpaper uses ACES; use `S.exact(hex)` for colours that must match the page)
4. Light leak (screen)
5. Vignette (multiply)
6. Chromatic aberration
7. Grain and dither, last, so they sit on top of everything

## On DOM pages

The same finishes exist as overlays: a grain canvas with `mix-blend-mode: overlay`, a radial-gradient vignette, and a blurred leak canvas with `screen`. Put them above the content, with `pointer-events: none` and `aria-hidden`.

## How much is too much

Show the frame to someone for one second. If the first thing they mention is the grain, the glow or the leak, it's too much. They should mention the subject.
