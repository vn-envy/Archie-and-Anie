import guidance from '../../assets/isometry/guidance.json';
import {classifyIcon} from '../architecture/classify-icon.ts';
import {catalog,iconGroups,iconIds,type IconId} from '../architecture/icon-catalog.ts';
import {isSoftwareIcon} from '../architecture/software.ts';
import type {Kind} from '../architecture/model.ts';
import {ALIAS_SCORE,YIELDS,aliasesFor} from './aliases2.ts';
import {hintFor} from './icons.ts';
import {KIND_OF_ROLE,type Role} from './model.ts';

/** Deterministic icon resolver (roadmap G1.4). The model never picks among 385 components: it
 *  names a concept with a role and a domain, and this ranks the catalogue against the concept's
 *  own words. Three outcomes, each visible to the user:
 *   exact         a clear winner, drawn as is;
 *   needs-review  a close call between a short list, drawn provisionally and flagged — the one
 *                 place a closed-choice question (tier 2) belongs;
 *   generic       nothing fits, so a neutral role icon keeps the label honest rather than forcing
 *                 a metaphor ("Calm buffer" is not a cash reserve).
 *  Meaning is protected by domain compatibility, derived from the catalogue's own groups, plus a
 *  few general rules (negation, acting despite reluctance, verbs an action icon requires). */
export type IconStatus='exact'|'needs-review'|'generic';
export type IconCandidate={icon:IconId;score:number};
export type IconResolution={icon:IconId;kind:Kind;status:IconStatus;score:number;margin:number;candidates:IconCandidate[];domain:Domain|null;reason:string};
/** `context` is document-level text (title, summary) used only to infer a domain when the concept
 *  has none of its own; the concept's words alone decide the icon. */
export type ConceptInput={label:string;description?:string;domain?:string;role?:Role;kind?:Kind;evidence?:string;context?:string};
/** 1 is today's behaviour, exactly (scripts/fixtures/resolver/profile1-snapshot.json) and the default. 2 is the explain
 *  profile (docs/strategy/p2-explain-foundation-plan.md D2, WS-A step 4): only the Archie IR import for explain viewers,
 *  lessons and the resolver gates ask for it. Its tables were tuned after the founder set was frozen, on its dev cases
 *  only (D15; docs/evaluations/founder-set-2026-11). */
export type ResolverProfile=1|2;

export const DOMAINS=['software','ai','business','finance','people','mind','health','education','science','physical','earth'] as const;
export type Domain=(typeof DOMAINS)[number];
type Group=keyof typeof iconGroups;

/** Which catalogue groups a concept of each domain may draw from. `process` is universal. */
const ALLOWED:Record<Domain,Group[]>={
 software:['architecture','frontend','process','operations'],
 ai:['ai','training','agentic','cognition','architecture','frontend','process'],
 business:['growth','finance','org','operations','process','frontend','manufacturing'],
 finance:['finance','growth','org','process'],
 people:['org','growth','learning','process'],
 mind:['learning','process','org'],
 health:['life_science','learning','process','org'],
 education:['learning','research','org','process','maths','physics','chemistry','life_science','earth','ecology'],
 science:['physics','chemistry','life_science','maths','research','earth','ecology','resources','learning','process','manufacturing'],
 physical:['manufacturing','operations','physics','chemistry','resources','process'],
 earth:['earth','resources','ecology','life_science','physics','research','process'],
};
/** Free-text domains from an extractor or importer, folded onto the fixed set. */
const DOMAIN_ALIASES:[RegExp,Domain][]=[
 [/^(software|infra\w*|devops|cloud|web|backend|frontend|data|security|it|systems?)$/,'software'],
 [/^(ai|ml|machine.?learning|llm|agents?|agentic)$/,'ai'],
 [/^(business|operations?|sales|marketing|commerce|retail|logistics|supply.?chain|product)$/,'business'],
 [/^(finance|financial|money|accounting|banking|economics?)$/,'finance'],
 [/^(people|org\w*|hr|team|management|governance|social)$/,'people'],
 [/^(mind|psychology|behaviou?r\w*|habits?|emotions?|self.?help|productivity|mindset|cognition|wellbeing)$/,'mind'],
 [/^(health|medicine|medical|fitness|physiology|body)$/,'health'],
 [/^(education|learning|teaching|school|classroom|pedagogy)$/,'education'],
 [/^(science|research|physics|chemistry|biology|life.?science|maths?|mathematics|lab)$/,'science'],
 [/^(physical|manufacturing|industrial|hardware|engineering|factory|energy.?systems?)$/,'physical'],
 [/^(earth|environment\w*|ecology|climate|geography|nature|resources|sustainability|agriculture)$/,'earth'],
];
/** Cues for inferring a domain when none is given. Only strong, unambiguous words. */
const DOMAIN_CUES:[Domain,RegExp][]=[
 ['ai',/\b(llm|language model|agent'?s?|embeddings?|transformer|tokens?|prompts?|inference|fine.?tun\w*|neural|machine learning|gpt|rag)\b/],
 ['software',/\b(api|server|database|service|microservice|deploy\w*|backend|frontend|endpoint|http|queue|cache|kubernetes|docker|container|sdk|repository|app)\b/],
 ['finance',/\b(cash|money|revenue|invoice|payment|budget|runway|treasury|balance sheet|profit|funds?)\b/],
 ['mind',/\b(mind|mindset|brain'?s|feel(ing|ings)?|habits?|willpower|motivation|mood|emotion\w*|discipline|calm|stress|anxiety|procrastinat\w*|focus)\b/],
 ['education',/\b(students?|teachers?|class(room)?|lessons?|learners?|quiz|homework|lecture)\b/],
 ['health',/\b(sleep|exercise|diet|nutrition|heart rate|patient|body|physical health)\b/],
 ['earth',/\b(river|forest|soil|climate|rain\w*|ocean|reservoir|wetland|species|habitat)\b/],
];
/** Icons with no catalogue group are none; this is a safety net for future additions. */
const groupsOf=new Map<IconId,Group[]>();
for(const [g,ids] of Object.entries(iconGroups) as [Group,readonly IconId[]][])for(const id of ids)groupsOf.set(id,[...(groupsOf.get(id)??[]),g]);

const STOP=new Set('a an the of for to and or in on at by with from into as is are be been use used using when this that its it their your you our via per each one two any all not no step when where which who what how than then there these those some such very more most also only just about over under between both e g i'.split(' '));
/** Words too general to carry an icon's meaning: prepositions of time and place, everyday verbs,
 *  and software's generic head nouns. Left in, "after lunch" drew Before / after, "phone-free
 *  work" a whiteboard and "Login service" Service discovery. Service stays the generic fallback. */
const VAGUE=new Set('after before during while until across around through again within another other left right new old good main thing way part time day make get take keep go come work service system module component'.split(' '));
const stem=(w:string)=>w.length<=3?w:w.replace(/ies$/,'y').replace(/(ss)$/,'$1').replace(/([^su])s$/,'$1').replace(/(.{4,})ing$/,'$1').replace(/(.{4,})ed$/,'$1');
export const words=(text:string)=>(text.toLowerCase().normalize('NFKD').replace(/[`'’]/g,'').match(/[a-z0-9]+/g)??[]).filter(w=>!STOP.has(w)&&!VAGUE.has(w)).map(stem);

type Entry={id:IconId;terms:Map<string,number>;phrases:string[][];confusable:IconId[];compound:Set<string>};
let index:{entries:Entry[];idf:Map<string,number>}|null=null;
/** Built once per isolate. Field weights: what the catalogue calls it and when to use it are the
 *  meaning; the artwork description (`object`) is the picture, so it counts for little. */
function build(){
 const g=guidance as Record<string,{object?:string;useWhen?:string;distinguish?:string}>;
 const entries:Entry[]=iconIds.map(id=>{
  const c=catalog[id],gd=g[id]??{},terms=new Map<string,number>();
  const add=(text:string|undefined,w:number)=>{for(const t of words(text??''))terms.set(t,Math.max(terms.get(t)??0,w));};
  add(id.replace(/_/g,' '),3);add(c.label,3);add(gd.useWhen,2);
  // Older entries carry their meaning in the catalogue only; isometry entries repeat guidance there.
  add(gd.useWhen?'':c.meaning,2);add(gd.object,0.6);
  const phrases=c.label.split('/').map(p=>words(p)).filter(p=>p.length);
  // Words that name this component only inside a compound ("audio output", "remote control",
  // "gradient descent", "air freight"): alone they mean something else.
  const alone=new Set([...phrases.filter(p=>p.length===1).flat(),...words(gd.useWhen??c.meaning)]);
  const compound=new Set(phrases.filter(p=>p.length>1).flat().filter(t=>!alone.has(t)));
  const confusable=[...(gd.distinguish??'').matchAll(/`([a-z0-9_]+)`/g)].map(m=>m[1]).filter((x):x is IconId=>(iconIds as readonly string[]).includes(x));
  return {id,terms,phrases,confusable,compound};
 });
 // `distinguish` glosses describe the *other* component: in neuron's "`model` (neural net)" the
 // words "neural net" are evidence for model. Credited there, at below the owner's own fields.
 const byId=new Map(entries.map(e=>[e.id,e]));
 for(const id of iconIds)for(const m of (g[id]?.distinguish??'').matchAll(/`([a-z0-9_]+)`\s*\(([^)]*)\)/g)){const e=byId.get(m[1] as IconId);if(e)for(const t of words(m[2]))if(!e.terms.has(t))e.terms.set(t,1.2);}
 const df=new Map<string,number>();for(const e of entries)for(const t of e.terms.keys())df.set(t,(df.get(t)??0)+1);
 const idf=new Map([...df].map(([t,n])=>[t,Math.log(1+entries.length/n)]));
 return {entries,idf};
}

export function normaliseDomain(domain?:string,profile:ResolverProfile=1):Domain|null{
 const d=(domain??'').trim().toLowerCase();if(!d)return null;
 if((DOMAINS as readonly string[]).includes(d))return d as Domain;
 for(const [re,v] of TABLES[profile].aliases)if(re.test(d))return v;
 return null;
}
export function inferDomain(text:string,profile:ResolverProfile=1):Domain|null{
 const low=text.toLowerCase();let best:Domain|null=null,hits=0;
 for(const [d,re] of TABLES[profile].cues){let n=(low.match(new RegExp(re.source,'g'))??[]).length;if(profile===2)n=cueHits2(d,n,low);if(n>hits){best=d;hits=n;}}
 return best;
}
/** Profile 1's software cues, which Q18's media rule reads (all of them, a lone weak one included). */
const SOFTWARE_CUE=new RegExp(DOMAIN_CUES.find(([d])=>d==='software')![1].source,'g');
/** Profile 2's software cue rule (WS-A 4.9): server, service, queue and app on their own infer no software (a waiter is a
 *  server, a council offers a service, a queue forms at a counter, a lesson has an app); it takes two software cues, or a
 *  software noun phrase. A phrase is read only when the one cue is a weak word, so a server phrase needs no qualifier
 *  that is a strong cue itself: "api server" is two cues, and "api servers" has a strong cue and no weak one. */
const WEAK_SOFTWARE=/\b(server|service|queue|app)\b/g;
const SOFTWARE_PHRASE=/\b((web|app|application|file|mail|dns|proxy|game|media|auth\w*) servers?|(message|job|task|work) queues?|(mobile|web|phone|desktop) apps?|(web|cloud|micro|backend|api|rest) ?services?|(dynamic|shared|software) librar\w*|source code)\b/;
/** Q18's cue side effects (WS-A 4.10): "diagnos-" counts toward health only with another health word in the concept (a
 *  fault or a car is diagnosed too), and upload, video, audience and menu infer business only when no software cue is
 *  present (a video player, an upload API and an app's menu are software). */
const DIAGNOSIS=/\bdiagnos\w*/g,MEDIA2=/\b(videos?|upload(s|ed|ing)?|audiences?|menus?)\b/g;
function cueHits2(d:Domain,n:number,low:string){
 const count=(re:RegExp)=>(low.match(re)??[]).length;
 if(d==='software'&&n===1&&count(WEAK_SOFTWARE)===1&&!SOFTWARE_PHRASE.test(low))return 0;
 if(d==='health'&&n===count(DIAGNOSIS))return 0;
 if(d==='business'&&count(SOFTWARE_CUE)>0)return n-count(MEDIA2);
 return n;
}

/** Nouns the concept explicitly lacks: "phone-free", "no phone", "without a phone". Their words
 *  must not pull in the icon for the very thing that is absent. */
function negated(text:string){
 const out=new Set<string>();
 for(const m of text.toLowerCase().matchAll(/\b([a-z]+)-free\b|\b(?:no|without|never|non)[-\s]+(?:a |an |the )?([a-z]+)/g))out.add(stem(m[1]??m[2]));
 return out;
}
/** Continuing despite reluctance is the opposite of stopping. */
const PERSIST=/\b(anyway|regardless|despite|even (when|if|though)|ignor\w* (the |your |its )?(mind|feelings?|complaints?|discomfort|resistance)|push(es|ing)? through|keep (going|at it)|screw.?it)\b/;
/** Action icons that assert a specific act: drawn only when the concept names that act. */
const REQUIRES:Partial<Record<IconId,RegExp>>={
 cancel:/\b(cancel\w*|stop\w*|abort\w*|halt\w*|terminat\w*|kill\w*|revok\w*)\b/,
 undo:/\b(undo|revert\w*|roll ?back|restor\w*|previous version)\b/,
 retry:/\b(retr(y|ies|ied)|re-?run\w*|again|backoff|resubmit\w*|correct\w*)\b/,
 approval:/\b(approv\w*|sign\w* off|review\w*|authori[sz]\w*)\b/,
 encryption:/\b(encrypt\w*|cipher|kms|secret\w*|key management)\b/,
 reserve:/\b(cash|money|balance|runway|treasury|funds?|reserves? of (cash|money|capital))\b/,
 energy:/\b(kinetic|potential|thermal|joules?|bounc\w*|dissipat\w*|damping|motion|mechanical)\b/,
 attention:/\b(transformer|self-attention|attention (mechanism|layer|heads?)|tokens?)\b/,
 memory:/\b(agent\w*|assistant|llm|chat\w*|conversation\w*|model)\b/,
 learn:/\b(model|training|train\w*|neural|machine learning|weights|fine.?tun\w*|dataset)\b/,
 dataset:/\b(train\w*|label\w*|model|machine learning|ml|corpus)\b/,
 heart:/\b(heart\w*|circulat\w*|pulse|blood|cardio\w*|physiolog\w*)\b/,
 mobile:/\b(mobile|phone|ios|android|app)\b/,
};
const PERSON=/\b(person|people|user|customer|student|learner|teacher|staff|team|reader|buyer|visitor|employee|manager|human)s?\b/;
const GENERIC_ABSTRACT:Record<Role,IconId>={actor:'external',object:'concept_card',action:'step',state:'concept_card',decision:'decision',resource:'concept_card',outcome:'concept_card'};
const GENERIC_SYSTEM:Record<Role,IconId>={actor:'external',object:'service',action:'service',state:'service',decision:'decision',resource:'database',outcome:'complete'};

/** Calibrated on the development half of scripts/fixtures/resolver/traps.json only. */
export const THRESHOLDS={exact:14,review:12,margin:0.18};

// --- Profile 2, the explain profile (plan WS-A step 4) ------------------------------------------------------------------
// These tables are read only under {profile:2}. Profile 1 keeps the tables above, byte for byte in behaviour (the
// profile-1 snapshot). Every rule here is general: a cue over the concept's own words, never a label pattern for one case.
/** People served by the process are drawn as the customer figure, exact. */
const CONSUMER2=/\b(guest|diner|shopper|buyer|customer|visitor|patient|viewer|voter|citizen|user|reader|student|learner)s?\b/;
/** People who work in the process have no figure of their own until Person v2 (P3): they are drawn as the customer
 *  figure with status generic, so the stand-in is never claimed as an exact match ("Line cook" is not a customer).
 *  Teacher, employee and manager are PERSON's own working roles. */
const WORKER2=/\b(nurse|doctor|physician|clinician|surgeon|chef|cook|waiter|founder|investor|senator|legislator|lawmaker|creator|farmer|worker|teacher|employee|manager)s?\b/;
/** Who counts as a person: PERSON, the people served and the people who work (the roles of health, food service,
 *  civics, funding, media and farming). Not `server`, which is a machine as often as a waiter. */
const PERSON2=new RegExp(`\\b(${[PERSON,CONSUMER2,WORKER2].map(r=>r.source.slice(3,-5)).join('|')})s?\\b`);
/** In a software or ai domain a worker is a job runner, not a person (as a server is never a waiter). */
const SOFTWARE_WORKER=/\bworkers?\b/g;
/** Groups of people are a team: profile 1's group words plus the bodies of civics and governance. */
const GROUP1=/\b(class|team|staff|group|department|crew|students|people|users|customers|employees|learners|teachers)\b/i;
const GROUP2=/\b(class|team|staff|group|department|crew|students|people|users|customers|employees|learners|teachers|committees?|chambers?|senates?|congress|parliaments?|boards?|panels?)\b/i;
/** The people icons, which a person may be drawn as in any domain. */
const PEOPLE_ICONS=new Set<IconId>(['customer','team','mentor']);
/** A non-person actor in a non-software domain (a cell, a firm, a machine) is a concept, never an external system. */
const GENERIC_ABSTRACT2:Record<Role,IconId>={...GENERIC_ABSTRACT,actor:'concept_card'};
/** The groups each domain may draw from under profile 2: profile 1's, except that science loses manufacturing (WS-A
 *  4.5): a plant in a compost heap is no forklift's load, and bacteria are no hopper. */
const ALLOWED2:Record<Domain,Group[]>={...ALLOWED,science:ALLOWED.science.filter(g=>g!=='manufacturing')};
/** Cross-domain allowances (WS-A 4.6): single icons a profile-2 concept may draw outside its domain's groups, when the
 *  concept holds the icon's own anchoring word. A farm's harvest or irrigation is drawn as such in a business lesson
 *  too. */
const CROSS2:Partial<Record<IconId,RegExp>>={harvest:/\b(harvest\w*|crops?|farm\w*)\b/,irrigation:/\birrigat\w*/};
/** Domain aliases: profile 1's, plus civics, food service and media folded onto the fixed set (D2: DOMAINS gains no
 *  value, so the compact prompt is unchanged). */
const DOMAIN_ALIASES2:[RegExp,Domain][]=[
 ...DOMAIN_ALIASES,
 [/^(civics|government|policy|law|legal|politics)$/,'people'],
 [/^(food|restaurant|hospitality|kitchen|culinary)$/,'business'],
 [/^(media|video|creator|content|streaming|entertainment)$/,'business'],
];
/** Domain cues: profile 1's, with health widened, civics cues as people, and food-service and media cues as business.
 *  The media cues leave out stream, channel and subscriber, which software text uses as often: a domain-less software
 *  IR ("Event stream", "Push channel", "copies each event to every subscriber") must not be inferred as business, which
 *  drew business icons and set subject general on a software diagram (the architect's decision, plan section 12). */
const DOMAIN_CUES2:[Domain,RegExp][]=[
 ...DOMAIN_CUES.filter(([d])=>d!=='health'&&d!=='earth'),
 ['health',/\b(sleep|exercise|diet|nutrition|heart rate|patients?|body|physical health|immun\w*|vaccin\w*|antigens?|antibod\w*|pathogens?|virus\w*|viral|bacteri\w*|infect\w*|cells?|hospitals?|clinics?|wards?|nurses?|doctors?|physicians?|triage|diagnos\w*|symptoms?|medic\w*|pharmac\w*|x-?rays?|radiolog\w*|blood)\b/],
 ...DOMAIN_CUES.filter(([d])=>d==='earth'),
 ['people',/\b(bills?|laws?|legislat\w*|senate|congress|parliament\w*|committees?|votes?|voting|ballots?|elections?|president\w*|veto\w*|courts?|citizens?)\b/],
 ['business',/\b(restaurants?|kitchens?|chefs?|cooks?|waiters?|diners?|menus?|dish(es)?|order tickets?|videos?|viewers?|creators?|upload(s|ed|ing)?|audiences?)\b/],
];
/** A money or payment word (WS-A 4.3), which the finance icons that share an everyday word need ("bill", "act"). */
const MONEY=/\b(invoic\w*|billing|billed|pay\w*|money|cash|owe[ds]?|owing|charg\w*|fees?|prices?|costs?|vat|purchas\w*|vendors?|suppliers?|receivables?|payables?|loans?|lend\w*|borrow\w*|credit\w*|debt\w*|mortgag\w*|interest|repay\w*|banks?|subscri\w*|recurring|renew\w*|funds?|financ\w*|dollars?|pounds?|euros?)\b/;
/** Profile 2's REQUIRES: profile 1's, plus icons whose catalogue sense is narrow and that are drawn on a shared word
 *  alone ("carbon" is not a carbon sink, "signs" is not a sign-up, "watch" is not a wearable, "tests" is not a quiz,
 *  "model" is not a data model, "capital" is not cash flow, "funds" is not capex, a content "policy" is not identity).
 *  Each needs a word of its own catalogue sense, in the label or the description. The plan's table (WS-A step 4) is
 *  the first nine, each widened only by its catalogue's own use words; the rest came from the founder dev cases. */
const REQUIRES2:Partial<Record<IconId,RegExp>>={
 ...REQUIRES,
 carbon_sink:/\b(sinks?|absorb\w*|stor\w*|sequest\w*|offset\w*)\b/,
 coral_reef:/\b(coral\w*|reefs?)\b/,
 conversion:/\b(convert\w*|conversions?|funnels?|sign.?ups?)\b/,
 wearable:/\b(wear\w*|wristbands?|bands?|trackers?|smart.?watch\w*)\b/,
 quiz:/\b(quiz\w*|exams?|questions?|questionnaires?)\b/,
 schema:/\b(schema\w*|tables?|fields?|columns?|data models?|erd|record types?)\b/,
 probe:/\b(probes?|probing|health.?checks?|uptime|liveness|readiness)\b/,
 injection_mold:/\b(mou?ld\w*|plastics?|die.?cast\w*)\b/,
 reactor:/\b(reactors?|nuclear|chemical plants?|digesters?|(?<!(blood|skin) )vessels?|electrolysis cells?)\b/,
 emissions:/\b(emission\w*|emit\w*|pollut\w*|exhaust\w*|smokestacks?|smog|flue|combust\w*|footprints?|carbon output)\b/,
 gas_supply:/\b(gas|gases|cylinders?|bottles?|lances?|utilit\w*|suppl(y|ies|ied))\b/,
 cashflow:/\b(cash\w*|flows?|working capital|liquidity|inflows?|outflows?)\b/,
 investment:/\b(invest\w*|capex|capital|funding|fund.?rais\w*|spend\w*|r ?& ?d|equity|stakes?|venture)\b/,
 security:/\b(secur\w*|auth\w*|identit\w*|log.?ins?|sign.?ins?|permission\w*|access|credentials?|passwords?|iam|rbac|oauth|sso|privileges?)\b/,
 // WS-A 4.8: a screen is no dashboard without data shown as such, and checking out is no payment step without a payment
 // or shopping word (a library book or a hospital patient is checked out too).
 dashboard:/\b(dashboards?|charts?|graphs?|metrics?|kpis?|analytics|admin\w*|reports?|reporting|monitor\w*|bi|visuali[sz]\w*|stats|statistics)\b/,
 checkout:/\b(carts?|baskets?|pay\w*|cards?|purchas\w*|buy\w*|shop\w*|billing|e-?commerce|online stores?)\b/,
 // The unflagged wrong exacts of the 20 Oct live run and "Push channel" (WS-A 4.4, traps-p3): a blood vessel is no
 // reactor vessel (above), an infection cleared is no forest cleared, a set point is no set nor a titration's end point,
 // and a push is no campaign without a marketing word.
 deforestation:/\b(deforest\w*|forests?|trees?|woodlands?|rainforests?|logging|loggers?|habitat loss|timber)\b/,
 venn:/\b(venn|sets|set theory|subsets?|intersect\w*|unions?|overlap\w*|logic\w*)\b/,
 titration:/\b(titrat\w*|burettes?|indicators?|acids?|alkal\w*|neutrali[sz]\w*|concentrations?|quantitative)\b/,
 campaign:/\b(campaign\w*|marketing|advert\w*|promot\w*|ads?|brand\w*|audiences?|outreach|newsletters?|billboards?|posters?|sales|leads?|customers?)\b/,
 // The word-match picks of the 20 Oct live run (WS-A 4.3, traps-p3): each needs a word of its own context. A bill is
 // not an invoice without money (nor a subscription, nor an act a loan, nor a bill going back to parliament a customer
 // return), food scraps are not manufacturing scrap, compost never goes to landfill, a body cooling is no quench and a
 // book library is no SDK.
 invoice:MONEY,subscription:MONEY,loan:MONEY,
 returns:/\b(refund\w*|customers?|orders?|parcels?|products?|goods|purchas\w*|shop\w*|stores?|retail\w*|sellers?|exchang\w*)\b/,
 scrap:/\b(manufactur\w*|factor(y|ies)|machin\w*|metals?|steel|alumin\w*|plastics?|offcuts?|production|recycl\w*|yield loss|defect\w*|reject\w*|foundr\w*|workshops?)\b/,
 landfill:/^(?![\s\S]*\bcompost)[\s\S]*\b(landfill\w*|dump(s|ed|ing)?|dispos\w*|garbage|trash|rubbish|throw\w* away)\b/,
 quench:/\b(metal\w*|steel|iron|alloys?|forg(e|ed|es|ing)|harden\w*|temper(ed|ing)?|heat.?treat\w*|furnace\w*|industr\w*|factor(y|ies)|foundr\w*|plating|electroplat\w*|smelt\w*|weld\w*|molten|castings?)\b/,
 library:/\b(sdks?|software|packages?|modules?|code|crates?|dependenc\w*|frameworks?|npm|apis?|runtimes?|plugins?|webviews?|binar(y|ies)|apps?|builds?|compil\w*|programm\w*|developers?|functions?|(dynamic|shared|client|utility) librar(y|ies))\b/,
 // The icon-variety design's per-concept fix (WS-A 4.11, docs/strategy/p3-icon-variety.md V5): the moon needs a word of
 // the moon, so the phase of a trial, of matter or of a project is no moon phase ("Phase 1 trial" was drawn as the moon).
 moon:/\b(moons?|lunar|crescent|gibbous|wax(es|ing)|wan(es|ing)|nights?)\b/,
 // The water rule (P3 plan WS-A 4.1, the founder's decision (A) of 19 Oct 2026): a bare "water" never picks a water
 // feature. Each needs a word of its own catalogue sense besides "water" (its catalogue name and use words).
 well:/\b((?<!as )wells?|boreholes?|pump\w*|shafts?|water suppl(y|ies))\b/,
 aquifer:/\b(aquifers?|groundwater|water ?tables?)\b/,
 dam:/\b(dams?|reservoirs?|spillways?|water storage|flood control)\b/,
 lake:/\b(lakes?|ponds?|lagoons?|standing water)\b/,
 river:/\b(rivers?|streams?|creeks?|brooks?|tributar\w*|estuar\w*)\b/,
 rain:/\b(rain\w*|precipit\w*|drizzl\w*|downpours?|showers?)\b/,
 tide:/\b(tides?|tidal|coast\w*|shores?|sea ?levels?|seaside|beach\w*)\b/,
 waterfall:/\b(waterfalls?|cascad\w*|hydraulic head)\b/,
 flood:/\b(flood\w*|inundat\w*|rising water|overflow\w*)\b/,
 irrigation:/\b(irrigat\w*|sprinkl\w*)\b/,
 hydro_power:/\b(hydro.?(electric\w*|power)|hydropower|water ?(wheels?|turbines?|power|energy))\b/,
 wetland:/\b(wetlands?|marsh\w*|swamps?|bogs?|fens?|reeds?)\b/,
};
/** Icons that draw a whole process. Such an icon is a candidate only when the concept's label carries one of its cues
 *  (null: no cue required), and it is drawn exact only when the label holds a whole catalogue name; otherwise it is at
 *  most needs-review. The rule reads the label, never the description: "Calvin cycle" (fixes carbon into sugar) is not
 *  the water cycle, and "Light reactions" (split water and make ATP) is not either. The water rule (WS-A 4.1) holds here
 *  too: a bare "water" is not a cue of the water cycle, only its own name and stages are. */
const WHOLE_PROCESS:Partial<Record<IconId,RegExp|null>>={
 water_cycle:/\b(water ?cycles?|rain(s|fall|water)?|evapor\w*|precipit\w*|condens\w*|runoff|hydrolog\w*)\b/,
 photosynthesis:/\b(photosynth\w*|chloroplasts?|chlorophyll\w*)\b/,
 food_chain:/\b(food chains?|food webs?|predators?|prey|trophic\w*)\b/,
 day_night:/\b(days?|nights?|sunrise\w*|sunset\w*|rotation\w*)\b/,
 seasons:/\b(season\w*|solstices?|equinox(es)?|winters?|summers?|springs?|autumns?)\b/,
 feedback_loop:null,
 practice_loop:null,
};
/** A cycle in chemistry or biology (WS-A 4.2): a label's "cycle" with a chemistry or biology term in the concept is a
 *  reaction cycle ("Calvin cycle", "Krebs cycle", a life cycle), never a feedback or practice loop or the lunar cycle. */
const CYCLE_ICONS=new Set<IconId>(['feedback_loop','practice_loop','moon']);
const CHEM_BIO=/\b(carbon|dioxide|oxygen|nitrogen|hydrogen|glucose|sugars?|starch|atp|nadph|enzym\w*|proteins?|amino|acids?|molecul\w*|atoms?|chemic\w*|reacti\w*|catalys\w*|cells?|cellular|dna|rna|genes?|chloroplast\w*|mitochondri\w*|photosynth\w*|metaboli\w*|respirat\w*|bacteri\w*|microb\w*|organisms?|plants?|leaf|leaves|roots?|fung(i|us)|eggs?|larva\w*|caterpillars?|pupa\w*|insects?|nutrients?|nitrates?)\b/;
/** Lower-case words separated by single spaces, for whole-name matching on raw text (stop words kept). */
const plain=(s:string)=>` ${s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').trim()} `;
/** As plain, with each word stemmed, so a plural names its family ("Rivers" names River). */
const stemmed=(s:string)=>plain(s).replace(/[a-z0-9]+/g,stem);
/** Whether the text holds one of the icon's catalogue names (a "/" part of its label) as whole words (as `f` reads
 *  both: plain, or stemmed). */
const namedIn=(id:IconId,text:string,f=plain)=>catalog[id].label.split('/').some(n=>f(text).includes(f(n)));

/** The rule tables each profile reads. `softwareFree` is the owner's rule for lessons (20 Oct 2026), "a step in a
 *  non-software subject never gets a software icon", at the concept: a concept whose domain= the resolver knows
 *  (normaliseDomain) and is neither software nor ai never draws a software-family icon (lib/architecture/software.ts
 *  SOFTWARE_GROUPS). In practice business loses frontend, which ALLOWED gives it ("Take payment" was drawn as checkout).
 *  It falls to the best remaining candidate under the same thresholds, or to its domain's generic pick, and no generic
 *  pick of such a domain is software-family (GENERIC_ABSTRACT2, customer). A domain inferred from the concept's words
 *  does not count: DOMAIN_CUES2's media cues read domain-less software text as business ("Upload handler", "Video
 *  player"; plan section 12), and an IR imported without domains keeps its software icons. A lesson's concept that
 *  states no domain takes the lesson's main domain instead (generate-compact.ts lessonSubject). */
type Tables={allowed:Record<Domain,Group[]>;person:RegExp;group:RegExp;genericAbstract:Record<Role,IconId>;requires:Partial<Record<IconId,RegExp>>;aliases:[RegExp,Domain][];cues:[Domain,RegExp][];explain:boolean;softwareFree:boolean};
const TABLES:Record<ResolverProfile,Tables>={
 1:{allowed:ALLOWED,person:PERSON,group:GROUP1,genericAbstract:GENERIC_ABSTRACT,requires:REQUIRES,aliases:DOMAIN_ALIASES,cues:DOMAIN_CUES,explain:false,softwareFree:false},
 2:{allowed:ALLOWED2,person:PERSON2,group:GROUP2,genericAbstract:GENERIC_ABSTRACT2,requires:REQUIRES2,aliases:DOMAIN_ALIASES2,cues:DOMAIN_CUES2,explain:true,softwareFree:true},
};

export function resolveIcon(c:ConceptInput,opts:{profile?:ResolverProfile}={}):IconResolution{
 index??=build();
 const profile:ResolverProfile=opts.profile===2?2:1,t=TABLES[profile];
 const label=c.label??'',description=c.description??'',text=`${label} ${description}`,low=text.toLowerCase();
 const stated=normaliseDomain(c.domain,profile),domain=stated??inferDomain(text,profile);
 // Document context is only a prior: mixed documents (a water study that calls an API) must not
 // lose their subject's components because one line sounds like software.
 const prior=domain?null:inferDomain(c.context??'',profile),preferred=prior?new Set(t.allowed[prior]):null;
 const role:Role=c.role??(c.kind==='client'||c.kind==='external'?'actor':c.kind==='database'||c.kind==='storage'||c.kind==='queue'?'resource':'action');
 const missing=negated(text);
 const q=new Map<string,number>();
 for(const t of words(description))if(!missing.has(t))q.set(t,1);
 for(const t of words(label))if(!missing.has(t))q.set(t,2);
 const labelWords=words(label).filter(t=>!missing.has(t)).join(' ');
 const boosts=new Map<IconId,{score:number;why:string}>();
 // The person hint names who someone is; a concept stated as an outcome or resource that merely
 // mentions customers ("Customer attention") is not a person.
 const hint=hintFor(label),personHint=hint?.icon==='customer'&&c.role!==undefined&&c.role!=='actor';
 if(hint&&!personHint&&!missing.has(stem(label.toLowerCase().split(/\W+/)[0]??'')))boosts.set(hint.icon,{score:30,why:'named product or role'});
 // A product named only in the description is good evidence, not a decision.
 const described=hintFor(description);if(described&&!boosts.has(described.icon)&&described.icon!=='customer')boosts.set(described.icon,{score:15,why:'named in description'});
 // A person named as an actor is drawn as people, a group as a team; lexical matches on what the
 // people do ("students recording observations") must not turn them into the activity.
 // Under profile 2 a body of people (a committee, a senate) is a group too, and a worker or an official is a person
 // stand-in: the leftmost person word of the label decides between a served person and a worker.
 // A group word alone makes a team only in a known domain outside software and ai: a software "Expandable group" or
 // "Active panel" is an interface, not people.
 const softwareDomain=domain==='software'||domain==='ai';
 const labelLow=label.toLowerCase(),personLow=t.explain&&softwareDomain?labelLow.replace(SOFTWARE_WORKER,' '):labelLow,group=role==='actor'&&t.group.test(label);
 let standIn=false;
 if(role==='actor'&&(t.person.test(personLow)||(t.explain&&group&&domain!==null&&!softwareDomain))){
  const served=t.explain?CONSUMER2.exec(personLow):null,worker=t.explain?WORKER2.exec(personLow):null;
  standIn=!group&&!!worker&&(!served||worker.index<served.index);
  if(!standIn)boosts.set(group?'team':'customer',{score:40,why:'people as actor'});
 }
 const rule=classifyIcon({id:'x',label,kind:c.kind??'service',description,evidence:''});
 if(rule!==(c.kind??'service'))boosts.set(rule,{score:Math.max(boosts.get(rule)?.score??0,8),why:boosts.get(rule)?.why??'lexical rule'});
 // Profile 2's lexical aliases (WS-A 4.11, lib/ir/aliases2.ts): a label that is a name the catalogue lacks ("Carbon
 // dioxide", "Lab tests") is evidence for the picture of that thing.
 const aliased=t.explain?aliasesFor(label,low,domain):new Set<IconId>();
 for(const id of aliased)if((boosts.get(id)?.score??0)<ALIAS_SCORE)boosts.set(id,{score:ALIAS_SCORE,why:'alias'});
 const allowedGroups=domain?new Set(t.allowed[domain]):null,softwareFree=t.softwareFree&&stated!==null&&stated!=='software'&&stated!=='ai';
 const persist=PERSIST.test(low),chemCycle=t.explain&&/\bcycles?\b/.test(labelLow)&&CHEM_BIO.test(low);
 const scored:IconCandidate[]=[];
 /** Profile 2: the icons the label itself supports (a label word, a catalogue name in the label, or a name or person
  *  the label states). */
 const labelled=new Set<IconId>();
 for(const e of index.entries){
  if(allowedGroups&&!(t.explain&&(PEOPLE_ICONS.has(e.id)||CROSS2[e.id]?.test(low)||aliased.has(e.id)))&&!(groupsOf.get(e.id)??[]).some(g=>allowedGroups.has(g)))continue;
  if(softwareFree&&isSoftwareIcon(e.id))continue;
  const need=t.requires[e.id];if(need&&!need.test(low)&&!aliased.has(e.id))continue;
  if(t.explain&&Object.hasOwn(WHOLE_PROCESS,e.id)){const cue=WHOLE_PROCESS[e.id];if(cue&&!cue.test(labelLow))continue;}
  if(chemCycle&&CYCLE_ICONS.has(e.id))continue;
  if(persist&&(e.id==='cancel'||e.id==='wait'||e.id==='safety'))continue;
  if([...missing].some(m=>e.phrases.some(p=>p.includes(m))))continue;
  // A whole catalogue name inside the label ("cell division", "cash reserve") is decisive; one
  // word of a compound on its own counts as ordinary evidence, not as the name.
  let s=0,named=false;
  for(const p of e.phrases){const ph=p.join(' ');if(p.length>1&&` ${labelWords} `.includes(` ${ph} `)){s+=10;named=true;}else if(p.length===1&&labelWords===ph)s+=6;}
  for(const [t,w] of q){let iw=e.terms.get(t);if(!iw)continue;if(!named&&e.compound.has(t))iw=Math.min(iw,0.6);s+=w*iw*(index.idf.get(t)??0);}
  if(t.explain&&(s>0&&(named||e.phrases.some(p=>p.join(' ')===labelWords)||[...q].some(([x,w])=>w===2&&e.terms.has(x)))||['named product or role','people as actor','alias'].includes(boosts.get(e.id)?.why??'')))labelled.add(e.id);
  s+=boosts.get(e.id)?.score??0;
  if(preferred&&(groupsOf.get(e.id)??[]).some(g=>preferred.has(g)))s*=1.15;
  if(s>0)scored.push({icon:e.id,score:+s.toFixed(3)});
 }
 // Ties: profile 1 by id, as always; profile 2 (WS-A 4.7) by catalogue order, which settles the ties inside one group
 // that the rule was written for (f41's step before batch). A first key by the group's rank in the domain's list was
 // dropped on 23 Oct (the integrator's call 4): it decided none of those ties and made worse picks across groups (the
 // moon's gravity drawn as an orbit, water vapour as an offshore rig).
 scored.sort(t.explain?(a,b)=>b.score-a.score||iconIds.indexOf(a.icon)-iconIds.indexOf(b.icon):(a,b)=>b.score-a.score||a.icon.localeCompare(b.icon));
 const top=scored[0],second=scored[1],margin=top?(top.score-(second?.score??0))/top.score:0;
 const abstract=domain!==null&&!['software','ai'].includes(domain);
 const generic=(why:string):IconResolution=>{
  const icon=c.kind&&!abstract?c.kind:(abstract?(role==='actor'&&t.person.test(low)?'customer':t.genericAbstract[role]):GENERIC_SYSTEM[role]);
  return {icon,kind:kindFor(c,icon,true),status:'generic',score:top?.score??0,margin,candidates:scored.slice(0,4),domain,reason:why};
 };
 // Profile 2: a worker or an official named as the actor is the person stand-in, whatever else matched.
 if(standIn)return {icon:'customer',kind:kindFor(c,'customer',true),status:'generic',score:top?.score??0,margin,candidates:scored.slice(0,4),domain,reason:'person stand-in'};
 if(!top||top.score<THRESHOLDS.review)return generic(top?`best match ${top.icon} is too weak`:'no compatible component');
 // A boost lets its pick be exact at any margin, except an alias's (WS-A 4.11): an aliased pick needs the margin, so a
 // runner-up close to it, aliased or not, makes it a close call. An alias that yields (the sea) is a close call too when
 // the description names another candidate by its catalogue name, singular or plural (the integrator's call 4 of 23 Oct).
 const boosted=boosts.has(top.icon)&&!(t.explain&&aliased.has(top.icon));
 const rival=aliased.has(top.icon)&&YIELDS.has(top.icon)?scored.find(x=>x!==top&&namedIn(x.icon,description,stemmed)):undefined;
 // Profile 2 caps two kinds of exact pick at needs-review:
 //  - a whole-process icon whose catalogue name the label does not hold (WHOLE_PROCESS);
 //  - an activity icon (catalogue kind pipeline) for a thing (role object, resource or state) that only the description
 //    supports. The label names the thing; a process in its description says what the thing is for ("Term sheet:
 //    proposed investment terms" is a document, not Investment).
 const exact=(r:IconResolution):IconResolution=>{
  if(!t.explain)return r;
  const partial=Object.hasOwn(WHOLE_PROCESS,r.icon)&&!namedIn(r.icon,label);
  const activity=(role==='object'||role==='resource'||role==='state')&&catalog[r.icon].kind==='pipeline'&&!labelled.has(r.icon);
  if(!partial&&!activity)return r;
  const chosen=scored.find(x=>x.icon===r.icon)!,list=[chosen,...scored.filter(x=>x!==chosen).slice(0,2)];
  for(const x of index!.entries.find(e=>e.id===r.icon)!.confusable){const hit=scored.find(y=>y.icon===x);if(hit&&!list.includes(hit)&&list.length<4)list.push(hit);}
  return {...r,status:'needs-review',candidates:list,reason:partial?'a whole process the label names only in part':'an activity only the description names'};
 };
 // A product or person named in the label is the strongest evidence there is: it decides.
 const decisive=[...boosts].find(([id,b])=>b.score>=30&&scored.some(x=>x.icon===id));
 if(decisive){const [icon,b]=decisive;return exact({icon,kind:kindFor(c,icon),status:'exact',score:scored.find(x=>x.icon===icon)!.score,margin,candidates:scored.slice(0,4),domain,reason:b.why});}
 if(top.score>=THRESHOLDS.exact&&(margin>=THRESHOLDS.margin||boosted)&&!rival)return exact({icon:top.icon,kind:kindFor(c,top.icon),status:'exact',score:top.score,margin,candidates:scored.slice(0,4),domain,reason:boosts.get(top.icon)?.why??'clear lexical match'});
 // Close calls go to review with the catalogue's own confusables kept in the short list.
 const list=scored.slice(0,3);if(rival&&!list.includes(rival))list.push(rival);for(const x of index.entries.find(e=>e.id===top.icon)!.confusable){const hit=scored.find(s=>s.icon===x);if(hit&&!list.includes(hit)&&list.length<4)list.push(hit);}
 return {icon:top.icon,kind:kindFor(c,top.icon),status:'needs-review',score:top.score,margin,candidates:list,domain,reason:top.score<THRESHOLDS.exact?'weak match':rival?`the description names ${rival.icon}`:`close to ${second?.icon}`};
}
/** A matched component knows its own kind; a role's kind is only for neutral icons. */
function kindFor(c:ConceptInput,icon:IconId,generic=false):Kind{return c.kind??(generic&&c.role?KIND_OF_ROLE[c.role]:catalog[icon].kind);}
