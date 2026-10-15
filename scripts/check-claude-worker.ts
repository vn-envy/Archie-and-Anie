import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import path from 'node:path';
import {Miniflare} from 'miniflare';
import {createWallet,createSession} from '../lib/commerce/ledger.ts';
import {anthropicMock,type Scene} from './anthropic-mock.ts';

/** Every provider switch end to end on the BUILT Worker (dist/server, the compatibility date and
 *  flags production runs), in Miniflare with a local D1. Each scenario is a fresh Worker with its
 *  own settings, a signed-in wallet with credits, and one POST /api/generate read as the studio
 *  reads it. Outbound fetches never leave the machine: api.anthropic.com is answered by the local
 *  Messages API mock (the SDK keeps its real base URL) and api.openai.com by a GPT-6 Luna mock.
 *    npm run -s build && node --import tsx scripts/check-claude-worker.ts [--port 8811] */
const root='dist/server';if(!existsSync(`${root}/index.js`))throw new Error('Run npm run -s build first.');
const built=JSON.parse(readFileSync(`${root}/wrangler.json`,'utf8')) as {compatibility_date:string;compatibility_flags:string[]};
const PORT=Number(process.argv.includes('--port')?process.argv[process.argv.indexOf('--port')+1]:8811),ORIGIN=`http://127.0.0.1:${PORT}`;
const modules:{type:'ESModule';path:string}[]=[];
const walk=(d:string)=>{for(const n of readdirSync(d,{withFileTypes:true})){const f=path.join(d,n.name);if(n.isDirectory())walk(f);else if(/\.m?js$/.test(n.name)&&n.name!=='edge.js')modules.push({type:'ESModule',path:f});}};
walk(root);modules.sort((a,b)=>Number(b.path===`${root}/index.js`)-Number(a.path===`${root}/index.js`));
const migrations=JSON.parse(readFileSync('drizzle/meta/_journal.json','utf8')).entries.flatMap((e:{tag:string})=>readFileSync(`drizzle/${e.tag}.sql`,'utf8').split('--> statement-breakpoint').filter(s=>s.trim()));

const doc=['# Shop','The web app sends orders to the API service.','The API service writes orders to Postgres.','The API service publishes an order event to the queue.','A worker consumes the queue and emails the customer.'].join('\n');
const ir=['title Shop orders','summary Orders flow from the web app through the API service to Postgres and a worker.',
 'concept web "Web app" role=actor kind=client domain=software ev=L2 desc="Where customers place orders."','concept api "API service" role=actor kind=service domain=software ev=L2 desc="Receives orders."','rel web -> api request "sends orders" ev=L2',
 'concept db "Postgres" role=resource kind=database domain=software ev=L3 desc="Stores orders."','rel api -> db write "writes orders" ev=L3',
 'concept queue "Queue" role=resource kind=queue domain=software ev=L4 desc="Carries order events."','rel api -> queue event "order event" ev=L4',
 'concept worker "Worker" role=actor kind=service domain=software ev=L5 desc="Emails the customer."','rel queue -> worker event "consumed by" ev=L5',''].join('\n');
const legacy=JSON.stringify({title:'Shop orders',summary:'Orders flow from the web app to storage and a worker.',boundaries:[],flows:[],notes:[],
 nodes:[['web','Web app','client',2],['api','API service','service',2],['db','Postgres','database',3],['queue','Queue','queue',4],['worker','Worker','service',5]].map(([id,label,kind,evidence])=>({id,label,kind,description:`${label}.`,evidence})),
 edges:[['e1','web','api','sends orders','request',2],['e2','api','db','writes orders','storage',3],['e3','api','queue','order event','event',4],['e4','queue','worker','consumed by','event',5]].map(([id,source,target,label,kind,evidence])=>({id,source,target,label,kind,evidence,inferred:false}))});
// An image is read into an observation list first; the extraction then cites that list's lines.
const png=new Uint8Array(33);png.set([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,0,0,0,13,0x49,0x48,0x44,0x52,0,0,0,200,0,0,0,120,8,2,0,0,0]);
const image=`data:image/png;base64,${Buffer.from(png).toString('base64')}`;
// 8100 px wide: checkImage takes it (8192), Claude's API would not (8000).
const wide=new Uint8Array(png);wide.set([0,0,0x1f,0xa4],16);const wideImage=`data:image/png;base64,${Buffer.from(wide).toString('base64')}`;
// Under the 80,000-character cap, but numbered it could pass Haiku's 100,000-token prompt price break.
const longDoc=`${doc}\n${'架构'.repeat(37000)}`;
const seenOnImage='Box labelled "Web app"\nBox labelled "API service"\nArrow from "Web app" to "API service", arrowhead at "API service"\nBox labelled "Postgres"\nArrow from "API service" to "Postgres", arrowhead at "Postgres"';
const imageIr=['title Web app and API','summary A web app calls an API service that writes to Postgres.','concept web "Web app" role=actor kind=client domain=software ev=L2 desc="The front end."','concept api "API service" role=actor kind=service domain=software ev=L3 desc="Receives calls."','rel web -> api request "calls" ev=L4','concept db "Postgres" role=resource kind=database domain=software ev=L5 desc="Stores data."','rel api -> db write "writes" ev=L6',''].join('\n');

const claude=await anthropicMock(),hosts:string[]=[];
const lunaUsage={input_tokens:3000,input_tokens_details:{cached_tokens:2000},output_tokens:800};
const lunaSse=(text:string)=>new Response(`data: ${JSON.stringify({type:'response.output_text.delta',delta:text})}\n\ndata: ${JSON.stringify({type:'response.completed',response:{status:'completed',usage:lunaUsage}})}\n\n`,{headers:{'content-type':'text/event-stream'}});
const outbound=async(request:Request)=>{
 const url=new URL(request.url);hosts.push(url.hostname);
 if(url.hostname==='api.anthropic.com')return fetch(claude.baseURL+url.pathname,{method:request.method,headers:request.headers,body:await request.text()});
 // Free drawing passes Turnstile once (humanCheck): the token below is answered as solved.
 if(url.hostname==='challenges.cloudflare.com')return Response.json({success:true,hostname:'127.0.0.1',action:'generate'});
 if(url.hostname==='api.openai.com'){const body=await request.json() as {stream?:boolean;input?:{content?:unknown}[]};if(body.stream)return lunaSse(ir);
  return Response.json({status:'completed',usage:lunaUsage,output:[{type:'message',content:[{type:'output_text',text:Array.isArray(body.input?.[0]?.content)?seenOnImage:legacy}]}]});}
 return new Response('unexpected host',{status:599});
};

type Run={status:number;ms:number;builds:{type:string}[];result:Record<string,unknown>&{provider?:string;fallbackUsed?:boolean;error?:string;usage?:{model:string;costUsd:number};vision?:{model:string};primaryUsage?:{costUsd:number}};logs:string;job:Record<string,unknown>|undefined;anthropic:number;openai:number};
async function scenario(vars:Record<string,string>,scenes:Scene[],body:Record<string,unknown>,abortAfterBuild=false):Promise<Run>{
 claude.play(scenes);hosts.length=0;let logs='';
 const mf=new Miniflare({modulesRoot:root,modules,compatibilityDate:built.compatibility_date,compatibilityFlags:built.compatibility_flags,d1Databases:{DB:'e2e-db'},r2Buckets:{BUCKET:'e2e-bucket'},
  bindings:{SITE_ORIGIN:ORIGIN,OPENAI_API_KEY:'sk-fake',TURNSTILE_SECRET_KEY:'x',TURNSTILE_SITE_KEY:'x',RATE_LIMIT_SECRET:'y'.repeat(64),...vars},
  outboundService:outbound,host:'127.0.0.1',port:PORT,
  handleRuntimeStdio(stdout,stderr){for(const s of [stdout,stderr])s.on('data',(c:Buffer)=>{logs+=c.toString();});}});
 try{
  await mf.ready;const db=await mf.getD1Database('DB');
  for(const sql of migrations)await db.prepare(sql).run();
  const w=await createWallet(db);const token=await createSession(db,w.id);
  await db.prepare("INSERT INTO grants(payment_id,order_id,wallet_id,credits,expires,source,created_at) VALUES('e2e',NULL,?,5,253402300799000,'test',?)").bind(w.id,Date.now()).run();
  const abort=new AbortController(),started=Date.now();
  const response=await fetch(`${ORIGIN}/api/generate`,{method:'POST',signal:abort.signal,headers:{Origin:ORIGIN,'Content-Type':'application/json',Cookie:`aa-wallet-local=${token}`,'X-Turnstile-Token':'e2e'},body:JSON.stringify({requestId:crypto.randomUUID(),...body})});
  const builds:{type:string}[]=[];let result:Run['result']={};
  if(response.headers.get('content-type')?.includes('text/event-stream')){
   const reader=response.body!.getReader(),decoder=new TextDecoder();let buffer='';
   try{for(;;){const {value,done}=await reader.read();buffer+=decoder.decode(value,{stream:!done});let at:number;
    while((at=buffer.indexOf('\n\n'))>=0){const event=buffer.slice(0,at);buffer=buffer.slice(at+2);const data=event.slice(event.indexOf('data: ')+6);
     if(event.startsWith('event: build\n')){builds.push(JSON.parse(data));if(abortAfterBuild){abort.abort();throw new Error('disconnected');}}
     if(event.startsWith('event: result\n'))result=JSON.parse(data);}
    if(done)break;}}catch(e){if(!abortAfterBuild)throw e;}
  }else result=await response.json();
  const ms=Date.now()-started;
  // A disconnect leaves the Worker to finish its own bookkeeping; give it a moment.
  if(abortAfterBuild)await new Promise(r=>setTimeout(r,3000));
  const job=(await db.prepare('SELECT status,error,cost_micros FROM jobs').first()) as Record<string,unknown>|undefined;
  return {status:response.status,ms,builds,result,logs,job,anthropic:hosts.filter(h=>h==='api.anthropic.com').length,openai:hosts.filter(h=>h==='api.openai.com').length};
 }finally{await mf.dispose();}
}

const on={MODEL_PROVIDER:'claude',CLAUDE_MODEL:'claude-haiku-5-5',ANTHROPIC_API_KEY:'sk-ant-test'};
const rows:Record<string,unknown>[]=[];
const record=(name:string,r:Run)=>{rows.push({scenario:name,status:r.status,ms:r.ms,provider:r.result.provider??null,fallbackUsed:r.result.fallbackUsed??null,model:r.result.usage?.model??null,vision:r.result.vision?.model??null,builds:r.builds.length,claudeCalls:r.anthropic,lunaCalls:r.openai,job:r.job?.status,error:r.result.error??null});return r;};
const ok=(r:Run,provider:string,fallback:boolean)=>{assert.equal(r.result.error,undefined,String(r.result.error));assert.equal(r.result.provider,provider);assert.equal(r.result.fallbackUsed,fallback);assert.equal(r.job?.status,'complete');};
try{
 let r=record('MODEL_PROVIDER unset (default)',await scenario({},[{text:ir}],{document:doc}));ok(r,'luna-typesafe',false);assert.equal(r.anthropic,0);
 r=record('MODEL_PROVIDER=luna with Claude configured',await scenario({...on,MODEL_PROVIDER:'luna'},[{text:ir}],{document:doc}));ok(r,'luna-typesafe',false);assert.equal(r.anthropic,0);
 r=record('claude + claude-haiku-5-5',await scenario(on,[{text:ir}],{document:doc}));ok(r,'claude-compact',false);assert.equal(r.anthropic,1);assert.equal(r.openai,0);
 assert.equal(r.result.usage?.model,'claude-haiku-5-5-compact');assert.deepEqual(r.builds.map(b=>b.type),['title','concept','concept','relation','concept','relation','concept','relation','concept','relation'],'the studio receives each grounded line as it streams');
 r=record('claude + claude-sonnet-5-5',await scenario({...on,CLAUDE_MODEL:'claude-sonnet-5-5'},[{text:ir}],{document:doc}));ok(r,'claude-compact',false);assert.equal(r.result.usage?.model,'claude-sonnet-5-5-compact');
 r=record('claude + claude-opus-5-5',await scenario({...on,CLAUDE_MODEL:'claude-opus-5-5'},[{text:ir}],{document:doc}));ok(r,'claude-compact',false);assert.equal(r.result.usage?.model,'claude-opus-5-5-compact');
 r=record('claude without CLAUDE_MODEL',await scenario({...on,CLAUDE_MODEL:''},[{text:ir}],{document:doc}));ok(r,'luna-typesafe',false);assert.equal(r.anthropic,0);assert.match(r.logs,/MODEL_PROVIDER=claude ignored: CLAUDE_MODEL is not set/);
 r=record('claude + unpriced model',await scenario({...on,CLAUDE_MODEL:'claude-haiku-4-5'},[{text:ir}],{document:doc}));ok(r,'luna-typesafe',false);assert.equal(r.anthropic,0);assert.match(r.logs,/is not one of/);
 r=record('claude without ANTHROPIC_API_KEY',await scenario({...on,ANTHROPIC_API_KEY:''},[{text:ir}],{document:doc}));ok(r,'luna-typesafe',false);assert.equal(r.anthropic,0);assert.match(r.logs,/ANTHROPIC_API_KEY is not set/);
 r=record('claude 529 overloaded',await scenario(on,[{status:529,type:'overloaded_error'}],{document:doc}));ok(r,'luna-typesafe',true);assert.equal(r.anthropic,2);assert.equal(r.openai,1);assert.match(r.logs,/claude-compact fell back to luna-typesafe \{"reason":"overloaded","status":529/);
 r=record('claude overloaded mid-stream',await scenario(on,[{text:ir,midError:'overloaded_error'}],{document:doc}));ok(r,'luna-typesafe',true);assert.equal(r.anthropic,1);assert((r.result.primaryUsage?.costUsd??0)>0);
 r=record('claude refusal',await scenario(on,[{text:'',stop:'refusal'}],{document:doc}));ok(r,'luna-typesafe',true);assert.equal(r.anthropic,1);assert.match(r.logs,/"reason":"refusal"/);
 r=record('claude max_tokens',await scenario(on,[{text:ir.slice(0,200),stop:'max_tokens',output:'max'}],{document:doc}));ok(r,'luna-typesafe',true);assert.equal(r.anthropic,1);assert.match(r.logs,/"reason":"max_tokens"/);
 r=record('claude 401 bad key',await scenario(on,[{status:401,type:'authentication_error'}],{document:doc}));ok(r,'luna-typesafe',true);assert.equal(r.anthropic,1);
 r=record('EXTRACTOR=compact + claude 529',await scenario({...on,EXTRACTOR:'compact'},[{status:529,type:'overloaded_error'}],{document:doc}));ok(r,'luna-compact',true);
 r=record('claude + opus over a $0.005 budget',await scenario({...on,CLAUDE_MODEL:'claude-opus-5-5',GENERATION_BUDGET_USD:'0.005'},[{text:ir}],{document:doc}));ok(r,'luna-typesafe',true);assert.equal(r.anthropic,0);assert.match(r.logs,/"reason":"budget"/);
 r=record('claude: image read by Claude vision',await scenario(on,[{text:seenOnImage},{text:imageIr}],{image}));ok(r,'claude-compact',false);assert.equal(r.anthropic,2);assert.equal(r.openai,0);assert.equal(r.result.vision?.model,'claude-haiku-5-5');
 r=record('claude: vision refusal, Luna reads the image',await scenario(on,[{text:'',stop:'refusal'},{text:imageIr}],{image}));ok(r,'claude-compact',false);assert.equal(r.anthropic,2);assert.equal(r.openai,1);assert.equal(r.result.vision?.model,'gpt-6-luna');
 r=record('luna default: image read by Luna',await scenario({},[{text:''}],{image}));assert.equal(r.anthropic,0);assert.equal(r.result.vision?.model,'gpt-6-luna');
 // A Claude stream that stops part-way falls back like any other Claude failure, and the job's
 // recorded cost includes what Claude streamed before it stopped.
 for(const [name,scene] of [['claude stream loses its connection',{text:ir,cut:'destroy'}],['claude stream ends without message_stop',{text:ir,cut:'close'}],['claude stream sends an unreadable event',{text:ir,garble:true}]] as [string,Scene][]){
  r=record(name,await scenario(on,[scene],{document:doc}));ok(r,'luna-typesafe',true);assert.equal(r.anthropic,1);assert.match(r.logs,/claude-compact fell back to luna-typesafe \{"reason":"interrupted"/);
  assert((r.result.primaryUsage?.costUsd??0)>0,`${name}: Claude's spend is kept`);assert.equal(Number(r.job?.cost_micros),Math.round((r.result.usage?.costUsd??0)*1e6));assert(Number(r.job?.cost_micros)>Math.round((r.result.primaryUsage?.costUsd??0)*1e6));
 }
 r=record('claude 429 with retry-after: 30',await scenario(on,[{status:429,type:'rate_limit_error',headers:{'retry-after':'30'}}],{document:doc}));ok(r,'luna-typesafe',true);assert.equal(r.anthropic,1,'a rate limit is not retried');assert(r.ms<10000,`answered in ${r.ms} ms, not after retry-after`);assert.match(r.logs,/"reason":"rate_limited","status":429/);
 r=record('claude credits run out (400)',await scenario(on,[{status:400,type:'invalid_request_error',message:'Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits.'}],{document:doc}));ok(r,'luna-typesafe',true);assert.match(r.logs,/"reason":"billing","status":400/);
 r=record('claude + haiku: prompt could pass 100K tokens',await scenario(on,[{text:ir}],{document:longDoc}));ok(r,'luna-typesafe',true);assert.equal(r.anthropic,0);assert.match(r.logs,/"reason":"long_prompt"/);
 r=record('claude: image over 8000 px, Luna reads it',await scenario(on,[{text:imageIr}],{image:wideImage}));ok(r,'claude-compact',false);assert.equal(r.anthropic,1);assert.equal(r.openai,1);assert.equal(r.result.vision?.model,'gpt-6-luna');assert.match(r.logs,/"reason":"image_too_large"/);
 r=record('claude: client disconnects mid-stream',await scenario(on,[{text:ir,delayMs:300}],{document:doc},true));assert.equal(r.openai,0,'no Luna spend after the visitor leaves');assert.equal(r.anthropic,1);
}finally{claude.close();console.table(rows);}
console.log(`PASS: ${rows.length} provider switches end to end on the built Worker (MODEL_PROVIDER unset/luna/claude, all three Claude models, missing or unpriced CLAUDE_MODEL, missing key, 529, mid-stream overload, refusal, max_tokens, 401, EXTRACTOR=compact, budget, image on Claude and Luna vision, a stream that drops, ends early or is unreadable, 429 with retry-after, credits run out, a long prompt, an over-wide image, client disconnect).`);
