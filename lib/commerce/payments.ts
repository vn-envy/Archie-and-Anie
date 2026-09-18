import {HttpError} from '../security/http.ts';
type Payment={payment_id?:unknown;business_id?:unknown;status?:unknown;currency?:unknown;total_amount?:unknown;tax?:unknown;metadata?:{order_id?:unknown};product_cart?:{product_id?:unknown;quantity?:unknown}[];refund_status?:unknown;refunds?:unknown[];disputes?:unknown[]};
export async function applyPayment(db:D1Database,event:{type?:unknown;business_id?:unknown;data?:Payment},business:string){
 if(event.business_id!==business)throw new HttpError(401,'Wrong payment business.');
 const data=event.data;if(!data||typeof data.payment_id!=='string'||data.payment_id.length>200)throw new HttpError(400,'Missing payment identifier.');
 if(event.type==='refund.succeeded'||typeof event.type==='string'&&event.type.startsWith('dispute.')){
  await db.batch([db.prepare('INSERT OR IGNORE INTO payment_holds(payment_id,reason,created_at) VALUES(?,?,?)').bind(data.payment_id,String(event.type),Date.now()),db.prepare('UPDATE wallets SET blocked=1 WHERE id IN (SELECT wallet_id FROM grants WHERE payment_id=?)').bind(data.payment_id)]);return;
 }
 if(event.type!=='payment.succeeded')return;
 if(data.business_id!==business||data.status!=='succeeded'||data.currency!=='USD'||!Number.isInteger(data.total_amount)||typeof data.total_amount!=='number'||(data.tax!=null&&(!Number.isInteger(data.tax)||typeof data.tax!=='number'||data.tax<0))||typeof data.metadata?.order_id!=='string')throw new HttpError(400,'Payment could not be verified.');
 const order=await db.prepare('SELECT * FROM orders WHERE id=?').bind(data.metadata.order_id).first<{id:string;wallet_id:string;product_id:string;cents:number;credits:number;expiry_days:number}>();
 if(!order)throw new HttpError(400,'Unknown purchase.');
 if(!Number.isInteger(order.expiry_days)||(order.expiry_days<1&&order.expiry_days!==-1)||order.expiry_days>3650)throw new HttpError(400,'Purchase is missing its credit term.');
 if(data.product_cart?.length!==1||data.product_cart[0].product_id!==order.product_id||data.product_cart[0].quantity!==1||data.total_amount-Number(data.tax||0)!==order.cents)throw new HttpError(400,'Payment does not match the selected pack.');
 if(data.refund_status||data.refunds?.length||data.disputes?.length){await db.prepare('INSERT OR IGNORE INTO payment_holds(payment_id,reason,created_at) VALUES(?,?,?)').bind(data.payment_id,'payment-review',Date.now()).run();}
 await db.batch([
  db.prepare('INSERT INTO grants(payment_id,order_id,wallet_id,credits,expires,created_at) VALUES(?,?,?,?,?,?) ON CONFLICT DO NOTHING').bind(data.payment_id,order.id,order.wallet_id,order.credits,order.expiry_days>0?Date.now()+order.expiry_days*86400000:253402300799000,Date.now()),
  db.prepare('UPDATE wallets SET blocked=1 WHERE id=? AND EXISTS(SELECT 1 FROM payment_holds WHERE payment_id=?)').bind(order.wallet_id,data.payment_id),
 ]);
}
