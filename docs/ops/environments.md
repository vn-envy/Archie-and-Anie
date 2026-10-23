# Environments and deploys (1 October 2026)

| | Staging | Production |
|---|---|---|
| Branch | `develop` | `main` |
| URL | https://archie-anie-staging.vatsaneekhil.workers.dev | https://archieanie.app (www redirects with a 301) |
| Worker | `archie-anie-staging` | `archie-anie` |
| D1 / R2 | `archie-anie-staging` | `archie-anie-production` |
| Payments | off (`PAYMENTS_ENABLED=false`); plans show, nobody can be charged. Dodo `test_mode`, no products until test-mode ones exist | live Dodo products (each setting: the one on sale, then the 30 September one) |
| Config | `config/staging.json` | `config/production.json` |

Nothing is shared between the two: separate Worker, database, bucket, secrets, Turnstile widget and Dodo
webhook. Production started with an empty database on 1 October 2026 (staging had one account, no
subscriptions).

## How changes ship

1. Work on a feature branch or on `develop`. Push `develop` → GitHub Actions deploys staging.
2. Check staging.
3. Fast-forward `main` to `develop` and push → Actions deploys production.

Each run does `npm ci`, the type check and the security suite, then `node scripts/deploy.mjs <env>`: build,
check that every secret the config lists in `required_secrets` is already on the Worker and stop if one is not
(production: `CHECKOUT_ENABLED`, under Sales below; staging lists none), or if a Worker secret has the same name as a
variable in the config (a Worker cannot hold both, and the deploy would fail after migrating; the log says which secret to
delete), apply new `drizzle/` migrations to that environment's D1, deploy, and upload any secrets whose source
environment variables are present (none are in Actions, so Worker secrets stay as they are).

By hand, from this repo: `node scripts/deploy.mjs staging --keep-secrets` (from `develop`) or
`node scripts/deploy.mjs production --keep-secrets` (only from a clean `main` that matches `origin/main`), with
`CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in the shell. `--keep-secrets` does what Actions does: every Worker
secret stays as it is. Without it, a secret the Worker lacks is filled from the shell's variables named in
`config/<env>.json`, and if the shell would replace one the Worker already has (a test-mode Dodo key, another OAuth
app's id), the deploy stops before any migration or deploy and names them; pass `--replace-secrets` only when replacing
them is the point. `npm run deploy:staging` and `npm run deploy:prod` run the same script without the flag.

### The 16 October release, deployed by hand

The Deploy workflow has never deployed (no Cloudflare secrets in Actions yet), so this release goes out from a checkout
with the Cloudflare token in the shell; Actions still runs its checks on each push and then fails at its deploy step
("Set CLOUDFLARE_API_TOKEN") without touching the account. Sales stay paused (`CHECKOUT_ENABLED=false`, Sales below).

1. Owner, first: the steps under "Steps only the owner can do" marked for this release (the `CHECKOUT_ENABLED` secret,
   the read-only production checks, Dodo's "Allow Subscription Updates" off).
2. Fast-forward `develop` to the release, `npm ci`, push `develop`, and wait for the workflow's checks (type check,
   `check:web`, security, payments) to pass. Then `node scripts/deploy.mjs staging --keep-secrets` and check staging.
3. Wait a few minutes (Cloudflare's API rate limit), fast-forward `main` to `develop`, push `main`, wait for the same
   checks, then `node scripts/deploy.mjs production --keep-secrets` from that clean `main`. It stops before any migration
   if `CHECKOUT_ENABLED` is not a Worker secret; set it and run the command again.
4. `curl -s https://archieanie.app/api/me` must show `"plans":true` and `"checkout":false`. Only then archive the four
   30 September Dodo products.
5. Once the new Worker is live, run `npx wrangler d1 execute archie-anie-production --remote --file
   scripts/rerun-0010.sql` once (below): the old Worker served the migrated database until the deploy finished, and the
   file changes nothing unless it signed someone up or issued a month in that window.

Once the owner adds the two Cloudflare secrets to Actions, pushes deploy as described above; the manual runs are then
only for a deploy Actions cannot make.

### Rolling back

Prefer rolling forward with a fix. Migrations only add, and nothing undoes them, so a Worker rollback (Workers & Pages →
archie-anie → Deployments → the previous version → Rollback, or `npx wrangler rollback --name archie-anie`) runs the
older code on the migrated database. Rolled back past the 16 October release, that code (e6c1d68) works on it, with
these gaps: it ignores `CHECKOUT_ENABLED` and sells the 30 September products from `PAYMENTS_ENABLED=true` (once they are
archived, its checkout answers "Nothing was charged"; do not set `PAYMENTS_ENABLED=false` on it instead, since that old
code then also refuses subscribers' renewal webhooks); shares published since answer 503 (docs/ops/shares.md); its owner
removal leaves the R2 files and counts one share too many in `share_totals`; its sign-ups get 2 founding credits that
never lapse, and the plan months it issues end with their own cycle. Balances it reads stay right: the founding credits
and carried-over months migration 0010 gave are still there. After rolling forward again, check that `CHECKOUT_ENABLED`
is still listed (`npx wrangler secret list --name archie-anie`; the deploy stops until it is), then put the old code's
rows on the new rules again (`scripts/rerun-0010.sql` holds 0010's three data statements, each touching only rows still
on the old rules, so it is safe to repeat) and recount the shares:

```
npx wrangler d1 execute archie-anie-production --remote --file scripts/rerun-0010.sql
npx wrangler d1 execute archie-anie-production --remote --command "UPDATE share_totals SET shares=(SELECT COUNT(*) FROM diagram_shares),bytes=(SELECT COALESCE(SUM(bytes),0) FROM diagram_shares) WHERE id=1"
```

The same file is for the minutes between a deploy's migration and its Worker going live (or a deploy that failed after
migrating): the old Worker can sign someone up or issue a month then.

D1 Time Travel (`npx wrangler d1 time-travel restore archie-anie-production --timestamp=…`) takes the migrations back
only by taking back every write since (sign-ups, grants, spending, subscription webhooks), so it is for damaged data,
never for a bad release.

## Secrets

Set once on each Worker; `config/<env>.json` lists which environment variables fill them on a manual deploy.

| Secret | Staging | Production |
|---|---|---|
| OPENAI_API_KEY, TYPESAFE_API_KEY | `OPENAI_API_KEY`, `TYPESAFE_API_KEY` | same |
| ANTHROPIC_API_KEY | `ANTHROPIC_API_KEY` (or `STAGING_ANTHROPIC_API_KEY`) | `ANTHROPIC_API_KEY` (or `PROD_ANTHROPIC_API_KEY`) |
| GITHUB_CLIENT_ID / _SECRET | `STAGING_GITHUB_CLIENT_ID` / `_SECRET` (a second OAuth app) | `GITHUB_CLIENT_ID` / `_SECRET` (the existing app) |
| GOOGLE_CLIENT_ID / _SECRET | `GOOGLE_CLIENT_ID` / `_SECRET` (one Google client, both redirect URIs) | same |
| DODO_PAYMENTS_API_KEY, DODO_BUSINESS_ID | a test-mode key, once the test-mode products exist; never the live key | `DODO_PAYMENTS_API_KEY`, `DODO_BUSINESS_ID` |
| DODO_PAYMENTS_WEBHOOK_KEY | its own endpoint (disabled while payments are off) | production endpoint `https://archieanie.app/api/webhooks/dodo` |
| TURNSTILE_SECRET_KEY | staging widget | "Archie & Anie production" widget (archieanie.app) |
| ADMIN_EMAILS, RATE_LIMIT_SECRET | set once | set once |
| GITHUB_TOKEN (optional) | a fine-grained token, public repositories, read-only | same, its own token |

## Runtime switches: Worker secrets, never plain variables

The switches below are flipped on a live Worker without a release. Set each one as a Worker secret, from this repo:

```
npx wrangler secret put GENERATIONS_PAUSED --name archie-anie
```

(`--name archie-anie-staging` for staging). Wrangler asks for the value and the Worker reads it within seconds, with no
build or deploy. To undo one, put the value it should have the same way (`false` for a kill switch, `true` to reopen
sales, the old number for a cap), or delete the secret (`npx wrangler secret delete GENERATIONS_PAUSED --name
archie-anie`) to give the Worker its default back; for `CHECKOUT_ENABLED` that default is `PAYMENTS_ENABLED`, which
production sets to `true`, so deleting it reopens sales.

Why a secret: `scripts/deploy.mjs` writes the config's `vars` and leaves `keep_vars` unset, so every `wrangler deploy`
(each push to `develop` or `main`, through Actions, and every manual deploy) replaces all of the Worker's plain variables
with the config's. A switch added as a plain variable in the dashboard is deleted by the next deploy without a word: a
kill switch turns itself off, a sales pause reopens checkout, a lowered cap goes back to its default. Secrets are kept
across deploys, and neither `config/<env>.json` nor deploy.mjs ever writes these settings (the switch matrix checks both, and
fails if this runbook tells anyone to set one as a plain variable); production's config only lists the sales switch under
`required_secrets`, a name the deploy checks for and never sets (Sales, below). If the dashboard already holds a plain variable of the
same name, delete it there first: a Worker cannot have a secret and a variable with one name.

| Switch | Set with | Value |
|---|---|---|
| `GENERATIONS_PAUSED` | `npx wrangler secret put GENERATIONS_PAUSED --name <worker>` | `true` (or any value that is on) pauses every AI drawing, `free` only Espresso's |
| `FORCE_LUNA` | `npx wrangler secret put FORCE_LUNA --name <worker>` | any value that is on: no Anthropic call on any route |
| `CHECKOUT_ENABLED` | `npx wrangler secret put CHECKOUT_ENABLED --name <worker>` | `true` opens sales; `false`, or any other value (a blank one included), pauses them |
| `GENERATION_DAILY_CAP_FREE` | `npx wrangler secret put GENERATION_DAILY_CAP_FREE --name <worker>` | the free pool's daily safety limit (default 1000); `0` closes it |
| `GENERATION_DAILY_CAP_PAID` | `npx wrangler secret put GENERATION_DAILY_CAP_PAID --name <worker>` | the paid pool's (default 3000); `0` closes it |
| `HUMAN_CHECK` | `npx wrangler secret put HUMAN_CHECK --name <worker>` | `off` stops asking for Turnstile |

A value that is on is anything but empty, `0`, `false`, `off` or `no`. `<worker>` is `archie-anie` (production) or
`archie-anie-staging`.

## The EXPLAIN switch: a config variable, changed by a config PR

`EXPLAIN` turns on the Phase 2 explain features for the viewers it admits:

- the studio's Lesson tab, and the lesson input on `POST /api/generate` (one credit; a topic or outline is drafted into
  a script first, which the studio shows badged "AI-drafted script");
- the icon status chips in the inspector ("Exact match", "Needs review", "Generic stand-in", "Kit shape"), with a
  shortlist of up to four icons (the current one, when it is among them, is ticked and its button reads "Keep");
- the "Kit shapes" group in the component picker;
- publishing a version-2 project (one that uses a kit shape or a general subject) at `POST /api/shares`.

Unlike the runtime switches above, it is desired state that ships with a release: it lives under `vars` in
`config/<env>.json`, which `scripts/deploy.mjs` writes on every deploy.

| Value | Who gets the features |
|---|---|
| unset, or `off` | nobody: everything behaves and renders exactly as before Phase 2 |
| `staff` | signed-in admins only: the account's email is in `ADMIN_EMAILS`, or its GitHub id is in `ADMIN_GITHUB_IDS` |
| `on` | every signed-in account |

- The value is trimmed and lower-cased first. Anything else, `beta`, `yes` and an empty value included, reads as off,
  and the first unknown value an isolate meets is logged once as `{"event":"explain_unknown_value","value":"…"}`.
- No value admits a visitor who is not signed in. The server decides for each viewer; the browser sees only
  `"explain": true` in `/api/me` for a viewer it admits, and no `explain` key at all otherwise.
- With the switch off (or for a viewer it does not admit), the `lesson` key of a request body is ignored unread, so
  the body is answered exactly as today: one with no document gets the usual 400 ("Add at least 80 characters
  describing your components and how they connect."), however malformed its `lesson`, with no credit reserved and no
  model called, and with the switch off no account is looked up for it. One that also carries a document draws that
  document, as it does today. Publishing a version-2 project gets the same 400 as any invalid project ("This
  diagram is not a valid studio project."), with nothing stored; with the switch off it is refused before the project
  is parsed and without looking up the account.
- Reading never depends on the switch. Anyone can open a version-2 `.archie.json` (the Project menu, or "Open a file"
  in the source panel), see it drawn with its kit shapes and export it (editing follows the plan, as for any
  project), and a version-2 share keeps serving `/s/<id>`, `/e/<id>`, its README image and `project.json` after the
  switch goes back to off. So turning EXPLAIN off hides the features and stops new version-2 shares; it never breaks
  what was already published.
- To see what a viewer gets, sign in as them and open `/api/me`: `"explain": true` is there only for an admitted
  viewer. Document and picture draws are the same for every viewer whatever the value (the switch matrix compares the
  model requests and answers under `on` and `off` byte for byte).
- A studio tab left in Lesson mode keeps its lesson. A viewer the switch does not admit sees its Paste panel instead,
  but a draw resumed after signing in (or after the wallet) sends the lesson it was asked for, never the tab's hidden
  Paste text, so it is drawn for an admitted viewer and refused for free for anyone else.
- Staging sets `staff` (`config/staging.json`). It admits nobody there until `ADMIN_EMAILS` is set on the
  `archie-anie-staging` Worker. Production's config does not set it, so production stays off through Phase 2.
- **Change production through a config PR, never the dashboard or a secret.** Edit `vars.EXPLAIN` in
  `config/production.json` and ship it on the release train. A value added in the Cloudflare dashboard is wiped by
  the next deploy (deploy.mjs writes `vars` with `keep_vars` unset), and a Worker secret named `EXPLAIN` stops every
  deploy (deploy-guard.mjs `secretGuard`: a Worker secret has the name of a plain variable). The icon licence
  (LIC-5) no longer holds it back: it is written down in `THIRD_PARTY_NOTICES.md` ("Isometric icon library and kit
  shapes (LIC-5)", 19 Oct 2026). A production value other than `off` still waits for the P2 exit.

## Generation safety settings and alerts

- **Kill switches** (Worker secrets, above): `GENERATIONS_PAUSED=true` (or any value that is on, as for
  `FORCE_LUNA`) answers every AI drawing with 503 `paused`, and `GENERATIONS_PAUSED=free` only Espresso's;
  nothing is reserved, no credit is touched, and instant sources (drawn in the browser) keep drawing.
  `FORCE_LUNA` (any value but empty, `0`, `false`, `off` or `no`) makes no Anthropic call on any route, text
  or picture, whatever `MODEL_PROVIDER` says.
- **Daily safety limit**, per rolling day, in two pools: `GENERATION_DAILY_CAP_FREE` (founding and free monthly
  credit, default 1000) and `GENERATION_DAILY_CAP_PAID` (plans and packs, default 3000). Work that may have cost
  something counts: drawings in flight or finished, failures the providers charged for, and draws cut short
  (the visitor left, the four-minute deadline, a run that died), since the provider can still bill a call we
  stopped waiting for. Only an attempt that billed nothing, such as an outage or a provider account refusal,
  gives its place back. Both caps are Worker secrets (above), so they change without a deploy and survive one; `0`
  closes a pool ("AI drawing is paused for now"), and a value that is not a number is ignored. The load is kept as
  hourly counters in the `limits` table, so a reservation reads about 50 rows whatever the day's volume.
- **Per-wallet failures**: a wallet whose drawings did not finish (billed failures and draws cut short, as
  above) 10 times in a day on free credit, or 40 on paid, waits until the next. Its credits are untouched.
- **Free credit** is a grant whose `source` is listed in `FREE_SOURCES` (`lib/commerce/ledger.ts`): `bonus`
  (founding) and `free` (Espresso's monthly credits). A new free allowance must be added there, or it draws
  from the paid pool.
- **Credits** (`lib/commerce/ledger.ts`, all lazy, issued where the balance is read):
  - Espresso: 3 a UTC calendar month per account (`free:<account>:<YYYYMM>`), only while it has no live
    paid plan, ending with the month. Linked GitHub, Google and email identities share one account.
  - Plans: each month's grant lasts one cycle past its own end, so unused credits carry over once; a new
    month trims what carried over so plan credits stay within `creditCap` (80 Latte, 300 Affogato). A paid
    month nobody opened the site in is issued with the next one, so it still carries over. A second live
    subscription's own month is never trimmed. A full refund or lost dispute takes back only the refunded
    period's unspent credits.
  - Founding: 10, lapsing 90 days after the grant, on top of the cap. Migration 0010 gave the grants made before it
    (2 credits, never lapsing) the same: 10 in all, less what had been drawn from them, 90 days from their own grant
    date. An account that had no founding grant got none.
  - Plan months issued before 0010 ended with their own cycle; 0010 gave each live one the same one-month carry-over.
  - Spend order: the grant that lapses soonest first.
- **Fair use**: AI diagrams started per account per UTC day, drawing or drawn (failures give their place
  back), across every tab and device: 10 Espresso, 100 Latte, 300 Affogato (`offer.ai.fairUseDay`); then
  429 `fair_use` until midnight UTC.
- **Monthly free budgets**: free monthly credits stop at $60 of model spend in a UTC month and founding
  credits on accounts with no paid plan at $100 (`offer.ai`); then 503 `free_paused` until the month
  ends, while paid credits draw as usual and founding credits on a paid plan never pause. Spend is kept
  per pool and month in `limits` (`spend:free:<YYYYMM>`, `spend:founding:<YYYYMM>`, in micros) and shows
  on /admin under Model spend by provider.
- **Cap per credit**: every attempt of one credit (image reading, extraction, its repair or rescue,
  verification, the fallback) shares one budget, $0.05 on Espresso and $0.08 on a paid plan
  (`offer.ai.perCreditUsd`), each call priced at its own model's rate. `GENERATION_BUDGET_USD` can
  only lower it.
- **GITHUB_TOKEN** lifts repository import from the 60 calls an hour Cloudflare's shared addresses get to
  5,000 for the token. It is sent to api.github.com only; a token GitHub rejects is logged and skipped.
  Put it on the Worker directly (`wrangler secret put GITHUB_TOKEN`); do not map it from the CI variable of
  the same name, which is the Actions token.
- **Turnstile** guards AI drawing on the free plan and repository-root import (once per wallet or address
  every 12 hours, through `lib/security/human-fetch.ts`). It is on wherever `TURNSTILE_SECRET_KEY` is set;
  `HUMAN_CHECK=off`, a Worker secret (above), stops asking without touching the key, which generation still needs. Use it if
  the studio cannot show the widget (free drawing then answers "Complete the quick security check").
  Tabs opened before the deploy that turned it on show that message until they are reloaded. Every failed
  check is a 403 before anything is reserved, siteverify not answering (10 s) included, which also logs
  `turnstile_unavailable`.
- **Sales** (`CHECKOUT_ENABLED`; `PAYMENTS_ENABLED` is the older name): `false` answers checkout and upgrades with
  503 and hides the menu, while every plan's credits, tabs, editing and Turnstile stay as they are, and webhooks,
  renewals and the billing portal keep working. Set it as a Worker secret
  (`npx wrangler secret put CHECKOUT_ENABLED --name archie-anie`, above): deploy.mjs never writes it, and a plain
  variable added in the dashboard is replaced by the next deploy, which would reopen sales. `CHECKOUT_ENABLED` is the
  only name the Worker reads for this switch. `PAYMENTS_ENABLED=false` with no `CHECKOUT_ENABLED=true` opens the whole studio to everyone, as before launch.
  **The production deploy stops until this secret exists.** `config/production.json` lists `CHECKOUT_ENABLED` in
  `required_secrets`: after the build, deploy.mjs reads the Worker's secret names (`wrangler secret list`) and stops
  before any migration or deploy if it is missing, or if that call fails or answers something it cannot read, because
  without it this build falls back to `PAYMENTS_ENABLED=true` and opens sales of the new menu. The log names the secret
  and both ways to set it (the owner's steps, below); set it, then re-run the Deploy workflow for `main` (or the same
  deploy.mjs command, deploying by hand). The check sees
  names only, never values: it cannot tell `false` from `true`, so the value is the owner's to get right. Once the Worker
  has the secret it decides alone: only `true` opens sales, and a blank value pauses them like `false`.
- **Workers Logs alerts**: each is one structured line with an `event` field. `provider_account` (OpenAI,
  Anthropic or TypeSafe credit or key; act at once), `generation_cap_reached` and `generation_cap_near`
  (80% of a pool, once a day), `generation_failed` (with `reason`), `github_rate_limited` (add or check GITHUB_TOKEN),
  `github_token_rejected`, `verification_skipped` and `turnstile_unavailable`.

## Model provider: Claude first, GPT-6 Luna as the fallback

Generation runs on GPT-6 Luna until Claude is switched on. Staging ships with Claude on
(`MODEL_PROVIDER=claude`, `CLAUDE_MODEL=claude-haiku-5-5`); production stays on Luna until the live eval
passes, with `CLAUDE_MODEL` already set. Both cache for an hour and have no rescue.

| Setting | Where | Value |
|---|---|---|
| `MODEL_PROVIDER` | `vars` in `config/<env>.json` | `luna` (default) or `claude` |
| `CLAUDE_MODEL` | `vars` | `claude-haiku-5-5` or `claude-sonnet-5-5`. There is no default: with `MODEL_PROVIDER=claude` and no model, an unpriced model, `claude-opus-5-5` (offline work only, never a credited generation) or no key, the Worker logs `MODEL_PROVIDER=claude ignored: …` and stays on Luna. |
| `CLAUDE_CACHE_TTL` | `vars` | `1h` (unset), `5m` or `off`: the breakpoint on the static system prompt. The guard reserves its write at 2x input for an hour and 1.25x for five minutes; a value that is not one of these is logged and read as `1h`. |
| `CLAUDE_VISION` | `vars` | on (unset) or `off`: pictures are read by Claude, or by Luna. Either way a read that fails falls back once. |
| `CLAUDE_ESCALATION_MODEL` | `vars` | unset (default: no rescue) or `claude-sonnet-5-5`. On a paid plan an answer that fails validation then gets one Sonnet attempt in place of Haiku's repair: compact path, uncached, `max_tokens` at most 6,000, only if its worst case fits the credit's cap and what is left of the account's monthly rescue allowance ($0.50 Latte, $1.50 Affogato, from the rescue spend jobs recorded this UTC month). Otherwise Luna's compact path takes it: a rescue is never trimmed to fit. A rescue that answers invalid goes to the Luna path `EXTRACTOR` selects, never to a second Sonnet call. Espresso never calls Sonnet. |
| `FORCE_LUNA` | Worker secret (`npx wrangler secret put FORCE_LUNA --name <worker>`, never a plain variable, which a deploy replaces) | the kill switch: any value that is on keeps every route off Claude. |
| `ANTHROPIC_API_KEY` | Worker secret (table above) | the Claude Console key the monthly credits sit on |
| `ANTHROPIC_BASE_URL` | optional var | unset is api.anthropic.com; set it only for a Cloudflare AI Gateway |
| `OPENAI_API_KEY` | Worker secret | still required: Luna is the fallback, and generation stays off without it |

Each call sets thinking explicitly: Haiku `{"type":"disabled"}` and Sonnet `{"type":"between_tools"}`
(Sonnet answers `disabled` with a 400), both at effort `low`. Every job records `provider` (the one that
led: `claude` or `luna`), `model` (whose answer was drawn), and `primary_micros`, `rescue_micros` and
`fallback_micros` (the lead's attempts, the rescue, and Luna's share when Claude led), which add up to
`cost_micros`; /admin splits model spend by provider from them.

With Claude on, the compact extractor and image reading run on Claude. The Luna path that `EXTRACTOR`
selects (full graph by default) answers instead when Claude fails in a way Luna does not share: 529
overload, 429, 5xx, a timeout (60 s per call), a stream that stops part-way (connection lost, ended
early, an unreadable event: reason `interrupted`), a refusal, an answer cut off at `max_tokens`, a key,
billing or request error, or an answer that does not validate after one repair. A visitor who disconnects
or a generation that hits its spending limit is never retried elsewhere. Each fallback is logged as
`claude-compact fell back to luna-typesafe {"reason":…}`, and the result keeps `provider`, `fallbackUsed`
and `primaryUsage` as before; a failed Claude call still counts what it billed, at least the text it
streamed. The SDK retries once (408, 409, 5xx, a lost connection) after its half-second backoff; a
`retry-after` header is never waited out, and a 429 is not retried at all, so a rate-limited account
costs no more than a round trip before Luna answers.

- **Pause.** After three Claude failures in a row that the next visitor would meet too (outage, rate
  limit, key, billing, timeout, cut stream), that Worker isolate skips Claude for a minute and Luna
  answers at once: `Claude paused for 60 s after 3 failures in a row {"reason":…}` in the log.
- **Long prompts.** Claude Haiku 5.5 bills every token 5x ($0.50 / $2.50) when a prompt is over 100,000
  tokens. A document whose numbered prompt could get there (over 50,000 tokens by the guard's bytes/3
  estimate: long CJK text, or thousands of very short lines) is not sent to Claude, and Luna answers it
  (reason `long_prompt`). Images over 8000 px a side go straight to Luna vision (`image_too_large`).
- **Credits running out.** The API answers 400 "credit balance is too low" (or a spend-limit 400), logged
  as reason `billing`. Alert on `"reason":"billing"` or on the fall-back rate: generation keeps working on
  Luna, so nothing else will show it.

Cost per generation at list price, from E1's measured compact usage (2,834 input tokens of which 1,692
cached, 977 output; low-effort thinking comes on top, which `scripts/eval-claude.ts` measures):

| Model | Input / output per 1M | Cache read | Per generation | Generations per $200 |
|---|---|---|---|---|
| GPT-6 Luna (compact, measured) | $0.10 / $0.50 | $0.01 | $0.00064 | ~310,000 |
| `claude-haiku-5-5` | $0.10 / $0.50 | $0.01 | ~$0.0006 | ~320,000 |
| `claude-sonnet-5-5` | $2 / $10 | $0.20 | ~$0.012 | ~16,000 |
| `claude-opus-5-5` | $4 / $20 | $0.20 | ~$0.024 | ~8,000 |

Haiku has the same list price as Luna. The per-generation figures are estimates from Luna's token counts:
they leave out adaptive-thinking tokens and Haiku 5.5's tokenizer, which counts the same text as about
30% more tokens than Haiku 4.5 did. Run the eval before relying on "same cost per generation"; its
`usdPerGeneration` is the measured figure. The spending guard (the credit's cap: $0.05 on Espresso,
$0.08 paid; `GENERATION_BUDGET_USD` can only lower it) prices every call at its worst case. Under the
Espresso cap Haiku takes every document up to the 80,000-character limit. A long document may not fit
Sonnet's prices, as the lead or as the rescue; the guard then refuses Sonnet before anything is spent
and Luna answers.

To switch on: choose the model with data first (`ANTHROPIC_API_KEY=… OPENAI_API_KEY=… node --import tsx
scripts/eval-claude.ts`, about $1–3 for all models on the twelve fixtures, hard cap $5; it calls
api.anthropic.com and ignores any `ANTHROPIC_BASE_URL` in your shell unless you pass `--base-url`). Then
put the key on the Worker yourself: `npx wrangler secret put ANTHROPIC_API_KEY --name archie-anie-staging`
(and `--name archie-anie` for production), or run a manual deploy (`npm run deploy:staging`) with
`ANTHROPIC_API_KEY` or `STAGING_ANTHROPIC_API_KEY` in your shell. A GitHub Actions deploy never uploads it:
Actions holds only the Cloudflare secrets, and existing Worker secrets are left as they are. Set
`MODEL_PROVIDER` and `CLAUDE_MODEL` in `config/staging.json`, deploy staging and run a few text and image
generations, then do the same for production. Switch off by setting `MODEL_PROVIDER` back to `luna` and
deploying.

Privacy: with Claude on, every document and uploaded image goes to Anthropic. The FAQ, the homepage
privacy answer and the studio's privacy note name both OpenAI and Anthropic; the Privacy Policy's
processor table must list Anthropic too before production is switched on.

Checks: `npm run check:engine` includes `scripts/check-claude.ts` (the SDK against a local Messages API
mock); `npm run build && npm run check:claude-worker` runs every switch end to end on the built Worker.
Neither runs in GitHub Actions, which runs only the type check and the security suite; run both before
merging a change to `lib/architecture`.

The whole switch matrix runs with `npm run build && npm run check:switches`: every switch and kill switch, the
Claude fault matrix, the per-credit caps, pools, fair use and breakers, the ledger's months (on an injected clock),
Dodo's lifecycle, Turnstile, sign-in, GitHub, admin and sound, each value on a fresh built Worker in the local runtime
with every provider mocked, then a Chromium pass on the same Worker (`npm run check:switches:browser`, with `PW_ROOT`
and `CHROME` naming Playwright and the browser). It writes `.wrangler/check-switches/matrix.json`; a value passes only
when its assertion ran, and a feature that does not exist yet is listed as not applicable. The WebKit and Firefox
passes are listed as waived: on 16 October 2026 the founder decided that the automated Chromium pass plus a manual
Safari pass (below) is the browser gate, so a run with every other value green prints PASS.

### Safari checklist (by hand, before sales open and after any release that touches the studio, shares or checkout)

About 20 minutes on a Mac in Safari, on staging (or production right after the deploy), in a private window:

1. **Sign in** with GitHub, then Google, then email, signing out between them. Each returns to the page you left,
   and a document pasted before signing in is still there afterwards.
2. **Pricing:** the homepage menu opens on Annual and shows $9 and $18 a month; Monthly shows $12 and $24.
   Nothing overflows at full width or in a narrow window.
3. **Draw:** paste a short design doc and draw it. The diagram appears, the story plays, and every connector has
   its **arrowhead** in its own colour (the Safari bug SAF-1 fixed). Open the Mermaid example and draw it instantly.
4. **Edit gates:** on Espresso, Edit, Customize and a new blank canvas ask to upgrade; on a paid test account they work.
5. **Reload:** with two tabs open, reload the page; both tabs come back.
6. **Share:** publish a share link, open it and its embed in a new window, and open the README SVG link. All three
   show the diagram with its arrowheads, and the badge shows only for Espresso.
7. **Clipboard:** copy the share link and the embed code; paste each somewhere to confirm (SAF-2).
8. **Video:** export a 9:16 MP4 with sound and play it in QuickTime. If Safari cannot encode H.264, the dialog
   says so and offers the format it can make, never a mislabelled file (VID-1).
9. **Account dialog:** credits and their expiry read correctly, and Manage billing opens without a popup block.

Write the date, the Safari and macOS versions, and anything that failed in the release notes. Anything that fails
blocks opening sales until it is fixed.

## Steps only the owner can do

- **Sales pause for the 16 October release** (the founder's decision: ship the new build with sales paused). Add the
  Worker secret `CHECKOUT_ENABLED` with value `false` on `archie-anie`, before `main` is pushed if you can: in the
  Cloudflare dashboard (Workers & Pages → archie-anie → Settings → Variables and Secrets → Add → type **Secret**, name
  `CHECKOUT_ENABLED`, value `false` → Deploy), or from this repo with
  `npx wrangler secret put CHECKOUT_ENABLED --name archie-anie` (type `false` when it asks). The production deploy now
  stops, before any migration or deploy, until this secret exists, because without it the new build falls back to
  `PAYMENTS_ENABLED=true` and opens sales. If a run stopped, set the secret and re-run the Deploy workflow for `main`
  (GitHub → Actions → Deploy → the failed run → Re-run all jobs), or the same deploy.mjs command if you deployed by
  hand. Choose type Secret, not Text: a Text variable is
  replaced by the next deploy, which would reopen sales, and the check does not count it. To open sales later, put
  `true` the same way.
- **Archive the four 30 September Dodo products** (`pdt_0Noiec…`) only once the new build is live and paused:
  `curl -s https://archieanie.app/api/me` shows `"plans":true` and `"checkout":false`. Until then the live build sells
  them, and archiving first breaks its checkout ("The payment provider did not respond. Nothing was charged."). Keep each
  as the second id in its `DODO_PRODUCT_*`: earlier subscribers' renewals and webhooks are recognised through it. Before
  archiving, check in Dodo that the Customer Portal's "Allow Subscription Updates" is off (a plan change there is charged
  whatever the pause says) and that no payment link or storefront sells the new products (such a purchase is not linked
  to an account: charged, with no plan). Dodo's documentation says archiving hides a product "from new purchases
  without disrupting existing customers" but not, in so many words, that renewals and the portal carry on: confirm with
  Dodo support, or on a test-mode product with a test subscription, before archiving.
- **Read-only checks on production D1 before pushing `main`** for the 16 October release (each only reads):
  `SELECT name FROM d1_migrations` (0000 to 0007 only); `SELECT COUNT(*) FROM diagram_shares WHERE json_valid(project)=0`
  (0; such a row would get no title); `SELECT payment_id,reason,created_at FROM payment_holds` (expect none: a hold the
  old code put on a refund has no wallet recorded and the new code never lifts it, so review each in Dodo and clear it
  by hand with `DELETE FROM payment_holds WHERE payment_id=…` and `UPDATE wallets SET blocked=0 WHERE id=…`);
  `SELECT status,product_id,COUNT(*) FROM subscriptions GROUP BY 1,2` (who is on the 30 September products);
  `SELECT COUNT(*) FROM accounts a WHERE NOT EXISTS(SELECT 1 FROM grants g WHERE g.payment_id='bonus:'||a.id)` (accounts
  with no founding grant, which 0010 leaves without one). Run each with
  `npx wrangler d1 execute archie-anie-production --remote --command "…"`.
- **GitHub repository secrets** (Settings → Secrets and variables → Actions): `CLOUDFLARE_API_TOKEN` and
  `CLOUDFLARE_ACCOUNT_ID`. Until then the Deploy workflow fails at the deploy step.
- **GitHub OAuth app** (github.com → Settings → Developer settings → OAuth Apps): set the existing app's
  callback to `https://archieanie.app/api/auth/github/callback`. Create a second app for staging with callback
  `https://archie-anie-staging.vatsaneekhil.workers.dev/api/auth/github/callback`, and put its ID and secret
  in the environment as `STAGING_GITHUB_CLIENT_ID` and `STAGING_GITHUB_CLIENT_SECRET`.
- **Google sign-in** (console.cloud.google.com → APIs & Services): configure the OAuth consent screen (app
  name Archie & Anie, domain archieanie.app, scopes openid, email, profile), then create an OAuth client
  of type Web application with these authorised redirect URIs:
  - `https://archieanie.app/api/auth/google/callback`
  - `https://archie-anie-staging.vatsaneekhil.workers.dev/api/auth/google/callback`

  Put its ID and secret in the environment as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, then redeploy
  (or ask Claude to). The Google button appears as soon as both are set.
- **GitHub import token** (github.com → Settings → Developer settings → Fine-grained tokens): resource owner
  your account, repository access "Public repositories (read-only)", no extra permissions, a year's expiry.
  `npx wrangler secret put GITHUB_TOKEN --name archie-anie` (and `--name archie-anie-staging`). Then import
  one repository root on production to check it.
- **Alerts** (Cloudflare → Workers & Pages → archie-anie → Logs, Workers Logs on): notify on `event` =
  `provider_account` (any), `generation_cap_reached` (any) and `github_rate_limited` (more than a few an hour).
- **Turnstile widgets**: check each widget is in Managed (or Invisible) mode and lists its Worker's hostname
  (archieanie.app, and the staging workers.dev host); the studio renders it unseen unless a click is needed.
- **WAF** (optional, Security → WAF → Rate limiting rules): a per-IP rule on `/api/generate` and
  `/api/github` in front of the Worker's own limits.

## Done on 1 October 2026

- Production Worker deployed with both custom domains; D1 migrated; R2 created.
- Production secrets set: OpenAI, TypeSafe, Dodo API key and business id, GitHub (existing app), Turnstile,
  Dodo webhook key, admin email, rate-limit secret.
- Dodo: production webhook endpoint created (same events as staging); the staging endpoint is disabled.
- Turnstile: the "Archie & Anie production" widget now also allows archieanie.app and www.archieanie.app.
- Staging redeployed with payments off.

## Notes

- **Worker bundle and startup.** The route handlers (the Worker's RSC build) carry no icon art since P2:
  `build/art-env-plugin.ts` resolves `lib/art/default.ts` to an empty module there. One copy of the art stays, for
  server rendering of the studio page (SSR; P3 moves it). The Worker modules are 16.98 MB raw and about 1,290 KiB
  gzipped (31.02 MB and 1,781 KiB before), against Cloudflare's 64 MiB uncompressed limit on both plans; there is no
  longer a compressed-size limit. The art (`lib/architecture/isometry-data.json`) is keyed by icon, then state, so
  each icon's six variants compress together (about 0.49 MB gzipped per copy, against 1.15 MB keyed by state); keep
  that order if the file is rebuilt (`scripts/build-isometry-library.mjs`).
  `npm run build && npm run check:startup` gates exit criterion 8 against `scripts/fixtures/startup-baseline.json`:
  startup CPU under 400 ms (about 25 ms locally), no more art than the baseline and none in the RSC output, no art
  in the share, events, oEmbed, shares, admin-shares, generate or me route chunks, the code budgets, and the
  per-id art files. On every deploy `scripts/deploy.mjs` reads Cloudflare's "Worker Startup Time" (16 ms on 16
  October): 400 ms or more fails a staging deploy (after its secrets are set) and warns on production. Cloudflare
  reports that number only for an uploaded version, so a staging version that fails the gate is already serving when
  the job fails: roll it back (above) or roll forward with a fix.
- **Art serving.** Share pages, embeds and README images are drawn on the Worker with per-id art from static
  assets. `scripts/build-art.mjs`, which every `npm run dev` and `npm run build` runs first, writes
  `public/art/<ART_VERSION>/<id>.json`: 385 files, one per icon with its six states. `ART_VERSION`
  (`lib/art/version.ts`, committed, checked by `check-art` in check:engine) is the first 12 hex digits of the art
  file's sha256, so a Worker only ever reads the art it was built with. A draw fetches one file per icon it shows
  (at most 30 for a share) through the ASSETS binding and keeps them for the life of the isolate; a missing icon is
  fetched again at most twice (`art_missing_retry` in the logs), then the request fails with a 503. A deploy of a
  stale `dist/` (`--no-build`) is caught by gate (h) of check:startup. Static assets are about 7,500 files (limit
  20,000 on Free, 100,000 on Paid; P2 budget 8,000).
  - A publish that cannot read its art answers 503 after it was counted: against the account's 30 a day when signed
    in; when anonymous, its Turnstile token is spent and it counts against the network's 20 a day and the pool across
    everyone. Nothing is stored, but that publish uses one unit of the day's quota, which resets with the day.
    Repeated `art_fetch_failed` lines in the logs mean ASSETS is failing; check the static assets of the deployed
    version.
  - Shares published since P2 differ from shares published before it only inside the player script inlined in
    `page.html` and `embed.html`: the minifier names its variables differently now that the Worker's chunks changed,
    and it behaves the same. README images and `project.json` are byte-identical, and stored shares are not redrawn
    (`RENDER_VERSION` stays 1).
- **Rolling back past P2: version-2 projects.** A version-2 project (kit shapes, a general subject) is published only
  by viewers the EXPLAIN switch lets in (admins under `staff`), and production keeps EXPLAIN unset. If a Worker from
  before P2 is deployed again: a version-2 file no longer opens in its studio; a version-2 share's
  `/s/<id>/project.json`, its README image on a first (lazy) view and any redraw (for example after an origin change)
  answer 503, because that Worker cannot parse version 2; its stored `page.html` and `embed.html` still serve from
  R2. Version-1 projects and shares are unaffected. Keep such a rollback short and roll forward; do not delete the
  version-2 shares.
- **Kit art and specs per id (P3).** Every bundle holds only the six P2 kit shapes: their art in
  `lib/architecture/kit-art.json` and their specs in `lib/shapes/registry-p2.json`, both frozen. Every other shape is a
  static file:
  - `scripts/build-kit-art.ts` (run by `postbuild:shapes`) writes `public/kit/<id>.json` = `{spec, art}` for every
    registry id, retired ones included, and `public/kit/thumbs-<palette>.json` for the picker's 4 palettes. An id is
    the start of its spec's sha256, so a file's path never changes and needs no version folder.
  - Each bundle holds `lib/shapes/registry-ids.json` instead of the specs: every id's name, kit and the next 20 hex
    digits of its hash. A posted spec the bundle does not hold is checked against that hash, so the Worker checks a
    P3 shape without holding its spec.
  - On the Worker, a share draw fetches `/kit/<id>.json` through ASSETS for each shape it lacks (at most 12 a
    share), keeps it for the isolate's life, and draws again (`lib/art/worker.ts`). A file that fails or is malformed
    logs `kit_fetch_failed` and is not kept. Repeated `kit_fetch_failed` lines mean the deployed version's static
    assets are missing kit files: check `dist/client/kit/` (check:startup gate k holds it to the registry, byte for
    byte).
  - In the browser, a shape the page lacks draws as a plain card while it loads, then the canvas redraws. Downloads,
    video and share publishing first load every shape and then draw strictly, so a stand-in card never reaches a file
    or a share.
- **Rolling back past P3.** P3's fields are version-2 fields: `view`, `say`, `carries`, `stepDwell`, and kit ids
  beyond the six. A Worker from before P3:
  - refuses version-2 projects that carry any of them, and refuses share routes that hold an arc (`A`);
  - as in the P2 note above, its routes that must parse a stored P3 share (`project.json`, a first README view, a
    redraw) are expected to fail, while the stored `page.html` and `embed.html` still serve from R2 (not yet measured:
    no P3 share exists until the first kinded publish);
  - a studio tab opened before a P3 deploy must be reloaded before it keeps a staff lesson the new Worker drew, since
    its older schema has no `view`.
  Version-1 projects and shares, and version-2 ones without P3 fields, are unaffected. As with P2: keep the rollback
  short and roll forward; do not delete the shares.
- The old OpenAI Sites deployment (`.openai/hosting.json`) is no longer production.
- Bursts of deploys can hit Cloudflare's API rate limit (error 971/429): each deploy checks about 7,000
  static assets. Wait a few minutes and rerun; deploys and secret uploads are idempotent.
