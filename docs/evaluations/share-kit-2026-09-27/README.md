# Share kit: post kit, branded card, embeds and oEmbed (27 September 2026)

Roadmap items G2.3 (post kit, LinkedIn carousel, README SVG) and G2.4 (preview card, `/e/{id}`, oEmbed).
Video export (MP4/GIF) is being built separately and is **not** part of this change.

## What shipped

| Piece | Where | Notes |
|---|---|---|
| Branded 1200 × 627 card | `lib/studio/card.ts` (`cardSvg`), rasterised by `rasterizeExact` in `lib/studio/raster.ts` | Brand mark and "Archie & Anie", a title up to 52 px, a component and flow count, and the diagram. Wide diagrams sit under the title; tall ones sit beside it, whichever layout draws them larger. The same PNG is the dialog preview, the "Copy image" payload and the `og:image` uploaded on publish. |
| Page head | `lib/studio/presentation.ts` | `og:site_name` and `twitter:description` were already present and are kept. Added `<link rel="alternate" type="application/json+oembed">` on `/s/{id}`. |
| Embed player `/e/{id}` | `app/e/[id]/route.ts`, `renderPresentation(…, { embed: true })` | Compact chrome: the title, "Open full view ↗", and a small "Made with Archie & Anie" link to `SITE_ORIGIN/?ref=embed`. No remix button and no social metadata; `noindex` and a canonical link. CSP: `default-src 'none'; script-src 'nonce-…'; style-src 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors *`. No `X-Frame-Options`. A removed share gets a small 404 page with a call to action. |
| Site-wide framing headers | `next.config.ts` | `X-Frame-Options: DENY` and `frame-ancestors 'none'` still apply to every path except `/e/…`. vinext rejects lookahead in header sources, so the exclusion is written as three disjoint patterns. `/s/{id}` still sends `frame-ancestors 'self'` and DENY. |
| oEmbed | `lib/studio/oembed.ts` (pure), `app/api/oembed/route.ts` | JSON oEmbed 1.0 with `type: "rich"` and an `<iframe src="…/e/{id}">`. Size: 800 × 418 by default, never above `maxwidth`/`maxheight`, 1200 × 627 maximum, at the card's aspect ratio. Only URLs of the form `SITE_ORIGIN/s/{id}` or `/e/{id}` are accepted (the request origin is used when `SITE_ORIGIN` is unset); anything else returns 404, a missing `url` 400, and `format=xml` 501. Per the spec, the thumbnail (`preview.png`, 1200 × 627) is only included when it fits the requested max size. CORS is open and responses are cacheable. The endpoint is not rate-limited, the same as `/s/{id}`; there is no per-IP limit on public GETs. |
| README animated SVG | `lib/studio/readme-svg.ts`, `app/s/[id]/animated.svg/route.ts` | Reuses `renderSvg(…, { animated: true })`, which animates with SMIL only, and adds a "Made with Archie & Anie" credit. `readmeSvgProblem` refuses script, foreignObject, event-handler attributes, non-local `href`/`url()` and `@import`. Served as `image/svg+xml` with CSP `default-src 'none'; style-src 'unsafe-inline'`, `Cache-Control: public, max-age=300, s-maxage=3600`, and CORP `cross-origin`. |
| LinkedIn carousel PDF | `carouselPages` in `lib/studio/card.ts`; `lib/studio/pdf.ts` | 1080 × 1350 pages: a title page, one page per tour step (zoomed to that step's two components with the rest dimmed, plus the label and narration), and an end page with the brand and link. `pdf.ts` is a ~60-line PDF 1.4 writer that embeds the canvas JPEGs as DCTDecode. It adds no dependency, so `THIRD_PARTY_NOTICES.md` is unchanged, and it is dynamically imported. |
| Post kit | `components/studio/share-dialog.tsx`, `share-kit.css`, `lib/studio/post-kit.ts` | Tabs for X, LinkedIn, README and Other. Each tab shows its asset, an editable caption built from `shareText` (the `@UnCorped` handle now appears only in X posts; prices and offer are unchanged), the link, Copy caption, Copy link, and Copy image (a `ClipboardItem` PNG, which falls back to a download). Each tab also has one explicit publish button whose label says it creates a public copy, for example "Publish public copy & open X ↗". After publishing, that button becomes the composer link: an X intent with text and url, or LinkedIn share-offsite. The removal-key flow is unchanged. |
| Funnel counts | `lib/studio/referrals.ts` | `kit-{open,caption,link,image,composer,pdf,svg,markdown,native}-{x,linkedin,other,readme}` joined the closed event list. The names are built from two fixed lists and use the existing text column, so no migration was needed. Only the event name is sent. |

### Where video plugs in

`ShareDialog` accepts `video?: VideoKitAction`, typed as `{ label, run(network, publicProject) }` and marked `VIDEO EXPORT HOOK` in the file. Until that prop is passed, every tab shows a disabled "Video · coming soon" button. Once the prop is passed from `diagram-studio.tsx`, the button becomes live in each network's kit.

## Numbers

| | Measured |
|---|---|
| Card PNG (example "Service architecture", dark) | 96 KB (the upload limit is about 675 KB) |
| Carousel PDF (the same diagram, 5 steps, 7 pages, JPEG q 0.86) | 572 KB |
| Animated SVG | 76 KB for "Service architecture"; 60.5 KB for the sample; the largest of the 19 bundled examples is 156 KB and the median is 110 KB |
| Worker bundle, gzip (`deploy-staging --dry-run`) | 2860.14 KiB before, 2870.64 KiB after (+10.5 KiB); the estimate moved from ~2.81 MB to ~2.82 MB of 3 MB. The PDF writer is its own 1.9 KiB lazy chunk. |

## Verification done

- **Node tests, `scripts/check-share-kit.ts` (12 groups):**
  - Card: the title and brand are present, hostile titles and labels are escaped, and long titles wrap and are cut.
  - Carousel: the page count equals steps + 2, including a diagram with no flow, and each step lights its own edge.
  - PDF: header, exact xref offsets, trailer and `startxref`, exact stream lengths, page count equal to steps + 2, and a UTF-16 title.
  - oEmbed: accepted and rejected URLs (another origin, http versus https, a lookalike host, userinfo, extra path, uppercase id, `javascript:`), sizes under every max combination, thumbnail rules, and an escaped title.
  - Animated SVG: no script or foreignObject, no external href or `url()`, animation present, and the detector catches each injected problem.
  - Captions: an X post fits within 280 characters, and the handle appears only on X.
  - Event vocabulary.
  - Page head and embed chrome.
- **Local Worker, `scripts/check-shares.ts` (13 groups, run against `npm run cf:local`):**
  - `/s/{id}` carries `frame-ancestors 'self'` and DENY, the oEmbed link, `og:site_name` and `twitter:description`.
  - `/e/{id}` returns 200 with no `X-Frame-Options`, a nonce script and `frame-ancestors *`, and no private evidence.
  - oEmbed returns 200, 404 for a foreign URL, and 501 for XML.
  - `animated.svg` has the right type, CSP and cache headers.
  - After removal, `/e`, `animated.svg` and oEmbed all return 404.
  - Test fix: in `wrangler dev`, the request after an early-rejected large upload gets a synthetic 503 ("worker restarted mid-request"). The test now retries exactly that response once. The Worker itself answers correctly.
- **Playwright on Chromium against the local Worker, at 1440 × 900 and 390 × 844, dark and light:**
  - Opened an example with "Make one like this", then opened Share and every tab.
  - Before publishing, Copy caption and Copy image worked; the clipboard held `image/png`.
  - The X publish button opened the popup and sent it to `x.com/intent/tweet?text=…&url=…`. The sandbox blocks x.com, so the popup showed an error page, but the navigation was requested correctly.
  - Copy link and Copy caption (with the link) worked. The carousel downloaded; pdf.js parsed it with `stopAtErrors` as 7 pages of 540 × 675 pt with one image each, and rendered every page correctly.
  - The README Markdown and SVG download worked, and the Video button is disabled.
  - No console errors. Every kit event returned 200 from `/api/events`.
- **Cross-origin embed:** a page served from `http://127.0.0.1:8798` framed `/e/{id}` at 800 × 418 and 390 wide.
  - The frame rendered and played; its clock advanced from 0.5 s to 3.0 s.
  - Its links open the full view and `?ref=embed` in a new tab.
  - A removed id shows the 404 page inside the frame.
  - The same page loaded `animated.svg` as an `<img>`. The SMIL animation runs in `<img>` mode: frames 2.5 s apart differ, and the step callouts appear.
- `tsc` is clean. ESLint shows 0 errors on the changed files; the 2 warnings are `<img>` for blob and data previews. That run also fixed an existing `set-state-in-effect` error in `share-dialog.tsx`.
- `check:engine`, `check-studio`, `check-story`, and the presentation, player and palette contracts all pass.

Screenshots: `dialog-desktop.jpg`, `dialog-phone.jpg`, `embed-cross-origin.jpg`, `card.jpg` and `carousel-pages.jpg`.

## Not verified yet, and the exact test after deploy

None of the following could be reached from the sandbox. Replace `$ORIGIN` with the deployed `SITE_ORIGIN` and `$ID` with a freshly published share.

1. **GitHub README rendering through camo (still to be confirmed).** What was checked here against GitHub's known constraints:
   - camo proxies `image/svg+xml`.
   - An SVG shown as an `<img>` runs SMIL and CSS animation but never scripts or external fetches.
   - The file has no script, no external reference, and only in-document `url(#…)`.
   - It is 60–160 KB, far under camo's size limit.

   To confirm on GitHub:
   - In a throwaway public repo, commit a README containing the snippet the kit copies, `[![Title]($ORIGIN/s/$ID/animated.svg)]($ORIGIN/s/$ID)`, and also commit the downloaded `.svg` referenced as `![x](./diagram.svg)`.
   - Open the repo page and confirm that both images animate (packets move, and step callouts fade in and out), that the image URL is `camo.githubusercontent.com/…`, and that clicking the hosted one opens `/s/$ID`.
   - Run `curl -sI $ORIGIN/s/$ID/animated.svg` and expect `200`, `content-type: image/svg+xml`, and the CSP above.
2. **X card:**
   - Paste `$ORIGIN/s/$ID` into a new X post and check that the preview shows the branded card with a readable title.
   - Use "Publish public copy & open X ↗" and check that the composer opens with the caption and link filled in.
3. **LinkedIn:**
   - Run Post Inspector (`linkedin.com/post-inspector`) on `$ORIGIN/s/$ID` and expect title, description and the 1200 × 627 image.
   - Create a post, choose "Add a document", upload the carousel PDF, and check that the pages swipe in order with the last page showing the link.
4. **oEmbed consumers:**
   - Run `curl "$ORIGIN/api/oembed?url=$ORIGIN/s/$ID&maxwidth=600"` and expect `200` with `width` 600.
   - Embed `$ORIGIN/s/$ID` in Notion (/embed), WordPress (the Embed block) and Ghost. Notion and Medium usually go through Iframely, which reads the discovery link. Confirm the player shows and plays inside their frame.
   - If a consumer refuses the frame, check its console for CSP or `X-Frame-Options` messages on `/e/$ID`.
5. **Cloudflare production headers:** confirm that the deployed `/e/$ID` has no `X-Frame-Options`, that `/s/$ID` and `/` still send `X-Frame-Options: DENY`, and that no zone-level Transform Rule adds its own framing headers.

## Known limits

- Card and carousel text uses system fonts: an SVG drawn through `<img>` cannot load web fonts. The Georgia wordmark falls back to a serif or sans face on machines without Georgia.
- The oEmbed thumbnail is omitted when a consumer asks for a box smaller than 1200 × 627, because the spec requires thumbnails to fit and the card has one size.
- "Copy image" falls back to downloading the PNG in browsers without image clipboard support (Firefox and older Safari).
- The embed player is the same story player as `/s/{id}`, so in short frames (under about 360 px tall) the details strip hides itself.
