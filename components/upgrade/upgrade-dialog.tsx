'use client';
import {Fragment,useEffect,useRef,useState} from 'react';
import {Check,ExternalLink,Loader2,Lock,Mail,PartyPopper,ShieldCheck} from 'lucide-react';
import {Dialog,DialogContent,DialogDescription,DialogTitle} from '@/components/ui/dialog';
import {tiers,rank,perMonth,perDiagram,monthsFree,usd,type Interval,type PaidTier} from '@/lib/commerce/offer';
import {intents,planHighlights,type Intent} from '@/lib/commerce/features';
import {money,type Me,type Quote} from '@/components/marketing/account-dialog';
import {WaitlistDialog} from './waitlist-dialog';
import './upgrade.css';
import {GoogleMark} from '@/components/ui/google-mark';

export const GithubMark=({size=16}:{size?:number})=><svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>;
type Stage='choose'|'opening'|'waiting'|'success';

/** One focused step from a locked feature to paying for it. The dialog names what was being
 *  attempted and the plan that unlocks it, takes one click to checkout (in a new tab, so the
 *  canvas stays put), waits for Dodo to confirm, and hands the person back to what they were doing.
 *  Signing in first is part of the same flow: the canvas and intent survive the GitHub round trip. */
export function UpgradeDialog({open,intent,me,dark,onOpenChange,refresh,onSignIn,onComparePlans,onUnlocked}:{
 open:boolean;intent:Intent;me:Me|null;dark:boolean;onOpenChange:(v:boolean)=>void;
 /** Re-reads /api/me and returns it. */
 refresh:()=>Promise<Me|null>;
 /** Keeps the canvas and intent, then navigates to sign-in. */
 onSignIn:(method:'google'|'github'|'email')=>void;
 onComparePlans:()=>void;
 onUnlocked:(intent:Intent)=>void;
}){
 const info=intents[intent];
 const [tier,setTier]=useState<PaidTier>(info.tier),[billing,setBilling]=useState<Interval>('year'),[stage,setStage]=useState<Stage>('choose'),[error,setError]=useState(''),[url,setUrl]=useState(''),[quote,setQuote]=useState<Quote|null>(null);
 const poll=useRef<ReturnType<typeof setInterval>|null>(null),started=useRef(0);
 // Each time the dialog opens it starts from the plan this intent needs.
 useEffect(()=>{if(!open)return;const t=setTimeout(()=>{setTier(intents[intent].tier);setStage(s=>s==='success'?'choose':s);setError('');setQuote(null);},0);return()=>clearTimeout(t);},[open,intent]);
 useEffect(()=>()=>{if(poll.current)clearInterval(poll.current);},[]);
 const current=me?.plan??'espresso',covered=rank(current)>=rank(tier);
 // A paid-up plan is upgraded in place on the saved card: no checkout tab, one subscription. This only
 // decides whether to open a tab; the server says which it is, and what it costs, before any charge.
 const inPlace=current!=='espresso'&&me?.planStatus==='active',quoted=quote&&quote.tier===tier&&quote.interval===billing?quote:null;

 function watch(){
  if(poll.current)clearInterval(poll.current);started.current=Date.now();
  // Dodo confirms by webhook; /api/me reflects it within seconds. Stop after 20 minutes.
  poll.current=setInterval(async()=>{
   if(Date.now()-started.current>1200000){clearInterval(poll.current!);poll.current=null;return;}
   const next=await refresh().catch(()=>null);
   if(next&&rank(next.plan)>=rank(tier)){clearInterval(poll.current!);poll.current=null;setStage('success');}
  },3000);
 }
 async function checkout(confirmed=false){
  setError('');setStage('opening');
  // Open the tab inside the click so popup blockers allow it, then point it at checkout.
  const tab=inPlace||confirmed?null:window.open('about:blank','_blank');
  try{
   const r=await fetch('/api/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tier,interval:billing,...confirmed?{confirm:true}:{}})});
   const data=await r.json() as {url?:string;changed?:{tier:PaidTier};confirm?:Quote;error?:string};
   if(!r.ok||!data.url&&!data.changed&&!data.confirm)throw new Error(data.error||'Checkout could not start. Nothing was charged.');
   if(data.confirm){tab?.close();setQuote(data.confirm);setStage('choose');return;}
   if(data.changed){setQuote(null);setUrl('');if(rank(data.changed.tier)>=rank(tier)){await refresh();setStage('success');}else{setStage('waiting');watch();}return;}
   const next=data.url||'';setUrl(next);
   if(tab&&!tab.closed){tab.opener=null;tab.location.href=next;}
   setStage('waiting');watch();
  }catch(e){tab?.close();setQuote(null);setError(e instanceof Error?e.message:'Checkout could not start. Nothing was charged.');setStage('choose');}
 }
 // Asks the server to re-read Dodo first, so a missed webhook is not the end of it.
 async function checkNow(){await fetch('/api/billing/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).catch(()=>null);const next=await refresh().catch(()=>null);if(next&&rank(next.plan)>=rank(tier))setStage('success');else setError('No payment yet. It can take a few seconds after checkout completes.');}
 function close(v:boolean){if(!v&&poll.current&&stage!=='waiting'){clearInterval(poll.current);poll.current=null;}onOpenChange(v);}

 // A sign-in can finish after checkout closes. Keep the original feature in the prompt.
 if(open&&me&&!me.checkout&&stage==='choose'&&!me.held&&current!=='affogato'){
  return <WaitlistDialog request={{tier:current==='latte'?'affogato':info.tier,intent,source:'studio',interval:null}}
   initialEmail={me.account?.email} dark={dark} onClose={()=>close(false)}/>;
 }
 const signedIn=!!me?.signedIn,ready=!!me?.checkout;
 return <Dialog open={open} onOpenChange={close}>
  <DialogContent className="upg p-0 gap-0 border-0 bg-transparent shadow-none" style={{maxWidth:`min(${stage==='success'?480:820}px, calc(100% - 2rem))`}} data-theme={dark?'dark':'light'} onOpenAutoFocus={e=>e.preventDefault()}>
   {stage==='success'?<div className="upg-success">
    <span className="upg-success-mark" aria-hidden="true"><PartyPopper size={26}/></span>
    <DialogTitle className="upg-title">Welcome to {tiers[tier].name}</DialogTitle>
    <DialogDescription className="upg-lede">{intent==='edit'||intent==='add'?'Editing is unlocked. Your canvas is exactly where you left it.':intent==='customize'?'Look and playback are unlocked.':intent==='tabs'||intent==='more-tabs'?`Up to ${tiers[tier].parallel} diagrams can now draw side by side.`:intent==='badge'?'Downloads and videos now leave without the badge.':'Everything in your plan is ready.'} {tiers[tier].credits} AI diagrams are in your account.</DialogDescription>
    <ul className="upg-list is-center">{planHighlights[tier].slice(0,3).map(h=><li key={h}><Check size={15} aria-hidden="true"/>{h}</li>)}</ul>
    <button className="upg-primary" autoFocus onClick={()=>{onOpenChange(false);onUnlocked(intent);}}>{intent==='edit'?'Start editing':intent==='add'?'Add a component':intent==='customize'?'Open settings':intent==='tabs'||intent==='more-tabs'?'Open a new tab':'Back to my diagram'}</button>
   </div>:<div className="upg-grid">
    <section className="upg-pitch">
     <span className="upg-eyebrow"><Lock size={12} aria-hidden="true"/>{info.eyebrow} · {tiers[info.tier].name}</span>
     <DialogTitle className="upg-title">{info.title}</DialogTitle>
     <DialogDescription className="upg-lede">{info.body}</DialogDescription>
     <ul className="upg-list">{planHighlights[tier].map(h=><li key={h}><Check size={15} aria-hidden="true"/>{h}</li>)}</ul>
     <p className="upg-trust"><ShieldCheck size={14} aria-hidden="true"/>{inPlace?'Billed by Dodo Payments to the card on your plan. The exact charge is shown before you confirm. Cancel any time.':'Secure checkout by Dodo Payments. Prices in US dollars, taxes shown before you pay. Cancel any time.'}</p>
    </section>
    <section className="upg-buy" aria-label="Choose a plan">
     {stage==='waiting'?<div className="upg-wait" role="status">
      <Loader2 className="upg-spin" size={22} aria-hidden="true"/>
      <h3>{url?'Finish checkout in the new tab':`Upgrading to ${tiers[tier].name}`}</h3>
      <p>{url?'This window updates on its own as soon as Dodo confirms your payment.':'Dodo is charging the card on your current plan. This window updates on its own as soon as it clears.'} Your canvas stays right here.</p>
      <div className="upg-wait-actions">{url&&<a className="upg-secondary" href={url} target="_blank" rel="noopener noreferrer">Reopen checkout <ExternalLink size={13}/></a>}<button className="upg-link" onClick={()=>void checkNow()}>{url?'I have paid, check now':'Check now'}</button></div>
      {error&&<p className="upg-note">{error}</p>}
      <button className="upg-link is-quiet" onClick={()=>{if(poll.current){clearInterval(poll.current);poll.current=null;}setStage('choose');setError('');}}>Choose a different plan</button>
     </div>:<>
      <div className="upg-interval" role="radiogroup" aria-label="Billing">{(['year','month'] as Interval[]).map(i=><button key={i} role="radio" aria-checked={billing===i} onClick={()=>setBilling(i)}>{i==='month'?'Monthly':<>Annual <em>· {monthsFree(tier)} months free</em></>}</button>)}</div>
      <div className="upg-plans" role="radiogroup" aria-label="Plan">{(['latte','affogato'] as PaidTier[]).map(t=>{const locked=rank(t)<rank(info.tier),mine=rank(current)>=rank(t);return <button key={t} role="radio" aria-checked={tier===t} disabled={locked||mine} className="upg-plan" onClick={()=>setTier(t)}>
       <span className="upg-plan-head"><strong>{tiers[t].name}</strong>{t===info.tier&&!mine&&<small className="upg-tag">{intent==='more-tabs'?'Needed':'Recommended'}</small>}{mine&&<small className="upg-tag is-muted">Current</small>}</span>
       <span className="upg-price">{billing==='year'&&<s>{usd(tiers[t].usd.month)}</s>}<b>{usd(perMonth(t,billing))}</b><span>/month{billing==='year'&&<> <span>· billed {usd(tiers[t].usd.year)} yearly</span></>}</span></span>
       <span className="upg-plan-line">{[`${tiers[t].credits} AI diagrams at ${usd(perDiagram(t,billing))} each`,...t==='latte'?['full editing','no badge']:[`${tiers.affogato.parallel} tabs at once`,'price locked while subscribed']].map((s,i)=><Fragment key={s}>{i?' ':''}<span>{i?'· ':''}{s}</span></Fragment>)}</span>
       {locked&&<span className="upg-plan-line is-note">{`${tiers.affogato.parallel} tabs need Affogato.`}</span>}
      </button>;})}</div>
      {error&&<p className="upg-error" role="alert">{error}</p>}
      {!ready?<button className="upg-primary" onClick={onComparePlans}>View your account</button>
      :covered?<button className="upg-primary" onClick={()=>{onOpenChange(false);onUnlocked(intent);}}>You already have {tiers[current].name}. Continue</button>
      :signedIn&&quoted?<><p className="upg-note">{quoted.amount?`${money(quoted.amount,quoted.currency)} is charged today to the card on your ${tiers[quoted.from].name} plan`:`Nothing is charged today; the credit left on your ${tiers[quoted.from].name} plan covers it`}{quoted.renews?`, then ${billing==='year'?`${usd(tiers[tier].usd.year)} a year`:`${usd(perMonth(tier,billing))} a month`} from ${new Date(quoted.renews).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})}`:''}. One subscription, one bill.</p>
       <button className="upg-primary" autoFocus disabled={stage==='opening'} onClick={()=>void checkout(true)}>{stage==='opening'?<><Loader2 className="upg-spin" size={16}/>Upgrading…</>:quoted.amount?`Upgrade and pay ${money(quoted.amount,quoted.currency)}`:`Upgrade to ${tiers[tier].name}`}</button>
       <button className="upg-link" disabled={stage==='opening'} onClick={()=>setQuote(null)}>Not now</button></>
      :signedIn?<><button className="upg-primary" disabled={stage==='opening'} onClick={()=>void checkout()}>{stage==='opening'?<><Loader2 className="upg-spin" size={16}/>{inPlace?'Checking the price…':'Opening checkout…'}</>:<>{inPlace?`Upgrade to ${tiers[tier].name}`:'Continue to checkout'} <span className="upg-primary-price">{billing==='year'?`${usd(tiers[tier].usd.year)}/year`:`${usd(perMonth(tier,billing))}/month`}</span></>}</button>
       {inPlace&&<p className="upg-note">Upgrades the plan you have, on the card it uses. You see today’s exact charge before anything is billed. One subscription, one bill.</p>}</>
      :<div className="upg-signin">
        {me?.signIn.google&&<button className="upg-primary" onClick={()=>onSignIn('google')}><GoogleMark/>Continue with Google</button>}
        {me?.signIn.github&&<button className={me.signIn.google?'upg-secondary is-wide':'upg-primary'} onClick={()=>onSignIn('github')}><GithubMark/>Continue with GitHub</button>}
        {me?.signIn.email&&<button className="upg-secondary is-wide" onClick={()=>onSignIn('email')}><Mail size={15} aria-hidden="true"/>Continue with email</button>}
        <p className="upg-note">Sign in first. Your diagram is kept and checkout opens right after.</p>
       </div>}
      {ready&&!covered&&<p className="upg-legal">By continuing you agree to the <a href="/terms" target="_blank" rel="noopener">Terms</a>, <a href="/privacy" target="_blank" rel="noopener">Privacy Policy</a> and <a href="/refund" target="_blank" rel="noopener">Refund &amp; cancellation policy</a>.</p>}
      <button className="upg-link is-quiet" onClick={onComparePlans}>Compare all plans</button>
     </>}
    </section>
   </div>}
  </DialogContent>
 </Dialog>;
}
