'use client';
import {useState} from 'react';
import {Check} from 'lucide-react';
import {tiers,launch,offer,type Interval,type TierId} from '@/lib/commerce/offer';

/** The whole pricing page: three cups, four rules, one custom option. Prices shown are the list
 *  price; Dodo applies India's rupee price and the lower price for emerging markets at checkout. */
const FEATURES:Record<TierId,string[]>={
 espresso:[`${launch.credits} AI diagrams for the first ${launch.accounts.toLocaleString()} to sign up`,'Unlimited instant diagrams from Mermaid, compose, Kubernetes, Terraform, OpenAPI, Actions, n8n and Dify','Play, share and download, with our badge'],
 latte:[`${tiers.latte.credits} AI diagrams a month`,'Unlimited studio editing','Every download and video, no badge','Everything in Espresso'],
 affogato:[`${tiers.affogato.credits} AI diagrams a month`,`Code diff on up to ${tiers.affogato.repos} GitHub repositories: the diagram keeps up with every push`,'PR architecture comments, drift alerts, rules and a time-lapse changelog','Everything in Latte'],
};
export const RULES=['One credit is one AI diagram. Instant imports never use one.','A failed diagram gives the credit back.','Credits refresh every month and don’t carry over.','Cancel any time. Annual plans get two months free.'];
export type MenuAction=(tier:TierId,interval:Interval)=>void;
export function CoffeeMenu({current,onChoose,busy,compact}:{current?:TierId;onChoose:MenuAction;busy?:boolean;compact?:boolean}){
 const [interval,setInterval]=useState<Interval>('month');
 return <div className={`coffee-menu${compact?' is-compact':''}`}>
  <div className="coffee-interval" role="group" aria-label="Billing">{(['month','year'] as Interval[]).map(i=><button type="button" key={i} aria-pressed={interval===i} onClick={()=>setInterval(i)}>{i==='month'?'Monthly':'Annual · 2 months free'}</button>)}</div>
  <div className="coffee-cards">{(Object.keys(tiers) as TierId[]).map(id=>{const t=tiers[id],price=t.usd[interval],isCurrent=current===id;
   return <article key={id} className={`coffee-card coffee-${id}${id==='latte'?' is-featured':''}`}>
    <p className="coffee-line">{t.line}</p><h3>{t.name}</h3>
    <p className="coffee-price">{price?<><strong>${price}</strong><small>/{interval==='month'?'month':'year'}</small></>:<strong>Free</strong>}</p>
    <ul>{FEATURES[id].map(f=><li key={f}><Check size={15}/>{f}</li>)}</ul>
    <button type="button" className="coffee-choose" disabled={busy||isCurrent} onClick={()=>onChoose(id,interval)}>{isCurrent?'Your plan':id==='espresso'?'Start free':`Choose ${t.name}`}</button>
   </article>;})}</div>
  <ol className="coffee-rules">{RULES.map(r=><li key={r}>{r}</li>)}</ol>
  <p className="coffee-custom"><strong>Custom Blend.</strong> Need a component we don’t draw yet? We design it for you. <a href={`mailto:${offer.contact}?subject=Custom%20Blend%20request`}>Talk to us →</a></p>
  <p className="coffee-region">Prices in US dollars. Checkout shows your local price, including lower prices in India and emerging markets.</p>
 </div>;
}
