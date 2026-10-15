/** fetch for the endpoints that ask for a Turnstile check now and then (AI drawing on the free plan, GitHub import;
 *  humanCheck in lib/commerce/runtime.ts). When the server answers 403 challenge_required, the check runs, unseen
 *  unless Cloudflare wants a click, and the request is sent once more with its token. Every other answer comes back
 *  exactly as the server sent it, so callers read it as they read a plain fetch. Browser only. */
type Turnstile={render:(el:HTMLElement,options:Record<string,unknown>)=>string;remove:(id:string)=>void};
const turnstile=()=>(window as unknown as {turnstile?:Turnstile}).turnstile;

export async function humanFetch(url:string,init:RequestInit&{headers?:Record<string,string>},action:string){
 const first=await fetch(url,init);
 if(first.status!==403||!first.headers.get('content-type')?.includes('application/json'))return first;
 const body=await first.clone().json().catch(()=>null) as {code?:string}|null;
 if(body?.code!=='challenge_required')return first;
 const token=await humanToken(action,init.signal);
 // A caller that gave up while the check ran (a closed tab, a cancelled draw) is answered as fetch would answer it.
 init.signal?.throwIfAborted();
 // Turnstile's script would not load, so the server's "complete the check" would be no help: say what will be.
 if(token===null)return Response.json({error:'The quick security check could not load. Allow challenges.cloudflare.com in your content blocker, or try another network.',code:'challenge_required'},{status:403});
 return token?fetch(url,{...init,headers:{...init.headers,'X-Turnstile-Token':token}}):first;
}

/** One Turnstile token for `action`; '' if the check was not completed within two minutes or before the caller gave
 *  up, and null if Turnstile's script would not load at all (a content blocker, a network that drops it). */
async function humanToken(action:string,signal?:AbortSignal|null):Promise<string|null>{
 const siteKey=await fetch('/api/me',{cache:'no-store'}).then(r=>r.json() as Promise<{siteKey?:string}>).then(me=>me.siteKey||'').catch(()=>'');
 if(!siteKey||signal?.aborted)return '';
 return new Promise<string|null>(resolve=>{
  // Fixed at the foot of the page: invisible unless the check needs a click, and gone once it has answered.
  const box=document.createElement('div');box.setAttribute('style','position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483000');document.body.appendChild(box);
  let id:string|undefined,done=false,script=document.querySelector<HTMLScriptElement>('script[data-aa-turnstile]');
  const finish=(token:string|null)=>{if(done)return;done=true;clearTimeout(timer);script?.removeEventListener('load',mount);script?.removeEventListener('error',failed);signal?.removeEventListener('abort',stop);try{if(id)turnstile()?.remove(id);}catch{}box.remove();resolve(token);};
  const timer=setTimeout(()=>finish(''),120000),stop=()=>finish('');
  // A script that failed is taken out again, so the next check loads it afresh rather than waiting on a dead tag.
  function failed(){script?.remove();finish(null);}
  signal?.addEventListener('abort',stop);
  function mount(){const t=turnstile();if(done||!t)return;try{id=t.render(box,{sitekey:siteKey,action,appearance:'interaction-only',callback:(v:string)=>finish(v),'error-callback':()=>finish(''),'expired-callback':()=>finish('')});}catch{finish('');}}
  if(turnstile())mount();else{if(!script){script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;script.dataset.aaTurnstile='true';document.head.appendChild(script);}script.addEventListener('load',mount);script.addEventListener('error',failed);}
 });
}
