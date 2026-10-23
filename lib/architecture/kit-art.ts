import {art as bundled} from './kit-art.json';
import {KIT_ART_ALL} from '../art/kit-default.ts';
import type {Architecture} from './model.ts';
import {isKitId} from '../shapes/registry.ts';
import {ART_STATES,CS_ID,ShapeError,type CsId,type IconArt} from '../shapes/types.ts';
/** The art of the kit-shape registry, drawn at build time (scripts/build-kit-art.ts, from lib/shapes/compile.ts), so
 *  no request ever compiles a spec and the compiler stays out of every runtime bundle. check-explain-render proves
 *  every id against the compiler and the bytes scripts/fixtures/shapes-golden.json pins.
 *  kitArt is a chain (P3 plan 3.13, D8): the six P2 shapes bundled in kit-art.json (frozen at those six), then art
 *  loaded per id (the Worker from /kit/<id>.json in lib/art/worker.ts, the browser through lib/studio/prepare.ts),
 *  then, in Node only, every id (lib/art/kit-default.ts; every bundle gets kit-none.ts), then the browser's
 *  placeholder, which only lib/studio/kit-client.ts sets. Otherwise it throws KitArtMissing, and a share render
 *  loads the shape and draws again (withArt). */
// A named import, so a bundle holds the six's art and not the file's $comment.
const raw=bundled as unknown as Record<string,IconArt>;
const freeze=(art:IconArt):IconArt=>{for(const s of ART_STATES)Object.freeze(art[s]);return Object.freeze(art);};
const table=Object.create(null) as Record<string,IconArt>;
for(const [id,art] of Object.entries(raw))if(CS_ID.test(id))table[id]=freeze(art);
Object.freeze(table);
/** The ids kit-art.json bundles: the six P2 shapes, sorted. */
export const KIT_ART_IDS:readonly CsId[]=Object.freeze(Object.keys(table).sort() as CsId[]);
/** No art is held for this id. A strict draw throws it where the browser would otherwise draw the placeholder. */
export class KitArtMissing extends ShapeError{override name='KitArtMissing';readonly id:CsId;constructor(id:CsId){super('Some shapes did not load. Check your connection and try again.');this.id=id;}}
/** Six states, each with a clean and an animated string: the shape of a /kit/<id>.json `art`. */
export const isKitArt=(v:unknown):v is IconArt=>!!v&&typeof v==='object'&&ART_STATES.every(s=>{const e=(v as Record<string,{clean?:unknown;animated?:unknown}>)[s];return !!e&&typeof e.clean==='string'&&typeof e.animated==='string';});
const loaded=new Map<CsId,IconArt>(),listeners=new Set<()=>void>();
let placeholder:((id:CsId)=>IconArt)|null=null,strict=0;
const held=(id:CsId):IconArt|undefined=>Object.hasOwn(table,id)?table[id]:loaded.get(id)??(KIT_ART_ALL&&Object.hasOwn(KIT_ART_ALL,id)?freeze(KIT_ART_ALL[id]):undefined);
/** The six states of a registry shape. Throws ShapeError for any other id, and KitArtMissing for a registry id whose
 *  art is not held, unless the browser's placeholder may answer (outside strictKitArt). */
export function kitArt(id:CsId):IconArt{
 if(!CS_ID.test(id)||!isKitId(id))throw new ShapeError('This shape is not in the kit.');
 const art=held(id);
 if(art)return art;
 if(placeholder&&!strict)return placeholder(id);
 throw new KitArtMissing(id);
}
/** Whether a registry id's own art is held: bundled, loaded or (Node) built in. The placeholder does not count. */
export function hasKitArt(id:CsId):boolean{return CS_ID.test(id)&&isKitId(id)&&!!held(id);}
/** Keeps art loaded for a registry id (frozen), and tells every listener (onKitArtLoaded). Art that is held already,
 *  or for an id the registry lacks, is ignored. */
export function addLoadedKitArt(id:CsId,art:IconArt):void{
 if(!isKitId(id)||held(id))return;
 if(!isKitArt(art))throw new ShapeError('A kit shape that loaded has no art.');
 loaded.set(id,freeze(Object.fromEntries(ART_STATES.map(s=>[s,{clean:art[s].clean,animated:art[s].animated}])) as IconArt));
 for(const f of [...listeners])f();
}
/** Calls `f` whenever kit art lands; returns the unsubscribe. */
export function onKitArtLoaded(f:()=>void):()=>void{listeners.add(f);return ()=>{listeners.delete(f);};}
/** The browser's stand-in for art not loaded yet (kit-client.ts). Node, the SSR build and the Worker never set it. */
export function setKitArtPlaceholder(f:((id:CsId)=>IconArt)|null):void{placeholder=f;}
/** Runs a draw for a file or a share with the placeholder off, so none can reach either: a missing shape throws
 *  KitArtMissing instead. A draw that returns a promise keeps the placeholder off until it settles. */
export function strictKitArt<T>(draw:()=>T):T{
 strict++;let async=false;
 try{
  const r=draw();
  if(r&&typeof (r as {then?:unknown}).then==='function'){async=true;return Promise.resolve(r).finally(()=>{strict--;}) as T;}
  return r;
 }finally{if(!async)strict--;}
}
/** The kit shapes a diagram draws: node.shape for every node whose shape the diagram holds (D6), sorted, distinct. */
export function kitArtIdsOf(a:Pick<Architecture,'nodes'|'shapes'>):CsId[]{
 const shapes=a.shapes;
 return [...new Set(a.nodes.flatMap(n=>n.shape&&CS_ID.test(n.shape)&&shapes&&Object.hasOwn(shapes,n.shape)?[n.shape as CsId]:[]))].sort();
}
