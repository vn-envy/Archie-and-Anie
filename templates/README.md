# Templates

The tier-0 templates (P3 plan D19, 3.14 and Appendix C). Each one is a short diagram with a narrated story that anyone
can open, play and export for free. WS-F owns this folder.

## Files

- `index.json` lists the templates (`TemplateEntry` in `lib/studio/templates.ts`).
- `<id>.ir` is a template's source, in IR version 2.
- `npm run build:templates` builds `public/templates/<id>.archie.json` and the gallery index
  `public/templates/index.json`. Commit the built files with the source.
- `scripts/check-templates.ts` runs in check:engine. It rebuilds every template in memory and fails if a committed file
  differs.

## Writing a template

- Write from the object, the spec list and the dev cases only. Never open a held-out row (plan section 0).
- Give every concept its art: `icon=<library id>` or `shape=@<name>`. No resolver runs on a template.
- Use `shape=@<name>` only once that shape's batch is approved. The build looks the name up in the registry and stops
  on a name it does not know. Comment lines (`#`) are not read, so planned shapes can be noted there.
- Pick the honest picture. Where the library has none, use the stand-in card (`concept_card`) and note the planned
  shape. Never pick a picture that is wrong for the thing to avoid a repeat.
- Two different things never share a picture, unless the picture is true of both. Then list the share in `index.json`
  under `shares`, with the concept ids and why it is true of each (the owner's rule, Q-V4).
- Narrate every story step with `say=`: the story's own `say=` for its first step, the arriving relation's after that.
  At 8 steps a `say` has at most 11 words; at 7 or fewer, at most 12. The 9:16 video must run 60 s or less.
- Keep `facts.status` as `draft` until the fact review (Q21). The reviewer's sign-off sets `reviewed`, `reviewedBy`,
  `at` and `textSha256`. The build prints each template's text sha256.

## The lesson chip (split plan S4)

WS-G's chip offers "Open the <title> template" beside a mechanism topic when a physical template matches. It reads:

```ts
import {templateCards,templateLink} from '@/lib/studio/templates';
const cards = await templateCards();            // the gallery index, checked card by card
const link = templateLink(topicText, cards);    // {id, title, href} or null
```

- A topic matches when it holds one of a template's `topics` phrases as whole words ("vaccines" does not match
  "vaccine"; a hyphen counts as a space).
- Only the physical templates carry `topics`: water cycle, photosynthesis and vaccine. check-templates fails any other.
- `templateLink` returns null until `TEMPLATE_ROUTE` is true. That flips in the same commit as the `/?template=` route
  in `app/page.tsx` (wave 3, after the P1 sync), so the chip never links to a route that does not exist.
- `lib/studio/templates.ts` imports types only, so reading the list costs the chip almost nothing.
