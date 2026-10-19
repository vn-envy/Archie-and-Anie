# Vendored from the Anatomy skill (MIT)

These five files are copied unmodified from https://github.com/wheresryan22/anatomy (commit 1482e8469b0a9e0d8cc18ea2740a01423d29ae80,
18 Oct 2026, "Printable sheets: A4 and Letter PDFs from any figure (#126)"), by Ryan (@wheresryan22), MIT licence: `LICENSE`
beside them is the original notice and travels with every copy. `cmp` each against the clone at that commit: no byte differs.

| File | Source | What it is | Used for |
|---|---|---|---|
| `iso-kit.mjs` | `kit/iso-kit.mjs` | the skill's core: its azimuth/elevation camera (`cameraOf`, `iso`, `depthOf`), `pathOf`, plans, extrude, ticks, knurls, coils, SVG string builders | the camera and `pathOf` that `lathe.mjs` and `tube.mjs` import; its ticks/knurl/coil builders are reachable through `K.ANAT`; `fadeLineSvg` behind `K.anatFadeLine` |
| `lathe.mjs` | `kit/lathe.mjs` | round parts along any axis: `solidOf`, `lathe` (smooth shading from a monotone Hermite profile), `disc`, `ringBand`, `sphereOf`, `bandsOf`, `arcOf`, `ribsOf`/`dotsOf` with `fade`, `fillet`, `resample`, `rodOut`, `saddleOf` | turned parts (engines, tanks, valves, flanges, domes) with smooth tone bands and textures that fade |
| `tube.mjs` | `kit/tube.mjs` | pipes and cables: `tubePieces` (depth-sortable chunks with `breaks`, `gaps` under collars, `rings` for braid/corrugation), `tubeSvg`, `crossingsOf`, `runsOf` | pipes with flanges and clamps, cables in lanes |
| `line-ends.mjs` | `scripts/line-ends.mjs` | the line-end check: one function, `LINE_ENDS` is its source for `page.evaluate`; every `.iso-line` not marked `data-free` must start and end on something (a filled shape or another line), `iso-edge`/`iso-bevel`/`iso-crease`/`tb-edge` are skipped | the `line-ends` QA check on sampled frames (`tools/qa.mjs`), with `select: '#stage'` |
| `audit.mjs` | `kit/audit.mjs` | the geometry audit: route checks (`folds`, `crowding`, `selfOverlaps`), `wobble`, clearances, depth order; imports only the three files above | the pure route checks on registered pipe routes (`tools/qa.mjs`); its `wobble` arithmetic is the source of `anatWobble` below |

Copied or re-expressed inside the kit's own TypeScript (the same licence; each carries a credit comment at the spot):

| Where | Source | Kind | What |
|---|---|---|---|
| `kit/src/anatomy.ts` `anatWobble` | `kit/audit.mjs` lines 1687-1724 (`wobble`) | **modified** copy, L2 header at the function | the same sampling of each smooth run's Hermite slope and the same sign-change count, taking one profile instead of a list of recorded solids; `anatSolidOf` / `anatBandsOf` refuse a hand-typed smooth profile that turns |
| `kit/src/anatomy.ts` `anatFadeLine` | `kit/iso-kit.mjs` `fadeLineSvg` (lines 466-520) | **adapted** wrapper | calls the vendored function and rewrites its CSS tokens into palette strokes and widths; the gradient ids and the `data-free` ends are the skill's |
| `kit/src/parts.ts` `planeMatrix` | `examples/arcade-cabinet/build.mjs` lines 150-156 | **adapted** (the idea, a few lines) | an SVG `matrix()` from three projected points, so a face text sits in any plane of a part |

How they plug into this kit: `kit/src/anatomy.ts`. The skill's camera at azimuth 45°, elevation atan(1/√2) = 35.264° and
scale = k × 0.968246 reproduces isogen's projection P(u, v, w) = ((u − v) cos 30°, (u + v)/2 − w) to 1e-13 px, and its
`depthOf` is 0.57735 × (u + v + w), the same painter's order; so a `Projection` built from our `Cam` makes these
modules draw straight into our frames, and `anatomy.ts` colours their paths from our palette ramps (four side tones
between `shade` and `mid`, the top in `face`, outlines in `stroke`) instead of the skill's CSS classes. Nothing in the
five files is edited; upgrade by copying the newer file over, `cmp` against the clone, and re-run `tools/selftest.mjs`
and `tools/check-adapter.mjs`.
