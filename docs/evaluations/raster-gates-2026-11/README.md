# Raster gates: calibration

The G6 and G8 raster gates and the motif check (docs/strategy/p3-explain-anything-plan.md, D6, 3.11 and Q25) are
calibrated here, over the 385 library icons and the six P2 shapes, before they gate batch 1.

**Status: report-only.** check-shapes runs every gate and its planted controls, reports the P2 six, and reports P3 ids
without failing them, until `thresholds.json` exists here and says `"gate"` for a gate.

Every raster is the 122-unit layout frame (the isogen layout's `FRAME`) drawn at the size named, as 3.11 has it. The
product draws icons in the 130-unit viewBox (-65 to 65), so G6's 32 px is about 34 px of the product's 32 px icon. The
engine mask step of `check-shapes-browser` (WS-Bb step 4) must render the same 122-unit frame, or its masks will not
compare with these.

## Files

- `calibration.json`: written by `node --import tsx scripts/calibrate-raster-gates.ts` (with `--check`, it only
  compares). It has no clock in it, so a rerun on the same tree is byte-identical. It holds:
  - `library.g6`: which icons fail each G6 rule under the plan's values, the share that fails, the distributions, and
    the rules D6 proposes (a rule that more than 10% of the library fails moves to the library's 5th or 95th
    percentile);
  - `g8`: every library icon's nearest library neighbour, and `T`, the 95th percentile of those similarities rounded
    up to 0.01;
  - `motifs`: the library icons that reach a motif's reference icons at `T`, each marked legitimate when its label and
    catalogue group match the motif's `allowed`, and the 5 nearest icons whatever their similarity (the margin under
    a motif threshold);
  - `p2`: the six P2 shapes' G6 results, nearest neighbours and motif flags.
- `thresholds.json` (the integrator's, by day 6): what is adopted. Until it exists, the gates read the plan's G6 rules
  and the proposed `T` from `calibration.json`, and report only.

  ```json
  {"status": {"G6": "report", "G8": "gate", "M": "gate"}, "g6ReportOnly": [],
   "g6": {"components": 1, "coverage": [0.15, 0.55], "levels": 3, "mark": 12}, "T": 0.64, "motifs": {}}
  ```

  `status` sets each gate on its own: `report` or `gate`. G6 gates only once the engine mask run of days 10-12 agrees
  (D6); `g6ReportOnly` lists the batches (`1` to `7`, or `"R"`) whose run disagreed or did not happen, and G6 only
  reports for their ids while it gates the rest. A P3 id's batch is the batch that approved it in
  `assets/shapes/approvals.json`; a draft in `drafts/P/` counts as batch 2. `motifs` sets a threshold for a
  raster-detected motif (`truck`, `bot`, and the reference icons of `person` and `hex`); a motif left out uses `T`.
  `assets/shapes/motifs.json` carries no thresholds, so this file decides them all. The owner approves only the motif list (`assets/shapes/motifs.json`, Q5, approved
  on 20 Oct 2026); the thresholds are the integrator's engineering call, recorded below with their reasons.
- `thresholds.proposed.json`: WS-Bb's proposal for `thresholds.json`, from the day-6 run below. The integrator adopts it
  by renaming it (with any change) and recording the reasons under "Thresholds adopted". It parses under the gates' own
  schema (`scripts/lib/gates-raster.ts`), and with every gate on `report` it changes no result.
- `compile-cost.json` (WS-Bb step 8, later): each id's compile medians from `check:shapes:cost`.

## The first run (20 Oct 2026, at the P3 base)

- **G6.** Under the plan's values, 8.1% of the library fails (a), 2.6% fails (b)'s lower bound, none its upper bound,
  and 3.1% fails (c). No rule passes the 10% line, so the proposed rules are the plan's.
- **G8.** The library's nearest-neighbour similarity has its 95th percentile at 0.637, so `T` = 0.64 and a
  near-duplicate is 0.74 or more. The closest library pairs are tree and seasons (0.995), angle and vector (0.83), and
  rain and snow (0.82).
- **Motifs at T.** One library icon reaches a reference: vector_store against sandbox (0.68), which is not an agent
  by its label. The raster motif thresholds need the integrator's look before they gate.
- **The P2 six (reported).** raindrop draws two silhouettes (the cloud stands apart from the drop); ballot_box's
  check glyph is 11.25 units across its shorter side; seedling and leaf have no glyph or mark for G6 (d). None
  reaches `T`.

## The day-6 run (22 Oct 2026, on p3-Ba1)

WS-Bb ran `node --import tsx scripts/calibrate-raster-gates.ts` again on `wip/p3-Bb-specs`, after it merged `p3-Ba1`
and the integration branch at baa0567. It took 5.3 s for the 385 icons, at a load average of 3.1 on 4 shared CPUs.
No library icon and no P2 shape has changed, so every number is the first run's. Two G6 (d) messages changed wording
(9c5606b), and each motif now lists its 5 nearest icons.

**G6.** Under the plan's values, 8.1% of the library fails (a) (31 icons), 2.6% falls below (b)'s 0.15, none goes
above 0.55, and 3.1% fails (c). No rule passes the 10% line, so D6 keeps the plan's rules: one silhouette, coverage
0.15 to 0.55, at least 3 tonal levels and a 12-unit mark. The library's medians are 1 silhouette, coverage 0.27 and 4
levels.

**G8.** The 95th percentile of the library's nearest-neighbour similarity is 0.6373, so `T` = 0.64 and a near-duplicate
is 0.74 or more. 16 library icons reach `T`. Six are past 0.74: tree and seasons (0.99), angle and vector (0.83), rain
and snow (0.82). Each is one drawing used for two meanings.

**Motif margins.** The closest library icon to each motif's reference icons, the motif's own icons left out:

| Motif | References | Closest other icon | Similarity | Under `T`? |
|---|---|---|---|---|
| coin | none (the coin-stack detector only) | — | — | — |
| person | customer, team, mentor | profit (to team) | 0.607 | yes, by 0.033 |
| hex | function, transformer | fine_tune (a model, so allowed); then service | 0.475; 0.458 | yes |
| truck | line_haul, first_mile | queue (to line_haul) | 0.479 | yes |
| bot | environment, reflect, sandbox, swarm | vector_store (to sandbox); then world_model | 0.681; 0.503 | no; yes |

**The P2 six (reported).** As in the first run: raindrop draws two silhouettes, ballot_box's check is 11.25 units,
and seedling and leaf name no mark. None reaches `T`; the closest is ballot_box to compiler, at 0.49.

**The drafts on the tree (dry sketches, reported).**

| Draft | G6 (a)-(c) | G6 (d), the distinguishing part | G8 nearest | Motif | Clean bytes a state |
|---|---|---|---|---|---|
| person_medic (P) | 1 silhouette, coverage 0.27-0.28, 3-7 levels | the medic_cross, **11.25 units (under 12)** | query 0.42 | person, declared | 2,308 |
| person_chef (P) | 1 silhouette, coverage 0.22-0.23, 3-7 levels | the toque, 23.25 units | launch 0.33 | person, declared | 2,468 |
| process_step (3) | 1 silhouette, coverage 0.36, 3-7 levels | the panel, 37.5 units | poster 0.35 | none | 894 |

The medic's cross is the only G6 failure. WS-Ba draws all 12 props to at least 12 units on days 7-8 (its step 5), and
the Person v2 preview sheet asks the owner about prop scale.

**Planted controls.** check-shapes ran D6's controls on the same tree, and each failed as it should: a two-blob shape,
a 10% shape, a two-tone shape and a 10-unit mark under G6; a near-copy of a library icon, and a shape above `T` with no
`distinguish`, under G8; a coin stack that is not money, and a figure in a shape that is not a person, under the motif
check.

**What the integrator settles (call 10 of 21 Oct).**
1. *The raster motif thresholds.* WS-Bb proposes `T` (0.64) for all four. The closest non-person icon to the person
   references (profit, 0.61) sits under it. vector_store reaches the bot reference sandbox at 0.68, but a library icon
   is never checked, so it flags nothing. A P3 shape drawn like vector_store would also sit near vector_store under G8.
   Raising bot to 0.69 would clear vector_store, but it would also pass a real bot look-alike between 0.64 and 0.69.
2. *The structural detectors first.* The file sets the motif check as one gate. If the coin, figure and hex detectors
   should gate before the raster ones, the format needs one more field (for example `"mRaster": "report"`). WS-Bb adds
   it on request. Nothing changes while every gate reports.

## D31: what the geometry gates cost so far

These are check-shapes' own readouts (WS-Ba's blocks) on the same tree, at a load average of 3.5. G10 and G12 arrive
with `p3-Ba2`, so the D31 time caps (×2 of WS-Ba's measurements) are set on day 8, not here.

- **G9, warm medians:** seedling 3.31, leaf 3.74, ballot_box 0.08, hospital_bed 0.10, raindrop 0.06 and gavel
  0.05 ms; the stand figure 0.51 ms (D31 bound 10 ms). The registry takes 7.8 ms (bound 1.5 s).
- **G9, first run in the check-shapes process** (not a fresh process): leaf 15.75 and seedling 10.54 ms; the other
  four under 0.4 ms. The cold bound (40 ms) is measured by `check:shapes:cost`, which does not exist yet.
- **G13:** reported for kit 1 only (raindrop turns once).
- **Kit-2 compile, warm:** a three-knot lathe 1.76 ms, the stand figure with its prop 1.55 ms (ceiling 5 ms). The P2
  six compile cold in 6.0-13.4 ms (ceiling 25 ms).
- **check-shapes wall time:** 13.0 s, against 25 s in check:engine.

## Thresholds adopted

Not yet recorded (the integrator, by day 6).
