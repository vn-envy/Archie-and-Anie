import type {Architecture} from '../architecture/model';
import type {ComponentPalette} from '../architecture/palette';
import type {CsId} from '../shapes/types';
import type {Project} from './project';
/** Kit art and specs per id, loaded before they are drawn (P3 plan 3.13, D8). Client only: every caller reaches it
 *  through import() behind the SSR guard (kit-client.ts). Today every shape a diagram can hold is bundled, so these
 *  have nothing to load; WS-E fetches /kit/<id>.json for the ids not held. */
export const prepareArchitecture:(a:Pick<Architecture,'nodes'|'shapes'>,get?:typeof fetch)=>Promise<void>=async()=>{};
export const prepareProject:(p:Project,get?:typeof fetch)=>Promise<Project>=async p=>p;
/** The kit shapes an IR text names (shape=cs_…), loaded before compileIr reads their specs. */
export async function prepareIr(text:string,get?:typeof fetch):Promise<void>{
 const ids=[...new Set([...text.matchAll(/\bshape=(cs_[0-9a-f]{12})\b/g)].map(m=>m[1] as CsId))];
 if(ids.length)await prepareArchitecture({nodes:ids.map((shape,i)=>({id:`s${i}`,label:'',kind:'service',description:'',evidence:'',shape}))},get);
}
/** The picker's and the chips' thumbnails for one palette, from /kit/thumbs-<palette>.json (WS-E). */
export const kitThumbs:(palette:ComponentPalette)=>Promise<Record<CsId,{label:string;svg:string}>>=async()=>({});
