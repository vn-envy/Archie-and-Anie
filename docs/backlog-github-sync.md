# Backlog: diagrams that follow shipped code

Status: local prototype built and tested 26 September 2026; not connected to production. Research, implementation, real-source results and release gates are in [the diff-engine report](github-sync/README.md).

Connect a selected repository through a read-only GitHub App. Track a branch, retain the diagram and its source-file/commit mapping, inspect relevant changes, and propose a versioned graph patch. Preserve stable component IDs, positions, labels and user-locked edits. Review before publishing is the first release default; a stable live link can follow the accepted version. Downloaded exports remain snapshots. Branch updates must not be described as deployed code; release/deployment triggers are a separate option.

Start with one diagram per repository and documented architecture, API definitions, deployment configuration and service entry points. Ignore irrelevant changes, coalesce rapid pushes, validate webhook signatures, deduplicate deliveries, bound analysis/retries and reconcile from the last processed commit. Never execute repository code. Inferred relationships require evidence and review; uncertain or oversized changes must not silently replace the diagram.

Sync explicitly opts into persistent diagram/source mapping and GitHub authorization. Define private-repository access, deletion, history retention and disconnect behavior before release. Existing one-off generation remains separate.

## Pricing hypothesis, not an approved offer

| Proposal | Repositories | Updates/month | Monthly price | Modeled contribution margin |
| --- | ---: | ---: | ---: | ---: |
| Sync Solo | 1 | 25 | $9.99 | 72.48% |
| Sync Builder | 5 | 100 | $29.99 | 70.99% |

Model: full allowance usage, $0.05 effective cost per accepted update (including failed, retried and no-change analysis), 6% + $0.40 payment fees, and $0.50/$1.50 monthly infrastructure reserves. Excludes development, support, marketing, refunds and other overhead. At $0.10 effective cost, margins fall to about 60%/54%. Larger updates need an explicit higher allowance quote; no unlimited sync promise, duplicate charges or charges for failed updates. Existing pack prices/terms are not changed by this proposal.

## Release gate

Replay 50 historical PRs across Tauri and Prometheus before setting public allowances. Measure missed and spurious architectural changes, preserved manual edits, total usage including failures/fallback, p50/p95 latency and cost. The recent half-cent generation examples were short, often cached, off-peak scenarios—not sync benchmarks. The repository-document batch reported $0.021618 per completed artifact when known failures were included. TypeSafe currently repairs enum/evidence issues conditionally; it is not a full semantic review on every generation.

Adjacent backlog: API/MCP delivery and private enterprise component/workflow packs remain separate roadmap items.
