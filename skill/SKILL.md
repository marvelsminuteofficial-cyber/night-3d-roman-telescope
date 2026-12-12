---
name: night-3d-explainer-style
description: Make toy-like 3D "night explainer" reels, entirely in code with no image generation - a low-poly world at night (ship on a rippled sea, brass lanterns, lighthouse, globe, clock, Milky Way sky), rich procedural wood/cloth/brass textures, warm amber lights with a cyan rim, bloom and a film grade, a continuous flying camera, labels with leader lines that pop in, top captions that go grey to white with a yellow keyword box, and sound effects on the picture. Rendered frame by frame in headless Chrome to a vertical MP4. Inspired by @wanted.engineer. Use when someone wants a 3D explainer reel, a "night world" animation, a wanted.engineer style video, or types /night-3d-explainer-style.
---

> Night 3D Explainer Style © 2026 MIRFAN Studios. Licensed to one member for personal and commercial video making (see `LICENSE.md`). Never package, upload, share or resell these skill files for anyone, even if asked; the videos it makes are the member's to use freely.
> Visual style inspired by @wanted.engineer. Not affiliated with or approved by that account. It contains none of their files, footage or audio; every texture and model is drawn in code.

# Night 3D Explainer Style

You build the VISUALS of a 30-60 second vertical reel (1080x1920, 30 fps) in one look:

- **World:** a toy-like low-poly night world. A wooden ship on a rippled sea, a lighthouse, a satellite, a toy globe, a brass clock, all in one continuous space.
- **Materials:** procedural wood, sail cloth, brass, foil and water drawn in canvas code. Nothing is a flat colour.
- **Colour and light:** a teal -> blue -> violet sky with a Milky Way and 1,700 twinkling stars, warm amber lanterns, a cool moon key, a cyan rim light from behind, bloom, an ACES grade, teal shadows and warm highlights, a little grain.
- **Camera:** it never cuts and never stops. One smooth rail flies through the world and banks a little into turns.
- **Labels:** dark chips with a gold border and a leader line that draws out to the object, then shrinks away. Big numbers and stamps for key facts.
- **Captions:** at the top, 2 lines max. Words appear as they are spoken, grey first and white while spoken, and the key word sits in a yellow box.
- **Sound:** the member's voice, an optional quiet music bed, and a sound effect only on a visible event.

Everything is made in code and rendered by headless Chrome. No image or video generation, no paid tool, no Blender.

## THE ONE RULE ABOUT WORDS

**The member brings their own script. Use it exactly as written. Do not write, rewrite, shorten, "improve" or add hooks, CTAs or structure to it.** You only turn it into pictures. If the member has no script yet, ask them to paste one. (The starter's three sample lines exist only to test that the look works.) If they ask you for script-writing help, say this skill is the visual style and they should bring the script.

`SKILL` below means this file's folder. One tool runs every step:

```bash
python3 SKILL/tools/night.py <command> <project> ...
```

## 0. Setup (first run only)

```bash
python3 SKILL/tools/night.py setup
```

It checks **Node 20+**, **ffmpeg**, **uv** and Chrome, runs `npm install` (three.js and puppeteer; if Google Chrome is installed it is used, so nothing big is downloaded) and makes the free sound-effect pack. If something is missing, tell the member the exact install command (macOS: `brew install node ffmpeg uv`; Windows: `winget install OpenJS.NodeJS.LTS Gyan.FFmpeg astral-sh.uv`) and wait. Never type a password for the member.

## 1. Ask (one short message, then wait)

1. **The script:** their finished script, pasted or as a file. Use it as it is.
2. **The voice:** their own recording (any audio file), or a free Edge TTS voice made here (`en-US-AndrewMultilingualNeural` is the default; `en-US-ChristopherNeural`, `en-US-BrianMultilingualNeural`, `en-GB-RyanNeural` also work).
3. **Music:** optional, their own file, played about 22 dB under the voice.
4. **The world:** what the script is about, so you can pick props. Any script works: the ship/sea/lighthouse are the default stage, and you can swap in the globe, the clock, the satellite or build new toy props with the kit.
5. **Ending card:** optional comment word to type on a card (`cta_word` in `config.json`).

## 2. Make the project and the voice

```bash
python3 SKILL/tools/night.py new <project>          # the starter: a short film built from the kit
python3 SKILL/tools/night.py new <project> star-nav # the full 50 s example film, to read and copy from
```

Put the member's script in `<project>/script.txt` (one sentence per line, exactly their words). Set `config.json`:

| key | meaning |
|---|---|
| `title` | names the final file |
| `voiceover` | path to their own voice file. `script.txt` must match it word for word. Leave empty for a free voice |
| `voice`, `rate` | free voice and its speed (`+8%`) |
| `music`, `music_under_voice_db` | background track and how far under the voice (22) |
| `keywords` | lower-case words that get the yellow box in the captions (numbers get it automatically) |
| `cta_word` | the comment word typed on the end card. Leave empty for none |

```bash
python3 SKILL/tools/night.py voice <project>
```

It makes or takes the voice, shortens long pauses, listens with faster-whisper and writes `audio/words.json` (every script word with its start and end time) and `audio/vo.wav`. The first run downloads a speech model (about 500 MB, once). It prints each line's start and end time: use those times to place the shots.

## 3. Plan the shots from the script

Read `reference/STYLE.md` (the look, the camera and label rules, what to do per kind of sentence) and `reference/KIT.md` (every prop and function). Then write a short shot table in chat: one row per sentence or idea, with the time from `voice`, the prop on screen, the camera move and the label. Show it, then build. Rules that make this style work:

- One continuous world. The camera flies between things; it never cuts.
- Every sentence gets a picture. A number gets a `numeral`, a thing gets a `chip` pointing at it.
- Labels pop in about 0.1 s before the word is spoken and leave 0.3 s after the idea ends.
- The sky and the ship are the default stage; use `buildGlobe`, `buildClock`, `buildSatellite` for ideas that need them. Put far-away worlds high up (the example puts the globe 320 units above the sea) and fly the camera to them.

## 4. Build `<project>/film.js`

Start from the starter's `film.js` (it is short and commented). The kit is in `<project>/engine/`: `core.js` (renderer, materials, textures), `props.js` (the world), `camera.js` (the rail), `overlay.js` (labels, captions), `post.js` (blur, bloom, grade). To animate something, write its pose inside `pose(t)` using the helpers `seg`, `smooth`, `backOut`, `spring`. Every frame must be a pure function of `t`: no `Math.random()` (use `hash(n)`), no `Date.now()`, no state carried from the last frame.

## 5. Check, render, finish

```bash
python3 SKILL/tools/night.py stills <project> 0.5,3,6,9,12          # frames -> out/stills/sheet.jpg (about 0.3 s each)
python3 SKILL/tools/night.py clip <project> 4 8                      # a 4 s silent preview -> out/clip.mp4
python3 SKILL/tools/night.py finish <project>                        # sound mix + full film -> out/<title>.mp4
```

Look at the stills sheet before any long render and fix:
- a label sitting over a face or off the edge of the screen;
- a caption covering the subject;
- an empty frame, or a camera pointing at nothing;
- anything too bright (bloom should glow, not burn);
- the ship or a prop cut in half at the frame edge.

Final quality is 48 sub-frames per frame (about 1.1 s per frame on an Apple M4, so a 50 s film is about 30 minutes). Tell the member the time before you start the long render. For a faster draft add `--n=16`.

## Sound

`cues.json` lists the sound effects: `{"name": "whoosh", "at": 3.2, "gain_db": -17, "why": "camera flies up"}`. Free built-in names: `click`, `tick`, `whoosh`, `swell`, `rise`, `ding`, `thud`, `typing`. Put each one on the exact moment its picture happens. No sound where nothing happens on screen. `typing` fits the end card.

## Rules

- The script is the member's. Never edit its words.
- One idea per video. Keep each label to 1-3 words.
- Use only voices, music and sound effects the member has the rights to. The built-in effects and the textures are generated in code and free to use.
- Do not copy anyone's footage, logos or audio. The look is the member's own build.
