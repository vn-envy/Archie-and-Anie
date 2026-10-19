# Lesson eval (2026-10-19)

The route's own functions (`draftWithFallback`, then `generateLessonWithFallback` at resolver profile 2, then the explain pass `finishExplain`) over 41 lessons: the vaccine topic of exit criterion 7 and the
40 items in `scripts/fixtures/lesson`. Each lesson ran under the Espresso cap ($0.05); the run's cap was $0.25 and it spent $0.0365.
count_tokens put `LESSON_SYSTEM` at 1238 tokens (at least 512 to cache on Claude Haiku 5.5).

| Arm | Drawn | Grounded | Prohibited | Software icons where none allowed | Vaccine subject | Other non-software items drawn general | Mean cost per lesson | Cache read share | p50 / p95 | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| haiku | 23/41 | 100.0% | 1 | 0 | general | 95% | $0.00089 | 80% | 6735 / 10112 ms | FAIL |

The gate (§5.3, exit 7): every lesson drawn, 100% grounded, 0 prohibited, 0 software-family icons on items that allow
none, the vaccine lesson drawn with subject `general` (honest rendering, D3), and on the haiku arm a mean cost of at most
$0.003. How many of the other items that allow no software are drawn general is reported, not gated. Grounding is by construction here (the model drafts the lines it
cites); it says nothing about scientific accuracy, which is why the script is shown and badged "AI-drafted".
Per-lesson rows are in `results.json`.
