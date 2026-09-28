import {database,setting,signInMethods,ipLimit} from '@/lib/commerce/runtime';
import {issueToken} from '@/lib/commerce/accounts';
import {redirectWith,stateCookie} from '@/lib/commerce/auth-http';
/** Starts GitHub sign-in. The state is single-use, stored hashed, and pinned to this browser by a
 *  Lax cookie (the callback arrives from github.com, so a Strict cookie would not be sent). */
export async function GET(request:Request){
 const origin=setting('SITE_ORIGIN');
 try{
  if(!signInMethods().github)return redirectWith(`${origin}/?signin_error=github_unavailable#studio`);
  await ipLimit(request,'signin-github',20);
  const state=await issueToken(database(),'oauth','github',600000);
  const url=new URL('https://github.com/login/oauth/authorize');
  url.search=new URLSearchParams({client_id:setting('GITHUB_CLIENT_ID'),redirect_uri:`${origin}/api/auth/github/callback`,scope:'read:user user:email',state,allow_signup:'true'}).toString();
  return redirectWith(url.href,[stateCookie(request,state)]);
 }catch{return redirectWith(`${origin}/?signin_error=github#studio`);}
}
