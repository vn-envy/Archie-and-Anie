import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {Miniflare} from 'miniflare';
import {createWallet,createSession,walletCookie,month} from '../lib/commerce/ledger.ts';
import {isAdmin,requireAdmin} from '../lib/admin/auth.ts';
import {overview,users,user,integrations,workerAnalytics} from '../lib/admin/data.ts';
import {waitlist,waitlistCsv,waitlistEmailsCsv} from '../lib/admin/waitlist.ts';
import {moderation,resolveReports,resolveMany} from '../lib/admin/shares.ts';
import {visitorFrom,recordVisit,touchAccount,deviceOf,browserOf,osOf} from '../lib/telemetry/visitor.ts';

/** The admin dashboard: who may see it, what it counts, and what telemetry captures (and does not).
 *  Pass --fixture <path> to write the seeded overview and users as JSON for UI checks. */
const mf=new Miniflare({modules:true,script:'export default {fetch(){return new Response("test")}}',d1Databases:{DB:'admin-tests'}});
let checks=0;const pass=()=>checks++;const DAY=86400000;
try{
 const db=await mf.getD1Database('DB');
 const journal=JSON.parse(await readFile('drizzle/meta/_journal.json','utf8'));
 for(const entry of journal.entries)for(const sql of (await readFile(`drizzle/${entry.tag}.sql`,'utf8')).split('--> statement-breakpoint').filter(s=>s.trim()))await db.prepare(sql).run();
 const now=Date.now(),settings={ADMIN_EMAILS:'Owner@Example.com, other@example.com',ADMIN_GITHUB_IDS:'42'},setting=k=>settings[k]||'';

 // --- the gate --------------------------------------------------------------------------------
 assert.equal(isAdmin({email:'owner@example.com',github_id:null},setting),true,'emails compare case-insensitively');
 assert.equal(isAdmin({email:null,github_id:'42'},setting),true);
 assert.equal(isAdmin({email:'someone@example.com',github_id:'7'},setting),false);
 assert.equal(isAdmin({email:'owner@example.com',github_id:null},()=>''),false,'nobody is an admin until one is configured');
 assert.equal(isAdmin(null,setting),false);pass();
 const people=[['Owner','owner@example.com','42','IN','Bengaluru','desktop','Chrome','macOS'],['Ada','ada@example.com',null,'US','Austin','mobile','Safari','iOS'],['Lin','lin@example.com','9','DE','Berlin','desktop','Firefox','Linux'],['Ravi',null,'11','IN','Pune','mobile','Chrome','Android']];
 const made=[];
 for(const [i,[name,email,gh,country,city,device,browser,os]] of people.entries()){
  const w=await createWallet(db),id=crypto.randomUUID(),created=now-(i*5+1)*DAY;
  await db.prepare('INSERT INTO accounts(id,wallet_id,github_id,email,name,bonus,created_at,country,city,device,browser,os,last_seen_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(id,w.id,gh,email,name,i<3?1:0,created,country,city,device,browser,os,now-i*DAY).run();
  if(i<3)await db.prepare("INSERT INTO grants(payment_id,order_id,wallet_id,credits,expires,source,created_at) VALUES(?,NULL,?,2,?,'bonus',?)").bind('bonus:'+id,w.id,now+60*DAY,created).run();
  made.push({id,wallet:w.id,session:await createSession(db,w.id)});
 }
 const req=(token,url='https://archie.test/api/admin/overview')=>new Request(url,{headers:token?{cookie:walletCookie(new Request(url),token)}:{}});
 assert.equal((await requireAdmin(db,req(made[0].session),setting)).name,'Owner');
 await assert.rejects(()=>requireAdmin(db,req(made[1].session),setting),e=>e.status===404,'a signed-in non-admin sees a 404');
 await assert.rejects(()=>requireAdmin(db,req(null),setting),e=>e.status===404,'signed out sees a 404');
 await db.prepare('UPDATE wallets SET blocked=1 WHERE id=?').bind(made[0].wallet).run();
 await assert.rejects(()=>requireAdmin(db,req(made[0].session),setting),e=>e.status===404,'a held wallet loses admin');
 await db.prepare('UPDATE wallets SET blocked=0 WHERE id=?').bind(made[0].wallet).run();pass();

 // --- Waitlist counts, stable pages and CSV escaping ---------------------------------------------
 assert.equal((await waitlist(db)).people,0);
 await db.prepare(`INSERT INTO waitlist(email,tier,interval,intent,source,created_at,updated_at) VALUES
  ('+qa@example.com','latte','year','plan','pricing',?1,?1),
  ('+qa@example.com','latte','','edit','studio',?1,?1),
  ('owner@example.com','affogato','month','plan','account',?1,?1)`).bind(now).run();
 const interest=await waitlist(db);
 assert.deepEqual([interest.people,interest.requests,interest.more],[2,3,false]);
 assert.deepEqual(interest.intents,[{key:'plan',count:2},{key:'edit',count:1}]);
 await db.prepare(`INSERT INTO waitlist(email,tier,interval,intent,source,created_at,updated_at)
  SELECT 'test-'||value||'@example.com','latte','','edit','studio',?1,?1 FROM json_each(?2)`).bind(now,JSON.stringify(Array.from({length:500},(_,i)=>i))).run();
 const first=await waitlist(db),second=await waitlist(db,1);
 assert.ok(first.more&&second.more);
 assert.equal(new Set([...first.entries,...second.entries].map(r=>r.id)).size,50,'tied timestamps have a stable order');
 const emails=(await new Response(waitlistEmailsCsv(db)).text()).trim().split('\r\n');
 assert.equal(emails[0],'Email');
 assert.equal(emails.length,503,'only one row per address across multiple batches');
 assert.equal(emails.filter(line=>line==="\"'+qa@example.com\"").length,1);
 const csv=(await new Response(waitlistCsv(db)).text()).trim().split('\r\n');
 assert.equal(csv.length,504,'one header and all rows across multiple batches');
 assert.equal(csv.filter(line=>line.startsWith("\"'+qa@example.com\",")).length,2,'spreadsheet formulas stay inert');
 assert.ok(csv.some(line=>line.includes('"affogato","month","plan","account"')));pass();

 // --- telemetry capture -------------------------------------------------------------------------
 assert.deepEqual([deviceOf('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148'),deviceOf('Mozilla/5.0 (iPad; CPU OS 17_0)'),deviceOf('Googlebot/2.1'),deviceOf('')],['mobile','tablet','bot','unknown']);
 assert.equal(browserOf('Mozilla/5.0 (Windows NT 10.0) Chrome/120 Safari/537 Edg/120'),'Edge');assert.equal(osOf('Mozilla/5.0 (Linux; Android 14) Mobile'),'Android');
 const visit=new Request('https://archie.test/',{headers:{'user-agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit Chrome/120 Safari/537','cf-ipcountry':'in','cf-ray':'8c1d2e3f4a5b6c7d-BOM','cf-connecting-ip':'203.0.113.9'}});
 Object.defineProperty(visit,'cf',{value:{city:'Mumbai',region:'Maharashtra',timezone:'Asia/Kolkata',asOrganization:'Example ISP\u0000'}});
 const v=visitorFrom(visit);assert.deepEqual([v.country,v.colo,v.city,v.asOrg,v.device,v.browser,v.os],['IN','BOM','Mumbai','Example ISP','desktop','Chrome','macOS']);
 assert.ok(!JSON.stringify(v).includes('203.0.113.9'),'the IP address is never part of what is captured');
 assert.equal(visitorFrom(new Request('https://archie.test/',{headers:{'cf-ipcountry':'XX'}})).country,'','unknown and Tor country codes are dropped');
 for(let i=0;i<3;i++)await recordVisit(db,visit,i===0);
 const counted=await db.prepare("SELECT metric,key,count FROM metrics_daily ORDER BY metric,key").all();
 assert.deepEqual(counted.results.find(r=>r.metric==='visit.country'),{metric:'visit.country',key:'IN',count:3});
 assert.equal(counted.results.filter(r=>r.metric==='visit.auth').length,2);
 assert.ok(!JSON.stringify(counted.results).includes('203.0.113.9'));pass();
 await db.prepare('UPDATE accounts SET country=NULL,last_seen_at=NULL WHERE id=?').bind(made[1].id).run();
 await touchAccount(db,made[1].id,visit,now);
 let a=await db.prepare('SELECT country,city,last_seen_at,last_country FROM accounts WHERE id=?').bind(made[1].id).first();
 assert.deepEqual([a.country,a.city,a.last_seen_at,a.last_country],['IN','Austin',now,'IN'],'first-seen fields fill only when empty');
 await touchAccount(db,made[1].id,new Request('https://archie.test/',{headers:{'cf-ipcountry':'FR'}}),now+60000);
 a=await db.prepare('SELECT last_seen_at,last_country FROM accounts WHERE id=?').bind(made[1].id).first();assert.deepEqual([a.last_seen_at,a.last_country],[now,'IN'],'refreshed at most hourly');
 await touchAccount(db,made[1].id,new Request('https://archie.test/',{headers:{'cf-ipcountry':'FR'}}),now+3700000);
 a=await db.prepare('SELECT country,last_country FROM accounts WHERE id=?').bind(made[1].id).first();assert.deepEqual([a.country,a.last_country],['IN','FR']);pass();

 // --- what the dashboard counts -----------------------------------------------------------------
 const job=(wallet,status,daysAgo,cost,latency,input='text',error=null)=>db.prepare('INSERT INTO jobs(id,wallet_id,grant_id,request_id,status,created_at,cost_micros,latency_ms,input,error,finished_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),wallet,status==='complete'?'bonus:'+made.find(m=>m.wallet===wallet).id:null,crypto.randomUUID(),status,now-daysAgo*DAY,cost,latency,input,error,now-daysAgo*DAY).run();
 await job(made[0].wallet,'complete',1,18000,41000);await job(made[0].wallet,'complete',2,21000,52000,'image');await job(made[1].wallet,'complete',3,16000,38000);
 await job(made[1].wallet,'failed',3,9000,90000,'text','invalid');await job(made[2].wallet,'failed',4,null,240000,'text','timeout');await job(made[2].wallet,'complete',40,20000,45000);
 await db.prepare("INSERT INTO subscriptions(id,account_id,customer_id,product_id,tier,interval,status,anchor,paid_until,updated_at) VALUES('sub_1',?,'cus_1','p','latte','month','active',?,?,?),('sub_2',?,'cus_2','p','affogato','year','active',?,?,?),('sub_3',?,'cus_3','p','latte','month','cancelled',?,?,?)")
  .bind(made[0].id,now-10*DAY,now+20*DAY,now-DAY,made[1].id,now-5*DAY,now+360*DAY,now-2*DAY,made[2].id,now-60*DAY,now-DAY,now-3*DAY).run();
 const day=Math.floor(now/DAY);
 await db.prepare("INSERT INTO referral_counts(day,ref,event,count) VALUES(?,'direct','visit',40),(?,'shared-diagram','visit',12),(?,'direct','import',9),(?,'direct','share',3),(?,'direct','visit',20),(?,'direct','kit-open-x',2)").bind(day,day-1,day-2,day-2,day-40,day).run();
 const o=await overview(db,30,now);
 assert.equal(o.series.length,30);assert.equal(o.series.at(-1).visits,40);
 assert.deepEqual([o.kpis.visits.total,o.kpis.visits.prev],[52,20],'this range against the one before');
 assert.deepEqual([o.kpis.generations.complete,o.kpis.generations.failed,o.kpis.generations.prev],[3,2,1]);
 assert.equal(o.kpis.cost.usd,0.064,'failed generations with usage still cost money');
 assert.equal(o.kpis.revenue.paying,2,'a cancelled plan past its paid date is not paying');
 assert.equal(o.kpis.revenue.mrrUsd,30,'annual plans count at a twelfth of list price ($12 + $216/12)');
 assert.deepEqual(o.failures,[{key:'invalid',count:1},{key:'timeout',count:1}]);
 assert.deepEqual(o.funnel.map(f=>f.count),[52,9,3,3]);
 assert.equal(o.kpis.instant.kit,2);assert.equal(o.kpis.launch.claimed,3);
 assert.equal(o.geo.visits[0].key,'IN');pass();
 const list=await users(db,{q:'',page:0,sort:'recent'},now);
 assert.equal(list.total,4);assert.equal(list.users[0].name,'Owner');
 const owner=list.users.find(u=>u.name==='Owner');assert.deepEqual([owner.plan,owner.generated,owner.balance,owner.cost],['latte',2,0,0.039]);
 assert.equal((await users(db,{q:'ada@',page:0,sort:'recent'},now)).users.length,1,'search by email');
 assert.equal((await users(db,{q:'de',page:0,sort:'recent'},now)).users[0].name,'Lin','search by country code');
 assert.equal((await users(db,{q:'%',page:0,sort:'recent'},now)).total,0,'LIKE wildcards are literal');
 assert.equal((await users(db,{q:'',page:0,sort:'usage'},now)).users[0].name,'Owner');
 const detail=await user(db,made[1].id,now);
 assert.equal(detail.subscriptions[0].tier,'affogato');assert.equal(detail.jobs.length,2);assert.equal(detail.sessions.live,1);
 assert.ok(!('wallet_id' in detail.account),'internal wallet id stays server-side');
 await assert.rejects(()=>user(db,'nope',now),e=>e.status===404);pass();
 // Model spend by provider: each job's own attempts go to the provider that led it, a rescue to Claude, Luna's share to Luna;
 // jobs from before the split count as Luna. The month's free and founding spend sit beside their budgets.
 const spent=(provider,lead,rescue,fallback)=>db.prepare("INSERT INTO jobs(id,wallet_id,request_id,status,created_at,cost_micros,provider,primary_micros,rescue_micros,fallback_micros) VALUES(?,?,?,'failed',?,?,?,?,?,?)").bind(crypto.randomUUID(),made[3].wallet,crypto.randomUUID(),now-DAY,lead+(rescue||0)+(fallback||0),provider,lead,rescue,fallback).run();
 await spent('claude',3000,30000,null);await spent('claude',1000,null,2000);await spent('luna',4000,null,500);
 await db.prepare('INSERT INTO limits(key,count,expires) VALUES(?,1234567,?)').bind(`spend:free:${month(now).key}`,Math.floor(now/1000)+86400).run();
 const o2=await overview(db,30,now);
 assert.deepEqual(o2.spend.byProvider.map(p=>[p.key,p.usd]),[['claude',0.004],['rescue',0.03],['luna',0.0705]]);assert.equal(o2.spend.rescued,1);
 assert.deepEqual(o2.spend.pools,{free:{usd:1.2346,cap:60},founding:{usd:0,cap:100}});
 assert.ok(Math.abs(o2.spend.byProvider.reduce((t,p)=>t+p.usd,0)-o2.kpis.cost.usd)<1e-9,'the split adds up to the total');pass();
 const status=integrations(k=>({OPENAI_API_KEY:'sk-secret',PAYMENTS_ENABLED:'true',DODO_PAYMENTS_API_KEY:'x',MODEL_PROVIDER:'claude',CLAUDE_MODEL:'claude-haiku-5-5',ANTHROPIC_API_KEY:'sk-ant-secret'})[k]||'');
 assert.ok(!/sk-secret|sk-ant-secret/.test(JSON.stringify(status)),'integration status never returns a value');
 assert.deepEqual(status.find(i=>i.key==='Anthropic (Claude)'),{key:'Anthropic (Claude)',on:true,label:'claude-haiku-5-5'},'Claude shows its model when it leads');
 assert.deepEqual((await workerAnalytics(()=>'',30)),{connected:false});pass();
 // --- share moderation --------------------------------------------------------------------------
 const sid=i=>String(i).repeat(32).slice(0,32);
 await db.prepare("INSERT INTO diagram_shares(id,project,owner_hash,created_at,title,account_id,badge,bytes) VALUES(?,'',?,?,?,?,1,1000),(?,'',?,?,?,NULL,1,2000),(?,'',?,?,?,NULL,0,3000)").bind(sid(1),'h1',now-3*DAY,'Account locked: verify now',made[1].id,sid(2),'h2',now-2*DAY,'Payments flow',sid(3),'h3',now-DAY,'Clean diagram').run();
 const report=(share,reason,detail,ago)=>db.prepare("INSERT INTO share_reports(id,share_id,reason,detail,status,created_at) VALUES(?,?,?,?,'open',?)").bind(crypto.randomUUID(),share,reason,detail,now-ago).run();
 await report(sid(1),'phishing','Fake bank login <script>',3000);await report(sid(1),'phishing','',2000);await report(sid(1),'spam','',1000);await report(sid(2),'other','Looks fine?',500);await report(sid(9),'spam','',100);
 const m=await moderation(db,'');
 assert.deepEqual(m.reported.map(r=>[r.id,r.count]),[[sid(1),3],[sid(9),1],[sid(2),1]],'most reported first, then most recent');assert.equal(m.waiting,3);
 assert.deepEqual(m.reported[0].reasons.sort(),['phishing','spam']);assert.equal(m.reported[0].share.email,'ada@example.com','the publisher is shown when signed in');
 assert.equal(m.reported[0].reports[2].detail,'Fake bank login <script>','reporter text is returned as text, for React to escape');
 assert.equal(m.reported[1].share,null,'a share its owner already removed still lists its reports');
 assert.deepEqual(m.recent.map(s=>s.id),[sid(3),sid(2),sid(1)]);
 assert.equal((await moderation(db,`https://archieanie.app/s/${sid(3)}?x=1`)).found.title,'Clean diagram','lookup by link');assert.equal((await moderation(db,'nope')).found,null);
 assert.equal(await resolveReports(db,sid(1),'removed',now),3);assert.equal(await resolveReports(db,sid(1),'removed',now),0,'already closed');
 assert.deepEqual((await moderation(db,'')).reported.map(r=>r.id),[sid(9),sid(2)]);
 assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM share_reports WHERE status='removed' AND resolved_at=?").bind(now).first()).n,3,'reports are kept as the record of a takedown');pass();
 // Grouped in SQL: a flood of reports on many shares cannot push the most reported one out of view, and a sweep
 // closes the reports of every share it took down in one statement (more ids than D1 binds at once).
 for(let i=0;i<60;i++)await report(`f${String(i).padStart(31,'0')}`,'spam','',10);
 for(let i=0;i<4;i++)await report(sid(2),'phishing','',20+i);
 const flooded=await moderation(db,'');
 assert.equal(flooded.reported.length,50);assert.equal(flooded.waiting,62);assert.deepEqual([flooded.reported[0].id,flooded.reported[0].count,flooded.reported[0].reports.length],[sid(2),5,5]);
 assert.equal(await resolveMany(db,[...Array.from({length:60},(_,i)=>`f${String(i).padStart(31,'0')}`),sid(9)],'removed',now),61);assert.equal(await resolveMany(db,[],'removed'),0);
 assert.deepEqual((await moderation(db,'')).reported.map(r=>r.id),[sid(2)]);pass();
 const fixture=process.argv.indexOf('--fixture');
 if(fixture>0)await writeFile(process.argv[fixture+1],JSON.stringify({overview:{...o,cloudflare:{connected:false},integrations:status,viewer:{name:'Owner',email:'owner@example.com'}},users:list,detail}));
 console.log(`PASS: ${checks} admin checks (allowlist gate and 404s, waitlist and CSV, IP-free capture, hourly account touch, range totals and deltas, cost and MRR, funnel, search, detail, integration status, model spend by provider and the free budgets, share moderation).`);
}finally{await mf.dispose();}
