import {spawn,spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,statSync,readdirSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import path from 'node:path';
import './sites-env.mjs';
import {edgeWrapper} from './edge-wrapper.mjs';
import {secretGuard,secretPlan} from './deploy-guard.mjs';

/** Builds and deploys one environment to Cloudflare. Two environments, two branches:
 *    staging     develop → archie-anie-staging.<account>.workers.dev  (payments off)
 *    production  main    → https://archieanie.app (and www, redirected)  (live payments)
 *  Each has its own Worker, D1 database, R2 bucket and secrets (config/<env>.json); nothing is shared.
 *
 *    node scripts/deploy.mjs <env> --setup      create its D1 and R2 (idempotent), record the D1 id
 *    node scripts/deploy.mjs <env>              build, migrate D1, deploy, sync secrets from the environment
 *    node scripts/deploy.mjs <env> --keep-secrets   the same, leaving every Worker secret as it is (as Actions does)
 *    node scripts/deploy.mjs <env> --dry-run    build and bundle report only, no account calls
 *  Flags: --no-build (reuse dist/), --any-branch (staging only: deploy a feature branch), --replace-secrets (let the
 *  environment's values replace secrets already on the Worker; without it such a deploy stops before migrating).
 *  Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID. Production refuses anything but a clean main that
 *  matches origin/main (or the main branch in GitHub Actions), and stops before migrating or deploying unless every
 *  secret in the config's `required_secrets` (production: CHECKOUT_ENABLED) is already on the Worker; see
 *  scripts/deploy-guard.mjs. Secret values are read from environment variables named in the config and piped to
 *  wrangler; they are never printed or written to disk. */
const [envName,...rest]=process.argv.slice(2),args=new Set(rest),dry=args.has('--dry-run');
if(!['staging','production'].includes(envName)){console.error('Usage: node scripts/deploy.mjs staging|production [--setup|--dry-run|--no-build]');process.exit(2);}
const cfgPath=`config/${envName}.json`,cfg=JSON.parse(readFileSync(cfgPath,'utf8'));
const wrangler=(argv,opts={})=>{const r=spawnSync(process.execPath,['./node_modules/wrangler/bin/wrangler.js',...argv],{encoding:'utf8',stdio:opts.input!==undefined?['pipe','pipe','pipe']:opts.inherit?'inherit':'pipe',input:opts.input});if(opts.inherit)return r;const out=(r.stdout||'')+(r.stderr||'');if(r.status!==0&&!opts.allowFail)throw new Error(`wrangler ${argv[0]} ${argv[1]||''} failed:\n${out}`);return {...r,out};};
const git=a=>spawnSync('git',a,{encoding:'utf8'}).stdout.trim();
// wrangler with its output shown as it comes and also kept, so a line of it can be read afterwards.
const tee=argv=>new Promise((resolve,reject)=>{const c=spawn(process.execPath,['./node_modules/wrangler/bin/wrangler.js',...argv],{stdio:['inherit','pipe','pipe']});let out='';for(const [from,to] of [[c.stdout,process.stdout],[c.stderr,process.stderr]])from.on('data',d=>{to.write(d);out+=d;});c.on('error',reject);c.on('close',status=>resolve({status,out}));});
/** Exit criterion 8 (docs/strategy/p2-explain-foundation-plan.md, D14): Cloudflare's own "Worker Startup Time" for the
 *  version just deployed. The platform limit is 1 s; a staging deploy at 400 ms or more fails the job. */
const STARTUP_LIMIT_MS=400;
const startupMs=out=>{const m=/Worker Startup Time:\s*([\d.]+)\s*ms/.exec(out.replace(/\x1b\[[0-9;]*m/g,''));return m?Number(m[1]):null;};
const need=()=>{for(const v of ['CLOUDFLARE_API_TOKEN','CLOUDFLARE_ACCOUNT_ID'])if(!process.env[v])throw new Error(`Set ${v} (a token with Workers Scripts, Workers Routes, D1, R2 and DNS edit on the account).`);};
const api=async p=>{const r=await fetch(`https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}${p}`,{headers:{authorization:`Bearer ${process.env.CLOUDFLARE_API_TOKEN}`}});return r.json();};

// Branch guard: what is deployed is always what the branch says.
if(!dry&&!args.has('--setup')){
 const ci=process.env.GITHUB_ACTIONS==='true',branch=ci?(process.env.GITHUB_REF||'').replace('refs/heads/',''):git(['rev-parse','--abbrev-ref','HEAD']);
 if(branch!==cfg.branch&&!(envName==='staging'&&args.has('--any-branch')))throw new Error(`${envName} deploys from ${cfg.branch}; this is ${branch}.`);
 if(envName==='production'&&!ci){
  if(git(['status','--porcelain']))throw new Error('Production deploys from a clean tree. Commit or stash first.');
  spawnSync('git',['fetch','-q','origin',cfg.branch]);
  if(git(['rev-parse','HEAD'])!==git(['rev-parse',`origin/${cfg.branch}`]))throw new Error(`Local ${cfg.branch} must match origin/${cfg.branch}: push or pull first.`);
 }
}

if(args.has('--setup')){
 need();
 if(!cfg.d1.id){
  // `d1 list --json` makes setup idempotent: an existing database of the same name is reused.
  const found=JSON.parse(wrangler(['d1','list','--json']).stdout).find(d=>d.name===cfg.d1.name);
  cfg.d1.id=found?.uuid||/database_id"?\s*[:=]\s*"([0-9a-f-]{36})"/.exec(wrangler(['d1','create',cfg.d1.name]).out)?.[1]||'';
  if(!cfg.d1.id)throw new Error('Could not read the new D1 id.');
  writeFileSync(cfgPath,JSON.stringify(cfg,null,2)+'\n');console.log(`D1 ${cfg.d1.name} = ${cfg.d1.id} (recorded in ${cfgPath}; commit it, it is not a secret)`);
 }
 const r=wrangler(['r2','bucket','create',cfg.r2.name],{allowFail:true});if(r.status!==0&&!/already exists/i.test(r.out))throw new Error(r.out);console.log(`R2 ${cfg.r2.name} ready`);
 process.exit(0);
}

if(!args.has('--no-build')){const b=spawnSync(process.execPath,['scripts/run-framework.mjs','build'],{stdio:'inherit'});if(b.status!==0)process.exit(b.status??1);}
const built=JSON.parse(readFileSync('dist/server/wrangler.json','utf8'));
let origin=cfg.origin||'';
if(!dry){
 need();if(!cfg.d1.id)throw new Error(`Run node scripts/deploy.mjs ${envName} --setup first.`);
 if(!origin){const sub=await api('/workers/subdomain');if(!sub.success||!sub.result?.subdomain)throw new Error('This account has no workers.dev subdomain yet: open Workers & Pages in the Cloudflare dashboard once.');origin=`https://${cfg.worker}.${sub.result.subdomain}.workers.dev`;}
}
// Custom domains get a small wrapper (scripts/edge-wrapper.mjs): any www. host is sent to the bare domain with a 301,
// everything else goes to the app untouched. Production also gets http→https and HSTS there.
let main=built.main;
if(cfg.domains?.length){
 main='edge.js';
 writeFileSync('dist/server/edge.js',edgeWrapper(built.main,envName==='production'));
}
// Derived from the build's own wrangler.json so bindings, compatibility and assets stay exactly what
// vinext produced; only identity, bindings' targets, routes and plain vars change.
const out={...built,main,name:cfg.worker,topLevelName:cfg.worker,workers_dev:!cfg.domains?.length,
 ...(cfg.domains?.length?{routes:cfg.domains.map(pattern=>({pattern,custom_domain:true}))}:{}),
 d1_databases:[{binding:cfg.d1.binding,database_name:cfg.d1.name,database_id:cfg.d1.id||'00000000-0000-4000-8000-000000000000',migrations_dir:path.relative('dist/server',path.resolve('drizzle'))}],
 r2_buckets:[{binding:cfg.r2.binding,bucket_name:cfg.r2.name}],
 vars:{...built.vars,...cfg.vars,...(origin?{SITE_ORIGIN:origin}:{})}};
// Secrets are set below (or by hand); the build's own secret declarations would make deploys fail without them.
delete out.secrets;
const staged=`dist/server/wrangler.${envName}.json`;writeFileSync(staged,JSON.stringify(out));

const bundle=()=>{let files=0,bytes=0,gz=0;const walk=d=>{for(const n of readdirSync(d,{withFileTypes:true})){const p=path.join(d,n.name);if(n.isDirectory())walk(p);else if(/\.(m?js|wasm|json)$/.test(n.name)&&!n.name.startsWith('wrangler')){files++;const b=readFileSync(p);bytes+=b.length;gz+=gzipSync(b).length;}}};walk('dist/server');let assets=0,big=0;const count=d=>{for(const n of readdirSync(d,{withFileTypes:true})){const p=path.join(d,n.name);if(n.isDirectory())count(p);else{assets++;if(statSync(p).size>25*1024*1024)big++;}}};count('dist/client');return {files,mb:(bytes/1048576).toFixed(2),gzMb:(gz/1048576).toFixed(2),assets,over25mb:big};};
const size=bundle();
console.log(`Worker modules: ${size.files} files, ${size.mb} MB raw, ~${size.gzMb} MB gzipped (the limit is 64 MiB uncompressed on Free and Paid; gzip is not limited). Static assets: ${size.assets} (limit 20,000 on Free, 100,000 on Paid; the P2 budget is 8,000), ${size.over25mb} over 25 MB.`);
if(dry){const r=wrangler(['deploy','--dry-run','--config',staged,'--outdir',`.wrangler/${envName}-dry-run`],{allowFail:true});console.log(r.out.split('\n').filter(l=>/Total Upload|gzip|error|✘/i.test(l)).join('\n'));process.exit(r.status??0);}

// Required secrets, by name only (wrangler never lists values), before anything on the account changes. The list
// call fails closed for production; a secret named like one of the vars written here stops either environment. Its
// names also decide which secrets below are left as they are.
const guard=secretGuard(cfg,wrangler(['secret','list','--config',staged,'--format','json'],{allowFail:true}),out.vars);
if(guard.error){console.error(guard.error);if(process.env.GITHUB_ACTIONS==='true')console.log(`::error title=${envName} deploy stopped::${guard.error.split('\n')[0]}`);process.exit(1);}
// Secrets: each name in the config is filled from the first environment variable that is set (none with --keep-secrets).
// Values are piped to wrangler, never printed. Names with no value here are left as they are on the Worker, and one the
// Worker already has is replaced only with --replace-secrets: otherwise the deploy stops here, before anything changes.
const plan=secretPlan(cfg,process.env,guard,{keep:args.has('--keep-secrets'),replace:args.has('--replace-secrets'),fresh:()=>randomBytes(32).toString('hex')});
if(plan.error){console.error(plan.error);if(process.env.GITHUB_ACTIONS==='true')console.log(`::error title=${envName} deploy stopped::${plan.error.split('\n')[0]}`);process.exit(1);}
// Migrations are tracked by wrangler in the d1_migrations table, so reruns apply only new files.
console.log(`Applying drizzle/ migrations to the remote ${envName} D1…`);
if(wrangler(['d1','migrations','apply',cfg.d1.binding,'--remote','--config',staged],{inherit:true}).status!==0)process.exit(1);
console.log(`Deploying ${cfg.worker}…`);
const dep=await tee(['deploy','--config',staged]);
if(dep.status!==0){console.error('Deploy failed. If the error names script size or startup (code 10021), the Worker is over the 64 MiB or 1 s limit.');process.exit(dep.status??1);}
for(const line of plan.notes)console.log(line);
// One bulk upload (a single new Worker version) instead of one per secret, which the API throttles.
if(Object.keys(plan.bulk).length){wrangler(['secret','bulk','--config',staged],{input:JSON.stringify(plan.bulk)});console.log(`secrets set: ${Object.keys(plan.bulk).join(', ')}`);}
console.log(`${envName}: ${origin}`);
// The version is live by now: a slow start fails the staging job (after the secrets, so the Worker is complete) and
// warns on production.
const started=startupMs(dep.out),ci=process.env.GITHUB_ACTIONS==='true';
if(started===null)console.log(`${ci?'::warning title=Startup time not reported::':'Warning: '}wrangler printed no "Worker Startup Time"; exit criterion 8 was not measured for this deploy.`);
else if(started>=STARTUP_LIMIT_MS){
 const why=`Worker Startup Time ${started} ms is at or over ${STARTUP_LIMIT_MS} ms (Cloudflare's limit is 1 s).`;
 if(envName==='staging'){console.error(why);if(ci)console.log(`::error title=staging startup too slow::${why}`);process.exit(1);}
 console.log(`${ci?'::warning title=production startup slow::':'Warning: '}${why}`);
}else console.log(`Worker Startup Time ${started} ms (under ${STARTUP_LIMIT_MS} ms).`);
