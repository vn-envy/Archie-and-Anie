# Isometric replacement integration

The user-provided ZIP in outputs is the source of truth. This asset directory preserves the supplied clean SVGs and restores the animated SVGs from preview/*.txt. The archive's animated/*.svg files had their SMIL removed. No supplied artwork was redesigned or recoloured.

- `python3 scripts/import-isometry.py` imports and validates the source ZIP without executing its scripts.
- `node scripts/build-isometry-library.mjs` rebuilds the renderer data, gallery and exports under outputs/isometry-library.
- `node --import tsx scripts/check-component-library.mjs` validates coverage, static bounds and diagram rendering.
- `node scripts/check-component-gallery.mjs` validates every animation in Chrome plus playback and reduced motion.
- Copy svg/, animated/, png/, index.html, index.json, catalog.json, README.md and import-provenance.json from that output into public/icon-library. Do not publish QA screenshots or integration test diagrams.

isometry-catalog.ts supplies the 27 new roles. Existing 94 IDs retain their order for saved graph compatibility; source groups and colour families are authoritative. shapes.ts delegates to isometry-assets.ts for both picker and diagram rendering; the old ux-shapes and frame definitions are historical and are no longer part of the live render path.

Inline loops share the diagram SMIL clock, including speed scaling. Static exports and reduced-motion views use the supplied clean geometry. Native loops describe component behavior; the existing packet animation still describes diagram flow.
