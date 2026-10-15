import {replayResult} from './ledger.ts';

/** How a draw ended, by the request ID a studio tab kept across a reload or a dropped connection. The tab asks
 *  here before it spends anything: a finished diagram comes back free, one still drawing is waited for, and one
 *  that failed already gave its credit back. Scoped to the caller's wallet; it only reads, never reserves. */
export type Outcome={status:'none'|'drawing'|'failed'|'gone'}|{status:'complete';result:unknown};
export async function outcome(db:D1Database,wallet:string,requestId:unknown,now=Date.now()):Promise<Outcome>{
 if(typeof requestId!=='string'||!/^[-a-f0-9]{36}$/.test(requestId))return {status:'none'};
 const job=await db.prepare('SELECT status,created_at FROM jobs WHERE wallet_id=? AND request_id=?').bind(wallet,requestId).first<{status:string;created_at:number}>();
 if(!job)return {status:'none'};
 // A reservation past its five-minute lease is released on the next draw; it will not complete.
 if(job.status==='reserved')return {status:now-job.created_at<300000?'drawing':'failed'};
 if(job.status!=='complete')return {status:'failed'};
 // Results are kept for 24 hours. After that the credit was spent and there is nothing left to return.
 const result=await replayResult(db,wallet,requestId);return result?{status:'complete',result}:{status:'gone'};
}
