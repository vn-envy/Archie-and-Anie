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
/** A component drawn with a kit shape keeps the report on the library icon it had, but the chip says what it shows
 *  now, so it never contradicts the drawing: the report's status was about a library icon the component no longer
 *  uses. The shortlist still offers those icons in its place. */
export const KIT_CHIP='Kit shape';
const kitHint=(label:string,offered:boolean)=>offered?`Drawn with the ${label} kit shape. Pick a library icon from the shortlist to use it instead.`:`Drawn with the ${label} kit shape.`;
/** `current` is the icon the component shows now, and `shape` the label of the kit shape it is drawn with, if any.
 *  Picking from the shortlist (`onPick`) replaces either and clears the report, as the Component shape picker does.
 *  Without `onPick` (a view-only plan) the shortlist is shown, not offered. */
export function IconReport({rep,palette,current,shape,onPick}:{rep:IconRep;palette:ComponentPalette;current:string;shape?:string;onPick?:(id:IconId)=>void}){
 const options=rep.candidates.filter(id=>Object.hasOwn(catalog,id)).slice(0,4),status=shape?'shape':rep.status;
 return <div className="editor-icon-report" data-status={status}>
  <div className="editor-icon-report-head"><span className="editor-status-chip" data-status={status}>{shape?KIT_CHIP:CHIP[rep.status]}</span><small>{shape?kitHint(shape,!!onPick&&options.length>0):(onPick?HINT:READ_ONLY_HINT)[rep.status]}</small></div>
  {options.length>0&&<div className="editor-shortlist" role="group" aria-label="Shortlist">
   {options.map(id=>{const label=catalog[id].label,img=<span className="studio-picker-thumbnail" data-palette={palette}><i className="studio-thumb-art" style={{backgroundImage:`url("/icon-library/svg/${palette}/${id}.svg")`}}/></span>;
    return onPick?<button key={id} type="button" className="editor-shortlist-item" aria-pressed={id===current} aria-label={id===current?`Keep ${label}`:`Use ${label}`} title={label} onClick={()=>onPick(id)}>{img}<span>{label}</span>{id===current&&<Check size={13}/>}</button>
     :<span key={id} className="editor-shortlist-item" aria-current={id===current||undefined} title={label}>{img}<span>{label}</span></span>;})}
  </div>}
 </div>;
}
