# The explainer kit

One engine for every Archie & Anie isometric explainer. A **topic** is ONE world with TWO cuts:

| Cut | File | Frame | Length | For |
|---|---|---|---|---|
| long | `long.ts` | 16:9, 1920×1080 | 4:40-5:20 (QA window) | YouTube: slower and deeper, with chapter cards, YouTube chapters and a recap |
| short | `short.ts` | 9:16, 1080×1920 | 2:00-3:00 (aim 2:00-2:50; 2:00-2:20 fits X too) | Shorts, Reels, TikTok, X, LinkedIn: a tighter story of the same world |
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
  topic.json              slug, topic, sources [{title, url}], post {youtubeTitle, hook, lines, hashtags, tags}
  script.md               chapter-by-chapter, beat-by-beat script; every claim cites a source
```

`tools/build.mjs` bundles `world.ts` + `long.ts` + `short.ts` with this kit into one page (esbuild, one IIFE) and
calls `K.mount(world, {long, short})`. The page contract (like the reels engine): `window.load({cut, palette})`,
`window.render(t)` (a pure function of t), `window.timeline()`, `window.renderSound()`.

## The world (`world.ts`)

```ts
import * as K from '../../kit/src';
const world: K.World = {
  slug: 'my-topic', title: 'How a heat pump moves *heat*', number: '03',
  beats: { site: {...}, compress: {...}, ..., hold: {...} },   // 'hold' = the captionless final hold
  draw: (view, t) => svg,            // paint view.level at view.cam with view.ws (all levels of the world)
  setup: T => { ... },               // optional: integrators / keyframes keyed to this cut's beats (T.beats)
};
export default world;
```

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
  declare a moving region (QA keeps captions off it).
- **Scale jumps** (`kit/src/bubble.ts`): `bubble({src, r1, c, r2, acc, chip, chipOp, chipId, inner})` for a magnifier;
  dives and surfaces are declared on a beat (`enter`, below) and the kit draws them.

## A beat (the reusable building block)

```ts
gearbox: {
  acc: 'structure',                                   // the beat's accent role
  text: 'The gearbox trades that force for speed: its output shaft spins about 100 times faster.',
  short: 'A gearbox trades force for speed: the output spins about 100 times faster.',   // the short cut's words
  shot: () => K.A(cam16x9, cam9x16),                  // the camera, per aspect (K.FR.vertical inside shot() also works)
  enter: { dive: { src, r1: 42, m: 6, c0: [.72, .44] } },   // optional: 'glide' (default) | {dive} | {surface}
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
`K.label(b, id, t, from, to)`, `K.tagItem`, `K.qtyItem`, `K.noteItem`, `K.dimItem`. The caption is drawn by the kit
from `view.cap`: in 16:9 `{anchor, side: 'right' | 'left' | 'up' | 'down', gap | x | y, shift}`, in 9:16 a band
`{anchor, band: 'top' | 'bottom'}` (`K.A(h, v)` picks per aspect; it evaluates both arguments, so never pass it two
drawing calls: use `K.FR.vertical ? draw1() : draw2()` for those). The hand-off payload is drawn by the kit on
`view.pay.pts` (screen points).

Items: `phase: 'reveal'` items come before the caption (from the beat's settle), others after the caption's words
(`at` seconds after them, default 1.4 s + 0.9 s per item). `until: 'read'` (default) fades with the caption,
`'beat'` stays to the beat's end, `'keep'` carries on into the next beat that lists the same id (one continuous item).

## The cuts (`long.ts`, `short.ts`)

```ts
const long: K.CutSpec = { name: 'long', aspect: '16x9', target: [285, 320],
  chapters: [{ title: 'The wind', beats: ['air', 'cube'] }, ..., { title: 'Recap', beats: ['r-wind', ...] }] };
const short: K.CutSpec = { name: 'short', aspect: '9x16', shortText: true, target: [120, 170],
  chapters: [{ title: 'Wind in', beats: ['site', 'air'] }, ...], xDrop: ['shaft'] };
```

A beat reference can override per cut: `{ id: 'lift', text: '...', extra: 1, hand: false, items: ['lift'], push: 0 }`.
The long cut gets chapter cards (one item each: number + title) and its first chapter starts at 0:00 (YouTube). If a
cut comes out under its `target`, the kit adds breathing room (≤ 2 s a beat); over it, `tools/timeline.mjs` warns.

## Pacing: enforced, not left to taste (`kit/src/pacing.ts`, `kit/src/timeline.ts`)

- every text item stays up at least `readTime = max(2.5 s + 0.3 s/word, chars / 12)`;
- no two texts appear within 0.6 s (the scheduler keeps 0.7 s);
- the camera moves (eased in-out) and settles 0.35 s before any text appears; the micro push starts only after the
  beat's last caption-phase text and ends before the reading does; under the title card the world drifts in slowly
  (still when the title appears, at rest before it glides into the header), so the opening is never a frozen frame;
- a reveal gets a 0.6 s breath before the caption; a beat starts only after the previous caption, its hand-off and a
  breath are over;
- the caption types in fast (done within 1.4 s) so the reader, not the caret, sets the pace.

## Text, sizes and safe areas (`kit/src/frame.ts`)

| | 16:9 | 9:16 |
|---|---|---|
| text-safe area | x 96-1824, y 54-950 (5 % margin; bottom 12 % clear for YouTube's captions and controls) | x 54-950, y 231-1497 (top 12 %, bottom 22 %, right 12 % are platform UI) |
| caption body | 28 px Inter | 40 px Inter |
| minimum text | 18 px | 26 px |

The header (chapter label, the question, the progress line) sits on a soft scrim of the page colour, so geometry may
rise under it and fade; keep subjects, labels and captions in the world region below it (`FR.world`).

Fonts (OFL, `fonts/` with their licences): Instrument Serif (headlines), IBM Plex Mono (labels, quantities), Inter
(captions). The subsets are latin: `→` and `≈` are drawn as paths in mono text only; QA fails on any other glyph
outside the subset.

## Sound

`kit/sound/story-synth.ts` is the product's synthesized story sound (a verbatim copy, `SOUND_SOURCE=synth`): cues from
the timeline (arrive, a tick per typed word, depart / land for hand-offs, complete on the hold). `kit/sound/bed.ts` is
the kit's own music bed: a chord progression and texture per section, ducked under the cues. No samples, never the
Envato sprite, never downloaded music. `tools/mix.mjs` normalises to -14 LUFS.

## Tools

`tools/timeline.mjs` (times without rendering), `tools/stills.mjs` (PNG stills: `--times`, `--beats`, `--every`),
`tools/qa.mjs --static <slug>` (pacing + layout QA), `tools/make.mjs` (everything), `tools/selftest.mjs`. See
`DAILY.md` for the full day.
