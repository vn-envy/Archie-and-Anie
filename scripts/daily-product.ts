import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {build} from 'esbuild';
import {anthropicMock,isLessonDraft,lessonScenes,type Body} from './anthropic-mock.ts';
import {FFMPEG,probe} from '../marketing/explainers/tools/lib.mjs';
import {generateLessonWithFallback,stages} from '../lib/architecture/provider.ts';
import {draftWithFallback,parseLessonBody,scriptDocument,type LessonInput} from '../lib/architecture/lesson.ts';
import {finishExplain,type IconReport} from '../lib/ir/explain.ts';
import {budgetFrom} from '../lib/architecture/budget.ts';
import {claudeCost,claudeTokens,type ClaudeConfig} from '../lib/architecture/claude.ts';
import {LUNA_MODEL} from '../lib/architecture/luna.ts';
import {ai} from '../lib/commerce/offer.ts';
import {nodeIcon} from '../lib/architecture/icon-catalog.ts';
import {renderSvg} from '../lib/architecture/render.ts';
import {strictKitArt} from '../lib/architecture/kit-art.ts';
import {parseProject,project} from '../lib/studio/project.ts';
import {surfaceCopy} from '../lib/studio/copy.ts';
import type {VideoPreset} from '../lib/studio/video-layout.ts';
import type {Architecture} from '../lib/architecture/model.ts';
import type {Daily} from './lib/daily-harness.ts';
import type Anthropic from '@anthropic-ai/sdk';

/** The product, end to end, on one lesson, with no hand edits: what a viewer gets who types a topic (or pastes a script)
 *  into lesson mode on Espresso, then saves the project and downloads the SVG, the PNG and the story as MP4. For the daily
 *  explainer session, which makes the same topic with the marketing kit, so the two can be compared.
 *  The lesson runs the route's own functions as POST /api/generate does (app/api/generate/route.ts; eval-lesson.ts runs
 *  the same): parseLessonBody, draftWithFallback (a topic only), generateLessonWithFallback at resolver profile 2 in the
 *  time the draft left, finishExplain, under the Espresso cap ($0.05, offer.ai.perCreditUsd). Claude Haiku 5.5 leads, as
 *  Espresso always gets it, through the product's client (claude.ts) with baseURL pinned (never the SDK's
 *  ANTHROPIC_BASE_URL); anthropic only: OPENAI_API_KEY is removed and every request but Claude's Messages API is refused
 *  before it is sent, so GPT-6 Luna (the fallback) and TypeSafe are never called. A Claude failure ends the run with
 *  nothing drawn, and the README says so.
 *  Then the studio's own steps: project() as a new tab makes it (page theme dark unless --theme light), the editable
 *  project as the studio saves it (JSON.stringify(project, null, 2), reopened with parseProject), the SVG as its
 *  Download menu renders it (Espresso: badge on), and in headless Chromium (playwright-core, the way
 *  check-shapes-browser.mjs runs lib/studio/video-export.ts) the PNG through raster.ts and the MP4s through exportVideo
 *  with the video dialog's options (badge, sound) in its 9:16 and 16:9 presets, each saved by saveAsset as a download.
 *  The page is served under the product's origin from this checkout (the brand art from public/; /sfx answers 404 as
 *  production's SOUND_SOURCE=synth does); nothing leaves the machine but the Claude calls. Never deploys, publishes a
 *  share or touches D1 or R2.
 *  --out gets project.archie.json, lesson.ir, script.txt (the lines the diagram cites), diagram.svg, diagram.png,
 *  story-9x16.mp4, story-16x9.mp4, run.json and README.md (input, model and provider, every Claude call's tokens and
 *  cost, time per stage, every node's icon, status and evidence line, the subject, the videos' probe, and an empty
 *  section for the comparison with the kit version).
 *  --mock answers with scripts/anthropic-mock.ts (the vaccine lesson's fixture draft and IR, whatever the topic): no key,
 *  no network, no spend.
 *    node --import tsx scripts/daily-product.ts --live|--mock --topic "<topic>" | --script <file> --out <dir> [--theme dark|light]
 *  playwright-core comes from PW_ROOT, else the main clone's marketing/explainers (its npm ci; this checkout may be a
 *  worktree of it), else this checkout's; Chromium from CHROME, else playwright's own (PLAYWRIGHT_BROWSERS_PATH), else
 *  /opt/pw-browsers/chromium-1194. ffmpeg (FFMPEG, default /usr/local/bin/ffmpeg) probes the MP4s. All of them, the
 *  exporters' bundle and the page are made ready before the first Claude call, so a missing one costs nothing. Each
 *  export gets 10 minutes and the run 14, so it always ends with a README. */
const arg=(k:string)=>{const i=process.argv.indexOf(k);return i<0?undefined:process.argv[i+1];};
const live=process.argv.includes('--live'),mock=process.argv.includes('--mock'),topic=arg('--topic'),scriptFile=arg('--script'),theme=arg('--theme')??'dark',outArg=arg('--out');
if(live===mock||!topic===!scriptFile||!outArg||!['dark','light'].includes(theme)){console.error('usage: node --import tsx scripts/daily-product.ts --live|--mock --topic "<topic>" | --script <file> --out <dir> [--theme dark|light]');process.exit(2);}
const ROOT=path.resolve(import.meta.dirname,'..'),out=path.resolve(outArg),started=Date.now(),at=new Date().toISOString();
mkdirSync(out,{recursive:true});
// Anthropic only. The key is read once, then every key leaves the environment, so Chromium and ffmpeg never inherit one.
const keyName=live?['ANTHROPIC_API_KEY','STAGING_ANTHROPIC_API_KEY'].find(k=>process.env[k]?.trim()):'mock',apiKey=live?process.env[keyName??'']?.trim()??'':'mock-key';
for(const k of ['OPENAI_API_KEY','TYPESAFE_API_KEY','ANTHROPIC_API_KEY','STAGING_ANTHROPIC_API_KEY','ANTHROPIC_BASE_URL','ANTHROPIC_AUTH_TOKEN'])delete process.env[k];
const mocked=mock?await anthropicMock():null,L=lessonScenes(path.join(ROOT,'scripts/fixtures/lesson'));
const claude:ClaudeConfig={apiKey,model:'claude-haiku-5-5',baseURL:mocked?.baseURL??'https://api.anthropic.com',cache:'1h',vision:true,rescue:null};
// Node's fetch ignores HTTPS_PROXY unless NODE_USE_ENV_PROXY=1 (Node 22.21 and later): behind a proxy, Claude is then unreachable.
const proxyNote=live&&(process.env.HTTPS_PROXY||process.env.https_proxy)&&process.env.NODE_USE_ENV_PROXY!=='1'?'HTTPS_PROXY is set but NODE_USE_ENV_PROXY is not 1, so Node\'s fetch ignores the proxy and may not reach Claude: run with NODE_USE_ENV_PROXY=1.':'';
if(proxyNote)console.warn(proxyNote);

const times:{stage:string;s:number}[]=[];
async function timed<T>(stage:string,f:()=>Promise<T>|T):Promise<T>{const t=Date.now();console.log(`${stage}…`);try{return await f();}finally{times.push({stage,s:(Date.now()-t)/1000});}}

// Every Claude call, read from a clone of its response (as eval-lesson's tap does): status, model, stop_reason, usage.
type Call={stage:string;model:string;status:number;stop:string|null;usage:Anthropic.Usage|null;error?:string;ms:number};
const calls:Call[]=[],reads:Promise<void>[]=[],warned:string[]=[],real=globalThis.fetch,warn=console.warn,said=(e:unknown)=>String((e as Error)?.message??e).slice(0,200);
globalThis.fetch=(async(input:string|URL|Request,init?:RequestInit)=>{
 const url=input instanceof Request?input.url:String(input);
 if(!url.startsWith(`${claude.baseURL}/v1/messages`))throw new Error(`The daily product run calls only Claude's Messages API; ${new URL(url).host} refused.`);
 let body:Body|undefined;try{body=JSON.parse(String(init?.body));}catch{/* labelled extract */}
 const c:Call={stage:body&&isLessonDraft(body)?'draft':body?.messages?.[0]?.content?.some(b=>b.text?.startsWith('Your previous answer could not be used'))?'repair':'extract',model:body?.model??'',status:0,stop:null,usage:null,ms:0},t=Date.now();calls.push(c);
 const r=await real(input,init).catch((e:unknown)=>{c.error=said(e);c.ms=Date.now()-t;throw e;});
 c.status=r.status;reads.push(read(r.clone(),c).catch((e:unknown)=>{c.error??=said(e);}).finally(()=>{c.ms=Date.now()-t;}));
 return r;
}) as typeof fetch;
async function read(r:Response,c:Call){
 const text=await r.text();
 if(!(r.headers.get('content-type')??'').includes('event-stream')){const j=JSON.parse(text);c.usage=j.usage??null;c.stop=j.stop_reason??null;c.model=j.model??c.model;if(j.error)c.error=`${j.error.type}: ${j.error.message}`.slice(0,200);return;}
 for(const l of text.split('\n')){if(!l.startsWith('data:'))continue;let e;try{e=JSON.parse(l.slice(5));}catch{continue;}
  if(e.type==='message_start'){c.usage={...e.message.usage};c.model=e.message.model??c.model;}
  else if(e.type==='message_delta'){c.stop=e.delta?.stop_reason??null;if(c.usage)Object.assign(c.usage,Object.fromEntries(Object.entries(e.usage??{}).filter(([,v])=>v!=null)));}
  else if(e.type==='error')c.error=`${e.error?.type}: ${e.error?.message}`.slice(0,200);}
}
// fellBack's line is the one place the product says why Claude failed before it turns to Luna.
console.warn=(...a:unknown[])=>{if(/ fell back to /.test(String(a[0])))warned.push(String(a[0]).slice(0,300));warn(...a);};

const sha=(b:Buffer|string)=>createHash('sha256').update(b).digest('hex');
const write=(f:string,b:Buffer|string)=>{writeFileSync(path.join(out,f),b);files.push(f);};
type Video=Awaited<ReturnType<Daily['mp4']>>&{file:string;probe:{duration:number;width:number;height:number;fps:number;vcodec:string|null;acodec:string|null}};
const files:string[]=[],videos:Video[]=[],pageErrors:string[]=[],failed=(e:unknown,stage:string)=>({stage,name:(e as Error)?.name??'Error',message:said(e)});
const within=<T,>(p:Promise<T>,ms:number,what:string)=>{let t:NodeJS.Timeout|undefined;
 return Promise.race([p,new Promise<never>((_,j)=>{t=setTimeout(()=>j(new Error(`${what} did not finish in ${Math.round(ms/1000)} s (each export has 10 minutes, the whole run 14)`)),ms);})]).finally(()=>clearTimeout(t));};
const ORIGIN='https://archieanie.app';

// 0. Before any Claude call: everything the exports need, up to the studio's exporters loaded in Chromium.
async function preflight(){
 const common=spawnSync('git',['rev-parse','--path-format=absolute','--git-common-dir'],{cwd:ROOT,encoding:'utf8'}).stdout?.trim(),clone=common?path.dirname(common):ROOT;
 const pw=(()=>{for(const d of [process.env.PW_ROOT,path.join(clone,'marketing/explainers'),path.join(ROOT,'marketing/explainers'),ROOT])if(d)try{return createRequire(path.join(path.resolve(d),'package.json'))('playwright-core');}catch{/* next */}
  throw new Error('playwright-core not found: run npm ci in the clone\'s marketing/explainers (DAILY.md step 0), or set PW_ROOT to a folder holding node_modules/playwright-core.');})();
 const chrome=[process.env.CHROME,(()=>{try{return String(pw.chromium.executablePath());}catch{return '';}})(),'/opt/pw-browsers/chromium-1194/chrome-linux/chrome'].find(f=>f&&existsSync(f));
 if(!chrome)throw new Error(`Chromium not found (CHROME, playwright's own under PLAYWRIGHT_BROWSERS_PATH=${process.env.PLAYWRIGHT_BROWSERS_PATH??''}, /opt/pw-browsers/chromium-1194): never run playwright install here.`);
 if(spawnSync(FFMPEG,['-version']).status!==0)throw new Error(`ffmpeg not found at ${FFMPEG}: set FFMPEG to an ffmpeg binary.`);
 const harness=(await timed('Bundle the studio exporters',()=>build({entryPoints:[path.join(ROOT,'scripts/lib/daily-harness.ts')],bundle:true,format:'esm',platform:'browser',target:'es2022',write:false,logLevel:'silent',define:{'import.meta.env.SSR':'false'}}))).outputFiles[0].text;
 const browser=await timed('Open the exporters in Chromium',()=>pw.chromium.launch({executablePath:chrome,args:['--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']}));
 try{
  const ctx=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,locale:'en-GB',timezoneId:'UTC',acceptDownloads:true});
  await ctx.route('**/*',(r:{request():{url():string};abort():Promise<void>;fulfill(o:object):Promise<void>})=>{const u=new URL(r.request().url()),f=path.join(ROOT,'public',u.pathname);
   if(u.origin!==ORIGIN)return r.abort();
   if(u.pathname==='/__daily/harness')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><title>harness</title><body><script type="module" src="/__daily/harness.js"></script>'});
   if(u.pathname==='/__daily/harness.js')return r.fulfill({contentType:'text/javascript',body:harness});
   if(/^\/brand\/[\w.-]+\.svg$/.test(u.pathname)&&existsSync(f))return r.fulfill({contentType:'image/svg+xml',body:readFileSync(f)});
   return r.fulfill({status:404,contentType:'text/plain',body:'not found'});});
  const page=await ctx.newPage();page.on('pageerror',(e:Error)=>pageErrors.push(e.message));
  await page.goto(`${ORIGIN}/__daily/harness`);await page.waitForFunction(()=>!!(globalThis as {__daily?:unknown}).__daily,null,{timeout:60000});
  if(pageErrors.length)throw new Error(`page errors: ${pageErrors.join(' | ').slice(0,300)}`);
  return {page,close:()=>browser.close() as Promise<void>};
 }catch(e){await browser.close();throw e;}
}

// 1. The lesson, as the route draws it.
const text=topic??readFileSync(path.resolve(scriptFile!),'utf8'),kind=topic?'topic':'script';
// Luna's key is never read: the placeholder only gets generateWithFallback past its check, and Luna's endpoint is refused.
const budget=budgetFrom(()=>'',ai.perCreditUsd.espresso),keys={openai:'luna-off',typesafe:''};
let stage='input',lesson:LessonInput|undefined,draft:Awaited<ReturnType<typeof draftWithFallback>>|null=null,document='',failure:Record<string,unknown>|null=null;
let result:(Awaited<ReturnType<typeof generateLessonWithFallback>>&{icons?:IconReport[];irText?:string;warnings?:string[]})|undefined;
let studio:Awaited<ReturnType<typeof preflight>>|undefined;
if(live&&!apiKey)failure={stage,name:'NoKey',message:'Neither ANTHROPIC_API_KEY nor STAGING_ANTHROPIC_API_KEY is set: Claude was not called.'};
else try{lesson=parseLessonBody({kind,text});stage='preflight';studio=await preflight();}catch(e){failure=failed(e,stage);}
if(lesson&&studio&&!failure)try{
 const opened=Date.now(),deadline=AbortSignal.timeout(240000);
 mocked?.play(lesson.kind==='script'?[L.extract]:[L.draft,L.extract]);
 if(lesson.kind!=='script'){stage='draft';draft=await timed('Draft the script (Claude)',()=>draftWithFallback(lesson!,keys,deadline,budget,claude));}
 document=draft?draft.document:scriptDocument(lesson.text);stage='extract';
 result=await timed('Extract the diagram (Claude, resolver profile 2)',()=>generateLessonWithFallback(document,keys,deadline,budget,{claude,windowMs:Math.min(150000,240000-(Date.now()-opened)-15000)}));
 stage='explain';const r=result;r.architecture=await timed('Explain pass',()=>finishExplain(r.architecture,r.icons??[]));
}catch(e){
 // After Claude fails the product asks Luna, which this run refuses: Claude's own reason is in fellBack's line.
 const x=e as Error&{reason?:string;status?:number},fb=/ fell back to \S+ (\{.*\})$/.exec(warned.at(-1)??''),why=fb?JSON.parse(fb[1]) as {reason:string;status:number|null}:x;
 failure={stage,name:x?.name??'Error',message:said(e),...why?.reason?{reason:why.reason}:{},...why?.status?{status:why.status}:{}};}
await Promise.race([Promise.allSettled(reads),new Promise(r=>setTimeout(r,5000))]);
console.warn=warn;globalThis.fetch=real;mocked?.close();

let a:Architecture|undefined,png='';
// 2. The studio's files: the project, its IR and script, the SVG; then the PNG and both MP4s in Chromium.
if(result&&studio&&!failure)try{
 stage='project';a=result.architecture;
 const p=project(a,theme as 'dark'|'light'),saved=JSON.stringify(p,null,2);parseProject(saved);
 write('project.archie.json',saved);write('lesson.ir',result.irText??'');write('script.txt',document+'\n');
 const svg=strictKitArt(()=>renderSvg(p.architecture,{dark:p.dark,componentPalette:p.componentPalette,nodePalettes:p.nodePalettes,positions:p.positions,flowId:p.flowId,speed:1,interactive:false,badge:true}));
 write('diagram.svg',svg);
 stage='browser';const {page}=studio;
 /** Runs `run` in the page and saves the download it starts (saveAsset, as the studio saves a file) as `name(ext)`. */
 const save=async<T extends object|void>(name:(ext:string)=>string,run:()=>Promise<T>)=>{const ms=Math.max(1,Math.min(600000,started+840000-Date.now())),dl=page.waitForEvent('download',{timeout:ms});dl.catch(()=>{});
  const v:T=await within(run(),ms,name('')),d=await dl,f:string=name(path.extname(d.suggestedFilename()));await d.saveAs(path.join(out,f));files.push(f);return {...v as T&object,file:f};};
 await timed('PNG (raster.ts)',()=>save(()=>'diagram.png',():Promise<void>=>page.evaluate(([svg,dark]:[string,boolean])=>(globalThis as unknown as {__daily:Daily}).__daily.png(svg,dark),[svg,p.dark] as [string,boolean])));
 for(const preset of ['9:16','16:9'] as VideoPreset[]){
  const v=await timed(`MP4 ${preset} (video-export.ts)`,()=>save(ext=>`story-${preset.replace(':','x')}${ext}`,():ReturnType<Daily['mp4']>=>page.evaluate(([saved,preset]:[string,VideoPreset])=>(globalThis as unknown as {__daily:Daily}).__daily.mp4(saved,preset),[saved,preset] as [string,VideoPreset])));
  const pr=probe(path.join(out,v.file));if(!pr.width||!pr.duration)throw new Error(`ffmpeg (${FFMPEG}) could not read ${v.file}.`);
  videos.push({...v,probe:{duration:pr.duration,width:pr.width,height:pr.height,fps:pr.fps,vcodec:pr.vcodec,acodec:pr.acodec}});
 }
 png=sha(readFileSync(path.join(out,'diagram.png')));
 if(pageErrors.length)throw new Error(`page errors: ${pageErrors.join(' | ').slice(0,300)}`);
}catch(e){failure=failed(e,stage);}
await studio?.close().catch(()=>{});

// 3. The record.
const rows=calls.map(c=>{const t=claudeTokens(c.usage);return {...c,usage:undefined,input:t.input,cached:t.cached,cacheWrite:t.writes,output:t.output,costUsd:c.usage?+claudeCost(claude.model,c.usage,claude.cache).toFixed(6):0};});
const callsUsd=rows.reduce((n,r)=>n+r.costUsd,0),spend=result?stages(result.lead,result.lead==='claude'?claude.model:LUNA_MODEL,result,draft??undefined,true):null;
const productUsd=result?result.usage.costUsd+(draft?.usage.costUsd??0):budget.spentUsd;
const head=spawnSync('git',['rev-parse','--short','HEAD'],{cwd:ROOT,encoding:'utf8'}).stdout.trim(),branch=spawnSync('git',['branch','--show-current'],{cwd:ROOT,encoding:'utf8'}).stdout.trim();
const nodes=(a?.nodes??[]).map(n=>({id:n.id,label:n.label,icon:nodeIcon(n),shape:n.shape??null,status:n.rep?.status??null,domain:n.rep?.domain??null,candidates:n.rep?.candidates??[],evidence:n.evidence}));
const flow=a?.flows[0],words=a?surfaceCopy(a.subject):null,total=(Date.now()-started)/1000;
const record={at,mode:live?'live':'mock',head,branch,input:{kind,text,...scriptFile?{file:scriptFile}:{}},theme,
 claude:{model:claude.model,baseURL:claude.baseURL,key:keyName,cache:claude.cache,luna:'off (OPENAI_API_KEY removed; its endpoint refused)'},
 drawn:!failure,failure,provider:result?{provider:result.provider,lead:result.lead,fallbackUsed:result.fallbackUsed,model:spend?.model}:null,fellBack:warned,
 calls:rows,costUsd:{product:productUsd,calls:+callsUsd.toFixed(6),cap:budget.capUsd,budget:budget.report,budgetLog:budget.log},times,totalSeconds:total,
 diagram:a?{title:a.title,summary:a.summary,subject:a.subject??null,nodes,edges:a.edges.length,flows:a.flows.length,steps:flow?.edgeIds.length??0,groups:a.boundaries.length,warnings:result?.warnings??[]}:null,
 files:files.map(f=>{const b=readFileSync(path.join(out,f));return {file:f,bytes:b.length,sha256:sha(b)};}),videos};
writeFileSync(path.join(out,'run.json'),JSON.stringify(record,null,1)+'\n');

const cell=(v:unknown)=>String(v??'').replace(/\|/g,'\\|').replace(/\s+/g,' ').trim(),usd=(v:number)=>`$${v.toFixed(6)}`;
const pngSize=(f:string)=>{const b=readFileSync(path.join(out,f));return b.length>24?`${b.readUInt32BE(16)}×${b.readUInt32BE(20)} PNG`:'';};
const what:Record<string,string>={'project.archie.json':'the editable project, as the studio saves it (reopens with parseProject)','lesson.ir':'the compact IR Claude answered with, as drawn','script.txt':'the evidence lines the components cite',
 'diagram.svg':'Download → Vector · SVG (renderSvg, badge on)','diagram.png':`Download → Image · PNG (raster.ts)${png?`, ${pngSize('diagram.png')}`:''}`};
const subject=a?a.subject==='general'?`\`general\`: drawn honestly as a general explainer, not as software (the video cards say "${words!.videoKicker}" and "${words!.videoEndLine}")`:`none: drawn as a software architecture (the video cards say "${words!.videoKicker}")`:'';
writeFileSync(path.join(out,'README.md'),`# Product run: ${a?.title??(kind==='topic'?text:scriptFile)}${mock?' (MOCK RUN: no model was called)':''}

${at} · \`${branch||'detached'}\` at \`${head}\` · \`node --import tsx scripts/daily-product.ts ${process.argv.slice(2).map(s=>/\s/.test(s)?JSON.stringify(s):s).join(' ')}\`

The product end to end with no hand edits: the lesson as POST /api/generate draws it on Espresso (parseLessonBody,
${kind==='topic'?'draftWithFallback, ':''}generateLessonWithFallback at resolver profile 2, finishExplain), then the studio's own exporters.
This is the Claude-led lesson as staging runs it (config/staging.json: MODEL_PROVIDER=claude, EXPLAIN=staff). Production
today leads with GPT-6 Luna (config/production.json: MODEL_PROVIDER=luna) and has lesson mode off (no EXPLAIN), so this
shows the direction under test, not what production serves now.
${mock?'\n**Mock:** scripts/anthropic-mock.ts answered every call with the vaccine lesson\'s fixture draft and IR, whatever the input, so this checks the pipeline only and says nothing about the model.\n':''}
## Input

- Kind: ${kind}${scriptFile?` (\`${scriptFile}\`, ${scriptDocument(text).split('\n').length} lines)`:''}
- Text: ${kind==='topic'?`"${cell(text)}"`:`"${cell(scriptDocument(text).split('\n').slice(0,3).join(' / '))}…"`}
- Page theme: ${theme} (a new studio tab's project: project(architecture, '${theme}'))

## Model and provider

- Lead: ${claude.model} at \`${claude.baseURL}\`${live?` (key from ${keyName??'none'})`:' (the local mock)'}, prompt cache ${claude.cache}; GPT-6 Luna, the product's fallback, was **off**: OPENAI_API_KEY was removed and every request but Claude's Messages API was refused.
- ${result?`Drawn by \`${result.provider}\`${result.fallbackUsed?' after a fallback':''}, model ${spend?.model}.`:'Nothing was drawn.'}
- Spend: ${usd(productUsd)} as the product bills it (${usd(callsUsd)} summed over the calls below), under the Espresso cap of $${budget.capUsd} per lesson (the budget settled ${usd(budget.report.spentUsd)} over ${budget.report.calls} calls).
${warned.length?`- Claude fell back: ${warned.map(cell).join('; ')}\n`:''}${proxyNote?`- ${proxyNote}\n`:''}${failure?`
## ${a?'Not finished':'Not drawn'}

The run stopped at **${failure.stage}**${failure.reason?`: Claude failed (${cell(failure.reason)}${failure.status?`, HTTP ${failure.status}`:''})`:''}. ${cell(failure.name)}: ${cell(failure.message)}
${failure.stage==='draft'||failure.stage==='extract'?'Claude could not draw it, and with GPT-6 Luna off nothing else was asked, so nothing was drawn.\n':''}${calls.length?'':'No Claude call was made and nothing was spent.\n'}`:''}
## Claude calls

| # | Stage | Model | HTTP | Stop | Input | Cache read | Cache write | Output | Cost | ms |
|---|---|---|---|---|---|---|---|---|---|---|
${rows.map((r,i)=>`| ${i+1} | ${r.stage} | ${r.model} | ${r.status} | ${r.stop??cell(r.error)??''} | ${r.input} | ${r.cached} | ${r.cacheWrite} | ${r.output} | ${usd(r.costUsd)} | ${r.ms} |`).join('\n')||'| | no call was made | | | | | | | | | |'}

## Time per stage

| Stage | Seconds |
|---|---|
${[...times.map(t=>`| ${t.stage} | ${t.s.toFixed(1)} |`),`| **Total (wall clock)** | **${total.toFixed(1)}** |`].join('\n')}
${a?`
## What the product drew

**${cell(a.title)}**: ${cell(a.summary)}

- Subject (honest rendering): ${subject}
- ${a.nodes.length} components, ${a.edges.length} connections, ${a.boundaries.length} groups, ${a.flows.length} flows; the story plays "${cell(flow?.label)}" in ${flow?.edgeIds.length??0} steps.
${(result?.warnings??[]).map(w=>`- Extraction note: ${cell(w)}\n`).join('')}
| # | Component | Icon | Status | Domain | Evidence line |
|---|---|---|---|---|---|
${nodes.map((n,i)=>`| ${i+1} | ${cell(n.label)} | \`${n.icon}\`${n.shape?` (shape \`${n.shape}\`)`:''} | ${n.status??'none'} | ${n.domain??''} | ${cell(n.evidence)} |`).join('\n')}
`:''}
## Files

| File | Bytes | sha256 | What |
|---|---|---|---|
${record.files.filter(f=>!/\.(mp4|webm)$/.test(f.file)).map(f=>`| \`${f.file}\` | ${f.bytes} | \`${f.sha256.slice(0,12)}\` | ${what[f.file]??''} |`).join('\n')||'| | | | none |'}
${videos.length?`
## Videos

Made by exportVideo with the video dialog's options (badge on, sound on) in headless Chromium${pageErrors.length?'':', no page errors'}; "Probe" is ffmpeg reading the saved file.
${videos.some(v=>!String(v.codec).startsWith('avc1'))?'This Chromium has no H.264 encoder, so the product wrote VP9 in MP4, as it does in any such browser: it plays in Chrome, Edge and Firefox, but not on iPhone, in QuickTime or Keynote, and X refuses it (the video dialog says the same); a browser with an H.264 encoder gets H.264.\n':''}
| File | Preset | Resolution | Duration | Size | fps | Frames | Codec | Audio | Probe | Frame digest | Export |
|---|---|---|---|---|---|---|---|---|---|---|---|
${videos.map(x=>`| \`${x.file}\` | ${x.preset} | ${x.width}×${x.height} | ${x.duration.toFixed(2)} s | ${(x.bytes/1048576).toFixed(2)} MB | ${x.fps} | ${x.frames} | ${x.codec}${x.realtime?' (real-time WebM)':''} | ${x.audio??'none (this browser has no AAC encoder)'} | ${x.probe.vcodec} ${x.probe.width}×${x.probe.height}, ${x.probe.duration.toFixed(2)} s${x.probe.acodec?`, ${x.probe.acodec}`:''} | \`${x.frameDigest}\` | ${(x.exportMs/1000).toFixed(1)} s |`).join('\n')}
`:''}
## Compared with the kit version

_For the daily session to fill in: the kit's two cuts beside these, on the same topic._

`);
console.log(`${failure?`${a?'Not finished':'Not drawn'} (${failure.stage}${failure.reason?`, Claude: ${failure.reason} ${failure.status??''}`:''}: ${failure.message})`:`Drawn: ${nodes.length} components, ${videos.length} videos`}; ${usd(productUsd)}; ${total.toFixed(1)} s; written to ${out}`);
process.exit(failure?1:0);
