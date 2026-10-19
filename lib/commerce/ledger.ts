import {HttpError,hash,randomToken} from '../security/http.ts';
import {launch,tiers,rank,creditCap,ai,DAY_MS,type TierId} from './offer.ts';
export type Wallet={id:string;backed_up:number;blocked:number};
/** Credits live inside the pack that bought them, so the balance is counted pack by pack: what a
 *  live grant still has left, summed. Counting grants and spend separately would be wrong the
 *  moment a pack expires — its credits would leave the total while the generations it paid for
 *  stayed, and a later pack would silently cover them. A job holds the grant it was drawn from. */
const at=(now:number)=>Math.floor(Number(now))||0;
export const balanceSql=(now:number=Date.now())=>`(SELECT COALESCE(SUM(MAX(0,g.credits-(SELECT COUNT(*) FROM jobs j WHERE j.grant_id=g.payment_id AND j.status IN ('reserved','complete')))),0) FROM grants g WHERE g.wallet_id=w.id AND g.expires>${at(now)})`;
export function cookieName(request:Request){return new URL(request.url).protocol==='https:'?'__Host-aa-wallet':'aa-wallet-local';}
export function walletCookie(request:Request,token:string){return `${cookieName(request)}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=2592000${new URL(request.url).protocol==='https:'?'; Secure':''}`;}
/** `held` lets a wallet on hold through, for the pages that show its status and open Billing; spending still checks. */
export async function walletFor(db:D1Database,request:Request,held=false){
 const token=(request.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName(request)+'='))?.split('=')[1];
 if(!token||!/^[a-f0-9]{64}$/.test(token))throw new HttpError(401,'Sign in to use your credits.');
 const hashed=await hash(token),now=Date.now();
 const wallet=await db.prepare('SELECT w.id,w.backed_up,w.blocked FROM sessions s JOIN wallets w ON w.id=s.wallet_id WHERE s.hash=? AND s.expires>?').bind(hashed,now).first<Wallet>()
  ??await db.prepare('SELECT id,backed_up,blocked FROM wallets WHERE session_hash=? AND session_expires>?').bind(hashed,now).first<Wallet>();
 if(!wallet)throw new HttpError(401,'Sign in to use your credits.');
 if(wallet.blocked&&!held)throw new HttpError(403,'This wallet is on hold while a payment issue is reviewed.');return wallet;
}
export async function createWallet(db:D1Database){const session=randomToken(),recovery=randomToken(),id=crypto.randomUUID();await db.prepare('INSERT INTO wallets(id,session_hash,recovery_hash,session_expires,created_at) VALUES(?,?,?,?,?)').bind(id,await hash(session),await hash(recovery),Date.now()+2592000000,Date.now()).run();return {id,session,recovery};}
/** One row per signed-in browser, so signing in on a second device does not sign out the first. */
export const SESSION_MS=2592000000;
export async function createSession(db:D1Database,wallet:string){const token=randomToken();await db.batch([db.prepare('DELETE FROM sessions WHERE expires<?').bind(Date.now()),db.prepare('INSERT INTO sessions(hash,wallet_id,expires,created_at) VALUES(?,?,?,?)').bind(await hash(token),wallet,Date.now()+SESSION_MS,Date.now())]);return token;}
export async function endSession(db:D1Database,request:Request){const token=(request.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName(request)+'='))?.split('=')[1];if(token&&/^[a-f0-9]{64}$/.test(token)){const h=await hash(token);await db.batch([db.prepare('DELETE FROM sessions WHERE hash=?').bind(h),db.prepare('UPDATE wallets SET session_expires=0 WHERE session_hash=?').bind(h)]);}}
export async function restoreWallet(db:D1Database,recovery:unknown){
 if(typeof recovery!=='string'||!/^[a-f0-9]{64}$/.test(recovery))throw new HttpError(401,'Recovery code is invalid.');
 const session=randomToken(),next=randomToken();
 const wallet=await db.prepare('UPDATE wallets SET session_hash=?,recovery_hash=?,session_expires=?,backed_up=0 WHERE recovery_hash=? AND blocked=0 RETURNING id').bind(await hash(session),await hash(next),Date.now()+2592000000,await hash(recovery)).first<{id:string}>();
 if(!wallet)throw new HttpError(401,'Recovery code is invalid or the wallet is unavailable.');return {id:wallet.id,session,recovery:next};
}
// Reads only reserved jobs, through the partial jobs_reserved index, however many jobs have ever run.
export async function expireReservations(db:D1Database){await db.prepare("UPDATE jobs SET status='failed' WHERE status='reserved' AND created_at<?").bind(Date.now()-300000).run();}
/** How much of the launch pool is left: the first 2,000 accounts get 10 founding credits each. Counted on
 *  the grants_source index; `maxAge` lets a page view reuse this isolate's last count (the pool only
 *  fills, so a full pool is final), while the grant itself always counts inside its own insert. */
let pool:{at:number;claimed:number}|null=null;
export async function launchStatus(db:D1Database,maxAge=0){
 if(!(maxAge&&pool&&(pool.claimed>=launch.accounts||Date.now()-pool.at<maxAge))){
  const row=await db.prepare("SELECT COUNT(*) AS claimed FROM grants WHERE source='bonus'").first<{claimed:number}>();
  pool={at:Date.now(),claimed:row?.claimed||0};
 }
 return {claimed:pool.claimed,remaining:Math.max(0,launch.accounts-pool.claimed)};
}
/** The bonus is granted in the same statement that counts the pool, so it cannot be raced past. It lapses
 *  launch.days after it is granted, and sits on top of the plan's credits (creditCap never clamps it). */
export async function grantLaunchBonus(db:D1Database,account:string,wallet:string){
 const now=Date.now();
 const row=await db.prepare(`INSERT INTO grants(payment_id,order_id,wallet_id,credits,expires,source,created_at)
 SELECT ?,NULL,?,?,?,'bonus',? WHERE (SELECT COUNT(*) FROM grants WHERE source='bonus')<${launch.accounts}
 ON CONFLICT DO NOTHING RETURNING payment_id`).bind(`bonus:${account}`,wallet,launch.credits,now+launch.days*DAY_MS,now).first<{payment_id:string}>();
 if(row)await db.prepare('UPDATE accounts SET bonus=1 WHERE id=?').bind(account).run();
 return !!row;
}

/** A subscription is live while it is paid up. Past-due keeps a short grace so a delayed renewal
 *  webhook does not strand a paying customer; a cancellation keeps what was already paid for. A fully
 *  refunded or charged-back period is not paid for, until a later renewal moves paid_until past it. */
export const GRACE_MS=2*86400000;
export const liveSql=(now:number)=>`((status IN ('active','past_due') AND paid_until+${GRACE_MS}>${at(now)}) OR (status IN ('cancelled','expired') AND paid_until>${at(now)})) AND (refunded_until IS NULL OR paid_until>refunded_until)`;
export function addMonths(t:number,n:number){const d=new Date(t),day=d.getUTCDate();const x=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+n,1,d.getUTCHours(),d.getUTCMinutes(),d.getUTCSeconds(),d.getUTCMilliseconds()));const last=new Date(Date.UTC(x.getUTCFullYear(),x.getUTCMonth()+1,0)).getUTCDate();x.setUTCDate(Math.min(day,last));return x.getTime();}
/** Which monthly cycle `now` falls in, counted from the subscription's start. Annual plans refresh
 *  monthly too, so each cycle gets its own grant, keyed so it is issued exactly once. */
export function cycle(anchor:number,now:number){let k=Math.max(0,(new Date(now).getUTCFullYear()-new Date(anchor).getUTCFullYear())*12+new Date(now).getUTCMonth()-new Date(anchor).getUTCMonth()-1);while(addMonths(anchor,k+1)<=now)k++;return {k,start:addMonths(anchor,k),end:addMonths(anchor,k+1)};}
type Sub={id:string;tier:TierId;anchor:number;paid_until:number;refunded_until:number|null};
/** The UTC calendar month `t` falls in: its key (YYYYMM) and where it starts and ends. */
export const month=(t:number)=>{const d=new Date(t),y=d.getUTCFullYear(),m=d.getUTCMonth();return {key:`${y}${String(m+1).padStart(2,'0')}`,start:Date.UTC(y,m,1),end:Date.UTC(y,m+1,1)};};
/** Espresso's free monthly credits: tiers.espresso.credits for each UTC calendar month an account (signed in with
 *  GitHub, Google or an email link, so a verified identity; linked identities share it) has no live paid plan. They
 *  end with the month, so they never carry over. Keyed free:<account>:<YYYYMM> and granted by the statement that
 *  checks the plan, so racing requests issue it once; a wallet with no account gets none. Lazy, like topUp. */
export async function grantFreeMonthly(db:D1Database,wallet:string,now=Date.now()){
 const m=month(now);
 await db.prepare(`INSERT INTO grants(payment_id,order_id,wallet_id,credits,expires,source,created_at)
 SELECT 'free:'||a.id||':${m.key}',NULL,a.wallet_id,?,?,'free',? FROM accounts a WHERE a.wallet_id=? AND NOT EXISTS(SELECT 1 FROM subscriptions s WHERE s.account_id=a.id AND ${liveSql(now)})
 ON CONFLICT DO NOTHING`).bind(tiers.espresso.credits,m.end,at(now),wallet).run();
}
/** Issues this month's credits for every live subscription on the wallet's account, and the free monthly
 *  ones while there is none. Lazy and idempotent: called wherever the balance is read, so no scheduled job
 *  is needed. A month is issued only once it is paid for: it must start inside the paid period (a day's
 *  slack for Dodo's dates), so the grace after a renewal date keeps the plan on without handing out the
 *  next month unpaid. A tier change in place within a month adds only what Dodo charged for: the
 *  difference between the tiers for the part of the month left when it is first seen, and nothing for a
 *  move down. A month's grant lasts `rollover` cycles past its own end, so what is left carries over;
 *  issuing a new month trims what carried over so the plan credits stay within creditCap (founding and
 *  free credits are not plan credits and are never trimmed). A paid month in which nobody read the balance is
 *  issued with the month after it, so its credits carry over as if it had been seen. */
export async function topUp(db:D1Database,wallet:string,now=Date.now()){
 await grantFreeMonthly(db,wallet,now);
 const subs=(await db.prepare(`SELECT s.id,s.tier,s.anchor,s.paid_until,s.refunded_until FROM subscriptions s JOIN accounts a ON a.id=s.account_id WHERE a.wallet_id=? AND ${liveSql(now)}`).bind(wallet).all<Sub>()).results;
 const due=subs.filter(s=>s.tier in tiers&&tiers[s.tier].credits>0&&now>=s.anchor).map(s=>({s,c:cycle(s.anchor,now)})).filter(({s,c})=>c.start+86400000<s.paid_until);if(!due.length)return;
 // This month's grants, and last month's carried over, are all still live; those that lapsed in the last 32 days are read
 // too, so last month's grant from before credits carried over (it ended with its own cycle) still counts as issued.
 const rows=(await db.prepare(`SELECT g.payment_id,g.expires,MAX(0,g.credits-(SELECT COUNT(*) FROM jobs j WHERE j.grant_id=g.payment_id AND j.status IN ('reserved','complete'))) AS unused FROM grants g WHERE g.wallet_id=? AND g.expires>? AND g.source='subscription' ORDER BY g.expires DESC,g.created_at DESC`).bind(wallet,at(now)-32*DAY_MS).all<{payment_id:string;expires:number;unused:number}>()).results;
 const live=rows.filter(r=>r.expires>now),issued=rows.map(r=>r.payment_id);
 const todo=due.filter(({s,c})=>!issued.includes(`sub:${s.id}:${c.k}:${s.tier}`));if(!todo.length)return;
 const credits=(s:Sub,c:{k:number;start:number;end:number})=>{
  const before=Math.max(0,...issued.filter(p=>p.startsWith(`sub:${s.id}:${c.k}:`)).map(p=>tiers[p.split(':')[3] as TierId]?.credits??0));
  return before?Math.max(0,Math.ceil((tiers[s.tier].credits-before)*(c.end-now)/(c.end-c.start))):tiers[s.tier].credits;
 };
 const fresh=todo.filter(({s,c})=>!issued.some(p=>p.startsWith(`sub:${s.id}:${c.k}:`)));
 // The months a new one finds unissued within its rollover (nobody opened the site then), paid for unless refunded: issued
 // now at this tier, each lasting to its own date, before the trim.
 const missed=fresh.flatMap(({s,c})=>Array.from({length:Math.min(c.k,tiers[s.tier].rollover)},(_,i)=>c.k-1-i)
  .filter(k=>!issued.some(p=>p.startsWith(`sub:${s.id}:${k}:`))&&!(s.refunded_until&&addMonths(s.anchor,k+1)<s.refunded_until+DAY_MS))
  .map(k=>({payment_id:`sub:${s.id}:${k}:${s.tier}`,expires:addMonths(s.anchor,k+1+tiers[s.tier].rollover),unused:tiers[s.tier].credits})));
 // A new month keeps at most creditCap minus its own credits of what carried over (a plan moved down at renewal),
 // the latest-lasting first. Credits already drawn stay drawn; the trim only lowers what is left. Each live
 // subscription's own current month was paid for now, so it never counts as carried over.
 const current=subs.map(o=>`sub:${o.id}:${cycle(o.anchor,now).k}:`),carried=[...live,...missed].filter(r=>!current.some(p=>r.payment_id.startsWith(p))).sort((a,b)=>b.expires-a.expires);
 const trims=fresh.flatMap(({s,c})=>{let keep=creditCap(s.tier)-credits(s,c);
  return carried.flatMap(r=>{const kept=Math.max(0,Math.min(r.unused,keep));keep-=kept;
   return kept<r.unused?[db.prepare("UPDATE grants SET credits=MIN(credits,(SELECT COUNT(*) FROM jobs j WHERE j.grant_id=grants.payment_id AND j.status IN ('reserved','complete'))+?) WHERE payment_id=?").bind(kept,r.payment_id)]:[];});});
 const grant=(id:string,n:number,expires:number)=>db.prepare("INSERT INTO grants(payment_id,order_id,wallet_id,credits,expires,source,created_at) VALUES(?,NULL,?,?,?,'subscription',?) ON CONFLICT DO NOTHING").bind(id,wallet,n,expires,now);
 await db.batch([...missed.map(m=>grant(m.payment_id,m.unused,m.expires)),...todo.map(({s,c})=>grant(`sub:${s.id}:${c.k}:${s.tier}`,credits(s,c),addMonths(s.anchor,c.k+1+tiers[s.tier].rollover))),...trims]);
}
/** The best tier the account behind a wallet is paying for right now. */
export async function planFor(db:D1Database,wallet:string,now=Date.now()){
 const subs=(await db.prepare(`SELECT s.id,s.tier,s.interval,s.status,s.paid_until,s.customer_id FROM subscriptions s JOIN accounts a ON a.id=s.account_id WHERE a.wallet_id=? AND ${liveSql(now)}`).bind(wallet).all<{id:string;tier:TierId;interval:string;status:string;paid_until:number;customer_id:string}>()).results;
 const best=subs.sort((a,b)=>rank(b.tier)-rank(a.tier))[0];
 return best?{tier:best.tier,interval:best.interval,status:best.status,renews:best.paid_until,subscription:best.id,customer:best.customer_id}:{tier:'espresso' as TierId,interval:null,status:null,renews:null,subscription:null,customer:null};
}
export async function balance(db:D1Database,id:string){await expireReservations(db);await topUp(db,id);const row=await db.prepare(`SELECT ${balanceSql()} AS balance FROM wallets w WHERE id=?`).bind(id).first<{balance:number}>();return Math.max(0,row?.balance||0);}
/** The balance, the date the soonest of those credits runs out, and how many lapse then (`expiring`), so the
 *  wallet can say what is about to lapse rather than making someone work it out from a receipt. Grants end on
 *  different dates (this month's free or plan credits, founding ones 90 days after sign-up, carried-over ones a
 *  cycle later), so the soonest date rarely covers the whole balance. Credits are spent soonest expiry first. */
export async function creditSummary(db:D1Database,id:string){
 await expireReservations(db);const now=Date.now();await topUp(db,id,now);
 const row=await db.prepare(`WITH g AS (SELECT g.expires,MAX(0,g.credits-(SELECT COUNT(*) FROM jobs j WHERE j.grant_id=g.payment_id AND j.status IN ('reserved','complete'))) AS unused FROM grants g WHERE g.wallet_id=? AND g.expires>${at(now)}),
  soon AS (SELECT MIN(expires) AS at FROM g WHERE unused>0)
  SELECT (SELECT COALESCE(SUM(unused),0) FROM g) AS balance,(SELECT at FROM soon) AS expires,(SELECT SUM(unused) FROM g WHERE unused>0 AND expires=(SELECT at FROM soon)) AS expiring`).bind(id).first<{balance:number;expires:number|null;expiring:number|null}>();
 const remaining=Math.max(0,row?.balance||0),dated=!!remaining&&!!row?.expires&&row.expires<253402300799000;
 return {balance:remaining,expires:dated?row!.expires:null,expiring:dated?row!.expiring:null};
}
/** The service-wide safety limit, per rolling day, in two pools: free credit (founding and free monthly) and paid credit
 *  (plans and packs), so a run on free accounts can never stop a paying customer. Work that may have cost something
 *  counts: drawings in flight or finished, failures the providers billed, and attempts cut short (the visitor left,
 *  the deadline passed, the lease ran out), whose call can still be billed after we stop listening. Only an attempt
 *  that billed nothing, such as an outage or a provider account refusal, gives its place back.
 *  GENERATION_DAILY_CAP_FREE / _PAID override the defaults; 0 closes a pool, anything not a number is ignored. */
export const DAILY_CAPS={free:1000,paid:3000};
const capFrom=(value:string,fallback:number)=>value.trim()!==''&&Number(value)>=0?Math.floor(Number(value)):fallback;
export const dailyCaps=(setting:(name:string)=>string)=>({free:capFrom(setting('GENERATION_DAILY_CAP_FREE'),DAILY_CAPS.free),paid:capFrom(setting('GENERATION_DAILY_CAP_PAID'),DAILY_CAPS.paid)});
/** A failed drawing gives its credit back, so one wallet's costly failures are bounded too: past this many in a day
 *  it waits, rather than turning one credit into unlimited spend. Paid credit has more room for a provider fault. */
export const FAILED_PER_DAY={free:10,paid:40};
/** Free credit is a grant from one of these sources: the founding bonus (grantLaunchBonus) and Espresso's free
 *  monthly credits (grantFreeMonthly). A new free allowance must be listed here, or its drawings would land in the
 *  paid pool. A job with no grant is the retired one-free-run offer, and is free too. */
export const FREE_SOURCES=['bonus','free'];
/** What free AI may cost us in a UTC month, in US dollars: free monthly credits, and founding credits on accounts
 *  with no paid plan, each against its own budget (offer.ai). Once a pool has spent its budget its credits are passed
 *  over until the month ends; paid credits never wait on them, and founding credits on a paid plan never pause.
 *  The spend is kept as one counter per pool and month (limits rows spend:<pool>:<YYYYMM>, in micros), added to when
 *  a drawing is recorded, so a reservation reads two rows rather than the month's jobs. */
export const POOLS={free:ai.freePoolUsdMonth,founding:ai.foundingPoolUsdMonth};
// Whether the account behind a wallet has a live paid plan.
const paidSql=(wallet:string,now:number)=>`EXISTS(SELECT 1 FROM subscriptions s JOIN accounts a ON a.id=s.account_id WHERE a.wallet_id=${wallet} AND ${liveSql(now)})`;
// A grant whose pool has spent its budget this month is passed over: free monthly credit, or founding credit unless a plan is paid for.
type Open={free:boolean;founding:boolean};
const unpaused=(grant:string,open:Open,wallet:string,now:number)=>`(CASE ${grant}.source WHEN 'free' THEN ${+open.free} WHEN 'bonus' THEN ${open.founding?1:paidSql(wallet,now)} ELSE 1 END)`;
const spendKey=(pool:'free'|'founding',now:number)=>`spend:${pool}:${month(now).key}`;
const free=(grant:string)=>`(${grant}.source IS NULL OR ${grant}.source IN (${FREE_SOURCES.map(s=>`'${s}'`).join(',')}))`;
// A failure costs a place when it may have billed: a provider charge, or a call cut short (the visitor left, the
// deadline, a lease that ran out with nothing recorded). An outage or account refusal before any answer did not.
const costly=(job:string)=>`(${job}.cost_micros>0 OR ${job}.error IS NULL OR ${job}.error IN ('cancelled','timeout'))`;
// The day's load is kept as hourly counters, limits rows load:<pool>:<hour>: a reservation bumps one in its own batch
// and recordJob hands the place back when the attempt billed nothing. So a reservation reads 48 small rows, never
// every job of the day, which at a few thousand drawings a day would pass D1's daily read allowance on its own.
const HOUR=3600000,loadKey=(pool:'free'|'paid',hour:number)=>`load:${pool}:${String(hour).padStart(8,'0')}`;
const loadOf=(job:string,grant:string)=>`'load:'||(CASE WHEN ${free(grant)} THEN 'free' ELSE 'paid' END)||':'||printf('%08d',${job}.created_at/${HOUR})`;
type Load={free:number;paid:number};
/** Reserves a credit for one generation. `parallel` is how many may be drawing at once for this wallet (the
 *  plan's studio tabs); the count is checked inside the same insert, so parallel requests cannot race past it.
 *  A request ID holds one live job: retrying one whose earlier attempt failed (a dropped connection, an outage)
 *  draws again, while one still drawing or already drawn is refused. A refusal says which of those it was.
 *  `day` is the plan's fair use (offer.ai.fairUseDay): drawings started since midnight UTC, drawing or drawn, across
 *  every tab and device; a failure gives its place back. `pools` are the monthly free budgets above. */
export async function reserve(db:D1Database,wallet:string,requestId:unknown,parallel=1,caps=DAILY_CAPS,{day:fair,pools=POOLS}:{day?:number;pools?:{free:number;founding:number}}={}){
 if(typeof requestId!=='string'||!/^[-a-f0-9]{36}$/.test(requestId))throw new HttpError(400,'A valid generation request ID is required.');
 await expireReservations(db);const id=crypto.randomUUID(),now=Date.now(),day=now-86400000,hour=Math.floor(now/HOUR),midnight=Math.floor(now/DAY_MS)*DAY_MS;await topUp(db,wallet,now);
 const slots=Math.max(1,Math.floor(parallel));
 // The day's load in both pools, read just before the insert, so a burst can pass a limit by the few requests in
 // flight at that instant: a safety limit, not a ledger. Hourly buckets make the day 23 to 24 hours long. The month's
 // free spend comes in the same read, and is as approximate: drawings still running add theirs when they finish.
 const day0=await db.prepare("SELECT COALESCE(SUM(CASE WHEN key LIKE 'load:free:%' THEN count END),0) AS free,COALESCE(SUM(CASE WHEN key LIKE 'load:paid:%' THEN count END),0) AS paid,COALESCE(SUM(CASE WHEN key=?5 THEN count END),0) AS freeSpend,COALESCE(SUM(CASE WHEN key=?6 THEN count END),0) AS foundingSpend FROM limits WHERE key BETWEEN ?1 AND ?2 OR key BETWEEN ?3 AND ?4 OR key IN (?5,?6)")
  .bind(loadKey('free',hour-23),loadKey('free',hour),loadKey('paid',hour-23),loadKey('paid',hour),spendKey('free',now),spendKey('founding',now)).first<Load&{freeSpend:number;foundingSpend:number}>();
 const load:Load={free:day0?.free??0,paid:day0?.paid??0},superseded=`${requestId}:${id}`;
 const open:Open={free:(day0?.freeSpend??0)<pools.free*1e6,founding:(day0?.foundingSpend??0)<pools.founding*1e6};
 // A single conditional insert still serializes spend and concurrency checks in D1. It now also
 // chooses the pack to draw from — the live one expiring soonest that has a credit left — so
 // nothing lapses while a later pack is spent ahead of it. A pack whose pool is full for the day, or
 // whose monthly budget is spent, is passed over. In the same transaction, an earlier failed attempt of this request steps aside (renamed
 // <request>:<the job that replaced it>, its telemetry kept) so the retry can take the request ID, and steps
 // back if the retry is refused, so the request still reads as failed.
 const [,,bumped]=await db.batch([db.prepare("UPDATE jobs SET request_id=? WHERE wallet_id=? AND request_id=? AND status='failed'").bind(superseded,wallet,requestId),
  db.prepare(`INSERT INTO jobs(id,wallet_id,grant_id,request_id,status,created_at)
 SELECT ?,w.id,g.payment_id,?,'reserved',? FROM wallets w JOIN grants g ON g.wallet_id=w.id
 WHERE w.id=? AND w.blocked=0
 AND g.expires>${at(now)}
 AND g.credits>(SELECT COUNT(*) FROM jobs j WHERE j.grant_id=g.payment_id AND j.status IN ('reserved','complete'))
 AND (SELECT COUNT(*) FROM jobs WHERE wallet_id=w.id AND status='reserved')<?
 AND NOT EXISTS(SELECT 1 FROM jobs WHERE wallet_id=w.id AND request_id=?)
 AND (SELECT COUNT(*) FROM jobs f WHERE f.wallet_id=w.id AND f.status='failed' AND f.created_at>? AND ${costly('f')})<(CASE WHEN ${free('g')} THEN ${FAILED_PER_DAY.free} ELSE ${FAILED_PER_DAY.paid} END)
 AND (CASE WHEN ${free('g')} THEN ? ELSE ? END)
 AND ${unpaused('g',open,'w.id',now)}${fair===undefined?'':`
 AND (SELECT COUNT(*) FROM jobs d WHERE d.wallet_id=w.id AND d.created_at>=${midnight} AND d.status IN ('reserved','complete'))<${Math.floor(fair)}`}
 ORDER BY g.expires,g.created_at LIMIT 1
 RETURNING id`).bind(id,requestId,now,wallet,slots,requestId,day,load.free<caps.free?1:0,load.paid<caps.paid?1:0),
  db.prepare(`INSERT INTO limits(key,count,expires) SELECT ${loadOf('j','g')},1,? FROM jobs j LEFT JOIN grants g ON g.payment_id=j.grant_id WHERE j.id=? ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING key`).bind((hour+25)*3600,id),
  db.prepare('UPDATE jobs SET request_id=? WHERE wallet_id=? AND request_id=? AND NOT EXISTS(SELECT 1 FROM jobs WHERE id=?)').bind(requestId,wallet,superseded,id)]);
 const bump=bumped.results[0] as {key:string}|undefined;
 if(bump){const pool=bump.key.startsWith('load:free:')?'free':'paid',near=Math.ceil(caps[pool]*0.8);
  // An alert on this line warns the owner before the limit is reached (the cap is a setting, no deploy needed): once a
  // day per pool, as outages handing places back can take a pool across 80% many times.
  if(load[pool]+1>=near&&await db.prepare('INSERT INTO limits(key,count,expires) VALUES(?,1,?) ON CONFLICT(key) DO NOTHING RETURNING key').bind(`warned:load:${pool}:${Math.floor(now/86400000)}`,Math.floor(now/1000)+86400).first())
   console.warn({event:'generation_cap_near',pool,load:load[pool]+1,cap:caps[pool]});
  return id;}
 throw await refusal(db,wallet,requestId,slots,caps,load,now,open,fair);
}
/** Why a reservation was refused, read after the fact; the insert above stays the only thing that decides. */
async function refusal(db:D1Database,wallet:string,requestId:string,parallel:number,caps:Load,load:Load,now:number,open:Open,fair?:number){
 const left=`g.wallet_id=w.id AND g.expires>${at(now)} AND g.credits>(SELECT COUNT(*) FROM jobs j WHERE j.grant_id=g.payment_id AND j.status IN ('reserved','complete'))`;
 const w=await db.prepare(`SELECT w.blocked,(SELECT status FROM jobs WHERE wallet_id=w.id AND request_id=?) AS earlier,
  (SELECT COUNT(*) FROM jobs WHERE wallet_id=w.id AND status='reserved') AS drawing,
  (SELECT COUNT(*) FROM jobs f WHERE f.wallet_id=w.id AND f.status='failed' AND f.created_at>? AND ${costly('f')}) AS failed,
  (SELECT COUNT(*) FROM jobs d WHERE d.wallet_id=w.id AND d.created_at>=? AND d.status IN ('reserved','complete')) AS today,
  (SELECT ${free('g')} FROM grants g WHERE ${left} AND ${unpaused('g',open,'w.id',now)} ORDER BY g.expires,g.created_at LIMIT 1) AS free,
  EXISTS(SELECT 1 FROM grants g WHERE ${left} AND g.source='free' AND NOT ${unpaused('g',open,'w.id',now)}) AS pausedFree,
  EXISTS(SELECT 1 FROM grants g WHERE ${left} AND g.source='bonus' AND NOT ${unpaused('g',open,'w.id',now)}) AS pausedFounding
  FROM wallets w WHERE w.id=?`).bind(requestId,now-86400000,Math.floor(now/DAY_MS)*DAY_MS,wallet).first<{blocked:number;earlier:string|null;drawing:number;failed:number;today:number;free:number|null;pausedFree:number;pausedFounding:number}>();
 if(!w||w.blocked)return new HttpError(403,'This wallet is on hold while a payment issue is reviewed.','on_hold');
 // A visitor who leaves stops their drawing within a couple of seconds (generation-stream.ts), so a moment is enough.
 if(w.earlier==='reserved')return new HttpError(409,'This document is still drawing from your earlier attempt. Try again in a moment; you will not be charged twice.','in_progress');
 // Finished, but its result is no longer kept for replay: a 410 tells the studio to start a fresh request.
 if(w.earlier==='complete')return new HttpError(410,'This drawing finished earlier, but its result is no longer kept. Draw again to make a new one.','already_drawn');
 // A credit held by a drawing in another tab comes back if that drawing fails, so "busy" is the truer answer.
 if(w.drawing>=parallel)return new HttpError(409,parallel===1?'Your other diagram is still drawing. Try again when it finishes.':`All ${parallel} of your plan’s diagrams are drawing. Try again when one finishes.`,'busy');
 if(fair!==undefined&&w.today>=fair)return new HttpError(429,`${fair} AI diagrams were started on this account today, its plan’s fair use for a day, so AI drawing waits until midnight UTC. Your credits are safe, and instant sources still draw free.`,'fair_use');
 if(w.free===null){
  if(w.drawing)return new HttpError(409,'Your last credits are held by diagrams still drawing. A drawing that fails gives its credit back, so try again when they finish.','busy');
  // Only credits whose monthly budget is spent are left. Free monthly ones still end with the month, so they are not called safe.
  if(w.pausedFree)return new HttpError(503,`Free AI diagrams are paused until next month, as this month’s budget for free AI is used up${w.pausedFounding?'; founding credits too, and their 90 days keep running':''}. Instant sources still draw free, and a plan draws now.`,'free_paused');
  if(w.pausedFounding)return new HttpError(503,'Founding credits are paused until next month, as this month’s budget for them is used up; their 90 days keep running. Instant sources still draw free, and a plan draws now.','free_paused');
  return new HttpError(402,'You have no AI credits left. Instant sources still draw free.','no_credit');
 }
 const pool=w.free?'free':'paid';
 if(w.failed>=FAILED_PER_DAY[pool])return new HttpError(429,`${FAILED_PER_DAY[pool]} drawings on this account did not finish today, so AI drawing is paused for it until tomorrow. Your credits are safe, and instant sources still draw free.`,'failed_today');
 // Nothing above applies, so another request changed the wallet in between: a plain retry will do.
 if(load[pool]<caps[pool])return new HttpError(409,'Your credits changed while this was being checked. Please try again.','retry');
 // A pool set to 0 is the owner pausing it, not a limit reached.
 if(!caps[pool])return new HttpError(503,pool==='free'?'Free AI drawing is paused for now. Your credits are safe; please try again later, or choose a plan to draw now.':'AI drawing is paused for now. Your credits are safe; please try again later.','paused');
 console.error({event:'generation_cap_reached',pool,load:load[pool],cap:caps[pool]});
 return new HttpError(503,pool==='free'?'Free AI drawing has reached its safety limit for today. Your credits are safe; please try again later, or choose a plan to draw now.':'AI drawing has reached its safety limit for today. Your credits are safe; please try again in a few hours.','daily_limit');
}
/** Whether a job was drawn from no grant (the retired one-free-run launch offer). */
export async function wasFree(db:D1Database,id:string){
 const row=await db.prepare('SELECT grant_id FROM jobs WHERE id=?').bind(id).first<{grant_id:string|null}>();
 return !!row&&!row.grant_id;
}
/** Which provider led a generation and what each stage spent: the lead's own attempts (`primaryUsd`), a Claude Sonnet
 *  rescue, and GPT-6 Luna's share when Claude led (its fallback, or a picture Luna read). `model` is the model whose
 *  answer was drawn, or the lead's when none was. */
export type JobSpend={provider?:'claude'|'luna';model?:string;primaryUsd?:number;rescueUsd?:number;fallbackUsd?:number};
const micro=(usd:number|undefined)=>usd===undefined?null:Math.round(usd*1e6);
/** Cost, time and input kind of a finished generation, for the admin dashboard. Best effort. An attempt that billed
 *  nothing gives its place in the day's pool back here, once (the first record of a job is the only one), and on that
 *  record what free or founding credit spent is added to its pool's monthly budget. */
export async function recordJob(db:D1Database,id:string,f:{costUsd?:number;latencyMs:number;input:'text'|'image'|'lesson';error?:string}&JobSpend){
 const micros=micro(f.costUsd),freed=!!f.error&&!['cancelled','timeout'].includes(f.error)&&!(Number(micros)>0),now=Date.now();
 try{await db.batch([...freed?[db.prepare(`UPDATE limits SET count=MAX(0,count-1) WHERE key=(SELECT ${loadOf('j','g')} FROM jobs j LEFT JOIN grants g ON g.payment_id=j.grant_id WHERE j.id=? AND j.finished_at IS NULL)`).bind(id)]:[],
  ...Number(micros)>0?[db.prepare(`INSERT INTO limits(key,count,expires) SELECT 'spend:'||(CASE g.source WHEN 'free' THEN 'free' ELSE 'founding' END)||':'||strftime('%Y%m',j.created_at/1000,'unixepoch'),?,? FROM jobs j JOIN grants g ON g.payment_id=j.grant_id
   WHERE j.id=? AND j.finished_at IS NULL AND (g.source='free' OR g.source='bonus' AND NOT ${paidSql('j.wallet_id',now)}) ON CONFLICT(key) DO UPDATE SET count=count+excluded.count`).bind(micros,Math.floor(now/1000)+40*86400,id)]:[],
  db.prepare('UPDATE jobs SET cost_micros=?,latency_ms=?,input=?,error=?,finished_at=?,provider=?,model=?,primary_micros=?,rescue_micros=?,fallback_micros=? WHERE id=?').bind(micros,Math.round(f.latencyMs),f.input,f.error??null,now,f.provider??null,f.model??null,micro(f.primaryUsd),micro(f.rescueUsd),micro(f.fallbackUsd),id)]);}catch(e){console.error('job telemetry not recorded '+(e instanceof Error?e.message:String(e)));}
}
/** What an account's Claude Sonnet rescues have cost this UTC month, in US dollars, from the jobs that recorded one
 *  (jobs_rescue indexes only those). */
export async function rescueSpent(db:D1Database,wallet:string,now=Date.now()){
 const row=await db.prepare('SELECT COALESCE(SUM(rescue_micros),0) AS micros FROM jobs WHERE wallet_id=? AND created_at>=? AND rescue_micros>0').bind(wallet,month(now).start).first<{micros:number}>();
 return (row?.micros??0)/1e6;
}
/** This UTC month's spend in each free pool, in US dollars, for the admin dashboard. */
export async function poolSpend(db:D1Database,now=Date.now()){
 const row=await db.prepare('SELECT COALESCE(SUM(CASE WHEN key=?1 THEN count END),0) AS free,COALESCE(SUM(CASE WHEN key=?2 THEN count END),0) AS founding FROM limits WHERE key IN (?1,?2)').bind(spendKey('free',now),spendKey('founding',now)).first<{free:number;founding:number}>();
 return {free:(row?.free??0)/1e6,founding:(row?.founding??0)/1e6};
}
export async function finish(db:D1Database,id:string,success:boolean){return db.prepare("UPDATE jobs SET status=? WHERE id=? AND status='reserved' RETURNING id").bind(success?'complete':'failed',id).first<{id:string}>();}
/** A completed generation is held just long enough that a dropped connection does not cost the credit.
 *  It is not a diagram library: rows expire and are swept on every write. */
export const RESULT_TTL_MS=86400000;
export async function saveResult(db:D1Database,job:string,wallet:string,requestId:string,payload:string){
 await db.prepare('DELETE FROM job_results WHERE expires<?').bind(Date.now()).run();
 await db.prepare('INSERT OR REPLACE INTO job_results(job_id,wallet_id,request_id,payload,expires) VALUES(?,?,?,?,?)').bind(job,wallet,requestId,payload,Date.now()+RESULT_TTL_MS).run();
}
export async function replayResult(db:D1Database,wallet:string,requestId:unknown){
 if(typeof requestId!=='string'||!/^[-a-f0-9]{36}$/.test(requestId))return null;
 const row=await db.prepare('SELECT payload FROM job_results WHERE wallet_id=? AND request_id=? AND expires>?').bind(wallet,requestId,Date.now()).first<{payload:string}>();
 if(!row)return null;
 try{return JSON.parse(row.payload);}catch{return null;}
}
