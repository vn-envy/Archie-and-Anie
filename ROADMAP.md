# Archie & Anie roadmap

These are product directions, not release commitments. The current browser studio and downloadable SVG, PNG, and animated HTML remain the baseline.

## GitHub diagram sync

Keep a diagram current as code changes. Start with a GitHub Action that runs after changes reach a selected branch, stores the editable `.archie.json` project in the customer's repository, and proposes updated assets for review. Preserve component IDs, positions, icon choices, and manual edits. Only advance the source commit checkpoint after a validated update succeeds. A GitHub App can later make installation and live embeds easier.

**First release is ready when:** a meaningful architecture change updates the affected parts and animation, an unrelated change leaves the diagram alone, and a failed or ambiguous update preserves the previous version. The user can see what changed and how many credits were used.

## API and MCP service

Let products, developer tools, and agents generate and export diagrams without opening the studio. Start with a documented, versioned API for generation and export, plus an MCP server exposing a small set of tools: create a diagram, list available components, and export assets. Add update tools when GitHub sync's graph-update contract is reliable.

Use scoped, revocable credentials, explicit credit usage, idempotent requests, quotas, and the same evidence checks as the studio. Keep source documents and generated assets transient unless a customer opts into a persistent workflow. The API and MCP tools must return the same editable project and render the same SVG, PNG, and animated HTML as the studio.

**First release is ready when:** a caller can generate and export a diagram end to end, inspect usage and errors, retry safely, and revoke access without affecting their browser wallet.

## Private enterprise component and workflow packs

Let an organization supply its own approved component shapes, names, colors within a governed palette, and reusable workflow patterns. A pack should influence component selection and animation while retaining the symmetry, routing, and readability rules of the core library.

Begin with one private pack per organization, versioned separately from the public catalogue. Restrict access to that organization in both the studio and API/MCP paths. Store private assets and pack settings only for the customers who opt into this persistent enterprise feature; define ownership, deletion, permissions, and export behavior explicitly.

**First release is ready when:** members of an organization can generate from its pack, non-members cannot discover or render its assets, updates to the pack do not silently alter published diagrams, and exports remain portable where the customer's license permits.
