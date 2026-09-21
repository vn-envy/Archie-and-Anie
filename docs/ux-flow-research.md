# UX stories: research, scope and verification

Research date: 2026-09-20. This is a local implementation, not a production deployment.

## Positioning

Do not claim nobody makes UX flows or animated website demos. Flowmapp combines user-flow planning and wireframes. Arcade provides interactive and autoplay embeds plus video exports. Supademo provides embedded, interactive product demonstrations. Eraser covers editable technical diagrams and advertises interactive explainers.

Our intended distinction: compose the user action, visible interface response and optional system context into a portable product story before a live product or recording exists. This is a hypothesis about a useful combination, not a proven exclusive capability or a quality-superiority claim.

Sources:
- https://www.flowmapp.com/
- https://www.arcade.software/
- https://docs.arcade.software/kb/build/interactive-demo/share
- https://supademo.com/features/embed
- https://docs.eraser.io/architecture-diagram-syntax
- https://docs.eraser.io/export

## Implemented scope

The existing single-page architecture studio remains. The UX stories workspace adds 18 deterministic SVG screen patterns: welcome, sign-up, sign-in, permission, search, filter, dashboard, table, detail, upload, editor, AI conversation, checkout, approval, progress, empty, error, success. Four starter journeys plus the two complex fixtures use these same primitives. No per-screen generation API calls are required.

Scenes expose action, response, optional system explanation, display copy, duration and optional architecture edge. Users can add, remove and reorder scenes. Disconnected adjacent architecture edges are explicitly flagged. Imported architecture behaviour is never automatically claimed to be real UX: the visible-response field is marked as a draft.

Publication: brand text and accent; hero, documentation/mobile and slide compositions; customer or technical audience; static SVG/PNG, self-contained animated HTML, responsive iframe embed, local editable project, publishing ZIP, browser-recorded WebM. Mobile HTML reflows into a narrow scene. WebM is recorded in real time and cancels on tab hiding. No external playback calls, fonts or trackers are added.

Customer files omit system context and edge IDs, including project JSON and embedded HTML. They do not detect secrets in user-authored screen copy. Save a technical project separately if it must retain internal context. Architecture project files are technical source files and retain their source evidence.

Eraser import is a strict, deterministic subset: node declarations, display labels, up to two nested group levels and single directed > or < edges. It rejects unsupported syntax, group connections, unclosed groups and oversized graphs. Styling/icons/links are replaced or omitted with explicit warnings; component roles initially remain neutral for manual review. There is no claim of full Eraser format compatibility. Save/reopen works for both architecture JSON and story JSON.

Full architecture remains available. Focus flow is an explicit subgraph view; it does not mutate the source graph. Exports follow that selected view. UX scenes handle dense presentations without shrinking the entire map to illegibility.

## ChatGPT/Codex fixture

The 15-node, 22-edge, five-boundary authored graph covers user experience, Codex workflow, skills, MCP, computer use, permissions, workspace, testing, Sites and an abstract inference boundary. Three authored paths connect correctly. A ten-scene illustrative journey and a four-scene tool-recovery journey test screen narration.

This is not an official OpenAI architecture or a reverse-engineered internal serving system. The product capabilities below are documented; the exact sequencing and component boundaries in the fixture are authored for testing. Inference infrastructure, model routing, queues and hardware are deliberately unspecified. MCP and computer use are alternatives, not mandatory stages. Publication is separately authorised.

Official capability sources read:
- https://developers.openai.com/codex/skills — reusable instructions/resources; progressive loading.
- https://developers.openai.com/codex/mcp — tool and context integration.
- https://developers.openai.com/api/docs/guides/tools-computer-use — actions and returned observations in a tool loop.
- https://developers.openai.com/api/docs/guides/streaming-responses — incremental response output.
- https://learn.chatgpt.com/docs/sites — create/refine/save/deploy hosted outputs.

## Live provider benchmark

Input: `docs/chatgpt-codex-architecture.md`, an authored public conceptual description.
DeepSeek Flash returned 15 nodes, 20 edges and five boundaries in 62,442 ms, one attempt. Estimated cost from current code pricing: $0.00965103. Input 3,441 tokens (2,560 cached); output 15,852 tokens. TypeSafe's conditional repair layer ran locally and found no repairs: zero external TypeSafe requests, zero repair cost. This does not exercise the TypeSafe network endpoint, production wallet, Turnstile or checkout.

The first generated tour contains discontinuities at steps 8 and 9; the MCP and computer-use loops are connected. Structural validation and quote grounding do not prove semantic correctness. The editor now identifies discontinuities. Do not call this a wholly deterministic AI extraction pipeline: rendering and validation are deterministic; extraction remains probabilistic. The output token usage is close to the existing 16,000 ceiling, so this test does not establish comfortable capacity for larger documents.

Raw result, cost report and rendered output are under `../outputs/ux-stories/` from the application directory. The hand-authored 22-edge stress fixture and the 20-edge model extraction are distinct tests.

## Checks

Run `node --import tsx scripts/check-story.mjs` for graph/flow integrity, project validation and roundtrip, strict import, stripping hidden customer metadata, injection escaping, and generated component artifacts. Run `node scripts/check-story-browser.mjs` with the configured local dev server for real browser editing, downloads, mobile layout, reduced-motion, network-free playback, focused subgraph and WebM checks. The browser script uses the installed local runtime's Playwright package.

TypeScript, targeted ESLint and the production build are part of verification. Mobile editing uses internal scrolling; the desktop workspace stays within the viewport. No payment settings, credit expiry, provider defaults or deployment were changed.

## Next design iteration

The library is an authored schematic UI kit, not a screenshot clone or full interactive app simulator. It currently offers one global story with selectable scenarios rather than a clickable branching narrative. Imported diagrams exceeding the architecture limit must be scoped before import. Brand controls do not yet include uploaded logos or fonts. Backend nodes appear as explanatory context in UX scenes; they are not a synchronised miniature live topology. Validate these specific needs with the first publishing users before expanding the editor into a full design tool.
