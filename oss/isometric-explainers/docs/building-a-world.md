# Building a world

A topic is one **world** (`topics/<slug>/world.ts`) and two **cuts** (`long.ts`, `short.ts`) that pick its beats. The
kit times everything from the words, renders the same world in both aspects and every palette, and QA checks the
result. This page is how to use it well; `docs/api.md` lists every kit function with its signature (start with its
"Start here" section), and `kit/README.md` has the longer design notes.

```
explainer new <slug> "How a heat pump moves *heat*"   # the *word* in the title is set in italics on the title card
```

`new` writes a skeleton that already renders: `world.ts` (a placeholder box on a stage tile, two beats and a recap),
`long.ts`, `short.ts`, `topic.json` and `script.md`. Replace the placeholder with your machine.

Topics import the kit as `import * as K from 'isometric-explainers/kit'` (the build resolves it to `kit/src`; the
examples inside this package use the relative path `../../kit/src`, which also works).

**Where topics live.** By default `topics/` and `out/` sit in the skill folder. To keep your work elsewhere (your own
repository, a shared drive), set `EXPLAINER_HOME=/path/to/workspace`: topics go in `$EXPLAINER_HOME/topics/`, runs in
`$EXPLAINER_HOME/out/`, and an optional `$EXPLAINER_HOME/brand.json` is used if `EXPLAINER_BRAND` is not set. The
commands still run from the skill folder.

## The explainer grammar

- **One world, opened in place.** The whole video is one scene: a machine on a tile, a planet and its orbit, a town under
  a sky. Beats move the camera, open a cutaway, dive into a bubble, or run time: they never cut to another scene.
- **One beat, one idea.** Each beat has one caption (at most 22 plain words), one lit subject and one live phenomenon
  (air flowing, a current, heat, a force). Labels name parts *as they act*.
- **Read, then watch.** Text arrives only when the camera is still; labels come one at a time after the caption has
  typed; a beat's action (a part moving) starts after its label. The kit enforces this; QA checks it.
- **A fixed vocabulary for invisible things.** Streams of dots for flows, dashed arrows for light, wavy arrows for heat,
  straight arrows for forces and velocities, rings for broadcast, a glow for the lit part. Reuse it so viewers learn it.
- **Honest drawing.** Real proportions where you can; where you cannot (a planet next to a spacecraft), keep a
  `SCHEMATIC · NOT TO SCALE` tag on screen. Gauges show trends, not invented numbers.

## The files

| File | What it holds |
|---|---|
| `world.ts` | Geometry (in metres, or schematic units), `draw(view, t)`, the beat library (`beats: { id: { text, short?, shot, items, view } }`), `setup(T)` for anything keyed to the cut's beats |
| `long.ts` | `chapters: [{ title, beats: [...] }]` (5-7 chapters, then a `Recap` chapter of 3-4 recap beats) |
| `short.ts` | The short's chapters (the hook and the 4-6 most important ideas), `shortText: true`, `xDrop: []` (beats to drop for X's 2:20 limit if the short runs longer) |
| `topic.json` | `trend` (what, where, when seen), `sources` (at least 3, `{title: "Publisher, title", url}`), `post` (titles, hook, lines, hashtags, tags, sourcesLine), optional `palette` and `windows` |
| `script.md` | The script table with a source for every claim (see `docs/research-and-script.md`) |

## A beat

```ts
falls: {
  acc: 'air',                                   // the accent role for this beat's caption plate and labels
  text: 'Engines off, it falls tail first. Lower down the air is thicker, so at the same speed it meets more drag.',
  short: 'Engines off, it falls tail first, and thicker air pushes back harder.',   // optional tighter short caption
  shot: C.wide,                                 // the camera (a function returning a Cam per aspect)
  items: [NTS, { id: 'dg', text: 'DRAG', at: 1.2 }, { id: 'wt', text: 'WEIGHT', at: 2.6 }],   // labels, in order
  view: (b, t) => {                             // what to draw at time t of this beat (b is its Clock)
    const c = b.cam(t), f = frameAt(t);
    return { level: 'L1', cam: c, ws: { drag: 1, weight: 1 },
      over: K.label(b, 'dg', t, P(c, dragArrowMid(f)), A([900, 260], [880, 1220]), 'end') + ...,
      cap: A(K.capH(P(c, at(13, 6)), 'right', { x: 1180 }), K.capV(P(c, at(3, 20)), 'top')) };
  },
},
```

- `b.a`, `b.textAt`, `b.settleEnd`, `b.readEnd`, `b.b` are the beat's start, caption time, camera settle, end of reading
  and end. Key motion to them: the cause starts after `settleEnd`, a part moves after its label (`b.at(id)`).
- `K.A(h, v)` picks the 16:9 value or the 9:16 value. Frame every beat twice.
- `cap` places the caption: `K.capH(anchor, side, { gap | x | y })` beside a still anchor in 16:9, `K.capV(anchor,
  'top' | 'bottom')` as a band in 9:16 with its leader dropping to the anchor. `K.label(b, id, t, from, to, anchor)`
  draws item `id`'s label on a hairline from the part to the plate; it appears at the item's `at` time.
- **Poses.** Keep a `pose(t)` function (what is where, at what angle) and derive everything from it: the drawing, the
  label anchors and the motion. Make each beat's last pose equal the next beat's first pose, and fade only on real
  jumps; then nothing snaps.

## Layout rules (QA enforces them)

- **16:9:** the caption sits beside the subject (the 34 px caption plate is about 710 px wide: leave it room, usually on
  the right with `K.capH(..., 'right', { x: 1180 })`).
- **9:16:** the caption is a band above (or below) the picture (`K.capV(anchor, 'top')`); the subject sits in the middle of
  the phone, left of x 900; nothing important in the platform UI zones (top 12 %, bottom 22 %, right 12 %).
- **Caption anchors are still points** (a corner of the stage, a point in the sky), never a moving part, and in 9:16 they
  sit below the caption band so the leader has room (at least 30 px).
- **Every leader starts on its subject and reaches its own plate.** Plates never sit on the subject, on another text,
  on an arrowhead (register heads with `K.keepClear`) or over a moving part.
- **No hex colours.** Use roles and tokens: `K.col(role, token)`, `K.live(role)`, `K.accent(role)`, `K.page()`. For your
  own drawings of invisible things, call `K.mark(kind, colour, opacity, onColour)` so QA can check 3:1 contrast, and pick
  colours with `K.markOn(role, onColour, ratio)`.

## The loop

1. `explainer timeline <slug>`: are both cuts inside their windows? (Long 4:40-5:20, short 2:00-2:50.)
2. `explainer stills <slug> --cut long --palette colour-light --beats` and the same for `--cut short --palette mono-dark`:
   open the PNGs. Is the subject clear? Is every label on the right thing? Does the mono palette keep every distinction?
3. `explainer qa --static <slug>`: fix every failure (`docs/troubleshooting.md`).
4. Repeat until green and the stills read well. Then `explainer make`.

For a moving moment, render several stills close together:
`explainer stills <slug> --cut short --palette colour-dark --every 0.5 --from 1:12 --to 1:20`.

## Patterns that worked

From 28 published topics (six of them are in `examples/`):

- **Flight paths** (a probe past a planet, a booster flying home): a smooth curve through a few points, a pose per beat
  that walks a parameter along it, an arrow for velocity starting ahead of the leading end, and the dashed path drawn
  only a short way ahead so it never runs beside the body.
- **Two frames of reference** (seen from Earth, seen from the Sun): a frame tag (`SEEN FROM EARTH`) per beat, the same
  geometry with a shift added, and the grid as the reference that slides or stays.
- **Layers of air or water** (an inversion, a current): translucent bands with a temperature or speed line on a pole.
- **Comparisons** (the same burn far out and at the closest point): two bars with opaque outlines, labelled by leader,
  with a tag naming the quantity.
- **Gauges** (fuel, speed): start near two-thirds, drain across the beat, and tie the subject's motion to them.
