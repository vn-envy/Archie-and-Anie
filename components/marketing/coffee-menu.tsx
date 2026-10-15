'use client';
import {useState,type ReactNode} from 'react';
import {Check,Minus} from 'lucide-react';
import {tiers,launch,offer,perMonth,perDiagram,annualSaving,usd,rank,type Interval,type TierId,type PaidTier} from '@/lib/commerce/offer';
import {comparison,checked} from '@/lib/commerce/compare';
import {CoffeeCup} from './coffee-cups';

/** The whole pricing page: three cups, four rules, one custom option. One price in US dollars
 *  everywhere; annual is half the monthly price and is what the menu opens on. */
const FEATURES:Record<TierId,string[]>={
 espresso:[`${launch.credits} AI diagrams for the first ${launch.accounts.toLocaleString()} to sign up`,'Unlimited instant diagrams from Mermaid, compose, Kubernetes, Terraform, OpenAPI, Actions, n8n and Dify','Play, share and download, with our badge'],
 latte:[`${tiers.latte.credits} AI diagrams a month`,`${tiers.latte.parallel} diagrams at once in studio tabs`,'Unlimited studio editing','Every download and video, no badge','Everything in Espresso'],
 affogato:[`${tiers.affogato.credits} AI diagrams a month`,`${tiers.affogato.parallel} diagrams at once in studio tabs`,`Code diff on up to ${tiers.affogato.repos} GitHub repositories: the diagram keeps up with every push`,'PR architecture comments, drift alerts, rules and a time-lapse changelog','Everything in Latte'],
};
export const RULES=['One credit is one AI diagram. Instant imports never use one.','A failed diagram gives the credit back.','Credits refresh every month and don’t carry over.',`Cancel any time. Annual is ${annualSaving('latte')}% off.`];
export type MenuAction=(tier:TierId,interval:Interval)=>void;
export function CoffeeMenu({current,onChoose,busy,compact}:{current?:TierId;onChoose:MenuAction;busy?:boolean;compact?:boolean}){
 const [interval,setInterval]=useState<Interval>('year');
 return <div className={`coffee-menu${compact?' is-compact':''}`}>
  <div className="coffee-interval" role="group" aria-label="Billing">{(['year','month'] as Interval[]).map(i=><button type="button" key={i} aria-pressed={interval===i} onClick={()=>setInterval(i)}>{i==='month'?'Monthly':<>Annual <em>Save {annualSaving('latte')}%</em></>}</button>)}</div>
  <div className="coffee-cards">{(Object.keys(tiers) as TierId[]).map(id=>{const t=tiers[id],paid=id!=='espresso',isCurrent=current===id;
   return <article key={id} className={`coffee-card coffee-${id}${id==='latte'?' is-featured':''}`}>
    <CoffeeCup tier={id} size={compact?60:92}/>
    <p className="coffee-line">{t.line}</p><h3>{t.name}</h3>
    <p className="coffee-price">{paid?<>{interval==='year'&&<s aria-label={`Monthly price ${usd(t.usd.month)}`}>{usd(t.usd.month)}</s>}<strong>{usd(perMonth(id,interval))}</strong><small>/month</small></>:<strong>Free</strong>}</p>
    {paid&&<p className="coffee-billing">{interval==='year'?`Billed ${usd(t.usd.year)} once a year`:'Billed monthly'} · {usd(perDiagram(id as PaidTier,interval))} per AI diagram</p>}
    <ul>{FEATURES[id].map(f=><li key={f}><Check size={15}/>{f}</li>)}</ul>
    <button type="button" className="coffee-choose" disabled={busy||isCurrent} onClick={()=>onChoose(id,interval)}>{isCurrent?'Your plan':id==='espresso'?'Start free':current&&current!=='espresso'&&rank(id)>rank(current)?`Upgrade to ${t.name}`:`Choose ${t.name}`}</button>
   </article>;})}</div>
  <ol className="coffee-rules">{RULES.map(r=><li key={r}>{r}</li>)}</ol>
  <p className="coffee-custom"><strong>Custom Blend.</strong> Need a component we don’t draw yet? We design it for you. <a href={`mailto:${offer.contact}?subject=Custom%20Blend%20request`}>Talk to us →</a></p>
  <p className="coffee-region">One price everywhere, in US dollars. Taxes such as VAT or GST are added at checkout where they apply.</p>
 </div>;
}

/** The FAQ's Compare tab: price, allowance, cost per AI diagram (with a small bar, so cost reads at
 *  a glance) and the two features buyers ask about, against the two closest alternatives as their
 *  own pricing pages list them. */
export function CompareTable(){
 const [tier,setTier]=useState<PaidTier>('latte');
 const {ours,others}=comparison(tier),all=[ours,...others],max=Math.max(...all.map(x=>x.each));
 const cell=(x:typeof all[number],body:ReactNode)=><td key={x.name} className={x===ours?'is-ours':''}>{body}</td>;
 const feature=(v:boolean|null,fallback='Not listed')=>v?<span className="cmp-yes"><Check size={15} aria-hidden="true"/>Yes</span>:<span className="cmp-no"><Minus size={14} aria-hidden="true"/>{fallback}</span>;
 return <div className="faq-compare">
  <div className="coffee-interval" role="group" aria-label="Compare plan">{(['latte','affogato'] as PaidTier[]).map(t=><button type="button" key={t} aria-pressed={tier===t} onClick={()=>setTier(t)}>{t==='latte'?'Everyday plans':'Plans with code sync'}</button>)}</div>
  <div className="cmp-table-wrap"><table className="cmp-table">
   <thead><tr><th scope="col"><span className="sr-only">Compared</span></th>{all.map(x=><th scope="col" key={x.name} className={x===ours?'is-ours':''}>{x.name}<small>{x.plan}</small></th>)}</tr></thead>
   <tbody>
    <tr className="cmp-group"><th scope="rowgroup" colSpan={all.length+1}>Cost</th></tr>
    <tr><th scope="row">Per month, billed yearly</th>{all.map(x=>cell(x,<>{usd(x.annual)}{x.perMember?<small> per member</small>:null}</>))}</tr>
    <tr><th scope="row">Per month, billed monthly</th>{all.map(x=>cell(x,x.monthly===null?<span className="cmp-no">Yearly only</span>:usd(x.monthly)))}</tr>
    <tr><th scope="row">AI each month</th>{all.map(x=>cell(x,`${x.allowance} ${x.unit==='AI credits'?'credits':'diagrams'}`))}</tr>
    <tr><th scope="row">Cost per AI diagram</th>{all.map(x=>cell(x,<span className="cmp-each"><strong>{usd(x.each)}</strong>{x.unit==='AI credits'?<small> per credit</small>:null}<i aria-hidden="true"><b style={{width:`${Math.max(8,x.each/max*100)}%`}}/></i></span>))}</tr>
    <tr className="cmp-group"><th scope="rowgroup" colSpan={all.length+1}>Features</th></tr>
    <tr><th scope="row">Animated flows, story mode, MP4 and GIF</th>{all.map(x=>cell(x,feature(x.motion)))}</tr>
    <tr><th scope="row">Stays in sync with your GitHub code</th>{all.map(x=>cell(x,x===ours&&!x.codeSync?<span className="cmp-no"><Minus size={14} aria-hidden="true"/>With Affogato</span>:feature(x.codeSync)))}</tr>
   </tbody>
  </table></div>
  <p className="cmp-note">As listed on the <a href={others[0].url} target="_blank" rel="noopener noreferrer">{others[0].name}</a> and <a href={others[1].url} target="_blank" rel="noopener noreferrer">{others[1].name}</a> pricing pages on {checked}. “Not listed” means their page does not mention it. Miro sells AI credits, not diagrams, and prices per member.</p>
 </div>;
}
