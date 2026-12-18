'use client';
import {ArrowRight} from 'lucide-react';
import {GoogleMark} from '@/components/ui/google-mark';
import {useEffect,useRef,useState} from 'react';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {tiers,launch,usd,type Interval,type TierId,type PaidTier} from '@/lib/commerce/offer';
import {CoffeeMenu} from './coffee-menu';

export type Me={enabled:boolean;narration?:boolean;plans:boolean;checkout:boolean;signIn:{google?:boolean;github:boolean;email:boolean};siteKey:string;contact:string;signedIn:boolean;
 account?:{name:string;email:string|null;github:boolean;bonus:boolean}|null;plan:TierId;interval?:string|null;renews?:number|null;billing?:boolean;planStatus?:string|null;paymentIssue?:string|null;held?:boolean;
 entitlements:{edit:boolean;badge:boolean;credits:number};balance:number;expires:number|null;expiring?:number|null;launch:{remaining:number;credits:number}};
type Turnstile={render:(el:HTMLElement,options:Record<string,unknown>)=>string;remove:(id:string)=>void};
declare global{interface Window{turnstile?:Turnstile;}}
const day=(ms:number)=>new Date(ms).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});
/** When credits lapse. Grants can end on different dates (this month's free or plan credits, founding ones after
 *  90 days, carried-over ones a cycle later), so `expires` is only the soonest. "Left until" is said only when
 *  `expiring` (how many lapse then) covers the whole balance; without it, only the next date is named. */
export const expiryNote=(me:Pick<Me,'balance'|'expires'|'expiring'|'plan'>)=>!me.expires?me.plan==='espresso'?'Instant imports are unlimited':''
 :me.expiring==null?`· next expiry ${day(me.expires)}`:me.expiring>=me.balance?`left until ${day(me.expires)}`:`· ${me.expiring} ${me.expiring===1?'expires':'expire'} on ${day(me.expires)}`;
/** What an upgrade in place charges today, from Dodo's preview, in the currency the subscription bills in. */
export type Quote={from:PaidTier;tier:PaidTier;interval:Interval;amount:number;currency:string;renews:number|null};
// US dollars read as every price on the site does ("$204", not "US$204.00" beside "$216 a year"); another currency as the visitor's locale writes it.
export const money=(minor:number,currency:string)=>{if(currency==='USD')return usd(minor/100);const f=new Intl.NumberFormat(undefined,{style:'currency',currency});return f.format(minor/10**(f.resolvedOptions().maximumFractionDigits??2));};
const post=async(url:string,body:unknown)=>{const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await r.json() as {error?:string;url?:string;changed?:{tier:TierId};confirm?:Quote;status?:string|null;plan?:TierId};if(!r.ok)throw new Error(data.error||'Something went wrong. Please try again.');return data;};

/** Sign in, see your plan and credits, and choose a cup. Replaces the anonymous wallet and its
 *  recovery code: credits now belong to an account (GitHub or a one-time email link). */
export function AccountDialog({open,onOpenChange,onMe,reason,onWaitlist,quietArrival=false}:{onWaitlist:(tier:PaidTier)=>void;quietArrival?:boolean;open:boolean;onOpenChange:(v:boolean)=>void;onMe:(me:Me)=>void;reason?:'credits'|'edit'|null}){
 const [me,setMe]=useState<Me|null>(null),[error,setError]=useState(''),[note,setNote]=useState(''),[busy,setBusy]=useState(false),[email,setEmail]=useState(''),[token,setToken]=useState(''),[checkout,setCheckout]=useState(''),[portal,setPortal]=useState(''),[upgrade,setUpgrade]=useState<Quote|null>(null);
 const signin=useRef<HTMLDivElement>(null),[widget,setWidget]=useState<HTMLDivElement|null>(null);
 async function refresh(){try{const r=await fetch('/api/me');const data=await r.json() as Me&{error?:string};if(!r.ok)throw new Error(data.error);setMe(data);onMe(data);}catch(e){setError(e instanceof Error?e.message:'Could not load your account.');}}
 // Deferred a tick so the effect itself never sets state synchronously.
 useEffect(()=>{const t=setTimeout(()=>{if(open)setError('');void refresh();},0);return()=>clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- refresh reads nothing from render scope that should retrigger this
 },[open]);
 // The checkout return. Dodo appends subscription_id and status, but the status is only a hint: the
 // server re-reads the subscription from Dodo (and recovers a missed webhook) before anything is said.
 async function settle(subscription:string|null,hint:string|null){
  const d=await post('/api/billing/sync',subscription&&/^[A-Za-z0-9_-]{1,120}$/.test(subscription)?{subscription_id:subscription}:{}).catch(()=>null);
  // If Dodo could not be asked, the URL's status is not repeated as fact; the plan simply appears once confirmed.
  const status=d?d.status??hint:null,paid=d?.plan&&d.plan!=='espresso'?tiers[d.plan].name:null;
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
 // The widget's box is state, not a ref: the dialog's content mounts a render after it opens, and the box's arrival is what runs this.
 useEffect(()=>{
  if(!open||!me?.siteKey||me.signedIn||!me.signIn.email||!widget)return;
  let stopped=false,id:string|undefined;const element=widget;
  function mount(){if(!stopped&&window.turnstile)id=window.turnstile.render(element,{sitekey:me!.siteKey,action:'signin',callback:(v:string)=>setToken(v),'expired-callback':()=>setToken(''),'error-callback':()=>setToken('')});}
  let script=document.querySelector<HTMLScriptElement>('script[data-aa-turnstile]');
  if(window.turnstile)mount();else{if(!script){script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;script.dataset.aaTurnstile='true';document.head.appendChild(script);}script.addEventListener('load',mount);}
  return()=>{stopped=true;if(id&&window.turnstile)window.turnstile.remove(id);script?.removeEventListener('load',mount);setToken('');};
 // eslint-disable-next-line react-hooks/exhaustive-deps -- re-render the widget only when these change
 },[open,widget,me?.siteKey,me?.signedIn,me?.signIn.email]);
 async function sendLink(){setBusy(true);setError('');try{await post('/api/auth/email',{action:'send',email,token});setNote(`Check ${email} for your sign-in link. It works once, for 15 minutes.`);}catch(e){setError((e as Error).message);}finally{setBusy(false);setToken('');}}
 async function choose(tier:TierId,interval:Interval,confirmed=false){
  setError('');setCheckout('');
  // Instant diagrams need no account, so a signed-out Start free goes straight to the studio. Anything that does
  // need an account brings the sign-in buttons into view: on a phone they sit far above the cards.
  if(tier==='espresso'&&(me?.signedIn||reason!=='credits')){onOpenChange(false);if(!me?.signedIn)location.hash='studio';return;}
  if(!me?.signedIn){setNote(tier==='espresso'?'Sign in to start with Espresso.':`Sign in first, then choose ${tiers[tier].name}.`);requestAnimationFrame(()=>{signin.current?.scrollIntoView({behavior:'smooth',block:'center'});signin.current?.querySelector<HTMLElement>('a,button,input')?.focus({preventScroll:true});});return;}
  // A paid-up plan moves up in place on the saved card. The server answers first with Dodo's exact
  // charge, and charges only when asked again with confirm, so nothing is billed without being seen.
  setUpgrade(null);setBusy(true);try{const d=await post('/api/subscribe',{tier,interval,...confirmed?{confirm:true}:{}});
   if(d.confirm)setUpgrade(d.confirm);
   else if(d.changed){await refresh();setNote(d.changed.tier===tier?`Welcome to ${tiers[tier].name}.`:`Upgrading to ${tiers[tier].name}. It shows here as soon as Dodo confirms the payment.`);}else setCheckout(d.url||'');
  }catch(e){setError((e as Error).message);}finally{setBusy(false);}
 }
 // Open the tab inside the click so popup blockers (Safari, iOS) allow it, then point it at the portal.
 // Where no tab opens (a blocker, an in-app browser) a link is shown instead: this tab keeps the canvas.
 async function billing(){const tab=window.open('about:blank','_blank');setBusy(true);setError('');setPortal('');try{const d=await post('/api/billing',{});if(!d.url)throw new Error('Billing could not open. Please try again.');if(tab&&!tab.closed){tab.opener=null;tab.location.href=d.url;}else setPortal(d.url);}catch(e){tab?.close();setError((e as Error).message);}finally{setBusy(false);}}
 // Signing out also clears the studio tabs kept in this browser (lib/studio/drafts.ts), for the next person on a shared computer.
 async function signOut(){setBusy(true);try{await post('/api/auth/signout',{});await (await import('@/lib/studio/drafts')).clearDrafts();setNote('Signed out on this browser. Diagrams kept here were cleared.');await refresh();}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 const plan=me?tiers[me.plan]:tiers.espresso;
 const canSignIn=me?.enabled&&Object.values(me.signIn).some(Boolean);
 return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="wallet-dialog account-dialog"><DialogHeader>
  <DialogTitle>{!me?.enabled?'Free studio':me.signedIn?`Your ${plan.name}`:'Pick your cup'}</DialogTitle>
  <DialogDescription>{!me?.enabled?'Import Mermaid or a supported config, edit captions and download videos without an account.':reason==='edit'?'Editing in the studio comes with Latte and Affogato.':reason==='credits'?'AI diagrams need a credit. Instant imports are always free.':me.signedIn?'Your plan, credits and billing.':!canSignIn?'Instant imports are free without an account.':`Sign in to get ${tiers.espresso.credits} AI diagrams a month${me?.launch.remaining?`, plus ${me.launch.credits} founding credits,`:''} and keep your work.`}</DialogDescription></DialogHeader>
  {error&&<p className="error" role="alert">{error}</p>}{note&&<p className="account-note" role="status">{note}</p>}
  {!me?<p>Loading…</p>:!me.enabled?<p>AI drawing is unavailable right now. Try a Mermaid flowchart or open a built-in example.</p>:<>
   {me.signedIn?<div className="account-summary">
    <p><strong>{me.account?.name||me.account?.email||'Signed in'}</strong>{me.account?.email&&me.account.name?<small> · {me.account.email}</small>:null}</p>
    <strong className="wallet-balance">{me.balance} AI {me.balance===1?'diagram':'diagrams'} <small>{expiryNote(me)}</small></strong>
    {me.plan!=='espresso'&&me.renews&&<p className="fine-print">{plan.name} · {me.interval==='year'?'annual':'monthly'} · renews {day(me.renews)}</p>}
    {me.paymentIssue&&<p className="error" role="alert">Your last payment did not go through. Update your card to keep your plan.</p>}
    {me.held&&<p className="account-note" role="status">AI diagrams are paused while a payment dispute is reviewed. Everything else, including Billing, still works.</p>}
    <div className="account-actions">{me.billing&&<Button variant={me.paymentIssue?'default':'outline'} disabled={busy} onClick={billing}>{me.paymentIssue?'Update payment ↗':'Manage billing ↗'}</Button>}<Button variant="ghost" disabled={busy} onClick={signOut}>Sign out</Button></div>
    {portal&&<p className="fine-print"><a href={portal} target="_blank" rel="noopener noreferrer">Open Billing in a new tab ↗</a></p>}
   </div>:<div className="account-signin" ref={signin}>
    {me.signIn.google&&<a className="launch-button account-google" href="/api/auth/google"><GoogleMark/>Continue with Google</a>}
    {me.signIn.github&&<a className={`launch-button${me.signIn.google?' is-secondary':''}`} href="/api/auth/github">Continue with GitHub</a>}
    {me.signIn.email&&<div className="account-email"><Input type="email" autoComplete="email" aria-label="Email address" placeholder="you@company.com" value={email} onChange={e=>setEmail(e.target.value)}/><div ref={setWidget}/><Button disabled={busy||!token||!/.+@.+\..+/.test(email)} onClick={sendLink}>Email me a sign-in link</Button></div>}
    {!me.signIn.google&&!me.signIn.github&&!me.signIn.email&&<p>Sign-in opens shortly.</p>}
    {canSignIn&&me.launch.remaining>0&&<p className="fine-print">{me.launch.remaining.toLocaleString()} of the first {launch.accounts.toLocaleString()} founding places left.</p>}
    {canSignIn&&<p className="fine-print">By signing in you agree to the <a href="/terms" target="_blank" rel="noopener">Terms</a> and <a href="/privacy" target="_blank" rel="noopener">Privacy Policy</a>.</p>}
   </div>}
   {me.checkout?(me.signedIn||canSignIn)&&<CoffeeMenu narration={me.narration} compact current={me.signedIn?me.plan:undefined} busy={busy} founding={!me.signedIn&&me.launch.remaining>0} onChoose={choose}/>:<div className="wallet-soon">
    <p>{me.plan==='espresso'?'Latte and Affogato are coming soon. Keep drawing for free with Espresso.':'Your plan and credits continue as usual.'}</p>
    {me.plan!=='affogato'&&!me.held&&<button type="button" className="wallet-waitlist" onClick={()=>onWaitlist(me.plan==='latte'?'affogato':'latte')}>Join the waitlist <ArrowRight size={15} aria-hidden="true"/></button>}
   </div>}
   {upgrade&&<div className="wallet-checkout"><p>Upgrade to {tiers[upgrade.tier].name} ({upgrade.interval==='year'?'annual':'monthly'}) now? {upgrade.amount?`${money(upgrade.amount,upgrade.currency)} is charged today to the card on your ${tiers[upgrade.from].name} plan`:`Nothing is charged today; the credit left on your ${tiers[upgrade.from].name} plan covers it`}{upgrade.renews?`, and it renews on ${day(upgrade.renews)}`:''}.</p><div className="account-actions"><Button autoFocus disabled={busy} onClick={()=>void choose(upgrade.tier,upgrade.interval,true)}>{upgrade.amount?`Upgrade and pay ${money(upgrade.amount,upgrade.currency)}`:`Upgrade to ${tiers[upgrade.tier].name}`}</Button><Button variant="ghost" disabled={busy} onClick={()=>setUpgrade(null)}>Not now</Button></div></div>}
   {checkout&&<div className="wallet-checkout"><a className="launch-button" href={checkout} target="_blank" rel="noopener noreferrer">Open secure checkout ↗</a><p>Checkout opens in a new tab, so your work stays here. Your plan appears once Dodo confirms the payment.</p></div>}
   {me.checkout&&<p className="fine-print">Paying means you agree to the <a href="/terms" target="_blank" rel="noopener">Terms</a> and the <a href="/refund" target="_blank" rel="noopener">Refund &amp; cancellation policy</a>. Dodo Payments is our merchant of record.</p>}
  </>}
 </DialogContent></Dialog>;
}
