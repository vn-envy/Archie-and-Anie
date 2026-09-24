# Next build phase: meaning-first visual generation

Status: planned, not implemented. Recorded 25 September 2026.

## Outcome

Turn unfamiliar explanations into faithful visual stories while preserving the deterministic isometric renderer, four-colour visual language, theme variants, authored component animations and portable exports. Understand and tag meaning independently of the artwork used to depict it. Represent uncertain or unfamiliar concepts honestly instead of forcing a specific but misleading icon.

The aim is broader, measurable usefulness across domains, not a guarantee that arbitrary input can always be illustrated correctly.

## Baselines and observed gaps

The existing build at `73631e1c27cbe762a27b525fc8702f9ca5cdd50a` contains the 385-component, 21-category library and current site/studio implementation. Its [V3 validation](v3-validation/README.md) covers five composed workflows and export/regression checks.

The [article test](evaluations/consistency-article/README.md) ran unmodified input through the production generation functions with live providers. It is preserved without manual diagram corrections. It captured all five practices, but selected cash reserve for emotional calm and stop/cancel for acting despite reluctance. Guided tours omitted important branches, unrelated routes formed false junctions, and qualified author claims appeared as facts in popups.

That run cost an estimated $0.00907665 and took 65.94 seconds. It is one observation, not a pricing or reliability forecast. TypeSafe asked zero questions in that run; the default provider path's name does not imply a semantic review happened.

Current code provides useful starting points:

- `lib/architecture/generate.ts`: broad extraction prompt, the catalogue's meanings, and connected-path tours.
- `assets/isometry/guidance.json` and `lib/architecture/icon-catalog.ts`: component usage guidance, exclusions and functional groups. Some guidance is already flattened into prompt meanings; the missing capability is contextual retrieval and adjudication.
- `lib/architecture/classify-icon.ts`: specific existing IDs generally survive classification, including valid but unsuitable choices.
- `lib/architecture/verify.ts`: structural repair does not establish that an existing icon, citation or relationship has the intended meaning.
- `lib/architecture/routing.ts`, `render.ts` and `lib/studio/project.ts`: deterministic rendering and portable projects to preserve.

## Intended pipeline

Source and evidence → concepts and semantic tags → explanation structure → component shortlist and representation → semantic review → layout, scenes and animation → export.

These are logical stages, not a requirement to make a separate model call for every stage. Start with in-memory catalogue indexing and structured data; a vector database or hosted knowledge graph is not a prerequisite.

## Milestone 1 — independent meaning and contextual selection

- [ ] Define a versioned internal concept representation: intended meaning, domain(s), semantic role, relationships, source references and claim status. Keep it independent of asset IDs and colour families.
- [ ] Support actor, object, action, state, decision, resource and outcome roles. Technical node kinds remain compatible rather than becoming the only semantic vocabulary.
- [ ] Distinguish source-stated information, author recommendation/reported experience, inference and unresolved ambiguity. Source attribution does not imply independent factual verification.
- [ ] Record representation separately as `exact`, `composed`, `generic` or `needs-review`, with the chosen asset or approved composition and a short selection rationale.
- [ ] Retrieve a small candidate set from meaning, aliases, usage guidance and exclusions. Preserve per-concept context so a single story can mix people, software, industry and business.
- [ ] Allow "none fits" and a neutral labelled representation. Ask a user only when unresolved ambiguity would materially change the explanation.
- [ ] Use reviewed cases to establish any acceptance thresholds; do not treat model-reported confidence as calibrated accuracy.

Acceptance: calmness cannot silently become a financial reserve; deliberate action cannot become cancellation. Human memory, RAM and agent memory remain distinct. Unknown concepts retain their labels and meaning. All selection statuses are inspectable and editable.

## Milestone 2 — explanation planning, semantic review and coverage

- [ ] Choose an appropriate structure: system map, process, decision tree, timeline, framework, comparison or cycle. Support multiple connected scenes when a single view would become crowded.
- [ ] Model sequence, support/enabling, contrast, part-of and feedback without labelling every relationship as a request or event. Keep inferred causation separate from source claims.
- [ ] Review valid choices too: icon sense, relationship direction, source support, negation, attribution and key-idea coverage. Record repairs and unresolved issues explicitly.
- [ ] Make the story plan refer to the same concepts and relations as the diagram. Cover each essential idea or visibly disclose an intentional omission; connected graph paths are not the only allowable chapter structure.
- [ ] Use component loops and packets according to relationship meaning. A support relationship must not silently become a mandatory execution step because of its animation.
- [ ] Keep qualifications visible in node descriptions and pulse popups, not only in hidden notes.
- [ ] Detect accidental connector contacts and corner junctions, reserve distinct lanes, and distinguish a crossing from an intentional merge. Recheck after edits.

Acceptance for the article: show five parallel supports for task action and repetition without inventing five compulsory sequential gates. Preserve the failed-hacks contrast, cover mindset and phone-free work, and attribute the author's claims. Clearly label any editorial synthesis. Remove the two documented false corner junctions while retaining orthogonal paths.

## Milestone 3 — approved composition and human behaviour coverage

- [ ] Define a constrained composition contract: one approved base plus at most two modifiers, fixed anchors, shared footprint and bounded label space.
- [ ] Preserve stroke, shading, palette, theme and animation consistency. Test light, dark and monochrome output, small sizes and reduced motion.
- [ ] Prefer an existing exact asset, then an approved composition, then a neutral labelled component. Do not generate arbitrary SVG or raster artwork on every request.
- [ ] Add only missing human-behaviour primitives: rest/recovery, movement, nourishment, thought/feeling, protected attention, deliberate action and social support. Audit existing goal, mobile, journal and practice assets before adding near-duplicates.
- [ ] Prototype combinations such as phone + away marker and person + task + repetition. These are proposals, not currently supported combinations; visual acceptance is required before registry inclusion.
- [ ] Version component and composition definitions so published projects do not silently change after catalogue updates.

Acceptance: selected compositions remain legible and unambiguous at actual diagram sizes, keep deterministic geometry and self-contained exports, and add demonstrable coverage on failed examples rather than just increasing the component count.

## Milestone 4 — evaluation and release evidence

- [ ] Preserve the raw article run as a failure baseline. Use the same input for comparisons and identify manual corrections separately.
- [ ] Assemble a proposed 30–50-case evaluation corpus with a held-out subset across architecture, UX, business, physical processes, educational explanations and human behaviour. Include mixed domains and ambiguity traps such as memory, reserve, attention and energy.
- [ ] Record expected concepts, allowed interpretations, prohibited mappings, required source attribution and critical relationships before evaluating outputs. Permit multiple faithful visual solutions.
- [ ] Compare baseline and new pipeline for semantic component fit, source faithfulness, key-idea coverage, misleading connections, editing needed, generic/review fallback frequency, time and full provider cost.
- [ ] Include repair and fallback usage, incomplete cost accounting, tokens and latency. Report distributions as well as averages; this article's cost is not a new-phase estimate.
- [ ] Run existing project, editing, provider-abort/accounting, component and export regressions. Verify SVG, PNG and animated HTML, plus small-screen and reduced-motion behaviour.
- [ ] Independently review diagrams and animation, not only JSON validity. Define the release threshold against the labelled rubric before tuning the held-out set.

Release requires the named article defects to be addressed, improvement demonstrated on held-out inputs, existing workflows to remain usable, and known limitations to be documented. No universal-success claim is part of acceptance.

## Compatibility and operating constraints

- DeepSeek + TypeSafe remains the default provider path; OpenAI remains a fallback. Any extra review calls need measured cost and bounded retries.
- Preserve stable node/edge IDs and user edits. Version new concept/story fields and migrate existing `.archie.json` files; do not silently reinterpret historical projects.
- Keep rendering and export local where they are local today. Existing themes, authored loops, editing controls and asset portability remain supported.
- Keep customer source documents transient by default. Learning from corrections requires opt-in or non-content aggregate gap counts. This explicitly supplied test archive is not permission to retain future customers' inputs.
- Do not change the launch offer, credit expiry, checkout configuration, hosting or homepage as part of this phase specification.

## Relationship to the wider roadmap

- **GitHub sync:** semantic updates must preserve manual edits and stable IDs. Only advance source checkpoints after validated changes; ambiguous updates preserve the prior diagram.
- **API/MCP:** expose the same versioned meaning/project/export contract after it stabilises, with existing requirements for scoped access, explicit usage and safe retries.
- **Private enterprise packs:** reuse contextual selection with organisation-scoped, separately versioned registries. A private match must never leak into another customer's candidate list or output.

These directions remain planned. This document does not implement or deploy them.

## Design reference

The separation of a concept from preferred labels, alternative labels and scope notes follows the principles described in the [W3C SKOS primer](https://www.w3.org/TR/skos-primer/). A lightweight JSON representation is sufficient for the initial build; adopting RDF is not required.
