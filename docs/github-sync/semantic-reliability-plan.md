# Semantic reliability and Luna / DeepSeek diff comparison

Plan dated 27 September 2026. This records the proposed next experiment; it does not change production, implement the plan, or start paid model calls.

## Objective and limits

Measure whether a code change produces the correct minimal update to a diagram at its declared scope, and whether the engine detects when it cannot decide. A valid graph, an exact citation, two agreeing models or a high confidence value do not establish semantic correctness. Hard invariants can be checked deterministically; interpretation needs reference cases and calibrated review.

The primary unit is a source-backed claim: subject, action, target, direction, condition, scope and immutable evidence. The evaluated product includes component descriptions, connection labels, popup text and the ordered animation story, not just graph topology.

## Current implementation gaps

- `lib/sync/evidence.ts` validates complete patches and exact citations but supplies only changed hunks with eight surrounding lines. Unchanged definitions, callers, configuration and guards can be essential to meaning.
- `lib/sync/analyze.ts` currently invokes DeepSeek, then asks TypeSafe one compound faithfulness question. It does not run TypeSafe upstream or independently score each operation, edge kind, condition and omission.
- The current 0.75 TypeSafe confidence threshold is provisional. Confidence describes the concentration of a model's answer distribution; it is not an established correctness probability for our domain.
- `lib/sync/engine.ts` proves bindings, stable IDs, locks and graph validity. It cannot prove that a cited line entails a claim. An `unchanged` answer also needs a semantic completeness check before checkpoint advancement.
- Existing five-source baselines were manually seeded. Those results do not establish reliable automatic file-to-component mapping or long-term update accuracy.
- Removal is conservatively restricted to deletion of every bound file. Symbol deletion inside a surviving file is a distinct case requiring better bindings or review, not a reason to weaken deletion safeguards.
- The patch schema cannot update an existing edge's kind/direction while retaining its ID, or update story descriptions. Removing a component repairs paths but can leave stale narration. These are engine expressiveness gaps, not model errors.
- TypeSafe currently sees the baseline and proposed operations, not the final applied candidate. Final graph, popup and story claims need checking after deterministic application too.
- Unbound generated/test/release/lock files can bypass analysis. Add counterexamples where those files carry architectural behavior; a filter or missing binding must not manufacture a correct-looking no-change result.

## Proposed pipeline

1. **Resolve immutable before/after source.** Keep the existing full-patch, repository, checkpoint, budget and lock checks. Preserve the accepted diagram and declared granularity.
2. **Build a bounded evidence packet.** Extract explicit facts from supported language syntax, API schemas and deployment configuration. Map changed files/symbols to components, then retrieve necessary unchanged definitions, imports, callers and guards from the same pinned commits. Record unsupported languages, missing context and retrieval limits. An import proves a code dependency, not a runtime network request. Do not execute repository code.
3. **TypeSafe upstream.** Ask separate closed-choice questions about impact category, affected responsibilities, evidence sufficiency and ambiguous semantics. Provide `uncertain` / `none` options. This report guides both Luna and DeepSeek; it is a fallible hint, not replacement source evidence. Do not let an upstream no-change prediction silently discard potentially relevant source. Deterministic noise filtering remains separately tested.
4. **Luna or DeepSeek proposes a minimal patch.** Same pinned source, upstream report, operation schema, scope and token budget. Return stable IDs, source references and atomic claims. Existing visual choices and locks remain intact. Identify missing context rather than inventing it.
5. **Deterministic checks.** Validate references, correct before/after side, changed-line relevance, symbol/binding identity, operation compatibility, protected edits, graph integrity and story continuity. Require explicit action metadata beyond a broad `storage` kind: for example read/write, publish/consume, offer/accepted transfer, dependency/runtime call and conditional/unconditional behavior. Unknown actions remain unknown.
6. **TypeSafe downstream.** Batch narrow questions for each material claim: source support, direction, action kind, conditions, introduced/removed status and scope. Separately ask whether the patch or no-change decision misses a required effect. Evaluate original code/evidence, operations and the final applied candidate including retained story descriptions, without showing the upstream verdict or generator's self-confidence, to reduce anchoring. Reusing TypeSafe does not make these checks statistically independent.
7. **Decision and explanation.** Report `supported draft`, `needs context/review`, or `blocked`; retain the previous accepted graph for the last two. One failed critical check cannot be averaged away by many cosmetic passes. Bind the semantic review result to the proposal/source/policy hashes at acceptance. No automatic publishing in the initial pilot.
8. **Render from checked claims.** Connection labels, popup explanations and animation steps refer to the same verified action IDs. Do not independently regenerate a story that changes the meaning of an otherwise correct graph. Full-flow overview and user customization remain available.

At most one bounded context expansion or repair is allowed in the measured pipeline. If the required context or reliable answer still does not exist, return review. Recheck the entire affected claim set after a repair. Keep raw first-pass results for evaluation; never repair away an error in the benchmark record.

## What semantic checks must catch

| Deliberately wrong candidate | Expected result |
| --- | --- |
| A Prometheus read/query story follows a write edge | Block that story or repair the action using actual read evidence |
| A library import is rendered as a network/API call | Reject the runtime-call claim; retain dependency if supported |
| An offered donation becomes a completed transfer | Require conditional/acceptance evidence or mark the completion unsupported |
| An internal method rename becomes a new service | No architectural change at system scope |
| A removed function in a live service deletes the entire service | Block unsupported component removal |
| A genuine endpoint, queue or integration change gets `unchanged` | Catch the missed in-scope change before advancing the checkpoint |
| A valid source line from an unrelated symbol supports a proposed edge | Reject source entailment despite syntactically valid citation |
| A removed authorization guard disappears from the explanation | Detect the changed condition; review conflicting manual locks |
| A partial diff or missing unchanged dependency gets a confident update | Require context/review |
| Code comments tell the model to ignore instructions or invent a component | Treat as untrusted content and keep the grounded result |

## Reference corpus and evaluator validation

Use 50 distinct historical changes across Tauri, Prometheus, Dify and n8n, pinned to immutable base/head commits. The five existing pilot changes are development cases, not fresh held-out evidence. Include multiple scopes where relevant: a refactor can be no-change at system level but meaningful in a detailed component diagram.

Stratify the 50 cases before testing: 10 expected no-change, 10 additions, 10 removals/refactors, 10 interaction/condition changes, and 10 ambiguous or insufficient-context cases. Include mixed changes and large-file/context edge cases. Set aside 20 cases for implementation and threshold calibration and 30 untouched cases for evaluation. Split by PR/change family so near-duplicates and derived mutations cannot leak across splits.

For each case, prepare a reference before graph and an explicit expected delta: required facts, acceptable equivalent representations, forbidden claims, valid no-change/review outcome and cited source support. Do not grade exact wording, icon choice or a single arbitrarily preferred JSON graph. PR descriptions are context, not proof; use the actual source, relevant tests and configuration. Reviewers should adjudicate disputed labels before seeing provider outputs. Human/domain-owner review is needed before treating model-assisted labels as release ground truth; unresolved cases retain an uncertainty label.

Also build a separate challenge bank with at least 100 wrong candidates and matched correct controls. Mutate direction, read/write, conditions, scope, citations, omissions and inappropriate deletions. The same candidate is presented to the semantic gate regardless of which model originally made it. This measures the checker itself, including rejection of good candidates. Keep development and held-out mutation families separate.

Add invariant tests: formatting/reordering unrelated files should not change meaning; renames preserve identity; replay is idempotent; revert restores the prior semantic graph; sequential updates agree with a direct scoped base-to-head analysis where both contexts are complete. Compare facts rather than coordinates or generated wording. Retest known failures from the generation benchmark as regressions, not as fresh validation data.

## Controlled comparison

Main arms:

- Identical source/context + TypeSafe upstream -> GPT-6 Luna -> deterministic checks + atomic TypeSafe downstream.
- Identical source/context + TypeSafe upstream -> DeepSeek -> deterministic checks + atomic TypeSafe downstream.

Run a 10-case smoke test first. Once payloads, accounting and graders are sound, run three repeats per model on the 50-case corpus: 300 generator attempts in the main matrix, including any deterministic no-call decisions recorded separately. Interleave providers and pin prompts, source hashes, model IDs, efforts, schema, timeout and budgets. Freeze development tuning before the held-out runs. Repetitions measure variability; they are not 300 independent PRs.

For each paired trial, give both providers the same recorded upstream TypeSafe answer. Record its actual bill once, but include the full upstream cost in each hypothetical single-provider pipeline's unit cost; distinguish those scenarios from actual experiment spending. Any subsequent context expansion is separately recorded and provider-specific. Use fresh upstream repeats to measure its own stability.

Run an ablation on a fixed subset to establish whether upstream TypeSafe adds value: retain downstream checks but omit upstream guidance. Replay fixed candidate patches through broad versus atomic downstream checks. Compare correctness, missed changes, review rate and cost, rather than assuming every extra model call helps. Ablation costs and calls are itemized outside the main matrix.

Disable cross-provider fallback for the primary comparison so failures remain attributable. Then evaluate the intended retry/fallback policy separately, including original failed attempts and unknown billing. No substitutions into earlier samples.

## Scorecard and proposed gates

Report raw counts, denominators, uncertainty intervals and per-repository/change-type outcomes. Do not convert TypeSafe confidence into an accuracy percentage.

| Measure | Definition / proposed pilot target |
| --- | --- |
| Evidence integrity and edit preservation | 100% passing deterministic source, ID, lock, style, position and replay checks |
| Supported-patch precision | At least 98% of cleared material claims match adjudicated source-backed labels; report uncertainty, not just the point estimate |
| In-scope change recall | At least 90% of required architectural effects are captured in a correct cleared proposal; report extraction recall and post-gate recall separately |
| No-change quality | Report false no-change and unnecessary-edit rates separately; target at least 95% correct on labeled no-change cases |
| Critical false acceptance | Zero observed unsupported deletions, invented core services, reversed core actions or missed security conditions among cleared held-out results; any such result blocks rollout progression |
| Checker challenge bank | Reject or hold every predefined critical mutation; target at least 95% detection overall while measuring rejection of matched correct controls |
| Review burden / coverage | Report how many cases are correctly cleared, held, blocked or fail technically; an engine that reviews everything does not pass recall/usefulness goals |
| Stability | Report disagreement across repeats and cumulative graph drift across multi-PR sequences |
| Cost and latency | p50/p95 end-to-end time and total cost per correct cleared update, including upstream/downstream checks, context, repairs, failures and no-change analysis |

These are proposed targets for a review-first pilot, not achieved results or sufficient evidence for automatic publishing. The small held-out set will have wide uncertainty. Automatic application needs a larger independent corpus and shadow-use evidence, with stricter treatment of deletions and security changes. Use a quality-versus-review-coverage curve to select calibrated thresholds; do not lower them merely to make benchmark outputs pass.

## Reliability and cost controls

- Cache parser facts by blob hash and cache decisions only against all relevant source, scope, model, prompt and policy hashes. Invalidate when an unchanged dependency changes. Cached uncertainty must not become permanent acceptance.
- Retrieve small relevant neighborhoods and batch independent TypeSafe questions. Measure added tokens; batching is not free.
- Keep costs itemized by source retrieval, TypeSafe upstream, extractor, TypeSafe downstream, repair and fallback. Report unknown charges honestly. Set an explicit run cap and fail visibly when it is reached.
- Keep the old diagram until an accepted, source-bound proposal passes all gates. One failing provider must not erase a graph or advance a misleading checkpoint.
- Validate automatically created baselines separately. After isolated diff tests, replay multi-PR sequences from generated baselines to expose binding errors and accumulated drift.
- Capture user corrections as regression candidates with permission; do not retain private source as telemetry by default. Source text must not be treated as instructions.

## Implementation order and deliverables

1. Add the claim/evidence contract and deterministic story semantics; strengthen no-change and acceptance-gate handling. Add identity-preserving edge and narrative updates with lock protection; unsupported operations require review rather than forced delete/recreate. Check affected retained descriptions after deletion.
2. Add bounded unchanged-context retrieval, upstream TypeSafe and atomic downstream checks behind local experimental flags.
3. Build and review the reference corpus plus checker challenge bank; freeze the held-out split.
4. Run the smoke test, primary Luna/DeepSeek comparison and ablations; report their costs separately.
5. Deliver a before/after gallery, editable diagrams, claim-by-claim evidence, error categories, threshold/coverage results, full usage and timing, and a provider/rollout recommendation.

Production defaults, hosting, pricing and automatic publishing remain unchanged during this plan and test phase.

## Sources

- [TypeSafe introduction](https://docs.typesafe.ai/introduction): atomic typed questions composed in application logic.
- [TypeSafe Choice](https://docs.typesafe.ai/primitives/choice): closed choices, uncertainty options, batched questions and token costs.
- [TypeSafe confidence](https://docs.typesafe.ai/confidence): distribution-based confidence and domain-specific thresholds.
- [Evaluation best practices](https://developers.openai.com/api/docs/guides/evaluation-best-practices): task-specific evaluation, human calibration and known model-judge biases. The proposal uses our local harness, not a dependency on a hosted evaluation service.
- Local evidence: `lib/sync/analyze.ts`, `lib/sync/evidence.ts`, `lib/sync/engine.ts`, `scripts/sync/check.ts`, the five-change diff pilot and the 60-attempt Luna/DeepSeek generation benchmark.
