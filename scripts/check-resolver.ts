import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync,readdirSync,writeFileSync,mkdirSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
import {iconGroups,iconIds} from '../lib/architecture/icon-catalog.ts';
import {SOFTWARE_GROUPS,isSoftwareIcon} from '../lib/architecture/software.ts';
import {importSource} from '../lib/import/index.ts';
import type {IrConcept} from '../lib/ir/model.ts';
import {inferDomain,normaliseDomain,resolveIcon,THRESHOLDS,type ConceptInput,type IconResolution,type ResolverProfile} from '../lib/ir/resolve-icon.ts';
import {parseIr} from '../lib/ir/text.ts';

/** Icon resolver (G1.4) against the labelled trap set, and agreement with the reviewed icons in
 *  the shipped examples. Run: node --import tsx scripts/check-resolver.ts [--split dev|heldout|all]
 *  [--write docs/evaluations/icon-resolver-2026-09-27] [--verbose] [--write-snapshot [--replace-changed-inputs]]
 *  [--reveal-heldout] [--baseline <file>] [--score-heldout <file>] [--record-heldout-cases <file>] [--dev-only]. The
 *  gates are prohibited mappings = 0 on every trap split under both profiles; the default profile equal to the
 *  profile-1 snapshot over every concept corpus in the repo (D2); and exit 1 on the founder set (D8, D15), which has
 *  been frozen and scored, so the frozen state is required on every run (the old --require-frozen flag is still
 *  accepted and now changes nothing). Exit 1 is the founder's decision (A) of 19 Oct 2026: dev 0 prohibited and 0
 *  wrong-exact, the extras 0 prohibited, and the held-out third no worse than its frozen first score, in total and case
 *  by case. accept and prohibit may name shape:<name>, and a shape pick is scored by P3 plan D4.
 *  Statuses and agreement are reported, not gated. --dev-only is the tuner's run (D15 step 2): it resolves, prints and
 *  gates the dev cases and the extras only, and never resolves the held-out third under profile 2. */
const arg=(k:string)=>{const i=process.argv.indexOf(k);return i<0?undefined:process.argv[i+1];};
const flag=(k:string)=>process.argv.includes(k);
const split=arg('--split')??'all',out=arg('--write'),verbose=flag('--verbose'),writeSnapshot=flag('--write-snapshot'),replaceInputs=flag('--replace-changed-inputs'),revealHeldout=flag('--reveal-heldout'),baselineFile=arg('--baseline'),scoreFile=arg('--score-heldout'),casesFile=arg('--record-heldout-cases'),devOnly=flag('--dev-only');
const read=(f:string)=>readFileSync(f,'utf8');

// --- Kit shapes in the gate sets (P3 plan D4) --------------------------------------------------------------------------
// accept and prohibit may name shape:<name>, for a name on the approved spec list (persons and specs). A shape pick is
// prohibited if shape:<name>, its sidecar's fallbackIcon or the icon drawn is prohibited; acceptable only if shape:<name>
// is accepted; wrong-exact if exact and not acceptable. A pick without a shape is scored exactly as in P2. Until WS-0a's
// spec list and WS-Bb's shape index land, no shape: entry is valid and no pick can carry a shape.
const SPEC_LIST='scripts/fixtures/resolver/spec-list.json',SHAPE_INDEX='lib/shapes/shape-index.json';
type ShapeRef={name:string;fallbackIcon:string};
const specNames:ReadonlySet<string>=new Set(existsSync(SPEC_LIST)?(({persons=[],specs=[]}:{persons?:string[];specs?:string[]})=>[...persons,...specs])(JSON.parse(read(SPEC_LIST))):[]);
const SHAPES:ReadonlyMap<string,ShapeRef>=new Map(existsSync(SHAPE_INDEX)?(JSON.parse(read(SHAPE_INDEX)) as {shapes:(ShapeRef&{id:string})[]}).shapes.map(s=>[s.id,{name:s.name,fallbackIcon:s.fallbackIcon}]):[]);
const known=new Set<string>(iconIds);
type Lists={accept:string[];prohibit:string[]};
/** What is wrong with a case's lists: an entry that is not a catalogue icon or shape:<a spec-list name> (or generic, in
 *  accept), a repeat, or an entry both accepted and prohibited. */
const entryProblems=(c:Lists,names:ReadonlySet<string>)=>{
 const ok=(x:string)=>known.has(x)||(x.startsWith('shape:')&&names.has(x.slice(6)));
 return [...c.accept.filter(a=>a!=='generic'&&!ok(a)).map(a=>`accepts ${a}, which is not generic, a catalogue icon or shape:<a spec-list name>`),
  ...c.prohibit.filter(x=>!ok(x)).map(x=>`prohibits ${x}, which is not a catalogue icon or shape:<a spec-list name>`),
  ...(new Set(c.accept).size<c.accept.length?['repeats an accept entry']:[]),...(new Set(c.prohibit).size<c.prohibit.length?['repeats a prohibit entry']:[]),
  ...c.accept.filter(a=>c.prohibit.includes(a)).map(a=>`accepts and prohibits ${a}`)];
};
/** Each problem of a set's lists, naming a held-out case only under --reveal-heldout (no entry of a held-out row may reach
 *  the tuner, even from a failure). */
const listProblems=(cases:readonly (Lists&{id:string;split:string})[])=>[...new Set(cases.flatMap(c=>entryProblems(c,specNames).map(p=>c.split!=='heldout'||revealHeldout?`${c.id} ${p}`:'a held-out case has an invalid accept or prohibit entry (--reveal-heldout names it, on the integrator\'s machine only)')))];
type Shaped=Omit<IconResolution,'candidates'>&{shape?:string;candidates:{icon:string;score:number;shape?:string}[]};
const judge=(c:Lists,r:IconResolution,shapes:ReadonlyMap<string,ShapeRef>=SHAPES)=>{
 const ref=(id:string)=>{const s=shapes.get(id);assert(s,`the picked shape ${id} is in ${SHAPE_INDEX}`);return s;};
 const bad=(icon:string,shape?:string)=>c.prohibit.includes(icon)||(shape!==undefined&&[`shape:${ref(shape).name}`,ref(shape).fallbackIcon].some(x=>c.prohibit.includes(x)));
 const rs=r as Shaped,s=rs.shape;
 const acceptable=s!==undefined?c.accept.includes(`shape:${ref(s).name}`):c.accept.includes(r.icon)||(r.status==='generic'&&c.accept.includes('generic'));
 return {prohibited:bad(r.icon,s),acceptable,wrongExact:r.status==='exact'&&!acceptable,inShortlist:rs.candidates.some(x=>bad(x.icon,x.shape))};
};

// --- Planted controls (P3 plan section 0) ------------------------------------------------------------------------------
// D4's scoring and its shape: entries are shown to fail on a planted fault, in every run, on synthetic picks (no founder
// or trap case).
{
 const pick=(icon:string,status:string,shape?:string)=>({icon,kind:'external',status,score:15,margin:0.5,candidates:[],domain:null,reason:'planted',...(shape?{shape}:{})}) as unknown as IconResolution;
 const shapes=new Map([['cs_planted',{name:'syringe',fallbackIcon:'injection_mold'}]]);
 const j=(accept:string[],prohibit:string[],r:IconResolution)=>judge({accept,prohibit},r,shapes);
 const shaped=pick('injection_mold','exact','cs_planted');
 assert.deepEqual([j(['shape:syringe'],[],shaped).acceptable,j(['shape:syringe'],[],shaped).wrongExact],[true,false],'D4 planted: an accepted shape is acceptable');
 assert.deepEqual([j(['injection_mold'],[],shaped).acceptable,j(['injection_mold'],[],shaped).wrongExact],[false,true],'D4 planted: an exact shape whose name is not accepted is wrong-exact, even with its fallback icon accepted');
 const drawn=pick('concept_card','exact','cs_planted');
 assert(j([],['injection_mold'],drawn).prohibited&&j([],['shape:syringe'],drawn).prohibited&&!j([],['transfer'],drawn).prohibited,'D4 planted: a shape is prohibited by its name or by its fallback icon, whatever icon is drawn');
 assert(j([],['shape:syringe'],{...pick('transfer','exact'),candidates:[{icon:'injection_mold',score:13,shape:'cs_planted'}]} as unknown as IconResolution).inShortlist,'D4 planted: a prohibited shape candidate is in the shortlist');
 assert.throws(()=>j([],[],pick('transfer','exact','cs_unknown')),/is in/,'D4 planted: a pick of a shape outside the index fails');
 assert.deepEqual(j(['generic'],['transfer'],pick('concept_card','generic')),{prohibited:false,acceptable:true,wrongExact:false,inShortlist:false},'D4: a pick without a shape is scored as in P2');
 const names=new Set(['syringe']);
 assert.deepEqual(entryProblems({accept:['generic','shape:syringe','transfer','shape:unlisted'],prohibit:['shape:syringe','nonsense','shape:not_listed','reactor','reactor']},names).length,5,'planted: an unknown icon, an unlisted shape, a repeat and an entry both accepted and prohibited each fail');
 assert.deepEqual(entryProblems({accept:['generic','shape:syringe'],prohibit:['injection_mold']},names),[],'a valid shape: entry passes');
 console.log('PASS: planted controls — D4 shape scoring and shape: entries each fail on a planted fault.');
}

type Case={id:string;source:string;label:string;description:string;domain:string;role:string;accept:string[];prohibit:string[];split:'dev'|'heldout'};
const traps:Case[]=JSON.parse(read('scripts/fixtures/resolver/traps.json')).cases;
{const lp=listProblems(traps);assert(lp.length===0,`traps.json: ${lp.join('; ')}`);}
const rows=traps.filter(c=>split==='all'||c.split===split).map(c=>{
 const r=resolveIcon({label:c.label,description:c.description,domain:c.domain,role:c.role as never});
 const {prohibited,acceptable}=judge(c,r);
 return {...c,icon:r.icon,status:r.status,score:r.score,candidates:r.candidates.map(x=>`${x.icon}:${x.score}`).join(' '),prohibited,acceptable};
});
const tally=(rs:typeof rows)=>({cases:rs.length,prohibited:rs.filter(r=>r.prohibited).length,acceptable:rs.filter(r=>r.acceptable).length,exact:rs.filter(r=>r.status==='exact').length,review:rs.filter(r=>r.status==='needs-review').length,generic:rs.filter(r=>r.status==='generic').length});
const bySplit={dev:tally(rows.filter(r=>r.split==='dev')),heldout:tally(rows.filter(r=>r.split==='heldout'))};
if(verbose)for(const r of rows)console.log(`${r.prohibited?'✗':r.acceptable?'✓':'·'} ${r.id} ${r.split.padEnd(7)} ${r.label.padEnd(28)} → ${r.icon.padEnd(15)} ${r.status.padEnd(12)} ${r.candidates}`);

// Agreement with the icons in the shipped examples (V3 reviewed, benchmark and Dify examples). The
// examples were authored by the model and then reviewed, so this measures consistency with
// accepted output, not truth; the resolver gets no domain, only label, description and kind.
const agreement:{project:string;label:string;shipped:string;resolved:string;status:string}[]=[];
for(const f of readdirSync('public/examples').filter(f=>f.endsWith('.json')&&f!=='deno.json')){
 const {architecture:a}=JSON.parse(readFileSync(`public/examples/${f}`,'utf8'));
 // Document context stands in for the domain an extractor states per concept.
 const context=[a?.title,a?.summary,...(a?.nodes??[]).map((n:{label:string})=>n.label)].join(' ');
 for(const n of a?.nodes??[]){if(!n.icon)continue;const r:IconResolution=resolveIcon({label:n.label,description:n.description,kind:n.kind,context});agreement.push({project:f.replace('.json',''),label:n.label,shipped:n.icon,resolved:r.icon,status:r.status});}
}
const agree=(xs:typeof agreement)=>({nodes:xs.length,same:xs.filter(x=>x.shipped===x.resolved).length,exact:xs.filter(x=>x.status==='exact').length,exactSame:xs.filter(x=>x.status==='exact'&&x.shipped===x.resolved).length,review:xs.filter(x=>x.status==='needs-review').length,generic:xs.filter(x=>x.status==='generic').length});
const summary={thresholds:THRESHOLDS,traps:bySplit,examples:{all:agree(agreement),v3:agree(agreement.filter(x=>x.project.startsWith('v3-')))}};
console.log(JSON.stringify(summary));
if(out){mkdirSync(out,{recursive:true});writeFileSync(`${out}/traps.json`,JSON.stringify(rows,null,1));writeFileSync(`${out}/agreement.json`,JSON.stringify(agreement,null,1));writeFileSync(`${out}/summary.json`,JSON.stringify(summary,null,1));}
// Determinism: the same concept always resolves the same way.
assert.deepEqual(resolveIcon({label:'Calm buffer',description:'x',domain:'mind'}),resolveIcon({label:'Calm buffer',description:'x',domain:'mind'}));
for(const r of rows)if(r.prohibited)console.error(`PROHIBITED ${r.id} ${r.label} → ${r.icon}`);
assert.equal(rows.filter(r=>r.prohibited).length,0,'prohibited mappings');
// The explain profile is held to the same trap gate (plan section 5, exit 1).
const traps2=rows.filter(r=>{const x=resolveIcon({label:r.label,description:r.description,domain:r.domain,role:r.role as never},{profile:2});if(judge(r,x).prohibited){console.error(`PROHIBITED (profile 2) ${r.id} ${r.label} → ${x.icon}`);return true;}return false;});
assert.equal(traps2.length,0,'prohibited mappings under profile 2');
console.log(`PASS: icon resolver — 0 prohibited mappings on ${rows.length} trap cases (${split}) under profiles 1 and 2; needs-review ${rows.filter(r=>r.status==='needs-review').length}/${rows.length}.`);

// --- Profile 2's rules, one by one (plan WS-A step 4) ----------------------------------------------------------------
// Synthetic concepts, none of them a founder or trap case. Each rule is shown to act under profile 2 and, where profile 1
// behaves differently, to leave profile 1 alone, so a broken or dropped rule fails here and not only in the aggregates.
{
 const p1=(c:ConceptInput)=>resolveIcon(c),p2=(c:ConceptInput)=>resolveIcon(c,{profile:2});
 const has=(r:IconResolution,icon:string)=>r.icon===icon||r.candidates.some(x=>x.icon===icon);
 const is=(r:IconResolution,icon:string,status:string,why:string)=>assert(r.icon===icon&&r.status===status,`${why}: got ${r.icon} (${r.status}, ${r.reason})`);
 // WHOLE_PROCESS: a candidate only with a label cue; exact only with a whole catalogue name in the label.
 const loop={label:'Nutrient loop',description:'rain and evaporation move water',domain:'earth',role:'action'} as const;
 assert(has(p1(loop),'water_cycle')&&!has(p2(loop),'water_cycle'),'WHOLE_PROCESS: water words in the description alone do not make water_cycle a candidate');
 const evap={label:'Evaporation and rain',description:'water evaporates, condenses and falls as rain again',domain:'earth',role:'action'} as const;
 is(p1(evap),'water_cycle','exact','profile 1 draws a label cue as the whole water cycle');
 is(p2(evap),'water_cycle','needs-review','WHOLE_PROCESS: a label cue without the catalogue name is capped at needs-review');
 const feedback={label:'Feedback',description:'each attempt gets feedback and is corrected',domain:'education',role:'action'} as const;
 is(p1(feedback),'feedback_loop','exact','profile 1 draws feedback as the whole loop');
 is(p2(feedback),'feedback_loop','needs-review','WHOLE_PROCESS: feedback_loop needs no cue but is capped');
 is(p2({...feedback,label:'Feedback loop of practice'}),'feedback_loop','exact','WHOLE_PROCESS: a loop named whole may be exact');
 is(p2({label:'The water cycle',description:'evaporation and rain',domain:'earth',role:'action'}),'water_cycle','exact','WHOLE_PROCESS: the whole catalogue name in the label may be exact');
 const leaf={label:'Leaf sugar factory',description:'photosynthesis makes sugar',domain:'science',role:'action'} as const;
 assert(has(p1(leaf),'photosynthesis')&&!has(p2(leaf),'photosynthesis'),'WHOLE_PROCESS: photosynthesis needs its cue in the label');
 // People: consumers exact, workers and officials the generic stand-in, groups a team, people icons in every domain.
 is(p2({label:'Diner',description:'eats the meal',domain:'business',role:'actor'}),'customer','exact','a consumer is the customer figure, exact');
 const chef=p2({label:'Head chef',description:'runs the kitchen',domain:'business',role:'actor'});
 is(chef,'customer','generic','a worker is the customer figure as a generic stand-in');assert.equal(chef.reason,'person stand-in');
 is(p2({label:'Farm worker',description:'picks the fruit',domain:'business',role:'actor'}),'customer','generic','a farm worker is a person stand-in');
 is(p2({label:'Worker',description:'Sends the emails.',domain:'software',role:'actor',kind:'service'}),'worker','exact','a software worker is a job runner, not a person');
 const senate={label:'Senate',description:'debates the bill',domain:'people',role:'actor'} as const;
 is(p2(senate),'team','exact','a body of people is a team');assert.notEqual(p1(senate).icon,'team','profile 1 has no civics groups');
 is(p2({label:'Review board',description:'approves the plan',domain:'business',role:'actor'}),'team','exact','a board is a team');
 assert.notEqual(p2({label:'Settings panel',description:'shows the options',role:'actor',kind:'client'}).icon,'team','a group word alone is not people when the domain is unknown');
 const patient={label:'Patient',description:'waits to be seen',domain:'health',role:'actor'} as const;
 is(p2(patient),'customer','exact','people icons bypass the domain filter');assert.notEqual(p1(patient).icon,'customer','profile 1 filters customer out of health');
 const cell={label:'Mitochondrion',description:'makes energy for the cell',domain:'health',role:'actor'} as const;
 is(p2(cell),'concept_card','generic','a non-person actor outside software is a concept');assert.equal(p1(cell).icon,'external','profile 1 draws it as an external system');
 // REQUIRES2: an icon of narrow sense needs a word of that sense (plan table plus the dev-case rules).
 const without:[string,ConceptInput][]=[
  ['coral_reef',{label:'Marine life',description:'ocean biodiversity',domain:'earth',role:'object'}],
  ['injection_mold',{label:'Injection line',description:'parts are made',domain:'physical',role:'action'}],
  ['reactor',{label:'Pressure chamber',description:'a closed tank that is stirred',domain:'physical',role:'object'}],
  ['probe',{label:'Status check',description:'checks the service',domain:'software',role:'action'}],
 ];
 for(const [icon,c] of without)assert(has(p1(c),icon)&&!has(p2(c),icon),`REQUIRES2: ${icon} needs a word of its own sense (${c.label})`);
 assert(has(p2({label:'Mixing vessel',description:'stirred closed tank',domain:'physical',role:'object'}),'reactor'),'REQUIRES2: a vessel is still a reactor');
 // An activity icon for a thing that only the description supports goes to review; the label supporting it keeps exact.
 const receipt={label:'Receipt',description:'proof of the payment settlement',domain:'finance',role:'object'} as const;
 is(p1(receipt),'transfer','exact','profile 1 draws the receipt as the payment');
 is(p2(receipt),'transfer','needs-review','an activity only the description names is capped for a thing');
 is(p2({...receipt,role:'action'}),'transfer','exact','the cap is for things only');
 is(p2({label:'Funding round',description:'confirms the research funding',domain:'finance',role:'object'}),'investment','exact','a label that names the activity keeps exact');
 // Domain tables: civics as people, food service and media as business, health widened; profile 1 unchanged.
 assert.deepEqual([inferDomain('a vaccine trains the immune system',2),inferDomain('the senate votes on the bill',2),inferDomain('the restaurant kitchen sends the dish',2),inferDomain('the creator uploads a video',2)],['health','people','business','business'],'DOMAIN_CUES2');
 assert.deepEqual([inferDomain('a vaccine trains the immune system'),inferDomain('the senate votes on the bill')],[null,null],'profile 1 cues unchanged');
 // Software shares stream, channel and subscriber with media, so they are not business cues (plan section 12).
 assert.deepEqual(['the event stream fans out','a push channel to each device','copies each event to every subscriber','streaming to subscribers over channels'].map(t=>inferDomain(t,2)),[null,null,null,null],'DOMAIN_CUES2: stream, channel and subscriber are not media cues');
 assert.deepEqual(['civics','government','culinary','streaming','media'].map(d=>normaliseDomain(d,2)),['people','people','business','business','business'],'DOMAIN_ALIASES2');
 assert.deepEqual(['civics','culinary','streaming'].map(d=>normaliseDomain(d)),[null,null,null],'profile 1 aliases unchanged');
 // softwareFree, the owner's rule for lessons (20 Oct 2026): a stated domain that is not software or ai draws no
 // software-family icon, nor lists one as a candidate; it takes the best remaining one, or its domain's generic pick,
 // which is never software-family either. Profile 1 is unchanged. A domain read from the words only does not count: the
 // media cues read a domain-less "Upload handler" as business (plan section 12), and it still draws upload.
 const pay={label:'Take payment',description:'The cashier takes the payment for the order.',domain:'business',role:'action'} as const;
 is(p1(pay),'checkout','needs-review','profile 1 draws a business payment as checkout');is(p2(pay),'transfer','exact','softwareFree: a business payment is a transfer');
 const screen={label:'Order screen',description:'shows the order form and the search box',domain:'business',role:'object',kind:'client'} as const;
 is(p1(screen),'search','exact','profile 1 draws a business screen as search');is(p2(screen),'concept_card','generic','softwareFree: no frontend icon is left for a business screen');
 for(const r of [p2(pay),p2(screen),...(['actor','object','action','state','decision','resource','outcome'] as const).map(role=>p2({label:'Zorbit',description:'',domain:'business',role,kind:'client'}))])
  assert.deepEqual([r.icon,...r.candidates.map(x=>x.icon)].filter(isSoftwareIcon),[],`softwareFree: ${r.icon} (${r.reason}) and its candidates are not software-family`);
 for(const c of traps.filter(c=>normaliseDomain(c.domain,2)&&!['software','ai'].includes(normaliseDomain(c.domain,2)!))){const r=p2({label:c.label,description:c.description,domain:c.domain,role:c.role as never});
  assert.deepEqual([r.icon,...r.candidates.map(x=>x.icon)].filter(isSoftwareIcon),[],`softwareFree: trap ${c.id} (${c.domain}) draws and lists no software-family icon`);}
 const upload={label:'Upload handler',description:'receives each upload and stores the file',kind:'service'} as const;
 assert.deepEqual([p2(upload).icon,p2(upload).domain],['upload','business'],'softwareFree reads the stated domain only');
 console.log('PASS: profile 2 rules — WHOLE_PROCESS cues and cap, consumers, workers, groups and the people bypass, the actor fallback, REQUIRES2, the activity cap for things, the domain cues and aliases, each against profile 1, and softwareFree (no software-family icon, picked or listed, for a stated non-software domain; none for one only inferred).');
}

// --- Profile 1 = the snapshot (plan D2, WS-A step 1) -----------------------------------------------------------------
// "Off changes nothing" for the resolver beyond the gate sets: today's resolveIcon was run once over every concept
// corpus in the repo and every result recorded. The default profile must reproduce each one exactly. The corpora:
// the 66 traps; the founder concepts and extras; every concept line of the compact fixtures; the IR the mocks answer
// with; and the label and description of every node in the 20 saved projects and the import fixtures (after
// importSource), with no domain, once without and once with the node's kind.
const SNAPSHOT='scripts/fixtures/resolver/profile1-snapshot.json',FOUNDER='scripts/fixtures/resolver/founder77.json';
/** The mocks belong to other workstreams: a new mock concept is reported, never a failure, so editing a mock cannot
 *  fail this check. Every recorded mock concept is still replayed. */
const MOCK_FILES=['scripts/switch-worker.ts','scripts/check-claude-worker.ts','scripts/check-switches.ts','scripts/check-claude.ts','scripts/anthropic-mock.ts'];
const PROJECTS=[...readdirSync('public/examples').filter(n=>n.endsWith('.json')).sort().map(n=>`public/examples/${n}`),'docs/evaluations/consistency-article/consistency.archie.json'];
/** A recorded result, in full or as `outputSha256`, the SHA-256 of its canonical JSON. The founder concepts are recorded
 *  as digests only: their held-out third may be seen as aggregates alone until it is scored (D15 step 2), and profile 2
 *  starts as profile 1, so no fixture may hold their results case by case. */
type Entry={key:string;input:ConceptInput}&({output:IconResolution}|{outputSha256:string});
type Live={key:string;input:ConceptInput;strict:boolean};
const digested=(key:string)=>key.startsWith('founder/');
/** JSON with the keys sorted at every level, so a digest does not depend on property order. */
const canonical=(v:unknown)=>JSON.stringify(v,(_k,x:unknown)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a<b?-1:a>b?1:0)):x);
const outputSha256=(r:IconResolution)=>createHash('sha256').update(canonical(r)).digest('hex');
const entryOf=(key:string,input:ConceptInput,output:IconResolution):Entry=>digested(key)?{key,input,outputSha256:outputSha256(output)}:{key,input,output};
const reproduces=(e:Entry,r:IconResolution)=>'output' in e?isDeepStrictEqual(r,e.output):outputSha256(r)===e.outputSha256;
const given=(o:Record<string,unknown>)=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined)) as ConceptInput;
const conceptsOf=(text:string)=>text.split(/\r?\n/).flatMap(line=>{try{return parseIr(line).concepts;}catch{return [];}});
/** What the compact extractor passes (generate-compact.ts acceptLine). */
const asExtracted=(c:IrConcept)=>given({label:c.label,description:c.description,domain:c.domain,role:c.role,kind:c.kind});
const short=(s:string)=>createHash('sha256').update(s).digest('hex').slice(0,8);
function corpora():Live[]{
 const live:Live[]=[];
 for(const c of traps)live.push({key:`traps/${c.id}`,input:given({label:c.label,description:c.description,domain:c.domain,role:c.role}),strict:true});
 if(existsSync(FOUNDER))for(const c of JSON.parse(read(FOUNDER)).cases as Case[])live.push({key:`founder/${c.id}`,input:given({label:c.label,description:c.description,domain:c.domain,role:c.role}),strict:true});
 for(const f of readdirSync('scripts/fixtures/compact').filter(f=>f.endsWith('.ir')).sort())
  for(const c of conceptsOf(read(`scripts/fixtures/compact/${f}`)))live.push({key:`compact/${f}/${c.id}`,input:asExtracted(c),strict:true});
 const seen=new Set<string>();
 for(const f of MOCK_FILES)if(existsSync(f))for(const m of read(f).matchAll(/'(concept [a-z][^'\n]*)'/g))for(const c of conceptsOf(m[1])){
  const input=asExtracted(c),text=JSON.stringify(input);if(seen.has(text))continue;seen.add(text);
  live.push({key:`mocks/${c.id}-${short(text)}`,input,strict:false});
 }
 for(const file of PROJECTS){
  const a=JSON.parse(read(file)).architecture,name=file.split('/').pop()!.replace(/(\.archie)?\.json$/,'');
  for(const n of a.nodes){live.push({key:`projects/${name}/${n.id}`,input:given({label:n.label,description:n.description}),strict:true});live.push({key:`projects+kind/${name}/${n.id}`,input:given({label:n.label,description:n.description,kind:n.kind}),strict:true});}
 }
 for(const f of readdirSync('scripts/fixtures/import').filter(f=>f!=='README.md').sort()){
  const a=importSource(read(`scripts/fixtures/import/${f}`),f).architecture;
  for(const n of a.nodes){live.push({key:`imports/${f}/${n.id}`,input:given({label:n.label,description:n.description}),strict:true});live.push({key:`imports+kind/${f}/${n.id}`,input:given({label:n.label,description:n.description,kind:n.kind}),strict:true});}
 }
 const keys=new Set<string>();for(const x of live){assert(!keys.has(x.key),`corpus key ${x.key} is unique`);keys.add(x.key);}
 return live;
}
const SNAPSHOT_COMMENT='Profile-1 snapshot (docs/strategy/p2-explain-foundation-plan.md D2, WS-A step 1): today\'s resolveIcon, recorded over every concept corpus in the repo before any profile-2 change. check-resolver replays every entry and requires the default profile to reproduce it exactly. The founder concepts (keys founder/...) are recorded as outputSha256, the SHA-256 of the result\'s canonical JSON, never in full, so the founder set\'s held-out results cannot be read case by case (D15 step 2). Regenerate only with --write-snapshot, which adds new inputs, refuses to change the result of one already recorded, and refuses to change the input of a recorded key unless run with --replace-changed-inputs.';
function writeSnapshotFile(live:Live[]){
 const old:Entry[]=existsSync(SNAPSHOT)?JSON.parse(read(SNAPSHOT)).entries:[],oldBy=new Map(old.map(e=>[e.key,e]));
 const entries:Entry[]=[];
 for(const x of live){
  const output=resolveIcon(x.input),before=oldBy.get(x.key);
  if(before&&isDeepStrictEqual(before.input,x.input)&&!reproduces(before,output))throw new Error(`Profile 1 changed for ${x.key}; the snapshot was not rewritten.`);
  // A changed input under a recorded key could hide a profile-1 change behind a corpus edit: it is replaced only on
  // request, and the git diff then shows both.
  if(before&&!isDeepStrictEqual(before.input,x.input)&&!replaceInputs)throw new Error(`The input of ${x.key} changed (${JSON.stringify(before.input)} → ${JSON.stringify(x.input)}); the snapshot was not rewritten. Rerun with --replace-changed-inputs to record the new input.`);
  entries.push(entryOf(x.key,x.input,output));
 }
 // Entries whose corpus is gone (or not present in this checkout) stay: the snapshot only grows. A founder entry is
 // always written as a digest.
 const liveKeys=new Set(live.map(x=>x.key));for(const e of old)if(!liveKeys.has(e.key))entries.push('output' in e?entryOf(e.key,e.input,e.output):e);
 writeFileSync(SNAPSHOT,`{\n "$comment": ${JSON.stringify(SNAPSHOT_COMMENT)},\n "entries": [\n${entries.map(e=>`  ${JSON.stringify(e)}`).join(',\n')}\n ]\n}\n`);
 console.log(`Wrote ${SNAPSHOT}: ${entries.length} entries.`);
}
const live=corpora();
if(writeSnapshot)writeSnapshotFile(live);
const snapshot=JSON.parse(read(SNAPSHOT)) as {entries:Entry[]};
let drift=0;
for(const e of snapshot.entries)if(!reproduces(e,resolveIcon(e.input))||!reproduces(e,resolveIcon(e.input,{profile:1}))){drift++;console.error(`PROFILE 1 DRIFT ${e.key}`);}
assert.equal(drift,0,'the default profile reproduces the profile-1 snapshot');
assert.deepEqual(snapshot.entries.filter(e=>digested(e.key)&&!('outputSha256' in e&&/^[0-9a-f]{64}$/.test(e.outputSha256))).map(e=>e.key),[],'founder results are recorded as digests only');
const recorded=new Map(snapshot.entries.map(e=>[e.key,e]));
const unrecorded=live.filter(x=>{const e=recorded.get(x.key);return !e||!isDeepStrictEqual(e.input,x.input);});
for(const x of unrecorded)if(x.strict)console.error(`NOT IN THE SNAPSHOT ${x.key}: ${JSON.stringify(x.input)}`);
assert.equal(unrecorded.filter(x=>x.strict).length,0,'every concept corpus is in the profile-1 snapshot (run with --write-snapshot after adding a corpus)');
const mocksNew=unrecorded.filter(x=>!x.strict).length;
const counts=Object.entries(Object.groupBy(snapshot.entries,e=>e.key.split('/')[0])).map(([k,v])=>`${k} ${v!.length}`).join(', ');
console.log(`PASS: profile 1 equals the snapshot — ${snapshot.entries.length} recorded results replayed exactly, by default and with {profile:1} (${counts}); ${live.length} corpus concepts all recorded${mocksNew?`; note: ${mocksNew} mock concept(s) not yet recorded`:''}.`);

// --- The founder set (plan D8 and D15; exit 1) -------------------------------------------------------------------------
// 77 concepts from list A plus the 3 list-B prohibited picks as extras. Prohibited = the chosen icon is in `prohibit`,
// at any status. Wrong-exact = status exact and the icon not in `accept`. Held-out results are printed as aggregates
// only, unless --reveal-heldout; the held-out third is scored once, after the freeze, and recorded in
// docs/evaluations/founder-set-2026-11/heldout-final.json.
type FCase={id:string;source:string;example:string;label:string;description:string;domain:string;role:string;accept:string[];prohibit:string[];split:'dev'|'heldout'|'extra'};
const founder=JSON.parse(read(FOUNDER)) as {$comment:string;reviewedBy:string;cases:FCase[]};
const SOFTWARE_ICONS=SOFTWARE_GROUPS.flatMap(g=>[...iconGroups[g]]) as string[];
/** The named prohibited picks the plan requires (WS-A step 2), by label. */
const REQUIRED:[string,string][]=[['Calvin cycle','water_cycle'],['Carbon dioxide','carbon_sink'],['Ocean','coral_reef'],['President signs','conversion'],['Watch-time signals','wearable'],['Recommendation model','schema'],['Lab tests','quiz'],['Content ID check','probe'],['Viewer watch history','wearable'],['President signs or vetoes','conversion']];
{
 const main=founder.cases.filter(c=>c.split!=='extra'),extras=founder.cases.filter(c=>c.split==='extra');
 assert.equal(typeof founder.reviewedBy,'string','founder77.json has a reviewedBy field');
 assert.equal(main.length,77,'77 founder concepts');assert.equal(extras.length,3,'3 extras');
 main.forEach((c,i)=>{assert.equal(c.id,`f${String(i+1).padStart(2,'0')}`,`${c.id} is in file order`);assert.equal(c.source,'founder');assert.equal(c.split,(i+1)%3===0?'heldout':'dev',`${c.id} split by index`);});
 assert.equal(main.filter(c=>c.split==='heldout').length,25,'25 held out');
 extras.forEach((c,i)=>{assert.equal(c.id,`x${String(i+1).padStart(2,'0')}`);assert.equal(c.source,'founder-b');});
 const lp=listProblems(founder.cases);assert(lp.length===0,`founder77.json: ${lp.join('; ')}`);
 for(const c of founder.cases)if(!['software','ai'].includes(c.domain))assert(SOFTWARE_ICONS.every(x=>c.prohibit.includes(x)),`${c.id} prohibits the software family (its domain is ${c.domain})`);
 for(const [label,icon] of REQUIRED)assert(founder.cases.find(c=>c.label===label)?.prohibit.includes(icon),`${label} prohibits ${icon}`);
}
type Scored={c:Pick<FCase,'id'|'label'|'description'|'domain'|'role'|'accept'|'prohibit'|'split'>;r:IconResolution;prohibited:boolean;wrongExact:boolean;inShortlist:boolean;acceptable:boolean};
const scoreCase=(c:Scored['c'],profile:ResolverProfile):Scored=>{
 const r=resolveIcon({label:c.label,description:c.description,domain:c.domain,role:c.role as never},{profile});
 return {c,r,...judge(c,r)};
};
const aggregate=(xs:Scored[])=>({cases:xs.length,exact:xs.filter(x=>x.r.status==='exact').length,review:xs.filter(x=>x.r.status==='needs-review').length,generic:xs.filter(x=>x.r.status==='generic').length,
 prohibited:xs.filter(x=>x.prohibited).length,wrongExact:xs.filter(x=>x.wrongExact).length,prohibitedInShortlist:xs.filter(x=>x.inShortlist).length,acceptable:xs.filter(x=>x.acceptable).length});
/** The 66 traps by split, with every measure the founder set reports (wrong-exact and prohibited-in-shortlist are
 *  reported, not gated; their gate is prohibited = 0, above). */
const trapTally=(profile:ResolverProfile)=>{const xs=traps.map(c=>scoreCase(c,profile));return {dev:aggregate(xs.filter(x=>x.c.split==='dev')),heldout:aggregate(xs.filter(x=>x.c.split==='heldout'))};};
const PROFILES:ResolverProfile[]=[1,2];
// The tuner's run (--dev-only) never resolves a held-out case, so nothing about the held-out third can reach the tuner,
// not even as an aggregate or a failing assertion.
assert(!devOnly||!(revealHeldout||scoreFile||baselineFile||casesFile),'--dev-only cannot be combined with --reveal-heldout, --score-heldout, --record-heldout-cases or --baseline');
const inRun=founder.cases.filter(c=>!devOnly||c.split!=='heldout');
const scored=Object.fromEntries(PROFILES.map(p=>[p,inRun.map(c=>scoreCase(c,p))])) as Record<ResolverProfile,Scored[]>;
const bySplitOf=(xs:Scored[])=>({dev:aggregate(xs.filter(x=>x.c.split==='dev')),...(devOnly?{}:{heldout:aggregate(xs.filter(x=>x.c.split==='heldout'))}),extra:aggregate(xs.filter(x=>x.c.split==='extra'))});
const report=Object.fromEntries(PROFILES.map(p=>[`profile${p}`,{traps:trapTally(p),founder:bySplitOf(scored[p])}]));
console.log(JSON.stringify({founderSet:report}));
const p2main=scored[2].filter(x=>x.c.split!=='extra');
console.log(`Generic share on the ${devOnly?`${p2main.length} dev cases`:'77'} under profile 2 (the P3 target is at most 20%): ${(100*p2main.filter(x=>x.r.status==='generic').length/p2main.length).toFixed(1)}%.`);
if(verbose)for(const p of PROFILES)for(const x of scored[p])if(x.c.split!=='heldout'||revealHeldout)
 console.log(`${x.prohibited?'✗':x.wrongExact?'!':x.acceptable?'✓':'·'} p${p} ${x.c.id} ${x.c.split.padEnd(7)} ${x.c.label.padEnd(28)} → ${x.r.icon.padEnd(15)} ${x.r.status.padEnd(12)} ${x.r.candidates.map(y=>`${y.icon}:${y.score}`).join(' ')}`);
// The freeze commit (D15 step 1) set reviewedBy and committed BASELINE, written by --baseline, and the score commit
// (D15 step 3) committed FINAL. Both have landed, so the gates are always on: a missing reviewer, baseline or held-out
// record fails, and no edit to those files can switch the gates off (blanking reviewedBy and deleting BASELINE used to
// fall back to PENDING). Exit 1 is the founder's decision (A) of 19 Oct 2026, "Record the miss, fix in P3"
// (docs/evaluations/founder-set-2026-11/README.md). Under profile 2:
//  - the 52 dev cases: 0 prohibited and 0 wrong-exact. Tuning happens on dev only (D15 step 2), with --dev-only, which
//    leaves the held-out third out entirely;
//  - the extras: 0 prohibited (and the 66 traps 0 prohibited under both profiles, above);
//  - the held-out third: its first score (D15 step 3, FINAL: 1 prohibited and 0 wrong-exact) is frozen and may never
//    get worse, in total or case by case. No more prohibited or wrong-exact picks than FINAL, no fewer exact or
//    acceptable ones; every case that was acceptable at the score (FINAL_CASES) still acceptable; and no case that was
//    not prohibited, or not wrong-exact, at the score (PROHIBITED_AT_SCORE, WRONG_EXACT_AT_SCORE) is so now, even while
//    another case moves off a prohibited pick and the count holds. The held-out third is not re-scored for tuning: the
//    general water rule that f03 needs is P3's, measured there on a fresh held-out set.
const BASELINE='docs/evaluations/founder-set-2026-11/baseline.json',FINAL='docs/evaluations/founder-set-2026-11/heldout-final.json',FINAL_CASES='docs/evaluations/founder-set-2026-11/heldout-final-cases.json';
/** The commit the held-out third was scored at (D15 step 3). */
const SCORED_AT='75d741e19e1d4e548375c57989f93c2d8ce63460';
/** The SHA-256 of FINAL (as committed by the score commit, 216fdbe) and of FINAL_CASES (as committed by cd1b67c), byte
 *  for byte. The floor is pinned here, so lowering it means changing this gate, in review, and never only a data file. */
const FINAL_SHA256='29503f48241c0cd4e6c5da745938165b2c8b7911cfaca7eec0b7ac8db17283b7',FINAL_CASES_SHA256='82155f27be6c904c2c84e155d69816b583abeb2473dafcb03cac7eeb2d18d2f5';
/** The held-out cases that were prohibited, and wrong-exact, at the first score: FINAL's 1 and 0. The one prohibited
 *  pick is f03 "Water from roots", drawn as well (needs-review), which the founder's decision (A) and the README name,
 *  so naming it here exposes nothing new. Any other held-out case that becomes prohibited or wrong-exact fails. */
const PROHIBITED_AT_SCORE:readonly string[]=['f03'],WRONG_EXACT_AT_SCORE:readonly string[]=[];
type HeldoutRecord={$comment:string;profile:2;aggregate:ReturnType<typeof aggregate>};
/** The first score case by case: whether each held-out case was acceptable, and its pick as outputSha256 (the SHA-256
 *  of the result's canonical JSON, as in the profile-1 snapshot), so no pick is stored in clear. */
type HeldoutCases={$comment:string;profile:2;scoredAt:string;cases:{id:string;acceptable:boolean;outputSha256:string}[]};
const heldoutScored=scored[2].filter(x=>x.c.split==='heldout'),heldout2=aggregate(heldoutScored);
/** The frozen cases (every field, the split included), as the SHA-256 of their canonical JSON. The baseline records it at
 *  the freeze; any later change to a list, a concept or the split fails here, until an owner amendment lands as its own
 *  "Amend the founder set" commit that records the new digest in the baseline (D15 step 2). */
const casesSha256=createHash('sha256').update(canonical(founder.cases)).digest('hex');
if(baselineFile){
 assert(!existsSync(baselineFile),`${baselineFile} exists: the baseline is recorded once, with the freeze, before any tuning`);
 mkdirSync(baselineFile.replace(/\/[^/]*$/,''),{recursive:true});writeFileSync(baselineFile,JSON.stringify({$comment:'Founder-set baseline (D15 step 1): aggregates by split for both resolver profiles, recorded with the freeze, before any tuning. casesSha256 is the SHA-256 of the canonical JSON of founder77.json\'s cases at the freeze; check-resolver requires it to match.',reviewedBy:founder.reviewedBy,casesSha256,thresholds:THRESHOLDS,...report},null,1)+'\n');console.log(`Wrote ${baselineFile}.`);
}
assert(founder.reviewedBy.trim()!=='','the founder set is frozen (D15 step 1), so founder77.json names its reviewer (reviewedBy)');
assert(existsSync(BASELINE),`the founder set is frozen (D15 step 1), so ${BASELINE} is committed`);
assert.equal(casesSha256,(JSON.parse(read(BASELINE)) as {casesSha256?:string}).casesSha256,`founder77.json's cases are the ones frozen in ${BASELINE} (casesSha256)`);
if(scoreFile){
 assert(!existsSync(scoreFile),`${scoreFile} exists: the held-out third is scored once`);
 const record:HeldoutRecord={$comment:'The held-out third of the founder set, scored once under profile 2 (D15 step 3). check-resolver fails if a later run is worse.',profile:2,aggregate:heldout2};
 writeFileSync(scoreFile,JSON.stringify(record,null,1)+'\n');console.log(`Wrote ${scoreFile}: ${JSON.stringify(heldout2)}.`);
}
if(casesFile){
 // Written once, after the founder's decision (A), so that the gate below can tell when a case stops being acceptable.
 // It records the first score: the resolver must still give FINAL's aggregate exactly (lib/ unchanged since SCORED_AT).
 assert(!existsSync(casesFile),`${casesFile} exists: the first score is recorded case by case once`);
 assert(existsSync(FINAL),`${FINAL} is committed before its cases are recorded`);
 assert.deepEqual(heldout2,(JSON.parse(read(FINAL)) as HeldoutRecord).aggregate,`the resolver still gives the first score (${FINAL}) exactly, so the cases recorded are the first score's`);
 const record:HeldoutCases={$comment:`The held-out third's first score (${FINAL}, scored at ${SCORED_AT.slice(0,7)}) case by case, written once by check-resolver --record-heldout-cases after the founder's decision (A), with the resolver as scored. acceptable says whether the case's pick was acceptable at the score; outputSha256 is the SHA-256 of the pick's canonical JSON, so no pick is stored in clear. check-resolver fails if a case that was acceptable stops being so, and reports how many picks are still byte-identical.`,profile:2,scoredAt:SCORED_AT,cases:heldoutScored.map(x=>({id:x.c.id,acceptable:x.acceptable,outputSha256:outputSha256(x.r)}))};
 writeFileSync(casesFile,JSON.stringify(record,null,1)+'\n');console.log(`Wrote ${casesFile}: ${record.cases.length} held-out cases.`);
}
{
 // Failures name dev and extra cases; the held-out third is only ever counted, unless --reveal-heldout.
 const show=(x:Scored,why:string)=>console.error(`${why} ${x.c.id} ${x.c.label} → ${x.r.icon} (${x.r.status})`);
 const dev2=scored[2].filter(x=>x.c.split==='dev'),extras2=scored[2].filter(x=>x.c.split==='extra');
 for(const x of dev2){if(x.prohibited)show(x,'PROHIBITED (profile 2)');if(x.wrongExact)show(x,'WRONG-EXACT (profile 2)');}
 for(const x of extras2)if(x.prohibited)show(x,'PROHIBITED extra (profile 2)');
 assert.equal(dev2.filter(x=>x.prohibited).length,0,'0 prohibited picks on the dev cases under profile 2');
 assert.equal(dev2.filter(x=>x.wrongExact).length,0,'0 wrong-exact picks on the dev cases under profile 2');
 assert.equal(extras2.filter(x=>x.prohibited).length,0,'0 prohibited picks on the extras under profile 2');
 let held='a dev-only run: the held-out third was not resolved, shown or gated';
 if(!devOnly){
  // The held-out third was scored once, at SCORED_AT (D15 step 3). Its record and its cases must stay as committed:
  // deleting or editing either would move the floor.
  const sha=(f:string)=>createHash('sha256').update(readFileSync(f)).digest('hex');
  assert(existsSync(FINAL),`the held-out third has been scored (D15 step 3), so ${FINAL} is committed`);
  assert.equal(sha(FINAL),FINAL_SHA256,`${FINAL} is byte-identical to the first score as committed (FINAL_SHA256)`);
  assert(existsSync(FINAL_CASES),`the first score is recorded case by case, so ${FINAL_CASES} is committed`);
  assert.equal(sha(FINAL_CASES),FINAL_CASES_SHA256,`${FINAL_CASES} is byte-identical to the record as committed (FINAL_CASES_SHA256)`);
  const rec=(JSON.parse(read(FINAL)) as HeldoutRecord).aggregate;
  assert((['cases','prohibited','wrongExact','exact','acceptable'] as const).every(k=>Number.isInteger(rec?.[k])),`${FINAL} records the held-out aggregate`);
  assert.equal(heldout2.cases,rec.cases,`the ${rec.cases} held-out cases that were scored`);
  const first=(JSON.parse(read(FINAL_CASES)) as HeldoutCases).cases;
  assert.deepEqual(first.map(x=>x.id),heldoutScored.map(x=>x.c.id),`${FINAL_CASES} records each held-out case once, in file order`);
  assert.equal(first.filter(x=>x.acceptable===true).length,rec.acceptable,`${FINAL_CASES} agrees with ${FINAL} (${rec.acceptable} acceptable)`);
  // PROHIBITED_AT_SCORE and WRONG_EXACT_AT_SCORE agree with FINAL's counts and with FINAL_CASES (a prohibited or
  // wrong-exact pick is never acceptable), and with every pick still byte-identical to the first score: the cases are
  // frozen (casesSha256), so an unchanged pick is scored as it was then.
  const unacceptable=new Set(first.filter(x=>!x.acceptable).map(x=>x.id));
  assert(PROHIBITED_AT_SCORE.length===rec.prohibited&&WRONG_EXACT_AT_SCORE.length===rec.wrongExact&&[...PROHIBITED_AT_SCORE,...WRONG_EXACT_AT_SCORE].every(id=>unacceptable.has(id)),`PROHIBITED_AT_SCORE and WRONG_EXACT_AT_SCORE agree with ${FINAL} (${rec.prohibited} and ${rec.wrongExact}) and with ${FINAL_CASES}`);
  const now=new Map(heldoutScored.map(x=>[x.c.id,x]));
  const unchanged=first.filter(x=>outputSha256(now.get(x.id)!.r)===x.outputSha256);
  assert(unchanged.every(x=>{const n=now.get(x.id)!;return n.acceptable===x.acceptable&&n.prohibited===PROHIBITED_AT_SCORE.includes(x.id)&&n.wrongExact===WRONG_EXACT_AT_SCORE.includes(x.id);}),`the first score's records agree with the ${unchanged.length} held-out picks that are byte-identical to it`);
  // Each held-out result is compared with its own at the score, as well as the totals: a case that newly becomes
  // prohibited fails even while another moves off a prohibited pick and the count holds.
  const lost=first.filter(x=>x.acceptable&&!now.get(x.id)!.acceptable).map(x=>now.get(x.id)!);
  const newlyProhibited=heldoutScored.filter(x=>x.prohibited&&!PROHIBITED_AT_SCORE.includes(x.c.id));
  const newlyWrongExact=heldoutScored.filter(x=>x.wrongExact&&!WRONG_EXACT_AT_SCORE.includes(x.c.id));
  if(revealHeldout){
   for(const x of lost)show(x,'NO LONGER ACCEPTABLE (held-out, profile 2)');
   for(const x of newlyProhibited)show(x,'NEWLY PROHIBITED (held-out, profile 2)');
   for(const x of newlyWrongExact)show(x,'NEWLY WRONG-EXACT (held-out, profile 2)');
  }
  const cases=(n:number)=>`${n} held-out case${n===1?'':'s'}`;
  const worse=[
   heldout2.prohibited>rec.prohibited&&`${heldout2.prohibited} prohibited (first score ${rec.prohibited})`,
   heldout2.wrongExact>rec.wrongExact&&`${heldout2.wrongExact} wrong-exact (first score ${rec.wrongExact})`,
   heldout2.exact<rec.exact&&`${heldout2.exact} exact (first score ${rec.exact})`,
   heldout2.acceptable<rec.acceptable&&`${heldout2.acceptable} acceptable (first score ${rec.acceptable})`,
   lost.length>0&&`${cases(lost.length)} acceptable at the score and not now`,
   newlyProhibited.length>0&&`${cases(newlyProhibited.length)} not prohibited at the score and prohibited now`,
   newlyWrongExact.length>0&&`${cases(newlyWrongExact.length)} not wrong-exact at the score and wrong-exact now`,
  ].filter((x):x is string=>typeof x==='string');
  assert.deepEqual(worse,[],`exit 1: the held-out third is no worse than its frozen first score (${FINAL} and ${FINAL_CASES}), in total and case by case; now ${worse.join('; ')} (--reveal-heldout names the cases)`);
  held=`the held-out third is no worse than its frozen first score (${rec.prohibited} prohibited, ${rec.wrongExact} wrong-exact, ${rec.exact} exact, ${rec.acceptable} acceptable; now ${heldout2.prohibited}, ${heldout2.wrongExact}, ${heldout2.exact} and ${heldout2.acceptable}), every case acceptable then is acceptable now, no case is prohibited or wrong-exact that was not then, and ${unchanged.length} of ${first.length} picks are byte-identical to the first score`;
 }
 console.log(`PASS: founder set (reviewed by ${founder.reviewedBy}) — 0 prohibited and 0 wrong-exact on the ${dev2.length} dev cases and 0 prohibited on the ${extras2.length} extras under profile 2; ${held}.`);
}
