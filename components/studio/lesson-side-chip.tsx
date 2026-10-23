'use client';
import * as R from 'react';
import {lessonGroup} from '@/lib/architecture/lesson-side';
import type {LessonKind} from '@/lib/architecture/lesson-prompt';
import type {FunnelEvent,SceneCategory} from '@/lib/studio/referrals';

/** WS-F's template list (lib/studio/templates.ts, split plan S4), read through import() so that this chip works before
 *  the list lands: until then the module has none of the optional members and no link shows. The module's own chunk
 *  is fetched with the first group shown on a page (an empty chunk until WS-F lands, F's code after). No template data
 *  is fetched, and no link shows, until TEMPLATE_ROUTE says the template route is built; templateCards then fetches the
 *  gallery index once a page. templatePath is in both versions of the module, so the type is not a weak one. */
type TemplateList={templatePath(id:string):string;TEMPLATE_ROUTE?:boolean;templateCards?():Promise<readonly unknown[]>;templateLink?(text:string,cards:readonly unknown[]):{id:string;href:string}|null};
type Track=(e:FunnelEvent)=>void;
/** The groups this page counted (S5): each shown once; and those done, drawn or already counted as left. */
const shown=new Set<SceneCategory>(),done=new Set<SceneCategory>();
/** Counts group g as shown, once a page. The first one also arms the leave count: when the page is hidden, each group
 *  shown and not done counts as left. The listener stays, so a page back from the back-forward cache counts what it
 *  shows next, and nothing twice. */
function show(g:SceneCategory,track:Track){
 if(!shown.size)addEventListener('pagehide',()=>{for(const s of shown)if(!done.has(s)){done.add(s);track(`scene-${s}-left`);}});
 if(!shown.has(g)){shown.add(g);track(`scene-${g}-shown`);}
}

/** The chip under the Lesson tab's editor (split plan S4). A mechanism topic is told plainly what the diagram will be,
 *  and a matching free template is offered. Process, mixed and unknown topics get nothing. It never calls a topic
 *  unsuitable and promises nothing about later. The Draw button and what it sends are the studio tab's, unchanged.
 *  It counts (S5):
 *  - shown, when it stays 1.5 s with no edit (each edit restarts the wait, as the template link reads the text) or a
 *    draw begins;
 *  - steps, when a draw begins on this page while it shows. A draw the page resumes after a reload was counted before
 *    it, when the chip first renders busy. Steps count a draw begun, not one finished: the chip sees only the busy
 *    flag. They count once a draw because the effect runs again while busy only if track changes, and the tab passes
 *    its module-level track (app/page.tsx) with the editor disabled while busy; a track made anew each render would
 *    count a draw's steps again;
 *  - left, when the page is hidden on a group shown and not drawn. */
export default function LessonSideChip({kind,text,busy,track}:{kind:LessonKind;text:string;busy:boolean;track:Track}){
 // lessonGroup is lessonSide(i).category alone, so that this chunk carries no more of the router than it needs.
 const group=lessonGroup({kind,text}),idleRef=R.useRef(!busy),[link,setLink]=R.useState<{id:string;href:string;text:string}>();
 R.useEffect(()=>{
  if(!group)return;let live=true,wait:ReturnType<typeof setTimeout>|undefined;
  import('@/lib/studio/templates').then((m:TemplateList):unknown=>m.TEMPLATE_ROUTE&&m.templateCards!().then(c=>{const l=m.templateLink!(text,c);if(live&&l)setLink({...l,text});})).catch(()=>{});
  if(!busy){idleRef.current=true;wait=setTimeout(show,1500,group,track);}
  else if(idleRef.current){show(group,track);done.add(group);track(`scene-${group}-steps`);}
  return ()=>{live=false;clearTimeout(wait);};
 },[group,busy,text,track]);
 // createElement, not JSX, so that this lazy chunk carries no jsx runtime import (the 2.5 KiB line, A.2).
 return group&&R.createElement('p',{className:'source-hint',role:'status'},'How-it-works topic: this draws its steps as cards, not a picture of the thing.',link?.text===text&&' ',link?.text===text&&R.createElement('a',{href:link.href},'Open the ',link.id.replace(/-/g,' '),' template'));
}
