import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {renderSvg,renderHtml,edgeRoutes,type RenderOptions,type ComponentPalette} from '../lib/architecture/render.ts';
import {isSoftwareDiagram} from '../lib/architecture/software.ts';
import {project,parseProject,type Project} from '../lib/studio/project.ts';
import {presentationSvg,renderPresentation,renderStill,publicProject} from '../lib/studio/presentation.ts';
import {readmeSvg} from '../lib/studio/readme-svg.ts';
import {cardSvg,carouselPages} from '../lib/studio/card.ts';
import {playerConfig} from '../lib/studio/story-player.ts';
import {architectureToIr,compileIr} from '../lib/ir/compile.ts';
import {parseIr,serializeIr} from '../lib/ir/text.ts';
import {importSource} from '../lib/import/index.ts';

/** The exit-5 referee (docs/strategy/p2-explain-foundation-plan.md, WS-0): every surface a saved project renders to
 *  stays byte-identical to what it was at the P2 base, with the explain switch off and on.
 *  - Inputs: the 20 saved projects (the 19 public/examples files, wrapped by project(), and the consistency article
 *    read through parseProject), plus four non-software fixtures in scripts/fixtures/render-golden/ that guard the
 *    renderer's non-software branch.
 *  - Outputs: the plan's 17 variants per input (22 digests: four palettes, page and embed, card and carousel), plus
 *    the six other ways lib/studio/shares.ts draws a share (page, embed and still without the badge, the still for an
 *    embed, the README image with the share's routes and drawing, with and without the badge): 28 sha256 digests.
 *  - Each pass runs in a fresh process with EXPLAIN=off, then EXPLAIN=on, so a module that read the flag when it was
 *    imported would show up too; both passes must equal scripts/fixtures/render-golden.json.
 *  - A static guard fails if a render module imports lib/explain or reads the flag at all.
 *  There is deliberately no --update: the digests were recorded once, at base, and a difference is a change to what
 *  people see. Run: node --import tsx scripts/check-render-golden.ts */

const FIXTURE='scripts/fixtures/render-golden.json',DIR='scripts/fixtures/render-golden';
type Input={name:string;p:Project;software:boolean};

/** The inputs, in a fixed order. */
export function goldenInputs():Input[]{
 const examples=readdirSync('public/examples').filter(n=>n.endsWith('.json')).sort().map(n=>{
  const saved=JSON.parse(readFileSync(`public/examples/${n}`,'utf8'));assert(saved.architecture,`${n} has an architecture`);
  return {name:`examples/${n}`,p:project(saved.architecture),software:true};
 });
 assert.equal(examples.length,19,'19 example projects');
 const text=(f:string)=>readFileSync(`${DIR}/${f}`,'utf8');
 const imported=(f:string,format:string)=>{const r=importSource(text(f));assert.equal(r.format,format,`${f} reads as ${format}`);assert.deepEqual(r.warnings,[],`${f} imports cleanly`);return r.architecture;};
 const icons=compileIr(parseIr(text('water-cycle-icons.ir')));assert.deepEqual(icons.warnings,[],'water-cycle-icons compiles cleanly');
 return [...examples,
  {name:'consistency.archie.json',p:parseProject(readFileSync('docs/evaluations/consistency-article/consistency.archie.json','utf8')),software:true},
  // Not counted in the 20: today's non-software v1 branch (render.ts, software=false), and the legacy IR path.
  {name:'science.mmd',p:project(imported('science.mmd','mermaid')),software:false},
  {name:'water-cycle-icons.ir',p:project(icons.architecture),software:false},
  {name:'water-cycle-legacy.ir',p:project(imported('water-cycle-legacy.ir','archie')),software:true},
  {name:'lesson-v1.archie.json',p:parseProject(text('lesson-v1.archie.json')),software:false}];
}

const URL_='https://x.test/s/'+'a'.repeat(32),ORIGIN='https://x.test',ID='a'.repeat(32);
const PALETTES:ComponentPalette[]=['light','dark','mono-light','mono-dark'];
/** Every surface for one project, by variant name. Options mirror the studio (diagram-studio.tsx `options`), the
 *  exports (export.ts) and the stored share renders (shares.ts `draw`, with check-share-render.ts's fixed meta). */
export function goldenOutputs(p:Project):Record<string,string>{
 const a=p.architecture;
 const studio:RenderOptions={dark:p.dark,componentPalette:p.componentPalette,nodePalettes:p.nodePalettes,positions:p.positions,flowId:p.flowId,speed:1};
 const routes=edgeRoutes(a,p.positions),svg=presentationSvg(p,routes),report=URL_+'/report',shareSvg=(p.speed||1)===1?svg:undefined;
 const page={url:URL_,preview:URL_+'/preview.png',origin:ORIGIN,ref:'shared-diagram',remixId:ID,routes,report,svg} as const;
 const embed={url:URL_,origin:ORIGIN,ref:'embed',embed:true,routes,report,svg} as const,still={url:URL_,origin:ORIGIN,id:ID,report};
 return {
  'svg':renderSvg(a,{...studio,animated:false,interactive:false}),
  'svg-animated':renderSvg(a,{...studio,animated:true}),
  'svg-canvas':renderSvg(a,{...studio,animated:true,interactive:true}),
  ...Object.fromEntries(PALETTES.map(c=>[`palette-${c}`,renderSvg(a,{...studio,animated:true,componentPalette:c})])),
  'mono':renderSvg(a,{...studio,mono:true}),
  'badge':renderSvg(a,{...studio,badge:true}),
  'html':renderHtml(a,studio),
  'presentation-svg':svg,
  'page':renderPresentation(p,{...page,badge:true}),
  'embed':renderPresentation(p,{...embed,badge:true}),
  // A share made on a plan whose tier has no badge (shares.ts: tiers[plan.tier].badge).
  'page-nobadge':renderPresentation(p,{...page,badge:false}),
  'embed-nobadge':renderPresentation(p,{...embed,badge:false}),
  'readme':readmeSvg(p),
  // The README image a share stores: its routes, and its drawing when the project plays at speed 1.
  'readme-share':readmeSvg(p,{badge:true,routes,svg:shareSvg}),
  'readme-share-nobadge':readmeSvg(p,{badge:false,routes,svg:shareSvg}),
  'still':renderStill(p,{...still,badge:true}),
  'still-embed':renderStill(p,{...still,badge:true,embed:true}),
  'still-nobadge':renderStill(p,{...still,badge:false}),
  'card':cardSvg(p),
  'carousel':carouselPages(p,URL_).join('\u0000'),
  'player':JSON.stringify(playerConfig(p)),
  'ir':serializeIr(architectureToIr(a)),
  // The builder still emits version 1, opening changes nothing, and the public copy (source.json, project.json) holds.
  'project':JSON.stringify(project(a)),
  'parse':JSON.stringify(parseProject(JSON.stringify(p))),
  'public':JSON.stringify(publicProject(p)),
 };
}
const sha256=(s:string)=>createHash('sha256').update(s,'utf8').digest('hex');
export function goldenDigests():Record<string,Record<string,string>>{
 return Object.fromEntries(goldenInputs().map(({name,p})=>[name,Object.fromEntries(Object.entries(goldenOutputs(p)).map(([k,v])=>[k,sha256(v)]))]));
}

/** Modules that draw. None may import lib/explain or read the flag: honest rendering is driven by data
 *  (`Architecture.subject`), never by the switch. lib/studio/shares.ts is deliberately absent: its publish rule is
 *  policy, not rendering. node-art.ts and copy.ts arrive with WS-D and are guarded from the day they exist. */
const GUARDED=['lib/architecture/render.ts','lib/architecture/shapes.ts','lib/architecture/isometry-assets.ts','lib/architecture/node-art.ts','lib/architecture/kit-art.ts','lib/architecture/palette.ts','lib/architecture/software.ts',
 ...['presentation','card','readme-svg','story-player','video-export','export','project','copy','post-kit'].map(n=>`lib/studio/${n}.ts`)];
const LATER=new Set(['lib/architecture/node-art.ts','lib/studio/copy.ts']),TREES=['lib/art','lib/shapes'];
const CODE=/\.(?:[mc]?[jt]s|tsx|jsx)$/;
const walk=(dir:string):string[]=>!existsSync(dir)?[]:readdirSync(dir).flatMap(n=>{const f=`${dir}/${n}`;return statSync(f).isDirectory()?walk(f):CODE.test(n)?[f]:[];});
/** What a module does with the switch, or [] when it leaves it alone. */
export function flagUses(source:string):string[]{
 const found:string[]=[];
 for(const m of source.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|\bimport\s+)['"]([^'"]+)['"]/g))if(/(?:^|\/)explain(?:\/|\.[mc]?[jt]sx?$|$)/.test(m[1]))found.push(`imports ${m[1]}`);
 if(/\bEXPLAIN\b/.test(source))found.push('names EXPLAIN');
 if(/\bexplain(?:For|Mode)\b/.test(source))found.push('calls the flag');
 return found;
}
function guard(){
 // The detector itself: what it must catch and what it must leave alone.
 assert.deepEqual(flagUses(`import {explainFor} from '../explain/flag.ts';`),['imports ../explain/flag.ts','calls the flag']);
 assert.deepEqual(flagUses(`const m=await import("@/lib/explain");`),['imports @/lib/explain']);
 assert.deepEqual(flagUses(`if(env.EXPLAIN==='on')x();`),['names EXPLAIN']);
 assert.deepEqual(flagUses(`import {x} from './explainer.ts';const explanation=1;// explains`),[]);
 const files=[...GUARDED.filter(f=>{if(existsSync(f))return true;assert(LATER.has(f),`${f} is guarded but missing: keep the list in step with the renderer`);return false;}),...TREES.flatMap(walk)];
 const bad=files.flatMap(f=>flagUses(readFileSync(f,'utf8')).map(u=>`${f} ${u}`));
 assert.deepEqual(bad,[],`render modules must never read the explain switch:\n${bad.join('\n')}`);
 return files.length;
}

function main(){
 if(process.argv.includes('--digests')){process.stdout.write(JSON.stringify(goldenDigests()));return;}
 const guarded=guard();
 const inputs=goldenInputs();
 assert.equal(inputs.length,24,'20 saved projects and 4 non-software fixtures');
 for(const {name,p,software} of inputs)assert.equal(isSoftwareDiagram(p.architecture),software,`${name} ${software?'takes':'stays off'} the software branch`);
 const recorded=JSON.parse(readFileSync(FIXTURE,'utf8')) as {base:string;digests:Record<string,Record<string,string>>};
 assert.equal(recorded.base,'8a68dbc','the digests are the base commit\'s');
 assert.deepEqual(Object.keys(recorded.digests),inputs.map(i=>i.name),'the fixture covers exactly these inputs');
 let outputs=0;
 for(const mode of ['off','on']){
  const run=spawnSync(process.execPath,[...process.execArgv,fileURLToPath(import.meta.url),'--digests'],{env:{...process.env,EXPLAIN:mode},encoding:'utf8',maxBuffer:64<<20});
  assert.equal(run.status,0,`EXPLAIN=${mode} pass failed:\n${run.stderr}`);
  const got=JSON.parse(run.stdout) as Record<string,Record<string,string>>;
  const changed=Object.entries(recorded.digests).flatMap(([input,want])=>[...new Set([...Object.keys(want),...Object.keys(got[input]||{})])].filter(v=>want[v]!==got[input]?.[v]).map(v=>`${input} ${v}`));
  assert.deepEqual(changed,[],`EXPLAIN=${mode}: these outputs differ from the base renders. Nothing in P2 may change them, and there is no --update:\n${changed.join('\n')}`);
  outputs=Object.values(got).reduce((n,v)=>n+Object.keys(v).length,0);
 }
 console.log(`PASS: render golden: ${inputs.length} inputs (20 saved projects and 4 non-software fixtures) × ${outputs/inputs.length} outputs, byte-identical to ${recorded.base} with EXPLAIN off and on; ${guarded} render modules never read the switch.`);
}
if(import.meta.url===pathToFileURL(process.argv[1]??'').href)main();
