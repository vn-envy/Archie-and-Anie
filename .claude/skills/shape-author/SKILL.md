---
name: shape-author
description: Author or redraw one P3 kit shape (a kit-2 spec in assets/shapes/drafts/) through the render-and-critique loop of the P3 plan's D33. Use it for every draft round, critique, name-it pre-screen and staging of a shape on the approved spec list (docs/strategy/p3-explain-anything-plan.md, Appendix A). It is build-time only; no script calls a model.
---

# Shape author

One shape at a time, from brief to a staged draft. The loop is D33 of `docs/strategy/p3-explain-anything-plan.md`; the
rules and the "You see | Fix" table are in `assets/shapes/AUTHORING.md`. Read both before the first round of a
session.

## Ground rules

- **No paid API, no credentials.** Run every command through the stream's env-stripping wrapper. You (this session)
  are the critic; the scripts only compile, gate and render.
- **Held-out discipline.** Never open the held-out rows of `scripts/fixtures/resolver/founder77.json` or any row of
  `scripts/fixtures/resolver/fresh-p3.json`. Write the brief and the sidecar from the object, the spec list and the dev
  cases only. If you see a held-out case by accident, record it in
  `docs/evaluations/founder-set-2026-11/p3-exposures.md`.
- **Our own material only.** Nothing from the Anatomy repository (code, text or images) goes into a spec, a brief, a
  record or AUTHORING.md, and none of its scripts is run.
- **Kit 2 only.** Every P3 spec has `"kit": 2`. Kit 1 serves the six P2 shapes and nothing else. Do not edit the kit
  (`lib/shapes/**`); ask WS-Ba for a drawer change.
- **When rounds count.** Batch 1 is authored on the tag `p3-Ba2`; rounds before it are sketches (`--dry`). Batch 1's
  sheet waits for `p3-B0`. A draft whose art moves after `p3-Ba2` gets a new round before its sheet.
- **Gates.** G0-G5, G7 and Ba's G9, G10 (with G10 (e)), G12 and G13 always block. The raster gates follow
  `docs/evaluations/raster-gates-2026-11/thresholds.json`, adopted on 23 Oct: G8 and the structural motif check (`M`)
  block; G6 and the raster motif check (`Mr`) report until the engine-mask run of days 10-12. Read a reported G6
  failure anyway: G6 (d) under 12 units is a real legibility fault, and the owner sees it on the sheet.

## Files

| What | Where |
|---|---|
| Brief (before any geometry) | `assets/shapes/briefs/<name>.json` |
| Draft spec | `assets/shapes/drafts/<batch>/<name>.json` |
| Sidecar (`lib/shapes/meta.ts`) | `assets/shapes/drafts/<batch>/<name>.meta.json` |
| Review record | `assets/shapes/reviews/<name>.json` (written by `scripts/shape-draft.ts`) |
| Round views and gate report | `outputs/p3-drafts/<name>/r<N>*` (`c<C>-r<N>*` after cycle 1) |
| Name-it render | `outputs/p3-nameit/<hex>.png` |
| Draft synonym list | `docs/evaluations/blind-naming-2026-11/items.json` |
| Verdicts | `assets/shapes/approvals.json` (the owner's, through the batch commits) |

`<batch>` is the batch number in `scripts/fixtures/resolver/spec-list.json` (the integrator's mirror of Appendix A,
which check-shapes holds each draft folder to), or `R` for the redraw round. The Person v2 preview's two figures are
batch 2's drafts, in `drafts/2/`.

## The loop

1. **Brief.** Write `briefs/<name>.json`:
   - `object`: the literal object a 14-year-old would name;
   - `distinguish`: the one feature that sets it apart from its 3 nearest library icons;
   - `motion`: `{verb, meaning}`, one verb from the kit's list, and what the motion says;
   - `parts`: at most 12, each `{id, job}`; every part id in the spec has a job here;
   - `accents`: each `{accent, reason}` (hot and go only where the real object has that colour; gold is money);
   - `techniques`: from `lathe, tube, recess, figure, union, extrude, plate, band`.
2. **Sidecar.** Write `<name>.meta.json` beside the draft. Its `object` is the brief's, word for word. Name the
   distinguishing part's id in `mark`: the part the brief's `distinguish` names, never a larger part that passes G6 (d)
   in its place. In a person shape the mark is the figure, so G6 (d) measures its prop (shape-draft refuses any other
   part). Declare a reserved motif only if the shape means it (`assets/shapes/motifs.json`).
3. **Exemplars.** Write a first spec, run `--dry`, and open the 2 exemplars the report names (their spec JSON and
   their sheet PNG in `outputs/p3-drafts/_exemplars/`) before you shape anything further. They are the nearest approved
   specs by shared technique, then by G8 similarity. A dry run writes the same views as a round (`dry.png`,
   `dry-crops.png`, `dry-256.png`), and they are overwritten by the next one. If you look at a dry view and change the
   spec, that is an iteration: say so in round 1's critique, so the trial counts it.
4. **Round N.** `node --import tsx scripts/shape-draft.ts <batch>/<name> --round N`. It refuses a round number out of
   sequence and a round past the cycle's cap, and appends the round to the record.
5. **Read the round, in this order, and write down what you see at each step:**
   1. `r<N>.png`, before anything else: what would you call it at 24 px, then at 32 px, without reading the title?
   2. The distinguishing feature: is it the first thing you see, is it the part the sidecar's `mark` names, and is that
      part at least 12 units (G6 (d))?
   3. Paint order: G9's wanted order in `r<N>.json`; anything drawn over what should hide it.
   4. Seating: every `contact` crop in `r<N>-crops.png` (and any marked "not touching").
   5. Line ends and bands: every `end` crop; an end lands on a stroke, an outline or under a later fill.
   6. Tubes: bends, ends and clearance.
   7. Tones in all 6 states, in `r<N>.png` and `r<N>-256.png`: faces read apart, marks read on their host.
   8. Motion: the poses row; the moving group stays seated and inside the frame.
   9. Bytes: the per-state sizes in `r<N>.json` (mean 2,500 B and max 4,000 B clean; 4,800 B animated).
   Then `r<N>-vs-r<N-1>.png`: what improved and what regressed since the round before.
6. **Record the reading.** Write a JSON file `{findings, improved, regressed, tokens, minutes, reading}`, where each
   finding is `{row, where, note}` and `row` is an AUTHORING.md row id (`C01`...), or `new` for a case the table does
   not hold. `reading` says what you saw in each view you were told to open, and only those you opened:
   `{exemplars: [{name, note}], junctions: [{k, kind, parts, note}], tones: {light, dark, light-active, dark-active,
   mono-light, mono-dark}}`, one note for each of the record's 2 exemplars, each crop of `r<N>-crops.png` (by the
   number, kind and parts the round's report gives it) and each state of `r<N>-256.png`. From 29 Oct 2026 the tool and
   check-shapes refuse a critique without it, or one that skips a view, and `--round` will not draw the next round
   until the last one is read. Never write "read" for a view you did not open. To replace a critique already recorded,
   add `correction` (why); the record keeps the old one. Then
   `node --import tsx scripts/shape-draft.ts <batch>/<name> --critique <file>`. Give `tokens` and `minutes`
   only when measured, else `null`: minutes from the file times of this round alone (its `r<N>.png` to your critique
   file), tokens only when the session reports them. A guess is not a measurement. Rounds of several shapes run in one
   call share their time, so leave them `null` and give the wall-clock window in `batch-plan.md`.
7. **Fix and go again** while the cycle has rounds left: 4 in cycle 1, 2 in each later cycle. At the cap, stop:
   `--stuck` marks it for the owner (approve as is, retire, or one directed redraw; at most 2 stuck specs a batch).
8. **Name-it pre-screen**, once the gates pass. The item's draft synonym list must be in `items.json` first (D7: a
   synonym sits in one list only, and no shared class word such as "cell", "person" or "box"). Start a fresh-context
   subagent and give it nothing but the round's name-it render and this prompt. The record names the render
   (`nameItRender` on each round). Give the helper a copy of the PNG and no file tools: the records name each render,
   so a helper that can search the repository could find the shape's name.

   > The image shows one small icon three times, at 24, 32 and 64 pixels, left to right. For each size, give up to 3
   > guesses of the object it shows, each under 40 characters, or "don't know". Answer only with JSON:
   > `{"px24": [...], "px32": [...], "px64": [...]}`

   When this session cannot start such a helper, the integrator runs the pre-screen. Make what it needs with
   `node --import tsx scripts/shape-draft.ts --name-it-pack <P> <batch>/<name> ...`: each draft's last-round render
   copied under a neutral name into `outputs/p3-nameit/prescreen-<P>/`, and `outputs/p3-nameit/prescreen-<P>.map.json`
   beside that folder, which maps each file to its shape, its round and its `render`. Never name the drafts yourself.
   Never give it the name, label, spec, brief or any other file. Save its answer, add `"render": "<the round's nameItRender>"`,
   and run `--name-it <file>`; it refuses guesses of any render but the last round's. A guess that names a library
   icon or an approved spec is kept as a collision candidate for the motif check.
   The tool scores a hit only when a whole 64 px guess equals a synonym after folding (D7). A longer guess that names
   the object ("syringe with blood") is not scored; the integrator rules on it (integrator log, 23 Oct 2026, evening,
   call 3). Do not rule yourself. Record each ruling as given with `--adjudicate <file>`:
   `{render, by, at, source, px, verdict, guesses, head?, rule, note?}`, where `by` is "the integrator" or "the owner"
   (the tool refuses anyone else), `source` cites where the ruling is written: an integrator-log entry by its date
   ("docs/strategy/p3-integrator-log.md, 23 Oct 2026, evening: ..."), or, for the owner, a batch of approvals.json
   ("assets/shapes/approvals.json, batch 1"), `render` is the round's name-it render,
   `guesses` are the guesses the ruling cites, word for word as the pre-screen gave them at `px`, and a hit names its
   `head` noun: the words of the guess that name the object, a synonym on the draft list. The tool refuses a ruling
   that cites a guess the pre-screen did not give, a hit on more than one guess, or a head noun that is not in the
   guess, not on the list, or a shared class word ("molecule", "person"). The ruling, where there is one, decides
   over the exact score. A new pre-screen keeps the one before it, ruling and all, in `earlierNameIt`.
9. **Stage.** `--stage` needs a 64 px hit on the last round and a last round with no blocking gate. The hit is the
   exact score, or a sound ruling of a hit at 64 px; a ruling of a hit at 24 or 32 px does not stage. A new round or a
   new cycle needs a new pre-screen. A miss means another round, or stuck at the cap. The tool and check-shapes score
   the 64 px guesses again against the draft list, so a `hit64` edited by hand never stages; if the list changes after a
   pre-screen, run `--name-it` again with the same answers.

## The model check (the fast track of 29 Oct)

`docs/strategy/p3-fast-track.md` (section 1, item 2) replaces the human blind rounds with a model check, which the
integrator runs on each batch round:

- 5 fresh-context helpers name the batch at 64 px, and 5 others at 32 px. Each sees only that batch's renders, under
  neutral numbers in a shuffled order, and never a label, a spec or a sheet.
- A hit is the item's object as the head noun of a guess. A class word alone never hits. The integrator adjudicates.
- The bar is D7's: 80% pooled at 64 px and 60% at 32 px, and at least 2 of 5 at 64 px for each item.
- A picture under the floor is redrawn once. If it fails again, it is retired and keeps its library icon.

Make the batch's pack for the integrator:

`node --import tsx scripts/shape-draft.ts --model-check-pack <out> <batch>-c<check> <batch>/<name> ...`

`<check>` is which of the batch's model checks this is: `c1` for the first, `c2` for the check of the one redraw that
an item under the floor at `c1` gets. An item under the floor at `c2` is retired, so there is no `c3`. It renders each
draft's last round alone, light, still, on the house background, at 64 and 32 px. The files are named 01.png, 02.png
and so on, in an order shuffled apart for each size. `mapping.json` (which check it is, and each number to its shape
and drawing round) and `synonyms.json` (the items' draft lists) sit beside the two folders, never in them. The tool
refuses a pack folder that is already there, a draft of another batch, a draft that changed after its last round, a
last round with a blocking gate, a round from 29 Oct that is not read, and an item with no draft list. Never name the
renders yourself, and start no helper.

## Redraws

A redraw keeps the shape's name and record (templates use `@<name>`). Open the new cycle on its first round:

- `--open redraw --batch <B>`: the owner's redraw verdict in batch B of `approvals.json`;
- `--open stuck --batch <B>`: the owner's directed redraw of a spec sent as stuck;
- `--open floor --batch R`: a blind-naming round-1 floor failure (once only).

Each cycle cites its own opening: one verdict opens one cycle, and each cycle's batch comes after the batch of the
cycle before it. check-shapes refuses a cycle that nothing of its own opened, a cycle past its cap, a staged record
whose name-it hit is not of its last round, and a registered id whose last round is not the approved spec and art.

## AUTHORING.md

A new "You see | Fix" row needs a dated case of our own: a rejected round or an owner note. Give it the next id, the
case and the date, and cite it from then on.
