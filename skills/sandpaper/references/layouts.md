# Layouts: page and frame patterns that sell depth

Read this when you plan a website section, a landing page or the composition of a video frame. These patterns come up again and again on award-winning and AI-built motion sites.

## Object sandwich

Giant type behind the subject, the subject in the middle, small UI in front. See depth.md. Use it for heroes and product reveals.

* Type: a font size of 20 to 40% of the viewport height, one or two words, quieter than the ink but plainly readable on its own: at least about 1.5:1 against the ground, because the subject covers part of it. It can sit partly off screen. To fit a word to a width, measure it at a large size (100 px) and scale, never at 1 px: element widths are whole pixels, so a 1 px measurement is off by up to half.
* Subject: centred or a third in, overlapping the type.
* Front: a button, a price, a caption, or a second small object breaking the frame.

## Scroll film (pinned stage with chapters)

A tall section (300 to 400vh) holds a sticky full-screen stage, and scroll drives the story while the copy changes. Unless its subject is a thing in glass (a Scene), the stage is layered 2.5D: its layers move apart, turn a few degrees and rearrange for each step. Scrub a frame sequence only for one moment that needs realistic materials or a turning product.

* **Copy waits for the layers.** While the stage rearranges between chapters, the moving layers must not pass over readable copy. Bring the next chapter's copy in only once the layers have cleared its side, or keep the copy on a pane in front of them.
* **Chapters:** 3 to 5. Number them (01, 02...) only when the story is a real sequence, like steps in making something. Each has a short imperative headline ("Fold the butter."), one or two lines of copy, and its own range of scroll.
* **Copy on alternating sides,** left then right, so it never sits on the subject. It fades and slides in a little as its chapter begins, and fades out as the next begins.
* **Dot nav** on the right edge shows the active chapter and lets people jump to it.
* **Thin loading bar** until the first frames are in.
* **Length:** at most about 4 screens of scroll per pinned section. Break longer stories into several sections with normal content between them.
* **Reduced motion:** one still and every chapter shown as a normal section.

## Seamless ground

The subject sits on a ground the same colour as the page, so the edge of the image disappears.

* Generate or render the subject on the page's exact hex background.
* Read the real background colour from the first frame's border, and use that exact colour for the page.
* Give the subject a soft contact shadow on that ground.
* Even a few points of difference in colour shows as a visible box. Check it at a high zoom.

## Radial dial

Items (cutouts, icons, product variants) sit on an arc or a circle and rotate as you scroll or swipe. The one at the front is larger and in focus, and its details show in a panel.

* 5 to 8 items on the circle; only 3 to 4 visible at once.
* Scale and blur by distance from the front slot (scale 1 at the front, 0.6 at the sides; blur 0 to 6 px).
* Snap to the nearest item when motion stops.

## Connector lines

Dotted or dashed SVG lines that draw themselves between points: a map with floating cutouts, a step timeline, an annotated product.

* Draw on as the section enters view, 0.8 to 1.4 s, ease in-out.
* Dotted lines should stay dotted while they draw (draw them through a mask).
* End each line on a small dot or label.

## Exploded or assembling product

The product comes apart into its layers (or comes together) as you scroll. This is often the main beat of a product page.

* 5 to 8 layers. Separate them along one axis, with a slight rotation.
* Label each layer with a connector line to real DOM text.
* With AI images, make the start frame (assembled) and the end frame (exploded) first, then a locked-camera clip between them. AI-invented insides of a real product can mislead, so don't use them for a real product's spec page.

## Card tunnel

Cards or images recede down a tunnel, and the camera travels through it as you scroll.

* 20 to 60 cards on a spiral or the walls of a tube.
* Fog toward the background colour hides the far end.
* Keep it under about 70 CSS 3D layers on iOS, or use WebGL.

## Numbered chapters and step timelines

* Big numerals (01, 02, 03) in the display face, low contrast, but only when the content really is a sequence (a process, a timeline). Numbering things that aren't steps is a tell of generated design.
* A thin vertical or horizontal line with a dot per step that fills in as you go.

## Device float

An app screenshot inside a 3D phone or laptop that floats and tilts with the viewer, over a soft shadow. Use it for app launches. The screen should be a real screenshot at the device's resolution, and the tilt should be small (8 to 12°).

## Type pairings that work

* **Editorial:** a big serif display with character (Fraunces, Newsreader, Cormorant Garamond, Playfair Display) with a quiet sans for body (Hanken Grotesk, Figtree, IBM Plex Sans).
* **Tech:** a tight grotesk display (Schibsted Grotesk, Archivo, Familjen Grotesk, Sora) with a mono accent (IBM Plex Mono).

Avoid the fonts generated designs fall back on by default (Inter, Space Grotesk, Instrument Serif, Geist, DM Sans, Manrope, Poppins) unless the brand or the chosen look asks for them. They aren't bad, just everywhere, and they make a piece look generated. `check` flags them (lint SP108).
* **Warm:** a soft serif or rounded sans with generous line height.

Headlines are short commands or claims, 2 to 5 words. Never more than two typefaces.

## Mobile first

* Stack the sandwich vertically on phones: type above, subject in the middle, UI below.
* Pinned sections still work, but use less scroll distance (about 250vh).
* Leave room for safe areas (notch and home bar), using `env(safe-area-inset-*)`.
* Text sizes use `clamp()` so they scale between phone and desktop.
