import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Miniflare} from 'miniflare';
import {createWallet,walletFor,walletCookie,balance,creditSummary,launchStatus,reserve,finish,saveResult,replayResult,createSession,endSession,topUp,planFor,cycle,addMonths,recordJob,dailyCaps,DAILY_CAPS,FAILED_PER_DAY,FREE_SOURCES,POOLS,month,rescueSpent,poolSpend} from '../lib/commerce/ledger.ts';
import {signIn,issueToken,redeemToken,normaliseEmail} from '../lib/commerce/accounts.ts';
import {applyEvent,choosePlan,syncSubscription} from '../lib/commerce/subscriptions.ts';
import {launch,tiers,ai} from '../lib/commerce/offer.ts';
import {sameOrigin,boundedText,verifyWebhook} from '../lib/security/http.ts';
import {rateLimit} from '../lib/security/limits.ts';
import {outcome} from '../lib/commerce/outcome.ts';

/** Money and identity, against a real Miniflare D1 with every migration applied. No network:
 *  Dodo's API is mocked below, and every mocked answer is what the real API would return. */
const mf=new Miniflare({modules:true,script:'export default {fetch(){return new Response("test")}}',d1Databases:{DB:'security-tests'}});
let checks=0;const pass=()=>checks++;
const DAY=86400000,FAR=253402300799000;
try{
 const db=await mf.getD1Database('DB');
 const journal=JSON.parse(await readFile('drizzle/meta/_journal.json','utf8'));
 for(const entry of journal.entries)for(const sql of (await readFile(`drizzle/${entry.tag}.sql`,'utf8')).split('--> statement-breakpoint').filter(s=>s.trim()))await db.prepare(sql).run();
 const grant=(wallet,id,credits,days=30,source='test')=>db.prepare("INSERT INTO grants(payment_id,order_id,wallet_id,credits,expires,source,created_at) VALUES(?,NULL,?,?,?,?,?)").bind(id,wallet,credits,Date.now()+days*DAY,source,Date.now()).run();
 const cookieFor=token=>new Request('https://archie.test/api/me',{headers:{cookie:walletCookie(new Request('https://archie.test'),token)}});
 // A refusal names its case, so the studio can tell "still drawing" from "no credit" from "the daily limit".
 const refused=(fn,status,code,message)=>assert.rejects(fn,e=>{assert.equal(e.status,status,message);assert.equal(e.code,code,message);return true;});

 // --- sessions --------------------------------------------------------------------------------
 const w=await createWallet(db),s1=await createSession(db,w.id),s2=await createSession(db,w.id);
 assert.equal((await walletFor(db,cookieFor(s1))).id,w.id);assert.equal((await walletFor(db,cookieFor(s2))).id,w.id,'a second device does not sign out the first');
 assert.match(walletCookie(cookieFor(s1),s1),/HttpOnly; SameSite=Strict.*Secure/);
 await endSession(db,cookieFor(s1));await assert.rejects(()=>walletFor(db,cookieFor(s1)));assert.equal((await walletFor(db,cookieFor(s2))).id,w.id,'signing out ends only this browser');
 await assert.rejects(()=>walletFor(db,new Request('https://archie.test',{headers:{cookie:'__Host-aa-wallet='+'f'.repeat(64)}})));pass();

 // --- the ledger: atomic claims, releases, leases, the daily cap ------------------------------
 assert.equal(await balance(db,w.id),0);await refused(()=>reserve(db,w.id,crypto.randomUUID()),402,'no_credit','no credits, no generation');
 await grant(w.id,'g_20',20,120);assert.equal(await balance(db,w.id),20);
 const requestId=crypto.randomUUID();const attempts=await Promise.allSettled(Array.from({length:8},()=>reserve(db,w.id,requestId)));
 assert.equal(attempts.filter(r=>r.status==='fulfilled').length,1,'one request id, one charge');const job=attempts.find(r=>r.status==='fulfilled').value;assert.equal(await balance(db,w.id),19);
 await refused(()=>reserve(db,w.id,crypto.randomUUID()),409,'busy','one generation in flight per wallet');await refused(()=>reserve(db,w.id,requestId),409,'in_progress','the same request still drawing is refused as such');
 await finish(db,job,false);assert.equal(await balance(db,w.id),20,'a failed diagram gives the credit back');
 // Retrying a request whose attempt failed (a dropped connection, an outage) draws again, charged once; the failed attempt keeps its telemetry.
 const retry=await reserve(db,w.id,requestId);assert.notEqual(retry,job);assert.equal(await balance(db,w.id),19,'the retry is charged once');
 assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM jobs WHERE id=? AND status='failed' AND request_id=?").bind(job,`${requestId}:${retry}`).first()).n,1,'the failed attempt steps aside, kept');
 await refused(()=>reserve(db,w.id,requestId),409,'in_progress');await finish(db,retry,false);assert.equal(await balance(db,w.id),20);pass();
 const drawn0=crypto.randomUUID(),done=await reserve(db,w.id,drawn0);await finish(db,done,true);assert.equal(await balance(db,w.id),19);assert.equal(await finish(db,done,false),null);
 await refused(()=>reserve(db,w.id,drawn0),410,'already_drawn','a request already drawn is never charged again');assert.equal(await balance(db,w.id),19);pass();
 const abandoned=await reserve(db,w.id,crypto.randomUUID());await db.prepare('UPDATE jobs SET created_at=? WHERE id=?').bind(Date.now()-310000,abandoned).run();assert.equal(await balance(db,w.id),19);assert.equal(await finish(db,abandoned,true),null,'a stale lease cannot complete');pass();
 const scarce=await createWallet(db);await grant(scarce.id,'g_one',1);const competitors=await Promise.allSettled(Array.from({length:8},()=>reserve(db,scarce.id,crypto.randomUUID())));
 assert.equal(competitors.filter(x=>x.status==='fulfilled').length,1,'the last credit is spent once');await finish(db,competitors.find(x=>x.status==='fulfilled').value,true);assert.equal(await balance(db,scarce.id),0);pass();
 // Studio tabs: a plan draws as many diagrams at once as it has tabs, raced in one insert, and never past its credits.
 const tabs=await createWallet(db);await grant(tabs.id,'g_tabs',20);const race=await Promise.allSettled(Array.from({length:8},()=>reserve(db,tabs.id,crypto.randomUUID(),3)));
 assert.equal(race.filter(r=>r.status==='fulfilled').length,3,'three tabs draw at once on Latte');await refused(()=>reserve(db,tabs.id,crypto.randomUUID(),3),409,'busy','a fourth waits');
 await finish(db,race.find(r=>r.status==='fulfilled').value,true);await reserve(db,tabs.id,crypto.randomUUID(),3);
 const few=await createWallet(db);await grant(few.id,'g_few',2);const fewRace=await Promise.allSettled(Array.from({length:6},()=>reserve(db,few.id,crypto.randomUUID(),5)));
 assert.equal(fewRace.filter(r=>r.status==='fulfilled').length,2,'parallel tabs never spend credits that are not there');pass();
 // A retry refused (here for want of credit) leaves the failed attempt where it was, so the request still reads as failed.
 const spent=await createWallet(db);await grant(spent.id,'g_spent',1);const lost=crypto.randomUUID(),j1=await reserve(db,spent.id,lost);
 await recordJob(db,j1,{latencyMs:5,input:'text',error:'unavailable'});await finish(db,j1,false);await finish(db,await reserve(db,spent.id,crypto.randomUUID()),true);
 await refused(()=>reserve(db,spent.id,lost),402,'no_credit');assert.equal((await db.prepare('SELECT id FROM jobs WHERE wallet_id=? AND request_id=?').bind(spent.id,lost).first())?.id,j1,'the refused retry stepped back');
 // Credits held by the wallet's own drawings in other tabs may come back, so that is "busy", which keeps the request.
 const tied=await createWallet(db);await grant(tied.id,'g_tied',2);const h=[await reserve(db,tied.id,crypto.randomUUID(),3),await reserve(db,tied.id,crypto.randomUUID(),3)];
 await refused(()=>reserve(db,tied.id,crypto.randomUUID(),3),409,'busy','credits held by drawings still running');for(const j of h)await finish(db,j,false);pass();
 // The daily safety limit counts work that may have cost something, in two pools, free credit (the launch bonus) and
 // paid, so a run on free accounts cannot stop a paying customer. An attempt that billed nothing gives its place back;
 // one cut short (the visitor left, a timeout, a lease that ran out) keeps it, as its call may still be billed.
 const age=async()=>{await db.prepare('UPDATE jobs SET created_at=created_at-?').bind(2*DAY).run();await db.prepare("DELETE FROM limits WHERE key LIKE 'load:%' OR key LIKE 'warned:%'").run();};await age();
 const ends={complete:{costUsd:.004},billed:{costUsd:.009,error:'invalid'},outage:{error:'unavailable'},cancelled:{error:'cancelled'},timeout:{error:'timeout'}};
 // One attempt as the route ends it: telemetry first, then the job; 'lease' is a run that died with nothing recorded.
 const attempt=async(wallet,end,caps,parallel=1)=>{const id=await reserve(db,wallet,crypto.randomUUID(),parallel,caps);
  if(end==='lease'){await db.prepare('UPDATE jobs SET created_at=? WHERE id=?').bind(Date.now()-310000,id).run();return id;}
  if(end!=='reserved'){await recordJob(db,id,{latencyMs:900,input:'text',...ends[end]});await finish(db,id,end==='complete');}return id;};
 const caps={free:3,paid:2},seen=[],warn=console.warn;
 const freeA=await createWallet(db),freeB=await createWallet(db),paid1=await createWallet(db),both=await createWallet(db);
 await grant(freeA.id,'bonus:freeA',10,30,'bonus');await grant(freeB.id,'bonus:freeB',10,30,'bonus');await grant(paid1.id,'g_paid1',10,30,'subscription');await grant(both.id,'bonus:both',10,10,'bonus');await grant(both.id,'g_both_paid',10,60,'pack');
 console.warn=x=>seen.push(x);
 try{await attempt(freeA.id,'complete',caps);await attempt(freeA.id,'billed',caps);for(let i=0;i<5;i++)await attempt(freeA.id,'outage',caps);await attempt(freeB.id,'cancelled',caps);
  await refused(()=>reserve(db,freeB.id,crypto.randomUUID(),1,caps),503,'daily_limit','one drawn, one billed failure and one visitor who left fill a free pool of three; five outages do not count');
  const p1=await attempt(paid1.id,'reserved',caps),b1=await attempt(both.id,'reserved',caps);
  assert.equal((await db.prepare('SELECT grant_id FROM jobs WHERE id=?').bind(b1).first()).grant_id,'g_both_paid','a full free pool passes over to the paid pack');
  await refused(()=>reserve(db,paid1.id,crypto.randomUUID(),5,caps),503,'daily_limit','drawings in flight count');
  for(const j of [p1,b1]){await recordJob(db,j,{latencyMs:5,input:'text',error:'unavailable'});await finish(db,j,false);await recordJob(db,j,{latencyMs:5,input:'text',error:'unavailable'});}
  assert.deepEqual(seen.filter(x=>x?.event==='generation_cap_near').map(x=>x.pool),['free','paid'],'the owner is warned once a day as each pool passes 80%');}finally{console.warn=warn;}
 await attempt(paid1.id,'lease',caps);await attempt(paid1.id,'timeout',caps,5);
 await refused(()=>reserve(db,paid1.id,crypto.randomUUID(),5,caps),503,'daily_limit','an outage gives its place back once, however often it is recorded; a lease that ran out and a timeout keep theirs');pass();
 // The day's load is a pair of hourly counters, so a reservation never reads the day's jobs (D1 bills rows read).
 const crowd=await createWallet(db);await db.batch(Array.from({length:3000},()=>db.prepare("INSERT INTO jobs(id,wallet_id,request_id,status,created_at) VALUES(?,?,?,'complete',?)").bind(crypto.randomUUID(),crowd.id,crypto.randomUUID(),Date.now()-60000)));
 let read=0;const metered={prepare:sql=>{const wrap=st=>({inner:st,bind:(...a)=>wrap(st.bind(...a)),all:async()=>{const r=await st.all();read+=r.meta?.rows_read??0;return r;},run:async()=>{const r=await st.run();read+=r.meta?.rows_read??0;return r;},first:async()=>{const r=await st.all();read+=r.meta?.rows_read??0;return r.results[0]??null;}});return wrap(db.prepare(sql));},
  batch:async list=>{const r=await db.batch(list.map(x=>x.inner));for(const x of r)read+=x.meta?.rows_read??0;return r;}};
 const quiet=await createWallet(db);await grant(quiet.id,'g_quiet',1,30,'subscription');await finish(db,await reserve(metered,quiet.id,crypto.randomUUID()),true);
 assert.ok(read>0&&read<300,`a reservation read ${read} rows with 3,000 drawings that day`);pass();
 assert.deepEqual(dailyCaps(n=>({GENERATION_DAILY_CAP_FREE:'40',GENERATION_DAILY_CAP_PAID:'nope'})[n]||''),{free:40,paid:DAILY_CAPS.paid},'the caps are settings');
 assert.deepEqual(dailyCaps(n=>({GENERATION_DAILY_CAP_FREE:'0',GENERATION_DAILY_CAP_PAID:'-5'})[n]||''),{free:0,paid:DAILY_CAPS.paid},'0 closes a pool; a negative is ignored');assert.deepEqual(dailyCaps(()=>''),DAILY_CAPS);
 await age();const closed=await createWallet(db);await grant(closed.id,'bonus:closed',2,30,'bonus');await refused(()=>reserve(db,closed.id,crypto.randomUUID(),1,{free:0,paid:5}),503,'paused','a closed pool says it is paused');pass();
 // One wallet's costly failures are bounded too, so a refunded credit cannot buy unlimited attempts: on free credit a
 // visitor who keeps leaving mid-draw (taking the drawing as it streams) waits after ten, with the credit untouched.
 const farm=await createWallet(db);await grant(farm.id,'bonus:farm',1,30,'bonus');
 for(const end of ['cancelled','cancelled','cancelled','outage','timeout','billed','lease','outage','cancelled','cancelled','cancelled','timeout'])await attempt(farm.id,end);
 await refused(()=>reserve(db,farm.id,crypto.randomUUID()),429,'failed_today',`${FAILED_PER_DAY.free} costly failures a day on free credit, then the wallet waits; outages are not counted`);assert.equal(await balance(db,farm.id),1);
 // Paid credit has more room for a provider fault before the same pause.
 const flaky=await createWallet(db);await grant(flaky.id,'g_flaky',5,30,'subscription');
 const failures=(n,micros,error)=>db.batch(Array.from({length:n},()=>db.prepare("INSERT INTO jobs(id,wallet_id,grant_id,request_id,status,created_at,cost_micros,error) VALUES(?,?,'g_flaky',?,'failed',?,?,?)").bind(crypto.randomUUID(),flaky.id,crypto.randomUUID(),Date.now(),micros,error)));
 await failures(FAILED_PER_DAY.free+5,12000,'invalid');await failures(30,null,'unavailable');await finish(db,await reserve(db,flaky.id,crypto.randomUUID()),false);
 await failures(FAILED_PER_DAY.paid-FAILED_PER_DAY.free-6,12000,'invalid');
 await refused(()=>reserve(db,flaky.id,crypto.randomUUID()),429,'failed_today',`${FAILED_PER_DAY.paid} on paid credit`);assert.equal(await balance(db,flaky.id),5);await age();pass();
 const columns=await db.prepare("SELECT name FROM pragma_table_info('jobs')").all();// Telemetry columns are numbers and closed enums (input: text|image; error: timeout|unavailable|invalid|cancelled; provider: claude|luna; model: a model id).
 assert.deepEqual(columns.results.map(c=>c.name),['id','wallet_id','request_id','status','created_at','grant_id','cost_micros','latency_ms','input','error','finished_at','provider','model','primary_micros','rescue_micros','fallback_micros'],'jobs stay content-free');pass();

 // --- expiry: spend the grant that lapses first; a lapsed grant takes only its own credits -----
 const two=await createWallet(db);await grant(two.id,'g_soon',5,20);await grant(two.id,'g_late',25,60);assert.equal(await balance(db,two.id),30);
 const drawn=await reserve(db,two.id,crypto.randomUUID());await finish(db,drawn,true);
 assert.equal((await db.prepare('SELECT grant_id FROM jobs WHERE id=?').bind(drawn).first()).grant_id,'g_soon');
 await db.prepare('UPDATE grants SET expires=? WHERE payment_id=?').bind(Date.now()-1000,'g_soon').run();assert.equal(await balance(db,two.id),25);
 assert.equal((await creditSummary(db,two.id)).expires,(await db.prepare("SELECT expires FROM grants WHERE payment_id='g_late'").first()).expires,'the balance can name its date');pass();

 // --- accounts and the launch pool ------------------------------------------------------------
 assert.equal(normaliseEmail(' Ada@Example.COM '),'ada@example.com');assert.equal(normaliseEmail('not an email'),null);assert.equal(normaliseEmail('a@b'),null);
 const ada=await signIn(db,{email:'ada@example.com',name:'Ada'});
 assert.equal(ada.created,true);assert.equal(ada.bonus,true);assert.equal(await balance(db,ada.account.wallet_id),launch.credits+tiers.espresso.credits,'the first accounts get founding credits on top of the free monthly ones');
 const again=await signIn(db,{email:'ADA@example.com'});assert.equal(again.account.id,ada.account.id);assert.equal(again.bonus,false,'no second bonus on sign-in');
 const gh=await signIn(db,{githubId:'4242',email:'ada@example.com',name:'Ada L'});assert.equal(gh.account.id,ada.account.id,'GitHub with the same verified email links to the same account');
 assert.equal((await signIn(db,{githubId:'4242'})).account.id,ada.account.id);assert.equal(await balance(db,ada.account.wallet_id),launch.credits+tiers.espresso.credits);pass();
 // Google: a new subject makes an account; the same subject returns it; a verified email links it to the GitHub account.
 const gg=await signIn(db,{googleId:'109876543210987654321',email:'grace@example.com',name:'Grace'});assert.equal(gg.created,true);assert.equal((await signIn(db,{googleId:'109876543210987654321'})).account.id,gg.account.id,'the same Google subject returns the same account');
 const linked=await signIn(db,{googleId:'100000000000000000001',email:'ADA@example.com'});assert.equal(linked.account.id,ada.account.id,'Google with the same verified email links to the existing account');assert.equal((await signIn(db,{googleId:'100000000000000000001'})).account.id,ada.account.id,'and stays linked');
 await assert.rejects(()=>signIn(db,{googleId:'not-a-subject'}),'a malformed Google id is no identity');pass();
 // A browser's unowned wallet is adopted, with its credits; a wallet on hold is not.
 const guest=await createWallet(db);await grant(guest.id,'g_guest',3);const adopted=await signIn(db,{email:'bob@example.com'},guest.id);
 assert.equal(adopted.account.wallet_id,guest.id);assert.equal(await balance(db,guest.id),3+launch.credits+tiers.espresso.credits);
 const other=await signIn(db,{email:'eve@example.com'},guest.id);assert.notEqual(other.account.wallet_id,guest.id,'another account cannot adopt an owned wallet');
 const held=await createWallet(db);await db.prepare('UPDATE wallets SET blocked=1 WHERE id=?').bind(held.id).run();assert.notEqual((await signIn(db,{email:'mal@example.com'},held.id)).account.wallet_id,held.id);pass();
 await assert.rejects(()=>signIn(db,{}));await assert.rejects(()=>signIn(db,{githubId:'12x'}));pass();
 // The pool is finite, and the last places cannot be raced past.
 const {claimed}=await launchStatus(db);
 await db.batch(Array.from({length:launch.accounts-claimed-1},(_,i)=>db.prepare("INSERT INTO grants(payment_id,order_id,wallet_id,credits,expires,source,created_at) VALUES(?,NULL,?,2,?,'bonus',?)").bind('bonus:fill-'+i,w.id,FAR,Date.now())));
 assert.equal((await launchStatus(db)).remaining,1);
 const rush=await Promise.all(Array.from({length:8},(_,i)=>signIn(db,{email:`rush${i}@example.com`})));
 assert.equal(rush.filter(r=>r.bonus).length,1,'exactly one of eight simultaneous sign-ups gets the last place');
 assert.equal((await launchStatus(db)).remaining,0);const late=await signIn(db,{email:'late@example.com'});assert.equal(late.bonus,false);assert.equal(await balance(db,late.account.wallet_id),tiers.espresso.credits,'past the pool, only the free monthly credits');pass();

 // --- free monthly credits, founding expiry, fair use and the monthly free budgets ---------------
 const now0=Date.now(),m0=month(now0),gget=id=>db.prepare('SELECT payment_id,credits,expires,source,created_at FROM grants WHERE payment_id=?').bind(id).first();
 const adaFree=await gget(`free:${ada.account.id}:${m0.key}`);
 assert.deepEqual([adaFree.credits,adaFree.source,adaFree.expires],[tiers.espresso.credits,'free',m0.end],'3 free credits, keyed by account and UTC month, ending with the month');
 const adaBonus=await gget(`bonus:${ada.account.id}`);assert.equal(adaBonus.expires,adaBonus.created_at+launch.days*DAY,'founding credits lapse 90 days after the grant');
 assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM grants WHERE payment_id LIKE ?").bind(`free:${ada.account.id}:%`).first()).n,1,'GitHub and Google linked to one account: one free month');
 // Racing reads issue it once; a wallet with no account gets none; the next month brings a new one and nothing carries over.
 const kim=(await signIn(db,{email:'kim@example.com'})).account;await Promise.all(Array.from({length:8},()=>balance(db,kim.wallet_id)));
 assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM grants WHERE wallet_id=? AND source='free'").bind(kim.wallet_id).first()).n,1,'eight racing reads, one grant');
 const anon=await createWallet(db);assert.equal(await balance(db,anon.id),0,'no account, no free credits');
 const nextMonth=m0.end+DAY;await topUp(db,kim.wallet_id,nextMonth);assert.ok(await gget(`free:${kim.id}:${month(nextMonth).key}`),'a new UTC month, a new grant');
 assert.equal((await gget(`free:${kim.id}:${m0.key}`)).expires,m0.end,'last month’s free credits end with it');
 // Free monthly draws are free credit: the free daily pool, the free failure budget.
 assert.ok(FREE_SOURCES.includes('free')&&FREE_SOURCES.includes('bonus'));
 const kj=await reserve(db,kim.wallet_id,crypto.randomUUID());assert.equal((await db.prepare('SELECT grant_id FROM jobs WHERE id=?').bind(kj).first()).grant_id,`free:${kim.id}:${m0.key}`,'the grant lapsing first is spent first');
 assert.ok(await db.prepare(`SELECT 1 FROM limits WHERE key=? AND count>0`).bind(`load:free:${String(Math.floor(Date.now()/3600000)).padStart(8,'0')}`).first(),'free monthly draws count in the free pool');await finish(db,kj,false);pass();
 // Fair use: drawings started since midnight UTC, drawing or drawn; failures give their place back; raced in the insert.
 const busy=await createWallet(db);await grant(busy.id,'g_busy',30,30,'subscription');
 for(let i=0;i<2;i++)await finish(db,await reserve(db,busy.id,crypto.randomUUID(),5,DAILY_CAPS,{day:3}),true);
 await finish(db,await reserve(db,busy.id,crypto.randomUUID(),5,DAILY_CAPS,{day:3}),false);
 const third=await reserve(db,busy.id,crypto.randomUUID(),5,DAILY_CAPS,{day:3});
 await refused(()=>reserve(db,busy.id,crypto.randomUUID(),5,DAILY_CAPS,{day:3}),429,'fair_use','fair use counts drawings in flight and drawn, not failures');await finish(db,third,true);
 const crowded=await createWallet(db);await grant(crowded.id,'g_crowded',30,30,'subscription');
 const rushed=await Promise.allSettled(Array.from({length:8},()=>reserve(db,crowded.id,crypto.randomUUID(),5,DAILY_CAPS,{day:2})));
 assert.equal(rushed.filter(r=>r.status==='fulfilled').length,2,'eight tabs at once cannot pass fair use');
 await db.prepare('UPDATE jobs SET created_at=? WHERE wallet_id=?').bind(Math.floor(Date.now()/DAY)*DAY-60000,busy.id).run();
 await finish(db,await reserve(db,busy.id,crypto.randomUUID(),5,DAILY_CAPS,{day:3}),true);assert.deepEqual(Object.values(ai.fairUseDay),[10,100,300]);pass();
 // The monthly budgets: free monthly credit stops at its pool's budget, founding credit on Espresso at its own, and
 // what each drawing cost is added once, to the pool its credit came from.
 const pools={free:.01,founding:.01},count=k=>db.prepare('SELECT count FROM limits WHERE key=?').bind(`spend:${k}:${m0.key}`).first().then(r=>r?.count??0);
 // Earlier scenarios' founding grants on wallets with no plan have already added to the founding pool; budgets here are set from it.
 const base={free:await count('free'),founding:await count('founding')},pooled=async k=>await count(k)-base[k];pools.free+=base.free/1e6;pools.founding+=base.founding/1e6;
 assert.deepEqual(POOLS,{free:60,founding:100},'$60 for free monthly credits, $100 for founding ones');
 const lee=(await signIn(db,{email:'lee@example.com'})).account;await grant(lee.wallet_id,`bonus:${lee.id}`,10,90,'bonus');assert.equal(await balance(db,lee.wallet_id),10+tiers.espresso.credits);
 const freeJob=await reserve(db,lee.wallet_id,crypto.randomUUID(),1,DAILY_CAPS,{pools});assert.match((await db.prepare('SELECT grant_id FROM jobs WHERE id=?').bind(freeJob).first()).grant_id,/^free:/);
 await recordJob(db,freeJob,{costUsd:.006,latencyMs:5,input:'text'});await recordJob(db,freeJob,{costUsd:.006,latencyMs:5,input:'text'});await finish(db,freeJob,true);
 assert.equal(await pooled('free'),6000,'a drawing’s cost is added to its pool once');
 const lunaJob=await reserve(db,lee.wallet_id,crypto.randomUUID(),1,DAILY_CAPS,{pools});await recordJob(db,lunaJob,{costUsd:.006,latencyMs:5,input:'text'});await finish(db,lunaJob,true);
 const fj=await reserve(db,lee.wallet_id,crypto.randomUUID(),1,DAILY_CAPS,{pools:{...pools,founding:pools.founding+1}});
 assert.match((await db.prepare('SELECT grant_id FROM jobs WHERE id=?').bind(fj).first()).grant_id,/^bonus:/,'free monthly paused at its budget, founding credits still draw');await recordJob(db,fj,{costUsd:.011,latencyMs:5,input:'text'});await finish(db,fj,true);
 assert.equal(await pooled('founding'),11000,'founding credit on Espresso adds to its own pool');
 await refused(()=>reserve(db,lee.wallet_id,crypto.randomUUID(),1,DAILY_CAPS,{pools}),503,'free_paused','both pools spent: Espresso’s free AI pauses, credits untouched');
 assert.match(await reserve(db,lee.wallet_id,crypto.randomUUID(),1,DAILY_CAPS,{pools}).catch(e=>e.message),/^Free AI diagrams are paused until next month.*founding credits too, and their 90 days keep running/,'the pause says the 90 days run on');
 const ivy=(await signIn(db,{email:'ivy@example.com'})).account;await balance(db,ivy.wallet_id);await db.prepare("UPDATE grants SET credits=0 WHERE wallet_id=? AND source='free'").bind(ivy.wallet_id).run();await grant(ivy.wallet_id,`bonus:${ivy.id}`,10,90,'bonus');
 assert.match(await reserve(db,ivy.wallet_id,crypto.randomUUID(),1,DAILY_CAPS,{pools}).catch(e=>`${e.status} ${e.message}`),/^503 Founding credits are paused until next month.*90 days keep running/,'founding credits alone');
 await grant(lee.wallet_id,'g_lee_pack',2,200,'pack');const pj=await reserve(db,lee.wallet_id,crypto.randomUUID(),1,DAILY_CAPS,{pools});
 assert.equal((await db.prepare('SELECT grant_id FROM jobs WHERE id=?').bind(pj).first()).grant_id,'g_lee_pack','paid credit never waits on the free budgets');await recordJob(db,pj,{costUsd:.02,latencyMs:5,input:'text'});await finish(db,pj,true);
 assert.equal(await pooled('founding'),11000,'paid credit adds to neither pool');assert.deepEqual(await poolSpend(db),{free:await count('free')/1e6,founding:await count('founding')/1e6});pass();
 // A paid plan: founding credits never pause and add nothing to the founding pool; no free monthly grant either.
 const pat=(await signIn(db,{email:'pat@example.com'})).account;await db.prepare("INSERT INTO subscriptions(id,account_id,customer_id,product_id,tier,interval,status,anchor,paid_until,updated_at) VALUES('sub_pat',?,'cus_pat','pdt_lm','latte','month','active',?,?,?)").bind(pat.id,Date.now()-DAY,addMonths(Date.now()-DAY,1),Date.now()).run();
 await db.prepare("DELETE FROM grants WHERE wallet_id=? AND source='free'").bind(pat.wallet_id).run();await grant(pat.wallet_id,`bonus:${pat.id}`,10,1,'bonus');await balance(db,pat.wallet_id);
 assert.equal(await gget(`free:${pat.id}:${m0.key}`),null,'a paid plan replaces the free monthly credits');
 const pb=await reserve(db,pat.wallet_id,crypto.randomUUID(),3,DAILY_CAPS,{pools});assert.equal((await db.prepare('SELECT grant_id FROM jobs WHERE id=?').bind(pb).first()).grant_id,`bonus:${pat.id}`,'founding credits on a paid plan draw while the founding pool is spent');
 await recordJob(db,pb,{costUsd:.01,latencyMs:5,input:'text'});await finish(db,pb,true);assert.equal(await pooled('founding'),11000);pass();
 // The balance names how many credits lapse on its soonest date, so the wallet never says the whole balance does.
 const mix=await createWallet(db);await grant(mix.id,'g_mix_a',3,10);await db.prepare('UPDATE grants SET expires=(SELECT expires FROM grants WHERE payment_id=?) WHERE payment_id=?').bind('g_mix_a','g_mix_a').run();
 await grant(mix.id,'g_mix_b',2,10);await db.prepare("UPDATE grants SET expires=(SELECT expires FROM grants WHERE payment_id='g_mix_a') WHERE payment_id='g_mix_b'").run();await grant(mix.id,'g_mix_c',10,80);
 const sum=await creditSummary(db,mix.id);assert.deepEqual([sum.balance,sum.expiring,sum.expires],[15,5,(await gget('g_mix_a')).expires],'5 of 15 lapse on the soonest date');
 const only=await createWallet(db);await grant(only.id,'g_only',4,10);assert.equal((await creditSummary(db,only.id)).expiring,4,'all of it, so the wallet may say "left until"');
 assert.deepEqual(await creditSummary(db,(await createWallet(db)).id),{balance:0,expires:null,expiring:null});pass();
 // Rescue spend this month, read only from the jobs that recorded one.
 const res=await createWallet(db);await grant(res.id,'g_res',5,30,'subscription');for(const [usd,at] of [[.03,Date.now()],[.02,Date.now()],[.5,m0.start-DAY]]){const j=await reserve(db,res.id,crypto.randomUUID(),5);await db.prepare('UPDATE jobs SET created_at=? WHERE id=?').bind(at,j).run();await recordJob(db,j,{costUsd:usd,rescueUsd:usd,latencyMs:5,input:'text',provider:'claude',model:'claude-sonnet-5-5'});await finish(db,j,true);}
 assert.ok(Math.abs(await rescueSpent(db,res.id)-.05)<1e-9,'this UTC month only');
 assert.deepEqual(await db.prepare('SELECT provider,model,cost_micros,rescue_micros,primary_micros FROM jobs WHERE wallet_id=? AND rescue_micros=30000').bind(res.id).first(),{provider:'claude',model:'claude-sonnet-5-5',cost_micros:30000,rescue_micros:30000,primary_micros:null});pass();

 // --- single-use tokens -------------------------------------------------------------------------
 const token=await issueToken(db,'email','ada@example.com',900000);assert.equal(await redeemToken(db,'email',token),'ada@example.com');
 await assert.rejects(()=>redeemToken(db,'email',token),/already used/);
 const state=await issueToken(db,'oauth','github',600000);await assert.rejects(()=>redeemToken(db,'email',state),'a token only works for its purpose');
 const stale=await issueToken(db,'email','x@example.com',1);await new Promise(r=>setTimeout(r,5));await assert.rejects(()=>redeemToken(db,'email',stale));
 await assert.rejects(()=>redeemToken(db,'email','nope'));pass();

 // --- subscriptions ---------------------------------------------------------------------------
 const dodo={apiKey:'k',mode:'test_mode',business:'biz_1',products:{'latte:month':'pdt_lm','latte:year':'pdt_ly','affogato:month':'pdt_am','affogato:year':'pdt_ay'}};
 const remote=new Map(),payments=new Map(),posted=[];const realFetch=globalThis.fetch;
 globalThis.fetch=async(url,init={})=>{
  const u=new URL(String(url));assert.equal(u.hostname,'test.dodopayments.com');
  if(u.pathname==='/checkouts'){posted.push(JSON.parse(init.body));return Response.json({session_id:'cks_1',checkout_url:'https://test.checkout.dodopayments.com/s/1'});}
  const sub=u.pathname.match(/^\/subscriptions\/(.+)$/);if(sub){const s=remote.get(decodeURIComponent(sub[1]));return s?Response.json(s):new Response('{}',{status:404});}
  const pay=u.pathname.match(/^\/payments\/(.+)$/);if(pay)return Response.json(payments.get(decodeURIComponent(pay[1]))||{});
  return new Response('{}',{status:404});
 };
 try{
  // Anchored a day before the real clock, so the suite never ages out: the functions that read the
  // wall clock (balance, reserve) see a live first month on any date CI runs it.
  const cara=(await signIn(db,{email:'cara@example.com'})).account;const anchor=Date.now()-DAY;
  const put=(id,patch)=>remote.set(id,{subscription_id:id,status:'active',product_id:'pdt_lm',created_at:new Date(anchor).toISOString(),next_billing_date:new Date(addMonths(anchor,1)).toISOString(),metadata:{account_id:cara.id},customer:{customer_id:'cus_cara'},...remote.get(id),...patch});
  // Checkout: signed-in account, our product, no pinned currency (so India and PPP prices apply).
  const {url}=await choosePlan(db,dodo,cara,'latte','month','https://archie.test');assert.match(url,/^https:\/\/test\.checkout\.dodopayments\.com\//);
  assert.deepEqual(posted[0].product_cart,[{product_id:'pdt_lm',quantity:1}]);assert.equal(posted[0].metadata.account_id,cara.id);assert.equal(posted[0].billing_currency,undefined);
  await assert.rejects(()=>choosePlan(db,dodo,cara,'mocha','month','https://archie.test'));await assert.rejects(()=>choosePlan(db,dodo,cara,'latte','week','https://archie.test'));pass();
  // Activation is read back from Dodo, never taken from the webhook body.
  put('sub_c');await applyEvent(db,dodo,{type:'subscription.active',business_id:'biz_1',data:{subscription_id:'sub_c',status:'active',product_id:'pdt_ay',metadata:{account_id:'someone-else'}}});
  const row=await db.prepare('SELECT * FROM subscriptions WHERE id=?').bind('sub_c').first();
  assert.equal(row.tier,'latte','the tier comes from the API object, not the webhook body');assert.equal(row.account_id,cara.id);assert.equal(row.customer_id,'cus_cara');
  await assert.rejects(()=>choosePlan(db,dodo,cara,'latte','year','https://archie.test'),/already have/,'no second Latte');pass();
  // Monthly credits are issued lazily, once per cycle, and carry over one cycle past their own.
  const cw=cara.wallet_id,start=await balance(db,cw);
  await topUp(db,cw,anchor+DAY);await topUp(db,cw,anchor+2*DAY);
  const cycle0=await db.prepare("SELECT credits,expires FROM grants WHERE payment_id=?").bind('sub:sub_c:0:latte').first();
  assert.equal(cycle0.credits,tiers.latte.credits);assert.equal(cycle0.expires,addMonths(anchor,2),'this month’s credits carry over one month');
  assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM grants WHERE payment_id LIKE 'sub:sub_c:%'").first()).n,1,'issued exactly once');
  assert.equal((await planFor(db,cw,anchor+DAY)).tier,'latte');pass();
  assert.equal(start,tiers.latte.credits,'reading the balance tops up the live month (this account signed up after the pool filled)');
  // Month math: the 31st rolls to the end of a short month, not into the next.
  const jan31=Date.UTC(2027,0,31);assert.equal(new Date(addMonths(jan31,1)).getUTCDate(),28);assert.equal(cycle(jan31,Date.UTC(2027,1,28,1)).k,1);assert.equal(cycle(jan31,Date.UTC(2027,1,27)).k,0);pass();
  // Renewal: the payment nudges a re-read, paid_until moves forward, next month's grant appears.
  put('sub_c',{next_billing_date:new Date(addMonths(anchor,2)).toISOString(),previous_billing_date:new Date(addMonths(anchor,1)).toISOString()});
  await applyEvent(db,dodo,{type:'payment.succeeded',business_id:'biz_1',data:{payment_id:'pay_r1',subscription_id:'sub_c'}});
  await topUp(db,cw,addMonths(anchor,1)+DAY);assert.ok(await db.prepare("SELECT 1 FROM grants WHERE payment_id='sub:sub_c:1:latte'").first(),'next cycle granted after renewal');pass();
  // A renewal that has not been paid yet keeps the plan through the grace, but not next month's credits.
  await topUp(db,cw,addMonths(anchor,2)+3600000);assert.equal((await planFor(db,cw,addMonths(anchor,2)+3600000)).tier,'latte','grace keeps the plan');
  assert.equal(await db.prepare("SELECT 1 FROM grants WHERE payment_id='sub:sub_c:2:latte'").first(),null,'an unpaid renewal delivers no credits');pass();
  // Without a renewal, credits stop after the grace period; on hold stops them at once.
  await topUp(db,cw,addMonths(anchor,2)+3*DAY);assert.equal(await db.prepare("SELECT 1 FROM grants WHERE payment_id='sub:sub_c:2:latte'").first(),null,'no renewal, no new month');
  put('sub_c',{status:'on_hold'});await applyEvent(db,dodo,{type:'subscription.on_hold',business_id:'biz_1',data:{subscription_id:'sub_c'}});
  assert.equal((await planFor(db,cw,addMonths(anchor,1)+DAY)).tier,'espresso','on hold is not paid');pass();
  // Cancelled keeps what was paid for, then ends.
  put('sub_c',{status:'cancelled'});await applyEvent(db,dodo,{type:'subscription.cancelled',business_id:'biz_1',data:{subscription_id:'sub_c'}});
  assert.equal((await planFor(db,cw,addMonths(anchor,2)-DAY)).tier,'latte');assert.equal((await planFor(db,cw,addMonths(anchor,2)+DAY)).tier,'espresso');pass();
  // Annual Affogato refreshes monthly and outranks Latte.
  const dan=(await signIn(db,{email:'dan@example.com'})).account;
  remote.set('sub_d',{subscription_id:'sub_d',status:'active',product_id:'pdt_ay',created_at:new Date(anchor).toISOString(),next_billing_date:new Date(addMonths(anchor,12)).toISOString(),metadata:{account_id:dan.id},customer:{customer_id:'cus_dan'}});
  await applyEvent(db,dodo,{type:'subscription.active',business_id:'biz_1',data:{subscription_id:'sub_d'}});
  for(const m of [0,1,5,11])await topUp(db,dan.wallet_id,addMonths(anchor,m)+DAY);
  assert.deepEqual((await db.prepare("SELECT payment_id FROM grants WHERE payment_id LIKE 'sub:sub_d:%'").all()).results.map(r=>Number(r.payment_id.split(':')[2])).sort((x,y)=>x-y),[0,1,4,5,10,11],'one grant per month on an annual plan, and a month nobody opened comes with the next');
  assert.equal((await db.prepare("SELECT credits FROM grants WHERE payment_id='sub:sub_d:5:affogato'").first()).credits,tiers.affogato.credits);
  remote.set('sub_d2',{...remote.get('sub_d'),subscription_id:'sub_d2',product_id:'pdt_lm'});await syncSubscription(db,dodo,'sub_d2');
  assert.equal((await planFor(db,dan.wallet_id,anchor+DAY)).tier,'affogato','the better live plan wins');pass();
  // Forgeries and strangers change nothing.
  await assert.rejects(()=>applyEvent(db,dodo,{type:'subscription.active',business_id:'imposter',data:{subscription_id:'sub_d'}}),/Wrong payment business/);
  remote.set('sub_x',{subscription_id:'sub_x',status:'active',product_id:'pdt_lm',created_at:new Date(anchor).toISOString(),next_billing_date:new Date(addMonths(anchor,1)).toISOString(),metadata:{account_id:'no-such-account'}});
  await assert.rejects(()=>applyEvent(db,dodo,{type:'subscription.active',business_id:'biz_1',data:{subscription_id:'sub_x'}}),/not linked/);
  remote.set('sub_y',{subscription_id:'sub_z',status:'active',product_id:'pdt_lm'});await assert.rejects(()=>syncSubscription(db,dodo,'sub_y'),/could not be verified/,'the API must return the subscription asked for');
  remote.set('sub_o',{...remote.get('sub_d'),subscription_id:'sub_o',product_id:'pdt_other'});assert.equal(await syncSubscription(db,dodo,'sub_o'),null,'another product on the business is ignored');
  await assert.rejects(()=>syncSubscription(db,dodo,'../payments/x'));
  assert.deepEqual(await applyEvent(db,dodo,{type:'payment.succeeded',business_id:'biz_1',data:{payment_id:'pay_one_time'}}),{ignored:'payment.succeeded'});pass();
  // A refund or dispute on a subscription payment holds the account's wallet.
  payments.set('pay_d1',{payment_id:'pay_d1',subscription_id:'sub_d'});
  await applyEvent(db,dodo,{type:'dispute.opened',business_id:'biz_1',data:{payment_id:'pay_d1'}});
  await assert.rejects(()=>reserve(db,dan.wallet_id,crypto.randomUUID()),'a held wallet cannot spend');
  assert.ok(await db.prepare("SELECT 1 FROM payment_holds WHERE payment_id='pay_d1'").first());pass();
 }finally{globalThis.fetch=realFetch;}

 // --- replay, rate limits, same-origin, bounded bodies, webhook signatures --------------------
 const rw=await createWallet(db);await grant(rw.id,'g_replay',1);const rid=crypto.randomUUID(),rjob=await reserve(db,rw.id,rid);await finish(db,rjob,true);
 await saveResult(db,rjob,rw.id,rid,JSON.stringify({architecture:{title:'Kept'}}));assert.equal((await replayResult(db,rw.id,rid)).architecture.title,'Kept');
 assert.equal(await replayResult(db,rw.id,crypto.randomUUID()),null);assert.equal(await replayResult(db,(await createWallet(db)).id,rid),null,'another wallet cannot replay it');
 // How a draw ended (GET /api/generate/result, for a tab reloaded mid-draw) is told to the same wallet only.
 assert.equal((await outcome(db,rw.id,rid)).status,'complete');assert.deepEqual(await outcome(db,(await createWallet(db)).id,rid),{status:'none'},'another wallet learns nothing of how it ended');
 await db.prepare('UPDATE job_results SET expires=? WHERE job_id=?').bind(Date.now()-1,rjob).run();assert.equal(await replayResult(db,rw.id,rid),null);assert.equal(await replayResult(db,rw.id,'not-a-uuid'),null);pass();
 assert.equal((await outcome(db,rw.id,rid,Date.now()+301000)).status,'gone','a spent draw whose result is gone is never offered as free');pass();
 await rateLimit(db,'test-ip',2,600);await rateLimit(db,'test-ip',2,600);await assert.rejects(()=>rateLimit(db,'test-ip',2,600));pass();
 const origin='https://archie.test';sameOrigin(new Request(origin,{headers:{origin,'content-type':'application/json'}}),origin);
 for(const o of ['','https://evil.test'])assert.throws(()=>sameOrigin(new Request(origin,{headers:{origin:o,'content-type':'application/json'}}),origin));pass();
 await assert.rejects(()=>boundedText(new Response(new ReadableStream({start(c){c.enqueue(new Uint8Array(100));c.enqueue(new Uint8Array(100));c.close();}})),150));pass();
 const secret=crypto.getRandomValues(new Uint8Array(32)),base64=Buffer.from(secret).toString('base64'),raw=JSON.stringify({type:'subscription.active',business_id:'biz_1',data:{subscription_id:'sub_c'}}),timestamp=String(Math.floor(Date.now()/1000)),id='evt_test';
 const key=await crypto.subtle.importKey('raw',secret,{name:'HMAC',hash:'SHA-256'},false,['sign']);const signature=Buffer.from(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(`${id}.${timestamp}.${raw}`))).toString('base64');
 const headers=new Headers({'webhook-id':id,'webhook-timestamp':timestamp,'webhook-signature':`v1,${signature}`});
 await verifyWebhook(raw,headers,'whsec_'+base64);await assert.rejects(()=>verifyWebhook(raw+' ',headers,'whsec_'+base64));await assert.rejects(()=>verifyWebhook(raw,headers,'whsec_'+base64,Date.now()+360000));pass();
 // Turnstile in the studio: AI drawing and repository import go through humanFetch, which a merge must keep (without
 // it free drawing asks for a check nobody is shown). A 403 challenge_required runs the widget and sends once more with
 // its token; a widget script that will not load, or a caller that gave up, ends the wait at once.
 const studio=await readFile('components/studio/studio-tab.tsx','utf8');
 assert.match(studio,/humanFetch\('\/api\/generate',[^;]*'generate'\)/,'the studio draws through humanFetch');assert.match(studio,/humanFetch\('\/api\/github',[^;]*'github'\)/,'and imports through it');
 const {humanFetch}=await import('../lib/security/human-fetch.ts');
 const plainFetch=globalThis.fetch,sent=[],tick=()=>new Promise(r=>setTimeout(r,5));let widget=null,script=null;
 const element=()=>({dataset:{},listeners:{},setAttribute(){},remove(){if(this===script)script=null;},addEventListener(t,f){(this.listeners[t]??=[]).push(f);},removeEventListener(t,f){this.listeners[t]=(this.listeners[t]||[]).filter(x=>x!==f);},fire(t){for(const f of this.listeners[t]||[])f();}});
 Object.assign(globalThis,{window:globalThis,document:{createElement:element,body:{appendChild(){}},head:{appendChild(el){script=el;}},querySelector:()=>script}});
 globalThis.fetch=async(url,init={})=>{const token=init.headers?.['X-Turnstile-Token']??null;sent.push(token);if(url==='/api/me')return Response.json({siteKey:'site'});
  return token?Response.json({ok:true}):Response.json({error:'Complete the quick security check to continue.',code:'challenge_required'},{status:403});};
 try{
  globalThis.turnstile={render:(el,o)=>{widget=o;queueMicrotask(()=>o.callback('tok'));return 'w1';},remove(){}};
  const solved=await humanFetch('/api/generate',{method:'POST',headers:{}},'generate');assert.equal(solved.status,200);assert.equal(widget.action,'generate');assert.deepEqual(sent,[null,null,'tok'],'sent once more with the token');
  delete globalThis.turnstile;const started=Date.now(),blocked=humanFetch('/api/generate',{method:'POST',headers:{}},'generate');
  while(!script?.listeners.error)await tick();script.fire('error');const b=await blocked;
  assert.equal(b.status,403);assert.match((await b.json()).error,/could not load/);assert.ok(Date.now()-started<2000,'no two-minute wait');assert.equal(script,null,'the dead script is taken out');
  const stop=new AbortController(),left=humanFetch('/api/github',{method:'POST',headers:{},signal:stop.signal},'github');
  while(!script?.listeners.load)await tick();stop.abort();await assert.rejects(left,e=>e.name==='AbortError','a caller that gave up is answered as fetch would');
 }finally{globalThis.fetch=plainFetch;for(const k of ['window','document','turnstile'])delete globalThis[k];}pass();
 console.log(`PASS: ${checks} security scenarios (sessions per device, atomic credit claims, retry after a failed attempt, refusals that say why, leases, daily cap in free and paid pools counting work that may have billed (abandoned draws included) from hourly counters, per-wallet failure budget per pool, expiry order, accounts and linking, wallet adoption, race-safe launch pool, free monthly credits once per account and month, founding expiry, fair use per day, the free and founding monthly budgets, expiring counts, rescue spend, single-use tokens, subscription checkout, API-verified activation, lazy monthly credits, renewal, grace, hold, cancellation, annual refresh, forgeries, dispute holds, replay, rates, CSRF, bounded streams, webhook HMAC, Turnstile in the studio). No external payments or model calls.`);
}finally{await mf.dispose();}
