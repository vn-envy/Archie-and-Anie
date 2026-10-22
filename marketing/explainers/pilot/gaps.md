# Kit gaps found by the scene pilot

The pilot edits nothing in `kit/src/**` or `tools/**` (split plan S11). Each gap below is logged, not patched, with
what the pilot did instead. P4 decides each one when it ports the grammar to `lib/explainer/**`.

| # | Where | Gap | What the pilot does instead |
|---|---|---|---|
| G1 | `kit/src/runtime.ts` `cutFor` | The runtime mounts only `long`, `short` and the derived `x`. There is no `lesson` cut (S12: 60-90 s). | A lesson page mounts the lesson cut twice, as `long` (16:9) and `short` (9:16), in its own page (`spec-<id>-lesson`). Its CutSpec name stays `lesson`, so `windowOf` returns no window and the kit adds no breathing room. |
| G2 | `tools/qa.mjs` `limitsOf`, `tools/lib.mjs` `WINDOWS` | QA holds a cut to the long or short window (280-320 s, 120-170 s). A lesson cut (60-90 s) fails `duration` and `window` under them. | The lesson page's static QA runs every check; the two window checks are read against 60-90 s by `pilot/tools/qa-spec.mjs` and reported as such. Every other check is the kit's, unchanged. |
| G3 | `marketing/explainers/package.json` | zod (S12's strict schema) is the product's dependency, not the kit's. | `pilot/tools/lib.mjs` resolves the product's pinned zod 3.25.76 read-only from the shared install. Nothing is installed and no lockfile changes. P4's port to `lib/explainer/**` has zod already. |
| G4 | kit has no ShapeSpec loader | A `prop` may name a `cs_` shape (C.2), but the kit cannot draw a ShapeSpec: the compiler is product code (`lib/shapes/compile.ts`). | v0 draws a prop as its `form` (a box or a cylinder) and keeps the `cs_` id for P4, which has the shape compiler. |
| G5 | `kit/src/timeline.ts` (the grammar's drives) | A drive cannot depend on which beats a cut holds. Lava's `setup` fills the reservoir to 0.62 in `recharge` only when `tilt` follows (else to 1), and stops the fountain at the end of `drain` only when `stop` is not in the cut (the short cut). | The short cut's fountain stops at the start of `reset` (a drive there, a no-op in the long cut). The X trim fills to 0.62. Timing is unchanged; only the picture differs. P4 decides whether a drive may name a condition. |
| G6 | the grammar's drives | A drive goes to a value, never by an amount: lava's final hold swells the summit by 0.15 from wherever the cut left it. | The hold drives the swell to 1 in every cut. |
| G7 | `kit/src/phen.ts` `current`, `palette.ts` `markOn` | `markOn('power', fill)` can return a colour under 3:1 on the cable's own fill (2.69:1 on the lit power fill in colour-light). | compile.ts picks the first of markOn, the power stroke, the structure stroke and the ink that keeps 3.2:1 on the fill, and passes it as the current's colour. |
