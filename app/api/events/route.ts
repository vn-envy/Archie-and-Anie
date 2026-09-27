import {database,ipLimit,setting} from '@/lib/commerce/runtime';
import {bodyJson,failure,json,sameOrigin,HttpError} from '@/lib/security/http';
import {count,isEvent,isRef} from '@/lib/studio/referrals';
/** Anonymous funnel counter: {event, ref?} increments one daily aggregate. */
export async function POST(request:Request){
 try{
  sameOrigin(request,setting('SITE_ORIGIN'));await ipLimit(request,'events',60);
  const body=await bodyJson(request,512);
  if(!isEvent(body.event))throw new HttpError(400,'Unknown event.');
  if(body.ref!==undefined&&!isRef(body.ref))throw new HttpError(400,'Unknown source.');
  await count(database(),body.ref??'direct',body.event);
  return json({ok:true});
 }catch(e){return failure(e);}
}
