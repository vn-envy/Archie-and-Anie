# Public shares: operations (15 October 2026)

## What is stored where

| Where | What |
|---|---|
| D1 `diagram_shares` | One row per live share: title, publisher's account (when signed in), credit (the plan at publication), bytes, the removal key's hash. Since migration 0009 `project` is empty for new shares. |
| R2 `shares/<id>.png` | The link card (og:image), drawn in the publishing browser. |
| R2 `shares/<id>/source.json` | The public project and the edge routes the publishing browser computed. |
| R2 `shares/<id>/r<RENDER_VERSION>/` | The stored page, embed and README image every view is served from. |
| D1 `share_totals`, `share_reports` | Live shares and bytes; abuse reports (reason, optional words, no reporter identity). |

The Worker never runs the route search; it draws from the stored routes.

## Limits and settings

| Who | Limits |
|---|---|
| Everyone | 8 publications an hour per network (an IPv6 /64 counts once), counted before anything is read. |
| Signed in | 30 a day per account. No Turnstile. |
| Anonymous | A Turnstile check (action `share`), then 20 a day per network and 1,000 a day across all anonymous publishing, counted only for valid, verified shares. |
| Storage | `SHARE_MAX_COUNT` (default 20,000 shares) and `SHARE_MAX_MB` (default 4,096 MB): anonymous publishing pauses at them, signed-in publishing at a quarter more. |
| Reports | 5 an hour per network; at most 10 open reports kept per share (more are accepted and dropped). No ceiling across everyone. |

## After deploying migration 0009

Shares published before 0009 have no stored routes, so they show a still picture with "Play it in the studio"
until their routes are stored. Once, after the deploy:

    node --import tsx scripts/backfill-share-routes.ts production            # report only
    node --import tsx scripts/backfill-share-routes.ts production --apply    # write the routes, clear the stills

It needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, prints only share ids and counts, and is safe to rerun.
Shares over today's caps (30 components, 60 connections) stay still.

`deploy.mjs` applies migrations a few seconds before the new Worker goes live. A share published by the old Worker in
that window has an empty title and 0 bytes and is not in `share_totals`; it works, and shows as Untitled in /admin.

## Taking shares down

/admin › Shares: **Take down** deletes the row first (every route answers the branded 404 at once), then the card,
source and every stored render; its reports close as `removed` and are kept as the record. **All by this account**
and **Take down anonymous** (last hour, 6 hours, 24 hours or 7 days) remove a whole spam wave, 200 at a time until done.
Both see only shares published since 0009: an older share has no account recorded, even when someone signed in made it,
so neither sweep ever takes one; take those down one at a time.

Caches after a takedown: `/s` and `/e` are `public, max-age=60`, so a browser or proxy may show a removed page for up
to a minute. The README image is `s-maxage=3600`: GitHub's image proxy may keep showing it for up to an hour; to clear
it at once, send `curl -X PURGE <the camo.githubusercontent.com URL>` from the README's page.

## Rolling back

Do not roll the Worker back to a version from before 0009: every share published since keeps its project in R2 only,
and the old code answers 503 for its page, embed and README image (and its owner removal deletes only the card).
Roll forward with a fix instead.

## Renders and credit

- Stored renders are kept until `RENDER_VERSION` (lib/studio/shares.ts) changes. `scripts/check-share-render.ts`
  fails when what a stored render contains changes without a new version; bump it, then run the check with
  `--update`. Shares then redraw from their stored routes on their next view (a few milliseconds each).
- The credit is fixed when a share is published: a Latte or Affogato share stays without it after the plan ends.
- The link card is drawn in the browser, so a modified client could upload a card without the brand; the credit on
  the hosted page, embed and README image is decided on the server.

## Known gaps

- If the Worker stops between storing a share's files and inserting its row, the files stay in R2 unreferenced and
  uncounted. There is no sweep of `shares/` prefixes without a row yet.
- A view of a well-formed id reads R2 in parallel with D1 (latency over cost), so requests for random ids each cost
  one R2 read.
