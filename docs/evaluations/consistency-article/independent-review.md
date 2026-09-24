# Independent review of the untouched article generation

This review used the pasted article as the expected-story source, the current component catalogue, the raw generated JSON, and the rendered light PNG/SVG. The graph has not been manually corrected for this review.

## Verdict

The engine extracted the subject and all five practices without a diagram-specific brief. It produced a useful draft, but this result is not ready to publish without semantic and visual review. Structural validity did not establish icon suitability, complete story coverage, or readable edge routing.

## What worked

- All five practices are present: a meaningful why with visible cues, an offline morning, detachment from reluctance, sleep/exercise/food, and phone-free work.
- The failed-hacks opening is retained as a separate branch.
- Four connective edges are explicitly marked inferred. The diagram does not force the five practices into an invented five-step sequence.
- Source evidence is attached to nodes and edges, and notes identify the essay as personal advice rather than a verified scientific model.
- Icons, light/dark assets, orthogonal geometry and export generation all functioned with an unfamiliar nontechnical subject.

## Problems exposed

| Area | Raw result | Why it matters |
|---|---|---|
| Abstract concepts | `calm_buffer` uses `reserve` | The visible caption is “Cash reserve / balance.” A metaphorical mental buffer became a financial asset. |
| Action semantics | `screw_it` uses `cancel` | A stop sign says “Stop / cancel” under a node whose intended meaning is continuing to act. |
| Partial icon fit | `body_health` uses `heart` | A circulation icon is a broad health metaphor, not a clear representation of the named sleep, exercise and diet practices. |
| Ongoing behavior | `deep_work` uses `practice_loop`; `consistency` uses `complete` | Repetition is delegated to an icon. The graph itself never represents performing a task and repeating it, and a finish flag can suggest consistency is a terminal milestone. |
| Claim handling | The brain-node popup states “shuts down when sleep-deprived”; a tour says “keep the discipline region online” | General notes attribute these claims, but the actual story presents them as plain factual explanations. Claim-level attribution or a less medical action-focused summary is needed. |
| Generalization | Tricks are described as working “only ... for a few days” | The article starts from the author's experience; the description drops that attribution and can read as a universal conclusion. |
| Guided story coverage | Three flows cover 7 of 10 edges and 8 of 12 nodes | The mindset and phone-free branches, plus the failed-hacks opening, are absent from the guided tours. They remain in the full graph. |
| Semantic verification | Verification reports `asked: 0` | The provider pipeline is named DeepSeek + TypeSafe, but this run did not call the TypeSafe verifier. A schema-valid existing icon can bypass verification even when it is a poor semantic choice. |

## Concrete rendering defect

Unrelated paths meet at identical corner coordinates, creating apparent junctions:

- `e2` (why → visual cues): `M383 -350 H446 V-86 H874 V0 H937`
- `e4` (offline morning → calm buffer): `M53 0 H116 V-86 H446 V0 H607`
- `e6` (mindset → consistency): `M383 0 H446 V164 H1534 V0 H1597`

`e2` and `e4` meet at `(446, -86)`; `e4` and `e6` meet at `(446, 0)`. In the PNG, this visually connects different causal stories. Distinct lanes, crossing breaks or bridges, and a test against accidental junctions are needed; node-obstacle avoidance alone is insufficient.

A segment-intersection check found **9 inter-edge contact points** and **0 units of positive-length shared segment**. This is primarily a crossing/corner-junction problem, not one of paths overlaid along a shared length:

| Edges | Contact coordinate |
|---|---|
| e2, e4 | (446, -86) |
| e2, e5 | (776, -86) |
| e3, e5 | (1204, -86) |
| e4, e6 | (446, 0) |
| e6, e8 | (1204, 164) |
| e6, e9 | (1128, 164) |
| e6, e10 | (1534, 36) |
| e7, e9 | (446, 264) |
| e8, e9 | (1204, 36) |

Some pairs ultimately have the same target (e6/e10, e8/e9), but their lines intersect before that target and without an intentional merge marker. The two same-corner contacts are especially misleading.

## Product priorities suggested by this test

1. Add relation-aware semantic verification for existing icons, including a safe generic fallback when the subject has no suitable component. Do not force every metaphor into a domain-specific icon.
2. Introduce an article/concept explanation mode that distinguishes recommendations, rationale, reported experience and editorial connective inference from operational system components.
3. Measure guided-tour coverage and represent recurring behavior explicitly when that is the source's central idea.
4. Check unrelated edge intersections and coincident corners, then assign separate routing lanes.
5. Expand a small human-behavior set: purpose/visible cue, offline/rest, distraction control, ordinary reluctance, task action and repeated habit. Do not repurpose AI attention or mechanical energy components for these meanings.

The original generation should remain available as the test result. Any later edited demonstration should be clearly identified as edited rather than presented as untouched API output.
