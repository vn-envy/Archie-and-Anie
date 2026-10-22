import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {parseProject,type Project} from '../lib/studio/project.ts';
import {loadTemplate,parseTemplateCards,templateFor,templateHref,templateLink,TEMPLATE_ROUTE,type TemplateCard,type TemplateEntry} from '../lib/studio/templates.ts';
import {OUT,SOURCE,buildTemplate,buildTemplates,builtFiles,readEntries,scheduleOf,type Built} from './build-templates.ts';

/** The tier-0 template gates (P3 plan WS-F step 1, 3.14, D19; the icon-variety lint of p3-icon-variety.md section 6).
 *  Planted controls first, in this run: each fault below must be caught, or the check fails. Then every template in
 *  templates/index.json is built in memory and must:
 *   - compile with 0 warnings, with explicit art (icon= or shape=) on every concept, in the manifest's view kind;
 *   - be byte-equal to its committed file, at most 40 KB, and open through parseProject (the gallery index at most 4 KB,
 *     and no other file in public/templates);
 *   - have component pop-ups on, so its captions are burned in;
 *   - tell a story of at most 8 steps, each narrated by say=, of at most 11 words at 8 steps (12 at 7 or fewer), each
 *     readable in its step's dwell at 2.5 words a second, in a 9:16 video of at most 60.0 s at speed 1 (storySchedule
 *     and timeline());
 *   - draw no picture for two different things (the narrow same-thing key), unless the manifest lists the share as true
 *     of all of them. Stand-in cards that repeat are listed until their marks land (V6, wave 2), and fail under --exit;
 *   - under --exit only: facts.status reviewed, and facts.textSha256 equal to the text's sha256.
 *  The lesson chip's matcher (split plan S4) and loadTemplate's id check are checked too.
 *    node --import tsx scripts/check-templates.ts [--exit] */
const exit=process.argv.includes('--exit');
const MAX_FILE=40_000,MAX_INDEX=4_000,MAX_SECONDS=60,MAX_STEPS=8,STAND_IN='concept_card';
/** The templates S4's chip may offer beside a lesson: the three physical ones. Another needs the owner's word. */
const PHYSICAL=new Set(['water-cycle','photosynthesis','vaccine']);
let checks=0;const ok=()=>checks++;

/** p3-icon-variety.md V2: two labels name the same thing when they are equal after lower case, punctuation to spaces,
 *  dropping "a", "an" and "the", and folding plurals. Nothing else is dropped. (WS-A's lib/ir/icon-variety.ts ships the
 *  same rule in wave 2; this check then imports it.) */
export function sameThingKey(label:string):string{
 return label.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim().split(' ').filter(w=>w&&!['a','an','the'].includes(w))
  .map(w=>w.length>3&&w.endsWith('ies')?`${w.slice(0,-3)}y`:/(?:ch|sh|ss|x)es$/.test(w)?w.slice(0,-2):w.length>1&&w.endsWith('s')&&!w.endsWith('ss')?w.slice(0,-1):w).join(' ');
}
const words=(s:string)=>s.trim().split(/\s+/).filter(Boolean).length;

/** Pictures drawn for different things: problems, and stand-in repeats that wait for marks. */
function variety(b:Built):{problems:string[];waiting:string[]}{
 const {id}=b.entry,a=b.project.architecture,problems:string[]=[],waiting:string[]=[];
 const picture=(n:Project['architecture']['nodes'][number])=>n.shape?`shape ${n.shape}`:`icon ${n.icon}`;
 const groups=new Map<string,typeof a.nodes>();
 for(const n of a.nodes)groups.set(picture(n),[...groups.get(picture(n))??[],n]);
 const shares=b.entry.shares??[],used=new Set<number>();
 for(const [art,nodes] of groups){
  if(new Set(nodes.map(n=>sameThingKey(n.label))).size<2)continue;
  const listed=shares.findIndex(s=>nodes.every(n=>s.ids.includes(n.id)));
  if(listed>=0){used.add(listed);continue;}
  const names=nodes.map(n=>n.label).join(', ');
  if(art===`icon ${STAND_IN}`)(exit?problems:waiting).push(`${id}: ${nodes.length} different things share the stand-in card (${names})${exit?'; give each its own picture or mark':''}`);
  else problems.push(`${id}: different things share ${art} (${names}); give each an honest picture, or list the share in templates/index.json with why it is true of all of them`);
 }
 shares.forEach((s,i)=>{
  const nodes=s.ids.map(x=>a.nodes.find(n=>n.id===x));
  if(s.ids.length<2||nodes.some(n=>!n)||!s.why?.trim())problems.push(`${id}: share ${i+1} needs two or more of this template's concept ids and a reason`);
  else if(new Set(nodes.map(n=>picture(n!))).size>1)problems.push(`${id}: share ${i+1} lists concepts drawn with different pictures`);
  else if(!used.has(i))problems.push(`${id}: share ${i+1} (${s.ids.join(', ')}) names no picture drawn for different things; remove it`);
 });
 return {problems,waiting};
}

/** Every gate one built template must pass, as problems; and the stand-in repeats that wait. */
export function templateProblems(b:Built):{problems:string[];waiting:string[]}{
 const {id}=b.entry,p=b.project,a=p.architecture,out:string[]=[];
 for(const w of b.warnings)out.push(`${id}: compileIr warned: ${w}`);
 for(const n of a.nodes)if(!n.icon&&!n.shape)out.push(`${id}: ${n.id} has no explicit art`);
 if((a.view?.kind??'system')!==b.entry.kind)out.push(`${id}: drawn as ${a.view?.kind??'system'}, but the manifest says ${b.entry.kind}`);
 const bytes=Buffer.byteLength(b.file);if(bytes>MAX_FILE)out.push(`${id}: ${bytes} B, over ${MAX_FILE}`);
 if(!p.presentation.popups)out.push(`${id}: component pop-ups are off, so no caption is burned in`);
 const steps=b.schedule.steps,max=steps.length>=MAX_STEPS?11:12;
 if(!steps.length||steps.length>MAX_STEPS)out.push(`${id}: the story has ${steps.length} steps; a template tells 1 to ${MAX_STEPS}`);
 steps.forEach((s,i)=>{
  const say=b.steps[i]?.text;
  if(say===undefined){out.push(`${id}: step ${i+1} (${s.node}) has no say=`);return;}
  if(words(say)>max)out.push(`${id}: step ${i+1} says ${words(say)} words; at ${steps.length} steps the most is ${max}`);
  if(words(say)/2.5>s.read-s.reveal+1e-9)out.push(`${id}: step ${i+1}'s ${words(say)} words need ${(words(say)/2.5).toFixed(1)} s, but it dwells ${(s.read-s.reveal).toFixed(2)} s`);
 });
 if(!(b.seconds916<=MAX_SECONDS))out.push(`${id}: the 9:16 video runs ${b.seconds916.toFixed(2)} s at speed ${p.speed}, over ${MAX_SECONDS}`);
 if(p.speed!==1)out.push(`${id}: a template plays at speed 1`);
 if(b.entry.topics?.length&&!PHYSICAL.has(id))out.push(`${id}: only the physical templates (${[...PHYSICAL].join(', ')}) are offered beside a lesson (S4)`);
 if(exit&&b.entry.facts.status!=='reviewed')out.push(`${id}: facts are not reviewed`);
 if(exit&&b.entry.facts.textSha256!==b.textSha256)out.push(`${id}: facts.textSha256 is not the text's sha256 (${b.textSha256})`);
 const v=variety(b);
 return {problems:[...out,...v.problems],waiting:v.waiting};
}

// ---- Planted controls: a source, manifest or file with one fault must be caught.
const real=readEntries(),entryOf=(id:string)=>structuredClone(real.find(e=>e.id===id)!);
const sourceOf=(id:string)=>readFileSync(`${SOURCE}/${id}.ir`,'utf8');
const water=entryOf('water-cycle'),vaccine=entryOf('vaccine'),waterIr=sourceOf('water-cycle'),vaccineIr=sourceOf('vaccine');
const caught=(b:Built,re:RegExp,what:string)=>{const {problems}=templateProblems(b);assert(problems.some(x=>re.test(x)),`planted: ${what} is caught (got: ${problems.join(' | ')||'nothing'})`);ok();};
/** A control passes every gate; it is judged with its facts reviewed, so that --exit's facts gate does not mask it. */
const clean=(b:Built,what:string)=>{const {problems}=templateProblems({...b,entry:{...b.entry,facts:{status:'reviewed',textSha256:b.textSha256}}});assert.deepEqual(problems,[],`control: ${what} passes`);ok();};
const swap=(text:string,from:string,to:string)=>{assert(text.includes(from),`planted edit applies: ${from}`);return text.replace(from,to);};
/** A process of n steps, each narrated with `say` words. */
const chain=(n:number,say:number)=>['version 2','title Planted chain','kind process',...Array.from({length:n},(_,i)=>`concept c${i} "Thing ${String.fromCharCode(65+i)}" icon=${['step','start','decision','complete','approval','wait','retry','batch','merge','parallel'][i]}`),
 ...Array.from({length:n-1},(_,i)=>`rel c${i} -> c${i+1} sequence "next" say="${Array.from({length:say},(_,w)=>`w${w}`).join(' ')}"`),
 `story main "Main" say="${Array.from({length:say},(_,w)=>`w${w}`).join(' ')}" : ${Array.from({length:n-1},(_,i)=>`e_c${i}_c${i+1}`).join(' ')}`].join('\n');
const chainEntry=(n:number):TemplateEntry=>({id:`chain-${n}`,title:'Planted chain',subject:'business',kind:'process',ir:`chain-${n}.ir`,flowId:'main',facts:{status:'draft'}});
const rescheduled=(b:Built,edit:(p:Project)=>void):Built=>{const p=structuredClone(b.project);edit(p);return {...b,project:p,...scheduleOf(p)};};

assert.throws(()=>buildTemplate(water,swap(waterIr,' icon=tide','')),/names its art/,'planted: a concept with no icon= or shape= stops the build');ok();
assert.throws(()=>buildTemplate(water,swap(waterIr,'icon=tide','icon=tide shape=@no_such_shape')),/no approved kit shape is named no_such_shape/,'planted: an unknown shape name stops the build');ok();
assert.doesNotThrow(()=>buildTemplate(water,`# shape=@no_such_shape\n${waterIr}`),'control: a shape name in a comment is left alone');ok();
assert.throws(()=>buildTemplate({...water,flowId:'nope'},waterIr),/flowId nope/,'planted: a flowId the template lacks stops the build');ok();
caught(buildTemplate(water,`${waterIr}rel ocean -> nowhere transfer "lost"\n`),/compileIr warned/,'a compile warning');
caught(buildTemplate({...water,kind:'journey'},waterIr),/manifest says journey/,'a kind that is not the manifest\'s');
caught(buildTemplate({...water,presentation:{popups:false}},waterIr),/pop-ups are off/,'pop-ups off');
caught({...buildTemplate(water,waterIr),file:`${'x'.repeat(MAX_FILE)}\n`},/over 40000/,'a file over 40 KB');
caught(buildTemplate(chainEntry(9),chain(9,6)),/9 steps/,'a ninth step');
caught(buildTemplate(chainEntry(8),chain(8,12)),/says 12 words; at 8 steps the most is 11/,'12 words at 8 steps');
caught(buildTemplate(chainEntry(8),chain(8,12)),/runs 60\.50 s/,'the plan\'s 60.5 s case (8 steps of 12 words)');
clean(buildTemplate(chainEntry(7),chain(7,12)),'12 words at 7 steps');
clean(buildTemplate(chainEntry(8),chain(8,11)),'11 words at 8 steps');
caught(buildTemplate(water,swap(waterIr,' say="Higher up, the vapour cools and condenses into cloud droplets."','')),/step 3 \(cloud\) has no say=/,'a story step with no say=');
caught(rescheduled(buildTemplate(water,waterIr),p=>{p.presentation.stepDwell={cycle:{e_cloud_rain:2}};}),/need 4\.4 s, but it dwells 2\.00 s/,'a say longer than its step\'s dwell');
caught(rescheduled(buildTemplate(vaccine,vaccineIr),p=>{for(const n of p.architecture.nodes)p.presentation.dwell[n.id]=7;}),/over 60/,'a 9:16 video over 60 s');
caught(rescheduled(buildTemplate(water,waterIr),p=>{p.speed=.5;}),/speed 1/,'a template that does not play at speed 1');
caught(buildTemplate(water,swap(waterIr,'icon=rain','icon=cloud')),/different things share icon cloud \(Clouds, Precipitation\)/,'two different things on one real picture');
clean(buildTemplate({...water,shares:[{ids:['cloud','rain'],why:'planted: a listed share passes'}]},swap(waterIr,'icon=rain','icon=cloud')),'a listed share');
caught(buildTemplate({...water,shares:[{ids:['cloud','rain'],why:'planted'}]},waterIr),/lists concepts drawn with different pictures/,'a share of two different pictures');
caught(buildTemplate({...water,shares:[{ids:['cloud'],why:''}]},waterIr),/needs two or more/,'a malformed share');
const twice=swap(swap(waterIr,'"Clouds" role=object icon=cloud','"Cloud" role=object icon=cloud'),'concept rain "Precipitation" role=action icon=rain','concept rain "Clouds" role=action icon=cloud');
clean(buildTemplate(water,twice),'the same thing twice ("Cloud", "Clouds") on one picture');
caught(buildTemplate({...water,shares:[{ids:['cloud','rain'],why:'stale'}]},twice),/names no picture drawn for different things/,'a stale share (the same thing needs none)');
{const b=buildTemplate(water,swap(waterIr,'icon=aquifer','icon=concept_card').replace('icon=river','icon=concept_card')),v=templateProblems(b);
 assert(exit?v.problems.some(x=>/stand-in card/.test(x)):v.waiting.some(x=>/2 different things share the stand-in card/.test(x))&&!v.problems.length,'planted: repeated stand-in cards are listed (and fail under --exit)');ok();}
caught(buildTemplate({...vaccine,id:'restaurant'},vaccineIr),/only the physical templates/,'topics on a template that is not physical');
assert.equal(sameThingKey('The Memory cells'),'memory cell');assert.equal(sameThingKey('Antibodies'),'antibody');assert.equal(sameThingKey('Boxes, the'),'box');
assert.notEqual(sameThingKey('Group A'),sameThingKey('Group B'));assert.notEqual(sameThingKey('Blood to the lungs'),sameThingKey('Blood from the lungs'));assert.notEqual(sameThingKey('Glass'),sameThingKey('Gla'));ok();
{// The facts gates hold only under --exit; their logic is checked either way, against a reviewed copy.
 const b=buildTemplate(water,waterIr),reviewed=(sha:string)=>({...b,entry:{...b.entry,facts:{status:'reviewed' as const,textSha256:sha}}});
 assert.equal(templateProblems(reviewed(b.textSha256)).problems.length,0,'control: reviewed facts with the right sha pass');
 if(exit){caught(b,/facts are not reviewed/,'draft facts at the exit');caught(reviewed('0'.repeat(64)),/textSha256 is not/,'a stale textSha256 at the exit');}
 else assert.equal(templateProblems(reviewed('0'.repeat(64))).problems.length,0,'facts are not gated before --exit');
 assert.notEqual(buildTemplate(water,swap(waterIr,'Holds most of','Holds nearly all of')).textSha256,b.textSha256,'a text edit changes textSha256');
 assert.equal(buildTemplate(water,swap(waterIr,'icon=tide','icon=lake')).textSha256,b.textSha256,'a picture swap leaves textSha256 alone');
 ok();}

// ---- The chip's matcher (S4) and the client loader.
const cards=parseTemplateCards(readFileSync(`${OUT}/index.json`,'utf8'));
const match=(t:string)=>templateFor(t,cards)?.id;
assert.equal(match('How the body responds to a vaccine'),'vaccine');assert.equal(match('How do vaccines work?'),'vaccine');
assert.equal(match('The water-cycle, step by step'),'water-cycle');assert.equal(match('THE WATER CYCLE'),'water-cycle');
for(const t of ['How a bill becomes a law','How the immune system responds to a virus','Unvaccinated travel rules','the water cycler','How rain forms'])assert.equal(match(t),undefined,`no template for "${t}"`);
assert.equal(templateLink('How a vaccine works',cards,false),null,'no link before the route exists');
assert.deepEqual(templateLink('How a vaccine works',cards,true),{id:'vaccine',title:'How a vaccine works',href:'/?template=vaccine&ref=template#studio'});
assert.equal(TEMPLATE_ROUTE,false,'the template route is not built in this wave (app/page.tsx, after the P1 sync)');
assert.equal(templateHref('water-cycle'),'/?template=water-cycle&ref=template#studio');ok();
for(const bad of ['{}','[{"id":"Bad","title":"x","subject":"earth","kind":"cycle","seconds916":1,"steps":1}]','[{"id":"a","title":"x","subject":"space","kind":"cycle","seconds916":1,"steps":1}]',
 '[{"id":"a","title":"x","subject":"earth","kind":"cycle","seconds916":1,"steps":1},{"id":"a","title":"y","subject":"earth","kind":"cycle","seconds916":1,"steps":1}]',
 '[{"id":"a","title":"x","subject":"earth","kind":"cycle","seconds916":-1,"steps":1}]',`[${'{"id":"a","title":"x","subject":"earth","kind":"cycle","seconds916":1,"steps":1},'.repeat(60)}]`])
 assert.throws(()=>parseTemplateCards(bad),Error,`planted: a malformed index is refused: ${bad.slice(0,60)}`);
ok();
{const asked:string[]=[],files=new Map([['/templates/index.json',readFileSync(`${OUT}/index.json`,'utf8')],...cards.map(c=>[`/templates/${c.id}.archie.json`,readFileSync(`${OUT}/${c.id}.archie.json`,'utf8')] as [string,string])]);
 const get=(async(url:string)=>{asked.push(url);const body=files.get(url);return new Response(body??'missing',{status:body===undefined?404:200});}) as typeof fetch;
 const open={parse:parseProject,prepare:async(p:Project)=>p};
 await assert.rejects(loadTemplate('photosynthesis',get,open),/not in the gallery/,'planted: an id the index does not list is refused');
 await assert.rejects(loadTemplate('../examples/tauri',get,open),/not in the gallery/,'planted: a path is refused');
 assert(!asked.some(u=>u!=='/templates/index.json'),'a refused id is never fetched');
 const p=await loadTemplate('water-cycle',get,open);assert.equal(p.architecture.view?.kind,'cycle');assert.equal(p.version,2);ok();}
{// The module the chip and the gallery import stays light: types only, and import() for the parser and the loader.
 const light=(src:string)=>[...src.matchAll(/^import\s+(?!type\b)[^;]*from\s*['"]([^'"]+)['"]/gm)].map(m=>m[1]);
 assert.deepEqual(light(readFileSync('lib/studio/templates.ts','utf8')),[],'lib/studio/templates.ts has no value import');
 assert.deepEqual(light("import type {A} from './a';\nimport {parseProject} from './project';"),['./project'],'planted: a value import is caught');ok();}

// ---- The real templates.
const all=buildTemplates(),files=builtFiles(all),waiting:string[]=[],report:string[]=[];
for(const b of all.built){
 const {problems,waiting:w}=templateProblems(b);
 assert.deepEqual(problems,[],`${b.entry.id} passes every gate`);
 waiting.push(...w);
 const parsed=parseProject(b.file);assert.deepEqual(parsed,b.project,`${b.entry.id} opens through parseProject unchanged`);
 report.push(`${b.entry.id} ${b.card.kind} ${b.schedule.steps.length} steps ${b.seconds916.toFixed(1)} s ${Buffer.byteLength(b.file)} B (${b.planner})`);
 ok();
}
const stale=[...files].filter(([n,text])=>!existsSync(`${OUT}/${n}`)||readFileSync(`${OUT}/${n}`,'utf8')!==text).map(([n])=>n);
assert.deepEqual(stale,[],'every built file is byte-equal to a rebuild (run: node --import tsx scripts/build-templates.ts)');
assert.deepEqual(readdirSync(OUT).filter(n=>!files.has(n)),[],`${OUT} holds only built files`);
assert(Buffer.byteLength(all.index)<=MAX_INDEX,`the gallery index is at most ${MAX_INDEX} B`);
assert.deepEqual(parseTemplateCards(all.index),all.built.map(b=>b.card) as TemplateCard[],'the gallery index reads back card for card');
{// A planted stale file: one changed byte must count as a difference.
 const [n,text]=[...files][0];assert.notEqual(`${text.slice(0,-2)}x\n`,text,`planted: a changed ${n} differs from the rebuild`);}
ok();
assert(all.built.length>=2&&checks>30,'the check measured something');
console.log(`PASS: templates${exit?' --exit':''}: ${checks} checks; ${all.built.length} templates (${report.join('; ')}); planted controls (art, shape names, warnings, kind, pop-ups, size, steps, words, dwell, 60 s, speed, picture shares, facts, matcher, index, id check, light module) all caught; gallery index ${Buffer.byteLength(all.index)} B.`);
if(waiting.length)console.log(`waiting for marks (V6, wave 2) or kit shapes: ${waiting.join('; ')}.`);
console.log(`facts: ${all.built.filter(b=>b.entry.facts.status==='reviewed').length} of ${all.built.length} reviewed (gated under --exit).`);
