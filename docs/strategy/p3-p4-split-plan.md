# P3 amendment: split by topic (diagrams for human processes, scenes for physical mechanisms)

Written 21 Oct 2026 by the architect against `claude/p3-explain-anything` at **6333177**, and revised the same day after
two reviews (section 9). It amends `docs/strategy/p3-explain-anything-plan.md` ("the plan") and the P3 and P4 parts of
`scratchpad/plan/phase-plan.md`. Where they differ, this file wins; everything it does not name stands, including the
integrator log's calls of 21 Oct. It becomes `docs/strategy/p3-p4-split-plan.md`, and section 0 becomes
`docs/strategy/p3-p4-owner-brief.md`.

It answers the owner's call of 21 Oct (integrator log :69-73): P3's layouts stay for human processes, and physical "how
it works" topics get a scene, through an early "lesson to scene" pilot of the explainers engine (P4). It takes the
**smallest re-scope** that does this. P3's pictures, matching test, fixtures and templates stay as approved on 20 Oct;
what is new is the lesson path, the pilot and the export fixes. Decisions are **S1-S23**. Owner questions are
**Q29-Q34**, plus **Q17 again**.

Until the owner answers on Fri 23 Oct, builders do only the work that every answer shares (marked *shared* in section
8). No held-out row of `founder77.json` and no row of `fresh-p3.json` was opened to write this, and no paid API was
called.

---

## 0. Owner brief (plain words)

**What happened.** On 21 Oct the product turned "How a volcano's lava fountain works" into a row of 10 cards. You called
it "a non-meaning workflow" and preferred the kit's film. You chose to split by topic.

**What changes.**
- **People and organisations** (restaurants, hospitals, laws, fundraising) keep Phase 3's diagrams. Nothing you
  approved on 20 Oct changes: 70 pictures, the matching test, the 5 test topics and the 10 templates.
- **Nature, the body and machines.** The Lesson tab adds a line that says plainly what the diagram will be. A free word
  list picks the line as you type. It costs nothing and, under the recommended answer to Q29, never blocks a draw.
- **A scene test.** It runs for 3 weeks, beside the launch and outside the product's code, and checks whether the
  product can make a kit-quality scene from a topic. If it passes, Phase 4 (the films engine) starts Thu 19 Nov instead
  of Thu 3 Dec.
- **Video fixes.** Three fixes to exported videos ship before the 5 Nov launch.

**What we checked first.** On 20 Oct, lessons about people were drawn as chains too. The election count used a
stand-in picture for 11 of its 12 steps, and 9 of its 11 links were a plain "next step". On Thu 22 Oct you get that
lesson, the restaurant lesson and the volcano lesson as videos, redrawn from the 20 Oct results at no cost. Q30 is about
what you see in them.

**Your four decisions, by Fri 23 Oct** (✔ recommended, ✘ alternative; about 35 min with the videos)

1. **Q29. What does a typed lesson about nature, the body or a machine get until scenes exist?**
   - ✔ It still draws for 1 credit, but first says: "How-it-works topic: this draws its steps as cards, not a picture of
     the thing." That is the chain you saw on 21 Oct. When a free template matches (water cycle, photosynthesis,
     vaccine), it is offered alongside. Topics about people see nothing new.
   - ✘ No paid draw for body topics. On 20 Oct they used stand-in pictures for 58 of 78 steps, against 21 of 109 for
     other nature topics. The button would become the note and the template, at 0 credits. The cost: the vaccine,
     Phase 2's test lesson, could no longer be drawn, so the Lesson-tab browser tests and the tab's example text would
     change.
   - ✘ No paid draw for any physical topic. The cost is the same.
2. **Q30. Should lessons about people offer a layout after drawing?**
   - ✔ After such a lesson is drawn, a one-line hint offers "Show as journey, timeline or cycle". It is free and you
     pick. If the layout does not fit, the chain stays.
   - ✘ No hint. Layouts then reach people only through templates and the Show-as menu, as approved on 20 Oct.
3. **Q31. Should the scene test run now?**
   - ✔ Yes, Mon 26 Oct to Fri 13 Nov, in the marketing folder only.
     - It spends at most $5 on the test account.
     - It needs one extra kit film on a body topic, made only for the test and never posted. That is an exception to
       the daily rules, which you approve here.
     - Your time: 50 min on Wed 11 Nov to score 11 short videos on your phone, and 10 min on Fri 13 Nov.
   - ✘ After launch: Mon 9 Nov to Fri 27 Nov, and Phase 4 starts 3 Dec as planned.
4. **Q32. Which video fixes ship before the 5 Nov launch?**
   - ✔ Three ship before launch:
     - louder sound, at the kit's level (about -15 LUFS, or at least -17 if the limiter is not clean by 28 Oct);
     - an end card that no longer covers the last caption;
     - a note in the video dialog: "Wide diagrams read best in 16:9 or 1:1".

     Two wait. The tall-video camera ships after launch. The fix for captions cut off at the edge ships with Phase 3,
     as you approved for Q8.
   - ✘ Only the end-card fix before launch; the sound after.

**Later.**
- **Fri 13 Nov:** the test's verdict and Phase 4's plan (Q33).
- **Wed 9 Dec:** the headline, asked again because physical topics now work differently (Q17).
- **Fri 15 Jan, only if the test passes:** who gets scene lessons, and at what price (Q34). A short scene at 1 credit
  would undercut the 10-credit film.

The web address in the free badge moves to the launch team's list, with the default to keep it.

**Your time.** The split adds about 1 h 50 min before the holidays: 35 min this week, 15 min in the week of 26 Oct and
1 h in the week of 9 Nov. No week goes over 5 h:
- recruiting the first naming group moves from the week of 9 Nov to the week of 26 Oct;
- Phase 4's own reviews move to the week of 11 Jan.

The other 14 of your 15 answers of 20 Oct stand.

---

## 1. Decisions

| # | Topic | Decision | Proven by |
|---|---|---|---|
| S1 | The split rule | Classify by the cause of each step. **process**: people or organisations act by rules, decisions and handovers of orders, tickets, ballots, money or documents → diagram. **mechanism**: matter, energy, organs, organisms or machines act by physical, chemical or biological causes → scene. **mixed**: a person-run chain of physical changes (recycling, baking, a broadcast chain) or a who-eats-whom network → diagram. **unknown** (no cue, non-English) → diagram. The Domain does not decide: of the 11 `health` lessons on 20 Oct, 7 are physical and 4 human process, and the recycling lessons drew mostly under `physical` (the 11 domains are listed at lib/ir/resolve-icon.ts:31). | `side.json` verdicts (App A.3) |
| S2 | The router | `lessonSide(i: LessonInput)` lives in a new `lib/architecture/lesson-side.ts` and returns `{cls, side, category?, cues}`. `category` comes from a closed list: earth, weather, space, body, life, machine, chemistry. It uses fixed word lists in two verb classes. **Human-only verbs** (name, recall, monitor, approve, vote, hire, sell, pay, register, publish, order, forecast, warn, prepare, count) keep a line on the diagram side whatever its nouns. **Shared verbs** (pass, respond, deliver, test, sort, handle, treat, serve, issue, match, report, plan, decide, review) count as process only with a person or institution subject. Then people and institution nouns are weighed against the 7 mechanism groups. A topic is one line. An outline or script is judged on its first 40 lines (LESSON_DRAFT.maxLines) and gets the chip only with 2 or more decided lines and a 2/3 majority. The router runs in the browser as the user types, as `lessonProblem` does (lesson-prompt.ts:72-76, used at studio-tab.tsx:200). It imports no model code and not resolve-icon.ts, and no Worker module imports it. It is at most 2.5 KiB gzip, loaded with the Lesson tab behind the SSR guard, and is a line in the byte ledger. | check-lesson-side |
| S3 | P3 sends nothing new | In P3 the router changes only what the screen shows. The request body stays `{lesson:{kind,text},requestId}`. Under Q29's ✔, the button stays "Draw it · 1 credit" (studio-tab.tsx:252); `TabDraft.lesson` stays `{kind,text}` (:36) and the placeholder stays "How a vaccine trains the immune system" (:233). Untouched: `parseLessonBody` (lib/architecture/lesson.ts:20-26), `app/api/generate/route.ts`, both prompts and the Domain list (plan:195, D15). So check-explain.ts:97, R21 (check-switches.ts:460-488) and check-switches-browser.mjs:226-261 pass as they are; passing unchanged is the proof. A `side` key on the request belongs to P4 (S16). | the unchanged rows |
| S4 | The chip | For a mechanism topic, a separate element sits under the editor (`components/studio/lesson-side-chip.tsx`, lazy): "How-it-works topic: this draws its steps as cards, not a picture of the thing." Beside it, "Open the <name> template" appears when one of the 3 physical templates matches (free, `/?template=<id>`, D19), once F's template route lists it (days 18-20). Q29 sets whether the Draw button stays (✔) or gives way to the note for body or for all physical topics. The chip carries **no forward-looking note** ("scenes are coming") until the owner approves its wording with a dated plan for that category (Q33, Q34). Process, mixed and unknown topics get no chip. The copy keeps LESSON_COPY's neutral rule: it never calls a topic unsuitable. | browser rows (App A.5) |
| S5 | Demand counts | 21 closed events, `scene-<category>-<shown\|steps\|left>`, each at most 21 characters (today's longest event, `kit-composer-linkedin`, is 21). They are composed like `KIT_EVENTS` (lib/studio/referrals.ts:6-9) and appended to `EVENTS` (:10), with no schema change and no topic text. The Worker checks them through `isEvent` (app/api/events/route.ts:3), so it grows by at most 0.3 KB raw, a ledger line. The events count the categories the chip was shown for. So they rank **scene families, not packs**, and never see a topic the router missed. They mean something only from `on` (18 Dec): before then, only staff see the Lesson tab. | check-lesson-side; ledger |
| S6 | Router gate (new P3 exit 7) | On the dev corpus `scripts/fixtures/lesson/side.json` and its traps: **0 human-process topics shown the chip, and 0 topics of the owner's named groups (earth, weather, space, body, machines) without it**. Mixed and unknown topics are reported. The blind set `side-heldout.json` is scored once and **reported**, and its misses are then added to dev. It gates nothing in P3, because a wrong chip changes a note, never what is drawn or charged. The strict blind gate (0 human-process topics sent to a scene) belongs to P4, on a fresh blind set, where a false positive costs a scene. | check-lesson-side; the integrator's held-out run |
| S7 | The vaccine | Vaccine lessons are on the scene side ("the body") and show the chip, but still draw as today if Q29's ✔ holds. The vaccine template stays a diagram. The placeholder stays until P4 serves scenes. | S3's rows |
| S8 | P3's content stays | These stay as approved: 70 pictures (57 objects and 13 people); exit 1 on all 77 founder cases; the fresh set as sent (c27c716); the 5 exit-3 fixtures, the water cycle among them; the 10 templates and their fact review (Q21). The 3 reviews now with the owner (the fresh set, the founder77 amendment, `expected.json` at 6833fcc) stay as sent. The full physical cut is App B.1's alternative, with its cost. | the plan as approved |
| S9 | Lessons about people | D15 stands: a lesson draws the default chain, plus `kind process` on a feedback relation. **If Q30 is yes:** after a process-class lesson is drawn, a one-line hint opens P3's Show-as control (`components/studio/view-control.tsx`) on journey, timeline and cycle. The user picks, at 0 credits. Where the engine cannot lay the lesson out in that kind, the control says so and the chain stays. There is no inference and no prompt change. At most 1 day in wave 2 (C builds, D reviews). | a check-studio row |
| S10 | Lesson pacing | The lesson chain fills `say=` from each arrival component's evidence line (deterministic, at most 240 characters, no prompt change). The new `lib/ir/lesson-say.ts` is called once at generate-compact.ts:284, beside `withFeedbackKind` (`lib/ir/lesson-view.ts`, plan :1188-1190). **It changes every lesson's result**: the IR becomes version 2 with `say=` (lib/ir/compile.ts:74, :134). So it belongs to A (generate-compact.ts is A's file, plan :2156) and lands in wave 2, after D's schedule. In the same commit, A lists and re-bases every row whose expected lesson result changes, with E reviewing. If any row in check-switches.ts (a P1 file) would change, S10 waits for P1's owner. Worker cost: at most 0.5 KB raw, in A's ledger line. In the 21 Oct 9:16 export, the caption card was still typing or empty at 4 s and 14 s. | check-explain lesson rows; check-captions |
| S11 | Scene pilot: where | Branch `wip/p4-scene-pilot` from `origin/explainer/2026-10-21` (2ec1822; merge base with develop 87372f1), so the lava cut reproduces on its own kit. Code goes only in `marketing/explainers/kit/spec/**` and `marketing/explainers/pilot/**`. It edits nothing in `kit/src/**` (a gap is logged, not patched), no product file (`app`, `lib`, `components`, `scripts`, `config`) and no daily branch. The product code the probe needs is copied into `pilot/vendor/` with its source commit: about 70 lines of video-export.ts (`svgImage` :44, the audio pick :156-173, `pickCodec` :176-187), plus loudness.ts. None of these is exported today. Builders use mocks; the integrator runs the live arms. | App C |
| S12 | ExplainerSpec v0 | The model writes **JSON, never code**: strict zod, a closed vocabulary, no defaults written in, content-hashed (the discipline of lib/shapes/spec.ts). It is compiled in the browser to a kit `K.World`. It has about 13 part kinds placed by relation, not by coordinates. It has 16 phenomena: the kit's 12, plus jet, plume, bubbles and swell lifted from lava world.ts. It also has channels, beats and shots, solved per aspect by kit/src/cam.ts `shotFit` (:68) inside the safe box, plus honesty tags and fact ids. Cuts: long, short, xDrop and a new **lesson** cut of 60-90 s. No kit cut is under 129 s (ledger.json). Lava as a spec is estimated at 8-12 KB, against 48,873 B of TypeScript. | App C.2 |
| S13 | Model and cost per scene lesson | **Pack fill** (the world is given): a Haiku 5.5 draft, the Haiku fill, at most 1 repair, and **one batched** Haiku fact-check of every sentence against the pack's fact sheet. That is about 20k tokens in and 7k out, **$0.003-0.006**, and 25-30 s at the 21 Oct record's Haiku output rate (about 225-290 tokens a second). Per-sentence checks (P6's design, phase-plan.md:437) would add 10-15 calls a lesson; P6 decides. **Compose within a family** (Sonnet 5.5 writes parts and beats): **$0.08-0.13** and an estimated 1-2.5 min. Prices are lib/architecture/claude.ts:23-27. Opus stays offline. **Baseline:** a matched pack's pre-authored lesson cut costs $0 and adds no science risk, and the verdict states what model-written beats add over it. | the pilot arms |
| S14 | Where scenes render | The Worker does auth, credits, the model calls, zod validation of the spec and storage. It holds no engine bytes (P4 exit 10). The client compiles, lints, plays and exports. The engine is 45-57 KB gzip per topic plus isogen.js at 7.3 KB, which loads first (iso.ts:13), all through `import()` only. At request time only the static lint can run, because kit QA (qa.mjs) needs a full frame capture. P4 exports through P3's `ExportSource`, generalised after `p3-shared` (8.6 rule 5), and never through a copy. | App C.3 |
| S15 | Pilot gates | **Pass** needs all four (App C.5 defines every measure). **(1) Expressiveness:** the 5 topics render from specs with 0 lines outside `kit/spec/**` and the spec JSON. El Niño and northern lights each add at most 200 single-use kit/spec lines after the `pilot-grammar-v0` tag. The held-out port from `pilot-family-v0` adds at most 100 and takes at most 1 builder day. Each spec is at most 25 KB, kit QA is green, and every beat is within ±0.5 s of the kit's long and short timelines. The owner scores at least 8 on each of the 3 scales for every hand-port's lesson cut. **(2) Pack fill:** at least 80% of its 18 runs pass the static lint within 1 repair and then full kit QA. 0 numbers lack a fact id. The Haiku mean is at most $0.01. **(3) Compose:** on the held-out topic (required) and on at least 1 of El Niño and northern lights, the owner scores at least 6 on each scale and answers "carries meaning" yes, with 0 major science errors. **(4) Render:** each topic's lesson cut exports end to end in the browser, fonts and sound included. A 60 s 16:9 takes at most 2.5 min and a 90 s 9:16 at most 3 min on this 4-core box. The MP4 reads -15 ±1 LUFS at or below -1 dBTP. **Narrow:** (1), (2) and (4) pass and (3) fails, so scenes come from packs only. **Kill:** 2 or more of the 3 non-design topics break (1)'s line caps or need code outside kit/spec, or the held-out port takes more than 2 builder days, or (4) misses by 2x. **Early kill** (the integrator, mechanically, Fri 30 Oct): if both El Niño and northern lights break (1)'s caps, days 6-10 and the spend stop. | App C.5 |
| S16 | P4 after the pilot | **Pass or narrow.** P4 starts **Thu 19 Nov from `p3-shared`** (so Q19 stands) on lane B, in `lib/explainer/**`, and touches D25 files only through P4's ownership after the tag. Its engine is the pilot's grammar. Its packs are wind.hawt@1 and comsat.geo@1 (phase-plan.md:386), plus lava, El Niño, northern lights and the held-out body topic. **Coverage:** these packs match 1 of the 18 physical lessons in the 20 Oct corpus (the volcano) and at most 1 of its 7 body lessons. So P4's next packs come from the corpus's body topics and the S5 counts. Scene lessons sit behind `EXPLAINERS=staff`. An admitted viewer gets a manual "Make a scene" on every lesson, so a topic the router missed can still ask. It sends `lesson.side: 'scene'`, and a pack match then serves pack fill or the pack's pre-authored lesson cut, whichever scored higher on 11 Nov. A topic with no match is declined at 0 credits. Builder work takes about 5-5.5 of the 7 weeks and ends around 24-29 Dec. P4's owner reviews (phase-plan.md:393: the art and science re-review, the chrome, the next topics) fall on 11-15 Jan, after the 22 Dec – 11 Jan trough, so the exit is about Fri 15 Jan (was 27 Jan). **Kill.** P4 runs as phase-plan.md:376-407 from 3 Dec, with the pilot's gap log. Physical lessons keep the S4 chip with no forward-looking note. | the verdict memo, 13 Nov |
| S17 | Who gets scene lessons, at what price | Until Q34 is answered, scene lessons are Explainers. They follow the `EXPLAINERS` states in phase-plan.md:536 (off, staff, beta-affogato, beta-paid, on): staff in P4, Affogato in P6 (about 24 Feb), every plan in P7 (about mid-April). The matrix row gains: "`lesson.side` is ignored unread unless EXPLAINERS admits the viewer; an out-of-pack scene lesson is declined at 0 credits." Q34 states the price conflict: Explainers cost 10 credits because of pack amortisation (phase-plan.md:24, :76), and Affogato's price step waits on Explainers GA (:25). | the matrix row |
| S18 | Export fixes before 5 Nov | Built on `fix/export-launch` from develop 87372f1 and handed to P1's integrator by Thu 29 Oct. It touches no P1 file, and its video-export.ts edits stay off :237-242 (SAF-4). **(1) Loudness.** A new `lib/studio/loudness.ts` holds BS.1770 gated loudness, a 4x-oversampled true-peak meter and a look-ahead true-peak limiter. It is applied to the rendered `AudioBuffer` between `soundtrack()` and `encodeAudio()` (develop video-export.ts:252). The target is -15 LUFS and -2 dBTP before encoding (mix.mjs:13 keeps -2 dBTP for encoder overshoot). It is accepted on the MP4: -15 ±1 LUFS and at most -1.0 dBTP (ffmpeg ebur128). The 16 Oct synth export reads -21.3 LUFS and -6.2 dBTP, 15.1 dB apart, so plain gain capped at -1 dBTP reaches only -16.1 LUFS; the limiter takes about 2 dB off the peaks. **Fallback** if it is not clean by Wed 28 Oct: gain up to a -2 dBTP ceiling, about -17 LUFS on that file. Sound in the studio and on share pages is unchanged. **(2) End-card dip.** The frame fades out, then the card fades in (`cardAlpha`, develop video-layout.ts:36-41, and the blend in `draw()`). Segment lengths are unchanged. **(3) A video-dialog note** for 9:16 and 4:5 when the diagram is wider than 2:1: "Wide diagrams read best in 16:9 or 1:1." | check-loudness; check-video; App D |
| S19 | Export fixes that wait | **(a) The `follow` lens** for wide diagrams in tall presets (develop video-export.ts:57) gets a 1-day probe after the freeze. It ships in the first post-freeze release only if 9:16 component labels are at least their 16:9 size. It is gated on labels only, because the follow view is 360×430 units (story-player.ts:344) and side captions are not clamped on x (:211). **(b) The caption x clamp** stays in P3 (D11 and Q8; P3 story-player.ts:217, under D10's substitution, with no `RENDER_VERSION` bump). It reaches production with P3's merge into develop. On develop alone it would need a bump in P1's shares.ts:13, which redraws every stored share, and P4's RB-1 would redraw them again, so it is not chosen. S18 (3)'s note covers the gap. **(c) The badge address** is BADGE-1 by design; it goes on P1's owner list, with the default to keep it. **(d)** Lesson pacing is S10. **(e)** A true tall layout for wide diagrams goes to P3 WS-C or P4. **(f)** Scene export is P4's. | App D |
| S20 | Built once, shared by P3 and P4 | `lib/studio/captions.ts`, ported by WS-D from marketing/explainers/tools/subs.mjs. The 9:16 text-safe box, as one exported constant in video-layout.ts, pinned by a test to kit/src/frame.ts:10 (x 54-950, y 231-1497). `loudness.ts` (S18). Pacing stays two models: diagrams use D17's 2.5 words a second, and scenes use the kit's pace profiles. P4 compares their legibility. | check-captions; the pin test |
| S21 | Sequencing | P1 preempts everything, and nothing merges on 4-6 Nov. The pilot is a third stream from 26 Oct to 13 Nov (Q31). It touches no P1 or P3 file and asks no owner time before 11 Nov. At most 5 builder sessions run at once, and none starts between 23:00 and 03:00 UTC, so the daily explainer run (00:17 UTC, about 2.5 h) keeps its headroom. P3's calendar (plan 8.1) is unchanged except for WS-G in wave 1 and S9 and S10 in wave 2. | the integrator log |
| S22 | Headline | P3's exit flips `EXPLAIN=on` (D22) with the S4 chip. The headline is Q17, asked again on 9 Dec. The recommendation: "Show how anything works." waits until scene lessons are on for every signed-in account. The ban at check-pricing.ts:86 (`anything works\|show how (anything\|everything)\|explains? anything\|\bany (topic\|subject)\b`) stays. The plan's OG alt (:2413, a water-cycle diagram) ships only with the flip. | check-pricing |
| S23 | P4's path | P4's engine lives in `lib/explainer/**` (D25, 8.6 rule 8). phase-plan.md:382's `lib/explain/spec.ts` is wrong, because the render guard's regex matches `explain/`. | the check-render-golden guard |

---

## 2. The split rule and the topic router

**What the code does today.** Nothing in the lesson chain classifies the topic. `parseLessonBody` checks only the kind
and the length, and `subjectOf` (lib/ir/explain.ts:30-36) separates software from `general`. `LESSON_SYSTEM`
(lesson-prompt.ts:29-60, 1,238 tokens) asks for a cause-and-effect chain whatever the topic. In the 20 Oct eval, the
volcano lesson drew 13 components and 14 relations, 9 of them plain `sequence`. On 21 Oct, the lava fountain drew 10
components and 8 connections (record :50).

**The chain is not only a physical-topic problem.** On 20 Oct the human-process lessons were drawn as chains too:
- election-count: 11 of 12 icons generic, 9 of its 11 relations `sequence`;
- blood-donation: 11 of 12 generic; ambulance: 10 of 12; voting: 9 of 10; courts: 9 of 10; news-story: 7 of 9;
  restaurant-order: 5 of 7.

So the split's premise (that a diagram carries meaning for human processes) holds for P3's layouts, not for today's
typed lessons. That is why the owner sees three $0 redraws before answering (8.1 step 2) and why Q30 exists.

**Why a word list, not a model.**
- A free answer must arrive before the credit is reserved: route.ts:44 parses the lesson, :67 reserves the credit, :88
  runs the draft.
- A label from the draft call arrives after the reservation. It also changes the byte-identical `LESSON_SYSTEM` (ruled
  out by plan:195) and never sees a pasted script.
- A separate classify call costs about $0.00001 plus a round trip, also after the reservation.
- The word list costs $0 and runs in the browser.

**Which physical lessons draw worst.** Of the 18 physical lessons on 20 Oct, the 7 body lessons used generic stand-ins
for 58 of 78 components: vaccine-exit7 10/11, vaccine 8/10, heart 7/9, digestion 13/15, kidneys 12/12, lungs 6/8 and
fever 2/13. The other 11 used them for 21 of 109: water cycle 1/10, photosynthesis 2/12, volcano 4/13, tides 5/10,
earthquake 3/11, compost 1/11, rain 1/10, seed 1/8, moon phases 0/7, river 0/8 and bees 3/9. Even so, the volcano, at
4 of 13, was the one the owner called "non-meaning", so icon counts do not measure meaning. Q29's alternatives use the
body figures.

**The probe (throwaway Python, 428 terms; it has since been deleted).** On the 41 lessons it agreed on the side 37
times: 0 human process sent to scene, 0 physical sent to diagram, and 4 mixed sent to scene. On 46 other topics it agreed
41 times. Nouns alone sent 4 traps to scene, and a main-verb rule fixed them. The lists went with the probe, so these
figures cannot be audited and are indicative only. One author also wrote both the labels and the lists. WS-G commits its
own lists with the corpus, so every later figure can be audited. The reviews found verbs the probe's rule would misread
in both directions ("How food passes through the gut", "How a volcano is monitored"). That is why S2 splits the verbs
into two classes and App A.4 plants them as traps.

**How it is tested** (App A.5).
1. **`scripts/check-lesson-side.ts`** in check:engine: offline, deterministic and a few milliseconds. It runs the S6
   dev gate on `side.json`, about 20 planted traps in both directions, and guards (no model import, no resolve-icon
   import, the size cap, determinism, closed events).
2. **The unchanged rows.** R21 (check-switches.ts:460-488), check-switches-browser.mjs:226-261 and check-explain.ts:97
   run as they are. Their passing proves that the router sends nothing new.
3. **`scripts/check-lesson-side-browser.mjs`** on Chromium, WebKit and Firefox, under Q27. It checks:
   - the chip appears with 0 calls to /api/generate while typing;
   - the button label is the same with and without the chip;
   - the posted body equals `{lesson:{kind,text}}` plus `requestId`;
   - a process topic shows no chip;
   - the counter posts only closed events;
   - Q29's chosen draw behaviour.
4. **`side-heldout.json`** has 40 topics, at least 8 each of machines, body and human traps that share physical nouns.
   - One fresh session writes it and a second labels it, each given only S1's text. The owner rules only on their
     disagreements (about 10 min).
   - It stays off WS-G's branch until the `p3-G-lists` tag, and the integrator scores it once (S6).
5. **Optional and reported only:** an `eval-lesson --side` referee, one Haiku label per topic (about $0.001-0.002 per
   100 topics), run by the integrator with the owner's OK.

---

## 3. P3 re-scoped

**Stays as planned and approved.**
- All of WS-0 (merged, 3f4a78b) and every reviewed wave-0 branch (App B.2).
- WS-Ba, WS-Bb, WS-C, WS-D, WS-E and WS-F.
- The 70 pictures, exits 1-6, the fresh set, the 5 exit-3 fixtures, the 10 templates and section 7's budgets.
- D1-D37, except the rows below, and Appendix E.
- The three owner reviews due 28 Oct, as sent.

**Changes.**

| Item | Was | Now |
|---|---|---|
| new WS-G | — | the router and chip (S2-S6), about 2 days, merged in wave 1 (day 8) |
| new exit 7 | — | S6, plus: the lesson request body is unchanged (S3); the Worker grows by at most 0.3 KB raw for S5 and by 0 for the router; the client grows by at most 2.5 KiB gzip, lazy with the Lesson tab |
| D15 | default chain only | unchanged, plus Q30's user-chosen Show-as hint (S9) |
| D17 / lessons | lessons carry no `say=` | S10: `say=` from evidence lines, A's, wave 2 |
| D22 | a physical lesson draws a chain at `on` | the same draw behind the S4 chip, as Q29 sets |
| D23 / 8.7 | "Show how anything works." at the exit | Q17 again, 9 Dec (S22) |
| D25 / 8.6 | P4 from `p3-shared`, starting 3 Dec | P4 may start Thu 19 Nov from `p3-shared` if the pilot passes or narrows (S16; Q19 stands) |
| section 9 | owner time | section 6 |

**Exit 7 (new)** joins phase-plan.md:362-372's P3 list. The 5.1 gates stay.

---

## 4. The scene track: a "lesson to scene" pilot

**The reference.** The kit's lava world (2ec1822):
- world.ts is 668 lines and 48,873 B; script.md has 200 lines; topic.json has 106 lines with 14 sources.
- Its cuts run 307.97 s and 144.8 s (X trim 130 s) at -14.4 LUFS, QA green at qaVersion 2, and the session took about
  2 h 26 min.
- Only about 28% of world.ts would move into an engine: 8% kit boilerplate and 20% phenomena written inside the topic.
- About 320 lines are hand-placed geometry, choreography and label coordinates per aspect: 44 `K.A()` pairs, 30 `cam()`
  literals and about 692 numbers.
- Captions and labels are 5% of the bytes. The words are cheap; the scene is the expensive part.

The other reference worlds are of similar size (App C.1).

**The claim under test.** The product can make a kit-quality scene from a lesson topic if three things hold:
1. the model writes a constrained ExplainerSpec, never code (S12);
2. geometry, anchors and cameras live in scene families written offline;
3. at request time the model fills beats (pack fill) or, at most, sets a family's parts (compose).

Composing a new world from primitives at kit quality is not credible on this horizon. The pilot also tests the cheaper
baseline: serving a pack's pre-authored lesson cut with no model at all (S13).

**Topics.**
- Design set: wind-turbine and lava-fountain.
- Test set: El Niño and northern lights.
- Held out: one body organ (heart, lungs, kidneys or digestion), drawn by a recorded die roll. A separate session makes
  it as a kit film that is never posted and stays on a local branch until pilot day 6 (Q31).
- Body is the largest physical group in the lessons (7 of 18), and the kit has never drawn one.
- The builder writes a body family card from the corpus's 7 body lessons and freezes it before the reveal. The family is
  therefore designed for its candidates, as P4 will design families for demand. The pilot tests a new pack within a
  designed family, not an unseen family.

**Plan** (App C.4).
- **Days 1-5 (26-30 Oct):** the grammar, the compiler, and hand-ports of the 4 references, then the family card. The
  integrator makes the mechanical early-kill check on Fri 30 Oct; it needs no owner time.
- **Day 6 (Mon 2 Nov):** the compose arms, including the held-out topic from the family card only. Then the reveal and
  the timed held-out port.
- **Day 7 (Tue 3 Nov):** the pack-fill arms on the held-out port.
- **Days 8-10 (4-6 Nov):** rendering, offline kit QA (about 5 h of machine time), the end-to-end browser export gate and
  the blind sheets.
- **Wed 11 Nov:** owner blind review, 50 min.
- **Fri 13 Nov:** the verdict memo `docs/strategy/p4-scene-pilot-report.md` and the owner's verdict (Q33).

**Resources.** About 10 builder days and 1.5 integrator days. Live spend is about $2-2.50 for the 36 runs at
claude.ts prices, **capped at $5**. That sits inside the $20 a month evals-and-staging line (phase-plan.md:192),
alongside P3's referee runs and P1's smoke tests; the integrator reports November's total. Owner time is 1 h.

**Pass, narrow and kill:** S15. **What P4 becomes:** S16, S17 and App C.6.

---

## 5. Video export fixes from the 21 Oct test

All five defects are in production (develop = main = 87372f1) on every diagram export, not only on lessons.
Production's lesson mode is off, so the volcano chain itself appears only on staging.

| Defect | Cause (develop) | Fix | When |
|---|---|---|---|
| Sound at -24.9 LUFS (the kit's is -14.4) | `soundtrack()` renders sparse cues with no normalisation (story-sound.ts:54-65); the 16 Oct synth export reads -21.3 LUFS and -6.2 dBTP | S18 (1): a true-peak limiter plus normalisation, accepted on the MP4 | **before 5 Nov** (fallback about -17 LUFS) |
| The end-card logo over the last caption | the card cross-fades over the full frame for 0.45 s (`cardAlpha`, video-layout.ts:36-41) | S18 (2): a dip | **before 5 Nov** |
| 9:16 thin strip with unreadable labels | the diagram fits a 1080×1544 rect by width (video-layout.ts:49-53); a 2.38:1 chain fills about 454 px (29%), with labels at 56% of their 16:9 size | S18 (3): the dialog note; S19 (a): the `follow` lens; a tall layout later | note **before 5 Nov**; lens after the freeze |
| A caption cut off at the left | `place()` clamps y but not x for side captions (story-player.ts:211); textScale is 2.92 at 9:16 | S19 (b): the clamp in P3; the note covers the gap | with P3's merge into develop |
| The badge shows the web address | free 9:16 and 4:5 footers print it (video-export.ts:94), and so do free end cards (:120); BADGE-1 by design | S19 (c): P1's owner list, default keep | P1's call |

**Coordination with P1.** P1 owns `shares.ts` and `config/*.json`, and watches video-export.ts:237-242 and
studio-tab.tsx. The fix branch touches neither P1 file. It is handed to P1's integrator by Thu 29 Oct to ride P1's last
pre-freeze release (by Tue 3 Nov). If P1 cannot take it, it waits for the first release after the freeze, and nothing
lands on 4-6 Nov. It reaches P2 at P2's P1 sync (9 Nov) and P3 at the day-14 forward merge. The `follow` lens is new
framing for every wide 9:16 export, so it never rides the launch release.

---

## 6. Sequencing beside P1, and the owner's time

| Dates | P1 | P3 | Scene pilot | Export fixes |
|---|---|---|---|---|
| Thu 22 – Fri 23 Oct | lanes A+B | the integrator: brief, three $0 redraws, this file | — | L builds (*shared*) |
| 26-30 Oct (P3 days 3-7) | lanes A+B | the wave as planned, plus WS-G; the fresh-set freeze on day 6 as planned | days 1-5; the held-out film 27-29 Oct; the early-kill check Fri 30 | to P1 by Thu 29 |
| 2-3 Nov (days 8-9) | last release by Tue 3 | wave 1, with G, on day 8 | days 6-7: live arms (scripted, about 40 + 10 min), held-out port | in P1's last release |
| 4-6 Nov (days 10-12) | **freeze**; sales open Thu 5 | no merges | days 8-10: render, kit QA, export gate, sheets | — |
| 9-13 Nov (days 13-17) | done | P2 sync on day 13; forward merge on day 14; wave 2 (S9, S10) | owner review Wed 11; verdict Fri 13 | the lens probe, then the first post-freeze release |
| 16-20 Nov | — | `p3-shared` on day 20 (Wed 18) | P4 starts Thu 19 (pass or narrow) | — |
| 7-11 Dec | — | exit work; Q17; then P3 merges into develop behind P2 (plan 8.1, "After") | P4 builds | the caption clamp reaches production with that merge |
| Fri 18 Dec | — | the flip (8.7) | — | — |
| 11-15 Jan | — | — | P4's owner reviews; exit about 15 Jan; Q34 | — |

Between 26 Oct and 6 Nov, P1 (lanes A and B), P3 and the pilot make more streams than phase-plan.md:114's two-lane rule
allows. Q31 asks about this. The rule exists because of the owner's review load, so the pilot asks no owner time before
11 Nov.

**Owner time per week** (5 h cap, R12). The P3 column is section 9 of the plan, less the decisions answered on 20 Oct.
P1's hours are the plan's estimates, which the integrator confirms with P1 by day 8.

| Week | Split items | P3 inputs still due | P1 | P2 | P4 | Combined |
|---|---|---|---|---|---|---|
| 21-23 Oct | brief, 3 videos, Q29-Q32 (35 min) | — | 1.5 | — | — | 2.1 |
| 26-30 Oct | contested router verdicts and blind-set disagreements (15 min) | fresh set and amendment (1.5 h); `expected.json` (10 min); P go/no-go (15 min); naming-pilot recruiting (15 min); **cohort-1 recruiting (45 min, moved from 9-13 Nov)** | 1 | — | — | 4.2 |
| 2-6 Nov | — | — | 1 | — | — | 1.0 |
| 9-13 Nov | pilot blind review (50 min); verdict, Q33 (10 min) | batches 1-3 (3 h); naming-pilot adjudication (10 min); engaging the science reviewer (10 min) | 0.5 | — | — | 4.8 |
| 16-20 Nov | — | batches 4-7 (4 h); round-1 synonym lists (15 min) | 0.5 | — | 0 | 4.75 |
| 23-27 Nov | — | round-1 adjudication (30 min); fact review of 6 templates (55 min); cohort-2 recruiting (45 min); R (45 min); round-2 lists (15 min) | 0.5 | 0.67 | 0 | 4.3 |
| 30 Nov – 4 Dec | — | round-2 adjudication (30 min); the exit-1 call if needed (15 min) | — | — | 0 | 0.75 |
| 7-11 Dec | Q17, inside the exit-copy 40 min | H.264 run; matrix and smoke; before-on review; exit copy; staff PR | — | — | 0 | 1.8 |
| 11-15 Jan | Q34 (10 min) | — | — | — | art and science re-review of the packs, the chrome, the next topics (about 2.5 h) | 2.7 |
| **Total** | **about 2.0 h** | **about 16.3 h** | | | **about 2.5 h** | |

P4 asks no owner time between 19 Nov and 11 Jan. The tripwire, the slip budget and the 18 Dec flip are unchanged.

---

## 7. Owner questions

**Stand** (the owner brief's decisions 1-14): Q1, Q28, Q2, Q3, Q7, Q13, Q18, Q27, Q10, Q5, Q6, Q20, Q21, Q16, Q19 and
Q8. **Asked again:** Q17 (decision 15), on its original date. **New:** Q29-Q34.

| # | Due | Question | Recommended | Alternative and its cost |
|---|---|---|---|---|
| Q29 (S4, S7) | Fri 23 Oct | What does a typed physical lesson get before scenes exist? | **The 1-credit step draw behind the honest chip ("this draws its steps as cards"), with a matching free template; no forward-looking note** | No paid draw for body topics (58 of 78 steps were stand-ins on 20 Oct), at 0 credits with the note and the template. That stops the vaccine (P2's exit-7 lesson) from drawing, and changes the matrix's browser rows (check-switches-browser.mjs:226-261) and the placeholder. Or no paid draw for any physical topic, at the same cost |
| Q30 (S9) | Fri 23 Oct | Should process lessons offer a layout after drawing? | **Yes: a one-line hint opens Show-as on journey, timeline or cycle; the user picks; 0 credits** | No hint (D15 as approved) |
| Q31 (S11, S15, S21) | Fri 23 Oct | Run the scene pilot now as an extra stream (26 Oct – 13 Nov), outside the product tree, with at most $5 of staging spend and one held-out kit film that is never posted (a founder-directed exception, DAILY.md:142)? | **Yes**; it asks no owner time before 11 Nov | After launch: 9-27 Nov; P4 from 3 Dec; the 50 min review lands in the week of 23 Nov, taking it to about 5.2 h |
| Q32 (S18, S19) | Fri 23 Oct | Which video fixes ship before 5 Nov? | **Loudness (-15 ±1 LUFS on the MP4; fallback about -17), the end-card dip and the dialog note; the lens after the freeze; the caption clamp with P3 (Q8)** | The dip only; the sound in the first post-freeze release |
| Q33 (S15, S16) | Fri 13 Nov | Accept the pilot's measured verdict and P4's plan? | **Yes.** Pass or narrow: P4 starts Thu 19 Nov from `p3-shared`; the promise for physical topics is "topics in our scene families"; P4's first week plans the daily session's role as pack maker | Hold P4 to 3 Dec whatever the verdict |
| Q17 again (S22) | Wed 9 Dec | The headline at P3's exit | **Keep "Show how it works."; switch to "Show how anything works." when scene lessons are on for every signed-in account** | Flip at P3's exit as answered on 20 Oct, while physical lessons still draw cards |
| Q34 (S17) | Fri 15 Jan, only on pass or narrow | Who gets scene lessons, and at what price? Explainers cost 10 credits because of pack amortisation (phase-plan.md:24, :76), and Affogato's price step waits on Explainers GA (:25) | **Scene lessons are Explainers: the `EXPLAINERS` tiers (staff in P4, Affogato in P6 about 24 Feb, everyone in P7 about mid-April), priced with P6's credits work** | Scene lessons are lessons: 1 credit for every signed-in account from about 15 Jan. That undercuts the 10-credit film and Affogato's step (R21) |

**Engineering calls** (the integrator's; listed so the owner can see them):
- the vaccine on the scene side (S7);
- the `side.json` verdicts (the owner rules only on the contested ones, App A.3);
- two-session labelling of the blind set;
- the held-out organ, by a recorded die roll;
- the pilot's spend within $5;
- the lens probe after the freeze;
- the loudness numbers;
- S10;
- the placeholder, kept until P4.

**Moved:** the badge's web address goes to P1's owner list (BADGE-1), with the default to keep it.

---

## 8. The next build wave, exactly

### 8.1 The integrator, Wed 21 – Fri 23 Oct
1. Commit this file as `docs/strategy/p3-p4-split-plan.md` and section 0 as `docs/strategy/p3-p4-owner-brief.md` on
   `claude/p3-explain-anything`, with a log entry in `p3-integrator-log.md`. Nothing already sent to the owner is
   recalled.
2. **Thu 22 Oct, $0.**
   - In a local build of `claude/p3-explain-anything`, paste the stored `irText` of `volcano`, `restaurant-order` and
     `election-count` from `docs/evaluations/lesson-2026-10-20/results.json` into the Paste tab. Archie IR draws
     instantly and free; if the paste is not detected, save it as a `.archie` file and open that. Icons may differ
     from the lesson's profile-2 picks, but the layout is the lesson's.
   - Export each at 9:16 and 16:9, and send them with section 0. The 21 Oct run's own MP4s are gone.
   - Run nothing paid.
3. **Fri 23 Oct.** Record the four answers in the log and pass them to L, G and, if Q31 is yes, the pilot builder.
4. **Tue 27 Oct.** Start the router's two blind sessions, a writer and a labeller, each given only S1's text and none of
   `side.json`. Send the owner their disagreements (week of 26 Oct, about 10 min), and commit `side-heldout.json` only
   after G's `p3-G-lists` tag.
5. **If Q31 is yes, Tue 27 Oct.**
   - Draw the held-out organ by a recorded die roll and tell no builder.
   - Start the held-out film session (App C.4) on `local/p4-heldout` in a scratchpad worktree, and keep it unpushed
     until pilot day 6.
   - Prepare the env wrapper that the live arms run through. The builder writes `pilot/arms.mjs` against mocks; the
     wrapper supplies the staging key and prints nothing.
6. **Fri 30 Oct.** Apply the pilot's early-kill rule (S15) to the builder's day-5 log, and record the result.

### 8.2 L: launch export fixes, Thu 22 – Thu 29 Oct (*shared*: every Q32 answer needs this work)
- **Branch** `fix/export-launch` from develop 87372f1, in a scratchpad worktree, with credentials stripped.
- **Owns:**
  - new files: `lib/studio/loudness.ts`, `scripts/check-loudness.ts`, and
    `scripts/fixtures/video/wide-chain.archie.json` (the stored 20 Oct volcano `irText`: 13 components in a chain);
  - in video-export.ts, the line at :252 (between `soundtrack()` and `encodeAudio()`) and the `draw()` blend;
  - `cardAlpha` (video-layout.ts:36-41);
  - the note in `video-dialog.tsx`;
  - new assertions in `scripts/check-video.ts`.

  It never touches video-export.ts:237-242 or any P1 file.
- **Steps:**
  1. **Loudness**, as App D.2 specifies: 1.5-2 days, done by Wed 28 Oct, or else ship the fallback.
  2. **The dip.** Reproduce the overlap first with frameProbe on the hold and end frames in headless Chromium, then add
     the assertion.
  3. **The note.**
- **Checks:** develop's `check:engine`, `check:switches`, check-video, check-studio and check-story, plus 3 MP4 exports
  read with ffmpeg ebur128.
- **Hand-off:** push, and hand to P1's integrator by Thu 29 Oct. In the week of 9 Nov, run the 1-day lens probe (S19 a).

### 8.3 Mon 26 Oct (P3 day 3): the wave

| Stream | Branch and base | Does | Merges |
|---|---|---|---|
| **WS-G** (new, about 2 days) | `wip/p3-G-side` from `claude/p3-explain-anything` | S2-S6. **New:** `lib/architecture/lesson-side.ts`, `components/studio/lesson-side-chip.tsx`, `scripts/check-lesson-side.ts`, `scripts/check-lesson-side-browser.mjs`, `scripts/fixtures/lesson/side.json`. **Edited:** `studio-tab.tsx`, one lazy mount of the chip inside the lesson block (:226-240), at most 6 lines, with no change to :36, :233 or :252 (D reviews; P1's watch list, diffed at the sync); `referrals.ts`, `SCENE_EVENTS` (E reviews); `package.json`, check:engine appends check-lesson-side. *Shared:* the lists, corpus and checks from Mon 26. Q29's draw behaviour follows the answer. Tags `p3-G-lists` when the lists freeze (by Fri 30 Oct). | wave 1, day 8 |
| **Pilot** (if Q31 is yes) | `wip/p4-scene-pilot` from `origin/explainer/2026-10-21` | App C.4, days 1-10 | never into P3; the verdict memo goes to docs on `claude/p3-explain-anything` |
| WS-E | as planned | plus two ledger lines: G's client (at most 2.5 KiB gzip, lazy) and `SCENE_EVENTS` on the Worker (at most 0.3 KB raw); later A's S10 line | wave 1 |
| WS-A | as planned | plus S10 in wave 2 | wave 2 |
| WS-C | as planned | plus S9's hint in wave 2 if Q30 is yes (at most 1 day) | as planned |
| WS-Ba, WS-Bb, WS-D, WS-F | as planned (plan 8.1) | unchanged | as planned |

**Limits.**
- At most 5 builder sessions run at once. If usage is short, the priority is L, Bb, G, the pilot, then the rest as
  planned.
- No session starts between 23:00 and 03:00 UTC.
- Builders use mocks. The live arms are the integrator's, on the staging key, through the env wrapper.
- No merge on 4-6 Nov.

**Done for this wave** means:
- the four answers are recorded;
- L is handed off;
- G is green and merged on day 8 with the 8.4 checklist, S6's dev gate and the unchanged R21 rows;
- the pilot's early-kill check is recorded.

---

## 9. Changes after review

Two reviews of the first version (both read-only and with no spend). Every blocking item is resolved, and so are the
reasonable non-blocking ones.

| Review item | Was | Now |
|---|---|---|
| R2: P3 cut further than asked | 13 specs, 3 templates, the water-cycle fixture and 2 fresh topics moved; 3 reviews recalled; 9 answers re-asked | The smallest re-scope (S8). 14 of the 15 answers stand, no review is recalled, and the cut is App B.1's alternative with its cost |
| R1: "unchanged, 0 files, byte-identical" claims were false | the button relabelled, the placeholder changed, `side` sent and stored, S10 in WS-G | P3 sends nothing new (S3). The button, `TabDraft` and placeholder are unchanged, so check-switches-browser.mjs:226-261 passes as is. The edited files are named with their reviewers (8.3). Worker ledger lines cover S5 and S10. S10 moves to A in wave 2 as a named change to lesson results. Exit 7 compares request bodies |
| R1: loudness could not reach its target | plain gain at -1 dBTP, 0.5-1 day | A look-ahead 4x true-peak limiter, -2 dBTP before encoding, true-peak vectors, acceptance on the MP4, 1.5-2 days, and a measured fallback of about -17 LUFS (S18, App D.2) |
| R1, R2: pilot gates not measurable | "per-topic code" undefined; compose passed on 2 of 3; no held-out world; undefined scoring; scored kit renders | Single-use kit/spec lines after the v0 tag (coverage) and code outside kit/spec, each with a cap. The held-out port is timed on day 6 after the compose arms, and the held-out topic is required for compose. One pre-drawn repeat is scored on each of 3 scales separately. The scored clips are the lesson cuts exported in the browser with fonts and sound (S15, App C.5) |
| R2: the fallback sold the rejected chain; the "coming" note was unbacked | a 1-credit "Draw as steps" with "Scenes are coming" | An honest chip ("draws its steps as cards"). Q29 is asked in plain words on 23 Oct, with the body-decline alternative and its cost. There is no forward-looking note without a dated plan (S4) |
| R2: price conflict; no date for non-staff scenes | 1-credit scene lessons; "P4 or P6" | S17's default follows the `EXPLAINERS` tiers and dates. Q34 states the conflict. The P5 line is corrected (App C.6). A "serve the reviewed cut" baseline is added (S13, S16) |
| R2: premise untested for human processes | — | Three $0 redraws of stored 20 Oct IRs (8.1 step 2); section 2's figures; Q30's user-chosen layout hint (S9) |
| R2: too many questions, jargon, owner time undercounted | 20 questions, 10 due 23 Oct, no brief | Four plain decisions on 23 Oct and a one-page brief (section 0). The rest are integrator calls. P4's owner hours are dated 11-15 Jan. Only shared work happens before the answers |
| R2: router gate wrong for P3; no failure path | a strict blind gate as exit 7 | A dev gate both ways in P3, with the blind set reported and its misses added to dev; the strict blind gate moves to P4 on a fresh set (S6). Two-session labelling with the owner on disagreements only |
| R1, R2: held-out topic not hidden; DAILY.md trend rule | made by the daily session, pushed and posted | A separate session on a local branch, unpushed until day 6, never posted, no ledger entry; the founder-directed exception is asked in Q31 |
| R1: svgImage and the codec picks are not exported | "imports the product's svgImage" | The pilot copies about 70 lines into `pilot/vendor/`. P4 generalises `ExportSource` after the tag (S11, S14) |
| R1: fact-check cost | 4 calls including a check per sentence | One batched check; per-sentence checking is P6's choice (S13) |
| R1: coverage and pack review hours | unstated | 1 of 18 physical lessons and at most 1 of 7 body lessons (S16). Daily-pack review hours go into P4's first-week plan, and nothing unreviewed is served (App C.6) |
| R1: staging money | up to $10 | About $2-2.50, capped at $5 inside the $20 line (section 4) |
| R1, R2: the lens probe and launch risk | a pre-launch probe gated on captions | After the freeze, gated on labels only (S19 a) |
| R1, R2: the `RENDER_VERSION` bump | a bump in P1's first post-freeze release | No bump. The clamp stays in P3 under D10 (Q8 stands), and the note covers the gap (S19 b) |
| R2: "Q1 again" was a new question; the badge in the 23 Oct batch | Q1 again; Q33 badge | Q31 is new. The badge goes to P1's list with the default to keep it |
| R2: SCENE_EVENTS scope; no way to ask for a scene after P4 | "rank P4's first packs" | They rank families and miss router misses (S5). P4 adds a manual "Make a scene" (S16) |
| R2: P4's exit inside the holidays; the daily session's base branch | 16 Nov start, exit undated | A 19 Nov start from `p3-shared`, builder work to about 24-29 Dec, owner reviews 11-15 Jan, exit about 15 Jan. The base-branch question goes into P4's plan (App C.6) |
| R2: the Fri 30 Oct port review | 45 min of owner time | The integrator's mechanical early-kill check. The owner's look joins 11 Nov |
| R1: kit QA machine time; phone playback; isogen.js; port sizes | unstated | About 5 h on days 8-9, outside merge days. A 4x-throttle playback run. isogen.js at 7.3 KB is added. App C.1 gives every world's bytes |
| R1: facts | the 13.6 s model time; "9 of 14" attributed to the 21 Oct run; the resolve-icon path; check-pricing's ban; topic.json at 107 lines; the 9:16 p95 | 9.6 s (2,366 + 3,863 + 3,406 ms); the 20 Oct eval row; lib/ir/resolve-icon.ts:31; the regex at check-pricing.ts:86; 106 lines; 9.7-12.3 ms over two runs |
| R1: router probe unauditable; verb traps | the probe's numbers as evidence | Marked indicative; the lists are committed with the corpus; two verb classes (S2) and about 20 two-way traps (App A.4) |

---

## Appendix A. The router

**A.1 Word classes.** WS-G writes the lists from `side.json`'s dev items only.
- **Human-only verbs:** name, recall, monitor, approve, vote, hire, sell, pay, register, publish, order, forecast,
  warn, prepare, count.
- **Shared verbs**, process only with a person or institution subject: pass, respond, deliver, test, sort, handle,
  treat, serve, issue, match, report, plan, decide, review.
- **People, institution and document nouns:** roles, courts, councils, banks, newsrooms, kitchens, clinics, schools,
  brigades, tickets, ballots, warnings.
- **Mechanism nouns by category:**
  - earth: magma, crust, plate, river, tide;
  - weather: cloud, storm, pressure, rain;
  - space: orbit, Moon, solar wind;
  - body: heart, valve, lung, kidney, cell, gut, blood;
  - life: seed, leaf, bee, root;
  - machine: turbine, engine, gear, lock, motor, lens;
  - chemistry: reaction, molecule, yeast.

Every word matches as a whole word, never as a prefix. The probe's `sign\w*` matched "signals".

**A.2 Budget.** On the client, at most 2.5 KiB gzip, lazy with the Lesson tab, so outside the client home graph; if it
ever loads with the home graph it counts in P3's +30 KiB line (plan :2043). On the Worker, 0 bytes for the router and
at most 0.3 KB raw for S5.

**A.3 Verdicts in `side.json`.** These are the integrator's, each with a reason. The owner rules only on the contested
ones (marked †; 10 min in the week of 26 Oct).
- **Scene:** water cycle; photosynthesis; heart; digestion; vaccine (both lessons)†; fever†; kidneys; lungs; volcano;
  tides; earthquake; compost; rain; seed; moon phases; river; bees; a butterfly's life cycle; how a hurricane forms.
- **Diagram (process):** bill to law; restaurant order; news story; election count; bank loan; clinical trial;
  podcast; web page (software); school lunch; courts; blood donation; tax; newsroom; ambulance; voting; coffee shop;
  hospital triage; library.
- **Diagram (mixed):** paper recycling†; plastic recycling†; bread, the bakery chain†; food chain†; broadcast;
  manufacturing†.
- **Also in the corpus:**
  - the 10 templates;
  - the 5 exit-3 fixtures;
  - the kit's 10 topics, with harness-evolution labelled process because it is software;
  - the 10 Appendix B topic names (titles from the plan, not from `fresh-p3.json`).

**A.4 Traps (dev).**
- **Diagram:**
  - "a fire brigade responds";
  - "a city prepares for earthquakes";
  - "a weather forecast is made";
  - "a blood test is ordered";
  - "a hospital treats a heart attack";
  - "how hurricanes are named";
  - "how a volcano is monitored";
  - "how a car is recalled";
  - "how tsunami warnings reach the coast";
  - a prompt-injection topic about a bill.
- **Scene:**
  - "the heart pumps blood";
  - "how food passes through the gut";
  - "how the body responds to a vaccine";
  - "how the immune system responds to a virus";
  - "how blood delivers oxygen";
  - "how light passes through a lens";
  - "how a pizza oven bakes a pizza";
  - "how bread rises";
  - "how a TV signal reaches your aerial".

**A.5 Rows.**
- **check-lesson-side:**
  - the S6 dev gate;
  - every trap at its verdict;
  - no import of `lib/architecture/claude.ts`, `provider.ts` or `lib/ir/resolve-icon.ts`;
  - the size cap, measured with esbuild minify plus gzip;
  - 1,000 repeat runs give one answer;
  - `SCENE_EVENTS` is closed, with each event at most 21 characters;
  - a planted control: a list with a process topic moved into it must fail the gate.
- **check-lesson-side-browser.mjs** (3 engines):
  - the chip appears for "How a volcano erupts" with 0 calls to /api/generate;
  - no chip appears for "How a bill becomes a law";
  - the button reads "Draw it · 1 credit" with and without the chip;
  - the posted body for a chip topic deep-equals `{lesson:{kind:'topic',text}}` plus `requestId` (the assertion of
    check-switches-browser.mjs:258-261);
  - the counter posts only closed events;
  - once F's templates land, the template button opens `/?template=water-cycle`;
  - Q29's draw behaviour.
- **Unchanged and required to pass:** R21 (check-switches.ts:460-488), check-switches-browser.mjs:226-261 and
  check-explain.ts:97.
- **P4's rows, later:**
  - `lesson.side: 'scene'` is read only where `EXPLAINERS` admits the viewer;
  - "Make a scene" works for an admitted viewer;
  - an out-of-pack topic is declined at 0 credits;
  - the strict blind gate passes on a fresh set.

**A.6 Effort.**
- The rules, corpus and check take 1 day.
- The chip, the events and the browser rows take 1 day.
- The two blind sessions take 0.5 day of integrator time.
- Live spend for the gates is $0.

## Appendix B. The cut alternative, and wave 0

**B.1 The full physical cut (not recommended).** If the owner still wants P3 to drop physical content, the first
version's changes apply:
- 13 specs are not authored (antibody, virus, immune_cell, dendritic_cell, chloroplast, plant_cell, root_system,
  co2_molecule, o2_molecule, glucose_ring, vapour_rise, ocean_wave, soil_layers);
- water-cycle, photosynthesis and vaccine are replaced with library-loan, election-count and blood-donation;
- library-loan becomes the cycle fixture;
- fresh-set topics 9 and 10 are replaced;
- exit 1 is scored on the human-process subset.

**Its true cost:**
- It recalls the 3 reviews now with the owner (the fresh set at c27c716, the founder77 amendment, `expected.json` at
  6833fcc).
- It re-asks Q28, Q2, Q10 and Q21 and adds a template question.
- It moves the fresh-set freeze from day 6 to day 8.
- It leaves f55, f56 and f59 generic if exit 1 stays on all 77.
- It weakens the paid step draw for physical topics by 13 icons.
- It drops the cycle kind's natural uses: water cycle 1/10 and photosynthesis 2/12 generic on 20 Oct, and the 21 Oct
  record's own suggestion of the lava's charge-fountain-drain cycle (record :93).
- It saves about 1.4 h of shape review.

**B.2 Wave 0 that stays** (nothing is reverted).
- **WS-0 (3f4a78b):**
  - the IR v2 grammar and Project v2 (`view`, `say`, `stepDwell`, `carries`);
  - `viewProblem`;
  - the render and layout seams;
  - `scripts/lib/flatten.ts` and check-flatten;
  - the golden pins and D10;
  - check-render-golden's GPU scan, which exempts `lib/explainer/**`;
  - the stubs;
  - the importer's SSR guard.
- **Ba 127b1db:** depth.ts (G9), the P10 figure, the P11 lathe, face.ts, meta.ts.
- **Bb a460678:** G6, G8, motifs, calibration, shape-draft.ts, the shape-author skill.
- **E accabc5:** kit art per id, sha256, the byte ledger. The ledger also carries P4's +10 KB.
- **A a81e600:** check-resolver modes, D4, traps-p3.
- **daily-test d6c75fd:** `scripts/daily-product.ts`, the harness that compares the kit, the product and the pilot
  ($0.001739 and 172.7 s per run).
- **For P4 reuse:** flatten.ts, depth.ts (8.6 rule 11), flash.ts, captions.ts, `ExportSource` and the ledger.

## Appendix C. The scene pilot

**C.1 References.**

| Topic | Source | Role | Port size | Kit cuts (ledger.json) |
|---|---|---|---|---|
| wind-turbine | examples/, in tree | design | world.ts 48,109 B + turbine.ts 13,384 B | 5:03 + 2:33 (DAILY.md's measured table) |
| lava-fountain | 2ec1822 | design | world.ts 48,873 B (668 lines) | 307.97 s + 144.8 s; X 130 s |
| El Niño | 43723e1 | test | world.ts 36,814 B | 319.58 s + 151.71 s; X 134.6 s |
| northern lights | in tree | test | world.ts 35,199 + sky.ts 14,175 + space.ts 17,929 B | 298.77 s + 139.17 s |
| one body organ (Q31) | `local/p4-heldout`, made 27-29 Oct | held out | made fresh | made fresh |

**C.2 Grammar v0.**
- **Parts**, placed by relation:
  - stage: a block with a flat, dome or heightfield top, a section face and strata;
  - layer, chamber, pipe, recess, mouth;
  - body (a globe), rotor, shaft or gear train;
  - instrument: a post and a dial bound to a channel;
  - prop: a ShapeSpec `cs_` shape;
  - marker, field.

  The body family adds valve, membrane and cell.
- **Phenomena:** stream, arcArrow, current, conductor, fieldLoop, waveArcs, cone, rings, rays, heat, particles, force,
  jet (lava 276-312), plume (314-329), bubbles (358-385) and swell (224-235). Each binds to a channel and registers
  its own QA mark.
- **Scene devices:** magnifier, dive, surface, section, explode.
- **Beat fields:** id, text, short, shot, enter, reveal, lit, labels [{part, text, side?}], action, tags, caption, hand,
  drive [{ch, to, from, until}], facts (ids only, no bare digits).
- **Shots:** {frame: [part ids], room: caption-side | band-top | magnifier, kMax?}, solved per aspect by `shotFit`.
  Today only the car world calls `fit`, and every session hand-tunes its cameras.
- **Cuts:** long, short, xDrop and lesson (60-90 s, the kit's pacing within that window).

```json
{"v":0,"id":"lava-fountain","family":"earth.volcano","tags":["SCHEMATIC","NOT TO SCALE"],
 "parts":[{"id":"ground","kind":"stage","top":"dome","section":"front","strata":3},
          {"id":"reservoir","kind":"chamber","in":"ground"},{"id":"conduit","kind":"pipe","from":"reservoir","to":"vent"},
          {"id":"crater","kind":"recess","on":"ground"},{"id":"vent","kind":"mouth","at":"crater"},
          {"id":"tilt","kind":"instrument","on":"ground","dial":"S"}],
 "channels":{"S":{"init":0,"min":0,"max":1},"F":{"init":0,"min":0,"max":1}},
 "phen":[{"kind":"swell","part":"ground","ch":"S"},{"kind":"bubbles","in":"conduit","ch":"F"},{"kind":"jet","from":"vent","ch":"F"}],
 "shots":{"wide":{"frame":["ground"],"room":"caption-side"}},
 "beats":[{"id":"refill","text":"...","short":"...","shot":"wide","reveal":{"section":"ground"},
           "drive":[{"ch":"S","to":1,"from":"items+1.2","until":"readEnd-0.3"}],
           "labels":[{"part":"reservoir","text":"Magma reservoir"}],"facts":["f3"]}],
 "facts":[{"id":"f3","text":"...","source":"..."}],"cuts":{"long":{},"short":{},"lesson":{"max":90}}}
```

**C.3 Measured render path.** The probe scripts are in scratchpad `split-scene/tools/{usage,probe,dump,raster}.mjs`.
- **Frame build** (Node, with measureText stubbed at 0.52 em a character):
  - lava p95 is 7.8 ms at 16:9 and 9.7-12.3 ms at 9:16 (two runs);
  - across the other topics, p95 is 8-17 ms and the maximum 36 ms.
- **Raster and VP9 encode** (headless Chromium 1194, which has no H.264): 25.6-45.9 ms a frame.
- **Export, without fonts, sound or real text measurement:** a 60 s 16:9 takes about 1.0-1.9 min. The product's own
  diagram export ran at 62.6-77 ms a frame on 21 Oct, which is 1.9-2.3 min per 60 s.
- **Bundle:** lava is 45.2 KB gzip (the kit 86.1 KB and the topic 29.4 KB minified), and the other topics 49.5-57.3 KB.
  isogen.js adds 7.3 KB gzip.
- **Phones:** at a 3-4x CPU factor, the heavier topics' p95 and max would exceed the 33 ms frame budget. Day 8
  measures it under a 4x throttle.

**C.4 Day plan** (builder days; integrator and owner steps marked).
- **Day 1, Mon 26 Oct:**
  - copy the 4 references into `pilot/refs/` with their source commits;
  - record the kit and QA versions;
  - write `kit/spec/spec.ts` (zod);
  - vendor the probe code (S11).
- **Days 2-3, 27-28 Oct:**
  - `compile.ts` (spec to `K.World`): parts and phenomena v0, channels and the engine's keyed tweens, part anchors,
    `shotFit` cameras and the lesson cut;
  - hand-write `lava.spec.json` and `wind.spec.json`;
  - compare beat times with the kit timelines (±0.5 s) and run kit QA;
  - tag `pilot-grammar-v0` at the end of day 3.
- **Meanwhile, Tue 27 – Thu 29 Oct (the integrator):** a separate session makes the held-out kit film.
  - It follows DAILY.md steps 2-6 on `local/p4-heldout`, about 2.5 h with 21 min of machine time, outside 23:00-03:00
    UTC.
  - `trend` records "founder-directed exception: pilot held-out reference, not posted (Q31)".
  - There is no post, no ledger entry and no push.
- **Days 4-5, 29-30 Oct:**
  - port El Niño and northern lights from v0, logging single-use lines, outside lines and hours;
  - write the body family card from the corpus's 7 body lessons;
  - tag `pilot-family-v0` at the end of day 5.
  - **The integrator, Fri 30 Oct evening:** the early-kill check.
- **Day 6, Mon 2 Nov:**
  - **The integrator, 07:00 UTC:** `arms.mjs --live` runs compose on El Niño, northern lights and the held-out topic
    (from the family card only), and pack fill on El Niño and northern lights. That is 30 runs, about 40 min
    unattended, before the wave-1 merge.
  - The integrator then pushes `local/p4-heldout`.
  - The builder ports the held-out world from `pilot-family-v0`, timed and capped at 1 day.
- **Day 7, Tue 3 Nov (the integrator):**
  - pack fill on the held-out port: 6 runs, about 10 min;
  - draw one repeat per scored arm and topic into `pilot/draw.json` before any rendering.
- **Days 8-9, 4-5 Nov** (the freeze; no merges):
  - render every run's spec;
  - run full kit QA offline: about 3-5 min per run per aspect, about 5 h in all, between 06:00 and 22:00 UTC;
  - run gate (4) on every topic's lesson cut;
  - run a 4x-throttled export and a live-playback run (frame build p95 and max against 33 ms).
- **Day 10, Fri 6 Nov:** blind sheets.
  - 11 9:16 MP4s from the browser path: 5 hand-port lesson cuts, 3 Haiku pack-fill cuts and 3 Sonnet compose cuts,
    drawn repeats only, unlabelled and in random order.
  - A 30 s excerpt of each kit short serves as the reference.
  - The integrator's science check of each clip against its script.md sources.
  - Pack fill on Sonnet and compose on Haiku are scored mechanically only.
- **[Owner] Wed 11 Nov, 50 min on a phone:** score each clip from 1 to 10 for meaning, accuracy and phone legibility,
  and say yes or no to "carries meaning".
- **[Owner] Fri 13 Nov, 10 min:** the verdict.

**C.5 Gate measures.**
- **Outside lines (O):** lines outside `kit/spec/**` and the spec JSON that a topic needs. They must be 0.
- **Single-use lines (S):** `kit/spec/**` lines added after `pilot-grammar-v0` that only one topic's spec executes,
  measured by V8 coverage of compile.ts over all 5 specs. Lines that only the design set uses are reported, not gated.
- **Port time:** builder hours from the first commit to QA green, as logged. The held-out port's S and hours are the
  cost of a new pack in an existing family, the number that P4's "narrow" plan rests on.
- **Scores:**
  - three 1-10 scales, each gated on its own, never averaged;
  - judged from the 9:16 MP4 on the owner's phone;
  - only the pre-drawn repeat is scored, while the mechanical gates use all 3 repeats.
- **Lint against QA:** gate (2) counts a run only if it passes the static lint (all the product can run) within 1 repair
  and then full kit QA (`tools/qa.mjs`, qaVersion 2). The rate at which full QA fails a lint-clean spec is reported.
- **Major science error:** a false causal claim or a wrong number, judged against the topic's script.md sources.
- **Export (gate 4):**
  - the probe decodes each frame's SVG through `<img>` as the product does, so fonts are embedded in the frame (subset
    WOFF2 data URIs) or drawn as outlines;
  - text is measured with the page's canvas;
  - the cues are rendered in OfflineAudioContext and normalised by the vendored loudness.ts, then muxed by mp4-muxer;
  - timing runs from the first frame to the Blob.
- **Serve the cut:** for each test topic the owner scores the pre-authored lesson cut ($0) and the pack-fill cut. P4
  uses pack fill only where it scores at least as high on meaning and accuracy.

**C.6 P4 if the pilot passes or narrows** (in addition to S16 and S17).
- **Port:**
  - `lib/explainer/{spec,compile,parts,phen,lint}.ts` from the pilot's grammar;
  - export through `ExportSource` after the tag;
  - it shares captions.ts, the safe-area constant and loudness.ts.
- **Exits:**
  - exit 1 covers every pack;
  - **new:** scene lessons from a matched pack compile and pass QA within 1 repair on at least 80% of a 20-topic
    held-out set, with 0 numbers lacking a fact id, a mean of at most $0.01 and a p50 of at most 40 s, **and** the
    strict router gate (0 human-process topics sent to a scene on a fresh 40-topic blind set);
  - exit 8 adds a 90 s 9:16 in at most 3 min, with the throttled run reported;
  - exit 9 uses loudness.ts;
  - exit 10 is unchanged.
- **The daily session as pack maker (Q33):** P4's first week plans it. The session clones `claude/kind-dijkstra-h8zoyu`
  (DAILY.md:10-13), which will not hold `kit/spec/**`. So the plan names how the grammar reaches it (a marketing-only
  release by the release integrator, or a new base branch) and the review hours per pack. No daily spec is served
  before P4's review.
- **P5 (7-20 Jan):** the educator page says lessons draw processes as diagrams. It names no scene lessons, which are
  staff-only before P6.
- **P6:** stage 1 of its matcher is `lessonSide`'s category. Films stay at 10 credits. Compose ships only if its
  30-prompt eval passes.

**C.7 Cost reference** per lesson, at lib/architecture/claude.ts:23-27 prices (per million tokens: Haiku $0.10 in,
$0.50 out, $0.01 cache read; Sonnet $2, $10 and $0.20).

| Path | Calls | Tokens in / out | Cost | Time |
|---|---|---|---|---|
| Diagram lesson, 21 Oct (measured) | 3 Haiku | 5,218 / 2,168 | $0.001739 | 9.6 s of model time (2,366 + 3,863 + 3,406 ms); 172.7 s wall clock with 2 MP4s |
| Scene, pre-authored lesson cut | 0 | — | $0 | client render only |
| Scene, pack fill (estimate) | 4 Haiku | about 20k / 7k | $0.003-0.006 | 25-30 s |
| Scene, compose (estimate) | Haiku + Sonnet | about 35-40k / 10-12k | $0.08-0.13 | 1-2.5 min |
| Pilot, 36 runs (estimate) | 18 per arm | — | about $2-2.50; cap $5 | about 50 min unattended |
| Daily kit session (estimate) | Opus in Claude Code | — | subscription; about $5-10 at list | about 2.5 h, 21 min of machine time |

## Appendix D. Export fix details

**D.1 Lines and checks.**

| Fix | develop lines | P3 lines | Check | Effort | When |
|---|---|---|---|---|---|
| Loudness | video-export.ts:252; story-sound.ts:54-65 unchanged | :266 | check-loudness; ebur128 on 3 MP4s | 1.5-2 days | before 5 Nov |
| End-card dip | video-layout.ts:36-41; video-export.ts `draw()` (from :128) | :36-41; :149-150 | check-video :39-42, plus "the frame and the card are never both above 5% opacity" | 0.5 day | before 5 Nov |
| Dialog note | video-dialog.tsx | — | a check-studio copy row | 1 h | before 5 Nov |
| Follow lens | video-export.ts:57 | :68 | 9:16 labels at least their 16:9 size on the wide-chain fixture | 1 day | the first post-freeze release |
| Caption clamp | story-player.ts:211 (would need a shares.ts:13 bump) | :217 (D10) | check-video 9:16 geometry | in P3 | with P3's develop merge |
| Badge | video-export.ts:94, :120 | :105, :131 | — | — | P1's list |

**D.2 Loudness specification** (`lib/studio/loudness.ts`, about 180 lines with tests).
- **Meter:** BS.1770-4 with K-weighting (two biquads at 48 kHz), 400 ms blocks with 75% overlap, an absolute gate at
  -70 LUFS and a relative gate at -10 LU. **True peak:** 4x polyphase oversampling, then the maximum absolute value.
- **Processing** runs offline on the rendered `AudioBuffer`, so the look-ahead is free.
  - First, gain to -15 LUFS.
  - Then a 5 ms look-ahead true-peak limiter at -2 dBTP, with about 50 ms of release, its detector on the 4x signal.
  - Then re-measure, with one correction pass if the integrated level moved by more than 0.3 LU.
- **Vectors** (check-loudness, Node, synthetic buffers):
  - a 1 kHz stereo sine at -23 dBFS reads -23.0 ±0.1 LUFS, and at -33 dBFS reads -33.0 ±0.1 (EBU Tech 3341 cases 1
    and 2);
  - silence gets no gain and no NaN;
  - a 12 kHz sine at 48 kHz starting at 45° phase (a sample peak 3.01 dB under its true peak) reads its true peak within
    ±0.3 dB;
  - sparse bursts with a 15 dB peak-to-loudness ratio (the 16 Oct export's 15.1 dB) come out at -15 ±0.5 LUFS, with no
    4x-oversampled sample above -2 dBTP;
  - a buffer of 2 s or less is processed without NaN or clipping.
- **Acceptance on the MP4:** `ffmpeg -af ebur128=peak=true` reads -15 ±1 LUFS integrated and a true peak of at most
  -1.0 dBTP. It is checked on 3 exports: the wide-chain fixture, a 16:9 golden project and the vaccine lesson IR. The
  codec is Opus here; P1 checks AAC in a Chrome with H.264.
- **Fallback:** gain only, up to a -2 dBTP ceiling, about -17 LUFS on the 16 Oct export (-21.3 + 4.2). The level reached
  is reported on the MP4.

## Appendix E. Sources and notes

- **Maps and probes:** the split reader, the scene reader (probe scripts kept in scratchpad `split-scene/tools/`) and
  the re-scope reader, all read-only at 6333177. The first version of this file is kept in scratchpad
  `p3/split-plan-v1.md` for the diff.
- **Records:**
  - the product run record (scratchpad `p3/daily-product-2026-10-21.md`);
  - the kit commit 2ec1822;
  - the 20 Oct lesson eval (`docs/evaluations/lesson-2026-10-20/`: 41 of 41 drawn, $0.0294 in total, p50 6,112 ms,
    p95 11,066 ms, with `irText` stored per lesson);
  - the 16 Oct synth export (scratchpad `b1/browser/export-synth.mp4`: 27.1 s, Opus, -21.3 LUFS, -6.2 dBTP, LRA
    22.2 LU, re-measured for this revision).
- **Found in passing:**
  - lib/architecture/claude.ts:24 still prices a Sonnet cache read at $0.20, while phase-plan correction 1 says $0.10.
    It is immaterial here; the integrator raises it with P1.
  - phase-plan.md:382's path is corrected by S23.
  - The 21 Oct run's output files are gone; 8.1 step 2 redraws from stored IR instead.
