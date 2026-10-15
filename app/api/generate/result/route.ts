import {database,ipLimit} from '@/lib/commerce/runtime';
import {walletFor} from '@/lib/commerce/ledger';
import {outcome} from '@/lib/commerce/outcome';
import {json,failure} from '@/lib/security/http';
/** GET ?requestId=…: how one of this wallet's draws ended, for a studio tab reloaded or cut off mid-draw.
 *  Read-only over jobs and the 24-hour job_results rows; it never reserves or spends a credit. A waiting tab asks
 *  every 5 s for up to 5½ minutes, so the limit leaves room for five tabs (or an office) behind one address. */
export async function GET(request:Request){
 try{const db=database();await ipLimit(request,'result',600);const wallet=await walletFor(db,request);return json(await outcome(db,wallet.id,new URL(request.url).searchParams.get('requestId')));}
 catch(e){return failure(e);}
}
