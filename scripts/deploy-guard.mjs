/** The required-secrets guard scripts/deploy.mjs runs after the build and before any migration or deploy: every name in
 *  the config's `required_secrets` must already be a secret on the Worker, or the deploy stops with nothing changed.
 *  Production requires CHECKOUT_ENABLED (the sales pause); staging requires none. It reads `wrangler secret list`, which
 *  returns names only, never values: it proves a secret exists, not what it holds (CHECKOUT_ENABLED=true passes as well
 *  as false). A plain variable does not count, since every deploy replaces those. Fails closed: a list call that fails or
 *  answers anything but a JSON list of {name} stops the deploy too. Either environment also stops when a Worker secret has
 *  the name of a plain variable this deploy writes (`vars`, the staged config's): a Worker cannot have both under one
 *  name, so wrangler deploy would fail after the migrations had run, or the secret would hide the config's value.
 *  Pure, so scripts/check-payments.mjs tests it.
 *  `list` is that call's {status,stdout,out}; returns the names seen, whether the list was read (`listed`), and the error
 *  to print ('' to go ahead). */
const NEEDS={CHECKOUT_ENABLED:{value:'false',why:c=>`Without it this build falls back to the config's PAYMENTS_ENABLED=${c.vars?.PAYMENTS_ENABLED}${c.vars?.PAYMENTS_ENABLED==='true'?' and opens sales of the new menu the moment it is live':''}.`}};
export const secretGuard=(cfg,{status,stdout,out}={},vars={})=>{
 let names=null;try{const l=JSON.parse(stdout||'');if(status===0&&Array.isArray(l)&&l.every(s=>typeof s?.name==='string'))names=l.map(s=>s.name);}catch{}
 const required=cfg.required_secrets||[],have=new Set(names||[]),w=cfg.worker,head=`${w} deploy stopped before any migration or deploy`,rerun=`re-run the Deploy workflow for ${cfg.branch} (GitHub → Actions → Deploy → the failed run → Re-run all jobs), or, deploying by hand, run the same node scripts/deploy.mjs command again.`;
 const both=Object.keys(vars||{}).filter(n=>have.has(n)),clash=both.length?`${head}: ${both.join(', ')} ${both.length>1?'are Worker secrets':'is a Worker secret'}, and this deploy writes ${both.length>1?'them as plain variables':'it as a plain variable'} from the config. A Worker cannot have both under one name, so wrangler deploy would fail after the migrations had run. Nothing was changed.\nThe config's value is the one this build should run with: delete the secret${both.length>1?'s':''} (Workers & Pages → ${w} → Settings → Variables and Secrets → the secret → Delete, or the command below), then ${rerun}\n${both.map(n=>`  npx wrangler secret delete ${n} --name ${w}`).join('\n')}`:'';
 if(!required.length)return {have,listed:!!names,error:clash};
 if(!names)return {have,listed:false,error:`${head}: could not list the Worker's secrets to check that ${required.join(', ')} ${required.length>1?'exist':'exists'} (wrangler secret list ${status===0?'answered something that is not a JSON list':'failed'}). Nothing was changed.\nFix the cause in wrangler's output below (usually the Cloudflare token or account id, or a Cloudflare outage), then ${rerun}\n${String(out||'').trim().slice(-2000)}`};
 const missing=required.filter(n=>!have.has(n));
 return {have,listed:true,error:[...missing.map(n=>{const v=NEEDS[n]?.value||'<value>';return `${head}: the Worker has no secret named ${n}. Nothing was changed.\n${NEEDS[n]?.why(cfg)||'This build needs it.'}\nSet ${n} as a Worker secret, value ${v}, one of two ways:\n  1. Cloudflare dashboard: Workers & Pages → ${w} → Settings → Variables and Secrets → Add → type Secret (not Text) → name ${n}, value ${v} → Deploy.\n  2. Or from a checkout of this repo: npx wrangler secret put ${n} --name ${w}   (type ${v} when it asks for the value)\nThen ${rerun}\nThis check sees secret names only, never values: it confirms ${n} exists, not that it is ${v}.`;}),clash].filter(Boolean).join('\n\n')};
};
/** Which secrets the deploy uploads after it deploys, decided before any migration: each name in the config's `secrets` is
 *  filled from the first of its environment variables that is set, and a RATE_LIMIT_SECRET the Worker lacks is generated
 *  (`fresh`). `keep` (--keep-secrets) fills nothing from the environment, as the Deploy workflow does with only the
 *  Cloudflare token. A secret already on the Worker is replaced only with `replace` (--replace-secrets): a shell that holds
 *  other values under the same names (a test-mode Dodo key, another OAuth app) would otherwise overwrite the Worker's
 *  without a word, so the deploy stops first and names them, never their values. `have` is secretGuard's names; with the
 *  list unread (`listed` false, staging only) any name may be on the Worker, so nothing is generated and every value from
 *  the environment counts as a replacement. Pure, so scripts/check-payments.mjs tests it. */
export const secretPlan=(cfg,env,{have,listed},{keep=false,replace=false,fresh}={})=>{
 const bulk={},notes=[];
 for(const [name,sources] of Object.entries(cfg.secrets||{})){const value=keep?'':sources.map(v=>env[v]).find(Boolean);
  if(value)bulk[name]=value;else if(!have.has(name))notes.push(`secret ${name} not set (${keep?'--keep-secrets':`no ${sources.join(' or ')} in the environment`})`);}
 if(listed&&!have.has('RATE_LIMIT_SECRET')&&fresh)bulk.RATE_LIMIT_SECRET=fresh();
 const replacing=Object.keys(bulk).filter(n=>!listed||have.has(n)),w=cfg.worker;
 return {bulk,notes,error:replacing.length&&!replace?`${w} deploy stopped before any migration or deploy: this shell's environment would replace ${replacing.join(', ')}${listed?', already set on the Worker':', which may already be set on the Worker (its secrets could not be listed)'}. Nothing was changed.\nThe Deploy workflow leaves every Worker secret as it is. To do the same, run the same command again with --keep-secrets. To replace ${replacing.length>1?'them':'it'} with this environment's values, run it with --replace-secrets.`:''};
};
