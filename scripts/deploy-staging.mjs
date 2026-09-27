import {spawnSync} from 'node:child_process';
import {existsSync,readFileSync,writeFileSync,statSync,readdirSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import path from 'node:path';
import './sites-env.mjs';

/** Build and deploy `develop` to the Cloudflare *staging* Worker described by config/staging.json.
 *  Production (the OpenAI Sites deployment in .openai/hosting.json) is never read or written here.
 *    npm run deploy:staging -- --dry-run   build + bundle-size report, no account calls
 *    npm run deploy:staging -- --setup     create the staging D1 and R2 (idempotent), record the D1 id
 *    npm run deploy:staging                build, apply drizzle/ migrations to remote D1, deploy,
 *                                          set RATE_LIMIT_SECRET once, print the URL
 *  Flags: --no-build (reuse dist/), --no-r2 (deploy without the bucket; sharing answers 503).
 *  Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID in the environment. Provider keys, Turnstile
 *  and payments are deliberately not configured, so staging cannot spend money: examples, tier 0
 *  imports, editing and sharing work; custom generation answers 503. */
const args=new Set(process.argv.slice(2)),dry=args.has('--dry-run'),noR2=args.has('--no-r2');
const cfgPath='config/staging.json',cfg=JSON.parse(readFileSync(cfgPath,'utf8'));
const wrangler=(argv,opts={})=>{const r=spawnSync(process.execPath,['./node_modules/wrangler/bin/wrangler.js',...argv],{encoding:'utf8',stdio:opts.input!==undefined?['pipe','pipe','pipe']:opts.inherit?'inherit':'pipe',input:opts.input});if(opts.inherit)return r;const out=(r.stdout||'')+(r.stderr||'');if(r.status!==0&&!opts.allowFail)throw new Error(`wrangler ${argv[0]} ${argv[1]||''} failed:\n${out}`);return {...r,out};};
const need=()=>{for(const v of ['CLOUDFLARE_API_TOKEN','CLOUDFLARE_ACCOUNT_ID'])if(!process.env[v])throw new Error(`Set ${v} (a token with Workers Scripts, D1 and R2 edit on the account).`);};
const api=async p=>{const r=await fetch(`https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}${p}`,{headers:{authorization:`Bearer ${process.env.CLOUDFLARE_API_TOKEN}`}});return r.json();};

if(args.has('--setup')){
 need();
 if(!cfg.d1.id){
  // `d1 list --json` makes setup idempotent: an existing database of the same name is reused.
  const found=JSON.parse(wrangler(['d1','list','--json']).stdout).find(d=>d.name===cfg.d1.name);
  cfg.d1.id=found?.uuid||/database_id"?\s*[:=]\s*"([0-9a-f-]{36})"/.exec(wrangler(['d1','create',cfg.d1.name]).out)?.[1]||'';
  if(!cfg.d1.id)throw new Error('Could not read the new D1 id.');
  writeFileSync(cfgPath,JSON.stringify(cfg,null,2)+'\n');console.log(`D1 ${cfg.d1.name} = ${cfg.d1.id} (recorded in ${cfgPath}; commit it, it is not a secret)`);
 }
 if(!noR2){const r=wrangler(['r2','bucket','create',cfg.r2.name],{allowFail:true});if(r.status!==0&&!/already exists/i.test(r.out))throw new Error(/10042|enable R2/i.test(r.out)?'R2 is not enabled on this account: enable it once in the Cloudflare dashboard (R2 Object Storage), or rerun with --no-r2.':r.out);console.log(`R2 ${cfg.r2.name} ready`);}
 process.exit(0);
}

if(!args.has('--no-build')){const b=spawnSync(process.execPath,['scripts/run-framework.mjs','build'],{stdio:'inherit'});if(b.status!==0)process.exit(b.status??1);}
const built=JSON.parse(readFileSync('dist/server/wrangler.json','utf8'));
let origin=cfg.origin||'';
if(!dry){
 need();if(!cfg.d1.id)throw new Error('Run npm run deploy:staging -- --setup first.');
 const sub=await api('/workers/subdomain');
 if(!sub.success||!sub.result?.subdomain)throw new Error('This account has no workers.dev subdomain yet: open Workers & Pages in the Cloudflare dashboard once to create it.');
 origin||=`https://${cfg.worker}.${sub.result.subdomain}.workers.dev`;
}
// Derived from the build's own wrangler.json so bindings, compatibility and assets stay exactly what
// vinext produced; only identity, bindings' targets and plain vars change.
const out={...built,name:cfg.worker,topLevelName:cfg.worker,workers_dev:true,
 d1_databases:[{binding:cfg.d1.binding,database_name:cfg.d1.name,database_id:cfg.d1.id||'00000000-0000-4000-8000-000000000000',migrations_dir:path.relative('dist/server',path.resolve('drizzle'))}],
 r2_buckets:noR2?[]:[{binding:cfg.r2.binding,bucket_name:cfg.r2.name}],
 vars:{...built.vars,...cfg.vars,...(origin?{SITE_ORIGIN:origin}:{})}};
// The Sites build marks OPENAI_API_KEY required; staging deliberately runs without provider keys.
delete out.secrets;
const staged='dist/server/wrangler.staging.json';writeFileSync(staged,JSON.stringify(out));

const bundle=()=>{let files=0,bytes=0,gz=0;const walk=d=>{for(const n of readdirSync(d,{withFileTypes:true})){const p=path.join(d,n.name);if(n.isDirectory())walk(p);else if(/\.(m?js|wasm|json)$/.test(n.name)&&!n.name.startsWith('wrangler')){files++;const b=readFileSync(p);bytes+=b.length;gz+=gzipSync(b).length;}}};walk('dist/server');let assets=0,big=0;const count=d=>{for(const n of readdirSync(d,{withFileTypes:true})){const p=path.join(d,n.name);if(n.isDirectory())count(p);else{assets++;if(statSync(p).size>25*1024*1024)big++;}}};count('dist/client');return {files,mb:(bytes/1048576).toFixed(2),gzMb:(gz/1048576).toFixed(2),assets,over25mb:big};};
const size=bundle();
console.log(`Worker modules: ${size.files} files, ${size.mb} MB raw, ~${size.gzMb} MB gzipped (free plan 3 MB, paid 10 MB). Static assets: ${size.assets} (limit 20,000), ${size.over25mb} over 25 MB.`);
if(dry){const r=wrangler(['deploy','--dry-run','--config',staged,'--outdir','.wrangler/staging-dry-run'],{allowFail:true});console.log(r.out.split('\n').filter(l=>/Total Upload|gzip|error|✘/i.test(l)).join('\n'));process.exit(r.status??0);}

// Migrations are tracked by wrangler in the d1_migrations table, so reruns apply only new files.
console.log('Applying drizzle/ migrations to the remote staging D1…');
if(wrangler(['d1','migrations','apply',cfg.d1.binding,'--remote','--config',staged],{inherit:true}).status!==0)process.exit(1);
console.log(`Deploying ${cfg.worker}…`);
const dep=wrangler(['deploy','--config',staged],{inherit:true});
if(dep.status!==0){console.error('Deploy failed. If the error names script size, the Worker bundle is over the plan limit: move lib/architecture/isometry-data.json out of the bundle (serve it as a static asset) or use the paid plan.');process.exit(dep.status??1);}
// Generated once; wrangler secret list shows names only, so the value never leaves this process.
const names=JSON.parse(wrangler(['secret','list','--config',staged,'--format','json'],{allowFail:true}).stdout||'[]').map(s=>s.name);
if(!names.includes('RATE_LIMIT_SECRET')){wrangler(['secret','put','RATE_LIMIT_SECRET','--config',staged],{input:randomBytes(32).toString('hex')});console.log('RATE_LIMIT_SECRET set (generated, not printed).');}
console.log(`Staging: ${origin}`);
