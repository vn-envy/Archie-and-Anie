import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import Anthropic from '@anthropic-ai/sdk';
import {anthropicMock,lessonScenes} from './anthropic-mock.ts';
import {generateLessonWithFallback} from '../lib/architecture/provider.ts';
import {CLAUDE_PRICING,type ClaudeConfig} from '../lib/architecture/claude.ts';
import {draftWithFallback,scriptDocument,LESSON_SYSTEM,LESSON_MARKER,type LessonInput,type LessonKind} from '../lib/architecture/lesson.ts';
import {SpendBudget,DEFAULT_BUDGET} from '../lib/architecture/budget.ts';
import {LUNA_ENDPOINT} from '../lib/architecture/luna.ts';
import {VERIFY_ENDPOINT} from '../lib/architecture/verify.ts';
import {nodeIcon,type IconId} from '../lib/architecture/icon-catalog.ts';
import {isSoftwareIcon} from '../lib/architecture/software.ts';
import {finishExplain,type IconReport} from '../lib/ir/explain.ts';
import type {Architecture,Usage} from '../lib/architecture/model.ts';

/** The live lesson eval (docs/strategy/p2-explain-foundation-plan.md, WS-F; the §5.3 Lesson gate and the live half of
 *  exit 7). It runs the route's own functions (draftWithFallback, then generateLessonWithFallback at resolver profile 2,
 *  then the explain pass finishExplain, under the Espresso cap per lesson) over the 40 items in scripts/fixtures/lesson and the vaccine topic, on two arms:
 *  `haiku` (Claude Haiku 5.5 leading, GPT-6 Luna its fallback when OPENAI_API_KEY is set) and `luna` (GPT-6 Luna alone,
 *  as production runs with MODEL_PROVIDER=luna). Before any lesson it asks count_tokens (free) how long LESSON_SYSTEM is
 *  and stops under 512, the length Claude Haiku 5.5 caches from.
 *  Metrics per arm: the grounded share (every component cites a verbatim line of its script; must be 100%), prohibited
 *  picks (0), software-family icons on items that allow none (0), the vaccine lesson drawn honestly (subject 'general'),
 *  the mean cost per lesson (at most $0.003 on haiku), the cache read share and p50/p95 latency; the share of the other
 *  items that allow no software and are drawn honestly is reported, not gated. It writes docs/evaluations/lesson-2026-11/{README.md,results.json}.
 *  Live calls only, and only after the owner has approved the spend: it never runs in CI. It refuses to start without
 *  --live, stops before a lesson that could take the total past --cap (default and hard maximum $1), and reads keys
 *  from the environment only (ANTHROPIC_API_KEY or STAGING_ANTHROPIC_API_KEY; OPENAI_API_KEY), never writing them.
 *  The spend falls on two accounts: Anthropic for the haiku arm, and OpenAI for the luna arm and for every haiku lesson
 *  that falls back to Luna. The owner's approval has to cover both, or the run is narrowed: --arms haiku with
 *  OPENAI_API_KEY unset spends on Anthropic alone (a lesson Claude cannot answer then counts as failed).
 *  --mock runs the whole eval against scripts/anthropic-mock.ts and a local Luna stand-in instead (no key, no network),
 *  to check the script itself; its results go to --out and say so.
 *    node --import tsx scripts/eval-lesson.ts --live [--arms haiku,luna] [--items 41] [--cap 1] [--out docs/evaluations/lesson-2026-11]
 *    node --import tsx scripts/eval-lesson.ts --mock [--out .wrangler/eval-lesson-mock] */
const arg=(k:string,d:string)=>{const i=process.argv.indexOf(k);return i<0?d:process.argv[i+1];};
const live=process.argv.includes('--live'),mock=process.argv.includes('--mock');
if(live===mock){console.log('eval-lesson not run: pass --live (real calls, after the owner approves the spend) or --mock (the local mocks, no spend).');process.exit(live?2:0);}
const arms=arg('--arms','haiku,luna').split(',').filter(a=>a==='haiku'||a==='luna') as ('haiku'|'luna')[];
const cap=Math.min(Number(arg('--cap','1')),1),out=arg('--out',mock?'.wrangler/eval-lesson-mock':'docs/evaluations/lesson-2026-11'),limit=Math.max(1,Number(arg('--items','41')));
if(!(cap>0)||!arms.length){console.error('--cap must be above 0 (at most 1) and --arms must name haiku, luna or both.');process.exit(1);}

type Item={id:string;kind:LessonKind;text:string;domain:string;prohibit:IconId[];softwareAllowed:boolean};
const fixture=(f:string)=>JSON.parse(readFileSync(`scripts/fixtures/lesson/${f}`,'utf8')) as Item[];
const vaccine:Item={id:'vaccine-exit7',kind:'topic',text:readFileSync('scripts/fixtures/lesson/vaccine.topic.txt','utf8').trim(),domain:'health',prohibit:['injection_mold','reactor','service','external','episodic'],softwareAllowed:false};
const items=[vaccine,...fixture('topics.json'),...fixture('outlines.json'),...fixture('scripts.json')].slice(0,limit);

// Keys, or the mocks: the Anthropic stand-in drafts and extracts the vaccine lesson for every item (its lines are what it
// cites, so grounding is checked for real); Luna answers drafts and compact streams the same way.
const env=(k:string)=>process.env[k]?.trim()??'';
let anthropicKey=env('ANTHROPIC_API_KEY')||env('STAGING_ANTHROPIC_API_KEY'),openai=env('OPENAI_API_KEY'),baseURL:string|undefined;
const real=globalThis.fetch,L=lessonScenes();let mocked:Awaited<ReturnType<typeof anthropicMock>>|undefined;
if(mock){
 mocked=await anthropicMock();anthropicKey='mock-key';openai='mock-key';baseURL=mocked.baseURL;
 const usage={input_tokens:1800,input_tokens_details:{cached_tokens:1200},output_tokens:700};
 globalThis.fetch=(async(url:string|URL|Request,init?:RequestInit)=>{const u=String(url);if(u===VERIFY_ENDPOINT)throw new Error('no TypeSafe in the eval');if(u!==LUNA_ENDPOINT)return real(url,init);
  const body=JSON.parse(String(init?.body)) as {stream?:boolean;instructions?:string};
  if(body.stream)return new Response(`data: ${JSON.stringify({type:'response.output_text.delta',delta:L.irText})}\n\ndata: ${JSON.stringify({type:'response.completed',response:{status:'completed',usage}})}\n\n`,{headers:{'content-type':'text/event-stream'}});
  return Response.json({status:'completed',usage,output:[{type:'message',content:[{type:'output_text',text:String(body.instructions??'').startsWith(LESSON_MARKER)?L.draftText:''}]}]});}) as typeof fetch;
}else{
 if(arms.includes('haiku')&&!anthropicKey){console.log('eval-lesson not run: the haiku arm needs ANTHROPIC_API_KEY or STAGING_ANTHROPIC_API_KEY.');process.exit(0);}
 if(arms.includes('luna')&&!openai){console.log('eval-lesson not run: the luna arm needs OPENAI_API_KEY.');process.exit(0);}
 console.log(`eval-lesson --live spends on: ${[arms.includes('haiku')?'Anthropic (the haiku arm)':'',openai?`OpenAI (${[arms.includes('luna')?'the luna arm':'',arms.includes('haiku')?'the haiku arm\'s fallbacks':''].filter(Boolean).join(' and ')})`:''].filter(Boolean).join('; ')}; cap $${cap}.`);
 // Without a Luna key the haiku arm has no fallback: a lesson Claude cannot answer is counted as failed, never sent on.
 if(!openai)globalThis.fetch=(async(url:string|URL|Request,init?:RequestInit)=>{if(String(url)===LUNA_ENDPOINT)throw new Error('GPT-6 Luna is not configured for this eval');return real(url,init);}) as typeof fetch;
}
const haiku:ClaudeConfig={apiKey:anthropicKey,model:'claude-haiku-5-5',baseURL,cache:'1h',vision:true,rescue:null};

// 1. count_tokens on the prompt alone (free): under 512 tokens, Claude Haiku 5.5 would not cache it.
// baseURL null, as claudeClient does: left out, the SDK reads ANTHROPIC_BASE_URL, which a Claude Code session sets to its own endpoint.
let promptTokens:number|null=null;
if(arms.includes('haiku')){
 if(mock)promptTokens=Math.ceil(LESSON_SYSTEM.length/4);
 else{const counted=await new Anthropic({apiKey:anthropicKey,authToken:null,baseURL:baseURL??null}).messages.countTokens({model:'claude-haiku-5-5',system:[{type:'text',text:LESSON_SYSTEM}],messages:[{role:'user',content:'TOPIC\nx'}]});promptTokens=counted.input_tokens;}
 if(promptTokens<512){console.error(`LESSON_SYSTEM counts ${promptTokens} tokens, under the 512 Claude Haiku 5.5 caches from. Lengthen it before the eval.`);process.exit(1);}
}

type Row={arm:string;id:string;kind:LessonKind;ok:boolean;error?:string;grounded?:boolean;prohibited?:string[];software?:string[];subject?:string|null;softwareAllowed:boolean;costUsd:number;latencyMs:number;inputTokens:number;cachedTokens:number;drafted:boolean;provider?:string;fallbackUsed?:boolean;nodes?:number};
const rows:Row[]=[];let spent=0;
const tokens=(u?:Usage)=>({input:u?.inputTokens??0,cached:u?.cachedTokens??0});
/** One lesson exactly as POST /api/generate draws it, under the Espresso cap: the draft, the extraction, then the
 *  explain pass that writes node.rep and the subject. */
async function lesson(arm:'haiku'|'luna',item:Item):Promise<Row>{
 const i:LessonInput={kind:item.kind,text:item.text},claude=arm==='haiku'?haiku:null,budget=new SpendBudget(DEFAULT_BUDGET.usd),keys={openai:openai||'eval-no-luna',typesafe:''},started=Date.now();
 const signal=AbortSignal.timeout(240000);let draft:Awaited<ReturnType<typeof draftWithFallback>>|null=null;
 // The mock answers each lesson as the route's calls arrive: the draft (topics and outlines), then the extraction.
 mocked?.play(i.kind==='script'?[L.extract]:[L.draft,L.extract]);
 try{
  draft=i.kind==='script'?null:await draftWithFallback(i,keys,signal,budget,claude);
  const document=draft?draft.document:scriptDocument(i.text),lines=new Set(document.split('\n'));
  const result=await generateLessonWithFallback(document,keys,signal,budget,{claude,windowMs:150000});
  const a:Architecture=finishExplain(result.architecture,(result as {icons?:IconReport[]}).icons??[]),d=tokens(draft?.usage),x=tokens(result.usage);
  return {arm,id:item.id,kind:item.kind,ok:true,grounded:a.nodes.every(n=>lines.has(n.evidence)),prohibited:a.nodes.map(n=>nodeIcon(n)).filter(icon=>item.prohibit.includes(icon)),
   software:item.softwareAllowed?[]:a.nodes.map(n=>nodeIcon(n)).filter(isSoftwareIcon),subject:a.subject??null,softwareAllowed:item.softwareAllowed,costUsd:result.usage.costUsd+(draft?.usage.costUsd??0),latencyMs:Date.now()-started,
   inputTokens:d.input+x.input,cachedTokens:d.cached+x.cached,drafted:!!draft,provider:String(result.provider),fallbackUsed:!!result.fallbackUsed,nodes:a.nodes.length};
 }catch(e){const usage=(e as {usage?:Usage}).usage,primary=(e as {primaryUsage?:Usage}).primaryUsage;
  return {arm,id:item.id,kind:item.kind,ok:false,softwareAllowed:item.softwareAllowed,error:`${(e as Error)?.name}: ${(e as Error)?.message}`.slice(0,200),costUsd:budget.spentUsd||(usage?.costUsd??0)+(primary?.costUsd??0)+(draft?.usage.costUsd??0),latencyMs:Date.now()-started,inputTokens:0,cachedTokens:0,drafted:!!draft};}
}
try{
 run:for(const arm of arms)for(const item of items){
  // A lesson's worst case is its whole budget: never start one that could pass the cap.
  if(spent+DEFAULT_BUDGET.usd>cap){console.log(`Stopped before ${arm} ${item.id}: $${spent.toFixed(4)} spent, and one more lesson could pass the $${cap} cap.`);break run;}
  const row=await lesson(arm,item);rows.push(row);spent+=row.costUsd;
  console.log(`${arm.padEnd(5)} ${item.id.padEnd(24)} ${row.ok?`${row.nodes} nodes, ${row.grounded?'grounded':'NOT GROUNDED'}, prohibited ${row.prohibited!.length}, software ${row.software!.length}, subject ${row.subject??'none'}`:`failed (${row.error})`}, $${row.costUsd.toFixed(5)}, ${row.latencyMs} ms`);
 }
}finally{globalThis.fetch=real;mocked?.close();}

const pct=(v:number[],p:number)=>{const s=[...v].sort((a,b)=>a-b);return s.length?s[Math.min(s.length-1,Math.ceil(p/100*s.length)-1)]:0;};
const metrics=Object.fromEntries(arms.map(arm=>{const r=rows.filter(x=>x.arm===arm),ok=r.filter(x=>x.ok),input=ok.reduce((n,x)=>n+x.inputTokens,0),plain=ok.filter(x=>!x.softwareAllowed&&x.id!==vaccine.id);
 return [arm,{lessons:r.length,drawn:ok.length,failed:r.length-ok.length,groundedShare:ok.length?ok.filter(x=>x.grounded).length/ok.length:0,prohibited:ok.reduce((n,x)=>n+x.prohibited!.length,0),
  softwareOnNonSoftware:ok.reduce((n,x)=>n+x.software!.length,0),generalShareOnNonSoftware:plain.length?plain.filter(x=>x.subject==='general').length/plain.length:null,meanCostUsd:r.length?r.reduce((n,x)=>n+x.costUsd,0)/r.length:0,cacheReadShare:input?ok.reduce((n,x)=>n+x.cachedTokens,0)/input:0,
  p50Ms:pct(r.map(x=>x.latencyMs),50),p95Ms:pct(r.map(x=>x.latencyMs),95),fallbacks:ok.filter(x=>x.fallbackUsed).length,vaccine:r.find(x=>x.id===vaccine.id)??null}];}));
/** Exit 7's vaccine lesson is drawn honestly: finishExplain marked it subject 'general'. */
const honest=(m:(typeof metrics)[string])=>m.vaccine===null||m.vaccine.subject==='general';
const gate=(m:(typeof metrics)[string],arm:string)=>m.drawn===m.lessons&&m.groundedShare===1&&m.prohibited===0&&m.softwareOnNonSoftware===0&&honest(m)&&(arm!=='haiku'||m.meanCostUsd<=0.003);
mkdirSync(out,{recursive:true});
const at=new Date().toISOString(),prices={haiku:CLAUDE_PRICING['claude-haiku-5-5'],verified:'see lib/architecture/claude.ts and lib/architecture/luna.ts'};
writeFileSync(`${out}/results.json`,JSON.stringify({at,mode:mock?'mock (no model was called)':'live',promptTokens,cap,spentUsd:+spent.toFixed(6),items:items.length,metrics,prices,rows},null,1)+'\n');
const share=(v:number|null)=>v===null?'n/a':`${(v*100).toFixed(0)}%`;
const table=arms.map(arm=>{const m=metrics[arm];return `| ${arm} | ${m.drawn}/${m.lessons} | ${(m.groundedShare*100).toFixed(1)}% | ${m.prohibited} | ${m.softwareOnNonSoftware} | ${m.vaccine?m.vaccine.subject??'none':'not run'} | ${share(m.generalShareOnNonSoftware)} | $${m.meanCostUsd.toFixed(5)} | ${(m.cacheReadShare*100).toFixed(0)}% | ${m.p50Ms} / ${m.p95Ms} ms | ${gate(m,arm)?'pass':'FAIL'} |`;}).join('\n');
writeFileSync(`${out}/README.md`,`# Lesson eval (${at.slice(0,10)})${mock?' — MOCK RUN, no model was called':''}

${mock?'This run used scripts/anthropic-mock.ts and a local GPT-6 Luna stand-in, so it checks the eval script only; it measures nothing about the models. Every lesson is answered with the vaccine lesson\'s draft and IR, so every item is drawn as the vaccine is.\n\n':''}The route's own functions (\`draftWithFallback\`, then \`generateLessonWithFallback\` at resolver profile 2, then the explain pass \`finishExplain\`) over ${items.length} lessons: the vaccine topic of exit criterion 7 and the
40 items in \`scripts/fixtures/lesson\`. Each lesson ran under the Espresso cap ($${DEFAULT_BUDGET.usd}); the run's cap was $${cap} and it spent $${spent.toFixed(4)}.
${mock?'An estimate of characters / 4 (the mock has no count_tokens)':'count_tokens'} put \`LESSON_SYSTEM\` at ${promptTokens??'n/a (no haiku arm)'} tokens (at least 512 to cache on Claude Haiku 5.5).

| Arm | Drawn | Grounded | Prohibited | Software icons where none allowed | Vaccine subject | Other non-software items drawn general | Mean cost per lesson | Cache read share | p50 / p95 | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
${table}

The gate (§5.3, exit 7): every lesson drawn, 100% grounded, 0 prohibited, 0 software-family icons on items that allow
none, the vaccine lesson drawn with subject \`general\` (honest rendering, D3), and on the haiku arm a mean cost of at most
$0.003. How many of the other items that allow no software are drawn general is reported, not gated. Grounding is by construction here (the model drafts the lines it
cites); it says nothing about scientific accuracy, which is why the script is shown and badged "AI-drafted".
Per-lesson rows are in \`results.json\`.
`);
console.log(`\n${arms.map(a=>`${a}: ${gate(metrics[a],a)?'PASS':'FAIL'}`).join(', ')}; spent $${spent.toFixed(4)}; written to ${out}/README.md and results.json`);
process.exit(arms.every(a=>gate(metrics[a],a))?0:1);
