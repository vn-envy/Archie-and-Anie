import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {project,parseProject,placeNode,removeItem,cleanGraph,pngSize,insertComponent,withV2,type Project} from '../lib/studio/project.ts';
import {publicProject} from '../lib/studio/presentation.ts';
import {pruneShapes} from '../lib/shapes/prune.ts';
import type {Architecture,Node} from '../lib/architecture/model.ts';
import type {CsId,ShapeSpec} from '../lib/shapes/types.ts';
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
// Deletion (D18): the edits that remove a shaped component never leave its spec behind. The registry holds no
// shapes until WS-C's p2-C1, so these run on the in-memory project; check-explain-render reopens them over a
// temporary registry, and part 2 over the real one.
const X='cs_aaaaaaaaaaaa' as CsId,Y='cs_bbbbbbbbbbbb' as CsId,spec={kit:1,label:'Gavel',family:'amber',parts:[]} as ShapeSpec;
const shaped:Project=withV2({...v2p,architecture:{...v2p.architecture,nodes:v2p.architecture.nodes.map((n,i)=>i===1?{...n,shape:X}:n),shapes:{[X]:spec,[Y]:spec}}});
assert.deepEqual(Object.keys(cleanGraph(shaped.architecture).shapes!),[X],'cleanGraph drops a spec nothing uses');
const deleted=removeItem(shaped,'node',shaped.architecture.nodes[1].id);
assert(!('shapes' in deleted.architecture),'deleting the last shaped component removes shapes');assert.equal(deleted.version,2);assert.deepEqual(parseProject(JSON.stringify(deleted)),deleted,'and it reopens');
const into=shaped.architecture.edges.find(e=>e.target===shaped.architecture.nodes[1].id)!;
assert.deepEqual(insertComponent(shaped,into.id,{id:'inserted',label:'Inserted',kind:'service',description:'',evidence:''},'inserted-edge').architecture.shapes,shaped.architecture.shapes,'insertComponent on an edge into a shaped component keeps the spec');
const relabel=pruneShapes({...shaped.architecture,nodes:shaped.architecture.nodes.map((n,i)=>{if(i!==1)return n;const next:Node={...n,icon:'worker'};delete next.shape;return next;})});
assert(!('shapes' in relabel),'picking a library icon on the last shaped component removes shapes');
console.log(`Studio checks passed: ${checked} example round-trips, empty draft, immutable deletion, unique split flows, position/export parity, collision guard, unsafe imports, story camera, bounded PNG; ${v2Checked} version-2 round-trips, version-2 tamper cases and shape pruning on delete, insert and icon change.`);
