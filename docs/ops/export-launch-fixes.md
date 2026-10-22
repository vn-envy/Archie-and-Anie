# Export fixes for the 5 November launch (22 October 2026)

For P1's integrator. Branch `fix/export-launch`, cut from develop `87372f1` (develop = main = production), not pushed.
These are the three video export fixes the owner approved for launch (Q32, 21 October; split plan S18 and Appendix D).
The lens, the caption clamp and the badge address are not in this branch (S19).

| Commit | What | Files |
|---|---|---|
| `1fefbf5` | The soundtrack is normalised to -15 LUFS with a true-peak limiter | new `lib/studio/loudness.ts`, `scripts/check-loudness.ts`, `scripts/fixtures/video/wide-chain.archie.json`; `video-export.ts` (one import, the soundtrack line); `check-video.ts` (the fixture opens) |
| `125fc8a` | The end card dips in instead of cross-fading over the last frame | `video-layout.ts` (`cardAlpha`, new `frameAlpha`); `video-export.ts` (`draw()`'s blend); `check-video.ts` |
| `65156de` | The video dialog notes that wide diagrams read best in 16:9 or 1:1 | `components/studio/video-dialog.tsx`; `check-studio.ts` |
| `eae7ddd` | check-loudness names the mode on every limiter row | `check-loudness.ts` |
| `2c26729` | Review fixes: a correction-pass vector, the silent-track fallback, the dialog's cost | `loudness.ts`, `check-loudness.ts`, `video-export.ts` (the soundtrack line), `video-dialog.tsx`, `check-studio.ts` |
| the last commit | This note | `docs/ops/export-launch-fixes.md` |

This note is the only file outside split plan 8.2's list. Its commit holds nothing else, so P1 can drop it without
losing code or test rows.

## What changed and why

**Loudness.** Before this branch, exports went out at about -25 LUFS (-24.6 to -25.0, measured below), about 10 LU
under what social platforms play at. The cause is that `soundtrack()` renders sparse cues and nothing normalises them.
`lib/studio/loudness.ts` follows App D.2:
- a BS.1770-4 meter, with K-weighting derived at the buffer's own rate, 400 ms blocks with 75% overlap, and gates at
  -70 LUFS and -10 LU;
- a 4x polyphase true-peak meter;
- gain to -15 LUFS, then a 5 ms look-ahead limiter at -2 dBTP (50 ms release, its detector on the 4x signal);
- a re-measure, with one correction pass when the level moved more than 0.3 LU.

It runs on the rendered `AudioBuffer` between `soundtrack()` and `encodeAudio()`, on the export path only. Sound in the
studio and on share pages (`story-sound.ts`) is unchanged. Two guards sit on that path:
- If normalising throws (memory running out on a very long soundtrack, say), or its result does not fit the buffer, the
  soundtrack goes out as rendered. Without this, the exporter's existing `.catch(()=>null)` would drop the whole track
  and ship a silent MP4.
- A browser with no `AudioEncoder` skips normalising, because its MP4 is silent anyway (as on develop).

**End card.** The end card used to cross-fade over the whole frame for 0.45 s, so the logo and link sat on top of the
diagram and its last caption. Now the end segment opens with a dip. The frame (chrome and diagram) fades into the
card's own ground colour `#15111f` over 0.45 s, and then the card fades in over the next 0.45 s. The card is opaque by
0.9 s, where it used to be opaque by 0.45 s. Segment lengths are unchanged: title 2.5 s, the story, hold 1.5 s, end
3 s. The title card still dissolves into the story, as before, because S18 names only the end card. GIFs get the same
dip.

**Dialog note.** The 9:16 and 4:5 presets fit the diagram to the frame's width, so a wide diagram becomes a thin strip.
When one of those presets is chosen and the diagram is more than twice as wide as it is tall, the dialog shows "Wide
diagrams read best in 16:9 or 1:1." The width is measured on the studio's own framing, renderSvg's viewBox, which is
what the export draws.
- Examples that get the note: prometheus (2.59:1), v3-01 (2.64) and dify-ux-flow (2.30).
- Examples that do not: tauri (1.16), dify-ai (1.96) and deno (0.59).
- The measurement runs only for 4:5 and 9:16, after the dialog has painted, once per open project. With saved
  positions, renderSvg routes every connection again, so measuring it while the dialog renders cost about 0.2 s on
  Prometheus and 2 s at the share caps.
- For the owner: the simplest two-component diagram (A to B, auto layout 2.15:1) also gets the note at 4:5 and 9:16.
  That follows the rule (wider than 2:1), though such a small diagram is not an unreadable strip.

## Measured

Every export below was made by the studio's own `exportVideo`, as the dialog calls it (badge and sound on), in
headless Chromium 1194 with `/sfx` answering 404 (production's `SOUND_SOURCE=synth`). This Chromium has no H.264 or
AAC encoder, so these files are **VP9 + Opus**. Each was read with `ffmpeg -af ebur128=peak=true` (ffmpeg 6.1.1). The
target is -15 ±1 LUFS integrated and a true peak of at most -1.0 dBTP.

| Export | Length | Before (develop 87372f1) | After (this branch) |
|---|---|---|---|
| wide-chain fixture, 9:16 | 69.9 s | -24.6 LUFS, -6.2 dBTP, LRA 14.7 | **-15.5 LUFS, -1.3 dBTP**, LRA 11.2 |
| prometheus (share-render golden), 16:9 | 37.8 s | -25.0 LUFS, -6.2 dBTP, LRA 15.5 | **-15.5 LUFS, -1.6 dBTP**, LRA 12.4 |
| vaccine lesson IR (20 Oct), 4:5 | 59.2 s | -24.7 LUFS, -6.2 dBTP, LRA 13.8 | **-15.5 LUFS, -1.6 dBTP**, LRA 10.0 |

Every run gave the same readings: two branch runs and a develop run in the review round, the first build's runs, and
both reviewers' own harnesses.

- **Before encoding**, the soundtracks read -15.51, -15.54 and -15.48 LUFS at -2.00 dBTP. The gain was +10.76, +11.69
  and +11.32 dB, and both passes ran each time. The soundtrack Chromium encodes is bit-identical to Node's
  `normalize()` run on the same rendered soundtrack. Opus added 0.4 to 0.7 dB of peak.
- **Peak-to-loudness.** These soundtracks peak 18.4 to 18.6 dB over their loudness, not 15.1 dB as on the 16 October
  export the plan used. That is why the limiter works much harder than the plan expected (next section).
- **Fallback.** On these files the fallback (gain only, up to -2 dBTP) reaches only -20.6, -20.7 and -20.4 LUFS before
  encoding, not the -17 the plan estimated from the 16 October file. It limits nothing and leaves the LRA as it was.
- **The real dialog.** The switch matrix's browser pass exports a 5-component Mermaid diagram through the studio UI
  (16:9, 27.1 s). The 16 October export from that step, which is the file the plan cites, read -21.3 LUFS and -6.2
  dBTP. On this branch it reads **-15.1 LUFS and -1.8 dBTP**, in this round's switch-matrix run as in the first.

### How hard the limiter works

| | wide-chain 9:16 | prometheus 16:9 | vaccine 4:5 |
|---|---|---|---|
| Deepest gain reduction, after the first pass | 5.6 dB | 5.6 dB | 5.4 dB |
| Deepest gain reduction, as shipped (after correction) | **6.8 dB** | **7.4 dB** | **7.0 dB** |
| Time under more than 1 / 3 / 6 dB of reduction | 1.47 / 0.31 / 0.06 s | 1.15 / 0.21 / 0.06 s | 1.73 / 0.40 / 0.09 s |
| Share of the output's energy under more than 1 dB | 37% | 50% | 44% |
| Limiting events a minute | 27 | 24 | 27 |
| LRA, before and after | 14.7 to 11.2 LU | 15.5 to 12.4 LU | 13.8 to 10.0 LU |

Events are stretches with more than 0.1 dB of reduction, with gaps under 20 ms merged. They are typically 0.16 to 0.18
s long, with a median depth of 1.7 to 2.6 dB. A 25-export sweep in review (all 19 examples at 16:9 and more) reached
7.6 dB at most, on tauri.

- **The correction pass goes mostly into limiting.** The first pass alone reaches -15.97, -16.32 and -16.23 LUFS. The
  correction adds 1.2 to 1.7 dB of gain, which raises the level only 0.5 to 0.8 LU; the rest goes into deeper limiting
  of the same peaks. A further pass to reach exactly -15.0 would add about 1.2 dB more limiting for 0.5 LU. That is not
  worth it, so the level stays at -15.5, inside the window.
- **Where the deepest reduction falls.** The two deepest events are both cues the viewer notices:
  - **the reveal riser's crest**, 2.47-2.90 s, under the title card's hand-over: 6.4, 7.4 and 7.0 dB at most;
  - **the 'complete' arpeggio**, as the hold starts: wide-chain at 65.40-65.84 s (6.8 dB) and vaccine at 54.70-55.16 s
    (6.6 dB). Prometheus has none there. At the shipped gain, its three notes reach +2.3, +5.3 and +6.7 dB over the
    ceiling (vaccine: +3.4, +6.6 and +6.5), and all three leave at -2.0 dBFS. **The arpeggio's rising accent is
    flattened.** It is the last sound before the end card.

  After those, the step cues (every 5.35 s) take 2.6 to 3.5 dB.
- **What the limiter does not do.** Review measured no waveform distortion: THD stays below -66 dB at 60 Hz under 7 dB
  of reduction. There are no clicks either: the gain changes by at most 1.3 dB/ms.
- **The end card** is silent in all three exports, so the dip changes no sound.
- **The correction pass's wording.** It is one pass, as D.2 says, but it scales the shortfall by the limiting depth (at
  most doubling it) instead of adding the raw shortfall. With the raw shortfall these exports would land at -15.6 to
  -15.7, and check-loudness's 18.5 dB vector at -15.34. In review, the 25 real exports landed between -15.02 and -15.63
  LUFS before encoding. Synthetic extremes stray further: a click-dominated vector at 21 dB PLR reaches -13.8, and an
  accent-dominated one only -15.95. No real cue set has come near either.

### Time

- **Inside the real export** (timed around `normalizeSoundtrack`, two runs each), normalising takes:
  - 1.10-1.20 s on the 69.9 s soundtrack;
  - 0.90-1.02 s on 59.2 s;
  - 0.72-0.81 s on 37.8 s.
- **On its own**, on the wide-chain soundtrack tiled to length, it takes 1.0-1.2 s for 70 s, 2.4-2.7 s for 180 s and
  4.0-4.4 s for 300 s, so the time grows linearly with length.
- It runs once, synchronously on the main thread, at about 98% progress, in exports that take 2 to 3 minutes here
  (headless Chromium, a shared 4-core machine). For that time the page does not respond, and neither does Cancel. A
  phone will take longer. If long exports come to matter, move it to a worker.

### End card, frame probe

The probe ran on the hold and end frames of the wide-chain 9:16 and vaccine 4:5 exports. Each frame was fitted as a mix
of the last hold frame, the opaque card and `#15111f`.
- **Before**, end frames +2 to +11 (0.33 s) showed the frame and the card both above 5% opacity. At +7 they were about
  half and half (frame 0.45, card 0.52).
- **After**, no hold or end frame shows both:
  - the frame reads 0.45 at +7 and is gone by +13 (0.003);
  - the card starts at +15 (0.03), reads 0.57 at +21 and is opaque by +27.
- Frame counts and durations are identical to develop's (2097, 1134 and 1776 frames). Repeating the same export can
  change a few isolated story frames, which is renderer noise and not a timing change.

### Dialog, in Chromium

The real `VideoDialog` was mounted for 32 projects, and every shape was clicked for MP4 and GIF, and with the share kit
opening at 9:16. The projects were:
- the 19 examples, the wide-chain fixture and vaccine;
- a two-component chain, a tall shape and a very wide one;
- shapes at exactly 2:1, one pixel either side of it, and 0.4% either side of it;
- Prometheus as saved, with saved positions, and at the share caps.

Results:
- The note decisions match the review's run of the first build on every project that run covered.
- Opening the dialog takes 4-5 ms, as on develop. In the first build (`65156de`), which measured while rendering, it
  took about 0.2 s with saved positions and 2 s at the share caps.
- After 4:5 or 9:16 is chosen, the click returns in 1-2 ms and the dialog paints. The note follows 20-270 ms later on
  ordinary diagrams, and about 2.5 s later at the share caps (30 components, 60 connections, saved positions). The page
  is busy for that time.

### Wide-chain fixture shape

The stored 20 October volcano lesson (13 components) draws at 1.76:1 through develop's Paste path (`importSource`), so
it does not get the dialog note. The split plan's 2.38:1 chain (section 5) is not what this code draws from the stored
IR. **The follow-lens probe (S19 a) needs a fixture wider than 2:1**, or must measure this one's own shape.

## Checks run on this branch

Run through the credential-stripping wrapper, on `2c26729`:

| Check | Result |
|---|---|
| `node --import tsx scripts/check-loudness.ts` | PASS, 89 checks (see below) |
| `node --import tsx scripts/check-video.ts` | PASS, 1264 (develop: 1198) |
| `node --import tsx scripts/check-studio.ts` | PASS, including the video note row and its deferral |
| `node --import tsx scripts/check-story.mjs` | PASS, 10 |
| `node --import tsx scripts/check-share-render.ts` | PASS, 9 |
| `npm run -s check:engine`, `check:web`, `check-security.mjs`, `check-payments.mjs` | PASS |
| `npm run -s build` | PASS |
| `npm run -s check:switches`, after the build, with `PW_ROOT` pointing at a playwright-core | PASS: 243 values pass, 0 fail, 3 not applicable, WebKit and Firefox waived; the browser pass is 18/18 in Chromium, including "synth: an MP4 export carries the synthesized track" |
| `npx tsc --noEmit` | clean |
| eslint on every changed source file | only the three findings `check-studio.ts` already has on develop (lines 3, 9, 14) |

**check-loudness** covers:
- every D.2 vector: EBU 3341 cases 1-4, silence, 12 kHz at 45°, 15 dB-PLR bursts to -15 ±0.5 LUFS with no 4x sample
  over -2 dBTP, and buffers of 2 s or less in both modes;
- the limiter's look-ahead and release;
- a soundtrack-like vector at today's 18.5 dB PLR (the reveal's swell, step cues, the 'complete' arpeggio), on which:
  - the first pass falls 1.2 LU short and the correction pass runs;
  - the result is -15.08 LUFS with no 4x sample over -2 dBTP;
  - the limiter alone holds the ceiling, with a final trim under 0.01 dB;
- fs/4 at 22.5° (only the 4x phases find its crest) and a 400 ms burst that reads -22.43 LUFS only with 75% block
  overlap (ffmpeg reads -22.4);
- the fallback, which keeps the soundtrack as rendered when normalising fails;
- that only the exporter imports the module.

These checks were tested by mutation. Removing the correction pass, putting the limiter's detector on sample peaks,
using a 2x or a sample-peak meter, dropping block overlap, the final trim, the relative gate, the look-ahead or the
release, using 48 kHz-only K-weighting, or weakening the fallback each fails a row: 14 of 14. D.2's literal
raw-shortfall correction passes (-15.34 on the vector), as it should, because it is not a defect.

**check-video** includes "the frame and the end card are never both above 5% opacity" at 8-60 fps over four story
lengths. Run against develop's `cardAlpha` and blend, that assertion fails (30 fps, end +0.067 s: frame 0.94, card
0.06). On this branch it passes.

**Bundle**, both trees built here:
- the Worker upload (`node scripts/deploy.mjs production --dry-run --no-build`) goes from 30,295.49 to 30,296.04 KiB
  (gzip 1,755.34 to 1,755.55 KiB). The growth is the dialog's server render; `loudness.ts` is not in it;
- the lazy `video-export` chunk goes from 13,989 to 17,998 bytes (gzip 6,017 to 7,790);
- the studio chunk grows by 705 bytes (gzip +254), and `video-layout` by 75 bytes (gzip +20);
- the K-weighting constant appears only in the lazy `video-export` chunk.

## How to verify in a Chrome with H.264 and AAC

1. Use desktop Chrome on macOS or Windows, which have WebCodecs H.264 and AAC encoders. Open the studio on a build of
   this branch.
2. Open `scripts/fixtures/video/wide-chain.archie.json` (Open project). Then choose Download → Video · MP4 or GIF →
   MP4, 9:16, Sound on → Create MP4. The status line should say "H.264 with AAC sound".
3. Read it:
   ```
   ffprobe -v error -show_entries stream=codec_name -of csv=p=0 <file>.mp4     # h264, aac
   ffmpeg -hide_banner -nostats -i <file>.mp4 -af ebur128=peak=true -f null - 2>&1 | tail -12
   ```
   Pass: `I:` between -16.0 and -14.0 LUFS, and `Peak:` at most -1.0 dBFS (true peak). Repeat with a 16:9 export of
   the prometheus example.
4. **The owner signed off the limiter on 22 Oct 2026**, after a level-matched A/B of the wide-chain soundtrack (its first
   9 s and last 10 s, with and without the limiter). Repeat the A/B only if you change the ceiling or the target.
   **How the A/B was made:** Make the same wide-chain 9:16 export from a build with
   `LOUDNESS_MODE = 'gain'`, and compare the two files on headphones. Turn the limited one down about 5 dB so they play
   at the same loudness. Listen to two places:
   - the reveal at 2.4-2.9 s, the deepest limiting at the start;
   - the final chord as the hold starts, at 65.4-65.8 s.

   The question for the owner: is the flattened accent on that chord acceptable? If it is, ship the limiter
   (-15.5 LUFS). If it is not, ship the fallback (about -20.5 LUFS, nothing limited).
5. Scrub the last 3 s. The diagram should fade to dark, and only then should the end card fade in; the logo never sits
   over the diagram.
6. Open the Prometheus example and choose 9:16 or 4:5: the note shows. Choose 16:9 or 1:1: it does not.

**Only Opus was measured here, and encoder overshoot varies.** Chromium's Opus took the -2.00 dBTP soundtracks to -1.3,
-1.6 and -1.6 dBTP. Offline, the same soundtracks went through ffmpeg's encoders at 128 kbit/s:
- ffmpeg's AAC read -1.5, -1.4 and -1.7 dBTP;
- ffmpeg's libopus read -0.9 on all three, over the limit.

Chrome's AAC encoder is a different encoder again, so step 3 is the real check. Firefox's Opus has not been measured.

## Switches, if a reading misses

Both are one-line constants in `lib/studio/loudness.ts`.
- **Peak over -1.0 dBTP:** set `CEILING_DBTP` from `-2` to `-2.5`. Before encoding, that lands at -15.60, -15.70 and
  -15.63 LUFS. Offline it reads -1.8 dBTP with ffmpeg's AAC and -1.6 with libopus on all three, at -15.6 to -15.8 LUFS.
  The cost is about 0.5 dB more limiting on the same peaks. All 89 check-loudness rows pass at -2.5.
- **Limiter not acceptable:** set `LOUDNESS_MODE` to `'gain'`. This is App D.2's fallback: gain only, up to -2 dBTP,
  about -20.5 LUFS on today's exports. Only check-loudness's `exports use the limiter` row pins the mode, so it is the
  one row to change with the switch.

## What this branch does not touch

- **P1's files.** No P1 file is touched:
  - `lib/studio/shares.ts` and `config/*.json`;
  - `app/api/generate/route.ts`, `lib/commerce/ledger.ts`, `scripts/check-switches.ts`, `scripts/deploy.mjs` and the
    deploy workflow;
  - the menu and copy files: `features.ts`, `coffee-menu.tsx`, `compare.ts`, `faq-content.tsx`, `upgrade-dialog.tsx`,
    `check-pricing.ts` and `app/layout.tsx`;
  - the watched `studio-tab.tsx`.
- **`RENDER_VERSION`.** It is unchanged, and share pages are untouched (`check-share-render` passes as on develop).
- **`video-export.ts:237-242`.** Develop's encode loop is byte-identical. It now sits at :240-245, because one import
  line and two `draw()` lines were added above it. The branch's hunks in `video-export.ts` are:
  - :8, the loudness import;
  - :9, `frameAlpha` in the import list;
  - :129, :137 and :139-141, in `draw()`;
  - :255, the soundtrack line (develop's :252).
- **The Worker bundle.** `loudness.ts` is imported only by `video-export.ts`, which the dialog loads with `import()`, so
  it stays in the client's lazy export chunk.
- **Reproducibility.** The soundtrack Chromium renders differs between exports by at most 2e-7 (-128 dB), which is
  develop's unchanged `story-sound` code. The normaliser is deterministic for a given input.
