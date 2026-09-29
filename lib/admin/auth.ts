import {HttpError} from '../security/http.ts';
import {walletFor} from '../commerce/ledger.ts';
import type {Account} from '../commerce/accounts.ts';

/** The admin dashboard is for named accounts only. ADMIN_EMAILS and ADMIN_GITHUB_IDS are comma
 *  lists set as Worker secrets or vars; with neither set, nobody is an admin. Anyone else, signed in
 *  or not, gets the same 404 as a page that does not exist. */
export const list=(v:string)=>v.split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
export function isAdmin(account:Pick<Account,'email'|'github_id'>|null|undefined,setting:(k:string)=>string){
 if(!account)return false;
 const emails=list(setting('ADMIN_EMAILS')),github=list(setting('ADMIN_GITHUB_IDS'));
 return (!!account.email&&emails.includes(account.email.toLowerCase()))||(!!account.github_id&&github.includes(String(account.github_id).toLowerCase()));
}
export async function requireAdmin(db:D1Database,request:Request,setting:(k:string)=>string){
 const notFound=new HttpError(404,'Not found.');
 let wallet;try{wallet=await walletFor(db,request);}catch{throw notFound;}
 const account=await db.prepare('SELECT * FROM accounts WHERE wallet_id=?').bind(wallet.id).first<Account>();
 if(!isAdmin(account,setting))throw notFound;
 return account!;
}
