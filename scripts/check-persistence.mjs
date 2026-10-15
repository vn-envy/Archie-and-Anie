import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {randomBytes,createHash} from 'node:crypto';
import {readFile,mkdtemp} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {Miniflare} from 'miniflare';
import {outcome} from '../lib/commerce/outcome.ts';
import {createWallet,reserve,finish,saveResult} from '../lib/commerce/ledger.ts';

/** The studio keeps its work: tabs survive a reload, the pasted document survives the sign-in round trip and the draw
 *  resumes, a draw cut off by a reload or a dropped connection is recovered without a second credit, failures are
 *  visible with a retry, phone photos are downscaled, and Espresso reopens a saved project.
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
 assert.deepEqual(await outcome(db,w.id,kept),{status:'gone'},'after 24 hours the result is gone');pass();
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
const plan=(tier,signedIn,balance)=>({enabled:true,checkout:true,signIn:{google:false,github:true,email:false},siteKey:'',contact:'hello@example.com',signedIn,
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
 state.posts=[];state.lookups=[];
 await ctx.route('**/api/me',r=>r.fulfill({json:state.me}));
 await ctx.route('**/api/events',r=>r.fulfill({json:{ok:true}}));
 await ctx.route('**/api/generate',async r=>{const body=JSON.parse(r.request().postData()||'{}');state.posts.push(body);return state.generate(r,body);});
 await ctx.route('**/api/generate/result?*',r=>{const id=new URL(r.request().url()).searchParams.get('requestId');state.lookups.push(id);return r.fulfill({json:state.result(id)});});
 await ctx.route('**/api/auth/github',r=>{state.me=state.afterSignIn;return r.fulfill({status:302,headers:{location:`${base}/?signed_in=new#studio`}});});
 return ctx;
}
async function page(ctx){const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.dialogs=[];p.on('dialog',d=>{p.dialogs.push(d.type());void d.accept();});await p.goto(`${base}/#studio`);await p.waitForSelector('.studio-tabs',{timeout:30000});await p.waitForTimeout(500);return p;}
const nodes=p=>p.locator('.editor-canvas svg [data-node]').count();
const titles=p=>p.locator('.studio-tab-title').allInnerTexts();
async function sourcePanel(p){if(await p.locator('.document-editor').isVisible().catch(()=>false))return;const bring=p.getByRole('button',{name:/Bring your architecture/});if(await bring.isVisible().catch(()=>false))await bring.click();else await p.locator('#editor-tool-source').click();await p.locator('.source-panel').waitFor();}
const toast=async(p,text)=>{await p.locator('.toast',{hasText:text}).waitFor({timeout:10000});};
const settle=p=>p.waitForTimeout(1200);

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
  await p.locator('.document-editor').waitFor({state:'visible',timeout:3000});// A tab with only a source opens on it.assert.equal(await p.locator('.document-editor').inputValue(),DOC,'the tab on screen keeps its pasted text');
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
  await ctx.close();}

 // 4. A reload in the middle of a draw keeps the request and brings the finished diagram back without a new credit.
 {let polls=0;const s={me:plan('latte',true,5),generate:()=>new Promise(()=>{}),result:()=>++polls===1?{status:'drawing'}:{status:'complete',result:{architecture:example,balance:4}}};const ctx=await studio(s),p=await page(ctx);
  await sourcePanel(p);await p.locator('.document-editor').fill(DOC);await p.getByRole('button',{name:'Draw it · 1 credit'}).click();
  await p.waitForFunction(()=>document.querySelector('.studio-tab.is-active')?.classList.contains('is-drawing'));await p.waitForTimeout(800);
  const kept=s.posts[0].requestId;p.dialogs.length=0;await p.reload();await p.waitForSelector('.studio-tabs');
  assert.deepEqual(p.dialogs,['beforeunload'],'leaving mid-draw warns');
  await p.waitForFunction(()=>document.querySelector('.studio-tab.is-active')?.classList.contains('is-drawing'),null,{timeout:5000});
  await toast(p,'Your diagram is back. No new credit used.');assert.ok(await nodes(p)>0);
  assert.ok(s.lookups.length>=2&&s.lookups.every(id=>id===kept),'the same request was asked about, and waited for');assert.equal(s.posts.length,1,'no second draw');pass();
  await settle(p);await p.reload();await p.waitForSelector('.studio-tabs');await p.waitForTimeout(800);assert.equal(s.lookups.length,polls,'once recovered, the request is forgotten');pass();
  await ctx.close();}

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
  await ctx.close();}

 // 7. Two windows keep separate sets; a new window takes over a set only once nobody has it open.
 {const s={me:plan('latte',true,5),generate:r=>r.abort(),result:()=>({status:'none'})};const ctx=await studio(s),a=await page(ctx);
  await sourcePanel(a);await a.locator('.document-editor').fill(MERMAID);await a.getByRole('button',{name:/Draw it · instant, free/}).click();await a.waitForSelector('.editor-canvas svg [data-node]');await settle(a);
  const b=await page(ctx);await b.waitForTimeout(600);assert.equal(await nodes(b),0,'a second window starts empty while the first is open');assert.deepEqual(await titles(b),['New diagram']);
  await a.close();const c=await page(ctx);await c.waitForSelector('.editor-canvas svg [data-node]');assert.ok(await nodes(c)>0,'after it closes, its tabs come back in the next window');pass();
  await ctx.close();}

 // 8. Storage that never answers still opens the studio, and then leaving with work in it warns.
 {const s={me:plan('latte',true,5),generate:r=>r.abort(),result:()=>({status:'none'})};const ctx=await studio(s);
  await ctx.addInitScript(()=>{Object.defineProperty(window,'indexedDB',{configurable:true,value:{open:()=>({})}});});
  const p=await page(ctx);await sourcePanel(p);await p.locator('.document-editor').fill(DOC);await settle(p);
  p.dialogs.length=0;await p.reload();await p.waitForSelector('.studio-tabs',{timeout:10000});assert.deepEqual(p.dialogs,['beforeunload'],'nothing could be kept, so leaving warns');pass();
  await ctx.close();}

 assert.deepEqual(errors,[],'no page errors');
 console.log(`PASS: ${checks} persistence scenarios (result lookup by wallet in D1 and on the runtime, reload restores tabs/edits/text, accurate leave warning, closed tab forgotten, sign-in round trip resumes the draw, visible errors with retry, no double charge on retry or reload, Espresso reopens projects, photo downscale, window isolation, storage that never answers). No model calls.`);
}finally{await browser.close();}
