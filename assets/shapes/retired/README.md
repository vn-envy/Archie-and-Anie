# Retired kit shapes

The kit-shape registry (`lib/shapes/registry-data.json`) is append-only (docs/strategy/p2-explain-foundation-plan.md,
D5 and D17). A shape's id is `cs_` plus 12 hex digits of the sha256 of its spec, so changing a shipped spec in any way,
one number or one key, makes a new shape with a new id. Stored projects and shares name the old id, and must keep
drawing exactly as they did.

So a shipped shape is never edited or deleted. To change one:

1. Move its current file from `assets/shapes/<name>.json` into this folder, unchanged. Keep the file name, or add a
   suffix such as `<name>.v1.json`.
2. Write the new spec as `assets/shapes/<name>.json`.
3. Run `npm run build:shapes`, then `node --import tsx scripts/check-shapes.ts`.

A retired spec stays in the registry under its id: it parses, compiles and renders as before, and
`scripts/fixtures/shapes-golden.json` keeps pinning its bytes. It is only hidden from the picker (it has no name).
`scripts/build-shapes.ts` refuses to drop or alter any id the previous registry holds, and refuses to retire an id
that was never shipped.
