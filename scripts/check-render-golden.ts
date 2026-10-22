import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {renderSvg,renderHtml,edgeRoutes,layout,systemLayout,type RenderOptions,type ComponentPalette} from '../lib/architecture/render.ts';
import {geometry} from '../lib/architecture/geometry.ts';
import {parsePath,pathPoints} from '../lib/architecture/path.ts';
import {routeEdges} from '../lib/architecture/routing.ts';
import {packetShape,packetRoles,packetLegend} from '../lib/architecture/shapes.ts';
import {sample} from '../lib/architecture/sample.ts';
import type {Architecture} from '../lib/architecture/model.ts';
import {isSoftwareDiagram} from '../lib/architecture/software.ts';
import {project,parseProject,type Project} from '../lib/studio/project.ts';
import {presentationSvg,renderPresentation,renderStill,publicProject} from '../lib/studio/presentation.ts';
import {readmeSvg} from '../lib/studio/readme-svg.ts';
import {cardSvg,carouselPages} from '../lib/studio/card.ts';
import {playerConfig,mountStory} from '../lib/studio/story-player.ts';
import {adoptPlayer,playerSource} from '../lib/studio/share-page.ts';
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
 *  people see.
 *  P3 (docs/strategy/p3-explain-anything-plan.md, WS-0a, D10, D37) adds:
 *  - the version-2 golden, scripts/fixtures/render-golden-v2.json: the same 28 variants of P2's two version-2 fixtures,
 *    recorded once at a3cff9d (scripts/fixtures/p3-pins.json pins its sha256);
 *  - the D10 substitution: the page and embed variants are digested with the inlined player replaced by the text they
 *    were recorded with (render-golden/player-golden.txt, never re-based), so a mountStory edit cannot move them; at
 *    the pin the substitution is asserted to be the identity for every input;
 *  - the layout seams: the dispatcher is the system layout for every input, a kinded view's stub engine draws the
 *    system layout, and the router, packet and path seams change nothing;
 *  - D37's GPU scan over app, components and lib (lib/explainer is P4's): no WebGL context, no navigator.gpu, no
 *    GPU type name.
 *  Run: node --import tsx scripts/check-render-golden.ts */

const FIXTURE='scripts/fixtures/render-golden.json',DIR='scripts/fixtures/render-golden',FIXTURE_V2='scripts/fixtures/render-golden-v2.json';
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

/** P2's version-2 fixtures (cs_ shapes, subject general, rep): cs-civic and the water cycle as resolver 'domain'
 *  compiled it at the pin, frozen as a project so resolver tuning never moves a rendering pin. */
export function goldenInputsV2():Input[]{
 return [{name:'cs-civic.v2.archie.json',p:parseProject(readFileSync('scripts/fixtures/projects/cs-civic.v2.archie.json','utf8')),software:false},
  {name:'water-cycle-domain.v2.archie.json',p:parseProject(readFileSync(`${DIR}/water-cycle-domain.v2.archie.json`,'utf8')),software:false}];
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
/** The variants that inline the story player (presentation.ts renderPresentation). */
export const PLAYER_VARIANTS=['page','embed','page-nobadge','embed-nobadge'];
const PINNED_PLAYER=`${DIR}/player-golden.txt`;
/** D10: `html` with its inlined player replaced by the pinned text, through the same adoptPlayer the switch matrix uses
 *  (share-page.ts). Throws if the page holds no player, so the substitution can never silently do nothing. */
export function pinPlayer(html:string,pinned=readFileSync(PINNED_PLAYER,'utf8')):string{
 if(playerSource(html)===null)throw new Error('This page inlines no story player to substitute.');
 return adoptPlayer(html,`const player=(${pinned})(document.getElementById('stage'),config,`);
}
type Digests=Record<string,Record<string,string>>;
/** Digests per input, the player variants after the D10 substitution; and the inputs whose bytes it changed. */
function digestsOf(inputs:Input[],pinned:string):{digests:Digests;moved:string[]}{
 const moved:string[]=[];
 const digests=Object.fromEntries(inputs.map(({name,p})=>[name,Object.fromEntries(Object.entries(goldenOutputs(p)).map(([k,v])=>{
  if(!PLAYER_VARIANTS.includes(k))return [k,sha256(v)];
  const sub=pinPlayer(v,pinned);if(sub!==v)moved.push(`${name} ${k}`);return [k,sha256(sub)];}))]));
 return {digests,moved};
}
export function goldenDigests():{v1:Digests;v2:Digests;moved:string[];player:string}{
 const pinned=readFileSync(PINNED_PLAYER,'utf8'),v1=digestsOf(goldenInputs(),pinned),v2=digestsOf(goldenInputsV2(),pinned);
 return {v1:v1.digests,v2:v2.digests,moved:[...v1.moved,...v2.moved],player:sha256(mountStory.toString())};
}

/** Modules that draw. None may import lib/explain or read the flag: honest rendering is driven by data
 *  (`Architecture.subject`), never by the switch. lib/studio/shares.ts is deliberately absent: its publish rule is
 *  policy, not rendering. node-art.ts and copy.ts arrive with WS-D and are guarded from the day they exist. */
const GUARDED=['lib/architecture/render.ts','lib/architecture/shapes.ts','lib/architecture/isometry-assets.ts','lib/architecture/node-art.ts','lib/architecture/kit-art.ts','lib/architecture/palette.ts','lib/architecture/software.ts',
 ...['geometry','path','scaffold'].map(n=>`lib/architecture/${n}.ts`),
 ...['presentation','card','readme-svg','story-player','video-export','export','project','copy','post-kit','story-schedule','captions','templates','prepare','kit-client'].map(n=>`lib/studio/${n}.ts`)];
// P3's scaffold.ts arrives with WS-C and is guarded from the day it exists.
const LATER=new Set(['lib/architecture/node-art.ts','lib/studio/copy.ts','lib/architecture/scaffold.ts']),TREES=['lib/art','lib/shapes','lib/architecture/layouts'];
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

/** D37: what a module does with the GPU, or [] when it leaves it alone. Type names only, because "GPU" is plain
 *  catalogue text ("Accelerator / GPU", "GPU/TPU"). */
export function gpuUses(source:string):string[]{
 const found:string[]=[];
 if(/\bgetContext\s*\(\s*['"`]webgl/.test(source))found.push('opens a WebGL context');
 if(/\bnavigator\s*\.\s*gpu\b/.test(source))found.push('reads navigator.gpu');
 for(const m of source.matchAll(/\bGPU[A-Z]\w*/g))found.push(`names ${m[0]}`);
 return found;
}
function gpuScan(){
 assert.deepEqual(gpuUses(`const gl=canvas.getContext('webgl2');`),['opens a WebGL context']);
 assert.deepEqual(gpuUses(`const g=c.getContext("webgl",{alpha:false});`),['opens a WebGL context']);
 assert.deepEqual(gpuUses(`const a=await navigator.gpu.requestAdapter();`),['reads navigator.gpu']);
 assert.deepEqual(gpuUses(`let d:GPUDevice;`),['names GPUDevice']);
 assert.deepEqual(gpuUses(`label:"Accelerator / GPU",meaning:"Use for GPU/TPU.",c.getContext('2d')`),[],'plain GPU text and a 2D canvas pass');
 const files=['app','components','lib'].flatMap(walk).filter(f=>!f.startsWith('lib/explainer/'));
 const bad=files.flatMap(f=>gpuUses(readFileSync(f,'utf8')).map(u=>`${f} ${u}`));
 assert.deepEqual(bad,[],`P3 draws without a GPU (D37):\n${bad.join('\n')}`);
 assert(files.length>100,'the GPU scan read the source tree');
 return files.length;
}
/** The layout seams (P3 plan 3.4, 3.5, 3.9): with no view every caller gets the system layout, a kinded view's stub
 *  engine draws the system layout, and the router, packet and path seams change nothing. WS-C's check-layouts
 *  takes over the dispatcher identity once the engines exist. */
function seams(inputs:Input[]){
 let n=0;
 for(const {name,p} of inputs){
  const a=p.architecture;
  assert.deepEqual(layout(a,p.positions),systemLayout(a,p.positions),`${name}: the dispatcher is the system layout`);
  const g=geometry(a,p.positions),routes=edgeRoutes(a,p.positions),stats={fallbacks:[] as string[],relaxed:[] as string[]};
  assert.deepEqual(Object.fromEntries(g.paths),routes,`${name}: geometry() routes what the renderer draws`);
  assert.deepEqual(g.routeStats.fallbacks,[],`${name}: no fallbacks`);
  const plain=routeEdges(a,systemLayout(a,p.positions).points,stats),withOpts=routeEdges(a,systemLayout(a,p.positions).points,undefined,undefined,{});
  assert.deepEqual([...withOpts],[...plain],`${name}: routeEdges with no fixed path is today's, in today's order`);
  for(const d of Object.values(routes))assert.deepEqual([parsePath(d)[0]?.from,...parsePath(d).map(s=>s.to)].filter(Boolean),pathPoints(d),`${name}: parsePath reads a route as pathPoints does`);
  assert.deepEqual(packetLegend(a,true),Object.entries(packetRoles).filter(([id])=>a.edges.some(e=>e.kind===id)),`${name}: the packet legend is today's`);
  assert.deepEqual(packetLegend(a,false),[]);
  for(const e of a.edges)assert.equal(packetShape(e.kind,{fill:'#123456',stroke:'#fff'},e.carries),packetShape(e.kind,{fill:'#123456',stroke:'#fff'}));
  n++;
 }
 for(const bad of ['M0 0 A5 5 0 0 1 9 9','M0 0 L4 4','M0 0 H4 C1 1 2 2 3 3','H4','M0 0 h4'])assert.throws(()=>parsePath(bad),Error,`parsePath refuses ${bad}`);
 // A kinded view: its stub engine draws the system layout without hand-placed positions, marked not built; a view that
 // fails its preconditions draws the same, marked precondition.
 const ring:Architecture={...sample,view:{kind:'cycle',loop:['browser','api','queue','worker','notify']}};
 const moved={browser:{x:900,y:900}},plainSvg=renderSvg(sample,{animated:true});
 assert.equal(layout(ring,moved).fallback,'not-built');assert.deepEqual({...layout(ring,moved),fallback:undefined},{...systemLayout(sample),fallback:undefined});
 assert.equal(layout({...sample,view:{kind:'cycle',loop:['browser','api','storage']}}).fallback,'precondition');
 assert.equal(layout({...sample,view:{kind:'cycle',engine:7 as 1,loop:['browser','api','queue','worker','notify']}}).fallback,'not-built','an engine this build lacks');
 assert.equal(renderSvg(ring,{animated:true,positions:moved}),plainSvg,'a kinded view drops positions and draws what the stub engine laid out');
 assert.equal(geometry(ring,moved),geometry(ring),'and stays in the geometry cache');
 // A fixed path is returned as it is, never searched; the other edges route as if it were absent.
 const pts=systemLayout(sample).points,d='M0 0 A100 100 0 0 1 200 0';
 const fixed=routeEdges(sample,pts,undefined,undefined,{fixed:new Map([['upload',{d,samples:[]}]])}),rest=routeEdges({...sample,edges:sample.edges.filter(e=>e.id!=='upload')},pts);
 assert.equal(fixed.get('upload'),d);assert.deepEqual([...fixed].filter(([id])=>id!=='upload'),[...rest]);
 return n;
}

function main(){
 if(process.argv.includes('--digests')){process.stdout.write(JSON.stringify(goldenDigests()));return;}
 const guarded=guard(),gpu=gpuScan();
 const inputs=goldenInputs();
 assert.equal(inputs.length,24,'20 saved projects and 4 non-software fixtures');
 for(const {name,p,software} of inputs)assert.equal(isSoftwareDiagram(p.architecture),software,`${name} ${software?'takes':'stays off'} the software branch`);
 const inputsV2=goldenInputsV2();
 for(const {name,p} of inputsV2)assert.equal(p.version,2,`${name} is a version-2 project`);
 const seamed=seams([...inputs,...inputsV2]);
 const recorded=JSON.parse(readFileSync(FIXTURE,'utf8')) as {base:string;digests:Digests};
 assert.equal(recorded.base,'8a68dbc','the digests are the base commit\'s');
 assert.deepEqual(Object.keys(recorded.digests),inputs.map(i=>i.name),'the fixture covers exactly these inputs');
 const recordedV2=JSON.parse(readFileSync(FIXTURE_V2,'utf8')) as {base:string;digests:Digests};
 assert.equal(recordedV2.base,'a3cff9d','the version-2 digests are the P3 pin\'s');
 assert.deepEqual(Object.keys(recordedV2.digests),inputsV2.map(i=>i.name),'the version-2 fixture covers exactly these inputs');
 const pins=JSON.parse(readFileSync('scripts/fixtures/p3-pins.json','utf8')) as {pin:string;playerGolden:string;goldenV2:string};
 assert.equal(sha256(readFileSync(PINNED_PLAYER,'utf8')),pins.playerGolden,'player-golden.txt is the pinned text (never re-based, D10)');
 assert.equal(sha256(readFileSync(FIXTURE_V2,'utf8')),pins.goldenV2,'render-golden-v2.json is the pinned file (re-based only by a "Re-base P3 pins" commit, D30)');
 const atPin=sha256(mountStory.toString())===pins.playerGolden;
 let outputs=0;
 for(const mode of ['off','on']){
  const run=spawnSync(process.execPath,[...process.execArgv,fileURLToPath(import.meta.url),'--digests'],{env:{...process.env,EXPLAIN:mode},encoding:'utf8',maxBuffer:64<<20});
  assert.equal(run.status,0,`EXPLAIN=${mode} pass failed:\n${run.stderr}`);
  const got=JSON.parse(run.stdout) as ReturnType<typeof goldenDigests>;
  const diff=(want:Digests,have:Digests)=>Object.entries(want).flatMap(([input,w])=>[...new Set([...Object.keys(w),...Object.keys(have[input]||{})])].filter(v=>w[v]!==have[input]?.[v]).map(v=>`${input} ${v}`));
  const changed=diff(recorded.digests,got.v1),changedV2=diff(recordedV2.digests,got.v2);
  assert.deepEqual(changed,[],`EXPLAIN=${mode}: these outputs differ from the base renders. Nothing in P2 or P3 may change them, and there is no --update:\n${changed.join('\n')}`);
  assert.deepEqual(changedV2,[],`EXPLAIN=${mode}: these version-2 outputs differ from the P3 pin's renders, and there is no --update:\n${changedV2.join('\n')}`);
  // At the pin the substitution must change nothing, so it is known to replace the player and only the player.
  if(atPin)assert.deepEqual(got.moved,[],`EXPLAIN=${mode}: at the pin the player substitution must be the identity:\n${got.moved.join('\n')}`);
  outputs=Object.values(got.v1).reduce((n,v)=>n+Object.keys(v).length,0);
 }
 const subs=(inputs.length+inputsV2.length)*PLAYER_VARIANTS.length;
 console.log(`PASS: render golden: ${inputs.length} inputs (20 saved projects and 4 non-software fixtures) × ${outputs/inputs.length} outputs, byte-identical to ${recorded.base}, and ${inputsV2.length} version-2 fixtures × ${outputs/inputs.length} outputs, byte-identical to ${recordedV2.base}, with EXPLAIN off and on; the ${subs} player variants digested with the pinned player (D10), ${atPin?'which at the pin is the identity':'the player having moved since the pin'}; ${seamed} inputs through the layout, router, packet and path seams; ${guarded} render modules never read the switch; ${gpu} source files hold no GPU code.`);
}
if(import.meta.url===pathToFileURL(process.argv[1]??'').href)main();
