'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowUpRight,Pause,Play} from 'lucide-react';
import {iconGroups,groupLabels} from '@/lib/architecture/icon-catalog';

const previews=['client','voice','orchestrator','invoice','warehouse','campaign','team','vector_store'];
export function BrandStory(){
 const [dark,setDark]=useState(false),[playing,setPlaying]=useState(true),[visible,setVisible]=useState(false),[reduced,setReduced]=useState(true),[foreground,setForeground]=useState(true);
 const figure=useRef<HTMLElement>(null);
 useEffect(()=>{
  const media=matchMedia('(prefers-reduced-motion: reduce)');const sync=()=>setReduced(media.matches);sync();media.addEventListener('change',sync);
  const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting));if(figure.current)observer.observe(figure.current);
  const visibility=()=>setForeground(!document.hidden);visibility();document.addEventListener('visibilitychange',visibility);
  return()=>{observer.disconnect();media.removeEventListener('change',sync);document.removeEventListener('visibilitychange',visibility)};
 },[]);
 const motion=playing&&visible&&!reduced&&foreground;
 return <>
  <section className="brand-story" id="story" aria-labelledby="story-title">
   <div className="love-copy"><p className="launch-eyebrow">A very well-connected love story</p><h2 id="story-title">He saw the structure.<br/>She felt the rhythm.</h2><p className="love-lede">Archie could explain how anything worked. Anie could make you want to watch.</p><p>He fell for the way she brought his careful plans to life. She fell for the quiet care in every connection he made. Somewhere between his first blueprint and her last keyframe, they fell completely in love.</p><p>Now he makes sense of the pieces. She helps the story flow. Together, they turn “let me explain” into “oh, I get it.”</p><div className="character-notes"><div><span className="character-dot archie-dot"/><strong>Archie</strong><span>The architect.<br/>A place for every piece.</span></div><div><span className="character-dot anie-dot"/><strong>Anie</strong><span>The animator.<br/>A little life in every link.</span></div></div></div>
   <figure ref={figure} className={`love-stage${dark?' is-dark':''}`}><div className="love-stage-top"><span>STRUCTURE MEETS MOTION</span><button onClick={()=>setDark(!dark)} aria-pressed={dark}>Dark canvas</button></div><img src={`/brand/archie-anie-${dark?'dark':'light'}-${motion?'animated':'static'}.svg`} width="232" height="228" alt="Archie, a blue open hexagon, passes a packet to Anie, a violet ring above him. It changes shape as she sets it in motion."/><figcaption>Different shapes. The same wavelength.</figcaption><button className="love-motion" disabled={reduced} onClick={()=>setPlaying(!playing)} aria-label={playing?'Pause brand animation':'Play brand animation'}>{reduced?'Reduced motion':playing?<><Pause size={14}/> Pause loop</>:<><Play size={14}/> Play loop</>}</button></figure>
  </section>
  <section className="catalogue-intro" id="components" aria-labelledby="catalogue-title"><div className="catalogue-heading"><div><p className="launch-eyebrow">Their shared vocabulary</p><h2 id="catalogue-title">Big ideas. Small, very specific pieces.</h2><p>193 components for software, user journeys and business workflows. One isometric language, four colour families, and a reason for every shape.</p></div><a className="launch-button catalogue-link" href="/icon-library/index.html">Explore the catalogue <ArrowUpRight size={18}/></a></div><div className="catalogue-preview" aria-hidden="true">{previews.map(id=><img key={id} src={`/icon-library/svg/light/${id}.svg`} width="130" height="130" loading="lazy" alt=""/>)}</div><div className="catalogue-categories">{Object.entries(iconGroups).map(([group,ids])=><a key={group} href={`/icon-library/index.html?category=${group}`}><span>{groupLabels[group as keyof typeof groupLabels]}</span><b>{ids.length}</b></a>)}</div><p className="catalogue-footnote">Find the right component, see when to use it, compare close alternatives, and download it in light or dark. Start with a workflow guide when you need a little direction.</p></section>
 </>;
}
