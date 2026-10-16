import {rateLimit,networkOf} from '../security/limits.ts';
export {rateLimit} from '../security/limits.ts';
import {env} from 'cloudflare:workers';
import {HttpError,hash} from '../security/http.ts';
import {dodoConfig,selling} from './subscriptions.ts';
export const setting=(name:string)=>{const value=Reflect.get(env,name);return typeof value==='string'?value:process.env[name]||'';};
/** Whether the Worker has a setting at all, an empty one included: selling() tells a blank CHECKOUT_ENABLED from none. */
export const present=(name:string)=>typeof Reflect.get(env,name)==='string'||Object.hasOwn(process.env,name);
export function database(){if(!env.DB)throw new HttpError(503,'Credit wallets are not connected yet. You can still explore the free examples.');return env.DB;}
/** The studio runs on the launch offer alone, so generating no longer waits on checkout. */
// Generation runs on GPT-6 Luna. TypeSafe verification is used when its key is set, never required.
export const canGenerate=()=>!!(env.DB&&setting('OPENAI_API_KEY')&&setting('SITE_ORIGIN')&&setting('TURNSTILE_SECRET_KEY')&&setting('TURNSTILE_SITE_KEY')&&setting('RATE_LIMIT_SECRET'));
/** Plans are in force (each plan's credits, tabs, editing and Turnstile) with everything above, Dodo and all four
 *  Latte/Affogato products, once PAYMENTS_ENABLED or CHECKOUT_ENABLED is 'true'. PAYMENTS_ENABLED=false alone opens the
 *  whole studio to everyone, as before launch; pausing sales with CHECKOUT_ENABLED=false leaves every plan as it is. */
export const ready=()=>!!(canGenerate()&&(setting('PAYMENTS_ENABLED')==='true'||selling(setting,present))&&dodoConfig(setting));
/** Plans in force and on sale: what the menu and the upgrade prompts offer. */
export const onSale=()=>ready()&&selling(setting,present);
/** New purchases and upgrades: off while sales are paused (CHECKOUT_ENABLED, or the older PAYMENTS_ENABLED). With plans
 *  in force the refusal says what the menu says, so a tab opened before the pause shows the pause, not "not on sale yet". */
export const dodo=()=>{const c=dodoConfig(setting);if(!c||!selling(setting,present))throw new HttpError(503,ready()?'New plans and upgrades are paused for now. Every plan and its credits carry on as usual.':'Plans are not on sale yet.');return c;};
/** Webhooks, recovery and the billing portal: on whenever Dodo is configured, so pausing sales never
 *  strands an existing subscriber's renewal, cancellation or card update. */
export const dodoBilling=()=>{const c=dodoConfig(setting);if(!c)throw new HttpError(503,'Billing is not connected yet.');return c;};
export const dodoSettings=()=>dodoConfig(setting);
/** Sign-in methods switch on independently: GitHub OAuth, and email links through Resend. */
export const signInMethods=()=>({google:!!(setting('GOOGLE_CLIENT_ID')&&setting('GOOGLE_CLIENT_SECRET')),github:!!(setting('GITHUB_CLIENT_ID')&&setting('GITHUB_CLIENT_SECRET')),email:!!(setting('RESEND_API_KEY')&&setting('EMAIL_FROM'))});
export async function ipLimit(request:Request,action:string,max:number,seconds=600){
 const secret=setting('RATE_LIMIT_SECRET');if(!secret)throw new HttpError(503,'Abuse protection is not configured yet.');
 // CF-Connecting-IP is set by Cloudflare. Never use client-supplied forwarded headers.
 const ip=networkOf(request.headers.get('cf-connecting-ip')||'local');const day=Math.floor(Date.now()/86400000);
 await rateLimit(database(),`${action}:${await hash(`${secret}:${day}:${ip}`)}`,max,seconds);
}
export async function challenge(request:Request,token:unknown,action:string){
 if(typeof token!=='string'||token.length>2048||!token)throw new HttpError(403,'Complete the security check and try again.','challenge_required');
 const secret=setting('TURNSTILE_SECRET_KEY');if(!secret)throw new HttpError(503,'Security verification is not configured yet.');
 // Siteverify not answering (no connection, a timeout, a 5xx page) is marked, so humanCheck can tell it from a failed check.
 const unreachable=(cause:unknown)=>Object.assign(new Error('Security verification could not be reached.'),{unreachable:true,cause});
 const response=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({secret,response:token,remoteip:request.headers.get('cf-connecting-ip')||undefined}),signal:AbortSignal.timeout(10000)}).catch(e=>{throw unreachable(e);});
 if(response.status>=500)throw unreachable(response.status);
 const result=await response.json() as {success?:boolean;hostname?:string;action?:string};
 if(!result.success||result.hostname!==new URL(setting('SITE_ORIGIN')).hostname||result.action!==action)throw new HttpError(403,'Security check expired or failed. Please try again.','challenge_required');
}
/** Turnstile on the costly endpoints (AI drawing on the free plan, GitHub import) whenever its secret is set and
 *  HUMAN_CHECK is not 'off' (the switch for a studio that cannot run the widget; generation still needs the key). A passed
 *  check is remembered for `subject` (a wallet, or else the hashed address) for HUMAN_TTL seconds, so a person meets it
 *  a couple of times a day at most. With no token the answer is 403 challenge_required, which human-fetch.ts meets by
 *  running the widget and sending the request once more with X-Turnstile-Token. Every failure refuses before anything
 *  is reserved, siteverify not answering included (logged as turnstile_unavailable, with the same 403 so the studio
 *  offers the check again): an unverified token never draws. */
export const HUMAN_TTL=43200;
export async function humanCheck(request:Request,action:string,subject?:string){
 if(!setting('TURNSTILE_SECRET_KEY')||setting('HUMAN_CHECK')==='off')return;
 const db=database(),now=Math.floor(Date.now()/1000);
 subject??=await hash(`${setting('RATE_LIMIT_SECRET')}:${Math.floor(now/86400)}:${request.headers.get('cf-connecting-ip')||'local'}`);
 const key=`human:${action}:${subject}`;
 if(await db.prepare('SELECT 1 FROM limits WHERE key=? AND expires>?').bind(key,now).first())return;
 const token=request.headers.get('x-turnstile-token');
 if(!token)throw new HttpError(403,'Complete the quick security check to continue.','challenge_required');
 try{await challenge(request,token,action);}
 catch(e){const {unreachable,cause}=(e??{}) as {unreachable?:boolean;cause?:unknown};if(!unreachable)throw e;console.warn({event:'turnstile_unavailable',action,name:typeof cause==='number'?`status ${cause}`:(cause as Error)?.name||'Error'});
  throw new HttpError(403,'The security check could not be completed just now. Please try again in a minute.','challenge_required');}
 await db.prepare('INSERT INTO limits(key,count,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET expires=excluded.expires').bind(key,now+HUMAN_TTL).run();
}
