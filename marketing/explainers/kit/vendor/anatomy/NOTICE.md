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
| `tools/session.mjs` + `tools/session.test.mjs` | `scripts/session.mjs` + `scripts/session.test.mjs` | **modified** copy, L2 header at the top of each | the day's active minutes and tokens read from the session log; changed: the window's anchors (the skill ran from the figure's prompt to the request to publish; the day runs from its first non-sidechain user turn to now), `measure()` takes no prompt, a `statSync` failure in the walk is skipped, `describe()` takes null |
| `kit/src/ease.ts` `smoothIn`, `burst` | `kit/gl.mjs` lines 159-164 (`smooth`, `burst`) | **adapted** (re-expressed, a few lines) | the same smoothstep and the same envelope (smoothstep attack × exponential decay from the event's age); `smoothIn(a, b, x)` = `smooth(seg(x, a, b))` |
| `kit/src/ease.ts` `damped` | `kit/gl.mjs` lines 166-184 (`settle`) | **adapted** | the critically damped recurrence (w = 1/seconds, four sub-steps) run once on the kit's fixed 1/600 s grid and read back by interpolation, so it is a pure function of t |
| `kit/src/ease.ts` `lagged` | `kit/react/live.tsx` lines 98-102 (`follow`) | **adapted** | the exponential follow step on the same grid, with optional up/down time constants (the test rig's asymmetric use) |
| `kit/src/ease.ts` `springTo` | `kit/react/live.tsx` lines 109-122 (`spring`) | **adapted** | the spring's step response written as a closed form of t (no state; under-, critically and over-damped) |
| `tools/routes.mjs` `matches` | `kit/audit.mjs` lines 804-809 (`matches`) | **adapted** (re-expressed, five lines; credit comment at the function) | the audit's allow-name match (exact, a prefix before `.` `:` or `#`, or a trailing `*`), so the `allowed` listing names the entry that took a crowding pair out exactly as the vendored `crowding()` applied it |

How they plug into this kit: `kit/src/anatomy.ts`. The skill's camera at azimuth 45°, elevation atan(1/√2) = 35.264° and
scale = k × 0.968246 reproduces isogen's projection P(u, v, w) = ((u − v) cos 30°, (u + v)/2 − w) to 1e-13 px, and its
`depthOf` is 0.57735 × (u + v + w), the same painter's order; so a `Projection` built from our `Cam` makes these
modules draw straight into our frames, and `anatomy.ts` colours their paths from our palette ramps (four side tones
between `shade` and `mid`, the top in `face`, outlines in `stroke`) instead of the skill's CSS classes. Nothing in the
five files is edited; upgrade by copying the newer file over, `cmp` against the clone, and re-run `tools/selftest.mjs`
and `tools/check-adapter.mjs`.
