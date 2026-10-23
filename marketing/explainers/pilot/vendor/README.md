# Vendored product code (split plan S11)

The gate (4) probe on days 8-9 exports each lesson cut in the browser the way the product does. The product code it
needs is not exported, so it is copied here, verbatim, with its source commit. Nothing here is edited; a change in the
product is copied again with its new commit.

| File | Source | What |
|---|---|---|
| `video-export.part.ts` | `lib/studio/video-export.ts` at e19ccba (`fix/export-launch`), lines 39-40, 148-166, 168-181 | `image` and `svgImage` (each frame's SVG decoded through `<img>`), the audio pick (`audioConfigs`, `audioCodec`, `encodeAudio`) and `pickCodec` |
| `loudness.ts` | `lib/studio/loudness.ts` at e19ccba (`fix/export-launch`) | BS.1770-4 loudness, the 4x true-peak meter and the -2 dBTP look-ahead limiter, as the owner signed off on 22 Oct |

e19ccba is the branch L handed to P1's integrator on 22 Oct; on develop (87372f1) the same functions sit 1-3 lines
earlier and loudness.ts does not exist yet. The probe itself (the mp4-muxer mux, fonts as data URIs, the page's canvas
measuring text) is written on days 8-9; mp4-muxer is the product's pinned dependency, read from the shared install.
