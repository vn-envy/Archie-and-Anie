'use client';
import {GoogleMark} from '@/components/ui/google-mark';
import {useEffect,useRef,useState} from 'react';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {tiers,type Interval,type TierId} from '@/lib/commerce/offer';
import {CoffeeMenu} from './coffee-menu';

export type Me={enabled:boolean;checkout:boolean;signIn:{google?:boolean;github:boolean;email:boolean};siteKey:string;contact:string;signedIn:boolean;
 account?:{name:string;email:string|null;github:boolean;bonus:boolean}|null;plan:TierId;interval?:string|null;renews?:number|null;billing?:boolean;
 entitlements:{edit:boolean;badge:boolean;repos:number;credits:number};balance:number;expires:number|null;launch:{remaining:number;credits:number}};
type Turnstile={render:(el:HTMLElement,options:Record<string,unknown>)=>string;remove:(id:string)=>void};
declare global{interface Window{turnstile?:Turnstile;}}
const day=(ms:number)=>new Date(ms).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});
const post=async(url:string,body:unknown)=>{const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await r.json() as {error?:string;url?:string};if(!r.ok)throw new Error(data.error||'Something went wrong. Please try again.');return data;};

/** Sign in, see your plan and credits, and choose a cup. Replaces the anonymous wallet and its
 *  recovery code: credits now belong to an account (GitHub or a one-time email link). */
export function AccountDialog({open,onOpenChange,onMe,reason,quietArrival=false}:{quietArrival?:boolean;open:boolean;onOpenChange:(v:boolean)=>void;onMe:(me:Me)=>void;reason?:'credits'|'edit'|null}){
 const [me,setMe]=useState<Me|null>(null),[error,setError]=useState(''),[note,setNote]=useState(''),[busy,setBusy]=useState(false),[email,setEmail]=useState(''),[token,setToken]=useState(''),[checkout,setCheckout]=useState('');
 const widget=useRef<HTMLDivElement>(null),signin=useRef<HTMLDivElement>(null);
 async function refresh(){try{const r=await fetch('/api/me');const data=await r.json() as Me&{error?:string};if(!r.ok)throw new Error(data.error);setMe(data);onMe(data);}catch(e){setError(e instanceof Error?e.message:'Could not load your account.');}}
 // Deferred a tick so the effect itself never sets state synchronously.
 useEffect(()=>{const t=setTimeout(()=>{if(open)setError('');void refresh();},0);return()=>clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- refresh reads nothing from render scope that should retrigger this
 },[open]);
 // Arriving from an email link or a GitHub/checkout return.
 useEffect(()=>{const t=setTimeout(()=>{const q=new URLSearchParams(location.search),link=q.get('signin'),back=q.get('signed_in'),failed=q.get('signin_error'),billing=q.get('billing');
  if(!link&&!back&&!failed&&!billing)return;
  history.replaceState(null,'',location.pathname+location.hash);
  if(link&&/^[a-f0-9]{64}$/.test(link))void post('/api/auth/email',{action:'verify',token:link}).then(d=>{setNote((d as {created?:boolean}).created?'Welcome! Your account is ready.':'Signed in.');onOpenChange(true);return refresh();}).catch(e=>{setError(e.message);onOpenChange(true);});
  if(back){setNote(back==='new'?'Welcome! Your account is ready.':'Signed in.');if(quietArrival)void refresh();else onOpenChange(true);}
  if(failed){setError('Sign-in did not complete. Please try again.');onOpenChange(true);}
  if(billing){setNote('Payment received. Your plan appears here as soon as Dodo confirms it.');onOpenChange(true);setTimeout(()=>void refresh(),4000);}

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
 async function choose(tier:TierId,interval:Interval){
  setError('');setCheckout('');
  // Instant diagrams need no account, so a signed-out Start free goes straight to the studio. Anything that does
  // need an account brings the sign-in buttons into view: on a phone they sit far above the cards.
  if(tier==='espresso'&&(me?.signedIn||reason!=='credits')){onOpenChange(false);if(!me?.signedIn)location.hash='studio';return;}
  if(!me?.signedIn){setNote(tier==='espresso'?'Sign in to start with Espresso.':`Sign in first, then choose ${tiers[tier].name}.`);requestAnimationFrame(()=>{signin.current?.scrollIntoView({behavior:'smooth',block:'center'});signin.current?.querySelector<HTMLElement>('a,button,input')?.focus({preventScroll:true});});return;}
  setBusy(true);try{const d=await post('/api/subscribe',{tier,interval});setCheckout(d.url||'');}catch(e){setError((e as Error).message);}finally{setBusy(false);}
 }
 async function billing(){setBusy(true);setError('');try{const d=await post('/api/billing',{});if(d.url)window.open(d.url,'_blank','noopener');}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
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
    <div className="account-actions">{me.billing&&<Button variant="outline" disabled={busy} onClick={billing}>Manage billing ↗</Button>}<Button variant="ghost" disabled={busy} onClick={signOut}>Sign out</Button></div>
   </div>:<div className="account-signin" ref={signin}>
    {me.signIn.google&&<a className="launch-button account-google" href="/api/auth/google"><GoogleMark/>Continue with Google</a>}
    {me.signIn.github&&<a className={`launch-button${me.signIn.google?' is-secondary':''}`} href="/api/auth/github">Continue with GitHub</a>}
    {me.signIn.email&&<div className="account-email"><Input type="email" autoComplete="email" aria-label="Email address" placeholder="you@company.com" value={email} onChange={e=>setEmail(e.target.value)}/><div ref={widget}/><Button disabled={busy||!token||!/.+@.+\..+/.test(email)} onClick={sendLink}>Email me a sign-in link</Button></div>}
    {!me.signIn.google&&!me.signIn.github&&!me.signIn.email&&<p>Sign-in opens shortly.</p>}
    {me.launch.remaining>0&&<p className="fine-print">{me.launch.remaining.toLocaleString()} of the first 2,000 free places left.</p>}
    <p className="fine-print">By signing in you agree to the <a href="/terms" target="_blank" rel="noopener">Terms</a> and <a href="/privacy" target="_blank" rel="noopener">Privacy Policy</a>.</p>
   </div>}
   {me.checkout?<CoffeeMenu compact current={me.signedIn?me.plan:undefined} busy={busy} onChoose={choose}/>:<p className="wallet-soon">Latte and Affogato open soon. Espresso is free today.</p>}
   {checkout&&<div className="wallet-checkout"><a className="launch-button" href={checkout} target="_blank" rel="noopener noreferrer">Open secure checkout ↗</a><p>Checkout opens in a new tab, so your work stays here. Your plan appears once Dodo confirms the payment.</p></div>}
   {me.checkout&&<p className="fine-print">Paying means you agree to the <a href="/terms" target="_blank" rel="noopener">Terms</a> and the <a href="/refund" target="_blank" rel="noopener">Refund &amp; cancellation policy</a>. Dodo Payments is our merchant of record.</p>}
  </>}
 </DialogContent></Dialog>;
}
