# P2 exit report: Explain foundation

The integrator wrote this report on 19 Oct 2026, updated it the same day after the founder's exit-1 decision and the
WS-A merge, and again on 20 Oct after the live lesson eval. It covers phase P2 of `scratchpad/plan/phase-plan.md` (lines 301-336), built to
`docs/strategy/p2-explain-foundation-plan.md` ("the plan"). For each of the 8 exit criteria (plan section 1) and each
phase-exit gate (plan section 5.1) it gives the status, the check and its command, the output, and the commit. The
last part lists what is still open.

Every command below ran through the integrator's env wrapper (`scratchpad/int-w5/tools/env.sh`, which hands over to
`scratchpad/int-w2d/tools/env.sh`). The wrapper unsets every model, payment, Cloudflare, Sarvam, GitHub, Google, Resend
and cloud credential, the harness's own token variables, and `EXPLAIN`. Nothing was pushed or deployed. No paid model
API was called from it; the live lesson eval (exit 7) ran in separate sessions that held the founder's key, within the
spend the founder approved. Production and staging were not touched.

## Verdict

**P2 has not exited yet: all 8 exit criteria are met, and it waits on its phase-exit gates (WebKit and Firefox, the P1
sync point and the staging deploy).**
- **Met:** all 8 exits: 1 and 7 under the founder's decisions ((A), and 20 Oct), 2, 3, 4, 5, 6 and 8. Exits 4 and 5
  are met in Node and Chromium; WebKit and Firefox are a phase-exit gate. Exit 8 is met on the local runtime; its gate
  (b) waits for the staging deploy.
- **Exit 7, measured live:** after the lesson fix, the live run of 20 Oct (652cdb8) drew 41 of 41 lessons, 100%
  grounded, with 0 software-family icons where none are allowed and the vaccine lesson general, at a mean of $0.00072
  per lesson against $0.003. Its 9 prohibited picks in 4 lessons are the icon picker's word matches, carried to P3 by
  the founder's decision of 20 Oct (exit 7 below).
- **Phase-exit gates:** the cumulative `check:switches` and the final `check:engine` are met. The browser gates are
  met on Chromium; WebKit and Firefox wait on the owner. The staging smoke waits for the staging deploy.

**On the integration branch.** `claude/kind-dijkstra-h8zoyu` now holds every P2 workstream:
- WS-0, B, C, D, E and F, and the WS-D video fix, as before (909c585);
- WS-A, merged with `--no-ff` at **3afb5f9** (`wip/p2-A-resolver` at 818e90b);
- the follow-ups that needed WS-A, merged with `--no-ff` at **8ecaa31** (`wip/p2-followups` at 4d2b4c9).

`npm run -s check:engine` is green end to end on both merges, and the whole section 8.4 checklist passes on 8ecaa31
(below, and in its commit message).

## Owner decisions on record

| Decision | Given | Recorded in |
|---|---|---|
| The video change (`text-rendering="geometricPrecision"`), for all videos | The founder, in chat, 18 Oct 2026 | a1e4384 (the merge); 9bcd21b (plan sections 6 and 12) |
| The founder77 lists, approved as is (D8, D15 step 0) | The founder, in chat, 19 Oct 2026 at 07:48 UTC: "1 and 2 approved  and for license, all of these icons are designed and built with me with help for my ai agents so we can change it at will." Item 1 was the founder77 lists | `reviewedBy` in 619c7d2; f7a3025 (plan D15, sections 9 and 12) |
| The exit-3 sign-off on the 6 spike shapes | The same message, item 2 | f7a3025 (plan WS-C "Done when", section 12) |
| LIC-5: the icon library, its generator and port, and the kit shapes are the founder's own work, made with the help of AI agents, and can be changed at will | The same message | f7a3025 (`THIRD_PARTY_NOTICES.md`, "Isometric icon library and kit shapes (LIC-5)"; `assets/isometry/README.md`) |
| **(A) Exit 1: "Record the miss, fix in P3"**. P2 passes exit 1 with the held-out third's first score frozen (1 prohibited: f03 "Water from roots" drawn as well, needs-review; 0 wrong-exact), and it may never get worse. The general rule "water on its own never picks a water feature" moves to P3, measured there on a fresh held-out set. The held-out third is not re-scored for tuning | The founder, in chat, 19 Oct 2026 at 13:04 UTC, answering the integrator's question | cd1b67c and 818e90b (check-resolver and the founder-set README, "Founder decisions, 19 Oct 2026"); 3afb5f9 (the merge); plan D15 step 4, sections 5, 9 and 12 |
| **(B) The held-out exposures: "Accept and record"**. The exposures the plan creates stay listed beside the score | The same chat, the same time | The founder-set README, "Held-out exposures accepted and recorded", items 1 to 9; plan section 12 |
| WebKit and Firefox waived in the switch matrix's browser row, with Safari checked by hand before sales open | The founder, 16 Oct 2026, for P0 and P1 | `scripts/check-switches.ts:845-848`. This is not the P2 waiver that plan section 9 asks for |

**The integrator's own decisions, as plan owner**, recorded as the integrator's and not the founder's:
- **The media-cue side effect of profile 2** (e092965, merged at 3afb5f9). On concepts that state no domain, the media
  cues stream, channel and subscriber inferred business for software text, so a domain-less software IR lost its
  software icons and got subject general. The rule was: take whichever fix leaves every founder-set pick, the 66 traps
  and the profile-1 snapshot unchanged, preferring to drop the three words. Dropping them changed no recorded pick, so
  that fix was taken, and `subjectOf` (plan section 3.7) is unchanged. Plan section 12 records why. The integrator
  re-checked it on the merged tree (exit 1 below).
- **Exposure items 10 and 11** of the founder-set README (the per-case record of the first score, and the gate's
  mutation runs) came after decision (B), so (B) does not cover them. The integrator accepted them after the WS-A
  merge: they reveal only which held-out cases were acceptable at the score, and under (A) nothing learned from them
  can raise the score of record, while P3 measures on a fresh held-out set. The founder may overturn this.
- **The explainer kit's icon-archive ban is lifted** (`marketing/explainers/tools/rules.mjs`), since the founder owns
  the icons (LIC-5). The LIC-1 ban on the Envato sound sprite stays.
- **The LIC-5 list of uses** in `THIRD_PARTY_NOTICES.md` is the integrator's reading of the founder's statement. The
  founder may correct it.

## The 8 exit criteria

| # | Criterion (phase-plan.md:328-336) | Status | Proven on |
|---|---|---|---|
| 1 | 0 wrong-exact and 0 prohibited on the 77; 0 prohibited on the 66 traps | **Met, under the founder's decision (A).** The 66 traps, the 52 dev cases and the 3 extras meet the strict bar. The 25 held-out cases are held to their frozen first score, 1 prohibited (f03) and 0 wrong-exact, which may not get worse; f03 is carried to P3 | 3afb5f9 and 8ecaa31 |
| 2 | Golden: at least 178 of 193 icons byte-identical | **Met** | 8ecaa31 |
| 3 | The 6 spike shapes compile in all 6 states, pass G0–G5 and G7, and average at most 2.5 KB per state | **Met**, with the owner's sign-off of 19 Oct | 8ecaa31 |
| 4 | A `cs_` shape round-trips byte-stably on every surface | **Met** in Node and Chromium. WebKit and Firefox are a phase-exit gate (below) | 8ecaa31 |
| 5 | The 20 saved projects render byte-identically with the flag off and on | **Met** in Node and Chromium. WebKit and Firefox are a phase-exit gate (below) | 8ecaa31 |
| 6 | The water-cycle IR renders with 0 software-family icons or captions | **Met**, in Node and in Chromium | 8ecaa31 (check-ir's part also at 3afb5f9) |
| 7 | The vaccine topic gives a grounded diagram, every concept citing a script line, at a mean cost of at most $0.003 | **Met** under the founder's decision of 20 Oct, measured live: 41/41 drawn, 100% grounded, vaccine general, $0.00072 per lesson; 9 prohibited word-match picks in 4 lessons carried to P3 | f4d4a7e; live run 652cdb8 (eval/lesson-final); before the fix 74d4166, e8ad62d, c31621d; all merged at 7449a1c |
| 8 | Built-Worker startup stays under 400 ms, with no growth from art | **Met** on the local runtime. Gate (b), the startup time Cloudflare reports on a staging deploy, waits for that deploy | 8ecaa31 |

### Exit 1: the founder set and the traps

- **Check:** `scripts/check-resolver.ts`, inside `check:engine` (plan section 5, WS-A).
- **The gate, as decided (A)** (cd1b67c, 818e90b):
  - the 52 dev cases: 0 prohibited and 0 wrong-exact;
  - the 3 extras, and the 66 traps under profiles 1 and 2: 0 prohibited;
  - profile 1 equal to the snapshot over every corpus;
  - the 25 held-out cases no worse than the frozen first score, in total and case by case. The run compares them with
    `heldout-final.json` and `heldout-final-cases.json`, both pinned by SHA-256. It fails on more prohibited or
    wrong-exact picks, fewer exact or acceptable ones, an acceptable case lost, or any case that is prohibited or
    wrong-exact now and was not at the score (`PROHIBITED_AT_SCORE = ['f03']`, `WRONG_EXACT_AT_SCORE = []`).
    Failures count cases and never name them.
- **Commands:**
  - `node --import tsx scripts/check-resolver.ts`
  - `node --import tsx scripts/check-resolver.ts --dev-only` (the tuner's run)
- **Output on 8ecaa31** (the same on 3afb5f9):
  - `PASS: icon resolver — 0 prohibited mappings on 66 trap cases (all) under profiles 1 and 2; needs-review 2/66.`
  - `PASS: profile 2 rules — WHOLE_PROCESS cues and cap, consumers, workers, groups and the people bypass, the actor fallback, REQUIRES2, the activity cap for things, and the domain cues and aliases, each against profile 1.`
  - `PASS: profile 1 equals the snapshot — 954 recorded results replayed exactly, by default and with {profile:1} (traps 66, founder 80, compact 8, mocks 8, projects 231, projects+kind 231, imports 165, imports+kind 165); 954 corpus concepts all recorded.`
    This proves D2: with the flag off, nothing changes.
  - `PASS: founder set (reviewed by Neekhil (founder), chat, 19 Oct 2026, approved as is) — 0 prohibited and 0 wrong-exact on the 52 dev cases and 0 prohibited on the 3 extras under profile 2; the held-out third is no worse than its frozen first score (1 prohibited, 0 wrong-exact, 7 exact, 22 acceptable; now 1, 0, 7 and 22), every case acceptable then is acceptable now, no case is prohibited or wrong-exact that was not then, and 25 of 25 picks are byte-identical to the first score.`
  - `--dev-only`: `PASS: founder set (...) — 0 prohibited and 0 wrong-exact on the 52 dev cases and 0 prohibited on the 3 extras under profile 2; a dev-only run: the held-out third was not resolved, shown or gated.`
  - Reported, not gated: `Generic share on the 77 under profile 2 (the P3 target is at most 20%): 58.4%.`
- **The first score**, recorded once at 75d741e (216fdbe), unchanged:
  `{"cases":25,"exact":7,"review":3,"generic":15,"prohibited":1,"wrongExact":0,"prohibitedInShortlist":6,"acceptable":22}`.
  The held-out third was not re-scored. No run used `--reveal-heldout` or `--score-heldout`.
- **The media-cue fix changed no recorded pick.** The integrator re-checked the architect's condition on the merged
  tree, independently of WS-A's own proof. A probe (`scratchpad/int-w5/probe/digests.mts`) resolved every founder
  case and every trap under profiles 1 and 2, with the resolver as scored (a worktree at 75d741e) and as merged
  (8ecaa31), and compared the SHA-256 of each result's canonical JSON. It printed counts only:
  - the 52 dev cases, the 25 held-out cases and the 3 extras: 52/52, 25/25 and 3/3 identical under profile 1, and
    the same under profile 2;
  - the 66 traps (44 dev, 22 held-out): 66/66 identical under each profile;
  - the merged profile-2 held-out digests equal `heldout-final-cases.json`: 25/25;
  - check-resolver replays the profile-1 snapshot's 954 results exactly.

  So the preferred fix (dropping the three words) holds, and section 3.7's `subjectOf` stays as it is.
- **Baseline at the freeze**, the same under both profiles:

  | Split | Prohibited | Wrong-exact |
  |---|---:|---:|
  | Dev | 13 | 11 |
  | Held-out | 6 | 2 |
  | Extras | 3 | n/a |

- **Carried to P3:** f03 "Water from roots" (drawn as well, needs-review) and the general water rule, measured on a
  fresh held-out set; the generic share (58.4% against at most 20%); f06 Calvin cycle drawn as feedback_loop
  (needs-review) rather than reaction. The founder-set README, "Carried to P3", has the trials and the risk that the
  water rule's rewrite of WHOLE_PROCESS could move f06 onto water_cycle, which this set's gate would fail.
- **Commits:** on `wip/p2-A-resolver`: 619c7d2 (the freeze, naming the reviewer), 75d741e (profile 2, tuned on the dev
  cases only), 216fdbe (the held-out third, scored once), 629e7e8, 9a64c6e, cd1b67c (decision (A) as the gate),
  e092965 (the media-cue fix) and 818e90b (the gate case by case, and the pins). Merged at 3afb5f9 with `--no-ff`, so
  the freeze order survives.

### Exit 2: the kit golden

- **Check:** `scripts/check-kit-golden.ts`, inside `check:engine` (WS-B, D9).
- **Command:** `node --import tsx scripts/check-kit-golden.ts`
- **Output** (8ecaa31):
  - `(c) port == isogen.js: 193/193 icons x 12 variants, byte for byte.`
  - `(d) port vs the library: 178/193 sourced icons byte-identical in all 12 variants after canonicalisation; the 15 known misses are unchanged (loan, last_mile, storefront, tracking, air_freight, reach, customer, churn, referral, deal, launch, team, hiring, meeting, payroll).`
  - `PASS: 12 kit golden checks in 2510 ms from process start`
- **Commits:** 45d7197 (tag `p2-B1`), merged at ca4b0aa.

### Exit 3: the 6 spike shapes

- **Check:** `scripts/check-shapes.ts`, inside `check:engine` (WS-C, D10), plus the owner's sign-off on `shapes.html`.
- **Command:** `node --import tsx scripts/check-shapes.ts`
- **Output** (8ecaa31):
  - `check-shapes: 9 groups passed; 6 registry shapes (6 current)`.
  - Clean bytes per state. Each shape has the same size in all 6 states:

    | Shape | Clean bytes |
    |---|---:|
    | gavel | 1,262 |
    | raindrop | 1,276 |
    | hospital_bed | 2,071 |
    | ballot_box | 1,830 |
    | seedling | 1,811 |
    | leaf | 1,235 |

  - `size: mean clean 1581 B over 36 values (gate 2,500), max 2071 B (gate 4,000); animated mean 1779 B (reported)`
  - Compile time (in the `check:engine` run):
    - uncached, once the compiler has run: 0.49-1.77 ms per shape (gate 5 ms) and 5.8 ms for the registry (gate
      30 ms);
    - the first compile of a process: 8.3-14.2 ms (ceiling 25 ms).
- **Sign-off:** the founder signed off on 19 Oct 2026, for these six ids:
  - ballot_box `cs_4db69f1e87cc`
  - gavel `cs_da0bcad3d85d`
  - hospital_bed `cs_6fe5e93cf48b`
  - leaf `cs_d0d3627ea857`
  - raindrop `cs_af37c981c0a6`
  - seedling `cs_0632e4100993`
- **Commits:** 327827b (tag `p2-C1`), merged at cb5a34d. The sign-off is recorded at f7a3025.

### Exit 4: a `cs_` shape round-trips byte-stably

- **Checks** (D11):
  - `scripts/check-explain-render.ts`, in Node: save, open, SVG, HTML, presentation, README and deletion.
  - `scripts/check-share-render.ts`: the v2 digest.
  - `R21-cs-read` in `check:switches`: the Worker's /s, /e, README and `project.json`, and a redraw after the flag goes
    off.
  - `scripts/check-shapes-browser.mjs`: the studio, SVG, PNG, HTML, GIF bytes and MP4 frame hashes.
- **Commands:**
  - `node --import tsx scripts/check-explain-render.ts`
  - `node --import tsx scripts/check-share-render.ts`
  - `npm run build`, then `npm run -s check:switches`
  - `ENGINE=chromium npm run check:shapes:browser`
- **Output** (8ecaa31):
  - check-explain-render: `PASS: 15 explain render checks (... exit 4 in Node over every surface ...)`.
  - check-share-render: `PASS: 11 share render checks (...; kit shapes: the version-2 render digest and CPU at the caps)`.
  - `R21-cs-read`, on the built Worker: share 2b378f80… was published (201) under staff, and its `r1/page.html` and
    `embed.html` are byte-equal to Node. Then, with EXPLAIN unset on another origin, /s and /e are redrawn byte-equal
    to Node and stored, the README image is equal, and `project.json` is version 2 with shapes [gavel].
  - check-shapes-browser (Chromium 141.0.7390.37), exit 4 in the studio for cs-civic: the canvas equals Node's
    `renderSvg`, and reopening it gives the same; save equals `JSON.stringify(p,null,2)`; two SVG exports equal
    Node's; two PNG exports have sha256 407e092f8062; the HTML equals Node's `renderPresentation`.
  - check-shapes-browser, /s and /e: an explain admin publishes, and the stored copy equals Node; with EXPLAIN unset,
    the share is redrawn for the new origin, equal to Node; a version-2 publish gets today's 400.
  - check-shapes-browser, MP4 and GIF: cs-civic gives 325 frames with identical FNV-1a hashes across 5 exports (the
    first export in 3 fresh pages, a second one, and one after two GIFs); two GIFs have sha256 e0d154b5fe84; the
    version 1 project v3-03-researcher-water gives 646 frames, identical between its first export in a fresh page
    and a second one.
- **Commits:** a91ed59 (WS-D) and a1e4384 (the video fix, which moved exit 4's MP4 row back to cs-civic with the first
  export cold).

### Exit 5: the 20 saved projects with the flag off and on

- **Checks:**
  - `scripts/check-render-golden.ts`: the 20 projects and 4 non-software fixtures, 28 outputs each, with EXPLAIN off
    and on, plus the static guard;
  - the check-share-render v1 digest;
  - `R21-golden` and `R21-doc-identical` in `check:switches`;
  - the browser comparison of EXPLAIN off against an admin under staff, in check-shapes-browser.
- **Commands:**
  - `node --import tsx scripts/check-render-golden.ts`
  - `git diff 8a68dbc -- scripts/fixtures/share-renders.json`
  - `git diff 503dda7 -- scripts/fixtures/render-golden.json scripts/fixtures/render-golden/`
  - `npm run -s check:switches`
  - `ENGINE=chromium npm run check:shapes:browser`
- **Output** (8ecaa31):
  - `PASS: render golden: 24 inputs (20 saved projects and 4 non-software fixtures) × 28 outputs, byte-identical to 8a68dbc with EXPLAIN off and on; 32 render modules never read the switch.`
  - Both `git diff` commands print nothing: the v1 fixtures are unchanged since the WS-0 merge (503dda7) and since
    the base.
  - `R21-golden`: prometheus was published with EXPLAIN off, and by an admin under on. Its `r1/page.html` (151,004
    bytes) and `r1/embed.html` are identical under off and on, share ids aside, and each is byte-equal to Node.
  - `R21-doc-identical`: an admin under on and under off draws the same document and the same picture, Claude-led and
    Luna-only. The model requests (9,430 bytes to Anthropic and 118,765 to Luna) and the 4 answers are identical. No
    icon report has a domain, and no answer has a subject or node.rep.
  - check-shapes-browser: the SVG and PNG exports of prometheus and v3-03-researcher-water are byte-identical with
    EXPLAIN unset and under staff:

    | Export | sha256 |
    |---|---|
    | prometheus.svg | eb2e00bc7f26 |
    | prometheus.png | d4bf40ac0f4a |
    | v3-03-researcher-water.svg | 8038af0804d7 |
    | v3-03-researcher-water.png | 53e4131c1970 |

- **Allowed to differ** (plan section 6): MP4 frames and GIF bytes, for every project. The founder signed this off on
  18 Oct 2026 (a1e4384). Every Node output is unchanged.
- **Commits:** 503dda7 (WS-0, the golden baseline), a91ed59, 986cc48 (the R21 rows) and a1e4384.

### Exit 6: the water cycle with no software

- **Status: met on the integration branch**, from 8ecaa31 on. Until now it was proven only on a trial merge.
- **Checks:**
  - check-ir's water-cycle assertions (629e7e8): icons, Ocean not a coral reef, and subject;
  - check-explain-render's exit-6 group (09fadd4): every Node surface, with node.rep recomputed from `resolveIcon`;
  - the water step of check-shapes-browser (4d2b4c9): the studio, the story as it plays, the chips, SVG, PNG, animated
    HTML, /s, /e and the MP4 snapshots.
- **Commands:**
  - `node --import tsx scripts/check-ir.ts`
  - `node --import tsx scripts/check-explain-render.ts`
  - `npm run build`, then `ENGINE=chromium npm run check:shapes:browser`
- **Output** (8ecaa31):
  - check-ir: `IR checks passed: 16. 20 projects round-trip losslessly with identical SVG; planned tours reach 242/247 connections, with the rest disclosed in 3 projects. The water cycle under the domain resolver: 6 nodes (Ocean concept_card/generic, Evaporation water_cycle/needs-review, Clouds cloud/exact, Precipitation rain/needs-review, Rivers and runoff river/exact, Groundwater aquifer/exact), 0 software-family icons, Ocean not a coral reef, subject general.`
  - check-explain-render: `PASS: 15 explain render checks (...; exit 6: the water cycle through resolver domain, node.rep the resolver's answer, every Node surface free of software icons and captions).`
  - check-shapes-browser (Chromium 141.0.7390.37): `exit 6 (EXPLAIN=staff, admin): the water cycle pasted as Archie IR draws no software in the studio, story, chips, SVG, PNG, animated HTML, /s, /e and MP4 frames`. In detail:
    - studio canvas: 0 software icons; the icons are concept_card, water_cycle, cloud, rain, river and aquifer;
    - the chips: ocean Generic stand-in, evap Needs review, cloud Exact match, rain Needs review, river Exact match,
      ground Exact match;
    - the story: 10 distinct live canvases while it plays;
    - the SVG export equals Node, and the PNG rasterises it (sha256 27faa7a1851f);
    - /s and /e equal Node, and `project.json` keeps subject general without rep;
    - the MP4: 582 frames from 522 snapshots, none with a software icon or caption; the cards read "ANIMATED, STEP BY
      STEP" and "Animate your own diagram".
  - With EXPLAIN unset, the same paste gives today's legacy drawing (version 1, no subject, no rep, icons storage,
    pipeline and external), with no chips.
- **Commits:** 629e7e8 (WS-A); 09fadd4 and 4d2b4c9 (the follow-ups), merged at 3afb5f9 and 8ecaa31.

### Exit 7: the vaccine lesson

- **Checks:**
  - check-claude sections 30, 31 and 33, on the mock: grounded, 2 calls, a projected cost of at most $0.003, the
    compact-only profile-2 chain, and (18c76e7) 0 software-family icons, none of injection_mold, reactor, service,
    external or episodic, subject general and each node.rep its own report;
  - in `check:switches`: `R21-staff-admin`, `R21-on`, `R21-script`, `R21-extract-fallback-*` and `R21-forceluna`, on
    the built Worker;
  - `scripts/eval-lesson.ts`: live, or the owner's written sign-off on the projection (plan WS-F, "Exit 7 is met only
    when").
- **Commands:**
  - `node --import tsx scripts/check-claude.ts`
  - `npm run build`, then `npm run -s check:switches`
  - `node --import tsx scripts/eval-lesson.ts --mock --out <dir>`
  - after approval, the live run: `node --import tsx scripts/eval-lesson.ts --live --arms haiku,luna --cap 1`
- **Output** (8ecaa31):
  - check-claude passes with "the vaccine topic in 2 calls with every component citing a script line, drawn at
    profile 2 with 0 software-family icons and none it prohibits, subject general and each node.rep its own report, at
    a projected $0.001047 cold, $0.000702 warm and $0.001214 at bytes/3 (cap $0.003), a script in 1 call,
    COMPACT_SYSTEM frozen, the compact-only profile-2 chain with no full graph or TypeSafe, and today's chains
    unchanged without it".
  - `R21-staff-admin`, on the built Worker: `/api/me` has `explain:true`; a 200 with 9 components, each citing a script
    line; 9 components drawn with concept_card: 0 software-family, 0 prohibited, subject general, node.rep equal to
    each report; 2 Anthropic calls and 1 credit; `cost_micros` 1047, equal to both calls at list price.
  - `R21-on`, `R21-script`, `R21-extract-fallback-luna`, `R21-extract-fallback-claude` and `R21-forceluna` pass on
    their own chains.
  - `eval-lesson.ts --mock` (no model was called; the costs come from the mock's price table, and the "$0.0572 spent"
    it prints is that arithmetic):
    - haiku arm: 41 of 41 drawn, 100% grounded, 0 prohibited, 0 software icons where none are allowed, vaccine subject
      general, a mean of $0.00065 per lesson: PASS;
    - luna arm: the same, at $0.00074: PASS.
- **The live runs, 19 Oct 2026** (haiku arm, `--live --arms haiku`, each lesson under the Espresso cap): 74d4166 on
  `eval/lesson-live`, e8ad62d on `eval/lesson-diag` (the diagnostic run) and c31621d on `eval/lesson-capture` (the
  capture run, the first with every Claude answer recorded):
  - Cost: a mean of $0.00093, $0.00089 and $0.00093 per lesson, against $0.003. `count_tokens` put `LESSON_SYSTEM`
    at 1238 tokens (at least 512 to cache).
  - Drawn: 23, 23 and 21 of 41, so the gate failed. Claude Haiku 5.5's compact answers were rejected for format
    slips, with no fallback on that arm: a bare `domain health` for `domain=health` (parseIr's "Unknown word", the first
    line issue on 15 of the capture run's 20 failures), concept lines with no `ev`, and `relation` for `rel`. Told only
    "too little to diagram (<its own note>)", the repair wrote the same slips again.
  - Icon misses: script-coffee-shop's "Take payment" drew checkout, prohibited and software-family (74d4166 and
    c31621d); restaurant-order drew dashboard, software-family (74d4166); compost drew landfill (e8ad62d records the icon only;
    c31621d names its concept, "Food scraps & garden waste") and scrap for "Bacteria", "Worms & detritivores" and "Humus" (c31621d), which
    its item prohibits.
- **The fix (20 Oct 2026, this change)**, on the lesson chain (resolver profile 2); `softwareFree`, a profile-2 rule,
  also reaches an explain viewer's IR import (plan section 12):
  - `lessonLine` (generate-compact.ts) reads a bare `domain <word>`, when the word is a domain or alias the resolver
    knows, as `domain=<word>`, and a statement begun `relation` as `rel`, with one warning naming the lines.
  - `repairNote` tells the repair what was left out and why, ahead of the reason: at most 5 problems and 600
    characters, at most 40 characters of model text in each piece, every cut well formed.
  - `LESSON_FORMAT` (claude.ts), one line after the document on Claude's lesson extraction and repair, restates the
    concept line and `rel`. Luna gets the note, never the line.
  - The owner's icon rule: `softwareFree` (resolve-icon.ts: a stated domain that is not software or ai draws no
    software-family icon) and `lessonSubject` (generate-compact.ts: in a lesson whose stated domains are mostly one
    non-software domain, stated by at least 2 concepts and 2/3 of those that state one, each concept tagged software or ai,
    or stating no known domain, whose words name no software is resolved under that domain; the rule stays off for the
    whole lesson when any concept tagged software or ai is real software, by its words or by kind service, database or
    queue).
  - COMPACT_SYSTEM, parseIr and the document path (D2) are byte-identical.
  - Offline, on the capture run's answers: the chains of the 24 lessons rejected live now draw 17 (4 before); scored
    as the eval scores them, 4 prohibited (compost only) and 0 software-family icons where none are allowed, against
    5 and 7 with the parse fix alone. check-claude sections 35-37 and check-resolver gate it; `eval-lesson.ts --mock`:
    haiku PASS, luna PASS; the R21 rows pass on the built Worker (R21-budget latte: 70,920 of 80,000 micros).
- **The owner's decision, 20 Oct 2026:** the narrow lesson-only icon rule is in P2. The compost wording misses
  (landfill for food scraps; scrap for bacteria, worms and humus) are recorded for P3 beside f03 (founder-set README).
- **The live run after the fix, 20 Oct 2026** (652cdb8 on `eval/lesson-final`, at f4d4a7e plus the docs; results in
  `docs/evaluations/lesson-2026-10-20/`):
  - Drawn: 41 of 41. Claude's first answer was rejected on 4 lessons (vaccine-exit7, volcano, outline-food-chain,
    outline-newsroom); the repair drew all 4.
  - 100% grounded; 0 software-family icons where none are allowed; vaccine-exit7 drawn with 11 nodes, subject
    general, 0 prohibited.
  - Cost: a mean of $0.00072 per lesson ($0.0294 for 41); cache-read share 77%; p50/p95 6112/11066 ms.
  - The gate printed FAIL on 9 prohibited picks in 4 lessons, all word matches of the frozen icon picker:
    compost (scrap for "Bacteria", "Worms and detritivores", "Humus"; landfill for "Food and garden waste"),
    bill-to-law (invoice for "Bill", "Act of parliament", "Refusal to sign", each tagged business this run; the same
    lesson drew none in 74d4166), fever (quench for "Cooling") and script-library (library for "Library catalogue",
    tagged software).
- **The founder's decision on exit 7, 20 Oct 2026:** exit 7 is **met**, as exit 1 is with f03. The 9 word-match picks
  above are carried to P3, to be fixed and measured on a fresh held-out set.
- **Status: met** under that decision. On the mock both halves pass; live, everything but the 9 recorded picks.
- **Note from the follow-up review:** every vaccine component is drawn as `concept_card`, with status generic and an
  empty shortlist. The assertions hold, but they would also hold for a resolver that gave up on every concept. This is
  a P3 quality measure, not a P2 gate.
- **Commits:** 986cc48 (WS-F); 564b7e9 (finishExplain in the generate route); 18c76e7 (the icon half); merged at
  8ecaa31.

### Exit 8: startup and art

- **Check:** `scripts/check-startup.ts`, gates (a)-(j) (D14), run after `npm run build`. Gate (b) is deploy.mjs's
  parse of the "Worker Startup Time" that Cloudflare reports on a staging deploy.
- **Commands:** `npm run build`, then `npm run -s check:startup`
- **Output** (8ecaa31): `PASS: 21 startup and bundle gates against the baseline at 8a68dbc: startup 25.5 ms, art in dist/server 14.05 MB (was 28.10 MB), no library art in the RSC output, per-id art complete; kit art 5.1 KiB gzip in 3 chunk(s), no shape compiler.`

  | Gate | Measured | Limit or baseline |
  |---|---|---|
  | (a) startup | 25.5 ms non-idle (runs 22.5, 36.2, 25.5) | baseline 27.1 ms; limit 400 ms |
  | (b) art in dist/server | 14.05 MB raw, 491.3 KiB gzip, in 1 chunk; 0 of 80 RSC chunks hold art | baseline 28.10 MB in 2 chunks |
  | (c) route chunks | /s, /e, /api/events, /api/oembed, /api/shares, /api/admin/shares, /api/generate and /api/me hold no art | — |
  | (e) Worker non-art code | 848.2 KiB gzip, +50.1 KiB | budget +60 KiB |
  | (e) client home art | 14,051,455 B | unchanged |
  | (e) client home non-art code | 287.5 KiB gzip, +6.8 KiB | budget +40 KiB |
  | (h) per-id art | 385 files in `dist/client/art/0c7691954308`, 0 extra, 0 missing or different | — |
  | (i) share paths | stored, redrawn and new-isolate reads byte-equal | — |
  | (j) kit art | 5.1 KiB gzip, one copy in each of 3 chunks; no shape compiler | — |

  Per-id art is complete.
- **Budget note.** WS-A and the follow-ups take the Worker's non-art growth from +22.0 KiB (before WS-A) to +50.1 KiB
  on 8ecaa31, so 9.9 KiB of the +60 KiB budget is left. Most of the growth is a new SSR chunk,
  `ssr/_next/static/domain-*.js` (23.7 KiB gzip on the earlier WS-A trial). Startup does not move.
- **Open:** gate (b) waits for the staging deploy.
- **Commits:** 506e776 (WS-E), merged at c203522. Gate (j) comes from 222404c, in a91ed59.

## Phase-exit gates (plan section 5.1; phase-plan.md:51 and :198)

| Gate | Status | Command | Output |
|---|---|---|---|
| Cumulative `check:switches` | **Met**, on 8ecaa31 | `npm run build`, then `npm run -s check:switches` | `PASS: 287 values pass, 0 fail, 0 not run, 3 not applicable, 1 waived, across 27 rows, in 872 s`. EXPLAIN row: 36 pass, 1 not applicable. Browser pass in Chromium: 25 of 25 |
| `check:switches:browser` and `check:shapes:browser` on Chromium, WebKit and Firefox | **Chromium: met.** **WebKit and Firefox: waiting on owner.** The owner either approves one `workflow_dispatch` run of `.github/workflows/browser-matrix.yml` or signs a P2 waiver | `ENGINE=chromium npm run check:switches:browser`; `ENGINE=chromium npm run check:shapes:browser`; on GitHub: Actions, "Browser matrix", Run workflow | `PASS: 24/24 browser checks in Chromium 141.0.7390.37 on the built Worker` and `PASS: check-shapes-browser on chromium: 11 pass, 0 fail, 0 not applicable`. WebKit and Firefox have not run |
| Staging smoke | **Waiting on owner.** It has not run. It needs the staging deploy with `EXPLAIN=staff` after the P1 sync point, and `ADMIN_EMAILS` on staging | `npm run smoke:staging`, run by the owner with an admin cookie | Dry mode only, from WS-E: `--dry-run` prints the requests (`scratchpad/outputs/p2-review/staging-smoke.dry-run.json`). `--with-shapes` no longer waits on LIC-5 |
| Final `check:engine` (the section 5 order) | **Met**, green end to end on 3afb5f9 and 8ecaa31 | `npm run -s check:engine` | 8ecaa31: exit 0 in 54 s; 3afb5f9: exit 0 in 55 s. Every entry ran, check-resolver's exit-1 gate and the exit-6 groups of check-ir and check-explain-render included |
| The checks that must stay green on every wave | **Met** on 8ecaa31 | See the section 8.4 record below | All pass |

## Section 8.4 on the integration branch

**Step 1, the merges.**
- `git merge --no-ff wip/p2-A-resolver` (818e90b) onto 909c585 gave **3afb5f9**. 909c585 is an ancestor of 818e90b
  (WS-A merged it at 4791008), so there was no conflict, and the merged tree is 818e90b's tree (55c1f58).
- `git merge --no-ff wip/p2-followups` (4d2b4c9) onto 3afb5f9 gave **8ecaa31**. There was no conflict. The merge
  brings exactly the follow-ups' four commits (564b7e9, 18c76e7, 09fadd4, 4d2b4c9): its diff from 3afb5f9 equals
  `git diff ed94518 4d2b4c9` byte for byte (sha256 0524997d…). Every resolver file (lib/ir, check-resolver,
  check-ir, the founder-set README) is 818e90b's, and every follow-up test and route file is 4d2b4c9's. So the
  follow-ups' checks below ran against the merged resolver, the media-cue fix and the case-by-case gate included.
- ed94518, the follow-ups' own merge of the untagged WS-A tip 9a64c6e, is in the history. It is a recorded deviation
  from plan section 8.2. Both of its parents (f7a3025 and 9a64c6e) were already in 3afb5f9.

**Step 2.**
- `npx tsc --noEmit -p .`: exit 0.
- Lint (`eslint . --ignore-pattern dist --ignore-pattern .next`, which is `npm run lint`): 298 errors and 125 warnings
  over 471 files. At 909c585, run fresh in a worktree: 298/125 over 467 files. Compared file by file, no file's counts
  changed. The 4 new files (`lib/ir/domain.ts`, `lib/ir/explain.ts`, `scripts/lib/software-captions.ts`,
  `scripts/resolver-sheet.ts`) have 0 errors and 0 warnings. So no worse than 909c585.

**Step 3.**
- `npm run -s check:engine`: **exit 0, in 54 s**, every entry in the section 5 order:

  | Check | Result |
  |---|---|
  | check-ir | 16 (the water cycle as under exit 6) |
  | check-import | 31 |
  | check-facts | 7 |
  | check-budget | $0.03194 worst case, against a $0.05 cap |
  | check-resolver | as under exit 1 |
  | check-compact | pass |
  | check-claude | pass (as under exit 7) |
  | diagram-lint --gate | pass |
  | check-render-golden | 24 × 28, byte-identical to 8a68dbc with EXPLAIN off and on |
  | check-explain | 13 |
  | check-kit-golden | 12 |
  | check-shapes | 9 groups |
  | check-explain-render | 15 groups |
  | check-art | 7 |

- `npm run -s check:web`: pass (check-render-markers, check-edge, check-legal 6).

**Step 4.** All pass:

| Check | Result |
|---|---|
| check-studio | 19 v1 and 19 v2 round trips |
| check-share-render | 11 |
| check-share-publish | 12 |
| check-share-kit | 12 |
| check-story | 10 |
| check-video | 1,198 |
| check-pricing | 34 |
| check-security | 43 |
| check-payments | 36 |
| check-admin | 10 |
| `eval-lesson.ts --mock` | both arms PASS |

**Step 5.**
- `npm run build`: exit 0, in 25 s. It was the only vinext build in this worktree.
- On the local runtime: check-shares 23 and check-persistence 33 pass.
- check-art after the build: 8 checks; 385 files byte-equal.
- `npm run -s check:startup`: 21 of 21 (see exit 8).
- Cumulative `npm run -s check:switches`: 287 pass, 0 fail, 0 not run, 3 not applicable, 1 waived, across 27 rows,
  in 872 s.

**Step 6.**
- `npm run check:shapes:browser` (Chromium): 11 pass, 0 fail.
- `npm run check:switches:browser` (Chromium): 24 of 24.

**Step 7.** All of these diffs are empty:
- `git diff 8a68dbc` on `scripts/fixtures/share-renders.json`;
- `git diff 503dda7` on `scripts/fixtures/render-golden.json` and `scripts/fixtures/render-golden/`;
- `git diff 909c585` on `shapes-golden.json`, `share-renders-v2.json`, `kit-golden.json`, `lib/shapes`, `lib/art`,
  `kit-art.{ts,json}` and `registry-data.json`.

Of the render-side folders `lib/architecture` and `lib/studio`, the merges change only `generate-compact.ts`: it now
imports WS-A's types and calls `resolveIcon` directly, with the same function and arguments as before (564b7e9).

**Step 8.** The record is in 8ecaa31's commit message (3afb5f9's has the WS-A merge's own checks) and here.

**After the docs commit** (which changes only docs, the explainer kit's rules and README, and comments in
`scripts/smoke-staging.mjs`), these were rerun on the docs commit's tree:
- `cd marketing/explainers && node tools/selftest.mjs --quick --dev`: `selftest: all passed in 31 s`, the same as
  before the change (66 checks, the paperwork and kit-only imports of both examples included).
- `node tools/selftest.mjs --quick` without `--dev` fails one line, before the change and after it alike:
  `sync: tools/sync.mjs ran today (stamp 2026-10-16, 3 branches read)`. That is the daily job's freshness check: it
  wants today's stamp from `tools/sync.mjs`, which fetches every branch of the remote. The integrator did not run
  the sync (it fetches, and it can check topic folders out into the tree); `--dev` is the documented way to skip it
  outside the daily job. Every other check passes.
- The rules change, probed directly: a topic file naming the icon archive (`icons-v7-ai.js`, `public/icon-library`)
  now has no problem; one naming `public/sfx/story.mp3` still gets "mentions the sound sprite (LIC-1)"; the 4 topic
  and example folders have none.
- `npm run -s check:web`: pass. `check-pricing` (the copy guard): 34 pass.
- `npm run -s check:switches -- --only 'runbook sets every runtime switch|R21-config' --no-browser`, on the same
  build: 4 pass, 0 fail. These are the values that read `docs/ops/environments.md`: the runbook sets every runtime
  switch with `wrangler secret put`, and R21-config's "Change production through a config PR".
- eslint on `scripts/smoke-staging.mjs` and `marketing/explainers/tools/rules.mjs`: exit 0. `smoke-staging.mjs
  --dry-run --with-shapes` (nothing sent): 10 of 10 steps.

**Clean-up.** dist/, public/art and .wrangler were deleted afterwards, and the temporary worktrees at 909c585 and
75d741e were removed.

## Still open

**Blocking the P2 exit**, in the order in which they unblock each other:
1. **WebKit and Firefox.** This needs one of:
   - one approved `workflow_dispatch` run of `.github/workflows/browser-matrix.yml`, which needs no secrets and deploys
     nothing;
   - a written P2 waiver covering the browser half of exits 4 and 5 (and the exit-6 browser step).

   The exit-6 browser steps patch `URL.createObjectURL` and `fillText` in the page. They are proven on Chromium 141
   only.
2. **The P1 sync point** (plan section 8.5).
   - After the P1 exit and the 4-6 Nov freeze: merge `develop` into the integration branch once, resolve F's and E's
     files with their owners, and rerun the whole section 8.4 checklist.
   - `wip/p2-E-ci` (dc86491, the CI gates) is not in `develop` yet. It lands through P1's process.
3. **The staging deploy with `EXPLAIN=staff`**, from develop to staging, after the P1 sync point and no earlier than
   7 Nov. It also gives exit 8 (b).
4. **`ADMIN_EMAILS` on the `archie-anie-staging` Worker**, set as a secret and checked there. The secret is set (its name
   is listed on the Worker, 19 Oct); checking it is part of the staging smoke.
   - Staging's config lists no admin.
   - Without it, `EXPLAIN=staff` admits nobody, and the staging smoke cannot sign in as staff.
5. **The staging smoke**, run by the owner: `npm run smoke:staging`, with an admin cookie; it spends a few cents of
   model time. `--with-shapes` no longer waits on LIC-5.

**Not blocking P2, but needed before `EXPLAIN` goes past staff:**
- **The status-chip UX review.** The screenshots are in `scratchpad/int-w5/review` (this run),
  `scratchpad/int-w4f/review`, `scratchpad/int-w2d/review` and `scratchpad/outputs/p2-review/chips-*.png`.
- **The rest of the domain-cue side effect**, left open by the architect's decision and reported, not gated (plan
  section 12): the health cue `diagnos\w*` can still turn a domain-less software diagram general ("stderr.log" and
  "Log shipper"), and the upload, video, audience and menu business cues read some software text as business
  ("Viewer" draws reach, "Video player" camera_input, both exact). "Push channel" still draws campaign, exact, as
  profile 1 does, from a lexical match. Dropping those cues is the same kind of fix and the owner's call.
- **Workers Paid**, confirmed on the Cloudflare account before the first production deploy that carries P2.

**Carried to P3** (decision (A), and the founder's decisions of 20 Oct): f03 and the general water rule, on a fresh
held-out set; the generic share; f06's pick (exit 1). The live lesson eval's 9 word-match picks (compost, bill-to-law,
fever, script-library; exit 7). The lesson icon notes from review: the alphabetical tie-break, REQUIRES2 entries for
narrow icons that generic words reach, the "server" and "service" software cues, and concept-level domain
correction.

**Follow-ups the reviews found, for the builders:**
- **Exit 6 in Node does not run the Worker's share code.** `shareBody` and `expectedShare` in
  `lib/studio/share-page.ts` are checked only by check-shapes-browser. Add `expectedShare(...).published.page/embed`
  and `drawn().readme` to the water group.
- **Some `node.rep` assertions check a function against itself.** check-claude and check-switches compare against
  `repOf`, the same function that `finishExplain` uses. Only check-explain-render recomputes the answer from
  `resolveIcon`.
- **The caption checker can raise a false alarm.** `scripts/lib/software-captions.ts` compares serialised tooltips with
  `escapeXml(description)`. Decode entities before any fixture with an apostrophe or quote is added.
- **The vaccine lesson draws every component as concept_card** (exit 7's note).

**Done since the first version of this report:** the exit-1 decision, the WS-A merge, the follow-ups merge, exits 1 and
6 on the integration branch, exit 7 measured live and met under the founder's decision (f4d4a7e, 652cdb8, 7449a1c), the media-cue choice, plan sections 8.2 and 12, and the stale
LIC-5 text (`docs/ops/environments.md`, `docs/strategy/agents-mcp-2026-10-15.md`, `marketing/explainers/kit/README.md`,
`marketing/explainers/DAILY.md`, `marketing/explainers/tools/rules.mjs`, `scripts/smoke-staging.mjs` and the plan).

## Evidence

- **This run:** `scratchpad/int-w5/logs`.
  - `a-summary.txt` is the WS-A merge's own checks; `f-summary.txt` is the section 8.4 run on 8ecaa31; `d-summary.txt`
    is the reruns after the docs commit.
  - Also: `scratchpad/int-w5/switches/matrix.json`, `scratchpad/int-w5/shapes-browser`,
    `scratchpad/int-w5/switches-browser`, `scratchpad/int-w5/eval-lesson-mock` and `scratchpad/int-w5/probe`.
  - The lint baseline at 909c585 is `scratchpad/int-w5/logs/base-lint.json`.
  - The tools are in `scratchpad/int-w5/tools`.
- **The earlier trial merges:** `scratchpad/int-w4f/logs` (fe22904) and `scratchpad/int-w4a/logs` (8cbd644).
- **WS-A's last pass**, with its mutation runs: `scratchpad/p2-A-tools/w7`.
- **The follow-up review**, with its mutations: `scratchpad/p2rv-FU-tools`.
- **Each wave's section 8.4 record** is in its merge commit on the integration branch: 503dda7, ca4b0aa, c203522,
  cb5a34d, a91ed59, 986cc48, a1e4384, 3afb5f9 and 8ecaa31.
