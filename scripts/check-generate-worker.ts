import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import path from 'node:path';
import {Miniflare} from 'miniflare';
import {createWallet,createSession} from '../lib/commerce/ledger.ts';
import {anthropicMock} from './anthropic-mock.ts';

/** Generation reliability end to end on the BUILT Worker (dist/server, with the compatibility date and flags it
 *  ships with), in Miniflare with a local D1. A visitor who leaves mid-draw, a retry with the same request ID,
 *  refusals that say why (still drawing, no credit, the daily limit per pool, which abandoned draws count toward), Turnstile on free drawing and on
 *  repository import, the GitHub import's URL forms, token and errors, and failures reported as what they are (an
 *  unreadable picture, TypeSafe down or hanging, the OpenAI account out of credit). Outbound fetches never leave
 *  the machine: OpenAI, TypeSafe, Turnstile's siteverify and GitHub are answered by the mocks below.
 *    npm run -s build && node --import tsx scripts/check-generate-worker.ts [--port 8812] */
const root='dist/server';if(!existsSync(`${root}/index.js`))throw new Error('Run npm run -s build first.');
const built=JSON.parse(readFileSync(`${root}/wrangler.json`,'utf8')) as {compatibility_date:string;compatibility_flags:string[]};
const PORT=Number(process.argv.includes('--port')?process.argv[process.argv.indexOf('--port')+1]:8812),ORIGIN=`http://127.0.0.1:${PORT}`;
const modules:{type:'ESModule';path:string}[]=[];
const walk=(d:string)=>{for(const n of readdirSync(d,{withFileTypes:true})){const f=path.join(d,n.name);if(n.isDirectory())walk(f);else if(/\.m?js$/.test(n.name)&&n.name!=='edge.js')modules.push({type:'ESModule',path:f});}};
walk(root);modules.sort((a,b)=>Number(b.path===`${root}/index.js`)-Number(a.path===`${root}/index.js`));
const migrations=JSON.parse(readFileSync('drizzle/meta/_journal.json','utf8')).entries.flatMap((e:{tag:string})=>readFileSync(`drizzle/${e.tag}.sql`,'utf8').split('--> statement-breakpoint').filter(s=>s.trim()));
const sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms));

const doc=['# Shop','The web app sends orders to the API service.','The API service writes orders to Postgres.','The API service publishes an order event to the queue.','A worker consumes the queue and emails the customer.'].join('\n');
const node=(id:string,label:string,kind:string,evidence:number)=>({id,label,kind,description:`${label}.`,evidence});
const edge=(id:string,source:string,target:string,label:string,kind:string,evidence:number)=>({id,source,target,label,kind,evidence,inferred:false});
const graph=(boundaries:unknown[]=[])=>JSON.stringify({title:'Shop orders',summary:'Orders flow from the web app to storage and a worker.',boundaries,flows:[],notes:[],
 nodes:[node('web','Web app','client',2),node('api','API service','service',2),node('db','Postgres','database',3),node('queue','Queue','queue',4),node('worker','Worker','service',5)],
 edges:[edge('e1','web','api','sends orders','request',2),edge('e2','api','db','writes orders','storage',3),edge('e3','api','queue','order event','event',4),edge('e4','queue','worker','consumed by','event',5)]});
// A region citing no line sends TypeSafe one question; resolveEvidence drops it if TypeSafe cannot answer.
const withRegion=graph([{id:'core',label:'API service',parent:'',nodeIds:['api'],evidence:0}]);
const png=new Uint8Array(33);png.set([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,0,0,0,13,0x49,0x48,0x44,0x52,0,0,0,200,0,0,0,120,8,2,0,0,0]);
const image=`data:image/png;base64,${Buffer.from(png).toString('base64')}`;
const usage={input_tokens:3000,input_tokens_details:{cached_tokens:2000},output_tokens:800};
const luna=(text:string)=>Response.json({status:'completed',usage,output:[{type:'message',content:[{type:'output_text',text}]}]});
const readme=`# Shop\n\n## Architecture\n\n${doc.split('\n').slice(1).join('\n')}\nThe API service also reads prices from a cache, and a scheduler sends a nightly report to the finance team.\nEvery order is written once and read by the reporting job; nothing else touches the database directly.\n`;

type Call={host:string;path:string;auth:string|null};
type Mock=(request:Request,url:URL)=>Response|Promise<Response>;
let mock:Mock=()=>new Response('unexpected host',{status:599});const calls:Call[]=[];const claude=await anthropicMock();
const count=(host:string)=>calls.filter(c=>c.host===host).length;
// Turnstile's siteverify: a token "pass:<action>" is a solved check for that action, anything else a failed one.
const siteverify=async(request:Request)=>{const {response}=await request.json() as {response:string};const [ok,action]=response.split(':');return Response.json(ok==='pass'?{success:true,hostname:'127.0.0.1',action}:{success:false,'error-codes':['invalid-input-response']});};
const outbound=async(request:Request)=>{const url=new URL(request.url);calls.push({host:url.hostname,path:url.pathname,auth:request.headers.get('authorization')});
 if(url.hostname==='challenges.cloudflare.com')return siteverify(request);
 if(url.hostname==='api.anthropic.com')return fetch(claude.baseURL+url.pathname,{method:request.method,headers:request.headers,body:await request.text()});
 return mock(request,url);};

type Worker={db:D1Database;logs:()=>string;dispose:()=>Promise<void>};
async function worker(vars:Record<string,string>={},flags=built.compatibility_flags):Promise<Worker>{
 let logs='';calls.length=0;
 const mf=new Miniflare({modulesRoot:root,modules,compatibilityDate:built.compatibility_date,compatibilityFlags:flags,d1Databases:{DB:'gen-db'},r2Buckets:{BUCKET:'gen-bucket'},
  bindings:{SITE_ORIGIN:ORIGIN,OPENAI_API_KEY:'sk-fake',TURNSTILE_SECRET_KEY:'ts-secret',TURNSTILE_SITE_KEY:'ts-site',RATE_LIMIT_SECRET:'y'.repeat(64),...vars},
  outboundService:outbound,host:'127.0.0.1',port:PORT,handleRuntimeStdio(stdout,stderr){for(const s of [stdout,stderr])s.on('data',(c:Buffer)=>{logs+=c.toString();});}});
 await mf.ready;const db=await mf.getD1Database('DB') as unknown as D1Database;
 for(const sql of migrations)await db.prepare(sql).run();
 return {db,logs:()=>logs,dispose:()=>mf.dispose()};
}
async function wallet(db:D1Database,credits:number,source='test'){
 const w=await createWallet(db);const token=await createSession(db,w.id);
 if(credits)await db.prepare('INSERT INTO grants(payment_id,order_id,wallet_id,credits,expires,source,created_at) VALUES(?,NULL,?,?,253402300799000,?,?)').bind(`${source==='bonus'?'bonus':'g'}:${w.id}`,w.id,credits,source,Date.now()).run();
 return {id:w.id,cookie:`aa-wallet-local=${token}`};
}
const balance=async(db:D1Database,id:string)=>(await db.prepare("SELECT g.credits-(SELECT COUNT(*) FROM jobs j WHERE j.grant_id=g.payment_id AND j.status IN ('reserved','complete')) AS n FROM grants g WHERE g.wallet_id=?").bind(id).first<{n:number}>())?.n;
type Answer={status:number;stream:boolean;body:Record<string,unknown>&{error?:string;code?:string;provider?:string;architecture?:{nodes:unknown[]}}};
/** POSTs as the studio does and reads the answer as readGeneration does: a stream's result event, or plain JSON. */
async function post(url:string,body:Record<string,unknown>,{cookie,token,leaveAfterMs}:{cookie?:string;token?:string;leaveAfterMs?:number}={}):Promise<Answer>{
 const abort=new AbortController();
 const response=await fetch(`${ORIGIN}${url}`,{method:'POST',signal:abort.signal,headers:{Origin:ORIGIN,'Content-Type':'application/json',...cookie?{Cookie:cookie}:{},...token?{'X-Turnstile-Token':token}:{}},body:JSON.stringify(body)});
 if(!response.headers.get('content-type')?.includes('text/event-stream'))return {status:response.status,stream:false,body:await response.json()};
 if(leaveAfterMs!==undefined){await sleep(leaveAfterMs);abort.abort();return {status:response.status,stream:true,body:{}};}
 const text=await response.text(),event=text.split('\n\n').find(e=>e.startsWith('event: result\n'));
 return {status:response.status,stream:true,body:event?JSON.parse(event.slice(event.indexOf('data: ')+6)):{error:'no result event'}};
}
const generate=(cookie:string,body:Record<string,unknown>,options:{token?:string;leaveAfterMs?:number}={})=>post('/api/generate',{requestId:crypto.randomUUID(),...body},{cookie,token:'pass:generate',...options});
const job=(db:D1Database,where='1=1',...binds:unknown[])=>db.prepare(`SELECT status,error,cost_micros,finished_at,request_id FROM jobs WHERE ${where} ORDER BY created_at DESC`).bind(...binds).first<{status:string;error:string|null;cost_micros:number|null;finished_at:number|null;request_id:string}>();
async function settled(db:D1Database,id:string,ms=10000){for(const start=Date.now();Date.now()-start<ms;await sleep(100)){const j=await job(db,'id=?',id);if(j&&j.status!=='reserved')return {...j,afterMs:Date.now()-start};}return {...await job(db,'id=?',id),afterMs:ms};}

const rows:Record<string,unknown>[]=[];
const record=(scenario:string,detail:Record<string,unknown>)=>{rows.push({scenario,...detail});};
const slowLuna=(ms:number):Mock=>async(_r,url)=>{if(url.hostname==='api.openai.com'){await sleep(ms);return luna(graph());}return new Response('unexpected host',{status:599});};
const fastLuna:Mock=(_r,url)=>url.hostname==='api.openai.com'?luna(graph()):new Response('unexpected host',{status:599});
try{
 // --- STU-1 / STU-2: a visitor who leaves, and their retry -----------------------------------------------------
 for(const [name,flags] of [['visitor leaves mid-draw (flags as built)',built.compatibility_flags],['visitor leaves mid-draw (waitUntil alone, no request signal)',['nodejs_compat']]] as [string,string[]][]){
  const w=await worker({},flags);
  try{
   const me=await wallet(w.db,5),requestId=crypto.randomUUID();mock=slowLuna(12000);
   await generate(me.cookie,{document:doc,requestId},{leaveAfterMs:1500});
   const reserved=await job(w.db,'wallet_id=?',me.id);assert.ok(reserved,'the draw was reserved');
   const id=(await w.db.prepare('SELECT id FROM jobs WHERE wallet_id=?').bind(me.id).first<{id:string}>())!.id,end=await settled(w.db,id);
   assert.equal(end.status,'failed',`${name}: the job is released, not held for the five-minute lease`);assert.equal(end.error,'cancelled');assert.ok(end.finished_at,'and recorded');
   // The runtime notices a disconnect at the next write: the request signal at the first heartbeat, the stream's cancel at the second.
   assert.ok(end.afterMs<(flags.includes('enable_request_signal')?3500:5500),`${name}: released ${end.afterMs} ms after the visitor left`);assert.equal(await balance(w.db,me.id),5,'the credit is back');
   assert.match(w.logs(),/generation_failed[\s\S]*reason: 'cancelled'/,'a structured log line says why');
   // The studio retries with the same request ID: it draws again, charged once, and the dropped attempt is kept.
   mock=fastLuna;const retry=await generate(me.cookie,{document:doc,requestId});
   assert.equal(retry.body.error,undefined,String(retry.body.error));assert.equal(retry.body.provider,'luna-typesafe');assert.equal(await balance(w.db,me.id),4);
   assert.equal((await w.db.prepare("SELECT COUNT(*) AS n FROM jobs WHERE wallet_id=? AND request_id LIKE ?").bind(me.id,`${requestId}%`).first<{n:number}>())!.n,2);
   record(name,{status:retry.status,releasedAfterMs:end.afterMs,error:end.error,retry:'drawn',balance:await balance(w.db,me.id)});
  }finally{await w.dispose();}
 }
 // --- STU-2: one request still drawing, then replayed; refusals that say which case they are ----------------------
 {const w=await worker();
  try{
   const me=await wallet(w.db,5),requestId=crypto.randomUUID();mock=slowLuna(4000);
   const first=generate(me.cookie,{document:doc,requestId});await sleep(1000);
   const again=await generate(me.cookie,{document:doc,requestId});assert.equal(again.status,409);assert.equal(again.body.code,'in_progress');assert.match(again.body.error!,/still drawing from your earlier attempt/);
   const done=await first;assert.equal(done.body.error,undefined);
   const replay=await generate(me.cookie,{document:doc,requestId});assert.equal(replay.stream,false,'a finished request is replayed, not drawn');assert.equal(replay.body.provider,'luna-typesafe');assert.equal(await balance(w.db,me.id),4,'charged once');
   record('same request while it draws, then after',{inProgress:again.status,code:again.body.code,replay:replay.status,balance:4});
   const broke=await wallet(w.db,0),none=await generate(broke.cookie,{document:doc});assert.equal(none.status,402);assert.equal(none.body.code,'no_credit');
   record('no credit',{status:none.status,code:none.body.code});
   const long=await generate(me.cookie,{document:doc+'\n'+'x'.repeat(90000)});assert.equal(long.status,400);assert.match(long.body.error!,/This document is 90,\d{3} characters, and AI drawing reads up to 80,000/);
   record('document over 80,000 characters',{status:long.status,error:long.body.error});
  }finally{await w.dispose();}}
 // --- STU-3 / SEC-3 / OPS-3: the daily limit is per pool; a draw the visitor left keeps its place, an outage does not ---
 {const w=await worker({GENERATION_DAILY_CAP_FREE:'3'});
  try{
   const pool=async()=>(await w.db.prepare("SELECT COALESCE(SUM(count),0) AS n FROM limits WHERE key LIKE 'load:free:%'").first<{n:number}>())!.n;
   // Two draws abandoned 1.5 s in: the credit comes back each time, but the call was made, so each keeps its place.
   const leaver=await wallet(w.db,1,'bonus');mock=slowLuna(12000);
   for(let i=0;i<2;i++){await generate(leaver.cookie,{document:doc},{leaveAfterMs:1500});const id=(await w.db.prepare("SELECT id FROM jobs WHERE wallet_id=? ORDER BY created_at DESC").bind(leaver.id).first<{id:string}>())!.id;assert.equal((await settled(w.db,id)).error,'cancelled');}
   assert.equal(await balance(w.db,leaver.id),1,'the credit is back');assert.equal(await pool(),2,'two abandoned draws count toward the free pool');
   // Two refused by the provider before any answer billed nothing, so they hand their places back.
   mock=(_r,url)=>url.hostname==='api.openai.com'?Response.json({error:{code:'insufficient_quota',message:'You exceeded your current quota.'}},{status:429}):new Response('unexpected host',{status:599});
   for(let i=0;i<2;i++)assert.equal((await generate(leaver.cookie,{document:doc})).body.code,'provider_account');
   assert.equal(await pool(),2,'outages take no place');
   mock=fastLuna;const free=await wallet(w.db,2,'bonus'),ok=await generate(free.cookie,{document:doc});assert.equal(ok.body.error,undefined,String(ok.body.error));
   const full=await generate(free.cookie,{document:doc});assert.equal(full.status,503);assert.equal(full.body.code,'daily_limit');assert.match(full.body.error!,/Free AI drawing has reached its safety limit/);
   assert.match(w.logs(),/generation_cap_reached[\s\S]*pool: 'free'/);
   const paying=await wallet(w.db,25,'subscription'),paid=await generate(paying.cookie,{document:doc});assert.equal(paid.body.error,undefined,'a paying customer still draws');
   record('daily limit per pool (free cap 3): abandoned draws count, outages do not',{abandoned:2,outages:2,drawn:1,free:full.status,code:full.body.code,paid:paid.status});
  }finally{await w.dispose();}}
 // --- STU-15 / SEC-7: Turnstile on free drawing ------------------------------------------------------------------------
 {const w=await worker();
  try{
   mock=fastLuna;const me=await wallet(w.db,3,'bonus');
   const bare=await generate(me.cookie,{document:doc},{token:''});assert.equal(bare.status,403);assert.equal(bare.body.code,'challenge_required');assert.equal(await balance(w.db,me.id),3,'nothing reserved');
   const wrong=await generate(me.cookie,{document:doc},{token:'pass:github'});assert.equal(wrong.status,403,'a token for another action does not count');
   const solved=await generate(me.cookie,{document:doc});assert.equal(solved.body.error,undefined);
   const later=await generate(me.cookie,{document:doc},{token:''});assert.equal(later.body.error,undefined,'a passed check is remembered for the wallet');
   assert.equal(count('challenges.cloudflare.com'),2);
   record('Turnstile on free drawing',{noToken:bare.status,wrongAction:wrong.status,solved:solved.status,remembered:later.status});
  }finally{await w.dispose();}
  const off=await worker({TURNSTILE_SECRET_KEY:''});try{const me=await wallet(off.db,1);const r=await generate(me.cookie,{document:doc},{token:''});assert.equal(r.status,503,'without the secret generation stays off, as before');}finally{await off.dispose();}
  // HUMAN_CHECK=off stops asking while the key stays set, for a studio that cannot show the widget.
  const unasked=await worker({HUMAN_CHECK:'off'});try{mock=fastLuna;const me=await wallet(unasked.db,1,'bonus');const r=await generate(me.cookie,{document:doc},{token:''});assert.equal(r.body.error,undefined,String(r.body.error));assert.equal(count('challenges.cloudflare.com'),0);
   record('HUMAN_CHECK=off',{status:r.status,siteverifyCalls:0});}finally{await unasked.dispose();}}
 // --- STU-10 / STU-14 / STU-16: failures reported as what they are -----------------------------------------------------
 {const w=await worker({TYPESAFE_API_KEY:'ts-key'});
  try{
   const me=await wallet(w.db,5);
   mock=(_r,url)=>url.hostname==='api.openai.com'?luna('NO DIAGRAM FOUND'):new Response('unexpected host',{status:599});
   const picture=await generate(me.cookie,{image});assert.equal(picture.body.code,'unusable');assert.match(picture.body.error!,/does not look like an architecture diagram.*Your credit has been released/);
   const pj=await job(w.db,'wallet_id=?',me.id);assert.equal(pj?.error,'invalid');assert.ok(Number(pj?.cost_micros)>0,'what reading the picture billed is recorded');assert.equal(await balance(w.db,me.id),5);
   record('a picture that is not a diagram',{code:picture.body.code,error:picture.body.error,costMicros:pj?.cost_micros});
   let typesafe=0;mock=async(_r,url)=>{if(url.hostname==='api.openai.com')return luna(withRegion);if(url.hostname==='api.typesafe.ai'){typesafe++;return new Response('{"error":"down"}',{status:500});}return new Response('unexpected host',{status:599});};
   const down=await generate(me.cookie,{document:doc});assert.equal(down.body.error,undefined,String(down.body.error));assert.equal(down.body.provider,'luna-typesafe');
   assert.equal(count('api.openai.com'),2,'one extraction (plus the picture above), not repeated because TypeSafe failed');assert.equal(typesafe,2,'one bounded retry, then skipped');
   assert.match(w.logs(),/verification_skipped/);
   const next=await generate(me.cookie,{document:doc});assert.equal(next.body.error,undefined);assert.equal(typesafe,2,'skipped for a minute after a failure');
   record('TypeSafe returns 500',{provider:down.body.provider,lunaCalls:1,typesafeCalls:typesafe,nextSkipsTypesafe:true});
  }finally{await w.dispose();}}
 {const w=await worker({TYPESAFE_API_KEY:'ts-key'});
  try{
   const me=await wallet(w.db,5);mock=async(_r,url)=>{if(url.hostname==='api.openai.com')return luna(withRegion);if(url.hostname==='api.typesafe.ai'){await sleep(40000);return Response.json({});}return new Response('unexpected host',{status:599});};
   const started=Date.now(),hung=await generate(me.cookie,{document:doc}),ms=Date.now()-started;
   assert.equal(hung.body.error,undefined,String(hung.body.error));assert.ok(ms<25000,`answered in ${ms} ms despite TypeSafe hanging`);assert.equal(count('api.openai.com'),1);
   record('TypeSafe hangs',{ms,provider:hung.body.provider,lunaCalls:count('api.openai.com')});
  }finally{await w.dispose();}}
 {const w=await worker();
  try{
   const me=await wallet(w.db,5);mock=(_r,url)=>url.hostname==='api.openai.com'?Response.json({error:{code:'insufficient_quota',message:'You exceeded your current quota.'}},{status:429}):new Response('unexpected host',{status:599});
   const r=await generate(me.cookie,{document:doc});assert.equal(r.body.code,'provider_account');assert.match(r.body.error!,/AI drawing is paused/);
   assert.match(w.logs(),/provider_account[\s\S]*provider: 'openai'[\s\S]*reason: 'billing'/,'the owner can alert on it');assert.equal(count('api.openai.com'),1,'not retried');
   assert.equal((await job(w.db,'wallet_id=?',me.id))?.error,'unavailable');assert.equal(await balance(w.db,me.id),5);
   record('OpenAI out of credit',{code:r.body.code,error:r.body.error});
  }finally{await w.dispose();}}
 {const w=await worker({MODEL_PROVIDER:'claude',CLAUDE_MODEL:'claude-haiku-5-5',ANTHROPIC_API_KEY:'sk-ant-test'});
  try{
   const me=await wallet(w.db,5);mock=fastLuna;claude.play([{status:400,type:'invalid_request_error',message:'Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits.'}]);
   const r=await generate(me.cookie,{document:doc});assert.equal(r.body.error,undefined,String(r.body.error));assert.equal(r.body.provider,'luna-typesafe','the Luna fallback answers');
   assert.match(w.logs(),/provider_account[\s\S]*provider: 'anthropic'[\s\S]*reason: 'billing'/,'and the owner can alert on Claude running out of credit');
   record('Claude out of credit, Luna answers',{provider:r.body.provider,fallbackUsed:r.body.fallbackUsed});
  }finally{await w.dispose();}}
 // --- STU-6 / STU-11 / OPS-8 / PQ-9: GitHub import --------------------------------------------------------------------
 const tree=Response.json({sha:'abc123',tree:[{path:'README.md',type:'blob',size:readme.length}]});
 const github=(api:(request:Request,url:URL)=>Response):Mock=>(request,url)=>url.hostname==='api.github.com'?api(request,url):url.hostname==='raw.githubusercontent.com'?(url.pathname.endsWith('/README.md')?new Response(readme):new Response('404: Not Found',{status:404})):new Response('unexpected host',{status:599});
 const importing=(url:string,token='pass:github')=>post('/api/github',{url},{token});
 {const w=await worker();
  try{
   mock=github(()=>tree.clone());
   const bare=await importing('github.com/octocat/Hello-World','');assert.equal(bare.status,403);assert.equal(bare.body.code,'challenge_required');
   // The first import solves the check; the rest ride on it for this address.
   for(const [i,form] of ['github.com/octocat/Hello-World','octocat/Hello-World','https://www.github.com/octocat/Hello-World.git/','http://github.com/octocat/Hello-World','git@github.com:octocat/Hello-World.git'].entries()){
    const r=await importing(form,i?'':'pass:github');assert.equal(r.status,200,`${form}: ${r.body.error}`);assert.match(String(r.body.document),/API service/);
   }
   assert.ok(calls.filter(c=>c.host==='api.github.com').every(c=>c.auth===null),'no token configured, none sent');
   const other=await importing('gitlab.com/octocat/Hello-World');assert.equal(other.status,400);assert.match(other.body.error!,/github\.com/);
   const missing=await importing('https://github.com/octocat/Hello-World/blob/main/docs/nope.md');assert.equal(missing.status,404);assert.match(missing.body.error!,/not found on GitHub/);
   record('GitHub URL forms (scheme-less, shorthand, www, .git, http, ssh)',{challengeFirst:bare.status,forms:5,other:other.status,missingFile:missing.status});
  }finally{await w.dispose();}}
 {const w=await worker({GITHUB_TOKEN:'ghp_example'});
  try{
   let seen:string|null='';mock=github(request=>{seen=request.headers.get('authorization');return seen==='Bearer ghp_example'?tree.clone():Response.json({message:'Bad credentials'},{status:401});});
   const r=await importing('github.com/octocat/Hello-World');assert.equal(r.status,200);assert.equal(seen,'Bearer ghp_example');
   assert.ok(calls.filter(c=>c.host==='raw.githubusercontent.com').every(c=>c.auth===null),'the token goes to api.github.com only');
   mock=github(request=>request.headers.get('authorization')?Response.json({message:'Bad credentials'},{status:401}):tree.clone());
   const revoked=await importing('github.com/octocat/Hello-World');assert.equal(revoked.status,200,'a rejected token is skipped, not fatal');assert.match(w.logs(),/github_token_rejected/);
   // A renamed repository answers with its new address; a token already rejected is not sent there again.
   mock=github((request,url)=>request.headers.get('authorization')?Response.json({message:'Bad credentials'},{status:401}):url.pathname.startsWith('/repos/octocat/Old/')?new Response(null,{status:301,headers:{location:'https://api.github.com/repositories/1/git/trees/HEAD?recursive=1'}}):tree.clone());
   const renamed=await importing('github.com/octocat/Old');assert.equal(renamed.status,200,`a renamed repository imports after a rejected token: ${renamed.body.error}`);
   const reset=Math.floor(Date.now()/1000)+600;
   mock=github(()=>new Response('{"message":"API rate limit exceeded"}',{status:403,headers:{'x-ratelimit-remaining':'0','x-ratelimit-reset':String(reset)}}));
   const limited=await importing('github.com/octocat/Hello-World');assert.equal(limited.status,429);assert.match(limited.body.error!,/used up for about 10 minutes/);assert.match(w.logs(),/github_rate_limited/);
   mock=github(()=>new Response('{}',{status:429,headers:{'retry-after':'60'}}));
   const secondary=await importing('github.com/octocat/Hello-World');assert.equal(secondary.status,429);assert.match(secondary.body.error!,/about 1 minute\b/);
   mock=github(()=>Response.json({message:'Not Found'},{status:404}));
   const gone=await importing('github.com/octocat/Nope');assert.equal(gone.status,404);assert.match(gone.body.error!,/Repository not found/);
   mock=github(()=>Response.json({message:'Repository access blocked'},{status:403}));
   const blocked=await importing('github.com/octocat/Blocked');assert.equal(blocked.status,403);assert.match(blocked.body.error!,/refused access/);
   record('GitHub token, rate limits and refusals',{token:'api only',revoked:revoked.status,renamedAfterRejected:renamed.status,rateLimit:limited.status,secondary:secondary.status,notFound:gone.status,forbidden:blocked.status});
  }finally{await w.dispose();}}
}finally{claude.close();for(const row of rows)console.log(JSON.stringify(row));}
console.log(`PASS: ${rows.length} generation reliability scenarios end to end on the built Worker (a visitor leaving mid-draw, with and without the request signal; the retry after it; the same request while it draws and after; no credit; an over-long document; the daily limit per pool, counting abandoned draws and not outages; Turnstile on free drawing, and its off switch; an unreadable picture; TypeSafe down and hanging; OpenAI out of credit; Claude out of credit with Luna answering; GitHub URL forms, token (not resent to a renamed repository once rejected), rate limits and refusals).`);
