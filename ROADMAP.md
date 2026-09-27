# Archie & Anie roadmap

These are product directions, not release commitments. The current browser studio and downloadable SVG, PNG, and animated HTML remain the baseline.

## Next build phase: meaning-first visual generation

**Priority:** next phase. **Status:** specified; implementation has not started.

Extend the engine from architecture and operational workflows to faithful explanations of unfamiliar subjects. Separate concept meaning from component IDs, select visuals with context, choose a suitable explanation structure, and review semantic correctness before rendering. Expand with approved visual compositions and a focused human-behaviour pack after measuring the gaps.

The implementation sequence, acceptance criteria, compatibility requirements and evaluation plan are in [the next-phase specification](docs/next-phase-meaning-first.md). The [untouched article test](docs/evaluations/consistency-article/README.md) is the initial failure baseline; the [V3 release validation](docs/v3-validation/README.md) records the existing build's strengths and regression baseline.

**First release is ready when:** the article's misleading component choices, missing story coverage and false connector junctions are addressed; held-out mixed-domain examples improve against the same rubric; old projects and exports remain compatible; and actual cost, latency and remaining limitations are reported. Success does not mean claiming universal accuracy.

This phase establishes shared meaning and project contracts for the directions below. GitHub sync, API/MCP and private packs remain on the roadmap with their existing acceptance criteria.

## GitHub diagram sync

Keep a diagram current as code changes. A local, transport-independent diff prototype now proposes source-bound patches from pinned GitHub changes; see [research and pilot results](docs/github-sync/README.md). Use a read-only GitHub App for the hosted multi-repository product, with Actions as an optional customer-owned transport. Production integration remains gated on the evaluation and persistence work in that report. Preserve component IDs, positions, icon choices, and manual edits. Only advance the source commit checkpoint after a validated update succeeds. A GitHub App can later make installation and live embeds easier.

**First release is ready when:** a meaningful architecture change updates the affected parts and animation, an unrelated change leaves the diagram alone, and a failed or ambiguous update preserves the previous version. The user can see what changed and how many credits were used.

## API and MCP service

Let products, developer tools, and agents generate and export diagrams without opening the studio. Start with a documented, versioned API for generation and export, plus an MCP server exposing a small set of tools: create a diagram, list available components, and export assets. Add update tools when GitHub sync's graph-update contract is reliable.

Use scoped, revocable credentials, explicit credit usage, idempotent requests, quotas, and the same evidence checks as the studio. Keep source documents and generated assets transient unless a customer opts into a persistent workflow. The API and MCP tools must return the same editable project and render the same SVG, PNG, and animated HTML as the studio.

**First release is ready when:** a caller can generate and export a diagram end to end, inspect usage and errors, retry safely, and revoke access without affecting their browser wallet.

## Private enterprise component and workflow packs

Let an organization supply its own approved component shapes, names, colors within a governed palette, and reusable workflow patterns. A pack should influence component selection and animation while retaining the symmetry, routing, and readability rules of the core library.

Begin with one private pack per organization, versioned separately from the public catalogue. Restrict access to that organization in both the studio and API/MCP paths. Store private assets and pack settings only for the customers who opt into this persistent enterprise feature; define ownership, deletion, permissions, and export behavior explicitly.

**First release is ready when:** members of an organization can generate from its pack, non-members cannot discover or render its assets, updates to the pack do not silently alter published diagrams, and exports remain portable where the customer's license permits.
