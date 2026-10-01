import {HttpError,hash,randomToken} from '../security/http.ts';
import {createWallet,grantLaunchBonus} from './ledger.ts';

/** Accounts sit on top of wallets: a wallet still holds the credits and the sessions, an account
 *  says who owns it. Sign-in is Google, GitHub (which Affogato needs for repositories anyway) or a
 *  one-time email link. No passwords are stored anywhere. */
export type Identity={githubId?:string;googleId?:string;email?:string;name?:string};
export type Account={id:string;wallet_id:string;github_id:string|null;google_id?:string|null;email:string|null;name:string;bonus:number};

export const normaliseEmail=(v:unknown)=>{
 if(typeof v!=='string')return null;const e=v.trim().toLowerCase();
 return e.length<=254&&/^[^\s@<>()[\]\\,;:"]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(e)?e:null;
};

/** Finds the account for an identity, linking GitHub or Google to an existing account when the provider
 *  vouches for that same (verified) email, or creates one. A browser that already holds an
 *  unowned wallet keeps its credits: that wallet becomes the new account's wallet. */
export async function signIn(db:D1Database,who:Identity,browserWallet?:string|null){
 const email=who.email?normaliseEmail(who.email):null,githubId=who.githubId&&/^\d{1,20}$/.test(who.githubId)?who.githubId:null,googleId=who.googleId&&/^\d{1,30}$/.test(who.googleId)?who.googleId:null;
 if(!email&&!githubId&&!googleId)throw new HttpError(400,'Sign-in did not return an identity.');
 const name=(who.name||'').slice(0,80);
 let account=githubId?await db.prepare('SELECT * FROM accounts WHERE github_id=?').bind(githubId).first<Account>():null;
 if(!account&&googleId)account=await db.prepare('SELECT * FROM accounts WHERE google_id=?').bind(googleId).first<Account>();
 if(!account&&email)account=await db.prepare('SELECT * FROM accounts WHERE email=?').bind(email).first<Account>();
 if(account){
  if(githubId&&!account.github_id)await db.prepare('UPDATE accounts SET github_id=? WHERE id=? AND github_id IS NULL').bind(githubId,account.id).run();
  if(googleId&&!account.google_id)await db.prepare('UPDATE accounts SET google_id=? WHERE id=? AND google_id IS NULL').bind(googleId,account.id).run();
  if(email&&!account.email)await db.prepare('UPDATE accounts SET email=? WHERE id=? AND email IS NULL AND NOT EXISTS(SELECT 1 FROM accounts WHERE email=?)').bind(email,account.id,email).run();
  return {account:{...account,github_id:account.github_id??githubId,google_id:account.google_id??googleId},created:false,bonus:false};
 }
 // Adopt the browser's wallet only when nobody owns it and it is not on hold.
 let wallet=browserWallet?await db.prepare('SELECT w.id FROM wallets w WHERE w.id=? AND w.blocked=0 AND NOT EXISTS(SELECT 1 FROM accounts a WHERE a.wallet_id=w.id)').bind(browserWallet).first<{id:string}>():null;
 if(!wallet)wallet={id:(await createWallet(db)).id};
 const id=crypto.randomUUID();
 await db.prepare('INSERT INTO accounts(id,wallet_id,github_id,google_id,email,name,bonus,created_at) VALUES(?,?,?,?,?,?,0,?)').bind(id,wallet.id,githubId,googleId,email,name,Date.now()).run();
 const bonus=await grantLaunchBonus(db,id,wallet.id);
 return {account:{id,wallet_id:wallet.id,github_id:githubId,google_id:googleId,email,name,bonus:bonus?1:0} as Account,created:true,bonus};
}

export async function accountForWallet(db:D1Database,wallet:string){return db.prepare('SELECT * FROM accounts WHERE wallet_id=?').bind(wallet).first<Account>();}

/** Single-use tokens for email links and OAuth state. Only a hash is stored. */
export async function issueToken(db:D1Database,purpose:'email'|'oauth',subject:string,ttlMs:number){
 const token=randomToken();
 await db.batch([db.prepare('DELETE FROM auth_tokens WHERE expires<?').bind(Date.now()),db.prepare('INSERT INTO auth_tokens(hash,purpose,subject,expires,created_at) VALUES(?,?,?,?,?)').bind(await hash(token),purpose,subject,Date.now()+ttlMs,Date.now())]);
 return token;
}
export async function redeemToken(db:D1Database,purpose:'email'|'oauth',token:unknown){
 if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))throw new HttpError(400,'This sign-in link is invalid.');
 const row=await db.prepare('DELETE FROM auth_tokens WHERE hash=? AND purpose=? AND expires>? RETURNING subject').bind(await hash(token),purpose,Date.now()).first<{subject:string}>();
 if(!row)throw new HttpError(400,'This sign-in link has expired or was already used. Request a new one.');
 return row.subject;
}

/** GitHub OAuth: exchange the code, then read the user and their verified primary email. */
export async function githubIdentity(code:string,clientId:string,secret:string,redirect:string):Promise<Identity>{
 const tokenResponse=await fetch('https://github.com/login/oauth/access_token',{method:'POST',headers:{Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify({client_id:clientId,client_secret:secret,code,redirect_uri:redirect}),signal:AbortSignal.timeout(10000)});
 const {access_token:token}=await tokenResponse.json() as {access_token?:string};
 if(!token)throw new HttpError(401,'GitHub sign-in was not completed.');
 const headers={Authorization:`Bearer ${token}`,Accept:'application/vnd.github+json','User-Agent':'archie-anie','X-GitHub-Api-Version':'2022-11-28'};
 const [userResponse,emailResponse]=await Promise.all([fetch('https://api.github.com/user',{headers,signal:AbortSignal.timeout(10000)}),fetch('https://api.github.com/user/emails',{headers,signal:AbortSignal.timeout(10000)})]);
 if(!userResponse.ok)throw new HttpError(401,'GitHub sign-in was not completed.');
 const user=await userResponse.json() as {id?:number;login?:string;name?:string|null};
 const emails=emailResponse.ok?await emailResponse.json() as {email:string;primary:boolean;verified:boolean}[]:[];
 const primary=Array.isArray(emails)?emails.find(e=>e.primary&&e.verified)?.email:undefined;
 if(!user.id)throw new HttpError(401,'GitHub sign-in was not completed.');
 return {githubId:String(user.id),email:primary,name:user.name||user.login||''};
}

/** Google OAuth (OpenID Connect): exchange the code, then read the subject id and email. Google's email is
 *  used for linking only when Google marks it verified; the user info is read over TLS from Google itself. */
export async function googleIdentity(code:string,clientId:string,secret:string,redirect:string):Promise<Identity>{
 const tokenResponse=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Accept:'application/json'},body:new URLSearchParams({code,client_id:clientId,client_secret:secret,redirect_uri:redirect,grant_type:'authorization_code'}).toString(),signal:AbortSignal.timeout(10000)});
 const {access_token:token}=await tokenResponse.json() as {access_token?:string};
 if(!token)throw new HttpError(401,'Google sign-in was not completed.');
 const userResponse=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(10000)});
 if(!userResponse.ok)throw new HttpError(401,'Google sign-in was not completed.');
 const user=await userResponse.json() as {sub?:string;email?:string;email_verified?:boolean|string;name?:string;given_name?:string};
 if(!user.sub)throw new HttpError(401,'Google sign-in was not completed.');
 const verified=user.email_verified===true||user.email_verified==='true';
 return {googleId:String(user.sub),email:verified?user.email:undefined,name:user.name||user.given_name||''};
}

/** Sends the one-time sign-in link through Resend. */
export async function sendSignInEmail(to:string,link:string,apiKey:string,from:string){
 const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${apiKey}`,'Content-Type':'application/json'},signal:AbortSignal.timeout(10000),
  body:JSON.stringify({from,to:[to],subject:'Your Archie & Anie sign-in link',
   text:`Sign in to Archie & Anie:\n\n${link}\n\nThis link works once and expires in 15 minutes. If you did not ask for it, ignore this email.`,
   html:`<p>Sign in to Archie &amp; Anie:</p><p><a href="${link}">Sign in</a></p><p>This link works once and expires in 15 minutes. If you did not ask for it, ignore this email.</p>`})});
 if(!response.ok)throw new HttpError(502,'The sign-in email could not be sent. Please try again.');
}
