# Paid plan waitlist

With checkout paused, the Latte and Affogato cards and locked studio features offer a waitlist. Opening or dismissing the form saves nothing. The visitor chooses whether to submit their email. Guests can join without creating an account. A member can edit the prefilled address.

The form sends only the email, plan, feature, entry point and selected billing interval, if any. Retrying the same request refreshes its timestamp. A different interest creates another row. The form sends no mail, creates no subscriptions and changes no credits. Opening checkout restores the regular upgrade flow and the waitlist endpoint rejects new submissions.

## Review and launch

Sign in with a dashboard admin account and open **/admin → Waitlist**. The counts cover all dates in that environment.

- **Export unique emails** produces one row per address for the launch notice.
- **Export all requests** includes each distinct interest, source and billing selection. A blank billing column means the visitor did not choose a cycle.

Both CSV files protect cells starting with a spreadsheet formula character by adding a leading apostrophe. When importing as plain text for delivery, strip only that protective prefix on such cells. Keep exports private. Address ownership is not verified at signup.

The [privacy notice](/app/privacy/page.tsx) describes the launch notice and removal requests. Handle a verified opt-out by deleting that address's rows from the appropriate D1 waitlist table using a bound, trimmed, lowercase email. Remove its entries from any working exports too. Before sending the single launch notice, refresh the recipient list to exclude withdrawals. Remove fulfilled requests and discard exports after the notice goes out. Delivery and cleanup are manual.

## Checks

Apply migration 0011 with the [usual deployment](environments.md). No new secrets are required. Staging keeps its existing plans setting, so the public paid cards can be hidden there. Test from **Download → Script & captions** or the wallet. Test plan cards locally with plans enabled and checkout paused.

```sh
node --import tsx scripts/check-waitlist.ts
node --import tsx scripts/check-admin.mjs
npm run build
# Set CHROME and PW_ROOT as for check:switches:browser.
node --import tsx scripts/check-waitlist-browser.mjs
node --import tsx scripts/check-caption-browser.mjs
```
