import assert from 'node:assert/strict';
import {SpendBudget,BudgetExceeded,budgetFrom,estimateTokens,DEFAULT_BUDGET} from '../lib/architecture/budget.ts';
import {ai,paidTiers} from '../lib/commerce/offer.ts';
import {generateWithFallback} from '../lib/architecture/provider.ts';
import {LUNA_ENDPOINT,lunaCost} from '../lib/architecture/luna.ts';
import {VERIFY_ENDPOINT,verifyCost} from '../lib/architecture/verify.ts';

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
// The plan's cap per credit (offer.ai.perCreditUsd: $0.05 free, $0.08 paid); the setting can only lower it.
assert.deepEqual(paidTiers.map(t=>budgetFrom(()=>'',ai.perCreditUsd[t]).capUsd),[.08,.08]);assert.equal(budgetFrom(()=>'',ai.perCreditUsd.espresso).capUsd,DEFAULT_BUDGET.usd);
assert.equal(budgetFrom(n=>n==='GENERATION_BUDGET_USD'?'0.2':'',.08).capUsd,.08,'the setting never lifts a plan’s cap');assert.equal(budgetFrom(n=>n==='GENERATION_BUDGET_USD'?'0.02':'',.08).capUsd,.02);

// Worst case end to end: every GPT-6 Luna call bills its whole output ceiling and returns an
// unusable answer — both attempts of the full-graph path, then both of the compact fallback.
// A long document maximises input.
const doc=Array.from({length:900},(_,i)=>`Line ${i}: the ingestion service writes events to the queue and the worker reads them back.`).join('\n').slice(0,79000);
type Failure=Error&{usage?:{costUsd:number}};
const run=async(budget?:SpendBudget,document=doc)=>{
 const calls:{url:string;max:number;usd:number}[]=[];const real=globalThis.fetch;
 globalThis.fetch=(async(url:string,init:RequestInit)=>{
  const body=JSON.parse(String(init.body)),input=estimateTokens(JSON.stringify(body.input||body)+(body.instructions||''));
  if(url===VERIFY_ENDPOINT){calls.push({url:'typesafe',max:0,usd:verifyCost(input)});return Response.json({usage:{input_tokens:input},answers:{}});}
  assert.equal(url,LUNA_ENDPOINT);
  // Billed as cache writes, the dearest input rate, so the worst case really is the worst case.
  const usage={input_tokens:input,input_tokens_details:{cached_tokens:0,cache_write_tokens:input},output_tokens:body.max_output_tokens};
  calls.push({url:body.stream?'luna-compact':'luna',max:body.max_output_tokens,usd:lunaCost(usage)});
  if(body.stream)return new Response(`data: ${JSON.stringify({type:'response.output_text.delta',delta:'garbage\n'})}\n\ndata: ${JSON.stringify({type:'response.completed',response:{status:'completed',usage}})}\n\n`);
  return Response.json({status:'completed',usage,output:[{type:'message',content:[{type:'output_text',text:'{"nodes":'}]}]});
 }) as typeof fetch;
 try{await generateWithFallback(document,{openai:'k',typesafe:'k'},new AbortController().signal,undefined,budget);assert.fail('the adversarial provider never succeeds');}
 catch(e){const error=e as Failure;return {error,calls,cost:error.usage?.costUsd??0};}
 finally{globalThis.fetch=real;}
};
const total=(r:{calls:{usd:number}[]})=>+r.calls.reduce((n,c)=>n+c.usd,0).toFixed(5);
const before=await run();
// At Luna's prices the whole worst case fits inside the default cap: the guard lets it run.
const guard=new SpendBudget();const after=await run(guard);
console.log(JSON.stringify({unguarded:{calls:before.calls,billedUsd:total(before)},guarded:{report:guard.report,error:after.error?.name}},null,0));
assert.deepEqual(before.calls.map(c=>c.url),['luna','luna','luna-compact','luna-compact'],'two full-graph attempts, then the compact fallback twice');
assert.equal(before.calls[0].max,9000);assert.equal(before.calls[2].max,4000);
assert.ok(guard.spentUsd<=guard.capUsd*1.02,`spent ${guard.spentUsd} over cap ${guard.capUsd}`);
assert.ok(after.error.usage,'a failed generation carries usage so the route releases the credit');
// A tight operator cap stops the run and shrinks calls rather than refusing the first outright.
const tight=new SpendBudget(0.01);const t=await run(tight);
assert.equal(t.error.name,'BudgetExceeded','the guard, not the provider, ended the run');
assert.ok(tight.spentUsd<=0.01*1.02,`tight spent ${tight.spentUsd}`);
assert.ok(t.calls.length<before.calls.length,'fewer billable calls than unguarded');
assert.ok(t.error.usage,'a budget stop carries usage');
// A typical 3k-character document runs the full chain for a fraction of a cent.
const typical=new SpendBudget();const ty=await run(typical,doc.slice(0,3000));assert.equal(ty.calls.length,4);assert.ok(typical.spentUsd<0.02);
console.log(`PASS: budget unit rules, clamped settings. Worst-case failed generation on Luna: $${total(before)} unguarded (${before.calls.length} calls), within the $${guard.capUsd} cap; a $0.01 cap stops it at $${tight.spentUsd.toFixed(4)} after ${t.calls.length} calls; a typical document's full failure chain costs $${typical.spentUsd.toFixed(4)}.`);
