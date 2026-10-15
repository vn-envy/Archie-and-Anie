'use client';
import {GoogleMark} from '@/components/ui/google-mark';
import {useEffect,useRef,useState} from 'react';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {tiers,rank,type Interval,type TierId} from '@/lib/commerce/offer';
import {CoffeeMenu} from './coffee-menu';

export type Me={enabled:boolean;checkout:boolean;signIn:{google?:boolean;github:boolean;email:boolean};siteKey:string;contact:string;signedIn:boolean;
 account?:{name:string;email:string|null;github:boolean;bonus:boolean}|null;plan:TierId;interval?:string|null;renews?:number|null;billing?:boolean;planStatus?:string|null;paymentIssue?:string|null;held?:boolean;
 entitlements:{edit:boolean;badge:boolean;repos:number;credits:number};balance:number;expires:number|null;launch:{remaining:number;credits:number}};
type Turnstile={render:(el:HTMLElement,options:Record<string,unknown>)=>string;remove:(id:string)=>void};
declare global{interface Window{turnstile?:Turnstile;}}
const day=(ms:number)=>new Date(ms).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});
const post=async(url:string,body:unknown)=>{const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await r.json() as {error?:string;url?:string;changed?:{tier:TierId};status?:string|null;plan?:TierId};if(!r.ok)throw new Error(data.error||'Something went wrong. Please try again.');return data;};

/** Sign in, see your plan and credits, and choose a cup. Replaces the anonymous wallet and its
 *  recovery code: credits now belong to an account (GitHub or a one-time email link). */
export function AccountDialog({open,onOpenChange,onMe,reason,quietArrival=false}:{quietArrival?:boolean;open:boolean;onOpenChange:(v:boolean)=>void;onMe:(me:Me)=>void;reason?:'credits'|'edit'|null}){
 const [me,setMe]=useState<Me|null>(null),[error,setError]=useState(''),[note,setNote]=useState(''),[busy,setBusy]=useState(false),[email,setEmail]=useState(''),[token,setToken]=useState(''),[checkout,setCheckout]=useState(''),[upgrade,setUpgrade]=useState<{tier:TierId;interval:Interval}|null>(null);
 const widget=useRef<HTMLDivElement>(null);
 async function refresh(){try{const r=await fetch('/api/me');const data=await r.json() as Me&{error?:string};if(!r.ok)throw new Error(data.error);setMe(data);onMe(data);}catch(e){setError(e instanceof Error?e.message:'Could not load your account.');}}
 // Deferred a tick so the effect itself never sets state synchronously.
 useEffect(()=>{const t=setTimeout(()=>{if(open)setError('');void refresh();},0);return()=>clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- refresh reads nothing from render scope that should retrigger this
 },[open]);
 // The checkout return. Dodo appends subscription_id and status, but the status is only a hint: the
 // server re-reads the subscription from Dodo (and recovers a missed webhook) before anything is said.
 async function settle(subscription:string|null,hint:string|null){
  const d=await post('/api/billing/sync',subscription&&/^[A-Za-z0-9_-]{1,120}$/.test(subscription)?{subscription_id:subscription}:{}).catch(()=>null);
  const status=d?.status??hint,paid=d?.plan&&d.plan!=='espresso'?tiers[d.plan].name:null;
  setNote(status==='active'||(!status&&paid)?(paid?`Payment received. Welcome to ${paid}.`:'Payment received. Your plan appears here as soon as Dodo confirms it.')
   :status==='pending'||status==='processing'?'Your payment is processing. Some banks take up to two days; your plan appears here as soon as Dodo confirms it.'
   :status==='failed'?'The payment did not go through, so you were not charged. Try again, or use another card.'
   :status==='on_hold'||status==='past_due'?'Your payment needs attention. Update your card from Billing to keep your plan.'
   :'Your plan appears here as soon as Dodo confirms the payment.');
  await refresh();
 }
 // Arriving from an email link or a GitHub/checkout return. An older return URL put Dodo's parameters after #studio.
 useEffect(()=>{const t=setTimeout(()=>{const q=new URLSearchParams([...new URLSearchParams(location.search),...new URLSearchParams(location.hash.replace(/^#[^?&]*[?&]?/,''))]),link=q.get('signin'),back=q.get('signed_in'),failed=q.get('signin_error'),billing=q.get('billing');
  if(!link&&!back&&!failed&&!billing)return;
  history.replaceState(null,'',location.pathname+(billing?'':location.hash.replace(/[?&].*$/,'')));
  if(link&&/^[a-f0-9]{64}$/.test(link))void post('/api/auth/email',{action:'verify',token:link}).then(d=>{setNote((d as {created?:boolean}).created?'Welcome! Your account is ready.':'Signed in.');onOpenChange(true);return refresh();}).catch(e=>{setError(e.message);onOpenChange(true);});
  if(back){setNote(back==='new'?'Welcome! Your account is ready.':'Signed in.');if(quietArrival)void refresh();else onOpenChange(true);}
  if(failed){setError('Sign-in did not complete. Please try again.');onOpenChange(true);}
  if(billing){setNote('Checking your payment with Dodo…');onOpenChange(true);window.location.hash='studio';void settle(q.get('subscription_id'),q.get('status'));}

 },0);return()=>clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, on arrival
 },[]);
 useEffect(()=>{
  if(!open||!me?.siteKey||me.signedIn||!me.signIn.email||!widget.current)return;
  let stopped=false,id:string|undefined;const element=widget.current;
  function mount(){if(!stopped&&window.turnstile)id=window.turnstile.render(element,{sitekey:me!.siteKey,action:'signin',callback:(v:string)=>setToken(v),'expired-callback':()=>setToken(''),'error-callback':()=>setToken('')});}
  let script=document.querySelector<HTMLScriptElement>('script[data-aa-turnstile]');
  if(window.turnstile)mount();else{if(!script){script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;script.dataset.aaTurnstile='true';document.head.appendChild(script);}script.addEventListener('load',mount);}
  return()=>{stopped=true;if(id&&window.turnstile)window.turnstile.remove(id);script?.removeEventListener('load',mount);setToken('');};
 // eslint-disable-next-line react-hooks/exhaustive-deps -- re-render the widget only when these change
 },[open,me?.siteKey,me?.signedIn,me?.signIn.email]);
 async function sendLink(){setBusy(true);setError('');try{await post('/api/auth/email',{action:'send',email,token});setNote(`Check ${email} for your sign-in link. It works once, for 15 minutes.`);}catch(e){setError((e as Error).message);}finally{setBusy(false);setToken('');}}
 async function choose(tier:TierId,interval:Interval,confirmed=false){
  setError('');setCheckout('');
  if(tier==='espresso'){if(!me?.signedIn)setNote('Sign in above to start with Espresso.');else onOpenChange(false);return;}
  if(!me?.signedIn){setNote(`Sign in first, then choose ${tiers[tier].name}.`);return;}
  // An active plan moves up in place, charged to the saved card, so it asks first.
  if(!confirmed&&me.planStatus==='active'&&rank(tier)>rank(me.plan)){setUpgrade({tier,interval});return;}
  setUpgrade(null);setBusy(true);try{const d=await post('/api/subscribe',{tier,interval});
   if(d.changed){await refresh();setNote(d.changed.tier===tier?`Welcome to ${tiers[tier].name}.`:`Upgrading to ${tiers[tier].name}. It shows here as soon as Dodo confirms the payment.`);}else setCheckout(d.url||'');
  }catch(e){setError((e as Error).message);}finally{setBusy(false);}
 }
 // Open the tab inside the click so popup blockers (Safari, iOS) allow it, then point it at the portal.
 async function billing(){const tab=window.open('about:blank','_blank');setBusy(true);setError('');try{const d=await post('/api/billing',{});if(!d.url)throw new Error('Billing could not open. Please try again.');if(tab&&!tab.closed){tab.opener=null;tab.location.href=d.url;}else location.assign(d.url);}catch(e){tab?.close();setError((e as Error).message);}finally{setBusy(false);}}
 async function signOut(){setBusy(true);try{await post('/api/auth/signout',{});setNote('Signed out on this browser.');await refresh();}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 const plan=me?tiers[me.plan]:tiers.espresso;
 return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="wallet-dialog account-dialog"><DialogHeader>
  <DialogTitle>{me?.signedIn?`Your ${plan.name}`:'Pick your cup'}</DialogTitle>
  <DialogDescription>{reason==='edit'?'Editing in the studio comes with Latte and Affogato.':reason==='credits'?'AI diagrams need a credit. Instant imports are always free.':me?.signedIn?'Your plan, credits and billing.':`Sign in to get ${me?.launch.remaining?`${me.launch.credits} free AI diagrams`:'started'} and keep your work.`}</DialogDescription></DialogHeader>
  {error&&<p className="error" role="alert">{error}</p>}{note&&<p className="account-note" role="status">{note}</p>}
  {!me?<p>Loading…</p>:!me.enabled?<p>The studio is opening soon. Explore the free examples in the meantime.</p>:<>
   {me.signedIn?<div className="account-summary">
    <p><strong>{me.account?.name||me.account?.email||'Signed in'}</strong>{me.account?.email&&me.account.name?<small> · {me.account.email}</small>:null}</p>
    <strong className="wallet-balance">{me.balance} AI {me.balance===1?'diagram':'diagrams'} <small>{me.expires?`left until ${day(me.expires)}`:me.plan==='espresso'?'Instant imports are unlimited':''}</small></strong>
    {me.plan!=='espresso'&&me.renews&&<p className="fine-print">{plan.name} · {me.interval==='year'?'annual':'monthly'} · renews {day(me.renews)}</p>}
    {me.paymentIssue&&<p className="error" role="alert">Your last payment did not go through. Update your card to keep your plan.</p>}
    {me.held&&<p className="account-note" role="status">AI diagrams are paused while a payment dispute is reviewed. Everything else, including Billing, still works.</p>}
    <div className="account-actions">{me.billing&&<Button variant={me.paymentIssue?'default':'outline'} disabled={busy} onClick={billing}>{me.paymentIssue?'Update payment ↗':'Manage billing ↗'}</Button>}<Button variant="ghost" disabled={busy} onClick={signOut}>Sign out</Button></div>
   </div>:<div className="account-signin">
    {me.signIn.google&&<a className="launch-button account-google" href="/api/auth/google"><GoogleMark/>Continue with Google</a>}
    {me.signIn.github&&<a className={`launch-button${me.signIn.google?' is-secondary':''}`} href="/api/auth/github">Continue with GitHub</a>}
    {me.signIn.email&&<div className="account-email"><Input type="email" autoComplete="email" aria-label="Email address" placeholder="you@company.com" value={email} onChange={e=>setEmail(e.target.value)}/><div ref={widget}/><Button disabled={busy||!token||!/.+@.+\..+/.test(email)} onClick={sendLink}>Email me a sign-in link</Button></div>}
    {!me.signIn.google&&!me.signIn.github&&!me.signIn.email&&<p>Sign-in opens shortly.</p>}
    {me.launch.remaining>0&&<p className="fine-print">{me.launch.remaining.toLocaleString()} of the first 2,000 free places left.</p>}
   </div>}
   {me.checkout?<CoffeeMenu compact current={me.signedIn?me.plan:undefined} busy={busy} onChoose={choose}/>:<p className="wallet-soon">Latte and Affogato open soon. Espresso is free today.</p>}
   {upgrade&&<div className="wallet-checkout"><p>Upgrade to {tiers[upgrade.tier].name} now? The card on your {plan.name} plan is charged today, prorated for the time left on {plan.name}.</p><div className="account-actions"><Button autoFocus disabled={busy} onClick={()=>void choose(upgrade.tier,upgrade.interval,true)}>Upgrade to {tiers[upgrade.tier].name}</Button><Button variant="ghost" disabled={busy} onClick={()=>setUpgrade(null)}>Not now</Button></div></div>}
   {checkout&&<div className="wallet-checkout"><a className="launch-button" href={checkout} target="_blank" rel="noopener noreferrer">Open secure checkout ↗</a><p>Checkout opens in a new tab, so your work stays here. Your plan appears once Dodo confirms the payment.</p></div>}
  </>}
 </DialogContent></Dialog>;
}
