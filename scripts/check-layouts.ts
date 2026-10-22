import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import type {Architecture,View,ViewKind} from '../lib/architecture/model.ts';
import {layout,systemLayout,renderSvg,edgeRoutes} from '../lib/architecture/render.ts';
import {geometry,type Geometry} from '../lib/architecture/geometry.ts';
import {parsePath} from '../lib/architecture/path.ts';
import {viewProblem} from '../lib/architecture/layouts/validate.ts';
import {inferLoop} from '../lib/architecture/layouts/loop.ts';
import {kindLint} from '../lib/architecture/layouts/lint.ts';
import {project,parseProject} from '../lib/studio/project.ts';
import {publicProject,routesFor} from '../lib/studio/presentation.ts';
import {softwareCaptions,slotOf} from './lib/software-captions.ts';
import {parseIr} from '../lib/ir/text.ts';
import {compileIr} from '../lib/ir/compile.ts';
import {lint,measure,plantedControls,kinded,templates,KINDED} from './benchmark/diagram-lint.ts';

/** Exit 3 and the layout half of exit 4 (docs/strategy/p3-explain-anything-plan.md, WS-C step 9; D13, D21, D29, D34).
 *  - Each kinded fixture compiles with no warning to its expected kind, and its render holds: the scaffold (cycle and
 *    timeline), 0 router fallbacks and 0 compromised routes, D34's 0 corner, clearance, port and foreign-component
 *    counts over a non-zero number of segments, the clockwise ring, monotonic chronology, exact lanes, no overlaps, no
 *    engine fallback, and expected.json's ring order, ring arcs, off-ring and orthogonal edges, lanes, order and
 *    feedback.
 *  - Per-kind goldens: the sha256 of each fixture's points, paths, scaffold and slots, keyed by kind@engine, in
 *    scripts/fixtures/layouts/golden.json. An engine-1 change fails them; a new behaviour is a new engine (D29).
 *    `--record` writes the file only when it is absent.
 *  - The 20 saved projects: the dispatcher is the system layout, and diagram-lint's counts are the frozen baseline.
 *  - WS-F's templates (templates/index.json) get the fixtures' common checks with their index kind.
 *  - Adversarial views: viewProblem names each, parseProject refuses each, and the dispatcher draws the system layout,
 *    marked precondition. A dense 20-component graph stops inferLoop on its step bound within 50 ms.
 *  - Grouped processes keep strict chronology, with one region per top-level group.
 *  - Timing: each engine ≤5 ms on a 15-component diagram; inferLoop ≤30 ms at 20 concepts.
 *  - Round trip: project(), parseProject, publicProject, edgeRoutes and routesFor; D21's arc rule on the water cycle.
 *  Run: node --import tsx scripts/check-layouts.ts [--record] */
type Pair=[string,string];
type Expected={id:string;kind:ViewKind;loop?:string[];ringEdges?:Pair[];offRing?:string[];orthogonal?:Pair[];
 lanes?:{group:string;label:string;members:string[]}[];before?:Pair[];sameRank?:Pair[];feedback:Pair[]};
const DIR='scripts/fixtures/layouts',GOLDEN=`${DIR}/golden.json`,BASELINE=`${DIR}/lint-baseline.json`;
const expected=(JSON.parse(readFileSync(`${DIR}/expected.json`,'utf8')) as {fixtures:Expected[]}).fixtures;
const sha=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const median=(f:()=>unknown,n=9)=>{const t:number[]=[];for(let i=0;i<n;i++){const s=performance.now();f();t.push(performance.now()-s);}return t.sort((x,y)=>x-y)[n>>1];};
const edgeOf=(a:Architecture,[s,t]:Pair)=>{const e=a.edges.find(x=>x.source===s&&x.target===t);assert(e,`an edge ${s} → ${t}`);return e;};
const report:string[]=[];

/** What a fixture's golden digests: where everything sits and runs, in a fixed order. */
function drawn(g:Geometry){
 return {points:[...g.points].map(([id,p])=>[id,p.x,p.y]),paths:[...g.paths],scaffold:g.scaffold??[],slots:[...g.slots??[]]};
}

/** The checks every kinded fixture and every template gets: the kind, no engine fallback, the scaffold exactly for a
 *  cycle or a timeline, 0 router fallbacks and 0 compromised routes, D34's counts at 0 over a non-zero number of
 *  segments, kindLint clean, and no software caption. */
function common(id:string,a:Architecture,kind:ViewKind|undefined){
 const view=a.view;
 assert.equal(view?.kind,kind,`${id}: ${kind?`a ${kind}`:'no view'}`);
 const g=geometry(a),svg=renderSvg(a,{}),k=kindLint(a,g),m=measure(a,g);
 assert.equal(g.fallback,undefined,`${id}: no engine fallback`);
 assert.equal(svg.includes('data-scaffold='),kind==='cycle'||kind==='timeline',`${id}: a scaffold exactly for a cycle or a timeline`);
 if(kind==='cycle')assert(svg.includes('data-scaffold="ring"'));if(kind==='timeline')assert(svg.includes('data-scaffold="rail"'));
 assert.deepEqual(g.routeStats.fallbacks,[],`${id}: 0 router fallbacks`);
 assert.deepEqual(g.routeStats.relaxed,[],`${id}: 0 compromised routes`);
 assert.deepEqual({corners:m.corners,clearance:m.clearance,offPort:m.offPort,foreign:m.foreign},{corners:0,clearance:0,offPort:0,foreign:0},`${id}: D34's counts`);
 assert(m.segments>0,`${id}: a non-zero segment count`);
 assert.deepEqual({chronology:k.chronology,lanes:k.lanes,overlaps:k.overlaps,fallback:k.fallback},{chronology:[],lanes:[],overlaps:[],fallback:undefined},`${id}: kindLint`);
 assert.deepEqual(softwareCaptions(svg,a),[],`${id}: no software caption, and every slot caption is the view's`);
 return {g,svg,k,m};
}

// 1. The kinded fixtures.
assert.deepEqual(expected.map(x=>x.id),KINDED,'expected.json and the lint name the same five fixtures');
const digests:Record<string,Record<string,string>>={};
for(const x of expected){
 const c=kinded(x.id),a=c.architecture,view=a.view;
 assert.deepEqual(c.warnings,[],`${x.id}: compiles with no warning`);
 const {g,svg,k,m}=common(x.id,a,x.kind);
 const ids=(pairs:Pair[]=[])=>pairs.map(p=>edgeOf(a,p).id);
 assert.deepEqual(view?.feedback??[],ids(x.feedback),`${x.id}: the feedback edges`);
 for(const [s,t] of x.before??[])assert(g.ranks!.get(s)!<g.ranks!.get(t)!,`${x.id}: ${s} before ${t}`);
 for(const [s,t] of x.sameRank??[])assert.equal(g.ranks!.get(s),g.ranks!.get(t),`${x.id}: ${s} and ${t} share a rank`);
 if(x.kind==='cycle'){
  assert.equal(k.clockwise,true,`${x.id}: the ring runs clockwise from 12 o'clock`);
  assert.deepEqual(view?.loop,x.loop,`${x.id}: the ring order`);
  for(const id of ids(x.ringEdges)){assert(g.fixed?.has(id),`${x.id}: ${id} is a fixed arc`);assert.equal(parsePath(g.paths.get(id)!).map(s=>s.kind).join(),'arc',`${x.id}: ${id} is one arc`);}
  for(const id of ids(x.orthogonal))assert(parsePath(g.paths.get(id)!).every(s=>s.kind==='line'),`${x.id}: ${id} is routed orthogonally`);
  for(const id of x.offRing??[])assert(!view?.loop?.includes(id)&&!g.ranks?.has(id),`${x.id}: ${id} is off the ring`);
  view!.loop!.forEach((id,i)=>assert.equal(g.slots?.get(id),`STAGE ${i+1}`,`${x.id}: ${id}'s default slot`));
  for(const id of view!.loop!)assert(svg.includes(`data-slot="1"`)&&slotOf(a,id)===g.slots?.get(id));
 }else assert.equal(k.clockwise,undefined);
 if(x.kind==='journey'){
  const boxes=x.lanes!.map(l=>g.boxes.find(b=>b.id===l.group)!);
  assert(boxes.every(Boolean),`${x.id}: one region per lane`);
  assert.deepEqual(g.boxes.map(b=>b.id),x.lanes!.map(l=>l.group),`${x.id}: exactly the lanes, in order`);
  boxes.forEach((b,i)=>{assert.equal(b.label,x.lanes![i].label);if(i)assert(b.y>boxes[i-1].y+boxes[i-1].h,`${x.id}: lanes run top to bottom`);});
  for(const l of x.lanes!)assert.deepEqual(a.boundaries.find(b=>b.id===l.group)?.nodeIds,l.members,`${x.id}: ${l.group}'s members`);
 }
 const key=`${x.kind}@${view?.engine??1}`;(digests[key]??={})[x.id]=sha(drawn(g));
 report.push(`${x.id} (${key}): ${a.nodes.length} components, ${m.segments} segments, ${g.paths.size} routes${x.kind==='cycle'?`, ${g.fixed?.size} ring arcs`:''}`);
}
// The same lint's planted controls, in this run.
const controls=plantedControls();
// WS-F's templates get the same checks, with the kind their index entry gives (the five fixtures plus five more);
// templates() refuses a templates/*.ir the index does not list, so none is present but unchecked.
const checked=templates().map(t=>{const {m}=common(`template ${t.id}`,t.architecture,t.kind==='system'?undefined:t.kind as ViewKind);return `${t.id} (${t.kind}, ${m.segments} segments)`;});

// 2. The per-kind goldens (D29).
if(!existsSync(GOLDEN)){
 assert(process.argv.includes('--record'),`${GOLDEN} is missing: record it once with --record, when WS-C merges`);
 writeFileSync(GOLDEN,JSON.stringify({$comment:'sha256 of each kinded fixture\'s points, paths, scaffold and slots, keyed by kind@engine (P3 plan WS-C step 9, D29). Recorded once, when WS-C merges. An engine-1 change fails it; a new behaviour must be a new engine number. check-layouts writes it only when it is absent.',digests},null,1)+'\n');
 report.push(`recorded ${GOLDEN}`);
}else{
 assert(!process.argv.includes('--record'),`${GOLDEN} exists, and is never re-recorded: a changed engine is a new engine (D29)`);
 assert.deepEqual(digests,(JSON.parse(readFileSync(GOLDEN,'utf8')) as {digests:unknown}).digests,'the per-kind goldens: an engine-1 change is a new engine (D29)');
}

// 3. The 20 saved projects: the dispatcher is the system layout, and the lint keeps its frozen counts.
const baseline=(JSON.parse(readFileSync(BASELINE,'utf8')) as {projects:Record<string,{contacts:number;corners:number;fallbacks:number;relaxed:number}>}).projects;
const saved=[...readdirSync('public/examples').filter(n=>n.endsWith('.json')).map(n=>`public/examples/${n}`),'docs/evaluations/consistency-article/consistency.archie.json'];
let projects=0;const d34={clearance:0,offPort:0,foreign:0,segments:0};
for(const file of saved){
 const p=JSON.parse(readFileSync(file,'utf8')) as {architecture?:Architecture;positions?:Record<string,{x:number;y:number}>};if(!p.architecture)continue;
 const a=p.architecture,name=file.split('/').pop()!;
 assert.equal(a.view,undefined,`${name} has no view`);
 assert.deepEqual(layout(a,p.positions),systemLayout(a,p.positions),`${name}: the dispatcher is the system layout`);
 const r=lint(a,p.positions),m=measure(a,geometry(a,p.positions));
 assert.deepEqual({contacts:r.contacts,corners:r.corners,fallbacks:r.fallbacks,relaxed:r.relaxed},baseline[name],`${name}: diagram-lint's frozen counts`);
 d34.clearance+=m.clearance;d34.offPort+=m.offPort;d34.foreign+=m.foreign;d34.segments+=m.segments;projects++;
}
assert.equal(projects,20,'the 20 saved projects');assert.equal(Object.keys(baseline).length,20);

// 4. Adversarial views: each named, refused on open, and drawn as the system layout.
const water=kinded('water-cycle').architecture,restaurant=kinded('restaurant').architecture,{feedback:_f,...plainRing}=water.view!;void _f;
const chain=(n:number,view:View):Architecture=>({title:'Chain',summary:'',boundaries:[],flows:[],notes:[],view,
 nodes:Array.from({length:n},(_,i)=>({id:`n${i}`,label:`Step ${i}`,kind:'service' as const,description:`Step ${i}.`,evidence:''})),
 edges:Array.from({length:n-1},(_,i)=>({id:`e${i}`,source:`n${i}`,target:`n${i+1}`,label:'next',kind:'request' as const,evidence:'',inferred:false}))});
const adversarial:[string,Architecture,RegExp][]=[
 ['a journey on a cyclic graph',{...restaurant,edges:[...restaurant.edges,{...restaurant.edges[0],id:'e_paid_guest',source:'paid',target:'guest'}]},/runs one way/],
 ['a cycle without a loop',{...water,view:{kind:'cycle'}},/ring named/],
 ['a loop with a repeated member',{...water,view:{...plainRing,loop:['ocean','evap','cloud','rain','ocean']}},/twice/],
 ['a loop with a missing edge',{...water,view:{...plainRing,loop:['ocean','cloud','evap','rain','river']}},/needs a connection/],
 ['a timeline on a cycle',{...water,view:{kind:'timeline'}},/runs one way/],
 ['a 61-component kinded view',chain(61,{kind:'process'}),/up to 60/],
];
for(const [what,a,problem] of adversarial){
 assert.match(viewProblem(a),problem,`viewProblem names ${what}`);
 const p={...project({...a,view:undefined}),version:2,architecture:a};
 assert.throws(()=>parseProject(JSON.stringify(p)),problem,`parseProject refuses ${what}`);
 const l=layout(a);assert.equal(l.fallback,'precondition',`${what}: the dispatcher marks it`);
 assert.deepEqual({...l,fallback:undefined},{...systemLayout(a),fallback:undefined},`${what}: drawn as the system layout`);
}
// "Show as: Cycle" on a dense graph: 20 components, 40 edges (each to the next two), so only the step bound stops it.
const dense:Architecture={...chain(20,{kind:'cycle'}),edges:Array.from({length:40},(_,i)=>({id:`d${i}`,source:`n${i%20}`,target:`n${(i%20+1+(i>=20?1:0))%20}`,label:'next',kind:'request' as const,evidence:'',inferred:false}))};
let stopped:ReturnType<typeof inferLoop>|undefined;const denseMs=median(()=>{stopped=inferLoop(dense);},5);
assert.equal(stopped?.bound,'steps','a dense 20-component graph stops on the step bound');
assert(denseMs<=50,`inferLoop stops within 50 ms on the dense graph (median ${denseMs.toFixed(1)} ms)`);

// 4b. A grouped process (plan 3.4: no two ranks share a column, chronology strict): the grouped-process fixture (a dev
// lesson with five ungrouped steps, two groups and a nested group) and a six-step chain in three groups in order. Each
// gets the common checks, and each top-level group with components is one region, in group order, holding exactly
// its own components and its nested groups'.
const steps=['grow','harvest','pack','ship','stock','sell'];
const farm=compileIr(parseIr(['version 2','title Farm to shelf','summary Food moves from the farm to the shop shelf.','subject general','kind process',
 ...steps.map(id=>`concept ${id} "${id[0].toUpperCase()}${id.slice(1)}" role=action domain=food desc="The ${id} step."`),
 ...steps.slice(1).map((id,i)=>`rel ${steps[i]} -> ${id} sequence "then"`),
 ...['farm','depot','shop'].map((g,i)=>`group ${g} "${g[0].toUpperCase()}${g.slice(1)}" : ${steps[2*i]} ${steps[2*i+1]}`)].join('\n'))).architecture;
for(const [id,a] of [['grouped-process',compileIr(parseIr(readFileSync(`${DIR}/grouped-process.ir`,'utf8'))).architecture],['three groups in order',farm]] as [string,Architecture][]){
 const {g}=common(id,a,'process'),top=a.boundaries.filter(b=>!b.parent);
 const own=(b:Architecture['boundaries'][number])=>new Set([b,...a.boundaries.filter(k=>k.parent===b.id)].flatMap(x=>x.nodeIds));
 assert.deepEqual(g.boxes.map(b=>b.id),top.filter(b=>own(b).size).map(b=>b.id),`${id}: one region per top-level group, in order`);
 for(const b of g.boxes){const mine=own(top.find(t=>t.id===b.id)!);
  for(const n of a.nodes){const p=g.points.get(n.id)!;assert.equal(p.x>b.x&&p.x<b.x+b.w&&p.y>b.y&&p.y<b.y+b.h,mine.has(n.id),`${id}: ${n.id} ${mine.has(n.id)?'inside':'outside'} ${b.id}`);}}
 for(const e of a.edges)assert(g.points.get(e.target)!.x>g.points.get(e.source)!.x,`${id}: ${e.source} → ${e.target} runs left to right`);
}

// 4c. Two engine edge cases the reviews found.
// A cycle whose off-ring components fell a unit apart (-795 and -796) gave the router two channels 1 unit apart, and
// two routes ran as one line for 246 units (D34 clearance 2). Off-ring components now sit on a 30-unit grid.
const offRing:Architecture={...chain(10,{kind:'cycle',loop:['n0','n1','n2']}),edges:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[2,0],[3,9],[0,3],[2,5]]
 .map(([s,t],i)=>({id:`e${i}`,source:`n${s}`,target:`n${t}`,label:'next',kind:'request' as const,evidence:'',inferred:false}))};
{const g=geometry(offRing),m=measure(offRing,g);assert.equal(g.fallback,undefined);assert.deepEqual({corners:m.corners,clearance:m.clearance},{corners:0,clearance:0},'off-ring components a unit apart: no two routes drawn as one');}
// A timeline whose order= keys run against its edges still keeps chronology along the rail: an event never sorts
// before its own cause (shared.ts timelineOrder).
{const f=kinded('fundraising').architecture,against={...f,view:{...f.view!,order:Object.fromEntries(f.nodes.map((n,i)=>[n.id,f.nodes.length-i]))}};
 assert.equal(viewProblem(against),'');assert.deepEqual(kindLint(against,geometry(against)).chronology,[],'a timeline with order= keys against its edges keeps chronology');}

// 5. Timing: each engine on a 15-component diagram, and inferLoop at 20 concepts.
const fifteen:Record<ViewKind,Architecture>={
 process:chain(15,{kind:'process'}),timeline:chain(15,{kind:'timeline',wrap:5}),
 cycle:(()=>{const c=chain(15,{kind:'cycle',loop:Array.from({length:12},(_,i)=>`n${i}`)});c.edges.push({...c.edges[0],id:'close',source:'n11',target:'n0'});return c;})(),
 journey:(()=>{const c=chain(15,{kind:'journey'});c.boundaries=[0,1,2].map(l=>({id:`l${l}`,label:`Lane ${l}`,parent:'',nodeIds:c.nodes.filter((_,i)=>i%3===l).map(n=>n.id),evidence:''}));return c;})(),
};
const timing:string[]=[];
for(const [kind,a] of Object.entries(fifteen) as [ViewKind,Architecture][]){
 const l=layout(a);assert.equal(l.fallback,undefined,`the 15-component ${kind} is laid out by its engine`);
 assert.deepEqual(kindLint(a,{...l,paths:new Map(),routeStats:{fallbacks:[],relaxed:[]}}).overlaps,[],`the 15-component ${kind} has no overlap`);
 const ms=median(()=>layout(a));timing.push(`${kind} ${ms.toFixed(2)} ms`);
 assert(ms<=5,`the ${kind} engine takes at most 5 ms on 15 components (median ${ms.toFixed(2)} ms)`);
}
// 20 concepts: a ring of 16 with two detours through the other four and 11 chords, 33 edges in all.
const twenty:Architecture={...chain(20,{kind:'cycle'}),edges:[...Array.from({length:16},(_,i)=>[i,(i+1)%16]),[3,16],[16,17],[17,7],[10,18],[18,19],[19,12],
 [0,3],[3,6],[6,9],[9,12],[12,15],[1,4],[4,8],[8,12],[2,5],[5,10],[10,14]].map(([s,t],i)=>({id:`c${i}`,source:`n${s}`,target:`n${t}`,label:'next',kind:'request' as const,evidence:'',inferred:false}))};
let found:ReturnType<typeof inferLoop>|undefined;const loopMs=median(()=>{found=inferLoop(twenty);});
assert.equal(found?.loop?.length,16,'inferLoop finds the 16-step ring at 20 concepts');
assert(loopMs<=30,`inferLoop takes at most 30 ms at 20 concepts (median ${loopMs.toFixed(2)} ms)`);
for(const id of KINDED){const a=kinded(id).architecture,ms=median(()=>inferLoop(a));assert(ms<=30,`${id}: inferLoop at most 30 ms`);}

// 6. The round trip, and D21 on the water cycle's routes.
for(const id of KINDED){
 const a=kinded(id).architecture,p=project(a),text=JSON.stringify(p);
 assert.equal(p.version,2,`${id}: a kinded project is version 2`);
 const back=parseProject(text),pub=publicProject(back),routes=edgeRoutes(pub.architecture);
 assert.deepEqual(back.architecture.view,a.view,`${id}: the view survives the round trip`);
 assert.deepEqual(pub.architecture.view,a.view,`${id}: publicProject keeps the view`);
 assert.deepEqual(routesFor(pub,routes),routes,`${id}: the Worker accepts its own routes`);
 assert.deepEqual(routes,Object.fromEntries(geometry(a).paths),`${id}: the published routes are the drawn ones`);
}
{
 const pub=publicProject(parseProject(JSON.stringify(project(water)))),routes=edgeRoutes(pub.architecture),arc=routes.e_ocean_evap;
 assert.match(arc,/ A/,'a ring route is an arc');assert.ok(routesFor(pub,routes),'a cycle route is accepted');
 const refused=(why:string,over:Record<string,string>,p=pub)=>assert.equal(routesFor(p,{...routes,...over}),null,`refused: ${why}`);
 refused('the ring arc on a non-ring edge',{e_rain_ground:arc});
 refused('two arcs in one route',{e_ocean_evap:`${arc} ${arc.slice(arc.indexOf('A'))}`});
 refused('rx=20000',{e_ocean_evap:arc.replace(/A[\d.]+ /,'A20000 ')});
 refused('ry above 900',{e_ocean_evap:arc.replace(/A([\d.]+) [\d.]+ /,'A$1 901 ')});
 refused('radii that cannot reach the end',{e_ocean_evap:arc.replace(/A[\d.]+ [\d.]+ /,'A10 10 ')});
 refused('a large or rotated arc',{e_ocean_evap:arc.replace(' 0 0 1 ',' 0 1 1 ')});
 refused('an arc outside a cycle view',{},{...pub,architecture:{...pub.architecture,view:{kind:'process'}}});
 refused('an arc on a feedback edge',{},{...pub,architecture:{...pub.architecture,view:{...pub.architecture.view!,feedback:['e_ocean_evap']}}});
 const v1Routes=edgeRoutes(kinded('restaurant').architecture);
 assert.ok(routesFor(publicProject(project(kinded('restaurant').architecture)),v1Routes),'H/V routes are accepted as before');
}

console.log(`PASS: check-layouts: ${expected.length} kinded fixtures in their expected kinds, each with 0 router fallbacks, 0 compromised routes and D34's counts at 0 over a non-zero number of segments, a clockwise ring, monotonic chronology, exact lanes, no overlaps and no engine fallback, matching expected.json and the per-kind goldens (${Object.keys(digests).join(', ')}).`);
for(const line of report)console.log(`  ${line}`);
for(const line of controls)console.log(`  planted control fails as it must: ${line}`);
console.log(`  templates: ${checked.length} checked as the fixtures are${checked.length?`: ${checked.join(', ')}`:' (none yet: WS-F lands them)'}`);
console.log(`  2 grouped processes: strict chronology, one region per top-level group with exactly its own components, every edge left to right`);
console.log(`  off-ring components a unit apart: 0 clearance; a timeline with order= keys against its edges: chronology holds`);
console.log(`  20 saved projects: the dispatcher is the system layout, diagram-lint's frozen counts hold; D34 reported: ${d34.clearance} clearance, ${d34.offPort} off port, ${d34.foreign} through a foreign component, ${d34.segments} segments`);
console.log(`  ${adversarial.length} adversarial views named, refused and drawn as the system layout; inferLoop stops on its step bound on a dense 20-component graph in ${denseMs.toFixed(1)} ms`);
console.log(`  timing (median): ${timing.join(', ')}; inferLoop at 20 concepts ${loopMs.toFixed(2)} ms`);
console.log(`  round trip: project, parseProject, publicProject, edgeRoutes and routesFor for each fixture; D21 refuses 8 planted routes`);
