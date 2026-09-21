'use client';
import {useMemo,useRef,useState} from 'react';
import {ArrowRight,Code2,FileImage,PenTool,Check,ArrowUpRight} from 'lucide-react';
import type {Architecture} from '@/lib/architecture/model';
import {sample} from '@/lib/architecture/sample';
import {scopeFlow} from '@/lib/story/scope';
import {renderHtml} from '@/lib/architecture/render';
import {iconShape} from '@/lib/architecture/shapes';
import {iconColors,type IconId} from '@/lib/architecture/icon-catalog';
import {EngineHero} from './engine-hero';
import {plans,launch} from '@/lib/commerce/offer';

function RoleIcon({id}:{id:IconId}){const colors=iconColors(id,false);return <svg viewBox="-65 -65 130 130" aria-hidden="true" dangerouslySetInnerHTML={{__html:iconShape(id,colors.primary,colors.secondary,false)}}/>}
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
 <section className="outcomes outcomes-compact" id="why"><div className="section-heading"><p className="launch-eyebrow">Who it is for</p><p>Four people with the same problem: the system is real, and the picture of it is not.</p></div><div className="outcome-grid">{[
 ['01','Vibe coders','You shipped it. You never drew it.','An app built over a weekend. A queue, Postgres, an S3 bucket. It works, and the only record of how is the chat history. Bring the architecture document and get the diagram you skipped.'],
 ['02','Solo builders','No design team. Still needs to look like there was one.','One person, four services, a README that explains it and nothing that shows it. Give your docs a diagram people can follow.'],
 ['03','Product & web designers','The brief says “show the backend”. The attachment is twelve pages.','Take the SVG into Figma. Keep it sharp from a small feature panel to a full-width header.'],
 ['04','Founders','Slide nine is “architecture”.','A photographed whiteboard reads as unfinished. A forty-box chart reads as unfocused. Show the components that explain what your product does.']
 ].map(([n,role,title,description])=><article key={n}><span className="audience"><b>{n}</b> {role}</span><h3>{title}</h3></article>)}</div></section>
 <section className="credit-pricing" id="pricing" aria-labelledby="pricing-title"><div className="section-heading"><p className="launch-eyebrow">LAUNCH DAY</p><h2 id="pricing-title">The first {launch.total.toLocaleString()} diagrams<br/><em>are on us.</em></h2><p>One free diagram each, no card, no account. Bring a public repo or an architecture document and take away all three files.</p></div>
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
 <section className="launch-faq" id="questions"><div><p className="launch-eyebrow">A FEW THINGS, UP FRONT</p><h2>Clear diagrams.<br/>Clear answers.</h2></div><div className="faq-items">
 <details><summary>What does the free diagram include?</summary><p>Everything a paid one does: one architecture, exported as SVG, PNG and animated HTML, with unlimited edits and re-exports while your browser session is open. One per person, while the first {launch.total.toLocaleString()} last.</p></details><details><summary>What counts as one set?</summary><p>One successfully generated architecture, exported as SVG, PNG, and animated HTML. Edit and re-export that diagram during your browser session. A fresh AI generation is a new set; automatic repair attempts are included.</p></details>
 <details><summary>When do I pay?</summary><p>Not today. Credit packs open after launch week; until then your first diagram is free and there is nothing to enter. When packs do open, we reserve one credit while generating, consume it on success, and release it if generation fails. If your connection drops, asking for the same generation again returns the finished diagram for 24 hours instead of charging a second credit.</p></details><details><summary>How do I keep my credits without an account?</summary><p>Your private recovery code restores your wallet on another browser. Save it before buying. Your credits outlive your browser session — each pack runs for its own number of days from the day you buy it, and your wallet shows the date. Restoring replaces the recovery code and signs out the previous session. Treat the code like a password; we cannot restore access from a name or receipt alone.</p></details><details><summary>How long do credits last?</summary><p>{Object.values(plans).map(p=>`${p.name} runs ${p.days} days`).join(', ')} — counted from the day the pack is bought, and shown as a date in your wallet. Generations are always drawn from whichever pack expires soonest, so buying a second pack never strands the first.</p></details><details><summary>Do I need an account?</summary><p>No Archie & Anie account is needed. Dodo Payments handles checkout and may ask for billing details and an email for your receipt.</p></details>
 <details><summary>What happens to my architecture?</summary><p>Your input is processed on our server by DeepSeek. TypeSafe may receive component descriptions and selected source lines to repair invalid classifications or citations. If this default path fails, OpenAI may process your document as a fallback. We cache the generated result, including source excerpts (and an image transcript where applicable), to support retries for 24 hours. Expired cache entries are removed during subsequent generation requests, so deletion can occur later if there is no traffic. Editing and exports happen in your browser. Provider retention policies also apply. Payment records, hashed wallet credentials, credit balances, and temporary abuse counters are stored separately.</p></details>
 <details><summary>Can I put the animation on my website?</summary><p>Yes. Download the self-contained HTML or copy the iframe embed. It plays without an Archie & Anie account, external animation library, or generation API. Some website builders require hosting the HTML file first. Use SVG or PNG where animated HTML isn’t supported.</p></details>
 <details><summary>Will it understand every system perfectly?</summary><p>It creates a simplified overview from your document, not a live trace of your code. Check the source evidence, inferred relationships, and connection directions before publishing. Large architectures are summarized into up to 15 components.</p></details>
 <details><summary>Can I use a private GitHub repository?</summary><p>Public repositories work by link. For a private repo, upload or paste its architecture document. We look for architecture.md first, then architectural sections in README.md.</p></details>
 </div></section>
 <div className="closing-line"><span>You built the system.</span><a href="#studio">Let people see it. <ArrowUpRight/></a></div>
 </>;
}
