# The Night 3D Explainer look, in numbers

(The look is inspired by @wanted.engineer; everything here is original code.) Tune values from this file, not from guesses.

## Colour and light
- **Sky (linear):** horizon `[0.011, 0.045, 0.07]` (teal-navy, also the fog colour, `FogExp2 0.0085`), mid `[0.005, 0.018, 0.062]`, zenith `[0.012, 0.004, 0.04]` (violet). A faint warm glow near the horizon, soft violet cloud patches from noise, and a Milky Way band (`buildSky`).
- **Sea:** per-vertex colour: troughs deep navy `[0.003, 0.016, 0.045]`, crests teal `[0.008, 0.052, 0.09]`, broad violet patches, foam on the tips. A tiled ripple normal map (scale 0.18) scrolls slowly. Glints: brief cyan-white sparkles on the wave tops.
- **Rig:** moon key `(0.62, 0.74, 1.0) x 2.6` (only light that casts shadows), warm fill `(1.0, 0.6, 0.28) x 1.7`, cyan rim from behind the subject `(0.3, 0.92, 1.0) x 1.0`, hemisphere sky `(0.42, 0.42, 0.95) x 0.55`. Lanterns are point lights `0xff9a3c`, intensity about 1-1.6, decay 2, that flicker with three sines.
- **Lessons:** the first colour pass was far too hot (dome, ocean and bloom all glowing). Keep bloom `0.3 / 0.45 / 1.0` (strength / radius / threshold) and the sky dark. Bloom should glow around lanterns, Polaris and the lighthouse only.
- **Grade (post.js):** 1.28x saturation, ACES tone map, 0.22 S-curve contrast, teal in the shadows `(-0.008, 0.01, 0.024)`, warm in the highlights `(0.018, 0.006, -0.012)`, vignette, a touch of chromatic fringe, grain 0.022.

## Textures (all drawn in canvas, see `core.js`)
deck planks, hull planks with a rub rail, cabin boards, dark wood, barrel staves, rope, sail cloth with stitching and a compass rose, flag, brushed-brass roughness map, gold foil, solar-panel cells. Rule: every material gets a map or a bump map and a roughness; metals get the environment map `envTex` (a night sky with one warm and one cyan light panel). Never a flat colour on something the camera gets close to.

## Camera
- One lens (52 degrees) and one rail through keyed `[time, eye, lookAt]` points (`makeRig`). Eased between keys but never stopping (the ease is blended 55 % with a straight line).
- It banks up to 0.08 rad into fast turns, never shakes.
- Open close and low on the hero object, push up toward the sky on the first idea, fly to far worlds with one whoosh sound. A shot lasts 2-6 s.
- The sub-frame loop (48 samples) gives motion blur, soft shadows and anti-aliasing. Previews use 4-8, stills 16.

## Labels, numbers, captions
- **chip:** dark rounded card (`rgba(30,32,58)` -> `rgba(11,12,24)`), gold gradient border and a left bar, label text in a yellow-to-orange gradient, optional small cyan sub-line. The leader line draws from the object in 0.16 s with a pulsing ring on the anchor, the card pops with a small overshoot, and everything shrinks out 0.25 s after `a1`. Red (`RED`) is for problems, errors or "wrong".
- **numeral:** 168 px yellow-orange gradient number with a dark outline and a glow, small cyan sub-line, pops with an overshoot and a settle spring. Use it for one number per idea; count up with `Math.round(N * easeInOut(seg(t, a, b)))`.
- **stamp:** a short conclusion in a gold-bordered bar, scales down from 1.6.
- **captions:** Manrope Bold 64 px, centred at y = 300 (top of the frame, clear of the Reels UI at the bottom), 2 lines max, at most 5 words per group. The word being spoken is white, earlier words in the group grey (`rgba(205,205,212,0.6)`), the keyword in a yellow box with dark text.
- Keep labels away from the caption band (y < 470) and the bottom 320 px (clamped in `chip`).

## Sound
Voice leads; a bed (optional) 22 dB under it, ducked while the voice talks; effects 15-17 dB under the voice, each on a visible event. Loudness is levelled to -14 LUFS with a -1.5 dB peak limit.

## Per kind of sentence (picture, not words)
| the sentence is about... | picture |
|---|---|
| a thing | camera glides to it, `chip` on it, small prop animation (pin drops, lantern flickers) |
| a number | `numeral` pops near the object, counts up |
| a place far away | whoosh, camera flies up/over to the globe or a distant tower |
| a measurement or angle | dashed lines draw in (`dash`), an arc fills, `numeral` with the value |
| a problem | the glow turns red (`RED` chip), a flicker, a click sound |
| the answer | everything warms (gold chips), the camera settles, `stamp` |
| the last line | the camera pulls back to the hero object; optional `cta` card |
