import {database,setting,dodo} from '@/lib/commerce/runtime';
import {applyEvent} from '@/lib/commerce/subscriptions';
import {boundedText,verifyWebhook,json,failure,HttpError} from '@/lib/security/http';
/** Signed with Standard Webhooks. The body only says which subscription or payment to re-read;
 *  applyEvent fetches the authoritative object from Dodo before changing anything. */
export async function POST(request:Request){try{
 const secret=setting('DODO_PAYMENTS_WEBHOOK_KEY');if(!secret)throw new HttpError(503,'Payment verification is not configured.');
 const raw=await boundedText(request,65536);await verifyWebhook(raw,request.headers,secret);
 let event;try{event=JSON.parse(raw);}catch{throw new HttpError(400,'Invalid webhook body.');}
 return json({received:true,...await applyEvent(database(),dodo(),event)});
 }catch(e){return failure(e);}}
