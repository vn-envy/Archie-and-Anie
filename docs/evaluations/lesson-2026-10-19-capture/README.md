# Lesson eval (2026-10-19)

The route's own functions (`draftWithFallback`, then `generateLessonWithFallback` at resolver profile 2, then the explain pass `finishExplain`) over 41 lessons: the vaccine topic of exit criterion 7 and the
40 items in `scripts/fixtures/lesson`. Each lesson ran under the Espresso cap ($0.05); the run's cap was $0.25 and it spent $0.0381.
count_tokens put `LESSON_SYSTEM` at 1238 tokens (at least 512 to cache on Claude Haiku 5.5).

| Arm | Drawn | Grounded | Prohibited | Software icons where none allowed | Vaccine subject | Other non-software items drawn general | Mean cost per lesson | Cache read share | p50 / p95 | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| haiku | 21/41 | 100.0% | 5 | 1 | general | 89% | $0.00093 | 75% | 6953 / 10582 ms | FAIL |

The gate (§5.3, exit 7): every lesson drawn, 100% grounded, 0 prohibited, 0 software-family icons on items that allow
none, the vaccine lesson drawn with subject `general` (honest rendering, D3), and on the haiku arm a mean cost of at most
$0.003. How many of the other items that allow no software are drawn general is reported, not gated. Grounding is by construction here (the model drafts the lines it
cites); it says nothing about scientific accuracy, which is why the script is shown and badged "AI-drafted".

## Failures by reason

The reason is fellBack's when a Claude lesson fell back (`invalid`: generateCompact rejected the answer and its repair;
anything else is a ProviderUnavailable reason from lib/architecture/claude.ts), `claude_paused` when the breaker kept
Claude out and Luna could not draw it, else the error's own. Each row's `failure`, `issues` and `calls` in
`results.json` hold the message, the last stop_reason, the validation issues of every rejected answer, every Claude
call's tokens and cost, the last answer (its first 1,500 characters) and, in `answers`, every compact and repair answer.

| Arm | Stage | Reason | Lessons | Billed Claude calls | Spent | Items | Messages | First line issue, most often |
|---|---|---|---|---|---|---|---|---|
| haiku | extract | invalid | 20 | 54 | $0.02196 | vaccine, photosynthesis, heart, news-story, bank-loan, school-lunch, earthquake, outline-courts, outline-bread, outline-blood-donation, outline-tax, outline-newsroom, outline-seed, outline-ambulance, script-voting, script-moon-phases, script-broadcast, script-river, script-bees, script-library | Could not verify this architecture: too little to diagram (The document does not state how long protection lasts or how well the vaccine wor<br>Could not verify this architecture: too little to diagram (The document does not describe the chemical equation or the role of chlorophyll b<br>Could not verify this architecture: too little to diagram (The document does not give blood pressure or flow rates, so quantities are not sh<br>Could not verify this architecture: too little to diagram (Feedback loop from rewrite back to the editor's review is inferred from the descr | Unknown word (15 of 20) |

Claude's first answer was rejected on 24 of the 41 lessons it answered; 4 of those were drawn after all.

Per-lesson rows are in `results.json`.
