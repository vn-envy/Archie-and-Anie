import {database,setting} from '@/lib/commerce/runtime';
import {endSession,walletCookie} from '@/lib/commerce/ledger';
import {sameOrigin,json,failure} from '@/lib/security/http';
export async function POST(request:Request){try{
 sameOrigin(request,setting('SITE_ORIGIN'));await endSession(database(),request);
 return json({ok:true},200,{'Set-Cookie':walletCookie(request,'').replace('Max-Age=2592000','Max-Age=0')});
 }catch(e){return failure(e);}}
