import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {z} from 'zod';
import '../../lib/art/default.ts';
import {artFor} from '../../lib/art/source.ts';
import type {IconId} from '../../lib/architecture/icon-catalog.ts';
import {compileShape} from '../../lib/shapes/compile.ts';
import {roleOf,type SpecPart} from '../../lib/shapes/spec.ts';
import type {ArtState,IconArt,ShapeSpec} from '../../lib/shapes/types.ts';
import {FRAME,lightness,mask,maskBox,morph,rasterArt,type Raster} from './raster.ts';
/** Raster gates G6 and G8 (docs/strategy/p3-explain-anything-plan.md, D6 and 3.11). Build and test time only:
 *  check-shapes, shape-draft and calibrate-raster-gates.ts run them, and only on compiled art.
 *  - G6, legibility, at 24, 32 and 64 px in the light and ink-on-light states, each drawn alone on its house
 *    background: (a) one silhouette, i.e. exactly one 8-connected component of the alpha >= 0.5 mask holds at least 1%
 *    of the frame, at 32 and 64 px (24 px is reported); (b) that mask covers 0.15 to 0.55 of the frame; (c) at least 3
 *    tonal levels, i.e. distinct round(L* / 100 × 8) bins each holding at least 3% of the opaque pixels, at 32 and
 *    64 px; (d) the distinguishing part (the part the sidecar's `mark` names, else the glyph, else a figure's prop,
 *    else the first mark; a figure's own distinguishing part is its prop) is at least 12 units across its shorter side
 *    as drawn, after the fit.
 *  - G8, distinctness, at 64 px in the light state: sim = 0.4 IoU(silhouettes) + 0.6 Pearson(Sobel magnitude of L*
 *    inside each silhouette eroded by a pixel, over the union of the two silhouettes), against the 385 library icons
 *    and every registry shape. A shape whose nearest neighbour reaches T names it in its sidecar's `distinguish`;
 *    T + 0.10 fails as a near-duplicate.
 *  T and any G6 rule that more than 10% of the library fails are calibrated (calibrate-raster-gates.ts). What is adopted
 *  is in RASTER_DIR/thresholds.json (adopted on the integrator's call 3 of 22 Oct), each gate's status on its own (G6
 *  also reports only for a batch whose engine mask run disagreed or did not happen); a gate reports only until that
 *  file says `gate` for it. The file also records each known near-neighbour of a raster motif: a library icon at or
 *  above the motif's threshold that is not the motif, kept in view instead of raising the threshold over it.
 *  The motif check is two gates (integrator call 10 of 21 Oct: "the motif check gates on the structural detectors
 *  first"): M, a flag found by a structural detector (a figure, a coin stack, a hex prism), and Mr, a flag found only
 *  by raster similarity to a motif's reference icons. Mr may gate only once M does, and reports when the file leaves it
 *  out.
 *  Every raster is the 122-unit layout frame (FRAME) at px, as 3.11 has it; the product draws the 130-unit viewBox, so
 *  G6's 32 px is about 34 px of the product's 32 px icon, and the engine mask step must use the same frame. */

/** What G6, G8 and the motif check report; the same shape as ShapeIssue, whose gate union names them once WS-Ba's
 *  types are merged. */
export type RasterIssue={gate:'G6'|'G8'|'M'|'Mr';state?:ArtState;part?:string;message:string};
/** The sidecar text the raster gates and the motif check read (lib/shapes/meta.ts's ShapeMeta has these fields). */
export type SidecarText={object:string;useWhen:string;distinguish:string;mark?:string;motif?:string;person?:{prop?:string}};
/** The house backgrounds (shape-sheet.ts's light and ink-on-light pages). */
export const BACKGROUND={light:'#f8f9fc','mono-light':'#f8f9fb'} as const;
export const G6_STATES=['light','mono-light'] as const;
export const G6_SIZES=[24,32,64] as const;
export const G6_GATED:readonly number[]=[32,64];
/** components: most components holding COMPONENT of the frame (and at least 1); coverage: [min, max]; levels: fewest
 *  tonal bins holding LEVEL_SHARE of the opaque pixels; mark: the distinguishing part's shorter side, in units. */
export type G6Rules={components:number;coverage:[number,number];levels:number;mark:number};
export const G6_RULES:G6Rules={components:1,coverage:[0.15,0.55],levels:3,mark:12};
export const COMPONENT=0.01,LEVEL_SHARE=0.03,DUPLICATE=0.1;
export const RASTER_DIR='docs/evaluations/raster-gates-2026-11';
export const RASTER_GATES=['G6','G8','M','Mr'] as const;
export type RasterGate=(typeof RASTER_GATES)[number];
type Batch=number|'R';
/** A library icon that reaches a raster motif's reference at or above its threshold without being that motif. Library
 *  icons are never checked, so it flags nothing; a shape drawn like it would sit near it under G8. */
export type NearNeighbour={motif:string;icon:string;reference:string;sim:number;reason:string};
/** status: each gate's own; g6ReportOnly: the batches whose engine mask run disagreed or did not happen (D6). */
export type Thresholds={status:Record<RasterGate,'report'|'gate'>;g6ReportOnly:Batch[];g6:G6Rules;T:number|null;motifs:Record<string,number>;nearNeighbours:NearNeighbour[];source:string};
const unit=z.number().min(0).max(1),mode=z.enum(['report','gate']);
const adoptedSchema=z.object({status:z.object({G6:mode,G8:mode,M:mode,Mr:mode.default('report')}).strict()
  .refine(s=>s.Mr!=='gate'||s.M==='gate','Mr (the raster motif detection) gates only once M (the structural detectors) does: integrator call 10'),
 g6ReportOnly:z.array(z.union([z.number().int().min(1),z.literal('R')])),
 g6:z.object({components:z.number().int().min(1),coverage:z.tuple([unit,unit]),levels:z.number().int().min(1).max(9),mark:z.number().positive()}).strict(),
 T:unit,motifs:z.record(unit),
 nearNeighbours:z.array(z.object({motif:z.string().min(1),icon:z.string().min(1),reference:z.string().min(1),sim:unit,reason:z.string().min(12)}).strict()).default([])}).strict();
/** thresholds.json's content, checked; Mr reports when the file leaves it out. */
export const parseThresholds=(v:unknown):Omit<Thresholds,'source'>=>adoptedSchema.parse(v) as Omit<Thresholds,'source'>;
export const REPORT_ONLY={G6:'report',G8:'report',M:'report',Mr:'report'} as const;
/** The adopted thresholds, or until the integrator records them the plan's G6 rules, the calibrated T, report only. */
export function thresholds(root='.'):Thresholds{
 const adopted=join(root,RASTER_DIR,'thresholds.json'),cal=join(root,RASTER_DIR,'calibration.json');
 if(existsSync(adopted))return {...parseThresholds(JSON.parse(readFileSync(adopted,'utf8'))),source:adopted};
 const T=existsSync(cal)?(JSON.parse(readFileSync(cal,'utf8')) as {g8:{T:number}}).g8.T:null;
 return {status:{...REPORT_ONLY},g6ReportOnly:[],g6:G6_RULES,T,motifs:{},nearNeighbours:[],source:T===null?'the plan (no calibration yet)':`${cal} (proposed T; not adopted)`};
}
/** Whether `gate` blocks a shape of `batch` (unknown: every batch). */
export const gating=(th:Pick<Thresholds,'status'|'g6ReportOnly'>,gate:RasterGate,batch?:Batch)=>
 th.status[gate]==='gate'&&!(gate==='G6'&&batch!==undefined&&th.g6ReportOnly.includes(batch));
export const statusLine=(th:Pick<Thresholds,'status'|'g6ReportOnly'>)=>RASTER_GATES.map(g=>`${g} ${th.status[g]}`).join(', ')+(th.g6ReportOnly.length?` (G6 reports for batch ${th.g6ReportOnly.join(', ')})`:'');

// ---- G6.
export type G6Stat={state:(typeof G6_STATES)[number];px:number;components:number;coverage:number;levels:number};
/** Components of `m` (8-connected) holding at least `min` pixels. */
export function components(m:Uint8Array,px:number,min:number):number{
 const seen=new Uint8Array(m.length),stack:number[]=[];let big=0;
 for(let i=0;i<m.length;i++){
  if(!m[i]||seen[i])continue;
  let size=0;seen[i]=1;stack.push(i);
  while(stack.length){
   const j=stack.pop()!,x=j%px,y=(j-x)/px;size++;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=px||Y>=px)continue;const k=Y*px+X;if(m[k]&&!seen[k]){seen[k]=1;stack.push(k);}}
  }
  if(size>=min)big++;
 }
 return big;
}
/** Distinct round(L × 8) bins holding at least `share` of the pixels set in `m`. */
export function levels(L:Float32Array,m:Uint8Array,share:number):number{
 const bins=new Array(9).fill(0);let n=0;
 for(let i=0;i<m.length;i++)if(m[i]){bins[Math.max(0,Math.min(8,Math.round(L[i]*8)))]++;n++;}
 return n?bins.filter(b=>b>=share*n).length:0;
}
export function g6Stats(art:IconArt):G6Stat[]{
 const out:G6Stat[]=[];
 for(const state of G6_STATES)for(const px of G6_SIZES){
  const r=rasterArt(art[state].clean,px),m=mask(r);
  out.push({state,px,components:components(m,px,COMPONENT*px*px),coverage:m.reduce((a,b)=>a+b,0)/(px*px),levels:levels(lightness(r,BACKGROUND[state]),m,LEVEL_SHARE)});
 }
 return out;
}
/** Rules (a)-(c) over the stats. */
export function g6Issues(stats:G6Stat[],rules:G6Rules=G6_RULES):RasterIssue[]{
 const out:RasterIssue[]=[];
 for(const s of stats){
  const at=`at ${s.px} px`,issue=(message:string)=>out.push({gate:'G6',state:s.state,message:`${message} ${at}`});
  if(G6_GATED.includes(s.px)&&(s.components<1||s.components>rules.components))issue(`(a) ${s.components} silhouettes of at least ${COMPONENT*100}% of the frame; ${rules.components===1?'exactly 1':`1 to ${rules.components}`}`);
  if(s.coverage<rules.coverage[0]||s.coverage>rules.coverage[1])issue(`(b) covers ${s.coverage.toFixed(3)} of the frame; ${rules.coverage[0]} to ${rules.coverage[1]}`);
  if(G6_GATED.includes(s.px)&&s.levels<rules.levels)issue(`(c) ${s.levels} tonal levels; at least ${rules.levels}`);
 }
 return out;
}
/** The light clean art cut into what each part drew, in part order: each part's own elements (a morph or a motion
 *  drawn at rest), found by compiling every prefix of the parts. That holds while parts paint in part order and no
 *  part redraws an earlier one, so each prefix's elements must be the full drawing's first ones by tag, fill and
 *  stroke (the fit moves only the geometry); a drawing that breaks it (a tube drawn behind an earlier part, a collar
 *  that splits its host) throws, until compileReport gives each part's element range. `draw` is the light animated
 *  art (a planted control swaps it). */
export function partLayers(spec:ShapeSpec,draw=(s:ShapeSpec)=>compileShape(s).light.animated):string[]{
 const leaves=(s:ShapeSpec)=>[...draw(s).matchAll(/<(path|circle|ellipse)\b([^>]*?)(\/>|>[\s\S]*?<\/\1>)/g)].map(m=>`<${m[1]}${m[2]}/>`);
 const look=(e:string)=>`${/^<\w+/.exec(e)![0]} ${(e.match(/\b(fill|stroke|stroke-width)="[^"]*"/g)??[]).join(' ')}`;
 const all=leaves(spec),parts=spec.parts as SpecPart[],ids=parts.map(p=>p.id),name=(i:number)=>parts[i].id??`#${i}`;
 const prefix=(k:number)=>{const s={...spec,parts:spec.parts.slice(0,k)};if(s.motion&&!ids.slice(0,k).includes(s.motion.part))delete s.motion;return s;};
 const layers:string[]=[];let from=0;
 for(let k=1;k<=parts.length;k++){
  const mine=k===parts.length?all:leaves(prefix(k)),n=mine.length;
  if(n<from)throw new Error(`partLayers: part ${name(k-1)} draws ${n-from} elements`);
  const at=mine.findIndex((e,i)=>look(e)!==look(all[i]));
  if(at>=0)throw new Error(`partLayers: part ${name(k-1)} is not painted in part order (element ${at} of the drawing is not the prefix's); its elements cannot be told apart`);
  layers.push(all.slice(from,n).join(''));from=n;
 }
 return layers;
}
/** The distinguishing part of G6 (d): the part the sidecar's `mark` names, else the glyph, else a figure with a prop,
 *  else the first mark. A figure's distinguishing part is its prop (D6), so `prop` marks that its prop is measured,
 *  not the whole figure. */
export function markPart(spec:ShapeSpec,mark?:string):{index:number;name:string;prop?:true}|{missing:string}{
 const parts=spec.parts as SpecPart[],name=(i:number)=>parts[i].id??`#${i}`,propOf=(i:number)=>{const q=parts[i];return q.p==='figure'&&q.prop!==undefined;};
 const at=(i:number)=>({index:i,name:name(i),...(propOf(i)?{prop:true as const}:{})});
 if(mark!==undefined){const i=parts.findIndex(p=>p.id===mark);return i<0?{missing:`the sidecar's mark ${JSON.stringify(mark)} names no part`}:at(i);}
 let i=parts.findIndex(p=>p.p==='glyph');if(i<0)i=parts.findIndex((_,k)=>propOf(k));if(i<0)i=parts.findIndex(p=>roleOf(p)==='mark');
 return i<0?{missing:'no part is named as the mark (sidecar mark), and there is no glyph, prop or mark'}:at(i);
}
/** What a figure's prop drew: the figure's layer ends with its prop (P10 draws it last, at its frame), so the prop is
 *  that layer's elements past the ones the same figure draws without it. Throws when the figure without its prop does
 *  not draw the same first elements. */
export function propLayer(spec:ShapeSpec,index:number,layers=partLayers(spec)):string{
 const parts=spec.parts as SpecPart[],q=parts[index];
 if(q.p!=='figure'||q.prop===undefined)throw new Error(`propLayer: part ${q.id??`#${index}`} is not a figure with a prop`);
 const bare={...q};delete bare.prop;
 const without={...spec,parts:parts.map((x,k)=>k===index?bare:x)} as ShapeSpec;
 const el=(l:string)=>[...l.matchAll(/<(path|circle|ellipse)\b[^>]*?\/>/g)].map(m=>m[0]);
 const look=(e:string)=>`${/^<\w+/.exec(e)![0]} ${(e.match(/\b(fill|stroke|stroke-width)="[^"]*"/g)??[]).join(' ')}`;
 const all=el(layers[index]),base=el(partLayers(without)[index]);
 if(base.length>=all.length||base.some((e,k)=>look(e)!==look(all[k])))throw new Error(`propLayer: the ${q.prop} prop is not drawn after its figure`);
 return all.slice(base.length).join('');
}
/** The shorter side of a layer as drawn, in frame units (drawn at 4 px a unit). */
export function drawnExtent(layer:string):number{
 const px=FRAME*4,b=maskBox(mask(rasterArt(layer,px)),px);
 return b?Math.min(b[2],b[3]):0;
}
export function g6(art:IconArt,spec:ShapeSpec,mark?:string,rules:G6Rules=G6_RULES):{issues:RasterIssue[];stats:G6Stat[];mark:{part?:string;extent?:number;missing?:string}}{
 const stats=g6Stats(art),issues=g6Issues(stats,rules),m=markPart(spec,mark);
 if('missing' in m){issues.push({gate:'G6',message:`(d) ${m.missing}`});return {issues,stats,mark:{missing:m.missing}};}
 let layers:string[];
 try{layers=partLayers(spec);}catch(e){const missing=`not measured: ${(e as Error).message}`;issues.push({gate:'G6',part:m.name,message:`(d) ${missing}`});return {issues,stats,mark:{part:m.name,missing}};}
 let layer=layers[m.index];
 if(m.prop){try{layer=propLayer(spec,m.index,layers);}catch(e){const missing=`not measured: ${(e as Error).message}`;issues.push({gate:'G6',part:m.name,message:`(d) ${missing}`});return {issues,stats,mark:{part:m.name,missing}};}}
 const extent=drawnExtent(layer),what=m.prop?`${m.name}'s prop`:m.name;
 if(extent<rules.mark)issues.push({gate:'G6',part:m.name,message:`(d) the distinguishing part${m.prop?' (the figure\'s prop)':''} is ${extent.toFixed(2)} units across its shorter side; at least ${rules.mark}`});
 return {issues,stats,mark:{part:what,extent}};
}

// ---- G8.
/** A raster's silhouette (its pixel indices), and its interior edge map with the sums the Pearson needs: the map is 0
 *  outside the silhouette, so over any union with another silhouette its sum and sum of squares are its own. */
type Features={px:number;on:Int32Array;bits:Uint8Array;e:Float32Array;ei:Int32Array;S:number;Q:number};
const cache=new WeakMap<Raster,Features>();
function features(r:Raster):Features{
 let f=cache.get(r);if(f)return f;
 const px=r.px,m=mask(r),L=lightness(r,BACKGROUND.light),inner=morph(m,px,1),e=new Float32Array(px*px);
 const at=(x:number,y:number)=>L[Math.max(0,Math.min(px-1,y))*px+Math.max(0,Math.min(px-1,x))];
 const on:number[]=[],ei:number[]=[];let S=0,Q=0;
 for(let y=0;y<px;y++)for(let x=0;x<px;x++){
  const i=y*px+x;if(m[i])on.push(i);
  if(!inner[i])continue;
  const gx=at(x+1,y-1)+2*at(x+1,y)+at(x+1,y+1)-at(x-1,y-1)-2*at(x-1,y)-at(x-1,y+1);
  const gy=at(x-1,y+1)+2*at(x,y+1)+at(x+1,y+1)-at(x-1,y-1)-2*at(x,y-1)-at(x+1,y-1);
  const g=Math.hypot(gx,gy);e[i]=g;if(g>0){ei.push(i);S+=g;Q+=g*g;}
 }
 f={px,on:Int32Array.from(on),bits:m,e,ei:Int32Array.from(ei),S,Q};cache.set(r,f);return f;
}
export function similarity(a:Raster,b:Raster):{iou:number;edge:number;sim:number}{
 if(a.px!==b.px)throw new Error('similarity: compare rasters of one size');
 const A=features(a),B=features(b);
 let inter=0,dot=0;
 for(let k=0;k<A.on.length;k++)inter+=B.bits[A.on[k]];
 for(let k=0;k<A.ei.length;k++){const i=A.ei[k];dot+=A.e[i]*B.e[i];}
 const union=A.on.length+B.on.length-inter,iou=union?inter/union:0;
 const cov=dot-A.S*B.S/(union||1),va=A.Q-A.S*A.S/(union||1),vb=B.Q-B.S*B.S/(union||1);
 const edge=va>1e-12&&vb>1e-12?cov/Math.sqrt(va*vb):0;
 return {iou,edge,sim:0.4*iou+0.6*edge};
}
export type Neighbour={id:string;iou:number;edge:number;sim:number};
/** The k most similar entries of `pool` to `pool.get(id)` (or to `r`), most similar first. */
export function nearest(id:string,pool:ReadonlyMap<string,Raster>,k=3,r=pool.get(id)):Neighbour[]{
 if(!r)throw new Error(`nearest: ${id} is not in the pool`);
 const out:Neighbour[]=[];
 for(const [other,q] of pool)if(other!==id)out.push({id:other,...similarity(r,q)});
 return out.sort((x,y)=>y.sim-x.sim||(x.id<y.id?-1:1)).slice(0,k);
}
const index=()=>JSON.parse(readFileSync('assets/isometry/index.json','utf8')) as {icons:{id:IconId;label:string;group:string}[]};
let library:Map<string,Raster>|undefined,labels:Map<string,string>|undefined;
/** Every library icon at 64 px in the light state, drawn once per process. */
export function libraryRasters():Map<string,Raster>{
 if(!library)library=new Map(index().icons.map(i=>[i.id,rasterArt(artFor(i.id).light.clean,64)]));
 return library;
}
export function libraryLabels():Map<string,string>{if(!labels)labels=new Map(index().icons.map(i=>[i.id,i.label]));return labels;}
/** The words that name a pool entry in `distinguish`: its id (a registry shape's is `shape:<name>`), with spaces for
 *  underscores, and each part of a library label ("Line haul / freight"). */
export function namesOf(key:string):string[]{
 const id=key.replace(/^shape:/,''),label=libraryLabels().get(id);
 return [...new Set([id,id.replace(/_/g,' '),...(label?label.split('/').map(s=>s.trim()):[])].map(s=>s.toLowerCase()).filter(Boolean))];
}
export const names=(text:string,key:string)=>namesOf(key).some(w=>new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}s?([^a-z0-9]|$)`,'i').test(text));
export function g8(id:string,meta:Pick<SidecarText,'distinguish'>,pool:ReadonlyMap<string,Raster>,T:number):{issues:RasterIssue[];nearest:Neighbour[]}{
 const near=nearest(id,pool,3),nn=near[0],issues:RasterIssue[]=[];
 if(nn&&nn.sim>=T+DUPLICATE)issues.push({gate:'G8',message:`a near-duplicate of ${nn.id} (sim ${nn.sim.toFixed(3)}; T + ${DUPLICATE} = ${(T+DUPLICATE).toFixed(2)})`});
 else if(nn&&nn.sim>=T&&!names(meta.distinguish,nn.id))issues.push({gate:'G8',message:`its nearest neighbour ${nn.id} has sim ${nn.sim.toFixed(3)}, at or above T = ${T}, and distinguish does not name it`});
 return {issues,nearest:near};
}
