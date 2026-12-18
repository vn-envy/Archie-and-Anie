'use client';
import {useState,type ReactNode} from 'react';
import {ArrowRight,Check,Minus} from 'lucide-react';
import {tiers,launch,offer,perMonth,perDiagram,annualSaving,monthsFree,usd,rank,type Interval,type TierId,type PaidTier} from '@/lib/commerce/offer';
import {planHighlights,comingSoon,firstOn} from '@/lib/commerce/features';
import {comparison,checked} from '@/lib/commerce/compare';
import {CoffeeCup} from './coffee-cups';

/** The whole pricing page: three cups, four rules, one custom option, then what is coming. One price
 *  in US dollars everywhere; annual is three months free and is what the menu opens on. What is
 *  coming is plain text under the cards: never ticked, priced or dated. `founding` is false once
 *  the founding places are gone, which drops that line from Espresso. On a paid plan Espresso is
 *  already included, so its button says so instead of offering to start. */
const FEATURES:Record<TierId,string[]>={
 espresso:[`${tiers.espresso.credits} AI diagrams a month when you sign in, from a doc, README or whiteboard photo`,`+${launch.credits} founding credits for the first ${launch.accounts.toLocaleString()} accounts (use within ${launch.days} days)`,'Unlimited instant diagrams from Mermaid, compose, Kubernetes, Terraform, OpenAPI, Actions, n8n and Dify','Story mode with live captions','Every export (PNG, SVG, animated SVG and HTML, embed, carousel PDF, MP4 at 1080p and GIF, in 16:9, 1:1, 4:5 and 9:16), with our badge'],
 latte:[...planHighlights.latte,'Everything in Espresso'],
 affogato:planHighlights.affogato,
};
/** Custom Blend's one promise, said the same way here and in the FAQ: a reply, not a component. */
export const CUSTOM_BLEND='Ask us for a component we don’t draw yet; we’ll tell you if and when we can draw it.';
export const RULES=['One credit is one AI diagram, from a doc, README or photo. Instant imports, edits, remixes and exports never use one.','A failed diagram gives the credit back.','Credits refresh every month. Paid plans carry unused credits over for one month.',`Cancel any time. Annual is three months free (${annualSaving('latte')}% off).`];
export type MenuAction=(tier:TierId,interval:Interval)=>void;
export function CoffeeMenu({narration,current,onChoose,busy,compact,founding=true,paused=false}:{paused?:boolean;narration?:boolean;current?:TierId;onChoose:MenuAction;busy?:boolean;compact?:boolean;founding?:boolean}){
 const [interval,setInterval]=useState<Interval>('year');
 return <div className={`coffee-menu${compact?' is-compact':''}`}>
  <div className="coffee-interval" role="group" aria-label="Billing">{(['year','month'] as Interval[]).map(i=><button type="button" key={i} aria-pressed={interval===i} onClick={()=>setInterval(i)}>{i==='month'?'Monthly':<>Annual <em>· {monthsFree('latte')} months free</em></>}</button>)}</div>
  <div className="coffee-cards">{(Object.keys(tiers) as TierId[]).map(id=>{const t=tiers[id],paid=id!=='espresso',isCurrent=current===id,included=!!current&&(!paid&&current!=='espresso'||paused&&rank(current)>rank(id)),waiting=paid&&paused&&!isCurrent&&!included;
   return <article key={id} className={`coffee-card coffee-${id}${id==='latte'?' is-featured':''}`}>
    <CoffeeCup tier={id} size={compact?60:92}/>
    <p className="coffee-line"><b>{t.kind}</b> {t.line}</p><h3>{t.name}</h3>
    <p className="coffee-price">{paid?<>{interval==='year'&&<s aria-label={`Monthly price ${usd(t.usd.month)}`}>{usd(t.usd.month)}</s>}<strong>{usd(perMonth(id,interval))}</strong><small>/month</small></>:<strong>Free</strong>}</p>
    {paid&&<p className="coffee-billing">{interval==='year'?`Billed ${usd(t.usd.year)} once a year`:'Billed monthly'} · {usd(perDiagram(id as PaidTier,interval))} per AI diagram</p>}
    {t.founding&&<p className="coffee-founding">Founding price, locked while you stay subscribed</p>}
    <ul>{paid&&narration&&<li><Check size={15}/>GPT-6.3 Astra scripts for three audiences, up to five requests a day</li>}{FEATURES[id].filter(f=>founding||!f.includes('founding')).map(f=><li key={f}><Check size={15}/>{f}</li>)}</ul>
    {firstOn[id]&&<p className="coffee-first"><span>Coming soon</span>{firstOn[id]}</p>}
    <button type="button" className={waiting?'coffee-choose is-waitlist':'coffee-choose'} disabled={busy||isCurrent||included} onClick={()=>onChoose(id,interval)}>{isCurrent?'Your plan':included?'Included':id==='espresso'?'Start free':paused?<>Join the waitlist <ArrowRight size={16} aria-hidden="true"/></>:current&&current!=='espresso'&&rank(id)>rank(current)?`Upgrade to ${t.name}`:`Choose ${t.name}`}</button>
   </article>;})}</div>
  {!compact&&<div className="coffee-soon" role="group" aria-label="Coming soon"><p>Coming soon</p><dl>{comingSoon.map(g=><div key={g.when}><dt>{g.when}</dt>{g.items.map(item=><dd key={item}>{item}</dd>)}</div>)}</dl><p className="coffee-soon-join">For the two roadmap waitlists above, email <a href={`mailto:${offer.contact}?subject=Waitlist`}>{offer.contact}</a>.</p></div>}
  <ol className="coffee-rules">{RULES.map(r=><li key={r}>{r}</li>)}</ol>
  <p className="coffee-custom"><strong>Custom Blend.</strong> {CUSTOM_BLEND} <a href={`mailto:${offer.contact}?subject=Custom%20Blend%20request`}>Talk to us →</a></p>
  <p className="coffee-region">One price everywhere, in US dollars. Taxes such as VAT or GST are added at checkout where they apply.</p>
 </div>;
}

/** The FAQ's Compare tab: price, allowance, cost per AI diagram (with a small bar, so cost reads at
 *  a glance) and motion, against the two closest alternatives as their own pricing pages list them. */
export function CompareTable(){
 const [tier,setTier]=useState<PaidTier>('latte');
 const {ours,others}=comparison(tier),all=[ours,...others],max=Math.max(...all.map(x=>x.each));
 const cell=(x:typeof all[number],body:ReactNode)=><td key={x.name} className={x===ours?'is-ours':''}>{body}</td>;
 const feature=(v:boolean|null,fallback='Not listed')=>v?<span className="cmp-yes"><Check size={15} aria-hidden="true"/>Yes</span>:<span className="cmp-no"><Minus size={14} aria-hidden="true"/>{fallback}</span>;
 return <div className="faq-compare">
  <div className="coffee-interval" role="group" aria-label="Compare plan">{(['latte','affogato'] as PaidTier[]).map(t=><button type="button" key={t} aria-pressed={tier===t} onClick={()=>setTier(t)}>{tiers[t].kind} plans</button>)}</div>
  <div className="cmp-table-wrap"><table className="cmp-table">
   <thead><tr><th scope="col"><span className="sr-only">Compared</span></th>{all.map(x=><th scope="col" key={x.name} className={x===ours?'is-ours':''}>{x.name}<small>{x.plan}</small></th>)}</tr></thead>
   <tbody>
    <tr className="cmp-group"><th scope="rowgroup" colSpan={all.length+1}>Cost</th></tr>
    <tr><th scope="row">Per month, billed yearly</th>{all.map(x=>cell(x,<>{usd(x.annual)}{x.perMember?<small> per member</small>:null}</>))}</tr>
    <tr><th scope="row">Per month, billed monthly</th>{all.map(x=>cell(x,x.monthly===null?<span className="cmp-no">Not listed</span>:<>{usd(x.monthly)}{x.perMember?<small> per member</small>:null}</>))}</tr>
    <tr><th scope="row">AI included</th>{all.map(x=>cell(x,`${x.allowance} ${x.unit==='AI credits'?'credits':'diagrams'}`))}</tr>
    <tr><th scope="row">Cost per AI diagram, billed yearly</th>{all.map(x=>cell(x,<span className="cmp-each"><strong>{usd(x.each)}</strong>{x.unit==='AI credits'?<small> per credit</small>:null}<i aria-hidden="true"><b style={{width:`${Math.max(8,x.each/max*100)}%`}}/></i></span>))}</tr>
    <tr className="cmp-group"><th scope="rowgroup" colSpan={all.length+1}>Features</th></tr>
    <tr><th scope="row">Animated flows, story mode, MP4 and GIF</th>{all.map(x=>cell(x,feature(x.motion)))}</tr>
   </tbody>
  </table></div>
  <p className="cmp-note">As listed on the <a href={others[0].url} target="_blank" rel="noopener noreferrer">{others[0].name}</a> and <a href={others[1].url} target="_blank" rel="noopener noreferrer">{others[1].name}</a> pricing pages on {checked}. “Not listed” means their pricing page does not print it. Both price per member; Miro sells AI credits, not diagrams.</p>
 </div>;
}
