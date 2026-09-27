# Archie & Anie — code-diff semantic experiment

The [results package](../evaluations/github-sync-semantic-2026-09-27/README.md) contains the tables, raw measurements and downloadable visual gallery with the complete evidence archive.

27 September 2026. Local experiment; production, hosting, provider defaults and published diagrams were not changed.

**Recommendation: keep the production default for now. Luna is a promising faster draft generator and bounded fallback, but this experiment does not establish a reliable automatic diagram updater with either model. Fix context selection, symbol bindings and semantic completeness checking before a production switch.**

## What ran

Fifty distinct, immutable historical changes from Tauri, Prometheus, Dify and n8n; three repeats with each provider. Both received the same source, instructions, schema, budget and recorded upstream TypeSafe report for each paired trial. Eligible proposals went through deterministic validation and separate downstream TypeSafe questions. The main comparison disabled retries and fallback.

- 300 planned pipeline slots; 252 actually called an extractor. Eight cases per provider stopped in preflight: seven exceeded the bounded evidence context and one hit the credential-file filter. These 48 no-call slots remain in the coverage denominator.
- 20 development and 30 held-out cases. Actual reference mix: 34 changes, 12 no-change cases and four missing-context probes. This differs from the proposed equal change-category quotas; it is not a balanced estimate of production traffic.
- Reference labels were source-reviewed by an independent assistant before the main run. Output reviewers saw anonymous candidates, source and references, without provider identity, gate status or cost. Identical outputs share a review. These are model-assisted judgments, not human certification.
- GPT-6 Luna and DeepSeek Flash, low reasoning, 4,000 output-token limit; TypeSafe Jev 1.13.0; fixed 0.75 confidence threshold. Prompt, schema, source, implementation and case hashes were frozen. No tuning on held-out outcomes.

## Main results

| Measure | GPT-6 Luna + TypeSafe | DeepSeek + TypeSafe |
| --- | ---: | ---: |
| Planned slots / extractor calls | 150 / 126 | 150 / 126 |
| Correct scored drafts | 78/116 (67.2%) | 71/102 (69.6%) |
| Output/contract failures | 3 | 18 |
| Correct cleared results, including no-change | 16/20 cleared | 20/22 cleared |
| Incomplete results incorrectly cleared | 4 | 2 |
| Correct drafts for actual changes | 50/102 change slots | 40/102 change slots |
| Correct actual changes cleared | 8/102 | 5/102 |
| Pipeline latency, median / p95 | 3.22s / 5.39s | 5.06s / 18.90s |
| Mean API cost per extractor-started pipeline | $0.001729 | $0.001911 |
| Hypothetical standalone cost of this 150-slot run | $0.217828 | $0.240768 |

Latency above includes failed extractor runs and excludes instantaneous preflight holds. Costs include upstream and downstream TypeSafe, with the shared upstream bill allocated in full to each hypothetical standalone provider. Do not add those two allocations to calculate actual spending. Conditional draft accuracy excludes missing/malformed outputs and explicit review decisions; coverage counts retain them. Raw no-change, failure, review and per-repository denominators are in `tables.md` and `summary.json`.

Luna was about 36% faster at the median and 9.5% cheaper in this observed run. It produced more correct drafts across all planned slots and fewer malformed/incomplete outputs. DeepSeek had slightly higher correctness among scored drafts and cleared results. The small, correlated sample does not establish a statistically reliable semantic winner.

The main batch took **5 minutes 16 seconds**. Neither provider meets the proposed 98% supported-result precision and 90% change-recall goals. Across 192 reference-required checks for actual-change slots per provider, Luna represented 112 before the gate and 10 in cleared results; DeepSeek represented 87 and five. These are task-specific reference checks, sometimes containing multiple details, rather than a formal atomic-claim accuracy measure.

On the 30 held-out cases, each provider cleared only four of 90 slots, and all four were judged correct. That tiny clearance count is evidence of low useful coverage, not proof of production safety. No critical cleared error was observed in this sample.

## Where the engine failed

1. **Completeness remains weaker than factual support.** Five cleared attempts correctly described Dify's PDF-worker URL formula but did not resolve the actual deployed URL requested by that deliberately concrete scope. The deployment prefix was unavailable. One Luna Zabbix result mentioned registration but omitted the new adapter, relationship, configuration and test contract required by its scope. All six false clears were incomplete, noncritical results; they were not fabricated deployments or reversed core actions.
2. **A valid citation is not a complete explanation.** Several drafts preserved correct local claims while leaving old descriptions or omitting guards, final flushing, feature reporting or lifecycle details. The final rendered graph and story need their own coverage checks.
3. **The evidence packet loses important context.** It selects each side's context around lines changed on that side. A pure deletion can therefore expose no AFTER hunks even when the full after file exists locally. Seven large changes also exceeded the input bound. A conservative credential-name filter held one ordinary code case. These are retrieval/filtering limitations, not provider outages.
4. **File bindings cannot express every symbol deletion.** Removing `StaticProvider` or `safe_block_on` is correct at the helper-level reference scope, but the experimental policy permits node deletion only when every bound file is deleted. Both helpers live inside surviving files. The 12 combined review decisions are safe under that policy and count as engine coverage gaps, not failures of model understanding.
5. **Output contracts still need repair support.** DeepSeek had 11 truncated outputs and seven other contract failures. Luna's three failures came from citations resolving to source lines longer than the quote contract permits. These are measured end-to-end pipeline failures; the report does not label all of them API failures.

## Does TypeSafe improve decisions?

The controlled checker test presented the same candidates to one broad question and to the atomic-question gate. It contained ten semantic families with ten cosmetic variants each, not 100 independent error types.

At the fixed threshold, **both modes held all 100 wrong candidates and passed zero correct controls**. A separate source-label audit flagged 40 of the 100 intended good controls for incomplete reference labels, unnecessary edits or an undocumented API assumption. The conservative audited view retains 60 clean controls across six families: **zero of those 60 passed either gate**. Raw results and all exclusions remain available. The audit did not read individual result files, although the aggregate holding behavior was already known.

This gate is too conservative while still missing completeness failures on real changes. Adding more questions or simply lowering the threshold is not a demonstrated solution. Counterfactual threshold tables are included for diagnosis, not as a newly calibrated release policy.

The upstream ablation used the same ten development cases, three repeats, and unchanged downstream checks:

| Correct drafts across the same 30 slots per provider | With upstream TypeSafe | Without upstream TypeSafe |
| --- | ---: | ---: |
| Luna | 16 | 16 |
| DeepSeek | 13 | 12 |

This is not convincing evidence of a general upstream accuracy gain. One no-upstream DeepSeek draft reversed MCP abort behavior from closing to connecting; downstream checking held it. That isolated error does not establish causality. The ablation cost $0.059890 and took 1 minute 18 seconds. It ran later with warmer caches, so the entire cost difference cannot be attributed to removing upstream TypeSafe.

A separate development-only fallback test selected six output/format failures and allowed one alternate provider. All six produced parseable answers; only one cleared, a correct no-change result. Extra spend was $0.004133. Fallback was never used to override semantic rejection. Transient network retry behavior was checked with mocked failures; no live transient error occurred in the main or ablation runs.

## Cost reconciliation

| Work | Usage-priced API cost |
| --- | ---: |
| Main comparison, shared upstream counted once | $0.409032 |
| No-upstream ablation | $0.059890 |
| Final broad/atomic checker batch | $0.052480 |
| Development checker batch | $0.052403 |
| Smoke runs and diagnostics | $0.093459 |
| Alternate-provider fallback | $0.004133 |
| **Total known estimate** | **$0.671396** |

The ledger contains 1,605 unique calls, with usage receipts for 1,603. Two earlier TypeSafe context-rejection requests have no usage receipt; their charges are **unknown**, not asserted to be zero. No pending calls remain. These figures price reported tokens at the recorded rates, rather than asserting an invoice total; they exclude taxes, hosting, GitHub polling, persistence and human review.

The run used DeepSeek's off-peak schedule and some cached input. Repricing the same token counts with no cache gives approximately $0.001787 per analyzed Luna pipeline and $0.002883 for DeepSeek off-peak; DeepSeek's peak-rate scenario is approximately $0.004998. These are estimates, not additional measured runs. `cache-sensitivity.json` contains the calculations. The experiment spend guard was a soft dispatch threshold, not a hard billing cap.

Rates were recorded on 27 September 2026 from [OpenAI's Luna model page](https://developers.openai.com/api/docs/models/gpt-6-luna), [DeepSeek pricing](https://api-docs.deepseek.com/quick_start/pricing/) and [TypeSafe models](https://docs.typesafe.ai/models). The ledger and frozen API adapter retain token categories and pricing inputs.

## What to build next

1. **Retrieve evidence by symbol and dependency.** Bind components to stable symbols/ranges, retain both sides of deletions, and fetch affected definitions, callers, guards and configuration. Support helper removal without granting whole-service deletion from a partial file change.
2. **Create an explicit required-change checklist before drafting.** Independently extract what changed, what stayed, and which deployment/runtime facts are unknown. Match the proposed graph against that checklist so a supported but incomplete patch cannot clear.
3. **Check individual claims against small source slices.** Separate observed code behavior from inferred deployment behavior. Use deterministic checks for explicit relations where available, and TypeSafe for narrow ambiguous claims. Calibrate question design and thresholds on development data, then test a new held-out set with human source review.
4. **Repair the contract once, then stop.** Use valid citation references and action/kind combinations by construction; allow one measured repair for format/citation errors. Preserve IDs, user edits and the old checkpoint whenever meaning remains unresolved.
5. **Run a review-first shadow pilot.** Measure multi-PR drift from automatically generated baselines and real saved diagrams before enabling automatic application. Keep Luna available for a draft/fallback experiment; do not silently replace the current production route based on these results.

## Delivered and verified

The local engine now supports identity-preserving edge updates, explicit action/condition metadata, story updates, locked stories and source-bound semantic clearance. Acceptance revalidates the final graph and binds the proof to the source, baseline and proposal. These additions are experimental and not wired into production.

- 24 existing engine checks, 26 new semantic-contract checks and 23 mocked transport/harness checks passed; TypeScript validation passed.
- An independent audit reconciled 76 matrix, review, cost, timing and challenge-accounting checks without discrepancy.
- 325 first-repeat main/ablation artifact sets passed editable-project roundtrip, SVG/HTML generation and headless player-control contract checks. Two representative rendered SVG previews were visually inspected. This is not a browser/device or full production UX test.
- Open `index.html` for the 50-case before/after gallery. It distinguishes proposed drafts, retained diagrams, gate results and independent reference judgments. Each available view includes SVG, animated HTML and editable project downloads.
- `results.csv`, `tables.md`, `summary.json`, `reviews/`, `ledger/`, immutable case snapshots and frozen implementation hashes retain the full evidence trail. Development failures were not discarded.

The baselines are manually source-scoped and only eight of 50 include ordered flows. This experiment does not prove automatic repository discovery, broad-language coverage, long-running multi-PR stability, prompt-injection resilience or universal diagram correctness. Repeats and cosmetic challenge variants are correlated; the nominal intervals in the raw tables should not be interpreted as independent-trial confidence bounds.
