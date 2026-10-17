import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import '../lib/art/default.ts';
import {artFor} from '../lib/art/source.ts';
import type {IconId} from '../lib/architecture/icon-catalog.ts';
import {createKit,type AnimContext,type IconDef,type Kit,type KitPalette,type PathSeg,type Pt,type Shape} from '../lib/shapes/kit/isogen.ts';
import {MONO,isMonoState} from '../lib/shapes/kit/mono.ts';
import {ART_STATES,type ArtState} from '../lib/shapes/types.ts';

/** Exit criterion 2 (docs/strategy/p2-explain-foundation-plan.md, WS-B and D9): the TypeScript port of isogen.js,
 *  lib/shapes/kit/isogen.ts, reproduces the shipped library. It compares only and never writes art.
 *  (a) Reference: isogen.js and the 7 definition files run in a node:vm context with code generation off, in the
 *      order of assets/isometry/CHANGES.md ("loaded in that order"); label, family and group come from
 *      assets/isometry/index.json (120 of the 193 sourced icons have none in source); pal() is patched with the MONO
 *      tokens; then buildAll over the 6 states.
 *  (b) Port: a vm context whose global object is createKit(), running only the 7 definition files, which stay
 *      JavaScript.
 *  (c) Gate: port == reference, byte for byte, for 193/193 icons x 12 variants (6 states x clean/animated).
 *  (d) Gate: port vs the library, lib/architecture/isometry-data.json, read through the art seam (in Node, artFor
 *      serves the bundled copy that lib/art/default.ts adds). The D9 canonicalisation applies to both sides: the
 *      strip() of scripts/build-isometry-library.mjs, then empty <path|ellipse|circle ...></tag> collapsed to
 *      <tag .../>. An icon passes only if all 12 variants match. At least 178 must pass, and the misses must be
 *      exactly scripts/fixtures/kit-golden.json `misses`: any change, better or worse, fails with a diff so the
 *      fixture is updated knowingly.
 *  (e) Gate: mono token closure. Every colour in the mono-light and mono-dark art of all 385 library icons is a MONO
 *      token of that state, except the documented `monoExceptions` (wetland's two extra greys).
 *  (f) The whole check, from process start (tsx and the art import included), runs in at most 5 s.
 *  Also:
 *  - createKit() holds every global isogen.js defines, with the same arity and the same constants (STATES gains the
 *    two mono states), plus path();
 *  - pal() equals isogen.js for the 4 colour states and gives MONO for the 2 mono states, and MONO equals the 30
 *    values pinned in the fixture (spike.ts:28-35), so a token the library never draws (detail) cannot drift either;
 *  - late binding: patching kit.pal or kit.poly does not change what the kit itself calls (the isogen.ts header);
 *  - paths: numeric geometry that bbox measures exactly and layout fits, centres and shrinks with the rest of a shape,
 *    with d built from numbers only and malformed paths refused;
 *  - a seeded differential of every isogen.js function against the port, reaching the branches the 193 icons skip;
 *  - no vm, eval or Function in the port.
 *  Run: node --import tsx scripts/check-kit-golden.ts */
let checks=0;const ok=()=>checks++;

const SOURCE='assets/isometry/source';
/** The definition files, in the order assets/isometry/CHANGES.md gives (later files override by id). */
const DEFINITIONS=['icons-v7-arch.js','icons-v7-frontend.js','icons-v7-ai.js','icons-v7b-redesign.js','icons-v8-future.js','icons-v9-business.js','icons-v9-growth-org-cognition.js'];
const MODES=['clean','animated'] as const;
const STATES:readonly ArtState[]=ART_STATES;
const NO_CODEGEN={codeGeneration:{strings:false,wasm:false}};
const source=(f:string)=>readFileSync(`${SOURCE}/${f}`,'utf8');
type Fixture={sourced:number;variants:number;matched:number;misses:string[];monoExceptions:Record<string,Partial<Record<ArtState,string[]>>>;mono:Record<string,Record<string,string>>};
const fixture=JSON.parse(readFileSync('scripts/fixtures/kit-golden.json','utf8')) as Fixture;
type IndexEntry={id:string;label:string;group:string;family:string};
const index=JSON.parse(readFileSync('assets/isometry/index.json','utf8')) as {count:number;states:string[];icons:IndexEntry[]};
const byId=new Map(index.icons.map(i=>[i.id,i]));
assert.equal(index.icons.length,index.count);assert.deepEqual(index.states,[...STATES],'the library index lists the 6 art states in ART_STATES order');
/** A vm global, seen from here. The context objects are null-prototype records whose values come from the vm realm. */
type Globals=Record<string,unknown>;
const run=(ctx:vm.Context,f:string)=>new vm.Script(source(f),{filename:f}).runInContext(ctx,{timeout:3000});
/** label, family and group from the index, for every icon the source defines (the vm keeps any other own fields). */
const injectMeta=(icons:Record<string,IconDef>)=>{for(const id of Object.keys(icons)){const m=byId.get(id);assert.ok(m,`${id} is defined in source but missing from assets/isometry/index.json`);Object.assign(icons[id],{label:m.label,family:m.family,group:m.group});}};
const key=(mode:string,st:string,id:string)=>`icons/${mode}/${st}/${id}.svg`;

// ---- The inventory: createKit() holds every global isogen.js defines (isogen.js:7-320), ICONS and ANIM included, and
//      the one function WS-B adds, path().
const ADDED=['path'];
const bare=Object.create(null) as Globals;vm.createContext(bare,NO_CODEGEN);run(bare,'isogen.js');
const kitShape=createKit() as unknown as Globals;
assert.deepEqual(Object.keys(kitShape).sort(),[...Object.keys(bare),...ADDED].sort(),'createKit() holds exactly the globals isogen.js defines, plus path');
for(const name of ADDED)assert.equal(typeof kitShape[name],'function',name);
for(const name of Object.keys(bare)){
 const a=bare[name],b=kitShape[name];
 if(typeof a==='function'){assert.equal(typeof b,'function',name);assert.equal((b as ()=>void).length,(a as ()=>void).length,`${name} takes as many parameters as in isogen.js`);continue;}
 const expected=name==='STATES'?JSON.stringify([...(a as string[]),'mono-light','mono-dark']):JSON.stringify(a);
 assert.equal(JSON.stringify(b),expected,`${name} has the value isogen.js gives it${name==='STATES'?', plus the two mono states':''}`);
}
assert.deepEqual((kitShape.STATES as string[]),[...STATES],'STATES is the 6 art states');
{const k1=createKit(),k2=createKit();k1.ICONS.x={build:()=>[],family:'blue'};assert.notEqual(k1.ICONS,k2.ICONS);assert.deepEqual(Object.keys(k2.ICONS),[],'every kit is fresh: registries are never shared');}
ok();

// ---- pal(): isogen.js for the 4 colour states, a copy of the MONO tokens for the 2 mono states (every family).
{
 const kit=createKit(),refPal=bare.pal as (f:string,s:string)=>KitPalette;
 for(const family of ['blue','violet','teal','amber'])for(const st of STATES){
  const got=kit.pal(family,st);
  if(isMonoState(st)){assert.deepEqual({...got},{...MONO[st]},`${family} ${st} is the MONO tokens`);assert.notEqual(got,MONO[st],'pal returns a copy');}
  else assert.equal(JSON.stringify(got),JSON.stringify(refPal(family,st)),`${family} ${st} equals isogen.js pal()`);
 }
 assert.deepEqual(Object.keys(MONO['mono-light']),Object.keys(refPal('blue','light')),'MONO names every token pal() names, in the same order');
 assert.deepEqual(Object.keys(MONO['mono-dark']),Object.keys(refPal('blue','light')));
 /* The literals, not just the closure of gate (e): the library never draws `detail`, which line, ring, circ and dot
    default to, so a drifted detail would pass (e). */
 assert.equal(Object.values(fixture.mono).reduce((n,t)=>n+Object.keys(t).length,0),30,'the fixture pins 30 MONO values');
 assert.equal(JSON.stringify(MONO),JSON.stringify(fixture.mono),'MONO equals the 30 values pinned in scripts/fixtures/kit-golden.json (spike.ts:28-35), names and order included');
}
ok();

// ---- Late binding (the isogen.ts header): the kit's functions call each other through closures bound by createKit(),
//      so patching a property changes what a definition file sees, never what the kit itself calls.
{
 const kit=createKit();kit.ICONS.x={family:'teal',label:'X',build:()=>[...kit.box(-5,-5,0,10,10,10),kit.ring(kit.P(0,0,10),4)]};
 const before=kit.buildIcon('x','dark',true);
 kit.pal=()=>{throw new Error('the patched pal was called');};kit.poly=()=>{throw new Error('the patched poly was called');};
 assert.equal(kit.buildIcon('x','dark',true),before,'patching kit.pal or kit.poly does not change buildIcon or box');
}
ok();

// ---- Paths (WS-B's addition, for WS-C's arcs and Béziers): numeric geometry that layout() moves with the rest of a
//      shape, d built from numbers only, malformed paths refused.
{
 const kit=createKit(),p=kit.pal('blue','light');
 const segs:PathSeg[]=[['M',[0,0]],['A',10,5.77,0,0,0,[20,0]],['C',[20,6],[0,6],[0,0]],['Z']],d='M0 0A10 5.77 0 0 0 20 0C20 6 0 6 0 0Z';
 const s=kit.path(segs);
 assert.deepEqual({...s},{t:'path',pts:[[0,0],[20,0],[20,6],[0,6],[0,0]],cmd:'MACZ',arcs:[[10,5.77,0,0,0]],fill:'face',stroke:'stroke',w:1.7},'path() stores numbers, with the defaults poly() has');
 assert.equal(kit.emit([s],p,false,1),`<path d="${d}" fill="#f3f7fc" stroke="#3c76b9" stroke-width="1.7" stroke-linejoin="round"/>`,'filled: written like a poly');
 assert.equal(kit.emit([kit.path(segs,'face',null)],p,false,1),`<path d="${d}" fill="#f3f7fc" stroke-linejoin="round"/>`,'no stroke');
 assert.equal(kit.emit([kit.path(segs,'none','detail',2.2,{dashed:true})],p,true,1),`<path d="${d}" fill="none" stroke="#357ac9" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="5 4"/>`,'unfilled: written like a line');
 assert.equal(kit.emit([kit.path(segs,'gold','goldEdge',1)],kit.pal('teal','mono-dark'),false,1),`<path d="${d}" fill="#c4cad3" stroke="#f3f5f8" stroke-width="1" stroke-linejoin="round"/>`,'mono tokens');
 assert.equal(/d="([^"]*)"/.exec(kit.emit([kit.path([['M',[0,0]],['Q',[5,10],[10,0]],['L',[-2.5,0.3]],['M',[1,1]],['L',[2,2]]],'none','detail',2.2)],p,false,1))![1],'M0 0Q5 10 10 0L-2.5 0.3M1 1L2 2','Q, L and a second subpath');
 const top=[kit.P(-10,-10,10),kit.P(10,-10,10),kit.P(10,10,10),kit.P(-10,10,10)];
 const traced=(fill?:string,stroke?:string|null,w?:number)=>kit.path([['M',top[0]],['L',top[1]],['L',top[2]],['L',top[3]],['Z']],fill,stroke,w);
 assert.equal(kit.emit([traced()],p,false,1),kit.emit([kit.poly(top)],p,false,1),'a path of lines is written exactly as the poly through the same points');

 // Refused, never written: every way a path could put a caller string, or "undefined", into the output.
 const refused=(why:RegExp,o:Record<string,unknown>,what:string)=>assert.throws(()=>kit.emit([{...s,...o} as Shape],p,false,1),why,what);
 refused(/a d string is not accepted/,{d:'M0 0'},'a d string');
 for(const cmd of ['m','MH','LACZ','M"/><script>','MAC Z',undefined,7])refused(/cmd is M followed by/,{cmd},`cmd ${JSON.stringify(cmd)}`);
 refused(/MACZ takes 5 points, not 4/,{pts:s.pts!.slice(1)},'a point short');
 refused(/MACZ takes 1 arcs, not 0/,{arcs:[]},'an arc short');
 for(const bad of [NaN,Infinity,'20"/>',null])refused(/every point is two finite numbers/,{pts:[[0,0],[20,0],[20,bad],[0,6],[0,0]]},`a point holding ${String(bad)}`);
 for(const arc of [[10,5.77,0,2,0],[10,5.77,0,0,true],[-10,5.77,0,0,0],[10,Infinity,0,0,0],[10,5.77,'0"',0,0],[10,5.77,0,0]])refused(/every arc is \[rx, ry, rotation, large, sweep\]/,{arcs:[arc]},`arc ${JSON.stringify(arc)}`);
 for(const fill of [undefined,'constructor','__proto__','toString','nope'])refused(/unknown tone/,{fill},`fill ${String(fill)}`);
 refused(/unknown tone "hasOwnProperty"/,{stroke:'hasOwnProperty'},'an inherited name as stroke');
 refused(/an unfilled path needs a stroke/,{fill:'none',stroke:null},'unfilled with no stroke');
 for(const w of [undefined,0,-1,NaN,'2'])refused(/a stroked path needs a stroke width above 0/,{w},`width ${String(w)}`);
 refused(/measure is for line\(\)/,{measure:'m'},'measure');
 assert.throws(()=>kit.bbox([{...s,cmd:'MAZ'} as Shape]),/MAZ takes/,'bbox refuses a malformed path too');

 // Exact extents: end points and the curve's own extrema, never its control points.
 const near=(got:number[],want:number[],what:string)=>assert.ok(got.length===4&&got.every((v,i)=>Math.abs(v-want[i])<1e-9),`${what}: bbox ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
 const extent=(g:PathSeg[])=>kit.bbox([kit.path(g)]);
 near(extent([['M',[0,0]],['C',[0,10],[10,10],[10,0]]]),[0,0,10,7.5],'a cubic reaches 3/4 of the way to its control points');
 {/* Béziers against dense sampling (an independent lower bound that converges on the true extent): an S-shaped cubic
     with both roots inside, then seeded random cubics and quadratics */
  let sd=7;const r=()=>{sd=(sd*16807)%2147483647;return sd/2147483647*60-30;};
  const sampled=(b:Pt[])=>{const e=[Infinity,Infinity,-Infinity,-Infinity];for(let i=0;i<=20000;i++){const t=i/20000,m=1-t;
   const q=b.length===3?[m*m*b[0][0]+2*m*t*b[1][0]+t*t*b[2][0],m*m*b[0][1]+2*m*t*b[1][1]+t*t*b[2][1]]
    :[m**3*b[0][0]+3*m*m*t*b[1][0]+3*m*t*t*b[2][0]+t**3*b[3][0],m**3*b[0][1]+3*m*m*t*b[1][1]+3*m*t*t*b[2][1]+t**3*b[3][1]];
   e[0]=Math.min(e[0],q[0]);e[1]=Math.min(e[1],q[1]);e[2]=Math.max(e[2],q[0]);e[3]=Math.max(e[3],q[1]);}return e;};
  const bez:Pt[][]=[[[0,0],[10,-4],[-4,10],[6,6]],[[0,0],[0,10],[10,10],[10,0]],[[0,0],[5,0],[5,0],[10,0]]];
  for(let i=0;i<40;i++)bez.push(Array.from({length:i%2?3:4},():Pt=>[r(),r()]));
  for(const b of bez){const got=extent([['M',b[0]],b.length===3?['Q',b[1],b[2]]:['C',b[1],b[2],b[3]]]),want=sampled(b);
   assert.ok(got.every((v,i)=>Math.abs(v-want[i])<1e-6),`Bézier ${JSON.stringify(b)}: bbox ${JSON.stringify(got)}, sampled ${JSON.stringify(want)}`);}}
 near(extent([['M',[0,0]],['Q',[5,10],[10,0]]]),[0,0,10,5],'a quadratic reaches half its control point');
 near(extent([['M',[0,0]],['A',5,5,0,0,1,[10,0]]]),[0,-5,10,0],'sweep 1 turns towards -y');
 near(extent([['M',[0,0]],['A',5,5,0,0,0,[10,0]]]),[0,0,10,5],'sweep 0 turns towards +y');
 near(extent([['M',[0,0]],['A',1,1,0,0,1,[10,0]]]),[0,-5,10,0],'radii too small for the chord grow as SVG grows them');
 near(extent([['M',[0,0]],['A',0,5,0,0,1,[10,0]]]),[0,0,10,0],'a zero radius draws a straight line');
 for(const [large,sweep,want] of [[0,1,[0,0,10,10]],[1,0,[-10,-10,10,10]],[1,1,[0,0,20,20]],[0,0,[0,0,10,10]]] as [0|1,0|1,number[]][])
  near(extent([['M',[10,0]],['A',10,10,0,large,sweep,[0,10]]]),want,`a quarter-circle chord, large ${large} sweep ${sweep}`);
 {const c=Math.cos(Math.PI/6),sn=Math.sin(Math.PI/6),a:Pt=[10*c,10*sn],b:Pt=[-10*c,-10*sn];
  near(extent([['M',a],['A',10,4,30,0,1,b],['A',10,4,30,0,1,a],['Z']]),[-Math.sqrt(79),-Math.sqrt(37),Math.sqrt(79),Math.sqrt(37)],'an ellipse rotated 30°, as two arcs');}

 // Through layout() and buildIcon(): a path through a box's corners lands where the box's faces land, still and
 // animated, and also when the motion span makes buildIcon shrink and lay the icon out again.
 const R0=[8,4.62];
 const build=()=>[...kit.box(-10,-10,0,20,20,10),traced('none','detail',2.2),
  kit.path([['M',top[0]],['C',top[1],top[1],top[2]],['A',R0[0],R0[1],0,0,1,top[3]],['L',top[0]]],'mark','stroke',1.2),
  kit.G('mv',[kit.dot(kit.P(0,0,14),2)])];
 kit.ICONS.still={family:'blue',label:'Still',build};
 kit.ICONS.moving={family:'blue',label:'Moving',build};kit.ANIM.moving=()=>({mv:kit.travel([60,0])});
 const paths=(svg:string)=>[...svg.matchAll(/<path d="([^"]*)"/g)].map(m=>m[1]);
 for(const id of ['still','moving']){
  let target=100,L=kit.layout(id,target);const first=L;
  for(let i=0;i<4&&L.span>kit.FRAME;i++){target=target*(kit.FRAME/L.span)*0.995;L=kit.layout(id,target);}
  if(id==='moving')assert.ok(first.span>kit.FRAME&&L.span<=kit.FRAME&&L.scale<first.scale,`the moving icon overflows the frame at 100 (span ${first.span}), so buildIcon shrinks it (scale ${first.scale} -> ${L.scale})`);
  else assert.equal(L,first,'the still icon fits at once');
  const face=L.shapes[2].pts!,tr=L.shapes[3],cv=L.shapes[4];
  assert.deepEqual(tr.pts,face,`${id}: the traced path's points are the top face's points after layout`);
  assert.deepEqual(cv.pts,[face[0],face[1],face[1],face[2],face[3],face[0]],`${id}: the curve's points are the top face's corners after layout`);
  assert.deepEqual(cv.arcs,[[kit.round(R0[0]*L.scale),kit.round(R0[1]*L.scale),0,0,1]],`${id}: arc radii scale and round as a ring's do`);
  for(const animated of [false,true]){
   const d=paths(kit.buildIcon(id,'light',animated)),c=d[2].slice(1,-1).split('L');
   assert.equal(d[3],d[2],`${id} ${animated?'animated':'clean'}: the traced top face is drawn exactly on the box's top face`);
   assert.equal(d[4],`M${c[0]}C${c[1]} ${c[1]} ${c[2]}A${cv.arcs![0][0]} ${cv.arcs![0][1]} 0 0 1 ${c[3]}L${c[0]}`,`${id} ${animated?'animated':'clean'}: the curve runs through the face's corners`);
  }
 }
 // A path-only icon is fitted by the curve it draws: height 30 at t=0.5, not the control points' 40.
 kit.ICONS.only={family:'blue',label:'Only',build:()=>[kit.path([['M',[0,0]],['C',[0,40],[10,40],[10,0]],['Z']])]};
 {const L=kit.layout('only',100),b=kit.bbox(L.shapes);
  assert.ok(Math.abs(L.scale-100/30)<1e-12&&Math.abs(L.span-100)<=0.02&&Math.abs(b[3]-b[1]-100)<=0.02,`a path-only icon fits to 100 by its drawn height (scale ${L.scale}, span ${L.span})`);
  assert.ok(Math.max(...L.shapes[0].pts!.map(q=>q[1]))-Math.min(...L.shapes[0].pts!.map(q=>q[1]))>130,'its control points lie outside the frame it was fitted to');}
 // In a morph group a path's d animates as a poly's; every pose must draw the same commands.
 const mg=kit.morph('m',(t:number)=>[kit.path([['M',[0,0]],['C',[t,5],[10,5],[10,0]]],'none','detail',2.2)],[0,5,10],[0,0.5,1]);
 assert.match(kit.emit([mg],p,true,1),/^<g><path d="M0 0C0 5 10 5 10 0" fill="none" stroke="#357ac9" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><animate attributeName="d" values="M0 0C0 5 10 5 10 0;M0 0C5 5 10 5 10 0;M0 0C10 5 10 5 10 0" dur="3.6s" repeatCount="indefinite" keyTimes="0;0.5;1" calcMode="spline" keySplines="[^"]+"\/><\/path><\/g>$/,'a morph of paths');
 assert.throws(()=>kit.emit([kit.morph('m',(t:number)=>[kit.path(t?[['M',[0,0]],['L',[1,1]]]:[['M',[0,0]],['Q',[1,1],[2,2]]])],[0,1],[0,1])],p,true,1),/every pose of a morph draws the same cmd/);
}
ok();

// ---- Differential: the port against isogen.js, function by function, on seeded random inputs. It reaches what the
//      193 icons never do (rotW, boxR, both clipBox branches, gearP, thickPath's edge cases, circle and poly morphs,
//      motionOnly and hidden shapes, center groups, the shrink loop), and it calls every function isogen.js defines.
{
 type Fn=(...args:unknown[])=>unknown;
 type Side=Record<string,Fn>;
 const R=Object.create(null) as Globals;vm.createContext(R,NO_CODEGEN);run(R,'isogen.js');
 const ref=R as unknown as Side,prt=createKit() as unknown as Side;
 /* mulberry32: the same stream on every run */
 let seed=20261017;
 const rnd=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};
 const pick=<T,>(xs:readonly T[])=>xs[Math.floor(rnd()*xs.length)];
 const num=()=>{const r=rnd();return r<0.08?0:r<0.12?undefined:r<0.4?Math.round((rnd()*80-40)*2)/2:rnd()*80-40;};
 const pt=():Pt=>[rnd()*60-30,rnd()*60-30];
 const prof=(n=3+Math.floor(rnd()*8))=>Array.from({length:n},pt);
 const TOKENS=['face','mid','shade','stroke','detail','mark','plate','white','ink','card','hot','go','gold','goldEdge','none',undefined,null];
 const tok=()=>pick(TOKENS);
 const COLOUR_STATES=['light','dark','light-active','dark-active'],FAMILIES=['blue','violet','teal','amber'];
 const J=(x:unknown)=>JSON.stringify(x,(_k,v)=>typeof v==='function'?'[fn]':v===undefined?'[undefined]':typeof v==='number'&&!isFinite(v)?String(v):v);
 const called=new Set<string>(),differ:string[]=[];let cases=0,diffs=0;
 /** f runs once per side on the same random draws: the stream is rewound for the port. */
 const cmp=(name:string,f:(K:Side)=>unknown)=>{
  called.add(name);cases++;
  const out=(K:Side)=>{try{return J(f(K));}catch{return 'throws';}};
  const s0=seed,a=out(ref),s1=seed;seed=s0;const b=out(prt);seed=s1;
  if(a!==b){diffs++;if(differ.length<5)differ.push(`${name}: isogen.js ${a.slice(0,160)} | port ${b.slice(0,160)}`);}
 };
 const sh=(x:unknown)=>x as Shape[];
 const morphTree=(K:Side)=>K.morph('b',(t:number)=>[K.poly([[t,0],[1,t],[2,2]]),K.line([[0,t],[t,1]]),K.dot([t,t],t+1),K.circ([t,1],t+2,'mark','stroke'),K.ring([t,0],3)],[0,1+rnd(),2],[0,0.5,1],rnd()<0.5?{begin:'0.4s'}:undefined) as Shape;
 const tree=(K:Side)=>{
  const c=pt(),s=[K.poly(prof(),tok(),tok(),rnd()<0.5?undefined:1.2,{dashed:rnd()<0.3}),K.line(prof(),tok(),undefined,{measure:rnd()<0.3?'m':undefined,dashed:rnd()<0.3}),
   K.dot(c,2,tok()),K.circ(c,3,tok(),tok()),K.ring(c,4,tok(),undefined,{dashed:rnd()<0.5}),K.cyl(1,2,3,4,5,{side:pick(['mid','shade']),face:pick(['face','card'])})];
  return sh([...s,K.G('a',s.slice(0,3),{anim:[K.tr([[0,0],[1,2]],{k:[0,1]}),K.scA([1,1.1])],origin:rnd()<0.5?[1.5,2.5]:undefined}),
   morphTree(K),K.G('c',[K.ring(c,2)],{motionOnly:true}),Object.assign(K.poly(prof()) as Shape,{hidden:true})]);
 };
 const icons:string[]=[];
 for(let i=0;i<120;i++){
  const a=[num(),num(),num(),num(),num(),num()] as number[],deg=rnd()*360,cl=rnd()<0.5,S=rnd()*3;
  const o=rnd()<0.4?undefined:{left:tok(),right:tok(),top:tok(),stroke:tok(),w:rnd()<0.5?undefined:1.2};
  const pr=prof(),t1=tok(),t2=tok(),teeth=3+Math.floor(rnd()*10),n=rnd()<0.3?undefined:3+Math.floor(rnd()*30);
  const ax=pick(['u','v','w'] as const),lo=rnd()*40-20,hi=lo+rnd()*30-5;
  const k=rnd()<0.3?undefined:[0,0.3,0.6,1],ao=rnd()<0.3?undefined:{dur:rnd()<0.5?'2s':undefined,begin:rnd()<0.5?(rnd()<0.5?0.1+0.2:'0.5s'):undefined,linear:rnd()<0.5};
  const tp=rnd()<0.1?[pt(),pt()]:rnd()<0.1?[[0,0],[0,0],[1,1]]:rnd()<0.05?[pt()]:prof();
  const st=pick(COLOUR_STATES),fam=pick(FAMILIES),anim=rnd()<0.5;
  cmp('P',K=>K.P(a[0],a[1],a[2]));cmp('round',K=>K.round(a[0]??1.005));cmp('stepU',K=>K.stepU(a[0]));cmp('stepV',K=>K.stepV(a[0]));
  cmp('rotU',K=>(K.rotU(a[0],a[1],deg) as Fn)(a[2],a[3],a[4]));cmp('rotW',K=>(K.rotW(a[0],a[1],deg) as Fn)(a[2],a[3],a[4]));
  cmp('box',K=>K.box(...a,o));cmp('boxT',K=>K.boxT(...a,rnd()<0.3?null:K.rotU(a[1]??0,a[2]??0,deg),o));
  cmp('boxR',K=>K.boxR(...a,rnd()<0.5?K.rotW(1,2,deg):K.rotU(3,-1,deg),o));
  cmp('clipBox',K=>K.clipBox(a[0]??0,a[1]??0,a[2]??0,a[3]??1,a[4]??1,a[5]??1,ax,lo,hi,o));
  cmp('clipRectU',K=>K.clipRectU(a[0],a[1],a[2],a[3],lo,a[4],t1));cmp('cube',K=>K.cube(a[0],a[1],a[2],a[3],rnd()<0.3?undefined:a[4],o));cmp('solid',K=>K.solid(t1));
  for(const f of ['onU','onV','onW'])cmp(f,K=>K[f](pr,a[0],t1,t2,a[1]));
  cmp('plateU',K=>K.plateU(pr,a[0],a[1],t1));cmp('plateW',K=>K.plateW(pr,a[0],a[1],t1));cmp('polyArea',K=>K.polyArea(pr));cmp('prism',K=>K.prism(pr,a[0]??0,a[1]??3,o));
  cmp('circleP',K=>K.circleP(a[0],n,a[1],a[2]));cmp('rectP',K=>K.rectP(a[0],a[1],a[2],a[3]));cmp('hexP',K=>K.hexP(a[0]));cmp('gearP',K=>K.gearP(a[0],teeth,a[1]));
  cmp('arrowP',K=>K.arrowP(a[0],a[1],a[2],a[3]));cmp('rot2',K=>K.rot2(pr,deg,a[0],a[1]));cmp('shift2',K=>K.shift2(pr,a[0],a[1]));
  cmp('thickPath',K=>K.thickPath(tp,a[0]??2));cmp('pathD',K=>K.pathD(pr,cl));cmp('plen',K=>K.plen(pr));
  cmp('poly',K=>K.poly(pr,t1,t2,a[0],cl?{dashed:true}:undefined));cmp('line',K=>K.line(pr,t1,a[0],cl?{measure:'m'}:undefined));
  cmp('dot',K=>K.dot(pr[0],a[0],t1));cmp('circ',K=>K.circ(pr[0],a[0],t1,t2,a[1]));cmp('ring',K=>K.ring(pr[0],a[0],t1,a[1]));
  cmp('cyl',K=>K.cyl(a[0],a[1],a[2],a[3],a[4],o));cmp('G',K=>K.G(cl?'g':undefined,K.box(...a),{center:cl}));
  cmp('morph',K=>K.morph('m',(t:number)=>[K.poly([[t,0],[1,t],[2,2]]),K.dot([t,t],t+1)],[0,a[0]??1,2],[0,0.5,1],{center:cl}));
  cmp('tr',K=>K.tr([[a[0],a[1]]],ao));cmp('trr',K=>K.trr([[a[0],a[1]]],ao));cmp('op',K=>K.op([0,1],ao));cmp('scA',K=>K.scA([1,1.2,1],ao));
  cmp('travel',K=>K.travel([a[0],a[1]],ao));cmp('lift',K=>K.lift(a[0],k,ao));cmp('press',K=>K.press(a[0],k,ao));cmp('dropIn',K=>K.dropIn(a[0],k,ao));cmp('blink',K=>K.blink(ao));
  cmp('timing',K=>K.timing(ao||{},k));
  cmp('animEl',K=>[K.animEl(K.tr([[a[0],a[1]],[1.005,2.675]],Object.assign({k},ao)),S),K.animEl(K.trr([[a[0],a[1]]],ao),S),K.animEl(K.scA([1,1.2,1],ao),S),K.animEl(K.op([0,1],ao),S)]);
  cmp('pal',K=>K.pal(fam,st));
  cmp('emit',K=>K.emit(tree(K),K.pal(fam,st),anim,S));
  cmp('one',K=>tree(K).map(s=>s.t==='g'?'':K.one(s,K.pal(fam,st))));cmp('dash',K=>tree(K).map(s=>K.dash(s)));
  cmp('morphEl',K=>{const g=morphTree(K);return g.ch!.map((c,j)=>K.morphEl(c,g.alts!.map(x=>x[j]),g));});
  cmp('bbox',K=>K.bbox(tree(K)));cmp('motionBBox',K=>K.motionBBox(tree(K),S));
  cmp('fit',K=>{const t=tree(K);return [K.fit(t,40+rnd()*80),t];});cmp('shiftAll',K=>{const t=tree(K);K.shiftAll(t,a[0]??1.1,a[1]??2.2);return t;});
  cmp('countShapes',K=>K.countShapes(tree(K)));
  cmp('walk',K=>{const seen:unknown[]=[];K.walk(tree(K),(s:Shape)=>seen.push(s.t));return seen;});
  cmp('walkG',K=>{const seen:unknown[]=[];K.walkG(tree(K),(g:Shape)=>seen.push(g.cls));return seen;});
  if(i%4===0){
   /* an icon with a center group, a motion-only pulse ring, a boxR morph and a travel that may overflow the frame */
   const id=`fz${i}`,size=rnd()<0.3?undefined:60+rnd()*60,far=rnd()*90,pulse=8+rnd()*30;icons.push(id);
   for(const K of [ref,prt]){
    const kk=K as unknown as Kit;
    kk.ICONS[id]={family:fam,label:'Fz',size,build:()=>sh([...sh(K.box(-10,-10,0,20,20,10)),K.G('ring',[K.ring(K.P(0,0,10),pulse)],{center:true}),
     K.G('mv',[K.dot(K.P(0,0,5),2),K.line([K.P(0,0,0),K.P(0,0,12)],'detail',2.2,{measure:'ln'})],{center:cl,path:[[0,0],[1,1]]}),
     K.morph('arm',(d:number)=>sh(K.boxR(-2,-2,10,4,14,2,K.rotU(0,10,d),{top:'mid'})),[0,60,120],[0,0.5,1],{center:true}),
     Object.assign(K.poly([K.P(0,0,0),K.P(5,0,0),K.P(5,5,0)]) as Shape,{hidden:true})])};
    kk.ANIM[id]=(x:AnimContext)=>({ring:[K.scA([1,1.5])],mv:[...sh(K.travel([far,0])),K.op([x.m.ln,0],{attr:'stroke-dashoffset'})]}) as never;
   }
   cmp('layout',K=>K.layout(id,size??100));cmp('buildIcon',K=>[K.buildIcon(id,st,false),K.buildIcon(id,st,true)]);
  }
 }
 /* the thresholds random inputs rarely land next to: clipBox's 0.05 collapse, on every axis, either side of it */
 for(const gap of [0,0.01,0.04,0.045,0.0499,0.05,0.0501,0.06,1])for(const ax of ['u','v','w'] as const)
  cmp('clipBox',K=>K.clipBox(1,2,3,4,5,6,ax,{u:2,v:3,w:4}[ax],{u:2,v:3,w:4}[ax]+gap,{top:'mid'}));
 cmp('buildAll',K=>K.buildAll(['dark-active']));
 const fns=Object.keys(R).filter(n=>typeof R[n]==='function');
 assert.deepEqual(fns.filter(n=>!called.has(n)),[],'the differential calls every function isogen.js defines');
 assert.ok(diffs===0,`port == isogen.js on ${cases} seeded cases; ${diffs} differ: ${differ.join(' / ')}`);
 console.log(`differential: port == isogen.js on ${cases} seeded cases over all ${fns.length} functions (${icons.length} generated icons through layout and buildIcon).`);
}
ok();

// ---- No vm, eval or Function in the port: it runs on request paths.
for(const f of ['lib/shapes/kit/isogen.ts','lib/shapes/kit/mono.ts']){
 const code=readFileSync(f,'utf8').replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
 assert.doesNotMatch(code,/node:vm|\bfrom\s*['"]vm['"]|\beval\s*\(|\bFunction\s*\(|\bnew\s+Function\b|\bimport\s*\(/,`${f} has no vm, eval, Function or dynamic import`);
}
ok();

// ---- (a) The reference: isogen.js + the 7 definition files, pal() patched with MONO.
const refGlobals=Object.create(null) as Globals;vm.createContext(refGlobals,NO_CODEGEN);
for(const f of ['isogen.js',...DEFINITIONS])run(refGlobals,f);
const refIcons=refGlobals.ICONS as Record<string,IconDef>;
const sourced=Object.keys(refIcons);
assert.equal(sourced.length,fixture.sourced,`the source defines ${fixture.sourced} icons`);
assert.equal(sourced.filter(id=>!refIcons[id].label).length,120,'120 sourced icons have no label in source, so the index supplies it');
injectMeta(refIcons);
{const basePal=refGlobals.pal as (f:string,s:string)=>KitPalette;refGlobals.pal=(f:string,s:string)=>isMonoState(s)?Object.assign({},MONO[s]):basePal(f,s);}
const reference=(refGlobals.buildAll as (s:readonly string[])=>Record<string,string>)(STATES);
ok();

// ---- (b) The port: the definition files only, with createKit() as their global object.
const kit:Kit=createKit();vm.createContext(kit,NO_CODEGEN);
for(const f of DEFINITIONS)run(kit,f);
assert.deepEqual(Object.keys(kit.ICONS),sourced,'the definition files fill the kit\'s own ICONS, in the same order');
injectMeta(kit.ICONS);
const port=kit.buildAll(STATES);
ok();

// ---- (c) Gate: port == reference for 193/193 x 12, with no tolerance.
{
 assert.deepEqual(Object.keys(port).sort(),Object.keys(reference).sort(),'the same files');
 const variants=sourced.length*STATES.length*MODES.length;assert.equal(Object.keys(port).length,variants);
 const differ:string[]=[];
 for(const id of sourced)for(const st of STATES)for(const mode of MODES){
  const k=key(mode,st,id),a=port[k],b=reference[k];
  if(a!==b){let i=0;while(i<a.length&&a[i]===b[i])i++;differ.push(`${k} at byte ${i}: port ${JSON.stringify(a.slice(i,i+60))} vs isogen.js ${JSON.stringify(b.slice(i,i+60))}`);}
 }
 assert.deepEqual(differ.slice(0,5),[],`port == isogen.js for every variant (${differ.length} of ${variants} differ)`);
 console.log(`(c) port == isogen.js: ${sourced.length}/${sourced.length} icons x ${STATES.length*MODES.length} variants, byte for byte.`);
}
ok();

// ---- (d) Gate: port vs the library after the D9 canonicalisation; all 12 variants per icon.
const strip=(s:string)=>s.replace(/<metadata>[\s\S]*?<\/metadata>/g,'').replace(/^<svg\b[^>]*>/,'').replace(/<\/svg>\s*$/,'').replace(/<title>[\s\S]*?<\/title>/g,'');
const collapse=(s:string)=>s.replace(/<(path|ellipse|circle)(\s[^<>]*)?><\/\1>/g,'<$1$2/>');
const canon=(s:string)=>collapse(strip(s));
{
 assert.equal(fixture.variants,STATES.length*MODES.length);
 const misses:string[]=[];
 for(const id of sourced){
  const art=artFor(id as IconId);
  if(!STATES.every(st=>MODES.every(mode=>canon(port[key(mode,st,id)])===canon(art[st][mode]))))misses.push(id);
 }
 const matched=sourced.length-misses.length,known=[...fixture.misses].sort(),now=[...misses].sort();
 const fixed=known.filter(id=>!now.includes(id)),broken=now.filter(id=>!known.includes(id));
 assert.ok(fixed.length===0&&broken.length===0,`the miss set changed: now passing ${JSON.stringify(fixed)}, now failing ${JSON.stringify(broken)}. Update scripts/fixtures/kit-golden.json knowingly.`);
 assert.equal(matched,fixture.matched);assert.ok(matched>=178,`${matched} of ${sourced.length} sourced icons match all 12 variants; exit 2 needs at least 178`);
 console.log(`(d) port vs the library: ${matched}/${sourced.length} sourced icons byte-identical in all ${fixture.variants} variants after canonicalisation; the ${misses.length} known misses are unchanged (${misses.join(', ')}).`);
}
ok();

// ---- (e) Gate: mono token closure over all 385 library icons.
{
 const off:Record<string,Partial<Record<ArtState,string[]>>>={};let files=0;
 for(const {id} of index.icons){
  const art=artFor(id as IconId);
  for(const st of ['mono-light','mono-dark'] as const){
   const tokens=new Set(Object.values(MONO[st])),seen=new Set<string>();
   for(const mode of MODES){
    const svg=art[st][mode];files++;
    for(const m of svg.matchAll(/\b(?:fill|stroke|stop-color)="([^"]*)"/g))seen.add(m[1]);
    for(const m of svg.matchAll(/#[0-9a-fA-F]{3,8}\b/g))seen.add(m[0]);
    assert.doesNotMatch(svg,/\b(?:rgba?|hsla?)\(|\bcurrentColor\b|\bstyle="/i,`${id} ${st} ${mode} names colours only as attributes`);
   }
   const bad=[...seen].filter(c=>!tokens.has(c)).sort();
   if(bad.length)(off[id]??={})[st]=bad;
  }
 }
 assert.deepEqual(off,fixture.monoExceptions,'every mono colour is a MONO token of its state, apart from the documented exceptions');
 assert.equal(files,index.count*4);
 console.log(`(e) mono closure: all ${files} mono files of the ${index.count} library icons use only MONO tokens, apart from ${Object.entries(off).map(([id,v])=>`${id} (${Object.entries(v).map(([s,c])=>`${s} ${c!.join(' ')}`).join(', ')})`).join('; ')}.`);
}
ok();

// ---- (f) At most 5 s in all, measured from process start: tsx, the 14 MB art import and every check above.
const ms=Math.round(process.uptime()*1000);
assert.ok(ms<=5000,`check-kit-golden took ${ms} ms from process start; the limit is 5000`);
ok();
console.log(`PASS: ${checks} kit golden checks in ${ms} ms from process start (inventory, pal and the MONO pin, late binding, paths, the differential, no vm in the port, reference, port, port == isogen.js, the library golden, mono closure, time).`);
