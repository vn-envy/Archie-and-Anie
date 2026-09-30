# Upgrade UX pass (2026-09-30)

What changed in how free plans meet paid features, and why. Pricing itself is unchanged
(`docs/strategy/pricing-2026-09-28.md`).

## The audit: where Espresso leaked into paid features

Only two places checked the plan: switching to Edit, and opening Customize. Every other path
reached editing anyway.

| Path | Before | Now |
|---|---|---|
| Click a component or connection on the canvas | Switched to Edit and opened the full inspector | Opens a **view-only** inspector (name, description, category, connections, source evidence, "Play from this step") with an **Edit this component · Latte** card |
| Arrow keys on a focused component | Moved it | Do nothing on free plans |
| Components library | Clicking a component added it and entered Edit | Browsable; each tile shows a lock and opens the upgrade for **adding** |
| Story outline, "Add a component" | Opened the library and added | Opens the upgrade for adding |
| Diagram title | Editable | Read-only, with a tooltip |
| Project menu, Open project / New blank canvas | Loaded or cleared the canvas and entered Edit | Marked **Latte**; open the upgrade for projects |
| Customize | Opened the account dialog about editing | Opens the upgrade for look and playback |
| Download | Badge silently added; no way to remove it | A **Remove the badge · Latte** row in the menu |
| Video export | Always branded, even on Latte and Affogato | Branded on Espresso only; paid plans get no mark and a title end card |
| Out of AI credits (signed in) | The account dialog with the whole menu | The upgrade, for credits, then drawing resumes |

## Principles (from Cursor's upgrade experience)

1. **Show, then lock.** Paid features stay visible where they live, marked with a quiet plan pill.
   Nothing disappears and nothing is disabled without saying why.
2. **Upgrade at the moment of intent.** Every lock opens the same dialog, led by what was being
   attempted ("Make this diagram yours", "Download without the badge"), with the plan that
   unlocks it preselected.
3. **One primary action.** Continue to checkout, or Continue with GitHub when signed out. Compare
   all plans is a quiet link, not a second decision.
4. **Never lose the work.** Checkout opens in a new tab; the dialog waits and notices the payment
   on its own. Signing in keeps the canvas and the intent through the GitHub round trip.
5. **Land where you were going.** After paying: Start editing, Add a component or Open settings,
   depending on the intent.

## The final path

```
free user clicks a locked thing
  -> Upgrade dialog (intent, plan preselected, monthly/annual)
     signed out -> Continue with GitHub -> canvas + intent kept -> back -> dialog reopens
     signed in  -> Continue to checkout -> Dodo in a new tab
                -> "Finish checkout in the new tab" (polls /api/me every 3 s, up to 20 min;
                   Reopen checkout / I have paid, check now)
                -> Welcome to Latte -> Start editing (the studio enters Edit)
```

## Components

- `components/upgrade/upgrade-dialog.tsx`: the dialog (choose, opening, waiting, success).
- `components/upgrade/locks.tsx`: `PlanPill`, `PlanChip` (header plan, credits, Upgrade), `LockedCard`.
- `components/upgrade/upgrade.css`: brand tokens matching the studio (IBM Plex Sans, Instrument
  Serif display, #8060c9 / #b5a3eb accent), light and dark.
- `lib/commerce/features.ts`: intents and plan highlights.
- `lib/studio/resume.ts`: keeps the canvas and intent across sign-in (session storage, 30 minutes).

## Still open

- Public share pages (`/s/:id`) always show "Made with Archie & Anie". Removing it for paid
  owners needs the plan stored with the share.
- Email sign-in opens in a new tab from the inbox, so the canvas is not restored there; GitHub is.
- Editing is enforced in the browser by design (it costs nothing to serve). AI credits and
  repositories are enforced on the server.
