# Article generalisation baseline

Recorded 25 September 2026 against build `73631e1c27cbe762a27b525fc8702f9ca5cdd50a`. This is an intentionally uncorrected product test, not a polished customer example. It motivates the [next-phase build](../../next-phase-meaning-first.md).

## Open the result

From the repository root, run:

```sh
python3 -m http.server 5187 --bind 127.0.0.1 --directory docs/evaluations/consistency-article
```

Open `http://127.0.0.1:5187/` for the light/dark/monochrome comparison, tours and audit. This is a static preview and makes no generation API call. Individual `consistency-*.html` exports are self-contained. GitHub's file viewer displays their source; it does not run the preview.

## What is preserved

- `article.md`: the source pasted by the user for this test. The essay is attributable to Darius Foroux and retains its original links. This archive conveys no ownership or redistribution licence for the source text.
- `raw-result.json`: untouched generation output, usage and verifier report.
- `consistency.archie.json`: editable project for reopening in the studio.
- `consistency-{light,dark,mono}.{svg,png,html}`: rendered outputs plus per-tour HTML files.
- `index.html`: comparison wrapper; its controls and audit are separate from the engine's raw output.
- `checks.json`, `review.md`, `independent-review.md`: structural checks and semantic/visual findings.
- `manifest.json`: byte counts and SHA-256 hashes for all 25 original test files, copied without modifications. Bundled scripts, environment files, credentials and duplicate ZIPs are excluded.

## Method and result

The full article was passed through the current production generation functions using live providers, without workflow hints or manual graph correction. This was not an end-to-end test of the public HTTP wallet, checkout or anti-abuse paths.

| Measure | Observed value |
|---|---:|
| Generation attempts | 1 |
| Provider path | DeepSeek + TypeSafe default |
| OpenAI fallback | No |
| TypeSafe questions / actual review calls | 0 / 0 |
| Generation time | 65.94 seconds |
| Estimated provider cost | $0.00907665 |
| Components / relationships / tours | 12 / 10 / 3 |
| Nodes covered by tours | 8 / 12 |
| Relationships covered by tours | 7 / 10 |

Source-reference validation, project round-trip and known component IDs passed. Orthogonal paths passed, but unrelated routes still formed misleading junctions. Icon choices included calmness represented by cash reserve and deliberate action represented by stop/cancel. All five practices appeared in the graph, but important branches were missing from the tours. Read the reviews for the full evidence.

The cost is a recorded-token estimate, not a billing invoice; it excludes hosting, payments, development and other operating costs. A single test does not establish cross-domain reliability or future phase costs. Medical claims from the source were not independently fact-checked and must not be treated as verified by this archive.

These files live under `docs/`, outside the public asset directory. This commit preserves evidence in the repository; it does not add the failed example to the public website.
