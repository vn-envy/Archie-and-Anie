# P3 integrator log

The integrator's engineering calls during P3 (plan section 10, "engineering calls the integrator owns"), in the order
they were made. Each names the plan section it settles or amends. Owner decisions are in plan section 10; this file
holds only calls that need no owner answer.

## Wave 0 (days 0-2, built 20 Oct 2026)

What landed: WS-0 merged at 3f4a78b (WS-0b at c1a25f2, WS-0a at 3ca9fe0). Streams pushed, each reviewed and its
blocking items fixed: `wip/p3-E-platform` accabc5, `wip/p3-Ba-kit` 127b1db (local tag `p3-Ba1`), `wip/p3-Bb-specs`
a460678, `wip/p3-A-resolver` a81e600. The integrator's drafts are on `wip/p3-int-drafts` da8268c (the owner approved
the force-update that replaced the first cut, whose held-out content sat in builder-readable files); the fresh set is on
`wip/p3-A-freeze` c27c716. Owner reviews out: the fresh set, the founder77 amendment and `expected.json`, due 28 Oct.

### Calls made on 21 Oct 2026

1. **traps-p3 under profile 1 (D2, WS-A step 2).** Profile 1 is frozen by its snapshot and draws all 15 live picks, so
   "0 prohibited under both profiles" cannot hold for it. The gate is 0 prohibited under profile 2 only; profile 1's
   prohibited set is pinned as drawn (`TRAPS_P3_P1`), and any change in either direction fails. The plan text is
   corrected here, not in place.
2. **The fresh dev gate during the build (D3).** Every default run gates fresh dev as a ratchet: no case open at the
   freeze baseline may get worse, and no closed case may reopen (`FRESH_DEV_OPEN` set at the pin commit after the
   freeze mini-merge). `--exit` still requires 0 prohibited and 0 wrong-exact. A literal 0/0 on every run would turn
   check:engine red for every stream until WS-A's carry items land.
3. **The figure's `on` field (3.10, before `p3-B0`).** Kept. spec.ts part 2 accepts it and the stand previews use it;
   removing it after the freeze would not be additive. 3.10's interface gains it.
4. **Kit-2 lathe creases (D32).** Accepted as Ba's seventh deviation: a corner's crease is the upper band's own lower
   edge, not a separate P9 ring. The visual result is the same and it saves a part.
5. **Tube ends sunk into their host (D31, G9 and G10).** No G9 exemption. A kit-2 tube must end seated on its host's
   surface, flush within G10's tolerance (a rim on a round host at sqrt(R^2 - a^2)), never sunk. G9 stays strict.
   The P2 seedling, whose stem sits 0.5 inside its seed and fails G9 as a cycle, is kit 1 and frozen: it is reported,
   not gated, and recorded here as a known defect.
6. **viewProblem and the v2 schema against their per-copy cap (section 7).** Measured on WS-0 + E: +1,181 B in rsc and
   +1,200 B in ssr against a 1 KiB cap per copy. The item's cap becomes 1.25 KiB per copy, taken from the item with
   the most measured slack (WS-E names it in the ledger commit); the total T (42 KiB) does not change. No code is
   trimmed for it.
7. **`artIdsOf` returning shape ids (WS-E steps 4-5).** WS-E may change the three assertions that expect library ids
   only (`scripts/check-explain.ts:355`, `scripts/check-explain-render.ts:144` and `:333`) in its art-route hand-off
   commit, so that each also accepts a `cs_` id. WS-D reviews the two check-explain-render lines.
8. **Q13 outcome.** Measured with gate (e)'s own method: P3 lands at +17.2 KiB over 8a68dbc with the importer's SSR
   guard (+2.2 KiB with the ASSETS option), inside P2's approved +60 KiB. Nothing is raised; the re-base the owner
   approved (Q13) is applied as a re-base only, with the itemised 42 KiB ledger. Without the guard it would be +93.8
   KiB, so the guard (WS-0a's importer SSR guard, confirmed on the merged tree) is mandatory.
9. **Q7 outcome.** D10's substitution stands. For the record, the fallback (a separate narrated player) measured
   +0.75 KiB, not the "up to 17 KiB" the plan estimated, because gzip shares the near-copy inside each chunk.
10. **Raster gates and motifs (D6, D31; due day 6).** G6 stays report-only, and its batches are listed in
    `g6ReportOnly`, until the engine-mask run of days 10-12 agrees. The motif check gates on the structural detectors
    first. The raster motif threshold of 0.64 and the `sandbox` reference matching `vector_store` at 0.68 are settled
    in `docs/evaluations/raster-gates-2026-11/thresholds.json` with the day-6 calibration, not before.

### Scheduling

Wave 0 ran ahead of the plan's calendar: days 0-2 were built on 20 Oct, and day 3 is Mon 26 Oct. Owner reviews keep
their dates. The day-3 build wave waits until the account's weekly usage reset (22 Oct 06:00 UTC), so that the 22 Oct
daily explainer run (00:17 UTC) keeps its headroom; this moves nothing on the plan's calendar.

## The owner's direction decision, 21 Oct 2026

**The test.** On 21 Oct the daily explainer session made the day's topic twice: with the marketing kit, and end to end
with the product (`scripts/daily-product.ts` on `wip/p3-daily-test` at d6c75fd: the live lesson pipeline on Claude
Haiku 5.5, then the studio's own exporters, no hand edits). The topic was "How a volcano's lava fountain works". The
product drew 10 components in a left-to-right chain, 3 of them generic cards and 4 needs-review (a gas piston for
dissolved gases, a flood for magma rising), in a 37.8 s story; the kit drew the volcano itself in 5:08 and 2:25 cuts.
The owner liked the kit's version and found the product's "a non-meaning workflow" for a volcano. The export also
showed defects: in 9:16 the diagram is a thin strip with unreadable labels, a caption card is cut off at the left edge,
the end card's logo overlaps the last caption, the sound is -24.9 LUFS (the kit's is -14.4), and the badge shows the web
address. The record is the product run's README (scratchpad copy `p3/daily-product-2026-10-21.md`).

**The decision: split by topic.** P3's layouts stay for human processes (restaurants, hospitals, laws, fundraising),
where a diagram carries meaning. Physical "how it works" topics (volcanoes, weather, the body, machines) get a scene
instead: the explainers engine (P4, the kit as a product engine) comes forward, with an early "lesson to scene" pilot.
P3 and P4 are re-planned before the next P3 wave; the scheduled day-3 wave is cancelled until then. The 15 answers of
20 Oct stand except where the re-plan names one to ask again.

### The split plan, 21 Oct 2026

`docs/strategy/p3-p4-split-plan.md` (from three read-only maps, revised after two reviews that raised 10 blocking items)
and its owner brief `docs/strategy/p3-p4-owner-brief.md`. In short: a word-list router (`lessonSide`, no model call)
suggests diagram or scene and the user decides; P3 keeps its approved scope for human processes; a scene pilot runs
26 Oct to 13 Nov outside the product tree if Q31 is yes; three video fixes go to P1 before the 5 Nov launch if Q32 is
yes. Q29 to Q32 are due Fri 23 Oct; Q33 on 13 Nov; Q17 is asked again on 9 Dec; Q34 only if the pilot passes.
