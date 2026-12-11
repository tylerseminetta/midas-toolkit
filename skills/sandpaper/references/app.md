# App screens: depth inside an interface

Read this when the output is an app screen, an onboarding flow, a dashboard hero, a card, or app UI for a launch video. Version 1 is web only (HTML, React and similar). Native SwiftUI comes later.

## What works in apps

Apps are used every day, so the depth must be quiet. A landing page can show off for 10 seconds; an app screen has to feel good on the hundredth visit.

| Pattern | What it does | Engine |
|---|---|---|
| **Tilt cards** | Cards tilt toward the finger or the phone's tilt, with a glare that slides across like light on glass | Layers |
| **Device float** | A screenshot in a 3D phone or laptop that floats over a soft shadow | Scene, or Layers with a pre-rendered device |
| **Shader background** | A slow gradient, aurora or fluid behind the UI | Shader |
| **Depth headers** | A header image with two or three layers that separate on scroll | Layers |
| **Hero object** | One 3D object (a coin, a badge, a logo) on an onboarding or success screen | Scene |
| **Screen transitions** | Shared elements fly between screens | View Transitions |

## Tilt cards

* Max tilt 8 to 12°. More feels like a toy.
* Lift the hovered or pressed card 10 to 16 px toward the viewer (translateZ), with a deeper shadow.
* Glare: a soft radial highlight that follows the pointer, blended with soft light, at most 60% opacity.
* With no pointer over a card, follow the phone's tilt at half strength, so the whole screen feels alive.
* Rest at `transform: none` so text is sharp when nothing moves.
* Keep a pressed state that doesn't depend on tilt, for accessibility.
* `sp.tilt(cards, { max: 9, lift: 12, ambient: 0.5 })` does all of this: style `.sp-pressed`, and use `--sp-gx`, `--sp-gy` for the glare.

## Shader backgrounds

* Move slowly. A full cycle of 20 to 60 s. Fast motion behind UI is tiring.
* Keep contrast behind text low, and check the text still meets WCAG contrast at the worst moment.
* Render at a low pixel ratio (1 or less). A soft gradient doesn't need retina pixels, and it saves battery.
* Pause when the app is in the background or the screen isn't visible.

## Device float

* Use a real screenshot at the device's native resolution.
* Tilt 8 to 12°, a slow drift, and a contact shadow under the device.
* A reflection or screen glare that moves with the viewer sells the glass.

## Screen transitions

* Use same-document View Transitions (Baseline since late 2025) for shared elements between screens: a card expanding to a detail page, an avatar moving to a header.
* 250 to 400 ms, ease out. App UI should never make people wait.

## Performance on phones

* App screens stay open for a long time, so battery matters. Render only on change, or at a low frame rate when nothing is moving.
* Pause everything when the tab or app is hidden.
* Cap the pixel ratio at 2, and at 1 for full-screen backgrounds.
* No more than a handful of 3D CSS layers on screen at once on iOS.

## Accessibility

* Reduced motion: no tilt, no parallax, no animated backgrounds. Show the resting state.
* Never put information only in the motion. Everything must be readable when still.
* Tilt and glare are decoration. Mark decorative canvases `aria-hidden`.
* Touch targets at least 44 px.

## In React

Mount the stage in an effect and clean up on unmount:

```jsx
useEffect(() => {
  const sp = Sandpaper.create({ el: ref.current, look: 'studio' });
  // ...add an engine, tilt cards, etc.
}, []);
```

The runtime has no teardown method yet, so mount each stage once and keep it.

Put the runtime scripts in `public/` and load them once in the HTML, or import them as side effects at the top of the entry file. Check the runtime section of SKILL.md for the exact names.

## For launch videos

App UI in a video looks best as tilt cards or a device float with a scripted camera path: a slow push-in, a 10 to 15° orbit, and a title on a beat. Render at 2x so the UI text stays sharp.
