# Templates

The tier-0 templates (P3 plan D19, 3.14 and Appendix C). Each one is a short diagram with a narrated story that anyone
can open, play and export for free. WS-F owns this folder.

## Files

- `index.json` lists the templates (`TemplateEntry` in `lib/studio/templates.ts`).
- `<id>.ir` is a template's source, in IR version 2.
- `<id>.facts.json` lists the facts to confirm in that template, each with its sources.
- `shapes.json` lists the kit shapes the templates draw, by name.
- `npm run -s export:templates -- --stills` exports each template's captioned 9:16 video in Chromium (the studio's own
  exporter) and keeps one frame of it: the end of the middle story step, written to `outputs/p3-review/stills/`. It
  fails if the label of the component on screen is under 24 px tall in the 1080 x 1920 frame; a planted control (the
  widest template with the shallow lens) must fall under that bar first. Run it on a throwaway merge of the wave's
  streams, with `--tree <name>`, so the stills show the narrated captions; then copy the folder back. Set `PW_ROOT` to
  a folder holding `node_modules/playwright-core`.
- `npm run sheet:templates` writes the owner's review sheet, `outputs/p3-review/templates.html` (not committed). It
  puts each template's still on the sheet, and refuses to write the sheet if a still is missing, shows other text, or
  was played with another lens.
- `npm run build:templates` builds `public/templates/<id>.archie.json` and the gallery index
  `public/templates/index.json`. Commit the built files with the source.
- `scripts/check-templates.ts` runs in check:engine. It rebuilds every template in memory and fails if a committed file
  differs, if `public/templates` holds a file no template builds, or if any gate below fails. Every gate first catches
  a planted fault in the same run; the disk gates are tested on a temporary folder seeded from the build.
- A change to compileIr, `project()` or the story schedule can change the built bytes. Then run
  `npm run build:templates` and commit the result.

## Writing a template

- Write from the object, the spec list and the dev cases only. Never open a held-out row (plan section 0).
- Give every concept `icon=<library id>`. Because every concept has an icon, no resolver runs on a template, and a
  retired shape goes back to its icon.
- Name the kit shape a concept should draw with `shape=@<name>` on top of its icon, using a name from the spec list
  (`scripts/fixtures/resolver/spec-list.json`) or a registered name. The concept is drawn with its icon until the
  name is listed in `shapes.json`. List a name there only once its shape has passed and is registered; the build
  stops on any other. So another stream's registry change never changes a built template by itself.
- The build also stops on a name that is not planned, on a concept with `shape=` and no `icon=`, and on a raw shape id
  (`shape=cs_…`). Comment lines (`#`) are not read.
- The final build after the shape cutoff (Thu 5 Nov) lists every planned name that passed, adds a `shares` entry where
  two concepts now draw one shape that is true of both, and rebuilds. `check-templates --exit` fails a registered
  name that is still on its icon. The build prints, for each template, which shapes it draws and which wait.
- Pick the honest picture. Never pick a picture that is wrong for the thing to avoid a repeat.
- Two different things never share a picture, unless the picture is true of both. Then list the share in `index.json`
  under `shares`, with the concept ids and why it is true of each (the owner's rule, Q-V4). "Different" uses the
  narrow same-thing key (p3-icon-variety.md V2).
- Where the library has no honest picture, the stand-in card (`concept_card`) is honest for one concept. For two or
  more, the two rules above cannot both hold: the cards are different things on one picture. V6's marks do not help,
  because a concept with `icon=` is never resolved, so it is never a marked card (V8). check-templates lists such a
  repeat until `--exit` (a named deviation for the integrator) and fails it there. So each card needs an honest
  picture or kit shape before the exit. Today only the vaccine repeats the card, and with every planned shape drawn
  only Lymph node is left on it.
- Set `"presentation": {"popups": true, "lens": "follow"}` in `index.json`. Pop-ups burn the captions in. The
  follow lens moves the camera to one component at a time, so a wide diagram stays readable in a 9:16 video (plan
  risk 18, OQ4). Without it the player falls back to the shallow lens, which frames the whole diagram: on a phone,
  a wide template's labels are then a few pixels tall. check-templates fails any other lens.
- Narrate every story step with `say=`: the story's own `say=` for its first step, the arriving relation's after that.
  At 8 steps a `say` has at most 11 words; at 7 or fewer, at most 12. The 9:16 video must run 60 s or less.
- Narrate with a connected walk: each story step after the first leaves from the step before (the studio refuses a
  disconnected story, and the build would drop it).

## Facts, sources and the review

- Every fact a reader sees has a source. `<id>.facts.json` holds `sources` (id, title, publisher as `by`, an https
  `url`, and `where` in it) and `facts` (id, the `claim` in plain words, the text it covers in `on`, and its
  `sources`). `on` names `summary`, `concept:<id>` (its label, description and slot caption), `rel:<edge id>` (its
  label and say) or `story:<id>`.
- check-templates fails a template unless every concept, relation, authored story and the summary is covered by a
  fact; every number in a text is stated in the claim of a fact that covers it (digits; the words zero to
  nineteen; the tens, alone or with a unit, such as "sixty" and "ninety-five"; "hundred" to "trillion" and their
  plurals; fractions such as "two-thirds"; and "single", "twice", "double" and "triple"; "one" alone and ordinals such
  as "second" are not counted); every fact has a source; and every source backs a fact.
- `facts.textSha256` pins the text the owner reviews: the gallery title in `index.json`, and every title, label,
  description, `say` and slot caption (`at=`, `slot=`) in the diagram, with the authored stories. The tours the engine
  adds (`tour_2` and on) are built from those labels and are not pinned, so a change to the tour planner does not send
  every template back. `topics` are not shown to readers, so they are not covered.
- A fact may carry a `note`: what the owner should look at closely (a source that may not say it all, or a
  plain-English choice). The sheet shows it under the fact, with the reader's own words the fact covers.
- `facts.factsSha256` pins the facts file the owner reviews: every claim, the text it covers, and every source. A
  fact's optional `note` (what to look at closely, shown on the sheet) is not pinned, and neither is formatting.
- Once a pin is set, check-templates fails if the text or the facts move from it, so a changed template goes back to
  the owner. The build prints both sha256s for each template.
- The owner reviews all 10 (fast track 1.5; no paid reviewer). Their sign-off sets `facts.status` to `reviewed`, with
  `reviewedBy` and `at`, keeping both pins. `check-templates --exit` requires all three on every template.
- A shape swap changes ids, not text, so it needs no new review.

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
