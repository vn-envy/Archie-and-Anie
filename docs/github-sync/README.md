# GitHub diff engine — local prototype

Built 26 September 2026. **Not connected to production, a GitHub App, billing, or a public webhook.**

The useful feature is not “regenerate after every PR.” It is a small, source-grounded patch to the existing diagram. Preserve the user's visual decisions; show a reviewable change when code changes a represented responsibility or connection.

## Latest evaluation

The [27 September semantic experiment](semantic-results-2026-09-27.md) compares Luna and DeepSeek with shared upstream TypeSafe on 50 pinned changes. [Measurements and the complete downloadable evidence archive](../evaluations/github-sync-semantic-2026-09-27/README.md) are committed alongside the experimental engine. Neither pipeline is approved for automatic production updates.

## Recommended product design

Use a read-only GitHub App for a multi-customer product. Track one selected branch, with `push` as the canonical change signal; this covers direct pushes and all merge strategies. PR close/merge events can add context, but must not produce a second billable update. A branch update is not proof of deployment. A later release/deployment mode can use those separate signals.

An Action remains a good customer-owned/private-pilot transport. The same engine can run in an Action or the service queue. This resolves the earlier roadmap's Action-first versus App-first wording: prove the transport-independent engine locally first, then choose App installation for the hosted product. Do not create an App or endpoint merely to test graph correctness.

Pipeline:

1. Verify raw-body HMAC and repository/installation/ref binding. Record the delivery and durably enqueue it; acknowledge promptly.
2. A serialized worker resolves the **current** tracked head. Coalesce pushes, deduplicate results, and compare with the last accepted checkpoint. Do not trust delivery ordering or use webhook `before` as the diagram baseline.
3. Read a complete changed-file list and immutable before/after snapshots. Compare file caps, divergent history or missing relevant patches produce review/resnapshot, not partial success.
4. Use source-to-component bindings to focus analysis. Ignore configured unbound release/test/generated/lockfile noise. A bound file always overrides that ignore rule.
5. GPT-6 Luna proposes operations using references to supplied source lines. The engine resolves those references, validates changed-line evidence, bindings, IDs, locks, graph topology, positions and flow continuity. TypeSafe supplies a separate semantic opinion.
6. Present the patch and evidence for review. Acceptance checks the original state hash, revision, source digest and proposal ID again; then writes the new diagram/checkpoint together. Failed or ambiguous work retains the prior version. Downloads remain snapshots.

GitHub documents the [App webhook model](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/using-webhooks-with-github-apps), [push events](https://docs.github.com/en/webhooks/webhook-events-and-payloads#push), [delivery validation](https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries), and [delivery best practices](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks). Use Contents: read, and optionally Pull requests: read. No write permission is needed to maintain diagrams outside a customer repository.

The Compare API returns at most 300 changed files; commit pagination does not remove that cap. This prototype refuses at the cap and above its smaller 40-file budget. Production needs complete local Git tree comparison or a full-snapshot fallback for larger changes. [Compare API documentation](https://docs.github.com/en/rest/commits/commits#compare-two-commits). GitHub does not automatically retry failed webhooks, so scheduled head reconciliation is required. [Redelivery documentation](https://docs.github.com/en/webhooks/testing-and-troubleshooting-webhooks/redelivering-webhooks).

## What exists now

| File | Responsibility |
| --- | --- |
| `lib/sync/model.ts` | Versioned source bindings, locks, bounded operations and proposal types |
| `lib/sync/github.ts` | Public-repository API adapter, pinned snapshots, branch head resolution, signed push verification |
| `lib/sync/evidence.ts` | Relevant-file selection; reconstructs every relevant head file from complete patches; verifies exact citations |
| `lib/sync/analyze.ts` | Bounded GPT-6 Luna delta analysis and TypeSafe second opinion; no automatic retries or fallback spending |
| `lib/sync/engine.ts` | Deterministic graph patching, preserved positions/styles, source-bound acceptance and stale-update refusal |
| `scripts/sync/cli.ts` | Local check and explicit acceptance; a file lock and atomic rename protect state writes |
| `scripts/sync/check.ts` | 24 source, graph, webhook, concurrency and failure regressions |
| `scripts/sync/fetch-fixtures.ts` | Re-fetch the pinned public corpus without executing repository code |
| `scripts/sync/run-pilot.ts` | Live, bounded five-case evaluation; never writes production |
| `scripts/sync/build-report.ts` | Before/after report, raw results and editable/animated drafts |

The adapter is public-repository-only. An optional GitHub token increases the metadata API allowance; raw snapshot downloads deliberately do not receive that token. Private repository transport needs installation-scoped authenticated blob reads before launch.

No repository code is executed. Provider requests receive only bounded changed-line contexts and the scoped baseline diagram, not an entire checkout. Both sides of sensitive-looking renames are refused. This filename check is **not a complete secret scanner**; private-repository opt-in, secret detection/redaction and data retention policy remain production requirements.

## Real-source pilot

Five deliberately chosen historical comparisons across Prometheus, Tauri and n8n. All use immutable adjacent upstream commits, listed in `fixtures.json`. Prometheus #16710 uses its first rebased commit only. Baseline diagrams and file bindings were manually seeded to the affected scope. They were not generated from complete repository snapshots, so this pilot does not prove automatic repository discovery.

| Change | Refined draft | Review gate | API cost | Analysis time |
| --- | --- | --- | ---: | ---: |
| [Prometheus #19271](https://github.com/prometheus/prometheus/pull/19271), documentation link | No graph change | Cleared deterministic filter | $0 | <0.01s |
| [Prometheus #16710 slice](https://github.com/prometheus/prometheus/commit/020e803ee0713e3f21dfe69c5ccb495dbc05c066), unused helper | No high-level graph change | Held: second-opinion score 0.50 | $0.001069 | 7.81s |
| [Tauri #15731](https://github.com/tauri-apps/tauri/pull/15731), internal rename | Preserves existing invoke path | Cleared no-change analysis | $0.001479 | 2.33s |
| [n8n #11489](https://github.com/n8n-io/n8n/pull/11489), Zabbix credential | Adds capability and connections | Held: score 0.46; separate review found one wrong edge kind | $0.001711 | 7.89s |
| [Tauri #6905](https://github.com/tauri-apps/tauri/pull/6905), core process API removal | Removes bound component and obsolete path; no invented replacement plugin | Held: score 0.71 | $0.002249 | 7.99s |

**Interpretation:** two results cleared the prototype gate; three retained the previous diagram and need review. All nine citations in the refined draft outputs match the pinned files. A separate qualitative review found the n8n compatibility edge should be `dependency`, not `request`; the raw result and unapproved visualization preserve that error rather than hiding it with a manual correction. The Tauri removal is supported, and all three negative controls proposed no high-level diagram change. This is not a five-out-of-five accuracy claim.

The first run produced a bad citation in the Tauri removal and was correctly blocked. The refined version uses existing reference IDs rather than asking the model to reproduce file/line/quote triples. No invalid draft was applied to production. TypeScript, 24 engine/safety regressions, 19 existing studio example checks and 7 presentation contracts passed. All 10 local draft/retained animation exports executed in an isolated test harness. The report's local asset links and scripts were checked, but visual browser QA of the HTML report was blocked by the in-app browser's local-file URL policy.

TypeSafe selected `supported` for the held refined cases. Its confidence is a distribution-shape statistic, **not** a probability that a claim is correct. The 0.75 gate is provisional and uncalibrated; it was not lowered to make the benchmark pass. A single broad verification question is still too coarse. Separate per-operation claim, connection-kind and completeness checks are the next experiment. [Confidence semantics](https://docs.typesafe.ai/confidence), [Choice primitive](https://docs.typesafe.ai/primitives/choice).

## Cost and time

- Refined five-case run: **$0.006508**, about 26.05s of serial local analysis/rendering. Model-analyzed cases took 2.33–7.99s each, excluding source fetch.
- Both runs, including rejected/review results: **$0.011006** total measured token-based API cost. Eight DeepSeek calls and seven TypeSafe calls were made; the first failed source-validation case did not call TypeSafe.
- Prices used: existing `deepseek-flash` off-peak rates for Saturday 26 September and `jev-latest` input-token pricing. These are estimates from provider-reported usage, not invoice measurements. [DeepSeek pricing](https://api-docs.deepseek.com/quick_start/pricing), [TypeSafe models](https://docs.typesafe.ai/models).
- No generation credits were charged. Source fetch, initial baseline mapping, queue/hosting/storage, retries in production, support and payment fees are excluded.
- The per-call token budget is bounded; a missing usage response is marked incomplete, never represented as a known zero-cost success.

Do not reprice the product from five short examples. Retain the prior conservative $0.05 effective-update modeling reserve until the 50-change release evaluation includes large repos, failures, rebaselines, bursts and cold-cache input. Separate paid sync allowances from one-off generation packs; free filtering is not the same as unlimited free background analysis.

## Run locally

Run from `app/` with Node 22. The existing credentials can be loaded from a local ignored env file through `SYNC_ENV_FILE`; never put them in a project, proposal, report or command-line value.

```sh
# Re-fetch public test data if the provided outputs/github-sync-fixtures folder is absent.
node --import tsx scripts/sync/fetch-fixtures.ts
node --import tsx scripts/sync/check.ts

# Budgeted live run, then create the local report.
# Set SYNC_ENV_FILE to your local env-file path before running.
node --import tsx scripts/sync/run-pilot.ts ../outputs/github-sync-fixtures ../outputs/my-sync-run --live

# Check an existing source-bound state; optional final argument pins a specific head SHA.
node --import tsx scripts/sync/cli.ts check STATE.json ../outputs/my-proposal HEAD_SHA
# Omitting HEAD_SHA resolves the state’s configured branch.

# After inspecting a cleared proposal, explicitly accept its exact ID.
node --import tsx scripts/sync/cli.ts accept STATE.json ../outputs/my-proposal PROPOSAL_ID
```

The saved benchmark states are pinned replay inputs, not installed live tracking configurations. Configure the intended branch when starting a new tracked state (Tauri currently defaults to `dev`).

The shipped before/after viewer is `outputs/github-sync-pilot/index.html` in the parent workspace. It includes unapproved draft downloads, not an update to the browser's saved project. CLI state writes happen only through `accept`. Held proposals cannot be accepted by that command without further review/reanalysis; they are deliberately safe to inspect as draft files.

## Before production

1. **Mapping/bootstrap:** generate and validate file/symbol bindings at baseline creation. Cache semantic facts by blob hash; model only changed responsibilities plus required unchanged context. Use AST/deployment/API-schema adapters for hard facts where they improve coverage. More icons will not solve this problem.
2. **Semantic evaluation:** expand to at least 50 historical PRs with held-out labels, multiple diagram granularities and full unchanged context. Measure missed changes, spurious edits, unsafe acceptance, review rate and p95 total cost. Calibrate per-operation checks before allowing automatic acceptance.
3. **Durability:** implement repository/ref job serialization, durable idempotency and delivery log, atomic diagram/checkpoint writes, retry accounting and periodic reconciliation. The prototype's signed-signal verifier is not a deployed webhook receiver or durable queue.
4. **GitHub authorization/privacy:** selected repositories only, installation-token refresh, private-blob transport, revocation, disconnect/deletion, explicit persistent-state consent. Existing transient one-off privacy language cannot silently cover sync storage.
5. **Product review:** before/after editor with source links, user-owned field locks and explicit accept/reject. Boundaries, redirects, large changes, branch resets and unknown language structures can require a full rebaseline. Never claim a branch change was deployed.
