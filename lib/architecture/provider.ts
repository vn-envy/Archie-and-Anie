import {continuousFlows} from './flows.ts';
import {completeTours} from '../ir/tours.ts';
import {generateArchitectureViaLuna} from './generate-luna.ts';
import {generateCompact,type BuildEvent} from './generate-compact.ts';
import {MAX_CHARS,type Architecture,type Usage} from './model.ts';
import {BudgetExceeded,type SpendBudget} from './budget.ts';

/** Both extraction paths run on GPT-6 Luna. EXTRACTOR=compact makes the IR-only extractor
 *  (G1.3) the primary; otherwise the full-graph path with TypeSafe verification leads. Each is
 *  the other's fallback, and a fallback runs only when the primary answered but could not be
 *  validated. An outage, a missing key or a budget stop would fail the same way twice, so those
 *  end the generation instead of spending again. */
export type Keys={openai:string;typesafe:string};
export type Extract=(document:string,keys:Keys,signal:AbortSignal,budget?:SpendBudget,emit?:(e:BuildEvent)=>void)=>Promise<{architecture:Architecture;usage:Usage;[k:string]:unknown}>;
export type ExtractorOptions={extractor?:'legacy'|'compact';emit?:(e:BuildEvent)=>void};
export const compact:Extract=(d,k,s,b,emit)=>generateCompact(d,k,s,b,emit);
export const legacy:Extract=(d,k,s,b)=>generateArchitectureViaLuna(d,k,s,b);

export async function generateWithFallback(document:string,keys:Keys,signal:AbortSignal,implementations?:{primary:Extract;fallback:Extract},budget?:SpendBudget,opts:ExtractorOptions={}){
 if(document.trim().length<80||document.length>MAX_CHARS)throw new Error('Use an architecture overview between 80 and 80,000 characters.');
 signal.throwIfAborted();
 if(!keys.openai)throw new Error('Primary provider is not configured.');
 const compactFirst=opts.extractor==='compact';
 const chain=implementations??(compactFirst?{primary:compact,fallback:legacy}:{primary:legacy,fallback:compact});
 const names=compactFirst?['luna-compact','luna-typesafe']:['luna-typesafe','luna-compact'];
 const started=Date.now();
 try{
  const result=await chain.primary(document,keys,AbortSignal.any([signal,AbortSignal.timeout(150000)]),budget,opts.emit);
  return {...result,architecture:completeTours(continuousFlows(result.architecture)),provider:names[0],fallbackUsed:false};
 }catch(error){
  // Never spend on another attempt after the visitor disconnects or the whole job expires.
  signal.throwIfAborted();
  const primaryUsage=(error as {usage?:Usage})?.usage;
  if(!primaryUsage||error instanceof BudgetExceeded)throw error;
  // The studio already drew the streamed attempt; the fallback's result replaces it whole.
  const result=await chain.fallback(document,keys,signal,budget);
  return {...result,architecture:completeTours(continuousFlows(result.architecture)),provider:names[1],fallbackUsed:true,
   primaryUsage,costComplete:true,
   usage:{...result.usage,costUsd:result.usage.costUsd+primaryUsage.costUsd,latencyMs:Date.now()-started}};
 }
}
