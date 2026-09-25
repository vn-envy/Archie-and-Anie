# Canvas-first studio layout

The studio now opens with a full-width canvas. Source, component library and story outline share one optional drawer. Selecting a node or edge opens its contextual inspector; only one drawer is shown at a time.

SVG, PNG and Animation downloads remain directly available beside Share. Save/Open project, website embed and new canvas are in the keyboard-accessible Project menu. Appearance & layout, Playback options and Scene details are collapsible. Compose retains a flow selector within Scene details and connection settings.

The studio reuses the homepage's serif title and brand stack, sans-serif controls, neutral light/dark surfaces, and pill-shaped actions. Page, canvas and component appearance remain independent.

## Verification

- TypeScript and whitespace checks pass.
- Browser checks on the development preview at 1280×900, the normal 704×776 view, and 390×844. No horizontal document overflow at phone width; the phone canvas is 368×462 pixels with playback visible.
- Prometheus: 15 components and 18 connections. Verified source modes, example loading, node editing, per-node appearance, add/delete, undo/redo, connection settings, editing flow selection, outline-to-library shortcut, zoom and full-flow playback.
- All four component palettes select correctly. Page and canvas themes are independent. Appearance, Playback and Scene disclosures expand/collapse; playback toggles and speed select correctly.
- SVG, PNG, animated HTML and editable project downloads succeed. Share dialog opens; no public shares or social posts were created during this layout pass.
- Closing drawers and Escape restore toolbar focus. The covered phone canvas is hidden from focus/navigation. The project menu uses the existing Radix dropdown primitive.
- No browser JavaScript errors observed. No model calls, generation credits, payment changes or backend changes in this pass.
