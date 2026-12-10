# Assets: images, cutouts, depth maps and frame sets

Read this when the user wants photoreal pictures, has their own photos or logo, or wants a scroll film. Sandpaper works with no assets at all (everything procedural), but photoreal media is what makes the AI motion sites look real.

## What Claude can and can't do

Claude can't generate images or video itself. It can:
* write **prompts** for the user to run in an image or video model,
* use **files the user provides** (photos, logos, screenshots, clips),
* **render frames itself** from a 3D scene with the renderer, then scrub them like any frame sequence. This is the no-AI path to a scroll film.

Say which one you're doing. When you write prompts, write the full set at once so the assets match.

## Prompt pack for image and video models

Works with Nano Banana 3, GPT Image, Veo, Kling and similar. Give each prompt a file name so the user can save the results where the page expects them.

**For every still:**
* State the page's exact background hex: "on a seamless `#f3ede3` backdrop, the same colour everywhere, no gradient, no horizon line".
* "No text, no letters, no logos, no watermark." Models write gibberish; set type in HTML instead.
* Name the light: "soft studio light from the upper left, gentle contact shadow under the object".
* Name the camera: "product photography, 85mm lens, eye level, centred, the subject fills 60% of the frame".
* Ask for 2K and the page's aspect ratio.
* For cutouts, ask for a transparent background (Nano Banana 3 and GPT Image can).

**For a consistent set** (several products, chapter images):
* Make the first image, then pass it as a reference for the rest: "same lighting, same backdrop, same camera height and lens as the reference".
* Keep one sentence identical across all prompts (the backdrop, light and lens sentence).

**For a scroll film or a clip between two states:**
1. Make the **start frame**.
2. Make the **end frame** using the start frame as a reference, at the same size and aspect ratio.
3. Animate between them in Veo or Kling with: "locked camera, no camera movement, motion along one straight axis, no rotation, no duplication, no morphing, hold still for half a second at the start and the end".
4. Turn off the tool's automatic prompt enhancement. Leave out speed words like "fast" or "slow".
5. Veo has no seed setting, so a good take can't be regenerated. Save every good one.

**For depth-map parallax:** "a greyscale depth map of this exact image, white is nearest, black is farthest, smooth, no text".

**For layered heroes:** ask the model to split the image into a background plate, the subject cutout and a foreground element, each on its own transparent layer. Then put the headline between the layers.

## The user's own files

* **Logo (SVG):** can become an extruded 3D object with bevels in the Scene engine. Clean SVGs (paths, no embedded images, no strokes standing in for fills) extrude best. Ask for the SVG, not a PNG.
* **Photos:** become cutouts (see below), depth-map parallax, or textured planes.
* **App screenshots:** go on a device screen or tilt cards. Use the real device resolution.
* **Video clips:** become a scrub pack (frames, a manifest and a scrubbable MP4).

## Cutouts

On a Mac, the renderer can lift the subject out of a photo with the system's own Vision framework (no install, nothing uploaded). Elsewhere, ask the image model for a transparent background, or use any background remover the user trusts.

Check the edge at 200% zoom. Hair and glass are the hard cases. A soft 1 px feather and a contact shadow hide most edge problems.

## Frame sets for scroll films

The renderer turns any video, or a Sandpaper scene, into a frame set:
* 120 to 180 frames is typical. More frames doesn't make scrolling smoother; it just makes the page heavier.
* Two sizes: 1920 wide and 960 wide (for phones). WebP at quality about 80; AVIF if the tools support it.
* A poster image (the first frame) and a manifest that lists count, fps, sizes and the background colour.
* A scrubbable MP4 too (a keyframe every 8 frames, `+faststart`). It's one small file and can be better on some phones.
* The scrub step reports the background colour of the frame border, so the page can match it exactly.

Typical weight: 120 WebP frames at 1920 wide is 4 to 7 MB; at 960 wide, 1.5 to 2.5 MB. The phone set's first 10 frames plus the poster must fit the 2.5 MB first-load budget.

## Licences and honesty

* Fonts from Google Fonts are free to use. Don't embed fonts the user hasn't licensed.
* Don't use another brand's product photos, logos or trademarks as if they were the user's.
* AI teardowns invent the insides of products. Don't present them as real specs.
* Keep every asset in the project folder. Frame folders listed in `.gitignore` vanish when the site deploys, so check they're committed or uploaded.
