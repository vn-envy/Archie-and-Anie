# Agents and the design language: distribution at near-zero cost

> Question 1 (agent access) is superseded by [agents-mcp-2026-10-15.md](agents-mcp-2026-10-15.md), which keeps this order (skill, then a local package, then a remote MCP), dates it against the build plan and adds pay-as-you-go credit refills. Question 2 (the component registry) still stands.

29 September 2026. This covers two questions: how people's own agents can use Archie & Anie without us paying for it, and whether we should ship our design language as a shadcn-style component registry. It is research only. Nothing here is built, and no paid API was called.

## Summary

1. **Let the user's own agent do the paid part.** Only prose-to-diagram costs us money. If an agent writes Archie IR itself, our free, deterministic compiler does everything else. We should publish the IR as `/llms.txt`, an IR guide and an Agent Skill. It costs nothing, and it moves the model spend onto the user's own subscription.
2. **Ship the engine locally as a single npm package with two entry points.** `npx archie-anie` is the CLI and `archie-anie mcp` is a stdio MCP server. It has no hosting cost. I checked that the engine runs in plain Node once bundled.
3. **The hosted, paid layer is already built.** Share links, AI extraction credits and code-diff sync already exist. The CLI and MCP call them with a personal token. A remote MCP endpoint on the Worker comes later, once there is demand. Its marginal cost is close to zero, but OAuth work is required.
4. **Ship the design language as a shadcn registry at `/r/*.json`,** as static assets on the existing Worker. Code is MIT. The icons, the brand and the fonts each get their own terms. Start with five components, and make the diagram embed the flagship.

## What exists today (verified 29 September)

| Area | Finding |
|---|---|
| Engine purity | `lib/ir`, `lib/import`, `lib/architecture/{render,routing,shapes,icon-catalog}`, `lib/studio/{presentation,project,story-player}` and `lib/facts` import no Next, Workers or `cloudflare:` code. The only external dependencies are `yaml` and `zod`. Only `lib/sync/github.ts` and `lib/sync/analyze.ts` call `fetch`, and `analyze.ts` calls the paid verifier. |
| Runs in Node | Under `tsx`, a Mermaid and docker-compose import, `completeTours`, `renderSvg` and `renderPresentation` (52 KB animated HTML with the badge) all ran in `/tmp`. An esbuild bundle (with `yaml` external) ran in plain Node 22: 119 ms cold import and **1.55 ms per diagram** warm. |
| Blockers for plain Node | Node's type stripping rejects `lib/ir/text.ts`, whose `IrSyntaxError` uses `constructor(readonly line…)`. Several imports have no `.ts` extension. Fix: ship a bundled build and don't rely on type stripping. |
| Package weight | `lib/architecture/isometry-data.json` (the 385 icons × 6 states of inline artwork) is **13.0 MB of the 13.05 MB bundle**, 1.28 MB gzipped. That is acceptable for `npx`, but it is the thing to split out. |
| Lint | `lint()` lives in `scripts/benchmark/diagram-lint.ts`, not `lib`. It must move before a CLI or MCP can expose it. |
| Auth | `walletFor` in `lib/commerce/ledger.ts` reads a session cookie. There is no bearer or personal-token path yet, and one is required for CLI, MCP and Action calls to `/api/shares` and `/api/generate`. |
| Design tokens | The `--v3-*` tokens are in `components/marketing/v3/v3-homepage.css`: page, surf, line, ink, `--v3-archie` #357ac9, `--v3-anie` #8060c9, three easing curves, and serif, sans and mono stacks. `EdgeAccent` wraps the MIT `border-beam` package. `app/product-polish.css` holds the `.coffee-*` pricing-card classes. |
| Icons | 385 icons in 6 states under `public/icon-library/svg/{light,dark,light-active,dark-active,mono-light,mono-dark}/<id>.svg`, plus `guidance.json` and `REGISTRY.md` selection rules. Provenance says "supplied archive". Nothing in the repo states the icon license. |
| shadcn | `components.json` already uses the new-york style with `"registries": {}`. |

## Question 1: agent access at near-zero infra and cost

### What the ecosystem looks like now

- **MCP** has a dated spec revision of **2026-07-28**. Remote servers use Streamable HTTP. Authorization is OAuth 2.1 with Protected Resource Metadata (RFC 9728, a MUST), PKCE and resource indicators (RFC 8707). **Client ID Metadata Documents** are now the recommended way to register clients, and Dynamic Client Registration is *deprecated*. Stdio servers "SHOULD NOT" follow this and take credentials from the environment instead ([authorization spec](https://modelcontextprotocol.io/specification/latest/basic/authorization)).
- **MCP Apps** (SEP-1865) let a tool return a sandboxed HTML UI (`ui://`, `text/html;profile=mcp-app`) that renders inside Claude, ChatGPT, VS Code and others ([SEP](https://modelcontextprotocol.io/seps/1865-mcp-apps-interactive-user-interfaces-for-mcp), [blog](https://blog.modelcontextprotocol.io/posts/2025-11-21-mcp-apps/)). Our self-contained animated player is already this shape.
- **Agent Skills**: a directory holding `SKILL.md` with `name` and `description` frontmatter, plus optional `scripts/`, `references/` and `assets/`. It loads progressively, and the guidance is under 500 lines ([spec](https://agentskills.io/specification)). Vercel's `npx skills add <repo>` installs a skill into many agent CLIs ([Vercel](https://vercel.com/changelog/introducing-skills-the-open-agent-skills-ecosystem)).
- **llms.txt**: a Markdown index with an H1, a blockquote summary, H2 link lists and an "Optional" section, plus `.md` versions of pages ([llmstxt.org](https://llmstxt.org/)). It is cheap, and it is widely read by agents.
- **Comparable tools:**
  - Mermaid Chart runs a hosted MCP with API keys ([docs](https://mermaid.ai/docs/ai/mcp-server)).
  - Eraser runs a remote MCP with OAuth or API keys, metered by the same AI credits as the plan ([docs](https://docs.eraser.io/docs/mcp)).
  - Excalidraw ([repo](https://github.com/excalidraw/excalidraw-mcp)) and tldraw ([blog](https://tldraw.dev/blog/tldraw-mcp-app)) ship MCP *Apps* that stream a live canvas into the chat. tldraw's runs on Workers with a Durable Object.
  - Figma recommends its remote server at `mcp.figma.com` ([guide](https://help.figma.com/hc/en-us/articles/32132100833559-Guide-to-the-Figma-MCP-server)).
  - Vercel ([docs](https://vercel.com/docs/agent-resources/vercel-mcp)) and Stripe ([docs](https://docs.stripe.com/mcp)) run OAuth remote MCPs. Stripe also publishes framework toolkits.

  The pattern is a hosted MCP tied to account credits. None of them offers a fully local deterministic renderer. That is our edge: we can give away the non-AI part and they can't.

### Options

| Option | Effort | Our cost | Reach | Tier fit |
|---|---|---|---|---|
| (c) **Bring your own model**: `/llms.txt`, `/docs/ir.md`, and the `archie-anie` Agent Skill (IR grammar, icon choice from `guidance.json`, examples) | **2–3 days** | $0 (static assets are free and unlimited on Workers ([pricing](https://developers.cloudflare.com/workers/platform/pricing/))) | Every agent that reads a URL or installs skills | Free funnel. The output is IR that pastes into the studio or goes into the CLI. |
| (a) **npm CLI** `archie-anie`: import, compile, render, tours, lint, check | 4–6 days (bundle, move `lint`, CLI shell, tests from `check:engine`) | $0 (npm hosts it) | Any agent with a shell: Claude Code, Codex, Cursor, Gemini CLI, CI | Free locally. `share`, `extract` and `sync` call paid hosted routes. |
| (b) **Local stdio MCP** in the same package (`archie-anie mcp`) | +2–3 days on top of (a) | $0 | Every MCP client, including desktop chat apps that have no shell | Same as (a) |
| (e) **GitHub Action** `archie-anie/action`: render IR to SVG in the README, and a drift checklist on PRs | 2–3 days once (a) exists | $0 (runs on the user's minutes) | Repositories. Every README diagram is a backlink. | Free render. PR comments, drift alerts and auto-apply stay Affogato. |
| (d) **Remote MCP** at `/mcp` on the existing Worker, using `createMcpHandler` (stateless, no Durable Objects ([Cloudflare](https://developers.cloudflare.com/agents/guides/remote-mcp-server/))) | 1–2 weeks, mostly OAuth: PRM, CIMD, token audience checks | About $0 marginal: 1M tool calls ≈ $0.30 in requests + ~$0.04 CPU at 1.5 ms per render, inside the $5 plan's included 10M requests and 30M CPU-ms. AI calls cost what they cost today. | ChatGPT and Claude web connectors, which can't run local servers | Latte and Affogato convenience. It becomes an MCP App later. |

### Recommended sequence

1. **This week: (c).** Publish `/llms.txt`, `/docs/ir.md` (the grammar that `lib/ir/text.ts` accepts, with the errors from `check-ir.ts` as examples) and `skills/archie-anie/SKILL.md`, with `references/icons.md` generated from `guidance.json`. The skill tells the agent to write IR and then run the CLI, or open the studio with it. That needs a new `?ir=` import parameter, which doesn't exist yet.
2. **Next: (a) + (b) as one package.** Extract `engine/` as a bundled ESM build with esbuild. Keep `isometry-data.json` as a separate lazily loaded JSON file inside the package, so that `--icons=none` or plain-shape renders stay light.
3. **Then (e).** It is a thin wrapper over the CLI.
4. **Only then (d),** once the token and OAuth work is justified by requests from ChatGPT or Claude web users. It should ship as an MCP App returning the animated player, the way Excalidraw and tldraw do.

### CLI sketch

```
npx archie-anie draw docker-compose.yml -o arch.svg          # any of the 9 formats, auto-detected
npx archie-anie draw arch.archie --html -o arch.html --dark  # animated player (badged by default)
npx archie-anie ir k8s/ > arch.archie                        # importer to IR text, for editing
npx archie-anie tours arch.archie                            # plan tours, report untoured edges
npx archie-anie lint arch.archie --gate                      # corner touches, router fallbacks
npx archie-anie check --base main                            # fact diff vs bound diagram (local git, read-only)
npx archie-anie login | share arch.archie | extract notes.md # hosted: token, share link, AI credit
npx archie-anie mcp                                          # stdio MCP server
```

### MCP tool sketch (stdio; the same tools later go remote)

| Tool | Backed by | Cost |
|---|---|---|
| `detect_format(text, filename)` | `lib/import/detect.ts` | local |
| `import_source(text, filename)` returns IR text, warnings | `importSource` | local |
| `compile_ir(ir)` returns architecture, warnings, located syntax errors | `parseIr` + `compileIr` | local |
| `render(ir, format: svg\|html, theme, flow?)` | `renderSvg`, `renderPresentation` | local |
| `plan_tours(ir)` | `completeTours` | local |
| `lint(ir)` | `lint()` (after moving it into `lib`) | local |
| `resolve_icon(label, description)` | `lib/ir/resolve-icon.ts` + `guidance.json` | local |
| `fact_diff(base, head)` returns a checklist | `lib/facts/diff.ts` `diffFiles` over local git | local |
| `share(ir)` returns a URL | `/api/shares` + token | hosted, Espresso+ |
| `extract(document)` returns IR | `/api/generate` + token, one credit | hosted, Latte+ |

Also expose `ir-guide` and `icon-catalogue` as MCP **resources**, so that the client's own model writes good IR. That is the "bring your own model" path over MCP too.

### Tier mapping

| | Local CLI / MCP / skill | Hosted, via token |
|---|---|---|
| **Espresso (free)** | Everything deterministic, unlimited. HTML and SVG carry the "Made with" badge, as downloads do today (`renderPresentation({badge:true})`). | Share links (badged) and the 2 launch AI credits |
| **Latte ($12)** | Same | `--no-badge` honoured when the token is Latte+. 50 `extract` credits. Remote MCP. |
| **Affogato ($29)** | `check` stays free and read-only | Continuous sync on 3 repos, PR comments, drift alerts, auto-apply, time-lapse |

A local `fact_diff` could weaken Affogato, but it doesn't: the paid value is the *hosted, continuous* part (webhooks, history, comments, notes written by the model). A free local checklist is the demo that sells it.

### Abuse and licensing

- **Local tools can't be abused at our expense.** They make no calls to us. The badge in open code can be stripped. Treat it as a default, not DRM; paid tiers remove it anyway.
- **Hosted calls** reuse the existing guards: per-wallet and daily rate limits, the $0.05 per-generation guard, and IP limits. Add per-token limits, token scopes (`share`, `extract`, `sync`), token revocation, and a cap on share-creation volume, because shares are the new public-content surface.
- **Engine license decision (open).** An npm bundle is readable source. Options: MIT, which gives the most adoption and could be wrapped by a competitor, or [FSL](https://fsl.software/)-style fair source (free except for competing products, turning into Apache after 2 years). **I recommend FSL for the engine package, and MIT for the skill, docs and components.** The inline icon artwork inside the engine falls under the icon terms below.
- The remote MCP must reject tokens not issued for its audience, and must treat document text as untrusted, as `verify.ts` already does.

## Question 2: a component library in our design language

### How shadcn registries work now

- A registry is `registry.json` (`$schema`, `name`, `homepage`, `items`). `npx shadcn build` emits one `registry-item.json` per item into `public/r/`. Item types include `registry:ui`, `block`, `component`, `hook`, `lib`, `theme`, `style`, `font` and `file`. Items carry `cssVars` (theme, light, dark), `css` (layers, `@utility`, `@keyframes`), npm `dependencies` and `registryDependencies` on other items ([registry.json](https://ui.shadcn.com/docs/registry/registry-json), [item](https://ui.shadcn.com/docs/registry/registry-item-json)).
- **Namespaces:** users add `"@archie": "https://<site>/r/{name}.json"` to `components.json`, then `npx shadcn add @archie/diagram`. Plain URLs work with no configuration ([namespaces](https://ui.shadcn.com/docs/registry/namespace)). The open **registry index** lists namespaces that need no configuration. It requires the registry to be open source, schema-valid and flat (`/registry.json` and `/<item>.json` at the root) ([index](https://ui.shadcn.com/docs/registry/registry-index)).
- **The shadcn MCP** (`npx shadcn@latest mcp`) reads the registries in `components.json`, so agents in Claude Code, Cursor and Codex can browse and install `@archie/*` items directly ([MCP](https://ui.shadcn.com/docs/mcp)).
- **Precedents:**
  - Magic UI: MIT, 150+ animated components, installed through the registry, with a paid Pro ([GitHub](https://github.com/magicuidesign/magicui)).
  - Aceternity: `@aceternity/…` with a paid All-Access tier ([CLI](https://ui.aceternity.com/docs/cli)).
  - Origin UI, now coss ui at Cal.com ([coss](https://coss.com/origin)).
  - Kibo UI: MIT, built on shadcn variables ([GitHub](https://github.com/haydenbleasel/kibo)).

  The common model is free MIT components as marketing, with an optional paid tier.
- **Verified here:** I built a two-item prototype registry in `/tmp/aa-registry`, a `registry:theme` with our tokens and a `registry:ui` isometric icon. It built cleanly with `npx shadcn@latest build`. I did **not** test `shadcn add` into a fresh app.

### Recommended architecture

- **Source of truth:** `design/tokens.json` in **W3C DTCG** format. It became stable as 2025.10 ([announcement](https://www.w3.org/community/design-tokens/2025/10/28/design-tokens-specification-reaches-first-stable-version/)). It covers the `--v3-*` colours in light and dark, the three easings, the type stacks and radii.
- **Generated outputs** from one small script. Style Dictionary or a 50-line Node script are both enough.
  1. `archie.css`: plain CSS custom properties `--aa-*`, framework-agnostic.
  2. A Tailwind v4 `@theme` block (`--color-archie`, `--font-serif`…) ([Tailwind](https://tailwindcss.com/docs/theme)).
  3. The shadcn `registry:theme` item, which maps our tokens onto shadcn's `--background`, `--primary` and the rest, so existing shadcn apps pick up our look.
- **Framework reach:** React + Tailwind components through the registry, because that is where agents and shadcn users are. **Diagram and icon embeds are not React-specific:** ship the player as a `<archie-diagram>` custom element in one small script on our static assets, and have the React component wrap it. The engine already emits self-contained HTML, so the embed is mostly that player mounted in shadow DOM. Vue, Svelte and plain HTML users get the custom element plus `archie.css`.

### First component set (five, then grow)

| Item | Type | Built from | Why |
|---|---|---|---|
| `archie-theme` | theme | `--v3-*` tokens | One install restyles a shadcn app. Every other item depends on it. |
| `diagram` | ui + custom element | `renderPresentation`'s `embed` mode, the existing `/e/[id]` route | **Flagship.** An animated architecture tour on any site. The credit links back. |
| `iso-icon` | ui | `public/icon-library/svg/<state>/<id>.svg`, `catalog.json` | 385 icons by id, with `state` and `animated` props and reduced-motion stills |
| `edge-accent-button` | ui | `accented-button.tsx`, `edge-accent.tsx` (MIT `border-beam`) | The recognisable CTA |
| `flow-step-card` | block | the homepage `HeroJourney` / packet visuals | Step-by-step explainer card with an icon and a packet line |

Next wave: `coffee-pricing` (from `.coffee-*` in `app/product-polish.css`, as a generic 3-tier table), `tour-player` controls, `share-card` (from `lib/studio/card.ts`), a `brand-lockup` (serif wordmark; see licensing) and a `registry:font` item for the type stacks.

### Registry layout (static, on the existing Worker)

```
registry/                         # source, in this repo
  registry.json                   # flat, index-compatible
  archie/diagram/diagram.tsx
  archie/iso-icon/iso-icon.tsx
  ...
public/r/                         # `shadcn build` output, served as static assets ($0)
  registry.json  archie-theme.json  diagram.json  iso-icon.json ...
public/embed/archie-diagram.js    # custom element for non-React sites
public/icon-library/svg/...       # already hosted; iso-icon reads from here by default
```

Add a `registry:build` script and a check that `public/r` is up to date, next to `check:engine`. Then open a PR to the shadcn registry index so that `@archie/*` works with no configuration.

### Licensing

| Asset | Terms | Notes |
|---|---|---|
| Component code, tokens, skill, docs | **MIT** | Matches Magic UI and Kibo. This is what gets adopted. |
| `border-beam` | MIT (upstream) | Already in `public/third-party/border-beam-license.txt`. It stays an npm dependency. |
| Isometric icons (385 × 6 states) | **Separate licence, decision needed.** Suggested: free to use in apps, sites and diagrams, with attribution appreciated; not for resale or redistribution as an icon pack. | **Unverified:** the repo does not say who holds the rights to the "supplied archive". Confirm ownership before any public licence. Serving from our URL by default keeps the traffic and the backlink. |
| Name, Archie and Anie characters, marks in `public/brand` | **Trademark, not licensed** | The components must not include the mark. `brand-lockup` is for our own sites, or "Made with" credit use only. |
| Instrument Serif | SIL OFL 1.1 ([repo](https://github.com/Instrument/instrument-serif)) | Reference it through Google Fonts or `next/font`. Don't re-host modified files. |
| IBM Plex Sans / Mono | SIL OFL 1.1, **Reserved Font Name "Plex"**, trademarked ([licence](https://github.com/IBM/plex/blob/master/LICENSE.txt)) | Using it unmodified is fine. Subsetting or modifying it and shipping it under the Plex name is not. Load it from a font service instead of bundling files. |

### Distribution and marketing

- Every `diagram` embed shows a quiet "Archie & Anie" credit linking to `/?ref=embed`. `REFS` already includes `'embed'`, so referral counting works on day one.
- Default `iso-icon` URLs point at our static assets. That is free for us, and every page load is a brand touchpoint. A `src` override lets people self-host.
- Launch on the shadcn registry index, registry.directory and shadcn.io/awesome. Put `npx shadcn add @archie/diagram` on the homepage next to `npx archie-anie`. The Agent Skill should tell agents about both.

### Keeping it maintainable for a solo founder

- **Five items, one token file, generated outputs.** No hand-edited duplicates of `--v3-*`.
- Components wrap code that already exists (the player, the icons, the button). No new design work is needed for v1.
- Pin a small visual smoke test: build the registry, `shadcn add` into a scratch Next app in CI, and render once. Accept React + Tailwind v4 only. Everything else goes through the custom element.
- No paid "Pro" registry until there is pull. If one comes, gate it with `headers: { Authorization: "Bearer ${ARCHIE_TOKEN}" }`, which shadcn namespaces support.

### Rollout

| Week | Ship |
|---|---|
| 1 | `design/tokens.json` in DTCG format, the generated `archie.css` and Tailwind theme, the `archie-theme` item, and `iso-icon`. Decide the icon licence. |
| 2 | `diagram` (React + `<archie-diagram>`), `edge-accent-button`, `flow-step-card`, and a docs page at `/components` |
| 3 | Registry index PR, launch post, a skill section on components |
| Later | coffee pricing, tour player, share card; a paid block tier only if asked for |

## Risks and open questions

- **Icon ownership is unverified.** The provenance file names a "supplied archive" and no licence. This blocks publishing the icons under any public licence, and it also affects shipping them inside the npm engine.
- **Engine license:** FSL versus MIT is a business call. Once published to npm, it can't be taken back.
- **Package size:** 13 MB of inline artwork is fine for `npx` but heavy for an MCP that loads on every chat. Consider lazy loading per icon.
- **Token auth isn't built.** Cookie sessions only. The CLI `share` and `extract` commands and the Action depend on it. OAuth for remote MCP (PRM plus CIMD) is the largest single item, and it is why (d) comes last.
- **Quality of IR written by the user's own model is unmeasured.** Before promoting "bring your own model", run the E1 documents through a frontier model with only `SKILL.md` and compare the lint and rubric results with Luna.
- **Not verified here:** `shadcn add` from our registry into a fresh app; MCP Apps rendering of our player in Claude or ChatGPT; the "every agent" support claims for Agent Skills beyond Claude Code and Vercel's `skills` CLI; and the llms.txt "v2, August 2026" note, which came from a page summary.
- `DEFAULT_ORIGIN` in `lib/studio/presentation.ts` is a `chatgpt.site` host. Every backlink from the CLI, embeds and components should point at the production domain before launch.
