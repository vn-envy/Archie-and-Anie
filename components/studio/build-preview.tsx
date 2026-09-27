'use client';
import {useEffect,useMemo,useRef} from 'react';
import {renderSvg} from '@/lib/architecture/render';
import type {Architecture,Edge,Node} from '@/lib/architecture/model';
import type {BuildEvent} from '@/lib/architecture/generate-compact';

/** Draws the diagram while the compact extractor is still writing it: each grounded component
 *  fades in and each connection draws as its line arrives. The layout re-flows as the graph grows,
 *  so this is a preview; the final result replaces it. Nothing here is trusted or saved. */
export function partialArchitecture(events:BuildEvent[]):Architecture{
 const nodes:Node[]=[],edges:Edge[]=[];let title='';
 for(const e of events){
  if(e.type==='title')title=e.title;
  else if(e.type==='concept'&&!nodes.some(n=>n.id===e.id))nodes.push({id:e.id,label:e.label,kind:e.kind as Node['kind'],icon:e.icon,description:'',evidence:''});
  else if(e.type==='relation'&&!edges.some(x=>x.id===e.id))edges.push({id:e.id,source:e.from,target:e.to,label:e.label,kind:e.kind as Edge['kind'],evidence:'',inferred:false});
 }
 return {title:title||'Building…',summary:'',nodes,edges,boundaries:[],flows:[],notes:[]};
}

export function BuildPreview({events,dark}:{events:BuildEvent[];dark:boolean}){
 const a=useMemo(()=>partialArchitecture(events),[events]);
 const svg=useMemo(()=>a.nodes.length?renderSvg(a,{dark}):'',[a,dark]);
 const host=useRef<HTMLDivElement>(null),seen=useRef(new Set<string>());
 useEffect(()=>{
  const root=host.current;if(!root)return;
  // Only what is new animates; everything already shown stays still while the layout re-flows.
  for(const g of root.querySelectorAll<SVGGElement>('[data-node],[data-edge]')){
   const key=g.dataset.node?`n:${g.dataset.node}`:`e:${g.dataset.edge}`;
   if(!seen.current.has(key)){seen.current.add(key);g.classList.add('aa-build-new');}
  }
 },[svg]);
 const concepts=a.nodes.length,relations=a.edges.length;
 return <div className="build-preview" role="status" aria-live="polite">
  <p className="build-stage">{concepts?`${concepts} component${concepts===1?'':'s'} found · ${relations} connection${relations===1?'':'s'}`:'Reading your document…'}</p>
  {svg&&<div ref={host} className="build-canvas" aria-hidden dangerouslySetInnerHTML={{__html:svg}}/>}
 </div>;
}
