'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowDown,ArrowUpRight,Pause,Play,RotateCcw,X} from 'lucide-react';
import InputScene from './InputScene';
import CatalogueScene from './CatalogueScene';
import {Workflow} from './Workflow';
import {World} from './World';
import {nodes,clamp,ease} from './journey';
import './engine-journey.css';

const chapters=[['Your starting point','Bring your product, process, or idea.'],['The pieces','Archie finds the right pieces.'],['The logic','Archie builds the logic.'],['The life','Anie gives every piece life.'],['Your story','Your story comes to life.']];
const mix=(a,b,t)=>`rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(' ')})`;

export default function EngineJourney({source='document',onSource,onStart}){
 const rail=useRef(null),frame=useRef(null),clock=useRef({value:0,target:0,raf:0,last:0,snap:false}),lastFocus=useRef(null),replayPending=useRef(false);
 const [progress,setProgress]=useState(0),[replayKey,setReplayKey]=useState(0),[motion,setMotion]=useState(true),[reduced,setReduced]=useState(false),[visible,setVisible]=useState(false),[foreground,setForeground]=useState(true),[inspected,setInspected]=useState(null);
 useEffect(()=>{const media=matchMedia('(prefers-reduced-motion: reduce)');const sync=()=>setReduced(media.matches),focus=()=>setForeground(!document.hidden);sync();focus();media.addEventListener('change',sync);document.addEventListener('visibilitychange',focus);const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{threshold:.05});if(frame.current)observer.observe(frame.current);return()=>{media.removeEventListener('change',sync);document.removeEventListener('visibilitychange',focus);observer.disconnect()}},[]);
 useEffect(()=>{
  const state=clock.current;
  const tick=now=>{state.raf=0;const dt=state.last?Math.min(64,now-state.last):16;state.last=now;state.value=reduced||state.snap?state.target:state.value+(state.target-state.value)*(1-Math.exp(-dt/110));if(Math.abs(state.target-state.value)<.0005){state.value=state.target;state.snap=false}setProgress(state.value);if(state.value!==state.target)state.raf=requestAnimationFrame(tick);else state.last=0};
  const measure=()=>{if(!rail.current)return;const span=Math.max(1,rail.current.offsetHeight-(frame.current?.offsetHeight||0));state.target=clamp((16-rail.current.getBoundingClientRect().top)/span*4,0,4);if(!state.raf)state.raf=requestAnimationFrame(tick)};
  window.addEventListener('scroll',measure,{passive:true});window.addEventListener('resize',measure);measure();return()=>{window.removeEventListener('scroll',measure);window.removeEventListener('resize',measure);cancelAnimationFrame(state.raf);state.raf=0;state.last=0};
 },[reduced]);
 const input=1-ease((progress-.35)/.5),catalogue=ease((progress-.35)/.5)*(1-ease((progress-1.30)/.55)),graph=ease((progress-1.30)/.55);
 const art=ease((progress-2.28)/.5),final=ease((progress-3.32)/.4);
 const titleWeights=[input,catalogue,graph*(1-art),art*(1-final),final],stage=titleWeights.indexOf(Math.max(...titleWeights));
 function go(index,event){if(!rail.current)return;setInspected(null);clock.current.snap=reduced||event?.detail===0;const top=window.scrollY+rail.current.getBoundingClientRect().top-16+index/4*Math.max(1,rail.current.offsetHeight-(frame.current?.offsetHeight||0));window.scrollTo({top,behavior:'instant'});}
 useEffect(()=>{if(replayPending.current&&progress<1){replayPending.current=false;setReplayKey(value=>value+1)}},[progress]);
 function inspect(index,trigger){lastFocus.current=trigger;setInspected(index)}
 function closeInspection(){setInspected(null);requestAnimationFrame(()=>lastFocus.current?.focus({preventScroll:true}))}
 useEffect(()=>{if(inspected===null)return;const escape=e=>{if(e.key==='Escape')closeInspection()};window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape)},[inspected]);
 const sceneStyle=(opacity)=>({opacity,visibility:opacity<.001?'hidden':'visible',transform:reduced?'none':`translateY(${(1-opacity)*10}px) scale(${.985+.015*opacity})`});
 return <section id="engine-journey" ref={rail} className="engine-journey" aria-label="From your product, process, or idea to an animated workflow">
  <div ref={frame} className={`journey-frame${art>.5?' night':''}${reduced?' reduced':''}`} style={{'--ink':mix([39,57,75],[238,234,246],art),'--subtle':mix([97,116,138],[168,180,201],art),'--accent':mix([83,125,169],[176,160,219],art)}}>
   <div className="world-depth"><World progress={progress} motion={motion&&foreground&&visible} reduced={reduced}/></div>
   <div className="journey-heading" aria-live="polite" aria-atomic="true">{chapters.map(([label,title],i)=><div key={label} className="journey-copy" aria-hidden={stage!==i} style={{opacity:titleWeights[i],transform:reduced?'none':`translateY(${(1-titleWeights[i])*5}px)`}}><h2>{title}</h2>{i===4&&<div className="export-options"><span>SVG</span><span>PNG</span><span>Animated HTML</span></div>}</div>)}</div>
   <button type="button" className="journey-start" onClick={onStart}>Open studio <ArrowUpRight size={14}/></button>
   <div className="workflow-stage">
    <div className="journey-scene" aria-hidden={stage!==0} inert={stage!==0?true:undefined} style={sceneStyle(input)}><InputScene source={source} onSource={onSource} progress={progress} reduced={reduced}/></div>
    <div className="journey-scene" aria-hidden={stage!==1} inert={stage!==1?true:undefined} style={sceneStyle(catalogue)}><CatalogueScene progress={progress} motion={motion&&foreground&&visible} reduced={reduced}/></div>
    <div className="journey-scene" aria-hidden={stage<2} inert={stage<2?true:undefined} style={sceneStyle(graph)}><Workflow key={replayKey} progress={progress} motion={motion&&foreground} visible={visible&&graph>.01} reduced={reduced} onInspect={inspect} assetBase="/icon-library" staticBase="/icon-library/svg"/></div>
   </div>
   <div className="journey-controls"><span className="journey-count">0{stage+1} / 05</span><nav className="journey-chapters" aria-label="Workflow story chapters">{chapters.map(([label],i)=><button key={label} onClick={e=>go(i,e)} aria-label={`Chapter ${i+1}: ${label}`} aria-current={stage===i?'step':undefined}><span><i style={{transform:`scaleX(${clamp(progress-i+1)})`}}/></span>{label}</button>)}</nav><button className="journey-motion" disabled={reduced} onClick={()=>setMotion(!motion)} aria-label={reduced?'Reduced motion enabled':motion?'Pause workflow animation':'Play workflow animation'}>{motion&&!reduced?<Pause size={13}/>:<Play size={13}/>}<span>{reduced?'Still mode':motion?'Pause':'Play'}</span></button></div>
   <div className="journey-cue">{stage===4?<button onClick={e=>{replayPending.current=true;go(0,e)}}><RotateCcw size={12}/>Replay the story</button>:<><ArrowDown size={12}/><span>Scroll to {['find the pieces','connect the dots','meet Anie','see the whole story'][stage]}</span></>}</div>
   {inspected!==null&&<div className="node-note" role="dialog" aria-label={`${nodes[inspected].label} explained`}><button autoFocus className="close-note" onClick={closeInspection} aria-label="Close explanation"><X size={15}/></button><h3>{nodes[inspected].label}</h3><p>{nodes[inspected].detail}</p></div>}
  </div>
 </section>;
}
