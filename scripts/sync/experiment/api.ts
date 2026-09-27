import {readFileSync,mkdirSync,writeFileSync,readdirSync,renameSync} from 'node:fs';
import {parseEnv} from 'node:util';
import {randomUUID} from 'node:crypto';
import {deepseekCost,DEEPSEEK_PRICING} from '../../../lib/architecture/transcribe';
export const PRICES={luna:{input:.10,cached:.01,cacheWrite:.125,output:.50},deepseek:DEEPSEEK_PRICING,typesafe:{input:.042,output:0},verified:'2026-09-27'};
export const API_LIMITS={maxStateChars:75000,maxBodyChars:160000};
export type Provider='luna'|'deepseek'|'typesafe';
export type Call={id:string;tag:string;provider:Provider;startedAt:string;elapsedMs:number;model:string;returnedModel?:string;status?:number;requestChars?:number;stateChars?:number;questionCount?:number;usage?:any;usageIssue?:string;costUsd:number;costComplete:boolean;ledgerState?:'pending'|'finished';error?:string;errorDetail?:string;attempt:number;response?:any};
function priceUsage(provider:Provider,usage:any,startedAt:string):Pick<Call,'costUsd'|'costComplete'|'usageIssue'>{
 const unknown=(usageIssue:string)=>({costUsd:0,costComplete:false,usageIssue});
 if(!usage||typeof usage!=='object'||Array.isArray(usage))return unknown('Missing token usage');
 const field=(object:any,names:string[],fallback?:number)=>{for(const name of names)if(Object.hasOwn(object,name))return object[name];return fallback;};
 const details=usage.input_tokens_details;
 if(details!==undefined&&(!details||typeof details!=='object'||Array.isArray(details)))return unknown('Malformed input token details');
 const input=field(usage,['input_tokens','prompt_tokens']),output=field(usage,['output_tokens','completion_tokens'],provider==='typesafe'?0:undefined);
 const cached=details&&Object.hasOwn(details,'cached_tokens')?details.cached_tokens:field(usage,['prompt_cache_hit_tokens'],0),writes=details?field(details,['cache_write_tokens'],0):0;
 if(![input,output,cached,writes].every(n=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0))return unknown('Missing or invalid token counts');
 if(cached+writes>input)return unknown('Cache token counts exceed total input');
 if(provider==='deepseek'&&writes!==0)return unknown('Unexpected DeepSeek cache-write usage');
 const costUsd=provider==='typesafe'?input*PRICES.typesafe.input/1e6:provider==='luna'?((input-cached-writes)*PRICES.luna.input+cached*PRICES.luna.cached+writes*PRICES.luna.cacheWrite+output*PRICES.luna.output)/1e6:deepseekCost(input,cached,output,new Date(startedAt));
 return {costUsd,costComplete:true};
}
export class Api {
 calls:Call[]=[]; keys:Record<Provider,string>; constructor(public out:string,public capUsd=15){
  // An env file is read only when the caller explicitly selects one. Shell
  // credentials take precedence; no machine-specific credential paths are used.
  const env={...(process.env.SYNC_EXPERIMENT_ENV_FILE?parseEnv(readFileSync(process.env.SYNC_EXPERIMENT_ENV_FILE,'utf8')):{}),...process.env};
  this.keys={luna:env.OPENAI_API_KEY||'',deepseek:env.DEEPSEEK_API_KEY||'',typesafe:env.TYPESAFE_API_KEY||''};
  if(Object.values(this.keys).some(k=>!k))throw Error('Set OPENAI_API_KEY, DEEPSEEK_API_KEY and TYPESAFE_API_KEY in the environment or an explicit SYNC_EXPERIMENT_ENV_FILE');mkdirSync(out,{recursive:true});
  this.calls=readdirSync(out).filter(f=>f.endsWith('.json')).map(f=>JSON.parse(readFileSync(`${out}/${f}`,'utf8')));
 }
 get spent(){return this.calls.reduce((s,c)=>s+c.costUsd,0);}
 async call(provider:Provider,body:any,tag:string,retry=false):Promise<{data:any,calls:Call[]}>{
  const calls:Call[]=[];let last:Error|undefined;const encoded=JSON.stringify(body),stateChars=body.state?JSON.stringify(body.state).length:0;if(provider==='typesafe'&&(stateChars>API_LIMITS.maxStateChars||encoded.length>API_LIMITS.maxBodyChars))throw Object.assign(Error('TypeSafe bounded context exceeded; scoped context or review required'),{calls});
  for(let attempt=1;attempt<=(retry?2:1);attempt++){
   if(this.spent>=this.capUsd)throw Object.assign(Error('Explicit experiment spend cap reached'),{calls});
   const url=provider==='luna'?'https://api.openai.com/v1/responses':provider==='deepseek'?'https://api.deepseek.com/chat/completions':'https://api.typesafe.ai/v1/systemone';
   const record:Call={id:randomUUID(),tag,provider,startedAt:new Date().toISOString(),elapsedMs:0,model:body.model,costUsd:0,costComplete:false,ledgerState:'pending',attempt,requestChars:encoded.length,stateChars,questionCount:Object.keys(body.questions||{}).length};const start=performance.now();let transient=false;
   // Journal before dispatch so interrupted in-flight requests remain visible as
   // unknown charges on resume. Never send a request we cannot first record.
   try{this.save(record);}catch(e){throw Object.assign(e as Error,{calls});}calls.push(record);
   try{
    const r=await fetch(url,{method:'POST',headers:{Authorization:`Bearer ${this.keys[provider]}`,'Content-Type':'application/json'},body:encoded,signal:AbortSignal.timeout(provider==='typesafe'?60000:120000)});
    record.status=r.status;transient=r.status===429||r.status>=500;const data=await r.json() as any;record.returnedModel=data.model;record.usage=data.usage;Object.assign(record,priceUsage(provider,data.usage,record.startedAt));
    if(!r.ok){record.errorDetail=JSON.stringify(data.error?.message||data.error||data.detail||data.message||'Unspecified provider error').slice(0,1500);transient=r.status===429||r.status>=500;throw Error(`${provider} HTTP ${r.status} (${data.error?.code||'no code'})`);}
    // Keep provider usage and generated content, never API keys or model reasoning text.
    record.response=provider==='luna'?{id:data.id,model:data.model,status:data.status,incomplete_details:data.incomplete_details,output:(data.output||[]).filter((x:any)=>x.type!=='reasoning'),usage:data.usage}:provider==='deepseek'?{model:data.model,choices:data.choices?.map((x:any)=>({finish_reason:x.finish_reason,message:{content:x.message?.content}})),usage:data.usage}:data;
    record.elapsedMs=performance.now()-start;record.ledgerState='finished';this.save(record);return {data:record.response,calls};
   }catch(e){record.elapsedMs=performance.now()-start;record.error=(e as Error).message;record.ledgerState='finished';transient=transient||!record.status;
    try{this.save(record);}catch(persist){throw Object.assign(Error(`${record.error}; ledger finalization failed: ${(persist as Error).message}`),{calls});}
    last=e as Error;if(!transient||attempt===(retry?2:1))break;await new Promise(r=>setTimeout(r,1000));}
  }
  const error=Object.assign(last||Error('API call failed'),{calls});throw error;
 }
 private save(c:Call){const file=`${this.out}/${c.id}.json`;writeFileSync(file+'.tmp',JSON.stringify(c,null,2),{flush:true});renameSync(file+'.tmp',file);const index=this.calls.findIndex(old=>old.id===c.id);if(index<0)this.calls.push(c);else this.calls[index]=c;}
}
