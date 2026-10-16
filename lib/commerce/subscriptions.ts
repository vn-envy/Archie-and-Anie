import {HttpError,boundedText} from '../security/http.ts';
import {intervals,paidTiers,productSetting,rank,tiers,offer,DAY_MS,type Interval,type PaidTier} from './offer.ts';
import {addMonths,cycle,liveSql} from './ledger.ts';
import type {Account} from './accounts.ts';

/** Dodo subscriptions for Latte and Affogato. Two rules keep this safe with regional prices:
 *  - A webhook is only a nudge. The subscription is re-read from Dodo's API, so a forged or
 *    replayed body cannot grant anything, and the tier comes from our own product mapping.
 *  - Nothing is matched on amount. India's fixed rupee price, the PPP band and adaptive currency
 *    all change what a customer pays; what they bought is the product, and the product is ours.
 *  Credits are not granted here. The ledger issues each month's grant lazily from the stored
 *  subscription (ledger.topUp), so renewals, annual plans and late webhooks need no scheduler. */
/** `deadline` bounds every call made with this config: a page view gives Dodo a few seconds, never twenty.
 *  A DODO_PRODUCT_* setting is one product id or a comma list: the first is the one checkout and upgrades sell,
 *  and any of them maps to the tier, so a product retired from sale (a founding price) keeps its subscribers. */
export type Dodo={apiKey:string;mode:string;business:string;products:Record<string,string>;base?:string;deadline?:number};
const listed=(v:string)=>v.split(',').map(x=>x.trim()).filter(Boolean);
export const productFor=(c:Dodo,tier:PaidTier,interval:Interval)=>listed(c.products[`${tier}:${interval}`])[0];
export function dodoConfig(setting:(k:string)=>string):Dodo|null{
 const products:Record<string,string>={};
 for(const t of paidTiers)for(const i of intervals){const v=listed(setting(productSetting(t,i)));if(!v.length)return null;products[`${t}:${i}`]=v.join(',');}
 const apiKey=setting('DODO_PAYMENTS_API_KEY'),business=setting('DODO_BUSINESS_ID'),mode=setting('DODO_PAYMENTS_ENVIRONMENT')||'test_mode';
 if(!apiKey||!business||!['test_mode','live_mode'].includes(mode))return null;
 // Local end-to-end runs point the client at a mock on this machine; nothing else can redirect the key.
 const local=setting('DODO_API_BASE_URL');
 return {apiKey,mode,business,products,...(/^http:\/\/(127\.0\.0\.1|localhost)(:\d{1,5})?$/.test(local)?{base:local}:{})};
}
/** New purchases switch on with CHECKOUT_ENABLED='true'; PAYMENTS_ENABLED is the older name and still works on a Worker
 *  that has no CHECKOUT_ENABLED at all. One the Worker has decides alone, empty included, so a secret saved blank pauses
 *  sales instead of falling back to production's PAYMENTS_ENABLED=true. `has` says whether the Worker has a setting
 *  (lib/commerce/runtime.ts present); without it an empty value counts as none.
 *  Pausing sales never stops webhooks, recovery or the billing portal for existing subscribers. */
export const selling=(setting:(k:string)=>string,has=(k:string)=>!!setting(k))=>(has('CHECKOUT_ENABLED')?setting('CHECKOUT_ENABLED'):setting('PAYMENTS_ENABLED'))==='true';
/** One structured line per billing decision, for Workers logs. Identifiers only, never a body. */
export const note=(event:string,fields:Record<string,unknown>)=>console.log(JSON.stringify({event,...fields}));
/** What a log line may say about an error: our own messages, never a fragment of someone else's response. */
export const why=(e:unknown)=>e instanceof HttpError?e.message:e instanceof SyntaxError?'unreadable response':e instanceof Error?`${e.name}: ${e.message}`.slice(0,200):'unknown';
const base=(c:Dodo)=>c.base||`https://${c.mode==='live_mode'?'live':'test'}.dodopayments.com`;
const ID=/^[A-Za-z0-9_-]{1,120}$/;
async function dodo<T>(c:Dodo,path:string,init?:{method?:string;body?:unknown;refusals?:Record<number,string>}):Promise<T>{
 const left=c.deadline?c.deadline-Date.now():20000;if(left<=0)throw new HttpError(503,'Out of time for the payment provider.');
 const response=await fetch(base(c)+path,{method:init?.method||'GET',headers:{Authorization:`Bearer ${c.apiKey}`,'Content-Type':'application/json'},body:init?.body?JSON.stringify(init.body):undefined,signal:AbortSignal.timeout(Math.min(20000,left))});
 if(!response.ok){const said=init?.refusals?.[response.status];throw new HttpError(said?409:502,said||'The payment provider did not respond. Nothing was charged.');}
 try{return JSON.parse(await boundedText(response,262144)) as T;}catch{throw new HttpError(502,'The payment provider sent an unreadable response. Nothing was charged.');}
}
export const tierOf=(c:Dodo,product:unknown)=>{for(const [k,v] of Object.entries(c.products))if(typeof product==='string'&&listed(v).includes(product)){const [tier,interval]=k.split(':');return {tier:tier as PaidTier,interval:interval as Interval};}return null;};

type Held={id:string;tier:PaidTier;interval:Interval;status:string;paid_until:number;anchor:number;refunded:number;live:number};
// `live` is the ledger's own rule (paid up, not refunded), so this page and the plan shown never disagree.
const heldBy=async(db:D1Database,account:string,now:number)=>(await db.prepare(`SELECT id,tier,interval,status,paid_until,anchor,(refunded_until IS NOT NULL AND paid_until<=refunded_until) AS refunded,(${liveSql(now)}) AS live FROM subscriptions WHERE account_id=? ORDER BY updated_at DESC LIMIT 20`).bind(account).all<Held>()).results;
/** Latte or Affogato for a signed-in account. A new customer gets a hosted checkout, in US dollars
 *  (taxes are added by Dodo where they apply). A paid-up subscriber moving up a tier is changed in
 *  place, so there is only ever one subscription to bill: the first request returns Dodo's exact
 *  charge, and the card is charged only by a second request that carries `confirm`. Anything else
 *  is settled in Billing. */
export async function choosePlan(db:D1Database,c:Dodo,account:Account,tier:unknown,interval:unknown,origin:string,now=Date.now(),confirm=false){
 if(typeof tier!=='string'||!(paidTiers as string[]).includes(tier))throw new HttpError(400,'Choose Latte or Affogato.');
 if(typeof interval!=='string'||!(intervals as string[]).includes(interval))throw new HttpError(400,'Choose monthly or annual billing.');
 const want=tier as PaidTier;let subs=await heldBy(db,account.id,now);
 // A renewal date passed with no word from Dodo, a payment still pending, a card on hold: re-read
 // those first (five seconds at most), so a missed webhook never sells a second subscription or
 // refuses a paid-up one.
 const stale=subs.filter(s=>!s.live&&!s.refunded&&(s.status==='active'||s.status==='past_due'||(s.status==='pending'||s.status==='on_hold')&&s.paid_until>now-30*DAY_MS)).slice(0,3);
 if(stale.length){const quick={...c,deadline:Date.now()+5000};for(const s of stale)await syncSubscription(db,quick,s.id,{account:account.id}).catch(e=>note('dodo_recover_failed',{subscription:s.id,reason:why(e)}));subs=await heldBy(db,account.id,now);}
 // A failed renewal is fixed by updating the card, not by buying the plan a second time.
 const failed=subs.find(s=>(s.status==='on_hold'||s.status==='past_due')&&s.paid_until>now-30*DAY_MS);
 if(failed)throw new HttpError(409,`Your last ${tiers[failed.tier].name} payment did not go through. Update your card from Billing to carry on.`);
 if(subs.some(s=>s.status==='paused'))throw new HttpError(409,'Your plan is paused. Resume it from Billing.');
 if(subs.some(s=>s.status==='pending'&&s.anchor>now-2*DAY_MS))throw new HttpError(409,'Your last payment is still being confirmed. Your plan appears here as soon as it clears.');
 const top=subs.filter(s=>s.live&&s.status==='active').sort((a,b)=>rank(b.tier)-rank(a.tier))[0];
 if(top&&rank(top.tier)>=rank(want))throw new HttpError(409,top.tier===want?'You already have this plan. Manage it from Billing.':`You already have ${tiers[top.tier].name}. Change plans from Billing.`);
 // Refunded but still billing in Dodo: neither a second subscription nor a change in place, which would charge the card for a period that was given back.
 const refunded=subs.find(s=>s.refunded&&s.status==='active');
 if(refunded)throw new HttpError(409,`Your ${tiers[refunded.tier].name} payment was refunded, so that plan is off for now. Manage it from Billing, or write to ${offer.contact}, before choosing a plan again.`);
 if(subs.some(s=>s.live&&(s.status==='cancelled'||s.status==='expired')&&rank(s.tier)>=rank(want)))throw new HttpError(409,'Your plan is cancelled but stays on until the end of the period you paid for. You can choose it again once that ends.');
 if(top)return confirm?{changed:await changePlan(db,c,account,top,want,interval as Interval,now)}:{confirm:await previewChange(c,top,want,interval as Interval)};
 return {url:await openCheckout(db,c,account,want,interval as Interval,origin,now)};
}
async function openCheckout(db:D1Database,c:Dodo,account:Account,tier:PaidTier,interval:Interval,origin:string,now:number){
 const result=await dodo<{session_id?:string;checkout_url?:string}>(c,'/checkouts',{method:'POST',body:{
  product_cart:[{product_id:productFor(c,tier,interval),quantity:1}],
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
/** The one change-plan request, previewed and made alike. The same billing interval keeps the renewal
 *  date and charges the difference for the time left. Dodo cannot keep the cycle across intervals (a
 *  shorter one is refused, a longer one resets anyway), so those say so: prorated from today, with a
 *  new renewal date, which the quote shows. The old plan stays in place if the charge fails. */
const changeBody=(c:Dodo,from:Held,tier:PaidTier,interval:Interval)=>({product_id:productFor(c,tier,interval),quantity:1,proration_billing_mode:from.interval===interval?'prorated_immediately_keep_cycle':'prorated_immediately',on_payment_failure:'prevent_change'});
const REFUSALS={409:'An upgrade is already being processed. It appears here as soon as the payment clears.',422:'This plan cannot be changed in place right now. Manage it from Billing.'};
type Preview={immediate_charge?:{summary?:{total_amount?:unknown;currency?:unknown}};new_plan?:{next_billing_date?:string}};
/** What the change would charge today and when the plan would next renew, from Dodo's own preview. */
async function previewChange(c:Dodo,from:Held,tier:PaidTier,interval:Interval){
 const p=await dodo<Preview>(c,`/subscriptions/${encodeURIComponent(from.id)}/change-plan/preview`,{method:'POST',body:changeBody(c,from,tier,interval),refusals:REFUSALS});
 const amount=p.immediate_charge?.summary?.total_amount,currency=p.immediate_charge?.summary?.currency,renews=Date.parse(p.new_plan?.next_billing_date||'');
 if(typeof amount!=='number'||!Number.isInteger(amount)||amount<0||typeof currency!=='string'||!/^[A-Z]{3}$/.test(currency))throw new HttpError(502,'The upgrade price could not be confirmed. Nothing was charged.');
 return {from:from.tier,tier,interval,amount,currency,renews:Number.isFinite(renews)?renews:null};
}
/** Moves a paid-up subscription to another product in place, once the customer has seen the charge.
 *  One change per subscription at a time: two tabs confirming together make one request to Dodo. */
async function changePlan(db:D1Database,c:Dodo,account:Account,from:Held,tier:PaidTier,interval:Interval,now:number){
 const claim=`change:${from.id}`;
 if(!await db.prepare(`INSERT INTO checkouts(id,account_id,tier,interval,status,subscription_id,checked_at,created_at) VALUES(?1,?2,?3,?4,'open',?5,?6,?6)
  ON CONFLICT(id) DO UPDATE SET tier=excluded.tier,interval=excluded.interval,status='open',checked_at=excluded.checked_at,created_at=excluded.created_at WHERE checkouts.status<>'open' OR checkouts.created_at<?6-120000 RETURNING id`)
  .bind(claim,account.id,tier,interval,from.id,now).first())throw new HttpError(409,REFUSALS[409]);
 const mode=changeBody(c,from,tier,interval).proration_billing_mode;
 // Only Dodo's own refusal frees the claim. "Already pending", a timeout or a 5xx may mean the change is
 // under way, so the claim stays open and recovery follows it until the new plan shows.
 try{await dodo(c,`/subscriptions/${encodeURIComponent(from.id)}/change-plan`,{method:'POST',body:changeBody(c,from,tier,interval),refusals:REFUSALS});}
 catch(e){if(e instanceof HttpError&&e.message===REFUSALS[422])await db.prepare("UPDATE checkouts SET status='failed' WHERE id=?").bind(claim).run();throw e;}
 note('dodo_plan_change',{subscription:from.id,from:from.tier,to:tier,interval,mode});
 // The change applies once the charge clears, so this read may still show the old plan. Until it shows
 // the new one, recovery re-reads it, in case the plan_changed webhook never arrives.
 const synced=await syncSubscription(db,c,from.id,{account:account.id}).catch(()=>null);
 if(synced?.tier===tier&&synced.status==='active')await db.prepare("UPDATE checkouts SET status='linked' WHERE id=?").bind(claim).run();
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
 *  (session, then payment, then subscription) until that subscription is past pending, an upgrade in
 *  place is re-read until it shows, and a renewal that has come due, a payment still pending or a
 *  card on hold is re-read. Each row is claimed before Dodo is called, so polling never multiplies
 *  calls, and an abandoned checkout is checked less often as it ages. `force` (the return page and
 *  "check now") skips that wait for checkouts opened in the last hour; `budget` caps the whole pass,
 *  so a slow Dodo never holds up a page. Granting stays idempotent: credits follow the stored subscription. */
export async function recover(db:D1Database,c:Dodo,account:string,{now=Date.now(),force=false,budget=0}:{now?:number;force?:boolean;budget?:number}={}){
 const d:Dodo=budget?{...c,deadline:Date.now()+budget}:c,late=()=>!!d.deadline&&Date.now()>=d.deadline;
 const fresh=force?now-3600000:now+1,recheck=now-(force?60000:600000);
 const [open,due]=await Promise.all([
  db.prepare("SELECT id,tier,subscription_id FROM checkouts WHERE account_id=?1 AND status='open' AND created_at>?2 AND (created_at>?3 OR checked_at<=?4-MAX(20000,(?4-created_at)/10)) ORDER BY created_at DESC LIMIT 3").bind(account,now-2*DAY_MS,fresh,now).all<{id:string;tier:string;subscription_id:string|null}>(),
  db.prepare("SELECT id FROM subscriptions WHERE account_id=?1 AND ((status IN ('active','past_due') AND paid_until<?2) OR (status IN ('pending','on_hold') AND paid_until>?2-?3)) AND checked_at<?4 LIMIT 3").bind(account,now,30*DAY_MS,recheck).all<{id:string}>()]);
 let synced=0;const seen=new Set<string>();
 for(const {id,tier,subscription_id:changing} of open.results){if(late())break;try{
  if(!await db.prepare('UPDATE checkouts SET checked_at=?1 WHERE id=?2 AND (created_at>?3 OR checked_at<=?1-MAX(20000,(?1-created_at)/10)) RETURNING id').bind(now,id,fresh).first())continue;
  if(changing){seen.add(changing);const r=await syncSubscription(db,d,changing,{account});if(r?.tier===tier&&r.status==='active'){await db.prepare("UPDATE checkouts SET status='linked' WHERE id=?").bind(id).run();synced++;}continue;}
  const session=await dodo<{payment_id?:string|null;payment_status?:string|null}>(d,`/checkouts/${encodeURIComponent(id)}`);
  if(typeof session.payment_id!=='string'||!ID.test(session.payment_id))continue;// Still at checkout.
  const payment=await dodo<{subscription_id?:string|null}>(d,`/payments/${encodeURIComponent(session.payment_id)}`);
  const r=typeof payment.subscription_id==='string'?(seen.add(payment.subscription_id),await syncSubscription(db,d,payment.subscription_id,{account,trusted:true})):null;
  // Linked, and left alone, only once Dodo has settled it. A payment still processing (UPI, netbanking) or
  // one that failed stays open and is traced again: a retry in the same session is a new payment.
  if(r&&r.status!=='pending'&&r.status!=='failed'){
   await db.prepare("UPDATE checkouts SET status='linked',subscription_id=? WHERE id=?").bind(payment.subscription_id,id).run();synced++;
   note('dodo_recovered',{checkout:id,subscription:payment.subscription_id});
  }
 }catch(e){note('dodo_recover_failed',{checkout:id,reason:why(e)});}}
 for(const {id} of due.results){if(late()||seen.has(id))continue;try{
  if(!await db.prepare('UPDATE subscriptions SET checked_at=? WHERE id=? AND checked_at<? RETURNING id').bind(now,id,recheck).first())continue;
  if(await syncSubscription(db,d,id,{account}))synced++;
 }catch(e){note('dodo_recover_failed',{subscription:id,reason:why(e)});}}
 return synced;
}
/** Whether the account behind a wallet has a Dodo customer (so Billing can open, whatever the plan's
 *  state) and whether its latest subscription is waiting on a failed payment. */
export async function billingFor(db:D1Database,wallet:string){
 const row=await db.prepare(`SELECT (SELECT s.customer_id FROM subscriptions s JOIN accounts a ON a.id=s.account_id WHERE a.wallet_id=?1 AND s.customer_id<>'' ORDER BY s.updated_at DESC LIMIT 1) AS customer,
  (SELECT s.status FROM subscriptions s JOIN accounts a ON a.id=s.account_id WHERE a.wallet_id=?1 ORDER BY s.updated_at DESC LIMIT 1) AS status`).bind(wallet).first<{customer:string|null;status:string|null}>();
 return {customer:row?.customer||'',issue:row?.status==='on_hold'||row?.status==='past_due'?row.status:null};
}

type Payment={payment_id?:string;subscription_id?:string|null;refund_status?:string|null;created_at?:string;disputes?:{dispute_status?:string}[]|null};
/** A dispute holds spending while it is open and lifts when it ends. A full refund, or a dispute the
 *  customer wins, ends what that payment paid for: the plan for that period, and the credits from it
 *  that were not used yet. Credits already used stay used, nothing else is locked, and the billing
 *  portal stays reachable throughout. A partial refund is goodwill and changes nothing. Dispute events
 *  can arrive out of order, so the payment's own list of disputes decides whether one is still open. */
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
async function release(db:D1Database,paymentId:string,found:string|null){
 // The wallet recorded with the hold, not whoever the payment maps to now.
 const wallet=(await db.prepare('SELECT wallet_id FROM payment_holds WHERE payment_id=?').bind(paymentId).first<{wallet_id:string|null}>())?.wallet_id||found;
 await db.batch([
  db.prepare('DELETE FROM payment_holds WHERE payment_id=?').bind(paymentId),
  // Another open dispute on the same wallet keeps it held.
  db.prepare('UPDATE wallets SET blocked=EXISTS(SELECT 1 FROM payment_holds h WHERE h.wallet_id=wallets.id) WHERE id=?').bind(wallet||''),
 ]);
}
async function revoke(db:D1Database,paymentId:string,payment:Payment,wallet:string|null,now=Date.now()){
 const sub=payment.subscription_id?await db.prepare('SELECT id,interval,paid_until,anchor FROM subscriptions WHERE id=?').bind(payment.subscription_id).first<{id:string;interval:Interval;paid_until:number;anchor:number}>():null;
 // Only the payment that opened the current period ends it: one made at its start, with a few days for a
 // retried renewal. An older month's payment, or one made mid-period (an upgrade's prorated charge),
 // changes nothing now; it is logged, and the plan the customer paid for stays.
 const paidAt=Date.parse(payment.created_at||''),start=sub?addMonths(sub.paid_until,sub.interval==='year'?-12:-1):0;
 const current=!!sub&&(!Number.isFinite(paidAt)||(paidAt>=start-DAY_MS&&paidAt<=start+3*DAY_MS));
 // That period's months only (sub:<id>:<month>:<tier>, from the month it opened): the month before it, still live as
 // carried-over credits, was paid by an earlier payment.
 const prefix=`sub:${sub?.id}:`,first=sub?cycle(sub.anchor,start+DAY_MS).k:0;
 const statements=[db.prepare(`UPDATE grants SET credits=MIN(credits,(SELECT COUNT(*) FROM jobs j WHERE j.grant_id=grants.payment_id AND j.status IN ('reserved','complete')))
  WHERE wallet_id=? AND expires>? AND (payment_id=?${current?' OR substr(payment_id,1,?)=? AND CAST(substr(payment_id,?) AS INTEGER)>=?':''})`).bind(wallet||'',now,paymentId,...(current?[prefix.length,prefix,prefix.length+1,first]:[]))];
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
  if(OPEN.includes(type)||CLEARED.includes(type)||LOST.includes(type)){
   // The event type decides only while Dodo lists no dispute on the payment yet.
   const listed=Array.isArray(payment.disputes)&&payment.disputes.length?payment.disputes.map(x=>x?.dispute_status):null;
   const open=listed?listed.some(x=>x==='dispute_opened'||x==='dispute_challenged'):OPEN.includes(type);
   if(open){await hold(db,id,type,wallet);note('dodo_hold',{type,payment:id,wallet:!!wallet});}else{await release(db,id,wallet);note('dodo_release',{type,payment:id});}
   if(!LOST.includes(type))return open?{held:true}:{released:true};
   const revoked=await revoke(db,id,payment,wallet);note('dodo_revoke',{type,payment:id,revoked});return {...open?{held:true}:{released:true},revoked};
  }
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
