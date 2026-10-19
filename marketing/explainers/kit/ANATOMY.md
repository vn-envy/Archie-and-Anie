# What the Anatomy skill can teach the explainer kit

19 Oct 2026. The skill is `wheresryan22/anatomy` at commit 1482e84 (18 Oct 2026, "Printable sheets: A4 and Letter
PDFs from any figure"), MIT, by Ryan. Its three kit modules were vendored on this date (973a1e5, 0d13a97), the K batch
of kit changes landed at 751b9c6, and the Q batch (QA v4 and the tools) lands beside this file. Paths are relative to
`marketing/explainers/`; the skill's own files are named by their path in the clone.

## 1. What Anatomy is

Anatomy is a Claude Code skill that draws a technical idea as a live isometric SVG machine. Its one idea: the object
is the explanation; a figure fails by being too abstract or too flat, and the cure is many small purposeful parts
(SKILL.md:27-52). A figure is 40-150 parts, grouped, each sitting on another (SKILL.md:65). Its kit extrudes plans
into solids with four side tones, a lighter top, bevels, creases and a halo (kit/iso-kit.ts:156-232), turns round
parts from a profile (lathe.mjs), routes pipes as depth-sortable chunks (tube.mjs) and proves the geometry without
eyes (audit.mjs, scripts/line-ends.mjs). Its ten steps write the concept and the parts list before any geometry and
end with "verify like a critic": read every PNG, run the audit and the line check to zero, shoot 4x close-ups in both
themes (SKILL.md:54-77). The author never drew a line: he watched, said what was wrong, and made it a rule, and a rule
that carries the fault that taught it is followed more reliably than a rule alone. Larger figures come from a
builder, reviewers who each look through one lens and rebuild the page themselves, and a fixer, in rounds until a
round finds nothing, each keeping a PROGRESS.md. Four of its rules were taken into DAILY.md on 19 Oct before this
report; this file is the rest, as it landed.

## 2. The design system, area by area

**Craft rules.** Anatomy: a real object of 30-60 solids and 300-500 paths (craft.md:18-26); the tone hierarchy is the
outline's and the lines' strength, not the fills (craft.md:168-183); every line ends on something (SKILL.md:115-119);
an anti-pattern list with the fault that taught each (craft.md:28-47). Ours before: DAILY.md held four rules; isogen
fills three visible faces and strokes every face at 2.2 px (isogen.js:48-57; svg.ts SW); depth sort u+v+w
(iso.ts `depth`). The gap: no small-part vocabulary, no painter's-order rules; harness-evolution met the floor with
145 bare boxes, its order wrong in three verified crops (the THINK station cut by the trench behind it, work pieces
sunk into the far rail, the dashed current drawn across the ACT station), every part but the pads floating 0.1 m
above the stage (world.ts:94-140).

**Core renderer.** Anatomy: extrude buckets walls into four tones by a 2-D light (iso-kit.ts:198-207), splits crease
from silhouette (:172-183), samples outlines at about 3 px a facet. Ours before: the modules vendored byte-identical
behind kit/src/anatomy.ts; anatProj matches isogen's camera to 1e-13 px; anatSolid gives four tones, crease, bevel,
inner. The gap: no world called an anat* function; cylAxis, lathe and frustum were one flat tone, with a horizontal
cylAxis taking `face`, the box-top tone (iso.ts cylAxis); no halo; `nFor` sampled 9 px chords; regParts counted faces
(a box 3), so a figure of vendored solids faced a floor three times stricter (C4).

**Round parts and pipes.** Anatomy: bandsOf (lathe.mjs:921-946), arcOf seams (:948-998), fading ribs and bolts
(:1022-1076); tubePieces (tube.mjs:200-291); the routing rules of craft.md section 8. Ours in 0d13a97: ANAT_UNIT 100,
chunks sorted by depth(mid), a memo. The gap, verified by running them: lathe.d.mts typed bandsOf as SolidPaths[], so
`anatSolids(anatBandsOf())` compiled and threw; tube.d.mts mistyped crossingsOf; keyOf dropped functions (two bells
shared one entry) and a FIFO at 96 defeated the cache for 97+ bodies; no anatBands or anatFadeLine; DAILY.md said
"spacing 0.05, maxLength 1 (metres)": at centimetres, 606 chunks and 60 s a call.

**Audit and line check.** Anatomy: audit.mjs ray-casts recorded shapes to settle painter's keys (:607-724);
line-ends.mjs requires every open `.iso-line` end within 1 px of a stroke, dot or later fill (:211-297);
verify.md:179-197 reads 4x close-ups in both themes in a fixed fault order. Ours before: qa.mjs frameChecks and the
parts floor; crops.mjs cropped the caption and three label anchors in one palette. The gap: blind to depth order,
floating parts and lines in air; no planted-fault control. The unmodified line check, run on eight worlds, worked
as is: harness-evolution clean, wind-turbine four real floats (world.ts:150-153, spokes 4 px short of the rim), one
in satellite-comms.

**Motion.** Anatomy: exponential follow (live.tsx:98-102), critically damped settle (gl.mjs:166-184), burst envelopes
with zero slope at onset (:159-164), explodes staggered 35 ms with order rules (motion.md:106-132). Ours before:
render(t) a pure function of t; ease.ts had no envelope, lag or spring; Clock.live was linear; lit states and the
harness current switched in one frame (world.ts:212, :156); DAILY.md had no SLOWED / TIME-LAPSE rule. The gap: the
curve shapes and four rules.

**Themes.** Anatomy: the top lighter than every side in both themes (iso.css:3-4, :15-16), a halo at .9 dark / .32
light (:7, :19, :44), cavities with their own darker set (craft.md:215), `data-tone` on lines only (iso.css:46-53).
Ours before: light ramps top-lightest; every dark ramp inverted (blue face #313f55 L 4.9 < mid 8.3 < shade 13.3), so
dark renders were lit from below; no cavity state; lit brightened only the top. Kept: our values (Anatomy's dark
shades, three code values apart, would crush under x264).

**Process.** Anatomy: ten steps with "size it" (SKILL.md:58-62); clean git status after a build, opt-in kit changes
with every example byte-identical (CONTRIBUTING.md:67, :141); planted-fault tests (lines.test.mjs:28-38); a Figure
no longer quotes a time, its estimate was wrong more often than the build (CHANGELOG.md:15). Ours before: DAILY.md
step 6 said what to open, not what to look for; "the frame review" was named once and its reviewers undefined;
harness-evolution's fact-check survived only as commits; the daily job commits only topics/<slug> and ledger.json,
so kit work made on a day vanished; two ledger days (mars-transfer, orionid-meteors) sat untracked in the checkout.

**Examples and print.** Anatomy: a model that precomputes the numbers the caption quotes (test-rig rig.ts:157-166);
screens and dials in the face plane (desk-computer build.mjs:67-96; arcade build.mjs:150-156); the coin's
pose-from-age (arcade live.js:61-160). Ours before: harness-evolution had MODEL (world.ts:16-20) and parts() with
anchors, but no part had an id or group; quantities were 2-D bars in free sky; '+11.5 POINTS' was typed (:298) while
MODEL held 64.2 and 75.7; every camera was hand-placed (:164-176). The gap: names, a dial, a truth assertion, centre
anchors; the poster is parked (F8).

## 3. What landed

**The K batch, commit 751b9c6 (kit/src, kit/vendor, palettes.json), proved with identity.mjs on both examples:**

- K1 the lighter top in dark palettes (palette.ts `ramp`: face and shade read swapped from the dark ramps; plate,
  card, body, rest, glint keep the ramp as written); ghost and glass stroke `body`, and the phen.ts guides (a stream's
  base line, resting comets, a cone's edges) read `body` so they keep their contrast. K2 `shade1` / `shade2` and
  `tone4` for `extrude` and `boxQ`. K3 `cylAxis` sides in `mid` for every axis (the fix round: not only beyond 26
  degrees of vertical, so a blade root no longer toggles twice a revolution). K5 outline levels (`level`,
  `levelStroke`, LEVELS hi 0 / mid .25 / lo .45). K6 `edges: 'crease'` on `em()`, keyed by which side each face lies
  on so a cylAxis cap keeps its silhouette. K7 the `cavity` state (.10 toward the ink in light, .2 toward the page in
  dark: F3). K8 lit sides lean .3 toward `active`, designed with `rampMix`. K9 `K.halo` with the page tokens `halo`
  / `haloOp` and the blur defs emitted only on a frame that drew one. K10 `anatScrews`, `anatDots` tones. K11
  `anatTicks` and the recipe lines. K12 `anatFadeLine` over the vendored `fadeLineSvg`. K13 the adapter's tags
  (`iso-line`, `data-free`, `iso-edge` / `iso-crease` / `iso-bevel` / `tb-edge` / `tb-ring`). K14 `em()` tags every
  isogen line in emit order (a mismatch throws), `name` wraps the part in `<g data-name>`, `K.path({ line })`. K15 the
  adapter fixes: the typings, `keyOf` seeing function options and an explicit `key`, an LRU of 512, `anatBands`,
  `anatWobble` (a modified copy, L2) and the refusal of a wobbling profile, `check-adapter.mjs`. K16 `nFor` at 4 px
  chords (36-480). K17 `kit/src/parts.ts`: groove, labelPlate, dial, rails, carriage, post, clampBlock, thumbScrew,
  drawerFront, recess, planeMatrix (L3), faceText (never registered, C6); every composition cut at its mounts. K18
  `boxRun`, `centreOf`, `depthKey`, the `_w` stamps on every constructor, `_ground` on the stage. K19 `smoothIn`,
  `burst`, `lagged`, `damped`, `springTo`, `staggered`, `keyed` (L3 credits at each), `live()` / `liveRest()` through
  `smooth`, `litK`, `rampMix` and `em(state: number)`, `pulseAt`, `glow`, `pulse` registering its mark, `mark()`
  judging a ramp frame at the strength it becomes, the hand-off payload eased on its path, `truth()`, `World.parts` and
  `window.partsAt`, `REG.solids` / `routes` / `crops` / `lit` with `solids` and `routes` gated on `window.__geom`. L1
  `line-ends.mjs` and `audit.mjs` vendored byte-identical with NOTICE rows. Checks: `tools/check-look.mjs` (43),
  `check-adapter.mjs` (28), `check-motion.mjs` (16), spawned by the selftest. The identity bracket: every DIFFERENT
  entry explained by K1, K3, K8, K16 and the two K19 easings, 0 unexplained elements over 15 full-cut runs; K14 proved
  pixel-identical (0 of 2 073 600 px at two times). kit/CHANGELOG.md lists them.

**The Q batch, landing beside this file (tools; read each tool's header for the flags as they stand):**

- T1 `tools/crops.mjs`: stable names `<cut>-<palette>-<beat>-<box>.png`, `crops.json`, `--out` per round, every label
  anchor cropped (the cap of three removed), up to two `K.regCrop` windows, `--part`, `--grid` (and `--geom`),
  `--both`; a run-dir mode `cropRun` that `make.mjs` calls as step 6b after the sheets (the anchors of every beat in
  the cut's palette and its partner, the grid at the hold and the three densest beats); measured on a copy of the
  harness run: long 150 crops in 29 s, short 104 in 20 s.
- T2 `tools/stills.mjs`: `--sheet` (the one sheet grid, `sheet.mjs`'s `sheetHTML` / `shootSheet`, byte-identical to
  the shipped run's sheet), `--transitions` (wind-turbine short mono-dark: 17 ranges, 538 stills in 68 s), `--lines`
  (the vendored LINE_ENDS through `page.evaluate` with `select: '#stage'`, tolerance 2, every loose end ringed:
  wind-turbine long at 125.29 s has 6, the hub's spokes), `--at <beat>:<field>[(item)][+-secs]`.
- T3 `tools/parts.mjs`: the manifest by group at every caption mid-hold, the markdown table for script.md, exit 1
  under the floor or on an empty group; today no example or topic defines `World.parts`.
- T4 `tools/session.mjs` and its test (copied, L2, anchors changed), `lib.mjs kitFingerprint()`, `ledger.mjs` writing
  minutes, tokens, page, kit, kitDirty (`--minutes` / `--tokens` by hand), `make.mjs` meta carrying the same plus
  `crops` counts and the step's seconds in `timings`.
- T5 `deliver.mjs`'s BRIEF (the step 9 tick list, ticked from run.json, qa.json, the sync stamp, ledger.json,
  PROGRESS.md and git; `--brief`). T6 `new-topic.mjs`: script.md's `## The world`, `## Parts list`, `## Size`, and
  `PROGRESS.md`. T7 `identity.mjs`'s header names the daily bracket; this changelog. `tools/check-tools.mjs` proves
  them.
- Q2 `tools/geom.mjs` (`depthOrder` by the separating-axis rule on world AABBs under isogen's eye, `undecided` for
  interpenetrating pairs, `supports` as a contact graph from `_ground`) and Q4 `tools/routes.mjs` (the vendored
  audit's folds, crowding and selfOverlaps per Projection group, `allow` with a reason), each with a node:test file
  of planted faults and clean twins.
- QA v4 in `tools/qa.mjs` (one bump, `QA_HISTORY[4]`: "the geometry proves itself"): Q1 `line-ends` (the vendored
  check with `LINE_OPTS`: `#stage`, tolerance 2, root 3, mark 12, least .3, cover .5; in-frame ends only) on the
  `geomTimes` sample (each caption twice, the hold three times, a beat once); Q2 `depth-order` failing and `support`
  printed; Q4 `screen-folds`, `crowding` (with `K.allowCrowding([[a, b, reason]])` pairs, mirrored to
  `window.__allow`, printed as allowed) and `self-overlap`; Q3 `parts` counting solids (`iso.ts oneSolid` tags every
  face after the first `sub`: a box one, a cylinder one, a plate one, an extrusion one, a puff one; `regParts` skips
  `sub` faces and rings; the adapter's pipe counts once per run between gaps, its dots never), `PARTS_MIN` 20 from the
  recount (harness-evolution's sparsest caption frame 26 solids where v3 counted 69 faces; wind-turbine's wide shot
  9 where it counted 19, satellite-comms' globe beats 3 where it counted 7; both examples HELD at v2), `QA_SINCE`
  entries for every new failing check and `parts: 4`; Q5 `pops` (`popWindows`, `popsOf` on the file's luma
  statistics: a jump over `POP_DIF` 2 above the 6-frame median with the average stepping over `POP_AVG` .2, outside
  every scheduled change; printed, never failed) and Q6 `lit` (printed); Q7 the controls in `tools/check-qa.mjs`
  (the solid count, the line-end check on a page of planted faults, depth-order, support and crowding on planted
  registries, the bump and the hold, pops), spawned by the selftest beside `geom.test.mjs`, `routes.test.mjs` and
  `session.test.mjs` (there is no `qa.test.mjs` and no `npm test` script: the controls live in `check-qa.mjs`).
- R1-R12: DAILY.md and kit/README.md (section 8 below; the README's tone table, the routing checklist, the parts
  vocabulary, the dated credits and the longer "Not taken").

Not in the tree: W2 (harness-evolution is published and HELD, C1), the examples' own `col(role, 'shade')` guides
(wind-turbine world.ts:90, :118, :133, :217, :595; satellite-comms globe.ts:148, :173, ground.ts:220, world.ts:217),
which after K1 take the darkest body tone on dark pages and belong to a W3-style example commit, and W3 itself (the
wind-turbine spokes).

## 4. Next

- **W1, the next topic**, built on the batch: the engine or tank as one `anatSolidOf` profile with an analytic
  curve, flanges as `anatDisc` with `dotsOf({ all: true })`, plates as `anatSlab` with bevels and corner screws, label
  plates for cards and blueprints, a `dial` on the panel with the number still a `qtyItem` chip, a halo under the
  base, parts anchored at their centres with long parts cut, a `parts()` manifest with ids and groups, shots from
  `shotFit`, `litK` cross-fades, `pulseAt`, `K.truth` on every derived number; checked by `tools/parts.mjs`,
  `qa --static` at v4 and the crops in both palettes.
- **W2, harness-evolution**, only on a founder order (F6) as a new day: `w0` 0 instead of .1 (or a drawn floor plate)
  on world.ts:94-140; the track cut at the uprights with each segment's own centre; stations anchored at their box
  centres (:85); riders keyed to their rail (:90-91); the current per segment, deleted at :156; the eight bolt
  cylinders (:80) as `anatScrews`; `litK` in place of the `capUp` ternaries (:198, :212, :225, :238, :263, :332,
  :337, :342); `out3` / `EASE` on :287 and :353; the score dial on the panel (:109) read from MODEL.
- **W3, the wind-turbine spokes** (world.ts:150-153): a hub dot and spokes ending on the rim, in its own commit
  after the identity proof (the examples are the identity baseline and are held at QA v2; a deliberate example
  change, recorded in the changelog), together with the examples' `shade` guides above.
- **Parked:** `pops` promoted from informational to failing once calibrated on the two examples; `support` promoted
  from a listing once `free` has uses; clearances of tubes against solids and `slenderOf` rods as a listing on the
  first pipework hero (the vendored audit has them); the harness's eight bolts and every `capUp` ternary (W2); the
  poster (F8, cost M on top of the manifest); a halo wrapper over `K.ANAT.haloOf` (a one-liner if a world wants the
  cm plan; `K.halo` takes a plan in metres); `anatTubes` registering its route itself (today a world calls
  `K.regRoute`).

## 5. Not taken

Camera azimuth and elevation (isogen is loaded unmodified; the machine turns instead); `cylBands`, a `deep` token, a
`lightTone` rewrite of `extrude`, a generator port and a porting rule (already vendored); 0.6 px strokes, CSS tokens,
card builders, CSS animations (frames bake hex); `faceText` through the registry (C6); `settleTo` as a closed form and
a smoothed `op()` (C7); a pure-ink lit edge and the skill's palette values; the poster, the print-sheet helpers,
`worldSVG`, drawing and detailed formats, DOM-selector capture, build-once geometry (a product decision, F8); the
interactive card, the loop (`tick(dt)`, IntersectionObserver, reduced motion), tour and take-over, pointer, keyboard,
aria and live regions, CSS data-flow / data-pulse motion (no viewer in a frame pipe); `settle` / `orderKeys`, the
explode-state replay, the per-cell ray cast (our worlds re-sort every frame; the AABB rule decides every disjoint
pair); the recorder's clearances, terminals, looseEnds, coverage, seats (revisited on the first pipework hero);
`rodOut`, `prismOf`, `topMatrix` / `sideMatrix`, the CSS emitters (`solidSvg`, `tubeSvg`, `fadedSvg`, `dotsSvg`);
`evals.json` (the day's tick list is the eval), GitHub CI, print, publish and the no-comments rule; the leader ban and
"colour only when colour is the subject"; fill dimming of non-lit parts (F4); the `data-tex` variant of the line check
(C5: the unmodified file keyed on class `iso-line`).

## 6. Licence

MIT: the copyright and permission notice travels with every copy or substantial portion. `kit/vendor/anatomy/LICENSE`
sits beside `NOTICE.md`, a table naming each file and the commit (1482e84).

| | What | Where | Notice |
|---|---|---|---|
| L1 | verbatim copies: `scripts/line-ends.mjs`, `kit/audit.mjs` | `kit/vendor/anatomy/line-ends.mjs`, `audit.mjs`, byte-identical (`cmp` against the clone; `check-adapter.mjs` repeats it) | a row each in NOTICE.md; nothing inside edited |
| L2 | copies that had to change: `scripts/session.mjs` + `session.test.mjs` (the window's anchors), the `wobble` function (audit.mjs:1687-1724) | `tools/session.mjs`, `tools/session.test.mjs`; `anatWobble` in `kit/src/anatomy.ts` | a header with "Copyright (c) 2026 Ryan", the source path and commit, "MIT, licence text in kit/vendor/anatomy/LICENSE" (both in place: session.mjs:10, session.test.mjs:2, anatomy.ts at the function), and a NOTICE.md row marked modified for each (`anatWobble`, `tools/session.mjs` + `session.test.mjs`) |
| L3 | re-expressions in TypeScript: `smoothIn` / `burst` (gl.mjs:159-164), `damped` (gl.mjs:166-184), `lagged` (live.tsx:98-102), `springTo` (live.tsx:109-122), `planeMatrix` (arcade build.mjs:150-156), the `anatFadeLine` wrapper | `kit/src/ease.ts`, `kit/src/parts.ts`, `kit/src/anatomy.ts` | a credit comment at each naming file:lines and the licence (all in place: ease.ts:27, :54, :77, :89; parts.ts and anatomy.ts at the function); a NOTICE.md row marked adapted for each (`planeMatrix`, `anatFadeLine`, the four `ease.ts` curves, and `tools/routes.mjs`'s `matches`) |
| L4 | not copied: `print-sheet.mjs`, `scripts/lines.mjs` / `drive.mjs`, `iso.css`, `react/`, the bitmap font | | |
| L5 | credit in prose: kit/README.md's dated section and its "Not taken"; kit/CHANGELOG.md | | never in captions or post copy |

Every row above is in `kit/vendor/anatomy/NOTICE.md`'s second table ("Copied or re-expressed inside the kit's own
TypeScript"), beside `anatWobble`, `anatFadeLine` and `planeMatrix`.
