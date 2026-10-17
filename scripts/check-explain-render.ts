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
import {catalog,iconIds,iconGroups,iconColors,type IconId} from '../lib/architecture/icon-catalog.ts';
import {isometryShape} from '../lib/architecture/isometry-assets.ts';
import {iconShape} from '../lib/architecture/shapes.ts';
import {isSoftwareIcon} from '../lib/architecture/software.ts';
import type {Architecture,Node} from '../lib/architecture/model.ts';
import {artFor,artIdsOf} from '../lib/art/source.ts';
import {canonicalJson,csIdOf} from '../lib/shapes/id.ts';
import {pruneShapes} from '../lib/shapes/prune.ts';
import {KIT_SHAPES} from '../lib/shapes/registry.ts';
import type {ArtState,CsId,ShapeSpec} from '../lib/shapes/types.ts';
import {project,parseProject,needsV2,withV2,removeItem,insertComponent,cleanGraph,type Project} from '../lib/studio/project.ts';
import {presentationSvg,publicProject,shareProblem,SHARE_LIMITS} from '../lib/studio/presentation.ts';
import {readmeSvg,readmeSvgProblem} from '../lib/studio/readme-svg.ts';
import {cardSvg} from '../lib/studio/card.ts';
import {caption} from '../lib/studio/post-kit.ts';
import {surfaceCopy,type SurfaceCopy} from '../lib/studio/copy.ts';
import {goldenInputs,goldenOutputs} from './check-render-golden.ts';

/** WS-D's render-path checks (docs/strategy/p2-explain-foundation-plan.md, section 4 WS-D, exit criteria 4, 5 and 6).
 *  Part 1, before the kit shapes exist (tag p2-C1) and before the domain resolver (WS-A):
 *  - nodeArt and artMarkup on the library path: every library icon draws exactly as isometry-assets did, colours
 *    and catalogue facts included, and D6's precedence holds;
 *  - surfaceCopy: today's words for every existing diagram, neutral ones for a general subject, and a grep that
 *    finds the words nowhere else in lib/ or components/;
 *  - Project v2, always on: round trips, version 1 staying strict, the D17 tamper cases and D18 pruning, over the
 *    registry as it stands and, in a child process, over a temporary registry-data.json with two specs;
 *  - honest rendering (exit 6's captions) on hand-built `subject:'general'` diagrams, on every surface Node draws,
 *    and a byte-level proof that the subject removes only what D3 names.
 *  Part 2 adds the cs_ surfaces (exit 4 in Node), cs-civic.v2 and the water-cycle IR through resolver 'domain'.
 *  Run: node --import tsx scripts/check-explain-render.ts */
let checks=0;const ok=()=>checks++;

// The registry group runs this file again in a child process whose registry.ts reads a temporary
// registry-data.json, exactly as scripts/check-explain.ts does. The child runs only its own checks.
const REGISTRY_CHILD='--registry-child';
const SWAP_REGISTRY='data:text/javascript,'+encodeURIComponent(`import {register} from 'node:module';register(${JSON.stringify('data:text/javascript,'+encodeURIComponent(
 'export async function resolve(s,c,next){const r=await next(s,c);return r.url===process.env.CHECK_EXPLAIN_REGISTRY?{...r,url:process.env.CHECK_EXPLAIN_REGISTRY_TEMP}:r;}'))});`);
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
  assert.equal(typeof art.art,'function','a shape compiles only when drawn (shapeArt, WS-C)');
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
const ROLE_LABELS=['FRONTEND','COMPUTE','DATABASE','MESSAGING','STORAGE','EXTERNAL','BUILD / CI/CD','SECURITY'];
const SOFTWARE_LABELS=new Set(iconIds.filter(isSoftwareIcon).map(id=>catalog[id].label.toUpperCase()));
const ARCHITECTURE=/architecture/i;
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

// ---- Project v2 (D4, D17, D18), always on, over the registry as it stands (empty until WS-C fills it).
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
 refused(v2edit(p=>{p.presentation.dwell.tree=20;}),UNSUPPORTED,'the dwell maximum stays 7');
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
{
 // D17 and D18 over a temporary registry-data.json holding two specs, in a child process.
 const dir=mkdtempSync(join(tmpdir(),'check-explain-render-'));
 try{
  const file=join(dir,'registry-data.json');writeFileSync(file,JSON.stringify(tempRegistry().data));
  const run=spawnSync(process.execPath,[...process.execArgv,'--import',SWAP_REGISTRY,fileURLToPath(import.meta.url),REGISTRY_CHILD],{encoding:'utf8',maxBuffer:16<<20,
   env:{...process.env,CHECK_EXPLAIN_REGISTRY:new URL('../lib/shapes/registry-data.json',import.meta.url).href,CHECK_EXPLAIN_REGISTRY_TEMP:pathToFileURL(file).href}});
  assert.equal(run.status,0,`the v2 checks over a temporary registry failed:\n${run.stderr}`);
  assert.match(run.stdout,/^registry child: \d+ checks\n$/,'the child ran its checks');
 }finally{rmSync(dir,{recursive:true,force:true});}
 ok();
}

/** Two specs as WS-C's build-shapes would write them (their content is never drawn here: until tag p2-C1 the kit
 *  compiler is a stub, so the child never renders a shaped node). */
function tempRegistry(){
 const gavel={kit:1,label:'Gavel',family:'amber',parts:[{p:'box',id:'head',w:2,h:1,d:1},{p:'rod',id:'handle',at:[0,0.5,1],len:2}],motion:{part:'head',verb:'tap'}} as ShapeSpec;
 const ballot={kit:1,label:'Ballot box',family:'teal',parts:[{p:'box',id:'body',w:2,h:2,d:2},{p:'slot',id:'slot',at:[1,2,1]}]} as ShapeSpec;
 const gavelId=csIdOf(canonicalJson(gavel),sha),ballotId=csIdOf(canonicalJson(ballot),sha);
 return {gavel,ballot,gavelId,ballotId,data:{names:{gavel:gavelId,'ballot-box':ballotId},specs:{[gavelId]:gavel,[ballotId]:ballot},retired:[]}};
}
/** A reverse-key-order copy at every level. */
function reverseKeys(v:unknown):unknown{return Array.isArray(v)?v.map(reverseKeys):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).reverse().map(k=>[k,reverseKeys((v as Record<string,unknown>)[k])])):v;}
/** The child: registry.ts has loaded tempRegistry().data in place of lib/shapes/registry-data.json. */
function registryChild(){
 let n=0;const t=tempRegistry();
 assert.deepEqual(Object.keys(KIT_SHAPES).sort(),[t.gavelId,t.ballotId].sort(),'the temporary registry is loaded');n++;
 // A four-component civic diagram whose court is drawn with the gavel (cs-civic.v2's shape, until WS-C's own).
 const civic:Architecture={title:'How a bill becomes law',summary:'Citizens elect a council; the council passes a bill; the court can review it.',
  nodes:[node('citizens',{label:'Citizens',kind:'external',icon:'customer'}),node('council',{label:'Council',kind:'pipeline',icon:'meeting'}),
   node('bill',{label:'The bill',kind:'storage',icon:'regulation'}),node('court',{label:'Court',kind:'security',icon:'approval',shape:t.gavelId,rep:{status:'exact',candidates:['approval'],domain:'people'}})],
  edges:[{id:'elect',source:'citizens',target:'council',label:'elect',kind:'transfer',evidence:'',inferred:false},{id:'pass',source:'council',target:'bill',label:'passes',kind:'transfer',evidence:'',inferred:false},
   {id:'review',source:'bill',target:'court',label:'is reviewed by',kind:'transfer',evidence:'',inferred:false}],
  boundaries:[],flows:[{id:'law',label:'A bill becomes law',description:'',edgeIds:['elect','pass','review']}],notes:[],shapes:{[t.gavelId]:t.gavel},subject:'general'};
 for(const icon of ['customer','meeting','regulation','approval'])assert((iconIds as readonly string[]).includes(icon),`${icon} is a library icon`);
 const p=project(civic);
 assert.equal(p.version,2);assert.deepEqual(Object.keys(p.architecture.shapes!),[t.gavelId]);
 const back=parseProject(JSON.stringify(p));
 assert.deepEqual(back,p,'parse → stringify → parse');
 const saved=JSON.stringify(back,null,2);assert.equal(JSON.stringify(parseProject(saved),null,2),saved,'once opened, save and open are byte-stable');n++;
 // The spec is kept as written: another key order is the same spec and opens to the same bytes it was saved with.
 const flipped={...back,architecture:{...back.architecture,shapes:{[t.gavelId]:reverseKeys(t.gavel) as ShapeSpec}}};
 const opened=parseProject(JSON.stringify(flipped));assert.equal(JSON.stringify(opened),JSON.stringify(flipped),'a spec in another key order opens as written');
 const edit=(fn:(v:Json)=>void)=>{const v=structuredClone(p) as Json;fn(v);return v;};
 for(const [what,fn] of [['a changed label',(v:Json)=>{v.architecture.shapes[t.gavelId].label='Hammer';}],['an extra part field',(v:Json)=>{v.architecture.shapes[t.gavelId].parts[0].x=1;}],
  ['another kit major',(v:Json)=>{v.architecture.shapes[t.gavelId].kit=2;}],['the other spec under this id',(v:Json)=>{v.architecture.shapes[t.gavelId]=t.ballot;}]] as const)
  refused(edit(fn),/differs/,`a registry id holding ${what}`);
 refused(edit(v=>{v.architecture.nodes[3].shape=t.ballotId;}),/does not include/,'a node naming a shape the diagram lacks');
 const both=parseProject(JSON.stringify(edit(v=>{v.architecture.shapes[t.ballotId]=t.ballot;})));
 assert.deepEqual(Object.keys(both.architecture.shapes!),[t.gavelId],'a registry shape no component uses is dropped');assert.deepEqual(both,p);
 const second=parseProject(JSON.stringify(edit(v=>{v.architecture.shapes[t.ballotId]=t.ballot;v.architecture.nodes[2].shape=t.ballotId;})));
 assert.deepEqual(Object.keys(second.architecture.shapes!),[t.gavelId,t.ballotId],'two used shapes stay, in their order');n++;
 // What draws the court.
 const court=back.architecture.nodes.find(x=>x.id==='court')!,art:NodeArt=nodeArt(court,back.architecture);
 assert.deepEqual({key:art.key,source:art.source,label:art.label,family:art.family,group:art.group,kind:art.kind},{key:t.gavelId,source:'shape',label:'Gavel',family:'operations',group:null,kind:'security'});
 assert.deepEqual(artIdsOf(back.architecture),['customer','meeting','regulation'],'the court needs no library art, not even its fallback icon');
 assert.equal(shareProblem(back),'');n++;
 // publicProject keeps the shapes and node.shape, drops rep, stays version 2, and opens.
 const pub=publicProject(back);
 assert.equal(pub.version,2);assert.deepEqual(pub.architecture.shapes,back.architecture.shapes);assert.equal(pub.architecture.nodes[3].shape,t.gavelId);
 assert(!JSON.stringify(pub).includes('"rep"'));assert.deepEqual(parseProject(JSON.stringify(pub)),pub);n++;
 // Deletion (D18): removing the court takes its spec with it; the result reopens, stays version 2, and draws.
 const gone=removeItem(back,'node','court');
 assert(!Object.hasOwn(gone.architecture,'shapes'),'removeItem prunes the orphaned spec');assert.equal(gone.version,2);
 const reopened=parseProject(JSON.stringify(gone));assert.deepEqual(reopened,gone);assert(!Object.hasOwn(reopened.architecture,'shapes'));assert.equal(reopened.version,2);
 const drawnAfter=presentationSvg(reopened);assert(!drawnAfter.includes('data-icon="cs_'),'the deleted shape is drawn nowhere');assert.equal(presentationSvg(reopened),drawnAfter,'and draws the same twice');
 // Undo puts back the snapshot taken before the deletion, which opens.
 assert.deepEqual(parseProject(JSON.stringify(back)),back,'the undo snapshot reopens');
 // Deleting a connection keeps the shape: the court is still there.
 const unlinked=removeItem(back,'edge','review');assert.deepEqual(unlinked.architecture.shapes,back.architecture.shapes);assert.deepEqual(parseProject(JSON.stringify(unlinked)),unlinked);n++;
 // Inserting a component on the connection into the court keeps the spec.
 const inserted=insertComponent(back,'review',node('clerk',{label:'Clerk',kind:'pipeline',icon:'approval'}),'file');
 assert.deepEqual(inserted.architecture.shapes,back.architecture.shapes,'insertComponent keeps a.shapes');assert.deepEqual(parseProject(JSON.stringify(inserted)),inserted);n++;
 // Picking a library icon on the last shaped component removes the shape, its report and the spec.
 const picked=studioPatch(back,'court',{icon:'approval',kind:catalog.approval.kind,shape:undefined,rep:undefined});
 const pickedCourt=picked.architecture.nodes.find(x=>x.id==='court')!;
 assert(!Object.hasOwn(picked.architecture,'shapes')&&!Object.hasOwn(pickedCourt,'shape')&&!Object.hasOwn(pickedCourt,'rep'),'no shape, no report, no spec');
 assert.equal(nodeArt(pickedCourt,picked.architecture).key,'approval');assert.equal(picked.version,2,'still version 2');
 assert.deepEqual(parseProject(JSON.stringify(picked)),picked);n++;
 process.stdout.write(`registry child: ${n} checks\n`);
}

// ---- Honest rendering (D3) and exit 6's captions (D12), on hand-built general diagrams.
/** The end of the element that starts at `at` (a <g …>), counting nested groups. */
function groupEnd(s:string,at:number){
 let depth=0;const re=/<g[\s>]|<\/g>/g;re.lastIndex=at;
 for(let m=re.exec(s);m;m=re.exec(s)){if(m[0]==='</g>'){if(--depth===0)return re.lastIndex;}else depth++;}
 throw new Error('unclosed group');
}
/** Every software caption D12 names that a surface shows. */
function softwareCaptions(surface:string,a:Architecture):string[]{
 const found:string[]=[];
 for(const m of surface.matchAll(/<g data-node="([^"]*)"/g)){
  const inner=surface.slice(m.index,groupEnd(surface,m.index!)),n=a.nodes.find(x=>escapeXml(x.id)===m[1]);
  if(inner.includes('class="aa-mono"'))found.push(`${m[1]}: a subtitle`);
  const title=inner.match(/<title>([^<]*)<\/title>/)?.[1];
  if(n&&title!==escapeXml(n.description))found.push(`${m[1]}: tooltip ${JSON.stringify(title)}`);
 }
 if(surface.includes('COMPONENT ROLES'))found.push('COMPONENT ROLES');
 for(const m of surface.matchAll(/.{0,30}architecture.{0,30}/gi))found.push(`the word: ${m[0]}`);
 const text=surface.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g,'').match(/>[^<]+</g)?.map(t=>t.slice(1,-1).trim())??[];
 for(const t of text){
  for(const r of ROLE_LABELS)if(new RegExp(`(^|[^A-Z])${r.replace(/[/]/g,'\\/')}([^A-Z]|$)`).test(t))found.push(`role label ${r} in ${JSON.stringify(t)}`);
  if(SOFTWARE_LABELS.has(t))found.push(`software label ${t}`);
 }
 return found;
}
const softwareIcons=(surface:string)=>[...surface.matchAll(/data-icon="([^"]+)"/g)].map(m=>m[1]).filter(isSoftwareIcon);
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

console.log(`PASS: ${checks} explain render checks (nodeArt on the library path over ${iconIds.length} icons; surfaceCopy and its grep guard; Project v2 parse, D17 tamper cases and D18 pruning over the registry and a temporary one; honest rendering on general diagrams, every Node surface free of software captions).`);
