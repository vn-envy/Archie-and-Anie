# Redrawing four shipped examples: the proposal (Q-V4)

**Status:** proposal, 22 Oct 2026, WS-F. Nothing is edited yet: no example file and no golden changes in this run. The
edit comes in wave 3 (days 19-20), by the route the integrator logged on 22 Oct ("Where the gallery lists its
examples").

**The owner's answer (Q-V4, 21 Oct):** "Examples now, the rest in P4. In P3, WS-F redraws dify-frontend, dify-ux-flow,
tauri and dify-process as new example files with distinct pictures wherever an honest one exists. The frozen originals
stay as golden inputs. Same-kind parts may share a picture only when it is true of all of them."

**Files:** `public/examples/{dify-frontend,dify-ux-flow,tauri-detailed,dify-process}.json` at 61187eb. "tauri" means
`tauri-detailed.json`, the file the studio's loader opens for tauri (studio-tab.tsx:149).

**Pictures:** `sheet.png` in this folder shows every component that shares a picture today. There are two panels per
example, today's above the proposed one, in this order: dify-frontend, dify-ux-flow, tauri-detailed, dify-process.

---

## In short

- **19 repeats become 10.** A repeat is one more component drawn with a picture that a different thing in the same
  diagram already uses. dify-frontend goes from 7 to 2, dify-ux-flow from 4 to 3, tauri-detailed from 4 to 3 and
  dify-process from 4 to 2.
- **9 components get a new picture.** Each is the library's own picture of what that component does, taken from its
  description in the file and in the source document.
- **The 10 repeats left are all true of every component that shares them.** For example, four parts of the Block
  Selector are all reusable UI components, and the library has no picture of "a panel", "a row" or "a card's content".
  Each one is listed below with the reason it stays.
- **Only `icon` changes.** No label, description, kind, id, edge, flow or position changes. Checked on copies: every
  node's layout point is identical, each redraw passes `validateArchitecture` and the project round trip, and no new
  picture is already used in its diagram.
- **The pick is the honest picture, never just a different one.** Where I could find no honest distinct picture, the
  component keeps the shared one, and this says so.
- **One finding changes the plan's premise.** None of the four examples is in the studio's example list or the
  homepage's persona buttons today. Redrawing them in place does not, on its own, change what a visitor sees in the
  studio (finding 1).

## How I chose

- **The rule (p3-icon-variety.md V1, and the owner's Q-V4 answer):** two different things never share a picture, unless
  the picture is true of both. "The same thing" uses the narrow key (V2): labels equal after lower case, punctuation,
  "a / an / the" and plurals. No two components in these four files are the same thing by that key.
- **Which component keeps the picture:** the one the picture describes best. Where a reviewer chose that picture on
  the record (the file's `review.iconCorrections`), that choice stands.
- **What counts as honest:** the catalogue entry's own meaning (`lib/architecture/icon-catalog.ts`) must describe what
  the component does, as its description and the source document state it. A picture that only matches a word in the
  label is not honest. For example, `session` is a user's login session, not Dify's "popup session".
- **Within one diagram:** a new picture must not already be drawn there for something else, or it would only move the
  repeat.
- I worked from the four files, their source documents (`public/examples/*.md` and the linked READMEs) and the
  catalogue. No held-out file was opened.

## dify-frontend (13 components; `component` ×7, `library` ×2)

| Component | Today | Proposed | Why |
|---|---|---|---|
| BlockSelector | component | **component** (keeps it) | It is the canonical entry component (source: "`index.tsx` is the canonical entry for the main `BlockSelector` component"). A reviewer set `component` on the record. |
| BlockSelectorPanels | component | **compositor** | It "owns one mounted popup session" and holds one panel per tab. Its edges are "contains tool tab panel", "contains sources tab panel" and so on. The compositor picture is panes arranged on one surface: that is what it does. (`session` was rejected: it pictures a user's login session.) |
| ToolPanel | component | **bridge** | Its only stated job is adapting: it "adapts installed-tool queries and delegates to the tool browser", and its edge reads "adapts queries into". The bridge picture is an adapter between two interfaces. (`tool` was rejected: it pictures an agent calling a tool, not a panel.) |
| ToolBrowser | component | **filter** | It "owns tool category, view, marketplace search, and tool-list presentation". Category and view are filter and sort controls, which is the filter picture's meaning. |
| DataSources | component | **search** | It "owns local source filtering and datasource marketplace search". It is the one component in the diagram that issues the marketplace search: its edge to Remote marketplace reads "debounced marketplace search". |
| AllStartBlocks | component | **start** | It "owns trigger providers": it is the Start tab, which lists a workflow's start triggers. The start picture is a workflow's entry trigger. Its label makes clear it is the panel of them, not a trigger itself. |
| Snippets | component | **component** (keeps it) | It owns snippet tags, pagination, insertion and a preview handle. No library picture shows a snippet list. `component` is true of it and of BlockSelector: both are reusable UI components of the selector. |
| PopoverTrigger (Dify UI) | library | **library** (keeps it) | A trigger primitive from the Dify UI library. `click` would be honest, but PreviewCardTrigger already uses it, so the repeat would only move. |
| Dify UI popover API | library | **library** (keeps it) | The positioning API of the same Dify UI library. `library` is true of both: both are pieces of one shared library that the selector imports. |

Result: 7 repeats → 2. The legend gains "Coordination & decisions" (the start picture's family).

## dify-ux-flow (11 components; `component` ×5)

| Component | Today | Proposed | Why |
|---|---|---|---|
| Block Selector | component | **compositor** | The "root Block Selector surface that hosts the tab list, panel and rows". Arranging regions on one surface is the compositor picture's meaning. |
| Active panel | component | **component** (keeps it) | The "panel content shown for the currently selected tab". No library picture shows a panel. |
| Block row | component | **component** (keeps it) | A "row carrying one selection or insertion action"; the three row structures branch from it. No library picture shows a row. |
| Compound row | component | **component** (keeps it) | A "non-interactive container with separate primary and secondary buttons". No library picture shows it. |
| Preview card content | component | **component** (keeps it) | The preview card's content. `preview` is honest, but PreviewCard root already uses it, so the repeat would only move. |

Result: 4 repeats → 3. The four that keep `component` are all reusable UI components, so the picture is true of each.
They are the clearest case for P4's badge, which can number instances of one kind.

## tauri-detailed (12 components; `library` ×3, `bridge` ×2, `compiler` ×2)

| Component | Today | Proposed | Why |
|---|---|---|---|
| TAO | library | **compositor** | A "cross-platform Rust library for creating and managing application windows". Windows are panes on the desktop's surface, which is what the compositor picture shows. Caveat: in operating-system terms a compositor is the system's window compositor, which TAO is not. If the owner reads the picture that way, TAO keeps `library`. |
| WRY | library | **library** (keeps it) | A "cross-platform WebView rendering library". `runtime` (which includes webview engines) belongs to OS Webview, the engine WRY drives, and that is the exact match. |
| @tauri-apps/api | library | **library** (keeps it) | A "TypeScript library giving the frontend JS endpoints". `client` would say it is the frontend itself, which it is not. `bridge` is honest (it binds JS to Rust), but it would join a share that is already true of two Rust crates. `library` is true of it and of WRY: both are libraries Tauri ships. |
| tauri-runtime | bridge | **bridge** (keeps it) | The "glue layer between Tauri Core and lower-level webview libraries": the bridge picture exactly. |
| tauri-runtime-wry | bridge | **bridge** (keeps it) | The implementation of that glue for WRY ("implements tauri-runtime"). The bridge picture is true of both. `plugin` was rejected: in a Tauri diagram "plugin" means a Tauri plugin (such as the file-system plugin), which this crate is not. |
| tauri-macros | compiler | **compiler** (keeps it) | It turns macros into code at build time: the compiler picture's own meaning. |
| tauri-codegen | compiler | **compiler** (keeps it) | It "embeds assets and generates the Config struct from tauri.conf.json at build time", which is code generation. The catalogue rules out `transform` and `builder` for code generation, and `schema` pictures the struct, not the generator. True of both. |

Result: 4 repeats → 3.

## dify-process (11 components; `service`, `worker`, `library` and `storage` ×2 each)

| Component | Today | Proposed | Why |
|---|---|---|---|
| shellctl server | service | **service** (keeps it) | The "main server binary exposing the agent HTTP API". |
| snapshot endpoints | service | **checkpoint** | "Home snapshot save/restore endpoints": `POST /v1/snapshot/save` and `/restore` (source, "Home snapshot"). Saving a copy to restore later is the checkpoint picture's meaning. |
| process runner | worker | **worker** (keeps it) | It "bootstraps and executes agent commands / jobs": a background worker exactly. |
| runner-exit recorder | worker | **sink** | The "post-drain SQLite exit recorder". Its edge reads "records exits into SQLite". It sends records out to a store and is not where they are queried: the sink picture's meaning. (`ledger` was considered and rejected: its picture is accounting.) |
| internal implementations | library | **library** (keeps it) | "Internal implementation packages used by the binaries." |
| modernc.org/sqlite | library | **library** (keeps it) | A pure-Go SQLite driver. A reviewer changed it from `database` to `library` on the record. True of both: both are Go packages the binaries import. |
| Home filesystem | storage | **storage** (keeps it) | The runtime user's `$HOME` tree. |
| output / stderr logs | storage | **storage** (keeps it) | `output.log` and `stderr.log`. No library picture shows a log file. `storage` (files) is true of both: both are files on the runtime's disk. |

Result: 4 repeats → 2.

## The shares that stay, as a list for the redraw's lint

These are the shares the redraw keeps because the picture is true of all the components that share it. A lint over the
redrawn files should accept these and fail any other (the same rule as check-templates' `shares`):

- dify-frontend: `component` (block_selector, snippets_panel); `library` (popover_trigger, dify_ui_popover_api).
- dify-ux-flow: `component` (active_panel, block_row, compound_row, preview_content).
- tauri-detailed: `library` (wry, tauri_api); `bridge` (tauri_runtime, tauri_runtime_wry); `compiler` (tauri_macros,
  tauri_codegen).
- dify-process: `library` (internal_impl, sqlite_driver); `storage` (home_storage, output_logs).

## Seen in passing (not shared, so not proposed)

Three pictures that are not repeats, but are weaker than they could be. They are for the owner's eye only. The Q-V4
redraw covers shared pictures only, so I change none of them.
- dify-frontend's PreviewCard is drawn as `tooltip`. The catalogue's `preview` is "hover card; distinguish from
  tooltip". A reviewer chose `tooltip` on the record.
- dify-frontend's PreviewCardTrigger is drawn as `click`. The source calls it a focusable payload with an open delay
  (`delay={150}`, `closeDelay={150}`) and mentions "hover/focus reveal", which describes a hover or focus card, not a
  click.
- dify-ux-flow's PreviewCardTrigger is drawn as `tooltip`, the same question.

---

## Every reader of public/examples

Line numbers are at 61187eb. "The four" means the redraw targets.

**What a visitor sees**

| Reader | What it reads | What a redraw in place does |
|---|---|---|
| `components/studio/studio-tab.tsx:30` (`EXAMPLES`) and `:149` (`loadExample`) | Four chips: v3-01, v3-02, v3-05 and dify-ai. The loader fetches `/examples/<id>.md` and `.json`, and maps tauri and prometheus to `-detailed`. | **None of the four is listed** (finding 1). The loader would serve the redraws only if one of them were listed. P1 watches this file. |
| `app/page.tsx:19` (`personaExamples`) and the homepage persona buttons (`components/marketing/v3/v3-homepage.tsx`) | v3-01 to v3-05, through `TabHandle.loadExample`. | Not the four. |
| The static files `/examples/<id>.json` and `.md` | Served as they are from `public/`. | Anyone who opens the address gets the redraw. |
| `public/showcase/` (SVG, HTML and PNG in light and dark, and `manifest.json`) | Copies rendered from nine examples, tauri and dify-ux-flow among them. The manifest lists each example's `icons`. | **The copies keep the old pictures** (finding 3). Written by `scripts/benchmark/publish-isometry.mjs`. `marketing/teaser` copies the PNGs. |

**Pinned checks (8.4 step 7)**

| Reader | What it reads | What a redraw in place does |
|---|---|---|
| `scripts/check-render-golden.ts:53-58` (`goldenInputs`), digests in `scripts/fixtures/render-golden.json` | All 19 files; it asserts 19. The digests are keyed `examples/<file>` and frozen at 8a68dbc. | Fails for the four. **This is the integrator's route:** frozen copies become the check's inputs (finding 4). |
| `scripts/check-share-render.ts:152`, digest in `scripts/fixtures/share-renders.json` | Only prometheus.json, **tauri.json** and v3-01. | tauri-detailed's redraw leaves it as it is. A redraw of tauri.json would change a pinned digest (finding 2). |
| `scripts/check-resolver.ts:146` and `:174-176`, the profile-1 snapshot (`profile1-snapshot.json`) | The label, description and kind of every node in the 19. | Unchanged, as long as only `icon` changes. Any edit to a label, description or kind fails it (finding 5). |
| `scripts/benchmark/diagram-lint.ts:51` | All 19; the totals must equal base. | Unchanged: it reads no icon, and the layout points are identical (checked). |

**Checks that read every file, which the redraws must still pass**

- `scripts/check-share-render.ts:24`, `:29`, `:59` and `:115`: the public copy is the same, fits share limits and has no
  card clashes.
- `scripts/check-ir.ts:75`: a lossless IR round trip and the same SVG.
- `scripts/check-studio.ts:14` and `:34`: version-1 and version-2 project round trips.
- `scripts/check-render-markers.ts:20`: the first six files, dify-frontend among them.
- `scripts/check-live-workflows.mjs:23`: the showcase's nine, which reads tauri.json and dify-ux-flow.json (flows only).
- `scripts/studio/presentation-contract.cjs:23`: tauri-detailed.json (insertion keeps every tour; round trip).

**Numbers that will move (reported, not gated)**

- `scripts/check-resolver.ts:40-51`: the resolver's agreement with the examples' icons. It is printed, not asserted.
  Each redrawn pick moves its "same" count.
- `docs/evaluations/icon-variety-2026-10-21/examples-repeats.json` (38 repeats in 19 examples) becomes the "before"
  record. `docs/evaluations/icon-resolver-2026-09-27/agreement.json` records the old agreement.

**Readers of other examples, unaffected**

`scripts/check-shapes-browser.mjs:79` (prometheus, v3-03); `scripts/check-persistence.mjs:79` (v3-02);
`scripts/check-startup.ts:202` and `:231` (prometheus, v3-01); `scripts/check-switches.ts:608` (prometheus, the R21
rows); `scripts/smoke-staging.mjs:118` (prometheus); `scripts/benchmark/check-visual-upgrade.mjs:23` and
`check-granularity.mjs:10` (tauri.json, not `-detailed`); `scripts/eval-claude.ts:32-33` and
`scripts/benchmark/e1-extractor.ts:31-32` (the `.md` sources only); `scripts/benchmark/isometry-live.mjs:11`
(dify-ux-flow.json as its old baseline, offline).

**Writers that would overwrite a redraw if run again**

`scripts/benchmark/publish-isometry.mjs:19` writes tauri.json, tauri-detailed.json, dify-ux-flow.json and the showcase.
`scripts/benchmark/run.mjs:19` writes `<id>.json` from a model run. `scripts/benchmark/granularity.mjs:22` and
`refine-granularity.mjs:13` write `-detailed.json`. `scripts/benchmark/fetch-corpus.py:7` writes the `.md` sources. None
runs in a check. A redraw should add a line to each script's header saying the four are hand-redrawn, or the next
benchmark run will undo them.

---

## Findings for the integrator

1. **The route's premise does not hold at 61187eb.** The log says "the gallery then shows the redraws with no change to
   studio-tab.tsx". But since 5f716d0 (1 Oct) the studio lists four examples: v3-01, v3-02, v3-05 and dify-ai. The
   homepage's persona buttons open only v3 files. Before 1 Oct the studio listed tauri and dify-ux-flow, and the
   pre-v3 homepage (removed 15 Oct, 337565f) listed them too. dify-frontend and dify-process were added on 17 Sep
   (6d66ad3) as reviewed Dify comparisons, and no file under `app/` or `components/` has ever named them
   (`git log -S`). A visitor meets the four today only by address, or as the showcase copies (tauri and dify-ux-flow
   only). So a redraw in place reaches no studio surface on its own.
   - **Ask the owner** where they saw the overused pictures. The icon-variety design guessed dify-frontend and
     dify-ux-flow from the counts alone.
   - If the answer is the studio, a redrawn example must join `EXAMPLES`. studio-tab.tsx is on P1's watch list, so that
     waits for the sync (day 17).
   - If the answer is the showcase, the four need fresh showcase renders (finding 3).
2. **tauri.json and tauri-detailed.json are byte-identical today** (15,041 B). Redrawing only `-detailed` keeps
   share-renders.json pinned, which is right. But afterwards the two files differ, and every reader of `tauri.json`
   (share digest, check-visual-upgrade, check-granularity, check-live-workflows, the showcase manifest) still sees the
   old pictures. The redraw commit should say this in its message.
3. **The showcase copies go stale.** `public/showcase/{tauri,dify-ux-flow}-{light,dark}.{svg,html,png}` and the
   manifest's `icons` lists hold today's pictures. `publish-isometry.mjs` cannot be rerun as it is: it reads
   `../outputs/isometry-live` and loads sharp from a fixed path on another machine. Re-rendering the copies needs an
   owner for `public/showcase/**`, which section 8.3 does not name.
4. **Keep the golden keys.** `goldenInputs` reads `public/examples` and asserts 19 files, keyed `examples/<file>`. The
   frozen-copy route should read the four from the copies and the other 15 from `public/examples`, so that the keys and
   `render-golden.json` stay byte-identical. The copies need a home that check-render-golden owns (for example
   `scripts/fixtures/render-golden/examples/`). Their sha256 should be asserted equal to the 8a68dbc originals.
5. **Change only `icon`.** The profile-1 snapshot reads label, description and kind; layout and lint read positions and
   labels. A redraw that touches anything else breaks a pin. The redraw should come with a check that each redrawn file
   equals its frozen copy except `icon` on the nodes listed above, plus the share lint above.
6. **Owner review.** The picks are mine alone. TAO as `compositor` has a caveat. The four dify-ux-flow parts that keep
   `component` are the weakest result. A 5-minute look at `sheet.png` before wave 3 would settle both.

## How this was checked

On in-memory copies only (no file written), with `public/examples` at 61187eb:
- every pick is a catalogue id, and names a node in its file;
- each copy equals its original except `icon` on the picked nodes;
- `layout()` gives identical points for every node;
- `validateArchitecture` passes, and `project()` round-trips through `parseProject`;
- no pick is already drawn for another component in the same diagram;
- repeats among different things (the narrow key): 19 before, 10 after.

The probe and the sheet script are builder scratch files, not committed. The sheet was rendered with `renderSvg` at
`animated: false`, then sharp.
