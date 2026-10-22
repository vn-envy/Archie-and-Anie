import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {project,parseProject,placeNode,removeItem,cleanGraph,pngSize,insertComponent,withV2,needsV2,projectNeedsV2,type Project} from '../lib/studio/project.ts';
import {compileIr} from '../lib/ir/compile.ts';
import {parseIr} from '../lib/ir/text.ts';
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
// P3, Project v2 (plan 3.3): a view, carries=, say=, a stepDwell and a dwell above 7 are version-2 fields. Each kind
// compiled from Archie IR saves, reopens byte for byte and publishes as version 2 with its view and narration.
const kinded=(lines:string[])=>compileIr(parseIr(['version 2',...lines].join('\n'))).architecture;
const KINDED:Record<string,Architecture>={
 cycle:kinded(['title The water cycle','kind cycle','loop ocean evap cloud rain river','concept ocean "Ocean" icon=lake slot="START"','concept evap "Evaporation" icon=water_cycle','concept cloud "Clouds" icon=cloud','concept rain "Precipitation" icon=rain','concept river "Rivers" icon=river','concept ground "Groundwater" icon=aquifer',
  'rel ocean -> evap transfer "heat lifts vapour" id=r1 carries=water say="The sun warms the ocean."','rel evap -> cloud transfer "condenses" id=r2','rel cloud -> rain transfer "falls" id=r3','rel rain -> river transfer "runs off" id=r4','rel river -> ocean transfer "flows back" id=r5','rel rain -> ground transfer "soaks in" id=r6','rel ground -> rain feedback "springs" id=r7',
  'story round "Round the cycle" say="Follow one drop of water." : r1 r2 r3 r4 r5']),
 timeline:kinded(['title A bill becomes law','kind timeline wrap=2','concept draft "Draft" icon=regulation at="Week 1" order=1','concept vote "Vote" icon=approval at="Week 4" order=2','concept sign "Signed" icon=regulation at="Week 6" order=3','rel draft -> vote sequence "debated" id=t1','rel vote -> sign sequence "passed" id=t2 say="It goes to be signed."','rel vote -> draft feedback "amended" id=t3']),
 journey:kinded(['title A hospital visit','kind journey','concept arrive "Arrive" icon=customer','concept triage "Triage" icon=approval','concept treat "Treat" icon=meeting','rel arrive -> triage request "checks in" id=j1 carries=document','rel triage -> treat request "called in" id=j2','group patient "Patient" : arrive','group staff "Staff" : triage treat']),
 process:kinded(['title Fundraising','kind process','concept pitch "Pitch" icon=meeting','concept fund "Funding" icon=approval','rel pitch -> fund request "asks" id=p1 carries=coin','rel fund -> pitch feedback "reports back" id=p2']),
};
let kindedChecked=0;
for(const [kind,a] of Object.entries(KINDED)){
 assert.equal(a.view?.kind,kind);assert(needsV2(a),`${kind} needs version 2`);
 const p=project(a);assert.equal(p.version,2,kind);
 const text=JSON.stringify(p,null,2),back=parseProject(text);assert.deepEqual(back,p,`${kind} v2 round-trip`);assert.equal(JSON.stringify(parseProject(JSON.stringify(back,null,2)),null,2),JSON.stringify(back,null,2),`${kind} byte-stable once opened`);
 const pub=publicProject(back);assert.equal(pub.version,2);assert.deepEqual(pub.architecture.view,a.view,`${kind}: the public copy keeps the view`);
 assert.deepEqual(pub.architecture.edges.map(e=>[e.carries,e.say]),a.edges.map(e=>[e.carries,e.say]),`${kind}: and carries and say`);assert.deepEqual(parseProject(JSON.stringify(pub)),pub,`${kind} public copy reopens`);
 kindedChecked++;
}
/** The cycle project as a saved file to edit. */
const cycleV2=project(KINDED.cycle),edit=(fn:(v:Json)=>void)=>{const v:Json=structuredClone(cycleV2);fn(v);return v;};
const refuses=(fn:(v:Json)=>void,why:RegExp,what:string)=>assert.throws(()=>parseProject(JSON.stringify(edit(fn))),(e:unknown)=>e instanceof Error&&why.test(e.message),what);
const UNSUPPORTED=/not a supported Archie & Anie project/;
// Version 1 stays strict: each P3 field in a version-1 file is refused.
for(const [what,fn] of [['view',(v:Json)=>{v.architecture.view={kind:'process'};}],['edge.carries',(v:Json)=>{v.architecture.edges[0].carries='water';}],['edge.say',(v:Json)=>{v.architecture.edges[0].say='';}],
 ['flow.say',(v:Json)=>{v.architecture.flows[0].say='x';}],['stepDwell',(v:Json)=>{v.presentation.stepDwell={};}],['a dwell of 12',(v:Json)=>{v.presentation.dwell[v.architecture.nodes[0].id]=12;}]] as [string,(v:Json)=>void][])
 assert.throws(()=>{const v:Json=structuredClone(p);fn(v);parseProject(JSON.stringify(v));},UNSUPPORTED,`version 1 with ${what}`);
// Version 2's P3 fields are closed.
for(const [what,fn] of [['kind',(v:Json)=>{v.architecture.view.kind='ring';}],['engine',(v:Json)=>{v.architecture.view.engine=2;}],['a view key',(v:Json)=>{v.architecture.view.extra=1;}],
 ['a short loop',(v:Json)=>{v.architecture.view.loop=['ocean','evap'];}],['a long loop',(v:Json)=>{v.architecture.view.loop=Array.from({length:17},(_,i)=>`n${i}`);}],['a slot',(v:Json)=>{v.architecture.view.slots.ocean='x'.repeat(17);}],
 ['order 1000',(v:Json)=>{v.architecture.view.order={ocean:1000};}],['order 1.5',(v:Json)=>{v.architecture.view.order={ocean:1.5};}],['wrap 9',(v:Json)=>{v.architecture.view.wrap=9;}],['wrap 1',(v:Json)=>{v.architecture.view.wrap=1;}],
 ['carries',(v:Json)=>{v.architecture.edges[0].carries='fire';}],['edge say',(v:Json)=>{v.architecture.edges[0].say='x'.repeat(241);}],['flow say',(v:Json)=>{v.architecture.flows[0].say='x'.repeat(241);}],['an edge key',(v:Json)=>{v.architecture.edges[0].sound='x';}],
 ['a dwell of 21',(v:Json)=>{v.presentation.dwell.ocean=21;}],['a step dwell of 21',(v:Json)=>{v.presentation.stepDwell={round:{r1:21}};}],['a step dwell of 1',(v:Json)=>{v.presentation.stepDwell={round:{r1:1}};}],['a step key',(v:Json)=>{v.presentation.stepDwell={round:{'^end':3}};}],
 ['shapeCandidates',(v:Json)=>{v.architecture.nodes[0].rep={status:'exact',candidates:[],domain:null,shapeCandidates:['gavel']};}]] as [string,(v:Json)=>void][])
 refuses(fn,UNSUPPORTED,`version 2: ${what}`);
// The cross-checks (D29): the view and the step dwells name what the graph holds, and the view fits it.
refuses(v=>{v.architecture.view.feedback=['r7','r7'];},/duplicate IDs/,'a feedback edge twice');
for(const [what,fn] of [['feedback',(v:Json)=>{v.architecture.view.feedback=['gone'];}],['loop',(v:Json)=>{v.architecture.view.loop=['ocean','evap','gone'];}],['slots',(v:Json)=>{v.architecture.view.slots={gone:'X'};}],['order',(v:Json)=>{v.architecture.view.order={gone:1};}]] as [string,(v:Json)=>void][])
 refuses(fn,/layout refers to missing components/,`a view's ${what} names a missing id`);
refuses(v=>{v.architecture.view.loop=['ocean','cloud','evap'];},/The ring needs a connection from Ocean to Clouds/,'a ring edge that is missing');
refuses(v=>{delete v.architecture.view.loop;},/A cycle needs its ring named in order/,'a cycle with no loop');
refuses(v=>{v.architecture.view.loop=['ocean','evap','ocean'];},/A step appears twice/,'a repeated ring member');
refuses(v=>{v.architecture.view={kind:'timeline'};},/A timeline runs one way/,'a timeline on a cycle');
refuses(v=>{v.architecture.view={kind:'journey',feedback:['r7']};},/two top-level groups/,'a journey without lanes');
refuses(v=>{v.architecture.nodes.push(...Array.from({length:55},(_,i)=>({...v.architecture.nodes[0],id:`extra-${i}`})));},/up to 60 components; this diagram has 61/,'a 61-node kinded view');
refuses(v=>{v.presentation.stepDwell={gone:{'^start':3}};},/step timing refers to a missing step/,'a step dwell for a missing flow');
refuses(v=>{v.presentation.stepDwell={round:{r6:3}};},/step timing refers to a missing step/,'a step dwell for an edge outside its flow');
{const v=edit(x=>{x.architecture.nodes[0].rep={status:'exact',candidates:[],domain:null,shapeCandidates:['cs_aaaaaaaaaaaa']};});assert.deepEqual(parseProject(JSON.stringify(v)).architecture.nodes[0].rep,v.architecture.nodes[0].rep,'rep.shapeCandidates opens (3.12)');}
{const v=edit(x=>{x.presentation.dwell.ocean=20;x.presentation.stepDwell={round:{'^start':2,r5:20}};});assert.deepEqual(parseProject(JSON.stringify(v)).presentation,v.presentation,'a dwell of 20 and step dwells of 2 and 20 open');}
// needsV2 and projectNeedsV2: a key with no value counts for nothing; an empty say is a value.
const plain=project(sample).architecture,edge0=plain.edges[0],flow0=plain.flows[0];
for(const [a,want] of [[{...plain,view:{kind:'process'}},true],[{...plain,view:undefined},false],[{...plain,edges:[{...edge0,carries:'spark'}]},true],[{...plain,edges:[{...edge0,say:''}]},true],[{...plain,edges:[{...edge0,say:undefined,carries:undefined}]},false],[{...plain,flows:[{...flow0,say:'x'}]},true],[{...plain,flows:[{...flow0,say:undefined}]},false]] as [Architecture,boolean][])
 assert.equal(needsV2(a),want,JSON.stringify({view:a.view,e:a.edges[0],f:a.flows[0]}));
const present=project(sample).presentation;
for(const [presentation,want] of [[present,false],[{...present,dwell:{[plain.nodes[0].id]:7}},false],[{...present,dwell:{[plain.nodes[0].id]:7.5}},true],[{...present,stepDwell:{}},true],[{...present,stepDwell:undefined},false]] as [Project['presentation'],boolean][])
 assert.equal(projectNeedsV2({architecture:plain,presentation}),want,JSON.stringify(presentation));
// The stepDwell fixture: its only version-2 data is a stepDwell and a dwell of 12, so its diagram alone would be version
// 1. project() and publicProject version it from the whole project: it stays version 2, and it parses back.
const NARRATED='scripts/fixtures/projects/narrated-stepdwell.v2.archie.json',narratedText=readFileSync(NARRATED,'utf8'),narrated=parseProject(narratedText);
assert.equal(narrated.version,2);assert.equal(needsV2(narrated.architecture),false,'the diagram needs no version 2');assert(projectNeedsV2(narrated));
assert.deepEqual(Object.values(narrated.presentation.dwell).filter(s=>s>7),[12]);assert.deepEqual(narrated.presentation.stepDwell,{nutrients:{'^start':6,e_nutrients:9.5}});
assert.equal(JSON.stringify(parseProject(JSON.stringify(narrated,null,2)),null,2)+'\n',narratedText,'the stepDwell fixture saves and reopens byte for byte');
{const v1:Json={...structuredClone(narrated),version:1};assert.throws(()=>parseProject(JSON.stringify(v1)),UNSUPPORTED,'as version 1 it is refused');}
const fresh=project(narrated.architecture,undefined,narrated.presentation);assert.equal(fresh.version,2,'project() keeps it version 2');assert.deepEqual(parseProject(JSON.stringify(fresh)),fresh,'and it parses back');
assert.equal(project(narrated.architecture).version,1,'a new project of the same diagram is version 1');
const narratedPub=publicProject(narrated);assert.equal(narratedPub.version,2,'publicProject keeps it version 2');assert.deepEqual(narratedPub.presentation,narrated.presentation);
assert.deepEqual(parseProject(JSON.stringify(narratedPub)),narratedPub,'the public copy parses back');assert.equal(JSON.stringify(publicProject(parseProject(JSON.stringify(narratedPub)))),JSON.stringify(narratedPub),'and is stable');
console.log(`Studio checks passed: ${checked} example round-trips, empty draft, immutable deletion, unique split flows, position/export parity, collision guard, unsafe imports, story camera, bounded PNG; ${v2Checked} version-2 round-trips, version-2 tamper cases and kit shapes over the registry (cs-civic.v2: tamper cases, pruning on delete, undo, insert and icon change); ${kindedChecked} kinded version-2 round trips, P3 tamper cases and cross-checks, and the stepDwell fixture (project() and publicProject keep it version 2).`);
