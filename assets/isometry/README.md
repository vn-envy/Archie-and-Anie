# Isometric Icon Set — 385 animated components

Isometric (30°) icons for architecture, frontend, process, AI, model-training, agentic, finance,
operations / supply-chain, growth, org, agent-cognition, manufacturing, physics, chemistry, life-science,
maths, learning, research, earth, resources and ecology diagrams, all on one grid. Each icon ships in six
states, as a still and as a self-contained animated SVG.

Licence: original work of the founder, not third-party material; see "Isometric icon library and kit shapes (LIC-5)" in
`THIRD_PARTY_NOTICES.md`.

## Files

```
index.json                 id, label, group and family for all 385 icons, plus the 6 states and 21 groups
clean/<state>/<id>.svg     still
animated/<state>/<id>.svg  same geometry + SMIL motion (loops, 3.6s)
source/                    generator for 193 of the icons: isogen.js core + 7 definition files (below)
REGISTRY.md                catalogue: every component, when to use it, which neighbour to pick instead
guidance.json              the same guidance per icon, machine-readable
CHANGES.md                 design system, rules, and changelog of the generator
INTEGRATION.md             how the supplied archive became these files
import-provenance.json     where these files came from (the archie-anie-v3 import)
```

`<state>` is one of `light`, `dark`, `light-active`, `dark-active`, `mono-light`, `mono-dark`. There is no
mono-active state. Groups: `architecture`, `frontend`, `process`, `ai`, `training`, `agentic`, `finance`,
`operations`, `growth`, `org`, `cognition`, `manufacturing`, `physics`, `chemistry`, `life_science`, `maths`,
`learning`, `research`, `earth`, `resources`, `ecology`. Families (colour): `blue`, `violet`, `teal`, `amber`; a red
(`hot`) and green (`go`) accent appear only where the real object is that colour, and coins are always `gold`. The
two mono states draw every family in the same greys: the MONO tokens in `lib/shapes/kit/mono.ts`. Wetland is the one
icon whose mono files use two greys outside them (#3a3f48 in mono-light, #d9dee6 in mono-dark).

## In the app

The app does not read these SVGs at run time. `node scripts/build-isometry-library.mjs` strips each file to its
inner `<g>` and writes `lib/architecture/isometry-data.json` (keyed by icon, then state), and renderers reach that
only through `artFor(id)` in `lib/art/source.ts`. See INTEGRATION.md for the import and gallery scripts.

## Source

`source/` holds the generator for 193 of the 385 icons. Load the files in this order, then call
`buildAll(states)`; later files override earlier ones by id:

```
isogen.js, icons-v7-arch.js, icons-v7-frontend.js, icons-v7-ai.js, icons-v7b-redesign.js,
icons-v8-future.js, icons-v9-business.js, icons-v9-growth-org-cognition.js
```

- The other 192 icons arrived as finished SVGs and have no source here.
- The definition files name a label and family for 73 icons; `index.json` supplies the rest.
- isogen.js itself knows only the four colour states.
- The files are reviewed, capability-free JavaScript. Run them only inside a `node:vm` context with code generation
  off.

`lib/shapes/kit/isogen.ts` is the TypeScript port (`createKit()`). It adds the two mono states and one shape,
`path()`: Bézier and arc curves kept as numbers, so the layout fits and centres them with the rest of an icon. Kit
shapes are built on it. `scripts/check-kit-golden.ts`, part of `check:engine`, proves two things:
- the port equals isogen.js for all 193 sourced icons in all 12 variants (6 states, still and animated);
- 178 of those icons reproduce the shipped files byte for byte, after the canonicalisation in plan decision D9.

The other 15, listed in `scripts/fixtures/kit-golden.json`, came in the v3 import redrawn by a generator revision
that is not in `source/`; 12 of them draw the person motif.

`scripts/import-isometry.py`, `scripts/recover-isometry-loops.mjs` and `scripts/validate-isometry-recovery.py` are
the September 193-icon import. They fail on the 385-icon library and are kept for provenance only.

## Use

```html
<img src="animated/light/database.svg" width="64" height="64" alt="Database">
```

- viewBox is `-65 -65 130 130`. Content is fitted to ~100–122 units so all icons carry equal visual mass. Render at
  48–128 px.
- Stroke is 1.7 units on faces; do not scale strokes independently.
- Use the `clean` set for print, favicons and anywhere motion is unwanted.
- The animated files are plain SMIL and do not respect reduced motion themselves. Gate them on
  `prefers-reduced-motion` in your host; the app's renderer shows the still instead
  (`lib/architecture/isometry-assets.ts`).
