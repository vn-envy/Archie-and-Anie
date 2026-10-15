import {replayResult} from './ledger.ts';

/** How a draw ended, by the request ID a studio tab kept across a reload or a dropped connection. The tab asks
 *  here before it spends anything: a finished diagram comes back free, one still drawing is waited for, and one
 *  that failed already gave its credit back. Scoped to the caller's wallet; it only reads, never reserves. */
export type Outcome={status:'none'|'drawing'|'failed'|'gone'}|{status:'complete';result:unknown};
export async function outcome(db:D1Database,wallet:string,requestId:unknown,now=Date.now()):Promise<Outcome>{
 if(typeof requestId!=='string'||!/^[-a-f0-9]{36}$/.test(requestId))return {status:'none'};
 const job=await db.prepare('SELECT status,created_at,finished_at FROM jobs WHERE wallet_id=? AND request_id=?').bind(wallet,requestId).first<{status:string;created_at:number;finished_at:number|null}>();
 if(!job)return {status:'none'};
 // A reservation past its five-minute lease is released on the next draw; it will not complete.
 if(job.status==='reserved')return {status:now-job.created_at<300000?'drawing':'failed'};
 if(job.status!=='complete')return {status:'failed'};
 const result=await replayResult(db,wallet,requestId);if(result)return {status:'complete',result};
 // A job is marked complete a moment before its result is stored (generate/route.ts): one finished in the last half
 // minute, or not yet stamped and still inside its lease, is on its way, so the tab waits rather than drawing again.
 // Past that the result is gone (kept 24 hours, or never stored): the credit was spent and nothing is left to return.
 return {status:(job.finished_at?now-job.finished_at<30000:now-job.created_at<300000)?'drawing':'gone'};
}
