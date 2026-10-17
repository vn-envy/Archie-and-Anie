import type {IconId} from '../architecture/icon-catalog.ts';
import {ART_STATES,type IconArt} from '../shapes/types.ts';
import {ArtMissing,addArtSource,mapSource} from './source.ts';
import {ART_VERSION} from './version.ts';
/** Per-id art on the Worker (D7). Its RSC build bundles no art (build/art-env-plugin.ts), so a share render first
 *  loads the icons it draws from static assets: /art/<ART_VERSION>/<id>.json, one file per icon with its six states
 *  (scripts/build-art.mjs). The loaded icons stay for the life of the isolate (never evicted; all 385 are about
 *  13 MB) and answer first in the art chain. Without an ASSETS binding (Node, tests, the esbuild harnesses) nothing
 *  happens and the bundled art answers as before. */
const loaded=new Map<IconId,IconArt>();
let joined=false;
const ID=/^[a-z0-9_]{1,60}$/;
const isArt=(v:unknown):v is IconArt=>!!v&&typeof v==='object'&&ART_STATES.every(s=>{const e=(v as Record<string,{clean?:unknown;animated?:unknown}>)[s];return !!e&&typeof e.clean==='string'&&typeof e.animated==='string';});
async function fetchOne(id:IconId,assets:Fetcher){
 // A miss is logged and not remembered: the draw then throws ArtMissing, and withArt asks again.
 let status=0;
 try{
  // The binding reads only the path. The host is localhost because the dev server's ASSETS (Vite) refuses others.
  const r=await assets.fetch(`http://localhost/art/${ART_VERSION}/${id}.json`);status=r.status;
  if(r.ok){const art:unknown=await r.json();if(isArt(art)){loaded.set(id,art);return;}}
  else await r.body?.cancel();
 }catch{/* reported below */}
 console.log(JSON.stringify({event:'art_fetch_failed',id,status}));
}
/** Loads, in parallel, every id in `ids` that this isolate does not hold yet (at most 30 per share). The first call
 *  with a binding puts the loaded map first in the chain. Each request fetches what it lacks itself: a fetch still
 *  running for another request is not waited on, because a Worker may not wait on another request's I/O. Two draws
 *  that start together may fetch the same file twice; the loaded art is plain data and is shared. */
export async function loadArtFromAssets(ids:IconId[],assets:Fetcher|undefined):Promise<void>{
 if(!assets)return;
 if(!joined){addArtSource(mapSource(loaded),'first');joined=true;}
 await Promise.all([...new Set(ids)].filter(id=>ID.test(id)&&!loaded.has(id)).map(id=>fetchOne(id,assets)));
}
/** Loads `ids`, then draws. A draw that still meets an icon with no art (ArtMissing) has that icon loaded and is drawn
 *  again, at most twice; each retry is logged. */
export async function withArt<T>(ids:IconId[],assets:Fetcher|undefined,draw:()=>T|Promise<T>):Promise<T>{
 await loadArtFromAssets(ids,assets);
 for(let retry=0;;retry++){
  try{return await draw();}
  catch(e){
   if(!(e instanceof ArtMissing)||!assets||retry>=2)throw e;
   console.log(JSON.stringify({event:'art_missing_retry',id:String(e.id).slice(0,60)}));
   await loadArtFromAssets([e.id],assets);
  }
 }
}
