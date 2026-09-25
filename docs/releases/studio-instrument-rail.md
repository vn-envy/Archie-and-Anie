# Studio instrument rail and coordinated palettes

The editor uses the approved narrow-rail layout: a 54px desktop header, a 52px tool rail, compact playback and a one-line component caption. Source, catalogue, inspector and advanced settings open over the edge without changing the drawing's dimensions. Page, canvas and component appearance live in a small Appearance popover. Direct SVG, PNG and Animation downloads stay visible.

Interactive framing excludes export-only legend and callout gutters while retaining node, boundary, route and label bounds. Full flow opens by default. Story and Compose remain available; zoom/pan, keyboard connection editing, history, source inputs, sharing and editable project files are preserved.

## Defaults and appearance

- Dark homepage: dark canvas, authored `mono-dark` components with white ink.
- Light homepage: light canvas, authored `mono-light` components with black ink.
- A changed homepage theme reapplies defaults on re-entry through an undoable edit. Changing the page theme inside the studio does not change the canvas. Imported projects keep their saved appearance.
- New generations/examples and blank projects use the current homepage theme.
- The selected component palette controls captions, connectors, arrowheads, packets, shadows, boundaries, selection and playback highlights. A node-specific override also updates incoming connections and packets.
- The original monochrome component SVG artwork is preserved; it is not recoloured using a blanket grayscale filter.
- SVG, PNG previews, animated downloads and shared presentations use the same palette tokens. Changing palette preserves the current playback position and pause state.

## Validation

Focused renderer/player/presentation contracts, TypeScript, production build, and browser checks at 1440×1024 and 390×844. Checked dark/light homepage entry, independent appearance controls, keyboard connection creation, undo, zoom retention, popup sizing, and the 15-component Prometheus example. Existing provider routes, pricing and homepage content are unchanged.
