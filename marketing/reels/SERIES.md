# "We killed …": seven reels for X

Vertical 1080×1920, about 20 s each, monochrome, alternating dark and light. Typography, licensed SFX and real
product footage only (studio screenshots at 2× and the studio's own 9:16 exports). No voiceover.
One episode every 12 hours. Every reel ends on the Archie & Anie card with "Coming soon".

| # | Theme | We killed … | Real footage | Payoff line |
|---|---|---|---|---|
| 01 | dark | the static diagram | 9:16 story export (steps, live captions, payloads, sound), video dialog | Now it tells the story. |
| 02 | light | the blank canvas | source panel: Paste / Repo / Image, examples, "Draw it · instant, free", the drawn diagram | Bring what you have. |
| 03 | dark | screen recording | video dialog: MP4 / GIF, 16:9 · 1:1 · 4:5 · 9:16, sound; the four real exports side by side | Export the walkthrough. |
| 04 | light | the screenshot in your docs | Download menu (HTML, PNG, SVG, embed), share dialog, the HTML presentation playing | Paste a living diagram. |
| 05 | dark | waiting | studio tabs: five diagrams drawing at once, status dots, rename in tab | Five at once. |
| 06 | light | boxes and arrows | component library, isometric icons, colour / mono / light / dark palettes | Components that look the part. |
| 07 | dark | the architecture deck | presentation mode: the animated HTML tour, one link | One link. The whole tour. |

## Post copy

**01: We killed the static diagram**
> We killed the static architecture diagram.
>
> Yours now walks people through the system, one step at a time: captions that write themselves, data moving
> between services, sound on every beat. Exported in one click, any shape.
>
> Archie & Anie. Coming soon.

**02: We killed the blank canvas**
> We killed the blank canvas.
>
> Paste a design doc, a Mermaid file, a docker-compose, a repo, even a whiteboard photo. Get a real architecture
> diagram back. No dragging boxes.

**03: We killed screen recording**
> We killed screen recording your diagrams.
>
> One click: an MP4 or GIF of the walkthrough, with sound, in 16:9, 1:1, 4:5 or 9:16. Rendered frame by frame in
> your browser.

**04: We killed the screenshot in your docs**
> We killed the architecture screenshot in your docs.
>
> Drop in an embed that plays the story, a link that opens it, or crisp SVG and PNG when you need a still.

**05: We killed waiting**
> We killed waiting for one diagram at a time.
>
> Open tabs and draw up to five architectures side by side. Rename them in the tab, hop between them, keep going.

**06: We killed boxes and arrows**
> We killed boxes and arrows.
>
> Every service gets an isometric component that says what it is: 385 of them, in colour or ink, light or dark.

**07: We killed the architecture deck**
> We killed the 40-slide architecture deck.
>
> Send one link. It plays the tour: each step, each hop, in order.

## How an episode is made

1. `pw/reel-capture.mjs` films the real studio on the local Worker (`npm run cf:local -- --port 8799`):
   screenshots of named states at 2× and the studio's own video export.
2. `reels/epNN/episode.json` lists the shots (text with strike, video, image, end) with camera keyframes.
3. `pw/reel-render.mjs` renders every frame of `reels/reel.html` at 30 fps.
4. `reels/reel-encode.sh reels/epNN` mixes the SFX from the same spec (`reel-mix.py`) and encodes `reel.mp4`.
