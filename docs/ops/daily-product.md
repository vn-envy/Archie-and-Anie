# The product test in the daily explainer session (21 Oct 2026, 05:47 IST)

Beside the usual two kit videos (marketing/explainers, DAILY.md), make the same topic with the **product**, end to end,
with no hand edits, so the founder can compare the two. It is one command on branch `wip/p3-daily-test`:
`scripts/daily-product.ts`. It runs the lesson exactly as the site's lesson mode does on the free (Espresso) plan,
using Claude only, with a hard spend cap of $0.05. It then exports what the studio's download menu and video dialog
give a viewer: the editable project, the IR, SVG, PNG and the story as MP4 in 9:16 and 16:9.

The kit delivery comes first. The product test must never delay the 9:00 IST delivery, and it is never posted.

This runbook is committed on the branch as `docs/ops/daily-product.md`. To read it from the daily clone:

```
git fetch origin +refs/heads/wip/p3-daily-test:refs/remotes/origin/wip/p3-daily-test
git show origin/wip/p3-daily-test:docs/ops/daily-product.md
```

## How to run the blocks below

- **Paste each block whole, as one Bash call.** The Bash tool keeps the working directory between calls but not shell
  variables, so every block sets what it needs again. Replace each `'<…>'` with its value, keeping the single quotes.
- **`<scratchpad>`** is the scratchpad directory named in the session's system prompt (outside the clone), written
  as an absolute path.
- **The work runs in a subshell `( … )`**, so a failed step stops only that block. Each block ends with `cd` back to
  the kit folder (`<clone>/marketing/explainers`), where DAILY.md's relative commands expect to be.
- **Run sections 1 and 3 with the Bash tool's `run_in_background: true`.** A foreground call is stopped after 2 minutes
  by default, and these take longer. Wait for the notification that the command finished, then read its output.

## When

1. **Section 1 (setup):** any time after DAILY.md step 0.
2. **Section 3 (the run):** start it as soon as today's topic is picked (after DAILY.md step 1), in the background,
   and carry on with step 2 (fact-finding) while it runs.
3. **Wait for it to finish before the kit's make (step 5).** Both use the CPU, so never run them at the same time.
4. **If you missed that window,** run it after the QA gates (step 6), but only if there is time before 9:00 IST.

## 1 · Check out the product branch beside the clone (about 3 to 6 minutes, once)

Run this from inside the clone (after DAILY.md step 0 you are in its `marketing/explainers`):

```
SCRATCH='<scratchpad>'
(
  [ -d "$SCRATCH" ] || { echo "STOP: SCRATCH must be the scratchpad's absolute path"; exit 1; }
  CLONE=$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)") && [ -f "$CLONE/marketing/explainers/DAILY.md" ] || { echo "STOP: run this from inside the clone"; exit 1; }
  git -C "$CLONE" fetch origin +refs/heads/wip/p3-daily-test:refs/remotes/origin/wip/p3-daily-test || exit 1
  [ -d "$SCRATCH/aa-product" ] || git -C "$CLONE" worktree add --detach "$SCRATCH/aa-product" origin/wip/p3-daily-test || exit 1
  echo "$CLONE" > "$SCRATCH/aa-product.clone"
  cd "$SCRATCH/aa-product" || exit 1
  git log --oneline -1
  npm ci --no-audit --no-fund > "$SCRATCH/aa-product-npm.log" 2>&1; echo "npm ci exit $?"
)
C=$(cat "$SCRATCH/aa-product.clone" 2>/dev/null) && cd "$C/marketing/explainers" && pwd
```

- **What it does:**
  - fetches the branch and puts it in a detached git worktree at `<scratchpad>/aa-product`;
  - writes the clone's path to `<scratchpad>/aa-product.clone`, where section 3 reads it;
  - runs the app's own `npm ci` (about 1 GB, 2 to 5 minutes).
- **What to check:** the `git log` line is the tip of `wip/p3-daily-test`, and the block prints `npm ci exit 0`.
- **The worktree is detached.** Never commit, push or deploy from it. The kit's branch, the topic and the ledger stay
  in the clone, as DAILY.md says.

## 2 · Environment

- **Key:** `STAGING_ANTHROPIC_API_KEY` is already in the session's environment. The script reads `ANTHROPIC_API_KEY`
  first, then `STAGING_ANTHROPIC_API_KEY`, and removes both from its own environment before it starts the browser.
  Never print, echo, export or write the key. If you need to check it is there, use only:
  `[ -n "$STAGING_ANTHROPIC_API_KEY" ] && echo key present`.
- **`NODE_USE_ENV_PROXY=1`** (set by the block): Node's fetch then goes through the session's HTTPS proxy. Without it,
  Claude cannot be reached behind the proxy, and the README says so.
- **`PW_ROOT`** (set by the block): the kit folder, whose `npm ci` (DAILY.md step 0) installed playwright-core.
  Chromium is playwright's own under `PLAYWRIGHT_BROWSERS_PATH` (`/opt/pw-browsers/chromium-1194`). Never run
  `playwright install`.
- **Nothing else.** The script removes `OPENAI_API_KEY` itself and refuses every request except Claude's Messages API,
  so the Luna fallback is never called. Do not set `ANTHROPIC_BASE_URL`; the script pins `https://api.anthropic.com`.

## 3 · Run it (about 4 to 9 minutes; it stops itself at 14)

Fill in the three values, then run the whole block with `run_in_background: true`:

```
SCRATCH='<scratchpad>'
DAY='<date>-<slug>'
TOPIC='<today topic, one plain line>'
(
  CLONE=$(cat "$SCRATCH/aa-product.clone" 2>/dev/null) || { echo "STOP: run section 1 first"; exit 1; }
  cd "$SCRATCH/aa-product" || exit 1
  [ -d node_modules/tsx ] || { echo "STOP: section 1's npm ci did not finish"; exit 1; }
  [ -d "$CLONE/marketing/explainers/node_modules/playwright-core" ] || { echo "STOP: run the kit's npm ci first (DAILY.md step 0)"; exit 1; }
  case "$DAY" in 20[0-9][0-9]-[01][0-9]-[0-3][0-9]-?*) ;; *) echo "STOP: DAY must look like 2026-10-21-northern-lights"; exit 1;; esac
  mkdir -p "$SCRATCH/$DAY"
  NODE_USE_ENV_PROXY=1 PW_ROOT="$CLONE/marketing/explainers" timeout 15m \
    node --import tsx scripts/daily-product.ts --live --topic "$TOPIC" --out "$SCRATCH/$DAY/product" > "$SCRATCH/$DAY-product.log" 2>&1
  echo "exit $?"; tail -n 3 "$SCRATCH/$DAY-product.log"
)
C=$(cat "$SCRATCH/aa-product.clone" 2>/dev/null) && cd "$C/marketing/explainers" && pwd
```

- **The three values:**
  - `DAY` is the folder name `deliver.mjs` uses (DAILY.md step 7), for example `2026-10-21-northern-lights`. The product's
    files then go to `<scratchpad>/<date>-<slug>/product`, inside the kit's deliverables folder, and the log goes
    to `<scratchpad>/<date>-<slug>-product.log`.
  - `TOPIC` is today's topic, written as one plain line that a viewer would type into lesson mode, for example
    `How the northern lights form`. The product needs at least 3 words and at most 300 characters. If the topic has an
    apostrophe, write it as `'\''` inside the quotes.
- **Do not add facts to the topic, paste the kit's script, or reword it after seeing the result:** any of those would
  be a hand edit. Write it into the delivery message exactly as you passed it.
- **What the block checks before it runs:**
  - section 1 and DAILY.md step 0 were done;
  - `DAY` looks like a date and a slug.
- **What the script checks before it calls Claude:**
  - the topic;
  - playwright-core, Chromium and ffmpeg;
  - the studio's exporters, bundled and loaded in Chromium.

  Any miss stops the run with a README that says no Claude call was made and nothing was spent.
- **Time:**
  - Measured here with `--mock` on a 9-component, 7-step story (a 48.5 s video): about 3.5 to 4 minutes, almost all
    of it the two MP4 exports.
  - Live, Claude adds about 10 to 60 s (the draft is cut off at 30 s and the extraction at 150 s), and a diagram of
    up to 15 components makes a longer story, so allow 6 to 9 minutes.
  - Each export may take 10 minutes and the whole run 14; past that, the script stops and writes its README.
    `timeout 15m` is only the backstop (exit 124).
- **Exit codes:**
  - 0: drawn, and every file was written.
  - 1: not drawn, or drawn but not finished. The README's "Not drawn" or "Not finished" section names the stage and
    the reason.
  - 2: the arguments were wrong.
  - 124: the backstop stopped it.

### Spend: one run, $0.05 at most for the day

- **The cap:** the product's own budget stops every Claude call that could take the lesson past $0.05. A lesson is
  two calls (the draft and the extraction, plus a repair if the product asks for one), usually under $0.01.
- **Run it once.** Run it a second time only when the first run drew nothing and its README's Spend line reads
  `$0.000000`, meaning no call was billed. Examples: a preflight stop, a topic too short, or Claude overloaded on its
  first call. Section 6 lists the cases.
- **Never a second paid run.** After a run that billed anything, report and do not run again, so the day never spends
  more than $0.05.
- **Never a third run.**

## 4 · What it writes to `<scratchpad>/<date>-<slug>/product`

| File | What |
|---|---|
| `README.md` | the record: input, model and provider, each Claude call's tokens and cost, the budget, time per stage, each component's icon, status (exact, needs-review, generic) and evidence line, the subject (honest rendering), the files' sha256, each MP4's resolution, duration, size, codec and frame digest, and an empty "Compared with the kit version" section |
| `run.json` | the same record as JSON |
| `project.archie.json` | the editable project, as the studio saves it (it opens in the studio) |
| `lesson.ir` | the IR Claude wrote, as drawn |
| `script.txt` | the lines the components cite (Claude's draft of the topic) |
| `diagram.svg`, `diagram.png` | the still diagram, from the Download menu's own exporters |
| `story-9x16.mp4`, `story-16x9.mp4` | the story, from the studio's video export (1080×1920 and 1920×1080, 30 fps, badge and sound on) |

- **Codec:** the MP4s are **VP9 in MP4**, because this headless Chromium has no H.264 encoder. They play in Chrome,
  Edge and Firefox, but not on iPhone, in QuickTime or Keynote, and X refuses them.
- **For comparison only:** never post them, and never put them through the kit's `deliver.mjs`.
- **What the lesson is:** the Claude-led setup staging runs (MODEL_PROVIDER=claude, EXPLAIN=staff). Production today
  leads with Luna and has lesson mode off, and the README says so.

## 5 · Compare, fill in, send

1. **Look before you write.** Open `diagram.png`, and pull three or four frames from each MP4, for example
   `ffmpeg -ss 10 -i '<scratchpad>/<date>-<slug>/product/story-9x16.mp4' -frames:v 1 '<scratchpad>/<date>-<slug>-p916-10.png'`.
   Do not change any output file.
2. **Fill in only the "## Compared with the kit version" section** of the product's `README.md`. Everything above it
   is the machine record. Keep it to 5 to 10 honest lines:
   - length and pacing (the product's story in seconds, against the kit's cuts);
   - what each one explains, and what the product left out;
   - accuracy (check the product's evidence lines against your step 2 fact-finding);
   - icons (count the generic stand-ins);
   - readability of the 9:16 version on a phone;
   - sound;
   - the one change that would most close the gap.
3. **Send** after the kit deliverables, with SendUserFile and `status: "proactive"`: the product's `README.md`,
   `story-9x16.mp4`, `story-16x9.mp4` and `diagram.png`. In the delivery message, add a short
   "Product test (wip/p3-daily-test)" section covering:
   - whether it was drawn, with the cost and the total time;
   - the topic exactly as passed;
   - the comparison in three lines;
   - "for comparison only, not for posting".
   If a file is refused for its size, send the README and the PNG and say where the MP4s are.

## 6 · If it fails

Report a failure honestly, as you would a kit failure (DAILY.md step 10). A product that cannot draw today's topic is
a real result. Put the README in the delivery message. "Run once more" is allowed only when the README's Spend line
reads `$0.000000`.

| What the block, the README or the log says | What to do |
|---|---|
| a `STOP:` line from the block | Do the step it names, then run the block again. Nothing was run, so nothing was spent. |
| stage **input**, the lesson copy (a topic too short or too long) | Fix the wording to 3 or more words and at most 300 characters, without adding facts, and run once more. |
| stage **preflight**: playwright-core not found | Run the kit's `npm ci` (DAILY.md step 0), then run once more. |
| stage **preflight**: Chromium not found | If `/opt/pw-browsers/chromium-1194/chrome-linux/chrome` exists, put `CHROME=/opt/pw-browsers/chromium-1194/chrome-linux/chrome` before `node` and run once more. Otherwise report it. Never run `playwright install`. |
| stage **preflight**: ffmpeg not found | If `/usr/local/bin/ffmpeg` or `$(command -v ffmpeg)` exists, put `FFMPEG=<that path>` before `node` and run once more. Otherwise report it. |
| stage **preflight**: a bundle error or page error | This is a product or harness bug. Report it with the README. Do not retry. |
| **NoKey**: neither key is set | Do not look for a key elsewhere. Report: "STAGING_ANTHROPIC_API_KEY missing; product test not run". |
| **Claude failed (auth / permission / billing, HTTP 401, 403 or 400)** | This is a key or account problem. Report it and do not retry. |
| **Claude failed (overloaded / rate_limit / a 5xx / timeout)** | If Spend is `$0.000000`, wait 2 minutes and run once more, then report whatever happens. If anything was billed, report it and do not retry. |
| **Claude failed (invalid)**: Claude answered, but the product could not validate the diagram, even after its repair | This is a product result. Report it with the README's Claude calls table. Do not retry. |
| a draft error with **no HTTP status** (fetch failed, ENOTFOUND, a timeout) | This is the network. Run `curl -sS "$HTTPS_PROXY/__agentproxy/status"`. If the proxy answers 403 for api.anthropic.com, the session may not reach it: report that and do not retry. Otherwise, if Spend is `$0.000000`, run once more. |
| stage **project** (for example "Two components overlap") | This is a product bug. Report it with the README. Do not retry. |
| **Not finished**, stage **browser**: a page error, or an export that took over 10 minutes | The lesson was drawn and paid for. `project.archie.json`, `lesson.ir` and `diagram.svg` are already written. Report it with the README. Do not retry, because a second run would pay again. |
| `exit 124` | The backstop stopped it at 15 minutes. Report the log's last lines. |
| `npm ci exit` not 0 (section 1) | Report it and carry on with the kit. |

**Never** do any of the following:
- deploy, run `scripts/deploy.mjs` or wrangler, or publish a share;
- commit, push or open a pull request from the product worktree;
- set `OPENAI_API_KEY` or `ANTHROPIC_BASE_URL`;
- edit an output, other than the comparison section;
- run it a second time after a run that billed anything, or ever a third time;
- let it delay the kit's 9:00 IST delivery.

## 7 · Redraw a stored lesson with no model call (`--ir`, not part of the daily run)

For redraws such as the owner's three videos of 22 Oct: a lesson answer already paid for, drawn and exported again at
$0. No key is read, and every request is refused.

```
node --import tsx scripts/daily-product.ts --ir '<answer.ir>' --script '<script.txt>' [--topic '<topic as typed>'] \
  --from 'the 20 Oct live run' --out '<dir>'
```

- **`--ir`** is the Archie IR Claude wrote: a run's `lesson.ir`, or an eval row's `irText`. **`--script`** is the lines it
  cites: that run's `script.txt`, or the row's `document`. `--topic` is only recorded, and `--from` fills the README's
  line "input: stored IR from <from>, no model call".
- **The path** is the lesson route's own, after the extraction: generateWithFallback with the stored answer as its only
  provider, called as generateLessonWithFallback calls it (compact only, resolver profile 2). So generateCompact reads
  the answer line by line, as it reads Claude's stream: lessonLine, grounding each `ev=L<n>` on the script, the limits,
  lessonSubject, compileIr and validateArchitecture. Then come continuousFlows and completeTours (the tours), then
  finishExplain.
- **What differs from the live lesson:** there is no draft and no call, so nothing can fail over, and an answer this code
  would send back for repair ends the run. The code is the checkout's, not the stored run's.
- **Not the Paste tab.** The studio's Paste tab (importSource, resolver 'domain') reads `ev=L3` as the text "L3", not
  the cited line. It refuses a whole answer for one line the lesson would skip, such as the 20 Oct restaurant lesson's
  `concept sauté`. The README records what the Paste tab makes of the same text.
- **Checked (21 Oct).** The volcano, restaurant-order and election-count answers of the 20 Oct live eval
  (`docs/evaluations/lesson-2026-10-20/results.json` on `claude/p3-explain-anything`) drew as they did live. They kept
  the same components (13, 7 and 12) with the same icon, status and domain for every one, and the same subject.
  Two runs of each gave byte-identical still files and the same frame digests. A `--mock` run still matches the proof
  below. An answer with its `ev` removed stopped at stage **replay**, wrote its README and exited 1.

## Proof it works (20 Oct, the build container, `--mock`)

The code at `8fb04e3` was run three times with `--mock` (the vaccine lesson's fixture, no model called):
`node --import tsx scripts/daily-product.ts --mock --topic "How a vaccine trains the immune system" --out <dir>`.
The third run was section 3's block itself, word for word, with `--mock` in place of `--live`. It ran from a fresh
detached worktree of the branch, beside a clone of the kit branch, after section 1's block.

- **Exit and time:** every run exited 0, drew 9 components and made 2 videos, in 231 to 235 s.
- **Still files:** byte-identical across the three runs, and identical to the first build's (`8d57376`):
  `project.archie.json` (`de09b0bc5a96`), `lesson.ir`, `script.txt`, `diagram.svg` and the 2400×1009 `diagram.png`.
- **9:16 MP4:** 1080×1920, 30 fps, 48.5 s, 1455 frames, 20.3 MB, frame digest `bed1cc670876f72a` in every run.
- **16:9 MP4:** 1920×1080, 30 fps, 48.5 s, 1455 frames, 22.5 MB, frame digest `832b770c3dfc290e` in every run.
- **Probe:** ffmpeg read both MP4s as VP9 at the right size, 48.52 s long, with Opus sound. The video streams were
  byte-identical across runs; only the Opus packets and container timestamps differ.
- **Stops before any call:** each of these wrote a README saying no Claude call was made and nothing was spent, and
  exited 1:
  - no playwright-core;
  - ffmpeg missing, under `--live` with a dummy key;
  - a one-word topic.
- **The block's own guards:**
  - section 3 before section 1 printed `STOP: run section 1 first` and changed nothing;
  - section 3 without the kit's `npm ci`, started from inside the product worktree, printed
    `STOP: run the kit's npm ci first (DAILY.md step 0)` and ended back in the kit folder;
  - node never ran in either case.
- **A hung export:** with the export limit shortened to 2 s in a throwaway copy, the run stopped at stage browser as
  "Not finished" after 6 s. It kept the project, IR, SVG and PNG, wrote its README and left no Chromium running.
