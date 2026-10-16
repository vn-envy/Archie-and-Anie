# The daily explainer: runbook

Every day, one explainer concept, made as **two videos of one isometric world**, delivered to the founder with the post
copy for every channel. The founder uploads them to build hype before launch. This file is the whole job; follow it
in order. Everything you need is in this folder (`marketing/explainers/`) on a fresh clone of the branch: nothing
depends on another session's files.

| | Long cut | Short cut |
|---|---|---|
| frame | 16:9, 1920×1080, 30 fps | 9:16, 1080×1920, 30 fps |
| length | about 5 min: target **4:45-5:10** (QA fails outside 4:40-5:20) | **2:00-2:20** if the story allows (one file fits every channel, X included); up to 2:50 (QA fails outside 2:00-3:00) |
| for | YouTube (slower and deeper, with chapters and a recap) | YouTube Shorts, Instagram Reels, TikTok, X, LinkedIn |
| shape | intro hook, 5-8 chapters of several beats each (each a chapter card and a YouTube chapter), a recap, the end card | the hook in the first 2 s, the 4-6 most important ideas (one to three beats each), the end card: a tighter story of the same world, not a sped-up copy |

The founder's rule: **the pace must be understandable.** The kit enforces it (`kit/src/pacing.ts`) and the QA checks it
on every frame: each caption and label stays up for at least 2.5 s + 0.3 s per word and never asks for more than
12 characters a second; never two new texts within 0.6 s; the camera settles before any text appears; motion eases in
and out; a breathing hold follows every reveal. There is no voiceover: the captions carry the explanation, over the
product's synthesized cues and the kit's soft synthesized music bed.

## 0 · Set up (5 min)

```
cd marketing/explainers
npm ci                              # esbuild, playwright-core, typescript (the kit's own lockfile)
node tools/selftest.mjs --quick     # under a minute: the kit, both examples and the picker are healthy
```

Chromium is at `/opt/pw-browsers/chromium-1194/chrome-linux/chrome` (playwright-core drives it; never run
`playwright install`). ffmpeg is `/usr/local/bin/ffmpeg` (there is no ffprobe). If selftest fails, stop and report
(step 9): a broken kit makes broken videos.

Read, in this order: `kit/README.md` (the API by task), `examples/wind-turbine/` (`world.ts`, `long.ts`, `short.ts`,
`script.md`), `examples/satellite-comms/` (two worlds, the globe and the tile, joined by dives). Then the explainer
grammar is in your hands: one world opened in place, one live phenomenon per beat, the fixed drawing vocabulary for
invisible things, live captions with straight leaders, no icons from the archive (licence undocumented, LIC-5).

## 1 · Research: what is trending, and is it explainable (15 min)

1. Search the **last 7 days** with WebSearch, at least one query each: X ("trending on X this week"), TikTok
   (TikTok Creative Center / "trending on TikTok"), YouTube ("YouTube trending this week", popular explainers),
   Reddit ("r/all top this week", r/science, r/space, r/engineering, r/explainlikeimfive), Google Trends ("Google
   Trends daily trending searches" / "Year in search" pages), and the news (science, technology, space, weather,
   infrastructure). Note what is being talked about and where, with dates.
2. Turn a trend into a **how-it-works mechanism** that lives in one isometric world: science, technology,
   infrastructure, everyday systems, space, nature. Good: the thing in the news (a launch, a storm, a heatwave, a new
   bridge, an eclipse, a gadget category) explained as a machine or a process with parts that act on each other: how
   a hurricane spins up, how a reusable booster lands, how an induction hob heats a pan, how a heat pump moves heat,
   how a lock on a canal lifts a ship, how noise-cancelling works. It must open up (cutaway, section, bubble, dive)
   and run.
3. **Reject** (and pick another): tragedies, disasters with victims, crime; politics, elections, policy fights; war,
   weapons, the military; health or medical advice, diets, drugs; finance tips, crypto, stock picks; real people
   (no faces, no names as subjects); brands, logos, products shown or named; anything defamatory; anything where the
   facts are disputed or still unfolding. A trend touching these can still lead to a neutral mechanism (a storm in
   the news -> how hurricanes form, with no damage shown and no place singled out).
4. **The topic never repeats.** Check the ledger: `node tools/ledger.mjs list` and `node tools/ledger.mjs seen
   "<topic words>"`: it lists every published day and example that shares a word with yours (exit 1). If one of them
   explains the same mechanism, pick another topic. The examples (wind turbine, satellite signals) count as done.
5. Write down the trend and why now in `topic.json` (`trend`) and at the top of `script.md`.

## 2 · Fact-finding and the script (30 min)

1. At least **two primary or authoritative sources**, and **three for the long cut's depth**: standards bodies,
   agencies (NASA, ESA, NOAA, USGS, DOE, EIA, NIST), universities' lecture notes, peer-reviewed papers, reference
   designs, manufacturers' technical documentation (cited as a source, never shown as a brand). Wikipedia is a fine
   pointer and a fine secondary source; do not rest a number on it alone. Use WebFetch to read them; keep quotes.
2. Write `script.md` (start from the scaffold, step 3): the long cut **chapter by chapter, beat by beat**: each row a
   caption (what happens and why, at most 22 words; plain words for a curious 14-year-old), what is on screen (the
   lit part, the live phenomenon, labels, the hand-off quantity), and the source of **every claim and number**.
   Round honestly ("about 100 times", "nearly 290 km/h"); a derived number shows its arithmetic in the script. Write
   the misconceptions it corrects and what you left out on purpose.
3. Then the **short cut as a selection** of those beats: the hook (the headline, on screen from 0.25 s) and the 4-6
   most important ideas, each one to three beats, with a tighter `short` caption per beat. No new claims in the short.
4. Words that read well at 12 characters a second are short: a 15-word caption stays up about 7 s. A long cut of
   about 5 minutes is roughly 14-17 story beats of 13-16 s, 6-8 chapter cards of about 4 s, and a recap of 4-6
   lines; a short of 2:00-2:20 is about 8-10 beats.

## 3 · Build the world and both cuts (35 min)

```
node tools/new-topic.mjs <slug> "How a heat pump moves *heat*"   # topics/<slug>/: a skeleton that builds and renders
node tools/timeline.mjs <slug>          # every cut's times from its words: length, chapters, beats (no rendering)
node tools/stills.mjs <slug> --cut long --palette colour-light --beats      # PNG stills of every beat (3 moments each)
node tools/stills.mjs <slug> --cut short --palette mono-dark --beats
node tools/qa.mjs --static <slug>       # pacing + layout QA of both cuts (seconds, no video)
```

- Build the hero from kit primitives (and isogen shapes), at real proportions, in metres. Reuse the examples'
  patterns: the stage tile with section faces, cutaways, the magnifier bubble, dives between levels, the stream
  tube, current, beams, field loops, the true-shape section. New shapes: compose primitives; rotating parts are
  rebuilt from their angle every frame.
- One beat = one idea, one lit subject, one live phenomenon. Key every motion to the beat's Clock (`b.settleEnd`,
  `b.at(id)`, `b.readEnd`): the cause starts after the camera settles, the label appears as the thing happens.
- Frame each beat twice (`K.A(h, v)`): 16:9 with the caption beside the subject; 9:16 with the caption as a band
  above or below the picture, the subject in the middle of the phone, nothing important in the platform UI zones.
- No hex colours in a topic: roles and tokens only, so it renders in all eight palettes.
- Iterate with `stills.mjs` until the static QA is green and the stills read well in both aspects. Look at them.

## 4 · Pick today's palettes (1 min)

```
node tools/pick-palettes.mjs            # prints --palette-16x9 <a> --palette-9x16 <b>
```

The picker reads `ledger.json`: the two cuts differ, no palette appears two days running, and mono (mono-light /
mono-dark) appears on at least two days of every seven. Use what it prints.

## 5 · Make both cuts (about 15 min of machine time)

```
node tools/make.mjs <slug> --palette-16x9 <a> --palette-9x16 <b> --keep
```

One command: build, static QA (stops on failure), frames (four Chromium pages in parallel, piped straight into x264:
no frames on disk), the X trim if the short is over 2:20 and has `xDrop`, the mix (synthesized cues + music bed, -14
LUFS), the platform MP4s (H.264 High, yuv420p, closed GOP, AAC 48 kHz, +faststart), the contact sheets,
`chapters.txt`, `post.md`, and the full QA. Everything lands in `out/<date>-<slug>/` (gitignored). Run it in the
background and use the wait: polish the post copy (`topic.json` `post`) and draft the delivery message. After fixing
only the copy or the sound, `--reuse --keep` skips re-rendering any cut whose page (kit + topic) and timeline did not
change.

## 6 · QA gates (10 min): never deliver a video that fails them

1. **Automated QA green**: `make.mjs` ends with `QA GREEN` and `qa.txt` lists every check: safe areas, overlaps,
   captions off moving parts, contrast (WCAG AA), text size, black or empty frames, dimensions and format, lengths,
   chapters, reading time per text, the 0.6 s gap, the camera at rest at every text, frozen stretches over 6 s,
   loudness -14 LUFS. Fix and re-make until it is green (`node tools/qa.mjs out/<date>-<slug>` re-runs it).
2. **Look** at both contact sheets (`<slug>-youtube-16x9-sheet.jpg`, `<slug>-vertical-9x16-sheet.jpg`) and at least
   **six full-size frames per aspect** (`out/<date>-<slug>/<cut>/stills/`), including mid-chapter frames. Ask: is the
   subject clear, is the caption beside (not on) it, is every label legible on a phone (9:16) and on a TV (16:9), does
   the mono or dark palette keep every distinction?
3. **Watch the pacing** across one chapter of each cut: `node tools/stills.mjs <slug> --cut long --palette <a>
   --every 2 --from <chapter start> --to <chapter end>`: each caption is up for several stills, the camera is still
   whenever words arrive, something always moves.
4. Fix, re-render, re-check. If a problem cannot be fixed in the time budget, drop the beat (both cuts must still land
   in their length windows) rather than ship it.

## 7 · Deliver (5 min)

1. Send the files with **SendUserFile**, `status: "proactive"`: both MP4s (and the X trim if made) and both contact
   sheets, from `out/<date>-<slug>/`.
2. In the message, give the **post copy per channel** from `post.md` (edit it first; `node tools/post.mjs
   out/<date>-<slug>` checks the rules):
   - **YouTube** (the 16:9 long cut): a title under 70 characters; a description with the hook, one to three lines,
     the chapter timestamps from `chapters.txt` (first at 0:00, at least 3, each at least 10 s), the sources line and
     "Archie & Anie. Coming soon."; tags.
   - **YouTube Shorts, Instagram Reels, TikTok, X, LinkedIn** (the 9:16 cut): a hook line, one to three short lines,
     3-5 relevant hashtags, the sources line, and "Archie & Anie. Coming soon."
   - **X**: accounts without Premium can post 2:20 (140 s). If the vertical cut is longer, post the X trim
     (`<slug>-x-9x16.mp4`, made automatically from `xDrop`); with no trim, post a link-free teaser: the first beat
     or two as a short excerpt the founder can clip, and say so.
   - Never claim product features beyond what the video shows. **Never a URL**, a web address or a handle (sources
     are named by publisher and title; `post.mjs` fails on anything that looks like a domain). No brands.

## 8 · Record and commit (5 min)

```
node tools/ledger.mjs add --run out/<date>-<slug>   # date, slug, topic, the palette of each cut, durations, sources
git add marketing/explainers/topics/<slug> marketing/explainers/ledger.json
git commit -m "Daily explainer <date>: <topic>"      # end with the session's attribution lines
git push -u origin <the session's branch>
```

Commit the topic's sources (`world.ts`, `long.ts`, `short.ts`, `topic.json`, `script.md`) and the ledger only.
Never commit frames, sound or video (`out/` is gitignored).

## 9 · When something fails

Still deliver an **honest status**, never a broken video: what was made, what failed and why (the QA lines, the
error), what you would change. If one cut passes and the other does not, deliver the passing one and say why the other
is missing. If no topic passes the rejection list, say so and propose two for tomorrow. If the kit itself is broken
(selftest fails), report the failing check and stop.

## Platform limits (checked October 2026)

| Platform | Length | Notes |
|---|---|---|
| YouTube | long uploads (15 min until the account is verified, then up to 12 h) | 1080p30 SDR: about 8 Mbps recommended; H.264 High, 2 B-frames, closed GOP of half the frame rate, AAC-LC 48 kHz, moov first. Chapters: first at 0:00, at least 3, each at least 10 s. |
| YouTube Shorts | up to **3:00** (vertical or square, since 15 Oct 2024) | a 3-minute horizontal video is a regular video |
| Instagram Reels | up to **3:00** for every account (longer uploads roll out by account; reach favours up to 3 min) | |
| TikTok | 10 min recorded in the app; uploads up to 60 min for some accounts | |
| X | **2:20 (140 s), 512 MB** for accounts without Premium; Premium far longer | the X trim keeps us under 2:20 |
| LinkedIn | 15 min from desktop, 10 min from the app; 5 GB | 9:16 plays well on mobile; 16:9 is fine too |

Sources: YouTube Help "Recommended upload encoding settings" (support.google.com/youtube/answer/1722171), YouTube's
3-minute Shorts announcement (Oct 2024) and 2026 guides, Instagram and TikTok length guides (2026), X video
specifications and length-limit reports (2026), LinkedIn video specs (2025-26). Limits move: if a platform rejects a
file, check its help page and update this table.

## Time budget (about 2 hours)

| Step | Budget |
|---|---|
| 0 set up, selftest | 5 min |
| 1 research | 15 min |
| 2 sources and script | 30 min |
| 3 world and cuts (writing, stills, static QA) | 35 min |
| 4-5 palettes, make (machine; write the post copy meanwhile) | 15 min |
| 6 QA gates, fixes, re-make with `--reuse` | 10 min |
| 7-8 deliver, ledger, commit | 10 min |

Measured on this machine (4 cores, Chromium 1194, ffmpeg) with the two examples, 16 October 2026:

| Step (`run.json` `timings`) | wind-turbine (4:53 + 2:18) | satellite-comms (4:53 + 2:10) |
|---|---|---|
| build + static QA | 5 s | 6 s |
| frames, long cut (8 780 frames, four pages) | 7.2 min (20 fps) | 6.9 min (21 fps) |
| frames, short cut | 3.4 min (4 133 frames) | 3.2 min (3 902 frames) |
| mix (cues + bed, -14 LUFS), long + short | 1.8 + 0.8 min | 1.6 + 0.7 min |
| encode + contact sheets | 20 s | 1.1 min (with the AAC peak trim, measured before the loudness check skipped the picture) |
| full QA (every frame, both files) | 1.6 min | 1.8 min |
| **make, end to end** | **15.2 min** | **15.4 min** |

- A re-make after changing only the copy or the sound (`--reuse --keep`: the picture is kept) takes about 5 min.
- `node tools/selftest.mjs` takes about 45 s (`--quick` less); `node tools/qa.mjs --static <slug>` about 10 s;
  `node tools/stills.mjs ... --beats` about 1 s a still.
- Machine time for a day is therefore about 15 min for one make, plus about 5 min for each re-make: well inside the
  40 min ceiling. If a make is much slower, check for a second Chromium still running (`pgrep -fa chrome`).
