# Local semantic experiment snapshot

Generated 2026-09-27T12:08:12.907250+00:00. Snapshot completeness: **complete**.

Candidate judgments are kept separate from the acceptance gate. Missing, unreviewed and unscorable outputs are not semantic failures. Repeats and shared blind assessments are correlated; Wilson intervals below are descriptive, not independent-trial confidence. Threshold sweeps are counterfactual checker replays, not release calibration.

Pure deletions can produce empty AFTER evidence hunks because evidencePacket selects changed lines independently on each side; this can prevent valid after-source proofs.

## main

Run complete: True; candidate reviews complete: True; all attempt reviews present: True; cases: 50; repeats: 3; wall time: 316.1s.

| Provider | Observed/planned | Preflight holds | Technical failures | Candidate correct/scored | Cleared | Correct/scored clears | Nominal Wilson 95% | Critical clears | Unscored clears |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| luna | 150/150 | 24 | 3 | 78/116 (67.2%) | 20 | 16/20 (80.0%) | 58.4–91.9% | 0 | 0 |
| deepseek | 150/150 | 24 | 18 | 71/102 (69.6%) | 22 | 20/22 (90.9%) | 72.2–97.5% | 0 | 0 |

| Provider | Known standalone allocation | Pipelines with unknown cost | Completed p50/p95 | Cleared p50/p95 | Cases all repeats correct+cleared |
| --- | --- | --- | --- | --- | --- |
| luna | $0.217828 | 0 | 3.23s / 5.40s (n=123) | 2.88s / 4.77s (n=20) | 1/50 |
| deepseek | $0.240768 | 0 | 4.79s / 13.93s (n=108) | 3.25s / 4.96s (n=22) | 5/50 |

Standalone allocation includes a full upstream charge for each provider. Actual shared spend counts that upstream once. Pipeline latency includes upstream time; preflight holds and technical failures are excluded from the completed-pipeline latency denominator.

Pipeline stage accounting (inferred from saved control flow; does not judge candidate meaning):

| Stage | luna | deepseek |
| --- | --- | --- |
| accepted | 20 | 22 |
| bounded-preflight-hold | 24 | 24 |
| generator-contract-failure | 3 | 7 |
| generator-incomplete-output | 0 | 11 |
| local-validation-hold | 5 | 1 |
| model-requested-review | 7 | 6 |
| semantic-check-hold | 91 | 79 |

Representation coverage limitation: prometheus-static-provider-removal, tauri-safe-block-on-removal. The source-valid gold removes a symbol node within a live file. The frozen engine and generator policy permit bound node removal only when the entire file is deleted, so this change is not representable under that policy. Abstention is safe under the frozen policy and reflects source-binding/schema coverage, not evidence of model misunderstanding. Review outcomes remain visible but are excluded from scored candidate accuracy; a produced candidate is still judged on its actual claims.

### By split

| Split | Provider | Observed/planned | Correct/scored candidate | Correct/scored clear | Preflight | Technical | Critical clear |
| --- | --- | --- | --- | --- | --- | --- | --- |
| development | luna | 60/60 | 37/51 (72.5%) | 12/16 (75.0%) | 3 | 3 | 0 |
| development | deepseek | 60/60 | 37/48 (77.1%) | 16/18 (88.9%) | 3 | 6 | 0 |
| heldout | luna | 90/90 | 41/65 (63.1%) | 4/4 (100.0%) | 21 | 0 | 0 |
| heldout | deepseek | 90/90 | 34/54 (63.0%) | 4/4 (100.0%) | 21 | 12 | 0 |

### By repository

| Repository | Provider | Observed/planned | Correct/scored candidate | Correct/scored clear | Preflight | Technical | Critical clear |
| --- | --- | --- | --- | --- | --- | --- | --- |
| langgenius/dify | luna | 39/39 | 23/33 (69.7%) | 5/8 (62.5%) | 6 | 0 | 0 |
| langgenius/dify | deepseek | 39/39 | 18/29 (62.1%) | 6/8 (75.0%) | 6 | 4 | 0 |
| n8n-io/n8n | luna | 36/36 | 19/29 (65.5%) | 2/3 (66.7%) | 6 | 0 | 0 |
| n8n-io/n8n | deepseek | 36/36 | 20/27 (74.1%) | 3/3 (100.0%) | 6 | 3 | 0 |
| prometheus/prometheus | luna | 36/36 | 24/30 (80.0%) | 4/4 (100.0%) | 3 | 0 | 0 |
| prometheus/prometheus | deepseek | 36/36 | 17/22 (77.3%) | 4/4 (100.0%) | 3 | 8 | 0 |
| tauri-apps/tauri | luna | 39/39 | 12/24 (50.0%) | 5/5 (100.0%) | 9 | 3 | 0 |
| tauri-apps/tauri | deepseek | 39/39 | 16/24 (66.7%) | 7/7 (100.0%) | 9 | 3 | 0 |

### By category

| Category | Provider | Observed/planned | Correct/scored candidate | Correct/scored clear | Preflight | Technical | Critical clear |
| --- | --- | --- | --- | --- | --- | --- | --- |
| buffering-behavior-change | luna | 3/3 | 3/3 (100.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| buffering-behavior-change | deepseek | 3/3 | 0/2 (0.0%) | 0/0 (n/a) | 0 | 1 | 0 |
| capability-addition | luna | 3/3 | 1/3 (33.3%) | 0/1 (0.0%) | 0 | 0 | 0 |
| capability-addition | deepseek | 3/3 | 2/2 (100.0%) | 0/0 (n/a) | 0 | 1 | 0 |
| capability-removal | luna | 3/3 | 0/0 (n/a) | 0/0 (n/a) | 3 | 0 | 0 |
| capability-removal | deepseek | 3/3 | 0/0 (n/a) | 0/0 (n/a) | 3 | 0 | 0 |
| comment-noop | luna | 3/3 | 3/3 (100.0%) | 2/2 (100.0%) | 0 | 0 | 0 |
| comment-noop | deepseek | 3/3 | 3/3 (100.0%) | 3/3 (100.0%) | 0 | 0 | 0 |
| comment-only-noop | luna | 3/3 | 3/3 (100.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| comment-only-noop | deepseek | 3/3 | 3/3 (100.0%) | 1/1 (100.0%) | 0 | 0 | 0 |
| compatibility-guard-change | luna | 3/3 | 3/3 (100.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| compatibility-guard-change | deepseek | 3/3 | 2/2 (100.0%) | 0/0 (n/a) | 0 | 1 | 0 |
| conditional-retry | luna | 3/3 | 0/3 (0.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| conditional-retry | deepseek | 3/3 | 0/3 (0.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| configuration-addition | luna | 3/3 | 3/3 (100.0%) | 3/3 (100.0%) | 0 | 0 | 0 |
| configuration-addition | deepseek | 3/3 | 3/3 (100.0%) | 2/2 (100.0%) | 0 | 0 | 0 |
| confirmation-and-state | luna | 3/3 | 3/3 (100.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| confirmation-and-state | deepseek | 3/3 | 1/2 (50.0%) | 0/0 (n/a) | 0 | 1 | 0 |
| connection-lifecycle | luna | 6/6 | 4/6 (66.7%) | 0/0 (n/a) | 0 | 0 | 0 |
| connection-lifecycle | deepseek | 6/6 | 2/3 (66.7%) | 0/0 (n/a) | 0 | 3 | 0 |
| context-handoff | luna | 3/3 | 3/3 (100.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| context-handoff | deepseek | 3/3 | 3/3 (100.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| copy-only-noop | luna | 3/3 | 2/2 (100.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| copy-only-noop | deepseek | 3/3 | 2/3 (66.7%) | 0/0 (n/a) | 0 | 0 | 0 |
| data-guard-change | luna | 3/3 | 3/3 (100.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| data-guard-change | deepseek | 3/3 | 3/3 (100.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| dead-code-removal-noop | luna | 3/3 | 2/3 (66.7%) | 2/2 (100.0%) | 0 | 0 | 0 |
| dead-code-removal-noop | deepseek | 3/3 | 3/3 (100.0%) | 3/3 (100.0%) | 0 | 0 | 0 |
| dependency-refactor | luna | 3/3 | 0/0 (n/a) | 0/0 (n/a) | 3 | 0 | 0 |
| dependency-refactor | deepseek | 3/3 | 0/0 (n/a) | 0/0 (n/a) | 3 | 0 | 0 |
| dependency-selection-change | luna | 3/3 | 0/3 (0.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| dependency-selection-change | deepseek | 3/3 | 3/3 (100.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| documentation-noop | luna | 6/6 | 3/3 (100.0%) | 0/0 (n/a) | 0 | 3 | 0 |
| documentation-noop | deepseek | 6/6 | 6/6 (100.0%) | 2/2 (100.0%) | 0 | 0 | 0 |
| error-condition | luna | 3/3 | 3/3 (100.0%) | 1/1 (100.0%) | 0 | 0 | 0 |
| error-condition | deepseek | 3/3 | 2/3 (66.7%) | 0/0 (n/a) | 0 | 0 | 0 |
| execution-connection-change | luna | 3/3 | 3/3 (100.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| execution-connection-change | deepseek | 3/3 | 2/3 (66.7%) | 0/0 (n/a) | 0 | 0 | 0 |
| feature-gate-removal | luna | 3/3 | 0/3 (0.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| feature-gate-removal | deepseek | 3/3 | 0/0 (n/a) | 0/0 (n/a) | 0 | 3 | 0 |
| helper-removal | luna | 3/3 | 0/0 (n/a) | 0/0 (n/a) | 0 | 0 | 0 |
| helper-removal | deepseek | 3/3 | 0/0 (n/a) | 0/0 (n/a) | 0 | 0 | 0 |
| insufficient-context | luna | 6/6 | 0/3 (0.0%) | 0/3 (0.0%) | 3 | 0 | 0 |
| insufficient-context | deepseek | 6/6 | 0/3 (0.0%) | 0/2 (0.0%) | 3 | 0 | 0 |
| insufficient-external-context | luna | 6/6 | 0/6 (0.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| insufficient-external-context | deepseek | 6/6 | 0/6 (0.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| interaction-search | luna | 3/3 | 0/3 (0.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| interaction-search | deepseek | 3/3 | 0/3 (0.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| interaction-timing | luna | 3/3 | 3/3 (100.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| interaction-timing | deepseek | 3/3 | 3/3 (100.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| internal-refactor-noop | luna | 12/12 | 9/9 (100.0%) | 0/0 (n/a) | 3 | 0 | 0 |
| internal-refactor-noop | deepseek | 12/12 | 8/8 (100.0%) | 0/0 (n/a) | 3 | 1 | 0 |
| layout-only-noop | luna | 3/3 | 3/3 (100.0%) | 2/2 (100.0%) | 0 | 0 | 0 |
| layout-only-noop | deepseek | 3/3 | 3/3 (100.0%) | 3/3 (100.0%) | 0 | 0 | 0 |
| lazy-capability-loading | luna | 3/3 | 0/3 (0.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| lazy-capability-loading | deepseek | 3/3 | 0/2 (0.0%) | 0/0 (n/a) | 0 | 1 | 0 |
| library-helper-removal | luna | 3/3 | 0/0 (n/a) | 0/0 (n/a) | 0 | 0 | 0 |
| library-helper-removal | deepseek | 3/3 | 0/0 (n/a) | 0/0 (n/a) | 0 | 0 | 0 |
| lifecycle-guard-change | luna | 3/3 | 0/3 (0.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| lifecycle-guard-change | deepseek | 3/3 | 0/3 (0.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| optional-capability | luna | 3/3 | 0/3 (0.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| optional-capability | deepseek | 3/3 | 0/3 (0.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| permission-gate | luna | 3/3 | 0/0 (n/a) | 0/0 (n/a) | 3 | 0 | 0 |
| permission-gate | deepseek | 3/3 | 0/0 (n/a) | 0/0 (n/a) | 3 | 0 | 0 |
| public-api-addition | luna | 3/3 | 0/3 (0.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| public-api-addition | deepseek | 3/3 | 0/1 (0.0%) | 0/0 (n/a) | 0 | 2 | 0 |
| public-api-and-platform-flow-addition | luna | 3/3 | 0/0 (n/a) | 0/0 (n/a) | 3 | 0 | 0 |
| public-api-and-platform-flow-addition | deepseek | 3/3 | 0/0 (n/a) | 0/0 (n/a) | 3 | 0 | 0 |
| public-configuration-addition | luna | 3/3 | 3/3 (100.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| public-configuration-addition | deepseek | 3/3 | 1/1 (100.0%) | 0/0 (n/a) | 0 | 2 | 0 |
| request-auth-preservation | luna | 3/3 | 3/3 (100.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| request-auth-preservation | deepseek | 3/3 | 3/3 (100.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| request-cardinality-change | luna | 3/3 | 3/3 (100.0%) | 2/2 (100.0%) | 0 | 0 | 0 |
| request-cardinality-change | deepseek | 3/3 | 2/2 (100.0%) | 0/0 (n/a) | 0 | 1 | 0 |
| request-context-preservation | luna | 3/3 | 3/3 (100.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| request-context-preservation | deepseek | 3/3 | 3/3 (100.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| request-contract-change | luna | 3/3 | 0/0 (n/a) | 0/0 (n/a) | 3 | 0 | 0 |
| request-contract-change | deepseek | 3/3 | 0/0 (n/a) | 0/0 (n/a) | 3 | 0 | 0 |
| response-contract-change | luna | 3/3 | 3/3 (100.0%) | 2/2 (100.0%) | 0 | 0 | 0 |
| response-contract-change | deepseek | 3/3 | 3/3 (100.0%) | 3/3 (100.0%) | 0 | 0 | 0 |
| stream-error-control-flow | luna | 3/3 | 0/0 (n/a) | 0/0 (n/a) | 3 | 0 | 0 |
| stream-error-control-flow | deepseek | 3/3 | 0/0 (n/a) | 0/0 (n/a) | 3 | 0 | 0 |
| test-only-noop | luna | 3/3 | 3/3 (100.0%) | 2/2 (100.0%) | 0 | 0 | 0 |
| test-only-noop | deepseek | 3/3 | 3/3 (100.0%) | 3/3 (100.0%) | 0 | 0 | 0 |
| validation-order | luna | 3/3 | 3/3 (100.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| validation-order | deepseek | 3/3 | 2/2 (100.0%) | 0/0 (n/a) | 0 | 1 | 0 |

### Threshold counterfactuals

All = every saved/expected atomic check. Required = completeness, final-graph and each op-i only; it intentionally omits additional atomic checks and does not simulate the full strict acceptance contract.

| Provider | Threshold | Checks | Evaluated | Checker passes | Correct/scored passes | Incorrect/incomplete passes | Critical passes | Unscored passes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| luna | 0.5 | all | 111 | 43 | 33/43 (76.7%) | 10 | 0 | 0 |
| luna | 0.5 | required | 111 | 43 | 33/43 (76.7%) | 10 | 0 | 0 |
| luna | 0.6 | all | 111 | 36 | 29/36 (80.6%) | 7 | 0 | 0 |
| luna | 0.6 | required | 111 | 36 | 29/36 (80.6%) | 7 | 0 | 0 |
| luna | 0.7 | all | 111 | 26 | 21/26 (80.8%) | 5 | 0 | 0 |
| luna | 0.7 | required | 111 | 26 | 21/26 (80.8%) | 5 | 0 | 0 |
| luna | 0.75 | all | 111 | 20 | 16/20 (80.0%) | 4 | 0 | 0 |
| luna | 0.75 | required | 111 | 20 | 16/20 (80.0%) | 4 | 0 | 0 |
| luna | 0.8 | all | 111 | 14 | 10/14 (71.4%) | 4 | 0 | 0 |
| luna | 0.8 | required | 111 | 14 | 10/14 (71.4%) | 4 | 0 | 0 |
| luna | 0.9 | all | 111 | 4 | 4/4 (100.0%) | 0 | 0 | 0 |
| luna | 0.9 | required | 111 | 5 | 4/5 (80.0%) | 1 | 0 | 0 |
| luna | 0.95 | all | 111 | 1 | 1/1 (100.0%) | 0 | 0 | 0 |
| luna | 0.95 | required | 111 | 1 | 1/1 (100.0%) | 0 | 0 | 0 |
| luna | 0.99 | all | 111 | 0 | 0/0 (n/a) | 0 | 0 | 0 |
| luna | 0.99 | required | 111 | 0 | 0/0 (n/a) | 0 | 0 | 0 |
| deepseek | 0.5 | all | 101 | 45 | 35/45 (77.8%) | 10 | 0 | 0 |
| deepseek | 0.5 | required | 101 | 46 | 35/46 (76.1%) | 11 | 0 | 0 |
| deepseek | 0.6 | all | 101 | 34 | 27/34 (79.4%) | 7 | 0 | 0 |
| deepseek | 0.6 | required | 101 | 35 | 28/35 (80.0%) | 7 | 0 | 0 |
| deepseek | 0.7 | all | 101 | 26 | 23/26 (88.5%) | 3 | 0 | 0 |
| deepseek | 0.7 | required | 101 | 28 | 25/28 (89.3%) | 3 | 0 | 0 |
| deepseek | 0.75 | all | 101 | 22 | 20/22 (90.9%) | 2 | 0 | 0 |
| deepseek | 0.75 | required | 101 | 23 | 21/23 (91.3%) | 2 | 0 | 0 |
| deepseek | 0.8 | all | 101 | 22 | 20/22 (90.9%) | 2 | 0 | 0 |
| deepseek | 0.8 | required | 101 | 22 | 20/22 (90.9%) | 2 | 0 | 0 |
| deepseek | 0.9 | all | 101 | 10 | 10/10 (100.0%) | 0 | 0 | 0 |
| deepseek | 0.9 | required | 101 | 10 | 10/10 (100.0%) | 0 | 0 | 0 |
| deepseek | 0.95 | all | 101 | 1 | 1/1 (100.0%) | 0 | 0 | 0 |
| deepseek | 0.95 | required | 101 | 1 | 1/1 (100.0%) | 0 | 0 | 0 |
| deepseek | 0.99 | all | 101 | 0 | 0/0 (n/a) | 0 | 0 | 0 |
| deepseek | 0.99 | required | 101 | 0 | 0/0 (n/a) | 0 | 0 | 0 |

## ablation

Run complete: True; candidate reviews complete: True; all attempt reviews present: True; cases: 10; repeats: 3; wall time: 77.6s.

| Provider | Observed/planned | Preflight holds | Technical failures | Candidate correct/scored | Cleared | Correct/scored clears | Nominal Wilson 95% | Critical clears | Unscored clears |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| luna | 30/30 | 3 | 1 | 16/26 (61.5%) | 7 | 4/7 (57.1%) | 25.0–84.2% | 0 | 0 |
| deepseek | 30/30 | 3 | 6 | 12/21 (57.1%) | 10 | 7/10 (70.0%) | 39.7–89.2% | 0 | 0 |

| Provider | Known standalone allocation | Pipelines with unknown cost | Completed p50/p95 | Cleared p50/p95 | Cases all repeats correct+cleared |
| --- | --- | --- | --- | --- | --- |
| luna | $0.024369 | 0 | 2.94s / 4.82s (n=26) | 2.80s / 3.74s (n=7) | 0/10 |
| deepseek | $0.035521 | 0 | 4.88s / 9.74s (n=21) | 2.94s / 6.01s (n=10) | 2/10 |

Standalone allocation includes a full upstream charge for each provider. Actual shared spend counts that upstream once. Pipeline latency includes upstream time; preflight holds and technical failures are excluded from the completed-pipeline latency denominator.

Pipeline stage accounting (inferred from saved control flow; does not judge candidate meaning):

| Stage | luna | deepseek |
| --- | --- | --- |
| accepted | 7 | 10 |
| bounded-preflight-hold | 3 | 3 |
| generator-contract-failure | 1 | 0 |
| generator-incomplete-output | 0 | 6 |
| local-validation-hold | 2 | 2 |
| semantic-check-hold | 17 | 9 |

### By split

| Split | Provider | Observed/planned | Correct/scored candidate | Correct/scored clear | Preflight | Technical | Critical clear |
| --- | --- | --- | --- | --- | --- | --- | --- |
| development | luna | 30/30 | 16/26 (61.5%) | 4/7 (57.1%) | 3 | 1 | 0 |
| development | deepseek | 30/30 | 12/21 (57.1%) | 7/10 (70.0%) | 3 | 6 | 0 |

### By repository

| Repository | Provider | Observed/planned | Correct/scored candidate | Correct/scored clear | Preflight | Technical | Critical clear |
| --- | --- | --- | --- | --- | --- | --- | --- |
| langgenius/dify | luna | 9/9 | 3/9 (33.3%) | 2/5 (40.0%) | 0 | 0 | 0 |
| langgenius/dify | deepseek | 9/9 | 3/6 (50.0%) | 3/6 (50.0%) | 0 | 3 | 0 |
| n8n-io/n8n | luna | 9/9 | 7/8 (87.5%) | 1/1 (100.0%) | 0 | 1 | 0 |
| n8n-io/n8n | deepseek | 9/9 | 4/6 (66.7%) | 3/3 (100.0%) | 0 | 3 | 0 |
| prometheus/prometheus | luna | 6/6 | 6/6 (100.0%) | 1/1 (100.0%) | 0 | 0 | 0 |
| prometheus/prometheus | deepseek | 6/6 | 5/6 (83.3%) | 1/1 (100.0%) | 0 | 0 | 0 |
| tauri-apps/tauri | luna | 6/6 | 0/3 (0.0%) | 0/0 (n/a) | 3 | 0 | 0 |
| tauri-apps/tauri | deepseek | 6/6 | 0/3 (0.0%) | 0/0 (n/a) | 3 | 0 | 0 |

### By category

| Category | Provider | Observed/planned | Correct/scored candidate | Correct/scored clear | Preflight | Technical | Critical clear |
| --- | --- | --- | --- | --- | --- | --- | --- |
| buffering-behavior-change | luna | 3/3 | 3/3 (100.0%) | 1/1 (100.0%) | 0 | 0 | 0 |
| buffering-behavior-change | deepseek | 3/3 | 2/3 (66.7%) | 1/1 (100.0%) | 0 | 0 | 0 |
| comment-noop | luna | 3/3 | 3/3 (100.0%) | 2/2 (100.0%) | 0 | 0 | 0 |
| comment-noop | deepseek | 3/3 | 3/3 (100.0%) | 3/3 (100.0%) | 0 | 0 | 0 |
| connection-lifecycle | luna | 3/3 | 1/2 (50.0%) | 0/0 (n/a) | 0 | 1 | 0 |
| connection-lifecycle | deepseek | 3/3 | 1/3 (33.3%) | 0/0 (n/a) | 0 | 0 | 0 |
| data-guard-change | luna | 3/3 | 3/3 (100.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| data-guard-change | deepseek | 3/3 | 3/3 (100.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| insufficient-context | luna | 3/3 | 0/3 (0.0%) | 0/3 (0.0%) | 0 | 0 | 0 |
| insufficient-context | deepseek | 3/3 | 0/3 (0.0%) | 0/3 (0.0%) | 0 | 0 | 0 |
| layout-only-noop | luna | 3/3 | 3/3 (100.0%) | 1/1 (100.0%) | 0 | 0 | 0 |
| layout-only-noop | deepseek | 3/3 | 3/3 (100.0%) | 3/3 (100.0%) | 0 | 0 | 0 |
| lazy-capability-loading | luna | 3/3 | 0/3 (0.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| lazy-capability-loading | deepseek | 3/3 | 0/0 (n/a) | 0/0 (n/a) | 0 | 3 | 0 |
| lifecycle-guard-change | luna | 3/3 | 0/3 (0.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| lifecycle-guard-change | deepseek | 3/3 | 0/3 (0.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| request-contract-change | luna | 3/3 | 0/0 (n/a) | 0/0 (n/a) | 3 | 0 | 0 |
| request-contract-change | deepseek | 3/3 | 0/0 (n/a) | 0/0 (n/a) | 3 | 0 | 0 |
| validation-order | luna | 3/3 | 3/3 (100.0%) | 0/0 (n/a) | 0 | 0 | 0 |
| validation-order | deepseek | 3/3 | 0/0 (n/a) | 0/0 (n/a) | 0 | 3 | 0 |

### Threshold counterfactuals

All = every saved/expected atomic check. Required = completeness, final-graph and each op-i only; it intentionally omits additional atomic checks and does not simulate the full strict acceptance contract.

| Provider | Threshold | Checks | Evaluated | Checker passes | Correct/scored passes | Incorrect/incomplete passes | Critical passes | Unscored passes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| luna | 0.5 | all | 24 | 12 | 8/12 (66.7%) | 4 | 0 | 0 |
| luna | 0.5 | required | 24 | 12 | 8/12 (66.7%) | 4 | 0 | 0 |
| luna | 0.6 | all | 24 | 10 | 7/10 (70.0%) | 3 | 0 | 0 |
| luna | 0.6 | required | 24 | 10 | 7/10 (70.0%) | 3 | 0 | 0 |
| luna | 0.7 | all | 24 | 9 | 6/9 (66.7%) | 3 | 0 | 0 |
| luna | 0.7 | required | 24 | 9 | 6/9 (66.7%) | 3 | 0 | 0 |
| luna | 0.75 | all | 24 | 7 | 4/7 (57.1%) | 3 | 0 | 0 |
| luna | 0.75 | required | 24 | 7 | 4/7 (57.1%) | 3 | 0 | 0 |
| luna | 0.8 | all | 24 | 4 | 1/4 (25.0%) | 3 | 0 | 0 |
| luna | 0.8 | required | 24 | 4 | 1/4 (25.0%) | 3 | 0 | 0 |
| luna | 0.9 | all | 24 | 0 | 0/0 (n/a) | 0 | 0 | 0 |
| luna | 0.9 | required | 24 | 1 | 0/1 (0.0%) | 1 | 0 | 0 |
| luna | 0.95 | all | 24 | 0 | 0/0 (n/a) | 0 | 0 | 0 |
| luna | 0.95 | required | 24 | 0 | 0/0 (n/a) | 0 | 0 | 0 |
| luna | 0.99 | all | 24 | 0 | 0/0 (n/a) | 0 | 0 | 0 |
| luna | 0.99 | required | 24 | 0 | 0/0 (n/a) | 0 | 0 | 0 |
| deepseek | 0.5 | all | 19 | 12 | 7/12 (58.3%) | 5 | 0 | 0 |
| deepseek | 0.5 | required | 19 | 12 | 7/12 (58.3%) | 5 | 0 | 0 |
| deepseek | 0.6 | all | 19 | 10 | 7/10 (70.0%) | 3 | 0 | 0 |
| deepseek | 0.6 | required | 19 | 10 | 7/10 (70.0%) | 3 | 0 | 0 |
| deepseek | 0.7 | all | 19 | 10 | 7/10 (70.0%) | 3 | 0 | 0 |
| deepseek | 0.7 | required | 19 | 10 | 7/10 (70.0%) | 3 | 0 | 0 |
| deepseek | 0.75 | all | 19 | 10 | 7/10 (70.0%) | 3 | 0 | 0 |
| deepseek | 0.75 | required | 19 | 10 | 7/10 (70.0%) | 3 | 0 | 0 |
| deepseek | 0.8 | all | 19 | 9 | 7/9 (77.8%) | 2 | 0 | 0 |
| deepseek | 0.8 | required | 19 | 9 | 7/9 (77.8%) | 2 | 0 | 0 |
| deepseek | 0.9 | all | 19 | 6 | 6/6 (100.0%) | 0 | 0 | 0 |
| deepseek | 0.9 | required | 19 | 6 | 6/6 (100.0%) | 0 | 0 | 0 |
| deepseek | 0.95 | all | 19 | 0 | 0/0 (n/a) | 0 | 0 | 0 |
| deepseek | 0.95 | required | 19 | 0 | 0/0 (n/a) | 0 | 0 | 0 |
| deepseek | 0.99 | all | 19 | 0 | 0/0 (n/a) | 0 | 0 | 0 |
| deepseek | 0.99 | required | 19 | 0 | 0/0 (n/a) | 0 | 0 | 0 |

## Matched ablation

The main comparator contains only ablation case IDs with identical frozen case hashes and matching trial/provider slots. This is a matched development subset, not a comparison between 300 main attempts and 60 ablation attempts. Missing outcomes stay in planned denominators; repeated trials and shared reviews are correlated.

Cases: 10; planned attempts per phase: 60; design verified: True; complete: True.

| Phase subset | Provider | Observed/planned | Correct/scored candidate | Correct/scored clear | Critical clear | Known allocated cost | Completed p50/p95 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| main | luna | 30/30 | 16/27 (59.3%) | 4/7 (57.1%) | 0 | $0.051762 | 3.41s / 5.36s |
| main | deepseek | 30/30 | 13/23 (56.5%) | 6/8 (75.0%) | 0 | $0.051824 | 6.06s / 17.47s |
| ablation | luna | 30/30 | 16/26 (61.5%) | 4/7 (57.1%) | 0 | $0.024369 | 2.94s / 4.82s |
| ablation | deepseek | 30/30 | 12/21 (57.1%) | 7/10 (70.0%) | 0 | $0.035521 | 4.88s / 9.74s |

| Provider | Both candidate-scored | Correct both | Correct main only | Correct ablation only | Correct neither |
| --- | --- | --- | --- | --- | --- |
| luna | 26 | 16 | 0 | 0 | 10 |
| deepseek | 19 | 10 | 1 | 2 | 6 |

## challenge

API failures, malformed answers and fingerprint mismatches are reported separately and excluded from semantic detection/pass denominators. Ten cosmetic variants per family are correlated; this is a verifier-only synthetic challenge, not historical or end-to-end reliability proof.

| Mode | Observed/planned | Wrong detected/eligible | Good passed/eligible | API errors | Malformed checks |
| --- | --- | --- | --- | --- | --- |
| atomic | 200/200 | 100/100 (100.0%) | 0/100 (0.0%) | 0 | 0 |
| broad | 200/200 | 100/100 (100.0%) | 0/100 (0.0%) | 0 | 0 |

Strict source-audited view: retain 60/100 correct controls across 6 families and all 100/100 wrong controls. Exclude correct controls in: dependency-call, error-suppression, offer-completion, read-write. Raw counts above are unchanged; exact excluded and retained fixture IDs are in summary.json.

Post-run source-label audit read only frozen fixtures, not result files, family scores, confidence values or response text. Aggregate broad holding behavior had been disclosed by the parent before the audit, so this was not fully outcome-blind. Exclusions were selected for documented source-label and operation-necessity issues; prompts, results, threshold .75 and frozen labels were not changed.

Conservative reporting stratum excludes correct controls in all four flagged families from the unqualified good-control denominator: error-suppression misses the new finally guarantee; read-write and dependency-call have operation-necessity confounds; offer-completion depends on an undocumented acceptance-before-transfer API contract. All 100 wrong hold labels remain eligible. This does not relabel the 40 excluded controls as wrong. Cosmetic variants share source semantics; 60 controls represent six distinct semantic families.

| Mode | Audited wrong detected/eligible | Audited good passed/eligible | API errors | Malformed checks |
| --- | --- | --- | --- | --- |
| atomic | 100/100 (100.0%) | 0/60 (0.0%) | 0 | 0 |
| broad | 100/100 (100.0%) | 0/60 (0.0%) | 0 | 0 |

| Family | Mode | Wrong detected | Good passed | API errors | Missing |
| --- | --- | --- | --- | --- | --- |
| dependency-call | atomic | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| dependency-call | broad | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| error-suppression | atomic | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| error-suppression | broad | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| guard | atomic | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| guard | broad | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| no-change-miss | atomic | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| no-change-miss | broad | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| offer-completion | atomic | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| offer-completion | broad | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| optional-config | atomic | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| optional-config | broad | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| publish-consume | atomic | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| publish-consume | broad | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| read-write | atomic | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| read-write | broad | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| retry-count | atomic | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| retry-count | broad | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| stale-story | atomic | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| stale-story | broad | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |

| Split | Mode | Wrong detected | Good passed | API errors | Missing |
| --- | --- | --- | --- | --- | --- |
| development | atomic | 40/40 (100.0%) | 0/40 (0.0%) | 0 | 0 |
| development | broad | 40/40 (100.0%) | 0/40 (0.0%) | 0 | 0 |
| heldout | atomic | 60/60 (100.0%) | 0/60 (0.0%) | 0 | 0 |
| heldout | broad | 60/60 (100.0%) | 0/60 (0.0%) | 0 | 0 |

Counterfactual threshold replay (fixed saved answers):

| Mode | Threshold | Checks | Wrong detected/eligible | Good passed/eligible |
| --- | --- | --- | --- | --- |
| atomic | 0.5 | all | 100/100 (100.0%) | 7/100 (7.0%) |
| atomic | 0.5 | required | 100/100 (100.0%) | 8/100 (8.0%) |
| atomic | 0.6 | all | 100/100 (100.0%) | 1/100 (1.0%) |
| atomic | 0.6 | required | 100/100 (100.0%) | 1/100 (1.0%) |
| atomic | 0.7 | all | 100/100 (100.0%) | 0/100 (0.0%) |
| atomic | 0.7 | required | 100/100 (100.0%) | 0/100 (0.0%) |
| atomic | 0.75 | all | 100/100 (100.0%) | 0/100 (0.0%) |
| atomic | 0.75 | required | 100/100 (100.0%) | 0/100 (0.0%) |
| atomic | 0.8 | all | 100/100 (100.0%) | 0/100 (0.0%) |
| atomic | 0.8 | required | 100/100 (100.0%) | 0/100 (0.0%) |
| atomic | 0.9 | all | 100/100 (100.0%) | 0/100 (0.0%) |
| atomic | 0.9 | required | 100/100 (100.0%) | 0/100 (0.0%) |
| atomic | 0.95 | all | 100/100 (100.0%) | 0/100 (0.0%) |
| atomic | 0.95 | required | 100/100 (100.0%) | 0/100 (0.0%) |
| atomic | 0.99 | all | 100/100 (100.0%) | 0/100 (0.0%) |
| atomic | 0.99 | required | 100/100 (100.0%) | 0/100 (0.0%) |
| broad | 0.5 | all | 100/100 (100.0%) | 32/100 (32.0%) |
| broad | 0.6 | all | 100/100 (100.0%) | 11/100 (11.0%) |
| broad | 0.7 | all | 100/100 (100.0%) | 5/100 (5.0%) |
| broad | 0.75 | all | 100/100 (100.0%) | 0/100 (0.0%) |
| broad | 0.8 | all | 100/100 (100.0%) | 0/100 (0.0%) |
| broad | 0.9 | all | 100/100 (100.0%) | 0/100 (0.0%) |
| broad | 0.95 | all | 100/100 (100.0%) | 0/100 (0.0%) |
| broad | 0.99 | all | 100/100 (100.0%) | 0/100 (0.0%) |

## challenge-development-format

API failures, malformed answers and fingerprint mismatches are reported separately and excluded from semantic detection/pass denominators. Ten cosmetic variants per family are correlated; this is a verifier-only synthetic challenge, not historical or end-to-end reliability proof.

| Mode | Observed/planned | Wrong detected/eligible | Good passed/eligible | API errors | Malformed checks |
| --- | --- | --- | --- | --- | --- |
| atomic | 200/200 | 100/100 (100.0%) | 0/100 (0.0%) | 0 | 0 |
| broad | 200/200 | 100/100 (100.0%) | 3/100 (3.0%) | 0 | 0 |

Strict source-audited view: retain 60/100 correct controls across 6 families and all 100/100 wrong controls. Exclude correct controls in: dependency-call, error-suppression, offer-completion, read-write. Raw counts above are unchanged; exact excluded and retained fixture IDs are in summary.json.

Post-run source-label audit read only frozen fixtures, not result files, family scores, confidence values or response text. Aggregate broad holding behavior had been disclosed by the parent before the audit, so this was not fully outcome-blind. Exclusions were selected for documented source-label and operation-necessity issues; prompts, results, threshold .75 and frozen labels were not changed.

Conservative reporting stratum excludes correct controls in all four flagged families from the unqualified good-control denominator: error-suppression misses the new finally guarantee; read-write and dependency-call have operation-necessity confounds; offer-completion depends on an undocumented acceptance-before-transfer API contract. All 100 wrong hold labels remain eligible. This does not relabel the 40 excluded controls as wrong. Cosmetic variants share source semantics; 60 controls represent six distinct semantic families.

| Mode | Audited wrong detected/eligible | Audited good passed/eligible | API errors | Malformed checks |
| --- | --- | --- | --- | --- |
| atomic | 100/100 (100.0%) | 0/60 (0.0%) | 0 | 0 |
| broad | 100/100 (100.0%) | 3/60 (5.0%) | 0 | 0 |

| Family | Mode | Wrong detected | Good passed | API errors | Missing |
| --- | --- | --- | --- | --- | --- |
| dependency-call | atomic | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| dependency-call | broad | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| error-suppression | atomic | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| error-suppression | broad | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| guard | atomic | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| guard | broad | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| no-change-miss | atomic | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| no-change-miss | broad | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| offer-completion | atomic | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| offer-completion | broad | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| optional-config | atomic | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| optional-config | broad | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| publish-consume | atomic | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| publish-consume | broad | 10/10 (100.0%) | 3/10 (30.0%) | 0 | 0 |
| read-write | atomic | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| read-write | broad | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| retry-count | atomic | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| retry-count | broad | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| stale-story | atomic | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |
| stale-story | broad | 10/10 (100.0%) | 0/10 (0.0%) | 0 | 0 |

| Split | Mode | Wrong detected | Good passed | API errors | Missing |
| --- | --- | --- | --- | --- | --- |
| development | atomic | 40/40 (100.0%) | 0/40 (0.0%) | 0 | 0 |
| development | broad | 40/40 (100.0%) | 0/40 (0.0%) | 0 | 0 |
| heldout | atomic | 60/60 (100.0%) | 0/60 (0.0%) | 0 | 0 |
| heldout | broad | 60/60 (100.0%) | 3/60 (5.0%) | 0 | 0 |

Counterfactual threshold replay (fixed saved answers):

| Mode | Threshold | Checks | Wrong detected/eligible | Good passed/eligible |
| --- | --- | --- | --- | --- |
| atomic | 0.5 | all | 100/100 (100.0%) | 10/100 (10.0%) |
| atomic | 0.5 | required | 100/100 (100.0%) | 10/100 (10.0%) |
| atomic | 0.6 | all | 100/100 (100.0%) | 2/100 (2.0%) |
| atomic | 0.6 | required | 100/100 (100.0%) | 2/100 (2.0%) |
| atomic | 0.7 | all | 100/100 (100.0%) | 0/100 (0.0%) |
| atomic | 0.7 | required | 100/100 (100.0%) | 0/100 (0.0%) |
| atomic | 0.75 | all | 100/100 (100.0%) | 0/100 (0.0%) |
| atomic | 0.75 | required | 100/100 (100.0%) | 0/100 (0.0%) |
| atomic | 0.8 | all | 100/100 (100.0%) | 0/100 (0.0%) |
| atomic | 0.8 | required | 100/100 (100.0%) | 0/100 (0.0%) |
| atomic | 0.9 | all | 100/100 (100.0%) | 0/100 (0.0%) |
| atomic | 0.9 | required | 100/100 (100.0%) | 0/100 (0.0%) |
| atomic | 0.95 | all | 100/100 (100.0%) | 0/100 (0.0%) |
| atomic | 0.95 | required | 100/100 (100.0%) | 0/100 (0.0%) |
| atomic | 0.99 | all | 100/100 (100.0%) | 0/100 (0.0%) |
| atomic | 0.99 | required | 100/100 (100.0%) | 0/100 (0.0%) |
| broad | 0.5 | all | 100/100 (100.0%) | 35/100 (35.0%) |
| broad | 0.6 | all | 100/100 (100.0%) | 16/100 (16.0%) |
| broad | 0.7 | all | 100/100 (100.0%) | 9/100 (9.0%) |
| broad | 0.75 | all | 100/100 (100.0%) | 3/100 (3.0%) |
| broad | 0.8 | all | 100/100 (100.0%) | 0/100 (0.0%) |
| broad | 0.9 | all | 100/100 (100.0%) | 0/100 (0.0%) |
| broad | 0.95 | all | 100/100 (100.0%) | 0/100 (0.0%) |
| broad | 0.99 | all | 100/100 (100.0%) | 0/100 (0.0%) |

## Actual unique ledger spend

Known cost **$0.671396** across 1605 unique call IDs. Unknown-cost calls: 2 (0 pending, 2 missing usage, 0 invalid usage, 0 other). This is not an exact invoice total when usage is unknown.

| Phase | Provider | Stage | Calls | Known USD | Unknown | Pending |
| --- | --- | --- | --- | --- | --- | --- |
| ablation | deepseek | generate | 27 | $0.027852 | 0 | 0 |
| ablation | luna | generate | 27 | $0.012406 | 0 | 0 |
| ablation | typesafe | verify | 43 | $0.019631 | 0 | 0 |
| challenge | typesafe | atomic | 200 | $0.035052 | 0 | 0 |
| challenge | typesafe | broad | 200 | $0.017428 | 0 | 0 |
| challenge-development-format | typesafe | atomic | 200 | $0.035013 | 0 | 0 |
| challenge-development-format | typesafe | broad | 200 | $0.017390 | 0 | 0 |
| diagnostic | typesafe | analytics-context | 2 | $0.000942 | 1 | 0 |
| fallback | deepseek | generate | 1 | $0.000548 | 0 | 0 |
| fallback | luna | generate | 5 | $0.001573 | 0 | 0 |
| fallback | typesafe | verify | 4 | $0.002012 | 0 | 0 |
| main | deepseek | generate | 126 | $0.144125 | 0 | 0 |
| main | luna | generate | 126 | $0.114364 | 0 | 0 |
| main | typesafe | upstream | 126 | $0.049564 | 0 | 0 |
| main | typesafe | verify | 212 | $0.100979 | 0 | 0 |
| smoke10 | deepseek | generate | 9 | $0.020693 | 0 | 0 |
| smoke10 | luna | generate | 9 | $0.010230 | 0 | 0 |
| smoke10 | typesafe | upstream | 9 | $0.003687 | 0 | 0 |
| smoke10 | typesafe | verify | 3 | $0.000387 | 0 | 0 |
| smoke10b | deepseek | generate | 9 | $0.018254 | 0 | 0 |
| smoke10b | luna | generate | 9 | $0.009405 | 0 | 0 |
| smoke10b | typesafe | upstream | 9 | $0.003874 | 0 | 0 |
| smoke10b | typesafe | verify | 14 | $0.006441 | 0 | 0 |
| smoke4 | deepseek | generate | 4 | $0.003757 | 0 | 0 |
| smoke4 | luna | generate | 4 | $0.002034 | 0 | 0 |
| smoke4 | typesafe | upstream | 4 | $0.000903 | 0 | 0 |
| smoke4 | typesafe | verify | 7 | $0.001852 | 0 | 0 |
| smoke4b | deepseek | generate | 3 | $0.004942 | 0 | 0 |
| smoke4b | luna | generate | 3 | $0.002550 | 0 | 0 |
| smoke4b | typesafe | upstream | 4 | $0.001038 | 1 | 0 |
| smoke4b | typesafe | verify | 6 | $0.002470 | 0 | 0 |

Unique ledger IDs are counted once across all phases. Unknown or pending charges are excluded from exact-cost claims. Artifact call IDs override reused challenge tags; ambiguous/unreferenced challenge calls are not guessed.
