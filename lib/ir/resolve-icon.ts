import guidance from '../../assets/isometry/guidance.json';
import {classifyIcon} from '../architecture/classify-icon.ts';
import {catalog,iconGroups,iconIds,type IconId} from '../architecture/icon-catalog.ts';
import type {Kind} from '../architecture/model.ts';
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
 *  profile (docs/strategy/p2-explain-foundation-plan.md D2): only the Archie IR import for explain viewers, lessons and
 *  the resolver gates ask for it. Its own tables land after the founder set is frozen (D15); until then it reads the
 *  profile-1 tables. */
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

type Entry={id:IconId;terms:Map<string,number>;phrases:string[][];confusable:IconId[];size:number;compound:Set<string>};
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
  return {id,terms,phrases,confusable,size:terms.size,compound};
 });
 // `distinguish` glosses describe the *other* component: in neuron's "`model` (neural net)" the
 // words "neural net" are evidence for model. Credited there, at below the owner's own fields.
 const byId=new Map(entries.map(e=>[e.id,e]));
 for(const id of iconIds)for(const m of (g[id]?.distinguish??'').matchAll(/`([a-z0-9_]+)`\s*\(([^)]*)\)/g)){const e=byId.get(m[1] as IconId);if(e)for(const t of words(m[2]))if(!e.terms.has(t))e.terms.set(t,1.2);}
 const df=new Map<string,number>();for(const e of entries)for(const t of e.terms.keys())df.set(t,(df.get(t)??0)+1);
 const idf=new Map([...df].map(([t,n])=>[t,Math.log(1+entries.length/n)]));
 return {entries,idf};
}

export function normaliseDomain(domain?:string):Domain|null{
 const d=(domain??'').trim().toLowerCase();if(!d)return null;
 if((DOMAINS as readonly string[]).includes(d))return d as Domain;
 for(const [re,v] of DOMAIN_ALIASES)if(re.test(d))return v;
 return null;
}
export function inferDomain(text:string):Domain|null{
 const low=text.toLowerCase();let best:Domain|null=null,hits=0;
 for(const [d,re] of DOMAIN_CUES){const n=(low.match(new RegExp(re.source,'g'))??[]).length;if(n>hits){best=d;hits=n;}}
 return best;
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
/** The rule tables each profile reads. */
type Tables={person:RegExp;genericAbstract:Record<Role,IconId>;requires:Partial<Record<IconId,RegExp>>};
const P1:Tables={person:PERSON,genericAbstract:GENERIC_ABSTRACT,requires:REQUIRES};
const TABLES:Record<ResolverProfile,Tables>={1:P1,2:P1};

export function resolveIcon(c:ConceptInput,opts:{profile?:ResolverProfile}={}):IconResolution{
 index??=build();
 const t=TABLES[opts.profile===2?2:1];
 const label=c.label??'',description=c.description??'',text=`${label} ${description}`,low=text.toLowerCase();
 const domain=normaliseDomain(c.domain)??inferDomain(text);
 // Document context is only a prior: mixed documents (a water study that calls an API) must not
 // lose their subject's components because one line sounds like software.
 const prior=domain?null:inferDomain(c.context??''),preferred=prior?new Set(ALLOWED[prior]):null;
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
 if(role==='actor'&&t.person.test(label.toLowerCase())){const group=/\b(class|team|staff|group|department|crew|students|people|users|customers|employees|learners|teachers)\b/i.test(label);boosts.set(group?'team':'customer',{score:40,why:'people as actor'});}
 const rule=classifyIcon({id:'x',label,kind:c.kind??'service',description,evidence:''});
 if(rule!==(c.kind??'service'))boosts.set(rule,{score:Math.max(boosts.get(rule)?.score??0,8),why:boosts.get(rule)?.why??'lexical rule'});
 const allowedGroups=domain?new Set(ALLOWED[domain]):null;
 const persist=PERSIST.test(low);
 const scored:IconCandidate[]=[];
 for(const e of index.entries){
  if(allowedGroups&&!(groupsOf.get(e.id)??[]).some(g=>allowedGroups.has(g)))continue;
  const need=t.requires[e.id];if(need&&!need.test(low))continue;
  if(persist&&(e.id==='cancel'||e.id==='wait'||e.id==='safety'))continue;
  if([...missing].some(m=>e.phrases.some(p=>p.includes(m))))continue;
  // A whole catalogue name inside the label ("cell division", "cash reserve") is decisive; one
  // word of a compound on its own counts as ordinary evidence, not as the name.
  let s=0,named=false;
  for(const p of e.phrases){const ph=p.join(' ');if(p.length>1&&` ${labelWords} `.includes(` ${ph} `)){s+=10;named=true;}else if(p.length===1&&labelWords===ph)s+=6;}
  for(const [t,w] of q){let iw=e.terms.get(t);if(!iw)continue;if(!named&&e.compound.has(t))iw=Math.min(iw,0.6);s+=w*iw*(index.idf.get(t)??0);}
  s+=boosts.get(e.id)?.score??0;
  if(preferred&&(groupsOf.get(e.id)??[]).some(g=>preferred.has(g)))s*=1.15;
  if(s>0)scored.push({icon:e.id,score:+s.toFixed(3)});
 }
 scored.sort((a,b)=>b.score-a.score||a.icon.localeCompare(b.icon));
 const top=scored[0],second=scored[1],margin=top?(top.score-(second?.score??0))/top.score:0;
 const abstract=domain!==null&&!['software','ai'].includes(domain);
 const generic=(why:string):IconResolution=>{
  const icon=c.kind&&!abstract?c.kind:(abstract?(role==='actor'&&t.person.test(low)?'customer':t.genericAbstract[role]):GENERIC_SYSTEM[role]);
  return {icon,kind:kindFor(c,icon,true),status:'generic',score:top?.score??0,margin,candidates:scored.slice(0,4),domain,reason:why};
 };
 if(!top||top.score<THRESHOLDS.review)return generic(top?`best match ${top.icon} is too weak`:'no compatible component');
 const boosted=boosts.has(top.icon);
 // A product or person named in the label is the strongest evidence there is: it decides.
 const decisive=[...boosts].find(([id,b])=>b.score>=30&&scored.some(x=>x.icon===id));
 if(decisive){const [icon,b]=decisive;return {icon,kind:kindFor(c,icon),status:'exact',score:scored.find(x=>x.icon===icon)!.score,margin,candidates:scored.slice(0,4),domain,reason:b.why};}
 if(top.score>=THRESHOLDS.exact&&(margin>=THRESHOLDS.margin||boosted))return {icon:top.icon,kind:kindFor(c,top.icon),status:'exact',score:top.score,margin,candidates:scored.slice(0,4),domain,reason:boosted?boosts.get(top.icon)!.why:'clear lexical match'};
 // Close calls go to review with the catalogue's own confusables kept in the short list.
 const list=scored.slice(0,3);for(const x of index.entries.find(e=>e.id===top.icon)!.confusable){const hit=scored.find(s=>s.icon===x);if(hit&&!list.includes(hit)&&list.length<4)list.push(hit);}
 return {icon:top.icon,kind:kindFor(c,top.icon),status:'needs-review',score:top.score,margin,candidates:list,domain,reason:top.score<THRESHOLDS.exact?'weak match':`close to ${second?.icon}`};
}
/** A matched component knows its own kind; a role's kind is only for neutral icons. */
function kindFor(c:ConceptInput,icon:IconId,generic=false):Kind{return c.kind??(generic&&c.role?KIND_OF_ROLE[c.role]:catalog[icon].kind);}
