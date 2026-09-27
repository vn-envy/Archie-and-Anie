# Semantic diff experiment — 27 September 2026

Read the [decision report](../../github-sync/semantic-results-2026-09-27.md) first. This is a local research result, not a production release or a recommendation to switch providers.

## Results

- [All 300 main pipeline slots](results.csv)
- [Metrics and denominators](tables.md), [machine-readable summary](summary.json)
- [Required-change coverage](decision-metrics.json) and [pricing sensitivity](cache-sensitivity.json)
- [Integrity audit](final-integrity-audit.json) and [controlled-fixture source-label audit](challenge-source-audit.json)

The loose JSON copies replace machine-specific workspace roots with placeholders. Their measurements are unchanged. Historical hashes in the audit refer to the original files inside the archive.

## Complete evidence and visual gallery

Download [experiment-evidence.zip](experiment-evidence.zip), verify it against [the SHA-256 checksum](experiment-evidence.zip.sha256), and extract it locally. Open its `index.html` for the 50-case before/after gallery with SVG, animated HTML and editable project downloads. GitHub does not execute the gallery or animations inline.

The archive is the byte-for-byte original experiment deliverable. It includes pinned public-source case snapshots, main and ablation results, shared upstream decisions, anonymous reviews, controlled checker fixtures and exclusions, all 1,605 API-call usage records, development failures, frozen implementation snapshots and 325 verified main/ablation export sets. API credentials and private model reasoning are excluded. Historical local filesystem paths remain as provenance metadata; they may need rebasing to rerun tools on another computer. Public-source snapshots retain their upstream provenance and applicable upstream licenses.

The archive preserves the exact code and hashes used for the measurements. The runnable repository adapter subsequently received credential-loading and explicit-live-mode portability changes; these are not a new benchmark run. See [experiment commands and configuration](../../../scripts/sync/experiment/README.md).

Known API usage estimate: **$0.671396**. Two earlier TypeSafe context-error calls have unknown charges. The main batch took **316.14 seconds**. Neither provider met the semantic release criteria; production defaults remain unchanged.
