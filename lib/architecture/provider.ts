import {continuousFlows} from './flows.ts';
import {completeTours} from '../ir/tours.ts';
import {generateArchitectureViaLuna} from './generate-luna.ts';
import {generateCompact,type BuildEvent,type ResolverProfile} from './generate-compact.ts';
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
 *  the generation. While Claude is paused after repeated failures (claudeOutcome) Luna leads.
 *
 *  Chain per credit: Claude, its repair, then Luna. On a paid plan with CLAUDE_ESCALATION_MODEL set
 *  (`rescueUsd`, given only for a paid plan: what its rescues may still spend this month), the repair
 *  is one attempt on the rescue model instead; one that does not fit the budgets, a spent month
 *  included, goes to Luna's compact path instead.
 *
 *  A lesson (D13) runs a compact-only chain, profile 2 at every step: Claude compact, its repair or rescue, then Luna
 *  compact as the one fallback; with Luna leading, Luna compact and its own repair, with no fallback. It never reaches
 *  the full-graph path or TypeSafe (`compactOnly`, generateLessonWithFallback). */
export type Keys={openai:string;typesafe:string};
/** `opts.iconProfile` is the resolver profile; the full-graph path (`legacy`) ignores it. */
export type Extract=(document:string,keys:Keys,signal:AbortSignal,budget?:SpendBudget,emit?:(e:BuildEvent)=>void,opts?:{iconProfile?:ResolverProfile})=>Promise<{architecture:Architecture;usage:Usage;[k:string]:unknown}>;
/** `compactOnly` builds the lesson chain; `iconProfile` is passed to every compact call; `windowMs` bounds the
 *  primary's attempts (150 s unless the caller has less time left). */
export type ExtractorOptions={extractor?:'legacy'|'compact';emit?:(e:BuildEvent)=>void;claude?:ClaudeConfig|null;rescueUsd?:number;iconProfile?:ResolverProfile;compactOnly?:boolean;windowMs?:number};
export const compact:Extract=(d,k,s,b,emit,o)=>generateCompact(d,k,s,b,emit,undefined,undefined,o);
export const legacy:Extract=(d,k,s,b)=>generateArchitectureViaLuna(d,k,s,b);
export const viaClaude=(config:ClaudeConfig,rescueUsd?:number):Extract=>(d,_k,s,b,emit,o)=>generateCompactViaClaude(d,config,s,b,emit,rescueUsd,o);

export const fellBack=(from:string,to:string,error:unknown,usage?:Usage)=>{
 console.warn(`${from} fell back to ${to} `+JSON.stringify({reason:error instanceof ProviderUnavailable?error.reason:'invalid',status:error instanceof ProviderUnavailable?error.status??null:null,costUsd:usage?.costUsd??0}));
 // Credit, key or permission trouble on Claude moves every generation to Luna until the owner fixes it.
 if(error instanceof ProviderUnavailable&&/^(billing|auth|permission)$/.test(error.reason))console.error({event:'provider_account',provider:'anthropic',reason:error.reason,status:error.status??null});
};

export async function generateWithFallback(document:string,keys:Keys,signal:AbortSignal,implementations?:{primary:Extract;fallback:Extract},budget?:SpendBudget,opts:ExtractorOptions={}){
 if(document.trim().length<80||document.length>MAX_CHARS)throw new Error('Use an architecture overview between 80 and 80,000 characters.');
 signal.throwIfAborted();
 if(!keys.openai)throw new Error('Primary provider is not configured.');
 const compactFirst=opts.extractor==='compact',claude=implementations||claudePaused()?null:opts.claude;
 // The resolver profile goes to every compact call; without one, the calls are exactly today's.
 const profile=opts.iconProfile?{iconProfile:opts.iconProfile}:undefined,compactP:Extract=(d,k,s,b,e)=>compact(d,k,s,b,e,profile);
 const luna:{primary:Extract;fallback:Extract|null}=opts.compactOnly?{primary:compactP,fallback:null}:compactFirst?{primary:compact,fallback:legacy}:{primary:legacy,fallback:compact};
 const chain:{primary:Extract;fallback:Extract|null}=implementations??(claude?{primary:viaClaude(claude,opts.rescueUsd),fallback:luna.primary}:luna);
 const names=opts.compactOnly?[...claude?['claude-compact']:[],'luna-compact']:[...claude?['claude-compact']:[],...compactFirst?['luna-compact','luna-typesafe']:['luna-typesafe','luna-compact']],lead=claude?'claude' as const:'luna' as const;
 const started=Date.now();
 try{
  const result=await chain.primary(document,keys,AbortSignal.any([signal,AbortSignal.timeout(opts.windowMs??150000)]),budget,opts.emit,profile);
  if(claude)claudeOutcome();
  return {...result,architecture:completeTours(continuousFlows(result.architecture)),provider:names[0],fallbackUsed:false,lead};
 }catch(error){
  // Never spend on another attempt after the visitor disconnects or the whole job expires.
  signal.throwIfAborted();
  if(claude)claudeOutcome(error);
  const primaryUsage=(error as {usage?:Usage})?.usage;
  // A Luna-led lesson has no fallback: its compact path and repair were the whole chain.
  if(!primaryUsage||error instanceof BudgetExceeded||!chain.fallback)throw Object.assign(error as object,{lead});
  // A rescue that did not fit its budgets leaves the second attempt to Luna's compact path, the cheapest one.
  const declined=!implementations&&error instanceof ProviderUnavailable&&error.reason==='rescue_declined',fallback=declined?compactP:chain.fallback,name=declined?'luna-compact':names[1];
  fellBack(names[0],name,error,primaryUsage);
  // The studio already drew the streamed attempt; the fallback's result replaces it whole. If it fails too, the
  // error keeps what the first provider billed, so the job's cost counts both.
  const result=await fallback(document,keys,signal,budget,undefined,profile).catch(e=>{throw Object.assign(e as object,{primaryUsage,lead});});
  return {...result,architecture:completeTours(continuousFlows(result.architecture)),provider:name,fallbackUsed:true,lead,
   primaryUsage,fallbackUsage:result.usage,costComplete:true,
   usage:{...result.usage,costUsd:result.usage.costUsd+primaryUsage.costUsd,latencyMs:Date.now()-started}};
 }
}
/** A lesson's extraction (D13): compact only, profile 2 at every step, never the full-graph path or TypeSafe. With
 *  Claude leading, Luna compact is the one fallback; with Luna leading there is none, and an invalid answer fails as
 *  `invalid`. `windowMs` is what the draft left of the generation's time, less a margin for the fallback. */
export function generateLessonWithFallback(document:string,keys:Keys,signal:AbortSignal,budget:SpendBudget|undefined,opts:{emit?:(e:BuildEvent)=>void;claude?:ClaudeConfig|null;rescueUsd?:number;windowMs?:number}={}){
 return generateWithFallback(document,keys,signal,undefined,budget,{...opts,extractor:'compact',compactOnly:true,iconProfile:2});
}
/** What each stage of one generation spent, for its job (recordJob): `primaryUsd` is the lead provider's attempts and
 *  the picture when it read it, `rescueUsd` the rescue's one attempt, `fallbackUsd` GPT-6 Luna's share when Claude
 *  led (its fallback, or a picture Luna read). `run` is a result or a thrown error; a run that fell back and then
 *  failed carries Luna's usage as its own and the lead's as primaryUsage. `model` is the model whose answer was
 *  drawn, or the lead's when none was. */
type Run={usage?:Usage;primaryUsage?:Usage;fallbackUsage?:Usage};
export function stages(lead:'claude'|'luna',leadModel:string,run:Run|undefined,vision?:{usage:Usage;primaryUsage?:Usage},drawn=false){
 const fell=!!run?.primaryUsage,first=fell?run!.primaryUsage:run?.usage,second=fell?run!.fallbackUsage??run!.usage:undefined;
 const read=!vision?0:lead==='luna'?vision.usage.costUsd:vision.primaryUsage?.costUsd??(vision.usage.model.startsWith('claude')?vision.usage.costUsd:0);
 const lunaRead=vision?vision.usage.costUsd-read:0,rescueUsd=first?.rescueUsd,fallbackUsd=second||lunaRead?(second?.costUsd??0)+lunaRead:undefined;
 const primaryUsd=(first?.costUsd??0)-(rescueUsd??0)+read;
 return {provider:lead,model:(drawn&&(second??first)?.model||leadModel).replace(/-compact$/,''),primaryUsd,rescueUsd,fallbackUsd,costUsd:primaryUsd+(rescueUsd??0)+(fallbackUsd??0)};
}

/** Image reading follows the same chain: Claude vision when it is configured and CLAUDE_VISION is
 *  not off, Luna vision when Claude cannot answer (once). A picture with nothing readable in it is
 *  not retried elsewhere. `primaryUsage` is what Claude billed before Luna read it. */
export async function transcribeWithFallback(image:unknown,keys:Keys,signal:AbortSignal,budget?:SpendBudget,claude?:ClaudeConfig|null):Promise<{document:string;usage:Usage;primaryUsage?:Usage}>{
 if(!claude||claude.vision===false||claudePaused())return transcribeImage(image,keys.openai,signal,budget);
 try{const read=await transcribeImageViaClaude(image,claude,signal,budget);claudeOutcome();return read;}
 catch(error){
  signal.throwIfAborted();
  claudeOutcome(error);
  if(!(error instanceof ProviderUnavailable))throw error;
  fellBack(`${claude.model} vision`,'luna vision',error,error.usage);
  const read=await transcribeImage(image,keys.openai,signal,budget).catch(e=>{throw Object.assign(e as object,{primaryUsage:error.usage});});
  return {...read,primaryUsage:error.usage,usage:{...read.usage,costUsd:read.usage.costUsd+(error.usage?.costUsd??0)}};
 }
}
