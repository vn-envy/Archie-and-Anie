# Changelog

Every change to the explainer kit (`kit/`, `tools/`, `palettes.json`) that moves a frame or a check, in the form of
Keep a Changelog, newest first. A drawing change is bracketed by `tools/identity.mjs dump` / `compare` on both examples
(`wind-turbine`, `satellite-comms`; long and short; colour-light, colour-dark, mono-dark; every 10th frame): a line
here names every DIFFERENT entry, the item that explains it and the frame or measurement that taught it. A QA change
bumps `QA_VERSION` in `tools/qa.mjs` instead. Published days are never re-rendered (`kit/README.md`, "QA versions and
published topics"), so nothing shipped moves.

## 2026-10-19 — the worlds lane: W3 and the examples' guide tones (the examples move)

The examples' own changes after the Q batch, landing in their own commit after the identity proof (ruling W3, section
5): bracketed by `tools/identity.mjs dump` of both examples at `751b9c6` (the K batch) and after. `compare` lists 24
DIFFERENT entries (every cut and palette, frames and registry); every differing element of 197 sampled frames (every
differing colour-light frame of wind-turbine, 12 of each other cut and palette) and every differing registry key of 72
sampled frames was classified against the two trees: 0 unexplained elements, 0 unexplained registry keys. Published
days are never re-rendered.

### Changed, the examples' frames move

- **W3 the wind-turbine gear faces** (`examples/wind-turbine/world.ts:145-158`, `:186`): a hub dot per wheel (`K.dot`
  2.4 px in `stroke`, `px`, `sub`: a detail of the wheel, never a part) and every spoke and pointer from the hub to
  its rim (was .8 / .85 of the radius, the sun's .15 of .17), so the line-end check finds no end in the air on the
  gearbox beat (`tools/check-worlds.mjs`: 10 hub dots, 0 ends in the air at 127.0 s and 77.3 s). The frames:
  wind-turbine long 44 of 909 sampled (1:58.7-2:13.0, the gearbox beat) and short 33 of 455 (1:10.3-1:21.0) in every
  palette, 10 hub dots added and 10 `iso-line` paths re-pointed per frame (440 / 330 of each) and nothing else; outside
  the gearbox beat every colour-light frame is byte-identical. The registry is unchanged by it (`sub`).
- **The guide strokes read `body`, not `shade`** (wind-turbine `world.ts:90` the wind stream, `:118` the buried
  cable, `:133` the rotor disc ring, `:223` the generator's field lines, `:601` the section AA arrows, head and fill
  too; satellite-comms `globe.ts:148` the downlink cone's edges, `:173` the geostationary ring, `ground.ts:230` the
  uplink beam, `world.ts:217` the packet before the LNA): in colour-light `body` = `shade` (byte-identical); on a dark
  page the stroke moves from the role's darkest body tone to its lightest (colour-dark blue `#313f55 -> #4c688c`,
  amber `#413f40 -> #7a6950`, violet `#393a54 -> #645b8a`; mono-dark `#1a1f27 -> #353d49`; 405-439 strokes per
  sampled wind-turbine frame, 30-39 per satellite-comms frame). The frames: wind-turbine long 731 of 909 sampled and
  short 334 of 455 in colour-dark and mono-dark (identical where no guide is drawn: 1:43.0-1:58.3 the shaft,
  2:52.0-3:11.3 the transformer, 4:10.7-4:23.3 the recap's gearbox; the gearbox beat's frames carry W3 as well);
  satellite-comms long 917 of 931 and short 425 of 438 in both dark palettes (the 13-14 identical frames are the end
  cards).
- **The reflector's struts stand on the rim edge that shows** (`examples/satellite-comms/ground.ts:97-106`,
  `paraDish` `foot()`): seen from behind, a strut's foot is the back rim wherever the shell's thickness faces the
  viewer, so it ends on the silhouette instead of 2.1 px inside it (the x7 bubble at 112.5 s; `check-worlds.mjs`:
  43 lines, 86 ends, 0 in the air). The frames: satellite-comms long 676 of 931 sampled and short 347 of 438 in every
  palette, the beats with the dish on screen (0:00-0:28.3, 1:15.7-2:54.3, 3:28.0-5:05.3 of the long cut; the globe
  beats 0:28.7-1:15.3 and 2:54.7-3:27.7 are byte-identical in colour-light), 3-4 `iso-line` `d` changes per frame and
  nothing else.

### The registry and the bracket's other entries (not this lane)

- **The QA registry** (`window.render(t)`) differs at 72 / 44 (wind-turbine long / short) and 77 / 41
  (satellite-comms) sampled frames, the same frames in every palette, and only in `parts` and `lit`: QA v4's recount
  in solids (Q3 above; wind-turbine 19 -> 9, 60 -> 26, 72 -> 38; satellite-comms 7 -> 3, 81 -> 48, 204 -> 108; `lit`
  19 -> 15, 16 -> 8). No frame of either example changed for it; the frames identical in every palette (wind-turbine
  0, 100, 200, 700, 800, 1900, ...) are the title, transit and card frames with no parts registered.
- **The phen.ts guides reading `body`** (in `751b9c6`, after the K batch's `after-r2.json` was dumped): satellite-comms
  long 313 of 931 and short 107 of 438 sampled frames in colour-dark and mono-dark only (`compare after-r2.json
  k-751b9c6.json`); nothing in wind-turbine, no registry change.

## 2026-10-19 — the Anatomy Q batch: QA v4 and the tools

The second half of what the Anatomy skill (wheresryan22/anatomy, commit 1482e84, MIT) taught the kit; `kit/ANATOMY.md`
is the account. Identity-neutral: no drawing changes; the QA registry gains fields only.

### Added

- `tools/qa.mjs` QA v4 (one bump, `QA_HISTORY[4]` "the geometry proves itself", `QA_SINCE` at 4 for every new failing
  check and for `parts`): the vendored line-end check on the `geomTimes` sample (`line-ends`, `LINE_OPTS`: `#stage`,
  tolerance 2, root 3, mark 12, least .3, cover .5, in-frame ends only; the wind-turbine spokes at 125.29 s are 6 real
  floats), the depth-order check on world boxes (`depth-order`, failing: split, never bias) and the support listing
  (`support`, printed), the route checks on registered routes (`screen-folds`, `crowding` with `K.allowCrowding`
  pairs printed as allowed, `self-overlap`), `pops` from the encoded file's luma (`POP_DIF` 2 over the 6-frame
  median, `POP_AVG` .2, outside the scheduled windows; printed until calibrated), the `lit` line (printed), and
  `parts` recounted in solids: `iso.ts oneSolid` tags every face after a solid's first `sub` and `regParts` skips
  them and rings (a box one, a cylinder one, a plate one, an extrusion one, a puff one), the adapter's pipe counts
  once per run between gaps and a banded body once, dots and lines never. `PARTS_MIN` 20 (founder decision F5): the
  recount gave harness-evolution's sparsest caption frame 26 solids where v3 counted 69 faces, wind-turbine's wide
  shot 9 where it counted 19 and satellite-comms' globe beats 3 where it counted 7 (both examples HELD at v2); the
  v3 floor of 40 faces was about 15 solids. Controls: `tools/check-qa.mjs` (planted faults and clean twins for the
  count, the line-end check on a page, depth-order, support, crowding, the bump, pops), `tools/geom.test.mjs`,
  `tools/routes.test.mjs`, `tools/session.test.mjs` (`node --test tools/*.test.mjs`).
- `tools/geom.mjs` (`depthOrder`, `supports`) and `tools/routes.mjs` (`routeChecks` over the vendored audit's folds,
  crowding and selfOverlaps, `allow` with a reason); `svg.ts` `K.allowCrowding`, `REG.allow`.
- `tools/crops.mjs`: stable names `<cut>-<palette>-<beat>-<box>.png` with `crops.json`; `--out` per review round; every
  label anchor cropped (the cap of three removed); up to two `K.regCrop` windows (pipe-end, disc, 200 px apart);
  `--part`, `--grid`, `--geom`, `--both`; the run-dir mode `make.mjs` calls as step 6b (the harness long cut on a
  copy: 150 crops in two palettes, 29 s, 39 MB; the shipped run had 51 in one palette, anchors only).
- `tools/stills.mjs`: `--sheet`, `--transitions` (17 ranges, 538 stills in 68 s on wind-turbine short mono-dark),
  `--lines` (the ringed line-end overlay), `--at <beat>:<field>[(item)][+-secs]`; `tools/sheet.mjs` exports its grid
  (`sheetHTML`, `shootSheet`; the run's sheet stays byte-identical).
- `tools/parts.mjs` (the parts manifest by group at every caption; the script.md table).
- `tools/session.mjs` + test (copied from the skill's `scripts/session.mjs`, modified: the window runs from the first
  user turn to now; L2 header in each, its NOTICE.md row pending, the text in kit/ANATOMY.md section 6),
  `lib.mjs kitFingerprint()`, `ledger.mjs add` writing minutes, tokens, page, kit, kitDirty;
  `make.mjs` meta with `page`, `kit`, `kitDirty`, `crops` counts and `crops-<cut>` timings.
- `tools/deliver.mjs` BRIEF (the step 9 tick list; `--brief`), `tools/new-topic.mjs` scaffold (`## The world`,
  `## Parts list`, `## Size`, `PROGRESS.md`), `tools/identity.mjs` header naming the daily bracket,
  `tools/check-tools.mjs`.
- `kit/ANATOMY.md`, this file, the README's tone table, routing checklist, parts vocabulary, dated credits and longer
  "Not taken"; DAILY.md's painter's order, lines resolve, camera, anti-patterns, exploded views, motion and honest
  speed, truth first extended, faces and glows, the round-parts rewrite, step 3b (the review round), the You see / Fix
  table, the "If you change the kit today" block, the step 8 git status rule, the step 9 tick list, the budget table
  with its latest-end column (the day at 135 min).

### Changed

- DAILY.md's round-parts bullet no longer says "spacing 0.05 / maxLength 1 (metres)" (606 chunks and 60 s a frame at
  centimetres); the budget is 135 min with step 3b at 10 min and step 6 held at 10.

## 2026-10-19 — the Anatomy K batch (751b9c6): tones, halo, cavity, tagging, round parts, parts.ts, envelopes

One versioned look change, bracketed by identity dumps of both examples before (`0d13a97`) and after (ruling C8: the
opt-in rule binds daily kit work; this batch is a house-look change). `compare` lists 24 DIFFERENT entries: every
sampled frame of every cut and palette (wind-turbine long 895 of 909, short 442 of 455; satellite-comms long 917 of
931, short 425 of 438; the 13-14 identical frames per cut are the title and end cards), and the QA registry at 30 / 22
(wind-turbine long / short) and 31 / 19 (satellite-comms) sampled frames. Every differing element was classified
against the two trees' own ramps (15 full-cut runs, 0 unexplained elements, 0 unexplained registries). Founder look:
F1, F2 (`kit/ANATOMY.md` section 7).

### Changed, the examples' frames move (published days are never re-rendered)

- **K1 the lighter top in dark palettes** (`palette.ts ramp`): every colour-dark and mono-dark frame of both examples
  (the body tones of every part, face and shade read swapped from the dark ramps: wind-turbine long colour-dark 40 385
  elements, satellite-comms long 60 287 including 2 720 downlink-envelope strokes); colour-light frames byte-identical.
  Knock-ons: satellite-comms' own contrast fallback flips (globe.ts:49 draws the graticule in `face` at .9 where it
  keeps 1.6:1 on the body, else `stroke` at .4: 1 100 elements in the long colour-dark cut, 382 in the short, none in
  mono-dark); ghosts and glass keep their pre-K1 tone through the new `body` token; the phen.ts guides (a stream's
  base line, resting comets, a cone's dashed edges: phen.ts:27, :35, :107) read `body` too, so they keep their
  contrast (measured in the fix round: colour-dark structure / air `shade` 1.64:1 on the page against `body` 3.06:1;
  mono-dark 1.07:1 against 1.62:1). The examples' own `col(role, 'shade')` guides (wind-turbine world.ts:90, :118,
  :133, :217, :595; satellite-comms globe.ts:148, :173, ground.ts:220, world.ts:217) still read `shade` and now take
  the darkest body tone on dark pages: W3-style example work, not this batch. The frame that taught the rule:
  `out/2026-10-21-harness-evolution/long/crops/long-colour-dark-t128.10-parts8-caption.png` (the engine's +u cap
  lighter than its barrel: lit from below). The product's isogen `pal()` dark ramps still invert (F1).
- **K3 `cylAxis` sides in `mid` for every axis** (`iso.ts`): every frame with a shaft, rod or blade root in every
  palette (wind-turbine long 3 787 fills, `#f3f7fc -> #dbe8f7` on the horizontal shafts, 325 lit shafts
  `#4d8acf -> #b0cceb`; satellite-comms long 6 905, the LNB arm). The fix round (sides in `mid` for EVERY axis, not
  only beyond 26 degrees of vertical) moved 106 more blade-root sides shade -> mid (`#b0cbea -> #dbe8f7`) per long cut:
  109 sampled long frames and 71 short of wind-turbine, where a root tilted 1-25 degrees toggled mid / shade twice a
  revolution. A lit horizontal cylinder no longer shows `active` on any surface (harness-evolution colour-light at
  16.85 s: 11.6 % of the frame; founder look F2).
- **K8 lit sides lean .3 toward `active`** (`palette.ts`): every lit part in every palette (wind-turbine long 1 442
  fills, 823 lit mid + 619 lit shade; satellite-comms long 2 248); designed with `rampMix`.
- **K16 outlines sampled at 4 px chords** (`iso.ts nFor`, 36-480): every ring and hull (wind-turbine long 6 308
  polygons re-sampled, 38 -> 71 and 36 -> 59 points on the gearbox rings; 333 / 205 / 161 sampled frames of long /
  short / x; satellite-comms long 990 on 165 frames, its short unchanged). Measured: 4 px chords leave 0 device px off
  a true circle at DSF 4, where 9 px left a sub-pixel scallop.
- **K19 `Clock.live()` / `liveRest()` through a smoothstep** (`timeline.ts`): the frames inside each beat's live ramp
  (settleEnd .. + 1.0 s) and rest tail (b .. + .6 s), the same in every palette: wind-turbine long 9 sampled frames
  (30.0, 48.0, 143.0, 143.3, 195.0, 237.0, 237.3, 266.7, 281.3 s), short 5; satellite-comms long 12, short 7 (177 / 80
  / 124 / 40 opacities). Zero slope at both ends: nothing pops.
- **K19 the hand-off payload rides its path eased in and out** (`runtime.ts`): the frames inside each hand-off window
  (hand.a - .12 .. hand.out: 24 / 26 / 10 / 11 payload transforms, e.g. `translate(465.9 566.9) -> (461.2 587.5)` at
  t = 90 of wind-turbine's lift beat); typing and landing keep the linear k. The QA registry differs where the
  payload's registered box moves with it (3 / 4 / 0 / 1 sampled frames).
- **K14 the line tagging, attributes only**: every frame that holds an isogen line changes its SVG source
  (`class="iso-line"`, `tb-edge` on tubes, `data-free`, `<g data-name>`: satellite-comms long 174 sampled frames
  differed by the tags alone, wind-turbine long 770 of 895) and no pixel: the raw and the stripped frame rasterised
  through the same Chromium differ in 0 of 2 073 600 px at t = 100.67 and t = 127.00 of wind-turbine long.
- **The QA registry** (`window.render(t)`): `lit` on frames with lit parts and `crops` when a world registers them
  (registry-only; `frames.json` columns unchanged), `solids` and `routes` only with `window.__geom`.
- **`mark()` judges a ramp frame at the strength it becomes** (`phen.ts`): a live mark registers at op >= .9 with
  opacity = its look (1, or .85 / .9 for the dashed loop and rings) instead of op x look. Smoothing `live()` moved more
  of each ramp's late frames into .9-.999 (smooth passes .9 at seg .805, linear at .9); a sampled wind-turbine short
  frame caught the power current at op .91, and amber `#bd7d24` (3.26:1 on `#f8f9fc` at full strength) blended to
  2.90:1 there, failing `mark-contrast` in short and x. A world that draws a mark at a steady .9-.999 is now judged at
  full strength (none does); no QA version bump: no check added, no sampled registry changed.

### Added, identity-neutral (dump D -> F IDENTICAL on every frame of every cut and palette)

- `palette.ts`: `shade1` / `shade2`, the `cavity` state (F3), `rampMix` and `em(state: number)`, outline levels
  (`LEVELS`, `levelStroke`), the page tokens `halo` / `haloOp` in `palettes.json`, the `body` reader rule.
- `iso.ts`: `tone4` and `LIGHT` for `extrude` and `boxQ`, `boxRun`, `centreOf`, `depthKey`, the `_w` stamps on every
  constructor and `_ground` on `stage()`, `ghost` narrowed to a removed shell.
- `svg.ts`: `em()` options `level`, `edges: 'crease'` (keyed by which side each face lies on, so a cylAxis cap keeps
  its silhouette), `name`, `key`; `K.halo` with the blur defs emitted once per frame that drew one; `K.path({ line })`;
  `REG.solids / routes / crops / lit`, `regSolid`, `regRoute`, `regCrop`, `countLit`.
- `runtime.ts`: `truth()` thrown inside `setup()`, `World.parts` and `window.partsAt(t)`.
- `ease.ts`: `smoothIn`, `burst`, `keyed`, `staggered`, `springTo`, `lagged`, `damped` (credits: gl.mjs 159-164,
  166-184; live.tsx 98-102, 109-122; their four NOTICE.md rows pending, the text in kit/ANATOMY.md section 6).
  `timeline.ts`: `litK`. `phen.ts`: `pulseAt`, `glow`, `pulse` registers its mark.
- `anatomy.ts`: the typings fixed (`Bands`, `crossingsOf`), `keyOf` seeing function options and an explicit `key`, an
  LRU of 512, `anatBands`, `anatWobble` (a modified copy, L2) and the refusal of a wobbling profile, `anatCyl`,
  `anatSlab` with `flat`, `anatScrews`, `anatDots` tones, `anatTicks`, `anatFadeLine`, `level` on the emitters, the
  tags (`iso-line`, `data-free`, `iso-edge` / `iso-crease` / `iso-bevel` / `tb-edge` / `tb-ring`), `anatCount`.
- `parts.ts`: `groove`, `labelPlate`, `dial`, `rails`, `carriage`, `post`, `clampBlock`, `thumbScrew`, `drawerFront`,
  `recess`, `planeMatrix` (L3), `faceText` (never registered), every composition cut at its mounts.
- `kit/vendor/anatomy/line-ends.mjs` and `audit.mjs`, byte-identical (L1), NOTICE rows; `tools/check-look.mjs` (43
  checks), `check-adapter.mjs` (28), `check-motion.mjs` (16), spawned by `tools/selftest.mjs`.
