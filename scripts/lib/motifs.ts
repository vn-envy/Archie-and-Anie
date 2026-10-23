import {readFileSync} from 'node:fs';
import {z} from 'zod';
import {iconIds,type IconId} from '../../lib/architecture/icon-catalog.ts';
import {cylAxis,type SpecPart} from '../../lib/shapes/spec.ts';
import type {ShapeSpec} from '../../lib/shapes/types.ts';
import {similarity,type NearNeighbour,type SidecarText} from './gates-raster.ts';
import type {Raster} from './raster.ts';
/** The motif check (docs/strategy/p3-explain-anything-plan.md, D6 and 3.11), over assets/shapes/motifs.json. A shape
 *  matches a motif by its structural detector, or by G8 similarity at or above the motif's threshold against one of
 *  its reference icons (64 px, light). Each flag says which (`by`), because the two gate on their own (M and Mr in
 *  gates-raster.ts). The thresholds are the integrator's (thresholds.json), never the motif list's. A match is a flag unless the sidecar declares the motif and its object and
 *  useWhen match the motif's `allowed`. A figure's sidecar declares `person` by its `person` field, and a figure
 *  holding a coin declares `coin` too. Build and test time only. */
export type Motif={id:string;meaning:string;allowed:string;references:IconId[];detect:'figure'|'coin-stack'|'hex-prism'|'raster'};
export const MOTIFS_FILE='assets/shapes/motifs.json';
const source=z.string().min(1).refine(v=>{try{new RegExp(v,'i');return true;}catch{return false;}},'a regexp source');
const motifSchema=z.object({id:z.string().regex(/^[a-z][a-z0-9_]*$/),meaning:z.string().min(1),allowed:source,
 references:z.array(z.string().refine(v=>(iconIds as readonly string[]).includes(v),'a library icon id')),
 detect:z.enum(['figure','coin-stack','hex-prism','raster'])}).strict();
export function loadMotifs(file=MOTIFS_FILE):Motif[]{
 const raw=JSON.parse(readFileSync(file,'utf8')) as {motifs:unknown};
 const list=z.array(motifSchema).min(1).parse(raw.motifs) as Motif[];
 if(new Set(list.map(m=>m.id)).size!==list.length)throw new Error(`${file}: a motif id is used twice`);
 return list;
}
/** A disc: a cylinder no longer than its radius. */
const flat=(c:{from:readonly number[];to:readonly number[];r:number})=>cylAxis(c.from,c.to)!==null&&Math.hypot(...c.from.map((x,i)=>x-c.to[i]))<=c.r;
/** Why `spec` draws the motif by its structure, or null. */
export function detect(spec:Pick<ShapeSpec,'parts'|'accents'>,m:Motif):string|null{
 const parts=spec.parts as SpecPart[];
 switch(m.detect){
  case 'figure':{const n=parts.filter(p=>(p.p as string)==='figure').length;return n?`${n} figure part${n>1?'s':''}`:null;}
  case 'coin-stack':{
   if(spec.accents?.gold)return 'the gold accent';
   const discs=parts.flatMap(p=>p.p==='cyl'?[p]:p.p==='union'?p.of.filter(q=>q.p==='cyl'):[]).filter(flat).length;
   return discs>=2?`${discs} flat cylinders`:null;
  }
  case 'hex-prism':{
   const hex=parts.filter(p=>(p.p==='extrude'||p.p==='plate')&&p.profile.shape==='poly'&&p.profile.pts.length===6&&even(p.profile.pts)).length;
   return hex?`${hex} hexagonal prism${hex>1?'s':''}`:null;
  }
  case 'raster':return null;
 }
}
/** Six sides within 30% of their mean length: a hexagon, not any six-point outline. */
function even(pts:readonly (readonly number[])[]):boolean{
 const sides=pts.map((p,i)=>Math.hypot(p[0]-pts[(i+1)%6][0],p[1]-pts[(i+1)%6][1])),mean=sides.reduce((a,b)=>a+b,0)/6;
 return sides.every(s=>Math.abs(s-mean)<=0.3*mean);
}
/** The motifs a sidecar may carry. */
export function declared(meta:Pick<SidecarText,'motif'|'person'>):Set<string>{
 const out=new Set<string>();
 if(meta.motif)out.add(meta.motif);
 if(meta.person){out.add('person');if(meta.person.prop==='coin')out.add('coin');}
 return out;
}
export type MotifFlag={motif:string;reason:string;by:'structure'|'raster'};
/** The gate a flag counts under: M for a structural detector, Mr for raster similarity alone. */
export const motifGate=(f:Pick<MotifFlag,'by'>):'M'|'Mr'=>f.by==='raster'?'Mr':'M';
/** The flags of one shape. `spec` is null for a drawing with no spec (a library icon in the calibration), which only
 *  the raster detection reads; `refs` holds the reference icons' rasters; a motif's threshold is `thresholds[id]`,
 *  else `T`, and raster detection is skipped when neither is known. */
export function motifFlags(spec:Pick<ShapeSpec,'parts'|'accents'>|null,meta:SidecarText,r:Raster,refs:ReadonlyMap<string,Raster>,
 o:{motifs:Motif[];T:number|null;thresholds?:Record<string,number>;self?:string}):MotifFlag[]{
 const out:MotifFlag[]=[],mine=declared(meta),text=`${meta.object} ${meta.useWhen}`;
 for(const m of o.motifs){
  let why=spec?detect(spec,m):null,by:MotifFlag['by']='structure';
  const t=o.thresholds?.[m.id]??o.T;
  if(!why&&t!==null&&t!==undefined)for(const ref of m.references){
   if(ref===o.self)continue;
   const q=refs.get(ref);if(!q)throw new Error(`motifFlags: no raster for the reference icon ${ref}`);
   const s=similarity(r,q).sim;if(s>=t){why=`sim ${s.toFixed(3)} to ${ref} (threshold ${t})`;by='raster';break;}
  }
  if(!why)continue;
  if(!mine.has(m.id))out.push({motif:m.id,by,reason:`draws the ${m.id} motif (${why}), and the sidecar does not declare it`});
  else if(!new RegExp(m.allowed,'i').test(text))out.push({motif:m.id,by,reason:`declares the ${m.id} motif (${why}), but its object and useWhen do not mean ${m.meaning}`});
 }
 return out;
}
/** What is wrong with thresholds.json's known near-neighbours, [] when nothing is: each names a reference icon of a
 *  raster motif, is a library icon outside that motif's references, still measures its recorded similarity (to 3
 *  places) and sits at or above the motif's threshold (else it is no near-neighbour). */
export function nearNeighbourProblems(list:readonly NearNeighbour[],motifs:readonly Motif[],lib:ReadonlyMap<string,Raster>,o:{T:number|null;thresholds?:Record<string,number>}):string[]{
 const out:string[]=[];
 for(const n of list){
  const m=motifs.find(x=>x.id===n.motif),t=o.thresholds?.[n.motif]??o.T,at=`near-neighbour ${n.icon}`;
  if(!m||m.detect!=='raster'){out.push(`${at}: ${n.motif} is not a raster motif`);continue;}
  if(!(m.references as string[]).includes(n.reference)){out.push(`${at}: ${n.reference} is not a reference icon of ${n.motif}`);continue;}
  const a=lib.get(n.icon),b=lib.get(n.reference);
  if(!a||!b||(m.references as string[]).includes(n.icon)){out.push(`${at}: not a library icon outside ${n.motif}'s references`);continue;}
  const sim=similarity(a,b).sim;
  if(sim.toFixed(3)!==n.sim.toFixed(3))out.push(`${at}: measures ${sim.toFixed(4)} to ${n.reference}, not the recorded ${n.sim}`);
  if(t===null||t===undefined||sim<t)out.push(`${at}: ${sim.toFixed(3)} is under ${n.motif}'s threshold ${t}, so it is no near-neighbour`);
 }
 return out;
}
