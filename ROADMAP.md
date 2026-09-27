# Archie & Anie roadmap

These are product directions, not release commitments. The current browser studio and downloadable SVG, PNG, and animated HTML remain the baseline.

## Direction: three goals

1. **Reliable, consistent diagrams at the lowest cost per generation**, using a deterministic engine wherever possible.
2. **A simple studio with a wow moment**, where sharing to social platforms is effortless, because every share is free marketing.
3. **A Pro tier** that follows code changes and adjusts the architecture automatically.

The [three-goals analysis](docs/strategy/three-goals-2026-09-27.md) records the current evidence, the diagnosis and a 12-week sequence. The shared spine is a versioned intermediate representation (IR). Deterministic compilers read sources into it and render it; models only extract meaning or choose from engine-built shortlists.

**Baseline.** `node --import tsx scripts/benchmark/diagram-lint.ts` measures it on the 20 saved projects, with no model calls:

- 12 false corner junctions in 6 projects
- tours reach 74% of connections

## Goal 1 — Reliable, consistent, lowest-cost diagrams

### Deterministic diagram compiler

**Priority:** next, and it underpins everything below. **Status (27 September, `develop`):** IR v1, the tour planner, and the router lint at 0 corner touches are built. Tier 0 importers are built for Mermaid, docker-compose, n8n, Dify, Kubernetes, Terraform, OpenAPI and GitHub Actions ([results](docs/evaluations/tier0-importers-2026-09-27/README.md)); GitHub repo import draws these before it reads a README. The deterministic icon resolver made 0 prohibited mappings on a 66-case trap set ([results](docs/evaluations/icon-resolver-2026-09-27/README.md)). The compact tier 1 extractor is built behind `EXTRACTOR=compact`, streams its build-up and runs under a per-generation spending guard ($0.05 default). **Its measurement against the current path (E1) is ready as one command but has not run: no provider keys were available** ([E1](docs/evaluations/e1-extractor-2026-09-27/README.md)).

The plan has four parts:

- **Archie IR.** A versioned representation of concepts, roles, relations, evidence and claim status, with a line-oriented text form. It compiles to the existing project format, so rendering, editing, shares and old `.archie.json` files keep working.
- **Tier 0 importers ($0, under 1 s).** Mermaid, docker-compose, n8n and Dify first. Kubernetes, Terraform, OpenAPI, GitHub Actions and DOT/D2 subsets follow.
- **Tier 1 extractor for prose.** It emits IR lines only: no 385-icon catalogue in the prompt, and bounded reasoning.
- **Deterministic middle passes.** An icon resolver built on `guidance.json`, a structure planner, a tour planner (path cover), and router v2 with lane reservation and distinct crossings.

**First release is ready when:**

- Tier 0 inputs render identically every time without a wallet.
- The 20-project lint reports zero corner touches, and every connection is either in a tour or explicitly disclosed.
- The tier 1 path is measured against the current path on the same documents: cost, p50/p95 latency and semantic rubric, with no rubric regression.

### Meaning-first visual generation

**Priority:** next phase; now built on the diagram compiler's IR, resolver and planners. **Status:** specified; implementation has not started.

Extend the engine from architecture and operational workflows to faithful explanations of unfamiliar subjects. Separate concept meaning from component IDs, select visuals with context, choose a suitable explanation structure, and review semantic correctness before rendering. Expand with approved visual compositions and a focused human-behaviour pack after measuring the gaps.

The implementation sequence, acceptance criteria, compatibility requirements and evaluation plan are in [the next-phase specification](docs/next-phase-meaning-first.md). The [untouched article test](docs/evaluations/consistency-article/README.md) is the initial failure baseline; the [V3 release validation](docs/v3-validation/README.md) records the existing build's strengths and regression baseline.

**First release is ready when:** the article's misleading component choices, missing story coverage and false connector junctions are addressed; held-out mixed-domain examples improve against the same rubric; old projects and exports remain compatible; and actual cost, latency and remaining limitations are reported. Success does not mean claiming universal accuracy.

This phase establishes shared meaning and project contracts for the directions below.

## Goal 2 — Simple studio with a wow; sharing as the growth engine

### Instant motion and a simpler studio

**Status (27 September, `develop`):** new diagrams open playing; the compact extractor streams grounded components and connections onto the canvas; the default surface is Play, Customize and Share, with 28 → 19 visible controls at 1440 × 900 ([results](docs/evaluations/studio-simplification-2026-09-27/README.md)). Not yet done: timing instrumentation and the five-person first-use test.

The changes:

- **Motion from the start.** Open new diagrams playing instead of frozen in Compose, and resume the pending generation after a wallet is created.
- **Visible progress.** Stream the build as components drop in, connectors draw and packets start, and replace the spinner with real progress stages.
- **A simpler default surface.** Default to canvas plus Play, Customize and Share. Collapse the duplicated appearance, flow and settings controls.

**First release is ready when:**

- First motion appears in under 1 s for tier 0 inputs and under 3 s for the first streamed component of a prose generation.
- A five-person first-use test reaches play and share without help.

### Feed-native sharing and the remix loop

**Status (27 September, `develop`):** built:

- MP4 and GIF in four shapes, deterministic frame by frame ([results](docs/evaluations/video-export-2026-09-27/README.md)). A 30 s 1080p30 MP4 exported at 0.86–1.06× real time in a shared container with no GPU and no H.264 encoder. That is short of the target; GPU hardware is not yet measured.
- The per-network post kit, LinkedIn carousel PDF, README animated SVG, branded card, `/e/{id}` embed and oEmbed ([results](docs/evaluations/share-kit-2026-09-27/README.md)).
- Remix and `ref` attribution, which were already in place.

Live rendering on GitHub, X, LinkedIn and Notion awaits a deploy.

**Formats:**

- Deterministic MP4 and GIF export from the story player clock, in 16:9, 1:1, 4:5 and 9:16, with title and end cards.
- A LinkedIn carousel PDF.
- Animated SVG for READMEs.

**Shared pages** gain:

- "Remix this diagram", and a branded preview card.
- A hosted embed route and an oEmbed endpoint.
- A view counter for the creator.
- Share attribution through `SITE_ORIGIN` and `?ref=`.

**Discovery:** gallery pages for popular open-source architectures, generated with tier 0.

**First release is ready when:**

- A 30-second 1080p video exports faster than real time in Chromium.
- The share → view → remix → generation funnel is measured without storing content.

## Goal 3 — Pro: living architecture

### GitHub diagram sync

Keep a diagram current as code changes. A local, transport-independent diff prototype now proposes source-bound patches from pinned GitHub changes; see [research and pilot results](docs/github-sync/README.md). Use a read-only GitHub App for the hosted multi-repository product, with Actions as an optional customer-owned transport. Production integration remains gated on the evaluation and persistence work in that report. Preserve component IDs, positions, icon choices, and manual edits. Only advance the source commit checkpoint after a validated update succeeds. A GitHub App can later make installation and live embeds easier.

**Status (27 September, `develop`):** the fact-first engine is built and measured. On the frozen 50-change corpus it flagged all 38 real changes, cleared 7 of 12 no-ops at $0 and located 66 of 69 required clauses. On this repository's history it updated the diagram on 4 of 6 commits from code evidence alone. See [Pro alignment](docs/strategy/pro-alignment-2026-09-27.md). Hosted transport, narration and accounts remain.

**Base it on facts, not a model reading diffs.** The [27 September experiment](docs/github-sync/semantic-results-2026-09-27.md) cleared only 8 of 102 actual changes correctly with the best pipeline. The next engine will:

- **Build a code fact graph** deterministically, cached by blob SHA, from manifests, infrastructure code, API contracts and tree-sitter import/symbol graphs.
- **Bind components to symbols and resources** rather than files.
- **Derive a required-change checklist** from the fact diff.
- **Auto-apply only fact-backed operations.** Operations inferred by models go to review.

Replay the frozen 50-change corpus before building the hosted transport.

**First release is ready when:** a meaningful architecture change updates the affected parts and animation, an unrelated change leaves the diagram alone, and a failed or ambiguous update preserves the previous version. The user can see what changed and how many credits were used.

Pro surfaces that follow sync:

- PR comments with before/after diagrams
- an architecture changelog and time-lapse video
- living embeds that update after acceptance
- drift detection and optional dependency rules

Accounts and opt-in persistence are a prerequisite.

### API and MCP service

Let products, developer tools, and agents generate and export diagrams without opening the studio. Start with a documented, versioned API for generation and export, plus an MCP server exposing a small set of tools: create a diagram, list available components, and export assets. Add update tools when GitHub sync's graph-update contract is reliable.

Use scoped, revocable credentials, explicit credit usage, idempotent requests, quotas, and the same evidence checks as the studio. Keep source documents and generated assets transient unless a customer opts into a persistent workflow. The API and MCP tools must return the same editable project and render the same SVG, PNG, and animated HTML as the studio.

**First release is ready when:** a caller can generate and export a diagram end to end, inspect usage and errors, retry safely, and revoke access without affecting their browser wallet.

### Private enterprise component and workflow packs

Let an organization supply its own approved component shapes, names, colors within a governed palette, and reusable workflow patterns. A pack should influence component selection and animation while retaining the symmetry, routing, and readability rules of the core library.

Begin with one private pack per organization, versioned separately from the public catalogue. Restrict access to that organization in both the studio and API/MCP paths. Store private assets and pack settings only for the customers who opt into this persistent enterprise feature; define ownership, deletion, permissions, and export behavior explicitly.

**First release is ready when:** members of an organization can generate from its pack, non-members cannot discover or render its assets, updates to the pack do not silently alter published diagrams, and exports remain portable where the customer's license permits.
