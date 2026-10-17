import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {GOLDEN_FILE,REGISTRY_FILE,artDigest,buildRegistry,type Golden} from './build-shapes.ts';
import {nodeSha256} from './lib/shape-hash.ts';
import {COMPILERS,compileShape,shapeArt} from '../lib/shapes/compile.ts';
import {canonicalJson,csIdOf} from '../lib/shapes/id.ts';
import {pruneShapes} from '../lib/shapes/prune.ts';
import {KIT_SHAPES,KIT_SHAPE_NAMES,MAX_SHAPES,assertShapes,shapeById} from '../lib/shapes/registry.ts';
import {parseShapeSpec} from '../lib/shapes/spec.ts';
import {validateShape} from '../lib/shapes/validate.ts';
import {ART_STATES,KIT_MAJORS,ShapeError,type CsId,type IconArt,type ShapeIssue,type ShapeSpec} from '../lib/shapes/types.ts';
import type {Architecture,Node} from '../lib/architecture/model.ts';
import * as studioProject from '../lib/studio/project.ts';

/** Exit criterion 3 and the compile side of exit 4 (docs/strategy/p2-explain-foundation-plan.md, WS-C, D5, D10, D17).
 *  - The registry is current: building it again in memory gives the committed registry-data.json and
 *    shapes-golden.json byte for byte, and every id is csIdOf(canonicalJson(spec), nodeSha256).
 *  - Every registry spec (retired ones included) parses to itself, compiles in all 6 states clean and animated, passes
 *    G0–G5 and G7, compiles twice to the same bytes, and matches shapes-golden.json; every id the golden pins is still
 *    in the registry with unchanged bytes. No string from a spec reaches its art.
 *  - The spike shapes are in the registry, and their clean entries average at most 2,500 B over all 36 values (6
 *    shapes × 6 states, the D10 basis), none above 4,000 B. Animated sizes are printed.
 *  - One negative case per gate, each failing on that gate only.
 *  - assertShapes refuses tampered copies of a civic diagram that draws a component with the gavel, and an unused
 *    shape is dropped (D18).
 *  - Cost: each registry spec compiles uncached in at most 5 ms (the best of 5 runs) and all of them in at most 30 ms;
 *    the first compiles in a fresh process, where the compiler itself is still cold, are printed.
 *  - Guards: the compiler is deterministic and eval-free, and no request path imports the gates or the hash.
 *  Run: node --import tsx scripts/check-shapes.ts */
let checks=0;const ok=()=>checks++;
const t0=performance.now();

/** The six spike shapes (exit 3). */
const SPIKE=['gavel','raindrop','hospital_bed','ballot_box','seedling','leaf'] as const;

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
 const a=compileShape(spec),b=compileShape(structuredClone(spec) as ShapeSpec);
 assert.deepEqual(a,b,`${id}: compiled twice, byte-identical`);
 assert.deepEqual(Object.keys(a),[...ART_STATES],`${id}: all 6 states`);
 for(const st of ART_STATES)for(const v of ['clean','animated'] as const){
  const svg=a[st][v];
  assert.ok(svg.startsWith('<g>')&&svg.endsWith('</g>'),`${id} ${st} ${v}: one group, as an isometry-data.json entry`);
  assert.ok(!/undefined|NaN|Infinity|null/.test(svg),`${id} ${st} ${v}: every number and colour is real`);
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

// ---- One negative case per gate.
{
 const gavel=structuredClone(KIT_SHAPES[KIT_SHAPE_NAMES.gavel]) as ShapeSpec,ballot=structuredClone(KIT_SHAPES[KIT_SHAPE_NAMES.ballot_box]) as ShapeSpec;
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
  ['a motion part that does not exist',edit(gavel,s=>{s.motion.part='hammer';})],
  ['a number that is not finite',edit(gavel,s=>{s.parts[0].r=Number.NaN;})],
  ['13 parts',edit(gavel,s=>{while(s.parts.length<13)s.parts.push({p:'box',at:[-3,-3,-3],size:[6,6,6]});})],
  ['an unknown tone',edit(gavel,s=>{s.parts[1].tone='#3366ff';})],
  ['gold for anything but money',edit(ballot,s=>{s.accents={gold:'pass'};})],
  ['a glyph outside the closed set',edit(ballot,s=>{s.parts[1].glyph='star';})],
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
 only(validateShape(edit(ballot,s=>{s.parts[3].profile.w=4;})),'G2','a solid thinner than 6');
 only(validateShape(edit(ballot,s=>{s.parts[3].t=1.5;})),'G2','a plate thinner than 2');
 only(validateShape(edit(ballot,s=>{s.parts[2].profile={shape:'rect',w:2,h:2};})),'G2','a mark smaller than 3');
 /* G3: an undeclared hot accent (and the declared go then unused) */
 only(validateShape(edit(ballot,s=>{s.parts[1].tone='hot';})),'G3','an undeclared hot accent');
 /* G4: an injected 3.4 stroke */
 {const a=structuredClone(art.get(KIT_SHAPE_NAMES.gavel)!);a.dark.clean=a.dark.clean.replace('stroke-width="1.7"','stroke-width="3.4"');only(validateShape(gavel,a),'G4','an injected 3.4 stroke');}
 {const a=structuredClone(art.get(KIT_SHAPE_NAMES.gavel)!);a.light.animated=a.light.animated.replace('stroke-width="1.7"','stroke-width="1.7000000000000002"');only(validateShape(gavel,a),'G4','float noise in a stroke width');}
 /* G2 on the output: a turned or non-iso drawing */
 {const a=structuredClone(art.get(KIT_SHAPE_NAMES.gavel)!);a.light.clean=a.light.clean.replace('<g>','<g transform="rotate(30)">');only(validateShape(gavel,a),'G2','a screen rotation');}
 {const a=structuredClone(art.get(KIT_SHAPE_NAMES.gavel)!),m=a['mono-dark'];m.clean=m.clean.replace(/<ellipse cx="([^"]+)" cy="([^"]+)" rx="([^"]+)" ry="([^"]+)"/,'<ellipse cx="$1" cy="$2" rx="$3" ry="$3"');assert.notEqual(m.clean,art.get(KIT_SHAPE_NAMES.gavel)!['mono-dark'].clean);only(validateShape(gavel,a),'G2','a round ellipse');}
 /* G5: an oversized shape (a drop that leaves the frame) */
 only(validateShape(edit(ballot,s=>{s.motion.amount=40;})),'G5','a motion that leaves the frame');
 /* G7: a mark with no contrast (bands in the face tone vanish on the active head) */
 only(validateShape(edit(gavel,s=>{s.parts[2].tone='face';s.parts[3].tone='face';})),'G7','a mark that does not read on its host');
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

// ---- Cost: each registry spec uncached in <= 5 ms (the best of 5), all of them in <= 30 ms.
{
 const specs=ids.map(id=>KIT_SHAPES[id]);
 /* a fresh process pays for loading and optimising the compiler on its first compiles (a cold isolate does too):
    each spec's first compile in registry order there is printed, not gated */
 const cold=spawnSync(process.execPath,[...process.execArgv,'--input-type=module','-e',
  `import {compileShape} from ${JSON.stringify(new URL('../lib/shapes/compile.ts',import.meta.url).href)};import {KIT_SHAPES} from ${JSON.stringify(new URL('../lib/shapes/registry.ts',import.meta.url).href)};`+
  `const t=[];for(const s of Object.values(KIT_SHAPES)){const a=performance.now();compileShape(s);t.push(performance.now()-a);}console.log(JSON.stringify(t));`],{encoding:'utf8'});
 assert.equal(cold.status,0,`the cold-compile probe failed:\n${cold.stderr}`);
 const coldTimes=JSON.parse(cold.stdout.trim().split('\n').pop()!) as number[];
 /* uncached compiles once the compiler is warm (three untimed runs each), the best of 5 for each spec, so neither
    the JIT nor a busy machine decides the gate; the cold figures follow */
 for(const s of specs)for(let i=0;i<3;i++)compileShape(structuredClone(s) as ShapeSpec);
 const times=specs.map(s=>Math.min(...[0,1,2,3,4].map(()=>{const c=structuredClone(s) as ShapeSpec;const a=performance.now();compileShape(c);return performance.now()-a;})));
 const total=times.reduce((x,y)=>x+y,0);
 console.log(`  cost: ${times.map((t,i)=>`${Object.entries(KIT_SHAPE_NAMES).find(([,v])=>v===ids[i])?.[0]??ids[i]} ${t.toFixed(2)}`).join(', ')} ms; total ${total.toFixed(1)} ms (gates 5 and 30)`);
 console.log(`  cold, in a fresh process (reported): ${coldTimes.map((t,i)=>`${Object.entries(KIT_SHAPE_NAMES).find(([,v])=>v===ids[i])?.[0]??ids[i]} ${t.toFixed(1)}`).join(', ')} ms in registry order; total ${coldTimes.reduce((x,y)=>x+y,0).toFixed(1)} ms`);
 for(const [i,t] of times.entries())assert.ok(t<=5,`${ids[i]} took ${t.toFixed(2)} ms to compile`);
 assert.ok(total<=30,`the registry took ${total.toFixed(1)} ms to compile`);
 ok();
}

// ---- Guards.
{
 const read=(f:string)=>readFileSync(f,'utf8');
 for(const f of ['lib/shapes/compile.ts','lib/shapes/spec.ts','lib/shapes/kit/primitives.ts','lib/shapes/kit/isogen.ts','lib/shapes/kit/mono.ts','lib/shapes/registry.ts','lib/shapes/id.ts'])
  assert.ok(!/\bDate\b|Math\.random|\beval\(|new Function|node:vm|node:crypto/.test(read(f).replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/.*$/gm,'')),`${f} is deterministic and eval-free`);
 /* the gates and the hash are build- and test-time only */
 const files:string[]=[];
 const walk=(d:string)=>{for(const e of readdirSync(d)){const p=join(d,e);if(statSync(p).isDirectory()){if(e!=='node_modules')walk(p);}else if(/\.(ts|tsx|mjs|js)$/.test(e))files.push(p);}};
 for(const d of ['app','lib','components'])if(existsSync(d))walk(d);
 for(const f of files){
  if(f===join('lib','shapes','validate.ts'))continue;
  const src=read(f);
  assert.ok(!/from ['"][^'"]*shapes\/validate(\.ts)?['"]/.test(src),`${f} imports the gates, which no request path may`);
  assert.ok(!/(from|import\()\s*['"][^'"]*shape-hash/.test(src),`${f} imports the shape hash, which no request path may`);
 }
 ok();
}

console.log(`check-shapes: ${checks} groups passed; ${ids.length} registry shapes (${Object.keys(KIT_SHAPE_NAMES).length} current) in ${(performance.now()-t0).toFixed(0)} ms`);
