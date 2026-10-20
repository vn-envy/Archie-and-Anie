# P2 build plan: Explain foundation

This is the architect's plan for Phase 2 of `scratchpad/plan/phase-plan.md` (lines 301-336). It was written on 17 Oct 2026
against `claude/kind-dijkstra-h8zoyu` at **8a68dbc** (the "base"), and revised the same day after two reviews. Section 12,
"Changes after review", lists every change. Nothing in the repo was changed to write it.

Each builder works in its own worktree, on its own branch `wip/p2-<ID>` cut from `claude/kind-dijkstra-h8zoyu`. The
integrator merges the branches back in waves (section 8). A builder who has not seen any of the earlier conversation
should be able to start from this file plus the files it names.

Paths below are repo-relative unless they start with `scratchpad/`, which means the planning session's scratchpad
(research probes and prototypes that are not in the repository; anything a builder needs from there is copied in by
the workstream that uses it).

---

## 0. Ground rules for every builder

- **Worktree.** Create it with
  `git -C <repo> worktree add -b wip/p2-<ID> <scratchpad>/wt-p2-<ID> claude/kind-dijkstra-h8zoyu`, then run
  `npm ci` there. Branch only after WS-0 has been merged (section 8).
- **No paid APIs.**
  - There is no Anthropic key in the environment. Every Claude path is built and tested against
    `scripts/anthropic-mock.ts`.
  - `OPENAI_API_KEY` exists, but Luna is reached only through the mocks in `scripts/switch-worker.ts` and
    `scripts/check-claude.ts`.
  - The live lesson eval (WS-F) and the staging smoke run only after the owner approves the spend (section 9).
- **Ownership.** Edit only the files your workstream owns (section 8.3). If you need a change in someone else's file,
  ask that workstream's owner, or the integrator, to make it.
- **History.** The integrator merges with `git merge --no-ff`, so commit order survives. This matters for the resolver
  freeze proof in WS-A.
- **Commit attribution.** Use the attribution lines this session gives.
- **Byte identity is the default.** Unless this plan names a change, every output for existing inputs must stay
  byte-identical. `scripts/check-render-golden.ts` (WS-0) is the referee. Never run its `--update` in P2.
- **The art seam.**
  - Never import `lib/architecture/isometry-data.json` or `lib/art/bundled.ts` directly.
  - Library art comes only from `artFor(id)` in `lib/art/source.ts`.
  - The default source (`lib/art/default.ts`) is pulled in by `lib/architecture/isometry-assets.ts`. That means every
    Node script, harness, client page and SSR page that renders keeps working with no import of its own, including
    scripts that do not exist yet.
  - Only the Worker's RSC build swaps the default for an empty module (WS-E, D7). New scripts need nothing.
- **The P1 sync point.** No P2 commit reaches `develop` before the P1 exit and the 4–6 Nov launch deploy freeze are
  over (section 8.5).
- **Phase dates.** The phase plan dates P2 to 5 Nov – 2 Dec. The user has asked to start now, which overlaps the P1
  hardening window. That is safe only because every P2 feature ships dark: `EXPLAIN` is unset (off) in production, and
  section 6 lists everything that stays byte-identical.

---

## 1. Scope (verbatim) and what is out

**Goal (phase-plan.md:303):** "Non-software topics render honestly, a lesson input exists, and the Isokit kit
foundation is in place, with existing diagrams byte-identical."

**Deliverables (phase-plan.md:305-322), verbatim:**

- **Honest rendering.**
  - "`lib/ir/compile.ts` uses `resolveIcon` in place of `resolveConcept`."
  - "Wider PERSON rules and new DOMAIN_CUES (health, civics, food service, media)."
  - "No catalogue subtitles and no 'COMPONENT ROLES' legend on non-software diagrams."
  - "Status chips (exact / needs-review / generic) with the shortlist."
- **Lesson input.** "Topic, script or outline. The drafted script becomes the numbered evidence. 1 credit, 2 Haiku
  calls. The 80-character minimum is lifted for lesson mode only, with neutral error copy."
- **Kit.**
  - "`lib/shapes/kit/isogen.ts`, a TypeScript port of isogen.js."
  - "Primitives P1–P9, with official mono tokens."
  - "`scripts/check-kit-golden.ts` added to check:engine."
- **ShapeSpec.** "`lib/shapes/spec.ts`, `compile.ts` and `validate.ts` (gates G0–G5 and G7); `cs_` content-addressed
  ids."
- **Render path.**
  - "`nodeArt()` across render, story, studio, card, share and video."
  - "Project v2 (v1 parses unchanged)."
  - "Artwork served per id from static assets or R2."
- **Trap set.** "The 77-concept set with prohibited picks; the held-out third frozen before tuning."

**Switch row (phase-plan.md:534):** "EXPLAIN (new) | off / staff / on | Lesson tab and route gated; projects
byte-identical; cs_ read path always on".

**Dependency (phase-plan.md:326), verbatim:** "The icon licence (LIC-5) written down before anything is published.
Per-id art serving."

**Exit criteria (phase-plan.md:328-336):**

1. 0 wrong-exact and 0 prohibited picks on the 77-concept set; 0 prohibited on the 66-case trap set.
2. The golden test reproduces ≥178 of 193 sourced icons byte-identically after canonicalisation.
3. The 6 spike shapes compile in all 6 states, pass G0–G5 and G7, and average ≤2.5 KB per state.
4. A `cs_` shape round-trips byte-stably through save, open, /s, /e, SVG, PNG, animated HTML and MP4.
5. The 20 saved projects render byte-identically with the flag off and on.
6. The water-cycle IR renders with 0 software-family icons or captions.
7. The topic "How a vaccine trains the immune system" gives a grounded diagram where every concept cites a script
   line. Lesson mean cost ≤$0.003.
8. Built-Worker startup time stays under 400 ms (limit 1 s) with no growth from art.

In addition, every phase exit requires the cumulative `check:switches` matrix to be green, plus
`check:switches:browser` on Chromium, WebKit and Firefox, plus the staging smoke (phase-plan.md:51 and :198). Section 5.1
names the harness for each.

**Not in P2:**
- Phase 3: Person v2, about 60 specs, G6/G8 and the motif registry, resolver indexing of specs, `kind`
  cycle/journey/timeline, `say=`/dwell 20 s, SRT, templates, user- or agent-authored specs.
- Phase 6: `depict`.
- Moving the client canvas and SSR off the bundled art. The canvas renders synchronously during React render, so it
  needs a preload gate; that is P3.
- Profile 2 or honest rendering for document and image generations (D2).
- New Domain values. They would change `COMPACT_SYSTEM`; see D2.
- Pricing changes.
- The ~5 Dec pricing review, which is an owner decision outside the build.

---

## 2. Decisions this plan makes

The phase plan names several terms it never defines. These decisions are binding for the builders. The owner can
overturn any of them (section 11); until then the builders follow them.

| # | Topic | Decision | Proven by |
|---|---|---|---|
| D1 | EXPLAIN values | `off` \| `staff` \| `on`.<br>- The value is trimmed and lower-cased, then matched against that allowlist.<br>- Anything else, including `beta`, `yes` and empty, reads as **off**. An unknown non-empty value is logged once per isolate (`{event:'explain_unknown_value',value}`).<br>- switch-matrix.md and check-switches.ts:442 list a `beta` value; it does not exist in P2.<br>- It is a config **var**, desired state (§8 of the phase plan), not a secret. deploy.mjs writes `vars` with `keep_vars` unset (check-switches.ts:142-146), so a dashboard edit is wiped by the next deploy. A Worker secret with that name would also stop the deploy (deploy-guard.mjs `secretGuard`, "a Worker secret has the name of a plain variable"). **Changing production's value is a `config/production.json` PR on the release train, never a dashboard or secret edit.** | check-explain.ts; R21-config |
| D1a | Who counts as staff | `staff` means `isAdmin(account, setting)` (lib/admin/auth.ts:9-13): the account email is in `ADMIN_EMAILS`, or its github_id is in `ADMIN_GITHUB_IDS`.<br>- **Every mode needs a signed-in account.** `explainFor(null)` is false even under `on`. This matches `/api/me`, which can only add the key in its signed-in branch (route.ts:19-28).<br>- The flag is resolved **on the server, per viewer**. The client only ever sees the resulting boolean: `/api/me` adds `explain:true` when the viewer may use the features, and **omits the key** otherwise, so off and staff-for-a-non-admin stay byte-identical. | R21-staff-user, R21-anon |
| D1b | Lesson body when the flag denies it | When `explainFor(viewer)` is false, the route ignores the `lesson` key entirely and behaves exactly as today.<br>- A body of `{lesson, requestId}` therefore gets today's 400 ("Add at least 80 characters describing your components and how they connect."), with 0 reservations and 0 model calls.<br>- When the mode is off it makes no extra D1 query.<br>- The phase plan's long switch text says "mode:'lesson' returns 404". We choose today's 400 because "off changes nothing" is the stronger rule, and a lesson-specific status would leak the flag. | R21-off |
| D2 | What "off changes nothing" covers | The new resolver behaviour is a **profile**: `resolveIcon(c, {profile:2})`. Profile 1, the default, keeps today's behaviour exactly (a fixture snapshot over every concept corpus in the repo, WS-A step 1).<br>Profile 2 runs only on:<br>- the Archie IR import, for explain viewers;<br>- lessons (draft and extraction);<br>- the resolver gates.<br>**Document and image generations stay on profile 1, for every viewer, and get no `rep` and no `subject` in P2.**<br>`DOMAINS` gets **no new values**: civics maps to `people`, food service to `business` and media to `business`, all through cues and aliases. So `COMPACT_SYSTEM` stays byte-identical, and a frozen sha256 now checks it. | check-resolver profile-1 snapshot; check-claude prompt hash; R21-doc-identical |
| D3 | Honest-rendering trigger | The trigger is data, not a heuristic and not the flag. **`Architecture.subject?: 'general'`** turns honest mode on:<br>- no catalogue subtitles, no ` · role` in tooltips, no legend group;<br>- neutral boundary, footer, card, video-card and caption words (`surfaceCopy`, section 3.11).<br>It is set only by `compileIr(...,{resolver:'domain'})` (through `subjectOf`), by the lesson route, or by an explicit IR statement `subject general`. **No render module may read EXPLAIN.**<br>Existing projects never carry `subject`, so they cannot change. That includes today's non-software v1 diagrams, which keep today's `!software` branch byte for byte; four extra golden fixtures guard that branch (WS-0). `check-render-markers.ts:36`, which says the science import keeps its legend, stays true, because that import is legacy. | check-render-golden; check-explain-render |
| D4 | Project v2 | A discriminated union on `version`. **The v1 arm is today's schema byte for byte.** v2 = v1 plus `architecture.subject`, `architecture.shapes`, `node.shape` and `node.rep`.<br>- `project(a)` emits v1 unless `needsV2(a)`. A project is never downgraded on save.<br>- **Opening and rendering v2 are always on**, whatever the flag. This is the "cs_ read path": studio upload, drafts, sign-in resume, remix and stored shares.<br>- **Publishing v2 is not always on** (D16).<br>- Unused shape keys are dropped on parse and pruned on every edit (D18).<br>- The studio writes v2 fields only for explain viewers. | check-studio, check-explain-render |
| D5 | ShapeSpec and cs_ id | `cs_` + the first 12 hex digits of `sha256(canonicalJson(spec))`, where `spec` is the stored object **as written**.<br>- The schema has **no defaults**, so the parsed spec deep-equals what was written, and nothing is injected before hashing.<br>- The spec's own `kit` field (the kit major it was authored for) is part of the hashed content.<br>- `KIT_MAJOR` is the newest major that new specs are written with. It is never an input to an id.<br>- `compileShape` dispatches on `spec.kit` through `COMPILERS`, and **every major ever shipped stays compilable**.<br>- `scripts/fixtures/shapes-golden.json` pins the compiled bytes of every registry id, retired ones included.<br>- So a kit change can add a major, but it can never change an existing id or its bytes.<br>- `canonicalJson`: keys sorted at every level, no whitespace, numbers with JS `String(n)`, arrays kept in order. It throws on non-finite numbers, `undefined` and non-plain objects.<br>- **Ids are computed only at build and test time, in Node** (`node:crypto`), by `scripts/build-shapes.ts`, and committed in `lib/shapes/registry-data.json`. No request path hashes anything. | check-shapes |
| D6 | nodeArt() | One resolver returns label, family, kind, group and the 6-state art for a node.<br>- Precedence: `node.shape` (when present in `a.shapes`, which D17 restricts to registry ids), then `node.icon`, then `node.kind`.<br>- For library ids its markup equals today's `isometryShape` byte for byte. | check-render-golden |
| D7 | Per-id art and the art seam | Library art comes from a **chain** of sources (`lib/art/source.ts`). `artFor(id)` asks each source in order, and throws `ArtMissing` only when none has the id. A source is added, never replaced.<br>**Node, client and SSR:** `lib/art/default.ts` (which imports `bundled.ts`) is imported by isometry-assets.ts, so they keep the bundled art with no per-file edit. This covers check scripts, the esbuild harness in check-share-publish.ts:19-30, and the studio.<br>**The Worker's RSC build** (the `rsc` environment, vite.config.ts:67, where every route handler lives):<br>- a Vite plugin resolves `lib/art/default.ts` to `lib/art/none.ts`, so the 14 MB RSC copy is gone;<br>- `env.ASSETS` serves `/art/<ART_VERSION>/<id>.json`, one file per icon holding its 6 states, at most 30 fetches per share;<br>- the loader adds its map **first** in the chain, and is a no-op when `ASSETS` is absent.<br>**SSR `/`** keeps today's copy in P2 (no growth); P3 moves it.<br>**`cs_` art is drawn at build time** (wave-2 amendment): `scripts/build-kit-art.ts` compiles every registry id, retired ones included, into `lib/architecture/kit-art.json`, and `nodeArt` reads it through `lib/architecture/kit-art.ts`. It is bundled once in each chunk that draws a diagram: the RSC shares chunk, the SSR render chunk and the client render chunk (5.1 KiB gzip for the 6 shapes). No runtime bundle holds the shape compiler, and no request compiles. `npm run build:shapes` redraws the file (`postbuild:shapes`), and check-explain-render fails when it is stale or differs from the compiler or `shapes-golden.json`. P3, which adds user- and agent-authored specs, decides again how those are drawn on the Worker. | check-startup, gate (j) for kit art; check:switches share rows; check-explain-render |
| D8 | The 77-concept set | **List A** (`scratchpad/design/generative-shapes/coverage.ts`, 10 examples, 77 concepts with descriptions, roles and domains) is canonical. It holds 7 of the 8 named prohibited picks.<br>- The 3 picks that appear only in list B (`creators-educators/coverage.ts`: "Content ID check"→probe, "Viewer watch history"→wearable, "President signs or vetoes"→conversion) are added as `split:'extra'` cases. They are gated at 0 prohibited and not counted in the 77.<br>- **Prohibited** = the chosen icon is in `prohibit`, at any status.<br>- **Wrong-exact** = `status==='exact'` and the icon is not in `accept`. The pseudo-id `generic` in `accept` means a generic result is acceptable.<br>- **Held-out** = every case whose 1-based index in file order is divisible by 3 (25 held-out, 52 dev).<br>- **The owner reviews the lists before the freeze**, and the freeze protocol follows (D15). | check-resolver |
| D9 | Golden (exit 2) | An icon counts as reproduced only if **all 12 variants** match: 6 states × clean/animated.<br>- Reference: `lib/architecture/isometry-data.json`.<br>- Canonicalisation, applied to both sides: (1) the `strip()` of `scripts/build-isometry-library.mjs:6`; (2) collapse empty `<path\|ellipse\|circle …></tag>` to `<tag …/>`. Nothing else: no whitespace or number normalisation.<br>- Baseline: 178/193, which is also the ceiling (zero slack).<br>- A second gate requires port output == isogen.js output for **193/193 × 12**. | check-kit-golden |
| D10 | Exit 3 measure | "Per state" = the byte length of each compiled **clean** entry. That is the inner `<g>…</g>`, the same basis as isometry-data.json entries.<br>- The mean is taken over 6 shapes × 6 states (36 values) and must be ≤ **2,500 B**; any single value may be at most 4,000 B.<br>- Animated sizes are reported, not gated.<br>- "6 states" = light, dark, light-active, dark-active, mono-light, mono-dark.<br>- Gate constants: section 4, WS-C. | check-shapes |
| D11 | Exit 4, "byte-stable" per surface | **Save** = the downloaded `.archie.json` equals `JSON.stringify(p,null,2)` and re-parses deepEqual.<br>**Open** = the canvas SVG is identical before and after reopening.<br>**SVG** = two exports are identical and equal Node `renderSvg` with the same options.<br>**PNG** = two exports in the same engine are identical.<br>**Animated HTML** = equals Node `renderPresentation` for the same project.<br>**/s and /e** = the stored `r1/page.html` and `r1/embed.html` equal Node `renderPresentation`, and a forced redraw equals Node for the new origin.<br>**MP4** = identical FNV-1a hashes of every pre-encode frame across two exports, plus a byte-identical GIF. The MP4 container bytes are known not to be stable: `docs/evaluations/video-export-2026-09-27/README.md:57-65` records "VP9 encoder output varies between runs". | check-explain-render, R21-cs-read, check-shapes-browser |
| D12 | Exit 6 terms | **Software-family icon** = any icon in the groups architecture, frontend, ai, training, agentic and cognition. This is the `SOFTWARE` set at render.ts:10, and it includes `external` and `service`.<br>**Software caption** means any of:<br>- a node subtitle, i.e. `<text class="aa-mono">` inside a `data-node` group;<br>- a ` · <role>` tooltip suffix;<br>- `COMPONENT ROLES`;<br>- the word `Architecture` on any surface: boundary tooltip (render.ts:306), renderHtml footer (:342), card kicker, footer and fallback title (card.ts:63, :102, :119), video title-card kicker "ARCHITECTURE, ANIMATED" (video-export.ts:112), video end line "Animate your own architecture" (:118), share-caption fallback "Architecture diagram" (post-kit.ts:7), embed iframe title "Architecture animation" (diagram-studio.tsx:154);<br>- the 8 kind role labels (`FRONTEND`, `COMPUTE`, `DATABASE`, `MESSAGING`, `STORAGE`, `EXTERNAL`, `BUILD / CI/CD`, `SECURITY`);<br>- any uppercase catalogue label of a software-family icon.<br>**The water-cycle IR** = the 6 concepts and 7 transfer relations of `scratchpad/design/creators-educators/cycle.ts:5-19`, committed as `scripts/fixtures/ir/water-cycle.ir`. | check-ir, check-explain-render |
| D13 | Lesson API | Lessons are a third input on **POST /api/generate**, alongside document and image: `{lesson:{kind:'topic'\|'outline'\|'script',text}, requestId}`. Each lesson costs 1 credit.<br>- `topic` and `outline` take 2 calls (draft, then compact extraction).<br>- `script` takes 1 call: the user's own text is the evidence, after deterministic normalisation.<br>- **The extraction chain is compact-only, with profile 2 at every step, and never reaches the full-graph (`legacy`) path or TypeSafe:**<br>&nbsp;&nbsp;- Claude leads: Claude compact, then its repair or rescue, then Luna compact as the one fallback.<br>&nbsp;&nbsp;- Luna leads (`MODEL_PROVIDER=luna`, which is production today, `FORCE_LUNA`, a missing key, or a paused Claude): Luna compact and its own repair, with **no** fallback. An invalid answer fails as `invalid` and releases the credit.<br>- An allowed viewer sending `lesson` together with `document` or `image` gets a 400 before anything is reserved.<br>- The draft's cost is counted in `result.usage.costUsd` and in every `recordJob`, failures included.<br>- The whole existing gate stack (pause, Turnstile, pools, fair use, replay, budget, refund) applies unchanged. | R21 rows, check-claude |
| D14 | Exit 8 measure | (a) `wrangler check startup` non-idle CPU must be under 400 ms.<br>(b) The Cloudflare-reported "Worker Startup Time" on a staging deploy must be under 400 ms; deploy.mjs fails the job otherwise.<br>(c) **Art bytes**, found by a marker scan (not chunk size), in `dist/server` must be ≤ base. **"No growth from art"** is this check. The client home-page graph is checked the same way. Here, and in (d) and (e), "art" means library art, the isometry-data.json entries (wave-2 amendment).<br>(d) No route chunk for `/s`, `/e`, `/api/events`, `/api/oembed`, `/api/shares`, `/api/admin/shares`, `/api/generate` or `/api/me` imports library art, and the RSC output holds no library art at all.<br>(c, d) Kit art (wave-2 amendment): the registry's drawn art in `lib/architecture/kit-art.json` is not art in the sense of (c) and (d). It sits in exactly the chunks that draw, one copy each in the RSC shares chunk, the SSR render chunk and the client render chunk, and its bytes count as code under (e). check-startup gate (j) reports it, and fails when any chunk holds it twice or when any chunk in `dist/server` or `dist/client` holds the shape compiler (`lib/shapes/compile.ts`).<br>(e) Non-art code growth is measured as total gzip minus art gzip, on both sides: Worker ≤ +60 KiB, client ≤ +40 KiB.<br>(h) `dist/client/art/<ART_VERSION>/` holds exactly 385 files, each byte-equal to its isometry-data.json entry. | check-startup |
| D15 | Held-out protocol (77) | 0. Write `founder77.json` from the concept text and the 385-entry catalogue only, never from resolver output, and send the owner the review sheet. The owner checks every `prohibit` list and every `accept` list that allows an exact match (D8). If the owner has not answered within 2 working days, the integrator reviews instead, the freeze goes ahead, and the owner's review becomes a precondition of declaring exit 1 met. **Done:** the founder reviewed `founder77.html` and approved the lists as is before the freeze (chat, 19 Oct 2026), so the fallback was not used (section 12, "Founder sign-offs, 19 Oct 2026").<br>1. Commit `founder77.json`, plus a baseline run of both profiles. Commit message: "Freeze the founder set before tuning". It names the reviewer.<br>2. Tune on dev only. check-resolver prints held-out results as aggregates only, unless run with `--reveal-heldout`. If the owner later amends a list, the change lands as a separate "Amend the founder set" commit before step 3.<br>3. Score the held-out third once, in a commit titled "Score the founder held-out third once", and record the result in docs/evaluations.<br>4. If that score is not 0/0, fixes may only be **general rules** that also keep the 66 traps at 0. The first score stays in the README, and the owner decides whether exit 1 is met. **Done:** the score was 1 prohibited (f03) and 0 wrong-exact. The founder decided on 19 Oct 2026, decision (A): exit 1 passes with that first score frozen as the held-out floor, which may never get worse; the general water rule moves to P3, measured on a fresh held-out set; the held-out third is not re-scored for tuning (section 12, "Founder exit-1 decisions and the WS-A merge"). | git history, README |
| D16 | Publishing v2 (the LIC-5 and public-surface rule) | **POST /api/shares accepts a version-2 project only from a signed-in viewer for whom `explainFor` is true.** Everyone else gets today's exact response, 400 "This diagram is not a valid studio project." (shares.ts:65).<br>- With the mode off, the check reads the raw `body.project.version` before parsing, so it costs no D1 query and no parse.<br>- **Stored** v2 shares keep serving /s, /e, the README and `project.json` after the flag goes back to off. This is the read path.<br>- So in production, where `EXPLAIN` stays unset through P2, nobody can publish a kit-derived shape before LIC-5 is written down. That satisfies phase-plan.md:326.<br>- LIC-5 itself is a blocking owner input (section 9) for any cs_ share on any environment, and for any production EXPLAIN value other than off.<br>- A non-explain viewer who remixes a v2 share can open and export it, but cannot republish it in P2 (open question 13). | R21-cs-publish-refused; check-share-publish |
| D17 | Shapes are registry-only in P2 | A v2 project may carry only **registry specs**: for every key, `canonicalJson(a.shapes[k]) === canonicalJson(KIT_SHAPES[k])`.<br>- The registry (`lib/shapes/registry-data.json`, generated from `assets/shapes/**`) is **append-only**. Changing a shape adds a new id. The old spec moves to `assets/shapes/retired/` and stays parseable and renderable, hidden from the picker.<br>- Consequences:<br>&nbsp;&nbsp;- parsing does no hashing, no compiling and no `validateShape` (gates run at build and test time on the registry);<br>&nbsp;&nbsp;- the Worker never compiles an attacker-supplied spec;<br>&nbsp;&nbsp;- the compile cache can hold only registry ids (no cache poisoning);<br>&nbsp;&nbsp;- a v2 file holds at most `MAX_SHAPES = 12` keys, and `SHARE_LIMITS.shapes = 12`.<br>- P3 (user- and agent-authored specs) replaces this rule, and must add a Worker CPU gate when it does. | check-shapes, check-share-render CPU rows |
| D18 | Shape pruning | `pruneShapes(a)` drops every `shapes` key that no `node.shape` names, and **deletes the `shapes` key when nothing is left**. Without that, a v1 architecture would gain `shapes:{}` and fail v1's strict schema.<br>It runs:<br>- inside `cleanGraph` (project.ts:41), so it covers `project()` and `removeItem`;<br>- in the studio after any change of a node's shape or icon;<br>- in `parseProject` for v2, which **drops** unused keys instead of rejecting them.<br>`parseProject` still rejects a key not in the registry, a spec that differs from the registry, and a `node.shape` with no key. | check-studio deletion cases; check-explain-render |

---

## 3. Interfaces between workstreams (WS-0 lands these signatures)

### 3.1 Types (`lib/shapes/types.ts`, new, WS-0)

```ts
export const KIT_MAJORS = [1] as const;          // every major COMPILERS can still draw; append-only
export type KitMajor = (typeof KIT_MAJORS)[number];
export const KIT_MAJOR: KitMajor = 1;            // the newest major; new specs are written with it; never hashed on its own
export const CS_ID = /^cs_[0-9a-f]{12}$/;
export type CsId = `cs_${string}`;
export type Family = 'blue'|'violet'|'teal'|'amber';
export const ART_STATES = ['light','dark','light-active','dark-active','mono-light','mono-dark'] as const;
export type ArtState = (typeof ART_STATES)[number];
export type ArtEntry = {clean:string; animated:string};        // same shape as an isometry-data.json state entry
export type IconArt  = Record<ArtState, ArtEntry>;
/** Narrowed by lib/shapes/spec.ts (WS-C). Everything outside `parts` is fixed now. No field has a default. */
export type ShapePart = {p:string; id?:string; [k:string]:unknown};
export type ShapeSpec = {
  kit: KitMajor;                                           // hashed with the rest (D5)
  label: string; family: Family;
  accents?: Partial<Record<'hot'|'go'|'gold', string>>;   // value = a closed reason, see G3
  parts: ShapePart[];
  motion?: {part:string; verb:string; amount?:number};
  size?: number;                                           // absent = the compiler for `kit` fits to 100; never written in
};
export type ShapeIssue = {gate:'G0'|'G1'|'G2'|'G3'|'G4'|'G5'|'G7'; state?:ArtState; part?:string; message:string};
export class ShapeError extends Error { constructor(message:string, readonly issues:ShapeIssue[]=[]) }
```

### 3.2 Model additions (`lib/architecture/model.ts`, type-only in WS-0; no validator change)

```ts
// lib/architecture/rep.ts (new, WS-0)
export type IconStatus = 'exact'|'needs-review'|'generic';     // identical union to resolve-icon.ts:18
export type IconRep = {status:IconStatus; candidates:IconId[] /* ≤4, resolver order */; domain:string|null};

export type Node = {id;label;kind;icon?:IconId;description;evidence; shape?:CsId; rep?:IconRep};
export type Architecture = {title;summary;nodes;edges;boundaries;flows;notes;
                            shapes?:Record<CsId,ShapeSpec>; subject?:'general'};
```

`rep` is named so that it does not collide with `IrConcept.status`, which is a ClaimStatus (lib/ir/model.ts:18). `rep`
is editor metadata: it is never rendered, it is dropped by `publicProject`, and it is not written to IR text.

### 3.3 Shapes API

WS-0 implements the parse-path pieces in full over an **empty** registry. They are small, and making them real means
nothing on the parse path is ever "not implemented". WS-C implements the compiler, the gates and the registry data.

```ts
// lib/shapes/id.ts (WS-0, final)
export function canonicalJson(v:unknown):string;
export function csIdOf(canonical:string, sha256Hex:(s:string)=>string):CsId;   // 'cs_'+sha256Hex(canonical).slice(0,12)
// scripts/lib/shape-hash.ts (WS-C, Node only)
export const nodeSha256 = (s:string) => createHash('sha256').update(s,'utf8').digest('hex');
// lib/shapes/registry.ts (WS-0 final logic; WS-C fills lib/shapes/registry-data.json)
//   registry-data.json = {names:{[name]:CsId}, specs:{[CsId]:ShapeSpec}, retired:CsId[]}  — starts as {names:{},specs:{},retired:[]}
export const KIT_SHAPES: Readonly<Record<CsId,ShapeSpec>>;   // every spec ever shipped, retired included
export const KIT_SHAPE_NAMES: Readonly<Record<string,CsId>>; // current, non-retired names → ids (picker, IR authors)
export const MAX_SHAPES = 12;
export function shapeById(id:string):ShapeSpec|undefined;
export function shapeByName(name:string):{id:CsId;spec:ShapeSpec}|undefined;
export function assertShapes(a:Pick<Architecture,'nodes'|'shapes'>):void;
//   throws ShapeError unless: ≤ MAX_SHAPES keys; every key is in KIT_SHAPES and canonicalJson(a.shapes[k]) ===
//   canonicalJson(KIT_SHAPES[k]); every node.shape is a key of a.shapes. No hashing, compiling or validateShape.
//   A no-op when a has no `shapes` and no node.shape.
// lib/shapes/prune.ts (WS-0, final)
export function pruneShapes<A extends Pick<Architecture,'nodes'|'shapes'>>(a:A):A;
//   returns `a` itself when it has no `shapes` key; otherwise a copy whose `shapes` holds only keys some node.shape
//   names, with the `shapes` key deleted when none is left (D18)
// lib/shapes/spec.ts (WS-C; WS-0 stub throws)
export const shapeSpecSchema: z.ZodType<ShapeSpec>;          // strict, closed vocabularies (G0), no .default() anywhere
export function parseShapeSpec(v:unknown):ShapeSpec;         // returns a value deep-equal to v, or throws ShapeError
// lib/shapes/compile.ts (WS-C; WS-0 stub throws)
export const COMPILERS: {[K in KitMajor]: (spec:ShapeSpec)=>IconArt};
export function compileShape(spec:ShapeSpec):IconArt;        // COMPILERS[spec.kit]; pure, deterministic; cost as in WS-C's Cost
export function shapeArt(id:CsId):IconArt;                   // registry ids only; module Map cache; throws ShapeError on others
// lib/shapes/validate.ts (WS-C; WS-0 stub throws) — build and test time only; no request path calls it
export function validateShape(spec:ShapeSpec, art?:IconArt):ShapeIssue[];   // [] = passes G0–G5 and G7
```

### 3.4 Art seam (`lib/art/*`)

```ts
// lib/art/source.ts (WS-0, final)
export interface ArtSource { get(id:IconId):IconArt|undefined }
export function addArtSource(s:ArtSource, at:'first'|'last'='last'):void;  // a chain; adding the same object twice is a no-op
export function artFor(id:IconId):IconArt;                   // the first source that has id; else throws ArtMissing
export class ArtMissing extends Error { readonly id:IconId }
export function mapSource(m:Map<IconId,IconArt>):ArtSource;
export function artIdsOf(a:Architecture):IconId[];           // sorted distinct nodeIcon(n) of every node not drawn from a
                                                             // registry shape (D6 precedence)
// lib/art/bundled.ts (WS-0): import artwork from '../architecture/isometry-data.json'; addArtSource({get:id=>artwork[id]},'last');
// lib/art/default.ts (WS-0): import './bundled.ts';   — the only module the RSC build swaps (D7)
// lib/art/none.ts    (WS-E): export {};
// lib/art/version.ts (WS-E): export const ART_VERSION = '<12 hex of sha256(isometry-data.json bytes)>';
// lib/art/worker.ts  (WS-E)
export async function loadArtFromAssets(ids:IconId[], assets:Fetcher|undefined):Promise<void>;
//   a no-op when assets is undefined; otherwise fetches /art/${ART_VERSION}/${id}.json in parallel for ids not yet in
//   its module Map (≤30 per share; never evicts; worst case all 385 ≈ 13 MB), and the first time it runs it adds
//   mapSource(thatMap) 'first'
export async function withArt<T>(ids:IconId[], assets:Fetcher|undefined, draw:()=>T|Promise<T>):Promise<T>;
//   loadArtFromAssets, then draw; on ArtMissing it loads that id and retries, at most twice, logging
//   {event:'art_missing_retry',id}
// build/art-env-plugin.ts (WS-E)
export function artEnvPlugin(o?:{without?:string[]}):Plugin;   // default without:['rsc']
//   resolveId: when this.environment.name is listed and the import resolves to lib/art/default.ts, resolve it to lib/art/none.ts
```

WS-0 changes `lib/architecture/isometry-assets.ts` on three lines only:
- line 1: `import artwork from './isometry-data.json'` becomes `import '../art/default.ts';`;
- line 7: the cast `as keyof (typeof artwork)[IconId]` becomes `as ArtState`;
- line 8: `artwork[id][state]` becomes `artFor(id)[state]`.

The output is identical, and render-golden proves it.

### 3.5 nodeArt (`lib/architecture/node-art.ts`, WS-D)

```ts
export type CatalogFamily = 'interface'|'compute'|'data'|'operations';     // icon-catalog's family keys
export type NodeArt = {
  key: IconId|CsId; source:'library'|'shape'; label:string;   // catalog label, or spec.label
  family: CatalogFamily;                                      // spec.family maps blue→interface, violet→compute,
  group: string|null; kind: Kind;                             //   teal→data, amber→operations (as icon-catalog.ts does)
  art(): IconArt;                                             // library: artFor(id); shape: kitArt(id) (wave-2 amendment)
};
export function nodeArt(n:Node, a:Pick<Architecture,'shapes'>):NodeArt;
export function artMarkup(art:NodeArt, o:{dark:boolean;active?:boolean;animated?:boolean;speed?:number;mono?:boolean}):string;
//   the state key and wrapper are exactly isometry-assets.ts:7-12 (speed regex, reduced-motion <style>, loop/still groups)
export function artDataUri(art:NodeArt, palette:ComponentPalette):string;
//   'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns=… viewBox="-65 -65 130 130">'+clean+'</svg>')
export function componentColorsOf(family:CatalogFamily, palette:ComponentPalette):ReturnType<typeof componentColors>;
```

`isometryShape`, `iconShape` and `componentColors(icon,palette)` stay as wrappers over these, so existing callers are
unchanged.

Wave-2 amendment: a shape's `art()` is `kitArt(id)` from `lib/architecture/kit-art.ts`, which reads the registry art
drawn at build time into `lib/architecture/kit-art.json` (D7). For every registry id, retired ones included, it equals
`shapeArt(id)`: check-explain-render compares it with the compiler and with `shapes-golden.json`. Like `shapeArt`, it
throws ShapeError for any other id. `shapeArt` and the compiler remain for build and test time, and no runtime bundle
imports them.

### 3.6 Project v2 (`lib/studio/project.ts`, WS-D)

```ts
export type ProjectV1 = { /* today's Project, verbatim (project.ts:8) */ version:1; ... };
export type ProjectV2 = Omit<ProjectV1,'version'> & {version:2};
export type Project   = ProjectV1 | ProjectV2;
export function needsV2(a:Architecture):boolean;   // subject || shapes non-empty || any node.shape || any node.rep
export function project(a:Architecture, pageTheme?:'light'|'dark'):Project;   // version = needsV2(a)?2:1
export function withV2(p:Project):ProjectV2;      // used by the studio when it adds a v2 field
export function parseProject(text:string):Project;
//   z.discriminatedUnion('version',[v1Schema /* today, unchanged */, v2Schema]); every check at project.ts:23-37 runs
//   for both versions; v2 additionally runs pruneShapes then assertShapes (D17, D18)
export function cleanGraph(a:Architecture):Architecture;   // today's body, plus pruneShapes (D18); unchanged for v1 input
```

The v2 additions to the schema, all `.strict()`:
- Graph: `subject: z.literal('general').optional()` and
  `shapes: z.record(z.string().regex(CS_ID), z.unknown()).optional()`. The record values are then checked by
  `assertShapes`.
- Node:
  - `shape: z.string().regex(CS_ID).optional()`;
  - `rep: z.object({status:z.enum(['exact','needs-review','generic']), candidates:z.array(z.enum(iconIds)).max(4), domain:z.string().max(20).nullable()}).strict().optional()`.
- The `dwell` maximum stays 7. Raising it to 20 is P3.

`publicProject` (presentation.ts, about line 87) keeps `subject`, `shapes` and `node.shape`, drops `node.rep`, and
returns version `needsV2(a)?2:1`.

### 3.7 IR and resolver (WS-A)

```ts
// lib/ir/resolve-icon.ts
export type ResolverProfile = 1|2;
export function resolveIcon(c:ConceptInput, opts?:{profile?:ResolverProfile}):IconResolution; // default 1 = today
// lib/ir/explain.ts (new)
export function repOf(r:Pick<IconResolution,'status'|'candidates'|'domain'>):IconRep;   // candidates → ids, ≤4
export function subjectOf(a:Architecture, domains:(string|null|undefined)[]):'general'|undefined;
//   'general' iff: no node has a software-family icon (isSoftwareIcon), no label matches SOFTWARE_WORDS, at least one
//   domain is known, and no known domain is software or ai. A null or undefined domain is unknown and counts for
//   nothing. Computed after explicit icon= options.
export function finishExplain(a:Architecture, reports:{id:string;status:IconStatus;candidates:{icon:IconId}[];domain?:string|null}[]):Architecture;
//   writes node.rep from the reports and sets a.subject = subjectOf(...); pure
// lib/ir/model.ts
export const IR_VERSIONS = [1,2] as const; export const IR_VERSION = 1;   // :7; IR_VERSION stays what emptyIr writes
export type IrDocument = {version:1|2; ...; subject?:'general'|'software'};  // :23
export type IrConcept  = {...; shape?:CsId};
// lib/ir/compile.ts  (compile.ts:15-16; :16 accepts 1|2)
compileIr(ir, opts:{tours?;resolveIcons?;hints?; resolver?:'legacy'|'domain'} = {})
  : {architecture; warnings; icons?:IconReport[]}        // icons only for resolver 'domain'
// lib/import/index.ts (index.ts:22)
importSource(text, filename = '', opts:{resolver?:'legacy'|'domain'} = {}):ImportResult   // honoured for Archie IR only
```

`lib/architecture/software.ts` (new, WS-0) holds the single definition of the software family. It exports
`SOFTWARE_GROUPS`, `isSoftwareIcon(id)`, `SOFTWARE_WORDS` and `isSoftwareDiagram(a)`, moved verbatim from
render.ts:10-11 and :283. render.ts imports them; WS-A and WS-D import them too.

### 3.8 EXPLAIN (`lib/explain/flag.ts`, WS-0, final)

```ts
export type ExplainMode = 'off'|'staff'|'on';
export function explainMode(setting:(k:string)=>string):ExplainMode;          // D1
export function explainFor(account:Pick<Account,'email'|'github_id'>|null|undefined, setting:(k:string)=>string):boolean;
//   = !!account && (mode==='on' || (mode==='staff' && isAdmin(account,setting)))
```

`components/marketing/account-dialog.tsx` changes its `Me` type (lines 10-12) to add `explain?: true` (WS-0).

### 3.9 Lesson (WS-F)

```ts
// request:  POST /api/generate  {lesson:{kind:'topic'|'outline'|'script', text:string}, requestId:string}
// result (added for lessons only): lesson:{kind, drafted:boolean, script:string}   // the evidence document
// lib/architecture/lesson-prompt.ts (new) — a pure constant, imported by claude.ts and lesson.ts (no import cycle)
export const LESSON_SYSTEM:string;   // ≥3,200 characters; its first line is the marker "ARCHIE LESSON DRAFT v1",
                                     // which the Luna mocks key on
// lib/architecture/lesson.ts (new)
export type LessonKind = 'topic'|'outline'|'script'; export type LessonInput = {kind:LessonKind; text:string};
export const LESSON_LIMITS = {topicMinWords:3, topicMaxChars:300, textMinChars:80, textMinLines:3,
                              outlineMaxChars:8000, scriptMaxChars:80000};
export const LESSON_COPY = {
  short:'Add a topic of at least three words, or paste an outline or script.',
  shortText:'Add an outline or script of at least three lines.',
  long:'Use a lesson under 80,000 characters.',
  both:'Send a lesson, a document or a picture, one at a time.',
  unusable:'That lesson could not be turned into a diagram. Try a more specific topic.'};
export function parseLessonBody(v:unknown):LessonInput;      // throws HttpError(400, LESSON_COPY.*) before any reservation
export function lessonDocument(raw:string, i:LessonInput, usage?:Usage):string;  // UnusableInput(LESSON_COPY.unusable, usage)
                                                             // when <3 lines or <80 characters after normalising
export function scriptDocument(text:string):string;          // kind 'script': deterministic, no model, no UnusableInput
                                                             // (parseLessonBody already enforced ≥3 lines and ≥80 chars)
export async function draftLessonViaLuna(i:LessonInput, keys:Keys, signal:AbortSignal, budget?:SpendBudget):Promise<{document:string;usage:Usage}>;
export async function draftWithFallback(i:LessonInput, keys:Keys, signal:AbortSignal, budget:SpendBudget|undefined, claude:ClaudeConfig|null)
  :Promise<{document:string; usage:Usage; primaryUsage?:Usage}>;   // mirrors transcribeWithFallback (provider.ts:87-98):
  // ProviderUnavailable falls back to Luna once; UnusableInput does not fall back. Each draft function runs
  // lessonDocument itself, so an unusable draft throws UnusableInput carrying its own usage, exactly as
  // transcriptDocument does inside the vision path (transcribe.ts:59-66).
// lib/architecture/claude.ts — next to transcribeImageViaClaude (:216), so unavailable() (:137) and finished() (:154)
// stay module-private
export async function draftLessonViaClaude(i:LessonInput, config:ClaudeConfig, signal:AbortSignal, budget?:SpendBudget):Promise<{document:string;usage:Usage}>;
export async function generateCompactViaClaude(document, config, signal?, budget?, emit?, rescueUsd?, opts:{iconProfile?:ResolverProfile}={}); // :204
// lib/architecture/provider.ts
export type Extract=(document,keys,signal,budget?,emit?,opts?:{iconProfile?:ResolverProfile})=>Promise<...>;  // :28
export const compact:Extract=(d,k,s,b,emit,o)=>generateCompact(d,k,s,b,emit,undefined,undefined,o);          // :30
export const viaClaude=(config,rescueUsd?):Extract=>(d,_k,s,b,emit,o)=>generateCompactViaClaude(d,config,s,b,emit,rescueUsd,o); // :32
// legacy (:31) ignores opts
ExtractorOptions += {iconProfile?:ResolverProfile; compactOnly?:boolean};                                    // :29
export function generateLessonWithFallback(document:string, keys:Keys, signal:AbortSignal, budget:SpendBudget|undefined,
  opts:{emit?;claude?:ClaudeConfig|null;rescueUsd?:number})
  = generateWithFallback(document, keys, signal, undefined, budget, {...opts, extractor:'compact', compactOnly:true, iconProfile:2});
// lib/architecture/generate-compact.ts
generateCompact(document, keys, signal?, budget?, emit?, model?, rescue?, opts:{iconProfile?:ResolverProfile}={});  // :115
// acceptLine (:53) passes {profile} to resolveIcon (:69); IconReport (:47) gains `domain` ONLY under profile 2
```

What `compactOnly` changes inside `generateWithFallback` (provider.ts:40-69):
- Let `compactP = (d,k,s,b,e) => compact(d,k,s,b,e,{iconProfile})`.
- **Claude present:** `{primary: viaClaude(claude,rescueUsd) called with {iconProfile}, fallback: compactP}`. The
  rescue-declined branch (:60) uses `compactP`, and the fallback call (:64) passes `{iconProfile}`.
- **Claude absent or paused:** `{primary: compactP, fallback: null}`. A failure after the primary rethrows with `lead`,
  as the `!primaryUsage` branch does today.
- `names` never contains `luna-typesafe`.
- Without `compactOnly`, every line behaves exactly as today. check-claude and the R-rows prove it.

### 3.10 Studio props (WS-0)

`DiagramStudio` (diagram-studio.tsx:38) gains one prop, `explain?: boolean`, which defaults to false and is unused in
WS-0. `studio-tab.tsx:207` passes `explain={!!me?.explain}`. WS-D reads the prop for the chips, the shortlist and the
kit-shapes picker. Neither D nor F touches that call site again.

### 3.11 Surface copy (`lib/studio/copy.ts`, WS-D)

```ts
export type SurfaceCopy = {cardKicker:string; cardFooter:string; cardFallbackTitle:string; videoKicker:string;
  videoEndLine:string; shareFallbackTitle:string; boundary:string; nestedBoundary:string; footerFallback:string;
  embedTitle:string};
export function surfaceCopy(subject?:'general'):SurfaceCopy;
// undefined → today's literals byte for byte:
//   'ARCHITECTURE WALKTHROUGH', 'Architecture diagrams that tell the story', 'Architecture diagram', 'ARCHITECTURE, ANIMATED',
//   'Animate your own architecture', 'Architecture diagram', 'Architecture boundary', <today's nested text>, 'Architecture overview',
//   'Architecture animation'
// 'general' → 'HOW IT WORKS', 'Animated diagrams that tell the story', 'Diagram', 'ANIMATED, STEP BY STEP',
//   'Animate your own diagram', 'Diagram', 'Group', 'Nested group', 'Overview', 'Diagram animation'
```

render.ts (:306, :342), card.ts (:63, :102, :119), video-export.ts (:112, :118), post-kit.ts (:7, through a `subject`
argument that share-dialog passes) and diagram-studio.tsx (:154) take their strings from `surfaceCopy`. The literals
appear nowhere else, and a grep in check-explain-render enforces that.

---

## 4. Workstreams

There are seven: a 1-day contracts stream, then six that run in parallel. Each lists its files, what it must build,
its tests, and when it is done.

### WS-0 Contracts and baselines (S, 1 day). Branch `wip/p2-0-contracts`

**Add:**
- `lib/shapes/types.ts` (section 3.1).
- `lib/shapes/id.ts`, `prune.ts` and `registry.ts` (final logic), plus `lib/shapes/registry-data.json` (empty
  registry).
- Stubs that throw `ShapeError('P2-C: not implemented')`: `lib/shapes/{spec,compile,validate}.ts`.
- `lib/art/source.ts`, `bundled.ts` and `default.ts` (section 3.4).
- `lib/architecture/rep.ts` and `lib/architecture/software.ts`.
- `lib/explain/flag.ts` (full implementation; it is tiny).
- `scripts/check-render-golden.ts`, `scripts/fixtures/render-golden.json`, and `scripts/fixtures/render-golden/` (the
  four non-software fixtures below).
- `scripts/check-explain.ts`: flag unit tests, plus `canonicalJson`, `pruneShapes` and `assertShapes` over the empty
  registry. WS-F extends it.

**Change:**
- `lib/architecture/model.ts`: type fields only (section 3.2).
- `lib/architecture/isometry-assets.ts`: lines 1, 7 and 8 only (section 3.4).
- `lib/architecture/render.ts`: lines 10-11 and the predicate at :283 now import from `software.ts`. This is a pure
  move.
- `components/studio/diagram-studio.tsx:38` and `components/studio/studio-tab.tsx:207`: the `explain` prop
  (section 3.10).
- `components/marketing/account-dialog.tsx`: `Me.explain?: true`.
- `package.json`: append `check-render-golden.ts` and `check-explain.ts` to `check:engine`.

**check-render-golden.ts (the exit-5 referee).**

*The 20 saved projects:*
- the 19 `public/examples/*.json` files (architecture only, wrapped by `project(saved.architecture)`);
- `docs/evaluations/consistency-article/consistency.archie.json`, a partial v1 with positions, read through
  `parseProject`.

This is the same list as check-ir.ts:10 and diagram-lint.ts:52-54. The V3 examples are 5 of the 19. All 20 take today's
`software` branch.

*Four extra fixtures guard the non-software v1 branch* (render.ts:281-283, `software=false`), which WS-D rewrites
around. They are not counted in the 20, but they are gated the same way:
- `science.mmd`: the Mermaid graph of check-render-markers.ts:28, read through `importSource`.
- `water-cycle-icons.ir`: the explicit-icon cycle of `scratchpad/design/grammar-architect/spike-cycle.mts:10-23`
  (lake, sun, cloud, rain, river, aquifer), read through `compileIr`.
- `water-cycle-legacy.ir`: the D12 water cycle compiled with today's legacy resolver. This is what pasted Archie IR
  users get today. It takes the software branch, but freezing it proves the legacy path stays put.
- `lesson-v1.archie.json`: a hand-built v1 project with non-software library icons. It has `nodePalettes` mixing all
  four palettes, `presentation.dwell`, hand-placed `positions`, a nested boundary, two flows and `speed:1.5`.

The script asserts `isSoftwareDiagram(a)===false` for `science`, `water-cycle-icons` and `lesson-v1`. If one of them
turns out to be software at base, replace it with another non-software diagram before recording.

*Variants per input*, all hashed with sha256:
1. renderSvg static.
2. renderSvg `{animated:true}`.
3. renderSvg `{animated:true, interactive:true}` (the canvas).
4. One render per `componentPalette` ∈ light, dark, mono-light, mono-dark (animated).
5. `{mono:true}`.
6. `{badge:true}`.
7. `renderHtml`.
8. `presentationSvg(p, edgeRoutes(...))`.
9. `renderPresentation` page and embed, with fixed meta as check-share-render.ts:137 uses.
10. `readmeSvg`.
11. `renderStill`.
12. `cardSvg`, and `carouselPages` joined.
13. `JSON.stringify(playerConfig(p))`.
14. `serializeIr(architectureToIr(a))`.
15. `JSON.stringify(project(a))`, which proves the builder still emits v1.
16. `JSON.stringify(parseProject(JSON.stringify(p)))`.
17. `JSON.stringify(publicProject(p))`. This is exactly what `keepSource` writes to `source.json` and what
    `project.json` serves (shares.ts:46, project.json route:8).

*Run twice.* The variants run with `process.env.EXPLAIN` set to `off` and then to `on`, and both runs must equal the
recorded digests.

*Static guard.* The script fails if any of these modules imports `lib/explain` or reads `EXPLAIN`:
- `lib/architecture/{render,shapes,isometry-assets,node-art,palette,software}.ts`;
- `lib/art/**` and `lib/shapes/**`;
- `lib/studio/{presentation,card,readme-svg,story-player,video-export,export,project,copy,post-kit}.ts`.

`lib/studio/shares.ts` is deliberately not on the list. It reads `explainFor` for the publish rule (D16), which is
policy, not rendering.

*Fixture.* Record it at base (8a68dbc) in this workstream, as
`{base:'8a68dbc', digests:{<input>:{<variant>:<sha256>}}}`. There is no `--update` flag.

**Exit.**
- `tsc` is clean.
- check:engine, check:web, check-studio, check-share-render, check-share-publish and check-render-golden are green.
- No output changes.
- The integrator merges this into `claude/kind-dijkstra-h8zoyu` before any other branch is cut.

---

### WS-A Resolver, trap sets, IR path (M, ~6 days). Branch `wip/p2-A-resolver`. Exit criteria 1, and 6 (icons)

**Files:**
- **Change:**
  - `lib/ir/resolve-icon.ts`: the profile 2 tables, around PERSON at :145, GENERIC_ABSTRACT at :146, DOMAIN_CUES at
    :58-66, DOMAIN_ALIASES at :44-56 and REQUIRES at :130-144, plus a new WHOLE_PROCESS table.
  - `lib/ir/compile.ts`: lines 3, 15-16, 25-28, plus architectureToIr at :71.
  - `lib/ir/model.ts`: :7 (`IR_VERSIONS`), :23 (`version:1|2`, `subject?`), `IrConcept.shape?`.
  - `lib/ir/text.ts`:
    - :52 accepts `version 1|2`;
    - :89 prints `version 2` only when needed;
    - the `subject` statement and the `shape=` option;
    - fix `constructor(readonly line)` at :13, which blocks type stripping.
  - `lib/import/index.ts:22-26`: the opts passthrough.
  - `scripts/check-resolver.ts`, `scripts/check-ir.ts`.
- **Add:**
  - `lib/ir/explain.ts`.
  - `scripts/fixtures/resolver/founder77.json`.
  - `scripts/fixtures/resolver/profile1-snapshot.json`.
  - `scripts/resolver-sheet.ts`, which writes the owner review sheet to `../outputs/p2-review/founder77.html`.
  - `scripts/fixtures/ir/water-cycle.ir`.
  - `docs/evaluations/founder-set-2026-11/{README.md,baseline.json,heldout-final.json}`.

**Build, in this order:**

1. **Profile-1 snapshot (first commit).** Run today's `resolveIcon` over every concept corpus in the repo and write
   every result (`icon`, `status`, `candidates`, `domain`) to `profile1-snapshot.json`. The corpora are:
   - the 66 traps;
   - the 77 founder concepts and the 3 extras (label, description, role, domain);
   - every `concept` line of `scripts/fixtures/compact/*.ir`;
   - the IR the mocks answer with in check-claude.ts and check-switches.ts;
   - the label and description of every node in the 20 saved projects and in the 21 `scripts/fixtures/import`
     sources after `importSource`, with no domain.

   check-resolver then asserts that profile 1 equals the snapshot. This is how "off changes nothing" is proven for
   the resolver beyond the gate sets.

2. **founder77.json and the review (D15 step 0).** Shape:
   `{$comment, reviewedBy, cases:[{id:'f01',source:'founder',example:'photosynthesis',label,description,domain,role,accept:(IconId|'generic')[],prohibit:IconId[],split:'dev'|'heldout'|'extra'}]}`.
   - Use the 77 concepts of list A in file order (`scratchpad/design/generative-shapes/coverage.ts:4-13`), taking
     label, description, role and the example's domain verbatim.
   - `split` = `heldout` when the 1-based index is divisible by 3.
   - Add the 3 list-B extras with `split:'extra'`.
   - `prohibit` must include at least:
     - Calvin cycle→water_cycle
     - Carbon dioxide→carbon_sink
     - Ocean→coral_reef
     - President signs→conversion
     - Watch-time signals→wearable
     - Recommendation model→schema
     - Lab tests→quiz
     - (extra) Content ID check→probe
     - Viewer watch history→wearable
     - President signs or vetoes→conversion
   - Also prohibit software-family icons on every concept whose example domain is not software or ai.
   - Write the accept lists from the concept text and the 385-entry catalogue, without looking at resolver output.
   - Run `scripts/resolver-sheet.ts` and send the sheet to the owner. It shows each concept with its accept and
     prohibit thumbnails, and highlights every accept list that allows an exact match.

3. **The freeze (second commit, D15 step 1).** Apply the review, set `reviewedBy`, and commit together with
   `baseline.json` (both profiles, aggregates by split). Commit message: "Freeze the founder set before tuning".

4. **Profile 2.** These changes apply only when `profile===2`:
   - **PERSON2.** PERSON plus patient, nurse, doctor, physician, clinician, surgeon, chef, cook, waiter, guest, diner,
     shopper, founder, investor, senator, legislator, lawmaker, voter, citizen, viewer, creator, farmer and worker.
     Do not add `server`.
   - **Consumers** (guest, diner, shopper, buyer, customer, visitor, patient, viewer, voter, citizen, user, reader,
     student, learner) become `customer`, **exact**.
   - **Workers and officials** (nurse, doctor, physician, clinician, surgeon, chef, cook, waiter, founder, investor,
     senator, legislator, lawmaker, creator, farmer, worker) become `customer`, **generic**, with the reason
     `person stand-in`. Person v2 replaces this in P3. Without it, "Line cook"→customer would be a wrong-exact.
   - **Groups** (the regex at :174, plus committee, chamber, senate, congress, parliament, board, panel and crew)
     become `team`.
   - People icons (customer, team, mentor) bypass the `ALLOWED` group filter in every domain.
   - **GENERIC_ABSTRACT2.actor = `concept_card`.** A non-person actor in a non-software domain never gets `external`.
   - **DOMAIN_CUES2.**
     - health is widened: immune, vaccin*, antigen, antibod*, pathogen, virus, bacteri*, infect*, cell(s),
       hospital, clinic, ward, nurse, doctor, physician, triage, diagnos*, symptom, medic*, pharmac*, x-ray,
       radiolog*, blood.
     - Civics cues map to `people`: bill, law, legislat*, senate, congress, parliament, committee, vote, ballot,
       election, president, veto, court, citizen.
     - Food-service cues map to `business`: restaurant, kitchen, chef, cook, waiter, diner, menu, dish, order
       ticket.
     - Media cues map to `business`: video, viewer, creator, channel, upload, stream*, audience, subscriber.
   - **DOMAIN_ALIASES2.** civics, government, policy, law, legal and politics map to people. food, restaurant,
     hospitality, kitchen and culinary map to business. media, video, creator, content, streaming and entertainment
     map to business.
   - **WHOLE_PROCESS, a general rule for icons that draw a whole process.** Such an icon is a **candidate at all** only
     when the concept's **label** carries one of its cues; otherwise it is removed before scoring. When it is chosen,
     it is capped at `needs-review` unless the label contains the whole catalogue name. This removes Calvin
     cycle→water_cycle as a pick at any status (its label is "Calvin cycle" and its description "fixes carbon into
     sugar"), not just its exact status. It also keeps "Light reactions" ("split water and make ATP") off
     water_cycle, because the rule reads the label, not the description.

     | Icon (catalogue group) | Label cues |
     |---|---|
     | water_cycle (earth) | water, rain, evapor*, precipit*, condens*, runoff, hydrolog* |
     | photosynthesis (ecology) | photosynth*, chloroplast, chlorophyll |
     | food_chain (life_science) | food chain, food web, predator, prey, trophic |
     | day_night (earth) | day, night, sunrise, sunset, rotation |
     | seasons (ecology) | season*, solstice, equinox, winter, summer, spring, autumn |
     | feedback_loop, practice_loop (learning) | cap only; no label cue required |

   - **New REQUIRES rules.** These are general cue rules over label and description, not label patterns:

     | Icon | Requires |
     |---|---|
     | carbon_sink | sink, absorb, stor or sequest |
     | coral_reef | coral or reef |
     | conversion | convert, conversion, funnel or signup |
     | wearable | wear, band, tracker or smartwatch |
     | quiz | quiz, exam or question |
     | schema | schema, table, field or column |
     | probe | probe, health check or uptime |
     | injection_mold | mold, mould or plastic |
     | reactor | reactor, nuclear or chemical plant |

   - Tune on dev only. After every step, re-run check-resolver (66 + 77 + snapshot) and check-import.

5. **compileIr `resolver:'domain'`.**
   - For each concept without `icon=`, call
     `resolveIcon({label,description,domain,role,kind,evidence,context:`${ir.title} ${ir.summary}`},{profile:2})`.
     Set `icon`, `kind = c.kind ?? r.kind` and `rep = repOf(r)`, then call `finishExplain`.
   - Concepts with an explicit `icon=` get no rep.
   - `shape=cs_…` resolves through `shapeById` (registry). It sets `node.shape` and `a.shapes[id]` to the registry
     spec. An unknown id warns ("Unknown shape … was left out") and is dropped.
   - An explicit `subject general` forces honest mode, and `subject software` forces it off.
   - The default `'legacy'` path is unchanged. It keeps `resolveConcept`, which still serves the importers'
     named-product rules.

6. **IR text v2.**
   - `parseIr` accepts `version 1|2`, the `subject general|software` statement and the `shape=cs_[0-9a-f]{12}` concept
     option. A document that uses either feature is parsed as version 2.
   - `serializeIr` prints `version 2` **only** when either feature is present. So the IR text of all 20 projects
     stays byte-identical (golden variant 14).
   - `architectureToIr` emits `shape=` and `subject general`. It does not emit `rep`; rep is regenerated on compile.

7. **Water-cycle fixture.** Commit `scripts/fixtures/ir/water-cycle.ir` with the text from cycle.ts:5-19, verbatim.

**Tests.**
- **check-resolver.ts.** It computes, per set (66 / 77 / extra), per split and per profile: exact, needs-review and
  generic counts, prohibited, wrong-exact, and prohibited-in-shortlist (reported only). Gates:
  - 66 traps: prohibited = 0 under profile 1 **and** profile 2.
  - Profile 1 equals the snapshot, for every corpus.
  - 77 under profile 2: prohibited = 0 and wrong-exact = 0. Held-out results are printed as aggregates, plus the
    frozen held-out record. *As decided (A), 19 Oct 2026:* the 52 dev cases at 0/0, and the 25 held-out cases no
    worse than their frozen first score (1 prohibited, f03; 0 wrong-exact), in total and case by case.
  - Extras: prohibited = 0.
  - `founder77.json` has a non-empty `reviewedBy`.
  - The script prints the generic share, which is the P3 target (≤20%).
- **check-ir.ts additions.**
  - water-cycle.ir under `resolver:'domain'`: 0 nodes with `isSoftwareIcon(nodeIcon(n))`,
    `architecture.subject==='general'`, Ocean ≠ coral_reef, and every node has a rep.
  - The same IR under legacy matches today's output (it is also golden input `water-cycle-legacy`).
  - The IR v2 round trip: `serializeIr(parseIr(t))===t` for a document using `shape=` and `subject`.
  - `subjectOf` returns undefined when every domain is null.
  - The 20-project lossless test is unchanged.
- **check-import.ts** is unchanged and must stay green, because every tier-0 format stays legacy.

**Done when:**
- exit 1 is green on dev and extras now, with the held-out third scored once by about day 10 and recorded
  (**done**: scored once at 75d741e, and held to that score by decision (A); merged at 3afb5f9);
- the water-cycle icon assertions pass;
- the owner's review is recorded, either in the freeze commit or as the precondition D15 names.

---

### WS-B Kit port and golden (M, ~4 days). Branch `wip/p2-B-kit`. Exit criterion 2

**Files:**
- **Add:**
  - `lib/shapes/kit/isogen.ts`.
  - `lib/shapes/kit/mono.ts`.
  - `scripts/check-kit-golden.ts`.
  - `scripts/fixtures/kit-golden.json`, which records the 15 known misses.
- **Change:**
  - `assets/isometry/README.md` and the `CHANGES.md` header, which are stale: they say 193 icons, 4 states and
    `tools/`.
  - The headers of `scripts/import-isometry.py`, `scripts/recover-isometry-loops.mjs` and
    `scripts/validate-isometry-recovery.py`. Mark them "Sept 193-icon import; fails on the 385-icon library with
    Error: analogy; kept for provenance". Do not delete them.
  - `package.json` (check:engine).

**Build.**

1. **Port.** `lib/shapes/kit/isogen.ts` is a faithful port of `assets/isometry/source/isogen.js` (320 lines).
   - Export `createKit()`. It returns a fresh object holding **every global isogen.js defines**, for example `P`,
     `round`, `FAM`, `pal`, `poly`, `cyl`, `box`, `morph`, `emit`, `layout`, `buildIcon` and `buildAll`. The full
     inventory is in the KIT map: isogen.js:7-320.
   - The object also carries the `ICONS` and `ANIM` registries. Both are declared at isogen.js:280
     (`var ICONS = {}, ANIM = {};`); the definition files assign into them (for example icons-v7-ai.js:6).
   - **Arithmetic must stay identical.** Keep the same order of operations. Keep `round = n=>Math.round(n*100)/100`.
     Use no `toFixed`. Do not reorder sums. Keep the number-to-string conversion the JS uses.
   - Shipped bytes contain float artefacts that must be reproduced, for example `d=-8.909999999999998` in
     runtime.svg and `begin="0.30000000000000004"` in collector.svg.
   - Additions:
     - `STATES` has 6 entries.
     - `pal(family, 'mono-light'|'mono-dark')` returns the MONO tokens from `lib/shapes/kit/mono.ts`. Copy the values
       from `scratchpad/design/spike/spike.ts:28-35`; they are the same for every family.
     - There is no mono-active state.
     - Curves, as built (wave-1 amendment; this replaces the first sketch, a `{t:'path', d, ...}` passthrough):
       `kit.path(segments, fill, stroke, w, o)` makes a `{t:'path'}` shape from `PathSeg`s
       (`['M',Pt]|['L',Pt]|['Q',Pt,Pt]|['C',Pt,Pt,Pt]|['A',rx,ry,rotation,large,sweep,Pt]|['Z']`) in authored
       coordinates, with poly()'s defaults. Its geometry stays numeric, so `layout()` fits, centres and shrinks it with
       the rest of the shape, and emit writes `d` from those numbers: no caller string reaches the output, and a `d`
       string is refused. It is for WS-C's arcs and Béziers, and no existing icon uses it.
   - No `node:vm`, `eval` or `Function` in the port.

2. **check-kit-golden.ts.** Compare only; never write art.
   - (a) **Reference.** In a `node:vm` context with code generation off, load isogen.js and the 7 definition files in
     the order of CHANGES.md:159-161: v7-arch, v7-frontend, v7-ai, v7b-redesign, v8-future, v9-business,
     v9-growth-org-cognition. Inject `label`, `family` and `group` from `assets/isometry/index.json`; 120 icons have
     none in source. Patch `pal()` with MONO. Then run `buildAll` over the 6 states.
   - (b) **Port.** Use a vm context whose globals are the `createKit()` object, and load **only the 7 definition
     files**, which stay JavaScript.
   - (c) **Gate: port == reference for 193/193 × 12, with no tolerance.** This protects the zero-slack gate.
   - (d) **Gate: port vs `lib/architecture/isometry-data.json`** after the D9 canonicalisation. An icon passes only if
     all 12 variants match. The count must be ≥178, **and** the set of misses must equal `kit-golden.json.misses`.
     Today those are loan, last_mile, storefront, tracking, air_freight, reach, customer, churn, referral, deal,
     launch, team, hiring, meeting and payroll. Any change, better or worse, fails with a diff, so that the fixture
     is updated knowingly.
   - (e) **Gate: mono token closure.** Every colour in the mono-light and mono-dark files of all 385 icons is a MONO
     token. Wetland's two extra greys, #3a3f48 and #d9dee6, are the only exception, and it is documented.
   - (f) The whole check must run in ≤5 s.

   The working reference is `scratchpad/p2map-kit-tools/golden.mjs`, which produced 178/193 in all 12 variants.

**Milestone B1, tagged `p2-B1` around day 3.** At B1, (a)–(c) pass and `createKit()` with 6-state `pal` is stable.
WS-C may merge that tag.

**Done when** check-kit-golden is green inside check:engine.

---

### WS-C Primitives, ShapeSpec, gates, registry and the 6 spike shapes (L, ~8 days). Branch `wip/p2-C-shapes`. Exit criterion 3, and the compile side of exit 4

**Files:**
- **Add:**
  - `lib/shapes/kit/primitives.ts`.
  - Real implementations of `lib/shapes/{spec,compile,validate}.ts`.
  - `assets/shapes/{gavel,raindrop,hospital_bed,ballot_box,seedling,leaf}.json`, and the empty folder
    `assets/shapes/retired/` (with a README stating the append-only rule).
  - `scripts/build-shapes.ts`, which writes `lib/shapes/registry-data.json` (D5, D17).
  - `scripts/lib/shape-hash.ts`.
  - `scripts/check-shapes.ts`.
  - `scripts/fixtures/shapes-golden.json`, which holds the sha256 of each registry id × state × variant.
  - `scripts/shape-sheet.ts`, which writes the owner review sheet to `../outputs/p2-review/shapes.html`.
- **Change:** `package.json` (check:engine, plus `build:shapes`).

**Build.**

1. **Primitives P1–P9**, on top of `createKit()` from WS-B:
   - P1 `tone`
   - P2 `cylAxis(p0,p1,r)`
   - P3 `extrude(profile,origin,e1,e2,depth)`, which merges walls turning less than 40°
   - P4 `lathe`
   - P5 `union`
   - P6 `tube`
   - P7 `plate3`
   - P8 `convex`
   - P9 `visibleArc`
   - the helpers `onPlane`, `lineOn`, `leafP`, `stadiumP`, `archP` and `crossP`.

   References:
   - Definitions: `scratchpad/report/result.json` design.spike.primitives.
   - Code: `scratchpad/design/spike/spike.ts:52-205`.
   - `marketing/explainers/kit/src/iso.ts:63-216` is a TypeScript reference. Do not import it: it has its own tsconfig
     and binds isogen globals.

   Rules for the output:
   - Emit iso ellipse segments as SVG `A` arcs.
   - Fit cubic Béziers to lathe and hull outlines, with a tolerance of 0.35 units against the polyline.
   - Never emit 36–180-point polylines.
   - **P5 union must use house strokes only**: no 3.4. For example, draw the merged silhouette once with 1.7.

2. **spec.ts, a zod strict schema with no `.default()` anywhere**, which narrows `ShapePart`. Part kinds:
   - `box{at,size}`
   - `cyl{from,to,r}`
   - `extrude{at,plane:'uv'|'uw'|'vw',profile,depth}`
   - `lathe{at,profile:[r,h][]≤12}`
   - `union{of:Part[]≤4}`, with no nesting
   - `tube{path:V3[]≤8,gauge:4|6|8}`
   - `plate{at,plane,profile,t}`
   - `convex{at,radii}`
   - `ring{at,axis,r}`
   - `glyph{on,face:'top'|'left'|'right',glyph}`

   Every part also takes `id?`, `tone?:'auto'|Tone` (absent = `auto` = P1, decided by the compiler, never written into
   the spec) and `role?:'solid'|'mark'|'detail'`.

   - **Profiles:** `rect{w,h}`, `stadium{w,h}`, `arch{w,h}`, `cross{w,t}`, `leaf{w,h}`, `poly{pts≤12}`.
   - **Tones:** face, mid, shade, mark, card, ink, white, hot, go, gold.
   - **Glyphs**, closed for P2: cross, check, plus, minus, arrow, dot, bar.
   - **Motion verbs:** drop_in, lift, press, blink, travel, pulse, grow. They map onto isogen's `dropIn`, `lift`,
     `press`, `blink`, `travel` and `scA`.
   - **Accent reasons**, closed: blood, fire, alarm, medical, leaf, plant, pass, money. `gold` may only use `money`.
   - A mark must name `on:` (its host part).
   - `label` is 1–40 characters.
   - `kit` must be a member of `KIT_MAJORS`.

   The format may still change until WS-C merges; update `lib/shapes/types.ts` in the same commit. After the merge,
   D5 and D17 apply: no existing spec or id ever changes.

   **The format as built (wave-1 amendment).** WS-C changed the grammar inside that room before its merge, as its final
   report lists. `lib/shapes/types.ts` was not touched. These changes are part of the kit-1 format that D5 and D17
   freeze, and `lib/shapes/spec.ts`'s header is the full grammar as built:
   - (a) Every profile takes an optional `turn`: degrees, a multiple of 5 within ±180, counter-clockwise about the
     profile's origin in its plane (so leaves can lean).
   - (b) Each accent reason belongs to one accent: `hot` = blood, fire, alarm, medical; `go` = leaf, plant, pass;
     `gold` = money. A declared accent that is never used fails G3.
   - (c) Only tubes and rings may be `detail` (their default role); a glyph is always a mark; every other body is a
     solid unless it is a mark. Any part may name `on`, which must be an earlier part and never the part itself. The
     motion moves its part plus every part whose `on` chain reaches it, and those parts follow it directly in `parts`.
   - (d) A tone colours the part's own face (a box's top, a cylinder's end, a plate's cap). The strong tones (mark, ink,
     white, hot, go, gold) colour the whole part. `mark` on a mark resolves to the palette's detail token, so marks read
     on the active face.
   - (e) and (f) of the build report (G7 against the face a mark sits on; 4 and 6 stroke widths for tubes) were
     withdrawn: G7 and G4 follow the step 4 table literally.
   - (g) Cylinders and rings run along u, v or w only, so every ellipse is an iso ellipse.
   - (h) A glyph takes an optional `size`: its width; absent, 0.6 of the face's smaller side.
   - (i) Sizes, radii, thicknesses and depths are above 0; a cross's arms are thinner than it is wide (`t < w`); a
     poly encloses an area; a lathe's radii are never negative, it has a radius above 0 somewhere, and its heights
     rise.
   - (j) A tube's gauge is the on-screen width of a filled band outlined at 1.7, not a stroke width.
   - (k) G2's "mark extents ≥3" means a mark's two largest extents.
   - Other closures as built: a union's `of` is 2–4 bodies, each a box, cyl or convex with no `id`, `tone`, `role` or
     `on`; a stadium is at least as wide as it is high; a tube repeats no point; part ids are lower-case words of up to
     24 characters; `label` is 1–40 printable characters; `size` is 40–122; each motion verb has its own `amount`
     range, and `blink` takes none.

3. **compile.ts.** `COMPILERS[1]`: spec → parts → primitives → `Shape[]` → kit `layout` (fit to `size ?? 100`, FRAME
   122) → `emit` per state.
   - The output entry is `<g>`+emit+`</g>`. That is the same inner content as an isometry-data.json entry after strip,
     so `artMarkup`'s speed regex `\b(dur|begin)="([\d.]+)s"` and the reduced-motion wrapper apply unchanged.
   - Animated output uses `dur="3.6s"` and EASE `.45 0 .25 1`.
   - Compilation is deterministic: no `Date` and no `Math.random`.
   - The cost limits are those under **Cost** in the tests below (wave-1 amendment).
   - No string from the spec ever reaches the output. `label` is used by nodeArt only, and escaped there.
   - `shapeArt(id)` compiles a registry id once per isolate and keeps it in a module Map.

4. **validate.ts, the gates.** These constants are binding for P2. They run in check-shapes and build-shapes, never on
   a request path.

   | Gate | What it checks |
   |---|---|
   | G0 grammar | zod strict and closed vocabularies; part ids unique; `motion.part` exists; every mark has `on`; all numbers finite; ≤12 parts |
   | G1 budget | ≤4 solids (a union counts as 1 if it has ≤3 members, otherwise as its member count), ≤3 marks, ≤1 glyph, ≤1 motion |
   | G2 projection | every numeric parameter is a multiple of 0.5; \|coordinate\| ≤ 60; solid extents ≥6; plate `t` ≥2; mark extents ≥3; every emitted iso ellipse has ry/rx = 0.5774 ± 0.002; no `rotate(` or `skew` anywhere in the output |
   | G3 palette closure | per state, every `fill`, `stroke` and `stop-color` ∈ `pal(family,state)` values ∪ {none}; hot, go and gold appear only when declared in `accents` with an allowed reason |
   | G4 strokes | every `stroke-width` ∈ {0.7, 1, 1.2, 1.4, 1.6, 1.7, 2, 2.2, 2.4, 3}, printed exactly with no float noise; solid faces are exactly 1.7; tube gauges ∈ {4, 6, 8} |
   | G5 frame | after layout, the static fit equals `size ?? 100` ± 0.5 and the span of the motion bbox is ≤122 (isometry `FRAME`); at most one shrink pass |
   | G7 contrast | for each mark and its `on` host face, \|L(mark) − L(host top-face tone)\| ≥ 0.12 in all 6 states, where L = WCAG 2.x relative luminance (sRGB linearised) of the resolved hex |

5. **build-shapes.ts.** It reads `assets/shapes/*.json` and `assets/shapes/retired/*.json`, then for each spec:
   - parses it with `parseShapeSpec` and asserts the result deep-equals the file;
   - runs `validateShape`, which must return `[]`;
   - computes `csIdOf(canonicalJson(spec), nodeSha256)`.

   It writes `lib/shapes/registry-data.json` with `names` (current files only), `specs` (all) and `retired`. A
   retired id must already be in the previous `registry-data.json`: the script refuses to drop or alter any id it
   finds there.

6. **The 6 shapes.** Write gavel, raindrop, hospital_bed, ballot_box, seedling (with the larger seed) and leaf as
   Level-2 JSON in `assets/shapes/`, each with `"kit":1`. The chloroplast is dropped (coin-stack motif).
   - The spike geometry in `spike.ts:238-322` is only a reference. It fails G2 (off-grid values such as 12.05, 20.05
     and -9.45), G4 (strokes 3.4, 2.6, 2.8, 5.6, 5.199999999999999) and size (mean 4,680 B; raindrop 9,949 B). Each
     shape must be redrawn on the grid within budget.

7. **shape-sheet.ts.** Writes an HTML contact sheet: the 6 shapes × 6 states at 24, 32 and 64 px, each shown next to
   its 3 nearest library icons by group. This is the input for the owner review.

**Tests (check-shapes.ts, in check:engine).**
- `registry-data.json` is current: re-running build-shapes in memory gives identical bytes. Every id equals
  `csIdOf(canonicalJson(spec), nodeSha256)`.
- For each registry spec (6 now, retired ones later):
  - `parseShapeSpec(spec)` deep-equals spec;
  - compile into 6 states, clean and animated;
  - `validateShape()==[]`;
  - compiled twice, the result is byte-identical and matches `shapes-golden.json`;
  - an id present in the committed golden must still be in the registry, with unchanged bytes.
- **Size gate (D10):** mean clean ≤2,500 B over the 36 values, max ≤4,000 B. Animated sizes are printed.
- **One negative case per gate.** Use the `bad_freehand` spec from `scratchpad/design/generative-shapes/specs.json` for
  G0. The other cases: over budget (G1), off grid (G2), an undeclared `hot` accent (G3), an injected 3.4 stroke (G4),
  an oversized shape (G5), and a mark with no contrast (G7).
- **`assertShapes` tamper tests**, on a copy of the cs-civic fixture:
  - an id not in the registry;
  - a registry id whose spec differs by one number;
  - a `node.shape` with no key;
  - more than 12 keys;
  - an unused key, which `parseProject` drops rather than rejects (D18).
- **Cost** (wave-1 amendment): ≤5 ms per spec and ≤30 ms for the registry, uncached, once the compiler has run in the
  isolate (median of runs); the first compile of an isolate ≤25 ms, and the whole registry cold in a fresh process
  ≤45 ms median. All four are gated and printed. The cold figures are bounded by exit 8's startup gate, which stays
  binding.

**Milestone C1, tagged `p2-C1` around day 6.** At C1, `compileShape`, `shapeArt` and the registry are final for at least
`gavel` and `ballot_box`. WS-D may merge that tag to wire the cs_ path. At C1, C also sends the owner a 2-shape preview
sheet (15 minutes of review) to catch direction problems before the full sheet.

**Done when:**
- check-shapes is green;
- the full sheet has been delivered;
- the owner has signed off on the 6 shapes. This sign-off is part of exit 3. **Done:** the founder signed off on
  `shapes.html` in chat on 19 Oct 2026, for the six registry ids ballot_box `cs_4db69f1e87cc`, gavel
  `cs_da0bcad3d85d`, hospital_bed `cs_6fe5e93cf48b`, leaf `cs_d0d3627ea857`, raindrop `cs_af37c981c0a6` and seedling
  `cs_0632e4100993` (section 12, "Founder sign-offs, 19 Oct 2026").

---

### WS-D Render path, Project v2, honest rendering and status chips (L, ~9 days). Branch `wip/p2-D-render`. Exit criteria 4, 5 (keeping it) and 6 (captions)

**Files.**

**Add:**
- `lib/architecture/node-art.ts`
- `lib/studio/copy.ts` (section 3.11)
- `scripts/check-explain-render.ts`
- `scripts/check-shapes-browser.mjs`
- `scripts/fixtures/projects/cs-civic.v2.archie.json`: 4 nodes; one uses the registry gavel through `shape`.
- `scripts/fixtures/share-renders-v2.json`: `{version, digest}` for the cs_ share renders. `share-renders.json`
  itself never changes.

**Change:**

| File | What changes |
|---|---|
| `lib/architecture/render.ts` | Lines 280, 283, 290, 306, 318, 326, 331-334, 342 (details below) |
| `lib/architecture/shapes.ts` | `iconShape` delegates to `artMarkup` |
| `lib/architecture/isometry-assets.ts` | `isometryShape` delegates to `artMarkup`. Line 1 stays `import '../art/default.ts'` |
| `lib/architecture/palette.ts:15-18` | Add `componentColorsOf` |
| `lib/studio/project.ts` | v2 (section 3.6); `cleanGraph` calls `pruneShapes` |
| `lib/studio/story-player.ts:45` | Use `nodeArt` colours |
| `lib/studio/card.ts:63`, `:102`, `:119` | `surfaceCopy(a.subject)` |
| `lib/studio/post-kit.ts:7` | `caption(network,title,subject?)` takes the fallback from `surfaceCopy` |
| `components/studio/share-dialog.tsx` | Passes `p.architecture.subject` to `caption` |
| `lib/studio/presentation.ts` | `publicProject` (about :87) per section 3.6; `SHARE_LIMITS` (:19) gains `shapes:12`; `shareProblem` (:31-37) checks it. Lines 12-13 belong to WS-E |
| `lib/studio/video-export.ts` | `:112` and `:118` from `surfaceCopy`; the optional `frameProbe?:(i:number,fnv:number)=>void` in the `exportVideo` options (:188), applied to pre-encode frames. With no probe, behaviour is unchanged |
| `components/studio/diagram-studio.tsx` | Lines 139, 141, 144, 154, 210, 228, 239: `catalog[...]`/`nodeIcon` become `nodeArt`; `<img>` for cs_ uses `artDataUri`; chips; kit-shape picking; `updateNode` runs `pruneShapes`; :154 embed title from `surfaceCopy`. All gated by the `explain` prop |
| `components/studio/controls.tsx:51-53` | `ComponentPicker` gets a "Kit shapes" group fed from `KIT_SHAPE_NAMES`, only when `explain` |
| `scripts/check-render-markers.ts` | New assertions; line 36 unchanged |
| `scripts/check-studio.ts` | v2 round trips, tamper cases, deletion cases |
| `scripts/check-share-render.ts` | The v2 digest and the cs_ CPU rows (below) |
| `package.json` | Add `check-explain-render` to check:engine; add `check:shapes:browser` |

The render.ts changes in detail:
- Node art comes from `artMarkup(nodeArt(n,a),…)`.
- Families come from `art.family`.
- `data-icon` is `art.key`.
- Every place that uses the software heuristic or `catalog[kind]` uses `general = a.subject==='general'`, and:
  - `generic = general || (!software && kind==='service')`;
  - `<title>` drops ` · role`;
  - the subtitle is omitted;
  - the whole legend group (lines 331-334) is omitted;
  - the boundary tooltip and the renderHtml footer fallback come from `surfaceCopy(a.subject)`.
- With `subject` absent, every byte of the `software` and `!software` branches is today's. The four non-software
  golden fixtures prove the `!software` branch.

**Build.**

1. **nodeArt and artMarkup** (section 3.5). Rewire render.ts lines 318 and 326. The library path must produce
   identical bytes; render-golden is the check.

2. **Project v2** (section 3.6). Every caller of `parseProject` keeps working through the union:
   - diagram-studio.tsx:159
   - app/page.tsx:34, :60, :79-80
   - lib/studio/shares.ts:62, :151, :154
   - scripts/backfill-share-routes.ts:47
   - lib/studio/resume.ts
   - lib/studio/drafts.ts:12 (the `Draft.project` type)
   - lib/sync/engine.ts:16 (types only)

   `cleanGraph` adds `pruneShapes` as its last step, so `removeItem` (project.ts:53) and `project()` never leave an
   orphaned spec. `insertComponent` (:67) keeps `a.shapes` through its spread. WS-F changes the studio-tab.tsx:125
   sniff to `/"version"\s*:\s*[12]\b/`.

3. **Honest rendering** (D3, D12). `surfaceCopy` is the only home of the strings. For a general subject:
   - the card kicker is `HOW IT WORKS`, its footer `Animated diagrams that tell the story`, and its fallback title
     `Diagram`;
   - the video title card says `ANIMATED, STEP BY STEP`, and the end card `Animate your own diagram`;
   - the share caption falls back to `Diagram`;
   - the embed title is `Diagram animation`.

   No render module reads EXPLAIN (the WS-0 static guard).

4. **cs_ on every surface.**
   - The studio canvas and exports go through renderSvg.
   - Inspector and library thumbnails use `artDataUri`. They do not use `/icon-library` for cs_.
   - Story uses nodeArt colours.
   - Card and carousel use `diagramInto`, which goes through renderSvg.
   - Video renders frames with renderSvg, then XMLSerializer.
   - Shares get cs_ art through presentationSvg, from the registry. WS-E preloads only library ids, and `artIdsOf`
     skips shape nodes.

5. **Status chips** (shown only when `explain`; data from `node.rep`).
   - In the inspector beside "Component shape" (diagram-studio.tsx:239), show a chip: `Exact match`, `Needs review` or
     `Generic stand-in`.
   - Next to it, show the shortlist: up to 4 candidate thumbnails from `/icon-library/svg/<palette>/<id>.svg`.
     Clicking one runs `updateNode({icon, rep:undefined, shape:undefined})` (diagram-studio.tsx:141), followed by
     `pruneShapes`.
   - Plans that are view-only see the chip read-only, using the existing lock pattern.
   - Picking a kit shape runs `updateNode({shape:id})`, puts the registry spec into `a.shapes` and calls `withV2`.
   - Capture light and dark screenshots for the owner UX review in `../outputs/p2-review/chips-*.png`.

**Tests.**

**check-explain-render.ts (check:engine).** It covers four things.

*v2 parse (always on):*
- `cs-civic.v2.archie.json`: parse → stringify → parse is deepEqual.
- A v1 project with `shape`, `rep` or `subject` is rejected, because v1 stays strict.
- The D17 tamper cases are rejected; an unused key is dropped.
- `publicProject` keeps the shapes, drops rep, and keeps version 2.
- **Deletion round trip:** `removeItem` of the cs_ node, then `JSON.stringify` and `parseProject`, succeeds, the
  `shapes` key is gone and the version stays 2. The same holds for `presentationSvg` of the result.

*Exit 4 in Node:*
- `renderSvg`, `renderHtml`, `presentationSvg`/`renderPresentation` (page and embed) and `readmeSvg` each give equal
  bytes across two calls and across a save/open.
- Each contains `shapeArt(id)[state].clean` verbatim.
- `readmeSvgProblem(svg)` returns no problem.
- `cardSvg` contains the art.

*Exit 6:*
- Compile `scripts/fixtures/ir/water-cycle.ir` with `resolver:'domain'` (needs WS-A).
- Render it static, animated and interactive; also renderHtml, renderPresentation, readmeSvg, cardSvg and
  carouselPages.
- Assert 0 software-family icons (by `data-icon`), and that no software caption from D12 matches.
- Before WS-A merges, run the same caption assertions on a hand-built architecture with `subject:'general'`.

*Copy:*
- `surfaceCopy(undefined)` equals today's literals.
- `surfaceCopy('general')` matches no D12 caption.
- A grep of `lib/` and `components/` finds the literal strings only in copy.ts.

**check-share-render.ts additions** (D's; the v1 digest and the existing CPU bounds are unchanged):
- The v2 digest. The same four renders per badge as :137-148, for `cs-civic.v2`, are hashed into
  `share-renders-v2.json`, with the same RENDER_VERSION rule. A change to compiled shape bytes therefore forces a
  version bump.
- **CPU with shapes at the caps:** a 30-node project in which every node uses one of the 6 registry shapes. The
  publish render (`publicProject(parseProject(...))`, `presentationSvg` and both `renderPresentation`) must take
  < 40 ms, the existing bound at :66. Parsing the stored `source.json` (the `project.json` path) must take < 10 ms.
  The first, cold compile of the 6 shapes is reported.

**check-render-markers.ts additions.**
- `subject:'general'` gives no `COMPONENT ROLES` and no `aa-mono` subtitles inside `data-node`.
- The science Mermaid assertion at line 36 still holds.

**check-studio.ts additions.**
- v2 round trips.
- The tamper cases.
- **Deletion:** delete a cs_ node, then reopen. Undo restores the snapshot and it parses. `insertComponent` on an edge
  into a cs_ node keeps the spec. Picking a library icon on the last cs_ node removes `shapes`.

**check-shapes-browser.mjs** (`ENGINE=chromium|webkit|firefox`, Chromium by default). It runs against `npm start` with
the fixture uploaded, and checks exit 4 per D11:
- save bytes;
- reopen gives an identical canvas;
- SVG export twice: identical, and equal to Node renderSvg with the same options (the test prints the options it uses);
- PNG twice: identical;
- animated HTML equals Node renderPresentation (`ref:'download'`);
- MP4 twice through `frameProbe`: identical FNV arrays, with a non-background pixel probe on the cs_ node;
- GIF twice: identical bytes.

The browser half of exit 5:
- With EXPLAIN off, and again as an admin with EXPLAIN=staff, export the SVG and PNG of `prometheus` and
  `v3-03-researcher-water`.
- The two exports must be byte-identical.

**Done when:**
- check-explain-render, check-render-markers, check-studio, check-share-render and render-golden are green;
- check-shapes-browser passes on Chromium;
- the chip screenshots have been delivered.

---

### WS-E Per-id art on the Worker, publish rule, startup and bundle gate, harnesses (M, ~6 days). Branch `wip/p2-E-art`. Exit criterion 8, the "Artwork served per id" deliverable, D16 and the phase-exit harnesses

**Files.**

**Add:**
- `build/art-env-plugin.ts` (section 3.4)
- `lib/art/none.ts`, `lib/art/version.ts`, `lib/art/worker.ts`
- `lib/studio/refs.ts`
- `scripts/build-art.mjs`
- `scripts/check-startup.ts`
- `scripts/check-art.ts`
- `scripts/fixtures/startup-baseline.json`
- `scripts/smoke-staging.mjs`
- `.github/workflows/browser-matrix.yml`

**Change:**

| File | What changes |
|---|---|
| `vite.config.ts` | Add `artEnvPlugin()` to `plugins` (before `cloudflare(...)`, :66) |
| `lib/studio/shares.ts:49-130` | The D16 publish rule after `bodyJson` (:57) and at parse (:62); `withArt` around the draw at :125 |
| `lib/studio/shares.ts:160-177` | `withArt` around the draw at :172 (README and redraw paths go through here) |
| `lib/studio/presentation.ts:12-13` | `REFS` and `Ref` re-exported from refs.ts |
| `lib/studio/referrals.ts:1` | Import from refs.ts, so `/api/events` stops pulling in render code |
| `cloudflare-env.d.ts` | Type `ASSETS?: Fetcher` |
| `scripts/run-framework.mjs` | Run `build-art.mjs` at the top, before the managed-linux branch at :9, for **both** `dev` and `build` |
| `.gitignore` | Add `public/art/` |
| `scripts/deploy.mjs` | Parse "Worker Startup Time" and fail a staging deploy at ≥400 ms; fix the stale 3 MB/10 MB text at :85 |
| `scripts/check-share-publish.ts` | One new row: with EXPLAIN unset, a version-2 body gets today's 400. The esbuild bundle (:19-30) resolves `lib/art/default.ts` to the bundled art, and the loader is a no-op without `ASSETS`, so every existing row is unchanged |
| `docs/ops/environments.md:396-400` | Art serving, startup, the rollback note for v2 shares (risk 8) |
| `package.json` | Add `check:startup` and `smoke:staging`; add `check-art` to check:engine |

There are **no** per-script or per-component art imports (D7, section 0).

**Build.**

1. **Baseline (first commit).** At base, in your own worktree, run `npm run build` and record:
   - `wrangler check startup` non-idle CPU;
   - raw and gzip-6 sizes of every `dist/server` and `dist/client` chunk;
   - **art bytes per chunk by marker scan**: the marker `ab_test:JSON.parse`, or a known 64-character slice of the
     art. Art gzip is computed on the art substring alone;
   - the static import graph from `dist/server/index.js` and from each route chunk;
   - Miniflare first and second request times for `/api/me`, `POST /api/events`, `/s/<id>`, `/api/oembed`, SSR `/`
     and `/terms`, median of 5 isolates. Use `scratchpad/p2map-render-tools/cold.mjs` as the model.

   Write it all to `startup-baseline.json`. The expected values come from the render map and the deploy log:
   - startup about 20 ms locally, 16 ms on Cloudflare;
   - two art chunks, 28.20 MB raw and about 1,028 KiB gzip;
   - total about 31.05 MB raw and about 1,792 KiB gzip;
   - cold first hit 40–120 ms higher than the warm hit.

2. **build-art.mjs.**
   - It reads `lib/architecture/isometry-data.json` and writes
     `public/art/<ART_VERSION>/<id>.json = JSON.stringify(artwork[id])`, 385 files.
   - `ART_VERSION` is the first 12 hex digits of sha256 of the JSON bytes, written to `lib/art/version.ts`, which is
     committed.
   - It skips work when the folder is already complete.
   - `check-art.ts` (check:engine) asserts that `version.ts` matches the JSON hash, and, when `public/art` exists,
     that each file is identical to the JSON entry.

3. **The RSC split.** `artEnvPlugin()` resolves `lib/art/default.ts` to `lib/art/none.ts` in the `rsc` environment
   only. The `ssr` child environment and the client keep the bundled art (today's copies; accepted in P2).
   check-startup proves the outcome on the built files: 0 art chunks under the RSC output, 1 under `dist/server/ssr`.

4. **Worker loader.**
   - `withArt(artIdsOf(p.architecture), env.ASSETS, …)` wraps the one draw in `publishShare` (shares.ts:125) and the
     draw in `shareArtifact` (:172). The README and redraw paths go through `shareArtifact`. No other RSC module
     renders: oembed and the report route import only `escapeHtml`, `removedPage` and `reportPage`.
   - `loadArtFromAssets` does nothing when `ASSETS` is absent.

5. **The publish rule (D16)** in `publishShare`:
   - Right after `bodyJson` (:57): if `explainMode(setting)==='off'` and `body.project?.version===2`, throw today's
     `HttpError(400,'This diagram is not a valid studio project.')`. This costs no D1 query and no parse.
   - After the parse (:62): if `p.version===2`, require
     `explainFor(await accountForWallet(db,(await walletFor(db,request)).id), setting)`, else throw the same 400.
     Errors from `walletFor` map to the same 400.
   - `shareSource` (:149) and `shareArtifact` keep parsing v2 always, which is the read path.

6. **check-startup.ts** (needs `dist/`; it is `npm run check:startup`). Gates:
   - (a) `wrangler check startup` non-idle CPU <400 ms. A regression alert prints above baseline + 25 ms.
   - (b) Art bytes (marker scan) in `dist/server` ≤ baseline. Expected after WS-E: none in RSC, one SSR copy. That drops
     about 14 MB raw and about 0.5 MB gzip.
   - (c) No route chunk for `/s`, `/e`, `/api/events`, `/api/oembed`, `/api/shares`, `/api/admin/shares`,
     `/api/generate` or `/api/me` statically imports a chunk containing art.
   - (d) `index.js` statically imports no art (startup stays art-free).
   - (e) Non-art code growth: Worker (total gzip − art gzip) ≤ baseline + 60 KiB. Client home-page graph: art bytes by
     marker scan ≤ baseline, and non-art gzip ≤ baseline + 40 KiB. These budget the kit, shapes and lesson code.
   - (f) Cold first-hit times are printed against baseline. They are reported only, because Miniflare timings are
     noisy, except for a hard cap of 400 ms.
   - (g) Node heap delta of importing the `/s` route chunk ≤ 20 MB, reported. Today it is 65 MB.
   - (h) `dist/client/art/<ART_VERSION>/` holds exactly 385 files, each byte-equal to `JSON.stringify(artwork[id])`.
     This catches a stale `public/art` and a `--no-build` deploy of an old `dist`.

7. **Phase-exit harnesses** (section 5.1).
   - `.github/workflows/browser-matrix.yml`: `workflow_dispatch` only, never on push. It runs
     `npx playwright install --with-deps chromium webkit firefox`, then `npm run build`, then
     `ENGINE=<engine> npm run -s check:switches:browser` and `npm run -s check:shapes:browser` for each of the 3
     engines. It pins `playwright-core` to the version whose Chromium revision is 1194, the one in `/opt/pw-browsers`.
     It needs no secrets.
   - `scripts/smoke-staging.mjs` (`npm run smoke:staging -- --origin https://<staging> --cookie-file <path>`). The
     owner runs it with an admin session cookie. It checks:
     - `/api/me` has `explain:true`;
     - one topic lesson ("How a vaccine trains the immune system") draws, with every `node.evidence` a line of
       `result.lesson.script`, and prints the job's cost;
     - publishing that lesson as a share returns 201, and `/s` and `/e` serve (`X-Share-Render` drawn, then stored);
     - publishing `prometheus` gives a page equal to Node `renderPresentation` for the same origin;
     - **only with `--with-shapes`** (it waited for LIC-5, which is written down since 19 Oct 2026): publishing
       `cs-civic.v2` serves /s and /e with the cs_ art.

     It writes `../outputs/p2-review/staging-smoke.json`.

8. **CI gates, in a separate PR.** P2 work stays dark, and the deploy workflow is shared with P1. So
   `.github/workflows/deploy.yml` is not changed on the P2 branch.
   - E prepares a separate branch `wip/p2-E-ci`, cut from `develop`. It adds `npm run -s check:engine`,
     `npm run build`, `npm run -s check:switches` and `npm run -s check:startup` before deploy, and the deploy step
     then passes `--no-build`.
   - At first this runs **for develop/staging only**, with a `workflow_dispatch` input `skip_gates` for a documented
     hotfix bypass.
   - The owner or integrator lands it through P1's process. If P0's `feat/p0-ci-unblock` lands first, rebase onto it.
   - Until it lands, the integrator runs the gates by hand for each wave (section 8.4).

**Tests.**
- check-share-render's v1 digest is unchanged, run in Node with the bundled source.
- check-share-publish is green, including its new row.
- check:switches share rows (publish, /s, /e, README, redraw) pass on the built Worker with ASSETS-backed art. The
  harness already binds ASSETS to `dist/client` (switch-worker.ts:159).
- New: a Worker byte-compare. Publish `v3-01-plant-ai-quality` and compare the stored `r1/page.html` bytes with Node
  `renderPresentation`. WS-F adds this row; WS-E supplies the helper.
- check-startup is green.

**Done when:**
- exit 8 is green and the RSC art copy is gone, with every share path green;
- the browser-matrix workflow and the smoke script exist and have run in dry mode (`--dry-run` prints the requests);
- `wip/p2-E-ci` is ready for review.

---

### WS-F EXPLAIN flag, lesson route and tab, matrix rows, lesson eval (L, ~8–9 days). Branch `wip/p2-F-lesson`. Exit criteria 7, and the EXPLAIN rows of 4 and 5

**Files.**

**Add:**
- `lib/architecture/lesson.ts` and `lib/architecture/lesson-prompt.ts`.
- `scripts/eval-lesson.ts`. It is live-only and never runs in CI.
- `scripts/fixtures/lesson/`:
  - `topics.json` (20), `outlines.json` (10) and `scripts.json` (10). Each item is
    `{id, kind, text, domain, prohibit:IconId[], softwareAllowed:boolean}`.
  - `vaccine.topic.txt`, holding "How a vaccine trains the immune system".
  - `vaccine.draft.txt`: 12–16 plain lines, 120–250 words.
  - `vaccine.ir`: compact IR citing `[L1]…[Ln]` of the draft, with domain=health and roles.
  - `invalid.ir`: an answer that fails validation (one concept, no relation), for the fallback rows.
- `docs/evaluations/lesson-2026-11/README.md`, written when the eval runs.

**Change:**

| File | What changes |
|---|---|
| `app/api/generate/route.ts` | Detailed below |
| `app/api/me/route.ts:26` | In the signed-in branch, add `...(explainFor(account,setting)?{explain:true}:{})` |
| `lib/architecture/provider.ts` | `Extract` opts (:28), `ExtractorOptions` (:29), `compact` (:30), `viaClaude` (:32), the `compactOnly` chain in `generateWithFallback` (:40-69), `generateLessonWithFallback` (section 3.9). `stages` (:76) is unchanged: the draft uses its `vision` slot |
| `lib/architecture/generate-compact.ts` | :115 `generateCompact` gains `opts`; :53-85 acceptLine passes the profile to :69; :47 adds `domain` to IconReport only under profile 2 |
| `lib/architecture/claude.ts` | `generateCompactViaClaude` (:204) gains `opts` and passes it to `generateCompact` (:206); `draftLessonViaClaude` is added beside `transcribeImageViaClaude` (:216). `unavailable()` and `finished()` stay private |
| `lib/commerce/ledger.ts:271` | `input: 'text'\|'image'\|'lesson'`. No migration: jobs.input is free text |
| `components/studio/studio-tab.tsx` | Detailed below |
| `config/staging.json` | `vars.EXPLAIN='staff'` |
| `config/production.json` | Nothing in P2: EXPLAIN stays unset, which means off |
| `scripts/anthropic-mock.ts` | Scenes for the draft |
| `scripts/check-claude.ts` | Its Luna stand-in (:22-32) gets a non-stream lesson-draft branch, keyed on the `LESSON_SYSTEM` marker |
| `scripts/switch-worker.ts:56` | `luna()` gets the same lesson-draft branch |
| `scripts/check-switches.ts:441-442` | R21 rows |
| `scripts/check-switches-browser.mjs` | Browser rows; `ENGINE=chromium\|webkit\|firefox` picks the playwright-core launcher (:18, :34), with Chromium and `/opt/pw-browsers` as today's default |
| `scripts/check-explain.ts` | Lesson unit tests |
| `docs/ops/environments.md` | The EXPLAIN switch: values, staff detection, "change production through a config PR, never the dashboard or a secret" (D1) |

The route changes, in `app/api/generate/route.ts`:
- **Line 38, after `bodyJson` (:37).**
  `const lesson = body.lesson!==undefined && explainMode(setting)!=='off' && explainFor(await accountForWallet(db,wallet.id),setting) ? parseLessonBody(body.lesson) : null;`.
  - With the mode off, this makes no D1 query.
  - Then: `if(lesson && (body.document!==undefined || fromImage)) throw new HttpError(400, LESSON_COPY.both)`.
- **Lines 39 and 42.** The 80-character and MAX_CHARS checks become `if(!lesson && …)`.
- **Line 61.** `input` becomes `'lesson'` when `lesson` is set.
- **Line 72.** Add `let pre:{usage:Usage;primaryUsage?:Usage}|undefined`, holding the picture's reading or the lesson
  draft.
- **Lines 76-79 for a lesson.**
  1. `const draft = lesson.kind==='script' ? null : await draftWithFallback(lesson,keys,deadline,budget,claude)`;
     then `pre = draft ?? undefined`.
  2. `document = draft ? draft.document : scriptDocument(lesson.text)`.
  3. `result = await generateLessonWithFallback(document,keys,deadline,budget,{emit:build,claude,rescueUsd})`.
  4. `result.architecture = finishExplain(result.architecture, result.icons ?? [])`.
  5. `result.lesson = {kind:lesson.kind, drafted:!!draft, script:document}`.
  6. `spend = stages(result.lead, leadModel(result.lead), result, pre, true)`.
  7. `if(pre) result.usage = {...result.usage, costUsd: result.usage.costUsd + pre.usage.costUsd}`. This mirrors :79,
     so :99 records the draft's cost too.
- For images, `pre = vision`, and lines 76-79 are otherwise unchanged.
- **Lines 87-88, the catch.** `stages(lead,leadModel(lead),e,pre)` and
  `billed = !!(usage||pre||e?.primaryUsage)`. A failure after a successful draft therefore records the draft's spend
  in `recordJob`, including the free-pool accrual and the $60 breaker.
  - An unusable draft throws `UnusableInput` carrying its own usage, before `pre` is set, so it is never counted
    twice.
- **Lines 92-96.** Error copy for lesson requests says "lesson" instead of "document". The document copy is
  unchanged.
- **Draft time limits.** 30 s on Claude, then 45 s on Luna. The extraction window is
  `min(150 s, deadline − elapsed − 15 s)`.

`parseLessonBody` (section 3.9) enforces:
- topic: ≥3 words and ≤300 characters, else `short`;
- outline and script: ≥3 non-empty lines and ≥80 characters, else `shortText`; outline ≤8,000 characters and script
  ≤80,000, else `long`.

So no lesson reaches `generateWithFallback`'s 80-character check (provider.ts:41) or generate-compact.ts:116 with too
little text. Those throw a plain Error, which the route would report as a misleading 503 after the reservation.

The studio-tab changes, in `components/studio/studio-tab.tsx`:
- `MODES` (:25) adds `['lesson','Lesson']`, but only when `me.explain`.
- The lesson panel has a Topic/Outline/Script segmented control and a textarea. Placeholder: "How a vaccine trains the
  immune system". Helper: "A topic of three words or more, an outline, or a script. One credit. The drafted script is
  shown so you can check it."
- Copy must pass check-pricing.ts:82-92. Do not use "any topic", "explain anything" or "show how anything", and do not
  use the words sound, audio, music, voice or 4K.
- `ready` (:167) for lessons mirrors `parseLessonBody`'s minima.
- The payload `{lesson:{kind,text}}` goes into `generate()` (:99-110), and `inputKey` fingerprints kind+text.
- After a lesson draws, the source panel shows `result.lesson.script`, badged "AI-drafted script" when `drafted`.
- Wiring for other workstreams, which F owns because this file is F's:
  - `importSource(text, filename, {resolver: me?.explain?'domain':'legacy'})` (:117, :138);
  - the upload sniff (:125) becomes `[12]`.
- **Document generations are not touched.** `arrive(data.architecture)` at :106 stays as it is (D2).

**LESSON_SYSTEM content.** Plain-sentence lesson lines, one fact per line, 8–16 lines, 120–250 words, no bullets or
numbering, no claims beyond the topic. A topic outside education gets a short neutral script; no refusals are needed.
- The first line is the marker `ARCHIE LESSON DRAFT v1`.
- The prompt must be ≥3,200 characters. That clears the mock's `ceil(JSON({model,ttl,system}).length/4) ≥ 512` rule
  (anthropic-mock.ts:45), with margin for real tokenisation.
- The live run confirms it with `count_tokens` (section 9).

**The draft call** (`draftLessonViaClaude`). `messages.create`, non-stream:
- `system: [{type:'text', text:LESSON_SYSTEM, cache_control:{type:'ephemeral', ttl}}]`, where `ttl` comes from
  `CLAUDE_CACHE_TTL` (`off` sends no breakpoint);
- `thinking: claudeThinking(model)`;
- `output_config: {effort:'low'}`;
- `max_tokens: 1200`;
- the budget is reserved with `budget.allow('lesson draft', claudeRate(model,cache), estimateTokens(...), 1200, 400)`;
- errors go through `unavailable()`, and the stop reason through `finished()`;
- then `lessonDocument(text, input, usage)`.

**Tests.**

**check-explain.ts:**
- `explainMode`: off, staff, on, beta, `' STAFF '`, empty, and garbage values;
- `explainFor` with an admin, a non-admin and a null account, under each mode (null is false under `on`);
- `parseLessonBody` bounds and copy, including a 2-line script and a 70-character outline;
- `lessonDocument`: strips bullets and numbering, empty lines and `[Ln]`; caps at 40 lines; throws `UnusableInput`
  under 3 lines or 80 characters, carrying usage;
- `scriptDocument` is deterministic.

**check-claude.ts**, new sections 27–34:
- **27.** Draft request shape: cache_control TTL, thinking disabled on Haiku, effort low, max_tokens 1200.
- **28.** Draft fallback. 529, refusal, max_tokens and timeout each fall back to the Luna draft once; Luna also
  failing gives ProviderUnavailable.
- **29.** `LESSON_SYSTEM` is at least 3,200 characters, and the mock caches it: cache_creation on the first call,
  cache_read on the repeat.
- **30.** Exit 7 against the mock.
  - The vaccine topic gives 2 Anthropic calls.
  - Every `node.evidence` is a verbatim line of `vaccine.draft.txt`.
  - Profile-2 icons include 0 software-family icons and none from the vaccine fixture's `prohibit` list
    (injection_mold, reactor, service, external, episodic).
  - The architecture has `subject==='general'`.
  - **Projected cost.** Run with the real prompt sizes; the mock reports usage of 400 output tokens for the draft and
    900 for the extraction, plus actual input tokens. Assert ≤$0.003 at Haiku list prices (claude.ts:21-26). Also
    assert that `result.usage.costUsd` equals the sum of both calls.
- **31.** The script kind makes 1 call.
- **32.** The sha256 of `COMPACT_SYSTEM` is frozen. This guards against prompt drift (D2).
- **33.** The lesson extraction chain, through `generateLessonWithFallback` with stub Extracts:
  - Claude present: the fallback is `luna-compact` with profile 2;
  - Claude null: there is no fallback, and the error surfaces with `lead:'luna'`;
  - in both, `legacy` is called 0 times.
- **34.** Without `compactOnly`, `generateWithFallback` builds exactly today's chains (names and order) for every
  combination of `extractor` and `claude`.

**check:switches.** Replace the `notApplicable` at check-switches.ts:442 with real checks for EXPLAIN. DEPICT and
EXPLAINERS stay not-applicable. The rows:

| Row | Scenario | Assertions |
|---|---|---|
| R21-off | EXPLAIN unset or `off` | `/api/me` has no `explain` key. A `{lesson}` body gets 400 with today's exact 80-character copy, 0 jobs rows, 0 Anthropic calls and 0 Luna calls. A document draw is unchanged. |
| R21-unknown | `beta`, `yes`, `' staff '` | `beta` and `yes` read as off. `' staff '` is trimmed and lower-cased, so it reads as staff. Unknown values are logged once. |
| R21-config | the config files and runbook | `config/staging.json` has `vars.EXPLAIN='staff'`. `config/production.json` has none. Neither lists EXPLAIN under `secrets` or `required_secrets`. docs/ops/environments.md says production changes go through a config PR. |
| R21-anon | `on`, anonymous wallet | `/api/me` has no key. A lesson body gets today's 400. |
| R21-staff-user | staff, non-admin | Identical to off, status and body. |
| R21-staff-admin | staff, `ADMIN_EMAILS` match | `/api/me` has `explain:true`. A topic lesson returns 200 SSE with a result. 2 Anthropic calls, and their bodies are asserted: cache_control and TTL, thinking, effort. 1 credit reserved and finished. `jobs.input='lesson'`. `cost_micros` within 1% of the mock math for **both** calls (`near()`). Evidence ⊂ script lines. |
| R21-on | on, any signed-in user | As staff-admin. |
| R21-script | kind=script | 1 Anthropic call. |
| R21-short | topic of 2 words (allowed viewer) | 400 with `LESSON_COPY.short`, 0 reservations. |
| R21-short-text | a 2-line script, a 70-character outline | 400 with `LESSON_COPY.shortText`, 0 reservations. |
| R21-both | lesson plus document, lesson plus image | 400 with `LESSON_COPY.both`, 0 reservations. |
| R21-unusable | the mock draft returns 1 line | 422 unusable, credit released, the job row carries the draft's cost. |
| R21-extract-fallback-luna | FORCE_LUNA, the compact answer is `invalid.ir` twice | 422 invalid, credit released. 1 non-stream draft call and 2 Luna compact stream calls; **0 TypeSafe calls and 0 full-graph (legacy) Luna calls**. The job's cost covers the draft and both attempts. |
| R21-extract-fallback-claude | Claude leads, `invalid.ir` twice | Luna compact once as the fallback; its IconReports carry `domain` (profile 2); 0 TypeSafe calls; 200 with `fallbackUsed:true`. |
| R21-forceluna | lesson with FORCE_LUNA (extends R4) | 0 Anthropic calls; 2 Luna calls: a non-stream draft, then a compact stream. |
| R21-paused | lesson with GENERATIONS_PAUSED=true (extends R12) | 503 paused before any reservation. |
| R21-fault | draft fault matrix (extends R7) | 529, refusal, max_tokens and timeout each go to the Luna draft once. Both failing gives 503 and a refund, and the job row keeps both drafts' cost. |
| R21-budget | worst-case lesson chain (extends R11) | The cost stays within $0.05 (Espresso) or $0.08 (paid). |
| R21-doc-identical | an admin under EXPLAIN=on, against EXPLAIN off, drawing the same document and the same image | Anthropic and Luna request bodies are byte-identical. The response JSON is identical apart from `latencyMs` fields, `balance` and the job id. The `icons` entries have no `domain`. |
| R21-cs-read | `persist` boot with EXPLAIN=staff; the admin publishes `cs-civic.v2.archie.json`; then a `fresh:false` boot on another port with EXPLAIN unset | Publish 201. The stored `r1/page.html` equals Node `renderPresentation` (WS-E helper). After the reboot, `/s/<id>`, `/e/<id>`, `/s/<id>/animated.svg` and `/s/<id>/project.json` (version 2, shapes kept) all serve. The port change forces a redraw, and the redraw equals Node for the new origin. **Exit 4, Worker half.** |
| R21-cs-publish-refused | EXPLAIN unset; then EXPLAIN=staff as a non-admin; then anonymous under `on` | POST `/api/shares` with a v2 body gets 400 "This diagram is not a valid studio project.", byte-identical to the response for the same body at base. 0 R2 writes. Under off, 0 D1 queries beyond today's. |
| R21-golden | publish `prometheus` with EXPLAIN off, and as an admin with on | Stored page.html identical. **Exit 5, Worker half.** |
| §11 | "Recommendation §11" | Gains the input value `lesson`. |

**check-switches-browser.mjs** (any engine):
- **off:** no Lesson tab, no chips, no kit shapes in the picker. An uploaded cs_ v2 project opens and draws its shape
  (the read path).
- **staff, non-admin:** same as off.
- **staff, admin:** the Lesson tab is visible. A topic lesson against the mock draws and shows "AI-drafted script".
  Chips and the shortlist are visible, and picking a candidate clears the chip.

**eval-lesson.ts** (live; runs only after owner approval).
- Arms: `haiku`, which needs `ANTHROPIC_API_KEY` or `STAGING_ANTHROPIC_API_KEY`, and `luna`, which uses
  `OPENAI_API_KEY`.
- It runs the same functions as the route over the 40 items plus the vaccine topic.
- First it calls `count_tokens` on `LESSON_SYSTEM` (free), and fails if the result is under 512.
- Cap: $1, and it aborts when the cap is reached.
- Metrics:
  - grounded share (must be 100%);
  - prohibited count (0);
  - software-family icons on items with `softwareAllowed:false` (0);
  - mean cost per lesson (≤$0.003);
  - cache read share;
  - p50 and p95 latency.
- It writes `docs/evaluations/lesson-2026-11/{README.md,results.json}`. This is the §5.3 Lesson gate, and the live
  half of exit 7.

**Done when:**
- check-explain, check-claude and check:switches (the whole cumulative matrix) are green;
- the browser rows pass on Chromium;
- `eval-lesson.ts` is ready to run.

**Exit 7 is met only when** `eval-lesson.ts` has run live with 100% grounding, 0 prohibited and a mean ≤$0.003 on the
haiku arm, **or** the owner signs off in writing on the projected cost of check-claude section 30. Until then the P2
exit report lists exit 7 as "projected, not measured".

---

## 5. Check map: which test proves which exit criterion

| Exit | Test | Where | Workstream |
|---|---|---|---|
| 1 | `check-resolver.ts`: 66 traps with prohibited = 0 under profiles 1 and 2; profile 1 = snapshot over every corpus; founder77 under profile 2 with prohibited = 0 and wrong-exact = 0 on the dev cases and 0 prohibited on the extras, reviewed by the owner, held-out scored once and, by the founder's decision (A), held to that first score (1 prohibited, 0 wrong-exact; never worse, in total or case by case) (`docs/evaluations/founder-set-2026-11`) | check:engine | A |
| 2 | `check-kit-golden.ts`: port == JS for 193 × 12; ≥178 icons match all 12 variants; the miss set is fixed; mono closure | check:engine | B |
| 3 | `check-shapes.ts`: 6 specs × 6 states pass G0–G5 and G7; mean clean ≤2,500 B; deterministic; ids and bytes frozen; owner sign-off on `shapes.html` (given 19 Oct 2026) | check:engine + owner | C |
| 4 | `check-explain-render.ts` (Node: save, open, SVG, HTML, presentation, README, deletion); `check-share-render` v2 digest; R21-cs-read (Worker /s, /e, README, project.json, redraw after the flag goes off); `check-shapes-browser.mjs` (SVG, PNG, HTML and GIF bytes, MP4 frame hashes) | check:engine; check:switches; check:shapes:browser | D, with C, E and F |
| 5 | `check-render-golden.ts` (20 projects + 4 non-software fixtures × 17 variants, EXPLAIN off and on, static guard); check-share-render v1 digest unchanged; R21-golden; R21-doc-identical; the browser off-vs-staff export comparison | check:engine; check:switches; browser | 0, D, F |
| 6 | check-ir water-cycle icons and subject; check-explain-render water-cycle captions on every surface, plus `surfaceCopy` and its grep guard | check:engine | A, D |
| 7 | check-claude sections 30 and 33 (mock, grounded, 2 calls, projected ≤$0.003, compact-only chain); R21-staff-admin and R21-extract-fallback-*; `eval-lesson.ts` (live, or the owner's sign-off on the projection) | check:engine; check:switches; manual live | F |
| 8 | `check-startup.ts` (a)–(h); deploy.mjs startup parse on staging | check:startup | E |

### 5.1 Phase-exit gates beyond the 8 criteria (phase-plan.md:198)

| Gate | Harness | Where it runs | Who |
|---|---|---|---|
| Cumulative `check:switches` | scripts/check-switches.ts | integrator, on the built Worker, every wave | F (rows), integrator |
| `check:switches:browser` and `check:shapes:browser` on Chromium, WebKit and Firefox | `ENGINE=` in both scripts; `.github/workflows/browser-matrix.yml` installs the 3 engines | Chromium in this environment; all 3 on a GitHub runner via `workflow_dispatch` | F and D (scripts), E (workflow); the owner approves the run or waives WebKit and Firefox (section 9) |
| Staging smoke | `scripts/smoke-staging.mjs` (`npm run smoke:staging`) | the owner's machine, against staging, with an admin cookie | E writes it; the owner runs it (section 9) |

**Final `check:engine`.** The integrator composes it in this order:

```
check-ir → check-import → check-facts → check-budget → check-resolver → check-compact → check-claude →
benchmark/diagram-lint --gate → check-render-golden → check-explain → check-kit-golden → check-shapes →
check-explain-render → check-art
```

Each entry runs as `node --import tsx scripts/<name>.ts`.

**Checks that must stay green on every wave and are not otherwise touched:**
- `check:web`: check-render-markers, check-edge, check-legal
- check-studio
- check-share-render
- check-shares
- check-share-publish
- check-share-kit
- check-story (`check-story.mjs`)
- check-video
- check-persistence
- check-pricing (the copy guard)
- check-security
- check-payments
- check-admin
- check:switches (cumulative)

---

## 6. What stays byte-identical with EXPLAIN=off, and how it is proven

**The 20 saved projects** are:
- the 19 files `public/examples/*.json`: cluster-pipeline, deno, dify-ai, dify-deployment, dify-execution-flow,
  dify-frontend, dify-process, dify-ux-flow, lettuce, prometheus, prometheus-detailed, rust-analyzer, tauri,
  tauri-detailed, and v3-01 to v3-05;
- `docs/evaluations/consistency-article/consistency.archie.json`.

check-ir.ts:10 and diagram-lint.ts:52-54 use the same list. All 20 count as software under render.ts:283. None carries
`subject`, `shapes`, `shape` or `rep`. The four extra golden fixtures (WS-0) cover today's non-software v1 diagrams.

**Identical with the flag off:**

| What | Proof |
|---|---|
| Every render surface for v1 projects, software and non-software: SVG, canvas, palettes, mono, badge, HTML, presentation page and embed, README, still, card, carousel, player config, IR text, `project()` bytes, parse and `publicProject` bytes | check-render-golden, digests frozen at 8a68dbc |
| Stored share renders | check-share-render v1 digest; `RENDER_VERSION` stays 1 |
| `/api/me` JSON (no new key) | R21-off, R21-staff-user, R21-anon |
| `/api/generate` for document and image bodies: requests to the models and response JSON, including the `icons` entries (no `domain` field), **for admins under `on` too** | existing R-rows; R21-doc-identical |
| A `{lesson}` body: today's 400, 0 calls, 0 reservations | R21-off |
| A version-2 body at POST `/api/shares`: today's 400, no extra D1 query | R21-cs-publish-refused; check-share-publish |
| Model prompts, `COMPACT_SYSTEM` included | check-claude section 32 hash |
| `resolveIcon` default profile, over every concept corpus in the repo | profile1-snapshot |
| The generation chains for documents and images | check-claude section 34 |
| All 9 instant-import formats, including pasted Archie IR (legacy resolver) | check-import, check-ir, golden `water-cycle-legacy` |
| Studio UI: no Lesson tab, no chips, no kit shapes | browser rows |

**Allowed to differ with the flag off:**
- The JS bundles change, because new code is added.
- The Worker's RSC output no longer bundles art (WS-E).
- v2 projects open and render, and stored v2 shares keep serving. This is the "cs_ read path always on".
- Wave-1 note: shares published after WS-E differ from earlier ones only inside the inlined minified `mountStory`
  in `page.html` and `embed.html` (renamed identifiers, about +53 bytes), because the Worker's chunks moved. Behaviour
  is identical, the README and `project.json` are byte-identical, and cached shares are untouched: nothing redraws
  them.
- Wave-2 amendment, **signed off by the founder (chat, 18 Oct 2026) and the WS-D owner (integrator)**: **MP4 frames and
  GIF bytes, for every project, version 1 included.** `lib/studio/video-export.ts` sets
  `text-rendering="geometricPrecision"` on its offscreen SVG (`wip/p2-D-mp4`), so that a page's first export equals
  later ones. Text in a video is now laid out at its own font size and scaled by the camera, instead of being laid out
  at the camera-scaled size. With the flag off, this changes:
  - text pixels along glyph edges, in every frame that shows text (cs-civic frame 45: 2,364 of 409,920 pixels);
  - the geometry the player lays out inside the video, because it now measures text at its own size: caption plate
    widths (prometheus at 480p: 256 to 257 and 258 to 259 units), caption positions and payload label widths. The
    snapshot markup differs in 90-99% of the snapshots of each of the 21 saved version 1 projects (the 20 above and the
    v1 lesson);
  - some caption line breaks. At the MP4 default (16:9, 1080p, 30 fps), each project exported first in a fresh page, 4
    of the 21 wrap one caption differently: dify-execution-flow ("Holds public merged stdout read by output / and
    pagination." becomes "... read by / output and pagination."), tauri and tauri-detailed ("Cross-platform WebView
    rendering library; / determines which webview is used." becomes three lines, "Cross-platform WebView rendering /
    library; determines which webview is / used."), and v3-01-plant-ai-quality ("Reviews the evaluation and may
    authorize / a revised setting." becomes "... may / authorize a revised setting."). At 480p and 12 fps (the GIF size
    for short projects; all 21 exported one after another in one page) 6 of the 21 do: those 4, v3-02-teacher-phenology
    and v3-04-sustainability-inventory;
  - GIF bytes for every project. MP4 container bytes were never stable (D11).

  Unchanged: every Node output (check-render-golden, check-share-render), the studio canvas (the attribute is only on
  the export's own SVG), the title and end cards (canvas text; their frames hash the same), and check-video's 1,198
  checks. There was no stable old video output to keep. A frame depended on what the page had drawn before (cs-civic:
  frames 44-45 of 325; v3-03-researcher-water: 46 frames and 65 snapshots' layout between a page's first and second
  export), and a caption's wrap on the export height (v3-02-teacher-phenology wrapped a caption in 2 lines at 480p and
  in 3 at 1080p; with the fix both heights wrap the same). Proof: the video step of check:shapes:browser (cs-civic first
  in 3 fresh pages, again in one and after two GIFs; v3-03-researcher-water first in a fresh page and again).
  Measurements: `scratchpad/p2rv-rootc-tools/logs` (e6, e8, e9: 480p) and `scratchpad/p2-M-tools/rv` (e1: heights; e4:
  1080p, summary in `e4-summary.txt`).

  Not taken: the version-2-only fallback; the founder chose the fix for all videos.
- CI gains steps, in the separate PR.

**With the flag on, the 20 projects are still identical, because:**
- they have no v2 fields, and the open path never re-resolves icons;
- check-render-golden runs with `EXPLAIN=on`;
- the static guard forbids any flag read in a render module;
- the browser comparison of off versus admin-staff, R21-golden and R21-doc-identical confirm it on real surfaces.

---

## 7. Bundle and startup budgets

| Measure | Baseline (8a68dbc) | P2 budget | How it is measured |
|---|---|---|---|
| Startup CPU, local | ~20 ms non-idle | <400 ms (hard); alert above baseline + 25 ms | `npx wrangler check startup --config dist/server/wrangler.json` (wrangler 4.92, offline) in check-startup |
| Startup reported by Cloudflare | 16 ms (scratchpad/ro/deploy-production.log:427) | <400 ms | deploy.mjs parses "Worker Startup Time"; a staging deploy fails at ≥400 |
| Art bytes in `dist/server` (marker scan) | 2 copies, 28.20 MB raw, ~1,028 KiB gzip | ≤ baseline (hard); expected after WS-E: 0 in RSC, 1 SSR copy (~14.08 MB raw) | check-startup marker scan |
| Art in the startup and route graph | index.js has none; route chunks for /s, /e, /api/events, /api/oembed, /api/shares and /api/admin/shares import art | index.js has none; none of those, nor /api/generate or /api/me, imports art | static import graph of the built chunks |
| Worker non-art code | baseline total gzip minus art gzip | ≤ +60 KiB gzip | check-startup |
| Client home page | art 14,080,083 B raw (~484 KiB gzip) | art (marker scan) ≤ baseline; non-art ≤ +40 KiB gzip | dist/client scan |
| Per-id art in static assets | none | exactly 385 files under `/art/<ART_VERSION>/`, each byte-equal | check-startup (h) |
| Cold first hit for /api/events and /s/\<id\> | 74 ms and 77 ms in Miniflare | report; hard cap 400 ms; expected to drop | Miniflare harness, median of 5 isolates |
| Heap from importing the /s route chunk | +65 MB (Node 22) | report, target ≤20 MB | Node import probe |
| Static assets | 7,099 files | +385 (art JSON); <8,000 in total | deploy.mjs count |
| Share CPU with shapes at the caps | n/a | publish render <40 ms; `project.json` parse <10 ms; cold compile of the registry reported | check-share-render |
| cs_ compile cost | n/a | ≤5 ms per spec and ≤30 ms for the registry, uncached, once the compiler has run in the isolate (median of runs); the first compile of an isolate ≤25 ms and the whole registry cold in a fresh process ≤45 ms median (the cold figures are bounded by exit 8's startup gate, which stays binding); at most 12 specs per project, registry only (wave-1 amendment). Wave-2 amendment: these limits apply at build and test time only (`scripts/build-kit-art.ts`, check-shapes), because no request compiles; the Worker, SSR and the client read the art drawn into `kit-art.json` (D7) | check-shapes timing |
| Kit art: the registry's drawn art, `lib/architecture/kit-art.json` (wave-2 amendment) | n/a | One copy per chunk, only in the chunks that draw (RSC shares, SSR render, client render; the file is 5.1 KiB gzip for the 6 shapes); its bytes count as code in the two non-art budgets; no shape compiler in any chunk of `dist/server` or `dist/client` | check-startup (j) |
| Subrequests per publish or redraw | R2 and D1 only | + at most 30 ASSETS fetches (one per library id, all 6 states in one file) | check:switches share rows count the fetches |

---

## 8. Order, parallelism and integration

### 8.1 Timeline in engineering days (3 weeks plus 2 buffer days)

If P2 starts on 20 Oct, day 15 is 7 Nov.

| Day | Work |
|---|---|
| 0 | **WS-0** is built and merged into `claude/kind-dijkstra-h8zoyu`. All other branches are cut after this. |
| 1–5 | Six streams in parallel:<br>- **A**: snapshot (day 1), founder77 draft and review sheet (days 1–2), **owner review (day 2–3)**, freeze, then profile 2, compileIr and IR v2.<br>- **B**: port and golden; tag `p2-B1` around day 3.<br>- **C**: spec and validate first; merges `p2-B1` around day 3; then primitives, build-shapes and shapes; tags `p2-C1` around day 6, with the 2-shape owner preview.<br>- **D**: Project v2 with pruning, nodeArt on the library path, `surfaceCopy`, honest rendering, the caption tests on a hand-built general architecture.<br>- **E**: baseline, build-art, the RSC split, loader, publish rule, check-startup, then the harnesses and the CI branch.<br>- **F**: lesson library and prompt, the provider chain, route, mock tests, /api/me, the tab. |
| 6–7 | **Wave 1 merges: B, then E, then A.** A's freeze commits must survive (`--no-ff`). Then run the full suite (section 5). |
| 6–10 | C finishes the shapes to budget and delivers the full sheet to the owner (day ~9). D merges `p2-C1`, wires cs_ through every surface, adds the v2 share digest and CPU rows, builds the chips UI, and adds check-shapes-browser. F adds the matrix and browser rows and writes eval-lesson. A scores the held-out third once. |
| 10–11 | **Wave 2 merges: C, then D.** Run the full suite. |
| 11–13 | **Wave 3 merges: F.** F needs A for profile 2, D for subject rendering and v2, and E for the share helper and the publish rule. Run the full suite and the cumulative check:switches. Owner reviews: shapes sign-off, chip UX. Run the live lesson eval if the key has arrived. Trigger the browser-matrix workflow if approved. |
| 14–15 | Fix-ups. The P1 sync (section 8.5). Deploy staging with `EXPLAIN=staff` (develop → staging, no earlier than 7 Nov), then the owner runs the staging smoke. Write the P2 exit report with every gate's output. Production keeps EXPLAIN unset. |
| 16–17 | Buffer for C, D or F, which are each 8–9 days on this path. |

### 8.2 What can start on day 1 and what must wait

- **Day 1, independent:** A (snapshot, list draft), B, D (library path, v2, honest rendering, copy), E, F (route,
  chain and library against the mock), and C's spec and validate.
- **Waits on the owner's founder77 review (D15 step 0):** A's freeze, and therefore all of A's tuning. A uses the gap to
  build compileIr `resolver:'domain'`, IR v2 and the water-cycle fixture.
- **Waits on WS-B tag p2-B1:** C's compile and primitives.
- **Waits on WS-C tag p2-C1:** D's cs_ surfaces, the v2 share digest and CPU rows, and check-shapes-browser.
- **Waits on WS-A merged** (all landed on 19 Oct 2026: WS-A at 3afb5f9, then `wip/p2-followups` at 8ecaa31):
  - D's water-cycle exit-6 test (until then it uses a hand-built `subject:'general'` architecture);
  - F's vaccine icon assertions (profile 2);
  - F's studio-tab use of the `importSource` opts.
- **Waits on D and E merged:** F's R21-cs-read, R21-cs-publish-refused and R21-golden rows.
- **Waits on owner input:** the live half of exit 7, the staging smoke, and the WebKit and Firefox run or waiver
  (section 9). The founder77 review, the exit-3 sign-off, LIC-5 and the exit-1 decision ((A) and (B)) were given on
  19 Oct 2026.

Builders may merge **only** the integrated base, or a **tagged milestone** of an upstream stream (`p2-B1`, `p2-C1`),
never an untagged tip.

### 8.3 File ownership (conflict hot spots)

| File | Owner | Others |
|---|---|---|
| `lib/architecture/render.ts`, `shapes.ts`, `palette.ts`, `node-art.ts`, `lib/studio/project.ts`, `story-player.ts`, `card.ts`, `video-export.ts`, `post-kit.ts`, `copy.ts`, `components/studio/diagram-studio.tsx`, `controls.tsx`, `share-dialog.tsx`, `build-preview.tsx`, `scripts/check-share-render.ts`, `check-studio.ts`, `check-render-markers.ts` | D | WS-0 changes render.ts :10-11 and :283, and the diagram-studio.tsx :38 prop, on day 0 |
| `lib/architecture/isometry-assets.ts` | WS-0 changes lines 1, 7 and 8; D changes the body | none |
| `lib/studio/presentation.ts` | D (publicProject, SHARE_LIMITS, shareProblem) | E (lines 12-13, REFS) |
| `lib/studio/shares.ts`, `share-page.ts`, `referrals.ts`, `refs.ts`, `lib/art/{worker,version,none}.ts`, `build/art-env-plugin.ts`, `vite.config.ts`, `cloudflare-env.d.ts`, `scripts/run-framework.mjs`, `deploy.mjs`, `check-share-publish.ts`, `smoke-staging.mjs`, `scripts/lib/share-fixture.ts`, `.github/workflows/*` | E | none; `share-page.ts` and `share-fixture.ts` were added in wave 1, and D asks E for any change there (surfaceCopy, share titles) |
| `lib/ir/**`, `lib/import/index.ts`, `scripts/check-resolver.ts`, `check-ir.ts`, `resolver-sheet.ts`, `fixtures/resolver/**`, `fixtures/ir/**` | A | none |
| `lib/shapes/kit/isogen.ts`, `mono.ts`, `check-kit-golden.ts`, `assets/isometry/*.md` | B | none |
| `lib/shapes/{spec,compile,validate}.ts`, `kit/primitives.ts`, `registry-data.json`, `assets/shapes/**`, `scripts/build-shapes.ts`, `check-shapes.ts`, `shape-sheet.ts`, `scripts/lib/shape-hash.ts` | C | none |
| `app/api/generate/route.ts`, `app/api/me/route.ts`, `lib/architecture/{lesson,lesson-prompt,provider,generate-compact,claude}.ts`, `lib/commerce/ledger.ts`, `components/studio/studio-tab.tsx`, `config/*.json`, `scripts/{anthropic-mock,check-claude,switch-worker,check-switches,check-switches-browser}.*`, `check-explain.ts` (after WS-0) | F | WS-0 changes studio-tab.tsx :207 on day 0; F makes the one-line studio-tab changes for A and D |
| `lib/architecture/model.ts` (types), `rep.ts`, `software.ts`, `lib/art/{source,bundled,default}.ts`, `lib/shapes/{types,id,prune,registry}.ts`, `lib/explain/flag.ts`, `check-render-golden.ts`, `fixtures/render-golden*` | WS-0 | none after day 0 (C only regenerates `registry-data.json`) |
| `package.json` scripts | everyone appends | the integrator writes the final `check:engine` (section 5) |
| `docs/ops/environments.md` | E (art, startup, rollback) | F (EXPLAIN section) |

### 8.4 Integration checklist for each wave

1. `git merge --no-ff wip/p2-<ID>` in the order given.
2. `npx tsc --noEmit -p .` and `npm run lint`, with no increase over the baseline.
3. `npm run -s check:engine` and `npm run -s check:web`.
4. check-studio, check-share-render, check-shares, check-share-publish, check-share-kit, check-story, check-video,
   check-persistence and check-pricing.
5. `npm run build`, then `npm run -s check:switches` (cumulative) and `npm run -s check:startup`.
6. After wave 2: `npm run check:shapes:browser`. After wave 3: `npm run check:switches:browser`.
7. Confirm check-render-golden is green, and that `scripts/fixtures/render-golden.json` and `share-renders.json` are
   unchanged since base: `git diff 8a68dbc -- <files>` shows nothing.
8. Record the outputs in the wave's merge commit message.

### 8.5 The P1 sync point

P1's paid-launch work changes `app/api/generate/route.ts`, `lib/commerce/ledger.ts`, `scripts/check-switches.ts`,
`scripts/deploy.mjs` and the deploy workflow on `develop` between about 22 Oct and 4 Nov. These are F's and E's hot
spots.
- P2 stays on its integration branch (`claude/kind-dijkstra-h8zoyu`) until the P1 exit and the 4–6 Nov freeze are
  over.
- Then the integrator merges `develop` into the integration branch once, resolves F's and E's files with their owners,
  and reruns the **whole** section 8.4 checklist, including the cumulative matrix.
- Only then does the integration branch go to `develop`, and from there to staging.
- `wip/p2-E-ci` (the CI gates) is the one exception: it is cut from `develop` and lands through P1's process.

---

## 9. Owner inputs

**Blocking, with what each blocks and when it is needed:**

| Input | Blocks | Needed by | Time |
|---|---|---|---|
| `STAGING_ANTHROPIC_API_KEY` (or `ANTHROPIC_API_KEY`) for the staging Worker and the local eval. Only `OPENAI_API_KEY` exists today | The **live** half of exit 7 (lesson mean cost ≤$0.003 measured, grounding on real Haiku output, `count_tokens` ≥512 for `LESSON_SYSTEM`) and the §5.3 Lesson gate. The route is built and tested on the mock regardless. **Without the key, exit 7 is not met unless the owner signs off on the projected cost in writing** | day ~11 | 10 min |
| Approval to spend on the live lesson eval: Haiku ≈$0.10–0.30, Luna ≈$0.05, hard cap $1 | Running `eval-lesson.ts` | day ~11 | — |
| `ADMIN_EMAILS` set on the `archie-anie-staging` Worker as a secret. Staging config lists no admin, so `EXPLAIN=staff` admits nobody there without it | The staging smoke | day ~13 | 5 min |
| Running the staging smoke (`npm run smoke:staging`) with an admin cookie; it spends a few cents of model time | The phase-exit staging smoke | day ~14–15 | 15 min |
| Either approve one `workflow_dispatch` run of `browser-matrix.yml` (WebKit and Firefox cannot run in this environment), or sign a written waiver for WebKit and Firefox in P2, covering the browser half of exit 5 | The phase-exit browser gate on 3 engines (phase-plan.md:51, :198) | day ~13 | 5 min |
| Confirm the Cloudflare account is on **Workers Paid** (the P0 owner action). The repo only checks free-plan limits (environments.md:396-397, the "Free Worker" comment at shares.ts:47) | Deploying the ASSETS-backed share path to **production**. It does not block staging or the build | before the first production deploy carrying P2 | 2 min |

**Done:**

| Input | Given | Recorded in |
|---|---|---|
| Review of the founder77 lists on `founder77.html`: every `prohibit` list, and every `accept` list that allows an exact match (D8, D15 step 0) | The founder, in chat on 19 Oct 2026: approved as is ("1 and 2 approved"; item 1 of the integrator's message). It came before the freeze, and no list changed | `reviewedBy` in the freeze commit (619c7d2 on `wip/p2-A-resolver`); D15; section 12 |
| Review of the 6 spike shapes on the HTML contact sheet `shapes.html` (6 states at 24, 32 and 64 px, next to their library neighbours): the exit-3 sign-off | The founder, in the same message (item 2) | WS-C "Done when", with the six ids; section 12 |
| **LIC-5**: the icon licence written down in `THIRD_PARTY_NOTICES.md` (R9; phase-plan.md:326) | The founder's statement, in the same message | `THIRD_PARTY_NOTICES.md`, "Isometric icon library and kit shapes (LIC-5)"; `assets/isometry/README.md`; risk 16; section 12. Publishing cs_ shapes on staging (`smoke:staging --with-shapes`) and a production EXPLAIN value other than off no longer wait on it. D16 still keeps v2 publishing to explain viewers in P2 |
| **The exit-1 decision** (D15 step 4): f03 "Water from roots", drawn as well, which its list prohibits; the reading of exit 1; the held-out exposures | The founder, in chat on 19 Oct 2026 at 13:04 UTC, answering two questions: (A) "Record the miss, fix in P3": exit 1 passes with the held-out third's first score frozen (1 prohibited, f03; 0 wrong-exact), and it may never get worse; the general water rule moves to P3, measured on a fresh held-out set; the held-out third is not re-scored for tuning. (B) "Accept and record": the held-out exposures stay listed beside the score | `docs/evaluations/founder-set-2026-11/README.md` ("Founder decisions, 19 Oct 2026", "The exit-1 gate", "Carried to P3"); `scripts/check-resolver.ts` (cd1b67c, 818e90b); the WS-A merge 3afb5f9; section 12. The integrator accepted exposure items 10 and 11, which (B) does not cover |

**Can wait:**

| Input | Effect while missing |
|---|---|
| Status-chip UX review (screenshots around day 10) | Needed before EXPLAIN goes beyond staff. Does not block P2 |
| The v3 icon source archive | Optional. If it arrives, B adds it and the golden ceiling rises above 178, and Person v2 is recovered. The gate stays ≥178 |
| Acknowledging the defined terms: D1 (no `beta`), D1b (400, not 404), D8 (list A), D11 (MP4 = frame hashes), D10 (size basis), D15 (held-out protocol), D16 (staff-only v2 publishing), D17 (registry-only shapes) | The builders follow the defaults |
| Flipping production `EXPLAIN` to `staff`, by a `config/production.json` PR | After the P2 exit (LIC-5 is done) |
| The 30-day pricing review around 5 Dec | Outside the build |

---

## 10. Risks

1. **Golden has zero slack.** 178 is both the gate and the ceiling, and a single float or ordering slip in the port
   fails exit 2.
   - *Mitigation:* the port must equal the JS output for 193 × 12; the miss set is fixed; there is no rounding or
     formatting cleanup.
2. **The two resolver gates interact.** Making the water cycle free of software icons can introduce prohibited picks,
   such as Ocean→coral_reef.
   - *Mitigation:* profile-2 REQUIRES and WHOLE_PROCESS rules; tuning only on dev; re-run the 66, the 77, the snapshot
     and check-import after every step.
3. **The held-out third fails after its single scoring.**
   - *Mitigation:* the D15 protocol (general rules only; the first score is kept; the owner decides). This can delay
     exit 1.
   - **Happened, and decided on 19 Oct 2026.** The score had 1 prohibited pick (f03). The founder's decision (A)
     freezes that score as the floor, and the water rule moves to P3 (section 12).
4. **The spike shapes cannot meet the gates and budget.** They fail G2 and G4 as drawn and average 4,680 B against
   2,500 B, and the spike needed 4 critique rounds.
   - *Mitigation:* C is sized L, Béziers and arcs replace polylines, the owner previews 2 shapes at day 6, and the full
     review happens around day 9–10. The owner may accept fewer than 6 only by changing exit 3.
5. **The ShapeSpec vocabulary is too narrow** for gavel, hospital_bed, seedling or leaf.
   - *Mitigation:* the schema may change until C merges; afterwards D5 and D17 apply.
6. **A per-id art loading gap on the Worker** means some RSC path renders without preloading, which gives a 500.
   - *Mitigation:* only `shares.ts` renders in RSC, and both of its draws go through `withArt` with retry;
     check-startup (c) and (d); all share rows in check:switches.
7. **The RSC split depends on Vite's environment name** (`rsc`, vite.config.ts:67). A vinext or plugin upgrade that
   renames it would quietly put the art back.
   - *Mitigation:* check-startup (b) fails if any RSC chunk holds art; the plugin logs the environments it saw at
     build time.
8. **Project v2 under rollback.** On a pre-P2 Worker:
   - a v2 file fails to parse in the studio;
   - a v2 share returns 503 on `/s/<id>/project.json` and on a lazy first README view (shares.ts:151, :165);
   - its stored `page.html` and `embed.html` still serve from R2.

   *Mitigation:* only staff create v2 during P2; the v1 bytes are untouched; rollbacks are short; docs/ops lists
   these effects by surface.
9. **Grounding is circular.** Haiku drafts the very script the extractor cites. "Every concept cites a script line"
   holds by construction, but says nothing about scientific accuracy.
   - *Mitigation:* the script is shown and badged "AI-drafted", and the topic stays at staff. Accuracy review is P3/P6
     (R26).
10. **The lesson time budget.** Draft plus Luna draft plus extraction can approach the 240 s deadline.
    - *Mitigation:* the draft limits of 30 s and 45 s, and the shortened extraction window.
11. **Production runs on Luna.** With `MODEL_PROVIDER=luna`, a staff lesson in production uses Luna for both calls,
    with no fallback after the compact repair (D13). The Haiku cost gate can only be measured on staging or in the
    eval.
12. **CI does not gate yet.** `deploy.yml` runs neither check:engine nor check:switches.
    - *Mitigation:* the separate `wip/p2-E-ci` PR, staging-first with a documented bypass; until then the integrator
      runs them by hand.
13. **WebKit and Firefox.** They cannot run in this environment.
    - *Mitigation:* the browser-matrix workflow on a GitHub runner, or the owner's written waiver (section 9).
14. **The overlap with P1.** Starting now overlaps launch hardening.
    - *Mitigation:* everything is dark and byte-identical; the P1 sync point (8.5); the 4–6 Nov freeze is respected;
      the owner's P1 review time comes first.
15. **Founder review bottleneck (R12).** P2 needs about 3–4 owner hours: lists, shapes, chips, decisions, keys,
    smoke, licence.
    - *Mitigation:* every review has a fallback or a non-blocking path, except the shape sign-off and LIC-5. Both were
      given on 19 Oct 2026, together with the founder77 review.
16. **Licence (R9).** cs_ shapes derive from isogen and would travel inside shares.
    - *Mitigation:* D16 keeps v2 publishing to explain viewers, production EXPLAIN stays off, and LIC-5 is blocking for
      any cs_ publish.
    - **Closed on 19 Oct 2026 (LIC-5 done).** `THIRD_PARTY_NOTICES.md`, "Isometric icon library and kit shapes
      (LIC-5)", records from the founder's statement in chat that the icon library, its generator and TypeScript port,
      and the kit shapes are the founder's original work, made with the help of AI agents, and not third-party
      material. A cs_ publish and a production EXPLAIN value other than off no longer wait on the licence. D16 and
      production EXPLAIN off still hold through P2, on their own grounds.
17. **The registry is append-only.** A careless edit of a shipped spec would orphan stored projects and shares.
    - *Mitigation:* build-shapes refuses to drop or alter an existing id; check-shapes compares against the committed
      golden; `retired/` keeps old specs renderable. Ids are computed in Node with `node:crypto`, so no new crypto code
      runs on a request path.
18. **A remixed v2 share cannot be republished by a non-explain viewer** in P2 (D16).
    - *Mitigation:* this is documented; P3 opens v2 publishing with the beta flag step (LIC-5 is written down since
      19 Oct 2026).

---

## 11. Open questions (the defaults above apply until answered)

1. Is founder list A canonical, with the 3 list-B prohibited picks as extras (D8)? Or should both lists, about 150
   concepts, be in scope?
2. May "byte-stable MP4" mean identical pre-encode frame hashes plus a byte-identical GIF (D11)?
3. When the flag denies a lesson, should it get today's 400 (D1b) or the switch text's 404?
4. Is `beta` dropped from EXPLAIN in P2 (D1)? The phase plan says off/staff/on; switch-matrix.md and check-switches.ts
   say off/staff/beta/on.
5. Should a user-supplied script skip the draft call (1 call, D13)? Or should every lesson be normalised by a draft
   call (always 2)?
6. Should Luna-led lessons get a second compact attempt on another model? The default (D13) is no: Luna compact plus
   its repair, then a 422 with the credit released.
7. Should the other 8 tier-0 importers adopt the domain resolver? The default is no in P2. A global swap would change
   15 of 37 icon-less importer concepts.
8. G2 grid: is a 0.5-unit grid acceptable, given that the design text said "2-unit grid"? Is the closed stroke set in
   G4 right?
9. Until Person v2 arrives, is it acceptable to draw worker and official roles (nurse, chef, legislator) as a
   `customer` person with status generic?
10. Is the held-out protocol (D15), including the integrator fallback for the list review, acceptable as the way exit 1
    is decided? **Answered on 19 Oct 2026:** the founder reviewed the lists himself (no fallback), and decided exit 1 by
    decisions (A) and (B) (section 12).
11. Does P2 start now, overlapping P1? Or does it wait for the P1 exit on 5 Nov? This plan works either way; the P1
    sync point (8.5) applies in both cases.
12. Is the honest-mode copy right ("HOW IT WORKS", "Animated diagrams that tell the story", "Diagram", "ANIMATED, STEP
    BY STEP", "Animate your own diagram", "Diagram animation")?
13. Is it acceptable that in P2 only explain viewers can publish v2 projects (D16), so that a non-admin who remixes an
    admin's lesson share cannot republish it until P3?
14. Is `MAX_SHAPES = SHARE_LIMITS.shapes = 12` right for P2 (D17)?

---

## 12. Changes after review

Two reviews checked the plan against the code at 8a68dbc. Each item below says what changed. Every blocking item is
resolved.

**Blocking items, review 1**

| Item | Resolution |
|---|---|
| Lesson extraction could fall back to the full-graph Luna path, bypassing profile 2, when Luna leads; the profile reached no compact call; claude.ts was wrongly listed as unchanged | D13 and §3.9: `generateLessonWithFallback` is a compact-only chain, implemented as `compactOnly` inside `generateWithFallback` (not `implementations`, which turns Claude off at provider.ts:44). `iconProfile` is threaded through `Extract`, `compact`, `viaClaude`, `generateCompactViaClaude` and `generateCompact`, and the declined and fallback calls (:60, :64) carry it. claude.ts gains `draftLessonViaClaude` and an `opts` parameter. New: R21-extract-fallback-luna and -claude, and check-claude sections 33–34. |
| The whole-process cap did not remove Calvin cycle→water_cycle, which is prohibited at any status | WS-A step 4: WHOLE_PROCESS label cues decide whether such an icon is a candidate at all. Calvin cycle's label carries no water cue, so water_cycle is never picked; the cap still applies to valid picks such as Evaporation. |
| Deleting a cs_ node left an orphaned spec, so the project could not be reopened or published | D18: `pruneShapes` (WS-0, final) runs in `cleanGraph`, after studio shape and icon changes, and in `parseProject`, which now drops unused keys instead of rejecting them. It deletes an empty `shapes` key so v1 output stays strict. Deletion cases added to check-studio and check-explain-render. |
| LIC-5 was "can wait", against phase-plan.md:326, while the always-on read path let anyone publish shapes | D16: v2 publishing is accepted only from explain viewers (today's 400 for everyone else, checked before parse when off). LIC-5 moved to the blocking inputs for any cs_ publish and any production EXPLAIN value other than off. |

**Blocking items, review 2**

| Item | Resolution |
|---|---|
| B1: public share endpoints would compile attacker-supplied specs with EXPLAIN off | D16 (publish only for explain viewers) and D17 (registry-only specs, so parse does no hashing, compiling or gating, and the Worker never compiles an arbitrary spec). `SHARE_LIMITS.shapes=12`. check-share-render gains cs_ CPU rows at the caps and a `project.json` parse bound. R21-cs-read is rewritten (admin publishes under staff, then a reboot with EXPLAIN off still serves /s, /e, the README and project.json), and R21-cs-publish-refused is added. |
| B2: no pruning on delete | Same fix as review 1, item 3. |
| B3: the id formula broke stored projects on any kit or default change; stored renders were unguarded | D5 rewritten: hash the spec as written (no defaults exist), including its own `kit`; `KIT_MAJOR` is never an id input; `COMPILERS` dispatches on `spec.kit` and keeps old majors; the registry is append-only with `retired/`; shapes-golden pins bytes. The new `share-renders-v2.json` puts cs_ renders under the RENDER_VERSION rule without touching `share-renders.json`. |
| B4: the exit-5 referee could not see the non-software v1 branch | WS-0: four extra golden fixtures (science Mermaid, explicit-icon water cycle, legacy water cycle, a hand-built non-software v1 project with palettes, dwell and positions), with `isSoftwareDiagram===false` asserted for three of them. Two variants added: parse bytes and `publicProject` bytes. |
| B5: the last-wins art seam broke check-share-publish, and the per-script import list was incomplete | D7 and §3.4: the art source is a chain. `lib/art/default.ts` reaches every Node, client and SSR renderer through isometry-assets.ts, so no script edits are needed (section 0 ground rule). Only the RSC build swaps it out, through `build/art-env-plugin.ts`. The loader is a no-op without `ASSETS`. check-share-publish keeps its bundled art and gains a v2-refusal row. |

**Non-blocking items adopted**
- **Exit 7:** it is not met until the live eval runs or the owner signs off on the projection. The live run checks
  `count_tokens`, and `LESSON_SYSTEM` is now at least 3,200 characters.
- **The phase-exit 3-engine browser pass and staging smoke** now have harnesses (§5.1, WS-E step 7), plus an owner
  waiver path (§9).
- **Exit 6 copy:** the video title and end cards, the share-caption fallback and the embed title now come from
  `surfaceCopy`, and a grep guard backs it (§3.11).
- **WS-0 stubs on the parse path are real implementations**, so A's and D's v2 tests run before `p2-C1`.
- **The `explain` prop on DiagramStudio** is set in WS-0, so D and F never share the call site (§3.10).
- **Document generations are no longer wired through `finishExplain`.** `subjectOf` treats a missing domain as unknown.
- **Short scripts and outlines are refused before reservation** (`shortText`). Lesson plus document or image gets a
  400. The draft's cost goes into `result.usage` and into every `recordJob`.
- **`build-art` runs for `dev` and `build`**, before the managed-linux branch.
- **The owner reviews the founder77 lists before the freeze**, with a fallback (D15 step 0).
- **`explainFor` requires a signed-in account** in every mode.
- **Factual slips fixed:**
  - route.ts `input` is at :61;
  - `unavailable()` and `finished()` are private, so the draft lives in claude.ts;
  - the IR version changes (model.ts:7, :23; compile.ts:16; text.ts:52, :89) are listed;
  - isometry-assets.ts line 7 is listed.
- **A cache keyed by a 48-bit id could be poisoned.** It now holds only registry ids.
- **CI wiring moved to a separate PR**, staging-first, with a bypass.
- **Workers Paid confirmation** is an owner input before production.
- **check-startup measures art by marker scan.** Gate (c) adds `/api/generate` and `/api/me`. The new gate (h)
  verifies the per-id art in `dist/client`.
- **The P1 sync point is named** (§8.5).
- **R21-doc-identical** covers admin document and image draws under `on`.
- **The profile-1 snapshot covers every concept corpus** in the repo.
- **The rollback note names shares** (risk 8).
- **EXPLAIN is config-PR-only**, never a dashboard or secret edit (D1, R21-config).

**Checked and not changed**
- *"There is no ANIM global in isogen.js."* It is declared at isogen.js:280 (`var ICONS = {}, ANIM = {};`). WS-B now
  cites the line.
- *Use `node:crypto` in the Worker and pure-TS SHA-256 in the browser.* This is moot: D5 and D17 compute ids only at
  build and test time in Node, so no runtime hashes, and the planned pure-TS SHA-256 is dropped.
- *Sizes are tight.* Unchanged in substance. Two buffer days, the C1 preview and the explicit waits in §8.2 absorb it.

**Wave-1 amendments (architect, after wave 1)**

Recorded before WS-C merged, from the wave-1 build, review and fix reports.

| Item | Resolution |
|---|---|
| A V8 isolate's first compile cannot meet 5 ms: about 4–5 ms of it is V8 compiling the compiler itself | WS-C **Cost** and the section 7 `cs_ compile cost` row: ≤5 ms per spec and ≤30 ms for the registry, uncached, once the compiler has run in the isolate (median of runs); the first compile of an isolate ≤25 ms and the whole registry cold in a fresh process ≤45 ms median. The cold figures are bounded by exit 8's startup gate, which stays binding. |
| WS-B built curves as numeric geometry, not a `d` passthrough | WS-B step 1: `kit.path(segments, fill, stroke, w, o)` with `PathSeg` in authored coordinates, as built. |
| WS-E added two files that section 8.3 did not list | Section 8.3: `lib/studio/share-page.ts` and `scripts/lib/share-fixture.ts` belong to WS-E. |
| Shares published after WS-E are not byte-equal to earlier ones | Section 6, allowed to differ: only inside the inlined minified `mountStory` (renamed identifiers, about +53 bytes); behaviour identical; cached shares untouched. |
| WS-C changed the grammar before its merge | WS-C step 2, "The format as built": items (a)–(d) and (g)–(k) of its final report, plus the other closures in `spec.ts`. G7 and G4 follow the step 4 table literally. D5 and D17 freeze this format at the WS-C merge. |

**Wave-2 amendments (architect, after the WS-D merge)**

Recorded after WS-D merged (a91ed59) and before WS-F merges, from the WS-D build, review and merge reports and the
WS-F part 2 reports.

| Item | Resolution |
|---|---|
| WS-D draws the registry's art at build time instead of compiling it lazily on a request (D7's last sentence), so the shape compiler (24.8 KB gzip) is in no runtime bundle | D7, section 3.5 (`kitArt(id)` in place of `shapeArt(id)`), D14(c)/(d) ("art" means library art; kit art counts as code and check-startup gate (j) gates it) and section 7 (the cs_ compile-cost limits apply at build and test time only, plus a kit-art row), as built in `lib/architecture/kit-art.{ts,json}` and `scripts/build-kit-art.ts`. WS-C's **Cost** limits stay gated in check-shapes. P3 decides again how user- and agent-authored specs are drawn on the Worker. |
| A shortlist pick reuses the picker's `pickIcon` (diagram-studio.tsx), which also sets `kind` to the icon's catalogue kind. WS-D step 5 says `updateNode({icon, rep:undefined, shape:undefined})` | WS-D step 5, as built: `updateNode({icon, kind:catalog[icon].kind, shape:undefined, rep:undefined})`, the same as a pick in the picker, so the two paths behave alike. A kit-shaped component that carries `rep` shows a "Kit shape" chip (`KIT_CHIP`, icon-report.tsx) instead of its library icon's status. |
| `/api/me` sent no `explain` key before WS-F, so check-shapes-browser emulated it for the viewers D1a admits | WS-F (`wip/p2-F-lesson`, a23136e): `/api/me` adds `explain:true` in its signed-in branch for a viewer `explainFor` admits (D1a), and omits the key otherwise. From the WS-F merge on, check-shapes-browser reads the Worker's own answer (2c24d21) instead of emulating it, and asserts that the key is absent when EXPLAIN is unset. |
| R21-cs-publish-refused compares each refusal with a version-7 body on the same build, not with "the same body at base" (WS-F's matrix table) | The two are equivalent: at 8a68dbc every project whose version is not 1 takes the same catch and message in shares.ts ("This diagram is not a valid studio project."). The reasoning is in the row's comment in `scripts/check-switches.ts`. That the refusal comes before any parse is proven by check-share-publish, which counts parses. |

**Wave-2 amendment: the video change, signed off by the founder (chat, 18 Oct 2026) and the WS-D owner (integrator)**

Drafted on `wip/p2-D-mp4` (e0cbca1) from the video fix's build, review and fix reports, and merged with it.

| Item | Resolution |
|---|---|
| A page's first video export differed from later ones (cs-civic: frames 44-45 of 325; version 1 projects too, such as v3-03-researcher-water), so exit 4's MP4 row had moved to the woodland lesson | `wip/p2-D-mp4`: `text-rendering="geometricPrecision"` on the export's offscreen SVG. Exit 4's MP4 row is back on cs-civic, with its first export cold in 3 fresh pages, and a version 1 row (v3-03-researcher-water, first export against a second) gates the production surface. Section 6, allowed to differ: MP4 frames and GIF bytes for every project, with the measured scope, signed off by the founder (chat, 18 Oct 2026) and the WS-D owner (integrator) before the merge, for all videos. The section 9 blocking input is closed and removed. |
| The first-pass report on the cause said Blink's font cache (`FontPlatformDataCache`, 1/100 px keys) can hand out a font built for a nearby size | Wrong, and corrected in 5f4fec5's message and the comments in `video-export.ts` and `check-shapes-browser.mjs`. `FontDescription::EffectiveFontSize` floors sizes to 1/100 px (font_description.cc:267-277, M141) and the platform font is built at that floored size (font_platform_data_cache.cc:61), so a cache hit gets an identical font; the review's measurements agree. What was observed: text laid out at a camera-scaled size was drawn and measured depending on the nearby sizes the page had drawn text at before. The layer that keeps that state is not identified (hinting or rasterizer state is not ruled out). The fix does not depend on it. |
| The WS-D merge record (a91ed59) says cs-civic's MP4 is "reported, not gated" and that exit 4's MP4 row is proven on the woodland lesson | Superseded: that note no longer holds. Exit 4's MP4 row is gated on cs-civic in check:shapes:browser (the first export cold in 3 fresh pages, a second one, and one after two GIFs, all 325 frames), and the version 1 production surface is gated by v3-03-researcher-water (its first export in a fresh page against a second one). |

**Founder sign-offs, 19 Oct 2026 (integrator)**

Recorded on the integration branch before the WS-A merge. The founder's message in chat on 19 Oct 2026 (07:48 UTC),
verbatim: "1 and 2 approved  and for license, all of these icons are designed and built with me with help for my ai
agents so we can change it at will." Items 1 and 2 are those of the integrator's message just before it: 1, the
founder77 lists on `founder77.html` (changes by case number, or "approved as is"); 2, the spike shapes on `shapes.html`.

| Item | Resolution |
|---|---|
| The founder77 lists (D8, D15 step 0) | Approved as is. No accept or prohibit list changed. The review came before the freeze, and the freeze commit (619c7d2 on `wip/p2-A-resolver`) records it in `reviewedBy`, so the integrator fallback of D15 step 0 was not used. Section 9's row is done. |
| The 6 spike shapes (exit 3) | Signed off. The sheet the founder approved shows the same six ids as `lib/shapes/registry-data.json`: ballot_box `cs_4db69f1e87cc`, gavel `cs_da0bcad3d85d`, hospital_bed `cs_6fe5e93cf48b`, leaf `cs_d0d3627ea857`, raindrop `cs_af37c981c0a6` and seedling `cs_0632e4100993`. Exit 3's owner half is met, and check-shapes gates the rest. Section 9's row is done. |
| LIC-5 (R9) | Written down in `THIRD_PARTY_NOTICES.md`, "Isometric icon library and kit shapes (LIC-5)", with the statement quoted verbatim, and pointed to from `assets/isometry/README.md`. The section names the uses: the hosted product, customer exports, templates and topic packs, and published packages such as the CLI, Agent Skill and MCP server. They are the integrator's reading of "we can change it at will" for the founder's own work, and the founder can correct the wording. Section 9's row is done, and risk 16 (R9) is closed. |
| The exit-1 reading, and the held-out exposures | **Superseded the same day** by the founder's decisions (A) and (B) (the next block). As first recorded: **not founder decisions.** The message holds the two approvals and the licence statement only. Two choices therefore stay the integrator's, recorded as such in the founder-set README since the freeze, until the founder confirms or overturns them in a message of their own (open question 10; section 9):<br>- the strict reading that check-resolver gates: 0 prohibited and 0 wrong-exact on all 77, the held-out third included, and 0 prohibited on the 3 extras and on the 66 traps;<br>- accepting the held-out exposures the plan itself creates: f06 Calvin cycle and f09 Ocean named in WS-A step 2, WHOLE_PROCESS designed around f06, the exit-6 water-cycle fixture's Ocean, Clouds and Groundwater (f09, f12 and f15), and F's vaccine assertions, which overlap the vaccine example. The README lists these and the others the WS-A review found (its items 1 to 9). |
| The WS-A merge is held | **Superseded the same day:** WS-A merged at 3afb5f9 after decision (A) (the next block). As first recorded: the held-out third, scored once at 75d741e, gives 1 prohibited and 0 wrong-exact: f03 "Water from roots" is drawn as well (needs-review), which its list prohibits. check-resolver fails on "exit 1 (strict)", and check:engine, an `&&` chain, stops there, so merging `wip/p2-A-resolver` would turn section 8.4 step 3 red. The integrator holds the merge until the founder's exit-1 decision (section 9). Nothing is tuned against the held-out third meanwhile (D15 step 4). |

**Founder exit-1 decisions and the WS-A merge, 19 Oct 2026 (integrator)**

The integrator put two questions to the founder (Neekhil) in chat on 19 Oct 2026, and he answered both at 13:04 UTC.
The founder-set README quotes the questions and answers verbatim ("Founder decisions, 19 Oct 2026").

| Item | Resolution |
|---|---|
| (A) Exit 1: f03 "Water from roots" is drawn as well (needs-review), which its list prohibits | The founder: **"Record the miss, fix in P3"**. P2 passes exit 1 with the held-out third's first score frozen: 1 prohibited (f03) and 0 wrong-exact. It may never get worse. The general rule, "water" on its own never picks a water feature, moves to P3 and is measured there on a fresh held-out set. The held-out third is not re-scored for tuning. D15 step 4 and the check map (section 5) record it. |
| How (A) is gated | check-resolver (cd1b67c, then 818e90b) compares the held-out third with the committed first score, `heldout-final.json` and `heldout-final-cases.json`, both pinned by SHA-256. It fails on more prohibited or wrong-exact picks, fewer exact or acceptable ones, an acceptable case lost, or any case prohibited or wrong-exact now that was not at the score (`PROHIBITED_AT_SCORE = ['f03']`, `WRONG_EXACT_AT_SCORE = []`). Failures count cases and never name them. The dev cases stay at 0/0, the extras and the 66 traps at 0 prohibited. The WS-A review's mutation (f03 off its pick, f06 onto water_cycle, the count held at 1) fails it. |
| (B) The held-out exposures the plan creates | The founder: **"Accept and record"**. They stay listed beside the score in the founder-set README, items 1 to 9. Items 10 (the per-case record) and 11 (the gate's mutation runs) came after (B), from the gate for (A), so (B) does not cover them. The integrator, as plan owner, accepted them after the WS-A merge: they reveal only which held-out cases were acceptable at the score, and (A) means nothing learned from them can raise the score of record, while P3 measures on a fresh held-out set. The founder may overturn this. |
| The strict reading recorded at the freeze | Replaced for the held-out third by (A). The dev, extras and traps parts stay as the integrator chose them (section 4, WS-A tests), and the founder answered (A) on that basis. |
| The WS-A merge | Merged with `--no-ff` at **3afb5f9** (`wip/p2-A-resolver` at 818e90b), then `wip/p2-followups` (4d2b4c9) at **8ecaa31**. The freeze order (619c7d2, 75d741e, 216fdbe) survives. No conflicts: WS-A had merged 909c585, and the follow-up merge brings exactly the follow-ups' four commits (564b7e9, 18c76e7, 09fadd4, 4d2b4c9), whose diff from ed94518 it equals byte for byte; the resolver files are 818e90b's and the tests 4d2b4c9's. `check:engine` is green end to end on both merges, and section 8.4 passes in full on the follow-up merge (its commit message has the record). ed94518, the follow-ups' own merge of the untagged WS-A tip 9a64c6e, is in the history; it is a recorded deviation from section 8.2, and both of its parents (f7a3025 and 9a64c6e) were already in 3afb5f9. |
| Exit 6 and the icon half of exit 7 | Proven on the integration branch from 8ecaa31 on: check-ir's water-cycle assertions, check-explain-render's exit-6 group, the water step of check-shapes-browser, check-claude sections 30, 31 and 33, the R21 lesson rows and `eval-lesson.ts --mock` (docs/strategy/p2-exit-report.md). |

**Architect's decision, 19 Oct 2026: the media-cue side effect of profile 2 (WS-A)**

Made by the integrator, as plan owner, on `wip/p2-A-resolver` after the founder's exit-1 decision (e092965), and merged
with WS-A at 3afb5f9. The founder-set README records the measurements ("The media-cue side effect, and its fix").
At the merge the integrator checked the condition again on the merged tree (8ecaa31), against a worktree at the
score commit 75d741e: every founder pick (dev 52, held-out 25, extras 3) and every trap (66) is byte-identical under
profiles 1 and 2, the held-out digests equal `heldout-final-cases.json` (25 of 25, compared as counts only), and the
profile-1 snapshot replays (954). So the preferred fix stands (`docs/strategy/p2-exit-report.md`, exit 1).

| Item | Resolution |
|---|---|
| On concepts that state no domain, DOMAIN_CUES2's media cues inferred business for software text from stream, channel and subscriber. A domain-less software IR ("Event stream", "Fan-out" that "copies each event to every subscriber", "Push channel") lost its software icons under resolver `'domain'`, and `subjectOf` set subject general on a software diagram. Four nodes of the saved projects and the import fixtures also left their software icons for generic ones | **Fix taken: stream, channel and subscriber are dropped from DOMAIN_CUES2's business cues** (`lib/ir/resolve-icon.ts`; `channels?`, `stream\w*` and `subscribers?` removed). Profile 1's tables, DOMAIN_ALIASES2 (a stated `streaming` domain is still business) and every other cue are unchanged. |
| The rule: take whichever fix leaves every founder-set pick, the 66 traps and the profile-1 snapshot unchanged. Prefer dropping the three words; if that changes any recorded pick, instead make subject general require a domain the IR states, and update section 3.7 | **Why this fix.** Each pick was compared byte for byte, as the SHA-256 of its canonical JSON, before and after the change:<br>- every founder pick (dev, held-out and extras, both profiles), the 66 traps (both profiles), the 808 other snapshot concepts under profile 1, and the water-cycle and vaccine IR under both resolvers are identical;<br>- the held-out comparison printed a count only, and was never used for tuning;<br>- check-resolver finds all 25 held-out picks byte-identical to `heldout-final-cases.json` and replays the snapshot's 954 results.<br>This was certain by construction: resolveIcon reads the cues only when a concept states no domain the profile recognises (for its own text and for the context prior), and every founder and trap case states a domain the profile recognises (0 of 80 and 0 of 66 fail to normalise, under either profile). So the preferred fix holds, and `subjectOf` and section 3.7 are unchanged. |
| What the fix changes | Profile 2 only, on concepts that state no domain:<br>- the probe IR keeps subject unset, Event stream draws stream and Fan-out draws fanout;<br>- 8 snapshot entries ("/streams endpoints", "ConnectionWatchdog", the rust-analyzer parser and "Callback receivers", each with and without its kind) draw profile 1's icons again.<br>check-ir gates the probe IR (no subject, no inferred domain, software icons kept), and check-resolver's "profile 2 rules" gate the cue phrases. Restoring the three words fails both. EXPLAIN unset stays byte-identical: check-render-golden passes. |
| Left open, reported and not gated | - "Push channel" still draws campaign, exact, with no domain inferred; profile 1 draws the same, from a lexical match, so it is not the domain cue.<br>- The health cue `diagnos\w*` still infers health for the saved Dify project's "stderr.log", which draws step (generic) instead of sink. It can also turn a whole software diagram: a domain-less IR with "stderr.log" ("holds private stdio diagnostics") and "Log shipper" ("reads the diagnostics") infers health for both, draws both as step (generic) under resolver `'domain'`, and gets subject general. That is the failure the three business words caused. Dropping `diagnos\w*` would be the same kind of fix; it is outside this decision and is the owner's call before EXPLAIN goes past staff.<br>- Other business cues read software text as business too: upload, video and audience ("Upload handler", "Transcoder", "Viewer": Viewer draws reach, exact, and Transcoder step, generic), menu ("Menu bar": step, generic) and video ("Video player": camera_input, exact). Subject stayed unset in those probes only because one node kept a software icon. The founder-set README lists them for the same decision. |

**Lesson-path amendment, 20 Oct 2026 (integrator; the icon rule approved by the owner)**

After the three live lesson evals of 19 Oct drew 21-23 of 41 lessons (`docs/strategy/p2-exit-report.md`, exit 7).

| Item | Resolution |
|---|---|
| Claude Haiku's compact lesson answers slipped on the IR syntax (a bare `domain health`, concept lines with no `ev`, `relation` for `rel`), and the repair, told only the reason, slipped again | On the lesson chain (profile 2) only, in `generate-compact.ts`: `lessonLine` reads the two unambiguous slips as meant, and `repairNote`, the profile-2 repair note, tells the repair what was left out and why (at most 5 problems and 600 characters; of model text only ids, parse-problem values and the reason's note or label, 40 characters each, cut well formed). `LESSON_FORMAT` (claude.ts) follows the document on Claude's lesson extraction and repair. A lesson Luna leads, or falls back to, gets the new repair note but not `LESSON_FORMAT`. COMPACT_SYSTEM, parseIr and the document path (D2) are byte-identical. |
| The owner's rule, "a step in a non-software subject never gets a software icon" | `softwareFree` (resolve-icon.ts): a concept whose stated `domain=` the resolver knows and is neither software nor ai draws no software-family icon and lists none; a domain inferred from its words does not count. `lessonSubject` (generate-compact.ts, the lesson chain only): when one non-software domain is stated by at least 2 concepts and 2/3 of those that state one, and no concept tagged software or ai is real software (its words name software, or its kind is service, database or queue), each concept tagged software or ai, or stating no known domain, whose words name no software is resolved under that domain. |
| `softwareFree` is resolver profile 2, not lesson-only | It also applies to compileIr's resolver `'domain'`, so to the IR an explain viewer imports (the studio's Archie IR import, `importSource` with resolver `'domain'`, EXPLAIN on): an imported concept that states a non-software domain, the aliases included (media, streaming and culinary map to business), loses its software-family icons. Profile 1, and so EXPLAIN off, is unchanged. The founder set's held-out score stays 1/0/7/22 and the 66 traps at 0 prohibited (check-resolver). |
| The compost lesson's misses (landfill for food scraps; scrap for bacteria, worms and humus) | Recorded for P3 beside f03 (the founder-set README), the owner's decision of 20 Oct 2026. |
