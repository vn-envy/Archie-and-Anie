# Story scripts and captions

In the studio, open **Source document → Order flow** to try the eight-component launch example. Choose a connected story and open **Download → Script & captions**. Each line follows a step in the selected tour. Edit or clear lines and download TXT, SRT or WebVTT. Match the video to the same tour, speed and dwell times. The subtitle files include the title card offset. Choose **Use captions in video** to create an MP4 with the lines on screen. Editing the captions enables **Show captions in video** by default, and you can turn it off for a clean MP4. Import the SRT or WebVTT file alongside that clean video in a player for switchable subtitles. The writer drafts text. The Sound option adds effects only. Save before leaving the diagram, switching tabs or changing the story. Edits live in the open editor only.

## Turn on the paid writer

The writer stays hidden until configured. The ordinary diagram generator keeps its existing provider. No migration or checkout change is required for the writer.

1. Confirm the exact GPT-6.3 Astra Responses API model ID, structured output support and current prices in the OpenAI account that the Worker uses. Check the model ID and any resolved snapshot against the accepted family in `lib/architecture/narration.ts`. Test fixtures contain mock IDs and prices and must never be used for deployment.
2. On the **staging Worker** first, retain the existing `OPENAI_API_KEY`, origin, D1, rate limiting, sign-in and Turnstile bindings. Set these three **Worker secrets** through Cloudflare so they survive the repository's deploy flow. Use plain decimal rates in USD per million tokens.

   | Setting | Value |
   | --- | --- |
   | `ASTRA_MAX_INPUT_USD_PER_MILLION` | Highest applicable input rate, including cache writes if applicable |
   | `ASTRA_OUTPUT_USD_PER_MILLION` | Highest applicable output rate |
   | `ASTRA_MODEL` | Verified API model ID, set last to enable |

3. Follow [the deployment runbook](environments.md). Use an existing test subscription on staging. A paused checkout preserves subscriber access. Avoid opening sales for this test.
4. Verify `GET /api/me` shows `narration: true`. Signed out, check instant Mermaid import, the caption editor and all three files. A free session must not be able to draft with the model. A held wallet must be refused.
5. Sign in with Latte or Affogato, select an example and choose **Download → Script & captions → Engineering team → Draft script**. Check the returned model in the browser network response, one useful line per timed step, no change in diagram credits, and an `event=narration` completion in Worker logs. Compare the general audience draft on the same story. Verify the exported subtitles against its video and try undo. Keep a recording of the real run with personal information removed.
6. Repeat the configuration and verification on the production Worker after the staging checks pass. Confirm `plans: true` and `checkout: false` if sales are paused. Remove `ASTRA_MODEL` to turn off the writer independently. Check that a fresh session still downloads local captions.

## Limits and data handling

- Five attempts per paid wallet per UTC day across all sessions. A provider failure can consume an attempt. Diagram credits are separate.
- One request per draft, 1–20 steps, a 45-second timeout and a conservative token budget of at most $0.08 per request at the configured rates. A lower valid `GENERATION_BUDGET_USD` further restricts it. Verify rate changes before changing model versions.
- `GENERATIONS_PAUSED=true` stops both AI paths. The value `free` leaves the subscriber writer running.
- The selected audience, labels, descriptions, outgoing connection labels and durations are sent to OpenAI only on request, with `store: false`. Text already in the editor and the full source file are excluded. The app logs status, timing, model and token counts. Review all generated statements before use.

## Verification from the repository root

```sh
node_modules/.bin/tsc --noEmit -p .
node --import tsx scripts/check-story-captions.ts
node --import tsx scripts/check-narration.ts
node --import tsx scripts/check-video.ts
npm run check:web
node scripts/check-security.mjs
node scripts/check-payments.mjs
npm run build
node --import tsx scripts/check-narration-worker.ts
CHROME=/usr/bin/chromium node --import tsx scripts/check-caption-browser.mjs
npm run check:generate-worker
node scripts/deploy.mjs production --dry-run --no-build
```

These checks use local data and mocked providers. Real model availability and output quality require the authenticated staging and production checks above.
