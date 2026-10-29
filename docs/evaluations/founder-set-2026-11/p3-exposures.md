# P3 held-out exposures

**Integrator and owner only. No builder opens this file** (plan section 0): it names held-out case ids, and WS-A
step 6 adds the picks of failing held-out cases. The files builders do not open are listed in
`docs/evaluations/fresh-set-2026-11/README.md`, "Who may read what".

Every way held-out content reaches anyone during P3 is listed here, so that the founder floor and the fresh held-out
score are read with all of it in view (docs/strategy/p3-explain-anything-plan.md section 0, D3, D4, WS-A steps 0 and
6). P2's exposures (README.md, "Held-out exposures accepted and recorded", items 1 to 11) still stand and are not
repeated. This file is the integrator's (plan 8.3). Until a WS-A step 6 entry, it names case ids and words already in
the plan or the README, and no list or pick that is not already in them.

**Who may read what.**
- The 25 held-out rows of `scripts/fixtures/resolver/founder77.json` and every row of
  `scripts/fixtures/resolver/fresh-p3.json`: the integrator and the owner only.
- No builder opens them: not WS-A's tuner, not WS-B's sidecar and spec authors, not WS-F's template authors. The tuner
  runs `check-resolver --dev-only`.
- The same holds for this file, and for the integrator's review sheets and drafts, which show those rows. These are
  kept out of the repo, in `scratchpad/p3-review/` (the stand-in for the plan's `outputs/p3-review/`):
  `review-fresh-p3.md`, `review-founder77-amend.md`, `founder77-amend.json` and `founder77-amend.diff`. The fresh set
  itself is on `wip/p3-A-freeze` until the freeze commit's mini-merge, and the first cut of `wip/p3-int-drafts`
  (2f43189 to 00c55ee), which held all of them, is never merged.

## Recorded on 20 Oct 2026, by the integrator (WS-A step 0)

**Exposures that existed before the P3 drafts.**
1. **f03 is named, with its label, its pick and its prohibit list.**
   - p2-exit-report.md:45, :88, :123-124 and :527 ("Water from roots", drawn as well with status needs-review).
   - README.md:76-77, and :424-437, which also quote its description, its shortlist and its prohibit list.
   - The P3 plan: section 1 (:175), D2 (:217), WS-A step 0 (:1073), Q2 (:2462) and Appendix E (:2897).
   - f06 Calvin cycle and its feedback_loop pick are named at the plan's :176, :1121, :1124 and :2898, and at
     README.md:442-443.
2. **An earlier draft of the P3 plan seeded the craft file and root_system from f03.** The draft's craft-file row C07
   and Appendix A's root_system row came from f03. Review B5 removed both (plan section 13, :3049): C07 now comes from
   the dev case f07, root_system from the photosynthesis template, and WS-A step 4.1 names no held-out case. Any
   `shape:` accept on f03 is the integrator's, in the amendment (item 6).
3. **The plan's word lists match held-out text.** The integrator scanned the plan's lists against the 25 held-out
   labels and descriptions; the scan printed ids and the plan's words only.
   - Role rows (3.12): waiter (f24), cook and line cook (f27), doctor (f33), patient (f33, f36), investor and angel
     (f48), investor (f51).
   - D5: the patient care words (f36), the consumers guest (f30) and viewer (f66), and the organisation noun company
     (f51).
   - Aliases (WS-A 4.11): antibodies (f57). The water rule: water (f03, f09, f12, f15) and ocean (f09).

   Most of these were already P2's items 6 to 8. New in P3: the official row's waiter, the investor row's angel and
   the patient care words. The tuner implements these rows as the plan writes them and adds no held-out word.
4. **The spec list overlaps held-out concepts.** Appendix A (approved as Q28) draws its specs from the judged pack
   and the 10 templates, which are the founder's 10 examples, so planned shapes exist for several held-out concepts.
   Appendix A names no held-out case as a source. Spec and sidecar authors see the names and the dev cases, never a
   held-out list.
5. **The five exit-3 sketches carry held-out labels.** Appendix D's sketches
   (`scratchpad/p3map-structure-tools/probe/fixtures.mts`) take their concept labels, roles and domains from
   founder77, and 12 of those concepts are held-out cases: f09, f12 and f15 (water cycle), f18 and f21 (bill to law),
   f24, f27 and f30 (restaurant), f33 and f36 (hospital), f48 and f51 (fundraising). The sketches carry no accept or
   prohibit list. WS-C copies them into `scripts/fixtures/layouts/*.ir` with an explicit `icon=` on every concept
   (WS-C step 1), and the WS-F templates reproduce them with an explicit `icon=` or `shape=@<name>` (D19), so every
   P3 builder sees these labels, and the owner's layouts sheet repeats them. Those `icon=` and `shape=` choices are
   WS-C's and WS-F's, made without the held-out lists. This extends P2's item 4, which covered the water cycle's
   three.

**The integrator's own reading.**
6. **The founder77 amendment (D4).** To write it, the integrator read all 80 founder77 rows on 20 Oct 2026, the 25
   held-out ones included: label, description, domain, role, accept and prohibit. It worked from the concept text and
   the spec-list names only. No case was resolved, and no resolver output for any case was looked at. The held-out
   shape entries are in the review drafts named above. Once the amendment lands, they are part of founder77.json's
   held-out rows, which builders do not open.
7. **The fresh set (D3).** The integrator wrote all 60 rows of fresh-p3.json, the 20 held-out ones included, and the
   owner sees them all on the review sheet. The integrator never tunes the resolver and never indexes a shape (plan
   section 0). No fresh case has been resolved.
   - p12 (held out) is close to one concept of the 20 Oct live run (`docs/evaluations/lesson-2026-10-20/results.json`),
     which the tuner has seen. The lesson text was not read when the set was written. The owner's sheet names the
     concept, and the owner may swap p12 at the review. If it stays, the fresh held-out score is read with this in
     view.
8. **This record.** To write it, the integrator re-read README.md's exposures, the plan's held-out mentions (item 1)
   and the held-out rows (item 3), and matched the sketch labels against founder77's labels (item 5, ids only).

## Later exposures

WS-A step 6 adds an entry here for every `--reveal-heldout` run after an "Index shape batch N" commit: the date, the
batch, the case ids, the picks and who saw them. Any shape the integrator names to the tuner is recorded the same way.

None yet.

## Recorded on 22 Oct 2026, by the integrator

1. **WS-Bb's recursive grep, 11:14:47 UTC** (disclosed in `docs/evaluations/blind-naming-2026-11/batch-plan.md`,
   "Sources and discipline", on `wip/p3-Bb-specs`).
   - **What happened.** `grep -rln -E "pallet|dining_table"` ran over the worktree. It read every `.json`, `.ts` and
     `.md` file, among them founder77.json, fresh-p3.json, the heldout-final files, traps.json and
     profile1-snapshot.json.
   - **What reached the builder.** Only 8 file names, none of them held-out files. The pipe's filter hid any match in
     a path naming founder77, fresh-p3 or heldout. No line was printed.
   - **What it reveals.** One negative signal: no held-out case names "pallet" or "dining_table". The integrator's own
     count, made for the Q-V3 swap, shows the same for `shape:pallet`.
   - **Effect.** None on any gate. Pallet leaves the spec list, and dining_table is not authored from it.
2. **Plain check:engine on 22 Oct.** The first-wave builders, and Bb's fix pass, ran plain check:engine. Its default
   check-resolver printed P2's trap held-out aggregate line: 22 cases, counts only, no id or text.
   - Those traps were scored at P2's exit, and no founder77 or fresh-p3 row or aggregate was printed.
   - Builders now use `p3-tools/check-engine-dev.sh`. The P3 default mode, merged at 87c5211, prints the founder
     held-out floor as pass or fail only.
3. **The integrator read held-out files, as allowed.** It counted `shape:pallet` and `shape:crate` in founder77,
   fresh-p3, traps, traps-p3 and the heldout-final files (counts only) for the Q-V3 swap. It also ran check-resolver
   in default mode to verify 22d1af0.
4. **WS-A's verbose fresh dev listing, 22 Oct.**
   - From 473587d (carry item 4.1) to the fix pass, `check-resolver --dev-only --verbose` printed each fresh-p3 dev
     case's description and lists, so the tuner saw the 40 fresh dev rows. Section 0 lets no builder open any
     fresh-p3 row.
   - No held-out row was printed: `--dev-only` never resolves the held-out third.
   - The fix pass (2636267 onward) removed the listing. It deleted the 35 scratch logs that held the rows, unread.
   - **Effect.** The fresh dev ratchet stands; no dev pick changed in the fix pass. The tuner's later carry items are
     judged knowing this. The held-out third is untouched, and is scored once at step 9.

## Recorded on 23 Oct 2026, by the integrator

5. **A correction to entry 2 (22 Oct).** Entry 2 said the plain check:engine runs printed no founder77 aggregate.
   That is wrong for every run before 87c5211.
   - WS-Ba's first session (22 Oct, 10:32 UTC) kept its log. The check-resolver of that time printed the founder
     set's held-out-third line: counts of prohibited, wrong-exact, exact and acceptable picks over the 25 held-out
     cases, and that all 25 picks were byte-identical to the first score. No case id or text was printed.
   - The other first-wave runs of the same command printed the same line, whether or not their logs survive.
   - **Effect.** None. The same line is already in `docs/strategy/p2-exit-report.md:98`, a committed file every
     builder can read. The floor stays a pass or fail gate against its frozen first score.
6. **Fresh dev rows through `p3-tools/check-engine-dev.sh`, 22 Oct 18:14 UTC to 23 Oct 06:55 UTC.**
   - **What happened.** The P3 check-resolver (a81e600, merged at 87c5211) names each fresh dev case that is
     prohibited or wrong-exact, with its id, its label and its pick (`scripts/check-resolver.ts:665`). It does so in
     `--dev-only` mode too, so the builders' wrapper printed those lines.
   - **What reached whom.** 9 fresh dev cases: the 2 prohibited and 7 wrong-exact cases open at the freeze. Their ids
     were already listed in `docs/evaluations/fresh-set-2026-11/baseline.json`. The labels and picks reached every
     builder and reviewer who ran the wrapper since 87c5211: WS-A, Ba, Bb, C, D, E, F and G. A reviewer of WS-Ba's
     work found it.
   - **What did not.** No held-out case of either set. `--dev-only` never resolves the fresh held-out third, and a
     founder held-out case is named only with `--reveal-heldout`.
   - **Fixed.** At 06:55 on 23 Oct the wrapper started keeping the case id and withholding the label and the pick.
     71 scratch logs that held the lines were redacted in place. WS-A's next pass makes check-resolver itself print
     the id only.
   - **Effect.** The fresh dev ratchet stands. The tuner had already seen all 40 fresh dev rows (entry 4). Spec and
     template authors now know 9 fresh dev concepts by name, so any later spec or template that names one of those
     concepts is read knowing this. The fresh held-out third is untouched, and is scored once at step 9.
7. **WS-A's commit 694badc (carry item 4.6), pushed on `wip/p3-A-resolver`.** Its message names one fresh dev case
   with its label and pick. The tuner wrote it while the verbose listing of entry 4 was live. It reaches the
   integration branch's history at WS-A's merge. Pushed history is not rewritten. The case is one of the 40 fresh dev
   cases; no held-out case is named.

## Recorded on 25 Oct 2026, by the integrator

8. **Two recursive searches by WS-Bb, 25 Oct, before 12:00 UTC (disclosed in `batch-plan.md` at 400d407).**
   - **What happened.**
     - `grep -rn -l '123 B' docs assets scripts` read every file under those folders, held-out files included.
     - A second grep for `nameIt` or `hit64` read the `.ts`, `.mjs` and `.md` files under scripts, lib, .claude and
       docs/evaluations. That included the `.md` files of the founder-set folder, but no `.json` file.
   - **What reached the builder.** One file name (the integrator log), and six matching lines from dev files
     (`scripts/shape-sheet.ts`, the shape-author skill, `batch-plan.md` and plan section 3.17). No line of any held-out
     file was printed. The only thing learned is that no held-out file contains those strings.
   - **Effect.** None on any gate. Nothing in the pass's briefs, sidecars, lists or drawings comes from either search.
     WS-Bb's rule stands: search only named dev paths, or exclude the held-out files by name.
