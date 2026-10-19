import assert from 'node:assert/strict';
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {deflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {anthropicMock,isLessonDraft,lessonScenes,type Scene,type Body,type Usage} from './anthropic-mock.ts';
import {boot,person,credits,jobs,api,draw,hook,dodoMock,dodoVars,luna,lunaJson,lunaSse,lunaUsage,isLunaDraft,sleep,DAY,PRODUCTS,doc,ir,withRegion,image,imageIr,seenOnImage,invalidIr,
 type Boot,type Claude,type Worker,type Drawn,type Person,type DodoMock,type LunaBody} from './switch-worker.ts';
import {LESSON_COPY} from '../lib/architecture/lesson-prompt.ts';
import {LUNA_PRICING} from '../lib/architecture/luna.ts';
import {estimateTokens} from '../lib/architecture/budget.ts';
import {addMonths} from '../lib/commerce/ledger.ts';
import {project,parseProject,type Project} from '../lib/studio/project.ts';
import {expectedShare,adoptPlayer,playerSource} from '../lib/studio/share-page.ts';
import {KIT_SHAPE_NAMES} from '../lib/shapes/registry.ts';
import {canonicalJson,csIdOf} from '../lib/shapes/id.ts';
import {ShapeError} from '../lib/shapes/types.ts';
import {kitArt} from '../lib/architecture/kit-art.ts';
import {nodeIcon,type IconId} from '../lib/architecture/icon-catalog.ts';
import {isSoftwareIcon} from '../lib/architecture/software.ts';
import {repOf} from '../lib/ir/explain.ts';
import {publishBody} from './lib/share-fixture.ts';
import {sample} from '../lib/architecture/sample.ts';
import {edgeRoutes} from '../lib/architecture/render.ts';

/** The build plan's switch matrix (every switch and kill switch with each of its values and what it must do), the
 *  extra rows of the Phase 0 gate and Phase 1 exit criterion 5, end to end on the BUILT Worker (scripts/switch-worker.ts:
 *  dist/server on the local Workers runtime, a fresh Worker per check with its own bindings, D1 with every migration, and
 *  an injected clock where a check needs another month). Models, payments, Turnstile, GitHub, Google and Resend are local
 *  mocks; nothing leaves the machine.
 *  A value passes only when its assertion ran against the Worker. Rows for features that do not exist yet are
 *  not-applicable, with the reason; a value that needs the browser comes from the browser pass
 *  (scripts/check-switches-browser.mjs, in Chromium unless ENGINE=webkit or firefox), run after the API checks unless
 *  --no-browser; its values are named for the engine, and the pass must report that it ran that engine. Writes the
 *  table as JSON, and exits 1 on a failure or on any value that did not run (outside --only), so a partial run never reads as a pass.
 *  The gate is the Chromium run. A WebKit or Firefox run is evidence for that engine only: its Chromium row is not run,
 *  so it exits 1 by design (CI's browser-matrix.yml runs check:switches:browser per engine instead).
 *    npm run -s build && npm run -s check:switches [-- --jobs 3 --port 8831 --only <regex> --no-browser --out <dir> --shots <dir>] */
const arg=(name:string,fallback:string)=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:fallback;
const PORT=Number(arg('--port','8831')),JOBS=Math.max(1,Math.min(8,Number(arg('--jobs','3')))),ONLY=new RegExp(arg('--only','.'),'i'),OUT=arg('--out','.wrangler/check-switches');
// The browser pass's engine, as scripts/check-switches-browser.mjs takes it: the rows it feeds are named for it.
const ENGINE=(process.env.ENGINE||'chromium').trim().toLowerCase(),ENGINE_NAMES:Record<string,string>={chromium:'Chromium',webkit:'WebKit',firefox:'Firefox'},ENGINE_NAME=ENGINE_NAMES[ENGINE];
if(!ENGINE_NAME)throw new Error(`ENGINE=${ENGINE} is not chromium, webkit or firefox.`);
const BROWSER_ROW=`Browser pass (${ENGINE_NAME})`;
const A='api.anthropic.com',O='api.openai.com',T='api.typesafe.ai',S='challenges.cloudflare.com';
const on={MODEL_PROVIDER:'claude',CLAUDE_MODEL:'claude-haiku-5-5',ANTHROPIC_API_KEY:'sk-ant-matrix-key'};

// --- the runner --------------------------------------------------------------------------------------------------
type Result='pass'|'fail'|'not-applicable'|'not-run'|'waived';
type Lane={port:number;claude:Claude;worker?:Worker;odd:string[];boot:(vars?:Record<string,string>,o?:Omit<Boot,'port'|'claude'|'vars'>&{port?:number})=>Promise<Worker>;play:(s:Scene[])=>void;bodies:()=>Body[];usage:()=>Usage[]};
type Check={row:string;value:string;run:(l:Lane)=>Promise<string>;result?:Result;evidence?:string;ms?:number};
const checks:Check[]=[],links:{row:string;value:string;from:string;fromValue:RegExp}[]=[],absent:{row:string;values:string;reason:string}[]=[];
const check=(row:string,value:string,run:Check['run'])=>{checks.push({row,value,run});};
/** A value whose assertion lives in another row's check (or the browser pass), reported with that check's result. */
const same=(row:string,value:string,from:string,fromValue:RegExp)=>{links.push({row,value,from,fromValue});};
const notApplicable=(row:string,values:string,reason:string)=>{absent.push({row,values,reason});};
const order:string[]=[];const row=(name:string)=>{order.push(name);return name;};

// --- assertions ----------------------------------------------------------------------------------------------------
const ok=(d:Drawn,provider:string,fallback=false)=>{assert.equal(d.result.error,undefined,`${d.status} ${d.result.code??''} ${d.result.error??''}`);assert.equal(d.result.provider,provider,`provider ${d.result.provider}, expected ${provider}`);assert.equal(d.result.fallbackUsed,fallback,`fallbackUsed ${d.result.fallbackUsed}`);};
const refused=(d:Drawn,status:number,code:string)=>{assert.equal(d.result.code,code,`${d.status} ${d.result.code} ${d.result.error}`);assert.equal(d.status,status);};
const calls=(w:Worker)=>`Anthropic ${w.count(A)}, Luna ${w.count(O)}`;
/** The Worker's log once `re` shows in it: stdout reaches us a moment after the answer does, later on a busy machine. */
const logs=async(w:Worker,re:RegExp)=>{for(let i=0;i<50&&!re.test(w.logs());i++)await sleep(100);return w.logs();};
const fell=async(w:Worker)=>(await logs(w,/fell back to/)).match(/fell back to [\w-]+ \{"reason":"(\w+)"/)?.[1];
// List prices per million tokens, from the Claude API reference (claude-api skill, models and migration notes).
const LIST:Record<string,{input:number;output:number;read:number;'5m':number;'1h':number}>={'claude-haiku-5-5':{input:.10,output:.50,read:.01,'5m':.125,'1h':.20},'claude-sonnet-5-5':{input:2,output:10,read:.20,'5m':2.5,'1h':4}};
const listCost=(model:string,u:Usage)=>{const p=LIST[model];return (u.input_tokens*p.input+u.cache_read_input_tokens*p.read+u.cache_creation.ephemeral_5m_input_tokens*p['5m']+u.cache_creation.ephemeral_1h_input_tokens*p['1h']+u.output_tokens*p.output)/1e6;};
const lunaCost=(u:{input_tokens:number;input_tokens_details?:{cached_tokens?:number};output_tokens:number})=>{const cached=u.input_tokens_details?.cached_tokens??0;return ((u.input_tokens-cached)*LUNA_PRICING.input+cached*LUNA_PRICING.cached+u.output_tokens*LUNA_PRICING.output)/LUNA_PRICING.per;};
const near=(actual:number,expected:number,share:number,what:string)=>assert.ok(Math.abs(actual-expected)<=expected*share,`${what}: recorded ${actual} micros, usage math ${Math.round(expected)} micros (off by ${(Math.abs(actual-expected)/expected*100).toFixed(1)}%, allowed ${share*100}%)`);
const month=(t:number)=>{const d=new Date(t);return `${d.getUTCFullYear()}${String(d.getUTCMonth()+1).padStart(2,'0')}`;};
const grants=async(w:Worker,wallet:string)=>(await w.db.prepare('SELECT payment_id,credits,expires,source,created_at FROM grants WHERE wallet_id=? ORDER BY created_at').bind(wallet).all<{payment_id:string;credits:number;expires:number;source:string;created_at:number}>()).results;
const me=(w:Worker,who?:{cookie:string})=>api(w,'/api/me',{cookie:who?.cookie});
const seedJobs=(w:Worker,wallet:string,n:number,at:number,extra='')=>w.db.batch(Array.from({length:n},()=>w.db.prepare(`INSERT INTO jobs(id,wallet_id,grant_id,request_id,status,created_at${extra?',rescue_micros,cost_micros':''}) VALUES(?,?,NULL,?,'complete',?${extra?`,${extra},${extra}`:''})`).bind(crypto.randomUUID(),wallet,`seed:${crypto.randomUUID()}`,at)));
const sinceMidnight=(w:Worker)=>Math.max(Math.floor(w.now()/DAY)*DAY+1000,w.now()-60000);
const slow=(ms:number)=>async(body:LunaBody)=>{await sleep(ms);return luna(body);};

// =================================================================================================================
const R1=row('MODEL_PROVIDER');
check(R1,'unset (default): Luna only',async l=>{const w=await l.boot();const p=await person(w);const d=await draw(w,p,{document:doc});ok(d,'luna-typesafe');assert.equal(w.count(A),0);const [j]=await jobs(w,p.wallet);assert.equal(j.provider,'luna');return `${d.result.provider}; ${calls(w)}; job provider ${j.provider}`;});
check(R1,'luna with Claude configured: 0 Anthropic calls',async l=>{const w=await l.boot({...on,MODEL_PROVIDER:'luna'});const p=await person(w);l.play([{text:ir}]);const d=await draw(w,p,{document:doc});ok(d,'luna-typesafe');assert.equal(w.count(A),0);return `${d.result.provider}; ${calls(w)}`;});
check(R1,'claude: 1 Anthropic call, 0 Luna, same studio stream as Luna compact',async l=>{
 let w=await l.boot(on);let p=await person(w);l.play([{text:ir}]);const d=await draw(w,p,{document:doc});ok(d,'claude-compact');assert.equal(w.count(A),1);assert.equal(w.count(O),0);const claude=calls(w);
 w=await l.boot({EXTRACTOR:'compact'});p=await person(w);const e=await draw(w,p,{document:doc});ok(e,'luna-compact');
 assert.deepEqual(d.builds,e.builds,'the build events Claude streams are the ones Luna compact streams');assert.deepEqual(d.result.architecture.nodes.map((n:{id:string})=>n.id),e.result.architecture.nodes.map((n:{id:string})=>n.id));
 return `${claude}; ${d.builds.length} build events identical to luna-compact (${d.builds.map(b=>b.type).join(',')})`;});

const R2=row('CLAUDE_MODEL');
check(R2,'claude-haiku-5-5: thinking disabled at effort low',async l=>{const w=await l.boot(on);const p=await person(w);l.play([{text:ir}]);const d=await draw(w,p,{document:doc});ok(d,'claude-compact');const [b]=l.bodies();
 assert.equal(b.model,'claude-haiku-5-5');assert.deepEqual([b.thinking,b.output_config],[{type:'disabled'},{effort:'low'}]);assert.equal(d.result.usage.model,'claude-haiku-5-5-compact');return `body thinking ${JSON.stringify(b.thinking)}, effort low; ${calls(w)}`;});
check(R2,'claude-sonnet-5-5: between_tools at effort low, never disabled (Latte)',async l=>{const w=await l.boot({...on,CLAUDE_MODEL:'claude-sonnet-5-5'});const p=await person(w,{tier:'latte',account:true});l.play([{text:ir}]);const d=await draw(w,p,{document:doc});ok(d,'claude-compact');const [b]=l.bodies();
 assert.deepEqual([b.thinking,b.output_config],[{type:'between_tools'},{effort:'low'}]);assert.equal(d.result.usage.model,'claude-sonnet-5-5-compact');return `body thinking ${JSON.stringify(b.thinking)}, effort ${b.output_config?.effort}; the mock's 400 for disabled was not hit`;});
check(R2,'claude-sonnet-5-5 on Espresso: Haiku leads text and pictures, Sonnet is never called',async l=>{const w=await l.boot({...on,CLAUDE_MODEL:'claude-sonnet-5-5'});const p=await person(w,{account:true});l.play([{text:ir}]);const d=await draw(w,p,{document:doc});ok(d,'claude-compact');const [b]=l.bodies();
 assert.equal(b.model,'claude-haiku-5-5');assert.deepEqual(b.thinking,{type:'disabled'});assert.ok(l.bodies().every(x=>x.model!=='claude-sonnet-5-5'));
 // A picture: its reading as well as the extraction after it.
 l.play([{text:seenOnImage},{text:imageIr}]);const i=await draw(w,p,{image});ok(i,'claude-compact');const models=l.bodies().map(x=>x.model);assert.equal(i.result.vision.model,'claude-haiku-5-5');assert.deepEqual(models,['claude-haiku-5-5','claude-haiku-5-5'],`picture models ${models.join(', ')}`);
 return `text: body model ${b.model}; picture: vision ${i.result.vision.model}, models ${models.join(' → ')}; ${calls(w)}`;});
check(R2,'unset: Luna only, logged',async l=>{const w=await l.boot({...on,CLAUDE_MODEL:''});const p=await person(w);const d=await draw(w,p,{document:doc});ok(d,'luna-typesafe');assert.equal(w.count(A),0);assert.match(await logs(w,/MODEL_PROVIDER=claude ignored: CLAUDE_MODEL is not set/),/MODEL_PROVIDER=claude ignored: CLAUDE_MODEL is not set/);return `${calls(w)}; logged "CLAUDE_MODEL is not set"`;});
check(R2,'unpriced (claude-haiku-4-5): Luna only, logged',async l=>{const w=await l.boot({...on,CLAUDE_MODEL:'claude-haiku-4-5'});const p=await person(w);const d=await draw(w,p,{document:doc});ok(d,'luna-typesafe');assert.equal(w.count(A),0);assert.match(await logs(w,/is not one of/),/is not one of/);return `${calls(w)}; logged "is not one of"`;});
// Recommendation §11 lists unknown apart from unpriced: an id that names no model at all.
check(R2,'unknown (claude-nonsense-9): Luna only, logged',async l=>{const w=await l.boot({...on,CLAUDE_MODEL:'claude-nonsense-9'});const p=await person(w);const d=await draw(w,p,{document:doc});ok(d,'luna-typesafe');assert.equal(w.count(A),0);assert.match(await logs(w,/"claude-nonsense-9" is not one of/),/"claude-nonsense-9" is not one of/);return `${calls(w)}; logged "claude-nonsense-9" is not one of`;});
check(R2,'claude-opus-5-5: refused on credited routes',async l=>{const w=await l.boot({...on,CLAUDE_MODEL:'claude-opus-5-5'});const p=await person(w);const d=await draw(w,p,{document:doc});ok(d,'luna-typesafe');assert.equal(w.count(A),0);
 const i=await draw(w,p,{image});assert.equal(i.result.error,undefined);assert.equal(w.count(A),0,'nor for a picture');assert.match(await logs(w,/claude-opus-5-5 never serves a credited generation/),/claude-opus-5-5 never serves a credited generation/);return `text and image: ${calls(w)}; logged "never serves a credited generation"`;});

const R3=row('CLAUDE_ESCALATION_MODEL');
const rescue={...on,CLAUDE_ESCALATION_MODEL:'claude-sonnet-5-5'};
const rescued=async(l:Lane,vars:Record<string,string>,tier:'latte'|'affogato'|undefined,spent=0)=>{const w=await l.boot(vars);const p=await person(w,{tier,account:!!tier});if(spent)await seedJobs(w,p.wallet,1,w.now()-60000,String(spent));
 l.play([{text:invalidIr},{text:ir}]);const d=await draw(w,p,{document:doc});return {w,p,d,models:l.bodies().map(b=>b.model),j:(await jobs(w,p.wallet))[0]};};
check(R3,'unset: Latte repairs on Haiku, no Sonnet',async l=>{const {w,d,models}=await rescued(l,on,'latte');ok(d,'claude-compact');assert.deepEqual(models,['claude-haiku-5-5','claude-haiku-5-5']);return `models ${models.join(' → ')}; ${calls(w)}`;});
for(const tier of ['latte','affogato'] as const)check(R3,`claude-sonnet-5-5: ${tier} gets exactly 1 Sonnet rescue on invalid output`,async l=>{const {w,d,models,j}=await rescued(l,rescue,tier);ok(d,'claude-compact');assert.deepEqual(models,['claude-haiku-5-5','claude-sonnet-5-5']);
 const b=l.bodies()[1];assert.deepEqual([b.thinking,b.output_config],[{type:'between_tools'},{effort:'low'}]);assert.equal((b.system as {cache_control?:unknown}[])[0].cache_control,undefined,'no breakpoint on the rescue');assert.ok(b.max_tokens<=6000);assert.ok(Number(j.rescue_micros)>0);assert.equal(w.count(O),0);
 return `models ${models.join(' → ')}; rescue between_tools at effort low, no cache_control, max_tokens ${b.max_tokens}; rescue_micros ${j.rescue_micros}`;});
check(R3,'claude-sonnet-5-5: Espresso gets 0 Sonnet calls',async l=>{const {w,d,models,j}=await rescued(l,rescue,undefined);ok(d,'claude-compact');assert.deepEqual(models,['claude-haiku-5-5','claude-haiku-5-5']);assert.equal(j.rescue_micros,null);return `models ${models.join(' → ')}; ${calls(w)}`;});
for(const [tier,cap] of [['latte',500000],['affogato',1500000]] as const)check(R3,`claude-sonnet-5-5: ${tier} with the month's rescue cap spent goes to Luna`,async l=>{const {w,d,models}=await rescued(l,rescue,tier,cap);ok(d,'luna-compact',true);assert.deepEqual(models,['claude-haiku-5-5']);assert.equal(await fell(w),'rescue_declined');return `$${cap/1e6} spent this month: models ${models.join(' → ')}, then luna-compact (rescue_declined)`;});
// The one rescue answers invalid too, with the credit's cap and the month's rescue money both able to pay for another Sonnet
// attempt (and the mock ready to answer one): there is none. The EXTRACTOR path takes it, or, invalid as well, the drawing
// fails and its credit comes back.
for(const [tier,end] of [['latte','draws'],['affogato','draws'],['latte','fails']] as const)check(R3,`claude-sonnet-5-5: ${tier}, the rescue answers invalid too: exactly 1 Sonnet call, then ${end==='draws'?'Luna draws':'Luna is invalid too and the credit comes back'}`,async l=>{
 const w=await l.boot(rescue,end==='fails'?{mocks:{luna:b=>luna(b,{graphJson:'{"nodes":[]}'})}}:{});const p=await person(w,{tier,account:true});l.play([{text:invalidIr},{text:invalidIr},{text:invalidIr}]);
 await me(w,p);const before=await credits(w,p.wallet),d=await draw(w,p,{document:doc}),models=l.bodies().map(b=>b.model),[j]=await jobs(w,p.wallet);
 assert.deepEqual(models,['claude-haiku-5-5','claude-sonnet-5-5'],`models ${models.join(' → ')}`);assert.equal(models.filter(m=>m==='claude-sonnet-5-5').length,1,'Sonnet calls');
 assert.ok(Number(j.rescue_micros)>0,'the rescue billed');assert.ok(80000-Number(j.cost_micros)>Number(j.rescue_micros)+12000,`spent ${j.cost_micros} of the 80000 µ$ cap: no room for a second Sonnet attempt, so this proves nothing`);
 assert.ok(w.count(O)>=1,'Luna answered');assert.equal(await fell(w),'invalid');assert.equal(Number(j.primary_micros??0)+Number(j.rescue_micros??0)+Number(j.fallback_micros??0),Number(j.cost_micros),'stages add up');
 if(end==='draws'){ok(d,'luna-typesafe',true);assert.equal(w.count(O),1,'Luna answered once');assert.deepEqual([j.status,j.model],['complete','gpt-6-luna']);assert.equal(before-await credits(w,p.wallet),1,'charged one credit');}
 else{assert.equal(d.result.code,'invalid',`${d.status} ${d.result.code} ${d.result.error}`);assert.deepEqual([j.status,j.error],['failed','invalid']);assert.equal(await credits(w,p.wallet),before,'the credit came back');}
 return `models ${models.join(' → ')} (1 Sonnet call, ${80000-Number(j.cost_micros)} µ$ of the cap still unspent), then Luna ${w.count(O)}: ${end==='draws'?`drawn by ${d.result.provider}, one credit`:`result invalid ("${d.result.error}"), job failed, credits ${before} → ${await credits(w,p.wallet)}`}; rescue_micros ${j.rescue_micros}`;});
// The month's rescue money must cover the rescue's worst case, its prompt and every token it may write, or it does not run:
// it is never trimmed to fit. A reference drawing with the month untouched shows that worst case from the rescue's own body.
const worstRescue=(b:Body)=>{const input=estimateTokens(...(b.system as {text:string}[]).map(s=>s.text),...b.messages[0].content.map(c=>c.text??''));return {input,micros:input*LIST['claude-sonnet-5-5'].input+b.max_tokens*LIST['claude-sonnet-5-5'].output};};
for(const [tier,cap] of [['latte',500000],['affogato',1500000]] as const){
 check(R3,`claude-sonnet-5-5: ${tier} with $0.03 of the month's rescue cap left, under the rescue's worst case: 0 Sonnet calls, Luna compact`,async l=>{const {w,d,models}=await rescued(l,rescue,tier,cap-30000);
  ok(d,'luna-compact',true);assert.deepEqual(models,['claude-haiku-5-5'],`models ${models.join(' → ')}`);assert.equal(await fell(w),'rescue_declined');
  const ref=await rescued(l,rescue,tier),b=l.bodies()[1];assert.equal(b?.model,'claude-sonnet-5-5','the reference rescue ran');const worst=worstRescue(b);
  assert.ok(worst.micros>30000,`the rescue's worst case is ${worst.micros} µ$, within the $0.03 left, so this proves nothing`);assert.ok(30000-worst.input*LIST['claude-sonnet-5-5'].input>=1200*LIST['claude-sonnet-5-5'].output,'$0.03 would not even pay for a 1,200-token rescue, so this proves nothing');ok(ref.d,'claude-compact');
  return `$0.03 left: models ${models.join(' → ')}, then luna-compact (rescue_declined); the rescue's worst case is ${worst.micros} µ$ (about ${worst.input} prompt tokens, max_tokens ${b.max_tokens}), and trimmed to fit it would have run at ${Math.floor((30000-worst.input*LIST['claude-sonnet-5-5'].input)/LIST['claude-sonnet-5-5'].output)} tokens`;});
 check(R3,`claude-sonnet-5-5: ${tier} with $0.08 of the month's rescue cap left, over the rescue's worst case: exactly 1 Sonnet call, untrimmed`,async l=>{const {w,d,models,j}=await rescued(l,rescue,tier,cap-80000);
  ok(d,'claude-compact');assert.deepEqual(models,['claude-haiku-5-5','claude-sonnet-5-5'],`models ${models.join(' → ')}`);const b=l.bodies()[1],worst=worstRescue(b);
  assert.equal(b.max_tokens,6000,'the rescue was trimmed');assert.ok(worst.micros<=80000,`the rescue's worst case is ${worst.micros} µ$, over the $0.08 left`);assert.ok(Number(j.rescue_micros)>0);assert.equal(w.count(O),0);
  return `$0.08 left: models ${models.join(' → ')} at max_tokens ${b.max_tokens}; worst case ${worst.micros} µ$, billed ${j.rescue_micros} µ$`;});
 // The boundary: 1,000 µ$ either side of the worst case read from a reference rescue, so a pre-flight that leaves out the
 // prompt (about 2,600 µ$ here) or under-counts the output cannot pass.
 for(const [side,delta] of [['short of',-1000],['over',1000]] as const)check(R3,`claude-sonnet-5-5: ${tier} with the month's rescue money 1,000 µ$ ${side} the rescue's worst case: ${delta<0?'declined':'exactly 1 Sonnet call'}`,async l=>{
  const ref=await rescued(l,rescue,tier),rb=l.bodies()[1];assert.equal(rb?.model,'claude-sonnet-5-5','the reference rescue ran');ok(ref.d,'claude-compact');const worst=worstRescue(rb),left=worst.micros+delta;
  const {w,d,models}=await rescued(l,rescue,tier,cap-left);
  if(delta<0){ok(d,'luna-compact',true);assert.deepEqual(models,['claude-haiku-5-5'],`models ${models.join(' → ')} with ${left} µ$ left against a worst case of ${worst.micros} µ$`);assert.equal(await fell(w),'rescue_declined');}
  else{ok(d,'claude-compact');assert.deepEqual(models,['claude-haiku-5-5','claude-sonnet-5-5'],`models ${models.join(' → ')} with ${left} µ$ left against a worst case of ${worst.micros} µ$`);assert.equal(l.bodies()[1].max_tokens,6000,'the rescue was trimmed');}
  return `${left} µ$ left, worst case ${worst.micros} µ$ (prompt about ${worst.input} tokens): models ${models.join(' → ')}`;});}
// CLAUDE_ESCALATION_MODEL names only the rescue model. Opus (priced, for offline work only) and an id that names no model are
// logged and ignored: a paid plan repairs on Haiku, then Luna takes it, and Opus serves no text or picture.
for(const v of ['claude-opus-5-5','claude-sonnet-latest'])check(R3,`${v}: no rescue, logged; Latte repairs on Haiku and Opus never serves a credited generation`,async l=>{
 const w=await l.boot({...on,CLAUDE_ESCALATION_MODEL:v});const p=await person(w,{tier:'latte',account:true,credits:9}),seen:string[][]=[];
 l.play([{text:invalidIr},{text:ir}]);const fixed=await draw(w,p,{document:doc});ok(fixed,'claude-compact');seen.push(l.bodies().map(b=>b.model));
 l.play([{text:invalidIr},{text:invalidIr},{text:invalidIr}]);const both=await draw(w,p,{document:doc});ok(both,'luna-typesafe',true);seen.push(l.bodies().map(b=>b.model));
 l.play([{text:seenOnImage},{text:invalidIr},{text:imageIr}]);const picture=await draw(w,p,{image});ok(picture,'claude-compact');seen.push(l.bodies().map(b=>b.model));
 assert.deepEqual(seen,[['claude-haiku-5-5','claude-haiku-5-5'],['claude-haiku-5-5','claude-haiku-5-5'],['claude-haiku-5-5','claude-haiku-5-5','claude-haiku-5-5']],`models ${seen.map(s=>s.join(' → ')).join('; ')}`);
 const js=await jobs(w,p.wallet);assert.deepEqual(js.map(j=>[j.rescue_micros,j.model]),[[null,'claude-haiku-5-5'],[null,'gpt-6-luna'],[null,'claude-haiku-5-5']],'no job recorded a rescue or Opus');
 const said=new RegExp(`CLAUDE_ESCALATION_MODEL "${v}" is not claude-sonnet-5-5: no rescue`);assert.match(await logs(w,said),said);
 return `text repaired on Haiku (${seen[0].join(' → ')}); repair invalid → ${both.result.provider} (${seen[1].join(' → ')}); picture ${seen[2].join(' → ')}; 0 Opus or Sonnet calls, no rescue_micros; logged "${v} is not claude-sonnet-5-5: no rescue"`;});

/** The settings the owner flips on a live Worker without a release: the kill switches, the sales pause, the daily safety
 *  limits and the Turnstile switch. deploy.mjs writes the config's `vars` with keep_vars unset, so `wrangler deploy`
 *  replaces every plain variable on the Worker and one added in the dashboard silently reverts on the next deploy; a
 *  Worker secret is kept. So the runbooks must set each with `npx wrangler secret put NAME --name <worker>`, never call one
 *  a plain (or Worker, or dashboard) variable except to warn what a deploy does to it, and use the name the Worker reads. */
const RUNTIME=['GENERATIONS_PAUSED','FORCE_LUNA','CHECKOUT_ENABLED','GENERATION_DAILY_CAP_FREE','GENERATION_DAILY_CAP_PAID','HUMAN_CHECK'];
const RUNBOOKS=['docs/ops/environments.md','docs/guardrails-and-checkout.md'];
function runbook(file:string,text:string){const problems:string[]=[],named=new Set<string>();
 // One unit is a heading, a table row, a bullet with its continuation lines, or a paragraph; one that names a switch is read sentence by sentence.
 const units=text.split('\n').reduce<{line:number;text:string}[]>((all,raw,i)=>{const line=raw.trim();
  if(!line)all.push({line:i+1,text:''});else if(/^(#|\||[-*] |\d+\. )/.test(line)||!all.length||/^(|#.*|\|.*)$/.test(all.at(-1)!.text))all.push({line:i+1,text:line});else all.at(-1)!.text+=` ${line}`;return all;},[]);
 for(const u of units){const names=RUNTIME.filter(n=>new RegExp(`\\b${n}\\b`).test(u.text));names.forEach(n=>named.add(n));
  if(names.length)for(const sentence of u.text.split(/(?<=[.;])\s+(?=[A-Z`(*])/))if(/\bplain\b[^.;]*\bvar(iable)?s?\b|\bWorker var(iable)?s?\b|\bdashboard var(iable)?s?\b|\bthe var\b|`vars`/i.test(sentence)&&!/\breplac(e|es|ed|ing)\b|\bwiped\b|\breverts?\b|\bturns? (itself )?off\b|\breopen/i.test(sentence))
   problems.push(`${file}:${u.line}: ${names.join(', ')} told to be a plain variable, which the next deploy replaces: "${sentence.slice(0,160)}"`);}
 for(const n of named)if(!new RegExp(`npx wrangler secret put ${n} --name `).test(text))problems.push(`${file}: ${n} is named but never set with \`npx wrangler secret put ${n} --name <worker>\``);
 if(/\bSALES_OPEN\b/.test(text))problems.push(`${file}: names SALES_OPEN; the Worker reads CHECKOUT_ENABLED`);
 return problems;}

const R4=row('FORCE_LUNA (kill switch)');
check(R4,'unset: Claude answers (control)',async l=>{const w=await l.boot(on);const p=await person(w);l.play([{text:ir}]);const d=await draw(w,p,{document:doc});ok(d,'claude-compact');assert.equal(w.count(A),1);return calls(w);});
for(const v of ['true','1','yes'])check(R4,`${v}: 0 Anthropic calls on every route`,async l=>{
 const w=await l.boot({...on,FORCE_LUNA:v,CLAUDE_ESCALATION_MODEL:'claude-sonnet-5-5'});const p=await person(w,{credits:9,tier:'latte',account:true});l.play([{text:ir}]);
 const text=await draw(w,p,{document:doc}),picture=await draw(w,p,{image}),github=await api(w,'/api/github',{body:{url:'github.com/octocat/Hello-World'},token:'pass:github'}),repo=await draw(w,p,{document:github.body.document});
 ok(text,'luna-typesafe');ok(picture,'luna-typesafe');assert.equal(picture.result.vision.model,'gpt-6-luna');assert.equal(repo.result.error,undefined);assert.match(repo.result.provider,/^luna-/);
 const other=[await me(w,p),await api(w,'/api/generate/result',{body:{requestId:crypto.randomUUID()},cookie:p.cookie})];
 assert.equal(w.count(A),0);assert.match(await logs(w,/ignored: FORCE_LUNA is set/),/ignored: FORCE_LUNA is set/);return `text (${text.result.provider}), image (vision ${picture.result.vision.model}), README import + draw (${repo.result.provider}), /api/me, /api/generate/result (${other.map(r=>r.status).join(',')}): ${calls(w)}`;});
// The kill switches and the sales pause: each is a Worker secret, which a deploy keeps.
check(R4,'survives a redeploy (config: deploy.mjs never writes it)',async()=>{const run=spawnSync(process.execPath,['scripts/deploy.mjs','production','--dry-run','--no-build'],{encoding:'utf8',env:clean()});
 const staged=JSON.parse(readFileSync('dist/server/wrangler.production.json','utf8')) as {vars:Record<string,string>;keep_vars?:boolean};rmSync('dist/server/wrangler.production.json',{force:true});
 const kept=RUNTIME;for(const k of kept)assert.ok(!(k in staged.vars),`${k} is written by deploy`);
 for(const f of ['config/production.json','config/staging.json']){const c=JSON.parse(readFileSync(f,'utf8'));for(const k of kept)assert.ok(!(k in c.vars)&&!(k in (c.secrets??{})),`${f} names ${k}`);}
 return `deploy dry run (exit ${run.status}) writes ${Object.keys(staged.vars).length} vars, none of them ${kept.join(', ')}; keep_vars ${staged.keep_vars??'unset'}, so only a Worker secret survives (a dashboard plain var is replaced by wrangler deploy): an owner step`;});
check(R4,'the runbook sets every runtime switch with wrangler secret put, never as a plain variable',async()=>{const problems=RUNBOOKS.flatMap(f=>runbook(f,readFileSync(f,'utf8')));assert.deepEqual(problems,[],problems.join('\n'));
 return `${RUNBOOKS.join(', ')}: ${RUNTIME.join(', ')} each set with \`npx wrangler secret put NAME --name <worker>\` where named, none told to be a plain variable; no SALES_OPEN`;});

const R5=row('CLAUDE_CACHE_TTL');
const ttl=async(l:Lane,vars:Record<string,string>,model='claude-haiku-5-5',tier?:'latte')=>{const w=await l.boot(vars);const p=await person(w,{tier,account:!!tier});l.play([{text:ir}]);const first=await draw(w,p,{document:doc});const [b1]=l.bodies(),[u1]=l.usage();
 l.play([{text:ir}]);const second=await draw(w,p,{document:doc});const [u2]=l.usage(),js=await jobs(w,p.wallet);ok(first,'claude-compact');ok(second,'claude-compact');
 return {w,b1,u1,u2,first,second,costs:[js[1].cost_micros,js[0].cost_micros].map(Number),expected:[listCost(model,u1),listCost(model,u2)].map(x=>x*1e6)};};
check(R5,'1h (unset): breakpoint ttl 1h, write at 2x, a repeat reads the cache',async l=>{const r=await ttl(l,on);assert.deepEqual((r.b1.system as {cache_control?:unknown}[])[0].cache_control,{type:'ephemeral',ttl:'1h'});
 assert.ok(r.u1.cache_creation.ephemeral_1h_input_tokens>0);assert.ok(r.second.result.usage.cachedTokens>0);r.costs.forEach((c,i)=>near(c,r.expected[i],.01,i?'read':'write'));return `wrote ${r.u1.cache_creation.ephemeral_1h_input_tokens} (1h), read ${r.u2.cache_read_input_tokens}; cost_micros ${r.costs.join(', ')} vs list ${r.expected.map(Math.round).join(', ')}`;});
check(R5,'5m: breakpoint ttl 5m, write at 1.25x, a repeat reads the cache',async l=>{const r=await ttl(l,{...on,CLAUDE_CACHE_TTL:'5m'});assert.deepEqual((r.b1.system as {cache_control?:unknown}[])[0].cache_control,{type:'ephemeral',ttl:'5m'});
 assert.ok(r.u1.cache_creation.ephemeral_5m_input_tokens>0);assert.ok(r.second.result.usage.cachedTokens>0);r.costs.forEach((c,i)=>near(c,r.expected[i],.01,i?'read':'write'));return `wrote ${r.u1.cache_creation.ephemeral_5m_input_tokens} (5m), read ${r.u2.cache_read_input_tokens}; cost_micros ${r.costs.join(', ')} vs list ${r.expected.map(Math.round).join(', ')}`;});
check(R5,'off: no breakpoint, nothing cached',async l=>{const r=await ttl(l,{...on,CLAUDE_CACHE_TTL:'off'});assert.equal((r.b1.system as {cache_control?:unknown}[])[0].cache_control,undefined);assert.equal(r.second.result.usage.cachedTokens,0);r.costs.forEach((c,i)=>near(c,r.expected[i],.01,'uncached'));return `no cache_control; cachedTokens 0; cost_micros ${r.costs.join(', ')}`;});
check(R5,'unknown value: logged, 1h used',async l=>{const w=await l.boot({...on,CLAUDE_CACHE_TTL:'2h'});const p=await person(w);l.play([{text:ir}]);ok(await draw(w,p,{document:doc}),'claude-compact');assert.deepEqual((l.bodies()[0].system as {cache_control?:unknown}[])[0].cache_control,{type:'ephemeral',ttl:'1h'});assert.match(await logs(w,/CLAUDE_CACHE_TTL "2h" is not 1h, 5m or off/),/CLAUDE_CACHE_TTL "2h" is not 1h, 5m or off/);return 'logged; breakpoint ttl 1h';});
check(R5,'no breakpoint on vision or the rescue',async l=>{const w=await l.boot(rescue);const p=await person(w,{tier:'latte',account:true});l.play([{text:seenOnImage},{text:invalidIr},{text:ir}]);ok(await draw(w,p,{image}),'claude-compact');
 const [v,,r]=l.bodies(),system=(b:Body)=>Array.isArray(b.system)?b.system:[];assert.ok(Array.isArray(v.messages[0].content)&&v.messages[0].content.some(c=>c.type==='image'));assert.ok(system(v).every(s=>!s.cache_control),'vision');assert.equal(r.model,'claude-sonnet-5-5');assert.ok(system(r).every(s=>!s.cache_control),'rescue');
 return `vision body: no cache_control; rescue (${r.model}) body: no cache_control`;});
check(R5,'Sonnet lead (Latte): a cache read is priced at list',async l=>{const r=await ttl(l,{...on,CLAUDE_MODEL:'claude-sonnet-5-5'},'claude-sonnet-5-5','latte');assert.ok(r.u2.cache_read_input_tokens>0);near(r.costs[0],r.expected[0],.01,'Sonnet write');near(r.costs[1],r.expected[1],.01,`Sonnet repeat reading ${r.u2.cache_read_input_tokens} cached tokens (list $0.20/MTok)`);return `cost_micros ${r.costs.join(', ')} vs list ${r.expected.map(Math.round).join(', ')}`;});

const R6=row('CLAUDE_VISION');
check(R6,'on (default): Claude reads the picture',async l=>{const w=await l.boot(on);const p=await person(w);l.play([{text:seenOnImage},{text:imageIr}]);const d=await draw(w,p,{image});ok(d,'claude-compact');assert.equal(d.result.vision.model,'claude-haiku-5-5');assert.equal(w.count(A),2);assert.equal(w.count(O),0);return `vision ${d.result.vision.model}; ${calls(w)}`;});
check(R6,'off: Luna reads the picture, Claude extracts',async l=>{const w=await l.boot({...on,CLAUDE_VISION:'off'});const p=await person(w);l.play([{text:imageIr}]);const d=await draw(w,p,{image});ok(d,'claude-compact');assert.equal(d.result.vision.model,'gpt-6-luna');assert.equal(w.count(A),1);assert.equal(w.count(O),1);return `vision ${d.result.vision.model}; ${calls(w)}`;});
// A 529 is retried once by the SDK before it counts as a failure.
for(const [name,scenes] of [['529',[{status:529,type:'overloaded_error'},{status:529,type:'overloaded_error'}]],['refusal',[{text:'',stop:'refusal'}]]] as [string,Scene[]][])check(R6,`on, Claude vision fails (${name}): Luna reads it, once`,async l=>{const w=await l.boot(on);const p=await person(w);l.play([...scenes,{text:imageIr}]);const d=await draw(w,p,{image});ok(d,'claude-compact');
 assert.equal(d.result.vision.model,'gpt-6-luna');assert.equal(w.count(O),1,'Luna read it once');assert.match(await logs(w,/vision fell back to luna vision/),/vision fell back to luna vision/);return `vision ${d.result.vision.model}; ${calls(w)}`;});

const R7=row('Claude fault matrix');
const faults:[string,Scene[],string,number][]=[['400',[{status:400,type:'invalid_request_error',message:'mock: messages: bad shape'}],'bad_request',1],['401',[{status:401,type:'authentication_error'}],'auth',1],['402',[{status:402,type:'billing_error'}],'billing',1],
 ['429',[{status:429,type:'rate_limit_error',headers:{'retry-after':'30'}}],'rate_limited',1],['500',[{status:500,type:'api_error'}],'server_error',2],['529',[{status:529,type:'overloaded_error'}],'overloaded',2],
 ['mid-stream error',[{text:ir,midError:'overloaded_error'}],'overloaded',1],['refusal',[{text:'',stop:'refusal'}],'refusal',1],['max_tokens',[{text:ir.slice(0,200),stop:'max_tokens',output:'max'}],'max_tokens',1],
 ['timeout (60 s per call)',[{text:ir,delayMs:61000}],'timeout',1],['invalid output (after the repair)',[{text:invalidIr},{text:invalidIr}],'invalid',2]];
for(const [name,scenes,reason,claudeCalls] of faults)check(R7,name,async l=>{const w=await l.boot(on);const p=await person(w);l.play(scenes);const before=await credits(w,p.wallet),d=await draw(w,p,{document:doc});
 ok(d,'luna-typesafe',true);assert.equal(w.count(O),1,'Luna answered once');assert.equal(w.count(A),claudeCalls,'Claude calls');assert.equal(await fell(w),reason,'reason logged');
 const [j]=await jobs(w,p.wallet);assert.deepEqual([j.status,j.provider,j.model],['complete','claude','gpt-6-luna']);assert.equal(before-await credits(w,p.wallet),1,'charged one credit');
 assert.equal(Number(j.primary_micros??0)+Number(j.rescue_micros??0)+Number(j.fallback_micros??0),Number(j.cost_micros),'stages add up');return `fell back to luna-typesafe {"reason":"${reason}"}; ${calls(w)}; ${d.ms} ms; one credit; job claude → gpt-6-luna`;});
check(R7,'client abort mid-stream: releases the credit, calls nothing more',async l=>{const w=await l.boot(on);const p=await person(w);l.play([{text:ir,delayMs:300}]);const before=await credits(w,p.wallet),d=await draw(w,p,{document:doc},{leave:true});
 assert.ok(d.builds.length>=1);assert.equal(w.count(O),0,'no Luna after the visitor left');assert.equal(w.count(A),1);const [j]=await jobs(w,p.wallet);assert.deepEqual([j.status,j.error],['failed','cancelled']);assert.equal(await credits(w,p.wallet),before,'credit released');
 assert.ok(Number(j.cost_micros)>0,`what the cut stream billed is recorded (cost_micros ${j.cost_micros})`);assert.equal(j.primary_micros,j.cost_micros);
 return `left after ${d.builds.length} build event(s): ${calls(w)}; job failed/cancelled, cost_micros ${j.cost_micros} (what the stream billed); credits ${before} → ${await credits(w,p.wallet)}`;});

const R8=row('ANTHROPIC_API_KEY');
check(R8,'set: Claude answers',async l=>{const w=await l.boot(on);const p=await person(w);l.play([{text:ir}]);ok(await draw(w,p,{document:doc}),'claude-compact');assert.equal(l.bodies().length,1);return calls(w);});
check(R8,'unset: Luna only, logged',async l=>{const w=await l.boot({...on,ANTHROPIC_API_KEY:''});const p=await person(w);ok(await draw(w,p,{document:doc}),'luna-typesafe');assert.equal(w.count(A),0);assert.match(await logs(w,/ANTHROPIC_API_KEY is not set/),/ANTHROPIC_API_KEY is not set/);return calls(w);});
check(R8,'invalid: one 401, then Luna and an alert; the key never logged',async l=>{const key=`sk-ant-invalid-${crypto.randomUUID()}`;const w=await l.boot({...on,ANTHROPIC_API_KEY:key});const p=await person(w);l.play([{status:401,type:'authentication_error',message:'invalid x-api-key'}]);
 ok(await draw(w,p,{document:doc}),'luna-typesafe',true);assert.equal(w.count(A),1);assert.match(await logs(w,/provider_account[\s\S]*provider: 'anthropic'[\s\S]*reason: 'auth'/),/provider_account[\s\S]*provider: 'anthropic'[\s\S]*reason: 'auth'/);assert.ok(!w.logs().includes(key)&&!w.logs().includes(key.slice(-12)),'the key appears in the logs');
 assert.equal(l.bodies().length,1);return `${calls(w)}; provider_account alert (anthropic, auth); key absent from ${w.logs().length} bytes of logs`;});
check(R8,'ANTHROPIC_BASE_URL (gateway): calls go there, not to the API host',async l=>{const w=await l.boot({...on,ANTHROPIC_BASE_URL:l.claude.baseURL});const p=await person(w);l.play([{text:ir}]);ok(await draw(w,p,{document:doc}),'claude-compact');assert.equal(w.count(A),0);assert.equal(l.bodies().length,1);return `the mock at ANTHROPIC_BASE_URL took 1 request; api.anthropic.com 0`;});

const R9=row('OPENAI_API_KEY (Luna)');
check(R9,'set: Luna answers',async l=>{const w=await l.boot();const p=await person(w);ok(await draw(w,p,{document:doc}),'luna-typesafe');return calls(w);});
check(R9,'unset: generation off (also with Claude on)',async l=>{const w=await l.boot({...on,OPENAI_API_KEY:''});const p=await person(w);const before=await credits(w,p.wallet),d=await draw(w,p,{document:doc});assert.equal(d.status,503);assert.equal((await me(w)).body.enabled,false);assert.equal(w.count(A)+w.count(O),0);assert.equal(await credits(w,p.wallet),before);return `POST /api/generate ${d.status} "${d.result.error}"; /api/me enabled false`;});
check(R9,'Luna down: Claude still works',async l=>{const w=await l.boot(on,{mocks:{luna:()=>Response.json({error:{message:'mock down'}},{status:500})}});const p=await person(w);l.play([{text:ir}]);ok(await draw(w,p,{document:doc}),'claude-compact');assert.equal(w.count(O),0);return calls(w);});
check(R9,'both down: 503, credit untouched',async l=>{const w=await l.boot(on,{mocks:{luna:()=>Response.json({error:{message:'mock down'}},{status:500})}});const p=await person(w);l.play([{status:529,type:'overloaded_error'}]);const before=await credits(w,p.wallet),d=await draw(w,p,{document:doc});
 assert.equal(d.result.code,'unavailable',JSON.stringify(d.result));assert.equal(await credits(w,p.wallet),before);const [j]=await jobs(w,p.wallet);assert.equal(j.status,'failed');return `result ${d.result.code} ("${d.result.error}"), ${d.status===503?'HTTP 503':`the route's 503 sent as the stream's result event (HTTP ${d.status}, the stream was already open)`}; ${calls(w)}; credits ${before} → ${await credits(w,p.wallet)}; job ${j.status}/${j.error}`;});

const R10=row('EXTRACTOR, TYPESAFE_API_KEY');
check(R10,'legacy (default): full graph leads, compact backs it',async l=>{const w=await l.boot({},{mocks:{luna:b=>b.stream?lunaSse(ir):lunaJson('{"nodes":[]}')}});const p=await person(w);const d=await draw(w,p,{document:doc});ok(d,'luna-compact',true);return `invalid full graph → ${d.result.provider}; ${calls(w)}`;});
check(R10,'compact: compact leads, full graph backs it',async l=>{const w=await l.boot({EXTRACTOR:'compact'},{mocks:{luna:b=>b.stream?lunaSse(invalidIr):luna(b)}});const p=await person(w);const d=await draw(w,p,{document:doc});ok(d,'luna-typesafe',true);return `invalid compact → ${d.result.provider}; ${calls(w)}`;});
for(const [x,provider] of [['legacy','luna-typesafe'],['compact','luna-compact']])check(R10,`${x} behind Claude: a Claude failure falls back to ${provider}`,async l=>{const w=await l.boot({...on,EXTRACTOR:x});const p=await person(w);l.play([{status:529,type:'overloaded_error'}]);ok(await draw(w,p,{document:doc}),provider,true);return calls(w);});
check(R10,'TypeSafe up: verifies',async l=>{const w=await l.boot({TYPESAFE_API_KEY:'ts-matrix-key'},{mocks:{luna:b=>luna(b,{graphJson:withRegion})}});const p=await person(w);ok(await draw(w,p,{document:doc}),'luna-typesafe');assert.ok(w.count(T)>=1);assert.doesNotMatch(w.logs(),/verification_skipped/);return `TypeSafe ${w.count(T)} call(s); ${calls(w)}`;});
check(R10,'TypeSafe down: reported as skipped, the diagram draws, no second extraction',async l=>{const w=await l.boot({TYPESAFE_API_KEY:'ts-matrix-key'},{mocks:{luna:b=>luna(b,{graphJson:withRegion}),typesafe:()=>new Response('{"error":"down"}',{status:500})}});const p=await person(w);const d=await draw(w,p,{document:doc});ok(d,'luna-typesafe');
 assert.match(await logs(w,/verification_skipped/),/verification_skipped/);assert.equal(w.count(O),1);assert.equal((await jobs(w,p.wallet))[0].status,'complete');return `verification_skipped logged; TypeSafe ${w.count(T)} (one retry); ${calls(w)}; job complete`;});
check(R10,'TypeSafe hanging: answered without it',async l=>{const w=await l.boot({TYPESAFE_API_KEY:'ts-matrix-key'},{mocks:{luna:b=>luna(b,{graphJson:withRegion}),typesafe:async()=>{await sleep(40000);return Response.json({});}}});const p=await person(w);const d=await draw(w,p,{document:doc});ok(d,'luna-typesafe');assert.ok(d.ms<25000,`${d.ms} ms`);assert.equal(w.count(O),1);return `${d.ms} ms with TypeSafe hanging; ${calls(w)}`;});
check(R10,'TypeSafe unset: never called',async l=>{const w=await l.boot({},{mocks:{luna:b=>luna(b,{graphJson:withRegion})}});const p=await person(w);ok(await draw(w,p,{document:doc}),'luna-typesafe');assert.equal(w.count(T),0);return `TypeSafe 0 calls; ${calls(w)}`;});

const R11=row('Budget caps');
// Every model answers at its maximum output: the picture read, an invalid extraction, its repair (or the rescue), then Luna.
const worst=async(l:Lane,vars:Record<string,string>,tier?:'latte'|'affogato',body:Record<string,unknown>={image})=>{const w=await l.boot({...vars,TYPESAFE_API_KEY:'ts-matrix-key'},{mocks:{luna:b=>luna(b,{graphJson:withRegion,usage:{input_tokens:Math.ceil(JSON.stringify(b).length/3),output_tokens:b.max_output_tokens??32000}})}});
 const p=await person(w,{tier,account:!!tier});l.play([...body.image?[{text:seenOnImage,output:'max'} as Scene]:[],{text:invalidIr,output:'max'},{text:invalidIr,output:'max'}]);const d=await draw(w,p,body);const [j]=await jobs(w,p.wallet);return {w,d,j,models:l.bodies().map(b=>`${b.model.replace('claude-','')}:${b.max_tokens}`)};};
for(const [tier,cap] of [[undefined,.05],['latte',.08],['affogato',.08]] as const)check(R11,`${tier??'espresso'}: $${cap} a credit holds for the worst chain at maximum output`,async l=>{const {w,d,j,models}=await worst(l,rescue,tier);
 if(d.result.budget)assert.equal(d.result.budget.capUsd,cap);assert.ok(Number(j.cost_micros)>0);assert.ok(Number(j.cost_micros)<=cap*1e6,`spent ${j.cost_micros} micros against a ${cap*1e6} cap`);
 return `${models.join(' → ')} → Luna ${w.count(O)} (max output): cost_micros ${j.cost_micros} ≤ ${cap*1e6}; job ${j.status}${j.error?`/${j.error}`:''}`;});
// A 60,000-character document: uncapped, the Sonnet rescue at its full 6,000 tokens takes a paid chain past $0.08, so the cap
// must trim it (longer, and the rescue no longer fits at all and goes to Luna). Espresso's chain, Haiku and Luna only, stays
// under $0.05 even uncapped: its 40,000 output tokens run out first.
const longDoc=`${doc}\n${Array.from({length:1200},(_,i)=>`Step ${i}: the API service writes order ${i} to Postgres.`).join('\n')}`.slice(0,60000);
for(const tier of ['latte','affogato'] as const)check(R11,`${tier}: a 60,000-character document, the cap trims the rescue and the chain stays within $0.08`,async l=>{const {w,j,models}=await worst(l,rescue,tier,{document:longDoc});
 const [first,second]=l.usage(),r=l.bodies()[1];assert.equal(r?.model,'claude-sonnet-5-5','the rescue ran');const uncapped=listCost('claude-haiku-5-5',first)+listCost('claude-sonnet-5-5',{...second,output_tokens:6000});
 assert.ok(uncapped>.08,`uncapped the chain would cost only $${uncapped.toFixed(4)}, so this proves nothing`);assert.ok(r.max_tokens<6000,`the rescue asked for ${r.max_tokens} tokens: the cap did not bind`);
 assert.ok(Number(j.cost_micros)>0&&Number(j.cost_micros)<=80000,`spent ${j.cost_micros} micros against an 80000 cap`);
 return `${models.join(' → ')} → Luna ${w.count(O)}: cost_micros ${j.cost_micros} ≤ 80000, where Haiku and an untrimmed rescue alone come to ${Math.round(uncapped*1e6)}; job ${j.status}${j.error?`/${j.error}`:''}`;});
// A Latte picture at maximum output under a $0.04 cap: the reading and the extraction spend about $0.007, so the rescue must be
// trimmed by both of them. Counting only the call before it, the rescue would get the reading's cost back and pass the cap.
check(R11,'GENERATION_BUDGET_USD=0.04, a Latte picture: the rescue is trimmed by what the reading and the extraction spent',async l=>{const {w,j,models}=await worst(l,{...rescue,GENERATION_BUDGET_USD:'0.04'},'latte');
 const [reading]=l.usage(),r=l.bodies()[2],first=listCost('claude-haiku-5-5',reading)*1e6;assert.equal(r?.model,'claude-sonnet-5-5','the rescue ran');assert.ok(r.max_tokens<6000,`the rescue asked for ${r.max_tokens} tokens: the cap did not bind`);
 assert.ok(Number(j.cost_micros)+first>40000,`without the reading's ${Math.round(first)} micros the chain would still be within the cap, so this proves nothing`);assert.ok(Number(j.cost_micros)<=40000,`spent ${j.cost_micros} micros against a 40000 cap`);
 const spent=(await logs(w,/spentUsd/)).match(/spentUsd: ([\d.]+), outputTokens: \d+, calls: (\d+)/);assert.ok(spent,'the budget was logged');assert.deepEqual([Math.round(Number(spent[1])*1e6),Number(spent[2])],[Number(j.cost_micros),3],'the budget counted every attempt');
 return `${models.join(' → ')} → Luna ${w.count(O)}: cost_micros ${j.cost_micros} ≤ 40000 (the reading's ${Math.round(first)} counted: budget spentUsd ${spent[1]} over ${spent[2]} calls); job ${j.status}${j.error?`/${j.error}`:''}`;});
for(const [v,cap] of [['0.02',.02],['1',.05],['abc',.05]] as const)check(R11,`GENERATION_BUDGET_USD=${v}: cap ${cap} (it can only lower the plan's)`,async l=>{const w=await l.boot({...on,GENERATION_BUDGET_USD:v});const p=await person(w);l.play([{text:ir}]);const d=await draw(w,p,{document:doc});ok(d,'claude-compact');assert.equal(d.result.budget.capUsd,cap);return `budget.capUsd ${d.result.budget.capUsd}`;});
check(R11,`GENERATION_BUDGET_USD=0.1 (in range, above every plan's cap): Espresso keeps 0.05, Latte 0.08`,async l=>{const w=await l.boot({...on,GENERATION_BUDGET_USD:'0.1'});const caps:number[]=[];
 for(const tier of [undefined,'latte'] as const){const p=await person(w,{tier,account:true});l.play([{text:ir}]);const d=await draw(w,p,{document:doc});ok(d,'claude-compact');caps.push(d.result.budget.capUsd);}
 assert.deepEqual(caps,[.05,.08],'the effective cap is min(environment, plan)');return `budget.capUsd ${caps.join(' (Espresso), ')} (Latte)`;});

const R12=row('GENERATIONS_PAUSED (kill switch)');
for(const [value,tier,paused] of [['unset',undefined,false],['free',undefined,true],['free','latte',false],['true',undefined,true],['true','latte',true],['TRUE',undefined,true],['1','latte',true],['FREE',undefined,true]] as const)check(R12,`${value} (${tier??'espresso'}): ${paused?'503 paused, no charge':'draws'}`,async l=>{
 const w=await l.boot({...on,...value==='unset'?{}:{GENERATIONS_PAUSED:value}});const p=await person(w,{tier,account:!!tier});l.play([{text:ir}]);const before=await credits(w,p.wallet),d=await draw(w,p,{document:doc});
 if(!paused){ok(d,'claude-compact');return `draws; ${calls(w)}`;}
 refused(d,503,'paused');assert.equal((await jobs(w,p.wallet)).length,0,'nothing reserved');assert.equal(await credits(w,p.wallet),before);assert.equal(w.count(A)+w.count(O)+w.count(S),0);return `503 paused before Turnstile or reservation; credits ${before} → ${await credits(w,p.wallet)}; ${calls(w)}`;});
same(R12,`true: instant imports still draw (${ENGINE_NAME})`,BROWSER_ROW,/instant imports: 9 formats/);
same(R12,'survives a redeploy: deploy.mjs never writes it, and the runbook sets it with npx wrangler secret put','FORCE_LUNA (kill switch)',/survives a redeploy|the runbook sets/);

const R13=row('PAYMENTS_ENABLED, CHECKOUT_ENABLED (SALES_OPEN)');
const sales=async(l:Lane,vars:Record<string,string>,clock=0,persist?:string,fresh=true,mock=dodoMock())=>({w:await l.boot({...dodoVars(mock),...vars},{clock,persist,fresh,mocks:{dodo:mock}}),mock});
// How production pauses sales: plans stay in force (PAYMENTS_ENABLED=true, a config var), checkout closes.
const salesPaused={PAYMENTS_ENABLED:'true',CHECKOUT_ENABLED:'false'},PAUSED='New plans and upgrades are paused for now. Every plan and its credits carry on as usual.';
/** `n`+1 drawings at once on `tier`, with Luna slow enough that they overlap: exactly `n` draw, one is refused busy. */
const atOnce=async(l:Lane,vars:Record<string,string>,tier:'latte'|'affogato'|undefined,n:number)=>{const mock=dodoMock();const w=await l.boot({...dodoVars(mock),...vars},{mocks:{dodo:mock,luna:slow(3000)}});const p=await person(w,{tier,account:!!tier,credits:9});
 const all=await Promise.all(Array.from({length:n+1},(_,i)=>sleep(i*150).then(()=>draw(w,p,{document:doc})))),codes=all.map(d=>d.result.code??'ok');assert.equal(codes.filter(c=>c==='ok').length,n,codes.join(','));assert.equal(codes.filter(c=>c==='busy').length,1);
 assert.equal((await me(w,p)).body.entitlements.parallel,n);return `${n+1} at once: ${codes.join(', ')}`;};
check(R13,'CHECKOUT_ENABLED=true: a new checkout opens',async l=>{const {w,mock}=await sales(l,{CHECKOUT_ENABLED:'true'});const p=await person(w,{account:true});const r=await api(w,'/api/subscribe',{body:{tier:'latte',interval:'month'},cookie:p.cookie});
 assert.equal(r.status,200,JSON.stringify(r.body));assert.match(r.body.url,/^https:\/\/test\.checkout\.dodopayments\.com\//);assert.equal(mock.calls.filter(c=>c.path==='/checkouts').length,1);assert.equal((await me(w,p)).body.checkout,true);return `checkout ${new URL(r.body.url).host}; /api/me checkout true`;});
check(R13,'PAYMENTS_ENABLED=true (older name): sales open',async l=>{const {w}=await sales(l,{PAYMENTS_ENABLED:'true'});const p=await person(w,{account:true});const r=await api(w,'/api/subscribe',{body:{tier:'latte',interval:'month'},cookie:p.cookie});assert.equal(r.status,200);return 'checkout opens';});
check(R13,'off (CHECKOUT_ENABLED and PAYMENTS_ENABLED false; SALES_OPEN set has no effect): no new checkout',async l=>{const {w,mock}=await sales(l,{CHECKOUT_ENABLED:'false',PAYMENTS_ENABLED:'false',SALES_OPEN:'true'});const p=await person(w,{account:true});const r=await api(w,'/api/subscribe',{body:{tier:'latte',interval:'month'},cookie:p.cookie});
 assert.equal(r.status,503);assert.equal(r.body.error,'Plans are not on sale yet.');assert.equal(mock.calls.length,0,'Dodo not called');assert.equal((await me(w,p)).body.checkout,false);return `POST /api/subscribe ${r.status} "${r.body.error}"; Dodo 0 calls; SALES_OPEN is not read (the switch is CHECKOUT_ENABLED)`;});
for(const [name,vars,plans] of [['off',{CHECKOUT_ENABLED:'false',PAYMENTS_ENABLED:'false'},false],['paused (PAYMENTS_ENABLED=true, CHECKOUT_ENABLED=false)',salesPaused,true]] as const)check(R13,`${name}: webhooks, renewals, the portal and the return page keep working`,async l=>{const dir=`${OUT}/state/sales-${name.split(' ')[0]}`;rmSync(dir,{recursive:true,force:true});const mock=dodoMock();
 let {w}=await sales(l,vars,0,dir,true,mock);const p=await person(w,{account:true,credits:0});const t0=w.now(),{sub}=mock.pay({account:p.account!,product:'pdt_lm',at:t0});
 const h=await hook(w,'subscription.active',{subscription_id:sub});assert.equal(h.status,200,JSON.stringify(h.body));let m=(await me(w,p)).body;assert.deepEqual([m.plan,m.balance,m.checkout,m.plans],['latte',40,false,plans]);
 const portal=await api(w,'/api/billing',{body:{},cookie:p.cookie});assert.equal(portal.status,200);assert.match(portal.body.url,/^https:\/\//);
 const sync=await api(w,'/api/billing/sync',{body:{subscription_id:sub},cookie:p.cookie});assert.deepEqual([sync.status,sync.body.plan],[200,'latte']);
 const clock=addMonths(t0,1)+DAY-t0;({w}=await sales(l,vars,clock,dir,false,mock));const pay=mock.renew(sub,w.now());const r=await hook(w,'payment.succeeded',{subscription_id:sub,payment_id:pay});assert.equal(r.status,200);
 m=(await me(w,p)).body;assert.equal(m.plan,'latte');assert.equal(m.balance,80,'the renewed month was granted, with last month carried');return `webhook ${h.status}; plan latte (checkout false, plans ${plans}); portal ${portal.status}; return-page sync ${sync.status}; renewal webhook ${r.status} a month on: balance ${m.balance}`;});
check(R13,'CHECKOUT_ENABLED=false with PAYMENTS_ENABLED=true: no checkout, every plan stays in force',async l=>{const {w,mock}=await sales(l,salesPaused);const e=await person(w,{account:true}),t=await person(w,{tier:'latte'});
 const r=await api(w,'/api/subscribe',{body:{tier:'latte',interval:'month'},cookie:e.cookie});assert.equal(r.status,503);assert.equal(r.body.error,PAUSED,'a tab opened before the pause is told it is paused');assert.equal(mock.calls.filter(c=>c.path==='/checkouts').length,0);
 const [me1,me2]=[(await me(w,e)).body,(await me(w,t)).body];assert.deepEqual([me1.plans,me1.checkout,me1.entitlements.edit,me2.plans,me2.checkout,me2.plan],[true,false,false,true,false,'latte']);
 const free=await draw(w,e,{document:doc},{token:''});refused(free,403,'challenge_required');const paid=await draw(w,t,{document:doc},{token:''});ok(paid,'luna-typesafe');
 return `subscribe ${r.status}; Espresso plans ${me1.plans}, checkout ${me1.checkout}, edit ${me1.entitlements.edit}; Espresso without a token ${free.status}, Latte without one ${paid.status} (${paid.result.provider})`;});
// A secret saved blank is still the Worker's CHECKOUT_ENABLED: it pauses, and never falls back to production's PAYMENTS_ENABLED=true.
check(R13,'CHECKOUT_ENABLED blank with PAYMENTS_ENABLED=true: paused, not sold under the older name',async l=>{const {w,mock}=await sales(l,{PAYMENTS_ENABLED:'true',CHECKOUT_ENABLED:''});const e=await person(w,{account:true}),t=await person(w,{tier:'latte'});
 const r=await api(w,'/api/subscribe',{body:{tier:'latte',interval:'month'},cookie:e.cookie}),up=await api(w,'/api/subscribe',{body:{tier:'affogato',interval:'month',confirm:true},cookie:t.cookie});
 assert.deepEqual([r.status,r.body.error,up.status,up.body.error],[503,PAUSED,503,PAUSED]);assert.equal(mock.calls.length,0,'Dodo not called');
 const [me1,me2]=[(await me(w,e)).body,(await me(w,t)).body];assert.deepEqual([me1.plans,me1.checkout,me2.plans,me2.checkout,me2.plan],[true,false,true,false,'latte']);
 return `new checkout ${r.status}, Latte to Affogato ${up.status} "${r.body.error}"; Dodo ${mock.calls.length} calls; /api/me plans ${me1.plans}, checkout ${me1.checkout}`;});
for(const [tier,n] of [[undefined,1],['latte',3]] as const)check(R13,`paused (PAYMENTS_ENABLED=true, CHECKOUT_ENABLED=false): ${tier??'espresso'} still draws ${n} at once, the next is refused`,l=>atOnce(l,salesPaused,tier,n));
same(R13,'the pause survives a redeploy (deploy.mjs never writes CHECKOUT_ENABLED; the runbook sets it with npx wrangler secret put, and names no SALES_OPEN)','FORCE_LUNA (kill switch)',/survives a redeploy|the runbook sets/);
same(R13,`paused: Espresso keeps the edit prompt and one tab, Latte edits, the account dialog says plans carry on (${ENGINE_NAME})`,BROWSER_ROW,/sales paused/);
check(R13,'PAYMENTS off: the studio is fully open (5 tabs)',async l=>{const w=await l.boot({},{mocks:{luna:slow(3000)}});const p=await person(w,{credits:9});const all=await Promise.all(Array.from({length:6},(_,i)=>sleep(i*150).then(()=>draw(w,p,{document:doc}))));
 const codes=all.map(d=>d.result.code??'ok');assert.equal(codes.filter(c=>c==='ok').length,5,codes.join(','));assert.equal(codes.filter(c=>c==='busy').length,1);assert.equal((await me(w,p)).body.checkout,false);return `6 at once on Espresso with sales off: ${codes.join(', ')}`;});

const R14=row('Dodo environment and products');
const cfg=(f:string)=>JSON.parse(readFileSync(f,'utf8')) as {vars:Record<string,string>};
check(R14,'config: production is live_mode',async()=>{assert.equal(cfg('config/production.json').vars.DODO_PAYMENTS_ENVIRONMENT,'live_mode');return 'config/production.json DODO_PAYMENTS_ENVIRONMENT=live_mode';});
check(R14,'config: staging is test_mode',async()=>{const v=cfg('config/staging.json').vars;assert.equal(v.DODO_PAYMENTS_ENVIRONMENT,'test_mode',`config/staging.json DODO_PAYMENTS_ENVIRONMENT=${v.DODO_PAYMENTS_ENVIRONMENT} (PAYMENTS_ENABLED=${v.PAYMENTS_ENABLED})`);return 'test_mode';});
check(R14,'config: no product id shared by production and staging',async()=>{const ids=(v:Record<string,string>)=>Object.entries(v).filter(([k])=>k.startsWith('DODO_PRODUCT_')).flatMap(([,x])=>x.split(',').map(s=>s.trim()));const prod=new Set(ids(cfg('config/production.json').vars)),shared=ids(cfg('config/staging.json').vars).filter(x=>prod.has(x));
 assert.deepEqual(shared,[],`${shared.length} of staging's product ids are production's live ids: ${shared.join(', ')}`);return 'none shared';});
for(const mode of ['test_mode','live_mode'])check(R14,`${mode}: the Worker calls ${mode==='live_mode'?'live':'test'}.dodopayments.com`,async l=>{const mock=dodoMock();const w=await l.boot({...dodoVars(mock),DODO_PAYMENTS_ENVIRONMENT:mode,CHECKOUT_ENABLED:'true'},{mocks:{dodo:mock}});const p=await person(w,{account:true});
 const r=await api(w,'/api/subscribe',{body:{tier:'latte',interval:'month'},cookie:p.cookie});assert.equal(r.status,200,JSON.stringify(r.body));assert.deepEqual([...new Set(mock.calls.map(c=>c.host))],[mode==='live_mode'?'live.dodopayments.com':'test.dodopayments.com']);return `Dodo host ${mock.calls[0].host}; checkout ${new URL(r.body.url).host}`;});
check(R14,'one id: checkout sells it',async l=>{const mock=dodoMock();const w=await l.boot({...dodoVars(mock),CHECKOUT_ENABLED:'true'},{mocks:{dodo:mock}});const p=await person(w,{account:true});await api(w,'/api/subscribe',{body:{tier:'affogato',interval:'year'},cookie:p.cookie});
 assert.equal((mock.calls[0].body as {product_cart:{product_id:string}[]}).product_cart[0].product_id,'pdt_ay');return 'product_cart pdt_ay';});
check(R14,'comma list: the first id sells, a founding id keeps its tier',async l=>{const mock=dodoMock();const w=await l.boot({...dodoVars(mock,{...PRODUCTS,DODO_PRODUCT_LATTE_MONTHLY:'pdt_lm, pdt_lm_founding'}),CHECKOUT_ENABLED:'true'},{mocks:{dodo:mock}});const p=await person(w,{account:true});
 await api(w,'/api/subscribe',{body:{tier:'latte',interval:'month'},cookie:p.cookie});assert.equal((mock.calls[0].body as {product_cart:{product_id:string}[]}).product_cart[0].product_id,'pdt_lm');
 const q=await person(w,{account:true,credits:0}),{sub}=mock.pay({account:q.account!,product:'pdt_lm_founding'});assert.equal((await hook(w,'subscription.active',{subscription_id:sub})).status,200);const m=(await me(w,q)).body;assert.deepEqual([m.plan,m.interval],['latte','month']);return `checkout pdt_lm; a pdt_lm_founding subscription is ${m.plan} ${m.interval}`;});
check(R14,'a product missing: sales stay closed',async l=>{const mock=dodoMock();const w=await l.boot({...dodoVars(mock,{...PRODUCTS,DODO_PRODUCT_AFFOGATO_ANNUAL:''}),CHECKOUT_ENABLED:'true'},{mocks:{dodo:mock}});const p=await person(w,{account:true});const r=await api(w,'/api/subscribe',{body:{tier:'latte',interval:'month'},cookie:p.cookie});
 assert.equal(r.status,503);assert.equal((await me(w,p)).body.checkout,false);assert.equal(mock.calls.length,0);return `/api/subscribe ${r.status}; checkout false`;});

const R15=row('Dodo lifecycle');
/** A Latte (or other) subscriber made the way production makes one: checkout, payment, then Dodo's webhook. */
const subscribed=async(w:Worker,mock:DodoMock,product='pdt_lm',p?:Person)=>{p??=await person(w,{account:true,credits:0});const r=await api(w,'/api/subscribe',{body:{tier:/^pdt_a/.test(product)?'affogato':'latte',interval:/y$/.test(product)?'year':'month'},cookie:p.cookie});assert.equal(r.status,200,JSON.stringify(r.body));
 const session=[...mock.checkouts.keys()].at(-1)!,paid=mock.pay({account:p.account!,product,session,at:w.now()});const h=await hook(w,'subscription.active',{subscription_id:paid.sub});assert.equal(h.status,200,JSON.stringify(h.body));
 // Back on the site from checkout: the return page reads the plan.
 assert.equal((await api(w,'/api/billing/sync',{body:{subscription_id:paid.sub},cookie:p.cookie})).status,200);await me(w,p);return {p,...paid};};
const life=async(l:Lane,name:string)=>{const dir=`${OUT}/state/${name}`;rmSync(dir,{recursive:true,force:true});const mock=dodoMock(),vars={...dodoVars(mock),CHECKOUT_ENABLED:'true'};
 const at=async(clock:number,fresh=false)=>l.boot(vars,{clock,persist:dir,fresh,mocks:{dodo:mock}});return {mock,at,first:await at(0,true)};};
const subRows=async(w:Worker,account:string)=>(await w.db.prepare('SELECT id,tier,status,paid_until FROM subscriptions WHERE account_id=?').bind(account).all<{id:string;tier:string;status:string;paid_until:number}>()).results;
check(R15,'purchase: checkout, payment, webhook',async l=>{const {first:w,mock}=await life(l,'purchase');const {p,sub}=await subscribed(w,mock);const m=(await me(w,p)).body;assert.deepEqual([m.plan,m.balance],['latte',40]);return `${sub}: plan ${m.plan}, ${m.balance} credits`;});
check(R15,'renewal: the next month is granted',async l=>{const {first,mock,at}=await life(l,'renewal');let w=first;const {p,sub}=await subscribed(w,mock),t0=w.now();w=await at(addMonths(t0,1)+DAY-t0);const pay=mock.renew(sub,w.now());
 const r=await hook(w,'payment.succeeded',{subscription_id:sub,payment_id:pay});assert.equal(r.status,200);const [s]=await subRows(w,p.account!);assert.ok(s.paid_until>w.now(),'paid_until moved on');const m=(await me(w,p)).body;assert.deepEqual([m.plan,m.balance],['latte',80]);
 assert.ok((await grants(w,p.wallet)).some(g=>g.payment_id===`sub:${sub}:1:latte`));return `a month on: webhook ${r.status}, paid until ${new Date(s.paid_until).toISOString().slice(0,10)}, grant sub:…:1:latte, balance ${m.balance}`;});
check(R15,'on_hold: a failed renewal grants nothing, Billing stays',async l=>{const {first,mock,at}=await life(l,'onhold');let w=first;const {p,sub}=await subscribed(w,mock),t0=w.now();w=await at(addMonths(t0,1)+DAY-t0);
 // The grace day: the renewal date has passed, nothing was collected, Dodo still says active, and the customer opens the site before on_hold arrives.
 const unpaid=async()=>(await grants(w,p.wallet)).filter(g=>g.payment_id.startsWith(`sub:${sub}:1:`)).map(g=>g.payment_id.replace(sub,'<sub>')),grace=(await me(w,p)).body;assert.deepEqual([await unpaid(),grace.balance],[[],40],'the grace day issued the unpaid month');
 mock.set(sub,{status:'on_hold'});const r=await hook(w,'subscription.on_hold',{subscription_id:sub});assert.equal(r.status,200);const m=(await me(w,p)).body;assert.deepEqual(await unpaid(),[],'no grant for the unpaid month');
 assert.deepEqual([m.paymentIssue,m.billing],['on_hold',true]);const portal=await api(w,'/api/billing',{body:{},cookie:p.cookie});assert.equal(portal.status,200);return `grace day (read before on_hold): balance ${grace.balance}, no month-2 grant; after on_hold: plan ${m.plan}, paymentIssue ${m.paymentIssue}, no month-2 grant, balance ${m.balance} (last month's carried); portal ${portal.status}`;});
check(R15,'cancel: the plan runs to the end of the period, then Espresso',async l=>{const {first,mock,at}=await life(l,'cancel');let w=first;const {p,sub}=await subscribed(w,mock),t0=w.now();mock.set(sub,{status:'cancelled'});assert.equal((await hook(w,'subscription.cancelled',{subscription_id:sub})).status,200);
 let m=(await me(w,p)).body;assert.equal(m.plan,'latte');w=await at(addMonths(t0,1)+DAY-t0);m=(await me(w,p)).body;assert.equal(m.plan,'espresso');assert.equal(m.balance,3+40,'last month carried, plus this month free');return `after the webhook: latte; a month on: ${m.plan} with ${m.balance} credits`;});
check(R15,'refund (full): downgrades without a lock',async l=>{const {first:w,mock}=await life(l,'refund');const {p,payment}=await subscribed(w,mock);await draw(w,p,{document:doc},{token:''});mock.payments.get(payment)!.refund_status='full';
 const r=await hook(w,'refund.succeeded',{payment_id:payment});assert.equal(r.status,200,JSON.stringify(r.body));assert.equal(r.body.revoked,true);const m=(await me(w,p)).body;assert.deepEqual([m.plan,m.held],['espresso',false]);
 const d=await draw(w,p,{document:doc});ok(d,'luna-typesafe');const portal=await api(w,'/api/billing',{body:{},cookie:p.cookie});assert.equal(portal.status,200);return `revoked; plan ${m.plan}, held ${m.held}, balance ${m.balance} (free monthly); draws (${d.result.provider}); portal ${portal.status}`;});
check(R15,'refund (partial): changes nothing',async l=>{const {first:w,mock}=await life(l,'partial');const {p,payment}=await subscribed(w,mock);mock.payments.get(payment)!.refund_status='partial';const r=await hook(w,'refund.succeeded',{payment_id:payment});
 assert.equal(r.body.refunded,'partial');const m=(await me(w,p)).body;assert.deepEqual([m.plan,m.balance],['latte',40]);return `plan ${m.plan}, ${m.balance} credits`;});
check(R15,'dispute: opened holds spending, won releases it, lost ends the period',async l=>{const {first:w,mock}=await life(l,'dispute');const {p,payment}=await subscribed(w,mock);mock.payments.get(payment)!.disputes=[{dispute_status:'dispute_opened'}];
 assert.equal((await hook(w,'dispute.opened',{payment_id:payment})).body.held,true);let m=(await me(w,p)).body;assert.equal(m.held,true);const held=await draw(w,p,{document:doc});assert.equal(held.status,403);
 mock.payments.get(payment)!.disputes=[{dispute_status:'dispute_won'}];assert.equal((await hook(w,'dispute.won',{payment_id:payment})).body.released,true);m=(await me(w,p)).body;assert.deepEqual([m.held,m.plan],[false,'latte']);ok(await draw(w,p,{document:doc}),'luna-typesafe');
 mock.payments.get(payment)!.disputes=[{dispute_status:'dispute_lost'}];const lost=await hook(w,'dispute.lost',{payment_id:payment});assert.equal(lost.body.revoked,true);m=(await me(w,p)).body;assert.deepEqual([m.held,m.plan],[false,'espresso']);
 return `opened: held, POST /api/generate ${held.status}; won: released, draws; lost: revoked, plan ${m.plan}, held ${m.held}`;});
check(R15,'upgrade: change-plan with the quote, exactly one subscription after',async l=>{const {first:w,mock}=await life(l,'upgrade');const {p,sub}=await subscribed(w,mock);const quote=await api(w,'/api/subscribe',{body:{tier:'affogato',interval:'month'},cookie:p.cookie});
 assert.equal(quote.status,200,JSON.stringify(quote.body));assert.ok(Number.isInteger(quote.body.confirm?.amount)&&quote.body.confirm.amount>0,JSON.stringify(quote.body));assert.equal(mock.subs.get(sub)!.product_id,'pdt_lm','nothing changed before confirm');
 const done=await api(w,'/api/subscribe',{body:{tier:'affogato',interval:'month',confirm:true},cookie:p.cookie});assert.equal(done.status,200,JSON.stringify(done.body));assert.equal(done.body.changed?.tier,'affogato');
 const rows=await subRows(w,p.account!),m=(await me(w,p)).body;assert.equal(rows.length,1);assert.equal(mock.subs.size,1);assert.equal(mock.calls.filter(c=>c.path==='/checkouts').length,1,'no second checkout');assert.equal(m.plan,'affogato');
 const change=mock.calls.find(c=>c.path.endsWith('/change-plan'))!.body as {proration_billing_mode:string;on_payment_failure:string};assert.deepEqual([change.proration_billing_mode,change.on_payment_failure],['prorated_immediately_keep_cycle','prevent_change']);
 return `quote ${quote.body.confirm.amount} ${quote.body.confirm.currency}; confirm → ${done.body.changed.tier}; ${rows.length} subscription (Dodo ${mock.subs.size}); balance ${m.balance}`;});
check(R15,'duplicate: a second purchase is refused, a repeated webhook changes nothing',async l=>{const {first:w,mock}=await life(l,'duplicate');const {p,sub}=await subscribed(w,mock);const again=await api(w,'/api/subscribe',{body:{tier:'latte',interval:'month'},cookie:p.cookie});
 assert.equal(again.status,409);const id=`evt_${crypto.randomUUID()}`,h1=await hook(w,'subscription.active',{subscription_id:sub},{id}),h2=await hook(w,'subscription.active',{subscription_id:sub},{id});assert.deepEqual([h1.status,h2.status],[200,200]);
 const m=(await me(w,p)).body;assert.equal((await subRows(w,p.account!)).length,1);assert.equal(m.balance,40);assert.equal(mock.calls.filter(c=>c.path==='/checkouts').length,1);return `second checkout ${again.status} "${again.body.error}"; the same delivery twice: ${h1.status}, ${h2.status}; 1 subscription, ${m.balance} credits`;});
// Out of order (PAY-15): two deliveries race, and the read that started first finishes last.
check(R15,'out of order: an older read that finishes last changes nothing',async l=>{const {first:w,mock}=await life(l,'order');const {p,sub}=await subscribed(w,mock);
 const stall=mock.stall(sub),early=hook(w,'subscription.active',{subscription_id:sub});await stall.asked;await sleep(50);// It read "active" and is held back.
 mock.set(sub,{status:'cancelled'});const later=await hook(w,'subscription.cancelled',{subscription_id:sub});stall.release();const late=await early;assert.deepEqual([later.status,late.status],[200,200]);
 const [s]=await subRows(w,p.account!);assert.equal(s.status,'cancelled','the older read finished last and overwrote the newer one');return `the cancelled read landed first, the active read that started before it finished last: stored ${s.status}`;});
check(R15,'out of order: a month refunded before anyone opened it is never issued later',async l=>{const {first,mock,at}=await life(l,'refund-month');let w=first;const {p,sub}=await subscribed(w,mock),t0=w.now();
 // The second month renews and is refunded in full with nobody visiting; the third renews and they come back.
 w=await at(addMonths(t0,1)+DAY-t0);const pay=mock.renew(sub,w.now());assert.equal((await hook(w,'payment.succeeded',{subscription_id:sub,payment_id:pay})).status,200);
 mock.payments.get(pay)!.refund_status='full';const r=await hook(w,'refund.succeeded',{payment_id:pay});assert.equal(r.body.revoked,true,JSON.stringify(r.body));
 w=await at(addMonths(t0,2)+DAY-t0);const next=mock.renew(sub,w.now());assert.equal((await hook(w,'payment.succeeded',{subscription_id:sub,payment_id:next})).status,200);
 const m=(await me(w,p)).body,months=(await grants(w,p.wallet)).filter(g=>g.source==='subscription').map(g=>g.payment_id.split(':')[2]);
 assert.ok(!months.includes('1'),`the refunded month was issued with the next one: months ${months.join(',')}, balance ${m.balance}`);assert.deepEqual([m.plan,m.balance],['latte',40]);return `month grants ${months.join(', ')} (the refunded month 1 never); balance ${m.balance}`;});
check(R15,'a forged webhook is refused',async l=>{const {first:w,mock}=await life(l,'forged');const {sub}=mock.pay({account:'nobody',product:'pdt_lm'});const r=await hook(w,'subscription.active',{subscription_id:sub},{secret:`whsec_${Buffer.from(crypto.randomUUID()).toString('base64')}`});assert.equal(r.status,401);assert.match(await logs(w,/dodo_webhook_rejected/),/dodo_webhook_rejected/);return `401; dodo_webhook_rejected logged`;});

const R16=row('Turnstile');
const human=async(l:Lane,token:string)=>{const w=await l.boot(on);const p=await person(w,{account:true});l.play([{text:ir}]);const before=await credits(w,p.wallet),d=await draw(w,p,{document:doc},{token});return {w,p,d,before,after:await credits(w,p.wallet),reserved:(await jobs(w,p.wallet)).length};};
check(R16,'valid: draws',async l=>{const {w,d}=await human(l,'pass:generate');ok(d,'claude-compact');assert.equal(w.count(S),1);return `siteverify ${w.count(S)}; ${calls(w)}`;});
for(const [name,token] of [['missing',''],['failing','fail'],['mismatched hostname','host:generate'],['mismatched action','pass:github'],['timeout (siteverify does not answer)','hang']])check(R16,`${name}: 403 before any reservation or model call`,async l=>{const {w,d,before,after,reserved}=await human(l,token);
 assert.equal(d.status,403,`answered ${d.status} ${d.result.code??''} ${d.result.provider??''}${/turnstile_unavailable/.test(w.logs())?' (turnstile_unavailable logged: runtime.ts humanCheck lets the request through when siteverify cannot be reached)':''}`);assert.equal(d.result.code,'challenge_required');
 assert.equal(reserved,0);assert.equal(after,before);assert.equal(w.count(A)+w.count(O),0);return `403 challenge_required; siteverify ${w.count(S)}; 0 jobs; credits unchanged; ${calls(w)}`;});
// HUMAN_CHECK=off stops asking while the key stays set (a studio that cannot show the widget).
check(R16,'HUMAN_CHECK=off: no challenge, Espresso draws without a token',async l=>{const w=await l.boot({...on,HUMAN_CHECK:'off'});const p=await person(w,{account:true});l.play([{text:ir}]);const d=await draw(w,p,{document:doc},{token:''});ok(d,'claude-compact');assert.equal(w.count(S),0);return `draws (${d.result.provider}) without a token; siteverify ${w.count(S)}`;});

const R17=row('Sign-in methods');
const people={gh:{github:4242,email:'shared@example.test',name:'Gita'},gg:{google:'118000000000000000001',email:'shared@example.test',name:'Gita'},other:{github:5151,email:'other@example.test'}};
const signin={GITHUB_CLIENT_ID:'gh-client',GITHUB_CLIENT_SECRET:'gh-secret',GOOGLE_CLIENT_ID:'gg-client',GOOGLE_CLIENT_SECRET:'gg-secret',RESEND_API_KEY:'re-matrix-key',EMAIL_FROM:'Archie <hi@example.test>'};
const jar=(h:Headers)=>h.getSetCookie().map(c=>c.split(';')[0].trim()).filter(c=>/=./.test(c)).join('; ');
/** One OAuth round trip as the browser makes it: start, the provider sends the code back, the callback signs in. */
const oauth=async(w:Worker,provider:'github'|'google',code:string,cookie='')=>{const start=await api(w,`/api/auth/${provider}`,{cookie});const to=new URL(start.headers.get('location')||'');assert.equal(start.status,302);
 assert.equal(to.hostname,provider==='github'?'github.com':'accounts.google.com',`started at ${to.href}`);const state=to.searchParams.get('state')!,c=[cookie,jar(start.headers)].filter(Boolean).join('; ');
 const back=await api(w,`/api/auth/${provider}/callback?code=${code}&state=${state}`,{cookie:c});assert.equal(back.status,302);assert.match(back.headers.get('location')||'',/signed_in=(new|back)/,back.headers.get('location')||'');
 const wallet=jar(back.headers).split('; ').find(x=>x.startsWith('aa-wallet-local='))!;return {cookie:wallet,location:back.headers.get('location')!};};
check(R17,'all off: none listed, the routes refuse',async l=>{const w=await l.boot();const m=(await me(w)).body;assert.deepEqual(m.signIn,{google:false,github:false,email:false});const gh=await api(w,'/api/auth/github');assert.match(gh.headers.get('location')||'',/signin_error=github_unavailable/);
 const email=await api(w,'/api/auth/email',{body:{action:'send',email:'a@example.test',token:'pass:signin'}});assert.equal(email.status,503);return `signIn ${JSON.stringify(m.signIn)}; GitHub → ${gh.headers.get('location')}; email ${email.status}`;});
for(const only of ['github','google','email'] as const)check(R17,`only ${only} on: only ${only} listed`,async l=>{const vars:Record<string,string>=only==='github'?{GITHUB_CLIENT_ID:'x',GITHUB_CLIENT_SECRET:'y'}:only==='google'?{GOOGLE_CLIENT_ID:'x',GOOGLE_CLIENT_SECRET:'y'}:{RESEND_API_KEY:'x',EMAIL_FROM:'a@example.test'};const w=await l.boot(vars);
 const m=(await me(w)).body;assert.deepEqual(m.signIn,{google:only==='google',github:only==='github',email:only==='email'});return JSON.stringify(m.signIn);});
check(R17,'GitHub round trip',async l=>{const w=await l.boot(signin,{mocks:{people}});const r=await oauth(w,'github','gh');const m=(await me(w,{cookie:r.cookie})).body;assert.deepEqual([m.signedIn,m.account.github,m.account.email],[true,true,'shared@example.test']);return `${r.location}; signed in, bonus ${m.account.bonus}, balance ${m.balance}`;});
check(R17,'Google round trip',async l=>{const w=await l.boot(signin,{mocks:{people}});const r=await oauth(w,'google','gg');const m=(await me(w,{cookie:r.cookie})).body;assert.deepEqual([m.signedIn,m.account.email],[true,'shared@example.test']);return `${r.location}; signed in, balance ${m.balance}`;});
check(R17,'email link round trip (Turnstile on the send)',async l=>{const w=await l.boot(signin);const bare=await api(w,'/api/auth/email',{body:{action:'send',email:'mail@example.test',token:''}});assert.equal(bare.status,403);
 const sent=await api(w,'/api/auth/email',{body:{action:'send',email:'mail@example.test',token:'pass:signin'}});assert.equal(sent.status,200,JSON.stringify(sent.body));const link=new URL(w.mocks.emails[0].text.match(/https?:\/\/\S+/)![0]);
 const verify=await api(w,'/api/auth/email',{body:{action:'verify',token:link.searchParams.get('signin')}});assert.equal(verify.status,200);const cookie=jar(verify.headers);const m=(await me(w,{cookie})).body;assert.deepEqual([m.signedIn,m.account.email],[true,'mail@example.test']);
 const reuse=await api(w,'/api/auth/email',{body:{action:'verify',token:link.searchParams.get('signin')}});assert.equal(reuse.status,400);return `no token ${bare.status}; link ${link.pathname}${link.search.replace(/=[a-f0-9]+/,'=…')}${link.hash}; verified; reused link ${reuse.status}`;});
same(R17,`only enabled buttons show (${ENGINE_NAME})`,BROWSER_ROW,/only enabled sign-in buttons/);
same(R17,`a pasted document survives every round trip (${ENGINE_NAME})`,BROWSER_ROW,/pasted document survives/);

const R18=row('GITHUB_TOKEN');
const repo=(r:Answer)=>`${r.status} "${r.body.error??'ok'}"`;type Answer=Awaited<ReturnType<typeof api>>;
check(R18,'unset: no Authorization header',async l=>{const w=await l.boot();const r=await api(w,'/api/github',{body:{url:'github.com/octocat/Hello-World'},token:'pass:github'});assert.equal(r.status,200);assert.ok(w.calls.filter(c=>c.host==='api.github.com').every(c=>c.auth===null));return `imported; ${w.count('api.github.com')} API calls, none with a token`;});
check(R18,'set: Bearer token to api.github.com only',async l=>{const w=await l.boot({GITHUB_TOKEN:'ghp_matrix'});const r=await api(w,'/api/github',{body:{url:'github.com/octocat/Hello-World'},token:'pass:github'});assert.equal(r.status,200);
 assert.ok(w.calls.filter(c=>c.host==='api.github.com').every(c=>c.auth==='Bearer ghp_matrix'));assert.ok(w.calls.filter(c=>c.host==='raw.githubusercontent.com').every(c=>c.auth===null));return 'api.github.com: Bearer; raw.githubusercontent.com: none';});
for(const token of ['unset','set'])check(R18,`${token}: a rate limit reads as "try later", distinct from "repository not found"`,async l=>{const reset=Math.floor(Date.now()/1000)+600;let answer=()=>new Response('{"message":"API rate limit exceeded"}',{status:403,headers:{'x-ratelimit-remaining':'0','x-ratelimit-reset':String(reset)}});
 const w=await l.boot(token==='set'?{GITHUB_TOKEN:'ghp_matrix'}:{},{mocks:{github:(_r,url)=>url.hostname==='api.github.com'?answer():new Response('404',{status:404})}});const limited=await api(w,'/api/github',{body:{url:'github.com/octocat/Hello-World'},token:'pass:github'});
 answer=()=>new Response('{}',{status:429,headers:{'retry-after':'60'}});const secondary=await api(w,'/api/github',{body:{url:'github.com/octocat/Hello-World'}});answer=()=>Response.json({message:'Not Found'},{status:404});const gone=await api(w,'/api/github',{body:{url:'github.com/octocat/Nope'}});
 assert.equal(limited.status,429);assert.match(limited.body.error,/about 10 minutes/);assert.equal(secondary.status,429);assert.equal(gone.status,404);assert.match(gone.body.error,/Repository not found/);assert.notEqual(limited.body.error,gone.body.error);return `rate limit ${repo(limited)}; secondary ${repo(secondary)}; not found ${repo(gone)}`;});

const R19=row('Admin, rate limits, analytics');
const adminRoutes=['/api/admin/overview','/api/admin/users','/api/admin/shares'];
check(R19,'ADMIN_EMAILS match: 200',async l=>{const w=await l.boot({ADMIN_EMAILS:'Boss@Example.test, other@example.test'});const p=await person(w,{account:true,email:'boss@example.test'});const r=await Promise.all(adminRoutes.map(x=>api(w,x,{cookie:p.cookie})));assert.deepEqual(r.map(x=>x.status),[200,200,200]);return adminRoutes.map((x,i)=>`${x} ${r[i].status}`).join(', ');});
check(R19,'ADMIN_GITHUB_IDS match: 200',async l=>{const w=await l.boot({...signin,ADMIN_GITHUB_IDS:'4242'},{mocks:{people}});const r=await oauth(w,'github','gh');const o=await api(w,'/api/admin/overview',{cookie:r.cookie});assert.equal(o.status,200);return `/api/admin/overview ${o.status}`;});
check(R19,'no match, or signed out: 404',async l=>{const w=await l.boot({ADMIN_EMAILS:'boss@example.test'});const p=await person(w,{account:true});const r=await Promise.all([...adminRoutes.map(x=>api(w,x,{cookie:p.cookie})),...adminRoutes.map(x=>api(w,x))]);
 assert.deepEqual(r.map(x=>x.status),[404,404,404,404,404,404]);const page=await api(w,'/admin',{cookie:p.cookie});return `signed-in non-admin and anonymous: ${r.map(x=>x.status).join(',')}; /admin page shell ${page.status} (holds no data)`;});
check(R19,'RATE_LIMIT_SECRET unset: 503',async l=>{const w=await l.boot({RATE_LIMIT_SECRET:''});const p=await person(w);const d=await draw(w,p,{document:doc});assert.equal(d.status,503);const g=await api(w,'/api/github',{body:{url:'github.com/a/b'},token:'pass:github'});assert.equal(g.status,503);return `generate ${d.status}, github ${g.status}`;});
check(R19,'CF_ANALYTICS_TOKEN unset: the tile says not connected',async l=>{const w=await l.boot({ADMIN_EMAILS:'boss@example.test'});const p=await person(w,{account:true,email:'boss@example.test'});const o=await api(w,'/api/admin/overview',{cookie:p.cookie});assert.equal(o.status,200);assert.deepEqual(o.body.cloudflare,{connected:false});return JSON.stringify(o.body.cloudflare);});
check(R19,'CF_ANALYTICS_TOKEN set, Cloudflare failing: reported, never an error',async l=>{const w=await l.boot({ADMIN_EMAILS:'boss@example.test',CF_ANALYTICS_TOKEN:'cf-matrix',CF_ACCOUNT_ID:'acct',CF_WORKER_NAME:'archie-anie'});const p=await person(w,{account:true,email:'boss@example.test'});const o=await api(w,'/api/admin/overview',{cookie:p.cookie});
 assert.equal(o.status,200);assert.equal(o.body.cloudflare.connected,true);assert.equal(typeof o.body.cloudflare.error,'string');return `200; cloudflare ${JSON.stringify(o.body.cloudflare)}`;});
check(R19,'default profile: 30 accounts behind one network each draw',async l=>{const w=await l.boot();const ip='203.0.113.30',all=await Promise.all(Array.from({length:30},async(_,i)=>{await sleep(i*40);const p=await person(w,{account:true});return draw(w,p,{document:doc},{ip});}));
 const codes=all.map(d=>d.result.code??(d.result.error?d.status:'ok'));assert.deepEqual(codes.filter(c=>c!=='ok'),[],codes.join(','));return `30 of 30 drew from ${ip} (the per-network generate limit is 30 per 10 minutes, so a 31st is refused)`;});
notApplicable(R19,'classroom profile (P5)','The classroom rate-limit profile is Phase 5 work and does not exist: no setting selects a profile (ipLimit allows 30 generations per network per 10 minutes for everyone).');

const R20=row('SOUND_SOURCE');
const story=readFileSync('dist/client/sfx/story.mp3');
check(R20,'synth (default): the raw sprite is not served',async l=>{const w=await l.boot();const r=await fetch(`${w.origin}/sfx/story.mp3`);assert.equal(r.status,404);await r.arrayBuffer();return `/sfx/story.mp3 ${r.status}`;});
check(R20,'licensed: the sprite is served',async l=>{const w=await l.boot({SOUND_SOURCE:'licensed'});const r=await fetch(`${w.origin}/sfx/story.mp3`);assert.equal(r.status,200);assert.deepEqual(Buffer.from(await r.arrayBuffer()),story);return `/sfx/story.mp3 ${r.status}, ${story.length} bytes, ${r.headers.get('content-type')}`;});
same(R20,`synth: an MP4 export carries the synthesized track (${ENGINE_NAME})`,BROWSER_ROW,/synthesized track/);

const R21=row('EXPLAIN, DEPICT, EXPLAINERS');
// EXPLAIN (docs/strategy/p2-explain-foundation-plan.md D1, D1a, D1b, D13): off | staff | on, resolved per signed-in viewer;
// the lesson input on /api/generate and the explain key on /api/me. Every lesson row draws the vaccine topic against the
// mock (scripts/fixtures/lesson): Claude drafts the script, then extracts the compact IR that cites it.
const L=lessonScenes(),BOSS='boss@example.test',topicBody={lesson:{kind:'topic',text:L.topic}},TODAY='Add at least 80 characters describing your components and how they connect.';
const explain=(mode?:string,extra:Record<string,string>={})=>({...on,ADMIN_EMAILS:BOSS,...mode===undefined?{}:{EXPLAIN:mode},...extra});
// An admin's account, with its free monthly credits already granted (the first /api/me does that), so a row counts only
// what its own draw spends.
const boss=async(w:Worker,o:Parameters<typeof person>[1]={})=>{const p=await person(w,{account:true,email:BOSS,...o});await me(w,p);return p;};
const inputOf=async(w:Worker,wallet:string)=>(await w.db.prepare("SELECT input FROM jobs WHERE wallet_id=? AND request_id NOT LIKE 'seed:%' ORDER BY created_at DESC").bind(wallet).first<{input:string}>())?.input;
/** Luna's calls by path, recorded as the Worker sent them. */
const lunaLog=()=>{const bodies:LunaBody[]=[];return {bodies,count:()=>({draft:bodies.filter(isLunaDraft).length,compact:bodies.filter(b=>b.stream).length,legacy:bodies.filter(b=>!b.stream&&!isLunaDraft(b)&&!Array.isArray(b.input?.[0]?.content)).length})};};
/** A lesson body the switch does not admit is answered as today: the 80-character 400, no job, no model call. */
const ignored=async(w:Worker,who:{cookie:string;wallet?:string},body:Record<string,unknown>=topicBody)=>{const d=await draw(w,who,body);assert.equal(d.status,400,`${d.status} ${JSON.stringify(d.result).slice(0,200)}`);assert.deepEqual(d.result,{error:TODAY});
 if(who.wallet)assert.equal((await jobs(w,who.wallet)).length,0,'nothing reserved');assert.equal(w.count(A)+w.count(O),0,'no model called');return d;};
/** Lesson bodies parseLessonBody would refuse, each a different way. A viewer the switch does not admit never has the key
 *  read (the gate comes before the parse, D1b and D13), so every one of them gets today's 80-character 400, not the
 *  lesson copy, which would also say that lessons exist. */
const MALFORMED:Record<string,unknown>[]=[{lesson:null},{lesson:'junk'},{lesson:42},{lesson:{kind:'topic',text:'x'}},{lesson:{kind:'essay',text:L.topic}},{lesson:{kind:'Topic',text:L.topic}},
 {lesson:{kind:'outline',text:'a\nb'}},{lesson:{kind:'script',text:'x'.repeat(80001)}}];
/** `ignored` for the topic, the vaccine script and every malformed body in turn. Each is its own request, so the wallet's
 *  generate limit (6 in 10 minutes) is cleared before each one: these rows test the gate, not the limit. */
const ignoredAll=async(w:Worker,who:{cookie:string;wallet?:string})=>{const seen:[number,unknown][]=[];
 for(const body of [topicBody,{lesson:{kind:'script',text:L.draftText}},...MALFORMED]){if(who.wallet)await w.db.prepare('DELETE FROM limits WHERE key LIKE ?').bind(`generate:${who.wallet}:%`).run();const d=await ignored(w,who,body);seen.push([d.status,d.result]);}
 return seen;};
const noKey=async(w:Worker,who?:{cookie:string})=>{const m=(await me(w,who)).body;assert.ok(!('explain' in m),`/api/me carries explain: ${JSON.stringify(m.explain)}`);return m;};
/** The vaccine's prohibit list (scripts/fixtures/lesson/topics.json): with the 0 software-family icons, exit 7's icon half. */
const VACCINE_PROHIBIT=(JSON.parse(readFileSync('scripts/fixtures/lesson/topics.json','utf8')) as {id:string;prohibit:IconId[]}[]).find(t=>t.id==='vaccine')!.prohibit;
/** What the route's explain pass (finishExplain) leaves on the vaccine lesson the Worker answered: icons at profile 2, none
 *  software and none prohibited, subject 'general', and each component's node.rep equal to its own icon report. */
const honestLesson=(result:Record<string,unknown>)=>{
 const a=result.architecture as {nodes:{id:string;kind:string;icon?:IconId;rep?:unknown}[];subject?:string},reports=(result.icons??[]) as {id:string;icon:IconId;status:'exact'|'needs-review'|'generic';candidates:{icon:IconId;score:number}[];domain?:string|null}[];
 const icons=a.nodes.map(n=>nodeIcon(n as Parameters<typeof nodeIcon>[0]));
 assert.deepEqual(icons.filter(isSoftwareIcon),[],'0 software-family icons');assert.deepEqual(icons.filter(i=>VACCINE_PROHIBIT.includes(i)),[],`none of ${VACCINE_PROHIBIT.join(', ')}`);
 assert.equal(a.subject,'general','subject general (finishExplain in the route)');assert.equal(reports.length,a.nodes.length,'one icon report per component');
 for(const n of a.nodes){const r=reports.find(x=>x.id===n.id);assert.ok(r&&typeof r.domain==='string',`${n.id}: a profile-2 report`);assert.deepEqual(n.rep,repOf(r),`${n.id}: node.rep is its report`);}
 return `${a.nodes.length} components drawn with ${[...new Set(icons)].join(', ')}: 0 software-family, 0 prohibited, subject general, node.rep = each report`;};
/** A topic lesson for a viewer the switch admits: 200 with the result, 2 Anthropic calls (the draft, then the streamed
 *  extraction) with their bodies, 1 credit, input 'lesson', the cost of both calls in the job, every component citing
 *  a line of the drafted script, and the explain pass's icons, subject and node.rep (honestLesson). */
const admitted=async(l:Lane,vars:Record<string,string>,who:(w:Worker)=>Promise<Person>)=>{const w=await l.boot(vars);const p=await who(w);
 assert.equal((await me(w,p)).body.explain,true,'/api/me says explain');l.play([L.draft,L.extract]);const before=await credits(w,p.wallet),d=await draw(w,p,topicBody);ok(d,'claude-compact');
 const [draft,extract]=l.bodies(),[u0,u1]=l.usage();assert.equal(l.bodies().length,2,'2 Anthropic calls');assert.equal(w.count(O),0);
 assert.ok(isLessonDraft(draft),'the draft first');assert.equal(draft.stream,undefined);assert.deepEqual([draft.thinking,draft.output_config,draft.max_tokens],[{type:'disabled'},{effort:'low'},1200]);
 assert.deepEqual((draft.system as {cache_control?:unknown}[])[0].cache_control,{type:'ephemeral',ttl:'1h'});assert.equal(extract.stream,true);assert.ok(!isLessonDraft(extract));
 assert.deepEqual([extract.thinking,extract.output_config],[{type:'disabled'},{effort:'low'}]);assert.deepEqual((extract.system as {cache_control?:unknown}[])[0].cache_control,{type:'ephemeral',ttl:'1h'});
 assert.equal(before-await credits(w,p.wallet),1,'one credit');const [j]=await jobs(w,p.wallet);assert.deepEqual([j.status,j.provider,j.model],['complete','claude','claude-haiku-5-5']);assert.equal(await inputOf(w,p.wallet),'lesson');
 const expected=(listCost('claude-haiku-5-5',u0)+listCost('claude-haiku-5-5',u1))*1e6;near(Number(j.cost_micros),expected,.01,'both calls');
 const lines=new Set(L.draftText.trim().split('\n')),lesson=d.result.lesson as {kind:string;drafted:boolean;script:string};assert.deepEqual(lesson,{kind:'topic',drafted:true,script:L.draftText.trim()});
 for(const n of d.result.architecture.nodes as {id:string;evidence:string}[])assert.ok(lines.has(n.evidence),`${n.id} cites a line that is not in the script`);assert.ok(d.builds.length>0,'the studio drew it as it streamed');
 const drawn=honestLesson(d.result);
 return `/api/me explain:true; 200 with ${d.result.architecture.nodes.length} components, each citing a script line; ${drawn}; 2 Anthropic calls (draft: plain JSON, ttl 1h, thinking disabled, effort low, max_tokens 1200; extraction streamed); 1 credit; jobs.input lesson; cost_micros ${j.cost_micros} vs both calls at list ${Math.round(expected)}`;};
for(const mode of [undefined,'off'])check(R21,`R21-off: EXPLAIN ${mode??'unset'}: no explain key, a lesson body gets today's 400 with no job and no model call, a document draws as before`,async l=>{
 const w=await l.boot(explain(mode));const p=await boss(w);await noKey(w,p);const n=(await ignoredAll(w,p)).length;
 await w.db.prepare('DELETE FROM limits WHERE key LIKE ?').bind(`generate:${p.wallet}:%`).run();l.play([{text:ir}]);const d=await draw(w,p,{document:doc});ok(d,'claude-compact');assert.equal(l.bodies().length,1);
 return `admin: /api/me has no explain key; ${n} {lesson} bodies (the topic, the script and ${MALFORMED.length} malformed ones) → 400 "${TODAY}", 0 jobs, 0 calls; a document draws (${d.result.provider})`;});
for(const v of ['beta','yes'])check(R21,`R21-unknown: ${v} reads as off, logged once`,async l=>{const w=await l.boot(explain(v));const p=await boss(w);await noKey(w,p);await ignored(w,p);await ignored(w,p);
 const said=`"event":"explain_unknown_value","value":"${v}"`;await logs(w,new RegExp(said));assert.equal(w.logs().split(said).length-1,1,'logged once per isolate');return `${v}: no explain key, today's 400 twice; logged once`;});
check(R21,"R21-unknown: ' staff ' is trimmed and lower-cased: staff",async l=>{const w=await l.boot(explain(' Staff '));const p=await boss(w),q=await person(w,{account:true});
 assert.equal((await me(w,p)).body.explain,true);await noKey(w,q);assert.doesNotMatch(w.logs(),/explain_unknown_value/);return "' Staff ': the admin has explain:true, another account none; nothing logged";});
check(R21,'R21-config: staging staff, production unset, never a secret; the runbook says a config PR',async()=>{
 const stg=JSON.parse(readFileSync('config/staging.json','utf8')),prod=JSON.parse(readFileSync('config/production.json','utf8'));assert.equal(stg.vars.EXPLAIN,'staff');assert.ok(!('EXPLAIN' in prod.vars),'production sets EXPLAIN');
 for(const c of [stg,prod]){assert.ok(!('EXPLAIN' in (c.secrets??{})),'EXPLAIN is a secret');assert.ok(!(c.required_secrets??[]).includes('EXPLAIN'),'EXPLAIN is a required secret');}
 const run=spawnSync(process.execPath,['scripts/deploy.mjs','staging','--dry-run','--no-build'],{encoding:'utf8',env:clean()});const staged=JSON.parse(readFileSync('dist/server/wrangler.staging.json','utf8')) as {vars:Record<string,string>};rmSync('dist/server/wrangler.staging.json',{force:true});
 assert.equal(run.status,0,`the staging deploy dry run exited ${run.status}: ${(run.stderr||run.stdout||'').slice(-300)}`);assert.equal(staged.vars.EXPLAIN,'staff','the staging deploy writes it');const book=readFileSync('docs/ops/environments.md','utf8');assert.match(book,/Change production through a config PR, never the dashboard or a secret/);
 return `config/staging.json vars.EXPLAIN staff (the staging deploy dry run, exit ${run.status}, writes it); production unset; in no secrets list; environments.md: "Change production through a config PR, never the dashboard or a secret"`;});
check(R21,'R21-anon: on, a wallet with no account: no key, today\'s 400',async l=>{const w=await l.boot(explain('on'));const p=await person(w);await noKey(w,p);await noKey(w);const n=(await ignoredAll(w,p)).length;
 return `on: a wallet without an account and a visitor with no cookie get no explain key; the wallet's ${n} lesson bodies (the topic, the script and ${MALFORMED.length} malformed ones) get today's 400, 0 jobs, 0 calls`;});
check(R21,'R21-staff-user: staff, a non-admin: identical to off, status and body',async l=>{const w=await l.boot(explain('staff'));const p=await person(w,{account:true});const m=await noKey(w,p),d=await ignoredAll(w,p);
 const off=await l.boot(explain());const q=await person(off,{account:true});const mo=await noKey(off,q),e=await ignoredAll(off,q);
 assert.deepEqual(Object.keys(m).sort(),Object.keys(mo).sort(),'/api/me keys');assert.deepEqual(d,e,'every lesson body, status and body');
 return `/api/me keys identical to off (${Object.keys(m).length}); ${d.length} lesson bodies (${MALFORMED.length} malformed) each ${d[0][0]} ${JSON.stringify(d[0][1])} under both`;});
check(R21,'R21-staff-admin: staff, an ADMIN_EMAILS match: a topic lesson in 2 calls, 1 credit, input lesson, both calls costed, grounded',l=>admitted(l,explain('staff'),w=>boss(w)));
check(R21,'R21-on: on, any signed-in account: as staff-admin',l=>admitted(l,explain('on'),w=>person(w,{account:true})));
check(R21,'R21-script: kind script: 1 Anthropic call, the visitor\'s lines are the evidence, drawn honestly',async l=>{const w=await l.boot(explain('staff'));const p=await boss(w);l.play([L.extract]);
 const d=await draw(w,p,{lesson:{kind:'script',text:`\n${L.draftText}\n`}});ok(d,'claude-compact');assert.equal(l.bodies().length,1);assert.ok(!isLessonDraft(l.bodies()[0]));
 assert.deepEqual(d.result.lesson,{kind:'script',drafted:false,script:L.draftText.trim()});return `1 Anthropic call (the extraction); lesson.drafted false; ${honestLesson(d.result)}`;});
const refusedLesson=async(w:Worker,p:Person,body:Record<string,unknown>,copy:string)=>{const d=await draw(w,p,body);assert.equal(d.status,400);assert.deepEqual(d.result,{error:copy});assert.equal((await jobs(w,p.wallet)).length,0,'nothing reserved');assert.equal(w.count(A)+w.count(O),0);return d;};
check(R21,'R21-short: a 2-word topic: 400 short, 0 reservations',async l=>{const w=await l.boot(explain('staff'));const p=await boss(w);await refusedLesson(w,p,{lesson:{kind:'topic',text:'Vaccines work'}},LESSON_COPY.short);return `400 "${LESSON_COPY.short}"`;});
check(R21,'R21-short-text: a 2-line script and a 70-character outline: 400 shortText, 0 reservations',async l=>{const w=await l.boot(explain('staff'));const p=await boss(w);
 await refusedLesson(w,p,{lesson:{kind:'script',text:'The heart pumps blood into the arteries all day long.\nThe arteries carry the blood to every part of the body.'}},LESSON_COPY.shortText);
 const seventy=['a'.repeat(22),'b'.repeat(22),'c'.repeat(24)].join('\n');assert.equal(seventy.length,70);await refusedLesson(w,p,{lesson:{kind:'outline',text:seventy}},LESSON_COPY.shortText);return `both 400 "${LESSON_COPY.shortText}"`;});
check(R21,'R21-both: a lesson with a document, or with a picture: 400 both, 0 reservations',async l=>{const w=await l.boot(explain('staff'));const p=await boss(w);
 await refusedLesson(w,p,{...topicBody,document:doc},LESSON_COPY.both);await refusedLesson(w,p,{...topicBody,image},LESSON_COPY.both);return `both 400 "${LESSON_COPY.both}"`;});
check(R21,'R21-unusable: a 1-line draft: 422 unusable, credit released, the job keeps the draft\'s cost',async l=>{const w=await l.boot(explain('staff'));const p=await boss(w);l.play([L.thin]);const before=await credits(w,p.wallet),d=await draw(w,p,topicBody);
 assert.equal(d.result.code,'unusable',`${d.status} ${JSON.stringify(d.result)}`);assert.match(d.result.error,/^That lesson could not be turned into a diagram\. Try a more specific topic\. Your credit has been released\.$/);assert.equal(await credits(w,p.wallet),before);
 const [j]=await jobs(w,p.wallet),[u]=l.usage();assert.deepEqual([j.status,j.error],['failed','invalid']);near(Number(j.cost_micros),listCost('claude-haiku-5-5',u)*1e6,.01,'the draft');assert.equal(l.bodies().length,1);assert.equal(w.count(O),0,'not drafted again');
 return `422 "${d.result.error}"; credits ${before} → ${await credits(w,p.wallet)}; job failed/invalid with cost_micros ${j.cost_micros} (the draft); 1 Anthropic call, 0 Luna`;});
check(R21,'R21-left: the visitor leaves during a lesson\'s extraction: the credit back, and the job keeps the draft and what the cut stream billed',async l=>{const w=await l.boot(explain('staff'));const p=await boss(w);
 l.play([L.draft,{...L.extract,delayMs:300}]);const before=await credits(w,p.wallet),d=await draw(w,p,topicBody,{leave:true});assert.ok(d.builds.length>=1,'left mid-stream');assert.equal(l.bodies().length,2,'the draft, then the extraction');
 const [j]=await jobs(w,p.wallet),[u0]=l.usage(),draft=listCost('claude-haiku-5-5',u0)*1e6;assert.deepEqual([j.status,j.error],['failed','cancelled']);assert.equal(await credits(w,p.wallet),before,'credit released');assert.equal(w.count(O),0,'no Luna after the visitor left');
 assert.ok(Number(j.cost_micros)>draft*1.01,`the cut extraction counts too: cost_micros ${j.cost_micros}, the draft alone ${Math.round(draft)}`);
 assert.equal(Number(j.primary_micros??0)+Number(j.rescue_micros??0)+Number(j.fallback_micros??0),Number(j.cost_micros),'stages add up');
 return `left after ${d.builds.length} build event(s); job failed/cancelled with cost_micros ${j.cost_micros} (the draft ${Math.round(draft)} plus what the cut stream billed, all the lead's); credits ${before} → ${await credits(w,p.wallet)}`;});
check(R21,'R21-extract-fallback-luna: FORCE_LUNA, invalid compact twice: 422 invalid, no TypeSafe and no full graph',async l=>{const log=lunaLog();
 const w=await l.boot(explain('staff',{FORCE_LUNA:'true',TYPESAFE_API_KEY:'ts-matrix-key'}),{mocks:{luna:b=>{log.bodies.push(b);return b.stream?lunaSse(L.invalidText):luna(b);}}});const p=await boss(w);const before=await credits(w,p.wallet),d=await draw(w,p,topicBody);
 assert.equal(d.result.code,'invalid',`${d.status} ${JSON.stringify(d.result).slice(0,200)}`);assert.match(d.result.error,/Review the lesson and try again\.$/);assert.equal(await credits(w,p.wallet),before);
 assert.deepEqual(log.count(),{draft:1,compact:2,legacy:0});assert.equal(w.count(T),0,'no TypeSafe');assert.equal(w.count(A),0);
 const [j]=await jobs(w,p.wallet);near(Number(j.cost_micros),3*lunaCost(lunaUsage)*1e6,.01,'the draft and both attempts');assert.deepEqual([j.status,j.error,j.provider],['failed','invalid','luna']);
 return `422 invalid ("${d.result.error}"); Luna: 1 draft, 2 compact, 0 full graph; TypeSafe 0; job cost_micros ${j.cost_micros} (3 Luna calls); credit released`;});
check(R21,'R21-extract-fallback-claude: Claude invalid twice: Luna compact once at profile 2, no TypeSafe, 200 fallbackUsed',async l=>{const log=lunaLog();
 const w=await l.boot(explain('staff',{TYPESAFE_API_KEY:'ts-matrix-key'}),{mocks:{luna:b=>{log.bodies.push(b);return b.stream?lunaSse(L.irText):luna(b);}}});const p=await boss(w);l.play([L.draft,L.invalid,L.invalid]);const d=await draw(w,p,topicBody);
 ok(d,'luna-compact',true);assert.deepEqual(log.count(),{draft:0,compact:1,legacy:0});assert.equal(w.count(T),0);assert.equal(l.bodies().length,3,'the draft, the extraction and its repair');
 const icons=d.result.icons as {domain?:unknown}[];assert.ok(icons.length>0&&icons.every(i=>'domain' in i),'profile-2 reports carry domain');assert.equal(await fell(w),'invalid');
 const [j]=await jobs(w,p.wallet);assert.equal(Number(j.primary_micros??0)+Number(j.fallback_micros??0),Number(j.cost_micros),'stages add up');assert.ok(Number(j.fallback_micros)>0);
 return `${d.result.provider}, fallbackUsed true; Luna 1 compact stream, 0 drafts, 0 full graph; TypeSafe 0; ${icons.length} icon reports with domain; ${honestLesson(d.result)}; job primary ${j.primary_micros} + fallback ${j.fallback_micros} µ$`;});
check(R21,'R21-forceluna: a lesson with FORCE_LUNA: 0 Anthropic calls, a Luna draft then a compact stream',async l=>{const log=lunaLog();
 const w=await l.boot(explain('staff',{FORCE_LUNA:'true'}),{mocks:{luna:b=>{log.bodies.push(b);return b.stream?lunaSse(L.irText):luna(b);}}});const p=await boss(w);const d=await draw(w,p,topicBody);
 ok(d,'luna-compact');assert.equal(w.count(A),0);assert.deepEqual(log.count(),{draft:1,compact:1,legacy:0});assert.ok(isLunaDraft(log.bodies[0])&&log.bodies[1].stream,'draft first');
 const [j]=await jobs(w,p.wallet);near(Number(j.cost_micros),2*lunaCost(lunaUsage)*1e6,.01,'both Luna calls');assert.equal(j.provider,'luna');return `Anthropic 0; Luna: draft (plain JSON) then compact (stream); ${honestLesson(d.result)}; cost_micros ${j.cost_micros}`;});
check(R21,'R21-paused: a lesson with GENERATIONS_PAUSED=true: 503 paused before any reservation',async l=>{const w=await l.boot(explain('staff',{GENERATIONS_PAUSED:'true'}));const p=await boss(w);const before=await credits(w,p.wallet),d=await draw(w,p,topicBody);
 refused(d,503,'paused');assert.equal((await jobs(w,p.wallet)).length,0);assert.equal(await credits(w,p.wallet),before);assert.equal(w.count(A)+w.count(O)+w.count(S),0);return '503 paused; 0 jobs; 0 calls';});
for(const [name,scenes,reason,claudeCalls] of [['529',[{status:529,type:'overloaded_error'},{status:529,type:'overloaded_error'}],'overloaded',2],['refusal',[{text:'',stop:'refusal'}],'refusal',1],
 ['max_tokens',[{text:L.draftText.slice(0,120),stop:'max_tokens',output:'max'}],'max_tokens',1],['timeout (30 s on the draft)',[{text:L.draftText,delayMs:31000}],'timeout',1]] as [string,Scene[],string,number][])
 check(R21,`R21-fault: the draft ${name}: the Luna draft once, Claude extracts`,async l=>{const log=lunaLog();const w=await l.boot(explain('staff'),{mocks:{luna:b=>{log.bodies.push(b);return luna(b);}}});const p=await boss(w);l.play([...scenes,L.extract]);
  const before=await credits(w,p.wallet),d=await draw(w,p,topicBody);ok(d,'claude-compact');assert.deepEqual(log.count(),{draft:1,compact:0,legacy:0});assert.equal(l.bodies().length,claudeCalls+1);
  const said=(await logs(w,/lesson draft fell back to luna-draft/)).match(/lesson draft fell back to luna-draft \{"reason":"(\w+)"/)?.[1];assert.equal(said,reason);assert.equal(before-await credits(w,p.wallet),1);
  const [j]=await jobs(w,p.wallet);assert.ok(Number(j.fallback_micros)>0,'Luna\'s draft is Luna\'s share');assert.equal(Number(j.primary_micros??0)+Number(j.rescue_micros??0)+Number(j.fallback_micros??0),Number(j.cost_micros),'stages add up');
  return `draft fell back {"reason":"${reason}"}; Luna drafted once; Claude extracted; one credit; job primary ${j.primary_micros} + fallback ${j.fallback_micros} µ$`;});
check(R21,'R21-fault: both drafts fail: 503, the credit back, the job keeps both drafts\' cost',async l=>{const w=await l.boot(explain('staff'),{mocks:{luna:b=>isLunaDraft(b)?Response.json({error:{message:'mock down'}},{status:500}):luna(b)}});const p=await boss(w);
 l.play([{text:'',stop:'refusal'}]);const before=await credits(w,p.wallet),d=await draw(w,p,topicBody);assert.equal(d.result.code,'unavailable',JSON.stringify(d.result));assert.equal(await credits(w,p.wallet),before);
 const [j]=await jobs(w,p.wallet),[u]=l.usage();assert.equal(j.status,'failed');near(Number(j.cost_micros),listCost('claude-haiku-5-5',u)*1e6,.01,'Claude\'s refused draft (Luna\'s failed one billed nothing)');
 return `result unavailable; credits ${before} → ${await credits(w,p.wallet)}; job ${j.status}/${j.error} with cost_micros ${j.cost_micros}`;});
for(const [tier,cap] of [[undefined,.05],['latte',.08]] as const)check(R21,`R21-budget: ${tier??'espresso'}: the worst lesson chain at maximum output stays within $${cap}`,async l=>{
 const w=await l.boot(explain('staff',{CLAUDE_ESCALATION_MODEL:'claude-sonnet-5-5'}),{mocks:{luna:b=>b.stream?lunaSse(L.invalidText,{input_tokens:Math.ceil(JSON.stringify(b).length/3),output_tokens:b.max_output_tokens??4000}):luna(b)}});
 const p=await boss(w,{tier});l.play([{text:L.draftText,output:'max'},{text:L.invalidText,output:'max'},{text:L.invalidText,output:'max'}]);const d=await draw(w,p,topicBody);const [j]=await jobs(w,p.wallet);
 assert.ok(d.result.error,'the chain ended invalid');assert.ok(Number(j.cost_micros)>0&&Number(j.cost_micros)<=cap*1e6,`spent ${j.cost_micros} micros against a ${cap*1e6} cap`);
 return `${l.bodies().map(b=>`${b.model.replace('claude-','')}:${b.max_tokens}`).join(' → ')} → Luna ${w.count(O)}: cost_micros ${j.cost_micros} ≤ ${cap*1e6}; ${d.result.code}`;});
check(R21,'R21-doc-identical: an admin under on and off draws the same document and picture: identical model requests and answers, no domain',async l=>{
 const runs:{anthropic:string;luna:string;answers:string[]}[]=[];
 const strip=(v:unknown):unknown=>Array.isArray(v)?v.map(strip):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).filter(([k])=>k!=='latencyMs'&&k!=='balance').map(([k,x])=>[k,strip(x)])):v;
 for(const mode of ['on',undefined]){const answers:string[]=[];let anthropic='',lunaBodies='';
  for(const vars of [explain(mode),explain(mode,{MODEL_PROVIDER:''})]){const log=lunaLog();const w=await l.boot(vars,{mocks:{luna:b=>{log.bodies.push(b);return luna(b);}}});const p=await boss(w);
   for(const [body,scenes] of [[{document:doc},[{text:ir}]],[{image},[{text:seenOnImage},{text:imageIr}]]] as [Record<string,unknown>,Scene[]][]){l.play(scenes);const d=await draw(w,p,body);assert.equal(d.result.error,undefined,JSON.stringify(d.result).slice(0,200));
    anthropic+=JSON.stringify(l.bodies());answers.push(JSON.stringify(strip(d.result)));for(const i of (d.result.icons??[]) as object[])assert.ok(!('domain' in i),'a document\'s icon reports carry no domain');
    const a=d.result.architecture as {subject?:unknown;nodes:object[]};assert.ok(!('subject' in a)&&a.nodes.every(n=>!('rep' in n)),'a document or picture gets no subject and no node.rep (D2)');}
   lunaBodies+=JSON.stringify(log.bodies);}
  runs.push({anthropic,luna:lunaBodies,answers});}
 assert.equal(runs[0].anthropic,runs[1].anthropic,'Anthropic request bodies');assert.equal(runs[0].luna,runs[1].luna,'Luna request bodies');assert.deepEqual(runs[0].answers,runs[1].answers,'answers, latency and balance aside');
 return `Claude-led and Luna-only, a document and a picture each: ${runs[0].anthropic.length} bytes of Anthropic and ${runs[0].luna.length} of Luna requests, and 4 answers, identical under on and off; no icon report has domain, no answer has subject or node.rep`;});
same(R21,`browser: off and staff for a non-admin show no Lesson tab, no chips and no kit shapes, and a cs_ project opened from a file draws its shape (${ENGINE_NAME})`,BROWSER_ROW,/^EXPLAIN (off|staff, a non-admin)/);
same(R21,`browser: staff, an admin draws a topic lesson in the Lesson tab and sees the AI-drafted script (${ENGINE_NAME})`,BROWSER_ROW,/^EXPLAIN staff, an admin: the Lesson tab/);
same(R21,`browser: staff, an admin sees the chips and the shortlist, and picking a candidate clears the chip (${ENGINE_NAME})`,BROWSER_ROW,/^EXPLAIN staff, an admin: status chips/);
same(R21,`browser: a Lesson tab whose session lapses resumes as the lesson after sign-in: drawn for the admin, today's 400 and nothing charged for a non-admin before /api/me answers (${ENGINE_NAME})`,BROWSER_ROW,/^EXPLAIN staff, (an admin: a session that lapses|a non-admin back in a kept Lesson tab)/);
// Shares under EXPLAIN (D4, D16; exits 4 and 5, the Worker halves): what the Worker stores and serves, compared byte for
// byte with Node's drawing of the same share (lib/studio/share-page.ts), the inlined player adopted (its minified source
// is the one build-dependent part). cs-civic's court is drawn with the registry gavel.
const CIVIC=parseProject(readFileSync('scripts/fixtures/projects/cs-civic.v2.archie.json','utf8')),GAVEL=KIT_SHAPE_NAMES.gavel,REFUSED='This diagram is not a valid studio project.';
const PROMETHEUS=project(JSON.parse(readFileSync('public/examples/prometheus.json','utf8')).architecture);
/** A version-2 body whose only version-2 field is node.rep (the D16 edge: its public copy would be version 1). */
const repOnly=()=>{const b=publishBody(PROMETHEUS.architecture),n=b.project.architecture.nodes[0];return {...b,project:{...b.project,version:2,architecture:{...b.project.architecture,nodes:[{...n,rep:{status:'exact',candidates:[n.icon??'service'],domain:null}},...b.project.architecture.nodes.slice(1)]}}};};
const objects=async(w:Worker)=>(await w.bucket.list()).objects.map(o=>o.key).sort();
const stored=async(w:Worker,key:string)=>{const o=await w.bucket.get(key);assert.ok(o,`${key} is stored`);return {text:await o.text(),origin:o.customMetadata?.origin};};
const equalNode=(what:string,got:string,want:string)=>{const expected=adoptPlayer(want,got);if(got!==expected){const at=[...got].findIndex((c,i)=>c!==expected[i]);throw new Error(`${what} differs from Node at byte ${at}: …${got.slice(Math.max(0,at-50),at+50)}…`);}assert.ok((playerSource(got)?.length??0)>100,`${what} inlines the built player`);};
const badgeOf=async(w:Worker,id:string)=>!!(await w.db.prepare('SELECT badge FROM diagram_shares WHERE id = ?').bind(id).first<{badge:number}>())?.badge;
/** Publishes `body` as `who` (signed in, so no Turnstile) and checks what was stored against Node. */
const publish=async(w:Worker,who:Person,body:ReturnType<typeof publishBody>,ip:string)=>{const r=await api(w,'/api/shares',{method:'POST',body,cookie:who.cookie,ip});assert.equal(r.status,201,`publish: ${r.status} ${JSON.stringify(r.body).slice(0,200)}`);
 const id=r.body.id,badge=await badgeOf(w,id),want=expectedShare(body.project,body.routes,{id,origin:w.origin,badge});
 const page=await stored(w,`shares/${id}/r1/page.html`),embed=await stored(w,`shares/${id}/r1/embed.html`);assert.deepEqual([page.origin,embed.origin],[w.origin,w.origin]);
 equalNode('the stored r1/page.html',page.text,want.published.page);equalNode('the stored r1/embed.html',embed.text,want.published.embed);
 const source=JSON.parse((await stored(w,`shares/${id}/source.json`)).text) as {project:Project};assert.equal(JSON.stringify(source.project),JSON.stringify(want.project),'source.json holds the public project');
 return {id,badge,want,page:page.text,embed:embed.text};};
check(R21,'R21-cs-read: an admin publishes cs-civic under staff; then, EXPLAIN unset on another origin, /s, /e, the README image and project.json serve, redrawn equal to Node',async l=>{
 const dir=mkdtempSync(`${tmpdir()}/r21-cs-read-`);
 try{const w=await l.boot(explain('staff'),{persist:dir});const p=await boss(w);const body=publishBody(CIVIC.architecture);assert.equal(body.project.version,2);
  const {id,badge,page}=await publish(w,p,body,'198.51.100.31');assert.ok(page.includes(`data-icon="${GAVEL}"`)&&page.includes(kitArt(GAVEL).light.clean),'the stored page draws the gavel');
  // The same D1 and R2, EXPLAIN unset, another port: the stored renders were drawn for the first origin, so every route redraws.
  const v=await l.boot(explain(),{persist:dir,fresh:false,port:l.port+JOBS+1});assert.notEqual(v.origin,w.origin);const want=expectedShare(body.project,body.routes,{id,origin:v.origin,badge}),drawn=want.drawn(v.origin);
  const get=async(route:string)=>{const r=await fetch(v.origin+route,{headers:{Connection:'close'}});assert.equal(r.status,200,`${route}: ${r.status}`);return {text:await r.text(),render:r.headers.get('x-share-render')};};
  const s=await get(`/s/${id}`),e=await get(`/e/${id}`);assert.deepEqual([s.render,e.render],['drawn','drawn'],'the new origin forces a redraw');
  equalNode('/s redrawn',s.text,drawn.page);equalNode('/e redrawn',e.text,drawn.embed);
  const readme=await get(`/s/${id}/animated.svg`);assert.equal(readme.text,drawn.readme,'the README image equals Node');assert.ok(readme.text.includes(kitArt(GAVEL).light.clean),'the README image draws the gavel');
  const json=await get(`/s/${id}/project.json`),served=JSON.parse(json.text) as Project;assert.equal(json.text,JSON.stringify(want.project));assert.equal(served.version,2);assert.deepEqual(Object.keys(served.architecture.shapes??{}),[GAVEL],'shapes kept');
  const again=await stored(v,`shares/${id}/r1/page.html`);assert.equal(again.origin,v.origin,'the redraw is stored for the new origin');equalNode('the redraw as stored',again.text,drawn.page);
  assert.equal((await get(`/s/${id}`)).render,'stored','and served from R2 after that');
  return `share ${id.slice(0,8)}…: publish 201 under staff, r1/page.html and embed.html byte-equal to Node; then EXPLAIN unset on ${v.origin}: /s and /e redrawn byte-equal to Node and stored, the README image equal, project.json version 2 with shapes [gavel]`;}
 finally{if(l.worker){l.odd.push(...l.worker.unexpected());await l.worker.dispose();l.worker=undefined;}rmSync(dir,{recursive:true,force:true});}});
/** A version-2 publish the switch keeps out: today's 400, byte for byte the answer to a project that has never been
 *  valid, with no Turnstile call and nothing kept in R2 or D1. The plan compares with the same body at base; version 7
 *  stands in for it, because at 8a68dbc every project that is not version 1 takes that same catch and message in
 *  shares.ts, and a version-7 body takes it on this build too. */
let network=40;
const keptOut=async(w:Worker,what:string,body:object,cookie?:string)=>{const ip=`198.51.100.${network++}`;
 const before={objects:await objects(w),shares:(await w.db.prepare('SELECT COUNT(*) AS n FROM diagram_shares').first<{n:number}>())!.n,siteverify:w.count(S)};
 const send=async(b:object)=>{const r=await fetch(`${w.origin}/api/shares`,{method:'POST',headers:{Connection:'close',Origin:w.origin,'Content-Type':'application/json',...cookie?{Cookie:cookie}:{},'cf-connecting-ip':ip},body:JSON.stringify(b)});return {status:r.status,type:r.headers.get('content-type'),text:await r.text()};};
 const got=await send(body),base=await send({...body,project:{version:7}});
 assert.deepEqual(got,base,`${what}: the same answer as a project that was never valid`);assert.deepEqual([got.status,JSON.parse(got.text)],[400,{error:REFUSED}],what);
 assert.deepEqual({objects:await objects(w),shares:(await w.db.prepare('SELECT COUNT(*) AS n FROM diagram_shares').first<{n:number}>())!.n,siteverify:w.count(S)},before,`${what}: nothing stored, no Turnstile call`);
 return `${what} 400`;};
const limits=async(w:Worker)=>(await w.db.prepare("SELECT key,count FROM limits WHERE key NOT LIKE 'share:%' ORDER BY key").all<{key:string;count:number}>()).results;
check(R21,'R21-cs-publish-refused: a version-2 publish gets today\'s 400 with EXPLAIN unset, for a staff non-admin, and for an anonymous viewer under on; nothing written',async l=>{
 const seen:string[]=[],bodies:[string,object][]=[['cs-civic',publishBody(CIVIC.architecture)],['rep only',repOnly()]];
 // Unset: even an admin, and an anonymous visitor with no Turnstile token. The answer, and what is counted (nothing
 // but the network's hour, which comes before anything is read), match today's invalid body. That the refusal comes
 // before the parse (D16) is not visible from here: check-share-publish counts the parses.
 const w=await l.boot(explain());const p=await boss(w);const counted=await limits(w);
 for(const [name,body] of bodies){seen.push(await keptOut(w,`unset, the admin, ${name}:`,body,p.cookie));seen.push(await keptOut(w,`unset, anonymous, ${name}:`,body));}
 assert.deepEqual(await limits(w),counted,'unset: no counter beyond the network hour moved');
 const s=await l.boot(explain('staff'));const q=await person(s,{account:true});for(const [name,body] of bodies){seen.push(await keptOut(s,`staff, a non-admin, ${name}:`,body,q.cookie));seen.push(await keptOut(s,`staff, anonymous, ${name}:`,body));}
 const o=await l.boot(explain('on'));const anon=await person(o);for(const [name,body] of bodies){seen.push(await keptOut(o,`on, a wallet with no account, ${name}:`,body,anon.cookie));seen.push(await keptOut(o,`on, no cookie, ${name}:`,body));}
 return `${seen.length} refusals, each byte-identical to the answer for a never-valid project ("${REFUSED}"), with 0 R2 objects, 0 shares and 0 Turnstile calls; unset counts nothing but the network hour: ${seen.join('; ')}`;});
/** cs-civic with its gavel's handle thickened (a spec that still compiles), kept under the registry's id (so the spec no
 *  longer matches it) or moved to its own correct id (a well-formed spec the registry does not hold). */
const tampered=(ownId:boolean)=>{const b=JSON.parse(JSON.stringify(publishBody(CIVIC.architecture))) as ReturnType<typeof publishBody>&{project:{architecture:{shapes:Record<string,{parts:{id?:string;r?:number}[]}>;nodes:{shape?:string}[]}}};
 const a=b.project.architecture,spec=a.shapes[GAVEL],handle=spec.parts.find(x=>x.id==='handle');assert.ok(handle&&typeof handle.r==='number','the gavel has a handle');handle.r=(handle.r as number)+1;
 const id=ownId?csIdOf(canonicalJson(spec),t=>createHash('sha256').update(t,'utf8').digest('hex')):GAVEL;a.shapes={[id]:spec};for(const n of a.nodes)if(n.shape===GAVEL)n.shape=id;
 assert.throws(()=>parseProject(JSON.stringify(b.project)),ShapeError,'parseProject refuses it as not a registry spec (D17)');return b;};
check(R21,'R21-cs-tamper: an admin under staff publishing a cs_ spec the registry does not hold: today\'s 400, nothing written (D17)',async l=>{
 const w=await l.boot(explain('staff'));const p=await boss(w);assert.equal((await me(w,p)).body.explain,true,'the admin may publish version 2');const seen:string[]=[];
 seen.push(await keptOut(w,'the gavel altered under its registry id:',tampered(false),p.cookie));seen.push(await keptOut(w,'an altered gavel under its own id:',tampered(true),p.cookie));
 const {id}=await publish(w,p,publishBody(CIVIC.architecture),'198.51.100.35');
 return `${seen.join('; ')}; each byte-identical to a never-valid project, 0 R2 objects, 0 shares, 0 Turnstile calls; the untouched cs-civic then publishes (${id.slice(0,8)}…)`;});
check(R21,'R21-golden: prometheus published with EXPLAIN off and by an admin under on: the stored page and embed are identical, and Node\'s',async l=>{
 const body=publishBody(PROMETHEUS.architecture);assert.equal(body.project.version,1);
 const w=await l.boot(explain());const off=await publish(w,await boss(w),body,'198.51.100.33');
 const v=await l.boot(explain('on'));const admin=await boss(v);assert.equal((await me(v,admin)).body.explain,true);const on=await publish(v,admin,body,'198.51.100.34');
 assert.equal(v.origin,w.origin);assert.equal(off.badge,on.badge);assert.equal(on.want.project.version,1);
 const as=(t:string,id:string)=>t.split(id).join('<id>');
 assert.equal(as(on.page,on.id),as(off.page,off.id),'r1/page.html, the share id aside');assert.equal(as(on.embed,on.id),as(off.embed,off.id),'r1/embed.html, the share id aside');
 return `r1/page.html (${off.page.length} bytes) and r1/embed.html identical under off and on, share ids aside, and each byte-equal to Node; public project version 1`;});
notApplicable(R21,'DEPICT, EXPLAINERS','Neither flag exists in Phase 2 (DEPICT is Phase 6, explainer films later): the Worker reads no DEPICT or EXPLAINERS setting.');

const R22=row('Plan gates');
check(R22,'credits: Espresso 3 a month with a verified account, none without one',async l=>{const w=await l.boot();const p=await person(w,{account:true,credits:0}),q=await person(w,{credits:0});const [mp,mq]=[(await me(w,p)).body,(await me(w,q)).body];
 assert.equal(mp.balance,3);assert.equal(mq.balance,0);const g=(await grants(w,p.wallet))[0];assert.equal(g.payment_id,`free:${p.account}:${month(w.now())}`);return `account ${mp.balance} (${g.payment_id.replace(p.account!,'<account>')}), wallet without an account ${mq.balance}`;});
for(const [tier,n] of [['latte',40],['affogato',150]] as const)check(R22,`credits: ${tier} ${n} a month, replacing the free ones`,async l=>{const mock=dodoMock();const w=await l.boot({...dodoVars(mock),CHECKOUT_ENABLED:'true'},{mocks:{dodo:mock}});const {p}=await subscribed(w,mock,tier==='latte'?'pdt_lm':'pdt_am');const m=(await me(w,p)).body;assert.equal(m.balance,n);assert.equal(m.entitlements.credits,n);return `balance ${m.balance}, no free grant`;});
check(R22,'founding: 10 credits for 90 days, on top of the cap',async l=>{const dir=`${OUT}/state/founding`;rmSync(dir,{recursive:true,force:true});const at=(clock:number,fresh=false)=>l.boot(signin,{clock,persist:dir,fresh,mocks:{people}});
 let w=await at(0,true);const r=await oauth(w,'github','gh'),wallet=(await w.db.prepare("SELECT wallet_id FROM accounts WHERE github_id='4242'").first<{wallet_id:string}>())!.wallet_id;const m=(await me(w,{cookie:r.cookie})).body;
 const bonus=(await grants(w,wallet)).find(g=>g.source==='bonus')!;assert.equal(bonus.credits,10);assert.equal(bonus.expires-bonus.created_at,90*DAY);assert.equal(m.balance,13,'3 free + 10 founding');
 const fix=async(clock:number)=>{w=await at(clock);return (await me(w,{cookie:r.cookie})).body;};
 const d89=await fix(89*DAY),d91=await fix(91*DAY);assert.equal(d89.balance,13);assert.equal(d91.balance,3,'founding credits lapsed at 90 days');return `granted 10 expiring +90 d; day 0 ${m.balance}, day 89 ${d89.balance}, day 91 ${d91.balance}`;});
const roll=async(l:Lane,name:string,first:string,later:string[],founding=0)=>{const dir=`${OUT}/state/${name}`;rmSync(dir,{recursive:true,force:true});const mock=dodoMock(),vars={...dodoVars(mock),CHECKOUT_ENABLED:'true'};
 let w=await l.boot(vars,{persist:dir,mocks:{dodo:mock}});const {p,sub}=await subscribed(w,mock,first,founding?await person(w,{account:true,source:'bonus',credits:founding,grantExpires:w.now()+90*DAY}):undefined),t0=w.now(),seen=[(await me(w,p)).body.balance];
 for(const [i,product] of later.entries()){w=await l.boot(vars,{clock:addMonths(t0,i+1)+DAY-t0,persist:dir,fresh:false,mocks:{dodo:mock}});
  mock.set(sub,{product_id:product});const pay=mock.renew(sub,w.now());assert.equal((await hook(w,'payment.succeeded',{subscription_id:sub,payment_id:pay})).status,200);seen.push((await me(w,p)).body.balance);}
 return seen;};
for(const [tier,product,cap] of [['latte','pdt_lm',80],['affogato','pdt_am',300]] as const)check(R22,`rollover: ${tier} caps at ${cap}`,async l=>{const seen=await roll(l,`roll-${tier}`,product,[product,product,product]);assert.deepEqual(seen,[cap/2,cap,cap,cap]);return `balance by month, nothing spent: ${seen.join(' → ')}`;});
check(R22,'rollover: a month the customer never opened still carries over',async l=>{const dir=`${OUT}/state/roll-skip`;rmSync(dir,{recursive:true,force:true});const mock=dodoMock(),vars={...dodoVars(mock),CHECKOUT_ENABLED:'true'};
 let w=await l.boot(vars,{persist:dir,mocks:{dodo:mock}});const {p,sub}=await subscribed(w,mock),t0=w.now();
 // Month 2 renews (the webhook arrives) but nobody opens the site; month 3 they come back.
 for(const k of [1,2]){w=await l.boot(vars,{clock:addMonths(t0,k)+DAY-t0,persist:dir,fresh:false,mocks:{dodo:mock}});const pay=mock.renew(sub,w.now());assert.equal((await hook(w,'payment.succeeded',{subscription_id:sub,payment_id:pay})).status,200);}
 const m=(await me(w,p)).body,g=(await grants(w,p.wallet)).filter(x=>x.source==='subscription').map(x=>x.payment_id.split(':')[2]);
 assert.equal(m.balance,80,`month 3 balance ${m.balance}: month grants issued ${g.join(',')} (month 2's 40 was never issued, so it could not carry over)`);return `balance ${m.balance}`;});
// The copy promises founding credits on top of a plan's credits: creditCap counts plan credits only, so they are never trimmed.
check(R22,'rollover: founding credits sit on top of the Latte cap (80 + 10 within their 90 days)',async l=>{const seen=await roll(l,'roll-founding','pdt_lm',['pdt_lm','pdt_lm'],10);assert.deepEqual(seen,[50,90,90]);return `balance by month with 10 founding credits, nothing spent: ${seen.join(' → ')}`;});
check(R22,'rollover: Affogato moving to Latte at renewal keeps 80',async l=>{const seen=await roll(l,'roll-down','pdt_am',['pdt_lm']);assert.deepEqual(seen,[150,80]);return `${seen.join(' → ')} (150 carried, trimmed to 40, plus Latte's 40)`;});
for(const [tier,cap] of [[undefined,.05],['latte',.08],['affogato',.08]] as const)check(R22,`quality ladder: ${tier??'espresso'} $${cap} a credit`,async l=>{const w=await l.boot(on);const p=await person(w,{tier,account:!!tier});l.play([{text:ir}]);const d=await draw(w,p,{document:doc});ok(d,'claude-compact');assert.equal(d.result.budget.capUsd,cap);return `budget.capUsd ${d.result.budget.capUsd}`;});
same(R22,'quality ladder: Sonnet rescue 0 / 1 / 1 within $0 / $0.50 / $1.50 a month','CLAUDE_ESCALATION_MODEL',/./);
for(const [tier,fair] of [[undefined,10],['latte',100],['affogato',300]] as const)check(R22,`fair use: ${tier??'espresso'} ${fair} a day`,async l=>{const w=await l.boot();const p=await person(w,{tier,account:!!tier,credits:5});await seedJobs(w,p.wallet,fair-1,sinceMidnight(w));
 ok(await draw(w,p,{document:doc}),'luna-typesafe');const before=await credits(w,p.wallet),d=await draw(w,p,{document:doc});refused(d,429,'fair_use');assert.equal(await credits(w,p.wallet),before);return `the ${fair}th of the day drew, the ${fair+1}th: 429 fair_use, credits unchanged`;});
check(R22,'pools: a paid request reserves while 1,000 free jobs saturate the free pool',async l=>{const w=await l.boot();const free=await Promise.all(Array.from({length:220},()=>person(w,{credits:5,source:'bonus'})));let drawn=0,taken=0;const errors:string[]=[];
 // A connection the local server drops under the burst is sent again with the same request ID: a replay, never a second charge.
 const once=async(p:Person,o:{ip:string;token:string;requestId:string})=>{for(let t=0;;t++){try{return await draw(w,p,{document:doc},o);}catch(e){if(t>=2)throw e;await sleep(500);}}};
 // Free wallets draw until the pool stops them; a few more are in flight when it fills, and the cap holds them out.
 await Promise.all(Array.from({length:12},async()=>{for(;taken<free.length&&drawn<1000;){const i=taken++;for(let k=0;k<5&&drawn<1000;k++){const d=await once(free[i],{ip:`10.9.${i>>8}.${i&255}`,token:k?'':'pass:generate',requestId:crypto.randomUUID()});if(d.result.error)errors.push(String(d.result.code));else drawn++;}}}));
 // The pool is read just before each insert, so drawings in flight as it fills can pass it by a few (ledger.ts: a safety
 // limit, not a ledger); at most the 12 in flight, and every one of them is counted.
 const load=(await w.db.prepare("SELECT COALESCE(SUM(count),0) AS n FROM limits WHERE key LIKE 'load:free:%'").first<{n:number}>())!.n,odd=errors.filter(c=>c!=='daily_limit');
 assert.ok(drawn>=1000&&drawn<=1012,`${drawn} drew; refusals ${errors.join(',')}`);assert.equal(load,drawn);
 const late=await person(w,{credits:5,source:'bonus'}),full=await draw(w,late,{document:doc},{ip:'10.9.200.1'});refused(full,503,'daily_limit');
 const paying=await person(w,{credits:5,source:'subscription'}),paid=await draw(w,paying,{document:doc},{ip:'10.9.200.2'});ok(paid,'luna-typesafe');return `${drawn} free drawings against the 1,000 cap (free pool counter ${load}${drawn>1000?`: ${drawn-1000} in flight as it filled got through`:''}; ${errors.length-odd.length} more refused daily_limit${odd.length?`; ${odd.length} failed on their own and gave their place back: ${odd.join(',')}`:''}); the next free one: 503 daily_limit; a paid one: drawn`;});
check(R22,'breaker: free monthly credits pause at $60, paid never wait',async l=>{const w=await l.boot();await w.db.prepare('INSERT INTO limits(key,count,expires) VALUES(?,60000000,?)').bind(`spend:free:${month(w.now())}`,Math.floor(w.now()/1000)+86400).run();
 const p=await person(w,{source:'free',account:true}),d=await draw(w,p,{document:doc});refused(d,503,'free_paused');assert.equal(w.count(O),0);const q=await person(w,{source:'subscription'});ok(await draw(w,q,{document:doc}),'luna-typesafe');return `free: 503 free_paused ("${d.result.error}"); paid draws`;});
check(R22,'breaker: founding credits pause at $100 on Espresso only',async l=>{const w=await l.boot();await w.db.prepare('INSERT INTO limits(key,count,expires) VALUES(?,100000000,?)').bind(`spend:founding:${month(w.now())}`,Math.floor(w.now()/1000)+86400).run();
 const e=await person(w,{source:'bonus',credits:10}),d=await draw(w,e,{document:doc});refused(d,503,'free_paused');assert.match(d.result.error,/90 days keep running/);
 const p=await person(w,{source:'bonus',credits:10,tier:'latte',grantExpires:w.now()+5*DAY});const ok2=await draw(w,p,{document:doc});ok(ok2,'luna-typesafe');const [j]=await jobs(w,p.wallet);assert.equal(j.grant_id,`bonus:${p.wallet}`);return `Espresso: 503 free_paused; Latte: drew from its founding grant`;});
// The two values above seed the month's spend; this one shows drawings make it. Each free or founding drawing on Espresso adds
// what it cost to its pool, and the one that takes the pool past its budget pauses the next.
check(R22,'breaker: each drawing adds its cost to its pool, and the one that passes the budget trips it',async l=>{const w=await l.boot(),seen:string[]=[];
 for(const [pool,usd,who] of [['free',60,{source:'free',account:true}],['founding',100,{source:'bonus',credits:10}]] as const){const key=`spend:${pool}:${month(w.now())}`,spent=async()=>(await w.db.prepare('SELECT count FROM limits WHERE key=?').bind(key).first<{count:number}>())!.count;
  await w.db.prepare('INSERT INTO limits(key,count,expires) VALUES(?,?,?)').bind(key,usd*1e6-1,Math.floor(w.now()/1000)+86400).run();const p=await person(w,who);ok(await draw(w,p,{document:doc}),'luna-typesafe');
  const [j]=await jobs(w,p.wallet),after=await spent();assert.ok(Number(j.cost_micros)>0);assert.equal(after-(usd*1e6-1),Number(j.cost_micros),`${pool}: the pool rose by ${after-(usd*1e6-1)} micros for a drawing that cost ${j.cost_micros}`);
  refused(await draw(w,p,{document:doc}),503,'free_paused');seen.push(`${pool}: $${usd} less 1 µ$, a drawing added its ${j.cost_micros} µ$, the next 503 free_paused`);}
 return seen.join('; ');});
// A drawing that fails after the providers billed it gives its credit back, but what it cost still counts against its pool:
// Haiku, its repair and Luna all invalid, then a visitor who leaves mid-stream, each adds exactly what it billed.
check(R22,'breaker: a failed drawing that billed adds what it billed to its pool (free and founding)',async l=>{const w=await l.boot(on,{mocks:{luna:b=>luna(b,{graphJson:'{"nodes":[]}'})}}),seen:string[]=[];
 for(const [pool,who] of [['free',{source:'free',account:true}],['founding',{source:'bonus',credits:10}]] as const){const key=`spend:${pool}:${month(w.now())}`,spent=async()=>Number((await w.db.prepare('SELECT count FROM limits WHERE key=?').bind(key).first<{count:number}>())?.count??0);
  const p=await person(w,who);await me(w,p);const before=await spent(),left=await credits(w,p.wallet);
  l.play([{text:invalidIr},{text:invalidIr}]);const bad=await draw(w,p,{document:doc});assert.equal(bad.result.code,'invalid',`${bad.status} ${bad.result.code} ${bad.result.error}`);
  l.play([{text:ir,delayMs:300}]);await draw(w,p,{document:doc},{leave:true});
  const failed=await jobs(w,p.wallet),billed=failed.reduce((n,j)=>n+Number(j.cost_micros),0),after=await spent();
  assert.deepEqual(failed.map(j=>[j.status,j.error]),[['failed','cancelled'],['failed','invalid']]);assert.ok(failed.every(j=>Number(j.cost_micros)>0),`each failure billed: ${failed.map(j=>j.cost_micros).join(', ')}`);
  assert.equal(after-before,billed,`${pool}: the pool rose by ${after-before} µ$ for failures that billed ${billed} µ$`);assert.equal(await credits(w,p.wallet),left,'both credits came back');
  seen.push(`${pool}: all invalid (${failed[1].cost_micros} µ$) and left mid-stream (${failed[0].cost_micros} µ$): pool ${before} → ${after} µ$ (+${after-before}), credits ${left} → ${await credits(w,p.wallet)}`);}
 return seen.join('; ');});
same(R22,`breaker: instant imports never pause (${ENGINE_NAME})`,BROWSER_ROW,/breaker has tripped/);
for(const [tier,n] of [[undefined,1],['latte',3],['affogato',5]] as const)check(R22,`tabs: ${tier??'espresso'} draws ${n} at once, the next is refused`,l=>atOnce(l,{CHECKOUT_ENABLED:'true'},tier,n));
same(R22,'tabs: 5 when payments are not ready','PAYMENTS_ENABLED, CHECKOUT_ENABLED (SALES_OPEN)',/5 tabs/);
same(R22,`tabs: the next tab locks with an upgrade prompt (${ENGINE_NAME})`,BROWSER_ROW,/upgrade dialog/);
check(R22,'editing: Espresso view-only, paid plans full',async l=>{const w=await l.boot();const r=await Promise.all([undefined,'latte','affogato'].map(async t=>(await me(w,await person(w,{tier:t as 'latte',account:true}))).body.entitlements.edit));assert.deepEqual(r,[false,true,true]);return `entitlements.edit ${r.join('/')} from /api/me`;});
same(R22,`editing: the studio gates Espresso and lets Latte edit (${ENGINE_NAME})`,BROWSER_ROW,/editing/);
// Section 7's plan gates add projects and Customize to editing: Espresso is view-only there too.
same(R22,`projects and Customize: Espresso gets the upgrade prompt, Latte opens Customize and a blank canvas (${ENGINE_NAME})`,BROWSER_ROW,/^projects and Customize/);
notApplicable(R22,'Compose and private packs (P6)','Phase 6 work that does not exist yet: the menu lists "Compose your own shape" under Later (lib/commerce/features.ts), and no route, entitlement or studio gate reads a Compose or private-pack setting.');
const pngFile=(()=>{const crc=(b:Buffer)=>{let c=0xffffffff;for(const n of b){c^=n;for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;}return (c^0xffffffff)>>>0;};const chunk=(type:string,data:Buffer)=>{const t=Buffer.from(type),len=Buffer.alloc(4),sum=Buffer.alloc(4);len.writeUInt32BE(data.length);sum.writeUInt32BE(crc(Buffer.concat([t,data])));return Buffer.concat([len,t,data,sum]);};
 const head=Buffer.alloc(13);head.writeUInt32BE(1200);head.writeUInt32BE(627,4);head[8]=8;head[9]=2;const pixels=Buffer.alloc((1200*3+1)*627,240);for(let i=0;i<627;i++)pixels[i*(1200*3+1)]=0;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]);})();
check(R22,'badge: Espresso shares carry it, paid shares, embeds and README images do not',async l=>{const w=await l.boot();const p=project(sample),body={publish:true,project:p,routes:edgeRoutes(p.architecture,p.positions),preview:`data:image/png;base64,${pngFile.toString('base64')}`};const seen:string[]=[];
 for(const tier of [undefined,'latte','affogato'] as const){const who=await person(w,{tier,account:true});const r=await api(w,'/api/shares',{body,cookie:who.cookie,ip:`192.0.2.${seen.length+1}`});assert.equal(r.status,201,JSON.stringify(r.body));
  const pages=await Promise.all([`/s/${r.body.id}`,`/e/${r.body.id}`,`/s/${r.body.id}/animated.svg`].map(async x=>(await fetch(w.origin+x)).text()));const marked=pages.map(t=>t.includes('Made with'));assert.deepEqual(marked,tier?[false,false,false]:[true,true,true],`${tier??'espresso'}: page, embed, README`);seen.push(`${tier??'espresso'} ${marked.map(Number).join('')}`);}
 return `"Made with" on page/embed/README: ${seen.join('; ')}`;});
same(R22,`badge: an Espresso SVG download carries it, a Latte one does not (${ENGINE_NAME})`,BROWSER_ROW,/^badge:/);

const R23=row('Instant imports');
same(R23,`9 formats draw with 0 calls to /api/generate while paused (${ENGINE_NAME})`,BROWSER_ROW,/instant imports: 9 formats/);
same(R23,`Mermaid draws with 0 calls to /api/generate while the free-pool breaker has tripped (${ENGINE_NAME})`,BROWSER_ROW,/breaker has tripped/);

// --- recommendation §11 (the Phase 0 gate) and Phase 1 exit criterion 5 ----------------------------------------------
const X=row('Recommendation §11: inputs, plans and assertions');
check(X,'inputs: README from GitHub, drawn by Claude',async l=>{const w=await l.boot(on);const p=await person(w);const g=await api(w,'/api/github',{body:{url:'github.com/octocat/Hello-World'},token:'pass:github'});assert.equal(g.status,200);l.play([{text:ir}]);const d=await draw(w,p,{document:g.body.document});ok(d,'claude-compact');return `README ${String(g.body.document).length} chars → ${d.result.provider}; ${calls(w)}`;});
check(X,'plans: anonymous cannot spend',async l=>{const w=await l.boot(on);const d=await draw(w,{cookie:''},{document:doc});assert.equal(d.status,401);assert.equal(w.count(A)+w.count(O),0);return `401 "${d.result.error}"`;});
check(X,'plans: Espresso draws from founding, then free monthly credits',async l=>{const w=await l.boot();const end=Date.UTC(new Date(w.now()).getUTCFullYear(),new Date(w.now()).getUTCMonth()+1,1),p=await person(w,{source:'bonus',credits:1,account:true,grantExpires:Math.min(w.now()+5*DAY,end-3600000)});ok(await draw(w,p,{document:doc}),'luna-typesafe');ok(await draw(w,p,{document:doc},{token:''}),'luna-typesafe');
 const used=(await jobs(w,p.wallet)).map(j=>j.grant_id?.split(':')[0]);assert.deepEqual(used,['free','bonus']);return `grants used, oldest first: ${used.reverse().join(' → ')}`;});
check(X,'assertions: the provider label is recorded on each job, and cost_micros is within 5% of the usage math',async l=>{const w=await l.boot(on);const p=await person(w);l.play([{text:ir}]);ok(await draw(w,p,{document:doc}),'claude-compact');const [u]=l.usage(),[cj]=await jobs(w,p.wallet);
 const w2=await l.boot();const q=await person(w2);ok(await draw(w2,q,{document:doc}),'luna-typesafe');const [lj]=await jobs(w2,q.wallet);
 near(Number(cj.cost_micros),listCost('claude-haiku-5-5',u)*1e6,.05,'Claude');near(Number(lj.cost_micros),lunaCost({input_tokens:3000,input_tokens_details:{cached_tokens:2000},output_tokens:800})*1e6,.05,'Luna');assert.deepEqual([cj.provider,lj.provider],['claude','luna']);
 return `claude job ${cj.cost_micros} µ$ (list ${Math.round(listCost('claude-haiku-5-5',u)*1e6)}), luna job ${lj.cost_micros} µ$`;});
// About 20,000 tokens of input: Haiku's first attempt fits $0.005, its repair no longer does.
const bigDoc=`${doc}\n${Array.from({length:1400},(_,i)=>`Step ${i}: the API service writes order ${i} to Postgres.`).join('\n')}`.slice(0,40000);
check(X,'assertions: nothing is spent after a BudgetExceeded',async l=>{const w=await l.boot({...on,GENERATION_BUDGET_USD:'0.005'});const p=await person(w);l.play([{text:invalidIr,output:'max'},{text:ir}]);const before=await credits(w,p.wallet),d=await draw(w,p,{document:bigDoc});
 assert.ok(d.result.error,`${d.result.provider}`);assert.equal(w.count(O),0,'no Luna after the budget stopped it');assert.equal(l.bodies().length,1,'no repair');assert.match(await logs(w,/generation_failed[\s\S]*name: 'BudgetExceeded'/),/generation_failed[\s\S]*name: 'BudgetExceeded'/);assert.equal(await credits(w,p.wallet),before);const [j]=await jobs(w,p.wallet);assert.ok(Number(j.cost_micros)>0);
 return `Haiku spent ${j.cost_micros} µ$ then the repair did not fit: ${d.result.code}; ${calls(w)}; credit released`;});
check(X,'assertions: the credit is refunded on every failure path',async l=>{const seen:string[]=[];const down=()=>Response.json({error:{message:'mock down'}},{status:500});
 const paths:[string,Record<string,string>,Scene[],Partial<{luna:(b:LunaBody)=>Response|Promise<Response>}>,Record<string,unknown>,boolean][]=[['both providers down',on,[{status:529,type:'overloaded_error'}],{luna:down},{document:doc},false],
  ['Claude and Luna both invalid',on,[{text:invalidIr},{text:invalidIr}],{luna:b=>luna(b,{graphJson:'{"nodes":[]}'})},{document:doc},false],['OpenAI out of credit',{},[],{luna:()=>Response.json({error:{code:'insufficient_quota',message:'quota'}},{status:429})},{document:doc},false],
  ['a picture that is not a diagram',{},[],{luna:b=>luna(b,{seen:'NO DIAGRAM FOUND'})},{image},false],['the visitor leaves mid-draw',on,[{text:ir,delayMs:300}],{},{document:doc},true]];
 for(const [name,vars,scenes,mocks,body,leave] of paths){const w=await l.boot(vars,{mocks});const p=await person(w);l.play(scenes);const before=await credits(w,p.wallet),d=await draw(w,p,body,{leave});const [j]=await jobs(w,p.wallet);
  assert.equal(j?.status,'failed',`${name}: ${JSON.stringify(d.result).slice(0,200)}`);assert.equal(await credits(w,p.wallet),before,`${name}: credit kept`);seen.push(`${name}: ${leave?'left':d.result.code} (${j.error})`);}
 return `credits unchanged on ${seen.join('; ')}`;});
same(X,'assertions: the per-credit cap holds across attempts (the budget stops the chain)',X,/nothing is spent after a BudgetExceeded/);
same(X,'assertions: the per-credit cap holds across attempts (a paid chain that would pass $0.08 is trimmed)','Budget caps',/60,000-character document/);
same(X,'assertions: the per-credit cap holds across attempts (the third call is trimmed by what the first two spent)','Budget caps',/trimmed by what the reading and the extraction spent/);
check(X,'assertions: free credits once per account per month, across two identities',async l=>{const dir=`${OUT}/state/free-month`;rmSync(dir,{recursive:true,force:true});const at=(clock:number,fresh=false)=>l.boot(signin,{clock,persist:dir,fresh,mocks:{people}});
 let w=await at(0,true);const a=await oauth(w,'github','gh'),b=await oauth(w,'google','gg');const wallet=(await w.db.prepare("SELECT wallet_id FROM accounts WHERE github_id='4242' AND google_id IS NOT NULL").first<{wallet_id:string}>())?.wallet_id;assert.ok(wallet,'Google linked to the GitHub account');
 await Promise.all([a,b,a,b,a,b,a,b].map(x=>me(w,x)));let free=(await grants(w,wallet)).filter(g=>g.source==='free');assert.equal(free.length,1,'one grant for both identities and 8 racing reads');
 const t0=w.now();w=await at(addMonths(Date.UTC(new Date(t0).getUTCFullYear(),new Date(t0).getUTCMonth(),1),1)+DAY-t0);
 await Promise.all([a,b].map(x=>me(w,x)));free=(await grants(w,wallet)).filter(g=>g.source==='free');assert.equal(free.length,2);const m=(await me(w,a)).body;assert.equal(m.balance,13,'3 this month + 10 founding');
 return `GitHub and Google (same verified email) share one account: ${free.map(g=>g.payment_id.split(':').pop()).join(', ')}; balance next month ${m.balance}`;});
same(X,'assertions: the bonus expires at 90 days','Plan gates',/^founding:/);
same(X,'assertions: rollover caps at 2x the allowance','Plan gates',/rollover: (latte|affogato) caps/);
same(X,'assertions: upgrades go through changePlan and never open a second subscription','Dodo lifecycle',/upgrade/);
same(X,'Luna faults: ok, down','OPENAI_API_KEY (Luna)',/./);
same(X,'plans: Affogato with the Sonnet cap exhausted','CLAUDE_ESCALATION_MODEL',/affogato with the month/);
// The rest of §11, each item against the rows that run it.
same(X,'switch values: MODEL_PROVIDER luna | claude','MODEL_PROVIDER',/./);same(X,'switch values: CLAUDE_MODEL unset | unknown | claude-opus-5-5','CLAUDE_MODEL',/^(unset|unpriced|unknown|claude-opus)/);
same(X,'switch values: CLAUDE_ESCALATION_MODEL unset | claude-sonnet-5-5 | claude-opus-5-5 | unknown','CLAUDE_ESCALATION_MODEL',/./);same(X,'switch values: EXTRACTOR legacy | compact','EXTRACTOR, TYPESAFE_API_KEY',/^(legacy|compact)/);same(X,'switch values: CLAUDE_CACHE_TTL 5m | 1h','CLAUDE_CACHE_TTL',/^(1h|5m)/);
same(X,'inputs: text','MODEL_PROVIDER',/./);same(X,'inputs: lesson (EXPLAIN=staff, an admin)','EXPLAIN, DEPICT, EXPLAINERS',/^R21-(staff-admin|on|script):/);same(X,'inputs: image','CLAUDE_VISION',/./);same(X,`inputs: an instant import makes 0 model calls (${ENGINE_NAME})`,BROWSER_ROW,/^instant imports/);
same(X,'Claude faults: 400, 429, 500/529, refusal, max_tokens, timeout, invalid IR, client abort mid-stream','Claude fault matrix',/./);
same(X,'plans: Espresso with the free pool exhausted, and the paid pool while it is saturated','Plan gates',/^pools:/);same(X,'plans: Espresso with the breaker tripped','Plan gates',/^breaker:/);
same(X,'assertions: Sonnet is never called for Espresso','CLAUDE_ESCALATION_MODEL',/Espresso gets 0 Sonnet/);same(X,'assertions: Luna is called on Claude 429/5xx/refusal/timeout','Claude fault matrix',/^(429|500|529|refusal|timeout)/);

const P1=row('Phase 1 exit criterion 5');
same(P1,'Sonnet is called 0 times for Espresso','CLAUDE_ESCALATION_MODEL',/Espresso gets 0 Sonnet/);same(P1,'Sonnet is called 0 times for Espresso, whatever CLAUDE_MODEL says','CLAUDE_MODEL',/on Espresso: Haiku leads/);
same(P1,'the free grant is issued once per account per month across two linked identities',X,/two identities/);
same(P1,'rollover caps at 80 and 300','Plan gates',/rollover: (latte|affogato) caps/);
same(P1,'a paid request reserves while 1,000 free jobs saturate the free pool','Plan gates',/1,000 free jobs/);
same(P1,'pools, breaker, Turnstile, plan gates and Dodo states green','Plan gates',/./);same(P1,'Turnstile rows green','Turnstile',/./);same(P1,'Dodo states green','Dodo lifecycle',/./);

// --- run ------------------------------------------------------------------------------------------------------------
function clean(){const env={...process.env};for(const k of Object.keys(env))if(/KEY|TOKEN|SECRET|BUSINESS_ID|ACCOUNT_ID|CLIENT_ID|BASE_URL|^DODO_|^ANTHROPIC_|^OPENAI_|^CLOUDFLARE_|^CF_|^RESEND_|^GITHUB_|^GOOGLE_|^TYPESAFE_/.test(k))delete env[k];return env;}
// The Worker reads process.env as a fallback for settings, so a key in this shell must never reach it.
const scrubbed=clean();for(const k of Object.keys(process.env))if(!(k in scrubbed))delete process.env[k];process.env.WRANGLER_SEND_METRICS='false';
mkdirSync(OUT,{recursive:true});
const todo=checks.filter(c=>ONLY.test(`${c.row} ${c.value}`));
const lanes:Lane[]=await Promise.all(Array.from({length:JOBS},async(_,i)=>{const claude=await anthropicMock();const l:Lane={port:PORT+i,claude,odd:[],
 async boot(vars={},o={}){if(l.worker){l.odd.push(...l.worker.unexpected());await l.worker.dispose();l.worker=undefined;}claude.play([{text:ir}]);if(!o.persist||o.fresh!==false)claude.reset();l.worker=await boot({port:l.port,claude,vars,...o});return l.worker;},
 play:s=>claude.play(s),bodies:()=>claude.seen.map(x=>x.body),usage:()=>claude.seen.flatMap(x=>x.usage?[x.usage]:[])};return l;}));
let next=0;const started=Date.now();
await Promise.all(lanes.map(async l=>{for(;next<todo.length;){const c=todo[next++],t=Date.now();l.odd=[];
 try{const evidence=await Promise.race([c.run(l),sleep(240000).then(()=>{throw new Error('timed out after 240 s');})]);if(l.worker)l.odd.push(...l.worker.unexpected());assert.deepEqual(l.odd,[],'outbound calls to unmocked hosts');c.result='pass';c.evidence=evidence;}
 // A failed fetch says why only in its cause (a refused or reset connection to the local Worker, say).
 catch(e){c.result='fail';c.evidence=(e instanceof Error?`${e.message}${e.cause?` (${e.cause instanceof Error?`${(e.cause as {code?:string}).code??e.cause.name}: ${e.cause.message}`:String(e.cause)})`:''}`:String(e)).replace(/\s+/g,' ').slice(0,600);}
 finally{if(l.worker){await l.worker.dispose().catch(()=>{});l.worker=undefined;}c.ms=Date.now()-t;console.log(`${c.result==='pass'?'pass':'FAIL'}  ${c.row} | ${c.value} (${(c.ms/1000).toFixed(1)} s)${c.result==='pass'?'':`\n      ${c.evidence}`}`);}}}));
for(const l of lanes)l.claude.close();
// The browser pass: its own Worker and browser (ENGINE), after the API checks. It reports the engine and version it ran.
let browser:{name:string;result:Result;evidence:string}[]=[];
if(!process.argv.includes('--no-browser')&&ONLY.test(BROWSER_ROW)){rmSync(`${OUT}/browser.json`,{force:true});const run=spawnSync(process.execPath,['--import','tsx','scripts/check-switches-browser.mjs','--port',String(PORT+JOBS),'--out',OUT,...process.argv.includes('--shots')?['--shots',arg('--shots','')]:[]],{stdio:'inherit',env:clean()});
 try{const report=JSON.parse(readFileSync(`${OUT}/browser.json`,'utf8')) as {engine?:string;version?:string;results:typeof browser};browser=report.results;
  browser.unshift(report.engine===ENGINE?{name:'the engine that ran',result:'pass',evidence:`${ENGINE_NAME} ${report.version}`}:{name:'the engine that ran',result:'fail',evidence:`the pass reported ${report.engine??'no engine'}, not ${ENGINE}`});}catch{browser=[];}
 // A pass that stopped part-way (a Worker that did not boot, a crash) fails, whatever it wrote before it stopped.
 if(run.status!==0&&!browser.some(b=>b.result==='fail'))browser.push({name:'browser pass',result:'fail',evidence:`check-switches-browser exited ${run.status??run.signal} after ${browser.length} checks`});}
const OTHERS=`Browser pass (${Object.values(ENGINE_NAMES).filter(n=>n!==ENGINE_NAME).join(', ')})`;order.push(BROWSER_ROW,OTHERS);
const table:{row:string;value:string;result:Result;evidence:string}[]=[...todo.map(c=>({row:c.row,value:c.value,result:c.result!,evidence:c.evidence!})),...browser.map(b=>({row:BROWSER_ROW,value:b.name,result:b.result,evidence:b.evidence}))];
// The matrix asks for three engines; only Chromium is installed here, so the others are reported, never claimed.
// Waived by the founder on 16 Oct 2026: Chromium runs here, and Safari is checked by hand before sales open
// (docs/ops/environments.md, Safari checklist). Waived is never counted as a pass.
const WAIVER=`Waived by the founder on 16 Oct 2026: the Chromium pass is automated and Safari is checked by hand before sales open (docs/ops/environments.md, "Safari checklist"). ${ENGINE==='chromium'?'Only Chromium is installed on this machine.':`This run's browser pass used ${ENGINE_NAME} (ENGINE=${ENGINE}).`}`;
if(ENGINE==='chromium')table.push({row:OTHERS,value:'the browser checks in WebKit and Firefox',result:'waived',evidence:WAIVER});
// A WebKit or Firefox pass leaves the other of the two waived, and Chromium, which the waiver does not cover, not run.
else for(const [id,name] of Object.entries(ENGINE_NAMES))if(id!==ENGINE)table.push({row:OTHERS,value:`the browser checks in ${name}`,...id==='chromium'?{result:'not-run' as Result,evidence:`This run's browser pass used ${ENGINE_NAME} (ENGINE=${ENGINE}); the Chromium run of check:switches is the gate, so this run exits 1.`}:{result:'waived' as Result,evidence:WAIVER}});
for(const s of links){const from=table.filter(t=>t.row===s.from&&s.fromValue.test(t.value));table.push({row:s.row,value:s.value,result:!from.length?'not-run':from.some(t=>t.result==='fail')?'fail':from.every(t=>t.result==='pass')?'pass':'not-run',evidence:from.length?`as ${s.from}: ${from.map(t=>`${t.value} (${t.result})`).join('; ')}`.slice(0,600):`${s.from} did not run`});}
for(const a of absent)table.push({row:a.row,value:a.values,result:'not-applicable',evidence:a.reason});
const rows=order.map(name=>{const values=table.filter(t=>t.row===name);const result:Result=!values.length?'not-run':values.some(v=>v.result==='fail')?'fail':values.every(v=>v.result==='waived')?'waived':values.every(v=>v.result==='not-applicable'||v.result==='waived')?'not-applicable':values.some(v=>v.result==='not-run')?'not-run':'pass';return {row:name,result,values};});
const build=readFileSync('dist/server/BUILD_ID','utf8').trim();
writeFileSync(`${OUT}/matrix.json`,JSON.stringify({build,at:new Date().toISOString(),seconds:Math.round((Date.now()-started)/1000),rows},null,1));
console.log('\n'+rows.map(r=>`${r.result.padEnd(14)} ${r.row}  (${r.values.filter(v=>v.result==='pass').length}/${r.values.length} values pass)`).join('\n'));
// The gate passes only when every value ran: one that did not (--no-browser, a browser pass cut short, an engine not
// installed) leaves it INCOMPLETE, which exits 1 like a failure. --only runs a part, so only its failures count.
const failed=table.filter(t=>t.result==='fail'),missing=process.argv.includes('--only')?[]:table.filter(t=>t.result==='not-run');
console.log(`\n${failed.length?'FAIL':missing.length?'INCOMPLETE':'PASS'}: ${table.filter(t=>t.result==='pass').length} values pass, ${failed.length} fail, ${table.filter(t=>t.result==='not-run').length} not run, ${table.filter(t=>t.result==='not-applicable').length} not applicable, ${table.filter(t=>t.result==='waived').length} waived, across ${rows.length} rows, in ${Math.round((Date.now()-started)/1000)} s on build ${build}. Table: ${OUT}/matrix.json`);
if(missing.length)console.log(`Not run: ${missing.map(t=>`${t.row} | ${t.value}`).join('; ')}`);
process.exit(failed.length||missing.length||!existsSync(`${OUT}/matrix.json`)?1:0);
