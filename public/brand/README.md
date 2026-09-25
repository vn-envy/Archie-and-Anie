# Archie & Anie — brand language

Archie is the architectural expert: a blue, open hexagon, precise and quietly thoughtful. Anie is the animation expert: a violet, open cylindrical ring, expressive and attentive. He makes sense of the pieces; she helps the story flow. They fall in love through the care each brings to the other's work.

The two share one vertical axis. Anie floats above Archie. A packet travels between them without a visible connector, changes from a blue square into a violet circle, then orbits and rests. Their shapes remain distinct throughout.

## Use

- `*-small.svg`: simplified mark for navigation, app icons and favicons. Keep the two characters together.
- `*-static.svg`: still identity for print, still exports and reduced-motion fallback.
- `*-animated.svg`: 3.6-second explanatory loop for a hero or story section. Pause offscreen and provide a pause control. The SVG includes reduced-motion support.
- Choose light artwork on light canvases and dark artwork on dark canvases. Do not recolour one character into the other.

## Visual rules

30-degree isometric perspective. Thin extrusions, open centres, crisp outlines. Blue and violet identify the characters; teal and amber extend the component vocabulary. Keep motion blur on the travelling packet only. Preserve the supplied viewBox and at least one outline-width of extra clear space around the mark. Use the small master below 64px; use the full master at 96px and above. Never stretch the artwork independently on one axis.

The name and navigation wordmark are always **Archie & Anie**: title case, spaces around the ampersand, no trailing full stop. Use the homepage serif lockup (Instrument Serif, with Georgia as its local fallback) and the small stacked mark at 36px on desktop or 29px on mobile. Product prose uses the same spelling. File names and URLs retain their existing lowercase slugs. Monospace labels may identify roles and categories. Write warmly, concretely and without jargon. Let the character story be affectionate; let the controls be clear.

## Core colours

Light outlines/details: blue #357ac9, violet #8060c9, teal #208c8c, amber #bd7d24. Use the supplied light/dark face and shade combinations instead of inventing new tints. Colours are visual families, not claims about security or correctness.

## Story

He saw the structure. She felt the rhythm.

Archie could explain how anything worked. Anie could make you want to watch. He fell for the way she brought his careful plans to life. She fell for the quiet care in every connection he made. Somewhere between his first blueprint and her last keyframe, they fell completely in love.

Now he makes sense of the pieces. She helps the story flow. Together, they turn “let me explain” into “oh, I get it.”

## Consistency

The homepage and studio share the Brand component. The catalogue mirrors that lockup. `favicon.svg` uses the exact small-master geometry with automatic light/dark colours. Run `node scripts/sync-brand.mjs` after changing the small masters to update offline export marks and favicon aliases. Shared/downloaded presentations embed the mark, so it remains available offline. Full-size diagrams remain free of added branding.
