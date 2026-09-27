# Three goals: current state, diagnosis and next roadmap

27 September 2026. Analysis and proposal only. Production, providers, pricing, the launch offer and hosting were not changed.

The three goals:

1. **Engine.** Be the best at generating reliable, consistent diagrams from the component library, at the lowest cost per generation, using a deterministic engine wherever possible.
2. **Studio.** Keep the studio simple but give it a wow moment, and make sharing to social platforms effortless. Every share is free marketing and a way for users to show off.
3. **Pro.** Offer a paid tier with advanced features: follow code changes and adjust the architecture diagram automatically.

## Summary

- **One change serves all three goals: make an intermediate representation (IR) the spine of the product.** Deterministic compilers read sources into the IR and turn the IR into diagrams. The LLM stops writing the whole diagram. It becomes a narrow extractor of meaning, plus a closed-choice tie-breaker when the deterministic stages cannot decide.
- **Today one model call makes every decision at once.** It picks the components, the icon (one of 385), the relationships, the regions, the tours and all the text. Its output tokens, mostly reasoning, account for about 97% of the cost, and they also make up the 22–66 second wait. The decisions that failed review were icon choice, structure and tour coverage. A deterministic stage can make each of those.
- **The deterministic back end is already strong, but it has two measurable defects** (measured by `scripts/benchmark/diagram-lint.ts`, added with this document):
  - **False junctions.** Across the 20 shipped example projects, the router creates **12 corner touches in 6 projects**: unrelated connections meeting at a bend, which reads as a junction that does not exist.
  - **Incomplete tours.** Animated tours reach **74% of connections**. Only **3 of 20** projects have every connection in a tour.
- **The biggest missed opportunity for cost and growth is zero-cost generation.** Mermaid, docker-compose, Kubernetes, Terraform, OpenAPI, GitHub Actions, n8n and Dify files already *are* graphs. Compiling them deterministically costs $0, takes under a second, and gives the same output every time. That makes a sustainable free tier, and a free tier is what gets shared.
- **The studio buries its own wow.** A new generation opens in Compose mode, which freezes the diagram. The user waits 22–66 seconds with only a spinner. Social feeds cannot play the animated HTML, and there is no video or GIF export. Shared pages have no "remix this" loop, and their attribution link points at a hard-coded old domain.
- **The 27 September sync experiment answers how to build Pro.** A model reading diffs cannot be the source of truth. The best pipeline cleared only **8 of 102** actual changes correctly, and the TypeSafe gate passed **0 of 60** clean controls. Pro should rest on a deterministic **code fact graph**: manifests, infrastructure as code, API contracts and tree-sitter import/symbol graphs. Only naming, narration and genuinely ambiguous classification should go to models.
- **The recommended 12-week sequence has three phases**, detailed in section 7:
  1. **Weeks 1–3:** deterministic core and an instant wow.
  2. **Weeks 4–7:** cheap prose generation and feed-native sharing.
  3. **Weeks 8–12:** Pro foundations, run in shadow mode against the existing 50-change corpus.

## 1. Current state

### 1.1 Generation pipeline

Source text (paste, upload, a public GitHub README or `architecture.md`, or an image transcribed by DeepSeek) goes to one extraction call:

- **Primary:** DeepSeek Flash with thinking, in `json_object` mode.
- **Repair:** TypeSafe Jev fixes off-enum roles and missing evidence.
- **Fallback:** gpt-5-mini.

After the call, `resolveEvidence`, `validateArchitecture`, the lexical `classifyIcon` rules and `continuousFlows` run deterministically.

The system prompt is **51,746 characters**. **83% of it (42,980 characters) is the 385 catalogue meanings inlined for every call.** The DeepSeek path also appends the 6,240-character JSON Schema, which enumerates all 385 icon IDs again. That comes to about 13k input tokens, 97% of which are served from cache when warm.

| Measured run | Input tokens (cached) | Output tokens | Cost | Time |
| --- | ---: | ---: | ---: | ---: |
| V3 refined, 5 workflows | 13.2k (0 cold / 12.8k warm) | 5,583–10,981 | $0.0042–$0.0067 | 23–46 s |
| V3 integration, 5 workflows | 12.9k (0 / 12.5k) | 5,363–11,828 | $0.0299 total | 22–51 s |
| Consistency article | 14,463 (12,800) | 14,648 | $0.0091 | 65.9 s |
| gpt-5-mini historical benchmark, 15 runs | 6.1k mean | 3.3k mean | $0.0074 mean | 43.7 s median |

The output side (reasoning plus JSON) is about 97% of the article run's cost, and it is the main contributor to latency. One code comment records a dense document spending the entire 8k budget on reasoning and returning nothing. The ceiling is now 16k.

The only guards are on counts: 1,000 generations per rolling 24 hours, per-wallet and per-IP rate limits, and a 240-second deadline. There is **no per-generation dollar cap**. Worked out from the configured ceilings (not measured), the worst case is roughly $0.08: two DeepSeek attempts at peak rates, then the gpt-5-mini fallback. For comparison, credits sell for 16–80¢ each.

What the quality evidence shows:

- **V3 workflows.** Structural validation passed, but semantic review found role confusion, a reversed handover and a missing approval step. The whole batch had to be rerun. Two public examples were then edited by hand.
- **Consistency article.** The run chose "Cash reserve" for emotional calm and "Stop / cancel" for acting despite reluctance. It turned a framework into a loose network, left key branches out of the tours, and stated author claims as facts. TypeSafe asked **zero** questions: the verifier only repairs invalid values, and a valid but wrong icon passes straight through.
- **ChatGPT/Codex fixture.** The run used 15,852 output tokens, close to the ceiling, and its tour had discontinuities.

### 1.2 Deterministic back end

Most of the back end is already deterministic and runs locally:

- layered layout with SCC condensation, barycentre sweeps and banded regions
- orthogonal routing: A* on a visibility grid, with reuse and bend penalties
- an isometric SVG renderer drawing 385 components in 6 variants
- four component palettes
- the story player, which is the same code in the studio, the HTML export and the public page
- exports to SVG, 2400 px PNG, animated HTML and srcdoc embeds
- local editing, supporting up to 100 components and 300 connections

Generation is still capped at 15 components and 26 connections.

New baseline from `node --import tsx scripts/benchmark/diagram-lint.ts` (20 saved projects, 247 connections, no model calls):

| Measure | Value |
| --- | ---: |
| Unrelated connections that touch (mostly crossings) | 127 |
| **Corner touches** (false junctions) | **12, in 6 projects** |
| Router fallbacks to Z-paths | 0 |
| Connections reached by a tour | 182 / 247 (74%) |
| Components reached by a tour | 182 / 231 (79%) |
| Projects with every connection in a tour | **3 / 20** |

For the article, the lint reproduces exactly the two corner junctions the independent review found. The router has no concept of lanes that must not meet at a bend. Crossings are drawn the same way as junctions. Tours are whatever the model authored, split into connected pieces afterwards.

### 1.3 Studio and sharing (audit of the live code)

**Entry**

- The studio lives at `#studio` on the single page. Inputs are Paste, File, Repo and Image; 15 precomputed examples need no credits.
- A first-time generation takes at least five clicks plus Turnstile: Draw → wallet dialog → create wallet → recovery code → close → Draw again. The original request does not resume after the wallet is created.

**Wow moment**

- While generating, the server sends heartbeats every 5 seconds. The client ignores them and shows a spinner ("Drawing your diagram…") for 22–66 seconds.
- When a new diagram arrives, `diagram-studio.tsx` forces `setMode('compose')`. That freezes the animation at t=0.35 and hides the timeline. The user must find the mode selector to see any motion.

**Surface**

A header with a mode select, three download buttons, Share and a project menu. A 10-button rail. A library drawer with 3 tabs. A canvas, a timeline, two inspectors, and a settings drawer with 3 tabs. Several things overlap or surprise:

- three appearance layers (page, canvas and component palette), plus per-node overrides
- two flow selectors
- two rail buttons that open the same drawer
- the story outline reachable from two places
- the Select tool silently switching to Compose

**Exports**

SVG, PNG, animated HTML, a srcdoc iframe embed and the `.archie.json` project, all rendered client-side. There is **no MP4 or GIF** in the live studio. A real-time WebM recorder exists only in the unmounted `components/story/studio.tsx`.

**Sharing**

- Publishing a public presentation uploads a 1200×627 PNG to R2 and the project to D1, under a random 32-hex ID.
- The dialog offers the X intent (fixed text, no handle), LinkedIn (URL only), native share (PNG only, no link) and a revocation key.

**What shared pages lack**

- a remix or "make your own" call to action, a view counter, and share buttons
- a video card, an oEmbed endpoint, and a hosted embed route (`frame-ancestors 'self'` blocks third-party framing)
- a visible title or brand on the preview image
- working attribution: the only link, "Made with Archie & Anie", is hard-coded to `…neekhil007.chatgpt.site/?ref=shared-diagram` rather than `SITE_ORIGIN`, and nothing reads `ref`

**Identity**

- There are no accounts. Work persists only as a downloaded `.archie.json`, and there is no gallery or "my diagrams".
- `app/chatgpt-auth.ts` and the old `components/marketing/homepage.tsx` are unused.

### 1.4 Sync experiments

**Prototype** (`lib/sync/*`)

- Bindings are file-level only.
- Patches can use 7 operations, each citing its source.
- Locks, checkpoints and acceptance tied to proposal hashes are all deterministic and well tested.
- There is no queue, persistence, GitHub App or review UI.

**50-change semantic experiment** (Luna and DeepSeek, each run with TypeSafe; 150 slots per provider)

| | Luna | DeepSeek |
| --- | ---: | ---: |
| Correct scored drafts | 67.2% | 69.6% |
| Correct *actual changes* cleared | **8 / 102** | **5 / 102** |
| Incomplete results incorrectly cleared | 4 | 2 |
| Held-out slots cleared | 4 / 90 | 4 / 90 |
| Median / p95 pipeline latency | 3.2 s / 5.4 s | 5.1 s / 18.9 s |
| Mean cost per started pipeline | $0.0017 | $0.0019 |

- **Checker challenge:** both gate modes held 100 of 100 wrong candidates, and passed **0 of 60 audited correct controls**. The gate does not discriminate.
- **Upstream TypeSafe:** removing it made no measurable difference.

The report itself names the failure causes:

- missing unchanged context
- file bindings that cannot express the deletion of a symbol
- no checklist of required changes, so supported but incomplete patches clear
- output-contract failures

### 1.5 Commerce and launch

- **Wallets:** guest wallets behind Turnstile.
- **Packs:** Starter $3.99 for 5, Builder $9.99 for 25 and Pro $19.99 for 125, expiring after 60, 120 and 180 days.
- **Launch offer:** 2,000 free generations, one per wallet. Checkout stays closed. The Dodo round trip has not been tested end to end.
- **Out of date:** `docs/guardrails-and-checkout.md` still describes the earlier packs and non-expiring credits.

## 2. Diagnosis: the one constraint behind each goal

| Goal | Binding constraint | Evidence |
| --- | --- | --- |
| 1. Reliable, consistent, cheapest | One probabilistic call owns ~7 decisions. Its reasoning tokens are the cost and the latency. Its valid-but-wrong choices bypass every check. | 97% of cost is output; 385-way icon choice in the prompt; "Cash reserve" for calm; tours reach 74% of connections; TypeSafe asked 0 questions |
| 2. Simple with wow; easy sharing | Time to first motion is 22–66 s and then frozen in Compose. The result cannot travel to where people scroll. | spinner-only wait; Compose forced; no MP4/GIF; no remix loop; broken attribution URL |
| 3. Pro: follow code, auto-adjust | The truth about a change is derived by a model from hunks, when code already contains most of these facts in a machine-readable form | 8 of 102 correct changes cleared; gate passes 0 of 60 correct controls; failures are context, bindings and completeness, not model eloquence |

## 3. Strategy: a diagram compiler, not a bigger prompt

```mermaid
flowchart LR
  subgraph Front-ends
    A1[Structured sources<br/>Mermaid, D2, DOT, Eraser,<br/>compose, k8s, Terraform,<br/>OpenAPI, Actions, n8n, Dify] -->|deterministic parser| IR
    A2[Prose / README] -->|compact LLM extractor| IR
    A3[Image] -->|vision transcript, then extractor| IR
    A4[Repository] -->|code fact graph| IR
  end
  IR[(Archie IR v1<br/>concepts, roles, relations,<br/>evidence, claim status,<br/>stable IDs)]
  subgraph Middle passes, all deterministic
    IR --> R[Icon resolver<br/>exact / composed / generic / review]
    R --> S[Structure planner<br/>chain, fan-in, cycle, hub, decision]
    S --> T[Tour planner<br/>path cover, disclosure]
    T --> L[Lint and quality gate]
  end
  L --> B[Existing back end<br/>layout, routing, render, story player]
  B --> X[SVG, PNG, HTML, MP4, GIF,<br/>carousel, embed, share page]
  R -. ties only .-> Q[Batched closed-choice question]
```

Invariants:

1. **Everything after the IR is a pure function.** The same IR and the same engine version produce byte-identical SVG, PNG, HTML and video.
2. **A model may only write IR lines, or pick from a shortlist the engine built.** It never picks among all 385 icons, never lays anything out, and never authors tours.
3. **The IR compiles to the current `Architecture` and project format.** The renderer, exports, editing, shares and existing `.archie.json` files keep working unchanged while the front end is replaced.
4. **Every stage records its status.** An icon match is `exact`, `composed`, `generic` or `needs-review`. A relation is `stated`, `inferred` or `claimed`. A concept or connection left out of the tours is shown in the full view and flagged. These carry the [meaning-first specification](../next-phase-meaning-first.md) forward unchanged.
5. **Cache what is deterministic.** Key the IR by source hash, pipeline version and catalogue version. Re-rendering, restyling and re-exporting never call a model.

### Cost ladder

| Tier | Input | Model use | Target cost | Target latency | Consistency |
| --- | --- | --- | ---: | ---: | --- |
| 0 | Structured sources | none | $0 | < 1 s | identical every time |
| 1 | Prose, README, image transcript | one compact IR call, no icon enum, bounded or no reasoning | ≤ $0.002 mean *(target)* | p50 ≤ 10 s *(target)* | identical on cache hit; stable IDs otherwise |
| 2 | Ambiguous choices from tier 1 | one batched closed-choice question over engine-built shortlists | + ≤ $0.0005 *(target)* | + ≤ 1 s | shortlists are deterministic |

Tier 1 and tier 2 targets are hypotheses to be tested by experiment E1 below, not commitments. The reasoning behind them:

- Warm input already costs about $0.0003.
- Output at DeepSeek's off-peak $0.60 per million tokens means 1,500 output tokens cost about $0.0009.
- Today's calls produce 5.4k–14.6k output tokens.

## 4. Goal 1 roadmap: reliable, consistent, cheapest diagrams

Each item lists the change and its evidence, followed by **Done when**.

### G1.1 Archie IR v1 and a text syntax

**What.** A versioned representation of:

- **concepts:** ID, label, role, domain, description, evidence line, claim status
- **relations:** source, target, relation type, label, evidence, whether inferred, condition
- **groups** and **stories**

Give it a line-oriented text form so it can:

- stream, since each line parses on its own;
- cost fewer tokens than JSON;
- be read and diffed by people and PR reviewers;
- serve as "diagram as code" in the studio, alongside the canvas.

**Vocabulary.** Unify the relation types across the meaning-first specification (sequence, supports, contrasts, part-of, feedback) and the sync prototype's `SEMANTIC_ACTIONS` (read, write, request, response, event, dependency, transfer, offer, evaluate, configure). Today these are two vocabularies.

```text
title Prometheus monitoring
concept scrape "Scrape manager" role=action domain=software ev=L12
concept tsdb "Time-series store" role=resource domain=software ev=L18
rel scrape -> tsdb write "stores samples" ev=L19
rel rules -> tsdb read "evaluates rules" ev=L22 inferred
group server "Prometheus server" scrape tsdb rules ev=L10
```

**Done when:**

- Every one of the 20 saved projects round-trips project → IR → project with identical render output.
- IDs are stable under label-preserving edits.

### G1.2 Deterministic importers: tier 0

**What.**

- **First:** Mermaid flowchart and C4, docker-compose, and n8n and Dify workflow JSON. Dify and n8n are already in the example and sync corpora.
- **Then:** Kubernetes manifests, Terraform (HCL resource references), OpenAPI and AsyncAPI, GitHub Actions, and Graphviz DOT and D2 subsets.
- **Salvage:** the strict Eraser subset from the unmounted `lib/story/eraser.ts`.
- **GitHub import:** make it look for these files in the repository tree, not only `architecture.md` and README.

**Rules.** Each importer is a strict subset: it rejects what it does not support, with warnings, following the Eraser importer's rule. All icons come from the resolver (G1.4).

**Done when:**

- Each importer has fixture tests.
- Import plus render takes under 1 s on the fixtures.
- Identical input gives a byte-identical SVG.
- No wallet or credit is needed.

### G1.3 Compact prose extractor: tier 1

**What.**

- **Change what the model returns.** It emits only IR lines: no icon field, no tours, no layout and no catalogue in the prompt. Role and domain replace the 385-value enum.
- **Cut reasoning.** Low or no reasoning, and an output budget sized for the IR (for example 2k tokens), not for thinking.
- **Stream.** Send IR lines over the SSE channel that already exists.
- **Keep the evidence rules.** `resolveEvidence`-style line grounding and a single repair stay as they are.

**Done when:** on the V3 five, the benchmark five, the article and the ChatGPT/Codex fixture, against the current path (experiment E1):

- the semantic rubric does not regress;
- mean cost and p50/p95 latency are reported;
- the tier 1 targets in section 3 are met, or the gap is explained.

### G1.4 Deterministic icon resolver

**What.** Index all 385 components by:

- catalogue label and meaning
- the `guidance.json` fields `object`, `useWhen` and `distinguish`, which every entry already has
- aliases, and exclusions by domain (for example `reserve` never for mind or behaviour; `cancel` never for "act anyway")
- role and domain compatibility

**How it scores.** Rank candidates lexically, with optional precomputed embeddings shipped as a static file, then apply the context of neighbouring relations. Fold today's `classify-icon.ts` regex rules in as boosts.

**What it returns.**

- **`exact`:** a top candidate with a clear margin.
- **`generic`:** nothing fits. The engine uses a neutral role icon and keeps the label.
- **`needs-review`:** the top candidates are close. These go to one batched closed-choice question (tier 2), which is where TypeSafe's Choice primitive actually fits.

**Other uses.** The same index powers "replace component" suggestions in the studio. It also gives cross-diagram consistency: the same concept always gets the same icon.

**Done when:**

- On a labelled trap set, prohibited mappings are 0. The set covers the article, memory (human, RAM, agent), reserve, attention and energy, and the V3 confusions.
- Agreement with reviewed V3 icons is reported.
- Every status is visible and editable.

### G1.5 Structure planner and tour planner

**Structure planner.** Classify the IR graph (chain, parallel supports into a single target, fan-out, cycle or feedback, hub, request stack, conditional branches) and choose the layout preset and tour strategy. For example, parallel supports feed one action, which loops back through a repeat step. This is the article's target shape.

**Tour planner.** Compute a greedy path cover over the SCC-condensed graph, longest representative path first, up to N tours. Disclose any remaining connections as "shown in the full view". Narration comes from relation labels and descriptions. Qualified claims keep their attribution in popups.

**Done when:**

- All 20 projects have 100% of connections in a tour or explicitly disclosed. Today: 74%, with 3 of 20 complete.
- The article's five supports are parallel, not five sequential gates.

### G1.6 Router v2 and a readability gate

**What.**

- **Keep lanes apart.** Reserve lanes so no unrelated routes share a bend point or a collinear segment. Use negotiated rip-up-and-reroute (history costs on congested grid edges) instead of single-pass sequential routing.
- **Make crossings and merges visible.** Draw a small hop or gap at perpendicular crossings so they never read as junctions. Use an explicit merge dot only where connections intentionally share a target bus.
- **Gate it in CI.** Extend `diagram-lint.ts` with label overlap and overflow (the existing label-bounds audit), bend count and aspect ratio, and make it a CI gate.
- **Benchmark.** As a reference, compare against elkjs layered layout with orthogonal routing. The EPL-2.0 licence needs review before shipping it.

**Done when:**

- The lint reports 0 corner touches across the 20 projects (today 12 in 6) and 0 label overflows.
- Crossings are drawn distinctly, and existing export parity checks pass.

### G1.7 Consistency and large inputs

**Consistency.**

- **Cache.** Key the IR by source hash and pipeline and catalogue versions.
  - For public sources such as GitHub imports and examples, the cache can live on the server.
  - For customer documents, keep it in the browser or in the project file, preserving the rule that source documents stay transient unless the customer opts in.
- **Pin versions.** Record the component and composition versions in the project, so published diagrams do not silently change (meaning-first milestone 3).

**Large inputs.** Instead of raising the 15-component cap, cluster deterministically: by groups, then by community detection. Present multi-level views, context → container → component, with click-to-expand. This is also a wow feature (G2.1).

**Done when:**

- Identical input returns an identical diagram with no model call.
- A 60-concept IR renders as a readable top level of 15 or fewer plus drill-downs.

### G1.8 Evaluation harness as a release gate

**What.** Freeze a 30–50 case corpus with a held-out split, as meaning-first milestone 4 proposes. Add the structured-source fixtures. On every pipeline change, report:

- deterministic lints
- the semantic rubric
- the mix of resolver statuses
- the cost and latency distribution, including failures and fallback

**Done when:** the harness runs from one command and blocks a release on a lint or rubric regression.

The existing meaning-first milestones map onto G1.1, G1.4, G1.5 and G1.8. Their acceptance criteria stand.

## 5. Goal 2 roadmap: a simple studio with a wow, and sharing as a growth engine

### G2.1 First motion in seconds

**Fixes to make now:**

- Open new generations **playing**, in Story or Full flow, instead of forcing Compose.
- **Resume the pending generation** automatically after the wallet is created.

**Show progress:**

- **Stream the build.** Each IR line becomes a component dropping into place, then a connector drawing, then the first packet. This build-up is deterministic, and it is also the opening of the video export (G2.3).
- **Replace the spinner** with real stage events: reading, N components found, choosing icons, laying out.

**Make it free to start:** a pasted Mermaid or compose file is animated in under a second, with no wallet (tier 0).

**Done when:**

- Time to first motion is under 1 s for tier 0 and under 3 s to the first component for tier 1 (instrumented).
- The number of clicks to a first generated diagram is reported.

### G2.2 One simple surface; depth on demand

**Default surface:** the canvas plus three actions: **Play, Customize, Share**. Move editing tools into an explicit Edit mode.

**Collapse duplicates:**

- The page, canvas and component palettes become a few named looks (Light, Dark, Mono and so on), with per-layer control kept under Advanced.
- One flow selector instead of two.
- One settings entry instead of two rail buttons for the same drawer.
- The story outline in one place.
- Remove the Select tool's hidden switch to Compose.

**Done when:** a first-time user test (5 people) reaches play and share without help, and the counts of visible controls before and after are recorded.

### G2.3 Feed-native media: the largest sharing gap

**MP4 and GIF**

- Render MP4 and GIF deterministically, frame by frame, from the story player's clock. The frames go SVG → canvas → WebCodecs `VideoEncoder` → MP4 mux. Where WebCodecs is unavailable, fall back to the existing real-time WebM recorder from `lib/story/export.ts`.
- Presets: 16:9, 1:1, 4:5 and 9:16.
- Each video gets a title card, the build-up, the story tour and an end card with the brand and link.

**Other formats**

- **LinkedIn document carousel:** a PDF, one story step per page. It is a native, high-reach format, uploaded by the user.
- **Animated SVG for GitHub READMEs:** SMIL or CSS only, no script. GitHub rendering through its image proxy must be verified before launch.

**Post kit:** the share dialog becomes a per-network kit with the right asset, a prefilled caption, the link and "copy image". Wire in the unused `shareText()`.

**Done when:** a 30-second 1080p MP4 exports faster than real time in Chromium, and every preset passes a visual check at phone size.

### G2.4 The shared page as a funnel

**Remix.** Add **"Remix this diagram"**. It opens the public project in the studio, and editing is free.

**Attribution**

- Replace the hard-coded attribution domain with `SITE_ORIGIN`.
- Read `?ref=` and attribute generations and remixes to the share that brought them, without storing any content.

**Preview card**

- Put a visible title and brand on the 1200×627 card.
- Add `og:site_name` and `twitter:description`.
- Add `og:video` pointing to the MP4, where platforms use it.

**Embeds.** Add a hosted `/e/{id}` route that allows framing, plus an oEmbed endpoint, so Notion, Medium, Ghost and WordPress embeds work. An embed from a hosted URL can later update in place (G3.8), unlike today's `srcdoc` copy.

**On the page:** a view counter visible to the creator, share buttons, and a call to action on the 404 for removed shares.

**Done when:** the funnel share view → remix → generation → share is instrumented end to end.

### G2.5 Free marketing loops

- **"Architecture of \<popular open-source project\>" gallery pages.** Generate them deterministically from repository manifests (tier 0) or from the reviewed examples. Each page gets Remix and "Do yours" calls to action. They cost nothing per extra page and work as search landing pages. Respect upstream licences and attribution, as the Dify pages do.
- **"Napkin to animated" split-screen video template** for image inputs.
- **An opt-in public gallery** of shared diagrams.

### G2.6 Measure it

**Record:** anonymous product events with no content:

- time to first motion
- generation success
- post-kit opens and exports by network
- public views, remix starts, and generations attributed by `ref`

**Report:** the share rate, the remix rate and an estimated viral coefficient each week.

## 6. Goal 3 roadmap: Pro, the living architecture

**Principle, from the experiment:** hard facts decide what changed; models only name and narrate. Auto-apply what the facts prove. Propose what is inferred. Never advance a checkpoint on ambiguity (this last rule is an existing invariant).

### G3.1 Accounts and a workspace (prerequisite)

- Sign-in through a GitHub App user authorisation, with passkeys as an alternative.
- Saved projects, version history and opt-in persistence under Pro terms.
- Guest wallets stay for one-off generation.

### G3.2 Code fact graph (deterministic, cached by blob SHA)

Extractors never execute repository code. They cover:

- **Topology:** docker-compose, plain Kubernetes manifests (Helm and Kustomize later), Terraform, serverless and platform configs (`wrangler.toml`, `fly.toml`, `vercel.json`), Procfile.
- **Interfaces:** OpenAPI, AsyncAPI, GraphQL SDL, protobuf services, and route tables for common frameworks via tree-sitter queries.
- **Dependencies:** workspace manifests, plus module-level import graphs for TypeScript/JavaScript, Python and Go first (tree-sitter WASM).
- **External services:** SDK imports and environment-variable names such as `STRIPE_*`, `DATABASE_URL` and `REDIS_URL`. These are graded as heuristic, not hard fact.
- **Data and messaging:** ORM schemas, migrations, and queue or topic names found in config and infrastructure code.
- **CI/CD:** GitHub Actions.

Every fact records its path, blob SHA, line range, extractor version and grade (hard or heuristic).

### G3.3 Baselines and bindings from facts

- **Baseline.** Compile the fact graph to IR and cluster it into views of 15 or fewer (G1.7). A small model pass only names and describes the result.
- **Bindings.** Generate bindings from each component to fact entities (symbols, modules, resources), replacing the file-level `Binding`. Users can edit them. This fixes the case of a symbol deleted inside a surviving file.

### G3.4 Fact-diff change engine

1. **Build a checklist.** Diff the fact graph between the checkpoint and the new head to produce a deterministic **required-change checklist**. A no-fact-change push is a $0 no-op.
2. **Apply rules for hard facts.** For example: a new compose service → `add-node`; a new external SDK plus its credentials → an external node and a dependency; a removed route → update the edge and its narration; a new producer or consumer → an `event` edge.
3. **Use models for three narrow jobs only:**
   - naming and describing new elements;
   - closed-choice classification of heuristic facts (for example, is an import a runtime call or a build dependency?);
   - updating narration against verified action IDs.
4. **Define completeness.** Every checklist item is applied, waived with a reason, or held. A supported but incomplete patch can no longer clear.

The existing lock, checkpoint, proposal-hash and `acceptStrict` machinery is reused as it stands.

### G3.5 Tiered acceptance

- **Auto-apply** operations backed only by hard facts that touch no locked item, when a repository opts in.
- **Route to review** any operation derived from heuristics or models. The before/after view shows the provenance of each operation.
- **Do not resize or rearrange** the diagram for a small change. Placement is incremental and preserves positions.

### G3.6 Surfaces that sell Pro and spread it inside teams

- **A PR comment from the GitHub App**, posted only when the PR changes bound facts: "This PR adds Redis between API and DB", a before/after image and a link to the animated diff.
- **An architecture changelog**, and a **time-lapse video** of how the system evolved, which is itself shareable content (G2.3).
- **Living embeds:** stable hosted SVG, HTML and iframe URLs for READMEs, Notion and Confluence that update after an accepted change.

### G3.7 Drift detection and architecture rules

- Flag edges in a hand-made or document-derived diagram that the fact graph contradicts, or cannot support.
- Simple dependency rules, such as "web must not import db", run as an optional PR check.

### G3.8 API and MCP (existing roadmap item, now fact-backed)

MCP tools `create_diagram`, `update_from_diff` and `export`, so coding agents keep diagrams current inside the PR that changes the code. This is both a distribution channel and a Pro or Team quota.

### G3.9 Private component and workflow packs (existing roadmap item; Enterprise)

These reuse the resolver (G1.4) with organisation-scoped indexes.

### Packaging hypothesis (not an approved offer)

| Tier | Includes |
| --- | --- |
| Free | Unlimited tier 0 imports, editing, examples, public shares with attribution, the launch free generation |
| Credits (as today) | Prose and image generation |
| Pro (monthly) | Repository sync (N repos), PR diagram comments, living embeds, private shares, no watermark, HD and vertical video, version history |
| Team / Enterprise | Shared workspace, private packs, SSO, API and MCP quotas |

Keep the $0.05 modelling reserve per update from `docs/backlog-github-sync.md` until the fact-first replay (E6) measures the real distribution. Most pushes should cost $0 in model spend, but that is a hypothesis. Do not change the launch offer or pack prices as part of this plan.

### Pro release gate

- **Replay test.** Use the frozen 50-change corpus with the same reference labels. Report change recall, the precision of supported results, false clears, review rate and p95 cost for the fact-first engine against the 27 September LLM-only baseline. Keep the plan's targets of 98% precision on supported results and 90% change recall.
- **Shadow pilot.** Then run four weeks of review-first shadow mode on 3–5 real repositories, measuring drift across multiple PRs before any auto-apply.

## 7. Sequencing: the next 12 weeks

| Phase | Weeks | Build | Exit criteria |
| --- | --- | --- | --- |
| **A. Deterministic core and instant wow** | 1–3 | G1.1 IR v1; G1.2 Mermaid, compose, n8n and Dify importers; G1.5 tour planner; G1.6 router lint to zero corner touches; G2.1 fixes (open playing, resume after wallet); fix attribution URL and `ref`. Run E1 and E2 offline. | 0 corner touches and 100% of connections toured or disclosed on the 20 projects; tier 0 under 1 s with byte-identical output; E1 and E2 reports recorded |
| **B. Cheap prose and feed-native sharing** | 4–7 | G1.3 compact extractor behind a flag (A/B against the current path); G1.4 resolver; streaming build-up; G2.3 MP4, GIF, carousel and post kit; G2.4 remix, branded card, embed route and oEmbed; G2.6 instrumentation; more tier 0 (Terraform, Kubernetes, OpenAPI, Actions); repository manifest detection in the GitHub import | Tier 1 targets met or the gap explained, with no rubric regression; share → remix funnel live and measured |
| **C. Pro foundations in shadow mode** | 8–12 | G3.1 accounts; G3.2 fact extractors (manifests, infrastructure code, APIs, tree-sitter imports for TypeScript, Python and Go); G3.3 bindings; G3.4 fact-diff engine; E6 replay; read-only GitHub App on owned repositories only, PR comments to the owner | E6 table published; go / no-go decision on a Pro beta |

Run G1.8, the evaluation harness, continuously from phase A onward.

## 8. Decisive experiments: run before committing to each build

| ID | Hypothesis | Method | Kill or rethink if |
| --- | --- | --- | --- |
| E1 | An IR-only extractor with no catalogue in the prompt matches today's semantic quality at ≤ 30% of the cost and latency | Same 12 documents; 3 repeats each; frozen prompts; blind rubric review | Rubric regresses on any central story, or output savings are under 50% |
| E2 | The deterministic resolver beats the model's 385-way choice on meaning | Labelled trap set plus reviewed V3 icons; resolver alone, and resolver plus a tier 2 choice | Prohibited mappings above 0, or more than 20% `needs-review` |
| E3 | Router v2 removes false junctions without new overflow | `diagram-lint.ts` on the 20 projects plus the fixtures | Any corner touch or label overflow remains |
| E4 | The tour planner reaches full coverage with at most 4 tours | Same 20 projects | Coverage under 100% without disclosure |
| E5 | Tier 0 can serve a meaningful share of repositories | Sample 200 popular public repositories; count parseable manifests, infrastructure code and API specs | Under 25% have any usable structured source |
| E6 | A fact-first engine beats the LLM-only engine on change recall and precision | Replay the frozen 50-change corpus; same labels | Precision or recall does not improve on the 27 September baseline |
| E7 | Feed video and remix raise sharing | Post-kit variants; measure export → post → view → remix | No lift in the share or remix rate after 4 weeks |

## 9. Stop or defer

- **Stop growing the component count** to fix meaning. Close gaps with the resolver, generic fallback and approved compositions, as meaning-first already says.
- **Stop tuning broad TypeSafe questions and thresholds.** The gate passed 0 of 60 correct controls. Use closed choice only over deterministic shortlists.
- **Defer the hosted GitHub App transport** until the fact-first replay (E6) is published.
- **Defer further homepage polish** in favour of time to first motion and the post kit.
- **Do not reprice sync from model costs.** Reprice after E6.

## 10. Housekeeping found during this analysis

- `README.md` still describes OpenAI Responses as the implementation. The default is DeepSeek plus TypeSafe, with OpenAI as fallback.
- `docs/guardrails-and-checkout.md` lists the earlier packs and non-expiring credits. `lib/commerce/offer.ts` now has Starter, Builder and Pro with 60, 120 and 180-day expiry.
- `package.json` still has the name `site-creator-vinext-starter`.
- Unused or unmounted code:
  - `components/story/studio.tsx` holds the WebM export, the Eraser import and the publishing ZIP.
  - `components/marketing/homepage.tsx`, `app/chatgpt-auth.ts` and `shareText()` are not used.
  - Revive the useful parts (WebM → G2.3; Eraser → G1.2) or delete them.
- `lib/studio/presentation.ts` hard-codes the attribution domain (G2.4).
- `lib/sync/analyze.ts` describes only 5 of the 7 patch operations to the model.
- There is no per-generation dollar or token budget guard, only count limits. Add one alongside G1.3.
- Large binaries are committed: the 24 MB evidence ZIP, the 48 MB `public/icon-library` and its 24 MB ZIP, and the 13 MB `lib/architecture/isometry-data.json`. Confirm the Worker bundle headroom, and consider release assets or LFS.

## Appendix: reproducing this document's new measurements

- `node --import tsx scripts/benchmark/diagram-lint.ts` reproduces the connector and tour baseline. Pass paths to lint other projects. It makes no model calls.
- The prompt size was measured by importing `SYSTEM` from `lib/architecture/generate.ts` and `architectureSchema` from `lib/architecture/model.ts`.
- Token, cost and latency figures come from `docs/v3-validation/*.json`, `docs/evaluations/consistency-article/raw-result.json`, `docs/github-sync/semantic-results-2026-09-27.md` and the removed `public/benchmark.json` (recoverable with `git show 83fc271^:public/benchmark.json`).
