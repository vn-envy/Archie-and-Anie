'use client';
import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,FileText,MousePointer2,Share2,Sparkles,Waves,X} from 'lucide-react';
import './studio-tour.css';

/** The first-visit tour: the studio's own controls, one at a time, as a journey from a document to
 *  a shared animation. A spotlight glides between the real controls and a five-stop journey bar
 *  fills as it goes. It plays itself (paused while you point at it or under reduced motion) and
 *  ends by opening the source panel, where the first diagram starts. */
export const TOUR_KEY='aa-tour-v1';
const STOPS=[{label:'Bring it',icon:FileText},{label:'Draw it',icon:Sparkles},{label:'Watch it',icon:Waves},{label:'Make it yours',icon:MousePointer2},{label:'Ship it',icon:Share2}];
type Step={target:string|null;stop:number;eyebrow:string;title:string;body:string};
const DWELL=6500;

export function StudioTour({open,locked,onClose,onStart}:{open:boolean;locked:boolean;onClose:()=>void;onStart:(how:'source'|'example')=>void}){
 const steps:Step[]=[
  {target:null,stop:-1,eyebrow:'Welcome to the studio',title:'From a document to a moving diagram',body:'Five steps, about a minute of your time. Here is the whole journey.'},
  {target:'[data-tour=source]',stop:0,eyebrow:'Step 1 · Bring it',title:'Bring your architecture',body:'Paste a document, drop a file, link a GitHub repo or upload a picture of a diagram. Mermaid, compose, Kubernetes, Terraform and OpenAPI draw instantly and free.'},
  {target:'.waiting-room .wr-stage, .editor-canvas',stop:1,eyebrow:'Step 2 · Draw it',title:'Your diagram lands here',body:'One AI credit draws it in about a minute, while you watch the waiting room. A diagram that fails gives the credit back.'},
  {target:'[data-tour=modes]',stop:2,eyebrow:'Step 3 · Watch it',title:'Play the flow, or tell the story',body:'Full flow moves the whole system at once. Story walks one component at a time, with the camera pulling focus.'},
  {target:'[data-tour=edit]',stop:3,eyebrow:'Step 4 · Make it yours',title:'Edit, restyle, reconnect',body:locked?'Click any component to inspect it. With Latte you can rename, reshape, restyle and reconnect everything, and the story follows.':'Rename, reshape, restyle and reconnect any component. The story follows every change.'},
  {target:'[data-tour=download]',stop:4,eyebrow:'Step 5 · Ship it',title:'Download it, or share it live',body:'PNG, SVG, animated HTML, MP4 or GIF from Download, and a live link from Share in the panel on the left.'},
  {target:null,stop:5,eyebrow:'You are ready',title:'Your first diagram is one paste away',body:'Bring your architecture, or start from an example to see it move.'},
 ];
 const [index,setIndex]=useState(0),[rect,setRect]=useState<DOMRect|null>(null),[paused,setPaused]=useState(false),[still,setStill]=useState(false),[elapsed,setElapsed]=useState(0),[cardH,setCardH]=useState(260);
 const card=useRef<HTMLDivElement>(null),step=steps[index],last=index===steps.length-1;
 useEffect(()=>{const m=matchMedia('(prefers-reduced-motion: reduce)');const sync=()=>setStill(m.matches);const t=setTimeout(sync,0);m.addEventListener('change',sync);return()=>{clearTimeout(t);m.removeEventListener('change',sync);};},[]);
 // Every time the dialog opens it starts at the welcome.
 useEffect(()=>{if(!open)return;const t=setTimeout(()=>{setIndex(0);setElapsed(0);},0);return()=>clearTimeout(t);},[open]);
 const measure=useCallback(()=>{const el=step.target?[...document.querySelectorAll<HTMLElement>(step.target)].find(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0;}):null;setRect(el?el.getBoundingClientRect():null);setCardH(card.current?.offsetHeight||260);},[step.target]);
 useLayoutEffect(()=>{if(!open)return;const f=requestAnimationFrame(measure),t=setTimeout(measure,260);addEventListener('resize',measure);return()=>{cancelAnimationFrame(f);clearTimeout(t);removeEventListener('resize',measure);};},[open,index,measure]);
 const go=useCallback((d:number)=>{setElapsed(0);setIndex(i=>Math.max(0,Math.min(steps.length-1,i+d)));},[steps.length]);
 // Autoplay: each step holds for DWELL, the progress bar shows how long is left.
 useEffect(()=>{if(!open||paused||still||last)return;const started=performance.now()-elapsed;let frame=0;
  const tick=(now:number)=>{const e=now-started;if(e>=DWELL){go(1);return;}setElapsed(e);frame=requestAnimationFrame(tick);};frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame);
 // eslint-disable-next-line react-hooks/exhaustive-deps -- restarts per step; elapsed is read once as the resume point
 },[open,paused,still,last,index,go]);
 useEffect(()=>{if(!open)return;const key=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose();if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1);};addEventListener('keydown',key);return()=>removeEventListener('keydown',key);},[open,go,onClose]);
 useEffect(()=>{if(open)card.current?.focus({preventScroll:true});},[open,index]);
 if(!open)return null;
 // Place the card beside the spotlight where it fits: right, then below, then above, else centred.
 const pad=10,w=Math.min(360,innerWidth-24),gap=18;let pos:{left:number;top:number}|null=null;
 if(rect){const h=cardH;
  if(rect.right+gap+w<innerWidth-12)pos={left:rect.right+gap,top:Math.min(Math.max(12,rect.top+rect.height/2-h/2),innerHeight-h-12)};
  else if(rect.bottom+gap+h<innerHeight-12)pos={left:Math.min(Math.max(12,rect.left+rect.width/2-w/2),innerWidth-w-12),top:rect.bottom+gap};
  else if(rect.top-gap-h>12)pos={left:Math.min(Math.max(12,rect.left+rect.width/2-w/2),innerWidth-w-12),top:rect.top-gap-h};}
 const spot=rect?{left:rect.left-pad,top:rect.top-pad,width:rect.width+pad*2,height:rect.height+pad*2}:{left:innerWidth/2,top:innerHeight/2,width:0,height:0};
 const progress=last||still?0:Math.min(1,elapsed/DWELL);
 return <div className="tour" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-body">
  <div className={`tour-spot${rect?'':' is-none'}`} style={spot} aria-hidden="true"/>
  <div ref={card} tabIndex={-1} className={`tour-card${pos?'':' is-center'}${step.stop<0||last?' is-hero':''}`} style={pos?{left:pos.left,top:pos.top,width:w}:{width:step.stop<0||last?Math.min(460,innerWidth-24):w}}
   onPointerEnter={()=>setPaused(true)} onPointerLeave={()=>setPaused(false)} onFocus={e=>{if(e.target!==e.currentTarget)setPaused(true);}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setPaused(false);}}>
   <button className="tour-close" aria-label="Close the tour" onClick={onClose}><X size={16}/></button>
   <ol className={`tour-journey${step.stop<0||last?' is-large':''}`} aria-label="The journey">{STOPS.map((s,i)=>{const Icon=s.icon,state=step.stop>i||last?'done':step.stop===i?'now':'next';return <li key={s.label} data-state={state}><span className="tour-stop"><Icon size={step.stop<0||last?17:14} aria-hidden="true"/></span><small>{s.label}</small></li>;})}
    <span className="tour-track" aria-hidden="true"><span style={{width:`${last?100:Math.max(0,(step.stop+(step.stop<0?0:progress))/(STOPS.length-1)*100)}%`}}/></span>
   </ol>
   <p className="tour-eyebrow">{step.eyebrow}</p>
   <h2 id="tour-title" className="tour-title" key={`t${index}`}>{step.title}</h2>
   <p id="tour-body" className="tour-body" key={`b${index}`}>{step.body}</p>
   {last?<div className="tour-actions is-final">
     <button className="tour-primary" onClick={()=>onStart('source')}>Bring my architecture <ArrowRight size={15}/></button>
     <button className="tour-secondary" onClick={()=>onStart('example')}>Start from an example</button>
    </div>
   :<div className="tour-actions">
     <button className="tour-skip" onClick={onClose}>Skip tour</button>
     <span className="tour-count">{index+1} / {steps.length}</span>
     <div className="tour-nav">{index>0&&<button className="tour-icon" aria-label="Back" onClick={()=>go(-1)}><ArrowLeft size={15}/></button>}<button className="tour-primary" onClick={()=>go(1)}>{index===0?'Show me':'Next'} <ArrowRight size={15}/></button></div>
    </div>}
   {!last&&!still&&<span className="tour-progress" aria-hidden="true"><span style={{transform:`scaleX(${progress})`}}/></span>}
  </div>
 </div>;
}
