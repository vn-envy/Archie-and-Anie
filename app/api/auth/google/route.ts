import {database,setting,signInMethods,ipLimit} from '@/lib/commerce/runtime';
import {issueToken} from '@/lib/commerce/accounts';
import {redirectWith,stateCookie} from '@/lib/commerce/auth-http';
/** Starts Google sign-in. The state is single-use, stored hashed, and pinned to this browser by a
 *  Lax cookie (the callback arrives from accounts.google.com, so a Strict cookie would not be sent). */
export async function GET(request:Request){
 const origin=setting('SITE_ORIGIN');
 try{
  if(!signInMethods().google)return redirectWith(`${origin}/?signin_error=google_unavailable#studio`);
  await ipLimit(request,'signin-google',20);
  const state=await issueToken(database(),'oauth','google',600000);
  const url=new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search=new URLSearchParams({client_id:setting('GOOGLE_CLIENT_ID'),redirect_uri:`${origin}/api/auth/google/callback`,response_type:'code',scope:'openid email profile',state,prompt:'select_account'}).toString();
  return redirectWith(url.href,[stateCookie(request,state)]);
 }catch{return redirectWith(`${origin}/?signin_error=google#studio`);}
}
