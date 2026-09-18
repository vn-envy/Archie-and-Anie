import {database,setting,ready,canGenerate,ipLimit,challenge} from '@/lib/commerce/runtime';
import {walletFor,createWallet,restoreWallet,walletCookie,creditSummary,launchStatus} from '@/lib/commerce/ledger';
import {sameOrigin,bodyJson,json,failure,HttpError} from '@/lib/security/http';
export async function GET(request:Request){
 if(!canGenerate())return json({enabled:false,checkout:false,balance:0,free:0,remaining:0,expires:null,hasWallet:false,siteKey:''});
 try{const db=database(),wallet=await walletFor(db,request);await ipLimit(request,'wallet-status',60,60);const credits=await creditSummary(db,wallet.id),pool=await launchStatus(db,wallet.id);return json({enabled:true,checkout:ready(),hasWallet:true,balance:credits.balance,expires:credits.expires,free:pool.free,remaining:pool.remaining,backedUp:!!wallet.backed_up,siteKey:setting('TURNSTILE_SITE_KEY')});}
 catch(e){if(e instanceof HttpError&&e.status===401)return json({enabled:true,checkout:ready(),hasWallet:false,balance:0,free:0,remaining:0,expires:null,siteKey:setting('TURNSTILE_SITE_KEY')});return failure(e);}
}
export async function POST(request:Request){try{
 sameOrigin(request,setting('SITE_ORIGIN'));if(!canGenerate())throw new HttpError(503,'The studio is not open yet. Explore the free examples in the meantime.');
 await ipLimit(request,'wallet',10);const body=await bodyJson(request);const db=database();
 if(body.action==='lock'){const wallet=await walletFor(db,request);await db.prepare('UPDATE wallets SET session_expires=0 WHERE id=?').bind(wallet.id).run();return json({ok:true},200,{'Set-Cookie':walletCookie(request,'').replace('Max-Age=2592000','Max-Age=0')});}
 if(body.action==='backup'){const wallet=await walletFor(db,request);await db.prepare('UPDATE wallets SET backed_up=1 WHERE id=?').bind(wallet.id).run();return json({ok:true});}
 if(body.action!=='create'&&body.action!=='restore')throw new HttpError(400,'Unknown wallet action.');
 await challenge(request,body.token,'wallet');
 if(body.action==='create'){try{await walletFor(db,request);throw new HttpError(409,'A wallet is already open in this browser.');}catch(e){if(!(e instanceof HttpError&&e.status===401))throw e;}}
 const result=body.action==='create'?await createWallet(db):await restoreWallet(db,body.recovery);
 const credits=await creditSummary(db,result.id),pool=await launchStatus(db,result.id);
 return json({recovery:result.recovery,balance:credits.balance,free:pool.free,remaining:pool.remaining},200,{'Set-Cookie':walletCookie(request,result.session)});
 }catch(e){return failure(e);}}
