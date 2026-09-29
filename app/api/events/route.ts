import {database,ipLimit,setting} from '@/lib/commerce/runtime';
import {bodyJson,failure,json,sameOrigin,HttpError} from '@/lib/security/http';
import {count,isEvent,isRef} from '@/lib/studio/referrals';
import {recordVisit} from '@/lib/telemetry/visitor';
import {walletFor} from '@/lib/commerce/ledger';
/** Anonymous funnel counter: {event, ref?} increments one daily aggregate. */
export async function POST(request:Request){
 try{
  sameOrigin(request,setting('SITE_ORIGIN'));await ipLimit(request,'events',60);
  const body=await bodyJson(request,512);
  if(!isEvent(body.event))throw new HttpError(400,'Unknown event.');
  if(body.ref!==undefined&&!isRef(body.ref))throw new HttpError(400,'Unknown source.');
  await count(database(),body.ref??'direct',body.event);
  // A page view also counts coarse Cloudflare context (country, device, data centre) in daily totals.
  if(body.event==='visit'){const signedIn=await walletFor(database(),request).then(()=>true,()=>false);try{await recordVisit(database(),request,signedIn);}catch(e){console.error('visit metrics not recorded '+(e instanceof Error?e.message:String(e)));}}
  return json({ok:true});
 }catch(e){return failure(e);}
}
