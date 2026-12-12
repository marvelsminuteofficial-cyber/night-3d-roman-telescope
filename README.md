# Roman Telescope — Night 3D Explainer

Clean-room Three.js night-explainer short (1080x1920, 30 fps, 52 s), built from
scratch and rendered frame-by-frame in headless Chrome on GitHub Actions.
Topic: NASA's Nancy Grace Roman Space Telescope first images (7 Dec 2026) —
300 million stars in one mosaic, 10-billion-pixel image, 100x Hubble's field.

- `src/film.js` — the whole world: ship, sea, lighthouse, globe, telescope,
  galactic core, nebula, planets; continuous camera rail; top captions with
  yellow keyword boxes; gold label chips with leader lines; bloom grade.
- `script.txt` — 126-word script, strong hook first line.
- `public/audio/roman.mp3` — voiceover + coded SFX + coded pad, -14.8 LUFS.
- `tools/render.mjs` — stills contact sheet or full frame render + encode.
- `tools/assert.mjs` — QA gate: caption timing, label bounds, determinism.

Render: Actions → "render night 3d" → mode stills (contact sheet) or final (MP4).
