# Website and studio integration — 21 September 2026

The two supplied HTML references informed navigation and direct editing. The existing Archie & Anie identity, isometric components, four semantic colour families, launch copy, provider routes and commerce behaviour are retained.

## Homepage

- Approved animated two-character header mark; versioned light/dark favicon.
- Calmer type scale, spacing and controls.
- Outcome-led hero: “Make complex workflows easy to follow.” Supporting copy covers architecture, user journeys, AI agents and business processes.
- Examples grouped into Architecture, UX journeys, AI & agents and Process flows.
- “Make this yours” opens the displayed example in the studio with its Markdown source.

## Studio

- Persistent Source/Components rail, canvas and contextual inspector; tabbed panels on narrow screens.
- All 193 classified components searchable by name and meaning.
- Direct node/edge selection, add/remove/connect, shape and copy edits, relationship/packet selection, source excerpts and interpretation notes.
- Dragging and keyboard nudging snap to a 30-unit grid; connections reroute orthogonally. Moves that overlap components or pull unrelated components into a group are rejected.
- Undo/redo, blank canvas, automatic arrangement, zoom/fit, selected-flow focus and light/dark canvas.
- Real playback clock with scrubbing, speed, restart, flow names and connected step inspection.
- Editable .archie.json downloads and validated reopening. Editing stays in memory; navigation away warns if changes have not been saved as a project.
- SVG, PNG, animated HTML and website embeds use the same saved node positions as the canvas. Visual exports respect flow focus; editable projects retain the full graph.
- Existing generation guardrails and DeepSeek/TypeSafe defaults are untouched. No new generation charges for editing or exports.

The source reference’s export buttons were placeholders. Deck-slide output is not promised or added. The editor retains the production graph budget of 15 components and 26 connections per canvas. Long PNGs scale down safely instead of allocating an unbounded bitmap.

## Verification

- TypeScript check and production build.
- 14 provided example projects saved and parsed, including disconnected tours normalized into connected paths.
- Empty drafts, immutable deletion, collision-safe flow IDs, unsafe import rejection, image-size bounds and SVG/HTML position parity.
- Existing component library: 193 components, 772 static variants and 772 animated variants; source artwork unchanged.
- Existing story suite: 10 checks passed.
- Independent boundary audit: 7 grouped examples, 220 accepted moves, 76 rejected unsafe moves, 74 deletion variants and 24 focused views. Light/dark and static/animated export geometry matched.
- Browser: rename/undo/redo, search/add, connect/edit/delete/undo, snapped drag, dark mode, scrub, real PNG download, editable project download and reopening.
- Mobile at 390×844: tabs, drag without inspector interruption, tap selection and connection creation. Desktop screenshot review at 1280×720.
