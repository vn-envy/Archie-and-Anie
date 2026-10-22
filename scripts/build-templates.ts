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

/** `shape=@<name>` → `shape=cs_<id>`, through KIT_SHAPE_NAMES (approved, not retired), on statement lines only: a
 *  comment line (`#`, as parseIr skips it) is left as written. An unknown name stops the build: a concept switches to
 *  a shape only once its batch is approved. A source never writes a shape id itself (`shape=cs_…`), so a redraw or a
 *  retirement needs only a rebuild (D19). */
export function resolveShapeNames(text:string,where:string):string{
 return text.split('\n').map((line,i)=>line.trimStart().startsWith('#')?line:line.replace(/\bshape=(@?)([^\s"]*)/g,(_,at:string,name:string)=>{
  if(!at)throw new Error(`${where}:${i+1}: write a kit shape by name, shape=@<name>, not shape=${name}.`);
  if(!Object.hasOwn(KIT_SHAPE_NAMES,name))throw new Error(`${where}:${i+1}: no approved kit shape is named ${name}.`);
  return `shape=${KIT_SHAPE_NAMES[name]}`;
 })).join('\n');
}

/** p3-icon-variety.md V2, the narrow same-thing key: lower case, punctuation to spaces, "a", "an" and "the" dropped,
 *  plurals folded (-ies, -es after ch/sh/ss/x, a final -s but not -ss; words of 3 letters or fewer are kept). Nothing
 *  else is dropped. This is the draft that WS-A step 4.13 ships as lib/ir/icon-variety.ts (`thingKey`, quoted in
 *  docs/evaluations/icon-variety-2026-10-21/README.md), copied exactly; check-templates imports that module once it
 *  lands. Equal, non-empty keys name the same thing. */
const singular=(w:string)=>w.length<=3?w:w.replace(/ies$/,'y').replace(/(ch|sh|ss|x)es$/,'$1').replace(/([^s])s$/,'$1');
export const thingKey=(label:string)=>label.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').trim().split(' ')
 .filter(w=>w&&!['a','an','the'].includes(w)).map(singular).join(' ');

/** Every label, description and say a reader sees, in document order: what `facts.textSha256` pins (3.14). The
 *  gallery card's title comes first, since readers see it before the diagram's own title. A shape swap changes ids,
 *  not this text, so it needs no new fact review. `topics` are matching phrases that no reader sees, so they are not
 *  pinned. */
export function templateText(galleryTitle:string,a:Architecture):string[]{
 return [galleryTitle,a.title,a.summary,...a.nodes.flatMap(n=>[n.label,n.description]),...a.edges.flatMap(e=>[e.label,e.say??'']),
  ...a.boundaries.map(b=>b.label),...a.flows.flatMap(f=>[f.label,f.description,f.say??'']),...a.notes];
}
export const textSha256=(galleryTitle:string,a:Architecture)=>createHash('sha256').update(JSON.stringify(templateText(galleryTitle,a))).digest('hex');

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
export type Built=Schedule&{entry:TemplateEntry;project:Project;file:string;card:TemplateCard;warnings:string[];textSha256:string};

/** One template: its source text in, the built project, its file bytes and its gallery card out. Throws on a source
 *  that cannot be a template; check-templates gates the rest (warnings, kind, timing, narration, size, facts). */
export function buildTemplate(entry:TemplateEntry,source:string):Built{
 const where=`templates/${entry.ir}`;
 const ir=parseIr(resolveShapeNames(source,where));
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
 return {...s,entry,project:p,file:`${JSON.stringify(p,null,1)}\n`,card,warnings,textSha256:textSha256(entry.title,p.architecture)};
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
 const built=readEntries(root).map(e=>buildTemplate(e,readFileSync(`${root}/${SOURCE}/${e.ir}`,'utf8')));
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
 for(const x of b.built)console.log(`${x.entry.id}: ${x.card.kind}, ${x.card.steps} steps, ${x.seconds916.toFixed(2)} s at 9:16, ${Buffer.byteLength(x.file)} B, ${x.warnings.length} warnings, text sha256 ${x.textSha256}`);
 if(check){
  if(stale.length||stray.length){console.error(`build-templates --check: ${[...stale.map(n=>`${n} differs from a rebuild`),...stray.map(n=>`${n} is not built from templates/`)].join('; ')}.`);process.exit(1);}
  console.log(`build-templates --check: ${files.size} files match a rebuild.`);
 }else{
  if(stray.length){console.error(`build-templates: ${OUT} holds files no template builds: ${stray.join(', ')}. Remove them by hand.`);process.exit(1);}
  mkdirSync(OUT,{recursive:true});for(const [n,text] of files)writeFileSync(`${OUT}/${n}`,text);
  console.log(`build-templates: wrote ${files.size} files to ${OUT} (${stale.length} changed).`);
 }
}
