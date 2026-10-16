import {tiers,launch,paidTiers,ai,type PaidTier} from '../commerce/offer.ts';
import {liveSql,balanceSql,poolSpend} from '../commerce/ledger.ts';
import {selling} from '../commerce/subscriptions.ts';
import {HttpError} from '../security/http.ts';
import {claudeFrom} from '../architecture/claude.ts';

/** Everything the admin dashboard reads. Each query is bounded by a date range or a page size, and
 *  results are aggregates except in the users view, which only admins can reach (lib/admin/auth). */
const DAY=86400000;
export const RANGES=[7,30,90] as const;
export type Range=(typeof RANGES)[number];
export const rangeOf=(v:string|null):Range=>RANGES.find(r=>String(r)===v)??30;
const dayOf=(ms:number)=>Math.floor(ms/DAY);
const pct=(values:number[],p:number)=>{if(!values.length)return null;const s=[...values].sort((a,b)=>a-b);return s[Math.min(s.length-1,Math.floor(p*(s.length-1)+.5))];};
const rows=async<T>(q:D1PreparedStatement)=>(await q.all<T>()).results;
/** A list price per month, in US dollars: the annual plan counts at a twelfth. Discount codes mean
 *  what Dodo actually collects can be lower; this is labelled an estimate. */
export const monthlyList=(tier:PaidTier,interval:string)=>interval==='year'?tiers[tier].usd.year/12:tiers[tier].usd.month;

export async function overview(db:D1Database,range:Range,now=Date.now()){
 const today=dayOf(now),from=today-range+1,prevFrom=from-range,fromMs=from*DAY,prevMs=prevFrom*DAY;
 const [accounts,visits,events,jobs,prevJobs,grants,subs,metrics,accountGeo,sources,failures,recentSubs,holds,shares,pools]=await Promise.all([
  db.prepare(`SELECT COUNT(*) AS total,SUM(created_at>=?) AS fresh,SUM(created_at>=? AND created_at<?) AS prev,SUM(last_seen_at>=?) AS active,SUM(github_id IS NOT NULL) AS github,SUM(email IS NOT NULL) AS email,SUM(bonus) AS bonus FROM accounts`).bind(fromMs,prevMs,fromMs,fromMs).first<{total:number;fresh:number;prev:number;active:number;github:number;email:number;bonus:number}>(),
  rows<{day:number;count:number}>(db.prepare(`SELECT day,SUM(count) AS count FROM referral_counts WHERE event='visit' AND day>=? GROUP BY day`).bind(prevFrom)),
  rows<{event:string;count:number;prev:number}>(db.prepare(`SELECT event,SUM(CASE WHEN day>=? THEN count ELSE 0 END) AS count,SUM(CASE WHEN day<? THEN count ELSE 0 END) AS prev FROM referral_counts WHERE day>=? GROUP BY event`).bind(from,from,prevFrom)),
  rows<{day:number;status:string;input:string|null;cost:number|null;latency:number|null;error:string|null;provider:string|null;lead:number|null;rescue:number|null;fallback:number|null}>(db.prepare(`SELECT created_at/${DAY} AS day,status,input,cost_micros AS cost,latency_ms AS latency,error,provider,primary_micros AS lead,rescue_micros AS rescue,fallback_micros AS fallback FROM jobs WHERE created_at>=? LIMIT 20000`).bind(fromMs)),
  db.prepare(`SELECT SUM(status='complete') AS complete,COALESCE(SUM(cost_micros),0) AS cost FROM jobs WHERE created_at>=? AND created_at<?`).bind(prevMs,fromMs).first<{complete:number;cost:number}>(),
  rows<{source:string;credits:number}>(db.prepare(`SELECT source,SUM(credits) AS credits FROM grants WHERE created_at>=? GROUP BY source`).bind(fromMs)),
  rows<{tier:PaidTier;interval:string;status:string;live:number;n:number}>(db.prepare(`SELECT tier,interval,status,${liveSql(now).replace(/\bs\./g,'')} AS live,COUNT(*) AS n FROM subscriptions GROUP BY tier,interval,status,live`)),
  rows<{metric:string;key:string;count:number}>(db.prepare(`SELECT metric,key,SUM(count) AS count FROM metrics_daily WHERE day>=? GROUP BY metric,key ORDER BY count DESC`).bind(from)),
  rows<{country:string;n:number}>(db.prepare(`SELECT COALESCE(country,'unknown') AS country,COUNT(*) AS n FROM accounts GROUP BY 1 ORDER BY n DESC LIMIT 12`)),
  rows<{ref:string;count:number}>(db.prepare(`SELECT ref,SUM(count) AS count FROM referral_counts WHERE event='visit' AND day>=? GROUP BY ref ORDER BY count DESC`).bind(from)),
  rows<{error:string;n:number}>(db.prepare(`SELECT COALESCE(error,'unrecorded') AS error,COUNT(*) AS n FROM jobs WHERE status='failed' AND created_at>=? GROUP BY 1 ORDER BY n DESC,1`).bind(fromMs)),
  rows<{id:string;tier:string;interval:string;status:string;updated_at:number;paid_until:number;name:string;email:string|null;account_id:string}>(db.prepare(`SELECT s.id,s.tier,s.interval,s.status,s.updated_at,s.paid_until,a.name,a.email,a.id AS account_id FROM subscriptions s JOIN accounts a ON a.id=s.account_id ORDER BY s.updated_at DESC LIMIT 8`)),
  db.prepare(`SELECT COUNT(*) AS n FROM payment_holds`).first<{n:number}>(),
  db.prepare(`SELECT COUNT(*) AS total,SUM(created_at>=?) AS fresh FROM diagram_shares`).bind(fromMs).first<{total:number;fresh:number}>(),
  poolSpend(db,now),
 ]);
 const signups=await rows<{day:number;n:number}>(db.prepare(`SELECT created_at/${DAY} AS day,COUNT(*) AS n FROM accounts WHERE created_at>=? GROUP BY 1`).bind(fromMs));
 const eventDays=await rows<{day:number;event:string;count:number}>(db.prepare(`SELECT day,event,SUM(count) AS count FROM referral_counts WHERE day>=? AND event IN ('import','share','generate') GROUP BY day,event`).bind(from));

 // Daily series, one row per day, zero-filled so gaps read as zero rather than as missing.
 const series=Array.from({length:range},(_,i)=>({day:from+i,date:new Date((from+i)*DAY).toISOString().slice(0,10),visits:0,signups:0,generated:0,failed:0,imports:0,shares:0,costUsd:0}));
 const at=(d:number)=>series[d-from];
 visits.forEach(v=>{const r=v.day>=from?at(v.day):undefined;if(r)r.visits=v.count;});
 signups.forEach(s=>{const r=at(s.day);if(r)r.signups=s.n;});
 eventDays.forEach(e=>{const r=at(e.day);if(!r)return;if(e.event==='import')r.imports=e.count;if(e.event==='share')r.shares=e.count;});
 jobs.forEach(j=>{const r=at(j.day);if(!r)return;if(j.status==='complete')r.generated++;if(j.status==='failed')r.failed++;r.costUsd+=(j.cost||0)/1e6;});
 series.forEach(r=>r.costUsd=Math.round(r.costUsd*10000)/10000);

 const done=jobs.filter(j=>j.status==='complete'),failed=jobs.filter(j=>j.status==='failed'),latencies=done.map(j=>j.latency).filter((x):x is number=>typeof x==='number');
 const cost=jobs.reduce((s,j)=>s+(j.cost||0),0)/1e6,visitTotal=visits.filter(v=>v.day>=from).reduce((s,v)=>s+v.count,0),visitPrev=visits.filter(v=>v.day<from).reduce((s,v)=>s+v.count,0);
 const ev=(name:string)=>events.find(e=>e.event===name)||{count:0,prev:0};
 const live=subs.filter(s=>s.live);
 const mrr=live.reduce((s,x)=>s+monthlyList(x.tier,x.interval)*x.n,0);
 const group=(metric:string,limit=8)=>{const list=metrics.filter(m=>m.metric===metric);const top=list.slice(0,limit),rest=list.slice(limit).reduce((s,m)=>s+m.count,0);return rest?[...top.map(({key,count})=>({key,count})),{key:'Other',count:rest}]:top.map(({key,count})=>({key,count}));};
 const kit=events.filter(e=>e.event.startsWith('kit-')).reduce((s,e)=>s+e.count,0);
 // Model spend by provider: a job's own attempts go to the provider that led it, a rescue to Claude, and Luna's share
 // of a job Claude led to Luna. Jobs from before the split was recorded ran on Luna alone.
 const split=jobs.reduce((t,j)=>{if(!j.provider){t.luna+=j.cost||0;return t;}t[j.provider==='claude'?'claude':'luna']+=j.lead||0;t.rescue+=j.rescue||0;t.luna+=j.fallback||0;return t;},{claude:0,rescue:0,luna:0});
 const four=(usd:number)=>Math.round(usd*10000)/10000;
 return {
  range,generatedAt:now,
  kpis:{
   accounts:{total:accounts?.total||0,fresh:accounts?.fresh||0,prev:accounts?.prev||0,active:accounts?.active||0,github:accounts?.github||0,email:accounts?.email||0},
   visits:{total:visitTotal,prev:visitPrev},
   generations:{complete:done.length,failed:failed.length,prev:prevJobs?.complete||0,successRate:done.length+failed.length?done.length/(done.length+failed.length):null,imageShare:jobs.length?jobs.filter(j=>j.input==='image').length/jobs.length:null},
   cost:{usd:Math.round(cost*10000)/10000,prevUsd:Math.round((prevJobs?.cost||0)/100)/10000,perDiagram:done.length?cost/done.length:null,p50Ms:pct(latencies,.5),p95Ms:pct(latencies,.95)},
   revenue:{mrrUsd:Math.round(mrr*100)/100,paying:live.reduce((s,x)=>s+x.n,0),holds:holds?.n||0},
   launch:{claimed:accounts?.bonus||0,pool:launch.accounts,remaining:Math.max(0,launch.accounts-(accounts?.bonus||0))},
   instant:{imports:ev('import').count,importsPrev:ev('import').prev,shares:ev('share').count,sharesTotal:shares?.total||0,kit},
   credits:{granted:grants.reduce((s,g)=>s+g.credits,0),bySource:grants,used:done.length},
  },
  series,
  funnel:[{step:'Visited',count:visitTotal},{step:'Instant diagram',count:ev('import').count},{step:'AI diagram',count:done.length},{step:'Shared',count:ev('share').count}],
  sources:sources.map(s=>({key:s.ref,count:s.count})),
  geo:{visits:group('visit.country',10),accounts:accountGeo.map(a=>({key:a.country,count:a.n})),colos:group('visit.colo',8)},
  devices:{device:group('visit.device'),browser:group('visit.browser',6),os:group('visit.os',6),auth:group('visit.auth')},
  subscriptions:{byPlan:paidTiers.flatMap(t=>(['month','year'] as const).map(i=>({tier:t,interval:i,live:live.filter(s=>s.tier===t&&s.interval===i).reduce((n,s)=>n+s.n,0)}))),byStatus:Object.entries(subs.reduce<Record<string,number>>((m,s)=>{m[s.status]=(m[s.status]||0)+s.n;return m;},{})).map(([key,count])=>({key,count})),recent:recentSubs},
  failures:failures.map(f=>({key:f.error,count:f.n})),
  spend:{byProvider:[{key:'claude',label:'Claude',usd:four(split.claude/1e6)},{key:'rescue',label:'Claude rescue',usd:four(split.rescue/1e6)},{key:'luna',label:'GPT-6 Luna',usd:four(split.luna/1e6)}],
   rescued:jobs.filter(j=>(j.rescue||0)>0).length,pools:{free:{usd:four(pools.free),cap:ai.freePoolUsdMonth},founding:{usd:four(pools.founding),cap:ai.foundingPoolUsdMonth}}},
 };
}

export type UserRow={id:string;name:string;email:string|null;github:number;plan:string;interval:string|null;status:string|null;balance:number;generated:number;cost:number;country:string|null;city:string|null;device:string|null;browser:string|null;os:string|null;created_at:number;last_seen_at:number|null;blocked:number;bonus:number};
export async function users(db:D1Database,{q,page,sort}:{q:string;page:number;sort:string},now=Date.now()){
 const size=25,offset=Math.max(0,Math.min(400,page))*size,term=q.trim().slice(0,80);
 const where=term?`WHERE a.name LIKE ?1 ESCAPE '\\' OR a.email LIKE ?1 ESCAPE '\\' OR a.id=?2 OR a.country=?3`:'';
 const like=`%${term.replace(/[\\%_]/g,m=>'\\'+m)}%`;
 const order=sort==='active'?'a.last_seen_at IS NULL,a.last_seen_at DESC':sort==='usage'?'generated DESC':sort==='cost'?'cost DESC':'a.created_at DESC';
 const live=liveSql(now);
 const list=await db.prepare(`SELECT a.id,a.name,a.email,a.github_id IS NOT NULL AS github,a.country,a.city,a.device,a.browser,a.os,a.created_at,a.last_seen_at,a.bonus,w.blocked,
  ${balanceSql(now)} AS balance,
  (SELECT COUNT(*) FROM jobs j WHERE j.wallet_id=w.id AND j.status='complete') AS generated,
  (SELECT COALESCE(SUM(j.cost_micros),0) FROM jobs j WHERE j.wallet_id=w.id)/1e6 AS cost,
  (SELECT s.tier FROM subscriptions s WHERE s.account_id=a.id AND ${live} ORDER BY CASE s.tier WHEN 'affogato' THEN 0 ELSE 1 END LIMIT 1) AS plan,
  (SELECT s.interval FROM subscriptions s WHERE s.account_id=a.id AND ${live} ORDER BY CASE s.tier WHEN 'affogato' THEN 0 ELSE 1 END LIMIT 1) AS interval,
  (SELECT s.status FROM subscriptions s WHERE s.account_id=a.id ORDER BY s.updated_at DESC LIMIT 1) AS status
  FROM accounts a JOIN wallets w ON w.id=a.wallet_id ${where} ORDER BY ${order} LIMIT ${size+1} OFFSET ${offset}`)
  .bind(...(term?[like,term,term.toUpperCase()]:[])).all<UserRow>();
 const found=list.results.map(u=>({...u,plan:u.plan||'espresso'}));
 const total=await db.prepare(`SELECT COUNT(*) AS n FROM accounts a ${where}`).bind(...(term?[like,term,term.toUpperCase()]:[])).first<{n:number}>();
 return {users:found.slice(0,size),more:found.length>size,page,total:total?.n||0};
}

export async function user(db:D1Database,id:string,now=Date.now()){
 if(!/^[0-9a-f-]{36}$/i.test(id))throw new HttpError(404,'Not found.');
 const account=await db.prepare(`SELECT a.*,w.blocked,w.created_at AS wallet_created,${balanceSql(now)} AS balance FROM accounts a JOIN wallets w ON w.id=a.wallet_id WHERE a.id=?`).bind(id).first<Record<string,unknown>&{wallet_id:string}>();
 if(!account)throw new HttpError(404,'Not found.');
 const w=account.wallet_id;
 const [sessions,subs,grants,jobs]=await Promise.all([
  db.prepare('SELECT COUNT(*) AS live,MAX(created_at) AS latest FROM sessions WHERE wallet_id=? AND expires>?').bind(w,now).first<{live:number;latest:number|null}>(),
  rows(db.prepare('SELECT id,tier,interval,status,anchor,paid_until,updated_at FROM subscriptions WHERE account_id=? ORDER BY updated_at DESC').bind(id)),
  rows(db.prepare(`SELECT g.payment_id AS id,g.source,g.credits,g.expires,g.created_at,(SELECT COUNT(*) FROM jobs j WHERE j.grant_id=g.payment_id AND j.status IN ('reserved','complete')) AS used FROM grants g WHERE g.wallet_id=? ORDER BY g.created_at DESC LIMIT 30`).bind(w)),
  rows(db.prepare('SELECT id,status,input,cost_micros,latency_ms,error,created_at FROM jobs WHERE wallet_id=? ORDER BY created_at DESC LIMIT 25').bind(w)),
 ]);
 const {wallet_id:_wallet,...rest}=account;void _wallet;
 return {account:rest,sessions,subscriptions:subs,grants,jobs};
}

/** Worker traffic from Cloudflare's GraphQL Analytics API: requests, errors and CPU/wall time per
 *  day. Needs an API token with Account Analytics: Read, set as CF_ANALYTICS_TOKEN. */
export async function workerAnalytics(setting:(k:string)=>string,range:Range,now=Date.now()){
 const token=setting('CF_ANALYTICS_TOKEN'),account=setting('CF_ACCOUNT_ID'),script=setting('CF_WORKER_NAME');
 if(!token||!account||!script)return {connected:false as const};
 const from=new Date(now-Math.min(range,30)*DAY).toISOString().replace(/\.\d+Z$/,'Z'),to=new Date(now).toISOString().replace(/\.\d+Z$/,'Z');
 const query=`query($a:String!,$from:Time!,$to:Time!,$s:String!){viewer{accounts(filter:{accountTag:$a}){workersInvocationsAdaptive(limit:5000,filter:{scriptName:$s,datetime_geq:$from,datetime_leq:$to},orderBy:[date_ASC]){sum{requests errors subrequests} quantiles{cpuTimeP50 cpuTimeP99 wallTimeP50 wallTimeP99} dimensions{date status}}}}}`;
 try{
  const r=await fetch('https://api.cloudflare.com/client/v4/graphql',{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({query,variables:{a:account,from,to,s:script}}),signal:AbortSignal.timeout(8000)});
  const body=await r.json() as {data?:{viewer?:{accounts?:{workersInvocationsAdaptive?:{sum:{requests:number;errors:number;subrequests:number};quantiles:{cpuTimeP50:number;cpuTimeP99:number;wallTimeP50:number;wallTimeP99:number};dimensions:{date:string;status:string}}[]}[]}};errors?:{message:string}[]|null};
  if(!r.ok||body.errors?.length)return {connected:true as const,error:body.errors?.[0]?.message||`Cloudflare returned ${r.status}.`};
  const list=body.data?.viewer?.accounts?.[0]?.workersInvocationsAdaptive||[];
  const days=new Map<string,{date:string;requests:number;errors:number;subrequests:number;cpuP50:number;cpuP99:number;wallP50:number;wallP99:number}>();
  for(const x of list){const d=days.get(x.dimensions.date)||{date:x.dimensions.date,requests:0,errors:0,subrequests:0,cpuP50:0,cpuP99:0,wallP50:0,wallP99:0};
   d.requests+=x.sum.requests;d.errors+=x.sum.errors;d.subrequests+=x.sum.subrequests;
   // Quantiles do not add; the day keeps the slowest status bucket's, a conservative read.
   d.cpuP50=Math.max(d.cpuP50,x.quantiles.cpuTimeP50/1000);d.cpuP99=Math.max(d.cpuP99,x.quantiles.cpuTimeP99/1000);d.wallP50=Math.max(d.wallP50,x.quantiles.wallTimeP50/1000);d.wallP99=Math.max(d.wallP99,x.quantiles.wallTimeP99/1000);days.set(d.date,d);}
  const byStatus=list.reduce<Record<string,number>>((m,x)=>{m[x.dimensions.status]=(m[x.dimensions.status]||0)+x.sum.requests;return m;},{});
  const series=[...days.values()];
  return {connected:true as const,series,byStatus:Object.entries(byStatus).map(([key,count])=>({key,count})),totals:{requests:series.reduce((s,d)=>s+d.requests,0),errors:series.reduce((s,d)=>s+d.errors,0),subrequests:series.reduce((s,d)=>s+d.subrequests,0),cpuP99:Math.max(0,...series.map(d=>d.cpuP99)),wallP99:Math.max(0,...series.map(d=>d.wallP99))}};
 }catch(e){return {connected:true as const,error:e instanceof Error?e.message:'Cloudflare analytics did not respond.'};}
}

/** Which integrations are switched on; values are never returned, only whether each is set. */
export const integrations=(setting:(k:string)=>string,has?:(k:string)=>boolean)=>[
 {key:'OpenAI (GPT-6 Luna)',on:!!setting('OPENAI_API_KEY')},{key:'TypeSafe verification',on:!!setting('TYPESAFE_API_KEY')},
 ...[claudeFrom(setting)].map(c=>({key:'Anthropic (Claude)',on:!!c,label:c?.model})),
 {key:'Turnstile',on:!!(setting('TURNSTILE_SITE_KEY')&&setting('TURNSTILE_SECRET_KEY'))},{key:'GitHub sign-in',on:!!(setting('GITHUB_CLIENT_ID')&&setting('GITHUB_CLIENT_SECRET'))},
 {key:'Email sign-in (Resend)',on:!!(setting('RESEND_API_KEY')&&setting('EMAIL_FROM'))},{key:'Dodo payments',on:selling(setting,has)&&!!setting('DODO_PAYMENTS_API_KEY')},
 {key:'Dodo mode',on:setting('DODO_PAYMENTS_ENVIRONMENT')==='live_mode',label:setting('DODO_PAYMENTS_ENVIRONMENT')||'unset'},{key:'Cloudflare analytics',on:!!(setting('CF_ANALYTICS_TOKEN')&&setting('CF_ACCOUNT_ID')&&setting('CF_WORKER_NAME'))},
];
