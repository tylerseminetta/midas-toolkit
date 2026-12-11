# Motion: easing, timing, camera moves and music

Read this when you write a timeline for a video or the entrance animations on a page.

## The one rule

**Time comes from the frame number, never the clock.** Every frame must be reachable directly: `seek(2.5)` always draws the same picture. Seed every random number. This is what lets the same page play live and render to a video with no dropped or doubled frames.

## Easing

| Use | Curve | CSS |
|---|---|---|
| Entrances (default) | expo out | `cubic-bezier(.16, 1, .3, 1)` |
| Softer entrances | quart out | `cubic-bezier(.25, 1, .5, 1)` |
| Exits (make them a bit faster than entrances) | ease in | `cubic-bezier(.7, 0, .84, 0)` |
| Moving between two states | in-out | `cubic-bezier(.65, 0, .35, 1)` |
| Overshoot (rarely) | back out | `cubic-bezier(.34, 1.56, .64, 1)` |
| Spring (the default, for pages and video) | `ease.spring`, or `Sandpaper.cssSpring()` in CSS | a soft damped spring, bounce 0.1 to 0.2 (one gentle overshoot) for panels, cards and words; bounce 0 for logos, products and final titles; 700 to 1100 ms |

Premium motion is restrained. The house default is liquid motion (see `references/glass.md`): a soft spring with one small overshoot, arrivals that overlap, and layers that follow each other with their own lag. Big overshoot and repeated bounce read as playful: use them for app UI and stickers, not for products or titles. With CSS, use `Sandpaper.cssSpring(bounce)`, which samples the same spring into a `linear()` easing, in CSS or a Web Animations call. Animate only `transform` and `opacity`.

Never use linear for anything that starts or stops in view. Linear is for things that are already moving (a turntable, a drifting background).

## Durations

| What | Duration |
|---|---|
| App UI (buttons, panels) | 200 to 400 ms |
| Page entrance of a headline | 600 to 900 ms |
| Video title in | 600 to 1200 ms |
| Hold a title card | 2 to 4 s |
| Hold a lower third | 3 to 5 s, with 8 to 16 frames to animate in |
| Stagger between letters | 20 to 40 ms |
| Stagger between words | 30 to 60 ms |
| Stagger between cards or list items | 60 to 100 ms |

Text that stays up too long rarely bothers anyone. Text that leaves too fast gets missed.

## Title reveals

* **Keynote blur-in:** each letter goes from blur 16 px to 0, rises 14 px (about 0.3em), and fades in. The whole word starts with tracking +0.1em and settles to its normal tracking. Use 600 to 900 ms, expo out, and a 20 to 40 ms stagger.
* **Mask reveal:** each line slides up from behind its own clipping box. Good for editorial serif headlines.
* **Rise:** words fade in and rise about 0.6em. Plain and safe.
* **Glow title:** see finish.md.

## Camera moves

| Move | Numbers |
|---|---|
| Push-in | Scale 3 to 8% over the whole shot, ease in-out. It makes a still shot feel alive |
| Orbit / turntable | 15 to 30° over a shot for products, or a full 360° for a hero turntable at a steady speed |
| Dolly | Move the camera, don't zoom. Things at different depths should separate |
| Whip pan | 7 to 10 frames at 24 fps (8 frames at 24, about 20 at 60), with a strong directional blur in the middle |
| Punch zoom | 105 to 120% over 2 to 4 frames, on a beat, then ease back or cut |
| Handheld shake | Layer two or three noise octaves plus a little rotation. Subtle is wiggle(1, 25); moderate is wiggle(2, 30). Plain random looks fake |
| Rack focus | Move the focus distance over 0.5 to 1 s, from the foreground to the subject |

## Music and beats

Frames per beat = (60 / BPM) × fps. At 120 BPM and 24 fps a beat is 12 frames; at 30 fps it is 15.

Find where the first beat lands, put cuts and punch zooms on beats, then nudge by a frame or two by eye. Cut on the beat. Animate into the beat, so the motion lands on it.

## Motion blur

For video, render 8 sub-frames per frame across a 180° shutter (half the frame time, centred on the frame) and average them. It costs 8 times the render time and makes fast motion look filmed instead of computed. Keep titles at rest out of it.

## Rhythm of a short video

A 6 to 8 second piece usually goes:
1. **Open (0 to 1 s):** something already moving. Never start on a still black frame.
2. **Build (1 to 4 s):** the subject arrives with one strong move.
3. **Hit (4 to 6 s):** the title or logo lands, on a beat if there is music.
4. **Hold (last 1.5 to 2 s):** let it breathe, with only micro-motion, so it can be read.

## Live pages

* Entrances run once, when the element scrolls into view, not every time.
* One orchestrated moment beats many small ones. Fade-and-slide-up on every section, and a hover lift on every card, read as generated. Save motion for the one reveal that matters, and for answers to what the person does (opening, expanding, confirming).
* Scroll-linked motion follows scroll directly, eased a little (a damping of about 0.1 s) so it doesn't jitter.
* Respect reduced motion: show the end state, or one still, with no parallax and no auto-play.
