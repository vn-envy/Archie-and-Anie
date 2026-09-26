# Connected studio callouts

Component explanations now occupy a compact, centered shelf above the canvas. The shelf reserves its own space, so neither the normal card nor an expanded description covers the diagram. It shows the step number, incoming action, component name and a two-line explanation.

| Before | After | Why |
| --- | --- | --- |
| Faint single-line footer | Glass card above the canvas, capped at 480px | Put the explanation in the viewer's sightline |
| Caption detached from the flow | Matching component outline, endpoint dot and a dotted orthogonal tether | Connect the explanation to the active component |
| Fixed screen assumptions | Tether measured from rendered bounds on zoom, scroll, resize and camera changes | Keep the association accurate |
| Abrupt content changes | 190ms arrival with a small blur and scale transition; existing BorderBeam accent | Make automatic arrivals noticeable without a large bounce |
| Competing compact/footer overrides | Scoped callout styles and removal of obsolete footer rules | Preserve the layout in the production CSS bundle |

The tether routes around visible component bounds. It omits the path when a safe short route is unavailable, retaining the endpoint and component highlight. Hidden or offscreen targets do not get a misleading tether. Small-screen drawers hide both the shelf and its tether. Component palettes also control the card accent; monochrome modes stay monochrome.

Mouse and keyboard inspection and manual step changes are immediate. Reduced motion disables the arrival and accent animation. Expanding a description preserves the existing pause/resume behavior. The player remains self-contained for downloaded HTML; the new studio shelf and tether are opt-in and do not alter the standalone presentation layout.

## Validation

- TypeScript and the production build passed.
- Studio checks passed for 19 saved example round-trips and existing editing/export contracts.
- 20 player contracts and 7 standalone presentation contracts passed, including keyboard inspection, long descriptions, reduced motion, disposal and execution without module closures.
- Visually checked Document processing and the 15-component Prometheus example in Full flow and Story, desktop and 320/390px mobile widths.
- Verified production-bundle spacing, light/black-ink and dark/white-ink appearance, two-line clamping, drawer visibility, and zero horizontal overflow at 390px.
- Measured the tether endpoint after zoom: zero difference from the rendered component anchor. No browser errors observed in the local production preview.

No generation API calls, provider changes or credit charges were needed for this UI refinement.
