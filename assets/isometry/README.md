# Isometric Icon Set — 193 animated components

Isometric (30°) icons for architecture, frontend, process, AI, model-training, agentic, finance,
operations / supply-chain, growth, org and agent-cognition diagrams — enough to draw a service
architecture, a P&L, a last-mile network or a memory paper on one grid. Each icon ships in four colour states, as a still and as a self-contained animated SVG.

## Files

```
icons/index.json                 id, label, group, family for all 193 icons
icons/clean/<state>/<id>.svg     still
icons/animated/<state>/<id>.svg  same geometry + SMIL motion (loops, 3.6s)
iso-icon.js                      <iso-icon src="…"> web component (inlines the SVG, hover lift,
                                 prefers-reduced-motion, SMIL clock fallback for stalled hosts)
IsoIcon.jsx                      React wrapper with the same behaviour
tools/                           generator — isogen.js core + icon definitions; concatenate in
                                 the order listed in CHANGES.md and call buildAll(states)
REGISTRY.md                      catalogue: every component, when to use it, which neighbour to pick instead
CHANGES.md                       design system, rules, and changelog
```

`<state>` is one of `light`, `dark`, `light-active`, `dark-active`. Groups: `architecture`,
`frontend`, `process`, `ai`, `training`, `agentic`, `finance`, `operations`, `growth`, `org`, `cognition`. Families (colour): `blue`, `violet`, `teal`,
`amber`; a red (`hot`) and green (`go`) accent appear only where the real object is that colour.

## Use

```html
<img src="icons/animated/light/database.svg" width="64" height="64" alt="Database">
```
```html
<script src="iso-icon.js"></script>
<iso-icon src="icons/animated/dark/gateway.svg" style="width:64px;height:64px"></iso-icon>
```

- viewBox is `-65 -65 130 130`; content is fitted to ~100–122 units so all icons carry equal
  visual mass. Render at 48–128 px.
- Stroke is 1.7 units on faces; do not scale strokes independently.
- Use the `clean` set for print, favicons and anywhere motion is unwanted. The animated files are
  plain SMIL; they honour nothing themselves — wrap with `iso-icon.js` or gate on
  `prefers-reduced-motion` in your host.
- The `preview/` folder is `.txt` mirrors of the animated set for one review host that
  sanitises served `.svg`; it is not needed for use.
