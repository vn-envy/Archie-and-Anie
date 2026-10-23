import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {anthropicMock,lessonScenes} from './anthropic-mock.ts';
import {boot,person,credits} from './switch-worker.ts';
import {EVENTS,isEvent} from '../lib/studio/referrals.ts';

/** The Lesson tab's chip in a browser (docs/strategy/p3-p4-split-plan.md S3-S5, Appendix A.5): the BUILT Worker on the
 *  local runtime, EXPLAIN=staff with an admin, the model mocked, and every outside request from the page refused.
 *  - the chip shows for "How a volcano erupts" as it is typed, with 0 requests to /api/generate;
 *  - no chip for "How a bill becomes a law";
 *  - the button reads "Draw it · 1 credit" with and without the chip;
 *  - Q29 (as recommended): a chip topic still draws for 1 credit, and the posted body deep-equals
 *    {lesson:{kind:'topic',text}} plus requestId;
 *  - the counter posts only closed events: shown, steps and left, as the chip counts them. In the Q29 step the page is
 *    left by its own pagehide event, and the step waits for that count's answer: Playwright's request interception
 *    (which stands in for Turnstile there) can drop a keepalive request sent while the page navigates away;
 *  - a real page close counts left, in a context with no request interception, as a visitor's browser sends it;
 *  - the template link: none until WS-F's list names a match and its route is built; then it opens
 *    /?template=water-cycle.
 *    npm run -s build && PW_ROOT=<dir holding node_modules/playwright-core> node --import tsx scripts/check-lesson-side-browser.mjs [--port 8857 --out <dir> --shots <dir>]
 *  ENGINE=chromium (the default), webkit or firefox, as check-switches-browser.mjs takes it; Chromium runs the binary at
 *  CHROME (default /opt/pw-browsers). The report, {engine, version, results}, goes to --out/browser.json, and the
 *  screenshots to --shots (default --out), as the browser-matrix workflow passes them. */
const arg=(name,fallback)=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:fallback;
const PORT=Number(arg('--port','8857')),OUT=arg('--out','.wrangler/check-lesson-side'),SHOTS=arg('--shots',OUT);mkdirSync(SHOTS,{recursive:true});mkdirSync(OUT,{recursive:true});
const require=createRequire(path.join(process.env.PW_ROOT||process.cwd(),'package.json'));
const ENGINE=(process.env.ENGINE||'chromium').trim().toLowerCase();
if(!['chromium','webkit','firefox'].includes(ENGINE))throw new Error(`ENGINE=${ENGINE} is not chromium, webkit or firefox.`);
const results=[];let last=null;
const ORIGIN_ONLY='the page asked for nothing outside the Worker';
const step=async(name,run)=>{const t=Date.now();last=null;try{const evidence=await run();results.push({name,result:'pass',evidence});console.log(`pass  ${ENGINE} | ${name} (${((Date.now()-t)/1000).toFixed(1)} s)\n      ${evidence}`);}
 catch(e){const evidence=(e instanceof Error?e.message:String(e)).replace(/\s+/g,' ').slice(0,600);if(last)await last.screenshot({path:`${SHOTS}/failed-${name.replace(/[^a-z0-9]+/gi,'-').toLowerCase().slice(0,60)}.png`}).catch(()=>{});results.push({name,result:'fail',evidence});console.log(`FAIL  ${ENGINE} | ${name}\n      ${evidence}`);}};
const until=async(read,ok,timeout=15000)=>{const end=Date.now()+timeout;for(;;){const v=await read().catch(()=>undefined);if(ok(v)||Date.now()>end)return v;await new Promise(r=>setTimeout(r,100));}};
const L=lessonScenes(),BOSS='boss@example.test',CHIP='How-it-works topic: this draws its steps as cards, not a picture of the thing.';
// WS-F's list and route (lib/studio/templates.ts): the link can show only once both are there.
const templates=readFileSync('lib/studio/templates.ts','utf8'),ROUTED=/export function templateLink\b/.test(templates)&&/export const TEMPLATE_ROUTE=true\b/.test(templates);

const claude=await anthropicMock();
const launcher=require('playwright-core')[ENGINE];
const browser=await launcher.launch(ENGINE==='chromium'?{executablePath:process.env.CHROME||'/opt/pw-browsers/chromium-1194/chrome-linux/chrome',args:['--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1']}:{executablePath:process.env.BROWSER||undefined,...ENGINE==='firefox'?{firefoxUserPrefs:{'network.proxy.type':0}}:{}});
const VERSION=browser.version();console.log(`engine ${ENGINE} ${VERSION}`);
const refused=[];
const w=await boot({port:PORT,claude,vars:{MODEL_PROVIDER:'claude',CLAUDE_MODEL:'claude-haiku-5-5',ANTHROPIC_API_KEY:'sk-ant-matrix-key',ADMIN_EMAILS:BOSS,EXPLAIN:'staff'}});
/** A signed-in admin's studio, on the Lesson tab: Turnstile solves itself, every other outside request is refused, and
 *  the page's /api/generate and /api/events requests are recorded. */
async function lessonTab(who,{intercept=true}={}){
 const ctx=await browser.newContext({viewport:{width:1440,height:900},locale:'en-GB',timezoneId:'UTC'});
 await ctx.addInitScript(()=>{try{localStorage.setItem('aa-tour-v1','done');}catch{}});
 // With intercept off, nothing is intercepted, as in a visitor's browser: Chromium's host rules refuse any outside
 // host, and an outside request is recorded in `outside` so the step can fail on it.
 if(intercept)await ctx.route(url=>!url.href.startsWith(w.origin),async r=>{const u=new URL(r.request().url());
  if(u.href.startsWith('https://challenges.cloudflare.com/turnstile/v0/api.js'))return r.fulfill({contentType:'text/javascript',body:"window.turnstile={render(el,o){setTimeout(()=>o.callback&&o.callback('pass:'+(o.action||'generate')),40);return 'w'+Math.random();},remove(){},reset(){}};"});
  refused.push(`${r.request().method()} ${u.host}${u.pathname}`);return r.abort();});
 await ctx.addCookies([{name:'aa-wallet-local',value:who.token,domain:'127.0.0.1',path:'/',httpOnly:true,sameSite:'Strict'}]);
 const p=await ctx.newPage();last=p;const errors=[],generate=[],events=[],outside=[];p.on('pageerror',e=>errors.push(e.message));
 const flying=new Set(),fetched=[];for(const e of ['requestfinished','requestfailed'])p.on(e,r=>flying.delete(r));
 p.on('request',r=>{const u=new URL(r.url());if(u.origin!==w.origin&&u.protocol!=='about:'&&u.protocol!=='data:')outside.push(`${r.method()} ${u.host}${u.pathname}`);flying.add(r);fetched.push(u.pathname);if(u.pathname==='/api/generate')generate.push(r.method()==='POST'?JSON.parse(r.postData()||'{}'):r.method());if(u.pathname==='/api/events')events.push(JSON.parse(r.postData()||'{}').event);});
 const me=p.waitForResponse(r=>new URL(r.url()).pathname==='/api/me',{timeout:60000});await p.goto(`${w.origin}/#studio`);await p.waitForSelector('.studio-tabs',{timeout:60000});await (await me).finished();
 if(!await p.locator('.document-editor').first().isVisible().catch(()=>false)){const bring=p.getByRole('button',{name:/Bring your architecture/});if(await bring.first().isVisible().catch(()=>false))await bring.first().click();else await p.locator('#editor-tool-source').click();}
 await p.getByRole('tab',{name:'Lesson'}).click();await p.getByRole('tab',{name:'Topic'}).waitFor();
 /** Until every request the page started after `from` (an index into `fetched`) has answered, and none starts for
  *  0.5 s: the page has done what the text asked of it. Requests started earlier (a held connection) do not count. */
 const quiet=async from=>{let calm=0;const end=Date.now()+15000;for(;;){const busy=[...flying].some(r=>fetched.indexOf(new URL(r.url()).pathname,from)>=0);calm=busy?0:calm+1;if(calm>=5)return;if(Date.now()>end)throw new Error('the page did not go quiet');await new Promise(r=>setTimeout(r,100));}};
 return {ctx,p,errors,generate,events,outside,fetched,quiet,box:p.getByRole('textbox',{name:'Lesson'}),chip:p.getByRole('status').filter({hasText:CHIP}),button:p.locator('.generate-button')};
}
const scenes=events=>events.filter(e=>e.startsWith('scene-'));
/** The Worker's scene counts (D1 referral_counts, summed over refs) as {event: count}, and what changed since `then`:
 *  earlier steps' pages count too, so each step reads only its own. */
const counted=async()=>{const n={};for(const r of (await w.db.prepare("SELECT event,SUM(count) AS count FROM referral_counts WHERE event LIKE 'scene-%' GROUP BY event").all()).results)n[r.event]=r.count;return n;};
const since=(then,now)=>Object.entries(now).filter(([e,c])=>c>(then[e]??0)).map(([e,c])=>`${e}:${c-(then[e]??0)}`).sort();
/** The count once it has stopped changing for 1 s: earlier steps' pages may still be counting as they close. */
const settled=async()=>{let n=await counted();for(let calm=0,end=Date.now()+10000;calm<10&&Date.now()<end;){await new Promise(r=>setTimeout(r,100));const m=await counted();calm=JSON.stringify(m)===JSON.stringify(n)?calm+1:0;n=m;}return n;};
/** The Worker's answer to the page's count of `event`. */
const counting=(p,event)=>p.waitForResponse(r=>new URL(r.url()).pathname==='/api/events'&&JSON.parse(r.request().postData()||'{}').event===event,{timeout:15000});
try{
 const who=await person(w,{account:true,email:BOSS});
 await step('the chip shows for "How a volcano erupts" as it is typed, with 0 requests to /api/generate; the button is unchanged',async()=>{const {ctx,p,errors,generate,box,chip,button}=await lessonTab(who);
  const before=await button.innerText();assert.match(before,/Draw it · 1 credit/,'the button before');
  await box.pressSequentially('How a volcano erupts',{delay:15});await chip.waitFor({timeout:15000});
  assert.equal(await chip.count(),1);assert.equal(await chip.innerText(),CHIP,'S4\'s copy, exactly');assert.equal(await button.innerText(),before,'the button reads the same with the chip');
  assert.equal(await p.locator('.source-lesson a[href*="template"]').count(),0,'no template link for a volcano');
  assert.deepEqual(generate,[],'nothing sent while typing');assert.deepEqual(errors,[]);await p.screenshot({path:`${SHOTS}/chip-volcano.png`});await ctx.close();
  return `chip "${CHIP}" under the editor; button "${before.trim()}" before and with it; 0 requests to /api/generate; ${SHOTS}/chip-volcano.png`;});
 await step('no chip for "How a bill becomes a law" (the chip loaded, then went)',async()=>{const {ctx,errors,generate,box,chip,button}=await lessonTab(who);
  await box.fill('How the heart pumps blood');await chip.waitFor({timeout:15000});await box.fill('How a bill becomes a law');await chip.waitFor({state:'detached',timeout:10000});
  assert.equal(await chip.count(),0);assert.match(await button.innerText(),/Draw it · 1 credit/,'the button reads the same without the chip');assert.deepEqual(generate,[]);assert.deepEqual(errors,[]);await ctx.close();
  return 'the heart shows the chip, the bill clears it; the button reads "Draw it · 1 credit"; 0 requests to /api/generate';});
 await step(`the template link: ${ROUTED?'WS-F\'s route is built, so the water cycle offers /?template=water-cycle':'none for the water cycle until WS-F\'s list and route land'}`,async()=>{const {ctx,p,errors,fetched,quiet,box,chip}=await lessonTab(who);
  const from=fetched.length;await box.fill('How the water cycle works');await chip.waitFor({timeout:15000});const link=p.locator('.source-lesson a',{hasText:/template/});
  if(ROUTED){await link.waitFor({timeout:15000});const href=await link.getAttribute('href');assert.match(href,/^\/\?template=water-cycle\b/);await ctx.close();return `"${await link.innerText()}" opens ${href}`;}
  // A link that never comes has nothing to wait for: wait instead until what the typing started has answered.
  await quiet(from);assert.equal(await link.count(),0,'no link before the route');
  assert.deepEqual(fetched.slice(from).filter(f=>f.startsWith('/templates/')),[],'and nothing fetched from /templates/ before the route');assert.deepEqual(errors,[]);await ctx.close();
  return 'the chip shows, no template link does, and nothing is fetched from /templates/ (lib/studio/templates.ts has no templateLink, or TEMPLATE_ROUTE is off)';});
 await step('Q29: a chip topic still draws for 1 credit, and the posted body is {lesson:{kind:"topic",text}} plus requestId; the counter posts shown, steps and left, all closed',async()=>{
  const {ctx,p,errors,generate,events,box,chip,button}=await lessonTab(who);const balance=await credits(w,who.wallet);
  const before=await settled();
  // The body: shown once the chip stays 1.5 s, then the visitor moves on. The volcano: drawn.
  await box.fill('How the heart pumps blood');await chip.waitFor({timeout:15000});await until(async()=>scenes(events),e=>e.includes('scene-body-shown'),10000);
  const topic='How a volcano erupts';await box.fill(topic);await chip.waitFor({timeout:15000});
  // The free plan's draw may first be answered 403 challenge_required; humanFetch passes the check and sends it again.
  claude.play([L.draft,L.extract]);const answered=p.waitForResponse(r=>new URL(r.url()).pathname==='/api/generate'&&r.request().method()==='POST'&&r.status()===200,{timeout:60000});
  assert.match(await button.innerText(),/Draw it · 1 credit/);await button.click();await answered;
  await p.waitForFunction(()=>document.querySelectorAll('.editor-canvas svg [data-node]').length>=5,null,{timeout:60000});
  // check-switches-browser.mjs:258-261's assertion, for every body sent: the lesson and a request id, nothing else.
  const posts=generate.filter(b=>typeof b==='object');assert.ok(posts.length>=1&&posts.length<=2,`one draw, sent at most twice: ${posts.length}`);
  for(const {requestId,...rest} of posts){assert.equal(requestId,posts[0].requestId,'one request id');assert.ok(requestId,'a request id');assert.deepEqual(rest,{lesson:{kind:'topic',text:topic}},'the body is the lesson, as before the chip');}
  const requestId=posts[0].requestId;
  assert.equal(await credits(w,who.wallet),balance-1,'1 credit');assert.equal(claude.seen.length,2,'the draft, then the extraction');
  await until(async()=>scenes(events),e=>e.includes('scene-earth-steps'),10000);
  // Leaving counts what was shown and not drawn: the body, not the volcano. The page fires its own pagehide, and every
  // count it posts is caught as it is sent; the step then waits for the count's answer, so D1 holds it.
  const leave=()=>p.evaluate(()=>{const sent=[],send=window.fetch;window.fetch=(u,o)=>{sent.push(String(o?.body));return send(u,o);};try{dispatchEvent(new PageTransitionEvent('pagehide'));}finally{window.fetch=send;}return sent;});
  const left=counting(p,'scene-body-left');
  assert.deepEqual(await leave(),['{"event":"scene-body-left"}'],'leaving posts left for the body only');assert.equal((await left).status(),200,'and the Worker counts it');
  assert.deepEqual(await leave(),[],'leaving again posts nothing');
  const rows=since(before,await settled()),seen=[...new Set(scenes(events))];
  assert.deepEqual([...seen].sort(),['scene-body-left','scene-body-shown','scene-earth-shown','scene-earth-steps'],`the scene events: ${seen.join(', ')}`);
  assert(events.every(e=>isEvent(e)&&EVENTS.includes(e)),`every event posted is closed: ${events.join(', ')}`);
  assert.deepEqual(rows,['scene-body-left:1','scene-body-shown:1','scene-earth-shown:1','scene-earth-steps:1'],'and counted once each');
  assert.deepEqual(errors,[]);await ctx.close();
  return `drawn for 1 credit (balance ${balance} -> ${balance-1}); ${posts.length} POST${posts.length>1?'s (the Turnstile challenge, then the draw)':''}, each {lesson:{kind:'topic',text:'${topic}'}} + requestId ${requestId.slice(0,8)}; events ${events.join(', ')}; the page's pagehide posted left once, and again nothing; D1 ${rows.join(', ')}`;});
 await step('a real page close counts left for each group shown and not drawn, with no request interception (as in a visitor\'s browser)',async()=>{
  const {ctx,p,errors,generate,events,outside,box,chip}=await lessonTab(who,{intercept:false});const before=await settled();
  await box.fill('How the heart pumps blood');await chip.waitFor({timeout:15000});await counting(p,'scene-body-shown');
  await box.fill('How a volcano erupts');await chip.waitFor({timeout:15000});await counting(p,'scene-earth-shown');
  await p.goto('about:blank');
  const rows=await until(async()=>since(before,await counted()),r=>r?.includes('scene-body-left:1')&&r.includes('scene-earth-left:1'),10000);
  assert.deepEqual(since(before,await settled()),['scene-body-left:1','scene-body-shown:1','scene-earth-left:1','scene-earth-shown:1'],`counted once each: ${rows?.join(', ')}`);
  assert(events.every(e=>isEvent(e)&&EVENTS.includes(e)),`every event posted is closed: ${events.join(', ')}`);
  assert.deepEqual(generate,[]);assert.deepEqual(outside,[],ORIGIN_ONLY);assert.deepEqual(errors,[]);await ctx.close();
  return `shown for the body and the volcano, then the page navigated away: D1 ${rows.join(', ')}; events ${events.join(', ')}; ${ORIGIN_ONLY}`;});
}catch(e){results.push({name:'browser pass',result:'fail',evidence:`stopped part-way: ${(e instanceof Error?e.message:String(e)).replace(/\s+/g,' ').slice(0,500)}`});console.log(`FAIL  ${ENGINE} | browser pass stopped part-way\n      ${e instanceof Error?e.message:e}`);}
finally{
 const odd=w.unexpected();results.push({name:'no request left this machine',result:odd.length?'fail':'pass',evidence:odd.length?`the Worker called unmocked hosts: ${[...new Set(odd)].join('; ')}`:`the Worker reached only its mocks; the page's outside requests were stubbed or refused${refused.length?`: ${[...new Set(refused)].join('; ')}`:' (none)'}`});
 await w.dispose();await browser.close();claude.close();writeFileSync(`${OUT}/browser.json`,JSON.stringify({engine:ENGINE,version:VERSION,results},null,1));}
const failed=results.filter(r=>r.result!=='pass');console.log(`${failed.length?'FAIL':'PASS'}: ${results.length-failed.length}/${results.length} lesson-side browser checks in ${ENGINE} ${VERSION} on the built Worker. Report: ${OUT}/browser.json; screenshots: ${SHOTS}`);
process.exit(failed.length?1:0);
