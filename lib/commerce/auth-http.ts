import {HttpError} from '../security/http.ts';
import type {Wallet} from './ledger.ts';
export const STATE_COOKIE=(request:Request)=>new URL(request.url).protocol==='https:'?'__Host-aa-oauth':'aa-oauth-local';
export function stateCookie(request:Request,value:string,maxAge=600){const secure=new URL(request.url).protocol==='https:';return `${STATE_COOKIE(request)}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure?'; Secure':''}`;}
export function readCookie(request:Request,name:string){return (request.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1)||'';}
export function redirectWith(location:string,cookies:string[]=[]){const headers=new Headers({Location:location,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});for(const c of cookies)headers.append('Set-Cookie',c);return new Response(null,{status:302,headers});}
/** The wallet this browser already holds, if any, so signing up keeps credits it had. */
export async function browserWallet(db:D1Database,request:Request,find:(db:D1Database,r:Request)=>Promise<Wallet>){try{return (await find(db,request)).id;}catch(e){if(e instanceof HttpError)return null;throw e;}}
