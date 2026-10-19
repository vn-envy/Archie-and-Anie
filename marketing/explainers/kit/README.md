# The explainer kit

One engine for every Archie & Anie isometric explainer. A **topic** is ONE world with TWO cuts:

| Cut | File | Frame | Length | For |
|---|---|---|---|---|
| long | `long.ts` | 16:9, 1920×1080 | 4:40-5:20 | YouTube: SLOWER and deeper (pace profile `long`), with chapter cards, YouTube chapters and a recap that reopens each part |
| short | `short.ts` | 9:16, 1080×1920 | 2:00-2:50 (2:00-2:20 fits X too) | Shorts, Reels, TikTok, X, LinkedIn: a tighter story of the same world (profile `short`) |
| x | (derived) | 9:16 | ≤ 2:20 | X without Premium: the short cut minus its `xDrop` beats, made only when the short is over 2:20 |

Read this file, then the two examples (`examples/wind-turbine/`, `examples/satellite-comms/`), then `DAILY.md`.
The design language is the explainer grammar: one world, opened in place; one live phenomenon per beat; the fixed
drawing vocabulary for invisible things; live captions with straight leaders. Everything is drawn with isogen
(`assets/isometry/source/isogen.js`, loaded unmodified) and the primitives here; never paste icons from the icon
archive into a video (its redistribution licence is not documented, LIC-5).

## A topic folder

```
topics/<slug>/            (examples/<slug>/ for the kit's examples)
  world.ts                the world: geometry, draw(), the beat library, setup() for physics keyed to the beats
  long.ts                 the long cut: chapters of beat ids
  short.ts                the short cut: chapters of beat ids, shortText, xDrop
  topic.json              slug, topic, sources [{title, url}], post {youtubeTitle, shortsTitle, hook, lines, hashtags,
                          tags}, optionally windows (a founder-decided length for this topic, below) and palette
                          {needsColour, why} (its captions name colours: colour palettes only, DAILY.md step 4)
  script.md               chapter-by-chapter, beat-by-beat script; every claim cites a source
```

`tools/build.mjs` bundles `world.ts` + `long.ts` + `short.ts` with this kit into one page (esbuild, one IIFE) and
calls `K.mount(world, {long, short})`. The page contract (like the reels engine): `window.load({cut, palette})`,
`window.render(t)` (a pure function of t), `window.timeline()`, `window.renderSound()`.

## The world (`world.ts`)

```ts
import * as K from '../../kit/src';
const world: K.World = {
  slug: 'my-topic', title: 'How a heat pump moves *heat*',     // number: '07' only if the founder numbers the series
  beats: { site: {...}, compress: {...}, ..., hold: {...} },   // 'hold' = the captionless final hold
  draw: (view, t) => svg,            // paint view.level at view.cam with view.ws (all levels of the world)
  setup: T => { ... },               // optional: integrators / keyframes keyed to this cut's beats (T.beats)
};
export default world;
```

`number` is optional: the title card's eyebrow then reads `HOW IT WORKS · NN`. Leave it out (`HOW IT WORKS`) unless the
founder numbers the published series: the examples' 01 and 02 are never published, so a daily topic that copies a
number makes viewers look for episodes that do not exist.

- **Geometry** is authored in metres in world (u, v, w) and emitted with `K.em(shapes, cam, role, state)`. Roles:
  `structure`, `ground`, `water`, `air`, `power`, `signal`; states `normal`, `lit`. **Never write a hex colour in a
  topic**: use `K.col(role, token)` (`face mid shade stroke detail ink hot go`, and `body` + `glint` for a solid
  body such as a planet and its highlight), `K.live(role)` (the live phenomenon), `K.accent(role)` (rims, leaders),
  `K.page()` (`bg ink muted surface track`). The same build renders in all eight palettes of `palettes.json`; mono
  palettes keep every distinction by form (dashed vs solid, arcs vs lines).
- **Primitives** (`kit/src/iso.ts`): isogen `box cyl poly line ring prism plateW onU/onV/onW`, plus `cylAxis` (any
  axis), `extrude`, `lathe`, `union`/`puff` (clouds), `convex`/`ellipsoidPts` (smooth solids), `visibleArc` (front
  half of a band), `tube`, `plate3` (thin plate in any plane), `boxQ` (oriented box), `frustum` (towers), `ghost`,
  `glass`, `loft` (twisted blades), `stage` (the terrain slab with strata). New shapes: compose these; rebuild rotating
  parts from their angle every frame (never a screen rotate).
- **Phenomena** (`kit/src/phen.ts`), one drawing per invisible thing: `stream` (air/fluid comets), `arcArrow`
  (rotation sense), `current` (dashed, source → load), `conductor`, `fieldLoop`, `waveArcs` + `cone` (directed radio
  beam), `rings` (broadcast), `rays` (light), `heat`, `particles`, `force`, `pulse`, and `moving(kind, cam, pts)` to
  declare a moving region (QA keeps captions off it), and `action(kind, cam, pts)` for the beat's ACTION (the subject
  itself moving: a vehicle driving, hopping, rolling): QA wants no label, plate or note to arrive while it runs or in
  the second before it starts, so show the plates first and let the action play (claim chips and tags are exempt).
  `keepClear(kind, screenPts)` marks a box no text may cover: register every force arrow's head with it. Each live
  drawing registers a **mark** with the colour it is
  drawn on (`on:`, default the page); QA wants 3:1 in every palette (WCAG 1.4.11). Over a body (a planet, a cable's
  fill) pass `on:` and the kit picks a role colour that keeps 3:1 (`K.markOn(role, on)`); for your own drawings call
  `K.mark(kind, colour, op, on)`.
- **Scale jumps** (`kit/src/bubble.ts`): `bubble({src, r1, c, r2, acc, chip, chipOp, chipId, inner})` for a magnifier;
  dives and surfaces are declared on a beat (`enter`, below) and the kit draws them. The bubble's zoom cone (the source
  circle and its two tangents) registers as a leader (`cone:<chip id>`), so QA fails it through any label, plate or chip,
  the bubble's own rim chip included (`chipA`: put it where no tangent meets the rim)
  (the caption and the payload are drawn above every layer; the cone may pass behind them): keep plates off the cone. With `cone: 'apart'` the bubble leaves the cone out and the scene draws `bubbleCone(same args)` in its
  `over` layer before its plates, so a cone never strikes through a text even where it passes near one.

## A beat (the reusable building block)

```ts
gearbox: {
  acc: 'structure',                                   // the beat's accent role
  text: 'The gearbox trades that force for speed: its output shaft spins about 100 times faster.',
  short: 'A gearbox trades force for speed: the output spins about 100 times faster.',   // the short cut's words
  shot: () => K.A(cam16x9, cam9x16),                  // the camera, per aspect (K.FR.vertical inside shot() also works)
  enter: { dive: { src, r1: 42, m: 6, c0: [.72, .44] } },   // optional: 'glide' (default) | {dive} | {surface}
  holdCam: true,                                      // optional: stay on the previous beat's last camera (no move)
  reveal: 1.0,                                        // optional: seconds of reveal (bubble, cut, explode) + a breath
  items: [{ id: 'g97', text: 'GEARBOX 1 : 97', at: 1.4 }],  // labels / chips / notes, scheduled by the kit
  hand: { text: '11.75 → 1 140 rpm' },               // optional: the quantity handed to the next beat
  view: (b, t) => ({ level: 'L2', cam: b.cam(t), ws: {...}, over, pay: { pts }, cap: K.A(capH(...), capV(...)) }),
}
```

The **Clock** `b` gives every time the kit computed: `b.a`, `b.moveEnd`, `b.settleEnd` (camera at rest),
`b.revealStart`, `b.textAt` (caption words appear), `b.readEnd` (reading time over), `b.capOut`, `b.handA`, `b.b`,
`b.at(id)` (an item's time), and helpers: `b.live(t)` (0 → 1 after the camera settles), `b.reveal(t)`,
`b.unreveal(t)`, `b.op(id, t)` (an item's opacity), `b.handK(t)`, `b.capUp(t)`, `b.cam(t)`, `b.s(q, t)`.
**Key every animation to these times**, never to hand-picked seconds: the cause starts at `b.settleEnd` (or just
before an item), its name appears with the item.

Draw items with the Clock-aware helpers so the words on screen are the words that were timed:
`K.label(b, id, t, from, to)`, `K.tagItem`, `K.qtyItem`, `K.noteItem`, `K.dimItem`. A label's hairline (and the
caption's leader) is registered with its owner: QA fails a leader that runs through any other text, one that ends away
from its own plate (`leader-reaches-text`: `K.label` aims the hairline at the plate where the safe-area clamp put it),
a stub under 30 px or one whose anchor lies under its own plate (`leader-length`: the plate sits on its subject), in 9:16 one that starts under the platform UI
(`subject-in-ui`: the subject is under the buttons or the captions), and a caption leader's end dot within 16 px of a
chip or tag (`port-clear`: it reads as the leader running into it). A leader withdrawing from a subject that has left
(`lead` < 1) is exempt from `leader-length` and `subject-in-ui` (it no longer names a point). Stack plates in
the screen order of their parts, and where a lower plate's leader would have to cross the plates above it (a stack under
the subject on a phone), use a list of plates with the parts lit instead. `K.label` upper-cases its plate: for a unit
(kg, psi) draw `K.hair(from, to, op, id)` and a `K.qtyItem`, which keeps the case. `holdCam` on a closing beat (a notice,
the final hold) keeps the last picture instead of gliding back to a wide shot: it saves the move and the settle. The caption is drawn by the kit
from `view.cap`: in 16:9 `{anchor, side: 'right' | 'left' | 'up' | 'down', gap | x | y, shift}`, in 9:16 a band
`{anchor, band: 'top' | 'bottom'}` (`K.A(h, v)` picks per aspect; it evaluates both arguments, so never pass it two
drawing calls: use `K.FR.vertical ? draw1() : draw2()` for those). When the leader's subject moves away from the
anchor (a car that drives off), set `lead` (1 to 0) over the move: the leader withdraws into the plate's port and the
plate stays put, so a leader never points at the empty spot the subject has left. The hand-off payload is drawn by the kit on
`view.pay.pts` (screen points).

Items: `phase: 'reveal'` items come before the caption (from the beat's settle, as the phenomenon draws), others after
the caption: never before it is fully typed + `itemDelay` (1 s), one at a time (`itemGap`: 1.5 s long, 1.2 s short);
`at` is only an earliest offset from the caption's words. Every label's characters count toward the beat's reading
load, so a beat with many labels is held longer: keep two or three. `until: 'read'` (default) fades with the caption,
`'beat'` stays to the beat's end, `'keep'` carries on into the next beat that lists the same id (one continuous item).
Notes (`K.note`, `K.noteItem`, a dimension's label) sit on a knockout of the page colour, so a line behind them never
strikes through the number. A caption's leader leaves with its plate (no port dot is left in the sky), and a dive's
outlines are clipped below the header.

## The cuts (`long.ts`, `short.ts`)

```ts
const long: K.CutSpec = { name: 'long', aspect: '16x9',
  chapters: [{ title: 'The wind', beats: ['air', 'cube'] }, ..., { title: 'Recap', beats: ['r-wind', ...] }] };
const short: K.CutSpec = { name: 'short', aspect: '9x16', shortText: true,
  chapters: [{ title: 'Wind in', beats: ['site', 'air'] }, ...], xDrop: ['shaft'] };
```

A cut may carry its own title-card **headline** (`headline: "It hung upside down. Here's the *physics.*"`, one
*payoff* word): the short cut's hook in place of the world's title. It is held for its full reading time (it leaves
the screen), then it fades while the world's title fades into the header, which counts as a text of its own. Without
a headline (both examples) the world's title glides into the header as before.

A beat reference can override per cut: `{ id: 'lift', text: '...', extra: 1, hand: false, items: ['lift'], push: 0 }`.
The long cut gets chapter cards (one item each: number + title) and its first chapter starts at 0:00 (YouTube). The
windows are the house windows, stated once (`kit/src/pacing.ts` `WINDOWS`, the same numbers in `tools/lib.mjs`):
long 280-320 s, short 120-170 s, X trim <= 140 s. Under its window the kit adds breathing room (<= 2 s a beat); over
it, QA fails: drop a beat or tighten the words, never speed up. Only the founder can set another length, for one
topic: `topic.json` `windows` = `{"long": {"range": [360, 420], "decidedBy": "founder", "date": "2026-10-16",
"reason": "..."}}` (long and short only, within what the platforms take; the X trim's 2:20 never). `tools/lib.mjs`
`windowsFor` checks the record, `build.mjs` hands the range to the page (`pacing.ts` `windowOf`), QA, the selftest,
`run.json` and the ledger entry read it from there and say where the window came from; every other topic keeps the
house windows. Recap beats should each reopen their part (their own
`shot`, a dive into the part's level): a static recap of a wide shot is padding.

## Pacing: enforced, not left to taste (`kit/src/pacing.ts`, `kit/src/timeline.ts`)

Each cut has a pace profile; the long cut is the slower one (the founder's request):

| | long (16:9) | short (9:16) |
|---|---|---|
| reading, counted from fully shown | 3.0 s + 0.35 s/word, <= 10 chars/s | 2.5 s + 0.3 s/word, <= 12 chars/s |
| caption typing | done within 1.8 s | done within 1.4 s |
| labels after the caption | >= 1 s after it is typed, 1.5 s apart | >= 1 s after it is typed, 1.2 s apart |
| camera | glide 2.0 s, dive 2.5 s; any scale change over 1.5x >= 2.5 s; a far glide <= 1 000 px/s on average (up to 3.2 s); settle 0.6 s | glide 1.2 s, dive 1.6 s; over 2x >= 1.6 s; <= 1 500 px/s (up to 2 s); settle 0.35 s |
| breath after a reveal / after a caption | 1.2 s / 1.0 s | 0.6 s / 0.5 s |
| the title | its full reading time, then it glides into the header | 2.2 s (the hook), then the header; the world at full strength from 1 s, the first caption by about 4 s |
| the captionless final hold (after the camera settles), then the end card | 4 s | 1.2 s (a long silent tail costs a Short its viewers; a `holdCam` hold skips the glide too) |

- a caption is held for typing + `readTime(text)`; a label for `readTime(label)` from its appearance; a beat's whole
  reading load (caption, labels, chips, chapter label: characters / time from its first text to the end of its
  reading hold) is at most maxCps;
- no two texts appear within 0.6 s (the scheduler keeps 0.7 s);
- the camera moves (eased in-out) and settles before any text appears; the micro push starts only after the
  beat's last caption-phase text and ends before the reading does; under the title card the world drifts in slowly;
- a beat starts only after the previous caption, its hand-off and a breath are over;
- one new thing at a time: a label, plate, note, claim chip or tag never arrives while the beat's declared action runs,
  or in the second before it starts (`K.action`; reveal-phase items, which come before the caption, are exempt): read
  first, then watch;
- QA checks the long cut against the short: seconds per caption character at least 1.15x (`long-slower`).

## Text, sizes and safe areas (`kit/src/frame.ts`)

| | 16:9 | 9:16 |
|---|---|---|
| text-safe area | x 96-1824, y 54-950 (5 % margin; bottom 12 % clear for YouTube's captions and controls) | x 54-950, y 231-1497 (top 12 %, bottom 22 %, right 12 % are platform UI) |
| caption body | 34 px Inter (a 710 px plate: leave it room) | 40 px Inter |
| labels / tags, notes | 29 px / 24-26 px | 34 px / 26 px |
| minimum text | 22 px | 26 px |

The header (chapter label, the question, the progress line) sits on a soft scrim of the page colour, so geometry may
rise under it and fade; keep subjects, labels and captions in the world region below it (`FR.world`).

Fonts (OFL, `fonts/` with their licences): Instrument Serif (headlines), IBM Plex Mono (labels, quantities), Inter
(captions). The subsets are latin: `→` and `≈` are drawn as paths in mono text only; QA fails on any other glyph
outside the subset. Narrated languages add Noto Sans Devanagari, Bengali and Telugu (400, each its script subset plus
its own Latin subset; 49, 43 and 35 KB): Indic captions are set at 14.5 caption units (45 px on 9:16, 38 px on 16:9;
their vowel signs, nukta and halant conjuncts are the smallest marks on screen) with a 1.65 em line pitch, QA holds
Indic text to 1.3 x the frame's minimum size, an Indic headline's payoff word is set in colour (no italics exist; in
mono palettes a heavier stroke), and labels, chips and quantities stay English.

## Voice: narrated languages (Hindi first)

A cut can be rendered **narrated** in hi, bn or te: `window.load({cut, palette, lang, voice})`, where `voice` is the
narration `tools/voice.mjs` builds from STORED clips (`{lang, title, headline, beats: {id: {text, sentences: [{text,
dur, hash}]}}}`); the page never calls anything. A beat's `say` is what the narrator reads: in v1 it is the caption
itself (the default), so each spoken sentence is a caption sentence.

- **Timing, narration first** (`timeline.ts`): the caption's first sentence appears with its voice; each next one
  after the previous clip and a pause (`VOICE_PACE`: 0.35 s short, 0.45 s long), never within 0.7 s of another text;
  onsets sit on frames. `readEnd` = max(the caption's reading time as if typed, each sentence's reading time from its
  own onset, the voice's end + a tail pad of 0.6 / 0.8 s), then the beat's `extra` and the fit's breathing room on top,
  so a voice-bound beat grows like any other. Labels wait for the last sentence. With voice off, every number is as
  before (`tools/identity.mjs` proves timelines and frames byte-identical).
- **Captions**: no typewriter under speech; each sentence starts on its own line(s), wrapped balanced (a clause break
  when both halves fit: after a comma, colon or semicolon, or in Hindi before a conjunction that opens a clause,
  और या लेकिन कि तो जब), in a plate laid out for all of them, so nothing reflows. Hindi lines break between units
  (`text.ts` `lineUnits`): a postposition, particle or auxiliary (का की के को ने से में पर तक ही भी है था) or a
  compound verb's light verb (किया दिया लिया गया रहा सकता) never starts a line, and a genitive, a conjunction or एक
  never ends one, so "कार के नीचे", "सीधा किया" and "एक छलांग" stay whole. A plate's height is set by the topic's
  layout as much as by the words: keep each Indic sentence to the lines its English needs (QA's overlap check fails
  a plate that grows into a chip). Wherever typing remains (English, a
  captions-only render, payloads) it counts grapheme clusters (`graphemes()`, Intl.Segmenter), never UTF-16 units.
- **Sound**: no tick cue under speech; the bed ducks to `VOICE_DUCK` (about -8 dB) under each sentence; the mix
  (`tools/mix.mjs`) puts each clip at -20 LUFS on its onset, the cues and the bed 9 LU under the voice, then -15 LUFS.
- **The voice, as the real spike measured it** (16 Oct 2026, `docs/strategy/indic-voiceovers-spike-2026-10-16.md` on
  the strategy branch): bulbul:v3, speaker shubh, pace 0.9, temperature 0.6, 48 kHz WAV, every parameter sent, no
  pitch or loudness (`voice-lib.mjs` `TTS`). Each take is trimmed of its own silence and gets the kit's lead-in and
  tail (20 ms and 150 ms, padded where the take had less: v4 Flash starts speaking in its first 10 ms); durations
  are decoded samples, never the Ogg container's (6.5 ms long). The same request never gives the same audio, so the
  stored clip is the source of truth. What the voice is given: the glossary's spoken forms, then the kit's
  per-language dictionary `pronunciation.json` (Telugu's dropped "g", "Skirts", units). Translation: the session
  writes it with the glossary (engine `file`) or Mayura does; never Sarvam-Translate caption by caption (science
  errors in all three languages). The mock (`tools/sarvam-mock.mjs`) speaks at the measured rates (hi shubh 15.4
  code points a second at pace 0.9), so a dry run is timed like a real one.
- **Windows per language** (`pacing.ts` `LANG_WINDOWS` = `tools/lib.mjs`): short 2:00-2:55, long 4:40-5:35, X 2:20.
  A founder's topic window (`topic.json` `windows`) is a decision about the topic's cut and holds for every language
  of that topic (`windowOf(cut, lang)` in the page, `windowsFor(topic, lang)` in the tools).
- **Headlines**: the world's title and, when the cut has one, its own title-card headline (`CutSpec.headline`, the
  short cut's hook) are on screen, so both come from the translation (`title`, `headlines.<cut>`); a narrated load
  refuses a cut whose headline has no translation, and the approval covers both.

The tools: `tools/voice.mjs` (translate, review, approve, synth, status), `tools/voice-lib.mjs` (the Sarvam client,
the checks, the clip store), `tools/sarvam-mock.mjs` (the local mock), `tools/fonts.mjs` (character maps and HarfBuzz
shaping), `tools/subs.mjs` (SRT/VTT), and `make.mjs --lang hi [--dry]`. DAILY.md section 11 is the procedure (voice is
off by default: a narrated cut only after the founder signs its text off).

## Round parts and pipes: the Anatomy lathe and tube, vendored (19 Oct 2026)

`kit/vendor/anatomy/` holds three files copied unmodified from the Anatomy skill (MIT; `NOTICE.md` and `LICENSE`
beside them): `lathe.mjs` (turned parts along any axis, smoothly shaded from a monotone profile curve, with ribs, bolt
circles and seams that fade or end on an edge), `tube.mjs` (pipes and cables as depth-sortable chunks with gaps under
collars and rings for a braid) and the `iso-kit.mjs` core they import. `kit/src/anatomy.ts` plugs them in: their
camera at azimuth 45°, elevation atan(1/√2) and scale k × 0.968246 reproduces isogen's projection to 1e-13 px (the
selftest proves it every run), so `K.anatProj(cam)` makes them draw straight into a frame, and `K.anatSolid`,
`K.anatTubes`, `K.anatLine`, `K.anatSeam`, `K.anatFaded` and `K.anatDots` colour their paths from the palette ramp of
a role and state (top in `face`, four side tones from `shade` to `mid`, a tube body one tone under its lit side,
outlines in `stroke` at the house width; `lit` lights the top as it lights a box face). Each solid and tube chunk
counts toward the `parts` floor.

**Units.** The modules work in the skill's units, about a pixel of the real thing, and carry sizes in them (chunks
overlap by 0.5, resample every 2.2, break every 30, bends of 2.6 radii): `ANAT_UNIT` = 100 of them to one of our
metres, so they read as centimetres. `K.anatFrame(origin, axis)` and `K.anatRoute(points)` take metres and scale;
profiles, radii, `s` positions and gaps are written in centimetres; `K.anatDepth(q)` turns a skill-unit point (a
tube chunk's `mid`) back into our metre depth, so a chunk sorts with everything else. Use the memoised builders
(`K.anatSolidOf`, `K.anatDisc`, `K.anatSphere`, `K.anatBandsOf`, `K.anatTubePieces`): a smooth body costs 8-30 ms
and a braided tube 270 ms a call, and a frame at rest repeats the call.

Use them for anything round or routed: an engine, a tank with a domed top, a valve, a flange, a pipe between two
ports, a cable in a lane with clamps. The recipe (a probe that rendered in both palettes, 19 Oct 2026; sizes in cm):

```ts
const L = K.LATHE, T = K.TUBE, P = K.anatProj(c);                             // c: this frame's Cam
const F = K.anatFrame([-3.6, 0, .95], [1, 0, 0]);                             // a lathe frame: origin in metres, axis
const motor = K.anatSolidOf([[0, 95], [30, 95], [30, 72], [230, 72], [230, 55], [255, 50, 1], [280, 36, 1], [305, 16], [390, 13]], F, P);
s += K.anatSolid(motor, 'structure', lit ? 'lit' : 'normal', { inner: K.anatSeam(F, 30, 72, P, 'structure') });  // profile [s, r, smooth?]: steps make creases, smooth knots a dome; a seam under the outline
s += K.anatFaded(L.ribsOf(F, 50, 215, 72, 14, P, { fade: [.1, .55], seams: true }) as any, 'structure', 'lo');  // ribs that fade toward the limb, ending on two seam arcs
s += K.anatDots(L.dotsOf(F, 12, 82, 8, P, { fade: [.04, .42] }), 'structure', { r: 2.2 });                        // a bolt circle on the flange
s += K.anatSolid(K.anatDisc(0, 25, 30, K.anatFrame([-2, 0, 1.67], [0, 0, 1]), P), 'structure');                 // a boss (a short disc along the outward normal)
const route = L.fillet(K.anatRoute([[-2, 0, 1.92], [-2, 0, 3.2], [2.4, -1, 3.2], [2.4, -1, 2.62]]), 45, 7, { P, tube: 14 });   // legs between real ports, then bends
const at = L.pathLength(route) * .52;                                                                              // a band clamp half way: gap the pipe under it
s += K.anatTubes(K.anatTubePieces(route, 14, P, { gaps: [[at - 12, at + 12]] }), 'power');
s += K.anatSolid(K.anatDisc(-12, 12, 20, L.frameAlong(L.pointAlong(route, at), L.tangentAlong(route, at)), P), 'structure');
s += K.anatSolid(K.anatDisc(0, 10, 30, L.frameAlong(route[0], L.tangentAlong(route, 0)), P), 'power');            // a flange on each end
```

Sort these parts with everything else: a lathe body by `K.depth` of its centre in metres, a tube chunk by
`K.anatDepth(piece.mid)`, and draw a route as separate chunks when something of the world passes between them
(`anatTubes` sorts a whole route far to near as one object). A pipe is never drawn through anything: it leaves a
port along the port's normal, keeps about 1.5 radii clear of everything but its own connection, and ends on a flange
or a terminal: the rules of `references/craft.md` section 8 in the skill.

## What the Anatomy skill taught the kit (19 Oct 2026)

Anatomy (a Claude Code skill by Ryan, @wheresryan22, 9 Oct 2026, MIT; skills.wheresryan.sh/anatomy) draws a live
isometric machine for an idea. Its rules were read against this kit and four of them were taken in:

- **The object is the explanation.** Invent a real machine whose mechanism maps one to one onto the idea; no boxes,
  arrows or labelled slabs standing for it. The two failure modes are too abstract and too flat; the cure for both is
  many small, purposeful parts. DAILY.md step 3 now asks for a parts list of at least 40 before any geometry, grouped
  as base, structure, mechanism, controls and the one lit subject, each sitting on another.
- **Density is checked.** `em()` counts the solids it emits (filled isogen shapes, lines excluded) into `REG.parts`,
  `window.render(t)` reports it, and `qa.mjs --static` fails a cut whose world shows fewer than `PARTS_MIN` (40) solids
  while a caption is up (`parts`, QA v3). Measured on 19 Oct 2026: the examples and upside-down-car show 80-200 solids
  in their close shots (wind-turbine's wide shots 19, satellite-comms' globe beats 7); mars-transfer, orionid-meteors
  and telescope-focus showed 0, 3 and 7. Published days and the two examples are held to the version they shipped
  under (HELD, never re-rendered); every new render meets the floor.
- **Truth first.** The numbers and the behaviour live in one pure model the motion, the labels and the readouts all
  read from, so none can disagree (this kit already keyed every number to the model; the runbook now says so).
- **Verify at 4x.** `tools/crops.mjs` renders a 480x270 window around every caption anchor and label anchor at four
  times the pixel density (and a sheet of them): zoomed in, every region should still have something true to find.
  The frame review reads them.

Not taken: its ban on leader lines (this kit's captions and labels are led to their subjects by design, and QA holds
every leader to its subject and its plate), its interactive idle tour and keyboard (a video has no pointer), and its
WebGL and 3D layers.

## Sound

`kit/sound/story-synth.ts` is the product's synthesized story sound (a verbatim copy, `SOUND_SOURCE=synth`): cues from
the timeline (arrive, a tick per typed word, depart / land for hand-offs, complete on the hold). `kit/sound/bed.ts` is
the kit's own music bed: a chord progression, level and texture per chapter, a soft decaying bass note on chord
changes only (82-165 Hz, never a held sub-bass sine), a 75 Hz high-pass, and rests (pads out, plucks only) under
chapter cards and in one beat of most chapters; ducked under the cues. No samples, never the Envato sprite, never
downloaded music. `tools/mix.mjs` normalises to -14 LUFS and measures the balance; QA fails a bed with more than 35 %
of its energy at 20-120 Hz or an RMS range (p5-p95) under 6 dB.

## Tools

`tools/sync.mjs` (step 0: the ledger and topics of earlier days from every branch), `tools/timeline.mjs` (times
without rendering), `tools/stills.mjs` (PNG stills: `--times`, `--beats`, `--every` with `--from` / `--to` in seconds
or m:ss), `tools/qa.mjs --static <slug>` (pacing + layout QA of both cuts and long-slower-than-short; a published
topic is held to its day's QA version, `--current` to today's),
`tools/rules.mjs` (the topic paperwork: sources, trend, post copy, kit-only imports), `tools/make.mjs` (everything),
`tools/post.mjs` (the copy; `--check` checks a hand-edited post.md as written; optional `post` fields for a topic
that names a brand: `disclaimer` (description, suggested pinned comment, every vertical caption), `disclaimerShort`
(the X post), `pinned`, `sourcesLine` (the sources by publisher), `hashtagsX`, `youtubeTitleAlt`, `notes`; a narrated
language prints its translated copy and keeps the English legal line beside it), `tools/encode.mjs --shrink` (a
smaller copy of a delivered MP4), `tools/deliver.mjs` (DAILY.md step 7: the day's MP4s, sheets, `post-copy.md` and
`chapters.txt` copied to the session's scratchpad, their paths printed for SendUserFile), `tools/subs.mjs` (SRT/VTT of a cut), `tools/voice.mjs` (the narrated languages),
`tools/identity.mjs` (dump and compare timeline + frame hashes between two kit versions), `tools/selftest.mjs`
(`--voice`: only the voice step, against the mock). See `DAILY.md` for the full day.

**QA versions and published topics.** `tools/qa.mjs` `QA_VERSION` counts the QA rule sets (`QA_HISTORY` says what
each added, `QA_SINCE` which version added each newer check). `make.mjs` records the version a run is made under in
`run.json` and `ledger.mjs add` records it on the day (`ledger.json` `qaVersion`). A published topic is checked against
the version it shipped with: a check added later still runs and is printed as HELD, but does not fail it, and the
topic is never re-rendered to pass it (its files went out as they are; the kit has moved on since, so a re-render
would not even be the same picture: upside-down-car's Short would now run 2:17.1, not the 2:18.9 that shipped, after
the kit's shorter Short tail). The 2026-10-16 day (upside-down-car) shipped under v1 and holds v2's leader
checks (a `gap` hairline, the `pressure` caption's 22 px leader, the 9:16 `copv9` tank label); northern-lights
(2026-10-17) shipped under v2. Any new render, a new day or a narrated cut of an old topic, meets the current version.
Add a check that an earlier day could fail: bump `QA_VERSION`, list the check in `QA_SINCE` and say what it adds in
`QA_HISTORY`.
