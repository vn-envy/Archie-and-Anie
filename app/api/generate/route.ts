import {waitUntil} from 'cloudflare:workers';
import {generationStream} from '@/lib/security/generation-stream';
import {generateWithFallback,generateLessonWithFallback,transcribeWithFallback,stages} from '@/lib/architecture/provider';
import {draftWithFallback,lessonFor,scriptDocument,LESSON_COPY} from '@/lib/architecture/lesson';
import {finishExplain} from '@/lib/ir/explain';
import {budgetFrom} from '@/lib/architecture/budget';
import {claudeFrom,claudePaused,on} from '@/lib/architecture/claude';
import {LUNA_MODEL} from '@/lib/architecture/luna';
import {checkImage,MAX_IMAGE_BYTES} from '@/lib/architecture/image';
import {MAX_CHARS,UnusableInput,type Usage} from '@/lib/architecture/model';
import {database,setting,ready,canGenerate,ipLimit,rateLimit,humanCheck} from '@/lib/commerce/runtime';
import {walletFor,reserve,finish,saveResult,replayResult,creditSummary,recordJob,planFor,dailyCaps,rescueSpent} from '@/lib/commerce/ledger';
import {accountForWallet} from '@/lib/commerce/accounts';
import {tiers,ai} from '@/lib/commerce/offer';
import {sameOrigin,bodyJson,json,failure,HttpError} from '@/lib/security/http';
/** Why a generation failed, as one word: the job's telemetry, the structured log an alert keys on, and the
 *  message the studio shows. `cancelled` is the visitor leaving; `account` is the model provider's credit
 *  or key, which only the owner can fix. */
function reasonFor(e:unknown,left:boolean){
 const name=(e as {name?:string})?.name||'',reason=(e as {reason?:string})?.reason;
 if(left)return 'cancelled';
 if(name==='TimeoutError'||name==='AbortError')return 'timeout';
 if(e instanceof UnusableInput)return 'unusable';
 if(reason==='billing'||reason==='auth')return 'account';
 return (e as {usage?:Usage})?.usage?'invalid':'unavailable';
}
export async function POST(request:Request){
 let job:string|undefined;
 try{
  sameOrigin(request,setting('SITE_ORIGIN'));
  if(!canGenerate())throw new HttpError(503,'Generation is not available yet. Try a free example below.');
  // GENERATIONS_PAUSED: 'free' stops AI drawing on Espresso and any other value that is on ('true', 'TRUE', '1', 'yes')
  // stops all of it, before anything is reserved, so no credit is touched; instant sources never come here and keep drawing.
  const paused=setting('GENERATIONS_PAUSED').trim().toLowerCase();
  if(paused!=='free'&&on(paused))throw new HttpError(503,'Generation is temporarily paused. Your credits are safe.','paused');
  const db=database(),wallet=await walletFor(db,request);
  await ipLimit(request,'generate',30);await rateLimit(db,`generate:${wallet.id}`,6,600);await rateLimit(db,`generate-day:${wallet.id}`,120,86400);
  // Sized for an image at the 4MB cap once base64 inflates it by a third; the stream is
  // still bounded and cancelled mid-flight, and the image's own byte cap is enforced below.
  const body=await bodyJson(request,MAX_IMAGE_BYTES*4/3+260000).catch(e=>{throw e instanceof HttpError&&e.status===413?new HttpError(413,'This is over the size limit: a picture can be up to 4 MB and a document up to 80,000 characters. Resize the picture to about 1600 pixels on its longest side, or trim the document.'):e;});
  const fromImage=body.image!==undefined&&body.image!==null;
  // A lesson (EXPLAIN, D13) is read only for a viewer explainFor admits; for anyone else the key is ignored unread and the
  // body is answered exactly as before, so with the switch off this asks the database nothing more (D1b).
  const lesson=await lessonFor(body.lesson,setting,()=>accountForWallet(db,wallet.id));
  if(lesson&&(body.document!==undefined||fromImage))throw new HttpError(400,LESSON_COPY.both);
  if(!lesson&&!fromImage&&(typeof body.document!=='string'||body.document.trim().length<80))throw new HttpError(400,'Add at least 80 characters describing your components and how they connect.');
  // Said with the real length, so a long source is trimmed knowingly rather than cut off unseen. Graph
  // sources (Kubernetes, compose, Terraform, OpenAPI, Mermaid) are drawn instantly in the studio instead.
  if(!lesson&&!fromImage&&(body.document as string).length>MAX_CHARS)throw new HttpError(400,`This document is ${(body.document as string).length.toLocaleString('en-GB')} characters, and AI drawing reads up to ${MAX_CHARS.toLocaleString('en-GB')}. Trim it to the architecture overview, or split it in two.`);
  // GPT-6 Luna reads images and extracts; TypeSafe Jev verifies evidence on the full-graph path.
  // With MODEL_PROVIDER=claude, Claude leads both and Luna is the fallback, so its key stays required.
  const keys={openai:setting('OPENAI_API_KEY'),typesafe:setting('TYPESAFE_API_KEY')},configured=claudeFrom(setting);
  if(fromImage&&!keys.openai)throw new HttpError(503,'Reading diagrams from images is not switched on. Paste your architecture as text instead.');
  // The image is checked before a credit is reserved, so a bad upload never costs anything.
  if(fromImage){try{checkImage(body.image);}catch(e){throw new HttpError(400,e instanceof Error?e.message:'That image could not be read.');}}
  // A retry of a request that already succeeded returns the same diagram rather than charging again.
  const earlier=await replayResult(db,wallet.id,body.requestId);if(earlier)return json(earlier);
  // The plan sets what AI may cost and do (offer.ai: the cap per credit, the rescue, fair use) whether or not plans are
  // in force. As many diagrams may draw at once as it has studio tabs; before plans are in force, the studio is fully
  // open. Pausing sales changes neither.
  const plan=(await planFor(db,wallet.id)).tier,plans=ready(),parallel=tiers[plans?plan:'affogato'].parallel;
  // Espresso never calls Sonnet: with CLAUDE_MODEL=claude-sonnet-5-5, Haiku leads its drawings.
  const claude=configured&&plan==='espresso'&&configured.model!=='claude-haiku-5-5'?{...configured,model:'claude-haiku-5-5' as const}:configured;
  if(paused==='free'&&plan==='espresso')throw new HttpError(503,'Free AI drawing is paused for now. Your credits are safe; please try again later, or choose a plan to draw now.','paused');
  // Free drawing is what a script would farm, so it passes Turnstile now and then; a paying plan never does.
  if(!plans||plan==='espresso')await humanCheck(request,'generate',wallet.id);
  job=await reserve(db,wallet.id,body.requestId,parallel,dailyCaps(setting),{day:ai.fairUseDay[plan]});
  const reservedJob=job,started=Date.now(),input:'text'|'image'|'lesson'=lesson?'lesson':fromImage?'image':'text',what=lesson?'lesson':'document';
  // A paid plan's rescue may spend what is left of its month's allowance (none left sends it to Luna); Espresso never gets one.
  const rescueUsd=claude?.rescue&&ai.rescueUsdMonth[plan]>0?ai.rescueUsdMonth[plan]-await rescueSpent(db,wallet.id):undefined;
  // Who leads, until the provider says: Claude unless it is off or paused in this isolate.
  const lead0=claude&&!claudePaused()?'claude' as const:'luna' as const,leadModel=(lead:'claude'|'luna')=>lead==='claude'&&claude?claude.model:LUNA_MODEL;
  return generationStream(async (signal,build)=>{
  try{
  const deadline=AbortSignal.any([signal,AbortSignal.timeout(240000)]),opened=Date.now();
  // One budget spans image reading, extraction, its repair or rescue, verification and the fallback: the plan's
  // cap per credit, each call priced at the rate of the model it goes to.
  const budget=budgetFrom(setting,ai.perCreditUsd[plan]);
  // `pre` is the call before the extraction: a picture's reading, or a lesson's draft. What it billed is counted in the
  // result and in the job, failures included.
  let result:any,spend:ReturnType<typeof stages>,pre:{document:string;usage:Usage;primaryUsage?:Usage}|undefined;try{
   // An image becomes a numbered observation list first, so the extraction that follows has
   // real lines to cite and the grounding guarantee is unchanged.
   let document:string=typeof body.document==='string'?body.document:'';
   if(lesson){
    // A topic or an outline is drafted into plain lines first; a pasted script is its own evidence. The extraction is
    // compact only, at resolver profile 2, in the time the draft left (less 15 s, so a fallback still has time).
    const draft=lesson.kind==='script'?null:await draftWithFallback(lesson,keys,deadline,budget,claude);
    pre=draft??undefined;document=draft?draft.document:scriptDocument(lesson.text);
    result=await generateLessonWithFallback(document,keys,deadline,budget,{emit:build,claude,rescueUsd,windowMs:Math.min(150000,240000-(Date.now()-opened)-15000)});
    // The explain pass (D3): each component keeps its icon report as node.rep (the studio's chips and shortlist), and a
    // lesson about something other than software is marked subject 'general', so it is drawn honestly. Documents and
    // pictures never come here (D2).
    result.architecture=finishExplain(result.architecture,result.icons??[]);
    result.lesson={kind:lesson.kind,drafted:!!draft,script:document};
    spend=stages(result.lead,leadModel(result.lead),result,pre,true);
    if(pre)result.usage={...result.usage,costUsd:result.usage.costUsd+pre.usage.costUsd};
   }else{
    if(fromImage){pre=await transcribeWithFallback(body.image,keys,deadline,budget,claude);document=pre.document;}
    result=await generateWithFallback(document,keys,deadline,undefined,budget,{extractor:setting('EXTRACTOR')==='compact'?'compact':'legacy',emit:build,claude,rescueUsd});
    spend=stages(result.lead,leadModel(result.lead),result,pre,true);
    if(pre){result.usage={...result.usage,costUsd:result.usage.costUsd+pre.usage.costUsd};result.vision=pre.usage;result.transcript=document;}
   }
   result.budget=budget.report;
  }catch(e:any){
   // Validation exhaustion and an unusable input carry usage; anything else failed before the model produced a graph.
   // What a picture's reading billed counts even when the extraction after it failed, and so does what the first
   // provider billed when the fallback failed too.
   // The raw model output and error text are deliberately not logged: they derive from the customer's document.
   // A draw cut short (the visitor left, the deadline) carries no usage, but what its calls billed was settled in the budget.
   // A draft too thin to use throws before `pre` is set, carrying its own usage, so it is never counted twice.
   // A lesson cut short after its draft carries only the draft's usage, while an extraction attempt that settled
   // meanwhile is in the budget: the job counts that too, as the lead's (a document's job is recorded as before).
   const usage:Usage|undefined=e?.usage,reason=reasonFor(e,signal.aborted),lead=e?.lead??lead0,split=stages(lead,leadModel(lead),e,pre),billed=!!(usage||pre||e?.primaryUsage);
   const unseen=lesson&&billed&&budget.spentUsd-split.costUsd>1e-9?budget.spentUsd-split.costUsd:0,cost=billed?split.costUsd+unseen:budget.spentUsd||undefined;
   await recordJob(db,reservedJob,{...split,...billed?unseen?{primaryUsd:split.primaryUsd+unseen}:{}:{primaryUsd:cost},costUsd:cost,latencyMs:Date.now()-started,input,error:reason==='unusable'?'invalid':reason==='account'?'unavailable':reason});
   // A structured line (Workers Logs indexes its fields), so the owner can alert on event and reason.
   (reason==='cancelled'||reason==='unusable'?console.warn:console.error)({event:'generation_failed',reason,wallet:wallet.id,job:reservedJob,input,name:e?.name||'Error',providerReason:e?.reason??null,status:e?.status??null,costUsd:cost??null,budget:budget.report,rawLength:typeof e?.raw==='string'?e.raw.length:0});
   if(reason==='cancelled')throw new HttpError(499,'The drawing stopped when the page closed. Your credit has been released.','cancelled');
   if(reason==='timeout')throw new HttpError(504,`Generation took too long. Your credit has been released. Try a shorter ${what}.`,'timeout');
   if(reason==='unusable')throw new HttpError(422,`${e.message} Your credit has been released.`,'unusable');
   if(reason==='account')throw new HttpError(503,'AI drawing is paused while we sort out the model provider account. Your credit has been released; please try again later.','provider_account');
   if(reason==='unavailable')throw new HttpError(503,'Generation is temporarily unavailable. Your credit has been released. Please try again shortly.','unavailable');
   throw new HttpError(422,`We could not generate a usable diagram. Your credit has been released. Review the ${what} and try again.`,'invalid');
  }
  if(!await finish(db,reservedJob,true))throw new HttpError(409,'This request expired. Your credit was released; please try again.','expired');
  await recordJob(db,reservedJob,{...spend,costUsd:result.usage?.costUsd,latencyMs:Date.now()-started,input});
  result.balance=(await creditSummary(db,wallet.id)).balance;
  const completed=reservedJob;job=undefined;
  // Replay is a convenience. A generation that succeeded is never failed because storing it did not.
  try{await saveResult(db,completed,wallet.id,String(body.requestId),JSON.stringify(result));}catch(e){console.error({event:'result_not_stored',wallet:wallet.id,job:completed,detail:e instanceof Error?e.message:String(e)});}
  return result;
  }catch(e){if(job){try{await finish(db,job,false);}catch{}}return await failure(e).json();}
  // waitUntil keeps the run alive past a disconnect, so its catch above always releases the credit.
  },request.signal,waitUntil);
 }catch(e){if(job){try{await finish(database(),job,false);}catch{/* Lease cleanup releases the reservation after five minutes. */}}return failure(e);}
}
