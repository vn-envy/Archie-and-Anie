# P3 build plan: Explain anything

This is the architect's plan for Phase 3 of `scratchpad/plan/phase-plan.md` (lines 338-374). It was written on 20 Oct
2026 against `claude/kind-dijkstra-h8zoyu` at **a3cff9d** (the "P3 base"), and revised the same day after three reviews
(section 13), then again to fold in the reviewed lessons from the MIT-licensed Anatomy skill (section 14; source
`scratchpad/p3/anatomy-lessons.md`; the plan before that fold is `scratchpad/p3/plan-before-anatomy.md`), then a third
time after three reviews of that fold (section 13, "Round 2"; the plan before it is
`scratchpad/p3/plan-before-fold-review.md`). At that commit P2 is built and merged, all 8 P2 exits are met, and P2 waits on its phase-exit gates
(`docs/strategy/p2-exit-report.md:17-18`). The plan is built from five read-only maps of that tree (structure, shapes and
resolver, narration and export, P2 state, strategy) and the reviewers' probes. All probes ran in throwaway worktrees with
credentials stripped. Nothing in the repo was changed to write this plan. It will become
`docs/strategy/p3-explain-anything-plan.md`.

Each builder works in its own worktree, on its own branch `wip/p3-<ID>`. The integrator merges the branches in waves
(section 8) into the P3 integration branch `claude/p3-explain-anything` (D1), which is cut from
`claude/kind-dijkstra-h8zoyu`. A builder who has not seen any earlier conversation should be able to start from this file
plus the files it names.

Paths are repo-relative unless they start with `scratchpad/`, which means the planning session's scratchpad (probes,
sketches and extracts that are not in the repository). Anything a builder needs from there is copied in by the
workstream that uses it, and the file says so.

"The integrator" is the session that merges waves and runs the full checks. It is never the WS-A builder (the resolver
tuner), because it reads things the tuner must not see (D3, section 8.4 step 8).

---

## 0. Ground rules for every builder

- **Worktree.**
  - WS-0 (both parts), WS-A, WS-B and WS-E branch from `claude/kind-dijkstra-h8zoyu` at a3cff9d on day 0, each limited
    to the files section 8.3 gives it before the WS-0 merge. A, B and E merge `claude/p3-explain-anything` on day 3,
    after WS-0 has merged, before they touch any file WS-0 created.
  - WS-C, WS-D and WS-F branch after WS-0 has merged:
    `git -C <repo> worktree add -b wip/p3-<ID> <scratchpad>/wt-p3-<ID> claude/p3-explain-anything`.
  - Run `npm ci` in the new worktree. Remove the worktree when the branch has merged.
- **No paid APIs, credentials stripped.**
  - Run every command through an env-stripping wrapper (template: `scratchpad/int-w2d/tools/env.sh`) that unsets every
    `*_API_KEY`, `*_TOKEN` and `*_SECRET`, plus `DODO_*`, `STAGING_*` and `PROD_*`.
  - Claude paths are built and tested against `scripts/anthropic-mock.ts`. Luna is reached only through the mocks in
    `scripts/switch-worker.ts` and `scripts/check-claude.ts`.
  - The shape render-and-critique loop is the builder's own Claude Code session reading the PNGs that
    `scripts/shape-draft.ts` writes. No script calls a model.
- **Ownership.**
  - Edit only the files your stream owns (section 8.3). For a change in someone else's file, ask that stream or the
    integrator.
  - WS-0 lands every seam that two streams would otherwise share: the dispatcher and geometry seams in `render.ts`,
    `packetShape`'s third argument, the studio mounts and guards in `diagram-studio.tsx` and `studio-tab.tsx`, the
    kit-art hook and the strict export wrapper, the `planView` call in `compile.ts`, `publicProject`'s version rule, and
    the golden substitution in both share-render digests.
- **History.** The integrator merges with `git merge --no-ff`, so the freeze commits of WS-A and WS-B survive in order.
- **Byte identity is the default.**
  - Unless this plan names a change, every output for existing inputs stays byte-identical.
  - `scripts/check-render-golden.ts` is the referee. Its digests are pinned to 8a68dbc, and it never gets an
    `--update`.
  - Section 6 lists every frozen fixture. `git diff` of those files against their pin must stay empty (section 8.4,
    step 7). The P3 pins start at a3cff9d and move only through a reviewed "Re-base P3 pins to <sha>" commit (8.5).
- **Held-out discipline (D2, D3).**
  - Builders run `check-resolver.ts --dev-only` only. It never resolves a held-out case of either set.
  - The integrator's default run (inside check:engine) gates the founder held-out floor as **pass or fail only**, and
    prints no held-out aggregate and no 77-concept share. Only `--exit` prints them, once, at the exit run.
  - The fresh held-out third is never resolved before WS-A step 9.
  - **No builder opens the held-out rows** of `scripts/fixtures/resolver/founder77.json` or any row of
    `scripts/fixtures/resolver/fresh-p3.json`. That covers WS-A's tuner, WS-B's sidecar and spec authors and WS-F's
    template authors. Sidecar `useWhen` and `distinguish` text and template art are written from the object, the spec
    list and the dev cases only. Any exposure is recorded in `docs/evaluations/founder-set-2026-11/p3-exposures.md`.
  - Nobody tunes the resolver, or indexes a shape, before the fresh set's freeze commit (WS-A step 1), and every such
    commit descends from it (8.4 step 8).
- **Art seams.**
  - Library art comes only from `artFor(id)` (`lib/art/source.ts`).
  - Kit art comes only from `kitArt(id)` (`lib/architecture/kit-art.ts`), which becomes a chain in WS-E.
  - Kit specs come only from `specFor(id)` (`lib/shapes/registry.ts`), which becomes a chain in WS-E.
  - Never import `kit-art.json`, `kit-art-all.json`, `registry-data.json`, `isometry-data.json` or `lib/art/bundled.ts`
    directly.
  - No runtime module imports `lib/shapes/kit/isogen.ts` (`createKit`) or the shape compiler. Only `compile.ts`,
    `validate.ts` and scripts do. check-startup gate (j) enforces it.
  - The same holds for the geometry gates (`lib/shapes/depth.ts`, `lib/shapes/seat.ts`) and for anything under
    `scripts/`: no file in `app`, `lib` or `components` imports them (D31's guards).
- **Client-only lazy imports carry the SSR guard.** The SSR build compiles client components too, so an `import()`
  that only the browser runs is still emitted into `dist/server` and counted by gate (e). Every such import in a P3
  file, and the studio importer's (studio-tab.tsx:135), sits behind the repo's own pattern: `if(import.meta.env.SSR)`
  first, which the SSR build folds to a throw or a no-op (video-dialog.tsx:19, :24-26). check-startup (j) asserts each
  guarded module's marker is absent from `dist/server` (section 7).
- **Planted controls (every new gate).** Each new gate evaluates a planted fault in the same run and fails if the control
  passes: G6, G8, G9, G10 (each item), G12, G13, the kit-2 detail role, the motif check, the router lint (D34), the
  flash check (D36), check-player-a11y's looping frame loop (D35), check-player-parity, check-captions, the safe-box
  check of check-captions-browser, the review-record check (D33), build-shapes' kit-1 refusal and every new import
  guard. Each step that adds a gate names its controls. Every sweep asserts a non-zero sample count. The browser matrix
  fails if no engine ran a frame-hash step: today check-shapes-browser.mjs:466-467 reports a skipped MP4 hash step as
  "not applicable", and the run still passes.
- **No GPU** (D37). P3 has no shaders, no WebGL and no WebGPU.
- **Anatomy (section 14).** Its ideas are reimplemented from our own reading and from published sources. No builder
  copies its code, text or images, and nobody runs its scripts.
- **Render modules never read EXPLAIN.** The static guard in check-render-golden is extended to every new render
  module (WS-0).
- **P1 files and P4 files.** No P3 commit touches a P1 file before the P1 sync point (section 8.5). Three more files
  that P1 may still change are on a watch list (8.5). P3 hands the files Phase 4 shares to P4 at the `p3-shared` tag
  (8.6).
- **P1 preempts P3 for the owner.** Any owner task P1 needs comes first. A P3 review that would collide slips, its due
  date moves, and the builders do non-review work. The tripwire (section 9): with 2 counted reviews outstanding, no
  new counted review goes out. Counted reviews are the shape batches, P, R and the re-amendment sheets; the fact
  review, synonym lists, adjudications and decisions are not counted. A slip beyond the slip budget (section 9) moves
  named steps, never a gate.
- **Dark by default.**
  - Every P3 behaviour is triggered by data, or shown to explain viewers only.
  - The triggering data: `Architecture.view`, `edge.carries`, `edge.say`, `flow.say`, `presentation.stepDwell`, a dwell
    above 7, a P3 `cs_` id, or an export that asks for captions.
  - Production `EXPLAIN` stays unset until the P2 exit, then becomes `staff`, then `on` at the P3 exit (section 8.7).
- **Phase dates.** The phase plan dates P3 to 3 Dec – 6 Jan. Starting now (D1) is safe because everything ships dark.
  It lets P3 hand P4 its shared files by the `p3-shared` tag on day 20 (18 Nov), well before P4 starts on 3 Dec, and it
  lets the flip land before the 22 Dec – 11 Jan holiday trough.

---

## 1. Scope (verbatim) and what is out

**Goal (phase-plan.md:340):** "Processes outside software draw in the house language and structure: people, health,
civics, food, media and science, as cycles, journeys and timelines, narrated and captioned."

**Deliverables (phase-plan.md:342-356), verbatim:**

- **Shapes.**
  - "Person v2 with stand and sit poses and 12 role props."
  - "About 60 Level-2 specs, authored by Claude in a render-and-critique loop and reviewed by you on 6-state contact
    sheets with 24/32/64 px strips."
  - "Resolver indexing of approved specs."
  - "G6 and G8 raster gates and the motif-collision registry, in scripts."
- **Structure.**
  - "An IR `kind` statement with three engines: cycle (a ring with fixed arc paths on a solid iso track), journey
    (lanes keyed by global topological index) and timeline."
  - "Process-with-feedback, with feedback edges kept out of SCC ranking."
  - "Fixed paths in `routeEdges`, and slot captions."
- **Narration.**
  - "`carries=` packets."
  - "`say=` narration with dwell up to 20 s."
  - "SRT/VTT export."
- **Templates and export.** "10 tier-0 templates with remix; 9:16 safe zones."

**Owner (phase-plan.md:358), verbatim:** "About 6 h of shape review in batches of 10. Recruit 5 blind reviewers. Approve
the headline change and the "Next" strip update." This plan's estimate is about 8 h of shape review (7 batches of 10, a
2-figure preview and a redraw round) and two reviewer cohorts (D7, section 9).

**Dependencies (phase-plan.md:360), verbatim:** "P2 kit and render path. The LIC-1 replacement, if narration exports
should carry sound."

**Exit criteria (phase-plan.md:362-372):**

1. "Generic concepts ≤20% on the founder set (48–52% today); 0 wrong-exact; 0 prohibited; the held-out third scored
   once."
2. "Blind naming by 5 reviewers: ≥80% top-3 at 64 px and ≥60% at 32 px. 0 motif-collision flags."
3. "Water cycle, restaurant, hospital, bill to law and fundraising render in their expected kind, with: 0 router
   fallbacks; 0 corner touches; clockwise ring order; monotonic chronology."
4. "The 20 existing projects stay byte-identical through the layout dispatcher."
5. "SRT timings are within 1 frame of the MP4."
6. "All 10 templates export a captioned 9:16 MP4 of 60 s or less."

"Then `EXPLAIN=on` and the headline becomes "Show how anything works."" (phase-plan.md:374).

As for every phase (phase-plan.md:198), the exit also needs the cumulative `check:switches` matrix green on the
release-candidate build, plus `check:switches:browser` on Chromium, WebKit and Firefox, plus the staging smoke. Section 5.1
names the harnesses.

**Correction to exit 1's baseline.** "48–52% today" is the pre-P2 profile-1 figure: 37 of 77, 48.1%. P2's explain profile
(profile 2) counts person stand-ins as generic, and measures **45/77 = 58.4%** at a3cff9d (check-resolver.ts:264;
p2-exit-report.md:100): dev 30 of 52, held-out 15 of 25. Exit 1 is measured on profile 2 (D2). So P3 must take at least
30 concepts off generic, with no prohibited or wrong-exact pick coming back. All 25 held-out cases accept `generic`, and
9 accept only `generic`. Of the 30 dev generics, 10 accept only `generic` and 20 accept a catalogue icon.

**Definitions the phase plan leaves out.** Where they are defined at all, it is only in the judged design
(`scratchpad/report/result.json` `design.judged`, extracted to `scratchpad/p3strat/judged.txt`) and its three proposals
(`scratchpad/p3strat/proposal{0,1,2}.txt`). This plan fixes them in section 2. Every builder follows section 2, not the
proposals.

**Carried into P3 by P2** (not in the phase plan's P3 text; Appendix E is the full ledger):
- f03 and the general water rule, measured on a fresh held-out set (decision (A), 19 Oct);
- f06 drawn as feedback_loop;
- the generic share;
- the 9 live word-match picks of 20 Oct;
- the alphabetical tie-break, REQUIRES2 for dashboard and checkout, and the bare `server`/`service`/`queue`/`app`
  software cues;
- the `diagnos\w*` and upload/video/audience/menu cue side effects, and "Push channel" drawing campaign at exact
  ("the owner's call before EXPLAIN goes past staff", p2-exit-report.md:517-524);
- P2 open questions 9, 13 and 14 and risk 18;
- the 4 review follow-ups (p2-exit-report.md:533-542);
- D7's "P3 decides again how [new kit art is] drawn on the Worker", and the client canvas preload gate (P2 plan :101-103).

**Not in P3:**
- `depict`, the Compose panel and user- or agent-authored specs. D17 (registry-only) stays: D24.
- Model-chosen kinds, a planner that infers cycle, journey or timeline, and the kind-trap corpus (D15).
- The flow, map, zoom, comparison and causal kinds.
- Chapters, series export and the cover frame (P6).
- Voice and TTS (P5b), and per-language timing (D17 leaves room for it).
- Moving library art off the client and SSR bundles (P6). P3 moves only kit art and kit specs (D8).
- Snap-to-scaffold editing (D20).
- Any change to `COMPACT_SYSTEM` or `LESSON_SYSTEM`, and new Domain values.
- Pricing changes. The ~5 Dec pricing review decides what Espresso may do with a template.
- The safe area on plain (un-narrated) 9:16 exports, unless the owner extends it at the exit (D11, Q8).
- Shaders of any kind, WebGL and WebGPU (D37). P4's optional WebGL2 layer is P4's, and it comes last.
- Render batch RB-1 (D35; P4's, 8.6 rule 13): every player or page fix that would move a static byte of an existing
  project, and with it any `RENDER_VERSION` bump. ("RB-1", not "R2", so it is never read as Cloudflare R2 storage.)
- New kit-1 specs. Every P3 spec is kit 2; kit 1 serves the P2 six only, and build-shapes refuses a new kit-1 id (D32).
- From the Anatomy lessons (section 14): the lesson handout and tone-step focus (P5); the studio's 10 Hz re-render fix,
  G11's full temporal replay, burst and settle, pop and ink checks, FrameSource compositing, analytic tone bands and
  the phone-class perf run (all P4).

---
## 2. Decisions this plan makes

The phase plan names several terms it never defines. These decisions are binding for the builders. The owner can
overturn any of them; section 10 lists the ones that need an answer, grouped by when the answer is needed, each with a
recommended answer. Until the owner answers, the builders follow the decisions below, except where a decision names its
own deadline and fallback (D10).

| # | Topic | Decision | Proven by |
|---|---|---|---|
| D1 | Branching and start | P3 starts now, on a separate integration branch `claude/p3-explain-anything`, cut from `claude/kind-dijkstra-h8zoyu` at a3cff9d.<br>- `claude/kind-dijkstra-h8zoyu` stays the P2 candidate for the P1 sync (P2 plan 8.5). P2's rule holds: it stays on its branch "until the P1 exit and the 4–6 Nov freeze are over" (p2-explain-foundation-plan.md:1662-1663), so P2's sync merge is on day 13 (Mon 9 Nov) at the earliest.<br>- Whenever the P2 branch moves (fixes, or P2's own P1-sync merge), the P3 branch merges it forward, re-bases its pins (D30) and reruns the whole 8.4 checklist.<br>- P3 reaches `develop` only after P2 has reached `develop` and exited (8.7).<br>- Starting now runs a review-heavy phase beside P1 (lanes A+B). That **overrides** phase-plan.md:114 ("at most two build lanes at once, because founder review is the bottleneck") for P3's build weeks, under the P1-preempts rule and the 2-review tripwire (section 0, section 9). Q1 asks the owner to accept the override. | git history; 8.4 |
| D2 | Exit 1 measure | **"The founder set"** is `scripts/fixtures/resolver/founder77.json`: all 77 non-extra cases, under profile 2, with the metric of check-resolver.ts:264 (`status==='generic'`). ≤20% means **≤15 of 77**.<br>**0 wrong-exact and 0 prohibited** apply to all 77, plus 0 prohibited on the 3 extras. So f03 must leave its prohibited pick through a general rule. The held-out floor of decision (A) stays binding case by case; an improvement is allowed.<br>**Visibility.** Until the exit run, the founder held-out third is gated pass/fail only: a full run prints "held-out floor: pass" or "held-out floor: fail (n cases)", and no aggregate, no 77-concept share and no case id. Builders see the 52 dev cases only (`--dev-only`). WS-A's working target is **≤4 dev generics of 52**, so that the unseen held-out 25 may keep up to 11.<br>**"The held-out third scored once"** is the held-out third of a **fresh set** (D3), frozen before any P3 tuning, never resolved before WS-A step 9, and scored once after the final index commit. It is gated at 0 prohibited and 0 wrong-exact.<br>**Generalisation.** The fresh set's dev and held-out generic shares are reported at the exit against a stated expectation of **≤35% each**. Above it, the exit report says that the founder-set result did not generalise, and the owner decides whether exit 1 is met (Q2).<br>The 66 traps and the new `traps-p3.json` stay at 0 prohibited under both profiles, and profile 1 stays equal to its snapshot. | check-resolver (`--exit` at the exit run) |
| D3 | The fresh set | `scripts/fixtures/resolver/fresh-p3.json`: **60 concepts**, 6 from each of 10 new topics (Appendix B), in founder77's case shape.<br>- Split by 1-based index: divisible by 3 is held out (20); the rest is dev (40).<br>- Written by the integrator from the concept text, the 385-entry catalogue and the approved spec-list **names** only, never from resolver output.<br>- The topics exclude the founder's 10 examples, the 41 topics of `docs/evaluations/lesson-2026-10-20` and the 10 templates.<br>- At least 6 concepts use a bare "water" word that is not a water feature, so the decision-(A) rule is measured here.<br>- The owner reviews the lists (sent day 3, due day 5). **If the owner has not answered by day 6, the integrator's review is final** and the freeze goes ahead. Owner notes that arrive later are recorded in the set's README and **not applied**, since applying them after the freeze would edit a frozen set.<br>- The freeze commit is merged into the integration branch on its own, as a fixture-only mini-merge (day 6), and every later tuning or indexing commit must descend from it (8.4 step 8).<br>- Protocol: WS-A steps 0, 1 and 9, mirroring P2 D15. | git order; check-resolver |
| D4 | Kit shapes in the resolver gates | `accept` and `prohibit` entries may name **`shape:<name>`**, where the name is in `scripts/fixtures/resolver/spec-list.json` (the owner-approved spec list plus the Person v2 names).<br>**Scoring of a shape pick,** the same in founder77, fresh-p3, the 66 traps and traps-p3: it is **prohibited** if `shape:<name>` **or** its sidecar `fallbackIcon` is prohibited; it is **acceptable** only if `shape:<name>` is accepted; it is **wrong-exact** if it is exact and not acceptable.<br>**"Amend the founder set for P3 shapes"** is one commit that covers all 77 cases and the 3 extras, held-out rows included. The integrator (never the tuner) writes it from concept text and the spec list only, before any shape is indexed. It adds `shape:` accepts where a planned shape correctly depicts the concept, and shape prohibits where a planned shape would mislead. It never removes an entry. The integrator's reading of the held-out concept text is recorded as an exposure, as P2's list-writing was.<br>- **The owner's review of the amendment is a hard precondition of the first index commit,** with no fallback. Until the owner has reviewed it, nothing is indexed and A works on the carry items.<br>- It re-records `casesSha256` in `baseline.json` (P2 D15 step 2). The `FINAL` and `FINAL_CASES` pins are unchanged.<br>- check-resolver.ts:236 changes in review to allow `shape:` names.<br>- **Floor failures caused by indexing** follow the integrator-only procedure of WS-A step 6: an owner-reviewed re-amendment, or a narrowed or unindexed shape. Only the integrator's default run at a wave merge and the `--exit` run can fail on them. | check-resolver |
| D5 | Person v2 | **Kit major 2** adds one part kind, **`figure`**: `pose: stand\|sit`, optional `face`, and at most one prop from a closed set of **12**: `medic_cross, toque, gown, briefcase, coin, sheet, gavel, headset, camera, hard_hat, mortarboard, ballot`. These are proposal 0's twelve; the judged plan's ten are a subset.<br>- In kit 2, a figure counts as one solid, and its prop as its one mark.<br>- The motif is re-derived from the shipped customer, team and mentor art (violet person on a disc), since the v3 source is missing. It must match that motif.<br>- **13 registry shapes** (Appendix A, part 1).<br>- Person v2 replaces the profile-2 stand-in (`PERSON2` → `customer`, generic, resolve-icon.ts:163, :319) for **workers and officials only**, through the role rows of section 3.12. The rows apply in every profile-2 domain, software included, because a person is a person.<br>- Consumers (guest, arriving patient, diner, viewer) keep `customer` exact where founder77 accepts it. `person_seated` is not indexed: templates and the picker use it. `person_patient` is indexed only with a care word (bed, ward, admitted, recovering).<br>- Organisation nouns (firm, fund, bank, company, agency, ministry, council, committee) are never persons under profile 2.<br>**The figure is drawn from two static poses, not rigged** (section 14, lesson 11):<br>- P10 draws a fixed list of axis-aligned capsules (pelvis, a P11-lathe torso, head, upper and lower arms and legs) from two literal pose tables, `stand` and `sit`. Joints turn by 0° or 90° only, so every axis is u, v or w and every ellipse stays iso (G2, validate.ts:12-15).<br>- No pose transition in P3. `morph()` shares one paint order and interpolates points linearly (isogen.ts:252-258, :433-441), so its in-between frames are not iso. VERBS has no morph (spec.ts:51). A motion moves the whole figure or a non-figure part, never a limb.<br>- Each pose's paint order is a literal table in primitives.ts. G9 checks it over the capsules, and the kit-2 freeze freezes it (D32). The compiler never reorders.<br>- **Prop frames.** Each pose has three frames, each a point, an axis and the capsule it rests on: **hand** (briefcase, coin, sheet, gavel, camera, ballot), **head** (toque, hard_hat, mortarboard, headset) and **torso** (gown, over the torso and upper legs; medic_cross, on the chest). A prop attaches at its own frame and passes G10 (a) against that capsule, G10 (c) against every other solid, and G6 (d) at ≥12 units. A `sit` figure with no solid under its pelvis fails G10 (b). WS-Ba step 5 draws the frames and the 12 props; `p3-B0` freezes them.<br>- **Redraws after `p3-B0`** are additive (D32): a new `PROPS` value or an optional figure field (for example `propScale`) whose absence draws the frozen bytes. The redrawn shape is a new spec, so a new id; every other figure keeps its bytes and its approval (shapes-golden proves it). This is the path for a figure's "redrawn once" (D7).<br>- **Budget unchanged:** a figure counts as 1 part and 1 solid, its prop as 1 mark, at most 2 figures. The lessons' variant (1 part but 2 solids) is not taken: the capsules are fixed and pre-gated, and a figure, a disc and a seat must fit G1's 4 solids. A planted spec with 3 figures fails G1.<br>- Kit 1's grammar, compiler, ids and bytes stay exactly as shipped (P2 D5).<br>- The form (a kit-2 part, two static poses, three frames) is an engineering default (section 10, Q4); the prop list itself is approved with the spec list (Appendix A, day 2). | check-shapes (G9 and G10 per pose and frame; planted: a hand prop on the head frame fails G10 (a)); check-kit-golden; shapes-golden |
| D6 | G6, G8 and the motif registry | **G6**, at 24, 32 and 64 px, in the light and mono-light states:<br>(a) one silhouette: the alpha ≥ 0.5 mask has exactly 1 connected component holding ≥1% of the frame, at 32 and 64 px (24 px is reported);<br>(b) coverage in [0.15, 0.55] of the frame square;<br>(c) ≥3 tonal levels: distinct `round(L·8)` bins, each holding ≥3% of the opaque pixels, at 32 and 64 px;<br>(d) the distinguishing part (the figure's prop, the glyph, or the part the sidecar names as `mark`) has a shorter screen extent of ≥12 units after fit, from `compileReport`.<br>**G8:** `sim = 0.4·IoU(silhouettes) + 0.6·Pearson(interior Sobel edge maps)` at 64 px, light state, against the 385 library icons and every registry shape. `T` is calibrated: the 95th percentile of the library's own nearest-neighbour similarity, rounded up to 0.01.<br>- A P3 shape whose nearest neighbour is ≥ `T` must name it in its sidecar `distinguish`, or it fails.<br>- ≥ `T+0.10` fails regardless, as a near-duplicate.<br>**Motif registry**, `assets/shapes/motifs.json`: coin or coin stack = money; figure or pawn = person; hex prism or hex layers = model or compute; truck = road freight and delivery; round bot = agent (reference icons `environment`, `reflect`, `sandbox`, `swarm`). Gold stays money-only, as G3 already has it.<br>- **A flag** = a shape matches a motif (by a structural detector, or by `sim` ≥ the motif threshold against its reference icons) while its sidecar meaning is not that motif's.<br>**Calibration** comes before batch 1 is gated: `scripts/calibrate-raster-gates.ts` runs over the 385 library icons and the 6 P2 shapes. Any G6 rule that more than 10% of library icons fail moves to the library's 5th or 95th percentile. The thresholds are an engineering call: the integrator records them in `docs/evaluations/raster-gates-2026-11/README.md` (Q25). The owner approves only the motif list (Q5), because it defines exit 2's "0 motif-collision flags".<br>**Planted controls** (WS-Bb step 1): a two-blob shape fails G6 (a); a shape covering 10% fails (b); a two-tone shape fails (c); a 10-unit mark fails (d); a near-copy of a library icon fails G8 as a near-duplicate; a shape above `T` with no `distinguish` fails; a coin stack whose sidecar meaning is not money flags; a `figure` part in a shape whose meaning is not a person flags.<br>The 6 P2 shapes are reported, not gated.<br>**Engine check of the masks** (section 14, lesson 9): before G6 judges batch 1, check-shapes-browser compares each engine's painted box with Node's fit, within ± half the stroke. It also compares the 24, 32 and 64 px resvg masks with each engine's masks (IoU ≥ 0.97, set in the report). That run is the matrix run of days 10-12, pushed under D26 if the owner says yes to Q27, else dispatched once the owner approves it. If an engine disagrees, or no run has happened, G6 stays report-only for that batch; the owner is told for information only, and no owner action follows. | check-shapes; check-shapes-browser |
| D7 | Blind naming (exit 2) | **Items:** every shape registered in P3 and still active at the exit (57 specs plus 13 Person v2 in Appendix A), each scored on its own. The 6 P2 shapes are shown as controls and not counted.<br>**Reviewers:** two cohorts, each recruited as 7 (5 who take part plus 2 spares): adults outside the team, not the owner, who have seen no contact sheet and no earlier round. Recommended source: P1's Creator Partners who have not seen the sheets; fallback pool: adults from the owner's own network outside the team (Q20). A pilot of 2 more people, who then take part in no cohort, runs the protocol on the P2 six first.<br>**Rounds.** Round 1 (cohort 1, days 20-22) covers batches 1-4 (40 items). The preview P is a go/no-go on direction, not an approval: its two figures are approved and counted in batch 2. Round 2 (cohort 2, days 28-30) covers batches 5-7 (30 items) plus every redrawn item, including round-1 floor failures. If reviews slip past the slip budget, batch 4 moves to round 2 (section 9). Each counted item is named by exactly 5 reviewers who never saw it before.<br>**Stimulus:** light state, the house background, the shape alone, label hidden. All items at 32 px first, then all at 64 px, each in a per-reviewer order from a fixed seed.<br>**Answer:** up to 3 free-text guesses per item, ≤40 characters each; "don't know" is allowed.<br>**Synonyms.** Each item's synonym list (`docs/evaluations/blind-naming-2026-11/items.json`, never in a sidecar or the shape index) names the role or the object as a lay viewer would. A synonym may appear in **only one** list across the registry, so a class word shared by several items ("cell", "molecule", "document", "screen", "person", "people", "figure", "building", "box", "machine", "tool") can never be a hit. A figure's hit names its role or occupation, or its prop together with a person word ("person with a gavel"). WS-B drafts the lists; **the owner approves them** (15 min per round) before the round's freeze commit.<br>**Hit:** any guess matches the list after case folding and plural stripping. The owner adjudicates ambiguous answers from an anonymised sheet, with reviewer and size hidden, and records each call.<br>**Pass:** the pooled hit rate over all counted (item, reviewer) pairs is **≥80% at 64 px and ≥60% at 32 px**.<br>**Floor:** an item named by fewer than 2 of its 5 reviewers at 64 px is redrawn or retired. A round-1 failure may be redrawn once (a new review cycle, D33; for a figure, an additive redraw, D5) and is re-tested in round 2. A round-2 failure is retired. A retired shape leaves the index before the fresh held-out score (8.1).<br>Motif confusions (a guess naming a reserved motif's meaning for a shape outside that motif) are reported. **"0 motif-collision flags"** is the motif check over every P3 shape. | `docs/evaluations/blind-naming-2026-11/`; check-shapes validates the record |
| D8 | Kit art and specs delivery | `lib/architecture/kit-art.json` is **frozen at the 6 P2 ids**, its sha256 pinned. The bundled P2 specs are frozen the same way, in `lib/shapes/registry-p2.json`.<br>- Every registry id, retired ones included, is drawn at build time to **`public/kit/<id>.json`** = `{spec, art}` (all 6 states). Ids are content-addressed and append-only, so the path needs no version directory and never changes for an id.<br>- Picker and chip thumbnails come from **`public/kit/thumbs-<palette>.json`** (`{[id]:{label, svg}}`, one file per palette), fetched when the picker or a shape chip first needs it. No thumbnail draws `kitArt`.<br>- **Client:** `kitArt(id)` is a chain: the bundled six, then the loaded map, then a placeholder (the `concept_card` art, marked `data-kit-pending`) that also schedules the load. `useKitArt(a)` in `DiagramStudio` redraws when the load lands. So no path can throw during a React render: open, draft, sign-in resume, remix, template, generation result, IR import, kept-tab restore and the picker all draw at once and sharpen within one fetch. **Exports and publishing are strict:** they `await prepareProject(p)` and draw under `strictKitArt`, which throws `KitArtMissing` rather than draw a placeholder. If `prepareProject` fails (offline, a 404), nothing is downloaded or published, and the dialog says "Some shapes did not load. Check your connection and try again."<br>- The placeholder is set only in the browser: kit-client.ts's setter sits behind `import.meta.env.SSR`, because client components are also built for SSR. So Node, the SSR build and the Worker never draw a placeholder.<br>- **Worker:** `artIdsOf(a)` (`lib/art/source.ts`) also returns the `cs_` ids of shape nodes, and `withArt` (`lib/art/worker.ts`) fetches those from `/kit/<id>.json` and the library ids from `/art/<ver>/<id>.json`, at most 12 and 30 per share. Its retry also catches `KitArtMissing`. `lib/studio/shares.ts` is unchanged.<br>- **Registry split:** every runtime chunk holds only `lib/shapes/registry-ids.json` (names, ids, kit major and a 20-hex extension of each id's sha256, so 128 bits in all). `assertShapes` checks each posted spec by hashing its canonical text with a pure sha256 (`lib/shapes/sha256.ts`), so the share and SSR paths need no specs. Full specs (`registry-all`) are imported lazily, only by the lesson branch on the Worker and by the client's domain-import chunk, which carries the SSR guard (section 0), so `dist/server` holds exactly one copy; the picker and the IR importer load the specs they need per id. Node gets them through a default module that the build swaps out, as it does for art.<br>- No request compiles a spec. | check-startup (j), (k); R21-p3-kit-per-id; browser rows |
| D9 | Budgets | **The gate as it stands** is check-startup (e). The Worker's non-art gzip (every `dist/server` chunk minus library art; kit art counts as code, check-startup.ts:36-38) may be at most the 8a68dbc baseline + 60 KiB (:369). The client home graph's non-art code may be at most + 40 KiB (:371).<br>**Measured:** +50.1 KiB at 8ecaa31 (848.2 KiB gzip), so 9.9 KiB was left (p2-exit-report.md:372, :375-377); the client home graph is at +6.8 KiB. 8ecaa31..a3cff9d adds lesson code (generate-compact.ts +155 lines, claude.ts, resolve-icon.ts) that nobody has measured: δ.<br>**Gate (e) counts every copy.** A module lands once in each `dist/server` chunk that holds it. On the worktree's built `dist/` (20 Oct 07:32, scanned by marker string, `scratchpad/p3-r3/scan.mjs`): render.ts is in 2 chunks (`shares`, `ssr/render`), project.ts in 2 (`shares`, `ssr/project`), the IR grammar in 2 (`claude`, `ssr/import`), the profile-2 resolver in 2 (`claude`, `ssr/domain`), the registry in 2 (`software`, `ssr/registry`), `mountStory` in 2 (`shares`, `ssr/diagram-studio`), and the studio UI is in `ssr/diagram-studio`. So every P3 cap is a cap per copy times the copies (section 7).<br>**The SSR guard gives room back.** `ssr/_next/static/domain-*.js` (23.1 KiB gzip) and `ssr/_next/static/import-*.js` (49.6 KiB gzip, art not separated) exist only because the studio importer's `await import('@/lib/import')` (studio-tab.tsx:135) has no SSR guard. The domain chunk is most of P2's growth from +22.0 to +50.1 KiB (p2-exit-report.md:375-377). WS-0a adds the guard (section 0); S is what it removes.<br>**Measured on days 0-2, before Q7 and Q13** (WS-E, in throwaway worktrees): M, the Worker non-art at a3cff9d, and δ = M minus 8a68dbc's; the copy count of each host module at a3cff9d; S; the D10 fallback's cost; a prototype of the D35 batch's bytes per copy; δc, the client line's change.<br>**P3 budgets** (section 7):<br>- Worker non-art code ≤ **T = +42 KiB** gzip over M − S, itemised per copy (≤ +27 KiB if the specs and the index come from `ASSETS`);<br>- client home non-art ≤ +30 KiB;<br>- startup under 400 ms;<br>- library art: no growth;<br>- bundled kit art byte-identical (D8 keeps P3 kit art out of every chunk);<br>- static assets ≤ +150 files.<br>**What the owner approves (Q13, due day 3):** gate (e) re-based at M − S, with T itemised. In P2's terms that is **+(50.1 + δ − S + 42) KiB over 8a68dbc**, against P2's +60. If that sum is at most 60, nothing is raised and Q13 is a notice. The client line, cumulatively +(6.8 + δc + 30), needs a raise only if it passes +40. Q13 gives the yes, the `ASSETS` and the no paths, each with its effect.<br>**Order.** WS-E's day-0 commit records the baseline only. Gate (e) is re-based, and P2's 8a68dbc+60 KiB Worker line retired, in a separate "Re-base gate (e) (Q13)" commit after the owner answers, before wave 1. Until then (e) runs as today. After it, the base moves only through a "Re-base P3 pins" commit (D30). | check-startup |
| D10 | Golden policy for the inlined player | Narration needs edits to `mountStory`, and its source is inlined into page and embed (presentation.ts:86). Any edit therefore changes the page, embed, page-nobadge and embed-nobadge digests of all 24 golden inputs, the same variants of `render-golden-v2.json`, **and** both stored-share digests of check-share-render (check-share-render.ts:141-151 and :170-184).<br>- **Policy:** those digests are computed after replacing the inlined player source with the text they were recorded with, through `adoptPlayer` (share-page.ts:31). Neither `render-golden.json`, `render-golden-v2.json` nor `share-renders*.json` is re-recorded. WS-0a lands it with an assertion that at the pin the substitution is the identity for every input.<br>- **Two player pins, two jobs** (D30):<br>  - `scripts/fixtures/render-golden/player-golden.txt`: the `mountStory` text the golden and share digests were recorded with. It is the 8a68dbc text; WS-0a asserts that a3cff9d's is byte-equal (only `playerConfig` changed between them). It is used only for substitution, and it is **never re-based**.<br>  - `scripts/fixtures/render-golden/player-parity-<sha>.txt`: check-player-parity's base. It starts at a3cff9d and is the only player pin D30 re-bases.<br>- check-share-render's kit-shape project uses the **6 P2 ids**, pinned in the check, not `Object.values(KIT_SHAPE_NAMES)`, so registry growth never moves the version-2 digest.<br>- **`RENDER_VERSION` stays 1.** Stored shares keep their bytes, with the base player. New publishes and lazy redraws (a README's first request, another origin) inline the new player, whose drawing for every project without P3 fields is today's.<br>- The **behaviour** is proven by `check-player-parity.mjs`, a differential test (base player against head player in the same page) on 3 engines, and on the minified player taken from a built Worker page.<br>- **The player behaviour batch (D35) rides the same substitution.** It moves no static byte outside the inlined player. Its DOM changes are D35's closed list, all outside the svg: the live-region text, `aria-hidden` on `#status`, and the `tabindex`, inline focus outline and key listener on the page's `main#stage` host. Parity compares the serialised svg, the caption text and the cues as before, plus the host's DOM with exactly that list stripped; check-player-a11y asserts each item on the list. So new shares and embeds change behaviour for everyone (Q7 says so).<br>- **No `RENDER_VERSION` bump in P3.** The Anatomy lessons say any player change forces a bump (check-share-render.ts:139-150, :168-184). That holds without this substitution, and with it no digest moves. A bump would also redraw every stored share on its next view (shares.ts:13-16), and `RENDER_VERSION` lives in shares.ts, a P1 file. Fixes that need a static byte to move wait for render batch RB-1, which is P4's (8.6 rule 13).<br>- **A P2 fix to `mountStory`** fails P2's own check-render-golden and check-share-render, since P2's branch has no substitution. P2 either takes WS-0a's substitution commit (the integrator offers it as a cherry-pick) and then the forward merge needs only a parity re-base, or bumps `RENDER_VERSION` and re-records on its branch; then the forward merge brings the re-recorded share fixtures, and the same "Re-base P3 pins" commit records `player-share.txt`, the text they were recorded with, which check-share-render then substitutes. `player-golden.txt` stays the render-golden text either way.<br>- **Owner's yes needed by day 3** (before WS-D's first `mountStory` edit), because it changes how two referees read their page bytes. **Fallback if refused:** `mountStory` stays byte-identical; WS-D builds a separate `mountNarratedStory` (`lib/studio/story-player-narrated.ts`), chosen only when `config.steps` or `config.safe` is present. No digest moves. Its cost is measured by WS-E on day 2 and stated in Q7: it is a near-copy of `mountStory` (8.6 KiB gzip minified, measured), in 2 server chunks, so up to 17 KiB unless gzip shares it inside each chunk. Under the fallback, D35's batch goes into `mountNarratedStory` too, so it reaches narrated stories only. | check-render-golden; check-share-render; check:player:browser; check-player-a11y |
| D11 | 9:16 safe area | A **narrated** 9:16 export, one that asks for captions or whose project carries a P3 field, keeps its words inside the text-safe box **x 54..950, y 231..1497 at 1080×1920** (marketing/explainers/kit/src/frame.ts:6-21), scaled by the short side. "Pictures may run under the platform UI; words may not."<br>- The title, the diagram rect, the captions and the footer text sit inside the box. The player clamps captions to `config.safe` only when the video passes it.<br>- **Every other export is unchanged**: plain 9:16 exports of every existing project, and 16:9, 1:1 and 4:5. check-video's assertions for them stay as they are.<br>- Today's plain 9:16 exports clip captions up to 84 px off the frame. Extending the box to them is a separate owner decision at the exit (Q8), as one signed commit with 9:16 geometry assertions added to check-video. | check-captions-browser; check-video |
| D12 | Exit 5 and exit 6 terms | **Cue:** one story step's caption.<br>- Start = the video time when typing begins: `title + (step.start + 0.9)/speed`. The eyebrow ("NN / MM") shows from +0.7 s and is not counted.<br>- End = when the words fade out: `title + (step.read + 0.15)/speed`. The last step ends at the story's end.<br>- Text = `say`, else `description`, else `label`.<br>**"Visible"** (for the probe): the first frame in which the caption group of step i holds at least one typed character of the step's own text; the last frame in which it still holds one at non-zero opacity.<br>**"Within 1 frame":** \|cue edge − frame time\| ≤ 1/fps at 30 fps, on the pre-encode frame timeline and on decoded MP4 frames.<br>**"Captioned":** burned-in captions inside the safe area **and** an SRT and a VTT sidecar from the same schedule. Burned-in captions exist only with component pop-ups on (story-player.ts:384), so a captioned export requires `presentation.popups`, and the exporter refuses `captions:true` without it.<br>**"MP4" in CI:** the container that Playwright Chromium writes (VP9/Opus). One H.264 export of the 10 templates, on the owner's machine, is a recorded exit artefact.<br>**"60 s or less":** frames/fps ≤ 60.0 at speed 1. | check-captions; check-captions-browser |
| D13 | Expected kinds (exit 3) | Water cycle = **cycle**; restaurant = **journey**; hospital = **journey**; bill to law = **process**, with feedback veto→floor; fundraising = **timeline**.<br>- Frozen in `scripts/fixtures/layouts/expected.json`, with the ring order and the chronology of each fixture (Appendix D).<br>- The owner reviews it (15 min, sent day 3, due day 5) before the engines are tuned.<br>- The five fixtures are the IR of the five matching templates. | check-layouts |
| D14 | IR syntax | Version 2 only (section 3.2): `kind`, `loop`, the concept options `at=`, `slot=` and `order=`, the relation options `carries=` and `say=`, and the story option `say=`.<br>- **Lanes are the top-level groups** under `kind journey`. There is no `lane` statement.<br>- The statement word is `kind`, as the plan says. It is a different syntactic position from the concept option `kind=`.<br>- In a version-1 text, each raises exactly version 1's error. | check-ir |
| D15 | Who chooses a kind | **Explicit only:** templates, pasted version-2 IR, and the studio's "Show as" control.<br>- The lesson chain adds `kind process` when its drafted IR has a `feedback` relation. That is lesson-only, and it dissolves 9 of the 22 multi-node SCCs in the live lessons.<br>- No cycle, journey or timeline inference, no prompt change, no kind-trap corpus.<br>- Document generations cannot carry a kind: they stay version 1, and acceptLine is unchanged. | R21-p3-lesson-feedback; R21-doc-identical |
| D16 | Feedback edges | Recorded only in `view.feedback`, and only when the IR declares a kind or the lesson chain sets process. Without a view, `feedback` stays `event` (model.ts:37) and today's layout runs. So no existing diagram and no document generation changes. | check-render-golden; check-ir |
| D17 | Narration and dwell | **Text:** `say=` per arrival step (on a relation) and for a story's start (on the story). Stored as `Edge.say` and `Flow.say`, version 2, ≤240 characters. `say` belongs to the edge, so two flows that both use an edge share its narration; the narration panel says so ("Also narrates step 3 of Refund"). Per-flow narration is not in P3.<br>**Dwell of a step:**<br>- `presentation.stepDwell[flowId][edgeId \| '^start']` if set;<br>- else max(node dwell, words/2.5 rounded up to 0.5 s), capped at 20 s;<br>- else today's node dwell.<br>**Limits:** the dwell maximum is 20 in version 2 only. Version 1's schema keeps 7, byte for byte.<br>**Caption:** a step's caption is its `say` text; without it, today's description.<br>**Not in P3:** audio narration and a `lang` field. The per-step key is the shape P5b's per-language timing needs.<br>**Speed:** stays free; cues divide by it. | check-captions; check-studio |
| D18 | carries= | 5 tokens (judged plan): `water, coin, person, document, spark`.<br>- A token replaces the edge-kind packet glyph on that edge: in SMIL, in the player and in the legend.<br>- Colours: water blue, coin gold (money-only gold, G3), person violet, document teal, spark amber.<br>- Mono and reduced motion tell them apart by shape. | check-explain-render carries group |
| D19 | Templates | The founder's 10 examples, written as IR version 2 with **an explicit `icon=` or `shape=@<name>` on every concept**, so no resolver runs. `build-templates` resolves each `@<name>` through the registry's names, so a redraw (a new id) needs only a rebuild. Each template has a kind, `say=` and `carries=`.<br>- Compiled at build time to `public/templates/<id>.archie.json`.<br>- Opened by `/?template=<id>&ref=template#studio`, after the id is checked against the gallery index: a static asset, $0, no Worker CPU.<br>- **Who sees the gallery:** a credit-free signal, `me.templates` from `/api/me`: true for `explainFor` viewers, and for **every** viewer, anonymous included, once `EXPLAIN=on`. It is added after the P1 sync; before it, the gallery follows `me.explain` (staff). `explainFor` itself is unchanged.<br>- Espresso can play and export a template but not edit it: the plan gate (`gate('edit')`, diagram-studio.tsx:70-71) covers every editing control, the P3 ones included.<br>- Remix = open the template as a new tab. With no free tab, the studio asks before replacing the canvas on screen.<br>- The visit is counted with ref `template` (both `REFS` lists) and the existing `remix` event. | check-templates; browser rows |
| D20 | Editing kinded views | Engines ignore `positions`. Drag, arrow keys and placed adds are disabled in a kinded view, with a note ("This cycle is laid out for you. Choose Show as: System to move things freely.").<br>- "Show as: System" restores free placement. The project keeps its positions, unused while kinded.<br>- "Show as" and the narration panel are editing controls, behind the plan gate.<br>- **Repair on deletion:** removing a ring member or a ring edge re-infers the loop (bounded, 3.6). If no ring of 3 or more is left, or the bound is hit, the view becomes `process` (its feedback kept) with a note. Removing a lane's last node drops the lane with its group.<br>- No snap-to-scaffold in P3. | browser rows; check-studio |
| D21 | Fixed arcs | SVG elliptical arcs `A<rx> <ry> 0 0 1 <x> <y>` (rotation 0, small arc, clockwise), in cycle views only, on ring edges only, one arc per route.<br>- Supported by the parser (`lib/architecture/path.ts`), labels, bounds, lint and the share route check.<br>- **The Worker enforces it** in `routesFor`: an `A` token is accepted only when the project's `view.kind` is `cycle` and the edge joins consecutive loop members; at most one arc per route, `rx ≤ 1500`, `ry ≤ 900`. `path.ts` samples an arc at most 64 times, so labels and bounds stay bounded.<br>- A pre-P3 Worker refuses such routes with today's 400; acceptable while only staff make them. | check-layouts; R21-p3-route-grammar |
| D22 | EXPLAIN lifecycle | No `beta` (P2 D1 stands). `explainFor` (lib/explain/flag.ts:20-24) is **unchanged**: every mode needs a signed-in account.<br>- Production goes off → staff (after the P2 exit) → **on** (P3 exit). The flip is a config-only release, at least one release after the P3 code went live dark.<br>- At `on`, version-2 publishing follows version 1's rule, anonymous included, so a remix can be republished (P2 open question 13; P2 risk 18's "beta step"). It is one predicate in `shares.ts`, added after the P1 sync: `explainMode(setting)==='on' \|\| explainFor(account, setting)`.<br>- At `on`, anonymous viewers get the gallery and templates (`me.templates`), never a lesson: the lesson gate (lesson.ts:33-34) still needs `explainFor`, so an anonymous lesson body gets today's answer at 0 credits and 0 model calls.<br>- Topic lessons open to every signed-in account, with the AI-drafted badge (owner decision Q16). | R21-p3-on-publish; R21-p3-on-anonymous; R21-config |
| D23 | Headline gate | All six P3 exits plus `EXPLAIN=on` live (phase-plan.md:374). The stricter reading wins over phase-plan.md:11 and R26, which name exit 1 alone. | exit report |
| D24 | Shapes stay registry-only | P2 D17 holds: no user- or agent-authored specs, no Worker compile. `MAX_SHAPES = SHARE_LIMITS.shapes = 12` stays (P2 open question 14).<br>Lifting it would ship the whole compiler: 24,843 B at gzip -9 for `compile.ts` minified with zod external (measured, `scratchpad/critic-pf/compile-nozod.js`), with validate.ts and depth.ts on top for any untrusted spec, and gate (j) rewritten. So the compiler and every gate (G0-G13) stay build-time through P3. | check-shapes; check-startup (j) |
| D25 | Phase 4 boundary | P3 lands the files P4 shares and then tags them: **`p3-shared`**, after wave 3 (day 20). The files: `story-player.ts`, `video-export.ts`, `video-layout.ts`, `story-schedule.ts`, `captions.ts` (the one SRT/VTT module), `presentation.ts`, `studio-tab.tsx`, `diagram-studio.tsx`, and the kit core in `lib/shapes/kit/**` and `lib/shapes/{spec,compile}.ts`.<br>- After the tag, P4 owns those files; any later P3 change to them goes through P4's owner. P4 branches from the tag and takes later P3 work by merge, not rebase.<br>- P4's engine lives in `lib/explainer/`, not `lib/explain/`, which holds the flag and which the render guard's regex matches. P3 does not change `CueEvent`. | 8.6 |
| D26 | Browser matrix | `.github/workflows/browser-matrix.yml` on the P3 branch gains a `push` trigger limited to `ci/browser-matrix/**` branches. GitHub runs a push-triggered workflow from the pushed commit's own workflow file, so the integrator runs the 3-engine matrix by pushing `ci/browser-matrix/p3-<sha>`, without waiting for a release to put the file on `main`.<br>- **It needs the owner's yes (Q27, due day 3),** because the workflow's header is an owner rule: WebKit and Firefox run "by hand only ... once the owner approves a run" (browser-matrix.yml:3-4). The same answer covers P2's own trigger. **If no:** every matrix run is a dispatch the owner approves, which needs the file on `main`; D6's engine check waits for that run and G6 stays report-only until it happens; the exit matrix is dispatched by hand, or waived (5.1).<br>- **One job per engine** (Chromium, WebKit, Firefox), each with its own 60-minute timeout and step budgets, then an aggregate job that reads the three reports. Today it is one 90-minute job (browser-matrix.yml:28), and P3 adds parity, 10 captioned 60 s exports at 1080×1920 and the a11y check per engine.<br>- **Not applicable, by rule:** an engine without `VideoEncoder` falls back to MediaRecorder, which refuses captions (video-export.ts:236-242), so its `check:captions:browser` export steps report "not applicable: no VideoEncoder", as check-shapes-browser.mjs:436 already does for MP4 hashes. The aggregate fails unless Chromium ran them and at least one engine ran a frame-hash step.<br>- check-shapes-browser writes `browser-<engine>.json`, not one `browser.json` for every engine (:71), and each job uploads its report for the aggregate.<br>- WS-E adds an ffmpeg step and the new browser scripts. Putting the file on `main` stays a later nicety. | 5.1 |
| D27 | Resolver scoring of shapes | Shape entries are scored with the **frozen catalogue IDF** (385 entries; resolve-icon.ts:109-110), and `THRESHOLDS` is unchanged. A term that no catalogue entry holds is scored as if one did (df = 1).<br>- Profile 1 never sees a shape, so the profile-1 snapshot is untouched. | check-resolver snapshot |
| D28 | Status of a shape pick | Indexed shapes are owner-approved, so they may be exact under the same thresholds.<br>- A shape pick's `IconResolution.icon` is the sidecar's `fallbackIcon`, so every `IconId`-typed consumer keeps working. `shape` carries the `cs_` id. | check-resolver; check-claude |
| D29 | Kinded views are validated everywhere | `viewProblem(a)` (`lib/architecture/layouts/validate.ts`) states every engine's preconditions (section 3.4). `parseProject` (version 2) refuses a project whose view fails it, so the Worker never lays out an unvalidated view on publish, `project.json` or a lazy redraw. compileIr and "Show as" use the same function.<br>- The dispatcher falls back to the system layout whenever a precondition fails, so a render call on unvalidated data cannot hang or throw.<br>- Every engine has iteration caps and checks the 220 × 270 spacing rule (project.ts:62) on its own output; if it cannot meet it within its caps, it returns the system layout. So a kinded project can always be reopened.<br>- **`view.engine`** (absent = 1) versions each engine. A later engine change adds engine 2 and keeps engine 1's code, so saved kinded projects and stored kinded shares never re-lay out silently. | check-layouts adversarial fixtures; R21-p3-route-grammar |
| D30 | Pins and re-basing | The P3 pins are `player-parity-<pin>.txt`, `render-golden-v2.json`, `startup-baseline-p3.json` and the static-asset count, recorded in `scripts/fixtures/p3-pins.json` with their sha256, beside `player-golden.txt`, which is frozen and never re-based (D10). They start at a3cff9d. At every forward merge from the P2 branch that changes `mountStory`, a version-2 surface or the build, the integrator re-records the re-basable pins at the merged P2 head, from a clean worktree of that head, in a reviewed **"Re-base P3 pins to <sha>"** commit. check-player-parity then compares against that head's player.<br>- A P2 fix outside `mountStory` therefore never fails a P3 gate. A P2 fix to `mountStory` passes once P2 has taken the substitution commit or bumped and re-recorded (D10 says how); the re-base commit then also records `player-share.txt` if P2 re-recorded its share fixtures.<br>- A P2 fix dropped in a merge conflict shows up as a parity failure. | 8.4 step 7; 8.5 |
| D31 | Geometry gates G9, G10, G12, G13 (section 14, lessons 3, 4, 26) | Build and test time only, in Node, deterministic. **Gated** on every P3 id; the 6 P2 shapes are **reported** (as D6). Modules: `lib/shapes/depth.ts` (G9 and the shared ray geometry), `lib/shapes/seat.ts` (G10), `lib/shapes/face.ts` (`onFace`, shared with P13), `scripts/lib/screen-gates.ts` (G10 (e) and G12, over the compiled SVG through `scripts/lib/flatten.ts`), and G13 in validate.ts. Interfaces in 3.16.<br>**G9 depth order** (parts paint in written order, spec.ts:4-6, compile.ts:218-229, and nothing checks it today):<br>- For each pair of non-mark parts whose screen boxes overlap, the nearer surface along the view ray −(1,1,1) comes from analytic ray-primitive intersection: box, axis cylinder, convex, extrude and plate prisms, union (nearest member), tube (capped segments), figure (its capsules), lathe (profile root-finding). SDF marching is not used.<br>- The overlap is sampled on a 0.5-unit raster, refined to 0.125 next to cells where the two parts disagree. The disagreement region is eroded by one cell, and a core of ≥ 1 unit² fails.<br>- Exempt: marks, glyphs, and rings on their own `on` host. Interlocking pairs are reported as cycles.<br>- The order the solver wants is printed for the author. **The compiler never reorders**, because written order is part of the hashed spec.<br>**G10 seated:**<br>- (a) a part with `on` lies within 0.5 of its host's surface;<br>- (b) every non-mark part reaches the lowest solid through contacts;<br>- (c) no two solids interpenetrate by more than 0.5, unless one is the other's host;<br>- (d) both ends of a tube touch a solid;<br>- (e) crowding: a silhouette extreme, corner or line end at 0 < d < 1.7 + 1 from an outline it does not touch;<br>- (f) pass-through: a tube's whole run stays at least gauge/2 + 0.5 clear of every solid it is not mounted on;<br>- (g) folds and pinches: no screen turn over 140° within 4 radii where the 3D turn is under 110°, and no outline narrower than half its gauge (P6 mitres every bend, primitives.ts:405-410);<br>- (h) self-overlap: no screen turning radius under the half-width;<br>- (i) **the motion's extreme pose**, for `drop_in`, `lift`, `press` and `travel` (the only part of the lessons' G11 that P3 takes). The kit moves the motion group (the motion part and the parts riding on it, compile.ts:230) along w: lift up by its amount (default 4), press down into its host (3), drop_in from h above (12), travel by its vector with a fade (isogen.ts:424-427; compile.ts:243-247). The check poses the group at its most displaced point at opacity ≥ 0.5 (lift +dy; press −dy; drop_in +h/2; travel 0.8 of its vector), and there:<br>  - the moved group's own (a) and (b) are exempt by verb, because leaving the host, or pressing into it, is the motion;<br>  - (c) holds between the moved group and every solid that is not its host;<br>  - (b) holds for the parts left behind;<br>  - G9's order holds between the moved group and the rest.<br>  Planted: a press that sinks into a non-host solid fails; a lift that clips a neighbour fails; a plain lift of a seated part passes with no float entry.<br>**Intended floats** (a falling drop, a cloud) go in `assets/shapes/floats.json`, keyed by cs_ id and part, each with `pose:'rest'\|'extreme'` and a reason. A `rest` entry exempts that part at rest only, so the rest-pose seating check stays on for everything else; the moving group needs no entry for its extreme. Floats are printed every run and shown on the batch sheet, so the owner approves them with the shape.<br>**G12 line ends:** every end of every open stroke in the 6 compiled clean states lies within 0.5 of another stroke painted at or after it, a dot or a face outline, or lies under a fill painted after it. Each failing end is reported with its part and state.<br>**Where they run.** `validateShape` runs G9, G10 (a)-(d), (f)-(i) and G13. G10 (e) and G12 read the compiled SVG, so they live in `scripts/lib/screen-gates.ts`; build-shapes and shape-draft call them after `validateShape`, so no draft registers without them (planted: a draft that fails G12 is refused by build-shapes).<br>**G13 wobble:** a kit-2 lathe's smooth run fails when its slope changes direction more than once. Kit-1 Catmull-Rom lathes (primitives.ts:348-363) are reported only.<br>**Thresholds** are in layout units on the 0.5 grid, tuned on the planted controls and the P2 six. The integrator records them in the D6 calibration README; this is an engineering call, not an owner sign-off.<br>**Time:** G9 + G10 + G12 + G13 are timed per spec, separately from the compile ceilings. WS-Ba measures G9 on the P2 six on day 2, and G9 + G10 + G12 on seedling, leaf and the stand figure as they land (days 3-5); lathe root-finding over up to 66 part pairs and the figure's capsules are the likely cost. The integrator sets the caps at ×2 of those measurements on day 8, within upper bounds (a warm median of 3 ≤ 10 ms, a cold first run ≤ 40 ms, the registry ≤ 1.5 s) that only the integrator may exceed. Until then the times are reported. check:engine gates the warm median and the registry total; the cold first run is measured by `check:shapes:cost` (WS-Bb step 8), outside check:engine.<br>**Request-path guards** (none of today's covers a new module):<br>- check-shapes' patterns (check-shapes.ts:320-321) gain `shapes/(depth\|seat)` and any `scripts/` path, with a planted import for each (:322-323). The exemptions are named in the check: validate.ts (it calls `depthOrder` and `seated`), seat.ts (it imports depth.ts) and P4's one `lib/explainer/` lint import (8.6 rule 11). `onFace`, which P13 also needs, lives in `lib/shapes/face.ts`, a compiler module that primitives.ts and seat.ts both import, so primitives.ts never imports a gate;<br>- check-explain-render's `COMPILER` regex (:535, probes :538) gains `depth\|seat\|face`. Its runtime list leaves out `lib/shapes/` (:536), so it catches importers outside lib/shapes; check-shapes' walk covers the inside;<br>- check-startup (j) gains a marker string from each module (today's markers are at :86);<br>- the determinism scan (check-shapes.ts:313-314) covers both modules. | check-shapes (planted controls); check-startup (j); check-explain-render |
| D32 | Kit 2 craft primitives (section 14, lesson 10) | Kit 2 (`KIT_MAJORS=[1,2]`) is every kit-1 part kind with kit-2 drawers, plus `figure` (D5) and `recess`. Kit 1's grammar, compiler, ids and bytes stay frozen.<br>- **P11 lathe.** `corners?:int[]` marks hard knots. Each smooth run is a PCHIP curve (Fritsch-Butland 1984, as in Moler's `pchip`), written from the published description. Kit 1 uses Catmull-Rom through every point, with overshoot only clamped (primitives.ts:348-363). Tone bands split at corners, and each band is toned by P1 from its meridian normal. A P9 crease ring sits at each corner. The Schneider fit (0.35) stays. G13 checks every run.<br>- **P12 bands.** A ring on its cylinder host is either `band:'flush'` (drawn at the host radius and trimmed by half its width at each limb) or `band:'collar'` (raised; it splits the host into far body, collar and near body). Kit 1's band passes the host silhouette (compile.ts:185-190, primitives.ts:289-295): those are the gavel's nubs. G12 proves the new ends land.<br>- **P13 tubes.** Every bend gets a 3D fillet of at least 2 gauges, then the Schneider fit. An end on a u, v or w face of a solid (seat.ts's test) gets that plane's iso ellipse. An optional `behind:<partId>` draws the tube's back chunk before that part. The author declares it, and the compiler never solves it. G10 (d)-(h) check every kit-2 tube.<br>- **P14 `recess`.** `{p:'recess',on,face,shape:'rect'\|'stadium'\|'arch',at,size,depth}`. Inner walls are toned by facing and clipped analytically at compile time (the openings are lines and iso arcs). There are no clipPath ids. Any polygon clip is refit within 0.35.<br>- **Detail role.** `role:'detail'` on at most 4 solids, each at most a fifth of the shape's span. Each touches a solid (G10) and keeps G6 at 24 and 32 px. Details sit outside G1's 4-solid budget (today only tubes and rings may be details, validate.ts:59-73). MAX_PARTS stays 12. Planted: a fifth detail fails; a detail larger than a fifth of the span fails.<br>- **Freeze by sheet.** An `approve` verdict records the sha256 of the spec and of the compiled 6-state art (`artSha256`). build-shapes registers a draft only when both match, so a compiler change after a sheet makes that sheet's approvals stale. Bb authors batch 1 on the tag **`p3-Ba2`** (end of day 6: G10, G12, P12, P13 and the detail role). Kit 2's drawers freeze at **`p3-B0`** (end of day 8): `p3-Ba2` plus the 12 props, the guards and fixes. A fix between the two tags that moves a batch-1 draft's art gives that draft a new round before the sheet (shape-draft prints whose `artSha256` moved). After `p3-B0`, kit-2 changes are additive only (a new part kind, or an optional field whose absence draws the frozen bytes), and shapes-golden proves it. A non-additive fix after `p3-B0` is the integrator's call and re-sends only the moved ids (section 9).<br>- **Every P3 spec is kit 2.** Kit 1 serves the P2 six only; build-shapes refuses a new kit-1 id (planted).<br>- **Bytes and cost.** Every kit-2 shape stays within the per-state size gates (mean ≤ 2,500 B and max ≤ 4,000 B clean; max 4,800 B animated) and today's per-spec compile ceilings, 25 ms for the first compile of a fresh process and 5 ms warm (check-shapes.ts:48-50), which WS-Ba step 2 re-sets only if a measured kit-2 lathe or figure needs more (WS-Bb step 8).<br>- Output stays plain paths with no transforms. No shine or shade stripes on icons. | check-shapes; shapes-golden; check-kit-golden |
| D33 | Shape authoring protocol (section 14, lessons 2, 6) | The loop of WS-Bb step 2 is run by a project skill, `.claude/skills/shape-author/SKILL.md`. It is build-time only, and no script calls a model.<br>1. **Brief before geometry:** `assets/shapes/briefs/<name>.json`, kept outside the hashed spec (ids unchanged) and never in the shape index. It holds:<br>  - the literal object a 14-year-old would name;<br>  - the one feature that sets it apart from its 3 nearest library icons;<br>  - the motion verb and what it means;<br>  - at most 12 parts, each with its job;<br>  - the reason for each accent;<br>  - technique tags.<br>2. **Nearest exemplars:** shape-draft names the 2 nearest approved specs by technique tag, then by G8 similarity (the P2 six until batch 1 registers). The author opens their spec JSON and sheet PNG first.<br>3. **Craft file:** `assets/shapes/AUTHORING.md` keeps the rules and adds a **"You see \| Fix"** table. Each row has an id, a case and a date, and the table is seeded only from our own cases (section 14). Findings cite row ids.<br>4. **Each round:**<br>  - the existing sheet views (6 states at 24, 32, 64 and 128 px, the motion, the nearest 3, shape-sheet.ts:12-14);<br>  - **4x and 8x crops** of every G10 contact pair and every G12 line end, in light and dark;<br>  - a 256 px column;<br>  - round N-1 beside it.<br>  The critic reads them in a fixed order (name it at 24 and 32 px; the distinguishing feature; G9's order; seating; line ends and bands; tubes; tones in the 6 states; motion; bytes) and writes what improved and what regressed against N-1.<br>5. **Round cap, per review cycle:** cycle 1 runs up to 4 rounds before the first sheet; each later cycle (opened by a redraw verdict, a round-1 floor failure or a directed redraw of a stuck spec, in R) runs up to 2. A spec that reaches its cycle's cap goes to the owner marked **stuck** (section 9: approve as is, retire, or one directed redraw; at most 2 stuck specs per batch). A redraw keeps its name, because templates use `@<name>` (D19), so the record keeps every cycle.<br>6. **Review record:** `assets/shapes/reviews/<name>.json` (3.17). check-shapes fails a P3 registry id that has no record, whose current cycle is over its cap, or whose record's last spec sha256 differs from the approved one. A planted spec without a record must fail.<br>7. **Machine name-it pre-screen:** a fresh-context subagent of the builder's session sees only the 24, 32 and 64 px light renders (no label, spec, brief or meaningful file name) and gives its top 3 guesses per size. They are scored against the item's draft synonym list (D7). A spec must hit at 64 px to go in a batch, unless it goes as stuck. A guess that names a library icon or an approved spec is recorded as a collision candidate for the motif check. It never runs in CI, and it never sees text (so no held-out case). **Calibration** (Q26): on the pilot (the P2 six, days 9-12), where it becomes advisory if it disagrees with the pilot reviewers' 64 px hits on more than 1 of the 6; against batch 1's verdicts (day 14), where it becomes advisory if more than 2 of its hits get a "not recognisable" redraw; and against cohort 1 (day 23), where it becomes advisory if it disagrees on more than 20% of items.<br>No Anatomy text or code goes into the skill, the craft file or the records. | check-shapes (record completeness, planted); `assets/shapes/reviews/` |
| D34 | Exit 3's corner measure fails closed (section 14, lesson 1) | Today diagram-lint reads only M, H and V and silently drops every other command (diagram-lint.ts:15-18), and `touch()` assumes orthogonal segments with exact equality (:22-29). Once ring arcs exist, "0 corner touches" would pass without measuring them.<br>- WS-0a parses every route with `parsePath` (M, H, V and A; it throws on anything else, 3.5).<br>- WS-C flattens arcs through `scripts/lib/flatten.ts` (endpoint-to-centre form, sampled to ≤ 0.25 units of error under a budget that throws), never through path.ts's 64 runtime samples.<br>- **New measures**, run beside today's `touch()` (diagram-lint.ts:22-29), which stays exactly as it is so the 20 projects' frozen counts cannot move:<br>  - **clearance:** a bend or end of one route within (w₁ + w₂)/2 + 1 unit of another route, by general segment intersection over the flattened polylines (w is the drawn edge stroke);<br>  - **an end off its port**, per route kind: a routed H/V route leaves and arrives horizontally (routing.ts:93), with each end on a side face of its own node's obstacle rectangle (the one `routeOnGrid` builds, factored into an exported `nodeRect` with the same constants, so no route changes); a ring arc's end lies on the ring ellipse within 0.5 units, 96 ± 1 units of arc from its node's centre (3.4);<br>  - **a route through a foreign node's** rectangle.<br>- They are **gated** on the kinded fixtures and the templates, and **reported** on the 20 projects.<br>- Each fixture must report a non-zero segment count.<br>- **Planted controls** in the same run: an arc grazing a corner fails; an unknown command throws; a route through a foreign node counts; an arc ending 5 units off its dock counts as off its port. | check-layouts; `diagram-lint --gate` |
| D35 | Player behaviour batch, with say= (section 14, lessons 7, 8, 12, 13) | One commit series in WS-D, inside `mountStory`, before `p3-shared` (day 20). It is covered by D10's substitution, with **no `RENDER_VERSION` bump**.<br>- **Announce every step change**, however it was reached (play, Previous/Next, `go`, `seek`, scrub), 700 ms after input goes quiet. Today a step is announced only while playing or scripted (story-player.ts:390). One line per step: the `say` text when narrated, otherwise today's step words. The region is empty at load and is filled with the current step when the stage gets focus.<br>- **Silence the clock.** mountStory sets `aria-hidden` on the page's 100 ms clock readout (`#status role="status"`, presentation.ts:86), when the page has one. The visible text stays.<br>- **Newest observer entry:** `es[es.length-1]` (story-player.ts:504).<br>- **Idle stop.** Today the frame loop never stops (:495-499). After the batch it requests no frame while nothing moves or the player is hidden, and any input, play, seek, visibility change or resize restarts it.<br>- **Keys on the stage host, presentation pages only.** When its host is the page's `main#stage` (presentation.ts:86; page and embed both use it), mountStory gives that host `tabindex=0` and an inline focus outline, and handles ←/→, Space, Home, End and Escape only when `e.target` is the host itself, skipping events already `defaultPrevented`. The svg is not touched, so `#stage>svg{width:100%;height:100%}` still matches and the serialised svg is unchanged; the `main` landmark stays. The studio mounts the same player on a `div` canvas (diagram-studio.tsx:134), which already handles Enter and Space on focused nodes (:241) and whose window handler owns Escape and undo (:124), so the studio never gets these keys. No config field carries the choice, because the config JSON is static page bytes.<br>- **The closed DOM list.** D35 changes the DOM only here, all outside the svg: (1) the live region's text (the region exists today, story-player.ts:175-178); (2) `aria-hidden` on `#status`; (3) the host's `tabindex`, focus outline and key listener. check-player-parity strips exactly this list from the host DOM before comparing; check-player-a11y asserts each item.<br>- **Hold on inspect, narrated stories only.** Playback eases to 0 while a node is inspected and resumes 3.6 s later. It never auto-resumes after an explicit Pause, under reduced motion, or while focus stays in the stage (WCAG 2.2.2). renderAt and exports never hold.<br>- **On carries= edges only:**<br>  - packets travel on a trapezoid profile, with a 0.1 s smoothstep alpha attack (today the dot pops in at :303);<br>  - the payload's linear ramp (:424) becomes a smoothstep;<br>  - the 'land' cue moves with the travel;<br>  - a `general` subject shows the carried words whole, with no `#*+=/` decode (:439), and under reduced motion shows them statically at the edge label;<br>  - SMIL (render.ts:332, C's line) uses keySplines on carries= edges only.<br>  The helpers are copied in as closed-form polynomials: no `Math.exp`, and no import from `marketing/explainers`.<br>- **Narrated 9:16 footer:** a step readout ("03 / 07 · Committee review") sits above the progress bar, from `storySchedule` (video-layout.ts; narrated exports only, D11).<br>**Render batch RB-1** (deferred to P4, 8.6 rule 13: static bytes would move, so it needs a golden re-record and one bump):<br>- the page's clock `role` (presentation.ts:86);<br>- renderHtml's `es[0]` (render.ts:351);<br>- a stage wrapper;<br>- a server-rendered resting readout;<br>- eased SMIL and hold-on-inspect for projects without P3 fields. | check-player-a11y (planted looping frame loop); check-player-parity (D35 list stripped); check-captions; studio browser row: Space selects a focused node and Escape deselects, as today |
| D36 | Photosensitive flashes, WCAG 2.3.1 (section 14, lesson 28) | `scripts/lib/flash.ts` (WS-E) works from relative luminance per frame:<br>- a general flash is a pair of opposing changes of at least 10% of the maximum luminance, where the darker frame is below 0.80;<br>- a red flash follows WCAG's red rule;<br>- each counts only over at least 25% of any 10° field (341 × 256 px at 1024 × 768, scaled to the frame);<br>- more than 3 flashes in any 1 s fails.<br>check-captions-browser runs it on the pre-encode frames of the 10 templates, as a grid computed in the page: 16 × 16 px cells (68 × 120 at 1080 × 1920), each holding its relative luminance and WCAG's saturated-red value. So no RGBA frame crosses Playwright (1,800 full frames would be about 15 GB a template; the grid is about 29 MB). `check-flash.ts` (in check:engine) plants a 5 Hz full-frame strobe, which must fail, a 2 Hz one, which must pass, and a 5 Hz red flash, which must fail. P4 reuses the module for phenomena. Nothing checks flashes today. | check-flash; check-captions-browser |
| D37 | No shaders in P3; no WebGPU in P3 or P4 (section 14) | Everything P3 draws is solids, lines and text that the Worker must render, so P3 uses no GPU.<br>- **Source scan:** check-render-golden's static guard (WS-0a) fails on `getContext(['"]webgl`, `navigator.gpu` or a GPU type name (`\bGPU[A-Z]\w*`, such as `GPUDevice`) in `app`, `components` and `lib`, except `lib/explainer/**`, which P3 never creates and where D37's P4 conditions govern. It matches type names only, because "GPU" is plain text today in lib/architecture/isometry-catalog.ts (:304, :308, :3001, :6234), lib/story/chatgpt-fixture.ts and components/marketing/v3/v3-scenes.ts:1552. Planted probes: one of each pattern fails; the catalogue's "Accelerator / GPU" passes.<br>- **Bundle scan:** check-startup (j) fails any `dist/server` chunk holding `webgl`, `navigator.gpu` or `GPUDevice` (0 hits on the 20 Oct build), so a dependency cannot bring GPU code in.<br>**WebGPU, not in P3 or P4:**<br>- Firefox has it on Linux only in Nightly, and on Android only behind a flag;<br>- Safari 26 support is partial;<br>- our CI's headless Chromium 141 has no `navigator.gpu` (measured);<br>- a fragment pass needs no compute.<br>Revisit in 2027, only if a phenomenon needs compute.<br>**P4 note:** P4 may add a client-only WebGL2 layer, last, for at most 2-3 continuous-field phenomena (water, flame or heat, emitted light). Its conditions:<br>- the SVG versions have passed art and science review, and an aggregate WebGL2-context count shows the layer would reach enough viewers;<br>- 8-12 KB gzip, measured, loaded with `import()` behind `EXPLAINERS=staff`;<br>- a marker string that no `dist/server` chunk may hold;<br>- one context per stage, with context-loss handling;<br>- gl or no-gl decided once at export start;<br>- the SVG stays the only server, share and golden output, and the fallback everywhere;<br>- every GL phenomenon passes D36.<br>Our CI's Chromium gets SwiftShader WebGL2 by default, so it never tests a real GPU or the fallback. | check-render-golden static guard |

---
## 3. Interfaces between workstreams (WS-0 lands these signatures)

### 3.1 Model additions (`lib/architecture/model.ts`, types only, WS-0b)

```ts
export const VIEW_KINDS=['process','cycle','journey','timeline'] as const;   // no view = today's system layout
export type ViewKind=(typeof VIEW_KINDS)[number];
export const CARRIES=['water','coin','person','document','spark'] as const;
export type Carry=(typeof CARRIES)[number];
/** How a diagram is laid out. Absent: today's layout, byte for byte. A version-2 field (D16). */
export type View={
 kind:ViewKind;
 /** The engine version (D29). Absent means 1. A changed engine is a new number; old numbers keep their code. */
 engine?:1;
 /** Edges that return to an earlier step: kept out of ranking and drawn on a return channel. */
 feedback?:string[];
 /** cycle: ring members in clockwise order; loop[0] sits at 12 o'clock. compileIr always writes it (declared or inferred). */
 loop?:string[];
 /** Slot captions by node id, ≤16 characters, from at= or slot=. Engine defaults (STAGE n) are never stored. */
 slots?:Record<string,string>;
 /** timeline: order key by node id, 0-999; ties keep concept order. */
 order?:Record<string,number>;
 /** timeline: events per row before the rail turns back, 2-8; absent means one row. */
 wrap?:number;
};
// Edge gains (version 2):         carries?:Carry; say?:string   (say ≤240 characters: the narration of the step that arrives over it, in every flow that uses the edge)
// Flow gains (version 2):         say?:string                   (the narration of the story's first step)
// Architecture gains (version 2): view?:View
```

`architectureSchema` (the model's JSON schema, model.ts:41) and `validateArchitecture` are **not** changed, because
document generations never carry these fields.

### 3.2 IR additions (`lib/ir/model.ts`, `text.ts`, `compile.ts`; WS-0b, with loop inference in WS-C)

```ts
// lib/ir/model.ts
IrDocument += kind?:ViewKind; loop?:string[]; wrap?:number;
IrConcept  += at?:string; slot?:string; order?:number;
IrRelation += carries?:Carry; say?:string;
IrStory    += say?:string;
// usesV2 (text.ts:109) is also true for any of these fields.
```

| Statement or option | Where | Rules |
|---|---|---|
| `kind cycle\|journey\|timeline\|process [wrap=<2..8>]` | statement, at most once | `wrap` is allowed only with `timeline` |
| `loop <c1> <c2> … <cn>` | statement, with `kind cycle` only | 3 ≤ n ≤ 16; members distinct; each member is a concept; every consecutive pair and cn→c1 must be joined by a non-feedback relation in that direction; c1 sits at 12 o'clock |
| `at="…"` | concept option | ≤16 characters; becomes `view.slots[id]`; the timeline tick label |
| `slot="…"` | concept option | ≤16 characters; overrides `at` and the engine default as the slot caption |
| `order=<0..999>` | concept option | timeline order key |
| `carries=water\|coin\|person\|document\|spark` | relation option | `Edge.carries` |
| `say="…"` | relation option | ≤240 characters; `Edge.say` |
| `say="…"` | story option | ≤240 characters; `Flow.say` |

**Version 1 stays exactly as it is.**
- In a document with no `version 2`, each of these raises version 1's own error: "Unknown statement kind.",
  "Unknown statement loop.", "Unknown option at.", "Unknown option say.", and so on.
- `serializeIr` writes `version 2` only when `usesV2`.
- The compact extractor's line-by-line `acceptLine` (generate-compact.ts:96-103) never sees a version-2 line from a
  document generation.

**compileIr rules.** The new step is one call: `const view=planView(ir,warnings)` (`lib/ir/plan.ts`). WS-0b lands that
call with a stub that returns only the declared view; WS-C implements inference.
- `kind` sets `architecture.view.kind`.
- A relation of type `feedback` puts its edge id into `view.feedback`. The edge's `kind` stays `event` (`EDGE_KIND_OF`
  is unchanged).
- **cycle:**
  - A declared `loop` is validated against the rules above.
  - Otherwise the loop is inferred by `inferLoop` (`lib/architecture/layouts/loop.ts`, WS-C): the longest simple
    directed cycle over the non-feedback relations. The search stops at the first of these bounds: more than 20
    concepts, more than 40 non-feedback relations, or 20,000 search steps. A stop warns "Name the ring with a loop
    statement." and falls back to `process`.
  - Ties go to the lexicographically smallest list of relation indices, so the water-cycle fixture's two tied cycles
    resolve to river, not groundwater.
  - The loop is rotated so that its member with the lowest concept index comes first.
- **journey** and **timeline** and **process:** the preconditions of `viewProblem` (3.4).
- **A failed precondition** gives a warning and falls back to `process` (or to no view, if process also fails).
  compileIr never throws for a kind.
- `at=` and `slot=` go to `view.slots`, with slot winning. `order=` goes to `view.order`. `carries=`, `say=` and the
  story's `say=` are copied to the edge and flow fields.
- `architectureToIr` writes all of it back, as version 2.

### 3.3 Project v2 additions (`lib/studio/project.ts`, WS-0b; pruning by WS-D)

```ts
const edgeV2=edge.extend({carries:z.enum(CARRIES).optional(),say:z.string().max(240).optional()}).strict();
const flowV2=flow.extend({say:z.string().max(240).optional()}).strict();
const view=z.object({kind:z.enum(VIEW_KINDS),engine:z.literal(1).optional(),feedback:z.array(id).max(300).optional(),
 loop:z.array(id).min(3).max(16).optional(),slots:z.record(id,z.string().max(16)).optional(),
 order:z.record(id,z.number().int().min(0).max(999)).optional(),wrap:z.number().int().min(2).max(8).optional()}).strict();
const graphV2=graph.extend({nodes:…,edges:z.array(edgeV2).max(300),flows:z.array(flowV2).max(300),subject:…,shapes:…,view:view.optional()}).strict();
const presentationV2=presentation.extend({dwell:z.record(id,z.number().finite().min(2).max(20)).default({}),
 stepDwell:z.record(id,z.record(z.string().regex(/^(?:\^start|[a-z][a-z0-9_-]{0,40})$/),z.number().finite().min(2).max(20))).optional()});
const v2=v1.extend({version:z.literal(2),architecture:graphV2,presentation:presentationV2}).strict();
// rep (version 2) gains shapeCandidates:z.array(z.string().regex(CS_ID)).max(4).optional()
export function needsV2(a:Architecture):boolean          // today's test, plus view, any edge.carries/say, any flow.say
export function projectNeedsV2(p:Project):boolean        // needsV2(p.architecture) || any dwell >7 || stepDwell
```

- **Version 1 is today's schema, byte for byte.** Its dwell maximum stays 7, and `check-explain-render.ts:247` keeps
  asserting that a version-1 dwell of 20 is refused. A version-2 dwell of 20 is accepted.
- **The version of a new or public project is `projectNeedsV2`**, not `needsV2(architecture)`:
  - `project()` (project.ts:45);
  - `publicProject` (presentation.ts:93), so a narrated project whose only version-2 data is a dwell above 7 or a
    `stepDwell` publishes as version 2 and reopens, redraws and remixes as one.
- **`parseProject` (version 2) refuses:**
  - `view` ids that name no node or edge;
  - a view for which `viewProblem(a)` is not `''` (D29) — before its `layout()` call at project.ts:62, so the
    spacing check never runs an engine on a view it has not validated;
  - `stepDwell` keys that are not a flow, or an edge of that flow;
  - `slots` for missing nodes.
- **Pruning (WS-D, following the P2 D18 pattern):**
  - `cleanGraph` and `removeItem` drop dead `view` ids, `stepDwell` entries and `say` on removed edges.
  - A removed ring member or ring edge triggers the loop repair of D20 (re-infer with `inferLoop`; else `process`).
  - `insertComponent` keeps `say` on the re-targeted edge; the new `nextEdgeId` edge has none. Inserting into a ring
    edge re-infers the loop the same way.
  - When `cleanGraph` splits a flow into `<id>-part-N`, that flow's `stepDwell` is dropped.
  - An empty `view` key is deleted.
- **`publicProject` keeps `view`, `carries` and `say`**, because they are drawn on screen. It still drops `rep`.

### 3.4 Layout dispatcher and engines (seams in WS-0a, preconditions in WS-0b, engines in WS-C)

**The system layout stays where it is.** WS-0a renames today's function in place, so a P2 or P1 fix to it merges
without a hand port:

```ts
// lib/architecture/render.ts
export type Layout={points:Map<string,Point>;boxes:Box[];width:number;height:number;minX:number;minY:number}; // :21, unchanged
// :22 — the same body, renamed; its recursive layout(a) call (:25) becomes systemLayout(a); the literal 6 at :54 becomes o.cap??6
export function systemLayout(a:Architecture,positions?:Positions,o:{cap?:number}={}):Layout
// new, below it: the dispatcher every caller already imports
export function layout(a:Architecture,positions?:Positions):Layout&EngineExtras{
 return a.view?layoutView(a,{system:systemLayout}):systemLayout(a,positions);   // a kinded view ignores positions (D20)
}
// lib/architecture/layouts/types.ts
export type Scaffold=
 |{kind:'ring';cx:number;cy:number;r:number;width:number}       // plan radius r; screen ellipse rx=1.2247r, ry=0.7071r
 |{kind:'rail';points:Point[];ticks:{x:number;y:number;label:string}[]};
/** d uses only M, H, V and A; samples are every max(24, length/64) units, for lint and router occupancy. */
export type FixedPath={d:string;samples:Point[]};
export type EngineExtras={scaffold?:Scaffold[];fixed?:Map<string,FixedPath>;slots?:Map<string,string>;ranks?:Map<string,number>;fallback?:'precondition'|'spacing'|'not-built'};
export type EngineContext={system:typeof systemLayout};
// lib/architecture/layouts/index.ts — imports nothing from render.ts, so there is no import cycle
export function layoutView(a:Architecture,c:EngineContext):Layout&EngineExtras{
 if(viewProblem(a))return {...c.system(a),fallback:'precondition'};
 return ENGINES[`${a.view!.kind}@${a.view!.engine??1}`](a,c);    // WS-0a's stubs return {...c.system(a),fallback:'not-built'}
}
```

**Byte identity.**
- Every caller keeps its import and its call: geometryFor, project.ts:62/:96/:99/:108, card.ts:41, story-player.ts:43,
  sync/engine.ts:43, diagram-studio.tsx:163/:169/:241, diagram-lint.ts:32 and check-visual-upgrade.mjs:25.
- With no `view`, `layout` is `systemLayout`: the same code with the same constants. The only change in the body is
  the `cap` option, whose default is today's literal 6. The diff of render.ts:22-241 is three lines, reviewed at the
  WS-0a merge.
- The golden (24 × 28, flag off and on) proves it.

**Preconditions** (`lib/architecture/layouts/validate.ts`, WS-0b), shared by compileIr, "Show as", `parseProject` and
the dispatcher:

```ts
export const MAX_RING=16, MAX_KINDED_NODES=60;
/** '' when the view fits the graph; otherwise a sentence for the studio. A diagram without a view is always ''. */
export function viewProblem(a:Architecture,view:View|undefined=a.view):string
```

- **every kind:** at most 60 nodes; `feedback` ⊆ edges; with the feedback edges removed, the engine's own graph
  condition below holds.
- **process:** none beyond the above (the system ranking handles any remaining SCCs).
- **cycle:** `loop` present; 3 ≤ length ≤ 16; members distinct; every consecutive pair and last→first is a non-feedback
  edge in that direction.
- **journey:** at least 2 top-level groups; every node inside exactly one top-level group (its lane); acyclic once the
  feedback edges are removed.
- **timeline:** acyclic once the feedback edges are removed; `wrap` 2-8 if present.

**Engines (WS-C).** Each runs with fixed iteration caps and ends with `spaced(points)`, the 220 × 270 rule of
project.ts:62. If an engine cannot meet the rule within its caps, it returns `{...system(a),fallback:'spacing'}`.
- **process:** `system({...a,edges:a.edges.filter(e=>!feedback.has(e.id))},undefined,{cap:Infinity})`, so no two
  ranks share a column and chronology stays strict. The full edge set is then routed. `ranks` = column index.
- **cycle:**
  - **Ring:** `n = loop.length`. `R = max(420, ceil(330·n/2π))`, grown by 30, at most 40 times, until every pair of
    ring nodes clears the spacing rule. Member i sits at plan angle `t_i = -90° + 360°·i/n` (y down, clockwise), at
    `x = 1.2247·R·cos t`, `y = 0.7071·R·sin t`.
  - **Off-ring nodes:** placed outward from the mean angle of their ring neighbours by 330 units per node, then nudged
    in steps of 30, at most 200 nudges in all, until the spacing rule holds.
  - **Ring edges** (`loop[i]→loop[i+1]` and the closing edge, non-feedback) get `fixed` arcs that dock 96 units of arc
    clear of each node's centre.
  - **Other edges** are routed orthogonally around the arcs.
  - `scaffold=[{kind:'ring',cx:0,cy:0,r:R,width:56}]`. `ranks` = ring index. The default slot caption is `STAGE i+1`.
- **journey:**
  - **Lanes:** the top-level boundaries, in order.
  - **Columns:** `layer` = the longest-path layer over the non-feedback DAG (acyclic by the precondition), computed over
    all lanes together (the plan's "global topological index"); `x = layer·330`.
  - **Within a lane:** nodes that share a layer stack 350 apart, in concept order. A lane is `390 + 350·(stack−1)` tall,
    and lanes are pitched at that height plus 30.
  - `boxes` = one full-width box per lane, drawn by the existing region renderer; this is "exact lane membership".
    `ranks` = layer.
- **timeline:**
  - **Order:** `view.order`, then layer, then concept order, giving events e0…e(m−1).
  - **Rows:** `wrap` events per row (default: one row). Odd rows run right to left (a serpentine), rows sit 900 apart,
    and x steps by 330.
  - **Rail:** events alternate 200 above and 200 below it. The rail scaffold runs through the rows with U-turn joins,
    with a tick under each event labelled with its slot.
  - `ranks` = position along the rail. Chronology is measured along the rail.

```ts
// layouts/lint.ts (WS-C): exit 3's per-kind checks, used by check-layouts only
export function kindLint(a:Architecture,g:Geometry):{clockwise?:boolean;chronology:string[];lanes:string[];overlaps:string[];fallback?:string}
```

- **Clockwise:** `loop[0]`'s screen angle `atan2(y−cy, x−cx)` (y down) is within 1° of −90°; the screen angle strictly
  increases through the loop (unwrapped), with a total sweep under 360°; and each member's plan angle
  `atan2((y−cy)/0.7071, (x−cx)/1.2247)` is within 0.5° of `−90° + 360°·i/n`. The screen angle itself does not step by
  360/n on the projected ellipse (for n = 5 its first step is 79.4°, not 72°), so the equal-step test is on the plan
  angle.
- **Chronology:** for every non-feedback edge, `ranks(target) > ranks(source)`.
- **Lanes:** each node's point lies inside its own lane box, and inside no other.
- **Overlaps:** no node box intersects another node box; no off-ring node box intersects a scaffold band. Ring members
  sit on the track by design and are exempt from the band test.
- **Fallback:** none on any fixture or template.

### 3.5 Geometry, router fixed paths and the path grammar (seams in WS-0a, behaviour in WS-C)

```ts
// lib/architecture/geometry.ts
export type Geometry=Layout&EngineExtras&{paths:Map<string,string>;routeStats:Required<RouteStats>};
export function geometry(a:Architecture,positions?:Positions,routes?:Record<string,string>):Geometry
// A kinded view drops `positions` before anything else, so render.ts geometryFor (:261), which wraps geometry(),
// keeps its WeakMap cache for kinded diagrams too (today it skips the cache whenever positions is non-empty).
// diagram-lint's lint() (:30-32) calls geometry(), so the lint measures the very paths that are drawn.
// lib/architecture/routing.ts
export type RouteOptions={fixed?:ReadonlyMap<string,FixedPath>};
export function routeEdges(a,points,stats?,plan=PLAN,opts:RouteOptions={}):Map<string,string>
// With no fixed map, the search and the result are today's. Fixed paths are returned as they are and never searched;
// their samples mark grid cells occupied (the through, turns and tracks maps, routing.ts:77), so other edges route
// around them. Contact at a shared node's dock is allowed.
// lib/architecture/path.ts
export type Seg={kind:'line';from:Point;to:Point}|{kind:'arc';from:Point;to:Point;rx:number;ry:number;sweep:0|1;samples:Point[]};
export const MAX_ARC_SAMPLES=64, MAX_ARC_RX=1500, MAX_ARC_RY=900;
export function parsePath(d:string):Seg[]             // M, then H, V or A; throws on anything else
export function pathPoints(d:string):Point[]          // render.ts:246's parser, moved; an arc contributes its samples
export const ROUTE_PATH=/^M-?\d+(?:\.\d+)? -?\d+(?:\.\d+)?(?: (?:[HV]-?\d+(?:\.\d+)?|A\d+(?:\.\d+)? \d+(?:\.\d+)? 0 0 [01] -?\d+(?:\.\d+)? -?\d+(?:\.\d+)?)){0,60}$/;
```

- **`presentation.ts`** swaps `PATH` (:22) for `ROUTE_PATH`, and `routesFor` (:25-28) adds the D21 rule: an `A` token
  only when `p.architecture.view?.kind==='cycle'` and the edge joins consecutive loop members; at most one `A` per route;
  `rx ≤ 1500`, `ry ≤ 900`. The 800-character cap and the ±20000 bound stay. Every route that today's `PATH` accepts is
  still accepted.
- **`labelAnchors`** (render.ts:252) places a label at the arc midpoint, with the arc's length as the run length.
- **diagram-lint (D34):**
  - `polyline` uses `parsePath`, so an unknown command throws instead of being dropped (today's regex reads only
    M/H/V, diagram-lint.ts:15-18). Arcs are flattened by `scripts/lib/flatten.ts` to ≤0.25 units of error, and
    their flattening points are not bends.
  - A bend is a vertex where an H/V run turns, or where two segments meet with a change of direction.
  - `touch` handles non-orthogonal segments by general segment intersection, plus D34's clearance tolerance.
  - New counts: clearance touches, ends off their port, routes through a foreign node box, and segments measured
    (which must be non-zero).
  - For the 20 projects, today's counts are the frozen baseline (their paths are H/V only), and the new counts are
    reported. The kinded fixtures and the templates are gated on all of them.
- **The player and SMIL** take any SVG path (story-player.ts:296 uses `getPointAtLength`; render.ts:332 uses
  `animateMotion`), so neither needs a change.

### 3.6 Scaffolds, slot captions, loop inference, tours and "Show as" (WS-C)

- **Scaffold layer.** `lib/architecture/scaffold.ts` exports
  `scaffoldMarkup(s:Scaffold[],tokens:DiagramPalette,o:{mono:boolean}):string`, which returns
  `<g data-scaffold="ring|rail">…</g>`.
  - It draws a solid iso track: a top face plus a side band offset (+6, +4), as region boxes are.
  - **It does its own geometry**: the projection `P(u,v,w)=[(u−v)·cos30°, (u+v)/2−w]`, the ring ellipse
    (rx = 1.2247r, ry = 0.7071r) and the band outline, written in scaffold.ts. It never imports
    `lib/shapes/kit/isogen.ts`: `ring()` and `thickPath` exist only inside `createKit()`, one 37 KB closure that would
    land in every render chunk (section 7, gate (j)).
  - It uses the palette's `boundary`, `boundarySide` and `boundaryLine` tokens.
  - It is inserted in `renderSvg` after the dots and before the region boxes (render.ts, between :306 and :309).
- **Slot captions.**
  - When `geometry.slots` has a node, its subtitle position (y = 111 + …) draws
    `<text class="aa-mono" data-slot="1">SLOT</text>` in place of the catalogue subtitle. It does so in general
    diagrams too.
  - Defaults: cycle `STAGE n`; timeline: the `at` text; journey and process: none.
  - `scripts/lib/software-captions.ts:27` exempts `data-slot` text, but asserts that the text is the view's slot, at or
    default value, so it can never be catalogue text.
  - The same commit fixes P2 review follow-up 3: entities are decoded before the tooltip comparison at :30.
- **Loop inference.** `lib/architecture/layouts/loop.ts`: `inferLoop(a,{maxNodes:20,maxEdges:40,maxSteps:20000})`
  returns the loop or `null` with the bound that stopped it. compileIr's `planView`, "Show as" and the D20 repair all
  call it. A dense 20-node graph stops on the step bound within 50 ms (timed in check-layouts).
- **Tours.** `completeTours` (lib/ir/tours.ts:9) changes only when a view is present:
  - a cycle gets one tour round the loop from `loop[0]`;
  - journey, timeline and process tours walk in `ranks` order.
- **"Show as".**
  - `components/studio/view-control.tsx` lets explain viewers pick System, Process, Cycle, Journey or Timeline. It
    validates through `viewProblem`, writes `view` (a cycle's loop through `inferLoop`), and shows any problem inline.
  - WS-0a mounts it in the inspector behind `gate('edit')`, and adds the drag, arrow-key and placed-add guard (D20).

### 3.7 Narration, the schedule and captions (WS-D; types in WS-0a)

```ts
// lib/studio/story-schedule.ts: pure; runs in Node, the client and the Worker
export const STORY_TIMING={reveal:.55,gap:1.3,eyebrow:.7,typing:.9,fadeOut:.15,boxGone:.5,
 defaultDwell:3.5,wordsPerSecond:2.5,minDwell:2,maxDwell:20} as const;   // the literals of story-player.ts:65, :383-408
export type StepPlan={node:string;edge:string|null;dwell:number;text?:string};
export function narrationDwell(text:string,nodeDwell:number):number      // max(nodeDwell, ceil((words/2.5)·2)/2), ≤20
/** null when the project has no say= and no stepDwell. playerConfig then omits `steps`, so its JSON is today's. */
export function stepPlan(p:Project):StepPlan[]|null
export type ScheduleStep={index:number;node:string;edge:string|null;start:number;reveal:number;read:number;end:number;text:string};
export function storySchedule(c:Pick<PlayerConfig,'nodes'|'edges'|'edgeIds'|'steps'>):{steps:ScheduleStep[];total:number}
// PlayerConfig gains, each omitted when absent: steps?:StepPlan[]; safe?:{x0:number;y0:number;x1:number;y1:number}
// (safe is a fraction of the player's visible view; only video-export sets it)
// lib/studio/captions.ts: the one SRT/VTT module; P4 reuses it (D25)
export type Cue={index:number;start:number;end:number;text:string};       // seconds of video time
export function captionCues(p:Project,o:{speed?:number;title?:number}={}):Cue[]   // storySchedule + video-layout timeline()
export function stamp(t:number,sep:','|'.'):string                         // ms-rounded HH:MM:SS,mmm or HH:MM:SS.mmm
export function toSrt(cues:Cue[]):string
export function toVtt(cues:Cue[]):string                                   // 'WEBVTT', blank line, cues; escapes &, < and -->
export function parseSubs(text:string):Cue[]
```

- **Timing model.** For step i:
  - start(0) = 0; `reveal = start + .55`; `read = reveal + dwell`; `end = read + 1.3`, except the last step, which ends
    at `read`;
  - the total is rounded to ms, exactly as story-player.ts:63-66 does today;
  - dwell = `steps?.[i].dwell ?? node.dwell ?? 3.5`.
- **Cue edges** (D12). A cue starts at `title + (start + .9)/speed`, when typing begins; it ends at
  `title + (read + .15)/speed`, when the words have faded; the last cue ends at `title + total/speed`. Here
  `title` = 2.5 s (video-layout.ts:23-27). The first character appears within `1/capRate` of the start, and
  `capRate ≥ 55` characters a second (story-player.ts:204), so it is inside one 30 fps frame at speeds of 0.6 and
  above; the speed control's minimum is checked against it in check-captions.
- **Cue text** is the source string (`say`, else description, else label), with whitespace collapsed. It is never the
  DOM's typed text, which drops the space at each line break.
- **mountStory edits, minimal and self-contained.** It still imports nothing, because it is inlined by `toString`.
  - It reads `config.steps?.[i].dwell` and `.text`.
  - It clamps the caption box to `config.safe` on all four placements, including the left and right placements that
    today clamp only y (story-player.ts:209-219).
  - It stamps `data-caption-step="<i>"` on the caption group.
  - With none of these fields, its behaviour is today's. check-player-parity proves it.
  - If the owner refuses D10, these edits go into `mountNarratedStory` instead, and `mountStory` is untouched.
- **A source seam for P4.** `video-export.ts` builds its frames, cues and probe from one
  `storySource(project,o):ExportSource`, with `ExportSource={duration:number;cues(speed:number):Cue[];renderAt(t:number,dt:number):void;snapshot():string}`.
  P4's `FrameSource` refactor generalises this type; the captions, the probe and the guard below sit behind it, not in
  the frame loop.
- **Runtime guard in the exporter.** When captions are requested, `exportVideo` throws if
  `storySchedule(config).total` differs from `player.renderAt(0).duration` (video-export.ts:71) by more than 1e-6 s,
  and refuses `captions:true` when `presentation.popups` is off ("Captions need component pop-ups on."). So the SRT and
  the MP4 can never come from different timelines.
- **Studio.**
  - `components/studio/narration-panel.tsx` (explain viewers, behind `gate('edit')`) edits each step's `say` and dwell
    in the Story outline tab (diagram-studio.tsx:229). A dwell above 7 makes the project version 2 (`withV2`). A step
    whose edge appears in another flow shows that flow's name.
  - The panel shows a 7-line overflow warning, measured in the browser with the player's own wrap.

### 3.8 Video: the safe area, caption files and the probe (WS-D)

```ts
// lib/studio/video-layout.ts
export function safeArea(preset:VideoPreset,short=1080):Rect|null   // '9:16' → {x:54s,y:231s,w:896s,h:1266s}; others → null in P3
export function videoLayout(preset:VideoPreset,o:{safe?:boolean}={}):VideoLayout   // safe only for a narrated 9:16 export
// With o.safe, the header (title), the diagram rect and the footer words sit inside safeArea; the progress bar, a
// picture, keeps its place. Without it, today's layout, byte for byte.
// lib/studio/video-export.ts
VideoExportOptions += captions?:boolean;
VideoExportOptions += captionProbe?:(i:number,s:{step:number|null;text:Rect[];fontPx:number})=>void;   // frame-pixel boxes of the typed lines, from the snapshot
VideoExportResult  += captions?:{srt:string;vtt:string;cues:Cue[]};
```

- **A narrated 9:16 export** (captions requested, or a P3 field present) passes `safe` (the safe area, as a fraction of
  the diagram rect) to the player and uses `videoLayout('9:16',{safe:true})`. Every other export is today's (D11).
- **The real-time WebM fallback** (video-export.ts:237-242) cannot meet the 1-frame rule, so it refuses `captions` with
  a plain message. That block is on the P1 watch list (SAF-4); the refusal is a guard at the call, not a rewrite.
- **`video-dialog.tsx`** gains "Captions file (SRT and VTT)" for explain viewers, and downloads both files beside the
  MP4.

### 3.9 carries= packets (WS-D; call sites wired in WS-0a)

```ts
// lib/architecture/shapes.ts
export function packetShape(kind:Edge['kind'],colors?:{fill:string;stroke:string},carries?:Carry):string  // no carries: today's bytes
export const carryRoles:Record<Carry,{color:string;label:string}>   // Water · droplet, Money · coin, Person · token, Document · sheet, Energy · spark
export function packetLegend(a:Architecture,animated:boolean):[string,{color:string;label:string}][]  // today's shownPackets when no edge carries
```

WS-0a changes three call sites to pass `e.carries`: render.ts:292-295 (the legend), render.ts:332 (SMIL) and
story-player.ts:47 (`playerConfig`, outside the inlined `mountStory`). Until WS-D lands, the third argument is ignored.

### 3.10 Shapes: kit 2, the figure, sidecars, approvals (kit 2 WS-Ba; sidecars and approvals WS-Bb)

```ts
// lib/shapes/types.ts
export const KIT_MAJORS=[1,2] as const; export const KIT_MAJOR:KitMajor=2;   // check-explain.ts:196 asserts 1 today; Ba changes that line
ShapeIssue.gate: 'G0'|'G1'|'G2'|'G3'|'G4'|'G5'|'G6'|'G7'|'G8'|'G9'|'G10'|'G12'|'G13'|'M';   // M = the motif registry; G11 is P4's temporal replay
// lib/shapes/spec.ts
export const PROPS=['medic_cross','toque','gown','briefcase','coin','sheet','gavel','headset','camera','hard_hat','mortarboard','ballot'] as const;
export type Prop=(typeof PROPS)[number];
export const PROP_FRAME:Record<Prop,'hand'|'head'|'torso'>;   // head: toque, hard_hat, mortarboard, headset; torso: gown, medic_cross; hand: the other 6
// kit-2 part: {p:'figure';id?:string;pose:'stand'|'sit';at?:[number,number];face?:'left'|'right';prop?:Prop}
// kit-2 part: {p:'recess';id?:string;on:string;face:Face;shape:'rect'|'stadium'|'arch';at:[number,number];size:[number,number];depth:number}
// kit-2 fields (D32), all optional, so a kit-2 spec without them reads like kit 1:
//   lathe.corners?:number[] (hard-knot indices, 1..n-2)   ring.band?:'flush'|'collar' (+ collar w, lift)
//   tube.behind?:string (part id the back chunk is drawn before)   role:'detail' on a solid ≤ span/5, at most 4
// kit 2 = every kit-1 part kind plus figure and recess, with at most 2 figures. G1 for kit 2: a figure counts as 1 solid,
// its prop as 1 mark; details sit outside the 4-solid budget.
export function parseShapeSpec(v:unknown):ShapeSpec      // dispatches on v.kit: 1 → today's kit-1 grammar exactly; 2 → kit 2
// lib/shapes/compile.ts:331
const COMPILERS={1:compileV1,2:compileV2};               // compileV2 = kit-2 drawers: P10 figure, P11 lathe, P12 band, P13 tube, P14 recess
// lib/shapes/kit/primitives.ts (additive; kit-1 drawers P1-P9 untouched)
export function figure(k:Kit,o:{pose:'stand'|'sit';u:number;v:number;scale?:number;face:'left'|'right';family:Family;prop?:Prop}):Part  // P10: two literal pose tables, axis-aligned capsules, order table, hand, head and torso frames
export function lathe2(k:Kit,o:{at:V3;profile:[number,number][];corners:number[];tones:Tones}):Part[]  // P11: PCHIP per smooth run, bands per corner, P9 crease rings
export function band2(k:Kit,o:{host:CylPlan;r:number;mode:'flush'|'collar';w:number;lift?:number}):Part[]  // P12: limb-trimmed, or far body/collar/near body
export function tube2(k:Kit,o:{path:V3[];gauge:4|6|8;caps:[Face|null,Face|null];behind?:string}):Part[]   // P13: 3D fillets ≥2 gauges, face-plane end ellipses
export function recess(k:Kit,o:{host:PartPlan;face:Face;shape:'rect'|'stadium'|'arch';at:[number,number];size:[number,number];depth:number}):Part  // P14: analytic clip, no clipPath
// lib/shapes/face.ts (Ba): export function onFace(p:V3,host:PartPlan):Face|null   // compiler geometry; primitives.ts (P13) and seat.ts import it
// lib/shapes/meta.ts (WS-B, day 0). The sidecar lives outside the spec, so it never changes a cs_ id.
export type ShapeMeta={name:string;object:string;useWhen:string;distinguish:string;
 domains:Domain[];roles?:Role[];person?:{role:string;pose:'stand'|'sit';prop?:Prop};
 fallbackIcon:IconId;kind:Kind;mark?:string;motif?:string;          // motif: a reserved motif this shape legitimately carries (e.g. coin)
 requires?:string};                                                // a profile-2 REQUIRES2 regexp source the resolver applies to this shape
// files: assets/shapes/<name>.json (spec), assets/shapes/<name>.meta.json (sidecar)
// built by build-shapes: lib/shapes/shape-index.json = {version:1,shapes:{id,name,object,useWhen,distinguish,domains,roles?,person?,fallbackIcon,kind,requires?}[]}
//   from approved, active names only; no blind-naming synonyms, no mark or motif
```

**Approval record**, `assets/shapes/approvals.json` (append-only):

```json
{"batches":[{"batch":1,"sheet":"outputs/p3-review/batch-1.html","sheetSha256":"…","reviewedBy":"founder","at":"2026-11-09",
 "decisions":{"syringe":{"verdict":"approve","specSha256":"…","artSha256":"…","floats":[]},"x_ray_film":{"verdict":"redraw","note":"film edge lost at 32 px"}}}]}
```

- `build-shapes.ts` registers a draft from `assets/shapes/drafts/<batch>/` only when its canonical spec's sha256
  **and** the sha256 of its compiled 6-state art match an `approve` verdict (D32). A changed spec, or a kit-2 drawer
  change that moves the art, needs a new approval. It also runs G10 (e) and G12 (screen-gates.ts) and writes the id's
  cost entry (`check:shapes:cost --ids`, WS-Bb step 8), and refuses a new kit-1 id. `floats` lists the G10 floats
  the sheet showed for that shape.
- Beside each spec: `assets/shapes/<name>.meta.json` (the sidecar), `assets/shapes/briefs/<name>.json` (the brief) and
  `assets/shapes/reviews/<name>.json` (the review record), D33 and 3.17. Only the spec is hashed.
- The registry stays append-only (`retired/` for a retired id). Drafts never ship.
- A shape is in `shape-index.json` once approved, but the resolver uses it only once WS-A lists its name in
  `lib/ir/indexed-shapes.json` (3.12). So an approval never changes resolver output by itself.

### 3.11 Raster gates and the motif registry (scripts only, WS-Bb)

```ts
// scripts/lib/raster.ts: @resvg/resvg-wasm 2.4.0, pinned as a devDependency (today it is only transitive)
export type Raster={px:number;rgba:Uint8Array};
export function rasterArt(markup:string,px:24|32|64,background:string):Raster   // the 122-unit frame mapped to px
// scripts/lib/gates-raster.ts
export function g6(art:IconArt,report:CompileReport):ShapeIssue[]
export function similarity(a:Raster,b:Raster):{iou:number;edge:number;sim:number}  // sim = 0.4·iou + 0.6·edge
export function g8(id:string,meta:ShapeMeta,pool:Map<string,Raster>,T:number):ShapeIssue[]
// scripts/lib/motifs.ts, reading assets/shapes/motifs.json
export type Motif={id:string;meaning:string;allowed:string;references:IconId[];detect:'figure'|'coin-stack'|'hex-prism'|'raster';threshold?:number};
export function motifFlags(spec:ShapeSpec,meta:ShapeMeta,r:Raster,refs:Map<IconId,Raster>):{motif:string;reason:string}[]
```

- **Initial `motifs.json`:**

  | Motif | Meaning | Detector | References |
  |---|---|---|---|
  | `coin` | money | coin-stack (≥2 flat cylinders, or gold) | — |
  | `person` | person | any `figure` part | `customer`, `team`, `mentor` |
  | `hex` | model or compute | hex-prism | `function`, `transformer` |
  | `truck` | road freight and delivery | raster | `line_haul`, `first_mile` |
  | `bot` | agent | raster | `environment`, `reflect`, `sandbox`, `swarm` (the agentic group's round-bot icons) |

  `allowed` is a regexp source over the sidecar's `object` and `useWhen`.
- **Where it runs.** `check-shapes` runs G6, G8 and the motif check for every P3 id. Library rasters are computed once
  per run.
- **Calibration** (`scripts/calibrate-raster-gates.ts`) writes `docs/evaluations/raster-gates-2026-11/`:
  - the G6 distributions over the library;
  - the G8 nearest-neighbour table and `T`;
  - the motif hits on the library, where every legitimate motif user must flag 0 under its own meaning.

### 3.12 Resolver: shape candidates and scoring (WS-A)

```ts
// lib/ir/resolve-icon.ts
export type IconCandidate={icon:IconId;score:number;shape?:CsId};
export type IconResolution={icon:IconId;kind:Kind;status:IconStatus;score:number;margin:number;candidates:IconCandidate[];domain:Domain|null;reason:string;shape?:CsId};
// lib/architecture/rep.ts
export type IconRep={status:IconStatus;candidates:IconId[];domain:string|null;shapeCandidates?:CsId[]};
// lib/ir/explain.ts: DomainIconReport += shape?:CsId
// lib/ir/domain.ts: domainResolver.resolve(c,id,context) → {kind,icon,shape?,report}
// lib/ir/indexed-shapes.json (WS-A): {names:string[]} — the approved shapes the profile-2 resolver may pick
```

- **Index.** Profile 2's index is the catalogue plus every `shape-index.json` entry whose name is in
  `indexed-shapes.json`, with the frozen catalogue IDF (D27).
  - A shape entry's "group" for the ALLOWED filter is its `domains`.
  - `REQUIRES2` may name `shape:<name>`, and a sidecar's `requires` is applied as one.
  - The tie-break under profile 2 is score, then the in-domain group rank, then catalogue order. Profile 1 keeps the
    alphabetical tie-break (resolve-icon.ts:311), so its snapshot holds.
- **Person v2 role words (profile 2, `PERSON2`).** They apply in every domain. Consumers are not in the table (D5).

  | Role words | Shape |
  |---|---|
  | nurse, doctor, clinician, paramedic, medic, surgeon | `person_medic` |
  | chef, cook, line cook, baker | `person_chef` |
  | waiter, waitress, clerk, registrar, official, legislator, lawmaker, senator, MP, representative | `person_official` (sheet) |
  | founder, manager, entrepreneur, executive | `person_business` (briefcase) |
  | investor, angel, donor, funder, payer | `person_investor` (coin) |
  | judge, magistrate, speaker of a chamber | `person_judge` (gavel) |
  | operator, dispatcher, support agent, call handler | `person_support` (headset) |
  | creator, journalist, photographer, filmmaker, streamer | `person_creator` (camera) |
  | builder, worker, technician, labourer | `person_worker` (hard hat) |
  | teacher, lecturer, student, graduate | `person_teacher` (mortarboard) |
  | voter, citizen | `person_voter` (ballot) |
  | patient, only with bed, ward, admitted or recovering | `person_patient` (sit, gown) |

  `server` is deliberately absent (a software word), and organisation nouns never resolve to a person (D5).
- **Scoring of shape picks** in every gate set follows D4: prohibited if `shape:<name>` or its `fallbackIcon` is
  prohibited; acceptable only if `shape:<name>` is accepted.
- **compileIr `resolver:'domain'`** sets `node.shape` and copies the spec from `specFor(id)` into `a.shapes` (up to
  `MAX_SHAPES`; beyond it, the fallback icon with a warning). It does so for a version-1 document too, because the
  domain path already writes `rep`, which makes the result version 2.
- **The lesson branch** of generate-compact.ts (:118, :195) sets `concept.shape` and `ir.version=2` when it picks a
  shape. It imports `lib/shapes/registry-all.ts` and the shape index lazily (`await import`), inside the profile-2
  branch only, so neither is in the startup graph or in any chunk but the generate route's (section 7).
- **The chip UI** (`components/studio/icon-report.tsx:29`) lists shape candidates beside the icon candidates, with
  thumbnails from the thumbnail sheet (3.13).

### 3.13 Kit art and specs per id, the client chain, and the Worker route (WS-E; seams in WS-0a)

```ts
// lib/architecture/kit-art.ts
export class KitArtMissing extends ShapeError{readonly id:CsId}
export function kitArt(id:CsId):IconArt          // bundled six → loaded → Node default → client placeholder; else KitArtMissing
export function hasKitArt(id:CsId):boolean       // true without the placeholder
export function addLoadedKitArt(id:CsId,art:IconArt):void
export function setKitArtPlaceholder(f:((id:CsId)=>IconArt)|null):void   // the browser sets it; Node, the SSR build and the Worker never do
export function strictKitArt<T>(draw:()=>T):T    // runs one synchronous draw with the placeholder off
export function kitArtIdsOf(a:Pick<Architecture,'nodes'|'shapes'>):CsId[]
// lib/shapes/registry.ts (runtime; WS-E)
export const KIT_SHAPE_NAMES:Readonly<Record<string,CsId>>     // from registry-ids.json, as today minus retired
export function isKitId(id:string):boolean                    // registry or retired
export function specFor(id:CsId):ShapeSpec                     // bundled P2 six → loaded → registry-all (lazy chunks, Node); else ShapeError
export function assertShapes(a:Pick<Architecture,'nodes'|'shapes'>):void   // isKitId + sha256(canonical) matches id and h; MAX_SHAPES; node.shape in keys
// lib/shapes/limits.ts (WS-0a): export const MAX_SHAPES=12   (registry.ts and presentation.ts import it from here)
// lib/shapes/sha256.ts (WS-E): export function sha256Hex(s:string):string   // pure, synchronous, about 1 KiB gzip
// lib/studio/prepare.ts (WS-0a lands no-ops; WS-E implements)
export async function prepareArchitecture(a:Architecture,get?:typeof fetch):Promise<void>   // load /kit/<id>.json for every node.shape not held
export async function prepareProject(p:Project,get?:typeof fetch):Promise<Project>
export async function kitThumbs(palette:ComponentPalette):Promise<Record<CsId,{label:string;svg:string}>>
// lib/studio/kit-client.ts (WS-0a no-op hook; WS-E implements)
export function useKitArt(a:Architecture):number                // a version number that changes when missing kit art lands
// lib/art/source.ts (WS-E)
export type ArtId=IconId|CsId;
export function artIdsOf(a:Pick<Architecture,'nodes'|'shapes'>):ArtId[]   // library ids as today, plus the cs_ id of every shape node
// lib/art/worker.ts (WS-E)
export async function withArt<T>(ids:ArtId[],assets:Fetcher|undefined,draw:()=>T|Promise<T>):Promise<T>
// cs_ ids not held → /kit/<id>.json (≤12 per share); library ids → /art/<ART_VERSION>/<id>.json (≤30) as today;
// the retry catches ArtMissing and KitArtMissing, at most twice.
```

- **Build.** `scripts/build-kit-art.ts` reads `registry-data.json` in Node and writes:
  - `public/kit/<id>.json` = `{spec, art}` for every registry id, retired ones included;
  - `public/kit/thumbs-<palette>.json` for the 4 picker palettes (light, dark, mono-light, mono-dark);
  - `lib/shapes/registry-ids.json` = `{names:{[name]:id}, ids:{[id]:{kit:1|2, h:"<sha256 hex digits 13-32>"}}, retired:[…]}`;
  - `lib/architecture/kit-art-all.json`, for Node only, and `lib/shapes/registry-all.json`, for Node and the lesson's
    lazy chunk;
  - `lib/architecture/kit-art.json` and `lib/shapes/registry-p2.json`, unchanged (the frozen six).
- **Bundles.** `build/art-env-plugin.ts` swaps `lib/art/kit-default.ts` for `lib/art/kit-none.ts`, and
  `lib/shapes/registry-default.ts` for `lib/shapes/registry-none.ts`, in the `rsc`, `ssr` and `client` environments.
  `registry-all` reaches a bundle only through the lazy imports of 3.12 and the client's domain-import chunk, which
  carries the SSR guard (section 0), so `dist/server` holds one copy.
- **Worker.** `shares.ts:140` and `:187` already pass `artIdsOf(p.architecture)` to `withArt`; with the new return type
  they now load kit art too. `lib/studio/shares.ts` is unchanged before the P1 sync.
- **Client.**
  - `kit-client.ts` sets the placeholder when it loads in the browser (the setter sits behind `import.meta.env.SSR`,
    because client components are built for SSR too): `kitArt` of a missing id returns `concept_card`'s art, wrapped in
    `<g data-kit-pending="<id>">` in each state's markup, and queues a load. `useKitArt(a)` (mounted by WS-0a in `DiagramStudio`) feeds
    `drawing`'s memo, so the canvas redraws when the art lands.
  - The early, fire-and-forget calls: `arrive()` (studio-tab.tsx:90, which the generation result :102 and :123, the
    instant import :139, the format import :161, loadExample :142 and loadDraft :168 all go through) and `reopen()`
    (:164: remix, `.archie.json` open, `openProject`) call `void prepareArchitecture(a)`. The kept-tab restore
    (app/page.tsx:78-88) needs no edit: the restored tab mounts, `useKitArt` sees the missing ids, and the canvas
    sharpens.
  - **Strict paths:** the Download menu (diagram-studio.tsx:230-235: video, HTML, PNG, SVG), the video dialog and the
    share dialog's publish first `await prepareProject(p)`, then draw under `strictKitArt`. A placeholder can never
    reach a file or a share.
  - **Picker and chips:** `KitShapeOption` becomes `{id,label,thumb}` (diagram-studio.tsx:157, controls.tsx:60), with
    `thumb` from `kitThumbs(palette)`, loaded through `import('@/lib/studio/prepare')` behind the SSR guard when the
    popover first opens. Choosing a shape awaits
    `prepareArchitecture` for that id, then calls `pickKitShape` (project.ts:86-89), which copies `specFor(id)`.
  - **IR import:** before `compileIr`, the importer (studio-tab.tsx:133-137) scans the text for `shape=cs_…` and awaits
    `prepareArchitecture` for those ids, so `specFor` holds them.

### 3.14 Templates (WS-F; types in WS-0a)

```ts
// lib/studio/templates.ts
export type TemplateSubject='science'|'earth'|'civics'|'food'|'health'|'media'|'business'|'industry';
export type TemplateEntry={id:string;title:string;subject:TemplateSubject;kind:ViewKind|'system';ir:string;flowId?:string;
 presentation?:Partial<Pick<Presentation,'lens'|'popups'|'focus'>>;
 facts:{status:'draft'|'reviewed';reviewedBy?:string;at?:string;notes?:string;textSha256?:string}};
export type TemplateCard={id:string;title:string;subject:TemplateSubject;kind:ViewKind|'system';seconds916:number;steps:number};
export const templatePath=(id:string)=>`/templates/${id}.archie.json`;
export async function loadTemplate(id:string,get:typeof fetch=fetch):Promise<Project>   // id checked against the index; fetch, parseProject, prepareProject
```

- **Source:** `templates/<id>.ir` plus `templates/index.json` (`TemplateEntry[]`). Concepts write `shape=@<name>`;
  `build-templates` replaces each with its id from `KIT_SHAPE_NAMES` before `parseIr`.
- **Built:** `public/templates/<id>.archie.json` (a version-2 project, committed) and `public/templates/index.json`
  (`TemplateCard[]`).
- **`facts.textSha256`** pins the reviewed text: the sha256 of every label, description and `say` in the template. A
  shape redraw changes ids, not text, so it needs no new fact review.
- **Route:** `app/page.tsx` handles `/?template=<id>&ref=template#studio` the way it handles remix (:29-35), after
  checking `id` against `/templates/index.json`. When `place()` (:114-115) has no free tab and the canvas on screen is
  not empty, it asks before replacing it.
- **Ref:** `'template'` joins both `REFS` lists (app/page.tsx:16 and lib/studio/refs.ts:3). The visit is counted with
  `track('remix')` under ref `template`, since `FunnelEvent` is the closed `EVENTS` list (referrals.ts:9).
- **Gallery:** `components/studio/template-gallery.tsx`, mounted by WS-0a in studio-tab.tsx through `React.lazy`
  behind the SSR guard (section 0), shown when `me.templates ?? me.explain`.

### 3.15 Switch rows (WS-E)

```ts
// scripts/switches/explain-p3.ts
export type RowKit={check:(row:string,value:string,run:(l:Lane)=>Promise<string>)=>void;same:Function;notApplicable:Function;
 helpers:{boss:Function;person:Function;me:Function;draw:Function;api:Function;share:Function}};
export function explainP3Rows(row:string,k:RowKit):void       // registers the R21-p3-* checks (section 5) under R21
```

- **The hook into check-switches.ts** is 2 lines, after `R21` (check-switches.ts:460). The integrator adds it after the
  P1 sync (8.5), and passes check-switches' own helpers (`boss` at :468, `me` at :74, the share helper) in `RowKit`.
- **Before the sync,** WS-E runs the same rows through `scripts/check-p3-worker.ts`, a small Miniflare runner built on
  `scripts/switch-worker.ts`. It re-implements those helpers, so every P3 row is **provisional** until the first
  cumulative `check:switches` run after the sync passes it with the real ones.

### 3.16 The flattener and the geometry gates (flattener WS-0a; gates WS-Ba; D31, D34)

```ts
// scripts/lib/flatten.ts (WS-0a, tagged p3-0a-flatten on day 1): Node only, shared by diagram-lint and the screen gates
export type Poly={points:Point[];closed:boolean};
export function flattenPath(d:string,o:{tol:number;budget?:number}):Poly[]
// M L H V C S Q T A Z in both cases. Béziers are subdivided until every control point is within tol of its chord; an arc
// goes to centre form and is sampled to a sag ≤ tol. Throws on any other command, and when the budget (default
// 16,384 subdivisions per path) runs out.
export type Drawn={order:number;el:string;fill:string|null;stroke:string|null;width:number;polys:Poly[]};
export function flattenSvg(markup:string,o:{tol:number}):Drawn[]
// path, circle, ellipse, line, polyline, polygon and rect are modelled; g, title and desc pass; any other element throws.
// lib/shapes/depth.ts (WS-Ba)
export const VIEW:V3;                                     // −(1,1,1)/√3, the house projection's view ray
export function nearestHit(part:PartPlan,o:V3):number|null   // analytic ray-primitive distance, per part kind (D31)
export function depthOrder(s:ShapeSpec,r:CompileReport):{issues:ShapeIssue[];wanted:string[];cycles:string[][]}  // G9
// lib/shapes/seat.ts (WS-Ba)
export type Floats=Record<CsId,{part:string;pose:'rest'|'extreme';reason:string}[]>;   // assets/shapes/floats.json
export function seated(s:ShapeSpec,r:CompileReport,floats:Floats):ShapeIssue[]   // G10 (a)-(d), (f)-(i); (i) poses the motion group at its extreme (D31)
// onFace lives in lib/shapes/face.ts (3.10), imported by seat.ts and by P13 for face-plane end caps
// scripts/lib/screen-gates.ts (WS-Ba)
export function lineEnds(art:IconArt):ShapeIssue[]        // G12, the 6 clean states
export function crowding(art:IconArt,r:CompileReport):ShapeIssue[]   // G10 (e)
// lib/shapes/validate.ts: G13 wobble for kit-2 lathes; validateShape calls depthOrder and seated. build-shapes,
// shape-draft and check-shapes also call lineEnds and crowding on the compiled art, so no draft registers without
// G10 (e) and G12. No request path imports any of these (D31 guards).
```

- **Order in check-shapes:** G0-G5 and G7 (as today), then G9, G10, G12 and G13, then G6, G8 and the motif check. Each
  gate group runs its planted controls first, in the same process.
- **P4.** P4's lint panel may load `depth.ts` through one client `import()` in `lib/explainer/`. That exemption is named in
  the guard, and check-startup (j)'s marker still fails any `dist/server` chunk that holds the module (8.6).

### 3.17 Authoring records (WS-Bb; D33)

```ts
// scripts/lib/authoring.ts (WS-Bb): zod schemas, read by shape-draft and check-shapes
export type ShapeBrief={name:string;object:string;distinguish:string;motion:{verb:Verb;meaning:string};
 parts:{id:string;job:string}[];                        // ≤12
 accents:{accent:Accent;reason:string}[];techniques:('lathe'|'tube'|'recess'|'figure'|'union'|'extrude'|'plate'|'band')[]};
export type ReviewRound={cycle:number;n:number;at:string;   // cycle 1 before the first sheet (n ≤ 4); each later cycle n ≤ 2
 specSha256:string;artSha256:string;gates:Record<string,{pass:boolean;issues:number}>;
 sheet:string;crops:string;findings:{row:string;where:string;note:string}[];improved:string[];regressed:string[];tokens:number;minutes:number};
export type ReviewCycle={cycle:number;opened:'first'|'redraw'|'floor'|'stuck';batch?:number|'R';note?:string};   // what opened it
export type ShapeReview={name:string;briefSha256:string;exemplars:string[];cycles:ReviewCycle[];rounds:ReviewRound[];
 nameIt?:{at:string;px24:string[];px32:string[];px64:string[];hit64:boolean;collisions:string[]};outcome:'staged'|'stuck'};
```

- `shape-draft.ts <batch>/<name> --round N` writes `outputs/p3-drafts/<name>/r<N>.png` (the sheet views),
  `r<N>-crops.png` (4x and 8x of every G10 contact pair and G12 end, light and dark), `r<N>-256.png` and
  `r<N>-vs-r<N-1>.png`, and appends round N to the record. The sidecar's `object` must equal the brief's.
- check-shapes checks the current cycle only: a P3 id with no record, a current cycle over its cap (4 in cycle 1, 2
  after), a cycle with no opening verdict, a last `specSha256` that is not the approved one, or a stuck outcome without
  a verdict fails. A redraw keeps its name and its record (templates use `@<name>`, D19). Planted: a spec without a
  record fails; a third round in a redraw cycle fails; a record whose cycle 1 used all 4 rounds passes with a new
  cycle at round 1.

### 3.18 Flash check (WS-E; D36)

```ts
// scripts/lib/flash.ts (WS-E): Node only; frames as a luminance grid, not RGBA (D36)
export type LumaFrame={w:number;h:number;lum:Uint8Array;red:Uint8Array};   // per cell, quantised to 0-255: relative luminance; WCAG saturated red
export function lumaGrid(rgba:Uint8Array,w:number,h:number,step:number):LumaFrame // the same code, inlined into the page as a string
export function flashes(frames:Iterable<LumaFrame>,fps:number,frame:{w:number;h:number}):{general:number[];red:number[];worst:{at:number;count:number}}
export function flashProblem(r:ReturnType<typeof flashes>):string    // '' or "4 general flashes in 1 s at 12.4 s"
```

check-captions-browser computes the grid in the page from each pre-encode frame it already draws (16 × 16 px cells,
so 68 × 120 cells at 1080 × 1920, 16 KB a frame and about 29 MB a 60 s template), and passes only the grid to Node.
The 10° field (341 × 256 px at 1024 × 768, scaled by the short side) is about 30 × 22 cells.

---
## 4. Workstreams

There are seven: a 3-day contracts stream (WS-0, two builders in parallel), then six streams. WS-B also has two
builders (WS-Ba for kit 2 and the geometry gates, WS-Bb for specs, review and naming), because the Anatomy lessons add
kit-2 craft and four gates that must exist before batch 1 (section 14). WS-A, WS-B and WS-E start on day 0 beside WS-0,
on files WS-0 does not touch. Each stream lists its files, what it must build, its tests, and when
it is done. Sizes: S ≤ 2 days, M 3-7 days, L 8-12 days of builder time. WS-B's calendar length is set by the owner's
review turnaround and the blind rounds, not by build time.

### WS-0 Contracts, seams, goldens and grammar (M, 3 days, two builders). Branches `wip/p3-0a-seams` and `wip/p3-0b-grammar`

Both parts branch from a3cff9d on day 0. WS-0a needs WS-0b's types, so **WS-0b's first commit** (the `View`, `Carry` and
field types of 3.1, and `layouts/validate.ts` with `viewProblem`) is tagged `p3-0b-types` by the end of day 0, and WS-0a
merges that tag on day 1. The integrator merges 0b, then 0a, at the end of day 2 (Fri 23 Oct), and every other stream
merges the result on day 3.

**WS-0a: seams and goldens.**
- **First commit, before any code change: "Record the P3 golden pins at a3cff9d"**:
  - `scripts/fixtures/render-golden/player-golden.txt`: `mountStory.toString()` under tsx, asserted byte-equal to the
    same text at 8a68dbc (from a throwaway worktree), so it is the text the golden and share digests were recorded
    with; frozen, never re-based (D10);
  - `scripts/fixtures/render-golden/player-parity-a3cff9d.txt`: the same text, as parity's first base (D30);
  - `scripts/fixtures/render-golden-v2.json`: the 28 variants of P2's version-2 fixtures (the cs-civic and water-cycle
    lesson projects that check-explain-render and check-share-render's v2 digest use), recorded once, with no `--update`;
  - `scripts/fixtures/p3-pins.json`: `{pin:'a3cff9d', playerGolden:<sha256>, playerParity:<sha256>, goldenV2:<sha256>}`.
    WS-E adds its baseline to this file on its own branch (WS-E step 1).
- **The flattener, next (day 1), tagged `p3-0a-flatten`:** `scripts/lib/flatten.ts` (3.16), with its planted controls:
  an unknown command throws, a `<text>` element throws, a Bézier past the budget throws, and an arc's sag stays within
  tol. WS-Ba merges the tag on day 2, and WS-C merges it with WS-0.
- **Layout seams** (3.4): in `render.ts`, rename today's `layout` to `systemLayout` in place (:22, the recursive call at
  :25, the `cap` option at :54) and add the `layout` dispatcher below it; `layouts/{types,index}.ts`, whose `ENGINES`
  stubs return the system layout with `fallback:'not-built'`.
- **Geometry and paths:** `lib/architecture/geometry.ts` (positions dropped for a kinded view before the cache test),
  and `lib/architecture/path.ts` (M/H/V only; `pathPoints` moved from render.ts:246-250); `geometryFor` goes through
  `geometry()`.
- **Router:** the `opts` parameter of `routeEdges`. With no `fixed` map it changes nothing; a `fixed` entry is returned
  as it is.
- **carries seams:** the optional third argument of `packetShape` (ignored for now), `packetLegend` returning today's
  list, and the three call sites (render.ts:292-295, :332; story-player.ts:47).
- **Scaffold and slot hooks** in `renderSvg`, as no-ops until WS-C fills them.
- **Shape limits:** `lib/shapes/limits.ts` with `MAX_SHAPES`; `registry.ts` re-exports it and `presentation.ts` imports
  it from there, so the share path no longer imports the registry for one constant.
- **Studio stubs:** `lib/studio/story-schedule.ts` (today's rule; about 15 lines), `captions.ts` (signatures),
  `templates.ts` (types), `prepare.ts` (no-ops), `kit-client.ts` (`useKitArt` returns 0; `useKitThumbs` builds the six
  P2 thumbnails from bundled art, as diagram-studio.tsx:157 does today).
- **Kit-art seam:** `strictKitArt` and `KitArtMissing` in `kit-art.ts`, as pass-throughs.
- **Component placeholders** that render nothing: `components/studio/{view-control,narration-panel,template-gallery}.tsx`.
- **`components/studio/diagram-studio.tsx`:**
  - mount `ViewControl` and `NarrationPanel`, both behind `gate('edit')` (:70-71), through `React.lazy` with the SSR
    guard (section 0), so neither reaches `dist/server`;
  - the kinded-view guard on drag, arrow keys and placed adds (:163, :169, :241; D20);
  - `useKitArt(a)` in `drawing`'s memo dependencies (:131);
  - the picker's options from `useKitThumbs` (:157), and `KitShapeOption` = `{id,label,thumb}` in `controls.tsx:60`;
  - `await prepareProject(p)` and `strictKitArt` around every Download handler (:230-235), the video dialog's export
    and the share dialog's publish.
- **`components/studio/studio-tab.tsx`:** mount `TemplateGallery` lazily with the SSR guard (shown when
  `me.explain`); `void prepareArchitecture(a)` in `arrive` (:90) and `reopen` (:164); the `shape=cs_…` pre-scan before
  the importer's `compileIr` (:133-137); and the SSR guard as the importer's first statement (:135), which keeps
  `ssr/_next/static/{import,domain}-*.js` out of `dist/server` (D9). All are small named lines on a watch-list file
  (8.3).
- **`scripts/benchmark/diagram-lint.ts`:** `lint()` uses `geometry()`; `polyline` uses `parsePath`.
- **`scripts/check-render-golden.ts`:**
  - GUARDED and TREES gain `lib/architecture/{layouts,geometry,path,scaffold}` and
    `lib/studio/{story-schedule,captions,templates,prepare,kit-client}`, with the future files in `LATER`;
  - the version-2 golden;
  - the D10 player substitution, with an assertion that at the pin it is the identity for all 24 inputs;
  - D37's GPU scan over `app`, `components` and `lib` minus `lib/explainer/**` (`getContext` with `webgl`,
    `navigator.gpu`, type names matching `\bGPU[A-Z]\w*`), with a planted probe for each and the catalogue's plain
    "Accelerator / GPU" text as a passing control.
- **`scripts/check-share-render.ts`:**
  - the D10 substitution in both digests (:141-151 and :170-184), with the same identity assertion;
  - the kit-shape project uses the 6 P2 ids, listed in the check, in place of `Object.values(KIT_SHAPE_NAMES)`
    (:155-160).
- **Rows stub:** `scripts/switches/explain-p3.ts`, with the signature (3.15) and no rows.
- **Fixture:** `scripts/fixtures/resolver/spec-list.json`, empty until the owner approves the list.

**WS-0b: grammar and schema.**
- **First commit, tagged `p3-0b-types`:** `lib/architecture/model.ts` type fields only (3.1), and
  `lib/architecture/layouts/validate.ts` (below).
- `lib/ir/model.ts`, `text.ts`, `compile.ts`: the whole grammar (3.2): parse, serialize, compile to fields and the
  round trip. `lib/ir/plan.ts` with the `planView` stub (declared view only). Loop inference is WS-C's.
- `lib/architecture/layouts/validate.ts`: `viewProblem` with every precondition of 3.4, and `MAX_RING`,
  `MAX_KINDED_NODES`.
- `lib/studio/project.ts`: the version-2 schema additions, `needsV2`, `projectNeedsV2`, the parse cross-checks
  including `viewProblem` (3.3), and `project()`'s version from `projectNeedsV2`.
- `lib/studio/presentation.ts`: `publicProject`'s version from `projectNeedsV2` (:93).
- `scripts/check-ir.ts`:
  - every new statement and option raises version 1's exact error in a version-1 text;
  - the version-2 round trip;
  - feedback without a kind compiles exactly as today.
- `scripts/check-explain-render.ts:247` only: a version-2 dwell of 20 is accepted; a version-1 dwell of 20 is still
  refused.
- `scripts/check-studio.ts`: the version-2 round trips, and the new fixture
  `scripts/fixtures/projects/narrated-stepdwell.v2.archie.json`, whose only version-2 data is a `stepDwell` and a dwell
  of 12: `project()` and `publicProject` keep it version 2, and it parses back.

**Exit (both parts).**
- `tsc` is clean.
- check:engine, check:web, check-studio, check-share-render, check-share-publish and check-render-golden (including the
  v2 golden and both substitution identities) are green.
- diagram-lint totals on the 20 equal base: 0 corners, 0 fallbacks, 0 relaxed, the same contacts.
- No output changes. The diff of render.ts:22-241 is the three reviewed lines.
- The integrator merges 0b, then 0a, into `claude/p3-explain-anything`.

---

### WS-A Resolver: fresh set, P2 carry items, shape indexing (L, about 10 days over 6 calendar weeks). Branch `wip/p3-A-resolver`. Exit criterion 1

A branches from a3cff9d on day 0 for the gate code (check-resolver.ts and its fixtures only), and merges the integration
branch on day 3 and after the day-6 freeze.

**Steps.**
0. **The fresh set and the amendment (the integrator, days 0-2).**
   - The integrator writes `scripts/fixtures/resolver/fresh-p3.json`: 60 concepts over the Appendix B topics, in
     founder77's case shape, with `shape:` accepts naming planned spec-list names (D3, D4). It is committed on the
     integrator's own branch `wip/p3-A-freeze`, never on A's.
   - The integrator writes the founder77 amendment (D4) for all 77 cases and the 3 extras, from concept text and the
     spec list only.
   - The integrator records the exposures that already exist in `docs/evaluations/founder-set-2026-11/p3-exposures.md`:
     f03 is named, with its label, pick and prohibit list, in P2's exit report and the founder-set README (:76-77) and
     in this plan, and an earlier draft of this plan seeded the craft file and root_system's row from it (removed in
     review, section 13).
   - `scripts/resolver-sheet.ts --set fresh-p3` and `--set founder77-amend` write `outputs/p3-review/fresh-p3.html`
     and `outputs/p3-review/founder77-amend.html`. They show lists only, never resolver output. Both go to the owner on
     day 3.
   - The tuner drafts `scripts/fixtures/resolver/traps-p3.json` (dev material, already seen in the 20 Oct live run). It
     holds:
     - the 9 word-match picks: invoice for Bill, Act of parliament and Refusal to sign; scrap for Bacteria, Worms and
       detritivores, and Humus; landfill for Food and garden waste; quench for Cooling; library for Library catalogue;
     - the unflagged wrong exacts: reactor for Skin vasoconstriction, deforestation for Infection cleared, venn for
       Raised set point and Set point lowered;
     - forklift for Plants;
     - "Push channel" → campaign (p2-exit-report.md:521-523).
1. **Freeze (day 6).**
   - Commit "Freeze the P3 fresh set before tuning", with `reviewedBy` (the owner, or the integrator if the owner has not
     answered by day 6, D3), plus a baseline run: `docs/evaluations/fresh-set-2026-11/baseline.json` (profile 2,
     **dev aggregates only**).
   - The integrator merges `wip/p3-A-freeze` into the integration branch on its own (a fixture-only mini-merge). A and
     B merge it before their next commit to the files of 8.4 step 8.
2. **Gate code (days 0-5, while the reviews run).**
   - Parameterise check-resolver over two sets:
     - `founder77`: the decision-(A) floor, with the `FINAL` pins untouched, plus the exit measures;
     - `fresh-p3`: dev 0/0 on every run; the held-out third resolved only by `--score-fresh-heldout` (step 9) and
       `--exit`, and gated against its own first score afterwards.
   - **Modes:**
     - `--dev-only` (builders): both held-out thirds are left out entirely, as today;
     - default (the integrator, inside check:engine): the founder held-out floor is gated and printed as "pass" or
       "fail (n cases)", with no aggregate, no case id and no 77-concept share. Today's default prints the held-out
       aggregate (check-resolver.ts:260-263); that output goes;
     - `--reveal-heldout` (the integrator only, step 6): names the failing held-out cases, as today;
     - `--score-fresh-heldout` (once, step 9) and `--exit` (once, step 10).
   - Allow `shape:` entries and score shape picks by D4, in founder77, fresh-p3, the 66 traps and traps-p3.
   - `--exit` gates ≤15/77 generic. Without it, only the dev share is printed.
   - `traps-p3` is gated at 0 prohibited under both profiles.
3. **The amendment lands (after the owner's review; no fallback).** Commit "Amend the founder set for P3 shapes",
   written by the integrator, reviewed by the owner. It records the new `casesSha256` in `baseline.json`. Nothing is
   indexed before it.
4. **Carry items, on dev only (days 6-15).** Each item lands as its own commit. Every commit keeps:
   - founder77 dev at 0/0, and the extras at 0 prohibited;
   - fresh dev at 0/0;
   - the 66 traps and traps-p3 at 0 prohibited under both profiles;
   - the profile-1 snapshot equal.

   The items:
   1. **The water rule** (decision (A)). Under profile 2, a bare water word never picks a water feature (well,
      dam, lake, river, aquifer, rain, ocean features). It is a general rule, tuned only on dev and fresh-dev water
      words (Appendix B puts at least 6 in the fresh set). `water_cycle` keeps its WHOLE_PROCESS label cues
      (resolve-icon.ts:224-232), so f06 Calvin cycle stays off it. The founder case behind decision (A) is held out:
      the tuner sees it only as the default run's pass/fail floor, and any `shape:` accept on it is the integrator's,
      in the amendment.
   2. **f06 Calvin cycle:** reaction, not feedback_loop. A `cycle` word with a chemistry or biology term does not pick
      `feedback_loop`.
   3. **The 9 word-match picks:**
      - `invoice` requires a money or payment word;
      - `scrap` requires a manufacturing context;
      - `landfill` requires a disposal word, and is not reached from compost;
      - `quench` requires a metal or industrial context;
      - `library` (the SDK icon) requires a software context.

      These are `REQUIRES2` entries.
   4. **The wrong exacts:** `REQUIRES2` for `reactor`, `deforestation` and `venn`; `campaign` requires a marketing word
      ("Push channel").
   5. **ALLOWED.science** (resolve-icon.ts:45) drops `manufacturing` under profile 2. Dropping `resources` is measured
      and kept only if the traps and fresh dev hold.
   6. **Cross-domain allowances (`CROSS2`)**, a profile-2 table of single icons allowed outside their group when the
      concept holds the icon's own anchoring word: `harvest` with harvest, crop or farm (f40 Harvest, business).
   7. **Tie-break** (:311): under profile 2 only, score, then in-domain group rank, then catalogue order. This fixes
      the f41 batch/step and f05 equilibrium/flask ties.
   8. **`REQUIRES2`** for `dashboard` and `checkout`.
   9. **Software cues:** `server`, `service`, `queue` and `app` on their own no longer infer software under profile 2.
      It takes two software cues, or a software noun phrase.
   10. **Cue side effects** (Q18, decided by day 3; the default below):
       - `diagnos\w*` counts toward health only with a health noun in the same concept;
       - `upload`, `video`, `audience` and `menu` infer business only when no software cue is present.
   11. **Lexical aliases** for the dev generics whose accept lists already hold a catalogue icon:
       - molecule for Carbon dioxide, Glucose and Oxygen released;
       - approval for Second chamber;
       - complete for Discharge;
       - collector and timeseries for Watch-time signals;
       - test_tubes and molecule for Lab tests and Antibodies under health;
       - safety and model for Content moderation and Recommendation model;
       - investment for VC and venture (f49 VC firm, once organisation nouns stop being persons, D5).

       They go in a profile-2 alias table, `lib/ir/aliases2.ts`. `assets/isometry/guidance.json` is never edited, since
       profile 1 reads it.
   12. **Concept-level domain correction:** research only. It is adopted only if every gate above stays green; the
       plain rule broke 4 dev cases.
5. **Shape indexing (from the wave-2 merge, after step 3).**
   - one commit per approved batch, "Index shape batch N", which adds its names to `lib/ir/indexed-shapes.json`;
   - consume `shape-index.json` (3.12): candidates and `IconResolution.shape`; `rep.shapeCandidates`;
   - `domain.ts` and `explain.ts` pass the shape on; compileIr's `'domain'` path sets `node.shape`;
   - the lesson branch of generate-compact.ts sets `concept.shape`, with `registry-all` and the index imported lazily
     (under Q13's `ASSETS` path, fetched from `ASSETS` once the day-17 sync lets the route pass it in; lessons draw no
     P3 shape before the first index commit on day 17 either way);
   - the `PERSON2` role rows (3.12), including f16 Legislator (`person_official`) and f61 Creator (`person_creator`);
   - the shape chips in icon-report.tsx, with thumbnails from `kitThumbs`.
6. **Floor failures caused by indexing (the integrator only).** Indexing can make a founder held-out case pick a shape
   its accept list lacks, which fails the decision-(A) floor ("acceptable at the score and not now"). Only the
   integrator's default run at a wave merge and the `--exit` run can fail on it; `--dev-only` never resolves those
   cases. When the default run prints "held-out floor: fail (n cases)" after an "Index shape batch N" commit:
   1. The merge holds. The integrator tells A only that batch N's index fails the floor, and A reverts that one commit
      on its branch.
   2. The integrator runs `--reveal-heldout` on its own machine (never in CI output, never shown to a builder) and
      records the exposure in `docs/evaluations/founder-set-2026-11/p3-exposures.md`: date, batch, case ids, picks, and
      who saw them.
   3. For each failing case, judged from the concept text and the shape's sidecar `object` only, as the amendment was:
      - **a gap in the gold list** (the shape correctly depicts the concept): the integrator writes "Re-amend the
        founder set (batch N)", adding the `shape:` accept, and the owner reviews it from an anonymised sheet (at most
        10 min; a counted review for the tripwire, section 9). It lands before the index commit is re-applied;
      - **a wrong pick**: the integrator names the shape, never the case, to A (a recorded exposure). A narrows that
        shape with a general rule tested on dev, fresh dev and the traps (a sidecar `requires`, or a REQUIRES2 entry), or
        leaves it out of `indexed-shapes.json`. An unindexed shape is still drawn by templates, IR `shape=` and the
        picker.
   4. At most 2 diagnosis rounds per batch. After that, the shapes involved stay unindexed.
7. **Lesson process view.** At generate-compact.ts:284, in the profile-2 branch only, call `withFeedbackKind(state.ir)`
   (`lib/ir/lesson-view.ts`). When a relation has type `feedback` and there is no kind, it sets `version 2` and
   `kind process`.
8. **Per batch.** Re-run dev, fresh dev, traps, traps-p3 and the snapshot, and append the dev tally to
   `docs/evaluations/fresh-set-2026-11/batches.md`. The working target is ≤4 dev generics of 52 (D2).
9. **Score the fresh held-out third once** (day 32, after the final index commit, every retirement of round 2 and the
   last tuning commit).
   - Commit "Score the P3 fresh held-out once". It records `heldout-final.json` and `heldout-final-cases.json` for the
     fresh set, pinned by sha256 in check-resolver, as P2 did.
   - If it is not 0/0, fixes may only be general rules that keep every gate in step 4 green. The first score stays in
     the README, and the owner decides whether exit 1 is met (as P2 D15 step 4; section 10, "Needed at the exit").
10. **Exit run.** `check-resolver --exit`: ≤15/77 generic; 0 wrong-exact and 0 prohibited on the 77; 0 prohibited on the
    extras; the decision-(A) floor holds; the fresh dev and held-out generic shares against D2's ≤35% expectation.
    Record it in the founder-set README, under "P3 exit".

**Freeze-order inputs.** Every file the profile-2 resolver reads is in 8.4 step 8's list: `lib/ir/{resolve-icon,domain,
explain,icons,aliases2}.ts`, `lib/ir/indexed-shapes.json`, `lib/shapes/shape-index.json`,
`lib/architecture/{classify-icon,icon-catalog,software}.ts` and `assets/isometry/guidance.json`.

**Files:**
- `lib/ir/{resolve-icon,domain,explain,aliases2,lesson-view}.ts`, `lib/ir/indexed-shapes.json`, `lib/ir/compile.ts`
  (after WS-0b);
- `lib/architecture/rep.ts`, `lib/architecture/generate-compact.ts` (the lesson branch only), `lib/architecture/lesson.ts`;
- `components/studio/icon-report.tsx`;
- `scripts/{check-resolver,resolver-sheet}.ts`, and `scripts/check-claude.ts` (lesson sections; P2 review follow-up 2,
  so the rep assertions at :412 and :599 compare against fixed expectations, not against `repOf` itself);
- `scripts/fixtures/resolver/{traps-p3,founder77}.json` (founder77 only through the integrator's amendment commits);
- `docs/evaluations/{founder-set-2026-11,fresh-set-2026-11}/**`.

The integrator owns `scripts/fixtures/resolver/fresh-p3.json` and `spec-list.json`.

**Done when:**
- exit 1 holds;
- the freeze precedes, and is an ancestor of, every tuning and index commit;
- check-claude's lesson sections pass, with Person v2 picks and the process view on the vaccine and bill fixtures;
- R21-doc-identical still holds: document generations have no `view`, no `shape` and no `say`.

---

### WS-B Shapes: kit 2, geometry and raster gates, Person v2, authoring loop, 57 specs, blind naming (two builders: WS-Ba L, about 11 days on days 0-11; WS-Bb L, about 12 days over 6 calendar weeks). Branches `wip/p3-Ba-kit` and `wip/p3-Bb-specs`. Exit criterion 2

**Branching.**
- Both builders branch from a3cff9d on day 0, limited to `lib/shapes/**` (except `registry.ts` and `limits.ts`) and their
  own scripts.
- Both merge the integration branch on day 3 and again after the day-6 freeze.
- Ba merges WS-0a's `p3-0a-flatten` tag on day 2.
- Bb merges Ba's tags `p3-Ba1` (G9, P11 lathe and the P10 figure, day 3), `p3-Ba2` (G10, G12, P12, P13 and the detail
  role, day 6) and `p3-B0` (kit 2 frozen, day 8).
- The integrator merges Ba, then Bb, in wave 2.
- "WS-B" below means both builders.

**WS-Ba: kit 2 and the geometry gates (D5, D31, D32).** Each step has a size in builder-days; they run in order, and
the 9 days before `p3-B0` hold 9 days of work. P2 built kit 1 in about a day (git log, 17 Oct), so the sizes are
cautious. If a step runs late, the specs that need it move to a later batch (Appendix A); `p3-B0` does not move.
1. **G9 (1.5 days; days 0-1).** `lib/shapes/depth.ts` (3.16): ray geometry along −(1,1,1) for every part kind (a lathe
   by profile root-finding, a figure by its capsules), the pair raster, erosion, cycles and the wanted order.
   - Planted: two parts swapped must fail; a flush box-on-box contact must pass, which tunes the tolerance.
   - The 6 P2 shapes are reported. G9's time on them is measured on day 2 (D31).
2. **Kit 2 core (2 days; days 1-3).**
   - Types and plumbing: `KIT_MAJORS=[1,2]`, `COMPILERS[2]`, the kit-2 grammar in spec.ts (3.10: `figure`, `PROPS`,
     `PROP_FRAME`, `recess` reserved, lathe `corners`, ring `band`, tube `behind`, `role:'detail'`), G1 for kit 2, the
     wider gate union, `lib/shapes/meta.ts`, `lib/shapes/face.ts`, and check-explain.ts:196's assertion moved to
     `KIT_MAJOR===2` (one line).
   - P11 lathe, with G13. Planted: a hand-typed profile that lurches must fail.
   - P10 figure (D5): the stand and sit pose tables; the hand, head and torso frames; each pose's order checked by G9;
     the two preview props (medic_cross on the torso frame, toque on the head frame).
   - Re-derived from the shipped `customer`, `team` and `mentor` art (violet, on a disc); it must match that motif
     (judged.txt:91).
   - **Measured here:** the compile cost of a kit-2 lathe and of the stand figure, first compile of a fresh process and
     warm. If either needs more than today's 25 ms and 5 ms (check-shapes.ts:48-50), the integrator re-sets that
     ceiling once to the measured value ×2 (WS-Bb step 8). G9 on seedling, leaf and the stand figure.
   - Tag `p3-Ba1` at the end of day 3, so Bb can sheet the preview on day 4.
3. **G10 and G12 (2 days; days 3-5).** `lib/shapes/seat.ts` (G10 (a)-(d), (f)-(i)) and `scripts/lib/screen-gates.ts`
   (G10 (e), G12), over `flatten.ts`.
   - Planted, each must fail: a floating box; a sunk box; a mark off its host face; a near-tangent pair (e); a tube
     with a loose end (d); a tube through a box (f); a tube with a close U-bend (g); a tube whose screen turn is tighter
     than its half-width (h), separate from (g); a press that sinks into a non-host solid (i); a lift that clips a
     neighbour (i); an open arc ending in mid-air (G12). A plain lift of a seated part must pass with no float.
   - Planted, each must throw: an unknown path command; an unmodelled element.
   - The gavel's head sits 6.5 units above its block at rest (gavel.json:6-10). With its band nubs and its handle rim
     (about 0.9 off the head), it is a kit-1 fault, reported only; a P3 spec in that state would need a `pose:'rest'`
     float with a reason.
   - **Measured here:** G10 + G12 on seedling, leaf and the stand figure.
4. **Bands, tubes and details (1.5 days; days 5-6).** P12, P13 and the detail role, each run through G10 and G12.
   Planted: a fifth detail fails; a detail larger than a fifth of the span fails. Bytes and compile time stay within
   WS-Bb step 8's ceilings. **Tag `p3-Ba2` at the end of day 6** (G10, G12, P12, P13, details): Bb authors batch 1 on
   it.
5. **The 12 props (1.5 days; days 7-8).** Each prop at its frame in both poses (D5): G10 (a) against the frame's capsule,
   (c) against every other solid, and a mark of ≥12 units for G6 (d). Planted: a hand prop on the head frame fails.
   Props touch only figures, so they never move batch-1 art.
6. **Guards and time (0.5 day; day 8).**
   - D31's four guard additions, each with a planted import, and their named exemptions.
   - The G9-G13 time caps set from steps 1-3's measurements at ×2 (D31), recorded with the thresholds for the
     integrator's calibration README.
7. **Freeze (end of day 8): tag `p3-B0`** = `p3-Ba2` plus the props, the guards and fixes.
   - A fix after `p3-Ba2` that moves a batch-1 draft's art gives that draft a new round before its sheet (day 11).
   - From here, a kit-2 change is additive only (D32). A non-additive fix is the integrator's call (section 9).
   - Kit-1 bytes are unchanged: `check-kit-golden` (178/193 against the library, 193/193 against isogen.js) and every
     kit-1 entry in `shapes-golden.json`.
8. **Recess (2 days; days 9-11).** P14 `recess`, a new part kind and so additive, first used in batch 3. After that, Ba
   supports Bb's redraws and the figure batch.

**WS-Bb: raster gates, the authoring loop, sheets, approvals and blind naming (D6, D7, D33).**
1. **Raster gates (days 0-3).**
   - Pin `@resvg/resvg-wasm@2.4.0` as a devDependency. Do not use the laptop-path `sharp` import of
     check-component-library.mjs:8.
   - Write `scripts/lib/{raster,gates-raster,motifs}.ts` and `assets/shapes/motifs.json`. `rasterArt` also takes any
     px and a crop box, for the 4x, 8x and 256 px views.
   - Run `calibrate-raster-gates.ts`. The integrator records the G6 and G8 thresholds by day 6 (D6, Q25); the owner
     approves the motif list (Q5; sent day 4, due day 6). Until then, drafts are authored with the gates reporting only.
   - Planted controls, in the same run (D6): a two-blob shape, a 10% shape, a two-tone shape and a 10-unit mark each
     fail G6; a near-copy of a library icon and an above-`T` shape with no `distinguish` each fail G8; a coin stack
     meaning something else and a `figure` part in a non-person shape each flag the motif check.
2. **The authoring loop and the skill (days 2-5; D33).**
   - `scripts/shape-draft.ts <batch>/<name> --round N` compiles a draft, runs G0-G13 and the motif check, and writes the
     round's views (3.17): 6 states at 24, 32, 64 and 128 px; the 3 nearest library icons from G8; the 4x and 8x
     crops; the 256 px column; round N-1 beside it.
   - It also writes the JSON gate report, G9's wanted order, and the 2 nearest approved exemplars.
   - `.claude/skills/shape-author/SKILL.md`: the procedure of D33 in our own words. Brief, exemplars, draft, gates, the
     fixed reading order, the record, the 4-round cap, the name-it pre-screen, then stage.
   - `scripts/lib/authoring.ts`: the brief and record schemas (3.17).
   - **Skill trial (day 7, on `p3-Ba2`, so G10 and G12 are in it):** the first 5 batch-1 specs, all from dev cases
     (syringe, x_ray_film, co2_molecule, o2_molecule, glucose_ring), recording rounds, tokens and minutes against the P2
     spike's 4 critique rounds (p2-explain-foundation-plan.md:1721). From day 4, Bb may sketch batch-1 drafts on
     `p3-Ba1`; their rounds count only from `p3-Ba2`.
3. **AUTHORING.md** keeps the rules from CHANGES.md:16-23 and :229-231:
   - one body of at most 3 solids and one mark;
   - a mark of at least 12 units;
   - one motion;
   - no screen rotation;
   - 1.7 strokes on faces;
   - family colours only, with `hot` and `go` only where the real object has that colour;
   - legible at 32 px;
   - distinct from its 3 nearest neighbours;
   - no reserved motif unless its sidecar declares it;
   - sidecar and brief text written from the object and the spec list, never from a held-out case (section 0);
     root_system's sidecar is written by the integrator from the photosynthesis template's text (Appendix A #38).

   It adds the **"You see | Fix"** table (D33), seeded only from our own cases (section 14 lists the seven seed rows).
   A new row needs a dated case from a rejected round or an owner note.
4. **The engine check of the masks (days 5-6; D6).** A check-shapes-browser step:
   - every shape and state: the painted box against Node's fit, within ± half the stroke;
   - the 24, 32 and 64 px resvg masks against each engine's (IoU ≥ 0.97);
   - planted: a mis-sized shape must fail.

   It runs in Chromium every time. WebKit and Firefox run in the matrix run of days 10-12 (8.1), before G6 gates
   batch 1's registration (day 14), if the owner says yes to Q27; otherwise when a dispatch is approved (D26).
5. **Contact sheets.**
   - `scripts/shape-sheet.ts --batch N` writes `outputs/p3-review/batch-N.html`, with:
     - 6 states at 24, 32 and 64 px;
     - the 128 px view and the motion;
     - the 3 nearest library icons and the nearest registry shapes, **computed by G8** (the hand-written NEIGHBOURS
       table at shape-sheet.ts:19-27 is kept only for the P2 six);
     - each shape's gate readouts;
     - each allowlisted float, with its reason;
     - the name-it result;
     - a "stuck" mark where the round cap was reached.
   - Every shape gets approve, redraw (with a note) or reject.
6. **Approvals and the registry** (3.10, D32).
   - A verdict is applied by an "Approve shape batch N" commit. It updates `approvals.json` (spec and art sha256, and
     floats), `registry-data.json`, `shape-index.json` and `shapes-golden.json` (append only).
   - The integrator mirrors the names into `spec-list.json`.
   - The commit changes no resolver output, since only WS-A's `indexed-shapes.json` enables a shape (3.10).
7. **Batches.**
   - The **Person v2 preview** (P, day 4 → day 6): person_medic and person_chef drawn on `p3-Ba1`. It is a go/no-go on
     direction (pose, proportion, frames, prop scale), not an approval, and its two figures are approved once, in
     batch 2, on frozen art. **No-go:** Ba revises the pose tables or frames (at most 3 days), P is re-sent once
     (15 min), and batch 2 moves by the same number of days; the worker and official role rows stay on `customer`
     until batch 2 is approved.
   - Then **7 batches of 10**, from day 11, in the Appendix A order and on the dates of section 8.1.
   - Then one **redraw round** (R).
   - A spec goes in a batch only once it has a review record and a 64 px name-it hit, or is marked stuck (D33). At most
     2 stuck specs per batch; a third holds the batch until one is cleared (section 9).
   - The tripwire holds (section 0, one wording): with 2 counted reviews outstanding, no counted review goes out. A
     redraw rides in the next batch, or in R, as a new review cycle (D33).
   - Batch 1 is timed (owner minutes per shape), and the "about 1 h" estimate for batches 2-7 is re-set once from it.
8. **check-shapes changes:**
   - **Compile cost.** The per-spec ceilings stay today's: 25 ms for a spec's first compile in a fresh process, and
     5 ms warm (check-shapes.ts:48-50), re-set only by WS-Ba step 2's measurement. The registry-wide 45 ms and 30 ms
     ceilings become reported, because no request compiles (D24) and the registry grows. Measured on a3cff9d by
     review: the P2 six take 7.5-21.1 ms as a first compile, 2.8-8.7 ms after another shape, and 0.47-1.85 ms warm.
   - **The cold probe leaves check:engine.** Today it spawns 3 × ids fresh `node --import tsx` children
     (check-shapes.ts:287-293), each about 0.38 s: 18 children are about 7 s of check-shapes' 9.2 s, and at about 85 ids
     it would be 255 children, over 160 s. So:
     - `npm run check:shapes:cost` (`scripts/check-shapes.ts --cost`) runs the full probe (every id, 3 rounds) outside
       check:engine. build-shapes runs it
       with `--ids` for each new or changed id at its "Approve shape batch N" commit, and the integrator runs it in full
       at the exit. It appends each id's medians to `docs/evaluations/raster-gates-2026-11/compile-cost.json`;
     - check-shapes in check:engine probes a fixed sample: the P2 six plus, for each kit-2 drawer (P10-P14), the
       approved spec with the slowest recorded cost, so at most 11 ids and 33 children (about 13 s). It fails an active
       P3 id with no cost entry, or an entry over a ceiling;
     - warm cost stays in-process for every id;
   - D31's separate G9-G13 time ceilings (the warm median and the registry total in check:engine; the cold first run
     in `check:shapes:cost`);
   - the size gates (:119-120: mean ≤2,500 B, max ≤4,000 B clean per state) extend to every P3 shape, joined by a new
     max of 4,800 B animated per state (section 7 derives the per-id file cap from both);
   - G6, G8, G9, G10, G12, G13 and the motif check for P3 ids, with the P2 six reported;
   - `approvals.json` must cover every registered P3 id, with matching spec and art sha256;
   - every P3 id has a complete review record (3.17), and the planted record-less spec fails;
   - the sidecar, brief and floats schemas;
   - the blind-naming record (step 9), once it exists.
9. **Blind naming** (D7).
   - **Tools.** `scripts/blind-sheet.ts` writes one static HTML form per reviewer: a seeded order, all items at 32 px
     then all at 64 px, three text boxes per item, and a JSON download. `scripts/score-blind.ts` scores the returned
     files against the frozen lists and writes an anonymised adjudication sheet for the owner.
   - **Synonym lists.** Bb drafts each item's list in `docs/evaluations/blind-naming-2026-11/items.json` under D7's
     rules. check-shapes rejects a synonym that is in two lists or on the shared-class list. The owner approves each
     round's lists (15 min) before its freeze. The name-it pre-screen scores against the draft lists. It never writes
     to them.
   - **Pilot (days 9-12).** The P2 six, 2 pilot reviewers, the full protocol. It tests the tool, the timing, the
     synonym rule and the adjudication sheet, gives an early reading of 32 px naming, and calibrates the name-it
     pre-screen (D33, Q26). The pilot reviewers take part in no round.
   - **Round 1.** Commit "Freeze blind-naming round 1" (ids plus lists) on day 19; cohort 1 sessions on days 20-22;
     scoring and adjudication on day 23. Floor failures are redrawn into R or retired. The name-it pre-screen is
     compared with cohort 1 the same day (D33).
   - **Round 2.** Commit "Freeze blind-naming round 2" on day 27; cohort 2 sessions on days 28-30; scoring and
     adjudication on day 31. Floor failures are retired.
   - **Record.** `docs/evaluations/blind-naming-2026-11/{README.md,results.json}`. check-shapes validates it:
     - the ids match the active registry;
     - each counted item has exactly 5 reviewers from one cohort;
     - the lists were frozen before their round's first session;
     - the pooled pass holds, and so does the per-item floor.

**Files:**
- **Ba:**
  - `lib/shapes/{types,spec,compile,validate,meta,depth,seat,face}.ts`;
  - `scripts/check-explain.ts:196` (the `KIT_MAJOR` assertion, one line);
  - `lib/shapes/kit/primitives.ts` (P10-P14, additive);
  - `scripts/lib/screen-gates.ts`;
  - `assets/shapes/floats.json`;
  - its part of `scripts/check-shapes.ts` (G9-G13, guards, time);
  - `scripts/check-startup.ts`'s marker list (one line, through E).
- **Bb:**
  - `lib/shapes/{registry-data,shape-index}.json`;
  - `assets/shapes/**` except `floats.json`: specs, `.meta.json` sidecars, `briefs/`, `reviews/`, `drafts/`,
    `approvals.json`, `motifs.json`, `AUTHORING.md`;
  - `.claude/skills/shape-author/**`;
  - `scripts/{build-shapes,shape-sheet,shape-draft,calibrate-raster-gates,blind-sheet,score-blind}.ts`;
  - `scripts/lib/{raster,gates-raster,motifs,authoring}.ts`;
  - the rest of `scripts/check-shapes.ts`;
  - the engine-mask step of `scripts/check-shapes-browser.mjs`;
  - `scripts/fixtures/shapes-golden.json` (append only);
  - `docs/evaluations/{raster-gates-2026-11,blind-naming-2026-11}/**`;
  - `package.json` (the devDependency and the `check:shapes:cost` script).

`lib/shapes/kit/isogen.ts` and `mono.ts` are **not** changed, because P4 builds on them. `lib/shapes/registry.ts`,
`limits.ts`, `sha256.ts` and the `registry-*` modules are WS-0a's and WS-E's.

**Done when:**
- every active P3 shape passes G0-G13 with 0 motif flags, and every planted control fails as it should;
- the owner has approved every registered id on frozen art (spec and art sha256);
- every registered P3 id has a review record;
- the blind-naming record passes;
- kit-1 bytes are unchanged.

---

### WS-C Structure: engines, fixed arcs, scaffolds, slot captions, "Show as", the fail-closed router lint (L, about 10 days). Branch `wip/p3-C-structure`. Exit criteria 3 and 4

**Steps.**
1. **Exit-3 fixtures (day 3).**
   - Copy `scratchpad/p3map-structure-tools/probe/fixtures.mts`'s five sketches into
     `scripts/fixtures/layouts/{water-cycle,restaurant,hospital,bill-to-law,fundraising}.ir`.
   - Add an explicit `icon=` to every concept, so no resolver runs on founder labels, and add the `kind` and `loop`
     statements.
   - `expected.json` (Appendix D) is drafted by the integrator on days 0-2 and sent to the owner on day 3 (due day 5).
2. **Engines (days 3-8):** `layouts/{process,cycle,journey,timeline}.ts` with their caps and the spacing check, the
   `ENGINES` table in `index.ts`, and `lint.ts` (3.4).
3. **Loop inference (days 3-4):** `layouts/loop.ts` (`inferLoop` with its three bounds and tie-break), and `planView`
   in `lib/ir/plan.ts`: inference, validation through `viewProblem`, and the fallbacks of 3.2.
4. **Router:** `fixed` occupancy (3.5).
5. **Arcs:**
   - `A` support in path.ts (with `MAX_ARC_SAMPLES`), render.ts (labels and bounds), diagram-lint and `ROUTE_PATH` in
     presentation.ts;
   - `routesFor`'s D21 rule: `A` only on a cycle view's ring edges, one per route, `rx ≤ 1500`, `ry ≤ 900`; the
     800-character cap stays.
5b. **The router lint fails closed (D34; days 5-6).**
   - diagram-lint flattens arcs through `scripts/lib/flatten.ts` (≤0.25 units of error, budget throw).
   - New counts, as D34 defines them: clearance touches, ends off their port, routes through a foreign node's
     rectangle, and segments measured. Today's `touch()` (diagram-lint.ts:22-29) stays exactly as it is, beside them.
   - `routing.ts` exports `nodeRect`, the obstacle rectangle `routeOnGrid` already builds, with the same constants, so
     every route is unchanged (the 20 projects' golden proves it).
   - Planted controls in the same run, each must fail or throw: an arc route grazing a corner; a route with an unknown
     command; a route through a foreign node's rectangle; an arc ending 5 units off its dock.
   - Each of the five fixtures and each template must report a non-zero segment count.
   - The 20 projects keep today's counts as their frozen baseline, and the new counts are reported for them.
   - With C's SMIL line for D35: keySplines on carries= edges only (render.ts:332), so the 20 projects and P2's v2
     fixtures keep their bytes.
6. **Scaffold** (`scaffold.ts`, with its own projection math and no kit import) and its layer in render.ts. **Slot
   captions** in the node group, plus the software-captions amendment and follow-up 3 (3.6).
7. **Tours:** kind-aware tours in `lib/ir/tours.ts`, used only when a view is present.
8. **Studio:** `components/studio/view-control.tsx` ("Show as"), behind the plan gate WS-0a mounted.
9. **check-layouts.ts** (joins check:engine):
   - **Per fixture:** compile with 0 warnings; `a.view.kind` equals expected; then render. The output must hold:
     - `data-scaffold` for cycle and timeline;
     - 0 router fallbacks (`routeStats.fallbacks`);
     - 0 corner touches, 0 clearance touches, 0 ends off their port and 0 routes through a foreign node, from D34's
       fail-closed `lint()` over `geometry()`, with a non-zero segment count;
     - 0 relaxed routes, reported;
     - clockwise ring order (3.4: start within 1°, strictly increasing screen angle, plan angle within 0.5°);
     - monotonic chronology;
     - exact lane membership;
     - no node overlap, and no off-ring node on a scaffold band;
     - no engine `fallback`;
     - the ring order and chronology of `expected.json`.
   - **The 10 templates** get the same checks once WS-F lands (the five fixtures plus five more).
   - **Per-kind goldens:** sha256 of the points, paths, scaffold and slots of each fixture, keyed by `kind@engine`, in
     `scripts/fixtures/layouts/golden.json`. They are recorded when WS-C merges; after that, an engine-1 change fails
     them, and a new behaviour must be a new engine number (D29).
   - **The 20 projects:** `layout(a)` equals `systemLayout(a)`, and diagram-lint totals equal base.
   - **Adversarial fixtures:** a journey view on a cyclic graph, a cycle view without a loop, a loop with a repeated
     member or a missing edge, a timeline on a cycle, a 61-node kinded view: `viewProblem` names each, `parseProject`
     refuses each, and the dispatcher returns the system layout with `fallback:'precondition'`. A dense 20-node,
     40-edge graph under "Show as: Cycle": `inferLoop` stops on its step bound within 50 ms.
   - **Timing:** each engine takes ≤5 ms for a 15-node diagram; `inferLoop` ≤30 ms at 20 concepts on the fixtures.
   - **Round trip** for each kinded fixture: `project()`, then `parseProject`, then `publicProject`, then `edgeRoutes`,
     then `routesFor`. A cycle route is accepted; the same route on a non-ring edge, two arcs in one route, or
     `rx=20000` is refused.
10. **Browser:** add a kinded group (the water cycle with a P2 `cs_` shape and arcs) to `check-shapes-browser.mjs`,
    through the studio canvas, /s, /e, SVG, PNG and MP4 frame hashes. WS-E reviews the share half.

**Files:**
- `lib/architecture/layouts/{process,cycle,journey,timeline,loop,lint}.ts`, `layouts/index.ts` (after WS-0a),
  `lib/architecture/scaffold.ts`;
- `lib/architecture/path.ts` and `render.ts` (after WS-0a), `lib/architecture/routing.ts`;
- `lib/ir/{tours,plan}.ts`, `lib/studio/presentation.ts` (`ROUTE_PATH` and `routesFor` only);
- `scripts/benchmark/diagram-lint.ts`, `scripts/lib/software-captions.ts`, `scripts/check-layouts.ts`,
  `scripts/fixtures/layouts/**`;
- `components/studio/view-control.tsx`;
- `scripts/check-shapes-browser.mjs` (the kinded group).

**Done when:** exit 3 holds on the five fixtures, exit 4 holds (sections 5 and 6), the adversarial fixtures pass, and
the "Show as" browser rows pass.

---

### WS-D Narration and export: schedule, captions, carries, 9:16 safe area, player parity, the player behaviour batch (L, about 13 days, before the day-20 tag). Branch `wip/p3-D-narration`. Exit criteria 5 and 6 (export side), and the player half of 4

**Steps.**
1. **Parity first (days 3-4), before any player edit.** Write `scripts/check-player-parity.mjs`:
   - It loads the base player from `player-parity-<pin>.txt` (D30) and the head player from the esbuild bundle of
     `lib/studio/story-player.ts`, the precedent being check-shapes-browser.mjs:101.
   - It mounts both on identical hosts, with the same `playerConfig(p)`, for the 24 golden inputs, in compose, story and
     flow modes. `Math.random` is replaced by the same seeded generator before each mount, so the lens ids
     (story-player.ts:78) match.
   - It steps `renderAt(t)` through each step's start, reveal+0.1, start+0.8, start+1.2, read−0.1, read+0.2, read+0.6
     and end, and through the total.
   - It compares the serialised SVG, the caption text and the `onCue` logs, and the host's DOM outside the svg with
     exactly D35's closed list stripped (the live-region text, `aria-hidden` on `#status`, the host's `tabindex`,
     focus outline and key listener). Any other difference fails.
   - **Planted:** a head player with one timing constant perturbed (reveal .55 → .56) must fail.
   - A second pass takes the minified head player from a built Worker page and compares it with the base the same way.
     check-startup (i) holds that player only in memory today (check-startup.ts:234-237), so WS-E adds
     `--player-out <file>`, which writes the built `mountStory` text it finds in the RSC output. That pass also executes the minified inlined player, which is what Anatomy lesson 7
     asks for: shares actually run that text, and a free variable renamed only by the Worker's minifier would throw there
     (share-page.ts:19-21).
   - **Per-step timing (lesson 7).** `storySchedule` (3.7) is the pure, DOM-free timing module the lessons call
     `storyTimings`. mountStory keeps its own closed copy (story-player.ts:63-66), because it is inlined by `toString`.
     For every input and every template, parity bisects `renderAt(t).step` to find each step's start in the head player
     and asserts it equals `storySchedule`'s start within 1 ms. The exporter's runtime guard (3.7) compares totals; this
     check covers every step.
   - It runs on Chromium here, and on WebKit and Firefox in the browser matrix (`npm run check:player:browser`).
2. **The schedule:** `story-schedule.ts` in full (3.7), and `playerConfig` with `steps` and `safe` (each omitted when
   absent).
3. **mountStory** (day 5 or later, and only once the owner has said yes to D10, due day 3): the minimal edits of 3.7.
   Parity stays green. If D10 is refused: the same edits in `mountNarratedStory`, with `presentation.ts` and
   `video-export.ts` choosing it only when `config.steps` or `config.safe` is set.
3b. **The player behaviour batch (D35; days 10-18, after step 3, before `p3-shared`).** These are commits inside
   `mountStory`, each with parity green:
   - (1) step announcements;
   - (2) the clock silenced;
   - (3) the newest observer entry;
   - (4) the idle frame-loop stop;
   - (5) keys on the page's `main#stage` host, never in the studio (D35);
   - (6) hold on inspect for narrated stories;
   - (7) eased packets and whole carried words on carries= edges, with C's keySplines line in render.ts.

   The narrated 9:16 footer readout goes into video-layout.ts. The ease helpers are copied in as closed-form polynomials
   (no `Math.exp`, no import from `marketing/explainers`). Every addition is counted in the section 7 player-batch item,
   per copy (the inlined player sits in 2 server chunks). If the batch would pass ≤1 KiB per copy, hold on inspect
   and then the carries= easing move to RB-1 rather than the cap rising. The batch moves no static byte outside the
   player (D10). The items of render batch RB-1 are not built.
4. **Captions:** `captions.ts`, a port of the semantics of `marketing/explainers/tools/subs.mjs` (`stamp` :12, `cuesOf`
   :14, `writeSubs` :22, `parseSubs` :30). The app never imports the marketing kit. `toVtt` escapes `&`, `<` and
   `-->`.
5. **carries:** tokens and `packetLegend` in shapes.ts (3.9). The call sites are already wired.
6. **Video:**
   - `safeArea` and `videoLayout(preset,{safe})` in video-layout.ts, used only by narrated exports (D11);
   - in video-export.ts: the `storySource` seam (3.7), `safe` passed to the player for narrated 9:16, the `captions`
     option, `captionProbe`, the runtime timeline guard, the pop-ups requirement and the WebM refusal;
   - check-video.ts: every existing assertion stays exactly as it is, since plain exports do not change; new assertions
     cover the narrated 9:16 layout.
7. **Studio:** `narration-panel.tsx` (behind the plan gate), and "Captions file" in `video-dialog.tsx`.
8. **Project pruning:** in project.ts, `cleanGraph`, `removeItem` and `insertComponent` prune `stepDwell` and `say`
   and run the loop repair (3.3, D20). check-studio covers the deletion, insertion and split cases, including a deleted
   ring member that leaves a valid 3-ring and one that leaves none.
9. **check-captions.ts** (joins check:engine):
   - For the 24 golden inputs, the P2 v2 fixtures, the stepDwell fixture and the 10 templates, `captionCues` against
     `frameAt` (video-layout.ts:28-34): every cue start lands in the first frame index at or after it, and every cue end
     in the last frame index before it, within 1 frame at 30 fps, at speeds 1 and 1.5, and at the speed control's
     minimum (which must be ≥0.6, 3.7).
   - The SRT and VTT round trip through `parseSubs`, special characters included.
   - Text is the source string.
   - `stepPlan` is null for every project without narration.
   - **Planted:** a cue moved 2 frames late must fail.
10. **check-captions-browser.mjs** (`npm run check:captions:browser`). For each template (until WS-F lands, the vaccine
    and water-cycle fixtures), it exports 9:16 1080×1920 at 30 fps with `captions:true` and `captionProbe`. It then
    checks:
    - (a) each step's first and last **visible** frame (D12: a typed character of the step's own text, the eyebrow
      excluded) from the probe against its SRT cue, within 1 frame (exit 5);
    - (b) ffmpeg `showinfo` on the decoded MP4: frame count, and `pts = n/fps` within 1 ms;
    - (c) the caption onset on decoded pixels, for every step of 3 templates: the largest change inside the typed
      lines' rects only (from the probe, so the outline and plate animation from +0.34 s to +0.9 s is outside the
      area), searched from the plate's full frame onward, within 1 frame of (a)'s frame. The method is ported from
      `captionOnsetFrame` (marketing/explainers/tools/qa.mjs:439-449);
    - (d) duration ≤60.0 s;
    - (e) every text rect in every sampled frame (each 5th frame plus every caption onset) inside the safe box, and every
      caption's font at ≥26 px at 1080×1920 (the kit's `minText`); planted: a caption placed outside the safe box
      must fail;
    - (f) the SRT and VTT files are written.

    - (g) D36's flash check on the in-page luminance grid of every template's pre-encode frames, through
      `scripts/lib/flash.ts` (WS-E, 3.18): at most 3 flashes in any 1 s;
    - (h) the narrated 9:16 footer readout sits above the progress bar and inside the safe box.

    It reports the codec. Where ffmpeg is missing, the ffmpeg half is not-applicable here and required in the browser
    matrix. On an engine without `VideoEncoder`, the export steps are not applicable by D26's rule (the MediaRecorder
    fallback refuses captions); the matrix's aggregate requires Chromium to have run them.
11. **P2 follow-up 1:** add `expectedShare(...).published.page/embed` and `drawn().readme` to the water group of
    check-explain-render.ts.
12. **check-player-a11y.mjs** (`npm run check:player:a11y`, Playwright; D35). On a built Worker page and on the studio
    stage, it checks:
    - 0 `requestAnimationFrame` callbacks after 2 s paused, and after 2 s offscreen;
    - no DOM mutation without input under `reducedMotion:'reduce'`;
    - ←/→ sets the live region to the step's words (its `say` when narrated), and one announcement per step, never both
      texts;
    - Previous/Next, `go` and `seek` each announce;
    - the live region is empty at load and filled on focus;
    - the `#status` clock is `aria-hidden`;
    - the `main` landmark is still present, and the host holds `tabindex=0` and the focus outline on the page and the
      embed, but not in the studio, where Space still selects a focused node and Escape deselects;
    - a key event on a focusable child of the host, or one already `defaultPrevented`, does nothing;
    - each hold-on-inspect rule (no resume after Pause, under reduced motion, or with focus in the stage).

    The 9:16 footer readout exists only in video, so check-captions-browser (h) covers it, not this check.

    **Planted control:** a page whose loop requests frames forever must fail. It runs in Chromium from wave 3, and on
    WebKit and Firefox in the matrix at the exit, budgeted at ≤10 minutes of its engine's job (D26).

**Files:**
- `lib/studio/{story-player,story-schedule,captions,video-export,video-layout}.ts`, `lib/studio/project.ts` (pruning,
  after WS-0b), `lib/studio/story-player-narrated.ts` (only if D10 is refused);
- `lib/architecture/shapes.ts`;
- `components/studio/{narration-panel,video-dialog}.tsx`;
- `scripts/{check-captions.ts,check-captions-browser.mjs,check-player-parity.mjs,check-player-a11y.mjs,check-video.ts,check-studio.ts}`;
- `scripts/check-explain-render.ts`, except the kit-art block (:514-525), which is WS-E's.

**Done when:**
- exit 5 holds;
- the export half of exit 6 holds on the templates;
- player parity is green on Chromium, on the built Worker player, and on all 3 engines in the matrix, the per-step
  timing pass included;
- check-player-a11y is green, its planted loop caught, and parity's planted perturbation fails as it should;
- the flash check passes on the 10 templates;
- the `player` digest is unchanged for all 24 inputs.

---

### WS-E Platform: kit art and specs per id, the client chain, budgets and the byte ledger, switch rows, CI, the flash check (L, about 11 days). Branch `wip/p3-E-platform`

E branches from a3cff9d on day 0. Before the day-3 merge it touches only `scripts/build-kit-art.ts`,
`lib/shapes/sha256.ts`, `lib/shapes/registry-{default,none}.ts`, `lib/art/{source,worker,kit-default,kit-none}.ts`,
`build/art-env-plugin.ts` and `scripts/check-startup.ts`.

**Steps.**
1. **First commit, before any code change: "Record the P3 startup baseline at a3cff9d".** Run `npm run build` and
   check-startup on the unmodified branch, and write `scripts/fixtures/startup-baseline-p3.json`: non-art gzip per
   `dist/server` chunk and in total, the client home graph, the kit art copies, the static asset count, local startup.
   Add its sha256 to `p3-pins.json` at the day-3 merge. P2's `startup-baseline.json` (8a68dbc) is left alone, and gate
   (e) keeps running as today: this commit records, it re-bases nothing.
   - **The day 0-2 measurements (D9), in throwaway worktrees, never on the branch:**
     - M, the Worker non-art at a3cff9d, and δ = M minus 8a68dbc's (P2's +50.1 KiB at 8ecaa31 plus the unmeasured
       lesson code);
     - each P3 host module's `dist/server` copies at a3cff9d, by marker string (render.ts, project.ts, the IR grammar,
       the resolver, the registry, `mountStory`; the 20 Oct build has each in 2), written into the baseline file;
     - S, what the studio importer's SSR guard (studio-tab.tsx:135, WS-0a) removes from `dist/server`;
     - the D10 fallback's cost: a copied `mountStory` inlined beside the original, in both chunks, gzip -9;
     - the D35 batch's bytes per copy, from a throwaway prototype of its 7 behaviours;
     - δc, the client home graph's change since 8ecaa31.

     The integrator writes Q7 and Q13 from these numbers on day 2.
1b. **"Re-base gate (e) at a3cff9d (Q13)"**, after the owner answers (due day 3) and before wave 1: gate (e) compares
   against `startup-baseline-p3.json` minus S with the itemised caps of section 7, and P2's 8a68dbc+60 KiB Worker line
   is retired in this commit, not before. If the owner says no, this commit keeps P2's line and adds the per-item caps
   inside it (Q13's no path).
2. **Build kit art and the registry outputs:** `scripts/build-kit-art.ts` writes every file of 3.13. `postbuild:shapes`
   keeps them current.
3. **Registry split** (after the day-3 merge): the runtime `registry.ts` of 3.13, `sha256.ts`, the default and none
   modules and their plugin swap. `assertShapes` checks by hash. check-share-render's v2 digest and the P2 v2 golden
   stay byte-identical (they prove the swap changes nothing for the six).
4. **The kit-art chain and the client:** `kit-art.ts` (chain, placeholder, `strictKitArt`, `hasKitArt`), `prepare.ts`,
   `kit-client.ts` (`useKitArt`, `useKitThumbs` from the thumbnail sheets).
5. **The Worker route:** `artIdsOf` returns `ArtId[]`; `withArt` and `loadArtFromAssets` route `cs_` ids to
   `/kit/<id>.json` and catch `KitArtMissing` in the retry (3.13).
6. **check-explain-render's kit-art block** (:514-525): `kit-art.json` holds exactly the 6 P2 ids, frozen, and
   `public/kit/<id>.json` holds every registry id, retired ones included, each byte-equal to the compiler and to
   shapes-golden. Today's assertion that `kit-art.json` "holds every registry id and nothing else" (:518) would fail at
   the first approved batch, so it lands in wave 1, before B's wave-2 merge.
7. **check-startup** (against `startup-baseline-p3.json`):
   - (e) the itemised budgets of section 7, each item found by a marker string that survives minification. This is
     the **byte ledger** (Anatomy lesson 27):
     - every commit that touches `render.ts`, `presentation.ts`, `story-player.ts` or `share-page.ts` states its measured
       gzip change per item in its message;
     - check-startup prints each item's bytes per copy and the number of copies across `dist/server`, and gates each
       item's cap as per copy × the copies recorded at a3cff9d; a new copy (a host module reaching another chunk)
       fails its item by name;
     - it also prints the cumulative figure against 8a68dbc beside the P3 one, so the owner sees both;
     - P2's 8a68dbc+60 KiB Worker line is retired only by step 1b, after the owner's answer (D9);
   - (j) the sha256 of `kit-art.json` equals the pinned six-shape file; no chunk holds P3 kit art; no runtime chunk
     holds the shape compiler (today's markers, check-startup.ts:86), **`createKit`** (a new marker string from
     `lib/shapes/kit/isogen.ts`), or the geometry gates (a marker from each of `depth.ts` and `seat.ts`, D31; Ba
     supplies the strings); `registry-all` and the shape index sit only in the generate route's lazy lesson
     chunk in `dist/server` (the client's domain-import chunk is in `dist/client` only); no `dist/server` chunk
     holds a marker of an SSR-guarded module (the importer and domain chunks, view-control, narration-panel,
     template-gallery, `prepare.ts`'s `kitThumbs`), or `webgl`, `navigator.gpu` or `GPUDevice` (D37);
   - (i) gains `--player-out <file>`, which writes the built `mountStory` text it finds in the RSC output, for
     check-player-parity's second pass (WS-D step 1);
   - (k) `dist/client/kit/` holds exactly the registry's ids, each `{spec, art}` byte-equal to the compiler and the
     registry, each ≤ 6 · (4,000 + 4,800) + 2,048 = **54,848 B**, computed from check-shapes' exported per-state
     constants (the P2 six are 15,892-26,356 B today); each thumbnail sheet ≤ 64 KiB gzip;
   - static assets ≤ the base + 150.
8. **Switch rows.** `scripts/switches/explain-p3.ts` rows (section 5), run before the sync through
   `scripts/check-p3-worker.ts` and marked provisional (3.15).
9. **check-share-render:** CPU rows for a kinded 30-node share with 12 P3 shapes. Publish renders in under 40 ms, with
   ≤12 kit fetches and ≤30 library fetches. The stepDwell fixture publishes as version 2.
10. **CI** (`.github/workflows/browser-matrix.yml`, landed in wave 1, so the day-10 calibration run can use it):
    - the `push` trigger on `ci/browser-matrix/**` (D26), only if the owner says yes to Q27 (due day 3); otherwise
      the file keeps `workflow_dispatch` alone;
    - one job per engine, each with a 60-minute timeout and step budgets (switches browser and shapes browser as today;
      `check:player:browser` ≤10 min; `check:captions:browser` ≤25 min, its export steps not applicable by D26's rule
      on an engine without `VideoEncoder`; `check:player:a11y` ≤10 min), and an ffmpeg install step;
    - check-shapes-browser writes `browser-<engine>.json` (today one `browser.json` for every engine, :71), and each job
      uploads its reports;
    - an aggregate job that reads all three and fails when no engine ran a frame-hash step (section 0), or when
      Chromium did not run the caption exports;
    - the laptop-path Playwright and sharp imports of `scripts/check-story-browser.mjs:1` and
      `scripts/render-symmetry-audit.mjs:1` replaced, so they can run on a runner (found in the Anatomy review).
11. **Docs:** `docs/ops/environments.md`:
    - kit art and specs per id;
    - rollback effects of P3 fields: a pre-P3 Worker refuses version-2 projects with `view`, `say`, `carries`,
      `stepDwell` or a P3 `cs_` id, and refuses share routes that hold `A`; a studio tab opened before a P3 deploy
      must reload before it keeps a staff lesson drawn by the new Worker (its older schema has no `view`);
    - the `EXPLAIN=on` runbook.
12. **After the sync, with the integrator (8.5):** the rows hook; `templates` in `/api/me`; the D22 predicate in
    `shares.ts`.
13. **The flash check (D36; days 6-8):** `scripts/lib/flash.ts` (3.18) and `scripts/check-flash.ts` (joins
    check:engine).
    - Planted: a 5 Hz full-frame strobe must fail; a 2 Hz strobe must pass; a red flash case must fail.
    - WS-D calls the module from check-captions-browser; P4 reuses it.
14. **Kinded share digests (Anatomy lesson 15; wave 3):** `scripts/fixtures/share-renders-p3.json`, recorded with the
    D10 substitution over **frozen inputs** in `scripts/fixtures/share-p3/`:
    - one project per kind (cycle, journey, timeline, process), built once from WS-C's exit-3 fixtures;
    - the stepDwell fixture;
    - a snapshot of each of the 10 templates as built at wave 3.

    The inputs are copies: they are never rebuilt from `templates/` or `public/templates/`. So batches 5-7, redraws,
    retirements, the fact review and the day-32 final build never move the digest. Swapping a template's shape id by
    name changes a template file, not a render path. The digest covers static bytes; how the narrated player behaves is
    parity's, against the `p3-shared` player (8.6 rule 6). Until the first production release that carries P3 code, a
    reviewed "Re-record P3 share digests" commit may re-record it, since no kinded share is stored in production before
    then. After that release it is frozen, and a render change to a stored kind needs a new engine number (D29).
    check-share-render gains the third digest beside the two of :139-150 and :168-184.

**Files:**
- `scripts/build-kit-art.ts`, `lib/architecture/kit-art.ts`, `lib/architecture/kit-art.json` (frozen),
  `lib/architecture/kit-art-all.json`;
- `lib/shapes/{registry,sha256,registry-default,registry-none}.ts`, `lib/shapes/{registry-ids,registry-all,registry-p2}.json`;
- `lib/art/{source,worker,kit-default,kit-none}.ts`, `build/art-env-plugin.ts`, `vite.config.ts` (if the plugin needs it);
- `lib/studio/{prepare,kit-client}.ts`;
- `scripts/{check-startup,check-share-render,check-p3-worker,check-flash}.ts`, `scripts/lib/flash.ts`,
  `scripts/fixtures/{startup-baseline-p3,share-renders-p3}.json`, `scripts/fixtures/share-p3/**`,
  `scripts/switches/explain-p3.ts`,
  `scripts/smoke-staging.mjs`, `scripts/{check-story-browser,render-symmetry-audit}.mjs` (the import lines only);
- the kit-art block of `scripts/check-explain-render.ts` (:514-525);
- `.github/workflows/browser-matrix.yml`, `docs/ops/environments.md`;
- after the sync: `app/api/me/route.ts` (one key) and `lib/studio/shares.ts` (one predicate), with the integrator.

**Done when:**
- a fresh page opens a project with a P3 shape in the studio, /s, /e and the MP4, from every path of 3.13, with no
  `KitArtMissing` and no placeholder left in any export;
- check:startup is green on the itemised budgets, and the ledger prints both the P3 and the 8a68dbc figures;
- check-flash's controls behave, and the matrix fails a run in which no engine hashed frames;
- the P3 rows pass through check-p3-worker, and then through the cumulative check:switches after the sync.

---

### WS-F Templates and gallery (M, about 7 days, mostly content, late). Branch `wip/p3-F-templates`. Exit criterion 6 (templates), and the template half of 3

**Steps.**
1. **Format (days 3-5).**
   - `templates/index.json` and `scripts/build-templates.ts`. It resolves `shape=@<name>`, compiles each template with
     `compileIr`, with every concept explicit, so no resolver runs, applies the manifest's presentation and writes
     `public/templates/<id>.archie.json` plus the gallery `index.json`.
   - `scripts/check-templates.ts` (joins check:engine) checks:
     - 0 warnings;
     - explicit art on every concept;
     - `view.kind` equals the manifest;
     - built files byte-equal to a rebuild;
     - each file ≤40 KB;
     - `presentation.popups` is on;
     - 9:16 duration ≤60.0 s at speed 1, through `storySchedule` and `timeline()`;
     - the story has ≤8 steps, and `say` is ≤11 words a step at 8 steps (≤12 at 7 or fewer);
     - every `say` fits its step's dwell at 2.5 words a second;
     - `facts.status` is `reviewed` and `facts.textSha256` matches, both only under `--exit`.
   - Start with two drafts: the water cycle (from WS-C's fixture) and the vaccine (`scripts/fixtures/lesson/vaccine.ir`).
2. **Gallery component** (`template-gallery.tsx`) on the branch from day 5. **Route and refs** after the P1 sync (wave
   3), because `app/page.tsx` is on the P1 watch list: the `/?template=` route with the id check and the replace prompt,
   `'template'` in both REFS lists, and `track('remix')` under that ref. Remix opens the template as a new tab. Espresso
   can play and export, but cannot edit.
3. **Author all 10 (days 9-18)** (Appendix C), as engines, narration and approved shapes land.
   - Concepts start on library icons and switch to `shape=@<name>` once a batch is approved.
   - The five exit-3 templates must give the same `view` and layout golden as WS-C's fixtures. check-layouts asserts it.
4. **Fact review.** `scripts/template-sheet.ts` writes `outputs/p3-review/templates.html` on day 19: each template's
   text, narration, sources and a 9:16 still. The reviewers (the owner, and a paid science reviewer for four templates,
   Q21) have until day 24; it is not a counted review for the tripwire. `facts.status` becomes `reviewed`, with
   `textSha256`.
5. **Exit 6 runs (day 32, after the final index):**
   - the final build, which only swaps shape ids for redrawn or retired items (a retired shape's concepts go back to
     their library icon), and must leave every `textSha256` unchanged;
   - `check:captions:browser` over all 10;
   - the owner's H.264 run (day 33): branded Chrome, `npm run export:templates -- --h264`
     (`scripts/export-templates.mjs`, writing `outputs/p3-exit/templates-h264/`). The result is recorded in the exit
     report.

**Files:**
- `templates/**`, `public/templates/**`;
- `lib/studio/{templates,refs}.ts`;
- `scripts/{build-templates,check-templates,template-sheet}.ts`, `scripts/export-templates.mjs`;
- `components/studio/template-gallery.tsx`;
- `app/page.tsx` (the template route, the replace prompt and `REFS` only, after the sync; no copy, since check-pricing
  scans this file);
- `package.json` (`export:templates`).

**Done when:**
- all 10 compile, render in their kind and pass check-layouts;
- all 10 export a captioned 9:16 MP4 of ≤60 s, with SRT and VTT;
- the facts are reviewed and their text pinned;
- the gallery browser rows pass.

---
## 5. Check map: which test proves which exit criterion

| Exit | Test | Where | Workstream |
|---|---|---|---|
| 1 | `check-resolver.ts`: founder77 under profile 2, all 77: generic ≤15 (gated and printed only with `--exit`), 0 wrong-exact, 0 prohibited, extras 0 prohibited, the decision-(A) floor case by case (pass/fail only before `--exit`); fresh-p3 dev 0/0 every run; the fresh held-out third scored once at 0/0 after the final index (D3, WS-A step 9); fresh dev and held-out generic shares reported against ≤35%; 66 traps + traps-p3 0 prohibited under both profiles, shape picks scored by D4; profile-1 snapshot equal | check:engine; the integrator's `--exit` run | A (B supplies shapes) |
| 2 | `check-shapes.ts`: G6, G8 and motif 0 flags over every active P3 id; G9, G10, G12 and G13 pass on every active P3 id, with their planted controls failing and within their time ceilings (D31); every P3 id approved in `approvals.json` on matching spec and art sha256 (D32), with a complete review record (D33); the blind-naming record validated (pooled ≥80% at 64 px and ≥60% at 32 px, per-item floor, 5 reviewers per item from one cohort, unique synonyms frozen before each round); the engine mask check (D6) | check:engine; check:shapes:browser; owner; 2 cohorts of 5 | Ba, Bb |
| 3 | `check-layouts.ts`: the 5 fixtures (and the 10 templates) in their expected kind; 0 router fallbacks; 0 corner touches by D34's fail-closed lint over render's own geometry (arcs flattened to bounded error; clearance, port and foreign-node counts; non-zero segments; planted controls); clockwise ring (start, strictly increasing screen angle, plan angle); monotonic chronology; exact lane membership; no overlaps; no engine fallback; per-kind golden keyed by engine; the adversarial fixtures; `check-shapes-browser` kinded group | check:engine; check:shapes:browser | C (F) |
| 4 | `check-render-golden.ts` (24 inputs × 28 variants against 8a68dbc, EXPLAIN off and on, the D10 substitution, the static guard over the new modules); `render-golden-v2.json` (P2's v2 fixtures at the pin); `check-share-render` version-1 and version-2 digests unchanged (D10 substitution, P2-six kit project); `diagram-lint --gate` totals equal base; check-layouts' dispatcher identity; `check-player-parity.mjs` on 3 engines and on the built Worker player | check:engine; check:player:browser | 0, C, D |
| 5 | `check-captions.ts` (cues against `frameAt` within 1/fps for the 24 inputs, the v2 fixtures, the stepDwell fixture and the 10 templates, at speeds 1, 1.5 and the minimum; SRT/VTT round trip); `check-captions-browser.mjs` (a) and (b) (probe frames and decoded MP4 `pts` against the SRT, within 1 frame); check-player-parity's per-step timing pass (each step start of the head player equals `storySchedule`'s within 1 ms) | check:engine; check:captions:browser; check:player:browser | D |
| 6 | `check-templates.ts` (10 templates: 0 warnings, explicit art, kind, rebuild-equal, pop-ups on, 9:16 ≤60.0 s, ≤8 steps and the word budget, `say` fits its dwell, facts reviewed and text pinned under `--exit`); `check-captions-browser.mjs` (c)-(h) over the 10 (1080×1920 MP4 ≤60 s, burned-in captions on decoded pixels, SRT and VTT, every word inside the safe box at ≥26 px, no more than 3 flashes in any 1 s, the footer readout in the safe box); the owner's H.264 run | check:engine; check:captions:browser; owner | F, D |
| (A) | Not an exit criterion; it gates the batch. `check-player-a11y.mjs` (announcements however a step is reached, empty live region at load, clock `aria-hidden`, keys on the page's stage host and never in the studio, idle loop stopped, reduced motion still, `main` kept; planted looping frame loop); check-player-parity's D35 list (stripped, then asserted item by item); `check-flash.ts` (planted 5 Hz and red cases fail, 2 Hz passes) | check:engine; check:player:a11y | D, E |

**Rows that join `check:switches`** (`scripts/switches/explain-p3.ts`, under R21; hooked in after the P1 sync; provisional
until then):

| Row | Assertion |
|---|---|
| R21-p3-off-identical | `EXPLAIN` off. `/api/me` is unchanged. A document body's response JSON at off **and at on** holds no `view`, `carries`, `say`, `stepDwell` or `shape` (it extends R21-doc-identical). `/templates/index.json` is served as a static asset with 0 `/api/generate` calls and 0 credits |
| R21-p3-kinded-publish-staff | At staff, an admin publishes the water-cycle template (routes with `A`). 200. The stored `page.html` and `embed.html` equal Node's `expectedShare`. The README and `project.json` keep `view`, `say` and `carries` |
| R21-p3-kinded-publish-refused | At staff, a non-admin's kinded version-2 publish gets today's 400 (D16) |
| R21-p3-stepdwell-publish | At staff, an admin publishes `narrated-stepdwell.v2.archie.json`: the public copy is version 2, and the README, another-origin redraw, `project.json` and a remix all parse it (B7 of review 2) |
| R21-p3-on-publish | At on, a signed-in non-admin **and** an anonymous viewer publish a kinded version-2 project (D22). The version-1 rows are unchanged |
| R21-p3-on-anonymous | At on, an anonymous viewer: `/api/me` has `templates:true` and no `explain`; a lesson body gets today's answer with 0 model calls and 0 credits; a template opens from static assets |
| R21-p3-route-grammar | Each gives 400 "Reload the studio and publish again.": a malformed `A` token; more than 60 tokens; over 800 characters; an `A` on a project without a cycle view; an `A` on a non-ring edge; two arcs in one route; `rx` above 1500 or `ry` above 900 |
| R21-p3-view-refused | Each gives today's 400 for an invalid project: a journey view on a cyclic graph; a cycle view with no loop, a repeated member or a missing ring edge; a timeline on a cycle; a 61-node kinded view. Publish CPU stays under 40 ms for each |
| R21-p3-kit-per-id | A share with 12 P3 shapes: exactly 12 `ASSETS` kit fetches, the page equals Node, 0 compiles. An unknown `cs_` id, or a spec whose hash does not match its id, gives today's 400 |
| R21-p3-read-path-off | With `EXPLAIN` back to off, a stored kinded share with P3 shapes still serves /s, /e, the README and `project.json` |
| R21-p3-lesson-feedback | A staff lesson whose mock draft has a feedback relation returns `view {kind:'process', feedback:[…]}`. At off it gets today's 400, with 0 calls |
| R21-p3-lesson-shapes | A staff lesson with role concepts (nurse, chef) draws Person v2 shapes: `node.shape`, `a.shapes` ≤12, `rep.shapeCandidates`. `publicProject` drops `rep` |
| R21-config | Amended in the exit PR: staging `EXPLAIN` is `staff`; production is `on` (check-switches.ts:520-522) |

**Rows that join `check:switches:browser`**, each on Chromium, WebKit and Firefox:
- the template gallery is hidden for non-explain viewers and shown for staff; at `on`, shown to an anonymous viewer;
- Espresso opens a template view-only, and can play and export it;
- **Espresso leak rows:** "Show as", the narration panel's `say` and dwell edits, and edits to a remixed template each
  open the upgrade dialog and change nothing;
- "Show as" appears only for explain viewers; drag is disabled in a kinded view;
- "Captions file" appears only for explain viewers, and SRT and VTT download beside the MP4;
- **kit art on every path** (no `KitArtMissing`, no error text, no `data-kit-pending` left after the load): a fresh page
  opening a P3-shape project; a staff lesson whose mock draws a nurse and a chef; an IR paste using a P3 `shape=`; a
  reload that restores a tab holding a P3 shape; the picker opened with every registry shape, then a P3 choice;
- an MP4, PNG, SVG and HTML export of a P3-shape project from a fresh page holds no placeholder;
- with no free tab, opening a template asks before replacing the canvas.

### 5.1 Phase-exit gates beyond the 6 criteria (phase-plan.md:198)

| Gate | Harness | Where | Who |
|---|---|---|---|
| Cumulative `check:switches` | check-switches.ts plus the P3 module | the integrator, on the built Worker, every wave from the post-sync day 17 on | E (rows), integrator |
| `check:switches:browser`, `check:shapes:browser`, `check:player:browser`, `check:player:a11y`, `check:captions:browser` on Chromium, WebKit and Firefox, each step run or not applicable by D26's rule; the matrix's aggregate job | `ENGINE=`; `.github/workflows/browser-matrix.yml`, one job per engine, with ffmpeg, and its `push` trigger on `ci/browser-matrix/**` if the owner says yes to Q27 (D26) | Chromium here; all 3 on a GitHub runner when the integrator pushes `ci/browser-matrix/p3-<sha>`, or dispatches with the owner's approval | D, C, F (scripts), E (workflow); the owner may waive |
| Staging smoke | `scripts/smoke-staging.mjs`, extended with a template open and a kinded share publish | the owner's machine, against staging, with an admin cookie | E writes it; the owner runs it |
| P2 exited | p2-exit-report.md items 1-5 (WebKit/Firefox, the P1 sync, staging with `EXPLAIN=staff`, `ADMIN_EMAILS`, the owner's smoke) | — | owner, integrator |
| Production at `EXPLAIN=staff` for at least one release before `on` | `config/production.json` PR on the release train | — | owner |

**Final `check:engine`.** The integrator composes it in this order:

```
check-ir → check-import → check-facts → check-budget → check-resolver → check-compact → check-claude →
benchmark/diagram-lint --gate → check-render-golden → check-explain → check-kit-golden → check-shapes →
check-explain-render → check-art → check-layouts → check-captions → check-flash → check-templates
```

Each entry runs as `node --import tsx scripts/<name>.ts`. The wall time budget is ≤90 s (54 s today). check-shapes is
9.2 s today, about 7 s of it the cold probe's 18 child processes; with the sampled probe (≤33 children, about 13 s),
G9-G13 (≤1.5 s for the registry, D31) and the rasters (resvg-wasm draws the 385 icons at 64 px in 0.41 s, measured by
review), it stays ≤25 s. The full cold probe runs in `check:shapes:cost`, outside check:engine (WS-Bb step 8).

**Checks that must stay green on every wave and are not otherwise touched:**
- check:web;
- check-studio, check-share-render, check-shares, check-share-publish, check-share-kit;
- check-story (`check-story.mjs`), check-video (existing assertions unchanged; D11);
- check-persistence;
- check-pricing (the copy guard; it changes only in the exit PR);
- check-security, check-payments, check-admin;
- check:startup.

---

## 6. What stays byte-identical with EXPLAIN=off, and how it is proven

**The 20 saved projects** are the 19 `public/examples/*.json` (cluster-pipeline, deno, dify-ai, dify-deployment,
dify-execution-flow, dify-frontend, dify-process, dify-ux-flow, lettuce, prometheus, prometheus-detailed, rust-analyzer,
tauri, tauri-detailed, v3-01 to v3-05) plus `docs/evaluations/consistency-article/consistency.archie.json`.
- None of them carries `view`, `carries`, `say`, `stepDwell`, `subject`, `shapes` or `rep`.
- **10** of them have a multi-node SCC (cluster-pipeline 5, lettuce 6, prometheus 2, prometheus-detailed 2, tauri 5,
  tauri-detailed 5, v3-01 6, v3-02 3, v3-03 3, v3-05 9; recounted by Tarjan over their edges, the map's 11 was a slip).
  That is why the system layout must be today's body, renamed in place.

**Identical, with the flag off and on:**

| What | Proof |
|---|---|
| Every render surface of the 20 and of the 4 non-software fixtures: SVG, canvas, 4 palettes, mono, badge, HTML, presentation, page and embed, README and README-share, still, card, carousel, player config, IR text, `project()`, parse and `publicProject` bytes | check-render-golden, digests frozen at 8a68dbc, no `--update`. Page and embed are compared with the pinned player text substituted (D10) |
| The P2 version-2 fixtures (cs_ shapes, `subject general`, `rep`), every surface | `render-golden-v2.json`, frozen at the pin (WS-0a) |
| Stored shares | `RENDER_VERSION` stays 1, and the renders stored in Cloudflare R2 keep their bytes. check-share-render's version-1 and version-2 digests stay as recorded, with the D10 substitution and the kit-shape project pinned to the P2 six |
| Layout and routes of the 20: points, boxes, paths, 0 corners, 0 fallbacks, the same contacts | the golden `player` and `svg*` variants; diagram-lint totals; check-layouts' dispatcher identity |
| The player's behaviour for every project without P3 fields: caption text, timings, camera, cues, and the DOM except D35's closed list (live-region text, `aria-hidden` on `#status`, the stage host's `tabindex`, focus outline and key listener) | check-player-parity, differential, on 3 engines and on the built Worker player; check-player-a11y asserts the list |
| Every video export without captions or P3 fields, every preset (9:16 included), and check-video's assertions for them | check-video; the check-shapes-browser frame hashes |
| `/api/generate` for document and image bodies, for every viewer and every flag value: no `view`, `carries`, `say` or `shape`, `COMPACT_SYSTEM` hash, profile 1 | R21-doc-identical, extended by R21-p3-off-identical; check-claude section 32 hash |
| `resolveIcon` profile 1 over every concept corpus | `profile1-snapshot.json` (shapes are never in the profile-1 index, D27) |
| IR version 1: parse errors, `serializeIr` and compile; a `feedback` relation without a kind | check-ir; golden `water-cycle-legacy.ir` |
| Kit 1: the 6 P2 ids, their bytes, their specs, `kit-art.json`, `registry-p2.json`, kit golden 178/193 and 193/193 | shapes-golden (existing entries); check-kit-golden; check-startup (j) sha pin |
| Studio UI at off: no gallery, no "Show as", no narration panel, no captions option, no shape chips | browser rows |

**Allowed to differ with the flag off:**
- The JS bundles change, because new code is added (budgets in section 7).
- **New** shares, lazy redraws and downloads of old projects inline the new `mountStory` text. What they draw is
  identical: SVG, caption text and cues at every t (parity). Stored shares are untouched. This is the wave-1 pattern of
  P2 (the minified player in page and embed). The one deliberate difference is D35's accessibility batch (announcements,
  the silenced clock, keys and a tab stop on the page's stage host, the idle loop stop), which check-player-a11y proves.
  It reaches every new share and embed, including third-party pages that embed /e (Q7). With the D10 fallback, none of
  this changes for an un-narrated project.
- Static assets gain `kit/*` and `templates/*`.
- Projects and shares that carry P3 fields open and render for everyone: the read path is always on. Publishing them
  follows D16 until `on` (D22).

**With the flag on, the 20 are still identical,** because they carry no P3 field, the dispatcher's default branch is
today's code, check-render-golden runs with `EXPLAIN=on`, and the static guard forbids any flag read in a render module.

---

## 7. Bundle and startup budgets

**The gate as it stands, and what changes (D9, Q13).**
- Today's gate (e) (check-startup.ts:369): Worker non-art gzip ≤ the 8a68dbc baseline (`startup-baseline.json`) +
  60 KiB.
  - Non-art means every `dist/server` chunk minus library art. Kit art counts as code (:36-38).
  - P2 measured +50.1 KiB (848.2 KiB) at 8ecaa31, leaving 9.9 KiB (p2-exit-report.md:372, :375-377).
  - a3cff9d adds unmeasured lesson code on top (δ), so the remaining headroom is ≤9.9 KiB.
- **Gate (e) sums every copy.** A module lands once in each `dist/server` chunk that holds it, and most hosts P3 touches
  are in two (D9, from the worktree's 20 Oct build): render.ts in `shares` and `ssr/render`, project.ts in `shares` and
  `ssr/project`, the IR grammar in `claude` and `ssr/import`, the resolver in `claude` and `ssr/domain`, the registry in
  `software` and `ssr/registry`, `mountStory` in `shares` and `ssr/diagram-studio`. The studio UI is in
  `ssr/diagram-studio`.
- **The SSR guard** on the studio importer (studio-tab.tsx:135; section 0) keeps `ssr/_next/static/domain-*.js`
  (23.1 KiB gzip) and the importer's `ssr/_next/static/import-*.js` (49.6 KiB gzip, art not separated) out of
  `dist/server`. The domain chunk is most of P2's growth from +22.0 to +50.1 KiB. S, what the guard removes at a3cff9d,
  is measured on day 0-2 (WS-E step 1).
- The Anatomy review's worry (bundled kit art growing to 50-60 KB a copy) is already removed by D8: kit art is per id,
  and `kit-art.json` is frozen at the six.
- So WS-E records a clean a3cff9d build first (D9), and re-bases (e) at M − S only after the owner answers Q13 (WS-E
  step 1b), retiring P2's line in that commit.
  - It is re-recorded only at a "Re-base P3 pins" commit (D30), so P1's and P2's own bytes after the sync never count
    against P3.
  - check-startup prints both figures: P3's change over the re-based base, and the cumulative change over 8a68dbc.
- **The owner approves (Q13)** +(50.1 + δ − S + 42) KiB over 8a68dbc in all, against P2's +60. If that is at most 60,
  nothing is raised.
- The platform is not the binding limit: startup is 25.5 ms against 400 ms, and the Worker is about 1.3 MiB gzip with
  its art. The cap keeps P3 honest about what each feature costs per isolate.
- P4 keeps its own "+≤10 KB" (P4 exit 10), measured from the `p3-shared` tag it branches from.

**What the earlier drafts did not count** (the reviews measured it on a3cff9d and on the 20 Oct build):
- `lib/shapes/registry-data.json`, with full specs, is in 2 Worker chunks (the RSC `software-*.js` and the SSR
  `registry-*.js`) and 1 client chunk: 7,327 B raw, 1,272 B gzip for 6 specs, about 170 B gzip each. At about 79 specs
  each copy would grow 7-11 KiB.
- The kit's `ring()` and `thickPath` exist only inside `createKit()` (lib/shapes/kit/isogen.ts), a 37 KB closure, about
  13 KiB gzip, that cannot be tree-shaken.
- Every host module P3 grows has 2 server copies, and `registry-ids.json` for about 88 ids is about 2.5 KiB gzip per
  copy (128-bit hashes do not compress).

**How P3 avoids them:** the share and SSR chunks hold only `registry-ids.json` and a pure sha256 (D8); the full specs and
the shape index are imported lazily by the lesson branch alone on the Worker; `scaffold.ts` does its own projection math;
gate (j) fails any runtime chunk that holds `createKit`; client-only P3 code sits behind the SSR guard.

**Worker non-art code, gzip, per copy × the `dist/server` copies of its host** (copies from the 20 Oct build; WS-E
re-counts them at a3cff9d on day 0 and writes them into `startup-baseline-p3.json`, and a new copy fails its item):

| Item | Host → `dist/server` chunks | Copies | Per copy | Cap |
|---|---|---|---|---|
| Layout engines, geometry, path (arcs), scaffold, router occupancy | render.ts → `shares`, `ssr/render` | 2 | ≤ 4.5 KiB | ≤ 9 KiB |
| `viewProblem` and the version-2 schema checks | project.ts → `shares`, `ssr/project` | 2 | ≤ 1 KiB | ≤ 2 KiB |
| IR grammar, `planView`, `inferLoop`, profile-2 rules and aliases | ir/text, ir/compile, resolve-icon → `claude` (`ssr/import`, `ssr/domain` leave under the SSR guard) | 1 | ≤ 2.5 KiB | ≤ 2.5 KiB |
| `registry-ids.json` | registry.ts → `software`, `ssr/registry` | 2 | ≤ 2.5 KiB | ≤ 5 KiB |
| Kit runtime code: `sha256.ts`, the kit-art and spec chains, the `artIdsOf`/`withArt` route | registry.ts, kit-art.ts, lib/art → `software`/`shares`, `ssr/registry`/`ssr/render` | 2 | ≤ 1.5 KiB | ≤ 3 KiB |
| Full specs (`registry-all`) | the lesson branch's lazy chunk (RSC) | 1 | ≤ 10 KiB | ≤ 10 KiB |
| Shape index (resolver fields only: no synonyms, no `mark`, no `motif`) | the same lazy chunk | 1 | ≤ 5 KiB | ≤ 5 KiB |
| Narration: `story-schedule`, `playerConfig` steps, the `mountStory` edits | story-player.ts → `shares`, `ssr/diagram-studio` | 2 | ≤ 1 KiB | ≤ 2 KiB |
| Player behaviour batch (D35) | the inlined player → `shares`, `ssr/diagram-studio` | 2 | ≤ 1 KiB | ≤ 2 KiB |
| Studio code that must stay static: `useKitArt` (kit-client.ts), the shape chips (icon-report.tsx), WS-0a's lazy mounts and guards | diagram-studio, studio-tab, icon-report → `ssr/diagram-studio` | 1 | ≤ 1.5 KiB | ≤ 1.5 KiB |
| Studio panels (view-control, narration-panel, template-gallery), `prepare.ts` and the thumbnails, the placeholder | client-only, behind the SSR guard | 0 | — | 0 (gate (j) markers) |
| **Total, T** | | | | **≤ +42 KiB** over M − S (owner approval, Q13) |

- **With the D10 fallback:** add `mountNarratedStory`, a near-copy of `mountStory` (8.6 KiB gzip minified per copy,
  measured), in 2 chunks: up to +17 KiB unless gzip shares it inside each chunk. WS-E measures it on day 2 and Q7
  states the figure.
- **The `ASSETS` option, ≤ +27 KiB,** fetches the specs and the index from `ASSETS` in the lesson path instead of
  bundling them. That needs `env.ASSETS` passed into `generateCompact` (a change to `app/api/generate/route.ts`, a P1
  file, so only after the day-17 sync) and an async step before `compileIr`. Lessons draw no P3 shape before the first
  index commit (day 17) either way. If 50.1 + δ − S + 27 ≤ 60, this option needs no raise at all, and the integrator
  recommends it in Q13.
- **Further cuts, in order, if the owner says no** and the sum is still over 60: hold on inspect and the carries= easing
  move to RB-1 (≤ 2 KiB); the studio's `mountStory` import moves behind the SSR guard (it runs only in an effect,
  diagram-studio.tsx:134), which removes the `ssr/diagram-studio` copy of the player (8.6 KiB gzip measured); then the
  integrator stops at the wave-1 merge and asks again with the measured numbers.

Not in the Worker at all, so not in this table: the shape compiler, the gates G0-G13, `flatten.ts`, `flash.ts`, the
authoring records and any GPU code (gate (j) markers; D24, D31, D37). The 9:16 footer readout is client-only (video
export).

**Other budgets:**

| Measure | P3 base (a3cff9d) | P3 budget | How it is measured |
|---|---|---|---|
| Startup CPU, local | 25.5 ms (p2-exit-report) | <400 ms (hard); alert above base + 25 ms | `wrangler check startup` in check-startup |
| Startup reported by Cloudflare | P2's staging value | <400 ms | deploy.mjs parses "Worker Startup Time" |
| Client home non-art code (gzip) | the baseline file (+6.8 KiB over 8a68dbc at 8ecaa31, plus δc) | ≤ +30 KiB: `registry-ids.json`, sha256, the kit-art chain and placeholder, `useKitArt`, the gallery card. Engines, narration, the picker's thumbnails and `registry-all` are in lazy studio chunks, reported. Cumulatively +(6.8 + δc + 30) against P2's +40, so a raise is needed only if δc > 3.2 (Q13) | check-startup (e) |
| Library art | as at P2's exit | no growth (marker scan, unchanged rule) | check-startup (c), (d) |
| Bundled kit art | `kit-art.json`, 6 ids, 130,771 B raw, ~5.1 KiB gzip, one copy in each of 3 chunks | byte-identical (sha256 pinned); no P3 shape in any chunk; no shape compiler and no `createKit` in any runtime chunk | check-startup (j) |
| Per-id kit files | none | `dist/client/kit/<id>.json` for exactly the registry ids, each `{spec, art}` byte-equal to the build, each ≤ 54,848 B (6 states × (4,000 clean + 4,800 animated) + 2,048; the P2 six are 15,892-26,356 B) | check-startup (k) |
| Thumbnail sheets | none | 4 files, each ≤ 64 KiB gzip, fetched only when the picker or a chip needs them | check-startup (k) |
| Static assets | the baseline count (`public/` holds 7,443 files at a3cff9d) | ≤ base + 150 (about 80 kit files, 4 sheets, 11 template files), so 7,593 stays under P2's own 8,000 (the platform limit is 20,000 on Free). Only P1 or P2 files could pass 8,000; the integrator reports it at the re-base, as P2's budget | check-startup; deploy.mjs:91 |
| Share publish, kinded, 30 nodes, 12 P3 shapes | n/a | render <40 ms; ≤12 kit and ≤30 library `ASSETS` fetches | check-share-render; R21-p3-kit-per-id |
| Layout engines | n/a | ≤5 ms for a 15-node kinded diagram; `inferLoop` ≤30 ms at 20 concepts on the fixtures, and stopped by its step bound within 50 ms on a dense graph | check-layouts timing |
| Template files | n/a | each ≤40 KB; the gallery index ≤4 KB; never in a JS chunk | check-templates |
| Shape compile (build and test time only) | per spec 25 ms first compile of a fresh process, 5 ms warm; registry 45 ms cold, 30 ms warm (check-shapes.ts:48-50). Measured: the P2 six 7.5-21.1 ms first, 0.47-1.85 ms warm | per spec unchanged (25 ms and 5 ms), re-set only from WS-Ba step 2's kit-2 lathe and figure at ×2; the registry totals reported | check-shapes (sampled cold probe, warm for every id); `check:shapes:cost` (full cold probe, per new or changed id and at the exit) |
| Geometry gates G9-G13 (build and test time only) | none | set at ×2 of WS-Ba's measurements (days 2-5) on day 8, within a warm median of 3 ≤10 ms, a cold first run ≤40 ms and the registry ≤1.5 s (D31); reported until then | check-shapes (warm, registry); `check:shapes:cost` (cold) |
| check-shapes wall time | 9.2 s (18 cold-probe children, about 7 s of it) | ≤ 25 s in check:engine (≤ 33 sampled children, about 13 s; G9-G13 ≤ 1.5 s; rasters about 2 s) | the integrator, each wave |
| Player batch, live behaviour | n/a | 0 frame callbacks after 2 s paused or offscreen | check-player-a11y |
| check:engine wall time | 54 s | ≤90 s | the integrator |

---
## 8. Order, parallelism and integration

### 8.1 Timeline in engineering days

Day 0 is Wed 21 Oct 2026, and days count weekdays only: day 8 is Mon 2 Nov, the P1 launch freeze (4-6 Nov) is days
10-12, day 13 is Mon 9 Nov, day 20 is Wed 18 Nov, day 31 is Thu 3 Dec (P4 starts) and day 37 is Fri 11 Dec.

**No owner review falls due on days 8-12** (P1's last pre-launch days and the freeze). Batch 1 goes out on day 11 and
is due on day 14, so batch 3 waits until day 15 (the tripwire). The build calendar is longer than the earlier draft's 25
days because the tail now runs in a safe order (below). That costs nothing: the flip is bounded by P2's exit plus one
dark release, not by P3's last build day.

| Day (date) | Build and integration | Owner and reviewers |
|---|---|---|
| 0-2 (21-23 Oct) | WS-0a and WS-0b built in parallel. A (gate code), Ba (G9, then the kit-2 core), Bb (raster gates, then the authoring tools and the skill) and E (the day 0-2 measurements in throwaway worktrees, the baseline, then build-kit-art, sha256, the art route) start from a3cff9d. **End of day 0: `p3-0b-types`. End of day 1: `p3-0a-flatten`.** The integrator drafts the fresh set, the founder77 amendment and `expected.json`, and on day 2 writes Q7 and Q13 from E's numbers. **End of day 2: WS-0b, then WS-0a, merge.** | Day 0: Q1, with the plan (5 min). By day 2: the spec list and Q28 (35 min) |
| 3-5 (26-28 Oct) | C, D and F cut. A, Ba, Bb and E merge the integration branch. D writes parity first. **Day 3: Ba tags `p3-Ba1`** (G9, P11 lathe, P10 figure). Ba then builds G10 and G12, then bands, tubes and details. E lands "Re-base gate (e) (Q13)" once Q13 is answered. | **Day 3:** Q2, Q3, Q7, Q13, Q18 and Q27 (45 min). **Sent day 3, due day 5:** the fresh set and the founder77 amendment (1.5 h); expected kinds, Q10 (15 min). **Sent day 4, due day 6:** P, a go/no-go (15 min); the motif list, Q5 (10 min) |
| 6-7 (29-30 Oct) | **Day 6: the fresh-set freeze** (integrator's review final if the owner is silent), mini-merged. A's carry items begin. The integrator records the G6/G8 calibration. **End of day 6: Ba tags `p3-Ba2`.** **Day 7:** Bb's skill trial on 5 batch-1 specs, then the rest of batch 1; after a "go" on P, the other figures. Ba draws the 12 props. E lands the flash check (days 6-8). | **By day 6:** Q6 and Q20 (15 min). **By day 7:** pilot recruiting, 2 people (15 min) |
| 8-9 (2-3 Nov) | **Wave 1: E (with the matrix push trigger if Q27 is yes), then C, then D.** Full 8.4 checklist. **End of day 8: Ba tags `p3-B0`** (kit 2 frozen, D32). Bb finishes batch 1 on frozen art: a draft whose art moved after `p3-Ba2` gets a new round. Blind-naming pilot sessions begin (days 9-12, reviewers' time only). | nothing due |
| 10-12 (4-6 Nov) | The P1 launch freeze. No merges. Builders continue on their branches; Ba builds P14 `recess`; D builds the player batch (D35). The integrator pushes Bb's branch, merged with wave 1, to `ci/browser-matrix/p3-calib-<sha>` for the engine mask check (D6), if Q27 is yes: a CI push, not a merge. **Day 11: batch 1 out.** | **nothing due** (batch 1 may be reviewed early) |
| 13 (9 Nov) | P2's P1-sync merge lands on `claude/kind-dijkstra-h8zoyu` (P2 plan 8.5). | Batch 2 out (10 figures, P's two among them). Pilot adjudication (10 min) |
| 14 (10 Nov) | The P3 forward merge, "Re-base P3 pins to <sha>" if needed (D30), and the whole 8.4 checklist. The name-it pre-screen is checked against the pilot and batch 1's verdicts (Q26). Batch 1 timed; the per-batch estimate re-set. | **Batch 1 due** |
| 15-16 (11-12 Nov) | **Wave 2: Ba (kit 2, G9-G13), then Bb (raster gates, records, approved batches 1-2), then A (gate code, carry items).** | Batch 2 due and batch 3 out (d15); Q21 and engaging the science reviewer (d15, 15 min); batch 4 out (d16). Cohort 1 recruited by day 16 (7 people; 45 min) |
| 17 (13 Nov) | **Post-sync items:** the rows hook in check-switches.ts, `templates` in `/api/me`, the D22 predicate in shares.ts behind `on`, and the `ASSETS` hand-off if Q13 chose it; the first cumulative `check:switches` (the P3 rows stop being provisional). A's first "Index shape batch" commits (after the amendment review). | Batch 3 due; batch 5 out. Q16 (5 min) |
| 18-20 (16-18 Nov) | F's route and refs. **Wave 3 (day 19-20): F, C and D (fix-ups and the D35 player batch), Bb (batches 3-4, `recess` from Ba), A (indexing); E records `share-renders-p3.json` over frozen copies.** The floor procedure (WS-A step 6) if needed. Fact sheet out (d19; not a counted review). **Tag `p3-shared`** at the end of day 20. | Batch 4 due (d18), batch 5 due (d19), batch 6 out (d19), batch 7 out (d20). Round-1 synonym lists approved; **"Freeze blind-naming round 1" (d19)**. **Round 1 sessions, cohort 1 (d20-22)**. Q19 (d20, 5 min) |
| 21-22 (19-20 Nov) | Template facts drafted. | Batch 6 due (d21), batch 7 due (d22) |
| 23-27 (23-27 Nov) | Round 1 scored (d23), and the name-it pre-screen compared with cohort 1 (D33). Data merge (d24): batches 5-7, A's index, round-1 results. R out (d24): every open redraw, including round-1 floor failures. **"Freeze blind-naming round 2" (d27)**. | Round-1 adjudication (d23, 30 min). Fact review due (d24; the owner's 6 templates, 55 min; the paid reviewer's 4). Cohort 2 recruited by day 24 (7 people; 45 min). R due (d26, 45 min). Round-2 lists approved (d26-27, 15 min). P2's exit items, if the owner takes them this week (40 min, section 9) |
| 28-31 (30 Nov - 3 Dec) | Round 2 sessions, cohort 2 (d28-30). Round 2 scored (d31): failures retired. **The final index commit and the retirements (d31).** P4 starts from `p3-shared` (d31). | Round-2 adjudication (d31, 30 min). The exit-1 call (d32, 15 min), only if the fresh held-out score is not 0/0 or a generic share is above 35% |
| 32 (4 Dec) | **A scores the fresh held-out third once**, then the `--exit` run. **F's final template build.** `check:captions:browser` over the 10. | — |
| 33 (7 Dec) | 3-engine matrix (pushed, or dispatched with the owner's approval, Q27). | **The owner's H.264 run** (15 min) |
| 34-35 (8-9 Dec) | `docs/strategy/p3-exit-report.md` with every gate's output. The staging smoke once P2 is on staging. | the matrix or its waiver, and the staging smoke (20 min); the before-on review (30 min); exit copy, Q8 and Q17 (40 min) |
| 36-37 (10-11 Dec) | Buffer. | — |
| After | P3 merges into `develop` behind P2. Production carries P3 dark at `EXPLAIN=staff` for at least one release. Then the exit PR (8.7) goes on the train: **by Fri 18 Dec, or from Mon 11 Jan**, never inside the 22 Dec – 11 Jan trough. The phase plan's 6 Jan is a ceiling the trough already rules out. | the production `staff` PR, after P2's exit (5 min); the headline and strip copy is approved on days 34-35 |

**The tail, in order.** Each step waits for the one before it:
1. the last batch approved (batch 7, day 22);
2. the redraw round R (out day 24, due day 26), which also carries round-1 floor failures;
3. round 2's synonym approval and freeze (day 27);
4. round 2's sessions and scoring (days 28-31); a round-2 failure is retired;
5. the final index commit, with every retired shape out of `indexed-shapes.json` and the registry's active list (day 31);
6. the fresh held-out score, once (day 32);
7. the final template build (redrawn ids swapped by name, retired shapes back to their library icon, text unchanged);
8. `check:captions:browser` over the 10;
9. the owner's H.264 run.

The template fact review is not in this chain: it reviews text, which `facts.textSha256` pins, and a shape change never
touches the text. Nor is `share-renders-p3.json`: it digests frozen copies (WS-E step 14). Section 9's slip budget says
what a late review moves.

### 8.2 What can start on day 0, and what must wait

- **Day 0, independent:**
  - WS-0a and WS-0b;
  - A: the gate code and traps-p3 (check-resolver.ts and its fixtures);
  - Ba: G9, then the kit-2 core; Bb: the raster gates, then the authoring tools and the skill (both in lib/shapes/**
    except `registry.ts` and `limits.ts`, and their own scripts);
  - E: the baseline, build-kit-art, sha256, the art route, the plugin, check-startup;
  - the integrator: the fresh set, the founder77 amendment, `expected.json`.
- **Day 3, after WS-0:** C (fixtures, engines, arcs, scaffold); D (parity, the schedule, captions, carries, the 9:16
  layout); F (the template format, the gallery component, two drafts); E's chain, registry and client work.
- **Waits on D10's answer (day 3):** D's first `mountStory` edit (day 5 at the earliest). Without a yes, the fallback.
- **Waits on Q13 (day 3):** WS-E's "Re-base gate (e)" commit (step 1b); until then gate (e) runs as today.
- **Waits on Q27 (day 3):** the matrix push trigger in wave 1, and with it the day 10-12 engine mask run.
- **Waits on the freeze (day 6):** every commit to the freeze-order files (8.4 step 8), so A's carry items.
- **Waits on the spec-list approval (day 2):** spec authoring, the founder77 amendment and the fresh set's `shape:`
  accepts.
- **Waits on the integrator's calibration and the owner's motif list (day 6):** G6, G8 and the motif check gating
  batch 1. Until then, drafts are authored with the gates reporting only.
- **Waits on `p3-0a-flatten` (day 1):** Ba's G12 and crowding, and C's arc flattening in diagram-lint.
- **Waits on `p3-Ba1` (day 3):** the Person v2 preview sheet (day 4).
- **Waits on `p3-Ba2` (end of day 6):** batch 1's counted rounds and the skill trial (day 7).
- **Waits on `p3-B0` (end of day 8):** batch 1's sheet (day 11). Every sheet shows frozen kit-2 art (D32).
- **Waits on the engine mask matrix run (days 10-12):** G6 gating batch 1's registration (day 14 on). If an engine
  disagrees, or there was no run (Q27), G6 stays report-only, for information only.
- **Waits on D10's answer and on step 3 of WS-D:** the D35 player batch (days 10-18).
- **Waits on a "go" on the Person v2 preview (day 6):** the other figures (batch 2). A no-go moves batch 2 (D7, WS-Bb
  step 7).
- **Waits on each batch approval:** that batch's registration, and the template concepts that use it.
- **Waits on the owner's amendment review (no fallback):** A's first "Index shape batch" commit.
- **Waits on WS-C at the wave-1 merge:** D's carries legend, which goes through render.ts's `packetLegend` seam, and the
  kinded templates of F.
- **Waits on the P1 sync (day 13) and the forward merge (day 14):** the rows hook in check-switches.ts, `templates` in
  `/api/me`, the D22 change in shares.ts, F's `app/page.tsx` changes, and the whole exit PR (8.7).
- **Waits on the tail:** the fresh held-out score and the exit-1 run, then the final template build, then the exit-6
  runs.
- **Waits on P2's exit:** P3 merging into `develop`, production `EXPLAIN=staff`, and then `on`.

Builders may merge **only** the integrated base or a tagged milestone of an upstream stream (`p3-C1` = engines and
arcs; `p3-0a-flatten` = the flattener; `p3-Ba1` = G9, P11 and P10; `p3-Ba2` = G10, G12, P12, P13 and details;
`p3-B0` = kit 2 frozen; `p3-B1` = batch 1 registered), never an untagged tip.

### 8.3 File ownership (conflict hot spots)

| File | Owner | Others |
|---|---|---|
| `scripts/lib/flatten.ts`, `lib/architecture/render.ts` (seams), `layouts/{types,index}.ts`, `geometry.ts`, `path.ts` (M/H/V), `lib/shapes/limits.ts`, `lib/studio/{story-schedule,captions,templates,prepare,kit-client}.ts` (stubs), `components/studio/{view-control,narration-panel,template-gallery}.tsx` (placeholders), the WS-0a lines of `diagram-studio.tsx`, `studio-tab.tsx`, `controls.tsx`, `share-dialog.tsx`, `video-dialog.tsx` and `kit-art.ts`, `scripts/check-render-golden.ts`, `scripts/fixtures/render-golden*`, `scripts/fixtures/p3-pins.json`, the D10 and kit-project lines of `scripts/check-share-render.ts` | WS-0a | the next owner after day 2, as below |
| `lib/architecture/model.ts` (types), `lib/ir/{model,text}.ts`, `lib/ir/compile.ts` (fields), `lib/ir/plan.ts` (stub), `layouts/validate.ts`, the schema half of `lib/studio/project.ts`, `publicProject` in `presentation.ts`, `scripts/check-ir.ts`, `scripts/fixtures/projects/narrated-stepdwell.v2.archie.json` | WS-0b | none after day 2, except as below |
| `lib/architecture/render.ts`, `path.ts`, `routing.ts`, `scaffold.ts`, `layouts/{index,process,cycle,journey,timeline,loop,lint}.ts`, `lib/ir/{tours,plan}.ts`, `lib/studio/presentation.ts` (`ROUTE_PATH` and `routesFor`), `scripts/benchmark/diagram-lint.ts`, `scripts/lib/software-captions.ts`, `scripts/check-layouts.ts`, `scripts/fixtures/layouts/**` (the integrator drafts `expected.json`), `components/studio/view-control.tsx` | C | D asks C for any render.ts change beyond `packetLegend` |
| `lib/ir/{resolve-icon,domain,explain,aliases2,lesson-view}.ts`, `lib/ir/indexed-shapes.json`, `lib/ir/compile.ts` (resolver paths), `lib/architecture/{rep,generate-compact,lesson}.ts`, `components/studio/icon-report.tsx`, `scripts/{check-resolver,resolver-sheet,check-claude}.ts`, `scripts/fixtures/resolver/{traps-p3,founder77}.json`, `docs/evaluations/{founder-set-2026-11,fresh-set-2026-11}/**` | A | founder77 changes only through the integrator's amendment commits |
| `scripts/fixtures/resolver/{fresh-p3,spec-list}.json`, `wip/p3-A-freeze`, `docs/evaluations/founder-set-2026-11/p3-exposures.md` | the integrator | — |
| `lib/shapes/{types,spec,compile,validate,meta,depth,seat,face}.ts`, `lib/shapes/kit/primitives.ts` (P10-P14), `scripts/lib/screen-gates.ts`, `assets/shapes/floats.json`, the G9-G13, guard and time blocks of `scripts/check-shapes.ts`, `scripts/check-explain.ts:196` | Ba | Bb reads; E takes Ba's marker strings into check-startup (j) |
| `lib/shapes/{registry-data,shape-index}.json`, `assets/shapes/**` except `floats.json` (specs, sidecars, `briefs/`, `reviews/`, `drafts/`, `approvals.json`, `motifs.json`, `AUTHORING.md`), `.claude/skills/shape-author/**`, `scripts/{build-shapes,shape-sheet,shape-draft,calibrate-raster-gates,blind-sheet,score-blind}.ts`, the rest of `scripts/check-shapes.ts`, `scripts/lib/{raster,gates-raster,motifs,authoring}.ts`, `scripts/fixtures/shapes-golden.json`, `docs/evaluations/{raster-gates,blind-naming}-2026-11/**` | Bb | the integrator mirrors `spec-list.json` and records the D31 thresholds |
| `lib/studio/{story-player,story-player-narrated,story-schedule,captions,video-export,video-layout}.ts`, the pruning half of `lib/studio/project.ts`, `lib/architecture/shapes.ts`, `components/studio/{narration-panel,video-dialog,share-dialog,diagram-studio,studio-tab}.tsx` (after WS-0), `scripts/{check-captions,check-captions-browser,check-player-parity,check-player-a11y,check-video,check-studio}.*`, `scripts/check-explain-render.ts` (except :514-525) | D | others ask D for studio changes; C writes the carries= keySplines line in render.ts for D35 |
| `scripts/build-kit-art.ts`, `lib/architecture/{kit-art.ts,kit-art.json,kit-art-all.json}`, `lib/shapes/{registry,sha256,registry-default,registry-none}.ts`, `lib/shapes/{registry-ids,registry-all,registry-p2}.json`, `lib/art/{source,worker,kit-default,kit-none}.ts`, `build/art-env-plugin.ts`, `vite.config.ts`, `lib/studio/{prepare,kit-client}.ts` (after WS-0a), `components/studio/controls.tsx` (after WS-0a), `scripts/{check-startup,check-share-render,check-p3-worker,check-flash}.ts` (check-share-render after WS-0a), `scripts/lib/flash.ts`, `scripts/fixtures/{startup-baseline-p3,share-renders-p3}.json`, `scripts/fixtures/share-p3/**`, `scripts/switches/explain-p3.ts`, `scripts/smoke-staging.mjs`, `scripts/check-explain-render.ts:514-525`, `.github/workflows/browser-matrix.yml`, `docs/ops/environments.md` | E | none |
| `templates/**`, `public/templates/**`, `lib/studio/{templates,refs}.ts`, `scripts/{build-templates,check-templates,template-sheet}.ts`, `scripts/export-templates.mjs`, `components/studio/template-gallery.tsx`, `app/page.tsx` (the template route, the replace prompt and `REFS`, after the sync) | F | none |
| `scripts/check-shapes-browser.mjs` | C (kinded group) | Bb writes the engine mask step; D and E review their halves |
| `package.json` | everyone appends | the integrator writes the final `check:engine` |
| **P1 files**: `app/api/generate/route.ts`, `lib/commerce/{ledger,features,offer,compare}.ts`, `scripts/check-switches.ts`, `scripts/deploy.mjs`, `.github/workflows/deploy.yml`, `lib/studio/shares.ts`, `components/marketing/coffee-menu.tsx`, `components/marketing/faq-content.tsx`, `components/upgrade/upgrade-dialog.tsx`, `scripts/check-pricing.ts`, `app/layout.tsx`, `config/*.json`, `app/api/me/route.ts` | **no P3 edit before the P1 sync** | the integrator, after the sync (8.5, 8.7) |
| **P1 watch list** (P3 edits small, named lines; the integrator diffs them at the sync): `components/studio/studio-tab.tsx` (P1's STU-10/11/12: `importGithub` :159, paste caps :149 and :193), `lib/studio/video-export.ts:237-242` (SAF-4, the WebM fallback), `app/page.tsx` (P1 commits 3325826 and 09ba230; F edits it only after the sync) | as above | P1's owner |
| **P4 files**: `lib/explainer/**`, `lib/studio/live-text.ts` | P4 | P3 never creates them; after the `p3-shared` tag, P4 also owns the D25 files |

### 8.4 Integration checklist for each wave

This is P2's 8.4, extended for P3.

1. `git merge --no-ff wip/p3-<ID>` into `claude/p3-explain-anything`, in the order given.
2. `npx tsc --noEmit -p .` and `npm run lint`, with no increase over the baseline.
3. `npm run -s check:engine` and `npm run -s check:web`. check-resolver runs in its default mode: the founder held-out
   floor as pass/fail only. A floor failure after an index commit follows WS-A step 6.
4. check-studio, check-share-render, check-shares, check-share-publish, check-share-kit, check-story, check-video,
   check-persistence and check-pricing.
5. `npm run build`, then `npm run -s check:startup`. Then `node --import tsx scripts/check-p3-worker.ts` before the
   sync (provisional), or `npm run -s check:switches` (cumulative) from day 17.
6. Browser:
   - after wave 1: `check:player:browser` and `check:shapes:browser` (the engine mask step reports until the
     day 10-12 matrix run);
   - after wave 2: `check:switches:browser` too;
   - after wave 3: `check:captions:browser` and `check:player:a11y` too, and the 3-engine matrix through the push
     trigger, or an approved dispatch if Q27 is no (its aggregate job included).
7. **Byte identity.** Each of these must print nothing:
   - `git diff 8a68dbc -- scripts/fixtures/render-golden.json`;
   - `git diff a3cff9d -- scripts/fixtures/share-renders.json scripts/fixtures/share-renders-v2.json scripts/fixtures/kit-golden.json scripts/fixtures/resolver/profile1-snapshot.json lib/architecture/kit-art.json lib/shapes/registry-p2.json`;
   - `git diff a3cff9d -- scripts/fixtures/render-golden/player-golden.txt`, which is never re-based (D10);
   - `git diff <pin> -- scripts/fixtures/render-golden-v2.json scripts/fixtures/render-golden/player-parity-<pin>.txt`,
     where `<pin>` is a3cff9d or the last "Re-base P3 pins" commit (D30);
   - after the first production release that carries P3 code, `git diff <that release> --
     scripts/fixtures/share-renders-p3.json scripts/fixtures/share-p3` (WS-E step 14).

   In `scripts/fixtures/shapes-golden.json`, only appended ids may differ. diagram-lint totals on the 20 must equal base.
   The render.ts:22-241 diff against a3cff9d is still the three reviewed lines.
8. **Held-out discipline.**
   - The freeze-order files are `lib/ir/{resolve-icon,domain,explain,icons,aliases2}.ts`, `lib/ir/indexed-shapes.json`,
     `lib/shapes/shape-index.json`, `lib/architecture/{classify-icon,icon-catalog,software}.ts` and
     `assets/isometry/guidance.json`. For every commit `c` in `git log --format=%H a3cff9d..HEAD -- <those files>`,
     `git merge-base --is-ancestor <fresh-freeze> c` succeeds. This works across branches, because the freeze was
     mini-merged on day 6 and every builder merged it.
   - The founder77 amendment commit is an ancestor of the first "Index shape batch" commit.
   - Each "Freeze blind-naming round N" commit is dated before that round's first session in the results.
   - The fresh held-out score commit descends from the final index commit and from the last round-2 retirement.
   - The default check-resolver output in the wave's log holds no held-out aggregate and no 77-concept share.
9. Record the outputs in the wave's merge commit message.

### 8.5 The P1 sync point, and how P3 avoids P1's files

P1's paid-launch work changes these on `develop` between about 22 Oct and 4 Nov:
- the P1 hot spots: `app/api/generate/route.ts`, `lib/commerce/ledger.ts`, `scripts/check-switches.ts`,
  `scripts/deploy.mjs`, the deploy workflow and `lib/studio/shares.ts` (Turnstile on publish, the report link, IPv6
  limits, unbadged paid shares);
- the menu and copy files: `features.ts`, `coffee-menu.tsx`, `compare.ts`, `faq-content.tsx`, `upgrade-dialog.tsx`,
  `check-pricing.ts` and `app/layout.tsx` (the PQ-7 OG card).

This list is inherited from P2's plan, and `develop` still equals the P2 merge base (87372f1), so it is not checked
against P1's real diff. **By day 8 the integrator asks P1 for its file list**, and at the sync runs
`git diff --stat 87372f1..develop` and compares it with this section. The open P1 items (STU-10/11/12, SAF-4,
`/api/health`, AUTH-6/7/9/12, the nightly cron, the repo-import token) plausibly touch the three watch-list files of
8.3, so P3's edits to them stay small and line-local.

How P3 stays clear:
- **No P3 commit edits a P1 file before the sync.**
  - P3's Worker behaviour reaches shares through `lib/art/{source,worker}.ts` (the `artIdsOf`/`withArt` route, D8) and
    `lib/studio/presentation.ts` (`ROUTE_PATH`, `routesFor`, `publicProject`), which are not P1 files.
  - The lesson changes live in `generate-compact.ts` (the lesson branch) and `lib/ir/**`. The route is unchanged.
  - The switch rows live in `scripts/switches/explain-p3.ts`, run through `check-p3-worker.ts`.
- **The sync.** P2's own rule keeps P2 on its branch "until the P1 exit and the 4–6 Nov freeze are over", so P2 merges
  `develop` on day 13 (Mon 9 Nov) at the earliest. Then the P3 integrator:
  1. day 14: merges `claude/kind-dijkstra-h8zoyu` into `claude/p3-explain-anything`, re-bases the pins if the merge
     changed `mountStory`, a version-2 surface or the build (D30), and reruns the whole 8.4 checklist;
  2. days 15-16: wave 2;
  3. day 17: adds the 2-line rows hook to `check-switches.ts` (after R21, :460); adds `templates` to `/api/me`
     (app/api/me/route.ts:31); adds the D22 predicate to `shares.ts` (:45-47, :67); runs the cumulative
     `check:switches`, which ends the P3 rows' provisional status.
- **Budgets after the sync.** P1's and P2's bytes enter the P3 base only through the re-base commit, so they never
  count against P3's budget.
- **The copy and config files** change only in the exit PR (8.7).
- **CI:** `wip/p2-E-ci` lands through P1's process. If the owner says yes to Q27, the 3-engine matrix runs through
  D26's push trigger, so it does not wait on a production release; if no, each run is an approved dispatch.

### 8.6 Phase 4 lane B, and how P3 avoids it

P4 (3 Dec – 27 Jan) shares:
- the P2 kit core (`lib/shapes/kit/isogen.ts`, `primitives.ts`);
- `story-player.ts` (its live-text extraction "with byte-identical gates");
- `video-export.ts` (its `FrameSource` refactor);
- `CueEvent` and SRT/VTT;
- `presentation.ts` (`renderExplainerPresentation`), the studio tabs, the check-switches R21 row and the Worker budget.

The rules:
1. **Hand-over by tag.** P3 lands every shared file in waves 1-3 and tags the integration branch **`p3-shared`** at the
   end of day 20 (18 Nov). The tag does not wait on P2's exit or on P3's own exits: the remaining P3 work after it
   (batches, blind rounds, the final index, the template build) touches only data files and A's, B's and F's own files.
2. **After the tag, P4 owns** `story-player.ts`, `story-schedule.ts`, `captions.ts`, `video-export.ts`,
   `video-layout.ts`, `presentation.ts`, `studio-tab.tsx`, `diagram-studio.tsx` and the kit core. Any later P3 change to
   them goes through P4's owner.
3. **P4 branches from `p3-shared`**, never from a3cff9d, and takes later P3 work by merging the P3 integration branch,
   not by rebasing.
4. **One SRT/VTT module.** P3's `lib/studio/captions.ts` (stamp, toSrt, toVtt, parseSubs, Cue) is it. P4's "SRT/VTT"
   item means feeding its own timeline into it. P3 does not change `CueEvent` (story-sound.ts:9), so P4's
   gain/pan/len change has no conflict.
5. **A seam for `FrameSource`.** P3's exporter builds frames, cues and the probe from `storySource()`'s `ExportSource`
   (3.7). P4 generalises that type rather than untangling captions from the frame loop.
6. **P4's must-stay-green list** (P4 exit 7) gains `check-player-parity.mjs`, `check-captions.ts` and
   `check-captions-browser.mjs`, beside check-story, check-video and check-studio. At the tag, parity gains a second
   input set: the stepDwell fixture and the 10 templates (projects with P3 fields), with the player at `p3-shared` as
   their base. So P4 cannot change how a narrated story plays without a parity failure; a deliberate change re-bases
   that pin in a reviewed commit.
7. **Kit core.**
   - P3 adds P10-P14 to `primitives.ts` (figure, lathe, band, tube, recess; additive, with P1-P9 untouched), kit 2 to
     `spec.ts` and `compile.ts`, and the gate modules `depth.ts` and `seat.ts`.
   - P3 never edits `isogen.ts` or `mono.ts`.
   - P4 consumes the primitives but never edits `lib/shapes/**`. A primitive P4 needs goes into `lib/explainer/`
     (Q19).
8. **P4's engine lives in `lib/explainer/`** (D25). The render guard's regex `/(?:^|\/)explain(?:\/|\.[mc]?[jt]sx?$|$)/`
   does not match `explainer`.
9. **Switch rows.** P4's EXPLAINERS rows go in their own module (`scripts/switches/explainers.ts`). Whichever phase lands
   second resolves the R21 split, if one is needed.
10. **Budgets** are separate: P3 ≤ +42 KiB, per copy, over the re-based base (section 7); P4 ≤ +10 KB over
    `p3-shared`.
11. **Gates P4 may reuse.** `lib/shapes/depth.ts` (G9) is the ray geometry for P4's lint at each sampled t. P4 loads it
    in `lib/explainer/` through one client `import()`, never on the main thread during playback. That one exemption is
    named in the D31 guard, and check-startup (j) still fails any `dist/server` chunk that holds it. `scripts/lib/flash.ts`
    (D36) checks P4's phenomena. `scripts/lib/flatten.ts` serves P4's line checks.
12. **GPU (D37).** No WebGPU in P4. The optional WebGL2 layer comes last, under D37's conditions, within P4's own
    client budget; it never enters the Worker. P3's source scan exempts `lib/explainer/**`, and check-startup (j)'s
    `dist/server` scan still applies. Whether P4 builds it at all is a P4 question for P4's plan, not P3's.
13. **Render batch RB-1 (D35).** P4 owns `story-player.ts` and `presentation.ts` after the tag, so the static fixes
    that P3 defers (the page clock's role, renderHtml's `es[0]`, a stage wrapper, a server-rendered resting readout,
    eased SMIL and hold on inspect for every project) are P4's to batch with its own player work, in one golden
    re-record and at most one `RENDER_VERSION` bump. When, and whether, is a P4 question for P4's plan; P3's side is
    fixed by D10 (no bump in P3).
14. **Anatomy lessons handed to P4** (section 14): the studio's 10 Hz re-render (14); G11 temporal replay with
    bisection (17); burst and a closed-form settle, with goldens scoped to one engine or deterministic maths (18); the
    same-instant readout rule (19); pop detection and monotonic ink (20); FrameSource for explainers only (21); analytic
    tone bands for hero bodies (22); the phone-class perf run (23); the optional WebGL2 layer (24).

### 8.7 The exit: EXPLAIN=on and the headline

**Preconditions:**
- all six P3 exits met (D23), and the 5.1 gates green;
- P2 exited;
- production at `EXPLAIN=staff`, carrying the P3 code, for at least one release;
- the owner's "before on" inputs done (section 9): the status-chip UX review, the cue side-effect decision (Q18),
  Workers Paid confirmed, the headline and strip copy approved, and Q8 (the plain 9:16 safe area) answered.

**One exit PR on the release train, after the 12-hour staging soak, by Fri 18 Dec or from Mon 11 Jan:**
- `config/production.json`: `"EXPLAIN": "on"`.
- `scripts/check-switches.ts:520-522` (R21-config): production `on`.
- `components/marketing/v3/v3-homepage.tsx:284`: `Show how anything <em>works.</em>`.
- `app/layout.tsx`: :5 title, :7 description, :9 OG alt, plus a new `public/og.png`, as the owner approves.
- `lib/commerce/features.ts:25-29`: the new Next/Later strip (owner-approved; the draft is in section 9).
- `scripts/check-pricing.ts`:
  - :86 allows exactly the approved headline strings in `v3-homepage.tsx` and `app/layout.tsx`, and still bans
    "explains anything", "any topic" and "any subject" everywhere;
  - :96 asserts the new h1;
  - :97 keeps CHAPTERS free of "anything";
  - :75 is unchanged unless the pricing review decides otherwise.
- `docs/strategy/p3-exit-report.md`, linked.

If the owner says yes to Q8, the plain 9:16 safe area is a separate code commit with its check-video assertions, landed
and released before the exit PR, not inside it.

The flip is config and copy only, so rolling it back keeps the P3 code and every file people made under staff. The
`EXPLAIN` flag is then removed within two releases (phase-plan.md:577).

---
## 9. Owner inputs

**Three rules govern every owner input.**
- **P1 preempts P3.** Any owner task P1 needs comes first. A P3 review that would collide slips, its due date moves by
  the same number of working days, and the builders do non-review work (gate code, engines, templates on library
  icons). Section 8.1 already keeps days 8-12 free.
- **The tripwire.** With 2 counted reviews outstanding, no new counted review goes out. **Counted:** shape batches, P,
  R and the re-amendment sheets (WS-A step 6). **Not counted:** the fact review, synonym lists, adjudications and
  decisions. This is R12's "review backlog → pause" rule applied inside P3, worded the same in section 0 and WS-Bb
  step 7. On day 20 only batch 6 is outstanding, so batch 7 goes out.
- **The slip budget.** The plan absorbs up to **3 working days** of total review slip: R has a day of slack before the
  round-2 freeze (d24-27), and days 36-37 are buffer. **Beyond 3 days,** batch 4 moves from round 1 to round 2, so the
  round-1 freeze (d19) and cohort 1's booked sessions (d20-22) hold, and round 1 covers batches 1-3 (30 items).
  **Beyond 5 days,** the round-2 freeze and cohort 2's sessions move by the slip, the tail (8.1) moves with them, and the
  flip moves from the 18 Dec train to 11 Jan. No review gates `p3-shared` (d20), so P4 is never delayed by one.

**Owner time per week.** The P3 columns are this plan's. The P2 column is P2's exit items. The P1 column is an estimate
from the P1 owner list (phase-plan.md:272-285: Dodo products and codes, the Dodo questions, legal pages, the uptime monitor, the
token, recruiting 50 Creator Partners, the launch-day card test, `SALES_OPEN`); the integrator confirms it with P1 by
day 8 (8.5). The combined line is checked against R12's "owner checklist ≤5 h a week" (phase-plan.md:596).

| Week | Days | P3 | P3 h | P2 h | P1 h (est.) | Combined |
|---|---|---|---|---|---|---|
| 21-23 Oct | 0-2 | Q1 with the plan (5 min); the spec list and Q28 (35 min) | 0.67 | — | 1.5 | 2.2 |
| 26-30 Oct | 3-7 | the day-3 decisions (Q2, Q3, Q7, Q13, Q18, Q27; 45 min); fresh set and founder77 amendment (1.5 h); expected kinds, Q10 (15 min); the motif list, Q5 (10 min); P, a go/no-go (15 min); Q6 and Q20 (15 min); pilot recruiting (15 min) | 3.42 | — | 1 | 4.4 |
| 2-6 Nov | 8-12 | nothing due (batch 1, out day 11, may be reviewed early) | 0 | — | 1 | 1 |
| 9-13 Nov | 13-17 | batches 1-3 (3 h); pilot adjudication (10 min); Q21 and engaging the science reviewer (15 min); cohort 1 recruiting (45 min); Q16 (5 min) | 4.25 | — | 0.5 | 4.8 |
| 16-20 Nov | 18-22 | batches 4-7 (4 h); round-1 synonym lists (15 min); Q19 (5 min) | 4.33 | — | 0.5 | 4.8 |
| 23-27 Nov | 23-27 | round-1 adjudication (30 min); fact review of 6 templates (55 min); cohort 2 recruiting (45 min); R (45 min); round-2 synonym lists (15 min) | 3.17 | 0.67 | 0.5 | 4.3 |
| 30 Nov - 4 Dec | 28-32 | round-2 adjudication (30 min); the exit-1 call, if needed (15 min) | 0.75 | — | — | 0.75 |
| 7-11 Dec | 33-37 | the H.264 run (15 min); the matrix or waiver and the staging smoke (20 min); the before-on review (30 min); exit copy, Q8 and Q17 (40 min); the production `staff` PR (5 min) | 1.83 | — | — | 1.8 |
| **Total** | | about 8 h of shape review (7 batches of 10 and a redraw round; the phase plan's "about 6 h" assumed 6 batches), plus about 10.4 h of everything else | **about 18.4** | 0.67 | | |

- P2's exit items (about 40 min: the matrix or its waiver, `ADMIN_EMAILS` on staging, the staging smoke, Workers Paid)
  are dated "from 7 Nov" by P2. In 9-13 Nov they would put that week at 5.4 h combined, so the plan places them in
  23-27 Nov, which still exits P2 before P3 merges into `develop` (8.7). The owner may take them earlier.
- The optional reviews below are not in the table; if they occur, each is counted in its week.
- Batch 1 is timed, and the "about 1 h" per batch is re-set once for batches 2-7 (WS-Bb step 7). Each sheet now also
  carries gate readouts, floats, the name-it result and stuck marks.

**Blocking, with what each blocks and when it is needed:**

| Input | Blocks | Sent → due | Time |
|---|---|---|---|
| Q1: start P3 now (section 10) | everything | with the plan → day 0 | 5 min |
| Approve the 70-name spec list (Appendix A: 57 specs and 13 Person v2, with each prop and its frame), and Q28 | spec authoring; `spec-list.json`; the fresh set's and the amendment's `shape:` accepts | → day 2 | 35 min |
| The day-3 decisions (Q2, Q3, Q7, Q13, Q18, Q27), with E's measured numbers in Q7 and Q13 | Q7: D's `mountStory` edits (fallback named); Q13: the gate (e) re-base; Q18: WS-A item 4.10; Q27: the matrix push trigger in wave 1 | day 2 → day 3 | 45 min |
| Review the fresh-set lists (`outputs/p3-review/fresh-p3.html`) | A's freeze, and so all tuning. **Fallback:** the integrator's review is final on day 6; later notes are recorded, not applied (D3) | day 3 → day 5 | 1 h |
| Review the founder77 amendment (`outputs/p3-review/founder77-amend.html`) | **every index commit. No fallback** (D4) | day 3 → day 5 (it blocks nothing before day 17) | 30 min |
| Q10: the exit-3 expected kinds, ring orders and chronologies (Appendix D) | tuning the engines against them | day 3 → day 5 | 15 min |
| Q5: the motif list (`assets/shapes/motifs.json`). The G6/G8 and G9-G13 thresholds are the integrator's (Q25); intended floats are approved shape by shape on the batch sheets | the motif check gating every batch | day 4 → day 6 | 10 min |
| The Person v2 preview, P (person_medic and person_chef): a go/no-go on direction, not an approval | the other figures; a no-go moves batch 2 (WS-Bb step 7) | day 4 → day 6 | 15 min |
| Q6 and Q20: the cohorts, and where reviewers come from | recruiting | → day 6 | 15 min |
| Recruit 2 pilot reviewers (they then take part in no round) | the pilot, days 9-12 | → day 7 | 15 min |
| **Shape review: 7 batches of 10**, on `outputs/p3-review/batch-N.html` (6 states at 24, 32 and 64 px, beside computed neighbours, with gate readouts, floats, the name-it result and any "stuck" mark): approve, redraw or reject each | registration of each batch, and with it exits 1 and 2 | B1 d11→d14; B2 d13→d15; B3 d15→d17; B4 d16→d18; B5 d17→d19; B6 d19→d21; B7 d20→d22 | about 1 h each, re-set after batch 1 |
| **The redraw round R** (every open redraw, including round-1 floor failures) | round 2 | d24 → d26 | 45 min |
| **Recruit two blind cohorts**, each of 7 (5 plus 2 spares): adults outside the team who have not seen the sheets, about 45 min each, remote, static HTML; source, fallback pool and thanks per Q20 | exit 2 | cohort 1 by d16, cohort 2 by d24 | 45 min each |
| Approve each round's synonym lists (D7's uniqueness rule) | each round's freeze | round 1 by d19; round 2 by d27 | 15 min each |
| Adjudicate ambiguous blind answers (anonymised sheets) | exit 2 | pilot d13; round 1 d23; round 2 d31 | 10, 30 and 30 min |
| Q21: who reviews the template facts, and engaging the paid science reviewer (about 2 h of their time, briefed by day 19) | the fact review | → day 15 | 15 min |
| Template fact review (`outputs/p3-review/templates.html`: text, narration and sources; science and civics accuracy; P2 risk 9): the owner's 6 templates; the paid reviewer's 4 | exit 6 (`facts.status`) and `EXPLAIN=on` | d19 → d24 | 55 min |
| The H.264 export run of the 10 templates on the owner's machine (branded Chrome) | exit 6's recorded artefact | d33 | 15 min |
| **P2's own exit items**: the matrix (pushed under Q27, dispatched, or waived); `ADMIN_EMAILS` on staging; the staging smoke; Workers Paid confirmed | P2's exit, and so P3's merge into `develop` and the flip | from 7 Nov; planned for 23-27 Nov | about 40 min |
| The production `EXPLAIN=staff` PR (after P2's exit) | at least one release dark before `on` | after P2's exit | 5 min |
| **Before `on`:** the status-chip UX review (P2 screenshots); Workers Paid; Q8 | the flip | before the exit PR | 30 min |
| **Approve the headline change and the "Next" strip update** (phase-plan.md:358), plus the one-liner, meta, title, OG alt and OG image | the exit PR | at the exit | 30 min |
| The 3-engine matrix (or its waiver) and the staging smoke for P3 | the phase exit | at the exit | 20 min |

**Optional reviews: only if they occur** (each has a time, and the counted ones count toward the tripwire):

| Review | When it arises | Options | Time |
|---|---|---|---|
| **A stuck spec** (D33: it reached its cycle's round cap; it may lack a 64 px name-it hit) | on a batch sheet | approve as is; retire it to its `fallbackIcon` before indexing; or one directed redraw in R (a new 2-round cycle). At most 2 stuck specs per batch; a third holds the batch until one is cleared | 5 min each, inside the batch |
| **A non-additive kit-2 fix after `p3-B0`** (it moves approved art, so those approvals go stale, D32) | any time after day 8 | the integrator decides whether to ship the fault or fix it; only the moved ids are re-sent, in the next batch or in R, and they count as part of that batch | 5 min a moved shape |
| **A re-amendment sheet** (WS-A step 6: a floor failure that is a gap in the gold list) | after an index commit, weeks 17-22 | add the `shape:` accept, or decline (the shape is narrowed or left unindexed). At most 2 per batch | ≤10 min each; counted |
| **The exit-1 call** (WS-A step 9; Q2) | day 32, if the fresh held-out score is not 0/0 or a generic share is above 35% | exit 1 met; or not met, with the exit report saying why | 15 min (section 10, "Needed at the exit") |

**Draft copy for the exit PR, for the owner to edit:**
- h1: "Show how anything <em>works.</em>" The eyebrow stays "Animated, accurate, ready to post."
- Meta description: "Archie & Anie turns a topic, a script, a doc, a README, a whiteboard photo or a config into an
  animated isometric diagram: cycles, journeys and timelines, narrated and captioned."
- OG alt: "Archie & Anie: Show how anything works. A water cycle drawn as an animated isometric diagram."
- Next strip:
  - Next: "Explainer films from reviewed topic packs (Affogato first)", "9:16 series export (one clip per chapter)".
  - Later: "Compose your own shape".
  - Waitlist: unchanged.
  - The five current Next items have shipped by then, so they leave the strip.

**Can wait:**

| Input | Effect while missing |
|---|---|
| LIC-1 (a licensed story-sound sprite) | Not needed. `SOUND_SOURCE=synth` already ships owned synth cue sound (story-sound.md:35-50), and P3 narration is text, so the dependency "if narration exports should carry sound" is met |
| The v3 icon source archive | Optional. Person v2 is re-derived from the shipped customer, team and mentor art. If the archive arrives, B uses it for the figure, and the kit golden ceiling can rise |
| The ~5 Dec pricing review: whether Espresso may make text-only edits to a template; lesson and template copy in plan bullets (check-pricing.ts:75) | Espresso stays view-only on templates; the plan copy is unchanged |
| The 6 Jan product-voice go/no-go (indic-voiceovers-2026-10-16.md:15-20) | P3's per-step keys are already the shape P5b needs; nothing in P3 waits on it |
| Which `MODEL_PROVIDER` serves production lessons at `on` (production is `luna`; E1-Claude is not recorded on this branch) | Lessons run on whatever production is set to; the exit report states the provider and the measured cost |

---

## 10. Decisions the owner must make (each with a recommended answer), by when they are needed

**Answered, 20 Oct 2026.** The owner approved the recommended answer to every decision in this section: Q1, Q28, Q2,
Q3, Q7, Q13, Q18, Q27, Q10, Q5, Q6, Q20, Q21, Q16, Q19, Q8 and Q17 (the owner brief, `p3-owner-brief.md`, decisions 1
to 15). The owner also approved pushing `claude/p3-explain-anything` and one `wip/p3-<ID>` branch per builder; no pull
request, and nothing to `develop` or `main`. The branch is cut at 8255cb3 (a3cff9d plus the plan documents), so every
"a3cff9d" pin in this plan reads as its code. Reviews the owner still gives on their dates (the fresh set and the
founder77 amendment, `expected.json`, the Person v2 preview, the calibration report, the batches, the synonym lists and
the fact review) are inputs, not decisions, and stay as section 9 schedules them.

The defaults in section 2 apply until the owner answers. Each question is dated by its first use. Engineering calls the
integrator owns are listed at the end, so the owner can see them without answering them. Q4, Q22 and the mechanics of
Q5 and Q6 moved there in review; Q23 and Q24 are withdrawn (below).

**Needed with the plan (day 0, Wed 21 Oct)**

| # | Decision | Recommended answer | Why |
|---|---|---|---|
| Q1 (D1) | Start P3 now, beside P1, on its own integration branch, or wait for 3 Dec? | **Start now, on `claude/p3-explain-anything`, and accept that this overrides phase-plan.md:114's two-lane rule for P3's build weeks, under the P1-preempts rule, the tripwire and the slip budget** (section 9). Keep the P2 branch clean for the P1 sync. **If no:** P3 runs 3 Dec – 6 Jan, as the phase plan dates it; `p3-shared` is not ready when P4 starts on 3 Dec, so P4 starts on a3cff9d's files and P3 lands its shared files through P4's owner; and the flip cannot come before the 22 Dec – 11 Jan trough, so it moves to 11 Jan or later | Everything ships dark. P3 hands P4 its shared files by 18 Nov and can flip before the holiday trough. The rules keep the owner's P3 load at 0 h in launch week and the combined P1, P2 and P3 load at or under 5 h in every week (section 9) |

**Needed by day 2 (Fri 23 Oct), with the spec list**

| # | Decision | Recommended answer | Why |
|---|---|---|---|
| Q28 (D7, Appendix A) | Do the 6 P2 shapes and the 13 figures count toward the phase plan's "about 60" specs? | **No: 57 specs plus 13 figures, with the P2 six as controls** | A yes cuts the specs to about 47 (41 if the P2 six count too). The integrator would drop template- and judged-only specs first; each dropped spec that covers a dev generic-only case worsens risk 1's paper estimate (dev at about 2-4 of 52) by about one |

**Needed by day 3 (Mon 26 Oct)**, sent on day 2 with WS-E's measured numbers

| # | Decision | Recommended answer | Why |
|---|---|---|---|
| Q2 (D2, D3) | How is exit 1 read? | **≤15 of founder77's 77 generic under profile 2, with 0 wrong-exact and 0 prohibited on all 77 (so f03 is fixed). Held-out results stay pass/fail until the exit run. "The held-out third scored once" is a fresh 60-concept set's held-out 20, frozen before tuning and gated at 0/0. Its dev and held-out generic shares are reported against ≤35%; above that, the owner decides whether exit 1 is met** | founder77's held-out third was already scored in P2, and decision (A) says the water rule is "measured there on a fresh held-out set". 52 of the 77 are tunable, so the fresh set shows whether the gain generalises |
| Q3 (D4) | How do kit shapes score on the gate sets? | **`shape:<name>` entries; a shape pick is prohibited if its name or its fallback icon is prohibited. One "Amend the founder set for P3 shapes" commit over all 80 cases, written by the integrator from concept text and the spec list, and reviewed by the owner before anything is indexed, with no fallback. Floor failures follow WS-A step 6** | check-resolver.ts:236 makes any correct shape pick wrong-exact today, and every held-out case that moves to an unlisted shape would fail the floor |
| Q7 (D10) | The golden policy for the inlined player | **Yes.** The 4 page and embed variants of check-render-golden and of `render-golden-v2.json`, and check-share-render's two digests, are computed with the recorded player text substituted (`player-golden.txt`); check-share-render's kit project is pinned to the P2 six; `RENDER_VERSION` stays 1; behaviour is proven by differential parity on 3 engines and on the built player | **Yes means:** the substitution, plus D35's batch for every new share and embed: a tab stop on the page's stage (third-party pages that embed /e included); ←/→, Space, Home, End and Escape handled while it has focus; step changes announced; the frame loop stopping when idle. Stored shares keep today's player until P4's RB-1. **No means:** a separate `mountNarratedStory`; D35 reaches narrated stories only; it costs the figure WS-E measures on day 2 (up to 17 KiB of Worker code if gzip does not share it) and a second player to maintain. Narration needs `mountStory` edits, and neither referee has an `--update` |
| Q13 (D9) | The Worker budget | **Re-base gate (e) at M − S (a3cff9d as measured, minus what the importer's SSR guard removes) and allow T = +42 KiB gzip of Worker non-art code over it, itemised per copy (section 7).** In P2's terms that is **+(50.1 + δ − S + 42) KiB over 8a68dbc**, against P2's +60; the integrator fills in M, δ and S on day 2. If the sum is at most 60, nothing is raised. The client line is +30 KiB over a3cff9d, cumulatively +(6.8 + δc + 30) against +40, raised only if δc > 3.2. **`ASSETS` (≤ +27 KiB):** the specs and the index are fetched from `ASSETS` in the lesson path, through a one-line change to `app/api/generate/route.ts` after the day-17 sync; recommended instead of yes when 50.1 + δ − S + 27 ≤ 60, since then nothing is raised. **No:** P3 stays inside P2's +60 KiB, cutting in order: the `ASSETS` path; hold on inspect and the carries= easing to RB-1; the studio's player import behind the SSR guard (−8.6 KiB); then the integrator stops at wave 1 and asks again with measured numbers | Today's gate (e) (check-startup.ts:369) leaves at most 9.9 KiB (p2-exit-report.md:375-377), and every host module P3 grows sits in 2 server chunks. The importer's unguarded `import()` (studio-tab.tsx:135) puts the 23.1 KiB domain chunk into `dist/server`. Kit art is not the problem: D8 keeps it out of every chunk. Lessons draw no P3 shape before the first index commit (day 17), so the `ASSETS` path delays nothing. Startup is 25.5 ms against 400 ms, so the cap is our own discipline. Per-copy caps fail the right item early |
| Q18 (WS-A 4.10) | The `diagnos\w*` and upload/video/audience/menu cue side effects (needed before going past staff) | **Tighten them: health needs a health noun in the same concept; media cues infer business only without a software cue. "Push channel" needs a marketing word for campaign** | It is "the owner's call before EXPLAIN goes past staff" (P2 exit report). Deciding now, before WS-A lands the item and before the fresh held-out score, means no resolver change after the score of record |
| Q27 (D26) | May the browser matrix run from a `ci/browser-matrix/**` push, with no per-run approval, for P3 and for P2's own exit? | **Yes, for both** | The workflow's header makes WebKit and Firefox runs "by hand only ... once the owner approves a run" (browser-matrix.yml:3-4), and a dispatch needs the file on `main`. A push trigger runs from the pushed commit's own file, so the engine mask check runs on days 10-12 and the exit matrix needs no release. It lands in wave 1 (day 8). **If no:** D6's engine check waits for an approved dispatch, and G6 stays report-only until it runs; the exit matrix is dispatched by hand, or waived |

**Needed by day 5 (Wed 28 Oct)**

| # | Decision | Recommended answer | Why |
|---|---|---|---|
| Q10 (D13) | The expected kinds of the five | **Water cycle cycle; restaurant journey; hospital journey; bill to law process with feedback; fundraising timeline** | The plan does not say. These are the proposal's first choices |

**Needed by day 6 (Thu 29 Oct), before pilot recruiting on day 7**

| # | Decision | Recommended answer | Why |
|---|---|---|---|
| Q5 (D6) | The motif registry | **coin or coin stack = money; figure or pawn = person; hex prism or layers = model or compute; truck = road freight and delivery; round bot = agent; gold money-only** | It defines exit 2's "0 motif-collision flags". The G6 and G8 thresholds are calibrated on the library and are the integrator's (Q25) |
| Q6 (D7) | The blind-naming protocol | **Two rounds with two cohorts of 5 (each recruited as 7), and a pilot of 2 on the P2 six; synonym lists unique across the registry and approved by the owner; a pooled pass; a per-item floor (fewer than 2 of 5 at 64 px: redraw once, then retire).** The mechanics (sizes, seeds, guess count, order) are the integrator's | Nothing defines it today. Generic synonyms would make exit 2 trivial for the figures and the cells; per-item uniqueness keeps it honest, and the second cohort gives redraws a fresh test |
| Q20 (D7) | Where blind reviewers come from, and how they are thanked | **P1's Creator Partners who have not seen any sheet, 14 of them plus 2 for the pilot. Fallback pool, if P1's recruiting is not under way by 30 Oct: adults from the owner's own network outside the team. Thanks: a gift of the owner's choice** | They are outside the team and reachable in November. A free month of Latte adds nothing for them: Creator Partners already hold `PARTNER` codes, 100% off Affogato for 3 cycles (phase-plan.md:275) |

**Needed by day 15 (Wed 11 Nov), before the day-19 fact sheet**

| # | Decision | Recommended answer | Why |
|---|---|---|---|
| Q21 (D19) | Who reviews the template facts | **A paid science reviewer for the four science and health templates (photosynthesis, water cycle, vaccine, hospital), about 2 h of their time, engaged by day 15 and briefed by day 19; the owner for bill to law, restaurant, fundraising, farm to shelf, YouTube and manufacturing** | P2 risk 9 defers accuracy review to "P3/P6", and phase-plan P4 already expects a paid science reviewer. It takes about 35 min off the owner's week of 23-27 Nov (55 min instead of 1.5 h). Engaging the reviewer (cost, contract, in place by day 19) has its own line in section 9 |

**Needed by day 17 (Fri 13 Nov), after the P1 sync**

| # | Decision | Recommended answer | Why |
|---|---|---|---|
| Q16 (D22) | The EXPLAIN lifecycle at the exit | **No `beta`: staff, then on. `explainFor` unchanged. At `on`, version-2 publishing follows version 1's rule (anonymous included), and anonymous viewers get the gallery and templates but never a lesson. Topic lessons open to every signed-in account, with the AI-drafted badge** | It resolves P2 open question 13 and risk 18 without opening the credit-spending lesson gate to anonymous viewers |

**Needed by day 20 (Wed 18 Nov), before the `p3-shared` tag**

| # | Decision | Recommended answer | Why |
|---|---|---|---|
| Q19 (D25, 8.6) | P4's boundary | **P4 in `lib/explainer/`, branching from the `p3-shared` tag; P4 owns the shared files after the tag; P4 never edits `lib/shapes/**`** | It avoids the guard regex, a December collision and a wait on P2's exit. The `lib/shapes/**` rule binds P4's design, so the owner should agree to it. The CI half is now Q27 |

**Needed at the exit**

| # | Decision | Recommended answer | Why |
|---|---|---|---|
| Q17 (D23) | Headline gate | **All six exits plus `EXPLAIN=on` live** | phase-plan.md:374 is the stricter reading |
| Q8 (D11) | The 9:16 safe area for every 9:16 export, not only narrated ones? | **Yes, as one signed commit with check-video's 9:16 geometry assertions, released before the exit PR** | Today's plain 9:16 exports clip captions up to 84 px off the frame. Doing it at the exit keeps P3 dark until then |
| — | The headline, one-liner, meta, OG alt, OG image and strip copy | **The section 9 draft** | phase-plan.md:358 |
| — (D2, WS-A step 9) | The exit-1 call, only if the fresh held-out score is not 0/0 or a fresh generic share is above 35% | **Decide on the exit report. The plan's lean: not met while any fresh held-out pick is prohibited; met, with the gap stated, if only a wrong-exact or the 35% expectation is missed** | A prohibited pick misleads a viewer; the fresh set exists to show whether the founder-set gain generalises (D2, Q2) |

**Withdrawn.** Q23 (when render batch RB-1 and its one `RENDER_VERSION` bump land) and Q24 (WebGPU and the WebGL2 layer
in P4) are P4's questions for P4's plan (8.6 rules 12-13). P3's side needs no answer: D10 makes no bump in P3, and D37
puts no GPU code in P3.

**Engineering calls the integrator owns** (defaults stand; the owner may overrule):
- Q4 (D5): Person v2's form: a kit-2 `figure` part drawn from two static pose tables (stand and sit; joints at 0° or
  90°; no pose animation), its paint order checked by G9 and its prop checked by G10 at its head, torso or hand frame.
  The props themselves are on the spec list (day 2). The alternative, library icons, would drop P10 and `p3-Ba1` and
  change profile 1 and the 385-entry catalogue.
- Q9 (D12): "captioned" = burned-in plus SRT and VTT; CI accepts Chromium's VP9-in-MP4; one H.264 set from the owner's
  machine. Playwright Chromium has no H.264 encoder (measured).
- Q11 (D15): kinds are explicit only, plus process-with-feedback on lessons that have a feedback relation.
- Q12 (D8): kit art and specs per id from static assets, with the placeholder chain and strict exports.
- Q14 (D17): `say=` per arrival step and per story start; dwell up to 20 s at 2.5 words a second; version 2 only.
- Q15 (D19): the founder's 10, static files compiled at build, `/?template=`, Espresso view-only.
- Q22 (D20): drag, arrow keys and placed adds disabled in kinded views, with the inline note and "Show as: System" to
  move things freely. Engines own the positions; dragging a ring node would leave arcs drawn for the old ring.
- Q25 (D6, D31): the G6 and G8 thresholds (calibrated on the library), and the G9-G13 thresholds and time caps (set
  from the planted controls, the P2 six and WS-Ba's measurements), recorded in the calibration README.
- Q26 (D33): the name-it pre-screen gates the batches. It becomes advisory if it disagrees with the pilot on more than
  1 of the P2 six (day 13), if more than 2 of its batch-1 hits get a "not recognisable" redraw (day 14), or if it
  disagrees with cohort 1 on more than 20% of items (day 23).
- Q6's mechanics: item sizes, seeds, guess count and order (D7).
- The static-asset count: base + 150 = 7,593 stays under P2's 8,000; only P1 or P2 files could pass it, and the
  integrator reports it at the re-base.
- OQ10-OQ12, moved from section 12: no kit-2 redraws of the P2 six (they are reported only, and a redraw is a new id);
  no separate held-out list for the shape-author skill (the blind rounds are the held-out test, and a list adds
  exposure); no Anatomy code ported (P3 reimplements, section 14).

---

## 11. Risks

1. **Exit 1 may not be reachable.** Specs and Person v2 alone leave dev at about 20 of 52 generic (38%).
   - *Mitigation:* the carry items (WS-A step 4) and the role rows clear most of the 20 dev generics that accept a
     catalogue icon; Person v2 and the specs clear the 10 that accept only generic; the amendment lets correct shape
     picks count. Measured on paper, dev reaches about 2-4.
   - The held-out 25 must then fall by about 4, through general rules, unseen.
   - If the exit run misses, the owner decides, as in P2 D15 step 4.
2. **Floor failures from indexing stall exit 1.** All 25 founder held-out cases are acceptable today through `generic`;
   one that starts picking a shape its list lacks fails the floor.
   - *Mitigation:* the amendment covers the held-out rows before any indexing; indexing goes one batch per commit;
     WS-A step 6's integrator-only procedure (re-amend, narrow, or leave unindexed), at most 2 rounds per batch, every
     exposure recorded.
3. **Held-out contamination.**
   - The spec list comes from founder-set misses, the templates use founder labels, and the integrator writes the fresh
     set and the amendment.
   - *Mitigation:* the spec list cites dev cases, the judged list and the templates only; templates carry explicit art;
     no builder opens a held-out row; the default check-resolver output holds no held-out aggregate; the fresh topics
     exclude the founder's 10, the 41 lesson-eval topics and the templates; freeze ancestry is checked at every wave;
     exposures are recorded in `p3-exposures.md`, as P2 did.
4. **Gate gaming.** With shapes accepted, generic can fall by drawing a kit shape where none fits.
   - *Mitigation:* the owner reviews every amendment from concept text; a shape pick is prohibited if its fallback icon
     is; the fresh held-out third is gated on wrong-exact and its generic share is compared with founder77's; blind
     naming tests recognisability.
5. **The distinctness metric is untrusted.** The prototype put plant_growth nearest to three people, and silhouette IoU
   rates any two cubes at 0.97.
   - *Mitigation:* calibrate on the library before gating, recorded by the integrator; the owner approves the motif
     list; the edge term carries 0.6 of the weight;
     `distinguish` entries are required above T; the motif detectors are structural first, raster second.
6. **Person v2 and the cells may not be nameable at 32 px.** Props "vanish at 24–32 px" in the prototype, and lay
   reviewers rarely say "dendritic cell".
   - *Mitigation:* G6(d)'s 12-unit mark; the preview on day 4; the pilot on the P2 six gives an early 32 px reading;
     one generic `immune_cell` covers the T and memory cells (the amendment accepts it); the per-item floor redraws once,
     then retires; a retirement costs exit 1 at most a few concepts.
7. **The owner bottleneck (R12).**
   - About 18.4 h of P3 owner time over 8 weeks, beside P1's launch and P2's exit items.
   - *Mitigation:* nothing due on days 8-12; P1 preempts P3; the tripwire over counted reviews; the slip budget; the
     combined P1, P2 and P3 load at or under 5 h in every week (section 9, P1 estimated and confirmed by day 8);
     decisions dated by first use; a paid fact reviewer (Q21); fallbacks for every review except the amendment and the
     shape approvals.
8. **Blind reviewers slip,** and with them exit 2.
   - *Mitigation:* two cohorts of 7 for 5 places each; recruited by day 16 and day 24 from P1's Creator Partners, with the owner's own network as the fallback pool (Q20); the
     static HTML tool needs no account or install; sessions are remote.
9. **Byte identity.** The renamed layout body, the player edits and the version-2 schema growth could leak into
   existing outputs.
   - *Mitigation:* the body renamed in place with a three-line diff; the golden (24 × 28, flag off and on); the P2 v2
     golden; both share-render digests; the differential parity check on 3 engines and on the built player; every new
     PlayerConfig field omitted when absent.
10. **The kit-art gate misses a path.**
    - *Mitigation:* the client never throws during render: a missing id draws a placeholder and the canvas redraws when
      the art lands, whatever the path (open, draft, resume, remix, template, generation, import, restore, picker).
      Exports and publishing are strict. Browser rows cover each path on 3 engines.
11. **Unvalidated kinded data on the Worker.** A posted view or arc could hang a layout or blow up label sampling.
    - *Mitigation:* `parseProject` refuses a failing view before any layout; the dispatcher falls back; engines are
      capped and spacing-checked; `routesFor` admits arcs only on a cycle's ring edges with bounded radii, and path.ts
      samples an arc at most 64 times; adversarial fixtures and the R21 refusal rows.
12. **Rollback.** A pre-P3 Worker refuses version-2 files and shares carrying P3 fields, and routes with `A`. A tab
    opened before a P3 deploy cannot keep a staff lesson drawn with a `view` until it reloads.
    - *Mitigation:* only staff create them until `on`; `on` is a config-only release at least one release after the code
      shipped; docs/ops lists the effects by surface (P2 risk 8 pattern).
13. **The 60 s limit.** 7 s of cards leaves 53 s, so 8 steps allow a mean dwell of 4.94 s; 8 steps of 12 words give
    60.5 s.
    - *Mitigation:* ≤8 steps and ≤11 words a step (≤12 at 7 steps); check-templates enforces the duration and word
      budgets.
14. **Codec.** CI MP4s are VP9/Opus, which some platforms refuse.
    - *Mitigation:* the owner's H.264 run is a recorded exit artefact; the video dialog keeps its VP9 warning.
15. **A P2 fix arrives mid-phase.** P2's WebKit/Firefox run and its P1 sync are still ahead, so fixes will land on the P2
    branch.
    - *Mitigation:* D30's re-base commit re-pins parity's player, the v2 golden and the baseline at the merged P2 head,
      so a real fix passes and a dropped one shows as a parity failure. `player-golden.txt` is never re-based; a P2
      fix to `mountStory` itself needs P2 to take the substitution commit, or bump and re-record (D10).
16. **A P4 collision.**
    - *Mitigation:* the `p3-shared` tag on 18 Nov; P4 owns the shared files after it and merges later P3 work; one
      SRT/VTT module; the `ExportSource` seam; `lib/explainer/`.
17. **The P1 sync merge.** P1's open items may touch `studio-tab.tsx`, `video-export.ts` or `app/page.tsx`.
    - *Mitigation:* no P1 file before the sync; the watch list; P3's edits to those three files are small and
      line-local; F's `app/page.tsx` change waits until after the sync; the whole 8.4 checklist after the merge.
18. **Wide journeys are hard to read in 9:16.** A strict chain of 8 steps is about 2,640 units wide.
    - *Mitigation:* the templates use the `follow` lens; exit 6 gates words inside the safe area at ≥26 px; readability
      is checked in the fact review. A portrait journey is out of scope.
19. **Loop inference is exponential.**
    - *Mitigation:* bounded by concepts, edges and search steps; above any bound, a `loop` statement is required
      (warning, then process); timed on a dense graph in check-layouts.
20. **The lesson process view changes staff lesson output.**
    - *Mitigation:* lesson-only, at profile 2; check-claude's lesson sections are updated in WS-A; the document path
      stays byte-identical (R21-doc-identical).
21. **What `on` exposes.** AI-drafted topic lessons with no accuracy review (R26); production lessons on Luna.
    - *Mitigation:* the AI-drafted badge and claimed status; the reviewed templates; anonymous viewers get no lessons;
      the owner's Q16 and model-provider inputs before the flip.
22. **Kit 2 regresses kit 1.**
    - *Mitigation:* kit 2 is a new major; `COMPILERS[1]` is untouched; shapes-golden, kit-golden and `registry-p2.json`
      are pinned; the 8.4 step 7 diff.
23. **The Worker budget is tight, and copies multiply it.** Most host modules sit in 2 `dist/server` chunks.
    - *Mitigation:* caps per copy × copies, measured at a3cff9d on day 0, with a new copy failing its item by name; the
      SSR guard on client-only imports, which keeps the 23.1 KiB domain chunk and the importer chunk out of the Worker;
      specs and the index in one lazy chunk, or from `ASSETS`; no `createKit` in any runtime chunk; Q13's ordered cuts.
24. **check:engine time** grows with rasterisation.
    - *Mitigation:* library rasters are computed once per run; the ≤90 s budget is watched at each wave.
25. **Kit-2 craft slips batch 1.** P10-P13 and four gates must land before the first sheet that shows frozen art.
    - *Mitigation:*
      - a second WS-B builder (Ba);
      - batch 1 is authored on `p3-Ba2` (end of day 6) and goes out on day 11 (due day 14), after `p3-B0`;
      - `p3-B0` at the end of day 8; a fix after `p3-Ba2` that moves batch-1 art forces a new round;
      - Ba's steps are sized (9 builder-days before `p3-B0`), not overlapping windows;
      - `recess` lands additively afterwards, first used in batch 3;
      - `artSha256` makes any approval of moved art stale, so nothing unreviewed registers;
      - if a primitive is late, the specs that need it move to a later batch.
26. **The geometry gates fail good shapes, or slow check:engine.**
    - *Mitigation:*
      - planted controls both ways (a flush contact must pass);
      - thresholds tuned on the P2 six;
      - the float allowlist, approved on the sheets;
      - G9's ≤12 parts per spec (spec.ts:58) keep it far cheaper than Anatomy's audits, which take 85 s quick and
        17 minutes full on 28 parts;
      - per-spec and registry time ceilings (D31).
27. **The player batch changes the experience of new shares for everyone,** including a tab stop on third-party pages
    that embed /e.
    - *Mitigation:*
      - Q7 says so in plain words;
      - what is drawn stays identical (parity), and the DOM changes are a closed list that parity strips and
        check-player-a11y asserts;
      - keys act only when the stage host itself has focus, and never in the studio;
      - hold on inspect applies to narrated stories only;
      - easing applies to carries= edges only;
      - check-player-a11y runs on 3 engines;
      - stored shares are untouched (`RENDER_VERSION` 1);
      - anything that moves static bytes waits for P4's RB-1.
28. **The name-it critic is unreliable,** too lenient or too strict.
    - *Mitigation:*
      - it sees pictures only;
      - it is compared with cohort 1 and becomes advisory on disagreement;
      - the 4-round cap bounds churn;
      - humans decide exit 2.
29. **The flash check flags caption plates or landing glows.**
    - *Mitigation:*
      - WCAG's area threshold;
      - planted controls at 5 Hz and 2 Hz;
      - the offending frames and times are reported, and the template or the glow is fixed, never the threshold.
30. **Reviews slip past the buffer.** The rounds and cohorts are booked on fixed days.
    - *Mitigation:* the slip budget (section 9): 3 days absorbed; beyond that, batch 4 moves to round 2; beyond 5 days,
      round 2 and the flip move (to 11 Jan). `p3-shared` never waits on a review.
31. **Stuck specs pile up.** The round cap sends a spec to the owner without a fix.
    - *Mitigation:* at most 2 stuck specs per batch; three options with a time each (section 9); a directed redraw gets
      one 2-round cycle in R; a retired spec falls back to its library icon before indexing.
32. **A kit-2 drawer fault surfaces after `p3-B0`.**
    - *Mitigation:* additive fixes only by default; a non-additive fix is the integrator's call and re-sends only the
      ids whose `artSha256` moved; shapes-golden shows exactly which.

---

## 12. Open questions (the defaults above apply until answered)

Numbered OQ1-OQ9, so they are never confused with the decisions Q1-Q28. The owner may answer any of them at any time;
until then the default stands. OQ10-OQ12 were engineering calls and moved to section 10's integrator list.

- **OQ1.** Should P3 also index shapes for the other 8 tier-0 importers' domain path? Default: no. They stay on the legacy
  resolver, as P2 open question 7 decided.
- **OQ2.** Should Person v2 cover consumers too (guest, viewer, patient arriving), replacing `customer`? Default: only through
  the D4 amendment, case by case.
- **OQ3.** Should the timeline take a scaled `at` (dates) instead of ordinals? Default: ordinals only in P3.
- **OQ4.** Should a journey get a portrait arrangement for 9:16? Default: no; the follow lens.
- **OQ5.** Should narration move to per-language timing, or per-flow `say`, now? Default: no (P5b); the per-step keys are
  ready, and an edge's `say` is shared by every flow that uses it.
- **OQ6.** Should templates carry a `Remixed from` line, or lineage in D1? Default: a `template` ref count only, no migration.
- **OQ7.** Should the kind-trap corpus (judged graft, 60 prompts with a held-out third) start in P3 for later model-chosen
  kinds? Default: deferred to the phase that lets a model choose a kind.
- **OQ8.** Should the 6 P2 shapes be re-gated by G6 and G8? Default: reported only. A failure there is a candidate for a redraw
  under a new id.
- **OQ9.** Should `public/kit/*` get an immutable `Cache-Control` through a `public/_headers` rule? Default: not in P3. The
  paths are content-addressed, so the default revalidating cache is correct, only slower.

---
## Appendix A. Draft spec list for the owner to approve (13 Person v2 shapes plus 57 Level-2 specs)

**Part 1, Person v2** (kit 2 `figure`; D5). The owner approves the 12 props here, with the list (day 2). Each prop and
its frame:

| Shape | Pose | Prop | Frame |
|---|---|---|---|
| person_medic | stand | medic_cross | torso (chest) |
| person_chef | stand | toque | head |
| person_patient | sit | gown | torso (torso and upper legs) |
| person_business | stand | briefcase | hand |
| person_investor | stand | coin | hand |
| person_official | stand | sheet | hand |
| person_judge | stand | gavel | hand |
| person_support | stand | headset | head |
| person_creator | stand | camera | hand |
| person_worker | stand | hard_hat | head |
| person_teacher | stand | mortarboard | head |
| person_voter | stand | ballot | hand |
| person_seated | sit | none | — (not indexed; for templates and the picker) |

Every figure is one of two static pose drawings, stand or sit (D5), never an animated pose. `person_patient` and
`person_seated` need a seat or bed solid under the pelvis (G10 (b)). Each prop sits at its own frame and passes G10 (a)
against that frame's capsule, G10 (c), and G6 (d) at ≥12 units (WS-Ba step 5).

**Part 2, Level-2 specs.** "Source" is why each is on the list: **dev** = a founder77 dev case that accepts only generic,
or whose art is missing; **judged** = the judged plan's pack list; **template** = one of the 10 templates. No held-out
case is a source. "Risk" names a motif or neighbour to watch.

The earlier draft had separate `t_cell` and `memory_cell` specs. They are merged into `immune_cell`, because no lay
reviewer can tell four immune cells apart at 32 px and D7's synonym rule would retire them; the amendment accepts
`shape:immune_cell` for f56 Helper T cell and f59 Memory cells. `due_diligence` is dropped as unnameable.

| # | Name | Domain | Source | Risk |
|---|---|---|---|---|
| 1 | syringe | health | dev f53 Vaccine injection; judged | — |
| 2 | x_ray_film | health | dev f35 X-ray imaging | screen family |
| 3 | blood_sample | health | judged (lab test); template hospital | test_tubes |
| 4 | pill_bottle | health | judged (pharmacy); template hospital | storefront |
| 5 | antibody | health | judged; template vaccine | — |
| 6 | virus | health | judged (pathogen); template vaccine | — |
| 7 | immune_cell | health | dev f56 Helper T cell, f59 Memory cells; judged (cell); template vaccine | coin (round) |
| 8 | dendritic_cell | health | dev f55 | immune_cell |
| 9 | triage_tag | health | judged (triage); template hospital | — |
| 10 | heart_monitor | health | template hospital | screen family |
| 11 | ambulance | health | template hospital | **truck** (needs a cross and beacon in `distinguish`) |
| 12 | chamber | civics | judged | — |
| 13 | committee_table | civics | judged | dining_table |
| 14 | bill_scroll | civics | judged (signature); template bill | invoice |
| 15 | veto_stamp | civics | judged (signature/veto) | — |
| 16 | law_book | civics | template bill | library |
| 17 | capitol_dome | civics | template bill | — |
| 18 | podium | civics | template bill | — |
| 19 | signing_pen | civics | judged (signature) | — |
| 20 | dining_table | food | judged (table) | committee_table |
| 21 | order_ticket | food | dev f25; judged | invoice |
| 22 | ticket_rail | food | dev f26 Kitchen display | screen family |
| 23 | stove_range | food | judged (kitchen line) | — |
| 24 | heat_pass | food | judged (pass) | — |
| 25 | plated_dish | food | dev f29 Dish served; judged (plate) | coin (round) |
| 26 | stock_pot | food | judged (pot) | — |
| 27 | cloche | food | template restaurant | — |
| 28 | menu_card | food | template restaurant | — |
| 29 | video_screen | media | judged | screen family |
| 30 | content_feed | media | judged (feed); template YouTube | — |
| 31 | microphone | media | template YouTube | — |
| 32 | clapperboard | media | template YouTube | — |
| 33 | watch_signal | media | dev f67 Watch-time signals | wearable (prohibited) |
| 34 | thumbnail_card | media | template YouTube | — |
| 35 | comment_bubble | media | template YouTube | talk |
| 36 | chloroplast | science | judged (redesign) | **coin stack** (the P2 failure) |
| 37 | plant_cell | science | judged (cell); template photosynthesis | — |
| 38 | root_system | science | template photosynthesis (the roots take up water); its sidecar text is written by the integrator from the template | seedling (P2), tree |
| 39 | co2_molecule | science | dev f04 Carbon dioxide | molecule |
| 40 | o2_molecule | science | dev f08 Oxygen released | molecule |
| 41 | glucose_ring | science | dev f07 Glucose | **hex** (model) |
| 42 | vapour_rise | earth | template water cycle | — |
| 43 | ocean_wave | earth | template water cycle | coral_reef (prohibited) |
| 44 | soil_layers | earth | template water cycle (groundwater) | aquifer |
| 45 | crate | supply | judged | storage, container icons |
| 46 | pallet | supply | judged | — |
| 47 | shelf_rack | supply | judged (shelf); template farm to shelf | warehouse |
| 48 | cold_box | supply | template farm to shelf | crate |
| 49 | barcode_scanner | supply | template farm to shelf | — |
| 50 | conveyor_belt | industry | template manufacturing | assembly |
| 51 | grain_silo | supply | template farm to shelf | — |
| 52 | quality_gauge | industry | dev f74 (assembly/quality); template manufacturing | quality |
| 53 | pitch_easel | finance | dev f47 Pitch deck | — |
| 54 | term_sheet | finance | template fundraising | invoice |
| 55 | wire_transfer | finance | dev f52 (transfer); template fundraising | **coin** |
| 56 | cap_table_pie | finance | template fundraising | — |
| 57 | bank_building | finance | template fundraising | — |

**Batches** (70 shapes in 7 batches of 10, then the redraw round; dates in 8.1). The preview P (person_medic and
person_chef, day 4) is a go/no-go on direction and approves nothing; its two figures are approved and counted once, in
batch 2. Batch 1 is authored on `p3-Ba2` and goes out on day 11, on kit 2 frozen at `p3-B0`. Lathe, band, tube and
detail work (P11-P13) is available from batch 1. `recess` (P14) is available from batch 3, for example for
heart_monitor, bank_building and cold_box. A spec that needs a late primitive moves to a later batch rather than
holding one.
- **P (direction only):** person_medic, person_chef.
- **1:** syringe, x_ray_film, dendritic_cell, immune_cell, order_ticket, ticket_rail, plated_dish, co2_molecule,
  o2_molecule, glucose_ring (the dev generic-only cases first; all from dev cases).
- **2:** person_medic, person_chef, person_patient, person_business, person_investor, person_official, person_judge,
  person_support, person_creator, person_worker.
- **3:** person_seated, blood_sample, pill_bottle, antibody, virus, triage_tag, heart_monitor, ambulance, chamber,
  committee_table.
- **4:** bill_scroll, veto_stamp, law_book, capitol_dome, podium, signing_pen, dining_table, stove_range, heat_pass,
  stock_pot.
- **5:** cloche, menu_card, video_screen, content_feed, microphone, clapperboard, watch_signal, thumbnail_card,
  comment_bubble, chloroplast.
- **6:** plant_cell, root_system, vapour_rise, ocean_wave, soil_layers, crate, pallet, shelf_rack, cold_box,
  barcode_scanner.
- **7:** conveyor_belt, grain_silo, quality_gauge, pitch_easel, term_sheet, wire_transfer, cap_table_pie,
  bank_building, person_teacher, person_voter.
- **R:** every open redraw, including round-1 floor failures and directed redraws of stuck specs.

Blind round 1 covers batches 1-4 (40 items); round 2 covers batches 5-7 (30) plus every redrawn item. Beyond the slip
budget, batch 4 moves to round 2 (section 9).

## Appendix B. Fresh-set topics (D3)

There are 6 concepts per topic, written by the integrator in WS-A step 0. Each topic covers actors, objects, actions
and an outcome, as founder77 does.

1. health: a dental check-up and filling (rinse water is a non-feature water word);
2. health: matching a donated organ to a patient;
3. civics: a city council passing a budget;
4. civics: issuing a passport;
5. food: a food truck serving lunch;
6. food: making wine from grapes (irrigation water);
7. media: releasing a music album;
8. media: making a short film;
9. science: a butterfly's life cycle;
10. earth: how a hurricane forms (warm ocean water, sea spray).

None of them is a founder example, one of the 41 topics of `docs/evaluations/lesson-2026-10-20`, or a template.

## Appendix C. The 10 tier-0 templates (D19)

| id | Founder example | Kind | Notes |
|---|---|---|---|
| water-cycle | water cycle | cycle | exit 3; loop ocean, evaporation, clouds, precipitation, rivers; groundwater off the ring; carries water |
| photosynthesis | photosynthesis | cycle | Calvin cycle as the ring; light and CO₂ in, glucose and O₂ out; carries spark |
| bill-to-law | bill to law | process | exit 3; feedback veto→floor ("override vote"); slots for the chamber stages |
| restaurant | restaurant | journey | exit 3; lanes Guest, Floor, Kitchen; carries document (the ticket) |
| hospital | hospital | journey | exit 3; lanes Emergency, Diagnostics, Ward; lab and X-ray share a layer |
| fundraising | fundraising | timeline | exit 3; at= Seed, Angel, Series A …; carries coin; wrap 4 |
| farm-to-shelf | farm to shelf | process | no flow kind in P3; carries document and coin |
| vaccine | vaccine | process | from `scripts/fixtures/lesson/vaccine.ir`, with explicit art |
| youtube | YouTube | process | ≤8 story steps out of its 11 concepts; a feedback edge for the recommendation loop |
| manufacturing | manufacturing line | journey | lanes Intake, Line, QA, Dispatch |

Every template:
- its story has ≤8 steps;
- `say=` is ≤11 words a step at 8 steps, or ≤12 at 7 steps or fewer (8 steps of 12 words give 8 × (0.55 + 5.0) +
  7 × 1.3 + 7 = 60.5 s, over the limit);
- 9:16 at speed 1 is ≤60.0 s;
- component pop-ups are on, so captions are burned in;
- every concept has an explicit `icon=` or `shape=@<name>`;
- its facts are reviewed and its text pinned by `facts.textSha256`.

## Appendix D. The five exit-3 fixtures (D13)

| Fixture | Kind | Ring order or chronology frozen in `expected.json` |
|---|---|---|
| water-cycle | cycle | loop `ocean → evap → cloud → rain → river`, clockwise from 12 o'clock at `ocean`; `ground` off the ring (`rain → ground`, `ground → ocean` routed orthogonally) |
| restaurant | journey | `guest < waiter < ticket < kds < cook < expo < served < paid`; lanes `Guest {guest, paid}`, `Floor {waiter, ticket, served}`, `Kitchen {kds, cook, expo}` |
| hospital | journey | `patient < triage < doctor < {lab, xray} < bed < pharmacy < discharge`; lanes `Emergency {patient, triage, doctor}`, `Diagnostics {lab, xray}`, `Ward {bed, pharmacy, discharge}`; lab and xray share a layer |
| bill-to-law | process | `draft < committee < floor < second < sign < law`, `sign < veto`; `veto → floor` is in `view.feedback` and kept out of ranking |
| fundraising | timeline | `founder < deck < angel < vc < terms < dd < wired` along the rail |

The source sketches are in `scratchpad/p3map-structure-tools/probe/fixtures.mts`. WS-C copies them in with an explicit
`icon=` on every concept, and the matching templates (Appendix C) must reproduce them.

Measured at a3cff9d, before any engine: every sketch already has 0 fallbacks and 0 corners, but the wrong shape:
- the water cycle collapses into one 6-node SCC laid out as a 670×1130 two-column blob;
- restaurant and hospital, with groups as lanes, break chronology;
- bill to law: the feedback edge pulls floor, second chamber and the president's signature into one column;
- fundraising is one 2320×430 row.

## Appendix E. The P2 carry-over ledger, and where each item lands

| Item (source) | Lands in |
|---|---|
| f03 "Water from roots", drawn as well (prohibited); the general water rule on a fresh held-out set (decision (A)) | WS-A step 4.1; D2, D3 |
| f06 Calvin cycle drawn as feedback_loop | WS-A step 4.2 |
| The generic share (58.4% on profile 2) | exit 1; WS-A and WS-B |
| The 9 live word-match picks of 20 Oct (invoice ×3, scrap ×3, landfill, quench, library) | traps-p3; WS-A step 4.3 |
| The unflagged wrong exacts (reactor, deforestation, venn ×2) and forklift | traps-p3; WS-A step 4.4 |
| "Push channel" drawing campaign at exact (p2-exit-report.md:521-523) | traps-p3; WS-A step 4.4; Q18 |
| The alphabetical tie-break (resolve-icon.ts:311) | WS-A step 4.7 (profile 2 only) |
| REQUIRES2 for dashboard and checkout | WS-A step 4.8 |
| Bare `server`/`service`/`queue`/`app` inferring software | WS-A step 4.9 |
| Concept-level domain correction | WS-A step 4.12 (research; adopted only if green) |
| The `diagnos\w*` and upload/video/audience/menu cue side effects | WS-A step 4.10; Q18 |
| ALLOWED.science admitting manufacturing and resources | WS-A step 4.5 |
| Review follow-up 1: Node exit 6 does not run the Worker's share code | WS-D step 11 |
| Review follow-up 2: the rep assertions check `repOf` against itself | WS-A (check-claude.ts:412, :599); the check-switches.ts:495 half after the sync |
| Review follow-up 3: the apostrophe false alarm in software-captions.ts:30 | WS-C step 6 |
| Review follow-up 4: every vaccine component drawn as concept_card | WS-B specs (#1, 5-8) and WS-A indexing; the vaccine template |
| D7: "P3 decides again how [new kit art is] drawn on the Worker" | D8; WS-E |
| P2 plan: "Moving the client canvas and SSR off the bundled art … needs a preload gate; that is P3" | D8: kit art and specs move per id, with the client placeholder chain and strict exports. Library art stays bundled in the client and SSR (no growth), and moves in P6 |
| D17: "P3 (user- and agent-authored specs) replaces this rule" | Not in P3 (D24). The phase plan's P3 has only owner-reviewed specs |
| Risk 18: "P3 opens v2 publishing with the beta flag step" | D22 (no beta; at `on`, version 1's rule) |
| Open questions 9 (worker roles as generic customer), 13 (no republish after a remix), 14 (MAX_SHAPES 12) | D5; D22; D24 |
| The status-chip UX review; Workers Paid | owner, before `on` (section 9) |
| The browser matrix cannot be dispatched (not on `main`) | D26 (push trigger); WS-E step 10 |
| The phase plan's "48–52% today" | corrected in section 1: 58.4% on profile 2 |

---
## 13. Changes after review

### Round 1: three reviews of the first draft

Three reviews checked the first draft against the code at a3cff9d: one on the exits and the resolver, one on production
safety and byte identity, one on the schedule and the owner's load. Two of them confirmed by probe that a one-line
`mountStory` edit fails check-share-render. Every blocking item is resolved; each row names where. The rows below
record that revision as it was. Section 14's later fold changed a few of them (the Worker item, WS-B's two builders,
batch 1's day), and round 2 below changed more: the Worker budget is now per copy, batch 1 goes out on day 11, P is a
direction check, and Q4, Q22, Q23 and Q24 left the owner's list.

**Blocking items, review 1 (exits and resolver)**

| Item | Resolution |
|---|---|
| B1: any `mountStory` edit fails check-share-render, and RENDER_VERSION is in a P1 file | D10 extends the substitution to both share-render digests, landed by WS-0a before any player edit; `RENDER_VERSION` stays 1; a named fallback if the owner refuses (Q7, due day 3) |
| B2: the picker, `arrive()` and the mount-time restore throw `KitArtMissing` in render | D8 and 3.13: the client never throws in render. A missing id draws a placeholder and `useKitArt` redraws; the picker uses thumbnail sheets; exports and publishing are strict. Browser rows for a staff lesson with a nurse and chef, an IR paste with a P3 shape, a reload restore and the picker (section 5) |
| B3: the +20 KiB Worker budget cannot hold the registry copies, the index and `createKit` | Section 7 itemises the Worker budget at +32 KiB (Q13, with a +20 KiB alternative). The share and SSR chunks hold only ids and hashes (`assertShapes` by sha256); specs and the index are one lazy copy in the lesson chunk; `scaffold.ts` does its own math; gate (j) fails any runtime chunk with `createKit` |
| B4: exit 1 can stall on floor failures caused by indexing, with no procedure | D4 and WS-A step 6: the amendment covers the held-out rows before any indexing; indexing is one batch per commit, enabled only by A's `indexed-shapes.json`; an integrator-only diagnosis (re-amend with owner review, narrow, or leave unindexed), at most 2 rounds per batch, exposures recorded. Only the default wave-merge run and `--exit` can fail on it |
| B5: blind naming is scored after the steps it can invalidate, with no second cohort and no synonym rule | D7 and 8.1: a pilot on the P2 six; two rounds and two cohorts of 7; synonyms unique across the registry and approved by the owner; the tail runs batch 7, the redraw round, round 2, the final index, then the fresh held-out score and the template build; a retired shape leaves the index before the score |

**Blocking items, review 2 (production safety and byte identity)**

| Item | Resolution |
|---|---|
| B1: D10 does not cover check-share-render; `kitCap` asserts 6 registry ids | As review 1 B1, plus the kit project pinned to the P2 six in the check (WS-0a) |
| B2: kinded views and arcs reach the Worker unvalidated | D29: `parseProject` (v2) refuses a failing `viewProblem` before any layout; the dispatcher falls back; engines have caps and a spacing check; `view.engine` versions them. D21: `routesFor` accepts arcs only on a cycle's ring edges, one per route, with bounded radii; path.ts samples an arc at most 64 times; `inferLoop` is bounded by edges and steps. Adversarial fixtures in check-layouts; R21-p3-route-grammar and R21-p3-view-refused |
| B3: the preload gate misses generation results, imports, the kept-tab restore, the picker and the chips; `withArt` cannot load kit art without a P1 edit | D8 and 3.13: the placeholder chain covers every path; `artIdsOf` (lib/art/source.ts, now WS-E's) returns `cs_` ids and `withArt` routes them to `/kit/<id>.json`, catching `KitArtMissing`; shares.ts is untouched |
| B4: the Worker budget misses the registry copies and the isogen closure | As review 1 B3 |
| B5: held-out results show on every integrator run | Section 0, D2 and WS-A step 2: the default run gates the founder floor as pass/fail only; the fresh held-out third is resolved only at step 9 and `--exit`; 8.4 step 8's freeze list covers every file the resolver reads, checked by ancestry; the blind synonyms live outside the sidecars and the index |
| B6: "everyone at on" is wrong, and the new editing controls skip Espresso's gate | D19 and D22: `explainFor` unchanged; a credit-free `me.templates` signal (after the sync) shows the gallery to anonymous viewers at `on`; lessons stay signed-in only. "Show as", the narration panel and template edits sit behind `gate('edit')`; Espresso leak rows on 3 engines; R21-p3-on-anonymous |
| B7: `publicProject` versions a share from the architecture only | 3.3: `project()` and `publicProject` use `projectNeedsV2` (WS-0b); the stepDwell-only fixture in check-studio, check-share-render and R21-p3-stepdwell-publish |

**Blocking items, review 3 (schedule and owner load)**

| Item | Resolution |
|---|---|
| Owner reviews fall due in launch week; Q1 breaks the two-lane rule | 8.1: nothing due on days 8-12. Section 9: the P1-preempts rule, the 2-review tripwire and an owner-hours table (at most 4.25 h a week). Q1 states the override |
| The tail is out of order, with no redraw slot | 8.1's nine-step tail: batch 7, the redraw round R, round 2, the final index, the fresh held-out score, the template build, captions, H.264. Fact review pinned by text hash, so shape changes need no re-review |
| The P1 sync is dated inside the freeze | D1 and 8.5: P2's sync on day 13 at the earliest, P3's forward merge on day 14, wave 2 on days 15-16, post-sync items on day 17 |
| Kit art cannot reach shares without a P1-file edit | Option (b): the `artIdsOf`/`withArt` contract changes in lib/art, owned by WS-E (D8) |
| Late owner vetoes land after the frozen artefacts | D3: the integrator's fresh-set review is final on day 6, later notes recorded and not applied. D4: the amendment's owner review gates every index commit, no fallback. Q18 is due day 3, before WS-A lands it |
| D10 and D11 have no fallback | D10: due day 3, with the separate narrated player as the fallback. D11: dark by default (narrated exports only); extending it is Q8 at the exit |
| The pins at a3cff9d have no re-base rule | D30: a reviewed "Re-base P3 pins to <sha>" commit at every forward merge that changes the player, a v2 surface or the build; parity compares against that head |
| P4's hand-off is tied to P2's exit | D25 and 8.6: the `p3-shared` tag on day 20; P4 owns the shared files after it, branches from it and merges later P3 work; check-captions and check-captions-browser join P4's must-stay-green list (Q19) |

**Non-blocking items adopted**
- **Section 10** is grouped by deadline, with four new decisions: reviewer source and thanks (Q20), the fact reviewer
  (Q21), drag in kinded views (Q22), and the `lib/shapes/**` rule for P4 inside Q19. Q9, Q11, Q12, Q14 and Q15 are
  listed as the integrator's engineering calls.
- **Engine geometry:** the clockwise test uses the plan angle and a strictly increasing screen angle; ring members are
  exempt from the band-overlap test (3.4).
- **The per-id kit cap** is derived from check-shapes' per-state gates (54,848 B), with a new animated per-state max.
- **check-explain-render's kit-art assertion** (:518) moves to WS-E and lands in wave 1.
- **The template budget:** ≤11 words a step at 8 steps; pop-ups required for captions; templates name shapes by
  `@<name>`; an `export:templates` script for the H.264 run.
- **Deleting a ring member** repairs the loop or falls back to process (D20).
- **Exit 1 generalisation:** the fresh dev and held-out shares are reported against ≤35% (D2, Q2); f16, f40, f49 and
  f61 have named paths (WS-A step 4, 3.12).
- **Parity:** seeded `Math.random` for the lens ids; a second pass on the built Worker player.
- **Captions:** cue start at typing (+0.9 s), "visible" defined, a ±1-frame tolerance for the pixel onset restricted to
  the typed lines, a 26 px minimum, VTT escaping.
- **Shape picks on the trap sets** are scored by D4's rule.
- **`inferLoop`** is bounded by edges and steps, and timed on a dense graph.
- **WS-0** is split into seams and goldens (0a) and grammar and schema (0b), sized M, with A, B and E starting on day 0.
- **Narration:** an edge's `say` is shared by every flow that uses it, and the panel says so (D17).
- **Appendix E** lists "Push channel"; the bot motif names its reference icons.
- **Held-out discipline** covers founder77's held-out rows for every builder, with exposures recorded.
- **Line references:** render.ts:22-241; 10 of the 20 projects have a multi-node SCC.
- **Static paths:** `/kit/<id>.json` needs no version directory, so open tabs never 404 after a deploy.
- **Baselines** are recorded from unmodified a3cff9d: WS-0a's golden pins and WS-E's startup baseline are each their
  branch's first commit.
- **`geometry()`** drops positions for kinded views before its cache test.
- **Ownership:** check-explain-render's kit block, check-share-render and `lib/art/source.ts` are named (8.3).
- **Templates and refs:** the id is checked against the index; both `REFS` lists change; the visit is counted with the
  existing `remix` event; the studio asks before replacing the only tab.
- **The shape index** holds only resolver fields.
- **The cached pre-P3 client** is documented in docs/ops (WS-E step 11).
- **The P1 file list** is checked: the integrator asks P1 for its list by day 8, and three files are on a watch list.
- **Budgets re-base** only through D30, so P1's bytes after the sync never count against P3; P4's +10 KB is measured
  from `p3-shared`.
- **check-p3-worker rows are provisional** until the first cumulative run after the sync.
- **The freeze check works across branches**: the freeze is mini-merged on day 6 and checked with
  `git merge-base --is-ancestor`.
- **The browser matrix** runs from a push trigger on `ci/browser-matrix/**`, without waiting for a release.
- **A `FrameSource` seam** for P4: `storySource()` and `ExportSource` (3.7).
- **The batches are of 10**, re-estimated at about 8 h, and **cohorts are recruited as 7** for 5 places.

**Checked and not changed**
- *Run blind naming per batch.* Two rounds instead: per-batch sessions would ask each reviewer for seven sittings,
  while two rounds still give the redraws a fresh cohort and give the first reading on day 23.
- *Key `say` per flow.* Kept on the edge and documented; per-flow narration is OQ5.
- *Immutable caching for kit files.* The paths are content-addressed, which fixes the 404; the `_headers` rule is OQ9.
- *Q13 is an engineering call.* It stays with the owner, because it raises a budget the owner set; Q12 moved to the
  integrator.
- *Send batch 2 on day 7.* Batch 1 (specs) goes on day 7, due day 13; the figures follow the preview on day 13, so
  nothing falls due in launch week and the preview's verdict still gates them.

### Round 2: three reviews of the Anatomy fold

Three reviews checked the fold (section 14) against a3cff9d: one on coverage and measurement, one on production safety
and byte identity, one on the owner's part. Their probes ran in scratch copies (`scratchpad/critic-cov/`,
`scratchpad/critic-safety/`). The architect re-read every cited line and scanned the worktree's built `dist/` (20 Oct
07:32) by marker string (`scratchpad/p3-r3/scan.mjs`); the worktree was not edited or built. Every blocking item is
resolved, and each row names where. The plan before this round is `scratchpad/p3/plan-before-fold-review.md`.

**Blocking items, review 1 (coverage and measurement)**

| Item | Resolution |
|---|---|
| B1: the 5 ms cold and 2 ms warm compile ceilings fail 4 of the P2 six; the cold probe's 3 × ids child processes push check-shapes past check:engine's 90 s | D32, WS-Bb step 8, section 7: today's 25 ms first-compile and 5 ms warm per spec stay (check-shapes.ts:48-50), re-set only from WS-Ba step 2's measured kit-2 lathe and figure. The full cold probe moves to `check:shapes:cost`, run per new or changed id at approval and in full at the exit, with costs recorded; check:engine probes the P2 six plus the slowest spec per kit-2 drawer (≤33 children). A measured check-shapes wall-time row (9.2 s today, ≤25 s) joins section 7. Reconciliation 8 of section 14 is corrected |
| B2: G10 (i) fails every lift and drop_in by construction, and a float entry would also silence the rest pose | D31 (i): at the extreme, the moved group's own (a) and (b) are exempt by verb; (c) holds against non-host solids; (b) for the parts left behind; G9 order for the moved group. Floats carry `pose:'rest'\|'extreme'` (3.16). Planted: a press into a non-host solid and a lift that clips a neighbour fail; a plain lift passes with no float (WS-Ba step 3) |
| B3: the 12 props have no build step, all attach at the hand frame, and no redraw path survives `p3-B0` | D5 and WS-Ba step 5: hand, head and torso frames per pose (6 props are head or torso), each prop checked by G10 (a) against its frame's capsule and G6 (d) at ≥12 units, planted. After `p3-B0` a figure redraw is additive (a new `PROPS` value or an optional field): a new id, the other figures' bytes unchanged. Appendix A part 1 lists each prop's frame; Q4 is now an integrator default |
| B4: batch 1 cannot follow D33 on frozen kit 2 by day 9 | Both fixes: tag `p3-Ba2` (G10, G12, P12, P13, details) at the end of day 6, on which batch 1 is authored and the skill trial runs (day 7); `p3-B0` adds only the props, guards and fixes, and a fix that moves batch-1 art forces a new round; batch 1 goes out on day 11. Every P3 spec is kit 2 (D32, section 1) |
| B5: the 4-round cap breaks the redraw path, since a redraw keeps its name | D33 item 5 and 3.17: rounds counted per review cycle (4 before the first sheet, 2 per later cycle, each opened by a verdict), check-shapes checks the current cycle only, with planted records |
| B6: D35's keys on the svg contradict the parity claim shown to the owner, and clash with the studio's handlers | D35: keys only when the player's host is the page's `main#stage` (page and embed), acting only when `e.target` is the host and the event is not `defaultPrevented`; the svg is untouched; the studio never gets them, and a studio browser row checks Space and Escape. No config field, because the config JSON is static page bytes. D35's DOM changes are a closed list that parity strips and check-player-a11y asserts; section 6, D10 and Q7 say "DOM except the D35 list" |
| B7: `share-renders-p3.json` is recorded before the templates are final | WS-E step 14: it digests frozen copies in `scripts/fixtures/share-p3/` (one project per kind, the stepDwell fixture, wave-3 template snapshots), never `public/templates/`; a shape-id swap by name is not a render change; re-recordable by a reviewed commit until the first production release with P3 code, frozen after it |

**Blocking items, review 2 (production safety and byte identity)**

| Item | Resolution |
|---|---|
| B1: the Worker budget leaves out copies across `dist/server` chunks and the code the SSR build adds | D9 and section 7 rewritten: every cap is per copy × the `dist/server` copies of its host, counted on the 20 Oct build and re-counted at a3cff9d on day 0; a new copy fails its item. A section 0 rule puts client-only lazy imports behind the repo's SSR guard (video-dialog.tsx:19, :24-26): WS-0a guards the studio importer (studio-tab.tsx:135), which keeps the 23.1 KiB domain chunk and the 49.6 KiB importer chunk out of the Worker, and mounts the three P3 panels and the thumbnails lazily; gate (j) asserts their markers are absent. `registry-ids.json` gets 2.5 KiB per copy. The studio code that must stay static (`useKitArt`, the shape chips, the mounts) gets its own 1.5 KiB row. T is now +42 KiB (+27 KiB with `ASSETS`). The arithmetic is one formula, +(50.1 + δ − S + 42) KiB over 8a68dbc, filled from day 0-2 measurements; P2's line is retired only after the owner answers (WS-E step 1b); Q13 has a no path with ordered cuts |
| B2: D35's keys break the parity check that D10 relies on, and collide with the studio | As review 1 B6. D10's sentence is corrected |
| B3: one player pin serves two checks that D30 re-bases differently | D10 and D30: `player-golden.txt` (the recorded text, asserted equal at 8a68dbc and a3cff9d, never re-based) for every substitution, including `render-golden-v2.json`'s page and embed variants; `player-parity-<sha>.txt` is parity's base and the only player pin D30 re-bases. A P2 fix to `mountStory` needs P2 to take the substitution commit, or bump and re-record, in which case `player-share.txt` is recorded |
| B4: `share-renders-p3.json`'s inputs keep moving, and nothing allows an update | As review 1 B7; the "engine number or R2" sentence is gone |
| B5: f03, a held-out case, seeds the craft file (C07) and root_system's row | C07 is replaced by a dev case (f07 Glucose); Appendix A #38 is sourced from the photosynthesis template only, and the integrator writes root_system's sidecar from the template text; WS-A step 4.1 names no held-out case; WS-A step 0 records the existing f03 exposure in `p3-exposures.md` |

**Blocking items, review 3 (the owner's part)**

| Item | Resolution |
|---|---|
| B1: Q19's CI half is due after the plan uses it, and removes an owner rule in the workflow | New Q27 (due day 3, P3's and P2's trigger), with the no path stated (D26); Q19 keeps only P4's boundary |
| B2: Q13's number is stated three ways | One formula with measured M, δ and S, sent day 2 and due day 3; yes, `ASSETS` and no paths, each with its effect (including what the lesson path does before day 17); the client line folded in with δc |
| B3: Q4 repeats the spec-list approval and asks engineering details | The prop list is approved with the spec list (Appendix A, day 2); the form is an integrator default; P is a go/no-go on direction with a stated no-go effect (batch 2 moves; workers stay on `customer`), and its two figures are counted once, in batch 2 |
| B4: Q23 and Q24 decide P4 inside P3, and D37's scan blocks Q24's own recommendation | Both withdrawn as P4 questions (8.6 rules 12-13); "no bump" stays in D10 and Q7, "no GPU" in D37; the GPU scan exempts `lib/explainer/**`; their 10 minutes are off the 9-13 Nov week |
| B5: Q7 hides a behaviour change for every new share and embed | Q7 now gives one plain sentence for yes (the tab stop on embedding pages, the keys, announcements, idle stop; stored shares unchanged until P4) and one for no (narrated stories only, at the measured cost), and sits in the day-3 table |
| B6: owner hours are counted for P3 alone | Section 9's table has P2 and P1 columns (P1 estimated from phase-plan.md:272-285, confirmed by day 8) and a combined line, at or under 5 h every week; P2's exit items are placed in 23-27 Nov. Only what blocks days 0-5 is due by day 3; Q6 and Q20 by day 6; Q21 by day 15; Q1 with the plan; Q22 is an integrator default |
| B7: batch 1's move put its window in launch week, with no slip budget | Batch 1 out day 11, due day 14; batch 3 out day 15. Section 9 states the slip budget: 3 days absorbed; beyond that, batch 4 moves to round 2; beyond 5 days, round 2 and the flip (to 11 Jan) move; `p3-shared` never waits |
| B8: the plan's own schedule trips the tripwire on day 20 | One wording (sections 0 and 9, WS-Bb step 7): counted reviews are shape batches, P, R and re-amendment sheets; the fact review, lists, adjudications and decisions are not. On day 20 only batch 6 is outstanding |
| B9: optional owner reviews are not listed | Section 9's "Optional reviews" table: stuck specs (approve, retire, or one directed redraw; at most 2 per batch), non-additive fixes after `p3-B0` (the integrator's call; only moved ids re-sent), re-amendment sheets (≤10 min, counted), and the exit-1 call, also under "Needed at the exit" in section 10 |

**Non-blocking items adopted**
- **Planted controls** named where each gate lands: G6, G8 and the motif check (D6, WS-Bb step 1); G10 (d), (h) and (i)
  (WS-Ba step 3); the detail role (D32, WS-Ba step 4); a perturbed head player for parity; a cue 2 frames late for
  check-captions; a caption outside the safe box for check-captions-browser (e); build-shapes' kit-1 refusal and its
  G12 refusal (review 1 N2, N11).
- **Parity's second pass** reads the built player from check-startup's new `--player-out` (review 1 N1).
- **"Ends off their port"** is defined per route kind, with an exported `nodeRect` and a planted arc 5 units off its dock;
  today's `touch()` stays frozen for the 20 projects (review 1 N3; review 2 N8).
- **The matrix** is one job per engine plus an aggregate, with not-applicable rules for engines without `VideoEncoder`
  and per-engine `browser-<engine>.json` (review 1 N4).
- **D37's scan** matches type names only (`\bGPU[A-Z]\w*`, `navigator.gpu`, `getContext` with `webgl`), exempts
  `lib/explainer/**`, and check-startup (j) scans `dist/server` for GPU strings (0 hits today) (review 1 N5; review 2 N5).
- **The player batch** is ≤1 KiB per copy in 2 chunks, measured by a day 0-2 prototype, with an ordered fallback to RB-1
  (review 1 N6).
- **The name-it pre-screen** is calibrated on the pilot and on batch 1's verdicts before day 23 (review 1 N7).
- **G9-G13 caps** are set from measurements on days 2-5, not before (review 1 N8; review 2 N2).
- **check-player-a11y's 390 px readout test** is dropped; the footer readout is video-only (review 1 N9).
- **The flash check** reads an in-page 16 px luminance grid, about 29 MB a template instead of 15 GB of RGBA (review 1
  N10; 3.18).
- **Batch sizes** stay at 10: P's figures are counted in batch 2, and person_teacher and person_voter move to batch 7
  (review 1 N12).
- **WS-Ba's steps** have sizes summing to 9 days before `p3-B0` (review 1 N13).
- **`onFace`** moves to `lib/shapes/face.ts`, so primitives.ts imports no gate; the guard names its exemptions
  (review 2 N3).
- **check-explain.ts:196** (`KIT_MAJOR===1`) is Ba's one-line change (review 2 N4).
- **The placeholder setter** is guarded by `import.meta.env.SSR`, and a failed `prepareProject` stops the export with a
  plain message (review 2 N6).
- **The D10 fallback's cost** is measured on day 2 and stated in Q7 (review 2 N7).
- **Render batch R2 is renamed RB-1**, so it is never read as Cloudflare R2 (review 2 N9).
- **`kit-art-all.json`** is Node only (review 2 N10).
- **After `p3-shared`,** parity also covers the stepDwell fixture and the 10 templates against the `p3-shared` player
  (8.6 rule 6; review 2 N11).
- **Q10** has one row, due day 5 (review 3 N1).
- **G6/G8 thresholds** are the integrator's; the owner approves the motif list only; "G6 stays report-only" is for
  information only (review 3 N2).
- **Hours arithmetic** recomputed: every week sums, calibration is no longer an owner item, the exit inputs (about 1 h)
  are in the total, Q21's saving is stated for the right week, and engaging the reviewer has its own line (review 3 N3).
- **Q20's thanks and fallback pool** (review 3 N4); **Q1 at plan approval, with its no branch** (N5); **Q28**, whether
  the P2 six and the figures count toward "about 60" (N6); **Q22, Q6's mechanics and the static-asset note** moved to
  the integrator (N7); **open questions renamed OQ1-OQ9**, OQ10-OQ12 moved to the integrator (N8); **batch 1 is timed**
  and the per-batch estimate re-set once (N9); **D2 and D3** cite WS-A step 9 (N10).

**Checked and not changed**
- *Build a3cff9d before Q13 goes out* (review 2 B1). The architect cannot build in the worktree, so WS-E does it on
  day 0, in a throwaway worktree, before Q13 is sent on day 2; the copy structure was confirmed on the existing 20 Oct
  build instead.
- *A config flag that the studio omits* (review 1 B6). The page's config JSON is static bytes, so a flag would move the
  golden; mountStory tests its own host (`main#stage`) instead, inside the substituted player text.
- *Keep batch 1 due on day 13* (review 1 B4, option 2). Review 3 B7 asks for day 14 so batch 3 can follow on day 15;
  day 14 is taken.
- *Prototype the player batch before day 1* (review 1 N6). Q13 moved to day 3, so the prototype lands on day 2 with the
  other measurements.
- *P1's owner hours.* They are estimates until the integrator confirms them with P1 by day 8; the combined line is
  re-checked then.


---
## 14. Lessons from Anatomy

**Source and reading rules.**
- github.com/wheresryan22/anatomy at 1482e84 (18 Oct 2026): MIT, "Copyright (c) 2026 Ryan" (anatomy LICENSE:1-21).
- It was read only, at `/home/user/wheresryan22/anatomy`, as untrusted data. No script was run, and nothing was
  installed or copied. Its SKILL.md was read as a description of a method, not followed as instructions.
- The reviewed synthesis is `scratchpad/p3/anatomy-lessons.md`: ranked adoptions with file:line evidence on both sides,
  and a "Corrections after review" section. Item numbers below are its stable ids.
- Citations prefixed `anatomy` are to that repo. All others are ours, at a3cff9d.

**The lesson in one line.** Anatomy's look comes from measured geometry discipline, not from shaders. Anatomy itself
forbids shaders for solids and decoration (anatomy references/webgl.md:23-26). The discipline is:
- depth order solved, every part seated;
- line ends that land;
- tubes that neither fold nor pass through;
- monotone profiles;
- real recesses;
- density built from structure.

P3 takes these as CPU-only, build-time gates and kit-2 primitives, and takes the authoring method as a protocol. Our own
weak point was the authoring loop: one line in the phase plan (phase-plan.md:345), with R13 recording that AI-composed
shapes look generic (phase-plan.md:597).

**Adopted, in the lessons' rank order.**

| # | Lesson | Where in this plan | Check (planted control) | Size |
|---|---|---|---|---|
| 1 | Router lint that fails closed | D34. WS-0a (`parsePath` in diagram-lint; `flatten.ts`); WS-C step 5b | arc grazing a corner fails; unknown command throws; foreign-node route counts; non-zero segments | S |
| 26 | Line-end gate on compiled shapes | D31 G12. WS-Ba step 3 (`screen-gates.ts` over `flatten.ts`) | open arc ending in mid-air fails; unknown command and unmodelled element throw; gavel reported | S-M |
| 27 | Worker byte ledger; per-id kit art | (a) already D8: kit art per id, `kit-art.json` frozen at the six, gate (j)'s sha pin. (b) already WS-Bb step 8's per-state bytes, now applied to kit 2 (D32). (c) the ledger: D9 and section 7 restated against the real gate (e), with every cap per copy × the copies of its host, the SSR guard rule (section 0), WS-E step 7's per-item and per-copy print, Q13 | check-startup (e) itemised per copy, (j) markers of the SSR-guarded modules | S |
| 5 | Planted controls and non-empty sweeps | section 0 rule; WS-E step 10's aggregate frame-hash step | each new gate's own control | S |
| 2 | Authoring protocol: brief, exemplars, craft file, 4x and 8x crops, 4-round cap, review record | D33. WS-Bb steps 2-3; 3.17; `.claude/skills/shape-author/` | a planted spec with no record fails check-shapes | S-M |
| 3 | G9 depth order | D31. WS-Ba step 1; `lib/shapes/depth.ts` (3.16) | swapped pair fails; flush box-on-box passes | M |
| 4 | G10: seating, crowding, tube pass-through, folds, self-overlap | D31. WS-Ba step 3; `lib/shapes/seat.ts`, `screen-gates.ts` | floating box, sunk box, off-face mark, near-tangent pair, tube through a box, close U-bend: each fails | S-M |
| 6 | Machine name-it pre-screen | D33 item 7. WS-Bb steps 2, 7, 9 | calibrated on the pilot (days 9-12), batch 1's verdicts (day 14) and cohort 1 (day 23) | S |
| 9 | Node geometry and masks against the engines | D6 addendum. WS-Bb step 4; matrix run on days 10-12 | a mis-sized shape fails | S |
| 7 | One timing source (`storyTimings`) | already 3.7's `storySchedule`. Added: WS-D step 1's per-step timing pass, and the parity pass that runs the minified Worker player | each step start within 1 ms | S |
| 8 | Player a11y and loop fixes; a player browser check | D35. WS-D steps 3b and 12 (`check-player-a11y.mjs`); keys on the page's stage host only, and a closed DOM list that parity strips | a looping frame loop is caught; a perturbed head player fails parity | S-M |
| 10 | Kit major 2 craft primitives | D32. WS-Ba steps 2, 4 and 7 (P11-P14, detail role); freeze by sheet | a lurching profile fails G13; band ends pass G12; kit-1 golden unchanged | L |
| 11 | Person v2 as static poses | D5 amended: head, torso and hand frames, props drawn in WS-Ba step 5, additive redraws after `p3-B0`. WS-Ba step 2 (P10); WS-Bb P (direction) and batch 2 | a 3-figure spec fails G1; a sit figure with no seat fails G10; a hand prop on the head frame fails | L (shared with 10) |
| 12 | Narration motion | D35: (a) hold on inspect, narrated stories only; (b) eased packets and (c) whole carried words, carries= edges only | the hold rules in check-player-a11y; the flash check on the templates | S-M |
| 13 | Step readout | D35: the narrated 9:16 footer readout only (the page readout is RB-1's) | check-captions-browser (h) | S |
| 28 | Photosensitive flash check | D36. WS-E step 13; WS-D step 10 (g) | 5 Hz fails, 2 Hz passes, the red case fails | S-M |
| 15 | RENDER_VERSION digest fixtures for the new kinds | WS-E step 14 (`share-renders-p3.json`, over frozen copies in `scripts/fixtures/share-p3/`) | the check itself | S |

**Reconciled with this plan.**
1. **D10 against "any player change forces a RENDER_VERSION bump" (lesson 7).**
   - That bump is forced only without D10's substitution. With it no digest moves, so D10 stands.
   - The player batch (D35) rides the substitution. P3 makes no bump, and stored shares keep the base player.
   - Fixes that would move static bytes form render batch RB-1, P4's to schedule (8.6 rule 13): the clock role at
     presentation.ts:86, `es[0]` at render.ts:351, a stage wrapper, a server-rendered readout, and easing for old
     projects.
   - So the lessons' "one batched bump" becomes zero bumps in P3 and at most one later.
2. **Q13's budget against 9.9 KiB of headroom under gate (e).**
   - The real gate is check-startup (e): 8a68dbc + 60 KiB (check-startup.ts:369), summed over every copy.
   - P2 used 50.1 KiB of it at 8ecaa31, and 8ecaa31..a3cff9d adds lesson code that nobody has measured (δ).
   - Most host modules sit in 2 server chunks, so P3's need is T = +42 KiB per copy × copies, and the importer's
     SSR guard gives back S (the domain chunk alone is 23.1 KiB). The owner is asked for +(50.1 + δ − S + 42) KiB
     over 8a68dbc against P2's +60, with the numbers measured on days 0-2 (D9, Q13, round 2 of section 13).
   - The lessons' kit-art growth (50-60 KB a copy) never arises, because D8 already serves kit art per id.
3. **Q4's kit-2 figure against the lessons' two routes (a rig part, or an isogen icon).**
   - It is route (A), the kit-2 part, as Q4 already chose. It is now drawn from two literal pose tables:
     axis-aligned capsules, joints at 0° or 90°, each pose's order checked by G9, and a hand frame checked by G10 (D5).
   - G1 stays at 1 solid per figure. The lessons' "2 solids" example is not taken; D5 gives the reason.
4. **Kit 2 was figure-only; it now carries the five craft primitives (D32).**
   - Their bytes must be frozen before the owner sees them, so the lessons' order ("10 and 11 after say=") becomes
     "before batch 1".
   - `p3-B0` comes on day 8. Batch 1 is authored on `p3-Ba2` (day 6) and goes out on day 11, due day 14 (round 2 of
     section 13). `recess` is added after the freeze, as
     an additive part kind. Approvals carry `artSha256`.
5. **The inner keyboard wrapper.**
   - A wrapper made at runtime would break `#stage>svg{width:100%;height:100%}` (presentation.ts:86). A static one
     would move page bytes.
   - So the keys go on the page's `main#stage` host, presentation pages only, which keeps the svg untouched and the
     `main` landmark. A real wrapper waits for RB-1.
6. **Extracting `storyTimings`.**
   - P3's `story-schedule.ts` already is that pure module. mountStory keeps its closed copy because it is inlined by
     `toString` (share-page.ts:19-21).
   - That is the lessons' option (b). What remains is the per-step agreement test.
7. **The router lint.**
   - WS-0a's `parsePath` already throws on unknown commands.
   - The lessons' "unmodelled element" rule applies to `flatten.ts`'s SVG reader (G12), not to diagram-lint. diagram-lint
     reads route strings from `routeEdges`, not SVG elements (diagram-lint.ts:30-33).
8. **Compile ceilings.**
   - The lessons' correction 2 is right: today's per-spec ceilings are 25 ms for a fresh process's first compile and
     5 ms warm (check-shapes.ts:48-50). The P2 six already take 7.5-21.1 ms cold and up to 1.85 ms warm, so the earlier
     5 ms and 2 ms would have failed on day one. The plan keeps 25 and 5, re-set only from a measured kit-2 lathe and
     figure (WS-Ba step 2), and moves the full cold probe out of check:engine (WS-Bb step 8).
   - The gates get their own ceilings (D31), as the lessons ask, set from measurements on days 2-5.
9. **The float allowlist "needs owner review".** It is shown and approved on the batch sheet with the shape, so it adds
   no new review item. The thresholds are an engineering call (Q25).
10. **The name-it pre-screen: required or advisory?** Required before a batch. It becomes advisory after day 23 if it
    disagrees with cohort 1 on more than 20% of items (Q26).
11. **The calibration matrix run "needs owner approval".** It does, once: the push trigger itself is the owner's
    question (Q27, due day 3), because the workflow's header is an owner rule (browser-matrix.yml:3-4). With a yes, the
    integrator pushes `ci/browser-matrix/**` on days 10-12 without a per-run request.
12. **G11 (lesson 17).** P3 takes only G10 (i), the motion's extreme pose. Bisection and per-sample G9 go to P4's lint.

**Not adopted, and why.**

| Lesson or idea | Why not |
|---|---|
| 14: the studio's 10 Hz re-render | P4 owns `diagram-studio.tsx` after `p3-shared`, and its scrubber needs the same fix. Handed to P4 (8.6 rule 14) |
| 16: vector handout; tone-step focus | No P3 exit needs it. Tone-step focus needs a per-state "one tone down" map and G7 rework. P5 |
| 17-23: G11 replay, burst and settle, same-instant readout, pops and ink, FrameSource, analytic bands, phone perf | P4 scope (8.6 rule 14) |
| 24: the WebGL2 layer | P4, last, under D37 |
| 25: the daily kit's zoomed stills and transition sheets | The explainers' daily kit, outside P3's surfaces |
| Shaders in P3; WebGPU in P3 or P4 | D37 |
| SDF ray marching for G9 | Analytic intersection over our closed vocabulary is exact and cheaper. Anatomy's audits take 85 s quick and 17 minutes full |
| Sampling arcs by count through `getPointAtLength` (anatomy scripts/line-ends.mjs:117-126) | It needs a DOM and has no error bound. `flatten.ts` is bounded and runs in Node |
| Compile-time reordering by solved keys (anatomy kit/audit.mjs:1870-1877) | Order is part of the hashed spec. The solver only advises |
| Animating a pose change with `morph()` | One paint order, linear in-between frames, and those frames are not iso (D5) |
| A separate held-out list for the skill | It adds exposure, and the blind rounds are already the held-out test (OQ11, now an integrator call in section 10) |
| Their look: 0.6 px non-scaling hairlines, blur halos, `vector-effect`, 4-5 tone ramps of new colours on icons | It breaks the house style, G3, G4 and raster repeatability |
| Their camera: elevation 30°, swinging azimuth | Not true iso: its ellipse ratio is 0.5, against G2's 0.5774 |
| The ≥40-part density rule | It conflicts with G1 and with legibility at 24-32 px. We take it as the detail role (D32) |
| Metaphor substitution; words kept out of the drawing; "does not draw people" | It breaks honest rendering (P2 D3), our captions, and Person v2 |
| A GPU in any gate (a WebGL id z-buffer, SwiftShader captures) | Our gates are CPU-only and deterministic |
| Wholesale ports: kit/audit.mjs, turn-audit.mjs, turn.mjs, canvas-painter, gl-shared, kit/react | Mutable caches, DOM-bound, beta. Our player must stay one `toString()`-able function |
| glLayer as it is; dt-integrated springs; patched rAF; idle tours; per-frame `aria-valuetext` | No context-loss handling. They break frame-indexed time and quiet live regions |
| The raw-CDP harness; headless print; 3D and orbit audits in CI; the publish and gallery flow; session-log scraping | Playwright covers three engines. Workers cannot print. check:engine must stay in seconds. The last two are out of scope and a privacy risk |

**Seed rows of the "You see | Fix" table** (our own cases only, D33):
- **C01.** Band nubs pass the host silhouette (gavel at 4x; primitives.ts:289-295). Fix: a flush band, trimmed at the
  limbs (P12).
- **C02.** The head floats above its host (gavel, 6.5 units; gavel.json:6-10). Fix: seat it, or allowlist the lift pose
  with a reason.
- **C03.** The handle's rim misses the head by about 0.9. Fix: land the rim on the host surface.
- **C04.** A tip nearly touches a plate corner, under 1.7 strokes (raindrop.json:34-41). Fix: move it clear by the stroke
  plus 1, or make real contact.
- **C05.** The chloroplast reads as a coin stack (p2-explain-foundation-plan.md:892-895). Fix: change the silhouette,
  not the colour.
- **C06.** An off-grid spike (same source). Fix: keep the 0.5 grid.
- **C07.** A substance word drawn as the place that stores it: f07 Glucose ("sugar the plant stores", a dev case,
  founder77.json) prohibits silo and warehouse. Fix: draw the substance itself (glucose_ring), never its container.

**Licence (MIT).**
- Anatomy is MIT, "Copyright (c) 2026 Ryan" (anatomy LICENSE:1-21).
- **P3 reimplements ideas and ports no code,** so no notice is needed. The methods come from our own reading and from
  published sources:
  - PCHIP from Fritsch and Butland (1984), as in Moler's `pchip`;
  - capsule and capped-cylinder distances from their published formulas;
  - WCAG 2.3.1's own definitions.
- **Never ported.** Two pieces inside Anatomy look derived from third-party code:
  - `cappedSegment` (anatomy kit/audit.mjs:140-161), a transcription of Inigo Quilez's sdCappedCylinder;
  - `hash12` and `hash13` (anatomy kit/gl.mjs:17-18), apparently Dave Hoskins' "Hash without Sine".
- **If a later phase ports any Anatomy code,** the only candidates are polyDistance and regionOf (anatomy
  kit/audit.mjs:100-118, :518-569), and relax, fitAspect and focusCrop (anatomy scripts/print-sheet.mjs:21-87). A ported
  file:
  - keeps the copyright line and the full permission notice in its header;
  - gets an entry in THIRD_PARTY_NOTICES.md;
  - has its licence text added to `public/examples/licenses/` (THIRD_PARTY_NOTICES.md:11).
- No Anatomy prose goes into the skill, the craft file or the review records.

**What this section changed elsewhere.**
- **Decisions:**
  - amended: D5 (figure internals), D6 (engine mask check), D9 (the real gate and the ask), D10 (the batch rides the
    substitution; no bump), D24 (the measured reason);
  - new: D31-D37.
- **Questions:** Q4, Q7 and Q13 amended; Q23 and Q24 new; Q25 and Q26 for the integrator; open questions 10-12. Round 2
  of section 13 later moved Q4 and Q22 to the integrator, withdrew Q23 and Q24, added Q27 and Q28, and renamed the open
  questions OQ1-OQ9.
- **Workstreams:** WS-B split into Ba and Bb; WS-C, WS-D and WS-E grown (headers give the new sizes); WS-0a gains
  `flatten.ts`.
- **Schedule:** batch 1 on day 9 (due day 13), later day 11 (due day 14) after round 2; tags `p3-0a-flatten`,
  `p3-Ba1` and `p3-B0`, plus `p3-Ba2` after round 2; the engine-mask matrix run on
  days 10-12.
- **Risks:** 25-29.
