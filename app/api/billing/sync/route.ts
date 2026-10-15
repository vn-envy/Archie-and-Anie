import {database,setting,dodoBilling,ipLimit,rateLimit} from '@/lib/commerce/runtime';
import {walletFor,planFor} from '@/lib/commerce/ledger';
import {accountForWallet} from '@/lib/commerce/accounts';
import {syncSubscription,recover,note,why} from '@/lib/commerce/subscriptions';
import {sameOrigin,bodyJson,json,failure,HttpError} from '@/lib/security/http';
/** The checkout return page and "I have paid, check now". Re-reads the subscription Dodo named in the
 *  return URL (it must be this account's) and any checkout this account opened recently, so a missed
 *  webhook never leaves a paying customer on Espresso. Answers with what Dodo says, not what the URL says. */
export async function POST(request:Request){try{
 sameOrigin(request,setting('SITE_ORIGIN'));const c={...dodoBilling(),deadline:Date.now()+15000};// Fifteen seconds for every Dodo call below, together.
 const db=database(),wallet=await walletFor(db,request,true),account=await accountForWallet(db,wallet.id);
 if(!account)throw new HttpError(401,'Sign in to see your plan.');
 await ipLimit(request,'billing-sync',30);await rateLimit(db,`billing-sync:${account.id}`,10,600);
 const body=await bodyJson(request),id=typeof body.subscription_id==='string'&&body.subscription_id?body.subscription_id:null;
 // Whatever this read says (not linked yet, someone else's, Dodo down), our own checkouts are still traced below.
 if(id)await syncSubscription(db,c,id,{account:account.id}).catch(e=>note('dodo_sync_skipped',{reason:why(e)}));
 await recover(db,c,account.id,{force:true});
 const row=id?await db.prepare('SELECT status FROM subscriptions WHERE id=? AND account_id=?').bind(id,account.id).first<{status:string}>():null;
 return json({status:row?.status??null,plan:(await planFor(db,wallet.id)).tier});
 }catch(e){return failure(e);}}
