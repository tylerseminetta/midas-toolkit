# Sharpness: crisp on a retina screen, crisp in a compressed video

Read this when text, edges or gradients look soft, or before a final render.

## Live pages

**Text is DOM or SVG, never pixels in a canvas.** Put headlines and UI over the canvas as real text. It stays sharp at any zoom and pixel ratio, and screen readers can read it. Only put text inside the canvas when it has to be in a video, and then render at 2x.

**Scale down, never up.** A layer is rasterized at its layout size. If you scale it up with a transform, it blurs. Build text and images at their largest size and scale them down to the resting size.

**Rest on whole pixels.** While moving, transforms can be fractional. When motion stops, snap to whole-pixel translates or `transform: none`, and drop `will-change`. Otherwise text can rest half a pixel off and look soft.

**Thin lines on a tilted plane break into dashes.** A floor, grid or set of lanes drawn as a repeating gradient or 1 px borders on a CSS plane turned in 3D aliases as it recedes: the far lines go dotted, and they crawl when the plane moves with the viewer. Draw each line as its own element (a strip a few pixels tall), make far lines thicker rather than thinner so they stay at least about 1.5 screen pixels, and fade them into haze before they get that thin. Look at stills at both viewer extremes, where it shows first. In WebGL, use a texture with mipmaps and anisotropic filtering instead.

**Canvases match the screen.** Size the drawing buffer to the CSS size × pixel ratio (capped at 2). A canvas left at CSS size looks blurry on every phone.

**Anti-aliasing.** WebGL scenes use MSAA on the render target (4 samples on tier 2 and up). Thin lines and small text in WebGL also benefit from a high pixel ratio more than from any filter.

**Shapes in shaders stay sharp.** Signed distance shapes are resolution-independent. Smooth their edges by one pixel width (`fwidth`) instead of a fixed amount.

**Frame sequences come in sizes.** Make a 1920-wide set and a 960-wide set, and pick by displayed width × pixel ratio. A 1080p set on a large monitor looks soft; a 4K set quadruples the download. Pick the smallest set that covers the screen.

**Images.** Use `srcset` for photos, and ask image models for 2K output so you can crop and still be sharp.

## Video

Video compression is where sharpness usually dies. These settings keep it:

* **Render PNG frames,** not JPEG. JPEG frames add a second round of blur and colour shift.
* **Supersample.** Render at 2x the output size and scale down. Text and thin lines get much cleaner. It costs about 4x the time, which offline is fine.
* **Make two files:**
  * a **master**: yuv444 (or ProRes 4444) that keeps colour edges on text sharp, for editing and archiving.
  * a **publish file**: H.264, yuv420p, CRF 16 to 18, bt709 colour tags, `+faststart`. This plays everywhere, including Firefox and phones.
* **Colour text loses most in 4:2:0.** Red or blue text on a dark ground smears. If the title is coloured, make it bigger or bolder, or give it a light outline, or deliver the master.
* **Banding.** Smooth dark gradients and vignettes band in 8-bit. Add fine grain or dither before the final 8-bit step, or encode 10-bit (HEVC 10-bit or ProRes).
* **Motion blur hides judder,** but blur text only when it is moving fast. A title at rest should be pin-sharp.

## Checklist

- [ ] All readable text is DOM or SVG on live pages
- [ ] Canvas buffer = CSS size × pixel ratio, capped at 2
- [ ] Nothing scales up; transforms rest on whole pixels
- [ ] Videos rendered from PNG frames, 2x for anything with small text
- [ ] Publish file is H.264 yuv420p CRF 16 to 18 with bt709 and faststart
- [ ] Gradients have grain or dither, or the file is 10-bit
