import {names as idNames,ids as idTable,retired as idRetired} from './registry-ids.json';
import {specs as p2Specs} from './registry-p2.json';
import {NODE_REGISTRY} from './registry-default.ts';
import type {Architecture} from '../architecture/model.ts';
import {canonicalJson} from './id.ts';
import {sha256Hex} from './sha256.ts';
import {CS_ID,ShapeError,type CsId,type ShapeSpec} from './types.ts';
import {MAX_SHAPES} from './limits.ts';
/** The kit-shape registry (D17; P3 plan 3.13, D8). WS-C's build-shapes generates it from assets/shapes/** into
 *  registry-data.json, append-only: changing a shape adds a new id, and a retired spec stays drawable by id but is
 *  hidden from the picker. A diagram may carry registry specs only, so nothing on the parse path compiles or gates a
 *  spec: this module compares canonical text, or a hash of it.
 *  What a build holds: in Node, the whole registry (registry-default.ts); in a bundle, which gets registry-none.ts,
 *  registry-ids.json (every id's name, kit and hash, and the retired list) and the six P2 specs of registry-p2.json.
 *  A bundle loads any other spec per id (prepare.ts from /kit/<id>.json, addLoadedSpec) and checks a posted one by
 *  its hash, so the share and SSR chunks never hold the specs. */
// Named imports, so a bundle holds only these keys of each file (not registry-p2.json's $comment).
const IDS={names:idNames as Record<string,CsId>,ids:idTable as Record<string,{kit:number;h:string}>,retired:idRetired as CsId[]};
const held=NODE_REGISTRY??{names:IDS.names,specs:p2Specs as unknown as Record<string,ShapeSpec>,retired:IDS.retired};
const deepFreeze=<T>(v:T):T=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){for(const x of Object.values(v))deepFreeze(x);Object.freeze(v);}return v;};
/** A frozen lookup table with no prototype, so `__proto__` or `toString` can never resolve to anything. */
const table=<V>(entries:[string,V][]):Readonly<Record<string,V>>=>{const t=Object.create(null) as Record<string,V>;for(const [k,v] of entries)Object.defineProperty(t,k,{value:v,enumerable:true});return Object.freeze(t);};
/** The specs this build holds from the start, retired ones included: every spec ever shipped in Node, the six P2 ones
 *  in a bundle. */
export const KIT_SHAPES:Readonly<Record<CsId,ShapeSpec>>=table(Object.entries(held.specs).filter(([id])=>CS_ID.test(id)).map(([id,spec])=>[id,deepFreeze(structuredClone(spec))]));
/** Hex digits 13-32 of every registry id's canonical-spec sha256 (the id holds digits 1-12), retired ids included. */
const HASH=table(Object.entries(IDS.ids).filter(([id])=>CS_ID.test(id)).map(([id,x])=>[id,x.h]));
/** A registry id, current or retired: one whose spec this build holds, or one registry-ids.json lists. */
export function isKitId(id:string):id is CsId{return CS_ID.test(id)&&(Object.hasOwn(KIT_SHAPES,id)||Object.hasOwn(HASH,id));}
const retired=new Set<string>(held.retired);
/** Current names to ids, for the picker and IR authors. Retired ids are left out. */
export const KIT_SHAPE_NAMES:Readonly<Record<string,CsId>>=table(Object.entries(held.names).filter(([,id])=>isKitId(id)&&!retired.has(id)));
/** The most kit shapes one diagram may hold (lib/shapes/limits.ts; SHARE_LIMITS.shapes matches it). */
export {MAX_SHAPES};
/** Specs loaded per id after the start (a bundle only), each checked against its id first. */
const loaded=new Map<CsId,ShapeSpec>();
/** Whether `text`, a canonical spec, is the spec of registry id `id`: its sha256 is the id's 12 digits and the
 *  registry's next 20. */
const hashed=(id:CsId,text:string)=>{if(!Object.hasOwn(HASH,id))return false;const h=sha256Hex(text);return h.slice(0,12)===id.slice(3)&&h.slice(12,32)===HASH[id];};
/** Keeps a spec loaded for a registry id (prepare.ts), deep-frozen; throws ShapeError when it is not that id's spec. */
export function addLoadedSpec(id:CsId,spec:unknown):void{
 if(shapeById(id))return;
 let ok=false;try{ok=isKitId(id)&&hashed(id,canonicalJson(spec));}catch{ok=false;}
 if(!ok)throw new ShapeError('A kit shape that loaded differs from the kit\'s own.');
 loaded.set(id,deepFreeze(structuredClone(spec) as ShapeSpec));
}
/** The spec of a registry id this build holds (bundled, loaded, or in Node every one), or undefined. */
export function shapeById(id:string):ShapeSpec|undefined{return !CS_ID.test(id)?undefined:Object.hasOwn(KIT_SHAPES,id)?KIT_SHAPES[id as CsId]:loaded.get(id as CsId);}
/** The spec of a registry id: bundled P2 six, then loaded, then (Node) every spec. Throws ShapeError otherwise. */
export function specFor(id:CsId):ShapeSpec{
 const spec=shapeById(id);
 if(!spec)throw new ShapeError(isKitId(id)?'This shape has not loaded yet. Check your connection and try again.':'This diagram uses a shape that is not in the kit.');
 return spec;
}
export function shapeByName(name:string):{id:CsId;spec:ShapeSpec}|undefined{
 if(!Object.hasOwn(KIT_SHAPE_NAMES,name))return undefined;
 const id=KIT_SHAPE_NAMES[name],spec=shapeById(id);return spec?{id,spec}:undefined;
}
/** Each registry id's canonical spec text, once known: computed from a spec this build holds, or a posted text whose
 *  hash matched (content addressing gives an id one canonical text). */
const canonical=new Map<string,string>();
const known=(id:CsId)=>{let text=canonical.get(id);if(text===undefined&&shapeById(id)){text=canonicalJson(shapeById(id));canonical.set(id,text);}return text;};
/** Throws ShapeError unless the diagram's shapes are registry specs, byte for byte in canonical form, at most
 *  MAX_SHAPES of them, and every node.shape names one of them. A spec this build holds is compared as text; any other
 *  registry id's by the hash registry-ids.json records, so the Worker checks a P3 shape without its spec. A no-op for
 *  a diagram with neither. */
export function assertShapes(a:Pick<Architecture,'nodes'|'shapes'>):void{
 const shapes:unknown=a.shapes,named=a.nodes.filter(n=>n.shape!==undefined);
 if(shapes===undefined&&!named.length)return;
 if(shapes!==undefined&&(shapes===null||typeof shapes!=='object'||Array.isArray(shapes)))throw new ShapeError('Kit shapes must map shape ids to their specs.');
 const map=(shapes??{}) as Record<string,unknown>,keys=Object.keys(map);
 if(keys.length>MAX_SHAPES)throw new ShapeError(`A diagram holds at most ${MAX_SHAPES} kit shapes.`);
 for(const k of keys){
  if(!isKitId(k))throw new ShapeError('This diagram uses a shape that is not in the kit.');
  let same:boolean;
  try{const text=canonicalJson(map[k]),want=known(k);same=want!==undefined?text===want:hashed(k,text);if(same&&want===undefined)canonical.set(k,text);}catch{same=false;}
  if(!same)throw new ShapeError('A kit shape in this diagram differs from the kit\'s own.');
 }
 for(const n of named)if(typeof n.shape!=='string'||!Object.hasOwn(map,n.shape))throw new ShapeError('A component uses a kit shape the diagram does not include.');
}
