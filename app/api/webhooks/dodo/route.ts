import {database,setting} from '@/lib/commerce/runtime';
import {applyPayment} from '@/lib/commerce/payments';
import {boundedText,verifyWebhook,json,failure,HttpError} from '@/lib/security/http';
export async function POST(request:Request){try{
 const secret=setting('DODO_PAYMENTS_WEBHOOK_KEY'),business=setting('DODO_BUSINESS_ID');if(!secret||!business)throw new HttpError(503,'Payment verification is not configured.');
 const raw=await boundedText(request,65536);await verifyWebhook(raw,request.headers,secret);
 await applyPayment(database(),JSON.parse(raw),business);return json({received:true});
 }catch(e){return failure(e);}}
