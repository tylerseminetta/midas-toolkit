# Looks: one choice that sets colour, light, type and finish

Read this when you pick or build a look, or when the user has a brand.

A look is a bundle: palette, fonts, the light around the scene (environment), tone mapping, bloom, finishing and fog. Picking one look keeps a whole piece consistent, instead of tuning thirty settings by hand. Pick the look first, then build the scene.

## The looks

| Look | Feels like | Good for | Background |
|---|---|---|---|
| **studio** | A product shot on a soft grey sweep. Clean, premium, neutral | Tech products, SaaS heroes, app launches | Dark neutral grey |
| **noir** | Night, rim light, deep shadows, warm halation and a light leak | Cinematic reveals, fashion, music | Near black |
| **aurora** | Coloured light panels, glow, soft bloom | AI products, creative tools, events | Deep blue-violet |
| **clay** | Soft matte shapes, dome light, no harsh shine | Friendly apps, kids, wellness, explainers | Warm light |
| **chrome** | Hard reflective strips, high contrast, metal | Hardware, automotive, bold launches | Dark |
| **editorial** | Warm paper, window light, big serif type, photoreal cutouts | Food, craft, hospitality, the AI scroll-story style | `#f3ede3` warm paper |
| **brand** | Built from the user's brand file | Anything for a real company | The brand's own |

How to choose:
* Food, craft, lifestyle: **editorial**, or better, a brand look built from the subject's own colours. Warm cream with a big serif is one of the most common generated looks (see `taste.md`), so pick editorial on purpose, give it the subject's own accent, and avoid terracotta by default.
* A tech product or app: **studio**, or **aurora** if it should feel more alive
* A dramatic reveal or a launch video: **noir** or **chrome**
* Friendly and approachable: **clay**
* A real company with brand colours: **brand**, starting from the closest look above

## Brand looks

If the project has `visuals/brand.json`, use it. If it doesn't and the user has a brand, offer to write one:

```json
{
  "name": "Acme",
  "base": "studio",
  "palette": { "bg": "#0b0c10", "ink": "#f5f5f7", "accent": "#ff5a1f", "accent2": "#3b82f6" },
  "fonts": { "display": "Schibsted Grotesk", "body": "Hanken Grotesk" }
}
```

* `base` is the look to start from. Anything not listed comes from it.
* Pass the file's contents wherever a look name goes (`look: brand`, or `sp.setLook(brand)`). Load the fonts it names, or call `Sandpaper.setFonts({ display, text })` before `create()`.

## Tone mapping, in one paragraph

This only matters for 3D (the Scene and Shader engines). 2.5D layers are plain CSS, so their colours are exactly the hex you set. 3D scenes compute light beyond what a screen can show, and tone mapping squeezes it down. Sandpaper uses ACES, which gives punchy, filmic contrast but pushes saturated colours toward white in the highlights. It solves the input colour that comes out as an exact hex after tone mapping (`S.exact(hex)`), which is how a scene's background matches the page with no visible box. For a brand colour that must stay exact, put it on a flat layer, the background or an unlit surface, not on a shiny lit object.

## Rules that keep a look premium

* **One accent colour,** used sparingly: the glow, the button, the one thing to notice. Two accents at most. Don't use it to pick out one word in a headline.
* **Choose the background from the subject.** A colour from the subject's world beats a safe default. Tinted near-black and warm cream are fine when chosen, but used by habit they're tells of generated design. On OLED, a ground just above pure black keeps the contrast of shadows readable.
* **Light pages need lighter finishing:** less grain, less or no vignette, no halation.
* **Glass needs something behind it to bend.** On a dark background, give it a rim light or a lit backdrop, or it disappears.
* **Chrome needs bright things to reflect.** Without bright strips in its environment, chrome reads as black.
* **Fonts:** a look gives safe system fallbacks only. Choose the real typefaces for each brief (`references/taste.md`), load them from Google Fonts or local woff2 files, and set them as the look's display and text fonts.

## Changing a look

Start from the closest look and change only what you need: usually the accent colour and the fonts. Changing the environment or tone map changes the whole mood, so do that only on purpose.
