# QA: the gates every video passes

Nothing ships unless `explainer make` ends with `QA GREEN` and `READY`. Then a person or a second agent looks.

## 1 · Automated QA

`explainer qa --static <slug>` (seconds, while you build) checks the timeline and the layout of every sampled frame.
`explainer make` runs the full QA on the rendered run (`out/<date>-<slug>/qa.txt`; rerun with `explainer qa
out/<date>-<slug>`). It checks:

- **Pace:** each cut inside its length window; chapters (YouTube: first at 0:00, at least 3, each at least 10 s); every
  caption held long enough after it has finished typing; each beat's reading load; labels one at a time and at least
  0.6 s apart; the camera at rest whenever text appears; big moves slow; the long cut at least 1.15x slower than the
  short; nothing frozen for more than 6 s.
- **Layout:** safe areas; no overlapping texts; captions off moving parts; no leader through another text; every leader
  reaching its own text and at least 30 px long; no labelled part or caption anchor in the 9:16 platform UI zones; no
  text over a force arrow's head; no label arriving during a beat's action.
- **Legibility:** text contrast (WCAG AA 4.5:1), phenomenon contrast (3:1) for every marked drawing, text size.
- **Files:** dimensions and format (H.264 High, yuv420p, AAC 48 kHz), no black or empty frames, loudness -14 LUFS, a
  music bed with no drone below 120 Hz.
- **Copy:** no URL, web address or handle on screen or in the post copy.

`docs/troubleshooting.md` maps each failure to its usual fix.

## 2 · Look

Open both contact sheets (`<slug>-youtube-16x9-sheet.jpg`, `<slug>-vertical-9x16-sheet.jpg`) and at least six
full-size frames per aspect (`out/<date>-<slug>/<cut>/stills/`). Is the subject clear? Is the caption beside it, not on
it? Is every label legible on a phone (9:16) and a TV (16:9)? Does the mono or dark palette keep every distinction?

Check pacing across one chapter of each cut with close stills:
`explainer stills <slug> --cut long --palette <a> --every 2 --from 1:59 --to 2:52`.

## 3 · Adversarial review (recommended)

Two independent reviewers that did not build the video catch what QA cannot: a caption that overstates its source, a
label on the wrong part, a drawing that shows the wrong thing. With an agent, run them in parallel (subagents) with
prompts like these, then fix every blocking item and re-make.

**Fact-check prompt**

> You are an adversarial fact-checker for an animated explainer. Read `topics/<slug>/world.ts` (every `text:` and
> `short:` is an on-screen caption; item `text:` strings are labels), `script.md` and `topic.json`. Fetch every cited
> source. Check every caption, label, number, rounding, quote and post line against the source text. A claim is
> blocking if it is wrong, overstated, unsupported by the cited sources, or misleading to a lay viewer; a quote that
> loses its meaning when cut is blocking. For each blocking item give an exact replacement of about the same length.
> Also flag anything that names a company, product or person. Finish within 10 minutes.

**Frame-review prompt**

> You are an adversarial frame reviewer for an animated explainer about <mechanism>. Video: `<path>.mp4` (and its
> contact sheet). Beat start/caption/end times: <from `explainer timeline <slug>`>. How it should read: <one line per
> beat: what is drawn and what each label points at>. Extract frames (ffmpeg) every 2 s, and every 0.5 s around the key
> moments, and look at them yourself. Report blocking problems with a timestamp and a concrete fix: anything clipped,
> overlapping, unreadable or misleading; a drawing that shows the wrong thing; a label on the wrong part; low contrast
> that hides the key idea; nothing moving for more than about 6 s. List nits separately. End with READY or NOT READY.

Rerun the frame review on the new render after fixing, and confirm each earlier blocker is gone.
