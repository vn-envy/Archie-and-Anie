# Founder set (exit 1 of P2)

The founder set is the set of concepts that exit 1 of P2 is judged on (docs/strategy/p2-explain-foundation-plan.md, D8 and
D15). It covers resolver profile 2, the explain profile. It ran with no model calls.

- **Set:** `scripts/fixtures/resolver/founder77.json`
- **Gate:** `scripts/check-resolver.ts`, part of `npm run check:engine`. The set has been frozen and scored, so
  check-resolver requires that state on every run. A blank `reviewedBy`, a missing `baseline.json` or a missing
  `heldout-final.json` fails; none of them switches the gate off.
- **Baseline:** `baseline.json` in this folder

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

## The exit-1 gate: the strict reading

Under profile 2, check-resolver gates all of the following in `check:engine`:
- **The 77 founder cases, the held-out third included:** 0 prohibited and 0 wrong-exact.
- **The 3 extras:** 0 prohibited.
- **The 66 traps:** 0 prohibited, under profiles 1 and 2.

The held-out third is also scored once, and it may never get worse than that recorded score. If the first score is not
0/0, the check stays red. Fixes may then only be general rules that also keep the 66 traps at 0 (D15 step 4), and the
first score stays in this README.

**Who decided this.** The integrator chose this reading on 19 Oct 2026, after the founder approved the lists unchanged,
and told the founder in the chat that day. It is the reading of plan section 4 ("77 under profile 2: prohibited = 0 and
wrong-exact = 0") and section 5. The founder has not confirmed it in a message of their own, and can overturn it (plan
section 11, open question 10). The softer reading, held-out no worse than its first score, is not used.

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

**Who accepted them.** The integrator accepted the exposures the plan creates on 19 Oct 2026, naming items 1 to 5, and
told the founder in the chat that day. Items 6 to 9 are exposures of the same kind: the plan's own lists, and the
reports the tuner read. The WS-A review of 19 Oct 2026 found them after the score, and they were added here in the
builder's second pass. The founder has confirmed none of the nine in a message of their own.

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

**Known side effect.** It is not gated, and the gated sets all state their domains. On concepts that state no domain,
the plan's media and health cues can infer a non-software domain for software text. The words are stream, channel,
subscriber and diagnostics. The effect reaches past single icons:
- **Single icons.** Under profile 2, 5 nodes of the saved projects and the import fixtures are affected, for example
  "ConnectionWatchdog" (re-establishes dropped channels) and "/streams endpoints". 4 of them lose a software icon
  (sink, pipeline, stream, ingest) and fall back to generic. The fifth was generic already.
- **A software icon can become a business icon, exact.** In a 3-concept IR with no domains ("Event stream", "Fan-out",
  "Push channel"), resolver `'domain'` draws Push channel as campaign with status exact, and Event stream as start
  (needs-review). The legacy path draws service, fanout and service.
- **A whole software diagram can turn honest.** When the same IR's Fan-out says it "copies each event to every
  subscriber", profile 2 infers business for all three concepts. No node is left with a software icon (Fan-out falls
  back to step, generic), so subjectOf sets subject general on a software diagram. The WS-A review found this, and the
  builder reproduced it at the second pass.

Profile 1, the importers and the legacy path are unaffected. All of this is dark while EXPLAIN is off: outside the
checks, profile 2 runs only behind EXPLAIN, in resolver `'domain'` for an explain viewer importing Archie IR and in the
lesson route. Before EXPLAIN goes past staff, the owner picks one of two follow-ups:
- drop the words software shares (stream, channel, subscriber) from DOMAIN_CUES2's business cues; or
- make subject general require a domain the IR itself states.

Neither was made here. The first changes the plan's list after the held-out score; the second changes subjectOf, an
interface of plan section 3.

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

**Exit 1 is not met under the strict reading**, and check-resolver, and with it `check:engine`, stays red.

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

**The general rule proposed, not applied.** On its own, "water" does not make a water feature. Under profile 2, each
water icon would need a word of its own catalogue sense besides "water":
- well: well, borehole, pump, shaft, water supply;
- aquifer: aquifer, groundwater, water table;
- irrigation: irrigat*, sprinkler;
- the same pattern for dam, hydro_power, flood, waterfall, lake and river;
- WHOLE_PROCESS's water_cycle cues would drop bare "water" and keep the cycle's own stages.

**What the WS-A review found when it tried the rule.** It tried it in a scratch worktree of its own and committed
nothing:
- The minimal form (REQUIRES for well, aquifer and irrigation, and dropping bare "water" from water_cycle's cues) only
  moves f03 to dam, which f03 also prohibits.
- The full form (each of the nine water icons needs a word of its own) passes every gate: traps 0, dev 0/0, extras 0,
  held-out 0/0, with check-ir and check-import green. But it draws f03 as fungus (needs-review). f03's list does not
  prohibit fungus, but fungus does not mean "water drawn up from the soil". Passing the gate would not mean the
  concept is drawn well.

## Open for the founder

Exit 1 can be declared neither met nor failed until the founder decides, in a message of their own:
1. **f03 (D15 step 4).** One of:
   - (a) adopt a general water rule, landed after the score, with this first score kept on record;
   - (b) amend f03's lists in an "Amend the founder set" commit (after the score, so the first score stays on record);
   - (c) accept 1 prohibited pick under a softer reading.
2. **The strict reading**, which the integrator chose: confirm it or overturn it.
3. **The held-out exposures** above, which the integrator accepted: confirm or overturn the acceptance.

Until then, check-resolver fails on "exit 1 (strict)", and `check:engine`, an `&&` chain, stops there.
