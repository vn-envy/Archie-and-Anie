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
  compressor, AAC where the browser can encode it, else Opus. If the sprite cannot load, the video exports silent.
  GIF and the real-time WebM fallback stay silent.
- Unused from the library for now: Pop Win 1–2, Positive Success 2–3 (candidates for the
  first diagram arriving or an upgrade succeeding).

## Licence

The clips are Envato Elements downloads. The owner confirmed (30 September 2026) that the licence covers them in the
studio and in exported videos.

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
