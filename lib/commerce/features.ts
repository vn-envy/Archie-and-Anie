import {tiers,type PaidTier,type TierId} from './offer.ts';

/** What a person was trying to do when they met a paid feature. The upgrade dialog leads with
 *  that, names the plan that unlocks it, and returns them to it once they are on the plan. */
export type Intent='narration'|'edit'|'add'|'customize'|'badge'|'project'|'credits'|'tabs'|'more-tabs'|'plan';
export const intents:Record<Intent,{tier:PaidTier;eyebrow:string;title:string;body:string}>={
 narration:{tier:'latte',eyebrow:'AI narration',title:'Write for your audience',body:'Draft timed captions for engineers, leaders or first-time viewers. Up to five requests a day, with no diagram credits needed.'},
 edit:{tier:'latte',eyebrow:'Editing',title:'Make this diagram yours',body:'Rename, reshape, move and reconnect any component, then keep the story in step.'},
 add:{tier:'latte',eyebrow:'Component library',title:'Build with all 385 components',body:'Drop in any component, wire it to the rest and the story follows the new step.'},
 customize:{tier:'latte',eyebrow:'Look and playback',title:'Set the look and the camera',body:'Themes, component styles, story camera, focus strength, speed and timing.'},
 badge:{tier:'latte',eyebrow:'Clean exports',title:'Download without the badge',body:'Every download and video leaves without our badge.'},
 project:{tier:'latte',eyebrow:'Projects',title:'Start and edit projects',body:'Start blank canvases and edit saved projects whenever you need one.'},
 credits:{tier:'latte',eyebrow:'AI diagrams',title:'Keep drawing with AI',body:`${tiers.latte.credits} AI diagrams every month, refreshed monthly from the day you subscribe, on monthly or annual billing. Unused ones carry over one month.`},
 tabs:{tier:'latte',eyebrow:'Studio tabs',title:'Draw diagrams side by side',body:`Open up to ${tiers.latte.parallel} diagrams as tabs and let them draw at once, each with its own source and canvas.`},
 'more-tabs':{tier:'affogato',eyebrow:'Studio tabs',title:'Five diagrams at once',body:`Affogato opens ${tiers.affogato.parallel} tabs, so a whole series draws in parallel.`},
 plan:{tier:'latte',eyebrow:'Plans',title:'Unlock the full studio',body:'Editing, clean exports and more AI diagrams. Pick the cup that fits.'},
};
/** Short feature lists per plan, shown beside the price. Only what works today. */
export const planHighlights:Record<PaidTier,string[]>={
 latte:[`${tiers.latte.credits} AI diagrams a month. Unused credits carry over one month`,'Edit everything: all 385 components, themes, story camera and timing','Downloads and videos without the badge',`${tiers.latte.parallel} diagrams at once in studio tabs`,'Start blank canvases and edit saved projects'],
 affogato:[`${tiers.affogato.credits} AI diagrams a month. Unused credits carry over one month`,`${tiers.affogato.parallel} diagrams at once in studio tabs`,'Custom Blend: ask us for a component we don’t draw yet','Everything in Latte'],
};
/** Planned, not sold. Shown under the menu as plain text: never with a tick, a price or a date,
 *  and never part of a plan until it ships. `firstOn` is the one a plan gets before the others.
 *  Waitlist entries are joined by email (`offer.contact`). */
export const comingSoon:{when:'Next'|'Later'|'Waitlist';items:string[]}[]=[
 {when:'Next',items:['Lesson mode (topic, script or outline to a diagram)','New shapes for people, health, civics, food and science','Cycle, journey and timeline layouts','Remixable templates']},
 {when:'Later',items:['Explainer films from reviewed topic packs (Affogato first)','9:16 series export (one clip per chapter)','Compose your own shape']},
 {when:'Waitlist',items:['Team plan with pooled credits','Code sync for GitHub repos']},
];
export const firstOn:Partial<Record<TierId,string>>={affogato:'Explainer films: Affogato first'};
