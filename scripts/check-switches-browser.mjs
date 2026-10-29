import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {anthropicMock,isLessonDraft,lessonScenes} from './anthropic-mock.ts';
import {boot,person,api,hook,dodoMock,dodoVars,credits,doc,ir,DAY} from './switch-worker.ts';
import {KIT_SHAPE_NAMES} from '../lib/shapes/registry.ts';
import {beyond,encoderCanary,unusable,crashedEncoder} from './lib/browser-engines.mjs';

/** The switch matrix's browser pass (scripts/check-switches.ts runs it after the API checks): Chromium against the
 *  BUILT Worker on the local runtime, with the same mocks, so the studio really signs in, draws and quotes an upgrade here and
 *  nothing reaches a provider. Turnstile's script is a stub that solves at once (siteverify is mocked on the Worker),
 *  GitHub's and Google's consent pages answer with a code straight back to the callback, and Dodo is the in-memory
 *  mock. Every other outside request from the page is refused and listed. Screenshots go to --shots.
 *    npm run -s build && PW_ROOT=<dir holding node_modules/playwright-core> CHROME=<chromium binary> npm run -s check:switches:browser
 *  ENGINE=chromium (the default), webkit or firefox picks the playwright-core launcher. Chromium runs the binary at CHROME
 *  (default /opt/pw-browsers) with no proxy and a resolver that knows only this machine; WebKit and Firefox run
 *  playwright-core's own build of each (BROWSER=<binary> overrides), which this machine does not have: they run on the
 *  browser-matrix workflow. Every engine refuses each outside request the page makes. The engine that ran, with its
 *  version, is printed first, tags every line, and heads --out/browser.json ({engine, version, results}), so the switch
 *  matrix and the browser-matrix workflow can tell which engine a pass was. */
const arg=(name,fallback)=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:fallback;
const PORT=Number(arg('--port','8834')),OUT=arg('--out','.wrangler/check-switches'),SHOTS=arg('--shots',`${OUT}/browser`);mkdirSync(SHOTS,{recursive:true});mkdirSync(OUT,{recursive:true});
const require=createRequire(path.join(process.env.PW_ROOT||process.cwd(),'package.json'));
const ENGINE=(process.env.ENGINE||'chromium').trim().toLowerCase(),ENGINES={chromium:'Chromium',webkit:'WebKit',firefox:'Firefox'};
if(!(ENGINE in ENGINES))throw new Error(`ENGINE=${ENGINE} is not chromium, webkit or firefox.`);
const launcher=require('playwright-core')[ENGINE];
const results=[];
const ONLY=new RegExp(arg('--only','.'),'i');let last=null;
/** One browser check; a failure keeps a screenshot of the page it was on. A check that returns {notApplicable} did not
 *  apply in this engine: it reports that as "not applicable", with what it checked instead, and does not fail the pass. */
const step=async(name,run)=>{if(!ONLY.test(name))return;const t=Date.now();last=null;try{const evidence=await run(),na=typeof evidence==='object'&&evidence!==null&&'notApplicable' in evidence;
 results.push({name,result:na?'not applicable':'pass',evidence:na?evidence.notApplicable:evidence});console.log(`${na?'n/a ':'pass'}  ${ENGINE} | ${name} (${((Date.now()-t)/1000).toFixed(1)} s)${na?`\n      ${evidence.notApplicable}`:''}`);}
 catch(e){const evidence=(e instanceof Error?e.message:String(e)).replace(/\s+/g,' ').slice(0,600);if(last)await last.screenshot({path:`${SHOTS}/failed-${name.replace(/[^a-z0-9]+/gi,'-').toLowerCase()}.png`}).catch(()=>{});results.push({name,result:'fail',evidence});console.log(`FAIL  ${ENGINE} | ${name}\n      ${evidence}`);}};
const fixture=f=>readFileSync(`scripts/fixtures/${f}`,'utf8');
// The document the model mocks answer for (their lines cite it), so a drawing grounds.
const DOC=doc;
const MERMAID='flowchart LR\n  web[Web app] --> api[Orders API]\n  api --> db[(Orders DB)]\n  api --> queue[Event queue]\n  queue --> worker[Fulfilment worker]';
const people={'gh-b':{github:7001,email:'ghb@example.test',name:'Gil'},'gg-b':{google:'117000000000000000002',email:'ggb@example.test',name:'Gwen'}};
const signin={GITHUB_CLIENT_ID:'gh-client',GITHUB_CLIENT_SECRET:'gh-secret',GOOGLE_CLIENT_ID:'gg-client',GOOGLE_CLIENT_SECRET:'gg-secret',RESEND_API_KEY:'re-matrix-key',EMAIL_FROM:'Archie <hi@example.test>'};
const on={MODEL_PROVIDER:'claude',CLAUDE_MODEL:'claude-haiku-5-5',ANTHROPIC_API_KEY:'sk-ant-matrix-key'};

const claude=await anthropicMock();
// No proxy and a resolver that knows only this machine: a redirect the page follows (routes do not see redirects) cannot leave it.
const browser=await launcher.launch(ENGINE==='chromium'?{executablePath:process.env.CHROME||'/opt/pw-browsers/chromium-1194/chrome-linux/chrome',args:['--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1']}
 :{executablePath:process.env.BROWSER||undefined,...ENGINE==='firefox'?{firefoxUserPrefs:{'network.proxy.type':0}}:{}});
const VERSION=browser.version();console.log(`engine ${ENGINE} ${VERSION}`);
const outside=[],refused=[];
/** A Set-Cookie header as a cookie for ctx.addCookies, on `origin`'s host. */
function cookieOf(header,origin){const [pair,...attrs]=header.split(';').map(x=>x.trim()),eq=pair.indexOf('='),a=Object.fromEntries(attrs.map(x=>{const i=x.indexOf('=');return i<0?[x.toLowerCase(),true]:[x.slice(0,i).toLowerCase(),x.slice(i+1)];}));
 const same={lax:'Lax',strict:'Strict',none:'None'}[String(a.samesite||'lax').toLowerCase()];
 return {name:pair.slice(0,eq),value:pair.slice(eq+1),domain:new URL(origin).hostname,path:a.path||'/',httpOnly:!!a.httponly,secure:!!a.secure,sameSite:same,...a['max-age']!==undefined?{expires:Math.floor(Date.now()/1000)+Number(a['max-age'])}:{}};}
/** A browser context on `w`: Turnstile solves itself, the OAuth consent pages send `code` back, everything else outside is refused. */
async function context(w,{code='',width=1440,height=900}={}){
 const ctx=await browser.newContext({viewport:{width,height},locale:'en-GB',timezoneId:'UTC',acceptDownloads:true});
 await ctx.addInitScript(()=>{try{localStorage.setItem('aa-tour-v1','done');}catch{}});
 await ctx.route(beyond(w.origin),async r=>{const u=new URL(r.request().url());
  if(u.href.startsWith('https://challenges.cloudflare.com/turnstile/v0/api.js'))return r.fulfill({contentType:'text/javascript',body:"window.turnstile={render(el,o){setTimeout(()=>o.callback&&o.callback('pass:'+(o.action||'generate')),40);return 'w'+Math.random();},remove(){},reset(){}};"});
  refused.push(`${r.request().method()} ${u.host}${u.pathname}`);return r.abort();});
 // The consent page: the Worker's sign-in start sends the browser to GitHub or Google, who send `code` straight back.
 await ctx.route(url=>/^\/api\/auth\/(github|google)$/.test(url.pathname),async r=>{const res=await r.fetch({maxRedirects:0}),to=new URL(res.headers().location||'',w.origin),provider=new URL(r.request().url()).pathname.split('/')[3];
  const location=['github.com','accounts.google.com'].includes(to.hostname)?`${w.origin}/api/auth/${provider}/callback?code=${code}&state=${to.searchParams.get('state')}`:null;
  // WebKit cannot fulfil a request with a redirect (playwright-core: "Cannot fulfill with redirect status: 302"). There
  // the answer is a page that sets the same cookies (the sign-in state) and goes on to the same address.
  if(ENGINE==='webkit'&&res.status()>=300&&res.status()<400){await ctx.addCookies(res.headersArray().filter(h=>h.name.toLowerCase()==='set-cookie').map(h=>cookieOf(h.value,w.origin)));
   return r.fulfill({status:200,contentType:'text/html',body:`<!doctype html><meta charset="utf-8"><script>location.replace(${JSON.stringify(location??to.href)})</script>`});}
  if(!location)return r.fulfill({response:res});
  return r.fulfill({response:res,headers:{...res.headers(),location}});});
 return ctx;
}
// No step waits a fixed time: each waits, up to a bound, for the text, element or state it expects, so a slow machine
// only takes longer, and a timeout reports what the page showed instead.
/** Reads `read` until `ok` holds of what it returns or `timeout` ms pass, and returns the last value read. */
const until=async(read,ok,timeout=15000)=>{const end=Date.now()+timeout;for(;;){const v=await read().catch(()=>undefined);if(ok(v)||Date.now()>end)return v;await new Promise(r=>setTimeout(r,100));}};
const squash=t=>String(t??'').replace(/\s+/g,' ');
/** The studio, once its tabs are restored and the page knows who is signed in (its /api/me answer applied). */
const studio=async(w,ctx)=>{const p=await ctx.newPage();last=p;const errors=[],generate=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>void d.accept());p.on('request',r=>{if(new URL(r.url()).pathname==='/api/generate')generate.push(r.method());});
 const who=p.waitForResponse(r=>new URL(r.url()).pathname==='/api/me',{timeout:60000});await p.goto(`${w.origin}/#studio`);await p.waitForSelector('.studio-tabs',{timeout:60000});await (await who).finished();await frame(p);return {p,errors,generate};};
const frame=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
async function sourcePanel(p){if(await p.locator('.document-editor').isVisible().catch(()=>false))return;const bring=p.getByRole('button',{name:/Bring your architecture/});if(await bring.first().isVisible().catch(()=>false))await bring.first().click();else await p.locator('#editor-tool-source').click();await p.locator('.document-editor').waitFor();}
const nodes=p=>p.locator('.editor-canvas svg [data-node]').count();
const drawn=(p,n=1,timeout=60000)=>p.waitForFunction(k=>document.querySelectorAll('.editor-canvas svg [data-node]').length>=k,n,{timeout});
/** The canvas has stopped adding components: the same count on two reads a quarter of a second apart. */
const steady=p=>p.waitForFunction(key=>{const n=document.querySelectorAll('.editor-canvas svg [data-node]').length,was=window[key];window[key]=n;return n>0&&was===n;},`aaSteady${Math.random()}`,{polling:250,timeout:15000});
/** Until the studio has kept each tab in `want` ({text, nodes}) in this browser's drafts (IndexedDB aa-drafts, written
 *  600 ms after the last change). A database not made yet is left for the page to make. The rows are read in the page
 *  and polled from here: waitForFunction takes a predicate's promise as its answer and does not wait on it (true or
 *  false), so in waitForFunction this read returned at once. */
const kept=async(p,want,timeout=15000)=>{
 const read=()=>p.evaluate(async()=>{if(!(await indexedDB.databases()).some(d=>d.name==='aa-drafts'))return [];
  return await new Promise(resolve=>{const r=indexedDB.open('aa-drafts');r.onupgradeneeded=()=>r.transaction.abort();r.onerror=()=>resolve([]);
   r.onsuccess=()=>{try{const q=r.result.transaction('tabs','readonly').objectStore('tabs').getAll();q.onsuccess=()=>{r.result.close();resolve(q.result.map(x=>({text:x.text,nodes:x.architecture?.nodes?.length??0})));};q.onerror=()=>{r.result.close();resolve([]);};}catch{r.result.close();resolve([]);}};});});
 const has=rows=>Array.isArray(rows)&&want.every(w=>rows.some(row=>row.text===w.text&&row.nodes>=(w.nodes??0)));
 const rows=await until(read,has,timeout);if(!has(rows))throw new Error(`the studio did not keep ${want.length} tab(s) in ${timeout} ms: kept ${JSON.stringify((rows||[]).map(r=>({text:(r.text||"").slice(0,24),nodes:r.nodes})))}`);};
/** After a click on a gated control: up to 10 s for the upgrade prompt or the control's own effect (`edit` mode on, the
 *  `settings` panel open, a `blank` canvas), and whether the prompt came. */
const gate=async(p,effect)=>(await (await p.waitForFunction(e=>{const seen=s=>!!document.querySelector(s)?.checkVisibility();if(seen('.upg'))return 'prompt';
 const done=e==='edit'?document.querySelector('[data-tour="edit"]')?.getAttribute('aria-pressed')==='true':e==='settings'?seen('#editor-properties'):document.querySelectorAll('.editor-canvas svg [data-node]').length===0;return done&&'done';},effect,{timeout:10000})).jsonValue())==='prompt';
const shot=async(p,name)=>{await p.screenshot({path:`${SHOTS}/${name}.png`});return `${SHOTS}/${name}.png`;};
const cookie=async(ctx,token)=>ctx.addCookies([{name:'aa-wallet-local',value:token,domain:'127.0.0.1',path:'/',httpOnly:true,sameSite:'Strict'}]);
/** The account dialog, once it shows `ready`: a text, or what a function finds in it (it fills in from /api/me). */
const wallet=async(p,ready)=>{await p.locator('.v3-footer').getByRole('button',{name:'Your wallet'}).click();const d=p.locator('.account-dialog');await d.waitFor();
 if(typeof ready==='string')await until(()=>d.innerText(),t=>squash(t).includes(ready));else await ready(d).first().waitFor({timeout:15000});return d;};

let w;const dispose=async()=>{if(w){outside.push(...w.unexpected().map(x=>`worker: ${x}`));await w.dispose();w=undefined;}};
try{
 // --- Worker A: everything on: Claude, the three sign-in methods, Dodo with sales open. ---------------------------
 const mock=dodoMock();claude.play([{text:ir,delayMs:40}]);
 w=await boot({port:PORT,claude,vars:{...on,...signin,...dodoVars(mock),CHECKOUT_ENABLED:'true'},mocks:{people,dodo:mock}});const A=w;
 await step('signed-out pricing page',async()=>{const ctx=await context(A);const p=await ctx.newPage();const prices=['Espresso','Latte','Affogato','$12','$24'],priced=q=>until(()=>q.locator('#v3-pricing').innerText(),t=>prices.every(x=>squash(t).includes(x)));
  await p.goto(`${A.origin}/`);await p.locator('#v3-pricing').scrollIntoViewIfNeeded();
  const text=await priced(p);for(const s of prices)assert.ok(text.includes(s),`pricing shows ${s}`);const a=await shot(p,'pricing-signed-out-1440');
  const phone=await context(A,{width:390,height:844}),q=await phone.newPage();await q.goto(`${A.origin}/`);await q.locator('#v3-pricing').scrollIntoViewIfNeeded();await priced(q);await frame(q);assert.ok(await q.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'no sideways scroll at 390 px');const b=await shot(q,'pricing-signed-out-390');
  await ctx.close();await phone.close();return `Espresso, Latte $12, Affogato $24 shown signed out; 390 px fits; ${a}, ${b}`;});
 await step('only enabled sign-in buttons show (all three on)',async()=>{const ctx=await context(A);const p=await ctx.newPage();await p.goto(`${A.origin}/`);const d=await wallet(p,d=>d.getByRole('link',{name:'Continue with GitHub'}));
  const shown=[await d.getByRole('link',{name:'Continue with Google'}).count(),await d.getByRole('link',{name:'Continue with GitHub'}).count(),await d.getByRole('button',{name:'Email me a sign-in link'}).count()];assert.deepEqual(shown,[1,1,1]);await shot(p,'signin-all-methods-1440');await ctx.close();return 'Google, GitHub and email shown';});
 await step('Espresso studio draw with mocked models',async()=>{const who=await person(A,{account:true,credits:0});const ctx=await context(A);await cookie(ctx,who.token);const {p,errors,generate}=await studio(A,ctx);claude.play([{text:ir,delayMs:40}]);
  await sourcePanel(p);await p.locator('.document-editor').fill(DOC);const answered=p.waitForResponse(r=>new URL(r.url()).pathname==='/api/generate',{timeout:60000});await p.getByRole('button',{name:/Draw it · 1 credit/}).click();await drawn(p,5);await (await answered).finished();await steady(p);const file=await shot(p,'studio-espresso-draw-1440');
  assert.equal(claude.seen.length,1,'one Claude call');assert.equal(claude.seen[0].body.model,'claude-haiku-5-5');assert.equal(generate.length>=1,true);assert.deepEqual(errors,[]);
  const me=(await api(A,'/api/me',{cookie:who.cookie})).body,n=await nodes(p);await ctx.close();return `${n} components drawn; Claude ${claude.seen.length} call (${claude.seen[0].body.model}); POST /api/generate ${generate.length} (Turnstile stub solved); balance ${me.balance}; ${file}`;});
 for(const method of ['GitHub','Google','email'])await step(`pasted document survives the sign-in round trip (${method})`,async()=>{const code=method==='GitHub'?'gh-b':'gg-b';const ctx=await context(A,{code});const {p,errors}=await studio(A,ctx);claude.play([{text:ir}]);const text=`${DOC}\n\nKept across ${method} sign-in ${crypto.randomUUID().slice(0,8)}.`;
  await sourcePanel(p);await p.locator('.document-editor').fill(text);await kept(p,[{text}]);await p.getByRole('button',{name:'Draw it · sign in'}).click();
  if(method==='email'){const box=p.getByLabel('Email address');await box.waitFor();await box.fill('mailb@example.test');const send=p.getByRole('button',{name:'Email me a sign-in link'});await p.waitForFunction(()=>!document.querySelector('.account-email button')?.disabled,undefined,{timeout:10000}).catch(async()=>{const seen=await p.evaluate(()=>({script:!!document.querySelector('script[data-aa-turnstile]'),turnstile:'turnstile' in window}));
    throw new Error(`"Email me a sign-in link" stays disabled: the account dialog never rendered its Turnstile widget (script tag ${seen.script?'present':'never added'}, window.turnstile ${seen.turnstile?'set':'unset'}), so no token is set`);});await send.click();
   await p.getByText('Check mailb@example.test for your sign-in link').waitFor();const link=A.mocks.emails.at(-1).text.match(/https?:\/\/\S+/)[0];await p.goto(link);}
  else await p.getByRole('link',{name:`Continue with ${method}`}).click();
  await p.waitForURL(/#studio/,{timeout:30000});await p.waitForSelector('.studio-tabs');await drawn(p,5,60000).catch(()=>{});
  const signedIn=(await p.evaluate(async()=>(await (await fetch('/api/me')).json()).signedIn));assert.equal(signedIn,true,'signed in');await sourcePanel(p);const back=await until(()=>p.locator('.document-editor').inputValue(),v=>v===text);assert.equal(back,text,'the pasted document came back');
  const n=await nodes(p);const file=await shot(p,`signin-roundtrip-${method.toLowerCase()}-1440`);assert.deepEqual(errors,[]);await ctx.close();return `signed in by ${method}; the pasted text came back verbatim; ${n} components drawn after the return; ${file}`;});
 await step('reload restores tabs',async()=>{const who=await person(A,{tier:'latte',account:true,credits:0});const ctx=await context(A);await cookie(ctx,who.token);const {p,errors}=await studio(A,ctx);
  await sourcePanel(p);await p.locator('.document-editor').fill(MERMAID);await p.getByRole('button',{name:/Draw it · instant, free/}).click();await drawn(p,5);
  await p.getByRole('button',{name:'New diagram tab'}).click();await sourcePanel(p);await p.locator('.document-editor').fill(DOC);await kept(p,[{text:MERMAID,nodes:5},{text:DOC}]);
  const titles=()=>p.locator('.studio-tab-title').allInnerTexts(),before=await titles();await p.reload();await p.waitForSelector('.studio-tabs');await p.locator('.toast',{hasText:'Restored your diagrams.'}).waitFor({timeout:15000});
  const after=await titles();assert.deepEqual(after,before);await p.locator('.document-editor').waitFor({state:'visible',timeout:5000});assert.equal(await p.locator('.document-editor').inputValue(),DOC);const file=await shot(p,'reload-restores-tabs-1440');
  await p.locator('.studio-tab button[role=tab]').first().click();await drawn(p,5);assert.deepEqual(errors,[]);await ctx.close();return `tabs ${JSON.stringify(before)} came back in order with the pasted text and the drawn canvas; ${file}`;});
 await step('editing: the studio gates Espresso and lets Latte edit',async()=>{const seen=[];
  for(const tier of [undefined,'latte']){const who=await person(A,{tier,account:true,credits:0});const ctx=await context(A);await cookie(ctx,who.token);const {p,errors}=await studio(A,ctx);
   await sourcePanel(p);await p.locator('.document-editor').fill(MERMAID);await p.getByRole('button',{name:/Draw it · instant, free/}).click();await drawn(p,5);await steady(p);
   await p.locator('[data-tour="edit"]').click();const prompt=await gate(p,'edit'),pressed=await p.locator('[data-tour="edit"]').getAttribute('aria-pressed');
   if(tier){assert.equal(prompt,false,'Latte: no upgrade prompt');assert.equal(pressed,'true','Latte: the canvas is in edit mode');}else{assert.equal(prompt,true,'Espresso: editing opens the upgrade prompt');assert.notEqual(pressed,'true');await shot(p,'editing-espresso-locked-1440');}
   assert.deepEqual(errors,[]);seen.push(`${tier??'espresso'}: ${prompt?'upgrade prompt, canvas unchanged':'edit mode'}`);await ctx.close();}
  return seen.join('; ');});
 await step('projects and Customize: Espresso gets the upgrade prompt, Latte opens Customize and a blank canvas',async()=>{const seen=[];
  for(const tier of [undefined,'latte']){const who=await person(A,{tier,account:true,credits:0});const ctx=await context(A);await cookie(ctx,who.token);const {p,errors}=await studio(A,ctx);
   await sourcePanel(p);await p.locator('.document-editor').fill(MERMAID);await p.getByRole('button',{name:/Draw it · instant, free/}).click();await drawn(p,5);await steady(p);
   // Whether the upgrade prompt opened; it is closed again before the next gate.
   const prompted=async(name,effect)=>{const shown=await gate(p,effect);if(shown){if(!tier)await shot(p,name);await p.keyboard.press('Escape');await p.locator('.upg').waitFor({state:'hidden',timeout:5000});}return shown;};
   await p.getByRole('button',{name:'Customize',exact:true}).click();const customize=await prompted('customize-espresso-locked-1440','settings'),settings=await p.locator('#editor-properties').isVisible();
   await p.getByRole('button',{name:'Project menu',exact:true}).click();await p.getByRole('menuitem',{name:/New blank canvas/}).click();const blank=await prompted('project-espresso-locked-1440','blank'),left=await nodes(p);
   if(tier){assert.deepEqual([customize,settings],[false,true],'Latte: Customize opens the settings, no upgrade prompt');assert.deepEqual([blank,left],[false,0],'Latte: New blank canvas empties the canvas');}
   else{assert.deepEqual([customize,settings],[true,false],'Espresso: Customize opens the upgrade prompt and no settings');assert.equal(blank,true,'Espresso: New blank canvas opens the upgrade prompt');assert.ok(left>=5,`Espresso: the canvas kept ${left} components`);}
   assert.deepEqual(errors,[]);seen.push(`${tier??'espresso'}: Customize ${customize?'upgrade prompt':settings?'settings open':'nothing'}, New blank canvas ${blank?'upgrade prompt':'blank'} (${left} components left)`);await ctx.close();}
  return seen.join('; ');});
 await step('badge: an Espresso SVG download carries it, a Latte one does not',async()=>{const seen=[];
  for(const tier of [undefined,'latte']){const who=await person(A,{tier,account:true,credits:0});const ctx=await context(A);await cookie(ctx,who.token);const {p,errors}=await studio(A,ctx);
   await sourcePanel(p);await p.locator('.document-editor').fill(MERMAID);await p.getByRole('button',{name:/Draw it · instant, free/}).click();await drawn(p,5);await steady(p);
   await p.locator('.editor-floating-actions [aria-label="Download"]').click();const download=p.waitForEvent('download',{timeout:30000});await p.getByText('Vector · SVG').click();
   const file=`${SHOTS}/download-${tier??'espresso'}.svg`;await (await download).saveAs(file);const badged=readFileSync(file,'utf8').includes('data-badge="archie-anie"');
   assert.equal(badged,!tier,`${tier??'espresso'}: the SVG download ${badged?'carries':'lacks'} the badge`);assert.deepEqual(errors,[]);seen.push(`${tier??'espresso'} ${badged?'badged':'unbadged'}`);await ctx.close();}
  return `Vector · SVG download: ${seen.join(', ')}`;});
 await step('upgrade dialog shows the change-plan quote',async()=>{const who=await person(A,{account:true,credits:0});const {sub}=mock.pay({account:who.account,product:'pdt_lm'});assert.equal((await hook(A,'subscription.active',{subscription_id:sub})).status,200);
  const ctx=await context(A);await cookie(ctx,who.token);const {p,errors}=await studio(A,ctx);for(let i=0;i<2;i++){await p.getByRole('button',{name:'New diagram tab'}).click();await p.waitForFunction(n=>document.querySelectorAll('.studio-tab').length>=n,i+2,{timeout:10000});}
  await p.getByRole('button',{name:'Open another tab (upgrade)'}).click();const dialog=p.locator('.upg');await dialog.waitFor({timeout:10000});await dialog.getByRole('button',{name:/Upgrade to Affogato/}).click();
  const note=dialog.locator('.upg-note',{hasText:'is charged today'});await note.waitFor({timeout:15000});const quote=await note.innerText();const preview=mock.calls.filter(c=>c.path.endsWith('/change-plan/preview'));
  assert.equal(preview.length,1,'Dodo previewed the change');assert.equal(mock.calls.filter(c=>c.path.endsWith('/change-plan')).length,0,'nothing changed before confirming');assert.match(quote,/\$\d+(\.\d\d)? is charged today to the card on your Latte plan/);assert.doesNotMatch(quote,/US\$/,'the charge is written as the prices are');
  const file=await shot(p,'upgrade-quote-1440');assert.deepEqual(errors,[]);await ctx.close();return `"${quote.replace(/\s+/g,' ').slice(0,160)}"; 1 preview, 0 changes; ${file}`;});
 await step('account dialog shows credits and expiry',async()=>{const who=await person(A,{account:true,source:'bonus',credits:10,grantExpires:Date.now()+90*DAY});const ctx=await context(A);await cookie(ctx,who.token);const p=await ctx.newPage();await p.goto(`${A.origin}/`);
  const me=(await api(A,'/api/me',{cookie:who.cookie})).body,day=new Date(me.expires).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}),d=await wallet(p,`${me.balance} AI diagrams · ${me.expiring} expire on ${day}`),text=squash(await d.innerText());
  assert.ok(text.includes(`${me.balance} AI diagrams · ${me.expiring} expire on ${day}`),`${text.slice(0,240)} (balance ${me.balance}, ${me.expiring} on ${day})`);const file=await shot(p,'account-credits-expiry-1440');await ctx.close();return `"${me.balance} AI diagrams · ${me.expiring} expire on ${day}"; ${file}`;});
 await step('synth: an MP4 export carries the synthesized track',async()=>{const canary=await encoderCanary(browser);if(unusable(canary))return {notApplicable:crashedEncoder(ENGINES[ENGINE],VERSION,canary)};const ctx=await context(A);const {p,errors}=await studio(A,ctx);const sprite=[];p.on('response',r=>{if(new URL(r.url()).pathname==='/sfx/story.mp3')sprite.push(r.status());});
  await sourcePanel(p);await p.locator('.document-editor').fill(MERMAID);await p.getByRole('button',{name:/Draw it · instant, free/}).click();await drawn(p,5);await steady(p);
  await p.locator('.editor-floating-actions [aria-label="Download"]').click();await p.getByText('Video · MP4 or GIF').click();
  // The dialog asks the exporter what this browser can encode. Where it can make H.264 but no AAC (Firefox has no AAC
  // encoder, and Opus inside H.264 would not play on iPhone), it says the MP4 will be silent before anything is made.
  const silent=p.locator('.video-warning',{hasText:'This browser cannot encode AAC sound, so this MP4 will be silent.'});await p.getByRole('button',{name:/^Create MP4/}).waitFor();await until(()=>silent.count(),n=>n>0,3000);const warned=await silent.count()>0;
  const download=p.waitForEvent('download',{timeout:240000});await p.getByRole('button',{name:/^Create MP4/}).click();const d=await download;const file=`${SHOTS}/export-synth.mp4`;await d.saveAs(file);
  const mp4=readFileSync(file),hdlr=[...mp4.toString('latin1').matchAll(/hdlr[\s\S]{8}(vide|soun)/g)].map(m=>m[1]);assert.ok(sprite.every(s=>s===404),`sprite answers ${sprite.join(',')}`);
  if(warned){assert.deepEqual(hdlr,['vide'],`the dialog said silent: tracks ${hdlr.join(',')||'none found'}`);const note=p.locator('.video-note');await note.waitFor({timeout:15000});const status=await note.innerText();assert.match(status,/no sound \(this browser cannot encode AAC sound for MP4\)/,'the status line says why there is no sound');
   assert.deepEqual(errors,[]);await ctx.close();return {notApplicable:`this browser makes H.264 without an AAC encoder, so no MP4 here carries sound; checked instead: the dialog said so before the export, the ${(mp4.length/1024).toFixed(0)} KiB MP4 holds only a video track, and the status line says why; ${file}`};}
  assert.ok(hdlr.includes('soun'),`tracks: ${hdlr.join(',')||'none found'}`);
  assert.deepEqual(errors,[]);await ctx.close();return `${(mp4.length/1024).toFixed(0)} KiB MP4 with tracks ${hdlr.join(' + ')}; /sfx/story.mp3 answered ${sprite.join(',')||'not requested'}; ${file}`;});
 await dispose();
 // --- Worker B: GENERATIONS_PAUSED=true, GitHub sign-in only. --------------------------------------------------------
 w=await boot({port:PORT,claude,vars:{...on,GENERATIONS_PAUSED:'true',GITHUB_CLIENT_ID:'gh-client',GITHUB_CLIENT_SECRET:'gh-secret'}});const B=w;
 await step('only enabled sign-in buttons show (GitHub only)',async()=>{const ctx=await context(B);const p=await ctx.newPage();await p.goto(`${B.origin}/`);const d=await wallet(p,d=>d.getByRole('link',{name:'Continue with GitHub'}));
  const shown=[await d.getByRole('link',{name:'Continue with Google'}).count(),await d.getByRole('link',{name:'Continue with GitHub'}).count(),await d.getByLabel('Email address').count()];assert.deepEqual(shown,[0,1,0]);await shot(p,'signin-github-only-1440');await ctx.close();return 'GitHub only: no Google button, no email field';});
 const formats=[['Mermaid','import/support.mmd'],['docker-compose','import/supabase.compose.yml'],['Kubernetes','import/guestbook.k8s.yaml'],['Terraform','import/rds-complete-postgres.main.tf'],['OpenAPI','import/swagger-petstore.openapi.yaml'],
  ['GitHub Actions','import/vite-ci.workflow.yml'],['n8n','import/n8n-starter.workflow.json'],['Dify','import/dify.loop_contains_answer.yml'],['Archie IR',null]];
 await step('instant imports: 9 formats draw with 0 calls to /api/generate while paused',async()=>{const seen=[];let calls=0;
  for(const [name,file] of formats){const ctx=await context(B);const {p,errors,generate}=await studio(B,ctx);await sourcePanel(p);await p.locator('.document-editor').fill(file?fixture(file):ir);const go=p.getByRole('button',{name:/Draw it · instant, free/});await go.waitFor({timeout:10000});await go.click();
   await drawn(p,2,60000);await steady(p);const n=await nodes(p);calls+=generate.length;assert.equal(generate.length,0,`${name}: /api/generate called`);assert.deepEqual(errors,[],name);seen.push(`${name} ${n}`);await shot(p,`instant-${name.toLowerCase().replace(/[^a-z0-9]+/g,'-')}-paused`);await ctx.close();}
  const ctx=await context(B);const p=await ctx.newPage();await p.goto(`${B.origin}/`);const paused=await p.evaluate(async()=>{const r=await fetch('/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});return {status:r.status,body:await r.json()};});await ctx.close();
  assert.deepEqual([paused.status,paused.body.code],[503,'paused']);const models=B.count('api.anthropic.com')+B.count('api.openai.com');assert.equal(models,0,'the Worker called a model');
  return `components drawn: ${seen.join(', ')}; /api/generate requests ${calls}; model calls ${models}; a direct POST answers ${paused.status} ${paused.body.code}`;});
 await dispose();
 // --- Worker C: sales paused as production pauses them: plans in force (PAYMENTS_ENABLED=true), checkout closed. ----
 const closed=dodoMock();w=await boot({port:PORT,claude,vars:{...on,...dodoVars(closed),PAYMENTS_ENABLED:'true',CHECKOUT_ENABLED:'false'},mocks:{dodo:closed}});const C=w;
 await step('sales paused: Espresso keeps the edit prompt and one tab, Latte edits, the account dialog says plans carry on',async()=>{const seen=[];
  for(const tier of [undefined,'latte']){const who=await person(C,{tier,account:true,credits:0});const ctx=await context(C);await cookie(ctx,who.token);const {p,errors}=await studio(C,ctx);
   await sourcePanel(p);await p.locator('.document-editor').fill(MERMAID);await p.getByRole('button',{name:/Draw it · instant, free/}).click();await drawn(p,5);await steady(p);
   await p.locator('[data-tour="edit"]').click();const prompt=await gate(p,'edit'),pressed=await p.locator('[data-tour="edit"]').getAttribute('aria-pressed'),note=prompt?(await p.locator('.upg').innerText()).replace(/\s+/g,' '):'';
   if(prompt){await shot(p,'paused-espresso-edit-1440');await p.keyboard.press('Escape');await p.locator('.upg').waitFor({state:'hidden',timeout:5000});}
   const count=await p.locator('.studio-tab-count').innerText();await p.getByRole('button',{name:'New diagram tab'}).click();
   await p.waitForFunction(()=>document.querySelectorAll('.studio-tab').length>=2||/tab/.test(document.querySelector('.toast')?.textContent??''),undefined,{timeout:10000});const open=await p.locator('.studio-tab').count(),told=await p.locator('.toast').innerText().catch(()=>'');
   if(tier){assert.equal(prompt,false,'Latte: no upgrade prompt');assert.equal(pressed,'true','Latte: the canvas is in edit mode');assert.deepEqual([count,open],['1/3',2],'Latte: 3 tabs, a second one opens');}
   else{assert.equal(prompt,true,'Espresso: editing opens the upgrade prompt');assert.notEqual(pressed,'true','Espresso: the canvas stays view-only');assert.match(note,/New plans and upgrades are paused for now/,`the prompt says: ${note.slice(0,200)}`);
    assert.deepEqual([count,open],['1/1',1],'Espresso: one tab, and no second one opens');assert.match(told,/1 tab is the most at once/,`the note: ${told}`);}
   assert.deepEqual(errors,[]);await ctx.close();
   const home=await context(C);await cookie(home,who.token);const q=await home.newPage();last=q;await q.goto(`${C.origin}/`);const text=squash(await (await wallet(q,'New plans and upgrades are paused for now. Every plan and its credits carry on as usual.')).innerText());
   assert.ok(text.includes('New plans and upgrades are paused for now. Every plan and its credits carry on as usual.'),`${tier??'espresso'} account dialog: ${text.slice(0,240)}`);if(!tier)await shot(q,'paused-account-dialog-1440');await home.close();
   seen.push(`${tier??'espresso'}: ${prompt?'upgrade prompt (paused copy), canvas unchanged':'edit mode'}, tabs ${count} with ${open} open after New tab`);}
  return `${seen.join('; ')}; the account dialog says plans carry on`;});
 await dispose();
 // --- Worker D: the free-pool breaker has tripped ($60 of free model spend this month). ------------------------------
 w=await boot({port:PORT,claude,vars:on});const D=w;const now=new Date();
 await D.db.prepare('INSERT INTO limits(key,count,expires) VALUES(?,60000000,?)').bind(`spend:free:${now.getUTCFullYear()}${String(now.getUTCMonth()+1).padStart(2,'0')}`,Math.floor(Date.now()/1000)+86400).run();
 await step('instant imports: Mermaid draws with 0 calls to /api/generate while the free-pool breaker has tripped',async()=>{const who=await person(D,{source:'free',account:true});const ctx=await context(D);await cookie(ctx,who.token);const {p,errors,generate}=await studio(D,ctx);
  await sourcePanel(p);await p.locator('.document-editor').fill(MERMAID);await p.getByRole('button',{name:/Draw it · instant, free/}).click();await drawn(p,5);await steady(p);const n=await nodes(p),file=await shot(p,'instant-mermaid-breaker');
  assert.equal(generate.length,0,'/api/generate called');const free=await p.evaluate(async d=>{const r=await fetch('/api/generate',{method:'POST',headers:{'Content-Type':'application/json','X-Turnstile-Token':'pass:generate'},body:JSON.stringify({requestId:crypto.randomUUID(),document:d})});return {status:r.status,body:await r.json()};},DOC);
  assert.deepEqual([free.status,free.body.code],[503,'free_paused']);const models=D.count('api.anthropic.com')+D.count('api.openai.com');assert.equal(models,0,'the Worker called a model');assert.deepEqual(errors,[]);await ctx.close();
  return `${n} components drawn; /api/generate requests from the import 0; an Espresso AI draw answers ${free.status} ${free.body.code}; model calls ${models}; ${file}`;});
 await dispose();

 // EXPLAIN (WS-F, with WS-D's chips and kit shapes): the explain parts show only for a viewer /api/me admits. Off, even
 // an admin sees today's three modes, no status chip and no kit shapes; under staff a non-admin sees the same. For both,
 // a version-2 project (cs-civic, its court drawn with the registry gavel) opened from a file draws its shape: the read
 // path is always on (D4). Under staff an admin draws a topic lesson against the mock and sees the drafted script, and
 // sees the chips and the shortlist, where picking a candidate clears the chip.
 const L=lessonScenes(),BOSS='boss@example.test',modes=async p=>{await sourcePanel(p);return p.locator('.source-modes[aria-label="Architecture source"] [role=tab]').allInnerTexts();};
 const CIVIC=fixture('projects/cs-civic.v2.archie.json'),GAVEL=KIT_SHAPE_NAMES.gavel;
 /** cs-civic through the source panel's "Open a file", as a visitor uploads a saved project; until the court is the gavel. */
 const openCivic=async p=>{await sourcePanel(p);await p.getByRole('tab',{name:'Paste'}).click();const chooser=p.waitForEvent('filechooser',{timeout:10000});await p.getByRole('button',{name:'Open a file'}).click();
  await (await chooser).setFiles({name:'cs-civic.v2.archie.json',mimeType:'application/json',buffer:Buffer.from(CIVIC)});
  await p.waitForFunction(id=>document.querySelector('.editor-canvas svg [data-node="court"]')?.getAttribute('data-icon')===id,GAVEL,{timeout:30000});await p.keyboard.press('Escape');await frame(p);};
 const select=async(p,id)=>{await p.locator(`.editor-canvas svg [data-node="${id}"]`).first().click();await p.locator('#editor-properties').waitFor({state:'visible',timeout:10000});await frame(p);};
 /** How many "Kit shapes" groups the Component shape picker offers. */
 const kitGroups=async p=>{await p.getByRole('combobox',{name:'Component shape'}).click();await p.locator('[cmdk-group-heading]').first().waitFor({timeout:10000});const n=await p.locator('[cmdk-group-heading]',{hasText:'Kit shapes'}).count();await p.keyboard.press('Escape');await frame(p);return n;};
 for(const [label,vars,admin] of [['EXPLAIN off: no Lesson tab, chip or kit shape, even for an admin; a cs_ project opens with its shape',{...on,ADMIN_EMAILS:BOSS},true],['EXPLAIN staff, a non-admin: no Lesson tab, chip or kit shape; a cs_ project opens with its shape',{...on,ADMIN_EMAILS:BOSS,EXPLAIN:'staff'},false]]){
  w=await boot({port:PORT,claude,vars});const E=w;
  await step(label,async()=>{const who=await person(E,{account:true,...admin?{email:BOSS}:{}});const ctx=await context(E);await cookie(ctx,who.token);const {p,errors}=await studio(E,ctx);
   const seen=await modes(p);assert.deepEqual(seen,['Paste','Repo','Image']);assert.equal(await p.getByRole('tab',{name:'Lesson'}).count(),0);
   const me=(await api(E,'/api/me',{cookie:who.cookie})).body;assert.ok(!('explain' in me),'/api/me carries explain');
   await openCivic(p);await select(p,'council');assert.equal(await p.locator('.editor-status-chip').count(),0,'no status chip');assert.equal(await kitGroups(p),0,'no kit shapes in the picker');
   assert.equal(await p.locator('.editor-canvas svg [data-node="court"]').first().getAttribute('data-icon'),GAVEL,'the court is still the gavel');
   assert.deepEqual(errors,[]);await ctx.close();return `modes ${seen.join(', ')}; /api/me has no explain key; cs-civic (version 2) opened from a file draws the court with the gavel ${GAVEL}; no status chip, no kit shapes in the picker`;});
  if(!admin){
   // One admin account on this Worker (an email belongs to one account), signed in afresh in each step's browser.
   let boss=null;const bossOf=async()=>boss??=await person(E,{account:true,email:BOSS});
   await step('EXPLAIN staff, an admin: the Lesson tab draws a topic and shows the AI-drafted script',async()=>{const who=await bossOf();const ctx=await context(E);await cookie(ctx,who.token);const {p,errors,generate}=await studio(E,ctx);
    const seen=await modes(p);assert.deepEqual(seen,['Paste','Repo','Image','Lesson']);await p.getByRole('tab',{name:'Lesson'}).click();await p.getByRole('tab',{name:'Topic'}).waitFor();
    const box=p.getByRole('textbox',{name:'Lesson'});assert.equal(await box.getAttribute('placeholder'),'How a vaccine trains the immune system');await box.fill(L.topic);claude.play([L.draft,L.extract]);
    const answered=p.waitForResponse(r=>new URL(r.url()).pathname==='/api/generate',{timeout:60000});await p.getByRole('button',{name:/Draw it · 1 credit/}).click();await drawn(p,5);await (await answered).finished();await steady(p);
    await sourcePanel(p);await p.getByText('AI-drafted script').waitFor({timeout:15000});const lines=await p.locator('.source-lesson-script li').allInnerTexts();assert.deepEqual(lines,L.draftText.trim().split('\n'));
    assert.equal(claude.seen.length,2,'two Claude calls');assert.ok(isLessonDraft(claude.seen[0].body)&&claude.seen[1].body.stream,'the draft, then the extraction');assert.equal(generate.length>=1,true);assert.deepEqual(errors,[]);
    const file=await shot(p,'studio-lesson-staff-admin'),n=await nodes(p);await ctx.close();return `modes ${seen.join(', ')}; ${n} components drawn from the topic; the source panel shows the ${lines.length}-line script badged "AI-drafted script"; Claude ${claude.seen.length} calls; ${file}`;});
   await step('EXPLAIN staff, an admin: status chips and the shortlist, and picking a candidate clears the chip',async()=>{const who=await bossOf();const ctx=await context(E);await cookie(ctx,who.token);const {p,errors}=await studio(E,ctx);
    assert.equal((await api(E,'/api/me',{cookie:who.cookie})).body.explain,true,'/api/me admits the admin');await openCivic(p);
    await select(p,'council');const chip=p.locator('.editor-status-chip');await chip.waitFor({timeout:10000});assert.equal(await chip.innerText(),'Needs review');
    const shortlist=await p.locator('.editor-shortlist-item').count();assert.equal(shortlist,3,'the council\'s shortlist');assert.equal(await kitGroups(p),1,'the picker offers the kit shapes');
    await select(p,'council');const file=await shot(p,'studio-chips-staff-admin');
    await p.getByRole('button',{name:'Use Discussion / debate'}).click();await p.waitForFunction(()=>document.querySelector('.editor-canvas svg [data-node="council"]')?.getAttribute('data-icon')==='discussion',null,{timeout:10000});
    assert.equal(await p.locator('.editor-status-chip').count(),0,'picking a candidate clears the chip');assert.deepEqual(errors,[]);await ctx.close();
    return `/api/me explain:true; the council shows "Needs review" with ${shortlist} candidates and the picker a Kit shapes group; "Use Discussion / debate" draws discussion and the chip is gone; ${file}`;});
   // A Lesson tab whose session lapses before "Draw it": the tab asks the visitor to sign in and keeps the draw for
   // after. Its Paste panel holds a document too, so a draw that fell back to it would be drawn and charged. The tab's
   // mode never changes on its own (the panel shown does), so the kept tab, and the draw resumed from it, are the lesson.
   const TODAY='Add at least 80 characters describing your components and how they connect.';
   /** The tab rows kept in this browser once they have stopped changing (no write for 0.9 s, past the studio's 0.6 s
    *  debounce), with at least one written after `since`. */
   const tabRows=p=>p.evaluate(()=>new Promise(resolve=>{const r=indexedDB.open('aa-drafts');r.onupgradeneeded=()=>r.transaction.abort();r.onerror=()=>resolve([]);
    r.onsuccess=()=>{try{const q=r.result.transaction('tabs','readonly').objectStore('tabs').getAll();q.onsuccess=()=>{r.result.close();resolve(q.result.map(x=>({mode:x.mode,text:x.text,lesson:x.lesson,at:x.at})));};q.onerror=()=>{r.result.close();resolve([]);};}catch{r.result.close();resolve([]);}};}));
   const keptAfter=async(p,since)=>{let at=-1,quiet=Date.now();const end=Date.now()+20000;for(;;){const rows=await tabRows(p),last=Math.max(0,...rows.map(r=>r.at||0));if(last!==at){at=last;quiet=Date.now();}
    if(last>since&&Date.now()-quiet>900)return rows;if(Date.now()>end)throw new Error(`the kept tabs did not settle after the change: ${JSON.stringify(rows.map(r=>({mode:r.mode,at:r.at})))}, since ${since}`);await new Promise(r=>setTimeout(r,200));}};
   const lapse=async(ctx)=>{const who=await bossOf();await E.db.prepare('UPDATE sessions SET expires=? WHERE wallet_id=?').bind(Date.now()+DAY,who.wallet).run();await cookie(ctx,who.token);const {p,errors}=await studio(E,ctx);await sourcePanel(p);
    await p.getByRole('tab',{name:'Paste'}).click();await p.getByRole('textbox',{name:'Workflow document'}).fill(DOC);
    await p.getByRole('tab',{name:'Lesson'}).click();await p.getByRole('textbox',{name:'Lesson'}).fill(L.topic);await frame(p);
    await E.db.prepare('UPDATE sessions SET expires=0 WHERE wallet_id=?').bind(who.wallet).run();const since=await p.evaluate(()=>Date.now());
    await p.getByRole('button',{name:/Draw it · 1 credit/}).click();await p.waitForFunction(()=>!!sessionStorage.getItem('aa-draw-after-sign-in'),null,{timeout:15000});
    const rows=await keptAfter(p,since),tab=rows.find(r=>r.text===DOC);
    assert.deepEqual(tab&&{mode:tab.mode,lesson:tab.lesson},{mode:'lesson',lesson:{kind:'topic',text:L.topic}},'the kept tab is still the lesson');
    return {p,errors,who};};
   const posted=p=>{const bodies=[];p.on('request',r=>{if(new URL(r.url()).pathname==='/api/generate'&&r.method()==='POST')bodies.push(JSON.parse(r.postData()||'{}'));});return bodies;};
   const onlyLesson=bodies=>{assert.ok(bodies.length>0,'a draw was resumed');for(const b of bodies){const {requestId,...rest}=b;assert.ok(requestId,'a request id');assert.deepEqual(rest,{lesson:{kind:'topic',text:L.topic}},`the resumed draw sent ${Object.keys(rest).join(', ')}`);}};
   const jobsOf=async wallet=>(await E.db.prepare("SELECT id,status,input FROM jobs WHERE wallet_id=? AND request_id NOT LIKE 'seed:%'").bind(wallet).all()).results;
   await step('EXPLAIN staff, an admin: a session that lapses in a Lesson tab: back from signing in, the draw sends the lesson, never the Paste text',async()=>{const ctx=await context(E);const {p,errors,who}=await lapse(ctx);
    await E.db.prepare('UPDATE sessions SET expires=? WHERE wallet_id=?').bind(Date.now()+DAY,who.wallet).run();const before=new Set((await jobsOf(who.wallet)).map(j=>j.id)),bodies=posted(p);
    claude.play([L.draft,L.extract]);const answered=p.waitForResponse(r=>new URL(r.url()).pathname==='/api/generate'&&r.status()===200,{timeout:60000});
    // The draw streams; its components arriving on the canvas is the sign it finished.
    await p.goto(`${E.origin}/?signed_in=1#studio`);await answered;await drawn(p,5);await steady(p);
    onlyLesson(bodies);const fresh=(await jobsOf(who.wallet)).filter(j=>!before.has(j.id)).map(({status,input})=>({status,input}));assert.deepEqual(fresh,[{status:'complete',input:'lesson'}],'one lesson charged, no text job');
    assert.equal(claude.seen.length,2,'two Claude calls');assert.ok(isLessonDraft(claude.seen[0].body),'the draft first');assert.deepEqual(errors,[]);
    const file=await shot(p,'studio-lesson-resumed'),n=await nodes(p);await ctx.close();
    return `kept tab mode lesson after the lapsed click; ${bodies.length} resumed POST(s), each {lesson:topic} only; ${n} components; jobs +1 {complete, lesson}, none text; Claude ${claude.seen.length} calls (draft, extraction); ${file}`;});
   await step('EXPLAIN staff, a non-admin back in a kept Lesson tab, before /api/me answers: the draw sends the lesson and gets today\'s 400, nothing charged',async()=>{const ctx=await context(E);const {p,errors}=await lapse(ctx);
    const q=await person(E,{account:true});await api(E,'/api/me',{cookie:q.cookie});const balance=await credits(E,q.wallet),bodies=posted(p);await cookie(ctx,q.token);
    // The page's /api/me answers 1.5 s late, so the resumed draw starts while the tab does not yet know who is back.
    let held=0;await ctx.route(url=>url.pathname==='/api/me',async r=>{held++;await new Promise(t=>setTimeout(t,1500));await r.continue();});claude.play([]);
    const answered=p.waitForResponse(r=>new URL(r.url()).pathname==='/api/generate',{timeout:60000});await p.goto(`${E.origin}/?signed_in=1#studio`);const res=await answered;
    assert.equal(res.status(),400);assert.deepEqual(await res.json(),{error:TODAY});onlyLesson(bodies);await p.getByRole('alert').filter({hasText:TODAY}).first().waitFor({timeout:15000});
    assert.equal(await credits(E,q.wallet),balance,'balance unchanged');assert.deepEqual(await jobsOf(q.wallet),[],'nothing reserved');assert.equal(claude.seen.length,0,'no model called');assert.ok(held>=1,'/api/me was held back');
    // The non-admin sees the Paste panel, with the document, and no Lesson tab; the tab is still a lesson underneath.
    const seen=await modes(p);assert.deepEqual(seen,['Paste','Repo','Image']);const box=p.getByRole('textbox',{name:'Workflow document'});assert.equal(await box.inputValue(),DOC);
    const since=await p.evaluate(()=>Date.now()),more=`${DOC}\nA scheduler sends a nightly report.`;await box.fill(more);const tab=(await keptAfter(p,since)).find(r=>r.text===more);
    assert.equal(tab?.mode,'lesson','the tab\'s mode is unchanged by who is signed in');assert.deepEqual(errors,[]);await ctx.close();
    return `resumed with /api/me held ${held} time(s) for 1.5 s; ${bodies.length} POST(s), each {lesson:topic} only; 400 "${TODAY}"; balance ${balance} unchanged, 0 jobs, 0 Claude calls; the panel shows ${seen.join(', ')} with the document, and the kept tab is still mode lesson`;});
  }
  await dispose();}
}catch(e){results.push({name:'browser pass',result:'fail',evidence:`stopped part-way: ${(e instanceof Error?e.message:String(e)).replace(/\s+/g,' ').slice(0,500)}`});console.log(`FAIL  ${ENGINE} | browser pass stopped part-way\n      ${e instanceof Error?e.message:e}`);
}finally{await dispose();await browser.close();claude.close();
 // The page's own outside requests are stubbed or refused here; the Worker's go to its mocks, and one to any other host fails.
 results.push({name:'no request left this machine',result:outside.length?'fail':'pass',evidence:outside.length?`the Worker called unmocked hosts: ${[...new Set(outside)].join('; ')}`.slice(0,600):`the Worker reached only its mocks; the page's outside requests were stubbed (Turnstile script, OAuth consent) or refused${refused.length?`: ${[...new Set(refused)].join('; ')}`.slice(0,400):' (none)'}`});
 writeFileSync(`${OUT}/browser.json`,JSON.stringify({engine:ENGINE,version:VERSION,results},null,1));}
const failed=results.filter(r=>r.result!=='pass'&&r.result!=='not applicable'),na=results.filter(r=>r.result==='not applicable');console.log(`${failed.length?'FAIL':'PASS'}: ${results.length-failed.length-na.length}/${results.length} browser checks pass, ${na.length} not applicable, in ${ENGINES[ENGINE]} ${VERSION} on the built Worker. Screenshots: ${SHOTS}`);
process.exit(failed.length?1:0);
