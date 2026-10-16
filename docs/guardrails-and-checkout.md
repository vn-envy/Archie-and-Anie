# Archie & Anie — checkout and guardrails

Implemented locally, September 17, 2026. Cloudflare Workers + D1. No signup. Dodo one-time payments. No changes to a live merchant account or deployment were made.

Provider decision, 28 September 2026: **Dodo Payments is the default payments partner.** It is a merchant of record, so it handles global VAT, GST and sales tax, and it onboards Indian individuals. It also supports credits, seats and subscriptions for the Pro phase. Polar is the backup to get approved in parallel. Next step: one end-to-end purchase in Dodo test mode before `PAYMENTS_ENABLED=true`.

## Customer journey

1. Explore free sample architectures and their exports.
2. Upload/paste Markdown or import a public GitHub architecture document.
3. On Generate, a customer without credits opens a guest credit wallet. A Turnstile check protects wallet creation and recovery.
4. Download the private recovery code and confirm it is saved before paying.
5. Choose Starter ($3.99 / 5 credits, 60 days), Builder ($9.99 / 25, 120 days) or Pro ($19.99 / 125, 180 days), as defined in `lib/commerce/offer.ts`. Each pack's expiry is frozen onto the order at checkout. The same formats are included in every pack. These packs are provisional: pricing is being reworked once GPT-6 Luna costs are measured (experiment E1).
6. Dodo checkout opens in a separate tab, keeping the architecture document in browser memory. Return to the studio and refresh the balance after payment. Only a verified webhook grants credits; the return URL cannot.
7. Generate reserves one credit atomically. Success consumes it; failure releases it. Edit and download SVG, PNG, and animated HTML without a second charge.

Do not charge at download: generation has already incurred cost, and browser-rendered outputs can already be extracted. Do not offer unlimited free first generations: guest wallets are inexpensive to create. Free cached examples demonstrate the product without model calls.

## Implemented controls

- Server-owned immutable purchase credit amounts; the client cannot submit a balance, price, or number of credits.
- Server-created checkout orders bind a product and exact pre-tax USD amount to a wallet. Currency switching and discount entry are disabled for the initial fixed-price integration.
- Signed Dodo webhook verification uses the exact raw body, HMAC-SHA256, and a five-minute timestamp window. Verify merchant, order, product, quantity, payment status, currency, and amount before fulfillment.
- Unique payment and order constraints prevent duplicate fulfillment. Refund/dispute events hold affected wallets, including when received before payment success; manual review is required to release a hold. This conservative policy prevents automated refund-then-spend abuse but also requires an operator resolution process.
- 256-bit random session and recovery secrets; only hashes are stored. Secure, HttpOnly, SameSite=Strict, host-only session cookies on HTTPS. Sessions last 30 days; credits and recovery access do not expire with the cookie.
- Recovery rotates the recovery code and session, invalidating the previous session. A Lock wallet action revokes the active session. Possession of a receipt, a customer name, or an email address alone does not authorize a reset.
- Durable D1 rate limits replace the old per-process memory limiter. Generation: 6 attempts per 10 minutes per wallet, 120 per day per wallet, 30 per 10 minutes per IP. GitHub import: 10 per 10 minutes per IP. Wallet creation/recovery: 10 per 10 minutes per IP. Checkout: 5 per 10 minutes per wallet and 10 per IP. Wallet status: 60 per minute per IP.
- One generation in progress per wallet. Atomic conditional reservation prevents concurrent requests from overspending credits. Duplicate request IDs never start another model call.
- Global rolling 24-hour limit of 1,000 started generations, counting failed jobs as well as successes. GENERATIONS_PAUSED=true, a Worker secret, is an emergency kill switch. This is a request-count guard, not an exact dollar-spend cap.
- Stale reservations are released lazily on the next balance/reservation request after five minutes; late completion cannot charge the released request.
- Strict configured-origin checks for mutation requests; no permissive CORS or email-based wallet lookup.
- Streaming request/response size bounds, GitHub host allowlist, no redirect following, source-grounding checks, escaped SVG output, no execution of repository code or Markdown.
- No customer document, architecture result, or raw webhook body is stored in D1. Ledger stores wallet hashes, orders, payments, job IDs/status and timestamps. IP counters are salted/hashed with a daily scope; expired buckets are pruned during subsequent limit checks.
- Security headers prevent framing of the app, MIME sniffing, and unnecessary device permissions; private API responses are no-store. Exported HTML remains independently embeddable.
- Payment and custom generation endpoints fail closed unless all required bindings/secrets are configured and PAYMENTS_ENABLED=true.

## Verification completed

22 local security scenarios against a real Miniflare D1 runtime: cookie authentication, invalid session, zero balance, duplicate fulfillment, mismatched price/product/currency/quantity/status/order, wrong merchant, concurrent same-request claims, concurrent distinct-request last-credit claims, in-flight limits, failure refund, completed-request replay, stale lease refund, recovery rotation, refund/dispute holds and reordered events, durable rate limits, cross-origin rejection, bounded chunked bodies, tampered/stale signatures, no credit expiry, global daily limit, and content-free job schema. Existing graph/source/escaping/reduced-motion checks also pass. Tests made no real payments or model calls.

Local route smoke checks: homepage 200, unavailable wallet reports enabled:false, cross-origin generation returns 403.

## Required production configuration

Apply the generated D1 migration and connect DB. Use the merchant dashboard and server-side secret storage for:

- SITE_ORIGIN: exact HTTPS production origin, no trailing slash.
- OPENAI_API_KEY: GPT-6 Luna, which does all model work. TYPESAFE_API_KEY is optional (evidence checking).
- DODO_PAYMENTS_API_KEY and DODO_PAYMENTS_WEBHOOK_KEY.
- DODO_BUSINESS_ID.
- DODO_PRODUCT_STARTER, DODO_PRODUCT_BUILDER, DODO_PRODUCT_PRO: one-time USD products, quantities fixed to one, tax-exclusive. Match 399, 999 and 1999 cents exactly (`plans` in `lib/commerce/offer.ts`); change a product and its plan cents together.
- DODO_PAYMENTS_ENVIRONMENT: test_mode initially, live_mode only after end-to-end testing.
- TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY: widget restricted to the production hostname; server requires action=wallet and the correct hostname.
- RATE_LIMIT_SECRET: independently generated high-entropy secret for hashing abuse counter identifiers.
- PAYMENTS_ENABLED=true only when integration tests against Dodo test mode and Cloudflare configuration are complete.
- GENERATIONS_PAUSED=true to stop new custom generations without losing credits, or GENERATIONS_PAUSED=free to stop only Espresso's; FORCE_LUNA keeps every route off Claude. Set both as Worker secrets (`npx wrangler secret put GENERATIONS_PAUSED --name <worker>`, `npx wrangler secret put FORCE_LUNA --name <worker>`), never as plain variables, which the next deploy replaces (docs/ops/environments.md, Runtime switches).

Configure Dodo webhook endpoint /api/webhooks/dodo, subscribing to payment.succeeded, refund.succeeded and dispute events. Configure Cloudflare edge/WAF rate limits and bot protection for /api/* before the Worker to absorb floods before they cause D1 work. These edge controls and the Turnstile widget have NOT been created in the Cloudflare account by this local implementation.

The payment flow still needs a real Dodo test checkout/webhook round trip, Turnstile hostname test, receipt and support-policy setup, and production deployment. The source is not a claim that those external services are already connected.

## Limits and operational decisions

- No system eliminates phishing or stolen-device access. A recovery code is a bearer credential. Show it only once, never put it in URLs, and never request it through support messages. A stolen code can take over a wallet; the code-only design cannot establish the original human owner after both parties possess it. Passkeys or verified-email recovery would be a future stronger identity option, with a different signup tradeoff.
- Do not publish API credentials. Keep requests behind the Cloudflare Worker; WAF rules must use Cloudflare's trustworthy client IP, not user-supplied forwarding headers.
- Image input is validated before a credit is reserved, so a rejected upload costs nothing. The bytes are sniffed rather than trusted: the declared MIME type is discarded and the real container and pixel dimensions are read from the file itself. PNG, JPEG and WebP only; SVG and any other markup is refused outright because it is a scriptable document, not a picture. Ceilings are 4 MB decoded and 8,192 px per side, with a 64 px floor. The request body cap is sized for that image plus base64 inflation and is still a bounded, cancellable stream.
- An image is transcribed into a numbered observation list before extraction, and that list is what components and connections cite. The grounding guarantee is unchanged in shape: evidence must point at a line that provably exists, it is simply a line describing what was read from the picture rather than a line the customer wrote. Text inside an image is treated as content, never as instructions.
- Images are not stored, exactly as documents are not. `DEEPSEEK_API_KEY` is optional; without it the image input is refused with a clear message and the text path is unaffected.
- Successful generation is recorded before responding. If the network disconnects after the server completes, the browser may not receive the diagram. A completed result is now held in `job_results` for 24 hours keyed on the wallet and request ID, so repeating the same request returns the original diagram without a second charge. The document itself is still never stored. Beyond that window, or if the client discards its request ID, handle it via an authenticated wallet support review; do not promise automatic refunds for every network disconnect.
- Local job completion/failure logic is tested. Real Dodo payment delivery, Cloudflare edge controls and deployed Turnstile are untested until configured. No browser checkout with live money was attempted.
- Confirm maximum-length-input costs before raising the global generation cap. The earlier $0.02 allowance is not a guaranteed maximum.
- Provision database backups, monitoring/alerts, a support contact, and a documented hold/refund review process. Non-expiring credits require maintaining the ledger and recovery service long-term.

## Primary references

- https://developers.cloudflare.com/workers/best-practices/workers-best-practices/
- https://developers.cloudflare.com/d1/worker-api/d1-database/
- https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
- https://docs.dodopayments.com/developer-resources/webhooks
- https://docs.dodopayments.com/developer-resources/webhooks/intents/payment
- https://docs.dodopayments.com/developer-resources/checkout-session
