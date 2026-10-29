import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import type {Architecture} from '../lib/architecture/model.ts';
import {compileIr} from '../lib/ir/compile.ts';
import {parseIr} from '../lib/ir/text.ts';
import {KIT_SHAPE_NAMES} from '../lib/shapes/registry.ts';
import {project,type Presentation,type Project} from '../lib/studio/project.ts';
import {STORY_TIMING,narrationDwell,stepPlan,storySchedule,type ScheduleStep,type StepPlan} from '../lib/studio/story-schedule.ts';
import {playerConfig} from '../lib/studio/story-player.ts';
import {TEMPLATE_ID,TEMPLATE_KINDS,TEMPLATE_SUBJECTS,type TemplateCard,type TemplateEntry} from '../lib/studio/templates.ts';
import {timeline} from '../lib/studio/video-layout.ts';

/** Builds the tier-0 templates (P3 plan 3.14, D19, WS-F step 1): each templates/<id>.ir, with `shape=@<name>` resolved
 *  through the registry's current names, is compiled with compileIr. Every concept names its library icon with icon=,
 *  and a kit shape with shape=@<name> on top, so no resolver runs (compileIr resolves only a concept without icon=:
 *  lib/ir/icons.ts resolveConcept). The manifest's presentation is applied, and the result is written as a version-2
 *  project to public/templates/<id>.archie.json, with the gallery index public/templates/index.json (TemplateCard[]).
 *
 *    node --import tsx scripts/build-templates.ts           writes the files
 *    node --import tsx scripts/build-templates.ts --check   writes nothing; exits 1 if a file differs from a rebuild
 *
 *  check-templates.ts imports buildTemplates and runs the gates. The output depends only on the sources and the code:
 *  no clock, no network, no model. */
export const SOURCE='templates',OUT='public/templates';
export const NEW_PRESENTATION:Presentation={mode:'story',afterStory:true,focus:true,popups:true,loop:true,dwell:{}};
/** The owner-approved shape names (Q28): the only names a template may plan. The integrator's file; read only. */
export const SPEC_LIST='scripts/fixtures/resolver/spec-list.json',SHAPES_FILE=`${SOURCE}/shapes.json`;
const specList=JSON.parse(readFileSync(SPEC_LIST,'utf8')) as {persons:string[];specs:string[]};
/** Every name a concept may write as shape=@<name>: the planned P3 names and every registered name (the P2 six). */
export const PLANNED:ReadonlySet<string>=new Set([...specList.persons,...specList.specs,...Object.keys(KIT_SHAPE_NAMES)]);
/** The shape names the templates draw (templates/shapes.json `drawn`). Every other planned name falls back to the
 *  concept's library icon. WS-F lists a name here once its shape has passed and is registered, so that a registry
 *  change on another stream never changes a built template by itself; the final build after the shape cutoff lists
 *  every planned name that passed (fast track, section 2). */
export function readDrawn(root='.'):ReadonlySet<string>{
 const data=JSON.parse(readFileSync(`${root}/${SHAPES_FILE}`,'utf8')) as {drawn?:unknown};
 if(!Array.isArray(data.drawn)||data.drawn.some(n=>typeof n!=='string'))throw new Error(`${SHAPES_FILE}: list the drawn shape names as "drawn": [...].`);
 return new Set(data.drawn as string[]);
}
/** One concept's picture as the source names it: its library icon, and the kit shape it plans, if any. `drawn` says
 *  whether this build draws the shape; otherwise the concept is drawn with its icon. */
export type Picture={concept:string;icon:string;shape?:string;drawn:boolean};

/** `shape=@<name>` on statement lines (a comment line, `#`, as parseIr skips it, is left as written):
 *  - a drawn name becomes `shape=cs_<id>` through KIT_SHAPE_NAMES (approved, not retired), and stops the build if no
 *    registered shape has that name;
 *  - any other planned name is taken out, so the concept is drawn with its library icon (a planned shape not yet
 *    passed falls back to its icon by name);
 *  - a name that is not planned stops the build, and so does a raw shape id (`shape=cs_…`): a source never writes an
 *    id, so a redraw or a retirement needs only a rebuild (D19).
 *  Returns the text for parseIr and each concept's planned shape. */
export function resolveShapeNames(text:string,where:string,drawn:ReadonlySet<string>=readDrawn()):{text:string;planned:Map<string,{name:string;drawn:boolean}>}{
 const planned=new Map<string,{name:string;drawn:boolean}>();
 const out=text.split('\n').map((line,i)=>line.trimStart().startsWith('#')?line:line.replace(/\s*\bshape=(@?)([^\s"]*)/g,(all:string,at:string,name:string)=>{
  if(!at)throw new Error(`${where}:${i+1}: write a kit shape by name, shape=@<name>, not shape=${name}.`);
  if(!PLANNED.has(name))throw new Error(`${where}:${i+1}: no approved or planned kit shape is named ${name}.`);
  const concept=/^\s*concept\s+(\S+)/.exec(line)?.[1]??`line ${i+1}`,draw=drawn.has(name);
  if(draw&&!Object.hasOwn(KIT_SHAPE_NAMES,name))throw new Error(`${where}:${i+1}: ${SHAPES_FILE} draws ${name}, but no approved kit shape is named ${name}.`);
  planned.set(concept,{name,drawn:draw});
  return draw?all.replace(/shape=@\S*/,`shape=${KIT_SHAPE_NAMES[name]}`):'';
 })).join('\n');
 return {text:out,planned};
}

/** p3-icon-variety.md V2, the narrow same-thing key: lower case, punctuation to spaces, "a", "an" and "the" dropped,
 *  plurals folded (-ies, -es after ch/sh/ss/x, a final -s but not -ss; words of 3 letters or fewer are kept). Nothing
 *  else is dropped. This is the draft that WS-A step 4.13 ships as lib/ir/icon-variety.ts (`thingKey`, quoted in
 *  docs/evaluations/icon-variety-2026-10-21/README.md), copied exactly; check-templates imports that module once it
 *  lands. Equal, non-empty keys name the same thing. */
const singular=(w:string)=>w.length<=3?w:w.replace(/ies$/,'y').replace(/(ch|sh|ss|x)es$/,'$1').replace(/([^s])s$/,'$1');
export const thingKey=(label:string)=>label.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').trim().split(' ')
 .filter(w=>w&&!['a','an','the'].includes(w)).map(singular).join(' ');

/** Every label, description, say and slot caption the template's author wrote, in document order: what
 *  `facts.textSha256` pins (3.14). The gallery card's title comes first, since readers see it before the diagram's own
 *  title. The slot captions (at= and slot=, such as a timeline's ticks) come last, in concept order; an engine's
 *  default caption ("STAGE 1") is not the template's text. Of the flows, only the authored stories (`stories`, the
 *  source's story ids) are pinned: the tours the engine adds (tour_2 and on, "Connected path: ...") are built from the
 *  pinned labels, so a change to the tour planner does not send every template back to the owner. A shape swap changes
 *  ids, not this text, so it needs no new fact review. `topics` are matching phrases that no reader sees, so they are
 *  not pinned. */
export function templateText(galleryTitle:string,a:Architecture,stories:readonly string[]):string[]{
 const slots=a.view?.slots??{};
 return [galleryTitle,a.title,a.summary,...a.nodes.flatMap(n=>[n.label,n.description]),...a.edges.flatMap(e=>[e.label,e.say??'']),
  ...a.boundaries.map(b=>b.label),...a.flows.filter(f=>stories.includes(f.id)).flatMap(f=>[f.label,f.description,f.say??'']),...a.notes,
  ...a.nodes.filter(n=>Object.hasOwn(slots,n.id)).map(n=>`${n.id}: ${slots[n.id]}`)];
}
export const textSha256=(galleryTitle:string,a:Architecture,stories:readonly string[])=>createHash('sha256').update(JSON.stringify(templateText(galleryTitle,a,stories))).digest('hex');

/** The story's steps with D17's narration rule: a step's text is its say= (the flow's for the first step, the arriving
 *  edge's after it), and its dwell is stepDwell if set, else max(node dwell, the say read at 2.5 words a second rounded
 *  up to half a second) capped at 20 s, else the node's dwell. It stands in until WS-D's stepPlan is built, which
 *  returns null today; once stepPlan returns steps, the build uses those. */
export function narratedSteps(p:Project):StepPlan[]|null{
 const a=p.architecture,flow=a.flows.find(f=>f.id===p.flowId),edges=new Map(a.edges.map(e=>[e.id,e]));
 const tour=flow?.edgeIds.map(id=>edges.get(id)).filter(e=>!!e)??[];
 if(!flow||!tour.length)return null;
 const order:[string,string|null,string|undefined][]=[[tour[0].source,null,flow.say],...tour.map(e=>[e.target,e.id,e.say] as [string,string,string|undefined])];
 return order.map(([node,edge,say])=>{
  const nodeDwell=p.presentation.dwell[node]||STORY_TIMING.defaultDwell,set=p.presentation.stepDwell?.[flow.id]?.[edge??'^start'];
  return {node,edge,dwell:set??(say!==undefined?narrationDwell(say,nodeDwell):nodeDwell),...(say!==undefined?{text:say}:{})};
 });
}

export type Schedule={steps:StepPlan[];schedule:{steps:ScheduleStep[];total:number};seconds916:number;planner:'stepPlan'|'narratedSteps'};
/** A project's story as its video plays it at its own speed: the steps, the schedule (storySchedule) and the 9:16
 *  video's length with its title, hold and end cards (video-layout timeline()). */
export function scheduleOf(p:Project):Schedule{
 const planned=stepPlan(p),steps=planned??narratedSteps(p)??[];
 const schedule=storySchedule({...playerConfig(p,'story'),steps});
 return {steps,schedule,seconds916:timeline(schedule.total/(p.speed||1)).total,planner:planned?'stepPlan':'narratedSteps'};
}
export type Built=Schedule&{entry:TemplateEntry;project:Project;file:string;card:TemplateCard;warnings:string[];textSha256:string;
 pictures:Picture[];stories:string[]};

/** One template: its source text in, the built project, its file bytes and its gallery card out. Throws on a source
 *  that cannot be a template; check-templates gates the rest (warnings, kind, timing, narration, size, facts). */
export function buildTemplate(entry:TemplateEntry,source:string,drawn:ReadonlySet<string>=readDrawn()):Built{
 const where=`templates/${entry.ir}`;
 const named=resolveShapeNames(source,where,drawn),ir=parseIr(named.text);
 if(ir.version!==2)throw new Error(`${where}: a template is IR version 2.`);
 // icon= on every concept, a shape on top: a concept with shape= and no icon= would be resolved (hintFor and
 // classifyIcon), and a retired shape's concept goes back to this icon (WS-F step 5).
 const bare=ir.concepts.filter(c=>!c.icon);
 if(bare.length)throw new Error(`${where}: every concept names its art with icon= (and shape=@<name> on top); ${bare.map(c=>c.id).join(', ')} do not.`);
 const {architecture,warnings}=compileIr(ir);
 const p=project(architecture,undefined,{...NEW_PRESENTATION,...entry.presentation});
 if(entry.flowId!==undefined){
  if(!architecture.flows.some(f=>f.id===entry.flowId))throw new Error(`${where}: the manifest's flowId ${entry.flowId} is not a story of this template.`);
  p.flowId=entry.flowId;
 }
 const s=scheduleOf(p);
 const card:TemplateCard={id:entry.id,title:entry.title,subject:entry.subject,kind:entry.kind,seconds916:Math.round(s.seconds916*10)/10,steps:s.schedule.steps.length,...(entry.topics?{topics:entry.topics}:{})};
 const pictures=ir.concepts.map(c=>{const plan=named.planned.get(c.id);return {concept:c.id,icon:c.icon!,...(plan?{shape:plan.name}:{}),drawn:!!plan?.drawn};});
 const stories=ir.stories.map(x=>x.id);
 return {...s,entry,project:p,file:`${JSON.stringify(p,null,1)}\n`,card,warnings,textSha256:textSha256(entry.title,p.architecture,stories),pictures,stories};
}

// ---- Facts: every claim a reader sees, with its sources (fast track 1.5; plan WS-F step 4).
/** One source: what it is, who publishes it, and where to read it. `where` names the part that holds the fact. */
export type FactSource={id:string;title:string;by:string;url:string;where?:string};
/** One fact to confirm: the claim in plain words, the text it covers (`on`), and its sources. `note`, if any, tells
 *  the reviewer what to look at closely (a source that may not say it all, a plain-English choice); the sheet shows it
 *  under the fact. */
export type Fact={id:string;claim:string;on:string[];sources:string[];note?:string};
/** templates/<id>.facts.json. */
export type FactsFile={template:string;sources:FactSource[];facts:Fact[]};
/** What `facts.factsSha256` pins: the facts file as the owner reviewed it, every claim, the text each covers and every
 *  source (title, publisher, URL and where), so a claim or a link cannot change after sign-off without sending the
 *  template back. Notes are guidance to the reviewer, not facts, and are left out. Formatting does not count. */
export const factsSha256=(f:FactsFile)=>createHash('sha256').update(JSON.stringify({template:f.template,sources:f.sources,facts:f.facts.map(x=>({id:x.id,claim:x.claim,on:x.on,sources:x.sources}))})).digest('hex');
export const factsPath=(id:string,root='.')=>`${root}/${SOURCE}/${id}.facts.json`;
export const readFacts=(id:string,root='.')=>JSON.parse(readFileSync(factsPath(id,root),'utf8')) as FactsFile;
/** The text a fact can cover, by key, each with what it holds: `summary`; `concept:<id>` (its label, description and
 *  slot caption); `rel:<edge id>` (its label and say); `story:<id>` (an authored story's label, description and say).
 *  Titles and lane names are names, not claims: they are pinned by textSha256 but need no fact. Every key must be
 *  covered by at least one fact. */
export function textItems(b:Pick<Built,'project'|'stories'>):Map<string,string[]>{
 const a=b.project.architecture,slots=a.view?.slots??{},items=new Map<string,string[]>();
 const add=(key:string,texts:(string|undefined)[])=>{const t=texts.filter((x):x is string=>!!x?.trim());if(t.length)items.set(key,t);};
 add('summary',[a.summary]);
 for(const n of a.nodes)add(`concept:${n.id}`,[n.label,n.description,slots[n.id]]);
 for(const e of a.edges)add(`rel:${e.id}`,[e.label,e.say]);
 for(const f of a.flows)if(b.stories.includes(f.id))add(`story:${f.id}`,[f.label,f.description,f.say]);
 return items;
}
/** The numbers in a text: digit runs (with a decimal part or %) and number words: zero to nineteen, the tens with or
 *  without a unit ("sixty", "ninety-five"), the large words and their plurals ("millions"), fractions, and "single",
 *  "twice", "double" and "triple". Each must appear in the claim of a fact that covers that text ("every number has a
 *  source"). "one" alone is left out: it is mostly a pronoun. Ordinals ("second") are not counted. */
const UNIT='one|two|three|four|five|six|seven|eight|nine';
const NUMBER=new RegExp(`\\d+(?:[.,]\\d+)?%?|\\b(?:(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:-(?:${UNIT}))?|zero|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|hundreds?|thousands?|millions?|billions?|trillions?|dozens?|half|halves|thirds?|quarters?|single|twice|double|triple)\\b`,'gi');
export const numbersIn=(text:string)=>[...new Set([...text.matchAll(NUMBER)].map(m=>m[0].toLowerCase()))];
/** Everything wrong with a template's facts file, as sentences. */
export function factProblems(b:Pick<Built,'project'|'stories'|'entry'>,f:FactsFile):string[]{
 const id=b.entry.id,out:string[]=[],items=textItems(b);
 if(f.template!==id)out.push(`${id}: its facts file names template ${f.template}`);
 const sources=new Map<string,FactSource>(),used=new Set<string>(),factIds=new Set<string>();
 for(const s of f.sources??[]){
  if(!/^[a-z0-9][a-z0-9-]{0,40}$/.test(s.id??'')||sources.has(s.id))out.push(`${id}: source ids are unique, lowercase and hyphenated (${s.id})`);
  if(!s.title?.trim()||!s.by?.trim())out.push(`${id}: source ${s.id} needs a title and a publisher (by)`);
  if(!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(?:\/\S*)?$/i.test(s.url??''))out.push(`${id}: source ${s.id} needs an https URL`);
  sources.set(s.id,s);
 }
 for(const x of f.facts??[]){
  if(!/^[a-z0-9][a-z0-9-]{0,20}$/.test(x.id??'')||factIds.has(x.id))out.push(`${id}: fact ids are unique, lowercase and short (${x.id})`);
  factIds.add(x.id);
  if(!x.claim?.trim()||x.claim.length>400)out.push(`${id}: fact ${x.id} needs a claim of at most 400 characters`);
  if(x.note!==undefined&&(!x.note.trim()||x.note.length>400))out.push(`${id}: fact ${x.id}'s note, if any, has at most 400 characters`);
  if(!x.on?.length)out.push(`${id}: fact ${x.id} covers no text`);
  for(const k of x.on??[])if(!items.has(k))out.push(`${id}: fact ${x.id} covers ${k}, which this template does not have`);
  if(!x.sources?.length)out.push(`${id}: fact ${x.id} has no source`);
  for(const s of x.sources??[]){if(!sources.has(s))out.push(`${id}: fact ${x.id} cites ${s}, which the file does not list`);used.add(s);}
 }
 for(const s of sources.keys())if(!used.has(s))out.push(`${id}: source ${s} backs no fact; remove it`);
 const pin=b.entry.facts.factsSha256;
 if(pin!==undefined&&pin!==factsSha256(f))out.push(`${id}: facts.factsSha256 is not the facts file's sha256 (${factsSha256(f)}); a claim or a source changed after the sheet, so the owner reviews it again`);
 for(const [key,texts] of items){
  const covering=(f.facts??[]).filter(x=>x.on?.includes(key));
  if(!covering.length){out.push(`${id}: no fact covers ${key} ("${texts.join(' / ')}")`);continue;}
  const claimed=new Set(covering.flatMap(x=>numbersIn(x.claim??'')));
  for(const n of texts.flatMap(numbersIn))if(!claimed.has(n))out.push(`${id}: ${key} says "${n}", but no fact that covers it states that number`);
 }
 return out;
}

/** The manifest, checked for the fields the build reads. */
export function readEntries(root='.'):TemplateEntry[]{
 const entries=JSON.parse(readFileSync(`${root}/${SOURCE}/index.json`,'utf8')) as TemplateEntry[];
 if(!Array.isArray(entries)||!entries.length)throw new Error(`${SOURCE}/index.json: list the templates.`);
 const seen=new Set<string>();
 for(const e of entries){
  if(!TEMPLATE_ID.test(e.id)||seen.has(e.id))throw new Error(`${SOURCE}/index.json: template ids are unique, lowercase and hyphenated (${e.id}).`);
  seen.add(e.id);
  if(e.ir!==`${e.id}.ir`)throw new Error(`${SOURCE}/index.json: ${e.id}'s source is ${e.id}.ir.`);
  if(!(TEMPLATE_SUBJECTS as readonly string[]).includes(e.subject)||!(TEMPLATE_KINDS as readonly string[]).includes(e.kind))throw new Error(`${SOURCE}/index.json: ${e.id} has an unknown subject or kind.`);
  if(typeof e.title!=='string'||!e.title.trim()||e.title.length>100)throw new Error(`${SOURCE}/index.json: ${e.id} needs a title of at most 100 characters.`);
  if(e.facts?.status!=='draft'&&e.facts?.status!=='reviewed')throw new Error(`${SOURCE}/index.json: ${e.id} needs facts.status draft or reviewed.`);
 }
 return entries;
}

/** Every template and the gallery index, built in memory. */
export function buildTemplates(root='.'):{built:Built[];index:string}{
 const drawn=readDrawn(root);
 const built=readEntries(root).map(e=>buildTemplate(e,readFileSync(`${root}/${SOURCE}/${e.ir}`,'utf8'),drawn));
 return {built,index:`${JSON.stringify(built.map(b=>b.card),null,1)}\n`};
}
/** The files the build owns under public/templates, by name. */
export const builtFiles=(b:{built:Built[];index:string})=>new Map<string,string>([...b.built.map(x=>[`${x.entry.id}.archie.json`,x.file] as [string,string]),['index.json',b.index]]);
/** The built files that `dir` lacks, or holds with other bytes. check-templates runs this on a planted folder and then
 *  on public/templates; `--check` below uses it too. */
export const staleFiles=(files:ReadonlyMap<string,string>,dir:string)=>[...files].filter(([n,text])=>!existsSync(`${dir}/${n}`)||readFileSync(`${dir}/${n}`,'utf8')!==text).map(([n])=>n);
/** The files in `dir` that no template builds. */
export const strayFiles=(files:ReadonlyMap<string,string>,dir:string)=>existsSync(dir)?readdirSync(dir).filter(n=>!files.has(n)).sort():[];

if(import.meta.url===pathToFileURL(process.argv[1]??'').href){
 const check=process.argv.includes('--check'),b=buildTemplates(),files=builtFiles(b);
 const stray=strayFiles(files,OUT),stale=staleFiles(files,OUT);
 for(const x of b.built){
  const waiting=x.pictures.filter(p=>p.shape&&!p.drawn),ready=waiting.filter(p=>Object.hasOwn(KIT_SHAPE_NAMES,p.shape!));
  console.log(`${x.entry.id}: ${x.card.kind}, ${x.card.steps} steps, ${x.seconds916.toFixed(2)} s at 9:16, ${Buffer.byteLength(x.file)} B, ${x.warnings.length} warnings, text sha256 ${x.textSha256}, facts sha256 ${factsSha256(readFacts(x.entry.id))}`);
  console.log(`  shapes drawn: ${x.pictures.filter(p=>p.drawn).map(p=>`${p.concept}=${p.shape}`).join(', ')||'none'}; on their icon until they pass: ${waiting.map(p=>`${p.concept}=${p.shape}`).join(', ')||'none'}${ready.length?`; registered now, so list them in ${SHAPES_FILE} to draw them: ${ready.map(p=>p.shape).join(', ')}`:''}`);
 }
 if(check){
  if(stale.length||stray.length){console.error(`build-templates --check: ${[...stale.map(n=>`${n} differs from a rebuild`),...stray.map(n=>`${n} is not built from templates/`)].join('; ')}.`);process.exit(1);}
  console.log(`build-templates --check: ${files.size} files match a rebuild.`);
 }else{
  if(stray.length){console.error(`build-templates: ${OUT} holds files no template builds: ${stray.join(', ')}. Remove them by hand.`);process.exit(1);}
  mkdirSync(OUT,{recursive:true});for(const [n,text] of files)writeFileSync(`${OUT}/${n}`,text);
  console.log(`build-templates: wrote ${files.size} files to ${OUT} (${stale.length} changed).`);
 }
}
