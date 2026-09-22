'use client';
import {useState} from 'react';
import {ArrowRight} from 'lucide-react';
import EngineJourney from './journey/EngineJourney';
import './engine-hero.css';
type Source='document'|'github'|'image';
const sources:{id:Source;label:string}[]=[{id:'document',label:'Document'},{id:'github',label:'Public repo'},{id:'image',label:'Sketch'}];
export function EngineHero({onStart}:{onStart:(source:Source)=>void}){
 const [source,setSource]=useState<Source>('document');
 return <div className="engine-hero">
  <div className="engine-heading"><div><p className="launch-eyebrow">Complex ideas. A clear path.</p><h1 id="launch-title">Show how it works.</h1><p>Architecture. UX journeys. AI agents. Business flows.</p></div><div className="engine-cta"><button className="launch-button" onClick={()=>onStart(source)}>Make yours — free <ArrowRight size={16}/></button><span>No account · All three exports</span></div></div>
  <EngineJourney source={source} onSource={setSource} onStart={()=>onStart(source)}/>
   <div className="engine-bottom"><div className="engine-source-picker"><span>Start with</span>{sources.map(s=><button key={s.id} aria-pressed={source===s.id} onClick={()=>{setSource(s.id);document.getElementById('engine-journey')?.scrollIntoView({behavior:'smooth'})}}>{s.label}</button>)}</div><a href="#examples" onClick={()=>{const examples=document.getElementById('examples');if(examples instanceof HTMLDetailsElement)examples.open=true;}}>See real examples <ArrowRight size={14}/></a></div>
  <div className="engine-proof"><span>One visual language, from first click to final delivery.</span><a href="/icon-library/index.html">Explore all 193 components ↗</a></div>
  <details className="engine-comparison"><summary>Already using Eraser, Mermaid or Lucidchart? Here’s where we fit.</summary><div><p>Keep the tool that helps your team think. Use Archie &amp; Anie when the explanation itself needs to become a visual part of your product.</p><dl><div><dt>Eraser</dt><dd>AI diagrams, code and canvas editing, rich exports. Its open-source renderer also supports self-contained interactive HTML. <a href="https://docs.eraser.io/quickstart" target="_blank" rel="noreferrer">Product ↗</a> <a href="https://www.eraser.io/open-source" target="_blank" rel="noreferrer">Renderer ↗</a></dd></div><div><dt>Mermaid</dt><dd>Text-defined diagrams, visual editing, live embeds and animated edges. <a href="https://mermaid.ai/open-source/syntax/flowchart.html#turning-an-animation-on" target="_blank" rel="noreferrer">Animation ↗</a> <a href="https://mermaid.ai/docs/share-and-present/share-a-diagram" target="_blank" rel="noreferrer">Sharing ↗</a></dd></div><div><dt>Lucidchart</dt><dd>A collaborative diagramming canvas with interactive published documents and embeds. <a href="https://help.lucid.co/hc/en-us/articles/16181914460692-Publish-or-embed-a-Lucid-document" target="_blank" rel="noreferrer">Publishing ↗</a></dd></div><div><dt>Archie &amp; Anie</dt><dd>193 coordinated isometric components, guided packet movement, and SVG, PNG and animated HTML in one workflow. No Archie &amp; Anie account to create or play your explainer.</dd></div></dl><small>Based on official documentation, reviewed 22 September 2026. This is a focused combination of features; animation and portable output are not exclusive to us.</small></div></details>
 </div>;
}
