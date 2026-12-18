import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {Miniflare} from 'miniflare';
import {signIn} from '../lib/commerce/accounts.ts';
import {createSession} from '../lib/commerce/ledger.ts';

// node --import tsx scripts/check-waitlist.ts — exercise the real route and migrations in local D1.
const origin='https://studio.test',url=origin+'/api/waitlist';
const bundle=await build({
 // Hold one rate window through the concurrency check, even when started on a boundary.
 stdin:{contents:`import {POST} from './app/api/waitlist/route';
  const now=Date.now(); Date.now=()=>now; export default {fetch:POST};`,resolveDir:process.cwd()},
 bundle:true,write:false,format:'esm',platform:'neutral',target:'es2022',
 mainFields:['module','main'],conditions:['workerd','worker','browser'],external:['cloudflare:workers','node:*'],
});
const bindings={
 SITE_ORIGIN:origin,RATE_LIMIT_SECRET:'test-secret',OPENAI_API_KEY:'test-key',
 TURNSTILE_SITE_KEY:'test-site',TURNSTILE_SECRET_KEY:'test-secret',
 DODO_PAYMENTS_API_KEY:'test-key',DODO_BUSINESS_ID:'test-business',
 DODO_PRODUCT_LATTE_MONTHLY:'test-1',DODO_PRODUCT_LATTE_ANNUAL:'test-2',
 DODO_PRODUCT_AFFOGATO_MONTHLY:'test-3',DODO_PRODUCT_AFFOGATO_ANNUAL:'test-4',
 PAYMENTS_ENABLED:'true',CHECKOUT_ENABLED:'false',
};
let calls=0;
const options={
 modules:true as const,script:bundle.outputFiles[0].text,bindings,
 compatibilityDate:'2026-05-01',compatibilityFlags:['nodejs_compat'],
 d1Databases:{DB:'waitlist-tests'},outboundService:()=>{calls++;return new Response(null,{status:500});},
};
const mf=new Miniflare(options);
const signup={email:'  Ada+Draw@EXAMPLE.TEST ',tier:'latte',interval:null,intent:'edit',source:'studio'};
async function post(status:number,data:unknown=signup,extra:Record<string,string>={}){
 const response=await mf.dispatchFetch(url,{
  method:'POST',headers:{'content-type':'application/json',origin,'cf-connecting-ip':'192.0.2.1',...extra},
  body:JSON.stringify(data),
 });
 assert.equal(response.status,status);
 assert.equal(response.headers.get('cache-control'),'no-store');
 assert.equal(response.headers.get('set-cookie'),null);
 const result=await response.json() as {error?:string};
 if(status===200)assert.deepEqual(result,{ok:true});
 else {assert.ok(result.error);assert.doesNotMatch(result.error,/example\.test/i);}
}
try{
 const db=await mf.getD1Database('DB');
 const journal=JSON.parse(await readFile('drizzle/meta/_journal.json','utf8'));
 for(const entry of journal.entries){
  const sql=await readFile(`drizzle/${entry.tag}.sql`,'utf8');
  await db.batch(sql.split('--> statement-breakpoint').filter(q=>q.trim()).map(q=>db.prepare(q)));
 }
 await post(403,signup,{origin:'https://other.test'});
 await post(403,signup,{'sec-fetch-site':'cross-site'});
 await post(415,signup,{'content-type':'text/plain'});
 await post(413,{...signup,email:'x'.repeat(1025)});
 for(const bad of [{email:'missing-at'},{email:'a\0b@example.test'},{tier:'espresso'},{interval:'daily'},
  {intent:'constructor'},{intent:'__proto__'},{source:'unknown'},{diagram:'do not store'}]){
  await post(400,{...signup,...bad});
 }
 assert.equal(await db.prepare('SELECT COUNT(*) FROM waitlist').first('COUNT(*)'),0);
 await Promise.all([post(200),post(200,{...signup,email:'ada+draw@example.test'})]);
 const first=await db.prepare('SELECT * FROM waitlist').all();
 assert.equal(first.results.length,1);
 const {created_at,updated_at,...saved}=first.results[0];
 assert.deepEqual(saved,{...signup,email:'ada+draw@example.test',interval:''});
 assert.ok(Number(updated_at)>=Number(created_at));
 assert.equal(await db.prepare('SELECT COUNT(*) FROM accounts').first('COUNT(*)'),0);
 const {account}=await signIn(db,{email:'ada+draw@example.test'});
 const cookie='__Host-aa-wallet='+await createSession(db,account.wallet_id);
 await db.prepare('UPDATE waitlist SET created_at=1,updated_at=2').run();
 await post(200,signup,{cookie});
 const retry=await db.prepare('SELECT created_at,updated_at FROM waitlist').first();
 assert.equal(retry?.created_at,1);
 assert.ok(Number(retry?.updated_at)>2);
 await post(200,{...signup,intent:'narration'},{cookie});
 await post(200,{...signup,intent:'plan',source:'account'},{cookie});
 const plan={...signup,intent:'plan',source:'pricing',interval:'year'};
 await post(200,plan);
 await post(200,{...plan,interval:'month'});
 await post(200,{...plan,tier:'affogato'});
 assert.deepEqual(await db.prepare('SELECT COUNT(*) AS n,COUNT(DISTINCT email) AS people FROM waitlist').first(),{n:6,people:1});
 for(const table of ['subscriptions','checkouts','orders'])assert.equal(await db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first('n'),0);
 const rateHeaders={'cf-connecting-ip':'192.0.2.2'};
 await Promise.all(Array.from({length:20},()=>post(200,signup,rateHeaders)));
 await post(429,signup,rateHeaders);
 await mf.setOptions({...options,bindings:{...bindings,PAYMENTS_ENABLED:'false'}});
 await post(200,signup,{'cf-connecting-ip':'192.0.2.3'});
 await mf.setOptions({...options,bindings:{...bindings,CHECKOUT_ENABLED:'true'}});
 await post(409,signup);
 assert.equal(calls,0);
 console.log('PASS waitlist: origin, validation, rate limit, concurrent deduplication, guests, members, multiple interests, checkout off/on and no outgoing requests.');
}finally{await mf.dispose();}
