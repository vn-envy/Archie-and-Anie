import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,mkdtempSync,readFileSync,readdirSync,rmSync,statSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {renderSvg,renderHtml,escapeXml,type ComponentPalette,type RenderOptions} from '../lib/architecture/render.ts';
import {nodeArt,libraryArt,artMarkup,artDataUri,componentColorsOf,type NodeArt} from '../lib/architecture/node-art.ts';
import {componentColors,diagramPalette} from '../lib/architecture/palette.ts';
import {catalog,iconIds,iconGroups,iconColors,nodeIcon,type IconId} from '../lib/architecture/icon-catalog.ts';
import {isometryShape} from '../lib/architecture/isometry-assets.ts';
import {iconShape,packetShape,packetRoles,carryRoles,packetLegend} from '../lib/architecture/shapes.ts';
import {isSoftwareIcon} from '../lib/architecture/software.ts';
import {CARRIES,type Architecture,type Carry,type Edge,type Node} from '../lib/architecture/model.ts';
import {artFor,artIdsOf} from '../lib/art/source.ts';
import {canonicalJson,csIdOf} from '../lib/shapes/id.ts';
import {pruneShapes} from '../lib/shapes/prune.ts';
import {KIT_SHAPES,KIT_SHAPE_NAMES,MAX_SHAPES,assertShapes} from '../lib/shapes/registry.ts';
import {shapeArt} from '../lib/shapes/compile.ts';
import {kitArt,KIT_ART_IDS} from '../lib/architecture/kit-art.ts';
import {ART_STATES,ShapeError,type ArtState,type CsId,type ShapeSpec} from '../lib/shapes/types.ts';
import {project,parseProject,needsV2,withV2,removeItem,insertComponent,cleanGraph,pickKitShape,type Project} from '../lib/studio/project.ts';
import {presentationSvg,publicProject,shareProblem,SHARE_LIMITS} from '../lib/studio/presentation.ts';
import {readmeSvg,readmeSvgProblem} from '../lib/studio/readme-svg.ts';
import {cardSvg} from '../lib/studio/card.ts';
import {caption} from '../lib/studio/post-kit.ts';
import {surfaceCopy,type SurfaceCopy} from '../lib/studio/copy.ts';
import {goldenInputs,goldenOutputs,flagUses} from './check-render-golden.ts';
import {ARCHITECTURE,ROLE_LABELS,SOFTWARE_LABELS,softwareCaptions,softwareIcons} from './lib/software-captions.ts';
import {parseIr} from '../lib/ir/text.ts';
import {compileIr,loadDomainResolver} from '../lib/ir/compile.ts';
import {importSource} from '../lib/import/index.ts';
import {resolveIcon} from '../lib/ir/resolve-icon.ts';
import {finishExplain} from '../lib/ir/explain.ts';
import {playerConfig} from '../lib/studio/story-player.ts';

/** WS-D's render-path checks (docs/strategy/p2-explain-foundation-plan.md, section 4 WS-D, exit criteria 4, 5 and 6):
 *  - nodeArt and artMarkup on the library path: every library icon draws exactly as isometry-assets did, colours
 *    and catalogue facts included, and D6's precedence holds;
 *  - surfaceCopy: today's words for every existing diagram, neutral ones for a general subject, and a grep that
 *    finds the words nowhere else in lib/ or components/;
 *  - Project v2, always on: round trips, version 1 staying strict, D17's tamper cases and D18's pruning, on the
 *    woodland lesson and on scripts/fixtures/projects/cs-civic.v2.archie.json (the registry gavel on its court),
 *    and a kit shape's label escaped where it is shown (a child process over a temporary registry);
 *  - the registry's art drawn at build time (lib/architecture/kit-art.json): equal to the compiler and to the bytes
 *    shapes-golden.json pins, current, and the only way a runtime module reaches kit-shape art;
 *  - exit 4 in Node (D11): every surface Node draws for cs-civic gives the same bytes twice, after a save and an open,
 *    and from the public copy, each holding the gavel's art for the state it shows, verbatim;
 *  - honest rendering (exit 6's captions) on hand-built `subject:'general'` diagrams and on cs-civic, on every surface
 *    Node draws, and a byte-level proof that the subject removes only what D3 names;
 *  - exit 6 itself: scripts/fixtures/ir/water-cycle.ir compiled with resolver 'domain' (WS-A) draws 0 software-family
 *    icons and 0 software captions on every surface Node draws, and each node.rep that finishExplain wrote (the data
 *    the studio's chips and shortlist show) is the resolver's own answer for that concept.
 *  - carries= packets (P3 plan D18, 3.9): a token replaces its edge's kind glyph in SMIL, in the player and in the
 *    legend, in its own colour, or in ink on a mono palette, where the outlines still differ; without one, today's.
 *  The browser half of exit 4, and of exit 6 (the studio, story, PNG and MP4 frames), is scripts/check-shapes-browser.mjs.
 *  Run: node --import tsx scripts/check-explain-render.ts */
let checks=0;const ok=()=>checks++;

// The escaping group runs this file again in a child process whose registry.ts and kit-art.ts read a temporary
// registry-data.json and kit-art.json, as scripts/check-explain.ts does. The child runs only its own checks.
const REGISTRY_CHILD='--registry-child';
const SWAP_REGISTRY='data:text/javascript,'+encodeURIComponent(`import {register} from 'node:module';register(${JSON.stringify('data:text/javascript,'+encodeURIComponent(
 'export async function resolve(s,c,next){const r=await next(s,c),e=process.env;return r.url===e.CHECK_EXPLAIN_REGISTRY?{...r,url:e.CHECK_EXPLAIN_REGISTRY_TEMP}:r.url===e.CHECK_EXPLAIN_KITART?{...r,url:e.CHECK_EXPLAIN_KITART_TEMP}:r;}'))});`);
if(process.argv[2]===REGISTRY_CHILD){registryChild();process.exit(0);}

// ---- Helpers. Function declarations, so the child above can use them too.
function sha(s:string){return createHash('sha256').update(s,'utf8').digest('hex');}
function node(id:string,extra:Partial<Node>={}):Node{return {id,label:id,kind:'service',description:`What ${id} does.`,evidence:'',...extra};}
function fixture(name:string){return readFileSync(`scripts/fixtures/render-golden/${name}`,'utf8');}
/** The woodland lesson (a non-software version-1 project with palettes, dwell, positions, a nested boundary and two
 *  flows), as WS-0 recorded it for the golden. */
function lesson():Project{return parseProject(fixture('lesson-v1.archie.json'));}
/** Throws the way parseProject refuses this value. */
function refused(v:unknown,why:RegExp,what:string){assert.throws(()=>parseProject(JSON.stringify(v)),(e:unknown)=>e instanceof Error&&why.test(e.message),what);}
const UNSUPPORTED=/not a supported Archie & Anie project/;
/** A saved file as the tamper cases edit it: plain JSON, any shape. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- tampering means writing what the types forbid
type Json=any;
/** What the studio's updateNode does (components/studio/diagram-studio.tsx): patch one node, remove the fields the
 *  patch sets to undefined, then drop kit shapes nothing uses. */
function studioPatch(p:Project,id:string,patch:Partial<Node>):Project{
 const change=(n:Node)=>{const next={...n,...patch};for(const k of Object.keys(patch) as (keyof Node)[])if(patch[k]===undefined)delete next[k];return next;};
 return {...p,architecture:pruneShapes({...p.architecture,nodes:p.architecture.nodes.map(n=>n.id===id?change(n):n)})};
}

// ---- nodeArt on the library path (D6, section 3.5): every icon draws as isometry-assets drew it at base.
/** isometry-assets.ts's body at the P2 base, over the art seam. artMarkup moved it verbatim; this keeps it honest. */
function baseShape(id:IconId,dark:boolean,active=false,animated=false,speed=1,mono=false){
 const state=`${mono?'mono-':''}${dark?'dark':'light'}${active&&!mono?'-active':''}` as ArtState;
 const asset=artFor(id)[state];
 if(!animated)return asset.clean;
 const rate=Number.isFinite(speed)&&speed>0?speed:1;
 const motion=rate===1?asset.animated:asset.animated.replace(/\b(dur|begin)="([\d.]+)s"/g,(_m,attr,value)=>`${attr}="${Number(value)/rate}s"`);
 return `<style>.aa-icon-still{display:none}@media(prefers-reduced-motion:reduce){.aa-icon-loop{display:none}.aa-icon-still{display:inline}}</style><g class="aa-icon-loop">${motion}</g><g class="aa-icon-still">${asset.clean}</g>`;
}
const PALETTES:ComponentPalette[]=['light','dark','mono-light','mono-dark'];
const groupOf=(id:string)=>Object.entries(iconGroups as Record<string,readonly string[]>).find(([,ids])=>ids.includes(id))?.[0]??null;
{
 let drawn=0;
 for(const id of iconIds){
  const art=libraryArt(id),entry=catalog[id];
  assert.deepEqual({key:art.key,source:art.source,label:art.label,family:art.family,group:art.group,kind:art.kind},{key:id,source:'library',label:entry.label,family:entry.family,group:groupOf(id),kind:entry.kind},`${id}: the catalogue's facts`);
  assert.equal(art.art(),artFor(id),`${id}: art through the seam`);
  assert.equal(libraryArt(id),art,'one entry per id');
  for(const dark of [false,true])for(const active of [false,true])for(const mono of [false,true])for(const animated of [false,true])for(const speed of animated?[1,1.5]:[1]){
   const want=baseShape(id,dark,active,animated,speed,mono);
   assert.equal(artMarkup(art,{dark,active,animated,speed,mono}),want,`${id} ${JSON.stringify({dark,active,animated,speed,mono})}`);
   assert.equal(isometryShape(id,dark,active,animated,speed,mono),want);assert.equal(iconShape(id,'#000','#000',dark,active,animated,speed,mono),want);drawn++;
  }
  for(const palette of PALETTES){
   const tokens=diagramPalette(palette.endsWith('dark'),palette),c=iconColors(id,palette.endsWith('dark'));
   const want={primary:tokens.mono?tokens.ink:c.primary,secondary:tokens.mono?tokens.muted:c.secondary,ink:tokens.ink,rim:tokens.packetRim};
   assert.deepEqual(componentColors(id,palette),want,`${id} ${palette}: componentColors as at base`);
   const byFamily=componentColorsOf(art.family,palette);
   assert.deepEqual([byFamily.primary,byFamily.ink,byFamily.rim],[want.primary,want.ink,want.rim],`${id} ${palette}: the family alone gives the drawn colours`);
   const uri=artDataUri(art,palette),prefix='data:image/svg+xml;charset=utf-8,';
   assert(uri.startsWith(prefix));assert.equal(decodeURIComponent(uri.slice(prefix.length)),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-65 -65 130 130">${artFor(id)[palette].clean}</svg>`,`${id} ${palette}: the thumbnail is the palette's state`);
  }
 }
 // The speed rule's edges: anything that is not a positive finite number plays at 1.
 for(const speed of [0,-1,NaN,Infinity,undefined,0.5,2])assert.equal(artMarkup(libraryArt('rain'),{dark:false,animated:true,speed}),baseShape('rain',false,false,true,speed));
 assert.equal(artMarkup(libraryArt('rain'),{dark:true}),artFor('rain').dark.clean,'defaults: still, inactive, colour');
 assert(drawn>=iconIds.length*20);
 ok();
}
{
 // D6 precedence: node.shape when the diagram holds that shape, then node.icon, then node.kind.
 const spec=(family:ShapeSpec['family'],label='Gavel'):ShapeSpec=>({kit:1,label,family,parts:[{p:'box',id:'head',w:2,h:1,d:1}]});
 const [x,y]=['cs_aaaaaaaaaaaa','cs_bbbbbbbbbbbb'] as CsId[];
 const key=(n:Node,a:Pick<Architecture,'shapes'>)=>nodeArt(n,a).key;
 assert.equal(key(node('a',{kind:'database'}),{}),'database','the kind');
 assert.equal(key(node('a',{kind:'database',icon:'tree'}),{}),'tree','the icon over the kind');
 assert.equal(key(node('a',{kind:'database',icon:'zz-none' as IconId}),{}),'database','an unknown icon falls back to the kind');
 assert.equal(key(node('a',{icon:'tree',shape:x}),{}),'tree','a shape the diagram lacks falls back');
 assert.equal(key(node('a',{icon:'tree',shape:x}),{shapes:{[y]:spec('amber')}}),'tree','another shape is not this one');
 assert.equal(key(node('a',{icon:'tree'}),{shapes:{[x]:spec('amber')}}),'tree','holding a shape draws nothing with it by itself');
 for(const [family,want] of [['blue','interface'],['violet','compute'],['teal','data'],['amber','operations']] as const){
  const art=nodeArt(node('a',{icon:'tree',kind:'pipeline',shape:x}),{shapes:{[x]:spec(family,`<${family}> & co`)}});
  assert.deepEqual({key:art.key,source:art.source,label:art.label,family:art.family,group:art.group,kind:art.kind},{key:x,source:'shape',label:`<${family}> & co`,family:want,group:null,kind:'pipeline'},`a ${family} shape`);
  assert.equal(typeof art.art,'function','a kit shape\'s art is read only when drawn (kit-art.ts)');
 }
 const mixed:Pick<Architecture,'nodes'|'shapes'>={nodes:[node('a',{icon:'tree'}),node('b',{shape:x,icon:'rain'}),node('c',{kind:'database'}),node('d',{shape:y,icon:'cloud'})],shapes:{[x]:spec('teal')}};
 const library=mixed.nodes.map(n=>nodeArt(n,mixed)).filter(a=>a.source==='library').map(a=>a.key);
 assert.deepEqual(artIdsOf(mixed),[...new Set(library)].sort(),'artIdsOf preloads exactly the library art nodeArt draws');
 ok();
}

// ---- surfaceCopy (section 3.11): today's words, the neutral ones, and the grep guard.
const TODAY:SurfaceCopy={cardKicker:'ARCHITECTURE WALKTHROUGH',cardFooter:'Architecture diagrams that tell the story',cardFallbackTitle:'Architecture diagram',
 videoKicker:'ARCHITECTURE, ANIMATED',videoEndLine:'Animate your own architecture',shareFallbackTitle:'Architecture diagram',boundary:'Architecture boundary',
 nestedBoundary:'Nested boundary',footerFallback:'Architecture overview',embedTitle:'Architecture animation'};
const GENERAL:SurfaceCopy={cardKicker:'HOW IT WORKS',cardFooter:'Animated diagrams that tell the story',cardFallbackTitle:'Diagram',videoKicker:'ANIMATED, STEP BY STEP',
 videoEndLine:'Animate your own diagram',shareFallbackTitle:'Diagram',boundary:'Group',nestedBoundary:'Nested group',footerFallback:'Overview',embedTitle:'Diagram animation'};
/** D12's software captions, as text a surface could show. */
{
 assert.deepEqual({...surfaceCopy()},TODAY,'no subject: today\'s literals, byte for byte');
 assert.deepEqual({...surfaceCopy(undefined)},TODAY);
 assert.deepEqual({...surfaceCopy('general')},GENERAL,'general: the neutral words');
 assert.equal(surfaceCopy('software' as 'general'),surfaceCopy(),'only general is general');
 assert(Object.isFrozen(surfaceCopy())&&Object.isFrozen(surfaceCopy('general')),'one shared copy each, never edited');
 for(const [k,v] of Object.entries(GENERAL)){
  assert(!ARCHITECTURE.test(v),`general ${k} never says architecture`);
  assert(!ROLE_LABELS.some(r=>v.toUpperCase().includes(r))&&!SOFTWARE_LABELS.has(v.toUpperCase()),`general ${k} is no role or software label`);
 }
 // The grep guard: these strings live in copy.ts and nowhere else in lib/ or components/.
 const CODE=/\.(?:[mc]?[jt]s|tsx|jsx)$/;
 const walk=(dir:string):string[]=>!existsSync(dir)?[]:readdirSync(dir).flatMap(n=>{const f=`${dir}/${n}`;return statSync(f).isDirectory()?walk(f):CODE.test(n)?[f]:[];});
 const files=[...walk('lib'),...walk('components')].map(f=>[f,readFileSync(f,'utf8')] as const);
 /** Not a WS-D file (plan section 8.3 names no owner for it). Its fallback is for a share with an empty title, which a
  *  project cannot have (titles are at least one character); the integrator decides whether it moves to copy.ts. */
 const KNOWN:Record<string,string[]>={'Architecture diagram':['lib/studio/oembed.ts']};
 for(const literal of new Set(Object.values(TODAY))){
  const found=files.filter(([,text])=>text.includes(literal)).map(([f])=>f).filter(f=>f!=='lib/studio/copy.ts');
  assert.deepEqual(found,KNOWN[literal]??[],`"${literal}" appears outside lib/studio/copy.ts`);
 }
 // And the surfaces that print them ask surfaceCopy for them.
 for(const [f,uses] of [['lib/architecture/render.ts',['surfaceCopy(a.subject)','words.boundary','words.nestedBoundary','surfaceCopy(a.subject).footerFallback']],
  ['lib/studio/card.ts',['surfaceCopy(a.subject).cardFallbackTitle','copy.cardKicker','copy.cardFooter']],['lib/studio/post-kit.ts',['surfaceCopy(subject).shareFallbackTitle']],
  ['lib/studio/video-export.ts',['surfaceCopy(a.subject)','words.videoKicker','words.videoEndLine']],['components/studio/diagram-studio.tsx',['surfaceCopy(a.subject).embedTitle']],
  ['components/studio/share-dialog.tsx',['captionFor(network, title, p.architecture.subject)']]] as const){
  const text=readFileSync(f,'utf8');for(const u of uses)assert(text.includes(u),`${f} uses ${u}`);
 }
 // The caption and the card, end to end.
 for(const network of ['x','linkedin','other'] as const){
  assert(caption(network,'').includes('"Architecture diagram"'),`${network}: an untitled diagram is an architecture diagram, as today`);
  assert(caption(network,' ','general').includes('"Diagram"')&&!ARCHITECTURE.test(caption(network,'','general')),`${network}: an untitled general one is a diagram`);
  assert.equal(caption(network,'The water cycle','general'),caption(network,'The water cycle'),'a title is a title');
 }
 const untitled=(subject?:'general')=>{const p=lesson();return {...p,architecture:{...p.architecture,title:' ',...(subject?{subject}:{})}} as Project;};
 assert(cardSvg(untitled()).includes('aria-label="Architecture diagram · Archie &amp; Anie"'));
 assert(cardSvg(untitled('general')).includes('aria-label="Diagram · Archie &amp; Anie"'));
 const flowless=(subject?:'general')=>({...lesson().architecture,flows:[],...(subject?{subject}:{})}) as Architecture;
 assert(renderHtml(flowless()).includes('· Architecture overview</span>'));
 assert(renderHtml(flowless('general')).includes('· Overview</span>')&&!ARCHITECTURE.test(renderHtml(flowless('general'))));
 ok();
}

// ---- Project v2 (D4, D17, D18), always on, over the registry (WS-C's six shapes since the wave-2 merge).
const REP={status:'needs-review',candidates:['sun','cloud'],domain:'science'} as const;
const base=lesson();
assert.equal(base.version,1);
/** The woodland lesson as version 2: marked general, with an icon report on the sun. */
function lessonV2():Project{
 const p=base;return withV2({...p,architecture:{...p.architecture,subject:'general',nodes:p.architecture.nodes.map(n=>n.id==='sun'?{...n,rep:{...REP,candidates:[...REP.candidates]}}:n)}});
}
{
 const v2=lessonV2(),text=JSON.stringify(v2),back=parseProject(text);
 assert.equal(v2.version,2);assert.deepEqual(back,v2,'parse → stringify → parse');assert.equal(JSON.stringify(back),text,'the same bytes');
 assert.equal(JSON.stringify(parseProject(JSON.stringify(back,null,2))),text,'a saved .archie.json (indented) opens to the same project');
 assert.deepEqual(Object.keys(back.architecture),['title','summary','nodes','edges','boundaries','flows','notes','subject'],'version 2 keys follow version 1\'s');
 assert.deepEqual(Object.keys(back.architecture.nodes[0]),['id','label','kind','icon','description','evidence','rep']);
 // Version 1 stays strict: a version-2 field in a version-1 file is refused, not ignored.
 const v1=(edit:(p:Json)=>void)=>{const p=structuredClone(base) as Json;edit(p);return p;};
 refused(v1(p=>{p.architecture.subject='general';}),UNSUPPORTED,'version 1 with subject');
 refused(v1(p=>{p.architecture.shapes={};}),UNSUPPORTED,'version 1 with shapes');
 refused(v1(p=>{p.architecture.nodes[0].shape='cs_aaaaaaaaaaaa';}),UNSUPPORTED,'version 1 with node.shape');
 refused(v1(p=>{p.architecture.nodes[0].rep=REP;}),UNSUPPORTED,'version 1 with node.rep');
 for(const version of [0,3,'2','1',null,1.5])refused({...v2,version},UNSUPPORTED,`version ${JSON.stringify(version)}`);
 {const none:Json={...v2};delete none.version;refused(none,UNSUPPORTED,'no version');}
 // Version 2's own fields are as closed as the rest.
 const v2edit=(edit:(p:Json)=>void)=>{const p=structuredClone(v2) as Json;edit(p);return p;};
 refused(v2edit(p=>{p.architecture.subject='software';}),UNSUPPORTED,'subject is general or absent');
 refused(v2edit(p=>{p.architecture.extra=1;}),UNSUPPORTED,'version 2 graphs are strict');
 refused(v2edit(p=>{p.architecture.nodes[1].html='<script/>';}),UNSUPPORTED,'version 2 nodes are strict');
 refused(v2edit(p=>{p.extra=1;}),UNSUPPORTED,'version 2 projects are strict');
 for(const [rep,what] of [[{...REP,status:'maybe'},'an unknown status'],[{...REP,candidates:['sun','cloud','rain','tree','lake']},'five candidates'],
  [{...REP,candidates:['not-an-icon']},'an unknown candidate'],[{...REP,domain:'x'.repeat(21)},'a long domain'],[{status:REP.status,candidates:[]},'no domain'],
  [{...REP,why:'x'},'an extra field'],[null,'null'],['exact','a string']] as [unknown,string][])
  refused(v2edit(p=>{p.architecture.nodes[0].rep=rep;}),UNSUPPORTED,`rep with ${what}`);
 assert.equal(parseProject(JSON.stringify(v2edit(p=>{p.architecture.nodes[0].rep={...REP,domain:null};}))).architecture.nodes[0].rep?.domain,null,'an unknown domain is null');
 assert.deepEqual(parseProject(JSON.stringify(v2edit(p=>{p.architecture.nodes[0].rep={status:'generic',candidates:[],domain:null};}))).architecture.nodes[0].rep,{status:'generic',candidates:[],domain:null});
 for(const shape of ['cs_123','CS_AAAAAAAAAAAA','cs_aaaaaaaaaaaaa','gavel','',5])refused(v2edit(p=>{p.architecture.nodes[0].shape=shape;}),UNSUPPORTED,`node.shape ${JSON.stringify(shape)}`);
 for(const k of ['gavel','__proto__','cs_','CS_AAAAAAAAAAAA'])refused(v2edit(p=>{p.architecture.shapes=JSON.parse(`{${JSON.stringify(k)}:{"kit":1}}`);}),UNSUPPORTED,`a shapes key ${k}`);
 // D17 over the registry as it stands: a shape the diagram uses must be a registry spec; one nothing uses is dropped.
 const absent='cs_000000000000' as CsId;assert(!Object.hasOwn(KIT_SHAPES,absent));
 refused(v2edit(p=>{p.architecture.nodes[0].shape=absent;}),/does not include/,'a node.shape with no spec');
 refused(v2edit(p=>{p.architecture.nodes[0].shape=absent;p.architecture.shapes={[absent]:{kit:1,label:'Fake',family:'amber',parts:[]}};}),/not in the kit/,'a spec not in the registry');
 for(const unused of [{kit:1,label:'Fake',family:'amber',parts:[]},5,null,'x'] as unknown[]){
  const dropped=parseProject(JSON.stringify(v2edit(p=>{p.architecture.shapes={[absent]:unused,cs_111111111111:unused};})));
  assert(!Object.hasOwn(dropped.architecture,'shapes'),'a shape no component uses is dropped, whatever it holds');assert.equal(dropped.version,2,'and the project stays version 2');
  assert.deepEqual(dropped,v2);
 }
 assert.equal(parseProject(JSON.stringify(v2edit(p=>{p.architecture.shapes={};}))).architecture.shapes,undefined,'an empty map goes too');
 // The other checks still run for version 2.
 refused(v2edit(p=>{p.architecture.edges[0].source='missing';}),/missing components/,'version 2 edges are checked');
 refused(v2edit(p=>{p.positions.missing={x:0,y:0};}),/missing components/,'version 2 positions are checked');
 refused(v1(p=>{p.presentation.dwell.tree=20;}),UNSUPPORTED,'the version-1 dwell maximum stays 7');assert.equal(parseProject(JSON.stringify(v2edit(p=>{p.presentation.dwell.tree=20;}))).presentation.dwell.tree,20,'a version-2 dwell of 20 is accepted (P3, D17)');
 ok();
}
{
 // needsV2 and project(): version 1 unless a version-2 field is used; nothing downgrades.
 const a=base.architecture;
 assert.equal(needsV2(a),false);
 for(const [extra,want] of [[{subject:'general'},true],[{shapes:{}},false],[{shapes:{cs_aaaaaaaaaaaa:{}}},true],[{subject:undefined},false]] as [Partial<Architecture>,boolean][])
  assert.equal(needsV2({...a,...extra} as Architecture),want,JSON.stringify(extra));
 assert.equal(needsV2({...a,nodes:[node('x',{shape:'cs_aaaaaaaaaaaa'})]}),true);assert.equal(needsV2({...a,nodes:[node('x',{rep:{status:'exact',candidates:[],domain:null}})]}),true);
 assert.equal(needsV2({...a,nodes:[node('x',{shape:undefined,rep:undefined})]}),false,'a key with no value is no field');
 assert.equal(project(a).version,1);assert.equal(project({...a,subject:'general'}).version,2);
 assert.equal(project({...a,shapes:{cs_aaaaaaaaaaaa:{} as ShapeSpec}}).version,1,'project() prunes first: an unused shape needs no version 2');
 assert(!Object.hasOwn(project({...a,shapes:{}}).architecture,'shapes'),'and leaves no empty map behind');
 const v2=lessonV2();assert.equal(withV2(v2),v2,'withV2 of a version-2 project is that project');
 assert.deepEqual(Object.keys(withV2(base)),Object.keys(base),'withV2 keeps the key order');
 // Never downgraded: the last version-2 field goes, the version stays.
 let p=removeItem(v2,'node','sun');p={...p,architecture:{...p.architecture,subject:undefined}};delete p.architecture.subject;
 assert.equal(needsV2(p.architecture),false);assert.equal(p.version,2);assert.deepEqual(parseProject(JSON.stringify(p)),p,'a version-2 project with no version-2 field opens');
 // cleanGraph prunes, and is the very same graph when there is nothing to prune.
 const clean=cleanGraph(a);assert.deepEqual(clean,a);assert(!Object.hasOwn(clean,'shapes'));
 assert(!Object.hasOwn(cleanGraph({...a,shapes:{cs_aaaaaaaaaaaa:{} as ShapeSpec}}),'shapes'));
 const held=cleanGraph({...a,nodes:a.nodes.map((n,i)=>i?n:{...n,shape:'cs_aaaaaaaaaaaa'}),shapes:{cs_aaaaaaaaaaaa:{} as ShapeSpec,cs_bbbbbbbbbbbb:{} as ShapeSpec}});
 assert.deepEqual(Object.keys(held.shapes!),['cs_aaaaaaaaaaaa'],'a used shape stays, an unused one goes');
 ok();
}
{
 // publicProject: subject, shapes and node.shape go out; rep stays in the editor; version 2 only when still needed.
 const v2=lessonV2(),pub=publicProject(v2);
 assert.equal(pub.version,2);assert.equal(pub.architecture.subject,'general');assert(!JSON.stringify(pub).includes('"rep"'),'no icon report leaves');
 assert.deepEqual(parseProject(JSON.stringify(pub)),pub,'the public copy opens (source.json, project.json)');
 const repOnly=publicProject(withV2({...base,architecture:{...base.architecture,nodes:base.architecture.nodes.map((n,i)=>i?n:{...n,rep:{...REP,candidates:[...REP.candidates]}})}}));
 assert.equal(repOnly.version,1,'a copy that loses its only version-2 field is version 1');assert.equal(JSON.stringify(repOnly),JSON.stringify(publicProject(base)),'byte for byte the version-1 copy');
 assert.equal(parseProject(JSON.stringify(repOnly)).version,1,'and opens under version 1\'s strict schema');
 assert.equal(JSON.stringify(publicProject(base)).includes('"version":1'),true);
 // SHARE_LIMITS.shapes (D17): at most 12 kit shapes in a public copy.
 assert.equal(SHARE_LIMITS.shapes,12);
 const withShapes=(n:number)=>({...v2,architecture:{...v2.architecture,shapes:Object.fromEntries(Array.from({length:n},(_,i)=>[`cs_${i.toString(16).padStart(12,'0')}`,{}]))}}) as Project;
 assert.equal(shareProblem(withShapes(12)),'');assert.match(shareProblem(withShapes(13)),/up to 12 kit shapes/);assert.equal(shareProblem(v2),'');
 ok();
}
// ---- cs-civic.v2 over the real registry (D4, D17, D18): the fixture opens, saves byte-stably and refuses tampering.
const CIVIC='scripts/fixtures/projects/cs-civic.v2.archie.json';
const civicText=readFileSync(CIVIC,'utf8');
const GAVEL=KIT_SHAPE_NAMES.gavel,BALLOT=KIT_SHAPE_NAMES.ballot_box;
const civic=()=>parseProject(civicText);
{
 // The ids WS-C froze at its merge (cb5a34d); the fixture draws its court with the gavel.
 assert.deepEqual([GAVEL,BALLOT,KIT_SHAPE_NAMES.hospital_bed],['cs_da0bcad3d85d','cs_4db69f1e87cc','cs_6fe5e93cf48b']);
 const p=civic();
 assert.equal(p.version,2);assert.equal(p.architecture.subject,'general');assert.equal(p.architecture.nodes.length,4);
 assert.deepEqual(Object.keys(p.architecture.shapes!),[GAVEL],'one kit shape, the gavel');
 assert.deepEqual(p.architecture.nodes.filter(n=>n.shape).map(n=>[n.id,n.shape]),[['court',GAVEL]]);
 assert.equal(canonicalJson(p.architecture.shapes![GAVEL]),canonicalJson(KIT_SHAPES[GAVEL]),'the registry spec, as written');
 assert.equal(JSON.stringify(p,null,2)+'\n',civicText,'the fixture is what the studio saves for it (open, then save)');
 const back=parseProject(JSON.stringify(p));assert.deepEqual(back,p,'parse → stringify → parse');
 const saved=JSON.stringify(back,null,2);assert.equal(JSON.stringify(parseProject(saved),null,2),saved,'save and open are byte-stable');
 // The spec is kept as written: another key order is the same spec and opens to the bytes it was saved with.
 const flipped={...back,architecture:{...back.architecture,shapes:{[GAVEL]:reverseKeys(back.architecture.shapes![GAVEL]) as ShapeSpec}}};
 assert.equal(JSON.stringify(parseProject(JSON.stringify(flipped))),JSON.stringify(flipped),'a spec in another key order opens as written');
 ok();
}
{
 // The D17 tamper cases on a copy of the fixture, and D18's unused key, dropped rather than refused.
 const p=civic(),edit=(fn:(v:Json)=>void)=>{const v=structuredClone(p) as Json;fn(v);return v;};
 const fake='cs_000000000000' as CsId;assert(!Object.hasOwn(KIT_SHAPES,fake));
 refused(edit(v=>{v.architecture.nodes[3].shape=fake;v.architecture.shapes={[fake]:v.architecture.shapes[GAVEL]};}),/not in the kit/,'an id not in the registry');
 for(const [what,fn] of [['one number changed',(v:Json)=>{const part=v.architecture.shapes[GAVEL].parts[0];const k=Object.keys(part).find(k=>typeof part[k]==='number')??'r';part[k]=(part[k]??0)+0.5;}],
  ['a changed label',(v:Json)=>{v.architecture.shapes[GAVEL].label='Hammer';}],['an extra part field',(v:Json)=>{v.architecture.shapes[GAVEL].parts[0].x=1;}],
  ['another kit major',(v:Json)=>{v.architecture.shapes[GAVEL].kit=2;}],['the ballot box\'s spec under the gavel\'s id',(v:Json)=>{v.architecture.shapes[GAVEL]=structuredClone(KIT_SHAPES[BALLOT]);}]] as const)
  refused(edit(fn),/differs/,`a registry id holding ${what}`);
 refused(edit(v=>{v.architecture.nodes[3].shape=BALLOT;}),/does not include/,'a node.shape with no key');
 // More than 12 kit shapes, each used by a component (unused ones would be dropped first): refused before any lookup.
 refused(edit(v=>{for(let i=0;i<=MAX_SHAPES;i++){const k=`cs_${i.toString(16).padStart(12,'0')}`;v.architecture.shapes[k]=v.architecture.shapes[GAVEL];v.architecture.nodes.push({...v.architecture.nodes[3],id:`judge-${i}`,label:`Judge ${i}`,shape:k});}}),/at most 12/,'more than 12 used keys');
 assert.throws(()=>assertShapes(edit(v=>{for(let i=0;i<=MAX_SHAPES;i++)v.architecture.shapes[`cs_${i.toString(16).padStart(12,'0')}`]=v.architecture.shapes[GAVEL];}).architecture),(e:unknown)=>e instanceof ShapeError&&/at most 12/.test(e.message),'assertShapes counts keys before anything else');
 const dropped=parseProject(JSON.stringify(edit(v=>{v.architecture.shapes[BALLOT]=structuredClone(KIT_SHAPES[BALLOT]);})));
 assert.deepEqual(Object.keys(dropped.architecture.shapes!),[GAVEL],'a registry shape no component uses is dropped');assert.deepEqual(dropped,p);
 const second=parseProject(JSON.stringify(edit(v=>{v.architecture.shapes[BALLOT]=structuredClone(KIT_SHAPES[BALLOT]);v.architecture.nodes[1].shape=BALLOT;})));
 assert.deepEqual(Object.keys(second.architecture.shapes!),[GAVEL,BALLOT],'two used shapes stay, in their order');
 ok();
}
{
 // What draws the court, what a share preloads, the public copy, and the edits that remove a shape (D18).
 const back=civic(),court=back.architecture.nodes.find(x=>x.id==='court')!,art:NodeArt=nodeArt(court,back.architecture);
 assert.deepEqual({key:art.key,source:art.source,label:art.label,family:art.family,group:art.group,kind:art.kind},{key:GAVEL,source:'shape',label:'Gavel',family:'interface',group:null,kind:'security'});
 assert.equal(art.art(),kitArt(GAVEL),'drawn from the registry\'s art');
 assert.deepEqual(artIdsOf(back.architecture),['customer','meeting','regulation'],'the court needs no library art, not even its fallback icon');
 assert.equal(shareProblem(back),'');
 const pub=publicProject(back);
 assert.equal(pub.version,2);assert.deepEqual(pub.architecture.shapes,back.architecture.shapes);assert.equal(pub.architecture.nodes[3].shape,GAVEL);
 assert(!JSON.stringify(pub).includes('"rep"'),'no icon report leaves');assert.deepEqual(parseProject(JSON.stringify(pub)),pub,'the public copy opens (source.json, project.json)');
 // Deletion: removing the court takes its spec with it; the result reopens, stays version 2, and draws.
 const gone=removeItem(back,'node','court');
 assert(!Object.hasOwn(gone.architecture,'shapes'),'removeItem prunes the orphaned spec');assert.equal(gone.version,2);
 const reopened=parseProject(JSON.stringify(gone));assert.deepEqual(reopened,gone);assert(!Object.hasOwn(reopened.architecture,'shapes'));assert.equal(reopened.version,2);
 const drawnAfter=presentationSvg(reopened);assert(!drawnAfter.includes('data-icon="cs_'),'the deleted shape is drawn nowhere');assert.equal(presentationSvg(reopened),drawnAfter,'and draws the same twice');
 assert.equal(JSON.stringify(publicProject(reopened)),JSON.stringify(publicProject(parseProject(JSON.stringify(publicProject(reopened))))),'and its public copy is stable');
 // Undo puts back the snapshot taken before the deletion, which opens.
 assert.deepEqual(parseProject(JSON.stringify(back)),back,'the undo snapshot reopens');
 // Deleting a connection keeps the shape: the court is still there.
 const unlinked=removeItem(back,'edge','review');assert.deepEqual(unlinked.architecture.shapes,back.architecture.shapes);assert.deepEqual(parseProject(JSON.stringify(unlinked)),unlinked);
 // Inserting a component on the connection into the court keeps the spec.
 const inserted=insertComponent(back,'review',node('clerk',{label:'Clerk',kind:'pipeline',icon:'approval'}),'file');
 assert.deepEqual(inserted.architecture.shapes,back.architecture.shapes,'insertComponent keeps a.shapes');assert.deepEqual(parseProject(JSON.stringify(inserted)),inserted);
 // Picking a library icon on the last shaped component removes the shape, its report and the spec.
 const picked=studioPatch(back,'court',{icon:'approval',kind:catalog.approval.kind,shape:undefined,rep:undefined});
 const pickedCourt=picked.architecture.nodes.find(x=>x.id==='court')!;
 assert(!Object.hasOwn(picked.architecture,'shapes')&&!Object.hasOwn(pickedCourt,'shape')&&!Object.hasOwn(pickedCourt,'rep'),'no shape, no report, no spec');
 assert.equal(nodeArt(pickedCourt,picked.architecture).key,'approval');assert.equal(picked.version,2,'still version 2');
 assert.deepEqual(parseProject(JSON.stringify(picked)),picked);
 // Picking a kit shape (the studio's pickShape, pickKitShape): the registry spec goes into a.shapes, and version 2
 // stays. The bill carries a report (rep): the node keeps parseProject's key order, shape then rep, so the saved file
 // opens and saves again to the same bytes (D11).
 const shaped=withV2({...picked,architecture:pickKitShape(picked.architecture,'bill',BALLOT)});
 assert.deepEqual(Object.keys(shaped.architecture.shapes!),[BALLOT]);assert.deepEqual(parseProject(JSON.stringify(shaped)),shaped,'a picked kit shape opens');
 const bill=shaped.architecture.nodes.find(n=>n.id==='bill')!;assert(bill.rep,'the bill keeps its report');assert.deepEqual(Object.keys(bill).slice(-2),['shape','rep']);
 const save1=JSON.stringify(shaped,null,2);assert.equal(JSON.stringify(parseProject(save1),null,2),save1,'save, open, save: the same bytes');
 const reshaped=withV2({...shaped,architecture:pickKitShape(shaped.architecture,'bill',GAVEL)});assert.deepEqual(Object.keys(reshaped.architecture.shapes!),[GAVEL],'a replaced shape leaves');
 assert.equal(JSON.stringify(parseProject(JSON.stringify(reshaped,null,2)),null,2),JSON.stringify(reshaped,null,2),'and replacing one shape with another keeps the order too');
 assert(presentationSvg(shaped).includes(`data-icon="${BALLOT}"`));
 ok();
}
{
 // Where a kit shape's label is shown (a subtitle and the tooltip role of a diagram that is not marked general), it is
 // escaped like any text. The registry's labels are plain words, so this runs over a temporary registry-data.json and
 // kit-art.json in a child process, whose one spec has a label full of markup.
 const dir=mkdtempSync(join(tmpdir(),'check-explain-render-'));
 try{
  const t=tempRegistry(),registry=join(dir,'registry-data.json'),art=join(dir,'kit-art.json');
  writeFileSync(registry,JSON.stringify(t.data));writeFileSync(art,JSON.stringify({art:{[t.id]:kitArt(GAVEL)}}));
  const run=spawnSync(process.execPath,[...process.execArgv,'--import',SWAP_REGISTRY,fileURLToPath(import.meta.url),REGISTRY_CHILD],{encoding:'utf8',maxBuffer:16<<20,
   env:{...process.env,CHECK_EXPLAIN_REGISTRY:new URL('../lib/shapes/registry-data.json',import.meta.url).href,CHECK_EXPLAIN_REGISTRY_TEMP:pathToFileURL(registry).href,
    CHECK_EXPLAIN_KITART:new URL('../lib/architecture/kit-art.json',import.meta.url).href,CHECK_EXPLAIN_KITART_TEMP:pathToFileURL(art).href}});
  assert.equal(run.status,0,`the escaping checks over a temporary registry failed:\n${run.stderr}`);
  assert.match(run.stdout,/^registry child: \d+ checks\n$/,'the child ran its checks');
 }finally{rmSync(dir,{recursive:true,force:true});}
 ok();
}

/** One spec whose label is markup, as a registry would hold it, drawn with the gavel's art. */
function tempRegistry(){
 const spec={...structuredClone(KIT_SHAPES[KIT_SHAPE_NAMES.gavel]),label:'<Gavel> & "co"'} as ShapeSpec,id=csIdOf(canonicalJson(spec),sha);
 return {spec,id,data:{names:{marked:id},specs:{[id]:spec},retired:[]}};
}
/** A reverse-key-order copy at every level. */
function reverseKeys(v:unknown):unknown{return Array.isArray(v)?v.map(reverseKeys):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).reverse().map(k=>[k,reverseKeys((v as Record<string,unknown>)[k])])):v;}
/** The child: registry.ts and kit-art.ts have loaded the temporary files in place of the committed ones. */
function registryChild(){
 let n=0;const id=Object.keys(KIT_SHAPES)[0] as CsId,spec=KIT_SHAPES[id];
 assert.deepEqual(Object.keys(KIT_SHAPES),[id]);assert.equal(spec.label,'<Gavel> & "co"','the temporary registry is loaded');n++;
 const a:Architecture={title:'Court',summary:'',nodes:[node('court',{label:'Court',kind:'security',shape:id}),node('clerk',{label:'Clerk',kind:'pipeline',icon:'approval'})],
  edges:[{id:'files',source:'clerk',target:'court',label:'files',kind:'request',evidence:'',inferred:false}],boundaries:[],flows:[],notes:[],shapes:{[id]:structuredClone(spec)}};
 const p=parseProject(JSON.stringify(project(a)));assert.equal(p.version,2);n++;
 for(const svg of [renderSvg(p.architecture),renderSvg(p.architecture,{animated:true,interactive:true}),presentationSvg(p),readmeSvg(p),cardSvg(p)]){
  assert(!svg.includes('<Gavel>')&&!svg.includes('& "co"'),'the label never reaches the markup raw');
  assert(svg.includes(`data-icon="${id}"`));
 }
 const svg=renderSvg(p.architecture);
 assert(svg.includes('<title>What court does. · &lt;Gavel&gt; &amp; &quot;co&quot;</title>'),'the tooltip role is escaped');
 assert(svg.includes('>&lt;GAVEL&gt; &amp; &quot;CO&quot;</text>'),'the subtitle is escaped');n++;
 process.stdout.write(`registry child: ${n} checks\n`);
}

// ---- Honest rendering (D3) and exit 6's captions (D12), on hand-built general diagrams.
// D12's checker (softwareCaptions, softwareIcons) is scripts/lib/software-captions.ts, shared with the browser check.
/** Every surface Node draws for a project (check-render-golden's variants), without the data ones. */
const DATA=new Set(['player','ir','project','parse','public']);
const surfaces=(p:Project)=>Object.entries(goldenOutputs(p)).filter(([k])=>!DATA.has(k));
const general=(p:Project):Project=>withV2({...p,architecture:{...p.architecture,subject:'general'}});
{
 // The golden's non-software lessons, marked general; and a hand-built one with a nested group, no flow and a
 // generic component (the importer's default icon), which today would still get a role in its tooltip.
 const inputs=goldenInputs().filter(i=>['lesson-v1.archie.json','water-cycle-icons.ir','science.mmd'].includes(i.name));
 assert.equal(inputs.length,3);
 const kitchen:Architecture={title:'A busy kitchen',summary:'Orders become plates.',subject:'general',
  nodes:[node('order',{label:'Order ticket',kind:'client',icon:'invoice'}),node('chef',{label:'Line cook',kind:'service'}),node('plate',{label:'Plated dish',kind:'storage',icon:'packaging'})],
  edges:[{id:'cook',source:'order',target:'chef',label:'calls',kind:'transfer',evidence:'',inferred:false},{id:'serve',source:'chef',target:'plate',label:'plates',kind:'transfer',evidence:'',inferred:false}],
  boundaries:[{id:'pass',label:'The pass',parent:'',nodeIds:['order'],evidence:''},{id:'line',label:'The line',parent:'pass',nodeIds:['chef','plate'],evidence:''}],flows:[],notes:[]};
 for(const icon of ['invoice','packaging'])assert((iconIds as readonly string[]).includes(icon)&&!isSoftwareIcon(icon),`${icon} is a non-software library icon`);
 const cases:[string,Project,boolean][]=[...inputs.map(i=>[i.name,general(i.p),i.name!=='science.mmd'] as [string,Project,boolean]),['kitchen (hand-built)',project(kitchen),false]];
 let shown=0;
 for(const [name,p,iconsToo] of cases){
  assert.equal(p.version,2);assert.equal(p.architecture.subject,'general');
  for(const [surface,out] of surfaces(p)){
   assert.deepEqual(softwareCaptions(out,p.architecture),[],`${name} ${surface}: no software caption`);
   if(iconsToo)assert.deepEqual(softwareIcons(out),[],`${name} ${surface}: no software-family icon`);
   shown++;
  }
  // The same diagram without the mark keeps today's vocabulary, so the checker above can see it.
  const today=project({...p.architecture,subject:undefined});delete today.architecture.subject;
  assert.equal(today.version,1);assert.notDeepEqual(softwareCaptions(renderSvg(today.architecture),today.architecture),[],`${name}: unmarked, today's captions are there`);
  assert.equal(readmeSvgProblem(readmeSvg(p)),'',`${name}: the README image is still a valid one`);
 }
 const k=surfaces(project(kitchen)).find(([s])=>s==='svg')![1];
 assert(k.includes('<title>The pass · Group</title>')&&k.includes('<title>The line · Nested group</title>'),'neutral boundary words');
 assert(k.includes('data-icon="service"')&&k.includes('<title>What chef does.</title>'),'a generic component keeps its icon and loses its role');
 const pages=surfaces(project(kitchen)),carousel=pages.find(([s])=>s==='carousel')![1];
 assert(carousel.includes('>HOW IT WORKS</text>')&&carousel.includes('>Animated diagrams that tell the story</text>'),'the carousel\'s neutral kicker and footer');
 assert(shown>=4*23);
 ok();
}
{
 // Byte-level: marking a diagram general removes exactly what D3 names and changes nothing else.
 const strip=(svg:string,a:Architecture)=>{
  let out=svg;
  for(const n of a.nodes){const d=escapeXml(n.description);out=out.replace(new RegExp(`(<g data-node="${escapeXml(n.id)}"[^>]*>(?:<rect class="node-hit"[^>]*/>)?<title>)${d.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')} · [^<]*(</title>)`),(_m,open:string,close:string)=>open+d+close);}
  return out.replace(/<text class="aa-mono" x="0" y="[\d.]+" text-anchor="middle" font-size="9.5" font-weight="500" letter-spacing="1.2" fill="[^"]*">[^<]*<\/text>/g,'')
   .replace(/<g aria-label="Component and flow legend">[\s\S]*?<\/g>(?=<g data-badge|<\/svg>)/,'')
   .replace(/ · Architecture boundary<\/title>/g,' · Group</title>').replace(/ · Nested boundary<\/title>/g,' · Nested group</title>');
 };
 const lessonV1=base,marked=general(lessonV1),a=lessonV1.architecture,g=marked.architecture;
 const looks:RenderOptions[]=[{},{animated:true},{animated:true,interactive:true},{mono:true},{badge:true},{dark:true,animated:true},{componentPalette:'mono-dark'},
  {nodePalettes:lessonV1.nodePalettes,positions:lessonV1.positions,animated:true,speed:1.5},{transparent:true,interactive:true}];
 for(const o of looks){
  const before=renderSvg(a,o),after=renderSvg(g,o);
  assert.notEqual(before,after);assert.equal(strip(before,a),after,`${JSON.stringify(o)}: only subtitles, roles, the legend and boundary words differ`);
 }
 assert.equal(strip(renderHtml(a,{}),a),renderHtml(g,{}),'renderHtml too');
 // The frame is kept: a general export has the same size, so card, carousel and video framing do not move.
 const size=(svg:string)=>svg.match(/viewBox="([^"]+)" width="(\d+)" height="(\d+)"/)!.slice(1);
 assert.deepEqual(size(renderSvg(g)),size(renderSvg(a)));
 ok();
}

// ---- Exit 6 (D12): the water-cycle IR through resolver 'domain' draws no software, on every surface Node draws.
await loadDomainResolver();
const WATER_TEXT=readFileSync('scripts/fixtures/ir/water-cycle.ir','utf8'),WATER_IR=parseIr(WATER_TEXT);
{
 const compiled=compileIr(WATER_IR,{resolver:'domain'}),a=compiled.architecture,p=project(a);
 assert.deepEqual(compiled.warnings,[],'the water cycle compiles cleanly');assert.equal(a.nodes.length,6);assert.equal(a.edges.length,7);
 assert.equal(a.subject,'general','finishExplain marks it general');assert.equal(p.version,2,'saved as version 2 (subject, rep)');
 // What the studio's Tier 0 import draws for an explain viewer is this same diagram.
 assert.deepEqual(importSource(WATER_TEXT,'water-cycle.ir',{resolver:'domain'}).architecture,a,'importSource with resolver domain');
 // node.rep, the chips' data, is the resolver's own answer: asked again here, concept by concept, with what compileIr
 // gives it (the concept's words and the document's title and summary as context), at profile 2.
 const context=[WATER_IR.title,WATER_IR.summary].filter(Boolean).join(' ');
 for(const c of WATER_IR.concepts){
  const r=resolveIcon({label:c.label,description:c.description,domain:c.domain,role:c.role,kind:c.kind,evidence:c.evidence,context},{profile:2}),n=a.nodes.find(x=>x.id===c.id)!;
  assert.equal(n.icon,r.icon,`${c.id}: drawn with the resolver's pick`);assert.equal(n.kind,c.kind??r.kind);
  assert.deepEqual(n.rep,{status:r.status,candidates:r.candidates.slice(0,4).map(x=>x.icon),domain:r.domain},`${c.id}: node.rep is the resolver's status, first 4 candidates and domain`);
  const report=compiled.icons!.find(x=>x.id===c.id)!;assert.deepEqual({icon:report.icon,status:report.status,candidates:report.candidates,domain:report.domain},{icon:r.icon,status:r.status,candidates:r.candidates,domain:r.domain},`${c.id}: and so is its report`);
 }
 // finishExplain is what writes them: the same diagram without rep and subject, finished from the reports, is a again.
 const bare={...a,nodes:a.nodes.map(n=>{const c={...n};delete c.rep;return c;})};delete bare.subject;
 assert.deepEqual(finishExplain(bare,compiled.icons!),a,'finishExplain over the reports gives node.rep and the subject back');
 // Every surface: no software-family icon (data-icon), no software caption (D12), no COMPONENT ROLES legend; and the
 // six components are really drawn, so the checks above are not empty.
 let drawn=0;
 for(const [surface,out] of surfaces(p)){
  assert.deepEqual(softwareIcons(out),[],`water cycle ${surface}: no software-family icon`);
  assert.deepEqual(softwareCaptions(out,a),[],`water cycle ${surface}: no software caption`);
  assert(!out.includes('COMPONENT ROLES'),`water cycle ${surface}: no legend`);
  const icons=[...out.matchAll(/data-icon="([^"]+)"/g)].map(m=>m[1]);if(icons.length)drawn++;
  if(icons.length)assert.deepEqual([...new Set(icons)].sort(),[...new Set(a.nodes.map(nodeIcon))].sort(),`water cycle ${surface}: the components drawn are the resolver's`);
 }
 assert(drawn>=20,`the surfaces that draw the diagram (${drawn})`);
 // The story's words come from the player config: each component's label and description, nothing about software.
 const story=playerConfig(p,'story');
 for(const n of story.nodes)for(const t of [n.label,n.description])assert(!ARCHITECTURE.test(t)&&!ROLE_LABELS.some(x=>t.toUpperCase()===x)&&!SOFTWARE_LABELS.has(t.toUpperCase()),`story: ${JSON.stringify(t)}`);
 const carousel=surfaces(p).find(([k])=>k==='carousel')![1];assert(carousel.includes(`>${surfaceCopy('general').cardKicker}</text>`),'the carousel says HOW IT WORKS');
 // The same text without the domain resolver (every viewer EXPLAIN keeps out, and every other importer) is today's
 // drawing, which the checker above does see software in.
 const legacy=compileIr(WATER_IR).architecture;assert.equal(legacy.subject,undefined);assert(legacy.nodes.every(n=>!('rep' in n)));
 assert.notDeepEqual([...softwareIcons(renderSvg(legacy)),...softwareCaptions(renderSvg(legacy),legacy)],[],'the legacy drawing of the same text shows software, so the checks can fail');
 ok();
}

// ---- The registry's art, drawn at build time (lib/architecture/kit-art.json, scripts/build-kit-art.ts).
{
 // Exactly the registry, retired ids included, each id the compiler's art byte for byte and the bytes
 // shapes-golden.json pins, so the file can never drift from the compiler or from what a shipped id once drew.
 assert.deepEqual([...KIT_ART_IDS],Object.keys(KIT_SHAPES).sort(),'kit-art.json holds every registry id and nothing else');
 const golden=(JSON.parse(readFileSync('scripts/fixtures/shapes-golden.json','utf8')) as {ids:Record<string,Record<ArtState,{clean:string;animated:string}>>}).ids;
 for(const id of KIT_ART_IDS){
  const art=kitArt(id),compiled=shapeArt(id);
  for(const s of ART_STATES){
   assert.equal(art[s].clean,compiled[s].clean,`${id} ${s}: kit-art.json is the compiler's clean art`);
   assert.equal(art[s].animated,compiled[s].animated,`${id} ${s}: and its animated art`);
   assert.deepEqual({clean:sha(art[s].clean),animated:sha(art[s].animated)},golden[id][s],`${id} ${s}: the bytes shapes-golden.json pins`);
  }
  assert(Object.isFrozen(art)&&ART_STATES.every(s=>Object.isFrozen(art[s])),'frozen, so no caller can change what every later draw uses');
 }
 const text=readFileSync('lib/architecture/kit-art.json','utf8');
 assert.equal(spawnSync(process.execPath,[...process.execArgv,'scripts/build-kit-art.ts','--check'],{encoding:'utf8'}).status,0,'kit-art.json is current: run npm run build:kit-art');
 assert(text.length<400_000,`kit-art.json stays small (${text.length} bytes)`);
 for(const bad of ['cs_000000000000','gavel','__proto__','toString',''])assert.throws(()=>kitArt(bad as CsId),ShapeError,`kitArt(${JSON.stringify(bad)})`);
 // No runtime module compiles: the compiler, the grammar, the gates and the kit stay in lib/shapes and scripts/.
 const CODE=/\.(?:[mc]?[jt]s|tsx|jsx)$/,walk=(dir:string):string[]=>!existsSync(dir)?[]:readdirSync(dir).flatMap(n=>{const f=`${dir}/${n}`;return statSync(f).isDirectory()?walk(f):CODE.test(n)?[f]:[];});
 const COMPILER=/(?:from\s*|import\s*\(\s*|require\s*\(\s*)['"][^'"]*shapes\/(?:compile|spec|validate|kit\/[a-z]+)(?:\.ts)?['"]/;
 const runtime=[...walk('lib'),...walk('components'),...walk('app'),...walk('hooks'),'proxy.ts'].filter(f=>existsSync(f)&&!f.startsWith('lib/shapes/'));
 assert.deepEqual(runtime.filter(f=>COMPILER.test(readFileSync(f,'utf8'))),[],'no runtime module imports the kit compiler');
 for(const probe of [`import {shapeArt} from '../shapes/compile.ts';`,`await import("../shapes/validate")`,`require('@/lib/shapes/kit/primitives')`])assert(COMPILER.test(probe),probe);
 assert(readFileSync('lib/architecture/node-art.ts','utf8').includes("from './kit-art.ts'"),'nodeArt draws kit shapes from kit-art.ts');
 // kit-art.ts draws, so it too never reads the explain switch (check-render-golden's guard predates it).
 assert.deepEqual(flagUses(readFileSync('lib/architecture/kit-art.ts','utf8')),[],'kit-art.ts never reads the explain switch');
 ok();
}

// ---- Exit 4 in Node (D11): a cs_ shape round-trips byte-stably through save, open and every surface Node draws.
{
 const p=civic(),outputs=goldenOutputs(p),art=shapeArt(GAVEL);
 // Equal bytes across two calls, across a save and an open, and across the public copy shares are drawn from (rep
 // is editor data and is never drawn).
 assert.deepEqual(goldenOutputs(civic()),outputs,'every surface draws the same bytes twice');
 const reopened=parseProject(JSON.stringify(p,null,2));assert.deepEqual(reopened,p);
 assert.deepEqual(goldenOutputs(reopened),outputs,'and the same bytes after a save and an open');
 const pub=parseProject(JSON.stringify(publicProject(p))),drawnPub=goldenOutputs(pub);
 for(const k of Object.keys(outputs).filter(k=>!DATA.has(k)))assert.equal(drawnPub[k],outputs[k],`${k}: the public copy draws what the studio drew`);
 // Each drawing holds the compiled art of the state it shows, verbatim; the light diagram's states only, and the
 // court's data-icon is its cs_ id.
 const has=(out:string,s:ArtState)=>out.includes(art[s].clean);
 const STATES:Record<string,ArtState[]>={svg:['light'],'svg-animated':['light','light-active'],'svg-canvas':['light','light-active'],'palette-light':['light','light-active'],
  'palette-dark':['dark','dark-active'],'palette-mono-light':['mono-light'],'palette-mono-dark':['mono-dark'],badge:['light'],html:['light','light-active'],
  'presentation-svg':['light','light-active'],page:['light','light-active'],embed:['light','light-active'],'page-nobadge':['light','light-active'],'embed-nobadge':['light','light-active'],
  readme:['light','light-active'],'readme-share':['light','light-active'],'readme-share-nobadge':['light','light-active'],card:['light'],carousel:['light']};
 for(const [k,states] of Object.entries(STATES)){
  const out=outputs[k];assert(out!==undefined,k);
  assert.deepEqual(ART_STATES.filter(s=>has(out,s)),states,`${k}: the gavel's ${states.join(' and ')} art, verbatim`);
  assert(out.includes(`data-icon="${GAVEL}"`),`${k}: the court is drawn with its cs_ id`);
 }
 // A mono export repaints every colour, the art's included, as its luminance grey: the gavel is there, recoloured.
 assert(outputs.mono.includes(`data-icon="${GAVEL}"`)&&ART_STATES.every(s=>!has(outputs.mono,s)));
 // Animated surfaces carry the looping art too (the still twin is the reduced-motion fallback above).
 for(const k of ['svg-animated','svg-canvas','presentation-svg','page','embed','readme'])assert(outputs[k].includes(art.light.animated)&&outputs[k].includes(art['light-active'].animated),`${k}: the gavel's animated art`);
 // The still pages show the preview picture, not a drawing, and say nothing about software either.
 for(const k of ['still','still-embed','still-nobadge'])assert(!outputs[k].includes('data-icon='),`${k} draws no diagram`);
 for(const k of ['readme','readme-share','readme-share-nobadge'])assert.equal(readmeSvgProblem(outputs[k]),'',`${k}: a valid README image`);
 // A general subject on every surface: no software caption, no software-family icon.
 for(const [k,out] of surfaces(p)){assert.deepEqual(softwareCaptions(out,p.architecture),[],`cs-civic ${k}: no software caption`);assert.deepEqual(softwareIcons(out),[],`cs-civic ${k}: no software-family icon`);}
 // The thumbnails the studio shows for a kit shape (it has no /icon-library file) are its own art in that palette.
 for(const palette of PALETTES)assert.equal(decodeURIComponent(artDataUri(nodeArt(p.architecture.nodes[3],p.architecture),palette).split(',')[1]),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-65 -65 130 130">${art[palette].clean}</svg>`);
 // The same holds in any palette and colour the studio offers, per component too.
 for(const componentPalette of PALETTES)for(const dark of [false,true]){
  const q={...p,dark,componentPalette,nodePalettes:{court:'mono-dark' as ComponentPalette}},o={dark,componentPalette,nodePalettes:q.nodePalettes,flowId:q.flowId,speed:1};
  const once=renderSvg(q.architecture,o);assert.equal(renderSvg(parseProject(JSON.stringify(q)).architecture,o),once);assert(once.includes(art['mono-dark'].clean),'a per-component palette picks its state');
 }
 ok();
}

// ---- carries= packets (P3 plan D18, 3.9): five tokens, each replacing its edge's kind glyph in SMIL, in the player and in
// the legend. A token keeps its own colour, or the ink of a mono palette; mono tells them apart by outline alone.
{
 const edge=(id:string,source:string,target:string,kind:Edge['kind'],carries?:Carry):Edge=>({id,source,target,label:id,kind,evidence:'',inferred:false,...(carries?{carries}:{})});
 const edges=[edge('e1','a','b','request'),edge('e2','b','c','transfer','water'),edge('e3','c','d','event','coin'),edge('e4','d','e','storage','document'),edge('e5','e','f','dependency','person'),edge('e6','f','g','transfer','spark'),edge('e7','g','h','event')];
 const a:Architecture={title:'Carried things',summary:'Each connection carries something.',nodes:'abcdefgh'.split('').map(id=>node(id)),edges,boundaries:[],flows:[{id:'trip',label:'The trip',description:'',edgeIds:edges.map(e=>e.id)}],notes:[]};
 const bare:Architecture={...a,edges:a.edges.map(({carries:_,...e})=>{void _;return e;})},KINDS=Object.keys(packetRoles) as Edge['kind'][];
 const p=project(a);assert.equal(p.version,2,'carries= is a version-2 field');
 // The tokens: five outlines, none a kind's, each in its own colour whatever fill it is offered, on any edge kind.
 const rim='#ffffff',other='#123456',tokens=CARRIES.map(c=>packetShape('request',{fill:other,stroke:rim},c));
 assert.equal(new Set(tokens).size,CARRIES.length);
 CARRIES.forEach((c,i)=>{
  assert(tokens[i].includes(`fill="${carryRoles[c].color}"`)&&!tokens[i].includes(other),`${c}: drawn in its own colour`);
  for(const k of KINDS){assert.equal(packetShape(k,{fill:other,stroke:rim},c),tokens[i],`${c} on a ${k} edge`);assert.notEqual(packetShape(k,{fill:carryRoles[c].color,stroke:rim}),tokens[i],`${c} is not the ${k} glyph`);}
  // The legend passes the token as the key: the same glyph.
  assert.equal(packetShape(c,{fill:carryRoles[c].color,stroke:rim}),tokens[i],`${c}: the legend's key draws the token`);
  assert.equal(packetShape(c),packetShape('event',undefined,c),`${c}: no colours given`);
 });
 assert.equal(carryRoles.coin.color,'#dcae3c','coin is the kit\'s money gold (G3)');
 // Without a token, every kind's glyph is today's (check-render-golden holds the bytes for the 24 inputs).
 for(const k of KINDS)assert.equal(packetShape(k,{fill:other,stroke:rim},undefined),packetShape(k,{fill:other,stroke:rim}));
 // Mono: a token offered the palette's ink stays in it, and the ten glyphs (five kinds, five tokens) keep ten outlines.
 for(const palette of ['mono-light','mono-dark'] as const){
  const t=diagramPalette(palette==='mono-dark',palette),ink=t.ink,mono=CARRIES.map(c=>packetShape('event',{fill:ink,stroke:t.packetRim},c));
  mono.forEach((g,i)=>assert(g.includes(ink)&&!g.includes(carryRoles[CARRIES[i]].color),`${palette} ${CARRIES[i]}: in ink`));
  assert.equal(new Set([...mono,...KINDS.map(k=>packetShape(k,{fill:ink,stroke:t.packetRim}))]).size,10,`${palette}: ten outlines`);
 }
 // The legend: the kinds of edges that carry nothing (request, event), then the tokens in order. Transfer is gone, since
 // both its edges carry. A static drawing lists none; with no token the list is today's.
 assert.deepEqual(packetLegend(a,true).map(([k])=>k),['request','event','water','coin','person','document','spark']);
 assert.deepEqual(packetLegend(a,true).slice(2).map(([,r])=>r),CARRIES.map(c=>carryRoles[c]));
 assert.deepEqual(packetLegend(a,false),[]);
 assert.deepEqual(packetLegend(bare,true),Object.entries(packetRoles).filter(([id])=>bare.edges.some(e=>e.kind===id)));
 // SMIL and the legend, in every palette: each carrying edge's packet is its token; the legend draws and names them.
 const strip=(s:string)=>s.replace(/#[0-9a-f]{6}\b/gi,'');
 for(const componentPalette of PALETTES)for(const dark of [false,true]){
  const t=diagramPalette(dark,componentPalette),own=diagramPalette(componentPalette.endsWith('dark'),componentPalette),fill=own.mono?own.ink:other;
  const svg=renderSvg(a,{dark,componentPalette,flowId:'trip',speed:1,animated:true}),still=renderSvg(a,{dark,componentPalette,flowId:'trip',speed:1});
  for(const e of edges.filter(x=>x.carries))assert(svg.includes(`data-packet-kind="${e.kind}">${packetShape(e.kind,{fill,stroke:own.packetRim},e.carries)}<animate`),`${componentPalette} ${dark}: ${e.id} carries its ${e.carries}`);
  for(const c of CARRIES){assert(svg.includes(`${packetShape(c,{fill:t.mono?t.ink:carryRoles[c].color,stroke:t.packetRim})}</g><text`)&&svg.includes(`>${escapeXml(carryRoles[c].label)}</text>`),`${componentPalette} ${dark}: the legend shows ${c}`);assert(!still.includes(carryRoles[c].label),`static: no ${c} in the legend`);}
  assert(!svg.includes(packetRoles.transfer.label)&&svg.includes(packetRoles.request.label)&&svg.includes(packetRoles.event.label),`${componentPalette} ${dark}: the legend's kinds`);
  // A greyscale export repaints the colours; the outlines are still the tokens'.
  const grey=renderSvg(a,{dark,componentPalette,flowId:'trip',speed:1,animated:true,mono:true});
  for(const g of tokens)assert(strip(grey).includes(strip(g)),`${componentPalette} ${dark}: a greyscale export keeps the token outlines`);
 }
 // The player: each edge's packet is the token (in ink on a mono palette), and otherwise today's.
 for(const componentPalette of ['light','mono-dark'] as const){
  const q={...p,componentPalette},own=diagramPalette(componentPalette.endsWith('dark'),componentPalette),plain=playerConfig({...q,architecture:bare});
  playerConfig(q).edges.forEach((pe,i)=>{const e=edges[i];
   if(e.carries)assert.equal(pe.packet,packetShape(e.kind,{fill:own.mono?own.ink:other,stroke:own.packetRim},e.carries),`player ${componentPalette}: ${e.id} carries its ${e.carries}`);
   else assert.equal(pe.packet,plain.edges[i].packet,`player ${componentPalette}: ${e.id} is today's`);});
 }
 ok();
}

console.log(`PASS: ${checks} explain render checks (nodeArt on the library path over ${iconIds.length} icons; surfaceCopy and its grep guard; Project v2 parse over the registry; cs-civic.v2 with D17 tamper cases, D18 pruning and kit-shape escaping; kit-art.json equal to the compiler and shapes-golden for ${KIT_ART_IDS.length} ids, no runtime compiler; exit 4 in Node over every surface; honest rendering on general diagrams, every Node surface free of software captions; exit 6: the water cycle through resolver domain, node.rep the resolver's answer, every Node surface free of software icons and captions; carries= tokens in SMIL, the player and the legend, mono included).`);
