import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,readdirSync,rmSync,statSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,posix} from 'node:path';
import {MAX_SHAPES} from '../lib/shapes/limits.ts';
import {KIT_SHAPE_NAMES} from '../lib/shapes/registry.ts';
import {parseProject,type Project} from '../lib/studio/project.ts';
import {loadTemplate,parseTemplateCards,templateCards,templateFor,templateHref,templateLink,TEMPLATE_ROUTE,type TemplateCard,type TemplateEntry} from '../lib/studio/templates.ts';
import {OUT,PLANNED,SHAPES_FILE,SOURCE,buildTemplate,buildTemplates,builtFiles,factProblems,factsSha256,numbersIn,readDrawn,readEntries,readFacts,scheduleOf,staleFiles,strayFiles,textItems,textSha256,thingKey,type Built,type FactsFile} from './build-templates.ts';
import {MIN_LABEL_PX,esc,sheetHtml,stillProblems,type Still} from './template-sheet.ts';

/** The tier-0 template gates (P3 plan WS-F step 1, 3.14, D19, section 7's template row; the icon-variety lint of
 *  p3-icon-variety.md section 6). Planted controls first, in this run: each fault below must be caught, or the check
 *  fails. Then every template in templates/index.json is built in memory and must:
 *   - compile with 0 warnings, with icon= on every concept (a kit shape on top), in the manifest's view kind;
 *   - be byte-equal to its committed file, at most 40 KB, and open through parseProject; the gallery index is at most
 *     4 KB, and public/templates holds no other file;
 *   - have component pop-ups on, so its captions are burned in, and play its story with the follow lens (risk 18);
 *   - tell a story of at most 8 steps, each narrated by say=, of at most 11 words at 8 steps (12 at 7 or fewer), each
 *     readable in its step's dwell at 2.5 words a second, in a 9:16 video of at most 60.0 s at speed 1 (storySchedule
 *     and timeline());
 *   - draw no picture for two different things (V2's narrow same-thing key), unless the manifest lists the share as
 *     true of all of them;
 *   - plan at most MAX_SHAPES kit shapes, each by an approved or planned name; draw only the names templates/shapes.json
 *     lists (each registered and used), and under --exit draw every planned name that is registered (the final build);
 *   - have a facts file (templates/<id>.facts.json) whose facts cover every concept, relation, authored story and the
 *     summary, each fact with a source; every number in a text is stated by a fact that covers it; every source backs
 *     a fact and has an https URL;
 *   - keep facts.textSha256, once set, equal to the text's sha256 (the text the owner reviews: authored text only, not
 *     the engine's tours), and facts.factsSha256, once set, equal to the facts file's (its claims and sources);
 *   - under --exit only: facts.status reviewed, with facts.textSha256 and facts.factsSha256 set.
 *  The owner's review sheet (template-sheet.ts) is rendered in memory for all of them and must list every fact with its
 *  checkbox, its note and the reader's words it covers, every source link and every narrated step; and it shows each
 *  template's 9:16 still with its readability box. The stills'
 *  gate (stillProblems, which export-templates --stills and the sheet both run) refuses a missing still, a still of
 *  other text or another lens, a frame that is not 1080 x 1920, and a current label under MIN_LABEL_PX.
 *  No file under app/, lib/ or components/ imports a template file, so none lands in a JS chunk (section 7). The lesson
 *  chip's matcher (split plan S4) and loadTemplate's id check are checked too.
 *
 *  One named deviation, for the integrator to accept: icon-variety section 6 asks for the share lint with no stand-in
 *  exemption. Here, different things on the stand-in card (concept_card) are listed, not failed, until --exit. V6's
 *  marks never reach a template: every template concept has icon=, so it is never resolved, has no report and is never
 *  a card (section 4 step 1, V8). So the listing does not end by itself. It ends when each listed concept gets an honest
 *  picture or kit shape, or when the integrator lets build-templates store marks on explicit cards (an amendment to V8).
 *    node --import tsx scripts/check-templates.ts [--exit] */
const exit=process.argv.includes('--exit');
const MAX_FILE=40_000,MAX_INDEX=4_000,MAX_SECONDS=60,MAX_STEPS=8,STAND_IN='concept_card';
/** Plan section 11, risk 18, and OQ4's default: a wide diagram framed whole in 9:16 draws its labels at a few px, so a
 *  template plays its story with the follow lens (the camera on one component at a time). The shallow default would
 *  keep the whole diagram framed. */
const LENS='follow';
/** The templates S4's chip may offer beside a lesson: the three physical ones. Another needs the owner's word. */
const PHYSICAL=new Set(['water-cycle','photosynthesis','vaccine']);
let checks=0;const ok=()=>checks++;
const words=(s:string)=>s.trim().split(/\s+/).filter(Boolean).length;

/** Pictures drawn for different things: problems, and the stand-in repeats listed before --exit (the deviation above). */
function variety(b:Built):{problems:string[];waiting:string[]}{
 const {id}=b.entry,a=b.project.architecture,problems:string[]=[],waiting:string[]=[];
 const picture=(n:Project['architecture']['nodes'][number])=>n.shape?`shape ${n.shape}`:`icon ${n.icon}`;
 const groups=new Map<string,typeof a.nodes>();
 for(const n of a.nodes)groups.set(picture(n),[...groups.get(picture(n))??[],n]);
 const shares=b.entry.shares??[],used=new Set<number>();
 for(const [art,nodes] of groups){
  if(new Set(nodes.map(n=>thingKey(n.label))).size<2)continue;
  const listed=shares.findIndex(s=>nodes.every(n=>s.ids.includes(n.id)));
  if(listed>=0){used.add(listed);continue;}
  const names=nodes.map(n=>n.label).join(', ');
  if(art===`icon ${STAND_IN}`)(exit?problems:waiting).push(`${id}: ${nodes.length} different things share the stand-in card (${names})${exit?'; give each an honest picture or kit shape (marks do not reach templates)':''}`);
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

/** The gallery index's own gate: at most 4 KB (section 7). */
const indexProblems=(index:string)=>Buffer.byteLength(index)>MAX_INDEX?[`the gallery index is ${Buffer.byteLength(index)} B, over ${MAX_INDEX}`]:[];

/** Section 7: template files are never in a JS chunk. A static import, re-export, import() or require() in app/, lib/
 *  or components/ whose path resolves to templates/** or public/templates/** would put one there. The gallery and the
 *  chip fetch the built files at run time instead. */
const SPECIFIER=/(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|^\s*import\s+)['"`]([^'"`]+)['"`]/gm;
function templateImports(file:string,src:string):string[]{
 return [...src.matchAll(SPECIFIER)].map(m=>m[1]).filter(spec=>{
  const path=spec.startsWith('@/')?spec.slice(2):spec.startsWith('/')?spec.slice(1):spec.startsWith('.')?posix.normalize(posix.join(posix.dirname(file),spec)):null;
  return path!==null&&/^(?:public\/)?templates(?:\/|$)/.test(path);
 }).map(spec=>`${file} imports ${spec}`);
}
const codeFiles=(dir:string):string[]=>readdirSync(dir).flatMap(n=>{const p=`${dir}/${n}`;return statSync(p).isDirectory()?codeFiles(p):/\.[cm]?[jt]sx?$/.test(n)?[p]:[];});

/** Every gate one built template must pass, as problems; and the stand-in repeats listed before --exit. */
function templateProblems(b:Built):{problems:string[];waiting:string[]}{
 const {id}=b.entry,p=b.project,a=p.architecture,out:string[]=[];
 for(const w of b.warnings)out.push(`${id}: compileIr warned: ${w}`);
 for(const n of a.nodes)if(!n.icon)out.push(`${id}: ${n.id} has no explicit icon`);
 if((a.view?.kind??'system')!==b.entry.kind)out.push(`${id}: drawn as ${a.view?.kind??'system'}, but the manifest says ${b.entry.kind}`);
 const bytes=Buffer.byteLength(b.file);if(bytes>MAX_FILE)out.push(`${id}: ${bytes} B, over ${MAX_FILE}`);
 if(!p.presentation.popups)out.push(`${id}: component pop-ups are off, so no caption is burned in`);
 if(p.presentation.lens!==LENS)out.push(`${id}: plays its story with the ${p.presentation.lens??'default'} lens; a template uses the ${LENS} lens, so its 9:16 video shows each component at a readable size (plan risk 18, OQ4)`);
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
 const pin=b.entry.facts.textSha256;
 if(pin!==undefined&&pin!==b.textSha256)out.push(`${id}: facts.textSha256 is not the text's sha256 (${b.textSha256}); the text changed after the sheet, so the owner reviews it again`);
 else if(exit&&pin===undefined)out.push(`${id}: facts.textSha256 is not set; pin it to the reviewed text's sha256 (${b.textSha256})`);
 const planned=new Set(b.pictures.flatMap(p=>p.shape?[p.shape]:[]));
 if(planned.size>MAX_SHAPES)out.push(`${id}: plans ${planned.size} kit shapes; a diagram holds at most ${MAX_SHAPES}`);
 if(exit)for(const p of b.pictures)if(p.shape&&!p.drawn&&Object.hasOwn(KIT_SHAPE_NAMES,p.shape))out.push(`${id}: ${p.concept} plans ${p.shape}, which has passed and is registered; list it in ${SHAPES_FILE} and rebuild (the final build)`);
 const v=variety(b);
 return {problems:[...out,...v.problems],waiting:v.waiting};
}
/** Drawn names that no template plans: a stale line in templates/shapes.json. */
const unusedDrawn=(drawn:ReadonlySet<string>,built:Built[])=>[...drawn].filter(n=>!built.some(b=>b.pictures.some(p=>p.drawn&&p.shape===n))).sort();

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
const chainEntry=(n:number):TemplateEntry=>({id:`chain-${n}`,title:'Planted chain',subject:'business',kind:'process',ir:`chain-${n}.ir`,flowId:'main',presentation:{lens:LENS},facts:{status:'draft'}});
const rescheduled=(b:Built,edit:(p:Project)=>void):Built=>{const p=structuredClone(b.project);edit(p);return {...b,project:p,...scheduleOf(p)};};

assert.throws(()=>buildTemplate(water,swap(waterIr,' icon=tide','')),/names its art with icon=/,'planted: a concept with no icon= stops the build');ok();
assert.throws(()=>buildTemplate(water,swap(waterIr,'icon=rain','shape=@raindrop')),/names its art with icon=.*rain do not/,'planted: a kit shape with no icon= under it stops the build (it would be resolved)');ok();
assert.doesNotThrow(()=>buildTemplate(water,swap(waterIr,'icon=rain','icon=rain shape=@raindrop')),'control: a kit shape on top of icon= builds');ok();
assert.throws(()=>buildTemplate(water,swap(waterIr,'icon=rain','icon=rain shape=cs_0123456789ab')),/write a kit shape by name/,'planted: a raw shape id in a source stops the build');ok();
assert.throws(()=>buildTemplate(water,swap(waterIr,'icon=tide','icon=tide shape=@no_such_shape')),/no approved or planned kit shape is named no_such_shape/,'planted: an unknown shape name stops the build');ok();
assert.doesNotThrow(()=>buildTemplate(water,`# shape=@no_such_shape\n${waterIr}`),'control: a shape name in a comment is left alone');ok();
{// A planned shape falls back to its icon until templates/shapes.json draws it; a drawn name must be registered.
 const rain=swap(waterIr,'icon=rain','icon=rain shape=@raindrop'),none=new Set<string>(),node=(b:Built,id:string)=>b.project.architecture.nodes.find(n=>n.id===id)!;
 const waiting=buildTemplate(water,rain,none);
 assert.equal(node(waiting,'rain').shape,undefined,'planted: a planned shape that is not drawn falls back to its icon');
 assert.equal(node(waiting,'rain').icon,'rain');assert.deepEqual(waiting.pictures.find(p=>p.concept==='rain'),{concept:'rain',icon:'rain',shape:'raindrop',drawn:false});
 const drawn=buildTemplate(water,rain,new Set(['raindrop']));
 assert.equal(node(drawn,'rain').shape,KIT_SHAPE_NAMES.raindrop,'control: a drawn, registered shape is drawn');assert(drawn.project.architecture.shapes?.[KIT_SHAPE_NAMES.raindrop],'and its spec travels in the file');
 assert.equal(waiting.textSha256,drawn.textSha256,'a shape swap leaves textSha256 alone');
 const later=[...PLANNED].find(n=>!Object.hasOwn(KIT_SHAPE_NAMES,n));assert(later,'a planned name that is not registered yet, for the next two controls');
 const tide=swap(waterIr,'icon=tide',`icon=tide shape=@${later}`);
 assert.throws(()=>buildTemplate(water,tide,new Set([later])),new RegExp(`draws ${later}, but no approved kit shape is named ${later}`),'planted: drawing a name that is not registered stops the build');
 assert.equal(buildTemplate(water,tide,none).project.architecture.nodes.find(n=>n.id==='ocean')?.shape,undefined,'control: a planned name that is not registered falls back to its icon');
 assert(exit?templateProblems(waiting).problems.some(x=>/plans raindrop, which has passed/.test(x)):!templateProblems(waiting).problems.some(x=>/plans raindrop/.test(x)),'planted: a registered shape left on its icon fails --exit only');
 const many={...waiting,pictures:Array.from({length:MAX_SHAPES+1},(_,i)=>({concept:`c${i}`,icon:'step',shape:`s${i}`,drawn:false}))};
 assert(templateProblems(many).problems.some(x=>/plans 13 kit shapes/.test(x)),'planted: more planned shapes than a diagram holds');
 assert.deepEqual(unusedDrawn(new Set(['raindrop','gavel']),[drawn]),['gavel'],'planted: a drawn name no template draws is stale');
 ok();}
assert.throws(()=>buildTemplate({...water,flowId:'nope'},waterIr),/flowId nope/,'planted: a flowId the template lacks stops the build');ok();
caught(buildTemplate(water,`${waterIr}rel ocean -> nowhere transfer "lost"\n`),/compileIr warned/,'a compile warning');
caught(buildTemplate({...water,kind:'journey'},waterIr),/manifest says journey/,'a kind that is not the manifest\'s');
caught(buildTemplate({...water,presentation:{...water.presentation,popups:false}},waterIr),/pop-ups are off/,'pop-ups off');
caught(buildTemplate({...water,presentation:{popups:true}},waterIr),/with the default lens; a template uses the follow lens/,'no lens (the player would fall back to shallow: the whole diagram framed)');
caught(buildTemplate({...water,presentation:{popups:true,lens:'shallow'}},waterIr),/with the shallow lens/,'the shallow lens');
caught(buildTemplate({...water,presentation:{popups:true,lens:'deep'}},waterIr),/with the deep lens/,'the deep lens');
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
 assert(exit?v.problems.some(x=>/stand-in card/.test(x)):v.waiting.some(x=>/2 different things share the stand-in card/.test(x))&&!v.problems.length,'planted: repeated stand-in cards are listed (and fail under --exit)');ok();
 const one=buildTemplate(water,swap(waterIr,'icon=aquifer','icon=concept_card'));
 clean(one,'one stand-in card is no repeat');assert.deepEqual(templateProblems(one).waiting,[],'control: one stand-in card is not listed');}
caught(buildTemplate({...vaccine,id:'restaurant'},vaccineIr),/only the physical templates/,'topics on a template that is not physical');
assert.equal(thingKey('The Memory cells'),'memory cell');assert.equal(thingKey('Antibodies'),'antibody');assert.equal(thingKey('Boxes, the'),'box');assert.equal(thingKey('Glasses'),'glass');
assert.notEqual(thingKey('Group A'),thingKey('Group B'));assert.notEqual(thingKey('Blood to the lungs'),thingKey('Blood from the lungs'));assert.notEqual(thingKey('Glass'),thingKey('Gla'));assert.equal(thingKey('Gas'),'gas');ok();
{// The review status is gated only under --exit; a pinned textSha256 always. Checked against copies.
 const b=buildTemplate(water,waterIr),reviewed=(sha:string)=>({...b,entry:{...b.entry,facts:{status:'reviewed' as const,textSha256:sha}}});
 const draft=(sha?:string)=>({...b,entry:{...b.entry,facts:{status:'draft' as const,...(sha?{textSha256:sha}:{})}}});
 assert.equal(templateProblems(reviewed(b.textSha256)).problems.length,0,'control: reviewed facts with the right sha pass');
 caught(reviewed('0'.repeat(64)),/textSha256 is not/,'a stale textSha256');caught(draft('0'.repeat(64)),/textSha256 is not/,'a stale textSha256 on a draft');
 if(exit){caught(draft(b.textSha256),/facts are not reviewed/,'draft facts at the exit');caught(draft(),/textSha256 is not set/,'no textSha256 at the exit');}
 else{assert.equal(templateProblems(draft()).problems.length,0,'a draft with no pin passes before --exit');assert.equal(templateProblems(draft(b.textSha256)).problems.length,0,'a draft pinned to its text passes before --exit');}
 assert.notEqual(buildTemplate(water,swap(waterIr,'Holds most of','Holds nearly all of')).textSha256,b.textSha256,'a text edit changes textSha256');
 assert.notEqual(buildTemplate({...water,title:'Water on the move'},waterIr).textSha256,b.textSha256,'a new gallery title changes textSha256');
 assert.equal(buildTemplate({...water,topics:['rain']},waterIr).textSha256,b.textSha256,'topics, which no reader sees, leave textSha256 alone');
 assert.equal(buildTemplate(water,swap(waterIr,'icon=tide','icon=lake')).textSha256,b.textSha256,'a picture swap leaves textSha256 alone');
 // Only authored text is pinned: an engine tour's words (tour_2, "Connected path: ...") are not, a story's are.
 const tour=b.project.architecture.flows.find(f=>!b.stories.includes(f.id));assert(tour,'the water cycle has an engine tour');
 const retoured=structuredClone(b.project.architecture);retoured.flows.find(f=>f.id===tour.id)!.label='A planner change';
 assert.equal(textSha256(b.entry.title,retoured,b.stories),b.textSha256,'a change to an engine tour\'s words leaves textSha256 alone');
 const relabelled=waterIr.replace(/^(story \S+ )"[^"]*"/m,'$1"Planted story label"');assert.notEqual(relabelled,waterIr,'planted edit applies: the story label');
 assert.notEqual(buildTemplate(water,relabelled).textSha256,b.textSha256,'planted: a change to an authored story\'s label changes textSha256');
 ok();}

{// Facts: each fault in a copy of the water cycle's facts file is caught, and the file as committed passes.
 // The edits below change the file on purpose, so they are judged without the manifest's facts pin (checked last).
 const unpin=(x:Built):Built=>({...x,entry:{...x.entry,facts:{...x.entry.facts,factsSha256:undefined}}});
 const b=unpin(buildTemplate(water,waterIr)),facts=readFacts('water-cycle'),edit2=(from:FactsFile,f:(x:FactsFile)=>void)=>{const x=structuredClone(from);f(x);return x;},edit=(f:(x:FactsFile)=>void)=>factProblems(b,edit2(facts,f));
 const has=(problems:string[],re:RegExp,what:string)=>{assert(problems.some(x=>re.test(x)),`planted: ${what} is caught (got: ${problems.join(' | ')||'nothing'})`);ok();};
 assert.deepEqual(factProblems(buildTemplate(water,waterIr),facts),[],'control: the water cycle\'s facts pass, with the manifest\'s facts pin');
 const ground=[...textItems(b).keys()].find(k=>k==='concept:ground')!;assert(ground,'the water cycle has a concept:ground text');
 has(edit(x=>{for(const f of x.facts)f.on=f.on.filter(k=>k!==ground);}),/no fact covers concept:ground/,'a text no fact covers');
 has(edit(x=>{x.facts[0].sources=[];}),/has no source/,'a fact with no source');
 has(edit(x=>{x.facts[0].sources=['nowhere'];}),/cites nowhere, which the file does not list/,'a fact citing an unlisted source');
 has(edit(x=>{x.sources.push({id:'spare',title:'Spare',by:'Nobody',url:'https://example.org/'});}),/source spare backs no fact/,'a source that backs no fact');
 has(edit(x=>{x.sources[0].url=x.sources[0].url.replace('https:','http:');}),/needs an https URL/,'a source without an https URL');
 has(edit(x=>{x.facts[0].on.push('concept:nowhere');}),/covers concept:nowhere, which this template does not have/,'a fact covering text the template lacks');
 has(edit(x=>{x.template='vaccine';}),/names template vaccine/,'a facts file for another template');
 has(edit(x=>{x.facts.push({...x.facts[0]});}),/fact ids are unique/,'a repeated fact id');
 has(edit(x=>{x.facts[0].note=' ';}),/note, if any, has at most 400/,'an empty note');
 {// facts.factsSha256 pins the claims and the sources: a changed claim or link is caught, a note or formatting is not.
  const pinned={...b,entry:{...b.entry,facts:{...b.entry.facts,factsSha256:factsSha256(facts)}}};
  assert.deepEqual(factProblems(pinned,facts),[],'control: a facts file pinned to its sha passes');
  assert.deepEqual(factProblems(pinned,JSON.parse(JSON.stringify(facts,null,4)) as FactsFile),[],'control: reformatting the file leaves its sha alone');
  assert.deepEqual(factProblems(pinned,edit2(facts,x=>{x.facts[0].note='Look closely.';})),[],'control: a note is guidance, not a fact, and leaves the sha alone');
  has(factProblems(pinned,edit2(facts,x=>{x.facts[0].claim+=' Planted.';})),/factsSha256 is not the facts file's sha256/,'a claim changed after the pin');
  has(factProblems(pinned,edit2(facts,x=>{x.sources[0].url+='?planted';})),/factsSha256 is not the facts file's sha256/,'a source link changed after the pin');}
 const pinned=unpin(buildTemplate(water,swap(waterIr,'Holds most of Earth\'s water.','Holds 97% of Earth\'s water.')));
 has(factProblems(pinned,facts),/concept:ocean says "97%", but no fact that covers it states that number/,'a number no covering fact states');
 const stated=structuredClone(facts);stated.facts.find(f=>f.on.includes('concept:ocean'))!.claim+=' Some round it to 97%.';
 assert.deepEqual(factProblems(pinned,stated),[],'control: the number, once a covering fact states it, passes');
 assert.deepEqual(numbersIn('Two-thirds of 535 members, 10 days, 96.5%, one task, G3P'),['two','thirds','535','10','96.5%','3'],'numbersIn reads digits and number words, not "one"');ok();
 assert.deepEqual(['sixty votes','millions of viewers','fifteen minutes','ninety-five','twenty-one','zero','a single step','thousands','Second chamber'].map(numbersIn),
  [['sixty'],['millions'],['fifteen'],['ninety-five'],['twenty-one'],['zero'],['single'],['thousands'],[]],'planted: teens, tens, compounds, plurals, zero and single are numbers; an ordinal is not');
 has(factProblems(unpin(buildTemplate(water,swap(waterIr,'Holds most of Earth\'s water.','Holds millions of cubic kilometres of water.'))),facts),/concept:ocean says "millions"/,'a plural number word no covering fact states');
 // The owner's sheet holds every fact's checkbox, every source link and every narrated step, escaped.
 const sheet=sheetHtml([{built:b,facts}]);
 assert.equal((sheet.match(/<input type="checkbox" data-fact="/g)??[]).length,facts.facts.length,'the sheet has one checkbox per fact');
 for(const s of facts.sources)assert(sheet.includes(`href="${esc(s.url)}"`),`the sheet links ${s.url}`);
 for(const s of b.steps)assert(sheet.includes(esc(s.text!)),`the sheet shows the step "${s.text}"`);
 const hostile=structuredClone(facts);hostile.facts[0].claim='<script>alert(1)</script>';
 assert(!sheetHtml([{built:b,facts:hostile}]).includes('<script>alert'),'planted: a claim is escaped in the sheet');ok();
 // The 9:16 still (WS-F step 4, plan risk 18): each fault in a copy of a good record is caught, and the record passes.
 const still:Still={id:'water-cycle',file:'water-cycle.jpg',textSha256:b.textSha256,fileSha256:'0'.repeat(64),tree:'planted',lens:b.project.presentation.lens??null,step:4,of:6,node:'rain',frame:677,frames:1134,size:'1080x1920',labelPx:30,smallestPx:12,labels:9};
 const stillsCaught=(edit:Partial<Still>|null,re:RegExp,what:string)=>{const problems=stillProblems([b],{stills:edit===null?[]:[{...still,...edit}]});assert(problems.some(x=>re.test(x)),`planted: ${what} is caught (got: ${problems.join(' | ')||'nothing'})`);ok();};
 assert.deepEqual(stillProblems([b],{stills:[still]}),[],'control: a still of this text, drawn from other bytes (a wave merge\'s positions), passes');
 stillsCaught(null,/no 9:16 still/,'a template with no still');
 stillsCaught({textSha256:'f'.repeat(64)},/shows other text/,'a still of other text');
 stillsCaught({lens:'shallow'},/played with the shallow lens/,'a still played with the shallow lens');
 stillsCaught({size:'1080x1080'},/not the 9:16 video's 1080x1920/,'a still that is not 9:16');
 stillsCaught({labelPx:MIN_LABEL_PX-.1},new RegExp(`under ${MIN_LABEL_PX} px`),'a current label under the bar');
 assert(stillProblems([b],{stills:[still,still]}).some(x=>/two stills/.test(x))&&stillProblems([],{stills:[still]}).some(x=>/not built/.test(x)),'planted: two stills for one template, and a still for no template, are caught');ok();
 const jpeg=Buffer.from('planted still').toString('base64'),withStill=sheetHtml([{built:b,facts}],'',new Map([['water-cycle',{still,jpeg}]]));
 assert(withStill.includes(`<img src="data:image/jpeg;base64,${jpeg}"`)&&withStill.includes('data-readable="water-cycle"'),'the sheet shows the still inline, with its readability box');
 assert(!sheet.includes('data:image/jpeg')&&sheet.includes('No still of the 9:16 video'),'control: a sheet without a still says so');ok();}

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
 await assert.rejects(loadTemplate('plate-tectonics',get,open),/not in the gallery/,'planted: an id the index does not list is refused');
 await assert.rejects(loadTemplate('../examples/tauri',get,open),/not in the gallery/,'planted: a path is refused');
 assert(!asked.some(u=>u!=='/templates/index.json'),'a refused id is never fetched');
 const p=await loadTemplate('water-cycle',get,open);assert.equal(p.architecture.view?.kind,'cycle');assert.equal(p.version,2);ok();}
{// With the default fetch, the index is fetched once and shared (the chip asks on every topic change); a failure is
 // not kept, so the next call tries again.
 const realFetch=globalThis.fetch,index=readFileSync(`${OUT}/index.json`,'utf8');let calls=0,up=false;
 globalThis.fetch=(async()=>{calls++;return new Response(up?index:'down',{status:up?200:503});}) as typeof fetch;
 try{
  await assert.rejects(templateCards(),/could not be loaded/,'planted: a failed index fetch rejects');
  up=true;const [a,b]=await Promise.all([templateCards(),templateCards()]);assert.deepEqual(a,cards);assert.equal(a,b);await templateCards();
  assert.equal(calls,2,'the failed fetch is retried, then the index is fetched once and shared');
 }finally{globalThis.fetch=realFetch;}
 ok();}
{// The module the chip and the gallery import stays light: types only, and import() for the parser and the loader.
 // A value import, a value re-export (`export {x} from`, `export * from`) and a side-effect import all count.
 const light=(src:string)=>[...src.matchAll(/^\s*(?:import|export)\s+(?!type\b)[^;'"]*?\bfrom\s*['"]([^'"]+)['"]|^\s*import\s*['"]([^'"]+)['"]/gm)].map(m=>m[1]??m[2]);
 assert.deepEqual(light(readFileSync('lib/studio/templates.ts','utf8')),[],'lib/studio/templates.ts has no value import');
 assert.deepEqual(light("import type {A} from './a';\nexport type {B} from './b';\nconst p=import('./c');\nimport {parseProject} from './project';\nexport {prepareProject} from './prepare';\nexport * from './x';\nimport './side';"),
  ['./project','./prepare','./x','./side'],'planted: value imports, re-exports and side-effect imports are caught, types and import() are not');ok();}
{// Section 7: no template file in a JS chunk.
 assert.deepEqual(templateImports('components/studio/x.tsx',"import cards from '@/public/templates/index.json';\nconst t=import('../../templates/vaccine.ir?raw');\nimport {templateCards} from '@/lib/studio/templates';\nfetch('/templates/index.json');"),
  ['components/studio/x.tsx imports @/public/templates/index.json','components/studio/x.tsx imports ../../templates/vaccine.ir?raw'],'planted: a template file imported into app code is caught, the module and a fetch are not');
 const found=['app','lib','components'].flatMap(codeFiles);assert(found.length>100,'the scan read the app code');
 assert.deepEqual(found.flatMap(f=>templateImports(f,readFileSync(f,'utf8'))),[],'no file under app/, lib/ or components/ imports a template file');ok();}

// ---- The real templates.
const all=buildTemplates(),files=builtFiles(all),waiting:string[]=[],report:string[]=[];
let factCount=0,factsPinned=0;
for(const b of all.built){
 const {problems,waiting:w}=templateProblems(b),facts=readFacts(b.entry.id);
 const unpinned=exit&&b.entry.facts.factsSha256===undefined?[`${b.entry.id}: facts.factsSha256 is not set; pin it to the reviewed facts file's sha256 (${factsSha256(facts)})`]:[];
 assert.deepEqual([...problems,...factProblems(b,facts),...unpinned],[],`${b.entry.id} passes every gate`);
 if(b.entry.facts.factsSha256===factsSha256(facts))factsPinned++;
 factCount+=facts.facts.length;
 waiting.push(...w);
 const parsed=parseProject(b.file);assert.deepEqual(parsed,b.project,`${b.entry.id} opens through parseProject unchanged`);
 report.push(`${b.entry.id} ${b.card.kind} ${b.schedule.steps.length} steps ${b.seconds916.toFixed(1)} s ${Buffer.byteLength(b.file)} B (${b.planner})`);
 ok();
}
{// The owner's sheet for all of them: every fact's checkbox, note and covered words, every source link and step.
 const items=all.built.map(b=>({built:b,facts:readFacts(b.entry.id)})),sheet=sheetHtml(items);
 for(const {built:b,facts:f} of items){
  const id=b.entry.id,section=sheet.slice(sheet.indexOf(`<section id="t-${id}"`),sheet.indexOf('</section>',sheet.indexOf(`<section id="t-${id}"`)));
  assert(section.length>0&&section.includes(`data-facts="${factsSha256(f)}"`),`${id}: the sheet has its section, keyed by its facts' sha256`);
  assert.equal((section.match(/<input type="checkbox" data-fact="/g)??[]).length,f.facts.length,`${id}: one checkbox per fact`);
  for(const x of f.facts)if(x.note)assert(section.includes(`<b>Look closely:</b> ${esc(x.note)}`),`${id}: the sheet shows fact ${x.id}'s note`);
  assert.equal((section.match(/<b>Look closely:<\/b>/g)??[]).length,f.facts.filter(x=>x.note).length,`${id}: a note only where a fact has one`);
  for(const s of f.sources)assert(section.includes(`href="${esc(s.url)}"`),`${id}: the sheet links ${s.url}`);
  for(const s of b.steps)assert(section.includes(esc(s.text!)),`${id}: the sheet shows the step "${s.text}"`);
  const words=section.slice(section.indexOf('<ol class="facts">'),section.indexOf('</ol>',section.indexOf('<ol class="facts">')));
  for(const [key,texts] of textItems(b))for(const t of texts.filter(t=>!b.project.architecture.nodes.some(n=>`concept:${n.id}`===key&&n.label===t)&&!b.project.architecture.flows.some(x=>`story:${x.id}`===key&&x.label===t)))
   assert(words.includes(`<q>${esc(t)}</q>`),`${id}: under its facts, the sheet quotes the reader's words "${t}" (${key})`);
 }
 ok();}
{// Planted, on a folder seeded from this build: one changed byte, one missing file and one extra file are each caught,
 // and the folder as built passes. Then the same functions run on public/templates.
 const dir=mkdtempSync(join(tmpdir(),'check-templates-'));
 try{
  for(const [n,text] of files)writeFileSync(`${dir}/${n}`,text);
  assert.deepEqual([staleFiles(files,dir),strayFiles(files,dir)],[[],[]],'control: a folder as built has no stale or stray file');
  const [[first,text],[second]]=[...files];
  writeFileSync(`${dir}/${first}`,`${text.slice(0,-2)}x\n`);rmSync(`${dir}/${second}`);writeFileSync(`${dir}/extra.json`,'{}\n');
  assert.deepEqual(staleFiles(files,dir),[first,second],'planted: a changed byte and a missing file differ from the rebuild');
  assert.deepEqual(strayFiles(files,dir),['extra.json'],'planted: a file no template builds is caught');
 }finally{rmSync(dir,{recursive:true,force:true});}
 ok();
 assert.equal(indexProblems(`[${' '.repeat(MAX_INDEX)}]`).length,1,'planted: an index over 4 KB is caught');ok();}
assert.deepEqual(staleFiles(files,OUT),[],'every built file is byte-equal to a rebuild (run: npm run build:templates)');
assert.deepEqual(strayFiles(files,OUT),[],`${OUT} holds only built files`);
assert.deepEqual(unusedDrawn(readDrawn(),all.built),[],`${SHAPES_FILE} draws only names a template plans`);
{const extra=readdirSync(SOURCE).filter(n=>n.endsWith('.facts.json')&&!all.built.some(b=>`${b.entry.id}.facts.json`===n));assert.deepEqual(extra,[],`${SOURCE} holds a facts file for each template and no other`);}
assert.deepEqual(indexProblems(all.index),[],`the gallery index is at most ${MAX_INDEX} B`);
assert.deepEqual(parseTemplateCards(all.index),all.built.map(b=>b.card) as TemplateCard[],'the gallery index reads back card for card');
ok();
assert(all.built.length>=2&&checks>30,'the check measured something');
console.log(`PASS: templates${exit?' --exit':''}: ${checks} checks; ${all.built.length} templates (${report.join('; ')}); planted controls caught: icon= on every concept, raw shape ids, shape names, planned shapes on their icon, drawn names registered, shape count, stale drawn names${exit?', registered shapes left on their icon':''}, flowId, warnings, kind, pop-ups, the follow lens, file size, steps, words, dwell, 60 s, speed, picture shares, stand-in repeats, same-thing key, topics, text hash, engine tours unpinned, stale pins, facts pins${exit?', review status':''}, fact coverage, numbers, sources, the review sheet, matcher, index parse, index fetch cache, index size, stale files, stray files, id check, light module, template files in app code; gallery index ${Buffer.byteLength(all.index)} B.`);
if(waiting.length)console.log(`stand-in repeats, listed until --exit (a named deviation from icon-variety section 6; V6's marks never reach a template): ${waiting.join('; ')}.`);
const onIcon=all.built.flatMap(b=>b.pictures.filter(p=>p.shape&&!p.drawn).map(p=>`${b.entry.id}/${p.concept}=${p.shape}`));
console.log(`shapes: ${all.built.flatMap(b=>b.pictures.filter(p=>p.drawn)).length} drawn; ${onIcon.length} planned, on their library icon until they pass${onIcon.length?` (${onIcon.join(', ')})`:''}.`);
console.log(`facts: ${factCount} facts in ${all.built.length} templates, each with a source; ${all.built.filter(b=>b.entry.facts.status==='reviewed').length} of ${all.built.length} templates reviewed (gated under --exit); ${all.built.filter(b=>b.entry.facts.textSha256===b.textSha256).length} pinned to their text, ${factsPinned} to their facts.`);
