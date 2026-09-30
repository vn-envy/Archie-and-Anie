import {HttpError,boundedText} from '../security/http.ts';
import {intervals,paidTiers,productSetting,rank,type Interval,type PaidTier} from './offer.ts';
import type {Account} from './accounts.ts';

/** Dodo subscriptions for Latte and Affogato. Two rules keep this safe with regional prices:
 *  - A webhook is only a nudge. The subscription is re-read from Dodo's API, so a forged or
 *    replayed body cannot grant anything, and the tier comes from our own product mapping.
 *  - Nothing is matched on amount. India's fixed rupee price, the PPP band and adaptive currency
 *    all change what a customer pays; what they bought is the product, and the product is ours.
 *  Credits are not granted here. The ledger issues each month's grant lazily from the stored
 *  subscription (ledger.topUp), so renewals, annual plans and late webhooks need no scheduler. */
export type Dodo={apiKey:string;mode:string;business:string;products:Record<string,string>};
export function dodoConfig(setting:(k:string)=>string):Dodo|null{
 const products:Record<string,string>={};
 for(const t of paidTiers)for(const i of intervals){const v=setting(productSetting(t,i));if(!v)return null;products[`${t}:${i}`]=v;}
 const apiKey=setting('DODO_PAYMENTS_API_KEY'),business=setting('DODO_BUSINESS_ID'),mode=setting('DODO_PAYMENTS_ENVIRONMENT')||'test_mode';
 if(!apiKey||!business||!['test_mode','live_mode'].includes(mode))return null;
 return {apiKey,mode,business,products};
}
const base=(c:Dodo)=>`https://${c.mode==='live_mode'?'live':'test'}.dodopayments.com`;
async function dodo<T>(c:Dodo,path:string,init?:{method?:string;body?:unknown}):Promise<T>{
 const response=await fetch(base(c)+path,{method:init?.method||'GET',headers:{Authorization:`Bearer ${c.apiKey}`,'Content-Type':'application/json'},body:init?.body?JSON.stringify(init.body):undefined,signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw new HttpError(502,'The payment provider did not respond. Nothing was charged.');
 return JSON.parse(await boundedText(response,262144)) as T;
}
export const tierOf=(c:Dodo,product:unknown)=>{for(const [k,v] of Object.entries(c.products))if(v===product){const [tier,interval]=k.split(':');return {tier:tier as PaidTier,interval:interval as Interval};}return null;};

/** Opens a hosted checkout for a tier, in US dollars. Taxes are added by Dodo where they apply. */
export async function startCheckout(db:D1Database,c:Dodo,account:Account,tier:unknown,interval:unknown,origin:string){
 if(typeof tier!=='string'||!(paidTiers as string[]).includes(tier))throw new HttpError(400,'Choose Latte or Affogato.');
 if(typeof interval!=='string'||!(intervals as string[]).includes(interval))throw new HttpError(400,'Choose monthly or annual billing.');
 const current=await db.prepare("SELECT tier FROM subscriptions WHERE account_id=? AND status IN ('active','past_due','on_hold','pending')").bind(account.id).all<{tier:PaidTier}>();
 if(current.results.some(s=>rank(s.tier)>=rank(tier as PaidTier)))throw new HttpError(409,'You already have this plan. Manage it from Billing.');
 const product=c.products[`${tier}:${interval}`];
 const result=await dodo<{checkout_url?:string}>(c,'/checkouts',{method:'POST',body:{
  product_cart:[{product_id:product,quantity:1}],
  ...(account.email?{customer:{email:account.email,name:account.name||account.email}}:{}),
  // One price in US dollars everywhere: no currency switching at checkout.
  feature_flags:{allow_currency_selection:false,allow_discount_code:true},
  return_url:`${origin}/?billing=returned#studio`,
  metadata:{account_id:account.id},
 }});
 const url=new URL(result.checkout_url||'');
 if(url.protocol!=='https:'||!(c.mode==='live_mode'?['checkout.dodopayments.com']:['test.checkout.dodopayments.com','test.dodopayments.com']).includes(url.hostname))throw new HttpError(502,'Invalid checkout response.');
 return url.href;
}

type Subscription={subscription_id?:string;status?:string;product_id?:string;created_at?:string;next_billing_date?:string;metadata?:Record<string,unknown>;customer?:{customer_id?:string}};
const STATUSES=['pending','active','on_hold','paused','cancelled','failed','expired','past_due'];
/** Re-reads one subscription from Dodo and stores what it says. */
export async function syncSubscription(db:D1Database,c:Dodo,id:unknown){
 if(typeof id!=='string'||!/^[A-Za-z0-9_-]{1,120}$/.test(id))throw new HttpError(400,'Missing subscription identifier.');
 const s=await dodo<Subscription>(c,`/subscriptions/${encodeURIComponent(id)}`);
 if(s.subscription_id!==id||!STATUSES.includes(String(s.status)))throw new HttpError(400,'Subscription could not be verified.');
 const plan=tierOf(c,s.product_id);if(!plan)return null;// Not one of ours (another product on the same business).
 const anchor=Date.parse(s.created_at||''),paidUntil=Date.parse(s.next_billing_date||'');
 if(!Number.isFinite(anchor)||!Number.isFinite(paidUntil))throw new HttpError(400,'Subscription dates could not be read.');
 const known=await db.prepare('SELECT account_id FROM subscriptions WHERE id=?').bind(id).first<{account_id:string}>();
 const claimed=typeof s.metadata?.account_id==='string'?s.metadata.account_id:null;
 const account=known?.account_id??(claimed&&await db.prepare('SELECT id FROM accounts WHERE id=?').bind(claimed).first<{id:string}>()?claimed:null);
 if(!account)throw new HttpError(400,'Subscription is not linked to an account.');
 await db.prepare(`INSERT INTO subscriptions(id,account_id,customer_id,product_id,tier,interval,status,anchor,paid_until,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)
  ON CONFLICT(id) DO UPDATE SET customer_id=excluded.customer_id,product_id=excluded.product_id,tier=excluded.tier,interval=excluded.interval,status=excluded.status,paid_until=excluded.paid_until,updated_at=excluded.updated_at`)
  .bind(id,account,s.customer?.customer_id||'',s.product_id,plan.tier,plan.interval,s.status,anchor,paidUntil,Date.now()).run();
 return {account,...plan,status:s.status};
}

/** Holds the account behind a refunded or disputed payment until someone reviews it. */
async function hold(db:D1Database,c:Dodo,paymentId:string,reason:string){
 const payment=await dodo<{subscription_id?:string|null}>(c,`/payments/${encodeURIComponent(paymentId)}`).catch(()=>({subscription_id:null}));
 await db.batch([
  db.prepare('INSERT OR IGNORE INTO payment_holds(payment_id,reason,created_at) VALUES(?,?,?)').bind(paymentId,reason,Date.now()),
  db.prepare('UPDATE wallets SET blocked=1 WHERE id IN (SELECT wallet_id FROM grants WHERE payment_id=?)').bind(paymentId),
  db.prepare('UPDATE wallets SET blocked=1 WHERE id IN (SELECT a.wallet_id FROM accounts a JOIN subscriptions s ON s.account_id=a.id WHERE s.id=?)').bind(payment.subscription_id||''),
 ]);
}

export async function applyEvent(db:D1Database,c:Dodo,event:{type?:unknown;business_id?:unknown;data?:{subscription_id?:unknown;payment_id?:unknown}}){
 if(event.business_id!==c.business)throw new HttpError(401,'Wrong payment business.');
 const type=typeof event.type==='string'?event.type:'',data=event.data||{};
 if(type==='refund.succeeded'||type.startsWith('dispute.')){
  if(typeof data.payment_id!=='string'||!/^[A-Za-z0-9_-]{1,200}$/.test(data.payment_id))throw new HttpError(400,'Missing payment identifier.');
  await hold(db,c,data.payment_id,type);return {held:true};
 }
 if(type.startsWith('subscription.'))return {synced:await syncSubscription(db,c,data.subscription_id)};
 // A renewal payment carries its subscription; re-reading it moves paid_until forward.
 if(type==='payment.succeeded'&&typeof data.subscription_id==='string')return {synced:await syncSubscription(db,c,data.subscription_id)};
 return {ignored:type};
}

export async function portalLink(c:Dodo,customer:string,origin:string){
 if(!customer)throw new HttpError(404,'There is no billing account yet.');
 const r=await dodo<{link?:string}>(c,`/customers/${encodeURIComponent(customer)}/customer-portal/session?return_url=${encodeURIComponent(`${origin}/#studio`)}`,{method:'POST'});
 const url=new URL(r.link||'');if(url.protocol!=='https:')throw new HttpError(502,'Invalid billing portal response.');
 return url.href;
}
