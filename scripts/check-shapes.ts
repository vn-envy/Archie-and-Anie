import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import os from 'node:os';
import {join} from 'node:path';
import * as buildShapes from './build-shapes.ts';
import {GOLDEN_FILE,REGISTRY_FILE,artDigest,buildRegistry,type Golden} from './build-shapes.ts';
import {nodeSha256} from './lib/shape-hash.ts';
import {COMPILERS,CURVE_TOL,compileReport,compileShape,shapeArt,type CompileReport} from '../lib/shapes/compile.ts';
import {G9,checkOrder,depthOrder,moveSolid,nearestHit} from '../lib/shapes/depth.ts';
import {CROWD,G12,crowding,lineEnds} from './lib/screen-gates.ts';
import {onFace} from '../lib/shapes/face.ts';
import {canonicalJson,csIdOf} from '../lib/shapes/id.ts';
import {parseShapeMeta} from '../lib/shapes/meta.ts';
import {createKit,type PathSeg,type Pt} from '../lib/shapes/kit/isogen.ts';
import {POSES_P10,TORSO_P10,archP,pchipRuns,polyP,primitives,recessWalls,rectP,sampleLoop,segEnd,segStart,shiftLoop,slopeTurns,stadiumP,tone,type Loop,type V2} from '../lib/shapes/kit/primitives.ts';
import {pruneShapes} from '../lib/shapes/prune.ts';
import {KIT_SHAPES,KIT_SHAPE_NAMES,MAX_SHAPES,assertShapes,shapeById} from '../lib/shapes/registry.ts';
import {PROPS,PROP_FRAME,parseShapeSpec,type Prop} from '../lib/shapes/spec.ts';
import {FLOATS_FILE,G10,floatsIssues,seatReport,type Float,type Floats} from '../lib/shapes/seat.ts';
import {validateShape,wobbleIssues} from '../lib/shapes/validate.ts';
import {ART_STATES,KIT_MAJORS,ShapeError,type CsId,type IconArt,type ShapeIssue,type ShapeSpec} from '../lib/shapes/types.ts';
import type {Architecture,Node} from '../lib/architecture/model.ts';
import * as studioProject from '../lib/studio/project.ts';

/** Exit criterion 3 and the compile side of exit 4 (docs/strategy/p2-explain-foundation-plan.md, WS-C, D5, D10, D17).
 *  - The registry is current: building it again in memory gives the committed registry-data.json and
 *    shapes-golden.json byte for byte, and every id is csIdOf(canonicalJson(spec), nodeSha256).
 *  - Every registry spec (retired ones included) parses to itself, compiles in all 6 states clean and animated, passes
 *    G0–G5 and G7, compiles twice to the same bytes, and matches shapes-golden.json; every id the golden pins is still
 *    in the registry with unchanged bytes. No string from a spec reaches its art, and emitting the states together
 *    gives the bytes of emitting each on its own.
 *  - The spike shapes are in the registry, and their clean entries average at most 2,500 B over all 36 values (6
 *    shapes × 6 states, the D10 basis), none above 4,000 B. Animated sizes are printed.
 *  - The output rules of WS-C step 1: fitted and union outlines stay within CURVE_TOL (0.35 after layout) of their
 *    dense outline both ways; no path holds a straight run of 36 points or more; P3 merges walls that turn less than 40
 *    degrees into one band.
 *  - One negative case per gate (and more), each failing on that gate only.
 *  - assertShapes refuses tampered copies of a civic diagram that draws a component with the gavel, and an unused
 *    shape is dropped (D18).
 *  - Cost, printed and gated: cold, in fresh processes (each spec as the first compile of a fresh process, the
 *    compiler's own first run included, and the whole registry), against the ceilings COLD_FIRST_MS and
 *    COLD_REGISTRY_MS; and uncached once the compiler has run in the process, against 5 ms per spec and 30 ms for the
 *    registry.
 *  - G9, depth order (docs/strategy/p3-explain-anything-plan.md, D31): its planted controls fail or pass as they should,
 *    in this run; the six P2 shapes are reported, not gated.
 *  - Geometry-gate time (D31): G9 + G10 + G12 + G13 + G10 (e) on main-thread CPU, warm medians of 3, gated on every P3
 *    id in the registry at caps set from WS-Ba steps 1-3's measurements at x2, within D31's bounds (10 ms a spec; the
 *    registry 8.2 ms a spec, at most 1.5 s); the P2 shapes, kit 2's examples and P10's props are reported against
 *    them, with G10 (e) at feature level and the travel extreme at 0.99 beside the built readings.
 *  - G10, seated, and G12, line ends (D31): G10 (a)-(d) and (f)-(i) gated on kit 2 by validateShape with the shape's
 *    intended floats (assets/shapes/floats.json, its schema checked), G10 (e) and G12 (scripts/lib/screen-gates.ts) on
 *    every kit-2 registry id; each item's planted control fails in this run; the six P2 shapes are reported; P12 bands,
 *    P13 tubes and details pass all of it within the byte and compile ceilings. (g) holds every kit-2 bend to P13's
 *    2-gauge fillet (D32); P13's chunks never have no length and are read by G9 where they are painted; a detail
 *    touches a solid that is not a detail. A tube seated on a round host at sqrt(R² − a²) (call 5 of 21 Oct) passes on
 *    six hosts, drawn flat, and the same seat with a round cap fails G9; (f) exempts an end's seat only near that end;
 *    a float that exempts nothing is stale; G12's run-on rule respects paint order.
 *  - Kit 2 (D5, D32): its grammar reads kit 1's parts exactly, its own fields have planted G0 cases, a kit-1 spec
 *    cannot hold them, G1 bounds figures and details, and validateShape gates G9 on it. P11's lathe: PCHIP runs that
 *    never overshoot, one band per run, fitted within CURVE_TOL; G13 fails a lurching run (planted) and kit 1's lathes
 *    are reported. P10's figure: both pose tables pass G9 facing either way, a piece out of order fails, three
 *    figures fail G1; its twelve props (D5), each at its frame in both poses facing either way, pass every gate at the
 *    scale of the figure without them, with a part at least 12 units across for G6 (d), and pass again at size 112, the
 *    largest scale the frame allows each (planted: the seated briefcase's old case fails G9 there); a hand prop on the
 *    head frame fails G10 (a). G0 refuses a tube path that doubles straight back.
 *  - P14, the recess (D32, after p3-B0, so additive): its G0 rules and its rim, each with a planted case; every gate on
 *    a recess in a block's top and sides, a cylinder's end, a board and a lid that lifts, within the byte and compile
 *    ceilings, with no clip path and only lines and arcs; each wall closed, made of the opening's lines and arcs,
 *    inside the opening, and filling it with the floor seen (planted: an unclipped strip leaves it); G7 on its walls
 *    (planted: a host of one strong tone).
 *  - Kit 2 frozen (D32): the art of P10's 48 prop drawings and of kit 2's 15 examples is pinned as drawn at p3-B0, so
 *    a later kit-2 change that moves one fails (planted: one moved drawing).
 *  - Guards: the compiler and the geometry gates are deterministic and eval-free (planted lines for each word), no
 *    request path imports the gates, the geometry gates, anything under scripts/ or the hash (a planted import for
 *    each, and the named exemptions), and check-startup (j)'s marker from each geometry gate is in that gate alone.
 *  Run: node --import tsx scripts/check-shapes.ts */
let checks=0;const ok=()=>checks++;
const t0=performance.now();

/** The six spike shapes (exit 3). */
const SPIKE=['gavel','raindrop','hospital_bed','ballot_box','seedling','leaf'] as const;
/** Cold ceilings: the first compile of a fresh process (the first cs_ render of a new isolate, which also loads and
 *  first runs the compiler), for any one registry spec, and the whole registry compiled in a fresh process. Medians
 *  over 3 rounds of fresh processes. These are the figures WS-D's share-render CPU rows plan with. */
const COLD_FIRST_MS=25,COLD_REGISTRY_MS=45;
/** Uncached compile cost once the compiler has run in the process (WS-C step 3 and section 7). */
const WARM_EACH_MS=5,WARM_REGISTRY_MS=30;
/** The geometry gates' time (D31) is main-thread CPU time, not wall time (the integrator's call 1 of 23 Oct, morning):
 *  a loaded machine stretches wall time far more than the work. This thread's CPU clock moves in steps of up to 4 ms
 *  here, so a call is timed in batches: one untimed call, then 3 batches, each of as many calls as span 30 ms of CPU,
 *  and the median batch's mean per call. */
const cpuNow=()=>{const c=process.threadCpuUsage();return (c.user+c.system)/1000;};
function warmCpu(f:()=>void):number{
 f();
 const per=[0,1,2].map(()=>{let k=0;const t=cpuNow();do{f();k++;}while(cpuNow()-t<30);return (cpuNow()-t)/k;});
 return per.sort((x,y)=>x-y)[1];
}
/** Kit 2's own drawings (its examples and P10's props) are held to the warm compile ceiling on main-thread CPU, as
 *  the geometry gates are: one untimed compile, then 3 batches, each of at least 3 compiles spanning at least 6 ms of
 *  CPU (the clock moves in steps of up to 4 ms), and the fastest batch's mean. A batch that pays for the JIT taking up
 *  a new branch, or for a collection, is not the warm cost: the standing camera facing left, the first drawing to turn
 *  its lens along v, took 5.3 ms a compile in its first batch and 2.6 ms by its fifth, and failed a single mean of 5. */
const compileCpu=(s:ShapeSpec)=>{compileShape(s);return Math.min(...[0,1,2].map(()=>{let k=0;const c=cpuNow();do{compileShape(s);k++;}while(k<3||cpuNow()-c<6);return (cpuNow()-c)/k;}));};
/** G9 + G10 (with its motion's extreme) + G12 + G13 + G10 (e) on one spec: the set D31 times. */
const geometryGates=(s:ShapeSpec,q:CompileReport,floats?:Float[])=>{depthOrder(s,q);seatReport(s,q,floats);lineEnds(q.art,q);wobbleIssues(s);crowding(q.art,q);};
/** WS-Ba steps 1-3's measurements of that set (D31: G9 on the six P2 shapes on day 2, the rest on seedling, leaf and
 *  the stand figure as they landed), taken again on 25 Oct by warmCpu once the gates had their speed-ups (medians over 5
 *  fresh processes, load average 3.3-3.9 on 4 CPUs; ms of main-thread CPU). */
const STEP_MS={ballot_box:3.49,gavel:2.54,hospital_bed:1.9,leaf:6.01,raindrop:2.17,seedling:5.25,'stand figure':7.33};
/** D31's caps, at x2 of those, within its outer bounds, which only the integrator may exceed: each spec's warm median
 *  within 2 x the slowest (14.7), so within the 10 ms bound; the registry within 2 x their mean (8.2) per spec, and
 *  within 1.5 s. The cold first run is measured by check:shapes:cost (WS-Bb step 8), outside this check. */
const GATE_WARM_MS=Math.min(10,2*Math.max(...Object.values(STEP_MS)));
const GATE_PER_SPEC_MS=2*Object.values(STEP_MS).reduce((a,x)=>a+x,0)/Object.values(STEP_MS).length;
const gateRegistryMs=(n:number)=>Math.min(1500,n*GATE_PER_SPEC_MS);

// ---- The registry is current, append-only and content-addressed.
const built=buildRegistry();
assert.equal(readFileSync(REGISTRY_FILE,'utf8'),built.text,'lib/shapes/registry-data.json is current (npm run build:shapes)');
assert.equal(readFileSync(GOLDEN_FILE,'utf8'),built.goldenText,'scripts/fixtures/shapes-golden.json is current (npm run build:shapes)');
const golden=JSON.parse(readFileSync(GOLDEN_FILE,'utf8')) as Golden;
const ids=Object.keys(KIT_SHAPES) as CsId[];
assert.deepEqual([...ids].sort(),Object.keys(built.registry.specs).sort(),'registry.ts serves every spec in registry-data.json');
for(const id of ids)assert.equal(csIdOf(canonicalJson(KIT_SHAPES[id]),nodeSha256),id,`${id} is the hash of its spec`);
for(const name of SPIKE)assert.ok(Object.hasOwn(KIT_SHAPE_NAMES,name),`the spike shape ${name} is in the registry`);
assert.deepEqual(Object.keys(COMPILERS).map(Number),[...KIT_MAJORS],'one compiler for every kit major ever shipped');
ok();
const nameOf=(id:string)=>Object.entries(KIT_SHAPE_NAMES).find(([,v])=>v===id)?.[0]??id;
/** The intended floats (D31), which G10 exempts. The file is not in the tree yet: until build-shapes (WS-Bb's) skips
 *  it as no spec (its NOT_SPECS, 7614261), build-shapes would read it as one, so the integrator adds it ({}) at the
 *  wave-1 merge with that skip (the integrator's call 1 of 23 Oct, morning). Until then a missing file reads as no
 *  floats. The switch is build-shapes knowing the file: once its NOT_SPECS names floats.json, a missing file is
 *  refused (floatsRequired), so the guard turns on with that merge by itself and deleting the file cannot turn it off. */
const FLOATS_KNOWN=(buildShapes as {NOT_SPECS?:ReadonlySet<string>}).NOT_SPECS?.has('floats.json')===true;
/** Why the floats file is refused, or null: it is required once build-shapes knows it. */
const floatsRequired=(known:boolean,present:boolean)=>known&&!present?`${FLOATS_FILE} is missing, but build-shapes skips it as no spec, so it belongs in the tree ({} when no shape floats)`:null;
assert.equal(floatsRequired(FLOATS_KNOWN,existsSync(FLOATS_FILE)),null,floatsRequired(FLOATS_KNOWN,existsSync(FLOATS_FILE))??'');
const FLOATS:Floats=existsSync(FLOATS_FILE)?JSON.parse(readFileSync(FLOATS_FILE,'utf8')) as Floats:{};

// ---- Every registry spec.
const art=new Map<CsId,IconArt>();
const strip=(s:ShapeSpec):ShapeSpec=>{
 /* the same drawing under another label and other part ids: neither may reach the art */
 const c=structuredClone(s) as ShapeSpec&{parts:{id?:string;on?:string}[];motion?:{part:string}};
 const rename=(x:string)=>`zz${x}`;
 c.label='ZZ label <&> ZZ';
 for(const p of c.parts){if(p.id)p.id=rename(p.id);if(p.on)p.on=rename(p.on);}
 if(c.motion)c.motion.part=rename(c.motion.part);
 return c;
};
for(const id of ids){
 const spec=KIT_SHAPES[id];
 assert.deepStrictEqual(parseShapeSpec(spec),structuredClone(spec),`${id}: parseShapeSpec returns the spec itself`);
 /* the frozen registry object (taken as it is) and a plain copy (parsed first) draw alike */
 const a=compileShape(spec),b=compileShape(structuredClone(spec) as ShapeSpec);
 assert.deepEqual(a,b,`${id}: compiled twice, byte-identical`);
 assert.deepEqual(compileReport(structuredClone(spec) as ShapeSpec,{directEmit:true}).art,a,`${id}: the states emitted together equal each emitted on its own`);
 assert.deepEqual(Object.keys(a),[...ART_STATES],`${id}: all 6 states`);
 for(const st of ART_STATES)for(const v of ['clean','animated'] as const){
  const svg=a[st][v];
  assert.ok(svg.startsWith('<g>')&&svg.endsWith('</g>'),`${id} ${st} ${v}: one group, as an isometry-data.json entry`);
  assert.ok(!/undefined|NaN|Infinity|null|\u0001|\u0002/.test(svg),`${id} ${st} ${v}: every number and colour is real`);
  if(v==='animated')assert.ok(/dur="3\.6s"/.test(svg)||!spec.motion,`${id}: the motion runs on the house clock`);
 }
 assert.deepEqual(validateShape(spec,undefined,{floats:FLOATS[id]}),[],`${id}: passes G0–G5 and G7 (and, on kit 2, G9, G10 and G13)`);
 assert.ok(Object.hasOwn(golden.ids,id),`${id} is pinned in shapes-golden.json`);
 assert.deepEqual(artDigest(a),golden.ids[id],`${id}: the bytes shapes-golden.json pins`);
 const other=compileShape(strip(spec));
 assert.deepEqual(other,a,`${id}: the label and part ids never reach the art`);
 for(const st of ART_STATES)assert.ok(!other[st].clean.includes('ZZ')&&!other[st].animated.includes('ZZ'));
 art.set(id,a);
}
for(const id of Object.keys(golden.ids))assert.ok(shapeById(id),`${id}, pinned in the golden, is still in the registry`);
ok();

// ---- shapeArt: registry ids only, compiled once, frozen.
{
 const id=KIT_SHAPE_NAMES.gavel,first=shapeArt(id);
 assert.equal(shapeArt(id),first,'shapeArt keeps what it compiled');
 assert.deepEqual(first,art.get(id));
 assert.ok(Object.isFrozen(first)&&Object.isFrozen(first.light));
 for(const bad of ['cs_000000000000','__proto__','toString','','gavel','CS_'+id.slice(3)])
  assert.throws(()=>shapeArt(bad as CsId),ShapeError,`shapeArt(${JSON.stringify(bad)}) is refused`);
 assert.throws(()=>compileShape({...KIT_SHAPES[id],kit:3} as unknown as ShapeSpec),ShapeError,'a kit major with no compiler is refused');
 ok();
}

// ---- Size (D10): mean clean <= 2,500 B over the spike shapes' 36 values, none above 4,000 B.
{
 const rows=SPIKE.map(name=>{const a=art.get(KIT_SHAPE_NAMES[name])!;return {name,clean:ART_STATES.map(s=>a[s].clean.length),animated:ART_STATES.map(s=>a[s].animated.length)};});
 const all=rows.flatMap(r=>r.clean),mean=all.reduce((x,y)=>x+y,0)/all.length,max=Math.max(...all);
 for(const r of rows)console.log(`  ${r.name.padEnd(13)} clean ${r.clean.join(' ')}  animated ${r.animated.join(' ')}`);
 console.log(`  size: mean clean ${mean.toFixed(0)} B over ${all.length} values (gate 2,500), max ${max} B (gate 4,000); animated mean ${(rows.flatMap(r=>r.animated).reduce((x,y)=>x+y,0)/all.length).toFixed(0)} B (reported)`);
 assert.ok(mean<=2500,`mean clean ${mean.toFixed(0)} B is above 2,500 B`);
 assert.ok(max<=4000,`a clean entry of ${max} B is above 4,000 B`);
 ok();
}

// ---- The output rules (WS-C step 1).
{
 /* a path's drawn polyline: lines as they are, each Bézier at 32 points */
 const flatten=(segs:PathSeg[]):Pt[]=>{
  const out:Pt[]=[];let cur:Pt=[0,0],start:Pt=[0,0];
  for(const g of segs){
   if(g[0]==='M'){cur=start=g[1];out.push(cur);}
   else if(g[0]==='L'){cur=g[1];out.push(cur);}
   else if(g[0]==='C'){const [,a,b,c]=g,p0=cur;for(let i=1;i<=32;i++){const t=i/32,m=1-t;out.push([m*m*m*p0[0]+3*m*m*t*a[0]+3*m*t*t*b[0]+t*t*t*c[0],m*m*m*p0[1]+3*m*m*t*a[1]+3*m*t*t*b[1]+t*t*t*c[1]]);}cur=c;}
   else if(g[0]==='Z'){cur=start;out.push(cur);}
   else throw new Error(`an outline holds ${g[0]}`);
  }
  return out;
 };
 const toSegment=(p:Pt,a:Pt,b:Pt)=>{const dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy,t=L?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L)):0;return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dy*t);};
 const toLine=(p:Pt,line:Pt[],closed:boolean)=>{let d=Infinity;const n=line.length;for(let i=0;i<(closed?n:n-1);i++)d=Math.min(d,toSegment(p,line[i],line[(i+1)%n]));return d;};
 let worst=0,outlines=0;
 /* the registry, and unions of every member kind the grammar allows (boxes, upright and lying cylinders, spheres and
    ellipsoids), which the registry does not use yet */
 const unions:[string,ShapeSpec][]=[
  ['a box, an upright cylinder and a sphere',{kit:1,label:'Mixed union',family:'teal',parts:[{p:'union',of:[{p:'box',at:[-16,-10,-14],size:[32,20,10]},{p:'cyl',from:[-12,0,-4],to:[-12,0,10],r:6},{p:'convex',at:[8,0,0],radii:[9,9,9]}]}]}],
  ['two lying cylinders',{kit:1,label:'Crossed rods',family:'violet',parts:[{p:'union',of:[{p:'cyl',from:[-20,0,0],to:[20,0,0],r:7},{p:'cyl',from:[0,-20,0],to:[0,20,0],r:7}]}]}],
  ['two ellipsoids',{kit:1,label:'Ellipsoids',family:'amber',parts:[{p:'union',of:[{p:'convex',at:[-8,0,0],radii:[12,6,5]},{p:'convex',at:[8,0,2],radii:[6,10,8]}]}]}],
 ];
 for(const [what,spec] of [...ids.map(id=>[nameOf(id),KIT_SHAPES[id]] as [string,ShapeSpec]),...unions]){
  const r=compileReport(spec);
  if(unions.some(([w])=>w===what)){assert.deepEqual(validateShape(spec),[],`a union of ${what} passes its gates`);assert.equal(r.fitted.length,1,`a union of ${what} has one outline`);}
  for(const f of r.fitted){
   const drawn=flatten(f.path);
   assert.ok(f.path[0][0]==='M'&&f.path[f.path.length-1][0]==='Z'&&drawn.length>8,`${what} part ${f.part}: one closed outline`);
   const there=Math.max(...f.dense.map(p=>toLine(p,drawn,false)))*r.scale,back=Math.max(...drawn.map(p=>toLine(p,f.dense,true)))*r.scale;
   assert.ok(there<=CURVE_TOL&&back<=CURVE_TOL,`${what} part ${f.part}: the outline is ${there.toFixed(3)} from its dense points and ${back.toFixed(3)} from its dense polyline after layout; at most ${CURVE_TOL}`);
   worst=Math.max(worst,there,back);outlines++;
  }
 }
 assert.ok(outlines>=5,'the registry and the test unions have fitted or union outlines to check');
 /* no long polylines: the longest straight run (consecutive L commands, plus their start) in any path */
 let longest=0;
 for(const a of art.values())for(const st of ART_STATES)for(const v of ['clean','animated'] as const)
  for(const m of a[st][v].matchAll(/\bd="([^"]*)"/g))for(const d of m[1].split(';')){let run=0;for(const c of d.match(/[MLQCAZ]/g)??[]){run=c==='L'?run+1:0;longest=Math.max(longest,run+1);}}
 assert.ok(longest<36,`a path holds a straight run of ${longest} points; never 36 or more`);
 /* P3: a 12-gon's visible walls turn 30 degrees at each joint and merge into one band; a hexagon's turn 60 and stay
    three bands (each extrusion also draws its cap) */
 {
  const kit=createKit(),pr=primitives(kit),f={o:[0,0,0] as [number,number,number],e1:[1,0,0] as [number,number,number],e2:[0,1,0] as [number,number,number]};
  const gon=(n:number)=>polyP(Array.from({length:n},(_,i):V2=>[10*Math.cos(2*Math.PI*i/n),10*Math.sin(2*Math.PI*i/n)]));
  const bands=(n:number)=>pr.extrude(gon(n),f,[0,0,6],{cap:'face',side:nn=>tone(nn)}).length-1;
  assert.equal(bands(12),1,'P3 merges walls that turn less than 40 degrees into one band');
  assert.equal(bands(6),3,'P3 keeps walls that turn more than 40 degrees apart');
 }
 console.log(`  outlines: ${outlines} fitted or union outlines within ${worst.toFixed(3)} of their dense outline after layout (rule ${CURVE_TOL}); the longest straight run is ${longest} points (rule: under 36); P3 band merge at 40 degrees`);
 ok();
}

// ---- One negative case per gate.
{
 const gavel=structuredClone(KIT_SHAPES[KIT_SHAPE_NAMES.gavel]) as ShapeSpec,ballot=structuredClone(KIT_SHAPES[KIT_SHAPE_NAMES.ballot_box]) as ShapeSpec;
 const seedling=KIT_SHAPE_NAMES.seedling;
 const only=(issues:ShapeIssue[],gate:ShapeIssue['gate'],what:string)=>{
  assert.ok(issues.length>0,`${what}: refused`);
  assert.deepEqual([...new Set(issues.map(i=>i.gate))],[gate],`${what}: refused by ${gate} alone, not ${issues.map(i=>`${i.gate} ${i.message}`).join('; ')}`);
 };
 const edit=(s:ShapeSpec,fn:(s:Record<string,any>)=>void):ShapeSpec=>{const c=structuredClone(s) as Record<string,any>;fn(c);return c as ShapeSpec;};// eslint-disable-line @typescript-eslint/no-explicit-any
 /* G0: the rejected example of the generative-shapes design (scratchpad/design/generative-shapes/specs.json, bad_freehand), verbatim */
 const badFreehand={id:'bad_freehand',label:'Rejected example',family:'red',parts:[{p:'block',at:[0,0,0],size:[3,40,40],tone:'#ff0000'},{p:'block',at:[0,0,0],size:[4,4,4]},{p:'block',at:[0,0,0],size:[4,4,4]},{p:'block',at:[0,0,0],size:[4,4,4]},{p:'block',at:[0,0,0],size:[4,4,4]},{p:'svg',d:'M0 0L10 10'}],motion:{x:{verb:'spin'}}};
 only(validateShape(badFreehand as unknown as ShapeSpec),'G0','bad_freehand');
 assert.throws(()=>parseShapeSpec(badFreehand),ShapeError);
 for(const [what,bad] of [
  ['an unknown part',edit(gavel,s=>{s.parts.push({p:'svg',d:'M0 0'});})],
  ['an extra field',edit(gavel,s=>{s.parts[0].x=1;})],
  ['a duplicate id',edit(gavel,s=>{s.parts[1].id='block';})],
  ['a mark with no host',edit(gavel,s=>{delete s.parts[2].on;})],
  ['a solid that sits on itself',edit(gavel,s=>{s.parts[0].on='block';})],
  ['a mark that sits on itself',edit(gavel,s=>{s.parts[2].id='band';s.parts[2].on='band';})],
  ['a motion part that does not exist',edit(gavel,s=>{s.motion.part='hammer';})],
  ['a number that is not finite',edit(gavel,s=>{s.parts[0].r=Number.NaN;})],
  ['a box of negative size (the same box spelt another way)',edit(ballot,s=>{s.parts[0].at=[15,15,12];s.parts[0].size=[-30,-30,-26];})],
  ['a negative radius',edit(gavel,s=>{s.parts[1].r=-5.5;})],
  ['13 parts',edit(gavel,s=>{while(s.parts.length<13)s.parts.push({p:'box',at:[-3,-3,-3],size:[6,6,6]});})],
  ['an unknown tone',edit(gavel,s=>{s.parts[1].tone='#3366ff';})],
  ['gold for anything but money',edit(ballot,s=>{s.accents={gold:'pass'};})],
  ['a glyph outside the closed set',edit(ballot,s=>{s.parts[2].glyph='star';})],
  ['a riding part that does not follow its motion part',edit(gavel,s=>{s.parts.splice(4,0,{p:'box',at:[-20,-3,-14],size:[6,6,6]});})],
  ['another kit major',edit(gavel,s=>{s.kit=3;})],
 ] as const)only(validateShape(bad),'G0',what);
 /* G1: over budget (6 solids) */
 only(validateShape(edit(gavel,s=>{s.parts.push({p:'box',at:[-20,8,-14],size:[6,6,6]},{p:'box',at:[-26,0,-14],size:[6,6,6]},{p:'box',at:[-20,-8,-14],size:[6,6,6]});})),'G1','six solids');
 only(validateShape(edit(gavel,s=>{s.parts[0].role='detail';})),'G1','a cylinder called a detail');
 /* G2: off the grid */
 only(validateShape(edit(ballot,s=>{s.parts[0].at=[-15,-15,-14.25];})),'G2','a coordinate off the 0.5 grid');
 only(validateShape(edit(ballot,s=>{s.parts[0].at=[-61,-15,-14];s.parts[0].size=[46,30,26];})),'G2','a corner past ±60');
 only(validateShape(edit(gavel,s=>{s.parts[4].to=[30,0,8];})),'G2','a cylinder off the world axes');
 only(validateShape(edit(ballot,s=>{s.parts[4].profile.w=4;})),'G2','a solid thinner than 6');
 only(validateShape(edit(ballot,s=>{s.parts[4].t=1.5;})),'G2','a plate thinner than 2');
 only(validateShape(edit(ballot,s=>{s.parts[3].profile={shape:'rect',w:2,h:2};})),'G2','a mark smaller than 3');
 only(validateShape(edit(ballot,s=>{s.parts[3].profile={shape:'rect',w:20,h:0.5};})),'G2','a hairline mark (3 across one way only)');
 /* G3: an undeclared hot accent (and the declared go then unused) */
 only(validateShape(edit(ballot,s=>{s.parts[2].tone='hot';})),'G3','an undeclared hot accent');
 /* G4: an injected 3.4 stroke; float noise; a stroke as wide as a tube's gauge, in a spec that has a tube */
 {const a=structuredClone(art.get(KIT_SHAPE_NAMES.gavel)!);a.dark.clean=a.dark.clean.replace('stroke-width="1.7"','stroke-width="3.4"');only(validateShape(gavel,a),'G4','an injected 3.4 stroke');}
 {const a=structuredClone(art.get(KIT_SHAPE_NAMES.gavel)!);a.light.animated=a.light.animated.replace('stroke-width="1.7"','stroke-width="1.7000000000000002"');only(validateShape(gavel,a),'G4','float noise in a stroke width');}
 {const a=structuredClone(art.get(seedling)!);a.light.clean=a.light.clean.replace('stroke-width="1.7"','stroke-width="4"');only(validateShape(KIT_SHAPES[seedling],a),'G4','a stroke as wide as a tube gauge');}
 /* G2 on the output: a turned or non-iso drawing */
 {const a=structuredClone(art.get(KIT_SHAPE_NAMES.gavel)!);a.light.clean=a.light.clean.replace('<g>','<g transform="rotate(30)">');only(validateShape(gavel,a),'G2','a screen rotation');}
 {const a=structuredClone(art.get(KIT_SHAPE_NAMES.gavel)!),m=a['mono-dark'];m.clean=m.clean.replace(/<ellipse cx="([^"]+)" cy="([^"]+)" rx="([^"]+)" ry="([^"]+)"/,'<ellipse cx="$1" cy="$2" rx="$3" ry="$3"');assert.notEqual(m.clean,art.get(KIT_SHAPE_NAMES.gavel)!['mono-dark'].clean);only(validateShape(gavel,a),'G2','a round ellipse');}
 /* G5: an oversized shape (a drop that leaves the frame) */
 only(validateShape(edit(ballot,s=>{s.motion.amount=40;})),'G5','a motion that leaves the frame');
 /* G7: a mark with no contrast (bands in the face tone vanish on the active head); and the first ballot box, whose
    green check sat on the body's left face and is read against the body's top face, as G7 is worded */
 only(validateShape(edit(gavel,s=>{s.parts[2].tone='face';s.parts[3].tone='face';})),'G7','a mark that does not read on its host');
 const firstBallot={kit:1,label:'Ballot box',family:'amber',accents:{go:'pass'},parts:[{p:'box',id:'body',at:[-15,-15,-14],size:[30,30,26]},
  {p:'glyph',on:'body',face:'left',glyph:'check',size:16,tone:'go'},{p:'plate',on:'body',at:[0,0,12],plane:'uv',profile:{shape:'rect',w:4,h:20},t:2,tone:'mark',role:'mark'},
  {p:'plate',id:'ballot',at:[-1,0,21],plane:'vw',profile:{shape:'rect',w:14,h:16},t:2,tone:'card'}],motion:{part:'ballot',verb:'drop_in',amount:10}};
 only(validateShape(firstBallot as ShapeSpec),'G7','a mark read against its host\'s top face');
 ok();
}

// ---- assertShapes over a civic diagram that draws its court with the gavel (D17), and pruning (D18).
{
 const node=(id:string,extra:Partial<Node>={}):Node=>({id,label:id,kind:'service',description:'',evidence:'',...extra});
 const gavelId=KIT_SHAPE_NAMES.gavel,ballotId=KIT_SHAPE_NAMES.ballot_box,gavel=KIT_SHAPES[gavelId];
 const FIXTURE='scripts/fixtures/projects/cs-civic.v2.archie.json';
 /* WS-D's fixture once it is in the tree; until then the same four-component diagram */
 const civic:Architecture=existsSync(FIXTURE)?(JSON.parse(readFileSync(FIXTURE,'utf8')) as {architecture:Architecture}).architecture:
  {title:'How a bill becomes law',summary:'Citizens elect a council; the council passes a bill; the court can review it.',
   nodes:[node('citizens',{label:'Citizens',kind:'external',icon:'customer'}),node('council',{label:'Council',kind:'pipeline',icon:'meeting'}),
    node('bill',{label:'The bill',kind:'storage',icon:'regulation'}),node('court',{label:'Court',kind:'security',icon:'approval',shape:gavelId})],
   edges:[],boundaries:[],flows:[],notes:[],shapes:{[gavelId]:structuredClone(gavel) as ShapeSpec},subject:'general'};
 console.log(`  assertShapes: ${existsSync(FIXTURE)?FIXTURE:'the in-memory civic diagram (WS-D\'s fixture is not in the tree yet)'}`);
 const copy=()=>structuredClone(civic);
 const court=(a:Architecture)=>a.nodes.find(n=>n.shape!==undefined)!;
 assertShapes(copy());
 const refused=(a:Architecture,why:RegExp,what:string)=>assert.throws(()=>assertShapes(a),(e:unknown)=>e instanceof ShapeError&&why.test(e.message),what);
 {const a=copy(),fake='cs_000000000000' as CsId;court(a).shape=fake;a.shapes={[fake]:structuredClone(gavel) as ShapeSpec};refused(a,/not in the kit/,'an id not in the registry');}
 {const a=copy(),s=a.shapes![gavelId] as unknown as {parts:{r?:number}[]};s.parts[0].r=(s.parts[0].r??0)+0.5;refused(a,/differs/,'a registry id whose spec differs by one number');}
 {const a=copy();court(a).shape=ballotId;refused(a,/does not include/,'a node.shape with no key');}
 {const a=copy();for(let i=0;a.shapes&&Object.keys(a.shapes).length<=MAX_SHAPES;i++)a.shapes[`cs_${i.toString(16).padStart(12,'0')}` as CsId]=structuredClone(gavel) as ShapeSpec;refused(a,/at most 12/,'more than 12 keys');}
 {
  /* an unused key is dropped, not refused: through parseProject once it reads version 2 (WS-D), and always through
     pruneShapes, which parseProject runs */
  const a=copy();a.shapes![ballotId]=structuredClone(KIT_SHAPES[ballotId]) as ShapeSpec;
  const pruned=pruneShapes(a);assertShapes(pruned);
  assert.deepEqual(Object.keys(pruned.shapes!),[gavelId],'pruneShapes drops a shape no component uses');
  const s=studioProject as unknown as {needsV2?:unknown;project:(a:Architecture)=>{version:number;architecture:Architecture}};
  if(typeof s.needsV2==='function'){
   const p=s.project(civic),text=JSON.stringify({...p,architecture:{...p.architecture,shapes:{...p.architecture.shapes,[ballotId]:KIT_SHAPES[ballotId]}}});
   const back=studioProject.parseProject(text) as {architecture:Architecture};
   assert.deepEqual(Object.keys(back.architecture.shapes!),[gavelId],'parseProject drops an unused shape');
   console.log('  D18: parseProject drops an unused shape (version 2 projects)');
  }else console.log('  D18: pruneShapes drops an unused shape (parseProject reads version 2 once WS-D lands)');
 }
 ok();
}

// ---- Cost.
{
 const med=(a:number[])=>{const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
 /* cold: fresh processes, each compiling every registry spec once as shapeArt would (the frozen registry object), in
    registry order rotated so that each spec is the first compile of one process per round; 3 rounds */
 const compileUrl=new URL('../lib/shapes/compile.ts',import.meta.url).href,registryUrl=new URL('../lib/shapes/registry.ts',import.meta.url).href;
 const probe=(order:string[])=>{
  const r=spawnSync(process.execPath,[...process.execArgv,'--input-type=module','-e',
   `import {compileShape} from ${JSON.stringify(compileUrl)};import {KIT_SHAPES} from ${JSON.stringify(registryUrl)};`+
   `const t=[];for(const id of ${JSON.stringify(order)}){const a=performance.now();compileShape(KIT_SHAPES[id]);t.push(performance.now()-a);}console.log(JSON.stringify(t));`],{encoding:'utf8'});
  assert.equal(r.status,0,`the cold-compile probe failed:\n${r.stderr}`);
  return JSON.parse(r.stdout.trim().split('\n').pop()!) as number[];
 };
 const first=new Map<string,number[]>(),later=new Map<string,number[]>(),totals:number[]=[];
 for(let round=0;round<3;round++)ids.forEach((_,k)=>{
  const order=[...ids.slice(k),...ids.slice(0,k)],t=probe(order);
  totals.push(t.reduce((x,y)=>x+y,0));
  order.forEach((id,i)=>{const m=i?later:first;m.set(id,[...(m.get(id)??[]),t[i]]);});
 });
 /* uncached once the compiler has run in this process: median of 5 compiles per spec, after one untimed compile */
 for(const id of ids)compileShape(KIT_SHAPES[id]);
 const warm=ids.map(id=>med([0,1,2,3,4].map(()=>{const a=performance.now();compileShape(KIT_SHAPES[id]);return performance.now()-a;})));
 const warmTotal=warm.reduce((x,y)=>x+y,0),coldFirst=ids.map(id=>med(first.get(id)!)),coldTotal=med(totals);
 console.log(`  cost, cold (fresh processes, medians of 3 rounds): first compile of a process ${ids.map((id,i)=>`${nameOf(id)} ${coldFirst[i].toFixed(1)}`).join(', ')} ms (ceiling ${COLD_FIRST_MS}); `+
  `after another shape ${ids.map(id=>`${nameOf(id)} ${med(later.get(id)!).toFixed(1)}`).join(', ')} ms (reported); the registry ${coldTotal.toFixed(1)} ms (ceiling ${COLD_REGISTRY_MS}; ${Math.min(...totals).toFixed(1)}-${Math.max(...totals).toFixed(1)} over ${totals.length} processes)`);
 console.log(`  cost, uncached once the compiler has run (median of 5): ${ids.map((id,i)=>`${nameOf(id)} ${warm[i].toFixed(2)}`).join(', ')} ms; the registry ${warmTotal.toFixed(1)} ms (gates ${WARM_EACH_MS} and ${WARM_REGISTRY_MS})`);
 for(const [i,t] of coldFirst.entries())assert.ok(t<=COLD_FIRST_MS,`${nameOf(ids[i])} took ${t.toFixed(1)} ms as the first compile of a fresh process (ceiling ${COLD_FIRST_MS})`);
 assert.ok(coldTotal<=COLD_REGISTRY_MS,`the registry took ${coldTotal.toFixed(1)} ms to compile in a fresh process (ceiling ${COLD_REGISTRY_MS})`);
 for(const [i,t] of warm.entries())assert.ok(t<=WARM_EACH_MS,`${nameOf(ids[i])} took ${t.toFixed(2)} ms to compile`);
 assert.ok(warmTotal<=WARM_REGISTRY_MS,`the registry took ${warmTotal.toFixed(1)} ms to compile`);
 ok();
}

// ---- G9, depth order (WS-Ba; D31, 3.16). Gated on every P3 id (validateShape, kit 2); the six P2 shapes are reported.
/** The geometry gates on kit 2's own examples (bands, tubes, details) and on P10's twelve props, each in both poses
 *  facing either way: run once each where they are built, and timed in the time block, reported beside the registry. */
const exampleRuns:{name:string;run:()=>void}[]=[],propRuns:{name:string;run:()=>void}[]=[];
/** Kit 2 frozen (D32): the art of P10's 48 prop drawings and of kit 2's examples (P12, P13 and details), in the order
 *  they are drawn here, each as the sha256 of its 6 states. FROZEN_SHA256 is the sha256 of the list as drawn at p3-B0;
 *  after p3-B0 a kit-2 change is additive only, so it must not move (a non-additive fix is the integrator's call, and
 *  re-pins it). shapes-golden.json proves the same for every registered id. */
const frozen:{name:string;sha:string}[]=[];
const FROZEN_SHA256='db3eb76671e47ea264afc20b6b7ee106b17c0c910c3399a36eb2eca57616329c';
/** G10 (e) read at feature level beside the part level it is built and gated at (light state; spots counted), for the
 *  day-8 call: on the registry, kit 2's examples and the prop drawings. */
const crowdReadings:{name:string;part:number;feature:number}[]=[];
const readCrowds=(name:string,r:CompileReport)=>{const n=(x:ShapeIssue[])=>x.filter(i=>i.state===undefined||i.state==='light').length;crowdReadings.push({name,part:n(crowding(r.art,r)),feature:n(crowding(r.art,r,{level:'feature'}))});};
/** G6 (d)'s rule, the distinguishing part's shorter side in units (WS-Bb's scripts/lib/gates-raster.ts, G6_RULES.mark;
 *  D6): a figure's distinguishing part is its prop. */
const G6_MARK=12;
{
 const med=(a:number[])=>[...a].sort((x,y)=>x-y)[a.length>>1];
 /* the ray-solid distances against their closed forms: a ray down the view axis through the centre of each solid */
 const o:[number,number,number]=[30,30,30],R3=Math.sqrt(3),near=(solid:Parameters<typeof nearestHit>[0]['solid'])=>nearestHit({solid} as Parameters<typeof nearestHit>[0],o);
 assert.ok(Math.abs(near({k:'box',lo:[-5,-5,-5],hi:[5,5,5]})!-25*R3)<1e-9,'G9: a cube is met at its near corner');
 assert.ok(Math.abs(near({k:'ell',at:[0,0,0],radii:[6,6,6]})!-(30*R3-6))<1e-9,'G9: a sphere is met r before its centre');
 assert.ok(Math.abs(near({k:'caps',caps:[{a:[0,0,-20],b:[0,0,20],r:4}]})!-(30*R3-4*Math.sqrt(1.5)))<1e-9,'G9: a capsule is met on its side');
 assert.ok(Math.abs(near({k:'cyl',from:[0,0,-20],to:[0,0,20],r:4})!-(30*R3-4*Math.sqrt(1.5)))<1e-9,'G9: a cylinder is met on its side');
 assert.ok(Math.abs(near({k:'lathe',at:[0,0,-20],rings:[[4,0],[4,40]]})!-(30*R3-4*Math.sqrt(1.5)))<1e-9,'G9: a lathe is met as its cylinder is');
 assert.equal(near({k:'box',lo:[40,40,-5],hi:[50,50,5]}),null,'G9: a ray that passes a block misses it');
 const spec=(parts:object[])=>({kit:1,label:'G9 control',family:'blue',parts}) as unknown as ShapeSpec,g9=(s:ShapeSpec,shortcut=true)=>depthOrder(s,compileReport(s),shortcut);
 /* a prism is met as its block is: a rect extrude on each plane and the same slab written as a box, over a ray grid
    (every wall, the profile's far edge among them; the two offsets keep every ray off the edges, where a grazing ray
    is a tie); planted: the box moved 1 along the normal disagrees */
 {
  const plan=(p:object)=>compileReport(spec([p])).plans[0],same=(a:number|null,b:number|null)=>a===null?b===null:b!==null&&Math.abs(a-b)<1e-6;
  for(const [plane,[a,b,c]] of [['uv',[0,1,2]],['uw',[0,2,1]],['vw',[1,2,0]]] as const){
   const at=[3,-2,-5],w=18,h=12,depth=8,lo=[...at],size=[0,0,0];lo[a]-=w/2;lo[b]-=h/2;size[a]=w;size[b]=h;size[c]=depth;
   const prism=plan({p:'extrude',at,plane,profile:{shape:'rect',w,h},depth}),box=plan({p:'box',at:lo,size}),moved=plan({p:'box',at:lo.map((x,i)=>i===c?x+1:x),size});
   let met=0,off=0,shifted=0;
   for(let x=-29.87;x<30;x+=0.5)for(let y=-29.61;y<30;y+=0.5){
    const q:[number,number,number]=[100+x,100+y,100-x-y],tb=nearestHit(box,q);
    if(tb!==null)met++;if(!same(nearestHit(prism,q),tb))off++;if(!same(nearestHit(moved,q),tb))shifted++;
   }
   assert.ok(met>0&&off===0,`G9: a rect extrude on ${plane} is met as its box is (${off} of ${met} rays differ)`);
   assert.ok(shifted>0,`G9 planted: a box moved off the extrude on ${plane} is not met as it is`);
  }
  /* the pair that passed while a prism dropped its far wall: a block, then a slab in front of it in places and behind
     it in others; it fails as the same slab written as a box does */
  const blk={p:'box',id:'blk',at:[7,-2,-13],size:[6,8,7]},slab=g9(spec([blk,{p:'extrude',id:'slab',at:[5,-5,-8],plane:'uv',profile:{shape:'rect',w:18,h:19},depth:8}]));
  assert.ok(slab.issues.length>0&&slab.issues.every(i=>i.gate==='G9'),`G9 planted: a block and a rect extrude that interlock fail (${JSON.stringify(slab.issues)})`);
  assert.deepEqual(slab.issues,g9(spec([blk,{p:'box',id:'slab',at:[-4,-14.5,-8],size:[18,19,8]}])).issues,'G9: the extrude fails as the same slab written as a box does');
 }
 /* planted: the same two stacked blocks, written in order and swapped; side by side; and two bars that cross */
 const lower={p:'box',id:'lower',at:[-15,-15,-14],size:[30,30,12]},upper={p:'box',id:'upper',at:[-8,-8,-2],size:[16,16,12]};
 const flush=spec([lower,upper]),flushAll=g9(flush,false);
 assert.deepEqual(g9(flush).issues,[],'G9 planted: a flush box-on-box contact passes');
 assert.deepEqual(flushAll.issues,[],'G9 planted: a flush box-on-box contact passes with every pair sampled');
 assert.ok(flushAll.samples>0&&flushAll.pairs===1,'G9: the flush contact was sampled');
 const swapped=g9(spec([upper,lower]));
 assert.ok(swapped.issues.length===1&&swapped.issues[0].gate==='G9'&&swapped.issues[0].part==='upper'&&/painted before/.test(swapped.issues[0].message),`G9 planted: two parts swapped fail (${JSON.stringify(swapped.issues)})`);
 assert.deepEqual(swapped.wanted,['lower','upper'],'G9 prints the order the geometry asks for');
 assert.deepEqual(g9(spec([{p:'box',id:'a',at:[-20,-10,-10],size:[20,20,20]},{p:'box',id:'b',at:[0,-10,-10],size:[20,20,20]}]),false).issues,[],'G9 planted: blocks face to face pass');
 const cross=g9(spec([{p:'box',id:'a',at:[-20,-4,-4],size:[40,8,8]},{p:'box',id:'b',at:[-4,-20,-4],size:[8,40,8]}]));
 assert.ok(cross.issues.length===1&&/interlock/.test(cross.issues[0].message)&&JSON.stringify(cross.cycles)==='[["a","b"]]',`G9 planted: two bars that cross are a cycle (${JSON.stringify(cross)})`);
 /* planted: three bars on u, v and w, each in front of the next at one corner, are a cycle with no pair in front both
    ways, so the pair that fails is not said to interlock */
 const wheel=g9(spec([{p:'box',id:'u',at:[-14,10,10],size:[28,4,4]},{p:'box',id:'v',at:[-6,-6,18],size:[4,28,4]},{p:'box',id:'w',at:[2,2,2],size:[4,4,28]}]));
 assert.ok(wheel.issues.length===1&&wheel.issues[0].part==='u'&&/in front of w .*on a cycle through v/.test(wheel.issues[0].message)&&JSON.stringify(wheel.cycles)==='[["u","v","w"]]',`G9 planted: three bars in a pinwheel are one cycle (${JSON.stringify(wheel)})`);
 /* checkOrder over raw solids: a ball in front of a block passes; written the other way round it fails */
 const ball={name:'ball',solid:{k:'ell' as const,at:[18,18,0] as [number,number,number],radii:[6,6,6] as [number,number,number]}},block={name:'block',solid:{k:'box' as const,lo:[-10,-10,-10] as [number,number,number],hi:[10,10,10] as [number,number,number]}};
 assert.deepEqual(checkOrder([block,ball],2,{shortcut:false}).issues,[],'G9: a ball in front of a block, drawn after it, passes');
 assert.equal(checkOrder([ball,block],2).issues.length,1,'G9 planted: the ball drawn first fails');
 /* the six P2 shapes, reported; the shortcut never changes a verdict */
 const rows:string[]=[];
 for(const id of ids){
  const s=KIT_SHAPES[id],r=compileReport(s),t0=performance.now(),d=depthOrder(s,r),first=performance.now()-t0;
  const warm=med([0,1,2].map(()=>{const a=performance.now();depthOrder(s,r);return performance.now()-a;}));
  const all=depthOrder(s,r,false);
  assert.deepEqual(all.issues,d.issues,`${nameOf(id)}: G9 gives the same verdict with every pair sampled`);
  assert.ok(all.pairs>0&&all.samples>0,`${nameOf(id)}: G9 sampled its pairs (${all.pairs} pairs, ${all.samples} rays)`);
  rows.push(`  G9 ${nameOf(id).padEnd(13)} ${d.issues.length?d.issues.map(i=>i.message).join('; '):'passes'}${d.cycles.length?` (cycles ${d.cycles.map(c=>c.join('+')).join(', ')})`:''}; wanted ${d.wanted.join(' > ')}; ${d.pairs} pairs, ${d.samples} rays (${all.samples} with every pair sampled); ${first.toFixed(2)} ms first, ${warm.toFixed(2)} ms warm`);
 }
 console.log(`  G9 (reported for the P2 shapes; raster ${G9.cell}, refined ${G9.fine}, core ${G9.core} unit², level within ${G9.depth} along the ray):\n${rows.join('\n')}`);
 ok();
}

// ---- Kit 2 (WS-Ba; D5, D32): the grammar, G1, and G9 gated.
{
 const only=(issues:ShapeIssue[],gate:ShapeIssue['gate'],what:string)=>{
  assert.ok(issues.length>0,`${what}: refused`);
  assert.deepEqual([...new Set(issues.map(i=>i.gate))],[gate],`${what}: refused by ${gate} alone, not ${issues.map(i=>`${i.gate} ${i.message}`).join('; ')}`);
 };
 const k2=(parts:object[],extra:object={})=>({kit:2,label:'Kit 2 control',family:'violet',parts,...extra}) as unknown as ShapeSpec;
 const base={p:'box',id:'base',at:[-20,-20,-14],size:[40,40,10]};
 /* a P2 spec written as kit 2 parses to itself and, with no kind whose kit-2 drawer differs, draws the same bytes */
 for(const id of ids){
  const s={...structuredClone(KIT_SHAPES[id]),kit:2} as ShapeSpec;
  assert.deepStrictEqual(parseShapeSpec(s),s,`${nameOf(id)} as kit 2 parses to itself`);
  /* P11 and P13 redraw lathes and tubes; every other kind draws kit 1's bytes */
  if(!s.parts.some(p=>p.p==='lathe'||p.p==='tube'))assert.deepEqual(compileShape(s),art.get(id),`${nameOf(id)} as kit 2 draws kit 1's bytes`);
  else assert.notDeepEqual(compileShape(s),art.get(id),`${nameOf(id)} as kit 2 is drawn by P11 or P13`);
 }
 for(const [what,bad] of [
  ['kit-2 lathe corners in a kit-1 spec',{kit:1,label:'X',family:'blue',parts:[{p:'lathe',at:[0,0,0],profile:[[4,0],[6,6],[3,12]],corners:[1]}]}],
  ['a figure in a kit-1 spec',{kit:1,label:'X',family:'violet',parts:[{p:'figure',pose:'stand'}]}],
  ['lathe corners at an end of the profile',k2([{p:'lathe',at:[0,0,0],profile:[[4,0],[6,6],[3,12]],corners:[2]}])],
  ['lathe corners out of order',k2([{p:'lathe',at:[0,0,0],profile:[[4,0],[6,6],[5,9],[3,12]],corners:[2,1]}])],
  ['a band off a cylinder',k2([base,{p:'ring',on:'base',at:[0,0,-4],axis:'w',r:8,band:'flush'}])],
  ['a collar\'s width on a flush band',k2([{p:'cyl',id:'post',from:[0,0,-14],to:[0,0,10],r:6},{p:'ring',on:'post',at:[0,0,0],axis:'w',r:6,band:'flush',w:2}])],
  ['a tube behind a later part',k2([{p:'tube',path:[[0,0,0],[0,0,10]],gauge:4,behind:'base'},base])],
  ['a band whose radius is not its host\'s',k2([{p:'cyl',id:'post',from:[0,0,-14],to:[0,0,10],r:6},{p:'ring',on:'post',at:[0,0,0],axis:'w',r:6.5,band:'flush'}])],
  ['a band off its host\'s axis',k2([{p:'cyl',id:'post',from:[0,0,-14],to:[0,0,10],r:6},{p:'ring',on:'post',at:[1,0,0],axis:'w',r:6,band:'flush'}])],
  ['a band past its host\'s end',k2([{p:'cyl',id:'post',from:[0,0,-14],to:[0,0,10],r:6},{p:'ring',on:'post',at:[0,0,12],axis:'w',r:6,band:'flush'}])],
  ['a collar past its host\'s end',k2([{p:'cyl',id:'post',from:[0,0,-14],to:[0,0,10],r:6},{p:'ring',on:'post',at:[0,0,9],axis:'w',r:6,band:'collar'}])],
  ['two collars that overlap',k2([{p:'cyl',id:'post',from:[0,0,-14],to:[0,0,10],r:6},{p:'ring',on:'post',at:[0,0,0],axis:'w',r:6,band:'collar'},{p:'ring',on:'post',at:[0,0,2],axis:'w',r:6,band:'collar'}])],
  ['a collar that moves without its host',k2([{p:'cyl',id:'post',from:[0,0,-14],to:[0,0,10],r:6},{p:'ring',id:'collar',on:'post',at:[0,0,0],axis:'w',r:6,band:'collar'}],{motion:{part:'collar',verb:'lift'}})],
  ['a tube behind a part that moves while it stays',k2([base,{p:'box',id:'lid',at:[-6,-6,-4],size:[12,12,6]},{p:'tube',path:[[-14,0,-4],[-14,0,8],[14,0,8]],gauge:4,behind:'lid'}],{motion:{part:'lid',verb:'lift'}})],
  ['a tube that doubles straight back',k2([base,{p:'tube',path:[[0,0,-4],[0,0,10],[0,0,2]],gauge:4}])],
  ['a tube that doubles straight back at a bend',k2([base,{p:'tube',path:[[-10,0,-4],[-10,0,8],[6,0,8],[-4,0,8]],gauge:4}])],
  ['a prop outside the twelve',k2([{p:'figure',pose:'stand',prop:'stethoscope'}])],
  ['a figure with a tone',k2([{p:'figure',pose:'sit',tone:'mark'}])],
  ['a pose outside stand and sit',k2([{p:'figure',pose:'kneel'}])],
 ] as const)only(validateShape(bad as unknown as ShapeSpec),'G0',what);
 /* the doubled-back message names the point, and kit 1's grammar, frozen, still reads such a path (its P6 draws it) */
 assert.ok(validateShape(k2([base,{p:'tube',path:[[0,0,-4],[0,0,10],[0,0,2]],gauge:4}])).some(i=>/doubles straight back at point 1 \(0, 0, 10\)/.test(i.message)),'G0: a doubled-back tube names its point');
 assert.ok(!validateShape({kit:1,label:'X',family:'blue',parts:[base,{p:'tube',path:[[0,0,-4],[0,0,10],[0,0,2]],gauge:4}]} as unknown as ShapeSpec).some(i=>i.gate==='G0'),'G0: kit 1 keeps its grammar for a doubled-back tube');
 assert.ok(!validateShape(k2([base,{p:'tube',path:[[0,0,-4],[0,0,10],[0,0,12]],gauge:4}])).some(i=>/doubles/.test(i.message)),'G0: a tube that runs straight on does not double back');
 /* G1: up to 4 solids may be details, each at most a fifth of the span (40 here); a fifth detail, or one too big, fails */
 const bit=(k:number,size=[4,4,4])=>({p:'box',role:'detail',at:[-18+8*k,-2,-4],size});
 assert.deepEqual(validateShape(k2([base,bit(0),bit(1),bit(2),bit(3)])),[],'kit 2: four small details pass');
 only(validateShape(k2([base,bit(0),bit(1),bit(2),bit(3),bit(4)])),'G1','planted: a fifth detail');
 only(validateShape(k2([base,bit(0,[8.5,4,4])])),'G1','planted: a detail larger than a fifth of the span');
 only(validateShape({...structuredClone(KIT_SHAPES[KIT_SHAPE_NAMES.gavel]),parts:[...KIT_SHAPES[KIT_SHAPE_NAMES.gavel].parts.map(p=>p.p==='cyl'&&p.id==='block'?{...p,role:'detail'}:p)]} as ShapeSpec),'G1','kit 1 keeps its rule: a cylinder is not a detail');
 /* G9 is gated on kit 2 */
 const lower={p:'box',id:'lower',at:[-15,-15,-14],size:[30,30,12]},upper={p:'box',id:'upper',at:[-8,-8,-2],size:[16,16,12]};
 assert.deepEqual(validateShape(k2([lower,upper])),[],'kit 2: stacked blocks pass G9');
 only(validateShape(k2([upper,lower])),'G9','planted: kit 2 gates G9 (two parts swapped)');
 /* P11: PCHIP keeps each interval within its points (a Catmull-Rom curve overshoots this step), one band per run */
 for(const run of pchipRuns([[2,0],[2,1],[8,2],[8,10]],[]))assert.ok(run.samples.every(([r])=>r>=2-1e-9&&r<=8+1e-9),'P11: PCHIP never overshoots its points');
 assert.equal(primitives(createKit()).latheProfile([[2,0],[2,1],[8,2],[8,10]]).some(([r])=>r>8+1e-6),true,'(kit 1\'s Catmull-Rom does overshoot there)');
 const bottle=k2([{p:'plate',id:'ground',at:[0,0,-26],plane:'uv',profile:{shape:'rect',w:36,h:36},t:3},{p:'lathe',id:'bottle',at:[0,0,-23],profile:[[10,0],[11,4],[11,20],[5,28],[4,32],[4.5,36]],corners:[2,3,4]}]);
 const flask=k2([{p:'lathe',id:'flask',at:[0,0,-20],profile:[[0,0],[12,4],[14,12],[6,24],[4,30],[4,36]]}]);
 for(const [what,spec,bands] of [['a bottle with three knots',bottle,4],['a smooth flask',flask,1]] as const){
  assert.deepEqual(validateShape(spec),[],`P11: ${what} passes G0-G13`);
  const r=compileReport(spec),fits=r.fitted.filter(f=>r.plans[f.part].kind==='lathe');
  assert.equal(fits.length,bands,`P11: ${what} is ${bands} band(s)`);
  /* each band's outline within CURVE_TOL of its dense outline after layout, both ways (Béziers at 32 points) */
  const pts=(segs:PathSeg[])=>{const out:Pt[]=[];let cur:Pt=[0,0];for(const g of segs){if(g[0]==='M'||g[0]==='L'){cur=g[1];out.push(cur);}else if(g[0]==='C'){const p0=cur;for(let i=1;i<=32;i++){const t=i/32,m=1-t;out.push([0,1].map(d=>m*m*m*p0[d]+3*m*m*t*g[1][d]+3*m*t*t*g[2][d]+t*t*t*g[3][d]) as Pt);}cur=g[3];}}return out;};
  const gap=(a:Pt[],b:Pt[])=>Math.max(...a.map(p=>Math.min(...b.slice(1).map((q,i)=>{const o=b[i],dx=q[0]-o[0],dy=q[1]-o[1],L=dx*dx+dy*dy,t=L?Math.max(0,Math.min(1,((p[0]-o[0])*dx+(p[1]-o[1])*dy)/L)):0;return Math.hypot(p[0]-o[0]-dx*t,p[1]-o[1]-dy*t);}))));
  for(const f of fits){const d=pts(f.path),dense=[...f.dense,f.dense[0]];assert.ok(Math.max(gap(f.dense,d),gap(d,dense))*r.scale<=CURVE_TOL,`P11: ${what}: a band's outline is within ${CURVE_TOL} of its dense outline`);}
 }
 /* G13: a run whose radius turns more than once fails; a corner at the turn splits it and passes */
 const lurch=[[3,0],[6,4],[3,8],[6,12],[3,16]];
 only(validateShape(k2([{p:'lathe',id:'vase',at:[0,0,-8],profile:lurch}])),'G13','planted: a hand-typed profile that lurches');
 assert.deepEqual(validateShape(k2([{p:'lathe',id:'vase',at:[0,0,-8],profile:lurch,corners:[2]}])),[],'G13: a corner at the turn passes');
 const kit1=ids.filter(id=>KIT_SHAPES[id].parts.some(p=>p.p==='lathe')).map(id=>`${nameOf(id)} ${KIT_SHAPES[id].parts.filter(p=>p.p==='lathe').map(p=>slopeTurns(primitives(createKit()).latheProfile(p.profile as [number,number][]))).join(', ')}`);
 assert.ok(kit1.length>0,'G13: a kit-1 lathe to report');
 console.log(`  G13 (reported for kit 1's Catmull-Rom lathes): radius turns ${kit1.join('; ')} (kit 2 fails above 1 per run)`);
 /* P10, the figure (D5): two literal pose tables, each piece's order checked by G9, facing right or left */
 const disc={p:'plate',id:'disc',at:[0,0,-26],plane:'uv',profile:{shape:'stadium',w:30,h:30},t:2},seat={p:'box',id:'seat',at:[-6,-7,-26],size:[12,14,11.5]};
 for(const pose of ['stand','sit'] as const)for(const face of ['right','left'] as const){
  const spec=k2([pose==='stand'?disc:seat,{p:'figure',id:'person',pose,face,...(pose==='stand'?{on:'disc'}:{})}]),r=compileReport(spec),fig=r.plans[1];
  assert.deepEqual(validateShape(spec),[],`P10: a ${pose} figure facing ${face} passes G0-G13`);
  assert.deepEqual(fig.pieces!.map(x=>x.name),POSES_P10[pose].pieces.map(x=>x.name),`P10: the ${pose} figure paints in its table's order`);
  const own=checkOrder(fig.pieces!,r.scale,{shortcut:false});
  assert.ok(own.issues.length===0&&own.samples>0,`G9: the ${pose} pose's order passes over its pieces, every pair sampled, facing ${face} (${JSON.stringify(own.issues)})`);
  const moved=[fig.pieces!.find(x=>x.name==='near_arm')!,...fig.pieces!.filter(x=>x.name!=='near_arm')];
  assert.ok(checkOrder(moved,r.scale).issues.some(i=>i.part==='near_arm'),`G9 planted: the ${pose} figure's near arm painted first fails, facing ${face}`);
 }
 assert.ok(pchipRuns(TORSO_P10,[]).every(run=>slopeTurns(run.samples)<=1),'G13: the torso\'s profile turns once');
 /* P10's twelve props (D5, WS-Ba step 5), each at its frame (spec.ts PROP_FRAME), standing on a disc and sitting on a
    seat, facing either way, with the lift every person shape has: G0-G13 with G10 (e) and G12 (G9 reads the prop after
    the pieces, G10 (a) on its frame's piece, G10 (c) against every other piece, G7 each of its tones against that
    piece); at least 12 units across its shorter side at the default size (G6 (d): its laid-out box, strokes left out,
    which G6 (d)'s mask holds); within the byte and compile ceilings. People share one scale (the integrator's call 4 of
    23 Oct): every one is fitted as the same figure without its prop is, with no shrink pass. The gates measure on the
    screen (G9's core is 1 unit² of layout), so each drawing passes again at LARGE, the largest scale the frame allows
    it: a figure that is only just clean at the default size fails there (the seated briefcase did, by its case). */
 {
  const accentsOf=(prop?:string)=>prop==='medic_cross'?{accents:{hot:'medical'}}:prop==='coin'?{accents:{gold:'money'}}:{};
  const person=(prop:string|undefined,pose:'stand'|'sit',face:'right'|'left',size?:number)=>k2([pose==='stand'?disc:seat,{p:'figure',id:'person',pose,face,on:pose==='stand'?'disc':'seat',...(prop?{prop}:{})}],
   {...accentsOf(prop),motion:{part:'person',verb:'lift'},...(size?{size}:{})});
  /* 112: every figure without a prop fits it with no shrink pass, standing or sitting; a hat that does not fit is
     shrunk to the frame, so it is laid out at its own largest scale, and only G5 (which the size causes) may fail */
  const LARGE=112,shrinkOnly=(i:ShapeIssue)=>i.gate==='G5'&&/needed a shrink pass/.test(i.message);
  const FRAME_PIECE=(pose:'stand'|'sit',prop:Prop)=>POSES_P10[pose].frames[PROP_FRAME[prop]].on;
  const shorter:string[]=[];
  for(const pose of ['stand','sit'] as const){
   const bare=compileReport(person(undefined,pose,'right'));
   for(const prop of PROPS)for(const face of ['right','left'] as const){
    const spec=person(prop,pose,face),r=compileReport(spec),what=`P10: ${prop} ${pose}ing, facing ${face}`,fig=r.plans[1];
    frozen.push({name:what,sha:nodeSha256(canonicalJson(r.art))});
    assert.deepEqual(validateShape(spec),[],`${what}: passes G0-G13`);
    assert.deepEqual([...lineEnds(r.art,r),...crowding(r.art,r)],[],`${what}: passes G10 (e) and G12`);
    assert.equal(fig.prop?.on,FRAME_PIECE(pose,prop),`${what}: rests on its frame's piece (${PROP_FRAME[prop]})`);
    assert.ok(Math.abs(r.scale-bare.scale)<1e-9&&r.passes===0,`${what}: drawn at the scale of the same figure without its prop (${r.scale} against ${bare.scale}, ${r.passes} shrink passes)`);
    const b=r.propBox!,side=Math.min(b[2]-b[0],b[3]-b[1]);
    assert.ok(side>=G6_MARK,`${what}: the prop is ${side.toFixed(2)} units across its shorter side; G6 (d) wants ${G6_MARK}`);
    if(face==='right')shorter.push(`${prop} ${pose} ${side.toFixed(1)}`);
    const c=Math.max(...ART_STATES.map(st=>r.art[st].clean.length)),a=Math.max(...ART_STATES.map(st=>r.art[st].animated.length));
    assert.ok(c<=4000&&a<=4800,`${what}: ${c} B clean and ${a} B animated per state, over 4,000 or 4,800`);
    const t=compileCpu(spec);
    assert.ok(t<=WARM_EACH_MS,`${what}: ${t.toFixed(2)} ms of main-thread CPU to compile (ceiling ${WARM_EACH_MS})`);
    /* the geometry gates, timed in the time block below once every spec has run them, on a fresh copy of the report
       each time (the caches keyed by its solids and art stay warm, as in a gate run) */
    propRuns.push({name:`${prop} ${pose} ${face}`,run:()=>geometryGates(spec,{...r})});readCrowds(`${prop} ${pose} ${face}`,r);
    const big=person(prop,pose,face,LARGE),rb=compileReport(big);
    const atLarge=[...validateShape(big,rb.art),...lineEnds(rb.art,rb),...crowding(rb.art,rb)].filter(i=>!shrinkOnly(i));
    assert.deepEqual(atLarge,[],`${what}: passes G0-G13, G10 (e) and G12 at size ${LARGE} too`);
   }
  }
  for(const pose of ['stand','sit'] as const){
   const bare=compileReport(person(undefined,pose,'right',LARGE));
   assert.equal(bare.passes,0,`P10: a ${pose}ing figure without a prop fits size ${LARGE} with no shrink pass`);
  }
  /* planted: the seated briefcase's case as it was (its top 3.5 under the fist's centre, not 4) is clean against the
     figure at the default size and fails G9 at LARGE, where the forearm's underside hides part of the case's top (the
     handle, left where it is, then starts inside the case: that pair's cycle is not this control's) */
  {
   const raised=(size?:number)=>{
    const spec=person('briefcase','sit','right',size),r=compileReport(spec),q=r.plans[1].prop!;
    q.items=q.items.map(x=>x.name==='case'?{...x,solid:moveSolid(x.solid,[0,0,0.5])}:x);q.solid={k:'group',of:q.items.map(x=>x.solid)};
    return depthOrder(spec,r).issues.filter(i=>/near_arm/.test(i.message));
   };
   assert.deepEqual(raised(),[],'G9: the seated briefcase with its case raised 0.5 is clean against the figure at the default size');
   const out=raised(LARGE);
   assert.ok(out.some(i=>i.gate==='G9'&&/person\.near_arm is in front of person\.prop/.test(i.message)),`G9 planted: the seated briefcase with its case raised 0.5 fails at size ${LARGE} (${JSON.stringify(out)})`);
  }
  console.log(`  P10's props at the default size, shorter side as laid out (G6 (d) wants ${G6_MARK}): ${shorter.join(', ')}`);
  /* without the fit on the bare figure, the toque's figure would be drawn smaller: its still grows by the hat */
  const toque=compileReport(person('toque','stand','right'));
  assert.ok(toque.propFit!>toque.staticFit+5,`one scale: the toque adds ${(toque.propFit!-toque.staticFit).toFixed(1)} to the still, which a fit on the whole drawing would shrink the figure for`);
  /* planted, G10 (a): a hand prop on the head frame (D5's control: the briefcase hangs into the head); and every prop on
     each frame not its own fails G10, by (a) or by (c), except the gavel on the head frame, whose handle then stands on
     the head's top, seated (the frame is a point on its piece's surface), which is right */
  {
   const spec=person('briefcase','stand','right'),out=seatReport(spec,compileReport(spec,{propFrame:'head'})).issues;
   assert.ok(out.some(i=>i.gate==='G10'&&/person's briefcase (sinks [\d.]+ into its host person\.head|floats)/.test(i.message)),`G10 (a) planted: a hand prop on the head frame fails (${JSON.stringify(out.map(i=>i.message))})`);
  }
  for(const prop of PROPS)for(const frame of ['hand','head','torso'] as const){
   if(frame===PROP_FRAME[prop]||(prop==='gavel'&&frame==='head'))continue;
   const spec=person(prop,'stand','right'),out=seatReport(spec,compileReport(spec,{propFrame:frame})).issues;
   assert.ok(out.some(i=>i.gate==='G10'&&i.message.startsWith(`person's ${prop}`)),`G10 planted: ${prop} on the ${frame} frame fails (${JSON.stringify(out.map(i=>i.message))})`);
  }
  /* planted, G9: a prop that is behind the piece it is drawn over (the cross moved 2 back along the view) */
  {
   const spec=person('medic_cross','stand','right'),r=compileReport(spec);
   assert.deepEqual(depthOrder(spec,r).issues,[],'G9: the medic cross is in front of every piece it overlaps');
   r.plans[1].prop!.solid=moveSolid(r.plans[1].prop!.solid,[-2,-2,-2]);
   const out=depthOrder(spec,r).issues;
   assert.ok(out.some(i=>i.gate==='G9'&&/person\.torso is in front of person\.prop/.test(i.message)),`G9 planted: a prop behind its piece fails (${JSON.stringify(out)})`);
  }
  /* planted, G10 (c): a prop that pierces another piece (the briefcase grown into the far leg); a gown with nothing it
     covers (its skirt holds the legs) and nothing it is drawn under (the head and near arm are in front of it) */
  {
   const spec=person('briefcase','stand','right'),r=compileReport(spec),q=r.plans[1].prop!;
   q.solid={k:'group',of:[q.solid,{k:'box',lo:[-1,-3.5,-16],hi:[4,-1.5,-12]}]};
   const out=seatReport(spec,r).issues;
   assert.ok(out.some(i=>i.gate==='G10'&&/person's briefcase and person\.far_leg interpenetrate/.test(i.message)),`G10 (c) planted: a prop that pierces a piece fails (${JSON.stringify(out.map(i=>i.message))})`);
   const g=person('gown','stand','right'),rg=compileReport(g);rg.plans[1].prop!.covers=[];
   assert.ok(seatReport(g,rg).issues.some(i=>/person's gown and person\.(far|near)_leg interpenetrate/.test(i.message)),'G10 (c) planted: a gown that covers nothing pierces the legs');
   const rh=compileReport(g);rh.plans[1].prop!.over=[];
   assert.ok(depthOrder(g,rh).issues.some(i=>/person\.near_arm is in front of person\.prop/.test(i.message)),'G9 planted: a gown with nothing drawn again over it covers the near arm');
  }
  /* the props a pose draws are frozen at p3-B0 (D32): each prop's art for the standing figure facing right, pinned */
  const pins=Object.fromEntries(PROPS.map(p=>[p,artDigest(compileShape(person(p,'stand','right'))).light.clean.slice(0,16)]));
  console.log(`  P10 prop art (light, clean, sha256 prefixes): ${JSON.stringify(pins)}`);
 }
 /* figures standing on one floor (G10 (b) wants every part to reach the lowest solid) */
 const crowd=(n:number)=>k2([{p:'plate',id:'floor',at:[0,0,-26],plane:'uv',profile:{shape:'rect',w:80,h:30},t:2},...Array.from({length:n},(_,i)=>({p:'figure',id:`p${i}`,pose:'stand',on:'floor',at:[25*i-25,0]}))]);
 assert.deepEqual(validateShape(crowd(2)),[],'G1: two figures pass');
 only(validateShape(crowd(3)),'G1','planted: three figures');
 /* onFace (P13 and G10's seating test): the visible face a point lies on, within 0.5 */
 {
  const body=compileReport(KIT_SHAPES[KIT_SHAPE_NAMES.ballot_box]).plans[0],block=compileReport(KIT_SHAPES[KIT_SHAPE_NAMES.gavel]).plans[0],ground=compileReport(KIT_SHAPES[KIT_SHAPE_NAMES.leaf]).plans[0];
  assert.deepEqual([onFace([0,0,12],body),onFace([0,15,0],body),onFace([15,0,0],body),onFace([0,0,12.6],body),onFace([0,0,0],body)],['top','left','right',null,null],'onFace on a block');
  assert.deepEqual([onFace([0,0,-8.4],block),onFace([0,14.5,-8],block),onFace([0,0,-19],ground),onFace([17,0,-19],ground)],['top','top','top',null],'onFace on a cylinder\'s cap and a plate\'s');
 }
 /* the sidecar schema (lib/shapes/meta.ts) */
 {
  const meta={name:'syringe',object:'a syringe',useWhen:'an injection or a vaccine dose',distinguish:'a barrel and a plunger, not a pen',domains:['health'],fallbackIcon:'concept_card',kind:'service'};
  assert.deepEqual(parseShapeMeta(meta).issues,[],'a sidecar parses');
  for(const [what,bad] of [['an unknown domain',{...meta,domains:['cooking']}],['a domain twice',{...meta,domains:['health','health']}],['an unknown icon',{...meta,fallbackIcon:'syringe'}],
   ['an extra field',{...meta,synonyms:['jab']}],['role words on a shape that is not a person',{...meta,roles:['nurse']}],['a regexp that does not compile',{...meta,requires:'(vaccin'}]] as const)
   assert.ok(parseShapeMeta(bad).issues.length>0,`a sidecar with ${what} is refused`);
 }
 ok();
}

// ---- G10 seated and G12 line ends (WS-Ba; D31, 3.16). validateShape gates G10 (a)-(d) and (f)-(i) on kit 2, with the
// shape's intended floats; G10 (e) and G12 read the compiled SVG (scripts/lib/screen-gates.ts) and are gated here on
// every kit-2 registry id. Each item's planted control fails in this run and its clean control passes; the six P2
// shapes are reported, not gated; kit 2's bands, tubes and details are run through all of it.
{
 const k2=(parts:object[],extra:object={})=>({kit:2,label:'G10 control',family:'blue',parts,...extra}) as unknown as ShapeSpec;
 const has=(issues:ShapeIssue[],gate:ShapeIssue['gate'],re:RegExp,what:string)=>
  assert.ok(issues.some(i=>i.gate===gate&&re.test(i.message)),`${what}: refused by ${gate} (${re}), not ${issues.map(i=>`${i.gate} ${i.message}`).join('; ')||'passed'}`);
 const clean=(s:ShapeSpec,what:string,floats?:Float[])=>{
  const r=compileReport(s),all=[...validateShape(s,undefined,{floats}),...lineEnds(r.art,r),...crowding(r.art,r)];
  assert.deepEqual(all,[],`${what}: passes G0-G13 with G10 (e) and G12 (${all.map(i=>`${i.gate} ${i.message}`).join('; ')})`);
  return r;
 };
 /* (a)-(d), (f)-(i): base's top face is at w = -14 */
 const base={p:'box',id:'base',at:[-20,-20,-24],size:[40,40,10]},lid=(dw:number)=>({p:'box',id:'lid',on:'base',at:[-8,-8,-14+dw],size:[16,16,8]});
 const ground={p:'plate',id:'ground',at:[0,0,-26],plane:'uv',profile:{shape:'rect',w:44,h:44},t:3};
 const drum={p:'cyl',id:'drum',on:'ground',from:[-16,0,-15],to:[16,0,-15],r:8},onDrum=(w:number)=>({p:'tube',on:'drum',path:[[0,0,w],[0,0,6],[0,12,6],[0,12,-23]],gauge:4});
 const plate=(w:number)=>({p:'plate',on:'base',at:[0,0,w],plane:'uv',profile:{shape:'rect',w:10,h:4},t:2,role:'mark',tone:'mark'});
 const cloud=k2([base,{p:'union',id:'cloud',of:[{p:'convex',at:[-4,0,10],radii:[6,6,6]},{p:'convex',at:[5,0,10],radii:[6,6,6]}]}]);
 clean(k2([base,lid(0)]),'G10: a box seated on its host');
 clean(k2([base,plate(-14)]),'G10: a mark on its host\'s face');
 clean(k2([ground,drum,onDrum(-7)]),'G10 (d): a tube ending on the top line of a drum (the end at z = R; its rim\'s sides stand about a²/2R off the curve, within the seat tolerance)');
 clean(k2([base,lid(0)],{motion:{part:'lid',verb:'lift'}}),'G10 (i): a plain lift of a seated part, with no float');
 clean(k2([base,{p:'box',id:'key',on:'base',at:[-4,-4,-14],size:[8,8,6]}],{motion:{part:'key',verb:'press'}}),'G10 (i): a press into its own host');
 for(const [what,spec,re] of [
  ['(a) a floating box',k2([base,lid(3)]),/lid floats [\d.]+ off its host base/],
  ['(a) a sunk box',k2([base,lid(-3)]),/lid sinks [\d.]+ into its host base/],
  ['(a) a mark off its host face',k2([base,plate(-11)]),/floats [\d.]+ off its host base/],
  ['(b) a sitting figure on nothing',k2([{p:'plate',id:'disc',at:[0,0,-26],plane:'uv',profile:{shape:'stadium',w:30,h:30},t:2},{p:'figure',id:'person',pose:'sit',on:'disc'}]),/person sits on nothing/],
  ['(b) a detail that touches no solid',k2([base,{p:'box',id:'bit',role:'detail',at:[-2,-2,-10],size:[4,4,4]}]),/the detail bit touches no solid/],
  ['(c) two solids that interpenetrate',k2([base,{p:'box',id:'a',on:'base',at:[-10,-4,-14],size:[10,8,8]},{p:'box',id:'b',on:'base',at:[-2,-4,-14],size:[10,8,8]}]),/a and b interpenetrate/],
  ['(d) a tube with a loose end',k2([base,{p:'tube',id:'pipe',path:[[0,0,-14],[0,0,6]],gauge:6}]),/the end of the tube pipe is loose/],
  ['(d) a tube end sunk into a block',k2([base,{p:'tube',id:'pipe',path:[[0,0,-16],[0,0,4],[14,0,4],[14,0,-14]],gauge:4}]),/the start of the tube pipe sinks [\d.]+ into base; it ends seated on the surface, never sunk/],
  ['(d) a tube end sunk into a round host (call 5)',k2([ground,drum,{...onDrum(-8.5),id:'pipe'}]),/the start of the tube pipe sinks [\d.]+ into drum/],
  ['(d) a tilted tube end',k2([base,{p:'tube',id:'pipe',path:[[-12,0,-14],[0,0,4],[16,0,4],[16,0,-14]],gauge:4}]),/the start of the tube pipe does not sit flush on base/],
  ['(f) a tube that goes on through the block it starts on (a seat is exempt only near its end)',k2([base,{p:'box',id:'block',on:'base',at:[-6,-6,-14],size:[12,12,10]},{p:'tube',id:'pipe',path:[[0,0,-4],[0,0,-14]],gauge:4}]),/the tube pipe passes through block/],
  ['(f) a tube through a box',k2([base,{p:'box',id:'block',at:[-6,-6,-14],size:[12,12,12]},{p:'tube',id:'pipe',path:[[-14,0,-14],[-14,0,-6],[14,0,-6],[14,0,-14]],gauge:4}]),/the tube pipe passes through block/],
  ['(g) a close U-bend',k2([base,{p:'tube',id:'pipe',path:[[-3,0,-14],[-3,0,6],[3,0,6],[3,0,-14]],gauge:6}]),/the tube pipe pinches/],
  ['(g) a fold: up, then toward the eye',k2([base,{p:'tube',id:'pipe',path:[[0,0,-14],[0,0,2],[6,6,2],[6,6,-14]],gauge:4}]),/the tube pipe folds on the screen/],
  ['(i) a press that sinks into a non-host solid',k2([base,{p:'plate',id:'pad',on:'base',at:[0,0,-14],plane:'uv',profile:{shape:'rect',w:20,h:20},t:2},{p:'box',id:'key',on:'pad',at:[-4,-4,-12],size:[8,8,6]}],{motion:{part:'key',verb:'press',amount:4}}),/at the press's extreme \(-4 along w\), base and key interpenetrate/],
  ['(i) a lift that clips a neighbour',k2([base,lid(0),{p:'box',id:'post',at:[12,-4,-14],size:[6,8,11]},{p:'box',id:'bar',at:[-12,-4,-3],size:[30,8,6]}],{motion:{part:'lid',verb:'lift'}}),/at the lift's extreme \(\+4 along w\), lid and bar interpenetrate/],
  ['(b) a floating cloud with no float',cloud,/cloud does not reach base/],
  ['(b) a detail that rests only on another detail (each touches a solid, D32)',k2([base,{p:'box',id:'knob',role:'detail',on:'base',at:[-3,-3,-14],size:[6,6,3]},
   {p:'convex',id:'cap',role:'detail',on:'knob',at:[0,0,-9],radii:[2,2,2]}]),/the detail cap touches no solid/],
  ['(c) a detail sunk into a solid',k2([base,{p:'box',id:'knob',role:'detail',at:[-3,-3,-17],size:[6,6,5]}]),/base and knob interpenetrate/],
 ] as const)has(validateShape(spec as ShapeSpec),'G10',re,`G10 planted: ${what}`);
 /* the tilted end fails (d) alone, by a clear margin: its first leg leans 34 degrees off the face's normal, so its rim
    runs about 0.9 into and off the face (a leg leaning 18 degrees failed by 0.01, and on (g) as well) */
 {
  const tilted=validateShape(k2([base,{p:'tube',id:'pipe',path:[[-12,0,-14],[0,0,4],[16,0,4],[16,0,-14]],gauge:4}]));
  const rim=tilted.length===1?/its rim runs (-?[\d.]+) to (-?[\d.]+)/.exec(tilted[0].message):null;
  assert.ok(rim&&-Number(rim[1])>G10.seat+0.25&&Number(rim[2])>G10.seat+0.25,`G10 planted: the tilted end fails (d) alone, by more than 0.25 (${tilted.map(i=>i.message).join('; ')})`);
 }
 /* (d) reads an end's direction from the nearest point of the run that is not the end, and fails closed: a run that
    repeats its end point (doctored here; the compiler never draws one) is still measured, and one with no length is
    refused, never read as seated */
 {
  const loose=k2([base,{p:'tube',id:'pipe',path:[[0,0,-14],[0,0,6]],gauge:6}]),r=compileReport(loose);
  const doctor=(f:(l:CompileReport['plans'][number]['tube'] &{})=>[number,number,number][])=>({...r,plans:r.plans.map(p=>p.tube?{...p,tube:{...p.tube,line:f(p.tube)}}:p)});
  const twice=seatReport(loose,doctor(t=>[...t.line,t.line[t.line.length-1]])).issues;
  assert.deepEqual(twice,seatReport(loose,r).issues,'G10 (d) planted: a run that repeats its end point is measured as the run is');
  has(twice,'G10',/the end of the tube pipe is loose/,'G10 (d) planted: the loose end of a run that repeats its end point');
  const none=seatReport(loose,doctor(t=>[t.line[0],t.line[0]])).issues;
  has(none,'G10',/the start of the tube pipe cannot be measured/,'G10 (d) planted: a run of no length');
 }
 /* call 5 of 21 Oct: a kit-2 tube ends seated on its host's surface, flush within G10's tolerance, its rim on a round
    host at sqrt(R² − a²) (a, the tube's world radius) with its disc inside, never sunk; G9 has no exemption. P13
    draws such an end flat (face.ts's onOrIn), its disc never whole, so the band closes on the seam. Each control is
    gauge 6 with its end at the 0.5-grid point nearest sqrt(R² − a²) along its leg (asserted from the report's own a),
    on a drum, a post, a ball, two balls, a mug's lathe and, off the axes, a bond between two balls; each passes G0-G13
    with G10 (e) and G12. Drawn with a round cap instead (doctored), the same seat is refused by G9 */
 {
  const floor={p:'plate',id:'ground',at:[0,0,-30],plane:'uv',profile:{shape:'rect',w:60,h:60},t:3};
  const ball=(id:string,at:number[],r:number)=>({p:'convex',id,at,radii:[r,r,r]});
  const D=[1,0,1],S2=Math.SQRT2;
  const seats:[string,ShapeSpec,{R:number;d:number;step:number}[]][]=[
   ['a handle on a drum\'s top, both ends 7.5 above its axis (R 8)',k2([floor,{p:'cyl',id:'drum',on:'ground',from:[-20,0,-19],to:[20,0,-19],r:8},
    {p:'tube',id:'pipe',on:'drum',path:[[-12,0,-11.5],[-12,0,4],[12,0,4],[12,0,-11.5]],gauge:6}]),[{R:8,d:7.5,step:0.5},{R:8,d:7.5,step:0.5}]],
   ['a pipe into a post\'s side, 7.5 from its axis (R 8)',k2([floor,{p:'cyl',id:'post',on:'ground',from:[0,0,-27],to:[0,0,8],r:8},
    {p:'tube',id:'pipe',on:'post',path:[[7.5,0,-4],[22,0,-4],[22,0,-27]],gauge:6}]),[{R:8,d:7.5,step:0.5}]],
   ['a pipe down onto a ball, 7.5 above its centre (R 8)',k2([floor,{...ball('ball',[0,0,-19],8),on:'ground'},
    {p:'tube',id:'pipe',on:'ball',path:[[0,0,-11.5],[0,0,4],[0,24,4],[0,24,-27]],gauge:6}]),[{R:8,d:7.5,step:0.5}]],
   ['a bond between two balls, 7.5 from each centre (R 8)',k2([floor,{...ball('a',[0,0,-19],8),on:'ground'},{p:'tube',id:'pipe',path:[[0,0,-11.5],[0,0,8.5]],gauge:6},ball('b',[0,0,16],8)]),
    [{R:8,d:7.5,step:0.5},{R:8,d:7.5,step:0.5}]],
   ['a mug\'s handle, both ends 9.5 from its axis (r 10)',k2([floor,{p:'lathe',id:'mug',on:'ground',at:[0,0,-27],profile:[[9,0],[10,2],[10,34]],corners:[1]},
    {p:'tube',id:'pipe',on:'mug',path:[[9.5,0,3],[24,0,3],[24,0,-19],[9.5,0,-19]],gauge:6}]),[{R:10,d:9.5,step:0.5},{R:10,d:9.5,step:0.5}]],
   ['a bond off the axes, along (1, 0, 1), between two balls (R 8 and 6)',k2([floor,{...ball('a',[0,-6,-19],8),on:'ground'},
    {p:'tube',id:'pipe',path:[[5.5*D[0],-6,-19+5.5*D[2]],[20-4*D[0],-6,1-4*D[2]]],gauge:6},ball('b',[20,-6,1],6)]),[{R:8,d:5.5*S2,step:S2/2},{R:6,d:4*S2,step:S2/2}]],
  ];
  for(const [what,spec,ends] of seats){
   const r=clean(spec,`G10 (d), call 5: ${what}`),t=r.plans.find(p=>p.name==='pipe')!,a=t.tube!.r;
   for(const e of ends){const at=Math.sqrt(e.R*e.R-a*a);assert.ok(Math.abs(e.d-at)<=e.step/2+1e-9,`call 5: ${what}: the end is at ${e.d.toFixed(2)}, the 0.5-grid point nearest sqrt(R² − a²) = ${at.toFixed(2)} (a ${a.toFixed(2)})`);}
   assert.deepEqual(t.tube!.flat,[true,true],`P13: ${what}: both ends are drawn flat`);
   assert.equal(r.owners.filter(o=>o===t.index).length,1,`P13: ${what}: the tube is its band alone (no end disc drawn whole)`);
  }
  /* G9 stays strict: with a round cap at its seated end, painted over the ball, the third seat is refused */
  const [,spec]=seats[2],r=compileReport(spec),pipe=r.plans.find(p=>p.name==='pipe')!;
  const rods=(pipe.solid as {k:'group';of:{k:'rod';round:[boolean,boolean]}[]}).of;
  const capped={...pipe,solid:{k:'group' as const,of:rods.map((x,k)=>k===0?{...x,round:[true,x.round[1]] as [boolean,boolean]}:x)}} as typeof pipe;
  const order=depthOrder(spec,{...r,plans:r.plans.map(p=>p===pipe?capped:p)}).issues;
  assert.ok(order.some(i=>i.gate==='G9'&&/ball/.test(i.message)),`G9 planted: a round cap over a round host is refused (${order.map(i=>i.message).join('; ')||'passed'})`);
 }
 /* P13's chunks as written must survive the rounding of the bends: here the corner that takes the run behind the block
    is rounded off in front of it, so the tube is refused (it does not compile), not drawn in the wrong order */
 {
  const cut=k2([ground,{p:'box',id:'blk',on:'ground',at:[-3,-13.5,-23],size:[10,13,6]},{p:'tube',id:'t',path:[[16,2,-23],[-9,2,-23],[-9,2,4]],gauge:8,behind:'blk'}]);
  const refused=validateShape(cut);
  assert.ok(refused.length===1&&/does not compile: The tube t crosses blk's middle 0 times once its bends are rounded, but 2 times as written/.test(refused[0].message),`P13 planted: a bend whose rounding loses the crossings is refused (${JSON.stringify(refused)})`);
  assert.throws(()=>compileShape(cut),ShapeError,'P13 planted: it does not compile');
 }
 /* (h) apart from (g): a bridge over the base whose top leg runs on the diagonal (3, 1, 0), so its bends turn in planes
    seen nearly edge-on. Both ends stand flat on the base and both fillets are P13's full 2 gauges, so no (g) item
    fires (no fold, no pinch, no short fillet), but on the screen the band turns tighter than its half-width */
 {
  const tight=validateShape(k2([base,{p:'tube',id:'pipe',path:[[-12,-4,-14],[-12,-4,2],[12,4,2],[12,4,-14]],gauge:6}]));
  has(tight,'G10',/the tube pipe turns on a screen radius of [\d.]+, under its half-width 3/,'G10 planted: (h) a turn tighter than the half-width');
  assert.ok(tight.every(i=>/turns on a screen radius/.test(i.message)),`G10 (h) is caught on its own, not as (g) or anything else: ${tight.map(i=>i.message).join('; ')}`);
 }
 /* (g)'s fillets: P13 rounds every bend at 2 gauges (D32: at least 2) and shrinks a fillet only where a leg is too
    short for it; such a bend is refused, named. A U-bend 8 across at gauge 4 has room for 1.77 gauges at each bend
    (and no fold, pinch or tight screen turn); 10 across has room for the full 2 */
 {
  const u=(w:number)=>k2([base,{p:'tube',id:'pipe',path:[[-w/2,0,-14],[-w/2,0,-2],[w/2,0,-2],[w/2,0,-14]],gauge:4}]);
  const short=validateShape(u(8));
  for(const x of [-4,4])has(short,'G10',new RegExp(`\\(g\\) the tube pipe's bend at \\(${x}, 0, -2\\) is rounded at 1\\.77 gauges, under the 2 P13 draws`),`G10 planted: (g) a bend with no room for its fillet, at u ${x}`);
  assert.equal(short.length,2,`G10 (g)'s fillet rule alone refuses the short U-bend: ${short.map(i=>i.message).join('; ')}`);
  clean(u(10),'G10 (g): a U-bend 10 across has room for its fillets');
 }
 /* intended floats: a rest entry exempts that part at rest; an extreme entry alone does not */
 {
  const rest:Float={part:'cloud',pose:'rest',reason:'a cloud drifts above the ground'};
  clean(cloud,'G10: a floating cloud with a rest float',[rest]);
  has(validateShape(cloud,undefined,{floats:[{...rest,pose:'extreme'}]}),'G10',/cloud does not reach base/,'G10 planted: an extreme float does not exempt the rest pose');
  assert.deepEqual(seatReport(cloud,compileReport(cloud),[rest]).floats,[rest],'G10 reports the floats it used');
  /* a float exempts something only when taking it away brings an issue back: one on a seated part, or on the lowest
     solid, exempts nothing, so the floats file's stale check refuses it */
  const seatedLid=k2([base,lid(0)]),r=compileReport(seatedLid);
  for(const part of ['lid','base'])assert.deepEqual(seatReport(seatedLid,r,[{part,pose:'rest',reason:'planted: exempts nothing'}]).floats,[],`G10 planted: a rest float on ${part}, which needs none, is reported as exempting nothing`);
 }
 /* the floats file (assets/shapes/floats.json): its schema, with a planted entry for each rule; and the switch that
    refuses a missing file once build-shapes knows it (planted: known and missing is refused; known and present, and
    not yet known and missing, as today, pass) */
 assert.deepEqual(floatsIssues(FLOATS),[],`${FLOATS_FILE} reads`);
 assert.ok(floatsRequired(true,false)!==null&&floatsRequired(true,true)===null&&floatsRequired(false,false)===null,'the floats switch: a missing file is refused once build-shapes skips it');
 const okFloat={part:'drop',pose:'rest',reason:'a falling drop leaves the cloud'};
 assert.deepEqual(floatsIssues({cs_0123456789ab:[okFloat]}),[],'a floats entry reads');
 for(const [what,bad] of [['a list for a file',[]],['a key that is not a cs_ id',{drop:[okFloat]}],['an empty list',{cs_0123456789ab:[]}],['a pose outside rest and extreme',{cs_0123456789ab:[{...okFloat,pose:'always'}]}],
  ['no reason',{cs_0123456789ab:[{...okFloat,reason:' '}]}],['an extra field',{cs_0123456789ab:[{...okFloat,owner:'x'}]}],['no part',{cs_0123456789ab:[{pose:'rest',reason:okFloat.reason}]}],['one part and pose twice',{cs_0123456789ab:[okFloat,okFloat]}]] as const)
  assert.ok(floatsIssues(bad).length>0,`the floats schema refuses ${what}`);
 const floatRows:string[]=[];
 for(const [id,list] of Object.entries(FLOATS) as [CsId,Float[]][]){
  if(!Object.hasOwn(KIT_SHAPES,id)){floatRows.push(`${id} (not registered: a draft) ${list.map(f=>`${f.part} at ${f.pose}`).join(', ')}`);continue;}
  const s=KIT_SHAPES[id],r=compileReport(s),names=new Set(r.plans.map(p=>p.name));
  for(const f of list)assert.ok(names.has(f.part),`${FLOATS_FILE}: ${nameOf(id)} has no part ${f.part}`);
  const used=seatReport(s,r,list).floats;
  for(const f of list)assert.ok(used.includes(f),`${FLOATS_FILE}: ${nameOf(id)}'s float ${f.part} at ${f.pose} exempts nothing (stale)`);
  floatRows.push(...list.map(f=>`${nameOf(id)} ${f.part} at ${f.pose}: ${f.reason}`));
 }
 console.log(`  G10 floats (${existsSync(FLOATS_FILE)?FLOATS_FILE:`${FLOATS_FILE} is not in the tree yet: none`}; a missing file is ${FLOATS_KNOWN?'refused':'allowed until build-shapes skips it'}): ${floatRows.length?floatRows.join('; '):'none listed'}`);

 /* G12 and G10 (e) */
 const post=(kit:1|2)=>({kit,label:'Band control',family:'teal',parts:[ground,{p:'cyl',id:'post',...(kit===2?{on:'ground'}:{}),from:[0,0,-23],to:[0,0,10],r:8},
  {p:'ring',id:'band',on:'post',at:[0,0,0],axis:'w',...(kit===2?{r:8,band:'flush'}:{r:8.5})}]}) as unknown as ShapeSpec;
 const banded=clean(post(2),'G12: a kit-2 flush band (P12) lands both ends on its host\'s outline');
 {
  const r=compileReport(post(1)),ends=lineEnds(r.art,r);
  assert.ok(ends.length===12&&ends.every(i=>i.gate==='G12'&&i.part==='band'),`G12 planted: a kit-1 band, whose ends pass its host's silhouette, fails at both ends in all 6 states (${ends.length})`);
 }
 const inject=(art:IconArt,svg:string):IconArt=>Object.fromEntries(ART_STATES.map(st=>[st,{...art[st],clean:art[st].clean.replace(/<\/g>$/,`${svg}</g>`)}])) as unknown as IconArt;
 {
  const arc=lineEnds(inject(banded.art,'<path d="M-40 -40A12 12 0 0 1 -20 -40" fill="none" stroke="#123456" stroke-width="1.7"/>'),null);
  assert.ok(arc.length===12&&arc.every(i=>i.gate==='G12'&&/lands on nothing/.test(i.message)),`G12 planted: an open arc ending in mid-air fails at both ends in all 6 states (${arc.length})`);
  for(const [what,svg,re] of [['an unknown path command','<path d="M0 0X5 5" fill="none" stroke="#000" stroke-width="1.7"/>',/Unknown path command X/],
   ['an unmodelled element','<image href="a.png" width="4" height="4"/>',/<image> is not modelled/],['a transform','<path d="M0 0L5 5" transform="scale(2)" stroke="#000"/>',/transform> is not modelled/]] as const){
   assert.throws(()=>lineEnds(inject(banded.art,svg),null),re,`G12 planted: ${what} throws`);
   assert.throws(()=>crowding(inject(banded.art,svg),banded),re,`G10 (e) planted: ${what} throws`);
  }
  /* running on into another line counts only where nothing painted between the two covers the joint: a line that
     starts on a face, where the line it meets ends hidden under that face, starts in mid-air as seen */
  const at=(svg:string)=>lineEnds(inject(banded.art,svg),null).filter(i=>i.state==='light').map(i=>/at \(([^)]*)\)/.exec(i.message)![1]);
  const a='<path d="M40 60L50 60" fill="none" stroke="#123456" stroke-width="1.7"/>',b='<path d="M50 60L52 62" fill="none" stroke="#123456" stroke-width="1.7"/>';
  assert.ok(!at(a+b).includes('50.0, 60.0'),'G12: two lines that meet at their ends run on');
  assert.ok(at(a+'<path d="M48 55L54 55L54 65L48 65Z" fill="#eeeeee" stroke="#123456" stroke-width="1.7"/>'+b).includes('50.0, 60.0'),
   'G12 planted: a line that runs on into another whose end is hidden under a face painted between them lands on nothing');
  /* a call that leaves the report out (as a one-argument lineEnds would) is refused, not read as art alone */
  const missing=undefined as unknown as CompileReport;
  assert.throws(()=>lineEnds(banded.art,missing),/read the compile report/,'G12 planted: a call with no compile report throws');
  assert.throws(()=>crowding(banded.art,missing),/read the compile report/,'G10 (e) planted: a call with no compile report throws');
 }
 {
  const pair=(gap:number)=>k2([base,{p:'box',id:'a',on:'base',at:[-12,-4,-14],size:[8,8,8]},{p:'box',id:'b',on:'base',at:[-4+gap,-4,-14],size:[8,8,8]}]);
  const near=compileReport(pair(1)),crowds=crowding(near.art,near);
  assert.ok(crowds.length>0&&crowds.every(i=>i.gate==='G10'&&/^\(e\)/.test(i.message)&&(i.part==='a'||i.part==='b')),`G10 (e) planted: a near-tangent pair fails (${crowds.length})`);
  assert.deepEqual(validateShape(pair(1)),[],'G10 (e) is the screen gates\' alone: the near pair passes validateShape');
  clean(pair(0),'G10 (e): a pair in contact passes');
  clean(pair(8),'G10 (e): a pair 2.7 or more apart on the screen passes');
 }

 /* kit 2's P12 bands, P13 tubes and details, each through G0-G13 with G10 (e) and G12 (D32); bytes per state within
    4,000 clean and 4,800 animated, and compile time within today's ceiling */
 const disc={p:'plate',id:'ground',at:[0,0,-26],plane:'uv',profile:{shape:'stadium',w:40,h:40},t:3};
 const examples:[string,ShapeSpec][]=[
  ['P12 two flush bands',k2([disc,{p:'cyl',id:'post',on:'ground',from:[0,0,-23],to:[0,0,10],r:8},{p:'ring',on:'post',at:[0,0,0],axis:'w',r:8,band:'flush'},{p:'ring',on:'post',at:[0,0,5],axis:'w',r:8,band:'flush'}])],
  ['P12 a flush band on a lying cylinder',k2([ground,{p:'cyl',id:'pipe',on:'ground',from:[0,-20,-15],to:[0,20,-15],r:8},{p:'ring',on:'pipe',at:[0,-6,-15],axis:'v',r:8,band:'flush'}])],
  ['P12 a collar',k2([disc,{p:'cyl',id:'post',on:'ground',from:[0,0,-23],to:[0,0,10],r:8},{p:'ring',id:'collar',on:'post',at:[0,0,-4],axis:'w',r:8,band:'collar'}])],
  ['P12 a collar written after a crate in front of it (G9 reads the collar where its host draws it)',k2([disc,{p:'cyl',id:'post',on:'ground',from:[0,0,-23],to:[0,0,10],r:6},
   {p:'box',id:'crate',on:'ground',at:[6,6,-23],size:[10,10,22]},{p:'ring',id:'collar',on:'post',at:[0,0,-6],axis:'w',r:6,band:'collar'}])],
  ['P12 a collar on a lying pipe',k2([ground,{p:'box',id:'saddle',on:'ground',at:[-15,-4,-23],size:[6,8,6]},{p:'box',id:'saddle2',on:'ground',at:[9,-4,-23],size:[6,8,6]},
   {p:'cyl',id:'pipe',on:'saddle',from:[-20,0,-9],to:[20,0,-9],r:8},{p:'ring',id:'collar',on:'pipe',at:[2,0,-9],axis:'u',r:8,band:'collar',w:4}])],
  ['P13 a pipe from a tank\'s face to the ground (flat ends)',k2([ground,{p:'box',id:'tank',on:'ground',at:[-14,-8,-23],size:[10,16,20]},{p:'tube',id:'pipe',path:[[-4,0,-10],[10,0,-10],[10,0,-23]],gauge:6}])],
  ['P13 a strap drawn behind a board',k2([disc,{p:'plate',id:'board',on:'ground',at:[0,0,-23],plane:'vw',profile:{shape:'arch',w:16,h:18},t:2},{p:'tube',id:'strap',path:[[-8,0,-23],[-8,0,1],[10,0,1],[10,0,-23]],gauge:4,behind:'board'}])],
  ['P13 a tube seated on a drum',k2([ground,drum,{...onDrum(-7),id:'pipe'}])],
  ['P13 a mug\'s handle seated on its side (both ends flat, call 5)',k2([{p:'plate',id:'ground',at:[0,0,-30],plane:'uv',profile:{shape:'rect',w:60,h:60},t:3},
   {p:'lathe',id:'mug',on:'ground',at:[0,0,-27],profile:[[9,0],[10,2],[10,34]],corners:[1]},{p:'tube',id:'pipe',on:'mug',path:[[9.5,0,3],[24,0,3],[24,0,-19],[9.5,0,-19]],gauge:6}])],
  ['P13 a hoop drawn behind a post (two chunks cut at both ends)',k2([ground,{p:'cyl',id:'post',on:'ground',from:[0,0,-23],to:[0,0,5],r:4},
   {p:'tube',id:'hoop',path:[[12,6,-23],[12,6,-9],[-8,6,-9],[-8,-6,-9],[12,-6,-9],[12,-6,-23]],gauge:4,behind:'post'}])],
  ['P13 a strap with a point on the board\'s middle depth, between its back and front (cut there)',k2([disc,{p:'plate',id:'board',on:'ground',at:[0,0,-23],plane:'vw',profile:{shape:'arch',w:16,h:18},t:2},
   {p:'tube',id:'strap',path:[[-8,0,-23],[-8,0,-5],[-8,0,1],[10,0,1],[10,0,-23]],gauge:4,behind:'board'}])],
  ['P13 a pipe wholly behind a tank, from its back face, starting on the depth it is cut at',k2([ground,{p:'box',id:'tank',on:'ground',at:[-4,-8,-23],size:[10,16,16]},
   {p:'tube',id:'pipe',path:[[-4,5,-15],[-14,5,-15],[-14,5,-23]],gauge:4,behind:'tank'}])],
  ['a detail on its body',k2([ground,{p:'box',id:'body',on:'ground',at:[-12,-12,-23],size:[24,24,16]},{p:'box',id:'knob',role:'detail',on:'body',at:[-3,-3,-7],size:[6,6,3]}])],
  ['a table on four detail legs (the limit of four, each under a fifth of the span)',k2([ground,...[[-11,-7],[11,-7],[-11,7],[11,7]].map(([x,y],k)=>({p:'cyl',id:`leg${k}`,role:'detail',on:'ground',from:[x,y,-23],to:[x,y,-15],r:2.5})),
   {p:'box',id:'top',at:[-14,-10,-15],size:[28,20,6]}])],
  ['a chest on four detail ball feet',k2([ground,...[[-9,-9],[9,-9],[-9,9],[9,9]].map(([x,y],k)=>({p:'convex',id:`foot${k}`,role:'detail',on:'ground',at:[x,y,-20.5],radii:[2.5,2.5,2.5]})),
   {p:'box',id:'chest',at:[-12,-12,-18],size:[24,24,14]}])],
 ];
 const bytes:string[]=[];
 for(const [what,spec] of examples){
  const r=clean(spec,what),plan=(name:string)=>r.plans.find(p=>p.name===name)!;
  if(!what.startsWith('P14'))frozen.push({name:what,sha:nodeSha256(canonicalJson(r.art))});
  const c=Math.max(...ART_STATES.map(st=>r.art[st].clean.length)),a=Math.max(...ART_STATES.map(st=>r.art[st].animated.length));
  assert.ok(c<=4000&&a<=4800,`${what}: ${c} B clean and ${a} B animated per state, over 4,000 or 4,800`);
  const t=compileCpu(spec);
  assert.ok(t<=WARM_EACH_MS,`${what}: ${t.toFixed(2)} ms of main-thread CPU to compile (ceiling ${WARM_EACH_MS})`);
  /* the geometry gates, timed in the time block below (as the props are) */
  exampleRuns.push({name:what.replace(/ \(.*$/,''),run:()=>geometryGates(spec,{...r})});readCrowds(what.replace(/ \(.*$/,''),r);
  bytes.push(`${what} ${c}/${a} B, ${t.toFixed(2)} ms`);
  if(/flat ends/.test(what))assert.deepEqual(plan('pipe').tube?.flat,[true,true],'P13: both ends of the pipe sit on u, v or w faces, so both are flat');
  if(/both ends flat/.test(what))assert.deepEqual(plan('pipe').tube?.flat,[true,true],'P13: both ends of the handle are seated on the mug\'s round side, so both are flat');
  /* a run is never cut into a chunk of no length, and never holds a point twice (a cut on a point of the run is made
     there, with nothing put in) */
  for(const p of r.plans){
   for(const x of p.chunks??[])assert.ok(x.solid.k==='group'&&x.solid.of.length>0,`P13: ${what}: every chunk of ${p.name} has a length`);
   const l=p.tube?.line??[];assert.ok(l.every((q,k)=>!k||Math.hypot(q[0]-l[k-1][0],q[1]-l[k-1][1],q[2]-l[k-1][2])>1e-9),`P13: ${what}: the run of ${p.name} holds no point twice`);
  }
  if(/wholly behind/.test(what)){
   /* its start is on the tank's middle depth, the next point behind it: one chunk, painted before the tank, which G9
      reads where it is painted (it passed above) */
   assert.deepEqual(plan('pipe').chunks?.map(x=>x.before),[plan('tank').index],'P13: a tube wholly behind its part is one chunk, painted just before it');
  }
  if(/strap/.test(what))assert.ok((plan('strap').chunks?.length??0)>1&&plan('strap').chunks!.some(x=>x.before===plan('board').index),'P13: the strap is drawn in chunks, its back chunk just before the board');
  if(/hoop/.test(what)){
   /* each cut runs on unstroked: the end chunks are open paths, and each middle chunk is a fill with its sides
      stroked apart (G12 passes above, so every side runs on into the next) */
   const H=plan('hoop').index,X=plan('post').index;
   assert.deepEqual(plan('hoop').chunks?.map(x=>x.before),[H,X,H,X],'P13: the hoop is four chunks, two of them behind the post');
   const mine=[...r.art.light.clean.matchAll(/<(path|ellipse|circle|rect|line|polyline|polygon)\b([^>]*)>/g)].filter((_,k)=>r.owners[k]===H).map(m=>({
    d:/\bd="([^"]*)"/.exec(m[2])?.[1]??'',fill:/\bfill="([^"]*)"/.exec(m[2])?.[1],stroked:/\bstroke=/.test(m[2])}));
   assert.ok(mine.filter(m=>m.fill!=='none'&&!m.stroked).length===2&&mine.filter(m=>m.fill==='none').length>=2,`P13: the hoop's two middle chunks are filled alone, their sides stroked apart (${mine.length} elements)`);
   /* its ends stand on the ground facing away from the eye, so it draws no end disc: its filled and stroked paths are
      its two end chunks */
   const ends=mine.filter(m=>m.fill!=='none'&&m.stroked);
   assert.ok(ends.length===2&&ends.every(m=>!/Z/.test(m.d)),'P13: the hoop\'s end chunks are open paths, so no cut is stroked');
  }
  if(/collar/.test(what)){
   const ring=spec.parts.find(p=>p.id==='collar') as unknown as {on:string},host=spec.parts.find(p=>p.id===ring.on) as unknown as {r:number};
   assert.equal((plan('collar').solid as {r:number}).r-host.r,1.5,'P12: a collar stands 1.5 off its host');
  }
 }
 console.log(`  kit 2 through G0-G13, G10 (e) and G12 (bytes clean/animated, the larger state; warm compile): ${bytes.join('; ')}`);

 /* every kit-2 registry id gated on G10 (e) and G12 (its G10 (a)-(i) is in validateShape, with its floats); the six P2
    shapes reported */
 const rows:string[]=[];
 for(const id of ids){
  const s=KIT_SHAPES[id],r=compileReport(s),ends=lineEnds(r.art,r),crowds=crowding(r.art,r);readCrowds(nameOf(id),r);
  if(s.kit===2){assert.deepEqual([...ends,...crowds],[],`${nameOf(id)}: passes G10 (e) and G12`);continue;}
  const seat=seatReport(s,r,FLOATS[id]);
  const light=(x:ShapeIssue[])=>x.filter(i=>i.state===undefined||i.state==='light');
  rows.push(`  G10 ${nameOf(id).padEnd(13)} ${seat.issues.length?seat.issues.map(i=>i.message).join('; '):'passes'}; G12 ${light(ends).length?light(ends).map(i=>`${i.part} ${/at \([^)]*\)/.exec(i.message)![0]}`).join(', ')+' land on nothing':'passes'}; (e) ${light(crowds).length?[...new Set(light(crowds).map(i=>`${i.part}/${/from (\S+?)'s/.exec(i.message)![1]}`))].join(', '):'passes'} (${seat.pairs} pairs, ${seat.samples} samples)`);
 }
 console.log(`  G10 and G12 (reported for the P2 shapes, light state; tolerances ${JSON.stringify(G10)}, G12 ${JSON.stringify(G12)}, (e) ${JSON.stringify(CROWD)}):\n${rows.join('\n')}`);
 ok();
}

// ---- P14, the recess (WS-Ba step 8; D32): a new part kind, so additive (the freeze pin below proves no kit-2 drawing
// moved). G0 with the rim compile.ts holds, every gate on a recess in each kind of face a host turns to the eye, each
// wall clipped to its opening exactly (no clip path, nothing flattened), G7 on its walls, and the planted controls.
{
 const k2=(parts:object[],extra:object={})=>({kit:2,label:'P14 control',family:'teal',parts,...extra}) as unknown as ShapeSpec;
 const box={p:'box',id:'body',at:[-16,-16,-14],size:[32,32,20]};
 const cut=(o:object)=>({p:'recess',on:'body',face:'top',shape:'rect',at:[0,0],size:[16,16],depth:6,...o});
 const only=(issues:ShapeIssue[],gate:ShapeIssue['gate'],what:string)=>{
  assert.ok(issues.length>0,`${what}: refused`);
  assert.deepEqual([...new Set(issues.map(i=>i.gate))],[gate],`${what}: refused by ${gate} alone, not ${issues.map(i=>`${i.gate} ${i.message}`).join('; ')}`);
 };
 assert.deepEqual(validateShape(k2([box,cut({})])),[],'P14: a recess in a block\'s top passes G0-G13');
 for(const [what,bad] of [
  ['a recess in a kit-1 spec',{kit:1,label:'X',family:'teal',parts:[box,cut({})]}],
  ['a recess on a face its host has not (a flat plate turns only its top to the eye)',k2([{p:'plate',id:'body',at:[0,0,-14],plane:'uv',profile:{shape:'rect',w:30,h:30},t:4},cut({face:'left',size:[10,3],depth:1})])],
  ['a recess that leaves less than 0.5 of floor',k2([box,cut({depth:20})])],
  ['a recess painted after another part (which it could paint over)',k2([box,{p:'box',id:'other',at:[20,-4,-14],size:[8,8,8]},cut({})])],
  ['a recess that moves without its host',k2([box,cut({id:'hole'})],{motion:{part:'hole',verb:'blink'}})],
  ['two recesses within 1 of each other on one face',k2([box,cut({size:[10,10],at:[-6,0]}),cut({size:[10,10],at:[4.5,0]})])],
  ['a glyph on a recess\'s face',k2([box,cut({}),{p:'glyph',on:'body',face:'top',glyph:'dot'}])],
  ['a stadium recess higher than it is wide',k2([box,cut({shape:'stadium',size:[6,10]})])],
 ] as const)only(validateShape(bad as unknown as ShapeSpec),'G0',what);
 assert.deepEqual(validateShape(k2([box,cut({size:[10,10],at:[-6,0]}),cut({size:[10,10],at:[5,0]})])),[],'P14: two recesses 1 apart on one face pass');
 /* the rim, which needs the face's shape: compile.ts refuses the drawing (validateShape reports that it does not
    compile), on a box's face, a cylinder's end, and a plate whose rounded edge an opening inside its box crosses */
 const plate=(o:object)=>k2([{p:'plate',id:'body',at:[0,0,-14],plane:'uv',profile:{shape:'stadium',w:36,h:20},t:4},cut({size:[6,6],depth:2,...o})]);
 for(const [what,bad] of [
  ['an opening past its box face\'s rim',k2([box,cut({at:[7.5,0]})])],
  ['an opening past its cylinder end\'s rim',k2([{p:'cyl',id:'body',from:[0,0,-14],to:[0,0,6],r:10},cut({shape:'stadium',size:[19,19]})])],
  ['an opening inside its plate\'s box but past its rounded edge',plate({at:[13,-5]})],
 ] as const){
  const out=validateShape(bad as unknown as ShapeSpec);
  assert.ok(out.some(i=>/does not keep a rim of 1 inside body's top face/.test(i.message)),`P14 planted: ${what} is refused (${out.map(i=>`${i.gate} ${i.message}`).join('; ')||'passed'})`);
 }
 assert.deepEqual(validateShape(plate({at:[5,-3]})),[],'P14: an opening within its plate\'s rounded edge passes');
 /* G7: a recess reads by its walls against its face; on a host in a strong tone (one colour all over) they do not */
 assert.ok(validateShape(k2([{...box,tone:'mark'},cut({})])).some(i=>i.gate==='G7'&&/takes its face's own tone/.test(i.message)),'P14 G7 planted: a recess in a block of one strong tone');
 /* every gate on a recess in each kind of face, with the byte and compile ceilings; no clip path, and the recess's
    own paths only lines and arcs (each wall is clipped exactly, nothing is flattened) */
 const ground={p:'plate',id:'ground',at:[0,0,-26],plane:'uv',profile:{shape:'rect',w:44,h:44},t:3};
 const block={p:'box',id:'body',on:'ground',at:[-16,-16,-23],size:[32,32,20]};
 const examples:[string,ShapeSpec][]=[
  ['P14 a square well in a block\'s top',k2([ground,block,cut({})])],
  ['P14 an arch and a stadium in a block\'s two sides',k2([ground,block,cut({face:'left',shape:'arch',at:[0,-8],size:[14,14],depth:8}),cut({face:'right',shape:'stadium',size:[16,8]})])],
  ['P14 a slot so deep its floor is hidden',k2([ground,block,cut({size:[18,3],depth:14})])],
  ['P14 a pot (a round recess in a cylinder\'s end)',k2([ground,{p:'cyl',id:'body',on:'ground',from:[0,0,-23],to:[0,0,-3],r:14},cut({shape:'stadium',size:[22,22],depth:12})])],
  ['P14 a letter slot in a board standing alone',k2([{p:'plate',id:'body',at:[0,0,-15],plane:'uw',profile:{shape:'arch',w:30,h:30},t:4},cut({face:'left',at:[0,8],size:[16,4],depth:2})])],
  ['P14 a tray on a lid that lifts',k2([ground,block,{p:'box',id:'lid',on:'body',at:[-12,-12,-3],size:[24,24,6]},{p:'recess',on:'lid',face:'top',shape:'rect',at:[0,0],size:[18,18],depth:3}],
   {motion:{part:'lid',verb:'lift'}})],
 ];
 const bytes:string[]=[];
 for(const [what,spec] of examples){
  const r=compileReport(spec),all=[...validateShape(spec),...lineEnds(r.art,r),...crowding(r.art,r)];
  assert.deepEqual(all,[],`${what}: passes G0-G13 with G10 (e) and G12 (${all.map(i=>`${i.gate} ${i.message}`).join('; ')})`);
  const c=Math.max(...ART_STATES.map(st=>r.art[st].clean.length)),a=Math.max(...ART_STATES.map(st=>r.art[st].animated.length));
  assert.ok(c<=4000&&a<=4800,`${what}: ${c} B clean and ${a} B animated per state, over 4,000 or 4,800`);
  const t=compileCpu(spec);
  assert.ok(t<=WARM_EACH_MS,`${what}: ${t.toFixed(2)} ms of main-thread CPU to compile (ceiling ${WARM_EACH_MS})`);
  const cuts=r.plans.filter(p=>p.kind==='recess');
  assert.ok(cuts.length>0&&cuts.every(p=>p.recess&&p.recess.walls.length>0&&!p.solid),`${what}: each recess draws its walls, and has no solid (a mark, as a glyph is)`);
  for(const st of ART_STATES)assert.ok(!/clip-?path|<mask|\btransform=/i.test(r.art[st].clean+r.art[st].animated),`${what}: no clip path, mask or transform attribute (${st})`);
  const els=[...r.art.light.clean.matchAll(/<(path|ellipse|circle|rect|line|polyline|polygon)\b([^>]*)>/g)];
  assert.equal(els.length,r.owners.length,`${what}: the report names every element`);
  els.forEach((m,k)=>{if(r.plans[r.owners[k]].kind!=='recess')return;const d=/\bd="([^"]*)"/.exec(m[2])?.[1]??'';
   assert.ok(m[1]==='path'&&/^M[^A-Za-z]*(?:[LAZ][^A-Za-z]*)+$/.test(d),`${what}: the recess draws lines and arcs only (${d.slice(0,60)})`);});
  exampleRuns.push({name:what.replace(/ \(.*$/,''),run:()=>geometryGates(spec,{...r})});readCrowds(what.replace(/ \(.*$/,''),r);
  bytes.push(`${what} ${c}/${a} B, ${t.toFixed(2)} ms`);
 }
 console.log(`  P14 through G0-G13, G10 (e) and G12 (bytes clean/animated, the larger state; warm compile): ${bytes.join('; ')}`);
 /* the walls, in the face's own (x, y), over four openings, eight ways along the face and four depths: each wall is
    closed, made of the opening's lines and arcs (or copies of them) and lines, and lies in the opening; and the walls
    and the floor the eye sees through the opening (the opening less its copy moved by t, counted on a grid) fill it */
 {
  const dense=(l:Loop,n=256)=>sampleLoop(l,n);
  const inPoly=(P:V2[],q:V2)=>{let k=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>q[1])!==(P[j][1]>q[1])&&q[0]<(P[j][0]-P[i][0])*(q[1]-P[i][1])/(P[j][1]-P[i][1])+P[i][0])k=!k;return k;};
  const edgeDist=(P:V2[],q:V2)=>{let d=Infinity;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],ex=b[0]-a[0],ey=b[1]-a[1],L=ex*ex+ey*ey,u=L?Math.max(0,Math.min(1,((q[0]-a[0])*ex+(q[1]-a[1])*ey)/L)):0;d=Math.min(d,Math.hypot(q[0]-a[0]-ex*u,q[1]-a[1]-ey*u));}return d;};
  const area=(P:V2[])=>{let a=0;for(let i=0;i<P.length;i++){const q=P[(i+1)%P.length];a+=P[i][0]*q[1]-q[0]*P[i][1];}return Math.abs(a/2);};
  /* within the opening, or on its edge within 1e-3 (the dense polygon's chords sag up to 2e-4 inside a curved edge) */
  const within=(O:V2[],l:Loop)=>dense(l,64).every(q=>inPoly(O,q)||edgeDist(O,q)<=1e-3);
  /* Sutherland-Hodgman: a polygon clipped by a convex one, both counter-clockwise */
  const clipConvex=(subject:V2[],clip:V2[])=>{let out=subject;
   for(let i=0;i<clip.length&&out.length;i++){const a=clip[i],b=clip[(i+1)%clip.length],side=(q:V2)=>(b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]),inp=out;out=[];
    for(let k=0;k<inp.length;k++){const p=inp[k],q=inp[(k+1)%inp.length],sp=side(p),sq=side(q);
     if(sp>=0)out.push(p);if((sp>=0)!==(sq>=0)){const u=sp/(sp-sq);out.push([p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u]);}}}
   return out;};
  const openings:[string,Loop][]=[['a rect',rectP(16,10)],['a stadium',stadiumP(20,8)],['a circle',stadiumP(12,12)],['an arch',shiftLoop(archP(14,14),[0,-7])]];
  let cases=0,walls=0;
  for(const [name,O] of openings){
   const P=dense(O),whole=area(P);
   const radii=new Set(O.filter(s=>s.k==='A').map(s=>(s as {r:number}).r));
   for(let k=0;k<8;k++)for(const d of [0.5,3,8,30]){
    const a=(k*45+(k%2?0:10))*Math.PI/180,t:V2=[d*Math.cos(a),d*Math.sin(a)],W=recessWalls(O,t),what=`P14 walls: ${name}, t (${t[0].toFixed(2)}, ${t[1].toFixed(2)})`;
    cases++;walls+=W.length;
    assert.ok(W.length>0,`${what}: the eye sees a wall`);
    let sum=0;
    for(const w of W){
     assert.ok(w.loop.every(s=>s.k==='L'||(s.k==='A'&&radii.has(s.r))),`${what}: a wall is lines and the opening's arcs, nothing flattened`);
     assert.ok(w.loop.every((s,i)=>{const e=segEnd(s),n=segStart(w.loop[(i+1)%w.loop.length]);return Math.hypot(e[0]-n[0],e[1]-n[1])<1e-7;}),`${what}: a wall is a closed loop`);
     assert.ok(within(P,w.loop),`${what}: a wall lies in the opening`);
     sum+=area(dense(w.loop,64));
    }
    /* the floor the eye sees: the opening and its copy moved by t, both convex, clipped one by the other */
    const floor=area(clipConvex(P,P.map(q=>[q[0]+t[0],q[1]+t[1]] as V2)));
    assert.ok(Math.abs(sum+floor-whole)<=0.002*whole,`${what}: the walls (${sum.toFixed(2)}) and the floor seen (${floor.toFixed(2)}) fill the opening (${whole.toFixed(2)})`);
   }
  }
  /* planted: the strip a deep recess's wall sweeps, unclipped, leaves the opening; and the walls less one do not fill it */
  {
   const O=rectP(16,10),t:V2=[12,-12],W=recessWalls(O,t),e=W[0].loop[0] as Extract<Loop[number],{k:'L'}>;
   const raw:Loop=[e,{k:'L',a:e.b,b:[e.b[0]+t[0],e.b[1]+t[1]]},{k:'L',a:[e.b[0]+t[0],e.b[1]+t[1]],b:[e.a[0]+t[0],e.a[1]+t[1]]},{k:'L',a:[e.a[0]+t[0],e.a[1]+t[1]],b:e.a}];
   assert.ok(W.every(w=>within(dense(O),w.loop))&&!within(dense(O),raw),'P14 planted: a wall\'s strip unclipped leaves the opening, and the clipped walls do not');
   assert.ok(W.length===2&&Math.abs(area(dense(W[1].loop,64))-area(dense(O)))>1,'P14 planted: one wall alone does not fill a deep opening');
  }
  console.log(`  P14 walls: ${cases} openings and offsets, ${walls} walls, each closed, of the opening's lines and arcs, inside it, and filling it with the floor seen`);
 }
 ok();
}

// ---- Kit 2 frozen at p3-B0 (D32): P10's prop drawings and kit 2's examples draw the bytes they drew then.
{
 const digest=(list:typeof frozen)=>nodeSha256(list.map(x=>`${x.name}\t${x.sha}`).join('\n')),sha=digest(frozen);
 /* planted: one drawing's art moved by a byte */
 const moved=frozen.map((x,k)=>k===7?{...x,sha:nodeSha256(`${x.sha} `)}:x);
 assert.notEqual(digest(moved),FROZEN_SHA256,'kit 2 frozen planted: a prop drawing whose art moved fails the pin');
 assert.equal(frozen.length,48+15,`kit 2 frozen: 48 prop drawings and 15 examples are pinned (${frozen.length})`);
 assert.equal(sha,FROZEN_SHA256,`kit 2 frozen: P10's prop drawings and kit 2's examples draw the bytes of p3-B0 (sha256 ${sha}); a kit-2 change after p3-B0 is additive only`);
 console.log(`  kit 2 frozen: ${frozen.length} drawings pinned, sha256 ${sha.slice(0,16)}`);
 ok();
}

// ---- Geometry-gate time (D31; WS-Ba step 6). The caps are on main-thread CPU time (STEP_MS, GATE_WARM_MS,
// gateRegistryMs): gated on every P3 id (kit 2) in the registry; the six P2 shapes, the stand figure, kit 2's examples
// and P10's props are reported against them. Beside them, the two readings the day-8 call asked for: G10 (e) at feature
// level, and the travel extreme at 0.99 (the integrator's call 1 of 23 Oct, morning).
{
 const over=(rows:{name:string;warm:number}[])=>rows.filter(r=>r.warm>GATE_WARM_MS).map(r=>`${r.name} ${r.warm.toFixed(2)} ms`);
 assert.equal(GATE_WARM_MS,10,'time: the warm cap is D31\'s 10 ms bound, under 2 x the slowest measurement');
 assert.deepEqual(over([{name:'planted',warm:GATE_WARM_MS+0.01},{name:'at the cap',warm:GATE_WARM_MS}]),[`planted ${(GATE_WARM_MS+0.01).toFixed(2)} ms`],'time planted: a spec over the warm cap is caught, one at it is not');
 assert.ok(gateRegistryMs(10)===10*GATE_PER_SPEC_MS&&gateRegistryMs(1000)===1500,'time: the registry cap grows with the registry, up to D31\'s 1.5 s');
 /* planted, the clock: a call that computes for 15 ms of CPU reads as at least 12; one that waits 60 ms on the wall
    clock reads as next to none */
 const busy=warmCpu(()=>{const t=cpuNow();while(cpuNow()-t<15);});
 const hold=new Int32Array(new SharedArrayBuffer(4)),c0=cpuNow(),w0=performance.now();for(let k=0;k<4;k++)Atomics.wait(hold,0,0,15);
 const idle=cpuNow()-c0,waited=performance.now()-w0;
 assert.ok(busy>=12&&busy<=25,`time planted: 15 ms of computing reads as ${busy.toFixed(2)} ms of CPU`);
 assert.ok(waited>=55&&idle<=8,`time planted: ${waited.toFixed(0)} ms of waiting reads as ${idle.toFixed(2)} ms of CPU`);
 /* every registry spec with its intended floats, and the stand figure (WS-Ba step 3's); then kit 2's examples and the
    props. Each runs the gates once before any is timed, so no spec pays for the code's first runs. */
 const disc={p:'plate',id:'disc',at:[0,0,-26],plane:'uv',profile:{shape:'stadium',w:30,h:30},t:2};
 const figure={kit:2,label:'Medic',family:'violet',accents:{hot:'medical'},parts:[disc,{p:'figure',id:'medic',pose:'stand',on:'disc',prop:'medic_cross'}]} as unknown as ShapeSpec;
 const runs=[...ids.map(id=>{const s=KIT_SHAPES[id],r=compileReport(s);return {name:nameOf(id),run:()=>geometryGates(s,{...r},FLOATS[id]),gated:s.kit===2};}),
  (()=>{const r=compileReport(figure);return {name:'stand figure',run:()=>geometryGates(figure,{...r}),gated:false};})()];
 for(const x of [...runs,...exampleRuns,...propRuns])x.run();
 const rows=runs.map(x=>({name:x.name,warm:warmCpu(x.run),gated:x.gated}));
 const exampleMs=exampleRuns.map(x=>({name:x.name,warm:warmCpu(x.run)})),propMs=propRuns.map(x=>({name:x.name,warm:warmCpu(x.run)}));
 const gated=rows.filter(r=>r.gated),total=gated.reduce((x,r)=>x+r.warm,0),late=over(gated);
 assert.deepEqual(late,[],`the geometry gates take over ${GATE_WARM_MS} ms of CPU (warm median of 3) on: ${late.join(', ')}`);
 assert.ok(total<=gateRegistryMs(gated.length),`the geometry gates take ${total.toFixed(1)} ms of CPU over the registry's ${gated.length} P3 ids; the cap is ${gateRegistryMs(gated.length).toFixed(1)}`);
 const f2=(r:{name:string;warm:number})=>`${r.name} ${r.warm.toFixed(2)}`,lateOf=(x:{name:string;warm:number}[])=>{const l=over(x);return l.length?`; over the cap in this run: ${l.join(', ')}`:'';};
 console.log(`  geometry-gate time (G9 + G10 + G12 + G13 + G10 (e), main-thread CPU, warm median of 3; cap ${GATE_WARM_MS} ms a spec, ${GATE_PER_SPEC_MS.toFixed(1)} ms a spec over the registry up to 1.5 s; from steps 1-3's ${Object.entries(STEP_MS).map(([k,v])=>`${k} ${v}`).join(', ')}):`);
 console.log(`    the registry: ${gated.length} P3 ids gated (${total.toFixed(1)} ms of ${gateRegistryMs(gated.length).toFixed(1)})${gated.length?`: ${gated.map(f2).join(', ')}`:''}; reported: ${rows.filter(r=>!r.gated).map(f2).join(', ')} ms${lateOf(rows.filter(r=>!r.gated))}`);
 assert.ok(exampleMs.length>=10&&propMs.length===48,'the kit-2 examples and the 48 prop drawings were timed');
 console.log(`    kit 2's examples (reported): ${exampleMs.map(f2).join(', ')} ms${lateOf(exampleMs)}`);
 console.log(`    P10's props (reported): ${propMs.map(f2).join(', ')} ms${lateOf(propMs)}`);
 const all=[...rows,...exampleMs,...propMs].map(r=>r.warm).sort((a,b)=>a-b);
 const mean=all.reduce((a,x)=>a+x,0)/all.length;
 console.log(`    ${all.length} specs in all: median ${all[all.length>>1].toFixed(2)}, mean ${mean.toFixed(2)}, slowest ${all[all.length-1].toFixed(2)} ms; 385 specs at that mean would take ${(385*mean/1000).toFixed(2)} s (D31's registry bound 1.5 s); load average ${(os.loadavg()[0]).toFixed(2)} on ${os.cpus().length} CPUs`);
 /* the kit-2 compile, uncached once the compiler has run (WS-C's ceiling; reported) */
 {
  const med=(a:number[])=>[...a].sort((x,y)=>x-y)[a.length>>1];
  const bottle={kit:2,label:'Bottle',family:'teal',parts:[{p:'plate',id:'ground',at:[0,0,-26],plane:'uv',profile:{shape:'rect',w:36,h:36},t:3},{p:'lathe',id:'bottle',at:[0,0,-23],profile:[[10,0],[11,4],[11,20],[5,28],[4,32],[4.5,36]],corners:[2,3,4]}]} as unknown as ShapeSpec;
  const warm=(s:ShapeSpec)=>{compileShape(s);return med([0,1,2,3,4].map(()=>{const a=performance.now();compileShape(s);return performance.now()-a;}));};
  console.log(`  kit-2 compile, uncached once the compiler has run (median of 5, reported): a lathe with three knots ${warm(bottle).toFixed(2)} ms, the stand figure with its prop ${warm(figure).toFixed(2)} ms (today's ceiling ${WARM_EACH_MS})`);
 }
 /* the readings beside the built gates. G10 (e) at feature level: a feature is exempt only where it touches the other
    outline on the screen, so parts in contact elsewhere count (as built, they never crowd each other) */
 const feature=crowdReadings.map(x=>({...x,gain:x.feature-x.part})),gains=feature.filter(x=>x.gain>0);
 assert.ok(feature.length>=60&&feature.every(x=>x.feature>=x.part),'G10 (e) at feature level flags every spot the part level does');
 console.log(`  G10 (e) at feature level (reported for day 8; light state): ${gains.length} of ${feature.length} specs gain spots, ${gains.reduce((a,x)=>a+x.gain,0)} in all${gains.length?`: ${gains.map(x=>`${x.name} +${x.gain}`).join(', ')}`:''}`);
 /* the travel extreme at 0.99 beside D31's 0.8: the raindrop, and two drops over a ledge 18 below, by 20 (clear at 0.8,
    into the ledge at 0.99) and by 15 (clear at both) */
 const ledge=(by:number)=>({kit:2,label:'Travel probe',family:'blue',motion:{part:'drop',verb:'travel',amount:by},parts:[{p:'plate',id:'ground',at:[0,0,-26],plane:'uv',profile:{shape:'rect',w:44,h:44},t:3},
  {p:'box',id:'shelf',on:'ground',at:[-14,-6,-23],size:[12,12,24]},{p:'box',id:'ledge',on:'ground',at:[2,-6,-23],size:[12,12,6]},{p:'box',id:'drop',on:'shelf',at:[-14,-6,1],size:[24,12,6]}]}) as unknown as ShapeSpec;
 const travels:[string,ShapeSpec,Float[]|undefined][]=[...ids.filter(id=>KIT_SHAPES[id].motion?.verb==='travel').map(id=>[nameOf(id),KIT_SHAPES[id],FLOATS[id]] as [string,ShapeSpec,Float[]|undefined]),
  ['a drop by 20 over a ledge 18 below',ledge(20),undefined],['a drop by 15 over it',ledge(15),undefined]];
 const reads=travels.map(([name,s,f])=>{const r=compileReport(s),at=(k:number)=>seatReport(s,r,f,{travel:k}).issues.length;return {name,at8:at(0.8),at99:at(0.99)};});
 assert.ok(reads.some(x=>x.name.startsWith('a drop by 20')&&x.at8===0&&x.at99>0)&&reads.some(x=>x.name.startsWith('a drop by 15')&&x.at8===0&&x.at99===0),`the travel probes read as planned (${JSON.stringify(reads)})`);
 console.log(`  the travel extreme at 0.99 beside 0.8 (reported for day 8; G10 issues): ${reads.map(x=>`${x.name} ${x.at8} at 0.8, ${x.at99} at 0.99`).join('; ')}`);
 ok();
}

// ---- Guards.
{
 const read=(f:string)=>readFileSync(f,'utf8');
 /* the determinism scan (D31: it covers the geometry gates and face.ts too), with a planted line for each word it
    refuses; comments are not read */
 const unsteady=(src:string)=>/\bDate\b|Math\.random|\beval\(|new Function|node:vm|node:crypto/.test(src.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/.*$/gm,''));
 for(const bad of ['const t=Date.now();','const k=Math.random();','eval("1")','const f=new Function("return 1");',"import vm from 'node:vm';","import {randomUUID} from 'node:crypto';"])
  assert.ok(unsteady(bad),`the determinism scan sees ${bad}`);
 assert.ok(!unsteady('/* Date.now() */ // Math.random()\nconst x=1;'),'the determinism scan reads no comment');
 for(const f of ['lib/shapes/compile.ts','lib/shapes/spec.ts','lib/shapes/kit/primitives.ts','lib/shapes/kit/isogen.ts','lib/shapes/kit/mono.ts','lib/shapes/registry.ts','lib/shapes/id.ts','lib/shapes/depth.ts','lib/shapes/seat.ts','lib/shapes/face.ts','lib/shapes/meta.ts','scripts/lib/screen-gates.ts'])
  assert.ok(!unsteady(read(f)),`${f} is deterministic and eval-free`);
 /* the strings check-startup (j) looks for in the built chunks, one from each geometry gate (D31; WS-E's file holds
    the scan): each is in its module once and in no other module under lib, app or components, so a chunk holding it
    holds that gate. face.ts is a compiler module (primitives.ts imports it), so the compiler's own markers stand for
    it. */
 const STARTUP_MARKERS:Record<string,string>={'lib/shapes/depth.ts':'interlock: each is in front of the other somewhere (a cycle)','lib/shapes/seat.ts':'sits on nothing: a sitting figure needs a solid under its seat'};
 for(const [f,m] of Object.entries(STARTUP_MARKERS))assert.equal(read(f).split(m).length-1,1,`check-startup (j)'s marker for ${f} is in it once: ${m}`);
 /* the gates (validate.ts, and the geometry gates depth.ts and seat.ts, D31), anything under scripts/ and the hash are
    build- and test-time only: no static import, import() or require() of any of them from app, lib or components */
 const files:string[]=[];
 const walk=(d:string)=>{for(const e of readdirSync(d)){const p=join(d,e);if(statSync(p).isDirectory()){if(e!=='node_modules')walk(p);}else if(/\.(ts|tsx|mjs|js|cjs)$/.test(e))files.push(p);}};
 for(const d of ['app','lib','components'])if(existsSync(d))walk(d);
 const reach=(what:string)=>new RegExp(`(\\bfrom|\\bimport\\s*\\(|\\brequire\\s*\\(|\\bimport)\\s*['"\`][^'"\`]*${what}(\\.[cm]?[jt]sx?)?['"\`]`);
 const gates=reach('shapes/(?:validate|depth|seat)'),hash=reach('shape-hash'),scripts=reach('\\bscripts/[^\'"`]*');
 const lazyDepth=/\bimport\s*\(\s*['"`][^'"`]*shapes\/depth(\.[cm]?[jt]sx?)?['"`]\s*\)/,lazyDepths=new RegExp(lazyDepth.source,'g');
 for(const bad of [`import {validateShape} from '../shapes/validate';`,`const v=await import("../../lib/shapes/validate.ts");`,"require(`./shapes/validate`)",`import '../shapes/validate';`,
  `import {depthOrder} from '../shapes/depth';`,`await import("@/lib/shapes/seat.ts")`,`import type {Floats} from '../../lib/shapes/seat';`,
  `import {depthOrder} from '../shapes/depth.js';`,`await import('../../lib/shapes/validate.mjs')`])
  assert.ok(gates.test(bad),`the guard sees ${bad}`);
 for(const bad of [`import {flattenSvg} from '../../scripts/lib/flatten';`,`await import('@/scripts/lib/screen-gates.ts')`,`require("../scripts/check-shapes")`])assert.ok(scripts.test(bad),`the guard sees ${bad}`);
 assert.ok(hash.test(`import {nodeSha256} from '../../scripts/lib/shape-hash.js';`),'the guard sees a .js specifier of the hash');
 assert.ok(!scripts.test(`import {x} from './descripts/y';`),'the scripts/ guard needs the folder name');
 /* who may import a gate: validate.ts (it calls depthOrder and seated), seat.ts (it imports depth.ts), and one module
    in lib/explainer/ that loads depth.ts through import() alone (P4's lint panel, plan 8.6 rule 11) */
 const EXEMPT=new Set([join('lib','shapes','validate.ts'),join('lib','shapes','seat.ts')]);
 const offenders=(srcs:[string,string][])=>{
  const out:string[]=[],lazy=srcs.filter(([f,src])=>f.startsWith(join('lib','explainer')+'/')&&lazyDepth.test(src));
  for(const [f,src] of srcs){
   if(EXEMPT.has(f))continue;
   const rest=lazy.length===1&&lazy[0][0]===f?src.replace(lazyDepths,''):src;
   if(gates.test(rest))out.push(`${f} imports a gate`);
  }
  if(lazy.length>1)out.push(`${lazy.length} modules in lib/explainer load depth.ts; one may`);
  return out;
 };
 assert.deepEqual(offenders([['lib/shapes/validate.ts',`import {depthOrder} from './depth.ts';`],['lib/shapes/seat.ts',`import {VIEW} from './depth.ts';`],
  ['lib/explainer/lint.ts',`const d=await import('../shapes/depth.ts');`]]),[],'the named exemptions pass');
 assert.deepEqual(offenders([['lib/explainer/lint.ts',`import {depthOrder} from '../shapes/depth.ts';`]]),['lib/explainer/lint.ts imports a gate'],'planted: a static import in lib/explainer fails');
 assert.deepEqual(offenders([['lib/explainer/a.ts',`await import('../shapes/depth')`],['lib/explainer/b.ts',`await import('../shapes/depth')`]]),['lib/explainer/a.ts imports a gate','lib/explainer/b.ts imports a gate','2 modules in lib/explainer load depth.ts; one may'],'planted: a second explainer import fails');
 assert.deepEqual(offenders([['lib/explainer/lint.ts',`await import('../shapes/depth');import '../shapes/seat';`]]),['lib/explainer/lint.ts imports a gate'],'planted: the explainer exemption covers depth.ts through import() only');
 assert.deepEqual(offenders([['components/studio/lint.tsx',`const d=await import('@/lib/shapes/depth');`]]),['components/studio/lint.tsx imports a gate'],'planted: a lazy import outside lib/explainer fails');
 const srcs=files.map(f=>[f,read(f)] as [string,string]);
 assert.deepEqual(offenders(srcs),[],'no request path imports the gates');
 for(const [f,m] of Object.entries(STARTUP_MARKERS))assert.deepEqual(srcs.filter(([g,src])=>g!==f&&src.includes(m)).map(([g])=>g),[],`check-startup (j)'s marker for ${f} is in no other module`);
 for(const [f,src] of srcs){
  assert.ok(!hash.test(src),`${f} imports the shape hash, which no request path may`);
  assert.ok(!scripts.test(src),`${f} imports from scripts/, which no request path may`);
 }
 ok();
}

console.log(`check-shapes: ${checks} groups passed; ${ids.length} registry shapes (${Object.keys(KIT_SHAPE_NAMES).length} current) in ${(performance.now()-t0).toFixed(0)} ms`);
