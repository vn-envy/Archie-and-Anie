# Pro alignment: what the evidence now supports

27 September 2026. Built and measured on `develop`. Nothing here changes production, pricing or the launch offer; it is the input for the pricing and distribution discussion.

## Summary

- **Pro's core ("keep my architecture diagram current as code changes") is now mostly deterministic.** A code fact diff decides *what* changed, at $0 and in about a second. A model is only needed to describe behaviour changes, and only for the declarations the diff points at.
- **Against the frozen 27 September corpus** (50 real historical changes, gold written from source), the fact engine:
  - flagged **all 38 real changes**, with no false "nothing changed";
  - cleared **7 of 12 no-ops for free**;
  - located **66 of 69** required clauses (96%) inside its checklist.

  The earlier LLM-only pipeline cleared a correct update in **8 of 102** real-change attempts (Luna, the better of the two).
- **The 8 changes the LLM pipeline could not even send**, because the evidence was over budget or a filename filter held it, now all get checklists. The 7 real changes among them have every required clause covered, usually with a fraction of the context (for example 168 lines instead of 978).
- **On this repository's own history** (6 commits), the diagram updated itself on 4, with 8 operations proven by code: new modules and their import links. It correctly changed nothing on 2. It listed 15 behaviour changes for review and deleted nothing. Cost: $0.
- **Pricing implication:** push processing is nearly free, so Pro can be priced on value (repositories, seats, surfaces) rather than on metered updates. The only metered part is model-written narration of behaviour changes. The earlier $0.05-per-update reserve looks roughly 10× too conservative. Keep it until a shadow pilot measures real pushes.

## What was built

| Piece | File | Role |
| --- | --- | --- |
| Fact extraction | `lib/facts/scan.ts`, `lib/facts/extract.ts` | Scans TypeScript/JavaScript, Go, Rust and Python without running them. Reads declarations with rename-insensitive body hashes, imports, routes, environment reads, called hosts and manifest dependencies. |
| Fact diff | `lib/facts/diff.ts` | Classifies each change as cosmetic, noise, structural or behavioural. Handles renames, moves and unused-code removal. Cites whole declarations on both sides and binds them to diagram components. |
| Corpus replay (E6) | `scripts/sync/fact-replay.ts` → `docs/evaluations/fact-diff-2026-09-27/` | Scores the diff against the gold labels, with a development/held-out split. |
| Repository baseline | `lib/facts/repo.ts` | Draws a whole repository from facts: directory components, import dependencies, entry points, external services and storage, each bound to its files. |
| Fact-backed sync | `lib/sync/fact-sync.ts` | Turns the diff into operations for the **existing** engine, which still enforces citations, bindings, locks and checkpoints. Applies additions, notes entry points, and sends removals and behaviour changes to review. |
| Self-history dry run | `scripts/sync/self-history.ts` → `docs/evaluations/fact-sync-self-2026-09-27/` | Baseline at one commit, then walks later commits. Output: generated PR comments and before/after diagrams. |
| Regression tests | `scripts/check-facts.ts` (in `npm run check:engine`) | Per-language extraction, cosmetic, contract, rename/move, noise, and a three-commit sync with a lock. |

## Evidence

### Corpus replay: detection and localisation

These are different jobs. The fact engine answers *did something that matters change, and where?* The 27 September pipeline was asked to *write the correct update*. The right product design uses both, in that order.

| Fact engine (deterministic, $0, 1.4 s for all 50) | All | Development (20) | Held-out (30) |
| --- | ---: | ---: | ---: |
| Real changes flagged | 38/38 | 12/12 | 26/26 |
| No-ops cleared | 7/12 | 6/8 | 1/4 |
| Required clauses whose cited lines are in the checklist | 66/69 | 19/21 | 47/48 |
| Context handed to a reader, vs ±8-line hunk windows | −16% | | |

For reference, the same corpus under the LLM-only pipeline:

- 67–70% of scored drafts were correct.
- Correct actual changes cleared: 8/102 (Luna) and 5/102 (DeepSeek).
- 4 of 90 held-out slots were cleared per provider.
- 8 cases per provider never reached the model.

Of that run's $0.459 in model spend, $0.054 (12%) went on the cases the fact engine now clears for free. This corpus deliberately over-represents real changes; real repositories push many test, docs and dependency-only commits, so the free share should be higher. That is a hypothesis for the shadow pilot, not a result.

Honesty notes:

- **What remains in no-ops.** The 5 no-ops still flagged are behaviour-preserving refactors, a copy change and dead code kept alive by a placeholder reference. They go to a reader, so they are not free.
- **Held-out integrity.** One held-out case exposed a general extractor bug (a blank line inside a multi-line parameter list ended the function). Fixing it moved held-out changes from 25/26 to 26/26. After that, no further tuning was done on held-out outcomes.
- **Labels.** They are model-assisted and source-reviewed, not human-certified.

### This repository's own history

| Commit | Outcome | Operations | For review |
| --- | --- | ---: | ---: |
| 504934b local Cloudflare runner | no structural change | 0 | 1 |
| 71b85d0 router junction fix | no structural change | 0 | 1 |
| f7af7de IR and tour planner | **new IR component** and its import link | 2 | 0 |
| 84eff2a importers | **new Import component** and 2 links | 3 | 4 |
| 0f25a48 instant import, remix | 2 new links; 2 entry points noted | 2 | 9 |
| dcbf4eb fact diff | **new Facts component** | 1 | 0 |

Each update went through the existing engine's proposal and acceptance, with changed-line citations from bound files. All 6 commits took about 1 s of analysis, with no model calls. `pr-comments.md` in the evaluation folder is what a GitHub PR comment would say.

## How Pro features line up

| Pro feature | Readiness | Automation | Marginal cost per push | Left to build |
| --- | --- | --- | --- | --- |
| Diagram of a repository from code | Works | Full | $0 | Multi-level views: 23–26 components is busy. Place new components next to their neighbours. |
| Keep it current on every push | Works for additions | Additions auto; removals and behaviour to review | $0 for the diff | Durable queue, idempotent webhooks, fact index by blob SHA |
| PR architecture comment | Content works (`pr-comments.md`) | Full | $0 | Read-only GitHub App, before/after images in the comment |
| Narrate behaviour changes | Localised, not written | Model on flagged declarations only | Model cost: about $0.002 per analysed change measured on 27 September | Narration step and a scored run against the same gold (E6b) |
| Drift (docs or diagram vs code) | Facts exist | Full | $0 | Comparison and report |
| Architecture rules (for example "UI must not import the database layer") | Import graph exists | Full | $0 | Rule syntax and a PR check |
| Architecture changelog and time-lapse video | A state per commit exists | Full | $0 | Rendering (feed video is roadmap G2.3) |
| Private repositories | Not started | n/a | n/a | GitHub App installation tokens, storage consent, deletion |
| More languages | TS/JS, Go, Rust, Python | n/a | n/a | Java/Kotlin, C#, Ruby, PHP extractors |

**Recommended automation policy:**

- Apply what code proves: a new module, a new external call, new bound storage, a new dependency.
- Propose what a model infers: narration, behaviour descriptions.
- Hold anything that removes or rewrites.

The existing engine's locks, checkpoints and proof binding already enforce this.

## Inputs for the pricing and distribution discussion

- **Cost shape.** Push processing is CPU-only and small (tens to hundreds of milliseconds per commit). Pro need not meter pushes. The only variable model cost is narration of flagged behaviour changes. That can be included up to a monthly allowance, or run only on the default branch.
- **Where Pro is visible.** PR comments and living README embeds put the product in front of every reviewer on a team. That is distribution inside organisations, complementing the public sharing loop from Goal 2.
- **The paid step.** Deterministic features (baseline, sync, rules, drift, changelog) cost almost nothing and can be generous. Model-written narration and private repositories are where cost and trust live; they are natural Pro and Team boundaries.
- **Still unmeasured:**
  - the share of real pushes that are no-ops (shadow pilot);
  - narration quality and cost on flagged items (E6b);
  - review burden per week per repository;
  - infrastructure cost per connected repository.

## Next, in order

1. **Deploy `develop` to a Cloudflare staging Worker** once the credentials load in a new session. The dry run shows a 2.86 MB gzipped Worker (paid limit 10 MB; free 3 MB is tight) and 7,082 static assets, none over 25 MB.
2. **Read-only GitHub App in shadow mode** on 3–5 repositories, posting comments to the repository owner only, to measure no-op share, review load and drift over several weeks.
3. **E6b:** add model narration for flagged behaviour changes, with declaration-scoped context, and score it on the same gold.
4. **Multi-level views and neighbour-aware placement**, so repository diagrams stay readable.
5. **Accounts and workspaces** with opt-in persistence (roadmap G3.1). Then decide the Pro and Team packaging.
