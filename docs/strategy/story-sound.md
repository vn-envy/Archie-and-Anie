# Story sound (30 September 2026)

The story player announces moments; `lib/studio/story-sound.ts` voices them with one licensed sprite,
`public/sfx/story.mp3`, live in the studio and rendered offline into MP4 exports.

| Cue | When | Clip |
|---|---|---|
| `arrive` | a step's leader starts drawing | UI Notification 1–3, rotating |
| `tick` | each word of the caption types | Keyboard button press/release, 6 cuts, ±6% pitch |
| `depart` | the packet leaves | Next Swipe, first 0.9 s |
| `land` | the packet arrives (check) | Ui Click Bubble 02 |
| `complete` | the story ends | Positive Success 1, first 2 s |
| `reveal` | a video's title card hands over to the diagram | Transition Reveal Open, first 3.6 s; its opening (2.0 s) lands on the hand-over |

- Studio: off by default, speaker toggle in the timeline, remembered as `aa-sound`. Never under reduced motion.
- MP4: sound on by default ("Sound" in the video dialog), rendered offline on the video clock through a gentle bus
  compressor, AAC where the browser can encode it. Opus only goes beside VP9/AV1 video (Firefox, Chromium without
  proprietary codecs): inside an H.264 MP4 it would break playback on iPhone, QuickTime and X, so a browser with
  H.264 but no AAC exports silent and the dialog says so. If the sprite cannot load, the synthesized set is used.
  GIF and the real-time WebM fallback stay silent.
- Unused from the library for now: Pop Win 1–2, Positive Success 2–3 (candidates for the
  first diagram arriving or an upgrade succeeding).

## Licence

The clips are Envato Elements downloads. The owner confirmed (30 September 2026) that the licence covers them in the
studio and in exported videos. The launch audit (LIC-1, LIC-2) reads the Elements licence differently: clause 12(c)
excludes tools where end users make their own end products, which is what an exported video is, and clauses 12(b)
and 12(e) exclude serving the cut clips as a file anyone can download. Until Envato confirms in writing, keep the
switch below in mind.

## Safety switch: `SOUND_SOURCE`

One Worker setting decides where story sound comes from, with no release:

| `SOUND_SOURCE` | `/sfx/story.mp3` | Studio and MP4 exports |
|---|---|---|
| unset or `licensed` (default) | served | the licensed sprite |
| `synth` | 404 | the synthesized set in `lib/studio/story-synth.ts` (restored from cdcfd8d) |

`/sfx/*` reaches the Worker before the static files (`assets.run_worker_first` in `vite.config.ts`) and passes through
`proxy.ts`, which answers 404 when the setting is `synth`. The studio and the exporter fall back to the synthesized set
whenever the sprite does not load, so withdrawing it never silences a video. To switch: add `"SOUND_SOURCE": "synth"`
to `vars` in `config/production.json` (and staging) and deploy, or, to switch at once, set the variable on the Worker in the
Cloudflare dashboard as well (the next deploy applies whatever `config/` says). Videos already exported keep the sound
they were made with.

## Rebuilding `public/sfx/story.mp3`

Mono, 48 kHz, 96 kb/s MP3; each clip has 60 ms of silence before it and 140 ms after, peak-normalized to the level
below, 3 ms fade-in and a fade-out to its end. Offsets in `SPRITE` must match.

| Clip | Source | Cut (s) | Fade from | Peak |
|---|---|---|---|---|
| tick1–3 | Keyboard_button_01–03 (press) | .068–.150, .043–.130, .058–.150 | −.04 | −20 dBFS |
| tick4–6 | Keyboard_button_01–03 (release) | .165–.232, .165–.205, .185–.232 | −.02 | −23 dBFS |
| arrive1–3 | UI_Notification_1–3 | 0–.48 | .22 | −17 dBFS |
| depart | Next Swipe | 0–.9 | .45 | −16 dBFS |
| land | Ui Click Bubble 02 | 0–.3 | .2 | −11 dBFS |
| complete | Positive Success 1 | 0–2.0 | 1.1 | −14 dBFS |
| reveal | Transition Reveal Open | 0–3.6 | 2.6 | −14 dBFS |
