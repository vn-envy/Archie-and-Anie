'use client';
import {useEffect,useMemo,useState} from 'react';
import {ArrowRight,Shuffle} from 'lucide-react';
import {catalog,iconIds,families,type IconId} from '@/lib/architecture/icon-catalog';
import type {ComponentPalette} from '@/lib/architecture/render';
import {JOKES,DRAWING} from './waiting-jokes';
import './waiting-room.css';

/** The empty canvas and the wait for a diagram share one scene: a reel of real components from
 *  the library slides through a single spot in focus, the rest out of the lens on either side, the
 *  same shallow depth of field the story camera uses. A joke about the diagrams we left behind
 *  turns over beside it. Idle, it invites a source; drawing, it keeps time honestly. */
const SLOTS=4,STEP=1900;
function shuffled<T>(list:readonly T[],seed:number){const a=[...list];let s=seed||1;for(let i=a.length-1;i>0;i--){s=(s*16807)%2147483647;const j=s%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
const clock=(s:number)=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;

export function WaitingRoom({busy,palette,dark,onBringSource,onComponents,componentsLocked}:{busy:boolean;palette:ComponentPalette;dark:boolean;onBringSource?:()=>void;onComponents?:()=>void;componentsLocked?:boolean}){
 // The order is picked once per mount so every visit starts somewhere new.
 const [seed]=useState(()=>Math.floor(Math.random()*1e9)+1);
 const reel=useMemo(()=>shuffled(iconIds,seed) as IconId[],[seed]);
 const jokes=useMemo(()=>shuffled(JOKES,seed+7),[seed]);
 const [head,setHead]=useState(0),[joke,setJoke]=useState(0),[elapsed,setElapsed]=useState(0),[still,setStill]=useState(false);
 useEffect(()=>{const m=matchMedia('(prefers-reduced-motion: reduce)');const sync=()=>setStill(m.matches);sync();m.addEventListener('change',sync);return()=>m.removeEventListener('change',sync);},[]);
 useEffect(()=>{const t=setInterval(()=>setHead(h=>h+1),still?STEP*1.6:STEP);return()=>clearInterval(t);},[still]);
 useEffect(()=>{const t=setInterval(()=>setJoke(j=>j+1),6200);return()=>clearInterval(t);},[]);
 useEffect(()=>{if(!busy)return;const started=Date.now();const t=setInterval(()=>setElapsed(Math.floor((Date.now()-started)/1000)),1000);return()=>{clearInterval(t);setElapsed(0);};},[busy]);
 const at=(i:number)=>reel[((i%reel.length)+reel.length)%reel.length];
 // Fetch the animated files a few steps ahead, so a component never arrives in focus blank.
 useEffect(()=>{if(still)return;for(let d=1;d<=SLOTS+2;d++){const img=new Image();img.src=`/icon-library/animated/${palette}/${at(head+d)}.svg`;}
 // eslint-disable-next-line react-hooks/exhaustive-deps -- at() reads the memoised reel
 },[head,palette,still]);
 const focus=at(head),line=jokes[joke%jokes.length];
 const post=`https://x.com/intent/post?text=${encodeURIComponent(`${line}\n\nWaiting for my diagram to animate itself on Archie & Anie.`)}`;
 const items=[];for(let d=-SLOTS-1;d<=SLOTS+1;d++){const i=head+d,id=at(i),off=Math.abs(d);
  // Each step away from the centre is smaller, dimmer and further out of focus.
  items.push(<div key={i} className="wr-item" aria-hidden={d!==0} style={{transform:`translate(-50%,-50%) translateX(calc(${d} * var(--wr-gap))) scale(${Math.max(.3,1-off*.17)})`,filter:still||!off?'none':`blur(${off*3.2}px)`,opacity:off>SLOTS?0:Math.max(.12,1-off*.24),zIndex:10-off}}>
   {/* The spot in focus and its neighbours play the component's own animated loop; the far, heavily
       blurred ones stay still, so the swap happens out of sight and the page is not re-blurring motion. */}
   <img src={`/icon-library/${!still&&off<=2?'animated':'svg'}/${palette}/${id}.svg`} alt="" width="140" height="140" draggable={false}/>
  </div>);}
 return <div className={`waiting-room${busy?' is-busy':''}${dark?' is-dark':''}${still?' is-still':''}`} role={busy?'status':undefined} aria-live={busy?'polite':undefined}>
  <div className="wr-stage">
   <div className="wr-spot" aria-hidden="true"/>
   <div className="wr-reel">{items}</div>
   <div className="wr-finder" aria-hidden="true"><i/><i/><i/><i/></div>
  </div>
  <div className="wr-caption" key={focus}><strong>{catalog[focus].label}</strong><span>{families[catalog[focus].family].label}</span></div>
  {busy?<div className="wr-head">
    <h2>Drawing your diagram<span className="wr-dots" aria-hidden="true"><i/><i/><i/></span></h2>
    <p><span key={Math.floor(elapsed/7)} className="wr-phase">{DRAWING[Math.floor(elapsed/7)%DRAWING.length]}</span> · <span className="wr-clock">{clock(elapsed)}</span> · usually about a minute. No swimlanes are harmed.</p>
   </div>
   :<div className="wr-head">
    <h2>Your diagram lands here</h2>
    {/* With the source drawer open, it already says how; the canvas only names where the diagram lands. */}
    {onBringSource&&<p>Paste an architecture, drop a file, link a repo or pick an example. We’ll bring it to life.</p>}
    <div className="wr-actions">{onBringSource&&<button className="editor-primary" onClick={onBringSource}>Bring your architecture <ArrowRight size={14}/></button>}{onComponents&&<button className="editor-secondary" onClick={onComponents}>Build from components{componentsLocked?<span className="wr-lock">Latte</span>:null}</button>}</div>
   </div>}
  <figure className="wr-joke" key={joke}>
   <small className="wr-overheard">Overheard in architecture reviews</small>
   <blockquote>{line}</blockquote>
   <figcaption><button onClick={()=>setJoke(j=>j+1)} aria-label="Another joke"><Shuffle size={13}/>Another one</button><a href={post} target="_blank" rel="noopener noreferrer">Post it on X</a></figcaption>
  </figure>
 </div>;
}
