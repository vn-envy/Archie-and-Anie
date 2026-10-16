/** The required-secrets guard scripts/deploy.mjs runs after the build and before any migration or deploy: every name in
 *  the config's `required_secrets` must already be a secret on the Worker, or the deploy stops with nothing changed.
 *  Production requires CHECKOUT_ENABLED (the sales pause); staging requires none. It reads `wrangler secret list`, which
 *  returns names only, never values: it proves a secret exists, not what it holds (CHECKOUT_ENABLED=true passes as well
 *  as false). A plain variable does not count, since every deploy replaces those. Fails closed: a list call that fails or
 *  answers anything but a JSON list of {name} stops the deploy too. Pure, so scripts/check-payments.mjs tests it.
 *  `list` is that call's {status,stdout,out}; returns the names seen and the error to print ('' to go ahead). */
const NEEDS={CHECKOUT_ENABLED:{value:'false',why:c=>`Without it this build falls back to the config's PAYMENTS_ENABLED=${c.vars?.PAYMENTS_ENABLED}${c.vars?.PAYMENTS_ENABLED==='true'?' and opens sales of the new menu the moment it is live':''}.`}};
export const secretGuard=(cfg,{status,stdout,out}={})=>{
 let names=null;try{const l=JSON.parse(stdout||'');if(status===0&&Array.isArray(l)&&l.every(s=>typeof s?.name==='string'))names=l.map(s=>s.name);}catch{}
 const required=cfg.required_secrets||[],have=new Set(names||[]),w=cfg.worker,head=`${w} deploy stopped before any migration or deploy`,rerun=`re-run the Deploy workflow for ${cfg.branch} (GitHub → Actions → Deploy → the failed run → Re-run all jobs).`;
 if(!required.length)return {have,error:''};
 if(!names)return {have,error:`${head}: could not list the Worker's secrets to check that ${required.join(', ')} ${required.length>1?'exist':'exists'} (wrangler secret list ${status===0?'answered something that is not a JSON list':'failed'}). Nothing was changed.\nFix the cause in wrangler's output below (usually the Cloudflare token or account id, or a Cloudflare outage), then ${rerun}\n${String(out||'').trim().slice(-2000)}`};
 const missing=required.filter(n=>!have.has(n));
 return {have,error:missing.map(n=>{const v=NEEDS[n]?.value||'<value>';return `${head}: the Worker has no secret named ${n}. Nothing was changed.\n${NEEDS[n]?.why(cfg)||'This build needs it.'}\nSet ${n} as a Worker secret, value ${v}, one of two ways:\n  1. Cloudflare dashboard: Workers & Pages → ${w} → Settings → Variables and Secrets → Add → type Secret (not Text) → name ${n}, value ${v} → Deploy.\n  2. Or from a checkout of this repo: npx wrangler secret put ${n} --name ${w}   (type ${v} when it asks for the value)\nThen ${rerun}\nThis check sees secret names only, never values: it confirms ${n} exists, not that it is ${v}.`;}).join('\n\n')};
};
