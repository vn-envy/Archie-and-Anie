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

### The three $0 redraws, 21 Oct 2026 (split plan 8.1 step 2)

Made a day early, at $0 and with no model request. `scripts/daily-product.ts --ir <file> --script <file>`
(`wip/p3-daily-test` c768c3b) plays the stored 20 Oct answers of `volcano`, `restaurant-order` and `election-count`
through the lesson route's own steps, in Claude's place: `generateWithFallback` called as `generateLessonWithFallback`
calls it (compact only, resolver profile 2), then the tours and `finishExplain`, then the studio's exporters at 9:16 and
16:9, dark theme, badge and sound on.

**Deviation from 8.1 step 2: not the Paste tab.** The Paste tab (`importSource` with resolver `domain`) refuses
`restaurant-order` outright ("Line 8: A concept needs a lowercase id.", from `concept sauté`). For the other two it
gives each component the bare citation `L1` as its evidence, not the line it cites, and it skips lessonLine, the limits,
lessonSubject, validateArchitecture and continuousFlows. The lesson path draws what the owner's users would see.
Contrary to 8.1's expectation ("icons may differ"), the redraws match the 20 Oct rows exactly: 13, 7 and 12
components, the same icon, status and domain for every one, and the same subject. lib/, components/studio and
app/api/generate are identical between c768c3b and this branch, so none of the P3 A/Ba/Bb work is in them. The Paste
tab's refusal of a non-ASCII id is a small defect, carried to WS-0b's grammar owner.

**What they show.** Generic icons: 4 of 13, 5 of 7 and 11 of 12. The restaurant is drawn as software, because "Server"
matches SOFTWARE_WORDS in finishExplain. Its story starts at the Expediter and repeats the Expediter's caption 3 times.
The volcano's story starts mid-process and steps backward, because Claude's answer has `bubbles -> dissolved_gas`. The
first tour leaves 2 volcano and 4 election components uncaptioned. In 9:16 the labels are about 10 px on a 1080-wide
frame, which can't be read on a phone. The sound is -24.5 to -24.7 LUFS. These are inputs to Q30 and Q32, not new work.

**Files.** The exports are scratchpad-only, under `p3/brief-videos/<id>/`. The headless Chromium has no H.264 or AAC
encoder, so the product wrote VP9 and Opus; in a desktop Chrome it tries avc1 and AAC first
(lib/studio/video-export.ts:156-183). The owner got H.264 and AAC transcodes, labelled as such, so the files play on a
phone. The exports were made from the working tree just before c768c3b; redrawn on c768c3b, every still
file, both frame digests and the video packets of every cut are identical (only Opus noise differs).

## The owner's answers to Q29-Q32, 21 Oct 2026

Given two days early, after the three redraws: **"As recommended"** to all four.

- **Q29:** until scenes exist, a typed nature, body or machine lesson still draws, for 1 credit, behind the honest
  label, and a matching free template is offered.
- **Q30:** yes. Lessons about people offer a free "Show as journey, timeline or cycle" hint, and the user picks. WS-C
  takes S9's hint in wave 2, at most 1 day.
- **Q31:** yes. The scene pilot runs 26 Oct to 13 Nov on `wip/p4-scene-pilot`, with the never-posted film as an
  exception to the daily rules. Step 5 of 8.1 runs on Tue 27 Oct.
- **Q32:** all three video fixes ship before launch: loudness, the end-card dip and the 9:16 note. L runs as in 8.2.

These go to L, G and the pilot builder through their session prompts, which cite this entry.

## A new owner requirement, 21 Oct 2026: no repeated pictures for different things

**What the owner asked.** "Avoid repetitive component icons in the same workflow unless it represents the exact same
thing in the flow/architecture." It covers every diagram, architectures as well as lessons.

**How common it is.** In the 20 Oct live run, 40 of 41 lessons repeat a picture. 192 of 417 components reuse a picture
already drawn in the same diagram. There are three causes:

1. **Stand-ins.** With no library match, every unmatched thing gets the same card: `concept_card` up to 11 times in
   one lesson (outline-kidneys), and `step` up to 5 times (election-count, blood donation, ambulance).
2. **One real picture stretched over different things.**
   - `volcano` 4 times: magma chamber, explosive eruption, volcano cone, quiet period.
   - `loan` 4 times: credit history, credit score, loan paid out, repayment.
   - `client` 4 times: browser, domain name system, style sheet, finished page.
   - `seeds` 4 times: seed, germination, root, shoot.
   - `moon` 5 times, `river` 4 times and `flower` 4 times.

   The next-best candidate is often worse: quiet period → `pendulum`, observers on Earth → `periodic_table`.
   Sometimes it is better: herons → `bird`, instead of `fish`.
3. **The same thing, which may repeat.** Flower and next flower; phase 1 trial and phase 2 trial.

**What it changes.** Today a picture is chosen for each component on its own (`resolveIcon` in
`lib/ir/resolve-icon.ts`), with no view of the rest of the diagram. The fix is a pass over the whole diagram, in WS-A.
Its design is in `docs/strategy/p3-icon-variety.md`. It must not trade meaning for variety: no
nonsense pick, no lowered status, no prohibited pick, and traps-p3 unchanged. Saved diagrams keep their pictures.

### The design, 21 Oct 2026

`docs/strategy/p3-icon-variety.md`, with the brief `p3-icon-variety-brief.md` and the evidence in
`docs/evaluations/icon-variety-2026-10-21/`. It came from three maps (resolver, census, visual options), was reviewed
for meaning and for engineering, and five blocking items were fixed.

**What P3 does.** In P3, only the stand-ins change. Each different thing drawn with the blank stand-in card gets one
of ten small stored marks. Two cards share a mark only when their labels match after case, punctuation, "a/an/the" and
plurals. No picture, status or report changes.

**Measured on the 41 dev lessons:**
- repeats among different things go from 184 to 94;
- blank-card repeats go from 90 to 0;
- 0 picks are changed.

**Swaps are out.** A swap to "the next best picture" was measured under seven floors. It is not shipped: every floor
that moved anything made a worse pick somewhere.

**Placement.** The work is WS-A step 4.13, with C's mark drawing, D's studio part and F's lint. It lands in wave 2
(11-12 Nov) and takes about 3 days in all.

**The integrator's calls** are in the design's section 14:
- C and D merge in wave 2;
- if A slips, 4.13 moves whole to wave 3;
- the drawing list feeds WS-Bb's batches, human-process gaps first.

**Open for the owner:** Q-V1 to Q-V4.

**Branches.** The owner approved pushing `fix/export-launch` (L) and `wip/p4-scene-pilot` (the pilot) on 21 Oct.


### The owner's answers to Q-V1 to Q-V4, 21 Oct 2026

- **Q-V1, the marks: yes.** WS-A step 4.13 builds them as designed, with C's drawing and D's studio part, in wave 2.
- **Q-V2, a real picture shared by different things: keep it.** The editor names the share, and the picture goes on
  the drawing list. No status is lowered.
- **Q-V3, the step stand-in: yes.** In a batch due by 20 Nov, the integrator swaps out one Appendix A spec that no
  dev lesson or template asks for. C adds its mark face at the 24 Nov data merge.
- **Q-V4, architectures: examples now, the rest in P4.** In P3, WS-F redraws dify-frontend, dify-ux-flow, tauri and
  dify-process with distinct pictures wherever an honest one exists. The redraws are new example files with their own
  pins; the frozen originals stay as check-render-golden's inputs. Same-kind parts may share a picture only when it is
  true of all of them, such as Postgres and MySQL as databases. Resolver work for architectures (word-sense errors such
  as DNS drawn as a client) and badges for same-kind parts are P4.
  - Placement: WS-F, about 1 day, in wave 3.
  - Before WS-F starts, the integrator checks which file lists the gallery's examples. If it is a P1 file, the switch
    to the new files waits for P3's merge into develop.

### Where the gallery lists its examples, 22 Oct 2026 (for Q-V4)

**Where the list lives.** The studio's example list (`EXAMPLES`) and its loader (`loadExample`) are in
`components/studio/studio-tab.tsx:29` and `:149`. P1 watches that file. The loader fetches
`/examples/<id>.md` and `.json`, and maps tauri and prometheus to their `-detailed` files.

**WS-F's route, so the redraw needs no edit to that file:**
- Copy the four frozen originals into check-render-golden's own fixtures, with the golden bytes unchanged.
- Point the check at those copies.
- Redraw `public/examples/{dify-frontend,dify-ux-flow,tauri-detailed,dify-process}.json` in place.

The gallery then shows the redraws with no change to studio-tab.tsx. The integrator reviews the change to the check's
input path. Any other reader of `public/examples` (share rows, the homepage's persona buttons) is listed before WS-F
starts.

**L started.** L began on `fix/export-launch` from develop 87372f1 at 05:20 UTC on 22 Oct. It was built and reviewed in
one run. The 22 Oct daily run had already finished: its long cut failed one text check, and the daily session owns
that.

### L: the launch export fixes, built and pushed, 22 Oct 2026

`fix/export-launch` at 0b1cc24, from develop 87372f1, has 6 commits. One builder made it, two reviewers checked it (the
sound processing, and launch safety), and a fixer cleared 3 blocking items. Every review finding was about the
hand-off note's figures and test coverage; none was a defect in the shipped code.

**What it changes:**
- **Loudness.** A new `lib/studio/loudness.ts` meters loudness to BS.1770-4, measures true peak at 4x, and limits
  peaks to -2 dBTP with a 5 ms look-ahead. It runs on the export path only.
- **The end card.** It now dips: the diagram fades out, then the card fades in.
- **The 9:16 and 4:5 note** for diagrams wider than 2:1.
- **Tests.** check-loudness has 89 checks; check-video gains the rule that the frame and the card are never both
  above 5% opacity, which fails on develop's code.

**Measured on 3 real MP4s:**

| Export | Before | After |
|---|---|---|
| wide-chain 9:16 | -24.6 LUFS | -15.5 LUFS, -1.3 dBTP |
| prometheus 16:9 | -25.0 LUFS | -15.5 LUFS, -1.6 dBTP |
| vaccine 4:5 | -24.7 LUFS | -15.5 LUFS, -1.6 dBTP |

**Checks.** All of develop's checks pass, including check:switches at 243 of 243 values and its 18 of 18 browser
checks. The integrator re-ran check-loudness, check-video and tsc. No P1 file is touched, story-sound.ts is unchanged,
and develop's encode loop (:237-242) is byte-identical, now at :240-245. The hand-off note is
`docs/ops/export-launch-fixes.md` on that branch.

**Open:**
- **The limiter works harder than planned.** Today's soundtracks peak 18.5 dB above their loudness, not 15.1, so the
  limiter takes up to about 7 dB off the reveal swell and the final chord. The D.2 fallback reaches only about
  -20.5 LUFS, not -17. Before P1 ships, the owner listens to a level-matched A/B and picks the limiter or the
  fallback.
- **The peak margin on AAC is thin.** If P1's desktop-Chrome AAC reading goes over -1.0 dBTP, `CEILING_DBTP = -2.5` is
  the tested switch.
- **wide-chain is not wide on develop.** It draws at 1.76:1, so S19a's lens probe needs a fixture wider than 2:1.
- **Owner, 22 Oct:** the owner heard a level-matched A/B and chose **the limiter**, so it ships as built at about
  -15.5 LUFS. The sign-off is in the hand-off note (`fix/export-launch` e19ccba). L is ready for P1's
  integrator, a week ahead of the 29 Oct date.

## The wave starts early, 22 Oct 2026 (the owner: "go now, don't wait")

The day-3 wave started on Thu 22 Oct, not Mon 26 Oct. Only the start date moved: every gate, wait, tag and owner
review keeps its own rule and date.

**Five builder sessions, the most allowed at once.** Each one builds, then gets two adversarial reviews, then a fix
pass:

| Stream | Branch | Base | Target |
|---|---|---|---|
| WS-G | `wip/p3-G-side` | 12ebb5d | S2-S6; "ready to tag `p3-G-lists`" |
| WS-Bb | `wip/p3-Bb-specs` | a460678, plus 12ebb5d and `p3-Ba1` | Person v2 preview; Q-V3's step stand-in and swap proposal; batch plan; calibration report; batch-1 drafts (report-only) |
| WS-Ba | `wip/p3-Ba-kit` | 127b1db, plus 12ebb5d | `p3-Ba2` (G10, G12, P12, P13, details) |
| WS-C | `wip/p3-C-structure` | 12ebb5d | `p3-C1` (engines and arcs); Q30's hint only after |
| Scene pilot | `wip/p4-scene-pilot` | `origin/explainer/2026-10-21` (2ec1822) | `pilot-grammar-v0`, then `pilot-family-v0` |

**Waiting their turn:** WS-D, WS-E, WS-F, the held-out kit film, and the router's two blind sessions.

**12ebb5d** merges `wip/p3-int-drafts` (da8268c) into this branch. Its `spec-list.json` is a superset of 1ddd9ac's:
the same `approved`, `source`, `persons` and `specs`, plus figures, indexing, level2, batches and notes. The merge
also brings `expected.json` (draft; Q10 review due 28 Oct), the fresh-set protocol and the exposures record.

**The held-out organ** was drawn at 2026-10-22T10:22:23Z with a fair 4-sided roll (`secrets.randbelow`) over heart,
lungs, kidneys and digestion. Only its commitment is recorded here:

`sha256(organ|salt) = 7b7ec71b00628968f96c84078f907b68208fb4f0f911fc0495165992ebed3623`

The organ and its salt stay in the integrator's sealed folder until pilot day 6. No builder is told.

**Housekeeping.**
- Disk was nearly full, with 466 MB left. Twelve finished worktrees were removed, each clean and pushed, along with
  scratch audio.
- G and C share wt-p3's `node_modules`, and the pilot shares the P2 kit's (the same lockfile).
- No builder may install packages.

## The owner approves everything waiting, 22 Oct 2026 ("Approved all in waiting. So move ahead fast now")

**Reviews, approved as is, six days early:**
- **The fresh set.** Frozen in "Freeze the P3 fresh set before tuning" (109fa14, `wip/p3-A-freeze`, pushed), with
  `reviewedBy` filled. It was mini-merged as d1b3659, with the fixture only. WS-A writes `baseline.json` from
  `--dev-only` runs.
- **The founder77 amendment.** "Amend the founder set for P3 shapes" (76a861c) is the integrator's reviewed diff,
  applied unchanged: 63 of 80 cases, 54 accepts and 71 prohibits. `reviewedBy` records both reviews.
- **`expected.json` and Q10's kinds**, as recommended (61187eb).

**Taken as approved with the same reply:**
- A.3's contested router verdicts (†), as the plan lists them;
- the router blind set's labels;
- the 5-session cap. Every stream that was waiting started at once.

The Person v2 preview (P) is still owed to the owner as a picture: it is a go/no-go on art not yet drawn. Batch 2's
figures wait on it.

**Started, 22 Oct (at most 11 sessions, on 4 CPUs):**
- WS-A (`wip/p3-A-resolver`): `baseline.json`, then the carry items through 4.11, including the icon-variety
  per-concept fixes.
- WS-D (`wip/p3-D-narration`, new): parity, the schedule, captions, carries, the 9:16 safe area and the caption clamp,
  toward wave 1.
- WS-E (`wip/p3-E-platform`): the gate (e) re-base, the chain and registry, and the ledger lines for G and for the
  icon-variety marks, toward wave 1.
- WS-F (`wip/p3-F-templates`, new): the template format, the gallery and two drafts, plus the Q-V4 redraw proposal.
  No example file or golden changes yet.
- The held-out kit film, on `local/p4-heldout` in the integrator's folder. It is local only, never pushed or posted,
  with no ledger entry. Its trend reads "founder-directed exception: pilot held-out reference, not posted (Q31)".
- The router blind set: a writer, then a blind labeller, each given only S1's text. Their disagreements go to the
  owner. `side-heldout.json` is committed only after `p3-G-lists`.

**New guards for these builders:**
- `p3-tools/heavy.sh`: two machine-wide slots for builds, browser runs and renders.
- `p3-tools/check-engine-dev.sh`: check:engine with check-resolver pinned to `--dev-only`.

The five streams started earlier were told to run plain check:engine. On this branch, that prints only P2's trap
held-out aggregates: the P2 traps were already scored at P2's exit, and no founder77 or fresh-p3 row is printed. Their
reviews will confirm what each one ran, and any real exposure goes into `p3-exposures.md`.

### An account error interrupted every builder, 22 Oct 2026, about 10:50-10:55 UTC

Every builder session stopped with the same error from the account, not from the work: "Your organization has
disabled Claude subscription access for Claude Code". Access came back within minutes.

**What the stopped builders left.** Their commits and uncommitted changes stayed in the worktrees:
- Bb: the Person v2 preview drafts.
- Ba, A and E: their merges of the integrated base.
- C: the five exit-3 fixtures, plus uncommitted arcs and scaffold work.
- The pilot: the day-1 grammar, plus an uncommitted compile.ts.
- G: two uncommitted files.

**The restart.** All nine streams and the held-out film were restarted at about 11:05 with a resume note. Each
continues from its worktree's state and never discards work without saying why.

**The router blind set is done.** A writer and a blind labeller, each given only S1's text, produced 40 topics: 32
one-line topics and 8 outlines. Their labels are 14 process, 14 mechanism, 8 mixed and 4 unknown, and they agree on
all 40, so there are no disagreements to send the owner. The set is kept in the integrator's folder
(`router-blind/blind-2026-10-22.json`), where WS-G never sees it. It becomes `side-heldout.json` after `p3-G-lists`
and is scored once, as S6 says.

### A usage limit, a red base, and the restart, 22 Oct 2026

**The limit.** At about 12:40 UTC, every session hit "You've hit your session limit · resets 4pm (UTC)". Ten parallel
builders spent the window in about an hour. Three builds had finished by then: Bb at 6d62548, C at bf1de10 (ready
for `p3-C1`) and F at b29553b. Their reviews did not run. G, A, Ba, D, E, the pilot and the held-out film stopped
mid-build.

**The integration branch was red, and this was the integrator's error.** The founder-set amendment (76a861c) added
`shape:` entries, which the base's check-resolver rejects. The amendment commit also left the founder baseline's
`casesSha256` stale, though WS-A step 3 says the amendment records it. Fixed at 22d1af0:
- **87c5211** mini-merges WS-A's reviewed gate code (a81e600), ahead of its wave-2 merge. It allows `shape:` entries,
  scores them by D4, and adds the P3 modes. It brings no carry items.
- **22d1af0** records the amended set's `casesSha256`. No pick changes: the amendment adds shape names only, and
  nothing is indexed. The same commit writes the freeze's fresh-set baseline from `--dev-only --fresh-baseline`: 40
  dev cases, no held-out case resolved. WS-A pins its sha in its next commit.
- `check-resolver --dev-only` passes, and so does the integrator's default run (the held-out floor reads "pass"). tsc
  is clean.

**Backups.** Every stream branch is pushed with its committed work so far (unreviewed), because the container is
ephemeral:

| Branch | Commit |
|---|---|
| G | 574b000 |
| Bb | a0d3fc9 |
| Ba | 2c4810d |
| C | 7ea0564 |
| pilot | 9b04d73 |
| A | 7e712e7 |
| D | 6c9b7d4 |
| E | 9d13e15 |
| F | 918d26a |

Bb, C and F also got 22d1af0 merged in by the integrator.

**The restart, about 18:30 UTC.** The streams were relaunched in order, so a limit stops fewer of them half-done:
1. Bb, C and F's reviews and fixes, reusing their cached builds.
2. G, A and the pilot, resuming.
3. Ba, D and E start when the first three finish.
4. The held-out film follows the pilot's day 5.

### WS-F and WS-Bb reviewed; the Q-V3 swap and the batch order, 22 Oct 2026

**WS-F** (`wip/p3-F-templates`, pushed at 42f3089) was reviewed and its 4 blocking items fixed.
- **Fixed:** V6 is inert on templates; the proposal's overclaims are corrected; `scripts/benchmark/dify.mjs` is named
  as a writer of the examples; the template disk gates now have planted controls.
- **Checks:** all green, check-engine-dev.sh included.
- **For the redraw.** The proposal finds that new example files would fail goldenInputs and the profile-1 snapshot.
  So the redraw takes this log's in-place route (frozen copies for the golden check), not section 15's "new files".
  `dify.mjs` must not be re-run after it.

**WS-Bb** (`wip/p3-Bb-specs`, pushed at 7614261) was reviewed and its 5 blocking items fixed.
- **Fixed:** the step stand-in's panel is now 30 x 26, so the ten marks fit, drawn unmirrored; `crate` is added to the
  swap evidence; the recursive-grep exposure is disclosed and now recorded in `p3-exposures.md`; the pre-trial work is
  on record.

**The integrator's calls on Bb's asks:**
1. **The Q-V3 swap, approved.** `process_step` replaces `pallet`. No gold list names `shape:pallet` (counted in
   founder77, fresh-p3, traps, traps-p3 and the heldout-final files). `crate`, the runner-up, appears once in
   founder77, which confirms pallet as the choice. Mirrored into `spec-list.json`: specs, level2 #46, batches.
2. **The batch order, approved as Bb proposed:**
   - `process_step`, bill_scroll, veto_stamp, law_book and capitol_dome go into batch 3.
   - person_seated, pill_bottle, antibody and heart_monitor go to batch 4.
   - virus goes to batch 6.
   - person_voter (batch 7) and person_investor (batch 2) swap places.
   - Batch 1 is unchanged. Every batch keeps 10, and no date moves. Bb moves its draft folders to match.
3. **Day-6 raster thresholds.**
   - Adopt `thresholds.proposed.json` as `thresholds.json`.
   - G6 stays report-only (call 10).
   - The motif check splits in two: M, the structural detectors, gates; Mr, the raster similarity, reports until the
     engine-mask run on days 10-12.
   - bot stays at T = 0.64, with vector_store's 0.68 recorded as a known near-neighbour.
   - Bb makes the rename and the M flip in its next session, with check-shapes green.
4. **The Person v2 preview (P)** goes to the owner now. Batch 2's figures wait on the go.

## 23 Oct 2026, after the container restart: the integrator's calls

The container restarted overnight. Every worktree and the scratch folder survived.

**Where each stream stands:**
- **C: reviewed, fixed, pushed at f91ef8d, tagged `p3-C1` there (local tag).**
- **A: carry items 4.1-4.11 reviewed, fixed, pushed at 30d877c.** No dev pick changed in the fix pass, and every
  check is green except the IR ledger item.
- **Ba: built through P12, P13, G10 and G12, backup pushed at a812da0.** Its review did not run.
- **G: built at 547b7bb and reviewed (5 blocking).** Its fix pass died mid-way at aa7439f.
- **The pilot: built to both tag-ready points.** `pilot-grammar-v0` is at 9b04d73 and `pilot-family-v0` at 304127c.
  Its reviews did not run.
- **The held-out film is committed locally on `local/p4-heldout` (e219a3f, ee5ed42).** It has a neutral slug, is
  unpushed and has no ledger entry. The integrator checks it before pilot day 6.

**Calls:**
1. **The byte ledger (section 7, re-itemised within T as in call 6).**
   - Both items are over their caps:
     - the layout item (WS-C's engines, path arcs, scaffold and router occupancy) by about 1.2-1.3 KiB per copy
       over 3.5 KiB, after a 550 B trim;
     - the IR item (WS-A's carry items, plus the 429 B booked for 4.13) by 1,463 B over 2.5 KiB.
   - Every remaining byte implements planned behaviour, and T has room (the P3 Worker total is +7.44 KiB of 42 KiB).
     So the caps move:
     - the layout item to 5.0 KiB per copy;
     - the IR item to 4.0 KiB per copy.
   - The bytes come from the items with the most measured slack. WS-E names them in its next ledger commit, and T does
     not change.
   - render.ts is in the client home graph, where section 7 assumed it would load lazily. E itemises the engines
     under the client home line.
2. **WS-0 test edits signed off.** 6fe7eca (check-render-golden's kinded seams) and ad4bfb7 (check-ir's inferred ring).
   A reviewer confirmed neither weakens a check. `lib/architecture/layouts/shared.ts` joins C's row in 8.3. The
   layouts `golden.json` is re-recorded at C's wave-1 merge if a digest moves. `grouped-process.ir` is a dev fixture,
   not an exit-3 fixture.
3. **C's layout list, before engine 1 freezes (wave 1).** C's next pass fixes these, with these defaults:
   - arcs dock clear of the 3 and 9 o'clock caption bands;
   - Ocean's two arrows take separate ports;
   - bill-to-law loses its needless crossing;
   - no route runs along the timeline rail;
   - layer-0 side inputs sort after their first consumer;
   - timelines wider than 3:1 wrap into rows by default;
   - the at= text is drawn once, on the tick;
   - journey labels sit inside their lane;
   - nested groups are never dropped silently: they flatten to the outer group, with a lint warning.

   STAGE 1 stays the lowest-index member unless the IR names a start.
4. **A's asks.**
   - The tide alias yields to contrary description evidence: when the description names another family, the aliased
     pick is needs-review, not exact.
   - Narrow the 4.7 tie-break to the cases it was written for, unless that worsens a dev pick.
   - 4.12 (research) waits until after wave 1.
   - The fresh dev exposure is recorded in `p3-exposures.md`.
5. **Person v2 (P): the owner said go on 22 Oct.** Batch 2's figures are drawn in that style. The medic's cross
   grows to pass G6 (d).

## 23 Oct 2026, morning: a third usage limit, a staged restart, p3-Ba2, the held-out film and a fresh dev leak

The streams restarted at 03:05 UTC. The usage limit stopped every session again at about 04:10, and the container
restarted before 06:00. Every worktree survived. Backups were pushed:
- Ba at 61b5c39;
- D at 0d91940;
- E at 6351b6f;
- G at 243c41a;
- the pilot at 304127c.

From 06:05 the streams run in priority order, a few at a time, so a limit cannot stop every review at once: G's
check, the pilot's reviews, the held-out film, Ba's reviews, then D, then E.

**Calls:**
1. **WS-Ba: `p3-Ba2` is tagged at d583d62 (local tag), pushed.**
   - The geometry review found 1 blocking item: P13 drew a round cap where a tube ends on a round host, so G9 refused
     the flush seat call 5 asks for. The fix draws those ends flat. Six call-5 seats are planted, and the
     round-capped version is planted to fail.
   - The integrator re-ran check-shapes, check-engine-dev.sh and tsc on d583d62: all green. All 12 changed files are
     in Ba's row.
   - **floats.json.** p3-Ba2 is complete without the file. Its content is {} today, and the code reads a missing file
     as {}. The integrator adds `assets/shapes/floats.json` ({}) at the wave-1 merge, after Bb's skip of it
     (`NOT_SPECS`, 7614261) is merged. Ba's next pass then makes check-shapes refuse a missing file.
   - **Recorded deviations, accepted:**
     - 3.16's signatures: `lineEnds(art, r)`; `seated()` takes the shape's own `Float[]`; `validateShape` takes a
       third argument `{floats}`; a new export, `wobbleIssues`.
     - G10 (g): a kit-2 bend under P13's 2-gauge fillet is refused (D32's "at least 2 gauges").
     - An end seated on a round host, or on a face the eye cannot see, is drawn flat. An off-axis end gets its true
       disc ellipse.
     - G12 at face outlines: an end must land 0.35-1.35 inside.
     - depthOrder at the motion's extreme exempts the host for every moved part.
   - **Questions Ba raised, answered:**
     - G10 (e) stays as built: it exempts parts in contact anywhere in the world. Ba measures the feature-level
       reading beside it for the day-8 caps.
     - D31's travel extreme stays 0.8 until day 8; Ba reports the 0.99 reading beside it.
     - Details get no minimum extent now; Bb's G6 at 24 and 32 px judges their legibility.
     - Ba's next pass adds a G0 message for a tube path that doubles straight back.
     - The day-8 caps are set on CPU time, not wall time.
   - **For WS-Bb's next pass:** pass the compile report to `lineEnds` (shape-draft.ts:56 and :234), and `{floats}` to
     `validateShape` once floats.json exists.
2. **The held-out film is ready (local only).**
   - The six failures in the 22 Oct QA log came from an uncommitted draft, so ee5ed42 needed no fix.
   - QA passes in all eight palettes. Three cuts were made:
     - long 4:59.5, in its 4:40-5:20 window;
     - short 2:37.4, in its 2:00-2:50 window;
     - the X trim 2:11.6, under 2:20.
   - A second session checked this independently.
   - The branch no longer has an upstream, so a habitual push cannot reach a daily branch.
   - The first commit's tree carries the topic's name in a path. Before any push at the reveal, the two local
     commits are squashed into one.
   - Three visual notes pass QA and stay as they are: a tag over a shape's lower edge, a note plate across a loop, and
     two reveal tags over the subject.
3. **A fresh dev leak through the builders' wrapper, closed at 06:55.** check-resolver names each failing fresh dev
   case with its label and pick, in `--dev-only` mode too.
   - From 22 Oct 18:14, 9 fresh dev cases reached every stream.
   - The wrapper now withholds the label and pick, and the scratch logs are redacted.
   - Recorded in `p3-exposures.md` (entries 5-7, with a correction to entry 2).
   - **For WS-A's next pass:** `scripts/check-resolver.ts:665` prints the case id only.
4. **WS-G.** The fix pass (243c41a) is being checked independently before `p3-G-lists`, because the lists freeze at
   the tag. G's asks are answered when that check lands.

## 23 Oct 2026, mid-morning: `p3-G-lists`, the blind set scored, `pilot-grammar-v0`

**Calls:**
1. **WS-G: `p3-G-lists` is tagged at 156eaef (local tag), pushed. The lists freeze.**
   - An independent check of the first fix pass (243c41a) found 7 blocking items:
     - 3 regressions: a person after "team of" was no longer the subject; a passive done "by a machine" lifted a lab
       test onto the scene side; nouns lost their -ed and -ing forms;
     - the subject and agent rules held only for the fixer's own examples;
     - a copy guard that read 3 renders and no attributes;
     - S2 rows that could not fail.
   - A second fix pass fixed all 7. On the checkers' 300 probe topics it has fewer gate-type misses than the build
     did: 59 against 78 on one set, and 42 against 59 on the other.
   - One miss is chosen and documented: "How coins are sorted by a machine" stays on the diagram side.
   - Every one of 18 planted router mutations now fails check-lesson-side.
   - The integrator re-ran check-lesson-side, check-engine-dev.sh and tsc on 156eaef. The dev gate on 420 items:
     0 of 170 process items shown the chip, 0 of 186 named-group items without it, 67 traps at their verdicts.
   - The chip chunk is 2,548 B gzip, measured as check-startup measures it (zlib level 6), against the 2,560 B cap.
2. **G's asks, answered.**
   - **studio-tab.tsx:** accepted. 1 line on :235 inside the lesson block, and the 3-line lazy declaration at the end
     of the file, since React.lazy must sit at module level. No base line moves, and the total is 4 of the 6 lines
     allowed. D sees it at the wave-1 merge.
   - **The browser matrix:** in their next passes, G adds the npm script `check:lesson-side:browser` (one line of
     package.json, allowed for this) and E adds its matrix step. The WebKit and Firefox rows then run on the
     ci/browser-matrix push.
   - **The client-asset manifest (+396 B raw in each of the 2 Worker copies):** it counts against the Worker. E books
     it under G's ledger line as the manifest entry for G's lazy chunk. "The router adds 0 to the Worker" stays true
     of the router's code.
   - **The chip's last 12 B:** when the blind set's misses go to dev, G trims code before adding words. If they cannot
     fit, G reports them instead of passing 2,560 B.
   - **/api/events allows 60 posts per IP per 10 minutes.** Scene counts share that budget with visits, so a busy
     shared IP under-counts. That route is a P1 file; this is a note for the owner, not a P3 change.
3. **The blind set, scored once on `p3-G-lists` (S6, reported, not gated).** 40 topics:
   - 1 of 14 process topics was shown the chip, an organ-transplant waiting list read from its organ noun alone;
   - 2 of 14 mechanism topics were not shown it (a CPU and a thermostat: no list word);
   - 3 of 8 mixed topics were shown it (a bread outline, a TV broadcast chain, a water treatment plant);
   - 0 of 4 unknown topics were shown it;
   - the router put 34 of 40 on the labellers' side, and agreed on the class of 26.

   `side-heldout.json` is committed after `pilot-family-v0`, so that no fixture naming a body organ lands before the
   pilot's body card is frozen. Its misses then go to G's dev corpus.
4. **The scene pilot.**
   - **`pilot-grammar-v0` is tagged at 9b04d73 (local tag).** Days 1-3 were green there.
   - **The fix pass.** Two reviews found 6 blocking items, and 4e9c5c3 fixed them:
     - lesson cuts that opened in the wrong state;
     - 9:16 plates over other subjects;
     - a lint that checked no references, ranges or on-screen digits;
     - phenomena the compiler silently did not draw;
     - a held-out compose that could not lint;
     - S's density.

     The branch is pushed at 4e9c5c3. O stays 0.
   - **S's reading is the owner's question.** C.5 counts S in lines. Northern lights passes on lines (192 of 200)
     only because its code is denser than v0's. Read at v0's density (bytes, tokens, statements, or one formatter
     run), it is 260-292, over the cap. El Niño passes both readings (105 lines; 121-172).
     - The integrator recommends the density-neutral reading.
     - Neither reading triggers the Fri 30 Oct early kill.
     - The answer is needed before the held-out port's S is counted. Under the density reading, one more break means
       Kill (S15).
   - **`pilot-family-v0` waits** for an independent check of the 9 fix commits. The body card freezes at that tag.

**The owner's answer (23 Oct, chat): S is read at v0's code density.**
- S15 (1)'s single-use cap reads S as single-use bytes divided by 82, the bytes per non-blank line of compile.ts at
  `pilot-grammar-v0`. Tokens and statements cross-check it, and the raw line count is reported beside it.
- The 200-line caps for El Niño and northern lights, and the held-out port's 100, are read this way.
- El Niño passes (about 157). Northern lights breaks cap (1), its only break so far (about 267).
- No early kill on Fri 30 Oct: that needs both test topics over.
- Under S15, one more break among the three non-design topics, such as the held-out port over 100, means Kill.

## 23 Oct 2026, midday: a fourth usage limit; WS-D ready for wave 1, its asks answered

The usage limit stopped D's fix, E's builder and the pilot's check from about 09:00 to 11:00. All three restarted at
11:02 from their worktrees. Backups pushed:
- D at 57fb0b2, a merge of the base that the integrator pushed;
- E at c021977.

**Calls:**
1. **WS-D is ready for wave 1 at c59ea3a, pushed.**
   - Two reviews found 4 blocking items:
     - the S19(b) clamp picked a worse caption side;
     - the narrated 9:16 title card put words outside the text-safe box;
     - check (e) read only caption lines;
     - carries= had no ledger line.
   - The fix pass fixed the first three. The fourth is the integrator's (call 2).
   - The 4 fix commits are being checked independently before the merge.
2. **The carries= ledger line (3.9/D18).**
   - The item covers `lib/architecture/shapes.ts` in 2 Worker copies: the rsc shares chunk and the ssr render chunk.
   - Its cap is 0.5 KiB per copy; it measures 439 and 433 B.
   - The bytes come from the item with the most measured slack, and T does not change.
   - In its next pass, E adds the item to check-startup's ITEMS and names the donor. Until then the bytes sit in
     OUTSIDE_SLACK, and they must be booked before D merges.
3. **WS-D's row in 8.3 gains** `scripts/fixtures/captions/**` and the `check:captions:browser` npm script in package.json.
4. **Caption speed, an accepted deviation.** Plan 3.7 asks for a control minimum of 0.6. The studio's control offers 0.5x,
   and canvas-settings.tsx is not D's file. So a captioned export is refused below 0.6x (CAPTION_MIN_SPEED), and that is
   tested at 0.6.
5. **SRT cue text.** A cue line containing "-->" can be read as a timing line, so toSrt replaces "-->" with "→". All other
   cue text stays raw, and VTT keeps its escaping. This lands in D's next pass.
6. **Corrections, recorded.**
   - P1's watch block is base 61187eb :237-242, the WebM fallback. It is byte-identical, now at :295-300.
   - D18's four non-coin tokens share a hex with a kind packet. Their outline and the legend tell them apart.
   - The push of 57fb0b2 was the integrator's backup.
7. **Next for D once E's flash.ts merges:** wire D36 into check-captions-browser (g), which fails until then.

## 23 Oct 2026, afternoon: WS-E ready for wave 1, its asks answered

**Calls:**
1. **WS-E is ready for wave 1 at 59f1939, pushed. E merges first on day 8 (Mon 2 Nov).**
   - The budgets review passed. The integration review found 1 blocking item: the matrix aggregate read Chromium's
     caption report from the wrong file. The fix also found that D's (h) step reads "not applicable" until D35, which
     would have failed every matrix run. Only (h) may now wait.
   - Midday call 2 is booked: the carries= item is 0.5 KiB per copy x 2, its base the WS-0a seams version.
   - On the wave-1 throwaway (E + C1 + G + D), code outside every item is +536 B of 1,024 B; before the item it was
     +1,691 B.
2. **The donor for carries= is full specs, now 7.3 KiB: accepted, with its cost stated.** It now holds the six P2
   specs and 59 P3 specs, not the plan's 70.
   - From the 60th P3 spec, the specs need Q13's ASSETS path. That comes after the day-17 sync, with P1's change to
     app/api/generate/route.ts.
   - If Bb's batches reach 59 specs before then, the integrator re-itemises from the slack measured at that time.
     T stays 42 KiB.
   - The real P3 total on the wave-1 throwaway is +18.67 KiB of the 42 KiB.
3. **carries= has 41 B left (rsc +471 of 512 B).** D's later shapes.ts work stays inside it or asks first.
4. **The IR cap needs a call before A's wave-2 merge.** E + C1 + G + A comes to 4,357 B against 4,096 B. At that merge
   A trims first. Only then does the integrator re-itemise from measured slack.
5. **The SSR guard, worded exactly.** No guarded importer module and no `lib/ir/**` module is in any ssr chunk, and the
   IR item's ssr copy is 0 B. `lib/import/detect.ts` sits in an ssr chunk by design.
6. **Ownership and pins.**
   - WS-E's row in 8.3 gains:
     - `build/module-ledger-plugin.ts`, E's own since cd4e2b0;
     - `scripts/check-story-browser.mjs` and `scripts/render-symmetry-audit.mjs`, the import lines only. E makes
       step 10's last item in its next pass.
   - The integrator adds startup-baseline-p3.json's sha256 (367ba9eb...) to p3-pins.json at E's merge.
   - 8.4 step 7's registry-p2.json line reads as "its specs equal a3cff9d's registry-data.json specs". All 6 are equal.
   - D reviews E's two check-explain-render lines (call 7) in its next pass.
   - After wave 1 merges, the integrator pushes the first `ci/browser-matrix/p3-<sha>` branch.
   - The pushes of c021977 and 57fb0b2 were the integrator's backups.

**WS-D, checked: ready for wave 1 at 0259752, pushed.**
- An independent check of D's fix pass (c59ea3a) confirmed every claim on new exports, frame by frame:
  - every word inside the 9:16 box;
  - no leader shorter than the gap;
  - the unclamped side kept wherever it fits;
  - pixel-identical output without the safe box.
- It found 2 checks that could not fail: the second codec refusal, and the strict wrap at its narrated call sites.
  0259752 adds a row for each, with a planted fault that the row catches.
- Also taken: a narrated title card shrinks its hero, to no less than 56 px, before cutting a word, and the narrated end
  card centres on the safe box.
- The integrator re-ran check-engine-dev.sh and tsc on 0259752: green.

**For D's next pass:**
- (d)'s 60 s check runs only on three projects. The narrated restaurant fixture runs 78.2 s and the stored volcano
  lesson 69.9 s. (d) is extended to every narrated fixture and stored lesson, and an over-long lesson follows the
  schedule's pacing rule.
- Two items stay open as reported:
  - a caption pulled onto its own component in a dense grid, a layout that was already wrong before this pass;
  - a caption pulled in by a few pixels draws no leader.

## 23 Oct 2026, afternoon: `pilot-family-v0`, the held-out film moved out, the blind set committed

**Calls:**
1. **`pilot-family-v0` is tagged at e73ec1a (local tag), pushed. The body family card freezes here.**
   - An independent check of the fix pass (4e9c5c3) confirmed fixes 1-3 on frames, beat marks and kit QA.
   - It found 2 blocking items in fix 4:
     - compile.ts accepted fields that the drawing never reads where they are placed, and four shipped specs carried
       them;
     - bubbles in a pipe that no beat magnifies drew nothing.
   - A second fix pass (e73ec1a) fixed both, and took the cheap notes:
     - G0 refuses shared item ids and numbers outside fact-cited text (`\p{N}`);
     - new lint cases for non-ASCII digits and for a cut's start;
     - the arms' cap ledger is written on every call, and a ledger is required.
   - The integrator re-checked e73ec1a:
     - O is 0;
     - lint cases are 171 of 171;
     - tsc is clean;
     - `--live` exits 2;
     - the body card names the body's organs evenly, as its 7 source lessons do.
   - S stays El Niño 105 and northern lights 192 raw. Read at v0's density (the owner's call), that is about 121-172
     for El Niño and 260-292 for northern lights.
   - Left for the pilot's later days, as logged:
     - plates at the grammar's 28-character label limit (QA catches them);
     - X-trim defects that qa-spec does not cover;
     - lesson cuts within 0.2 s of the 90 s cap.
2. **The held-out film now lives outside the shared repository.**
   - A checker's `git log --all` printed the film's two commit subjects, because every worktree shares one repository.
     The subjects are neutral, but the first commit's tree named the topic in its paths.
   - The film is squashed into one commit with neutral paths (53eb106), cloned shallow into the integrator's folder
     with no remote, and its branch and worktree are removed from the shared repository. No ref, worktree or
     `git log --all` there reaches it.
   - Its unreferenced objects stay until the next garbage collection; only a deliberate search for dangling objects
     finds them.
   - At the reveal, the integrator pushes it from the standalone clone.
3. **`side-heldout.json` is committed** (`scripts/fixtures/lesson/side-heldout.json`, caa4dcd), with its one score from
   `p3-G-lists`. Its misses go to `side.json` in WS-G's next pass, within the chip's bytes.

## 23 Oct 2026, evening: `p3-G-lists2`, WS-A ready for wave 2, the IR bytes

The usage limit stopped C's, A's and G's passes from about 15:00 to 16:00, and the container restarted. Two
throwaway merge trees left by the stopped builders (about 640 MB) were removed for disk space. All three passes
restarted at 16:40 from their worktrees.

**Calls:**
1. **WS-G: `p3-G-lists2` is tagged at cd73741 (local tag), pushed. The lists freeze again.**
   - The blind set's 6 misses are dev items. The gated three are fixed, and the 3 mixed stay reported.
   - The reviews found 2 regressions from the first attempt: "list" as a people noun took the chip off natural
     named-group topics, and "cpu" and "thermostat" put it on software and people-run topics.
   - The fix swaps "list" for "waiting_list" and "transplant_list" and adds program, app, team, landlord and rent.
     All 14 regression topics are now traps.
   - The integrator re-ran check-lesson-side, check-engine-dev.sh, tsc and a production build on cd73741. The dev gate
     on 440 items: 0 of 178 process items shown the chip, 0 of 195 named-group items without it. The chip measures
     2,547-2,549 B gzip at zlib 6 against 2,560 B.
   - **side-heldout.json no longer measures the router blind**: its misses, and 11 of a reviewer's topics, are now dev
     items. P4's strict gate needs a fresh blind set (S6).
   - E's ledger line for G's chunk uses the built size measured at each merge, not a carried figure.
2. **WS-A is ready for wave 2 at a90e945, pushed.**
   - The fresh dev leak is closed at its source (65782ab). Fresh dev cases print by id only in every mode a builder can
     run. A leak row fails on any fresh label in the run's output, and it proves its own capture with a canary. In
     `--dev-only` it scans dev labels only, so it cannot be used to test guesses at held-out labels.
   - The 4.7 tie-break is narrowed to catalogue order alone, held by a cross-group row.
   - The sea's alias yields to a description that names a rival family, plurals included.
   - **The integrator's default run on a90e945 passes,** the founder held-out floor (pass or fail only) included. A's
     alias and tie-break changes keep the floor.
3. **The IR item's bytes (afternoon call 4).** A trimmed first; only 5 B came from code, because the rest is word lists
   tuned on dev that the held-out sets measure.
   - On E + C1 + G + A the item reads 4,409 B against 4,096 B: 313 B over.
   - The cap moves to 4,410 B, one copy. In its next pass, E takes the 314 B from narration's measured slack, keeping
     D35's 1 KiB per copy whole. If narration cannot give it, E names the next item with the most measured slack and
     shows the arithmetic.
   - T stays 42 KiB. No word list is narrowed to save bytes.
4. **package.json's check:engine line** conflicts at the wave merges, because C1 appends check-layouts, E appends
   check-flash and G appends check-lesson-side. The integrator writes the final line at each merge, keeping every
   append.

**WS-C: the layout list done at af8c926, pushed; an independent check runs before engine 1 freezes.**
- All nine items of call 3 are fixed, each with a check-layouts row that fails on f91ef8d's engines.
- The reviews found 4 more, fixed in 6 commits:
  - ports pushed off their component;
  - a side-input order that depended on concept order;
  - new D34 route failures in stored lessons;
  - labels dropped when a kinded view falls back.
- The layout item reads rsc +4,980 B of 5,120 B on the wave-1 throwaway.
- The fix makes an engine route 2-3 candidate placements when its first routes badly, up to about 270 ms per diagram,
  cached per diagram object. The plan's publish budget is under 40 ms (check-share-render, step 9), so the check
  measures that cost on every Worker and studio path before the merge.

**Calls on C's asks:**
1. **golden.json** is re-recorded in one commit at C's wave-1 merge. Only the two digests in `golden-pending.json` may
   move (water-cycle, cycle@1; bill-to-law, process@1); the pending file is then deleted. The mechanism is accepted.
2. **E's 'e P3 ledger controls' gate** fails on merged trees by 92-106 B against its 64 B tolerance. The planted 2 KiB
   in project.ts shifts a neighbouring item's gzip window; no item grows. Before the wave-1 merge, E's next pass makes
   the control robust to window placement. It still fails a planted growth outside every item, and E records the
   reasoning and the new tolerance.
3. **presentation.ts** (ROUTE_PATH, routesFor; +120 B rsc, 0 B ssr against E) gets its own item, 0.15 KiB on one copy.
   E takes it from the item with the most measured slack, keeping D35's 1 KiB per copy whole. If none can give it,
   presentation.ts joins the layout item. T stays 42 KiB.

## 23 Oct 2026, evening: WS-Bb's batches 1-2 and the first name-it pre-screen

**Where Bb stands (5039c73, pushed; the name-it records at 95f4f53):**
- The 22 Oct calls are applied:
  - draft folders follow the batches;
  - `thresholds.json` adopted: G8 and M gate, G6 and Mr report;
  - bot at 0.64, with vector_store's 0.681 a recorded near-neighbour.
- p3-Ba2's signatures are in: lineEnds takes the compile report, validateShape the floats.
- **Batch 1:** 10 of 10 drawn on kit 2, every gate green on each one's last round.
- **Batch 2:** 2 of 10 drawn in the Person v2 style (medic, chef). The other eight have briefs, sidecars and specs, but
  the kit refuses them until WS-Ba's step-5 props land (`p3-B0`).
- Reviews found 4 blocking items, all fixed:
  - a false "one scale" craft rule;
  - records that did not name their name-it renders;
  - minute counts that did not reproduce, now null where not measured;
  - a planted folder check that did not exist.
- Spec bytes: batch 1 averages about 123 B gzip a spec, against the 109 B the full-specs item assumed.

**The name-it pre-screen (D33 step 8), run by the integrator.**
- The builder's session could not start a helper that sees only the render. The integrator ran 12 fresh-context
  helpers, each given one render under a neutral name and the skill's prompt, and recorded every answer with
  `shape-draft --name-it`.
- The tool scores a hit only when a whole guess equals a synonym after folding, as D7 says, so it recorded no hit.
- **The integrator's adjudication for the pre-screen.** D7 gives ambiguous answers to the owner at the exit, and the
  pre-screen needs the same judgement, so the integrator rules it. A guess hits when it names the item's object as its
  head noun inside a longer phrase. A class word alone ("molecule", "person") never hits. On that reading:
  - **3 of 12 hit at 64 px:** syringe ("syringe with blood"), x_ray_film ("x-ray of a bone"), plated_dish ("dish of food
    on a plate").
  - **9 miss:**
    - co2_molecule ("molecule", hedged between CO2 and H2O);
    - o2_molecule ("molecule");
    - dendritic_cell ("starfish");
    - glucose_ring ("network graph");
    - immune_cell ("lidded bowl", "user avatar");
    - order_ticket ("receipt", "invoice");
    - ticket_rail ("fence", "lockers");
    - person_chef ("toy soldier");
    - person_medic ("person on a pedestal with a red heart": the cross reads as a heart).
  - D7's exit needs 80% at 64 px. Today's drafts are far from it, which is what the pre-screen is for.

**Calls:**
1. **G8 gates** in `thresholds.json`, as D6 says once T is recorded. Confirmed.
2. **C08 stands.** The syringe's G6 (d) mark on the red dose read as a syringe at all three sizes.
3. **For WS-Bb's next pass:**
   - record the integrator's adjudication on each round's nameIt (who, which guess, why), and let `--stage` accept an
     adjudicated hit;
   - stage the 3 hits;
   - redraw the 9 misses within their cycle caps. glucose_ring and syringe were at the cycle-1 cap; glucose_ring goes
     as stuck unless the owner directs a redraw. At most 2 stuck per batch.
   - Each new round gets a new pre-screen from the integrator.
4. **For WS-Ba's step 5 (`p3-B0`):**
   - fit a figure on its bare extent, or add a prop scale, so people share one scale;
   - grow medic_cross to at least 12 units at the default size, and make it read as a cross, not a heart, at 24-64 px.
5. **Records' tokens and minutes may be null** when not measured, an accepted deviation from 3.17's `number`.
6. **The owner approves the draft synonym lists** (items.json, about 15 minutes) before the round-1 freeze (days
   20-22). The batch sheets go to the owner once a batch is staged.

## 25 Oct 2026: the runs restarted, then paused on purpose before a session limit

The 23 Oct evening runs (E, Ba, the C verify) were cut off by a usage limit at about 19:30 UTC. No work ran on
Sat 24 Oct. The plan counts weekdays only, so no plan day was lost. On 25 Oct the container restarted, 4.4 GB of
22 Oct review scratch was deleted for disk space, and four runs restarted at about 11:50 UTC. At 13:30 UTC the
integrator stopped all four, ahead of a session limit. Every commit is pushed. The fixers' half-done edits stay in
their worktrees and are also pushed on backup branches (not reviewed, never merged).

| Stream | Pushed head | Where it stands |
|---|---|---|
| WS-C | af8c926 | Verify found 2 blocking items. (1) `cleanest()` runs the route search inside `layout()`. On stored lessons the engine runs 50-600x over its section 7 budget (up to 330 ms against 5 ms), and a kinded share's publish takes up to 676 ms against 40 ms; no check reaches that path. (2) On a crowded docked side, a routed end lands 0.7 units from the ring arc's dock. The fix pass starts next. Engine 1 does not freeze until both are fixed. |
| WS-E | 365deb9 | Steps 2-6 are done; the budgets review found nothing blocking. The controls review found 1 blocking item: the ledger misses Worker modules that are not .js (a planted `.mjs` chunk passes). The fix is in progress; backup `wip/p3-backup/E-platform-fixer2`. |
| WS-Ba | 2aeefd8 | p3-B0's steps 5-6 are built: the 12 props, one people scale, the G0 doubled-back tube, the CPU-time caps, the guards and the floats switch. Not yet reviewed, so not yet tagged. |
| WS-Bb | 400d407 | Rulings recorded; syringe and x_ray_film staged. plated_dish was not staged: its 64 px answers do not name a dish, and the review confirmed that refusal. 6 redraws were made; glucose_ring is stuck. Batch 3 is drafted. The renders for the round-2 name-it pre-screen are made (22742ac). One blocking item is being fixed: immune_cell's redraw drew a neutrophil, but the item means lymphocytes. Backup `wip/p3-backup/Bb-specs-fixer3`. |

WS-Bb disclosed two recursive searches that read held-out files without printing any of their lines. They are
recorded as entry 8 of `p3-exposures.md`.

**On resume:** the four runs continue from their cached reviews: the C fix, E's fix 2, Ba's two reviews, and Bb's
fix 3. Then the round-2 name-it pre-screen, the `p3-B0` tag, D's and F's next passes, and the wave-1 merge on Mon 2 Nov.

## 29 Oct 2026: the container reset, and the owner's fast track

**The reset.** Between 25 and 29 Oct the container was reclaimed, and the scratch area went with it:
- the integrator's tools;
- the stream worktrees;
- the held-out kit film and its sealed answer.

Every pushed commit survived, and so did the fixers' backup branches. The integrator rebuilt the worktrees and the
tools (`heavy.sh`, `check-engine-dev.sh` and the credential-stripping wrappers) on 29 Oct. No plan day was lost to
building before 26 Oct, but 26-28 Oct ran nothing.

**The owner, 29 Oct:** "make the quickest path to go live" and "I approve everything that is due my review for this
session, so you move fast". The decisions and the new sequence are in `docs/strategy/p3-fast-track.md`, which now
overrides plan 8.1's calendar. In short:
- **The model check replaces the human blind rounds.** 5 helpers at 64 px and 5 at 32 px, with D7's bar, one
  redraw, then retirement.
- **The scene pilot pauses until P3 is live.** The 22 Oct held-out commitment is void, because its salt is lost.
- **The owner merges `fix/export-launch` into develop.**
- **The owner reviews all 10 templates' facts.**
- **Merges on this branch no longer wait for a date.** The picture cutoff is Thu 5 Nov.
- **Go-live target: about Thu 12 Nov.** The plan had Fri 18 Dec.

## 29 Oct 2026, afternoon: the first model check (batches 1, 3 and 4)

The integrator ran the fast track's model check (1.2) on WS-Bb's packs 1-c1, 3-c1 and 4-c1 (809593e):
- **The panel.** 10 fresh-context helpers per pack (5 at 64 px, 5 at 32 px), 30 helpers in all.
- **What each saw.** Only that pack's renders for one size, copied under random names into a folder with no mapping.
- **The record.** Every answer, the mapping and the adjudication are in
  `docs/evaluations/blind-naming-2026-11/model-check/c1.json`.

**Adjudication.** The 23 Oct head-noun rule applies. A class word alone never hits. A hedged guess ("A / B",
"A (B)") counts by its first answer only. No synonym list was changed after the guesses were seen.

**Result: 14 of 30 pass the 2-of-5 floor at 64 px.** Pooled recognition is 44% at 64 px and 22% at 32 px, against the
bars of 80% and 60%.

| Pack | Pass the floor (64 px hits, 32 px hits) | Under the floor |
|---|---|---|
| 1-c1 | plated_dish (3, 5), syringe (5, 1), x_ray_film (5, 0) | co2_molecule, dendritic_cell, glucose_ring, immune_cell, o2_molecule, order_ticket, ticket_rail |
| 3-c1 | ambulance (5, 5), bill_scroll (5, 1), blood_sample (2, 0), triage_tag (5, 2), veto_stamp (5, 0) | capitol_dome (1), chamber, committee_table, law_book, process_step |
| 4-c1 | heart_monitor (5, 5), pill_bottle (5, 0), podium (5, 5), signing_pen (5, 0), stock_pot (5, 5), stove_range (5, 4) | antibody, dining_table, heat_pass, person_seated |

How the misses read:
- **Batch 1:** the molecules read as "molecule" or "dumbbell". immune_cell reads as "button", ticket_rail as "coat
  rack", order_ticket as "medicine bottle".
- **Batch 3:** chamber reads as "arch bridge", law_book as "hammer in a box", process_step as "folder".
- **Batch 4:** antibody reads as "letter Y" or "pipe fitting", dining_table as "pet bowl stand", heat_pass as "wooden
  block", person_seated as "car seat".

**Calls:**
1. **glucose_ring is retired.** It was stuck at its cycle cap, it failed the floor, and it keeps its library icon.
2. **The other 15 under the floor get their one redraw,** checked in each batch's c2. An item under the floor again is
   retired. o2_molecule and order_ticket open a new cycle for this redraw.
3. **Seven items pass the floor but are weak at 32 px** (1 of 5 or fewer): syringe, x_ray_film, bill_scroll,
   blood_sample, veto_stamp, pill_bottle and signing_pen. They are redrawn for 32 px in the same round. If the c2
   drawing does worse at 64 px than c1, the c1 drawing stands.
4. **After c2, the pooled bars are taken over the survivors,** and the weakest are retired until 80% at 64 px and 60% at
   32 px hold. Every retired item keeps its library icon.
5. **A limit of the method.** The helpers' answers converge, and often all 5 give the same guess, so 5 helpers are less
   independent than 5 people. The exit report says so.
6. **WS-Bb's draft-list fixes stand (133bf4d):** "table" moves to the shared class words, and "dais" leaves podium's
   list. The labels "Pass" and "Stove" wait for their redraw.

## 29 Oct 2026, about 14:35 UTC: paused by the owner

The owner paused P3 to save bandwidth for another project. Every run was stopped and no check-in is scheduled. Every
commit is pushed. Uncommitted edits are on backup branches, unreviewed and never merged.

| Stream | Pushed head | Where it stopped |
|---|---|---|
| WS-C | 1be4cc9 | Both blocking items fixed by the builder; reviews and fix pass part-way. Uncommitted routing.ts edit: `wip/p3-backup/C-structure-0429` |
| WS-E | 301e6ad | The non-.js ledger fix built; reviews and fix pass part-way. Uncommitted check-startup.ts edit: `wip/p3-backup/E-platform-0429` |
| WS-Ba | 7207e9d | p3-B0 candidate (edca5e9) and P14 (7207e9d) built, not yet reviewed or tagged. Uncommitted seat.ts edit: `wip/p3-backup/Ba-kit-0429` |
| WS-Bb | a455c7e | The c2 redraws for batches 1, 3 and 4 in progress (the first model check is in c1.json) |
| WS-Bb (second builder) | f0e7147 on `wip/p3-Bb-new` | Batches 5-7 being drafted |
| WS-F | 358b106 | All 10 templates and the owner's fact sheet built; fix pass part-way |
| Cross-browser | 60ed04d on `wip/p3-backup/xb-crossbrowser` | Not reviewed. `fix/export-launch` itself is unchanged at e19ccba, the commit the owner merges |
| WS-A, D, G, pilot | a90e945, 0259752, cd73741, e73ec1a | Unchanged (the pilot is paused until P3 is live) |

**To resume.**
1. Rebuild the tools from `docs/strategy/p3-integrator-tools/` (see its README).
2. Relaunch each stream with `p3-stream-v5.js` and its args in `args/`, starting from the heads above. Each builder
   first reads its backup branch, keeping what is sound.
3. The plan to go-live is `p3-fast-track.md`. Its dates move by however long the pause lasts.
