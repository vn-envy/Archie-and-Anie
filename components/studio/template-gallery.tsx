'use client';
import {useEffect,useState} from 'react';
import type {Project} from '@/lib/studio/project';
import {loadTemplate,templateCards,type TemplateCard,type TemplateKind} from '@/lib/studio/templates';
/** The template gallery (P3 plan 3.14, D19): one chip per tier-0 template, read from the static gallery index. Opening
 *  one loads the built project (its id checked against the index) and hands it to the tab. The studio tab mounts it
 *  lazily behind the SSR guard, for explain viewers (`me.explain`; `me.templates` after the P1 sync). It edits nothing,
 *  so Espresso viewers may open, play and export a template; the plan gate covers every editing control. If the index
 *  cannot be read, the gallery shows nothing, as before it existed. */
export type TemplateGalleryProps={onOpen:(p:Project)=>void};
const KIND:Record<TemplateKind,string>={process:'Process',cycle:'Cycle',journey:'Journey',timeline:'Timeline',system:'Diagram'};
const cardTitle=(c:TemplateCard)=>`${KIND[c.kind]}, ${c.steps} steps, about ${Math.round(c.seconds916)} s as a 9:16 video`;
export function TemplateGallery({onOpen}:TemplateGalleryProps){
 const [cards,setCards]=useState<TemplateCard[]>([]);
 const [opening,setOpening]=useState('');
 const [error,setError]=useState('');
 useEffect(()=>{let live=true;templateCards().then(c=>{if(live)setCards(c);},()=>{});return()=>{live=false;};},[]);
 if(!cards.length)return null;
 async function open(c:TemplateCard){
  setError('');setOpening(c.id);
  try{onOpen(await loadTemplate(c.id));}
  catch{setError(`The ${c.title} template could not be opened. Try again.`);}
  finally{setOpening('');}
 }
 return <div className="source-examples" role="group" aria-label="Templates" aria-busy={!!opening}>
  <span>Or open a template</span>
  {cards.map(c=><button key={c.id} type="button" className="source-chip" title={cardTitle(c)} aria-label={`${c.title}: ${cardTitle(c)}`} disabled={!!opening} onClick={()=>void open(c)}>{c.title}</button>)}
  {error&&<p className="source-note" role="alert">{error}</p>}
 </div>;
}
