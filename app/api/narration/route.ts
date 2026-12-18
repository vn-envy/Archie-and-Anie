import {narrationAvailable,prepareNarration} from '@/lib/architecture/narration';
import {canGenerate,database,ipLimit,rateLimit,setting} from '@/lib/commerce/runtime';
import {planFor,walletFor} from '@/lib/commerce/ledger';
import {bodyJson,failure,HttpError,json,sameOrigin} from '@/lib/security/http';

/** Narration has its own allowance. A sales pause keeps existing subscriptions in force. */
export async function POST(request:Request){
 try{
  sameOrigin(request,setting('SITE_ORIGIN'));
  if(!canGenerate()||!narrationAvailable(setting))throw new HttpError(503,'AI narration is unavailable. You can still edit and download captions.');
  await ipLimit(request,'narration',30);
  // Check the session and paid entitlement after the upload. A slow request should not
  // retain access if a refund or wallet hold arrives before the body does.
  const body=await bodyJson(request,48*1024);
  const db=database(),wallet=await walletFor(db,request);
  // planFor joins the signed-in wallet's account to a live, non-refunded subscription.
  const {tier}=await planFor(db,wallet.id);
  if(tier!=='latte'&&tier!=='affogato')throw new HttpError(403,'AI narration requires Latte or Affogato.');
  const narrate=prepareNarration(setting,body);
  try{await rateLimit(db,`narration:${wallet.id}`,5,86400);}
  catch(error){
   if(error instanceof HttpError&&error.status===429)throw new HttpError(429,'You have used all five narration requests for today. They reset at midnight UTC.');
   throw error;
  }
  return json(await narrate(request.signal));
 }catch(error){return failure(error);}
}
