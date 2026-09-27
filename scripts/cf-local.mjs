import {spawn,spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import './sites-env.mjs';

/** Run the compiled Worker on the local Cloudflare runtime (workerd via wrangler) with local D1
 *  and R2. Nothing reaches a Cloudflare account: state lives in .wrangler/state and every
 *  migration in drizzle/ is applied to the local database first.
 *  Usage: npm run build && npm run cf:local [-- --port 8787] */
const config='dist/server/wrangler.json',state='.wrangler/state';
if(!existsSync(config))throw new Error('Run npm run build first.');
const port=process.argv.includes('--port')?process.argv[process.argv.indexOf('--port')+1]:'8787';
const wrangler=['./node_modules/wrangler/bin/wrangler.js'];
// Local-only secrets. Provider keys are deliberately absent, so custom generation stays off
// and nothing can spend money; examples, tier 0 imports, editing and sharing still work.
// Kept outside dist/ so a rebuild does not rotate the rate-limit secret mid-session. Passed as
// --var bindings: the Worker reads settings from its env, which --env-file does not populate.
const vars='.wrangler/local.env';
mkdirSync('.wrangler',{recursive:true});
if(!existsSync(vars))writeFileSync(vars,`SITE_ORIGIN=http://127.0.0.1:${port}\nRATE_LIMIT_SECRET=${randomBytes(32).toString('hex')}\n`);
for(const file of readdirSync('drizzle').filter(n=>n.endsWith('.sql')).sort()){
 const run=spawnSync(process.execPath,[...wrangler,'d1','execute','DB','--local','--persist-to',state,'--config',config,'--file',`drizzle/${file}`,'--yes'],{encoding:'utf8'});
 // Re-running an applied migration fails on existing tables; that is expected on a warm state.
 if(run.status!==0&&!/already exists|duplicate column/i.test(run.stdout+run.stderr))throw new Error(`Migration ${file} failed:\n${run.stderr||run.stdout}`);
}
const server=spawn(process.execPath,[...wrangler,'dev','--config',config,...readFileSync(vars,'utf8').trim().split('\n').flatMap(line=>['--var',line.replace('=',':')]),'--local','--persist-to',state,'--ip','127.0.0.1','--port',port,'--inspector-port','0'],{stdio:'inherit'});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.kill(signal));
server.on('exit',code=>process.exit(code??0));
