# Redrawing four shipped examples: the proposal (Q-V4)

**Status:** proposal, 22 Oct 2026, WS-F. Revised the same day after a content review and an integration review.
Nothing is edited yet: no example file and no golden changes in this run. The edit comes in wave 3 (days 19-20), by
whichever route the integrator confirms first (finding 7).

**The owner's answer (Q-V4, 21 Oct), as the integrator log records it:** "Examples now, the rest in P4. In P3, WS-F
redraws dify-frontend, dify-ux-flow, tauri and dify-process with distinct pictures wherever an honest one exists. The
redraws are new example files with their own pins; the frozen originals stay as check-render-golden's inputs.
Same-kind parts may share a picture only when it is true of all of them, such as Postgres and MySQL as databases."
The log's 22 Oct entry ("Where the gallery lists its examples") then chose another route: redraw in place, with frozen
copies as the golden inputs. This proposal follows the 22 Oct route. The two texts conflict (finding 7).

**Files:** `public/examples/{dify-frontend,dify-ux-flow,tauri-detailed,dify-process}.json` at 918d26a (unchanged since
8a68dbc). "tauri" means `tauri-detailed.json`, the file the studio's loader opens for tauri (studio-tab.tsx:149).

**Pictures:** `sheet.png` in this folder shows only the components that share a picture today. Its panels have no
titles. From top to bottom they are:
1. dify-frontend today, as proposed, and with the owner's options;
2. dify-ux-flow today, and as proposed;
3. tauri-detailed today, as proposed (no change), and with the owner's option;
4. dify-process today, and as proposed.

---

## In short

- **19 repeats become 14.** A repeat is one more component drawn with a picture that a different thing in the same
  diagram already uses. dify-frontend goes from 7 to 5, dify-ux-flow from 4 to 3, tauri-detailed stays at 4, and
  dify-process goes from 4 to 2.
- **5 components get a new picture.** Each passes two tests. The catalogue meaning describes the component's main job,
  as its description and source document state it. And the label the renderer prints under the node (the catalogue
  label, such as "ADAPTER / BRIDGE") is a true claim about it.
- **4 more picks are options for the owner, not proposed.** Three picture one duty of a Dify panel, not the panel:
  AllStartBlocks as `start`, ToolBrowser as `filter` and DataSources as `search`. One pictures a different thing: TAO
  as `compositor`. With all four, 14 repeats become 10.
- **The 14 repeats left are each true of every component that shares them.** For example, BlockSelector, ToolBrowser,
  DataSources, AllStartBlocks and Snippets are all reusable UI components of the block selector. The library has no
  picture of "a panel", "a row" or "a card's content". Each share is listed below with the reason it stays.
- **Only `icon` changes in the diagram.** No label, description, kind, id, edge, flow or position changes. Checked on
  copies: every node's layout point is identical, each redraw passes `validateArchitecture` and the project round trip,
  and no new picture is already used in its diagram. The redraw also records each change in the file's `review` record
  (finding 6).
- **The pick is the honest picture, never just a different one.** Where I found no honest distinct picture, the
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
- **What counts as honest:** the catalogue meaning (`catalog` in `lib/architecture/icon-catalog.ts`, whose own entries
  override the isometry catalogue's) must describe the component's main job, as its description and the source
  document state it. A picture of one of its duties, or of the things it lists, fails. So does a picture that only
  matches a word in the label: `session` is a user's login session, not Dify's "popup session".
- **The printed label:** in a software diagram the renderer prints the catalogue label under each node. So a pick is
  also a printed claim about the component's role. AllStartBlocks as `start` would print "START / TRIGGER" on a panel
  that lists triggers and is not one.
- **Within one diagram:** a new picture must not already be drawn there for something else, or it would only move the
  repeat.
- I worked from the four files, their source documents (`public/examples/*.md` and the linked READMEs) and the
  catalogue. No held-out file was opened.

## dify-frontend (13 components; `component` ×7, `library` ×2)

| Component | Today | Proposed | Why |
|---|---|---|---|
| BlockSelector | component | **component** (keeps it) | It is the canonical entry component (source: "`index.tsx` is the canonical entry for the main `BlockSelector` component"). A reviewer set `component` on the record. |
| BlockSelectorPanels | component | **compositor** | It "owns one mounted popup session" and holds one panel per tab. Its edges read "contains tool tab panel", "contains sources tab panel" and so on. The compositor's meaning is "arranges panes, regions or layers on a surface", and it prints "COMPOSITOR": it places the tab panels in the one popup. A moderate pick, since it shows one panel at a time. (`session` was rejected: it pictures a user's login session.) |
| ToolPanel | component | **bridge** | Its only stated job is adapting: it "adapts installed-tool queries and delegates to the tool browser", and its edge reads "adapts queries into". The bridge's meaning is "binds or adapts two interfaces", and it prints "ADAPTER / BRIDGE". (`tool` was rejected: it pictures an agent calling a tool, not a panel.) |
| ToolBrowser | component | **component** (keeps it). Option: `filter` | It "owns tool category, view, marketplace search, and tool-list presentation". `filter` ("filter/sort controls"; prints "FILTER / SORT") pictures one or two of those four duties, not the browser. |
| DataSources | component | **component** (keeps it). Option: `search` | It "owns local source filtering and datasource marketplace search". It has the diagram's only edge to Remote marketplace ("debounced marketplace search"). But ToolBrowser owns a marketplace search too, and the source says "each tab keeps independent search and tag state". `search` ("user enters a search"; prints "SEARCH INPUT") pictures the search box, one of its two duties. |
| AllStartBlocks | component | **component** (keeps it). Option: `start` | It "owns trigger providers and trigger-specific expansion state": it is the Start tab's panel, which lists a workflow's start triggers. `start` would print "START / TRIGGER" and colour the node as a coordination step, but the panel is not a trigger. |
| Snippets | component | **component** (keeps it) | It owns snippet tags, pagination, insertion and a preview handle. No library picture shows a snippet list. |
| PopoverTrigger (Dify UI) | library | **library** (keeps it) | A trigger primitive from the Dify UI library. `click` would be honest, but PreviewCardTrigger already uses it, so the repeat would only move. If the owner lets the redraw correct PreviewCardTrigger (see "Seen in passing") and it gets an honest picture of its own, `click` is free for PopoverTrigger, and this share goes. |
| Dify UI popover API | library | **library** (keeps it) | The positioning API of the same Dify UI library. `library` is true of both: both are pieces of one shared library that the selector imports. |

Result: 7 repeats → 5 as proposed, or 2 with all three options. `component` stays true of every panel that keeps it:
each is a reusable UI component of the selector.

## dify-ux-flow (11 components; `component` ×5)

| Component | Today | Proposed | Why |
|---|---|---|---|
| Block Selector | component | **compositor** | The "root Block Selector surface that hosts the tab list, panel and rows". Arranging regions on one surface is the compositor's own meaning, and "COMPOSITOR" is a true label for it. |
| Active panel | component | **component** (keeps it) | The "panel content shown for the currently selected tab". No library picture shows a panel. |
| Block row | component | **component** (keeps it) | A "row carrying one selection or insertion action"; the three row structures branch from it. No library picture shows a row. |
| Compound row | component | **component** (keeps it) | A "non-interactive container with separate primary and secondary buttons". No library picture shows it. |
| Preview card content | component | **component** (keeps it) | The preview card's content. `preview` is honest, but PreviewCard root already uses it, so the repeat would only move. |

Result: 4 repeats → 3. The four that keep `component` are all reusable UI components, so the picture is true of each.
They are the clearest case for P4's badge, which can number instances of one kind.

## tauri-detailed (12 components; `library` ×3, `bridge` ×2, `compiler` ×2)

| Component | Today | Proposed | Why |
|---|---|---|---|
| TAO | library | **library** (keeps it). Option: `compositor`, not recommended | A "cross-platform Rust library for creating and managing application windows". `compositor` means "arranges panes, regions or layers on a surface", and in operating-system terms a compositor is the system's window compositor, which TAO is not. The node would print "COMPOSITOR", a false claim. |
| WRY | library | **library** (keeps it) | A "cross-platform WebView rendering library". `runtime` (which includes webview engines) belongs to OS Webview, the engine WRY drives, and that is the exact match. |
| @tauri-apps/api | library | **library** (keeps it) | A "TypeScript library giving the frontend JS endpoints". `client` would say it is the frontend itself, which it is not. `bridge` is honest (it binds JS to Rust), but it would join a share that is already true of two Rust crates. |
| tauri-runtime | bridge | **bridge** (keeps it) | The "glue layer between Tauri Core and lower-level webview libraries": the bridge picture exactly. |
| tauri-runtime-wry | bridge | **bridge** (keeps it) | The implementation of that glue for WRY ("implements tauri-runtime"). The bridge picture is true of both. `plugin` was rejected: in a Tauri diagram "plugin" means a Tauri plugin (such as the file-system plugin), which this crate is not. |
| tauri-macros | compiler | **compiler** (keeps it) | It turns macros into code at build time: the compiler picture's own meaning. |
| tauri-codegen | compiler | **compiler** (keeps it) | It "embeds assets and generates the Config struct from tauri.conf.json at build time", which is code generation. The catalogue rules out `transform` and `builder` for code generation, and `schema` pictures the struct, not the generator. True of both. |

Result: 4 repeats → 4. `library` is true of TAO, WRY and @tauri-apps/api: all three are libraries that Tauri builds on
or ships. No honest distinct picture was found for any of the seven.

## dify-process (11 components; `service`, `worker`, `library` and `storage` ×2 each)

| Component | Today | Proposed | Why |
|---|---|---|---|
| shellctl server | service | **service** (keeps it) | The "main server binary exposing the agent HTTP API". |
| snapshot endpoints | service | **checkpoint** | "Home snapshot save/restore endpoints": `POST /v1/snapshot/save` and `/restore` (source, "Home snapshot"). Saving a copy to restore later is the checkpoint picture's meaning ("saves a dashed copy"), and it prints "CHECKPOINT". |
| process runner | worker | **worker** (keeps it) | It "bootstraps and executes agent commands / jobs": a background worker exactly. |
| runner-exit recorder | worker | **observation** | The "post-drain SQLite exit recorder for runner exits"; its edge reads "records exits into SQLite". `observation` means "the record fills; use for observation, data collection", and it prints "OBSERVATION / RECORD": the recorder watches runner exits and fills a record of each. The first draft's `sink` is withdrawn: a sink "sends data out to a destination system" and prints "SINK / EGRESS", a drain, while the recorder keeps records. `ledger` fits its "audit trail" use, but it prints "LEDGER / ACCOUNTING", which is wrong here. |
| internal implementations | library | **library** (keeps it) | "Internal implementation packages used by the binaries." |
| modernc.org/sqlite | library | **library** (keeps it) | A pure-Go SQLite driver. A reviewer changed it from `database` to `library` on the record. True of both: both are Go packages the binaries import. |
| Home filesystem | storage | **storage** (keeps it) | The runtime user's `$HOME` tree. |
| output / stderr logs | storage | **storage** (keeps it) | `output.log` and `stderr.log`. No library picture shows a log file. `storage` (files) is true of both: both are files on the runtime's disk. |

Result: 4 repeats → 2.

## For the owner's 5-minute look

The 5 proposed picks and the 4 options, in `sheet.png`. My recommendation for each option is "no". The owner may weigh
variety against a partial picture differently.

| Component | Option | For | Against |
|---|---|---|---|
| AllStartBlocks (dify-frontend) | `start` | It lists the workflow's start triggers. | It prints "START / TRIGGER" on a panel that is not a trigger. |
| ToolBrowser (dify-frontend) | `filter` | Category and view are filter controls. | It pictures one or two of four duties; "view" is not a filter. |
| DataSources (dify-frontend) | `search` | Its only outside edge is the marketplace search. | It pictures the search box, one of two duties, and ToolBrowser has the same duty. |
| TAO (tauri-detailed) | `compositor` | TAO manages application windows on the desktop. | A compositor is the system's window compositor, which TAO is not; it prints "COMPOSITOR". |

Please also look at the two proposed picks with the most judgement in them: BlockSelectorPanels as `compositor`, and
the runner-exit recorder as `observation`. And at dify-ux-flow's four remaining `component` cards, the weakest result.

## The shares that stay, as a list for the redraw's lint

These are the shares the redraw keeps because the picture is true of all the components that share it. A lint over the
redrawn files should accept these and fail any other (the same rule as check-templates' `shares`):

- dify-frontend: `component` (block_selector, tool_browser, data_sources, all_start_blocks, snippets_panel);
  `library` (popover_trigger, dify_ui_popover_api).
- dify-ux-flow: `component` (active_panel, block_row, compound_row, preview_content).
- tauri-detailed: `library` (wry, tao, tauri_api); `bridge` (tauri_runtime, tauri_runtime_wry); `compiler`
  (tauri_macros, tauri_codegen).
- dify-process: `library` (internal_impl, sqlite_driver); `storage` (home_storage, output_logs).

If the owner takes an option, its node leaves the share it is listed in.

## Seen in passing (not shared, so not proposed)

Three pictures that are not repeats, but are weaker than they could be. They are for the owner's eye only. The Q-V4
redraw covers shared pictures, so I change none of them.
- dify-frontend's PreviewCard is drawn as `tooltip`. The catalogue's `preview` is "hover card; distinguish from
  tooltip". A reviewer chose `tooltip` on the record.
- dify-frontend's PreviewCardTrigger is drawn as `click`. The source calls it a focusable payload with an open delay
  (`delay={150}`, `closeDelay={150}`) and mentions "hover/focus reveal", which describes a hover or focus card, not a
  click. Correcting it would free `click` for PopoverTrigger (above).
- dify-ux-flow's PreviewCardTrigger is drawn as `tooltip`, the same question.

---

## Every reader of public/examples

Line numbers are at 918d26a. "The four" means the redraw targets.

**What a visitor sees**

| Reader | What it reads | What a redraw in place does |
|---|---|---|
| `components/studio/studio-tab.tsx:30` (`EXAMPLES`) and `:149` (`loadExample`) | Four chips: v3-01, v3-02, v3-05 and dify-ai. The loader fetches `/examples/<id>.md` and `.json`, and maps tauri and prometheus to `-detailed`. | **None of the four is listed** (finding 1). The loader would serve the redraws only if one of them were listed. P1 watches this file. |
| `app/page.tsx:19` (`personaExamples`) and the homepage persona buttons (`components/marketing/v3/v3-homepage.tsx`) | v3-01 to v3-05, through `TabHandle.loadExample`. | Not the four. |
| The static files `/examples/<id>.json` and `.md` | Served as they are from `public/`. | Anyone who opens the address gets the redraw. |
| `public/examples/DIFY-ATTRIBUTION.md` | Says "The studio examples were manually reviewed". | Stays true if the redraw records its changes in each file's `review` (finding 6). |
| `public/showcase/` (SVG, HTML and PNG in light and dark, and `manifest.json`) | Copies rendered from nine examples, tauri and dify-ux-flow among them. The manifest lists each example's `icons`. | **The copies keep the old pictures** (finding 3). Written by `scripts/benchmark/publish-isometry.mjs`. `marketing/teaser` copies the PNGs. |

**Pinned checks (8.4 step 7)**

| Reader | What it reads | What a redraw in place does |
|---|---|---|
| `scripts/check-render-golden.ts:53-58` (`goldenInputs`), digests in `scripts/fixtures/render-golden.json` | All 19 files; it asserts 19. The digests are keyed `examples/<file>` and frozen at 8a68dbc. | Fails for the four. **This is the integrator's 22 Oct route:** frozen copies become the check's inputs (finding 4). |
| `scripts/check-share-render.ts:152`, digest in `scripts/fixtures/share-renders.json` | Only prometheus.json, **tauri.json** and v3-01. | tauri-detailed's redraw leaves it as it is. A redraw of tauri.json would change a pinned digest (finding 2). |
| `scripts/check-resolver.ts:406` and `:431-434`, the profile-1 snapshot (`profile1-snapshot.json`) | The label, description and kind of every node in the 19, keyed `projects/<file>/<node>`; an unrecorded key fails at `:470`. | Unchanged, as long as only `icon` changes. Any edit to a label, description or kind fails it (finding 5). A new example file adds new keys and fails it too (finding 7). |
| `scripts/benchmark/diagram-lint.ts:51` | All 19; the totals must equal base. | Unchanged: it reads no icon, and the layout points are identical (checked). |

**Checks that read every file, which the redraws must still pass**

- `scripts/check-share-render.ts:24`, `:29`, `:59` and `:115`: the public copy is the same, fits share limits and has no
  card clashes.
- `scripts/check-ir.ts:75`: a lossless IR round trip and the same SVG.
- `scripts/check-studio.ts:14` and `:34-35`: version-1 and version-2 project round trips.
- `scripts/check-render-markers.ts:20`: the first six files `readdirSync` returns, dify-frontend among them today.
- `scripts/check-live-workflows.mjs:23`: the showcase's nine, which reads tauri.json and dify-ux-flow.json (flows only).
- `scripts/studio/presentation-contract.cjs:23-24`: tauri-detailed.json (insertion keeps every tour; round trip).

**Numbers that will move (reported, not gated)**

- `scripts/check-resolver.ts:279-287`: the resolver's agreement with the examples' icons. It is printed (and written
  with `--out`), not asserted. Each redrawn pick moves its "same" count.
- `docs/evaluations/icon-variety-2026-10-21/examples-repeats.json` (38 repeats in 19 examples) becomes the "before"
  record. `docs/evaluations/icon-resolver-2026-09-27/agreement.json` records the old agreement.

**Readers that take an example by name**

- `scripts/benchmark/video-export.mjs:19` reads `public/examples/<--example>.json` (default deno). It is an offline
  benchmark against a running app. Run with one of the four, it would export the redraw.
- Readers of other examples, unaffected: `scripts/check-shapes-browser.mjs:79` (prometheus, v3-03);
  `scripts/check-persistence.mjs:79` (v3-02); `scripts/check-startup.ts:202` and `:231` (prometheus, v3-01);
  `scripts/check-switches.ts:608` (prometheus, the R21 rows); `scripts/smoke-staging.mjs:118` (prometheus);
  `scripts/benchmark/check-visual-upgrade.mjs:23-24` and `check-granularity.mjs:10` (tauri.json, not `-detailed`);
  `scripts/eval-claude.ts:32-33` and `scripts/benchmark/e1-extractor.ts:31-32` (the `.md` sources only);
  `scripts/benchmark/isometry-live.mjs:11` and `:15` (dify-ux-flow.json as its old baseline, and the `.md`; offline);
  `scripts/benchmark/run.mjs:14` and `granularity.mjs:13` (the `.md` sources).

**Writers that would overwrite a redraw if run again**

- `scripts/benchmark/dify.mjs:18` writes `public/examples/dify-<view>.json` and `.md` for all six Dify views, from its
  records in `../outputs/dify-benchmark` (a model run makes any that are missing). It would overwrite **dify-frontend,
  dify-ux-flow and dify-process**. dify-frontend and dify-process came from it (6d66ad3, 17 Sep), with their `review`
  records added by hand.
- `scripts/benchmark/publish-isometry.mjs:19` writes tauri.json, **tauri-detailed.json**, **dify-ux-flow.json** and the
  showcase. It last wrote both targets (1553868, 21 Sep).
- `scripts/benchmark/run.mjs:19` writes `<id>.json` from a model run. `scripts/benchmark/granularity.mjs:22` and
  `refine-granularity.mjs:13` write `-detailed.json`. `scripts/benchmark/fetch-corpus.py:7` writes the `.md` sources.
  `scripts/benchmark/publish-dify.mjs:14` writes only `DIFY-LICENSE.txt`.

None runs in a check. The redraw should add a line to the header of `dify.mjs` and `publish-isometry.mjs` (and of
`run.mjs` and the two granularity scripts) saying the four are hand-redrawn, or the next benchmark run will undo them.

---

## Findings for the integrator

1. **The route's premise does not hold.** The 22 Oct log entry says "the gallery then shows the redraws with no change
   to studio-tab.tsx". But since 5f716d0 (1 Oct) the studio lists four examples: v3-01, v3-02, v3-05 and dify-ai. The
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
   (the share digest, check-visual-upgrade, check-granularity, check-live-workflows, the showcase manifest) still sees
   the old pictures. As proposed, tauri-detailed has no pick, so this matters only if the owner takes the TAO option.
3. **The showcase copies go stale.** `public/showcase/{tauri,dify-ux-flow}-{light,dark}.{svg,html,png}` and the
   manifest's `icons` lists hold today's pictures. `publish-isometry.mjs` cannot be rerun as it is: it reads
   `../outputs/isometry-live` and loads sharp from a fixed path on another machine. Re-rendering the copies needs an
   owner for `public/showcase/**`, which section 8.3 does not name.
4. **Keep the golden keys.** `goldenInputs` reads `public/examples` and asserts 19 files, keyed `examples/<file>`. The
   frozen-copy route should read the four from the copies and the other 15 from `public/examples`, so that the keys and
   `render-golden.json` stay byte-identical. The copies need a home that check-render-golden owns (for example
   `scripts/fixtures/render-golden/examples/`). Their sha256 should be asserted equal to the 8a68dbc originals.
5. **Change only `icon` in the architecture.** The profile-1 snapshot reads label, description and kind; layout and
   lint read positions and labels. A redraw that touches anything else breaks a pin. The redraw should come with a
   check that each redrawn file equals its frozen copy except `icon` on the nodes listed above and the file's
   `review` record, plus the share lint above.
6. **Record the redraw in each file's `review`.** dify-frontend and dify-process carry `review.iconCorrections`
   (`{node, before: {icon, kind}, after: {icon, kind}}`); dify-ux-flow and tauri-detailed carry `review.edits` (one
   sentence each). The redraw should add one entry per changed node, so that DIFY-ATTRIBUTION.md's "manually reviewed"
   stays true and the next reader can see what changed. No check reads `review`, so the lint in finding 5 must allow
   these additions.
7. **Which text governs: new files or a redraw in place?** The 21 Oct log entry and p3-icon-variety.md section 15 say
   "new example files with their own pins", and section 15 amends section 6's row to "unchanged in place; redrawn copies
   added by WS-F". The 22 Oct log entry says "redraw in place", with frozen copies as check-render-golden's inputs. New
   files in `public/examples` would fail `goldenInputs` (it asserts 19), add strict keys to check-resolver's profile-1
   snapshot (`:406`, failing at `:470` until the snapshot is rewritten), change diagram-lint's totals (`:51`), and may
   change which six files check-render-markers reads (`:20`). The integrator should say which text governs before
   wave 3.
8. **Owner review.** The picks are mine alone. A 5-minute look at `sheet.png` before wave 3 would settle the options
   and the two judgement picks above.

## How this was checked

On in-memory copies only (no file written), with `public/examples` at 918d26a. The probe below checks, for the proposed
picks and then for the proposed picks plus every option:
- every pick is a catalogue id and names a node in its file;
- no pick is already drawn for another component in the same diagram;
- each copy equals its original except `icon` on the picked nodes;
- `layout()` gives identical points for every node;
- `validateArchitecture` passes, and `project()` round-trips through `parseProject`;
- repeats among different things, by V2's narrow key: 19 to 14 as proposed, 19 to 10 with every option.

Save it as a `.mts` file anywhere and run `node --import tsx <file>` from the repository root. It takes the key from
`scripts/build-templates.ts` (`thingKey`, the draft WS-A ships as `lib/ir/icon-variety.ts`).

```ts
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const at=(p:string)=>import(resolve(p));
const {iconIds,nodeIcon}=await at('lib/architecture/icon-catalog.ts');
const {layout}=await at('lib/architecture/render.ts');
const {validateArchitecture}=await at('lib/architecture/model.ts');
const {project,parseProject}=await at('lib/studio/project.ts');
const {thingKey}=await at('scripts/build-templates.ts');
const proposed:Record<string,Record<string,string>>={
 'dify-frontend':{block_selector_panels:'compositor',tool_panel:'bridge'},
 'dify-ux-flow':{block_selector:'compositor'},
 'tauri-detailed':{},
 'dify-process':{snapshot_api:'checkpoint',runner_exit_recorder:'observation'},
};
const options:Record<string,Record<string,string>>={
 'dify-frontend':{all_start_blocks:'start',tool_browser:'filter',data_sources:'search'},
 'tauri-detailed':{tao:'compositor'},
};
const repeats=(a:any)=>{const g=new Map<string,string[]>();for(const n of a.nodes)g.set(nodeIcon(n),[...g.get(nodeIcon(n))??[],n.label]);
 return [...g].filter(([,ls])=>new Set(ls.map(thingKey)).size>1).map(([p,ls])=>({p,ls,n:new Set(ls.map(thingKey)).size-1}));};
const all=Object.fromEntries(Object.keys(proposed).map(id=>[id,{...proposed[id],...options[id]}]));
for(const [name,set] of [['proposed',proposed],['proposed + every option',all]] as const){
 let before=0,after=0;
 for(const [id,pick] of Object.entries(set)){
  const a=JSON.parse(readFileSync(`public/examples/${id}.json`,'utf8')).architecture,b=structuredClone(a);
  for(const [nid,icon] of Object.entries(pick)){
   assert((iconIds as readonly string[]).includes(icon),`${icon} is a catalogue id`);
   assert(a.nodes.some((n:any)=>n.id===nid),`${id}: ${nid} is a node`);
   assert(!a.nodes.some((n:any)=>n.id!==nid&&nodeIcon(n)===icon),`${id}: ${icon} is not drawn for anything else`);
   b.nodes.find((n:any)=>n.id===nid).icon=icon;
  }
  const strip=(x:any)=>({...x,nodes:x.nodes.map(({icon:_,...n}:any)=>n)});assert.deepEqual(strip(b),strip(a),`${id}: only icon changes`);
  assert.deepEqual([...layout(b).points],[...layout(a).points],`${id}: every layout point is the same`);
  validateArchitecture(b);const p=project(b);assert.deepEqual(parseProject(JSON.stringify(p)),p,`${id}: the project round-trips`);
  const ra=repeats(a),rb=repeats(b),count=(r:any[])=>r.reduce((s,x)=>s+x.n,0);before+=count(ra);after+=count(rb);
  console.log(`${name}: ${id}: ${count(ra)} -> ${count(rb)}; still shared: ${rb.map(r=>`${r.p} (${r.ls.join(', ')})`).join('; ')||'none'}`);
 }
 console.log(`${name}: repeats among different things, ${before} -> ${after}`);
}
```

The sheet was rendered with `renderSvg` at `animated: false`, then sharp, from a scratch script that is not committed.
