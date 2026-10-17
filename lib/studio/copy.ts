/** The words every surface prints about the kind of diagram it shows (docs/strategy/p2-explain-foundation-plan.md,
 *  section 3.11, D3 and D12). This file is their only home: render.ts, card.ts, video-export.ts, post-kit.ts and the
 *  studio's embed take them from here, and scripts/check-explain-render.ts fails if one of these strings appears
 *  anywhere else in lib/ or components/.
 *
 *  A diagram with `subject:'general'` (a lesson, a life cycle, a kitchen) is not an architecture, so it gets neutral
 *  words. Every other diagram, which is every diagram saved before P2, gets today's words byte for byte. The choice
 *  follows the data alone, never a feature switch. */
export type SurfaceCopy={
 /** The first carousel page's kicker. */
 cardKicker:string;
 /** The line under the brand on the carousel's end page. */
 cardFooter:string;
 /** The link card's title when the diagram has none. */
 cardFallbackTitle:string;
 /** The video title card's kicker. */
 videoKicker:string;
 /** The video end card's last line. */
 videoEndLine:string;
 /** A share caption's title when the diagram has none. */
 shareFallbackTitle:string;
 /** A top-level boundary's tooltip, after its label. */
 boundary:string;
 /** A nested boundary's tooltip, after its label. */
 nestedBoundary:string;
 /** The animated HTML footer when the diagram has no flow to name. */
 footerFallback:string;
 /** The website embed's iframe title. */
 embedTitle:string;
};
const TODAY:SurfaceCopy=Object.freeze({
 cardKicker:'ARCHITECTURE WALKTHROUGH',cardFooter:'Architecture diagrams that tell the story',cardFallbackTitle:'Architecture diagram',
 videoKicker:'ARCHITECTURE, ANIMATED',videoEndLine:'Animate your own architecture',shareFallbackTitle:'Architecture diagram',
 boundary:'Architecture boundary',nestedBoundary:'Nested boundary',footerFallback:'Architecture overview',embedTitle:'Architecture animation',
});
const GENERAL:SurfaceCopy=Object.freeze({
 cardKicker:'HOW IT WORKS',cardFooter:'Animated diagrams that tell the story',cardFallbackTitle:'Diagram',
 videoKicker:'ANIMATED, STEP BY STEP',videoEndLine:'Animate your own diagram',shareFallbackTitle:'Diagram',
 boundary:'Group',nestedBoundary:'Nested group',footerFallback:'Overview',embedTitle:'Diagram animation',
});
export function surfaceCopy(subject?:'general'):SurfaceCopy{return subject==='general'?GENERAL:TODAY;}
