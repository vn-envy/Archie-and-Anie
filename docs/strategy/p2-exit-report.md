# P2 exit report: Explain foundation

The integrator wrote this report on 19 Oct 2026. It covers phase P2 of `scratchpad/plan/phase-plan.md` (lines
301-336), built to `docs/strategy/p2-explain-foundation-plan.md` ("the plan"). For each of the 8 exit criteria (plan
section 1) and each phase-exit gate (plan section 5.1) it gives the status, the check and its command, the output, and
the commit. The last part lists what is still open.

Every command below ran through the integrator's env wrapper. The wrapper unsets every model, payment, Cloudflare,
GitHub, Google, Resend and cloud credential, and `EXPLAIN`. Nothing was pushed or deployed. No paid model API was
called. Production and staging were not touched.

## Verdict

**P2 has not exited.**
- **Met:** exits 2, 3, 4, 5 and 8. Exit 8 is met on the local runtime only.
- **Waiting on the owner:** exits 1, 6 and 7, and two of the three phase-exit gates.

- **On the integration branch.** `claude/kind-dijkstra-h8zoyu` was at f7a3025 before this report. WS-0, B, C, D, E
  and F are merged, and so is the WS-D video fix. `check:engine` and `check:web` pass at f7a3025.
- **WS-A and the follow-ups are not merged.**
  - `wip/p2-followups` (4d2b4c9) holds WS-A (`wip/p2-A-resolver` at 9a64c6e, merged into it at ed94518). It also
    holds the four follow-up commits that needed WS-A.
  - The integrator made a trial merge of `wip/p2-followups` onto f7a3025: fe22904, which is on no branch. Its tree,
    b68888f, is the same as 4d2b4c9's tree.
  - The trial merge passes the whole section 8.4 checklist except one line: check-resolver's strict exit-1 gate.
  - The held-out third was scored once, at 75d741e. It has 1 prohibited pick and 0 wrong-exact: f03 "Water from
    roots" is drawn as `well`.
  - `check:engine` is an `&&` chain, so it stops at that failure.
- **So the merge is held.**
  - Merging now would turn section 8.4 step 3 red on the integration branch.
  - The integrator cannot make the fix. Under D15 step 4, the owner decides what happens to f03:
    - (a) a general water rule, added after the score;
    - (b) an "Amend the founder set" commit;
    - (c) a softer reading of exit 1.
  - That decision is the first blocking row of plan section 9.

## Owner decisions on record

| Decision | Given | Recorded in |
|---|---|---|
| The video change (`text-rendering="geometricPrecision"`), for all videos | The founder, in chat, 18 Oct 2026 | a1e4384 (the merge); 9bcd21b (plan sections 6 and 12) |
| The founder77 lists, approved as is (D8, D15 step 0) | The founder, in chat, 19 Oct 2026 at 07:48 UTC: "1 and 2 approved  and for license, all of these icons are designed and built with me with help for my ai agents so we can change it at will." Item 1 was the founder77 lists | `reviewedBy` in 619c7d2 (`wip/p2-A-resolver`); f7a3025 (plan D15, sections 9 and 12) |
| The exit-3 sign-off on the 6 spike shapes | The same message, item 2 | f7a3025 (plan WS-C "Done when", section 12) |
| LIC-5: the icon library, its generator and port, and the kit shapes are the founder's own work, made with the help of AI agents, and can be changed at will | The same message | f7a3025 (`THIRD_PARTY_NOTICES.md`, "Isometric icon library and kit shapes (LIC-5)"; `assets/isometry/README.md`) |
| WebKit and Firefox waived in the switch matrix's browser row, with Safari checked by hand before sales open | The founder, 16 Oct 2026, for P0 and P1 | `scripts/check-switches.ts:845-848`. This is not the P2 waiver that plan section 9 asks for |

**What the owner has not decided.** The 19 Oct message holds the two approvals and the licence statement, and nothing
else. Three choices are therefore still the integrator's. The founder-set README
(`docs/evaluations/founder-set-2026-11/README.md` on `wip/p2-A-resolver`) and plan section 12 record them that way.
They stay the integrator's until the founder confirms or overturns them in a message of his own:
- **The strict reading of exit 1**, which check-resolver gates:
  - 0 prohibited and 0 wrong-exact on all 77 cases, the held-out third included;
  - 0 prohibited on the 3 extras and on the 66 traps.
- **Accepting the held-out exposures.** The plan itself creates some:
  - f06 Calvin cycle and f09 Ocean are named in WS-A step 2;
  - WHOLE_PROCESS was designed around f06;
  - the exit-6 water-cycle fixture uses Ocean, Clouds and Groundwater;
  - F's vaccine assertions overlap the vaccine example.

  The WS-A review found the others. The README lists all of them as items 1 to 9.
- **The f03 choice** above.

On 19 Oct, workflow task texts described the first two choices as founder decisions. The founder's message does not
contain them, so this report does not record them as his.

## The 8 exit criteria

| # | Criterion (phase-plan.md:328-336) | Status | Proven on |
|---|---|---|---|
| 1 | 0 wrong-exact and 0 prohibited on the 77; 0 prohibited on the 66 traps | **Waiting on owner.** Under the strict reading it is not met: the held-out third has 1 prohibited pick (f03) and 0 wrong-exact. The 66 traps, the dev cases and the extras meet it | The trial merge fe22904 (4d2b4c9's tree); the traps also at f7a3025 |
| 2 | Golden: at least 178 of 193 icons byte-identical | **Met** | f7a3025; the trial merge |
| 3 | The 6 spike shapes compile in all 6 states, pass G0–G5 and G7, and average at most 2.5 KB per state | **Met**, with the owner's sign-off of 19 Oct | f7a3025; the trial merge |
| 4 | A `cs_` shape round-trips byte-stably on every surface | **Met** in Node and Chromium. WebKit and Firefox are a phase-exit gate (below) | f7a3025 (run on a1e4384's tree); the trial merge |
| 5 | The 20 saved projects render byte-identically with the flag off and on | **Met** in Node and Chromium. WebKit and Firefox are a phase-exit gate (below) | f7a3025; the trial merge |
| 6 | The water-cycle IR renders with 0 software-family icons or captions | **Waiting on owner.** Every check passes on the trial merge. It needs WS-A, and WS-A waits on exit 1 | The trial merge only |
| 7 | The vaccine topic gives a grounded diagram, every concept citing a script line, at a mean cost of at most $0.003 | **Waiting on owner.** It is projected, not measured: $0.001047 cold on the mock. The live eval needs the founder's Claude key and his approval of the spend, or his written sign-off on the projection | f7a3025 (grounding and cost); the trial merge (icons) |
| 8 | Built-Worker startup stays under 400 ms, with no growth from art | **Met** on the local runtime. Gate (b), the startup time Cloudflare reports on a staging deploy, waits for that deploy | f7a3025 (a1e4384's tree); the trial merge |

### Exit 1: the founder set and the traps

- **Check:** `scripts/check-resolver.ts`, inside `check:engine` (plan section 5, WS-A).
- **Commands:**
  - `node --import tsx scripts/check-resolver.ts`
  - `node --import tsx scripts/check-resolver.ts --dev-only` (the tuner's run)
- **Output on the trial merge** (fe22904):
  - `PASS: icon resolver — 0 prohibited mappings on 66 trap cases (all) under profiles 1 and 2; needs-review 2/66.`
  - `PASS: profile 2 rules — ...` (12 rules, each checked against profile 1).
  - `PASS: profile 1 equals the snapshot — 954 recorded results replayed exactly, by default and with {profile:1} ...`
    This proves D2: with the flag off, nothing changes.
  - Profile 2 on the founder set:
    - dev: 52 cases, 0 prohibited, 0 wrong-exact;
    - extras: 3 cases, 0 prohibited;
    - held-out:
      `{"cases":25,"exact":7,"review":3,"generic":15,"prohibited":1,"wrongExact":0,"prohibitedInShortlist":6,"acceptable":22}`.
      This equals `heldout-final.json`, the score recorded once (216fdbe).
  - `AssertionError [ERR_ASSERTION]: exit 1 (strict): 0 prohibited and 0 wrong-exact on the 25 held-out cases under profile 2; now 1 prohibited and 0 wrong-exact`
  - `--dev-only`: `PASS: founder set (reviewed by Neekhil (founder), chat, 19 Oct 2026, approved as is) — 0 prohibited and 0 wrong-exact on the 52 dev cases and 0 prohibited on the 3 extras under profile 2; a dev-only run: the held-out third was not resolved, shown or gated.`
  - Reported, not gated: 58.4% of the 77 are drawn generic. The P3 target is at most 20%.
- **Output at f7a3025**, which has no WS-A:
  `PASS: icon resolver — 0 prohibited mappings on 66 trap cases (all); needs-review 2/66.`
- **Baseline at the freeze**, the same under both profiles:

  | Split | Prohibited | Wrong-exact |
  |---|---:|---:|
  | Dev | 13 | 11 |
  | Held-out | 6 | 2 |
  | Extras | 3 | n/a |

- **Commits:**
  - on `wip/p2-A-resolver`: 619c7d2 (the freeze, naming the reviewer), 75d741e (profile 2, tuned on the dev cases
    only), 216fdbe (the held-out third, scored once), 629e7e8 and 9a64c6e;
  - on `wip/p2-followups`: ed94518.

  Every merge was made with `--no-ff`, so the freeze order survives in all of them.

### Exit 2: the kit golden

- **Check:** `scripts/check-kit-golden.ts`, inside `check:engine` (WS-B, D9).
- **Command:** `node --import tsx scripts/check-kit-golden.ts`
- **Output** (the trial merge; the same at f7a3025):
  - `(c) port == isogen.js: 193/193 icons x 12 variants, byte for byte.`
  - `(d) port vs the library: 178/193 sourced icons byte-identical in all 12 variants after canonicalisation; the 15 known misses are unchanged (loan, last_mile, storefront, tracking, air_freight, reach, customer, churn, referral, deal, launch, team, hiring, meeting, payroll).`
  - `PASS: 12 kit golden checks in 2170 ms from process start`
- **Commits:** 45d7197 (tag `p2-B1`), merged at ca4b0aa.

### Exit 3: the 6 spike shapes

- **Check:** `scripts/check-shapes.ts`, inside `check:engine` (WS-C, D10), plus the owner's sign-off on `shapes.html`.
- **Command:** `node --import tsx scripts/check-shapes.ts`
- **Output** (the trial merge):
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
  - Compile time:
    - uncached, once the compiler has run: 0.58-1.56 ms per shape (gate 5 ms) and 6.5 ms for the registry (gate
      30 ms);
    - the first compile of a process: 8.5-14.3 ms (ceiling 25 ms).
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
- **Output** (the trial merge):
  - check-explain-render: `PASS: 15 explain render checks (... exit 4 in Node over every surface ...)`.
  - check-share-render: `PASS: 11 share render checks (...; kit shapes: the version-2 render digest and CPU at the caps)`.
    With kit shapes at the caps, the publish render takes 5.5 ms, the README image 7.4 ms and the `project.json` read
    1.9 ms.
  - `R21-cs-read`: share 9d102b17… was published (201) under staff, and its `r1/page.html` and `embed.html` are
    byte-equal to Node. Then, with EXPLAIN unset on another origin:
    - /s and /e are redrawn byte-equal to Node and stored;
    - the README image is equal;
    - `project.json` is version 2 with shapes [gavel].
  - check-shapes-browser (Chromium 141.0.7390.37), exit 4 in the studio for cs-civic:
    - the canvas equals Node's `renderSvg`, and reopening it gives the same;
    - save equals `JSON.stringify(p,null,2)`;
    - two SVG exports equal Node's;
    - two PNG exports have sha256 407e092f8062;
    - the HTML equals Node's `renderPresentation`.
  - check-shapes-browser, /s and /e:
    - an explain admin publishes, and the stored copy equals Node;
    - with EXPLAIN unset, the share is redrawn for the new origin, equal to Node;
    - a version-2 publish gets today's 400.
  - check-shapes-browser, MP4 and GIF:
    - cs-civic gives 325 frames with identical FNV-1a hashes across 5 exports: the first export in 3 fresh pages, a
      second one, and one after two GIFs;
    - two GIFs have sha256 e0d154b5fe84;
    - the version 1 project v3-03-researcher-water gives 646 frames, identical between its first export in a fresh
      page and a second one.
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
- **Output** (the trial merge; the same at f7a3025):
  - `PASS: render golden: 24 inputs (20 saved projects and 4 non-software fixtures) × 28 outputs, byte-identical to 8a68dbc with EXPLAIN off and on; 32 render modules never read the switch.`
  - Both `git diff` commands print nothing.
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

- **Checks:**
  - check-ir's water-cycle assertions: icons and subject;
  - check-explain-render's exit-6 group: every Node surface;
  - the water step of check-shapes-browser: the studio, the story as it plays, SVG, PNG, animated HTML, /s, /e and the
    MP4 snapshots.
- **Commands:**
  - `node --import tsx scripts/check-ir.ts`
  - `node --import tsx scripts/check-explain-render.ts`
  - `ENGINE=chromium npm run check:shapes:browser`
- **Output** (the trial merge):
  - check-ir: `IR checks passed: 16. ... The water cycle under the domain resolver: 6 nodes (Ocean concept_card/generic, Evaporation water_cycle/needs-review, Clouds cloud/exact, Precipitation rain/needs-review, Rivers and runoff river/exact, Groundwater aquifer/exact), 0 software-family icons, Ocean not a coral reef, subject general.`
  - check-explain-render: `PASS: 15 explain render checks (... exit 6: the water cycle through resolver domain, node.rep the resolver's answer, every Node surface free of software icons and captions).`
  - check-shapes-browser: `exit 6 (EXPLAIN=staff, admin): the water cycle pasted as Archie IR draws no software in the studio, story, chips, SVG, PNG, animated HTML, /s, /e and MP4 frames`. In detail:
    - studio canvas: 0 software icons;
    - the chips: ocean Generic stand-in, evap Needs review, cloud Exact match, rain Needs review, river Exact match,
      ground Exact match;
    - the story: 10 distinct live canvases while it plays;
    - the SVG export equals Node, and the PNG rasterises it;
    - /s and /e equal Node, and `project.json` has subject general and no rep;
    - the MP4: 582 frames from 522 snapshots, none with a software icon or caption.
  - With EXPLAIN unset, the same paste gives today's legacy drawing, with no chips.
- **Why it waits:**
  - These checks need WS-A's resolver profile 2, `compileIr(..., {resolver:'domain'})` and `finishExplain`, so they
    exist only on `wip/p2-followups`.
  - At f7a3025, check-explain-render has 14 groups. It proves honest rendering on a hand-built general diagram only.
- **Commits:** 629e7e8 (check-ir, on `wip/p2-A-resolver`); 09fadd4 and 4d2b4c9 (on `wip/p2-followups`).

### Exit 7: the vaccine lesson

- **Checks:**
  - check-claude sections 30, 31 and 33, on the mock: grounded, 2 calls, a projected cost of at most $0.003, and the
    compact-only profile-2 chain;
  - in `check:switches`: `R21-staff-admin`, `R21-on`, `R21-script`, `R21-extract-fallback-*` and `R21-forceluna`;
  - `scripts/eval-lesson.ts`: live, or the owner's written sign-off on the projection (plan WS-F, "Exit 7 is met only
    when").
- **Commands:**
  - `node --import tsx scripts/check-claude.ts`
  - `npm run -s check:switches`
  - `node --import tsx scripts/eval-lesson.ts --mock --out <dir>`
  - after approval, the live run: `node --import tsx scripts/eval-lesson.ts --live --arms haiku,luna --cap 1`
- **Output** (the trial merge):
  - check-claude passes with "the vaccine topic in 2 calls with every component citing a script line, drawn at
    profile 2 with 0 software-family icons and none it prohibits, subject general and each node.rep its own report, at
    a projected $0.001047 cold, $0.000702 warm and $0.001214 at bytes/3 (cap $0.003)".
  - `R21-staff-admin`, on the built Worker:
    - a 200 with 9 components, each citing a script line;
    - 0 software-family icons, 0 prohibited, subject general, and node.rep equal to each report;
    - 2 Anthropic calls and 1 credit;
    - `cost_micros` 1047, equal to both calls at list price.
  - `R21-script`, `R21-extract-fallback-claude` and `R21-forceluna` assert the same on their own chains.
  - `eval-lesson.ts --mock` (no model was called; the costs come from the mock's price table):
    - haiku arm: 41 of 41 drawn, 100% grounded, 0 prohibited, 0 software icons, vaccine subject general, a mean of
      $0.00065 per lesson: PASS;
    - luna arm: the same, at $0.00074: PASS.
- **Status: projected, not measured.**
  - At f7a3025 the grounding and cost assertions pass.
  - The icon and subject half exists only on `wip/p2-followups` (18c76e7): 0 software-family icons, none of
    injection_mold, reactor, service, external or episodic, and subject general.
- **Note from the follow-up review:** every vaccine component is drawn as `concept_card`, with status generic and an
  empty shortlist. The assertions hold, but they would also hold for a resolver that gave up on every concept.
- **Commits:** 986cc48 (WS-F); 564b7e9 (finishExplain in the generate route); 18c76e7 (the icon half).

### Exit 8: startup and art

- **Check:** `scripts/check-startup.ts`, gates (a)-(j) (D14), run after `npm run build`. Gate (b) is deploy.mjs's
  parse of the "Worker Startup Time" that Cloudflare reports on a staging deploy.
- **Commands:** `npm run build`, then `npm run -s check:startup`
- **Output** (the trial merge): `PASS: 21 startup and bundle gates against the baseline at 8a68dbc`.

  | Gate | Measured | Limit or baseline |
  |---|---|---|
  | (a) startup | 23.4 ms non-idle (runs 32.6, 22.9, 23.4) | baseline 27.1 ms; limit 400 ms |
  | Art in dist/server | 14.05 MB raw, 491.3 KiB gzip, in 1 chunk; no library art in the RSC output | baseline 28.10 MB in 2 chunks |
  | Worker non-art code | 848.3 KiB gzip, +50.2 KiB | budget +60 KiB |
  | Client home art | 14,051,455 B | unchanged |
  | Client home non-art code | +6.8 KiB | budget +40 KiB |
  | (j) kit art | 5.1 KiB gzip, one copy in each of 3 chunks; no shape compiler | — |

  Per-id art is complete.
- **At f7a3025** (a1e4384's run on the same code): 21 of 21 gates pass.

  | Measure | Value |
  |---|---|
  | Startup | 31.4 ms (runs 28.8, 48.6, 31.4) |
  | Worker non-art code | +22.0 KiB |
  | Client home non-art code | +6.3 KiB |

- **Budget note.** WS-A takes the Worker's non-art growth from +22.0 KiB to +49.7 KiB (the WS-A trial, 8cbd644), and
  the follow-ups add 0.5 KiB. That leaves 9.8 KiB of the +60 KiB budget. Most of the growth is a new SSR chunk,
  `ssr/_next/static/domain-*.js`, at 23.7 KiB gzip. Startup does not move.
- **Open:** gate (b) waits for the staging deploy.
- **Commits:** 506e776 (WS-E), merged at c203522. Gate (j) comes from 222404c, in a91ed59.

## Phase-exit gates (plan section 5.1; phase-plan.md:51 and :198)

| Gate | Status | Command | Output |
|---|---|---|---|
| Cumulative `check:switches` | **Met**, at f7a3025 and on the trial merge | `npm run build`, then `npm run -s check:switches` | Trial: `PASS: 287 values pass, 0 fail, 0 not run, 3 not applicable, 1 waived, across 27 rows, in 890 s`. EXPLAIN row: 36 pass, 1 not applicable (DEPICT and EXPLAINERS). Browser pass in Chromium: 25 of 25. At f7a3025 (a1e4384): the same counts, in 1277 s |
| `check:switches:browser` and `check:shapes:browser` on Chromium, WebKit and Firefox | **Chromium: met.** **WebKit and Firefox: waiting on owner.** The owner either approves one `workflow_dispatch` run of `.github/workflows/browser-matrix.yml` or signs a P2 waiver | `ENGINE=chromium npm run check:switches:browser`; `ENGINE=chromium npm run check:shapes:browser`; on GitHub: Actions, "Browser matrix", Run workflow | Trial: `PASS: 24/24 browser checks in Chromium 141.0.7390.37 on the built Worker` and `PASS: check-shapes-browser on chromium: 11 pass, 0 fail, 0 not applicable`. At f7a3025 (a1e4384): 24 of 24, and 9 of 9 twice. WebKit and Firefox have not run |
| Staging smoke | **Waiting on owner.** It has not run. It needs the staging deploy with `EXPLAIN=staff` after the P1 sync point, and `ADMIN_EMAILS` on staging | `npm run smoke:staging`, run by the owner with an admin cookie | Dry mode only, from WS-E: `--dry-run` prints the requests (`scratchpad/outputs/p2-review/staging-smoke.dry-run.json`) |
| Final `check:engine` (the section 5 order) | **Met at f7a3025. Fails on the trial merge**, at check-resolver (exit 1) | `npm run -s check:engine` | f7a3025: exit 0, in 52 s. Trial: exit 1 at check-resolver; every entry after it passes when run on its own |
| The checks that must stay green on every wave | **Met**, at f7a3025 (a1e4384's run) and on the trial merge | See the section 8.4 record below | All pass |

## Section 8.4 on the trial merge of `wip/p2-followups`

**The trial merge.**
- Command: `git merge --no-ff wip/p2-followups` (4d2b4c9) onto f7a3025.
- It was made on a detached HEAD in the integration worktree, as fe22904. The integration branch did not move.
- f7a3025 is an ancestor of 4d2b4c9, so there was no conflict, and the merged tree is 4d2b4c9's tree (b68888f).
- WS-A's freeze order (619c7d2, 75d741e, 216fdbe) is in its history.

**Step 2.**
- `npx tsc --noEmit -p .`: exit 0.
- Lint: 298 errors and 125 warnings over 471 files.
  - 9bcd21b had 298/125 over 467 files, and the WS-A trial 298/125 over 470.
  - Compared file by file, no file's counts changed. The new files have 0 errors and 0 warnings.

**Step 3.**
- `npm run -s check:engine`: **exit 1, at check-resolver ("exit 1 (strict)")**.
  - These pass before it: check-ir (16), check-import (31), check-facts (7) and check-budget ($0.03194 worst case,
    against a $0.05 cap).
  - Every entry after it passes when run on its own:

    | Check | Result |
    |---|---|
    | check-compact | pass |
    | check-claude | pass |
    | diagram-lint --gate | pass |
    | check-render-golden | 24 × 28, byte-identical to 8a68dbc with EXPLAIN off and on |
    | check-explain | 13 |
    | check-kit-golden | 12 |
    | check-shapes | 9 groups |
    | check-explain-render | 15 groups (14 at f7a3025) |
    | check-art | 7 |

- check-resolver: as under exit 1 above.
- `npm run -s check:web`: pass.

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
- `npm run build`: exit 0, in 29 s. It was the only vinext build in this worktree.
- On the local runtime: check-shares 23 and check-persistence 33 pass.
- check-art after the build: 8 checks; 385 files byte-equal.
- `npm run -s check:startup`: 21 of 21 (see exit 8).
- Cumulative `npm run -s check:switches`: 287 pass, 0 fail, 0 not run, 3 not applicable, 1 waived, across 27 rows,
  in 890 s.

**Step 6.**
- `npm run check:shapes:browser` (Chromium): 11 pass, 0 fail.
- `npm run check:switches:browser` (Chromium): 24 of 24.

**Step 7.** All of these diffs are empty:
- `git diff 8a68dbc` on `share-renders.json`;
- `git diff 503dda7` on `render-golden.json` and `render-golden/`;
- `git diff f7a3025` on `shapes-golden.json`, `share-renders-v2.json`, `kit-golden.json`, `lib/shapes`, `lib/art`,
  `kit-art.{ts,json}` and `registry-data.json`.

Of the render-side folders `lib/architecture` and `lib/studio`, the trial changes only `generate-compact.ts`: it now
imports WS-A's types and calls `resolveIcon` directly, with the same function and arguments as before (564b7e9).

**Step 8.** The record is here and in the commit that adds this report, because no merge commit was made.

**Clean-up.** dist/, public/art and .wrangler were deleted afterwards, and the worktree was returned to the
integration branch.

## Still open

**Blocking the P2 exit**, in the order in which they unblock each other:
1. **The exit-1 decision, in the founder's own words.** See plan section 9, first row, and "Open for the founder" in
   the README on `wip/p2-A-resolver`.
   - The decision has three parts:
     - f03: (a), (b) or (c);
     - confirm or overturn the strict reading;
     - confirm or overturn the held-out exposures.
   - It blocks the WS-A merge, exit 1, exit 6, and the icon half of exit 7 on the integration branch.
2. **The live lesson eval, with the founder's Claude key.**
   - It needs `STAGING_ANTHROPIC_API_KEY` (or `ANTHROPIC_API_KEY`) and a spend approval that covers Anthropic and
     OpenAI: Haiku about $0.10-0.30, Luna about $0.05, with a hard cap of $1. Alternatively, the run can be narrowed to
     `--arms haiku`.
   - It runs `eval-lesson.ts --live`. The gate:
     - 100% grounding;
     - 0 prohibited;
     - a mean of at most $0.003 on the haiku arm;
     - `count_tokens` of at least 512 for `LESSON_SYSTEM`.
   - Without the live run, exit 7 is met only by the founder's written sign-off on the projected cost.
3. **WebKit and Firefox.** This needs one of:
   - one approved `workflow_dispatch` run of `browser-matrix.yml`, which needs no secrets and deploys nothing;
   - a written P2 waiver covering the browser half of exits 4 and 5.

   The new exit-6 browser steps patch `URL.createObjectURL` and `fillText` in the page. They are proven on Chromium 141
   only.
4. **The P1 sync point** (plan section 8.5).
   - After the P1 exit and the 4-6 Nov freeze: merge `develop` into the integration branch once, resolve F's and E's
     files with their owners, and rerun the whole section 8.4 checklist.
   - `wip/p2-E-ci` (dc86491, the CI gates) is not in `develop` yet. It lands through P1's process.
5. **The staging deploy with `EXPLAIN=staff`**, from develop to staging, no earlier than 7 Nov. It also gives exit 8
   (b).
6. **`ADMIN_EMAILS` on the `archie-anie-staging` Worker**, set as a secret and checked there.
   - Staging's config lists no admin.
   - Without it, `EXPLAIN=staff` admits nobody, and the staging smoke cannot sign in as staff.
7. **The staging smoke**, run by the owner:
   - `npm run smoke:staging`, with an admin cookie; it spends a few cents of model time;
   - `--with-shapes` no longer waits on LIC-5.

**Not blocking P2, but needed before `EXPLAIN` goes past staff:**
- **The status-chip UX review.** The screenshots are in `scratchpad/int-w4f/review` (this run),
  `scratchpad/int-w2d/review` and `scratchpad/outputs/p2-review/chips-*.png`.
- **The media-cue side effect of profile 2**: a software diagram can turn honest. The owner picks one fix, or keeps the
  plan's lists:
  - drop stream, channel and subscriber from DOMAIN_CUES2's business cues; or
  - make subject general require a domain that the IR states.
- **Workers Paid**, confirmed on the Cloudflare account before the first production deploy that carries P2.

**Follow-ups the reviews found, for the builders:**
- **Exit 6 in Node does not run the Worker's share code.** `shareBody` and `expectedShare` in
  `lib/studio/share-page.ts` are checked only by check-shapes-browser. Add `expectedShare(...).published.page/embed`
  and `drawn().readme` to the water group.
- **Some `node.rep` assertions check a function against itself.** check-claude and check-switches compare against
  `repOf`, the same function that `finishExplain` uses. Only check-explain-render recomputes the answer from
  `resolveIcon`.
- **The caption checker can raise a false alarm.** `scripts/lib/software-captions.ts` compares serialised tooltips with
  `escapeXml(description)`. Decode entities before any fixture with an apostrophe or quote is added.
- **Stale LIC-5 text, outside f7a3025's scope:**
  - `docs/ops/environments.md:185`
  - `docs/strategy/agents-mcp-2026-10-15.md` (:460, :505)
  - `marketing/explainers/kit/README.md:15`
  - `marketing/explainers/DAILY.md:79`
  - the library-icon ban in `marketing/explainers/tools/rules.mjs` (:15, :67, :79). Lifting that ban is the owner's
    choice.
- **The LIC-5 list of uses** is the integrator's reading of the founder's statement. The founder may correct it.
- **The plan:** section 8.2 ("Waits on WS-A merged") and section 12 need updating at the WS-A merge.

## After the founder's exit-1 decision

1. Each of (a), (b) and (c) changes `wip/p2-A-resolver`:
   - (a) changes the resolver;
   - (b) adds an "Amend the founder set" commit;
   - (c) changes check-resolver.

   The first score stays on record.
2. Merge `wip/p2-A-resolver` into the integration branch with `--no-ff`, and run section 8.4.
3. Then bring in the four follow-ups: 564b7e9, 18c76e7, 09fadd4 and 4d2b4c9. They touch no WS-A file.
   - Either merge `wip/p2-followups`, or rebuild the four onto the WS-A merge, as the follow-up review advised. The
     rebuild keeps ed94518 off the branch. ed94518 merged an untagged tip, a recorded deviation from plan 8.2.
   - Rerun check-explain-render, check-claude, `eval-lesson.ts --mock`, the R21 rows and check:shapes:browser. A
     different f03 fix can move the water-cycle or vaccine icons.
4. Update this report for exit 1, exit 6 and the icon half of exit 7.

## Evidence

- **This run:** `scratchpad/int-w4f/logs`.
  - `t-summary.txt` is the trial merge; `h-summary.txt` is check:engine and check:web at f7a3025.
  - Also: `scratchpad/int-w4f/switches/matrix.json`, `scratchpad/int-w4f/shapes-browser`,
    `scratchpad/int-w4f/switches-browser` and `scratchpad/int-w4f/eval-lesson-mock`.
  - The tools are in `scratchpad/int-w4f/tools`.
- **The WS-A trial merge** (8cbd644, f7a3025 plus 9a64c6e): `scratchpad/int-w4a/logs`.
- **The video-fix merge**, on 9bcd21b's tree: `scratchpad/int-w3v/logs`, and a1e4384's message.
- **The follow-up review**, with its mutations: `scratchpad/p2rv-FU-tools`.
- **Each wave's section 8.4 record** is in its merge commit on the integration branch: 503dda7, ca4b0aa, c203522,
  cb5a34d, a91ed59, 986cc48 and a1e4384.
