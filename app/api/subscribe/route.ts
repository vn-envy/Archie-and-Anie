import {database,setting,dodo,ipLimit,rateLimit} from '@/lib/commerce/runtime';
import {walletFor} from '@/lib/commerce/ledger';
import {accountForWallet} from '@/lib/commerce/accounts';
import {choosePlan} from '@/lib/commerce/subscriptions';
import {sameOrigin,bodyJson,json,failure,HttpError} from '@/lib/security/http';
export async function POST(request:Request){try{
 sameOrigin(request,setting('SITE_ORIGIN'));const c=dodo();
 const db=database(),wallet=await walletFor(db,request),account=await accountForWallet(db,wallet.id);
 if(!account)throw new HttpError(401,'Sign in to choose a plan.');
 await ipLimit(request,'subscribe',10);await rateLimit(db,`subscribe:${account.id}`,5,600);
 const body=await bodyJson(request);
 // {url} opens a hosted checkout; {changed} means an active plan was upgraded in place.
 return json(await choosePlan(db,c,account,body.tier,body.interval,setting('SITE_ORIGIN')));
 }catch(e){return failure(e);}}
