# Studio design and motion pass

The studio now composes the installed shadcn controls with Archie & Anie's existing typography, neutral surfaces and four component palettes. The editor keeps its compact header and tool rail; optional controls live in panels and anchored popovers.

| Before | After | Why |
| --- | --- | --- |
| Mixed native selects, pill treatments and simulated switches | Shared Select, Toggle Group, Switch, Tooltip, Input, Textarea and searchable Command controls | Consistent geometry, focus states and keyboard semantics |
| A long component replacement dropdown | Searchable, classified picker with matching icon previews | Faster replacement across 385 components |
| Imprecise overlay and press behavior | Short transitions, anchored overlays and immediate keyboard actions | Clear feedback without delaying frequent actions |
| Panels could lose keyboard context | Keyboard entry into inspector fields, focus restoration after closing and node nudges | Keep editing predictable |
| Cast ellipses underneath every diagram node | Shadow-free component rendering, with authored face shading preserved | Cleaner isometric diagrams in all four palettes |
| Carousel animated position and width for 700ms | Transform-based movement for 280ms | More direct movement without animating layout width |

Motion follows the Emil design engineering skill. Reduced-motion rules cover portaled controls too. UI transitions exclude draggable diagram nodes so they continue to track the pointer directly.

## Scope

- Shared renderer: live studio, generated SVG, PNG, animated HTML and new share renders.
- Existing showcase assets: 18 SVGs, 18 animated HTML files, and 18 regenerated 2400px PNGs have their cast shadows removed.
- Authored component paths, internal face shading and animation loops are preserved.
- GitHub diagram synchronization is documented separately as backlog in `backlog-github-sync.md`; no connection, billing or automatic update feature is enabled.
- Previously downloaded assets and existing stored public shares are immutable and are not rewritten.

## Verification

- TypeScript: `npx tsc --noEmit` passed.
- Studio checks: 19 example round-trips plus immutable edits, position/export parity, collision checks, unsafe import rejection and PNG bounds passed.
- Story checks: 10 graph, scenario, import, escaping and project integrity checks passed.
- Browser: mobile and 1440×900 layouts, all four component palettes, independent light/dark page and canvas, playback switches, speed selection, Compose/Story/Full flow selection, component replacement search, library filtering, keyboard inspector entry, close/escape focus return, arrow-key positioning, drag/undo, story next-step and share dialog dismissal checked.
- Homepage carousel and FAQ interactions checked; no horizontal document overflow at desktop width.
- SVG export button invoked with no new application error; the in-app browser did not emit a download event, so filesystem download completion was not verified in that browser. Renderer/export parity is covered by the studio checks.
- Source scan found no remaining renderer cast-shadow references in public SVG/HTML assets.

No provider API calls were required for this UI pass.
