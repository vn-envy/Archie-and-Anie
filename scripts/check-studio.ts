import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {project,parseProject,placeNode,removeItem,cleanGraph,pngSize} from '../lib/studio/project.ts';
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
console.log(`Studio checks passed: ${checked} example round-trips, empty draft, immutable deletion, unique split flows, position/export parity, collision guard, unsafe imports, story camera, video note, bounded PNG.`);
