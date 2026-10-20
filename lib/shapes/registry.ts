import data from './registry-data.json';
import type {Architecture} from '../architecture/model.ts';
import {canonicalJson} from './id.ts';
import {CS_ID,ShapeError,type CsId,type ShapeSpec} from './types.ts';
import {MAX_SHAPES} from './limits.ts';
/** The kit-shape registry (D17). registry-data.json is generated from assets/shapes/** by scripts/build-shapes.ts
 *  (WS-C) and is append-only: changing a shape adds a new id, and a retired spec stays here, drawable but hidden
 *  from the picker. In P2 a diagram may carry registry specs only, so nothing on the parse path hashes, compiles or
 *  gates a spec; this module only compares canonical text. */
type RegistryData={names:Record<string,CsId>;specs:Record<string,ShapeSpec>;retired:CsId[]};
const raw=data as unknown as RegistryData;
const deepFreeze=<T>(v:T):T=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){for(const x of Object.values(v))deepFreeze(x);Object.freeze(v);}return v;};
/** A frozen lookup table with no prototype, so `__proto__` or `toString` can never resolve to anything. */
const table=<V>(entries:[string,V][]):Readonly<Record<string,V>>=>{const t=Object.create(null) as Record<string,V>;for(const [k,v] of entries)Object.defineProperty(t,k,{value:v,enumerable:true});return Object.freeze(t);};
/** Every spec ever shipped, retired ones included. */
export const KIT_SHAPES:Readonly<Record<CsId,ShapeSpec>>=table(Object.entries(raw.specs).filter(([id])=>CS_ID.test(id)).map(([id,spec])=>[id,deepFreeze(structuredClone(spec))]));
const retired=new Set<string>(raw.retired);
/** Current names to ids, for the picker and IR authors. Retired ids are left out. */
export const KIT_SHAPE_NAMES:Readonly<Record<string,CsId>>=table(Object.entries(raw.names).filter(([,id])=>Object.hasOwn(KIT_SHAPES,id)&&!retired.has(id)));
/** The most kit shapes one diagram may hold (lib/shapes/limits.ts; SHARE_LIMITS.shapes matches it). */
export {MAX_SHAPES};
export function shapeById(id:string):ShapeSpec|undefined{return CS_ID.test(id)&&Object.hasOwn(KIT_SHAPES,id)?KIT_SHAPES[id as CsId]:undefined;}
export function shapeByName(name:string):{id:CsId;spec:ShapeSpec}|undefined{
 if(!Object.hasOwn(KIT_SHAPE_NAMES,name))return undefined;
 const id=KIT_SHAPE_NAMES[name];return {id,spec:KIT_SHAPES[id]};
}
const canonical=new Map<string,string>();
const kitText=(id:string)=>{let text=canonical.get(id);if(text===undefined){text=canonicalJson(KIT_SHAPES[id as CsId]);canonical.set(id,text);}return text;};
/** Throws ShapeError unless the diagram's shapes are registry specs, byte for byte in canonical form, at most
 *  MAX_SHAPES of them, and every node.shape names one of them. A no-op for a diagram with neither. */
export function assertShapes(a:Pick<Architecture,'nodes'|'shapes'>):void{
 const shapes:unknown=a.shapes,named=a.nodes.filter(n=>n.shape!==undefined);
 if(shapes===undefined&&!named.length)return;
 if(shapes!==undefined&&(shapes===null||typeof shapes!=='object'||Array.isArray(shapes)))throw new ShapeError('Kit shapes must map shape ids to their specs.');
 const map=(shapes??{}) as Record<string,unknown>,keys=Object.keys(map);
 if(keys.length>MAX_SHAPES)throw new ShapeError(`A diagram holds at most ${MAX_SHAPES} kit shapes.`);
 for(const k of keys){
  if(!shapeById(k))throw new ShapeError('This diagram uses a shape that is not in the kit.');
  let same:boolean;try{same=canonicalJson(map[k])===kitText(k);}catch{same=false;}
  if(!same)throw new ShapeError('A kit shape in this diagram differs from the kit\'s own.');
 }
 for(const n of named)if(typeof n.shape!=='string'||!Object.hasOwn(map,n.shape))throw new ShapeError('A component uses a kit shape the diagram does not include.');
}
