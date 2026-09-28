# Launch teaser

A 74-second launch film, cut to a 120 BPM track. It is written in three.js and rendered deterministically: every frame is a pure function of time. Everything on screen comes from the product's own output:

| On screen | Source |
| --- | --- |
| The tangle snapping into routes, and the board with 23 components | `repoBaseline` of this repository at `0a508ea`, compiled by the IR, laid out and routed by `lib/architecture` |
| The seven code cards and the diagrams on their backs | The importer fixtures in `scripts/fixtures/import`, run through `importSource`, with their measured import times |
| The studio, "Press play" and the flow step card | Screenshots of the studio on the local Workers runtime, plus the studio sample (`lib/architecture/sample.ts`) in its four real palettes |
| The share cards and the tunnel | `public/showcase` renders |
| The Pro commit replay, PR comments and new components | `factSync` over commits `504934b`…`dcbf4eb`, the same run as `docs/evaluations/fact-sync-self-2026-09-27` |
| 38/38, 66/69, $0 | `docs/strategy/pro-alignment-2026-09-27.md` |

Features that are not built yet appear as named promises only: "Drift alerts", "Architecture rules", "Time-lapse changelog", "Launching soon".

## Timeline (1 bar = 2 s)

| Time | Beat | Scene |
| --- | --- | --- |
| 0–8 s | intro | Stale diagrams and a tangle. "Your architecture diagram *is already wrong.*" Stale. Static. Tangled. Untrusted. |
| 8–16 s | groove in | The tangle snaps into real orthogonal routes. The 3D brand mark rises. Components pop in. "Same input. Same diagram. *Every time.*" |
| 16–24 s | | Paste anything: seven formats flip into diagrams. 0 AI calls, $0, under 80 ms. |
| 24–32 s | breakdown (track bar 54) | Real studio. Play, Customize, Share. The camera dives into the canvas; the tour plays; palettes swap on the beat. |
| 32–40 s | drop | "Show what *you built.*" Network-shaped cards, then a tunnel of real renders. |
| 40–56 s | | PRO. Six real commits: scan, apply, PR comment. New IR, Import and Facts components appear. |
| 56–64 s | | 38/38, 66/69, $0, and the Pro feature row. |
| 64–74 s | ending | The brand mark and "Show how it *works.*" |

## Rebuild

```sh
cd marketing/teaser
npm install
npm run data                          # data.json from the engine (needs the repo's dev dependencies)
npm run sfx                           # synthesised impacts, risers, whooshes and glitches into sfx/
mkdir -p assets/show && cp ../../public/showcase/*.png assets/show/
# Put the licensed track at music/funky.mp3 and the UI sound pack into sfx/:
#   click.wav sparkle.wav popwin1.wav popwin2.wav success1.wav success2.wav success3.wav swipe.wav
npm run preview                       # then open http://127.0.0.1:8123/?play (click to start)
node grab.mjs grabs 8.6 32 46.9       # stills at chosen times, for review
npm run render                        # frames → out/chunk-*.mp4, mix → out/audio.m4a, mux → out/archie-anie-teaser.mp4
```

The renderer uses the pre-installed Chromium with SwiftShader, so no GPU is needed. It takes about 0.6 s per frame per worker. The mix cuts the track on bar lines (the first downbeat is at 0.115 s): bars 0–11, then bars 54 to the end. It places every cue from `window.CUES` in `main.js`, then limits and normalises to −14 LUFS.

The music track and the UI sound pack are third-party files supplied for this film. They are not committed.
