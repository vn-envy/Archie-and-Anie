import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {anthropicMock,type Scene} from './anthropic-mock.ts';
import {generateWithFallback,transcribeWithFallback} from '../lib/architecture/provider.ts';
import {generateCompact,COMPACT_SYSTEM,type BuildEvent} from '../lib/architecture/generate-compact.ts';
import {CLAUDE_COMPACT_MAX_OUTPUT,CLAUDE_PRICING,claudeCost,claudeFrom,claudeRate,generateCompactViaClaude,type ClaudeConfig,type ClaudeModel} from '../lib/architecture/claude.ts';
import {BudgetExceeded,SpendBudget} from '../lib/architecture/budget.ts';
import {LUNA_ENDPOINT,lunaCost} from '../lib/architecture/luna.ts';
import {VERIFY_ENDPOINT} from '../lib/architecture/verify.ts';

/** Claude as the primary provider, against the local Messages API mock (scripts/anthropic-mock.ts)
 *  that the official SDK is pointed at through baseURL, with GPT-6 Luna mocked behind fetch as in
 *  check-compact and check-budget. No network, no keys. */
const mock=await anthropicMock(),{baseURL,seen}=mock;
const claude=(model:ClaudeModel='claude-haiku-5-5'):ClaudeConfig=>({apiKey:'test-key',model,baseURL});

// GPT-6 Luna behind fetch: the compact stream, the full-graph JSON answer and image reading.
const document=readFileSync('docs/evaluations/consistency-article/article.md','utf8'),source=document.split('\n');
const ir=readFileSync('scripts/fixtures/compact/article.mock.ir','utf8');
const real=globalThis.fetch;const luna={calls:0,bodies:[] as {stream?:boolean;input?:{content?:unknown}[]}[],legacy:'',vision:'',fail:0};
const lunaUsage={input_tokens:4200,input_tokens_details:{cached_tokens:3000},output_tokens:900};
const responsesSse=(text:string)=>{const parts:string[]=[];for(let i=0;i<text.length;i+=41)parts.push(`data: ${JSON.stringify({type:'response.output_text.delta',delta:text.slice(i,i+41)})}\n\n`);parts.push(`data: ${JSON.stringify({type:'response.completed',response:{status:'completed',usage:lunaUsage}})}\n\n`);return new Response(new ReadableStream({start(c){for(const p of parts)c.enqueue(new TextEncoder().encode(p));c.close();}}),{headers:{'content-type':'text/event-stream'}});};
globalThis.fetch=(async(url:string|URL|Request,init?:RequestInit)=>{
 const u=String(url);
 if(u===VERIFY_ENDPOINT)throw new Error('TypeSafe is not configured in this check');
 if(u!==LUNA_ENDPOINT)return real(url,init);
 luna.calls++;const body=JSON.parse(String(init?.body)) as (typeof luna.bodies)[number];luna.bodies.push(body);
 if(luna.fail)return Response.json({error:{code:'server_error'}},{status:500});
 if(body.stream)return responsesSse(ir);
 const text=Array.isArray(body.input?.[0]?.content)?luna.vision:luna.legacy;
 return Response.json({status:'completed',usage:lunaUsage,output:[{type:'message',content:[{type:'output_text',text}]}]});
}) as typeof fetch;
const warnings:string[]=[],errors:string[]=[];const {warn,error}=console;
console.warn=(...a:unknown[])=>{warnings.push(a.join(' '));};console.error=(...a:unknown[])=>{errors.push(a.join(' '));};
const reset=(next:Scene[])=>{mock.play(next);luna.calls=0;luna.bodies.length=0;luna.fail=0;warnings.length=0;};
const fell=<T extends {fallbackUsed:boolean}>(r:T)=>{assert(r.fallbackUsed&&'primaryUsage' in r&&'costComplete' in r,'the fallback answered');return r as T&{primaryUsage:{costUsd:number};costComplete:boolean};};
const run=(opts:{claude?:ClaudeConfig|null;extractor?:'legacy'|'compact';budget?:SpendBudget;signal?:AbortSignal;emit?:(e:BuildEvent)=>void}={})=>generateWithFallback(document,{openai:'k',typesafe:''},opts.signal??new AbortController().signal,undefined,opts.budget,{extractor:opts.extractor,emit:opts.emit,claude:opts.claude===undefined?claude():opts.claude});

try{
 // 0. Settings: Luna unless MODEL_PROVIDER=claude names a priced model and a key; never a silent default.
 const env=(v:Record<string,string>)=>claudeFrom(n=>v[n]??'');
 assert.equal(env({}),null);assert.equal(env({MODEL_PROVIDER:'luna',CLAUDE_MODEL:'claude-haiku-5-5',ANTHROPIC_API_KEY:'k'}),null);
 assert.equal(env({MODEL_PROVIDER:'claude',ANTHROPIC_API_KEY:'k'}),null);assert(errors.some(e=>/CLAUDE_MODEL is not set/.test(e)),'a missing model is logged');
 assert.equal(env({MODEL_PROVIDER:'claude',CLAUDE_MODEL:'claude-haiku-4-5',ANTHROPIC_API_KEY:'k'}),null,'an unpriced model is refused');
 assert.equal(env({MODEL_PROVIDER:'claude',CLAUDE_MODEL:'toString',ANTHROPIC_API_KEY:'k'}),null);
 assert.equal(env({MODEL_PROVIDER:'claude',CLAUDE_MODEL:'claude-sonnet-5-5'}),null,'no key, no Claude');
 assert.deepEqual(env({MODEL_PROVIDER:'claude',CLAUDE_MODEL:'claude-sonnet-5-5',ANTHROPIC_API_KEY:'k'}),{apiKey:'k',model:'claude-sonnet-5-5',baseURL:undefined});
 assert(!errors.some(e=>e.includes('test-key')||/"k"/.test(e)),'the key is never logged');

 // 1. Prices: plain input, 1.25x cache writes, cache reads, output; the guard reserves at the write rate.
 const u={input_tokens:1000,cache_creation_input_tokens:2000,cache_read_input_tokens:3000,output_tokens:500} as Parameters<typeof claudeCost>[1];
 const near=(a:number,b:number)=>assert(Math.abs(a-b)<1e-12,`${a} != ${b}`);
 near(claudeCost('claude-haiku-5-5',u),(1000*0.10+2000*0.125+3000*0.01+500*0.50)/1e6);
 near(claudeCost('claude-sonnet-5-5',u),(1000*2+2000*2.5+3000*0.10+500*10)/1e6);
 near(claudeCost('claude-opus-5-5',u),(1000*4+2000*5+3000*0.20+500*20)/1e6);
 assert.deepEqual(claudeRate('claude-haiku-5-5'),{input:0.125,output:0.5,per:1e6});
 assert.deepEqual(Object.keys(CLAUDE_PRICING),['claude-haiku-5-5','claude-sonnet-5-5','claude-opus-5-5']);

 // 2. Happy path: the IR streams, is grounded line by line and becomes a valid architecture; the
 // studio receives exactly the build events the Luna compact path sends for the same answer.
 const lunaEvents:BuildEvent[]=[];const viaLuna=await generateCompact(document,{openai:'k'},undefined,undefined,e=>lunaEvents.push(e));
 reset([{text:ir}]);const events:BuildEvent[]=[];const budget=new SpendBudget();
 const p=await run({budget,emit:e=>events.push(e)});
 assert.equal(p.provider,'claude-compact');assert.equal(p.fallbackUsed,false);assert.equal(luna.calls,0);
 assert.deepEqual(events,lunaEvents,'same line protocol, same build events');
 assert.equal(p.architecture.nodes.length,7);assert.equal(p.architecture.edges.length,7);
 assert.deepEqual(p.architecture.nodes,viaLuna.architecture.nodes);assert.deepEqual(p.architecture.edges,viaLuna.architecture.edges);
 assert.equal(new Set(p.architecture.flows.flatMap(f=>f.edgeIds)).size,p.architecture.edges.length,'tours cover every connection');
 const [{body,headers}]=seen;
 assert.equal(seen.length,1);assert.equal(body.model,'claude-haiku-5-5');assert.equal(body.stream,true);assert.equal(body.max_tokens,CLAUDE_COMPACT_MAX_OUTPUT);
 assert.deepEqual(body.output_config,{effort:'low'},'effort is set explicitly');
 for(const k of ['thinking','temperature','top_p','top_k'])assert.equal(body[k],undefined,`${k} is not sent`);
 assert.deepEqual(body.system,[{type:'text',text:COMPACT_SYSTEM,cache_control:{type:'ephemeral'}}],'the stable system prompt carries the breakpoint');
 assert.equal(body.messages.length,1);assert.equal(body.messages[0].role,'user');assert.match(body.messages[0].content[0].text??'',/^\[L1\] /);
 assert.equal(headers['x-api-key'],'test-key');assert.ok(headers['anthropic-version']);assert.equal(headers.authorization,undefined);
 assert.equal(p.usage.model,'claude-haiku-5-5-compact');

 // 3. Cache accounting: the first generation wrote the prefix, the next one reads it, and cost
 // and budget follow the price table exactly.
 const first=p.usage,firstSpent=budget.spentUsd;near(first.costUsd,firstSpent);
 reset([{text:ir}]);const again=new SpendBudget();const q=await run({budget:again});
 const call=(i:number)=>({plain:Math.ceil(JSON.stringify(seen[i].body.messages).length/4),prefix:Math.ceil(JSON.stringify({model:seen[i].body.model,system:[{type:'text',text:COMPACT_SYSTEM}]}).length/4)});
 const c0=call(0);assert(c0.prefix>=512,'the compact system prompt is long enough to cache');
 assert.equal(q.usage.cachedTokens,c0.prefix,'second generation reads the system prompt from the cache');
 assert.equal(q.usage.inputTokens,c0.plain+c0.prefix,'input is the whole prompt, cached part included');
 near(q.usage.costUsd,claudeCost('claude-haiku-5-5',{input_tokens:c0.plain,cache_creation_input_tokens:0,cache_read_input_tokens:c0.prefix,output_tokens:Math.ceil(ir.length/4)+40} as Parameters<typeof claudeCost>[1]));
 near(again.spentUsd,q.usage.costUsd);assert(q.usage.costUsd<first.costUsd,'a cache read is cheaper than the first write');
 assert.equal(first.cachedTokens,0);

 // 4. Repair stays on Claude and keeps the cached prefix: the system prompt is byte-identical, the
 // note and the previous answer go in the user turn, and only the first attempt streams.
 reset([{text:'title Nothing here\nnote The model rambled.\n'},{text:ir}]);const ev4:BuildEvent[]=[];
 const repaired=await generateCompactViaClaude(document,claude(),undefined,undefined,e=>ev4.push(e));
 assert.equal(repaired.usage.attempts,2);assert.equal(seen.length,2);
 assert.deepEqual(seen[1].body.system,seen[0].body.system);assert.equal(repaired.usage.cachedTokens>0,true);
 assert.match(seen[1].body.messages[0].content.at(-1)?.text??'',/could not be used/);assert.match(seen[1].body.messages[0].content[1].text??'',/^PREVIOUS ANSWER/);
 assert.equal(ev4.filter(e=>e.type==='concept').length,0);

 // Luna's full-graph answer for the fallbacks below, cited by line number like a real one.
 const line=(ev:string)=>ev?source.findIndex(l=>l.trim()===ev.trim())+1:0;
 luna.legacy=JSON.stringify({title:viaLuna.architecture.title,summary:viaLuna.architecture.summary,nodes:viaLuna.architecture.nodes.map(n=>({id:n.id,label:n.label,kind:n.kind,icon:n.icon,description:n.description,evidence:line(n.evidence)})),
  edges:viaLuna.architecture.edges.map(e=>({id:e.id,source:e.source,target:e.target,label:e.label,kind:e.kind,evidence:e.inferred?0:line(e.evidence),inferred:e.inferred})),boundaries:[],flows:[],notes:[]});

 // 5. 529 overloaded, twice (the SDK retries once): Luna's default full-graph path answers.
 reset([{status:529,type:'overloaded_error'}]);const o=fell(await run());
 assert.equal(seen.length,2,'one SDK retry, then the fallback');assert.equal(o.provider,'luna-typesafe');assert.equal(o.fallbackUsed,true);assert.equal(luna.calls,1);
 assert.equal(o.primaryUsage.costUsd,0);assert(warnings.some(w=>/claude-compact fell back to luna-typesafe .*"reason":"overloaded","status":529/.test(w)));
 // An overload inside the stream has no status, only its type; what was billed so far still counts.
 reset([{text:ir,midError:'overloaded_error'}]);const m=fell(await run({extractor:'compact'}));
 assert.equal(m.provider,'luna-compact');assert.equal(seen.length,1);assert(m.primaryUsage.costUsd>0,'input billed before the error is counted');
 assert(warnings.some(w=>/"reason":"overloaded"/.test(w)));near(m.usage.costUsd,m.primaryUsage.costUsd+lunaCost(lunaUsage));near(o.usage.costUsd,lunaCost(lunaUsage));
 // 429 and 500 fall back too, after the one retry.
 reset([{status:429,type:'rate_limit_error'}]);assert.equal((await run()).fallbackUsed,true);assert(warnings.some(w=>/"reason":"rate_limited"/.test(w)));
 reset([{status:500,type:'api_error'}]);assert.equal((await run()).fallbackUsed,true);assert(warnings.some(w=>/"reason":"server_error"/.test(w)));

 // 6. Refusal: no repair on Claude (the same request would be declined again), straight to Luna.
 reset([{text:ir.slice(0,400),stop:'refusal'}]);const r=fell(await run({extractor:'compact'}));
 assert.equal(seen.length,1);assert.equal(r.provider,'luna-compact');assert.equal(r.fallbackUsed,true);assert(r.primaryUsage.costUsd>0);assert(warnings.some(w=>/"reason":"refusal"/.test(w)));
 near(r.usage.costUsd,r.primaryUsage.costUsd+lunaCost(lunaUsage));assert(r.costComplete);

 // 7. max_tokens: the answer is cut off; Luna answers rather than a repair that would be cut too.
 reset([{text:ir.slice(0,900),stop:'max_tokens',output:'max'}]);const x=await run();
 assert.equal(seen.length,1);assert.equal(x.provider,'luna-typesafe');assert(warnings.some(w=>/"reason":"max_tokens"/.test(w)));

 // 8. A bad key (or billing, or a bad request) is Claude's alone: Luna serves, without an SDK retry.
 reset([{status:401,type:'authentication_error'}]);const k=await run();
 assert.equal(seen.length,1);assert.equal(k.provider,'luna-typesafe');assert(warnings.some(w=>/"reason":"auth","status":401/.test(w)));

 // 9. Client abort mid-stream: no fallback, no further spend.
 reset([{text:ir,delayMs:40}]);const abort=new AbortController();
 await assert.rejects(()=>run({signal:abort.signal,emit:()=>abort.abort()}),(e:Error)=>e.name==='AbortError');
 assert.equal(luna.calls,0,'nothing is spent after the visitor leaves');assert.equal(seen.length,1);assert(!warnings.some(w=>/fell back/.test(w)));

 // 10. MODEL_PROVIDER=claude without CLAUDE_MODEL: Luna alone, Claude never called.
 reset([{text:ir}]);const none=await run({claude:claudeFrom(n=>({MODEL_PROVIDER:'claude',ANTHROPIC_API_KEY:'k'} as Record<string,string>)[n]??'')});
 assert.equal(seen.length,0);assert.equal(none.provider,'luna-typesafe');assert.equal(none.fallbackUsed,false);assert.equal(luna.calls,1);

 // 11. Budget. (a) Claude spent and the guard stops the repair: the generation ends, no Luna.
 reset([{text:'garbage\n',output:'max'}]);const tight=new SpendBudget(0.03);
 await assert.rejects(()=>run({claude:claude('claude-sonnet-5-5'),budget:tight}),(e:Error&{usage?:{costUsd:number}})=>(e.usage?.costUsd??0)>0&&e instanceof BudgetExceeded);
 assert.equal(seen.length,1);assert.equal(luna.calls,0,'a budget stop never spends again');assert(tight.spentUsd<=0.03*1.02,`spent ${tight.spentUsd}`);
 // (b) Opus does not fit a $0.005 budget even for its first call; nothing was spent, so Luna serves.
 reset([{text:ir}]);const small=new SpendBudget(0.005);const fit=await run({claude:claude('claude-opus-5-5'),budget:small});
 assert.equal(seen.length,0);assert.equal(fit.provider,'luna-typesafe');assert.equal(fit.fallbackUsed,true);assert(warnings.some(w=>/"reason":"budget"/.test(w)));assert(small.spentUsd<=0.005*1.02);

 // 12. When Luna fails too, the visitor gets Luna's error (the route's 503), not a hang.
 reset([{status:529,type:'overloaded_error'}]);luna.fail=1;
 await assert.rejects(()=>run(),/returned 500/);

 // 13. Image reading on Claude vision (plain JSON), and Luna vision when Claude declines.
 const png=new Uint8Array(33);png.set([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,0,0,0,13,0x49,0x48,0x44,0x52,0,0,0,200,0,0,0,120,8,2,0,0,0]);
 const image=`data:image/png;base64,${Buffer.from(png).toString('base64')}`;
 const observations='Box labelled "Web app"\nBox labelled "API"\nArrow from "Web app" to "API", arrowhead at "API"\nBox labelled "Postgres"\nArrow from "API" to "Postgres"';
 reset([{text:observations}]);const seenImage=await transcribeWithFallback(image,{openai:'k',typesafe:''},new AbortController().signal,new SpendBudget(),claude());
 assert.match(seenImage.document,/^Transcribed from an uploaded 200x120 PNG sketch\.\nBox labelled "Web app"/);assert.equal(seenImage.usage.model,'claude-haiku-5-5');assert.equal(luna.calls,0);
 const vb=seen[0].body;assert.equal(vb.stream,undefined);assert.deepEqual(vb.output_config,{effort:'low'});assert.equal(vb.messages[0].content[0].type,'image');
 assert.deepEqual(vb.messages[0].content[0].source,{type:'base64',media_type:'image/png',data:image.split(',')[1]});assert.equal(vb.messages[0].content[1].type,'text');
 reset([{text:'',stop:'refusal'}]);luna.vision=observations;const lunaImage=await transcribeWithFallback(image,{openai:'k',typesafe:''},new AbortController().signal,new SpendBudget(),claude());
 assert.equal(luna.calls,1);assert.equal(lunaImage.usage.model,'gpt-6-luna');assert(lunaImage.usage.costUsd>0);assert(warnings.some(w=>/vision fell back to luna vision .*"reason":"refusal"/.test(w)));
 // A picture with nothing readable is the picture's fault: no second model is asked.
 reset([{text:'NO DIAGRAM FOUND'}]);await assert.rejects(()=>transcribeWithFallback(image,{openai:'k',typesafe:''},new AbortController().signal,undefined,claude()),/does not look like an architecture diagram/);assert.equal(luna.calls,0);
}finally{globalThis.fetch=real;console.warn=warn;console.error=error;mock.close();}

console.log(`PASS: Claude primary on the official SDK against a local Messages API mock — settings (no default model, unpriced and keyless configs refused), price table with cache reads and 1.25x writes, streamed IR identical to the Luna compact path, explicit low effort, cached system prompt read on the next generation and the repair, fallback to Luna on 529 (after one retry), mid-stream overload, 429, 500, refusal, max_tokens and a bad key, no fallback after a client abort or a budget stop, Luna when Opus cannot fit the budget, Luna only without CLAUDE_MODEL, Claude vision with a Luna fallback.`);
