# Codebase explainers: the concept

Status: an exploration on branch `claude/codebase-explainers-explore`, 30 November 2026. Not a plan. Paths are
relative to the repository root, except kit paths (`kit/`, `tools/`, `examples/`, `docs/narration.md`), which sit
in `oss/isometric-explainers/`. Code claims were checked at commit `4b1105c`.

## 1 · The idea in one paragraph

Point an agent at one feature of a codebase. It reads the code and writes down how the feature really works, citing
a file, a line and a commit for every claim. It picks one everyday analogy whose *relationships* match the mechanism.
Then it builds one isometric world where the analogy and the real names share the screen. Captions speak plainly,
labels carry the real code names, and the last beat turns the analogy into the real architecture. "A video of a repo"
is not new: GitDiagram already makes one-minute narrated repo videos ([README](https://raw.githubusercontent.com/ahmedkhaleel2004/gitdiagram/main/README.md)).
Our research found no tool that combines five things: an analogy-to-code mapping a machine can check, one world per
feature, beats that show where the analogy breaks, a fade into the real system, and strict automated QA. That
combination is the idea worth testing.

## 2 · What it would make

| Format | For | Length and aspect | Beats | Built from |
|---|---|---|---|---|
| **Feature explainer** | Docs pages, launch posts, onboarding, "how does X work?" | Long 2:00-3:30 (16:9), short 1:00-1:30 (9:16) | 8-12 | One feature's code at a pinned commit |
| **Whole-codebase tour** | New hires, README, a gallery of "the architecture of X" | About 5:00 (16:9), one chapter per subsystem | 10-12 plus a recap | The fact engine's module graph, plus reading each subsystem |
| **Change or PR explainer** | PR descriptions, release notes, changelogs | 1:00-1:30 (9:16), or a GIF | 3-6 | The fact diff between two commits |
| **Technical cut** (any of the above) | Engineers who know the domain | Same, no analogy layer | Same | Same model, real names only |

Each video ships with its mapping table, its sources (`path:line@sha` plus the quoted line), the commit it was true
at, and a "simplified on purpose" list.

The feature explainer is the strongest format: one mechanism, one world. The whole-codebase tour is the weakest. One
analogy stretched across a whole system breaks, so it needs one world per subsystem, or a city or map analogy
(CodeCity is the one code metaphor with a controlled experiment behind it, [Wettel et al. 2011](https://www.inf.unibz.it/~rrobbes/p/ICSE2011-codecity.pdf)).
The PR explainer is the most deterministic, and the one the product cannot market today (section 5).

## 3 · How it would work

An agent procedure in the style of `oss/isometric-explainers/SKILL.md`. The kit already does most of steps 7, 9 and 10.

1. **Scope the feature (10 min).** One behaviour, one entry point, one exit. Write the one question the video
   answers. Pin the commit SHA.
2. **Read the code (30-45 min).** Trace from the entry point to the exit. For orientation, `repoBaseline`
   (`lib/facts/repo.ts:81`) builds a module graph with no model call: on this repository, 388 files gave 23
   components and 33 connections in about 0.4 s. For a change, `diffFiles` (`lib/facts/diff.ts:57`) sorts what moved.
3. **Build the mechanism model (20 min).** Steps, invariants and failure branches, each with `path:line@sha` and the
   quoted line. Where possible, run the real code on a scripted input so caption numbers come from a run.
4. **Choose the analogy (15 min).** Draft three or four. Keep the one whose relationships match (a road joins two
   towns as a connection joins two components) and that the audience already knows.
5. **Write the mapping table and the breaks (15 min).** Columns: code element, citation, analog, fidelity. Every prop
   maps to code or is neutral ground. At least one beat shows where the analogy breaks.
6. **Write `script.md`.** One idea per beat, a caption of at most 22 words, citations for every claim.
7. **Build the world.** One tile, opened in place. A frame tag (`THE ANALOGY`, later `IN THE CODE`) uses the "two
   frames of reference" pattern (`examples/flyby-boost/world.ts:210`). Captions name the analogy in plain words.
   Labels show the real names, case kept. An `ANALOGY · SIMPLIFIED` tag stays on screen, like
   `SCHEMATIC · NOT TO SCALE` (`examples/booster-landing/world.ts:234`).
8. **The real-view beat.** Without a cut, each prop sinks into a plain box with its real name. The drawn analogy
   becomes the real architecture graph of the same system.
9. **QA.** The kit's QA runs unchanged. Two new checks: every cited line still equals its quote at the SHA, and
   every code label occurs in its cited lines. Then a two-sided review: one reader checks the analogy, an engineer
   checks the code mapping.
10. **Deliver.** Both MP4s, the mapping and sources tables, the commit, and the simplifications.

A science topic takes an agent 1.5-2.5 hours (SKILL.md). We expect a code topic to cost about the same, with the
analogy world as the biggest cost. The prototype measures this.

## 4 · The analogy method and its guardrails

Analogies teach structure well and can plant lasting misconceptions. These ten rules come from the research step.
Each one is something QA or a reviewer can check.

| # | Rule | On screen | Evidence |
|---|---|---|---|
| 1 | Map relations, not looks. The mapping is data | QA fails on a moving prop with no code counterpart | [Gentner 1983](https://groups.psych.northwestern.edu/gentner/papers/Gentner83.2b.pdf); [Sorva 2013](https://dblp.org/rec/journals/jeric/Sorva13) |
| 2 | Show the analog and the real names together, linked | Leader lines from each prop to its real name | [Begolli and Richland 2013](https://escholarship.org/uc/item/1vh2w7kw); [Richland et al. 2007](https://pubmed.ncbi.nlm.nih.gov/17525320) |
| 3 | Fade from the analogy to reality in steps | Analogy word over code name, then code names, then the real graph | [Fyfe et al. 2014](https://doi.org/10.1007/s10648-014-9249-3); Clement 1993 |
| 4 | At least one "where it breaks" beat. No anthropomorphism | A `WHAT IF` beat | [Glynn](https://www.csun.edu/science/books/sourcebook/chapters/10-analogies/teaching-analogies.html); [Spiro et al. 1989](https://core.ac.uk/download/4826397.pdf); [Dijkstra](https://www.cs.utexas.edu/~EWD/transcriptions/EWD10xx/EWD1036.html) |
| 5 | Two lenses for the core idea | A second case or a before/after | d = 0.50 ([Alfieri et al. 2013](https://www.lrdc.pitt.edu/Schunn/papers/ContrastingCasesMeta-AlfieriEtAl2013.pdf)) |
| 6 | Pick a source world the audience knows. Make the analogy optional | A technical cut with no analogy | Expertise reversal ([Kalyuga et al. 2003](https://ro.uow.edu.au/edupapers/136)) |
| 7 | Fix the word channel | Labels next to parts; narration or step-through | Animation with written text showed no significant gain ([Berney and Bétrancourt 2016](https://archive-ouverte.unige.ch/unige:92234)) |
| 8 | Nothing decorative | Every prop maps or is neutral ground | d = 0.86 ([Mayer 2023](https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf)) |
| 9 | Animate only the change that matters | Motion for flow and state; still frames for structure | [Tversky et al. 2002](https://hci.stanford.edu/courses/cs448b/papers/Tversky_AnimationFacilitate_IJHCS02.pdf) |
| 10 | Ground it, keep it fresh, audit both sides | Each beat cites `path:line@sha`; flag it when they change | [Aghajani et al. 2019](https://2019.icse-conferences.org/details/icse-2019-Technical-Papers/49/Software-Documentation-Issues-Unveiled); [Bernstein and Sibia 2026](https://arxiv.org/abs/2609.06095) |

Rule 7 is a real tension: English cuts are captions only. The kit narrates only experimentally, in Hindi, with a
human approving the text (`docs/narration.md`).

The product itself treats showing one thing as another as a defect ("Calm buffer → Cash reserve",
`docs/evaluations/consistency-article/review.md:30`). Its test is that "calmness cannot silently become a financial
reserve" (`docs/next-phase-meaning-first.md:43`). The key word is *silently*. An analogy fits only if it is declared,
labelled on screen, and paired with literal beats that cite code.

## 5 · What exists already

**In the kit (reuse as is).**

| Piece | Where | Use for code |
|---|---|---|
| World, beats, cuts, timing; captions, labels, all QA | `kit/src/timeline.ts`, `tools/qa.mjs` | Unchanged |
| Streams, rings, packets, payload hand-offs | `kit/src/phen.ts`, `kit/src/labels.ts` | Data flow, broadcast, messages between modules |
| Dives between levels | `kit/src/bubble.ts` | System, then module, then function |
| Two frames of reference | `examples/flyby-boost/world.ts:210` | `THE ANALOGY` / `IN THE CODE` |
| Length override | `tools/lib.mjs:126-147` | A 2-3 minute feature cut |

The friction is in text rules, not graphics. Labels are forced to upper case (`kit/src/labels.ts:70, 85`). The
no-URL check (`tools/lib.mjs:162`) blocks any file name with an extension (`render.ts`) and any `obj.method`. Sources
must be web URLs, at least three (`tools/rules.mjs:22, 32-35`). The house windows are 4:40-5:20 and 2:00-2:50
(`kit/src/pacing.ts:68`). There is no multi-line code snippet primitive.

**In Archie & Anie (reuse and overlap).**

| What | Where | Role |
|---|---|---|
| Code to a cited module graph, no model | `lib/facts/extract.ts`, `lib/facts/repo.ts:81` | The tour's skeleton. Structure only: "runtime behaviour is not inferred" (`repo.ts:140`) |
| A citation that a machine can check | `lib/sync/model.ts:16` (`{path, side, line, quote}`), `lib/sync/evidence.ts:43` (`verifyCitation`), `:50` (permalink) | The per-beat claim contract |
| Change sorting between two commits | `lib/facts/diff.ts:57`, `lib/sync/fact-sync.ts:45`, `scripts/sync/self-history.ts` | The PR explainer's skeleton |
| Tours that disclose what they skip | `lib/ir/tours.ts:9, 45` | Literal tour of the real view |
| MP4 and GIF in 16:9, 1:1, 4:5, 9:16 | `lib/studio/video-layout.ts:7`, `lib/studio/video-export.ts` | A literal captioned tour, already built |
| UX stories: action, response, "behind the interface" | `lib/story/model.ts:13, 47`, `lib/story/render.ts:43` | The closest feature-walkthrough format. Unmounted; "revive or delete" (`docs/strategy/three-goals-2026-09-27.md:572`) |
| Archie IR files drawn with no model and no credit (Tier 0) | `lib/import/detect.ts:1-2`, `lib/import/repo.ts:24` | The real-view beat can be a Tier 0 render of the same system |

**Positioning against the roadmap.** "Explainer films" are already planned: an engine in Phase 4, then an AI
Explainers beta for Affogato in Phase 6a (`docs/strategy/indic-voiceovers-2026-10-16.md:390`), at 10 credits per film
from reviewed topic packs (`docs/strategy/pricing-2026-10-15.md:242-248`). The skill is the open-source copy of the
house kit in `marketing/explainers` (commit `b55532d`). So codebase explainers are best seen as a *software domain of
Explainer films*, not a new product.

For it:
- The 15 October personas are "technical writers and DevRel, product teams, then developers" (`pricing-2026-10-15.md:4-5`).
- A feature video is native feed content (Goal 2, `ROADMAP.md:66`).
- Goal 3 already lists "an architecture changelog and time-lapse video" (`ROADMAP.md:118`).

Against it:
- Code sync came off every plan on 15 October (`pricing-2026-10-15.md:7`).
- The copy guard fails any customer copy that says code sync, PR comments, drift, time-lapse or "anything works"
  (`scripts/check-pricing.ts:77-86`).
- GitDiagram's MCP already returns explainer videos (`agents-mcp-2026-10-15.md:116`).
- Both build lanes are booked into spring (`indic-voiceovers-2026-10-16.md:371` and its phase table).

## 6 · What it would take

| Item | In the prototype (this branch, as built) | As a product (the skill) | Rough effort (product) |
|---|---|---|---|
| Case-kept code labels | `codeLabel()` in `world.ts`: a hairline plus `K.qty`, which keeps case | `keepCase` option or `K.codeLabel` | 0.5 day |
| Code snippets | `codeBlock()` and `journalCard()` in `world.ts`; the card holds the six journal lines, the longest 34 characters plus its `L6` | `K.codeBlock` with a width guard, a `code` item kind, a slower reading rate | 1-2 days |
| File names on screen | Write paths without extensions | Split the URL check into a prose check and a code check | 0.5 day |
| Code as sources | GitHub permalinks of a private repository at the pinned SHA. The check is a pattern (`tools/rules.mjs:22`), so they passed without `--force` | Sources of kind `code` (`path`, `lines`, `commit`) and a `cite` tool with a drift mode, modelled on `verifyCitation` | 2-3 days |
| Length and post copy | A `windows` record in `topic.json` (long 120-210 s, short 60-120 s); the post block filled in | A named "feature" window; post copy optional | 1 day |
| Analogy worlds | Hand-built: `world.ts`, 717 lines (planned: about 350) | A library of 5 reusable worlds (map office, kitchen, post office, factory line, transit map) | 2-4 weeks |
| Real view | Plain boxes, three with module paths, beside a kit-drawn copy of the studio's diagram | An IR-to-kit layer, or the product's renderer | About 1 week |
| English narration | None (captions only) | An English voice plus a reviewer, on the kit's narration path | About 1 week, plus voice cost |
| **In the product** | Not attempted | A software mode of Explainer films: registry shapes instead of per-topic art, citation gates, an off/staff/on switch (as `lib/explain/flag.ts`), credits | Months; lane B, after Phase 6a |

The skill version is roughly 5-8 weeks for one person, mostly the world library. The in-product version also needs
IR work: the IR has no "analogous to" relation (`lib/ir/model.ts:20`), and a diagram is classed as wholly software or
wholly general (`lib/ir/explain.ts:30`), so it cannot be half analogy, half code.

## 7 · Risks and open questions

| Risk | Why it matters | Mitigation | Still open |
|---|---|---|---|
| **Accuracy drift** | Code changes; the video does not | Show the commit. A drift check re-verifies citations at the latest commit | Who re-renders, and how often? |
| **Analogy misconceptions** | A metaphor can win on easy questions and seed errors on hard ones ([Hermans et al. 2018](https://research.tudelft.nl/en/publications/thinking-out-of-the-box-comparing-metaphors-for-variables-in-prog)) | Breaks beat, real-view beat, technical cut, two-sided review | No study exists for code explainers. Test with five viewers |
| **Citations prove less than they seem** | A quote check proves a line exists, not that it supports the caption | Quotes on screen; a reviewer checks meaning | The product's own grounding has the same limit (section 8) |
| **Private code** | Quoted lines and internal names end up in a shareable video | Run locally with the user's own model; a redaction list | Should private-repo videos be marked? |
| **Cost per video** | 1.5-2.5 agent-hours plus 10-20 machine-minutes (SKILL.md), against 1-credit diagrams | Agent skill first: the user's own agent pays | Tokens were not recorded on the prototype (section 8); measure them in step 3 of section 9 |
| **Maintenance and licence** | A world library and new checks to keep up. The skill is MIT; the product's 385 icons are the founder's (`THIRD_PARTY_NOTICES.md`, LIC-5) | Stay a skill extension until demand is proven; draw MIT art | Who owns the worlds? Relicense some icons? |
| **Behaviour, not just structure** | The fact engine reads imports and symbols, not sequence | Behaviour comes from an agent reading code, held to citation checks | Can tree-sitter facts (planned) carry sequence? |

## 8 · The prototype in this branch

**The feature and the analogy.** The feature is the product's own trust promise: from a GitHub link to a diagram whose
every part cites a line of the repository's notes (`app/api/github/route.ts`, `lib/architecture/generate-compact.ts`,
`lib/architecture/provider.ts`). The analogy is **the map office**. A drafter who has never seen the territory may
draw only what a traveller's journal says. Every journal line is numbered, and each town and road must cite one. A
town citing no real line goes in the bin. A road citing a blank line is kept but dashed, which is how the product
draws an inferred connection (`lib/architecture/render.ts:320`). A failed map goes back once with a note, then across
the street. Judge agents scored three analogies; the map office had the highest total, though one judge preferred an
assembly line.

Every number on screen comes from the real `generateCompact` and `generateWithFallback`, run with a scripted fake
model at no API cost (`demo/run-demo.ts`). It was re-run for this write-up, and its output still equals
`demo/demo-output.json`. The first draft fails with "fewer than two grounded components with a connection". The
repair passes with 2 attempts and 1 softened connection. A part citing the heading `# Shop` is accepted.

**What it shows.** One 16:9 feature explainer: 3:29 (209.3 s), 9 beats in 5 chapters, captions only, made with the
unmodified kit (no file under `oss/isometric-explainers/` changed). This is the second cut. The review below says
what changed from the first.

| Chapter | Starts | On screen |
|---|---|---|
| The question | 0:00 | The map table, and an invented island drawn as a dashed ghost with a question flag, labelled `an invented component` |
| Two ways in | 0:24 | Your GitHub link goes in at the counter. An Archie or Mermaid architecture file is traced as is, with no model and no credit (`rack · planRepoImport()`, `light table · detectFormat()`). Otherwise the notes or README are pinned up and every line is numbered. A journal card shows the six lines as text, from `L1  # Shop` to `L6  A Worker takes jobs off the queue.` |
| Cite a line | 1:15 | Each part is a pin carrying its literal statement, such as `concept web "Web app" ev=L3`. The loupe (`loupe · acceptLine()`) outlines the cited line on the card, or bins the pin with a verdict (`L40: no such line`, `no line cited`). The first draft fails with the real error and goes back once. The second passes, and the road citing the blank L2 is rolled dashed (`dash roller · inferred: true`). Then a `WHAT IF`: `concept pay "Payments" ev=L1` cites `# Shop` and passes, beside the card `LINE EXISTS: YES / NOT BLANK: YES / NAMES IT: NOT CHECKED` |
| When it fails | 2:34 | `CLOSED · ProviderUnavailable` on desk A, and "Two failures send it across the street, once. With Claude leading, so does no answer." The note says `production: Luna full graph, then compact` |
| In the code | 2:55 | The props sink into plain boxes, three with module paths (`app/api/github/route`, `lib/architecture/generate-compact`, `lib/architecture/provider`). On the right is run A's diagram as the studio shows it: Web app, API, Postgres, Queue and Worker, the dashed Worker-to-Queue edge, and `Source evidence: Web app sends orders to the API.` (`components/studio/diagram-studio.tsx:253`) |

The frame tags are `THE ANALOGY · SIMPLIFIED` (beats 1-8), `COMPACT PATH · STAGING LEAD` (beats 4-8) and `WHAT IF`
(beats 7-8). The drafting beats show the compact extractor. It leads on staging, where Claude runs it
(`config/staging.json:20`, `lib/architecture/provider.ts:55`). Production leads with Luna's full-graph path and uses
the compact path only as the fallback (`config/production.json:29`, `app/api/generate/route.ts:100`, `provider.ts:54`).

**How to watch it.** Open the MP4 in any player. Watch it once on its own, then again with the README's mapping
table open. With little time, look at five moments: 1:02 (the numbered journal), 1:28 (a part binned for citing L40),
2:05 (the road on the blank line), 2:25 (what the check does not prove) and 3:12 (the real view).

| Path (under `explorations/codebase-explainers/`) | What it is |
|---|---|
| `prototype/map-office-youtube-16x9.mp4` | The video: 1920x1080, 3:29, captions drawn in the picture, synthesized sound, no voice. It is the kit's smaller copy (`node tools/encode.mjs --shrink`, H.264 at CRF 26, 53.3 MB). The QA-green original (94.6 MB) and its `.srt` captions stay in the git-ignored `workspace/out/2026-11-30-map-office/` |
| `prototype/map-office-youtube-16x9-sheet.jpg` | The contact sheet: one frame per beat, with its caption |
| `prototype/README.md` | The mapping table (prop, real code with file and line, fidelity), where the analogy breaks, the QA report, how to re-render, the kit friction |
| `workspace/topics/map-office/` | The topic: `world.ts` (717 lines), `long.ts`, `short.ts`, `topic.json`, and `script.md`, which cites every caption and label by file and line at `4b1105c` |
| `demo/run-demo.ts`, `demo/demo-output.json` | The real-code run behind every number |

The 9:16 short was not re-rendered after the review. Its source has the corrected captions and passes static QA at
1:50.1 (26 checks). It keeps the first cut's labels, because a phone frame has no room for the journal card and the
slips. The only rendered short (1:42.5) is from the first cut and still carries its wrong captions. It sits in the
git-ignored `workspace/out/2026-11-30-map-office-before-review/` and should not be shared.

**QA.** `QA GREEN` and `READY` (`workspace/out/2026-11-30-map-office/qa.txt`, git-ignored). There were 54 checks,
none failed: 27 static (duration 3:29.3 in the topic window of 120-210 s; the heaviest beat reads at 10.0 characters
a second, the cap), 17 on every one of 6,279 frames, and 10 on the file (-14.2 LUFS, true peak -2.9 dBTP). The first
make of this cut failed one check, `frozen-stretches` (six still stretches of 6-14 s). Camera pushes of 1.5-3 % fixed
it, with no check relaxed.

**Watch-check.** Six frames were extracted from the committed MP4 (0:16, 1:02, 1:28, 2:05, 2:47, 3:12) and read
with the contact sheet. The committed MP4 and sheet are byte-identical to the QA-green run's smaller copy and sheet.
Every frame matches the README:
- the ghost island;
- the legible journal card;
- the Cache pin with `L40: no such line`;
- the `rel w -> q ev=L2` slip;
- the corrected fallback caption and its production note;
- the named real view with its evidence plate.

Four small faults remain. None of them states anything false:
- The `generate-compact` leader runs down the journal board's left edge before it reaches the lectern (3:12). The
  frame reviewer reported this, and it is still there.
- The `CLOSED` leader crosses the board and the loupe (2:47).
- Desks A and B have no names.
- The end card brands the kit ("Isometric Explainers"), not the product.

**The review: what QA did not catch.** The first cut (2:59.6, 10 beats) was QA green: 109 checks across both cuts,
none failed. Two reviewer agents then checked it. One read every cited line of code. The other looked at frames: 90
taken every 2 s and 157 around beat changes. They reported 26 findings: 8 blocking, 10 should-fix and 8 nits. Both
reported one of them, the short's dangling "Otherwise". Every blocking and should-fix finding was checked, and all
were real.

- **Four blocking findings were false or misleading claims on screen.** The kit's QA could not see any of them,
  because it checks form (pace, overlap, contrast, leaders), not truth. All four were simplifications: two showed one
  configuration as the rule, one stated a rule too broadly, and one mapped a prop to the wrong module.
  - The first cut said "or no answer" also sends the job across the street. That is true only when Claude leads. In
    production, a Luna outage ends the generation (`lib/architecture/luna.ts:27-29`, `lib/architecture/provider.ts:68`).
  - It showed the compact path as what production runs. Production leads with the full-graph path, which re-points or
    fails a bad citation instead of binning the part (`provider.ts:54`, `lib/architecture/verify.ts:157`,
    `lib/architecture/generate.ts:11`).
  - It said "First it looks for a diagram file". Only an `.archie` file, or a Mermaid file named architecture, goes
    before the README (`lib/import/repo.ts:55-59`, `app/api/github/route.ts:62-63`).
  - It labelled the counter, where the link enters, as the generate route. The link goes to `app/api/github/route.ts`
    (`components/studio/studio-tab.tsx:159`).
- **Four blocking findings were about legibility.** With the captions removed, the first cut was "an office of
  unnamed boxes":
  - no line number or part name could be read;
  - the mechanism played out at 15-60 px;
  - the props had only function names;
  - the real-view beat was five unnamed cards.

The second cut fixed all 18 blocking and should-fix findings, two of them only in part: the second draft's pin pace
and the number of module labels (`prototype/README.md`, "What the review changed"):
- captions and labels were rewritten;
- the credit beat was cut;
- the journal card, the per-pin slips and a named real view were added.

Legibility cost time: the cut grew from 2:59 to 3:29, the format's ceiling. Of the nits:
- The end-card brand and the unnamed desks are still on screen.
- The credit-wording nit went with the credit beat.
- The second cut fixed the drift between `script.md` and the dashed-beat caption.
- The second cut also fixed the short's "Otherwise", together with the should-fix findings, and made the stray
  check stroke the check mark that `validateArchitecture()` labels.
- This write-up fixed the budget-stop wording in `script.md`, plus one stale pin-pace figure.
- The chapter tag's lag at beat changes was not re-checked.

**Cost.** Times are wall clock, read from file times. Tokens were recorded for no step, so agent time stands in for
model cost. The demo's model calls cost nothing.

| Step | Agent time | Machine time (2 of the 4 shared CPUs) |
|---|---|---|
| First cut: topic, world, timeline, stills, QA, renders, hand-over | About 1.6 h: 10:14 to 10:59 for the first full render, then about 25 min for the green re-render and hand-over and 25 min for the 9:16 short | About 23 min: long makes of 428 s and 324 s, short makes of 237 s and 241 s, a 45 s mix check, the 52 s smaller copy, stills |
| Two reviews and the fix pass | About 55 min, from the first cut's hand-over (17:40) to the second cut's README (18:34). The reviewers' own times were not recorded | About 15 min: long makes of 415 s and 413 s (frames 293 s at about 21 fps), and the 67 s smaller copy |
| Watch-check and this write-up | About 15 min | Seconds: six frames and one demo re-run |
| **Total** | **About 2.8 h**, against 1.5-2.5 h for a science topic (`oss/isometric-explainers/SKILL.md:17`) | **About 38 min**, against 10-20 min for both cuts of a science topic (`SKILL.md:84`). One make of both cuts takes about 10-11 min; the rest is re-makes |

The research, the demo and the analogy panel came first and were not timed. About a third of the agent time went to
the review and its fixes, and that is the step that made the video true.

**Kit friction met.** No kit file was changed. Each item has a workaround in the topic.

| Friction | Where in the kit | Workaround here | Fix in the kit |
|---|---|---|---|
| Labels are upper-cased | `kit/src/labels.ts:70, 85` | `codeLabel()`, `codeBlock()`, `journalCard()`, `realView()` in `world.ts` (:403, :413, :432, :462) | `K.codeLabel`, `K.codeBlock` |
| File names read as web addresses | `tools/lib.mjs:162` | Paths without extensions, no `obj.field` names | A prose check and a separate code check |
| Sources must be web URLs | `tools/rules.mjs:22, 32-35` | Commit permalinks of a private repository. The check is a pattern, so they pass without being reachable | Sources of kind `code` and a `cite` check (section 6) |
| House windows suit five-minute science | `kit/src/pacing.ts:68` (280-320 s, 120-170 s) | A `windows` record in `topic.json`: long 120-210 s, short 60-120 s | A named feature window |
| Reading pace sets the length | 10 characters a second of everything on screen (`tools/qa.mjs:156`) | The credit beat was cut and captions shortened; 3:29 sits at the ceiling | Narration (rule 7), or a separate reading rate for code |
| Timeline and QA count characters differently | `charsOf` collapses spaces (`kit/src/pacing.ts:107`); QA counts every glyph (`tools/qa.mjs:151`) | The journal card's text is stored single-spaced | One shared count |
| Labels need slots placed by hand, per shot and aspect | `kit/src` has no label placement helper; QA only reports overlaps | A fixed column of slots, with labels fading after their reading time | A slot allocator |
| 9:16 cannot hold a code explainer's text | About 800 px of picture under the header and caption band | The short keeps the first cut's labels | A 9:16 code layout, or no code shorts |
| An AAC peak lowers the whole file | `tools/encode.mjs:22-25` | A timeline change moved the tick | Retry the encode, or limit the peak alone |
| Files are large | `tools/encode.mjs:35` (a keyframe every 15 frames) | The 53.3 MB smaller copy was committed; it is above GitHub's 50 MiB warning size | A preset for docs and the web |

## 9 · Recommendation

**Build a narrower version.** Do not build "explain entire codebases", and do not build it inside the product yet.
Build a feature-explainer mode in the open-source skill. Each video covers one feature. The technical cut comes first,
and the analogy is an option. Citations are code-native, and a code review must pass before anything renders.

**Why.**
- **It works for one feature, at a known cost.** An agent made a 3:29 explainer of a real feature with the
  unmodified kit, with every number taken from the real code. It took about 2.8 hours of agent time and 38
  machine-minutes, including a full review and a re-render. That is a little above a science topic (1.5-2.5 h). The
  next one should be cheaper, because most of the friction above is text handling that the kit can absorb.
- **QA green does not mean true.** The first cut passed 109 automated checks with four false or misleading claims
  on screen. Only an agent reading the cited lines caught them. Each was a simplification, and an analogy invites
  simplifying: one picture of "the office" hid that staging and production run different paths. A product without a
  mandatory code review would ship errors with a clean QA report. The product itself treats this as a defect, a
  meaning that changes *silently* (section 4).
- **The text carried the explanation, not the analogy's motion.** Without its captions, the first cut was "an office
  of unnamed boxes". The second cut became clear by putting literal text on screen: the numbered journal, the IR slips,
  the verdicts and the named real view. Its moving pins are still 30-40 px. The analogy earned its place as a frame:
  the phantom island poses the question, the loupe does not read, the road is dashed. No viewer test has been run, so
  whether the analogy teaches better than a technical cut is still open.
- **Whole codebases do not fit the format.** One feature filled the 3:30 ceiling at the kit's reading pace and needed
  a 717-line hand-built world. A codebase tour would be a series of feature explainers, perhaps on one shared world,
  not one video. Code text does not fit 9:16 either: the short could not take the journal card or the slips.
- **The product is not the place yet.**
  - Code sync came off every plan (`docs/strategy/pricing-2026-10-15.md:7`).
  - The copy guard fails customer copy that sells code sync, PR comments or a time-lapse
    (`scripts/check-pricing.ts:77-86`).
  - Both build lanes are booked into spring (`docs/strategy/indic-voiceovers-2026-10-16.md:371` and its phase
    table).
  - Explainer films start as a beta for the Affogato (Studio) plan, built from reviewed topic packs (Phase 6a,
    `docs/strategy/indic-voiceovers-2026-10-16.md:390`; `docs/strategy/pricing-2026-10-15.md:242-248`).

  The skill is MIT-licensed and sits outside both lanes. GitDiagram's MCP already returns explainer videos
  (`docs/strategy/agents-mcp-2026-10-15.md:116`), so the difference has to be the checked mapping and the citations,
  not the video itself.
- **Each video is true at one commit.** That suits launch posts and docs for stable features. Fast-moving code needs
  the drift check first.

**Not now:**
- the whole-codebase tour;
- the PR explainer;
- the in-product software mode;
- 9:16 code shorts;
- the five-world library, until step 3 below shows the analogy pays.

**This prototype.** It could explain the product's trust promise in its docs or a launch post, after two decisions.
First, should provider names and the staging and production split appear on screen (`COMPACT PATH · STAGING LEAD`,
`production: Luna full graph, then compact`)? Second, the kit's end card needs to become a product one. Re-render
the 9:16 short before sharing any short.

**The first three steps, if building** (about three weeks in all, before any decision on the world library):

1. **Code text and code citations in the kit (about 1.5 weeks, the rows of section 6).**
   - `K.codeLabel` and `K.codeBlock`, with case kept, a width guard and their own reading rate.
   - The URL check split into a prose check and a code check.
   - Sources of kind `code` (`path`, `lines`, `commit`, `quote`), with a `cite` check that re-reads each quote at
     the commit and reports drift, modelled on `verifyCitation` (`lib/sync/evidence.ts:43`).
   - One character count, shared by the timeline and QA.
   - An encode retry before the loudness drop.

   It is done when the map office re-renders with no topic-local text helper (`codeLabel()`, `codeBlock()`) and no
   permalink workaround.
2. **A code procedure with the review as a gate (2-3 days).** Add a `code` domain to `SKILL.md`: scope the feature,
   then run the real code on a scripted input. Every claim in `script.md` lists the configurations it is true for
   (here staging and production, compact and full graph). Before the first render, a reviewer agent reads every cited
   line and must clear each caption for each listed configuration. The frame review follows. Test the gate on the
   first cut's four errors (`prototype/README.md`, "What the review changed"): it must catch all four.
3. **Test the analogy against a technical cut (about a week).** With steps 1-2, make one feature explainer of a
   public repository in two cuts: real names only, and with an analogy. Show both to five viewers from the 15 October
   personas (`docs/strategy/pricing-2026-10-15.md:4-5`). Ask three questions, one of them about a limit, as the
   `WHAT IF` beat does here. Record agent time and tokens. Build the world library (section 6, 2-4 weeks) only if the
   analogy cut does better on that question. Otherwise, ship technical cuts only.
