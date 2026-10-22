# P3 icon variety: one picture, one thing

**Status:** design, revised 21 Oct 2026 after two reviews (meaning and engineering), and accepted by the integrator the same day with the calls in section 14. It answers the integrator log entry of 21 Oct ("A new owner requirement"). The owner answered Q-V1 to Q-V4 the same day (section 15). The measured results, hand judgements and the marks sheet are in `docs/evaluations/icon-variety-2026-10-21/`; the prototype's source stays with the integrator (TypeScript under docs/ would be type-checked), and the shipped module's draft is reproduced in that folder's README.

**Owner's words (21 Oct):** "Avoid repetitive component icons in the same workflow unless it represents the exact same thing in the flow/architecture. Currently some examples overuse some components in the architecture, where we have a lot of components."

**What the log already fixes:** no nonsense pick, no lowered status, no prohibited pick, traps-p3 unchanged, and saved diagrams keep their pictures (p3-integrator-log.md:146-150).

**Code refs** are to `claude/p3-explain-anything` at e1520ef unless marked A (`wip/p3-A-resolver`, a81e600), Bb (`wip/p3-Bb-specs`, a460678) or E (`wip/p3-E-platform`, accabc5). **Numbers** come from the prototype in `p3/icon-variety/proto/` (section 13), run on dev data at $0.

---

## Revision, 21 Oct (what the reviews changed)

- **"The same thing" is now narrow (V2).** Two labels are the same thing only when they are equal after lower case, punctuation, "a / an / the" and plurals. The first draft also dropped which-one words, numbers and single letters. That drew Blood group A and B, and Group A (drug) and Group B (placebo), as the same thing. The headline numbers do not move.
- **Mark 0 is stored** on every stand-in card, so a share can still tell a stand-in apart (V7). A node drawn with a kit shape is never a card (V6). The first draft's claim that `shape=` has no report was wrong (compile.ts:55).
- **The held-out check at exit is dropped.** check-variety reads no held-out file in any mode (section 8).
- **The mark set is written down and re-drawn:** the plain card and marks 1-10, with the triangle last (section 7). The new sheet replaces the 12-mark sheet.
- **The brief's "blank cards" line was wrong.** Blank cards go 90 → 0. The 30 stand-in repeats left are the step bench, the person stand-in and the decision sign.
- **Q-V4 now names real shipped examples** (dify-frontend, dify-ux-flow). The first draft named importer test files.
- One swap verdict changed (photosynthesis, now worse). Three new moves were judged. Every changed number is below.

---

## 0. In short

- **The problem has two halves.** On 20 Oct, 184 of the 192 repeated pictures in 41 lessons were different things sharing a picture (the census's hand judgement). 120 of those are stand-ins: the same blank card, bench or person for everything the library has no picture of. 64 are one real picture stretched over different things (volcano for a magma chamber and a quiet period).
- **Stand-ins: fixed honestly, now.** Each different thing drawn with the blank card gets its own small mark. Only cards with the same label share one. On dev this cuts the repeats among different things from **184 to 94**. Blank cards go from **90 to 0**. The 30 stand-in repeats left are 23 step benches, 5 person stand-ins and 2 decision signs (Q-V3 is for the benches). It changes **no picture, no status and no report**.
- **What the numbers mean.** The same 126 components are still blank cards. A mark tells them apart; it is not a picture. "Told apart" counts mark numbers, not what a viewer can read. Nobody has tested the marks with readers yet.
- **Real pictures: not swapped.** A pass that moves a component to "the next best picture" makes nonsense picks. I measured seven floors on dev data. The loosest makes 14 worse picks out of 18. Only F3 (which moves nothing) and F6 make no worse pick on lessons, and F6 makes one on architectures. So nothing is swapped in P3. A shared real picture stays as it is. The icon report says it is shared, and the picture goes on the drawing list.
- **What fixes the rest:** new pictures (WS-Bb specs, kit shapes, Person v2), WS-A's per-concept fixes (4.3, 4.4, 4.11), and one new stand-in drawing with a face for actions. Projected on dev with all of these: **52**. This is a projection from the census's notes, not a resolver run.
- **Architectures:** nothing drawn changes in P3. That is a question for the owner (Q-V4). The swap is unsafe there too: 21 worse picks against 5 better. Documents are pinned unchanged (P2 D2, R21-doc-identical). The shipped examples the owner probably means (dify-frontend draws `component` 7 times) stay exactly as they are until P4.
- **Cost:** about 0.4 KiB gzip on the Worker's IR line and about 0.55 KiB per copy for the marks (2 Worker copies, 1 client). No prompt change, no resolver change, no profile-1 change, no held-out reader.

---

## 1. The rule

**V1.** *In one diagram, two different things never share a stand-in drawing (each gets its own mark), two cards with the same label share one, and no component is ever moved to a picture the resolver would not choose for it alone. A real picture that different things still share is named as shared in the editor and listed as a missing picture.*

The rule has two halves. The first, "different things never share a stand-in", is enforced. The second, "different things never share a real picture", is the goal. P3 reaches it only as fast as honest pictures arrive (V8). It is never reached by drawing a worse picture.

"Named as shared in the editor" means the inspector's icon report, for explain viewers only. A share, a PNG or an MP4 shows no note (V9).

---

## 2. Decisions

| # | Topic | Decision | Evidence |
|---|---|---|---|
| V1 | The rule | As section 1. | Sections 3-5 |
| V2 | "The same thing" | Two labels name the same thing when they are equal after: lower case, punctuation to spaces, dropping "a", "an" and "the", and folding plurals. Nothing else is dropped: no which-one word (left, upper, first), no number or letter (Phase 1, Group A), no preposition (to, from), no owner (your, their). One rule for lessons and the Paste tab. Whether "the same kind" counts as the same thing is asked once, in Q-V4, for lessons and architectures together. | Section 3 |
| V3 | Order of claims | When a rule must rank components, it uses a fixed claim order: an explicit (locked) pick first, then a label that holds the picture's first catalogue name (2) or another of its names (1), then status, then score, then fewer label words, then label, then id. Ids are unique, so the order is total. In P3 only the measured swap and the owner option use it. | proto/pass.ts:42-43 |
| V4 | Keeper | In each real picture drawn for different things, the strongest claim keeps it, together with anything that is the same thing as it (V2). Everything else "shares" it. P3 does not ship this. The icon report lists every other component drawn the same way instead (V9). | Section 5; 28 of 33 keepers agree with the census's hand owner |
| V5 | Swap | **Not shipped in P3.** Specified and measured: the resolver's own pick with every drawn picture set aside, under seven floors F0-F6. F6 makes 2 good swaps and 0 worse on lessons, but 1 worse on architectures, and it was fitted to 4 dev cases. The two good swaps (Herons, Sea) go to WS-A as per-concept fixes, with Phase 1 / Phase 2 trial (drawn as `moon`). | Section 5 |
| V6 | Marks | Every stand-in card gets `node.mark`. A card is a node drawn with `concept_card`, with no kit shape, whose report status is generic. Cards are taken in V2-key order, then id. The first different thing keeps the plain card (mark 0). Each next different thing gets the next mark, 1-10. The same thing shares its mark. Past 10 marks the rest stay plain. A lesson with one card keeps the plain card. Mark n is drawn as: 1 square, 2 half disc, 3 disc, 4 down triangle, 5 triangle (solid); 6-10 the same five, outlined. | proto/ship/icon-variety.ts; section 7 |
| V7 | Storage | `mark` is an optional version-2 node field (0-10), stored on every card, **0 included**. `mark !== undefined` means "a stand-in card". It is set once at creation and never computed at render time, on load, on share, on publish, on export or on remix. An inspector pick or a kit shape clears it. The renderer uses it only on a node drawn with `concept_card` and no shape, so a stale value draws nothing. | Section 7 |
| V8 | Scope | Lessons (profile 2) and the Paste tab's domain path get V6. Documents and pictures (profile 1), saved diagrams, shares, the 19 shipped examples, importers, the full-graph Luna path and user picks are unchanged in P3. Templates are explicit, so the pass is inert there; WS-F lints them instead. Architectures wait for Q-V4. | Section 6 |
| V9 | Saying so | In the editor, the icon report gains one line, "Also drawn for: …", listing the other components with the same picture and mark. A stand-in card's tooltip says "No picture fits yet." and, with a mark, "The mark only tells it apart from the other cards." A stand-in card drops the "CONCEPT / DEFINITION" sub-label. No status is lowered. | Section 7 |
| V10 | Gates | A new `scripts/check-variety.ts` (dev only) with the thresholds of section 8, run in check:engine. It reads no held-out file in any mode and has no `--exit` mode. | Section 8 |
| V11 | Freeze order, bytes | `lib/ir/icon-variety.ts` joins 8.4 step 8's list. No file on that list changes. WS-E adds one ledger item for the marks and books the pass to the IR line. | Section 9 |
| V12 | Placement | WS-A step 4.13, wave 2 (11-12 Nov), beside S10, with C (marks drawing), D (studio, about half a day) and the integrator (schema field). D merging in wave 2 is new to both plans; the integrator accepts it or moves D's part to wave 3. No new builder session. | Section 10 |

---

## 3. The same-thing test (V2), scored against the census's hand judgements

**The test.** Label to lower case. Punctuation to spaces. Drop "a", "an" and "the". Fold plurals (the common English endings: -ies, -es after ch/sh/ss/x, a final -s). The rest is the key. Two components are the same thing when their keys are equal and not empty. Code: proto/ship/icon-variety.ts:5-11, and the same rule in proto/pass.ts:31.

**Why it is narrow.** A shared mark says "these are the same thing", once other cards get different marks. So merging two different things is a wrong drawing, while splitting two same things only costs variety. The first draft's key (the census's T1b) dropped which-one words, numbers and the letters a-h. On dev it merged only pairs judged the same by hand, but its word list was tuned on that same set. Planted labels show the harm. Through the real generateCompact and the first draft's module, Blood group A and B shared a mark while O did not; so did Group A (drug) and Group B (placebo); Vitamins A, C and D; Type 1 and Type II diabetes; First and Third reading; Upper and Lower house; and Stage 1 and Stage 3 sleep (meaning review, p3/icon-variety/rv-meaning/adversarial.ts). The narrow key also keeps prepositions, owners and joiners: dropping every stop word would merge "Blood to the lungs" with "Blood from the lungs", "Your account" with "Their account", and "Salt and water" with "Salt or water" (planted sets, proto/planted.ts).

The owner's words are "the exact same thing in the flow". Most of the census's hand "same" pairs are the same kind, not the same thing. The two atria take in different blood at different points of the loop. So splitting them is right under the owner's wording, even though the hand judgement counts it as a "false split".

**Scores** (one reviewer's hand judgement of 451 in-group pairs and 39 pairs drawn apart, `census/hand-judgement.json`; the software pairs from `census/hand-arch.json`; scored by `rev/score-keys.ts`, which reproduces census `results.json` set1.testScores for T1b exactly):

| Test | In repeated groups (451 pairs, 8 same by hand): agree / correct merges / false merges / false splits | Drawn apart (39): correct merges / false merges / false splits | Software same-kind pairs (394, 109 same): merges / false merges |
|---|---|---|---|
| **Narrow key (chosen, revised)** | 443 / 0 / **0** / 8 | 0 / **0** / 5 | 2 / 1 |
| T1b (first draft) | 448 / 5 / 0 / 3 | 3 / 0 / 2 | 8 / 1 |
| T1 (with "new") | 447 / 5 / 1 (Moon / New moon) / 3 | 3 / 0 / 2 | 8 / 1 |
| T2 numbered series | 444 / 1 / 0 / 7 | 3 / 0 / 2 | 6 / 0 |
| T3 head noun | 425 / 7 / 25 / 1 | 5 / 34 / 0 | 23 / 8 |
| T5 named product | 443 / 0 / 0 / 8 | 0 / 0 / 5 | 34 / 23 |

- **The narrow key merges no pair of different labels on dev.** All 8 hand "same" pairs are split: the two atria, the two ventricles, Phase 1 / Phase 2 trial, near and far high tide, Flower / Next flower, Committee study / Joint committee, Clinical trials / Phase 3 trial, and Plastic bottles / New bottles. Only 2 of them are blank cards (the atria; the tides). The other 6 are real pictures, which P3 does not change.
- **Its one false merge** is two different software components that both carry the label "User" (swagger-petstore, profile 1). When two labels are identical, the label already says they are the same; a shared mark adds no new claim.
- **Dropping only articles or every stop word** scores the same on dev (`rev/score-keys.json`). The planted sets decide it.
- **Rejected:** T1b, T1 and T2 (they merge different things with letters, numbers and sides), T3 (every "… cell" merged) and T5 (Ollama servers with their pull jobs).
- The census's own `census/tests.ts` keeps its T1 and T1b code as the record of what was scored. Its dead `previous` entry (tokens() turns it into `previou` first, census/tests.ts:6, :11) is gone from the shipped module, which has no word list.

**On the marks themselves** (prototype, out/results.md section 2): 28 lessons have 2 or more stand-in cards: 120 cards, 294 pairs. All 292 different pairs are told apart. 0 different pairs are left alike. The 2 hand "same" pairs (the atria; near and far high tide) get different marks. The most cards in one lesson is 11 (outline-kidneys), which needs exactly the plain card and 10 marks.

**Planted controls** (out/results.md section 13): 16 label sets drawn as cards through the shipped module: 0 different things share a mark, 0 same things are split. The first draft's key would have merged a pair in 15 of the 16. The meaning review's 10 synthetic lessons, drawn end to end through generateCompact at profile 2, also give no two different labels one mark.

---

## 4. The algorithm

The pass runs once, when a lesson or a pasted IR is created, after every component has its own resolver pick. It reads only labels, pictures, shapes and statuses.

**Shipped in P3 (V6), `standInMarks`** (proto/ship/icon-variety.ts:13-24):
1. The cards are the nodes drawn with `concept_card`, with no kit shape, whose report status is generic.
   - A concept with `icon=` is never resolved, so it has no report and is never a card (compile.ts:55 resolves only concepts without `icon=`).
   - A concept with `shape=` and no `icon=` **is** resolved and reported (compile.ts:55-57). So the module skips any node with `shape`. Measured through compileIr's domain path: the shaped concept gets no mark (out/results.md section 13).
   - A user pick clears `mark` (section 7).
2. Sort the cards by their V2 key, then by id.
3. Walk the sorted cards. A card whose key is new gets the next number (0, 1, 2, …). A card whose key was seen gets that key's number.
4. If there is only one number, every card gets 0. Numbers above 10 become 0. Every card keeps its number, 0 included, and it is stored (V7).

**Tie-breaks.** Key order, then id. Ids are unique within a diagram (the project's id rule, project.ts:21, and the duplicate check, model.ts:66-77), so the order is total. Two cards can tie on the key only when they are the same thing, and then they share a number anyway. A mark carries no meaning, so which thing gets the plain card does not matter. Only stability does.

**Order independence**, measured (out/results.md section 8):
- 20 seeded shuffles of the component list for each of the 41 lessons, in four modes, and for each of the 70 architecture diagrams in two modes: 6,080 runs, **0 different results**.
- 20 shuffles of each stored answer's concept lines, each lesson drawn again from the start through `generateCompact` and then the pass: 820 runs, **0 different results**.

**Specified and measured, not shipped (V3-V5), `varietyPass`** (proto/pass.ts:52-93):
1. Group the non-generic picks by picture.
2. In each picture drawn more than once, split the members into same-thing clusters (V2). Order the clusters by V3. The first cluster keeps the picture. The others are movers.
3. Take the movers in claim order, strongest first. For each mover, re-resolve with every picture already drawn set aside. Accept the new pick only if:
   - it is not generic;
   - its status is no lower than the old one;
   - it is not already drawn;
   - the floor allows it.
   When two movers want one picture, the stronger claim takes it.
4. Owner option (Q-V2), off: a mover that did not move becomes a marked card, status generic.

The resolver's "set aside" option does not exist yet. The prototype emulates it without editing lib/ (proto/lib.ts:5-30). The product change would be one line in the entry loop at resolve-icon.ts:294-300. That is a freeze-order commit, and P3 does not need it, because V5 ships no swap.

---

## 5. Meaning floors: why no picture is swapped in P3

**What every floor already requires** (proto/pass.ts:73):
- the resolver's own pick, so its domain, softwareFree, REQUIRES2, whole-process and negation rules all apply (resolve-icon.ts:294-300);
- not generic;
- a status no lower than the shared pick's;
- a picture not already drawn.

On top of that:

| Floor | Extra condition | Lessons: changed, better / same / worse | Architectures: changed, better / same / worse | traps-p3 picks changed |
|---|---|---|---|---|
| F0 | none (status only) | 18: 3 / 1 / **14** | 27: 5 / 1 / **21** | tp02, tp03, tp06, tp13 |
| F1 | same resolver group | 7: 3 / 1 / **3** | 9: 2 / 1 / **6** | tp02, tp06 |
| F2 | catalogue confusables (guidance.json `distinguish`) | 1: 0 / 0 / **1** (Growth of new leaves and roots → tree) | 3: 0 / 0 / **3** (database → vector_store) | none |
| F3 | F2, and the label alone scores the new picture higher | 0 | 0 | none |
| F4 | F1, and the label alone scores it higher | 2: 1 / 0 / **1** | 1: 0 / 0 / **1** | tp02 |
| F5 | the label alone scores it higher | 3: 1 / 0 / **2** | 8: 2 / 0 / **6** | tp02 |
| F6 | "description echo": the keeper's label names the shared picture, the mover's label alone gives it nothing, and the new pick is exact and in the same group | 2: **2** / 0 / 0 | 1: 0 / 0 / **1** (V8 + Tokio → query engine) | none |

Every changed pick and my reason for each verdict are in out/results.md sections 3 and 10, and in proto/judge.json (19 distinct lesson moves, 27 architecture moves, 66 demotions).

- **Worse** means less true, or a nonsense pick, even when the old picture was wrong too. A pass must not make nonsense of its own.
- **Changed after the meaning review:** Growth of new leaves and roots → tree is now judged worse. It moves the hand owner off an exact name match onto a weaker picture. So F2 also makes a worse pick on lessons.
- **New moves from the narrow key, judged:** Phase 2 trial moon → distillation (F0, worse); Phase 2 trial demoted to a card (better: the moon was a word-sense error); Next flower demoted to a card (worse: the flower picture is true of it).
- **Typical worse picks:** Quiet period → pendulum ("period"); Gas bubbles → offshore rig; Phase 2 and Phase 3 trial → distillation ("phase"); Exported audio → scraper; Postgres → vector store.

**Why no floor ships.**
- The resolver's runner-up is a word match, not a meaning. Every floor loose enough to make real swaps also makes nonsense. F3 moves nothing. F2 makes worse picks on both lessons and architectures. F6 was fitted to the few cases it can move.
- F6 is the best found. Its trigger (a borrowed picture) fires on 28 dev components, but only 4 of them have a real second pick (Herons, Sea, Valves, Quiet period). Its last two clauses were chosen by looking at those 4, and its only test outside lessons failed.
- The two good swaps are per-concept vocabulary gaps:
  - **Herons:** bird has no "heron" or "wading bird".
  - **Sea:** a sea is not a river, and the tides lesson's physical domain hides the earth group (resolve-icon.ts:46, :295).
  WS-A's alias table (4.11, plan:1148) fixes them where they live, under the per-concept gates. **Phase 1 / Phase 2 trial**, drawn as `moon` at status exact (lesson-1020.json, clinical-trial), is a word-sense error ("phase" matched Moon / phases), not a genuine same-thing pair. It goes to WS-A with them.
- P4 may revisit a swap. To ship one, it needs at least 40 judged moves on fresh data with 0 worse.

**What is drawn instead** (the options drawn in `marks/sheets/1-today.png` to `5-tint.png`):
- **Stand-ins:** option (a), a fixed mark on the card. It is the only option that holds under every look (the mono looks draw every family in one set of greys, mono.ts:11-17). It is golden-safe and changes no meaning. Rejected:
  - monograms read as element symbols (`3-monogram.png`);
  - badges sit on a stretched real picture, so they make a wrong picture look deliberate, and they read as play buttons (`4-badge.png`);
  - tint alone fails for colour-blind viewers (5 of 15 deutan pairs under ΔE 10, `marks/tint-delta.json`);
  - state variants need a D6/D7 rule, and G8 cannot judge them (section 7).
- **Shared real pictures:** kept as they are, at their own status. The icon report says so (V9), and the check lists them for drawing (section 8, G9).
- **Owner option, demotion** (Q-V2), measured. Drawing every shared real picture as a marked card would cut repeats to 33. But it lowers 66 statuses: 24 better, 22 same, 20 worse. The worse ones are states and parts of the keeper's thing (an erupting volcano, a new moon, a river's delta, the next flower). It also hides 5 traps-p3 cases (tp02, tp03, tp05, tp06, tp13) before WS-A fixes them. Restricted to needs-review picks: 21 lowered, 11 better, 3 same, 7 worse, repeats 74. Both trade meaning for variety.

**Prohibit lists.** Two sets of lists apply on dev:
- traps-p3 (A: scripts/fixtures/resolver/traps-p3.json). The design changes none of the 15 cases' picks, as diagrams or in their lessons (out/results.md section 9). Today all 15 are prohibited by design: they are the open cases that 4.3 and 4.4 close at the cause (A: scripts/check-resolver.ts:306). Under profile 2 traps-p3 stays exactly as the resolver alone leaves it, so its gate keeps its meaning.
- The 41 dev lessons' own lists (wt-p3 scripts/fixtures/lesson/{topics,outlines,scripts}.json, and vaccine-exit7's at scripts/eval-lesson.ts:57). No measured swap or demotion in any mode lands on a prohibited picture (out/results.md section 14). The projections skip one catalogue picture a lesson prohibits (outline-tax: take-home pay as `payroll`); the projected counts do not change.

---

## 6. Scope

| Surface | P3 behaviour | How |
|---|---|---|
| **Lessons** (profile 2, Claude or Luna compact) | V6 marks | One call in generate-compact.ts, in the profile-2 branch (:284), after `compileIr` (:287) and before `validateArchitecture` (:290). It sets `node.mark` on the returned architecture. `finishExplain` (explain.ts:40-46, called at route.ts:94) copies nodes whole and appends `rep` after `mark`. The streamed preview has no marks; the final result replaces it (build-preview.tsx:7-9). |
| **Paste tab** (explain viewers, compileIr's domain path) | V6 marks | One call in compileIr, on the domain path only, **before** `explain.finish` (compile.ts:108), so `mark` lands before `rep` as the schema orders them. compileIr is synchronous (compile.ts:38), so this is a static import. On the client it lands in the lazy `@/lib/import` chunk (studio-tab.tsx:140), not the domain-resolver chunk (compile.ts:16). It costs no budget. Pasted software IR resolves mostly to kind pictures, not `concept_card`, so it rarely gets a mark; when it does, it is the same narrow rule. |
| **Documents and pictures** (profile 1; compact, Claude compact and full-graph Luna) | unchanged | Documents are pinned unchanged (P2 D2; R21-doc-identical, check-switches.ts:588-599; check-claude.ts:600, :633). A mark would make a document version 2 (project.ts:54). See Q-V4. |
| **Profile 1 and its snapshot** | unchanged, byte for byte | The pass never calls or edits `resolveIcon` and adds no field to its result. The snapshot (A: check-resolver.ts:396-473) compares `resolveIcon` results only. |
| **Saved diagrams, shares, published and exported files** | unchanged | Nothing re-resolves or re-marks on load (project.ts:66-68), share, publish or export. `publicProject` drops only `rep` (presentation.ts:92-95), so a lesson's marks travel into its share, and mark 0 still says "stand-in" there. A share published before the merge keeps its cached render. |
| **User picks** | respected | `pickIcon` (diagram-studio.tsx:165) and `pickKitShape` (project.ts:114, called by pickShape at diagram-studio.tsx:169) also clear `mark`. `addNode` (:174) never sets one. |
| **Templates** (D19, plan:234) | pass inert | Every template concept is explicit, so there are no reports and no marks. WS-F's check-templates gains a lint: no two concepts with different V2 keys may share a picture or shape. `loadTemplate` is still a stub (templates.ts:12). |
| **Importers** (Mermaid, compose, OpenAPI, …) | unchanged | The legacy path (compile.ts:56, icons.ts:44-50) has no reports. |
| **The 19 shipped example projects** | unchanged | They are byte-frozen golden inputs (check-render-golden.ts:58; 8.4 step 7, plan:2188). See Q-V4. |
| **IR text round trip** | marks lost | `architectureToIr` writes `icon=` for every node and no mark (compile.ts:132-137), so a re-import draws plain locked cards. Only scripts and marketing call it today. |

**The shipped examples, as stored** (`rev/examples-repeats.json`): 19 examples, 219 components, 38 repeats; 14 examples repeat a picture. The busiest:
- dify-frontend: `component` ×7 (BlockSelector, ToolPanel, DataSources and four more), plus `library` ×2;
- dify-ux-flow: `component` ×5;
- dify-process, tauri and tauri-detailed: 4 repeats each (`library` ×3 in both tauri files);
- deno and dify-execution-flow (`runtime` ×3): 3 each.

The owner wrote of examples "where we have a lot of components". My guess is that this means dify-frontend and dify-ux-flow. P3 leaves them exactly as they are (Q-V4).

**New architectures, measured** (proto, out/results.md section 10; census set 2 at profile 1, 55 software diagrams, 367 components, 95 repeats):
- **Word-sense errors, 44** (cli for "commands", dna for "Code"). These are per-concept resolver errors.
- **Same kind, 34** (Postgres and MySQL, Redis master and replica). These are honest if the same kind counts as the same thing (Q-V4).
- **Generic kind pictures, 17** (dify-frontend's seven `component`, and an imported test file's ten `service`: scripts/fixtures/import/microservices-demo.k8s.yaml).

None can be fixed by this pass. Swaps are unsafe (section 5). Generic picks never move. Marks are drawn only on the stand-in card's screen face (marks/draft/stand-in-marks.ts replaces its title bar and lines); no mark has been drawn or tested on `service` or `component`.

How documents would get variety later without touching profile 1:
- the pass runs in the caller after resolution, never inside `resolveIcon`;
- any document-specific scoring is a new profile number chosen by the caller (the `iconProfile` option, generate-compact.ts:236), so profile 1 and its snapshot never change;
- saved diagrams, shares and user picks are never redrawn.

That plan is Q-V4.

---

## 7. Storage, rendering and saying so (V7, V9)

**Schema.** These are WS-0b's files, which take no change after day 2 (plan:2153). So this is a new integrator decision, with no precedent, recorded in the integrator log with this design:
- `Node.mark?: number` (model.ts:11);
- `mark: z.number().int().min(0).max(10).optional()` on `nodeV2`, **between `shape` and `rep`** (project.ts:43). Creation writes the same order: generate-compact sets `mark`, then finishExplain appends `rep`; compileIr sets `mark` before `explain.finish`. So save, open and save again give the same bytes, as pickKitShape keeps for shapes (project.ts:111-113);
- `needsV2` counts it (project.ts:54-56). Lessons and Paste-tab results already carry `rep`, so no path changes version;
- `pickKitShape` drops `mark` along with keeping `rep` last (project.ts:114).

No node in the 19 examples, the render-golden fixtures or the 2 version-2 project fixtures has a `mark` field (`cs-civic.v2.archie.json`'s only `"mark"` is a kit-shape tone). So no pin moves.

**Drawing** (C):
- `nodeArt` (node-art.ts:40-47) returns a **new** NodeArt for a node drawn with `concept_card`, no shape and a mark from 1 to 10. It never changes the cached library entry, which is one object per icon id (node-art.ts:29-38); otherwise every card on the page would draw the first mark.
- Its `art()` states replace the card's title bar and definition lines with the mark, in the kit's darkest token for the card per state: the family detail colour in the light states (isogen.ts:108), the ink token in the dark and mono states (isogen.ts:121; mono.ts:12-16).
- render.ts builds every node's art once (render.ts:290). Both the still at :335 and the story's active overlay at :343 then draw it, and so does `artDataUri` (node-art.ts:61-63). The video (video-export.ts:55), PNG, card, README image and shares reuse that SVG.
- **Studio thumbnails need D.** `thumb()` draws library art from a static `/icon-library/svg/{palette}/{key}.svg` file (diagram-studio.tsx:53). That covers the story-steps list (:244) and the inspector preview (:274). A marked card must go through `artDataUri` instead.

**The set** (written down 21 Oct; sheets re-drawn from it):

| node.mark | Drawn as | Dev lessons that use it (of 28 with 2 or more cards) |
|---|---|---|
| 0 | the plain card | all 28 |
| 1 | square, solid | 28 |
| 2 | half disc, solid | 19 |
| 3 | disc, solid | 14 |
| 4 | down triangle, solid | 8 |
| 5 | triangle, solid | 7 |
| 6 | square, outlined | 5 |
| 7 | half disc, outlined | 4 |
| 8 | disc, outlined | 3 |
| 9 | down triangle, outlined | 3 |
| 10 | triangle, outlined | 1 |

- **Known readings.** The card is drawn as a screen on a stand. On it the triangle can read as a play button, so it comes last in each half: it lands on 7 dev lessons instead of 14. The solid square can read as a stop button, the disc as a pill or a moon. The set has no letters, digits, capsules, crescents, stars or reserved motifs (Bb: assets/shapes/motifs.json:4-13). The first draft's sixth shape, a tall capsule, is gone: outlined, it reads as the digit 0. There is no domain guard. The first draft named one, but it was in no decision and no code, and a guard at render time would break V7.
- **Sheets:** `p3/icon-variety/marks/sheets/2-marks.png` (the plain card and marks 1-10, each with its index, in dark, light, ink on dark and ink on paper at 9:16, and light at 16:9) and `crop-2b.png` (dark and light). The 12-mark sheet is kept in `marks/sheets/superseded/`.
- **Draft module:** `marks/draft/stand-in-marks.ts`, indexed as `node.mark` is (0 or none leaves the plain card), 5 paths and an ink table: 998 B minified, 566 B gzip. It draws all 10 marks exactly as the sheet does, in all 6 states (`rev/draft-check.ts`: 66 of 66). A marked card is about 317 B smaller per state than today's card (`marks/bytes.json`).
- **What G8 says.** WS-Bb's raster similarity scores each marked card 0.74-0.81 against the plain card, and all 45 pairs of marks at or above 0.74, the near-duplicate line (`marks/g8probe.json`; Bb: scripts/lib/gates-raster.ts:19-22, :206). Same-outline variants score high by construction, because 0.4 of the score is silhouette overlap. So G8 is the wrong test for marks, and for the rejected state variants. Whether readers tell the marks apart rests on the owner's look at the sheet; no reading test with people has been done.
- Q-V1 asks the owner to approve this set from the sheet.

**Saying so (V9):**
- **Icon report** (icon-report.tsx, A's file): "Also drawn for: Rock layers, Magma." It lists the other components with the same picture and mark. `IconReport` takes only `rep`, `palette`, `current`, `shape` and `onPick` (icon-report.tsx:28), so diagram-studio.tsx computes the list from the diagram's nodes and passes it as a new prop. No lib/ir copy lands in the SSR studio chunk. It shows only in the editor, for explain viewers, on a node with `rep` (diagram-studio.tsx:274). A share, a PNG or an MP4 shows no note: `publicProject` drops `rep` (presentation.ts:92-95), and the report is editor-only.
- **Tooltip** on a stand-in card (`mark !== undefined`, render.ts:335, C's file): "No picture fits yet." With a mark from 1 to 10, it adds "The mark only tells it apart from the other cards."
- **Sub-label:** a stand-in card drops the "CONCEPT / DEFINITION" sub-label. It is a claim the stand-in cannot back. Today 8 cards in 4 non-general lessons print it (outline-tax, restaurant-order, script-library and web-page; a general subject prints none, render.ts:298). `mark` is stored, so this holds in shares too, where `rep` is gone.
- **The status chip** stays "Generic stand-in" (icon-report.tsx). No status is lowered anywhere.

---

## 8. Gates and metrics (V10)

`scripts/check-variety.ts` is A's and dev only, run in check:engine. Its fixtures:
- `scripts/fixtures/lesson/live-1020.json`: the 41 stored answers and documents of 20 Oct, which D3 makes dev material (plan:218);
- `scripts/fixtures/lesson/variety-hand.json`: the census's same and state pairs;
- `scripts/fixtures/lesson/variety-planted.json`: the 16 planted label sets and the 10 synthetic lessons (proto/planted.ts).

All are pinned by sha256. The replay is $0: generateCompact with the replay model of scripts/eval-lesson.ts:139-141. The prototype shows it reproduces all 417 stored picks.

| Gate | Threshold | Measured now (e1520ef) |
|---|---|---|
| G1 picks unchanged | every icon, kind, status, candidate list, domain and rep identical with and without the pass | 417 of 417 identical |
| G2 order | 20 seeded concept-line shuffles per lesson give identical results | 820 runs, 0 differences |
| G3 marks: never alike when different | (a) the hand pairs: 0 different pairs on one mark within 10 marks; (b) every planted set: each different label on its own mark, each same group on one; (c) the synthetic lessons: no two different labels on one mark. Same pairs split are reported, not gated. | (a) 294 pairs: 0; 2 hand-same pairs split (atria, tides). (b) 16 sets: 0 errors. (c) 10 lessons: 0 |
| G4 ratchet | repeats among different things ≤ 94, of which stand-in ≤ 30 and blank card = 0; lessons with such a repeat ≤ 32 | 94, 30, 0, 32 (from 184, 120, 90, 40) |
| G5 same-thing repeats kept | report only | 6 (Phase 1 / Phase 2 trial among them, which WS-A should fix) |
| G6 traps-p3 | no case's pick changes, as 5 diagrams or in its lesson | 0 of 15 |
| G7 documents and scenes | the check-claude scenes at profile 1 (kitchen, web page, podcast, plain podcast) get no `mark` and today's icons; at profile 2 they keep today's icons and get exactly these marks | profile 1: none. Profile 2: kitchen display 0; podcast mic 1, mp3 0; plain podcast mic 1, mp3 0, dirs 2; web page none |
| G8 locked | an IR with `icon=` on every concept gets no mark; a `shape=` concept gets no mark; `pickIcon` and `pickKitShape` clear it | first two measured (no mark); picks to build |
| G9 the drawing list | prints every shared real picture and every "borrowed" picture (out/results.md section 6) for WS-A and the integrator's batch planning; report only | 64 shared, 28 borrowed |

**Re-basing.** G4, G5 and G9 move whenever WS-A changes inputs: 4.3 turns Bill's invoice into a card, 4.11 fixes Phase 1 / Phase 2 trial, and index commits draw shapes. Each such commit re-bases the numbers in the same commit and says why. A re-base needs E's or the integrator's review, not A's alone, as S10 does (split plan:103).

**What existing gates already cover:**
- the profile-1 snapshot and the byte-identity list (8.4 step 7, plan:2188-2189);
- check-resolver `--dev-only` and traps-p3 at 0 new prohibited.

These cannot fail because of the pass, which changes no pick. check-resolver cannot see the pass at all, since it scores one concept at a time.

**No held-out data.** check-variety reads no held-out file in any mode and has no `--exit` mode. The first draft had the integrator draw fresh-p3's topics at exit. That is dropped, because:
- the plan lets only check-resolver's `--score-fresh-heldout` (step 9) and `--exit` resolve fresh-p3's held-out third (plan:62-66, :1096-1097), and adding a reader needs a plan change;
- the draft gave no rule for a failure, and after the held-out score fixes may only be general rules (plan:1197), so a fix to the key would be tuning on held-out data;
- the narrow key has no tuned word list for held-out data to test, and 6-concept topics (D3) would rarely hold two cards with near-equal labels.

The planted controls (G3 b, c) take its place. If the owner wants an independent test, the place for it is a new dev set drawn after the freeze, not held-out data.

---

## 9. Freeze order, byte ledger, renderer paths (V11)

**Freeze order.**
- No file on 8.4 step 8's list changes (plan:2199-2203; plan:1203-1205): no `resolve-icon.ts`, `domain.ts`, `explain.ts`, `icons.ts`, `aliases2.ts`, catalogue or guidance edit.
- `lib/ir/icon-variety.ts` is added to the list anyway, in the same commit. It reads no resolver data and changes no pick. But the list is meant to hold every file that changes what profile 2 draws (plan:1203), and the pass lands after day 6, so adding it costs nothing.
- The swap would need a `resolve-icon.ts` option. That would be a freeze-order commit, which is one more reason it is not in P3.

**Byte ledger** (E: scripts/check-startup.ts:364-376; plan:2002-2018; E's throwaway merge, p3-fix-E/gates-merged2.log):

| Code | Ledger item | Copies | Cost, gzip | Room |
|---|---|---|---|---|
| `standInMarks` and the V2 key (`lib/ir/icon-variety.ts`) | "IR grammar, planView, inferLoop, profile-2 rules and aliases" (≤ 2.5 KiB per copy; `/^lib\/ir\/[^/]+\.ts$/`, check-startup.ts:367) | 1 Worker (RSC, with generate-compact), plus the client's lazy `@/lib/import` chunk | **429 B** standalone (617 B minified; proto/out/results.md section 12) | About 1,507 B left on the merge (+1,053 B of 2.5 KiB, gates-merged2.log:6), shared with 4.11 `aliases2.ts`, the step-4 rules, `lesson-view.ts` and S10's `lesson-say.ts` |
| The mark paths and ink table (`lib/architecture/stand-in-marks.ts`) | **new item** "stand-in marks", ≤ 0.6 KiB per copy | 2 Worker (`shares`, `ssr/render`, where render.ts and node-art.ts live), 1 client home | 566 B per copy (`marks/draft/stand-in-marks.ts`), so about 1.1 KiB Worker and 0.55 KiB client | Inside T = 42 KiB, of which the merge uses +4.96 KiB (gates-merged2.log:14). "Outside every item" has only about 658 B left (+366 B of 1,024 B, gates-merged2.log:13), so it needs its own item |
| The "Also drawn for" line, and the marked-card thumbnail branch | "studio code that stays static" (≤ 1.5 KiB, check-startup.ts:373) | 1 (`ssr/diagram-studio`) | about 0.3 KiB, an estimate | — |
| `mark` on `nodeV2` | "viewProblem and the version-2 schema checks" (≤ 1 KiB per copy, check-startup.ts:366) | 2 | about 30 B, an estimate | **None: this item already fails** on the merge (+1,181 B rsc, +1,200 B ssr; gates-merged2.log:5, :38) |
| The call in generate-compact.ts | outside every item | 1 | about 60 B, an estimate | of about 658 B left |

The schema item must be re-itemised anyway. E's re-itemisation at the wave-2 throwaway merge must also cover these ~30 B. If the IR line would pass 2.5 KiB there, the integrator re-itemises within T as well. T itself does not move, and no owner question arises. None of this is in the SSR copies the guard removed. Library art grows 0 bytes.

**Renderer paths touched:**
- `lib/architecture/node-art.ts:40-47` (the mark joins the art, as a new object);
- `lib/architecture/render.ts:335` (tooltip and sub-label only);
- a new `lib/architecture/stand-in-marks.ts`.

Not touched: render.ts:22-241, which 8.4 step 7 keeps at "the three reviewed lines" (plan:2197), `artMarkup`, video, raster and shares.

---

## 10. Placement and calendar (V12)

**Owners** (plan:2149-2166):
- **A:** generate-compact.ts, compile.ts's resolver paths, `lib/ir/*`, icon-report.tsx, check-claude's lesson sections.
- **C:** render.ts and node-art.ts.
- **D:** diagram-studio.tsx.
- **WS-0b, through the integrator:** the schema half of project.ts, and model.ts.
- **E:** the ledger.
- **Bb:** specs.
- **F:** check-templates.

**Work, re-costed:**
- **A, about 1 day:** `lib/ir/icon-variety.ts`; the calls in generate-compact.ts (profile-2 branch, after :287) and compileIr (before :108); the icon-report line and its new prop; `check-variety.ts` and its three fixtures; 8.4 step 8's list.
- **C, about 1 day:** the marks module; `nodeArt` (a new object per marked card); the render.ts:335 tooltip and sub-label; a pinned fixture of a marked lesson (check-render-golden.ts has no `--update`; a new fixture, not a re-record).
- **D, about half a day (not one line):** `pickIcon` clears `mark` (diagram-studio.tsx:165); `thumb()` draws a marked card through `artDataUri` (:53, used at :244 and :274); the "Also drawn for" list passed to `IconReport` (:274).
- **The integrator, about a quarter day:** the schema decision (`Node.mark`, `nodeV2`, `needsV2`, `pickKitShape`), with check-ir and the version-2 golden checks.
- **F, about a quarter day:** the template lint in check-templates, plus any template art it forces F to change (none known; `loadTemplate` is a stub).
- **E:** two ledger reviews, and the schema item's re-itemisation (needed anyway).
- **Total: about 3 days** (the first draft said 2.5). A's load goes from about 10 days plus S10 to about 11 plus S10. The plan shows no slack for that.

| When | Who | What |
|---|---|---|
| Thu 22 Oct | the integrator | The owner brief goes with the 22-23 Oct brief, with Q-V1 to Q-V4 and the marks sheet (`2-marks.png`). Owner time: about 10 min in a week at 2.1 h (split plan:296-306). |
| By Mon 26 Oct (day 3) | the owner | Answers. Q-V1 is needed before C starts; the others before wave 2. |
| Days 6-14 (29 Oct-10 Nov) | A, on `wip/p3-A-resolver` | **WS-A step 4.13, "Stand-in marks"**, after 4.3, 4.4 and 4.11, so the gate's numbers are taken on the tuned resolver. |
| Days 8-14 | C, on its branch | The marks drawing. |
| Day 14 (Tue 10 Nov), with the forward merge | the integrator | The schema decision: fields only. |
| **Wave 2, days 15-16 (11-12 Nov)** | the integrator merges | In order: C's marks drawing, then A's step 4.13 beside S10 (both at generate-compact.ts:284-287, both A's), then D's studio part. The plan's wave 2 is Ba, Bb and A (plan:2080), plus S9 and S10 (split plan:286). **C and D in wave 2 are new to both plans.** The integrator accepts them, or moves D's part to wave 3 (days 19-20, plan:2082, where D already merges). If D waits, marks still render everywhere, but studio thumbnails show the plain card for a week, the "Also drawn for" line waits, and a stale mark after a pick draws nothing (V7). E reviews the ledger lines, as for S10. A re-bases every changed lesson row in the same commit. By my reading no check-switches row changes: honestLesson (check-switches.ts:490-496) checks icons, prohibits, subject and rep, which are untouched, and R21-doc-identical (:588-599) covers documents, which get no mark. If one does change, it waits for P1's owner (split plan:103). |
| Day 17 on (from 13 Nov) | A | Each "Index shape batch" commit re-runs check-variety and re-bases G4, G5 and G9, with E's or the integrator's review (step 8, plan:1191). |
| Days 11-22 | Bb | The G9 drawing list feeds the integrator's batch planning. If Q-V3 is yes, one action stand-in with a face replaces one Appendix A spec in a batch due by day 22. C adds its mark face at the 24 Nov data merge. |

**Limits.**
- No merge on 4-6 Nov.
- No new builder session: A, C, D, E and F absorb about 3 days in all. The 5-session limit and its priority list hold (split plan:403).
- WS-G and the scene pilot (from 26 Oct) and L (22-29 Oct) are untouched.
- No prompt change: `COMPACT_SYSTEM` is hashed at check-claude.ts:432, and `LESSON_SYSTEM` is frozen (plan:195).

**Effects on other streams.**
- **WS-C:** kinded views (journey, timeline, cycle) draw nodes through the same art, so marks appear there. There is no layout change.
- **WS-D:** the studio part above. Narration and captions do not read marks.
- **WS-E:** two ledger lines and the schema item (section 9).
- **WS-F:** the template lint.
- **WS-Bb:** the drawing list, and Q-V3's spec.

---

## 11. Risks

1. **A mark can look like a thing.** On the screen-shaped card the triangle can read as a play button, the solid square as a stop button, the disc as a pill or a moon. *Mitigation:* the triangle comes last (7 dev lessons, not 14); Q-V1 names these readings to the owner with the sheet; the set has no letters, digits, capsules, crescents, stars or reserved motifs (Bb: assets/shapes/motifs.json:4-13).
2. **Readers may not tell the marks apart.** "292 told apart" counts mark numbers. G8 cannot measure it (section 7), and no reading test has been done. *Mitigation:* the owner's look at the sheet; a reading test with people is the first thing to add if marks are kept after P3.
3. **The same-thing test merges different things on live data.** Only labels equal after case, punctuation, articles and plurals share a mark now. *Dev:* 0 of 294 pairs, 0 errors in 16 planted sets. *Left:* two different things with an identical label (1 of 394 software pairs, both "User").
4. **The owner expects the real-picture repeats to go.** They do not: volcano ×4 stays until there is a picture for a magma chamber. *Mitigation:* the brief says so plainly and gives the projection (52 with the planned pictures, a projection rather than a run), and the drawing list makes the gap visible.
5. **Bytes on the IR line.** The pass's 429 B is about 28% of what is left, shared with A's own items. *Mitigation:* E measures on the wave-2 throwaway merge, and the integrator re-itemises within T.
6. **More cards after 4.3 and 4.11.** Turning wrong picks into stand-ins adds cards, and a lesson with more than 11 different cards repeats the plain card. *Mitigation:* G4 reports it at each re-base. The 10-mark cap is five shapes, solid and outlined, that stay legible at 9:16 (the sheet).
7. **Marks may make a picture-poor lesson look finished.** *Mitigation:* the tooltip, the chip, and the sub-label rule (V9).
8. **Lost on an IR round trip** (compile.ts:132-137). This touches scripts and marketing only.
9. **The swap is tempting to add late.** Any swap is a new decision with its own measured floor and judged moves. It is not a tweak to this pass.

---

## 12. Owner questions (each with a recommended answer)

**Q-V1. Approve the stand-in marks?** Each different thing drawn with a lesson's blank card gets one of 10 small marks: five shapes, solid or outlined, in ink. Only cards with the same name share a mark. The tooltip says the mark only tells them apart, and the card loses its "CONCEPT / DEFINITION" line. Sheet: `p3/icon-variety/marks/sheets/2-marks.png`. On the screen-shaped card the triangle can look like a play button and the solid square like a stop button, so the triangle comes last. No reading test with people has been done. **Recommended: yes.** It halves the repeats among different things on dev (184 → 94) and changes no picture or status.

**Q-V2. When different things share one real picture and no honest picture replaces it, keep the shared picture, or draw the extra ones as marked blank cards?** The cards would lower their status, and the report would say so. **Recommended: keep.** On dev, drawing all 66 as cards is better for 24 and worse for 20. The worse ones are the same thing in another state or part: an erupting volcano, a new moon, a river's delta, the next flower. Limited to the unsure picks, it is 11 better and 7 worse. Either way it hides traps that WS-A is about to fix. Keeping meets your "no lowered status" rule.

**Q-V3. Swap one planned shape for a "step" stand-in with a face, so actions can take marks too?** **Recommended: yes**, in a batch due by 20 Nov. The integrator swaps out a spec that no dev lesson or template asks for. It removes 23 more repeats on dev (94 → 71; stand-ins 30 → 7; the election count's five identical benches become five different cards). The cost is one spec's review (about 6 min) inside a batch you already review.

**Q-V4. Architectures: change nothing drawn in P3, and do architecture variety in P4? And does "the same kind" count as "the exact same thing"?** The P4 plan has three parts:
- a document resolver profile for the word-sense errors (44 of 95 repeats);
- a small badge to tell instances of the same kind apart, only where you want it (on a true kind picture, unlike the stretched lesson pictures a badge was rejected for);
- the busiest shipped examples redrawn by hand and kept as new pinned files: dify-frontend (`component` ×7), dify-ux-flow (`component` ×5), then tauri or dify-process.

**Recommended:**
- **Yes to P4.** On dev every swap floor that moves anything makes more worse picks than better ones on architectures (21 worse to 5 better at the loosest). Documents and the examples are pinned through P3.
- **The same kind: no for marks, yes for a true picture.** In P3 only cards with the same name share a mark, in lessons and pasted diagrams alike. A real picture that is true of both may be shared (Postgres and MySQL as databases; left and right atrium as heart chambers, once there is such a picture). A badge can number instances later.

---

## 13. Evidence

**Prototype** (the integrator's scratch folder `p3/icon-variety/`; its outputs are committed in `docs/evaluations/icon-variety-2026-10-21/`):
- `proto/pass.ts`: the full pass (V2-V6, the swap floors, the owner option);
- `proto/lib.ts`: the resolver's "set aside" option, emulated read-only;
- `proto/planted.ts`: the planted label sets and synthetic lessons (G3);
- `proto/run.ts`: the runs; `proto/report.ts`: writes the markdown;
- `proto/judge.json`: my verdict on all 19 distinct lesson moves, 27 architecture moves and 66 demotions (one revised and three added on 21 Oct);
- `proto/ship/icon-variety.ts`: what P3 ships, checked equal to the prototype on all 41 lessons (126 cards, 0 mismatches);
- `proto/out/results.json` and `proto/out/results.md`: every number in this file;
- `rev/score-keys.ts` and `.json`: the key scores of section 3; `rev/examples-repeats.mjs` and `.json`: the shipped examples' repeats; `rev/draft-check.ts`: the draft marks module against the sheet;
- `marks/tools/proto.mjs`, `emit-draft.mjs`, `g8probe.ts`, `shoot.mjs`; `marks/sheets/2-marks.png`, `crop-2b.png`; `marks/bytes.json`, `g8probe.json`; the superseded 12-mark files in `marks/sheets/superseded/`.

Run it from wt-p3: `node --import tsx ../p3/icon-variety/proto/run.ts && node --import tsx ../p3/icon-variety/proto/report.ts` (about 20 s; 0 problems). The sheets: `node marks/tools/proto.mjs`, then `node marks/tools/shoot.mjs` (local Chromium, every request refused).

**Data files read:**
- `scratchpad/p3/lesson-1020.json`;
- `p3/icon-variety/census/{hand-judgement.json, hand-arch.json, results.json}`, and the census loaders `census/{lib,lessons,archs,tests}.ts`, which read wt-p3's `public/examples/*.json`, `scripts/fixtures/{import,compact,ir,projects,render-golden}`, `docs/evaluations/consistency-article/consistency.archie.json` and `docs/evaluations/fact-diff-2026-09-27/cases.csv` (the E6 split table, census/archs.ts:38), plus the 20 development sync cases under `census/data`;
- `census/data/sync-zip/` is the experiment-evidence.zip extraction: 234 files in two corpus groups, including `manifest.json`, `validation.json`, `source/` trees and the sync corpus's held-out case files. Only the 20 development cases are opened, after cases.csv filters them (census/archs.ts:36-41). The sync corpus's held-out split is not one of P3's held-out sets;
- `wt-p3-A-resolver/scripts/fixtures/resolver/traps-p3.json`;
- wt-p3 `scripts/fixtures/lesson/{topics,outlines,scripts}.json` (prohibit lists) and `scripts/eval-lesson.ts:57`;
- `wt-p3/assets/isometry/guidance.json` and `lib/architecture/isometry-data.json` (through imports);
- the check-claude scenes (copied from scripts/check-claude.ts:590-633);
- Bb's raster code (scripts/lib/raster.ts, gates-raster.ts) and library rasters, through the G8 probe;
- the P3 plan, the split plan and the integrator log; E's `scripts/check-startup.ts`; `scratchpad/p3-fix-E/gates-merged2.log`;
- the meaning review's `rv-meaning/adversarial.ts` (labels copied into proto/planted.ts).

**Never opened:** founder77.json, fresh-p3.json, heldout-*.json and profile1-snapshot.json. check-resolver was not run. Nothing from /home/user/wheresryan22/anatomy was run or copied.

**Not checked:**
- the real gzip inside built chunks (the figures here are standalone upper bounds);
- the "Also drawn for", thumbnail and schema bytes (estimates);
- how marks render in WebKit and Firefox;
- a blind reading of the mark set by people;
- the gate's numbers after 4.3, 4.4 and 4.11, which do not exist yet;
- one reviewer, me, made every swap and demotion judgement; the census's hand pairs are one reviewer's too.

---

## 14. The integrator's calls, 21 Oct 2026

1. **Accepted as designed.** Marks only in P3, and no swap. The measured floors show every swap that moves a picture
   also makes a worse one somewhere, so the owner's "unless it is the exact same thing" is met for stand-ins now. For
   real pictures it is met as honest pictures arrive.
2. **C and D in wave 2: accepted.** D's part is about half a day in diagram-studio.tsx. Waiting a week for it would
   leave studio thumbnails showing the plain card.
3. **If A slips:** step 4.13 is additive and nothing else depends on it, so it moves whole to wave 3 (days 19-20). It
   never squeezes 4.3, 4.4, 4.11 or S10.
4. **The drawing list feeds WS-Bb's batches.** After the 21 Oct split, P3's diagrams are for human processes. When
   the integrator plans batches 1-3, human-process gaps go first: the step stand-in (Q-V3), people in roles, and
   documents such as a bill, an act or a ticket. Physical gaps (magma chamber, moon phases, delta) wait for scenes.
5. **Not committed:** the census's `data/` extraction, which holds the sync corpus's case files. It stays in the
   integrator's scratch folder.

## 15. The owner's answers, 21 Oct 2026

- **Q-V1:** yes, the marks.
- **Q-V2:** keep a shared real picture.
- **Q-V3:** yes, the step stand-in.
- **Q-V4:** examples now, the rest in P4. In P3, WS-F redraws dify-frontend, dify-ux-flow, tauri and dify-process
  as new example files with distinct pictures wherever an honest one exists. The frozen originals stay as
  golden inputs. Same-kind parts may share a picture only when it is true of all of them. Section 6's row for the
  shipped examples now reads "unchanged in place; redrawn copies added by WS-F".

