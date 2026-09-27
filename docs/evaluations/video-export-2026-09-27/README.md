# Video export (G2.3): MP4 and GIF from the story player clock

Date: 2026-09-27. Raw data: [`results.json`](results.json). Thumbnails: [`thumbs/`](thumbs/).
Reproduce with `npm run build && npm run cf:local`, then `node scripts/benchmark/video-export.mjs` in a second shell.

## What was measured

- **Project:** the free Deno example (`public/examples/deno.json`). It has 10 components and a 5-step tour, so the video runs 32.4 s: a 2.5 s title card, a 25.45 s story, a 1.5 s hold on the complete picture and a 3 s end card.
- **Browser:** Playwright Chromium 141 in new headless mode (`channel: 'chromium'`), inside a 4-vCPU container with no GPU. Canvas raster is software (SwiftShader).
- **Shared machine:** other agents kept the load average at about 3.5 during the final run. Treat the timings as a pessimistic floor, not as typical desktop numbers.
- **Codecs:** this Chromium build has no H.264 encoder (no proprietary codecs), as `isConfigSupported` reported below. The exporter therefore fell back to **VP9 in MP4** (`vp09.00.41.08`). Branded Chrome and Edge, which have OpenH264 or hardware encoders, take the `avc1.6400xx` path first.

| Codec asked for | Supported here |
| --- | --- |
| avc1.640028 / 4d0028 / 420028 (H.264) | no |
| vp09.00.41.08 (VP9) | yes (used) |
| av01.0.09M.08 (AV1) | yes |

## Results (final run)

The realtime factor is the video's duration divided by the wall time to export it. Anything above 1.0× is faster than real time.

| Format | Preset | Codec | Size (px) | fps | Duration | Frames | Export time | Realtime factor | File size | Distinct rasters | Render / encoder wait (ms) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MP4 | 16:9 | VP9 | 1920×1080 | 30 | 32.47 s | 974 | 36.6 s | 0.89× | 10.6 MB | 276 | 18 628 / 8 162 |
| MP4 | 1:1 | VP9 | 1080×1080 | 30 | 32.47 s | 974 | 31.8 s | 1.02× | 7.5 MB | 276 | 15 993 / 6 440 |
| MP4 | 4:5 | VP9 | 1080×1350 | 30 | 32.47 s | 974 | 30.5 s | 1.06× | 9.1 MB | 277 | 15 479 / 7 181 |
| MP4 | 9:16 | VP9 | 1080×1920 | 30 | 32.47 s | 974 | 37.9 s | 0.86× | 12.2 MB | 278 | 19 557 / 8 221 |
| MP4 | 16:9 | VP9 | 1920×1080 | **24** | 32.46 s | 779 | 28.4 s | **1.14×** | 9.0 MB | 222 | 14 157 / 6 194 |
| GIF | 16:9 | gifenc | 854×480 | 12 | 32.42 s | 389 | 11.0 s | 2.95× | 2.0 MB | 123 | |
| GIF | 1:1 | gifenc | 480×480 | 12 | 32.42 s | 389 | 10.3 s | 3.15× | 1.6 MB | 121 | |
| GIF | 4:5 | gifenc | 480×600 | 12 | 32.42 s | 389 | 9.7 s | 3.35× | 1.9 MB | 121 | |
| GIF | 9:16 | gifenc | 480×854 | 12 | 32.42 s | 389 | 10.3 s | 3.15× | 2.5 MB | 122 | |
| WebM fallback | 16:9 | MediaRecorder VP9 | 640×360 | 30 | 32.47 s | n/a | 32.8 s | 0.99× (real time by design) | 0.5 MB | 97 | |

**Earlier runs on a quieter machine:** with the same code before the determinism fix (see below), 1080p30 MP4 measured 0.98–1.18× across the presets, and single 16:9 runs reached 1.11× at a load average of about 2.5. The determinism fix added about 30 rasters per video. Those rasters came from a timing-dependent camera snap that had been skipping frames.

### Verdict on the "done when" target

The target is a 30 s 1080p MP4 that exports faster than real time in Chromium.

- **In this container the target is borderline:** 0.86–1.06× at 30 fps and 1.14× at 24 fps.
- **Both halves compete for the same four busy cores.** The profile splits the time into:
  - about 16–20 s of main-thread render (SVG parse + software raster + canvas readback);
  - about 6–8 s spent waiting on the software VP9 encoder.
- **On a normal desktop the target should be met, but it has not been measured.** Chrome with GPU raster and a hardware or OpenH264 H.264 encoder removes most of both costs, so a clear margin is expected. Measuring there is the remaining check.

## Validity checks (all runs)

- **MP4 read-back:** each MP4 was loaded back into a `<video>` element.
  - `duration` = 32.47 s, and `videoWidth`/`videoHeight` match the preset.
  - Frames decoded at 1 s, at 45 % and at the end are not blank. Luma standard deviation is 14–34, with a mean of about 44 on the dark cards and about 240 on the light diagram.
- **GIF read-back:** each GIF decodes as an `<img>` at the expected natural size.
- **WebM fallback duration:** it reports about 29.9 s instead of 32.5 s. That is Chromium estimating the length of a MediaRecorder WebM file, which has no duration header. The file plays in full.
- **No ffprobe here.** Playwright's bundled ffmpeg has only the WebM demuxer, so it cannot probe MP4.

## Determinism

The benchmark hashed the pre-encode canvas pixels of every frame (FNV-1a) across two exports of the same project and options:

| Export | Frames | Identical frames | Identical file bytes |
| --- | --- | --- | --- |
| MP4 16:9 1080p30 | 974 | **yes, all** | no (the VP9 encoder output varies between runs; the pixels fed to it do not) |
| GIF 9:16 480p12 | 389 | **yes, all** | **yes** |

The first run found a real bug:

- **Symptom:** the frames diverged from the first connection onwards.
- **Cause:** the player's `ResizeObserver` repainted with `dt=0` between exported frames. `dt=0` snaps the camera, and the repaint landed at timing-dependent moments.
- **Fix:** a scripted player (`renderAt`) now ignores resize, scroll and motion-preference repaints.

## How it works (and why it is fast enough)

- **One clock:** the story player's clock is stepped to `t = i/fps` through a new `renderAt(t, dt)`. `dt` eases the camera exactly as live playback would. The rAF loop is stopped for good, so wall time never enters a frame.
- **One raster per change:** the diagram SVG is serialized and rasterized only when it changes. Dwell frames reuse the last raster, and unchanged frames re-wrap the previous `VideoFrame` without a canvas readback.
  - About 28 % of frames need a fresh raster (276 of 974).
  - The viewBox is rounded to 0.5 unit so the camera's exponential ease settles instead of creeping forever.
- **The dot grid moved to a canvas pattern.** Its hundreds of anti-aliased SVG circles had doubled the raster time.
- **Cached cards:** the title and end cards are painted once and blended. The caption uses stacked translucent plates instead of `shadowBlur`.
- **Encoder rate hint:** Chromium's software VP9/AV1 encoders spend the whole frame interval (1/framerate) on each frame, which pinned offline encoding to exactly real time. The exporter declares 120 fps to those encoders and scales the bitrate with it, so bits per frame are unchanged. H.264 keeps the true rate, because hardware encoders enforce level limits on it.
- **GIF:** one global 256-colour palette is sampled from six frames (title, story, complete picture and end). Identical consecutive frames are merged into one longer frame, and centisecond delays are rounded on frame ends so the total duration never drifts.

## Visual check (thumbnails of the 1080-class frames)

Title card, mid-story and end card for each preset:

| Preset | Title | Mid | End |
| --- | --- | --- | --- |
| 16:9 | ![](thumbs/16x9-title.png) | ![](thumbs/16x9-mid.png) | ![](thumbs/16x9-end.png) |
| 1:1 | ![](thumbs/1x1-title.png) | ![](thumbs/1x1-mid.png) | ![](thumbs/1x1-end.png) |
| 4:5 | ![](thumbs/4x5-title.png) | ![](thumbs/4x5-mid.png) | ![](thumbs/4x5-end.png) |
| 9:16 | ![](thumbs/9x16-title.png) | ![](thumbs/9x16-mid.png) | ![](thumbs/9x16-end.png) |

**Phone readability:** caption body text is 11.6–13.7 pt when a portrait video is shown at a 390 pt phone width. `scripts/check-video.ts` asserts at least 11.5 pt for 4:5 and 9:16 and at least 11 pt for 1:1. 16:9 is meant for desktop feeds.

## Known limits

- **No H.264 in this test browser.** The avc1 path, its level selection and its speed are untested. The MP4s produced here are VP9-in-MP4, which plays in Chrome, Firefox, Edge and recent Safari. Some upload validators and older iOS players expect H.264.
- **Built-in fonts only.** Text in snapshots uses the SVG's own font stack. An SVG image cannot load page web fonts, so it falls back to Arial or Liberation Sans here, as the PNG export already does.
- **Icon motion is frozen.** Snapshots use `renderSvg(…, {animated:false})`, so the packet and camera move but icons do not spin. SMIL state cannot be serialized into an `<img>`.
- **No Worker growth from the exporter.** Worker gzip went from 2 860.22 KiB (develop) to 2 861.52 KiB (+1.3 KiB, the dialog component). The muxer, GIF encoder and exporter are client chunks only; `import.meta.env.SSR` folds the dynamic import away in the SSR build.
