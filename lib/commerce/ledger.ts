import {HttpError,hash,randomToken} from '../security/http.ts';
import {launch} from './offer.ts';
export type Wallet={id:string;backed_up:number;blocked:number};
/** Credits live inside the pack that bought them, so the balance is counted pack by pack: what a
 *  live grant still has left, summed. Counting grants and spend separately would be wrong the
 *  moment a pack expires — its credits would leave the total while the generations it paid for
 *  stayed, and a later pack would silently cover them. A job holds the grant it was drawn from. */
const at=(now:number)=>Math.floor(Number(now))||0;
export const balanceSql=(now:number=Date.now())=>`(SELECT COALESCE(SUM(MAX(0,g.credits-(SELECT COUNT(*) FROM jobs j WHERE j.grant_id=g.payment_id AND j.status IN ('reserved','complete')))),0) FROM grants g WHERE g.wallet_id=w.id AND g.expires>${at(now)})`;
export function cookieName(request:Request){return new URL(request.url).protocol==='https:'?'__Host-aa-wallet':'aa-wallet-local';}
export function walletCookie(request:Request,token:string){return `${cookieName(request)}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=2592000${new URL(request.url).protocol==='https:'?'; Secure':''}`;}
export async function walletFor(db:D1Database,request:Request){
 const token=(request.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName(request)+'='))?.split('=')[1];
 if(!token||!/^[a-f0-9]{64}$/.test(token))throw new HttpError(401,'Open your credit wallet or restore it with your recovery code.');
 const wallet=await db.prepare('SELECT id,backed_up,blocked FROM wallets WHERE session_hash=? AND session_expires>?').bind(await hash(token),Date.now()).first<Wallet>();
 if(!wallet)throw new HttpError(401,'Restore your wallet with your recovery code.');
 if(wallet.blocked)throw new HttpError(403,'This wallet is on hold while a payment issue is reviewed.');return wallet;
}
export async function createWallet(db:D1Database){const session=randomToken(),recovery=randomToken(),id=crypto.randomUUID();await db.prepare('INSERT INTO wallets(id,session_hash,recovery_hash,session_expires,created_at) VALUES(?,?,?,?,?)').bind(id,await hash(session),await hash(recovery),Date.now()+2592000000,Date.now()).run();return {id,session,recovery};}
export async function restoreWallet(db:D1Database,recovery:unknown){
 if(typeof recovery!=='string'||!/^[a-f0-9]{64}$/.test(recovery))throw new HttpError(401,'Recovery code is invalid.');
 const session=randomToken(),next=randomToken();
 const wallet=await db.prepare('UPDATE wallets SET session_hash=?,recovery_hash=?,session_expires=?,backed_up=0 WHERE recovery_hash=? AND blocked=0 RETURNING id').bind(await hash(session),await hash(next),Date.now()+2592000000,await hash(recovery)).first<{id:string}>();
 if(!wallet)throw new HttpError(401,'Recovery code is invalid or the wallet is unavailable.');return {id:wallet.id,session,recovery:next};
}
export async function expireReservations(db:D1Database){await db.prepare("UPDATE jobs SET status='failed' WHERE status='reserved' AND created_at<?").bind(Date.now()-300000).run();}
const FREE_SQL="grant_id IS NULL AND status IN ('reserved','complete')";
/** How much of the launch pool is left, and whether this wallet still has its one free run. */
export async function launchStatus(db:D1Database,wallet:string){
 const row=await db.prepare(`SELECT (SELECT COUNT(*) FROM jobs WHERE ${FREE_SQL}) AS claimed,
  (SELECT COUNT(*) FROM jobs WHERE wallet_id=? AND ${FREE_SQL}) AS mine`).bind(wallet).first<{claimed:number;mine:number}>();
 const claimed=row?.claimed||0,mine=row?.mine||0;
 const remaining=Math.max(0,launch.total-claimed);
 return {claimed,remaining,free:mine>=launch.perWallet||!remaining?0:1};
}
export async function balance(db:D1Database,id:string){await expireReservations(db);const row=await db.prepare(`SELECT ${balanceSql()} AS balance FROM wallets w WHERE id=?`).bind(id).first<{balance:number}>();return Math.max(0,row?.balance||0);}
/** The balance plus the date the soonest of those credits runs out, so the wallet can say what is
 *  about to lapse rather than making someone work it out from a receipt. */
export async function creditSummary(db:D1Database,id:string){
 await expireReservations(db);const now=Date.now();
 const row=await db.prepare(`SELECT ${balanceSql(now)} AS balance,
  (SELECT MIN(g.expires) FROM grants g WHERE g.wallet_id=w.id AND g.expires>${at(now)}
   AND g.credits>(SELECT COUNT(*) FROM jobs j WHERE j.grant_id=g.payment_id AND j.status IN ('reserved','complete'))) AS expires
  FROM wallets w WHERE id=?`).bind(id).first<{balance:number;expires:number|null}>();
 const remaining=Math.max(0,row?.balance||0);
 return {balance:remaining,expires:remaining&&row?.expires&&row.expires<253402300799000?row.expires:null};
}
export async function reserve(db:D1Database,wallet:string,requestId:unknown){
 if(typeof requestId!=='string'||!/^[-a-f0-9]{36}$/.test(requestId))throw new HttpError(400,'A valid generation request ID is required.');
 await expireReservations(db);const id=crypto.randomUUID(),now=Date.now();
 // The launch run comes first: it costs the customer nothing, so spending a paid credit while one
 // is still going begging would be the wrong way round. Both the per-wallet limit and the size of
 // the pool are guards inside this one insert, so neither can be raced past.
 const gift=await db.prepare(`INSERT INTO jobs(id,wallet_id,grant_id,request_id,status,created_at)
 SELECT ?,w.id,NULL,?,'reserved',? FROM wallets w
 WHERE w.id=? AND w.blocked=0
 AND (SELECT COUNT(*) FROM jobs WHERE wallet_id=w.id AND ${FREE_SQL})<${launch.perWallet}
 AND (SELECT COUNT(*) FROM jobs WHERE ${FREE_SQL})<${launch.total}
 AND NOT EXISTS(SELECT 1 FROM jobs WHERE wallet_id=w.id AND status='reserved')
 AND NOT EXISTS(SELECT 1 FROM jobs WHERE wallet_id=w.id AND request_id=?)
 AND (SELECT COUNT(*) FROM jobs WHERE created_at>?)<1000
 RETURNING id`).bind(id,requestId,now,wallet,requestId,now-86400000).first<{id:string}>();
 if(gift)return id;
 // A single conditional insert still serializes spend and concurrency checks in D1. It now also
 // chooses the pack to draw from — the live one expiring soonest that has a credit left — so
 // nothing lapses while a later pack is spent ahead of it.
 const row=await db.prepare(`INSERT INTO jobs(id,wallet_id,grant_id,request_id,status,created_at)
 SELECT ?,w.id,g.payment_id,?,'reserved',? FROM wallets w JOIN grants g ON g.wallet_id=w.id
 WHERE w.id=? AND w.blocked=0
 AND g.expires>${at(now)}
 AND g.credits>(SELECT COUNT(*) FROM jobs j WHERE j.grant_id=g.payment_id AND j.status IN ('reserved','complete'))
 AND NOT EXISTS(SELECT 1 FROM jobs WHERE wallet_id=w.id AND status='reserved')
 AND NOT EXISTS(SELECT 1 FROM jobs WHERE wallet_id=w.id AND request_id=?)
 AND (SELECT COUNT(*) FROM jobs WHERE created_at>?)<1000
 ORDER BY g.expires,g.created_at LIMIT 1
 RETURNING id`).bind(id,requestId,now,wallet,requestId,now-86400000).first<{id:string}>();
 if(!row)throw new HttpError(409,'No available credit, a request is already in progress, or the service is at its daily safety limit. Repeated requests are not charged again.');return id;
}
/** Whether a job was drawn from the launch pool rather than a pack. */
export async function wasFree(db:D1Database,id:string){
 const row=await db.prepare('SELECT grant_id FROM jobs WHERE id=?').bind(id).first<{grant_id:string|null}>();
 return !!row&&!row.grant_id;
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
