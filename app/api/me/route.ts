import {database,setting,ready,canGenerate,signInMethods,ipLimit} from '@/lib/commerce/runtime';
import {walletFor,creditSummary,launchStatus,planFor} from '@/lib/commerce/ledger';
import {accountForWallet} from '@/lib/commerce/accounts';
import {tiers,launch,offer} from '@/lib/commerce/offer';
import {json,failure,HttpError} from '@/lib/security/http';
import {touchAccount} from '@/lib/telemetry/visitor';
/** Everything the page needs to decide what to show: who is signed in, their plan and what it
 *  unlocks, credits, and whether sign-in and checkout are switched on. Editing, the badge and
 *  downloads are gated in the browser (they cost us nothing); AI credits and repositories are
 *  enforced on the server. */
export async function GET(request:Request){
 const base={enabled:canGenerate(),checkout:ready(),signIn:signInMethods(),siteKey:setting('TURNSTILE_SITE_KEY'),contact:offer.contact};
 if(!base.enabled)return json({...base,signedIn:false,plan:'espresso',entitlements:tiers.espresso,balance:0,expires:null,launch:{remaining:0,credits:launch.credits}});
 try{
  const db=database();await ipLimit(request,'me',60,60);const pool=await launchStatus(db);
  let wallet;try{wallet=await walletFor(db,request);}catch(e){if(e instanceof HttpError&&e.status===401)return json({...base,signedIn:false,plan:'espresso',entitlements:tiers.espresso,balance:0,expires:null,launch:{remaining:pool.remaining,credits:launch.credits}});throw e;}
  const [account,plan,credits]=await Promise.all([accountForWallet(db,wallet.id),planFor(db,wallet.id),creditSummary(db,wallet.id)]);
  // Where the account was first seen and when it was last active; never blocks the response.
  if(account)try{await touchAccount(db,account.id,request);}catch(e){console.error('account not touched '+(e instanceof Error?e.message:String(e)));}
  return json({...base,signedIn:!!account,account:account?{name:account.name,email:account.email,github:!!account.github_id,bonus:!!account.bonus}:null,
   plan:plan.tier,interval:plan.interval,renews:plan.renews,billing:!!plan.customer,entitlements:tiers[plan.tier],
   balance:credits.balance,expires:credits.expires,launch:{remaining:pool.remaining,credits:launch.credits}});
 }catch(e){return failure(e);}
}
