import {continuousFlows} from './flows.ts';
import {completeTours} from '../ir/tours.ts';
import {generateArchitectureViaDeepSeek} from './generate-deepseek.ts';
import {generateArchitecture} from './generate.ts';
import {generateCompact,type BuildEvent} from './generate-compact.ts';
import {MAX_CHARS,type Usage} from './model.ts';
import {BudgetExceeded,type SpendBudget} from './budget.ts';

const providers={primary:generateArchitectureViaDeepSeek,fallback:generateArchitecture};
/** EXTRACTOR=compact switches the primary to the IR-only extractor (G1.3); it needs no TypeSafe
 *  key because grounding and icon choice are deterministic. The gpt-5-mini fallback is unchanged. */
export type ExtractorOptions={extractor?:'legacy'|'compact';emit?:(e:BuildEvent)=>void};
export async function generateWithFallback(document:string,keys:{deepseek:string;typesafe:string;openai:string},signal:AbortSignal,implementations=providers,budget?:SpendBudget,opts:ExtractorOptions={}){
 if(document.trim().length<80||document.length>MAX_CHARS)throw new Error('Use an architecture overview between 80 and 80,000 characters.');
 signal.throwIfAborted();
 const started=Date.now();
 try{
  if(opts.extractor==='compact'){
   if(!keys.deepseek)throw new Error('Primary provider is not configured.');
   const result=await generateCompact(document,keys,AbortSignal.any([signal,AbortSignal.timeout(150000)]),budget,opts.emit);
   return {architecture:completeTours(continuousFlows(result.architecture)),usage:result.usage,icons:result.icons,warnings:result.warnings,provider:'deepseek-compact',fallbackUsed:false};
  }
  if(!keys.deepseek||!keys.typesafe)throw new Error('Primary provider is not configured.');
  const result=await implementations.primary(document,keys,AbortSignal.any([signal,AbortSignal.timeout(150000)]),budget);
  return {...result,architecture:completeTours(continuousFlows(result.architecture)),provider:'deepseek-typesafe',fallbackUsed:false};
 }catch(error){
  // Never spend on another provider after the visitor disconnects or the whole job expires.
  signal.throwIfAborted();
  // The budget covers the whole generation; a primary that exhausted it leaves nothing for a fallback.
  if(!keys.openai||error instanceof BudgetExceeded)throw error;
  const primaryUsage=(error as {usage?:Usage})?.usage;
  const result=await implementations.fallback(document,keys.openai,signal,budget);
  return {...result,architecture:completeTours(continuousFlows(result.architecture)),provider:'openai',fallbackUsed:true,
   primaryUsage:primaryUsage||null,
   costComplete:!!primaryUsage,
   usage:{...result.usage,costUsd:result.usage.costUsd+(primaryUsage?.costUsd||0),latencyMs:Date.now()-started}};
 }
}
