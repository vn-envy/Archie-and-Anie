import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Miniflare} from 'miniflare';
import {createWallet,createSession,walletFor,walletCookie,balance,launchStatus,reserve,finish,topUp,planFor,addMonths} from '../lib/commerce/ledger.ts';
import {signIn} from '../lib/commerce/accounts.ts';
import {applyEvent,choosePlan,syncSubscription,recover,billingFor,portalLink,dodoConfig,selling} from '../lib/commerce/subscriptions.ts';
import {tiers} from '../lib/commerce/offer.ts';

/** Billing upkeep, against a real Miniflare D1 with every migration applied and Dodo's API mocked
 *  (each mocked answer is shaped like the real one). Every date is relative to the real clock, so the
 *  suite passes on any day it runs. Covers: missed-webhook recovery, upgrades in place, failed
 *  renewals, refunds and disputes, unpaid renewals, out-of-order re-reads, the sales switch, logs and indexes. */
const mf=new Miniflare({modules:true,script:'export default {fetch(){return new Response("test")}}',d1Databases:{DB:'payments-tests'}});
let checks=0;const pass=()=>checks++;
const DAY=86400000,sleep=ms=>new Promise(r=>setTimeout(r,ms)),iso=t=>new Date(t).toISOString();
// Billing decisions log one JSON line each; collect them (PAY-17) and keep the test output quiet.
const logs=[],realLog=console.log;console.log=(...a)=>{if(typeof a[0]==='string'&&a[0].startsWith('{"event"'))logs.push(JSON.parse(a[0]));else realLog(...a);};
try{
 const db=await mf.getD1Database('DB');
 const journal=JSON.parse(await readFile('drizzle/meta/_journal.json','utf8'));
 for(const entry of journal.entries)for(const sql of (await readFile(`drizzle/${entry.tag}.sql`,'utf8')).split('--> statement-breakpoint').filter(s=>s.trim()))await db.prepare(sql).run();
 const cookieFor=token=>new Request('https://archie.test/api/me',{headers:{cookie:walletCookie(new Request('https://archie.test'),token)}});

 // --- the sales switch and the mock's address (PAY-12) ------------------------------------------
 const flags=o=>k=>o[k]||'';
 assert.equal(selling(flags({})),false,'nothing on sale by default');assert.equal(selling(flags({PAYMENTS_ENABLED:'true'})),true,'PAYMENTS_ENABLED still works');
 assert.equal(selling(flags({CHECKOUT_ENABLED:'true'})),true);assert.equal(selling(flags({CHECKOUT_ENABLED:'false',PAYMENTS_ENABLED:'true'})),false,'CHECKOUT_ENABLED=false pauses sales');
 const keys={DODO_PAYMENTS_API_KEY:'k',DODO_BUSINESS_ID:'biz_1',DODO_PRODUCT_LATTE_MONTHLY:'pdt_lm',DODO_PRODUCT_LATTE_ANNUAL:'pdt_ly',DODO_PRODUCT_AFFOGATO_MONTHLY:'pdt_am',DODO_PRODUCT_AFFOGATO_ANNUAL:'pdt_ay'};
 assert.ok(dodoConfig(flags({...keys,PAYMENTS_ENABLED:'false'})),'billing upkeep needs only the keys, not the sales switch');
 assert.equal(dodoConfig(flags({...keys,DODO_API_BASE_URL:'http://127.0.0.1:9999'})).base,'http://127.0.0.1:9999');
 for(const u of ['https://evil.test','http://127.0.0.1.evil.test','http://localhost@evil.test'])assert.equal(dodoConfig(flags({...keys,DODO_API_BASE_URL:u})).base,undefined,'only a loopback mock can stand in for Dodo');pass();

 // --- the Dodo mock -----------------------------------------------------------------------------
 const dodo={apiKey:'k',mode:'test_mode',business:'biz_1',products:{'latte:month':'pdt_lm','latte:year':'pdt_ly','affogato:month':'pdt_am','affogato:year':'pdt_ay'}};
 const subs=new Map(),payments=new Map(),sessions=new Map(),calls=[],delays=[];let changeReply=null,n=0;const realFetch=globalThis.fetch;
 globalThis.fetch=async(url,init={})=>{
  const u=new URL(String(url)),method=init.method||'GET';assert.equal(u.hostname,'test.dodopayments.com');calls.push(`${method} ${u.pathname}`);
  if(method==='POST'&&u.pathname==='/checkouts'){const id=`cks_${++n}`;sessions.set(id,{id,payment_id:null,payment_status:null});return Response.json({session_id:id,checkout_url:`https://test.checkout.dodopayments.com/s/${id}`});}
  const change=u.pathname.match(/^\/subscriptions\/(.+)\/change-plan$/);if(change&&method==='POST'){const body=JSON.parse(init.body);calls.push(body);const r=changeReply?.(decodeURIComponent(change[1]),body)??200;return r===200?Response.json({payment_id:null,payment_link:null,client_secret:null,expires_on:null}):new Response('{}',{status:r});}
  const sub=u.pathname.match(/^\/subscriptions\/([^/]+)$/);if(sub){const s=subs.get(decodeURIComponent(sub[1]));const snap=s&&structuredClone(s),d=delays.shift()||0;if(d)await sleep(d);return snap?Response.json(snap):new Response('{}',{status:404});}
  const pay=u.pathname.match(/^\/payments\/(.+)$/);if(pay){const p=payments.get(decodeURIComponent(pay[1]));return p?Response.json(p):new Response('{}',{status:404});}
  const cks=u.pathname.match(/^\/checkouts\/(.+)$/);if(cks){const s=sessions.get(decodeURIComponent(cks[1]));return s?Response.json(s):new Response('{}',{status:404});}
  if(/^\/customers\/[^/]+\/customer-portal\/session$/.test(u.pathname))return Response.json({link:'https://test.customer.dodopayments.com/session/1'});
  return new Response('{}',{status:404});
 };
 const anchor=Date.now()-DAY;
 const remote=(id,account,patch={})=>subs.set(id,{subscription_id:id,status:'active',product_id:'pdt_lm',created_at:iso(anchor),next_billing_date:iso(addMonths(anchor,1)),previous_billing_date:iso(anchor),metadata:{account_id:account},customer:{customer_id:`cus_${id}`},...subs.get(id),...patch});
 const event=(type,data)=>applyEvent(db,dodo,{type,business_id:'biz_1',data});
 const fresh=async email=>{const a=(await signIn(db,{email})).account;return {...a,bonus:await balance(db,a.wallet_id)};};
 try{
  // --- upgrades change the one subscription in place (PAY-4) ------------------------------------
  const ana=await fresh('ana@example.com');remote('sub_a',ana.id);await event('subscription.active',{subscription_id:'sub_a'});
  assert.equal(await balance(db,ana.wallet_id),ana.bonus+tiers.latte.credits);
  changeReply=(id,body)=>{remote(id,null,{product_id:body.product_id});return 200;};calls.length=0;
  const up=await choosePlan(db,dodo,ana,'affogato','month','https://archie.test');
  assert.equal(up.url,undefined,'no second checkout');assert.equal(calls.filter(c=>c==='POST /checkouts').length,0);
  assert.deepEqual(calls.find(c=>typeof c==='object'),{product_id:'pdt_am',quantity:1,proration_billing_mode:'prorated_immediately_keep_cycle',on_payment_failure:'prevent_change'},'prorated, renewal date kept, old plan kept if the charge fails');
  assert.equal(up.changed.tier,'affogato');assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM subscriptions WHERE account_id=?').bind(ana.id).first()).n,1,'still one subscription');
  assert.equal((await planFor(db,ana.wallet_id)).tier,'affogato');assert.equal(await balance(db,ana.wallet_id),ana.bonus+tiers.latte.credits+tiers.affogato.credits,'the upgrade month brings Affogato’s credits');pass();
  // A charge that has not cleared yet: the change is re-read by recovery until it shows, even with no webhook.
  const ben=await fresh('ben@example.com');remote('sub_b',ben.id,{product_id:'pdt_ly',next_billing_date:iso(addMonths(anchor,12))});await event('subscription.active',{subscription_id:'sub_b'});
  changeReply=()=>200;calls.length=0;const pending=await choosePlan(db,dodo,ben,'affogato','month','https://archie.test');
  assert.equal(calls.find(c=>typeof c==='object').proration_billing_mode,'prorated_immediately','annual to monthly cannot keep the cycle');assert.equal(pending.changed.tier,'latte');
  remote('sub_b',null,{product_id:'pdt_am'});assert.equal(await recover(db,dodo,ben.id,{force:true}),1);assert.equal((await planFor(db,ben.wallet_id)).tier,'affogato');
  assert.equal((await db.prepare("SELECT status FROM checkouts WHERE subscription_id='sub_b'").first()).status,'linked');pass();
  await assert.rejects(()=>choosePlan(db,dodo,ben,'latte','month','https://archie.test'),/already have Affogato\. Change plans from Billing/,'no downgrade by a second purchase');
  changeReply=()=>409;
  const cy=await fresh('cy@example.com');remote('sub_cy',cy.id);await event('subscription.active',{subscription_id:'sub_cy'});
  await assert.rejects(()=>choosePlan(db,dodo,cy,'affogato','month','https://archie.test'),e=>e.status===409&&/already being processed/.test(e.message),'Dodo’s pending-change refusal reads as such');
  changeReply=()=>422;await assert.rejects(()=>choosePlan(db,dodo,cy,'affogato','month','https://archie.test'),/Manage it from Billing/);changeReply=null;pass();

  // --- a cancelled or paused plan is not bought twice (PAY-16) -----------------------------------
  remote('sub_cy',null,{status:'cancelled'});await event('subscription.cancelled',{subscription_id:'sub_cy'});
  await assert.rejects(()=>choosePlan(db,dodo,cy,'latte','year','https://archie.test'),/cancelled but stays on/);
  assert.match((await choosePlan(db,dodo,cy,'affogato','month','https://archie.test')).url,/^https:\/\/test\.checkout\./,'moving up from a cancelled plan is a fresh checkout');
  const dee=await fresh('dee@example.com');remote('sub_dee',dee.id,{status:'paused'});await event('subscription.paused',{subscription_id:'sub_dee'});
  await assert.rejects(()=>choosePlan(db,dodo,dee,'latte','month','https://archie.test'),/paused/);pass();

  // --- a failed renewal sends the customer to update their card (PAY-5) -------------------------
  const eli=await fresh('eli@example.com');remote('sub_eli',eli.id,{status:'on_hold'});await event('subscription.on_hold',{subscription_id:'sub_eli'});
  assert.equal((await planFor(db,eli.wallet_id)).tier,'espresso');assert.deepEqual(await billingFor(db,eli.wallet_id),{customer:'cus_sub_eli',issue:'on_hold'},'Billing still opens, and says why');
  assert.match(await portalLink(dodo,(await billingFor(db,eli.wallet_id)).customer,'https://archie.test'),/^https:\/\//);
  for(const t of ['latte','affogato'])await assert.rejects(()=>choosePlan(db,dodo,eli,t,'month','https://archie.test'),/did not go through\. Update your card/);
  assert.deepEqual(await billingFor(db,(await createWallet(db)).id),{customer:'',issue:null});pass();

  // --- a missed webhook is recovered from the checkout (PAY-2) ----------------------------------
  const fay=await fresh('fay@example.com'),{url}=await choosePlan(db,dodo,fay,'latte','month','https://archie.test');
  const session=new URL(url).pathname.split('/').pop(),opened=await db.prepare('SELECT * FROM checkouts WHERE id=?').bind(session).first();
  assert.equal(opened.account_id,fay.id);assert.equal(opened.status,'open');assert.match(url,/^https:\/\/test\.checkout\.dodopayments\.com\//);
  // Fay pays. Dodo did not copy the metadata onto the subscription, and no webhook ever arrives.
  sessions.set(session,{id:session,payment_id:'pay_f1',payment_status:'succeeded'});payments.set('pay_f1',{payment_id:'pay_f1',subscription_id:'sub_f',status:'succeeded',checkout_session_id:session,created_at:iso(anchor)});
  remote('sub_f',null,{metadata:{}});calls.length=0;
  assert.equal(await recover(db,dodo,fay.id),0);assert.equal(calls.length,0,'a just-opened checkout is not polled');
  await assert.rejects(()=>syncSubscription(db,dodo,'sub_f',{account:fay.id}),/not linked/,'a subscription id from the URL alone links nothing');
  assert.equal(await recover(db,dodo,fay.id,{now:Date.now()+25000}),1,'traced: session, then payment, then subscription');
  assert.equal((await planFor(db,fay.wallet_id)).tier,'latte');assert.equal(await balance(db,fay.wallet_id),fay.bonus+tiers.latte.credits,'and this month’s credits follow');
  assert.equal((await db.prepare('SELECT status FROM checkouts WHERE id=?').bind(session).first()).status,'linked');
  calls.length=0;await recover(db,dodo,fay.id,{now:Date.now()+60000});assert.equal(calls.length,0,'nothing left to recover, nothing called');
  assert.equal(await balance(db,fay.wallet_id),fay.bonus+tiers.latte.credits,'granted once');pass();
  // Someone else's subscription id changes nothing.
  const gus=await fresh('gus@example.com');await assert.rejects(()=>syncSubscription(db,dodo,'sub_f',{account:gus.id}),e=>e.status===404);
  assert.equal((await db.prepare("SELECT account_id FROM subscriptions WHERE id='sub_f'").first()).account_id,fay.id);
  remote('sub_g',fay.id);await assert.rejects(()=>syncSubscription(db,dodo,'sub_g',{account:gus.id,trusted:true}),e=>e.status===404,'metadata naming another account beats a trace');
  assert.equal(await db.prepare("SELECT 1 FROM subscriptions WHERE id='sub_g'").first(),null);pass();
  // The webhook path links the same way: the first payment names the checkout it came from.
  const hal=await fresh('hal@example.com'),hs=new URL((await choosePlan(db,dodo,hal,'affogato','year','https://archie.test')).url).pathname.split('/').pop();
  remote('sub_h',null,{product_id:'pdt_ay',metadata:{},next_billing_date:iso(addMonths(anchor,12))});payments.set('pay_h1',{payment_id:'pay_h1',subscription_id:'sub_h',checkout_session_id:hs});
  await assert.rejects(()=>event('subscription.active',{subscription_id:'sub_h'}),/not linked/);
  await event('payment.succeeded',{payment_id:'pay_h1',subscription_id:'sub_h'});assert.equal((await planFor(db,hal.wallet_id)).tier,'affogato');pass();
  // A renewal whose webhook was missed is re-read once it is due, at most every ten minutes.
  const due=addMonths(anchor,1)+3600000;calls.length=0;
  assert.equal(await recover(db,dodo,fay.id,{now:due}),1);assert.deepEqual(calls,['GET /subscriptions/sub_f']);await topUp(db,fay.wallet_id,due);
  assert.equal(await db.prepare("SELECT 1 FROM grants WHERE payment_id='sub:sub_f:1:latte'").first(),null,'not renewed yet: no new month');
  calls.length=0;await recover(db,dodo,fay.id,{now:due+60000});assert.equal(calls.length,0,'throttled');
  remote('sub_f',null,{next_billing_date:iso(addMonths(anchor,2))});await recover(db,dodo,fay.id,{now:due+700000});await topUp(db,fay.wallet_id,due+700000);
  assert.ok(await db.prepare("SELECT 1 FROM grants WHERE payment_id='sub:sub_f:1:latte'").first(),'renewed: the month is granted');
  // An abandoned checkout is checked less often as it ages.
  await db.prepare("INSERT INTO checkouts(id,account_id,tier,interval,status,checked_at,created_at) VALUES('cks_old',?,'latte','month','open',?,?)").bind(gus.id,Date.now()-1800000,Date.now()-36000000).run();
  sessions.set('cks_old',{id:'cks_old',payment_id:null,payment_status:null});
  calls.length=0;await recover(db,dodo,gus.id);assert.equal(calls.length,0,'ten hours old, checked half an hour ago: not yet');
  await recover(db,dodo,gus.id,{now:Date.now()+2400000});assert.deepEqual(calls,['GET /checkouts/cks_old'],'then once');
  assert.equal((await db.prepare("SELECT status FROM checkouts WHERE id='cks_old'").first()).status,'open','and still open');pass();

  // --- no credits for a renewal that has not been paid (PAY-9) ----------------------------------
  const ivy=await fresh('ivy@example.com');remote('sub_ivy',ivy.id,{product_id:'pdt_ay',next_billing_date:iso(addMonths(anchor,12))});await event('subscription.active',{subscription_id:'sub_ivy'});
  for(const m of [0,6,11])await topUp(db,ivy.wallet_id,addMonths(anchor,m)+DAY);
  const graceAt=addMonths(anchor,12)+3600000;await topUp(db,ivy.wallet_id,graceAt);
  assert.equal((await planFor(db,ivy.wallet_id,graceAt)).tier,'affogato','the grace keeps the plan');
  assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM grants WHERE payment_id LIKE 'sub:sub_ivy:%'").first()).n,3,'month 13 waits for the renewal');pass();

  // --- refunds and disputes never lock anyone out (PAY-6, SEC-6) --------------------------------
  const jo=await fresh('jo@example.com'),js=await createSession(db,jo.wallet_id);remote('sub_jo',jo.id);await event('subscription.active',{subscription_id:'sub_jo'});
  assert.equal(await balance(db,jo.wallet_id),jo.bonus+tiers.latte.credits);
  for(let i=0;i<3;i++)await finish(db,await reserve(db,jo.wallet_id,crypto.randomUUID(),3),true);// Drawn from the month's grant, which lapses before the bonus.
  const spent=await balance(db,jo.wallet_id);
  payments.set('pay_j1',{payment_id:'pay_j1',subscription_id:'sub_jo',refund_status:'partial',created_at:iso(anchor)});
  assert.deepEqual(await event('refund.succeeded',{payment_id:'pay_j1'}),{refunded:'partial',revoked:false});
  assert.equal((await planFor(db,jo.wallet_id)).tier,'latte','a partial refund is goodwill');assert.equal(await balance(db,jo.wallet_id),spent);
  payments.set('pay_j1',{...payments.get('pay_j1'),refund_status:'full'});
  assert.deepEqual(await event('refund.succeeded',{payment_id:'pay_j1'}),{refunded:'full',revoked:true});
  const jw=await walletFor(db,cookieFor(js));assert.equal(jw.blocked,0,'a refund holds nothing');
  assert.equal((await planFor(db,jo.wallet_id)).tier,'espresso','the refunded month is not paid for');
  const kept=await db.prepare("SELECT credits FROM grants WHERE payment_id='sub:sub_jo:0:latte'").first(),used=(await db.prepare("SELECT COUNT(*) AS n FROM jobs WHERE grant_id='sub:sub_jo:0:latte' AND status='complete'").first()).n;
  assert.equal(kept.credits,used,'only unspent credits are taken back; used ones stay used');assert.equal(await balance(db,jo.wallet_id),spent-(tiers.latte.credits-used));
  assert.match(await portalLink(dodo,(await billingFor(db,jo.wallet_id)).customer,'https://archie.test'),/^https:/,'Billing stays reachable');
  // Billed again next month: the plan comes back for the period that was paid.
  remote('sub_jo',null,{next_billing_date:iso(addMonths(anchor,2))});await event('payment.succeeded',{payment_id:'pay_j2',subscription_id:'sub_jo'});
  const next=addMonths(anchor,1)+DAY;assert.equal((await planFor(db,jo.wallet_id,next)).tier,'latte');await topUp(db,jo.wallet_id,next);
  assert.equal((await db.prepare("SELECT credits FROM grants WHERE payment_id='sub:sub_jo:1:latte'").first()).credits,tiers.latte.credits);
  // Refunding an older month changes nothing about the current one.
  payments.set('pay_j0',{payment_id:'pay_j0',subscription_id:'sub_jo',refund_status:'full',created_at:iso(anchor-40*DAY)});
  assert.equal((await event('refund.succeeded',{payment_id:'pay_j0'})).revoked,false);pass();
  // A dispute holds spending while open, and lifts when it ends; a second open dispute keeps the hold.
  payments.set('pay_k1',{payment_id:'pay_k1',subscription_id:'sub_a'});payments.set('pay_k2',{payment_id:'pay_k2',subscription_id:'sub_a'});
  const as=await createSession(db,ana.wallet_id);
  assert.deepEqual(await event('dispute.opened',{payment_id:'pay_k1'}),{held:true});await event('dispute.opened',{payment_id:'pay_k2'});
  await assert.rejects(()=>walletFor(db,cookieFor(as)),e=>e.status===403,'spending pages refuse a held wallet');
  assert.equal((await walletFor(db,cookieFor(as),true)).blocked,1,'the account and Billing pages still load');
  await assert.rejects(()=>reserve(db,ana.wallet_id,crypto.randomUUID(),5),'a held wallet cannot spend');
  assert.equal((await db.prepare("SELECT wallet_id FROM payment_holds WHERE payment_id='pay_k1'").first()).wallet_id,ana.wallet_id);
  assert.deepEqual(await event('dispute.won',{payment_id:'pay_k1'}),{released:true});assert.equal((await walletFor(db,cookieFor(as),true)).blocked,1,'one dispute is still open');
  await event('dispute.challenged',{payment_id:'pay_k2'});await event('dispute.cancelled',{payment_id:'pay_k2'});
  assert.equal((await walletFor(db,cookieFor(as))).blocked,0,'every dispute closed: the hold lifts');assert.equal((await planFor(db,ana.wallet_id)).tier,'affogato','and nothing was taken');
  await finish(db,await reserve(db,ana.wallet_id,crypto.randomUUID(),5),true);pass();
  // A lost dispute is a chargeback: the hold lifts, and it ends that month like a full refund.
  payments.set('pay_k3',{payment_id:'pay_k3',subscription_id:'sub_a',created_at:iso(anchor)});await event('dispute.opened',{payment_id:'pay_k3'});
  assert.deepEqual(await event('dispute.lost',{payment_id:'pay_k3'}),{released:true,revoked:true});
  assert.equal((await walletFor(db,cookieFor(as))).blocked,0);assert.equal((await planFor(db,ana.wallet_id)).tier,'espresso');pass();
  await assert.rejects(()=>event('refund.succeeded',{payment_id:'pay_missing'}),e=>e.status===502,'an unreadable payment is retried by Dodo, not guessed');

  // --- out-of-order re-reads never roll state back (PAY-15) -------------------------------------
  const lu=await fresh('lu@example.com');remote('sub_lu',lu.id);await event('subscription.active',{subscription_id:'sub_lu'});
  delays.push(150);const slow=syncSubscription(db,dodo,'sub_lu');await sleep(10);// Reads "active", then stalls.
  remote('sub_lu',null,{status:'cancelled',next_billing_date:iso(Date.now()-DAY)});await syncSubscription(db,dodo,'sub_lu');await slow;
  assert.equal((await db.prepare("SELECT status FROM subscriptions WHERE id='sub_lu'").first()).status,'cancelled','the older read finished last and was ignored');
  remote('sub_lu',null,{status:'on_hold'});await syncSubscription(db,dodo,'sub_lu');
  delays.push(150);const stale=syncSubscription(db,dodo,'sub_lu');await sleep(10);remote('sub_lu',null,{status:'active',next_billing_date:iso(addMonths(anchor,1))});
  await event('subscription.active',{subscription_id:'sub_lu'});await stale;
  assert.equal((await planFor(db,lu.wallet_id)).tier,'latte','a reactivated payer is not left on hold by a stale read');pass();

  // --- structured logs: one line per decision, identifiers only (PAY-17) ------------------------
  const refund=logs.find(l=>l.event==='dodo_refund'&&l.refund==='full');assert.deepEqual(Object.keys(refund).sort(),['event','payment','refund','revoked']);
  assert.ok(logs.some(l=>l.event==='dodo_hold')&&logs.some(l=>l.event==='dodo_release')&&logs.some(l=>l.event==='dodo_plan_change')&&logs.some(l=>l.event==='dodo_recovered'));
  assert.ok(!JSON.stringify(logs).includes('@example.com'),'no emails in logs');pass();
 }finally{globalThis.fetch=realFetch;}

 // --- the queries every page view runs read only what they need (OPS-7) ------------------------
 const plan=async sql=>(await db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all()).results.map(r=>r.detail).join(' | ');
 assert.match(await plan("SELECT COUNT(*) FROM grants WHERE source='bonus'"),/USING COVERING INDEX grants_source/);
 assert.match(await plan("UPDATE jobs SET status='failed' WHERE status='reserved' AND created_at<1"),/USING INDEX jobs_reserved/);
 assert.match(await plan("SELECT id FROM checkouts WHERE account_id='a' AND status='open' AND created_at>1 ORDER BY created_at DESC LIMIT 3"),/USING INDEX checkouts_account/);
 assert.match(await plan("SELECT id FROM subscriptions WHERE account_id='a' AND status IN ('active','past_due') AND paid_until<2 AND paid_until>1 LIMIT 3"),/USING INDEX subscriptions_account/);
 const w=await createWallet(db),before=(await launchStatus(db)).claimed;
 await db.prepare("INSERT INTO grants(payment_id,order_id,wallet_id,credits,expires,source,created_at) VALUES('bonus:extra',NULL,?,2,253402300799000,'bonus',?)").bind(w.id,Date.now()).run();
 assert.equal((await launchStatus(db,60000)).claimed,before,'a page view reuses the count for a minute');
 assert.equal((await launchStatus(db)).claimed,before+1,'the default always counts');pass();
 console.log=realLog;
 console.log(`PASS: ${checks} payment scenarios (sales switch, upgrades in place, no double purchase, failed renewals, missed-webhook recovery, linking by checkout, due renewals, unpaid renewals, refunds, disputes, out-of-order reads, logs, indexes). No network.`);
}finally{console.log=realLog;await mf.dispose();}
