# Vendored from the Anatomy skill (MIT)

These three files are copied unmodified from https://github.com/wheresryan22/anatomy (commit 1482e8469b0a9e0d8cc18ea2740a01423d29ae80,
18 Oct 2026, "Printable sheets: A4 and Letter PDFs from any figure (#126)"), by Ryan (@wheresryan22), MIT licence: `LICENSE`
beside them is the original notice and travels with every copy.

| File | What it is | Used for |
|---|---|---|
| `iso-kit.mjs` | the skill's core: its azimuth/elevation camera (`cameraOf`, `iso`, `depthOf`), `pathOf`, plans, extrude, ticks, knurls, coils, SVG string builders | the camera and `pathOf` that `lathe.mjs` and `tube.mjs` import; its ticks/knurl/coil builders are reachable through `K.ANAT` |
| `lathe.mjs` | round parts along any axis: `solidOf`, `lathe` (smooth shading from a monotone Hermite profile), `disc`, `ringBand`, `sphereOf`, `bandsOf`, `arcOf`, `ribsOf`/`dotsOf` with `fade`, `fillet`, `resample`, `rodOut`, `saddleOf` | turned parts (engines, tanks, valves, flanges, domes) with smooth tone bands and textures that fade |
| `tube.mjs` | pipes and cables: `tubePieces` (depth-sortable chunks with `breaks`, `gaps` under collars, `rings` for braid/corrugation), `tubeSvg`, `crossingsOf`, `runsOf` | pipes with flanges and clamps, cables in lanes |

How they plug into this kit: `kit/src/anatomy.ts`. The skill's camera at azimuth 45°, elevation atan(1/√2) = 35.264° and
scale = k × 0.968246 reproduces isogen's projection P(u, v, w) = ((u − v) cos 30°, (u + v)/2 − w) to 1e-13 px, and its
`depthOf` is 0.57735 × (u + v + w), the same painter's order; so a `Projection` built from our `Cam` makes these
modules draw straight into our frames, and `anatomy.ts` colours their paths from our palette ramps (four side tones
between `shade` and `mid`, the top in `face`, outlines in `stroke`) instead of the skill's CSS classes. Nothing in the
three files is edited; upgrade by copying the newer file over and re-running `tools/selftest.mjs`.
