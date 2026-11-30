# 4.5M+ views, 40-something videos, one set of rules. Here's the entire sauce, free.

[VIDEO: the launch video, 77 s. 16:9 cut here; the 9:16 cut for reposting on its own.]

More than 4.5 million views across socials. 40-something videos, long and short form combined.

Today we're giving away exactly how we made them. All of it, free, under MIT.

Not a "5 tips" thread. The actual thing: the rules, the code, the QA, the prompts our reviewer agents use, eight complete example topics. You can clone it tonight.

The videos are simple, clean isometric explainers for people who want the idea in a few minutes. How a falling rocket lands upright. How a warm lid traps smog. How a monarch butterfly finds Mexico.

For every topic, an AI agent did the research, the script, the world, the render and the QA. We decided what went out.

The obvious question is which tool, which template, which prompt.

The real answer is less exciting and more useful. **There is no magic tool. There's a set of rules.** A strict set.

And the moment we knew those rules would work for someone else wasn't a view count. It was a fresh agent that had never seen our kit, one request ("how a canal lock lifts a boat"), and green static QA in all eight palettes about 16 minutes later.

Here's how we got there.

## The month

From 16 October to 15 November 2026 we ran a daily explainer series. 28 topics.

The topic rule was simple. Find something in the news that week. Then skip the story and explain the **mechanism** behind it. News is stale by tomorrow. A mechanism stays true, and it's visual: parts acting on parts.

A rocket launch becomes how a booster lands upright, with no company named. A storm becomes how hurricanes form. No tragedies, no politics, no medical or financial advice, no real people or brands as the subject.

A few of the 28:

- How lasers chill atoms to near absolute zero
- How an octopus squeezes through a tiny hole
- How a flyby flings a spacecraft
- How El Niño builds in the Pacific
- How your phone knows the time

[IMAGE: docs/media/gallery.jpg (all 28 explainers from the series, tiled)]

Each day an agent took one topic from the news to finished files in about 1.5 to 2.5 hours. Roughly 45 minutes on research and script, 45 on building the world, 10 to 20 on rendering, the rest on fixes.

Then more agents tried to break it. Adversarial reviewers checked every caption against its sources and went over the frames. Only then did one of us say: post it.

Every topic came out as:

- **a long cut**, 16:9, 4:40 to 5:20, with chapters and a recap, for YouTube
- **a short cut**, 9:16, 2:00 to 2:50, for Shorts, Reels, TikTok and LinkedIn, plus an automatic trim when X's 2:20 limit bites
- contact sheets, YouTube chapters and ready-to-paste post copy for each channel
- sound made from oscillators: cues and a soft music bed, no samples, no stock music, mixed to -14 LUFS

## What broke

Plenty. Without rules, it's easy to end up with a video that's almost good. Almost good is the worst kind of explainer, because nobody can say what's wrong. They just scroll.

Rows from our troubleshooting table, most of them from that month:

- A label that popped from one side of its part to the other.
- A flight path drawn straight through a planet.
- Water that looked exactly like air once the palette went grey.
- A hook that said *did* where the sources only supported *tried*.
- A number rounded one way in the caption and another way in the script.

None of these was a missing tool. Every one was a rule we hadn't written down yet.

So we wrote them down. Each one became a QA check or a row in the troubleshooting table, so the next agent wouldn't trip on it again.

**That's the sauce: rules a machine can check.**

"Make it clean" is a vibe. **"No text appears while the camera moves" is a check.** A machine can fail it, say exactly where, and fix it.

So we don't ask the agent to have taste. We wrote the taste down.

## The rules, written down

This is the part we'd have kept if we were keeping secrets. Every rule here is enforced by the kit and checked by QA.

**1. Timing comes from the words.** No timeline editor. Each beat holds as long as its caption takes to read: about 10 characters a second in the long cut, 12 in the short, and the long cut must read at least 1.15x slower. An agent can't drag clips around a timeline, but it's great at writing words. So the words set the clock.

**2. One idea per beat.** At most 22 plain words a caption. Two ideas means two beats.

**3. Read, then watch.** Text only appears when the camera is still. Labels arrive one at a time, at least 1.2 s apart, after the caption has finished typing. The action starts after its label. Your eyes never have to choose between reading and watching.

**4. One world, opened in place.** Each topic is a single isometric world, written in TypeScript with the kit. Both cuts come from it. The video never cuts to another scene. It opens what's already there: a cutaway, a magnifier bubble, time running. You never leave the scene; you watch it open up.

**5. A fixed vocabulary for invisible things.** Streams of dots for flows. Dashed arrows for light. Wavy arrows for heat. Straight arrows for forces. Rings for broadcast. A glow for the lit part. Viewers learn the language once.

**6. Draw honestly.** If the scale is faked, a "SCHEMATIC · NOT TO SCALE" tag goes on screen. Costs nothing, earns trust.

**7. Frame it twice.** The same world, framed once per aspect. In 16:9 the caption sits beside the subject. In 9:16 it's a band above it, and nothing important sits in the platform UI zones: top 12 %, bottom 22 %, right 12 %. That's where the buttons and the username live.

[IMAGE: docs/media/two-cuts.jpg (the same moment in the 16:9 cut and the 9:16 cut)]

**8. Colour is never the only signal.** Topics never contain a hex code. They name colour roles: structure, ground, water, air, power, signal. So any of eight palettes works (colour, mono, blue-led and violet-led, each light and dark), and your feed doesn't look like the same video 28 times. A mono check makes sure no distinction lives only in colour.

**9. Never speed a cut up to fit.** Too long? Drop a beat or tighten the words.

## Nothing ships unless QA is green

On every frame, QA checks for:

- overlaps
- safe areas
- captions sitting on moving parts
- leader lines crossing text
- WCAG contrast: 4.5:1 for text, 3:1 for drawn marks
- minimum text size
- a camera at rest whenever text appears

Then pacing, chapters, loudness, file format, black or frozen frames, and no URLs or handles on screen.

And facts. Every claim and number on screen cites a source, and each topic rests on at least three: agencies, universities, papers.

A full make of one example runs 111 QA checks. If one is red, the tools refuse to deliver the run. "Looks fine to me" doesn't get a vote.

## Why this skill stands out

Making an animation is the easy part. Knowing, frame by frame, whether a viewer can actually read it is the hard part. That's what we built.

**It's a procedure, not a prompt.** SKILL.md walks the agent through every step: pick the mechanism, find sources, write the script, build the world, check stills in both aspects, render, run QA, hand over the files.

**It's deterministic.** Every frame is rendered as SVG in Chromium at a fixed time, and ffmpeg encodes. Same topic, same palette, same Chromium version and OS: same pixels, every time. When something breaks, you can point at the exact frame.

**It's general.** The grammar isn't about rockets or butterflies. It's built for any mechanism with parts acting on each other, as long as it fits in one isometric world: a heat pump, a canal lock, a wind turbine, the way your phone knows the time.

**It gets better from its own failures.** Which deserves its own section.

## The self-learning part (and what we mean by it)

Let's be precise, because "self-learning" gets thrown around a lot. Nothing here trains a model.

It's simpler than that: **a system that gets better from its own failures.** Four pieces.

**Every failure becomes a check or a fix.** Across the 28 topics, each thing that broke became either a new QA check or a row in that troubleshooting table, which maps each QA failure to its usual fix. The next agent that hits it fixes it in one pass.

**QA says exactly what's wrong.** Not "layout error." It says what failed and where: "cap:tower's leader through kv at 3:21.2". An agent can act on that.

**The agent runs the loop.** Stills, QA, fix, again, until it's green, by itself. We still decide what gets published.

**It remembers.** A series ledger keeps every published topic and palette, so topics never repeat and palettes rotate.

Now, back to that canal lock.

When we packaged everything, we gave it to a fresh agent that had never seen it and asked for "how a canal lock lifts a boat." About 16 minutes later it reached green static QA in all eight palettes.

It also reported 14 friction points. They became fixes in the skill the same day, among them an every-frame QA gate that runs before rendering and catches problems lasting a fraction of a second, a pixel-grid view for placing labels, and docs on coordinates and draw order.

Then the twist: that new every-frame gate went back over our own examples and caught real problems the old sampled check had missed. We fixed those too. All of it ships in the repo.

**A failure becomes a rule, and the rule protects every video after it.**

## The whole sauce, open

It's an Agent Skill, MIT licensed:

- **SKILL.md**, the step-by-step procedure an agent follows, and **AGENTS.md**
- **the TypeScript kit** that enforces the grammar
- **the CLI**: explainer doctor, new, timeline, stills, qa, make, deliver
- **the QA**, with the fact-check and frame-review prompts we use
- **the sound synth** and **all eight palettes**
- **the docs**: building a world, research and script, QA, troubleshooting, publishing, series mode
- **eight complete example topics**, each with its world, scripts and sources

It's written as a SKILL.md, the format Claude Code, OpenAI Codex, Cursor and Gemini CLI read. Any other agent can be pointed at AGENTS.md.

You need Node 20+, ffmpeg, and Chromium or Chrome. explainer doctor (step 3 below) checks your machine and prints the fix for anything missing.

## Why give it away

Short answer: why not?

The hard part was never a secret tool. It was the rules. Now they're written down, and keeping them to ourselves wouldn't make a single explainer clearer.

More people making clear, honest explainers is good. And we'd rather see what you build with it.

## Start in 3 commands

The repo: **github.com/vn-envy/isometric-explainers**

1. git clone https://github.com/vn-envy/isometric-explainers ~/.claude/skills/isometric-explainers
2. cd ~/.claude/skills/isometric-explainers && npm install
3. npx explainer doctor

That's for Claude Code. On Codex, Cursor or Gemini CLI, use ~/.agents/skills/isometric-explainers in the first two commands instead.

Then ask your agent:

**"Make an explainer video about how a heat pump moves heat."**

Or ask for the mechanism behind something in this week's news.

The rules are yours now. Go make something clear.

---

## Companion post (share the article with this)

Our isometric explainers did 4.5M+ views across socials, from 40-something videos, long and short form. Today we're spilling the entire sauce, free: the rules, the kit, the QA, our reviewer prompts, eight full examples. MIT licensed. 3 commands to start.
