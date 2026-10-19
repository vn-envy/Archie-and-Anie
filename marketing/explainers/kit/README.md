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
`window.render(t)` (a pure function of t), `window.timeline()`, `window.renderSound()`. `window.render(t)` also
returns `parts` (the solids on screen), `lit` (how many are lit), `crops` (points a world registered with `K.regCrop`
for the 4x crops) and, with `window.__geom = true`, `solids` and `routes` (every solid's world box and screen hull,
every pipe route) for the geometry checks; `window.partsAt(t)` returns the world's `parts` manifest with screen
positions. `topics/<slug>/PROGRESS.md` (scaffolded with the topic) is the day's trail: size, timings, done, next,
open decisions, review rounds, kit work made today (`DAILY.md`).

## The world (`world.ts`)

```ts
import * as K from '../../kit/src';
const world: K.World = {
  slug: 'my-topic', title: 'How a heat pump moves *heat*',     // number: '07' only if the founder numbers the series
  beats: { site: {...}, compress: {...}, ..., hold: {...} },   // 'hold' = the captionless final hold
  draw: (view, t) => svg,            // paint view.level at view.cam with view.ws (all levels of the world)
  setup: T => { ... },               // optional: integrators / keyframes keyed to this cut's beats (T.beats); K.truth asserts here
  parts: (v, t) => [{ id: 'rail-1', group: 'structure', q: centreOf(...) }, ...],   // the parts manifest (window.partsAt)
};
export default world;
```

`number` is optional: the title card's eyebrow then reads `HOW IT WORKS · NN`. Leave it out (`HOW IT WORKS`) unless the
founder numbers the published series: the examples' 01 and 02 are never published, so a daily topic that copies a
number makes viewers look for episodes that do not exist.

`setup` is where every derived number the words quote is asserted: `K.truth('output rpm', model.rpm, 1140, 1)` throws
when the model disagrees with the script (within `tol`), so `window.load` fails and the selftest, the stills and the
make all stop (truth first). `parts` is the parts manifest: `{ id, group: 'base' | 'structure' | 'mechanism' |
'controls' | 'subject', name?, q (the part's centre), lit? }` for every part; `window.partsAt(t)` returns it with
screen positions, `tools/parts.mjs` prints it by group and the 4x crops can centre on a part by id (`--part`).

- **Geometry** is authored in metres in world (u, v, w) and emitted with `K.em(shapes, cam, role, state)`. Roles:
  `structure`, `ground`, `water`, `air`, `power`, `signal`; states `normal`, `lit` (the beat's subject: its top in
  `active`, its sides leaning .3 toward it, so a post or a lever reads as lit from the side too) and `cavity` (the
  inside of a cutaway, a pit, a duct: the three body tones kept, so it has form, mixed .10 toward the ink in light
  palettes and .2 toward the page in dark; never a flat dark fill; a mark drawn inside passes
  `on: K.col(role, 'face', 'cavity')`). `K.em(shapes, cam, role, k)` with k in 0..1 draws a part way between normal
  and lit (`K.rampMix`: a lit cross-fade). **Never write a hex colour in a topic**: use `K.col(role, token)` (`face mid
  shade shade1 shade2 stroke detail ink hot go`, and `body` + `glint` for a solid body such as a planet and its
  highlight), `K.live(role)` (the live phenomenon), `K.accent(role)` (rims, leaders), `K.page()` (`bg ink muted
  surface track halo haloOp`). The body tones follow one rule in every palette: the top of a part is its lightest
  body tone (`face`), the +v (left) side next (`mid`), the +u (right) side darkest (`shade`), with `shade1` and
  `shade2` between them for prisms (the dark ramps are read swapped, so the convention holds in both modes). A
  raw-SVG line that wants the body tone farthest from the page (a dashed route, a stream's base line, a resting
  comet, a cone's edges) reads `K.col(role, 'body')`, never `K.col(role, 'shade')`: `shade` is the darkest body tone,
  which on a dark page sits at 1.6:1 (colour-dark) or 1.1:1 (mono-dark) against the page, while `body` keeps 3.1:1
  and 1.6:1; ghosts and glass already outline in `body`. Outline levels: `K.em(..., { level: 'lo' | 'mid' | 'hi' })`
  mixes the stroke toward the face (.45 / .25 / 0): the base, feet and floor lo, structure mid, the subject hi, and
  while a beat lights a group every other part of the same role draws one level down. Levels are the outline's
  strength, Anatomy's tone hierarchy; fills never change with them. The same build renders in all eight palettes of
  `palettes.json`; mono palettes keep every distinction by form (dashed vs solid, arcs vs lines).
- **Primitives** (`kit/src/iso.ts`): isogen `box cyl poly line ring prism plateW onU/onV/onW`, plus `cylAxis` (any
  axis), `extrude`, `lathe`, `union`/`puff` (clouds), `convex`/`ellipsoidPts` (smooth solids), `visibleArc` (front
  half of a band), `tube`, `plate3` (thin plate in any plane), `boxQ` (oriented box), `frustum` (towers), `ghost`,
  `glass`, `loft` (twisted blades), `stage` (the terrain slab with strata). New shapes: compose these; rebuild rotating
  parts from their angle every frame (never a screen rotate). `extrude` and `boxQ` shade their walls in four tones by
  facing (`tone4`: shade, shade1, shade2, mid, under one light 90 degrees left of the viewer, the model of Anatomy's
  slabs; isogen boxes, `extrude`, `boxQ` and `ANAT.slabOf/extrude` share it, the vendored `LATHE` builders use a 3-D
  light: never both builders on one assembly); `cylAxis(p0, p1, r, tones, { side, cap })` sides a cylinder in `mid`
  for every axis, as isogen's `cyl` tones a vertical one (`o.side` overrides it; the cap facing the eye takes the tone
  of its normal: a +u cap `shade`, a +v cap `mid`, a +w cap `face`; it used to quantise the axis, which gave `face`,
  the box-top tone, to rods and shafts and made a turning blade root flicker); outlines are sampled at about 4 px a
  chord (`nFor`, 36-480 points). Painter's order: every part is anchored at its centre (`centreOf`), never its
  footprint; a carrier longer than what sits on or passes it is cut with `boxRun(u0, v0, w0, du, dv, dw, n)` into n
  boxes with their own centres (cut at the uprights, so the seams sit under them); a rider sorts right after its
  carrier with `depthKey(carrier) + .05`; a bias to hide a wrong overlap stays forbidden (QA's `depth-order` check
  reports it; the fix is a split). Every constructor stamps its shapes with `_w`, the world box they fill (nothing
  reaches the SVG), and `stage()` adds `_ground`; `K.em` keeps them in `REG.solids` for QA when `window.__geom` is
  set. `ghost` is a removed shell kept as memory (a lid lifted off, a wall taken away): never the hidden edges of a
  part that is there, never an occluder to see through. `K.em` options: `{ name }` wraps the part in `<g data-name>`
  (QA's reports and the line-end check read it); `{ edges: 'crease' }` draws the call's edges Anatomy's way, an edge
  two faces share a faint crease (1.1 x SW at .55), an edge seen once the silhouette (1.7 x SW), the faces' own
  strokes dropped: opt in on one part per call, structure and base; `{ key }` keeps the part's painter's key with its
  solid. Lines: every isogen `line` a `K.em` call emits carries `class="iso-line"` for QA's line-end check;
  `K.line(pts, 'stroke', w, { free: 'end' | 'start' | true })` marks an end that may stop in the air (a pointer's tip,
  a needle's tail, a label plate's rule lines, each with a one-line reason in the world), `{ cls: 'skip' }` a rooter
  the check never judges (`K.tube`'s two lines carry it); `K.path(pts, c, w, { line: true | 'end' })` tags a raw wire
  the same way. `K.halo(cam, pts | { plan, z, h }, { lift, op })` is the soft shadow under a base (drawn before the
  stage) or under a lifted part (`lift`: tighter, half strength, moving with it every frame), never in empty air: the
  hull of the points offset .005 x W down-screen in the page's `halo` colour at `haloOp`, through two blur filters the
  frame emits once when a halo was drawn (keep marks registered on the page colour off a haloed rim).
- **Phenomena** (`kit/src/phen.ts`), one drawing per invisible thing: `stream` (air/fluid comets), `arcArrow`
  (rotation sense), `current` (dashed, source → load), `conductor`, `fieldLoop`, `waveArcs` + `cone` (directed radio
  beam), `rings` (broadcast), `rays` (light), `heat`, `particles`, `force`, `pulse`, `pulseAt`, `glow`, and
  `moving(kind, cam, pts)` to
  declare a moving region (QA keeps captions off it), and `action(kind, cam, pts)` for the beat's ACTION (the subject
  itself moving: a vehicle driving, hopping, rolling): QA wants no label, plate or note to arrive while it runs or in
  the second before it starts, so show the plates first and let the action play (claim chips and tags are exempt).
  `keepClear(kind, screenPts)` marks a box no text may cover: register every force arrow's head with it. Each live
  drawing registers a **mark** with the colour it is
  drawn on (`on:`, default the page); QA wants 3:1 in every palette (WCAG 1.4.11). Over a body (a planet, a cable's
  fill) pass `on:` and the kit picks a role colour that keeps 3:1 (`K.markOn(role, on)`); for your own drawings call
  `K.mark(kind, colour, op, on)`. `pulse(p, k, colr, on)` (the examples' linear ring, at full strength from its first
  frame) registers its mark; a new world draws a one-shot with `pulseAt(p, age, colr, { rise, fall, r0, r1, on })`,
  which eases in from its age and dies with the burst's decay. A lamp, flame or hot element is
  `K.glow(c, centre, r, role, op, on)`: a saturated body in the role's live colour with a pale core, faded as one
  group, put on the thing that glows; pass `on:` (the face under it) so the body keeps 3:1 there. It is never a pale
  colour at low opacity (a stain on a light page) and never a halo in empty air. A mark is checked at its live
  strength (op >= .9, at its look): a ramp's last frames are judged as what they become. Every phenomenon runs at its
  real speed or carries `SLOWED ×N` / `TIME-LAPSE ×N` as a tag for as long as it is on screen; a dropped, rolling or
  thrown part moves on real kinematics from its age in metres (g 9.81), never a drawing speed.
- **Scale jumps** (`kit/src/bubble.ts`): `bubble({src, r1, c, r2, acc, chip, chipOp, chipId, inner})` for a magnifier;
  dives and surfaces are declared on a beat (`enter`, below) and the kit draws them. The bubble's zoom cone (the source
  circle and its two tangents) registers as a leader (`cone:<chip id>`), so QA fails it through any label, plate or chip,
  the bubble's own rim chip included (`chipA`: put it where no tangent meets the rim)
  (the caption and the payload are drawn above every layer; the cone may pass behind them): keep plates off the cone. With `cone: 'apart'` the bubble leaves the cone out and the scene draws `bubbleCone(same args)` in its
  `over` layer before its plates, so a cone never strikes through a text even where it passes near one.

**The camera never turns.** isogen's projection, `VIEW`, `depth`, `tone()` and the vendored camera (`anatProj`, at
elevation 35.26°) all assume it, so there is no azimuth to set. Turn the machine instead: put the mechanism on the +u
or +v wall, open things by cutting the near walls down to a sill (satellite-comms `ground.ts`) or taking the lid off
(wind-turbine `turbine.ts`). Composition, stated once: aim the subject's `K.screenBox` at 45-60 % of the frame width in
16:9, away from the caption's side (the 34 px plate is about 710 px wide), and 55-65 % in 9:16; under 40 % is an
establishing shot and carries no label. Build a beat's shot with `K.shotFit(pts, h, v)` on the group's world points
(a rectangle per aspect, in fractions of the frame) rather than a hand-placed `cam(...)`, so the share holds in both
aspects and survives a re-timing.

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

`b.live(t)` and `b.liveRest(t)` rise and relax as a smoothstep (zero slope at both ends: nothing pops), and
`b.litK(t, inS = .3, outS = .3)` is a lit part's strength 0..1: fully lit as the caption's words appear, cross-faded in
over .3 s before and out over .3 s after the reading. Pass it to `K.em` as a number in place of a
`capUp(t) ? 'lit' : 'normal'` ternary, so no part changes colour between two frames. `b.op(id, t)` stays linear and
centred on the item's time, like every text fade in the kit. The curves in `kit/src/ease.ts` are all pure functions
of t:
- `K.keyed(keys, t)` eases between `{t, v}` keys (inOut, or the ease passed), the form wind-turbine's `windOf` uses.
- `K.burst(age, rise, fall)` is a one-shot event (a flash, a click, a shake) from its age: a smoothstep attack to
  exactly 1 at `rise` (0.08-0.12 s, three frames), then an exponential decay. It is never a value set to 1 between two
  frames, and overlapping events add. `K.smoothIn(a, b, x)` is the smoothstep between two times.
- `K.staggered(i, n, t, t0, gap, dur, closing)` gives one share of an exploded view (below).
- `K.springTo(t, t0, from, to, stiffness, damping)` is a spring's step response, only for a springy subject (a wire
  that twangs, a needle, a lever that bounces; the Anatomy test rig's RELEASE [320, 16] is ζ .45 and overshoots about
  20 %). Declare the ringing part with `K.moving` while it rings.
- A quantity that follows another (a rotor behind the wind, a needle behind a pressure) is
  `K.lagged(f, tau | { up, down }, T.DURATION + 2)` (first order: a step is followed as 1 - e^(-t/τ)) or
  `K.damped(f, seconds, T.DURATION + 2)` (critically damped: it leaves with zero slope, never overshoots, and is at
  99 % after 6.64 × seconds). Build either in `setup(T)` like `K.integrator`, never as a moving average.
The camera never lags: it glides with inOut over a planned M seconds and is at rest at `settleEnd` (QA
`camera-settled`).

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

`reveal` and exploded views: an exploded view builds every part at its assembled position and moves it by its own
vector × a share. `K.staggered(i, n, t, b.revealStart, gap, dur)` × (1 - `K.staggered(i, n, t, b.readEnd, gap, dur,
true)`) staggers the shares 0.1-0.2 s apart (3-6 frames; the skill's 35 ms is one frame). i = 0 is the outermost part
(in a collinear stack, the far end: the first part out must not pass through the next), and the close runs in reverse.
A part whose move points into another's face leaves after it; threaded parts share one share. Fit (n - 1) × gap + dur
<= the beat's `reveal`, and the close inside capLeave + breathAfter. A line that joins two assemblies belongs to the
one it stays bolted to and gets terminal dots when apart.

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

`kit/vendor/anatomy/` holds five files copied unmodified from the Anatomy skill (MIT; `NOTICE.md` and `LICENSE`
beside them; `tools/check-adapter.mjs` compares each against the clone): `lathe.mjs` (turned parts along any axis,
smoothly shaded from a monotone profile curve, with ribs, bolt circles and seams that fade or end on an edge),
`tube.mjs` (pipes and cables as depth-sortable chunks with gaps under collars and rings for a braid) and the
`iso-kit.mjs` core they import, plus `line-ends.mjs` (the line-end check QA runs on sampled frames) and `audit.mjs`
(the route checks: folds, crowding, self-overlaps). Two things were taken into the kit's own TypeScript: the audit's
`wobble` arithmetic as `K.anatWobble` (a modified copy with its notice at the function) and the idea of a plane matrix
from three projected points (`K.planeMatrix`, from the arcade example); the wrapper `K.anatFadeLine` calls the
vendored `fadeLineSvg`. `NOTICE.md` lists all of it. `kit/src/anatomy.ts` plugs them in: their camera at azimuth 45°,
elevation atan(1/√2) and scale k × 0.968246 reproduces isogen's projection to 1e-13 px (the selftest proves it every
run), so `K.anatProj(cam)` makes them draw straight into a frame, and `K.anatSolid`, `K.anatTubes`, `K.anatLine`,
`K.anatSeam`, `K.anatFaded` and `K.anatDots` colour their paths from the palette ramp of a role and state (top in
`face`, four side tones from `shade` to `mid`, a tube body one tone under its lit side, outlines in `stroke` at the
house width, or one level down with `level`; `lit` lights the top as it lights a box face and leans the sides toward
it). Each solid and tube chunk counts toward the `parts` floor; screws and lines never do.

**Units and the memo.** The modules work in the skill's units, about a pixel of the real thing, and carry sizes in
them (chunks overlap by 0.5, resample every 2.2, break every 30, bends of 2.6 radii): `ANAT_UNIT` = 100 of them to
one of our metres, so they read as centimetres. `K.anatFrame(origin, axis)` and `K.anatRoute(points)` take metres and
scale; profiles, radii, `s` positions and gaps are written in centimetres; `K.anatDepth(q)` turns a skill-unit point
(a tube chunk's `mid`) back into our metre depth, so a chunk sorts with everything else. The wrappers that mirror a
house primitive take metres throughout: `K.anatCyl(p0, p1, r, c, role, state, { bevel, inner })` is `cylAxis` through
the lathe (four side tones, a true outline, seam rings in `inner`), `K.anatSlab(u0, v0, w0, du, dv, dw, c, role, state,
{ r, bevel, flat })` is `box` through the skill's `slabOf` (rounded corners `r`, a bevel highlight, four side tones by
facing and a lighter top). A slab under 1 cm thick is drawn flat (one fill, no shade sheets, top or crease: an inlay);
`flat: true` forces it on anything, `flat: false` overrides. Calling `K.ANAT.cylinder` or `slabOf` yourself, pass
`steps = K.anatSteps(r_cm, P)` (= `LATHE.stepsFor(r, 32, 160, LATHE.scaleOf(P))`, a facet about 3 px long): the
vendored default of 32 facets scallops a 600 px card. Two light models, never both on one assembly: boxes, `extrude`,
`boxQ`, `anatSlab` and `ANAT.*` share the 2-D light with four even bands; posts, bosses, discs, flanges and bodies
come from `LATHE.*` with its 3-D light. Use the memoised builders (`K.anatSolidOf`, `K.anatDisc`, `K.anatSphere`,
`K.anatBandsOf`, `K.anatTubePieces`): a smooth body costs 8-30 ms and a braided tube 270 ms a call, and a frame at
rest repeats the call. They key on every argument and the camera; a function argument (an analytic radius or slope, a
tapered tube's `r(t)`) is keyed by its source, so two bells never share an entry; a closure whose source never changes
but whose value does (a bell that reads a model number) passes `key` in its options, e.g. `key: \`dome:${model.h}\``,
which stands in for the arguments (the builder and the camera stay in the key). The memo keeps the 512 most recently
used entries (a hit moves to the back), so a Hero of 150 bodies never evicts itself; `check-adapter` proves the LRU,
not only the cap: a body hit once outlives more new entries than were older than it, while an untouched body of the
same age is gone.

**A smooth profile must be one curve.** Hand-typed smooth knots are only C1: their Hermite slope plateaus at every
knot and overshoots between them, and the tone bands stall and lurch (a staircase in scallops at 4x).
`K.anatWobble(profile)` lists the `s` positions where the slope turns, and `anatSolidOf` / `anatBandsOf` refuse a
profile with four or more smooth knots whose slope turns unless it carries an analytic slope (`smooth: { radius,
slope }`, or `radius` / `slope` on bandsOf; `smooth: false` draws it faceted). A dome of two or three smooth knots
passes; the earlier recipe's dome `[[230, 55], [255, 50, 1], [280, 36, 1], [305, 16]]` turns twice, so any curved body
larger than a fitting gets an analytic quarter-ellipse or bell with its slope, as the recipe below does.

**A long body in bands.** Cut a body wherever a pipe, ring or bracket wraps it, so each band sorts against what wraps
it: `const B = K.anatBandsOf([[0, 60], [220, 60]], [95, 125], F, P); parts.push(...K.anatBands(B, F, 'structure'))`.
`anatBands` gives one part per band (`{ q, svg }`, `q` the band's mid-point on the axis in metres, each band's seam to
the next drawn as its inner and no outline of its own) plus one part for the body's single outline (the bands'
`sidesOf`: both sides as one curve with the rim at the first end; `ends: true` for both rims), keyed a hair nearer than
the nearest band; the body counts once. Never build bands from separate `bandOfProfile` calls: their tones step at
every joint and the chord outline kinks. A ring round a band splits it: band, ring, band.

**Textures, ticks, screws, lines.** `K.anatLine(d, role, tone, { free, op })` colours any vendored path: hi = the
stroke, mid / lo / faint at .7 / .45 / .25. Tone hierarchy: grooves faint, minor ticks lo, major ticks mid, the zero
mark hi; a subject's outline hi, structure `level: 'mid'`, the base `level: 'lo'` (`anatSolid`, `anatCyl`, `anatSlab`,
`anatTube` take `level`; the outline is mixed toward the face, `palette.ts` `levelStroke`).
`K.anatTicks(K.ANAT.topTicks(u0 + .05, u1 − .05, step, 5, vEdge, wTop, [.04, .08], P, 'x'), role)` draws a ruler's
ticks (minor lo, major mid; the skill's axis `'x' | 'y'` is our u | v); ticks hang from a strip's edge (`edge` on or
within 1 cm of it) or a dial face, never float on a bare face; `radialTicks` is top-plane only, a dial on another
axis is `K.dial`. A knurl is `K.anatLine(K.ANAT.knurl(cx, cy, r, z0, z1, n, P), role, 'lo')` on a z-up knob, or
`K.anatFaded(K.LATHE.ribsOf(F, s0, s1, r, n, P, { fade: [.1, .55] }), role, 'lo')` on any axis. A coil is `const c =
K.ANAT.coil(from, to, centre, r, turns, axis, P)`: `anatLine(c.back, role, 'lo')`, then the rod, then
`anatLine(c.front, role, 'mid')`, rebuilt each frame when it compresses. Seams are `K.ANAT.sideSeam(plan, z, P)` on
boxes and `K.anatSeam(F, s, r, P, role)` on round parts, always passed as `inner` so they sit under the outline. Vents
are `K.anatDots(K.ANAT.dotGrid(x, y, cols, rows, gap, z, P), role, { tone: 'lo' })` or closed slot outlines through
`onU` / `onV`. Skip any row of texture when `step · c.k < 3 px` (ribs: `2πr·c.k / n < 3`). Screws and rivets:
`K.anatScrews(pts, c, role, { r: 2.2, ring })` at world points in metres (hi dots at half strength in the stroke, a
ring each on a face that looks up); `anatDots` takes `tone` (.85 / .45 / .22 / .12); dots are texture, never
`detail`, never counted toward the parts floor. A single line that must stop on a bare face ramps out instead:
`K.anatFadeLine([scr(c, a), scr(c, b)], role, 'lo', { fade: [0, 18] })` (px; two gradients, the ramped ends marked
free). wind-turbine's `shaftStripe` stays (a rotation-phase line, not a knurl).

**Tags and the free convention.** Every line the adapter draws carries `class="iso-line"`, and QA's line-end check
(vendored `line-ends.mjs`) wants each of its ends on something: a filled shape or another line. Outlines, creases,
bevels and tube edges are tagged `iso-edge`, `iso-crease`, `iso-bevel`, `tb-edge` and tube rings `tb-ring`, which the
check skips (they root). An end that may stop in the air is declared: `anatLine(d, role, tone, { free: 'end' })`
(`true` or `'both'` for either end), which only a rule line standing for printed text, a needle's tail and a pointer's
tip should need; `anatFadeLine`'s ramped ends declare themselves. A fade goes to `opacity` (`anatFaded`, `o.op`), the
tone to `stroke-opacity`: a rib faded under .3 is exempt from the check, a faint seam at .25 is not.

Use them for anything round or routed: an engine, a tank with a domed top, a valve, a flange, a pipe between two
ports, a cable in a lane with clamps. The recipe (a probe that rendered in both palettes, 19 Oct 2026; sizes in cm;
the dome re-probed against the vendored lathe with its analytic profile the same day):

```ts
const L = K.LATHE, T = K.TUBE, P = K.anatProj(c);                             // c: this frame's Cam
const F = K.anatFrame([-3.6, 0, .95], [1, 0, 0]);                             // a lathe frame: origin in metres, axis
const barrel = K.anatSolidOf([[0, 95], [30, 95], [30, 72], [230, 72], [230, 55]], F, P);                           // profile [s, r]: steps make creases
s += K.anatSolid(barrel, 'structure', lit ? 'lit' : 'normal', { inner: K.anatSeam(F, 30, 72, P, 'structure'), level: 'mid' });  // a seam under the outline
const dome = (s: number) => 16 + 39 * Math.sqrt(Math.max(0, 1 - ((s - 230) / 75) ** 2));                        // a quarter-ellipse 55 -> 16 over s 230..305
const domeSlope = (s: number) => { const x = (s - 230) / 75; return -39 * x / (75 * Math.sqrt(Math.max(1e-9, 1 - x * x))); };
s += K.anatSolid(K.anatSolidOf([[230, 55], [305, 16]], F, P, { smooth: { radius: dome, slope: domeSlope } }), 'structure');   // one analytic curve: no wobble, no staircase
s += K.anatSolid(K.anatDisc(305, 390, 13, F, P), 'structure');                                                   // the shaft
s += K.anatFaded(L.ribsOf(F, 50, 215, 72, 14, P, { fade: [.1, .55], seams: true }) as any, 'structure', 'lo');  // ribs that fade toward the limb, ending on two seam arcs
s += K.anatDots(L.dotsOf(F, 12, 82, 8, P, { fade: [.04, .42] }), 'structure', { r: 2.2 });                        // a bolt circle on the flange
s += K.anatSolid(K.anatDisc(0, 25, 30, K.anatFrame([-2, 0, 1.67], [0, 0, 1]), P), 'structure');                 // a boss (a short disc along the outward normal)
const route = L.fillet(K.anatRoute([[-2, 0, 1.92], [-2, 0, 3.2], [2.4, -1, 3.2], [2.4, -1, 2.62]]), 45, 7, { P, tube: 14 });   // legs between real ports, then bends
const at = L.pathLength(route) * .52;                                                                              // a band clamp half way: gap the pipe under it
s += K.anatTubes(K.anatTubePieces(route, 14, P, { gaps: [[0, 10], [at - 12, at + 12]] }), 'power');               // gapped under the end flange too
s += K.anatSolid(K.anatDisc(-12, 12, 20, L.frameAlong(L.pointAlong(route, at), L.tangentAlong(route, at)), P), 'structure');
s += K.anatSolid(K.anatDisc(0, 10, 30, L.frameAlong(route[0], L.tangentAlong(route, 0)), P), 'power', 'normal', { inner: K.anatDots(L.dotsOf(L.frameAlong(route[0], L.tangentAlong(route, 0)), 10, 24, 6, P, { all: true }), 'power') });   // the end flange, over the gap, its bolt circle on the outer face
```

Sort these parts with everything else: a lathe body by `K.depth` of its centre in metres, a tube chunk by
`K.anatDepth(piece.mid)`, a banded body by the `q` of each band, and draw a route as separate chunks when something of
the world passes between them (`anatTubes` sorts a whole route far to near as one object). A world that wants QA's
route checks registers the route with `K.regRoute({ name, points, r, P })` (`anatTubes` does not yet). A pipe is never
drawn through anything. The routing checklist (the skill's `references/craft.md` section 8, in our terms):

1. Legs between real ports, then `L.fillet` at 2.6 radii: never a bend tighter than that, never a free-hand curve.
2. Leave a port along the port's normal, with R + 3 r of straight before the first bend.
3. Follow the structure at the skin + 1.5 r; never across the subject's face.
4. Legs run across the screen; a leg that points at the viewer and then turns pinches to a V (QA `screen-folds`):
   turn inside a ball (`K.anatSphere` at the elbow) and leave the port through it.
5. Cross another route once, on a straight, with a visible gap in depth; never along a rod, a rail or a post on
   screen (a bend, an end or a clamp landing on another line's outline reads as a joint: QA `crowding`). A pair that
   must run close (a manifold's branches, a cable in its clamp) is accepted with
   `K.allowCrowding([[nameA, nameB, reason]])` where the routes are drawn, and QA prints it as allowed with the reason.
6. Gap the pipe under everything that wraps it (`gaps`), the end flanges included, and split a host body under a
   ring with `anatBands` (band, ring, band).
7. End on a flange (`anatDisc` with `dotsOf({ all: true })` as its inner) or a terminal dot; never in the air.
8. A tee is a sphere of R >= √(a² + b²) at the junction, each branch leaving along its own normal.
9. Sizes in centimetres at a 2-4 m subject, scaled so `r · k > 1.3 px` for a stripe (`rings`) to read; below that
   leave the texture off.
10. Chunks are parts of their own, keyed by `anatDepth(mid)`, whenever anything passes between them; a route that
    doubles back on screen fails `self-overlap`.
11. A mark drawn over a pipe (a current, a comet) passes `on: K.anatTones(role).sides[2]` (the body tone) so it keeps
    3:1 there.

## Parts: the machine vocabulary (`kit/src/parts.ts`)

The compositions the craft rules ask for, each in metres for a `Cam`, returning a string coloured from a role and
state, its solids counted (screws, lines and texts never): `K.groove(plan, w, inset, c, role)` (the inset outline,
faint), `K.labelPlate(u0, v0, w0, W, D, c, role, state, { t, lines })` (a thin slab, a groove, three rule lines standing
for text, two screws; an upright card is the same recipe with `K.lineOn` in the card's plane through `em()`),
`K.dial(centre, normal, R, h, c, role, state, { ticks: 50, every: 5, from, span, value, on, id, turning })` on any face
(a disc puck, a bezel ring, minor and major ticks, a hub screw and a needle at `value` of the span in the role's live
colour, registered as a mark on the face and, while `turning`, as a moving region; minor ticks drop out under 3 px of
pitch, nothing but the puck when the face is turned from the camera; angles are in `LATHE.frameAlong(centre,
normal)`, `from` defaults to .75π over a 1.5π span; the reading stays a `K.qtyItem` chip), `K.rails(u0, u1, v0, v1,
w0, c, ...)` with end stops, `K.carriage(u0, v0, w0, W, D, h, c, ...)` with corner bushings and a rivet row,
`K.post(u, v, w0, h, r, c, ...)` with collar, seam rings and cap, `K.clampBlock`, `K.thumbScrew(at, axis, r, c, ...)`
with a knurled head, `K.drawerFront(u0, v0, w0, W, H, normal, c, ...)` (a vertical slab facing +u or +v, a pull and a
label holder), `K.recess(c, origin, e1, e2, outline, depth, role, { inner })` (the opening clips its walls, toned by
facing in the cavity ramp, and its back plate; what is seen through it goes in `inner`; counts once). A world keeps
them as `K.Part` (`{ q, svg: (c) => string }`) beside its `shapes` and sorts them with everything else by
`K.depth(q)`; each composition paints its own pieces far to near. Every composition is cut at its mounts: a part that
stands on another part starts on that part's face and never passes through it (`post()` draws its collar from the
floor and the post from the collar's top, with the seam rings at thirds of the visible length; `carriage()` stands its
bushings on the slab's top). Drawn through the mount, the later body paints its hidden lower walls over the mount's
near wall, a wrong overlap the depth-order check reports and a hand bias may not fix (split, never bias);
`tools/check-adapter.mjs` holds the rule for both. Text the machine displays (a counter's digits, a nameplate, a unit
on a dial) is part of the object, not a label: `K.faceText(c, origin, e1, e2, w, h, text, fill, { fit, align })` sets
it in the plane of a window `w × h` through `K.planeMatrix` (any plane of a part, in metres; `origin` is the window's
bottom-left corner, e1 the reading direction, e2 up), cap height about .55 of the window, shrunk until the widest
string it will ever show (`fit`) fits with a tenth of the height spare each side, clipped to the window, drawn only
while the face looks at the camera, and never registered: it is not held to the 22 / 26 px minimum and QA does not
see it, so every number the viewer must read still comes as a `K.qtyItem` chip with a leader; at most one face text
per world.

## Tones, lines, sizes and light (the table)

The hierarchy is the outline's and the lines' strength, never the fills (Anatomy's tone table; fills change only with
the state: `normal`, `lit`, `cavity`):

| Element | Tone |
|---|---|
| the base, feet, floor | outline `level: 'lo'` |
| structure: posts, rails, frame, carriage, case | outline `level: 'mid'` |
| the subject | outline `level: 'hi'` (the default) |
| the part to watch now | state `lit`, one assembly per beat (`b.litK(t)` as the state); every other part of its role one level down while it is lit |
| grooves, inset outlines, seams, the floor grid | line `faint` (.25) |
| minor ticks, ribs, knurls | line `lo` (.45) |
| major ticks | line `mid` (.7) |
| the zero mark, a pointer line, a needle | line `hi` (1) |
| screws and rivets | `anatScrews` (hi dots at half strength, about the skill's mid dot); never `detail`, never counted |
| a crease (top / side join), a bevel | on by default at 1.1 x SW and .55; `{ crease: false }` on stacked cylinders so they read as one body |
| the inside of a cutaway, a pit, a duct | state `cavity`: all three tones, mixed .10 toward the ink in light, .2 toward the page in dark (founder decision F3) |
| the shadow under the base, under a lifted part | `K.halo`: the page tokens `halo` / `haloOp` (`#7c8394` at .3 on light pages, `#05070c` at .9 on dark) |

Sizes, in centimetres on a 1-5 m subject: bevels 0.4-1.6, grooves inset 3-5 from an edge, screws 0.4-0.55 wide
(`r: 2.2` px at the usual camera) with a ring at the corners of plates, ruler ticks every 4-5 with a major every 5th,
a label plate with three rule lines, knurls on knobs and thumb screws, seam rings at thirds of a post. The unit rule:
one skill unit is about one pixel of the subject at its closest camera, and `ANAT_UNIT` = 100 makes it a centimetre,
right for anything 1-5 m across; a world much larger or smaller passes `unit` to the wrappers. The two light models:
isogen boxes, `extrude`, `boxQ`, `anatSlab` and `ANAT.slabOf/extrude` bucket their walls by one 2-D light 90 degrees
left of the viewer (`tone4`: four even bands); `LATHE.disc/solidOf/sphereOf/bandsOf` shade by a 3-D light with bands
at [0, .2, .42, .62]; one assembly uses one model, never both. isogen's `line()` defaults to the `detail` stroke, so a
texture line goes through `anatLine` or passes a stroke of its own. Outline levels, the `cavity` state and the halo
tokens are listed under "The world" above.

## What the Anatomy skill taught the kit (19 Oct 2026)

Anatomy (a Claude Code skill by Ryan, @wheresryan22, 9 Oct 2026, MIT; skills.wheresryan.sh/anatomy) draws a live
isometric machine for an idea. Its rules were read against this kit and four of them were taken in:

- **The object is the explanation.** Invent a real machine whose mechanism maps one to one onto the idea; no boxes,
  arrows or labelled slabs standing for it. The two failure modes are too abstract and too flat; the cure for both is
  many small, purposeful parts. DAILY.md step 3 now asks for a parts list of at least 40 before any geometry, grouped
  as base, structure, mechanism, controls and the one lit subject, each sitting on another.
- **Density is checked.** `em()` and the adapter count the solids they emit into `REG.parts`, `window.render(t)`
  reports it, and `qa.mjs --static` fails a cut whose world shows fewer than `PARTS_MIN` solids while a caption is up
  (`parts`). Under QA v3 (19 Oct 2026) the count was of faces: a box 3, a cylAxis 2, a vendored body 1, so the examples
  and upside-down-car showed 80-200 in their close shots, wind-turbine's wide shots 19 (a tile, three blades and a
  tower) and satellite-comms' globe beats 7, against a floor of 40. QA v4 (this batch) counts solids: a box one (its
  second and third faces are tagged `sub` by the constructor), a cylinder one, a plate one, a pipe once per run
  between gaps, a banded body once, dots, lines, rings and ghosts never, so a figure built from the vendored builders
  is held to the same floor as one of boxes. Re-measured on 19 Oct 2026 with that counting: harness-evolution's
  sparsest caption frame shows 26 solids where v3 counted 69 faces, wind-turbine's wide shot (a tile, three blades
  and a tower) 9 where it counted 19, satellite-comms' globe beats 3 where it counted 7; `PARTS_MIN` is 20 solids
  (founder decision F5: the 40-face floor was about 15 solids), with `QA_SINCE.parts = 4`. Published days and the two
  examples are held to the version they shipped under (HELD, never re-rendered); every new render meets the floor.
- **Truth first.** The numbers and the behaviour live in one pure model the motion, the labels and the readouts all
  read from, so none can disagree (this kit already keyed every number to the model; the runbook now says so).
- **Verify at 4x.** `tools/crops.mjs` renders a 480x270 window around every caption anchor and label anchor at four
  times the pixel density (and a sheet of them): zoomed in, every region should still have something true to find.
  The review round (DAILY.md step 3b) reads them.

**Taken on 19 Oct 2026, the K and Q batches** (the skill at commit 1482e84; `kit/ANATOMY.md` is the full account,
`kit/CHANGELOG.md` the frames that moved):

- **One light, in both modes (the look batch).** The four-shade model: the top of a part is its lightest body tone
  and the side turned from the light its darkest, in dark palettes too (before, every dark top was the darkest tone
  and the right face the lightest: lit from below); prisms take four side tones by facing; a cylinder sides in mid for
  every axis; a lit part is lit from the side as well as the top; cavities keep their three tones nearer the page;
  outlines come in three levels and a part's own edges can be drawn as a strong silhouette with faint creases; a soft
  halo sits under a base and under anything lifted; outlines are sampled at 4 px. Order helpers (`boxRun`, `centreOf`,
  `depthKey`) and the world-box stamps feed QA's depth-order and support checks; every isogen line is tagged for the
  line-end check; `K.truth` asserts derived numbers inside `setup()`; `World.parts` names every part; the hand-off
  payload rides its path eased in and out. Proved with `identity.mjs` on both examples: colour-light frames are
  byte-identical through the lighter top and the four tones; what moves is the dark palettes (the tones), every
  horizontal cylinder (its side), every lit part (its sides), every ring (the sampling) and every hand-off (the ride);
  the line tagging changes every frame's source and no pixel. The product's isogen icons keep the dark inversion
  until its `pal()` takes the same rule (founder decision F1).
- **Lines resolve, by a check.** The skill's line-end check is vendored unmodified (`line-ends.mjs`) and reads
  exactly the lines the kit tags `iso-line`; the adapter's outlines, creases, bevels and tube edges are tagged the
  way the skill's own are, so the check sees the same things on our frames as on its figures. A line that may end in
  the air says so (`free`), or ramps out (`anatFadeLine`). Its route audit (`audit.mjs`, vendored) runs folds,
  crowding and self-overlaps on registered routes.
- **Curves are curves.** Its `wobble` audit (hand-typed smooth knots make tone bands stall) became `anatWobble` and a
  refusal in the builders: a curved body larger than a fitting gets an analytic radius and slope.
- **A machine's text is part of the machine** (`faceText`, `planeMatrix` from the arcade example): fitted to its
  window, clipped, never a label.
- **The vocabulary of parts** (`parts.ts`): label plates with rule lines and screws, dials with ticks and a needle
  driven by the model, rails and a carriage, posts with collars and seam rings, clamp blocks and thumb screws, drawer
  fronts with pulls and label holders, grooves and recesses.
- **Envelopes and settles** (`ease.ts`), rewritten as pure functions of t: `burst` / `smoothIn` (its gl.mjs 159-164),
  `damped` (gl.mjs 166-184, the settle on the integrator grid), `lagged` (live.tsx 98-102, the follow step),
  `springTo` (live.tsx 109-122, as a closed form); `live()` and `liveRest()` through a smoothstep, `litK` for a lit
  cross-fade, `pulseAt` and `glow` for one-shots and lamps.
- **The review routine** (DAILY.md step 3b and step 6): two reviewers with one lens each, rendering their own stills
  and crops, an ordered fault list for the 4x crops, a You see / Fix table for every check id, the day's cost in the
  ledger (`session.mjs`, copied and modified), the tick list in the delivery message, `PROGRESS.md` per topic, and
  the identity bracket for any kit change made on a day.

Not taken: its ban on leader lines (this kit's captions and labels are led to their subjects by design, and QA holds
every leader to its subject and its plate) and "colour only when colour is the subject" (colour by role stays); its
interactive loop (`tick(dt)`, IntersectionObserver, reduced motion), idle tour and take-over, pointer and keyboard,
live regions and aria, CSS data-flow / data-pulse motion and CSS animations (frames bake hex; a video has no pointer);
its WebGL and 3D layers and orbit audits; the camera azimuth and elevation (isogen is loaded unmodified; the machine
turns instead); its painter's-key solver (`settle` / `orderKeys`), the explode-state replay and the per-cell ray cast
(our worlds re-sort every frame, and the AABB separating-axis rule decides every disjoint pair); its recorder's
clearances, terminals, looseEnds, coverage and seats (revisited with the geometry and route checks on the first
pipework hero); `rodOut` (a sliding rod is a disc rebuilt per frame), `prismOf` (`K.extrude`), `topMatrix` /
`sideMatrix` (axis-aligned faces in skill units: `planeMatrix` covers any plane in metres), its CSS emitters
(`solidSvg`, `tubeSvg`, `fadedSvg`, `dotsSvg`: replaced by the palette emitters), `cylBands` and a fourth `deep`
token, 0.6 px strokes and CSS tokens, a pure-ink lit edge and the skill's own palette values (its dark shades three
code values apart would crush under x264), fill dimming of non-lit parts (founder decision F4: outlines step down,
fills never); `print-sheet` and the poster (parked, F8), publish, GitHub CI, `evals.json` (the day's tick list is the
eval) and the no-comments rule (this kit comments on purpose).

## Sound

`kit/sound/story-synth.ts` is the product's synthesized story sound (a verbatim copy, `SOUND_SOURCE=synth`): cues from
the timeline (arrive, a tick per typed word, depart / land for hand-offs, complete on the hold). `kit/sound/bed.ts` is
the kit's own music bed: a chord progression, level and texture per chapter, a soft decaying bass note on chord
changes only (82-165 Hz, never a held sub-bass sine), a 75 Hz high-pass, and rests (pads out, plucks only) under
chapter cards and in one beat of most chapters; ducked under the cues. No samples, never the Envato sprite, never
downloaded music. `tools/mix.mjs` normalises to -14 LUFS and measures the balance; QA fails a bed with more than 35 %
of its energy at 20-120 Hz or an RMS range (p5-p95) under 6 dB.

## Tools

`tools/sync.mjs` (step 0: the ledger and topics of earlier days from every branch), `tools/new-topic.mjs` (the
scaffold: `world.ts`, the cuts, `topic.json`, a `script.md` with `## The world`, `## Parts list` by group, `## Size`,
the chapter table and the sources, and `PROGRESS.md`), `tools/timeline.mjs` (times without rendering),
`tools/stills.mjs` (PNG stills: `--times`, `--beats`, `--every` with `--from` / `--to` in seconds or m:ss; `--at
loop:textAt+1.5,library:at(lb)+1.8` moments named from a beat's own fields (a, b, moveEnd, settleEnd, revealEnd,
capIn, textAt, typedAt, readEnd, capOut, hand.a / land / end / out, at(item), out(item)); `--transitions` every camera
move, hand-off, the title morph and each chapter card's in and out at 0.1 s with 0.3 s either side; `--sheet` one
contact sheet of the stills, each tile labelled with its time and the texts on screen; `--lines` the vendored
line-end check on every frame, every floating end ringed and listed), `tools/crops.mjs` (the 4x crops: `--beats` /
`--times`, `--both` the partner palette, `--grid` every window of the world region that holds a part (a Hero's detail
pass), `--geom` the grid from the registered solids, `--part a,b` windows on named parts, `--out` per review round
with stable names `<cut>-<palette>-<beat>-<box>.png` and a `crops.json`; on a run dir, the make's record in
`<run>/<cut>/crops/`), `tools/parts.mjs` (the parts manifest by group at every caption; exits 1 under the floor or on
an empty group; a world without `World.parts` prints a note), `tools/qa.mjs --static <slug>` (pacing + layout QA of
both cuts and long-slower-than-short; a published topic is held to its day's QA version, `--current` to today's;
`tools/geom.mjs` and `tools/routes.mjs` are its pure depth-order, support and route checks, proved by
`tools/geom.test.mjs` and `tools/routes.test.mjs` with a planted fault and a clean twin each),
`tools/rules.mjs` (the topic paperwork: sources, trend, post copy, kit-only imports), `tools/make.mjs` (everything,
the crops step after the sheets included),
`tools/post.mjs` (the copy; `--check` checks a hand-edited post.md as written; optional `post` fields for a topic
that names a brand: `disclaimer` (description, suggested pinned comment, every vertical caption), `disclaimerShort`
(the X post), `pinned`, `sourcesLine` (the sources by publisher), `hashtagsX`, `youtubeTitleAlt`, `notes`; a narrated
language prints its translated copy and keeps the English legal line beside it), `tools/encode.mjs --shrink` (a
smaller copy of a delivered MP4), `tools/deliver.mjs` (DAILY.md step 7: the day's MP4s, sheets, `post-copy.md` and
`chapters.txt` copied to the session's scratchpad, their paths printed for SendUserFile, then the BRIEF: the tick
list of step 9 ticked from `run.json`, `qa.json`, the sync stamp, the ledger, `PROGRESS.md` and git; `--brief` prints
it alone), `tools/ledger.mjs` (`add` records the day with its QA version, minutes, tokens, page sha1, kit commit and
`kitDirty`; `--minutes` / `--tokens` by hand), `tools/session.mjs` (the day's active minutes and tokens from this
session's transcript; copied from the skill and modified, its notice at the top), `tools/subs.mjs` (SRT/VTT of a
cut), `tools/voice.mjs` (the narrated languages), `tools/identity.mjs` (dump and compare timeline + frame hashes
between two kit versions: the daily bracket for any kit change, both examples at `--every 10`, IDENTICAL or a listed
difference in `kit/CHANGELOG.md`), `tools/selftest.mjs` (`--voice`: only the voice step, against the mock; it spawns
every `tools/check-*.mjs`: `check-look.mjs` (the look batch: the tone rule in every palette, the four tones, the
levels, cavity, lit sides, the halo, the line tagging, the stamps and the registry), `check-adapter.mjs` (the
TypeScript adapter and `parts.ts` bundled from source: projection identity, chunk order, the memo's LRU, the wobble
refusal, bands, tags, every composition once and cut at its mounts, the vendored files byte-identical to the clone),
`check-motion.mjs` (the curves and the live smoothing), `check-qa.mjs` (QA v4's planted faults and clean twins: the
solid count, the line-end check on a page, depth-order, support and crowding on planted registries, the bump, pops)
and `check-tools.mjs` (crops, stills, parts, session, the scaffold, the ledger record, the BRIEF)). A kit drawing
change adds an option whose default is the old behaviour (the
examples rebuild identical, proved with `identity.mjs`); only a QA rule may change what an example fails, and then
it is versioned. See `DAILY.md` for the full day.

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
`QA_HISTORY`, and give it a planted fault and a clean twin in `tools/check-qa.mjs` (the QA lane's controls, run by the
selftest; `tools/geom.test.mjs`, `routes.test.mjs` and `session.test.mjs` are node:test files, `node --test
tools/*.test.mjs`), so a broken check cannot pass silently. QA v4 (the Anatomy Q batch, 19 Oct 2026, one bump) adds
the line-end check (`line-ends`, the vendored check with `LINE_OPTS`: `#stage`, tolerance 2, a fading line under .3
exempt), the depth-order check (`depth-order`) and the support listing (`support`), the route checks (`screen-folds`,
`crowding` with `K.allowCrowding` pairs listed as allowed, `self-overlap`), the `pops` line and the `lit` line (printed,
never failed, no version), and recounts `parts` in solids (`QA_SINCE.parts = 4`, `PARTS_MIN` 20); harness-evolution
(2026-10-21) shipped under v3 and is HELD, the examples stay at v2.
