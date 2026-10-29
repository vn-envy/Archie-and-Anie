import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {project,parseProject,placeNode,removeItem,cleanGraph,pngSize,insertComponent,withV2} from '../lib/studio/project.ts';
import {publicProject} from '../lib/studio/presentation.ts';
import {pruneShapes} from '../lib/shapes/prune.ts';
import type {Architecture,Node} from '../lib/architecture/model.ts';
import {KIT_SHAPES,KIT_SHAPE_NAMES} from '../lib/shapes/registry.ts';
import {renderSvg,renderHtml,layout} from '../lib/architecture/render.ts';
import {sample} from '../lib/architecture/sample.ts';
import {playerConfig} from '../lib/studio/story-player.ts';
let checked=0;
for(const file of readdirSync('public/examples').filter(n=>n.endsWith('.json'))){const v=JSON.parse(readFileSync('public/examples/'+file,'utf8'));if(!v.architecture)continue;const p=project(v.architecture);assert.deepEqual(parseProject(JSON.stringify(p)),p,file+' round-trip');checked++;}
let p=project(sample);const before=structuredClone(p),removed=removeItem(p,'node',p.architecture.nodes[0].id);assert(!removed.architecture.edges.some(e=>e.source===sample.nodes[0].id||e.target===sample.nodes[0].id));assert.deepEqual(p,before,'immutable edits');assert.deepEqual(parseProject(JSON.stringify(removed)),removed);
const empty=project({...sample,nodes:[],edges:[],flows:[],boundaries:[]});assert(!/NaN|Infinity/.test(renderSvg(empty.architecture)));assert.deepEqual(parseProject(JSON.stringify(empty)),empty);
const testGraph={...empty.architecture,nodes:sample.nodes.slice(0,4).map((n,i)=>({...n,id:['a','b','c','d'][i]})),edges:[['ab','a','b'],['bc','b','c'],['cd','c','d']].map(([id,source,target])=>({...sample.edges[0],id,source,target})),flows:[{id:'f',label:'Path',description:'',edgeIds:['ab','bc','cd']},{id:'f-part-1',label:'Existing',description:'',edgeIds:['ab']}]};
const split=removeItem(project(testGraph),'edge','bc');assert.equal(new Set(split.architecture.flows.map(f=>f.id)).size,split.architecture.flows.length);parseProject(JSON.stringify(split));
const moved=placeNode(project(testGraph),'a',{x:-360,y:0});const svg=renderSvg(moved.architecture,{positions:moved.positions});assert.match(svg,/data-node="a"[^>]*transform="translate\(-360 0\)"/);assert.match(renderHtml(moved.architecture,{positions:moved.positions}),/translate\(-360 0\)/);assert(!svg.includes('node-hit'),'export excludes interactive hit regions');assert.throws(()=>placeNode(moved,'a',layout(moved.architecture,moved.positions).points.get('b')!));
const tamper=(fn:(v:any)=>void)=>{const v=structuredClone(p);fn(v);assert.throws(()=>parseProject(JSON.stringify(v)));};
tamper(v=>v.positions.missing={x:0,y:0});tamper(v=>v.positions[v.architecture.nodes[0].id]={x:999999,y:0});tamper(v=>v.architecture.nodes[0].icon='not-an-icon');tamper(v=>v.architecture.edges[0].source='missing');tamper(v=>v.architecture.nodes[0].id='constructor');tamper(v=>v.architecture.nodes[0].html='<script/>');
// Story camera: new projects and old ones that followed the action open in shallow focus; old "no follow" stays framed and sharp.
assert.equal(playerConfig(project(sample)).lens,'shallow');
assert.equal(playerConfig({...p,presentation:{...p.presentation,focus:false}}).lens,'deep');
for(const lens of ['shallow','deep','follow'] as const){const v={...p,presentation:{...p.presentation,lens}};assert.equal(parseProject(JSON.stringify(v)).presentation.lens,lens);}
tamper(v=>v.presentation.lens='tilt');
assert.deepEqual([playerConfig(project(sample)).aperture,playerConfig(project(sample)).push],[1,true],'standard focus strength and push-in by default');
{const v={...p,presentation:{...p.presentation,aperture:1.7,push:false}};assert.deepEqual(parseProject(JSON.stringify(v)).presentation,v.presentation);}
tamper(v=>v.presentation.aperture=5);tamper(v=>v.presentation.push='yes');
// The video dialog's note (S18 3): for 9:16 and 4:5 only, when the diagram is more than twice as wide as it is tall.
{const dialog=readFileSync('components/studio/video-dialog.tsx','utf8');
 assert.equal(dialog.split("'Wide diagrams read best in 16:9 or 1:1.'").length,2,'the wide-diagram note keeps its exact copy');
 assert.match(dialog,/tall=preset==='9:16'\|\|preset==='4:5',/,'the note is for 9:16 and 4:5');
 assert.match(dialog,/wide=tall&&measured!==null&&measured>2;/,'the note shows when the diagram is wider than 2:1');
 // Opening the dialog costs nothing: the measurement (a full route search with saved positions) runs only for the tall
 // shapes, after paint, in an effect; never while rendering.
 assert.match(dialog,/useEffect\(\(\)=>\{if\(!open\|\|!tall\|\|measured!==null\)return;[^\n]*requestAnimationFrame\([^\n]*setTimeout\(\(\)=>setShape\(\{of:\[project\.architecture,project\.positions\],aspect:diagramAspect\(/,'the note is measured after paint, for the tall shapes only');
 assert.equal(dialog.split('diagramAspect(').length,3,'diagramAspect is defined once and called once, inside that effect');
 assert.match(dialog,/\{wide&&<p className="video-warning" role="note">\{WIDE_NOTE\}<\/p>\}/,'the note is shown in the dialog');
 const aspect=(a:Parameters<typeof renderSvg>[0])=>{const [,,w,h]=renderSvg(a,{interactive:true}).match(/viewBox="([^"]+)"/)![1].split(/\s+/).map(Number);return w/h;};
 const shown=Object.fromEntries(['prometheus','v3-01-plant-ai-quality','dify-ux-flow','tauri','dify-ai','deno'].map(f=>[f,aspect(project(JSON.parse(readFileSync(`public/examples/${f}.json`,'utf8')).architecture).architecture)>2]));
 assert.deepEqual(shown,{prometheus:true,'v3-01-plant-ai-quality':true,'dify-ux-flow':true,tauri:false,'dify-ai':false,deno:false},'which examples get the note');
 // The stored volcano lesson draws 1.76:1 through this code's Paste path (not the split plan's 2.38:1 chain).
 assert.equal(aspect(parseProject(readFileSync('scripts/fixtures/video/wide-chain.archie.json','utf8')).architecture)>2,false,'the wide-chain fixture opens at 1.76:1 here');}
const size=pngSize(340,30430);assert(size.width*size.height<=24000000);assert(size.height<=10000);assert(size.width<=2400);
// Project v2 (D4): every example marked general, with an icon report, saves and reopens unchanged; nothing downgrades.
let v2Checked=0;
const report={status:'needs-review',candidates:['service','worker'],domain:'software'} as const;
for(const file of readdirSync('public/examples').filter(n=>n.endsWith('.json'))){
 const v=JSON.parse(readFileSync('public/examples/'+file,'utf8'));if(!v.architecture)continue;
 const a:Architecture={...v.architecture,subject:'general',nodes:v.architecture.nodes.map((n:Node,i:number)=>i?n:{...n,rep:{...report,candidates:[...report.candidates]}})};
 const p=project(a);assert.equal(p.version,2,file+' needs version 2');
 const back=parseProject(JSON.stringify(p,null,2));assert.deepEqual(back,p,file+' v2 round-trip');assert.equal(JSON.stringify(parseProject(JSON.stringify(back))),JSON.stringify(back),file+' byte-stable once opened');
 const pub=publicProject(back);assert.equal(pub.version,2);assert(!JSON.stringify(pub).includes('"rep"'));assert.deepEqual(parseProject(JSON.stringify(pub)),pub,file+' public copy reopens');
 const removed=removeItem(back,'node',a.nodes[0].id);assert.equal(removed.version,2,'never downgraded');assert.deepEqual(parseProject(JSON.stringify(removed)),removed);
 v2Checked++;
}
// The tamper cases: version 1 stays strict, version 2's fields are closed, and a kit shape must come from the registry.
const v2p=withV2(project({...sample,subject:'general'}));
/** A saved file as the tamper cases edit it. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- tampering means writing what the types forbid
type Json=any;
const tamper2=(fn:(v:Json)=>void)=>{const v=structuredClone(v2p);fn(v);assert.throws(()=>parseProject(JSON.stringify(v)));};
tamper(v=>v.architecture.subject='general');tamper(v=>v.architecture.shapes={});tamper(v=>v.architecture.nodes[0].shape='cs_aaaaaaaaaaaa');tamper(v=>v.architecture.nodes[0].rep=report);
tamper2(v=>v.version=3);tamper2(v=>v.architecture.subject='software');tamper2(v=>v.architecture.nodes[0].rep={...report,status:'sure'});tamper2(v=>v.architecture.nodes[0].rep={...report,candidates:['a','b','c','d','e']});
tamper2(v=>v.architecture.nodes[0].shape='cs_aaaaaaaaaaaa');tamper2(v=>{v.architecture.nodes[0].shape='cs_aaaaaaaaaaaa';v.architecture.shapes={cs_aaaaaaaaaaaa:{kit:1,label:'Fake',family:'amber',parts:[]}};});
tamper2(v=>v.architecture.shapes={gavel:{}});tamper2(v=>v.architecture.nodes[0].html='<script/>');
{const v:Json=structuredClone(v2p);v.architecture.shapes={cs_aaaaaaaaaaaa:{kit:1}};const opened=parseProject(JSON.stringify(v));assert(!('shapes' in opened.architecture),'an unused kit shape is dropped on open');assert.deepEqual(opened,parseProject(JSON.stringify(v2p)));}
// Kit shapes over the real registry, on a copy of scripts/fixtures/projects/cs-civic.v2.archie.json (its court is drawn
// with the gavel): the D17 tamper cases, and the edits that remove a shaped component never leave its spec behind (D18).
const civicText=readFileSync('scripts/fixtures/projects/cs-civic.v2.archie.json','utf8'),civic=parseProject(civicText);
const GAVEL=KIT_SHAPE_NAMES.gavel,BALLOT=KIT_SHAPE_NAMES.ballot_box,court=civic.architecture.nodes.find(n=>n.shape===GAVEL)!;
assert.equal(civic.version,2);assert.deepEqual(Object.keys(civic.architecture.shapes!),[GAVEL]);
assert.equal(JSON.stringify(parseProject(JSON.stringify(civic,null,2)),null,2)+'\n',civicText,'cs-civic saves and reopens byte for byte');
assert(renderSvg(civic.architecture).includes(`data-icon="${GAVEL}"`),'the court is drawn with the gavel');
const tamper3=(fn:(v:Json)=>void,why:RegExp)=>{const v:Json=structuredClone(civic);fn(v);assert.throws(()=>parseProject(JSON.stringify(v)),why);};
tamper3(v=>{v.architecture.nodes[3].shape='cs_000000000000';v.architecture.shapes={cs_000000000000:v.architecture.shapes[GAVEL]};},/not in the kit/);
tamper3(v=>{const part=v.architecture.shapes[GAVEL].parts[0],k=Object.keys(part).find(k=>typeof part[k]==='number')!;part[k]+=0.5;},/differs/);
tamper3(v=>{v.architecture.nodes[3].shape=BALLOT;},/does not include/);
tamper3(v=>{for(let i=0;i<=12;i++){const k=`cs_${i.toString(16).padStart(12,'0')}`;v.architecture.shapes[k]=v.architecture.shapes[GAVEL];v.architecture.nodes.push({...v.architecture.nodes[3],id:`judge-${i}`,shape:k});}},/at most 12/);
{const v:Json=structuredClone(civic);v.architecture.shapes[BALLOT]=structuredClone(KIT_SHAPES[BALLOT]);const opened=parseProject(JSON.stringify(v));assert.deepEqual(Object.keys(opened.architecture.shapes!),[GAVEL],'an unused registry shape is dropped on open');assert.deepEqual(opened,civic);}
assert.deepEqual(Object.keys(cleanGraph({...civic.architecture,shapes:{...civic.architecture.shapes,[BALLOT]:KIT_SHAPES[BALLOT]}}).shapes!),[GAVEL],'cleanGraph drops a spec nothing uses');
// Delete the cs_ node, then reopen: no shapes key, still version 2. Undo restores the snapshot, which parses.
const deleted=removeItem(civic,'node',court.id);
assert(!('shapes' in deleted.architecture),'deleting the last shaped component removes shapes');assert.equal(deleted.version,2);assert.deepEqual(parseProject(JSON.stringify(deleted)),deleted,'and it reopens');
assert.deepEqual(parseProject(JSON.stringify(civic)),civic,'the undo snapshot reopens');
const into=civic.architecture.edges.find(e=>e.target===court.id)!;
const inserted=insertComponent(civic,into.id,{id:'inserted',label:'Inserted',kind:'service',description:'',evidence:''},'inserted-edge');
assert.deepEqual(inserted.architecture.shapes,civic.architecture.shapes,'insertComponent on an edge into a shaped component keeps the spec');assert.deepEqual(parseProject(JSON.stringify(inserted)),inserted);
// Picking a library icon on the last cs_ node (the studio's updateNode: patched fields set to undefined are removed,
// then pruneShapes) removes shapes, and the result reopens.
const relabel=pruneShapes({...civic.architecture,nodes:civic.architecture.nodes.map(n=>{if(n.id!==court.id)return n;const next:Node={...n,icon:'approval'};delete next.shape;delete next.rep;return next;})});
assert(!('shapes' in relabel),'picking a library icon on the last shaped component removes shapes');assert.deepEqual(parseProject(JSON.stringify({...civic,architecture:relabel})).architecture,relabel);
console.log(`Studio checks passed: ${checked} example round-trips, empty draft, immutable deletion, unique split flows, position/export parity, collision guard, unsafe imports, story camera, video note, bounded PNG; ${v2Checked} version-2 round-trips, version-2 tamper cases and kit shapes over the registry (cs-civic.v2: tamper cases, pruning on delete, undo, insert and icon change).`);
