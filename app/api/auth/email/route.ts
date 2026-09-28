import {database,setting,signInMethods,ipLimit,rateLimit,challenge} from '@/lib/commerce/runtime';
import {issueToken,normaliseEmail,redeemToken,sendSignInEmail,signIn} from '@/lib/commerce/accounts';
import {createSession,walletCookie,walletFor} from '@/lib/commerce/ledger';
import {browserWallet} from '@/lib/commerce/auth-http';
import {sameOrigin,bodyJson,json,failure,HttpError,hash} from '@/lib/security/http';
/** Email sign-in in two steps. `send` mails a one-time link; `verify` is posted by the page the
 *  link opens, never done on GET, so mail scanners that prefetch links cannot spend the token. */
export async function POST(request:Request){try{
 sameOrigin(request,setting('SITE_ORIGIN'));if(!signInMethods().email)throw new HttpError(503,'Email sign-in is not switched on yet.');
 const db=database(),body=await bodyJson(request);
 if(body.action==='send'){
  await ipLimit(request,'signin-email',10);await challenge(request,body.token,'signin');
  const email=normaliseEmail(body.email);if(!email)throw new HttpError(400,'Enter a valid email address.');
  await rateLimit(db,`signin-email:${await hash(email)}`,3,900);
  const token=await issueToken(db,'email',email,900000);
  await sendSignInEmail(email,`${setting('SITE_ORIGIN')}/?signin=${token}#studio`,setting('RESEND_API_KEY'),setting('EMAIL_FROM'));
  return json({sent:true});
 }
 if(body.action==='verify'){
  await ipLimit(request,'signin-verify',20);
  const email=await redeemToken(db,'email',body.token);
  const {account,created}=await signIn(db,{email},await browserWallet(db,request,walletFor));
  const session=await createSession(db,account.wallet_id);
  return json({ok:true,created},200,{'Set-Cookie':walletCookie(request,session)});
 }
 throw new HttpError(400,'Unknown sign-in action.');
 }catch(e){return failure(e);}}
