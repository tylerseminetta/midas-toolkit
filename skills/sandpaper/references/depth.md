# Depth: making a flat screen feel like a window

Read this when you plan a scene. Every Sandpaper scene starts with a depth stack: a short list of the depth cues it will use.

## The idea

Treat the screen as a pane of glass with a world behind it, and sometimes a little in front of it. The brain believes in depth when several cues agree. One cue alone, like parallax on its own, reads as a gimmick. Four or more that agree read as a place.

**Every scene uses at least four cues from the list below.** Write them down before you write code, for example:
`depth stack: window parallax · object sandwich · contact shadow · moving highlight · haze`.

## The cues

| Cue | What it is | Cheapest way to get it |
|---|---|---|
| Parallax | Near things move more than far things when the eye moves | Layers at different depths driven by the viewer (pointer, tilt, scroll) |
| Perspective and lens | Lines converge, near things are bigger, a long lens flattens and a wide lens stretches | A real 3D camera; a field of view of 25 to 35° looks like product photography |
| Occlusion and layering | Things in front hide things behind | The object sandwich (below) |
| Moving highlights | Shiny surfaces catch light that slides as you move | An environment map, plus a light or glare that follows the viewer |
| Contact shadows and ambient occlusion | Dark soft shadow where things touch the ground | A blurred depth pass under the object, or a pre-made soft ellipse |
| Depth of field and bokeh | Out-of-focus things blur, and bright points become discs | A depth-of-field pass, or blurred background layers built ahead of time |
| Atmospheric haze | Far things lose contrast and take on the air's colour | Fog toward the background colour; lower contrast on far layers |
| Scale and texture gradients | Repeated things shrink and get finer with distance | Grids, particles or cards that recede |
| Reflection and refraction | Glass bends what is behind it; floors reflect | A transmission material with something behind it to bend; a reflective ground |
| Breaking the frame | Something crosses the edge of its box toward you | An object that overlaps a card's border, or the edge of the stage |
| Micro-motion | Nothing is perfectly still: a slow drift, breathing, dust | A slow noise-driven drift on the camera or the subject, 0.5 to 2% |

## The object sandwich

This is the most common pattern in the reference sites, and it costs almost nothing:

1. **Back:** giant type, a font size of 20 to 40% of the viewport height, in a quiet colour near the background that still reads at a glance (about 1.5:1 against it or more).
2. **Middle:** the subject, a product cutout, a 3D object or a photo layer.
3. **Front:** small UI such as a button, a caption, a price, or a second, smaller object.

Each plane moves by a different amount with the viewer. The type stays real DOM text, so it stays sharp and readable by screen readers. The subject partly covers the type. That covering is what makes the brain see three planes.

Only the subject covers the type, and the word stays readable at every viewer position. Covering the middle of a word with a clearly separate object reads as depth. Scenery that slices along the bottom of a headline, like a hill across the baseline or a ground plane that eats the descenders, reads as a layout bug. Keep the headline clear of every other layer, or move it so the subject is the only thing in front of it. Check this at both extremes of the parallax, since layers slide relative to each other.

## The viewer is a variable

The eye position comes from one place, so the same scene works live and in a video:

* **Live, desktop:** the pointer. Ease toward it so the motion feels heavy, not twitchy.
* **Live, phone:** tilt (device orientation). iOS needs a tap to grant it, so show a small "Tilt to explore" chip. Touch drag is the fallback. The chip sits at the bottom centre; if a panel is docked there, move it with `viewer: { tiltAt: 'top' }` (or `top-left`, `top-right`, `bottom-left`, `bottom-right`).
* **Scroll:** scroll progress can move the eye too, for example a slow dolly through a pinned section.
* **Video:** a scripted camera path written into the timeline.
* **No input yet:** drift slowly along the scripted path, so the page never looks dead.

Keep the range small. A window that moves the eye a few centimetres feels real. One that swings 45° feels like a toy.

## The window camera (off-axis projection)

The strongest cue per byte of code. A normal camera rotates around the scene. A window camera keeps the screen rectangle fixed and moves the eye, which skews the view frustum (`Matrix4.makePerspective(left, right, top, bottom, near, far)` built from the screen corners relative to the eye).

The result: things behind the glass slide one way and things in front slide the other way, the way they do through a real window. Use it for heroes, product shots and app backgrounds. Use an orbit camera instead when the subject should turn to show its sides, like a turntable.

Rules:
* Put the subject a little behind the glass, about 0 to 1 units back, and let one small thing poke out in front.
* Keep the eye offset small: about 15% of the stage width at the edge of the pointer's range.
* The DOM layers should follow the same rule. In front of the glass moves against the eye, behind moves with it, and on the glass stays put.

## Depth from one photo

A photo plus a greyscale depth map gives real parallax for one extra texture. The shader shifts each pixel by (depth - focus) × eye offset. A few parallax-occlusion steps hide the tearing at edges. Keep the offset small (1 to 3% of the width), because large offsets show stretched edges. Get the depth map from an image model ("greyscale depth map of this image, white is near"), or let the user supply one.

## Cheapest cues first

When the budget is tight (a phone, a slow device, Claude.ai with no assets), take cues in this order:

1. Object sandwich with DOM type (free)
2. Layer parallax from the viewer (CSS transforms, about 1 KB)
3. A soft contact shadow (an image or a radial gradient)
4. One moving highlight or glare
5. The window camera on a WebGL scene
6. Depth-map parallax on a photo
7. Depth of field, haze and reflections (cost real GPU time; drop them first on phones)

## Common mistakes

* Every layer moves the same amount, so it looks like a sliding picture, not depth.
* The motion is too large, so it feels seasick. Smaller is more believable.
* No contact shadow, so objects float with no ground.
* The subject is perfectly still, so it looks like a screenshot.
* Text baked into an image. It blurs, can't be read by screen readers, and breaks the sandwich.
