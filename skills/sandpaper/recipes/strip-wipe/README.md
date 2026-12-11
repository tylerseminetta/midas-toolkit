# Strip wipe

A change of scene made of strips. Two kinds:

- **turn**: the picture splits into vertical slats that turn like blinds, with the next scene printed on their backs.
- **bars**: solid bars of one colour rise one after another to cover the picture, hold for a beat, then keep going up to show the next scene.

Both come from 2025 award-winning sites, where every section is a full field of colour and the change itself is the transition. It reads as clean and deliberate, and it is very cheap to draw.

`index.html` is an 11.2 second 1920×1080 clip for a made-up lake cabin rental. Winter turns to summer on the slats, and yellow bars carry it to the end card, which holds still for the last 2.4 seconds. It is finished in the house glass style (`references/glass.md`), done the video way: the captions and the offer sit on tinted panes, each with a lit top edge, a rim, soft shadows and a pre-made highlight moved by transform. There is no backdrop blur. To render it to video, run `node scripts/sandpaper.mjs render recipes/strip-wipe/index.html` from `sandpaper/`.

## When to use it

- Between two full scenes in a video, or between pinned steps of a scroll story.
- Use **turn** when both scenes are pictures, because the turn shows them both at once. Use **bars** to go to a flat colour field or an end card. The bars can be the brand colour, so the change itself carries the brand.
- Use one wipe kind per piece, two at most. A wipe on every change becomes a pattern people wait through.

## Use it

```html
<script src="../../runtime/sandpaper.js"></script>
<script src="strip-wipe.js"></script>
<script type="module">
const sp = Sandpaper.create({ el: '#clip', size: [1920, 1080], duration: 11.2, loop: false });
Sandpaper.stripWipe(sp, { from: '.scene.a', to: '.scene.b', kind: 'turn', at: 2.6, pose });
Sandpaper.stripWipe(sp, { from: '.scene.b', to: '.scene.c', kind: 'bars', at: 6.0, color: '#ffcf3f' });
</script>
```

The scenes are siblings that each fill the same parent (`position: absolute; inset: 0`). Every option is listed at the top of `strip-wipe.js`. The ones you will reach for are `at`, `count`, `order` (`left`, `right`, `center`, `edges`, `random`) and `color`.

To copy it into a project, take `strip-wipe.js` and fix the two script paths to point at the runtime.

## Things to know

- **The wipe owns both scenes' opacity.** It hides the scene that isn't showing and marks it `inert`, so its links can't be tabbed to. Don't set those scenes' opacity yourself.
- **Chains and loops.** Pass one wipe's `to` as the next wipe's `from`, and create the wipes in time order. To loop, end with a wipe back to the first scene that lands before the loop does. Keep that scene's own motion a whole number of cycles per loop, so the last frame matches the first.
- **Keep the picture moving through a turn.** The slats hold copies of the scenes. Pass `pose: (root, t) => {}` to re-apply your scene's own motion inside those copies. Query inside `root`, not the whole document. Without it the copies freeze for the length of the turn.
- **Style scenes with plain class rules.** The copies live inside the wipe layer, so a rule that depends on where a scene sits (`#stage > .scene`) won't reach them. Ids are copied too, so in `pose` look things up inside `root`, not by id.
- **Layout and flow.** The strips sit in one `.sp-wipe` layer, placed just after the later scene. The layer carries `data-tilt`, which tells `flow` the copies are a turning picture, not titles landing.
- **Nothing in front may cut the words.** Only the subject may cover type. In the demo, the middle hills dip below each headline for the whole camera move and rise only past the words. The trees under the winter headline are kept short. Check this at every point of the move, not only at rest.
- **Glass in the copies.** A pane on a scene turns with its slat like everything else. Its highlight keeps sliding if it is one of the things your `pose` moves. In the demo it carries `data-plane`, so the camera move carries it.
- **Camera distance.** The default perspective is 1.6 stage widths. A shorter one lets a slat turned edge-on reach past the camera, and the picture jumps. If your scenes are wider than the stage, raise `perspective`.

## Web or video

It is the same code for both. Every frame is a pure function of time, so it plays live, renders to video frame for frame, and scrubs with scroll. For a scroll story, put the stage in a `.sp-pin` section and create it with `drive: 'scroll'`. The wipe then plays forward and backward with the scrollbar.

## Checked

- `index.html`: `check` passes every hard check, and `flow` reports no hard failures. Its "look" notes are expected: grain at 30 fps, and the slat copies "popping in" as the turn starts.
- A three-scene scroll story (`drive: 'scroll'`, a turn and a bars wipe) and a looping chain (one → two → three → one) both play correctly in stills. The loop's last frame matches its first.
- Over **flat colour** with nothing else moving, the slowest frames at each end of a turn change the picture by about one grey level. `flow` can flag that as a stutter, though no one could see it. Give the scenes some motion of their own (`pose`), and it goes away.
