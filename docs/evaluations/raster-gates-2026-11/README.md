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
    catalogue group match the motif's `allowed`;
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

## Thresholds adopted

Not yet recorded (the integrator, by day 6).
