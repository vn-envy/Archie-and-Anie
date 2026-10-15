import {database,setting,dodoBilling,ipLimit} from '@/lib/commerce/runtime';
import {walletFor} from '@/lib/commerce/ledger';
import {portalLink,billingFor} from '@/lib/commerce/subscriptions';
import {sameOrigin,json,failure} from '@/lib/security/http';
/** Dodo's customer portal: change plan, update card, download invoices, cancel. Reachable whenever the
 *  account has a Dodo customer: with sales paused, after a failed renewal, a lapsed plan, or a hold. */
export async function POST(request:Request){try{
 sameOrigin(request,setting('SITE_ORIGIN'));const c=dodoBilling();
 const db=database(),wallet=await walletFor(db,request,true);await ipLimit(request,'billing',10);
 return json({url:await portalLink(c,(await billingFor(db,wallet.id)).customer,setting('SITE_ORIGIN'))});
 }catch(e){return failure(e);}}
