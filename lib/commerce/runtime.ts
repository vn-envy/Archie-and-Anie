import {rateLimit} from '../security/limits.ts';
export {rateLimit} from '../security/limits.ts';
import {env} from 'cloudflare:workers';
import {HttpError,hash} from '../security/http.ts';
export const setting=(name:string)=>{const value=Reflect.get(env,name);return typeof value==='string'?value:process.env[name]||'';};
export function database(){if(!env.DB)throw new HttpError(503,'Credit wallets are not connected yet. You can still explore the free examples.');return env.DB;}
/** The studio runs on the launch offer alone, so generating no longer waits on checkout. */
// The compact extractor (EXTRACTOR=compact) grounds and resolves deterministically, so it needs no TypeSafe key.
export const canGenerate=()=>!!(env.DB&&((setting('DEEPSEEK_API_KEY')&&(setting('TYPESAFE_API_KEY')||setting('EXTRACTOR')==='compact'))||setting('OPENAI_API_KEY'))&&setting('SITE_ORIGIN')&&setting('TURNSTILE_SECRET_KEY')&&setting('TURNSTILE_SITE_KEY')&&setting('RATE_LIMIT_SECRET'));
/** Buying credits needs everything above plus a connected payment provider. */
export const ready=()=>!!(canGenerate()&&setting('PAYMENTS_ENABLED')==='true'&&setting('DODO_PAYMENTS_API_KEY')&&setting('DODO_PAYMENTS_WEBHOOK_KEY')&&setting('DODO_BUSINESS_ID')&&setting('DODO_PRODUCT_STARTER')&&setting('DODO_PRODUCT_BUILDER')&&setting('DODO_PRODUCT_PRO'));
export async function ipLimit(request:Request,action:string,max:number,seconds=600){
 const secret=setting('RATE_LIMIT_SECRET');if(!secret)throw new HttpError(503,'Abuse protection is not configured yet.');
 // CF-Connecting-IP is set by Cloudflare. Never use client-supplied forwarded headers.
 const ip=request.headers.get('cf-connecting-ip')||'local';const day=Math.floor(Date.now()/86400000);
 await rateLimit(database(),`${action}:${await hash(`${secret}:${day}:${ip}`)}`,max,seconds);
}
export async function challenge(request:Request,token:unknown,action:string){
 if(typeof token!=='string'||token.length>2048||!token)throw new HttpError(403,'Complete the security check and try again.');
 const secret=setting('TURNSTILE_SECRET_KEY');if(!secret)throw new HttpError(503,'Security verification is not configured yet.');
 const response=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({secret,response:token,remoteip:request.headers.get('cf-connecting-ip')||undefined}),signal:AbortSignal.timeout(10000)});
 const result=await response.json() as {success?:boolean;hostname?:string;action?:string};
 if(!result.success||result.hostname!==new URL(setting('SITE_ORIGIN')).hostname||result.action!==action)throw new HttpError(403,'Security check expired or failed. Please try again.');
}
