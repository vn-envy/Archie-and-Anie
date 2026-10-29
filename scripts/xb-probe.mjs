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
 // Reload 100 ms after a change: the last change must come back (lib/studio/drafts.ts keeps it at pagehide).
 for(const wait of [100,0])await section(`reload-dirty-${wait}`,120000,async()=>{const who=await person(w,{tier:'latte',account:true,credits:0});const ctx=await context();await ctx.addCookies([{name:'aa-wallet-local',value:who.token,domain:'127.0.0.1',path:'/',httpOnly:true,sameSite:'Strict'}]);
  const lines=[];const p=await studio(ctx,lines);await sourcePanel(p);await p.locator('.document-editor').fill(MERMAID);await p.getByRole('button',{name:/Draw it · instant, free/}).click();await drawn(p,5);
  await p.getByRole('button',{name:'New diagram tab'}).click();await sourcePanel(p);await p.locator('.document-editor').fill(doc);await new Promise(r=>setTimeout(r,1500));
  const last=`${doc}\nOne more line ${wait}.`;await p.locator('.document-editor').fill(last);if(wait)await new Promise(r=>setTimeout(r,wait));
  const t=Date.now();await p.reload();await p.waitForSelector('.studio-tabs');
  const toast=await p.locator('.toast',{hasText:'Restored your diagrams.'}).waitFor({timeout:15000}).then(()=>`toast after ${Date.now()-t} ms`).catch(()=>'no toast in 15 s');
  await sourcePanel(p).catch(()=>{});const text=await p.locator('.document-editor').inputValue().catch(e=>`no editor: ${e.message}`);
  const titles=await p.locator('.studio-tab-title').allInnerTexts();await ctx.close();
  return {toast,titles,lastKept:text===last,tail:JSON.stringify(text.slice(-40)),errors:lines.filter(l=>/rror/.test(l)).slice(-5)};});
}finally{log('stderr',stderr.slice(-30));await browser.close().catch(()=>{});await w.dispose();claude.close();}
console.log(`xb-probe ${ENGINE}: done`);
