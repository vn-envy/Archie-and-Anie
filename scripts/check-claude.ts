import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {anthropicMock,type Scene} from './anthropic-mock.ts';
import {generateWithFallback,transcribeWithFallback} from '../lib/architecture/provider.ts';
import {generateCompact,COMPACT_SYSTEM,type BuildEvent} from '../lib/architecture/generate-compact.ts';
import {CLAUDE_COMPACT_MAX_OUTPUT,CLAUDE_PAUSE,CLAUDE_PRICING,claudeCost,claudeFits,claudeFrom,claudeRate,generateCompactViaClaude,resetClaudePause,type ClaudeConfig,type ClaudeModel} from '../lib/architecture/claude.ts';
import {BudgetExceeded,SpendBudget,estimateTokens} from '../lib/architecture/budget.ts';
import {LUNA_ENDPOINT,lunaCost} from '../lib/architecture/luna.ts';
import {VERIFY_ENDPOINT} from '../lib/architecture/verify.ts';

/** Claude as the primary provider, against the local Messages API mock (scripts/anthropic-mock.ts)
 *  that the official SDK is pointed at through baseURL, with GPT-6 Luna mocked behind fetch as in
 *  check-compact and check-budget. No network, no keys. */
const mock=await anthropicMock(),{baseURL,seen}=mock;
const claude=(model:ClaudeModel='claude-haiku-5-5',more:Partial<ClaudeConfig>={}):ClaudeConfig=>({apiKey:'test-key',model,baseURL,...more});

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
const reset=(next:Scene[])=>{mock.play(next);luna.calls=0;luna.bodies.length=0;luna.fail=0;warnings.length=0;resetClaudePause();};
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
 // Spacing and case in the settings do not silently leave Claude off, and a bad config is said once.
 assert.deepEqual(env({MODEL_PROVIDER:' Claude ',CLAUDE_MODEL:' claude-haiku-5-5 ',ANTHROPIC_API_KEY:'k\n'}),{apiKey:'k',model:'claude-haiku-5-5',baseURL:undefined});
 errors.length=0;env({MODEL_PROVIDER:'claude',ANTHROPIC_API_KEY:'k'});env({MODEL_PROVIDER:'claude',ANTHROPIC_API_KEY:'k'});assert.equal(errors.length,1,'logged once per isolate, not per generation');

 // 1. Prices: plain input, 1.25x cache writes, cache reads, output; the guard reserves at the write rate.
 const u={input_tokens:1000,cache_creation_input_tokens:2000,cache_read_input_tokens:3000,output_tokens:500} as Parameters<typeof claudeCost>[1];
 const near=(a:number,b:number)=>assert(Math.abs(a-b)<1e-12,`${a} != ${b}`);
 near(claudeCost('claude-haiku-5-5',u),(1000*0.10+2000*0.125+3000*0.01+500*0.50)/1e6);
 near(claudeCost('claude-sonnet-5-5',u),(1000*2+2000*2.5+3000*0.10+500*10)/1e6);
 near(claudeCost('claude-opus-5-5',u),(1000*4+2000*5+3000*0.20+500*20)/1e6);
 assert.deepEqual(claudeRate('claude-haiku-5-5'),{input:0.125,output:0.5,per:1e6});
 // Haiku over 100,000 prompt tokens (cache reads and writes included) bills every token at its long-prompt card.
 const over={input_tokens:60000,cache_creation_input_tokens:20000,cache_read_input_tokens:20001,output_tokens:500} as Parameters<typeof claudeCost>[1];
 near(claudeCost('claude-haiku-5-5',over),(60000*0.50+20000*0.625+20001*0.05+500*2.50)/1e6);
 near(claudeCost('claude-haiku-5-5',{...over,cache_read_input_tokens:20000} as typeof over),(60000*0.10+20000*0.125+20000*0.01+500*0.50)/1e6);
 near(claudeCost('claude-sonnet-5-5',over),(60000*2+20000*2.5+20001*0.10+500*10)/1e6);
 assert.equal(claudeFits('claude-haiku-5-5',50000),true);assert.equal(claudeFits('claude-haiku-5-5',50001),false);assert.equal(claudeFits('claude-sonnet-5-5',900000),true);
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

 // 14. A stream that stops part-way is Claude's failure, not the generation's: the body cut off,
 // the connection lost, an event that is not JSON, a 200 with no events. Luna answers, and what
 // Claude streamed is billed (at least the text that arrived, not message_start's single token).
 for(const [name,scene] of [['ends without message_stop',{text:ir,cut:'close'}],['loses its connection',{text:ir,cut:'destroy'}],['sends an unreadable event',{text:ir,garble:true}],['sends no events',{text:ir,empty:true}]] as [string,Scene][]){
  reset([scene]);const drawn:BuildEvent[]=[];const c=fell(await run({emit:e=>drawn.push(e)}));
  assert.equal(c.provider,'luna-typesafe',name);assert.equal(seen.length,1,`${name}: no SDK retry once the body has started`);assert(warnings.some(w=>/"reason":"interrupted"/.test(w)),name);
  if(scene.empty)continue;
  assert(drawn.some(e=>e.type==='concept'),`${name}: the studio drew the part that arrived`);
  const usage=c.primaryUsage as {costUsd:number;outputTokens:number};assert(usage.costUsd>0&&usage.outputTokens>=estimateTokens(ir.slice(0,ir.length/2))-60,`${name}: billed ${usage.outputTokens} output tokens`);
  near(c.usage.costUsd,usage.costUsd+lunaCost(lunaUsage));
 }

 // 15. retry-after is never waited out: a 429 falls back at once without a retry (the API sends
 // retry-after on rate limits, and SDK 0.131 would sleep the full value), a 529 or 500 retries once
 // after the SDK's short backoff whatever the header says.
 for(const [scene,calls] of [[{status:429,type:'rate_limit_error',headers:{'retry-after':'20'}},1],[{status:429,type:'rate_limit_error',headers:{'retry-after-ms':'90000'}},1],[{status:529,type:'overloaded_error',headers:{'retry-after':'90'}},2],[{status:500,type:'api_error',headers:{'retry-after':'30'}},2]] as [Scene,number][]){
  reset([scene]);const t0=Date.now();const w=fell(await run());
  assert(Date.now()-t0<3000,`fell back in ${Date.now()-t0} ms, not after retry-after`);assert.equal(seen.length,calls);assert.equal(w.provider,'luna-typesafe');
 }
 assert(warnings.some(w=>/"reason":"server_error","status":500/.test(w)));

 // 16. Credits or a spend limit running out arrive as a 400: logged as billing so an alert can find it.
 reset([{status:400,type:'invalid_request_error',message:'Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits.'}]);
 const b=fell(await run());assert.equal(seen.length,1);assert.equal(b.provider,'luna-typesafe');assert(warnings.some(w=>/"reason":"billing","status":400/.test(w)));
 reset([{status:400,type:'invalid_request_error',message:'max_tokens: must be positive'}]);await run();assert(warnings.some(w=>/"reason":"bad_request"/.test(w)));

 // 17. A repair that Claude cannot answer still falls back, billed for both attempts.
 reset([{text:'title Nothing here\nnote The model rambled.\n'},{status:529,type:'overloaded_error'}]);const two=fell(await run());
 assert.equal(seen.length,3,'first attempt, then the repair and its one retry');assert.equal((two.primaryUsage as {attempts:number}).attempts,2);assert(two.primaryUsage.costUsd>0,'the first attempt is billed');
 near(two.usage.costUsd,two.primaryUsage.costUsd+lunaCost(lunaUsage));

 // 18. Text over several blocks: a block's last line never runs into the next block's first.
 const lines=ir.split('\n'),blocks=[lines.slice(0,7).join('\n'),lines.slice(7).join('\n')];
 reset([{blocks}]);const split=await run();assert.equal(split.provider,'claude-compact');
 assert.deepEqual(split.architecture.nodes,p.architecture.nodes);assert.deepEqual(split.architecture.edges,p.architecture.edges);

 // 19. The per-call timer: a Claude that is too slow falls back with reason timeout, streamed or not.
 reset([{text:ir,delayMs:60}]);let t0=Date.now();const slow=fell(await run({claude:claude('claude-haiku-5-5',{timeoutMs:400})}));
 assert(Date.now()-t0<3000);assert.equal(slow.provider,'luna-typesafe');assert(warnings.some(w=>/"reason":"timeout"/.test(w)));
 reset([{text:observations,delayMs:2000}]);t0=Date.now();const slowImage=await transcribeWithFallback(image,{openai:'k',typesafe:''},new AbortController().signal,new SpendBudget(),claude('claude-haiku-5-5',{timeoutMs:400}));
 assert(Date.now()-t0<1900);assert.equal(slowImage.usage.model,'gpt-6-luna');assert(warnings.some(w=>/vision fell back .*"reason":"timeout"/.test(w)));
 // A non-streamed answer cut half-way is Claude's failure too.
 reset([{text:observations,cut:'destroy'}]);const cutImage=await transcribeWithFallback(image,{openai:'k',typesafe:''},new AbortController().signal,new SpendBudget(),claude());
 assert.equal(cutImage.usage.model,'gpt-6-luna');assert(warnings.some(w=>/vision fell back .*"reason":"interrupted"/.test(w)));

 // 20. Haiku's long-prompt card: a document whose prompt could pass 100,000 tokens never reaches
 // Claude; Luna answers it. Sonnet has one card at any length and takes it, budget permitting.
 const long=`${document}\n${'架构'.repeat(37000)}`;assert(long.length<=80000&&!claudeFits('claude-haiku-5-5',estimateTokens(long)));
 const runLong=(c:ClaudeConfig,b?:SpendBudget)=>generateWithFallback(long,{openai:'k',typesafe:''},new AbortController().signal,undefined,b,{claude:c});
 reset([{text:ir}]);const lp=fell(await runLong(claude()));
 assert.equal(seen.length,0);assert.equal(lp.provider,'luna-typesafe');assert.equal(lp.primaryUsage.costUsd,0);assert(warnings.some(w=>/"reason":"long_prompt"/.test(w)));
 reset([{text:ir}]);const sonnet=await runLong(claude('claude-sonnet-5-5'),new SpendBudget(0.25));assert.equal(seen.length,1);assert.equal(sonnet.provider,'claude-compact');
 // An image wider than Claude's 8000 px (checkImage allows 8192) goes to Luna without a wasted call.
 const wide=new Uint8Array(png);wide.set([0,0,0x1f,0xa4],16);const wideImage=`data:image/png;base64,${Buffer.from(wide).toString('base64')}`;
 reset([{text:observations}]);const wr=await transcribeWithFallback(wideImage,{openai:'k',typesafe:''},new AbortController().signal,new SpendBudget(),claude());
 assert.equal(seen.length,0);assert.equal(wr.usage.model,'gpt-6-luna');assert(warnings.some(w=>/"reason":"image_too_large"/.test(w)));

 // 21. Pause: after three failures in a row that would repeat for everyone, this isolate skips
 // Claude (text and images) for CLAUDE_PAUSE.ms, logged once, then tries it again. Refusals and
 // other answers about one request never pause it, and any answer ends the run.
 const {ms}=CLAUDE_PAUSE;CLAUDE_PAUSE.ms=500;
 try{
  reset([{status:401,type:'authentication_error'}]);
  for(let i=1;i<=3;i++){assert.equal((await run()).fallbackUsed,true);assert.equal(seen.length,i);}
  assert.equal(warnings.filter(w=>/^Claude paused for 0.5 s after 3 failures in a row \{"reason":"auth","status":401\}/.test(w)).length,1);
  const paused=await run();assert.equal(seen.length,3,'paused: Claude is not called');assert.equal(paused.provider,'luna-typesafe');assert.equal(paused.fallbackUsed,false);
  assert.equal((await transcribeWithFallback(image,{openai:'k',typesafe:''},new AbortController().signal,new SpendBudget(),claude())).usage.model,'gpt-6-luna');assert.equal(seen.length,3);
  await new Promise(r=>setTimeout(r,550));mock.play([{text:ir}]);assert.equal((await run()).provider,'claude-compact','tried again after the pause');
  reset([{text:'',stop:'refusal'}]);for(let i=0;i<4;i++)await run();assert.equal(seen.length,4,'refusals never pause Claude');
  reset([{status:529,type:'overloaded_error'},{status:529,type:'overloaded_error'},{status:529,type:'overloaded_error'},{status:529,type:'overloaded_error'},{text:ir},{status:401,type:'authentication_error'}]);
  await run();await run();await run();await run();assert.equal(seen.length,6,'two failures, an answer, then failures count from zero again');assert(!warnings.some(w=>/^Claude paused/.test(w)));
 }finally{CLAUDE_PAUSE.ms=ms;resetClaudePause();}
}finally{globalThis.fetch=real;console.warn=warn;console.error=error;mock.close();}

console.log(`PASS: Claude primary on the official SDK against a local Messages API mock — settings (no default model, unpriced and keyless configs refused, trimmed, logged once), price table with cache reads, 1.25x writes and Haiku's long-prompt card, streamed IR identical to the Luna compact path, explicit low effort, cached system prompt read on the next generation and the repair, fallback to Luna on 529 (after one retry), mid-stream overload, 429, 500, refusal, max_tokens, a bad key, credits run out, a stream cut, dropped, unreadable or empty, a repair that cannot be answered and the per-call timeout, retry-after never waited out, text over several blocks, long prompts and over-wide images kept off Claude, a pause after repeated failures, no fallback after a client abort or a budget stop, Luna when Opus cannot fit the budget, Luna only without CLAUDE_MODEL, Claude vision with a Luna fallback.`);
