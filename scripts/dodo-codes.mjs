import {readFileSync} from 'node:fs';
import {randomInt} from 'node:crypto';

/** Mints one Dodo discount code for one verified person or partner (docs/strategy/pricing-2026-10-15.md).
 *  Codes are never made in bulk: each is single use and names who it is for, so it can be traced and revoked.
 *
 *    node scripts/dodo-codes.mjs <kind> --for "<who, and how they were verified>"   print the request, send nothing
 *    node scripts/dodo-codes.mjs <kind> --for "..." --live                          create it in Dodo
 *    node scripts/dodo-codes.mjs <kind> --list                                      list this kind's codes (read only)
 *  Kinds: partner (100% off Affogato monthly for 3 billing cycles), edu (50% off Latte annual, every renewal),
 *         npo (25% off either annual plan, every renewal), oss (100% off Latte annual for 1 cycle; re-verify yearly).
 *  Flags: --code PARTNER-ABCD (default: the kind's prefix and 8 random characters), --expires-days N (default 30; 0
 *  for none): how long the code can be redeemed, not how long the discount lasts. --env staging reads
 *  config/staging.json instead of production.
 *  Product ids come from the config's DODO_PRODUCT_* vars. DODO_PAYMENTS_API_KEY is read from the environment for
 *  --live and --list and is never printed. Fields as documented for POST /discounts (docs.dodopayments.com,
 *  checked 15 October 2026): `amount` is in basis points (10000 is 100%), `restricted_to` is product ids,
 *  `subscription_cycles` left out means every renewal, `usage_limit` counts redemptions. `name` is a plain
 *  label such as "Education 50%"; who the code is for lives only in `metadata`, in case Dodo shows the name
 *  at checkout. `keep` sets `preserve_on_plan_change`: a nonprofit moving between the two annual plans
 *  keeps its 25%; every other code is tied to the one product it was made for. */
const KINDS={
 partner:{prefix:'PARTNER',percent:100,products:['DODO_PRODUCT_AFFOGATO_MONTHLY'],cycles:3,keep:false,label:'Creator Partner'},
 edu:{prefix:'EDU',percent:50,products:['DODO_PRODUCT_LATTE_ANNUAL'],cycles:null,keep:false,label:'Education'},
 npo:{prefix:'NPO',percent:25,products:['DODO_PRODUCT_LATTE_ANNUAL','DODO_PRODUCT_AFFOGATO_ANNUAL'],cycles:null,keep:true,label:'Nonprofit'},
 oss:{prefix:'OSS',percent:100,products:['DODO_PRODUCT_LATTE_ANNUAL'],cycles:1,keep:false,label:'Open-source maintainer'},
};
const argv=process.argv.slice(2),kind=KINDS[argv[0]],has=n=>argv.includes(n);
const usage='Usage: node scripts/dodo-codes.mjs partner|edu|npo|oss --for "<who, verified how>" [--code CODE] [--expires-days N] [--env staging] [--live] | <kind> --list';
const fail=m=>{console.error(m);process.exit(2);};
// A flag's value is the next word, never another flag: `--for --live` must not mint a code for "--live".
const flag=n=>{const i=argv.indexOf(n);if(i<1)return undefined;const v=argv[i+1];if(v===undefined||v.startsWith('--'))fail(`${n} needs a value.`);return v;};
if(!kind)fail(usage);
const envName=flag('--env')||'production';if(!['production','staging'].includes(envName))fail(usage);
const cfg=JSON.parse(readFileSync(`config/${envName}.json`,'utf8')),vars=cfg.vars||{};
const base=`https://${vars.DODO_PAYMENTS_ENVIRONMENT==='live_mode'?'live':'test'}.dodopayments.com`;
const key=()=>{const k=process.env.DODO_PAYMENTS_API_KEY;if(!k)fail('Set DODO_PAYMENTS_API_KEY for this Dodo business.');return k;};
const dodo=async(method,path,body)=>{const r=await fetch(base+path,{method,headers:{Authorization:`Bearer ${key()}`,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)});
 const text=await r.text();let data=null;try{data=text?JSON.parse(text):null;}catch{data={raw:text.slice(0,300)};}return {status:r.status,data};};

if(has('--list')){
 // Read only: every code of this kind, newest first as Dodo returns them.
 const rows=[];for(let page=0;page<20;page++){const {status,data}=await dodo('GET',`/discounts?code=${encodeURIComponent(kind.prefix+'-')}&page_size=100&page_number=${page}`);
  if(status!==200)fail(`Listing failed: HTTP ${status} ${JSON.stringify(data).slice(0,300)}`);rows.push(...(data.items||[]));if((data.items||[]).length<100)break;}
 const mine=rows.filter(d=>String(d.code).startsWith(kind.prefix+'-'));
 for(const d of mine)console.log([d.code,`${d.amount/100}%`,`used ${d.times_used}/${d.usage_limit??'∞'}`,d.subscription_cycles?`${d.subscription_cycles} cycles`:'every renewal',d.expires_at?`redeem by ${d.expires_at.slice(0,10)}`:'no expiry',d.metadata?.for||d.name||''].join('  ·  '));
 console.log(`${mine.length} ${kind.prefix} code${mine.length===1?'':'s'} on ${base.replace('https://','')}.`);process.exit(0);
}

const who=(flag('--for')||'').trim();if(!who||who.length>80)fail('Say who the code is for and how they were verified, in 80 characters or fewer: --for "Jane Doe, school email checked 15 Oct".');
// A setting can list several products (the first is the one on sale): a code is for the product on sale.
const products=kind.products.map(v=>{const id=String(vars[v]||'').split(',')[0].trim();if(!/^pdt_[A-Za-z0-9]+$/.test(id))fail(`${v} is missing from config/${envName}.json.`);return id;});
const ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',code=(flag('--code')||`${kind.prefix}-${Array.from({length:8},()=>ALPHABET[randomInt(ALPHABET.length)]).join('')}`).toUpperCase();
if(!code.startsWith(kind.prefix+'-')||!/^[A-Z0-9-]{6,40}$/.test(code))fail(`${kind.prefix} codes start with ${kind.prefix}- and use only letters, digits and dashes.`);
const days=Number(flag('--expires-days')??30);if(!Number.isInteger(days)||days<0||days>365)fail('--expires-days is a whole number from 0 to 365.');
const body={type:'percentage',amount:kind.percent*100,code,name:`${kind.label} ${kind.percent}%`,usage_limit:1,per_customer_usage_limit:1,restricted_to:products,
 ...(kind.cycles?{subscription_cycles:kind.cycles}:{}),...(days?{expires_at:new Date(Date.now()+days*86400000).toISOString()}:{}),
 preserve_on_plan_change:kind.keep,metadata:{kind:argv[0],for:who,pricing:'2026-10-15',minted_by:'scripts/dodo-codes.mjs'}};

if(!has('--live')){
 console.log(`Dry run (nothing sent). With --live this would send:\n\nPOST ${base}/discounts\n${JSON.stringify(body,null,2)}`);
 console.log(`\n${kind.percent}% off ${kind.products.map(v=>v.replace('DODO_PRODUCT_','').toLowerCase().replace('_',' ')).join(' or ')}, ${kind.cycles?`${kind.cycles} billing cycle${kind.cycles===1?'':'s'}`:'every renewal'}, single use${days?`, redeemable for ${days} days`:''}.`);
 process.exit(0);
}
// A code is never reused: stop if it already exists (404 is the only all-clear).
const taken=await dodo('GET',`/discounts/code/${encodeURIComponent(code)}`);
if(taken.status!==404)fail(taken.status===200?`${code} already exists. Pick another --code or leave it out.`:`Could not check ${code}: HTTP ${taken.status}.`);
const {status,data}=await dodo('POST','/discounts',body);
if(status!==200)fail(`Dodo refused the code: HTTP ${status} ${JSON.stringify(data).slice(0,400)}`);
console.log(`Created ${data.code} (${data.discount_id}): ${data.amount/100}% off ${data.restricted_to.join(', ')}, ${data.subscription_cycles?`${data.subscription_cycles} cycles`:'every renewal'}, usage limit ${data.usage_limit}${data.expires_at?`, redeem by ${data.expires_at.slice(0,10)}`:''}.`);
console.log(`Send it to ${who} yourself; the code is the only thing to share.`);
