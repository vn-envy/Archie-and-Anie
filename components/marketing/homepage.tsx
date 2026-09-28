'use client';
import {useMemo,useRef,useState} from 'react';
import {ArrowRight,Check,ArrowUpRight} from 'lucide-react';
import type {Architecture} from '@/lib/architecture/model';
import {sample} from '@/lib/architecture/sample';
import {scopeFlow} from '@/lib/story/scope';
import {renderHtml} from '@/lib/architecture/render';
import {EngineHero} from './engine-hero';
import {PersonaStories} from './persona-stories';
import {launch} from '@/lib/commerce/offer';
import {HomepageFaq} from './homepage-faq';

const exampleGroups=[{id:'architecture',label:'Architecture',items:[['pipeline','Document pipeline'],['cluster-pipeline','Cluster boundaries'],['deno','Deno'],['tauri','Tauri'],['rust-analyzer','rust-analyzer'],['lettuce','Lettuce'],['prometheus','Prometheus']]},{id:'ux',label:'UX journeys',items:[['dify-ux-flow','Dify · user journey']]},{id:'ai',label:'AI & agents',items:[['dify-ai','Dify · AI workflow']]},{id:'process',label:'Process flows',items:[['dify-execution-flow','Dify · execution'],['dify-deployment','Dify · deployment']]}];
export function HomepageHero({onEdit,onStart}:{onEdit:(a:Architecture,id:string)=>void;onStart:(source:'document'|'github'|'image')=>void}){
 const [dark,setDark]=useState(false),[speed,setSpeed]=useState(1),[chosen,setChosen]=useState('pipeline'),[architecture,setArchitecture]=useState(sample),[error,setError]=useState(''),[loading,setLoading]=useState(false),[source,setSource]=useState(''),[flowId,setFlowId]=useState(''),[focus,setFocus]=useState(false);
 const [category,setCategory]=useState('architecture'),[examplesOpen,setExamplesOpen]=useState(false);
 const selection=useRef(0);
 const flow=architecture.flows.find(f=>f.id===flowId)||[...architecture.flows].sort((a,b)=>b.edgeIds.length-a.edgeIds.length)[0];
 const shown=useMemo(()=>focus?scopeFlow(architecture,flow?.id||''):architecture,[architecture,focus,flow?.id]);
 const demo=useMemo(()=>renderHtml(shown,{dark,speed,flowId:flow?.id}).replace('</style>','html,body{height:100%;overflow:hidden}main{height:100%;display:flex;flex-direction:column;max-width:none}svg{flex:1;min-height:0;width:100%}footer{font-size:12px;flex-shrink:0}</style>'),[shown,dark,speed,flow?.id]);
 async function choose(id:string){const request=++selection.current;setError('');if(id==='pipeline'){setArchitecture(sample);setChosen(id);setSource('');setFlowId('');setLoading(false);return;}setLoading(true);try{const r=await fetch(`/examples/${id}.json`);if(!r.ok)throw Error();const data=await r.json() as {architecture:Architecture;source:string};if(request!==selection.current)return;setArchitecture(data.architecture);setSource(data.source);setChosen(id);setFlowId('');}catch{if(request===selection.current)setError('Could not load this example. Please try again.');}finally{if(request===selection.current)setLoading(false);}}

 return <section className="launch-hero" aria-labelledby="launch-title">
 <EngineHero onStart={onStart}/>
 <details className="example-disclosure" id="examples" onToggle={e=>setExamplesOpen(e.currentTarget.open)}><summary>Explore real systems with the same visual language</summary>
 <div className="hero-examples"><div className="showcase-category-bar"><p className="launch-eyebrow">Real docs. Different stories.</p><div role="group" aria-label="Example type">{exampleGroups.map(g=><button key={g.id} aria-pressed={category===g.id} onClick={()=>{setCategory(g.id);void choose(g.items[0][0]);}}>{g.label}</button>)}</div></div><div className="showcase-example-picker">{exampleGroups.find(g=>g.id===category)!.items.map(([id,label])=><button key={id} aria-pressed={chosen===id} onClick={()=>void choose(id)}>{label}</button>)}</div>{source&&chosen!=='cluster-pipeline'&&<p className="showcase-source"><span>{architecture.nodes.length} components · {architecture.edges.length} connections · Full-system exports</span><a href={source} target="_blank" rel="noreferrer">Pinned source ↗</a>{['svg','png','html'].map(format=><a key={format} href={`/showcase/${chosen}-${dark?'dark':'light'}.${format}`} download onClick={format==='html'?e=>{e.preventDefault();const url=URL.createObjectURL(new Blob([renderHtml(architecture,{dark})],{type:'text/html'}));const link=document.createElement('a');link.href=url;link.download=`${chosen}-${dark?'dark':'light'}.html`;link.click();setTimeout(()=>URL.revokeObjectURL(url),5000);}:undefined}>{format==='html'?'Animated HTML':format.toUpperCase()} ↓</a>)}<a href={`/showcase/${chosen}-${dark?'dark':'light'}.html`} target="_blank" rel="noreferrer">Open animation ↗</a></p>}{chosen==='prometheus'&&<p className="showcase-note">Based on the repository’s historical 2.3.1 architecture document.</p>}{error&&<p role="alert">{error}</p>}</div>
 <div className="hero-demo" aria-busy={loading}><div className="hero-viewport" tabIndex={0} role="region" aria-label="Live diagram preview. Choose an example and open it in the studio.">{examplesOpen&&<iframe title="Live architecture export" srcDoc={demo} sandbox="allow-scripts"/>}</div><div className="showcase-open"><span><i/> Real components. Real motion.</span><button onClick={()=>onEdit(architecture,chosen)}>Make this yours <ArrowUpRight size={14}/></button></div><p className="demo-caption">{loading?'Loading example…':'Live export'} · {architecture.title}</p><div className="demo-controls"><span>Canvas</span>{[false,true].map(v=><button key={String(v)} aria-pressed={dark===v} onClick={()=>setDark(v)}>{v?'Dark':'Light'}</button>)}<span>Speed</span>{[.5,1,1.5,2].map(v=><button key={v} aria-pressed={speed===v} onClick={()=>setSpeed(v)}>{v}×</button>)}</div><div className="showcase-tools"><label>Follow <select aria-label="Showcase flow" value={flow?.id||''} onChange={e=>setFlowId(e.target.value)}>{architecture.flows.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select></label><button aria-pressed={focus} onClick={()=>setFocus(!focus)}>{focus?'Show full system':'Focus this path'}</button></div></div>
 </details>
 </section>;
}
export function HomepageDetails({onPurchase}:{onPurchase:()=>void}){
 return <>
 <PersonaStories/>
 <section className="credit-pricing" id="pricing" aria-labelledby="pricing-title"><div className="section-heading"><p className="launch-eyebrow">LAUNCH DAY</p><h2 id="pricing-title">The first {launch.accounts.toLocaleString()} diagrams<br/><em>are on us.</em></h2><p>One free diagram each, no card, no account. Bring a public repo or an architecture document and take away all three files.</p></div>
 <div className="launch-offer">
  <article className="offer-card">
   <span className="offer-label">FREE · ONE PER WALLET</span>
   <h3>Your first diagram</h3>
   <div className="price-number"><strong>$0</strong></div>
   <ul><li><Check size={16}/> SVG, PNG and animated HTML</li><li><Check size={16}/> Free edits and re-exports</li><li><Check size={16}/> Keep everything you make</li></ul>
   <button className="launch-button" onClick={onPurchase}>Make my diagram <ArrowRight size={17}/></button>
  </article>
  <article className="offer-card offer-quiet">
   <span className="offer-label">AFTERWARDS</span>
   <h3>As low as 16 cents</h3>
   <p>Per generation with Pro: 125 for $19.99, usable for 180 days. Packs of 5 and 25 will also be available. Checkout opens after launch; nothing to pay today.</p>
   <span className="coming-soon">Coming soon</span>
  </article>
  <article className="offer-card offer-quiet">
   <span className="offer-label">IF YOU LIKE IT</span>
   <h3>Post it and tag <em>@{launch.handle}</em></h3>
   <p>Show us what your system looks like. We are reading every one, and everybody who posts hears from us first when the full version lands.</p>
   <a className="quiet-link" href={launch.url} target="_blank" rel="noreferrer">@{launch.handle} on X <ArrowUpRight size={14}/></a>
  </article>
 </div>
 <p className="fair-use">Fair use: up to three free-generation attempts per network per UTC day; one active generation per wallet, up to six attempts per ten minutes and 120 attempts per day. Maximum 80,000 characters per document.</p></section>
 <HomepageFaq/>
 </>;
}
