import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Miniflare} from 'miniflare';
import {createWallet,createSession,walletFor,walletCookie,balance,balanceSql,launchStatus,reserve,finish,topUp,planFor,addMonths,cycle} from '../lib/commerce/ledger.ts';
import {signIn} from '../lib/commerce/accounts.ts';
import {applyEvent,choosePlan,syncSubscription,recover,billingFor,portalLink,dodoConfig,selling,tierOf,productFor} from '../lib/commerce/subscriptions.ts';
import {tiers,creditCap,launch} from '../lib/commerce/offer.ts';
import {secretGuard,secretPlan} from './deploy-guard.mjs';

/** Billing upkeep, against a real Miniflare D1 with every migration applied and Dodo's API mocked
 *  (each mocked answer is shaped like the real one). Every date is relative to the real clock, so the
 *  suite passes on any day it runs. Covers: missed-webhook recovery, upgrades in place (quoted, then
 *  confirmed, once, with prorated credits), refunded plans, failed renewals, refunds and disputes in
 *  any order, unpaid renewals, out-of-order re-reads, a slow Dodo, the sales switch (and the production deploy's guard
 *  that it exists on the Worker), logs and indexes. */
const mf=new Miniflare({modules:true,script:'export default {fetch(){return new Response("test")}}',d1Databases:{DB:'payments-tests',OLD:'payments-0010'}});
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
 // A CHECKOUT_ENABLED the Worker has decides alone, a blank one included: only a Worker without it falls back to the older name.
 const has=o=>k=>k in o;
 assert.equal(selling(flags({CHECKOUT_ENABLED:'',PAYMENTS_ENABLED:'true'}),has({CHECKOUT_ENABLED:'',PAYMENTS_ENABLED:'true'})),false,'a blank CHECKOUT_ENABLED pauses, never falls back to PAYMENTS_ENABLED=true');
 assert.equal(selling(flags({PAYMENTS_ENABLED:'true'}),has({PAYMENTS_ENABLED:'true'})),true,'no CHECKOUT_ENABLED at all: PAYMENTS_ENABLED still works');
 for(const v of ['false','0','True',' true','flase'])assert.equal(selling(flags({CHECKOUT_ENABLED:v,PAYMENTS_ENABLED:'true'}),has({CHECKOUT_ENABLED:v})),false,`CHECKOUT_ENABLED=${JSON.stringify(v)} pauses`);
 assert.equal(selling(flags({CHECKOUT_ENABLED:'true',PAYMENTS_ENABLED:'false'}),has({CHECKOUT_ENABLED:'true'})),true,'only true opens sales');
 const keys={DODO_PAYMENTS_API_KEY:'k',DODO_BUSINESS_ID:'biz_1',DODO_PRODUCT_LATTE_MONTHLY:'pdt_lm',DODO_PRODUCT_LATTE_ANNUAL:'pdt_ly',DODO_PRODUCT_AFFOGATO_MONTHLY:'pdt_am',DODO_PRODUCT_AFFOGATO_ANNUAL:'pdt_ay'};
 assert.ok(dodoConfig(flags({...keys,PAYMENTS_ENABLED:'false'})),'billing upkeep needs only the keys, not the sales switch');
 assert.equal(dodoConfig(flags({...keys,DODO_API_BASE_URL:'http://127.0.0.1:9999'})).base,'http://127.0.0.1:9999');
 for(const u of ['https://evil.test','http://127.0.0.1.evil.test','http://localhost@evil.test'])assert.equal(dodoConfig(flags({...keys,DODO_API_BASE_URL:u})).base,undefined,'only a loopback mock can stand in for Dodo');pass();
 // A product setting can list several ids: the first is the one sold, and any of them maps to its tier (a founding price kept).
 const listed=dodoConfig(flags({...keys,DODO_PRODUCT_AFFOGATO_MONTHLY:' pdt_am2 , pdt_am '}));assert.equal(listed.products['affogato:month'],'pdt_am2,pdt_am');
 assert.deepEqual(['pdt_am2','pdt_am','pdt_am2,pdt_am','pdt_x'].map(p=>tierOf(listed,p)),[{tier:'affogato',interval:'month'},{tier:'affogato',interval:'month'},null,null],'every listed id maps to the tier; the list itself is no id');
 assert.equal(productFor(listed,'affogato','month'),'pdt_am2');assert.equal(productFor(listed,'latte','month'),'pdt_lm','one id is a list of one');
 assert.equal(dodoConfig(flags({...keys,DODO_PRODUCT_LATTE_MONTHLY:' , '})),null,'an empty list is no product, so nothing is on sale');pass();

 // --- the production deploy stops until the sales switch is a Worker secret (scripts/deploy-guard.mjs) -----------
 // Without CHECKOUT_ENABLED the new build reads PAYMENTS_ENABLED=true from config/production.json and opens sales; the
 // guard sees names only (wrangler secret list), so it proves the secret exists, never its value.
 const prod=JSON.parse(await readFile('config/production.json','utf8')),staging=JSON.parse(await readFile('config/staging.json','utf8'));
 assert.deepEqual(prod.required_secrets,['CHECKOUT_ENABLED']);assert.equal(prod.vars.PAYMENTS_ENABLED,'true');assert.equal(staging.required_secrets,undefined,'staging requires none');
 const answer=(...names)=>({status:0,stdout:JSON.stringify(names.map(name=>({name,type:'secret_text'})),null,'  '),out:''});
 for(const call of [answer('OPENAI_API_KEY','DODO_PAYMENTS_API_KEY','RATE_LIMIT_SECRET'),answer()]){const g=secretGuard(prod,call);
  for(const m of [/^archie-anie deploy stopped before any migration or deploy: the Worker has no secret named CHECKOUT_ENABLED\. Nothing was changed\.\n/,/falls back to the config's PAYMENTS_ENABLED=true and opens sales/,
   /Workers & Pages → archie-anie → Settings → Variables and Secrets → Add → type Secret \(not Text\) → name CHECKOUT_ENABLED, value false → Deploy/,/npx wrangler secret put CHECKOUT_ENABLED --name archie-anie /,/re-run the Deploy workflow for main/,/names only, never values/])assert.match(g.error,m,'missing: stopped, with both ways to set it');}
 let g=secretGuard(prod,answer('OPENAI_API_KEY','CHECKOUT_ENABLED'));assert.equal(g.error,'','present: the deploy goes ahead');assert.deepEqual([...g.have],['OPENAI_API_KEY','CHECKOUT_ENABLED'],'its names are reused for the secret upload');
 for(const call of [{status:1,stdout:'',out:'✘ [ERROR] A request to the Cloudflare API failed. Authentication error [code: 10000]'},{status:null,stdout:null,out:''},{status:1,stdout:answer('CHECKOUT_ENABLED').stdout},{status:0,stdout:'Secret Name: CHECKOUT_ENABLED\n'},
  {status:0,stdout:'{"name":"CHECKOUT_ENABLED"}'},{status:0,stdout:'[{"nom":"CHECKOUT_ENABLED"}]'},{status:0,stdout:''},undefined]){g=secretGuard(prod,call);
  assert.match(g.error,/^archie-anie deploy stopped before any migration or deploy: could not list the Worker's secrets to check that CHECKOUT_ENABLED exists \(wrangler secret list (failed|answered something that is not a JSON list)\)\. Nothing was changed\./,`fails closed on ${JSON.stringify(call)}`);assert.match(g.error,/re-run the Deploy workflow for main/);}
 assert.match(secretGuard(prod,{status:1,stdout:'',out:'✘ [ERROR] Authentication error [code: 10000]'}).error,/failed\)[^]*Authentication error \[code: 10000\]$/,"wrangler's own words end the message");
 for(const call of [answer(),{status:1,stdout:'',out:'x'},undefined])assert.equal(secretGuard(staging,call,staging.vars).error,'','staging: never stopped by a missing or unreadable list');
 // A Worker secret named like a plain variable the deploy writes: wrangler deploy would fail after the migrations, so stop first, either environment.
 const vars={...prod.vars,SITE_ORIGIN:prod.origin};assert.equal(secretGuard(prod,answer('CHECKOUT_ENABLED','OPENAI_API_KEY','RATE_LIMIT_SECRET'),vars).error,'','no clash: the deploy goes ahead');
 g=secretGuard(prod,answer('CHECKOUT_ENABLED','MODEL_PROVIDER'),vars);assert.match(g.error,/^archie-anie deploy stopped before any migration or deploy: MODEL_PROVIDER is a Worker secret, and this deploy writes it as a plain variable from the config\. A Worker cannot have both under one name, so wrangler deploy would fail after the migrations had run\. Nothing was changed\.\n/);
 assert.match(g.error,/\n  npx wrangler secret delete MODEL_PROVIDER --name archie-anie$/);assert.match(g.error,/re-run the Deploy workflow for main/);assert.doesNotMatch(g.error,/no secret named/);
 g=secretGuard(prod,answer('MODEL_PROVIDER','PAYMENTS_ENABLED'),vars);assert.match(g.error,/no secret named CHECKOUT_ENABLED[^]*\n\narchie-anie deploy stopped before any migration or deploy: PAYMENTS_ENABLED, MODEL_PROVIDER are Worker secrets/,'missing and clashing: both said');
 assert.match(secretGuard(staging,answer('SOUND_SOURCE'),staging.vars).error,/^archie-anie-staging deploy stopped before any migration or deploy: SOUND_SOURCE is a Worker secret[^]*npx wrangler secret delete SOUND_SOURCE --name archie-anie-staging$/,'staging: a clash stops it too');
 // deploy.mjs: --setup and --dry-run exit before the guard (no account call); the guard stops before the migrations and the deploy; one list call.
 const deploy=await readFile('scripts/deploy.mjs','utf8'),at=s=>{const i=deploy.indexOf(s);assert.ok(i>=0,s);return i;};
 const order=["if(args.has('--setup')){","if(dry){",'secretGuard(cfg,wrangler(','if(guard.error)','secretPlan(cfg,process.env,guard,','if(plan.error)',"'migrations','apply'","['deploy','--config',staged]","['secret','bulk'"].map(at);
 assert.deepEqual(order,[...order].sort((a,b)=>a-b),'setup, dry run, guard, stop, secret plan, stop, migrations, deploy, secrets');
 assert.match(deploy,/secretPlan\(cfg,process\.env,guard,\{keep:args\.has\('--keep-secrets'\),replace:args\.has\('--replace-secrets'\),/);assert.match(deploy,/if\(plan\.error\)\{console\.error\(plan\.error\);.*process\.exit\(1\);\}\n/);assert.match(deploy,/secretGuard\(cfg,wrangler\(\['secret','list','--config',staged,'--format','json'\],\{allowFail:true\}\),out\.vars\)/,'the guard sees the vars this deploy writes');assert.match(deploy,/if\(guard\.error\)\{console\.error\(guard\.error\);.*process\.exit\(1\);\}\n/);
 assert.equal(deploy.split("['secret','list'").length,2,'one secret list call');pass();
 // Secrets come from the shell only where the Worker has none, unless told: a shell holding other values under the same
 // names (another Dodo key, another OAuth app) stops the deploy before it migrates, and never shows a value.
 {const shell={OPENAI_API_KEY:'sk-shell',DODO_PAYMENTS_API_KEY:'dodo-shell',PROD_DODO_BUSINESS_ID:'biz-shell',GITHUB_CLIENT_ID:'gh-shell',CLOUDFLARE_API_TOKEN:'cf'},seen=(...n)=>({have:new Set(n),listed:true}),fresh=()=>'generated';
 let plan=secretPlan(prod,shell,seen('CHECKOUT_ENABLED','OPENAI_API_KEY','DODO_PAYMENTS_API_KEY','RATE_LIMIT_SECRET'),{fresh});
 assert.match(plan.error,/^archie-anie deploy stopped before any migration or deploy: this shell's environment would replace OPENAI_API_KEY, DODO_PAYMENTS_API_KEY, already set on the Worker\. Nothing was changed\.\n[^]*--keep-secrets[^]*--replace-secrets/);
 assert.doesNotMatch(plan.error,/shell'?s? ?[a-z]*-shell|sk-shell|dodo-shell|biz-shell|gh-shell/,'names only, never a value');
 plan=secretPlan(prod,shell,seen('CHECKOUT_ENABLED','OPENAI_API_KEY','RATE_LIMIT_SECRET'),{keep:true,fresh});assert.deepEqual([plan.error,plan.bulk],['',{}],'--keep-secrets: nothing from the shell');
 assert.ok(plan.notes.every(n=>/\(--keep-secrets\)$/.test(n))&&plan.notes.some(n=>n.startsWith('secret DODO_PAYMENTS_API_KEY not set')),plan.notes.join('; '));
 plan=secretPlan(prod,shell,seen('OPENAI_API_KEY','DODO_PAYMENTS_API_KEY'),{replace:true,fresh});
 assert.deepEqual([plan.error,plan.bulk],['',{OPENAI_API_KEY:'sk-shell',DODO_PAYMENTS_API_KEY:'dodo-shell',DODO_BUSINESS_ID:'biz-shell',GITHUB_CLIENT_ID:'gh-shell',RATE_LIMIT_SECRET:'generated'}],'--replace-secrets: every value the shell has, and a missing RATE_LIMIT_SECRET');
 plan=secretPlan(prod,shell,seen('CHECKOUT_ENABLED','RATE_LIMIT_SECRET'),{fresh});assert.deepEqual([plan.error,Object.keys(plan.bulk)],['',['OPENAI_API_KEY','DODO_PAYMENTS_API_KEY','DODO_BUSINESS_ID','GITHUB_CLIENT_ID']],'a secret the Worker lacks is still filled from the shell');
 plan=secretPlan(prod,{CLOUDFLARE_API_TOKEN:'cf',CLOUDFLARE_ACCOUNT_ID:'acc'},seen('CHECKOUT_ENABLED','OPENAI_API_KEY','RATE_LIMIT_SECRET'),{fresh});assert.deepEqual([plan.error,plan.bulk],['',{}],'Actions, with only the Cloudflare token: nothing to set, never stopped');
 plan=secretPlan(staging,{OPENAI_API_KEY:'sk-shell'},{have:new Set(),listed:false},{fresh});assert.match(plan.error,/^archie-anie-staging deploy stopped[^]*OPENAI_API_KEY, which may already be set on the Worker \(its secrets could not be listed\)/,'staging, list unread: a value may replace one');
 plan=secretPlan(staging,{},{have:new Set(),listed:false},{fresh});assert.deepEqual([plan.error,plan.bulk],['',{}],'list unread: no RATE_LIMIT_SECRET generated over one that may exist');}pass();

 // --- the Dodo mock -----------------------------------------------------------------------------
 const dodo={apiKey:'k',mode:'test_mode',business:'biz_1',products:{'latte:month':'pdt_lm','latte:year':'pdt_ly','affogato:month':'pdt_am','affogato:year':'pdt_ay'}};
 const subs=new Map(),payments=new Map(),sessions=new Map(),raw=new Map(),calls=[],delays=[],carts=[];let changeReply=null,previewReply=null,hang=false,n=0;const realFetch=globalThis.fetch;
 globalThis.fetch=async(url,init={})=>{
  const u=new URL(String(url)),method=init.method||'GET';assert.equal(u.hostname,'test.dodopayments.com');calls.push(`${method} ${u.pathname}`);
  // Dodo accepts the connection and never answers: only the client's own deadline ends the call.
  if(hang)return new Promise((_,reject)=>init.signal.addEventListener('abort',()=>reject(init.signal.reason)));
  if(raw.has(u.pathname))return new Response(raw.get(u.pathname));
  // The preview prices keep-cycle the way Dodo documents it: (new − old) × the share of the cycle left.
  const preview=u.pathname.match(/^\/subscriptions\/(.+)\/change-plan\/preview$/);if(preview&&method==='POST'){const body=JSON.parse(init.body);calls.push({preview:body});const r=previewReply?.()??200;if(r!==200)return new Response('{}',{status:r});
   const s=subs.get(decodeURIComponent(preview[1])),price={pdt_lm:999,pdt_ly:5988,pdt_am:1999,pdt_ay:11988},end=Date.parse(s.next_billing_date),start=Date.parse(s.previous_billing_date||s.created_at),left=(end-Date.now())/(end-start);
   return Response.json({immediate_charge:{effective_at:iso(Date.now()),line_items:[],summary:{total_amount:Math.round((price[body.product_id]-price[s.product_id])*left),currency:'USD',settlement_amount:0,settlement_currency:'USD',customer_credits:0,customer_credits_currency:'USD'}},new_plan:{...s,product_id:body.product_id}});}
  if(method==='POST'&&u.pathname==='/checkouts'){carts.push(JSON.parse(init.body).product_cart);const id=`cks_${++n}`;sessions.set(id,{id,payment_id:null,payment_status:null});return Response.json({session_id:id,checkout_url:`https://test.checkout.dodopayments.com/s/${id}`});}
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
  // First the price: Dodo's own preview of the same change, and nothing charged.
  const {confirm:quote}=await choosePlan(db,dodo,ana,'affogato','month','https://archie.test');
  const body={product_id:'pdt_am',quantity:1,proration_billing_mode:'prorated_immediately_keep_cycle',on_payment_failure:'prevent_change'};
  assert.deepEqual(calls.find(c=>typeof c==='object'),{preview:body});assert.ok(!calls.includes('POST /subscriptions/sub_a/change-plan'),'a quote charges nothing');
  assert.equal(quote.from,'latte');assert.equal(quote.tier,'affogato');assert.equal(quote.currency,'USD');assert.equal(quote.renews,addMonths(anchor,1),'the renewal date is kept');
  assert.ok(quote.amount>0&&quote.amount<1000,'about $10 for the month left, not a full Affogato month');
  calls.length=0;const up=await choosePlan(db,dodo,ana,'affogato','month','https://archie.test',Date.now(),true);
  assert.equal(up.url,undefined,'no second checkout');assert.equal(calls.filter(c=>c==='POST /checkouts').length,0);
  assert.deepEqual(calls.find(c=>typeof c==='object'),body,'prorated, renewal date kept, old plan kept if the charge fails');
  assert.equal(up.changed.tier,'affogato');assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM subscriptions WHERE account_id=?').bind(ana.id).first()).n,1,'still one subscription');
  assert.equal((await db.prepare("SELECT status FROM checkouts WHERE id='change:sub_a'").first()).status,'linked','the change showed at once, so nothing is left to follow');
  // Credits follow what was paid: the difference between the tiers, for the part of the month left.
  const t=Date.now(),c0=cycle(anchor,t);await topUp(db,ana.wallet_id,t);const extra=Math.ceil((tiers.affogato.credits-tiers.latte.credits)*(c0.end-t)/(c0.end-c0.start));
  assert.equal((await db.prepare("SELECT credits FROM grants WHERE payment_id='sub:sub_a:0:affogato'").first()).credits,extra);assert.ok(extra<tiers.affogato.credits-tiers.latte.credits);
  assert.equal((await planFor(db,ana.wallet_id)).tier,'affogato');assert.equal(await balance(db,ana.wallet_id),ana.bonus+tiers.latte.credits+extra,'no second full month of credits');pass();
  // Twelve hours before renewal the upgrade costs cents, and brings a couple of credits, not a hundred.
  // (Stepped forward an hour at a time, so month-end clamping never puts that renewal in the past.)
  const pia=await fresh('pia@example.com');let late=addMonths(Date.now()+12*3600000,-1);while(addMonths(late,1)<Date.now()+6*3600000)late+=3600000;
  remote('sub_pia',pia.id,{created_at:iso(late),previous_billing_date:iso(late),next_billing_date:iso(addMonths(late,1))});
  await event('subscription.active',{subscription_id:'sub_pia'});const piaBefore=await balance(db,pia.wallet_id);
  assert.ok((await choosePlan(db,dodo,pia,'affogato','month','https://archie.test')).confirm.amount<100,'cents, as Dodo will charge');
  await choosePlan(db,dodo,pia,'affogato','month','https://archie.test',Date.now(),true);assert.ok(await balance(db,pia.wallet_id)-piaBefore<=3,'a few credits for half a day');
  // Moving down in the portal mid-month adds nothing until the next month.
  const quin=await fresh('quin@example.com');remote('sub_quin',quin.id,{product_id:'pdt_am'});await event('subscription.active',{subscription_id:'sub_quin'});const quinBefore=await balance(db,quin.wallet_id);
  remote('sub_quin',null,{product_id:'pdt_lm'});await event('subscription.plan_changed',{subscription_id:'sub_quin'});
  assert.equal(await balance(db,quin.wallet_id),quinBefore);assert.equal((await db.prepare("SELECT credits FROM grants WHERE payment_id='sub:sub_quin:0:latte'").first()).credits,0);
  // Monthly to annual cannot keep the renewal date: the request says so, and the quote carries Dodo's new date.
  calls.length=0;await choosePlan(db,dodo,quin,'affogato','year','https://archie.test');assert.equal(calls.find(c=>c.preview).preview.proration_billing_mode,'prorated_immediately');pass();
  // Two tabs confirming at once make one request to Dodo; the other is told it is under way.
  const ola=await fresh('ola@example.com');remote('sub_ola',ola.id);await event('subscription.active',{subscription_id:'sub_ola'});changeReply=()=>200;calls.length=0;
  const both=await Promise.allSettled([1,2].map(()=>choosePlan(db,dodo,ola,'affogato','month','https://archie.test',Date.now(),true)));
  assert.equal(calls.filter(c=>c==='POST /subscriptions/sub_ola/change-plan').length,1);assert.equal(both.filter(r=>r.status==='rejected'&&/already being processed/.test(r.reason.message)).length,1);pass();
  // A charge that has not cleared yet: the change is re-read by recovery until it shows, even with no webhook.
  const ben=await fresh('ben@example.com');remote('sub_b',ben.id,{product_id:'pdt_ly',next_billing_date:iso(addMonths(anchor,12))});await event('subscription.active',{subscription_id:'sub_b'});
  changeReply=()=>200;calls.length=0;const pending=await choosePlan(db,dodo,ben,'affogato','month','https://archie.test',Date.now(),true);
  assert.equal(calls.find(c=>typeof c==='object').proration_billing_mode,'prorated_immediately','annual to monthly cannot keep the cycle');assert.equal(pending.changed.tier,'latte');
  remote('sub_b',null,{product_id:'pdt_am'});assert.equal(await recover(db,dodo,ben.id,{force:true}),1);assert.equal((await planFor(db,ben.wallet_id)).tier,'affogato');
  assert.equal((await db.prepare("SELECT status FROM checkouts WHERE subscription_id='sub_b'").first()).status,'linked');pass();
  await assert.rejects(()=>choosePlan(db,dodo,ben,'latte','month','https://archie.test'),/already have Affogato\. Change plans from Billing/,'no downgrade by a second purchase');
  const cy=await fresh('cy@example.com');remote('sub_cy',cy.id);await event('subscription.active',{subscription_id:'sub_cy'});
  previewReply=()=>422;await assert.rejects(()=>choosePlan(db,dodo,cy,'affogato','month','https://archie.test'),/Manage it from Billing/,'no price, no upgrade');previewReply=null;
  // A timeout or a 5xx may mean the change went through: the claim stays open and recovery follows it.
  changeReply=()=>500;await assert.rejects(()=>choosePlan(db,dodo,cy,'affogato','month','https://archie.test',Date.now(),true),e=>e.status===502);
  assert.equal((await db.prepare("SELECT status FROM checkouts WHERE id='change:sub_cy'").first()).status,'open');
  changeReply=()=>422;await assert.rejects(()=>choosePlan(db,dodo,cy,'affogato','month','https://archie.test',Date.now()+180000,true),/Manage it from Billing/);
  assert.equal((await db.prepare("SELECT status FROM checkouts WHERE id='change:sub_cy'").first()).status,'failed','a refusal frees it');
  changeReply=()=>409;await assert.rejects(()=>choosePlan(db,dodo,cy,'affogato','month','https://archie.test',Date.now(),true),e=>e.status===409&&/already being processed/.test(e.message),'Dodo’s pending-change refusal reads as such');
  calls.length=0;await assert.rejects(()=>choosePlan(db,dodo,cy,'affogato','month','https://archie.test',Date.now(),true),/already being processed/);
  assert.ok(!calls.includes('POST /subscriptions/sub_cy/change-plan'),'while Dodo has a change pending, it is not asked again');changeReply=null;pass();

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
  assert.deepEqual(await billingFor(db,(await createWallet(db)).id),{customer:'',issue:null});
  // The card is updated in the portal and the reactivation webhook is missed: recovery re-reads a plan on hold.
  remote('sub_eli',null,{status:'active'});calls.length=0;assert.equal(await recover(db,dodo,eli.id),1);assert.deepEqual(calls,['GET /subscriptions/sub_eli']);
  assert.equal((await planFor(db,eli.wallet_id)).tier,'latte');assert.equal((await billingFor(db,eli.wallet_id)).issue,null);pass();
  // A renewal that passed with no webhook is re-read before anything is sold, so no second subscription.
  const wes=await fresh('wes@example.com');remote('sub_wes',wes.id);await event('subscription.active',{subscription_id:'sub_wes'});
  remote('sub_wes',null,{next_billing_date:iso(addMonths(anchor,2))});calls.length=0;
  await assert.rejects(()=>choosePlan(db,dodo,wes,'latte','month','https://archie.test',addMonths(anchor,1)+3*DAY),/already have this plan/);
  assert.deepEqual(calls,['GET /subscriptions/sub_wes'],'read once, no checkout opened');pass();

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
  // A payment still processing at the return (UPI, netbanking): traced but kept open until Dodo settles it.
  const tia=await fresh('tia@example.com'),ts=new URL((await choosePlan(db,dodo,tia,'latte','month','https://archie.test')).url).pathname.split('/').pop();
  sessions.set(ts,{id:ts,payment_id:'pay_t1',payment_status:'processing'});payments.set('pay_t1',{payment_id:'pay_t1',subscription_id:'sub_t',status:'processing'});
  remote('sub_t',null,{status:'pending',metadata:{}});assert.equal(await recover(db,dodo,tia.id,{force:true}),0);
  assert.equal((await db.prepare('SELECT status FROM checkouts WHERE id=?').bind(ts).first()).status,'open','pending is not settled');
  assert.equal((await db.prepare("SELECT status FROM subscriptions WHERE id='sub_t'").first()).status,'pending');
  await assert.rejects(()=>choosePlan(db,dodo,tia,'latte','month','https://archie.test'),/still being confirmed/,'and not bought twice meanwhile');
  remote('sub_t',null,{status:'active'});calls.length=0;// Dodo activates it; the webhook is missed.
  assert.equal(await recover(db,dodo,tia.id,{now:Date.now()+60000}),1);assert.equal((await planFor(db,tia.wallet_id)).tier,'latte');
  assert.equal(calls.filter(c=>c==='GET /subscriptions/sub_t').length,1,'read once a pass, by the checkout trace');
  assert.equal((await db.prepare('SELECT status FROM checkouts WHERE id=?').bind(ts).first()).status,'linked');
  // Past the checkout's two days, a subscription still pending is re-read on its own, so the block lifts only once Dodo answers.
  const uma=await fresh('uma@example.com'),us=new URL((await choosePlan(db,dodo,uma,'latte','month','https://archie.test')).url).pathname.split('/').pop();
  sessions.set(us,{id:us,payment_id:'pay_u1',payment_status:'processing'});payments.set('pay_u1',{payment_id:'pay_u1',subscription_id:'sub_u',status:'processing'});
  remote('sub_u',null,{status:'pending',metadata:{}});await recover(db,dodo,uma.id,{force:true});remote('sub_u',null,{status:'active'});
  calls.length=0;const later=Date.now()+3*DAY;assert.equal(await recover(db,dodo,uma.id,{now:later}),1);assert.deepEqual(calls,['GET /subscriptions/sub_u']);
  assert.equal((await planFor(db,uma.wallet_id,later)).tier,'latte');pass();
  // A renewal whose webhook was missed is found however late the customer comes back.
  const vic=await fresh('vic@example.com');remote('sub_vic',vic.id);await event('subscription.active',{subscription_id:'sub_vic'});remote('sub_vic',null,{next_billing_date:iso(addMonths(anchor,2))});
  const back=addMonths(anchor,1)+10*DAY;assert.equal(await recover(db,dodo,vic.id,{now:back}),1);assert.equal((await planFor(db,vic.wallet_id,back)).tier,'latte');pass();
  // A slow Dodo never holds up the page: the pass stops at its budget, and the rows wait for the next one.
  const yan=await fresh('yan@example.com');for(const i of [1,2])await db.prepare("INSERT INTO checkouts(id,account_id,tier,interval,status,checked_at,created_at) VALUES(?,?,'latte','month','open',0,?)").bind(`cks_y${i}`,yan.id,Date.now()-60000*i).run();
  // The 300 ms budget, with room for a loaded machine: unbounded, the hung call would wait 5 s for a page view's deadline, or 20 s.
  hang=true;const began=Date.now();await recover(db,dodo,yan.id,{budget:300});hang=false;const took=Date.now()-began;assert.ok(took<4000,`stopped after ${took} ms`);
  // An unreadable answer is logged as such, never quoted.
  raw.set('/checkouts/cks_y1','<html>Contact jane.doe@example.com');await recover(db,dodo,yan.id,{force:true});raw.clear();
  assert.ok(logs.some(l=>l.event==='dodo_recover_failed'&&l.checkout==='cks_y1'&&l.reason==='The payment provider sent an unreadable response. Nothing was charged.'));pass();

  // --- no credits for a renewal that has not been paid (PAY-9) ----------------------------------
  const ivy=await fresh('ivy@example.com');remote('sub_ivy',ivy.id,{product_id:'pdt_ay',next_billing_date:iso(addMonths(anchor,12))});await event('subscription.active',{subscription_id:'sub_ivy'});
  for(const m of [0,6,11])await topUp(db,ivy.wallet_id,addMonths(anchor,m)+DAY);
  const graceAt=addMonths(anchor,12)+3600000;await topUp(db,ivy.wallet_id,graceAt);
  assert.equal((await planFor(db,ivy.wallet_id,graceAt)).tier,'affogato','the grace keeps the plan');
  assert.deepEqual((await db.prepare("SELECT payment_id FROM grants WHERE payment_id LIKE 'sub:sub_ivy:%'").all()).results.map(r=>Number(r.payment_id.split(':')[2])).sort((x,y)=>x-y),[0,5,6,10,11],'month 13 waits for the renewal (months 5 and 10, never opened, came with the next)');pass();

  // --- plan credits carry over one month, within creditCap; a refund takes back only its own period --
  const planLeft=async(wallet,t)=>(await db.prepare("SELECT COALESCE(SUM(MAX(0,g.credits-(SELECT COUNT(*) FROM jobs j WHERE j.grant_id=g.payment_id AND j.status IN ('reserved','complete')))),0) AS n FROM grants g WHERE g.wallet_id=?1 AND g.source='subscription' AND g.expires>?2 AND g.created_at<=?2").bind(wallet,t).first()).n;
  const credit=id=>db.prepare('SELECT credits,expires FROM grants WHERE payment_id=?').bind(id).first(),m1=addMonths(anchor,1)+DAY,m2=addMonths(anchor,2)+DAY;
  const ray=await fresh('ray@example.com');remote('sub_ray',ray.id);await event('subscription.active',{subscription_id:'sub_ray'});await topUp(db,ray.wallet_id,anchor+DAY);
  remote('sub_ray',null,{previous_billing_date:iso(addMonths(anchor,1)),next_billing_date:iso(addMonths(anchor,2))});await syncSubscription(db,dodo,'sub_ray');await topUp(db,ray.wallet_id,m1);
  assert.equal(await planLeft(ray.wallet_id,m1),creditCap('latte'),'a month left unused carries over: 40 + 40');assert.equal((await credit('sub:sub_ray:0:latte')).expires,addMonths(anchor,2),'one cycle past its own end');
  remote('sub_ray',null,{previous_billing_date:iso(addMonths(anchor,2)),next_billing_date:iso(addMonths(anchor,3))});await syncSubscription(db,dodo,'sub_ray');await topUp(db,ray.wallet_id,m2);
  assert.equal(await planLeft(ray.wallet_id,m2),creditCap('latte'),'never more than 80: the oldest month has lapsed');
  payments.set('pay_ray2',{payment_id:'pay_ray2',subscription_id:'sub_ray',refund_status:'full',created_at:iso(addMonths(anchor,2))});assert.equal((await event('refund.succeeded',{payment_id:'pay_ray2'})).revoked,true);
  assert.deepEqual([(await credit('sub:sub_ray:2:latte')).credits,(await credit('sub:sub_ray:1:latte')).credits],[0,tiers.latte.credits],'the refunded month is taken back; last month’s, paid before it, still carries over');pass();
  // Moved down at renewal: the new month is whole, and what carried over is trimmed so the plan holds creditCap at most.
  const zed=await fresh('zed@example.com');remote('sub_zed',zed.id,{product_id:'pdt_am'});await event('subscription.active',{subscription_id:'sub_zed'});await topUp(db,zed.wallet_id,anchor+DAY);
  for(let i=0;i<5;i++)await finish(db,await reserve(db,zed.wallet_id,crypto.randomUUID(),5),true);
  remote('sub_zed',null,{product_id:'pdt_lm',next_billing_date:iso(addMonths(anchor,2))});await syncSubscription(db,dodo,'sub_zed');await topUp(db,zed.wallet_id,m1);
  const zedUsed=(await db.prepare("SELECT COUNT(*) AS n FROM jobs WHERE grant_id='sub:sub_zed:0:affogato' AND status='complete'").first()).n;
  assert.equal((await credit('sub:sub_zed:1:latte')).credits,tiers.latte.credits);assert.equal((await credit('sub:sub_zed:0:affogato')).credits,zedUsed+tiers.latte.credits,'drawn credits stay drawn; 40 of the rest carry over');
  assert.equal(await planLeft(zed.wallet_id,m1),creditCap('latte'));
  // Moving up never trims; founding and free monthly credits are not plan credits, so they sit on top.
  assert.ok(await db.prepare("SELECT 1 FROM grants WHERE wallet_id=? AND source='bonus' AND credits=10").bind(zed.wallet_id).first(),'founding credits are never clamped by the cap');pass();
  // A renewal that fails grants no new month; what already carried over still lasts to its own date.
  const pip=await fresh('pip@example.com');remote('sub_pip',pip.id);await event('subscription.active',{subscription_id:'sub_pip'});await topUp(db,pip.wallet_id,anchor+DAY);
  remote('sub_pip',null,{status:'on_hold'});await syncSubscription(db,dodo,'sub_pip');await topUp(db,pip.wallet_id,m1);
  assert.equal(await db.prepare("SELECT 1 FROM grants WHERE payment_id='sub:sub_pip:1:latte'").first(),null,'failed renewal, no new month');assert.equal(await planLeft(pip.wallet_id,m1),tiers.latte.credits,'last month’s credits carry over as promised');pass();
  // A paid month nobody opened the site in still carries over: it comes with the next one. A refunded one does not.
  const kit=await fresh('kit@example.com');remote('sub_kit',kit.id);await event('subscription.active',{subscription_id:'sub_kit'});await topUp(db,kit.wallet_id,anchor+DAY);
  remote('sub_kit',null,{next_billing_date:iso(addMonths(anchor,3))});await syncSubscription(db,dodo,'sub_kit');await topUp(db,kit.wallet_id,m2);
  assert.equal(await planLeft(kit.wallet_id,m2),creditCap('latte'),'month 1, never opened, carries over into month 2');assert.equal((await credit('sub:sub_kit:1:latte')).expires,addMonths(anchor,3),'to its own date');
  const lee=await fresh('lee@example.com');remote('sub_lee',lee.id);await event('subscription.active',{subscription_id:'sub_lee'});await topUp(db,lee.wallet_id,anchor+DAY);
  remote('sub_lee',null,{next_billing_date:iso(addMonths(anchor,2))});await syncSubscription(db,dodo,'sub_lee');
  payments.set('pay_lee1',{payment_id:'pay_lee1',subscription_id:'sub_lee',refund_status:'full',created_at:iso(addMonths(anchor,1))});assert.equal((await event('refund.succeeded',{payment_id:'pay_lee1'})).revoked,true);
  remote('sub_lee',null,{next_billing_date:iso(addMonths(anchor,3))});await syncSubscription(db,dodo,'sub_lee');await topUp(db,lee.wallet_id,m2);
  assert.equal(await db.prepare("SELECT 1 FROM grants WHERE payment_id LIKE 'sub:sub_lee:1:%'").first(),null,'the refunded month is not issued later');assert.equal(await planLeft(lee.wallet_id,m2),tiers.latte.credits);pass();
  // Two live plans on one account: a renewal trims only what carried over, never the other plan's month just paid for.
  const two=await fresh('two@example.com');remote('sub_two_l',two.id);remote('sub_two_a',two.id,{product_id:'pdt_am',created_at:iso(anchor+14*DAY),next_billing_date:iso(addMonths(anchor+14*DAY,1))});
  await event('subscription.active',{subscription_id:'sub_two_l'});await event('subscription.active',{subscription_id:'sub_two_a'});await topUp(db,two.wallet_id,anchor+15*DAY);
  remote('sub_two_l',null,{next_billing_date:iso(addMonths(anchor,2))});await syncSubscription(db,dodo,'sub_two_l');await topUp(db,two.wallet_id,m1);
  assert.equal((await credit('sub:sub_two_a:0:affogato')).credits,tiers.affogato.credits,'the Affogato month stays whole');assert.equal(await planLeft(two.wallet_id,m1),tiers.affogato.credits+creditCap('latte'));pass();
  // The list's first product is the one sold; one listed later still maps to the plan when Dodo reports it.
  const quo=await fresh('quo@example.com'),cfg={...dodo,products:{...dodo.products,'latte:month':'pdt_lm2,pdt_lm'}};carts.length=0;await choosePlan(db,cfg,quo,'latte','month','https://archie.test');
  assert.deepEqual(carts[0],[{product_id:'pdt_lm2',quantity:1}],'checkout sells the first id');
  remote('sub_quo',quo.id);assert.equal((await syncSubscription(db,cfg,'sub_quo')).tier,'latte','pdt_lm, listed second, is still Latte');pass();

  // --- refunds and disputes never lock anyone out (PAY-6, SEC-6) --------------------------------
  const jo=await fresh('jo@example.com'),js=await createSession(db,jo.wallet_id);remote('sub_jo',jo.id);await event('subscription.active',{subscription_id:'sub_jo'});
  assert.equal(await balance(db,jo.wallet_id),jo.bonus+tiers.latte.credits);
  // Drawn soonest expiry first: the free monthly credits that ended this month, then the plan's month, before the bonus.
  for(let i=0;i<tiers.espresso.credits+3;i++)await finish(db,await reserve(db,jo.wallet_id,crypto.randomUUID(),3),true);
  const spent=await balance(db,jo.wallet_id);
  payments.set('pay_j1',{payment_id:'pay_j1',subscription_id:'sub_jo',refund_status:'partial',created_at:iso(anchor)});
  assert.deepEqual(await event('refund.succeeded',{payment_id:'pay_j1'}),{refunded:'partial',revoked:false});
  assert.equal((await planFor(db,jo.wallet_id)).tier,'latte','a partial refund is goodwill');assert.equal(await balance(db,jo.wallet_id),spent);
  payments.set('pay_j1',{...payments.get('pay_j1'),refund_status:'full'});
  assert.deepEqual(await event('refund.succeeded',{payment_id:'pay_j1'}),{refunded:'full',revoked:true});
  const jw=await walletFor(db,cookieFor(js));assert.equal(jw.blocked,0,'a refund holds nothing');
  assert.equal((await planFor(db,jo.wallet_id)).tier,'espresso','the refunded month is not paid for');
  const kept=await db.prepare("SELECT credits FROM grants WHERE payment_id='sub:sub_jo:0:latte'").first(),used=(await db.prepare("SELECT COUNT(*) AS n FROM jobs WHERE grant_id='sub:sub_jo:0:latte' AND status='complete'").first()).n;
  assert.equal(used,3);assert.equal(kept.credits,used,'only unspent credits are taken back; used ones stay used');assert.equal(await balance(db,jo.wallet_id),spent-(tiers.latte.credits-used));
  assert.match(await portalLink(dodo,(await billingFor(db,jo.wallet_id)).customer,'https://archie.test'),/^https:/,'Billing stays reachable');
  // Refunded but still billing in Dodo: no second subscription, and above all no charge to the saved card.
  calls.length=0;await assert.rejects(()=>choosePlan(db,dodo,jo,'latte','month','https://archie.test'),/was refunded.*Billing/,'the same plan points to Billing, not a dead end');
  await assert.rejects(()=>choosePlan(db,dodo,jo,'affogato','month','https://archie.test',Date.now(),true),/was refunded/,'even a confirmed upgrade is refused');
  assert.equal(calls.filter(c=>typeof c==='string'&&c.startsWith('POST')).length,0,'nothing sent to Dodo');
  // Billed again next month: the plan comes back for the period that was paid.
  remote('sub_jo',null,{next_billing_date:iso(addMonths(anchor,2))});await event('payment.succeeded',{payment_id:'pay_j2',subscription_id:'sub_jo'});
  const next=addMonths(anchor,1)+DAY;assert.equal((await planFor(db,jo.wallet_id,next)).tier,'latte');await topUp(db,jo.wallet_id,next);
  assert.equal((await db.prepare("SELECT credits FROM grants WHERE payment_id='sub:sub_jo:1:latte'").first()).credits,tiers.latte.credits);
  // Refunding an older month changes nothing about the current one.
  payments.set('pay_j0',{payment_id:'pay_j0',subscription_id:'sub_jo',refund_status:'full',created_at:iso(anchor-40*DAY)});
  assert.equal((await event('refund.succeeded',{payment_id:'pay_j0'})).revoked,false);pass();
  // Refunding only an upgrade's prorated charge, mid-period, keeps the plan the customer paid for.
  const sam=await fresh('sam@example.com'),sa=Date.now()-30*DAY;remote('sub_sam',sam.id,{product_id:'pdt_ly',created_at:iso(sa),previous_billing_date:iso(sa),next_billing_date:iso(addMonths(sa,12))});
  await event('subscription.active',{subscription_id:'sub_sam'});changeReply=(id,body)=>{remote(id,null,{product_id:body.product_id});return 200;};
  await choosePlan(db,dodo,sam,'affogato','year','https://archie.test',Date.now(),true);changeReply=null;const samBefore=await balance(db,sam.wallet_id);
  payments.set('pay_up',{payment_id:'pay_up',subscription_id:'sub_sam',refund_status:'full',created_at:iso(Date.now()-60000)});
  assert.deepEqual(await event('refund.succeeded',{payment_id:'pay_up'}),{refunded:'full',revoked:false});
  assert.equal((await planFor(db,sam.wallet_id)).tier,'affogato');assert.equal(await balance(db,sam.wallet_id),samBefore);
  // A renewal retried a couple of days into the period is still that period's payment.
  payments.set('pay_s0',{payment_id:'pay_s0',subscription_id:'sub_sam',refund_status:'full',created_at:iso(sa+2*DAY)});assert.equal((await event('refund.succeeded',{payment_id:'pay_s0'})).revoked,true);pass();
  // A refunded annual plan that was also cancelled is over: monthly Latte can be bought again at once.
  const rae=await fresh('rae@example.com');remote('sub_rae',rae.id,{product_id:'pdt_ly',next_billing_date:iso(addMonths(anchor,12))});await event('subscription.active',{subscription_id:'sub_rae'});
  payments.set('pay_r1',{payment_id:'pay_r1',subscription_id:'sub_rae',refund_status:'full',created_at:iso(anchor)});await event('refund.succeeded',{payment_id:'pay_r1'});
  remote('sub_rae',null,{status:'cancelled'});await event('subscription.cancelled',{subscription_id:'sub_rae'});
  assert.equal((await planFor(db,rae.wallet_id)).tier,'espresso');assert.match((await choosePlan(db,dodo,rae,'latte','month','https://archie.test')).url,/^https:\/\/test\.checkout\./);pass();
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
  // A retried dispute.opened that lands after the dispute was won does not hold the wallet again.
  payments.set('pay_k4',{payment_id:'pay_k4',subscription_id:'sub_a',disputes:[{dispute_status:'dispute_won'}]});
  assert.deepEqual(await event('dispute.opened',{payment_id:'pay_k4'}),{released:true});assert.equal((await walletFor(db,cookieFor(as))).blocked,0);
  // And a dispute.won while another dispute on that payment is still open keeps it held.
  payments.set('pay_k5',{payment_id:'pay_k5',subscription_id:'sub_a',disputes:[{dispute_status:'dispute_won'},{dispute_status:'dispute_challenged'}]});
  assert.deepEqual(await event('dispute.won',{payment_id:'pay_k5'}),{held:true});payments.set('pay_k5',{...payments.get('pay_k5'),disputes:[{dispute_status:'dispute_won'},{dispute_status:'dispute_won'}]});
  await event('dispute.won',{payment_id:'pay_k5'});assert.equal((await walletFor(db,cookieFor(as))).blocked,0);
  // The hold lifts on the wallet it was recorded against, even if the payment no longer names its subscription.
  payments.set('pay_k6',{payment_id:'pay_k6',subscription_id:'sub_a'});await event('dispute.opened',{payment_id:'pay_k6'});
  payments.set('pay_k6',{payment_id:'pay_k6',subscription_id:null});await event('dispute.won',{payment_id:'pay_k6'});assert.equal((await walletFor(db,cookieFor(as))).blocked,0);pass();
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
  assert.ok(logs.filter(l=>l.event==='dodo_recover_failed').every(l=>!/[{<]/.test(l.reason)),'no response fragments in reasons');
  assert.ok(!JSON.stringify(logs).includes('@example.com'),'no emails in logs');pass();
 }finally{globalThis.fetch=realFetch;}

 // --- migration 0010 on rows the old Worker (e6c1d68) wrote: founding credits raised to 10, plan months carried over -----
 // A database at 0007 holding old-shaped rows, then 0008 to 0010 in order. scripts/rerun-0010.sql holds the same data
 // statements, changes nothing on a second run, and fixes rows the old Worker writes after the migration.
 {const old=await mf.getD1Database('OLD'),now=Date.now(),FAR=253402300799000,HOUR=3600000;
  const statements=sql=>sql.split('--> statement-breakpoint').filter(x=>x.trim());
  for(const e of journal.entries.slice(0,8))for(const x of statements(await readFile(`drizzle/${e.tag}.sql`,'utf8')))await old.prepare(x).run();
  const person=async(name,{bonusAt,used=0}={})=>{const w=(await createWallet(old)).id,id=`acct_${name}`;
   await old.prepare("INSERT INTO accounts(id,wallet_id,name,bonus,created_at) VALUES(?,?,?,?,?)").bind(id,w,name,bonusAt?1:0,bonusAt??now-DAY).run();
   if(bonusAt)await old.prepare("INSERT INTO grants(payment_id,wallet_id,credits,expires,source,created_at) VALUES(?,?,2,?,'bonus',?)").bind(`bonus:${id}`,w,FAR,bonusAt).run();
   for(let i=0;i<used;i++)await job(w,`bonus:${id}`);return {id,w};};
  const job=(w,grant,status='complete')=>old.prepare("INSERT INTO jobs(id,wallet_id,grant_id,request_id,status,created_at) VALUES(?,?,?,?,?,?)").bind(crypto.randomUUID(),w,grant,crypto.randomUUID(),status,now-HOUR).run();
  // The old Worker's month: the tier's credits then (Latte 25), ending with its own cycle, addMonths(anchor,k+1).
  const subscribe=async(p,name,anchor,{k=cycle(anchor,now).k,credits=25,used=0,tier='latte'}={})=>{const id=`sub_${name}`;
   await old.prepare("INSERT INTO subscriptions(id,account_id,customer_id,product_id,tier,interval,status,anchor,paid_until,updated_at) VALUES(?,?,?,?,?,'month','active',?,?,?)").bind(id,p.id,`cus_${name}`,'pdt_0Noiec3t4CzZmKsM1wnNY',tier,anchor,addMonths(anchor,k+1),anchor).run();
   const g=`sub:${id}:${k}:${tier}`;await old.prepare("INSERT INTO grants(payment_id,wallet_id,credits,expires,source,created_at) VALUES(?,?,?,?,'subscription',?)").bind(g,p.w,credits,addMonths(anchor,k+1),addMonths(anchor,k)).run();
   for(let i=0;i<used;i++)await job(p.w,g);return {id,g,anchor,k};};
  const left=async(w,t=now)=>(await old.prepare(`SELECT ${balanceSql(t)} AS b FROM wallets w WHERE id=?`).bind(w).first()).b;
  const grant=id=>old.prepare('SELECT credits,expires FROM grants WHERE payment_id=?').bind(id).first();
  const one=await person('one',{bonusAt:now-10*DAY,used:1}),spent=await person('spent',{bonusAt:now-5*DAY,used:2}),lapsed=await person('lapsed',{bonusAt:now-100*DAY}),none=await person('none');
  await job(spent.w,`bonus:${spent.id}`,'failed');
  const latte=await person('latte',{bonusAt:now-12*DAY}),L=await subscribe(latte,'latte',now-10*DAY,{used:15});
  const second=await person('second'),S=await subscribe(second,'second',addMonths(now-40*DAY,0)),S0=`sub:${S.id}:${S.k-1}:latte`;
  await old.prepare("INSERT INTO grants(payment_id,wallet_id,credits,expires,source,created_at) VALUES(?,?,25,?,'subscription',?)").bind(S0,second.w,addMonths(S.anchor,S.k),addMonths(S.anchor,S.k-1)).run();
  const big=await person('big'),B=await subscribe(big,'big',now-3*DAY,{credits:70});// more than Latte has ever had, to see the cap
  // Month ends and leap days: anchors on the 28th to the 31st of the last 14 months, at odd times of day.
  const ends=[];for(let m=0;m<14;m++)for(const d of [28,29,30,31]){const base=new Date(now),a=Date.UTC(base.getUTCFullYear(),base.getUTCMonth()-m,d,(m*7)%24,(d*13)%60,(m*d)%60,m*d);if(new Date(a).getUTCDate()!==d)continue;ends.push(await subscribe(big,`end${m}_${d}`,a));}
  const pool=(await launchStatus(old)).claimed,before={one:await left(one.w),spent:await left(spent.w),lapsed:await left(lapsed.w),latte:await left(latte.w),second:await left(second.w),big:await left(big.w)};
  assert.deepEqual(before,{one:1,spent:0,lapsed:2,latte:2+10,second:25,big:2*0+70+25*ends.length},'before 0008: the old Worker\'s balances');
  for(const e of journal.entries.slice(8))for(const x of statements(await readFile(`drizzle/${e.tag}.sql`,'utf8')))await old.prepare(x).run();
  const after={one:await left(one.w),spent:await left(spent.w),lapsed:await left(lapsed.w),latte:await left(latte.w),second:await left(second.w),big:await left(big.w)};
  // Founding: 10 in all, less what was drawn from it (a failure gives its credit back), 90 days from its own grant date.
  assert.deepEqual([after.one,after.spent,after.lapsed],[launch.credits-1,launch.credits-2,0],'founding: 10 minus what was spent; a grant past its 90 days stays lapsed');
  assert.deepEqual(await grant(`bonus:${one.id}`),{credits:launch.credits,expires:now-10*DAY+launch.days*DAY});
  assert.equal((await launchStatus(old)).claimed,pool,'the launch pool counts grants, so it does not move');
  assert.equal((await old.prepare("SELECT COUNT(*) AS n FROM grants WHERE payment_id=?").bind(`bonus:${none.id}`).first()).n,0,'an account that had no founding grant gets none');
  // Plan months: a live one lasts one cycle more, as topUp issues them now; one that had already lapsed stays lapsed.
  for(const x of [L,S,B,...ends])assert.equal((await grant(x.g)).expires,addMonths(x.anchor,x.k+1+tiers.latte.rollover),`${x.g}: addMonths(anchor,k+2)`);
  assert.equal((await grant(S0)).expires,addMonths(S.anchor,S.k),'a month that lapsed before the migration is not revived');
  assert.deepEqual([after.latte,after.second,after.big],[launch.credits+10,25,70+25*ends.length],'nothing spendable changes today but the founding credits');
  // The first requests after the deploy: no month is issued twice (each current month is already there).
  const count=async w=>(await old.prepare("SELECT COUNT(*) AS n FROM grants WHERE wallet_id=? AND source='subscription'").bind(w).first()).n;
  const counts=[await count(latte.w),await count(second.w),await count(big.w)];
  await Promise.all([latte,second,big,latte,big].map(p=>topUp(old,p.w,now)));
  assert.deepEqual([await count(latte.w),await count(second.w),await count(big.w)],counts,'the first requests after the deploy issue no plan month again');
  // Latte's renewal: this month's 40, and what was left of the old month carried over within creditCap (80).
  await old.prepare('UPDATE subscriptions SET paid_until=? WHERE id=?').bind(addMonths(L.anchor,L.k+2),L.id).run();
  const renewal=addMonths(L.anchor,L.k+1)+HOUR;await topUp(old,latte.w,renewal);await topUp(old,latte.w,renewal);
  assert.equal(await left(latte.w,renewal),launch.credits+tiers.latte.credits+(25-15),'renewed: 40 new, 10 carried, 10 founding (40 + 10 without the carry-over)');
  assert.equal((await grant(`sub:${L.id}:${L.k+1}:latte`)).credits,tiers.latte.credits);
  await old.prepare('UPDATE subscriptions SET paid_until=? WHERE id=?').bind(addMonths(B.anchor,B.k+2),B.id).run();
  const bigRenewal=addMonths(B.anchor,B.k+1)+HOUR;await topUp(old,big.w,bigRenewal);
  assert.equal((await old.prepare(`SELECT COALESCE(SUM(MAX(0,g.credits-(SELECT COUNT(*) FROM jobs j WHERE j.grant_id=g.payment_id AND j.status IN ('reserved','complete')))),0) AS n FROM grants g WHERE g.payment_id IN (?,?)`).bind(B.g,`sub:${B.id}:${B.k+1}:latte`).first()).n,creditCap('latte'),'the carry-over is trimmed to creditCap like anyone else');
  // The old Worker after the migration (the minutes before the new one is live, or a rollback): scripts/rerun-0010.sql.
  const rerun=await readFile('scripts/rerun-0010.sql','utf8'),code=x=>x.split('\n').filter(l=>!l.startsWith('--')).join('\n').trim();
  assert.deepEqual(rerun.split(/;\n/).map(code).filter(Boolean),statements(await readFile('drizzle/0010_ledger_rules.sql','utf8')).slice(-3).map(x=>code(x).replace(/;$/,'')),'scripts/rerun-0010.sql holds 0010\'s data statements');
  const late=await person('late',{bonusAt:now}),W=await subscribe(late,'late',now-HOUR);
  const all=async()=>JSON.stringify((await old.prepare('SELECT payment_id,credits,expires FROM grants ORDER BY payment_id').all()).results);
  for(let pass2=0;pass2<2;pass2++){const was=await all();for(const x of rerun.split(/;\n/).map(code).filter(Boolean))await old.prepare(x).run();if(pass2)assert.equal(await all(),was,'a second run changes nothing');}
  assert.deepEqual([await grant(`bonus:${late.id}`),(await grant(W.g)).expires],[{credits:launch.credits,expires:now+launch.days*DAY},addMonths(W.anchor,W.k+2)],'rows the old Worker wrote after the migration are put on the new rules');
  pass();}

 // --- the queries every page view runs read only what they need (OPS-7) ------------------------
 const plan=async sql=>(await db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all()).results.map(r=>r.detail).join(' | ');
 assert.match(await plan("SELECT COUNT(*) FROM grants WHERE source='bonus'"),/USING COVERING INDEX grants_source/);
 assert.match(await plan("UPDATE jobs SET status='failed' WHERE status='reserved' AND created_at<1"),/USING INDEX jobs_reserved/);
 assert.match(await plan("SELECT id FROM checkouts WHERE account_id='a' AND status='open' AND created_at>1 ORDER BY created_at DESC LIMIT 3"),/USING INDEX checkouts_account/);
 assert.match(await plan("SELECT id FROM subscriptions WHERE account_id='a' AND ((status IN ('active','past_due') AND paid_until<2) OR (status IN ('pending','on_hold') AND paid_until>1)) AND checked_at<3 LIMIT 3"),/USING INDEX subscriptions_account/);
 // Fair use reads one account's drawings since midnight, and the rescue cap only that account's rescued jobs this month.
 assert.match(await plan("SELECT COUNT(*) FROM jobs d WHERE d.wallet_id='w' AND d.created_at>=1 AND d.status IN ('reserved','complete')"),/USING INDEX jobs_wallet_created/);
 assert.match(await plan("SELECT COALESCE(SUM(rescue_micros),0) AS micros FROM jobs WHERE wallet_id='w' AND created_at>=1 AND rescue_micros>0"),/USING INDEX jobs_rescue/);
 const w=await createWallet(db),before=(await launchStatus(db)).claimed;
 await db.prepare("INSERT INTO grants(payment_id,order_id,wallet_id,credits,expires,source,created_at) VALUES('bonus:extra',NULL,?,2,253402300799000,'bonus',?)").bind(w.id,Date.now()).run();
 assert.equal((await launchStatus(db,60000)).claimed,before,'a page view reuses the count for a minute');
 assert.equal((await launchStatus(db)).claimed,before+1,'the default always counts');pass();
 console.log=realLog;
 console.log(`PASS: ${checks} payment scenarios (sales switch, the production deploy's sales-switch guard, quoted and confirmed upgrades in place, prorated upgrade credits, one change at a time, refunded plans, no double purchase, failed renewals, missed-webhook recovery, pending payments, linking by checkout, late renewals, a slow Dodo, unpaid renewals, rollover within creditCap, a month never opened, migration 0010 on the old Worker's rows, secrets never replaced from the shell unasked, two plans at once, product lists, refunds, disputes in any order, out-of-order reads, logs, indexes). No network.`);
}finally{console.log=realLog;await mf.dispose();}
