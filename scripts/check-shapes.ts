import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename,join} from 'node:path';
import {GOLDEN_FILE,REGISTRY_FILE,artDigest,buildRegistry,type Golden} from './build-shapes.ts';
import {nodeSha256} from './lib/shape-hash.ts';
import {COMPILERS,CURVE_TOL,compileReport,compileShape,shapeArt,type CompileReport} from '../lib/shapes/compile.ts';
import {G9,checkOrder,depthOrder,nearestHit} from '../lib/shapes/depth.ts';
import {CROWD,G12,crowding,lineEnds} from './lib/screen-gates.ts';
import {onFace} from '../lib/shapes/face.ts';
import {canonicalJson,csIdOf} from '../lib/shapes/id.ts';
import {parseShapeMeta} from '../lib/shapes/meta.ts';
import {createKit,type PathSeg,type Pt} from '../lib/shapes/kit/isogen.ts';
import {POSES_P10,TORSO_P10,pchipRuns,polyP,primitives,slopeTurns,tone,type V2} from '../lib/shapes/kit/primitives.ts';
import {pruneShapes} from '../lib/shapes/prune.ts';
import {KIT_SHAPES,KIT_SHAPE_NAMES,MAX_SHAPES,assertShapes,shapeById} from '../lib/shapes/registry.ts';
import {parseShapeSpec} from '../lib/shapes/spec.ts';
import {FLOATS_FILE,G10,floatsIssues,seatReport,type Float,type Floats} from '../lib/shapes/seat.ts';
import {validateShape,wobbleIssues} from '../lib/shapes/validate.ts';
import {ART_STATES,KIT_MAJORS,ShapeError,type CsId,type IconArt,type ShapeIssue,type ShapeSpec} from '../lib/shapes/types.ts';
import type {Architecture,Node} from '../lib/architecture/model.ts';
import * as studioProject from '../lib/studio/project.ts';
import {BRIEFS_DIR,DRAFTS_DIR,ITEMS_FILE,LOG_FILE,READING_FROM,REVIEWS_DIR,briefSchema,craftRows,decisionsOf,draftFolderProblem,draftProblems,fold,itemsProblems,logDatesOf,nameItHit,nameItRender,
 needsReading,readApprovals,readJson,readLists,readLogDates,recordFiles,recordProblems,reviewSchema,type Adjudication,type Approvals,type DraftLists,type JunctionRef,type RecordContext,
 type ShapeReview} from './lib/authoring.ts';
import {lastRoundJunctions,modelCheckPack,packRefusal} from './shape-draft.ts';
import {DUPLICATE,RASTER_DIR,REPORT_ONLY,g6,g6Issues,g6Stats,g8,gating,libraryLabels,libraryRasters,markPart,parseThresholds,partLayers,propLayer,statusLine,thresholds,type RasterIssue,type SidecarText} from './lib/gates-raster.ts';
import {loadMotifs,motifFlags,motifGate,nearNeighbourProblems} from './lib/motifs.ts';
import {rasterArt} from './lib/raster.ts';
import {artFor} from '../lib/art/source.ts';
import type {IconId} from '../lib/architecture/icon-catalog.ts';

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
 *  - Raster gates (docs/strategy/p3-explain-anything-plan.md, D6 and 3.11): G6, G8 and the motif check run their
 *    planted controls, which must fail, in this run; the six P2 shapes are reported; a P3 id is gated by each gate
 *    that docs/evaluations/raster-gates-2026-11/thresholds.json (adopted on the integrator's call 3 of 22 Oct: G8 and
 *    M gate, G6 and Mr report) says `gate` for its batch, and reported by the rest; its known near-neighbours still
 *    measure as recorded.
 *  - Review records (D33, 3.17): every P3 registry id has a complete record and an approval of its last round's spec;
 *    the records, briefs and craft-file rows on disk are well formed; planted records fail as they should.
 *  - Cost, printed and gated: cold, in fresh processes (each spec as the first compile of a fresh process, the
 *    compiler's own first run included, and the whole registry), against the ceilings COLD_FIRST_MS and
 *    COLD_REGISTRY_MS; and uncached once the compiler has run in the process, against 5 ms per spec and 30 ms for the
 *    registry.
 *  - G9, depth order (docs/strategy/p3-explain-anything-plan.md, D31): its planted controls fail or pass as they should,
 *    in this run; the six P2 shapes are reported, not gated; its time is measured and reported against D31's outer
 *    bounds until the integrator sets the caps (day 8).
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
 *    figures fail G1, and a prop not drawn yet is refused.
 *  - Guards: the compiler is deterministic and eval-free, and no request path imports the gates, the geometry gates,
 *    anything under scripts/ or the hash.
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
/** The intended floats (D31), which G10 exempts. The file is not in the tree yet: this branch's build-shapes (Bb's)
 *  reads every assets/shapes/*.json as a spec, so the file lands once build-shapes skips it (the integrator's call);
 *  until then a missing file reads as no floats. */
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
const geometryMs:{name:string;first:number;warm:number}[]=[];
/** The same gates' warm time on kit 2's own examples (bands, tubes, details), reported with the P2 rows. */
const exampleMs:{name:string;warm:number}[]=[];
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
  geometryMs.push({name:nameOf(id),first,warm});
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
  ['a recess (reserved for P14)',k2([base,{p:'recess',on:'base',face:'top',shape:'rect',at:[0,0],size:[10,10],depth:2}])],
  ['a band whose radius is not its host\'s',k2([{p:'cyl',id:'post',from:[0,0,-14],to:[0,0,10],r:6},{p:'ring',on:'post',at:[0,0,0],axis:'w',r:6.5,band:'flush'}])],
  ['a band off its host\'s axis',k2([{p:'cyl',id:'post',from:[0,0,-14],to:[0,0,10],r:6},{p:'ring',on:'post',at:[1,0,0],axis:'w',r:6,band:'flush'}])],
  ['a band past its host\'s end',k2([{p:'cyl',id:'post',from:[0,0,-14],to:[0,0,10],r:6},{p:'ring',on:'post',at:[0,0,12],axis:'w',r:6,band:'flush'}])],
  ['a collar past its host\'s end',k2([{p:'cyl',id:'post',from:[0,0,-14],to:[0,0,10],r:6},{p:'ring',on:'post',at:[0,0,9],axis:'w',r:6,band:'collar'}])],
  ['two collars that overlap',k2([{p:'cyl',id:'post',from:[0,0,-14],to:[0,0,10],r:6},{p:'ring',on:'post',at:[0,0,0],axis:'w',r:6,band:'collar'},{p:'ring',on:'post',at:[0,0,2],axis:'w',r:6,band:'collar'}])],
  ['a collar that moves without its host',k2([{p:'cyl',id:'post',from:[0,0,-14],to:[0,0,10],r:6},{p:'ring',id:'collar',on:'post',at:[0,0,0],axis:'w',r:6,band:'collar'}],{motion:{part:'collar',verb:'lift'}})],
  ['a tube behind a part that moves while it stays',k2([base,{p:'box',id:'lid',at:[-6,-6,-4],size:[12,12,6]},{p:'tube',path:[[-14,0,-4],[-14,0,8],[14,0,8]],gauge:4,behind:'lid'}],{motion:{part:'lid',verb:'lift'}})],
  ['a prop outside the twelve',k2([{p:'figure',pose:'stand',prop:'stethoscope'}])],
  ['a figure with a tone',k2([{p:'figure',pose:'sit',tone:'mark'}])],
  ['a pose outside stand and sit',k2([{p:'figure',pose:'kneel'}])],
 ] as const)only(validateShape(bad as unknown as ShapeSpec),'G0',what);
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
 const medic=k2([disc,{p:'figure',id:'medic',pose:'stand',on:'disc',prop:'medic_cross'}],{accents:{hot:'medical'}}),chef=k2([disc,{p:'figure',id:'chef',pose:'stand',on:'disc',face:'left',prop:'toque'}]);
 assert.deepEqual(validateShape(medic),[],'P10: the medic preview (medic_cross on the torso frame) passes');
 assert.deepEqual(validateShape(chef),[],'P10: the chef preview (toque on the head frame) passes');
 assert.deepEqual(compileReport(medic).plans[1].prop,{token:'hot',host:'mid'},'P10: the medic cross is read against the torso (G7)');
 assert.throws(()=>compileShape(k2([disc,{p:'figure',pose:'stand',prop:'briefcase'}])),(e:unknown)=>e instanceof ShapeError&&/step 5/.test(e.message),'P10: a prop not drawn yet is refused');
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
 /* the floats file (assets/shapes/floats.json): its schema, with a planted entry for each rule */
 assert.deepEqual(floatsIssues(FLOATS),[],`${FLOATS_FILE} reads`);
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
 console.log(`  G10 floats (${existsSync(FLOATS_FILE)?FLOATS_FILE:`${FLOATS_FILE} is not in the tree yet: none`}): ${floatRows.length?floatRows.join('; '):'none listed'}`);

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
 const med=(a:number[])=>[...a].sort((x,y)=>x-y)[a.length>>1];
 const bytes:string[]=[];
 for(const [what,spec] of examples){
  const r=clean(spec,what),plan=(name:string)=>r.plans.find(p=>p.name===name)!;
  const c=Math.max(...ART_STATES.map(st=>r.art[st].clean.length)),a=Math.max(...ART_STATES.map(st=>r.art[st].animated.length));
  assert.ok(c<=4000&&a<=4800,`${what}: ${c} B clean and ${a} B animated per state, over 4,000 or 4,800`);
  compileShape(spec);const t=med([0,1,2,3,4].map(()=>{const x=performance.now();compileShape(spec);return performance.now()-x;}));
  assert.ok(t<=WARM_EACH_MS,`${what}: ${t.toFixed(2)} ms to compile (ceiling ${WARM_EACH_MS})`);
  /* G9 + G10 + G12 + G13 + G10 (e), warm: one untimed pass, then a fresh copy of the report each time (the caches
     keyed by its solids and art stay warm, as in a gate run) */
  const gates=(q:CompileReport)=>{depthOrder(spec,q);seatReport(spec,q);lineEnds(q.art,q);wobbleIssues(spec);crowding(q.art,q);};gates({...r});
  exampleMs.push({name:what.replace(/ \(.*$/,''),warm:med([0,1,2].map(()=>{const x=performance.now();gates({...r});return performance.now()-x;}))});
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
  const s=KIT_SHAPES[id],r=compileReport(s),ends=lineEnds(r.art,r),crowds=crowding(r.art,r);
  if(s.kit===2){assert.deepEqual([...ends,...crowds],[],`${nameOf(id)}: passes G10 (e) and G12`);continue;}
  const t0=performance.now(),seat=seatReport(s,r,FLOATS[id]),g10=performance.now()-t0;
  const t1=performance.now();lineEnds(r.art,r);crowding(r.art,r);const screen=performance.now()-t1;
  /* one more untimed pass, then a fresh copy of the report each time (the caches keyed by its solids and art stay
     warm, as in a gate run); G9's warm time is added from its own block */
  const pass=()=>{const q={...r};seatReport(s,q,FLOATS[id]);lineEnds(q.art,q);wobbleIssues(s);crowding(q.art,q);};pass();
  const warm=med([0,1,2].map(()=>{const x=performance.now();pass();return performance.now()-x;}));
  const row=geometryMs.find(x=>x.name===nameOf(id))!;row.first+=g10+screen;row.warm+=warm;
  const light=(x:ShapeIssue[])=>x.filter(i=>i.state===undefined||i.state==='light');
  rows.push(`  G10 ${nameOf(id).padEnd(13)} ${seat.issues.length?seat.issues.map(i=>i.message).join('; '):'passes'}; G12 ${light(ends).length?light(ends).map(i=>`${i.part} ${/at \([^)]*\)/.exec(i.message)![0]}`).join(', ')+' land on nothing':'passes'}; (e) ${light(crowds).length?[...new Set(light(crowds).map(i=>`${i.part}/${/from (\S+?)'s/.exec(i.message)![1]}`))].join(', '):'passes'} (${seat.pairs} pairs, ${seat.samples} samples)`);
 }
 console.log(`  G10 and G12 (reported for the P2 shapes, light state; tolerances ${JSON.stringify(G10)}, G12 ${JSON.stringify(G12)}, (e) ${JSON.stringify(CROWD)}):\n${rows.join('\n')}`);
 ok();
}

// ---- Geometry-gate time (D31). The integrator sets the caps at x2 of WS-Ba's measurements on day 8, within D31's outer
// bounds (a warm median of 3 within 10 ms per spec, the registry within 1.5 s); until then the times are reported
// against those bounds, and the comparison the caps will gate is proven on a planted measurement.
{
 const WARM_MS=10,REGISTRY_MS=1500;
 const over=(rows:{name:string;warm:number}[])=>[...rows.filter(r=>r.warm>WARM_MS).map(r=>`${r.name} ${r.warm.toFixed(2)} ms`),
  ...(rows.reduce((x,r)=>x+r.warm,0)>REGISTRY_MS?['the registry']:[])];
 assert.deepEqual(over([{name:'planted',warm:WARM_MS+0.01}]),[`planted ${(WARM_MS+0.01).toFixed(2)} ms`],'time planted: a spec over the warm bound is caught');
 /* WS-Ba steps 2 and 3's measurements: G9, G10, G12, G13 and G10 (e) on the stand figure (seedling and leaf are among the
    P2 rows), and the warm compile of a kit-2 lathe and of the figure (their first compile in a fresh process is
    measured by the integrator's cost probe, WS-Bb step 8) */
 {
  const med=(a:number[])=>[...a].sort((x,y)=>x-y)[a.length>>1];
  const disc={p:'plate',id:'disc',at:[0,0,-26],plane:'uv',profile:{shape:'stadium',w:30,h:30},t:2};
  const figure={kit:2,label:'Medic',family:'violet',accents:{hot:'medical'},parts:[disc,{p:'figure',id:'medic',pose:'stand',on:'disc',prop:'medic_cross'}]} as unknown as ShapeSpec;
  const bottle={kit:2,label:'Bottle',family:'teal',parts:[{p:'plate',id:'ground',at:[0,0,-26],plane:'uv',profile:{shape:'rect',w:36,h:36},t:3},{p:'lathe',id:'bottle',at:[0,0,-23],profile:[[10,0],[11,4],[11,20],[5,28],[4,32],[4.5,36]],corners:[2,3,4]}]} as unknown as ShapeSpec;
  const gates=(q:CompileReport)=>{depthOrder(figure,q);seatReport(figure,q);lineEnds(q.art,q);wobbleIssues(figure);crowding(q.art,q);};
  const r=compileReport(figure),t0=performance.now();gates(r);const first=performance.now()-t0;
  /* a fresh copy of the report each time (the caches keyed by its solids and art stay warm, as in a gate run) */
  gates({...r});geometryMs.push({name:'stand figure',first,warm:med([0,1,2].map(()=>{const a=performance.now();gates({...r});return performance.now()-a;}))});
  const warm=(s:ShapeSpec)=>{compileShape(s);return med([0,1,2,3,4].map(()=>{const a=performance.now();compileShape(s);return performance.now()-a;}));};
  console.log(`  kit-2 compile, uncached once the compiler has run (median of 5, reported): a lathe with three knots ${warm(bottle).toFixed(2)} ms, the stand figure with its prop ${warm(figure).toFixed(2)} ms (today's ceiling ${WARM_EACH_MS})`);
 }
 /* kit 2's own examples (P12, P13 and details), reported beside the registry rows: batch 1's specs look like these,
    so the day-8 caps need them too */
 assert.ok(exampleMs.length>=10,'the kit-2 examples were timed');
 const lateEx=exampleMs.filter(r=>r.warm>WARM_MS).map(r=>`${r.name} ${r.warm.toFixed(2)} ms`);
 console.log(`  geometry-gate time on kit 2's examples (warm medians of 3, reported): ${exampleMs.map(r=>`${r.name} ${r.warm.toFixed(2)}`).join(', ')} ms (bound ${WARM_MS})${lateEx.length?`; over the bound in this run: ${lateEx.join(', ')}`:''}`);
 assert.ok(geometryMs.length>0,'the geometry gates were timed');
 const total=geometryMs.reduce((x,r)=>x+r.warm,0);
 const late=over(geometryMs);
 console.log(`  geometry-gate time, G9 + G10 + G12 + G13 + G10 (e) per spec (reported until day 8): warm medians ${geometryMs.map(r=>`${r.name} ${r.warm.toFixed(2)}`).join(', ')} ms (bound ${WARM_MS}); the registry ${total.toFixed(1)} ms (bound ${REGISTRY_MS})${late.length?`; over the bound in this run: ${late.join(', ')}`:''}`);
 ok();
}

// ---- Guards.
{
 const read=(f:string)=>readFileSync(f,'utf8');
 for(const f of ['lib/shapes/compile.ts','lib/shapes/spec.ts','lib/shapes/kit/primitives.ts','lib/shapes/kit/isogen.ts','lib/shapes/kit/mono.ts','lib/shapes/registry.ts','lib/shapes/id.ts','lib/shapes/depth.ts','lib/shapes/seat.ts','lib/shapes/face.ts','lib/shapes/meta.ts','scripts/lib/screen-gates.ts'])
  assert.ok(!/\bDate\b|Math\.random|\beval\(|new Function|node:vm|node:crypto/.test(read(f).replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/.*$/gm,'')),`${f} is deterministic and eval-free`);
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
 for(const [f,src] of srcs){
  assert.ok(!hash.test(src),`${f} imports the shape hash, which no request path may`);
  assert.ok(!scripts.test(src),`${f} imports from scripts/, which no request path may`);
 }
 ok();
}

// ---- Raster gates G6 and G8, and the motif check (WS-Bb; D6, 3.11). Planted controls first; the six P2 shapes are
//      reported; a P3 id is gated by each gate the integrator's thresholds.json says `gate` for its batch.
const P3_NAMES=Object.keys(KIT_SHAPE_NAMES).filter(n=>!(SPIKE as readonly string[]).includes(n)).sort();
{
 const th=thresholds(),T=th.T,motifs=loadMotifs(),lib=libraryRasters();
 assert.equal(lib.size,385,'G8 compares with every library icon');
 assert.ok(T!==null,`G8 has a T: run node --import tsx scripts/calibrate-raster-gates.ts (${RASTER_DIR}/calibration.json)`);
 const plant=(parts:unknown[]):ShapeSpec=>({kit:1,label:'Planted',family:'blue',parts} as ShapeSpec);
 const run=(s:ShapeSpec,mark?:string)=>g6(compileShape(s),s,mark,th.g6).issues;
 /* one line per rule, with the states and sizes it fails at */
 const say=(issues:RasterIssue[])=>{
  const at=new Map<string,string[]>();
  for(const i of issues){const m=/^(.*) at (\d+) px$/.exec(i.message),k=m?m[1]:i.message;at.set(k,[...at.get(k)??[],...(m?[`${i.state} ${m[2]}`]:[])]);}
  return [...at].map(([k,w])=>w.length?`${k} (${w.join(', ')})`:k).join('; ')||'nothing';
 };
 const alone=(issues:RasterIssue[],rule:string,what:string)=>assert.ok(issues.length>0&&issues.every(i=>i.message.startsWith(`(${rule})`)),`planted: ${what} fails G6 (${rule}) alone, not: ${say(issues)}`);
 const cube={p:'box',id:'body',at:[-20,-20,-20],size:[40,40,40]};
 assert.deepEqual(run(plant([cube,{p:'glyph',on:'body',face:'left',glyph:'plus',size:16}])),[],'a cube with a 16-unit plus passes G6');
 alone(run(plant([{p:'box',id:'a',at:[-40,-40,-10],size:[20,20,20]},{p:'box',at:[20,20,-10],size:[20,20,20]}]),'a'),'a','a two-blob shape');
 alone(run(plant([{p:'box',id:'rod',at:[-3,-3,-30],size:[6,6,60]}]),'rod'),'b','a shape covering 10% of the frame');
 {const flat='<g><path d="M-30 -30H30V30H-30Z" fill="#dbe8f7" stroke="#3c76b9" stroke-width="1.7"/></g>';
  alone(g6Issues(g6Stats(Object.fromEntries(ART_STATES.map(st=>[st,{clean:flat,animated:flat}])) as IconArt),th.g6),'c','a two-tone shape');}
 {const dot=plant([cube,{p:'glyph',on:'body',face:'top',glyph:'dot',size:11.5}]),r=g6(compileShape(dot),dot,undefined,th.g6);
  assert.ok(Math.abs((r.mark.extent??0)-10)<=0.5,`the planted dot is drawn 10 units across (${r.mark.extent})`);alone(r.issues,'d','a 10-unit mark');}
 alone(run(plant([cube]),'lid'),'d','a sidecar mark that names no part');
 {/* a figure's distinguishing part is its prop (D6): G6 (d) measures the prop, never the whole figure */
  const disc={p:'plate',id:'disc',at:[0,0,-26],plane:'uv',profile:{shape:'stadium',w:30,h:30},t:2};
  const fig=(prop?:string)=>({kit:2,label:'Planted',family:'violet',parts:[disc,{p:'figure',id:'person',pose:'stand',on:'disc',...(prop?{prop}:{})}]} as unknown as ShapeSpec);
  const hat=fig('toque'),bare=fig(),r=g6(compileShape(hat),hat,'person',th.g6),whole=g6(compileShape(bare),bare,'person',th.g6).mark.extent??0;
  assert.deepEqual(markPart(hat),{index:1,name:'person',prop:true},'with no sidecar mark, a figure with a prop is the distinguishing part, measured by its prop');
  assert.ok(r.mark.part==="person's prop"&&(r.mark.extent??0)>=th.g6.mark&&(r.mark.extent??0)<whole,`G6 (d) measures the toque (${r.mark.extent}), not the whole figure (${whole})`);
  const layers=partLayers(hat),swapped=[...layers];
  {const e=[...layers[1].matchAll(/<(path|circle|ellipse)\b[^>]*?\/>/g)].map(m=>m[0]);swapped[1]=[e[e.length-1],...e.slice(0,-1)].join('');}
  assert.throws(()=>propLayer(hat,1,swapped),/not drawn after its figure/,'planted: a prop painted before its figure cannot be measured');
 }
 {/* partLayers refuses a drawing whose parts do not paint in part order (a tube drawn behind an earlier part) */
  const s=plant([cube,{p:'glyph',on:'body',face:'left',glyph:'plus',size:16}]),draw=(x:ShapeSpec)=>compileShape(x).light.animated;
  assert.equal(partLayers(s).length,2,'a cube and its glyph are two layers');
  const behind=(x:ShapeSpec)=>{const a=draw(x);if(x.parts.length<2)return a;const e=[...a.matchAll(/<path\b[^>]*\/>/g)].map(m=>m[0]);return a.replace(e[e.length-1],'').replace(e[0],e[e.length-1]+e[0]);};
  assert.throws(()=>partLayers(s,behind),/not painted in part order/,'planted: a later part painted among an earlier one\'s elements fails partLayers');
 }
 /* G8, against the library and the registry */
 const pool=new Map(lib);
 for(const [name,id] of Object.entries(KIT_SHAPE_NAMES))pool.set(`shape:${name}`,rasterArt(art.get(id)!.light.clean,64));
 {
  const near=new Map(pool);near.set('shape:planted',rasterArt(`<g transform="translate(1 0.5)">${artFor('regulation' as IconId).light.clean}</g>`,64));
  const r=g8('shape:planted',{distinguish:'Unlike the regulation icon, it is a copy.'},near,T);
  assert.ok(r.issues.length===1&&/near-duplicate of regulation/.test(r.issues[0].message),`planted: a near-copy of a library icon fails G8 even when named, not: ${say(r.issues)}`);
 }
 {
  /* a library icon whose nearest library neighbour lies between T and T + 0.10 stands in for a shape */
  const table=(readJson(join(RASTER_DIR,'calibration.json')) as {g8:{nearest:{id:string;nearest:string;sim:number}[]}}).g8.nearest;
  const pick=table.find(x=>x.sim>=T+0.005&&x.sim<T+DUPLICATE-0.005);
  assert.ok(pick,`the calibration table has a library pair between T and T + ${DUPLICATE}`);
  const near=new Map(lib);near.delete(pick.id);near.set('shape:planted',lib.get(pick.id)!);
  const bare=g8('shape:planted',{distinguish:'A plain description.'},near,T);
  assert.ok(bare.issues.length===1&&bare.nearest[0].id===pick.nearest&&/does not name it/.test(bare.issues[0].message),`planted: a shape above T (${pick.id} beside ${pick.nearest}) with no distinguish fails G8, not: ${say(bare.issues)}`);
  assert.deepEqual(g8('shape:planted',{distinguish:`Unlike the ${libraryLabels().get(pick.nearest)} icon, it is not the same.`},near,T).issues,[],'naming the neighbour in distinguish passes');
 }
 /* the motif check */
 {
  const o={motifs,T,thresholds:th.motifs},raster=(s:ShapeSpec)=>rasterArt(compileShape(s).light.clean,64);
  const stack=plant([0,1,2].map(k=>({p:'cyl',from:[0,0,-12+5*k],to:[0,0,-8+5*k],r:14}))),r=raster(stack);
  const plates:SidecarText={object:'a stack of dinner plates',useWhen:'dishes waiting to be washed',distinguish:''};
  assert.deepEqual(motifFlags(stack,plates,r,lib,o).map(f=>[f.motif,motifGate(f)]),[['coin','M']],'planted: a coin stack that is not money flags, under the structural gate M');
  assert.deepEqual(motifFlags(stack,{...plates,object:'a stack of coins',useWhen:'savings put by',motif:'coin'},r,lib,o),[],'a declared coin stack that means money passes');
  assert.deepEqual(motifFlags(stack,{...plates,motif:'coin'},r,lib,o).map(f=>f.motif),['coin'],'planted: a declared coin stack that does not mean money flags');
  /* kit 1 draws no figure, so the planted cube's raster stands in for the figure's own */
  const figure=plant([{p:'figure',pose:'stand'}]),box=raster(plant([cube]));
  assert.deepEqual(motifFlags(figure,{object:'a desk lamp',useWhen:'light to read by',distinguish:''},box,lib,o).map(f=>f.motif),['person'],'planted: a figure part in a shape that is not a person flags');
  assert.deepEqual(motifFlags(figure,{object:'a nurse',useWhen:'the nurse who checks on a patient',distinguish:'',person:{}},box,lib,o),[],'a figure that is a person passes');
  /* the raster path: the bot motif's reference sandbox drawn as a shape, with nothing structural to detect */
  const sandbox=lib.get('sandbox')!;
  assert.deepEqual(motifFlags(plant([cube]),{object:'a sand tray',useWhen:'children at play',distinguish:''},sandbox,lib,o).map(f=>[f.motif,motifGate(f)]),[['bot','Mr']],'planted: a shape drawn like a bot reference that is not an agent flags, under the raster gate Mr');
  assert.deepEqual(motifFlags(plant([cube]),{object:'a helper bot',useWhen:'an agent that books the trip',distinguish:'',motif:'bot'},sandbox,lib,o),[],'a declared bot that means an agent passes');
 }
 /* each gate's own status, and G6 reporting for a batch whose engine mask run disagreed */
 {
  const mixed={status:{G6:'gate',G8:'gate',M:'report',Mr:'report'} as const,g6ReportOnly:[1]};
  assert.ok(!gating(mixed,'G6',1)&&gating(mixed,'G6',2)&&gating(mixed,'G6',undefined)&&gating(mixed,'G8',1)&&!gating(mixed,'M',2),'planted: G6 reports for batch 1 alone, G8 gates, M reports');
  assert.ok(!gating({status:REPORT_ONLY,g6ReportOnly:[]},'G8',2),'report-only blocks nothing');
  /* call 10: the structural detectors gate first. A file without Mr leaves the raster detection reporting, and Mr
     cannot gate while M reports */
  const base={g6ReportOnly:[1,2,3,4,5,6,7,'R'],g6:{components:1,coverage:[0.15,0.55],levels:3,mark:12},T:0.64,motifs:{}};
  const first=parseThresholds({...base,status:{G6:'report',G8:'gate',M:'gate'}});
  assert.ok(first.status.Mr==='report'&&gating(first,'M',1)&&!gating(first,'Mr',1),'M gating with Mr left out: a structural flag blocks, a raster flag reports');
  assert.throws(()=>parseThresholds({...base,status:{G6:'report',G8:'gate',M:'report',Mr:'gate'}}),/gates only once M/,'planted: Mr gating while M reports is refused');
  assert.ok(!gating(first,'G6',1)&&!gating({...first,status:{...first.status,G6:'gate'}},'G6',7),'G6 reports for every batch g6ReportOnly lists, even once its status says gate');
  /* thresholds.json, adopted on the integrator's call 3 of 22 Oct: G6 reports for every batch until the engine mask run
     agrees; M gates and Mr reports until that run (call 10) */
  const adopted=join(RASTER_DIR,'thresholds.json');
  assert.ok(existsSync(adopted)&&th.source===adopted,`${adopted} is adopted and read`);
  assert.ok(th.status.M==='gate'&&th.status.Mr==='report'&&th.status.G6==='report',`call 3: M gates, Mr and G6 report (${statusLine(th)})`);
  /* each known near-neighbour still measures as recorded, at or above its motif's threshold, and is not that motif;
     call 3 records vector_store against the bot reference sandbox. Planted: a misrecorded one, a reference recorded as
     its own near-neighbour, and one under its threshold each fail */
  const nn=(list:typeof th.nearNeighbours,thr=th.motifs)=>nearNeighbourProblems(list,motifs,lib,{T,thresholds:thr});
  assert.deepEqual(nn(th.nearNeighbours),[],`${adopted}: its near-neighbours measure as recorded`);
  assert.ok(th.nearNeighbours.some(n=>n.motif==='bot'&&n.icon==='vector_store'&&n.reference==='sandbox'),'call 3: vector_store is recorded as the bot motif\'s known near-neighbour');
  const vs=th.nearNeighbours.find(n=>n.icon==='vector_store')!;
  assert.match(nn([{...vs,sim:0.6}]).join('\n'),/not the recorded 0\.6/,'planted: a near-neighbour whose similarity is misrecorded fails');
  assert.match(nn([{...vs,icon:'swarm'}]).join('\n'),/outside bot's references/,'planted: a reference icon recorded as its own motif\'s near-neighbour fails');
  assert.match(nn([vs],{...th.motifs,bot:0.69}).join('\n'),/under bot's threshold 0\.69/,'planted: a near-neighbour under its motif\'s threshold fails');
 }
 const check=(name:string,spec:ShapeSpec,meta:SidecarText)=>{
  const key=`shape:${name}`,six=g6(art.get(KIT_SHAPE_NAMES[name])!,spec,meta.mark,th.g6),eight=g8(key,meta,pool,T);
  const flags=motifFlags(spec,meta,pool.get(key)!,lib,{motifs,T,thresholds:th.motifs});
  return {issues:[...six.issues,...eight.issues,...flags.map(f=>({gate:motifGate(f),message:f.reason}))],nearest:eight.nearest};
 };
 for(const name of SPIKE){
  const spec=KIT_SHAPES[KIT_SHAPE_NAMES[name]],r=check(name,spec,{object:spec.label,useWhen:'',distinguish:''});
  console.log(`  raster, reported: ${name.padEnd(13)} ${r.issues.length?say(r.issues as RasterIssue[]):'pass'}; nearest ${r.nearest.map(n=>`${n.id} ${n.sim.toFixed(2)}`).join(', ')}`);
 }
 const approvals=readApprovals();
 for(const name of P3_NAMES){
  const file=join('assets/shapes',`${name}.meta.json`);
  assert.ok(existsSync(file),`${name} has a sidecar (${file})`);
  /* the batch that approved it decides G6 (D6) */
  const r=check(name,KIT_SHAPES[KIT_SHAPE_NAMES[name]],readJson(file) as SidecarText),batch=decisionsOf(approvals,name).filter(d=>d.decision.verdict==='approve').pop()?.batch;
  const hard=r.issues.filter(i=>gating(th,i.gate,batch)),soft=r.issues.filter(i=>!hard.includes(i));
  assert.deepEqual(hard,[],`${name} passes the raster gates that gate it (${statusLine(th)})`);
  if(soft.length)console.log(`  raster, report-only: ${name} ${say(soft as RasterIssue[])}`);
 }
 console.log(`  raster gates: ${statusLine(th)} (thresholds: ${th.source}); T = ${T}; G6 ${JSON.stringify(th.g6)}; the planted controls failed as they should; ${P3_NAMES.length} P3 ids`);
 ok();
}

// ---- Review records (WS-Bb; D33, 3.17). Planted records first; then every record and brief on disk, and every P3
//      registry id, which must have a complete record whose last round's spec is the approved one.
{
 const approvals=readApprovals(),rows=craftRows();
 for(const r of ['C01','C02','C03','C04','C05','C06','C07'])assert.ok(rows.has(r),`AUTHORING.md holds the seed row ${r}`);
 const sha=(c:string)=>c.repeat(64);
 const rnd=(cycle:number,n:number):ShapeReview['rounds'][number]=>({cycle,n,at:'2026-10-21',specSha256:sha('a'),artSha256:sha('b'),gates:{G6:{pass:true,issues:0}},
  sheet:`outputs/p3-drafts/planted/r${n}.png`,crops:`outputs/p3-drafts/planted/r${n}-crops.png`,findings:[{row:'C01',where:'band',note:'its ends pass the silhouette'}],improved:[],regressed:[],tokens:0,minutes:0});
 const rec=(cycles:ShapeReview['cycles'],rounds:ShapeReview['rounds'],extra:Partial<ShapeReview>={}):ShapeReview=>({name:'planted',briefSha256:sha('c'),exemplars:['gavel'],cycles,rounds,...extra});
 const batch=(n:number,decisions:Approvals['batches'][number]['decisions'])=>({batch:n,sheet:`outputs/p3-review/batch-${n}.html`,sheetSha256:sha('d'),reviewedBy:'founder',at:'2026-11-10',decisions});
 const voted:Approvals={batches:[batch(1,{planted:{verdict:'redraw',note:'the film edge is lost at 32 px'}})]};
 const approved=(spec:string,stuck=false):Approvals=>({batches:[...voted.batches,batch(2,{planted:{verdict:'approve',specSha256:spec,artSha256:sha('b'),floats:[],...(stuck?{stuck}:{})}})]});
 const problems=(raw:unknown,ctx:Partial<RecordContext>={})=>recordProblems('planted',raw,{approvals:voted,rows,...ctx}).join('\n');
 const first={cycle:1,opened:'first'} as const,redraw={cycle:2,opened:'redraw',batch:1} as const,four=[1,2,3,4].map(n=>rnd(1,n));
 const named=(cycle:number,n:number,extra:Partial<NonNullable<ShapeReview['nameIt']>>={}):Partial<ShapeReview>=>({outcome:'staged',
  nameIt:{at:'2026-10-21',cycle,n,artSha256:sha('b'),px24:['film'],px32:['film roll'],px64:['film roll'],hit64:true,collisions:[],...extra}});
 assert.match(problems(undefined,{registered:true}),/no review record/,'planted: a P3 id with no record fails');
 assert.equal(problems(rec([first],four)),'','four rounds in cycle 1 pass');
 assert.match(problems(rec([first],[...four,rnd(1,5)])),/cycle 1 has 5 rounds; at most 4/,'planted: a fifth round in cycle 1 fails');
 assert.equal(problems(rec([first,redraw],[...four,rnd(2,1)])),'','a record whose cycle 1 used all 4 rounds passes with a new cycle at round 1');
 assert.match(problems(rec([first,redraw],[...four,rnd(2,1),rnd(2,2),rnd(2,3)])),/cycle 2 has 3 rounds; at most 2/,'planted: a third round in a redraw cycle fails');
 assert.match(problems(rec([first,redraw],[...four,rnd(2,1)]),{approvals:{batches:[]}}),/no redraw verdict in batch 1/,'planted: a cycle with no opening verdict fails');
 assert.match(problems(rec([first,{cycle:2,opened:'floor',batch:'R'}],[...four,rnd(2,1)])),/floor failure/,'planted: a floor cycle with no blind-naming result fails');
 assert.match(problems(rec([first,{cycle:2,opened:'stuck',batch:1}],[...four,rnd(2,1)])),/directed redraw of a stuck spec/,'planted: a stuck cycle opened by a plain redraw fails');
 {/* each later cycle cites its own opening */
  const two=rnd(2,2),again={cycle:3,opened:'redraw',batch:1} as const,thrice=[...four,rnd(2,1),two,rnd(3,1),rnd(3,2)];
  assert.match(problems(rec([first,redraw,again],thrice)),/cites batch 1, whose verdict already opened cycle 2/,'planted: two cycles opened by one redraw verdict fail');
  const later:Approvals={batches:[...voted.batches,batch(3,{planted:{verdict:'redraw',note:'still lost at 32 px'}})]};
  assert.equal(problems(rec([first,redraw,{...again,batch:3}],thrice),{approvals:later}),'','a third cycle opened by a later batch\'s redraw verdict passes');
  assert.match(problems(rec([first,{...redraw,batch:3},{...again,batch:1}],thrice),{approvals:later}),/cites batch 1, earlier than cycle 2's batch 3/,'planted: a cycle citing an earlier batch than the cycle before it fails');
  const floor={cycle:2,opened:'floor',batch:'R'} as const,floors=new Set(['planted']);
  assert.equal(problems(rec([first,floor],[...four,rnd(2,1)]),{floors}),'','a floor cycle with its blind-naming result passes');
  assert.match(problems(rec([first,floor,{cycle:3,opened:'floor'}],thrice),{floors}),/second floor-failure cycle/,'planted: a second floor-failure cycle fails');
 }
 {/* the name-it hit is of the last round */
  const ok={registered:true,approvals:approved(sha('a'))};
  assert.match(problems(rec([first],four,{outcome:'staged'}),ok),/staged with no 64 px name-it hit/,'planted: a staged record with no name-it fails');
  assert.match(problems(rec([first],four,named(1,3)),ok),/name-it hit of round 1\.3, not of its last round 1\.4/,'planted: a staged record whose name-it predates its last round fails');
  assert.match(problems(rec([first,redraw],[...four,rnd(2,1)],named(1,4))),/name-it hit of round 1\.4, not of its last round 2\.1/,'planted: a redraw cycle staged on cycle 1\'s name-it hit fails');
  assert.match(problems(rec([first],four,named(1,4,{hit64:false})),ok),/staged with no 64 px name-it hit/,'planted: a staged record whose name-it missed fails');
  assert.match(problems(rec([first],four,named(1,4,{artSha256:sha('f')})),ok),/saw art f{12}, not round 1\.4's/,'planted: a name-it of other art than its round\'s fails');
  assert.match(problems(rec([first],four,named(1,5)),ok),/round 1\.5, which the record does not hold/,'planted: a name-it of a round the record does not hold fails');
 }
 {/* a ruling on a pre-screen (integrator log, 23 Oct 2026, evening, call 3): where there is one it decides, and only a
     sound hit at 64 px stages: one guess, word for word, whose head noun is on the item's draft list and is not a
     shared class word. --stage reads the same nameItHit */
  const lists:DraftLists={sharedClass:['molecule','cell'],items:{planted:{synonyms:['syringe','x-ray','plate of food']}}};
  const ok={registered:true,approvals:approved(sha('a')),lists};
  const ruling=(a:Pick<Adjudication,'verdict'|'guesses'>&Partial<Adjudication>):Adjudication=>({by:'the integrator',at:'2026-10-23',source:'docs/strategy/p3-integrator-log.md, 23 Oct 2026, evening (planted)',px:64,rule:'the object as the head noun counts; a class word alone never does',...a});
  const ruled=(px64:string[],a?:Adjudication,hit64=false)=>named(1,4,{px64,hit64,...(a?{adjudication:a}:{})});
  const staged=(x:Partial<ShapeReview>)=>problems(rec([first],four,x),ok);
  const stages=(x:Partial<ShapeReview>)=>nameItHit('planted',x.nameIt!,lists).hit;
  const exact=ruled(['syringe with blood']);
  assert.match(staged(exact),/staged with no 64 px name-it hit .*no ruling makes one a hit/,'planted: an unadjudicated non-exact guess does not stage');
  assert.equal(stages(exact),false,'planted: --stage refuses an unadjudicated non-exact guess');
  const hit=ruled(['syringe with blood','pipette'],ruling({verdict:'hit',guesses:['syringe with blood'],head:'syringe'}));
  assert.equal(staged(hit),'','a ruling of a hit on the object as head noun, at 64 px, stages');
  assert.equal(stages(hit),true,'--stage accepts an adjudicated hit');
  const xray=ruled(['x-ray of a bone'],ruling({verdict:'hit',guesses:['x-ray of a bone'],head:'x-ray'}));
  assert.equal(staged(xray),'','a head noun of two folded words (x-ray) stages');
  const classWord=ruled(['molecule (two atoms bonded)'],ruling({verdict:'hit',guesses:['molecule (two atoms bonded)'],head:'molecule'}));
  assert.match(staged(classWord),/"molecule" is a shared class word/,'planted: a ruling of a hit that names a class word only does not stage');
  assert.equal(stages(classWord),false,'planted: --stage refuses a ruling that names a class word only');
  assert.match(staged(ruled(['pipette or dropper'],ruling({verdict:'hit',guesses:['pipette or dropper'],head:'pipette'}))),/"pipette" is not on planted's draft synonym list/,'planted: a ruling whose head noun is on no list does not stage');
  assert.match(staged(ruled(['syringe with blood'],ruling({verdict:'hit',guesses:['syringe with blood'],head:'needle'}))),/"needle" is not words of the guess/,'planted: a head noun that is not in the guess does not stage');
  assert.match(staged(ruled(['syringe with blood'],ruling({verdict:'hit',guesses:['a syringe'],head:'syringe'}))),/cites "a syringe", which is not a 64 px guess word for word/,'planted: a ruling on a guess the pre-screen did not give does not stage');
  assert.match(staged(ruled(['syringe with blood','syringe'],ruling({verdict:'hit',guesses:['syringe with blood','syringe'],head:'syringe'}))),/a hit rules on one guess, not 2/,'planted: a hit on two guesses at once fails');
  assert.match(staged(named(1,4,{px24:['plate of food here'],px64:['dumpling'],hit64:false,adjudication:ruling({px:24,verdict:'hit',guesses:['plate of food here'],head:'plate of food'})})),
   /ruled a 24 px guess a hit; staging needs a hit at 64 px/,'planted: a ruling of a hit at 24 px does not stage');
  assert.match(staged(ruled(['syringe'],ruling({verdict:'miss',guesses:['syringe']}),true)),/ruled it a miss/,'planted: a ruling of a miss over an exact hit does not stage');
  assert.match(staged(ruled(['syringe'],ruling({verdict:'miss',guesses:['syringe'],head:'syringe'}))),/a miss names no head noun/,'planted: a miss that names a head noun fails');
  assert.match(problems(rec([first],four,hit),{...ok,lists:undefined}),/no draft lists to hold the head noun to/,'planted: a ruling of a hit with no draft lists to check it fails');
  /* only the integrator or the owner rules, and a ruling cites where it is written down (the picture and process
     reviews of 25 Oct: a builder's own ruling staged syringe) */
  const self=ruled(['syringe with blood'],ruling({by:'the builder',verdict:'hit',guesses:['syringe with blood'],head:'syringe'}));
  assert.match(staged(self),/ruled by "the builder"; only the integrator or the owner rules/,'planted: a builder\'s own ruling of a hit does not stage');
  assert.equal(stages(self),false,'planted: --stage refuses a builder\'s own ruling');
  assert.match(staged(ruled(['syringe with blood'],ruling({source:'my notes',verdict:'hit',guesses:['syringe with blood'],head:'syringe'}))),/cites no integrator-log entry/,'planted: a ruling that cites no integrator-log entry does not stage');
  assert.match(staged(ruled(['syringe with blood'],ruling({source:'assets/shapes/approvals.json, batch 1',verdict:'hit',guesses:['syringe with blood'],head:'syringe'}))),/cites no integrator-log entry/,'planted: the integrator\'s ruling cites the log, not approvals.json');
  assert.equal(staged(ruled(['syringe with blood'],ruling({by:'the owner',source:'assets/shapes/approvals.json, batch 1',verdict:'hit',guesses:['syringe with blood'],head:'syringe'}))),'','the owner\'s ruling may cite a batch of approvals.json');
  /* the cited date is a day of the calendar and heads an entry of the log (the process review of 29 Oct: "30 Feb 2099:
     no such entry" passed) */
  const dated=(source:string)=>ruled(['syringe with blood'],ruling({source,verdict:'hit',guesses:['syringe with blood'],head:'syringe'}));
  const log=logDatesOf('# P3 integrator log\n### Calls made on 21 Oct 2026\nbody text of 22 Oct 2026, not a heading\n## 23 Oct 2026, evening: batches 1-2\n');
  assert.deepEqual([...log].sort(),['21 Oct 2026','23 Oct 2026'],'logDatesOf reads the dates of headings only');
  assert.match(staged(dated('docs/strategy/p3-integrator-log.md, 30 Feb 2099: no such entry')),/cites 30 Feb 2099, which is no day of the calendar/,'planted: a ruling that cites 30 Feb fails');
  assert.match(problems(rec([first],four,dated('docs/strategy/p3-integrator-log.md, 22 Oct 2026: a body line')),{...ok,logDates:log}),/no heading of docs\/strategy\/p3-integrator-log\.md is dated 22 Oct 2026/,'planted: a ruling that cites a date no heading of the log carries fails');
  assert.equal(nameItHit('planted',dated('docs/strategy/p3-integrator-log.md, 22 Oct 2026: a body line').nameIt!,lists,log).hit,false,'planted: --stage refuses a ruling dated by no heading of the log');
  assert.equal(problems(rec([first],four,dated('docs/strategy/p3-integrator-log.md, 23 Oct 2026, evening, call 3')),{...ok,logDates:log}),'','a ruling that cites a heading\'s date passes');
  /* the exact score is recomputed, never taken as typed (the process review of 25 Oct: hit64 set by hand staged) */
  assert.match(staged(ruled(['mashed potatoes with herb garnish'],undefined,true)),/hit64 is true, but its 64 px guesses score false/,'planted: a hit64 set by hand over guesses that miss fails');
  assert.match(staged(ruled(['syringe'],ruling({verdict:'miss',guesses:['syringe']}),false)),/hit64 is false, but its 64 px guesses score true/,'planted: a hit64 cleared by hand over an exact guess fails');
  /* earlier pre-screens keep their rounds and their order */
  const early=(cycle:number,n:number)=>({...named(cycle,n).nameIt!,adjudication:ruling({verdict:'miss',guesses:['film roll']})});
  assert.equal(staged({...hit,earlierNameIt:[early(1,2),early(1,3)]}),'','earlier pre-screens of earlier rounds, each with a ruling, pass');
  assert.match(staged({...hit,earlierNameIt:[early(1,3),early(1,2)]}),/the pre-screen of round 1\.2 is recorded after the one of a later round, 1\.3/,'planted: earlier pre-screens out of order fail');
  assert.match(staged({...hit,earlierNameIt:[early(1,6)]}),/round 1\.6, which the record does not hold/,'planted: an earlier pre-screen of a round the record does not hold fails');
  assert.match(staged({...hit,earlierNameIt:[{...early(1,2),adjudication:ruling({verdict:'hit',guesses:['dog'],head:'dog'})}]}),/ruling on round 1\.2's pre-screen: it cites "dog"/,'planted: an unsound ruling on an earlier pre-screen fails');
 }
 assert.match(problems(rec([first],[rnd(1,1),rnd(1,3)])),/should be 1\.2/,'planted: a skipped round fails');
 {/* a round names its own name-it render (the file of its name, tag and spec); tokens and minutes may be unmeasured */
  const own=nameItRender('planted','r2',sha('a'));
  assert.equal(problems(rec([first],[{...rnd(1,1),nameItRender:nameItRender('planted','r1',sha('a'))},{...rnd(1,2),nameItRender:own,tokens:null,minutes:null}])),'','rounds that name their own name-it renders, one unmeasured, pass');
  assert.match(problems(rec([first],[rnd(1,1),{...rnd(1,2),nameItRender:nameItRender('planted','r1',sha('a'))}])),/round 1\.2 records the name-it render .*, not its own/,'planted: a round that names another round\'s name-it render fails');
  assert.match(problems(rec([first],[{...rnd(1,1),nameItRender:nameItRender('other','r1',sha('a'))}])),/round 1\.1 records the name-it render/,'planted: a round that names another shape\'s name-it render fails');
 }
 {/* the critic's reading of its views (D33 items 2 and 4; the process review of 29 Oct: batch 4's round 1.2 records
     said "read in the skill's order" of crops, 256 px columns and exemplars that were never opened). From
     READING_FROM, a critiqued last round notes each exemplar, each crop by the round's own number, and each state */
  const js:JunctionRef[]=[{k:1,kind:'contact',parts:['lid','pot']},{k:2,kind:'end',parts:['steam']}];
  const reading={exemplars:[{name:'gavel',note:'a cylinder head on a cylinder handle, each seated flush'}],
   junctions:[{k:1,kind:'contact' as const,parts:['lid','pot'],note:'the lid sits on the rim, no gap'},{k:2,kind:'end' as const,parts:['steam'],note:'the end lands on the lid'}],
   tones:{light:'faces apart',dark:'faces apart','light-active':'the lid tints','dark-active':'the lid tints','mono-light':'faces apart','mono-dark':'the lid reads on the pot'}};
  const late=(x:Partial<ShapeReview['rounds'][number]>={})=>({...rnd(1,1),at:READING_FROM,...x});
  const read=(x:Partial<ShapeReview['rounds'][number]>,ctx:Partial<RecordContext>={junctions:js})=>problems(rec([first],[late(x)]),ctx);
  assert.equal(problems(rec([first],[{...rnd(1,1),at:'2026-10-25'}])),'','a critiqued round before READING_FROM needs no reading');
  assert.equal(read({findings:[],improved:[],regressed:[]}),'','a round of READING_FROM not critiqued yet passes');
  assert.match(read({}),/round 1\.1 is critiqued but holds no reading of its views/,'planted: a critiqued round of 29 Oct with no reading fails (batch 4\'s round 1.2 as it was)');
  assert.equal(read({reading}),'','a reading with a note on each exemplar, each crop and each state passes');
  assert.match(read({reading:{...reading,junctions:reading.junctions.slice(0,1)}}),/no note on crop #2 end steam/,'planted: a reading that skips a crop fails');
  assert.match(read({reading:{...reading,junctions:[...reading.junctions,{k:3,kind:'contact',parts:['h','p'],note:'seated'}]}}),/notes crop #3, which the round does not have/,'planted: a reading of a crop the round does not have fails');
  assert.match(read({reading:{...reading,junctions:[reading.junctions[0],{...reading.junctions[1],parts:['lid']}]}}),/calls crop #2 end lid, but the round's crop is #2 end steam/,'planted: a crop note under another crop\'s parts fails');
  assert.match(read({reading:{...reading,junctions:[...reading.junctions,reading.junctions[0]]}}),/notes crop #1 twice/,'planted: a crop noted twice fails');
  assert.match(read({reading:{...reading,exemplars:[]}}),/no note on the exemplar gavel/,'planted: a reading that skips an exemplar fails');
  assert.match(read({reading:{...reading,exemplars:[...reading.exemplars,{name:'leaf',note:'a plate on a ground'}]}}),/notes leaf, which is not one of the record's exemplars/,'planted: a note on an exemplar the record does not name fails');
  const five=Object.fromEntries(Object.entries(reading.tones).filter(([k])=>k!=='mono-dark'));
  assert.match(read({reading:{...reading,tones:five as typeof reading.tones}}),/reading\.tones\.mono-dark/,'planted: a reading that skips a state of the 256 px column fails');
  assert.match(problems(rec([first],[late({reading}),late({n:2})]),{junctions:js}),/round 1\.2 is critiqued but holds no reading/,'planted: a reading on an earlier round does not cover the last one');
  const was={findings:rnd(1,1).findings,improved:[],regressed:[]};
  assert.equal(read({reading,corrections:[{at:READING_FROM,why:'the views were not opened',was}]}),'','a corrected critique keeps the one it replaced, with the day and why');
  assert.match(read({reading,corrections:[{at:READING_FROM,why:'',was}]}),/corrections\.0\.why/,'planted: a correction that says no why fails');
  /* the model-check pack's refusals (the process review of 29 Oct: they were tried by hand only) */
  const th=thresholds(),plists:DraftLists={sharedClass:['cell'],items:{planted:{synonyms:['stock pot']}}};
  const drawn={specSha256:sha('a'),artSha256:sha('b')},refuse=(r:ShapeReview,o:Partial<Parameters<typeof packRefusal>[4]>={},d=drawn)=>packRefusal('planted','4',r,d,{th,lists:plists,...o});
  assert.equal(refuse(rec([first],[rnd(1,1)])),undefined,'a drawn, gated, listed round of 21 Oct goes in a pack');
  assert.match(refuse(rec([first],[]))??'',/planted has no round/,'planted: a draft with no round is refused');
  assert.match(refuse(rec([first],[rnd(1,1)]),{},{...drawn,specSha256:sha('e')})??'',/is not round 1\.1's drawing/,'planted: a draft whose spec changed after its last round (a stale draft) is refused');
  assert.match(refuse(rec([first],[rnd(1,1)]),{},{...drawn,artSha256:sha('e')})??'',/is not round 1\.1's drawing/,'planted: a draft whose art changed after its last round is refused');
  assert.match(refuse(rec([first],[{...rnd(1,1),gates:{G10:{pass:false,issues:1}}}]))??'',/round 1\.1 fails G10/,'planted: a round with a blocking gate is refused');
  assert.equal(refuse(rec([first],[{...rnd(1,1),gates:{G6:{pass:false,issues:1}}}])),undefined,'a G6 failure in a batch where G6 reports does not block the pack');
  assert.match(refuse(rec([first],[late({findings:[],improved:[],regressed:[]})]))??'',/round 1\.1 has no critique yet/,'planted: a round of 29 Oct with no critique is refused');
  assert.match(refuse(rec([first],[late()]),{junctions:js})??'',/round 1\.1 is not read yet/,'planted: a round of 29 Oct not read is refused (batch 4\'s round 1.2 as it was)');
  assert.match(refuse(rec([first],[late({reading:{...reading,junctions:reading.junctions.slice(1)}})]),{junctions:js})??'',/no note on crop #1 contact lid on pot/,'planted: a round read short of a crop is refused');
  assert.equal(refuse(rec([first],[late({reading})]),{junctions:js}),undefined,'a round of 29 Oct read view by view goes in a pack');
  assert.match(refuse(rec([first],[rnd(1,1)]),{lists:{sharedClass:[],items:{}}})??'',/no draft synonym list for planted/,'planted: an item with no draft list is refused');
  const tmp=mkdtempSync(join(tmpdir(),'mc-pack-'));
  try{
   const packs=(label:string,targets:string[])=>{try{modelCheckPack(tmp,label,targets);return 'made';}catch(e){return (e as Error).message;}};
   assert.match(packs('4-r2',['4/podium']),/named <batch>-c<check>/,'planted: a pack named by drawing round (4-r2) is refused');
   assert.match(packs('4-c3',['4/podium']),/named <batch>-c<check>/,'planted: a third check (c3) is refused: an item under the floor twice is retired');
   assert.match(packs('3-c1',['4/podium']),/4\/podium is in batch 4, not the pack's batch 3/,'planted: a draft of another batch is refused');
   assert.match(packs('4-c1',['4/podium','4/podium']),/a name is given twice/,'planted: a name given twice is refused');
   mkdirSync(join(tmp,'4-c1'));
   assert.match(packs('4-c1',['4/podium']),/is already there; move it away first/,'planted: a pack folder that is already there is refused');
   assert.deepEqual(readdirSync(join(tmp,'4-c1')),[],'a refused pack writes nothing');
  }finally{rmSync(tmp,{recursive:true,force:true});}
 }
 assert.match(problems(rec([first],[{...rnd(1,1),findings:[{row:'C99',where:'lid',note:'a row that does not exist'}]}])),/cites C99/,'planted: a finding that cites no craft row fails');
 assert.match(problems(rec([first],four,named(1,4)),{registered:true,approvals:approved(sha('e'))}),/last round's spec .* is not the approved one/,'planted: a last round whose spec is not the approved one fails');
 {const art={...voted,batches:[...voted.batches,batch(2,{planted:{verdict:'approve',specSha256:sha('a'),artSha256:sha('e'),floats:[]}})]};
  assert.match(problems(rec([first],four,named(1,4)),{registered:true,approvals:art}),/last round's art .* is not the approved one/,'planted: a last round whose art is not the approved one fails');}
 assert.equal(problems(rec([first],four,named(1,4)),{registered:true,approvals:approved(sha('a'))}),'','a staged record approved on its last round, with its name-it hit, passes');
 assert.match(problems(rec([first],four,{outcome:'stuck'}),{registered:true,approvals:approved(sha('a'))}),/approved as stuck/,'planted: a stuck outcome without a stuck verdict fails');
 assert.equal(problems(rec([first],four,{outcome:'stuck'}),{registered:true,approvals:approved(sha('a'),true)}),'','a stuck spec approved as stuck passes');
 assert.match(problems(rec([first],[rnd(1,1)],{outcome:'stuck'})),/stuck after 1 of cycle 1's 4 rounds/,'planted: stuck before the cap fails');
 /* name-it scoring folds case, articles and plurals alike on both sides */
 for(const [a,b] of [['bus','buses'],['glass','glasses'],['box','boxes'],['watch','watches'],['brush','brushes'],['horse','horses'],['nurse','nurses'],
  ['virus','viruses'],['battery','batteries'],['pie','pies'],['The Pill','pills'],['a fire truck','Fire trucks']])assert.equal(fold(a),fold(b),`${a} and ${b} fold alike`);
 assert.notEqual(fold('glass'),fold('gas'),'planted: glass and gas fold apart');
 const records=recordFiles(),lists=readLists(),logDates=readLogDates();
 assert.ok(logDates?.has('23 Oct 2026'),`${LOG_FILE} is there, and its headings carry the dates rulings cite`);
 /* each record's reading is held to its last round's own crops, while the draft on disk is that round's drawing */
 const folderOf=new Map<string,string>();
 if(existsSync(DRAFTS_DIR))for(const b of readdirSync(DRAFTS_DIR))for(const f of readdirSync(join(DRAFTS_DIR,b)))if(f.endsWith('.json')&&!f.endsWith('.meta.json'))folderOf.set(f.slice(0,-5),b);
 let readings=0,heldToCrops=0;
 for(const f of records){
  const n=f.slice(0,-5),raw=readJson(join(REVIEWS_DIR,f)),r=reviewSchema.safeParse(raw),last=r.success?r.data.rounds[r.data.rounds.length-1]:undefined;
  const reads=last!==undefined&&needsReading(last),junctions=reads&&folderOf.has(n)?lastRoundJunctions(folderOf.get(n)!,n,last):undefined;
  if(reads)readings++;
  if(junctions)heldToCrops++;
  assert.deepEqual(recordProblems(n,raw,{approvals,rows,lists,logDates,...(junctions?{junctions}:{})}),[],`${REVIEWS_DIR}/${f} is well formed`);
 }
 const briefs=existsSync(BRIEFS_DIR)?readdirSync(BRIEFS_DIR).filter(f=>f.endsWith('.json')):[];
 for(const f of briefs){const b=briefSchema.parse(readJson(join(BRIEFS_DIR,f)));assert.equal(`${b.name}.json`,f,`${BRIEFS_DIR}/${f} is the brief of ${b.name}`);}
 /* drafts (D33 step 1): draftProblems, which shape-draft also runs. Planted drafts first, so the check is shown to
    fire even when no draft is on disk */
 {
  const spec={kit:2,label:'Probe',family:'teal',parts:[{p:'box',id:'body',at:[-10,-10,-10],size:[20,20,20]}]};
  const meta={name:'probe',object:'a probe box',useWhen:'a planted draft',distinguish:'a plain box',domains:['science'],fallbackIcon:'concept_card',kind:'external',mark:'body'};
  const brief={name:'probe',object:'a probe box',distinguish:'a plain box',motion:{verb:'lift',meaning:'a hop'},parts:[{id:'body',job:'the box'}],accents:[],techniques:[]};
  const disc={p:'plate',id:'disc',at:[0,0,-26],plane:'uv',profile:{shape:'stadium',w:30,h:30},t:2};
  const person={...spec,label:'Person',family:'violet',parts:[disc,{p:'figure',id:'person',pose:'stand',on:'disc',prop:'toque'}]};
  const run=(o:{spec?:unknown;meta?:unknown;brief?:unknown})=>draftProblems('probe',{spec,meta,brief,...o}).join('\n');
  assert.equal(run({}),'','a planted draft with its sidecar and brief passes');
  assert.match(run({meta:{...meta,fallbackIcon:'no_such_icon'}}),/sidecar fails its schema: fallbackIcon/,'planted: a sidecar with an unknown fallbackIcon fails');
  assert.match(run({meta:{...meta,name:'other'}}),/the sidecar is other's/,'planted: a sidecar that names another shape fails');
  assert.match(draftProblems('probe',{spec,meta}).join('\n'),/no brief/,'planted: a draft with no brief fails');
  assert.match(run({brief:{...brief,object:'a probe crate'}}),/is not the brief's/,'planted: a sidecar whose object differs from the brief\'s fails');
  assert.match(run({meta:{...meta,mark:'lid'}}),/names no part/,'planted: a sidecar mark that names no part fails');
  assert.match(run({spec:person,meta:{...meta,mark:'disc'}}),/is not the figure/,'planted: a figure shape whose mark names a larger part fails');
  assert.equal(run({spec:person,meta:{...meta,mark:'person'}}),'','a figure shape whose mark is the figure passes');
 }
 const drafts=existsSync(DRAFTS_DIR)?readdirSync(DRAFTS_DIR).sort().flatMap(b=>readdirSync(join(DRAFTS_DIR,b)).filter(f=>f.endsWith('.json')&&!f.endsWith('.meta.json')).sort().map(f=>join(DRAFTS_DIR,b,f))):[];
 /* each draft sits in the folder of its batch in spec-list.json (the integrator's mirror of Appendix A, read only), or
    in R, the redraw round; the preview's two figures are batch 2's (call 2 of 22 Oct: the folders follow the batches) */
 const planned=(readJson('scripts/fixtures/resolver/spec-list.json') as {batches:Record<string,string[]>}).batches;
 {/* planted first, with a planted list, so the check is shown to fire whatever the real list holds */
  const list={'1':['syringe'],'2':['person_medic','person_chef'],P:['person_medic','person_chef']};
  assert.equal(draftFolderProblem('1','syringe',list),undefined,'planted: a batch-1 draft in drafts/1/ passes');
  assert.equal(draftFolderProblem('R','syringe',list),undefined,'planted: a draft in the redraw round, drafts/R/, passes');
  assert.equal(draftFolderProblem('2','person_medic',list),undefined,'planted: a preview figure in drafts/2/ passes');
  assert.match(draftFolderProblem('2','syringe',list)??'',/^syringe is in batch 1 of spec-list\.json, not in folder 2$/,'planted: a batch-1 draft in drafts/2/ fails');
  assert.match(draftFolderProblem('P','person_medic',list)??'',/^person_medic is in batch 2 of spec-list\.json, not in folder P$/,'planted: a preview figure in drafts/P/ fails');
  assert.match(draftFolderProblem('1','no_such_spec',list)??'',/^no_such_spec is in no batch of spec-list\.json, not in folder 1$/,'planted: a draft whose name is not on spec-list.json fails');
  assert.match(draftFolderProblem('8','syringe',list)??'',/not in folder 8$/,'planted: a draft in a folder that is no batch fails');
 }
 const misplaced:string[]=[];
 for(const f of drafts){
  const n=basename(f,'.json'),side=f.replace(/\.json$/,'.meta.json'),brief=join(BRIEFS_DIR,`${n}.json`),read=(x:string)=>existsSync(x)?readJson(x):undefined;
  assert.deepEqual(draftProblems(n,{spec:readJson(f),meta:read(side),brief:read(brief)}),[],`${f}, its sidecar and its brief are well formed`);
  const wrong=draftFolderProblem(basename(join(f,'..')),n,planned);
  if(wrong)misplaced.push(`${f}: ${wrong}`);
 }
 assert.deepEqual(misplaced,[],'each draft sits in its spec-list.json batch folder, or in R');
 /* the draft synonym lists (D7): names on spec-list.json, each synonym in one list only, no shared class word */
 {
  const sl=readJson('scripts/fixtures/resolver/spec-list.json') as {persons:string[];specs:string[]},names=new Set([...sl.persons,...sl.specs]);
  const base={sharedClass:['cell','person'],items:{syringe:{synonyms:['syringe','jab']},immune_cell:{synonyms:['white blood cell']}}};
  assert.deepEqual(itemsProblems(base,names),[],'planted: two clean lists pass');
  assert.match(itemsProblems({...base,items:{...base.items,syringe:{synonyms:['syringe','white blood cells']}}},names).join('\n'),/also in syringe's list|also in immune_cell's list/,'planted: a synonym in two lists (after folding plurals) fails');
  assert.match(itemsProblems({...base,items:{...base.items,immune_cell:{synonyms:['Cells']}}},names).join('\n'),/shared class word/,'planted: a shared class word fails');
  assert.match(itemsProblems({...base,items:{...base.items,no_such_spec:{synonyms:['thing']}}},names).join('\n'),/not a name on spec-list/,'planted: an item off the spec list fails');
  if(existsSync(ITEMS_FILE))assert.deepEqual(itemsProblems(readJson(ITEMS_FILE),names),[],`${ITEMS_FILE}'s draft lists are unique and name no shared class`);
 }
 for(const n of P3_NAMES){const f=join(REVIEWS_DIR,`${n}.json`);assert.deepEqual(recordProblems(n,existsSync(f)?readJson(f):undefined,{approvals,rows,lists,registered:true}),[],`${n} has a complete review record`);}
 console.log(`  review records: ${records.length} records (${readings} last rounds from ${READING_FROM} with a reading of their views, ${heldToCrops} of them held to their round's own crops), ${briefs.length} briefs and ${drafts.length} drafts on disk (each draft with its sidecar and brief, in its spec-list.json batch folder), ${P3_NAMES.length} P3 registry ids; the planted records, drafts, draft folders and synonym lists failed as they should`);
 ok();
}

console.log(`check-shapes: ${checks} groups passed; ${ids.length} registry shapes (${Object.keys(KIT_SHAPE_NAMES).length} current) in ${(performance.now()-t0).toFixed(0)} ms`);
