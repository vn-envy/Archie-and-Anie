import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {anthropicMock,isLessonDraft,lessonScenes,type Scene} from './anthropic-mock.ts';
import {generateWithFallback,generateLessonWithFallback,transcribeWithFallback,stages} from '../lib/architecture/provider.ts';
import {generateCompact,COMPACT_SYSTEM,type BuildEvent} from '../lib/architecture/generate-compact.ts';
import {CLAUDE_COMPACT_MAX_OUTPUT,CLAUDE_PAUSE,CLAUDE_PRICING,claudeCost,claudeFits,claudeFrom,claudeRate,claudeThinking,draftLessonViaClaude,generateCompactViaClaude,resetClaudePause,type ClaudeConfig,type ClaudeModel} from '../lib/architecture/claude.ts';
import {LESSON_DRAFT,LESSON_MARKER,LESSON_SYSTEM,draftWithFallback,scriptDocument,type LessonInput} from '../lib/architecture/lesson.ts';
import {ProviderUnavailable,UnusableInput} from '../lib/architecture/model.ts';
import {BudgetExceeded,SpendBudget,estimateTokens} from '../lib/architecture/budget.ts';
import {LUNA_ENDPOINT,lunaCost} from '../lib/architecture/luna.ts';
import {VERIFY_ENDPOINT} from '../lib/architecture/verify.ts';
import {nodeIcon,type IconId} from '../lib/architecture/icon-catalog.ts';
import {isSoftwareIcon} from '../lib/architecture/software.ts';
import {finishExplain,repOf,type IconReport} from '../lib/ir/explain.ts';

/** Claude as the primary provider, against the local Messages API mock (scripts/anthropic-mock.ts)
 *  that the official SDK is pointed at through baseURL, with GPT-6 Luna mocked behind fetch as in
 *  check-compact and check-budget. No network, no keys. */
const mock=await anthropicMock(),{baseURL,seen}=mock;
const claude=(model:ClaudeModel='claude-haiku-5-5',more:Partial<ClaudeConfig>={}):ClaudeConfig=>({apiKey:'test-key',model,baseURL,...more});

// GPT-6 Luna behind fetch: the compact stream, the full-graph JSON answer and image reading.
const document=readFileSync('docs/evaluations/consistency-article/article.md','utf8'),source=document.split('\n');
const ir=readFileSync('scripts/fixtures/compact/article.mock.ir','utf8');
const real=globalThis.fetch;const luna={calls:0,bodies:[] as {stream?:boolean;instructions?:string;input?:{content?:unknown}[];max_output_tokens?:number;reasoning?:unknown}[],legacy:'',vision:'',fail:0,stream:'',draft:'',draftFail:0,draftStatus:'completed',typesafe:0};
const lunaUsage={input_tokens:4200,input_tokens_details:{cached_tokens:3000},output_tokens:900};
// A lesson draft (non-stream, its instructions start with the LESSON_SYSTEM marker) answers `luna.draft`; `luna.stream`,
// when set, replaces the compact IR the stream answers.
const responsesSse=(text:string)=>{const parts:string[]=[];for(let i=0;i<text.length;i+=41)parts.push(`data: ${JSON.stringify({type:'response.output_text.delta',delta:text.slice(i,i+41)})}\n\n`);parts.push(`data: ${JSON.stringify({type:'response.completed',response:{status:'completed',usage:lunaUsage}})}\n\n`);return new Response(new ReadableStream({start(c){for(const p of parts)c.enqueue(new TextEncoder().encode(p));c.close();}}),{headers:{'content-type':'text/event-stream'}});};
globalThis.fetch=(async(url:string|URL|Request,init?:RequestInit)=>{
 const u=String(url);
 if(u===VERIFY_ENDPOINT){luna.typesafe++;throw new Error('TypeSafe is not configured in this check');}
 if(u!==LUNA_ENDPOINT)return real(url,init);
 luna.calls++;const body=JSON.parse(String(init?.body)) as (typeof luna.bodies)[number];luna.bodies.push(body);
 if(luna.fail)return Response.json({error:{code:'server_error'}},{status:500});
 if(!body.stream&&String(body.instructions??'').startsWith(LESSON_MARKER)){if(luna.draftFail)return Response.json({error:{code:'server_error'}},{status:500});return Response.json({status:luna.draftStatus,...luna.draftStatus==='incomplete'?{incomplete_details:{reason:'max_output_tokens'}}:{},usage:lunaUsage,output:[{type:'message',content:[{type:'output_text',text:luna.draft}]}]});}
 if(body.stream)return responsesSse(luna.stream||ir);
 const text=Array.isArray(body.input?.[0]?.content)?luna.vision:luna.legacy;
 return Response.json({status:'completed',usage:lunaUsage,output:[{type:'message',content:[{type:'output_text',text}]}]});
}) as typeof fetch;
const warnings:string[]=[],errors:string[]=[];const {warn,error}=console;
console.warn=(...a:unknown[])=>{warnings.push(a.join(' '));};console.error=(...a:unknown[])=>{errors.push(a.join(' '));};
const reset=(next:Scene[])=>{mock.play(next);luna.calls=0;luna.bodies.length=0;luna.fail=0;luna.draftFail=0;luna.typesafe=0;warnings.length=0;resetClaudePause();};
/** Luna's calls by path: lesson drafts, compact streams, full-graph (legacy) answers and picture readings. */
const lunaPaths=()=>({draft:luna.bodies.filter(b=>!b.stream&&String(b.instructions??'').startsWith(LESSON_MARKER)).length,compact:luna.bodies.filter(b=>b.stream).length,
 legacy:luna.bodies.filter(b=>!b.stream&&!String(b.instructions??'').startsWith(LESSON_MARKER)&&!Array.isArray(b.input?.[0]?.content)).length});
const CLAUDE_PRICES_1H=CLAUDE_PRICING['claude-haiku-5-5'].input*2,invalidIr34='title Nothing here\nnote The model rambled.\n';let projected:{cold:number;worst:number;warm?:number}={cold:0,worst:0},drawn30:string[]=[];
const fell=<T extends {fallbackUsed:boolean}>(r:T)=>{assert(r.fallbackUsed&&'primaryUsage' in r&&'costComplete' in r,'the fallback answered');return r as T&{primaryUsage:{costUsd:number};costComplete:boolean};};
const run=(opts:{claude?:ClaudeConfig|null;extractor?:'legacy'|'compact';budget?:SpendBudget;signal?:AbortSignal;emit?:(e:BuildEvent)=>void;rescueUsd?:number}={})=>generateWithFallback(document,{openai:'k',typesafe:''},opts.signal??new AbortController().signal,undefined,opts.budget,{extractor:opts.extractor,emit:opts.emit,claude:opts.claude===undefined?claude():opts.claude,rescueUsd:opts.rescueUsd});

try{
 // 0. Settings: Luna unless MODEL_PROVIDER=claude names a priced model and a key; never a silent default.
 const env=(v:Record<string,string>)=>claudeFrom(n=>v[n]??'');
 assert.equal(env({}),null);assert.equal(env({MODEL_PROVIDER:'luna',CLAUDE_MODEL:'claude-haiku-5-5',ANTHROPIC_API_KEY:'k'}),null);
 assert.equal(env({MODEL_PROVIDER:'claude',ANTHROPIC_API_KEY:'k'}),null);assert(errors.some(e=>/CLAUDE_MODEL is not set/.test(e)),'a missing model is logged');
 assert.equal(env({MODEL_PROVIDER:'claude',CLAUDE_MODEL:'claude-haiku-4-5',ANTHROPIC_API_KEY:'k'}),null,'an unpriced model is refused');
 assert.equal(env({MODEL_PROVIDER:'claude',CLAUDE_MODEL:'toString',ANTHROPIC_API_KEY:'k'}),null);
 assert.equal(env({MODEL_PROVIDER:'claude',CLAUDE_MODEL:'claude-sonnet-5-5'}),null,'no key, no Claude');
 const plain={cache:'1h',vision:true,rescue:null};
 assert.deepEqual(env({MODEL_PROVIDER:'claude',CLAUDE_MODEL:'claude-sonnet-5-5',ANTHROPIC_API_KEY:'k'}),{apiKey:'k',model:'claude-sonnet-5-5',baseURL:undefined,...plain});
 assert(!errors.some(e=>e.includes('test-key')||/"k"/.test(e)),'the key is never logged');
 // Spacing and case in the settings do not silently leave Claude off, and a bad config is said once.
 assert.deepEqual(env({MODEL_PROVIDER:' Claude ',CLAUDE_MODEL:' claude-haiku-5-5 ',ANTHROPIC_API_KEY:'k\n'}),{apiKey:'k',model:'claude-haiku-5-5',baseURL:undefined,...plain});
 errors.length=0;env({MODEL_PROVIDER:'claude',ANTHROPIC_API_KEY:'k'});env({MODEL_PROVIDER:'claude',ANTHROPIC_API_KEY:'k'});assert.equal(errors.length,1,'logged once per isolate, not per generation');
 // Opus never serves a credited generation; FORCE_LUNA, on at any value but empty/0/false/off/no, keeps Claude off whatever else is set.
 const haiku={MODEL_PROVIDER:'claude',CLAUDE_MODEL:'claude-haiku-5-5',ANTHROPIC_API_KEY:'k'};errors.length=0;
 assert.equal(env({...haiku,CLAUDE_MODEL:'claude-opus-5-5'}),null);assert(errors.some(e=>/claude-opus-5-5 never serves a credited generation\. Generating on GPT-6 Luna only/.test(e)));
 for(const v of ['true','1','yes','on'])assert.equal(env({...haiku,FORCE_LUNA:v}),null,`FORCE_LUNA=${v}`);assert(errors.some(e=>/ignored: FORCE_LUNA is set/.test(e)));
 for(const v of ['','false','0','off','no'])assert.notEqual(env({...haiku,FORCE_LUNA:v}),null,`FORCE_LUNA=${JSON.stringify(v)} leaves Claude on`);
 // The cache lifetime, pictures and the rescue are settings of their own; a value that is not one of theirs is said once and ignored.
 assert.deepEqual(['5m','off','OFF','1h',''].map(v=>env({...haiku,CLAUDE_CACHE_TTL:v})?.cache),['5m','off','off','1h','1h']);
 errors.length=0;assert.equal(env({...haiku,CLAUDE_CACHE_TTL:'2h'})?.cache,'1h');env({...haiku,CLAUDE_CACHE_TTL:'2h'});assert.equal(errors.filter(e=>/CLAUDE_CACHE_TTL "2h" is not 1h, 5m or off/.test(e)).length,1);
 assert.deepEqual(['off','false','on',''].map(v=>env({...haiku,CLAUDE_VISION:v})?.vision),[false,false,true,true]);
 assert.equal(env({...haiku,CLAUDE_ESCALATION_MODEL:'claude-sonnet-5-5'})?.rescue,'claude-sonnet-5-5');
 for(const v of ['claude-opus-5-5','claude-haiku-5-5','sonnet'])assert.equal(env({...haiku,CLAUDE_ESCALATION_MODEL:v})?.rescue,null,`no rescue on ${v}`);assert(errors.some(e=>/CLAUDE_ESCALATION_MODEL "claude-opus-5-5" is not claude-sonnet-5-5: no rescue/.test(e)));

 // 1. Prices: plain input, 1.25x cache writes, cache reads, output; the guard reserves at the write rate.
 const u={input_tokens:1000,cache_creation_input_tokens:2000,cache_read_input_tokens:3000,output_tokens:500} as Parameters<typeof claudeCost>[1];
 const near=(a:number,b:number)=>assert(Math.abs(a-b)<1e-12,`${a} != ${b}`);
 near(claudeCost('claude-haiku-5-5',u,'5m'),(1000*0.10+2000*0.125+3000*0.01+500*0.50)/1e6);
 near(claudeCost('claude-sonnet-5-5',u,'5m'),(1000*2+2000*2.5+3000*0.20+500*10)/1e6);
 near(claudeCost('claude-opus-5-5',u,'5m'),(1000*4+2000*5+3000*0.20+500*20)/1e6);
 // A one-hour write bills 2x input; the usage's split by TTL wins over what the call asked for.
 near(claudeCost('claude-haiku-5-5',u),(1000*0.10+2000*0.20+3000*0.01+500*0.50)/1e6);near(claudeCost('claude-sonnet-5-5',u,'1h'),(1000*2+2000*4+3000*0.20+500*10)/1e6);
 near(claudeCost('claude-haiku-5-5',{...u,cache_creation:{ephemeral_1h_input_tokens:500,ephemeral_5m_input_tokens:1500}} as typeof u,'5m'),(1000*0.10+500*0.20+1500*0.125+3000*0.01+500*0.50)/1e6);
 // The guard reserves input at the write rate of the breakpoint the call sets: 2x for an hour, 1.25x for five minutes, plain without one.
 assert.deepEqual([claudeRate('claude-haiku-5-5'),claudeRate('claude-haiku-5-5','5m'),claudeRate('claude-haiku-5-5','off')],[{input:0.2,output:0.5,per:1e6},{input:0.125,output:0.5,per:1e6},{input:0.1,output:0.5,per:1e6}]);
 assert.deepEqual(claudeRate('claude-sonnet-5-5','1h'),{input:4,output:10,per:1e6});
 // Haiku over 100,000 prompt tokens (cache reads and writes included) bills every token at its long-prompt card.
 const over={input_tokens:60000,cache_creation_input_tokens:20000,cache_read_input_tokens:20001,output_tokens:500} as Parameters<typeof claudeCost>[1];
 near(claudeCost('claude-haiku-5-5',over,'5m'),(60000*0.50+20000*0.625+20001*0.05+500*2.50)/1e6);
 near(claudeCost('claude-haiku-5-5',{...over,cache_read_input_tokens:20000} as typeof over,'5m'),(60000*0.10+20000*0.125+20000*0.01+500*0.50)/1e6);
 near(claudeCost('claude-sonnet-5-5',over,'5m'),(60000*2+20000*2.5+20001*0.20+500*10)/1e6);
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
 assert.deepEqual(body.output_config,{effort:'low'},'effort is set explicitly');assert.deepEqual(body.thinking,{type:'disabled'},'Haiku: thinking off, explicitly');
 for(const k of ['temperature','top_p','top_k'])assert.equal(body[k],undefined,`${k} is not sent`);
 assert.deepEqual(body.system,[{type:'text',text:COMPACT_SYSTEM,cache_control:{type:'ephemeral',ttl:'1h'}}],'the stable system prompt carries the breakpoint, an hour by default');
 assert.equal(body.messages.length,1);assert.equal(body.messages[0].role,'user');assert.match(body.messages[0].content[0].text??'',/^\[L1\] /);
 assert.equal(headers['x-api-key'],'test-key');assert.ok(headers['anthropic-version']);assert.equal(headers.authorization,undefined);
 assert.equal(p.usage.model,'claude-haiku-5-5-compact');

 // 3. Cache accounting: the first generation wrote the prefix, the next one reads it, and cost
 // and budget follow the price table exactly.
 const first=p.usage,firstSpent=budget.spentUsd;near(first.costUsd,firstSpent);
 reset([{text:ir}]);const again=new SpendBudget();const q=await run({budget:again});
 const call=(i:number)=>({plain:Math.ceil(JSON.stringify(seen[i].body.messages).length/4),prefix:Math.ceil(JSON.stringify({model:seen[i].body.model,ttl:'1h',system:[{type:'text',text:COMPACT_SYSTEM}]}).length/4)});
 const c0=call(0);assert(c0.prefix>=512,'the compact system prompt is long enough to cache');
 assert.equal(q.usage.cachedTokens,c0.prefix,'second generation reads the system prompt from the cache');
 assert.equal(q.usage.inputTokens,c0.plain+c0.prefix,'input is the whole prompt, cached part included');
 near(q.usage.costUsd,claudeCost('claude-haiku-5-5',{input_tokens:c0.plain,cache_creation_input_tokens:0,cache_read_input_tokens:c0.prefix,output_tokens:Math.ceil(ir.length/4)+40} as Parameters<typeof claudeCost>[1]));
 near(again.spentUsd,q.usage.costUsd);assert(q.usage.costUsd<first.costUsd,'a cache read is cheaper than the first write');
 assert.equal(first.cachedTokens,0);near(first.costUsd,claudeCost('claude-haiku-5-5',{input_tokens:c0.plain,cache_creation_input_tokens:c0.prefix,cache_creation:{ephemeral_1h_input_tokens:c0.prefix,ephemeral_5m_input_tokens:0},cache_read_input_tokens:0,output_tokens:Math.ceil(ir.length/4)+40} as Parameters<typeof claudeCost>[1]));
 assert(first.costUsd>claudeCost('claude-haiku-5-5',{input_tokens:c0.plain,cache_creation_input_tokens:c0.prefix,cache_read_input_tokens:0,output_tokens:Math.ceil(ir.length/4)+40} as Parameters<typeof claudeCost>[1],'5m'),'the hour’s write is billed at 2x');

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
 reset([{text:ir}]);const sonnet=await runLong(claude('claude-sonnet-5-5',{cache:'5m'}),new SpendBudget(0.25));assert.equal(seen.length,1);assert.equal(sonnet.provider,'claude-compact');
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
 // 22. Thinking is set per model, at effort low: Haiku `disabled`, Sonnet `between_tools` (its `disabled` is a 400,
 // which the mock answers as the API does and no call above or here meets), on text and pictures; Opus gets neither.
 reset([{text:ir}]);assert.equal((await run({claude:claude('claude-sonnet-5-5'),budget:new SpendBudget(0.25)})).provider,'claude-compact');
 assert.deepEqual([seen[0].body.thinking,seen[0].body.output_config],[{type:'between_tools'},{effort:'low'}]);
 for(const [model,thinking] of [['claude-sonnet-5-5',{type:'between_tools'}],['claude-haiku-5-5',{type:'disabled'}]] as const){
  reset([{text:observations}]);assert.equal((await transcribeWithFallback(image,{openai:'k',typesafe:''},new AbortController().signal,new SpendBudget(),claude(model))).usage.model,model);
  assert.deepEqual(seen[0].body.thinking,thinking,`${model} vision`);assert.equal(typeof seen[0].body.system,'string','no breakpoint on the short vision prompt');}
 assert(!warnings.some(w=>/"reason":"bad_request"/.test(w)),'no request shape was refused');assert.deepEqual(claudeThinking('claude-opus-5-5'),{});
 for(const [model,thinking] of [['claude-sonnet-5-5',{type:'disabled'}],['claude-haiku-5-5',{type:'between_tools'}]] as const)
  assert.equal((await real(`${baseURL}/v1/messages`,{method:'POST',body:JSON.stringify({model,max_tokens:10,thinking,messages:[]})})).status,400,`the mock refuses ${thinking.type} on ${model}, as the API does`);

 // 23. CLAUDE_CACHE_TTL: the breakpoint carries the TTL, the write is billed at its rate, a repeat reads it back; off sets none.
 const prefixOf=(i:number,ttl:string)=>Math.ceil(JSON.stringify({model:seen[i].body.model,ttl,system:[{type:'text',text:COMPACT_SYSTEM}]}).length/4);
 reset([{text:ir}]);const w5=await run({claude:claude('claude-haiku-5-5',{cache:'5m'})}),r5=await run({claude:claude('claude-haiku-5-5',{cache:'5m'})});
 assert.deepEqual((seen[0].body.system as {cache_control?:unknown}[])[0].cache_control,{type:'ephemeral',ttl:'5m'});assert.equal(w5.usage.cachedTokens,0);assert.equal(r5.usage.cachedTokens,prefixOf(1,'5m'),'a repeat within the TTL reads it');
 near(w5.usage.costUsd,claudeCost('claude-haiku-5-5',{input_tokens:Math.ceil(JSON.stringify(seen[0].body.messages).length/4),cache_creation_input_tokens:prefixOf(0,'5m'),cache_read_input_tokens:0,output_tokens:Math.ceil(ir.length/4)+40} as Parameters<typeof claudeCost>[1],'5m'));
 reset([{text:ir}]);const o1=await run({claude:claude('claude-haiku-5-5',{cache:'off'})}),o2=await run({claude:claude('claude-haiku-5-5',{cache:'off'})});
 assert.equal((seen[0].body.system as {cache_control?:unknown}[])[0].cache_control,undefined);assert.equal(o1.usage.cachedTokens+o2.usage.cachedTokens,0,'no breakpoint, nothing cached');
 // CLAUDE_VISION=off: Luna reads the picture and Claude is not asked.
 reset([{text:observations}]);luna.vision=observations;const offRead=await transcribeWithFallback(image,{openai:'k',typesafe:''},new AbortController().signal,new SpendBudget(),claude('claude-haiku-5-5',{vision:false}));
 assert.equal(seen.length,0);assert.equal(luna.calls,1);assert.equal(offRead.usage.model,'gpt-6-luna');

 // 24. The rescue, for a paid plan with CLAUDE_ESCALATION_MODEL set: one Sonnet attempt replaces Haiku's repair, on the
 // compact path, uncached, with max_tokens at most 6000, and what it billed is kept apart.
 const rescuer=claude('claude-haiku-5-5',{rescue:'claude-sonnet-5-5'}),bad:Scene={text:'title Nothing here\nnote The model rambled.\n'};
 reset([bad,{text:ir}]);const rs=await run({claude:rescuer,rescueUsd:.5,budget:new SpendBudget(.08)});
 assert.equal(rs.provider,'claude-compact');assert.equal(rs.fallbackUsed,false);assert.equal(luna.calls,0);assert.deepEqual(seen.map(x=>x.body.model),['claude-haiku-5-5','claude-sonnet-5-5']);
 const rb=seen[1].body;assert.deepEqual(rb.thinking,{type:'between_tools'});assert.equal((rb.system as {cache_control?:unknown}[])[0].cache_control,undefined,'no breakpoint on the rescue');
 assert(rb.max_tokens<=6000);assert.match(rb.messages[0].content.at(-1)?.text??'',/could not be used/);
 assert.equal(rs.usage.model,'claude-sonnet-5-5-compact');assert((rs.usage.rescueUsd??0)>0&&(rs.usage.rescueUsd??0)<rs.usage.costUsd);
 near(rs.usage.rescueUsd!,claudeCost('claude-sonnet-5-5',{input_tokens:Math.ceil(JSON.stringify(rb.messages).length/4)+Math.ceil(JSON.stringify(rb.system).length/4),cache_creation_input_tokens:0,cache_read_input_tokens:0,output_tokens:Math.ceil(ir.length/4)+40} as Parameters<typeof claudeCost>[1],'off'));
 // Espresso (no rescue money given) repairs on Haiku, as before; Sonnet is never called.
 reset([bad,{text:ir}]);const es=await run({claude:rescuer});assert.deepEqual(seen.map(x=>x.body.model),['claude-haiku-5-5','claude-haiku-5-5']);assert.equal(es.usage.rescueUsd,undefined);
 // The month's rescue money spent or too little left, or too little of the credit's cap, for its worst case: Luna's compact path takes it.
 // $0.03 left covers the prompt and a few thousand tokens, but not the 6,000 it may write: declined, not trimmed to fit.
 for(const [left,cap] of [[0,.08],[-.2,.08],[.001,.08],[.03,.08],[.5,.012]] as const){reset([bad,{text:ir}]);const d=fell(await run({claude:rescuer,rescueUsd:left,budget:new SpendBudget(cap)}));
  assert.deepEqual(seen.map(x=>x.body.model),['claude-haiku-5-5'],`left ${left}, cap ${cap}: no Sonnet call`);assert.equal(d.provider,'luna-compact');assert(luna.bodies[0].stream,'on the compact path');
  assert(warnings.some(w=>/claude-compact fell back to luna-compact \{"reason":"rescue_declined"/.test(w)));}
 // $0.07 left covers that worst case: the one rescue runs at its full 6,000 tokens.
 reset([bad,{text:ir}]);const room=await run({claude:rescuer,rescueUsd:.07,budget:new SpendBudget(.08)});assert.equal(room.provider,'claude-compact');
 assert.deepEqual(seen.map(x=>[x.body.model,x.body.max_tokens]),[['claude-haiku-5-5',6000],['claude-sonnet-5-5',6000]],'left $0.07: one untrimmed rescue');
 // A rescue that answers invalid falls back to the EXTRACTOR path; the job's spend splits into the three stages.
 reset([bad,bad]);const sf=fell(await run({claude:rescuer,rescueUsd:.5,budget:new SpendBudget(.08)}));
 assert.equal(sf.provider,'luna-typesafe');assert.deepEqual(seen.map(x=>x.body.model),['claude-haiku-5-5','claude-sonnet-5-5']);
 const sp=stages('claude','claude-haiku-5-5',sf as Parameters<typeof stages>[2],undefined,true),pu=sf.primaryUsage as {costUsd:number;rescueUsd?:number};
 assert.equal(sp.model,'gpt-6-luna');near(sp.rescueUsd!,pu.rescueUsd!);near(sp.primaryUsd,pu.costUsd-pu.rescueUsd!);near(sp.fallbackUsd!,lunaCost(lunaUsage));near(sp.costUsd,sf.usage.costUsd);

 // 25. Stage spend with a picture: Claude's read is the lead's; Luna's (CLAUDE_VISION=off, or after Claude failed) is Luna's share.
 const u0=(model:string,costUsd:number)=>({model,inputTokens:0,cachedTokens:0,outputTokens:0,costUsd,latencyMs:0,attempts:1,softenedEdges:0});
 const ext={usage:u0('claude-haiku-5-5-compact',.5)},row=(primaryUsd:number,fallbackUsd?:number,rescueUsd?:number,model='claude-haiku-5-5',provider='claude')=>({provider,model,primaryUsd,rescueUsd,fallbackUsd,costUsd:primaryUsd+(rescueUsd??0)+(fallbackUsd??0)});
 assert.deepEqual(stages('claude','claude-haiku-5-5',ext,{usage:u0('claude-haiku-5-5',.25)},true),row(.75));
 assert.deepEqual(stages('claude','claude-haiku-5-5',ext,{usage:u0('gpt-6-luna',.25)},true),row(.5,.25),'CLAUDE_VISION=off: Luna read it');
 assert.deepEqual(stages('claude','claude-haiku-5-5',ext,{usage:u0('gpt-6-luna',.75),primaryUsage:u0('claude-haiku-5-5',.25)},true),row(.75,.5),'Claude vision failed, then Luna');
 assert.deepEqual(stages('luna','gpt-6-luna',{usage:u0('gpt-6-luna',.5)},{usage:u0('gpt-6-luna',.25)},true),row(.75,undefined,undefined,'gpt-6-luna','luna'));
 assert.deepEqual(stages('claude','claude-haiku-5-5',{usage:u0('gpt-6-luna',.5),primaryUsage:{...u0('claude-haiku-5-5-compact',.75),rescueUsd:.25}}),row(.5,.5,.25),'both failed: the lead model, every stage counted');
 assert.deepEqual(stages('claude','claude-haiku-5-5',undefined),row(0),'nothing billed');

 // 26. The cap per credit holds across every attempt at maximum output: Espresso's chain (Haiku, its repair, Luna and
 // its repair) within $0.05, and a paid plan's (Haiku, the rescue, Luna) within $0.08.
 const good=luna.legacy;luna.legacy='{}';
 for(const [cap,opts] of [[.05,{}],[.08,{claude:rescuer,rescueUsd:1.5}]] as const){reset([{text:'garbage\n',output:'max'}]);const b=new SpendBudget(cap);
  await assert.rejects(()=>run({...opts,budget:b}));assert(b.spentUsd>0&&b.spentUsd<=cap*1.02,`spent ${b.spentUsd} of ${cap}`);}
 luna.legacy=good;

 // ---- Lessons (WS-F, docs/strategy/p2-explain-foundation-plan.md D13 and section 3.9) ----------------------------------
 const L=lessonScenes(),topic:LessonInput={kind:'topic',text:L.topic},draftLines=L.draftText.trim().split('\n'),never=new AbortController().signal;
 luna.draft=L.draftText;
 // 27. The draft call: plain JSON, the prompt carries the breakpoint at CLAUDE_CACHE_TTL (none when off), thinking set
 // per model, effort low, max_tokens 1,200; the user turn is the topic, and the answer is the evidence document.
 mock.reset();reset([L.draft]);const d27=await draftLessonViaClaude(topic,claude(),never,new SpendBudget());
 {const b=seen[0].body;assert.equal(seen.length,1);assert.equal(b.stream,undefined,'the draft is not streamed');assert.equal(b.model,'claude-haiku-5-5');assert.equal(b.max_tokens,LESSON_DRAFT.claudeMaxOutput);assert.equal(b.max_tokens,1200);
  assert.deepEqual(b.thinking,{type:'disabled'},'Haiku: thinking off, explicitly');assert.deepEqual(b.output_config,{effort:'low'});for(const k of ['temperature','top_p','top_k'])assert.equal(b[k],undefined,`${k} is not sent`);
  assert.deepEqual(b.system,[{type:'text',text:LESSON_SYSTEM,cache_control:{type:'ephemeral',ttl:'1h'}}],'the lesson prompt carries the breakpoint, an hour by default');
  assert.deepEqual(b.messages,[{role:'user',content:[{type:'text',text:`TOPIC\n${L.topic}`}]}]);assert.ok(isLessonDraft(b));
  assert.equal(d27.document,L.draftText.trim(),'the draft is the evidence document, line for line');assert.equal(d27.usage.model,'claude-haiku-5-5');assert.equal(d27.usage.outputTokens,400);}
 for(const [cache,control] of [['5m',{type:'ephemeral',ttl:'5m'}],['off',undefined]] as const){reset([L.draft]);await draftLessonViaClaude(topic,claude('claude-haiku-5-5',{cache}),never);
  assert.deepEqual((seen[0].body.system as {cache_control?:unknown}[])[0].cache_control,control,`CLAUDE_CACHE_TTL=${cache}`);}
 reset([L.draft]);await draftLessonViaClaude(topic,claude('claude-sonnet-5-5'),never,new SpendBudget(.08));assert.deepEqual([seen[0].body.thinking,seen[0].body.output_config],[{type:'between_tools'},{effort:'low'}],'Sonnet: between_tools, never disabled');
 // An outline keeps its lines, blank ones dropped; the budget is asked first, and a draft it cannot fit costs nothing.
 reset([L.draft]);await draftLessonViaClaude({kind:'outline',text:'Vaccines\n\n  antigen  \nmemory cells\nimmunity'},claude(),never);assert.equal(seen[0].body.messages[0].content[0].text,'OUTLINE\nVaccines\nantigen\nmemory cells\nimmunity');
 reset([L.draft]);await assert.rejects(()=>draftLessonViaClaude(topic,claude(),never,new SpendBudget(.00005)),(e:unknown)=>e instanceof ProviderUnavailable&&e.reason==='budget');assert.equal(seen.length,0,'refused before any call');

 // 28. The draft falls back to GPT-6 Luna once on 529 (after the SDK's one retry), a refusal, max_tokens and the per-call
 // timer, with what Claude billed counted; a draft too thin to use is the lesson's own failure and is not drafted again.
 const lunaDraft={input_tokens:4200,input_tokens_details:{cached_tokens:3000},output_tokens:900};
 for(const [name,scenes,reason,calls,cfg] of [['529',[{status:529,type:'overloaded_error'}],'overloaded',2,claude()],['refusal',[{text:'',stop:'refusal'}],'refusal',1,claude()],
  ['max_tokens',[{text:L.draftText.slice(0,120),stop:'max_tokens',output:'max'}],'max_tokens',1,claude()],['timeout',[{text:L.draftText,delayMs:2000}],'timeout',1,claude('claude-haiku-5-5',{timeoutMs:400})]] as [string,Scene[],string,number,ClaudeConfig][]){
  reset(scenes);const t0=Date.now(),r=await draftWithFallback(topic,{openai:'k',typesafe:''},never,new SpendBudget(),cfg);
  assert.equal(seen.length,calls,`${name}: Claude calls`);assert.equal(lunaPaths().draft,1,`${name}: one Luna draft`);assert.equal(luna.calls,1);assert.equal(r.usage.model,'gpt-6-luna');assert.equal(r.document,L.draftText.trim());
  // An answer that stopped (refusal, max_tokens) billed and is kept; a call that never answered billed nothing, as for a picture.
  near(r.usage.costUsd,lunaCost(lunaDraft)+(r.primaryUsage?.costUsd??0));if(name==='refusal'||name==='max_tokens')assert.ok((r.primaryUsage?.costUsd??0)>0,`${name}: what Claude billed is kept`);else assert.equal(r.primaryUsage,undefined);
  assert.ok(warnings.some(w=>new RegExp(`claude-haiku-5-5 lesson draft fell back to luna-draft \\{"reason":"${reason}"`).test(w)),`${name}: logged`);assert.ok(Date.now()-t0<3000,`${name}: ${Date.now()-t0} ms`);
  // The draft call keeps the stage split the route records: Claude's attempt as the lead's, Luna's as the fallback's.
  const sp=stages('claude','claude-haiku-5-5',{usage:{...r.usage,model:'claude-haiku-5-5-compact',costUsd:.5}},r,true);near(sp.primaryUsd,.5+(r.primaryUsage?.costUsd??0));near(sp.fallbackUsd!,lunaCost(lunaDraft));}
 {const b=luna.bodies[0];assert.equal(b.instructions,LESSON_SYSTEM);assert.deepEqual(b.input,[{role:'user',content:`TOPIC\n${L.topic}`}]);assert.deepEqual(b.reasoning,{effort:'low'});assert.equal(b.max_output_tokens,LESSON_DRAFT.lunaMaxOutput);assert.equal(b.stream,undefined);}
 // Luna failing too: the visitor gets Luna's error, which the route answers as 503 unavailable (no usage of its own,
 // not UnusableInput), and Claude's billing travels with it for the job.
 reset([{text:'',stop:'refusal'}]);luna.draftFail=1;await assert.rejects(()=>draftWithFallback(topic,{openai:'k',typesafe:''},never,undefined,claude()),(e:Error&{usage?:unknown;primaryUsage?:{costUsd:number}})=>!(e instanceof UnusableInput)&&!e.usage&&(e.primaryUsage?.costUsd??0)>0&&/returned 500/.test(e.message));
 // A thin draft, on Claude or on Luna: UnusableInput carrying that draft's usage, and no second draft.
 reset([L.thin]);await assert.rejects(()=>draftWithFallback(topic,{openai:'k',typesafe:''},never,undefined,claude()),(e:Error&{usage?:{costUsd:number;model:string}})=>e instanceof UnusableInput&&e.usage?.model==='claude-haiku-5-5'&&e.usage.costUsd>0&&/That lesson could not be turned into a diagram/.test(e.message));assert.equal(luna.calls,0,'not drafted again');
 reset([]);luna.draft='Vaccines help.';await assert.rejects(()=>draftWithFallback(topic,{openai:'k',typesafe:''},never,undefined,null),(e:Error&{usage?:{model:string}})=>e instanceof UnusableInput&&e.usage?.model==='gpt-6-luna');assert.equal(seen.length,0);luna.draft=L.draftText;
 // A Luna draft cut off at max_output_tokens loses its broken last line, so no component can cite half a sentence; one
 // with nothing whole left is UnusableInput.
 reset([]);luna.draftStatus='incomplete';luna.draft=`${L.draftText.trim()}\nMemory cells stay in the body for`;{const cut=await draftWithFallback(topic,{openai:'k',typesafe:''},never,undefined,null);assert.equal(cut.document,L.draftText.trim(),'the cut-off line is dropped');}
 luna.draft='Memory cells stay in the body for';await assert.rejects(()=>draftWithFallback(topic,{openai:'k',typesafe:''},never,undefined,null),(e:unknown)=>e instanceof UnusableInput);luna.draftStatus='completed';luna.draft=L.draftText;
 // No Claude (or a paused one): Luna drafts, and Claude is never asked.
 reset([L.draft]);const ld=await draftWithFallback(topic,{openai:'k',typesafe:''},never,new SpendBudget(),null);assert.equal(seen.length,0);assert.equal(ld.usage.model,'gpt-6-luna');assert.equal(ld.primaryUsage,undefined);near(ld.usage.costUsd,lunaCost(lunaDraft));

 // 29. LESSON_SYSTEM is long enough to cache (at least 3,200 characters, so well past 512 tokens), starts with the marker,
 // and the mock caches it: the first draft writes the prefix, the repeat reads it and costs less.
 assert.ok(LESSON_SYSTEM.length>=3200,`LESSON_SYSTEM is ${LESSON_SYSTEM.length} characters`);assert.equal(LESSON_SYSTEM.split('\n')[0],LESSON_MARKER);assert.equal(LESSON_MARKER,'ARCHIE LESSON DRAFT v1');
 mock.reset();reset([L.draft]);const c1=await draftLessonViaClaude(topic,claude(),never),c2=await draftLessonViaClaude(topic,claude(),never);
 const prefix=Math.ceil(JSON.stringify({model:'claude-haiku-5-5',ttl:'1h',system:[{type:'text',text:LESSON_SYSTEM}]}).length/4);assert.ok(prefix>=512);
 assert.deepEqual([seen[0].usage?.cache_creation_input_tokens,seen[0].usage?.cache_read_input_tokens,seen[1].usage?.cache_creation_input_tokens,seen[1].usage?.cache_read_input_tokens],[prefix,0,0,prefix],'written once, then read');
 assert.equal(c1.usage.cachedTokens,0);assert.equal(c2.usage.cachedTokens,prefix);assert.ok(c2.usage.costUsd<c1.usage.costUsd,'a cache read is cheaper than the write');

 // 30. Exit 7 against the mock: the vaccine topic through the route's own functions takes 2 Anthropic calls, every
 // component cites a verbatim line of the drafted script, and the lesson's cost, projected at Haiku list prices with the
 // real prompts, 400 output tokens for the draft and 900 for the extraction, is within $0.003. The result's cost is
 // the sum of both calls, as the route adds them. The extraction resolves icons at profile 2 and the route's explain
 // pass (finishExplain) follows: 0 software-family icons, none from the vaccine's prohibit list (scripts/fixtures/lesson/
 // topics.json), subject 'general', and every component's node.rep is its own icon report, as the studio's chips show it.
 const lesson30=async(cfg:ClaudeConfig|null,i:LessonInput=topic)=>{const budget=new SpendBudget();const pre=i.kind==='script'?null:await draftWithFallback(i,{openai:'k',typesafe:''},never,budget,cfg);
  const document=pre?pre.document:scriptDocument(i.text);const result=await generateLessonWithFallback(document,{openai:'k',typesafe:''},never,budget,{claude:cfg});
  result.architecture=finishExplain(result.architecture,reportsOf(result));
  return {pre,document,result,costUsd:result.usage.costUsd+(pre?.usage.costUsd??0),budget};};
 /** A compact result's icon reports (a lesson's are always compact; the extractor's type also covers the full graph). */
 const reportsOf=(r:object)=>(r as {icons?:IconReport[]}).icons??[];
 const VACCINE=(JSON.parse(readFileSync('scripts/fixtures/lesson/topics.json','utf8')) as {id:string;prohibit:IconId[];softwareAllowed:boolean}[]).find(t=>t.id==='vaccine')!;
 assert.deepEqual([...VACCINE.prohibit].sort(),['episodic','external','injection_mold','reactor','service'],'the vaccine\'s prohibit list, as the plan names it');assert.equal(VACCINE.softwareAllowed,false);
 /** Exit 7's icon and subject half: what the explain pass leaves on a vaccine lesson. Returns the icons drawn. */
 const honest=(r:{architecture:{nodes:{id:string;kind:string;icon?:IconId;rep?:unknown}[];subject?:string};icons?:IconReport[]})=>{
  const a=r.architecture,icons=a.nodes.map(n=>nodeIcon(n as Parameters<typeof nodeIcon>[0]));
  assert.deepEqual(icons.filter(isSoftwareIcon),[],'0 software-family icons');assert.deepEqual(icons.filter(i=>VACCINE.prohibit.includes(i)),[],'none from the vaccine\'s prohibit list');
  assert.equal(a.subject,'general','the vaccine lesson is drawn honestly');assert.equal(r.icons?.length,a.nodes.length,'one report per component');
  for(const n of a.nodes){const report:IconReport=r.icons!.find(x=>x.id===n.id)!;assert.equal(n.icon,report.icon,`${n.id}: drawn with the icon reported`);assert.equal(typeof report.domain,'string',`${n.id}: a profile-2 report`);
   assert.deepEqual(n.rep,repOf(report),`${n.id}: node.rep is its report (status, at most 4 candidates, domain)`);}
  return icons;};
 for(const cold of [true,false]){if(cold)mock.reset();reset([L.draft,L.extract]);const v=await lesson30(claude());
  assert.equal(seen.length,2,'2 Anthropic calls');assert.ok(isLessonDraft(seen[0].body)&&!isLessonDraft(seen[1].body)&&seen[1].body.stream===true,'the draft, then the streamed extraction');assert.equal(luna.calls,0);
  assert.equal(v.result.provider,'claude-compact');assert.equal(v.result.fallbackUsed,false);assert.equal(v.document,L.draftText.trim());
  if(cold)drawn30=honest(v.result);
  const lines=new Set(draftLines);assert.ok(v.result.architecture.nodes.length>=6);for(const n of v.result.architecture.nodes)assert.ok(lines.has(n.evidence),`${n.id} cites "${n.evidence}", not a line of the script`);
  for(const e of v.result.architecture.edges)if(!e.inferred)assert.ok(lines.has(e.evidence),`${e.id} cites a line that is not in the script`);
  const [u0,u1]=seen.map(x=>x.usage!);assert.deepEqual([u0.output_tokens,u1.output_tokens],[400,900]);
  near(v.costUsd,claudeCost('claude-haiku-5-5',u0 as Parameters<typeof claudeCost>[1])+claudeCost('claude-haiku-5-5',u1 as Parameters<typeof claudeCost>[1]));near(v.budget.spentUsd,v.costUsd);
  // The mock counts characters/4; priced again at the guard's bytes/3 for every prompt token, uncached, it still fits.
  const worst=((estimateTokens(LESSON_SYSTEM,`TOPIC\n${L.topic}`)+estimateTokens(COMPACT_SYSTEM,v.document.split('\n').map((l,i)=>`[L${i+1}] ${l}`).join('\n')))*CLAUDE_PRICES_1H+(400+900)*CLAUDE_PRICING['claude-haiku-5-5'].output)/1e6;
  assert.ok(v.costUsd<=.003,`projected ${cold?'cold':'warm'} lesson $${v.costUsd.toFixed(6)}`);assert.ok(worst<=.003,`bytes/3 at the 1h write rate: $${worst.toFixed(6)}`);
  if(cold)projected={cold:v.costUsd,worst};else projected.warm=v.costUsd;}

 // 31. A pasted script is its own evidence: 1 call, the extraction, and no draft.
 reset([L.extract]);const s31=await lesson30(claude(),{kind:'script',text:`\n${L.draftText}\n\n`});assert.equal(seen.length,1);assert.ok(!isLessonDraft(seen[0].body));assert.equal(s31.pre,null);assert.equal(s31.document,L.draftText.trim());honest(s31.result);
 assert.equal(scriptDocument(`  a line\r\n\r\nanother line  \n`),'a line\nanother line','scriptDocument trims lines and drops blank ones');assert.equal(scriptDocument(L.draftText),scriptDocument(L.draftText+'\n\n'));

 // 32. The compact prompt is frozen (D2): no P2 change may move it, since every document and image draws through it.
 assert.equal(createHash('sha256').update(COMPACT_SYSTEM,'utf8').digest('hex'),'428f6312b01c11408f2766f1915c649fee8f4eb7b538d36903c245d8be2e2d9c','COMPACT_SYSTEM changed');

 // 33. The lesson's extraction chain is compact only, at profile 2 (its IconReports carry `domain`), and never reaches
 // the full-graph path or TypeSafe. Claude leading: Claude compact and its repair, then Luna compact as the one fallback.
 const lessonDoc=L.draftText.trim(),keys={openai:'k',typesafe:'ts-key'},iconsOf=(r:object)=>(r as {icons?:object[]}).icons??[],hasDomain=(r:object)=>iconsOf(r).length>0&&iconsOf(r).every(x=>'domain' in x);
 luna.stream=L.irText;reset([L.invalid,L.invalid]);luna.stream=L.irText;const x33=fell(await generateLessonWithFallback(lessonDoc,keys,never,new SpendBudget(),{claude:claude()}));
 assert.equal(x33.provider,'luna-compact');assert.equal(seen.length,2,'Claude compact and its repair');assert.deepEqual(lunaPaths(),{draft:0,compact:1,legacy:0});assert.equal(luna.typesafe,0,'no TypeSafe');
 assert.ok(hasDomain(x33),'the fallback resolved at profile 2');assert.ok(warnings.some(w=>/claude-compact fell back to luna-compact \{"reason":"invalid"/.test(w)));
 // Claude answering: its IconReports are profile 2 too.
 reset([L.extract]);const c33=await generateLessonWithFallback(lessonDoc,keys,never,undefined,{claude:claude()});assert.equal(c33.provider,'claude-compact');assert.ok(hasDomain(c33));assert.equal(luna.calls,0);
 // A Claude failure falls back to Luna compact as well, and a rescue that does not fit goes there too.
 reset([{status:529,type:'overloaded_error'}]);luna.stream=L.irText;assert.equal(fell(await generateLessonWithFallback(lessonDoc,keys,never,undefined,{claude:claude()})).provider,'luna-compact');assert.deepEqual(lunaPaths(),{draft:0,compact:1,legacy:0});
 reset([L.invalid]);luna.stream=L.irText;const r33=fell(await generateLessonWithFallback(lessonDoc,keys,never,new SpendBudget(.08),{claude:claude('claude-haiku-5-5',{rescue:'claude-sonnet-5-5'}),rescueUsd:0}));
 assert.equal(r33.provider,'luna-compact');assert.ok(hasDomain(r33));assert.ok(warnings.some(w=>/\{"reason":"rescue_declined"/.test(w)));assert.deepEqual(lunaPaths(),{draft:0,compact:1,legacy:0});
 // Luna leading (no Claude, FORCE_LUNA, a missing key or a paused Claude): Luna compact and its repair, no fallback;
 // an invalid answer fails as invalid (it carries usage) with lead luna, and the full graph is never asked.
 reset([]);luna.stream=L.invalidText;await assert.rejects(()=>generateLessonWithFallback(lessonDoc,keys,never,undefined,{claude:null}),(e:Error&{usage?:{attempts:number};lead?:string})=>e.lead==='luna'&&e.usage?.attempts===2&&/Could not verify/.test(e.message));
 assert.deepEqual(lunaPaths(),{draft:0,compact:2,legacy:0},'Luna compact and its repair, nothing else');assert.equal(luna.typesafe,0);assert.equal(seen.length,0);
 reset([]);luna.stream=L.irText;const l33=await generateLessonWithFallback(lessonDoc,keys,never,undefined,{claude:null});assert.deepEqual([l33.provider,l33.fallbackUsed,l33.lead],['luna-compact',false,'luna']);assert.ok(hasDomain(l33));
 // Luna's answer goes through the same explain pass: the same honest vaccine lesson.
 const i33=reportsOf(l33);assert.deepEqual(honest({architecture:finishExplain(l33.architecture,i33),icons:i33}),drawn30,'Luna leading draws the icons Claude did');
 luna.stream='';

 // 34. Without compactOnly, generateWithFallback builds exactly today's chains: the provider names, their order, and
 // which path answers when the first is invalid, for every extractor with and without Claude; no IconReport has `domain`.
 const kept=luna.legacy;
 for(const [extractor,withClaude,first,second] of [['legacy',true,'claude-compact','luna-typesafe'],['compact',true,'claude-compact','luna-compact'],['legacy',false,'luna-typesafe','luna-compact'],['compact',false,'luna-compact','luna-typesafe']] as const){
  reset([{text:ir}]);const a=await run({extractor,claude:withClaude?claude():null});assert.deepEqual([a.provider,a.fallbackUsed],[first,false],`${extractor}, ${withClaude?'Claude':'no Claude'}: first`);
  assert.ok(iconsOf(a).every(x=>!('domain' in x)),'profile 1 reports carry no domain');
  // Make the first one invalid and see who answers.
  if(withClaude)reset([{text:invalidIr34},{text:invalidIr34}]);else{reset([]);if(extractor==='legacy')luna.legacy='{}';else luna.stream=invalidIr34;}
  const b=fell(await run({extractor,claude:withClaude?claude():null}));assert.equal(b.provider,second,`${extractor}, ${withClaude?'Claude':'no Claude'}: fallback`);
  luna.legacy=kept;luna.stream='';}
}finally{globalThis.fetch=real;console.warn=warn;console.error=error;mock.close();}

console.log(`PASS: Claude primary on the official SDK against a local Messages API mock — settings (no default model, unpriced and keyless configs refused, trimmed, logged once), price table with cache reads, 1.25x writes and Haiku's long-prompt card, streamed IR identical to the Luna compact path, explicit low effort, cached system prompt read on the next generation and the repair, fallback to Luna on 529 (after one retry), mid-stream overload, 429, 500, refusal, max_tokens, a bad key, credits run out, a stream cut, dropped, unreadable or empty, a repair that cannot be answered and the per-call timeout, retry-after never waited out, text over several blocks, long prompts and over-wide images kept off Claude, a pause after repeated failures, no fallback after a client abort or a budget stop, Luna when Opus cannot fit the budget, Luna only without CLAUDE_MODEL, Claude vision with a Luna fallback, Opus refused and FORCE_LUNA, thinking per model, CLAUDE_CACHE_TTL 1h/5m/off with 2x and 1.25x writes, CLAUDE_VISION, the paid rescue within its month and the credit's cap, stage spend, and the cap per credit across every attempt. Lessons: the draft call's shape (breakpoint at CLAUDE_CACHE_TTL, thinking per model, effort low, 1,200 tokens, budget first), its Luna fallback on 529, refusal, max_tokens and timeout with Claude's billing kept, thin drafts unusable and never redrafted, LESSON_SYSTEM cached, the vaccine topic in 2 calls with every component citing a script line, drawn at profile 2 with 0 software-family icons and none it prohibits, subject general and each node.rep its own report, at a projected $${projected.cold.toFixed(6)} cold, $${(projected.warm??0).toFixed(6)} warm and $${projected.worst.toFixed(6)} at bytes/3 (cap $0.003), a script in 1 call, COMPACT_SYSTEM frozen, the compact-only profile-2 chain with no full graph or TypeSafe, and today's chains unchanged without it.`);
