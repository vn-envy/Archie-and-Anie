import {useMemo} from 'react';
import type {Architecture} from '../architecture/model';
import type {ComponentPalette} from '../architecture/palette';
import {nodeArt,artDataUri} from '../architecture/node-art';
import {KIT_ART_IDS} from '../architecture/kit-art';
import {KIT_SHAPES,KIT_SHAPE_NAMES} from '../shapes/registry';
import type {CsId} from '../shapes/types';
import type {Project} from './project';
/** The studio's side of kit art per id (P3 plan 3.13, D8). Loading goes through import('./prepare') behind the SSR
 *  guard, so the SSR build, and with it the Worker, never holds prepare.ts. Every kit shape is bundled today, so
 *  nothing is ever missing; WS-E adds the browser placeholder and the loads these hooks follow. */

/** A number that changes when missing kit art lands, for the canvas drawing's memo. */
export const useKitArt:(a:Architecture)=>number=()=>0;
/** The picker's kit shapes (explain viewers only), each with its thumbnail for `palette`: the bundled P2 six. */
export function useKitThumbs(on:boolean,palette:ComponentPalette):{id:CsId;label:string;thumb:string}[]|undefined{
 return useMemo(()=>on?Object.values(KIT_SHAPE_NAMES).filter(id=>KIT_ART_IDS.includes(id)).map(id=>({id,label:KIT_SHAPES[id].label,thumb:artDataUri(nodeArt({id:'kit-shape',label:KIT_SHAPES[id].label,kind:'service',description:'',evidence:'',shape:id},{shapes:{[id]:KIT_SHAPES[id]}}),palette)})):undefined,[on,palette]);
}
/** Fire and forget: start loading the kit art a new canvas draws, so it sharpens within one fetch. */
export function preloadKitArt(a:Pick<Architecture,'nodes'|'shapes'>):void{if(import.meta.env.SSR)return;void import('./prepare').then(m=>m.prepareArchitecture(a)).catch(()=>{});}
/** Every kit shape a project draws, loaded, before a strict draw for a file or a share (strictKitArt). */
export async function preparedProject(p:Project):Promise<Project>{if(import.meta.env.SSR)throw new Error('Exports run in the browser.');return (await import('./prepare')).prepareProject(p);}
/** IR names its kit shapes as shape=cs_…; their specs must be held before compileIr reads them. */
export async function prepareIrShapes(text:string):Promise<void>{
 const ids=[...new Set(text.match(/\bshape=cs_[0-9a-f]{12}\b/g)??[])].map(s=>s.slice(6) as CsId);
 if(!ids.length||import.meta.env.SSR)return;
 await (await import('./prepare')).prepareArchitecture({nodes:ids.map((shape,i)=>({id:`s${i}`,label:'',kind:'service',description:'',evidence:'',shape}))});
}
