'use client';
import {useEffect,useRef,useState} from 'react';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {plans,dollars,launch,type PlanId} from '@/lib/commerce/offer';
const until=(ms:number)=>new Date(ms).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});
type Status={enabled:boolean;checkout?:boolean;hasWallet:boolean;balance:number;free?:number;remaining?:number;expires?:number|null;backedUp?:boolean;siteKey:string};
type Turnstile={render:(el:HTMLElement,options:Record<string,unknown>)=>string;remove:(id:string)=>void};
declare global{interface Window{turnstile?:Turnstile;}}
export function CreditWallet({open,onOpenChange,onBalance}:{open:boolean;onOpenChange:(value:boolean)=>void;onBalance:(value:number,free:number)=>void}){
 const [status,setStatus]=useState<Status|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[recovery,setRecovery]=useState(''),[restore,setRestore]=useState(''),[token,setToken]=useState(''),[challengeVersion,setChallengeVersion]=useState(0),[checkout,setCheckout]=useState('');const widget=useRef<HTMLDivElement>(null);
 async function refresh(){setError('');try{const r=await fetch('/api/wallet');const data=await r.json() as Status & {error?:string};if(!r.ok)throw new Error(data.error);setStatus(data);onBalance(data.balance,data.free||0);}catch(e){setError(e instanceof Error?e.message:'Could not load wallet.');}}
 useEffect(()=>{if(open)void refresh();},[open]);
 useEffect(()=>{
  if(!open||!status?.siteKey||!widget.current)return;
  let stopped=false,id:string|undefined;const element=widget.current;
  function mount(){if(!stopped&&window.turnstile)id=window.turnstile.render(element,{sitekey:status!.siteKey,action:'wallet',callback:(value:string)=>setToken(value),'expired-callback':()=>setToken(''),'error-callback':()=>setToken('')});}
  let script=document.querySelector<HTMLScriptElement>('script[data-aa-turnstile]');
  if(window.turnstile)mount();else{if(!script){script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;script.dataset.aaTurnstile='true';document.head.appendChild(script);}script.addEventListener('load',mount);}
  return()=>{stopped=true;if(id&&window.turnstile)window.turnstile.remove(id);script?.removeEventListener('load',mount);setToken('');};
 },[open,status?.siteKey,status?.hasWallet,challengeVersion]);
 async function action(kind:'create'|'restore'|'backup'|'lock'){
  setBusy(true);setError('');try{const r=await fetch('/api/wallet',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:kind,token,recovery:restore.trim()})});const data=await r.json() as {error?:string;recovery?:string};if(!r.ok)throw new Error(data.error);if(kind==='lock'){setRecovery('');setCheckout('');}if(data.recovery){setRecovery(data.recovery);setRestore('');setCheckout('');}await refresh();}catch(e){setError(e instanceof Error?e.message:'Could not update wallet.');}finally{setBusy(false);if(kind!=='backup'){setToken('');setChallengeVersion(v=>v+1);}}
 }
 async function buy(plan:PlanId){setBusy(true);setError('');setCheckout('');try{const r=await fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({plan})});const data=await r.json() as {error?:string;url:string};if(!r.ok)throw new Error(data.error);setCheckout(data.url);}catch(e){setError(e instanceof Error?e.message:'Could not open checkout.');}finally{setBusy(false);}}
 function saveCode(){const url=URL.createObjectURL(new Blob([`Archie & Anie wallet recovery code\n\n${recovery}\n\nKeep this private, like a password. It controls your credits. Restore it only on the official Archie & Anie site. Restoring rotates this code and signs out the previous browser session. Each pack of credits is good for the number of days it was bought with.\n`],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download='archie-anie-wallet-recovery.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="wallet-dialog"><DialogHeader><DialogTitle>Your credit wallet</DialogTitle><DialogDescription>No signup. Pay once. Use your credits whenever you need them.</DialogDescription></DialogHeader>
 {error&&<p className="error" role="alert">{error}</p>}
 {!status?<p>Loading wallet…</p>:!status.enabled?<><p>The studio is not open yet.</p><p>For now, explore the free Deno, Tauri, rust-analyzer, Lettuce, Prometheus, and Dify examples.</p><Button onClick={()=>onOpenChange(false)}>Back to the examples</Button></>:<>
 <div ref={widget}/>{status.hasWallet?<><strong className="wallet-balance">{status.free?'1 free diagram':`${status.balance} credits`} <small>{status.free?`${(status.remaining??0).toLocaleString()} of ${launch.total.toLocaleString()} left in the launch pool`:status.expires?`Use by ${until(status.expires)}`:'Packs open after launch week'}</small></strong><Button variant="outline" disabled={busy} onClick={refresh}>Refresh balance after payment</Button><Button variant="ghost" disabled={busy||!status.backedUp} onClick={()=>action('lock')}>Lock wallet on this browser</Button></>:<><p>Create a wallet and save its private recovery code. There’s no email signup or password form.</p><Button disabled={busy||!token} onClick={()=>action('create')}>Create my wallet</Button></>}
 {recovery&&<div className="wallet-recovery"><strong>Save your new recovery code</strong><p>It’s shown only in this session. Anyone with it can access your credits. We cannot recover a lost code using a name or receipt alone.</p><code>{recovery}</code><Button variant="outline" onClick={saveCode}>Download recovery code</Button><Button disabled={busy||status.backedUp} onClick={()=>action('backup')}>{status.backedUp?'Recovery code saved':'I have saved my code safely'}</Button></div>}
 {status.hasWallet&&!status.backedUp&&!recovery&&<p>Restore your wallet below to issue a new recovery code before buying more credits.</p>}
 {status.checkout?<div className="wallet-plans">{Object.entries(plans).map(([id,p])=><Button key={id} variant="outline" disabled={busy||!status.hasWallet||!status.backedUp} onClick={()=>buy(id as PlanId)}>{p.name} · {p.credits} credits · {p.days} days <strong>{dollars(p.cents)}</strong></Button>)}</div>:<p className="wallet-soon">Credit packs open after launch week. Until then every wallet gets one diagram free — and if you like what comes out, post it and tag <a href={launch.url} target="_blank" rel="noreferrer">@{launch.handle}</a>.</p>}
 {checkout&&<div className="wallet-checkout"><a className="launch-button" href={checkout} target="_blank" rel="noopener noreferrer">Open secure Dodo checkout ↗</a><p>Checkout opens in a separate tab so your document stays here. Return and refresh your balance. A checkout return page alone never grants credits.</p></div>}
 <details className="wallet-restore"><summary>Restore credits on this browser</summary><p>Restoring signs out the previous session and replaces your recovery code. Save the new code afterward.</p><Input aria-label="Private recovery code" type="password" autoComplete="off" value={restore} onChange={e=>setRestore(e.target.value)} placeholder="Paste your private recovery code"/><Button variant="outline" disabled={busy||!token||!restore.trim()} onClick={()=>action('restore')}>Restore wallet</Button></details>
 <p className="fine-print">One diagram per successful generation. All three downloads included. Edits and re-exports are free. Keep this page open until generation finishes.</p>
 </>}
 </DialogContent></Dialog>;
}
