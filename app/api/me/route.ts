import {database,setting,ready,onSale,canGenerate,signInMethods,ipLimit,dodoSettings} from '@/lib/commerce/runtime';
import {walletFor,creditSummary,launchStatus,planFor} from '@/lib/commerce/ledger';
import {accountForWallet} from '@/lib/commerce/accounts';
import {recover,billingFor,why} from '@/lib/commerce/subscriptions';
import {tiers,launch,offer} from '@/lib/commerce/offer';
import {json,failure,HttpError} from '@/lib/security/http';
import {touchAccount} from '@/lib/telemetry/visitor';
import {explainFor} from '@/lib/explain/flag';
/** Everything the page needs to decide what to show: who is signed in, their plan and what it
 *  unlocks, credits, and whether sign-in, plans (`plans`) and checkout (`checkout`, the menu and upgrades; off while
 *  sales are paused, when plans stay in force) are switched on. Editing, the badge and
 *  downloads are gated in the browser (they cost us nothing); AI credits and repositories are
 *  enforced on the server. A wallet on hold still sees all of this, and Billing, but cannot spend. */
export async function GET(request:Request){
 const base={enabled:canGenerate(),plans:ready(),checkout:onSale(),signIn:signInMethods(),siteKey:setting('TURNSTILE_SITE_KEY'),contact:offer.contact};
 if(!base.enabled)return json({...base,signedIn:false,plan:'espresso',entitlements:tiers.espresso,balance:0,expires:null,launch:{remaining:0,credits:launch.credits}});
 try{
  const db=database();await ipLimit(request,'me',60,60);const pool=await launchStatus(db,60000);
  let wallet;try{wallet=await walletFor(db,request,true);}catch(e){if(e instanceof HttpError&&e.status===401)return json({...base,signedIn:false,plan:'espresso',entitlements:tiers.espresso,balance:0,expires:null,launch:{remaining:pool.remaining,credits:launch.credits}});throw e;}
  const account=await accountForWallet(db,wallet.id),c=account?dodoSettings():null;
  // A missed or late webhook: a recent checkout or a due renewal is re-read from Dodo, throttled per row,
  // within three seconds in all; whatever is left over is picked up by the next poll.
  if(account&&c)try{await recover(db,c,account.id,{budget:3000});}catch(e){console.error('billing not recovered '+why(e));}
  const [plan,credits,bill]=await Promise.all([planFor(db,wallet.id),creditSummary(db,wallet.id),billingFor(db,wallet.id)]);
  // Where the account was first seen and when it was last active; never blocks the response.
  if(account)try{await touchAccount(db,account.id,request);}catch(e){console.error('account not touched '+(e instanceof Error?e.message:String(e)));}
  return json({...base,signedIn:!!account,account:account?{name:account.name,email:account.email,github:!!account.github_id,bonus:!!account.bonus}:null,
   plan:plan.tier,interval:plan.interval,renews:plan.renews,planStatus:plan.status,billing:!!bill.customer,paymentIssue:bill.issue,held:!!wallet.blocked,entitlements:tiers[plan.tier],
   balance:credits.balance,expires:credits.expires,expiring:credits.expiring,launch:{remaining:pool.remaining,credits:launch.credits},
   // The EXPLAIN features, resolved here per viewer (D1a): the key is present only for a viewer who may use them.
   ...explainFor(account,setting)?{explain:true}:{}});
 }catch(e){return failure(e);}
}
