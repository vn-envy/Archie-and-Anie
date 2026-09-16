import {database,setting,ready,ipLimit,challenge} from '@/lib/commerce/runtime';
import {walletFor,createWallet,restoreWallet,walletCookie,balance} from '@/lib/commerce/ledger';
import {sameOrigin,bodyJson,json,failure,HttpError} from '@/lib/security/http';
export async function GET(request:Request){
 const enabled=ready();if(!enabled)return json({enabled:false,balance:0,hasWallet:false,siteKey:''});
 try{const wallet=await walletFor(database(),request);await ipLimit(request,'wallet-status',60,60);return json({enabled:true,hasWallet:true,balance:await balance(database(),wallet.id),backedUp:!!wallet.backed_up,siteKey:setting('TURNSTILE_SITE_KEY')});}
 catch(e){if(e instanceof HttpError&&e.status===401)return json({enabled:true,hasWallet:false,balance:0,siteKey:setting('TURNSTILE_SITE_KEY')});return failure(e);}
}
export async function POST(request:Request){try{
 sameOrigin(request,setting('SITE_ORIGIN'));if(!ready())throw new HttpError(503,'Purchases are not open yet. Explore the free examples while we finish connecting checkout.');
 await ipLimit(request,'wallet',10);const body=await bodyJson(request);const db=database();
 if(body.action==='lock'){const wallet=await walletFor(db,request);await db.prepare('UPDATE wallets SET session_expires=0 WHERE id=?').bind(wallet.id).run();return json({ok:true},200,{'Set-Cookie':walletCookie(request,'').replace('Max-Age=2592000','Max-Age=0')});}
 if(body.action==='backup'){const wallet=await walletFor(db,request);await db.prepare('UPDATE wallets SET backed_up=1 WHERE id=?').bind(wallet.id).run();return json({ok:true});}
 if(body.action!=='create'&&body.action!=='restore')throw new HttpError(400,'Unknown wallet action.');
 await challenge(request,body.token,'wallet');
 if(body.action==='create'){try{await walletFor(db,request);throw new HttpError(409,'A wallet is already open in this browser.');}catch(e){if(!(e instanceof HttpError&&e.status===401))throw e;}}
 const result=body.action==='create'?await createWallet(db):await restoreWallet(db,body.recovery);
 return json({recovery:result.recovery,balance:await balance(db,result.id)},200,{'Set-Cookie':walletCookie(request,result.session)});
 }catch(e){return failure(e);}}
