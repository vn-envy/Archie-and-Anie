# What Archie & Anie should learn from Anatomy

Date: 20 Oct 2026, revised the same day after two reviews (see "Corrections after review" at the end). Input: five reader reports (craft kit, verification, WebGL and 3D, motion UX, method), synthesised here. I spot-checked the main citations on both sides. In the revision I re-read every line a reviewer challenged, ran our own GL probe (`scratchpad/critic-pf/gl/probe.mjs`), and fetched the caniuse feature data and the gpuweb implementation-status wiki.

**Source.** github.com/wheresryan22/anatomy at 1482e84 (18 Oct 2026). MIT, "Copyright (c) 2026 Ryan" (`A LICENSE:1-21`). It was read only: none of its scripts were run, nothing was installed from it, and nothing was copied. Its SKILL.md and references were read as a description of its method, not followed as instructions.

**Ours.** The integration worktree at a3cff9d (branch claude/kind-dijkstra-h8zoyu) and the plan at `scratchpad/plan/phase-plan.md` (Phase 3 is lines 338-374, Phase 4 is 376-409).

**Citation prefixes.**
- `A` is anatomy's repo root.
- `O` is our worktree root.
- `plan:` is phase-plan.md.
- `p2:` is `O docs/strategy/p2-explain-foundation-plan.md`.

**Constraint codes.** Each adoption is checked against these:
- **W** Workers server render: no GPU, no canvas. The shape compiler and gates are not in the Worker at all (check-startup gate (j), `O scripts/check-startup.ts:36-38`, markers `:86`; D17 at `p2:136`).
- **D** Determinism. What is guaranteed today (D11, `p2:130`):
  - SVG, the studio canvas, animated HTML and /s and /e equal Node byte for byte in all three engines;
  - PNG and pre-encode MP4 frame hashes repeat within one engine and one run (cold, warm and after-GIF exports, `O scripts/check-shapes-browser.mjs:35`, `:398-408`);
  - cs_ ids are content hashes.

  There are no stored MP4 goldens.
- **B** Worker bundle and startup budgets (`O scripts/check-startup.ts:18-39`):
  - gate (e) allows the Worker +60 KiB of non-art code (`:27-28`, `:369`), and only 9.9 KiB of it is left (`O docs/strategy/p2-exit-report.md:375-377`);
  - the client home graph allows +40 KiB, of which 6.8 KiB is used (`:369` of the report);
  - P4 exit 10 allows +≤10 KB (`plan:407`).
- **M** The browser matrix: Chromium, WebKit and Firefox. The WebKit and Firefox runs are manual: a `workflow_dispatch` job run once the owner approves it, with a 90-minute timeout (`O .github/workflows/browser-matrix.yml:1-5`, `:13-14`, `:28`).
- **A** Reduced motion and accessibility.
- **S** House isometric style: true iso, 1.7 outlines, three tones, family palettes.

## Summary

1. **Anatomy's look comes from geometry, not shaders.** The look comes from measured geometry discipline:
   - depth order solved by ray-casts;
   - every part held by contacts;
   - bands and seams that end on the silhouette, proved by a line-end check;
   - tubes that neither fold nor pass through solids;
   - monotone profiles whose slope does not wobble;
   - real recesses;
   - density built from structure.

   Anatomy itself forbids shaders for solids and decoration (`A references/webgl.md:23-26`). The adoptions that matter for P3 are CPU-only, deterministic gates (G9 depth order; G10 seated, folds and pass-through; line ends; wobble) and kit-2 primitives, all build-time.
2. **Our P3 shape risk is the authoring loop.** It is one plan line (`plan:345`), and R13 records that AI-composed shapes look generic (`plan:597`). Anatomy's method gives that loop a structure:
   - a brief before geometry;
   - exemplars;
   - a rule book written from rejections;
   - 4x close-ups compared round to round.
3. **The P3 router lint passes vacuously once ring arcs exist.** P3 exit 3, "0 corner touches", is measured by a lint that parses only M/H/V paths (`O scripts/benchmark/diagram-lint.ts:15-18`). This is a cheap, urgent fix.
4. **The Worker budget is the binding constraint for P3, not the GPU.**
   - Only 9.9 KiB of non-art headroom is left.
   - Kit art is bundled as code in two server chunks. For about 60 Level-2 specs it would grow to roughly 50-60 KB gzip per copy (item 27).
   - Shapes stay registry-only (D17) through P3. The compiler and every gate stay build-time, and kit art needs per-id delivery before the first batch lands.
5. **Shaders.**
   - No shaders in P3.
   - No WebGPU in P3 or P4.
   - P4 may later add a client-only WebGL2 layer, for at most 2-3 continuous-field phenomena: budget 8-12 KB gzip measured, loaded with `import()`, behind the staff flag.
   - The SVG stays the only server, share and golden output, and the fallback everywhere.
6. **Code reuse.** Everything below is an idea to reimplement, so no MIT notice is needed unless code is copied. The optional ports are two audit helpers (polyDistance and regionOf) and about 40 lines of print-layout helpers. cappedSegment and the GLSL hashes look derived from third-party code, so they are not port candidates (see Licensing).

## Ranked adoptions

Ranks weigh impact on P3 and P4 exit criteria against cost (S, M, L) and risk. "Exit" names the criterion served (P3 exits are at `plan:357-372`, P4 exits at `plan:397-409`). Item numbers are stable ids from the first draft; items 26-28 are new in this revision. The table is in rank order.

| # | Adoption | Area | Exit | Cost | Risk | Mode |
|---|---|---|---|---|---|---|
| 1 | Router lint that fails closed | P3 Structure | P3-3 | S | Low | Reimplement |
| 26 | Line-end gate on our compiled shapes | P3 Shapes | P3-2 | S-M | Low | Reimplement |
| 27 | Worker byte ledger and per-id kit-art delivery | P3 all; P4 | P3-1, P4-10 | S-M | Med | Our own process |
| 5 | Planted controls and non-empty sweeps in every new gate | P3 all gates; P4 lint | P3-2, P3-3, P3-4, P4-4 | S | None | Reimplement |
| 2 | Shape authoring protocol: brief, exemplars, craft file, fixed critique, round cap | P3 Shapes | P3-1, P3-2 | S-M | Low | Reimplement |
| 3 | G9 depth-order gate | P3 Shapes, Person v2; P4 lint | P3-2, P4-4 | M | Med | Reimplement (2 helpers portable) |
| 4 | G10 seated/contacts gate, crowding, tube folds and pass-through | P3 Shapes, Person v2 | P3-2 | S-M | Med | Reimplement |
| 6 | Blind machine name-it pre-screen before owner batches | P3 Shapes | P3-2 | S | Low | Reimplement |
| 9 | Calibrate Node geometry and G6/G8 masks against the 3 engines | P3 Shapes | P3-2 | S | Low | Reimplement |
| 7 | Pure `storyTimings()` shared by player, video, SRT/VTT and readout | P3 Narration | P3-5 | S | Low | Reimplement |
| 8 | Player a11y and loop fixes; player browser check | P3 shares/embeds, say= | (A) | S | Low | Reimplement |
| 10 | Kit major 2 craft primitives, with a slope-wobble gate | P3 Shapes | P3-1, P3-2 | L (5×S-M) | Med | Reimplement |
| 11 | Person v2: a rig part in kit 2, or an isogen icon, with static poses | P3 Person v2 | P3-1, P3-2 | L | High | Reimplement |
| 12 | Narration motion: hold on inspect, eased packets, truthful carries= | P3 Narration | P3-6, (A) | S-M | Med | Reimplement |
| 13 | Plate with step readout, carried into the 9:16 footer | P3 Templates, 9:16 | P3-6 | M | Med | Reimplement |
| 28 | Photosensitive-flash check (WCAG 2.3.1) | P3 Narration, P4 phen | (A), P4-8 | S-M | Low | Reimplement |
| 14 | Studio: stop the 10 Hz React re-render | P3 Studio | none | S | Low | Reimplement |
| 15 | Extend the existing RENDER_VERSION digest fixtures to the new kinds | P3/P4 shares | (P3-4) | S | Low | Extend ours |
| 16 | Vector lesson handout; focus by stepping tones | P3 Templates → P5 | none in P3 | M | Med | Reimplement (≈40 lines portable) |
| 17 | G11 temporal replay with bisection, becoming lint.ts's sweep | P4 lint (and P3 motions) | P4-4 | M | Med | Reimplement |
| 18 | Add burst and a closed-form critically damped settle | P4 runtime | P4-2 | S | Low | Reimplement |
| 19 | Same-instant readout rule | P4 lint | P4-5 | S | Low | Reimplement |
| 20 | Pop detection by halving test; monotonic ink through fades | P4 lint, FrameSource QA | P4-4, P4-8 | M | Med | Reimplement |
| 21 | Client FrameSource for explainers only | P4 FrameSource | P4-3, P4-8 | L | High | Reimplement |
| 22 | Analytic tone bands quantised to house tones; textures that fade | P4 phen | P4-6 | L / S | Med | Reimplement |
| 23 | Phone-class performance run (4x CPU throttle, 390 px) | P4 player | P4-3, P4-8 | S | Low | Reimplement |
| 24 | Optional WebGL2 effect layer | P4 phen | P4-6 | M | High | Reimplement |
| 25 | Daily kit: zoomed joint stills and transition sheets | Daily kit, P4 QA | (P4-6) | S | Low | Reimplement |

Order of work for P3:
- **Before the first batch of 10 specs:** items 1, 26, 27, 5, 2, 3, 4, 6 and 9. Gates must exist before specs are judged by them, and kit art needs per-id delivery before it grows.
  - Item 9's calibration needs a matrix run that the owner approves. Schedule it before the first batch is judged.
- **Then, with say=:** items 7 and 8.
- **Then:** items 10 and 11.
- **Then, with templates:** items 12, 13, 28 and 14. Batch every player change (items 7, 8, 12 and 13) into one RENDER_VERSION bump.
- **Can slip:** items 15 and 16.

Order of work for P4:
- Do 17, 18 and 19 with lint.ts.
- Then 20 and 21 with FrameSource, and 28 for the phenomena.
- 22 and 23 come with the packs.
- 24 comes last, and only if the art review asks for it and the fallback-rate signal justifies it.

---

### 1. Router lint that fails closed

- **Theirs.**
  - `A scripts/line-ends.mjs:41`, `:49-70`: Bezier curves are subdivided until every control point lies within a screen tolerance of the chord. A budget of 16,384 subdivisions is declared at `:41`, and the run throws when the budget is exhausted (`:52`). This bounded-error flattening, with a throw, is the part worth learning from.
  - Their check also shows what to avoid:
    - its command regex matches only known commands (`:79`), so anything else is skipped silently rather than refused;
    - arcs are sampled by count through the browser's `getPointAtLength` (`:117-126`), not to a bounded error, and so need a DOM;
    - `geometryOf` returns `[]` for `<circle>` and `<ellipse>`, although `:10` selects them (`:131-158`).
  - `A kit/audit.mjs:1267-1368`: crowding counts a bend or end within 1 px of another outline, with widths included.
  - `A kit/audit.mjs:980-989`: terminals.
- **Ours.**
  - `O scripts/benchmark/diagram-lint.ts:15-18`: the regex reads only `[MHV]` and silently drops other commands.
  - `:22-29`: `touch()` assumes orthogonal segments and exact centreline equality.
  - P3 adds ring-arc fixed paths (`plan:349-351`), while exit 3 requires 0 corner touches (`plan:366-370`). With arcs, the lint reports 0 without having measured anything.
- **Adopt.**
  - Parse M, L, H, V, C, Q, A and Z in Node. Flatten Beziers by subdivision to a screen tolerance with a budget throw (the anatomy method), and flatten arcs analytically: endpoint to centre parameterisation, then bounded-error sampling.
  - **Our addition:** throw on any unknown command and on any element the lint does not model. Anatomy's own check drops these silently, which is the failure mode we are fixing.
  - Measure stroked-outline distance with a tolerance (a bend or end within about 1 px of another route counts).
  - Add an ends-on-port count and a through-foreign-node count.
  - Keep today's exact counts as the frozen baseline for the 20 projects, and gate the new measures on the new kinds first.
  - Share the flattener with item 26.
- **Test.** Planted controls:
  - an arc route grazing a corner must fail;
  - a path with an unknown command must throw;
  - a `<circle>` route must throw until it is modelled.

  Also: the 20 projects' counts stay unchanged, and each of the 5 exit scenes reports a non-zero segment count.
- **Constraints.** Node only; no render bytes change (W, B and D unaffected). M, A and S do not apply.

### 26. Line-end gate on our compiled shapes (new)

- **Theirs.** Anatomy's central craft check: "every line ends on something" (`A SKILL.md:74`, `:115`; `A references/verify.md:269`; `A scripts/lines.mjs`). Every open subpath of a texture line must end on another stroke, a dot or an outline within a tolerance, or under a fill painted after it. Theirs runs in a browser.
- **Ours.** The first draft used this check only for its curve flattener. Our compiled art has no transforms (G2, `O lib/shapes/validate.ts:102`), so a Node version can run over every compiled cs_ shape in all 6 art states (`O lib/shapes/types.ts:13`). It would catch the faults the first draft found by eye:
  - the gavel's band nubs, where P9 arc ends pass the host's silhouette (`O lib/shapes/kit/primitives.ts:289-295`);
  - the raindrop tip's near-tangency with the plate corner.
- **Adopt.**
  - For every open stroke in the compiled clean art (P9 band arcs, ring arcs, creases, open details), check that each end lies on a later-painted outline, a dot or a face, within a tolerance in layout units. Otherwise, it must end under a fill painted after it.
  - Use the item 1 flattener, which fails closed on unknown commands and elements.
  - Report each failing end with its part id and state.
- **Mode.** Reimplement in Node.
- **Test.**
  - A planted open arc ending in mid-air fails.
  - The 6 registry shapes pass, or are listed with a reason; the gavel is expected to fail until its bands are fixed in kit 2 (item 10b).
- **Constraints.** Build time only (W, B); no bytes change (D); S improves.

### 27. Worker byte ledger and per-id kit-art delivery (new)

- **Theirs.** Nothing comparable. Anatomy inlines every page (turning-dial: 4,338 lines).
- **Ours.**
  - Under D7's wave-2 amendment (`p2:126`), every registry shape's drawn art (`O lib/architecture/kit-art.json`) is bundled once each into three chunks: the RSC shares chunk, the SSR render chunk and the client render chunk. Gate (e) counts it as code (`O scripts/check-startup.ts:36-38`).
  - Today the 6 shapes come to 5.1 KiB gzip (`O docs/strategy/p2-exit-report.md:372`; I measured 130,771 B raw and 5,129 B at gzip -9).
  - About 60 Level-2 specs, plus the Person v2 poses and 12 props, extrapolate to roughly 50-60 KB gzip per copy, with two copies in dist/server. That is against 9.9 KiB of Worker headroom (`p2-exit-report.md:375-377`) and 33 KiB left on the client home graph (`:369`).
  - Kit-2 primitives add paths per state: tone bands, crease rings, collars, recess walls and up to 4 details.
- **Adopt.**
  - **(a) Per-id ASSETS delivery for kit art,** as D7 already does for library art (check-startup gates (h) and (i), `:31-35`), before the first batch lands.
  - **(b) A kit-2 per-state byte gate** extending D10: a mean clean size of ≤2,500 B and a maximum of 4,000 B (`p2:129`).
  - **(c) A P3 byte ledger.** Every adoption that touches `render.ts`, `presentation.ts` or `story-player.ts` carries a measured gzip estimate against gate (e). mountStory is in the Worker bundle because pages inline it (gate (i), `O scripts/check-startup.ts:32-35`; `O lib/studio/share-page.ts:19-21`).
- **Test.** check-startup (j) reports kit art per chunk, and gate (e) holds after each batch of 10.
- **Constraints.** B is the point. Per-id fetches must keep (i)'s at most 30 ASSETS fetches per draw.

### 2. Shape authoring protocol

- **Theirs.**
  - **Design record before geometry:** `A SKILL.md:56`, `:63-65`; `A references/walkthrough.md:1-75`.
  - **Open the closest example first:** `A SKILL.md:14-25`; "take its finish, not its object" at `:64`.
  - **Rules written from rejections:** `A references/craft.md:3`, `:28-47`; the faults-and-fixes table at `A references/verify.md:307-351`.
  - **4x close-ups:** of every junction in both themes, in a fixed fault order, compared with the previous round (`A references/verify.md:179-197`).
  - **Time-box and record cost:** `A SKILL.md:58-62`; `A CHANGELOG.md:46`.
  - **Evals that demand process evidence:** `A evals/evals.json:7,13,19,25,31`.
  - **Self-review as a pre-filter.** Self-review comes before the owner's review, not in place of it. Their guidance is to look "before anyone else does" (`A references/verify.md:3`), and "The owner finds faults by zooming in, so you zoom in first" (`A SKILL.md:71`). Our plan takes the same position.
- **Ours.**
  - The loop is one line (`plan:345`).
  - The spike needed 4 critique rounds (`p2:1721`).
  - Generic AI shapes scored about 8 of 12 (R13, `plan:597`).
  - The owner sheet already shows every registry shape in all 6 states at 24, 32 and 64 px, each beside its 3 nearest library icons, plus a 128 px view and the motion (`O scripts/shape-sheet.ts:12-14`).
  - Lessons are scattered: `p2:892-895` (chloroplast coin stack, off-grid spike) and `O docs/evaluations/founder-set-2026-11/README.md:76-77` (f03 drawn as a well).
- **Adopt.** A project skill, `.claude/skills/shape-author/`, that runs:
  1. **Brief.** A sidecar per spec, kept outside the hashed JSON so D5 ids do not move (`p2:124`). It holds:
     - the literal object a 14-year-old would name;
     - the one feature that tells it apart from its 3 nearest library icons;
     - the motion verb and its meaning;
     - at most 12 parts, each with a job;
     - the reason for each accent.
  2. **Exemplars.** The 2 nearest approved specs by technique (spec JSON plus sheet PNG).
  3. **Craft file.** Anti-patterns, each with its case and date, and a "You see | Fix" table. Critique findings cite the table's row ids.
  4. **Each round** reuses the sheet's existing views (6 states at 24, 32, 64 and 128 px, the motion, the nearest 3 icons) and adds three new pieces:
     - 4x and 8x crops of every junction, taken from G10's contact pairs;
     - a comparison with round N-1;
     - a 256 px column.

     The critic reads them in a fixed order and writes what improved and what regressed against round N-1.
  5. **Round cap.** After 4 rounds the spec goes to the owner marked "stuck". Each spec has a review record: rounds, tokens, cost, gate results per round.
  6. **Completeness check.** check-shapes fails a new registry id that has no review record. Outcome gates stay the pass/fail.
- **Mode.** Reimplement. No anatomy text or code goes into the skill.
- **Test.**
  - Run the skill on 5 dev concepts and compare rounds and cost against the spike.
  - Score its own held-out concept list once. It must never contain founder-set held-out cases.
  - check-shapes must refuse a planted spec that has no review record.
- **Constraints.**
  - Build-time only (W, B).
  - The brief stays outside the hashed spec, so ids are unchanged (D).
  - The craft file is written in house terms (S).
  - Token cost is about 25 images per round, bounded by the cap.

### 3. G9 depth-order gate

- **Theirs.**
  - `A kit/audit.mjs:607-651` (overlapsOf): an SDF ray-cast depth raster at a 0.25 step over each pair's screen-box overlap (`depthAt` at `:484-516`).
  - `:571-605` (measure): tolerance 0.3 and a minimum area of 0.25 px².
  - `:518-569` (regionOf): close and erode, so slivers do not count.
  - `:726-772` (depthOrder): interlocking pairs are reported as cycles.
  - `:657-724` (orderKeys).
  - `A references/craft.md:194`: hand-set keys fail "past a few dozen overlapping parts". The 190 and 133 misordered pairs that measured keys took to 0 are from the first Raptor, which has about 270 solids in 478 items (`A references/craft.md:23`).
- **Ours.**
  - Parts paint in written order (`O lib/shapes/spec.ts:4-6`; `O lib/shapes/compile.ts:218-229`), and nothing checks it (`O lib/shapes/validate.ts:5-26`).
  - Our specs have at most 12 parts (`O lib/shapes/spec.ts:58`), so G9 will find far fewer problems on Level-2 icons than on the Raptor.
  - G9 is a safety net for Level-2 specs. It earns its cost on Person v2 and on P4 scenes.
  - The explainer kit sorts on u+v+w (`O marketing/explainers/kit/src/iso.ts:5`, `:54`).
- **Adopt.**
  - **Module.** `lib/shapes/depth.ts`, imported by validate.ts and scripts. Later it is also imported by the P4 Studio lint panel (`plan:384`, `:387`), only through a client-side `import()`, run in a Web Worker or on demand, and never on the main thread during playback.
  - **Guards, which do not cover a new module today:**
    - add `shapes/depth` to the request-path guard's patterns (`O scripts/check-shapes.ts:320-321`), with a planted import in its self-test (`:322-323`);
    - add it to check-explain-render's COMPILER regex (`O scripts/check-explain-render.ts:535`, probes `:538`);
    - add a marker string to check-startup (j) (`O scripts/check-startup.ts:86`).
  - **Geometry.** Use analytic ray-primitive intersection along -(1,1,1) for the closed vocabulary: box, axis cylinder, ellipsoid, extrude or plate prism, union (nearest member), and tube (capped segments). The lathe uses profile root-finding.
    - Prefer this to SDF marching.
    - Use a coarse raster step, refined only near cells where the two parts disagree.
  - **Rule.** For every overlapping pair of non-mark parts, erode the disagreement region, and fail on a core area at or above the threshold.
    - Exempt marks, glyphs and rings on their own `on` host.
    - Print the order the solver wants as critique text. **Never reorder at compile time**, because order is hashed into the cs_ id.
  - **Reuse.** The same function serves Person v2 poses (item 11) and P4 lint at each sampled t (item 17).
- **Mode.** Reimplement. polyDistance (`A kit/audit.mjs:100-118`) and regionOf (`:518-569`) could optionally be ported under MIT. Reimplement capped-cylinder and capsule distances from the published formulas; see Licensing on cappedSegment.
- **Test.**
  - The 6 registry shapes pass unchanged.
  - A planted spec with two parts swapped fails.
  - A flush box-on-box contact passes, which tunes the tolerance.
  - shapes-golden bytes are unchanged.
  - **Cost.** Give the gates their own measured time ceiling in check-shapes, for example G9 plus G10 at most N ms per spec, gated cold, with N set from the first measurement.
    - The existing ceilings time only the compiler: cold ≤25 ms first and ≤45 ms registry, warm ≤5 ms and ≤30 ms (`O scripts/check-shapes.ts:48-50`).
    - Anatomy's cost scales with raster cells times ray-casts per overlap. Its audits take 85 s quick and 17 minutes full on 28 parts (`A references/verify.md:156`; `A references/3d.md:261`).
    - check:engine runs check-shapes (`O package.json:17`), so it must stay in seconds.
- **Constraints.**
  - Pure math and deterministic (D).
  - Build time in P3 (W, B). The validate.ts request-path guard already forbids gates on request paths.
  - If request-time compiling ever lands, it needs its own request-time CPU budget. The publish render must stay under 40 ms (`O scripts/check-share-render.ts:68`).
  - M, A and S do not apply.

### 4. G10 seated/contacts gate, crowding, tube folds and pass-through

- **Theirs.**
  - `A kit/audit.mjs:1097-1126` (supports): a contact graph from the ground, with loose, hanging and sunk lists.
  - `:835-860` and `:980-989`: tube ends must sit within 0.15 of a mount.
  - `:870-978` (clearances): tubes checked against every solid along their whole run, with "through" and "close" kinds.
  - `:1128-1182` (folds): a screen turn over 140° within 4 radii while the real turn is under 110°, and a pinch test (`A references/craft.md:254`, `:278-279`; `A references/verify.md:265`).
  - `:1574` (selfOverlaps): a tube whose screen outline folds back on itself, turning on a radius under its half-width.
  - `:1619-1685`: solids sunk more than 0.5 fail.
  - `:1267` (crowding): an accidental touch on screen is a defect.
  - `A references/craft.md:260-271`: flush, tangent, or a rim landing on a round body at sqrt(R²-a²).
- **Ours.**
  - `on` only has to name an earlier part (`O lib/shapes/spec.ts:140-147`).
  - G2 checks extents only (`O lib/shapes/validate.ts:85-96`).
  - Tubes take up to 8 points (`O lib/shapes/spec.ts:92`).
    - In true iso, an axis-aligned right-angle bend turns 120° on screen (u to v, or u to w).
    - P6 mitres every bend and bevels only past 120° (`O lib/shapes/kit/primitives.ts:408-410`), so those bends come to a sharp outer point.
    - Two close bends, or a diagonal leg toward the viewer, can fold the outline back.
  - **Gavel** (`O assets/shapes/gavel.json:6-10`, seen in `scratchpad/craftkit-probe/gavel-band-zoom.png`):
    - the head floats 6.5 units above the block in the still; this may be intended for `lift`, which is why an allowlist is needed;
    - the handle (r 3) ends at x 5.5, about 0.9 off where its rim should land on the head;
    - the white bands notch the head's outline.
  - **Raindrop:** the drop's tip lands 0.5 unit from the ground plate's far corner on screen, under 1.7 strokes (`O assets/shapes/raindrop.json:34-41`; `raindrop-tip-zoom.png`).
- **Adopt.** Reuse the item 3 geometry:
  - (a) a part with `on` lies within 0.5 of its host's surface;
  - (b) every non-mark part connects through contacts to the lowest solid;
  - (c) no two solids interpenetrate past a threshold unless one is the other's `on` host;
  - (d) both ends of a tube touch a solid;
  - (e) crowding: a silhouette extreme, corner or line end with 0 < d < stroke + 1 unit to an outline it is not in contact with;
  - (f) **pass-through:** a tube's whole run keeps clear of every solid it is not mounted on;
  - (g) **folds and pinches:** no tube outline doubles back on screen or pinches to a V. Calibrate the thresholds on our own tubes;
  - (h) **self-overlap:** no tube's screen outline turns on a radius under its half-width.

  Intentional floats (a falling drop, a cloud, the gavel's lift) go in a build-side allowlist keyed by cs_ id and part, with a reason, printed every run. There is no grammar change, so kit 1 stays frozen.
- **Mode.** Reimplement.
- **Test.**
  - Planted specs fail: a floating box, a sunk box, a mark off its host face, a near-tangent pair, a tube through a box, and a tube with a close U-bend.
  - The 6 registry shapes pass or appear on the allowlist.
  - Person v2 props must pass (d) at the hand frame.
  - G9 plus G10 stay within the gate-time ceiling from item 3.
- **Constraints.**
  - Build-time and deterministic (W, D, B).
  - Thresholds are stated in layout units on the 0.5 grid, since icons are seen at 24-256 px.
  - The allowlist needs owner review.

### 5. Planted controls and non-empty sweeps

- **Theirs.**
  - `A scripts/turn-check.mjs:543-549`: each live layer is reversed, and the run fails if the control passes.
  - `A kit/turn-audit.mjs:1087-1101` and `A references/3d.md:257`: only a full run prints "passed".
- **Ours.**
  - `O scripts/check-shapes.ts:178-239` already has one negative case per gate.
  - diagram-lint has no control.
  - `O scripts/check-shapes-browser.mjs:466-467,485` prints PASS when the MP4 frame-hash step does not apply.
- **Adopt.**
  - Every new gate evaluates a planted fault in the same run and fails if the control passes. That covers G6, G8 to G11, the router lint, line ends, folds, flashes and pops.
  - Sweeps assert a non-zero sample count.
  - The browser run asserts that at least one engine ran each frame-hash step.
  - Import guards keep a planted import per new module (items 3 and 24).
- **Mode.** Reimplement as a convention.
- **Test.** The convention is self-testing: removing a gate's logic makes its own control fail.
- **Constraints.** None affected; a few ms per run.

### 6. Blind machine name-it pre-screen

- **Theirs.**
  - "You can name it" (`A references/verify.md:249-252`; `A SKILL.md:77`).
  - It is not blind: the author judges its own figure.
- **Ours.**
  - Blind naming happens only at exit, with 5 humans (`plan:364`).
  - Owner batches are about 6 h in tens (`plan:358`).
- **Adopt.** A fresh-context vision critic sees only the 24, 32 and 64 px renders, never the label, spec or brief, and gives its top 3 names.
  - Specs must hit the top 3 at 64 px before an owner batch.
  - A guess that names an existing library icon or approved spec goes to the motif-collision registry.
  - It runs offline in the already-budgeted Opus loop (`plan:142`), never in CI, and never on held-out cases.
- **Mode.** Reimplement.
- **Test.** On the first batch, compare it with the 5 human reviewers. Keep it advisory if they disagree by more than the margin set then.
- **Constraints.** Offline only; does not affect W, D or B.

### 9. Calibrate Node geometry against the browsers

- **Theirs.** Node bounds are checked against Chrome getBBox, getPointAtLength and painted pixels (`A scripts/audit-affine-bounds.test.mjs:22-40`; `A scripts/audit-empty-clipping.test.mjs:20-30`; `A scripts/curve-density.test.mjs:13-27`).
- **Ours.**
  - G2 to G4 read the SVG with regexes (`O lib/shapes/validate.ts:98-111`).
  - The G6/G8 prototype rasterises with sharp (`scratchpad/design/generative-shapes/validate.js:15-20,60-63`).
  - The browser check compares bytes, never painted geometry.
- **Adopt.** A step in check-shapes-browser:
  - for every shape and state, compare the painted box with Node's fit ± half the stroke;
  - compare the Node 24, 32 and 64 px masks with each engine's within a tolerance, before 60 specs are judged by G6.
- **Mode.** Reimplement.
- **Test.** The step itself, plus a planted mis-sized shape that must fail.
- **Constraints.**
  - Test-time only. It runs in Chromium every time.
  - WebKit and Firefox run only in the manual matrix (M). Schedule that run, which needs owner approval, before the first batch of 10 is judged.

### 7. Pure `storyTimings()`

- **Theirs.** One source of truth for timing, as pure functions of time that the build samples, the audit walks and the page plays (`A references/motion.md:123`, `:139`).
- **Ours.**
  - **Step timings are private to mountStory.** They are computed inside the DOM-bound `mountStory` (`O lib/studio/story-player.ts:63-66`), and the player exposes only `{duration, step, complete}` (`:521-530`). So an SRT/VTT writer cannot get them without a DOM.
  - **Video export already uses the player.** It takes the story length from the player itself, `player.renderAt(0).duration` (`O lib/studio/video-export.ts:71`), and draws every frame through renderAt (`:139`). `video-layout.ts` only wraps title, hold and end segments around that length.
  - P3 exit 5 needs SRT within 1 frame of the MP4.
- **Adopt.**
  - Extract `storyTimings(config)` and use it in mountStory, the SRT/VTT writer, the readout (item 13) and the handout.
  - **Keep mountStory closed.** It is deliberately self-contained (`O lib/studio/story-player.ts:50`; its helpers are local, for example clamp at `:268`), because pages inline `mountStory.toString()`. The Worker minifies that function and Node does not (`O lib/studio/share-page.ts:19-21`). A free module-level reference would therefore be renamed in the Worker build only: Node pages would work, while Worker pages throw a ReferenceError. Two ways to share the code:
    - (a) Pass storyTimings into mountStory as an argument, inlined as its own static `const storyTimings=(…)` string next to the player, with check-startup (i) extended to find it.
    - (b) Keep one copy inside mountStory and one module copy, with a property test that both agree.
  - Add a check that executes the minified inlined player from dist/server, not one that only compares bytes.
- **Mode.** Reimplement.
- **Test.**
  - A property test: SRT cue starts equal frameAt boundaries within 1 frame for every template.
  - check-story and check-video stay byte-identical for diagrams.
- **Constraints.**
  - **Any player change forces a RENDER_VERSION bump (D).** It changes the stored renders, and check-share-render already fails without a bump (`O scripts/check-share-render.ts:139-150`, `:168-184`).
  - **A bump redraws every published share** on its next view (`O lib/studio/shares.ts:13-16`; `file()` at `:18`), at Worker CPU cost and with R2 writes.
  - **Batch the bump.** Put items 7, 8, 12 and 13 into one bump, and plan for the redraw load.
  - **Count the growth (B).** The player's growth is Worker non-art code, counted against gate (e) (item 27).

### 8. Player a11y and loop fixes, with a player browser check

- **Theirs.**
  - **Announce phases.** Write only phase changes to a polite live region, never per-frame numbers. Wait for about 700 ms of quiet after continuous input. Leave the region empty at load and fill it with the current state on focus, so a screen reader hears the state when it arrives rather than a stale line (`A references/motion.md:157-158`).
  - **Value text.** Write aria-valuetext only when the reader's choice changes (`:21`).
  - **Write only when the text changes** (`A kit/react/live.tsx:59-66`).
  - **Loop.** Read the newest IntersectionObserver entry and stop the loop when settled (`A references/motion.md:10`; `A kit/react/live.tsx:23-47`, `:68-96`).
  - **Keys** on a focusable root (`A references/motion.md:20-24`).
  - **A motion-UX checklist** (`A references/verify.md:278-305`).
- **Ours.**
  - **Clock in the live region.** `#status role="status"` gets `"12.3 / 40.0s"` on every signal (`O lib/studio/presentation.ts:86`), about every 100 ms (`O lib/studio/story-player.ts:496`).
  - **Steps are announced only while playing or scripted** (`O lib/studio/story-player.ts:390`).
    - Steps reached with Previous/Next, `go()` or `seek()` are never announced, because those calls set `playing=false` (`:521-530`).
    - Reduced-motion users get no autoplay (`:61`), although `play()` still works under reduced motion (`:521-530`).
  - **Oldest IntersectionObserver entry:** `es[0]` is read at `O lib/studio/story-player.ts:504` and `O lib/architecture/render.ts:351`.
  - **The rAF loop never stops** (`O lib/studio/story-player.ts:495-499`).
  - **No keyboard on the stage.** The stage is `<main id="stage" aria-label="Animated diagram">` (`O lib/studio/presentation.ts:86`).
- **Adopt.**
  - Make #status an aria-hidden visual readout.
  - **Live region.**
    - Announce every step change, however it was reached (play, Previous/Next, go, seek), 700 ms after scrubbing goes quiet.
    - Leave the live region empty at load and fill it with the current step on focus.
    - Make one announcement per step: the step words, or the say= line when narration is on, never both.
  - Use `es[es.length-1]`.
  - Stop requesting frames when nothing moves or the player is hidden, and restart on input.
  - **Keyboard.**
    - Keep the `main` landmark.
    - Put `tabindex=0`, the key handlers and a `:focus-visible` ring on an inner wrapper (a `div role="group"` with an aria-label) or on the SVG host, never on `main`.
    - Keys: ←/→, Space, Home, End and Escape, handled only while focused.
  - Add `scripts/check-player-browser.mjs` (Playwright) with these checks:
    - 0 rAF callbacks after 2 s paused or offscreen;
    - no DOM mutations under `reducedMotion: 'reduce'` without input;
    - ←/→ sets the live region to the step words;
    - the live region is empty at load;
    - the `main` landmark is still present;
    - no horizontal scroll at 390 px.

    It runs continuously in Chromium. WebKit and Firefox run in the manual matrix as a phase-exit check, with its runtime budgeted against the 90-minute job.
- **Mode.** Reimplement. The fixes live inside mountStory, because shares inline it. Do not port kit/react.
- **Test.** The new browser check, with a planted control: a looping rAF must be caught.
- **Constraints.**
  - The renderAt path is untouched, so the cold/warm MP4 repeatability check is unaffected (D).
  - Share, embed and animated HTML renders change. They go in the batched RENDER_VERSION bump (item 7).
  - The Worker bytes count against gate (e).
  - Improves A; covers M.

### 10. Kit major 2 craft primitives

These are new kit-2 primitives. Kit 1 bytes and ids stay frozen under D5 (`p2:124`; `O lib/shapes/types.ts:6` KIT_MAJORS).

- **(a) Lathe v2 and a slope-wobble gate.**
  - **Theirs.**
    - Monotone Hermite slopes (`A kit/lathe.mjs:204-227`); `craft.md:290` calls this Fritsch-Carlson. The code is in fact PCHIP: weighted-harmonic-mean interior slopes (w1=2h_k+h_{k-1}, w2=h_k+2h_{k-1}) with the three-point shape-preserving end rule (`:209-225`). That is Fritsch-Butland 1984 (Moler's `pchip`), not the 1980 Fritsch-Carlson α/β limiter.
    - Curves only through runs of smooth knots (`:229-260`).
    - Creases only at hard knots (`:614-618`).
    - A wobble audit (`A kit/audit.mjs:1687-1723`). The monotone Hermite is only C1: with hand-typed knots its slope plateaus at each knot and overshoots between them, so tone bands stall and lurch (`A references/craft.md:291`).
  - **Ours.** Catmull-Rom through every profile point, so there are no corners and overshoot is only clamped (`O lib/shapes/kit/primitives.ts:348-363`); one body tone (`O lib/shapes/compile.ts:160-166`).
  - **Adopt.**
    - a corner flag per profile point;
    - a PCHIP (Fritsch-Butland) curve per smooth run, implemented from the published description;
    - bands split at corners, each toned by P1 from its meridian normal;
    - a P9 crease per corner ring;
    - keep the Schneider Bezier fit;
    - a wobble gate that flags a smooth run whose slope turns between its ends. The kit-1 Catmull-Rom lathes are measured by the same gate, reported but not gated, since kit 1 is frozen.
- **(b) Bands end inside the outline.**
  - Theirs: arcOf solves the limb angles exactly and trims 0.3 px at each limb (`A kit/lathe.mjs:948-998`).
  - Ours: a band is drawn after its host, with round caps that pass the host's silhouette (`O lib/shapes/compile.ts:185-190`, BAND_W at `:40`; `O lib/shapes/kit/primitives.ts:289-295`). The gavel's nubs, seen at 4x, come from this.
  - Adopt:
    - a flush band is drawn at the host's radius and trimmed by half its width at each limb;
    - a raised band becomes a collar that splits the host into far body, collar and near body;
    - item 26 proves that the ends land.
- **(c) Tubes.**
  - Theirs: fillets of about 2.6r (`A kit/lathe.mjs:1083-1115`); end caps are the projected cross-section (`A kit/tube.mjs:34-51`); a route is split into chunks, each with its own depth (`:200-291`).
  - Ours: P6 mitres every bend, bevelling past 120°, and caps both ends with screen semicircles, as one part (`O lib/shapes/kit/primitives.ts:408-432`).
  - Adopt:
    - 3D fillets of at least 2 gauges, then the Schneider fit;
    - an end on a u, v or w face proved by G10 gets that plane's iso ellipse;
    - an optional front/back split ordered by G9 (a stethoscope round a neck, a stem behind a leaf);
    - G10 (f) to (h) checks every kit-2 tube.
- **(d) Recess.**
  - Theirs: inner walls toned by facing, clipped to the opening (`A examples/desk-computer/build.mjs:67-92`; `A references/craft.md:316-322`).
  - Ours: openings are flat mark plates (`O assets/shapes/ballot_box.json`).
  - Adopt: a `recess` part on a box or plate face (rect, stadium or arch, plus a depth). It also serves P4 true-shape sections.
    - **Clipping.** Clip its walls at compile time, with no clipPath ids. Clip exactly: the openings are lines and circular arcs that project to iso ellipses, so wall edges can be intersected with them analytically.
    - **Fallback.** If a polygon clipper such as Sutherland-Hodgman is used, the curves it flattens must be refit with the Schneider fit to within 0.35, to keep exact arcs and fitted Beziers (see "What we already do better").
    - **Bytes.** The kit-2 per-state byte gate (item 27b) applies.
- **(e) Detail budget for small solids.**
  - Theirs: density comes from feet, rails and knobs (`A references/craft.md:23,33`; `A examples/push-button/build.mjs:66-86`).
  - Ours: G1 allows 4 solids and only tubes and rings as details (`O lib/shapes/validate.ts:59-73`). The hospital bed has no legs or rails.
  - Adopt: allow `role: detail` on solids at most a fifth of the span, at most 4 of them. Each must touch a solid (G10) and keep G6 at 24 and 32 px.
- **Mode.** Reimplement all five.
- **Test.**
  - New goldens per kit-2 shape.
  - Kit 1 shapes-golden unchanged.
  - Item 26 proves that band ends lie inside the host outline.
  - G2's 0.5774 ratio holds for crease rings and face caps.
  - G7 contrast for band boundaries in the mono states.
  - The wobble gate has a planted control: a hand-typed profile that lurches.
  - The kit-2 per-state byte gate holds (item 27b).
  - Compile cost stays within check-shapes' ceilings, all measured in Node (`O scripts/check-shapes.ts:48-50`):
    - cold: ≤25 ms for the first compile and ≤45 ms for the registry;
    - warm: ≤5 ms per spec and ≤30 ms for the registry.
- **Constraints.**
  - **The compiler is not on Workers today.** Gate (j) fails the build if any runtime chunk holds it (`O scripts/check-startup.ts:36-38`, markers `:86`; D7 at `p2:126`; D17 at `p2:136`).
  - **Lifting D17 would ship the whole compiler.** Kit 2 cannot ship alone, because D5 keeps every major compilable.
    - The reviewer bundled `lib/shapes/compile.ts` with esbuild `--minify`, zod external (`scratchpad/critic-pf/compile-nozod.js`). I measured that bundle at 24,843 B at gzip -9.
    - validate.ts and depth.ts would come on top, for any untrusted spec.
    - All of this is against 9.9 KiB of headroom, and gate (j) would have to be rewritten.
  - **So keep shapes registry-only (D17) through P3.** All about 60 Level-2 specs are authored offline and owner-reviewed, so the compiler and every gate stay build-time. Request-time compiling belongs to a later phase with its own budget.
  - Output stays plain paths, with no transforms (S, D).
  - Skip their shine and shade stripes on icons.

### 11. Person v2: a rig part, with static poses

- **Theirs.**
  - Convex parts only; links at a joint share one radius (`A references/3d.md:163-170`).
  - Hinge chains are driven from one value (`:208-213`).
  - Order comes from separating planes (`:215-219`).
  - **Rotations are rebuilt, not transformed.** "Rotations about z can't be done with a screen transform: rebuild the rotating paths" (`A references/kit.md:104`). Precomputed frames must move nothing more than 0.25 px per step (`A references/motion.md:81`).
  - Anatomy draws no people (`A README.md:309`). This is method only.
- **Ours.**
  - The library person is a cylinder plus a circle (`O assets/isometry/source/icons-v9-business.js:6`).
  - **The grammar cannot hold a capsule rig.**
    - G1 counts a union as 1 solid only when it has up to 3 members; otherwise it counts its member count (`O lib/shapes/validate.ts:10-11`, `:65`).
    - A union takes only 2-4 box, cylinder or convex members (`O lib/shapes/spec.ts:85`, `:91`).
    - A capsule rig (pelvis, torso, head, 8 limb segments plus joint balls) breaks MAX_PARTS=12 (`O lib/shapes/spec.ts:58`) before any of the 12 props is added.
  - **No morph verb.** VERBS has no morph (`O lib/shapes/spec.ts:51`), so a spec cannot request one.
  - **morph() cannot animate a pose change honestly.** It emits SMIL `<animate attributeName="d" values="pose0;pose1">` on one fixed element list (`O lib/shapes/kit/isogen.ts:252-258`, `:433-441`). So every pose shares one paint order, and the in-between frames are linear point interpolation, not iso projections of any pose.
  - G2 requires every emitted ellipse to be iso and bans rotate and skew (`O lib/shapes/validate.ts:12-15`, `:102`). A limb at an in-between angle has non-iso end ellipses.
- **Adopt.** Choose one of two routes before building:
  - **(A) A kit-2 grammar change.** A `figure` (rig) part with a pose parameter (stand or sit), a fixed internal list of axis-aligned capsules (pelvis, a kit-2 lathe torso, head, upper and lower limbs), a hand frame (grip point and axis) for props, and its own G1 rule, for example "one figure counts as one part against MAX_PARTS and as 2 solids against G1", so props still fit the budget.
  - **(B) An isogen library icon outside ShapeSpec,** like the 193 library icons. G1, G9 and G10 must then be adapted to run on it.

  On either route:
  - **Poses.** Stand and sit are separate static drawings with no animated transition in P3. Joints turn by 0° or 90° only, so every axis stays on u, v or w and every ellipse stays iso.
  - **Order.** Each pose's order is solved by G9 and frozen into the goldens.
  - **Props.** The 12 role props attach at the hand frame and must pass G10.
  - **A later transition** would need three things:
    - keyframes rebuilt at small joint-angle steps (≤0.25 px of movement per step);
    - one G9 order valid across all keyframes, splitting parts where no such order exists;
    - an explicit G2 exception for in-between frames.

    It is out of scope for P3.
- **Mode.** Reimplement.
- **Test.**
  - G9 and G10 per pose.
  - G6 for both poses at 24 and 32 px.
  - Goldens per pose and per prop.
  - On route (A), a planted over-budget figure must fail the new G1 rule.
- **Constraints.**
  - Limbs fall under 2 px at 24 px; G6 decides whether that is acceptable.
  - Sitting needs a seat contact.
  - Two poses × 6 states plus 12 props count in the kit-art byte ledger (item 27).
  - Compile time per pose must fit check-shapes' ceilings.

### 12. Narration motion

- **Theirs.**
  - Pause on hover, focus or press, and resume 3.6 s after the last interaction (`A references/motion.md:12`; `A examples/raptor-engine/live.js:732-741`).
  - Envelopes with a smoothstep attack; "setting a value to 1 in one frame is a pop" (`A references/motion.md:84-104`).
  - The readout comes from the same state that moves the parts (`A references/motion.md:13`).
- **Ours.**
  - The story keeps advancing while a step is being inspected (`O lib/studio/story-player.ts:256-263`, `:467-468`).
  - **Packets.** The packet dot travels linearly (`:296`) and pops in within one frame (`:303` sets opacity `'1'`). The payload label already ramps its alpha linearly, `clamp(k/.08)` with k running over 1.3 s, which takes about 0.1 s (`:424`).
  - The payload decodes through `#*+=/` glyphs (`:439`), and the carried content is hidden under reduced motion (`:423`; `O lib/architecture/render.ts:305`).
- **Adopt.**
  - **(a) Hold on inspect.** Ease playback to 0 on inspection and resume after about 3.6 s. It applies only to live playback: renderAt and export never hold. The rules (WCAG 2.2.2):
    - never auto-resume after an explicit Pause;
    - never auto-resume under reduced motion;
    - never auto-resume while keyboard focus stays in the stage.
  - **(b) Eased packets.**
    - Travel uses a trapezoid profile, and the dot's alpha gets a 0.1 s smoothstep attack.
    - The payload's existing 0.1 s linear ramp becomes a smoothstep.
    - The landing glow uses a burst envelope (item 18).
    - The 'land' cue time moves with the travel, so sound stays in sync.
    - **Copy the helpers in.** Copy `trap`, `burst` and `smooth` into the self-contained player rather than importing them. `marketing/explainers` is a separate package (`archie-anie-explainers`, with its own package.json and node_modules), and the Worker build renames free variables (item 7).
  - **(c) Truthful carries= packets.** For subject `general` and carries= edges, show the carried noun whole. Under reduced motion, render it statically at the edge label. Keep the decode effect for software diagrams.
- **Mode.** Reimplement. All motion is closed-form in story time; no dt-integrated springs.
- **Test.**
  - The cold/warm/after-GIF MP4 repeatability check still passes (`O scripts/check-shapes-browser.mjs:398-408`).
  - The 20 saved projects stay byte-identical: the static SVG change (calcMode spline) sits behind the new kinds or the IR version.
  - SMIL keySplines are checked in all 3 engines in the manual matrix.
  - The landing glow passes the flash check (item 28).
  - The hold rules each have a browser test.
- **Constraints.**
  - D: one batched RENDER_VERSION bump.
  - A: an improvement.
  - B: player bytes go in the ledger.
  - M.

### 13. Plate with step readout, and the 9:16 footer

- **Theirs.**
  - Corners hold Fig n, the title, an input-aware hint and a live readout (`A kit/react/draw.tsx:154-205`; `A examples/dial-indicator/build.mjs:210-220`).
  - The resting readout is rendered on the server (`A references/react.md:38-42`).
- **Ours.**
  - No hint and no step readout; the status stays empty until the script runs (`O lib/studio/presentation.ts:86`).
  - The 9:16 footer holds brand, link and progress only (`O lib/studio/video-export.ts:96-106`).
- **Adopt.**
  - In house type and palette: template number, title, hint (with a touch variant) and the readout "03 / 07 · Committee review".
  - Server-render "7 steps · press play" at publish, with step times from `storyTimings()` (item 7).
  - In 9:16 the readout sits above the progress segments.
- **Mode.** Reimplement. Do not copy their 10.5 px grey corner type.
- **Test.**
  - The 390 px no-scroll check with the longest readout.
  - The 9:16 frame gates.
  - The cold/warm/after-GIF repeatability check still passes.
- **Constraints.**
  - About 1 KB per page. It is drawn on the Worker, so it counts in the byte ledger.
  - Crowding next to in-diagram captions (S, A).

### 28. Photosensitive-flash check (new)

- **Theirs.** No flash check as such. They check for "no one-frame flash" by eye in slowed transition sheets (`A references/verify.md:288`).
- **Ours.** Nothing checks flashes. A search for "flash" or "photosensitive" in `marketing/explainers/tools`, `lib/studio` and `scripts` finds only voice-model names. Several planned effects can flash:
  - item 12b's landing glow;
  - item 22's band births;
  - P4 flame, heat and emitted-light phenomena;
  - the optional GL layer.
- **Adopt.** Reuse item 20's frame-difference machinery for a WCAG 2.3.1 check:
  - compute relative luminance per frame;
  - count general flashes (opposing changes of at least 10% of the maximum luminance, where the darker image is below 0.80) and red flashes, over WCAG's area threshold (about 25% of any 10° visual field);
  - fail on more than 3 flashes in any 1 s.

  Run it on the MP4 frames and on live-player samples.
- **Mode.** Reimplement from the WCAG definitions.
- **Test.** A planted 5 Hz full-frame strobe must fail, and a 2 Hz one must pass.
- **Constraints.** Check-time only (W, D). A improves.

### 14. Studio re-render

- **Theirs.** One loop writes the DOM through refs; React does not re-render per frame (`A references/motion.md:9`; `A kit/react/live.tsx:59-66`).
- **Ours.** `setTime` at about 10 Hz re-renders all of DiagramStudio (`O components/studio/diagram-studio.tsx:74`, `:134`).
- **Adopt.** A Timeline child on `useSyncExternalStore`, or refs.
- **Mode.** Reimplement.
- **Test.** The studio browser check, plus a render-count probe.
- **Constraints.** None affected.

### 15. Extend the RENDER_VERSION digest fixtures

- **Theirs.** A kit content fingerprint (`A scripts/fingerprint.mjs:9-16`).
- **Ours.** This check already exists, so the first draft's proposal was wrong. check-share-render digests `renderPresentation`, embed, README and still outputs per RENDER_VERSION, and fails with "Bump RENDER_VERSION" when they change without a bump. Two fixtures:
  - `share-renders.json` (`O scripts/check-share-render.ts:139-150`);
  - `share-renders-v2.json` for kit shapes (`:168-184`).
- **Adopt.** Extend the fixture set to the new kinds (cycle, journey, timeline), the 10 tier-0 templates, and explainer shares when P4 adds them.
- **Mode.** Extend ours.
- **Test.** The existing check, with one new fixture project per new kind.
- **Constraints.** None affected.

### 16. Vector lesson handout; focus by stepping tones

- **Theirs.**
  - A4 and Letter, in poster, drawing and detailed formats (`A references/print.md:15-21`); the longer detailed sheets run 2-4 pages (`:72-81`).
  - Pins relaxed apart (`A scripts/print-sheet.mjs:59-87`).
  - Focus crop (`:21-57`).
  - A page-count gate (`A scripts/print.mjs:252-255`).
  - **Selection by stepping tones, not fading.** Every other part steps down one tone through CSS (hi to mid, mid to lo), and solids stay opaque (`A references/motion.md:114`; `A SKILL.md:113`).
- **Ours.** The carousel PDF is raster JPEG at 144 dpi (`O lib/studio/pdf.ts:1-3,18-19`), and focus fades everything else to opacity .16 (`O lib/studio/card.ts:108`).
- **Adopt.**
  - `lib/studio/handout.ts`: a pure HTML plus inline-SVG string.
    - `@page` A4 or Letter.
    - Pins at layout() points.
    - say= text as the legend.
    - Non-focus nodes drawn one tone down (for example in the mono-light art state, `O lib/shapes/kit/mono.ts:12`) instead of faded.
    - The user prints with window.print(), so no server Chrome is needed.
  - Weigh tone-step focus for lesson focus on cards and in the story in all 6 art states. It needs a per-state "one tone down" mapping, and G7 contrast checked on the stepped tones.
- **Mode.** Reimplement. relax() and focusCrop() (about 40 lines) could be ported under MIT.
- **Test.**
  - A Playwright Chromium `page.pdf()` page-count gate.
  - `page.pdf()` is Chromium-only, so there is no automated PDF in WebKit or Firefox; check those by eye.
- **Constraints.**
  - Client-side first (W, B).
  - Safari supports `@page` size from 18.2 (caniuse css-paged-media, fetched 20 Oct 2026), and the matrix's WebKit is 26.0.

### 17. G11 temporal replay with bisection

- **Theirs.**
  - Every motion frame is replayed (`A kit/audit.mjs:402-449`, `:1888`).
  - A 16-step bisection finds the swap instant (`A kit/turn-audit.mjs:484-561`).
  - Seeded states (`:562-572`).
  - Staggered reveals with the prefix rule (`A references/motion.md:106-132`).
- **Ours.**
  - G5 checks only the motion's extent (`O lib/shapes/validate.ts:133-138`).
  - The P4 temporal sweep is planned (`plan:384`).
  - Reveals are not checked across t (`O marketing/explainers/kit/src/timeline.ts:95`).
- **Adopt.**
  - Sample keyframes at a fixed count and bisect around any change.
  - Run G9 and G10 per sample: translate the moving group for drop_in, lift, press and travel; check pulse and grow in screen space.
  - In P4 the same harness becomes lint.ts's temporal sweep. It reports the exact t to the critique loop, and orders explode and section staggers outside-first.
  - **Cost.** G11 multiplies G9 by the sample count and a 16-step bisection. Run it outside check:engine, or inside it with pinned small sample counts.
- **Mode.** Reimplement.
- **Test.**
  - **P4 exit 4.** The exit-4 prototypes are wind and satellite (`plan:378`, `:401`). Write the documented known gaps of those two prototypes as a list, which becomes the exit-4 fixture; G11 and lint must flag every entry.
  - **Extra regression case.** The Tesla zoom-cone ordering, already fixed in the kit (commit 74a92bf, 16 Oct 2026, "zoom cones under the plates"). No file records the original bug, so replay the pre-fix scene.
  - The fixed specs pass.
  - Seeds and counts are pinned.
- **Constraints.** Lint time only (W, B, D).

### 18. Add burst and a closed-form settle

- **Theirs.** smooth, burst and settle (`A kit/gl.mjs:159-184`; `A references/webgl.md:218-236`). burst is at `gl.mjs:164`. Their settle is a 4-substep integrator (`:166-184`).
- **Ours.** `O marketing/explainers/kit/src/ease.ts` already exports:
  - clamp, seg, frac, lerp, inOut, ease and out3 (`:2-10`);
  - smooth, a smoothstep (`:11`);
  - bez and the house EASE (`:13-22`);
  - trap (`:24`);
  - rng (`:26`);
  - a fixed-grid integrator (`:29-33`).
- **Adopt.** Two new pieces only:
  - `burst(age, rise, fall)`;
  - a closed-form critically damped settle, measured from the last change of target, so any t can be sampled out of order.
- **Mode.** Reimplement.
- **Test.** Byte-identical SVG at 60 sampled t in shuffled order (P4 exit 2).
- **Constraints.**
  - **The risk.** burst and the settle use `Math.exp`. ECMA-262 leaves exp, sin, cos, pow, atan2 and hypot implementation-approximated, and V8, SpiderMonkey and JavaScriptCore can differ in the last bits.
    - Today's cross-engine identity of diagrams holds partly because `O lib/architecture/render.ts` uses none of these functions.
    - The explainer kit already uses them: 29 calls in iso.ts, 16 in phen.ts and 19 in svg.ts, counted without sqrt.
    - Explainer SVG rounds coordinates to 0.1 (`O marketing/explainers/kit/src/svg.ts:13`) and opacity to 3 decimals (`:16`). That lowers the risk but does not remove it at rounding boundaries.
  - **The fix.** State P4 exit 2's goldens as single-engine (Node), or use our own deterministic polynomial or table versions of exp and sin in anything byte-compared across engines (D).
  - A holds.

### 19. Same-instant readout

- **Theirs.** The "end of stroke · relief 85 bar" bug: a word from the model next to a number from a lagging gauge (`A references/motion.md:13`).
- **Ours.** Invariants are planned (`plan:402`), but no rule ties a readout's word and its number to one sample.
- **Adopt.** A lint.ts rule: every qty, chip and phase word reads the model at the same t, and caption numbers are cross-checked against the pack's fact sheet.
- **Mode.** Reimplement.
- **Test.** A planted lagging readout fails.
- **Constraints.** None affected.

### 20. Pop detection and monotonic fades

- **Theirs.**
  - First and second frame differences (`A scripts/turn-check.mjs:365-453`).
  - The halving test: a jump stays above 60% of its size at 1/2, 1/4 and 1/8 of the step (`A kit/turn-audit.mjs:969-986`; `A references/3d.md:283`).
  - Ink is monotonic through fades (`A references/verify.md:199-246`).
- **Ours.**
  - Frame hashes prove repeatability, not smoothness (`O scripts/check-shapes-browser.mjs:398-481`).
  - QA covers text and layout, not tone continuity (`O marketing/explainers/tools/qa.mjs:252-318`).
- **Adopt.**
  - Take the top N frame differences, render t+dt/2, dt/4 and dt/8, and flag differences that do not shrink. Typing layers are exempt.
  - Mean ink per phenomenon region must be monotonic within each envelope segment, and region borders must read as background.
  - The same frame-difference pass feeds the flash check (item 28).
- **Mode.** Reimplement.
- **Test.** A planted one-frame jump fails; comparisons stay within one run and one engine, never against stored pixels.
- **Constraints.** Check-time only (D, W).

### 21. Client FrameSource for explainers only

- **Theirs.** The SVG is walked once into ops (`A kit/canvas-painter.mjs:105-177`); dirty rectangles (`:279-330`); a paint loop that caches state (`:400-613`).
- **Ours.**
  - **Cost.** Every changed frame is re-serialised and decoded as an image (`O lib/studio/video-export.ts:142-146`, about 15 ms).
  - **Exports do not draw frames strictly in order.**
    - The GIF path samples its palette frames out of order before `reset()` (`:217-220`; the browser check notes that late frames are drawn before early ones, `O scripts/check-shapes-browser.mjs:400-401`).
    - The MediaRecorder path skips frames by wall clock (`O lib/studio/video-export.ts:240`).
    - The camera eases by dt, so "frames must therefore be drawn in order from i=0" (`:136-137`).
- **Adopt.**
  - **Scope.** Build the compositor for explainers only. Diagrams keep the SVG-image raster path, because P4 exit 7 requires check-story, check-video and check-studio to stay byte-identical for diagrams (`plan:404`).
  - **Design.**
    - Rasterise static layers once.
    - Keep animated parts as Path2D with per-frame transforms.
    - Use dirty rectangles only when frame i follows frame last+1. Repaint fully on any other draw and on `reset()`.
    - Make the explainer camera a closed-form function of t before relying on random access.
    - Never on the Worker.
- **Mode.** Reimplement. Their painter is tied to their TURN controller, so porting is not advised.
- **Test.**
  - P4 exit 3 (raster ≤45 ms at p95).
  - P4 exit 8 (60 s in ≤2.5 min).
  - **Repeatability.** Extend the cold/warm/after-GIF repeatability check to the explainer FrameSource. No stored MP4 goldens exist: D11 defines MP4 as identical hashes across two exports in one run and engine (`p2:130`), and `O scripts/fixtures` holds no frame-hash file. If a cross-commit signal is wanted, add a stored per-engine baseline explicitly.
  - **Parity.** A Path2D and fillText renderer is a second rasteriser, so add a per-engine parity check of SVG frames against FrameSource frames, with a tolerance. Canvas letterSpacing and text are the main risk in WebKit and Firefox.
- **Constraints.**
  - Cold/warm drift of the kind documented at `O scripts/check-shapes-browser.mjs:402-408` is the real risk, since caches and dirty rectangles carry state (D).
  - M: canvas text.
  - B: client `import()` only.

### 22. Analytic tone bands and fading textures

- **Theirs.**
  - True iso-light band boundaries (`A kit/lathe.mjs:158-202`), born at zero width (`:286-471`).
  - Each tone stroked in its own colour so no seams show (`A kit/iso.css:35-42`).
  - Ribs and dots fade by facing (`A kit/lathe.mjs:1022-1076`).
  - Opacity grouped in 0.05 steps (`A kit/iso-kit.ts:568-577`).
- **Ours.** The explainer lathe and frustum draw one fill (`O marketing/explainers/kit/src/iso.ts:130`, `:234`).
- **Adopt.**
  - For P4 hero bodies only (nacelle, hub, dish, tank, planet): bands quantised to face, mid and shade so palette closure holds; each tone run stroked at 0.7 in its own colour.
  - Bolt circles and ribs fade as a smoothstep of n·V, quantised to 0.05 and grouped per level.
  - Not for Level-2 icons.
- **Mode.** Reimplement.
- **Test.**
  - Byte identity at 60 t, scoped as in item 18.
  - Frame build ≤20 ms at p95.
  - Bands are born at zero width while a body turns (a pop check, item 20), and band births pass the flash check (item 28).
- **Constraints.**
  - D: n·V uses sin and cos, so the same scoping applies as in item 18. Quantising to 0.05 helps, but values at bin boundaries can still split.
  - P4 exit 3.
  - S: house tones only.

### 23. Phone-class performance run

- **Theirs.** A median-of-3 perf harness (`A scripts/turn-check.mjs:629-646`). Its defaults are `--width 1440` and `--throttle 1` (`:16`, `:519`). The 390 px, 4x CPU run is a documented invocation (`A references/3d.md:295`; `A references/verify.md:177`), not the default.
- **Ours.** Budgets are stated for 1920x1080 and a mid-range laptop (`plan:400`, `:405`).
- **Adopt.** A Chromium CDP `Emulation.setCPUThrottlingRate 4` run of the P4 player at 390 px. Take the median of 3 and gate it on a ceiling with a margin.
- **Mode.** Reimplement.
- **Test.** The run itself.
- **Constraints.**
  - Chromium only; report it as such (M).
  - On shared runners a throttled timing is noisy. Gate it with a wide margin, or report it only, and keep the strict ceiling for a local run.

### 24. Optional WebGL2 effect layer

See the next section.

### 25. Daily kit: zoomed stills and transition sheets

- **Theirs.**
  - 4x junction shots (`A references/verify.md:179-197`; `A scripts/capture.mjs:239-243`).
  - Slowed transition sheets (`A CONTRIBUTING.md:109-120`).
- **Ours.**
  - stills has no crop or zoom (`O marketing/explainers/tools/stills.mjs:1-6`).
  - The sheet shows one frame per beat.
- **Adopt.**
  - `stills.mjs --zoom x,y,w,h --scale 4`.
  - Sheets sampled at 1/30 s around each beat boundary. `window.render(t)` is already pure, so no slow-motion patching is needed.
  - Pop flags are warnings until calibrated.
- **Mode.** Reimplement.
- **Test.** A manual review in DAILY step 6.
- **Constraints.** Adds about 2-4 minutes to the daily budget.

---

## Shaders: WebGPU versus WebGL2

**What anatomy does.**
- **WebGL1 only, one pass per canvas.** It uses WebGL1 only (`A kit/gl.mjs:65`, `getContext("webgl")`). Each canvas draws a single full-screen triangle.
- **Shared camera prelude.** A GLSL prelude gives the shader the same orthographic camera as the SVG (`A kit/gl.mjs:1-28`):
  - project and rayOf;
  - onFloor and onWallX/Y, which round-trip exactly;
  - pixelOf, for world-space antialiasing;
  - lightDir, equal to the kit light.
- **Layers instead of a depth test.** The stack is back SVG (role=img), then an aria-hidden canvas, then the front SVG. Effects that pass in front of and behind a part use analytic occluder proxies (`A references/webgl.md:30-78`; `A examples/raptor-engine/live.js:229-257`).
- **One model, two drawings.** One pure model drives the shader and an SVG fallback, swapped by CSS on `[data-gl]` (`A examples/ripple-tank/model.mjs:1-131`).
- **Theme-aware blending and ink** (`A SKILL.md:134-141`; `A references/webgl.md:456-461`; `A references/verify.md:288-300`):
  - **Dark.** A canvas that only adds light uses premultiplied output with `mix-blend-mode: screen`. One that must also darken stays normal-blended.
  - **Light.** Normal premultiplied alpha, never screen. The shader writes the colour the paper should show and solves for the ink.
  - **Ink.** Ink per frame follows the light monotonically, and the canvas's outer rows and columns read alpha 0 in every phase.
  - **Fallback.** The fallback shows the same inks and hands over to the shader without a dip.
- **Failure returns null.** glLayer returns null on any failure (`A kit/gl.mjs:65-86`). It has no `webglcontextlost` handling.
- **Shaders only for continuous fields.** These are light, fire, water, caustics, smoke and steam. Never for solids or decoration (`A references/webgl.md:20-26`).
- **Size.** `A kit/gl.mjs` is 8,763 B raw and 3,032 B at gzip -9 (measured). That is the prelude plus glLayer only, with no phenomenon shaders and no context-loss handling. Their phenomenon modules measure 7,581 B gzip (`A examples/ripple-tank/live.js`) and 10,176 B gzip (`A examples/raptor-engine/live.js`).
- **No WebGPU code anywhere** in the repo.

**Where shaders would help us.**
- **P3: nowhere essential.** Cycle tracks, journeys, timelines, carries= packets, story focus and icons are solids, lines and text. They must render on the Worker.
- **P4: some continuous-field phenomena.** The line vocabulary (`O marketing/explainers/kit/src/phen.ts:19-180`) only hints at these:
  - water and ripples;
  - flame, exhaust and heat;
  - emitted light (the aurora curtain is flat fills at 0.13 and 0.08 opacity, `O marketing/explainers/topics/northern-lights/sky.ts:66-74`);
  - smoke and steam.

**WebGPU versus WebGL2.** Sources, fetched 20 Oct 2026:
- the gpuweb Implementation-Status wiki (raw wiki markdown at raw.githubusercontent.com/wiki/gpuweb/gpuweb/Implementation-Status.md);
- caniuse feature data (Fyrd/caniuse, `features-json/webgpu.json` and `webgl2.json` on main);
- our own probe of the CI Chromium.

| | WebGPU | WebGL2 |
|---|---|---|
| Chromium | 113+ on Mac, Windows and ChromeOS; Android 12+ from 121 (ARM, Qualcomm, Intel). On Linux only Intel Gen12+ (144) and NVIDIA driver 535.183.01+ on Wayland (147); others need a flag | Yes (56+) |
| Firefox | Windows 141+; Apple Silicon macOS 145 on macOS 26+, and all macOS versions from 147. Other Macs and Linux: Nightly only. Android: behind a flag | Yes (51+) |
| WebKit/Safari | 26 on macOS, iOS, iPadOS and visionOS 26. caniuse marks Safari 26 partial: on by default only on macOS 26 Tahoe or later | Yes (15+) |
| Global (caniuse) | 85.8% full plus 3.7% partial | 97.13% |
| Testable in our CI | No. Headless Chromium 141 in our image has no `navigator.gpu` (measured). Firefox on Linux is Nightly-only, and Playwright WebKit on Linux is not probed | Chromium: yes, SwiftShader by default (measured). Firefox 142 and WebKit 26.0: not yet probed |
| Needed for a full-screen fragment pass? | No: there is no compute | Sufficient |

The first draft's 87.8% came from an earlier caniuse snapshot; the figures above replace it.

**What our CI's Chromium actually gets.**
- **Measured.** Headless Chromium 141.0.7390.37 (Playwright 1.56.1, build 1194) returns WebGL and WebGL2 contexts with renderer "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)", with or without `--enable-unsafe-swiftshader` (`scratchpad/critic-pf/gl/probe.mjs`, rerun for this revision).
- **Playwright adds the flag only on macOS** (playwright-core `lib/server/chromium/chromium.js:276-278`).
- **So Chromium CI always tests SwiftShader**, never the fallback and never a real GPU.
- **Real users differ.** The M139 change, reported by the reviewer from Chromium's "Intent to Remove: SwiftShader Fallback" and the enterprise EnableUnsafeSwiftShader policy pages, applies to GPU-less real users: they get no WebGL context.
- **Firefox and WebKit.** Each needs its own software-GL path in the manual matrix (`O .github/workflows/browser-matrix.yml:94-100`). The reviewer reports that Firefox sanitises `UNMASKED_RENDERER_WEBGL` by default since v92, so a RENDERER assertion cannot be uniform across engines. Only Chromium is installed in this environment (`/opt/pw-browsers`), so Firefox 142 and WebKit 26.0 must be probed in a matrix run before a `{gl, no-gl}` dimension is promised.

WebGPU would also need a WebGL path for Firefox on Linux and Android, for Safari before 26, and for Safari on macOS before 26 Tahoe. That means two shader dialects, or a transpiler or engine far larger than our budget.

**Recommendation.**
1. **P3: no shaders.** What makes anatomy look better is items 3, 4, 10 and 26, not GL.
2. **P4: optional and last** (item 24), only after two things:
   - the SVG versions of the target phenomena pass art and science review;
   - a one-line, aggregate WebGL2 context success or failure count in the explainer player (through the existing admin telemetry) shows the layer would reach enough viewers.

   The layer:
   - **Module.** A client-only WebGL2 module. Budget 8-12 KB gzip, measured: the prelude, glLayer with context-loss handling, the back/canvas/front compositor, model-to-uniform plumbing and 2-3 fragment shaders.
     - Load it with `import()` next to the engine, behind `EXPLAINERS=staff`.
     - One context per stage. Handle `webglcontextlost` and `webglcontextrestored`.
     - Cap the device ratio at 1.5. Draw only during the effect's beat.
   - **Scope.** At most 2-3 phenomena: water, flame or heat, emitted light. Analytic, or few samples; no ray-marched volumes like the Raptor plume (28 samples plus a 28-step search, never measured on a real GPU, `A references/webgl.md:467`).
   - **Themes and states.**
     - Screen blend only in dark, for light that only adds.
     - Normal premultiplied alpha in light, with ink solved for paper.
     - Ink per frame monotone through first light, hand-offs and fade-out.
     - Canvas edge rows and columns read alpha 0.
     - The SVG fallback shows the same inks and hands over without a dip.
     - The mono art states (`O lib/shapes/types.ts:13`) draw SVG only, with GL off, unless a mono ramp passes review.
   - **Camera.** Reimplement the camera contract. Our projection is their camera at azimuth 45° and elevation 35.264°, so:
     - `uCam=(sin45, cos45, sin35.264, cos35.264)`;
     - `uK=k·√1.5`;
     - `uOrigin=(sx,sy)−k·P(f)`, from Cam at `O marketing/explainers/kit/src/cam.ts:9-12`;
     - plus a viewBox-offset uniform, because their `viewOf` assumes the viewBox starts at 0,0 (`A kit/gl.mjs:8`) while our player pans the viewBox (`O lib/studio/video-export.ts:144`).
   - **Purity.** Uniforms are pure functions of t, with closed-form envelopes (item 18) and dither seeded by frame index. Their settle integrator and the ripple tank's history texture (`A examples/ripple-tank/live.js:383-397`) are not allowed.
   - **Model.** One model function (t → params) and one colour ramp drive both the GLSL constants and the phen.ts SVG drawing. The SVG drawing is the canonical fallback.
   - **Flashes.** Every GL phenomenon passes the flash check (item 28).
   - **Guards.**
     - Give the GL module a concrete marker string, as gate (j) has (`O scripts/check-startup.ts:86`), and assert that no dist/server chunk holds it.
     - Add its path to the request-path guard (`O scripts/check-shapes.ts:320-321`) and to check-explain-render's regex (`O scripts/check-explain-render.ts:535`).
3. **WebGPU: no.** The reasons:
   - Firefox has it on Linux only in Nightly, and on Android only behind a flag.
   - Safari 26 is partial.
   - We cannot test it in our CI: headless Chromium has no `navigator.gpu` without `--enable-unsafe-webgpu`, and it is not available at all in Playwright Firefox or WebKit on Linux.
   - A fragment pass needs no compute.
   - It would mean two shader dialects.

   Revisit in 2027, only if Firefox ships WebGPU on Linux and Android stable and a phenomenon needs compute (particles, fluids).

**Fallback story.**

| Surface | What renders | Notes |
|---|---|---|
| Worker server render, SVG and PNG downloads, README image, `animated.svg` | SVG only | No GL code reachable from the Worker. A check-startup marker assertion keeps the GL module out of every server chunk (B). An SVG used as an image cannot run script anyway. |
| Goldens (P4 exit 2, 60 sampled t) | SVG only | Defined on the SVG, and scoped to one engine or computed with deterministic math (item 18). The GL layer never writes into the SVG; never embed a PNG data URI in an SVG, as `A kit/canvas-painter.mjs:686` does. |
| Shares `/s` and `/e` | SVG plus player (v1 of P4: SVG only) | Render-once at publish is unchanged. If GL is added later, it is a separate decision with its own RENDER_VERSION bump: a static inline source string under the CSP (`O lib/studio/shares.ts:172`), so Node and Worker bytes still match, plus `[data-gl]` CSS to hide the SVG fallback only after a successful first draw. Pages are drawn on the Worker, so that string counts as per-page bytes and as Worker bytes (gate (e)). |
| Client live player | GL layer when available, else SVG | Canvas is aria-hidden with no pointer events; the SVG keeps role=img and all text. Under reduced motion, uTime is frozen at the steady state and the layer redraws only on change, or is skipped. |
| Browser MP4 export (FrameSource) | Per frame: raster back SVG, draw GL at t=i/fps, raster front SVG, composite in the same task | The drawing buffer is not preserved (`A references/webgl.md:455`). **Decide gl or no-gl once, at export start**, and record it in the export stats. If the context is lost mid-export, either restore it and redraw the same frame i, or abort and restart the whole export SVG-only; never switch within a file, which would pop and make the output depend on a GPU event. Budget: a split adds about 15 ms of SVG raster per frame (`O lib/studio/video-export.ts:142`) against ≤45 ms raster and about 83 ms per frame overall (`plan:400`, `:405`). |
| MP4 repeatability (D11, `p2:130`) | Per-engine FNV-1a pre-encode frame hashes, identical across cold, warm and after-GIF exports in one run | No stored baseline. Extend the check to the gl and no-gl paths. A sha of the per-frame uniform JSON is per engine too, because the uniforms use transcendental math; otherwise, quantise to fixed decimals before hashing. Chromium CI gets SwiftShader by default. Assert RENDERER per engine with engine-specific expectations (a sanitised string is accepted in Firefox), plus `[data-gl]`. The `{gl, no-gl}` dimension doubles exports per engine, so it is a manual-matrix check budgeted against the 90-minute job. |

## What we already do better

- **Exact, compact, transform-free output.**
  - Iso ellipses are `A` arcs, and lathe and union outlines are Beziers fitted within 0.35 (`O lib/shapes/kit/primitives.ts:6-13`; `O lib/shapes/compile.ts:29-32`).
  - G2 bans rotate and skew (`O lib/shapes/validate.ts:102`).
  - Anatomy writes polylines rounded to 0.1 (`A kit/iso-kit.ts:70-78`), plus `matrix()` transforms and generated clipPath ids (`A kit/iso-kit.ts:437-470`; `A examples/desk-computer/build.mjs:87`), which collide when many figures are inlined.
- **One source of truth.** The spec is the drawing and the gate input (`O lib/shapes/compile.ts:60-71`). Anatomy records audit shapes separately from what it draws, and needed a coverage check after a builder recorded stand-in shapes (`A kit/audit.mjs:1559`; `A references/craft.md:45`).
- **Versioned, content-addressed contract.** cs_ ids, an append-only registry, every kit major kept compilable, and bytes pinned per id (`p2:124`, `:136`; `O scripts/check-shapes.ts:52-62`, `:90-98`). Stored share renders are digested per RENDER_VERSION (`O scripts/check-share-render.ts:139-150`, `:168-184`). Anatomy has a kit-wide hash only (`A scripts/fingerprint.mjs:9-16`).
- **Six art states with numeric closure.** Palette closure (G3) and WCAG contrast (G7) (`O lib/shapes/validate.ts:16-26`, `:116-151`). Anatomy has two themes and prose rules (`A references/craft.md:204-217`).
- **Byte identity across engines and surfaces.**
  - **Ours, across engines.** SVG exports, the studio canvas after reopening, animated HTML (with the inlined player aside), and /s and /e equal Node byte for byte on Chromium, WebKit and Firefox (`O scripts/check-shapes-browser.mjs:23-46`). The WebKit and Firefox passes run in the manual matrix.
  - **Ours, within one engine.** PNG and pre-encode MP4 hashes are checked for repeatability only: cold, warm and after-GIF (`:35`, `:398-408`).
  - **Anatomy's browser checks are Chrome-only** (`A SKILL.md:5`).
  - **Anatomy's `--fidelity` check is a different kind of check.** It runs in Node and compares its 3D runtime against its own kit builders, within 0.05-0.06 px (`A references/3d.md:299`; `A scripts/turn-fidelity.mjs:57`). It does not compare one browser with another.
- **Server-safe and deterministic, with budgets.**
  - **Compile cost is gated in Node** (`O scripts/check-shapes.ts:48-50`):
    - cold: ≤25 ms for the first compile and ≤45 ms for the registry;
    - warm: ≤5 ms per spec and ≤30 ms for the registry.
  - **The compiler never ships in the Worker** (gate (j), `O scripts/check-startup.ts:36-38`, `:86`).
  - **Startup and bundle gates** (`O scripts/check-startup.ts:18-39`).
  - **Request-path import guards** (`O scripts/check-shapes.ts:311-329`; `O scripts/check-explain-render.ts:535-538`).
  - **Anatomy, by contrast:**
    - its painter needs a browser DOM (`A kit/canvas-painter.mjs:4-8`), and so do its line-end check's arcs (`A scripts/line-ends.mjs:117-126`);
    - its full orbit audit takes 17 minutes (`A references/3d.md:261`);
    - it inlines every page (turning-dial: 4,338 lines).
- **A closed grammar an LLM can author safely.** A strict zod schema with no defaults and at most 12 parts (`O lib/shapes/spec.ts:4-35`, `:58`). Anatomy figures are free-form JavaScript build scripts.
- **Frame-indexed time and real video.**
  - t = i/fps (`O lib/studio/video-export.ts:49-50`).
  - WebCodecs H.264, VP9 or AV1 with sound, plus a MediaRecorder fallback (`:176-189`, `:236-270`).
  - Phenomena are pure functions of t (`O marketing/explainers/kit/src/phen.ts:1-2`).
  - Anatomy integrates wall-clock dt, has no video export, and its ripple field depends on a history buffer.
- **Held-out evaluation and reader outcomes.**
  - The founder set has its held-out third frozen by sha256 and scored once (`O docs/evaluations/founder-set-2026-11/README.md:29-48`).
  - Blind naming by 5 reviewers (`plan:364`).
  - Anatomy's evals are 5 unscored prose prompts, published as README examples (`A evals/evals.json:1-35`; `A README.md:201-220`).
- **Text, pacing and sources.**
  - Reading load, holds, safe areas, contrast, leaders and loudness are automated, with QA versions pinned per published day (`O marketing/explainers/tools/qa.mjs:5-29`, `:89-128`).
  - Pacing is enforced (`O marketing/explainers/kit/src/pacing.ts:1-21`).
  - Sources are gated (`O marketing/explainers/DAILY.md:111-115`).
  - Anatomy has none of these.
- **Teaching surfaces anatomy lacks.**
  - In-diagram captions with leaders and typed text (`O lib/studio/story-player.ts:137-173`).
  - A cinematic camera (`:76-97`, `:321-376`).
  - Time-stamped sound cues (`:450-457`).
  - 9:16 presets (`O lib/studio/video-layout.ts:7-12`).
  - Render-once shares with a strict CSP (`O lib/studio/shares.ts:172`).
  - Reduced motion without JS on static surfaces (`O lib/architecture/render.ts:305`, `:351`).

## What not to adopt

- **Their look.**
  - 0.6 px non-scaling hairlines, four greys plus a lit top, one accent (`A kit/iso.css:1-24`; `A references/craft.md:25`).
  - CSS-blur halo shadows (`A kit/iso.css:44`).
  - `vector-effect: non-scaling-stroke`.

  These conflict with S, G3 and G4 (`O lib/shapes/validate.ts:16-23`). Blur also depends on the rasteriser, which breaks PNG and MP4 repeatability across machines.
- **Their camera.** The defaults are azimuth 45° and elevation 30° (`A kit/iso-kit.ts:33-34`). Their guidance turns the azimuth through 35-60° to show the long side (`A references/craft.md:199`; `A SKILL.md:66`). Elevation 30° is not true iso: its ellipse ratio is 0.5, against G2's 0.5774. It would break consistency with the 193 library icons.
- **4-5 tone ramps of new colours on Level-2 icons** (`A kit/iso-kit.ts:196-207`). Analytic bands are only for P4 hero bodies, quantised to house tones (item 22).
- **The density rule.** At least 40 parts and "highly detailed" (`A SKILL.md:48-52`; `A references/craft.md:23`) conflicts with G1 and legibility at 24-32 px. Translate it as "one silhouette that reads at 24 px, one true detail at 128 px", plus item 10e.
- **Metaphor substitution** ("a cache key is a pin-tumbler lock", `A SKILL.md:29-39`). It breaks honest rendering (`p2:122` D3) and the founder set's wrong-exact and prohibited rules. We draw real processes and actors.
- **Words out of the drawing** (`A SKILL.md:115`; `A references/craft.md:34,38`) and engraved face text (`A kit/iso-kit.ts:649-651`). Captions, say= and SRT/VTT are our product, and no spec string reaches the output (`O lib/shapes/compile.ts:15-16`). The line-end rule itself is adopted (item 26); only its "no labels" corollary is not.
- **"Does not draw people"** (`A README.md:309`). Person v2 is central to P3.
- **Compile-time reordering by solved keys** (`A kit/audit.mjs:1870-1877`). It would change cs_ ids and golden bytes. Use the solver only to tell the author the order it wants.
- **Animating a pose change with morph()** (item 11). One paint order and linear point interpolation do not give iso in-between frames.
- **GPU in any gate.** The WebGL id z-buffer oracle (`A scripts/turn-check.mjs:137-363`) and SwiftShader captures (`A scripts/capture.mjs:134`). Our gates are CPU-only.
- **Wholesale ports.**
  - `A kit/audit.mjs` (1,913 lines, with mutable caches on shapes, `:223`, `:262`, `:336-339`).
  - `A kit/turn-audit.mjs` (1,101 lines).
  - `A kit/turn.mjs` (3,610 lines, 36 KB gzip, DOM-bound mount at `:3060`, beta).
  - `turn-build`, `turn-fixed`, `canvas-painter` and `gl-shared` (experimental per `A README.md:277-279`).
  - kit/react into the inlined story player (it must stay one `toString()`-able function, `O lib/studio/share-page.ts:19-34`).
- **glLayer as it is.** WebGL1 with an extension path, one context per canvas, and no context-loss handling (`A kit/gl.mjs:65-86`).
- **dt-integrated springs** (`A kit/react/live.tsx:109-122`) in anything feeding MP4, SRT or goldens. Also:
  - patching requestAnimationFrame and performance.now for slow motion (`A scripts/drive.mjs:192`);
  - a perpetual idle tour on embeds (our story is the tour);
  - `role="slider"` with per-frame aria-valuetext (`A examples/test-rig/live.tsx:199-205`; compare `A references/motion.md:21`).
- **The raw-CDP Chrome harness** (`A scripts/capture.mjs`, `drive.mjs`, `chrome-port.mjs`). Playwright with three engines covers more. The headless-Chrome print pipeline (`A scripts/print.mjs:135-152`) cannot run on Workers.
- **3D mode and orbit audits in CI** (`A SKILL.md:145-160`). ShapeSpec has no free rotation, and check:engine must stay in seconds.
- **The publish and gallery flow and session-log token scraping** (`A scripts/publish.mjs`, `A references/publish.md`; `A CHANGELOG.md:45-46`). These are out of scope, never to be run, and reading session logs is a privacy risk.
- **Copying their examples, recipes, images or skill text** into our repo, or running any of their scripts.

## Licensing

- **Licence.** Anatomy is MIT, "Copyright (c) 2026 Ryan" (`A LICENSE:1-21`).
- **Reimplementations.** Every adoption above is an idea to reimplement, which needs no notice.
- **If code is copied**, keep the copyright line and the full permission notice, following the existing convention of `O THIRD_PARTY_NOTICES.md` (upstream licence texts kept in `public/examples/licenses/`, `:9`):
  - in the ported file's header;
  - as an entry in THIRD_PARTY_NOTICES.md;
  - with the full licence text in `public/examples/licenses/`.
- **Port candidates.** Copy only these, and only if reimplementing costs more:
  - polyDistance and regionOf (`A kit/audit.mjs:100-118`, `:518-569`);
  - relax, fitAspect and focusCrop (`A scripts/print-sheet.mjs:21-87`).
- **Third-party-derived code inside anatomy.** Do not port either of these; reimplement from the published sources.
  - **cappedSegment** (`A kit/audit.mjs:140-161`). Its body is a near-verbatim transcription of sdCappedCylinder from Inigo Quilez's distance-functions article: `x = |pa·baba - ba·paba| - r·baba`, `y = |paba - baba/2| - baba/2`, and the `sign(d)·sqrt(|d|)/baba` return (`:155-160`). Its provenance needs its own check. It is also a flat-capped cylinder, not the capsule that Person v2 needs. Reimplement both distances from the published formulas.
  - **hash12 and hash13** (`A kit/gl.mjs:17-18`) appear to be Dave Hoskins' "Hash without Sine" (MIT). They would need their own notice; prefer our own hash.
- **The lathe curve.** Anatomy's `hermiteSlopes` (`A kit/lathe.mjs:209-225`) is PCHIP, that is Fritsch-Butland 1984 as in Moler's `pchip`, not the 1980 Fritsch-Carlson limiter its docs name. Implement PCHIP from the published description, not from the anatomy code.
- **Skill text.** No anatomy prose goes into our craft file or skill; write them from our own cases.

## Caveats

- **Measured or fetched for this revision:**
  - gl.mjs and the two phenomenon modules (gzip -9);
  - the reviewer's compiler bundle (24,843 B gzip -9);
  - kit-art.json (5,129 B gzip -9);
  - the CI Chromium's WebGL and WebGPU availability;
  - Playwright's macOS-only SwiftShader flag;
  - the caniuse WebGPU, WebGL2 and css-paged-media data;
  - the gpuweb wiki.
- **Not re-measured:**
  - turn.mjs at 36 KB gzip;
  - Firefox's renderer-string sanitisation;
  - the Chromium M139 sources;
  - WebGL2 in Playwright Firefox 142 and WebKit 26.0, which need a matrix run.
- **Estimates.** Kit-art growth (50-60 KB gzip per copy) is a linear extrapolation from 6 shapes; gzip across similar shapes may do better. Measure after the first batch.
- **Gavel float.** The gavel's 6.5-unit float may be intended for the `lift` motion. G10's allowlist makes such cases explicit rather than banning them.
- **Unrelated finding.** `O scripts/check-story-browser.mjs:1` and `O scripts/render-symmetry-audit.mjs:1` import Playwright from `/Users/kshitijvatsa/...` paths and cannot run in CI.

## Corrections after review

Two reviews checked the first draft. I re-read every challenged line before changing it.

**Wrong claims, now fixed.**
1. **ease.ts (item 18).** It already has smooth, trap, EASE, rng and an integrator. Only burst and a closed-form settle are new.
2. **Compile cost.** "5 ms cold on Workers" was wrong. 5 ms is the warm Node ceiling per spec; the cold ceilings are 25 ms first and 45 ms registry (`check-shapes.ts:48-50`). The compiler is not in the Worker at all (gate (j)).
3. **Kit 2 on the Worker (item 10).** Lifting D17 ships the whole compiler: about 25 KB gzip, measured, plus the gates, against 9.9 KiB of headroom. It was not "+2-3 KB". Shapes stay registry-only through P3.
4. **Person v2 (item 11).** The rig does not fit our grammar: G1 counts unions as 1 only up to 3 members, unions take only 2-4 members, MAX_PARTS is 12, and there is no morph verb. morph() shares one paint order and interpolates linearly, so in-between frames are not iso. The item now offers a kit-2 rig part or an isogen icon, with static poses, and the "iso-only morph" test is dropped.
5. **Timings (item 7).** Video export already takes its timing from the player. The real gap is that step timings are private to the DOM-bound mountStory.
6. **mountStory (item 7).** It cannot export an inner function, and a free module reference would break only in the Worker's minified build. The item now offers two closed alternatives.
7. **Share pages (item 7).** Published r1 shares do not keep their pages: any player change forces a RENDER_VERSION bump, which redraws every share on its next view, and the player is Worker code.
8. **Announcements (item 8).** Previous/Next, go and seek are never announced. Reduced-motion users lack only autoplay; play() still works for them.
9. **Packets (item 12).** Only the dot pops. The payload already has a 0.1 s linear ramp.
10. **Item 15.** The check already exists in check-share-render. The item is narrowed to extending its fixtures.
11. **Stage role (item 8).** `role=group` on the stage would remove the `main` landmark, so keyboard focus now goes on an inner wrapper.
12. **WebKit printing (item 16).** The risk is that Playwright's `page.pdf()` is Chromium-only. WebKit's `@page` size support is fine from Safari 18.2.
13. **Exit 4 (item 17).** The exit-4 prototypes are wind and satellite. The Tesla cone fix (74a92bf) is an extra regression case only.
14. **G9 evidence and cost (item 3).** The 190/133 figure is from a 270-solid figure, so G9 is a safety net at ≤12 parts. Its cost needs its own ceiling, since the compile ceilings do not cover gates.
15. **depth.ts guards (item 3).** The guard did not cover depth.ts. P4 also loads it on the client, so "only validate.ts and scripts" was wrong. Guards are added in three places.
16. **Fail-closed parsing (item 1).** It is our addition. Anatomy's line-end check drops unknown commands, circles and ellipses silently, and samples arcs by count.
17. **The lathe curve.** It is PCHIP (Fritsch-Butland 1984), not Fritsch-Carlson 1980.
18. **cappedSegment.** It derives from Inigo Quilez's sdCappedCylinder, so it is removed from the port candidates.
19. **The owner sheet (item 2).** It already has the 128 px view, the motion and the nearest-3 comparison.
20. **MP4 goldens (items 12, 13 and 21, and the fallback table).** No stored MP4 goldens exist. The wording is now "the cold/warm/after-GIF repeatability check still passes".
21. **FrameSource (item 21).** It is now for explainers only, with a full repaint on any non-sequential draw and a parity check, because GIF and MediaRecorder exports draw frames out of order.
22. **GL layer size.** 3 KB was an understatement. The budget is now 8-12 KB gzip, measured; it was based on gl.mjs, which has no shaders.
23. **Context loss mid-export.** Switching to SVG-only mid-export would pop. The export now decides once at its start, and on a loss it redraws the frame or restarts SVG-only.
24. **SwiftShader in CI.** Measured: Chromium CI gets SwiftShader WebGL2 by default and has no WebGPU.
25. **WebGPU.** The "async setup" argument is dropped. CI testability and Safari 26 being partial are added.
26. **Cross-engine maths (items 18 and 22, uniform hashes).** Transcendental functions can differ by engine, so goldens are scoped to one engine or use deterministic maths.
27. **PNG.** PNG is same-engine repeatability, not "equal to Node".
28. **Anatomy's fidelity check.** It is a Node runtime-against-builder comparison, not a cross-browser one.
29. **The browser matrix.** It is manual, so new three-engine checks are phase-exit checks.
30. **Self-review.** It is removed from "What not to adopt": both projects use it as a pre-filter.

**Citations fixed.**
- `card.ts:155` → `:108`
- `print.md:43-123` → `:15-21`, `:72-81`
- `motion.md:13,21` → `:157-158` (and `:21`)
- camera range → `craft.md:199` and `SKILL.md:66`
- the fidelity citation → `3d.md:299` and `turn-fidelity.mjs:57`
- 390 px / 4x → `3d.md:295` (code defaults `turn-check.mjs:16`, `:519`)
- `primitives.ts:291-295` → `:289-295`
- P4 exit 7 → `plan:404`

**Missing pieces, now added.**
- **Gates:**
  - a line-end gate on our compiled shapes (item 26);
  - tube folds, pinches, pass-through and self-overlap in G10 (item 4 f-h);
  - a slope-wobble gate with kit-2 lathes (item 10a).
- **Budgets:**
  - kit-art growth with per-id delivery, and a Worker byte ledger (item 27);
  - a kit-2 per-state byte gate (item 27b).
- **Accessibility:**
  - a photosensitive-flash check (item 28);
  - hold-on-inspect rules (item 12a);
  - an empty live region at load and no doubled narration (item 8).
- **GL layer:**
  - light, dark and mono rules;
  - a per-engine GL probe and RENDERER expectations;
  - a fallback-rate telemetry signal before item 24;
  - a concrete GL marker string;
  - guards for depth.ts and the GL module.
- **Other:**
  - tone-step focus (item 16);
  - copying ease helpers into the self-contained player (item 12b);
  - exact recess clipping or a refit step (item 10d);
  - source and date lines for the WebGPU and WebGL2 figures.
