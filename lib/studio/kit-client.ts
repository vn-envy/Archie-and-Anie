import {useMemo} from 'react';
import type {Architecture} from '../architecture/model';
import type {ComponentPalette} from '../architecture/palette';
import {nodeArt,artDataUri} from '../architecture/node-art';
import {KIT_ART_IDS} from '../architecture/kit-art';
import {KIT_SHAPES,KIT_SHAPE_NAMES} from '../shapes/registry';
import type {CsId} from '../shapes/types';
import type {Project} from './project';
/** The canvas's side of kit art per id (P3 plan 3.13, D8), for DiagramStudio and its dialogs. Loading goes through
 *  import('./prepare') behind the SSR guard, so the SSR build, and with it the Worker, never holds prepare.ts. Every
 *  kit shape is bundled today, so nothing is ever missing; WS-E adds the browser placeholder and the loads these
 *  hooks follow. The studio tab imports prepare.ts itself, so this module stays out of the home page's graph. */

/** A number that changes when missing kit art lands, for the canvas drawing's memo. */
export const useKitArt:(a:Architecture)=>number=()=>0;
/** The picker's kit shapes (explain viewers only), each with its thumbnail for `palette`: the bundled P2 six. */
export function useKitThumbs(on:boolean,palette:ComponentPalette):{id:CsId;label:string;thumb:string}[]|undefined{
 return useMemo(()=>on?Object.values(KIT_SHAPE_NAMES).filter(id=>KIT_ART_IDS.includes(id)).map(id=>({id,label:KIT_SHAPES[id].label,thumb:artDataUri(nodeArt({id:'kit-shape',label:KIT_SHAPES[id].label,kind:'service',description:'',evidence:'',shape:id},{shapes:{[id]:KIT_SHAPES[id]}}),palette)})):undefined,[on,palette]);
}
/** Every kit shape a project draws, loaded, before a strict draw for a file or a share (strictKitArt). */
export async function preparedProject(p:Project):Promise<Project>{if(import.meta.env.SSR)throw new Error('Exports run in the browser.');return (await import('./prepare')).prepareProject(p);}
