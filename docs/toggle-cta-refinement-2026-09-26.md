# Settings and studio entry accents

| Before | After | Why |
| --- | --- | --- |
| Production applied the primitive's CSS `translate` and our `transform` to the same switch thumb. The checked thumb protruded 12px beyond the track. | Cancel the primitive translation at the composition layer; retain one bounded 14px movement and explicit fixed track/thumb geometry. | A 16px thumb stays inside a 34 × 20px track, with a 2px inset at either endpoint. |
| Most studio entry buttons had static borders or hover-only accents. | Share one compact Libraries.dev beam treatment across studio entry points and the launch conversion action. | The animated edge consistently identifies the next action, while preserving native buttons and their existing handlers. |

Use the existing blue/violet brand palette. Pause decorative movement when the page is hidden and respect reduced-motion preferences. Preserve button focus outlines, keyboard interaction and the homepage's existing copy and layout.

## Verification

- Reproduced the live release's double translation: checked thumbs extended 12px beyond their tracks.
- Tested the compiled production Worker locally, rather than relying only on development CSS. All four switches retain 2px vertical padding and a 2px inset at the selected endpoint in both states and themes. Checked keyboard Space activation and 360px mobile layout, as well as desktop.
- Verified all eight studio entry actions and the pricing wallet action. Markdown, repository and image buttons preserve their matching source tabs. Persona examples still load into the studio.
- Confirmed nine decorated actions in the introductory scene, actual changing beam gradients, no pointer interception, visible keyboard focus and no mobile horizontal overflow. Offscreen beams pause.
- TypeScript, targeted ESLint, production build and whitespace checks passed. No generation API calls or credit charges were needed.
