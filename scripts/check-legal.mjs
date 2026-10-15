import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Miniflare} from 'miniflare';
import {walletFor,walletCookie,cookieName,createSession,balance,reserve,finish,planFor,addMonths,SESSION_MS,RESULT_TTL_MS} from '../lib/commerce/ledger.ts';
import {signIn} from '../lib/commerce/accounts.ts';
import {STATE_COOKIE} from '../lib/commerce/auth-http.ts';
import {applyEvent} from '../lib/commerce/subscriptions.ts';
import {tiers} from '../lib/commerce/offer.ts';

/** What /privacy and /refund promise, checked against the code that keeps the promise. The refund and dispute
 *  promises run the real webhook handling on a Miniflare D1 with every migration, Dodo mocked. They hold from
 *  wip/p0-billing on; on develop's billing code a refund locks the whole account, so this check fails there,
 *  which keeps the policy from being published before the code that honours it. Run: node scripts/check-legal.mjs */
let checks=0;const pass=()=>checks++;
const DAY=86400000,iso=t=>new Date(t).toISOString(),https=new Request('https://archieanie.app/');
const policy=(page,promise)=>`${page} promises: ${promise}`;

// --- /privacy: cookies and how long things last ------------------------------------------------
assert.equal(cookieName(https),'__Host-aa-wallet');assert.equal(STATE_COOKIE(https),'__Host-aa-oauth');
assert.match(walletCookie(https,'x'),/HttpOnly.*Max-Age=2592000.*Secure/,policy('/privacy','the wallet cookie is HttpOnly and Secure and lasts 30 days'));
assert.equal(SESSION_MS,30*DAY,policy('/privacy','signed-in sessions last 30 days'));assert.equal(RESULT_TTL_MS,DAY,policy('/privacy','AI results are kept for 24 hours'));
assert.match(await readFile('app/api/auth/email/route.ts','utf8'),/issueToken\(db,'email',email,900000\)/,policy('/privacy','an email sign-in code is valid for 15 minutes'));pass();

// --- /refund: what a refund or a dispute changes ----------------------------------------------
const mf=new Miniflare({modules:true,script:'export default {fetch(){return new Response("test")}}',d1Databases:{DB:'legal-tests'}});
const subs=new Map(),payments=new Map(),realFetch=globalThis.fetch,realLog=console.log;
globalThis.fetch=async url=>{const u=new URL(String(url)),sub=u.pathname.match(/^\/subscriptions\/(.+)$/),pay=u.pathname.match(/^\/payments\/(.+)$/);
 const found=sub?subs.get(decodeURIComponent(sub[1])):pay?payments.get(decodeURIComponent(pay[1])):null;return found?Response.json(found):new Response('{}',{status:404});};
console.log=(...a)=>{if(!(typeof a[0]==='string'&&a[0].startsWith('{"event"')))realLog(...a);};
try{
 const db=await mf.getD1Database('DB'),journal=JSON.parse(await readFile('drizzle/meta/_journal.json','utf8'));
 for(const entry of journal.entries)for(const sql of (await readFile(`drizzle/${entry.tag}.sql`,'utf8')).split('--> statement-breakpoint').filter(s=>s.trim()))await db.prepare(sql).run();
 const dodo={apiKey:'k',mode:'test_mode',business:'biz_1',products:{'latte:month':'pdt_lm','latte:year':'pdt_ly','affogato:month':'pdt_am','affogato:year':'pdt_ay'}};
 const event=(type,data)=>applyEvent(db,dodo,{type,business_id:'biz_1',data}),anchor=Date.now()-DAY;
 const as=token=>new Request('https://archieanie.app/api/me',{headers:{cookie:walletCookie(https,token)}});
 // A Latte subscriber who has made three AI diagrams this month, paid for by `payment`.
 async function subscriber(email,payment){
  const a=(await signIn(db,{email})).account,id=`sub_${payment}`;
  // This month's free credits are spent on Espresso first, so the three diagrams below come from the plan.
  for(let i=0;i<tiers.espresso.credits;i++)await finish(db,await reserve(db,a.wallet_id,crypto.randomUUID()),true);
  const bonus=await balance(db,a.wallet_id);
  subs.set(id,{subscription_id:id,status:'active',product_id:'pdt_lm',created_at:iso(anchor),next_billing_date:iso(addMonths(anchor,1)),previous_billing_date:iso(anchor),metadata:{account_id:a.id},customer:{customer_id:`cus_${id}`}});
  payments.set(payment,{payment_id:payment,subscription_id:id,created_at:iso(anchor),refund_status:null});await event('subscription.active',{subscription_id:id});
  for(let i=0;i<3;i++)await finish(db,await reserve(db,a.wallet_id,crypto.randomUUID(),3),true);
  return {...a,bonus,token:await createSession(db,a.wallet_id)};
 }
 const unlocked=async(who,promise)=>assert.equal((await walletFor(db,as(who.token)).catch(e=>e)).blocked,0,policy('/refund',promise));

 const ana=await subscriber('ana@example.com','pay_a');assert.equal(await balance(db,ana.wallet_id),ana.bonus+tiers.latte.credits-3);
 payments.get('pay_a').refund_status='partial';await event('refund.succeeded',{payment_id:'pay_a'});
 await unlocked(ana,'a partial refund changes nothing else');assert.equal((await planFor(db,ana.wallet_id)).tier,'latte');assert.equal(await balance(db,ana.wallet_id),ana.bonus+tiers.latte.credits-3);pass();
 payments.get('pay_a').refund_status='full';await event('refund.succeeded',{payment_id:'pay_a'});
 await unlocked(ana,'after a full refund everything else in your account keeps working');
 assert.equal((await planFor(db,ana.wallet_id)).tier,'espresso',policy('/refund','a full refund ends the plan for the period it paid for'));
 assert.equal(await balance(db,ana.wallet_id),ana.bonus,policy('/refund','its unused credits are removed, used ones stay used, and nothing else is taken'));pass();
 // An earlier period's payment, refunded in full, changes nothing now.
 const ben=await subscriber('ben@example.com','pay_b');payments.set('pay_b0',{payment_id:'pay_b0',subscription_id:'sub_pay_b',created_at:iso(anchor-40*DAY),refund_status:'full'});
 await event('refund.succeeded',{payment_id:'pay_b0'});await unlocked(ben,'refunding an earlier period changes nothing else');assert.equal((await planFor(db,ben.wallet_id)).tier,'latte');pass();

 const cy=await subscriber('cy@example.com','pay_c');await event('dispute.opened',{payment_id:'pay_c'});
 await assert.rejects(()=>reserve(db,cy.wallet_id,crypto.randomUUID(),3),policy('/refund','while a dispute is open, AI diagrams are paused'));
 await assert.rejects(()=>walletFor(db,as(cy.token)),e=>e.status===403,policy('/refund','while a dispute is open, a new plan cannot be started'));
 assert.equal((await walletFor(db,as(cy.token),true)).id,cy.wallet_id,policy('/refund','while a dispute is open, the account and Manage billing keep working'));
 await event('dispute.won',{payment_id:'pay_c'});await unlocked(cy,'the pause lifts when the dispute ends');
 assert.equal((await planFor(db,cy.wallet_id)).tier,'latte');assert.equal(await balance(db,cy.wallet_id),cy.bonus+tiers.latte.credits-3);pass();
 const dee=await subscriber('dee@example.com','pay_d');await event('dispute.opened',{payment_id:'pay_d'});await event('dispute.lost',{payment_id:'pay_d'});
 await unlocked(dee,'the pause lifts when the dispute ends, whoever it favours');
 assert.equal((await planFor(db,dee.wallet_id)).tier,'espresso',policy('/refund','a dispute decided in your favour counts as a full refund'));assert.equal(await balance(db,dee.wallet_id),dee.bonus);pass();
}finally{globalThis.fetch=realFetch;console.log=realLog;await mf.dispose();}
console.log(`PASS: ${checks} legal checks (privacy cookies and retention; refunds and disputes as /refund describes them).`);
