import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import Anthropic from '@anthropic-ai/sdk';
import {anthropicMock,isLessonDraft,lessonScenes,type Body,type Scene} from './anthropic-mock.ts';
import {generateLessonWithFallback} from '../lib/architecture/provider.ts';
import {CLAUDE_PAUSE,CLAUDE_PRICING,claudeCost,claudePaused,claudeTokens,resetClaudePause,type ClaudeConfig} from '../lib/architecture/claude.ts';
import {generateCompact,lessonLine} from '../lib/architecture/generate-compact.ts';
import {parseIr} from '../lib/ir/text.ts';
import {draftWithFallback,scriptDocument,LESSON_SYSTEM,LESSON_MARKER,type LessonInput,type LessonKind} from '../lib/architecture/lesson.ts';
import {SpendBudget,DEFAULT_BUDGET,estimateTokens} from '../lib/architecture/budget.ts';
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
 *  A lesson that is not drawn records why: the primary's stage, reason, status and message, the last stop_reason, the
 *  validation issues of each rejected answer, every Claude call's usage and cost, the last answer (1,500 characters),
 *  every compact and repair answer (12,000 each) and the document (40 lines); the README groups them by reason. A
 *  drawn lesson records each concept's icon report, the IR it was drawn from (12,000 characters), the lines read as
 *  meant (`read`: a bare `domain health`, a `relation` statement; generate-compact.ts lessonLine), the document (40
 *  lines), and, when its first answer was rejected, its issues and answers too. A lesson the Claude breaker (claude.ts claudeOutcome) made Claude sit out says so, as
 *  `claude_paused` when it was not drawn; the breaker is reset before each arm and its trips are in results.json.
 *  --ids id,… runs only those items, live or mock (a rerun of the ones a run failed).
 *  --mock runs the whole eval against scripts/anthropic-mock.ts and a local Luna stand-in instead (no key, no network),
 *  to check the script itself; its results go to --out and say so. --mock-fail id[:mode],… makes Claude fail those items
 *  on the haiku arm, with no Luna behind it as on a live run without OPENAI_API_KEY: `invalid` (the default; every
 *  answer cites ev=[L<n>], so nothing is grounded), `repair` (that answer, then a valid repair), `max_tokens` or
 *  `overloaded` (529s). Three `overloaded` scripts in a row trip the breaker, so the lesson after them is skipped.
 *    node --import tsx scripts/eval-lesson.ts --live [--arms haiku,luna] [--items 41] [--ids id,…] [--cap 1] [--out docs/evaluations/lesson-2026-11]
 *    node --import tsx scripts/eval-lesson.ts --mock [--ids id,…] [--mock-fail vaccine-exit7,script-library:repair] [--out .wrangler/eval-lesson-mock] */
const arg=(k:string,d:string)=>{const i=process.argv.indexOf(k);return i<0?d:process.argv[i+1];};
const live=process.argv.includes('--live'),mock=process.argv.includes('--mock');
if(live===mock){console.log('eval-lesson not run: pass --live (real calls, after the owner approves the spend) or --mock (the local mocks, no spend).');process.exit(live?2:0);}
const arms=arg('--arms','haiku,luna').split(',').filter(a=>a==='haiku'||a==='luna') as ('haiku'|'luna')[];
const cap=Math.min(Number(arg('--cap','1')),1),out=arg('--out',mock?'.wrangler/eval-lesson-mock':'docs/evaluations/lesson-2026-11'),limit=Math.max(1,Number(arg('--items','41')));
if(!(cap>0)||!arms.length){console.error('--cap must be above 0 (at most 1) and --arms must name haiku, luna or both.');process.exit(1);}

type Item={id:string;kind:LessonKind;text:string;domain:string;prohibit:IconId[];softwareAllowed:boolean};
const fixture=(f:string)=>JSON.parse(readFileSync(`scripts/fixtures/lesson/${f}`,'utf8')) as Item[];
const vaccine:Item={id:'vaccine-exit7',kind:'topic',text:readFileSync('scripts/fixtures/lesson/vaccine.topic.txt','utf8').trim(),domain:'health',prohibit:['injection_mold','reactor','service','external','episodic'],softwareAllowed:false};
const all=[vaccine,...fixture('topics.json'),...fixture('outlines.json'),...fixture('scripts.json')];
// --ids keeps only the items it names, in fixture order; an id that is not one of them stops the run.
const ids=process.argv.includes('--ids')?String(arg('--ids','')??'').replace(/^--.*/,'').split(',').filter(Boolean):null,unknown=ids?.filter(id=>!all.some(x=>x.id===id))??[];
if(ids&&(!ids.length||unknown.length)){console.error(`--ids takes item ids from scripts/fixtures/lesson (or vaccine-exit7)${unknown.length?`; not one: ${unknown.join(', ')}`:''}.`);process.exit(1);}
const items=all.filter(x=>!ids||ids.includes(x.id)).slice(0,limit);

// Keys, or the mocks: the Anthropic stand-in drafts and extracts the vaccine lesson for every item (its lines are what it
// cites, so grounding is checked for real); Luna answers drafts and compact streams the same way.
const env=(k:string)=>process.env[k]?.trim()??'';
let anthropicKey=env('ANTHROPIC_API_KEY')||env('STAGING_ANTHROPIC_API_KEY'),openai=env('OPENAI_API_KEY'),baseURL:string|undefined,noLuna=false;
const real=globalThis.fetch,L=lessonScenes();let mocked:Awaited<ReturnType<typeof anthropicMock>>|undefined;
const slip:Scene={text:L.irText.replace(/ev=L(\d+)/g,'ev=[L$1]'),output:900};
const failScenes:Record<string,Scene[]>={invalid:[slip],repair:[slip,L.extract],max_tokens:[{...L.extract,stop:'max_tokens',output:'max'}],overloaded:[{status:529,type:'overloaded_error',message:'Overloaded'}]};
const mockFail=new Map(mock?arg('--mock-fail','').split(',').filter(Boolean).map(s=>[s.split(':')[0],s.split(':')[1]||'invalid']):[]);
if([...mockFail].some(([id,m])=>!Object.hasOwn(failScenes,m)||!items.some(x=>x.id===id))){console.error(`--mock-fail takes item ids, each with an optional mode: ${Object.keys(failScenes).join(', ')}.`);process.exit(1);}
if(mock){
 mocked=await anthropicMock();anthropicKey='mock-key';openai='mock-key';baseURL=mocked.baseURL;
 const usage={input_tokens:1800,input_tokens_details:{cached_tokens:1200},output_tokens:700};
 globalThis.fetch=(async(url:string|URL|Request,init?:RequestInit)=>{const u=String(url);if(u===VERIFY_ENDPOINT)throw new Error('no TypeSafe in the eval');if(u!==LUNA_ENDPOINT)return real(url,init);if(noLuna)throw new Error('GPT-6 Luna is not configured for this eval');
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

// What the route throws away once Luna has failed after Claude (provider.ts generateWithFallback keeps only primaryUsage):
// each Claude call of the current lesson, read from a clone of its response. claudeClient's fetch (noWait, claude.ts)
// calls the global fetch, so every Messages request passes here and the route gets its response untouched. Kept: the
// HTTP status, the API's error, stop_reason, usage and the answer text; never a header, a key or the request, which is
// read only to label the call (a repair's user turn ends with its note; a lesson's also has LESSON_FORMAT). fellBack's
// console.warn is the one place the route reports the primary's reason and status after a fallback, and claudeOutcome's
// the breaker tripping (then claudePaused() keeps Claude out of every lesson for CLAUDE_PAUSE.ms).
// `cut`: the stream did not end with message_stop, so its usage is what claude.ts bills such a call.
type Call={stage:'draft'|'compact'|'repair';status:number;stopReason:string|null;usage:Anthropic.Usage|null;text:string;apiError?:string;thrown?:string;cut?:boolean};
type FellBack={from:string;to:string;reason:string;status:number|null;costUsd:number};
let tap:{id:string;calls:Call[];reads:Promise<void>[];fellBack:FellBack[]}|null=null;
const breaker={...CLAUDE_PAUSE,trips:[] as {id:string;line:string}[],skipped:[] as {id:string;stages:string[]}[],pausedAtEnd:false};
const inner=globalThis.fetch,warn=console.warn,failed=(e:unknown)=>`${(e as Error)?.name}: ${(e as Error)?.message}`.slice(0,200);
globalThis.fetch=(async(input:string|URL|Request,init?:RequestInit)=>{
 if(!tap||!/\/v1\/messages(\?|$)/.test(input instanceof Request?input.url:String(input)))return inner(input,init);
 let body:Body|undefined;try{body=JSON.parse(String(init?.body));}catch{/* labelled compact */}
 const c:Call={stage:body&&isLessonDraft(body)?'draft':body?.messages?.[0]?.content?.some(b=>b.text?.startsWith('Your previous answer could not be used'))?'repair':'compact',status:0,stopReason:null,usage:null,text:''};tap.calls.push(c);
 const r=await inner(input,init).catch((e:unknown)=>{c.thrown=failed(e);throw e;});
 c.status=r.status;tap.reads.push(readCall(r.clone(),c).catch((e:unknown)=>{c.thrown??=failed(e);}));
 return r;
}) as typeof fetch;
console.warn=(...a:unknown[])=>{const s=String(a[0]),m=/^(.+?) fell back to (\S+) (\{.*\})$/.exec(s);try{if(m&&tap)tap.fellBack.push({from:m[1],to:m[2],...JSON.parse(m[3])});}catch{/* not fellBack's */}
 if(tap&&s.startsWith('Claude paused for '))breaker.trips.push({id:tap.id,line:s.slice(0,300)});warn(...a);};
async function readCall(r:Response,c:Call){
 if(!(r.headers.get('content-type')??'').includes('event-stream')){
  const j=await r.json() as Partial<Anthropic.Message>&{error?:{type?:string;message?:string}};
  if(j.error)c.apiError=`${j.error.type}: ${j.error.message}`.slice(0,300);
  c.usage=j.usage??null;c.stopReason=j.stop_reason??null;c.text=(j.content??[]).flatMap(b=>b.type==='text'?[b.text]:[]).join('');return;}
 // Each event as it arrives, so a stream that is cut, errors or is aborted keeps message_start's usage and its text so far.
 // `seen` is claude.ts's own copy (message_start's usage and the delta's output_tokens), `streamed` the text it counts.
 let seen=null as Anthropic.Usage|null,streamed='',buffer='',stopped=false,unreadable=false;
 const event=(line:string)=>{
  if(!line.startsWith('data:'))return;let e:Anthropic.MessageStreamEvent|{type:'error';error:{type:string;message:string}};try{e=JSON.parse(line.slice(5));}catch{unreadable=true;return;}
  if(e.type==='message_start'){c.usage={...e.message.usage};seen={...e.message.usage};}
  else if(e.type==='content_block_delta'&&e.delta.type==='text_delta'){c.text+=e.delta.text;streamed+=e.delta.text;}
  // A text block ends its last line, as claude.ts streams it.
  else if(e.type==='content_block_stop'&&c.text&&!c.text.endsWith('\n'))c.text+='\n';
  // As the SDK accumulates it: output_tokens, and any other counter the delta carries.
  else if(e.type==='message_delta'){c.stopReason=e.delta.stop_reason;if(seen)seen.output_tokens=e.usage.output_tokens;if(c.usage)for(const [k,v] of Object.entries(e.usage))if(v!=null)Object.assign(c.usage,{[k]:v});}
  else if(e.type==='message_stop')stopped=true;
  else if(e.type==='error')c.apiError=`${e.error.type}: ${e.error.message}`.slice(0,300);
 };
 const reader=r.body!.getReader(),utf8=new TextDecoder();
 try{for(;;){const {done,value}=await reader.read();buffer+=utf8.decode(value,{stream:!done});const lines=buffer.split('\n');buffer=done?'':lines.pop()!;for(const l of lines)event(l.replace(/\r$/,''));if(done)break;}}
 catch(e){c.thrown=failed(e);}
 // The SDK fails such a stream, and claude.ts bills it from message_start on, with at least the text it streamed as output.
 if(!stopped||unreadable||c.apiError||c.thrown){c.cut=true;if(seen)c.usage={...seen,output_tokens:Math.max(seen.output_tokens,streamed?estimateTokens(streamed):0)};}
}
/** What generateCompact makes of one answer, replayed offline at profile 2 (no model, no budget): the validation error
 *  a rejected answer got, which the route sends only in the repair note and then drops. */
const replay=(document:string,text:string)=>generateCompact(document,{openai:''},undefined,undefined,undefined,
 {name:'replay',rate:{input:0,output:0,per:1},maxOutput:0,prompt:()=>({text:[],body:{}}),async *send(){yield* text.split('\n');}},undefined,{iconProfile:2})
 .then(()=>'Accepted on replay: the live rejection does not reproduce offline.',(e:Error)=>e.message);
/** The lines acceptLine (generate-compact.ts, whose lesson reading lessonLine this uses and whose ev rewrite it copies)
 *  drops with a warning it returns only with a drawn answer: a statement parseIr refuses, a concept that cites no real
 *  nonempty line or comes after the 15th; then what generateCompact and validateArchitecture make of the whole answer: a
 *  relation to an id that is not a grounded concept (dropped), one from a concept to itself (dropped) and a second group
 *  with the same id (refused). */
function lineIssues(text:string,source:string[]){
 const out:string[]=[],grounded=new Set<string>(),groups=new Set<string>(),rels:{from:string;to:string}[]=[];
 for(const raw of text.split('\n')){const s=raw.trim();if(!s||s.startsWith('#')||s.startsWith('```'))continue;
  try{const p=parseIr(lessonLine(s).line.replace(/\bev=L?(\d+)\b/,(_m,n)=>`ev="#L${n}"`));
   for(const c of p.concepts){const n=Number(/^#L(\d+)$/.exec(c.evidence??'')?.[1]);if(!(n>=1&&source[n-1]?.trim()))out.push(`${c.id} cites no real line (${c.evidence??'no ev'})`);else if(grounded.size>=15)out.push(`over 15 concepts: ${c.id} left out`);else grounded.add(c.id);}
   rels.push(...p.relations);
   for(const g of p.groups){if(groups.has(g.id))out.push(`duplicate group id ${g.id}`);groups.add(g.id);}}
  catch(e){out.push(`${(e as Error).message.replace(/^Line 1: /,'')} ${s.slice(0,100)}`);}}
 for(const r of rels){const lost=[...new Set([r.from,r.to])].filter(id=>!grounded.has(id));
  if(r.from===r.to)out.push(`self-relation ${r.from} -> ${r.to}`);else if(lost.length)out.push(`dangling relation ${r.from} -> ${r.to}: ${lost.join(', ')} not a grounded concept`);}
 return out;
}
/** The current lesson's Claude calls once read (a read still going after 5 s is left as it stands, with a note), each
 *  with its tokens and cost (claudeCost, as the route bills it); for each compact answer that finished (not cut, so the
 *  route validated it) but was not drawn, the replay's verdict and its line issues; and every compact or repair answer's text. */
async function claudeLog(document:string,drawn:boolean){
 let timer:ReturnType<typeof setTimeout>|undefined;
 const read=await Promise.race([Promise.allSettled(tap!.reads).then(()=>true),new Promise<boolean>(r=>{timer=setTimeout(r,5000,false);})]);clearTimeout(timer);
 const calls=tap!.calls,answers=calls.filter(c=>c.stage!=='draft'&&c.usage),verdict=new Map<Call,string>(),issues:string[]=[];
 for(const [k,c] of answers.entries()){
  if((drawn&&k===answers.length-1)||c.cut||!/^(end_turn|stop_sequence)$/.test(c.stopReason??''))continue;
  verdict.set(c,await replay(document,c.text));issues.push(`${c.stage}: ${verdict.get(c)!.replace(/^Could not verify this architecture: /,'')}`,...lineIssues(c.text,document.split(/\r?\n/)).slice(0,12).map(s=>`${c.stage} line: ${s}`.slice(0,240)));
 }
 const summary=calls.map(({text,usage,...c}):CallRow=>{const t=claudeTokens(usage);return {...c,input:t.input,cached:t.cached,cacheWrite:t.writes,output:t.output,costUsd:usage?+claudeCost(haiku.model,usage,haiku.cache).toFixed(8):0,chars:text.length};});
 return {calls,summary,verdict,issues,answers:answers.map(c=>({stage:c.stage,text:c.text.slice(0,12000)})),
  note:read?undefined:'A Claude response was still being read 5 s after the lesson ended; its call is recorded as far as it was read.'};
}
/** The kind of a line issue: its wording without the line's own ids and text. */
const kindOf=(v:string)=>{const s=v.replace(/^\w+ line: /,'');return /^\S+ cites no real line/.test(s)?'cites no real line':/^(dangling relation|self-relation|duplicate group id|over \d+ concepts|Write an? \w+ as|Unknown \w+|Unexpected text|Unclosed quote|Unsupported IR version|[^.:]*)/.exec(s)![1];};
/** A drawn result's icon decisions (the top 3 candidates of each), its IR text and the lines generate-compact read as
 *  meant (its one warning for them, "Read 9 lines as meant: ..."). */
const drawnAs=(result:object)=>{const r=result as {icons?:IconReport[];irText?:string;warnings?:string[]},read=(r.warnings??[]).find(w=>/^Read \d+ lines? as meant: /.test(w));
 return {icons:(r.icons??[]).map(({id,label,domain,icon,status,candidates})=>({id,label,domain:domain??null,icon,status,candidates:candidates.slice(0,3).map(c=>({icon:c.icon,score:+c.score.toFixed(3)}))})),
 irText:(r.irText??'').slice(0,12000),...read?{read}:{}};};
type IconRow=ReturnType<typeof drawnAs>['icons'][number];

// 1. count_tokens on the prompt alone (free): under 512 tokens, Claude Haiku 5.5 would not cache it.
// baseURL null, as claudeClient does: left out, the SDK reads ANTHROPIC_BASE_URL, which a Claude Code session sets to its own endpoint.
let promptTokens:number|null=null;
if(arms.includes('haiku')){
 if(mock)promptTokens=Math.ceil(LESSON_SYSTEM.length/4);
 else{const counted=await new Anthropic({apiKey:anthropicKey,authToken:null,baseURL:baseURL??null}).messages.countTokens({model:'claude-haiku-5-5',system:[{type:'text',text:LESSON_SYSTEM}],messages:[{role:'user',content:'TOPIC\nx'}]});promptTokens=counted.input_tokens;}
 if(promptTokens<512){console.error(`LESSON_SYSTEM counts ${promptTokens} tokens, under the 512 Claude Haiku 5.5 caches from. Lengthen it before the eval.`);process.exit(1);}
}

/** Why a lesson was not drawn. `reason` is fellBack's when Claude fell back (invalid, or a ProviderUnavailable reason),
 *  `claude_paused` when the breaker kept Claude out of that stage, the error's name when it was thrown after the
 *  extraction was drawn (stage `explain`), else the thrown error's; `claudeCalls` and `usage` cover every billed Claude
 *  call of the lesson (one that sent message_start is billed); `stopReason` and `raw` are the stage's last Claude call's
 *  (the thrower's own answer when Claude made none there: Luna's, on the luna arm; the drawn IR for `explain`);
 *  `answers` holds every compact and repair answer. */
type Failure={stage:'draft'|'extract'|'explain';reason:string;status:number|null;message:string;stopReason:string|null;issues:string[];claudeCalls:number;
 usage:{input:number;cached:number;cacheWrite:number;output:number;costUsd:number};raw:string;answers:{stage:string;text:string}[]};
type CallRow=Omit<Call,'usage'|'text'>&{input:number;cached:number;cacheWrite:number;output:number;costUsd:number;chars:number};
type Row={arm:string;id:string;kind:LessonKind;ok:boolean;error?:string;grounded?:boolean;prohibited?:string[];software?:string[];subject?:string|null;softwareAllowed:boolean;costUsd:number;latencyMs:number;inputTokens:number;cachedTokens:number;drafted:boolean;provider?:string;fallbackUsed?:boolean;nodes?:number;
 failure?:Failure;issues?:string[];calls?:CallRow[];fellBack?:FellBack[];claudeSkipped?:string[];note?:string;icons?:IconRow[];irText?:string;read?:string;answers?:{stage:string;text:string}[];document?:string};
const rows:Row[]=[];let spent=0;
/** The document Claude extracted from (a draft's, or the script), drawn or not, so a cited line can be checked and a
 *  later replay is complete: 40 lines at most. */
const excerpt=(document:string)=>document?{document:document.split('\n').slice(0,40).join('\n')}:{};
const tokens=(u?:Usage)=>({input:u?.inputTokens??0,cached:u?.cachedTokens??0});
/** One lesson exactly as POST /api/generate draws it, under the Espresso cap: the draft, the extraction, then the
 *  explain pass that writes node.rep and the subject. */
async function lesson(arm:'haiku'|'luna',item:Item):Promise<Row>{
 const i:LessonInput={kind:item.kind,text:item.text},claude=arm==='haiku'?haiku:null,budget=new SpendBudget(DEFAULT_BUDGET.usd),keys={openai:openai||'eval-no-luna',typesafe:''},started=Date.now();
 const signal=AbortSignal.timeout(240000);let draft:Awaited<ReturnType<typeof draftWithFallback>>|null=null,document='',result:Awaited<ReturnType<typeof generateLessonWithFallback>>|undefined;
 // The mock answers each lesson as the route's calls arrive: the draft (topics and outlines), then the extraction.
 const mode=arm==='haiku'?mockFail.get(item.id):undefined,extract=mode?failScenes[mode]:[L.extract];noLuna=!!mode&&mode!=='repair';
 mocked?.play(i.kind==='script'?extract:[L.draft,...extract]);
 tap={id:item.id,calls:[],reads:[],fellBack:[]};
 // Whether the breaker kept Claude out, read as draftWithFallback and generateWithFallback read it: at the draft, and
 // before the extraction (whose `lead` then says luna).
 const paused={draft:!!claude&&i.kind!=='script'&&claudePaused(),extract:false};
 const skipped=(lead?:unknown)=>[...paused.draft?['draft']:[],...claude&&(lead??(paused.extract?'luna':'claude'))==='luna'?['extract']:[]];
 const added=(log:Awaited<ReturnType<typeof claudeLog>>,stages:string[])=>{if(stages.length)breaker.skipped.push({id:item.id,stages});
  return {...log.summary.length?{calls:log.summary}:{},...tap!.fellBack.length?{fellBack:tap!.fellBack}:{},...stages.length?{claudeSkipped:stages}:{},...log.note?{note:log.note}:{}};};
 try{
  draft=i.kind==='script'?null:await draftWithFallback(i,keys,signal,budget,claude);
  document=draft?draft.document:scriptDocument(i.text);const lines=new Set(document.split('\n'));
  paused.extract=!!claude&&claudePaused();
  result=await generateLessonWithFallback(document,keys,signal,budget,{claude,windowMs:150000});
  const a:Architecture=finishExplain(result.architecture,(result as {icons?:IconReport[]}).icons??[]),d=tokens(draft?.usage),x=tokens(result.usage);
  const row:Row={arm,id:item.id,kind:item.kind,ok:true,grounded:a.nodes.every(n=>lines.has(n.evidence)),prohibited:a.nodes.map(n=>nodeIcon(n)).filter(icon=>item.prohibit.includes(icon)),
   software:item.softwareAllowed?[]:a.nodes.map(n=>nodeIcon(n)).filter(isSoftwareIcon),subject:a.subject??null,softwareAllowed:item.softwareAllowed,costUsd:result.usage.costUsd+(draft?.usage.costUsd??0),latencyMs:Date.now()-started,
   inputTokens:d.input+x.input,cachedTokens:d.cached+x.cached,drafted:!!draft,provider:String(result.provider),fallbackUsed:!!result.fallbackUsed,nodes:a.nodes.length};
  const log=await claudeLog(document,!result.fallbackUsed);
  // Claude's answers when one of them was not drawn: the first was rejected (or cut), or Luna drew the lesson.
  return {...row,...log.issues.length?{issues:log.issues}:{},...added(log,skipped(result.lead)),...drawnAs(result),...log.answers.length>(result.fallbackUsed?0:1)?{answers:log.answers}:{},...excerpt(document)};
 }catch(e){
  const latencyMs=Date.now()-started,x=e as Error&{usage?:Usage;primaryUsage?:Usage;reason?:string;status?:number;raw?:string;lead?:string};
  // A throw once the extraction was drawn (finishExplain, the row) is the explain stage's own, after an accepted answer.
  const stage=result?'explain' as const:draft||i.kind==='script'?'extract' as const:'draft' as const,stages=skipped(result?.lead??x?.lead);
  const log=await claudeLog(document,!!result&&!result.fallbackUsed),mine=log.calls.filter(c=>(c.stage==='draft')===(stage==='draft')),last=mine.at(-1),api=mine.findLast(c=>c.apiError)?.apiError;
  // After a fallback the error thrown is the fallback's (provider.ts, lesson.ts): the primary's reason and status are then
  // fellBack's, and its message the replay's for an answer that finished, else claude.ts's wording for that reason and the
  // API's error. A stage Claude sat out failed on Luna alone: its message names the pause, not Luna's error.
  const fb=stage==='explain'?undefined:tap!.fellBack.find(f=>f.from.endsWith('lesson draft')===(stage==='draft')),out=stage!=='explain'&&stages.includes(stage),trip=breaker.trips.at(-1);
  const thrown=String(x?.message??e),reason=stage==='explain'?x?.name??'error':out?'claude_paused':fb?.reason??x?.reason??(/^Could not verify this architecture/.test(thrown)?'invalid':x?.name??'error');
  const message=out?`Claude sat this ${stage} out: the breaker had paused it${trip?` (during ${trip.id}: ${trip.line})`:''}.`:!fb?thrown
   :last&&/^(end_turn|stop_sequence)$/.test(last.stopReason??'')&&log.verdict.has(last)?log.verdict.get(last)!
   :`${reason==='refusal'?'Claude declined this request.':/^(max_tokens|stop_)/.test(reason)?`Claude stopped before finishing (${reason}).`:reason==='interrupted'?'Claude stopped answering part-way (interrupted).':`Claude could not answer (${reason}).`}${api?` ${api}`:''}`;
  const billed=log.summary.filter((_,k)=>log.calls[k].usage),sum=(k:keyof Failure['usage'])=>+billed.reduce((n,c)=>n+c[k],0).toFixed(8);
  const failure:Failure={stage,reason,status:out||stage==='explain'?null:fb?.status??x?.status??null,message:message.slice(0,500),stopReason:last?.stopReason??null,issues:log.issues,claudeCalls:billed.length,
   usage:{input:sum('input'),cached:sum('cached'),cacheWrite:sum('cacheWrite'),output:sum('output'),costUsd:sum('costUsd')},raw:(result?drawnAs(result).irText:last?last.text:x?.raw??'').slice(0,1500),answers:log.answers};
  // Every billed call's tokens: the draft's (and Claude's before a Luna draft), then Claude's before the fallback and the thrower's own.
  const t=[draft?.usage,draft?.primaryUsage,x?.primaryUsage,x?.usage].map(tokens);
  return {arm,id:item.id,kind:item.kind,ok:false,softwareAllowed:item.softwareAllowed,error:`${(e as Error)?.name}: ${(e as Error)?.message}`.slice(0,200),costUsd:budget.spentUsd||(x?.usage?.costUsd??0)+(x?.primaryUsage?.costUsd??0)+(draft?.usage.costUsd??0),latencyMs,
   inputTokens:t.reduce((n,u)=>n+u.input,0),cachedTokens:t.reduce((n,u)=>n+u.cached,0),drafted:!!draft,failure,...added(log,stages),...result?drawnAs(result):{},...excerpt(document)};
 }finally{tap=null;noLuna=false;}
}
/** The concepts behind a drawn lesson's prohibited or software picks, for the console. */
const named=(v:IconRow[])=>v.length?` (${v.map(r=>`${r.icon} "${r.label}" ${r.domain??'no domain'}`).join('; ')})`:'';
try{
 // Each arm starts with the breaker closed, so the haiku arm's pauses never reach the next arm.
 run:for(const arm of arms){resetClaudePause();for(const item of items){
  // A lesson's worst case is its whole budget: never start one that could pass the cap.
  if(spent+DEFAULT_BUDGET.usd>cap){console.log(`Stopped before ${arm} ${item.id}: $${spent.toFixed(4)} spent, and one more lesson could pass the $${cap} cap.`);break run;}
  const row=await lesson(arm,item);rows.push(row);spent+=row.costUsd;if(arm==='haiku')breaker.pausedAtEnd=claudePaused();
  const icons=row.icons??[],prohibited=named(icons.filter(r=>item.prohibit.includes(r.icon))),software=item.softwareAllowed?'':named(icons.filter(r=>isSoftwareIcon(r.icon)));
  console.log(`${arm.padEnd(5)} ${item.id.padEnd(24)} ${row.ok?`${row.nodes} nodes, ${row.grounded?'grounded':'NOT GROUNDED'}, prohibited ${row.prohibited!.length}${prohibited}, software ${row.software!.length}${software}, subject ${row.subject??'none'}${row.claudeSkipped?`, Claude paused for the ${row.claudeSkipped.join(' and ')}`:''}`:`failed (${row.failure?`${row.failure.stage} ${row.failure.reason}, ${row.failure.claudeCalls} billed Claude calls: ${row.failure.message.slice(0,160)}`:row.error})`}, $${row.costUsd.toFixed(5)}, ${row.latencyMs} ms`);
 }}
}finally{globalThis.fetch=real;console.warn=warn;mocked?.close();}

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
writeFileSync(`${out}/results.json`,JSON.stringify({at,mode:mock?'mock (no model was called)':'live',promptTokens,cap,spentUsd:+spent.toFixed(6),items:items.length,metrics,prices,rows,...arms.includes('haiku')?{breaker}:{}},null,1)+'\n');
const share=(v:number|null)=>v===null?'n/a':`${(v*100).toFixed(0)}%`;
// Failed lessons by arm, stage, reason and status, and how often Claude's first answer was rejected.
const groups=new Map<string,Row[]>(),cell=(v:string)=>v.replace(/\|/g,'\\|').replace(/\s+/g,' ');
for(const r of rows){const f=r.failure;if(!f)continue;const k=`| ${r.arm} | ${f.stage} | ${f.reason}${f.status?` (${f.status})`:''} |`;groups.set(k,[...groups.get(k)??[],r]);}
const asked=rows.filter(r=>r.calls?.some(c=>c.stage==='compact'&&c.status===200)),rejected=asked.filter(r=>(r.issues??r.failure?.issues??[]).some(v=>v.startsWith('compact: ')));
/** The kind of line issue that comes first in most of a group's lessons (the first answer's, as issues are in call order). */
const firstKind=(v:Row[])=>{const n=new Map<string,number>();for(const r of v){const f=r.failure!.issues.find(s=>/^\w+ line: /.test(s));if(f)n.set(kindOf(f),(n.get(kindOf(f))??0)+1);}
 const top=[...n].sort((a,b)=>b[1]-a[1])[0];return top?`${cell(top[0])} (${top[1]} of ${v.length})`:'none';};
const failures=groups.size||rejected.length||breaker.trips.length?`
## Failures by reason

The reason is fellBack's when a Claude lesson fell back (\`invalid\`: generateCompact rejected the answer and its repair;
anything else is a ProviderUnavailable reason from lib/architecture/claude.ts), \`claude_paused\` when the breaker kept
Claude out and Luna could not draw it, else the error's own. Each row's \`failure\`, \`issues\` and \`calls\` in
\`results.json\` hold the message, the last stop_reason, the validation issues of every rejected answer, every Claude
call's tokens and cost, the last answer (its first 1,500 characters) and, in \`answers\`, every compact and repair answer.

${groups.size?`| Arm | Stage | Reason | Lessons | Billed Claude calls | Spent | Items | Messages | First line issue, most often |
|---|---|---|---|---|---|---|---|---|
${[...groups].sort((a,b)=>b[1].length-a[1].length).map(([k,v])=>`${k} ${v.length} | ${v.reduce((n,r)=>n+r.failure!.claudeCalls,0)} | $${v.reduce((n,r)=>n+r.costUsd,0).toFixed(5)} | ${v.map(r=>r.id).join(', ')} | ${[...new Set(v.map(r=>cell(r.failure!.message.slice(0,140))))].slice(0,4).join('<br>')} | ${firstKind(v)} |`).join('\n')}`:'Every lesson was drawn.'}

Claude's first answer was rejected on ${rejected.length} of the ${asked.length} lessons it answered; ${rejected.filter(r=>r.ok).length} of those ${rejected.filter(r=>r.ok).length===1?'was':'were'} drawn after all.
${breaker.trips.length?`The Claude breaker (${breaker.after} failures in a row, then ${breaker.ms/1000} s on Luna alone) tripped during ${breaker.trips.map(t=>t.id).join(', ')}; Claude then sat out ${breaker.skipped.map(s=>`${s.id} (${s.stages.join(', ')})`).join(', ')||'no lesson'}.\n`:''}
`:'';
const table=arms.map(arm=>{const m=metrics[arm];return `| ${arm} | ${m.drawn}/${m.lessons} | ${(m.groundedShare*100).toFixed(1)}% | ${m.prohibited} | ${m.softwareOnNonSoftware} | ${m.vaccine?m.vaccine.subject??'none':'not run'} | ${share(m.generalShareOnNonSoftware)} | $${m.meanCostUsd.toFixed(5)} | ${(m.cacheReadShare*100).toFixed(0)}% | ${m.p50Ms} / ${m.p95Ms} ms | ${gate(m,arm)?'pass':'FAIL'} |`;}).join('\n');
writeFileSync(`${out}/README.md`,`# Lesson eval (${at.slice(0,10)})${mock?' — MOCK RUN, no model was called':''}

${mock?`This run used scripts/anthropic-mock.ts and a local GPT-6 Luna stand-in, so it checks the eval script only; it measures nothing about the models. Every lesson is answered with the vaccine lesson's draft and IR, so every item is drawn as the vaccine is${mockFail.size?`, except that \`--mock-fail\` made Claude fail ${[...mockFail].map(([id,m])=>`${id} (${m})`).join(', ')} on the haiku arm, with no Luna behind it`:''}.\n\n`:''}The route's own functions (\`draftWithFallback\`, then \`generateLessonWithFallback\` at resolver profile 2, then the explain pass \`finishExplain\`) over ${items.length} lessons: the vaccine topic of exit criterion 7 and the
40 items in \`scripts/fixtures/lesson\`. Each lesson ran under the Espresso cap ($${DEFAULT_BUDGET.usd}); the run's cap was $${cap} and it spent $${spent.toFixed(4)}.
${mock?'An estimate of characters / 4 (the mock has no count_tokens)':'count_tokens'} put \`LESSON_SYSTEM\` at ${promptTokens??'n/a (no haiku arm)'} tokens (at least 512 to cache on Claude Haiku 5.5).
${ids?`Only the items \`--ids\` named ran: ${items.map(x=>x.id).join(', ')}.\n`:''}
| Arm | Drawn | Grounded | Prohibited | Software icons where none allowed | Vaccine subject | Other non-software items drawn general | Mean cost per lesson | Cache read share | p50 / p95 | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
${table}

The gate (§5.3, exit 7): every lesson drawn, 100% grounded, 0 prohibited, 0 software-family icons on items that allow
none, the vaccine lesson drawn with subject \`general\` (honest rendering, D3), and on the haiku arm a mean cost of at most
$0.003. How many of the other items that allow no software are drawn general is reported, not gated. Grounding is by construction here (the model drafts the lines it
cites); it says nothing about scientific accuracy, which is why the script is shown and badged "AI-drafted".
${failures}Per-lesson rows are in \`results.json\`.
`);
console.log(`\n${arms.map(a=>`${a}: ${gate(metrics[a],a)?'PASS':'FAIL'}`).join(', ')}; spent $${spent.toFixed(4)}; written to ${out}/README.md and results.json`);
process.exit(arms.every(a=>gate(metrics[a],a))?0:1);
