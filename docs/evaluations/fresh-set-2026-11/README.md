# Fresh set (P3 exit 1: "the held-out third scored once")

The fresh set is the test that P3's resolver tuning never sees (docs/strategy/p3-explain-anything-plan.md D2, D3 and
Appendix B; WS-A steps 0, 1 and 9). It shows whether the gain on the founder set carries over to new topics. This
README holds no row, no list and no total of the set, and every builder may read it.

## Who may read what

No builder opens any of these: not WS-A's tuner, not WS-B's sidecar and spec authors, not WS-F's template authors
(plan section 0). The integrator and the owner may.
- The 25 held-out rows of `scripts/fixtures/resolver/founder77.json`.
- Any row of `scripts/fixtures/resolver/fresh-p3.json`, the dev rows included. The tuner sees the fresh dev cases only
  through `check-resolver --dev-only` output. That output names an open or failing dev case by its id only, and says
  whether it is open. It prints no label, description, list or pick, with or without `--verbose`. Until 23 Oct it also
  printed the label and pick (the integrator log, 23 Oct morning call 3). check-resolver's leak row now fails if a
  fresh-p3 label is in a run's output, and an uncaught failure whose message holds one is withheld. The tuner's run
  (`--dev-only`) looks for the dev labels only, so the row can tell the tuner nothing about the held-out labels. The
  integrator's run looks for all 60. A canary written to stdout and stderr proves the row reads the run's real output.
  The row has blind spots. The match is case-sensitive and whole-word. A label that is also another set's text, or a
  word of `check-resolver.ts`, is caught only next to its case id.
- `docs/evaluations/founder-set-2026-11/p3-exposures.md`, the integrator's record of exposures. It names held-out case
  ids, and WS-A step 6 adds the picks of failing held-out cases to it.
- The integrator's review sheets and drafts, which show held-out rows. They are kept out of the repo, as the plan's
  `outputs/p3-review/` sheets are.
- The branches and commits that hold them: `wip/p3-A-freeze`, and the first cut of `wip/p3-int-drafts` (2f43189 to
  00c55ee), which no branch merges.

## The set

- **Set:** `scripts/fixtures/resolver/fresh-p3.json`, the integrator's file (plan 8.3). It is drafted on the
  integrator's branch `wip/p3-A-freeze` and reaches `claude/p3-explain-anything` only with the freeze commit (step 2
  below), so no builder branch holds it before then.
- **State:** drafted on 20 Oct 2026. The owner approved it as drafted on 22 Oct 2026, and it was frozen in "Freeze
  the P3 fresh set before tuning" (109fa14), with `reviewedBy` filled. The integrator wrote `baseline.json` in 22d1af0,
  from a `--dev-only --fresh-baseline` run on the frozen resolver (no held-out case resolved). WS-A's own run of it
  (dec6c76) gave the same bytes. check-resolver pins its SHA-256 (`FRESH_BASELINE_SHA256`).
- **Owner review:** the integrator's sheet (sent day 3, due day 5).
- **60 concepts,** 6 from each of the 10 Appendix B topics, in that order: a dental check-up and filling; matching a
  donated organ to a patient; a city council passing a budget; issuing a passport; a food truck serving lunch; making
  wine from grapes; releasing a music album; making a short film; a butterfly's life cycle; how a hurricane forms.
- **New topics.** None is a founder example, a template or one of the 41 topics of `docs/evaluations/lesson-2026-10-20`.
  The nearest lesson topics (kidneys, blood donation, rain, tides) are other processes, and their lesson text was not
  read. No label repeats a founder label.
- **Case shape:** founder77's: `id` (p01-p60), `source` (`fresh-p3`), `example`, `label`, `description`, `domain`,
  `role`, `accept`, `prohibit`, `split` (`dev` or `heldout`). Domains use the resolver's own values, as founder77 does.
- **Lists:** as in founder77. `accept` and `prohibit` may name `shape:<name>` from `spec-list.json` (D4).
- **Written** by the integrator on 20 Oct 2026, from the concept text, the 385-entry catalogue and the approved
  spec-list names only. No case has been resolved, and no resolver output was looked at.

## The split

A case is held out when its 1-based index is divisible by 3: p03, p06, p09, ..., p60 (20 cases). The other 40 are dev.

## Protocol

1. **Review** (day 3 → day 5). If the owner has not answered by day 6, the integrator's review is final (D3).
2. **Freeze** (day 6). The commit "Freeze the P3 fresh set before tuning", on the integrator's branch
   `wip/p3-A-freeze`, sets `reviewedBy` and adds `baseline.json` here (profile 2, dev aggregates only). It is merged
   into `claude/p3-explain-anything` on its own, as a fixture-only mini-merge, and every later tuning or index commit
   descends from it (8.4 step 8).
3. **Gate.** Fresh dev, during the build: a ratchet (the integrator's call 2 of 21 Oct, in
   `docs/strategy/p3-integrator-log.md`). The dev cases open at the freeze are listed in `baseline.json` and in
   check-resolver's `FRESH_DEV_OPEN`. No other case may be prohibited or wrong-exact, and the commit that fixes an open
   case closes it there. `--exit` requires 0 prohibited and 0 wrong-exact. The held-out third is never resolved before
   `--score-fresh-heldout` (WS-A step 9: after the final index commit, every round-2 retirement and the last tuning
   commit). It is then gated against its own first score.
4. **Exit** (`--exit`). The dev and held-out generic shares are reported against D2's expectation of at most 35% each.

## Owner notes after the freeze

None. Notes that arrive after the freeze are recorded here and not applied (D3).
