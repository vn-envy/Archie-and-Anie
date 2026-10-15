import {HttpError,boundedText} from '../security/http.ts';
import {intervals,paidTiers,productSetting,rank,tiers,DAY_MS,type Interval,type PaidTier} from './offer.ts';
import {addMonths} from './ledger.ts';
import type {Account} from './accounts.ts';

/** Dodo subscriptions for Latte and Affogato. Two rules keep this safe with regional prices:
 *  - A webhook is only a nudge. The subscription is re-read from Dodo's API, so a forged or
 *    replayed body cannot grant anything, and the tier comes from our own product mapping.
 *  - Nothing is matched on amount. India's fixed rupee price, the PPP band and adaptive currency
 *    all change what a customer pays; what they bought is the product, and the product is ours.
 *  Credits are not granted here. The ledger issues each month's grant lazily from the stored
 *  subscription (ledger.topUp), so renewals, annual plans and late webhooks need no scheduler. */
export type Dodo={apiKey:string;mode:string;business:string;products:Record<string,string>;base?:string};
export function dodoConfig(setting:(k:string)=>string):Dodo|null{
 const products:Record<string,string>={};
 for(const t of paidTiers)for(const i of intervals){const v=setting(productSetting(t,i));if(!v)return null;products[`${t}:${i}`]=v;}
 const apiKey=setting('DODO_PAYMENTS_API_KEY'),business=setting('DODO_BUSINESS_ID'),mode=setting('DODO_PAYMENTS_ENVIRONMENT')||'test_mode';
 if(!apiKey||!business||!['test_mode','live_mode'].includes(mode))return null;
 // Local end-to-end runs point the client at a mock on this machine; nothing else can redirect the key.
 const local=setting('DODO_API_BASE_URL');
 return {apiKey,mode,business,products,...(/^http:\/\/(127\.0\.0\.1|localhost)(:\d{1,5})?$/.test(local)?{base:local}:{})};
}
/** New purchases switch on with CHECKOUT_ENABLED; PAYMENTS_ENABLED is the older name and still works.
 *  Pausing sales never stops webhooks, recovery or the billing portal for existing subscribers. */
export const selling=(setting:(k:string)=>string)=>(setting('CHECKOUT_ENABLED')||setting('PAYMENTS_ENABLED'))==='true';
/** One structured line per billing decision, for Workers logs. Identifiers only, never a body. */
export const note=(event:string,fields:Record<string,unknown>)=>console.log(JSON.stringify({event,...fields}));
const base=(c:Dodo)=>c.base||`https://${c.mode==='live_mode'?'live':'test'}.dodopayments.com`;
const ID=/^[A-Za-z0-9_-]{1,120}$/;
async function dodo<T>(c:Dodo,path:string,init?:{method?:string;body?:unknown;refusals?:Record<number,string>}):Promise<T>{
 const response=await fetch(base(c)+path,{method:init?.method||'GET',headers:{Authorization:`Bearer ${c.apiKey}`,'Content-Type':'application/json'},body:init?.body?JSON.stringify(init.body):undefined,signal:AbortSignal.timeout(20000)});
 if(!response.ok){const said=init?.refusals?.[response.status];throw new HttpError(said?409:502,said||'The payment provider did not respond. Nothing was charged.');}
 return JSON.parse(await boundedText(response,262144)) as T;
}
export const tierOf=(c:Dodo,product:unknown)=>{for(const [k,v] of Object.entries(c.products))if(v===product){const [tier,interval]=k.split(':');return {tier:tier as PaidTier,interval:interval as Interval};}return null;};

type Held={id:string;tier:PaidTier;interval:Interval;status:string;paid_until:number;anchor:number};
/** Latte or Affogato for a signed-in account. A new customer gets a hosted checkout, in US dollars
 *  (taxes are added by Dodo where they apply). An active subscriber moving up a tier is changed in
 *  place, so there is only ever one subscription to bill; anything else is settled in Billing. */
export async function choosePlan(db:D1Database,c:Dodo,account:Account,tier:unknown,interval:unknown,origin:string,now=Date.now()){
 if(typeof tier!=='string'||!(paidTiers as string[]).includes(tier))throw new HttpError(400,'Choose Latte or Affogato.');
 if(typeof interval!=='string'||!(intervals as string[]).includes(interval))throw new HttpError(400,'Choose monthly or annual billing.');
 const want=tier as PaidTier,subs=(await db.prepare('SELECT id,tier,interval,status,paid_until,anchor FROM subscriptions WHERE account_id=? ORDER BY updated_at DESC LIMIT 20').bind(account.id).all<Held>()).results;
 // A failed renewal is fixed by updating the card, not by buying the plan a second time.
 const failed=subs.find(s=>(s.status==='on_hold'||s.status==='past_due')&&s.paid_until>now-30*DAY_MS);
 if(failed)throw new HttpError(409,`Your last ${tiers[failed.tier].name} payment did not go through. Update your card from Billing to carry on.`);
 if(subs.some(s=>s.status==='paused'))throw new HttpError(409,'Your plan is paused. Resume it from Billing.');
 if(subs.some(s=>s.status==='pending'&&s.anchor>now-2*DAY_MS))throw new HttpError(409,'Your last payment is still being confirmed. Your plan appears here as soon as it clears.');
 const active=subs.filter(s=>s.status==='active').sort((a,b)=>rank(b.tier)-rank(a.tier)),top=active[0];
 if(top&&rank(top.tier)>=rank(want))throw new HttpError(409,top.tier===want?'You already have this plan. Manage it from Billing.':`You already have ${tiers[top.tier].name}. Change plans from Billing.`);
 if(subs.some(s=>(s.status==='cancelled'||s.status==='expired')&&s.paid_until>now&&rank(s.tier)>=rank(want)))throw new HttpError(409,'Your plan is cancelled but stays on until the end of the period you paid for. You can choose it again once that ends.');
 if(top)return {changed:await changePlan(db,c,account,top,want,interval as Interval)};
 return {url:await openCheckout(db,c,account,want,interval as Interval,origin,now)};
}
async function openCheckout(db:D1Database,c:Dodo,account:Account,tier:PaidTier,interval:Interval,origin:string,now:number){
 const result=await dodo<{session_id?:string;checkout_url?:string}>(c,'/checkouts',{method:'POST',body:{
  product_cart:[{product_id:c.products[`${tier}:${interval}`],quantity:1}],
  ...(account.email?{customer:{email:account.email,name:account.name||account.email}}:{}),
  // One price in US dollars everywhere: no currency switching at checkout.
  feature_flags:{allow_currency_selection:false,allow_discount_code:true},
  // No fragment: Dodo appends subscription_id and status, and the page opens the studio itself.
  return_url:`${origin}/?billing=returned`,
  metadata:{account_id:account.id},
 }});
 const url=new URL(result.checkout_url||'');
 if(url.protocol!=='https:'||!(c.mode==='live_mode'?['checkout.dodopayments.com']:['test.checkout.dodopayments.com','test.dodopayments.com']).includes(url.hostname))throw new HttpError(502,'Invalid checkout response.');
 // Kept so a payment whose webhook never arrives can still be traced back to this account (recover).
 if(typeof result.session_id==='string'&&ID.test(result.session_id))await db.batch([
  db.prepare('DELETE FROM checkouts WHERE created_at<?').bind(now-30*DAY_MS),
  db.prepare("INSERT OR IGNORE INTO checkouts(id,account_id,tier,interval,status,checked_at,created_at) VALUES(?,?,?,?,'open',?,?)").bind(result.session_id,account.id,tier,interval,now,now)]);
 return url.href;
}
/** Moves an active subscription to another product in place. Dodo charges the saved card for the time
 *  left at the new price, keeping the renewal date, and leaves the old plan in place if that charge fails. */
async function changePlan(db:D1Database,c:Dodo,account:Account,from:Held,tier:PaidTier,interval:Interval){
 // Dodo cannot keep the cycle on a move to a shorter interval, so that one is prorated from today.
 const mode=from.interval==='year'&&interval==='month'?'prorated_immediately':'prorated_immediately_keep_cycle';
 await dodo(c,`/subscriptions/${encodeURIComponent(from.id)}/change-plan`,{method:'POST',body:{product_id:c.products[`${tier}:${interval}`],quantity:1,proration_billing_mode:mode,on_payment_failure:'prevent_change'},
  refusals:{409:'An upgrade is already being processed. It appears here as soon as the payment clears.',422:'This plan cannot be changed in place right now. Manage it from Billing.'}});
 note('dodo_plan_change',{subscription:from.id,from:from.tier,to:tier,interval,mode});
 // The change applies once the charge clears, so this read may still show the old plan. Until it shows
 // the new one, recovery re-reads it like a checkout, in case the plan_changed webhook never arrives.
 const synced=await syncSubscription(db,c,from.id,{account:account.id}).catch(()=>null),now=Date.now();
 if(synced?.tier!==tier)await db.prepare("INSERT OR IGNORE INTO checkouts(id,account_id,tier,interval,status,subscription_id,checked_at,created_at) VALUES(?,?,?,?,'open',?,?,?)").bind(`change:${from.id}:${now}`,account.id,tier,interval,from.id,now,now).run();
 return {tier:synced?.tier??from.tier,status:synced?.status??from.status};
}

type Subscription={subscription_id?:string;status?:string;product_id?:string;created_at?:string;next_billing_date?:string;metadata?:Record<string,unknown>;customer?:{customer_id?:string}};
const STATUSES=['pending','active','on_hold','paused','cancelled','failed','expired','past_due'];
/** Re-reads one subscription from Dodo and stores what it says. `link` is the account asking: the
 *  subscription must be theirs. `trusted` is set only when we traced it from a checkout we opened for
 *  them, which links a subscription whose metadata did not carry over. */
export async function syncSubscription(db:D1Database,c:Dodo,id:unknown,link?:{account:string;trusted?:boolean}){
 if(typeof id!=='string'||!ID.test(id))throw new HttpError(400,'Missing subscription identifier.');
 // When this read started. Two reads racing (webhooks arrive together) can finish out of order, and
 // only a read that started later may overwrite one already stored (PAY-15).
 const read=Date.now(),s=await dodo<Subscription>(c,`/subscriptions/${encodeURIComponent(id)}`);
 if(s.subscription_id!==id||!STATUSES.includes(String(s.status)))throw new HttpError(400,'Subscription could not be verified.');
 const plan=tierOf(c,s.product_id);if(!plan)return null;// Not one of ours (another product on the same business).
 const anchor=Date.parse(s.created_at||''),paidUntil=Date.parse(s.next_billing_date||'');
 if(!Number.isFinite(anchor)||!Number.isFinite(paidUntil))throw new HttpError(400,'Subscription dates could not be read.');
 const known=await db.prepare('SELECT account_id FROM subscriptions WHERE id=?').bind(id).first<{account_id:string}>();
 const claimed=typeof s.metadata?.account_id==='string'?s.metadata.account_id:null;
 const account=known?.account_id??(claimed&&await db.prepare('SELECT id FROM accounts WHERE id=?').bind(claimed).first<{id:string}>()?claimed:null)??(link?.trusted?link.account:null);
 if(!account)throw new HttpError(400,'Subscription is not linked to an account.');
 if(link&&account!==link.account)throw new HttpError(404,'That subscription is not on this account.');
 await db.prepare(`INSERT INTO subscriptions(id,account_id,customer_id,product_id,tier,interval,status,anchor,paid_until,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)
  ON CONFLICT(id) DO UPDATE SET customer_id=excluded.customer_id,product_id=excluded.product_id,tier=excluded.tier,interval=excluded.interval,status=excluded.status,paid_until=excluded.paid_until,updated_at=excluded.updated_at
  WHERE excluded.updated_at>=subscriptions.updated_at`)
  .bind(id,account,s.customer?.customer_id||'',s.product_id,plan.tier,plan.interval,s.status,anchor,paidUntil,read).run();
 return {account,...plan,status:s.status};
}

/** Recovery for a webhook that was missed or is late, run when a signed-in customer loads the page or
 *  returns from checkout. A checkout we opened in the last two days is traced to its subscription
 *  (session, then payment, then subscription), an upgrade in place is re-read until it shows, and a
 *  renewal that has come due is re-read. Each row is
 *  claimed before Dodo is called, so polling never multiplies calls, and an abandoned checkout is
 *  checked less often as it ages. Granting stays idempotent: credits follow the stored subscription. */
export async function recover(db:D1Database,c:Dodo,account:string,{now=Date.now(),force=false}:{now?:number;force?:boolean}={}){
 const [open,due]=await Promise.all([
  db.prepare("SELECT id,tier,subscription_id FROM checkouts WHERE account_id=? AND status='open' AND created_at>? ORDER BY created_at DESC LIMIT 3").bind(account,now-2*DAY_MS).all<{id:string;tier:string;subscription_id:string|null}>(),
  db.prepare("SELECT id FROM subscriptions WHERE account_id=? AND status IN ('active','past_due') AND paid_until<? AND paid_until>? LIMIT 3").bind(account,now,now-7*DAY_MS).all<{id:string}>()]);
 let synced=0;
 for(const {id,tier,subscription_id:changing} of open.results)try{
  if(!force&&!await db.prepare('UPDATE checkouts SET checked_at=? WHERE id=? AND checked_at<=?-MAX(20000,(?-created_at)/10) RETURNING id').bind(now,id,now,now).first())continue;
  if(changing){if((await syncSubscription(db,c,changing,{account}))?.tier===tier){await db.prepare("UPDATE checkouts SET status='linked' WHERE id=?").bind(id).run();synced++;}continue;}
  const session=await dodo<{payment_id?:string|null;payment_status?:string|null}>(c,`/checkouts/${encodeURIComponent(id)}`);
  if(typeof session.payment_id!=='string'||!ID.test(session.payment_id))continue;// Still at checkout.
  const payment=await dodo<{subscription_id?:string|null;status?:string|null}>(c,`/payments/${encodeURIComponent(session.payment_id)}`);
  if(typeof payment.subscription_id==='string'&&await syncSubscription(db,c,payment.subscription_id,{account,trusted:true})){
   await db.prepare("UPDATE checkouts SET status='linked',subscription_id=? WHERE id=?").bind(payment.subscription_id,id).run();synced++;
   note('dodo_recovered',{checkout:id,subscription:payment.subscription_id});
  }else if(session.payment_status==='failed'||payment.status==='failed')await db.prepare("UPDATE checkouts SET status='failed' WHERE id=?").bind(id).run();
 }catch(e){note('dodo_recover_failed',{checkout:id,reason:e instanceof Error?e.message:String(e)});}
 for(const {id} of due.results)try{
  if(!force&&!await db.prepare('UPDATE subscriptions SET checked_at=? WHERE id=? AND checked_at<? RETURNING id').bind(now,id,now-600000).first())continue;
  if(await syncSubscription(db,c,id,{account}))synced++;
 }catch(e){note('dodo_recover_failed',{subscription:id,reason:e instanceof Error?e.message:String(e)});}
 return synced;
}
/** Whether the account behind a wallet has a Dodo customer (so Billing can open, whatever the plan's
 *  state) and whether its latest subscription is waiting on a failed payment. */
export async function billingFor(db:D1Database,wallet:string){
 const row=await db.prepare(`SELECT (SELECT s.customer_id FROM subscriptions s JOIN accounts a ON a.id=s.account_id WHERE a.wallet_id=?1 AND s.customer_id<>'' ORDER BY s.updated_at DESC LIMIT 1) AS customer,
  (SELECT s.status FROM subscriptions s JOIN accounts a ON a.id=s.account_id WHERE a.wallet_id=?1 ORDER BY s.updated_at DESC LIMIT 1) AS status`).bind(wallet).first<{customer:string|null;status:string|null}>();
 return {customer:row?.customer||'',issue:row?.status==='on_hold'||row?.status==='past_due'?row.status:null};
}

type Payment={payment_id?:string;subscription_id?:string|null;refund_status?:string|null;created_at?:string};
/** A dispute holds spending while it is open and lifts when it ends. A full refund, or a dispute the
 *  customer wins, ends what that payment paid for: the plan for that period, and the credits from it
 *  that were not used yet. Credits already used stay used, nothing else is locked, and the billing
 *  portal stays reachable throughout. A partial refund is goodwill and changes nothing. */
const OPEN=['dispute.opened','dispute.challenged'],CLEARED=['dispute.won','dispute.cancelled','dispute.expired'],LOST=['dispute.lost','dispute.accepted'];
async function walletOf(db:D1Database,paymentId:string,subscription:string|null|undefined){
 const row=await db.prepare('SELECT a.wallet_id AS id FROM accounts a JOIN subscriptions s ON s.account_id=a.id WHERE s.id=? UNION ALL SELECT wallet_id FROM grants WHERE payment_id=? LIMIT 1').bind(subscription||'',paymentId).first<{id:string}>();
 return row?.id??null;
}
async function hold(db:D1Database,paymentId:string,reason:string,wallet:string|null){
 await db.batch([
  db.prepare('INSERT INTO payment_holds(payment_id,reason,created_at,wallet_id) VALUES(?,?,?,?) ON CONFLICT(payment_id) DO UPDATE SET reason=excluded.reason,wallet_id=COALESCE(excluded.wallet_id,payment_holds.wallet_id)').bind(paymentId,reason,Date.now(),wallet),
  db.prepare('UPDATE wallets SET blocked=1 WHERE id=?').bind(wallet||''),
 ]);
}
async function release(db:D1Database,paymentId:string,wallet:string|null){
 await db.batch([
  db.prepare('DELETE FROM payment_holds WHERE payment_id=?').bind(paymentId),
  // Another open dispute on the same wallet keeps it held.
  db.prepare('UPDATE wallets SET blocked=EXISTS(SELECT 1 FROM payment_holds h WHERE h.wallet_id=wallets.id) WHERE id=?').bind(wallet||''),
 ]);
}
async function revoke(db:D1Database,paymentId:string,payment:Payment,wallet:string|null,now=Date.now()){
 const sub=payment.subscription_id?await db.prepare('SELECT id,interval,paid_until FROM subscriptions WHERE id=?').bind(payment.subscription_id).first<{id:string;interval:Interval;paid_until:number}>():null;
 // Only the payment for the current period ends it; refunding an older month changes nothing now.
 const paidAt=Date.parse(payment.created_at||''),current=!!sub&&(!Number.isFinite(paidAt)||paidAt>=addMonths(sub.paid_until,sub.interval==='year'?-12:-1)-DAY_MS);
 const prefix=`sub:${sub?.id}:`;
 const statements=[db.prepare(`UPDATE grants SET credits=MIN(credits,(SELECT COUNT(*) FROM jobs j WHERE j.grant_id=grants.payment_id AND j.status IN ('reserved','complete')))
  WHERE wallet_id=? AND expires>? AND (payment_id=?${current?' OR substr(payment_id,1,?)=?':''})`).bind(wallet||'',now,paymentId,...(current?[prefix.length,prefix]:[]))];
 if(current)statements.push(db.prepare('UPDATE subscriptions SET refunded_until=paid_until WHERE id=?').bind(sub!.id));
 await db.batch(statements);
 return current;
}

export async function applyEvent(db:D1Database,c:Dodo,event:{type?:unknown;business_id?:unknown;data?:{subscription_id?:unknown;payment_id?:unknown}}){
 if(event.business_id!==c.business)throw new HttpError(401,'Wrong payment business.');
 const type=typeof event.type==='string'?event.type:'',data=event.data||{};
 if(type==='refund.succeeded'||type.startsWith('dispute.')){
  if(typeof data.payment_id!=='string'||!/^[A-Za-z0-9_-]{1,200}$/.test(data.payment_id))throw new HttpError(400,'Missing payment identifier.');
  const id=data.payment_id,payment=await dodo<Payment>(c,`/payments/${encodeURIComponent(id)}`),wallet=await walletOf(db,id,payment.subscription_id);
  if(OPEN.includes(type)){await hold(db,id,type,wallet);note('dodo_hold',{type,payment:id,wallet:!!wallet});return {held:true};}
  if(CLEARED.includes(type)){await release(db,id,wallet);note('dodo_release',{type,payment:id});return {released:true};}
  if(LOST.includes(type)){await release(db,id,wallet);const revoked=await revoke(db,id,payment,wallet);note('dodo_revoke',{type,payment:id,revoked});return {released:true,revoked};}
  if(type==='refund.succeeded'){
   const full=payment.refund_status==='full',revoked=full?await revoke(db,id,payment,wallet):false;
   note('dodo_refund',{payment:id,refund:payment.refund_status??'unknown',revoked});return {refunded:full?'full':'partial',revoked};
  }
  return {ignored:type};
 }
 if(type.startsWith('subscription.'))return {synced:await syncSubscription(db,c,data.subscription_id)};
 // A renewal payment carries its subscription; re-reading it moves paid_until forward.
 if(type==='payment.succeeded'&&typeof data.subscription_id==='string'){
  try{return {synced:await syncSubscription(db,c,data.subscription_id)};}
  catch(e){
   // The first payment names the checkout it came from; one we opened links a subscription whose metadata did not carry over.
   if(!(e instanceof HttpError&&/not linked/.test(e.message))||typeof data.payment_id!=='string'||!ID.test(data.payment_id))throw e;
   const payment=await dodo<{checkout_session_id?:string|null}>(c,`/payments/${encodeURIComponent(data.payment_id)}`);
   const opened=payment.checkout_session_id?await db.prepare('SELECT account_id FROM checkouts WHERE id=?').bind(payment.checkout_session_id).first<{account_id:string}>():null;
   if(!opened)throw e;
   const synced=await syncSubscription(db,c,data.subscription_id,{account:opened.account_id,trusted:true});
   await db.prepare("UPDATE checkouts SET status='linked',subscription_id=? WHERE id=?").bind(data.subscription_id,payment.checkout_session_id).run();
   return {synced};
  }
 }
 return {ignored:type};
}

export async function portalLink(c:Dodo,customer:string,origin:string){
 if(!customer)throw new HttpError(404,'There is no billing account yet.');
 const r=await dodo<{link?:string}>(c,`/customers/${encodeURIComponent(customer)}/customer-portal/session?return_url=${encodeURIComponent(`${origin}/#studio`)}`,{method:'POST'});
 const url=new URL(r.link||'');if(url.protocol!=='https:')throw new HttpError(502,'Invalid billing portal response.');
 return url.href;
}
