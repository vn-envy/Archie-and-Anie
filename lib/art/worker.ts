import type {IconId} from '../architecture/icon-catalog.ts';
import {KIT_ART_IDS} from '../architecture/kit-art.ts';
import {ART_STATES,CS_ID,type CsId,type IconArt} from '../shapes/types.ts';
import {ArtMissing,addArtSource,mapSource,type ArtId} from './source.ts';
import {ART_VERSION} from './version.ts';
/** Per-id art on the Worker (D7; P3 plan, D8). Its RSC build bundles no library art and no kit art beyond the P2 six
 *  (build/art-env-plugin.ts), so a share render first loads what it draws from static assets: a library icon from
 *  /art/<ART_VERSION>/<id>.json (one file per icon with its six states, scripts/build-art.mjs), a kit shape from
 *  /kit/<id>.json ({spec, art}, scripts/build-kit-art.ts; ids are content-addressed, so the path has no version).
 *  The loaded art stays for the life of the isolate (never evicted; all 385 icons are about 13 MB) and answers first
 *  in the art chain. Without an ASSETS binding (Node, tests, the esbuild harnesses) nothing happens and the bundled
 *  art answers as before. */
const loaded=new Map<IconId,IconArt>();
/** Kit art loaded here, by id. lib/architecture/kit-art.ts's chain takes it from addLoadedKitArt once WS-0a's seam
 *  has merged (P3 WS-E step 4); until then only ids outside the bundled six land here, and the registry holds none. */
const loadedKit=new Map<CsId,IconArt>();
let joined=false;
const ID=/^[a-z0-9_]{1,60}$/;
const isArt=(v:unknown):v is IconArt=>!!v&&typeof v==='object'&&ART_STATES.every(s=>{const e=(v as Record<string,{clean?:unknown;animated?:unknown}>)[s];return !!e&&typeof e.clean==='string'&&typeof e.animated==='string';});
const isKit=(id:string):id is CsId=>CS_ID.test(id);
const heldKit=(id:CsId)=>KIT_ART_IDS.includes(id)||loadedKit.has(id);
async function fetchOne(id:ArtId,assets:Fetcher){
 // A miss is logged and not remembered: the draw then throws ArtMissing (or KitArtMissing), and withArt asks again.
 const kit=isKit(id);let status=0;
 try{
  // The binding reads only the path. The host is localhost because the dev server's ASSETS (Vite) refuses others.
  const r=await assets.fetch(kit?`http://localhost/kit/${id}.json`:`http://localhost/art/${ART_VERSION}/${id}.json`);status=r.status;
  if(r.ok){
   const body:unknown=await r.json(),art=kit?(body as {art?:unknown}|null)?.art:body;
   if(isArt(art)){if(kit)loadedKit.set(id,art);else loaded.set(id as IconId,art);return;}
  }else await r.body?.cancel();
 }catch{/* reported below */}
 console.log(JSON.stringify({event:kit?'kit_fetch_failed':'art_fetch_failed',id,status}));
}
/** Loads, in parallel, every id in `ids` that this isolate does not hold yet: library icons (at most 30 per share)
 *  and kit shapes outside the bundled six (at most 12). The first call with a binding puts the loaded library map
 *  first in the chain. Each request fetches what it lacks itself: a fetch still running for another request is not
 *  waited on, because a Worker may not wait on another request's I/O. Two draws that start together may fetch the
 *  same file twice; the loaded art is plain data and is shared. */
export async function loadArtFromAssets(ids:ArtId[],assets:Fetcher|undefined):Promise<void>{
 if(!assets)return;
 if(!joined){addArtSource(mapSource(loaded),'first');joined=true;}
 await Promise.all([...new Set(ids)].filter(id=>isKit(id)?!heldKit(id):ID.test(id)&&!loaded.has(id as IconId)).map(id=>fetchOne(id,assets)));
}
/** The id a draw lacked: ArtMissing's icon, or KitArtMissing's shape (lib/architecture/kit-art.ts, matched by name so
 *  this module needs nothing from that seam). */
const missing=(e:unknown):ArtId|null=>e instanceof ArtMissing?e.id:e instanceof Error&&e.name==='KitArtMissing'&&isKit(String((e as {id?:unknown}).id))?(e as unknown as {id:CsId}).id:null;
/** Loads `ids`, then draws. A draw that still meets an icon or kit shape with no art (ArtMissing, KitArtMissing) has
 *  it loaded and is drawn again, at most twice; each retry is logged. */
export async function withArt<T>(ids:ArtId[],assets:Fetcher|undefined,draw:()=>T|Promise<T>):Promise<T>{
 await loadArtFromAssets(ids,assets);
 for(let retry=0;;retry++){
  try{return await draw();}
  catch(e){
   const id=missing(e);
   if(id===null||!assets||retry>=2)throw e;
   console.log(JSON.stringify({event:'art_missing_retry',id:String(id).slice(0,60)}));
   await loadArtFromAssets([id],assets);
  }
 }
}
/** Kit art this isolate has loaded, or undefined (read by check-startup; WS-E step 4 hands each load to kit-art.ts). */
export const loadedKitArt=(id:CsId):IconArt|undefined=>loadedKit.get(id);
