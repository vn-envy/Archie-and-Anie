import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {generateCompact,COMPACT_SYSTEM,COMPACT_MAX_OUTPUT,type BuildEvent} from '../lib/architecture/generate-compact.ts';
import {generateWithFallback} from '../lib/architecture/provider.ts';
import {SYSTEM} from '../lib/architecture/generate.ts';
import {architectureSchema} from '../lib/architecture/model.ts';
import {SpendBudget} from '../lib/architecture/budget.ts';
import {EXTRACT_ENDPOINT} from '../lib/architecture/generate-deepseek.ts';

/** Compact IR extractor (G1.3) against a mocked DeepSeek stream: no network, no keys.
 *  The mocked answer (scripts/fixtures/compact/article.mock.ir) is hand-written, not model
 *  output; it includes a malformed line, a fabricated line number and a relation to it. */
const document=readFileSync('docs/evaluations/consistency-article/article.md','utf8');
const answer=readFileSync('scripts/fixtures/compact/article.mock.ir','utf8');
const sse=(text:string,chunk=37,usage={prompt_tokens:4200,prompt_cache_hit_tokens:3000,completion_tokens:900})=>{
 // Chunks deliberately split lines mid-way, as a real stream does.
 const parts:string[]=[];for(let i=0;i<text.length;i+=chunk)parts.push(`data: ${JSON.stringify({choices:[{delta:{content:text.slice(i,i+chunk)}}]})}\n\n`);
 parts.push(`data: ${JSON.stringify({choices:[{delta:{},finish_reason:'stop'}]})}\n\n`,`data: ${JSON.stringify({choices:[],usage})}\n\n`,'data: [DONE]\n\n');
 return new Response(new ReadableStream({start(c){for(const p of parts)c.enqueue(new TextEncoder().encode(p));c.close();}}),{headers:{'content-type':'text/event-stream'}});
};
const real=globalThis.fetch;const bodies:Record<string,unknown>[]=[];
const mock=(answers:string[])=>{let i=0;globalThis.fetch=(async(url:string,init:RequestInit)=>{assert.equal(url,EXTRACT_ENDPOINT);bodies.push(JSON.parse(String(init.body)));return sse(answers[Math.min(i++,answers.length-1)]);}) as typeof fetch;};

try{
 // 1. Happy path with streaming events.
 mock([answer]);const events:BuildEvent[]=[];const budget=new SpendBudget();
 const r=await generateCompact(document,{deepseek:'k'},undefined,budget,e=>events.push(e));
 const body=bodies[0] as {max_tokens:number;stream:boolean;response_format?:unknown;reasoning_effort:string;messages:{content:string}[]};
 assert.equal(body.stream,true);assert.equal(body.max_tokens,COMPACT_MAX_OUTPUT);assert.equal(body.reasoning_effort,'low');assert.equal(body.response_format,undefined);
 assert(!/vector_store|cell_division|concept_card/.test(body.messages[0].content),'no catalogue or icon ids in the prompt');
 const a=r.architecture,ids=a.nodes.map(n=>n.id);
 assert(!ids.includes('tricks'),'a concept citing a line that does not exist is dropped');
 assert(!a.edges.some(e=>e.source==='tricks'||e.target==='tricks'),'with its relations');
 assert(r.warnings.some(w=>/not IR|incorrectly/.test(w)),'the malformed line is reported, not fatal');
 assert.equal(a.nodes.length,7);assert.equal(a.edges.length,7);
 assert.equal(a.nodes.find(n=>n.id==='act')!.evidence,document.split('\n')[61].trim(),'evidence is the verbatim cited line');
 const icon=(id:string)=>r.icons.find(i=>i.id===id)!;
 assert.notEqual(icon('calm_buffer').icon,'reserve');assert.notEqual(icon('act').icon,'cancel');assert.notEqual(icon('consistency').icon,'complete');assert.notEqual(icon('phone_free').icon,'mobile');
 assert(a.edges.find(e=>e.source==='consistency'&&e.target==='act')!.inferred,'a relation marked inferred stays an interpretation');
 const toured=new Set(a.flows.flatMap(f=>f.edgeIds));
 // Tours are planned by provider; generateCompact returns the validated graph.
 assert.equal(a.flows.length,0);assert.equal(toured.size,0);
 // Events: title first; every concept before any relation that uses it; one event per accepted item.
 assert.equal(events[0].type,'title');
 const seen=new Set<string>();for(const e of events){if(e.type==='concept')seen.add(e.id);if(e.type==='relation')assert(seen.has(e.from)&&seen.has(e.to),`relation ${e.id} before its ends`);}
 assert.equal(events.filter(e=>e.type==='concept').length,7);assert.equal(events.filter(e=>e.type==='relation').length,7);
 assert.equal(budget.log.length,1);assert(budget.spentUsd>0&&budget.spentUsd<0.005);
 assert.equal(r.usage.outputTokens,900);

 // 2. Through the provider flag: tours cover every connection.
 mock([answer]);const p=await generateWithFallback(document,{deepseek:'k',typesafe:'',openai:''},new AbortController().signal,undefined,undefined,{extractor:'compact'});
 assert.equal(p.provider,'deepseek-compact');const covered=new Set(p.architecture.flows.flatMap(f=>f.edgeIds));
 assert.equal(covered.size,p.architecture.edges.length,'the tour planner covers every connection');

 // 3. Repair: an unusable first answer gets one corrected attempt; only the first attempt streams.
 bodies.length=0;mock(['title Nothing here\nnote The model rambled.\n',answer]);const ev2:BuildEvent[]=[];
 const repaired=await generateCompact(document,{deepseek:'k'},undefined,undefined,e=>ev2.push(e));
 assert.equal(repaired.usage.attempts,2);assert.equal(bodies.length,2);assert(/could not be used/.test((bodies[1] as {messages:{content:string}[]}).messages[0].content));
 assert.equal(ev2.filter(e=>e.type==='concept').length,0,'the repaired answer is drawn from the final result, not re-streamed');

 // 4. Two unusable answers fail with usage attached, so the route releases the credit.
 mock(['garbage\n']);await assert.rejects(()=>generateCompact(document,{deepseek:'k'}),(e:Error&{usage?:unknown})=>!!e.usage&&/Could not verify/.test(e.message));
}finally{globalThis.fetch=real;}

const legacyPrompt=SYSTEM.length+JSON.stringify(architectureSchema).length;
console.log(`PASS: compact extractor — streamed IR grounded line by line, fabricated evidence dropped, malformed line skipped, resolver icons (no Cash reserve / Stop / finish flag / phone), planner tours cover all connections, one repair, usage on failure. Prompt ${COMPACT_SYSTEM.length.toLocaleString()} characters vs ${legacyPrompt.toLocaleString()} on the current path.`);
