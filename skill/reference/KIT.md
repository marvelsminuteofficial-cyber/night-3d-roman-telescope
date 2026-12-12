# Kit reference

All modules are in `<project>/engine/` and imported by `film.js`. `W = 1080`, `H = 1920`, 30 fps (change in `lib.js`, `index.html` and the viewport in `render.mjs` for another size).

## lib.js
`clamp, lerp, seg(t, a, b)` (0 before a, 1 after b), `smooth`, `easeOut`, `easeInOut`, `backOut(k, s)` (overshoot), `spring(t, a, freq, decay)` (wobble after a hit at time a), `halton`, `hash(n)` (seeded random: use it instead of `Math.random`).

## core.js
`THREE, V(x,y,z), D2R, frac, scene, renderer, mat(color, rough, metal), glow(r,g,b)` (unlit emissive; values above 1 bloom), `add(geo, material, x, y, z, parent)`, `boxG, rbox` (rounded box), `pts(n, size, atten, blending, alpha)` (point cloud: set positions and colours per frame), `halo(r,g,b,size,parent,pos,glint)` (additive glow sprite), `brass(rough)`, `envTex`, `NOISE` (GLSL), textures (`deckTex hullTex cabinTex darkWoodTex staveTex ropeTex sailTex flagTex rippleTex brushTex foilTex panelTex`), `cv(w,h,draw)` / `texOf(canvas, opts)` to make your own, `rnd()` / `grain()` helpers, colours `YEL ORG RED CYAN`.

## props.js (each builder returns its handles and `update(t)`)
- `buildOcean(sea)` -> `{ ocean, update }` and exports `waveH(x, z, t)`.
- `buildShip(sea)` -> `{ ship, sail, flag, lanternA, lanternB, update }`. Heading -z. Rides the waves, sail billows, foam, spray, smoke, lantern flicker.
- `buildSatellite(sea, pos, target)` -> `{ sat, beam, update(t, { jam, on, satOn }) }`. `jam` turns the beam red and flickers.
- `buildLighthouse(sea, pos)` -> `{ home, top(), update }`. Sweeping beam.
- `buildClouds(parent)` -> `{ update }`. Low-poly clouds that drift round.
- `buildSky()` -> `{ sky, polaris, update(t, { spin, space, trail, starOp }), follow(camera) }`. Tilt `sky.sky.quaternion` to set where the pole star sits. `space` 0..1 crossfades the sea sky to deep space; `trail` 0..1 draws star trails.
- `buildGlobe(G, R)` -> `{ globeRoot, globe, ll(lat, lon, r), pin(lat, lon), placeOn(obj, lat, lon), gAxis, gClouds }`. Put it far from the sea (`G = V(0, 320, 0)`) and fly there.
- `buildClock(pos, label)` -> `{ clock, drawClock(hour, minute, redMinuteHand, secondsAngle) }`.

## overlay.js
`loadFonts()`, `makeOverlay(camera)` -> `{ chip, numeral, stamp, makeCaptions, cta, clear, ovTex, toScreen }`:
- `chip(worldPoint, 'TEXT', { sub, dx, dy, color: YEL|RED, a0, a1, big }, t)`
- `numeral(worldPoint, '45 deg', 'SUBLINE', a0, a1, t, dx, dy)`
- `stamp('TEXT', x, y, a0, a1, t)`
- `makeCaptions(words, { fix, keywords, y, size }) -> draw(t)`; `cta(t, 'WORD', atSeconds)`
Call `clear()` first, draw, then `ovTex.needsUpdate = true`.

## camera.js
`makeRig(camera, [[seconds, eye, look], ...], total, { fov, bankAmount })` -> `{ shoot(t, k, n, follow[]) }`.

## post.js
`makePost(ovTex, { bloomStrength, bloomRadius, bloomThreshold })(camera, { pose, shoot, lights, overlay })` -> `renderAt(t, n)`. Set `window.renderAt` and `window.total`.

## Adding your own prop
Build it from `add(geometry, material, x, y, z, parent)` with the textures above, put it in `pose(t)` with `seg`/`backOut`/`spring` timing, and give it a world anchor for a `chip`. `templates/star-nav/film.js` shows 900 lines of real examples: a satellite with a jammed signal beam, a globe with pins, wedges and a drifting sun, a clock with a drawn face, dashed lines and an angle arc.
