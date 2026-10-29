// CI-ONLY DIAGNOSTIC (cross-browser stream, 29 Oct 2026). Never merged. Runs as check:player:browser on a
// ci/browser-matrix/xb-* branch so each engine job runs it; writes --out/xb-probe.json and prints every finding.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {anthropicMock} from './anthropic-mock.ts';
import {boot,person,doc,dodoMock,dodoVars} from './switch-worker.ts';
import {beyond,encoderCanary} from './lib/browser-engines.mjs';
const arg=(name,fallback)=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:fallback;
const OUT=arg('--out','.wrangler/xb-probe');mkdirSync(OUT,{recursive:true});
const require=createRequire(path.join(process.env.PW_ROOT||process.cwd(),'package.json'));
const ENGINE=(process.env.ENGINE||'chromium').trim().toLowerCase();
const launcher=require('playwright-core')[ENGINE];
const stderr=[];
const logger={isEnabled:(name)=>name==='browser',log:(name,severity,message)=>{const m=String(message);if(/GStreamer|gst|crash|Bail|signal|SIG/i.test(m))stderr.push(`${new Date().toISOString()} ${m}`.slice(0,400));}};
const browser=await launcher.launch(ENGINE==='chromium'?{logger,executablePath:process.env.CHROME||'/opt/pw-browsers/chromium-1194/chrome-linux/chrome',args:['--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1']}
 :{logger,...ENGINE==='firefox'?{firefoxUserPrefs:{'network.proxy.type':0}}:{}});
const out={engine:ENGINE,version:browser.version(),sections:{}};
const log=(k,v)=>{out.sections[k]=v;console.log(`xb-probe ${ENGINE} | ${k}: ${JSON.stringify(v).slice(0,4000)}`);writeFileSync(`${OUT}/xb-probe.json`,JSON.stringify(out,null,1));};
const MERMAID='flowchart LR\n  web[Web app] --> api[Orders API]\n  api --> db[(Orders DB)]\n  api --> queue[Event queue]\n  queue --> worker[Fulfilment worker]';
const claude=await anthropicMock();
const mock=dodoMock();
const w=await boot({port:8899,claude,vars:{MODEL_PROVIDER:'claude',CLAUDE_MODEL:'claude-haiku-5-5',ANTHROPIC_API_KEY:'sk-ant-matrix-key',...dodoVars(mock),CHECKOUT_ENABLED:'true'},mocks:{dodo:mock}});
async function context(){const ctx=await browser.newContext({viewport:{width:1440,height:900},locale:'en-GB',timezoneId:'UTC',acceptDownloads:true});
 await ctx.addInitScript(()=>{try{localStorage.setItem('aa-tour-v1','done');}catch{}});
 await ctx.route(beyond(w.origin),async r=>{const u=new URL(r.request().url());
  if(u.href.startsWith('https://challenges.cloudflare.com/turnstile/v0/api.js'))return r.fulfill({contentType:'text/javascript',body:"window.turnstile={render(el,o){setTimeout(()=>o.callback&&o.callback('pass:'+(o.action||'generate')),40);return 'w'+Math.random();},remove(){},reset(){}};"});
  return r.abort();});return ctx;}
const timed=(ms,p)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error(`probe timed out after ${ms} ms`)),ms))]);
async function section(name,ms,run){const t=Date.now();try{const v=await timed(ms,run());log(name,{ok:true,ms:Date.now()-t,...v});}catch(e){log(name,{ok:false,ms:Date.now()-t,error:String(e?.message||e).slice(0,800)});}}
const frame=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
async function studio(ctx,consoleLines){const p=await ctx.newPage();p.on('console',m=>consoleLines?.push(`${Date.now()} ${m.type()} ${m.text()}`.slice(0,600)));p.on('pageerror',e=>consoleLines?.push(`pageerror ${e.message}`));p.on('dialog',d=>void d.accept());
 const who=p.waitForResponse(r=>new URL(r.url()).pathname==='/api/me',{timeout:60000});await p.goto(`${w.origin}/#studio`);await p.waitForSelector('.studio-tabs',{timeout:60000});await (await who).finished();await frame(p);return p;}
async function sourcePanel(p){if(await p.locator('.document-editor').isVisible().catch(()=>false))return;const bring=p.getByRole('button',{name:/Bring your architecture/});if(await bring.first().isVisible().catch(()=>false))await bring.first().click();else await p.locator('#editor-tool-source').click();await p.locator('.document-editor').waitFor();}
const drawn=(p,n=1)=>p.waitForFunction(k=>document.querySelectorAll('.editor-canvas svg [data-node]').length>=k,n,{timeout:60000});

try{
 // 1. What the engine offers: WebCodecs, MediaRecorder, AAC and Opus (no VideoEncoder.isConfigSupported here: it may crash WebKit).
 await section('codecs',60000,async()=>{const ctx=await context();const p=await ctx.newPage();await p.goto(`${w.origin}/`);
  const v=await p.evaluate(async()=>{const o={ua:navigator.userAgent,VideoEncoder:typeof VideoEncoder,AudioEncoder:typeof AudioEncoder,VideoDecoder:typeof VideoDecoder,MediaRecorder:typeof MediaRecorder,secure:isSecureContext};
   if(typeof AudioEncoder!=='undefined')for(const codec of ['mp4a.40.2','opus'])try{o[`audio ${codec}`]=(await AudioEncoder.isConfigSupported({codec,sampleRate:48000,numberOfChannels:2,bitrate:128000})).supported;}catch(e){o[`audio ${codec}`]=String(e);}
   if(typeof MediaRecorder!=='undefined')o.recorder=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm','video/mp4','video/mp4;codecs=avc1'].map(t=>`${t} ${MediaRecorder.isTypeSupported(t)}`);
   return o;});await ctx.close();return v;});
 // 3. The studio's SVG export, then that SVG (and a trivial one) loaded as an image four ways; then the studio's PNG export.
 await section('svg-image',120000,async()=>{const ctx=await context();const lines=[];const p=await studio(ctx,lines);await sourcePanel(p);await p.locator('.document-editor').fill(MERMAID);await p.getByRole('button',{name:/Draw it · instant, free/}).click();await drawn(p,5);await frame(p);
  await p.keyboard.press('Escape');await p.locator('.editor-floating-actions [aria-label="Download"]').click();const dl=p.waitForEvent('download',{timeout:30000});await p.getByRole('menuitem',{name:/Vector · SVG/}).click();const d=await dl;const svg=readFileSync(await d.path(),'utf8');
  writeFileSync(`${OUT}/studio.svg`,svg);
  const tiny='<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20" viewBox="0 0 40 20"><rect width="40" height="20" fill="#c33"/></svg>';
  const ways=await p.evaluate(async({svg,tiny})=>{const res={};
   const blob=s=>URL.createObjectURL(new Blob([s],{type:'image/svg+xml'}));
   const at=async(name,run)=>{const t=performance.now();try{res[name]=`ok ${await run()} ${Math.round(performance.now()-t)}ms`;}catch(e){res[name]=`FAIL ${e?.name}: ${e?.message} ${Math.round(performance.now()-t)}ms`;}};
   for(const [label,s] of [['tiny',tiny],['studio',svg]]){
    await at(`${label}: src then decode()`,async()=>{const i=new Image();i.src=blob(s);await i.decode();return `${i.naturalWidth}x${i.naturalHeight}`;});
    await at(`${label}: decoding=sync, src then decode()`,async()=>{const i=new Image();i.decoding='sync';i.src=blob(s);await i.decode();return `${i.naturalWidth}x${i.naturalHeight}`;});
    await at(`${label}: load event`,async()=>{const i=new Image();await new Promise((ok,no)=>{i.onload=ok;i.onerror=()=>no(new Error('error event'));i.src=blob(s);});return `${i.naturalWidth}x${i.naturalHeight}`;});
    await at(`${label}: load event, then decode()`,async()=>{const i=new Image();await new Promise((ok,no)=>{i.onload=ok;i.onerror=()=>no(new Error('error event'));i.src=blob(s);});await i.decode();return `${i.naturalWidth}x${i.naturalHeight}`;});
    await at(`${label}: microtask, then decode()`,async()=>{const i=new Image();i.src=blob(s);await Promise.resolve();await new Promise(r=>setTimeout(r,0));await i.decode();return `${i.naturalWidth}x${i.naturalHeight}`;});
    await at(`${label}: data URL, src then decode()`,async()=>{const i=new Image();i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);await i.decode();return `${i.naturalWidth}x${i.naturalHeight}`;});
    await at(`${label}: load event, drawImage, toBlob`,async()=>{const i=new Image();await new Promise((ok,no)=>{i.onload=ok;i.onerror=()=>no(new Error('error event'));i.src=blob(s);});const c=document.createElement('canvas');c.width=i.naturalWidth||40;c.height=i.naturalHeight||20;c.getContext('2d').drawImage(i,0,0);const b=await new Promise(r=>c.toBlob(r,'image/png'));return `png ${b?.size}`;});}
   return res;},{svg,tiny});
  await p.locator('.editor-floating-actions [aria-label="Download"]').click();const dl2=p.waitForEvent('download',{timeout:20000}).then(d=>`downloaded ${d.suggestedFilename()}`).catch(e=>`no download: ${String(e.message).slice(0,80)}`);await p.getByRole('menuitem',{name:/Image · PNG/}).click();const png=await dl2;
  const banner=await p.locator('[role=alert], .editor-error, .toast').allInnerTexts().catch(()=>[]);
  await ctx.close();return {svgBytes:svg.length,svgHead:svg.slice(0,300),ways,png,banner,console:lines.slice(-10)};});
 // 5. Reload restores tabs, as check-switches-browser does it, with the page's own console and the kept rows each side.
 await section('reload',120000,async()=>{const who=await person(w,{tier:'latte',account:true,credits:0});const ctx=await context();await ctx.addCookies([{name:'aa-wallet-local',value:who.token,domain:'127.0.0.1',path:'/',httpOnly:true,sameSite:'Strict'}]);
  const lines=[];const p=await studio(ctx,lines);await sourcePanel(p);await p.locator('.document-editor').fill(MERMAID);await p.getByRole('button',{name:/Draw it · instant, free/}).click();await drawn(p,5);
  await p.getByRole('button',{name:'New diagram tab'}).click();await sourcePanel(p);await p.locator('.document-editor').fill(doc);
  const rows=()=>p.evaluate(()=>new Promise(resolve=>{const r=indexedDB.open('aa-drafts');r.onupgradeneeded=()=>r.transaction.abort();r.onerror=()=>resolve(['open error']);
   r.onsuccess=()=>{try{const q=r.result.transaction('tabs','readonly').objectStore('tabs').getAll();q.onsuccess=()=>{r.result.close();resolve(q.result.map(x=>`${x.key} at=${x.at} v=${x.v} owner=${x.owner} nodes=${x.architecture?.nodes?.length} text=${(x.text||'').length}`));};q.onerror=()=>{r.result.close();resolve(['get error']);};}catch(e){r.result.close();resolve([`tx ${e}`]);}};}));
  const session=()=>p.evaluate(()=>{try{return {sid:sessionStorage.getItem('aa-draft-session'),owner:localStorage.getItem('aa-draft-owner')};}catch(e){return String(e);}});
  let before=[];for(let i=0;i<60;i++){before=await rows();if(before.length>=2&&before.some(r=>/nodes=5/.test(r)))break;await new Promise(r=>setTimeout(r,250));}
  const sBefore=await session(),titles=await p.locator('.studio-tab-title').allInnerTexts();lines.push(`${Date.now()} --- reload`);const t=Date.now();await p.reload();await p.waitForSelector('.studio-tabs');
  const toast=await p.locator('.toast',{hasText:'Restored your diagrams.'}).waitFor({timeout:15000}).then(()=>`toast after ${Date.now()-t} ms`).catch(()=>'no toast in 15 s');
  const after=await rows(),sAfter=await session(),titlesAfter=await p.locator('.studio-tab-title').allInnerTexts();await ctx.close();
  return {before,sBefore,titles,toast,after,sAfter,titlesAfter,console:lines.filter(l=>/xb|---|error|Error/.test(l)).slice(-40)};});
 // 6. Reload while a change is still waiting to be kept (typed 100 ms before): the pagehide flush writes as the page goes.
 await section('reload-dirty',120000,async()=>{const who=await person(w,{tier:'latte',account:true,credits:0});const ctx=await context();await ctx.addCookies([{name:'aa-wallet-local',value:who.token,domain:'127.0.0.1',path:'/',httpOnly:true,sameSite:'Strict'}]);
  const lines=[];const p=await studio(ctx,lines);p.on('dialog',d=>lines.push(`${Date.now()} dialog ${d.type()}`));await sourcePanel(p);await p.locator('.document-editor').fill(MERMAID);await p.getByRole('button',{name:/Draw it · instant, free/}).click();await drawn(p,5);
  await p.getByRole('button',{name:'New diagram tab'}).click();await sourcePanel(p);await p.locator('.document-editor').fill(doc);await new Promise(r=>setTimeout(r,1500));await p.locator('.document-editor').fill(doc+'\nOne more line.');await new Promise(r=>setTimeout(r,100));
  lines.push(`${Date.now()} --- reload`);const t=Date.now();await p.reload();await p.waitForSelector('.studio-tabs');
  const toast=await p.locator('.toast',{hasText:'Restored your diagrams.'}).waitFor({timeout:15000}).then(()=>`toast after ${Date.now()-t} ms`).catch(()=>'no toast in 15 s');
  const titlesAfter=await p.locator('.studio-tab-title').allInnerTexts();await ctx.close();return {toast,titlesAfter,console:lines.filter(l=>/xb|---|dialog|rror/.test(l)).slice(-40)};});
 // 7. The encoder canary the checks now run first, timed.
 await section('canary',60000,async()=>{const t=Date.now();const r=await encoderCanary(browser);return {canary:r,after:Date.now()-t};});
}finally{log('stderr',stderr.slice(-30));await browser.close().catch(()=>{});await w.dispose();claude.close();}
console.log(`xb-probe ${ENGINE}: done`);
