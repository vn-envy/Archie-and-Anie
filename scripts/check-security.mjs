import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Miniflare} from 'miniflare';
import {createWallet,restoreWallet,walletFor,walletCookie,balance,reserve,finish} from '../lib/commerce/ledger.ts';
import {applyPayment} from '../lib/commerce/payments.ts';
import {sameOrigin,boundedText,verifyWebhook} from '../lib/security/http.ts';
import {rateLimit} from '../lib/security/limits.ts';
const mf=new Miniflare({modules:true,script:'export default {fetch(){return new Response("test")}}',d1Databases:{DB:'security-tests'}});
let checks=0;const pass=()=>checks++;
try{
 const db=await mf.getD1Database('DB');
 for(const sql of (await readFile('drizzle/0000_lush_mentor.sql','utf8')).split('--> statement-breakpoint').filter(s=>s.trim()))await db.prepare(sql).run();
 const w=await createWallet(db),req=new Request('https://archie.test/api/wallet',{headers:{cookie:walletCookie(new Request('https://archie.test'),w.session)}});
 assert.equal((await walletFor(db,req)).id,w.id);assert.match(walletCookie(req,w.session),/HttpOnly; SameSite=Strict.*Secure/);pass();
 await assert.rejects(()=>walletFor(db,new Request(req.url,{headers:{cookie:'__Host-aa-wallet='+ 'f'.repeat(64)}})));pass();
 assert.equal(await balance(db,w.id),0);await assert.rejects(()=>reserve(db,w.id,crypto.randomUUID()));pass();
 async function order(id,credits=20,cents=999,wallet=w.id){await db.prepare('INSERT INTO orders(id,wallet_id,product_id,cents,credits,created_at) VALUES(?,?,?,?,?,?)').bind(id,wallet,'pdt_builder',cents,credits,Date.now()).run();}
 function event(id='pay_1',orderId='order_1'){return {type:'payment.succeeded',business_id:'biz_1',data:{business_id:'biz_1',payment_id:id,status:'succeeded',currency:'USD',total_amount:1099,tax:100,metadata:{order_id:orderId},product_cart:[{product_id:'pdt_builder',quantity:1}]}};}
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
 const second=await createWallet(db);await order('order_2',20,999,second.id);await applyPayment(db,{business_id:'biz_1',type:'dispute.opened',data:{payment_id:'pay_2'}},'biz_1');await applyPayment(db,event('pay_2','order_2'),'biz_1');await assert.rejects(()=>reserve(db,second.id,crypto.randomUUID()));pass();
 await rateLimit(db,'test-ip',2,600);await rateLimit(db,'test-ip',2,600);await assert.rejects(()=>rateLimit(db,'test-ip',2,600));pass();
 const origin='https://archie.test';sameOrigin(new Request(origin,{headers:{origin,'content-type':'application/json'}}),origin);for(const originValue of ['', 'https://evil.test'])assert.throws(()=>sameOrigin(new Request(origin,{headers:{origin:originValue,'content-type':'application/json'}}),origin));pass();
 await assert.rejects(()=>boundedText(new Response(new ReadableStream({start(c){c.enqueue(new Uint8Array(100));c.enqueue(new Uint8Array(100));c.close();}})),150));pass();
 const secret=crypto.getRandomValues(new Uint8Array(32)),base64=Buffer.from(secret).toString('base64'),raw=JSON.stringify(paid),timestamp=String(Math.floor(Date.now()/1000)),id='evt_test';const key=await crypto.subtle.importKey('raw',secret,{name:'HMAC',hash:'SHA-256'},false,['sign']);const signature=Buffer.from(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(`${id}.${timestamp}.${raw}`))).toString('base64');const headers=new Headers({'webhook-id':id,'webhook-timestamp':timestamp,'webhook-signature':`v1,${signature}`});await verifyWebhook(raw,headers,'whsec_'+base64);await assert.rejects(()=>verifyWebhook(raw+' ',headers,'whsec_'+base64));await assert.rejects(()=>verifyWebhook(raw,headers,'whsec_'+base64,Date.now()+360000));pass();
 const scarce=await createWallet(db);await order('order_scarce',1,999,scarce.id);await applyPayment(db,event('pay_scarce','order_scarce'),'biz_1');const competitors=await Promise.allSettled(Array.from({length:8},()=>reserve(db,scarce.id,crypto.randomUUID())));assert.equal(competitors.filter(x=>x.status==='fulfilled').length,1);await finish(db,competitors.find(x=>x.status==='fulfilled').value,true);assert.equal(await balance(db,scarce.id),0);await assert.rejects(()=>reserve(db,scarce.id,crypto.randomUUID()));pass();
 const forever=await createWallet(db);await order('order_forever',100,999,forever.id);await applyPayment(db,event('pay_forever','order_forever'),'biz_1');await db.prepare('UPDATE grants SET created_at=0 WHERE wallet_id=?').bind(forever.id).run();assert.equal(await balance(db,forever.id),100);pass();
 const pending=await reserve(db,forever.id,crypto.randomUUID());await db.batch(Array.from({length:999},(_,i)=>db.prepare("INSERT INTO jobs(id,wallet_id,request_id,status,created_at) VALUES(?,?,?,'failed',?)").bind('cap-'+i,forever.id,'cap-'+i,Date.now())));await finish(db,pending,false);await assert.rejects(()=>reserve(db,forever.id,crypto.randomUUID()));pass();
 const columns=await db.prepare("SELECT name FROM pragma_table_info('jobs')").all();assert.deepEqual(columns.results.map(c=>c.name),['id','wallet_id','request_id','status','created_at']);pass();
 console.log(`PASS: ${checks} security scenarios (D1 atomic credit claims, replay, payment mismatch, recovery rotation, holds, leases, rates, CSRF, bounded streams, webhook HMAC). No external payments or AI calls.`);
}finally{await mf.dispose();}
