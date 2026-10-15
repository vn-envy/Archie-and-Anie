import {database,setting,dodoBilling} from '@/lib/commerce/runtime';
import {applyEvent,note} from '@/lib/commerce/subscriptions';
import {boundedText,verifyWebhook,json,failure,HttpError} from '@/lib/security/http';
/** Signed with Standard Webhooks. The body only says which subscription or payment to re-read;
 *  applyEvent fetches the authoritative object from Dodo before changing anything. Stays on while
 *  sales are paused, so renewals, cancellations and refunds keep syncing for existing subscribers. */
export async function POST(request:Request){
 const delivery=(request.headers.get('webhook-id')||'').slice(0,100)||null;let type:string|null=null;
 try{
  const secret=setting('DODO_PAYMENTS_WEBHOOK_KEY');if(!secret)throw new HttpError(503,'Payment verification is not configured.');
  const raw=await boundedText(request,65536);await verifyWebhook(raw,request.headers,secret);
  let event;try{event=JSON.parse(raw);}catch{throw new HttpError(400,'Invalid webhook body.');}
  type=typeof event?.type==='string'?event.type.slice(0,60):null;
  const result=await applyEvent(database(),dodoBilling(),event);
  note('dodo_webhook',{type,delivery,result:Object.keys(result)});
  return json({received:true,...result});
 }catch(e){
  // Every rejection is logged with what finds the delivery in Dodo's logs, never the body.
  console.error(JSON.stringify({event:'dodo_webhook_rejected',status:e instanceof HttpError?e.status:503,reason:e instanceof Error?e.message:String(e),type,delivery}));
  return failure(e);
 }
}
