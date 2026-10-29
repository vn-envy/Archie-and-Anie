# P3 fast track: the quickest path to go-live (Thu 29 Oct 2026)

On 29 Oct the owner asked for "the quickest path to go live" and approved "everything that is due my review for this
session, so you move fast". This file is the plan from now on. Where it differs from `p3-explain-anything-plan.md`
(section 8.1's calendar) or `p3-p4-split-plan.md`, this file wins. Every gate's own rule still holds, unless this file
changes it below.

## 1. The owner's decisions, 29 Oct

1. **Blanket approval.** Every owner review or decision due in this session counts as approved, at the plan's
   recommended answer. That covers:
   - the picture batch sheets, once a batch passes the model check (2 below);
   - the synonym lists (`items.json`);
   - the redraw round R;
   - the integrator's adjudications (the head-noun rule of 23 Oct);
   - the open questions, at their recommended answers: Q2, Q3, Q5, Q16, Q18, Q19, Q8 and Q17;
   - the status-chip UX review and the before-on review;
   - the headline and strip copy.

   Q17's recommended answer stands: the headline stays "Show how it works." until scene lessons are on for every
   signed-in account.
2. **Blind naming is a model check only (replaces Q6 and Q20).**
   - **The panel.** Each batch is named by 5 fresh-context model helpers at 64 px and 5 others at 32 px. Each helper
     sees only that batch's renders, under neutral numbers in shuffled order, and never a label, a spec or a sheet.
   - **Hits.** A hit is the item's object as the head noun of the guess. A class word alone never hits. The
     integrator adjudicates.
   - **The bar.** Pass is D7's pooled 80% at 64 px and 60% at 32 px. The per-item floor is 2 of 5 at 64 px.
   - **Redraws.** A picture under the floor is redrawn once. If it fails again it is retired and keeps its library
     icon.
   - **No human cohorts are recruited.**
3. **The scene pilot is paused until P3 is live.**
   - On 25-29 Oct the container was reset, and the held-out film and its sealed answer were lost. They were never
     pushed, by design.
   - The commitment in this log (22 Oct) can no longer be opened, so that draw is void.
   - The pilot resumes after go-live with a new draw. P4's start moves back by the same amount.
4. **The export fixes.** The owner merges `fix/export-launch` (e19ccba) into develop for P1's last release.
5. **Template facts.** The owner reviews all 10 templates' facts. No paid science reviewer is engaged (Q21).

## 2. What no longer waits for a date

- **Merges into `claude/p3-explain-anything`** happen as soon as a stream is green and reviewed:
  - wave 1 (E, C, D, G) as soon as E and C clear their blocking items;
  - wave 2 (A, Ba's `p3-B0`, Bb's passed batches) as soon as `p3-B0` is tagged.

  The 4-6 Nov "no merges" rule protected P1 and the owner's time. P3's own branch never touches P1, so it no longer
  applies here. Nothing is ever pushed to `develop` or `main` by Claude.
- **Picture batches run back to back.** Each batch goes: draft, model check, one redraw, staged. A's "Index shape
  batch N" follows each passed batch.
- **The cutoff for pictures is Thu 5 Nov.** The final index commit takes every shape that has passed by then. Every
  other planned shape keeps its library icon, and the exit report lists them.
- **The rest of the tail:**
  1. A scores the fresh held-out third once, then runs `--exit`.
  2. F makes the final template build.
  3. `check:captions:browser` runs over the 10 templates.
  4. The 3-engine browser matrix runs by CI push (Q27).
  5. The integrator writes the exit report.

## 3. The go-live sequence (dates are targets)

| When | What | Who |
|---|---|---|
| now - Fri 6 Nov | Finish every stream; waves 1-3 on the P3 branch; picture cutoff Thu 5 Nov; every automated gate green; exit report drafted | builders, integrator |
| by Tue 3 Nov | P1's last release lands on develop, with `fix/export-launch` | owner |
| once P1's release is on develop | P2's P1 sync: develop merged into `claude/kind-dijkstra-h8zoyu`, then forward into P3; the full 8.4 checklist; the WebKit and Firefox runs for P2 and P3 by CI push | integrator |
| about Wed 4 Nov | The fact review of all 10 templates (about 1.5 h, one sheet) | owner |
| from Mon 9 Nov (after the freeze) | Merge P2, then P3 behind it, into develop; staging deploys; staging smoke (P2 exit 8 (b) and P3); a 12-hour soak at `EXPLAIN=staff` (`ADMIN_EMAILS` set on staging) | owner merges; integrator runs the smoke |
| about Tue 10 Nov | Production release with P2 and P3 at `EXPLAIN=staff` (dark) | owner |
| about Thu 12 Nov | The exit PR (plan 8.7): `EXPLAIN=on`, the strip copy, the check-pricing lines | owner merges |

The plan's date was Fri 18 Dec, so this is about five weeks sooner.

**What only the owner can do:**
- every merge into develop or main, and every deploy;
- confirm the account is on Workers Paid;
- the template fact review;
- the H.264 export run on their own machine (15 min), or waive it for the CI matrix;
- set `ADMIN_EMAILS` on the staging Worker.

## 4. The risks this accepts

- **Weaker evidence for the pictures.** The model check stands in for human blind naming. Some pictures that people
  would misread may ship, and the exit report says so.
- **Fewer new pictures may ship.** Any shape not passed by Thu 5 Nov stays a library icon.
- **No outside science reviewer for the templates.**
- **P4 starts later.** The pilot's verdict moves past go-live.
- **Usage limits are now the pace-setter.** Builders run at most 5 at a time, and none starts between 23:00 and
  03:00 UTC.
