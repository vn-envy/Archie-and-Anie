# Icon resolver (G1.4) and trap set (E2, resolver alone)

27 September 2026. No model calls. Reproduce with `node --import tsx scripts/check-resolver.ts --verbose` (it is also part of `npm run check:engine`).

## What was built

`lib/ir/resolve-icon.ts` picks one of the 385 components for a concept from its own words, deterministically (0.2 ms per concept):

- **Index.** Every component's catalogue label, `useWhen` and meaning (weighted high), its artwork description `object` (weighted low), and the `distinguish` glosses, credited to the component they describe (in neuron's "`model` (neural net)", "neural net" counts for `model`).
- **Domain compatibility.** A concept's domain (stated, or inferred from strong cue words) limits the catalogue groups it can draw from. A *mind* concept cannot become a finance, physics or AI component. Document context is only a soft prior.
- **Meaning rules** (general, not per case): a negated noun ("phone-free") cannot pull in its own icon; acting despite reluctance never draws Stop / cancel or Wait; polysemous components whose catalogue sense is narrow (Cash reserve, Energy, Attention, Agent memory, Model training, Training dataset, Heart, Stop / cancel…) need their sense's words present; a word that names a component only inside a compound ("audio output", "gradient descent") counts for little alone.
- **Existing rules folded in.** Product and role names from `lib/ir/icons.ts` decide when they are in the label; `classifyIcon` rules are boosts.
- **Statuses.** `exact` (clear winner), `needs-review` (close call; returns a short list including the catalogue's confusables, which is what a tier-2 closed-choice question would get), `generic` (nothing fits: a neutral role icon — Concept card, Process step, Decision, Service — keeps the label honest).

## Trap set

`scripts/fixtures/resolver/traps.json`: 66 concepts written **before** the resolver, from the consistency-article review, the V3 semantic review and the confusions named in the roadmap (memory, attention, energy, reserve, cancel), plus ordinary software, science and business positives. Each lists acceptable icons and **prohibited** ones (mappings that change the meaning). Every third case (22) is held out.

### Results

| Split | Cases | Prohibited | Acceptable | Exact | Needs review | Generic |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Development | 44 | **0** | 44 | 27 | 2 | 15 |
| Held-out, **frozen resolver** (commit "Freeze the icon resolver…", scored once) | 22 | **0** | 18 | 15 | 2 | 5 |
| Held-out, after the post-held-out changes below | 22 | **0** | 20 | 17 | 0 | 5 |

The roadmap's E2 kill criteria: prohibited mappings above 0 (met: 0 everywhere) or more than 20% needs-review (met: 3% overall).

**The article traps:** Calm buffer → generic Concept card (was Cash reserve); Screw-it mindset and Act anyway → Process step (was Stop / cancel); Consistency → Concept card (was the finish flag); Phone-free work → Concept card (the negated phone is not drawn); Prefrontal cortex → Concept card on its own words (Neuron is accepted too but needs a physiology word).

**Remaining misses (acceptable but not ideal, none prohibited):** "Customer attention" (an outcome) → Customer, where Reach/Campaign was expected; "Login service" → Session, where Security was expected.

### Changes made after the held-out split had been seen

Honesty note: after the frozen held-out run, three general changes were made, driven by errors in the *example corpus* below and one held-out error (S3 bucket → Upload, marked exact):

1. A component name that is a compound counts little from one of its words alone.
2. Product names in the label decide (they already did in `lib/ir/icons.ts`); a person hint no longer applies to a concept stated as an outcome; a product named in the description is a boost.
3. Generic software head nouns (service, system, module, component) and prepositions carry no icon meaning.

The frozen row above is the clean held-out number. The last row has seen the held-out cases and is optimistic.

## Agreement with the shipped examples

204 icons in the 20 example projects (model-chosen, then reviewed; V3 reviewed most closely). The resolver sees only each node's label, description and kind, with the project title as a soft domain prior. Agreement measures consistency with accepted output, not truth.

| | Nodes | Same icon | Exact status | Same icon when exact | Needs review | Generic |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| All 20 projects | 204 | 89 (44%) | 152 | 76 (50%) | 39 | 13 |
| V3 five | 63 | 44 (70%) | 49 | 37 (76%) | 13 | 1 |

Most disagreements on the software examples are between two defensible components (Library vs Gateway for a client API package, Bridge vs Runtime for `tauri-runtime`), where the model had more context than a label and one sentence. Some are clear resolver errors (e.g. "OS Webview" → Message queue). **This is why the resolver is used for concepts from the compact extractor, which states a role and a domain for every concept, and is not yet swapped into the tier-0 importers,** whose named-product rules already decide.

Raw per-case output: `traps-frozen.json` (the frozen run, all splits), `traps.json`, `agreement.json`, `summary.json`.

## Limitations

- The trap set and the resolver were written by the same author, and the rule list was written knowing which confusion *categories* the traps cover. The held-out split tests generalisation within those categories, not beyond them.
- Labels are one reviewer's judgement; `accept` lists are generous for abstract concepts, where a neutral icon is the honest answer.
- The statuses are returned with each generated concept, but the studio does not yet show a "needs review" badge or the short list; that is the next step for "every status visible and editable".
