import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {GOLDEN_FILE,REGISTRY_FILE,artDigest,buildRegistry,type Golden} from './build-shapes.ts';
import {nodeSha256} from './lib/shape-hash.ts';
import {COMPILERS,CURVE_TOL,compileReport,compileShape,shapeArt} from '../lib/shapes/compile.ts';
import {canonicalJson,csIdOf} from '../lib/shapes/id.ts';
import {createKit,type PathSeg,type Pt} from '../lib/shapes/kit/isogen.ts';
import {polyP,primitives,tone,type V2} from '../lib/shapes/kit/primitives.ts';
import {pruneShapes} from '../lib/shapes/prune.ts';
import {KIT_SHAPES,KIT_SHAPE_NAMES,MAX_SHAPES,assertShapes,shapeById} from '../lib/shapes/registry.ts';
import {parseShapeSpec} from '../lib/shapes/spec.ts';
import {validateShape} from '../lib/shapes/validate.ts';
import {ART_STATES,KIT_MAJORS,ShapeError,type CsId,type IconArt,type ShapeIssue,type ShapeSpec} from '../lib/shapes/types.ts';
import type {Architecture,Node} from '../lib/architecture/model.ts';
import * as studioProject from '../lib/studio/project.ts';
import {BRIEFS_DIR,REVIEWS_DIR,briefSchema,craftRows,decisionsOf,fold,readApprovals,readJson,recordFiles,recordProblems,type Approvals,type RecordContext,type ShapeReview} from './lib/authoring.ts';
import {DUPLICATE,RASTER_DIR,REPORT_ONLY,g6,g6Issues,g6Stats,g8,gating,libraryLabels,libraryRasters,partLayers,statusLine,thresholds,type RasterIssue,type SidecarText} from './lib/gates-raster.ts';
import {loadMotifs,motifFlags} from './lib/motifs.ts';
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
 *    that docs/evaluations/raster-gates-2026-11/thresholds.json (the integrator's calibration record) says `gate` for
 *    its batch, and reported by the rest.
 *  - Review records (D33, 3.17): every P3 registry id has a complete record and an approval of its last round's spec;
 *    the records, briefs and craft-file rows on disk are well formed; planted records fail as they should.
 *  - Cost, printed and gated: cold, in fresh processes (each spec as the first compile of a fresh process, the
 *    compiler's own first run included, and the whole registry), against the ceilings COLD_FIRST_MS and
 *    COLD_REGISTRY_MS; and uncached once the compiler has run in the process, against 5 ms per spec and 30 ms for the
 *    registry.
 *  - Guards: the compiler is deterministic and eval-free, and no request path imports the gates or the hash.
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
 assert.deepEqual(validateShape(spec),[],`${id}: passes G0–G5 and G7`);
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
 assert.throws(()=>compileShape({...KIT_SHAPES[id],kit:2} as unknown as ShapeSpec),ShapeError,'a kit major with no compiler is refused');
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
  ['another kit major',edit(gavel,s=>{s.kit=2;})],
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

// ---- Guards.
{
 const read=(f:string)=>readFileSync(f,'utf8');
 for(const f of ['lib/shapes/compile.ts','lib/shapes/spec.ts','lib/shapes/kit/primitives.ts','lib/shapes/kit/isogen.ts','lib/shapes/kit/mono.ts','lib/shapes/registry.ts','lib/shapes/id.ts'])
  assert.ok(!/\bDate\b|Math\.random|\beval\(|new Function|node:vm|node:crypto/.test(read(f).replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/.*$/gm,'')),`${f} is deterministic and eval-free`);
 /* the gates and the hash are build- and test-time only: no static import, import() or require() of either */
 const files:string[]=[];
 const walk=(d:string)=>{for(const e of readdirSync(d)){const p=join(d,e);if(statSync(p).isDirectory()){if(e!=='node_modules')walk(p);}else if(/\.(ts|tsx|mjs|js|cjs)$/.test(e))files.push(p);}};
 for(const d of ['app','lib','components'])if(existsSync(d))walk(d);
 const reach=(what:string)=>new RegExp(`(\\bfrom|\\bimport\\s*\\(|\\brequire\\s*\\(|\\bimport)\\s*['"\`][^'"\`]*${what}(\\.ts)?['"\`]`);
 const gates=reach('shapes/validate'),hash=reach('shape-hash');
 for(const bad of [`import {validateShape} from '../shapes/validate';`,`const v=await import("../../lib/shapes/validate.ts");`,"require(`./shapes/validate`)",`import '../shapes/validate';`])
  assert.ok(gates.test(bad),`the guard sees ${bad}`);
 for(const f of files){
  if(f===join('lib','shapes','validate.ts'))continue;
  const src=read(f);
  assert.ok(!gates.test(src),`${f} imports the gates, which no request path may`);
  assert.ok(!hash.test(src),`${f} imports the shape hash, which no request path may`);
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
  assert.deepEqual(motifFlags(stack,plates,r,lib,o).map(f=>f.motif),['coin'],'planted: a coin stack that is not money flags');
  assert.deepEqual(motifFlags(stack,{...plates,object:'a stack of coins',useWhen:'savings put by',motif:'coin'},r,lib,o),[],'a declared coin stack that means money passes');
  assert.deepEqual(motifFlags(stack,{...plates,motif:'coin'},r,lib,o).map(f=>f.motif),['coin'],'planted: a declared coin stack that does not mean money flags');
  /* kit 1 draws no figure, so the planted cube's raster stands in for the figure's own */
  const figure=plant([{p:'figure',pose:'stand'}]),box=raster(plant([cube]));
  assert.deepEqual(motifFlags(figure,{object:'a desk lamp',useWhen:'light to read by',distinguish:''},box,lib,o).map(f=>f.motif),['person'],'planted: a figure part in a shape that is not a person flags');
  assert.deepEqual(motifFlags(figure,{object:'a nurse',useWhen:'the nurse who checks on a patient',distinguish:'',person:{}},box,lib,o),[],'a figure that is a person passes');
  /* the raster path: the bot motif's reference sandbox drawn as a shape, with nothing structural to detect */
  const sandbox=lib.get('sandbox')!;
  assert.deepEqual(motifFlags(plant([cube]),{object:'a sand tray',useWhen:'children at play',distinguish:''},sandbox,lib,o).map(f=>f.motif),['bot'],'planted: a shape drawn like a bot reference that is not an agent flags');
  assert.deepEqual(motifFlags(plant([cube]),{object:'a helper bot',useWhen:'an agent that books the trip',distinguish:'',motif:'bot'},sandbox,lib,o),[],'a declared bot that means an agent passes');
 }
 /* each gate's own status, and G6 reporting for a batch whose engine mask run disagreed */
 {
  const mixed={status:{G6:'gate',G8:'gate',M:'report'} as const,g6ReportOnly:[1]};
  assert.ok(!gating(mixed,'G6',1)&&gating(mixed,'G6',2)&&gating(mixed,'G6',undefined)&&gating(mixed,'G8',1)&&!gating(mixed,'M',2),'planted: G6 reports for batch 1 alone, G8 gates, M reports');
  assert.ok(!gating({status:REPORT_ONLY,g6ReportOnly:[]},'G8',2),'report-only blocks nothing');
 }
 const check=(name:string,spec:ShapeSpec,meta:SidecarText)=>{
  const key=`shape:${name}`,six=g6(art.get(KIT_SHAPE_NAMES[name])!,spec,meta.mark,th.g6),eight=g8(key,meta,pool,T);
  const flags=motifFlags(spec,meta,pool.get(key)!,lib,{motifs,T,thresholds:th.motifs});
  return {issues:[...six.issues,...eight.issues,...flags.map(f=>({gate:'M' as const,message:f.reason}))],nearest:eight.nearest};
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
 assert.match(problems(rec([first],[rnd(1,1),rnd(1,3)])),/should be 1\.2/,'planted: a skipped round fails');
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
 const records=recordFiles();
 for(const f of records)assert.deepEqual(recordProblems(f.slice(0,-5),readJson(join(REVIEWS_DIR,f)),{approvals,rows}),[],`${REVIEWS_DIR}/${f} is well formed`);
 const briefs=existsSync(BRIEFS_DIR)?readdirSync(BRIEFS_DIR).filter(f=>f.endsWith('.json')):[];
 for(const f of briefs){const b=briefSchema.parse(readJson(join(BRIEFS_DIR,f)));assert.equal(`${b.name}.json`,f,`${BRIEFS_DIR}/${f} is the brief of ${b.name}`);}
 for(const n of P3_NAMES){const f=join(REVIEWS_DIR,`${n}.json`);assert.deepEqual(recordProblems(n,existsSync(f)?readJson(f):undefined,{approvals,rows,registered:true}),[],`${n} has a complete review record`);}
 console.log(`  review records: ${records.length} records and ${briefs.length} briefs on disk, ${P3_NAMES.length} P3 registry ids; the planted records failed as they should`);
 ok();
}

console.log(`check-shapes: ${checks} groups passed; ${ids.length} registry shapes (${Object.keys(KIT_SHAPE_NAMES).length} current) in ${(performance.now()-t0).toFixed(0)} ms`);
