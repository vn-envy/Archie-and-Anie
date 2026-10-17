import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync,readdirSync,writeFileSync,mkdirSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
import {importSource} from '../lib/import/index.ts';
import type {IrConcept} from '../lib/ir/model.ts';
import {resolveIcon,THRESHOLDS,type ConceptInput,type IconResolution} from '../lib/ir/resolve-icon.ts';
import {parseIr} from '../lib/ir/text.ts';

/** Icon resolver (G1.4) against the labelled trap set, and agreement with the reviewed icons in
 *  the shipped examples. Run: node --import tsx scripts/check-resolver.ts [--split dev|heldout|all]
 *  [--write docs/evaluations/icon-resolver-2026-09-27] [--verbose] [--write-snapshot]. The gates are prohibited
 *  mappings = 0 on every split, and the default profile equal to the profile-1 snapshot over every concept corpus in
 *  the repo (D2); statuses and agreement are reported, not gated. */
const arg=(k:string)=>{const i=process.argv.indexOf(k);return i<0?undefined:process.argv[i+1];};
const split=arg('--split')??'all',out=arg('--write'),verbose=process.argv.includes('--verbose'),writeSnapshot=process.argv.includes('--write-snapshot');
const read=(f:string)=>readFileSync(f,'utf8');
type Case={id:string;source:string;label:string;description:string;domain:string;role:string;accept:string[];prohibit:string[];split:'dev'|'heldout'};
const traps:Case[]=JSON.parse(read('scripts/fixtures/resolver/traps.json')).cases;
const rows=traps.filter(c=>split==='all'||c.split===split).map(c=>{
 const r=resolveIcon({label:c.label,description:c.description,domain:c.domain,role:c.role as never});
 const prohibited=c.prohibit.includes(r.icon);
 const acceptable=c.accept.includes(r.icon)||(r.status==='generic'&&c.accept.includes('generic'));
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
const traps2=rows.filter(r=>{const x=resolveIcon({label:r.label,description:r.description,domain:r.domain,role:r.role as never},{profile:2});if(r.prohibit.includes(x.icon)){console.error(`PROHIBITED (profile 2) ${r.id} ${r.label} → ${x.icon}`);return true;}return false;});
assert.equal(traps2.length,0,'prohibited mappings under profile 2');
console.log(`PASS: icon resolver — 0 prohibited mappings on ${rows.length} trap cases (${split}) under profiles 1 and 2; needs-review ${rows.filter(r=>r.status==='needs-review').length}/${rows.length}.`);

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
const SNAPSHOT_COMMENT='Profile-1 snapshot (docs/strategy/p2-explain-foundation-plan.md D2, WS-A step 1): today\'s resolveIcon, recorded over every concept corpus in the repo before any profile-2 change. check-resolver replays every entry and requires the default profile to reproduce it exactly. The founder concepts (keys founder/...) are recorded as outputSha256, the SHA-256 of the result\'s canonical JSON, never in full, so the founder set\'s held-out results cannot be read case by case (D15 step 2). Regenerate only with --write-snapshot, which adds new inputs and refuses to change the result of one already recorded.';
function writeSnapshotFile(live:Live[]){
 const old:Entry[]=existsSync(SNAPSHOT)?JSON.parse(read(SNAPSHOT)).entries:[],oldBy=new Map(old.map(e=>[e.key,e]));
 const entries:Entry[]=[];
 for(const x of live){
  const output=resolveIcon(x.input),before=oldBy.get(x.key);
  if(before&&isDeepStrictEqual(before.input,x.input)&&!reproduces(before,output))throw new Error(`Profile 1 changed for ${x.key}; the snapshot was not rewritten.`);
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
