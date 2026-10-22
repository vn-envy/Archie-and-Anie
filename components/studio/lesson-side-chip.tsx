'use client';
import {useEffect,useState} from 'react';
import {lessonSide} from '@/lib/architecture/lesson-side';
import type {LessonKind} from '@/lib/architecture/lesson-prompt';
import type {FunnelEvent,SceneCategory} from '@/lib/studio/referrals';

/** WS-F's template list (lib/studio/templates.ts, split plan S4), read through import() so that this chip works before
 *  the list lands: until then the module has neither function and no link shows. Nothing is fetched, and no link
 *  shows, until TEMPLATE_ROUTE says the template route is built; then the gallery index is fetched once a page. */
type TemplateList={templatePath(id:string):string;TEMPLATE_ROUTE?:boolean;templateCards?():Promise<readonly unknown[]>;templateLink?(text:string,cards:readonly unknown[]):{id:string;href:string}|null};
let cards:Promise<readonly unknown[]>|undefined;
/** The groups this page counted (S5): each shown once, and those drawn, so that leaving counts only what was not drawn. */
const shown=new Set<SceneCategory>(),drawn=new Set<SceneCategory>();

/** The chip under the Lesson tab's editor (split plan S4). A mechanism topic is told plainly what the diagram will be,
 *  and a matching free template is offered. Process, mixed and unknown topics get nothing. It never calls a topic
 *  unsuitable and promises nothing about later. The Draw button and what it sends are the studio tab's, unchanged.
 *  It counts (S5): shown, when it stays 1.5 s or a draw begins; steps, when a draw begins while it shows; left, when
 *  the page closes on a group shown and not drawn. */
export default function LessonSideChip({kind,text,busy,track}:{kind:LessonKind;text:string;busy:boolean;track:(e:FunnelEvent)=>void}){
 const group=lessonSide({kind,text}).category,[link,setLink]=useState<{id:string;href:string;text:string}>();
 const show=(g:SceneCategory)=>{if(!shown.size)addEventListener('pagehide',()=>{for(const s of shown)if(!drawn.has(s))track(`scene-${s}-left`);},{once:true});if(!shown.has(g)){shown.add(g);track(`scene-${g}-shown`);}};
 useEffect(()=>{if(!group)return;if(busy){show(group);drawn.add(group);track(`scene-${group}-steps`);return;}const wait=setTimeout(show,1500,group);return ()=>clearTimeout(wait);},[group,busy]); // eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{let live=!!group;if(live)import('@/lib/studio/templates').then(async(m:TemplateList)=>{if(!m.TEMPLATE_ROUTE||!m.templateLink)return;const l=m.templateLink(text,await(cards??=m.templateCards!()));if(live&&l)setLink({...l,text});}).catch(()=>{});return ()=>{live=false;};},[group,text]);
 return group?<p className="source-hint" role="status">How-it-works topic: this draws its steps as cards, not a picture of the thing.{link?.text===text&&[' ',<a key="t" href={link.href}>Open the {link.id.replace(/-/g,' ')} template</a>]}</p>:null;
}
