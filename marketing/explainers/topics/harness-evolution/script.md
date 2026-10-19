# How an AI agent harness *improves itself*: script and sources

Why now: on 9 October 2026 a Google Cloud AI Research team posted **Harness²** (arXiv 2610.14224) with open-source
code: a method by which an AI agent's harness, the prompts, tools, memory, rules and orchestration around a frozen
model, improves itself, task after task, with no answer key [H1]. The code repository (created 6 October) appeared on
GitHub Trending on 16 October and topped Trendshift's daily star-gain list on 19 October with about 10,000 stars [T1]; the paper reached
Hugging Face Daily Papers on 14 October [T2], DAIR.AI's paper page (14 October), X post (15 October) and newsletter
(18 October), and was written up by i-SCOOP, Startup Fortune, Wavect and others on 16-19 October. **Founder-directed brand topic:** the founder asked for this explainer by name on 19 October 2026. The video
names only the paper, Harness², on screen (a chapter title and three captions); no company, product, model or person
is named or shown. The post carries the not-affiliated disclaimer. The video tells how agent harnesses evolved from
2022 to 2026 and how Harness² works, in the paper's own terms.

One world, two cuts:

- **Long cut** (`long.ts`, 16:9, about 5:13): six chapters with chapter cards, 11 story beats, a recap of three lines
  that reopens each part (the harness, the propose-probe-compose step, the library), the final hold and the end card.
- **Short cut** (`short.ts`, 9:16, about 2:28): nine beats with their `short` captions. It is over X's 2:20, so the X
  trim drops `matters` (`xDrop`) and lands near 2:12.

## The world (the object is the explanation)

A software system drawn as a machine (tagged A SOFTWARE SYSTEM, DRAWN AS A MACHINE on every frame): an AI agent as a
**test stand** on a 19 x 11 m bench slab, 1 unit = 1 m. Nothing on it is a real device; every part stands for one
named thing in the paper or in the 2022-2024 sources, and the parts list below is the drawing's contract (QA `parts`
requires at least 40 solids under every caption; this world shows 69 at its emptiest).

**The engine (the model).** A sealed cylinder with six cooling fins, two end caps, a seal plate (WEIGHTS FROZEN), two
lifting lugs, two saddles, an intake duct and an exhaust duct (words in, words out). It is never opened: Harness² never
changes model weights [H1 §1].

**The loop (2022, ReAct).** A rectangular track around the engine with three stations, THINK (a lamp), ACT (an arm) and
OBSERVE (an eye), and five work pieces riding the track; the dashed current shows the direction while the loop runs
[R1]. A clamp on the track is the **plugin** (the one component that acts in the tool loop [H1 App. D]).

**The frame (the harness).** Four uprights, four side beams, two cross beams, four gussets, eight bolts around the
engine: everything bolted to it is the harness [H1 §1, W1].

**Tools and the socket (2023-2024).** A rack behind the stand: two posts, two rails, four tool cartridges and four
standard sockets (function calling, June 2023 [O1]; the Model Context Protocol, November 2024 [A1]).

**Memory, skills, guardrails, controls, helper.** A memory cabinet with three drawers; a skills tray with five cards; a
guard rail of four posts and three bars (GUARDRAILS); a control panel with a score dial, two lamps and a lever; a
quarter-size helper stand with its own small engine (SUBAGENT). These are the paper's components C1-C8 [H1 App. D.3].

**The workshop (Harness²).** An editor's desk with the current blueprint and two raised candidate blueprints (GENERAL
FIX = the invariant candidate, FOR THIS FIELD = the domain-specific candidate); three probe rigs, each a small stand
with its own engine, track and a gauge post whose bar rises with the run; a composer's desk; a library cabinet with
four drawers, into which a lesson card is filed.

Part count by group: base 7 · engine 16 · loop 19 (track 4, stations 9, pieces 5, plugin 1) · frame 18 · tools 12 ·
memory 4 · skills 6 · guard rail 7 · panel 5 · helper 7 · workshop 44 (desk 4, rigs 30, composer 2, library 6, lesson 1
and candidates 1). Total about 145: a Hero-size figure in the Anatomy skill's terms.

## Long cut, chapter by chapter

| Chapter | Beat | Caption | On screen | Sources |
|---|---|---|---|---|
| 1 · A sealed engine | `site` | An AI model alone is a sealed engine: words in, words out. It cannot open a file or run a tool. | the engine alone, WEIGHTS FROZEN | [A2] (the augmented LLM: a model plus retrieval, tools, memory); [H1 §1] (frozen weights) |
| 2 · The loop | `loop` | In 2022 researchers put the model in a loop: think, act, observe, repeat. Now it could work through a task. | the track reveals; THINK, ACT, OBSERVE; the pieces ride | [R1] (ReAct, 6 Oct 2022: "multiple thought-action-observation steps") |
| | `tools` | By 2023 it called real tools: search, code, files. By late 2024 an open standard let tools plug in. | the rack reveals; TOOLS, STANDARD SOCKET | [O1] (function calling, 13 Jun 2023); [TF] (Toolformer, Feb 2023: search engines, calculator); [AG] (AutoGPT v0.1.0, Apr 2023: google, read_file, write_to_file, execute_python_file commands); [A1] (MCP, 25 Nov 2024: "a universal, open standard for connecting AI systems with data sources") |
| 3 · The harness | `harness` | The frame around the engine is the harness: the loop, the tools, the memory, the rules. The weights never change. | the frame and memory reveal; THE HARNESS, MEMORY | [H1 §1] ("the prompts, memory, skills, tools, and orchestration through which the model performs tasks", "without changing weights"); [W1] |
| | `matters` | The frame matters, not only the engine. In a 2026 test one model scored 64 in its stock frame, 76 in an improved one. | score meter: `64 · STOCK FRAME`, `76 · IMPROVED FRAME` | [H1 abstract] ("depend not only on their underlying models but also on their execution harnesses"); [H1 Table 1] (GLM-5 under the off-the-shelf OpenCode harness, WorkBuddy-Bench average 64.2 base, 75.7 after one Harness² step: "stock" is the paper's base, initial harness); [H1 §3.2] ("a weaker model with an improved harness can thus outperform a stronger one with its original harness") |
| | `parts8` | By 2026 a harness can be eight editable files: system prompt, guardrails, memory, skills, tool guidance, scripts, subagents, plugin. | GUARDRAILS, SKILLS, SUBAGENT, PLUGIN lit in turn | [H1 §2.1, App. D.3] (K = 8 components, each mounted as a file) |
| 4 · Harness² | `propose` | Harness² adds a workshop. For each task an editor model drafts two edited frames: one general fix, one for the task's field. | the editor's desk; the two candidate blueprints rise; EDITOR, GENERAL FIX, FOR THIS FIELD | [H1 §2.2] (Propose: an invariant candidate and a domain-specific candidate; the Harness Editor) |
| | `probe` | Both rerun the task the original ran. With no answer key, it compares how each one behaved: a contrast. | three rigs run, gauges rise; ORIGINAL, BEHAVIOUR, NOT A SCORE | [H1 §2.2] (Propose starts from a reference execution of the current harness; Probe runs each candidate on "the same task under matched model and environment configurations" and compares with the reference: a "behavioral contrast"; contrasts inform composition, they do not verify correctness); [H1 App.] (a guard keeps grader verdicts, rubrics and scores away from every improver session). The three gauges rising together is a drawing simplification: the reference run comes first. |
| | `compose` | A composer keeps what the evidence supports and builds the next frame. One such step gained 11.5 points. | the composed blueprint thickens; COMPOSER, `+11.5 POINTS` | [H1 §2.2] (Compose: merge supported changes, revise, adopt one, or preserve; every decision tied to a concrete observation); [H1 §3.2, Table 1] ("raises GLM-5's average score by 11.5 points under OpenCode, the largest one-step improvement": 64.2 to 75.7) |
| 5 · Lessons | `library` | After each task it files the frame it kept and any lesson behind it. The next task starts from a better workshop. | the lesson card flies into the cabinet; THE LIBRARY, A LESSON | [H1 §2.3] (harnessing-level recursion: the library holds the adopted harness and supported lessons; "when evidence is insufficient, reflection adds no new experience entry", hence "any"; the next task starts from the base harness with the library at hand) |
| | `limits` | It costs extra runs, and with no answer key the evidence can mislead it. But now the harness improves itself. | the whole bench, everything running | [H1 App. F] (Limitation 1: extra executions and editor sessions; Limitation 2: contrasts "do not guarantee correctness or transfer") |
| 6 · Recap | `r-harness` | The model is a sealed engine; the harness is the frame around it, with its loop, tools, memory and rules. | the stand | [H1 §1] |
| | `r-ppc` | Harness² proposes two edited frames, probes them on the same task, and composes the next frame from the contrast. | the rigs | [H1 §2.2] |
| | `r-library` | Tasks leave lessons in the library, so the next harness is improved by a better improver. | the library | [H1 §2.3] ("harnessing-level recursion updates the improvement harness"; lessons only when the contrasts support one) |

## Short cut

`site` | `loop` | `harness` → `matters` | `propose` → `probe` → `compose` | `library` → `limits`, with the `short`
captions (the same claims, in the same or fewer words). X trim: `matters` dropped.

## Timeline the captions rest on

| When | What changed in the harness | Source |
|---|---|---|
| 6 Oct 2022 | ReAct: the model reasons and acts in interleaved thought-action-observation steps (the loop) | [R1] |
| 9 Feb 2023 | Toolformer: a model trained to decide which API to call and how to use the result | [TF] |
| 16 Mar 2023 | AutoGPT's first commit: an early, widely used autonomous loop (search, files and Python commands by its v0.1.0, April 2023) | [AG] |
| 13 Jun 2023 | Function calling in the OpenAI API: the model emits a call, the developer's code runs it | [O1] |
| 6 May 2024 | SWE-agent: the agent-computer interface; interface design moves scores without changing weights | [S1] |
| 25 Nov 2024 | Model Context Protocol: one open standard for connecting models to tools and data | [A1] |
| 19 Dec 2024 | "Building effective agents": the augmented LLM (retrieval, tools, memory), workflows vs agents | [A2] |
| 5-11 Feb 2026 | "Harness engineering" named (Hashimoto, 5 Feb; OpenAI's post, 11 Feb) | [HE1], [HE2] |
| 30 Mar 2026 | Meta-Harness: the harness optimised end to end, offline, against training tasks | [MH] |
| 28 Apr 2026 | Agentic Harness Engineering: the file-level decomposition Harness² extends to eight components | [AHE] |
| 4 Jul 2026 | Weng: the harness is the system around a base model that orchestrates execution; near-term self-improvement runs through the harness, not weight rewrites (Harness² cites this post for its Agent = Model + Harness view) | [W1] |
| 9 Oct 2026 | Harness²: recursive agent harnessing in the open world, no answer key, a library of lessons | [H1] |

## Numbers

- 64 and 76: WorkBuddy-Bench macro-average, GLM-5 under the off-the-shelf OpenCode harness (the "stock frame"), base
  64.2, after one Harness² step 75.7 (+11.5, the paper's largest one-step gain) [H1 Table 1, §3.2]. The `matters`
  caption rounds to whole points; the `compose` caption and the readout say the paper's own `+11.5 POINTS`.
- Eight components: system prompt, guardrails, memory, skills, tool guidance, scripts, subagents, plugin [H1 §2.1].
- 2022, 2023, "late 2024", 2026: the dates in the timeline above.
- Left off screen: +4.5 (JobBench) and +11.8 pp (LAB), the k = 5 recursion gains (up to +3.9 / +4.2 / +6.7), the
  model and harness names (GLM-5, Gemini 3.5 Flash, OpenCode, Codex, Claude Opus 4.8 as editor), the 10k stars.

## Misconceptions it corrects

- A better agent is not only a better model: the same frozen model scored 64 and 76 in two harnesses [H1]. (The
  caption says "not only the engine", the paper's own wording; it does not claim the harness matters as much as the
  model: on JobBench the model swap is worth more than one Harness² step.)
- Harness² does not grade its candidates: with no answer key it compares behaviour (a contrast), and the paper says
  that evidence can mislead [H1 §2.2, App. F].
- The model's weights never change; the next task does not inherit the last task's harness either: it starts from the
  base harness with a better library [H1 §2.3].

## Left out on purpose

- Company, product and model names (a brand topic: only the paper's name appears); the authors' names.
- The second and third benchmarks, the baselines (ReasoningBank, Meta-Harness, Harness Scaling), the agentic selector,
  the sequential form of recursion, the ablations, the cost figures, and the commentary (results are self-reported; the
  editor model is stronger than the executors; one GitHub issue asks for a prior-work citation).
- Harness-Zero, DGM, AlphaEvolve and the rest of the 2025-2026 self-improvement line: the video follows the harness
  thread only.

## Sources

- **[H1]** arXiv, *Harness²: Recursive Agent Harnessing for an Open World* (Xu, Chen, CuiZhu, Dalvi Mishra, Ming, Yu, Han, Lee, Pfister; Google Cloud AI Research; v1 9 Oct 2026): https://arxiv.org/abs/2610.14224
- **[H2]** GitHub, google-research/harness2 (README; Apache 2.0; "not an officially supported Google product"): https://github.com/google-research/harness2
- **[R1]** arXiv, *ReAct: Synergizing Reasoning and Acting in Language Models* (Yao et al., v1 6 Oct 2022): https://arxiv.org/abs/2210.03629
- **[TF]** arXiv, *Toolformer* (Schick et al., v1 9 Feb 2023): https://arxiv.org/abs/2302.04761
- **[AG]** GitHub, Significant-Gravitas/AutoGPT, root commit "Initial prompt." (16 Mar 2023): https://github.com/Significant-Gravitas/AutoGPT/commit/b099adcb0830ab00c003749c2ae2cf0f5ec5524a ; its v0.1.0 command set (google, read_file, write_to_file, execute_python_file): https://github.com/Significant-Gravitas/AutoGPT/blob/v0.1.0/scripts/commands.py
- **[O1]** OpenAI developer docs, deprecations ("On June 13, 2023, we announced ... Function calling"): https://developers.openai.com/api/docs/deprecations
- **[S1]** arXiv, *SWE-agent: Agent-Computer Interfaces Enable Automated Software Engineering* (Yang et al., v1 6 May 2024): https://arxiv.org/abs/2405.15793
- **[A1]** Anthropic, *Introducing the Model Context Protocol* (25 Nov 2024): https://www.anthropic.com/news/model-context-protocol
- **[A2]** Anthropic, *Building effective agents* (19 Dec 2024): https://www.anthropic.com/research/building-effective-agents
- **[HE1]** Mitchell Hashimoto, *My AI Adoption Journey* (5 Feb 2026; "I've grown to calling this harness engineering"): https://mitchellh.com/writing/my-ai-adoption-journey
- **[HE2]** OpenAI, *Harness engineering: leveraging Codex in an agent-first world* (11 Feb 2026): https://openai.com/index/harness-engineering/
- **[MH]** arXiv, *Meta-Harness* (Lee, Nair, Zhang, Lee, Khattab, Finn; v1 30 Mar 2026): https://arxiv.org/abs/2603.28052
- **[AHE]** arXiv, *Agentic Harness Engineering* (Lin et al., v1 28 Apr 2026): https://arxiv.org/abs/2604.25850
- **[W1]** Lilian Weng, *Harness Engineering for Self-Improvement* (4 Jul 2026): https://lilianweng.github.io/posts/2026-07-04-harness/
- **[T1]** Trendshift, google-research/harness2 (daily star gains 14-19 Oct 2026; trend only): https://trendshift.io/repositories/307358
- **[T2]** Hugging Face Papers, Harness² (Daily Papers 14 Oct 2026; trend only): https://huggingface.co/papers/2610.14224
