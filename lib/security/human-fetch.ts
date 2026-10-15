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
 const token=await humanToken(action);
 return token?fetch(url,{...init,headers:{...init.headers,'X-Turnstile-Token':token}}):first;
}

/** One Turnstile token for `action`, or '' if the check could not be completed within two minutes. */
async function humanToken(action:string):Promise<string>{
 const siteKey=await fetch('/api/me',{cache:'no-store'}).then(r=>r.json() as Promise<{siteKey?:string}>).then(me=>me.siteKey||'').catch(()=>'');
 if(!siteKey)return '';
 return new Promise<string>(resolve=>{
  // Fixed at the foot of the page: invisible unless the check needs a click, and gone once it has answered.
  const box=document.createElement('div');box.setAttribute('style','position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483000');document.body.appendChild(box);
  let id:string|undefined,done=false,script=document.querySelector<HTMLScriptElement>('script[data-aa-turnstile]');
  const finish=(token:string)=>{if(done)return;done=true;clearTimeout(timer);script?.removeEventListener('load',mount);try{if(id)turnstile()?.remove(id);}catch{}box.remove();resolve(token);};
  const timer=setTimeout(()=>finish(''),120000);
  function mount(){const t=turnstile();if(done||!t)return;try{id=t.render(box,{sitekey:siteKey,action,appearance:'interaction-only',callback:(v:string)=>finish(v),'error-callback':()=>finish(''),'expired-callback':()=>finish('')});}catch{finish('');}}
  if(turnstile())mount();else{if(!script){script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;script.dataset.aaTurnstile='true';document.head.appendChild(script);}script.addEventListener('load',mount);}
 });
}
