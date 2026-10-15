import {generationStream} from '@/lib/security/generation-stream';
import {generateWithFallback,transcribeWithFallback} from '@/lib/architecture/provider';
import {budgetFrom} from '@/lib/architecture/budget';
import {claudeFrom} from '@/lib/architecture/claude';
import {checkImage,MAX_IMAGE_BYTES} from '@/lib/architecture/image';
import {MAX_CHARS} from '@/lib/architecture/model';
import {database,setting,ready,canGenerate,ipLimit,rateLimit} from '@/lib/commerce/runtime';
import {walletFor,reserve,finish,saveResult,replayResult,creditSummary,recordJob,planFor} from '@/lib/commerce/ledger';
import {tiers} from '@/lib/commerce/offer';
import {sameOrigin,bodyJson,json,failure,HttpError} from '@/lib/security/http';
export async function POST(request:Request){
 let job:string|undefined;
 try{
  sameOrigin(request,setting('SITE_ORIGIN'));
  if(!canGenerate())throw new HttpError(503,'Generation is not available yet. Try a free example below.');
  if(setting('GENERATIONS_PAUSED')==='true')throw new HttpError(503,'Generation is temporarily paused. Your credits are safe.');
  const db=database(),wallet=await walletFor(db,request);
  await ipLimit(request,'generate',30);await rateLimit(db,`generate:${wallet.id}`,6,600);await rateLimit(db,`generate-day:${wallet.id}`,120,86400);
  // Sized for an image at the 4MB cap once base64 inflates it by a third; the stream is
  // still bounded and cancelled mid-flight, and the image's own byte cap is enforced below.
  const body=await bodyJson(request,MAX_IMAGE_BYTES*4/3+260000);
  const fromImage=body.image!==undefined&&body.image!==null;
  if(!fromImage&&(typeof body.document!=='string'||body.document.trim().length<80||body.document.length>MAX_CHARS))throw new HttpError(400,'Use an architecture overview between 80 and 80,000 characters.');
  // GPT-6 Luna reads images and extracts; TypeSafe Jev verifies evidence on the full-graph path.
  // With MODEL_PROVIDER=claude, Claude leads both and Luna is the fallback, so its key stays required.
  const keys={openai:setting('OPENAI_API_KEY'),typesafe:setting('TYPESAFE_API_KEY')},claude=claudeFrom(setting);
  if(fromImage&&!keys.openai)throw new HttpError(503,'Reading diagrams from images is not switched on. Paste your architecture as text instead.');
  // The image is checked before a credit is reserved, so a bad upload never costs anything.
  if(fromImage){try{checkImage(body.image);}catch(e){throw new HttpError(400,e instanceof Error?e.message:'That image could not be read.');}}
  // A retry of a request that already succeeded returns the same diagram rather than charging again.
  const earlier=await replayResult(db,wallet.id,body.requestId);if(earlier)return json(earlier);
  // As many diagrams may draw at once as the plan has studio tabs; before plans are on sale, the studio is fully open.
  const parallel=ready()?tiers[(await planFor(db,wallet.id)).tier].parallel:tiers.affogato.parallel;
  job=await reserve(db,wallet.id,body.requestId,parallel);
  const reservedJob=job,started=Date.now(),input:'text'|'image'=fromImage?'image':'text';
  return generationStream(async (signal,build)=>{
  try{
  const deadline=AbortSignal.any([signal,AbortSignal.timeout(240000)]);
  // One budget spans image reading, extraction, its repair, verification and the fallback.
  const budget=budgetFrom(setting);
  let result:any;try{
   // An image becomes a numbered observation list first, so the extraction that follows has
   // real lines to cite and the grounding guarantee is unchanged.
   let document:string=typeof body.document==='string'?body.document:'',vision;
   if(fromImage){const read=await transcribeWithFallback(body.image,keys,deadline,budget,claude);document=read.document;vision=read.usage;}
   result=await generateWithFallback(document,keys,deadline,undefined,budget,{extractor:setting('EXTRACTOR')==='compact'?'compact':'legacy',emit:build,claude});
   if(vision){result.usage={...result.usage,costUsd:result.usage.costUsd+vision.costUsd};result.vision=vision;result.transcript=document;}
   result.budget=budget.report;
  }catch(e:any){
   // Only validation exhaustion carries usage; anything else failed before the model produced a graph.
   // The raw model output is deliberately not logged: it is derived from the customer's document.
   const usage=e?.usage,name=e?.name||'';
   await recordJob(db,reservedJob,{costUsd:usage?.costUsd,latencyMs:Date.now()-started,input,error:name==='TimeoutError'||name==='AbortError'?'timeout':!usage?'unavailable':'invalid'});
   console.error('generate failed '+JSON.stringify({wallet:wallet.id,job,name,usage,budget:budget.report,rawLength:typeof e?.raw==='string'?e.raw.length:0}));
   if(name==='TimeoutError'||name==='AbortError')throw new HttpError(504,'Generation took too long. Your credit has been released. Try a shorter document.');
   if(!usage)throw new HttpError(503,'Generation is temporarily unavailable. Your credit has been released. Please try again shortly.');
   throw new HttpError(422,'We could not generate a usable diagram. Your credit has been released. Review the document and try again.');
  }
  if(!await finish(db,reservedJob,true))throw new HttpError(409,'This request expired. Your credit was released; please try again.');
  await recordJob(db,reservedJob,{costUsd:result.usage?.costUsd,latencyMs:Date.now()-started,input});
  result.balance=(await creditSummary(db,wallet.id)).balance;
  const completed=reservedJob;job=undefined;
  // Replay is a convenience. A generation that succeeded is never failed because storing it did not.
  try{await saveResult(db,completed,wallet.id,String(body.requestId),JSON.stringify(result));}catch(e){console.error('result not stored for replay '+JSON.stringify({wallet:wallet.id,job:completed,detail:e instanceof Error?e.message:String(e)}));}
  return result;
  }catch(e){if(job){try{await finish(db,job,false);}catch{}}return await failure(e).json();}
  },request.signal);
 }catch(e){if(job){try{await finish(database(),job,false);}catch{/* Lease cleanup releases the reservation after five minutes. */}}return failure(e);}
}
