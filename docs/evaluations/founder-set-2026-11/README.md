# Founder set (exit 1 of P2)

The founder set is the set of concepts that exit 1 of P2 is judged on (docs/strategy/p2-explain-foundation-plan.md, D8 and
D15). It covers resolver profile 2, the explain profile. It ran with no model calls.

- **Set:** `scripts/fixtures/resolver/founder77.json`
- **Gate:** `scripts/check-resolver.ts`, part of `npm run check:engine`. The set has been frozen and scored, so
  check-resolver requires that state on every run. A blank `reviewedBy`, a missing `baseline.json`, or a missing or
  edited `heldout-final.json` or `heldout-final-cases.json` fails; none of them switches the gate off.
- **Baseline:** `baseline.json` in this folder
- **Held-out first score:** `heldout-final.json` (the aggregate) and `heldout-final-cases.json` (the same score, case
  by case) in this folder
- **Exit 1:** decided by the founder on 19 Oct 2026, decisions (A) and (B) below

## The set

- **77 founder cases (f01-f77).** These are list A of the planning session, in file order, across 10 examples: photosynthesis,
  water cycle, bill to law, restaurant, hospital, farm to shelf, fundraising, vaccine, YouTube and manufacturing. Label,
  description, role and the example's domain are copied verbatim.
- **3 extras (x01-x03).** These are the list-B prohibited picks, with split `extra`. They are gated at 0 prohibited and
  are not counted in the 77.
- **Accept and prohibit lists.**
  - `accept` holds the icons that are right to draw with status `exact`; `generic` means a generic result is
    acceptable.
  - `prohibit` holds the picks that change the meaning. Drawing one is a failure at any status.
  - On every concept whose domain is not software or ai, `prohibit` also holds the 121 software-family icons.
  - The WS-A builder wrote the lists on 17 Oct 2026 for all 80 cases. It worked from the concept text and the
    385-entry catalogue only, before any resolver output for these concepts was looked at.
- **Split.** A case is held out when its 1-based index among the 77 is divisible by 3. The 25 held-out cases are f03,
  f06, f09, f12, f15, f18, f21, f24, f27, f30, f33, f36, f39, f42, f45, f48, f51, f54, f57, f60, f63, f66, f69, f72 and
  f75. The other 52 are dev.

## Review and freeze

- **Reviewer:** `reviewedBy` = "Neekhil (founder), chat, 19 Oct 2026, approved as is".
  - The founder was sent the review sheet (`founder77.html`, written by `scripts/resolver-sheet.ts`). Item 1 of the
    message asked for changes by case number, or "approved as is".
  - On 19 Oct 2026 the founder replied "1 and 2 approved". Item 2 was the spike-shape sheet.
  - No list was changed. The freeze commit changes only `reviewedBy` in founder77.json.
- **The freeze commit** is "Freeze the founder set before tuning" (D15 step 1). It holds:
  - the reviewer;
  - `baseline.json`, written by `check-resolver.ts --baseline` before any profile-2 change. It holds both profiles'
    aggregates by split, which are identical because profile 2 still read the profile-1 tables;
  - `casesSha256`, the SHA-256 of the canonical JSON of all 80 cases, every field and the split included.
- **The split is frozen.**
  - check-resolver requires the cases to match `casesSha256` from then on, so a list, a concept or the split cannot
    change unnoticed.
  - An owner amendment would land as its own "Amend the founder set" commit before the held-out score. That commit
    records the new digest in `baseline.json` (D15 step 2).
- **Baseline at the freeze**, under both profiles:

  | Split | Cases | Prohibited | Wrong-exact |
  |---|---:|---:|---:|
  | Dev | 52 | 13 | 11 |
  | Held-out | 25 | 6 | 2 |
  | Extras | 3 | 3 | n/a |

  The generic share on the 77 was 48.1%.

## Founder decisions, 19 Oct 2026

After the held-out score below, the integrator put two questions to the founder (Neekhil) in the chat on 19 Oct 2026,
each with a few answers to choose from. The founder answered both at 13:04 UTC. The questions and the answers are
quoted verbatim. "(Recommended)" is part of the answer as given: the integrator had marked that option.

**(A) Exit 1.**
- The question: "One held-back concept failed the strict bar: "Water from roots" was drawn as a well, with a
  needs-review label. How should P2's exit 1 be decided?"
- **The founder's answer: "Record the miss, fix in P3 (Recommended)".**
- The answer as it was put to the founder: "P2 passes with the held-back score frozen at 1 prohibited and 0 wrong
  exact; it may not get worse. The fix ("water" alone never picks a water feature) lands in P3 and is measured on a
  fresh held-back set, so this set's test stays honest. It is only visible to staff in P2, and it is already flagged."
- Not chosen: "Apply the water rule now, re-score once", and "Keep it failing".

What it means here:
- P2 passes exit 1 with the held-out third's first score frozen: 1 prohibited (f03 "Water from roots", drawn as well
  with status needs-review) and 0 wrong-exact. It may never get worse (the gate below).
- The general rule, "water" on its own never picks a water feature, moves to P3, and is measured there on a fresh
  held-out set ("Carried to P3", below).
- The held-out third is not re-scored for tuning.

**(B) The held-out exposures.**
- The question: "Some held-back concepts also appear in the plan's own examples: Calvin cycle and Ocean, the
  water-cycle test's Ocean, Clouds and Groundwater, and the vaccine lesson. The plan's people and domain word lists
  also overlap a few held-back cases. Do you accept these overlaps, recorded in the founder-set README?"
- **The founder's answer: "Accept and record (Recommended)".**
- The answer as it was put to the founder: "They come from the plan written before the test set was frozen, not from
  tuning. They stay listed openly beside the score."
- Not chosen: "Exclude those cases" ("Drop the overlapping concepts from the held-back score and report the result on
  the rest.").

What it means here: the exposures stay listed beside the score, under "Held-out exposures accepted and recorded".

These two answers settle what the README earlier recorded as the integrator's choices, not yet the founder's: the
strict reading of exit 1 and the acceptance of the exposures. The founder's earlier words on 19 Oct 2026 stand as
before: "1 and 2 approved" (the founder77 lists unchanged, and the 6 spike shapes) and, for the licence, "all of these
icons are designed and built with me with help for my ai agents so we can change it at will".

## The exit-1 gate

Under profile 2, check-resolver gates all of the following in `check:engine`:
- **The 52 dev cases:** 0 prohibited and 0 wrong-exact.
- **The 3 extras:** 0 prohibited.
- **The 66 traps:** 0 prohibited, under profiles 1 and 2.
- **The 25 held-out cases: no worse than the frozen first score, in total and case by case**, decision (A). The run
  compares them with `heldout-final.json` and `heldout-final-cases.json`, and fails if:
  - there are more prohibited or wrong-exact picks than at the score: more than 1 prohibited, or any wrong-exact;
  - there are fewer exact or acceptable picks than at the score: fewer than 7 exact, or fewer than 22 acceptable;
  - any held-out case that was acceptable at the score is no longer acceptable. `heldout-final-cases.json` says
    which cases were;
  - any held-out case that was not prohibited at the score is prohibited now. This holds even when another case moves
    off its prohibited pick in the same change, so that the count stays at 1. At the score only f03 was prohibited,
    and this README names it; check-resolver lists it as `PROHIBITED_AT_SCORE`, and checks the list against
    `heldout-final.json`'s count and against every pick that is still byte-identical to the score;
  - any held-out case that was not wrong-exact at the score is wrong-exact now (none was: `WRONG_EXACT_AT_SCORE` is
    empty). While the first score's wrong-exact count is 0, the count alone already catches this.

  A failing run counts the held-out cases and does not name them; `--reveal-heldout` names them.
- **The two records are pinned.** check-resolver holds the SHA-256 of `heldout-final.json` (as the score commit,
  216fdbe, committed it) and of `heldout-final-cases.json` (as cd1b67c committed it), and fails if either file
  differs by a byte. Lowering the floor therefore means changing the gate's code, in review, never only a data file.

The run also reports, without gating, how many of the 25 held-out picks are byte-identical to the first score.
`--dev-only`, the tuner's run, still never resolves a held-out case.

**How the gate was tested.** Each fault below was planted under profile 2 only, check-resolver was run, and the tree
was restored. The runs print counts, never a held-out pick.
- **Each of these fails at its own check:**
  - the WS-A review's case (its M4): f03 moves off well to a generic pick, which is acceptable, and f06 Calvin cycle moves
    onto water_cycle (needs-review), which f06 prohibits. The prohibited count stays at 1, and the gate fails with
    "1 held-out case not prohibited at the score and prohibited now"; `--reveal-heldout` prints exactly one name line;
  - a second prohibited pick (2 prohibited, and the case check);
  - a wrong-exact pick, and f03 made exact (the count and the case check);
  - an acceptable case made unacceptable with every count held (the case check only; one name line under
    `--reveal-heldout`);
  - Ocean drawn as coral_reef, exact (every count and case check that applies);
  - `heldout-final.json` loosened to 2 prohibited, and `heldout-final-cases.json` with f03 swapped for an acceptable
    case (each fails at its pin; re-pinned in the gate, each still fails, at the `PROHIBITED_AT_SCORE` check);
  - `PROHIBITED_AT_SCORE` emptied, or naming f06 instead of f03;
  - either record deleted; `--record-heldout-cases` while the record exists; a blank `reviewedBy`.
- **These pass, as they should:** the clean tree; f03 moved from well to dam, still its one prohibited pick and so
  no worse; and `--dev-only` with the per-case record deleted.

**`heldout-final-cases.json`** is the first score, case by case. For each of the 25 held-out cases it says whether
the pick was acceptable, and it gives the pick's `outputSha256`, the SHA-256 of its canonical JSON, as the profile-1
snapshot does. No pick is stored in clear.
- It was written once, after decision (A), by `check-resolver.ts --record-heldout-cases`. That option refuses to
  write unless the resolver still gives `heldout-final.json`'s aggregate exactly.
- `lib/` was unchanged from the score commit, 75d741e, to the commit that wrote it.
- Every one of its 25 entries (id, acceptable and digest) was recomputed from a worktree at 75d741e itself, and all
  of them matched.
- check-resolver also requires the file to agree with `heldout-final.json`, at 22 acceptable cases.
- `heldout-final.json` itself is unchanged since the score commit.

**Who decided this.** The founder, in decision (A). The dev, extras and traps parts are the reading of plan section 4
("77 under profile 2: prohibited = 0 and wrong-exact = 0") and section 5, which the integrator chose on 19 Oct 2026.
The founder answered the exit-1 question on that basis, and (A) changes only the held-out part. For the held-out
third, (A) replaces the strict 0/0 bar with the frozen first score, which "may not get worse". The WS-A review of 19
Oct 2026 found that the first version of this gate let a case newly become prohibited while f03 moved off its pick
and the count held, so the case-by-case prohibited and wrong-exact checks and the two pins were added in the
builder's third pass. Fixes for the held-out miss are general rules measured in P3 on a fresh held-out set, never
tuning against this third (D15 step 4).

## How the tuning was kept off the held-out third

- **Dev cases only.** Profile 2 was tuned on the 52 dev cases. The tuner ran `check-resolver.ts --dev-only`, which
  never resolves a held-out case under profile 2. Nothing about the held-out third reached the tuner, not even an
  aggregate or a failed assertion.
- **What the tuner read.** From founder77.json, the tuning session read the dev and extra cases only. For this README
  it also listed the held-out ids with their example names, without their text or lists. It never resolved a held-out
  case and never ran `--reveal-heldout` before the score.
- **What the earlier reports showed.** The tuner did read the WS-A build and review reports of 17 Oct 2026. They name
  a few held-out cases and parts of their lists, as judgement calls for the owner's review. They are item 9 of the
  exposures below. No profile-2 rule was written for any of them: every rule is either the plan's own or came from a
  dev case or the repo's corpora, as listed under "Profile 2 as tuned".
- **Checks not run during tuning.** These run the water-cycle and vaccine fixtures under profile 2 (see below):
  - check-ir's water-cycle profile-2 checks;
  - the lesson checks in check-claude;
  - check-explain-render.

  They ran after the held-out score. The legacy checks they also hold run on profile 1, which the snapshot pins.
- **The profile-1 snapshot.** `scripts/fixtures/resolver/profile1-snapshot.json` stores the founder results as digests
  only. The WS-A review found the plain results there before the freeze, and the commit was rewritten, so no commit on
  the branch holds them.

### Held-out exposures accepted and recorded

The plan itself shows held-out content to whoever tunes profile 2, and so did the earlier WS-A reports. Every such
exposure is listed here, so that the held-out score is read with all of them in view.

**Who accepted them.** The founder, in decision (B) of 19 Oct 2026: "Accept and record (Recommended)". The question
named the plan's examples and its people and domain word lists, as "recorded in the founder-set README", and this
list then held items 1 to 9.
- Before that, the integrator had accepted items 1 to 5 on 19 Oct 2026, the exposures the plan creates, and told the
  founder in the chat that day.
- Items 6 to 9 are exposures of the same kind: the plan's own lists, and the reports the tuner read. The WS-A review
  of 19 Oct 2026 found them after the score, and they were added here in the builder's second pass.
- Items 10 and 11 came after decision (B). They come from the gate for decision (A), not from the plan, so (B)
  does not cover them. **The integrator, as plan owner, accepted them on 19 Oct 2026, after the WS-A merge**
  (3afb5f9 on `claude/kind-dijkstra-h8zoyu`). This is the integrator's acceptance, not the founder's. The reasons:
  - they say only which held-out cases were acceptable at the score, never a pick in clear;
  - decision (A) freezes the score of record, and the held-out third is not re-scored for tuning, so nothing learned
    from them can raise that score. The gate can only hold it or fail;
  - P3 measures its fixes on a fresh held-out set, which neither item touches.

  The founder may still overturn this in a message of his own. They are listed here so that every exposure is in
  view.

1. **Named prohibited picks.** The plan names prohibited picks on two held-out cases: f06 Calvin cycle → water_cycle
   and f09 Ocean → coral_reef (WS-A step 2).
2. **WHOLE_PROCESS.** The rule was designed around f06 Calvin cycle (WS-A step 4). The plan quotes its label and
   description, and states that the rule must remove water_cycle as a pick for it at any status.
3. **The REQUIRES rule for coral_reef** ("coral or reef") follows the plan's own table, and it targets f09 Ocean.
4. **The exit-6 water-cycle check.** check-ir runs `scripts/fixtures/ir/water-cycle.ir` under resolver `'domain'` and
   asserts that Ocean is not a coral reef. The fixture uses the labels of three held-out cases: Ocean (f09), Clouds
   (f12) and Groundwater (f15). Before the freeze, check-ir and the WS-A build report already said that the profile-1
   tables draw the fixture's Ocean as coral_reef.
5. **F's vaccine-lesson assertions** (check-claude, eval-lesson) overlap the vaccine example. Its held-out cases are
   f54, f57 and f60.
6. **The plan's people lists** (PERSON2, the consumers, the workers and the groups) hold words of held-out cases:
   - The plan names "Line cook" (f27) as the reason for the person stand-in, and cook is in its worker list.
   - The plan's "Do not add `server`" matches f24's description, where the server writes the order.
   - The lists also hold waiter (f24), guest (f30), doctor and physician (f33), patient (f33, f36), shopper (f45),
     investor (f48, f51) and viewer (f66). GROUP2's chamber is in f18's description.
7. **The plan's domain cues** hold words of held-out cases:
   - civics: bill (f18, f21, f30), vote (f18), president and veto (f21);
   - health: doctor and physician (f33), hospital and ward (f36), antigen (f54), pathogen (f54, f60), cell and
     "antibod…" (f57), virus and "infect…" (f60);
   - food service: waiter (f24), cook and dish (f27);
   - media: video (f63, f69) and viewer (f66).
8. **Weaker overlaps with the plan's tables.** water_cycle's WHOLE_PROCESS label cue "water" is in f03's label and in
   the descriptions of f03, f09, f12 and f15. Of the REQUIRES words, quiz's "exam" is in f33's label, and carbon_sink's
   "stor…" is in f15's description and f42's label. A REQUIRES word only keeps an icon possible; it never picks one.
9. **The earlier WS-A reports** (17 Oct 2026), read by the tuner:
   - f03 Water from roots prohibits irrigation and well;
   - f06 Calvin cycle accepts reaction, and does not prohibit feedback_loop or practice_loop;
   - f09 Ocean accepts lake and tide;
   - f24 Waiter and f27 Line cook accept generic only;
   - f48 Angel investor accepts investment.
10. **The first score, case by case** (`heldout-final-cases.json`, written after decision (A)). It says which 22 of
    the 25 held-out cases had an acceptable pick at the score, and so which 3 did not. f03 is one of the 3, and this
    README already named it; f06 is visibly another, from the feedback_loop note under the score. No record that can
    be checked offline could hide the third: a digest of the acceptable set falls to at most C(25,3) = 2,300 tries.
    The picks themselves are stored as digests only. check-resolver's `PROHIBITED_AT_SCORE` names f03 as the one
    case prohibited at the score; that adds nothing, since the score and this README already say so. A P3 tuner must
    not read this file, just as it must not read the held-out cases: the held-out third is not re-scored for tuning
    (decision (A)).
11. **The gate's mutation tests.** The WS-A builder's runs and the WS-A review's runs of 19 Oct 2026 planted faults
    on f03, f06 and f09 to test the gate (see "How the gate was tested"). Their failure counts showed whether f06
    and f09 were acceptable at the score. None of it was used for any change: the only resolver change after the
    score is the architect's media-cue fix, whose test is that no recorded pick changes.

**Which held-out results these exposures moved.** The WS-A review compared profile 1 and profile 2 on the held-out
third. Every held-out change comes from a rule of the plan's own:
- f06 from WHOLE_PROCESS, and f09 from the coral_reef rule;
- f27 and f48 from the person stand-in (f48 moved from external to the customer stand-in);
- f57 and f60 from the concept_card actor fallback;
- f66 from viewer as a consumer.

The review also took out every rule the builder added beyond the plan, and no held-out result changed.

**How items 6 to 8 were listed.** The review named most of them. The rest come from a scan run after the score, which
matched the plan's profile-2 word lists against the held-out cases' labels, descriptions and domains. It printed only
case ids, the field matched and the plan's words, and it changed no rule.

## Profile 2 as tuned (D15 step 2)

All of these rules are in `lib/ir/resolve-icon.ts` and apply only under `{profile:2}`. Profile 1 still replays the
profile-1 snapshot exactly. Each rule has a synthetic test in check-resolver ("profile 2 rules") that fails when the rule
is removed. Rules from the plan (WS-A step 4):
- **People.**
  - **PERSON2** recognises the roles of health, food service, civics, funding, media and farming as people.
  - **Consumers** are drawn as `customer`, with status exact.
  - **Workers and officials** are drawn as `customer`, with status generic and the reason "person stand-in". This adds
    teacher, employee and manager, which are PERSON's own working roles.
  - **Groups**, including committee, chamber, senate, congress, parliament, board and panel, are drawn as `team`.
  - **The people icons** (`customer`, `team` and `mentor`) bypass the domain filter in every domain.
  - **A non-person actor** outside software is drawn as `concept_card`, never `external`.
- **DOMAIN_CUES2 and DOMAIN_ALIASES2.**
  - The health cues are widened.
  - Civics maps to people; food service and media map to business.
  - The cue and alias lists are the plan's lists, with plural and inflected forms, for example viral beside virus,
    `immun\w*` for immune, `patients?`, `x-?rays?`, `upload(s|ed|ing)?` and `dish(es)?`.
  - Since the architect's decision of 19 Oct 2026, the media cues leave out stream, channel and subscriber, which
    software text uses too. The decision came after the score; see "The media-cue side effect, and its fix" below.
- **WHOLE_PROCESS**, the plan's table, with plural and inflected forms of its cues (for example `waters?` and
  `rain(s|fall|water)?`): label cues decide candidacy, and the whole catalogue name in the label decides whether the
  pick may be exact.
- **The plan's nine REQUIRES rules.** Each is widened only by its catalogue's own use words:
  - carbon_sink by offset;
  - schema by data model, ERD and record type;
  - probe by liveness and readiness;
  - injection_mold by die casting;
  - reactor by digester, vessel and electrolysis cell. Without these, the saved food-recovery project's "Anaerobic
    digester" lost its reactor icon.

Rules that came from the dev cases, all general:
- **REQUIRES for emissions, gas_supply, cashflow, investment and security.** These came from:
  - f04 Carbon dioxide, which was drawn as emissions once carbon_sink was gone;
  - f08 Oxygen released, drawn as gas_supply;
  - f49 Venture capital firm, drawn as cashflow;
  - f52 Funds wired, drawn as investment;
  - f64 Content moderation, drawn as security. A content "policy" is not identity.
- **The activity cap.** A thing (role object, resource or state) drawn as an activity icon (catalogue kind pipeline)
  that only its description supports goes to needs-review. This came from f50 Term sheet, drawn as investment from
  "proposed investment terms". An earlier, broader version capped every exact pick that only the description
  supported. It moved 45 of 166 exact picks in the saved projects to needs-review, so it was narrowed to things drawn
  as activities.
- **Two guards from the repo's corpora.**
  - In a software or ai domain, "worker" is a job runner, not a person: the mocks' software "Worker".
  - A group word alone makes a team only in a known domain outside software and ai: the saved projects' "Expandable
    group" and "Active panel".

**Dev result under profile 2** (`check-resolver.ts --dev-only`):

| Cases | Prohibited | Wrong-exact | Exact | Needs-review | Generic |
|---|---:|---:|---:|---:|---:|
| 52 dev | 0 | 0 | 14 | 8 | 30 |
| 3 extras | 0 | n/a | 0 | 0 | 3 |

- The 66 traps keep 0 prohibited under both profiles.
- The generic share on the dev cases is 57.7%, against 44.2% at the freeze. The P3 target is at most 20%; it is
  reported, not gated. Most of the rise is the person stand-ins and the icons REQUIRES2 removed.

**The media-cue side effect, and its fix.** The gated sets never showed it. resolveIcon reads the domain cues only
when a concept states no domain the profile recognises (for its own text, and for the document-context prior), and
every founder and trap case states one that both profiles recognise (0 of 80 founder cases and 0 of 66 traps fail to
normalise, under either profile), so the cues never decide one of them. On concepts that state no domain, the plan's
media and health cues could infer a non-software domain for software text, from stream, channel, subscriber and
diagnostics. Before
the fix, the effect reached past single icons:
- **Single icons.** Under profile 2, 5 nodes of the saved projects and the import fixtures were affected, for example
  "ConnectionWatchdog" (re-establishes dropped channels) and "/streams endpoints". 4 of them lost a software icon
  (sink, pipeline, stream, ingest) and fell back to generic. The fifth, "Callback receivers", was generic already.
- **A software icon could become a business icon, exact.** In a 3-concept IR with no domains ("Event stream",
  "Fan-out", "Push channel"), resolver `'domain'` drew Push channel as campaign with status exact, and Event stream as
  start (needs-review). The legacy path draws service, fanout and service.
- **A whole software diagram could turn honest.** When the same IR's Fan-out says it "copies each event to every
  subscriber", profile 2 inferred business for all three concepts. No node was left with a software icon (Fan-out fell
  back to step, generic), so subjectOf set subject general on a software diagram. The WS-A review found this, and the
  builder reproduced it at the second pass.

**The fix: stream, channel and subscriber are no longer business cues** in DOMAIN_CUES2 (`channels?`, `stream\w*`
and `subscribers?` are gone). It was the architect's decision of 19 Oct 2026 (plan section 12). The architect
preferred this fix as long as it changed no recorded pick. The other fix, making subject general require a domain
the IR states, was not needed.

**What changed and what did not.** Each pick was compared byte for byte, as the SHA-256 of its canonical JSON, before
and after the change:
- **Unchanged:**
  - every founder pick, dev, held-out and extras, under both profiles (80 + 80);
  - the 66 traps under both profiles;
  - the other 808 corpus concepts of the profile-1 snapshot under profile 1;
  - the water-cycle and vaccine IR under both resolvers.

  The held-out comparison printed a count only. check-resolver also finds all 25 held-out picks byte-identical to
  `heldout-final-cases.json`, and profile 1 still replays the snapshot's 954 results.
- **Changed, profile 2 only:** 8 corpus entries, which are 4 nodes, each with and without its kind. "/streams
  endpoints", "ConnectionWatchdog", the rust-analyzer "Recursive descent parser" and "Callback receivers" now infer no
  domain and draw profile 1's icons again: ingest, pipeline, stream, and service or external.
- **The probe IR** now keeps subject unset. Event stream draws stream and Fan-out draws fanout, both exact, and no
  concept infers a domain. check-ir now gates this, and check-resolver's "profile 2 rules" gate the four cue phrases.
  Putting the three words back fails both.

**What is left, reported and not gated.**
- **"Push channel" still draws campaign, exact.** No domain is inferred now, and profile 1 draws the same: it is a
  lexical match in the resolver, not the domain cue. P3 can treat it with the other icon-quality work.
- **The health cue `diagnos\w*` remains, and it can turn a whole software diagram, not just one icon.** It still
  infers health for the saved Dify project's "stderr.log" ("Holds private stdio diagnostics"), which then draws step
  (generic) instead of profile 1's sink. In a 2-concept IR with no domains, "stderr.log" ("holds private stdio
  diagnostics") and "Log shipper" ("reads the diagnostics"), resolver `'domain'` infers health for both, draws both
  as step (generic), and `subjectOf` sets subject general on a software diagram. The legacy path draws service and
  service. This is the same failure the three business words caused. The architect's decision covered those three
  words only. Dropping `diagnos\w*` from the health cues would be the same kind of fix. It is the owner's call
  before EXPLAIN goes past staff.
- **Other business cues also read software text as business.** They are outside the architect's decision and are
  listed for the owner beside `diagnos\w*`. Under resolver `'domain'`, in IRs with no domains:
  - "Upload handler" ("accepts uploads from creators"), "Transcoder" ("converts each video") and "Viewer" ("plays
    videos for the audience"): business is inferred for all three, from upload, video and audience. Viewer draws
    reach (exact), Transcoder step (generic) and Upload handler upload (exact);
  - "Menu bar" ("lists the menus"): step (generic), business;
  - "Video player" ("plays videos for viewers"): camera_input (exact), business.

  The legacy path draws service for every one of them. Subject stayed unset in these IRs only because one node kept
  a software icon (upload, click or camera_input).

Profile 1, the importers and the legacy path were never affected. All of this is dark while EXPLAIN is off: outside
the checks, profile 2 runs only behind EXPLAIN, in resolver `'domain'` for an explain viewer importing Archie IR and
in the lesson route.

## Held-out score (D15 step 3)

The held-out third was scored once, on 19 Oct 2026, at commit **75d741e19e1d4e548375c57989f93c2d8ce63460** ("Resolver
profile 2: tuned on the founder dev cases only"). The score commit, "Score the founder held-out third once", adds only
this record and `heldout-final.json`. The resolver is unchanged in that commit.

The command, with every credential and EXPLAIN unset:

```
node --import tsx scripts/check-resolver.ts --score-heldout docs/evaluations/founder-set-2026-11/heldout-final.json
```

Its output, verbatim. The two JSON aggregate lines are left out here; `heldout-final.json` holds the held-out one.

```
PASS: icon resolver — 0 prohibited mappings on 66 trap cases (all) under profiles 1 and 2; needs-review 2/66.
PASS: profile 2 rules — WHOLE_PROCESS cues and cap, consumers, workers, groups and the people bypass, the actor fallback, REQUIRES2, the activity cap for things, and the domain cues and aliases, each against profile 1.
PASS: profile 1 equals the snapshot — 954 recorded results replayed exactly, by default and with {profile:1} (traps 66, founder 80, compact 8, mocks 8, projects 231, projects+kind 231, imports 165, imports+kind 165); 954 corpus concepts all recorded.
Generic share on the 77 under profile 2 (the P3 target is at most 20%): 58.4%.
Wrote docs/evaluations/founder-set-2026-11/heldout-final.json: {"cases":25,"exact":7,"review":3,"generic":15,"prohibited":1,"wrongExact":0,"prohibitedInShortlist":6,"acceptable":22}.
AssertionError [ERR_ASSERTION]: exit 1 (strict): 0 prohibited and 0 wrong-exact on the 25 held-out cases under profile 2; now 1 prohibited and 0 wrong-exact
```

**Result: the held-out third scores 1 prohibited and 0 wrong-exact.** That is not 0/0.

| Split | Cases | Prohibited | Wrong-exact | Exact | Needs-review | Generic | Prohibited in shortlist |
|---|---:|---:|---:|---:|---:|---:|---:|
| Held-out (scored once) | 25 | **1** | **0** | 7 | 3 | 15 | 6 |
| Held-out at the freeze | 25 | 6 | 2 | | | | |

**Under the strict reading in force at the score, exit 1 was not met**, and check-resolver, and with it
`check:engine`, went red. The founder settled it on 19 Oct 2026 with decision (A): this first score is frozen as exit
1's held-out floor, and the gate is green at it.

**The failing case.** It was found after the score was written, with `--reveal-heldout --verbose`, filtered to the
failing line only:

```
✗ p2 f03 heldout Water from roots             → well            needs-review well:22.628 water_cycle:20.529 aquifer:15.785
```

- f03 "Water from roots" ("water drawn up from the soil", science, resource) accepts only `generic`.
- It prohibits well, irrigation, water_cycle, dam, hydro_power, flood, waterfall, lake, river and the software family.
- Profile 2 draws it as `well` (Well / water supply) with status needs-review. The shortlist is water_cycle and aquifer,
  both on the shared word "water".
- The WS-A review had flagged this case for the owner's review ("f03 Water from roots prohibits irrigation and well").
  The owner approved the lists as they were.

**Nothing was tuned against it** (D15 step 4).

**Beyond the gates** (reported, not gated; from the WS-A review):
- f06 Calvin cycle is now drawn as feedback_loop (needs-review), not reaction, its accepted icon. moon, which f06
  prohibits, is still on its shortlist.
- 6 of the 25 held-out shortlists hold a prohibited icon.
- The generic share on the 77 is 58.4%, against the P3 target of at most 20%.

## Carried to P3

Decision (A) moves these here from "Open for the founder", which this section replaces. P2 does not fix them, and
nothing is tuned against the held-out third.

**f03 "Water from roots" (D15 step 4).** It is drawn as well, with status needs-review. f03 prohibits well, so this
is the 1 prohibited pick of the first score. It stays in the frozen score, and the gate allows that score and nothing
worse. Its lists are not amended. The founder did not choose the other two answers offered: "Apply the water rule
now, re-score once" and "Keep it failing".

**Beside f03, the compost lesson (the owner, 20 Oct 2026):** the live lesson eval's compost misses, landfill for "Food
scraps & garden waste" and scrap for "Bacteria", "Worms & detritivores" and "Humus", are carried to P3; the lesson-only
icon rule (profile 2 `softwareFree`, and `lessonSubject`) leaves the held-out score at 1/0/7/22 (prohibited,
wrong-exact, exact, acceptable).
After the lesson fix, the live run of 20 Oct (652cdb8) drew the same compost misses and three more word matches, also
carried to P3 by the founder's decision that day: invoice for "Bill", "Act of parliament" and "Refusal to sign"
(bill-to-law, tagged business), quench for "Cooling" (fever) and library for "Library catalogue" (script-library).

**The general rule: "water" on its own never picks a water feature.** It moves to P3 and is measured there on a
fresh held-out set. As proposed, each water icon under profile 2 would need a word of its own catalogue sense
besides "water":
- well: well, borehole, pump, shaft, water supply;
- aquifer: aquifer, groundwater, water table;
- irrigation: irrigat*, sprinkler;
- the same pattern for dam, hydro_power, flood, waterfall, lake and river;
- WHOLE_PROCESS's water_cycle cues would drop bare "water" and keep the cycle's own stages.

**What the trials found.** The WS-A review tried the rule in a scratch worktree of its own and committed nothing:
- The minimal form (REQUIRES for well, aquifer and irrigation, and dropping bare "water" from water_cycle's cues) only
  moves f03 to **dam**, which f03 also prohibits.
- The full form (each of the nine water icons needs a word of its own) passes every gate: traps 0, dev 0/0, extras 0,
  held-out 0/0, with check-ir and check-import green. But it draws f03 as **fungus** (needs-review). f03's list does
  not prohibit fungus, but fungus does not mean "water drawn up from the soil". Passing the gate would not mean the
  concept is drawn well.

**For P3.**
- Measure the rule on a fresh held-out set, frozen before any tuning, as D15 does here.
- This set's gate still applies, as a floor, in total and case by case. The rule may change f03's pick, but it must
  not make any held-out count worse, make an acceptable case unacceptable, or make any other held-out case prohibited
  or wrong-exact. Moving f03 off its prohibited pick does not buy room for another case to take one: the count would
  hold at 1, and the gate fails all the same.
- This matters for the water rule in particular. It rewrites WHOLE_PROCESS's water_cycle cues, and those cues are
  what keep f06 Calvin cycle off water_cycle, the prohibited pick the plan itself names for f06 (exposure item 1). A
  form of the rule that moved f03 off well and f06 onto water_cycle would fail.
- For example, the full form's move of f03 to fungus at needs-review keeps f03's part of the gate green: it removes
  the prohibited pick, and f03 is not acceptable before or after (it accepts only generic). The trial reported 0
  prohibited and 0 wrong-exact on the held-out third, so no other case took a prohibited or wrong-exact pick. It did
  not report the exact and acceptable counts, which the gate also checks, so whether that form keeps the whole gate
  green is not known. Green would still not mean f03 is drawn well (see the trial above).
- The other P3 measures noted beyond the gates: the generic share on the 77 (58.4%, against the target of at most
  20%), and f06 Calvin cycle drawn as feedback_loop (needs-review) rather than reaction.
