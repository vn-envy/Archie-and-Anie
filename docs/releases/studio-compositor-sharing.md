# Studio compositor and sharing — 25 September 2026

The production studio now uses the same deterministic story player in its editor, standalone HTML and published presentations. Compose, Story and Full flow are explicit modes. Story can finish in full flow, with independent focus, explanations, looping, speed and reading-time controls.

Appearance is split into page Light/Dark, canvas Light/Dark, and component Light/Dark/Mono Light/Mono Dark. Individual components can override the default. Projects retain the palettes, playback settings and edits; older project files are migrated on import.

Local editing includes addition, replacement, connection rewiring, insertion, deletion, positioning and undo/redo without model calls. Editor capacity is 100 components and 300 connections; generation limits are unchanged. Inserting into a connection updates every affected animation tour.

SVG, PNG and self-contained animated HTML are visible downloads. Project saving and website embedding remain available from Export.

Sharing opens X or LinkedIn's user-reviewed composer and creates a public presentation with a 1200 × 627 PNG card. Those feeds do not execute interactive HTML; the animation runs on the linked presentation. An image-only native sharing/download option avoids publishing the diagram. No social post is submitted by the app.

Public snapshots exclude document source, evidence and interpretation notes, but include visible labels and descriptions. Publication is explicit. Same-origin enforcement, IP limits, bounded inputs, strict project validation, PNG framing and a nonce CSP protect the endpoints. Removal uses a hashed private capability; it can be retained locally or downloaded and restored. Revocation is idempotent. Logical BUCKET storage and the diagram_shares migration are required.

## Validation

- 31 contracts: player behavior, all 8 canvas/component combinations, per-node styles, legacy imports, insertion continuity, standalone script execution and safe text serialization.
- 19 existing example project round-trips plus deletion, collision, import and export checks.
- 38 existing security/credit scenarios and the legacy perpetual-credit migration check.
- 10 compiled local Worker API checks: CSRF, malformed bodies/PNG, publication, source stripping, social metadata, image storage, removal authorization and repeated removal.
- Browser: 16 page/canvas/component combinations; Prometheus and Tauri; component replacement, insertion, deletion, undo/redo, connection reversal, path preview, source modes, zoom, auto-arrange, transport, downloads, and project re-import.
- Public presentation player checked in the browser. SVG, PNG, HTML and project downloads reached Downloads. Opening downloaded HTML directly was blocked by browser URL policy; its shared-runtime equivalent and isolated script contracts passed.
- X/LinkedIn handoff reaches the platform sign-in/composer path. Posting itself was not exercised. Platforms control whether/when a preview card appears.
- Responsive CSS reviewed; the available browser viewport override continued to report 1280 px, so a real phone viewport was not verified.

No generation-provider or payment requests were made for these local checks. Editing consumes zero model tokens.
