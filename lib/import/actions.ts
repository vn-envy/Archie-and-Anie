import {parse} from 'yaml';
import type {IconId} from '../architecture/icon-catalog.ts';
import type {Kind} from '../architecture/model.ts';
import {emptyIr,slug,type IrDocument,type Relation} from '../ir/model.ts';
import {SourceLines,escapeRe,titleCase,type Imported} from './source.ts';

/** GitHub Actions workflow → IR. Jobs are components and `needs` their order; the `on:` triggers
 *  start the jobs that need nothing. Steps are not drawn one by one: only steps that reach outside
 *  the runner (cloud logins and deploys, registries, releases, artifacts) become components, with
 *  deployment environments and reusable workflows. Setup, checkout and cache actions are plumbing. */
type Step={name?:string;uses?:string;run?:string;with?:Record<string,unknown>;id?:string};
type Job={name?:string;needs?:string|string[];'runs-on'?:unknown;uses?:string;steps?:Step[];environment?:string|{name?:string;url?:string};if?:unknown;strategy?:{matrix?:unknown}};
type Target={label:string;icon:IconId;kind:Kind;verb:string;type:Relation};
const T=(label:string,icon:IconId,kind:Kind,verb:string,type:Relation='request'):Target=>({label,icon,kind,verb,type});

// Notable actions, matched on `owner/name` without the ref.
const ACTIONS:[RegExp,Target][]=[
 [/^aws-actions\/configure-aws-credentials$/,T('AWS account','security','security','assumes role','dependency')],
 [/^aws-actions\/amazon-ecr-login$/,T('Amazon ECR','registry','storage','pushes image','transfer')],
 [/^aws-actions\/amazon-ecs-/,T('Amazon ECS','cluster','service','deploys','transfer')],
 [/^aws-actions\//,T('AWS','external','external','uses')],
 [/^google-github-actions\/auth$/,T('Google Cloud','security','security','authenticates','dependency')],
 [/^google-github-actions\/deploy-cloudrun$/,T('Cloud Run','function','service','deploys','transfer')],
 [/^google-github-actions\/(deploy-appengine|deploy-cloud-functions)$/,T('Google Cloud','external','external','deploys','transfer')],
 [/^google-github-actions\/get-gke-credentials$/,T('GKE cluster','cluster','service','deploys to','transfer')],
 [/^azure\/login$/,T('Azure','security','security','authenticates','dependency')],
 [/^azure\/(webapps-deploy|functions-action|container-apps-deploy-action|static-web-apps-deploy)$/,T('Azure app','function','service','deploys','transfer')],
 [/^azure\/(k8s-deploy|aks-set-context)$/,T('AKS cluster','cluster','service','deploys','transfer')],
 [/^docker\/login-action$/,T('Container registry','registry','storage','logs in','dependency')],
 [/^docker\/build-push-action$/,T('Container registry','registry','storage','pushes image','transfer')],
 [/^cloudflare\/wrangler-action$/,T('Cloudflare Workers','function','service','deploys','transfer')],
 [/^cloudflare\/pages-action$/,T('Cloudflare Pages','client','client','deploys','transfer')],
 [/^(actions\/deploy-pages|peaceiris\/actions-gh-pages|JamesIves\/github-pages-deploy-action)$/,T('GitHub Pages','client','client','deploys','transfer')],
 [/^(amondnet\/vercel-action)$/,T('Vercel','client','client','deploys','transfer')],
 [/^(nwtgck\/actions-netlify|netlify\/actions)/,T('Netlify','client','client','deploys','transfer')],
 [/^actions\/upload-artifact$/,T('Build artifacts','storage','storage','uploads','write')],
 [/^actions\/download-artifact$/,T('Build artifacts','storage','storage','downloads','read')],
 [/^(softprops\/action-gh-release|ncipollo\/release-action|actions\/create-release)$/,T('GitHub Releases','registry','storage','publishes','transfer')],
 [/^pypa\/gh-action-pypi-publish$/,T('PyPI','registry','storage','publishes','transfer')],
 [/^(JS-DevTools\/npm-publish|changesets\/action)$/,T('npm registry','registry','storage','publishes','transfer')],
 [/^codecov\/codecov-action$/,T('Codecov','external','external','uploads coverage','transfer')],
 [/^(hashicorp\/setup-terraform)$/,T('Terraform','builder','service','applies','dependency')],
];
// Shell commands that reach outside the runner.
const RUNS:[RegExp,Target][]=[
 [/\bdocker\s+push\b/,T('Container registry','registry','storage','pushes image','transfer')],
 [/\b(kubectl\s+(apply|set\s+image|rollout)|helm\s+(upgrade|install)|skaffold\s+(run|deploy))\b/,T('Kubernetes cluster','cluster','service','deploys','transfer')],
 [/\bnpm\s+publish\b|\bpnpm\s+publish\b|\byarn\s+npm\s+publish\b/,T('npm registry','registry','storage','publishes','transfer')],
 [/\b(twine\s+upload|poetry\s+publish|uv\s+publish)\b/,T('PyPI','registry','storage','publishes','transfer')],
 [/\bgcloud\s+(run\s+deploy|app\s+deploy|functions\s+deploy)\b/,T('Google Cloud','external','external','deploys','transfer')],
 [/\bwrangler\s+(deploy|publish)\b/,T('Cloudflare Workers','function','service','deploys','transfer')],
 [/\bterraform\s+apply\b/,T('Terraform','builder','service','applies','dependency')],
];

export function importActions(text:string):Imported<IrDocument>{
 const src=new SourceLines(text),warnings:string[]=[];
 const wf=parse(text,{maxAliasCount:50,prettyErrors:true}) as {name?:string;on?:unknown;true?:unknown;jobs?:Record<string,Job>};
 if(!wf||typeof wf!=='object'||!wf.jobs||typeof wf.jobs!=='object'||Array.isArray(wf.jobs))throw new Error('No jobs found. Paste a GitHub Actions workflow with a top-level "jobs:" section.');
 // YAML 1.1 readers turn a bare `on` key into true; accept both spellings.
 const on=wf.on??wf.true;
 const events=typeof on==='string'?[on]:Array.isArray(on)?on.map(String):on&&typeof on==='object'?Object.keys(on):[];
 const ir=emptyIr(wf.name?.trim()||'GitHub Actions workflow'),taken=new Set<string>(),ids=new Map<string,string>();
 const jobsAt=src.find(/^jobs:\s*(#.*)?$/)?.line??0;
 const lineOf=(job:string)=>src.find(new RegExp(`^\\s{1,8}["']?${escapeRe(job)}["']?:\\s*(#.*)?$`),jobsAt);
 const within=(job:string,pattern:RegExp)=>src.quote(pattern,lineOf(job)?.line??jobsAt)||lineOf(job)?.text||job;
 const names=Object.keys(wf.jobs);
 if(!names.length)throw new Error('This workflow has no jobs.');
 for(const name of names){
  const j=wf.jobs[name]??{},id=slug(name,taken);ids.set(name,id);
  // Names written as expressions (`${{ matrix.os }}`) read badly; keep the job id then.
  const label=typeof j.name==='string'&&!j.name.includes('${{')?j.name:titleCase(name);
  const words=`${name} ${label}`.toLowerCase();
  const icon:IconId=j.uses?'handoff':/deploy|release|publish|ship/.test(words)?'pipeline':/test|check|lint|verify|e2e|typecheck|audit/.test(words)?'evaluate':/build|compile|bundle|package/.test(words)?'builder':'step';
  const steps=(j.steps??[]).length;
  ir.concepts.push({id,label:label.slice(0,45),kind:'pipeline',icon,
   description:(j.uses?`Calls ${j.uses}`:`${steps} step${steps===1?'':'s'}${typeof j['runs-on']==='string'&&!j['runs-on'].includes('${{')?` on ${j['runs-on']}`:''}${j.strategy?.matrix?', matrix':''}${typeof j.if==='string'?`; runs if ${j.if}`:''}`).slice(0,350),
   evidence:lineOf(name)?.text??name});
 }
 const add=(from:string,to:string,type:Relation,label:string,evidence:string)=>{
  if(from===to||ir.relations.some(r=>r.from===from&&r.to===to&&r.type===type))return;
  ir.relations.push({from,to,type,label:label.slice(0,55),evidence});
 };
 const needs=(j:Job)=>typeof j.needs==='string'?[j.needs]:Array.isArray(j.needs)?j.needs.map(String):[];
 if(events.length){
  const trigger=slug('triggers',taken),pretty=events.map(e=>e.replace(/_/g,' ')).join(', ');
  ir.concepts.unshift({id:trigger,label:titleCase(pretty).slice(0,45)||'Trigger',kind:'pipeline',icon:'start',description:`Runs on ${pretty}`.slice(0,350),evidence:src.quote(/^["']?(on|true)["']?:/)||'on'});
  for(const name of names)if(!needs(wf.jobs[name]??{}).length)add(trigger,ids.get(name)!,'event','starts',src.quote(/^["']?(on|true)["']?:/)||'on');
 }else warnings.push('No "on:" triggers found; the jobs are drawn without a start.');
 for(const name of names){
  for(const n of needs(wf.jobs[name]??{})){
   if(!ids.has(n)){warnings.push(`${name} needs unknown job ${n}.`);continue;}
   add(ids.get(n)!,ids.get(name)!,'sequence','then',within(name,new RegExp(`^\\s*(needs:.*|-\\s*)["']?${escapeRe(n)}\\b`)));
  }
 }
 // Reach outside the runner: one component per destination, shared across jobs.
 const outside=new Map<string,string>();
 const target=(t:Target,evidence:string)=>{let id=outside.get(t.label);
  if(!id){id=slug(t.label,taken);outside.set(t.label,id);ir.concepts.push({id,label:t.label,kind:t.kind,icon:t.icon,description:`Reached from the workflow: ${t.verb}`,evidence});}
  return id;};
 for(const name of names){
  const j=wf.jobs[name]??{},from=ids.get(name)!;
  if(typeof j.uses==='string'){
   // A reusable workflow: local ones are part of this repository, remote ones are external.
   const local=j.uses.startsWith('./'),file=j.uses.split('@')[0].split('/').pop()!;
   const t=T(local?`${file} workflow`:j.uses.split('@')[0].split('/').slice(0,2).join('/'),local?'handoff':'external',local?'pipeline':'external','runs','dependency');
   const id=target(t,within(name,/^\s*uses:/));add(from,id,'dependency','runs',within(name,/^\s*uses:/));
  }
  const env=typeof j.environment==='string'?j.environment:j.environment?.name;
  if(env&&!env.includes('${{')){const id=target(T(`${titleCase(env)} environment`,'environment','external','deploys to','transfer'),within(name,/^\s*environment:/));add(from,id,'transfer','deploys to',within(name,/^\s*environment:/));}
  let registry:Target|null=null;
  for(const s of j.steps??[]){
   const action=typeof s.uses==='string'?s.uses.split('@')[0]:'';
   const hit=action?ACTIONS.find(([re])=>re.test(action))?.[1]:undefined;
   if(hit){if(hit.label==='Amazon ECR'||hit.label==='Container registry')registry=hit;
    if(hit.label==='Container registry'&&registry&&registry.label!=='Container registry')continue;
    const ev=within(name,new RegExp(`uses:\\s*["']?${escapeRe(action)}`));
    add(hit.type==='read'?target(hit,ev):from,hit.type==='read'?from:target(hit,ev),hit.type,hit.verb,ev);continue;}
   if(typeof s.run==='string')for(const [re,t] of RUNS)if(re.test(s.run)){
    // `docker push` after a registry login goes to that registry.
    const dest=t.label==='Container registry'&&registry?registry:t;
    const ev=within(name,new RegExp(re.source.replace(/\\b/g,'')));
    add(from,target(dest,ev),dest.type,t.verb,ev);
   }
  }
 }
 if(names.length>40)warnings.push(`This workflow has ${names.length} jobs; consider importing a smaller workflow.`);
 ir.notes.push('Drawn from the workflow file only: setup, checkout and cache steps are not shown.');
 return {ir,warnings};
}
