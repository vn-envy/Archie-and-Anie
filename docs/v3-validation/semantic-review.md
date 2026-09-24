# Independent semantic review — refined v3 run

**All five central stories are accepted.** Reviewed each generated architecture against its complete input and persona brief, and inspected its exported diagram. This is a review of source faithfulness, not a requirement to reproduce an exact icon list or every benchmark edge. No provider calls or application edits were made by this reviewer.

| Scenario | Accepted central story |
|---|---|
| Plant / AI quality | Goods are measured, inspected and released or scrapped. Sensor records feed an advisory model; model and inspection outcomes meet at evaluation; a human operator gates revised settings. Predictions never directly control release. Inspection-result handover is now correctly an event, not material movement. The optional metrology-to-inspection order is explicitly inferred. |
| Teacher / phenology | Students use a people icon. Scientific observation, leaf growth and temperature feed the notebook; measured records feed the graph and public submission. Discussion leads to assessment; incomplete answers follow feedback → concept → quiz. Upload is data handover, and no temperature-causes-growth claim is made. |
| Researcher / watershed | Laboratory samples/titration and public monitoring records remain separate inputs to the study dataset. The forward dataset → graph → cautious finding → manuscript progression, citations and review/revision loop are retained. No numeric finding, pH equivalence or USGS publication claim is invented. |
| Sustainability / inventory | Three source records feed three explicitly labeled calculations and historical reporting. The forward dashboard → proposal → board approval → solar/wind options → future forecast chain is now complete. Scenario edges are inferred; proposals and estimated outcomes remain distinct from measured inventory. No automatic offset or net-zero claim is made. |
| Food recovery | Donation and prevention are prominent. Compost and digestion are alternatives, landfill remains residual disposal, compost returns to crop production, all route quantities reach the dashboard, and planning feedback returns to inventory. Local eligibility constraints stay qualified. Offer/assignment edges may reasonably be events before physical movement. |

Minor wording and presentation limitations, not central-story blockers:

- Plant summary says sensor data “trains” the model; the input explicitly states a training dataset and a model reading it, so “feeds the advisory model” is more conservative.
- Researcher revision → manuscript is labeled “resubmitted”; the source explicitly promises revision rather than resubmission. “Revised manuscript” avoids that extra implication.
- Sustainability's `dataset` icon shows the catalogue subtitle “Training dataset”, although these are inventory records. A neutral caption or a general data-store icon would avoid implying machine learning.
- A separate river icon, separate warehouse and inventory nodes, specific ingestion icon, or serial metrology path is not required when a faithful simpler representation preserves the source meaning. Repeated calculation icons are acceptable; diversity is not a quality target.

The first refined exports had a separate rendering defect: outer-loop edge-label plates were clipped in teacher, researcher and food-recovery light/dark SVGs. The renderer is being corrected and the exports regenerated without provider calls. Run `python3 outputs/v3-benchmark-research/review/check-label-bounds.py v3-refined` after regeneration. Its report covers every visible edge-label rectangle and route vertex against the SVG viewBox; it exits nonzero on a regression. Semantic acceptance does not override that export check.

## Final render check

Corrected exports pass 20 SVGs, 244 label plates and 280 routes with zero overflow. Public examples include the two documented conservative wording edits; raw provider outputs remain preserved in the local run archive.
