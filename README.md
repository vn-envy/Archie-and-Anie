# Archie & Anie

A single-page architecture studio. Paste Markdown, upload a local document, or import a public GitHub architecture file. Generate an editable architecture graph and export SVG, 2400px PNG, or a self-contained animated HTML embed.

Future product directions are tracked in [ROADMAP.md](ROADMAP.md), organised around three goals analysed in [the three-goals roadmap](docs/strategy/three-goals-2026-09-27.md).

The next planned build is [meaning-first visual generation](docs/next-phase-meaning-first.md). Current build evidence is in [V3 release validation](docs/v3-validation/README.md); the [article generalisation test](docs/evaluations/consistency-article/README.md) preserves the unedited output and the gaps this next phase must address. The new phase is a specification, not an implemented feature.

## Run

Node 22.13+ is required. Install dependencies with `npm ci`. Configure `OPENAI_API_KEY` in the environment, then `npm run dev`. In the original workspace the approved key is in the parent `.env.local`; run `node --env-file=../.env.local scripts/run-framework.mjs dev` there. Never commit a key. Hosted deployments use a Sites secret.

## Implementation

- React + TypeScript on Vinext / Cloudflare Workers.
- OpenAI Responses structured output, using the pinned model in `lib/architecture/model.ts`.
- Graph schema and evidence reference validation. One repair attempt on invalid output; usage includes both attempts.
- Deterministic layered layout with strongly connected component condensation, supporting cycles.
- Custom vector isometric renderer shared by all exports. No bitmap provider icons, external fonts, runtime image-generation service, or Graphviz dependency.
- Animated packets follow the selected relationship tour. Dependency tours are illustrations, not measured live traffic. SVG SMIL for paths; HTML player includes pause, hidden-tab/offscreen handling and reduced motion.
- Rendering, colors, label edits, PNG rasterization, and export run locally in the browser without extra model calls.
- Public GitHub import accepts root repositories or direct Markdown file links. Private repository OAuth is not implemented; use document upload. Repository code is never executed.
- The current deployment is private. The in-memory rate limiter is best-effort per isolate, not a billing or durable public abuse-control system. Paid public launch needs durable quotas and your chosen payment integration.

## Reliability and costs

`node --experimental-strip-types scripts/benchmark/check-inputs.mjs` verifies graph references, cycles, source checks, SVG escaping, static/animated separation and reduced-motion support.

`node --experimental-strip-types scripts/benchmark/run.mjs 3` runs three independent generations for each pinned fixture in `scripts/benchmark/corpus.json`. It records API-reported input/cached/output tokens, cost, latency, retry count, graph structure, render time and artifact sizes. It uses the parent's approved `.env.local` without printing secrets. The checked-in `public/benchmark.json` holds measured results. Regenerate after changing the model or prompt.

The corpus is Deno, Tauri, rust-analyzer, Redis Lettuce and Prometheus. Documents are pinned to commits and hashed. Prometheus's document describes v2.3.1; the generated diagram describes that document, not an assertion about the current deployed product. Source line validity and graph validity do not guarantee semantic completeness; review before publishing.

## Deployment

Use the existing Sites identity in `.openai/hosting.json`. Build with `npm run build`; publish only the compiled Worker and public assets. Never package `.env*`, `.dev.vars`, `.wrangler`, `.sites-runtime`, or `node_modules`.
