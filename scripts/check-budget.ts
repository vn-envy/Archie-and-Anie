import assert from 'node:assert/strict';
import {SpendBudget,BudgetExceeded,budgetFrom,estimateTokens,DEFAULT_BUDGET} from '../lib/architecture/budget.ts';
import {generateWithFallback} from '../lib/architecture/provider.ts';
import {EXTRACT_ENDPOINT} from '../lib/architecture/generate-deepseek.ts';
import {VERIFY_ENDPOINT,verifyCost} from '../lib/architecture/verify.ts';
import {deepseekCost} from '../lib/architecture/transcribe.ts';
import {calculateCost} from '../lib/architecture/model.ts';

/** Per-generation spending guard, against mocked providers only (no network, no keys).
 *  The adversarial provider bills the full output ceiling on every call and never returns a
 *  usable answer, which is the worst case the configured ceilings allow. */

// Unit behaviour.
const b=new SpendBudget(0.01,5000);
assert.equal(b.allow('x',{input:1,output:2,per:1e6},1000,4000),4000);
assert.equal(b.allow('x',{input:1,output:2,per:1e6},1000,9000),4500,'USD bound: ($0.01-$0.001)/$2 per M = 4,500');
b.settle('x',0.008,3000);
assert.throws(()=>b.allow('x',{input:1,output:2,per:1e6},1000,4000,2000),BudgetExceeded);
assert.equal(b.allow('free input only',{input:1,output:0,per:1e6},1000,1,1),1);
assert.throws(()=>new SpendBudget(1,1000).allow('t',{input:0,output:0,per:1},0,4000,2000),BudgetExceeded,'output-token cap applies even when USD is ample');
assert.ok(estimateTokens('héllo 世界')>=4);
const clamp=(v:Record<string,string>)=>budgetFrom(n=>v[n]||'');
assert.equal(clamp({}).capUsd,DEFAULT_BUDGET.usd);assert.equal(clamp({GENERATION_BUDGET_USD:'0.02'}).capUsd,0.02);
assert.equal(clamp({GENERATION_BUDGET_USD:'5'}).capUsd,DEFAULT_BUDGET.usd,'a typo cannot lift the guard');assert.equal(clamp({GENERATION_BUDGET_USD:'0'}).capUsd,DEFAULT_BUDGET.usd);

// Worst case end to end: DeepSeek spends its whole ceiling twice with unusable answers, then the
// gpt-5-mini fallback does the same. A long document maximises input.
const doc=Array.from({length:900},(_,i)=>`Line ${i}: the ingestion service writes events to the queue and the worker reads them back.`).join('\n').slice(0,79000);
// Billed at DeepSeek's peak rate, the worst hour, so the run is deterministic. The guard itself
// never reads the clock: it always reserves at peak, so its bound holds at any time of day.
const PEAK=new Date('2026-09-28T02:00:00Z'),RealDate=Date;
class PeakDate extends RealDate{constructor(value?:number|string|Date){super(value??PEAK.getTime());}static override now(){return PEAK.getTime();}}
type Failure=Error&{usage?:{costUsd:number}};
const run=async(budget?:SpendBudget,document=doc)=>{
 const calls:{url:string;max:number;usd:number}[]=[];const real=globalThis.fetch;globalThis.Date=PeakDate as unknown as DateConstructor;
 globalThis.fetch=(async(url:string,init:RequestInit)=>{
  const body=JSON.parse(String(init.body)),input=estimateTokens(JSON.stringify(body.messages||body.input||body));
  if(url===EXTRACT_ENDPOINT){calls.push({url:'deepseek',max:body.max_tokens,usd:deepseekCost(input,0,body.max_tokens,PEAK)});return Response.json({usage:{prompt_tokens:input,prompt_cache_hit_tokens:0,completion_tokens:body.max_tokens},choices:[{finish_reason:'stop',message:{content:'{"nodes":'}}]});}
  if(url===VERIFY_ENDPOINT){calls.push({url:'typesafe',max:0,usd:verifyCost(input)});return Response.json({usage:{input_tokens:input},answers:{}});}
  calls.push({url:'openai',max:body.max_output_tokens,usd:calculateCost(input,0,body.max_output_tokens)});return Response.json({status:'incomplete',usage:{input_tokens:input,output_tokens:body.max_output_tokens},output:[]});
 }) as typeof fetch;
 try{await generateWithFallback(document,{deepseek:'k',typesafe:'k',openai:'k'},new AbortController().signal,undefined,budget);assert.fail('the adversarial provider never succeeds');}
 catch(e){const error=e as Failure;return {error,calls,cost:error.usage?.costUsd??0};}
 finally{globalThis.fetch=real;globalThis.Date=RealDate;}
};
const before=await run();
const guard=new SpendBudget();const after=await run(guard);
// Before: the ceilings alone let one failed generation run two full DeepSeek passes and two full
// fallback passes. The primary's usage is folded into the fallback error only on success, so the
// unguarded total is summed from the mock's own billing.
const billed=(r:typeof before)=>r.calls.length,total=(r:typeof before)=>+r.calls.reduce((n,c)=>n+c.usd,0).toFixed(4);
console.log(JSON.stringify({unguarded:{calls:before.calls,billedUsd:total(before)},guarded:{calls:after.calls,report:guard.report,error:after.error?.name}},null,0));
assert.equal(after.error.name,'BudgetExceeded','the guard, not the provider, ended the run');
assert.ok(guard.spentUsd<=guard.capUsd*1.02,`spent ${guard.spentUsd} over cap ${guard.capUsd}`);
assert.ok(guard.outputTokens<=guard.capOutputTokens);
assert.ok(after.calls.length<billed(before),'fewer billable calls than unguarded');
assert.ok(after.calls.every(c=>c.url!=='openai'||c.max<=7000));
assert.ok(after.error.usage,'a budget stop carries usage so the route releases the credit as a failed generation');
// A normal generation is untouched: one 16k DeepSeek call fits well inside the default cap.
const first=after.calls.find(c=>c.url==='deepseek');assert.equal(first?.max,16000);
// A typical 3k-character document keeps its repair attempt; only the fallback is squeezed out.
const typical=new SpendBudget();const ty=await run(typical,doc.slice(0,3000));assert.deepEqual(ty.calls.map(c=>c.url),['deepseek','deepseek'],JSON.stringify(ty.calls));assert.ok(typical.spentUsd<=typical.capUsd*1.02);
// A tight operator cap shrinks the first call rather than refusing it outright.
const tight=new SpendBudget(0.02);const t=await run(tight);assert.ok(t.calls[0].max<16000&&t.calls[0].max>=4000,`tight cap first call ${t.calls[0]?.max}`);assert.ok(tight.spentUsd<=0.02*1.02);
assert.ok(total(before)>guard.capUsd,'the unguarded worst case really exceeds the cap');
console.log(`PASS: budget unit rules, clamped settings, worst-case run stopped at $${guard.spentUsd.toFixed(4)} of $${guard.capUsd} (${after.calls.length} calls vs ${before.calls.length} unguarded costing $${total(before)}), tight cap shrinks max_tokens to ${t.calls[0].max}.`);
