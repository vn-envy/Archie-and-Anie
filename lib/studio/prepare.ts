import type {Architecture} from '../architecture/model';
import type {ComponentPalette} from '../architecture/palette';
import {KitArtMissing,addLoadedKitArt,hasKitArt,isKitArt} from '../architecture/kit-art';
import {addLoadedSpec,isKitId,shapeById} from '../shapes/registry';
import type {CsId} from '../shapes/types';
import type {Project} from './project';
/** Kit art and specs per id, loaded before they are drawn (P3 plan 3.13, D8). Client only: every caller reaches it
 *  through import() behind the SSR guard (kit-client.ts, studio-tab.tsx), so the SSR build, and with it the Worker,
 *  never holds it (check-startup j). A bundle holds the six P2 shapes; any other registry id's spec and art come from
 *  /kit/<id>.json, once per page, into the registry's and kit-art.ts's chains. */
const loading=new Map<CsId,Promise<void>>();
async function loadOne(id:CsId,get:typeof fetch){
 const r=await get(`/kit/${id}.json`);
 if(!r.ok)throw new KitArtMissing(id);
 const body=await r.json() as {spec?:unknown;art?:unknown}|null,art=body?.art;
 if(!shapeById(id))addLoadedSpec(id,body?.spec);
 if(!hasKitArt(id)){if(!isKitArt(art))throw new KitArtMissing(id);addLoadedKitArt(id,art);}
}
/** Loads the spec and art of every registry id a node names (node.shape) that this page does not hold yet. Rejects
 *  with KitArtMissing (or ShapeError for a file that is not its id's) when one cannot be loaded; the next call tries
 *  again. */
export async function prepareArchitecture(a:Pick<Architecture,'nodes'|'shapes'>,get:typeof fetch=fetch):Promise<void>{
 const ids=[...new Set(a.nodes.flatMap(n=>typeof n.shape==='string'&&isKitId(n.shape)&&(!shapeById(n.shape)||!hasKitArt(n.shape))?[n.shape]:[]))];
 await Promise.all(ids.map(id=>{
  let p=loading.get(id);
  if(!p){p=loadOne(id,get).finally(()=>loading.delete(id));loading.set(id,p);}
  return p;
 }));
}
/** The project, once every kit shape it draws is loaded (the strict paths: downloads, the video and the share). */
export async function prepareProject(p:Project,get:typeof fetch=fetch):Promise<Project>{await prepareArchitecture(p.architecture,get);return p;}
/** The kit shapes an IR text names (shape=cs_…), loaded before compileIr reads their specs. */
export async function prepareIr(text:string,get?:typeof fetch):Promise<void>{
 const ids=[...new Set([...text.matchAll(/\bshape=(cs_[0-9a-f]{12})\b/g)].map(m=>m[1] as CsId))];
 if(ids.length)await prepareArchitecture({nodes:ids.map((shape,i)=>({id:`s${i}`,label:'',kind:'service',description:'',evidence:'',shape}))},get);
}
const sheets=new Map<ComponentPalette,Promise<Record<CsId,{label:string;svg:string}>>>();
/** The picker's and the chips' thumbnails for one palette, from /kit/thumbs-<palette>.json: every current registry
 *  id, {label, svg}. Fetched once per palette; a failed fetch is tried again next time. */
export function kitThumbs(palette:ComponentPalette,get:typeof fetch=fetch):Promise<Record<CsId,{label:string;svg:string}>>{
 let p=sheets.get(palette);
 if(!p){
  p=get(`/kit/thumbs-${palette}.json`).then(async r=>{if(!r.ok)throw new Error('The kit thumbnails did not load.');return await r.json() as Record<CsId,{label:string;svg:string}>;});
  p.catch(()=>sheets.delete(palette));sheets.set(palette,p);
 }
 return p;
}
