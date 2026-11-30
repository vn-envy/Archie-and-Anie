# Prototype: the map office (one feature, explained through one analogy)

A real, rendered answer to "could the isometric-explainers skill explain a codebase feature visually, through an
analogy?" It explains one Archie & Anie feature, **from a GitHub link to a grounded, validated diagram**, as a 16:9
feature explainer of 3:29, made with the unmodified kit and passing its full automated QA.

This is the second cut. Two reviewers (a fact-checker against the code, a frame reviewer against the MP4) found six
wrong or misleading claims and twelve picture problems in the first one (2:59). Each was checked against the code or
the frames and all were real. They were fixed, or their beat was cut; two were fixed only in part (the second draft's
pin pace and the number of module labels, see the eye review under QA). The section "What the review changed" lists
them.

| File | What it is |
|---|---|
| `map-office-youtube-16x9.mp4` | The long cut, 16:9, 1920x1080, 3:29 (209.3 s), captions only, synthesized sound. This is the kit's own smaller copy (`node tools/encode.mjs --shrink`: same picture size and the same audio stream, H.264 at CRF 26, 53.3 MB). The QA-green original (94.6 MB) stays in the git-ignored run folder `../workspace/out/2026-11-30-map-office/` |
| `map-office-youtube-16x9-sheet.jpg` | Its contact sheet, from the QA-green run |

The 9:16 short was **not** re-rendered in this pass. Its source was updated (the corrected captions, and its own
stamped caption, see below) and passes static QA at 1:50 (110.1 s), but the only rendered short is the one from
before the review, kept with the first cut's run in `../workspace/out/2026-11-30-map-office-before-review/`. It
carries the first cut's wrong captions. It re-renders in about 4 minutes (below). It keeps the first cut's labels:
the journal card and the per-pin slips need their own 9:16 layout, because a phone frame has no room under the
caption band for the card, the slips and the frame tags at once.

The topic's source lives in `../workspace/topics/map-office/` (`world.ts`, `long.ts`, `short.ts`, `topic.json`,
`script.md`). The numbers it quotes come from `../demo/run-demo.ts` (output: `../demo/demo-output.json`).

## What it explains

One request through a map office. The drafting beats show the compact path as it runs when Claude leads (staging);
the frame tag and the street beat say what production does instead.

1. **The question.** A map can show an island that is not there: how does an AI diagram avoid inventing parts? The
   invented island is a dashed ghost with a question flag, in open water, clear of the real towns.
2. **Two ways in.** Your GitHub link goes in at the counter. An Archie or Mermaid architecture file in the repo is
   traced as is, with no model and no credit. Otherwise the repo's notes or README are pinned up and every line is
   numbered, and a journal card shows those lines legibly: `L1  # Shop`, a blank `L2`, `L3  Web app sends orders to
   the API.` and so on.
3. **Cite a line.** The model sends parts one at a time, each a pin carrying its literal statement
   (`concept web "Web app" ev=L3`). The loupe (`acceptLine()`) checks each: L3 is outlined on the card and Web app's
   town appears; `ev=L40` gets `L40: no such line` and the bin; `concept api "API"` gets `no line cited` and the bin.
   The first draft is left with one town and no road, fails with the real error `fewer than two grounded components
   with a connection`, and goes back once with that note. The second draft passes; its road citing the blank L2
   (`rel w -> q ev=L2`) is kept but rolled dashed (`inferred: true`), and the map passes `validateArchitecture()`.
4. **What it proves.** A part the journal never mentions (`concept pay "Payments" ev=L1`) cites the heading `# Shop`
   and passes: the loupe checks that a cited line is real, not that the line names the part.
5. **When it fails.** Two failures send the job across the street, once. With Claude leading, so does no answer. In
   production the street leads from Luna's full-graph path to Luna's compact path, and a Luna outage ends the
   generation.
6. **In the code.** Every prop sinks into a plain box; three carry their module paths. On the right, the same map as
   the studio draws it: five named cards, the dashed Worker-to-Queue connection, and the Web app card's Source
   evidence. The caption states where the analogy breaks: the model only writes text; code checks each line and draws
   the map.

Every caption and label is cited to code by file and line at commit 4b1105c in `script.md`. Every number on screen
comes from running the real `generateCompact` and `generateWithFallback` with a scripted fake model (no API key, no
spend).

## The mapping

| Prop (analogy) | Real code (label on screen in bold) | Fidelity |
|---|---|---|
| Phantom island on the map | **an invented component** | The thing the gate exists to stop |
| Order slip through the counter's slot | **your GitHub link**, posted to its own request, app/api/github/route.ts | Exact: the link never reaches the generate route, only the document it returns |
| Plan rack | **`rack · planRepoImport()`** (lib/import/repo.ts:55-63; app/api/github/route.ts:45, :63) | Exact for what goes first: only an `.archie` file or a Mermaid file named architecture, outside docs/, examples/, tests/ and similar folders. Simplified: the ranking of the other formats and the "offered as alternatives" rule are not drawn |
| Light table, traced map | **`light table · detectFormat()`** (lib/import/detect.ts:10-24; app/api/github/route.ts:53) | Exact: no model, no credit, same result every time (detect.ts:1-2) |
| Journal board and journal card | **`architectureFromReadme()`** (lib/architecture/readme.ts:3-13; app/api/github/route.ts:66, 67); the card is the board's text | High: architecture.md first, else the README's architecture sections |
| Numbering stamp, margin marks, the card's L-numbers | the `[L1]` prefix on every line (lib/architecture/generate-compact.ts:242) | Exact: blank lines are numbered too |
| Desk A's drafting arm, pins with slips | the compact model; each slip is one IR statement, **`concept web "Web app" ev=L3`**, **`concept cache "Cache" ev=L40`**, **`concept api "API"`**, **`rel w -> q ev=L2`**, **`concept pay "Payments" ev=L1`** (generate-compact.ts:22-46; demo/run-demo.ts) | Exact: the model writes text only. The slips drop the statements' other fields (role, kind, domain, desc) |
| Loupe on the lectern | **`loupe · acceptLine()`** (generate-compact.ts:96-136; ground :107) | Exact when Claude leads (staging). In production the compact path runs only as the fallback, without streaming, and the lead path re-points a missing line through Jev or fails the draft (lib/architecture/verify.ts:151-191; generate.ts:11) |
| Bin, with `L40: no such line` and `no line cited` | concepts dropped with "cited no real source line" (:117) | Exact when Claude leads (staging), as above |
| Red lamp, return pipe, desk A's attempt counter | the structure check and the one repair (:248-251, :271-283, :293); label **return pipe** | Exact; the repair carries the error and the previous answer as data |
| Code block on the lamp | **`fewer than two grounded components with a connection`** (:283) | Exact: the real error from the demo run |
| Dash roller | **`dash roller · inferred: true`** (:126-128); dashed in the renderer (lib/architecture/render.ts:320) | Exact; the video rolls it on after the map is drawn so it can be seen |
| Final stamp and its check mark | **`final stamp · validateArchitecture()`** (lib/architecture/model.ts:41-94, at generate-compact.ts:290) | High |
| Checklist card | **`LINE EXISTS: YES / NOT BLANK: YES / NAMES IT: NOT CHECKED`** (:107; model.ts:51; verify.ts:5-12) | Exact: a limit of the code, not just of the analogy |
| CLOSED sign on desk A | **`CLOSED · ProviderUnavailable`** (lib/architecture/claude.ts:153-158; generate-compact.ts:269) | Exact when Claude leads. A Luna failure is a LunaError, not a ProviderUnavailable, and ends the generation (lib/architecture/luna.ts:27-29; provider.ts:68) |
| The street, desk B | `generateWithFallback` (lib/architecture/provider.ts:47-79); note **`production: Luna full graph, then compact`** (config/production.json:29; app/api/generate/route.ts:100; provider.ts:54) | Exact: one fallback, for two failures; for no answer only when Claude leads |
| Plain boxes in beat 9 | **`app/api/github/route`** (the rack), **`lib/architecture/generate-compact`** (the lectern), **`lib/architecture/provider`** (desk B) | Real module paths (shown without extensions, see below). Not labelled: repo, detect, readme, verify |
| The studio's view in beat 9 | run A's final diagram, cards **Web app, API, Postgres, Queue, Worker**, and **`Source evidence: Web app sends orders to the API.`** (components/studio/diagram-studio.tsx:253) | Drawn by the kit in the product's manner, not rendered by the product's renderer |

Frame tags on screen: `THE ANALOGY · SIMPLIFIED` (beats 1-8), `COMPACT PATH · STAGING LEAD` (beats 4-8: the compact
extractor, which leads on staging and is only the fallback in production), `WHAT IF` (beats 7-8: branches the demo's
passing run did not take).

## Where the analogy breaks (on screen)

- **The check's real limit (beat 7).** A real examiner would read the line; this one only proves the line exists and
  is not blank. Shown with an invented part citing a heading, which the real code accepts (demo run B).
- **The drafter writes text, not drawings (beats 4-7 and 9).** Each pin carries the literal IR statement; beat 9's
  caption says the model only writes text and code draws the map.
- **The drafting beats are the staging lead (beats 4-8).** In production Luna's full-graph path leads: nothing
  streams, and a part citing a missing line is re-pointed by Jev or fails the whole draft instead of going in the bin.
  The frame tag and beat 8's note say so; production's own handling is not drawn.
- **"Across the street" is one fallback, not always another provider (beat 8).** With Claude leading it is Luna. In
  production it is Luna's compact path after Luna's full-graph path, and a Luna outage, rate limit or billing stop
  ends the generation.
- **The live window.** The map table shows the first draft as it streams and the repaired map replaces it whole; only
  the first attempt streams (generate-compact.ts:262-264), and only on the compact path.

Left out on purpose (the `SIMPLIFIED` tag): githubUrl and the route's checks, the raw-host fetch rules, a direct link
to a diagram file, the tier 0 ranking, the paid-plan rescue model, lessons, image input, the full-graph path and its
verifier, the credit hold, icons, layout, tours, replay of a request that already succeeded. `script.md` lists them.

## What the review changed

Two reviewers reported 18 blocking or should-fix findings on the first cut, plus 8 nits. All 18 were checked against
the code or the frames. The fixes:

- **Facts.** The street caption no longer says "or no answer" sends every job across the street: "Two failures send
  it across the street, once. With Claude leading, so does no answer." The scope tag is `COMPACT PATH · STAGING LEAD`
  and the note is `production: Luna full graph, then compact` (production never configures Claude, its lead is the
  full-graph path, and a Luna outage throws a LunaError that ends the generation). The traced beat now says what is
  really traced first: "an Archie or Mermaid architecture file", label `planRepoImport()`, not a diagram file of any
  format. The counter is the GitHub import request (`app/api/github/route`), not the generate route, which only ever
  sees the document. The short's stamped caption no longer opens with "Otherwise" after a skipped beat. The
  published description no longer states the compact path's binning or "another provider" as the general rule.
- **Legibility.** The journal is legible: a card of real mono text (25 px) with the stamped L-numbers as digits,
  the cited line outlined while a pin sits under the loupe. Every pin has its literal slip, the binned pins play one at
  a time with their verdict (`L40: no such line`, `no line cited`), and the road on the blank line has its own pin.
  The drafting shot is 25 % closer (zoom 48 to 60), the pins are about 40 % larger and the loupe and lamp bigger.
- **The analogy says what things are.** Labels give the plain word, then the code name (`rack · planRepoImport()`,
  `loupe · acceptLine()`, `dash roller · inferred: true`), plus `your GitHub link` and `return pipe`.
- **The real view.** Beat 9 now names the cards (Web app, API, Postgres, Queue, Worker) with the dashed edge, shows the
  Web app card's Source evidence, labels three props with module paths, uses the right half of the frame and anchors
  its caption on the map.
- **Picture fixes.** The attempt counter no longer shares an id with the front counter (which used to flash blue);
  the limit beat's Payments slip and line-1 highlight are back (their items were missing) and line 1 stays lit while
  the checklist is up; the invented island is a dashed ghost in open water; labels sit in free floor or in a column on
  the right instead of on unrelated props; `validateArchitecture()` points at the check mark that stays; the link
  arrives after the camera settles, under its label, and the plan takes 2.6 s to reach the light table.
- **Cut.** The credit beat ("Your credit is only held..."), with the lockbox, the token and the filing drawer. Half of
  its caption was never drawn, it is off the feature's main path, and its 15 s paid for the legible journal. "Each
  part keeps its line" moved from the limit beat to the real view, where it is shown.
- **Length.** The topic window went from 2:00-3:00 to 2:00-3:30, the feature-explainer format's limit in
  `../CONCEPT.md` section 2. The fixes added about 50 s at the kit's 10 characters a second; cutting the credit beat
  (16 s), shorter stamped, dashed and code captions and a 1.5 s final hold brought it to 3:29.

## QA

Run `2026-11-30-map-office` (`../workspace/out/2026-11-30-map-office/qa.txt`): **QA GREEN, READY**. The long cut
passed 54 checks, none failed, palette colour-light, kit QA v2.

| Group | Checks | Result |
|---|---|---|
| Static (timeline) | 27 | All passed. Duration 3:29.3 inside the topic window 120-210 s (`topic.json` `windows`; the house window is 280-320 s); 5 chapters; 46 texts, each up for its typing plus reading time at the long pace (10 characters a second, 3 s + 0.35 s a word); every beat's reading load at most 10 characters a second (heaviest: dashed, 10.0); labels 1 s after the caption and 1.5 s apart; no URL-like text; every glyph in the committed fonts; camera at rest at all 46 text appearances; layout, overlap, contrast, leaders and safe areas clean on 190 sampled frames |
| Frames (every one of 6,279) | 17 | All passed: safe area, overlap, captions never on a moving part, text and mark contrast, minimum size, leaders, labels on their marks; measured reading time (45 text appearances), text gaps and camera settle |
| File | 10 | All passed: 1920x1080, H.264 High yuv420p 30 fps, AAC 48 kHz, faststart, 3:29.3, loudness -14.2 LUFS (target -14 +-1), true peak -2.9 dBTP, no drone in the bed (20-120 Hz carries 1.4 %), bed range 12.7 dB, no black, empty or frozen stretches |

The first make of this cut failed one check, `frozen-stretches`: six stretches of 6 to 14 s with nothing moving (the
end of traced, the journal card's long read in stamped, and the ends of back, limit, across and code). The first cut
kept those moments alive with the kit's micro push of the camera; this one had set the push to 0 so that same-shot
beats need no camera move. The fix: a 1.5-3 % push on those six beats, with towns and back keeping the previous
beat's camera (`holdCam`) so no move, and no second, was added. No check was relaxed and no kit file was changed.

Machine time: two makes of 415 s and 413 s on 2 of the 4 shared CPUs (frames 293 s at 21.4 fps each, mix 52-60 s,
encode, contact sheet and QA the rest), 67 s for the smaller copy, and a few seconds per stills or static-QA pass.

Static QA of the 9:16 short (not rendered): 26 checks, all passed, 1:50.1 inside its 60-120 s window.

Looked at by eye: the contact sheet; 10 full-size frames of the final MP4 (0:13, 0:42.5, 1:12.5, 1:28.6, 1:54.5,
2:13.5, 2:31.5, 2:52.5, 3:11, 3:21); 16 frames of the first (frozen-failing) make, whose picture differs only by
the pushes (0:20 to 3:04, through every slip, verdict and swap); and about 50 stills of both aspects while building.

What the eye review still finds (none of it is wrong, but a product version should do better):

- **The motion is still small.** The drafting shot is closer and the pins larger, but a pin is still 30-40 px and
  the loupe about 85 px. The evidence now reads from the text (the journal card, the slips, the verdicts beside the
  lamp), not from the motion.
- **The second draft's four parts pass the loupe 0.85 s apart.** The reviewer asked for at least 1 s each; that
  would have taken the cut past 3:30. The road on the blank line, the point of the beat, gets its own pin and slip.
- **The board still draws its lines as bars.** The card beside it is the legible copy, joined by a hairline.
- **The real view is the kit's drawing, not the product's renderer**, and only three props carry module paths
  (`lib/import/repo`, `detect`, `readme` and `verify` are not labelled). The last 1.5 s hold drops the panel and shows
  only the plain boxes.
- **The bin and the lamp have no plain-word label.** The caption says "binned" and the verdicts sit beside the lamp.
- **Production's own evidence handling is said, not drawn** (the frame tag and the street note), and the "your
  document, not your code" caveat is still not on screen.
- **Two leaders run over props.** The `generate-compact` leader runs down the journal board's left edge before it
  reaches the lectern (3:12), and the `CLOSED` leader crosses the board and the loupe (2:47). Desks A and B have no
  names, and the end card brands the kit ("Isometric Explainers"), not the product.

## How to re-render

From the kit folder (`oss/isometric-explainers`, after `npm install` and `explainer doctor`), with the topic kept
outside the package:

```
export EXPLAINER_HOME=$PWD/../../explorations/codebase-explainers/workspace
node bin/explainer.mjs timeline map-office                       # 3:29 long cut, window 2:00-3:30 (topic.json)
node bin/explainer.mjs stills map-office --cut long --palette colour-light --beats
node bin/explainer.mjs qa --static map-office                    # both cuts, in seconds
node bin/explainer.mjs make map-office --only long --palette-16x9 colour-light --workers 2
node bin/explainer.mjs make map-office --only short --palette-9x16 colour-dark --workers 2   # the 9:16 short, 1:50
```

The run lands in `workspace/out/<date>-map-office/` (git-ignored). To re-run the demo the numbers come from:

```
cd explorations/codebase-explainers/demo
node --experimental-transform-types --no-warnings --import ./reg.mjs run-demo.ts
```

(The worktree has no `node_modules`, so `reg.mjs` maps `@anthropic-ai/sdk` to a stub; the fake models are injected,
so it is never called.)

## Kit friction met (no kit file was changed)

- **Labels are upper-cased.** `K.label` upper-cases its plate, so a topic-local `codeLabel()` (a hairline plus
  `K.qty`, which keeps case) and `codeBlock()` (several mono lines on one registered plate) were written in
  `world.ts`, and now also `journalCard()` and `realView()`. A product version would add these to the kit.
- **The no-URL check blocks file names.** Anything like `render.ts` or `usage.attempts` matches the URL pattern
  (`tools/lib.mjs:162`), so module paths are shown without extensions and no `obj.field` names appear.
- **Sources must be web URLs.** The paperwork check wants 3+ `http(s)` sources; the code is cited as commit
  permalinks of a private repository. A product version would cite code natively (path, line, quote, checked
  against the commit) instead of URLs.
- **Reading pace sets the length, and legibility costs time.** At 10 characters a second for everything on screen,
  making the evidence readable (a 6-line journal card is 150 characters, 15 s) and giving every pin its slip took the
  cut from 2:59 to 3:29, at the format's limit, even after cutting a beat. A code explainer carries more text per idea
  than a science one; narration (rule 7 in `../CONCEPT.md`) is the way to move words off the screen.
- **The timeline and QA count characters differently.** The timeline's reading load collapses runs of spaces
  (`charsOf`), QA's counts every glyph, so a code block with aligned columns passes the timeline and fails QA's
  `beat-reading-load`. The journal card's item text is stored single-spaced to match.
- **Labels need hand-placed slots.** The 29 px code plates are 250-670 px wide; the drafting shot got a fixed column
  of slots on the right, and labels that share a slot fade after their reading time so the next one can take it.
- **The 9:16 frame cannot hold a code explainer's text.** Under the header and the caption band a phone frame has
  about 800 px for the picture, the labels and three stacked frame tags (each about 500 px wide). The journal card
  alone needs 250 px; the short keeps the first cut's labels.
- **One encoder glitch failed loudness in the first cut.** ffmpeg 6.1's native AAC encoder flipped one synthesized
  tick into a +0.4 dBTP peak and `tools/encode.mjs` lowered the whole file, failing loudness (-16.0 LUFS); a timeline
  change moved the tick. A kit fix would retry the encode another way before lowering the whole file.
