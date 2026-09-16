import {generateArchitecture} from '@/lib/architecture/generate';
import {MAX_CHARS} from '@/lib/architecture/model';
import {database,setting,ready,ipLimit,rateLimit} from '@/lib/commerce/runtime';
import {walletFor,reserve,finish} from '@/lib/commerce/ledger';
import {sameOrigin,bodyJson,json,failure,HttpError} from '@/lib/security/http';
export async function POST(request:Request){
 let job:string|undefined;
 try{
  sameOrigin(request,setting('SITE_ORIGIN'));
  if(!ready())throw new HttpError(503,'Custom generation opens when checkout is connected. Try a free example below.');
  if(setting('GENERATIONS_PAUSED')==='true')throw new HttpError(503,'Generation is temporarily paused. Your credits are safe.');
  const db=database(),wallet=await walletFor(db,request);
  await ipLimit(request,'generate',30);await rateLimit(db,`generate:${wallet.id}`,6,600);await rateLimit(db,`generate-day:${wallet.id}`,120,86400);
  const body=await bodyJson(request,330000);
  if(typeof body.document!=='string'||body.document.trim().length<80||body.document.length>MAX_CHARS)throw new HttpError(400,'Use an architecture overview between 80 and 80,000 characters.');
  const key=setting('OPENAI_API_KEY');if(!key)throw new HttpError(503,'Generation is temporarily unavailable. Your credits are safe.');
  job=await reserve(db,wallet.id,body.requestId);
  let result;try{result=await generateArchitecture(body.document,key);}catch{throw new HttpError(422,'We could not generate a usable diagram. Your credit has been released. Review the document and try again.');}
  if(!await finish(db,job,true))throw new HttpError(409,'This request expired. Your credit was released; please try again.');
  job=undefined;return json(result);
 }catch(e){if(job){try{await finish(database(),job,false);}catch{/* Lease cleanup releases the reservation after five minutes. */}}return failure(e);}
}
