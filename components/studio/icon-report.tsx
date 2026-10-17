'use client';
import {Check} from 'lucide-react';
import {catalog,type IconId} from '@/lib/architecture/icon-catalog';
import type {IconRep,IconStatus} from '@/lib/architecture/rep';
import type {ComponentPalette} from '@/lib/architecture/render';
import './explain.css';
/** The status chip for how a component's icon was chosen (docs/strategy/p2-explain-foundation-plan.md, WS-D step 5),
 *  with the resolver's shortlist beside it. Shown only to explain viewers (the studio's `explain` prop), only for a
 *  component that carries a report (node.rep), and never drawn on the diagram itself. */
export const CHIP:Record<IconStatus,string>={exact:'Exact match','needs-review':'Needs review',generic:'Generic stand-in'};
const HINT:Record<IconStatus,string>={
 exact:'This icon matched the component exactly.',
 'needs-review':'This icon is a close match. Check it, or pick another from the shortlist.',
 generic:'No library icon fits this component, so a generic one stands in. Pick one from the shortlist or a kit shape.'};
/** The same, for a plan that can look but not change the component. */
const READ_ONLY_HINT:Record<IconStatus,string>={
 exact:HINT.exact,
 'needs-review':'This icon is a close match. The shortlist shows the alternatives.',
 generic:'No library icon fits this component, so a generic one stands in.'};
/** `current` is the icon the component shows now. Picking from the shortlist (`onPick`) replaces it and clears the
 *  report, as the Component shape picker does. Without `onPick` (a view-only plan) the shortlist is shown, not offered. */
export function IconReport({rep,palette,current,onPick}:{rep:IconRep;palette:ComponentPalette;current:string;onPick?:(id:IconId)=>void}){
 const options=rep.candidates.filter(id=>Object.hasOwn(catalog,id)).slice(0,4);
 return <div className="editor-icon-report" data-status={rep.status}>
  <div className="editor-icon-report-head"><span className="editor-status-chip" data-status={rep.status}>{CHIP[rep.status]}</span><small>{(onPick?HINT:READ_ONLY_HINT)[rep.status]}</small></div>
  {options.length>0&&<div className="editor-shortlist" role="group" aria-label="Shortlist">
   {options.map(id=>{const label=catalog[id].label,img=<span className="studio-picker-thumbnail" data-palette={palette}><i className="studio-thumb-art" style={{backgroundImage:`url("/icon-library/svg/${palette}/${id}.svg")`}}/></span>;
    return onPick?<button key={id} type="button" className="editor-shortlist-item" aria-pressed={id===current} aria-label={id===current?`Keep ${label}`:`Use ${label}`} title={label} onClick={()=>onPick(id)}>{img}<span>{label}</span>{id===current&&<Check size={13}/>}</button>
     :<span key={id} className="editor-shortlist-item" aria-current={id===current||undefined} title={label}>{img}<span>{label}</span></span>;})}
  </div>}
 </div>;
}
