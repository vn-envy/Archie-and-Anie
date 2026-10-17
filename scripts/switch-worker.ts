import {existsSync,readFileSync,readdirSync} from 'node:fs';
import path from 'node:path';
import {createHmac,randomBytes} from 'node:crypto';
import {Miniflare} from 'miniflare';
import {createWallet,createSession} from '../lib/commerce/ledger.ts';
import type {anthropicMock} from './anthropic-mock.ts';
import {LESSON_MARKER} from '../lib/architecture/lesson-prompt.ts';

/** The BUILT Worker (dist/server, with the compatibility date, flags and static assets it ships with) on the local
 *  Workers runtime: workerd through Miniflare, which is what `wrangler dev --local` (npm run cf:local) runs, here with
 *  an outbound service so nothing leaves the machine. Shared by scripts/check-switches.ts and its browser pass. Each
 *  Worker is fresh: its own bindings, a local D1 with every migration applied, R2, and an injected clock when a check
 *  needs another day or month (a wrapper module shifts Date before the built entry loads; the built code is
 *  untouched). Anthropic is answered by scripts/anthropic-mock.ts; GPT-6 Luna, TypeSafe, Turnstile's siteverify, GitHub
 *  (OAuth, API and raw files), Google OAuth, Resend, Dodo (checkout, subscriptions, payments, change-plan preview and
 *  apply, the portal) and Cloudflare analytics by the mocks below. Any other host gets a 599 and is counted, so a
 *  check that would reach the network fails instead. */
export const ROOT='dist/server';if(!existsSync(`${ROOT}/index.js`))throw new Error('Run npm run -s build first.');
export const built=JSON.parse(readFileSync(`${ROOT}/wrangler.json`,'utf8')) as {compatibility_date:string;compatibility_flags:string[];assets:{run_worker_first:string[]}};
const modules:{type:'ESModule';path:string;contents?:string}[]=[];
const walk=(d:string)=>{for(const n of readdirSync(d,{withFileTypes:true})){const f=path.join(d,n.name);if(n.isDirectory())walk(f);else if(/\.m?js$/.test(n.name)&&n.name!=='edge.js')modules.push({type:'ESModule',path:f});}};
walk(ROOT);modules.sort((a,b)=>Number(b.path===`${ROOT}/index.js`)-Number(a.path===`${ROOT}/index.js`));
const migrations=JSON.parse(readFileSync('drizzle/meta/_journal.json','utf8')).entries.flatMap((e:{tag:string})=>readFileSync(`drizzle/${e.tag}.sql`,'utf8').split('--> statement-breakpoint').filter(s=>s.trim()));
// The clock: an entry that imports the shift first, then the built Worker's own default export.
const clocked=(ms:number)=>[{type:'ESModule' as const,path:`${ROOT}/check-entry.js`,contents:"import './check-clock.js';export {default} from './index.js';"},
 {type:'ESModule' as const,path:`${ROOT}/check-clock.js`,contents:`const R=Date,now=()=>R.now()+${ms};class D extends R{constructor(...a){if(a.length)super(...a);else super(now());}static now(){return now();}}globalThis.Date=D;`},...modules];
export const sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms));
export const DAY=86400000;

// --- fixtures (the same document and answers as scripts/check-claude-worker.ts) -----------------------------------
export const doc=['# Shop','The web app sends orders to the API service.','The API service writes orders to Postgres.','The API service publishes an order event to the queue.','A worker consumes the queue and emails the customer.'].join('\n');
export const ir=['title Shop orders','summary Orders flow from the web app through the API service to Postgres and a worker.',
 'concept web "Web app" role=actor kind=client domain=software ev=L2 desc="Where customers place orders."','concept api "API service" role=actor kind=service domain=software ev=L2 desc="Receives orders."','rel web -> api request "sends orders" ev=L2',
 'concept db "Postgres" role=resource kind=database domain=software ev=L3 desc="Stores orders."','rel api -> db write "writes orders" ev=L3',
 'concept queue "Queue" role=resource kind=queue domain=software ev=L4 desc="Carries order events."','rel api -> queue event "order event" ev=L4',
 'concept worker "Worker" role=actor kind=service domain=software ev=L5 desc="Emails the customer."','rel queue -> worker event "consumed by" ev=L5',''].join('\n');
const node=(id:string,label:string,kind:string,evidence:number)=>({id,label,kind,description:`${label}.`,evidence});
const edge=(id:string,source:string,target:string,label:string,kind:string,evidence:number)=>({id,source,target,label,kind,evidence,inferred:false});
export const graph=(boundaries:unknown[]=[])=>JSON.stringify({title:'Shop orders',summary:'Orders flow from the web app to storage and a worker.',boundaries,flows:[],notes:[],
 nodes:[node('web','Web app','client',2),node('api','API service','service',2),node('db','Postgres','database',3),node('queue','Queue','queue',4),node('worker','Worker','service',5)],
 edges:[edge('e1','web','api','sends orders','request',2),edge('e2','api','db','writes orders','storage',3),edge('e3','api','queue','order event','event',4),edge('e4','queue','worker','consumed by','event',5)]});
// A region citing no line sends TypeSafe one question.
export const withRegion=graph([{id:'core',label:'API service',parent:'',nodeIds:['api'],evidence:0}]);
const png=new Uint8Array(33);png.set([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,0,0,0,13,0x49,0x48,0x44,0x52,0,0,0,200,0,0,0,120,8,2,0,0,0]);
export const image=`data:image/png;base64,${Buffer.from(png).toString('base64')}`;
export const seenOnImage='Box labelled "Web app"\nBox labelled "API service"\nArrow from "Web app" to "API service", arrowhead at "API service"\nBox labelled "Postgres"\nArrow from "API service" to "Postgres", arrowhead at "Postgres"';
export const imageIr=['title Web app and API','summary A web app calls an API service that writes to Postgres.','concept web "Web app" role=actor kind=client domain=software ev=L2 desc="The front end."','concept api "API service" role=actor kind=service domain=software ev=L3 desc="Receives calls."','rel web -> api request "calls" ev=L4','concept db "Postgres" role=resource kind=database domain=software ev=L5 desc="Stores data."','rel api -> db write "writes" ev=L6',''].join('\n');
export const invalidIr='title Nothing here\nnote The model rambled.\n';
export const readme=`# Shop\n\n## Architecture\n\n${doc.split('\n').slice(1).join('\n')}\nThe API service also reads prices from a cache, and a scheduler sends a nightly report to the finance team.\n`;

// --- mocks -------------------------------------------------------------------------------------------------------
export const lunaUsage={input_tokens:3000,input_tokens_details:{cached_tokens:2000},output_tokens:800};
export type LunaBody={stream?:boolean;instructions?:string;input?:{content?:unknown}[];max_output_tokens?:number;[k:string]:unknown};
export const lunaSse=(text:string,usage:object=lunaUsage)=>new Response(`data: ${JSON.stringify({type:'response.output_text.delta',delta:text})}\n\ndata: ${JSON.stringify({type:'response.completed',response:{status:'completed',usage}})}\n\n`,{headers:{'content-type':'text/event-stream'}});
export const lunaJson=(text:string,usage:object=lunaUsage)=>Response.json({status:'completed',usage,output:[{type:'message',content:[{type:'output_text',text}]}]});
/** A lesson draft (WS-F): plain JSON whose instructions start with the LESSON_SYSTEM marker. Luna drafts the vaccine script. */
export const isLunaDraft=(body:LunaBody)=>!body.stream&&String(body.instructions??'').startsWith(LESSON_MARKER);
export const lessonDraft=readFileSync('scripts/fixtures/lesson/vaccine.draft.txt','utf8');
/** GPT-6 Luna as each path calls it: compact streams IR, a lesson is drafted into lines, the full graph answers JSON, a
 *  picture is read into lines. */
export const luna=(body:LunaBody,{text=ir,graphJson=graph(),seen=seenOnImage,usage=lunaUsage as object,draft=lessonDraft}={})=>body.stream?lunaSse(text,usage):isLunaDraft(body)?lunaJson(draft,usage):Array.isArray(body.input?.[0]?.content)?lunaJson(seen,usage):lunaJson(graphJson,usage);
/** Siteverify: "pass:<action>" is solved for that action, "host:<action>" was solved on another site, "hang" never
 *  answers in time, anything else failed. */
const siteverify=async(request:Request)=>{const {response}=await request.json() as {response:string};const [kind,action]=response.split(':');
 if(kind==='hang'){await sleep(15000);return Response.json({success:true,hostname:'127.0.0.1',action:'generate'});}
 return Response.json(kind==='pass'?{success:true,hostname:'127.0.0.1',action}:kind==='host'?{success:true,hostname:'evil.example',action}:{success:false,'error-codes':['invalid-input-response']});};
/** Identities the OAuth mocks hand out, by the code the provider would send back. */
export type Who={github?:number;google?:string;email?:string;verified?:boolean;name?:string};
type Handler=(request:Request,url:URL)=>Response|Promise<Response>;
export type Mocks={luna:(body:LunaBody,request:Request)=>Response|Promise<Response>;typesafe:Handler;github:Handler;cloudflare:Handler;people:Record<string,Who>;emails:{to:string[];text:string}[];dodo?:DodoMock};
export const tree=()=>Response.json({sha:'abc123',tree:[{path:'README.md',type:'blob',size:readme.length}]});
const defaults=():Mocks=>({luna:body=>luna(body),typesafe:()=>Response.json({answers:{},usage:{input_tokens:120,output_tokens:0}}),
 github:(_r,url)=>url.hostname==='api.github.com'?tree():url.pathname.endsWith('/README.md')?new Response(readme):new Response('404: Not Found',{status:404}),
 cloudflare:()=>Response.json({errors:[{message:'mock: analytics unavailable'}],data:null},{status:500}),people:{},emails:[]});

/** Dodo's API as subscriptions.ts calls it, kept in memory: checkouts, subscriptions, payments, the change-plan preview
 *  (priced as Dodo documents it) and apply, and portal sessions. `pay` stands in for the customer paying at checkout;
 *  `stall` holds back the next read of a subscription, so two reads can finish out of order. */
export type Sub={subscription_id:string;status:string;product_id:string;created_at:string;next_billing_date:string;previous_billing_date:string;metadata:Record<string,unknown>;customer:{customer_id:string}};
export type Payment={payment_id:string;subscription_id:string|null;refund_status:string|null;created_at:string;disputes:{dispute_status:string}[];checkout_session_id?:string|null};
export type DodoMock=ReturnType<typeof dodoMock>;
export const PRICES:Record<string,number>={pdt_lm:1200,pdt_ly:10800,pdt_am:2400,pdt_ay:21600,pdt_lm_founding:999,pdt_am_founding:1999};
export const PRODUCTS={DODO_PRODUCT_LATTE_MONTHLY:'pdt_lm',DODO_PRODUCT_LATTE_ANNUAL:'pdt_ly',DODO_PRODUCT_AFFOGATO_MONTHLY:'pdt_am',DODO_PRODUCT_AFFOGATO_ANNUAL:'pdt_ay'};
export function dodoMock(key='dodo-matrix-key'){
 const subs=new Map<string,Sub>(),payments=new Map<string,Payment>(),checkouts=new Map<string,{session_id:string;payment_id:string|null;account:string;product:string}>(),calls:{method:string;path:string;host:string;body?:unknown}[]=[];let n=0;
 const stalls=new Map<string,{asked:()=>void;gate:Promise<void>}>();
 const iso=(t:number)=>new Date(t).toISOString(),send=(status:number,body:unknown)=>Response.json(body,{status});
 const mock={subs,payments,checkouts,calls,key,
  async handle(request:Request,url:URL){
   const raw=request.method==='GET'?'':await request.text(),body=raw?JSON.parse(raw):undefined;calls.push({method:request.method,path:url.pathname,host:url.hostname,body});
   if(request.headers.get('authorization')!==`Bearer ${key}`)return send(401,{message:'mock: bad key'});
   const p=url.pathname;let m:RegExpMatchArray|null;
   if(request.method==='POST'&&p==='/checkouts'){const id=`cks_${++n}`;checkouts.set(id,{session_id:id,payment_id:null,account:body.metadata.account_id,product:body.product_cart[0].product_id});return send(200,{session_id:id,checkout_url:`https://${url.hostname.startsWith('live')?'':'test.'}checkout.dodopayments.com/session/${id}`});}
   if((m=p.match(/^\/checkouts\/([^/]+)$/)))return checkouts.has(m[1])?send(200,{payment_id:checkouts.get(m[1])!.payment_id,payment_status:checkouts.get(m[1])!.payment_id?'succeeded':null}):send(404,{});
   if((m=p.match(/^\/subscriptions\/([^/]+)\/change-plan\/preview$/))&&request.method==='POST'){const cur=subs.get(m[1]);if(!cur)return send(404,{});
    const end=Date.parse(cur.next_billing_date),start=Date.parse(cur.previous_billing_date),left=Math.max(0,(end-Date.now())/(end-start)),keep=body.proration_billing_mode==='prorated_immediately_keep_cycle';
    const total=Math.max(0,Math.round(keep?(PRICES[body.product_id]-PRICES[cur.product_id])*left:PRICES[body.product_id]-PRICES[cur.product_id]*left));
    return send(200,{immediate_charge:{effective_at:iso(Date.now()),line_items:[],summary:{total_amount:total,currency:'USD',settlement_amount:total,settlement_currency:'USD',customer_credits:0,customer_credits_currency:'USD',tax:null,settlement_tax:null}},new_plan:{...cur,product_id:body.product_id,next_billing_date:keep?cur.next_billing_date:iso(addMonth(Date.now(),/y$/.test(body.product_id)?12:1))}});}
   if((m=p.match(/^\/subscriptions\/([^/]+)\/change-plan$/))&&request.method==='POST'){const cur=subs.get(m[1]);if(!cur)return send(404,{});subs.set(m[1],{...cur,product_id:body.product_id});return send(200,{payment_id:null,payment_link:null,client_secret:null,expires_on:null});}
   if((m=p.match(/^\/subscriptions\/([^/]+)$/))){const held=stalls.get(m[1]),now=subs.get(m[1]);if(held){stalls.delete(m[1]);held.asked();await held.gate;}return now?send(200,now):send(404,{});}
   if((m=p.match(/^\/payments\/([^/]+)$/)))return payments.has(m[1])?send(200,payments.get(m[1])):send(404,{});
   if(/^\/customers\/[^/]+\/customer-portal\/session$/.test(p))return send(200,{link:'https://test.customer.dodopayments.com/session/matrix'});
   return send(404,{});
  },
  /** The customer pays at checkout `session` (or directly, with no checkout): Dodo creates the subscription and its first payment. */
  pay({account,product,at=Date.now(),session,id=`sub_${++n}`}:{account:string;product:string;at?:number;session?:string;id?:string}){
   const sub:Sub={subscription_id:id,status:'active',product_id:product,created_at:iso(at),previous_billing_date:iso(at),next_billing_date:iso(addMonth(at,/y$/.test(product)?12:1)),metadata:{account_id:account},customer:{customer_id:`cus_${id}`}};
   subs.set(id,sub);const payment=`pay_${++n}`;payments.set(payment,{payment_id:payment,subscription_id:id,refund_status:null,created_at:iso(at),disputes:[],checkout_session_id:session??null});
   if(session&&checkouts.has(session))checkouts.get(session)!.payment_id=payment;
   return {sub:id,payment};
  },
  /** A renewal Dodo collected: the period moves on and a new payment is made at its start. */
  renew(id:string,at:number){const s=subs.get(id)!,start=Date.parse(s.next_billing_date);subs.set(id,{...s,status:'active',previous_billing_date:s.next_billing_date,next_billing_date:iso(addMonth(start,/y$/.test(s.product_id)?12:1))});const payment=`pay_${++n}`;payments.set(payment,{payment_id:payment,subscription_id:id,refund_status:null,created_at:iso(Math.max(start,at-60000)),disputes:[]});return payment;},
  set(id:string,patch:Partial<Sub>){subs.set(id,{...subs.get(id)!,...patch});},
  /** The next read of subscription `id` answers what it says when asked (`asked` resolves then), but only on `release`. */
  stall(id:string){let asked!:()=>void,release!:()=>void;const seen=new Promise<void>(r=>asked=r),gate=new Promise<void>(r=>release=r);stalls.set(id,{asked,gate});return {asked:seen,release};},
 };
 return mock;
}
const addMonth=(t:number,n:number)=>{const d=new Date(t);d.setUTCMonth(d.getUTCMonth()+n);return d.getTime();};
/** Each request on a connection of its own. The local runtime closes a connection, without saying so, once it has answered
 *  a request whose body the route never read (/api/subscribe's 503 with sales off) or after 5 s idle; a pooled socket sent
 *  the next request at that moment fails the check with ECONNRESET or "other side closed", which no Worker would see. */
const single={Connection:'close'};
/** A Dodo webhook as Dodo sends it: Standard Webhooks, signed with the endpoint's whsec_ key, timestamped by `at`. */
export const whsec=`whsec_${randomBytes(32).toString('base64')}`;
export async function hook(w:Worker,type:string,data:Record<string,unknown>,{at=w.now(),id=`evt_${crypto.randomUUID()}`,secret=whsec,business='biz_matrix'}={}){
 const raw=JSON.stringify({business_id:business,type,timestamp:new Date(at).toISOString(),data}),ts=String(Math.floor(at/1000));
 const sig=createHmac('sha256',Buffer.from(secret.replace(/^whsec_/,''),'base64')).update(`${id}.${ts}.${raw}`).digest('base64');
 const r=await fetch(`${w.origin}/api/webhooks/dodo`,{method:'POST',headers:{...single,'content-type':'application/json','webhook-id':id,'webhook-timestamp':ts,'webhook-signature':`v1,${sig}`},body:raw});
 return {status:r.status,body:await r.json() as Record<string,unknown>,id};
}
export const dodoVars=(mock:DodoMock,products:Record<string,string>=PRODUCTS)=>({DODO_PAYMENTS_API_KEY:mock.key,DODO_BUSINESS_ID:'biz_matrix',DODO_PAYMENTS_ENVIRONMENT:'test_mode',DODO_PAYMENTS_WEBHOOK_KEY:whsec,...products});

// --- the Worker --------------------------------------------------------------------------------------------------
export type Call={host:string;path:string;method:string;auth:string|null};
export type Worker={origin:string;db:D1Database;bucket:R2Bucket;calls:Call[];count:(host:string)=>number;logs:()=>string;unexpected:()=>string[];mocks:Mocks;clock:number;now:()=>number;dispose:()=>Promise<void>};
export type Claude=Awaited<ReturnType<typeof anthropicMock>>;
export type Boot={port:number;claude:Claude;vars?:Record<string,string>;clock?:number;persist?:string;fresh?:boolean;mocks?:Partial<Mocks>};
/** A fresh Worker on `port`. `persist` keeps D1 and R2 in a directory so a later boot (another clock, other settings)
 *  carries on from this one; `fresh:false` skips the migrations already applied there. */
export async function boot({port,claude,vars={},clock=0,persist,fresh=true,mocks:over={}}:Boot):Promise<Worker>{
 const origin=`http://127.0.0.1:${port}`,calls:Call[]=[],odd:string[]=[],mocks={...defaults(),...over};let logs='';
 const outbound=async(request:Request)=>{
  const url=new URL(request.url),h=url.hostname;calls.push({host:h,path:url.pathname,method:request.method,auth:request.headers.get('authorization')});
  // The API host, or the mock named directly by ANTHROPIC_BASE_URL (a gateway).
  if(h==='api.anthropic.com'||url.origin===claude.baseURL)return fetch(claude.baseURL+url.pathname,{method:request.method,headers:request.headers,body:await request.text()});
  if(h==='api.openai.com')return mocks.luna(await request.json() as LunaBody,request);
  if(h==='api.typesafe.ai')return mocks.typesafe(request,url);
  if(h==='challenges.cloudflare.com')return siteverify(request);
  if(h==='api.github.com'&&/^\/user(\/emails)?$/.test(url.pathname)){const who=mocks.people[(request.headers.get('authorization')||'').replace('Bearer gho_','')];if(!who)return Response.json({message:'Bad credentials'},{status:401});
   return url.pathname==='/user'?Response.json({id:who.github,login:`user${who.github}`,name:who.name??null}):Response.json(who.email?[{email:who.email,primary:true,verified:who.verified??true}]:[]);}
  if(h==='github.com'&&url.pathname==='/login/oauth/access_token'){const {code}=await request.json() as {code:string};return Response.json(mocks.people[code]?{access_token:`gho_${code}`,token_type:'bearer'}:{error:'bad_verification_code'});}
  if(h==='api.github.com'||h==='raw.githubusercontent.com')return mocks.github(request,url);
  if(h==='oauth2.googleapis.com'){const code=new URLSearchParams(await request.text()).get('code')||'';return Response.json(mocks.people[code]?{access_token:`ya29.${code}`,token_type:'Bearer'}:{error:'invalid_grant'},{status:mocks.people[code]?200:400});}
  if(h==='openidconnect.googleapis.com'){const who=mocks.people[(request.headers.get('authorization')||'').replace('Bearer ya29.','')];return who?Response.json({sub:who.google,email:who.email,email_verified:who.verified??true,name:who.name}):Response.json({error:'invalid_token'},{status:401});}
  if(h==='api.resend.com'){const mail=await request.json() as {to:string[];text:string};mocks.emails.push(mail);return Response.json({id:`email_${mocks.emails.length}`});}
  if((h==='test.dodopayments.com'||h==='live.dodopayments.com')&&mocks.dodo)return mocks.dodo.handle(request,url);
  if(h==='api.cloudflare.com')return mocks.cloudflare(request,url);
  odd.push(`${request.method} ${h}${url.pathname}`);return new Response('unexpected host',{status:599});
 };
 const mf=new Miniflare({modulesRoot:ROOT,modules:clock?clocked(clock):modules,compatibilityDate:built.compatibility_date,compatibilityFlags:built.compatibility_flags,
  d1Databases:{DB:'switches-db'},r2Buckets:{BUCKET:'switches-bucket'},...persist?{d1Persist:`${persist}/d1`,r2Persist:`${persist}/r2`}:{},
  assets:{directory:'dist/client',binding:'ASSETS',routerConfig:{has_user_worker:true,invoke_user_worker_ahead_of_assets:false,static_routing:{user_worker:built.assets.run_worker_first}},assetConfig:{has_static_routing:true}},
  bindings:{SITE_ORIGIN:origin,OPENAI_API_KEY:'sk-matrix-openai',TURNSTILE_SECRET_KEY:'ts-matrix-secret',TURNSTILE_SITE_KEY:'ts-matrix-site',RATE_LIMIT_SECRET:randomBytes(32).toString('hex'),...vars},
  outboundService:outbound,host:'127.0.0.1',port,handleRuntimeStdio(stdout,stderr){for(const s of [stdout,stderr])s.on('data',(c:Buffer)=>{logs+=c.toString();});}});
 await mf.ready;const db=await mf.getD1Database('DB') as unknown as D1Database,bucket=await mf.getR2Bucket('BUCKET') as unknown as R2Bucket;
 if(fresh)for(const sql of migrations)await db.prepare(sql).run();
 // A browser keeps its session across the months a check moves on; signing in again is not what is being tested.
 else if(clock)await db.prepare('UPDATE sessions SET expires=? WHERE expires<?').bind(Date.now()+clock+30*DAY,Date.now()+clock+30*DAY).run();
 return {origin,db,bucket,calls,count:(host)=>calls.filter(c=>c.host===host).length,logs:()=>logs,unexpected:()=>odd,mocks,clock,now:()=>Date.now()+clock,dispose:()=>mf.dispose()};
}

// --- people and requests -----------------------------------------------------------------------------------------
export type Person={wallet:string;cookie:string;token:string;account?:string;email?:string};
/** A signed-in wallet. `credits` from a grant of `source` (no grant when 0); `account` makes it a verified account
 *  (Espresso's free monthly credits follow); `tier` adds a live subscription; `grantExpires` dates the grant. */
export async function person(w:Worker,{credits=5,source='test',account=false,tier,email,grantExpires=253402300799000,grantAt}:{credits?:number;source?:string;account?:boolean;tier?:'latte'|'affogato';email?:string;grantExpires?:number;grantAt?:number}={}):Promise<Person>{
 const {id}=await createWallet(w.db),token=await createSession(w.db,id),now=w.now();
 if(w.clock)await w.db.prepare('UPDATE sessions SET expires=? WHERE wallet_id=?').bind(now+30*DAY,id).run();
 const who:Person={wallet:id,token,cookie:`aa-wallet-local=${token}`};
 if(credits)await w.db.prepare('INSERT INTO grants(payment_id,order_id,wallet_id,credits,expires,source,created_at) VALUES(?,NULL,?,?,?,?,?)').bind(`${source==='bonus'?'bonus':source}:${id}`,id,credits,grantExpires,source,grantAt??now).run();
 if(account||tier){who.account=crypto.randomUUID();who.email=email??`${who.account}@example.test`;await w.db.prepare("INSERT INTO accounts(id,wallet_id,email,name,bonus,created_at) VALUES(?,?,?,'Matrix',0,?)").bind(who.account,id,who.email,now).run();}
 if(tier)await w.db.prepare("INSERT INTO subscriptions(id,account_id,customer_id,product_id,tier,interval,status,anchor,paid_until,updated_at) VALUES(?,?,'cus_matrix','pdt_matrix',?,'month','active',?,?,?)").bind(`sub_${who.account}`,who.account,tier,now-DAY,now+20*DAY,now).run();
 return who;
}
/** Credits left on a wallet's live grants, counted as the ledger counts them (without topping anything up). */
export const credits=async(w:Worker,wallet:string)=>(await w.db.prepare("SELECT COALESCE(SUM(MAX(0,g.credits-(SELECT COUNT(*) FROM jobs j WHERE j.grant_id=g.payment_id AND j.status IN ('reserved','complete')))),0) AS n FROM grants g WHERE g.wallet_id=? AND g.expires>?").bind(wallet,w.now()).first<{n:number}>())!.n;
export type Job={id:string;status:string;error:string|null;cost_micros:number|null;provider:string|null;model:string|null;primary_micros:number|null;rescue_micros:number|null;fallback_micros:number|null;grant_id:string|null};
export const jobs=async(w:Worker,wallet:string)=>(await w.db.prepare("SELECT id,status,error,cost_micros,provider,model,primary_micros,rescue_micros,fallback_micros,grant_id FROM jobs WHERE wallet_id=? AND request_id NOT LIKE 'seed:%' ORDER BY created_at DESC").bind(wallet).all<Job>()).results;
/** What the Worker answers, read loosely: generation results and refusals, /api/me, billing, imports, shares and admin. */
export type Reply=Record<string,unknown>&{error:string;code:string;url:string;id:string;document:string;text:string;enabled:boolean;signedIn:boolean;plans:boolean;checkout:boolean;held:boolean;billing:boolean;plan:string;interval:string;paymentIssue:string|null;
 balance:number;expires:number|null;expiring:number|null;signIn:{google:boolean;github:boolean;email:boolean};account:{github:boolean;email:string;bonus:boolean};entitlements:{credits:number;edit:boolean;badge:boolean;parallel:number};
 cloudflare:{connected:boolean;error?:string};confirm:{amount:number;currency:string;renews:number|null};changed:{tier:string;status:string};revoked:boolean;refunded:string;released:boolean;
 provider:string;fallbackUsed:boolean;usage:{model:string;costUsd:number;cachedTokens:number};vision:{model:string};budget:{capUsd:number;spentUsd:number};architecture:{nodes:{id:string}[]}};
export type Answer={status:number;body:Reply;headers:Headers};
/** A same-origin request as the page sends it; `ip` sets CF-Connecting-IP. */
export async function api(w:Worker,route:string,{method,body,cookie,token,ip,headers={}}:{method?:string;body?:unknown;cookie?:string;token?:string;ip?:string;headers?:Record<string,string>}={}):Promise<Answer>{
 const r=await fetch(w.origin+route,{method:method??(body===undefined?'GET':'POST'),redirect:'manual',headers:{...single,Origin:w.origin,...body!==undefined?{'Content-Type':'application/json'}:{},...cookie?{Cookie:cookie}:{},...token?{'X-Turnstile-Token':token}:{},...ip?{'cf-connecting-ip':ip}:{},...headers},body:body===undefined?undefined:JSON.stringify(body)});
 const text=await r.text();let parsed:Reply;try{parsed=JSON.parse(text);}catch{parsed={text} as Reply;}
 return {status:r.status,body:parsed,headers:r.headers};
}
export type Drawn={status:number;builds:{type:string}[];result:Reply;ms:number};
/** POST /api/generate read as the studio reads it: the build events, then the result event (or plain JSON). `leave`
 *  disconnects after the first build event, as a closed tab does. */
export async function draw(w:Worker,who:Person|{cookie:string},body:Record<string,unknown>,{token='pass:generate',leave=false,ip,requestId=crypto.randomUUID()}:{token?:string;leave?:boolean;ip?:string;requestId?:string}={}):Promise<Drawn>{
 const abort=new AbortController(),started=Date.now();
 const response=await fetch(`${w.origin}/api/generate`,{method:'POST',signal:abort.signal,headers:{...single,Origin:w.origin,'Content-Type':'application/json',Cookie:who.cookie,...token?{'X-Turnstile-Token':token}:{},...ip?{'cf-connecting-ip':ip}:{}},body:JSON.stringify({requestId,...body})});
 const builds:{type:string}[]=[];let result={} as Reply;
 if(response.headers.get('content-type')?.includes('text/event-stream')){
  const reader=response.body!.getReader(),decoder=new TextDecoder();let buffer='';
  try{for(;;){const {value,done}=await reader.read();buffer+=decoder.decode(value,{stream:!done});let at:number;
   while((at=buffer.indexOf('\n\n'))>=0){const event=buffer.slice(0,at);buffer=buffer.slice(at+2);const data=event.slice(event.indexOf('data: ')+6);
    if(event.startsWith('event: build\n')){builds.push(JSON.parse(data));if(leave){abort.abort();throw new Error('left');}}
    if(event.startsWith('event: result\n'))result=JSON.parse(data);}
   if(done)break;}}catch(e){if(!leave)throw e;}
 }else result=await response.json();
 // A visitor who left leaves the Worker to finish its own bookkeeping.
 if(leave)await sleep(3000);
 return {status:response.status,builds,result,ms:Date.now()-started};
}
