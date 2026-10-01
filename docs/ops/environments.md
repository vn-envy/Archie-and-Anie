# Environments and deploys (1 October 2026)

| | Staging | Production |
|---|---|---|
| Branch | `develop` | `main` |
| URL | https://archie-anie-staging.vatsaneekhil.workers.dev | https://archieanie.app (www redirects with a 301) |
| Worker | `archie-anie-staging` | `archie-anie` |
| D1 / R2 | `archie-anie-staging` | `archie-anie-production` |
| Payments | off (`PAYMENTS_ENABLED=false`); plans show, nobody can be charged | live Dodo products |
| Config | `config/staging.json` | `config/production.json` |

Nothing is shared between the two: separate Worker, database, bucket, secrets, Turnstile widget and Dodo
webhook. Production started with an empty database on 1 October 2026 (staging had one account, no
subscriptions).

## How changes ship

1. Work on a feature branch or on `develop`. Push `develop` → GitHub Actions deploys staging.
2. Check staging.
3. Fast-forward `main` to `develop` and push → Actions deploys production.

Each run does `npm ci`, the type check and the security suite, then `node scripts/deploy.mjs <env>`: build,
apply new `drizzle/` migrations to that environment's D1, deploy, and upload any secrets whose source
environment variables are present (none are in Actions, so Worker secrets stay as they are).

By hand, from this repo: `npm run deploy:staging` (from `develop`) or `npm run deploy:prod` (only from a
clean `main` that matches `origin/main`).

## Secrets

Set once on each Worker; `config/<env>.json` lists which environment variables fill them on a manual deploy.

| Secret | Staging | Production |
|---|---|---|
| OPENAI_API_KEY, TYPESAFE_API_KEY | `OPENAI_API_KEY`, `TYPESAFE_API_KEY` | same |
| GITHUB_CLIENT_ID / _SECRET | `STAGING_GITHUB_CLIENT_ID` / `_SECRET` (a second OAuth app) | `GITHUB_CLIENT_ID` / `_SECRET` (the existing app) |
| GOOGLE_CLIENT_ID / _SECRET | `GOOGLE_CLIENT_ID` / `_SECRET` (one Google client, both redirect URIs) | same |
| DODO_PAYMENTS_API_KEY, DODO_BUSINESS_ID | not needed (payments off) | `DODO_PAYMENTS_API_KEY`, `DODO_BUSINESS_ID` |
| DODO_PAYMENTS_WEBHOOK_KEY | its own endpoint (disabled while payments are off) | production endpoint `https://archieanie.app/api/webhooks/dodo` |
| TURNSTILE_SECRET_KEY | staging widget | "Archie & Anie production" widget (archieanie.app) |
| ADMIN_EMAILS, RATE_LIMIT_SECRET | set once | set once |

## Steps only the owner can do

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

## Done on 1 October 2026

- Production Worker deployed with both custom domains; D1 migrated; R2 created.
- Production secrets set: OpenAI, TypeSafe, Dodo API key and business id, GitHub (existing app), Turnstile,
  Dodo webhook key, admin email, rate-limit secret.
- Dodo: production webhook endpoint created (same events as staging); the staging endpoint is disabled.
- Turnstile: the "Archie & Anie production" widget now also allows archieanie.app and www.archieanie.app.
- Staging redeployed with payments off.

## Notes

- The Worker bundle is about 2.96 MB gzipped against the free plan's 3 MB limit. The Workers Paid plan
  (10 MB) removes that ceiling; otherwise the next large dependency needs to move out of the bundle.
- The old OpenAI Sites deployment (`.openai/hosting.json`) is no longer production.
- Bursts of deploys can hit Cloudflare's API rate limit (error 971/429): each deploy checks about 7,000
  static assets. Wait a few minutes and rerun; deploys and secret uploads are idempotent.
