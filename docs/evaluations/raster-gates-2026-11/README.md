# Raster gates: calibration

The G6 and G8 raster gates and the motif check (docs/strategy/p3-explain-anything-plan.md, D6, 3.11 and Q25) are
calibrated here, over the 385 library icons and the six P2 shapes, before they gate batch 1.

**Status: adopted on 23 Oct 2026** (the integrator's call 3 of 22 Oct). `thresholds.json` is the day-6 proposal,
renamed, with G8 set to gate (below). G8 and the structural motif check (`M`) gate P3 ids; G6 and the raster motif
check (`Mr`) report until the engine-mask run of days 10-12. check-shapes runs every gate and its planted controls and
reports the P2 six.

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
- `thresholds.json`: what is adopted. Without it, the gates would read the plan's G6 rules and the proposed `T` from
  `calibration.json`, and report only.

  ```json
  {"status": {"G6": "report", "G8": "gate", "M": "gate", "Mr": "report"}, "g6ReportOnly": [1, 2, 3, 4, 5, 6, 7, "R"],
   "g6": {"components": 1, "coverage": [0.15, 0.55], "levels": 3, "mark": 12}, "T": 0.64,
   "motifs": {"person": 0.64, "hex": 0.64, "truck": 0.64, "bot": 0.64},
   "nearNeighbours": [{"motif": "bot", "icon": "vector_store", "reference": "sandbox", "sim": 0.681, "reason": "…"}]}
  ```

  `status` sets each gate on its own: `report` or `gate`. The motif check is two gates, as integrator call 10 has it
  ("the motif check gates on the structural detectors first"): `M` for a flag from a structural detector (a figure, a
  coin stack, a hex prism) and `Mr` for a flag from raster similarity alone. `Mr` reports when the file leaves it out,
  and the schema refuses `Mr` at `gate` while `M` reports. G6 gates only once the engine mask run of days 10-12 agrees
  (D6); `g6ReportOnly` lists the batches (`1` to `7`, or `"R"`) whose run disagreed or did not happen, and G6 only
  reports for their ids while it gates the rest. Until that run, call 10 lists every batch there, so G6 reports even if
  its status is set to `gate` by mistake. A P3 id's batch is the batch that approved it in
  `assets/shapes/approvals.json`; a draft counts in the batch of its folder, `drafts/<N>/`, which follows
  `spec-list.json`'s batches (the preview's two figures are in `drafts/2/`). `motifs` sets a threshold for a
  raster-detected motif (`truck`, `bot`, and the reference icons of `person` and `hex`); a motif left out uses `T`.
  `assets/shapes/motifs.json` carries no thresholds, so this file decides them all. `nearNeighbours` records each
  library icon that reaches a raster motif's reference at or above the threshold without being that motif; check-shapes
  fails an entry that no longer measures as recorded (to 3 places), falls under its threshold, or names one of the
  motif's own references. The owner approves only the motif list (`assets/shapes/motifs.json`, Q5, approved on 20 Oct
  2026); the thresholds are the integrator's engineering call, recorded below with their reasons.
- `thresholds.proposed.json` (gone): WS-Bb's day-6 proposal. It was renamed to `thresholds.json` on 23 Oct, so its
  history follows the file.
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
| process_step (3) | 1 silhouette, coverage 0.36, 3-7 levels | the panel, 45.75 units (30 x 26 since the fix pass; 37.5 at 24 x 20) | poster 0.34 | none | 893 |

The medic's cross is the only G6 failure. WS-Ba draws all 12 props to at least 12 units on days 7-8 (its step 5), and
the Person v2 preview sheet asks the owner about prop scale.

**Planted controls.** check-shapes ran D6's controls on the same tree, and each failed as it should: a two-blob shape,
a 10% shape, a two-tone shape and a 10-unit mark under G6; a near-copy of a library icon, and a shape above `T` with no
`distinguish`, under G8; a coin stack that is not money, and a figure in a shape that is not a person, under the motif
check.

**What call 10 of 21 Oct decided, and what it leaves to the integrator.**
1. *The structural detectors first: decided.* Call 10 says "the motif check gates on the structural detectors first".
   The first version of this report asked the integrator for it again, and its proposal set the whole motif check to
   `report`, which could not express the call. The fix pass of 22 Oct split the check into `M` (structural) and `Mr`
   (raster) in the file's format, with planted controls in check-shapes: a coin stack flags under `M`, a sandbox
   look-alike under `Mr`, a file that gates `M` and leaves `Mr` out blocks a structural flag and only reports a raster
   one, and `Mr` at `gate` with `M` at `report` is refused. The proposal now sets `M` to `gate` and `Mr` to `report`.
2. *The raster motif thresholds: the integrator's, with the day-6 calibration.* WS-Bb proposes `T` (0.64) for all
   four. The closest non-person icon to the person references (profit, 0.61) sits under it. vector_store reaches the
   bot reference sandbox at 0.68, but a library icon is never checked, so it flags nothing. A P3 shape drawn like
   vector_store would also sit near vector_store under G8. Raising bot to 0.69 would clear vector_store, but it would
   also pass a real bot look-alike between 0.64 and 0.69. While `Mr` reports, the choice changes no result.
3. *G6's batches.* Call 10 keeps G6 at `report` with its batches listed in `g6ReportOnly` until the engine mask run
   agrees. The proposal lists all of them (1 to 7 and R); the first version listed none.

## D31: what the geometry gates cost so far

These are check-shapes' own readouts (WS-Ba's blocks). G10 and G12 arrive with `p3-Ba2`, so the D31 time caps (×2 of
WS-Ba's measurements) are set on day 8, not here. One run's numbers swing too much to set a cap from, so the fix pass
of 22 Oct ran check-shapes three times in a row (18:56 to 19:01 UTC, load averages 2.0, 5.6 and 5.8 on 4 shared CPUs)
and gives the median of the three runs' warm medians, with the range. The first version gave one run at load 3.5.

- **G9, warm medians:** seedling 8.13 (3.40-10.30), leaf 4.34 (4.05-5.83), ballot_box 0.08 (0.07-0.13), hospital_bed
  0.13 (0.10-0.16), raindrop 0.07 (0.07-0.10) and gavel 0.03 (0.03-0.04) ms; the stand figure 0.71 (0.55-0.73) ms
  (D31 bound 10 ms). The registry takes 13.6 ms (8.5-17.0; bound 1.5 s). The first run of this report had the stand
  figure at 0.51 and the seedling at 3.31, and a review measured the stand figure at 0.54-2.22 ms at loads of 1.3-3.3,
  so a cap of ×2 on any single run's figure would fail some runs. In the third run the seedling (a P2 shape, reported
  only) went over the 10 ms bound, at 10.30 ms.
- **G9, first run in the check-shapes process** (not a fresh process): leaf 15.75 and seedling 10.54 ms; the other
  four under 0.4 ms. The cold bound (40 ms) is measured by `check:shapes:cost`, which does not exist yet.
- **G13:** reported for kit 1 only (raindrop turns once).
- **Kit-2 compile, warm:** a three-knot lathe 1.72 ms (1.44-1.99), the stand figure with its prop 1.83 ms (1.74-3.43;
  ceiling 5 ms). The P2 six compile cold in 6.1-21.6 ms over the three runs (ceiling 25 ms).
- **check-shapes wall time:** 11.5, 14.7 and 14.9 s, against 25 s in check:engine.

## Thresholds adopted

Adopted on 23 Oct 2026 by WS-Bb, on the integrator's call 3 of 22 Oct ("The integrator's calls on Bb's asks" in
`docs/strategy/p3-integrator-log.md`), with check-shapes green on the same tree:

| Gate | Adopted | Why |
|---|---|---|
| G6 | `report`, every batch (1-7 and R) in `g6ReportOnly` | Call 10 of 21 Oct and call 3: G6 reports until the engine-mask run of days 10-12 agrees (D6). The rules are the plan's: no rule fails more than 10% of the library. |
| G8 | `gate`, `T` = 0.64 | D6 has G8 gate once `T` is recorded, and call 3 records it. The proposal left G8 at `report` because call 10 did not settle it; the builder's task for 23 Oct lists G8 among the gates batches 1 and 2 pass. **The integrator confirms this one line**; no draft on the tree reaches `T`, so the choice changes no result today. |
| M | `gate` | Call 10: the motif check gates on the structural detectors first (a figure, a coin stack, a hex prism). |
| Mr | `report` | Call 3: the raster similarity reports until the engine-mask run. The schema refuses `Mr` at `gate` while `M` reports. |
| motifs | `T` (0.64) for person, hex, truck and bot | The calibration's margins: the closest other icon to the person references is profit at 0.607, to hex fine_tune at 0.475 (a model, so allowed), to truck queue at 0.479. |
| bot | 0.64, with vector_store recorded | vector_store reaches the bot reference sandbox at 0.681. It is a library icon, never checked, so it flags nothing. Raising bot to 0.69 would clear it, but would also pass a real bot look-alike between 0.64 and 0.69. It is kept in `nearNeighbours` as a record: check-shapes re-measures it, and fails if it drifts or drops under 0.64. The list does not feed G8. G8 sees vector_store anyway, as one of the library icons it compares every draft with. |

### What G6 does not catch (the review of batches 1 and 2, 23 Oct)

None of the 12 drawn drafts fails G6, which is right by its rules. Three weaknesses showed anyway. They are for the
engine-mask run of days 10-12, before G6 gates:

- **(c) is judged at 32 and 64 px only.** dendritic_cell in the light state has 2 tonal levels at 24 px (reported, not
  judged) and exactly 3 at 32 px: a near-white star with a thin outline. o2_molecule also has 2 levels at 24 px.
- **(d) measures the shorter side of the mark's bounding box.** A thin part that runs on a diagonal passes: the
  order_ticket's writing lines are about 5 units thick on screen (about 1 px at 24 px), but their box is 20.25 units
  across.
- **(d) measures geometry only.** A mark that loses its contrast in an ink state still passes. The medic's cross
  passes at 12.25 units, but in ink it all but goes at 24 and 32 px: taking the prop away changes 3 pixels at 24 px
  and 5 at 32 px in mono-light (the largest lightness change 0.20 and 0.26).
