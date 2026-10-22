import type {IconId} from '../architecture/icon-catalog.ts';
import type {Domain} from './resolve-icon.ts';

/** Profile 2's lexical aliases (P3 plan WS-A step 4.11). Each names a thing the catalogue has a true picture for but no
 *  word for: carbon dioxide is a molecule, lab tests are test tubes, a second chamber is an approval. Profile 1 never reads
 *  this table, and `assets/isometry/guidance.json` is never edited for it, since profile 1 reads that file.
 *
 *  An alias holds only when the whole label is the name, after lower case, punctuation and a leading "the", "a" or
 *  "an": "Oxygen released" is the thing, while "Oxygen tank" and "Discharge or admit" are something else that only
 *  mentions it. It holds only in the domains listed, where that word has that sense
 *  ("discharge" is a patient going home in health, and an electric discharge in physics).
 *
 *  A matched alias is evidence for its icons, read in resolveIcon: each may be drawn in those domains even outside the
 *  domain's catalogue groups (test tubes in a health lesson), counts as its own word for REQUIRES2 (a second chamber
 *  needs no "approve"), counts as named by the label, and scores ALIAS_SCORE on top of its own words. Every other rule
 *  still applies: softwareFree, negation, the whole-process cues and caps. */
type Alias={names:string;icons:readonly IconId[];domains:readonly Domain[]};
const ALIASES2:readonly Alias[]=[
 // A named gas, sugar or protein is a molecule (the catalogue's "molecular structure, bonds, compounds"), alone or with
 // what happens to it: f04 Carbon dioxide, f07 Glucose, f08 Oxygen released, f58 Antibodies.
 {names:'(carbon dioxide|co2|oxygen|o2|glucose|antibod(y|ies))( (released|produced|made|formed|given off|taken in|absorbed))?',icons:['molecule'],domains:['science','health','education']},
 // Tests on a sample drawn from a patient are test tubes and samples: f34 Lab tests.
 {names:'(lab|laboratory|blood) (tests?|samples?|work)',icons:['test_tubes'],domains:['health']},
 // A patient leaving care completes the stay: f38 Discharge.
 {names:'(patient |hospital )?discharged?( home)?',icons:['complete'],domains:['health']},
 // The other house of a legislature approves the bill in its turn: f19 Second chamber.
 {names:'(second|other|upper|lower) (chamber|house)',icons:['approval'],domains:['people']},
 // Viewing signals are metrics, collected and stored as time series: f67 Watch-time signals.
 {names:'(watch time|viewing|engagement|playback) (signals?|metrics|data|events)',icons:['collector','timeseries'],domains:['software']},
 // Moderating posts is a safety check on content: f64 Content moderation.
 {names:'(content |comment |post )?moderation',icons:['safety'],domains:['software','ai']},
 // A model that ranks or recommends is model inference: f68 Recommendation model.
 {names:'(recommendation|recommender|ranking|personali[sz]ation) (models?|engines?)',icons:['model'],domains:['software','ai']},
 // Venture capital is an investment: f49 Venture capital firm (an organisation, so no person, D5).
 {names:'(vcs?|venture capital(ists?)?)( (firms?|funds?|investors?))?',icons:['investment'],domains:['finance','business']},
 // The icon-variety design's per-concept fixes (docs/strategy/p3-icon-variety.md V5): a named bird is a bird (Herons,
 // drawn as fish from "hunt fish"), and the sea or the ocean is drawn as tide and shore (Sea, drawn as a river or the
 // sun from its description).
 {names:'(\\w+ )?(herons?|egrets?|storks?|wading birds?|seabirds?|gulls?|seagulls?|eagles?|owls?|sparrows?|pigeons?|penguins?|parrots?|pelicans?|flamingos?|finch(es)?|falcons?|vultures?|swans?|geese|woodpeckers?|hummingbirds?)',icons:['bird'],domains:['science','earth','education']},
 {names:'(open )?(seas?|oceans?)',icons:['tide'],domains:['science','earth','education']},
];
const COMPILED=ALIASES2.map(a=>({...a,re:new RegExp(`^((the|a|an) )?${a.names}$`)}));
/** The icons the label names through an alias, in the concept's domain (none without a domain). */
export function aliasesFor(label:string,domain:Domain|null):Set<IconId>{
 const out=new Set<IconId>();if(!domain)return out;
 const name=label.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').trim();
 for(const a of COMPILED)if(a.domains.includes(domain)&&a.re.test(name))for(const id of a.icons)out.add(id);
 return out;
}
/** What an alias adds to its icon's score: more than one description word gives, less than a product or person named
 *  in the label (30, which decides outright). */
export const ALIAS_SCORE=20;
