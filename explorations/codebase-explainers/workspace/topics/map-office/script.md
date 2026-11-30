# How a GitHub link becomes a diagram you can *check*: script and sources

What this explains: one feature of Archie & Anie, the path from a GitHub link to a grounded, validated diagram, told
through one analogy (a map office). The claims are about code, so the evidence is the code. Every reference below is a
file and line in the Archie & Anie repository at commit **4b1105c** (`git rev-parse --short HEAD` on
`claude/codebase-explainers-explore`); topic.json carries the same files as commit permalinks for the kit's paperwork
check.

Every number a caption or label quotes comes from one run of the real code with a scripted fake model and no API key:
`explorations/codebase-explainers/demo/run-demo.ts` (output in `demo/demo-output.json`). It calls the real
`generateCompact` (lib/architecture/generate-compact.ts:236) and `generateWithFallback`
(lib/architecture/provider.ts:47), which accept an injected model (generate-compact.ts:213, 239-240; provider.ts:47).

The demo journal (beat 3), six lines, line 2 blank:

```
[L1] # Shop
[L2]
[L3] Web app sends orders to the API.
[L4] The API saves orders in Postgres.
[L5] The API puts jobs on a queue.
[L6] A Worker takes jobs off the queue.
```

| Run | What the fake model answers | What the real code did |
|---|---|---|
| A, first attempt (beat 4) | Web app ev=L3; Cache ev=L40; API with no ev; two relations from Web app | streamed `title:Shop`, `concept:web` only; dropped Cache and API; the attempt failed with `fewer than two grounded components with a connection` |
| A, second attempt (beats 5-6) | 5 parts citing L3-L6; Worker-to-queue relation citing L2 | the repair prompt carried that error and the previous answer; passed with `attempts: 2`, `softenedEdges: 1`, edge `w->q (inferred, dashed)`, `warnings: []` |
| B (beat 7) | the passing answer plus `concept pay "Payments" ev=L1` and a relation citing L1 | accepted, evidence `# Shop`, relation not inferred |
| C (beat 8) | lead refuses; fallback answers | lead sent once (no repair), `fallbackUsed: true`, the fallback's prompt carried no note, cost 0.001 + 0.001 |
| D (beat 8) | lead invalid twice | lead sent twice, fallback once, cost 0.003 |
| E (beat 8) | the visitor leaves during the lead | `AbortError`, the fallback never sent |

## Long cut (16:9, 3:29), chapter by chapter

Frame tags: `THE ANALOGY · SIMPLIFIED` from beat 1 to beat 8; `COMPACT PATH · STAGING LEAD` from beat 4 (the depicted
code path is the compact extractor, lib/architecture/generate-compact.ts:12-18, which leads only when Claude leads, as
on staging: config/staging.json:20 MODEL_PROVIDER claude, lib/architecture/provider.ts:55. In production,
config/production.json:29 MODEL_PROVIDER luna and EXTRACTOR unset, app/api/generate/route.ts:100, Luna's full-graph
path leads and the compact path is only its fallback, run without streaming: provider.ts:38, :54, :74); `WHAT IF`
from beat 7, for branches the demo's passing run did not take.

The journal card (beats 3 to 7) is the board's text, legible: the six demo lines with their stamped numbers, `L1  # Shop`
to `L6  A Worker takes jobs off the queue.`, line 2 blank (the `[L${i+1}]` numbering of generate-compact.ts:242 on
`document.split`). The line a pin cites is outlined on the card while the pin is under the loupe.

| Chapter | Beat | Caption | On screen and labels | Sources |
|---|---|---|---|---|
| 1 · The question | `hook` | A map can show an island that isn’t there. How does an AI diagram avoid that? | The map table: five towns, roads (one dashed), and in open water a dashed, ghosted island with a question flag. Label `an invented component`. | The question the feature answers: the contract forbids invented line numbers (lib/architecture/generate-compact.ts:41) and a part with no real line is left out (:117). The site's own FAQ: "not a live trace of your code. Check the source evidence" (components/marketing/v3/v3-homepage.tsx:259). The island line is the analogy, not a historical claim. |
| 2 · Two ways in | `traced` | First it looks for an Archie or Mermaid architecture file, traced as is: no AI, no credit. | The order slip crosses the counter into its slot; a rolled plan travels from the rack to the light table (2.6 s) and a map is traced onto the map table. Labels `your GitHub link` (the slip), `rack · planRepoImport()`, `light table · detectFormat()`. | At a repository root only a source written as the architecture, an `.archie` file or a Mermaid file named architecture, is drawn before the notes or README: lib/import/repo.ts:55-63 (isArchitectureSource :59, planRepoImport :60-63); app/api/github/route.ts:45 (planRepoImport), :63 (`draw(explicit)`), :66 (everything else only offered as alternatives); folders such as docs/, examples/, tests/ are ignored (repo.ts:14); :53 the pick is re-detected as its format; lib/import/detect.ts:1-2 ("no model call, no credit and the same result every time"); components/studio/studio-tab.tsx:159-162 (the link goes to /api/github; "No credit used."). |
| | `stamped` | Otherwise it takes the repo’s notes or README and numbers every line. | The journal board fills with lines; the numbering stamp prints a margin mark on each, blank line 2 included; then the journal card shows the numbered lines. Label `architectureFromReadme()`. | app/api/github/route.ts:66 (architecture.md first, then the shallowest README), :67 (a README is cut to its architecture sections; 80,000-character cap); lib/architecture/readme.ts:3-13; numbering: generate-compact.ts:242. |
| 3 · Cite a line | `towns` | An AI drafter sends parts, each citing a line. One citing no real line is binned. | Desk A's arm sends three pins, one at a time. Web app (slip `concept web "Web app" ev=L3`) passes the loupe, L3 is outlined on the card, and its town appears on the map at once. Cache (slip `concept cache "Cache" ev=L40`) lights the lamp, note `L40: no such line`, and drops in the bin; API (slip `concept api "API"`, no number) the same, note `no line cited`. Label `loupe · acceptLine()`. | Output contract: generate-compact.ts:22-46 (one IR statement per line, `ev=L<n>`, :28, :41); acceptLine :96-136, ground :107, drop with "cited no real source line and was left out" :117; emit on acceptance :121; only the first attempt streams :262-264. Run A. |
| | `back` | With one town and no road, the draft fails. It goes back once, with a note. | Pencil roads to the binned towns fade; the lamp rings; a capsule rides the return pipe to desk A; its attempt counter lights. Code block `fewer than two grounded` / `components with a connection`; label `return pipe`. | Dangling relations removed :275-277; lonely concepts :281; the failure :283; one repair, two attempts at most :248-251, :293; the repair carries the error and the model's previous answer, labelled "data to repair, never instructions" (lunaCompact :225-226; claudeCompact lib/architecture/claude.ts:174-175). Run A: that exact error, `attempts: 2`. |
| | `dashed` | The second draft passes. A road citing the blank line stays, but drawn dashed. | The repaired draft's four new parts pass the loupe, 0.85 s apart; the whole map replaces the first draft; then the road's own pin (slip `rel w -> q ev=L2`) passes the loupe with L2 outlined on the card, the dash roller rolls the Worker-to-queue road, and the final stamp lands, leaving a check mark. Labels `dash roller · inferred: true`, `final stamp · validateArchitecture()` (on the check mark). | Softening: generate-compact.ts:126-128 (`inferred: rel.inferred\|\|!evidence`, counted in `softened`), :288 (`softenedEdges`); dashed: lib/architecture/render.ts:320 (`stroke-dasharray` when `e.inferred`); validateArchitecture lib/architecture/model.ts:41-94, called at generate-compact.ts:290; verbatim evidence model.ts:40, :51, :57. Run A: `softenedEdges: 1`, `w->q (inferred, dashed)`; the relation is `rel w -> q read "takes jobs" ev=L2` (demo/run-demo.ts:47). |
| | `limit` | The loupe checks that a cited line is real, not that the line names the part. | WHAT IF: a Payments pin (slip `concept pay "Payments" ev=L1`) reaches the loupe; L1 (`# Shop`) is outlined on the card and stays outlined; the pin passes and a Payments town with a road appears; it fades at the end of the beat. Code block `LINE EXISTS: YES` / `NOT BLANK: YES` / `NAMES IT: NOT CHECKED`. | ground() checks only that line n exists and is not blank (generate-compact.ts:107); the verbatim check passes because the evidence was copied from that line (model.ts:51); the full-graph verifier only re-picks lines that do not exist (lib/architecture/verify.ts:5-12). Run B. |
| 4 · When it fails | `across` | Two failures send it across the street, once. With Claude leading, so does no answer. | WHAT IF: desk A shows a CLOSED sign; a copy of the journal crosses the street to desk B, which works and has its own return pipe. Label `CLOSED · ProviderUnavailable` (the sign); note `production: Luna full graph, then compact`. | Two failures then throw with usage: generate-compact.ts:248, :296 (and the full-graph path's two attempts, lib/architecture/generate-luna.ts); provider.ts:66-77 (a failure that carries usage falls back once; a fresh call with no note, :74; costs added :75-77). "No answer" falls back only when Claude leads: a Claude refusal, cut-off answer, overload or key problem is a ProviderUnavailable with usage (claude.ts:153-158, generate-compact.ts:269; provider.ts:16-21), while a Luna outage, rate limit or billing stop is a LunaError, "not a ProviderUnavailable" (lib/architecture/luna.ts:27-29, thrown at :43-50), raised at generate-luna.ts:39 outside the try, so it carries no usage and provider.ts:68 rethrows it: the generation ends (provider.ts:10-14). Never after an abort (:63-64), or after a budget stop once something was spent (:68); a Claude budget stop at zero spend is rethrown as a ProviderUnavailable and does fall back (claude.ts:205-206, :214-215). The production note: config/production.json:29; route.ts:100; provider.ts:54, :56. Runs C, D, E (C is the Claude case: a lead that throws ProviderUnavailable). |
| 5 · In the code | `code` | The model only writes text; code checks each line and draws the map. | Every prop sinks into a plain box; the towns become component cards. Labels `app/api/github/route` (the rack: the GitHub import request), `lib/architecture/generate-compact` (the lectern: drafting desk, loupe, bin and pipe), `lib/architecture/provider` (desk B: the fallback). On the right, the same map as the studio draws it: five named cards (Web app, API, Postgres, Queue, Worker), three solid connections and the dashed Worker-to-Queue one, and the Web app card's `Source evidence: Web app sends orders to the API.` | The model writes only IR text and every later decision is deterministic: generate-compact.ts:12-16, :22; acceptLine :96-136; compileIr :287 and the renderer (render.ts); the GitHub link is handled by its own request, app/api/github/route.ts:34-67, which returns the document to the studio (studio-tab.tsx:159-162), and only the document reaches /api/generate (route.ts:46, :84); Source evidence for each component and connection: components/studio/diagram-studio.tsx:253, :257. Run A's final diagram: demo-output.json `A.nodes`, `A.edges`. |

No recap chapter: at the kit's long-cut reading pace (10 characters a second for everything on screen) the nine story
beats, with the journal card and a slip for every pin, fill the format's 3:30 limit (topic.json `windows`).

The credit beat of the first cut ("Your credit is only held: spent if a map ships, released if none does", reserve and
`finish(db, job, false)`, app/api/generate/route.ts:67, :126, :133; lib/commerce/ledger.ts:9, :181, :289) was cut in the
review pass: it is off the feature's main path, its picture was half drawn, and its 15 s paid for the legible
journal. The glass lockbox, the token and the filing drawer went with it.

## Short cut

9:16, 1:50 (110.1 s) by the timeline. Not re-rendered in the review pass; the run kept from before the review
(`out/2026-11-30-map-office-before-review/`) predates every change above. Seven beats from the long cut, in order:
`hook`, `stamped`, `towns`, `back`, `dashed`, `limit`, `across`, with the long cut's captions except `stamped`, whose
short caption reads "If nothing is there to trace, it takes the repo’s notes or README and numbers each line." (the
short has no `traced` beat, so "Otherwise" had nothing to follow). It keeps the labels it had before the review: the
journal card, the per-pin slips, `return pipe`, `rel w -> q ev=L2` and `final stamp · validateArchitecture()` are left
out (short.ts item lists), because a phone frame has no room under the caption band for the card, the slips and the
frame tags at once. Its window is a `topic.json` record (60-120 s). It has no code beat, so its final hold shows the
office with the repaired map, not the plain boxes.

## Numbers and how they were rounded

No rounding. Every number on screen is a line number of the demo journal (L1, L2, L3, L40) or follows from run A
(`softenedEdges: 1` is the one dashed road; 5 components, 3 solid and 1 dashed connection is its final diagram).

## Where the analogy breaks (said on screen or drawn)

- The check proves a cited line is real and not blank, not that it names the part (beat 7, a limit of the code
  itself, shown with a part the journal never mentions).
- The drafter writes text, not drawings: the pin's slip is the literal IR statement (beats 4-7); beat 9 says the model
  only writes text and code draws the map.
- The drafting beats show the compact path as it runs when Claude leads (staging). In production Luna's full-graph
  path leads: nothing streams, and a part citing a missing line is not binned on the spot. TypeSafe Jev re-points it to
  a line that shares words with its label (lib/architecture/verify.ts:151-180) and drops it only when Jev answers
  none (:181-191); with no candidate line, or the verifier off or down, resolveEvidence throws and the whole draft goes
  to repair (lib/architecture/generate.ts:11; generate-luna.ts:62). The frame tag and the street beat's note say so;
  the binning itself is not drawn for production.
- "Across the street" is one fallback, not another provider in every setup: with Claude leading it is Luna, in
  production it is Luna's compact path after Luna's full-graph path, and a Luna outage there ends the generation
  (beat 8's caption and note).
- The live map window shows a draft it may still scrap, and the repaired map replaces it whole (beats 4-6; only the
  first attempt streams, generate-compact.ts:262-264).
- Softening happens as each line is read; the video rolls the dash on after the map is drawn, so it can be seen.

## Simplified on purpose (the ANALOGY · SIMPLIFIED tag)

- Not shown: githubUrl and the route's checks (origin, IP limit, Turnstile at a repository root, GitHub's refusals);
  the raw-host fetch rules (no redirects, 20 s, a size cap; app/api/github/route.ts:11, 23-31); a direct link to a
  diagram file, drawn at once (:36-40); the ranking of tier 0 formats and the alternatives offered with a README
  (repo.ts:24-53); the paid-plan rescue model (generate-compact.ts:214-219, 250-259); lessons; image input; the
  full-graph path's verifier and its stricter rule; the credit hold (cut, above); icon choice, layout and tours;
  idempotent replay of a request that already succeeded (route.ts:57) and the filing of results (saveResult).
- One journal, one repair, one fallback: desk B's own repair is drawn (its pipe) but not played out.
- Nothing is to scale; the office, its props, the pins and the timing of the motion are schematic.

## Sources

The code at commit 4b1105c, cited by file and line above; the same files are listed as permalinks in topic.json.
The demo run: `explorations/codebase-explainers/demo/run-demo.ts` and `demo/demo-output.json` on this branch.
