# Templates

The tier-0 templates (P3 plan D19, 3.14 and Appendix C). Each one is a short diagram with a narrated story that anyone
can open, play and export for free. WS-F owns this folder.

## Files

- `index.json` lists the templates (`TemplateEntry` in `lib/studio/templates.ts`).
- `<id>.ir` is a template's source, in IR version 2.
- `npm run build:templates` builds `public/templates/<id>.archie.json` and the gallery index
  `public/templates/index.json`. Commit the built files with the source.
- `scripts/check-templates.ts` runs in check:engine. It rebuilds every template in memory and fails if a committed file
  differs, if `public/templates` holds a file no template builds, or if any gate below fails. Every gate first catches
  a planted fault in the same run; the disk gates are tested on a temporary folder seeded from the build.
- A change to compileIr, `project()` or the story schedule can change the built bytes. Then run
  `npm run build:templates` and commit the result.

## Writing a template

- Write from the object, the spec list and the dev cases only. Never open a held-out row (plan section 0).
- Give every concept `icon=<library id>`. Add `shape=@<name>` on top once that shape's batch is approved. Because
  every concept has an icon, no resolver runs on a template, and a retired shape goes back to its icon.
- The build looks a shape name up in the registry and stops on a name it does not know. It also stops on a concept
  with `shape=` and no `icon=`, and on a raw shape id (`shape=cs_…`). Comment lines (`#`) are not read, so planned
  shapes can be noted there.
- Pick the honest picture. Never pick a picture that is wrong for the thing to avoid a repeat.
- Two different things never share a picture, unless the picture is true of both. Then list the share in `index.json`
  under `shares`, with the concept ids and why it is true of each (the owner's rule, Q-V4). "Different" uses the
  narrow same-thing key (p3-icon-variety.md V2).
- Where the library has no honest picture, the stand-in card (`concept_card`) is honest for one concept. For two or
  more, the two rules above cannot both hold: the cards are different things on one picture. V6's marks do not help,
  because a concept with `icon=` is never resolved, so it is never a marked card (V8). check-templates lists such a
  repeat until `--exit` (a named deviation for the integrator) and fails it there. So each card needs an honest
  picture or kit shape before the exit. Today this holds back the vaccine: even with every planned shape, Lymph node
  and Immunity stay on the card.
- Narrate every story step with `say=`: the story's own `say=` for its first step, the arriving relation's after that.
  At 8 steps a `say` has at most 11 words; at 7 or fewer, at most 12. The 9:16 video must run 60 s or less.
- Keep `facts.status` as `draft` until the fact review (Q21). The reviewer's sign-off sets `reviewed`, `reviewedBy`,
  `at` and `textSha256`. The sha covers the gallery title in `index.json` and every title, label, description and
  `say` in the diagram; `topics` are not shown to readers, so they are not covered. The build prints each template's
  full sha256.

## The lesson chip (split plan S4)

WS-G's chip offers a link to the matching template beside a mechanism topic when a physical template matches. It
reads:

```ts
import {templateCards,templateLink} from '@/lib/studio/templates';
const cards = await templateCards();            // the gallery index, checked card by card, fetched once per page
const link = templateLink(topicText, cards);    // {id, title, href} or null
```

- `title` is the gallery title with its own article ("The water cycle", "How a vaccine works"). Show it as it is, for
  example "Open template: The water cycle". Do not wrap it as "Open the <title> template".
- With no argument, `templateCards()` fetches the index once and shares it, so calling it on every topic change costs
  one request per page. A failed fetch is retried on the next call.
- `loadTemplate` opens a template in the browser. A Node script must pass its own `get` and `open`, since
  `import.meta.env` is undefined outside Vite.
- A topic matches when it holds one of a template's `topics` phrases as whole words ("vaccines" does not match
  "vaccine"; a hyphen counts as a space).
- Only the physical templates carry `topics`: water cycle, photosynthesis and vaccine. check-templates fails any other.
- `templateLink` returns null until `TEMPLATE_ROUTE` is true. That flips in the same commit as the `/?template=` route
  in `app/page.tsx` (wave 3, after the P1 sync), so the chip never links to a route that does not exist.
- `lib/studio/templates.ts` imports types only, so reading the list costs the chip almost nothing.
