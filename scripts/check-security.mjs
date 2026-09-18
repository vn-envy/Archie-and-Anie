import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Miniflare} from 'miniflare';
import {createWallet,restoreWallet,walletFor,walletCookie,balance,creditSummary,launchStatus,wasFree,reserve,finish,saveResult,replayResult} from '../lib/commerce/ledger.ts';
import {launch} from '../lib/commerce/offer.ts';
import {applyPayment} from '../lib/commerce/payments.ts';
import {sameOrigin,boundedText,verifyWebhook} from '../lib/security/http.ts';
import {rateLimit} from '../lib/security/limits.ts';
const mf=new Miniflare({modules:true,script:'export default {fetch(){return new Response("test")}}',d1Databases:{DB:'security-tests'}});
let checks=0;const pass=()=>checks++;
try{
 const db=await mf.getD1Database('DB');
 const journal=JSON.parse(await readFile('drizzle/meta/_journal.json','utf8'));
 for(const entry of journal.entries)for(const sql of (await readFile(`drizzle/${entry.tag}.sql`,'utf8')).split('--> statement-breakpoint').filter(s=>s.trim()))await db.prepare(sql).run();
 const useFree=async id=>{const j=await reserve(db,id,crypto.randomUUID());await finish(db,j,true);return j;};
 const w=await createWallet(db),req=new Request('https://archie.test/api/wallet',{headers:{cookie:walletCookie(new Request('https://archie.test'),w.session)}});
 assert.equal((await walletFor(db,req)).id,w.id);assert.match(walletCookie(req,w.session),/HttpOnly; SameSite=Strict.*Secure/);pass();
 await assert.rejects(()=>walletFor(db,new Request(req.url,{headers:{cookie:'__Host-aa-wallet='+ 'f'.repeat(64)}})));pass();
 assert.equal(await balance(db,w.id),0);
 // The launch run is free and comes before any pack, so it is spent first in these fixtures.
 assert.equal(await wasFree(db,await useFree(w.id)),true);
 await assert.rejects(()=>reserve(db,w.id,crypto.randomUUID()));pass();
 async function order(id,credits=20,cents=999,wallet=w.id,days=120){await db.prepare('INSERT INTO orders(id,wallet_id,product_id,cents,credits,expiry_days,created_at) VALUES(?,?,?,?,?,?,?)').bind(id,wallet,'pdt_builder',cents,credits,days,Date.now()).run();}
 function event(id='pay_1',orderId='order_1',cents=999){return {type:'payment.succeeded',business_id:'biz_1',data:{business_id:'biz_1',payment_id:id,status:'succeeded',currency:'USD',total_amount:cents+100,tax:100,metadata:{order_id:orderId},product_cart:[{product_id:'pdt_builder',quantity:1}]}};}
 await order('order_1');const paid=event();await applyPayment(db,paid,'biz_1');await applyPayment(db,paid,'biz_1');assert.equal(await balance(db,w.id),20);pass();
 for(const patch of [{currency:'EUR'},{total_amount:199},{status:'processing'},{product_cart:[{product_id:'pdt_other',quantity:1}]},{product_cart:[{product_id:'pdt_builder',quantity:2}]},{metadata:{order_id:'fake'}}])await assert.rejects(()=>applyPayment(db,{...paid,data:{...paid.data,...patch}},'biz_1'));pass();
 await assert.rejects(()=>applyPayment(db,{...paid,business_id:'imposter'},'biz_1'));pass();
 const requestId=crypto.randomUUID();const attempts=await Promise.allSettled(Array.from({length:8},()=>reserve(db,w.id,requestId)));assert.equal(attempts.filter(r=>r.status==='fulfilled').length,1);const job=attempts.find(r=>r.status==='fulfilled').value;assert.equal(await balance(db,w.id),19);pass();
 await assert.rejects(()=>reserve(db,w.id,crypto.randomUUID()));pass();
 await finish(db,job,false);assert.equal(await balance(db,w.id),20);await assert.rejects(()=>reserve(db,w.id,requestId));pass();
 const completed=await reserve(db,w.id,crypto.randomUUID());await finish(db,completed,true);assert.equal(await balance(db,w.id),19);assert.equal(await finish(db,completed,false),null);pass();
 const abandoned=await reserve(db,w.id,crypto.randomUUID());await db.prepare('UPDATE jobs SET created_at=? WHERE id=?').bind(Date.now()-310000,abandoned).run();assert.equal(await balance(db,w.id),19);assert.equal(await finish(db,abandoned,true),null);pass();
 const restored=await restoreWallet(db,w.recovery);assert.equal(restored.id,w.id);await assert.rejects(()=>walletFor(db,req));await assert.rejects(()=>restoreWallet(db,w.recovery));assert.equal(await balance(db,w.id),19);pass();
 await applyPayment(db,{business_id:'biz_1',type:'refund.succeeded',data:{payment_id:'pay_1'}},'biz_1');await assert.rejects(()=>reserve(db,w.id,crypto.randomUUID()));pass();
 const second=await createWallet(db);await useFree(second.id);await order('order_2',20,999,second.id);await applyPayment(db,{business_id:'biz_1',type:'dispute.opened',data:{payment_id:'pay_2'}},'biz_1');await applyPayment(db,event('pay_2','order_2'),'biz_1');await assert.rejects(()=>reserve(db,second.id,crypto.randomUUID()));pass();
 await rateLimit(db,'test-ip',2,600);await rateLimit(db,'test-ip',2,600);await assert.rejects(()=>rateLimit(db,'test-ip',2,600));pass();
 const origin='https://archie.test';sameOrigin(new Request(origin,{headers:{origin,'content-type':'application/json'}}),origin);for(const originValue of ['', 'https://evil.test'])assert.throws(()=>sameOrigin(new Request(origin,{headers:{origin:originValue,'content-type':'application/json'}}),origin));pass();
 await assert.rejects(()=>boundedText(new Response(new ReadableStream({start(c){c.enqueue(new Uint8Array(100));c.enqueue(new Uint8Array(100));c.close();}})),150));pass();
 const secret=crypto.getRandomValues(new Uint8Array(32)),base64=Buffer.from(secret).toString('base64'),raw=JSON.stringify(paid),timestamp=String(Math.floor(Date.now()/1000)),id='evt_test';const key=await crypto.subtle.importKey('raw',secret,{name:'HMAC',hash:'SHA-256'},false,['sign']);const signature=Buffer.from(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(`${id}.${timestamp}.${raw}`))).toString('base64');const headers=new Headers({'webhook-id':id,'webhook-timestamp':timestamp,'webhook-signature':`v1,${signature}`});await verifyWebhook(raw,headers,'whsec_'+base64);await assert.rejects(()=>verifyWebhook(raw+' ',headers,'whsec_'+base64));await assert.rejects(()=>verifyWebhook(raw,headers,'whsec_'+base64,Date.now()+360000));pass();
 const scarce=await createWallet(db);await useFree(scarce.id);await order('order_scarce',1,999,scarce.id);await applyPayment(db,event('pay_scarce','order_scarce'),'biz_1');const competitors=await Promise.allSettled(Array.from({length:8},()=>reserve(db,scarce.id,crypto.randomUUID())));assert.equal(competitors.filter(x=>x.status==='fulfilled').length,1);await finish(db,competitors.find(x=>x.status==='fulfilled').value,true);assert.equal(await balance(db,scarce.id),0);await assert.rejects(()=>reserve(db,scarce.id,crypto.randomUUID()));pass();
 const forever=await createWallet(db);await useFree(forever.id);await order('order_forever',100,999,forever.id);await applyPayment(db,event('pay_forever','order_forever'),'biz_1');await db.prepare('UPDATE grants SET created_at=0 WHERE wallet_id=?').bind(forever.id).run();assert.equal(await balance(db,forever.id),100);pass();
 const pending=await reserve(db,forever.id,crypto.randomUUID());await db.batch(Array.from({length:999},(_,i)=>db.prepare("INSERT INTO jobs(id,wallet_id,request_id,status,created_at) VALUES(?,?,?,'failed',?)").bind('cap-'+i,forever.id,'cap-'+i,Date.now())));await finish(db,pending,false);await assert.rejects(()=>reserve(db,forever.id,crypto.randomUUID()));pass();
 const columns=await db.prepare("SELECT name FROM pragma_table_info('jobs')").all();assert.deepEqual(columns.results.map(c=>c.name),['id','wallet_id','request_id','status','created_at','grant_id']);pass();
 // Short-lived replay: a dropped connection after a successful generation must not cost the credit.
 // The global-cap scenario above left 1,000 jobs inside the 24h window; clear them so reserve can run.
 await db.prepare("DELETE FROM jobs WHERE id LIKE 'cap-%'").run();
 // --- launch offer ---------------------------------------------------------------------------
 // One free run per wallet, drawn from no pack, and the pool is finite.
 const guest=await createWallet(db);
 const before=await launchStatus(db,guest.id);
 assert.equal(before.free,1,'a new wallet has its launch run');
 const firstRun=await reserve(db,guest.id,crypto.randomUUID());
 assert.equal(await wasFree(db,firstRun),true,'it must not be drawn from a pack');
 await finish(db,firstRun,true);
 assert.equal((await launchStatus(db,guest.id)).free,0,'and only one');
 assert.equal(await balance(db,guest.id),0,'a free run is not a credit balance');
 await assert.rejects(()=>reserve(db,guest.id,crypto.randomUUID()));pass();

 // A run that failed did not use the offer up.
 const retry=await createWallet(db);
 const flop=await reserve(db,retry.id,crypto.randomUUID());await finish(db,flop,false);
 assert.equal((await launchStatus(db,retry.id)).free,1,'a failed run gives the offer back');
 const second2=await reserve(db,retry.id,crypto.randomUUID());await finish(db,second2,true);
 assert.equal((await launchStatus(db,retry.id)).free,0);pass();

 // Concurrency: eight simultaneous first runs from one wallet still yield exactly one.
 const eager=await createWallet(db);
 const rush=await Promise.allSettled(Array.from({length:8},()=>reserve(db,eager.id,crypto.randomUUID())));
 assert.equal(rush.filter(r=>r.status==='fulfilled').length,1,'the per-wallet limit is not racy');
 await finish(db,rush.find(r=>r.status==='fulfilled').value,true);pass();

 // The pool is finite: with it full, a fresh wallet gets nothing free, and a paid pack still works.
 const claimed=(await launchStatus(db,guest.id)).claimed;
 await db.batch(Array.from({length:launch.total-claimed},(_,i)=>
  db.prepare("INSERT INTO jobs(id,wallet_id,grant_id,request_id,status,created_at) VALUES(?,?,NULL,?,'complete',?)")
   .bind('pool-'+i,guest.id,'pool-'+i,Date.now()-90000000)));
 const late=await createWallet(db);
 const status=await launchStatus(db,late.id);
 assert.equal(status.remaining,0,'the pool is spent');
 assert.equal(status.free,0,'so a late arrival gets no free run');
 await assert.rejects(()=>reserve(db,late.id,crypto.randomUUID()));
 await order('order_late_guest',5,399,late.id,60);
 await applyPayment(db,event('pay_late_guest','order_late_guest',399),'biz_1');
 const fromPack=await reserve(db,late.id,crypto.randomUUID());
 assert.equal(await wasFree(db,fromPack),false,'a pack still works once the offer is gone');
 await finish(db,fromPack,true);assert.equal(await balance(db,late.id),4);pass();
 await db.prepare("DELETE FROM jobs WHERE id LIKE 'pool-%'").run();

 // --- credit expiry -------------------------------------------------------------------------
 // A pack is bought for a fixed number of days, and the term is frozen onto the order, so
 // changing the plan table later cannot move credits already sold.
 const lapse=await createWallet(db);await useFree(lapse.id);await order('order_lapse',5,399,lapse.id,60);
 await applyPayment(db,event('pay_lapse','order_lapse',399),'biz_1');
 const lapseGrant=await db.prepare('SELECT expires,created_at FROM grants WHERE payment_id=?').bind('pay_lapse').first();
 assert.equal(lapseGrant.expires-lapseGrant.created_at,60*86400000,'the grant must expire exactly 60 days after it was made');
 assert.equal(await balance(db,lapse.id),5);
 const summary=await creditSummary(db,lapse.id);
 assert.equal(summary.balance,5);assert.equal(summary.expires,lapseGrant.expires,'the wallet must be able to name the date');pass();

 // Past its day the pack is gone, and so is the ability to spend it.
 const spent=await reserve(db,lapse.id,crypto.randomUUID());await finish(db,spent,true);
 assert.equal(await balance(db,lapse.id),4);
 await db.prepare('UPDATE grants SET expires=? WHERE payment_id=?').bind(Date.now()-1000,'pay_lapse').run();
 assert.equal(await balance(db,lapse.id),0,'an expired pack leaves nothing behind');
 assert.equal((await creditSummary(db,lapse.id)).expires,null);
 await assert.rejects(()=>reserve(db,lapse.id,crypto.randomUUID()));pass();

 // The trap this design exists to avoid: the four generations already drawn from the dead pack
 // must not be charged again to a pack bought afterwards.
 await order('order_fresh',5,399,lapse.id,60);await applyPayment(db,event('pay_fresh','order_fresh',399),'biz_1');
 assert.equal(await balance(db,lapse.id),5,'a new pack arrives whole, however much the expired one had spent');pass();

 // With two live packs, spend comes out of the one expiring soonest.
 const two=await createWallet(db);await useFree(two.id);
 await order('order_soon',5,399,two.id,60);await applyPayment(db,event('pay_soon','order_soon',399),'biz_1');
 await order('order_late',25,999,two.id,180);await applyPayment(db,event('pay_late','order_late',999),'biz_1');
 assert.equal(await balance(db,two.id),30);
 const drawn=await reserve(db,two.id,crypto.randomUUID());await finish(db,drawn,true);
 assert.equal((await db.prepare('SELECT grant_id FROM jobs WHERE id=?').bind(drawn).first()).grant_id,'pay_soon','spend must come from the pack that lapses first');
 assert.equal(await balance(db,two.id),29);
 // When the near pack lapses, only its four unspent credits go.
 await db.prepare('UPDATE grants SET expires=? WHERE payment_id=?').bind(Date.now()-1000,'pay_soon').run();
 assert.equal(await balance(db,two.id),25,'the surviving pack keeps every one of its credits');pass();

 // A released credit returns to its own pack, not to the wallet at large.
 const released=await reserve(db,two.id,crypto.randomUUID());
 assert.equal((await db.prepare('SELECT grant_id FROM jobs WHERE id=?').bind(released).first()).grant_id,'pay_late');
 await finish(db,released,false);assert.equal(await balance(db,two.id),25);pass();

 // A purchase with no agreed term is a broken order, not a pack that never dies.
 await db.prepare('INSERT INTO orders(id,wallet_id,product_id,cents,credits,expiry_days,created_at) VALUES(?,?,?,?,?,?,?)').bind('order_termless',two.id,'pdt_builder',999,20,0,Date.now()).run();
 await assert.rejects(()=>applyPayment(db,event('pay_termless','order_termless'),'biz_1'),/credit term/);
 assert.equal(await balance(db,two.id),25);pass();

 const rw=await createWallet(db);await useFree(rw.id);await order('order_replay',1,999,rw.id);await applyPayment(db,event('pay_replay','order_replay'),'biz_1');
 const rid=crypto.randomUUID(),rjob=await reserve(db,rw.id,rid);await finish(db,rjob,true);
 await saveResult(db,rjob,rw.id,rid,JSON.stringify({architecture:{title:'Kept'},usage:{costUsd:0.007}}));
 assert.equal((await replayResult(db,rw.id,rid)).architecture.title,'Kept');pass();
 assert.equal(await replayResult(db,rw.id,crypto.randomUUID()),null);pass();
 const stranger=await createWallet(db);assert.equal(await replayResult(db,stranger.id,rid),null);pass();
 await db.prepare('UPDATE job_results SET expires=? WHERE job_id=?').bind(Date.now()-1,rjob).run();
 assert.equal(await replayResult(db,rw.id,rid),null);pass();
 await saveResult(db,rjob,rw.id,rid,JSON.stringify({architecture:{title:'Fresh'}}));
 assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM job_results WHERE expires<?').bind(Date.now()).first()).n,0);pass();
 assert.equal(await replayResult(db,rw.id,'not-a-uuid'),null);pass();
 console.log(`PASS: ${checks} security scenarios (D1 atomic credit claims, launch pool, per-pack credit expiry, replay, payment mismatch, recovery rotation, holds, leases, rates, CSRF, bounded streams, webhook HMAC). No external payments or AI calls.`);
}finally{await mf.dispose();}
