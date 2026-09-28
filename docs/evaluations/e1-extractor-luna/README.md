# E1 on GPT-6 Luna: full-graph path vs compact IR extractor

28 September 2026. This is the first live run of E1. It compares both extraction paths on `gpt-6-luna` with the same 12 documents, 3 repeats each and no fallback. The harness, documents and rubric are unchanged from [the 27 September set-up](../e1-extractor-2026-09-27/README.md), which fixed the rubric before any live run.

```sh
node --import tsx scripts/benchmark/e1-extractor.ts
```

Files: [`runs.jsonl`](runs.jsonl) has one row per generation, [`summary.json`](summary.json) has the per-path aggregates, and [`ledger.json`](ledger.json) records spend. `svg/<doc>-<hash>.svg` holds every output under an anonymous label for the blind review.

## Result

72 of 72 generations succeeded. The experiment cost **$0.0630** against the $2 hard cap.

| Per path (36 runs each) | Full graph (default: strict schema + TypeSafe) | Compact (`EXTRACTOR=compact`) |
| --- | --- | --- |
| Success rate | **36/36** (no retries) | **36/36** (no retries) |
| Mean cost per generation | $0.001112 | **$0.000639** (−43%) |
| p50 latency | 18.65 s | **9.60 s** |
| p95 latency | 26.32 s | **14.56 s** |
| Mean output tokens | 1,772 | **977** (−45%) |
| Mean input tokens (of which cached) | 14,851 (14,182) | 2,834 (1,692) |
| Mean rubric score | **0.844** | 0.811 |
| Prohibited icons (article) | 2, in 2 of 3 runs | **0** |
| Softened edges | 0 | 3 |

### Per document (mean of 3 repeats)

| Document | Rubric, full | Rubric, compact | Output tokens, full / compact | Mean latency, full / compact |
| --- | --- | --- | --- | --- |
| v3-01 plant AI quality | 0.679 | 0.667 | 2,476 / 1,283 | 24.7 s / 13.5 s |
| v3-02 teacher phenology | 0.520 | 0.507 | 1,884 / 1,091 | 20.4 s / 11.5 s |
| v3-03 researcher water | 0.653 | **0.708** | 1,849 / 1,088 | 18.5 s / 11.6 s |
| v3-04 sustainability inventory | **0.869** | 0.762 | 2,318 / 1,084 | 21.2 s / 10.5 s |
| v3-05 ops food recovery | 0.449 | 0.436 | 2,320 / 1,167 | 23.0 s / 11.6 s |
| deno | 1.000 | 1.000 | 941 / 605 | 10.8 s / 6.7 s |
| tauri | **1.000** | 0.867 | 1,230 / 873 | 14.5 s / 8.7 s |
| rust-analyzer | 1.000 | 1.000 | 1,399 / 767 | 18.4 s / 7.9 s |
| lettuce | 1.000 | 1.000 | 1,327 / 874 | 15.4 s / 9.2 s |
| prometheus | **1.000** | 0.933 | 1,406 / 974 | 14.0 s / 9.5 s |
| consistency article | **0.952** | 0.905 | 1,580 / 743 | 18.4 s / 8.1 s |
| ChatGPT/Codex | **1.000** | 0.947 | 2,539 / 1,181 | 24.5 s / 11.3 s |


The compact path loses concepts in a few places:
- tauri: one of five required concepts, in 2 of 3 runs;
- prometheus: one, in 1 run;
- ChatGPT/Codex: 2 of 15 concepts and one directed relation, in 1 run;
- v3-04: 2–5 fewer directed reference edges per run.

On the article, the full-graph path twice gave a prohibited icon, calm mapped to a reserve/capacity icon. It also missed one concept in one run. The compact path's deterministic icon resolver never produced a prohibited icon. Of its 419 icon decisions, 283 were exact, 60 needs-review and 76 generic.

## Recommendation: do not make `EXTRACTOR=compact` the default yet

The compact path is clearly faster and cheaper, and on this evidence it is just as reliable. But E1 set two kill criteria before the run, and this result meets both:

- **Output savings under 50%.** The saving was 45% (1,772 → 977 mean output tokens). The strict-schema Luna path is already much leaner than the DeepSeek path E1 was designed against, whose output ceiling was 16k.
- **Rubric regression on a central story.** Compact scores lower on the article (0.952 → 0.905), ChatGPT/Codex (1.000 → 0.947), tauri and v3-04. Each gap is small, one concept or a couple of edges at n = 3, but of the nine documents whose scores differ, eight favour the full-graph path (v3-03 is the exception).

Next step: run the blind human review of the SVGs in `svg/`. The hash key can be recomputed from the script. If reviewers rate compact at least equal on the article and the V3 five, a default flip is justified on latency alone: p50 halves (18.7 s → 9.6 s) and p95 drops from 26.3 s to 14.6 s. The cost difference, about $0.0005 per generation, is too small to matter either way. Until then, compact stays opt-in and remains the fallback.

## Luna request-shape fixes

None were needed. The single-document smoke run (`--repeats 1 --only article`) was accepted on both paths as shipped:
- `reasoning`, strict `text.format` JSON Schema and streaming;
- `input_image` on the image test below.

`lib/architecture/luna.ts` and its callers are unchanged.

## Image reading smoke test

This was one live `transcribeImage` call (`lib/architecture/transcribe.ts`). The input was `public/showcase/prometheus-light.png`, downscaled with `sharp` from 2400×1075 to a 1600×717 PNG of 246 KB. It was sent as a base64 data URL and passed `checkImage`.

- **It works.** The call returned 55 observation lines, which begin: "main() bootstrap", "BUILDER", "Scrape discovery manager", "SERVICE DISCOVERY", "Notifier discovery".
- **Usage:** 1,693 input tokens (none cached), 1,250 output tokens and 12.8 s latency, with one attempt.
- **Cost:** $0.00084, which settled under a $0.05 `SpendBudget`.

One clean screenshot does not validate hand-drawn sketches or photographs. Test those before advertising image upload widely.

## Spend

| | USD |
| --- | --- |
| Full E1 run (72 generations) | 0.063016 |
| Smoke run (2 generations, `.wrangler/e1-smoke`, not committed) | 0.003519 |
| Image smoke test | 0.000837 |
| **Total** | **0.067372** |

## Caveats

- **The rubric is an automated proxy.** It matches regexes and label words. The V3 edge references are composed requirements that good diagrams often route through another node, so the V3 scores only mean something as a comparison between the two paths. The blind human review is still the real judgement.
- **n = 3 per document.** Differences of about 0.05 on a single document come from one missed concept, and three repeats cannot separate that from noise.
- **Caching flattered the full-graph path's cost.** The runs were sequential, so 95% of its large prompt was cache-read. Estimated at list price with no cache hits, it costs about $0.0024–0.0027 per generation against about $0.0008 for compact. Production hit rates will be somewhere in between.
- **TypeSafe spend is inside the full-graph cost** through the shared `SpendBudget`, but the harness doesn't record how many verification calls ran or what they repaired.
- **Measured from one container on one day.** Latency includes network and queueing at that time and will vary.
- **Single model.** No fallback ran, by design, so these numbers say nothing about the fallback chain.
