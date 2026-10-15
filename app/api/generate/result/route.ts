import {database,ipLimit} from '@/lib/commerce/runtime';
import {walletFor} from '@/lib/commerce/ledger';
import {outcome} from '@/lib/commerce/outcome';
import {json,failure} from '@/lib/security/http';
/** GET ?requestId=…: how one of this wallet's draws ended, for a studio tab reloaded or cut off mid-draw.
 *  Read-only over jobs and the 24-hour job_results rows; it never reserves or spends a credit. */
export async function GET(request:Request){
 try{const db=database();await ipLimit(request,'result',240);const wallet=await walletFor(db,request);return json(await outcome(db,wallet.id,new URL(request.url).searchParams.get('requestId')));}
 catch(e){return failure(e);}
}
