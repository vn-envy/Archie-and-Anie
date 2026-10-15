import {continuousFlows} from './flows.ts';
import {completeTours} from '../ir/tours.ts';
import {generateArchitectureViaLuna} from './generate-luna.ts';
import {generateCompact,type BuildEvent} from './generate-compact.ts';
import {claudeOutcome,claudePaused,generateCompactViaClaude,transcribeImageViaClaude,type ClaudeConfig} from './claude.ts';
import {transcribeImage} from './transcribe.ts';
import {MAX_CHARS,ProviderUnavailable,type Architecture,type Usage} from './model.ts';
import {BudgetExceeded,type SpendBudget} from './budget.ts';

/** Both extraction paths run on GPT-6 Luna. EXTRACTOR=compact makes the IR-only extractor
 *  (G1.3) the primary; otherwise the full-graph path with TypeSafe verification leads. Each is
 *  the other's fallback, and a fallback runs only when the primary answered but could not be
 *  validated. An outage, a missing key or a budget stop would fail the same way twice, so those
 *  end the generation instead of spending again.
 *
 *  With MODEL_PROVIDER=claude (lib/architecture/claude.ts) the compact extractor on Claude leads
 *  and the Luna path EXTRACTOR selects is its one fallback. Two providers do not share an outage,
 *  so a Claude failure (overload, rate limit, 5xx, timeout, refusal, an answer cut off at
 *  max_tokens, a key, billing or request problem: ProviderUnavailable, which carries what it
 *  billed) falls back as well as an invalid answer. A client abort or a budget stop still ends
 *  the generation. While Claude is paused after repeated failures (claudeOutcome) Luna leads. */
export type Keys={openai:string;typesafe:string};
export type Extract=(document:string,keys:Keys,signal:AbortSignal,budget?:SpendBudget,emit?:(e:BuildEvent)=>void)=>Promise<{architecture:Architecture;usage:Usage;[k:string]:unknown}>;
export type ExtractorOptions={extractor?:'legacy'|'compact';emit?:(e:BuildEvent)=>void;claude?:ClaudeConfig|null};
export const compact:Extract=(d,k,s,b,emit)=>generateCompact(d,k,s,b,emit);
export const legacy:Extract=(d,k,s,b)=>generateArchitectureViaLuna(d,k,s,b);
export const viaClaude=(config:ClaudeConfig):Extract=>(d,_k,s,b,emit)=>generateCompactViaClaude(d,config,s,b,emit);

const fellBack=(from:string,to:string,error:unknown,usage?:Usage)=>{
 console.warn(`${from} fell back to ${to} `+JSON.stringify({reason:error instanceof ProviderUnavailable?error.reason:'invalid',status:error instanceof ProviderUnavailable?error.status??null:null,costUsd:usage?.costUsd??0}));
 // Credit, key or permission trouble on Claude moves every generation to Luna until the owner fixes it.
 if(error instanceof ProviderUnavailable&&/^(billing|auth|permission)$/.test(error.reason))console.error({event:'provider_account',provider:'anthropic',reason:error.reason,status:error.status??null});
};

export async function generateWithFallback(document:string,keys:Keys,signal:AbortSignal,implementations?:{primary:Extract;fallback:Extract},budget?:SpendBudget,opts:ExtractorOptions={}){
 if(document.trim().length<80||document.length>MAX_CHARS)throw new Error('Use an architecture overview between 80 and 80,000 characters.');
 signal.throwIfAborted();
 if(!keys.openai)throw new Error('Primary provider is not configured.');
 const compactFirst=opts.extractor==='compact',claude=implementations||claudePaused()?null:opts.claude;
 const luna=compactFirst?{primary:compact,fallback:legacy}:{primary:legacy,fallback:compact};
 const chain=implementations??(claude?{primary:viaClaude(claude),fallback:luna.primary}:luna);
 const names=[...claude?['claude-compact']:[],...compactFirst?['luna-compact','luna-typesafe']:['luna-typesafe','luna-compact']];
 const started=Date.now();
 try{
  const result=await chain.primary(document,keys,AbortSignal.any([signal,AbortSignal.timeout(150000)]),budget,opts.emit);
  if(claude)claudeOutcome();
  return {...result,architecture:completeTours(continuousFlows(result.architecture)),provider:names[0],fallbackUsed:false};
 }catch(error){
  // Never spend on another attempt after the visitor disconnects or the whole job expires.
  signal.throwIfAborted();
  if(claude)claudeOutcome(error);
  const primaryUsage=(error as {usage?:Usage})?.usage;
  if(!primaryUsage||error instanceof BudgetExceeded)throw error;
  fellBack(names[0],names[1],error,primaryUsage);
  // The studio already drew the streamed attempt; the fallback's result replaces it whole.
  const result=await chain.fallback(document,keys,signal,budget);
  return {...result,architecture:completeTours(continuousFlows(result.architecture)),provider:names[1],fallbackUsed:true,
   primaryUsage,costComplete:true,
   usage:{...result.usage,costUsd:result.usage.costUsd+primaryUsage.costUsd,latencyMs:Date.now()-started}};
 }
}

/** Image reading follows the same chain: Claude vision when it is configured, Luna vision when
 *  Claude cannot answer. A picture with nothing readable in it is not retried elsewhere. */
export async function transcribeWithFallback(image:unknown,keys:Keys,signal:AbortSignal,budget?:SpendBudget,claude?:ClaudeConfig|null){
 if(!claude||claudePaused())return transcribeImage(image,keys.openai,signal,budget);
 try{const read=await transcribeImageViaClaude(image,claude,signal,budget);claudeOutcome();return read;}
 catch(error){
  signal.throwIfAborted();
  claudeOutcome(error);
  if(!(error instanceof ProviderUnavailable))throw error;
  fellBack(`${claude.model} vision`,'luna vision',error,error.usage);
  const read=await transcribeImage(image,keys.openai,signal,budget);
  return {...read,usage:{...read.usage,costUsd:read.usage.costUsd+(error.usage?.costUsd??0)}};
 }
}
