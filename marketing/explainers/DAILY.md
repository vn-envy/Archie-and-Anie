# The daily explainer: runbook

Every day, one explainer concept, made as **two videos of one isometric world**, delivered to the founder with the post
copy for every channel. The founder uploads them to build hype before launch. This file is the whole job; follow it
in order. Every command below runs from `marketing/explainers/` (step 0 goes there). Everything you need is in this
folder on a fresh clone of the branch; the memory of earlier days lives on their branches and step 0 brings it in.

## The scheduled day (read this first)

A scheduled session runs this runbook every morning, unattended, from a **fresh clone of `claude/kind-dijkstra-h8zoyu`**
(the app's release branch; this folder is in it). In order: sync the earlier days (step 0), pick a topic (1-3), the
palettes (4) and one review round (3b), make both cuts (5), pass the QA gates (6), write the deliverables to the
session's scratchpad (7), commit only the topic and the ledger and push them to the session's own branch (8), and send
the files to the founder (9).

- **Target: the founder has the files by 9:00 am IST** (03:30 UTC) on the post date. The day takes about 2 h 15 min
  (the time budget at the end: 135 min against the 135 min window), so the schedule starts the session by about 6:45 am
  IST (01:15 UTC). Every step has a latest end on the IST clock in the budget table; when the clock passes it, take that
  row's fallback at once. If the make is not green by about 8:45 am IST, stop fixing and send an honest status by 9:00
  (step 10) instead of a late or broken video. The post date is today's date in IST; before 18:30 UTC it is the UTC
  date the tools use (otherwise pass `--date`).
- **`PROGRESS.md` is the day's trail.** `new-topic.mjs` writes `topics/<slug>/PROGRESS.md` (size, timings, done, next,
  open decisions, review rounds, kit work made today). Run `date` at the start of every step and write it under
  `timings`; update `done` / `next` / `open decisions` after every step, so a context summary or a stop never loses the
  day. Never quote a time to the founder: report the measured step times (the Anatomy skill's own change log records
  that its Figure estimate was wrong more often than the build).
- **Voice is off by default.** The daily delivery is the English pair: never pass `--lang` in the daily job. A narrated
  (Hindi) cut is made only after the founder has signed its text off (section 11: `voice/hi/approval.json`
  `approved: true`, set by `voice.mjs approve` when the founder asks for it in their own message), and a `--dry` (mock
  audio) file is never sent.
- **Deliverables go to the session's scratchpad**: the scratchpad directory the session's system prompt names, outside
  the clone (never the repository, never a commit). Step 7 writes both MP4s (and the X trim when one was made), both
  contact sheets, `post-copy.md` and `chapters.txt` there, and step 9 sends every one of them with **SendUserFile**.
- **Its own branch.** The clone is on `claude/kind-dijkstra-h8zoyu`, which staging runs: never commit or push there,
  nor to `develop` or `main` (a push to either deploys the app). Step 0 moves the session to a branch of its own;
  that branch is the only thing it pushes, and tomorrow's `sync.mjs` reads it back.
- **Commit only the topic and the ledger** (`topics/<slug>/` and `ledger.json`): never `out/`, the deliverables, the
  topic folders that sync restored, or anything outside `marketing/explainers/`. Never deploy and never run
  `scripts/deploy.mjs`.

| | Long cut | Short cut |
|---|---|---|
| frame | 16:9, 1920×1080, 30 fps | 9:16, 1080×1920, 30 fps |
| length | **4:40-5:20** (about 5 minutes; QA fails outside it) | **2:00-2:50** (QA fails outside it); 2:00-2:20 if the story allows, so one file fits X too |
| | only the founder sets another length, for one topic: recorded in its `topic.json` `windows` (who, when, why), which QA reads | same |
| pace | the SLOWER cut (profile `long`): reads at 10 characters a second, longer holds and breaths, slow camera moves | profile `short`: 12 characters a second, quicker moves; never faster than the founder's floor |
| for | YouTube (slower and deeper, with chapters and a recap) | YouTube Shorts, Instagram Reels, TikTok, X, LinkedIn |
| shape | the title hook, 5-7 chapters of one to four beats (each a chapter card and a YouTube chapter), a recap of 3-4 lines that reopens each part, the end card | the hook from 0.25 s (first caption by about 4 s), the 4-6 most important ideas (one to three beats each), the end card: a tighter story of the same world, not a sped-up copy |

The founder's rule: **the pace must be understandable.** The kit enforces it (`kit/src/pacing.ts`) and QA checks it on
the timeline and on every rendered frame: every caption is held, **after it has finished typing**, for at least
minHold + perWord × words and never asks for more than maxCps characters a second (long 3.0 s + 0.35 s/word and 10
chars/s, short 2.5 s + 0.3 s/word and 12 chars/s); a beat's whole reading load (caption, labels, chips) stays within
maxCps; labels wait until the caption is typed and come one at a time (1.5 s / 1.2 s apart); never two new texts within
0.6 s; the camera settles before any text appears, and any big change of scale takes at least 2.5 s (long) / 1.6 s
(short); motion eases in and out; a breathing hold follows every reveal. QA also checks that the long cut is
**slower, not just longer** (at least 1.15× the short cut's seconds per character). The English pair has no
voiceover: the captions carry the explanation, over the product's synthesized cues and the kit's soft synthesized
music bed (no drone; it rests under chapter cards and in one beat of most chapters). Narrated Indic cuts (Hindi first)
run one day behind the English pair, only once their reviewer has approved the text: section 11.

## 0 · Set up and bring in the earlier days (5 min)

```
cd marketing/explainers
git branch --show-current           # a fresh clone is on claude/kind-dijkstra-h8zoyu: never commit there
git switch -c explainer/<date>      # the session's own branch (keep the one the session was given, if it has one)
npm ci                              # esbuild, playwright-core, typescript (the kit's own lockfile)
node tools/sync.mjs                 # earlier days' ledger entries, topic folders and voice clips, from every branch
node tools/selftest.mjs --quick     # about 30 s: the day's memory is in, the kit, the examples and the picker are healthy
```

`sync.mjs` is the memory: each day pushes its ledger entry and topic to its own branch, and this reads them all back
(the ledger's union by date and slug, plus any missing `topics/<slug>`). The selftest fails without today's sync
stamp. If the fetch fails (no network), run `node tools/sync.mjs --local-only` and **say in the delivery message that
earlier days may be missing** (topic and palette rules then cover only what this clone knows). If the selftest warns
that the last published day is more than a day old, say so too (a day was missed).

Chromium is at `/opt/pw-browsers/chromium-1194/chrome-linux/chrome` (playwright-core drives it; never run
`playwright install`). ffmpeg is `/usr/local/bin/ffmpeg` (there is no ffprobe). If the selftest fails for any other
reason, stop and report (step 10): a broken kit makes broken videos.

If `topics/<slug>/PROGRESS.md` exists for today's topic you are resuming: read it, then continue from its `next` line.
Write `date` under its `timings` now and at the start of every later step.

Read, in this order: `kit/README.md` (the API by task), `examples/wind-turbine/` (`world.ts`, `long.ts`, `short.ts`,
`script.md`), `examples/satellite-comms/` (two worlds, the globe and the tile, joined by dives). Then the explainer
grammar is in your hands: one world opened in place, one live phenomenon per beat, the fixed drawing vocabulary for
invisible things, live captions with straight leaders, no icons from the archive (licence undocumented, LIC-5) and no
sound but the synth (the Envato sprite's licence is unconfirmed, LIC-1).

## 1 · Research: what is trending, and is it explainable (15 min)

1. Search the **last 7 days** with WebSearch, at least one query each: X ("trending on X this week"), TikTok
   (TikTok Creative Center / "trending on TikTok"), YouTube ("YouTube trending this week", popular explainers),
   Reddit ("r/all top this week", r/science, r/space, r/engineering, r/explainlikeimfive), Google Trends ("Google
   Trends daily trending searches"), and the news (science, technology, space, weather, infrastructure). Note what is
   being talked about, where, and the dates. **The coverage you cite must be from the last 7 days before the post
   date**: an event that started earlier is still trending only if it is still being covered, so find and cite the
   newest coverage (and drop anything you cannot link or re-find).
2. Turn a trend into a **how-it-works mechanism** that lives in one isometric world: science, technology,
   infrastructure, everyday systems, space, nature. Good: the thing in the news (a launch, a storm, a heatwave, a new
   bridge, an eclipse, a gadget category) explained as a machine or a process with parts that act on each other: how
   a hurricane spins up, how a reusable booster lands, how an induction hob heats a pan, how a heat pump moves heat,
   how a canal lock lifts a ship, how noise-cancelling works. It must open up (cutaway, section, bubble, dive) and run.
3. **Reject** (and pick another): tragedies, disasters with victims, crime; politics, elections, policy fights; war,
   weapons, the military; health or medical advice, diets, drugs; finance tips, crypto, stock picks; real people
   (no faces, no names as subjects); brands, logos, products shown or named; anything defamatory; anything where the
   facts are disputed or still unfolding. A trend touching these can still lead to a neutral mechanism (a storm in
   the news -> how hurricanes form, with no damage shown and no place singled out).
4. **The topic never repeats.** `node tools/ledger.mjs list` and `node tools/ledger.mjs seen "<topic words>"` list
   every published day (synced in step 0) and example that shares a word with yours (exit 1). If one explains the same
   mechanism, pick another topic. The examples (wind turbine, satellite signals) count as done.
5. Keep your notes on the trend (what, where, when seen): they go into `topic.json` `trend` in step 3, and into the
   why-now at the top of `script.md`.

## 2 · Fact-finding and the script (30 min)

1. At least **three primary or authoritative sources** (the long cut's depth): standards bodies, agencies (NASA,
   ESA, NOAA, USGS, DOE, EIA, NIST), universities' lecture notes, peer-reviewed papers, reference designs,
   manufacturers' technical documentation (cited as a source, never shown as a brand). Wikipedia is a fine pointer
   and secondary source; never rest a number on it alone. Read them with WebFetch; keep quotes. Each source is
   recorded twice: in `script.md` (with what it supports) and in `topic.json` `sources` (step 3).
2. Write `script.md` (start from the scaffold, step 3): the long cut **chapter by chapter, beat by beat**: each row a
   caption (what happens and why, at most 22 words; plain words for a curious 14-year-old), what is on screen (the
   lit part, the live phenomenon, labels, the hand-off quantity), and the source of **every claim and number**.
   Round honestly ("about 100 times", "nearly 290 km/h"); a derived number shows its arithmetic. Write the
   misconceptions it corrects and what you left out on purpose.
3. Then the **short cut as a selection** of those beats: the hook (the headline, on screen from 0.25 s) and the 4-6
   most important ideas, each one to three beats, with a tighter `short` caption per beat. No new claims in the short.
4. Budget the words: the long cut is slow, so 5 minutes holds about **10-12 story beats** (a beat of 15-25 words
   with two or three labels takes 17-25 s), 5-7 chapter cards of about 5 s, and a recap of 3-4 lines (about 14 s each,
   each reopening its part). A short of 2:00-2:50 is about 8-10 beats. If a cut runs long, drop a beat or tighten its
   words; the kit never speeds a cut up.

## 3 · Build the world and both cuts (35 min)

```
node tools/new-topic.mjs <slug> "How a heat pump moves *heat*"   # topics/<slug>/: a skeleton that builds and renders
node tools/timeline.mjs <slug>          # every cut's times from its words: length, chapters, beats (no rendering)
node tools/stills.mjs <slug> --cut long --palette colour-light --beats      # PNG stills of every beat (3 moments each)
node tools/stills.mjs <slug> --cut short --palette mono-dark --beats
node tools/parts.mjs <slug>             # the parts manifest by group at every caption (paste the table into script.md)
node tools/qa.mjs --static <slug>       # pacing + layout QA of both cuts, and long-slower-than-short (seconds, no video)
```

- **Fill `topic.json` now**: `trend` (what, where, seen), `sources` (at least 3, each `{title: "Publisher, title of
  the work", url: "https://..."}`; titles never contain a web address), and the `post` block (YouTube title under 70
  characters, the hook, 1-3 lines, 3-5 hashtags, tags). `make.mjs`, `post.mjs` and `ledger.mjs add` refuse the
  scaffold's placeholders, fewer than 3 sources, a missing trend, and anything in the copy that looks like a URL or a
  handle (`tools/rules.mjs`). A founder-directed exception (a brand or still-fresh news the founder chose) is recorded
  in `trend` and at the top of `script.md`, and its `post` block carries a `disclaimer` (not affiliated), printed by
  `post.mjs` in the description, the pinned comment and every vertical caption. A length the founder set for this one
  topic goes in `windows` (`kit/README.md`); never widen the house windows themselves.
- **The hook is as true as the captions.** It goes first on every channel and is the most-shared line: no categorical
  claim the sources qualify ("the northern lights start as a storm on the Sun" fails when NOAA says the aurora is seen
  at polar latitudes on most nights; "the brightest northern lights start with a storm" holds). Fact-check the post
  block against `script.md` like a caption.
- **If the captions name colours** (an aurora's green and red, a flame test, a rainbow), set `"palette": {"needsColour":
  true, "why": "..."}` in `topic.json`: step 4 then picks colour palettes only and `make.mjs` refuses mono and accent
  palettes for it (a grey picture under a caption that says "green" misleads).
- Give the Short its own title (`post.shortsTitle`, at most 100 characters; default: the topic). Never set `number` on
  the world: the published series is not numbered (the examples' 01 and 02 are never published; `rules.mjs` refuses it).
- **The object is the explanation** (the Anatomy skill's rule, taken into this kit on 19 Oct 2026): invent a real,
  well-made machine whose working *is* the idea, never boxes, arrows or labelled slabs standing for it. A software or
  abstract topic still gets a physical machine (a queue is a marble run; a cache is a bookcase; an agent harness is a
  test stand holding a sealed engine). A world fails two ways: **too abstract** (floating plates and labelled boxes)
  and **too flat** (one slab with a few lines on it). The cure for both is many small, purposeful parts: before any
  geometry, write the parts list in `script.md` under `## Parts list` (the scaffold's table by group), **at least 40
  parts**, grouped as base, structure, mechanism, controls and the one lit subject, each sitting on another, and name
  every one in the world's `parts` manifest (`World.parts`: id, group, centre; `node tools/parts.mjs <slug>` prints the
  counts by group at every caption and fails an empty group). `qa.mjs --static` counts the solids on screen under
  every caption and fails a beat with fewer than 20 (`parts`, `PARTS_MIN` in `tools/qa.mjs`: QA v4 counts solids, a
  box one, where v3 counted faces, a box three, and its floor of 40 faces was about 15 solids; a tile, three blades
  and a tower is 9; the harness's sparsest caption frame 26). Size the build first and write the tier in `script.md` under
  `## Size`: a **Figure** (one mechanism, 40-80 parts) is the daily target; a **Hero** (80-150 parts, a second
  mechanism or a second level) only with time to spare; never an Epic in a day.
- **The anti-patterns**, each with the fault that taught it (the Anatomy skill's reviewers rejected every one): a
  **wireframe** never (isogen draws only the three visible faces; `K.ghost` is a shell that has been removed and is
  remembered, a lid lifted off, never the hidden edges of a part that is there and never an occluder to see through);
  **one big plain slab** with a few lines on it becomes a base, a carriage and parts with a groove, corner screws, a
  ruler strip and a label plate; **density comes from structure** (feet, rails, end stops, bushings, knobs, clamp
  blocks), never from texture; **abstract stacks** standing for layers become drawers, trays in a rack, plates on
  guide pillars or cards in a holder; **never copy a reference** (take its finish, invent the object); **never fix one
  close-up by eye** (a painter's key nudged until one still looks right broke another frame and another palette: the
  Raptor's hand-set keys looked right at 1x and had 323 depth-order faults), fix the geometry and re-read the stills
  of both aspects in two palettes. Our deliberate differences stand beside them: captions and labels with straight
  leaders stay (QA holds every leader to its subject and its plate), and colour by role stays (a mono palette keeps
  every distinction by form). Lines, screws, ticks and face texts are the uncounted half of density: `parts` counts
  solids only, so they are checked only by the 4x crops.
- **Truth first**: the real numbers and the behaviour live in one pure model at the top of `world.ts` (or
  `topics/<slug>/model.ts`), and the motion, every label and every readout read from it, so none of them can disagree
  with the caption or with `script.md`. Every number a caption, item or hand-off shows is a template over the model
  with its rounded form precomputed beside it; every derived figure the words quote is computed in `setup()` and
  asserted there with `K.truth('output rpm', model.rpm, 1140, 1)`: a wrong number throws, `window.load` fails, and the
  selftest, the stills and the make all stop (the harness typed '+11.5 POINTS' while its model held 64.2 and 75.7). A
  label, chip or counter naming a lagged or settled quantity (`K.lagged`, `K.damped`, a needle, a bar) reads the lagged
  value and is scheduled for when it has arrived within 1 %, never the input it follows; a phase word and its number
  come from one instant of one model.
- **Round parts and pipes** go through the vendored Anatomy builders behind the `K.anatSolid` / `K.anatTubes` family
  (`kit/README.md`, the round-parts section): frames and routes in metres, profiles, radii and gaps in centimetres;
  never pass `spacing` or
  `maxLength` (the defaults of 2.2 and 30 cm are right; 0.05 / 1 made 606 chunks and a minute a frame). Anything a 4x
  crop will show is `K.anatCyl` / `anatDisc` / `anatSolidOf` / `anatSphere` / `anatSlab` or a `parts.ts` composition;
  `cylAxis`, `lathe`, `frustum` and `convex` stay for tiny or distant parts and rotating parts rebuilt from their angle
  each frame. A texture ends on a real edge or fades: ribs `L.ribsOf(..., { fade: [.1, .55], seams: true })` through
  `K.anatFaded`, bolt circles `L.dotsOf(..., { fade: [.04, .42] })` (or `{ all: true }` on a face that looks up), seams
  always as `inner`, a single line that must stop ramps out with `K.anatFadeLine`; never cut a row mid-surface with
  `least`, skip a row entirely when `step · c.k < 3 px`. Every curved body larger than a fitting gets an analytic
  `r(s)` with `smooth: { radius, slope }` (the kit refuses four or more hand-typed smooth knots that wobble); a long body
  is `K.anatBandsOf` + `K.anatBands`, cut wherever a ring or pipe wraps it; a ball is `K.anatSphere`. Only rule lines
  standing for printed text, a needle's tail and a pointer's tip may stop on a bare face (`free`). Ticks hang from a
  strip's edge or a dial face; knurls on knobs and thumb screws; screws (`K.anatScrews`, uncounted) at the corners of
  plates, two rivets on a drawer front, a label plate with three rule lines; a dial on the machine's own panel
  (`K.dial`) for a quantity that changes when the world has a panel, a 2-D bar only in free sky. Screws, lines and face
  texts go in `script.md`'s parts list but not the QA count.
- **Tones** (the table in `kit/README.md`, "Tones, lines, sizes and light"): draw cutaways and openings with their
  inside in `cavity`; put `K.halo` under the base and under anything lifted, never in empty air; give the base
  `level: 'lo'`, structure `'mid'`, the subject `'hi'`, and step the rest down while something is lit; pass
  `edges: 'crease'` on structure and base; every number a part's own face displays is `K.faceText`, at most one per
  world, never a readable claim. The fault that taught the tone rule: every dark render was lit from below until the
  top became the lightest body tone in both modes (19 Oct 2026).
- Build the hero from kit primitives (and isogen shapes), at real proportions, in metres. Reuse the examples'
  patterns: the stage tile with section faces, cutaways, the magnifier bubble, dives between levels, the stream
  tube, current, beams, field loops, the true-shape section, a meter for a quantity that changes. New shapes: compose
  primitives; rotating parts are rebuilt from their angle every frame. Import only the kit and your own files.
- **Painter's order.** The base first, then everything resting on it. Every part is anchored at its centre
  (`K.centreOf`), never its footprint; a part longer than what sits on or passes it is cut with `K.boxRun` into pieces
  no longer than those parts, cut at the uprights so the seams sit under them; a wrapping part is a back half and a
  front half; a rider sorts right after its carrier (`K.depthKey(carrier) + .05`, a mounted part takes its mount's
  key); a current, seam or band drawn on a part sorts with that part, never last; a vertical through a horizontal is
  two segments, below and above; where a clip cuts a part, stroke the cut (a clip cut is an edge). A hand bias to hide
  a wrong overlap stays forbidden: QA's `depth-order` check reports it, and the fix is a split. The faults that taught
  it, in the harness's own 4x crops: the THINK station cut by the trench and the rail behind it, work pieces sunk into
  the far rail, the dashed current drawn in screen space across the ACT station.
- **Each part sits on another.** A part on the stage starts at `w0 = 0` or on a drawn plate; QA's `support` listing
  names every part that touches nothing down to the ground (a part meant to be in flight says so in the world). Every
  harness part but the pads floated 0.1 m above the stage (`world.ts:94-140`).
- **Lines resolve.** Every texture line (a seam, a tick, a rib, a groove, a rule line) ends on a stroke, a dot, an
  outline, or under a part painted later that hides it (a caption plate at .94 or a chip at .95 hides an end;
  `<text>` never does). Only a pointer's tip, a needle's tail and a label plate's rule lines are `free`, each with a
  one-line reason in the world; a line that must stop fades (`K.anatFadeLine`); ribs fade or end on `seams: true`,
  bolt rows fade or `all: true`, never cut with `least`; seams go in `inner`; a pipe's texture follows its
  cross-section (`rings`), never a dash along the centreline; a cylinder is the only body that may show flat facet
  tones; a spoke or tick starts on a hub dot or a rim; where a clip or cutaway cuts a part, stroke the cut. Phenomena
  (comets, current, rays, loops, arcs, force arrows) are drawn with `K.path` and never checked, so they are never used
  to stand for structure. QA v4's `line-ends` (the skill's own check, vendored) fails every tagged end that touches
  nothing; `tools/stills.mjs --lines` rings them. The fault: wind-turbine's hub spokes stop 4 px short of the rim.
- **The camera never turns.** isogen's projection, `VIEW`, `depth`, `tone()` and the vendored camera at elevation
  35.26° all assume it. Turn the machine instead: put the mechanism on the +u or +v wall, open things by cutting the
  near walls to a sill (satellite-comms `ground.ts`) or taking the lid off (wind-turbine `turbine.ts`). Aim the
  subject's `K.screenBox` at 45-60 % of the width in 16:9, away from the caption, and 55-65 % in 9:16; under 40 % is an
  establishing shot with no label. Build a beat's shot with `K.shotFit` on the group's points, never a hand-placed
  `cam(...)` (every harness camera was a hand number).
- **Exploded views** take assemblies apart, never solids, each along its real disassembly direction: build every piece
  assembled and move it by its vector x a share (`K.staggered`), 0.1-0.2 s apart (3-6 frames; the skill's 35 ms is one
  frame), the outermost first and the close reversed (in a collinear stack the far end first: s1 first in the gearbox
  stack passes s1 through s2); a part whose move points into another's face leaves after it; threaded parts share one
  share; fit `(n - 1) · gap + dur <= reveal` and the close inside `capLeave + breathAfter`; a line joining two
  assemblies belongs to the one it stays bolted to and gets terminal dots when apart.
- **Nothing pops.** Every live strength, lit state and one-shot starts with zero slope (`b.live`, `b.litK`, `K.smooth`,
  `K.EASE`, `K.out3`, `K.burst`, `K.pulseAt`): no drawing appears or vanishes between two frames except a scheduled
  text. A lit part cross-fades over 0.3 s (`b.litK(t)` as `K.em`'s state, never a `capUp` ternary); a phenomenon rests
  at 35 % instead of leaving; a fade-out only gets darker; a lamp that really flickers is the one allowed pop, written
  from its age; a drawn quantity is never driven by a raw `seg`; a tabulated shape steps at most 0.25 px a frame; an
  action never starts while the beat's reveal still moves; a sliding rod is one rod clipped at the gland. The fault:
  the harness current appeared at full opacity on the textAt frame and vanished on the readEnd frame.
- **Honest speed.** A phenomenon runs at its real speed, or it carries `SLOWED ×N` / `TIME-LAPSE ×N` as a tag for as
  long as the thing is on screen (`K.tagItem`, `until: 'beat'`; the examples: ROTOR SLOWED ×20, TIME-LAPSE · 23 h 56
  min). A dropped, rolling or thrown part moves on real kinematics from its age in metres (g 9.81: a 1 m drop takes
  0.45 s, 13 frames; the arcade coin's pose-from-age is the pattern), each stage its own closed form, and a scaled one
  carries its tag. This rule lived only in `kit/src/phen.ts`'s header until 19 Oct 2026.
- **Faces, glows, lit, cavities.** Text on a part is part of the object (`K.faceText`: in the face plane, fitted to
  its window, only while the face faces the camera, at most one per world, never registered and never a readable
  claim; every number the viewer must read is a `K.qtyItem` chip with a leader). A lamp or hot element in a light
  palette is a saturated body with a pale core (`K.glow`) and a tint on the face it lights, faded as one group, never
  a pale colour at low opacity and never a halo in empty air. `lit` goes to one assembly per beat and never to none
  while a caption is up. Cutaways and openings draw their inside in `cavity`, keeping all three tones (a mark inside
  passes `on: K.col(role, 'face', 'cavity')`).
- One beat = one idea, one lit subject, one live phenomenon. Key every motion to the beat's Clock (`b.settleEnd`,
  `b.at(id)`, `b.readEnd`): the cause starts after the camera settles, the label appears as the thing happens. A beat's
  ACTION (the subject itself moving: a car hopping, a field snapping back) is declared with `K.action` while it runs and
  starts at least 1.2 s after the label that names it: read first, then watch (QA `item-during-action`).
- Frame each beat twice (`K.A(h, v)`): 16:9 with the caption beside the subject (the 34 px caption plate is about
  710 px wide: leave it room); 9:16 with the caption as a band above or below the picture, the subject in the middle
  of the phone, nothing important in the platform UI zones (top 12 %, bottom 22 %, right 12 %): on a phone keep the
  subject's centre left of x 900 (the buttons' column starts near x 950) and let secondary things run off an edge.
  Every leader starts ON its subject and reaches its own plate: QA fails a caption anchor or a labelled part inside the
  9:16 platform UI (`subject-in-ui`), a leader that ends away from its text (`leader-reaches-text`), a stub under
  30 px and a leader whose anchor is hidden under its own plate (`leader-length`: the plate is sitting on its
  subject; in 9:16 a `capV` anchor above the caption band is under the plate). A caption anchor never moves with a moving thing (the
  plate would slide): anchor it on something still (the Sun's limb, a scale break, a rim where the moving part arrives).
- A thing drawn out of scale beside something to scale (a storm cloud next to Earth's field and its dimension) keeps
  its NOT TO SCALE tag for as long as both are on screen.
- No hex colours in a topic: roles and tokens only, so it renders in all eight palettes. A phenomenon drawn over a
  body (a planet, a cable's fill) passes `on:` its colour, so the kit keeps it 3:1 there (QA checks every mark).
  Your own drawings of invisible things (force arrows, comets, dots, a gauge) call `K.mark(kind, colour, op, on)`
  with the darkest tone they cross, or QA cannot check them.
- Iterate with `stills.mjs` until the static QA is green and the stills read well in both aspects. Look at them, and
  at the 4x close-ups: `node tools/crops.mjs <slug> --cut long --palette <p> --both` renders a 480x270 window around
  every caption anchor and every label anchor (and up to two junctions the world registered with `K.regCrop`) at four
  times the pixel density, in the palette and its partner (the Anatomy rule: at normal size it reads as one machine;
  zoomed in, every region still has something true to find); for a Hero add `--grid` (every window of the world region
  that holds a part); `--part a,b` centres on named parts. Fix a bare face, a line that ends on nothing, a part shaded
  wrong, a leader dot off its subject. Keep each round's crops (`--out out/crops/<slug>/r<N>`; the names are stable
  from round to round) and open r2 beside r1 for every beat you touched. Then step 4, then the review round (3b).
- Keep `world.ts` building between edits (`node node_modules/typescript/bin/tsc -p .` is what the selftest runs, then
  `node tools/qa.mjs --static <slug>`), so a stop never leaves the topic broken. Update `PROGRESS.md`.

## 3b · The review round (10 min): two reviewers, one lens each, before the make

Run `node tools/pick-palettes.mjs <slug>` first (step 4, so the reviewers see the palettes that ship). Then launch two
subagents in parallel with the Agent tool, each given its brief below verbatim. Each reviewer renders its own evidence
from the clone (the builder's stills are the three moments it chose; the faults the recorded reviews found lived
between them) into `out/review/<slug>/r<N>/` and cites the PNG every finding was seen in; a list with no file names
goes back to the reviewer. Findings are **BLOCKING** (fix before the make), **NON-BLOCKING** (fix if the clock allows)
or **KEPT WITH REASON** (the builder's one-line answer), each naming the beat id, the cut, the time (m:ss) and the
file. The builder fixes every BLOCKING item, re-runs `node tools/qa.mjs --static <slug>` and `stills --beats`, writes
both lists into `PROGRESS.md` under `## review rounds`, and only then starts the make (step 5). The daily job runs ONE
round; a founder-directed topic goes round again until a round finds nothing. Both reviewers are told: captions and
labels with straight leaders are the house system (`kit/README.md`); never question leaders, question where they
start and end.

**FACTS brief.** "Check every caption, chip, tag, number, the hook, the YouTube title and the Shorts title of
`topics/<slug>/` against `script.md` and against the sources re-fetched with WebFetch from `topic.json` `sources`.
A categorical claim the sources qualify, a number not in the model (`world.ts` MODEL / `setup()`), a rounded figure
that rounds the wrong way, a unit or a date that differs, a phase word and a number from different instants, a claim
the short cut makes that the long does not: each is a finding with the beat id, the cut and the exact words.
Captions and labels with straight leaders are the house system; do not question leaders, question where they start
and end. Return BLOCKING / NON-BLOCKING / KEPT WITH REASON."

**FRAMES brief.** "Render your own evidence from the clone: `node tools/qa.mjs --static <slug>`; `node tools/stills.mjs
<slug> --cut long --palette <a> --beats --out out/review/<slug>/r<N>/long` and the same for `--cut short --palette <b>`;
`node tools/stills.mjs <slug> --cut long --palette <a> --every 2 --from <chapter start> --to <chapter end> --out
out/review/<slug>/r<N>/pace` for one chapter per cut (times from `node tools/timeline.mjs <slug>`);
`node tools/crops.mjs <slug> --cut long --palette <a> --both --out out/review/<slug>/r<N>/crops-long` (add `--grid`
for a Hero) and the same for the short; `node tools/stills.mjs <slug> --cut long --palette <a> --beats --lines --out
out/review/<slug>/r<N>/lines` rings every line end that touches nothing. Look through five lenses, in this order,
each on the pictures named: (1) THE OBJECT, on the wide beat stills of both cuts: can you name the machine at a
glance; does `script.md`'s one sentence (what moves, and what that motion means) describe what you see; no floating
plates, labelled slabs or one big slab with a few lines. (2) PARTS AT 4x, on the crops sheets, both palettes (and the
grid for a Hero), reading for these faults in this order: a line that runs through or into something; a crossing
whose nearer part is drawn behind; a bend, end or clamp sitting on another line's outline; a flange standing off its
port or sunk into it; tone blocks stepping across a curved surface, scallops or a pale wedge; a band ending on a
straight cut; a row of ribs, dots or rule lines stopping in the middle of a surface; a hairline across a pipe at a
chunk joint; a seam notching the outline; a seam, stiffener or rib that stops short of the edge it should reach; a
short mark on a top that touches nothing; a part floating above what it stands on; a part shaded against its facing;
a bare face or empty corner; a leader dot off its subject; a face text that crosses its window. Compare each crop
with the previous round's of the same name. (3) WORDS AND LEADERS, on the beat stills of both aspects: the caption
beside, not on, the subject; every label legible on a phone (9:16) and a TV (16:9); every leader starts ON its
subject and reaches its own plate; nothing important in the 9:16 platform zones. (4) PACING, on the `--every 2`
stills: each caption up for several stills, the camera still when words arrive, something always moving, nothing
popping in at full strength. (5) THE PALETTE, on the mono or dark cut: every distinction kept by form (a ring, a
beam, a lit part, a cavity). Captions and labels with straight leaders are the house system; do not question
leaders, question where they start and end. Every finding cites its PNG. Return BLOCKING / NON-BLOCKING / KEPT WITH
REASON."

Every `free`, `allow` or `cls: 'skip'` mark in a world carries a one-line reason and was looked at at 4x: an excused
end that nobody looked at silences the check the way a stand-in shape silences an audit.

**If you change the kit today** (anything outside `topics/<slug>/` and `ledger.json`): before the first kit edit run
`node tools/identity.mjs dump --out out/identity-before.json --slugs wind-turbine,satellite-comms --every 10`, after
the last edit the same to `out/identity-after.json`, then `node tools/identity.mjs compare out/identity-before.json
out/identity-after.json`: IDENTICAL, or DIFFERENT only where you meant it, each differing cut and frame listed with
its reason (a kit drawing change adds an option whose default is the old behaviour, so the examples rebuild
identical); anything else is a bug to fix before the make. A QA rule change is not a drawing change: it bumps
`QA_VERSION`, lists the check in `QA_SINCE` and says what it adds in `QA_HISTORY` (`tools/qa.mjs`), with a planted
fault and a clean twin in `tools/check-qa.mjs` (or a `tools/<name>.test.mjs` node:test file: `node --test
tools/*.test.mjs`). Write one line in `kit/CHANGELOG.md` with the frame that taught it,
name the files under `PROGRESS.md` `## kit work made today`, and say them in the delivery message: the daily job
never commits them (step 8).

## 4 · Pick today's palettes (1 min, before the review round)

```
node tools/pick-palettes.mjs <slug> [--date YYYY-MM-DD]   # prints --palette-16x9 <a> --palette-9x16 <b>
```

The picker reads the synced `ledger.json`: the two cuts differ, no palette appears two days running, and mono
(mono-light / mono-dark) appears on at least two days of every seven. A topic with `palette.needsColour` gets colour
palettes only (colour-light, colour-dark): if yesterday used one of them, both cuts take the other (each channel still
changes from the day before) and the mono day moves to the next days; if yesterday used both, it stops and says so.
Use what it prints.

**One day, one post.** If `ledger.json` (after the sync) already has today, or another session has already made
today's video, date yours tomorrow: `pick-palettes.mjs <slug> --date <tomorrow>` and `make.mjs ... --date <tomorrow>`,
so the ledger never holds two days for one date and the palette rules hold for the day it is posted. Say so in the
delivery message (the founder decides the order).

## 5 · Make both cuts (about 20 min of machine time)

```
node tools/make.mjs <slug> --palette-16x9 <a> --palette-9x16 <b> --keep   # the English pair: voice off, never --lang here
```

One command: build, the topic paperwork check and the static QA (both stop it on failure), frames (four Chromium
pages in parallel, piped straight into x264: no frames on disk), the X trim if the short is over 2:20 and has
`xDrop`, the mix (synthesized cues + music bed, -14 LUFS), the platform MP4s (H.264 High, yuv420p, closed GOP, AAC 48
kHz, +faststart), the contact sheets, `chapters.txt`, `post.md`, and the full QA. Everything lands in
`out/<date>-<slug>/` (gitignored). It ends with `READY` or `NOT READY`. Run it in the background and draft the
delivery message meanwhile. After fixing only the copy or the sound, `--reuse --keep` skips re-rendering any cut
whose page (kit + topic) and timeline did not change.

## 6 · QA gates (10 min): never deliver a video that fails them

Six gates, verified like a critic: the review round (3b) read the static build; this step reads only what 3b could
not see (the encoded MP4, the transitions, `qa.txt`) and stays at 10 min.

1. **QA GREEN and the copy clean**: `make.mjs` ends with `QA GREEN` and `READY`; `qa.txt` lists every check: safe
   areas, overlaps, captions off moving parts, text contrast (WCAG AA 4.5:1) and phenomenon contrast (3:1), text
   size, black or empty frames, dimensions and format, lengths, chapters, reading time from fully typed, each beat's
   reading load, label spacing, the 0.6 s gap, the camera at rest at every text, big moves slow, the long cut slower
   than the short, frozen stretches over 6 s, loudness -14 LUFS, the bed (no drone below 120 Hz, a level that moves),
   no URL on screen, no leader line through another text, every leader reaching its own text and at least 30 px long,
   no labelled part or caption anchor under the 9:16 platform UI, no caption leader's end dot within 16 px of a chip
   or tag, no text over a force arrow's head (`K.keepClear`), no label, plate, chip or tag arriving during the beat's
   action or the second before it (`K.action`), no bubble's zoom cone through a text, the parts floor, and QA v4's
   zero lines: `line-ends`, `depth-order`, `screen-folds`, `crowding`, `self-overlap` at 0 and `support` with 0 loose
   parts (a part in flight says so). Fix and re-make until it is green (`node tools/qa.mjs out/<date>-<slug>` re-runs
   it). Today's make is always held to the current QA version (`run.json` `qaVersion`); `HELD` lines appear only when
   a published topic is re-checked under a newer QA (`qa.mjs --static <slug>`, `selftest --all`): it shipped under its
   day's version and is never re-rendered. The table below gives the fix for every check id (the selftest checks that
   every id in `tools/qa.mjs` has a row).
2. **The sheets and six frames per aspect**: both contact sheets (`<slug>-youtube-16x9-sheet.jpg`,
   `<slug>-vertical-9x16-sheet.jpg`) and at least **six full-size frames per aspect** (`out/<date>-<slug>/<cut>/stills/`),
   including mid-chapter frames, through the five lenses of 3b on the rendered files: the object, the parts, the
   words and leaders, the pacing, the palette.
3. **The crops record**: `make.mjs` wrote the 4x crops of every cut (`<run>/<cut>/crops/`: every beat's anchors in the
   cut's palette and its partner, the grid at the hold and the three densest beats, the sheet
   `<cut>-<palette>-crops.jpg`, `crops.json`). Read both palettes' sheets with the ordered fault list of 3b's lens 2 (a
   line that ends on nothing, a part shaded wrong, a bare face, a leader dot off its subject, the round-part and pipe
   faults of the "Lines resolve" rule in step 3), and compare each crop with the previous round's of the same name
   (`out/crops/<slug>/r<N>`).
4. **The transition sheets**: `node tools/stills.mjs <slug> --cut long --palette <a> --transitions --sheet` (every
   camera move, hand-off, the title morph and each chapter card's in and out at 0.1 s, tiled) and the same for the
   short: a plate arriving mid-move, a leader pointing where its subject was, a round part that pops a facet, a part
   that pops in at full strength, a lit part that switches colour between two frames. Then the pacing across one
   chapter of each cut, with the times from `chapters.txt`: `node tools/stills.mjs <slug> --cut long --palette <a>
   --every 2 --from 1:59 --to 2:52` (seconds or m:ss): each caption is up for several stills, the camera is still
   whenever words arrive, something always moves.
5. **Fix or drop**: fix, re-render (`--reuse --keep` when only the copy or the sound changed), re-check. If a problem
   cannot be fixed by the latest end (8:50), drop the beat (both cuts must still land in their windows) rather than
   ship it.
6. **Record**: `PROGRESS.md` gets the gate's `date`, what was read (frames per aspect, both crops sheets, the
   transition sheets) and what was fixed or dropped; the delivery tick list (step 9) carries it.

**You see / Fix**, one row per check id of the English pair (narrated cuts: section 11):

| You see | Fix |
|---|---|
| `duration` outside the window | drop a beat or tighten its words, never speed up; only the founder sets another window (`topic.json` `windows`) |
| `window` kit and QA disagree | the page was built against another `windowsFor`: rebuild (`make.mjs` does), never edit the house windows |
| `pace-profile` wrong or faster than the floor | the cut's `name` picks its profile (`long` / `short`); never touch `kit/src/pacing.ts` for a topic |
| `chapters` fewer than 3 or one under 10 s | merge or add a chapter in `long.ts`; the first starts at 0:00 |
| `reading-time` a text up shorter than typing + reading | a later `until`, fewer words, or `extra` on the beat; the kit holds captions, so this is a label leaving early |
| `caption-hold` a caption held short after typing | the kit computes it: a hand `until` or `push` cut it; remove the override |
| `beat-reading-load` a beat over maxCps | fewer labels on that beat (keep two or three), or shorter words |
| `item-spacing` a label during typing or too close to another | a later `at`; items are only an earliest offset, the kit spaces them |
| `text-gap` two texts within 0.6 s | move one `at`; a reveal-phase item and the caption are the usual pair |
| `big-moves` a dive or a big scale change too quick | a longer glide, or split the move into two beats |
| `no-url` a web address or handle on screen | name the publisher and the title; sources live in `topic.json` only |
| `beat-order` a beat starts before the previous hold ended | `holdCam` or `extra` on the earlier beat; never shorten a hold |
| `glyphs` a character outside the font subsets | arrows and ≈ only in mono text; spell the rest out |
| `kit-warning` the kit warns a cut is outside its target | the beats do not fit the window: drop or tighten (the kit never speeds up) |
| `camera-settled` text appears while the camera moves | schedule the text after `b.settleEnd`; a world-drawn text waits for `b.settled(t)` |
| `safe-area` a text outside the text-safe area | move its anchor or side; in 9:16 keep the subject's centre left of x 900 |
| `overlap` two texts overlap | stack plates in the screen order of their parts, or a list of plates with the parts lit |
| `caption-on-moving` the caption over a moving region | anchor the caption on something still (a rim, a scale break), or move `cap.side` |
| `contrast` a text under 4.5:1 | the kit's `textOn` falls back to ink; a world-drawn text passes its plate colour |
| `mark-contrast` a phenomenon under 3:1 on what it crosses | pass `on:` the darkest tone it crosses (`K.markOn` picks a role colour); draw it on the page, not on a body |
| `min-size` a text under 22 / 26 px | the kit sizes its texts; a world-drawn text uses `K.label` / `K.qtyItem`, never a smaller `monoText` |
| `leader-crosses-text` a leader (or a bubble's zoom cone) through another text | stack plates in screen order; `cone: 'apart'` + `K.bubbleCone` in `over` before the plates; move the chip off the tangent |
| `port-clear` a caption leader's end dot within 16 px of a chip or tag | move the chip or tag 16 px off the dot, or the caption's `gap` |
| `leader-reaches-text` a leader ends away from its plate | `K.label` aims at the clamped plate: a hand `K.hair` must end on the plate's port |
| `leader-length` a stub under 30 px or an anchor under its own plate | move the plate off its subject (`side`, `gap`); in 9:16 a `capV` anchor below the caption band |
| `subject-in-ui` a 9:16 anchor under the platform UI | keep the subject's centre left of x 900 and inside y 231-1497; secondary things may run off an edge |
| `label-on-mark` a text over a force arrow's head | move the text; keep `K.keepClear` on every arrow head |
| `item-during-action` a label, plate, chip or tag arriving during the action or the second before | start the action at least 1.2 s after the last chip (`K.action` from then), or make the item `phase: 'reveal'` |
| `parts` fewer solids than the floor under a caption | add structure, never texture: pads, rails, end stops, bushings, a label plate, screws do not count (`node tools/parts.mjs` shows the groups) |
| `lit` (information only) how many solids are lit | one assembly lit per beat, never none while a caption is up |
| `line-ends` a tagged line end on nothing | end it on a stroke, a dot or an outline; fade it (`K.anatFadeLine`); or mark it `free` with a reason (`stills --lines` rings them) |
| `depth-order` a nearer part painted before a farther one it overlaps | split the longer part at its supports (`K.boxRun`), ride the carrier's key (`K.depthKey`): never a hand bias |
| `support` a part that touches nothing down to the ground (a listing) | `w0 = 0` or a drawn plate under it; a part meant to fly says so in the world |
| `screen-folds` a pipe leg turning more than 140° on screen for under 110° in 3-D, or a pinch | leave the port through an elbow ball, turn inside a ball, legs across the screen |
| `crowding` a bend or end of one route within 2 px of another's outline | re-route: cross once on a straight with a visible gap, or accept the pair with `K.allowCrowding([[a, b, reason]])` (printed as allowed) |
| `self-overlap` a route folding back on itself on screen | a bend no tighter than 2.6 radii (`fillet`), never a double-back on screen |
| `pops` (information until calibrated) a luma spike between two frames outside a scheduled change | every live strength and lit state through `b.live` / `b.litK` / `K.burst`; `stills --transitions --sheet` finds the frame |
| `frames-complete` frames missing from `frames.json` | a page error mid-render: read `frames.mjs`'s log, fix the world, re-make |
| `reading-time-measured` a text measured on screen shorter than its need | the same as `reading-time`, on the rendered frames: a plate hidden under a card or fading early |
| `text-gap-measured` two texts appeared within 0.6 s on the frames | the same as `text-gap`; a world-drawn text has no event, give it a scheduled one |
| `camera-settled-measured` a text appeared while the camera moved | the same as `camera-settled`, measured: a world-drawn text during a move |
| `dimensions` not 1920x1080 / 1080x1920 | never set by a topic: `make.mjs` renders the cut's aspect; re-make |
| `format` not H.264 High yuv420p 30 fps AAC 48 kHz | `encode.mjs` sets it; a foreign file in `out/`: re-make |
| `faststart` moov after mdat | `encode.mjs` writes +faststart; re-make the MP4 |
| `file-duration` the file and the timeline disagree | a stale video: re-make without `--reuse` |
| `x-limit` the X trim over 2:20 | more beats in `xDrop`; or post the X trim and say so |
| `loudness` off -14 LUFS or a true peak above -1 dBTP | `mix.mjs` normalises; a world's own `renderSound` cue is too loud |
| `bed-no-drone` the bed's energy under 120 Hz over 35 % | the chapter's bed settings (`kit/sound/bed.ts`): a lower level, a rest |
| `bed-dynamics` the bed's level never moves | more rests, a level change per chapter |
| `black-frames` a black frame | a frame drawn nothing (a world throwing at that t): render it with `stills --times` and read the error |
| `empty-frames` a single flat colour | the same, or a card without its text: `stills --times` at the frame |
| `frozen-stretches` nothing moves for 6 s outside the holds | something always moves: a phenomenon at rest strength (35 %), a rotor, a comet |
| `long-slower` the long cut not 1.15x the short's seconds per character | more hold in the long (`extra`), tighter `short` words; never speed the short up past its profile |

## 7 · Write the deliverables to the scratchpad (2 min)

```
node tools/deliver.mjs out/<date>-<slug> --to <scratchpad>/<date>-<slug>
```

`<scratchpad>` is the scratchpad directory named in the session's system prompt (outside the clone). `deliver.mjs`
copies the day's files there and prints their absolute paths, one per line, for step 9:
`<slug>-youtube-16x9.mp4`, `<slug>-vertical-9x16.mp4` (and `<slug>-x-9x16.mp4` when the X trim was made), the two
contact sheets `<slug>-youtube-16x9-sheet.jpg` and `<slug>-vertical-9x16-sheet.jpg`, `post-copy.md` (the checked
`post.md`) and `chapters.txt`. It refuses a run that is not QA green, a post copy with problems, a missing cut or file,
a destination inside the repository, and a narrated run that is `--dry` or not approved.

The post copy (`post-copy.md`, one section per channel). To change it, **edit `topic.json` `post` and rerun `node
tools/post.mjs out/<date>-<slug>`**, then `deliver.mjs` again: it regenerates `post.md` and checks it. If you edit
`post.md` by hand instead, it is never overwritten: `post.mjs` then checks it exactly as written (`--check` does only
that). The rules:
- **YouTube** (the 16:9 long cut): a title under 70 characters; a description with the hook, one to three lines, the
  chapter timestamps from `chapters.txt` (first at 0:00, at least 3, each at least 10 s), the sources line and
  "Archie & Anie. Coming soon."; tags.
- **YouTube Shorts, Instagram Reels, TikTok, LinkedIn** (the 9:16 cut): a hook line, one to three short lines, 3-5
  relevant hashtags, the sources line, and "Archie & Anie. Coming soon." YouTube Shorts also gets its own title
  (`post.shortsTitle`, at most 100 characters).
- **X**: a post within 280 characters (made for you: hook, a line, hashtags, the publishers, the sign). Accounts without
  Premium can post 2:20 of video: if the vertical cut is longer, post the X trim (`<slug>-x-9x16.mp4`, made
  automatically from `xDrop`); with no trim, post a link-free teaser (the first beat or two as an excerpt the founder
  can clip), and say so.
- `post.md` ends with **Notes for the poster: NEVER PASTE anything below this line** (which file goes on X, the topic's
  notes and its never-use words): copy only the channel sections above it.
- YouTube chapters are rounded UP to the next whole second, so a click lands on the chapter card.
- Never claim product features beyond what the video shows. **Never a URL**, a web address or a handle: sources are
  named by publisher and title; `post.mjs` fails on anything that looks like a domain (science.nasa.gov, esa.int,
  youtu.be/…) or an @handle, and QA fails on one on screen. No brands.

## 8 · Record, commit only the topic and the ledger, push the session's branch (3 min)

```
node tools/ledger.mjs add --run out/<date>-<slug>   # date, slug, topic, palettes, durations, sources, qaVersion, minutes, tokens, page, kit
git branch --show-current                            # the session's own branch (step 0), never claude/kind-dijkstra-h8zoyu, develop or main
git status --short                                   # nothing outside topics/<slug> and ledger.json (see below)
git add topics/<slug> ledger.json
git commit -m "Daily explainer <date>: <topic>" -m "<the session's attribution lines>" -- topics/<slug> ledger.json
git show --stat --format= HEAD                       # topics/<slug>/... and ledger.json, nothing else
git push -u origin HEAD                              # the session's branch: tomorrow's sync.mjs reads it back
```

`ledger.mjs add` refuses a run that is not QA green, one with no `qaVersion`, and a topic whose paperwork is
incomplete. Since 19 Oct 2026 the entry also records the day's cost and its kit: `minutes` and `tokens` (the
session's active time and tokens from its own transcript, `tools/session.mjs`; `--minutes 95 --tokens 1.2M` set them
by hand when no transcript is found), `page` (the sha1 of the built page), `kit` (the repository commit) and
`kitDirty` (kit files changed and uncommitted at make time). **`git status --short` must list nothing outside
`topics/<slug>/` and `ledger.json`**: anything else is kit work made today, which the daily job does not commit; name
every such file under `PROGRESS.md` `## kit work made today` and in the commit message and the delivery message
(`deliver.mjs`'s BRIEF lists them). The rule would have surfaced two days whose topic folders were restored by sync
but never committed. The commit names its two paths, so it takes only today's topic (`world.ts`, `long.ts`,
`short.ts`, `topic.json`, `script.md`, `PROGRESS.md`; for a narrated language also `glossary.json` and
`voice/<lang>/`: the translation, the review sheet, the approval, the manifest and the `.opus` clips) and the ledger,
even when `sync.mjs` has restored and staged other days' topic folders. Never commit frames, sound or video (`out/` is gitignored; the `.opus` clips under
`topics/*/voice/` are the one exception, because they are the narration's source of truth) or the deliverables. If
the push is refused because the branch name is taken (a second session the same day), rename it (`git branch -m
explainer/<date>-<slug>`) and push again; if it is refused for any other reason, say so in step 9: tomorrow's session
would not see today (the selftest then warns of a missed day).

## 9 · Send them to the founder, by 9:00 am IST (2 min)

1. Send **every path `deliver.mjs` printed** with **SendUserFile**, `status: "proactive"` (the founder is not watching
   the session): both MP4s (and the X trim if made), both contact sheets, `post-copy.md` and `chapters.txt`, from the
   scratchpad folder. A long cut is about 70-130 MB; if a file is refused for its size, run `node tools/encode.mjs
   --shrink <scratchpad>/<date>-<slug>/<file>.mp4` (a `-small.mp4` copy beside it, about half the size), send that,
   and say where the full file is.
2. In the message, give the **post copy per channel** from `post-copy.md` (the sections above its never-paste line),
   the post date, and which file goes on X.
3. **The tick list.** The message always carries the BRIEF block `deliver.mjs` prints after the paths (`--brief`
   prints it alone), every line ticked or explained, in this fixed order:
   - QA GREEN at QA v<N> (else the failing ids);
   - sync: N branches read, or LOCAL ONLY (earlier days may be missing);
   - selftest passed today (from step 0's run);
   - review round: facts n BLOCKING fixed / frames n BLOCKING fixed / rounds run (from `PROGRESS.md`);
   - frames and crops read: how many full frames per aspect (six at least), both palettes' crops sheets, the transition sheets;
   - parts floor: the fewest solids under a caption, per cut (the `parts` line of `qa.txt`);
   - size tier (`script.md` `## Size`) and the measured step times (`run.json` `timings`, `PROGRESS.md` `timings`), never a promised one;
   - the day's active minutes and tokens (the ledger entry; `tools/session.mjs`);
   - beats dropped: none, or which and why (both cuts still in their windows);
   - a day dated tomorrow (step 4);
   - the push: accepted, or refused and why (tomorrow would not see today);
   - kit files changed today and not committed (`git status --short`, step 8), each named;
   - X: which file goes there (the trim, the vertical cut, or a link-free teaser).
   Anything else the founder should know goes after it: a local-only sync, a missed day.

## 10 · When something fails

Still deliver an **honest status**, never a broken video: what was made, what failed and why (the QA lines, the
error), what you would change, sent by 9:00 am IST like a delivery (step 9). If one cut passes and the other does
not, deliver the passing one (`node tools/deliver.mjs out/<date>-<slug> --to <scratchpad>/<date>-<slug> --cut long`
or `--cut short`: it checks that cut's QA reports) and say why the other is missing; a day with one cut is not
recorded in the ledger (step 8 needs the pair green), so say that too. If no topic passes the rejection list, say so
and propose two for tomorrow. If the kit itself is broken (selftest fails), report the failing check and stop.

## 11 · Narrated languages: Hindi first (Bengali and Telugu when their reviewers join)

A narrated cut is the same world and timeline with the captions in the language, one sentence at a time, each at
the moment the AI voice (Sarvam Bulbul v3) starts saying it. **Voice is off by default**: the daily job never makes
one unasked. It runs **one day behind** the English pair, only after the founder has signed the text off, so review
never blocks the daily delivery. The kit does the timing (narration first: a beat lasts the longest of its visual
minimum, the caption's reading time, and the voice + a tail pad); `tools/voice-lib.mjs` has the whole design.

1. **Translate** (the session writes it, engine `file`): `node tools/voice.mjs translate <slug> --lang hi --cut short`
   lists the captions; write each into `topics/<slug>/voice/hi/translation.json` (`id`, `en`, `text`, an honest
   word-for-word `back` translation, `spoken` where numbers or units must be read as words), the title (`title`), the
   cut's own headline when it has one (`headlines.short`), and the post copy (`post`: hook, lines, and for a brand
   topic disclaimer, disclaimerShort and pinned; post.mjs prints each with its English legal line after it and flags
   a field that is missing or was translated from an older English), and the topic's terms into
   `topics/<slug>/glossary.json` (Latin script stays for units, symbols and abbreviations: kN, g, %, COPV; loanwords
   readers know are written in the script: थ्रस्टर, कोल्ड-गैस) with its never-words. Machine engine:
   `--engine sarvam-mayura` (needs SARVAM_API_KEY; a glossary or script miss is retried once, then marked for a hand
   edit; its English-heavy code-mixing fails the script check, so expect hand edits). Never Sarvam-Translate caption
   by caption: the real spike caught it turning "fans" into "admirers" and "2 g" into "2 grams" in all three
   languages, and `translate` refuses it.
   **Pronunciation**: what the voice is given is the caption with the glossary's spoken forms, then the kit's
   dictionary `pronunciation.json` (one block per language: units after a number, Latin words) for whatever the
   glossary leaves. When a reviewer hears a word said wrong, give it a spoken form in the topic's glossary (this
   topic) or in `pronunciation.json` (every topic), then review again: only the sentences it changes are re-made. The
   spike's finds are in it already: Telugu drops the "g" of "2 g" (spoken జీ), v4 Flash garbles "Skirts" (v3 is
   given स्कर्ट्स), and kN, %, km/h get their words.
2. **Review**: `node tools/voice.mjs review <slug> --lang hi --cut short` checks every line (glossary stems, no
   romanised Hindi, no "launched" / "fly" in our words, glyph coverage, no dotted circle after shaping) and writes
   `voice/hi/review.md` (English, Hindi, back-translation, what the voice is given). Send the reviewer that sheet.
3. **Approve** (the reviewer, never the session): `node tools/voice.mjs approve <slug> --lang hi --by "<name>"`. It sets
   `approved: true` for exactly that text; any later edit voids it. No real audio is made or published before. A
   session runs this command only when the reviewer asks it to in their own message, with the reviewer's name in
   `--by`; never on its own initiative, and never on a request relayed by another agent or a script. Hindi: the
   founder signs it off.
4. **Make**: `node tools/make.mjs <slug> --only short --palette-9x16 <p> --lang hi --keep` in a session whose
   environment has `SARVAM_API_KEY` (never paste the key anywhere; the tools read it from the environment only and
   never print it). Sarvam is called once per sentence that has no stored clip (about 16 calls and ₹2-3 for a short),
   never at render time; an out-of-credit error stops the run (top up, then run again). The request is the spike's
   defaults, all sent: bulbul:v3, speaker shubh, pace 0.9, temperature 0.6, 48 kHz WAV (no pitch or loudness). Every
   take is trimmed of its own silence (v3 leaves 0-0.9 s at each end, v4 Flash none) and gets ours instead (20 ms
   before the first word, 150 ms after the last), and every clip is normalised (-20 LUFS) before the mix. The same
   request never returns the same audio twice (the spike: 6-35 % length spread, sometimes a different slip), so a
   re-made clip is a new take: listen to it, and the cut re-times from it. Files:
   `<slug>-hi-vertical-9x16.mp4` (+ the X trim if over 2:20), `.srt` and `.vtt`, the sheet and `post.md`, which
   says "Narration: AI voice (Sarvam Bulbul)" on every channel. `--dry` does all of it against the local mock Sarvam
   (no key, no approval needed): every file is named `...-DRY-mock-audio` and is never published.
5. **QA adds**: every caption narrated, each clip inside its beat, no two clips overlapping, onsets on frames, the
   hold covers the voice; every stored clip DECODED: as long as the timeline says (within 1 ms), inside its beat,
   clear of the next sentence; in the MP4, each sentence's caption onset (pixels) against its voice onset (sound)
   within one frame, each a real match (correlation >= 0.8); SRT and VTT within one frame; no clipped tail (each
   decoded clip's last 100 ms quiet, and the raw take had quiet after its last word) and no clipped head (each decoded
   clip starts with its quiet lead-in); the voice at least 10 dB over
   the cues and the bed; -15 LUFS; the language's length window (`LANG_WINDOWS`: short 2:00-2:55, long 4:40-5:35;
   a founder's topic window holds for every language).
   If the voice step stops with "the clip and its manifest disagree" (a clip replaced by hand, or a merge of voice/
   folders resolved by hand): listen to that clip, then `node tools/voice.mjs remeasure <slug> --lang hi` records the
   clips as they are, or delete the clip to make it again (one call).
   If `voice-tails` or `voice-heads` fails on a real clip (QA names the beat and sentence): listen to it. A take that
   ends or starts on speech may have lost a sound; delete its `<hash>.opus` (the `hash` in `<cut>/voice.json` or
   `manifest.json`) and make again: only that sentence is called (about ₹0.15), the new take is a different take
   (listen to it too), and the cut re-times from it.
6. **Commit** `topics/<slug>/glossary.json` and `topics/<slug>/voice/hi/` (clips included) on the day's branch, so a
   re-render from a fresh clone (step 0 restores them) makes 0 Sarvam calls. A narrated run is not a ledger day.
7. **Machine time**: a Hindi short with its X trim (a Hindi short runs over 2:20 at the measured speaking rate) took
   15 min on this machine (16 Oct 2026, dry, while two other makes shared the 4 cores: frames 6 + 4 min, mix 1.5 min,
   QA 2.7 min); the real voice step adds about a minute (about 17 calls at the spike's 3.9 s median, at most one every
   2.1 s). The English pair + a Hindi short is about 35 min, inside the 40 min ceiling, so run nothing else beside it.
   A Hindi long cut (about 16 min more) goes on a day without a Hindi short.

## Platform limits (checked October 2026)

| Platform | Length | Notes |
|---|---|---|
| YouTube | long uploads (15 min until the account is verified, then up to 12 h) | 1080p30 SDR: about 8 Mbps recommended; H.264 High, 2 B-frames, closed GOP of half the frame rate, AAC-LC 48 kHz, moov first. Chapters: first at 0:00, at least 3, each at least 10 s. |
| YouTube Shorts | up to **3:00** (vertical or square, since 15 Oct 2024) | a 3-minute horizontal video is a regular video |
| Instagram Reels | up to **3:00** for every account (longer uploads roll out by account; reach favours up to 3 min) | |
| TikTok | 10 min recorded in the app; uploads up to 60 min for some accounts | |
| X | **2:20 (140 s), 512 MB** for accounts without Premium; Premium far longer; posts 280 characters without Premium | the X trim keeps us under 2:20 |
| LinkedIn | 15 min from desktop, 10 min from the app; 5 GB | 9:16 plays well on mobile; 16:9 is fine too |

Sources: YouTube Help "Recommended upload encoding settings" (support.google.com/youtube/answer/1722171), YouTube's
3-minute Shorts announcement (Oct 2024) and 2026 guides, Instagram and TikTok length guides (2026), X video
specifications and length-limit reports (2026), LinkedIn video specs (2025-26). Limits move: if a platform rejects a
file, check its help page and update this table.

## Time budget (about 2 h 15 min: 135 min against the 6:45-9:00 IST window)

| Step | Budget | Latest end (IST, from a 6:45 start) | If you pass it |
|---|---|---|---|
| 0 set up, sync, selftest | 5 min | 6:50 | report and stop (step 10) |
| 1 research | 15 min | 7:05 | take the best-covered neutral mechanism already found |
| 2 sources and script | 30 min | 7:35 | 10 story beats, no more; drop the recap's fourth line |
| 3 world and cuts (writing, topic.json, stills, crops, static QA) | 35 min | 8:10 | a Hero becomes a Figure (keep the one mechanism the captions need, 40-80 parts); then drop a beat per cut |
| 3b review round (one round, two reviewers) | 10 min | 8:20 | blocking items only; non-blocking ones go to PROGRESS.md |
| 4-5 palettes, make (machine; draft the message meanwhile) | 20 min | 8:40 | no re-make: deliver what is green, or the status |
| 6 QA gates, fixes, re-make with `--reuse` | 10 min | 8:50 | drop the beat, or deliver the passing cut (step 10) |
| 7-9 deliverables, ledger, commit, push, send | 10 min | 9:00 | the honest status by 9:00 (step 10) |

Run `date` at the start of every step and write it under `PROGRESS.md` `## timings`; when the clock passes a step's
latest end, take that row's fallback at once. Never quote a time to the founder: report the measured step times.

Measured on this machine (4 cores, Chromium 1194, ffmpeg) with the two examples, 16 October 2026 (`run.json`
`timings`; each run also made the X trim, because both short cuts are over 2:20):

| Step | wind-turbine (5:03 + 2:33 + X 2:20) | satellite-comms (5:10 + 2:28 + X 2:12) |
|---|---|---|
| build + paperwork + static QA (three cuts) | 5 s | 8 s |
| frames, long cut (four pages) | 7.4 min (about 20 fps) | 7.9 min |
| frames, short cut / X trim | 3.5 / 3.3 min | 3.7 / 3.2 min |
| mix (cues + bed, -14 LUFS, peak limiter), long / short / X | 1.8 / 0.9 / 0.8 min | 1.9 / 0.8 / 0.8 min |
| encode (AAC 320 kb/s) + contact sheets | 1 min | 0.8 min |
| full QA (every frame, three files, the bed's balance) | 2.2 min | 2.1 min |
| **make, end to end** | **21.0 min** | **21.3 min** |

- Without an X trim (a short cut of 2:20 or less) a make takes about 16 min. A re-make after changing only the copy
  or the sound (`--reuse --keep`: the picture is kept) takes about 6 min.
- `node tools/selftest.mjs` takes about a minute (`--quick` about 30 s); `node tools/qa.mjs --static <slug>` about
  15 s; `node tools/stills.mjs ... --beats` about 1 s a still; `node tools/crops.mjs` about 0.15 s a crop (the make's
  crops step: about 30 s and 40 MB for a long cut in two palettes, 20 s for a short); `node tools/sync.mjs` a few
  seconds; a reviewer's own stills and crops (step 3b) 3-4 min; `identity.mjs dump` of both examples at `--every 10` a
  minute or two on four workers.
- Machine time for a day is therefore about 21 min for one make, plus about 6 min for each re-make: inside the 40
  min ceiling. If a make is much slower, check for a second Chromium still running (`pgrep -fa chrome`).
