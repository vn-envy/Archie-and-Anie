import {database,setting,ready,ipLimit,rateLimit} from '@/lib/commerce/runtime';
import {walletFor} from '@/lib/commerce/ledger';
import {plans,type PlanId} from '@/lib/commerce/offer';
import {sameOrigin,bodyJson,json,failure,HttpError,boundedText} from '@/lib/security/http';
export async function POST(request:Request){try{
 sameOrigin(request,setting('SITE_ORIGIN'));if(!ready())throw new HttpError(503,'Checkout is not connected yet.');
 const db=database(),wallet=await walletFor(db,request);if(!wallet.backed_up)throw new HttpError(409,'Save your wallet recovery code before purchasing credits.');
 await ipLimit(request,'checkout',10);await rateLimit(db,`checkout:${wallet.id}`,5,600);const body=await bodyJson(request);
 if(typeof body.plan!=='string'||!Object.hasOwn(plans,body.plan))throw new HttpError(400,'Choose a valid credit pack.');
 const plan=plans[body.plan as PlanId],productId=setting(`DODO_PRODUCT_${body.plan.toUpperCase()}`),id=crypto.randomUUID();
 const mode=setting('DODO_PAYMENTS_ENVIRONMENT')||'test_mode';if(!['test_mode','live_mode'].includes(mode))throw new HttpError(503,'Payment environment is not configured correctly.');
 await db.prepare('INSERT INTO orders(id,wallet_id,product_id,cents,credits,expiry_days,created_at) VALUES(?,?,?,?,?,?,?)').bind(id,wallet.id,productId,plan.cents,plan.credits,plan.days,Date.now()).run();
 const response=await fetch(`https://${mode==='live_mode'?'live':'test'}.dodopayments.com/checkouts`,{method:'POST',headers:{Authorization:`Bearer ${setting('DODO_PAYMENTS_API_KEY')}`,'Content-Type':'application/json'},body:JSON.stringify({billing_currency:'USD',feature_flags:{allow_currency_selection:false,allow_discount_code:false},product_cart:[{product_id:productId,quantity:1}],return_url:`${setting('SITE_ORIGIN')}/?checkout=returned#studio`,metadata:{order_id:id}}),signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw new HttpError(502,'Checkout could not be opened. No credits have been charged.');
 const result=JSON.parse(await boundedText(response,32768)) as {checkout_url?:string};const url=new URL(result.checkout_url||'');
 if(url.protocol!=='https:'||!(mode==='live_mode'?['checkout.dodopayments.com']:['test.checkout.dodopayments.com','test.dodopayments.com']).includes(url.hostname))throw new HttpError(502,'Invalid checkout response.');
 return json({url:url.href});
 }catch(e){return failure(e);}}
