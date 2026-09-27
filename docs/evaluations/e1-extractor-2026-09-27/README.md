# E1: compact IR extractor vs the current path — ready, not yet run

27 September 2026. **No live results yet: this session had no `DEEPSEEK_API_KEY` or `TYPESAFE_API_KEY`.** Everything needed is built and tested with mocked providers; the experiment is one command.

## Run it

```bash
DEEPSEEK_API_KEY=… TYPESAFE_API_KEY=… node --import tsx scripts/benchmark/e1-extractor.ts
```

- 12 documents × 3 repeats × 2 paths = 72 generations: the V3 five (`public/examples/v3-*.md`), the benchmark five (deno, tauri, rust-analyzer, lettuce, prometheus), `docs/evaluations/consistency-article/article.md` and `docs/chatgpt-codex-architecture.md`.
- **Hard cap $2.00.** Every generation runs under its own $0.05 spending guard (`lib/architecture/budget.ts`), and the ledger (`ledger.json`) refuses to start a run that could take the total past the cap. It resumes from the ledger if interrupted. Expected spend from earlier measurements: roughly $0.30.
- Only the primary provider runs (no OpenAI fallback), so each path is measured on its own.
- Writes `runs.jsonl` (one row per generation: tokens, cost, latency, attempts, softened edges, counts, icon statuses, rubric), `summary.json` (per path: mean cost, mean output tokens, p50/p95 latency, mean rubric, prohibited icons) and `svg/<doc>-<hash>.svg` under anonymous labels for the blind review. The hash → path key is recomputable from the script, so reviewers can be kept blind.
- `--mock` runs the whole harness on synthetic answers (checked; those numbers are not results). `--reference` scores recorded outputs with the same rubric.

## What is compared

| | Current path (default) | Compact path (`EXTRACTOR=compact`) |
| --- | --- | --- |
| Prompt | 51,746-character system prompt with the 385 catalogue meanings, plus the 6,240-character schema (57,986 in total) | 3,236 characters, no catalogue or icon IDs |
| Output | JSON diagram, icons, tours; `max_tokens` 16,000, thinking on | IR lines only; `max_tokens` 3,000, `reasoning_effort: low`, streamed |
| Icons | model picks 1 of 385, then `classifyIcon` | deterministic resolver with exact / needs-review / generic |
| Tours | model-authored, then completed by the planner | planner only |
| Verification | TypeSafe repairs + `resolveEvidence` | line-by-line grounding; no TypeSafe call |

## Rubric (fixed before any live run)

Automated proxies, kept deliberately simple; the blind human review of the SVGs remains the real judgement.

- **V3 five:** reference nodes matched (most of the reference label's words appear in a node) and reference edges present and correctly directed, from `docs/v3-validation/benchmarks.json`.
- **Benchmark five:** `requiredConcepts` from `scripts/benchmark/semantic-rubric.json`.
- **Article:** the five practices and the target are present; at least four practices reach the target within two hops (parallel supports, not a serial chain); **prohibited icons** (calm → Cash reserve, act anyway → Stop / cancel, consistency → finish flag, phone-free → Mobile).
- **ChatGPT/Codex:** 15 named components and 4 directed relations from the fixture.
- **Every run:** tour coverage (connections in some tour / all connections).

### Rubric sanity check on recorded outputs of the current path

`reference-scores.jsonl` scores the shipped examples and the article's recorded raw result with the same rubric:

- The article's recorded run scores 6/6 concepts and 5/5 supports but **4 prohibited icons**, exactly the four the independent review found.
- The reviewed V3 outputs match 8–13 of 11–13 reference nodes but only 2–9 of 12–15 reference *edges*. Those references are composed benchmark requirements, and reviewed diagrams that passed often route them through a different intermediate node. **The edge proxy is only meaningful as a comparison between the two paths, not as an absolute score.**
- The benchmark five score 100% on required concepts; tour coverage in the shipped files is 50–82% because they predate the tour planner (both paths now plan tours).

## Kill criteria (from the roadmap)

Rethink if the rubric regresses on any central story, or output savings are under 50%.
