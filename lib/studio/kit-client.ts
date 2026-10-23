import {useEffect,useMemo,useState} from 'react';
import type {Architecture} from '../architecture/model';
import type {ComponentPalette} from '../architecture/palette';
import {nodeArt,artDataUri} from '../architecture/node-art';
import {KIT_ART_IDS,hasKitArt,kitArtIdsOf,onKitArtLoaded,setKitArtPlaceholder} from '../architecture/kit-art';
import {artFor} from '../art/source';
import {KIT_SHAPES,KIT_SHAPE_NAMES} from '../shapes/registry';
import {ART_STATES,type CsId,type IconArt} from '../shapes/types';
import type {Project} from './project';
/** The canvas's side of kit art per id (P3 plan 3.13, D8), for DiagramStudio and its dialogs. A bundle holds the six
 *  P2 shapes; any other is loaded through import('./prepare') behind the SSR guard, so the SSR build, and with it the
 *  Worker, never holds prepare.ts. The studio tab imports prepare.ts itself, so this module stays out of the home
 *  page's graph. */
const prepare=()=>import.meta.env.SSR?Promise.reject(new Error('Kit shapes load in the browser.')):import('./prepare');
const queued=new Set<CsId>();
/** Loads a shape the canvas drew with the placeholder; kit-art.ts announces it when it lands. */
function queue(id:CsId){
 if(queued.has(id))return;queued.add(id);
 void prepare().then(m=>m.prepareArchitecture({nodes:[{id:'kit',label:'',kind:'service',description:'',evidence:'',shape:id}]})).catch(()=>{}).finally(()=>queued.delete(id));
}
/** The browser's stand-in while a shape loads: concept_card's art in every state, marked with the id it stands for,
 *  so a draw never waits on the network and a test can find what is pending. Strict draws (files and shares) never
 *  get it (strictKitArt). */
function pending(id:CsId):IconArt{
 queue(id);
 const card=artFor('concept_card'),wrap=(s:string)=>`<g data-kit-pending="${id}">${s}</g>`;
 return Object.fromEntries(ART_STATES.map(s=>[s,{clean:wrap(card[s].clean),animated:wrap(card[s].animated)}])) as IconArt;
}
if(!import.meta.env.SSR&&typeof window!=='undefined')setKitArtPlaceholder(pending);
/** A number that changes when missing kit art lands, for the canvas drawing's memo: the canvas first draws a shape it
 *  lacks with the placeholder, and redraws sharp once it loads. */
export function useKitArt(a:Architecture):number{
 const [version,setVersion]=useState(0);
 useEffect(()=>onKitArtLoaded(()=>setVersion(v=>v+1)),[]);
 useEffect(()=>{for(const id of kitArtIdsOf(a))if(!hasKitArt(id))queue(id);},[a]);
 return version;
}
/** The picker's kit shapes (explain viewers only): every current registry name. The six P2 shapes carry their
 *  thumbnail for `palette`, drawn here; any other has an empty one, which the picker fills from the palette's sheet
 *  (prepare.ts kitThumbs) when it first opens. */
export function useKitThumbs(on:boolean,palette:ComponentPalette):{id:CsId;label:string;thumb:string;held:boolean}[]|undefined{
 return useMemo(()=>on?[...new Set(Object.values(KIT_SHAPE_NAMES))].map(id=>KIT_ART_IDS.includes(id)?{id,label:KIT_SHAPES[id].label,thumb:artDataUri(nodeArt({id:'kit-shape',label:KIT_SHAPES[id].label,kind:'service',description:'',evidence:'',shape:id},{shapes:{[id]:KIT_SHAPES[id]}}),palette),held:true}:{id,label:Object.keys(KIT_SHAPE_NAMES).find(n=>KIT_SHAPE_NAMES[n]===id)!.replace(/_/g,' ').replace(/^./,c=>c.toUpperCase()),thumb:'',held:false}):undefined,[on,palette]);
}
/** Every kit shape a project draws, loaded, before a strict draw for a file or a share (strictKitArt). */
export async function preparedProject(p:Project):Promise<Project>{if(import.meta.env.SSR)throw new Error('Exports run in the browser.');return (await import('./prepare')).prepareProject(p);}
