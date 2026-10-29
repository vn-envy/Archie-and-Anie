import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import type {Architecture,View,ViewKind} from '../lib/architecture/model.ts';
import {layout,systemLayout,renderSvg,edgeRoutes} from '../lib/architecture/render.ts';
import {geometry,type Geometry} from '../lib/architecture/geometry.ts';
import {parsePath} from '../lib/architecture/path.ts';
import {RAIL_WIDTH} from '../lib/architecture/scaffold.ts';
import {viewProblem} from '../lib/architecture/layouts/validate.ts';
import {inferLoop} from '../lib/architecture/layouts/loop.ts';
import {kindLint} from '../lib/architecture/layouts/lint.ts';
import {forward,layers} from '../lib/architecture/layouts/shared.ts';
import {project,parseProject} from '../lib/studio/project.ts';
import {publicProject,routesFor,presentationSvg,renderPresentation} from '../lib/studio/presentation.ts';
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
 *  - Timing: each engine ≤5 ms on a 15-component diagram and on the two stored lessons whose placement a route search
 *    once chose; inferLoop ≤30 ms at 20 concepts.
 *  - Round trip: project(), parseProject, publicProject, edgeRoutes and routesFor; D21's arc rule on the water cycle.
 *  - The wave-1 layout list (integrator log, 23 Oct 2026, call 3): one row per item, each failing on p3-C1's engines,
 *    and the STAGE 1 guard. Until engine 1 freezes, golden-pending.json names the digests that list moves.
 *  - The publish and read budgets (plan section 7; the 25 Oct verify): the Worker's publish and read paths in CPU time,
 *    under 40 ms for a kinded share of 30 components of each kind, and over every stored lesson in each kind it fits,
 *    each of which also draws with D34's counts at 0 and is laid out within 5 ms.
 *  Run: node --import tsx scripts/check-layouts.ts [--record] */
type Pair=[string,string];
type Expected={id:string;kind:ViewKind;loop?:string[];ringEdges?:Pair[];offRing?:string[];orthogonal?:Pair[];
 lanes?:{group:string;label:string;members:string[]}[];before?:Pair[];sameRank?:Pair[];feedback:Pair[]};
const DIR='scripts/fixtures/layouts',GOLDEN=`${DIR}/golden.json`,PENDING=`${DIR}/golden-pending.json`,BASELINE=`${DIR}/lint-baseline.json`;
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
 assert.deepEqual({chronology:k.chronology,lanes:k.lanes,overlaps:k.overlaps,docks:k.docks,fallback:k.fallback},{chronology:[],lanes:[],overlaps:[],docks:[],fallback:undefined},`${id}: kindLint`);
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
// kindLint's warnings (groups a kinded view does not draw as their own region) are reported with each.
const checked=templates().map(t=>{const {m,k}=common(`template ${t.id}`,t.architecture,t.kind==='system'?undefined:t.kind as ViewKind);return `${t.id} (${t.kind}, ${m.segments} segments${k.warnings.length?`; warns: ${k.warnings.join(', ')}`:''})`;});

// 2. The per-kind goldens (D29). Until engine 1 freezes at C's wave-1 merge, a digest the wave-1 layout list moves
// (integrator log, 23 Oct, calls 2 and 3) is listed in golden-pending.json with the digest it moves from and to; the
// integrator re-records golden.json at that merge and deletes the pending file in the same commit. Every other digest
// must equal golden.json's, and a pending entry must name exactly the recorded digest and the drawn one.
if(!existsSync(GOLDEN)){
 assert(process.argv.includes('--record'),`${GOLDEN} is missing: record it once with --record, when WS-C merges`);
 assert(!existsSync(PENDING),`${PENDING} is for a recorded golden: delete it before --record`);
 writeFileSync(GOLDEN,JSON.stringify({$comment:'sha256 of each kinded fixture\'s points, paths, scaffold and slots, keyed by kind@engine (P3 plan WS-C step 9, D29). Recorded once, when WS-C merges. An engine-1 change fails it; a new behaviour must be a new engine number. check-layouts writes it only when it is absent.',digests},null,1)+'\n');
 report.push(`recorded ${GOLDEN}`);
}else{
 assert(!process.argv.includes('--record'),`${GOLDEN} exists, and is never re-recorded: a changed engine is a new engine (D29)`);
 const golden=(JSON.parse(readFileSync(GOLDEN,'utf8')) as {digests:Record<string,Record<string,string>>}).digests;
 const pending=existsSync(PENDING)?(JSON.parse(readFileSync(PENDING,'utf8')) as {digests:Record<string,Record<string,{from:string;to:string}>>}).digests:{};
 for(const [key,ids] of Object.entries(pending))for(const [id,{from,to}] of Object.entries(ids)){
  assert.equal(golden[key]?.[id],from,`${PENDING}: ${key} ${id} moves from the recorded digest (re-recorded already? then delete ${PENDING})`);
  assert.equal(digests[key]?.[id],to,`${PENDING}: ${key} ${id} moves to the drawn digest`);
  report.push(`golden moved, re-recorded at C's wave-1 merge: ${key} ${id} ${from.slice(0,12)} → ${to.slice(0,12)}`);
 }
 const expect=Object.fromEntries(Object.entries(golden).map(([key,ids])=>[key,Object.fromEntries(Object.entries(ids).map(([id,d])=>[id,pending[key]?.[id]?.to??d]))]));
 assert.deepEqual(digests,expect,'the per-kind goldens: an engine-1 change is a new engine (D29)');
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

// 5. Timing: each engine on a 15-component diagram, and inferLoop at 20 concepts. Also the stored library lesson as a
// process and the stored kidneys lesson as a timeline: at af8c926 their engines routed two or three candidate
// placements to choose one, 295 and 249 ms (the 25 Oct verify); no engine routes now.
const fifteen:Record<ViewKind,Architecture>={
 process:chain(15,{kind:'process'}),timeline:chain(15,{kind:'timeline',wrap:5}),
 cycle:(()=>{const c=chain(15,{kind:'cycle',loop:Array.from({length:12},(_,i)=>`n${i}`)});c.edges.push({...c.edges[0],id:'close',source:'n11',target:'n0'});return c;})(),
 journey:(()=>{const c=chain(15,{kind:'journey'});c.boundaries=[0,1,2].map(l=>({id:`l${l}`,label:`Lane ${l}`,parent:'',nodeIds:c.nodes.filter((_,i)=>i%3===l).map(n=>n.id),evidence:''}));return c;})(),
};
const timing:string[]=[];
/** The median wall time of layout() over n fresh copies of a diagram, so no cache anywhere is what is measured. */
const engineMs=(a:Architecture,n=9)=>{const copies=Array.from({length:n},()=>structuredClone(a));let i=0;return median(()=>layout(copies[i++]),n);};
for(const [name,a] of [...Object.entries(fifteen).map(([kind,a])=>[`the 15-component ${kind}`,a]),['library-process',kinded('library-process').architecture],['kidneys-timeline',kinded('kidneys-timeline').architecture]] as [string,Architecture][]){
 const l=layout(a);assert.equal(l.fallback,undefined,`${name} is laid out by its engine`);
 assert.deepEqual(kindLint(a,{...l,paths:new Map(),routeStats:{fallbacks:[],relaxed:[]}}).overlaps,[],`${name} has no overlap`);
 const ms=engineMs(a);timing.push(`${name.replace('the 15-component ','')} ${ms.toFixed(2)} ms`);
 assert(ms<=5,`${name}: the ${a.view!.kind} engine takes at most 5 ms (median ${ms.toFixed(2)} ms, ${a.nodes.length} components)`);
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

// 7. The wave-1 layout list (integrator log, 23 Oct 2026, call 3), before engine 1 freezes. Each row fails on p3-C1's
// engines (f91ef8d) and holds now; the last is a guard the list keeps, not a fix. Rows 2, 5, 6 and 8 also hold what the
// list's review found at 4e320a6 (ports off their component, an order-bound side input, routes meeting at a corner in
// two stored lessons, labels lost on a fallback). Every row runs, and the failures are named together, so a run on
// older engines shows which of them it misses.
const ir=(...lines:string[])=>compileIr(parseIr(['version 2','title T','summary S.','subject general',...lines].join('\n')));
const concept=(id:string,extra='')=>`concept ${id} "${id[0].toUpperCase()}${id.slice(1)} step" role=action domain=people desc="The ${id} step."${extra}`;
// A ring of four (members at 12, 3, 6 and 9 o'clock), with an off-ring component feeding the top member.
const four=ir('kind cycle','loop top right bottom left',...['top','right','bottom','left','feed'].map(id=>concept(id)),
 'rel top -> right sequence "a"','rel right -> bottom sequence "b"','rel bottom -> left sequence "c"','rel left -> top sequence "d"','rel feed -> top sequence "e"').architecture;
// A ring of six, whose members at 2, 4, 8 and 10 o'clock sit close above one another, so their arcs are the shortest,
// with the bank-loan lesson's labels.
const six=ir('kind cycle','loop s0 s1 s2 s3 s4 s5',...['s0','s1','s2','s3','s4','s5'].map(id=>concept(id)),
 ...['draws on','security for decision','accepted leads to payment','repaid over time','if missed','triggers'].map((l,i)=>`rel s${i} -> s${(i+1)%6} sequence "${l}"`)).architecture;
type Run={from:{x:number;y:number};to:{x:number;y:number}};
const runs=(d:string):Run[]=>parsePath(d).filter(s=>s.kind==='line');
const svgLabels=(svg:string)=>[...svg.matchAll(/<g data-edge-label="([^"]+)"[^>]*><rect x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)].map(m=>({id:m[1],x:+m[2],y:+m[3],w:+m[4],h:+m[5]}));
// A layout fixture that draws in its own kind with no engine fallback, no compromised route and D34's counts at 0.
const clean2=(a:Architecture,id=a.title)=>{const g=geometry(a),m=measure(a,g);assert.equal(g.fallback,undefined,`${id}: no engine fallback`);
 assert.deepEqual({corners:m.corners,clearance:m.clearance,offPort:m.offPort,foreign:m.foreign,fallbacks:m.fallbacks,relaxed:m.relaxed},{corners:0,clearance:0,offPort:0,foreign:0,fallbacks:0,relaxed:0},`${id}: D34's counts`);return g;};
const clean=(id:string)=>clean2(kinded(id).architecture,id);
const lineCount=(svg:string,id:string)=>{const at=svg.indexOf(`<g data-node="${id}"`),text=svg.slice(at,svg.indexOf('</text>',at));return (text.match(/<tspan/g)??[]).length;};
const rows:[string,()=>void][]=[
 ['arcs dock clear of the 3 and 9 o\'clock caption bands',()=>{
  // The caption band renderSvg reserves (206 wide, from 73 below the centre to 119 + 18 per extra label line), with an
  // arrowhead's 8 units round it: no ring arc may end inside its own member's.
  // Docking lower shortens an arc, so the ring grows until each arc still holds its label: every one is drawn.
  for(const [name,a] of [['water-cycle',water],['a ring of four',four],['a ring of six',six]] as const){
   const g=geometry(a),svg=renderSvg(a,{});
   assert.deepEqual(svgLabels(svg).map(l=>l.id).filter(id=>g.fixed!.has(id)).sort(),[...g.fixed!.keys()].sort(),`${name}: every ring arc's label is drawn`);
   // D34's lint measures each dock by its own walk, so it must agree with the engine's at every clock position.
   const m=measure(a,g);assert(!m.offPort&&!m.clearance&&!m.corners&&!m.foreign&&!m.fallbacks,`${name}: D34 counts ${JSON.stringify(m)}`);
   for(const [id,f] of g.fixed!)for(const [end,at] of [[parsePath(f.d)[0].from,a.edges.find(e=>e.id===id)!.source],[parsePath(f.d)[0].to,a.edges.find(e=>e.id===id)!.target]] as const){
    const p=g.points.get(at)!,dx=end.x-p.x,dy=end.y-p.y;
    assert(!(Math.abs(dx)<111&&dy>65&&dy<127+18*(lineCount(svg,at)-1)),`${name}: ${id} docks on ${at}'s caption (${dx.toFixed(1)}, ${dy.toFixed(1)})`);
   }
  }
 }],
 ['Ocean\'s two arrows take separate ports',()=>{
  // Where a routed connection and a ring arc end at one component on the same side, their ends are 30 units apart. A
  // top member with more routed connections on that side than its face holds at that gap (four two-way links, or five
  // outgoing ones, all to components straight above it) keeps them at least an arrowhead (8) apart. Every port stays on
  // its component: D34's off-port and foreign counts at 0 (4e320a6 stepped these ports off it, into empty space).
  // The 25 Oct verify's C1j: a top member with two chords to the bottom member and three two-way links above it, eight
  // ends on the side its outgoing arc docks on, peers above and below. Stepping towards the peers below cannot clear
  // the dock, so af8c926 ended a route 0.7 from the arc's end; the ports now step the other way. Its ports also close up
  // to the floor, 8 apart, so the routed ends on any crowded side are held at least 8 apart too (a floor of 2 gives 3.4).
  const ring='loop t r b l',sides=['rel t -> r sequence "a"','rel r -> b sequence "b"','rel b -> l sequence "c"','rel l -> t sequence "d"'];
  const crowded=(back:boolean)=>ir('kind cycle',ring,...['t','r','b','l'].map(id=>concept(id)),...sides,
   ...[1,2,3,4,5].slice(0,back?4:5).flatMap(i=>[concept(`u${i}`),`rel t -> u${i} sequence "to ${i}"`,...back?[`rel u${i} -> t supports "from ${i}"`]:[]])).architecture;
  const c1j=ir('kind cycle',ring,...['t','r','b','l','g1','g2','g3'].map(id=>concept(id)),...sides,'rel t -> b sequence "down"','rel b -> t supports "up"',
   ...[1,2,3].flatMap(i=>[`rel g${i} -> t supports "in ${i}"`,`rel t -> g${i} sequence "out ${i}"`])).architecture;
  for(const [name,a,gap] of [['water-cycle',water,30],['a ring of four',four,30],['four two-way links on a top member',crowded(true),8],['five outgoing links on a top member',crowded(false),8],['C1j: eight ends, peers above and below',c1j,8]] as const){
   const g=geometry(a),m=measure(a,g);
   assert(!m.offPort&&!m.foreign,`${name}: ${m.offPort} ends off their port, ${m.foreign} through a foreign component`);
   assert.deepEqual(kindLint(a,g).docks,[],`${name}: kindLint finds no route ending on an arc's dock`);
   for(const n of a.nodes){
    const p=g.points.get(n.id)!,ends=a.edges.flatMap(e=>{const s=parsePath(g.paths.get(e.id)!),arc=s[0].kind==='arc';
     return [...e.source===n.id?[{arc,at:s[0].from}]:[],...e.target===n.id?[{arc,at:s[s.length-1].to}]:[]];});
    for(const r of ends.filter(x=>!x.arc))for(const f of ends.filter(x=>x.arc))if(Math.sign(r.at.x-p.x)===Math.sign(f.at.x-p.x))
     assert(Math.abs(r.at.y-f.at.y)>=gap,`${name}: a route and an arc end ${Math.abs(r.at.y-f.at.y).toFixed(1)} apart at ${n.id}`);
    // On a side an arc docks on, two routed ends are an arrowhead apart at least.
    for(const side of [1,-1])if(ends.some(x=>x.arc&&Math.sign(x.at.x-p.x)===side)){
     const ys=ends.filter(x=>!x.arc&&Math.sign(x.at.x-p.x)===side).map(x=>x.at.y).sort((x,y)=>x-y);
     ys.slice(1).forEach((y,i)=>assert(y-ys[i]>=8-1e-9,`${name}: two routed ends ${(y-ys[i]).toFixed(1)} apart at ${n.id}`));
    }
   }
  }
 }],
 ['bill-to-law loses its needless crossing',()=>{
  // No two routes cross, related ones included (D34's contacts skip a pair that shares a component).
  const a=kinded('bill-to-law').architecture,g=geometry(a),crossings:string[]=[];
  for(let i=0;i<a.edges.length;i++)for(let j=i+1;j<a.edges.length;j++)for(const s of runs(g.paths.get(a.edges[i].id)!))for(const t of runs(g.paths.get(a.edges[j].id)!)){
   const [h,v]=s.from.y===s.to.y?[s,t]:[t,s];if(h.from.y!==h.to.y||v.from.x!==v.to.x)continue;
   if(v.from.x>Math.min(h.from.x,h.to.x)&&v.from.x<Math.max(h.from.x,h.to.x)&&h.from.y>Math.min(v.from.y,v.to.y)&&h.from.y<Math.max(v.from.y,v.to.y))crossings.push(`${a.edges[i].id} × ${a.edges[j].id}`);
  }
  assert.deepEqual(crossings,[],'bill-to-law: no two routes cross');
 }],
 ['no route runs along the timeline rail',()=>{
  // No horizontal run within 40 units of a rail row's band, and no vertical one within 40 of a U-turn's drop; a route
  // may cross either. A chain of eight with a long jump (one row, then the default rows), and the fundraising fixture.
  const jump=(wrap:string)=>ir(`kind timeline${wrap}`,...Array.from({length:8},(_,i)=>concept(`e${i}`)),...Array.from({length:7},(_,i)=>`rel e${i} -> e${i+1} sequence "then"`),'rel e1 -> e6 sequence "jumps"').architecture;
  for(const [name,a] of [['one row',jump(' wrap=8')],['default rows',jump('')],['fundraising',kinded('fundraising').architecture]] as const){
   const g=geometry(a),rail=g.scaffold!.find(s=>s.kind==='rail')!;assert(rail&&rail.kind==='rail',`${name}: a rail`);
   const ps=rail.points,near=RAIL_WIDTH/2+40;
   for(const [id,d] of g.paths)for(const r of runs(d))for(let i=0;i+1<ps.length;i++){
    const p=ps[i],q=ps[i+1],x=p.x+(p.x<(ps[i-1]?.x??p.x)?-150:150);
    if(i%2===0&&r.from.y===r.to.y)assert(!(Math.abs(r.from.y-p.y)<near&&Math.max(r.from.x,r.to.x)>Math.min(p.x,q.x)&&Math.min(r.from.x,r.to.x)<Math.max(p.x,q.x)),`${name}: ${id} runs along the rail at y=${r.from.y}`);
    if(i%2===1&&r.from.x===r.to.x)assert(!(Math.abs(r.from.x-x)<near&&Math.max(r.from.y,r.to.y)>p.y&&Math.min(r.from.y,r.to.y)<q.y),`${name}: ${id} runs along a U-turn at x=${r.from.x}`);
   }
  }
 }],
 ['layer-0 side inputs sort after their first consumer',()=>{
  // a → b → c → d, and s → d: s sits just before d, after the steps that lead there, in every kind that ranks, whatever
  // the concept order: the start is the source with the longest forward chain, not the first listed.
  const rels=['rel a -> b sequence "1"','rel b -> c sequence "2"','rel c -> d sequence "3"','rel s -> d supports "4"'];
  for(const order of ['abcds','asbcd','sabcd'])for(const [kind,extra] of [['process',[]],['timeline',[]],['journey',['group g1 "One" : a b c','group g2 "Two" : d s']],['process',['group g1 "One" : a b','group g2 "Two" : c d s']]] as const){
   const a=ir(`kind ${kind}`,...[...order].map(id=>concept(id)),...rels,...extra).architecture,g=geometry(a),r=g.ranks!,at=`${kind}${extra.length?' with groups':''}, ${order}`;
   assert.equal(a.view?.kind,kind);
   assert.equal(r.get('s'),r.get('d')!-1,`${at}: s ranks just before d (s ${r.get('s')}, c ${r.get('c')}, d ${r.get('d')})`);
   assert(kind==='timeline'?r.get('s')!>r.get('c')!:r.get('s')!>=r.get('c')!,`${at}: s does not sort before c`);
  }
  // The stored library lesson's librarian moves a column on, just before scan, and its routes are clean. At 4e320a6 two
  // of them met at a corner; at af8c926 the engine routed both placements and kept the old one. Now the router's
  // staggered attempt routes the moved one clean (routing.ts), and the engine never routes.
  const lib=clean('library-process'),libA=kinded('library-process').architecture;assert.equal(lib.ranks!.get('librarian'),lib.ranks!.get('scan')!-1,'library-process: the librarian sits just before scan');
  // The tours walk in the ranks shared.ts layers gives (lib/ir/tours.ts rankOf), and those are the drawn columns: at
  // af8c926 the tours ranked the librarian as moved while the drawing kept it where it was.
  assert.deepEqual(Object.fromEntries(layers(libA,forward(libA))),Object.fromEntries(lib.ranks!),'library-process: the tours\' ranks are the drawn columns');
  // A column the moves leave empty closes up (the 25 Oct verify's C2b): four components at rank 0 fill two columns, and
  // the start, d (the longest chain), sits in the second; a, b and c move on to x's column, before e.
  const c2b=ir('kind process',...['a','b','c','d','x','e'].map(id=>concept(id)),'rel d -> x sequence "1"','rel x -> e sequence "2"',...['a','b','c'].map((id,i)=>`rel ${id} -> e supports "${i+3}"`)).architecture,cg=clean2(c2b);
  const columns=[...new Set([...cg.points.values()].map(p=>p.x/330))].sort((x,y)=>x-y);
  assert.deepEqual(columns,columns.map((_,i)=>i+columns[0]),`C2b: no empty column (${columns.join(', ')})`);
  assert.deepEqual(['a','b','c','x'].map(id=>cg.ranks!.get(id)),[1,1,1,1],'C2b: a, b and c sit in x\'s column, before e');
 }],
 ['timelines wider than 3:1 wrap into rows by default',()=>{
  const line=(n:number,wrap?:number)=>{const a=chain(n,wrap?{kind:'timeline',wrap}:{kind:'timeline'}),l=layout(a),rail=l.scaffold?.find(s=>s.kind==='rail');return {l,rows:rail&&rail.kind==='rail'?rail.points.length/2:0};};
  for(const n of [8,12,20,30]){const {l,rows}=line(n);assert(l.width<=3*l.height,`${n} events: ${l.width}x${l.height} is wider than 3:1`);assert(rows>1,`${n} events: more than one row`);}
  assert.equal(line(7).rows,1,'seven events (2.86:1) stay on one row');
  assert.equal(line(8,8).rows,1,'an explicit wrap is kept, even past 3:1');
  // The stored kidneys lesson wraps at 3:1 into two rows, and its routes are clean. At 4e320a6 two of them met at a
  // corner; at af8c926 the engine routed three wraps and kept three rows. Now the router's staggered attempt routes two
  // rows clean (routing.ts), and the engine never routes.
  const k=clean('kidneys-timeline'),rail=k.scaffold?.find(s=>s.kind==='rail');
  assert(rail&&rail.kind==='rail'&&rail.points.length/2===2,'kidneys-timeline: wrapped into two rows');
 }],
 ['the at= text is drawn once, on the tick',()=>{
  const a=ir('kind timeline',...['seed','sprout','bloom'].map((id,i)=>concept(id,` at="Day ${i+1}"`)),'rel seed -> sprout sequence "grows"','rel sprout -> bloom sequence "opens"').architecture;
  const svg=renderSvg(a,{}),rail=svg.slice(svg.indexOf('data-scaffold="rail"'),svg.indexOf('</g>',svg.indexOf('data-scaffold="rail"')));
  for(const day of ['Day 1','Day 2','Day 3']){assert.equal(svg.split(`>${day}<`).length-1,1,`${day} is drawn once`);assert(rail.includes(`>${day}<`),`${day} is on the rail's tick`);}
  assert.deepEqual(softwareCaptions(svg,a),[]);
 }],
 ['journey labels sit inside their lane',()=>{
  // Every edge label is drawn, and wholly inside one lane: never across a lane's border or in the gap between lanes.
  for(const id of ['restaurant','hospital']){
   const a=kinded(id).architecture,g=geometry(a),labels=svgLabels(renderSvg(a,{}));
   assert.equal(labels.length,a.edges.length,`${id}: every edge label is drawn`);
   for(const l of labels)assert(g.boxes.some(b=>l.x>=b.x&&l.x+l.w<=b.x+b.w&&l.y>=b.y&&l.y+l.h<=b.y+b.h),`${id}: ${l.id}'s label at (${l.x}, ${l.y}) is not inside a lane`);
  }
  // The rule is the engines': a view that falls back to the system layout (an engine this build lacks, or one whose
  // preconditions fail) draws the very labels its plain system render draws (4e320a6 drew 66 of the
  // saved examples' 85 as an unbuilt process engine).
  for(const file of readdirSync('public/examples').filter(n=>n.endsWith('.json'))){
   const a=(JSON.parse(readFileSync(`public/examples/${file}`,'utf8')) as {architecture?:Architecture}).architecture;if(!a?.boundaries?.length)continue;
   const plain=svgLabels(renderSvg(a,{}));
   for(const view of [{kind:'process',engine:2},{kind:'cycle'}] as View[]){const v:Architecture={...a,view};assert(layout(v).fallback,`${file}: falls back`);assert.deepEqual(svgLabels(renderSvg(v,{})),plain,`${file} as ${view.kind}: the plain render's labels`);}
  }
 }],
 ['nested groups are never dropped silently',()=>{
  // A nested group's components sit in its top-level group's region, and kindLint warns of it; a timeline (or a cycle)
  // draws no group, and warns of each.
  const box=(g:Geometry,id:string)=>g.boxes.find(b=>b.id===id)!,inside=(g:Geometry,n:string,b:{x:number;y:number;w:number;h:number})=>{const p=g.points.get(n)!;return p.x>b.x&&p.x<b.x+b.w&&p.y>b.y&&p.y<b.y+b.h;};
  const grouped=compileIr(parseIr(readFileSync(`${DIR}/grouped-process.ir`,'utf8'))).architecture,gg=geometry(grouped);
  assert.deepEqual(kindLint(grouped,gg).warnings,['crew in pre_hospital'],'grouped-process: the crew is drawn as part of pre-hospital care, with a warning');
  assert(!box(gg,'crew')&&['paramedics','assessment','on_scene_care'].every(n=>inside(gg,n,box(gg,'pre_hospital'))),'grouped-process: the crew sits in pre-hospital care');
  const hospital=ir(...readFileSync(`${DIR}/hospital.ir`,'utf8').split('\n').slice(3).flatMap(l=>l.startsWith('group l_dx')?['group l_dx "Diagnostics" : lab','group l_scan "Scans" parent=l_dx : xray']:[l])).architecture,hg=geometry(hospital);
  assert.equal(hospital.view?.kind,'journey');
  assert.deepEqual(kindLint(hospital,hg).warnings,['l_scan in l_dx'],'a nested lane group: drawn as part of its lane, with a warning');
  assert(inside(hg,'xray',box(hg,'l_dx')),'a nested lane group: x-ray sits in its lane');
  const timeline=ir('kind timeline',...['a','b','c'].map(id=>concept(id)),'rel a -> b sequence "1"','rel b -> c sequence "2"','group g "G" : a b').architecture;
  assert.deepEqual(kindLint(timeline,geometry(timeline)).warnings,['g not drawn'],'a timeline warns of the group it does not draw');
 }],
 ['STAGE 1 stays the lowest-index member unless the IR names a start (a guard, not a fix)',()=>{
  assert.equal(geometry(water).slots?.get('ocean'),'STAGE 1','the water cycle names ocean first');
  const text=readFileSync(`${DIR}/water-cycle.ir`,'utf8').split('\n').filter(l=>!l.startsWith('loop')),at=text.findIndex(l=>l.startsWith('concept cloud'));
  const inferred=compileIr(parseIr([...text.slice(0,at-2),text[at],...text.slice(at-2,at),...text.slice(at+1)].join('\n'))).architecture;
  assert.equal(inferred.nodes[0].id,'cloud');assert.equal(inferred.view?.loop?.[0],'cloud','an inferred ring starts at its lowest-index member');
  assert.equal(geometry(inferred).slots?.get('cloud'),'STAGE 1');
 }],
];
const missed=rows.flatMap(([name,row])=>{try{row();return [];}catch(e){return [`${name}: ${(e as Error).message.split('\n')[0]}`];}});
for(const m of missed)console.error(`FAIL (wave-1 layout list): ${m}`);
assert.deepEqual(missed,[],`the wave-1 layout list: ${missed.length} of ${rows.length} rows fail`);

// 8. The publish and read budgets (plan section 7: a kinded share of 30 components publishes in under 40 ms). At
// af8c926 the process and timeline engines routed their candidate placements inside layout(), so parseProject and
// presentationSvg each ran that search on the Worker, before the Turnstile check and the rate limits: 676 ms to
// publish the stored library lesson (the 25 Oct verify). The Worker never routes now, and these rows measure it.
// - publish: lib/studio/shares.ts on the posted body, with the routes the studio stored: parseProject, publicProject,
//   routesFor, presentationSvg, and the page and the embed drawn from that one render (renderPresentation);
// - read: shareSource and shareArtifact on source.json: parseProject, routesFor and the page.
// Each is the main thread's CPU time (process.threadCpuUsage, user and system), as a Worker's CPU limit counts it, so a
// busy machine reads the same and V8's compiler and marking threads are not counted: after one run to warm up, the
// mean of 5 runs taken together (the clock here ticks in 4 ms steps, too coarse for one run).
// Kit shapes and the ASSETS fetches are check-share-render's (WS-E); every diagram here draws library icons only.
const cpuMs=(f:()=>unknown,n=5)=>{f();const s=process.threadCpuUsage();for(let i=0;i<n;i++)f();const d=process.threadCpuUsage(s);return (d.user+d.system)/1000/n;};
/** The publish and read paths' CPU time for a diagram, with the routes its own render draws (geometry). */
function shareMs(a:Architecture,name:string){
 const body=JSON.stringify(project(a)),routes=Object.fromEntries(geometry(a).paths),pub=publicProject(parseProject(body));
 assert.ok(routesFor(pub,routes),`${name}: the Worker accepts the studio's routes`);
 const source=JSON.stringify({project:pub,routes});
 const publish=cpuMs(()=>{const p=publicProject(parseProject(body)),r=routesFor(p,routes)!,svg=presentationSvg(p,r);renderPresentation(p,{routes:r,svg});renderPresentation(p,{routes:r,svg,embed:true});});
 const read=cpuMs(()=>{const s=JSON.parse(source) as {project:unknown;routes:unknown},p=parseProject(JSON.stringify(s.project)),r=routesFor(p,s.routes);assert.ok(r);renderPresentation(p,{routes:r});});
 assert(publish<40,`${name}: publishes in under 40 ms of CPU (${publish.toFixed(1)} ms)`);
 assert(read<40,`${name}: reads in under 40 ms of CPU (${read.toFixed(1)} ms)`);
 return {publish,read};
}
// A share of 30 components (SHARE_LIMITS) in each kind: a process of 20 steps, two groups and 10 side inputs (each
// moved); a timeline of 30 events with jumps (wrapped by default); a cycle of 16 with 14 off-ring components, 6 of them
// two-way; a journey of 30 steps across three lanes.
const ids=(p:string,n:number)=>Array.from({length:n},(_,i)=>`${p}${i}`);
const thirty:Record<ViewKind,Architecture>={
 process:ir('kind process',...[...ids('p',20),...ids('s',10)].map(id=>concept(id)),...ids('p',19).map((id,i)=>`rel ${id} -> p${i+1} sequence "then"`),...ids('s',10).map((id,i)=>`rel ${id} -> p${2*i+1} supports "feeds"`),
  `group g1 "First half" : ${ids('p',10).join(' ')}`,`group g2 "Second half" : ${ids('p',20).slice(10).join(' ')}`).architecture,
 timeline:ir('kind timeline',...ids('e',30).map(id=>concept(id)),...ids('e',29).map((id,i)=>`rel ${id} -> e${i+1} sequence "then"`),...[0,5,10,15,20,25].map(i=>`rel e${i} -> e${i+3} sequence "leads to"`)).architecture,
 cycle:ir('kind cycle',`loop ${ids('r',16).join(' ')}`,...[...ids('r',16),...ids('o',14)].map(id=>concept(id)),...ids('r',16).map((id,i)=>`rel ${id} -> r${(i+1)%16} sequence "then"`),
  ...ids('o',14).map((id,i)=>`rel ${id} -> r${i} supports "feeds"`),...ids('o',6).map((id,i)=>`rel r${i} -> ${id} supports "returns"`)).architecture,
 journey:ir('kind journey',...ids('j',30).map(id=>concept(id)),...ids('j',29).map((id,i)=>`rel ${id} -> j${i+1} sequence "then"`),
  ...[0,1,2].map(l=>`group l${l} "Lane ${l}" : ${ids('j',30).filter((_,i)=>i%3===l).join(' ')}`)).architecture,
};
const shares:string[]=[];
for(const [kind,a] of Object.entries(thirty) as [ViewKind,Architecture][]){
 assert.equal(a.view?.kind,kind,`the 30-component ${kind} keeps its kind`);assert.equal(a.nodes.length,30);
 assert.equal(geometry(a).fallback,undefined,`the 30-component ${kind} is laid out by its engine`);
 const {publish,read}=shareMs(a,`the 30-component ${kind}`);shares.push(`${kind} ${publish.toFixed(1)}/${read.toFixed(1)} ms`);
}
for(const id of ['library-process','kidneys-timeline']){const {publish,read}=shareMs(kinded(id).architecture,id);shares.push(`${id} ${publish.toFixed(1)}/${read.toFixed(1)} ms`);}
// Every stored lesson (the 19 Oct capture's and the 20 Oct run's IRs, as the model wrote them), in each kind it fits:
// D34's counts at 0, kindLint's lanes and overlaps clean, the engine within 5 ms, and the publish and read paths within
// budget. Chronology is not asked of them: a process accepts a graph with loops, and a lesson declares no feedback.
const LESSONS=['docs/evaluations/lesson-2026-10-19-capture/results.json','docs/evaluations/lesson-2026-10-20/results.json'];
const stored=LESSONS.flatMap(f=>(JSON.parse(readFileSync(f,'utf8')) as {rows:{id:string;irText?:string}[]}).rows.flatMap(r=>r.irText?[{id:`${r.id}${f.includes('10-19')?' (19 Oct)':''}`,ir:r.irText}]:[]));
assert.equal(stored.length,62,'62 stored lesson IRs');
let unparsed=0,lessons=0;const worst={engine:0,publish:0,read:0},bad:string[]=[];
for(const {id,ir:text} of stored)for(const kind of ['process','cycle','journey','timeline'] as ViewKind[]){
 let a:Architecture;try{a=compileIr(parseIr(`version 2\nkind ${kind}\n${text}`)).architecture;}catch{if(kind==='process')unparsed++;continue;}
 if(a.view?.kind!==kind)continue;
 const name=`${id} as a ${kind}`,g=geometry(a),m=measure(a,g),k=kindLint(a,g);lessons++;
 if(g.fallback||m.corners||m.clearance||m.offPort||m.foreign||m.fallbacks||m.relaxed||!m.segments||k.lanes.length||k.overlaps.length||k.docks.length)bad.push(`${name}: ${JSON.stringify({fallback:g.fallback,...m,...k})}`);
 const engine=engineMs(a,5);assert(engine<=5,`${name}: the engine takes at most 5 ms (median ${engine.toFixed(2)} ms)`);
 const {publish,read}=shareMs(a,name);
 worst.engine=Math.max(worst.engine,engine);worst.publish=Math.max(worst.publish,publish);worst.read=Math.max(worst.read,read);
}
assert.deepEqual(bad,[],'every stored lesson draws with D34\'s counts at 0, in its lanes and with no overlap');
assert(lessons>=100,`the stored lessons give at least 100 kinded renders (${lessons})`);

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
console.log(`  publish and read (main-thread CPU, mean of 5, under 40 ms): ${shares.join(', ')}`);
console.log(`  ${stored.length} stored lessons (${unparsed} do not parse): ${lessons} kinded renders, each with D34's counts at 0, in its lanes and with no overlap; slowest engine ${worst.engine.toFixed(2)} ms, publish ${worst.publish.toFixed(1)} ms, read ${worst.read.toFixed(1)} ms of CPU`);
console.log(`  the wave-1 layout list: ${rows.length} rows hold (${rows.map(([name])=>name.replace(/ \(.*\)$/,'')).join('; ')})`);
