# Scene pilot: builder log

The builder's log for the scene pilot (split plan S11-S15, Appendix C). It holds the hours, the measures of C.5 and
each gate result, with the command that made it. Results files are in `pilot/results/`. Every command runs from
`marketing/explainers` through `p3-tools/env-pilot.sh` (heavy ones through `p3-tools/heavy.sh`).

## Hours (C.5 "port time": builder hours from the first commit to QA green)

The plan started early: on 22 Oct the owner said "go now", so pilot days 1-3 ran on Thu 22 Oct, not 26-28 Oct.

| Session | UTC, 22 Oct | What |
|---|---|---|
| 1 | 10:24 - 10:55 | Day 1: the four references and their kit timelines, the probe tools, spec.ts. First commits at 10:42:41. Cut off at about 10:55 by an account error, with compile.ts started (uncommitted). |
| (outage) | 10:55 - 11:03 | Not builder time. |
| 2 | 11:03 - 11:48 | Reviewed and kept session 1's work. Days 2-3: compile.ts finished, lava and wind specs, the gate tools. Cut off by the usage limit after 9b04d73 (pushed as a backup by the integrator). |
| (stopped) | 11:48 - 18:19 | Not builder time. |
| 3 | 18:19 - 19:25 | Re-ran the grammar-v0 gates on 9b04d73 (green, 18:21-18:24). Days 4-5: El Niño, the body family card, arms.mjs, then northern lights; the family gates over all four specs (19:14-19:21). |
| 4 (fix pass, 23 Oct) | 06:44 - 07:42 | The two reviews' blocking items: see "Fix pass, 23 Oct" at the end. Not port time for either topic. |

Session 3 did not merge `origin/claude/p3-explain-anything`, though its resume note asked for it: the stream's rules say
this branch never merges P3 (S11), and nothing in the pilot reads the integrated base's files.

| Topic | First commit | QA green and beat times in tolerance | Builder hours |
|---|---|---|---|
| grammar + compiler + lava | 10:42 | 11:40 (lava QA GREEN, `pilot/results/lava-qa.txt`) | 0.85 h (58 min less the 8 min outage) |
| wind (on the same compiler) | 11:23 (lava committed) | 11:40 (wind QA GREEN, `pilot/results/wind-qa.txt`) | 0.3 h |
| El Niño (test set) | 18:46 (after QA green) | 18:44 | 0.4 h, from the first read (18:24) |
| northern lights (test set) | 19:20 (after QA green) | 19:15 (all three palettes) | 0.35 h, from the first read (18:54) |

Builder hours from the first commit (10:42) to the family gates (19:21): 0.2 h + 0.75 h + 1.1 h = **2.05 h**, over
three sessions. With day 1 before its first commit, 2.35 h.

Day 1 before the first commit took about 0.3 h more (10:24 - 10:42).

## `pilot-grammar-v0`: ready to tag at 9b04d73

Re-run on 22 Oct at 18:21-18:24 UTC on 9b04d73 (load 1.2-3.7): tsc clean; lava long and short PASS (worst 0.145 s and
0.40 s); wind long and short PASS (0 s); kit QA GREEN, 108 checks per spec (`streams/pilot/s3/verify-v0.log` in the
scratchpad). Nothing in days 1-3 needed redoing.

## Gate measures for `pilot-grammar-v0` (the design set)

### Outside lines (O)

**O = 0 for both topics.** Each renders from `kit/spec/compile.ts`, `kit/spec/spec.ts` and its spec JSON alone. The page
entry (`pilot/tools/lib.mjs` `specEntry`) is the same four lines for every spec. Nothing in `kit/src/**`, `tools/**` or
any product file was edited (`git diff 2ec1822 --name-only` lists only files under `kit/spec/` and `pilot/`).

### Spec size (S15: at most 25 KB each)

| Spec | Canonical JSON | File | Content id |
|---|---|---|---|
| `pilot/specs/lava.spec.json` | 17,717 B | 20,286 B | `xs_ea3bc433b12e` |
| `pilot/specs/wind.spec.json` | 13,843 B | 16,171 B | `xs_7963b2fe9722` |

S12 estimated lava at 8-12 KB. It is 17.7 KB: its 23 facts with their quoted text are 3.2 KB of it.

### Beat times against the kit's timelines (S15: every beat within ±0.5 s)

`node pilot/tools/compare.mjs --spec pilot/specs/<s>.spec.json --ref <slug>` (Chromium, the same page loader as the
references). Every clock mark of every beat (start, move end, settle, text, typed, read end, caption out, end, each
item) is compared two ways: in the cut ("abs") and from the beat's own start ("rel").

| Topic | Cut | Length, kit → spec | Worst abs | Worst rel | Result |
|---|---|---|---|---|---|
| lava | long | 307.966 → 307.821 s | 0.145 s | 0.145 s | PASS (16 beats) |
| lava | short | 144.8 → 144.4 s | 0.40 s | 0.40 s | PASS (10 beats) |
| wind | long | 302.997 → 302.997 s | 0 | 0 | PASS (15 beats) |
| wind | short | 151.538 → 151.538 s | 0 | 0 | PASS (10 beats) |

The only differences are two camera moves in lava: `stop` glides 3.055 s, not 3.2 s, and the short cut's `fountain`
1.6 s, not 2.0 s. The kit times a move from how far the frame travels; the spec's solved cameras travel a little less.

### Kit QA (`tools/qa.mjs` staticQA and crossQA, QA_VERSION 2, unchanged)

`node pilot/tools/qa-spec.mjs --spec pilot/specs/<s>.spec.json` runs the kit's static QA on four pages per topic:
the long and short cuts (house windows) and the lesson cut at 16:9 and 9:16. The lesson page's two window checks are
read against 60-90 s (gaps.md G2); every other check is the kit's.

| Topic | Checks | Result | Lesson cut (16:9 / 9:16) |
|---|---|---|---|
| lava | 108 | GREEN | inside, r-charge, r-gas, fountain: 84.4 s / 63.5 s |
| wind | 108 | GREEN | air, lift, gen, tower: 88.8 s / 65.2 s |

The same QA is GREEN in colour-dark and mono-light too (108 checks per topic each, `--palette`). Full kit QA on
rendered frames (`tools/qa.mjs <run dir>`) belongs to days 8-9.

### Frame build (C.3's method; `node pilot/tools/measure.mjs`)

Node, measureText stubbed at 0.52 em, 400 frames per cut after 30 warm frames. The machine was shared: load average
6-9 on 4 CPUs while these ran (11:40 UTC), so every number is noisy. The reference and the spec ran back to back.

| Topic | Page | p50 | p95 | max | Bundle, min + gzip |
|---|---|---|---|---|---|
| lava | reference, long | 5.28 ms | 9.67 ms | 22.6 ms | 45.2 KB |
| lava | spec, long | 5.63 ms | 8.07 ms | 51.4 ms | 75.8 KB |
| lava | spec, lesson 16:9 | 4.61 ms | 7.95 ms | 17.4 ms | 75.8 KB |
| lava | reference, short | 4.58 ms | 9.23 ms | 35.3 ms | 45.2 KB |
| lava | spec, short | 4.26 ms | 8.56 ms | 21.3 ms | 75.8 KB |
| lava | spec, lesson 9:16 | 3.94 ms | 6.22 ms | 17.8 ms | 75.8 KB |
| wind | reference, long | 3.56 ms | 13.29 ms | 22.2 ms | 49.5 KB |
| wind | spec, long | 1.73 ms | 8.33 ms | 25.1 ms | 75.0 KB |
| wind | spec, lesson 16:9 | 1.80 ms | 10.30 ms | 29.9 ms | 75.0 KB |
| wind | reference, short | 4.33 ms | 16.45 ms | 37.4 ms | 49.5 KB |
| wind | spec, short | 2.76 ms | 11.39 ms | 22.1 ms | 75.0 KB |
| wind | spec, lesson 9:16 | 1.62 ms | 9.13 ms | 16.2 ms | 75.0 KB |

Every p95 is under the 33 ms frame budget. **The bundle is 30 KB larger**: the spec page carries zod (the schema and its
checks) and the compiler. S14 puts zod validation in the Worker; a client that compiles an already validated spec would
not need zod. P4 should measure that split before it budgets the engine.

### Single-use lines (S): the design-set baseline

`node pilot/tools/coverage.mjs pilot/specs/lava.spec.json pilot/specs/wind.spec.json` (V8 precise coverage, mapped to
source lines through the bundle's source map; every cut of both pages built and 240 frames of each drawn).

| File | Executable lines | Run by lava | Run by wind | Only lava | Only wind | Run by neither |
|---|---|---|---|---|---|---|
| kit/spec/spec.ts | 218 | 218 | 218 | 0 | 0 | 0 |
| kit/spec/compile.ts | 843 | 607 | 587 | 240 | 220 | 16 |

C.5 gates S only on lines added after `pilot-grammar-v0` (El Niño and northern lights: at most 200 each). For the
design set it is reported: 367 compile.ts lines serve both topics, 460 serve one. The test topics are where the count
starts (`--since pilot-grammar-v0`).

## What the ports needed from the grammar

- Lava: 7 parts, 5 channels, 7 phenomena, 6 shots, 15 beats, 23 facts. Every drive is a clock mark with an offset.
- Wind: 12 parts on three levels (the turbine, the open nacelle, the open generator), 7 channels, 11 shots with dives
  and surfaces, 14 beats, 18 facts. It added to the grammar: the series number (`number`), and that a tag's display
  factor (SLOWED ×20) needs no fact.
- Kit gaps found (logged in `pilot/gaps.md`, never patched): G5 (a drive cannot depend on which beats a cut holds),
  G6 (no relative drive), G7 (`markOn` can miss 3:1 on a cable's fill).

## Known weak spots (for the owner's review on 11 Nov, not gated now)

- Wind's blade section is a schematic triangle drawn by compile.ts, not the reference's velocity triangle to scale.
  Its four names sit inside the bubble but crowd at 9:16.
- Labels follow per-aspect rules taken from the references (a column ending at x 440 in 9:16, a 140 px leader in
  16:9). The references place some labels by hand (lava's VENT up and to the right); the spec's are plainer.

## Day 4: El Niño (test set), from v0

**Hours.** Reading the reference from 18:24, first edit at 18:31, QA green in all three palettes at 18:44, committed at
18:46 (9c51151, ff5b045, 9829da3). Port time: **0.4 builder hours** (18:24 - 18:47). C.5 counts from the first commit;
the work ran before its first commit, so the log gives the span from the first read to QA green instead.

**Outside lines (O): 0.** `git diff --name-only 9b04d73` lists only `kit/spec/spec.ts`, `kit/spec/compile.ts`, the spec
JSON and `pilot/**`. Nothing in `kit/src/**`, `tools/**` or the product.

**Single-use lines (S): 104** of compile.ts (V8 coverage of all four specs, lines added since 9b04d73 that only El Niño
runs; `pilot/results/coverage-family.json`). Under the cap of 200. Measured with lava and wind only, it was 113
(`pilot/results/coverage-elnino.json`); nine of those lines also serve northern lights. The lines are dense: 12,911
bytes, 124 bytes a line, against a mean of 82 bytes a non-blank line in compile.ts at `pilot-grammar-v0`. At that
density they would be about 157 lines. spec.ts adds 0 single-use lines: its schema and grammar run for every spec.

What El Niño added to the grammar (spec.ts): a sea top whose surface tilts with a channel; a layer bed that tilts; flows
as fields (lines along a surface or up a face, a loop whose rising branch moves); a cloud tower and a ridge as props; a
radar altimeter and a moored buoy; plain notes; a hand-off's travel; a dive's magnification; a reveal of seconds only;
16 drives a beat. General compiler rules it needed, now used by every spec: a plate stays where it appeared; a quantity
sits with its part's name; 9:16 plates hang under their subject below a caption band, clear of the caption's leader
and the tags; a short leader up and left when the left has no room; lit parts run live.

**Spec size:** `elnino.spec.json` 17,852 B canonical (20,692 B file), `xs_f4fb121ccc55`; 11 parts, 7 channels, 7
phenomena, 5 shots, 15 beats, 18 facts. Under 25 KB.

**Beat times** (`compare.mjs`, Chromium; `pilot/results/elnino-times.json`): long 319.58 s and short 151.707 s, the
kit's own lengths; **worst difference 0 s** on every mark of every beat, both cuts.

**Kit QA** (`qa-spec.mjs`, QA_VERSION 2): **GREEN, 108 checks**, in colour-light, colour-dark and mono-light (long,
short, and the lesson cut at 16:9 and 9:16; `pilot/results/elnino-qa.txt`). One fix on the way: the buoy's sensors
read 2.40:1 on the warm water in colour-dark, so they take the first signal colour that keeps 3.2:1.

**Lesson cut:** r-pool, wave, arrive, r-feedback: 89.8 s at 16:9 and 66.8 s at 9:16 (60-90 s).

**Frame build** (`measure.mjs`, 400 frames a cut; load 3.6-4.1 on 4 CPUs at 18:53, so noisy;
`pilot/results/elnino-frames.json`):

| Page | p50 | p95 | max | Bundle, min + gzip |
|---|---|---|---|---|
| reference, long | 4.58 ms | 8.24 ms | 19.5 ms | 43.3 KB |
| spec, long | 5.02 ms | 8.41 ms | 29.5 ms | 80.9 KB |
| spec, lesson 16:9 | 5.06 ms | 12.54 ms | 54.3 ms | 80.9 KB |
| reference, short | 5.53 ms | 11.27 ms | 32.9 ms | 43.3 KB |
| spec, short | 6.63 ms | 10.63 ms | 24.9 ms | 80.9 KB |
| spec, lesson 9:16 | 4.82 ms | 8.46 ms | 20.3 ms | 80.9 KB |

Every p95 is under 33 ms; one lesson 16:9 frame reached 54 ms under the shared load.

**Regression check.** After El Niño's compiler changes, lava and wind keep their beat times (0.145 / 0.40 s and 0 s)
and stay QA green in all three palettes (18:43-18:44).

**Known weak spots** (for 11 Nov, not gated): the 9:16 plates hang straight down rather than where a hand would put
them; the satellite label sits up and left on a short leader; the cloud tower rises under the header in the section
shots (the reference does the same).

## Day 5: northern lights (test set), from v0

**Hours.** Reading the reference from 18:54, first draft at 18:58, kit QA green in colour-light at 19:14 and in all
three palettes at 19:15, committed at 19:20 (3ce70cb, 0fe5fe6, a990701). Port time: **0.35 builder hours** (18:54 -
19:15), counted as for El Niño.

**Outside lines (O): 0.** `git diff --stat 9b04d73` outside `kit/spec/**` and `pilot/**` is empty. Nothing in
`kit/src/**`, `tools/**` or the product.

**Single-use lines (S): 180** of compile.ts (V8 coverage of all four specs, lines added since 9b04d73 that only northern
lights runs; `pilot/results/coverage-family.json`). Under the cap of 200, with 20 to spare. The lines are as dense as El
Niño's: 21,923 bytes, 122 bytes a line. At grammar-v0's 82 bytes a line they would be about 267 lines, over the cap.
The gate counts lines, so it passes; whether line density should count is the integrator's call (see the note below).

What northern lights added to the grammar (spec.ts): a body that travels from one part to another on a channel, or sits
at an offset from the part it is placed from; a stage's own unit (the sky in km under an Earth in metres); a second
magnifier bubble on one reveal; a cut that ends on its own hold; a label's side; a zoom cap per aspect; up to 24
phenomena. General compiler rules it needed, now used by every spec: a label's side, flipped when it would cross the
caption's leader; a closing hold under its own id; caption anchors for a magnifier bubble.

**Spec size:** `northern-lights.spec.json` 20,219 B canonical (24,084 B file), `xs_37902d5c8f58`; 12 parts on two
levels (the Earth in space, the sky over the land), 21 channels, 21 phenomena, 8 shots, 14 beats and a hold, 16 facts,
13 sources. Under 25 KB. The file was laid out like `elnino.spec.json` after the gate run; its parsed value and its id
did not change.

**Beat times** (`compare.mjs`, Chromium; `pilot/results/northern-lights-times.json`): long 298.761 s and short 139.151 s,
the kit's own lengths; **worst difference 0 s** on every mark of every beat, both cuts. Two shots (`tail`, `shield`)
needed a zoom cap per aspect for their moves to take the kit's time.

**Kit QA** (`qa-spec.mjs`, QA_VERSION 2): **GREEN, 108 checks**, in colour-light, colour-dark and mono-light (long,
short, and the lesson cut at 16:9 and 9:16; `pilot/results/northern-lights-qa.txt`). Fixes on the way, all in the spec
or compile.ts: the solar storm's action ran while its labels were up (dropped); a leader crossed the speed plate (the
plate moved to the storm's top); leaders crossed other labels (labels now take a side); the field's 9:16 label sat
under the UI (moved right); at 9:16 the atoms' quantities sat in the light cones (placed above the high atom and
below and right of the low one); the lesson ran 90.1 s (the oval chapter keeps one label).

**Lesson cut:** r-sun, link, oval, atom: 89.8 s at 16:9 and 63.4 s at 9:16 (60-90 s).

**Frame build** (`measure.mjs`, 400 frames a cut; load 1.8 on 4 CPUs at 19:18;
`pilot/results/northern-lights-frames.json`):

| Page | p50 | p95 | max | Bundle, min + gzip |
|---|---|---|---|---|
| reference, long | 5.87 ms | 13.23 ms | 29.9 ms | 48.4 KB |
| spec, long | 9.29 ms | 15.08 ms | 19.9 ms | 88.2 KB |
| spec, lesson 16:9 | 9.32 ms | 15.33 ms | 21.2 ms | 88.2 KB |
| reference, short | 4.68 ms | 10.60 ms | 17.1 ms | 48.4 KB |
| spec, short | 9.28 ms | 14.93 ms | 18.2 ms | 88.2 KB |
| spec, lesson 9:16 | 9.25 ms | 15.91 ms | 26.5 ms | 88.2 KB |

Every p95 is under 33 ms. The spec page's median frame is about twice the reference's; the cause was not looked into.
The bundle is 40 KB larger (zod and the compiler, as for the design set).

**Regression check.** After northern lights' compiler changes, El Niño keeps 0 s, lava 0.145 / 0.40 s and wind 0 s,
and all three stay QA green in all three palettes (`pilot/results/gates-family.log`, 19:14-19:16).

**Known weak spots** (for 11 Nov, not gated): each atom shows one hit per beat, with no repeats and no level dial; the
solar wind always draws all ten of its lines; both atoms in the magnifier are drawn from one fixed place on the
curtain.

No new kit gaps: nothing in `kit/src/**` stopped either port.

## `pilot-family-v0` as claimed on 22 Oct (superseded by the fix pass below)

Both test topics are ported and gated, and the family card is written:

| Gate (S15, C.5) | El Niño | Northern lights |
|---|---|---|
| Outside lines (O) | 0 | 0 |
| Single-use lines (S, at most 200) | 104 | 180 |
| Spec size (at most 25 KB canonical) | 17,852 B | 20,219 B |
| Beat times (within ±0.5 s) | 0 s, both cuts | 0 s, both cuts |
| Kit QA, three palettes | GREEN | GREEN |
| Lesson cut (60-90 s, both aspects) | 89.8 / 66.8 s | 89.8 / 63.4 s |
| Frame build p95 (under 33 ms) | 12.5 ms worst | 15.9 ms worst |
| Port time | 0.4 h | 0.35 h |

The code, specs and results were complete at a990701. The 22-23 Oct reviews found three blocking defects behind this
table and that S's reading needs the integrator's ruling; the fix pass below replaces this claim.

**A note on S.** compile.ts is written densely, and the test topics' single-use lines are denser still (122-124 bytes a
line against 82). C.5 counts lines, so both topics pass. Counted at grammar-v0's density, northern lights would be about
267, over the cap. The integrator may want the held-out port's S read in bytes as well as lines.

## Day 5: the body family card

`pilot/family/body.organ.md` (e6ddabd, 18:48), written from the corpus's 7 body lessons only: heart, lungs
(`script-lungs`), kidneys (`outline-kidneys`), digestion, fever and both vaccine lessons, read with `git show` from
`origin/claude/p3-explain-anything` at c77db04. It sets three levels (body, organ in section, a magnifier), five beat
types, honesty and science rules, and what a pack should cost. spec.ts gains its `valve`, `membrane` and `cell` with
their grammar rules; the compiler refuses them until the first body pack draws them, so that pack's S includes their
drawing. Written in about 15 minutes. It is frozen with `pilot-family-v0`.

## arms.mjs (S13, C.5), against a mock

`pilot/arms.mjs` (d45fff6). Pack fill: draft, fill, at most 1 repair, one batched Haiku fact-check. Compose: the whole
spec from the family card, the grammar and the fact sheet, at most 1 repair, the same fact-check. Both run on Haiku and
Sonnet, 3 repeats each. The static lint is what the product can run: G0, the compiler, and the lesson cut inside
60-90 s at both aspects. Runs are priced at claude.ts's rates and stop at the $5 cap.

There is no live mode and no key path: `runArms()` takes a client; the command line passes only the mock; `--live`
exits 2. The mock answers from the pack and plants one fault on every third repeat. **48 of 48 mock runs pass the lint
within one repair** over El Niño, northern lights, lava and wind (`pilot/results/arms-mock.json`, re-run at 19:19; the
first run at 18:53 had 36 of 36 over the three specs then written); the mock's token counts are its own,
not an estimate of the live ones. Two things the mock found and fixed: a world's honesty tags must hold from the first
beat a fill writes, and a lesson's BeatRefs must keep their item lists.

For the integrator's day 6: compose for El Niño and northern lights has the grammar and the fact sheet but no family
card (only `body.organ` has one); `runArms({ cards })` takes one per family if the integrator wants to add them.

## Fix pass, 23 Oct (the 22-23 Oct fidelity and gates reviews)

Session 4, 06:44 - 07:42 UTC on 23 Oct, from 304127c (also on origin as a backup). The branch did not merge
`origin/claude/p3-explain-anything`: the stream's rules say it never merges P3, and nothing in the pilot reads the
integrated base's files. Every command ran from `marketing/explainers` through `p3-tools/env-pilot.sh`, heavy ones
through `p3-tools/heavy.sh`, one at a time.

### What was wrong, and what changed

1. **Two lesson cuts opened in a state their beats contradict** (fidelity 1). Lava's lesson fired the fountain through
   Inside, Charging up and The gas engine; northern lights' lesson joined the fields with the cloud far from Earth.
   - A cut now takes `start`, its channels' values as it opens, from before its first frame (so no clot "launched before
     the cut" is drawn). Lava's lesson starts with F at 0.
   - Northern lights' `link` drives the cloud to the magnetopause (CX 0.4591) and presses it in (PR 1) during its camera
     move: a no-op in the long and short cuts, where `cross` has done it, and a fix for the X trim, which drops `cross`.
   - El Niño's `wave` slackens the trades (W 0.4) during its move: a no-op where `slacken` ran; the lesson has none.
   - The 9:16 band-top plate rule put "ITS FIELD: SOUTH" on Earth. A plate now tries its places in order (under its
     subject down to the honesty tags, one plate above them, then above it; a label's side is the first choice), at its
     own x, either side of the caption's leader or at the safe edges, and a place is taken when the plate would sit on
     the leader (only where the leader runs), on another plate, or on another subject (a compact part the beat frames or
     lights, or a body drawn in this view of space). The plate hangs under the cloud, as the reference's does.
     Read at each beat's reading end against the old rule, 12 plates moved in the El Niño and northern lights short cuts
     (shield's MAGNETIC FIELD came off Earth too, and the storm plate off the oval) and the 2 link plates in northern
     lights' 9:16 lesson; no 16:9 plate and no lava or wind plate moved. Stills of the changed frames and of the lesson
     cuts at both aspects were looked at, then deleted.
2. **G0 did not check its references, ranges or vocabulary** (fidelity 2). spec.ts now refuses a reveal's `also`, a
   shot's `level` and a hand-off's `along` naming no part; a chapter ref's labels that are not the beat's items; a cut's
   hold id that is a beat's or `hold`; a hold drive on an unknown channel; any drive or start past its channel's range;
   a beat twice in a cut; an xDrop beat outside its cut. Fields read nowhere left the vocabulary (a part's `label` and
   `scale`, a reveal's lid and chip, a phenomenon's `role` and `to`, a shaft's `to`); the four specs drop `scale`.
3. **The compiler silently drew less than a spec said** (fidelity 2 (5), gates 3). `compile.ts drawnIssues` mirrors the
   drawing code, and compileSpec refuses every part, phenomenon, field and device it has no drawing for, all reasons at
   once. arcArrow, conductor, cone and waveArcs have no host at all. The five inert entries are gone (El Niño's stream on
   its loop, particles on its cloud tower, waveArcs on its radar; northern lights' stream on the Sun's wind, particles on
   the sky's field lines).
4. **Digits on screen outside the fact rule** (fidelity 3). The title, world tags (less the display factor), chapter
   titles and headlines may hold no digit; digits are matched in every script (`\p{Nd}`); a display factor must end its
   tag or a part of it ("SLOWED ×999 km" is a claim); sources must be https. The batched fact-check sends every line on
   screen (tags, hand-offs, titles, chapter titles and headlines as lines that cite no fact).
5. **The compose arm could not lint a body spec, and the card disagreed with spec.ts** (gates 2). Path (a): compose
   lints as a **family preview**. The body family's declared additions (`FAMILY_ADDS`: valve, membrane, cell, the
   figure for L0's outline, a side organ, a squeeze wave, phenomena and magnifiers on them) compile as stand-ins a shot
   can frame and a label can point at, and are listed in the run's `undrawn`; anything else undrawn is refused. The
   first body pack draws what it uses (counted in its S); the held-out compose specs are rendered after the port, and
   days 8-9 report those whose `undrawn` the port did not cover. The card's section 3 now lists exactly that, and what
   v0 already draws for a body spec. `runArms({ topics })` takes the held-out topic as a compose-only stub
   `{ id, title, family, facts, sources }`, the way the integrator's wrapper passes it on day 6.

### Gate measures at the fix pass's head

| Measure | lava (design) | wind (design) | El Niño | Northern lights |
|---|---|---|---|---|
| Outside lines (O) | 0 | 0 | 0 | 0 |
| S, raw lines (C.5), spec.ts + compile.ts since 9b04d73 | 0 | 3 | **105** | **192** |
| of which the fix pass's general rules (git blame) | 0 | 3 | 1 | 12 |
| S at 9b04d73's density: by bytes / tokens / statements | | | 161 / 172 / 123 | 292 / 289 / 276 |
| S after one formatter run (TypeScript's printer) | 13 | 17 | 191 | 411 |
| the same, in 9b04d73 lines (its code grows 1.582x formatted) | | | 121 | 260 |
| Spec, canonical (at most 25 KB) | 17,651 B | 13,823 B | 17,757 B | 20,175 B |
| Content id | `xs_0a838190fc08` | `xs_8ee664ed4a12` | `xs_33a2d8f5adb2` | `xs_b4de7150c82a` |
| Beat times, worst (long / short), every mark incl. move end | 0.145 / 0.40 s | 0 / 0 s | 0 / 0 s | 0 / 0 s |
| Kit QA, colour-light, colour-dark, mono-light | GREEN (108) | GREEN (108) | GREEN (108) | GREEN (108) |
| Lesson cut, 16:9 / 9:16 | 84.4 / 63.5 s | 88.8 / 65.2 s | 89.8 / 66.8 s | 89.8 / 63.4 s |
| Frame build p95, worst page (under 33 ms) | 7.5 ms | 8.3 ms | 9.8 ms | 19.5 ms |
| Spec bundle, min + gzip (reference) | 92.2 KB (45.2) | 91.5 KB (49.5) | 92.4 KB (43.3) | 92.6 KB (48.4) |

Sources: `pilot/results/gates-family.log` (tsc, the lint cases, compare and three-palette QA, 07:30-07:37, load 5.6-6.6
on 4 CPUs shared with other builders), `coverage-family.json` (raw), `coverage-format.json` (`--format`),
`density-family.json`, `*-frames.json` (07:39-07:41, load 3.1-4.0) and `lint-cases.json`. The specs' only content
changes against 304127c are the stripped `scale` fields, the five inert phenomena, lava's lesson `start` and the two
lesson drives (checked field by field), so their ids changed. The bundle grew about 4 KB with the drawn check; northern
lights' median frame is still about twice its reference's (not looked into).

spec.ts grew from 218 executable lines at grammar-v0 to 260; every spec runs all of them but 4 (the cut-hold checks,
which only northern lights' short cut reaches). compile.ts has 1,358 executable lines; 17 run by no spec (the body
family's stand-ins among them).

**S needs the integrator's ruling before `pilot-family-v0`** (gates 1). On C.5's raw line count both test topics pass
(105 and 192, under 200; 12 of northern lights' 192 are the fix pass's general lint rules that only it exercises).
On every density-neutral reading, northern lights breaks the cap (260-292 against 200) and El Niño passes (121-172).
If the ruling is density-neutral, northern lights is 1 of the 3 non-design topics breaking (1)'s caps, and one more
break by the held-out port makes S15's Kill. The same rule should be set for the held-out port's 100-line cap, and for
its port time (the builder's ports were timed from the first read, because their first commits came after QA green),
before the reveal.

### The lint's own cases, and the mock arms

- `node pilot/tools/lint-cases.mjs`: **89 of 89 as expected**. The four specs are clean; every hole the reviews found is
  a refusal case; a body-family stub compiles in a family preview, builds its lesson cut and draws 160 frames.
- `node pilot/arms.mjs --arm compose --stub` then `--packs elnino,northern-lights,lava,wind`, one ledger:
  **6 of 6** compose runs on the body stub lint within one repair, each listing 7 family-preview items not drawn;
  **48 of 48** pack-fill and compose runs on the four packs lint within one repair. Mock-priced spend $0.19 + $0.91 =
  $1.10 of the $5 cap, carried across both calls by the ledger. `--live` exits 2. The mock answers no fact-check
  verdicts, so they read "unanswered" (`pilot/results/arms-mock.json`, `arms-stub.json`).

### Non-blocking items

Taken: compare.mjs compares move end (a + M on both sides); qa-spec.mjs and gaps.md G2 name the third re-read check;
`pilot/vendor/` holds the product's export code for gate (4), verbatim from e19ccba; https-only sources; the display
factor rule; `Compiled.warnings` is filled (family preview); the stray zero-length arrow in wind's blade section; El
Niño's lesson trades; arms.mjs's cap ledger, cache-write and Haiku long-prompt prices, fact-check verdict counts, and
the note that days 8-9 QA runs `qa-spec --only lesson`; the El Niño frame-build row re-measured at the head.

Not taken: an honesty tag on northern lights' lesson opening (r-sun) would change the long cut's recap timing against
the reference, and the lint still requires no honesty tag; northern lights' 16:9 oval plates and wind's 9:16 blade-section
arrows over their text are drawing work for 11 Nov's notes; a shown "1" matching any 1 in a cited fact, and numbers
written as words, stay outside the rule.

### Tags (the integrator makes them)

- `pilot-grammar-v0`: ready at 9b04d73, as before. The lava lesson defect was spec-only and needs no move.
- `pilot-family-v0`: the fix pass's last commit is the candidate, once the integrator has ruled how S is read. The body
  card is frozen with it, and the held-out port's S counts from it.
