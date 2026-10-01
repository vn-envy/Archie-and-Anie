import {database,setting,signInMethods} from '@/lib/commerce/runtime';
import {googleIdentity,redeemToken,signIn} from '@/lib/commerce/accounts';
import {createSession,walletCookie,walletFor} from '@/lib/commerce/ledger';
import {browserWallet,redirectWith,stateCookie,readCookie,STATE_COOKIE} from '@/lib/commerce/auth-http';
export async function GET(request:Request){
 const origin=setting('SITE_ORIGIN'),clear=stateCookie(request,'',0);
 try{
  if(!signInMethods().google)throw Error('off');
  const url=new URL(request.url),state=url.searchParams.get('state')||'',code=url.searchParams.get('code')||'';
  // The state must match this browser's cookie and must not have been used before.
  if(!code||code.length>200||!state||state!==readCookie(request,STATE_COOKIE(request)))throw Error('state');
  const db=database();await redeemToken(db,'oauth',state);
  const who=await googleIdentity(code,setting('GOOGLE_CLIENT_ID'),setting('GOOGLE_CLIENT_SECRET'),`${origin}/api/auth/google/callback`);
  const {account,created}=await signIn(db,who,await browserWallet(db,request,walletFor));
  const session=await createSession(db,account.wallet_id);
  return redirectWith(`${origin}/?signed_in=${created?'new':'back'}#studio`,[walletCookie(request,session),clear]);
 }catch{return redirectWith(`${origin}/?signin_error=google#studio`,[clear]);}
}
