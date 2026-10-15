import type {Rate} from './budget.ts';

/** GPT-6 Luna through the OpenAI Responses API: the model behind generation, image reading and
 *  sync analysis, and the fallback when MODEL_PROVIDER=claude puts Claude first (claude.ts). Chosen over DeepSeek flash on the 27 September 50-change experiment
 *  (docs/evaluations/github-sync-semantic-2026-09-27): 3 contract failures against 18, p95
 *  latency 5.4 s against 18.9 s, and no peak-hour price. Unlike DeepSeek's `json_object`, Luna
 *  honours a strict JSON Schema, so an off-enum value cannot come back at all. */
export const LUNA_MODEL='gpt-6-luna';
export const LUNA_ENDPOINT='https://api.openai.com/v1/responses';
/** List price per 1M tokens. Cache writes bill above plain input, cache reads far below. */
export const LUNA_PRICING={input:0.10,cached:0.01,cacheWrite:0.125,output:0.50,per:1_000_000,verified:'2026-09-27',url:'https://platform.openai.com/docs/models'};
/** The budget guard reserves every input token at the dearest input rate (a cache write). */
export const LUNA_RATE:Rate={input:LUNA_PRICING.cacheWrite,output:LUNA_PRICING.output,per:LUNA_PRICING.per};

export type LunaUsage={input_tokens?:number;output_tokens?:number;input_tokens_details?:{cached_tokens?:number;cache_write_tokens?:number}};
export function lunaTokens(u:LunaUsage|undefined){
 const input=u?.input_tokens??0,cached=u?.input_tokens_details?.cached_tokens??0,writes=u?.input_tokens_details?.cache_write_tokens??0;
 return {input,cached,writes,output:u?.output_tokens??0};
}
export function lunaCost(u:LunaUsage|undefined){
 const t=lunaTokens(u),plain=Math.max(0,t.input-t.cached-t.writes);
 return (plain*LUNA_PRICING.input+t.cached*LUNA_PRICING.cached+t.writes*LUNA_PRICING.cacheWrite+t.output*LUNA_PRICING.output)/LUNA_PRICING.per;
}

/** The parts of a Responses answer this code reads. */
export type LunaResponse={status?:string;incomplete_details?:{reason?:string}|null;usage?:LunaUsage;output?:{type?:string;content?:{type?:string;text?:string}[]}[]};
/** A Luna call OpenAI would not answer, and why: `billing` (credit or a spend limit ran out) and `auth`
 *  (the key) are the owner's to fix, `rate_limited` and `upstream` pass. Not a ProviderUnavailable: Luna is
 *  the last provider in the chain, so its failures end the generation rather than cue a fallback. */
export class LunaError extends Error{
 override name='LunaError';readonly reason:'billing'|'auth'|'rate_limited'|'upstream';readonly status:number;
 constructor(message:string,reason:LunaError['reason'],status:number){super(message);this.reason=reason;this.status=status;}
}
/** Posts one Responses request, with one bounded retry on a rate limit or upstream error.
 *  Failures become customer-safe messages; the document is never echoed. An account problem is also
 *  logged as a structured `provider_account` event, so a Workers Logs alert reaches the owner. */
export async function lunaRequest(key:string,body:Record<string,unknown>,signal:AbortSignal,what='Generation'):Promise<Response>{
 for(let transient=0;;transient++){
  const response=await fetch(LUNA_ENDPOINT,{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},
   body:JSON.stringify({model:LUNA_MODEL,store:false,...body}),signal});
  if(response.ok)return response;
  const error=await response.json().catch(()=>({})) as {error?:{code?:string}};
  if(error?.error?.code==='insufficient_quota'||response.status===401||response.status===402){
   const reason=response.status===401?'auth':'billing';
   console.error({event:'provider_account',provider:'openai',reason,status:response.status,code:error?.error?.code??null,what});
   throw new LunaError(`The ${what.toLowerCase()} account needs API credit. Your document has not been changed.`,reason,response.status);
  }
  if(transient<1&&(response.status===429||response.status>=500)){await new Promise(r=>setTimeout(r,1200+Math.random()*800));continue;}
  if(response.status===429)throw new LunaError(`${what} is busy. Please try again in a minute.`,'rate_limited',429);
  throw new LunaError(`${what} service returned ${response.status}. Please try again.`,'upstream',response.status);
 }
}

export type LunaFinal={status?:string;incomplete?:string;usage?:LunaUsage};
/** The text of a finished (non-streamed) Responses answer. Reasoning items carry no output text. */
export const lunaText=(result:LunaResponse)=>(result?.output??[]).flatMap(x=>x.content??[]).filter(x=>x.type==='output_text').map(x=>x.text??'').join('');

/** Reads a streamed Responses answer and yields complete lines as they arrive. `final` receives
 *  the terminal status and usage from `response.completed`, `response.incomplete` or `response.failed`. */
export async function* lunaLines(response:Response,final:LunaFinal):AsyncGenerator<string>{
 const reader=response.body!.getReader(),decoder=new TextDecoder();let buffer='',pending='';
 for(;;){
  const {value,done}=await reader.read();buffer+=decoder.decode(value,{stream:!done});
  let at:number;
  while((at=buffer.indexOf('\n'))>=0){
   const event=buffer.slice(0,at).trim();buffer=buffer.slice(at+1);
   if(!event.startsWith('data:'))continue;const data=event.slice(5).trim();if(!data||data==='[DONE]')continue;
   let chunk:{type?:string;delta?:unknown;response?:LunaResponse};try{chunk=JSON.parse(data);}catch{continue;}
   if(chunk.type==='response.output_text.delta'&&typeof chunk.delta==='string'){
    pending+=chunk.delta;
    let nl:number;while((nl=pending.indexOf('\n'))>=0){yield pending.slice(0,nl);pending=pending.slice(nl+1);}
    if(pending.length>4000){yield pending;pending='';}
   }else if(chunk.type==='response.completed'||chunk.type==='response.incomplete'||chunk.type==='response.failed'){
    const r=chunk.response??{};final.status=r.status;final.incomplete=r.incomplete_details?.reason;final.usage=r.usage;
   }
  }
  if(done)break;
 }
 if(pending)yield pending;
}
