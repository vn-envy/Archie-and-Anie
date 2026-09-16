import {HttpError,hash,randomToken} from '../security/http.ts';
export type Wallet={id:string;backed_up:number;blocked:number};
export const balanceSql=`(SELECT COALESCE(SUM(credits),0) FROM grants WHERE wallet_id=w.id) - (SELECT COUNT(*) FROM jobs WHERE wallet_id=w.id AND status IN ('reserved','complete'))`;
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
export async function balance(db:D1Database,id:string){await expireReservations(db);const row=await db.prepare(`SELECT ${balanceSql} AS balance FROM wallets w WHERE id=?`).bind(id).first<{balance:number}>();return Math.max(0,row?.balance||0);}
export async function reserve(db:D1Database,wallet:string,requestId:unknown){
 if(typeof requestId!=='string'||!/^[-a-f0-9]{36}$/.test(requestId))throw new HttpError(400,'A valid generation request ID is required.');
 await expireReservations(db);const id=crypto.randomUUID();
 // A single conditional insert serializes spend and concurrency checks in D1.
 const row=await db.prepare(`INSERT INTO jobs(id,wallet_id,request_id,status,created_at)
 SELECT ?,w.id,?,'reserved',? FROM wallets w WHERE w.id=? AND w.blocked=0 AND (${balanceSql})>0
 AND NOT EXISTS(SELECT 1 FROM jobs WHERE wallet_id=w.id AND status='reserved')
 AND NOT EXISTS(SELECT 1 FROM jobs WHERE wallet_id=w.id AND request_id=?)
 AND (SELECT COUNT(*) FROM jobs WHERE created_at>?)<1000
 RETURNING id`).bind(id,requestId,Date.now(),wallet,requestId,Date.now()-86400000).first<{id:string}>();
 if(!row)throw new HttpError(409,'No available credit, a request is already in progress, or the service is at its daily safety limit. Repeated requests are not charged again.');return id;
}
export async function finish(db:D1Database,id:string,success:boolean){return db.prepare("UPDATE jobs SET status=? WHERE id=? AND status='reserved' RETURNING id").bind(success?'complete':'failed',id).first<{id:string}>();}
