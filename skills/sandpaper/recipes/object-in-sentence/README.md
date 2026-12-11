# Object in the sentence

A small object stands in for a word in a headline, such as a wheel for "bike" or a bean for "coffee". The sentence keeps a gap open, and the object travels in behind the letters and lands in it. It comes from 2025 award-winning sites, where a pill, a clip, an icon or a stack of faces replaces a word in the headline. It is cheap to build and very distinctive.

`index.html` is a live website hero for a made-up bike repair shop: "Bring your [wheel] in Monday. Ride it home Friday." The wheel rolls in from the right edge behind "in Monday" and brakes into the gap. A chainring far behind the type turns with it, so the whole picture moves for one reason. It is finished in the house gloss (`references/glass.md`). The wheel carries a sheen on the tyre and a glint on the rim. That light stays fixed while the spokes turn under it, and slides a touch with the pointer. The button has a lit face, a top edge and three soft shadows. To render it to video, run `node scripts/sandpaper.mjs render recipes/object-in-sentence/index.html --size 1920x1080` from `sandpaper/`.

## When to use it

- One headline per page, at most. It is the page's one memorable moment, so use nothing else flashy beside it.
- The object must be the thing the word means, recognisable at the size of a letter. A plain shape with one or two colours reads best.
- Readers must be able to understand the sentence without the picture. The hidden word sits in the gap (below), and the visible words still have to make sense around it.

## Use it

```html
<h1>Bring your <span class="slot" data-word="bike"></span> in Monday.</h1>
<div class="wheel"><div class="spin">…svg…</div><svg class="gloss">…</svg><i class="shadow"></i></div>

<script src="../../runtime/sandpaper.js"></script>
<script src="../../runtime/type.js"></script>
<script src="in-sentence.js"></script>
<script type="module">
const sp = Sandpaper.create({ el: '#hero', duration: 4.5, loop: false, still: 4.5 });
const wheel = Sandpaper.inSentence(sp, { slot: '.slot', object: '.wheel', enter: 'roll', at: 0.35 });
Sandpaper.type.reveal(sp, 'h1', { kind: 'mask', at: 0.1 });      // after inSentence
</script>
```

- **Size the slot and the object in `em`**, so they scale with the type at every screen size. In the demo the slot is `.98em × .72em` and the wheel is `.9em`.
- **Three entrances.** `roll` comes in along the line from the right edge, turns exactly as far as it travels, and brakes. `drop` falls in from above already moving, lands and hops once. `pop` grows in place on a spring.
- **Optional parts inside the object.** `.spin` turns with the roll. `.shadow` stays on the line. Put the gloss outside `.spin` (the demo's `.gloss`), so the light stays put while the object turns. Put `.sharp` (spokes, tread) and `.smear` (the same detail blurred into a soft disc) inside `.spin`. At speed the sharp detail fades into the smear, so a fast wheel reads as motion blur, not spokes strobing backwards.
- `wheel.angle(t)` returns the object's turn in degrees, for anything that should turn with it. The demo's chainring turns at a twelfth of it.
- Every option is listed at the top of `in-sentence.js`.

## Things to know

- **Call `inSentence` before `type.reveal`.** It puts the hidden word into the gap first. The type kit then reads the whole sentence, "Bring your bike in Monday", for screen readers.
- **The object joins the headline's own stacking**: behind the letters by default, or in front with `layer: 'front'`. The headline gets `isolation: isolate`, so "behind" never drops under the page background.
- **Positions come from layout, not from the screen.** Reveals and parallax on the headline don't throw the landing off. It measures again on resize. Call `measure()` if you change the layout yourself.
- **At rest it sits on whole pixels.** The demo turns off the viewer's idle drift (`viewer: { drift: 0 }`) because its headline is moved by hand. A `data-sharp` plane on `data-depth` ignores the drift on its own; a headline moved by hand can follow `sp.steady` instead.
- **Between plays it holds still.** It plays once on the `elapsed` clock even when the stage loops. To make it a loop instead, use `clock: 't'` and give the loop a way back to the start, or it will cut.

## Web or video

- On a website it plays once when the page opens. Reduced motion shows the landed frame (`still`).
- In a scroll story (`drive: 'scroll'`) the scroll position drives the object, so it rolls as you scroll.
- For a video, give the stage a fixed `size: [1920, 1080]` and render it.

## Checked

- `index.html`: `check` passes every hard check on desktop and phone. `flow` reports no hard failures at 1440×900. Its one look note is the wheel "appearing" as it comes in from past the edge.
- The `drop` entrance in a fixed 1920×1080 video: `flow` reports no hard failures.
- Frame 0 shows only the top bar and the chainring. No letter tops show in the mask windows, now that the type kit hides each word 1.5 em down.
- A `mask` reveal with nothing else moving used to fail `flow` with a stutter, because the browser snapped the slowing text to whole pixels. `type.js` now keeps the reveal at 75 px a second or more until it lands, in whole device pixels. A 1920×1080 clip of only a mask reveal now passes `flow` with no hard failures.
