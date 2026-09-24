# V3 release validation — 25 September 2026

385 components, 21 categories, 6 variants per component. Supplied clean geometry and authored animation timing preserved; flattened animated files were recovered from geometry-matched SVG preview mirrors. All 4,620 clean/animated assets were rasterized and checked for blank/clipped output. Monochrome is supported in the studio, project files and SVG/PNG/HTML exports.

Five public-source-informed, composed workflows were run through the production generation functions with live DeepSeek + TypeSafe calls. These are illustrative scenarios, not claims that the cited institutions deploy these exact workflows. All five final runs used the default path without OpenAI fallback. No paid regeneration is required when opening examples in the studio.

| Example | Nodes | Edges | Generation time | Estimated provider cost |
|---|---:|---:|---:|---:|
| 01-plant-ai-quality | 13 | 13 | 23.1s | $0.005323 |
| 02-teacher-phenology | 13 | 14 | 46.2s | $0.006680 |
| 03-researcher-water | 13 | 13 | 30.3s | $0.004204 |
| 04-sustainability-inventory | 13 | 15 | 44.5s | $0.006486 |
| 05-ops-food-recovery | 11 | 15 | 28.4s | $0.004272 |

Accepted batch: $0.026965; 172.5s generation time in total. The first batch plus the refined batch cost $0.056816 across 10 generations. Rendering/validation timings are separately recorded in the JSON reports.

Costs use recorded token usage and published DeepSeek off-peak and TypeSafe rates. They are estimates, not billing invoices. They exclude hosting, payments, storage/traffic, refunds, support, taxes and this development session. Results vary with source length, repair attempts, fallback and peak rates. References: https://api-docs.deepseek.com/quick_start/pricing/ and https://docs.typesafe.ai/models.

Semantic review found problems in the first batch despite structural passes: student/ML confusion, reversed workflow handovers and missing approval sequencing. Extraction instructions and icon classification were corrected and the entire batch rerun. Final central stories passed independent review. Two small source-grounded editorial changes were made to public examples after generation: “trains an advisory defect model” became “feeds an advisory defect model”; “resubmitted” became “revised paper returned.” Raw paid output is preserved separately in the local run archive.

Visual review also caught label clipping on outer return paths. Canvas bounds now include routed paths and actual placed label rectangles on all four sides. Regenerated exports passed 20 SVGs, 244 labels and 280 routes with zero overflow; no extra API calls were made. Dataset captions are neutral outside model training.

Regression checks passed for all 19 example/project round-trips, immutable editing, flow continuity, abort/fallback accounting, invalid project rejection, PNG size limits, every component variant and monochrome output. The homepage lazy-loads the renderer/editor asset bank so its 385 inline components are not part of the initial landing-page download.

The preserved commercial configuration is the existing launch offer: first 2,000 free, one per wallet, checkout closed. This release does not change pack sizes, prices or expiry rules. Existing anti-abuse and provider secrets are retained.
