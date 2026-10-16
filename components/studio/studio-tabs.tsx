'use client';
import {useState,type KeyboardEvent} from 'react';
import {CircleAlert,LoaderCircle,Lock,Plus,Workflow,X} from 'lucide-react';
import './studio-tabs.css';

export type StripTab={id:string;title:string;drawing:boolean;unseen:boolean;failed:boolean};

/** The studio's tabs, drawn like a browser's: a row of tabs split by hairline bars, the one on screen joined to the
 *  canvas below. Each shows whether it is drawing, has a finished diagram you have not looked at, or failed. The
 *  plus opens another tab up to the plan's limit, then offers the plan with more. */
export function StudioTabs({tabs,active,limit,locked,onSelect,onClose,onNew,onRename}:{
 tabs:StripTab[];active:string;limit:number;
 /** The plus leads to an upgrade rather than a new tab. */
 locked:boolean;
 onSelect:(id:string)=>void;onClose:(id:string)=>void;onNew:()=>void;
 /** The diagram's name is edited in its tab: double-click the title or press F2. */
 onRename:(id:string,title:string)=>void;
}){
 const [editing,setEditing]=useState<{id:string;value:string}|null>(null);
 function startRename(t:StripTab){onSelect(t.id);setEditing({id:t.id,value:t.title==='New diagram'?'':t.title});}
 function finish(save:boolean){if(editing&&save&&editing.value.trim())onRename(editing.id,editing.value.trim());setEditing(null);requestAnimationFrame(()=>document.getElementById(`studio-tab-${active}`)?.focus());}
 // Arrow keys move between tabs, Home and End jump to the ends; Delete closes the focused tab.
 function key(e:KeyboardEvent<HTMLDivElement>){
  const i=tabs.findIndex(t=>t.id===active);if(i<0)return;
  const to=e.key==='ArrowRight'?(i+1)%tabs.length:e.key==='ArrowLeft'?(i-1+tabs.length)%tabs.length:e.key==='Home'?0:e.key==='End'?tabs.length-1:-1;
  if(editing)return;
  if(e.key==='F2'){e.preventDefault();const t=tabs[i];if(t)startRename(t);return;}
  if(to>=0){e.preventDefault();onSelect(tabs[to].id);requestAnimationFrame(()=>document.getElementById(`studio-tab-${tabs[to].id}`)?.focus());}
  else if(e.key==='Delete'&&(e.target as HTMLElement).getAttribute('role')==='tab'){e.preventDefault();onClose(active);}
 }
 const full=tabs.length>=limit;
 return <div className="studio-tabs">
  <div className="studio-tab-list" role="tablist" aria-label="Open diagrams" onKeyDown={key}>
   {tabs.map(t=>{const on=t.id===active;return <div key={t.id} className={`studio-tab${on?' is-active':''}${t.drawing?' is-drawing':''}`}>
    {editing?.id===t.id?<span className="studio-tab-edit"><span className="studio-tab-status" aria-hidden="true"><Workflow size={13}/></span><input className="studio-tab-input" aria-label="Diagram name" autoFocus maxLength={100} value={editing.value} placeholder="Name this diagram" onFocus={e=>e.currentTarget.select()} onChange={e=>setEditing({id:t.id,value:e.target.value})} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();finish(true);}if(e.key==='Escape'){e.preventDefault();finish(false);}}} onBlur={()=>finish(true)}/></span>:
    <button type="button" role="tab" id={`studio-tab-${t.id}`} aria-selected={on} aria-controls="studio-tab-panel" tabIndex={on?0:-1} title={`${t.title} · double-click to rename`} onClick={()=>onSelect(t.id)} onDoubleClick={()=>startRename(t)} onAuxClick={e=>{if(e.button===1)onClose(t.id);}}>
     <span className="studio-tab-status" aria-hidden="true">{t.drawing?<LoaderCircle className="spin" size={13}/>:t.failed?<CircleAlert size={13}/>:t.unseen?<i className="studio-tab-dot"/>:<Workflow size={13}/>}</span>
     <span className="studio-tab-title">{t.title}</span>
     {t.drawing&&<span className="sr-only">, drawing</span>}{t.unseen&&!t.drawing&&<span className="sr-only">, ready</span>}
    </button>}
    <button type="button" className="studio-tab-close" aria-label={`Close ${t.title}`} tabIndex={on?0:-1} onClick={()=>onClose(t.id)}><X size={12}/></button>
   </div>;})}
  </div>
  <button type="button" className={`studio-tab-new${locked?' is-locked':''}`} aria-label={locked?'Open another tab (upgrade)':'New diagram tab'} title={locked?`Draw diagrams side by side with a bigger plan`:full?`${limit} tab${limit>1?'s':''} is the most`:'New diagram tab'} onClick={onNew}>
   <Plus size={15}/>{locked&&<Lock className="studio-tab-lock" size={9}/>}
  </button>
  <span className="studio-tab-count" aria-label={`${tabs.length} of ${limit} tabs open`}>{tabs.length}/{limit}</span>
 </div>;
}
