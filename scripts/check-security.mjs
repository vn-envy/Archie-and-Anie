import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Miniflare} from 'miniflare';
import {createWallet,walletFor,walletCookie,balance,creditSummary,launchStatus,reserve,finish,saveResult,replayResult,createSession,endSession,topUp,planFor,cycle,addMonths,recordJob,dailyCaps,DAILY_CAPS,FAILED_PER_DAY} from '../lib/commerce/ledger.ts';
import {signIn,issueToken,redeemToken,normaliseEmail} from '../lib/commerce/accounts.ts';
import {applyEvent,startCheckout,syncSubscription} from '../lib/commerce/subscriptions.ts';
import {launch,tiers} from '../lib/commerce/offer.ts';
import {sameOrigin,boundedText,verifyWebhook} from '../lib/security/http.ts';
import {rateLimit} from '../lib/security/limits.ts';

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
 assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM jobs WHERE id=? AND status='failed' AND request_id=?").bind(job,`${requestId}:${job}`).first()).n,1,'the failed attempt steps aside, kept');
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
 // The daily safety limit counts only work that cost something, and free credit (the launch bonus) has its own pool,
 // so neither abandoned attempts nor a run on free accounts can stop a paying customer.
 const age=()=>db.prepare('UPDATE jobs SET created_at=created_at-?').bind(2*DAY).run();await age();
 const filler=await createWallet(db);await grant(filler.id,'bonus:fill-pool',0,30,'bonus');await grant(filler.id,'g_fill_paid',0,30,'subscription');
 const fill=(n,grantId,status,micros=null)=>db.batch(Array.from({length:n},()=>db.prepare('INSERT INTO jobs(id,wallet_id,grant_id,request_id,status,created_at,cost_micros) VALUES(?,?,?,?,?,?,?)').bind(crypto.randomUUID(),filler.id,grantId,crypto.randomUUID(),status,Date.now(),micros)));
 const capped=await createWallet(db);await grant(capped.id,'g_cap',100,365);const pending=await reserve(db,capped.id,crypto.randomUUID());
 await db.batch(Array.from({length:999},(_,i)=>db.prepare("INSERT INTO jobs(id,wallet_id,request_id,status,created_at) VALUES(?,?,?,'failed',?)").bind('cap-'+i,capped.id,'cap-'+i,Date.now())));
 await finish(db,pending,false);await finish(db,await reserve(db,capped.id,crypto.randomUUID()),false);pass();// 1,000 abandoned or outage attempts billed nothing: no longer a lockout.
 await fill(DAILY_CAPS.free,'bonus:fill-pool','complete',4000);
 const launched=await createWallet(db);await grant(launched.id,'bonus:launched',2,30,'bonus');
 await refused(()=>reserve(db,launched.id,crypto.randomUUID()),503,'daily_limit','1,000 free generations a day across the service');
 await finish(db,await reserve(db,capped.id,crypto.randomUUID()),true);pass();// A paying customer still draws.
 await age();const caps={free:3,paid:2},seen=[],warn=console.warn;
 const free1=await createWallet(db),paid1=await createWallet(db),both=await createWallet(db);
 await grant(free1.id,'bonus:free1',10,30,'bonus');await grant(paid1.id,'g_paid1',10,30,'subscription');await grant(both.id,'bonus:both',10,10,'bonus');await grant(both.id,'g_both_paid',10,60,'pack');
 await fill(2,'bonus:fill-pool','complete',4000);await fill(1,'bonus:fill-pool','failed',9000);await fill(5,'bonus:fill-pool','failed');await fill(5,'g_fill_paid','failed');
 await refused(()=>reserve(db,free1.id,crypto.randomUUID(),1,caps),503,'daily_limit','two drawn and one billed failure fill a free pool of three; five unbilled failures do not count');
 console.warn=x=>seen.push(x);
 try{const p1=await reserve(db,paid1.id,crypto.randomUUID(),1,caps),b1=await reserve(db,both.id,crypto.randomUUID(),1,caps);
  assert.equal((await db.prepare('SELECT grant_id FROM jobs WHERE id=?').bind(b1).first()).grant_id,'g_both_paid','a full free pool passes over to the paid pack');
  assert.deepEqual(seen.map(x=>x.event),['generation_cap_near'],'the owner is warned at 80% of a pool');
  await refused(()=>reserve(db,paid1.id,crypto.randomUUID(),5,caps),503,'daily_limit','drawings in flight count');for(const j of [p1,b1])await finish(db,j,false);}finally{console.warn=warn;}
 assert.ok(await reserve(db,paid1.id,crypto.randomUUID(),1,caps),'a failure that billed nothing gives its place back');pass();
 assert.deepEqual(dailyCaps(n=>({GENERATION_DAILY_CAP_FREE:'40',GENERATION_DAILY_CAP_PAID:'nope'})[n]||''),{free:40,paid:DAILY_CAPS.paid},'the caps are settings');pass();
 // One wallet's billed failures are bounded too: a refunded credit cannot buy unlimited spend.
 await age();const flaky=await createWallet(db);await grant(flaky.id,'g_flaky',5,30,'subscription');
 await db.batch(Array.from({length:FAILED_PER_DAY+5},(_,i)=>db.prepare("INSERT INTO jobs(id,wallet_id,grant_id,request_id,status,created_at,cost_micros) VALUES(?,?,'g_flaky',?,'failed',?,?)").bind(crypto.randomUUID(),flaky.id,crypto.randomUUID(),Date.now(),i<FAILED_PER_DAY-1?12000:null)));
 const last=await reserve(db,flaky.id,crypto.randomUUID());await finish(db,last,false);await recordJob(db,last,{costUsd:0.012,latencyMs:900,input:'text',error:'invalid'});
 await refused(()=>reserve(db,flaky.id,crypto.randomUUID()),429,'failed_today',`${FAILED_PER_DAY} billed failures a day, then the wallet waits`);assert.equal(await balance(db,flaky.id),5);await age();pass();
 const columns=await db.prepare("SELECT name FROM pragma_table_info('jobs')").all();// Telemetry columns are numbers and closed enums (input: text|image; error: timeout|unavailable|invalid|cancelled).
 assert.deepEqual(columns.results.map(c=>c.name),['id','wallet_id','request_id','status','created_at','grant_id','cost_micros','latency_ms','input','error','finished_at'],'jobs stay content-free');pass();

 // --- expiry: spend the grant that lapses first; a lapsed grant takes only its own credits -----
 const two=await createWallet(db);await grant(two.id,'g_soon',5,20);await grant(two.id,'g_late',25,60);assert.equal(await balance(db,two.id),30);
 const drawn=await reserve(db,two.id,crypto.randomUUID());await finish(db,drawn,true);
 assert.equal((await db.prepare('SELECT grant_id FROM jobs WHERE id=?').bind(drawn).first()).grant_id,'g_soon');
 await db.prepare('UPDATE grants SET expires=? WHERE payment_id=?').bind(Date.now()-1000,'g_soon').run();assert.equal(await balance(db,two.id),25);
 assert.equal((await creditSummary(db,two.id)).expires,(await db.prepare("SELECT expires FROM grants WHERE payment_id='g_late'").first()).expires,'the balance can name its date');pass();

 // --- accounts and the launch pool ------------------------------------------------------------
 assert.equal(normaliseEmail(' Ada@Example.COM '),'ada@example.com');assert.equal(normaliseEmail('not an email'),null);assert.equal(normaliseEmail('a@b'),null);
 const ada=await signIn(db,{email:'ada@example.com',name:'Ada'});
 assert.equal(ada.created,true);assert.equal(ada.bonus,true);assert.equal(await balance(db,ada.account.wallet_id),launch.credits,'the first accounts get two AI diagrams');
 const again=await signIn(db,{email:'ADA@example.com'});assert.equal(again.account.id,ada.account.id);assert.equal(again.bonus,false,'no second bonus on sign-in');
 const gh=await signIn(db,{githubId:'4242',email:'ada@example.com',name:'Ada L'});assert.equal(gh.account.id,ada.account.id,'GitHub with the same verified email links to the same account');
 assert.equal((await signIn(db,{githubId:'4242'})).account.id,ada.account.id);assert.equal(await balance(db,ada.account.wallet_id),launch.credits);pass();
 // Google: a new subject makes an account; the same subject returns it; a verified email links it to the GitHub account.
 const gg=await signIn(db,{googleId:'109876543210987654321',email:'grace@example.com',name:'Grace'});assert.equal(gg.created,true);assert.equal((await signIn(db,{googleId:'109876543210987654321'})).account.id,gg.account.id,'the same Google subject returns the same account');
 const linked=await signIn(db,{googleId:'100000000000000000001',email:'ADA@example.com'});assert.equal(linked.account.id,ada.account.id,'Google with the same verified email links to the existing account');assert.equal((await signIn(db,{googleId:'100000000000000000001'})).account.id,ada.account.id,'and stays linked');
 await assert.rejects(()=>signIn(db,{googleId:'not-a-subject'}),'a malformed Google id is no identity');pass();
 // A browser's unowned wallet is adopted, with its credits; a wallet on hold is not.
 const guest=await createWallet(db);await grant(guest.id,'g_guest',3);const adopted=await signIn(db,{email:'bob@example.com'},guest.id);
 assert.equal(adopted.account.wallet_id,guest.id);assert.equal(await balance(db,guest.id),3+launch.credits);
 const other=await signIn(db,{email:'eve@example.com'},guest.id);assert.notEqual(other.account.wallet_id,guest.id,'another account cannot adopt an owned wallet');
 const held=await createWallet(db);await db.prepare('UPDATE wallets SET blocked=1 WHERE id=?').bind(held.id).run();assert.notEqual((await signIn(db,{email:'mal@example.com'},held.id)).account.wallet_id,held.id);pass();
 await assert.rejects(()=>signIn(db,{}));await assert.rejects(()=>signIn(db,{githubId:'12x'}));pass();
 // The pool is finite, and the last places cannot be raced past.
 const {claimed}=await launchStatus(db);
 await db.batch(Array.from({length:launch.accounts-claimed-1},(_,i)=>db.prepare("INSERT INTO grants(payment_id,order_id,wallet_id,credits,expires,source,created_at) VALUES(?,NULL,?,2,?,'bonus',?)").bind('bonus:fill-'+i,w.id,FAR,Date.now())));
 assert.equal((await launchStatus(db)).remaining,1);
 const rush=await Promise.all(Array.from({length:8},(_,i)=>signIn(db,{email:`rush${i}@example.com`})));
 assert.equal(rush.filter(r=>r.bonus).length,1,'exactly one of eight simultaneous sign-ups gets the last place');
 assert.equal((await launchStatus(db)).remaining,0);const late=await signIn(db,{email:'late@example.com'});assert.equal(late.bonus,false);assert.equal(await balance(db,late.account.wallet_id),0);pass();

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
  const url=await startCheckout(db,dodo,cara,'latte','month','https://archie.test');assert.match(url,/^https:\/\/test\.checkout\.dodopayments\.com\//);
  assert.deepEqual(posted[0].product_cart,[{product_id:'pdt_lm',quantity:1}]);assert.equal(posted[0].metadata.account_id,cara.id);assert.equal(posted[0].billing_currency,undefined);
  await assert.rejects(()=>startCheckout(db,dodo,cara,'mocha','month','https://archie.test'));await assert.rejects(()=>startCheckout(db,dodo,cara,'latte','week','https://archie.test'));pass();
  // Activation is read back from Dodo, never taken from the webhook body.
  put('sub_c');await applyEvent(db,dodo,{type:'subscription.active',business_id:'biz_1',data:{subscription_id:'sub_c',status:'active',product_id:'pdt_ay',metadata:{account_id:'someone-else'}}});
  const row=await db.prepare('SELECT * FROM subscriptions WHERE id=?').bind('sub_c').first();
  assert.equal(row.tier,'latte','the tier comes from the API object, not the webhook body');assert.equal(row.account_id,cara.id);assert.equal(row.customer_id,'cus_cara');
  await assert.rejects(()=>startCheckout(db,dodo,cara,'latte','year','https://archie.test'),/already have/,'no second Latte');pass();
  // Monthly credits are issued lazily, once per cycle, and expire with the cycle.
  const cw=cara.wallet_id,start=await balance(db,cw);
  await topUp(db,cw,anchor+DAY);await topUp(db,cw,anchor+2*DAY);
  const cycle0=await db.prepare("SELECT credits,expires FROM grants WHERE payment_id=?").bind('sub:sub_c:0:latte').first();
  assert.equal(cycle0.credits,tiers.latte.credits);assert.equal(cycle0.expires,addMonths(anchor,1),'this month’s credits end with the month');
  assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM grants WHERE payment_id LIKE 'sub:sub_c:%'").first()).n,1,'issued exactly once');
  assert.equal((await planFor(db,cw,anchor+DAY)).tier,'latte');pass();
  assert.equal(start,tiers.latte.credits,'reading the balance tops up the live month (this account signed up after the pool filled)');
  // Month math: the 31st rolls to the end of a short month, not into the next.
  const jan31=Date.UTC(2027,0,31);assert.equal(new Date(addMonths(jan31,1)).getUTCDate(),28);assert.equal(cycle(jan31,Date.UTC(2027,1,28,1)).k,1);assert.equal(cycle(jan31,Date.UTC(2027,1,27)).k,0);pass();
  // Renewal: the payment nudges a re-read, paid_until moves forward, next month's grant appears.
  put('sub_c',{next_billing_date:new Date(addMonths(anchor,2)).toISOString(),previous_billing_date:new Date(addMonths(anchor,1)).toISOString()});
  await applyEvent(db,dodo,{type:'payment.succeeded',business_id:'biz_1',data:{payment_id:'pay_r1',subscription_id:'sub_c'}});
  await topUp(db,cw,addMonths(anchor,1)+DAY);assert.ok(await db.prepare("SELECT 1 FROM grants WHERE payment_id='sub:sub_c:1:latte'").first(),'next cycle granted after renewal');pass();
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
  assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM grants WHERE payment_id LIKE 'sub:sub_d:%'").first()).n,4,'one grant per month on an annual plan');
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
 await db.prepare('UPDATE job_results SET expires=? WHERE job_id=?').bind(Date.now()-1,rjob).run();assert.equal(await replayResult(db,rw.id,rid),null);assert.equal(await replayResult(db,rw.id,'not-a-uuid'),null);pass();
 await rateLimit(db,'test-ip',2,600);await rateLimit(db,'test-ip',2,600);await assert.rejects(()=>rateLimit(db,'test-ip',2,600));pass();
 const origin='https://archie.test';sameOrigin(new Request(origin,{headers:{origin,'content-type':'application/json'}}),origin);
 for(const o of ['','https://evil.test'])assert.throws(()=>sameOrigin(new Request(origin,{headers:{origin:o,'content-type':'application/json'}}),origin));pass();
 await assert.rejects(()=>boundedText(new Response(new ReadableStream({start(c){c.enqueue(new Uint8Array(100));c.enqueue(new Uint8Array(100));c.close();}})),150));pass();
 const secret=crypto.getRandomValues(new Uint8Array(32)),base64=Buffer.from(secret).toString('base64'),raw=JSON.stringify({type:'subscription.active',business_id:'biz_1',data:{subscription_id:'sub_c'}}),timestamp=String(Math.floor(Date.now()/1000)),id='evt_test';
 const key=await crypto.subtle.importKey('raw',secret,{name:'HMAC',hash:'SHA-256'},false,['sign']);const signature=Buffer.from(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(`${id}.${timestamp}.${raw}`))).toString('base64');
 const headers=new Headers({'webhook-id':id,'webhook-timestamp':timestamp,'webhook-signature':`v1,${signature}`});
 await verifyWebhook(raw,headers,'whsec_'+base64);await assert.rejects(()=>verifyWebhook(raw+' ',headers,'whsec_'+base64));await assert.rejects(()=>verifyWebhook(raw,headers,'whsec_'+base64,Date.now()+360000));pass();
 console.log(`PASS: ${checks} security scenarios (sessions per device, atomic credit claims, retry after a failed attempt, refusals that say why, leases, daily cap in free and paid pools counting only billed work, per-wallet failure budget, expiry order, accounts and linking, wallet adoption, race-safe launch pool, single-use tokens, subscription checkout, API-verified activation, lazy monthly credits, renewal, grace, hold, cancellation, annual refresh, forgeries, dispute holds, replay, rates, CSRF, bounded streams, webhook HMAC). No external payments or model calls.`);
}finally{await mf.dispose();}
