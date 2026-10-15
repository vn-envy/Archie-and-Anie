import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {randomBytes,createHash} from 'node:crypto';
import {readFile,mkdtemp} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {Miniflare} from 'miniflare';
import {outcome} from '../lib/commerce/outcome.ts';
import {createWallet,reserve,finish,saveResult,recordJob} from '../lib/commerce/ledger.ts';

/** The studio keeps its work: tabs survive a reload, the pasted document survives the sign-in round trip and the draw
 *  resumes, a draw cut off by a reload or a dropped connection is recovered without a second credit, failures are
 *  visible with a retry, phone photos are downscaled, Espresso reopens a saved project, and signing out (or another
 *  account) never shows one person's kept tabs to the next.
 *  Part one checks the result lookup against a real Miniflare D1, then (for a local base) the real endpoint on the
 *  runtime against its local D1. Part two drives the built studio on the local Workers runtime with /api/me,
 *  /api/generate and /api/generate/result mocked, so nothing spends money.
 *  Usage: npm run build && npm run cf:local -- --port 8813, then
 *  PW_ROOT=<dir holding node_modules/playwright-core> CHROME=<chromium binary> node scripts/check-persistence.mjs http://127.0.0.1:8813
 *  The base must be the runtime's SITE_ORIGIN. With no base, only part one runs. */
const base=process.argv[2];let checks=0;const pass=()=>checks++;

// --- part one: how a draw ended, by request ID, scoped to the wallet -----------------------------------------------
const mf=new Miniflare({modules:true,script:'export default {fetch(){return new Response("test")}}',d1Databases:{DB:'persistence-tests'}});
try{
 const db=await mf.getD1Database('DB');
 const journal=JSON.parse(await readFile('drizzle/meta/_journal.json','utf8'));
 for(const entry of journal.entries)for(const sql of (await readFile(`drizzle/${entry.tag}.sql`,'utf8')).split('--> statement-breakpoint').filter(s=>s.trim()))await db.prepare(sql).run();
 const w=await createWallet(db),other=await createWallet(db);
 await db.prepare("INSERT INTO grants(payment_id,order_id,wallet_id,credits,expires,source,created_at) VALUES('g_p',NULL,?,5,?,'test',?)").bind(w.id,Date.now()+86400000,Date.now()).run();
 const kept=crypto.randomUUID(),job=await reserve(db,w.id,kept,5);
 assert.deepEqual(await outcome(db,w.id,kept),{status:'drawing'});
 await finish(db,job,true);await saveResult(db,job,w.id,kept,JSON.stringify({architecture:{title:'Kept'},balance:4}));
 assert.deepEqual(await outcome(db,w.id,kept),{status:'complete',result:{architecture:{title:'Kept'},balance:4}});
 assert.deepEqual(await outcome(db,other.id,kept),{status:'none'},'another wallet learns nothing');pass();
 const dropped=crypto.randomUUID();await finish(db,await reserve(db,w.id,dropped,5),false);
 assert.deepEqual(await outcome(db,w.id,dropped),{status:'failed'},'a released draw is failed, so the tab starts a new request');pass();
 const lapsed=crypto.randomUUID();await reserve(db,w.id,lapsed,5);
 assert.deepEqual(await outcome(db,w.id,lapsed,Date.now()+301000),{status:'failed'},'a lease past five minutes will not complete');pass();
 await db.prepare('UPDATE job_results SET expires=? WHERE request_id=?').bind(Date.now()-1,kept).run();
 assert.deepEqual(await outcome(db,w.id,kept,Date.now()+301000),{status:'gone'},'after 24 hours the result is gone');pass();
 // The route marks a job complete, stamps it, then stores its result: in between, a tab is told to keep waiting,
 // never 'gone' (which would have it draw, and pay, again).
 const settling=crypto.randomUUID(),sjob=await reserve(db,w.id,settling,5);await finish(db,sjob,true);
 assert.deepEqual(await outcome(db,w.id,settling),{status:'drawing'},'complete, not yet stamped');
 await recordJob(db,sjob,{latencyMs:1,input:'text'});assert.deepEqual(await outcome(db,w.id,settling),{status:'drawing'},'stamped, result on its way');
 await saveResult(db,sjob,w.id,settling,JSON.stringify({architecture:{title:'Late'}}));assert.equal((await outcome(db,w.id,settling)).status,'complete');
 const unsaved=crypto.randomUUID(),ujob=await reserve(db,w.id,unsaved,5);await finish(db,ujob,true);await recordJob(db,ujob,{latencyMs:1,input:'text'});
 assert.deepEqual(await outcome(db,w.id,unsaved,Date.now()+31000),{status:'gone'},'a result that was never stored is gone once the half minute is up');pass();
 for(const id of [crypto.randomUUID(),'not-a-uuid',undefined,42])assert.deepEqual(await outcome(db,w.id,id),{status:'none'});pass();
}finally{await mf.dispose();}
if(!base){console.log(`PASS: ${checks} result-lookup scenarios. Pass the local runtime's origin to run the studio checks.`);process.exit(0);}

// --- the real endpoint on the local runtime, against its local D1 (a throwaway wallet, removed afterwards) -----------
if(['127.0.0.1','localhost'].includes(new URL(base).hostname)){
 const token=randomBytes(32).toString('hex'),hash=createHash('sha256').update(token).digest('hex'),w='w-persistence-check',now=Date.now();
 const ids={complete:crypto.randomUUID(),drawing:crypto.randomUUID(),failed:crypto.randomUUID()};
 const sql=command=>{const r=spawnSync(process.execPath,['--import','./scripts/sites-env.mjs','./node_modules/wrangler/bin/wrangler.js','d1','execute','DB','--local','--persist-to','.wrangler/state','--config','dist/server/wrangler.json','--yes','--command',command],{encoding:'utf8'});if(r.status!==0)throw new Error(r.stderr||r.stdout);};
 const clean=`DELETE FROM job_results WHERE wallet_id='${w}';DELETE FROM jobs WHERE wallet_id='${w}';DELETE FROM wallets WHERE id='${w}';`;
 sql(clean+`INSERT INTO wallets(id,session_hash,recovery_hash,session_expires,created_at) VALUES('${w}','${hash}','r${hash.slice(1)}',${now+3600000},${now});
  INSERT INTO jobs(id,wallet_id,request_id,status,created_at) VALUES('${w}-1','${w}','${ids.complete}','complete',${now}),('${w}-2','${w}','${ids.drawing}','reserved',${now}),('${w}-3','${w}','${ids.failed}','failed',${now});
  INSERT INTO job_results(job_id,wallet_id,request_id,payload,expires) VALUES('${w}-1','${w}','${ids.complete}','{"architecture":{"title":"Kept"}}',${now+86400000});`);
 const ask=(id,cookie=true)=>fetch(`${base}/api/generate/result?requestId=${id}`,{headers:cookie?{cookie:`aa-wallet-local=${token}`}:{}}).then(async r=>({status:r.status,body:await r.json()}));
 try{
  const done=await ask(ids.complete);assert.equal(done.status,200);assert.deepEqual(done.body,{status:'complete',result:{architecture:{title:'Kept'}}});
  assert.equal((await ask(ids.drawing)).body.status,'drawing');assert.equal((await ask(ids.failed)).body.status,'failed');assert.equal((await ask(crypto.randomUUID())).body.status,'none');
  assert.equal((await ask(ids.complete,false)).status,401,'another browser cannot read it');pass();
 }finally{sql(clean);}
}

// --- part two: the studio in a browser -----------------------------------------------------------------------------
const require=createRequire(path.join(process.env.PW_ROOT||process.cwd(),'package.json'));
const {chromium}=require('playwright-core');
const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
const plan=(tier,signedIn,balance)=>({enabled:true,plans:true,checkout:true,signIn:{google:false,github:true,email:false},siteKey:'',contact:'hello@example.com',signedIn,
 account:signedIn?{name:'Test',email:'test@example.com',github:true,bonus:true}:null,plan:tier,interval:null,renews:null,billing:false,
 entitlements:{credits:0,edit:tier!=='espresso',badge:tier==='espresso',repos:0},balance,expires:null,launch:{remaining:1990,credits:2}});
const example=JSON.parse(await (await fetch(`${base}/examples/v3-02-teacher-phenology.json`)).text()).architecture;
const DOC='# Library lending\n\nA member searches the catalogue on the website. The loans service checks availability in the inventory database, reserves the copy, and the notification worker emails the member when it is ready to collect.';
const MERMAID='flowchart LR\n  web[Web app] --> api[Orders API]\n  api --> db[(Orders DB)]\n  api --> queue[Event queue]\n  queue --> worker[Fulfilment worker]';
const errors=[];

/** A browser context with the account and the AI endpoints answered here. `state` can change between steps. */
async function studio(state){
 const ctx=await browser.newContext({viewport:{width:1400,height:900},acceptDownloads:true});
 await ctx.addInitScript(()=>{try{localStorage.setItem('aa-tour-v1','done');}catch{}});
 state.posts=[];state.lookups=[];state.auth=0;
 await ctx.route('**/api/me',r=>r.fulfill({json:state.me}));
 await ctx.route('**/api/events',r=>r.fulfill({json:{ok:true}}));
 await ctx.route('**/api/generate',async r=>{const body=JSON.parse(r.request().postData()||'{}');state.posts.push(body);return state.generate(r,body);});
 // A lookup answer can be late (a promise) or an HTTP error ({http:429}).
 await ctx.route('**/api/generate/result?*',async r=>{const id=new URL(r.request().url()).searchParams.get('requestId');state.lookups.push(id);const a=await state.result(id);return a?.http?r.fulfill({status:a.http,json:{error:'Too many requests.'}}):r.fulfill({json:a});});
 await ctx.route('**/api/auth/github',r=>{state.auth++;state.me=state.afterSignIn;return r.fulfill({status:302,headers:{location:`${base}/?signed_in=new#studio`}});});
 await ctx.route('**/api/auth/signout',r=>{state.me=state.afterSignOut;return r.fulfill({json:{ok:true}});});
 return ctx;
}
async function page(ctx){const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.dialogs=[];p.on('dialog',d=>{p.dialogs.push(d.type());void d.accept();});await p.goto(`${base}/#studio`);await p.waitForSelector('.studio-tabs',{timeout:30000});await p.waitForTimeout(500);return p;}
const nodes=p=>p.locator('.editor-canvas svg [data-node]').count();
const titles=p=>p.locator('.studio-tab-title').allInnerTexts();
async function sourcePanel(p){if(await p.locator('.document-editor').isVisible().catch(()=>false))return;const bring=p.getByRole('button',{name:/Bring your architecture/});if(await bring.isVisible().catch(()=>false))await bring.click();else await p.locator('#editor-tool-source').click();await p.locator('.source-panel').waitFor();}
const toast=async(p,text)=>{await p.locator('.toast',{hasText:text}).waitFor({timeout:10000});};
const settle=p=>p.waitForTimeout(1200);
const sleep=ms=>new Promise(t=>setTimeout(t,ms));
const stored=p=>p.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('aa-drafts',1);r.onupgradeneeded=()=>r.result.createObjectStore('tabs',{keyPath:'key'});r.onerror=()=>reject(r.error);r.onsuccess=()=>{const g=r.result.transaction('tabs').objectStore('tabs').getAll();g.onsuccess=()=>{r.result.close();resolve(g.result);};};}));
const drawError=p=>p.locator('.source-go .error');

try{
 // 1. Reload brings back every tab, the edits and the pasted text; the leave warning is accurate.
 {const s={me:plan('latte',true,5),generate:r=>r.abort(),result:()=>({status:'none'})};const ctx=await studio(s),p=await page(ctx);
  await sourcePanel(p);await p.locator('.document-editor').fill(MERMAID);await p.getByRole('button',{name:/Draw it · instant, free/}).click();await p.waitForSelector('.editor-canvas svg [data-node]');
  await p.locator('.studio-tab.is-active button[role=tab]').dblclick();await p.getByLabel('Diagram name').fill('Orders flow EDITED');await p.keyboard.press('Enter');await p.waitForTimeout(400);
  const first=await nodes(p);
  await p.getByRole('button',{name:'New diagram tab'}).click();await sourcePanel(p);await p.locator('.source-examples .source-chip',{hasText:'Classroom'}).click();await p.waitForSelector('.editor-canvas svg [data-node]');
  await p.getByRole('button',{name:'New diagram tab'}).click();await sourcePanel(p);await p.locator('.document-editor').fill(DOC);
  const before=await titles(p);await settle(p);
  p.dialogs.length=0;await p.reload();await p.waitForSelector('.studio-tabs');await toast(p,'Restored your diagrams.');
  assert.deepEqual(p.dialogs,[],'everything was kept, so reloading does not warn');
  assert.deepEqual(await titles(p),before,'all three tabs come back, in order');assert.equal(before[0],'Orders flow EDITED');
  // A tab with only a source opens on it.
  await p.locator('.document-editor').waitFor({state:'visible',timeout:3000});assert.equal(await p.locator('.document-editor').inputValue(),DOC,'the tab on screen keeps its pasted text');
  await p.locator('.studio-tab button[role=tab]').first().click();await p.waitForSelector('.editor-canvas svg [data-node]');assert.equal(await nodes(p),first,'the edited canvas comes back');pass();
  // A change not yet written warns; the reload still keeps it.
  await sourcePanel(p);await p.locator('.document-editor').fill(MERMAID+'\n  worker --> mail[Mailer]');await p.waitForTimeout(100);p.dialogs.length=0;await p.reload();await p.waitForSelector('.studio-tabs');
  assert.deepEqual(p.dialogs,['beforeunload'],'a change still waiting to be kept warns before leaving');pass();
  // Closing a tab forgets it.
  await p.locator('.studio-tab button[role=tab]').nth(2).click({button:'middle'});await settle(p);await p.reload();await p.waitForSelector('.studio-tabs');await p.waitForTimeout(600);
  assert.equal((await titles(p)).length,2,'a closed tab does not come back');pass();
  await ctx.close();}

 // 2. "Draw it · sign in" keeps the document across GitHub and draws once they are back, with no "Leave site?".
 {const s={me:plan('espresso',false,0),afterSignIn:plan('espresso',true,2),generate:async r=>{await new Promise(t=>setTimeout(t,1500));return r.fulfill({json:{architecture:example,balance:1}});},result:()=>({status:'none'})};const ctx=await studio(s),p=await page(ctx);
  await sourcePanel(p);await p.locator('.source-examples .source-chip',{hasText:'Operations'}).click();await p.waitForSelector('.editor-canvas svg [data-node]');
  await sourcePanel(p);await p.locator('.document-editor').fill(DOC);await p.getByRole('button',{name:'Draw it · sign in'}).click();
  await p.getByRole('link',{name:'Continue with GitHub'}).waitFor();p.dialogs.length=0;await p.getByRole('link',{name:'Continue with GitHub'}).click();
  await p.waitForURL(/#studio/);await toast(p,'Signed in. Drawing your diagram now.');await p.waitForFunction(()=>document.querySelectorAll('.editor-canvas svg [data-node]').length>0);
  assert.deepEqual(p.dialogs,[],'the site\'s own sign-in link does not ask to leave');
  assert.equal(s.posts.length,1,'the draw resumed once');assert.equal(s.posts[0].document,DOC,'with the pasted document');
  await toast(p,'Your diagram is ready');assert.equal(await p.locator('[role=dialog]').count(),0,'no welcome dialog over the draw');
  await sourcePanel(p);assert.equal(await p.locator('.document-editor').inputValue(),DOC);pass();
  await ctx.close();}
 // The same with a picture: the whiteboard photo comes back and is what gets read.
 {const s={me:plan('espresso',false,0),afterSignIn:plan('espresso',true,2),generate:r=>r.fulfill({json:{architecture:example,balance:1}}),result:()=>({status:'none'})};const ctx=await studio(s),p=await page(ctx);
  await sourcePanel(p);await p.getByRole('tab',{name:'Image'}).click();
  const png=await p.evaluate(async()=>{const c=document.createElement('canvas');c.width=320;c.height=200;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,320,200);g.strokeRect(20,60,90,60);g.strokeRect(210,60,90,60);g.beginPath();g.moveTo(110,90);g.lineTo(210,90);g.stroke();
   const b=new Uint8Array(await (await new Promise(r=>c.toBlob(r,'image/png'))).arrayBuffer());let s='';for(const x of b)s+=String.fromCharCode(x);return btoa(s);});
  await p.locator('input[type=file][accept^="image/"]').setInputFiles({name:'whiteboard.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});await p.locator('.picture-preview img').waitFor();
  await p.getByRole('button',{name:'Draw it · sign in'}).click();await p.getByRole('link',{name:'Continue with GitHub'}).click();
  await p.waitForURL(/#studio/);await p.waitForFunction(()=>document.querySelectorAll('.editor-canvas svg [data-node]').length>0);
  assert.equal(s.posts.length,1);assert.equal(s.posts[0].image,`data:image/png;base64,${png}`,'the kept picture was drawn');assert.equal(s.posts[0].document,undefined);pass();
  await ctx.close();}

 // 3. Failures are visible with a retry; retrying a cut-off draw asks the server first and is not charged again.
 {let answer=null;const s={me:plan('latte',true,5),generate:r=>r.fulfill({status:200,headers:{'content-type':'text/event-stream'},body:': working\n\n'}),result:()=>answer??{status:'none'}};const ctx=await studio(s),p=await page(ctx);
  await sourcePanel(p);await p.locator('.document-editor').fill(DOC);await p.getByRole('button',{name:'Draw it · 1 credit'}).click();
  const error=p.locator('.source-go .error');await error.waitFor({state:'visible'});const box=await error.boundingBox();
  assert.ok(box&&box.width>0&&box.height>0,'the reason is on screen, not in a closed panel');assert.match(await error.innerText(),/interrupted/);
  assert.equal(await p.locator('.studio-tab.is-active').getAttribute('class').then(c=>c.includes('is-drawing')),false);
  const kept=s.posts[0].requestId;answer={status:'complete',result:{architecture:example,balance:4}};
  await error.getByRole('button',{name:'Try again'}).click();await toast(p,'Your diagram is back. No new credit used.');
  assert.deepEqual(s.lookups,[kept],'the retry asked about the same request');assert.equal(s.posts.length,1,'and did not draw (or charge) again');assert.ok(await nodes(p)>0);pass();
  // A plain server error (credit released) shows too, and the next draw is a new request.
  s.generate=r=>r.fulfill({status:503,json:{error:'Generation is temporarily unavailable. Your credit has been released. Please try again shortly.'}});
  await sourcePanel(p);await p.locator('.document-editor').fill(DOC+' Members can also renew a loan online.');await p.getByRole('button',{name:'Draw it · 1 credit'}).click();
  await error.waitFor({state:'visible'});assert.match(await error.innerText(),/credit has been released/);assert.ok((await error.boundingBox()).height>0);
  answer={status:'failed'};await error.getByRole('button',{name:'Try again'}).click();await error.waitFor({state:'visible'});
  assert.equal(s.posts.length,3);assert.notEqual(s.posts[2].requestId,s.posts[1].requestId,'a failed request is not reused');assert.equal(s.lookups.length,1,'nothing to look up after a plain failure');pass();
  // A cut-off draw that did finish but whose diagram is gone is said so, and nothing is drawn (or paid) until asked.
  s.generate=r=>r.fulfill({status:200,headers:{'content-type':'text/event-stream'},body:': working\n\n'});
  await sourcePanel(p);await p.locator('.document-editor').fill(DOC+' Fines are charged for late returns.');await p.getByRole('button',{name:'Draw it · 1 credit'}).click();
  await error.filter({hasText:/interrupted/}).waitFor();answer={status:'gone'};const cut=s.posts[3].requestId;
  await error.getByRole('button',{name:'Try again'}).click();await error.filter({hasText:/could not be brought back/}).waitFor();
  assert.equal(s.posts.length,4,'a gone result does not start a paid draw by itself');assert.equal(s.lookups.at(-1),cut);
  s.generate=r=>r.fulfill({json:{architecture:example,balance:3}});await error.getByRole('button',{name:'Try again'}).click();await toast(p,'Your diagram is ready');
  assert.equal(s.posts.length,5);assert.notEqual(s.posts[4].requestId,cut,'drawing again, once asked, is a new request');pass();
  await ctx.close();}

 // 4. A reload in the middle of a draw keeps the request and brings the finished diagram back without a new credit.
 {let polls=0;const s={me:plan('latte',true,5),generate:()=>new Promise(()=>{}),result:()=>++polls===1?{status:'drawing'}:{status:'complete',result:{architecture:example,balance:4}}};const ctx=await studio(s),p=await page(ctx);
  await sourcePanel(p);await p.locator('.document-editor').fill(DOC);await p.getByRole('button',{name:'Draw it · 1 credit'}).click();
  await p.waitForFunction(()=>document.querySelector('.studio-tab.is-active')?.classList.contains('is-drawing'));await p.waitForTimeout(800);
  const kept=s.posts[0].requestId;p.dialogs.length=0;await p.reload();await p.waitForSelector('.studio-tabs');
  assert.deepEqual(p.dialogs,['beforeunload'],'leaving mid-draw warns');
  await p.waitForFunction(()=>document.querySelector('.studio-tab.is-active')?.classList.contains('is-drawing'),null,{timeout:5000});
  await toast(p,'Your diagram is back. No new credit used.');assert.ok(await nodes(p)>0);
  assert.ok(s.lookups.length>=2&&s.lookups.every(id=>id===kept),'the same request was asked about, and waited for');assert.equal(s.posts.length,1,'no second draw');
  await p.getByRole('button',{name:/Plan and credits: Latte, 4 AI credits/}).waitFor({timeout:3000});pass();// the balance the recovered draw left
  await settle(p);await p.reload();await p.waitForSelector('.studio-tabs');await p.waitForTimeout(800);assert.equal(s.lookups.length,polls,'once recovered, the request is forgotten');pass();
  await ctx.close();}

 /** A tab reloaded in the middle of a draw, whose lookups `result` answers. */
 async function midDraw(result){const s={me:plan('latte',true,5),generate:()=>new Promise(()=>{}),result};const ctx=await studio(s),p=await page(ctx);
  await sourcePanel(p);await p.locator('.document-editor').fill(DOC);await p.getByRole('button',{name:'Draw it · 1 credit'}).click();
  await p.waitForFunction(()=>document.querySelector('.studio-tab.is-active')?.classList.contains('is-drawing'));await p.waitForTimeout(800);
  const id=s.posts[0].requestId;await p.reload();await p.waitForSelector('.studio-tabs');return {s,ctx,p,id};}
 // 4b. The draw did not finish: said so, with a retry that is a new request (the credit came back).
 {const {s,ctx,p,id}=await midDraw(()=>({status:'failed'}));
  await drawError(p).filter({hasText:'That draw did not finish. Your credit was given back.'}).waitFor();assert.ok((await drawError(p).boundingBox()).height>0);
  s.generate=r=>r.fulfill({json:{architecture:example,balance:4}});await drawError(p).getByRole('button',{name:'Try again'}).click();await toast(p,'Your diagram is ready');
  assert.equal(s.posts.length,2);assert.notEqual(s.posts[1].requestId,id);pass();await ctx.close();}
 // 4c. The first lookup is slow (a phone after a discard): the button cannot start a second draw meanwhile.
 {let n=0;const {s,ctx,p}=await midDraw(async()=>{if(++n===1){await sleep(2500);return {status:'complete',result:{architecture:example,balance:4}};}return {status:'drawing'};});
  const draw=p.locator('.generate-button');await draw.waitFor();assert.equal(await draw.isDisabled(),true,'busy while the kept draw is looked up');
  await draw.click({force:true,timeout:1000}).catch(()=>{});await toast(p,'Your diagram is back. No new credit used.');await sleep(600);
  assert.equal(s.posts.length,1,'no second draw for a diagram that was on its way');assert.equal(n,1,'one lookup at a time');pass();await ctx.close();}
 // 4d. The server is busy (429) at first: the restored tab backs off and asks again rather than going quiet.
 {let n=0;const {s,ctx,p}=await midDraw(()=>++n===1?{http:429}:{status:'complete',result:{architecture:example,balance:4}});
  await p.locator('.toast',{hasText:'Your diagram is back. No new credit used.'}).waitFor({timeout:15000});assert.equal(n,2);assert.equal(s.posts.length,1);pass();await ctx.close();}
 // 4e. Back from signing in with a draw kept from before: the resumed draw and the restored tab's lookup share one
 //     answer. The first lookup is late with the finished diagram; any second lookup would hear 'drawing'.
 {let n=0;const s={me:plan('latte',true,5),afterSignIn:plan('latte',true,5),generate:r=>r.fulfill({status:200,headers:{'content-type':'text/event-stream'},body:': working\n\n'}),
   result:async()=>{if(++n===1){await sleep(2500);return {status:'complete',result:{architecture:example,balance:4}};}return {status:'drawing'};}};const ctx=await studio(s),p=await page(ctx);
  await sourcePanel(p);await p.locator('.document-editor').fill(DOC);await p.getByRole('button',{name:'Draw it · 1 credit'}).click();await drawError(p).filter({hasText:/interrupted/}).waitFor();
  const id=s.posts[0].requestId;s.me=plan('latte',false,0);// signed out since, so the retry goes by way of GitHub
  await drawError(p).getByRole('button',{name:'Try again'}).click();await p.getByRole('link',{name:'Continue with GitHub'}).click();
  // Long enough for a second lookup's 5 s wait to run out and draw again, as it did before lookups were shared.
  await p.waitForURL(/signed_in|#studio/);await toast(p,'Your diagram is back. No new credit used.');await sleep(6000);
  assert.equal(s.posts.length,1,'the resumed draw did not draw again');assert.ok(s.lookups.every(x=>x===id));assert.equal(n,1,'one shared lookup');assert.ok(await nodes(p)>0);pass();await ctx.close();}

 // 5. Espresso saves a project and reopens it, from the Project menu or the source panel, without a credit or a plan.
 {const s={me:plan('espresso',true,0),generate:r=>r.abort(),result:()=>({status:'none'})};const ctx=await studio(s),p=await page(ctx);
  await sourcePanel(p);await p.locator('.source-examples .source-chip',{hasText:'Classroom'}).click();await p.waitForSelector('.editor-canvas svg [data-node]');const count=await nodes(p);
  await p.getByRole('button',{name:'Project menu'}).click();const saving=p.waitForEvent('download');await p.getByRole('menuitem',{name:/Save editable project/}).click();
  const file=path.join(await mkdtemp(path.join(tmpdir(),'aa-persist-')),'classroom.archie.json');await (await saving).saveAs(file);await ctx.close();
  const fresh=await studio(s),q=await page(fresh);
  await q.getByRole('button',{name:'Project menu'}).click();const chooser=q.waitForEvent('filechooser',{timeout:5000});await q.getByRole('menuitem',{name:/Open editable project/}).click();
  await (await chooser).setFiles(file);await q.waitForSelector('.editor-canvas svg [data-node]');assert.equal(await nodes(q),count);
  assert.equal(await q.locator('[role=dialog]').count(),0,'no upgrade dialog');assert.equal(await q.getByRole('button',{name:'Edit',exact:true}).getAttribute('aria-pressed'),'false','opened to watch, not to edit');pass();
  // Espresso has one tab: closing it gives a fresh one, whose source panel takes the same file.
  await q.locator('.studio-tab button[role=tab]').first().click({button:'middle'});await q.waitForTimeout(500);
  await sourcePanel(q);const opening=q.waitForEvent('filechooser');await q.locator('.source-open').click();await (await opening).setFiles(file);
  await toast(q,'Project opened. No credit used.');assert.equal(await q.locator('.document-editor').inputValue(),'','the project is not pasted as a document to spend a credit on');assert.equal(await nodes(q),count);pass();
  // Other JSON that only mentions an architecture is read as a document; a broken .archie.json says what is wrong.
  const api=JSON.stringify({openapi:'3.0.0',info:{title:'Loans',version:1},architecture:'see the design doc',paths:{'/loans':{get:{summary:'List loans'}}}},null,1);
  await sourcePanel(q);let picking=q.waitForEvent('filechooser');await q.locator('.source-open').click();await (await picking).setFiles({name:'openapi.json',mimeType:'application/json',buffer:Buffer.from(api)});
  await q.waitForFunction(v=>document.querySelector('.document-editor')?.value===v,api);assert.equal(await drawError(q).count(),0);
  picking=q.waitForEvent('filechooser');await q.locator('.source-open').click();await (await picking).setFiles({name:'broken.archie.json',mimeType:'application/json',buffer:Buffer.from('{"version":1,"architecture":{"title":"x"}}')});
  await drawError(q).waitFor();pass();
  await fresh.close();}

 // 6. A phone photo over 4 MB is downscaled in the browser instead of refused.
 {const s={me:plan('latte',true,5),generate:r=>r.abort(),result:()=>({status:'none'})};const ctx=await studio(s),p=await page(ctx);
  await sourcePanel(p);await p.getByRole('tab',{name:'Image'}).click();
  const photo=await p.evaluate(async()=>{const c=document.createElement('canvas');c.width=3000;c.height=2250;const g=c.getContext('2d'),img=g.createImageData(c.width,c.height);for(let i=0;i<img.data.length;i++)img.data[i]=i%4===3?255:Math.random()*255|0;g.putImageData(img,0,0);
   const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.97));const bytes=new Uint8Array(await blob.arrayBuffer());let s='';for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(s);});
  const buffer=Buffer.from(photo,'base64');assert.ok(buffer.length>4_000_000,`the test photo is over the cap (${buffer.length} bytes)`);
  await p.locator('input[type=file][accept^="image/"]').setInputFiles({name:'whiteboard.jpg',mimeType:'image/jpeg',buffer});
  await toast(p,'Picture resized to fit under 4 MB.');const [w,h]=(await p.locator('.picture-meta span').innerText()).split('×').map(n=>Number(n.trim()));
  assert.ok(Math.max(w,h)<=2048&&Math.abs(w/h-4/3)<.01,`downscaled to ${w} × ${h}, same shape`);pass();
  // Past 40 MB it is not even decoded (a phone could run out of memory).
  await p.locator('input[type=file][accept^="image/"]').setInputFiles({name:'huge.jpg',mimeType:'image/jpeg',buffer:Buffer.concat([buffer.subarray(0,4096),Buffer.alloc(40_100_000)])});
  await drawError(p).filter({hasText:'Use a picture under 40 MB.'}).waitFor();pass();
  await ctx.close();}

 // 7. Two windows keep separate sets; a new window takes over a set only once nobody has it open.
 {const s={me:plan('latte',true,5),generate:r=>r.abort(),result:()=>({status:'none'})};const ctx=await studio(s),a=await page(ctx);
  await sourcePanel(a);await a.locator('.document-editor').fill(MERMAID);await a.getByRole('button',{name:/Draw it · instant, free/}).click();await a.waitForSelector('.editor-canvas svg [data-node]');await settle(a);
  const b=await page(ctx);await b.waitForTimeout(600);assert.equal(await nodes(b),0,'a second window starts empty while the first is open');assert.deepEqual(await titles(b),['New diagram']);
  await a.close();const c=await page(ctx);await c.waitForSelector('.editor-canvas svg [data-node]');assert.ok(await nodes(c)>0,'after it closes, its tabs come back in the next window');pass();
  await ctx.close();}
 // 7b. A new window takes over only tabs kept for whoever was last signed in here, and only rows of today's shape.
 {const s={me:plan('latte',true,5),generate:r=>r.abort(),result:()=>({status:'none'})};const ctx=await studio(s),a=await page(ctx);
  await sourcePanel(a);await a.locator('.document-editor').fill(MERMAID);await a.getByRole('button',{name:/Draw it · instant, free/}).click();await a.waitForSelector('.editor-canvas svg [data-node]');await settle(a);
  const mine=await a.evaluate(()=>localStorage.getItem('aa-draft-owner'));assert.ok(mine&&(await stored(a)).every(r=>r.owner===mine&&r.v===1),'kept tabs are marked with the account');
  // Someone else signs in here (this browser last heard of them, and /api/me says so).
  s.me={...plan('latte',true,5),account:{name:'Other',email:'other@example.com',github:true,bonus:false}};
  await a.evaluate(()=>localStorage.setItem('aa-draft-owner','someone-else'));await a.close();
  const b=await page(ctx);await b.waitForTimeout(600);assert.equal(await nodes(b),0,'another account does not get them');assert.deepEqual(await titles(b),['New diagram']);
  // The first account is back; a row of another shape, newer than the rest, is not read.
  s.me=plan('latte',true,5);await b.evaluate(mine=>new Promise(resolve=>{localStorage.setItem('aa-draft-owner',mine);const r=indexedDB.open('aa-drafts',1);r.onsuccess=()=>{const t=r.result.transaction('tabs','readwrite');t.objectStore('tabs').put({key:'old:first',id:'first',session:'old',at:Date.now()+1000,owner:mine,title:'Old shape'});t.oncomplete=()=>{r.result.close();resolve();};};}),mine);
  await b.close();const c=await page(ctx);await c.waitForSelector('.editor-canvas svg [data-node]');assert.ok(!(await titles(c)).includes('Old shape'));
  assert.ok((await stored(c)).some(r=>r.session==='old'),'and is left for the page that wrote it until it ages out');pass();
  await ctx.close();}
 // 7c. Signing out clears every tab kept in this browser; the next window starts empty.
 {const s={me:plan('latte',true,5),afterSignOut:plan('latte',false,0),generate:r=>r.abort(),result:()=>({status:'none'})};const ctx=await studio(s),a=await page(ctx);
  await sourcePanel(a);await a.locator('.document-editor').fill(DOC);await settle(a);assert.ok((await stored(a)).length>0);
  await a.getByRole('button',{name:/Plan and credits: Latte/}).click();await a.getByRole('button',{name:'Sign out'}).click();
  await a.getByText('Signed out on this browser. Diagrams kept here were cleared.').waitFor();
  assert.deepEqual(await stored(a),[],'nothing kept');assert.equal(await a.evaluate(()=>localStorage.getItem('aa-draft-owner')),'');
  await a.close();const b=await page(ctx);await b.waitForTimeout(600);assert.deepEqual(await titles(b),['New diagram']);await sourcePanel(b);assert.equal(await b.locator('.document-editor').inputValue(),'','the next person sees nothing of it');pass();
  await ctx.close();}

 // 8. Storage that never answers still opens the studio, and then leaving with work in it warns.
 {const s={me:plan('latte',true,5),generate:r=>r.abort(),result:()=>({status:'none'})};const ctx=await studio(s);
  await ctx.addInitScript(()=>{Object.defineProperty(window,'indexedDB',{configurable:true,value:{open:()=>({})}});});
  const p=await page(ctx);await sourcePanel(p);await p.locator('.document-editor').fill(DOC);await settle(p);
  p.dialogs.length=0;await p.reload();await p.getByRole('status').filter({hasText:'Opening your diagrams…'}).waitFor({timeout:2500});
  await p.waitForSelector('.studio-tabs',{timeout:10000});assert.deepEqual(p.dialogs,['beforeunload'],'nothing could be kept, so leaving warns');pass();
  await ctx.close();}
 // 8b. Signing in from the upgrade dialog goes to GitHub whether or not storage answers.
 for(const hang of [false,true]){const s={me:plan('espresso',false,0),afterSignIn:plan('espresso',true,2),generate:r=>r.abort(),result:()=>({status:'none'})};const ctx=await studio(s);
  if(hang)await ctx.addInitScript(()=>{Object.defineProperty(window,'indexedDB',{configurable:true,value:{open:()=>({})}});});
  const p=await page(ctx);await sourcePanel(p);await p.locator('.source-examples .source-chip',{hasText:'Classroom'}).click();await p.waitForSelector('.editor-canvas svg [data-node]');await settle(p);
  await p.getByRole('button',{name:'Project menu'}).click();await p.getByRole('menuitem',{name:/New blank canvas/}).click();
  p.dialogs.length=0;await p.getByRole('button',{name:'Continue with GitHub'}).click();for(const t=Date.now();!s.auth&&Date.now()-t<8000;)await sleep(100);
  assert.equal(s.auth,1,hang?'storage that never answers does not stop the sign-in':'signing in to upgrade');
  if(!hang)assert.deepEqual(p.dialogs,[],'everything was kept, so the site\'s own sign-in does not ask to leave');pass();
  await ctx.close();}

 // 9. Something from outside the studio opens beside a pasted document, not over it.
 {const s={me:plan('latte',true,5),generate:r=>r.abort(),result:()=>({status:'none'})};const ctx=await studio(s),p=await page(ctx);
  await sourcePanel(p);await p.locator('.document-editor').fill(DOC);await settle(p);
  await p.evaluate(()=>{location.hash='';});await p.locator('.v3-persona-card.is-current').getByRole('button',{name:/Make one like this/}).click();
  await p.waitForSelector('.editor-canvas svg [data-node]');assert.equal((await titles(p)).length,2,'the example opened in a new tab');
  await p.locator('.studio-tab button[role=tab]').first().click();await sourcePanel(p);assert.equal(await p.locator('.document-editor').inputValue(),DOC,'the pasted document is still there');pass();
  await ctx.close();}

 assert.deepEqual(errors,[],'no page errors');
 console.log(`PASS: ${checks} persistence scenarios (result lookup by wallet in D1 and on the runtime, reload restores tabs/edits/text, accurate leave warning, closed tab forgotten, sign-in round trip resumes the draw, visible errors with retry, no double charge on retry, reload or a resumed draw, failed and lost draws said so, back-off on a busy server, Espresso reopens projects, JSON fallbacks, photo downscale and cap, window isolation, owner-scoped takeover, sign-out clears, storage that never answers, upgrade sign-in, opening beside a pasted document). No model calls.`);
}finally{await browser.close();}
