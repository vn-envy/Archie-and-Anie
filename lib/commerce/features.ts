import {tiers,perDiagram,usd,type PaidTier} from './offer.ts';

/** What a person was trying to do when they met a paid feature. The upgrade dialog leads with
 *  that, names the plan that unlocks it, and returns them to it once they are on the plan. */
export type Intent='edit'|'add'|'customize'|'badge'|'project'|'credits'|'tabs'|'more-tabs'|'plan';
export const intents:Record<Intent,{tier:PaidTier;eyebrow:string;title:string;body:string}>={
 edit:{tier:'latte',eyebrow:'Editing',title:'Make this diagram yours',body:'Rename, reshape, move and reconnect any component, then keep the story in step.'},
 add:{tier:'latte',eyebrow:'Component library',title:'Build with all 385 components',body:'Drop in any component, wire it to the rest and the story follows the new step.'},
 customize:{tier:'latte',eyebrow:'Look and playback',title:'Set the look and the camera',body:'Themes, component styles, story camera, focus strength, speed and timing.'},
 badge:{tier:'latte',eyebrow:'Clean exports',title:'Download without the badge',body:'Every image, animation and video leaves the studio with your name on it, not ours.'},
 project:{tier:'latte',eyebrow:'Projects',title:'Open and start projects',body:'Reopen saved projects and start blank canvases whenever you need one.'},
 credits:{tier:'latte',eyebrow:'AI diagrams',title:'Keep drawing with AI',body:`${tiers.latte.credits} AI diagrams every month, refreshed on your billing date.`},
 tabs:{tier:'latte',eyebrow:'Studio tabs',title:'Draw diagrams side by side',body:`Open up to ${tiers.latte.parallel} diagrams as tabs and let them draw at once, each with its own source and canvas.`},
 'more-tabs':{tier:'affogato',eyebrow:'Studio tabs',title:'Five diagrams at once',body:`Affogato opens ${tiers.affogato.parallel} tabs, so a whole system's diagrams draw in parallel.`},
 plan:{tier:'latte',eyebrow:'Plans',title:'Unlock the full studio',body:'Editing, clean exports and more AI diagrams. Pick the cup that fits.'},
};
/** Short feature lists per plan, shown beside the price. Only what works today: code sync is not
 *  sold until it ships (see `comingSoon`). */
export const planHighlights:Record<PaidTier,string[]>={
 latte:[`${tiers.latte.credits} AI diagrams a month`,`${tiers.latte.parallel} diagrams at once in studio tabs`,'Edit every component and connection','Themes, story camera and timing','Downloads and videos without the badge'],
 affogato:[`${tiers.affogato.credits} AI diagrams a month`,`${tiers.affogato.parallel} diagrams at once in studio tabs`,`Our lowest price per AI diagram, ${usd(perDiagram('affogato','year'))} on annual`,'Everything in Latte'],
};
/** Planned, not sold: plain text under the menu, never ticked, priced or dated, and in no plan until it ships. */
export const comingSoon='Coming soon: code sync, so a diagram can follow a GitHub repository. It is not part of any plan yet.';
