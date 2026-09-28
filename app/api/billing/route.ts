import {database,setting,dodo,ipLimit} from '@/lib/commerce/runtime';
import {walletFor,planFor} from '@/lib/commerce/ledger';
import {portalLink} from '@/lib/commerce/subscriptions';
import {sameOrigin,json,failure} from '@/lib/security/http';
/** Dodo's customer portal: change plan, update card, download invoices, cancel. */
export async function POST(request:Request){try{
 sameOrigin(request,setting('SITE_ORIGIN'));const c=dodo();
 const db=database(),wallet=await walletFor(db,request);await ipLimit(request,'billing',10);
 const plan=await planFor(db,wallet.id);
 const customer=plan.customer||(await db.prepare("SELECT s.customer_id FROM subscriptions s JOIN accounts a ON a.id=s.account_id WHERE a.wallet_id=? AND s.customer_id<>'' ORDER BY s.updated_at DESC LIMIT 1").bind(wallet.id).first<{customer_id:string}>())?.customer_id||'';
 return json({url:await portalLink(c,customer,setting('SITE_ORIGIN'))});
 }catch(e){return failure(e);}}
