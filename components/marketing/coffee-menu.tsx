'use client';
import {useState} from 'react';
import {Check,Minus} from 'lucide-react';
import {tiers,launch,offer,perMonth,perDiagram,annualSaving,usd,type Interval,type TierId,type PaidTier} from '@/lib/commerce/offer';
import {comparison,checked} from '@/lib/commerce/compare';
import {CoffeeCup} from './coffee-cups';

/** The whole pricing page: three cups, four rules, one custom option. One price in US dollars
 *  everywhere; annual is half the monthly price and is what the menu opens on. */
const FEATURES:Record<TierId,string[]>={
 espresso:[`${launch.credits} AI diagrams for the first ${launch.accounts.toLocaleString()} to sign up`,'Unlimited instant diagrams from Mermaid, compose, Kubernetes, Terraform, OpenAPI, Actions, n8n and Dify','Play, share and download, with our badge'],
 latte:[`${tiers.latte.credits} AI diagrams a month`,'Unlimited studio editing','Every download and video, no badge','Everything in Espresso'],
 affogato:[`${tiers.affogato.credits} AI diagrams a month`,`Code diff on up to ${tiers.affogato.repos} GitHub repositories: the diagram keeps up with every push`,'PR architecture comments, drift alerts, rules and a time-lapse changelog','Everything in Latte'],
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
    <button type="button" className="coffee-choose" disabled={busy||isCurrent} onClick={()=>onChoose(id,interval)}>{isCurrent?'Your plan':id==='espresso'?'Start free':`Choose ${t.name}`}</button>
   </article>;})}</div>
  <ol className="coffee-rules">{RULES.map(r=><li key={r}>{r}</li>)}</ol>
  <p className="coffee-custom"><strong>Custom Blend.</strong> Need a component we don’t draw yet? We design it for you. <a href={`mailto:${offer.contact}?subject=Custom%20Blend%20request`}>Talk to us →</a></p>
  <p className="coffee-region">One price everywhere, in US dollars. Taxes such as VAT or GST are added at checkout where they apply.</p>
 </div>;
}

/** How a cup compares with its two closest alternatives, as their own pricing pages list them. */
export function PriceCompare(){
 const [tier,setTier]=useState<PaidTier>('latte');
 const {ours,others}=comparison(tier),all=[ours,...others],max=Math.max(...all.map(x=>x.each));
 const yes=(v:boolean|null,label='Not listed')=>v?<span className="cmp-yes"><Check size={15} aria-hidden="true"/>Yes</span>:<span className="cmp-no"><Minus size={14} aria-hidden="true"/>{v===false?'Affogato':label}</span>;
 return <section className="price-compare" aria-labelledby="cmp-title">
  <div className="cmp-head"><div><p className="coffee-line">How it compares</p><h3 id="cmp-title">More diagram for the dollar</h3></div>
   <div className="coffee-interval" role="group" aria-label="Compare plan">{(['latte','affogato'] as PaidTier[]).map(t=><button type="button" key={t} aria-pressed={tier===t} onClick={()=>setTier(t)}>{tiers[t].name}</button>)}</div></div>
  <div className="cmp-bars" role="img" aria-label={`Cost per AI diagram on annual billing: ${all.map(x=>`${x.name} ${usd(x.each)}${x.unit==='AI credits'?' per credit':''}`).join(', ')}`}>
   {all.map(x=><div key={x.name} className={`cmp-bar${x===ours?' is-ours':''}`}><span className="cmp-bar-name">{x.name}<small>{x.plan}</small></span><span className="cmp-bar-track"><span style={{width:`${Math.max(6,x.each/max*100)}%`}}/></span><strong>{usd(x.each)}<small>{x.unit==='AI credits'?' per credit':' per diagram'}</small></strong></div>)}
  </div>
  <div className="cmp-table-wrap"><table className="cmp-table">
   <thead><tr><th scope="col"><span className="sr-only">Feature</span></th>{all.map(x=><th scope="col" key={x.name} className={x===ours?'is-ours':''}>{x.name}<small>{x.plan}</small></th>)}</tr></thead>
   <tbody>
    <tr><th scope="row">Billed monthly</th>{all.map(x=><td key={x.name} className={x===ours?'is-ours':''}>{x.monthly===null?<span className="cmp-no">Yearly only</span>:`${usd(x.monthly)}/mo`}</td>)}</tr>
    <tr><th scope="row">Billed yearly, per month</th>{all.map(x=><td key={x.name} className={x===ours?'is-ours':''}>{usd(x.annual)}/mo{x.perMember?<small> per member</small>:null}</td>)}</tr>
    <tr><th scope="row">AI allowance a month</th>{all.map(x=><td key={x.name} className={x===ours?'is-ours':''}>{x.allowance} {x.unit}</td>)}</tr>
    <tr><th scope="row">Cost per AI diagram, yearly</th>{all.map(x=><td key={x.name} className={x===ours?'is-ours':''}><strong>{usd(x.each)}</strong>{x.unit==='AI credits'?<small> per credit</small>:null}</td>)}</tr>
    <tr><th scope="row">Animated flows, story mode, MP4 and GIF</th>{all.map(x=><td key={x.name} className={x===ours?'is-ours':''}>{yes(x.motion)}</td>)}</tr>
    <tr><th scope="row">Syncs with your GitHub code</th>{all.map(x=><td key={x.name} className={x===ours?'is-ours':''}>{x===ours&&!x.codeSync?<span className="cmp-no"><Minus size={14} aria-hidden="true"/>With Affogato</span>:yes(x.codeSync)}</td>)}</tr>
   </tbody>
  </table></div>
  <p className="coffee-region">Competitor figures as listed on <a href={others[0].url} target="_blank" rel="noopener noreferrer">{others[0].name}</a> and <a href={others[1].url} target="_blank" rel="noopener noreferrer">{others[1].name}</a> pricing pages on {checked}. “Not listed” means the pricing page does not mention it. Miro sells AI credits, not diagrams, and prices per member; a diagram can take more than one credit.</p>
 </section>;
}
