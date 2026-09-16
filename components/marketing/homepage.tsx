'use client';
import {useMemo} from 'react';
import {ArrowRight,Code2,FileImage,PenTool,Check,ArrowUpRight} from 'lucide-react';
import {sample} from '@/lib/architecture/sample';
import {renderHtml} from '@/lib/architecture/render';
import {iconShape} from '@/lib/architecture/shapes';
import {iconColors,type IconId} from '@/lib/architecture/icon-catalog';
import {offer,dollars} from '@/lib/commerce/offer';

function RoleIcon({id}:{id:IconId}){const colors=iconColors(id,false);return <svg viewBox="-65 -65 130 130" aria-hidden="true" dangerouslySetInnerHTML={{__html:iconShape(id,colors.primary,colors.secondary,false)}}/>}
export function HomepageHero(){
 const demo=useMemo(()=>{
  const ids=['browser','api','queue','worker','db'];const edgeIds=['upload','enqueue','consume','write'];
  const architecture={...sample,title:'From upload to insight',nodes:ids.map(id=>sample.nodes.find(n=>n.id===id)!),edges:sample.edges.filter(e=>edgeIds.includes(e.id)),flows:[{id:'demo',label:'A simplified document pipeline',description:'Upload, queue, process, save.',edgeIds}]};
  return renderHtml(architecture,{flowId:'demo'}).replace('</style>','html,body{height:100%;overflow:hidden}main{height:100%;display:flex;flex-direction:column;max-width:none}svg{flex:1;min-height:0;width:100%;height:calc(100% - 56px)}footer{box-sizing:border-box;min-height:56px;border-top:1px solid #e4e6ed;font-size:12px}footer button{font-size:12px;white-space:nowrap}@media(max-width:500px){footer{padding:10px 12px}footer span{max-width:60%}}</style>');
 },[]);
 return <>
 <section className="launch-hero" aria-labelledby="launch-title">
  <div className="hero-copy"><div><p className="launch-eyebrow"><span/> FOR THE THINGS YOU BUILD BEHIND THE SCENES</p><h1 id="launch-title">Your backend<br/>deserves a <em>frontend.</em></h1></div><div className="hero-aside"><p>Great systems shouldn’t live as seven grey boxes in a forgotten README.</p><p>Turn your architecture into a diagram people can follow. Then put it anywhere.</p><div className="hero-actions"><a className="launch-button" href="#studio">Bring yours to life <ArrowRight size={17}/></a><a className="quiet-link" href="#pricing">Introductory {dollars(offer.introductoryCents)} / set <ArrowUpRight size={14}/></a></div><span className="hero-footnote">No account. Three exports. A little more “oh, I get it.”</span></div></div>
  <div className="hero-demo" id="in-motion"><div className="demo-topline"><span><i/> THIS IS THE OUTPUT. ALREADY IN MOTION.</span><span>01 / DOCUMENT PIPELINE</span></div><div className="hero-viewport" tabIndex={0} role="region" aria-label="Live diagram. Scroll horizontally on small screens to follow the flow."><iframe title="Live architecture animation: document upload to storage" srcDoc={demo} sandbox="allow-scripts"/></div><div className="demo-caption"><span>Follow the packet. Each stop tells its part of the story.</span><a href="#studio">Try the controls <ArrowRight size={14}/></a></div></div>
  <div className="proof-strip"><span>Tested with architecture documents from</span><div><b>Deno</b><b>Tauri</b><b>rust-analyzer</b><b>Lettuce</b><b>Prometheus</b></div><small>Open-source examples, not endorsements.</small></div>
 </section>
 <section className="how-strip" aria-label="How it works"><div><span>01</span><p><strong>Bring the blueprint.</strong> Upload Markdown or paste a public GitHub link.</p></div><div><span>02</span><p><strong>Give it a once-over.</strong> Review the connections, labels, and source evidence.</p></div><div><span>03</span><p><strong>Take it with you.</strong> Export a vector, an image, and a working animation.</p></div></section>
 </>;
}
export function HomepageDetails(){
 return <>
 <section className="outcomes" id="why"><div className="section-heading"><p className="launch-eyebrow">GOOD WORK DESERVES A GOOD EXPLANATION</p><h2>For your next<br/><em>“here’s how it works.”</em></h2></div><div className="outcome-grid">
 <article><RoleIcon id="dashboard"/><span className="audience">PRODUCT DESIGNERS</span><h3>The brief: “Show the backend.”<br/>The attachment: 12 pages.</h3><p>Start with a diagram you can put in your design. Keep the SVG sharp, from a tiny feature panel to the big reveal.</p><span className="outcome-format"><PenTool size={15}/> SVG → your design canvas</span></article>
 <article><RoleIcon id="runtime"/><span className="audience">FRONTEND DEVELOPERS</span><h3>“Can we make this move?”<br/>Already handled.</h3><p>Download the self-contained animation and embed it. No animation library to install. No API call every time it plays.</p><span className="outcome-format"><Code2 size={15}/> HTML → your website</span></article>
 <article><RoleIcon id="gateway"/><span className="audience">FOUNDERS & BUILDERS</span><h3>Less “it’s complicated.”<br/>More “let me show you.”</h3><p>Show customers what happens after the click. Give the infrastructure that makes your product work a speaking part.</p><span className="outcome-format"><FileImage size={15}/> PNG → your next deck</span></article>
 </div></section>
 <section className="launch-pricing" id="pricing" aria-labelledby="pricing-title"><div className="pricing-story"><p className="launch-eyebrow">SMALL PRICE. MUCH CLEARER PICTURE.</p><h2 id="pricing-title">One architecture.<br/>Three ways to<br/><em>make it click.</em></h2><p>A diagram for the docs. A visual for the pitch. An animation for the homepage. Pay for a set, then keep the files.</p><div className="price-formats"><span>.svg</span><span>.png</span><span>.html <span className="format-play">▶</span></span></div></div><div className="price-card"><span className="offer-label">INTRODUCTORY OFFER</span><div className="price-number"><strong>{dollars(offer.introductoryCents)}</strong><span>USD / set</span></div><p className="regular-price">Regular price <span>{dollars(offer.regularCents)}</span><b>Save $1 at launch</b></p><ul>{['One generated architecture','Vector SVG + high-resolution PNG','Self-contained animated HTML','30 reusable shapes · light & dark','Review, edit, and re-export in your session'].map(item=><li key={item}><Check size={16}/>{item}</li>)}</ul><a className="launch-button" href="#studio">Explore the studio <ArrowRight size={17}/></a><p className="checkout-note">Purchases open at launch via {offer.provider}.<br/>One-time payment. No subscription. Taxes may apply.</p></div></section>
 <section className="launch-faq" id="questions"><div><p className="launch-eyebrow">A FEW THINGS, UP FRONT</p><h2>Clear diagrams.<br/>Clear answers.</h2></div><div className="faq-items">
 <details><summary>What counts as one set?</summary><p>One successfully generated architecture, exported as SVG, PNG, and animated HTML. Edit and re-export that diagram during your browser session. A fresh AI generation is a new set; automatic repair attempts are included.</p></details>
 <details><summary>Do I need an account?</summary><p>No Archie & Anie account is needed. At launch, Dodo Payments will handle checkout and may ask for billing details and an email for your receipt.</p></details>
 <details><summary>What happens to my architecture?</summary><p>Your document passes through our server to OpenAI for generation. This app does not save customer documents or diagrams to a project database. Editing and exports happen in your browser; download your files before leaving. OpenAI’s default abuse-monitoring retention can include content for up to 30 days, with exceptions described in its <a href="https://developers.openai.com/api/docs/guides/your-data" target="_blank" rel="noreferrer">data policy</a>. Payment records are separate from architecture content.</p></details>
 <details><summary>Can I put the animation on my website?</summary><p>Yes. Download the self-contained HTML or copy the iframe embed. It plays without an Archie & Anie account, external animation library, or generation API. Some website builders require hosting the HTML file first. Use SVG or PNG where animated HTML isn’t supported.</p></details>
 <details><summary>Will it understand every system perfectly?</summary><p>It creates a simplified overview from your document, not a live trace of your code. Check the source evidence, inferred relationships, and connection directions before publishing. Large architectures are summarized into up to 15 components.</p></details>
 <details><summary>Can I use a private GitHub repository?</summary><p>Public repositories work by link. For a private repo, upload or paste its architecture document. We look for architecture.md first, then architectural sections in README.md.</p></details>
 </div></section>
 <div className="closing-line"><span>You built the system.</span><a href="#studio">Let people see it. <ArrowUpRight/></a></div>
 </>;
}
