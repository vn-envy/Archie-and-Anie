'use client';
import {useEffect,useRef,useState,type ComponentType,type CSSProperties,type KeyboardEvent} from 'react';
import {ArrowLeft,ArrowRight,Pause,Play} from 'lucide-react';
import LibraryIconAsset from './journey/LibraryIcon';
import './persona-stories.css';

const LibraryIcon=LibraryIconAsset as ComponentType<{id:string;animated:boolean;playing:boolean;reduced:boolean;assetBase:string;staticBase:string;x:number;y:number;width:number;height:number}>;
const stories=[
 {role:'Vibe coders',title:'You built it. Now map it.',description:'Your repo becomes a system map you can check, edit, and hand off. No digging through 400 chat messages.',use:'Docs & handoffs',icon:'client',accent:'#456a91',wash:'#edf3fb'},
 {role:'Solo builders',title:'Let your homepage do the explaining.',description:'Turn a process document into a moving explainer. Show customers what happens after they click.',use:'Landing pages & onboarding',icon:'worker',accent:'#6b559c',wash:'#f1edf8'},
 {role:'Product designers',title:'Connect the screens. Show the journey.',description:'Bring a flow sketch. Take an editable SVG into your design, and a moving story into the review.',use:'UX reviews & design handoffs',icon:'mobile',accent:'#2f6e68',wash:'#ebf5f2'},
 {role:'Founders',title:'Make your next demo click.',description:'Replace the wall of boxes with the few steps that explain why your product is useful. No “bear with me” required.',use:'Pitch decks & customer demos',icon:'model',accent:'#805821',wash:'#faf3e8'},
] as const;

export function PersonaStories(){
 const [selected,setSelected]=useState(0),[instant,setInstant]=useState(false),[reduced,setReduced]=useState(true),[playing,setPlaying]=useState(true),[visible,setVisible]=useState(false),[foreground,setForeground]=useState(true);
 const section=useRef<HTMLElement>(null);
 useEffect(()=>{
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const sync=()=>setReduced(media.matches),focus=()=>setForeground(!document.hidden);sync();focus();
  media.addEventListener('change',sync);document.addEventListener('visibilitychange',focus);
  const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{threshold:.1});if(section.current)observer.observe(section.current);
  return()=>{media.removeEventListener('change',sync);document.removeEventListener('visibilitychange',focus);observer.disconnect()};
 },[]);
 function advance(direction:number,keyboard=false){setInstant(keyboard);setSelected(current=>(current+direction+stories.length)%stories.length)}
 function choose(index:number,keyboard=false){setInstant(keyboard);setSelected(index)}
 function onKeyDown(event:KeyboardEvent<HTMLDivElement>){
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  event.preventDefault();if(event.key==='Home')choose(0,true);else if(event.key==='End')choose(stories.length-1,true);else advance(event.key==='ArrowRight'?1:-1,true);
 }
 return <section ref={section} className="persona-stories" id="why" aria-labelledby="persona-title">
  <div className="persona-deck" data-instant={instant||reduced} onKeyDownCapture={onKeyDown} role="region" aria-roledescription="carousel" aria-label="Persona story stack">
   <div className="persona-heading"><div><p className="launch-eyebrow">FOR PEOPLE WHO BUILD.</p><h2 id="persona-title">Your work. Made clear.</h2></div><span className="persona-counter" aria-hidden="true">0{selected+1}<span> / 04</span></span></div>
   <div className="persona-stack">
    {stories.map((story,index)=>{const depth=(index-selected+stories.length)%stories.length;return <article key={story.role} className={`persona-card${depth===0?' is-front':''}`} role="group" aria-roledescription="slide" aria-label={`${index+1} of 4: ${story.role}`} aria-hidden={depth!==0} inert={depth!==0?true:undefined} style={{'--persona-accent':story.accent,'--persona-wash':story.wash,zIndex:4-depth,opacity:depth===3?0:1,transform:`translate(${depth*10}px,${depth*12}px) scale(${1-depth*.018})`} as CSSProperties}>
     <div className="persona-card-body"><span className="persona-role">{story.role}</span><h3>{story.title}</h3><p>{story.description}</p><span className="persona-use">{story.use}</span></div>
     <svg className="persona-symbol" viewBox="-75 -75 150 150" aria-hidden="true"><LibraryIcon id={story.icon} animated={depth===0} playing={depth===0&&playing&&visible&&foreground} reduced={reduced} assetBase="/icon-library" staticBase="/icon-library/svg" x={-65} y={-65} width={130} height={130}/></svg>
    </article>})}
    <button type="button" className="persona-stack-hit" aria-label={`Next story: ${stories[(selected+1)%stories.length].role}`} onClick={event=>advance(1,event.detail===0)}><span className="sr-only">Bring the next card to the front</span></button>
   </div>
   <div className="persona-footer">
    <div className="persona-pagination" aria-label="Choose a persona">{stories.map((story,index)=><button type="button" key={story.role} aria-label={`Show ${story.role} story`} aria-pressed={selected===index} onClick={event=>choose(index,event.detail===0)}><i/></button>)}</div>
    <span className="persona-hint">Click the card to meet the next person</span>
    <div className="persona-controls"><button type="button" className="persona-motion" disabled={reduced} aria-label={reduced?'Reduced motion enabled':playing?'Pause persona animation':'Play persona animation'} onClick={()=>setPlaying(!playing)}>{playing&&!reduced?<Pause size={14}/>:<Play size={14}/>}</button><button type="button" aria-label="Previous persona" onClick={event=>advance(-1,event.detail===0)}><ArrowLeft size={17}/></button><button type="button" aria-label="Next persona" onClick={event=>advance(1,event.detail===0)}><ArrowRight size={17}/></button></div>
   </div>
   <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{selected+1} of 4: {stories[selected].role}</p>
  </div>
 </section>;
}
