import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {generateWithFallback,compact,legacy,type Extract} from '../../lib/architecture/provider.ts';
import {SpendBudget} from '../../lib/architecture/budget.ts';
import {renderSvg} from '../../lib/architecture/render.ts';
import {LUNA_ENDPOINT} from '../../lib/architecture/luna.ts';
import {VERIFY_ENDPOINT} from '../../lib/architecture/verify.ts';
import type {Architecture} from '../../lib/architecture/model.ts';

/** Experiment E1 (docs/strategy/three-goals-2026-09-27.md §8): the full-graph extraction path
 *  (strict schema + TypeSafe) against the compact IR extractor, both on GPT-6 Luna, on the same
 *  12 documents, 3 repeats each.
 *    node --import tsx scripts/benchmark/e1-extractor.ts            live; needs OPENAI_API_KEY, and
 *                                                                    TYPESAFE_API_KEY for the full-graph path
 *    node --import tsx scripts/benchmark/e1-extractor.ts --mock     plumbing check, synthetic answers
 *  Options: --repeats N (3), --only id,id, --out dir, --cap USD (2.00, hard).
 *  Each generation runs under its own $0.05 SpendBudget and the ledger refuses to start a run that
 *  could take the total past the cap, so the experiment cannot spend more than the cap. The fallback is
 *  disabled so each path is measured on its own.
 *  Rubrics below were fixed before any live run; they are automated proxies, and every run's SVG
 *  is written under an anonymous label for a blind human review. */
const arg=(k:string,d?:string)=>{const i=process.argv.indexOf(k);return i<0?d:process.argv[i+1];};
const mock=process.argv.includes('--mock'),repeats=Number(arg('--repeats','3')),cap=Math.min(Number(arg('--cap','2')),2);
const out=arg('--out',mock?'.wrangler/e1-mock':'docs/evaluations/e1-extractor-luna')!;
const only=arg('--only')?.split(',');

type Rubric={concepts?:string[];nodes?:string[];edges?:[string,string][];prohibited?:[string,string[]][];supports?:{practices:string[];target:string;min:number}};
const v3=JSON.parse(readFileSync('docs/v3-validation/benchmarks.json','utf8')).benchmarks as {id:string;nodes:{id:string;label:string}[];edges:{from:string;to:string}[]}[];
const semantic=JSON.parse(readFileSync('scripts/benchmark/semantic-rubric.json','utf8')) as Record<string,{requiredConcepts:string[]}>;
const ALL:{id:string;path:string;rubric:Rubric}[]=[
 ...v3.map(b=>({id:`v3-${b.id}`,path:`public/examples/v3-${b.id}.md`,rubric:{nodes:b.nodes.map(n=>n.label),edges:b.edges.map(e=>[b.nodes.find(n=>n.id===e.from)!.label,b.nodes.find(n=>n.id===e.to)!.label] as [string,string])}})),
 ...['deno','tauri','rust-analyzer','lettuce','prometheus'].map(id=>({id,path:`public/examples/${id}.md`,rubric:{concepts:semantic[id].requiredConcepts}})),
 {id:'article',path:'docs/evaluations/consistency-article/article.md',rubric:{
  concepts:['why|cue|reminder','offline|morning|calm|buffer|stillness','screw|anyway|detach','sleep|exercise|diet|body|biology','phone|social|scroll|distract','consisten'],
  supports:{practices:['why|cue|reminder','offline|morning|calm|buffer|stillness','screw|anyway|detach','sleep|exercise|diet|body|biology','phone|social|scroll|distract'],target:'consisten|act anyway|action|hard things|discipline',min:4},
  prohibited:[['calm|buffer|stillness',['reserve','capacity','dam']],['screw|anyway|detach',['cancel','wait']],['consisten',['complete']],['phone.?free|phone left|without.*phone',['mobile']]]}},
 {id:'chatgpt-codex',path:'docs/chatgpt-codex-architecture.md',rubric:{
  concepts:['user','chatgpt|interface','codex|task','skill','context','inference|model','dispatch|tool','permission','mcp','computer','workspace|code','test|preview','deploy|sites','stream','result'],
  edges:[['user','chatgpt|interface'],['permission','mcp|computer|workspace'],['test|preview','deploy|sites'],['stream','result']]}},
];
const DOCS=ALL.filter(d=>!only||only.includes(d.id));

const text=(n:{label:string;description:string})=>`${n.label} ${n.description}`.toLowerCase();
const words=(s:string)=>new Set(s.toLowerCase().match(/[a-z0-9]+/g)??[]);
/** A reference label matches a node when most of its words appear in the node's label. */
function matchNode(a:Architecture,label:string){const w=[...words(label)];let best:{id:string;score:number}|null=null;for(const n of a.nodes){const nw=words(`${n.label} ${n.description}`);const s=w.filter(x=>nw.has(x)).length/w.length;if(s>=0.5&&(!best||s>best.score))best={id:n.id,score:s};}return best?.id??null;}
const nodeBy=(a:Architecture,re:string)=>a.nodes.filter(n=>new RegExp(re,'i').test(text(n))).map(n=>n.id);
function reach(a:Architecture,from:string,to:Set<string>,hops=2){let frontier=new Set([from]);for(let i=0;i<hops;i++){const next=new Set<string>();for(const e of a.edges)if(frontier.has(e.source)){if(to.has(e.target))return true;next.add(e.target);}frontier=next;}return false;}
function score(a:Architecture,r:Rubric){
 const s:Record<string,number|string>={};let got=0,of=0;
 if(r.concepts){const hit=r.concepts.filter(c=>a.nodes.some(n=>new RegExp(c,'i').test(text(n))));s.concepts=`${hit.length}/${r.concepts.length}`;got+=hit.length;of+=r.concepts.length;}
 if(r.nodes){const hit=r.nodes.filter(l=>matchNode(a,l));s.referenceNodes=`${hit.length}/${r.nodes.length}`;got+=hit.length;of+=r.nodes.length;}
 if(r.edges){let hit=0,dir=0;for(const [f,t] of r.edges){const fs=r.nodes?[matchNode(a,f)].filter(Boolean) as string[]:nodeBy(a,f),ts=r.nodes?[matchNode(a,t)].filter(Boolean) as string[]:nodeBy(a,t);if(a.edges.some(e=>fs.includes(e.source)&&ts.includes(e.target)))dir++;if(a.edges.some(e=>(fs.includes(e.source)&&ts.includes(e.target))||(fs.includes(e.target)&&ts.includes(e.source))))hit++;}s.referenceEdges=`${hit}/${r.edges.length}`;s.directedEdges=`${dir}/${r.edges.length}`;got+=dir;of+=r.edges.length;}
 if(r.supports){const target=new Set(nodeBy(a,r.supports.target));const n=r.supports.practices.filter(p=>nodeBy(a,p).some(id=>target.has(id)||reach(a,id,target))).length;s.supportsIntoTarget=`${n}/${r.supports.practices.length}`;got+=n>=r.supports.min?1:0;of+=1;}
 if(r.prohibited){let bad=0;for(const [re,icons] of r.prohibited)for(const n of a.nodes)if(new RegExp(re,'i').test(text(n))&&n.icon&&icons.includes(n.icon))bad++;s.prohibitedIcons=bad;}
 const toured=new Set(a.flows.flatMap(f=>f.edgeIds));s.tourCoverage=`${toured.size}/${a.edges.length}`;
 s.rubric=of?+(got/of).toFixed(3):'';
 return s;
}

// --mock: synthetic but valid answers for both paths, so the harness, ledger and report are
// exercised without keys. The numbers it prints are not results.
function installMock(){
 const real=globalThis.fetch;
 globalThis.fetch=(async(url:string,init:RequestInit)=>{
  const body=JSON.parse(String(init.body));
  if(url===VERIFY_ENDPOINT)return Response.json({usage:{input_tokens:800},answers:{}});
  if(url!==LUNA_ENDPOINT)return real(url,init);
  const doc:string=body.input[0].content,lines=doc.split('\n').map((l,i)=>({n:i+1,t:l.replace(/^\[L\d+\]\s?/,'').trim()})).filter(l=>l.t.length>20&&!l.t.startsWith('#')).slice(0,5);
  const ids=lines.map((_,i)=>`c${i+1}`);
  if(body.stream){const ir=['title Mock',...lines.map((l,i)=>`concept ${ids[i]} "${l.t.slice(0,20).replace(/"/g,'')}" role=action kind=service domain=software ev=L${l.n}`),...ids.slice(1).map((id,i)=>`rel ${ids[i]} -> ${id} sequence "next" ev=L${lines[i+1].n}`)].join('\n');
   return new Response(`data: ${JSON.stringify({type:'response.output_text.delta',delta:ir})}\n\ndata: ${JSON.stringify({type:'response.completed',response:{status:'completed',usage:{input_tokens:1500,output_tokens:600}}})}\n\n`);}
  const json={title:'Mock',summary:'Mock.',nodes:lines.map((l,i)=>({id:ids[i],label:l.t.slice(0,20),kind:'service',icon:'service',description:'x',evidence:l.n})),edges:ids.slice(1).map((id,i)=>({id:`e${i}`,source:ids[i],target:id,label:'next',kind:'request',evidence:lines[i+1].n,inferred:false})),boundaries:[],flows:[],notes:[]};
  return Response.json({status:'completed',usage:{input_tokens:13000,input_tokens_details:{cached_tokens:12500},output_tokens:3500},output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(json)}]}]});
 }) as typeof fetch;
}

// --reference: score the recorded outputs of the current path (the shipped examples and the
// article's raw result) with the same rubric. No model calls; a sanity check on the rubric and a
// baseline from earlier live runs.
if(process.argv.includes('--reference')){
 const recorded:Record<string,string>={article:'docs/evaluations/consistency-article/raw-result.json'};
 const res=DOCS.map(d=>{const f=recorded[d.id]??d.path.replace(/\.md$/,'.json');if(!existsSync(f))return {doc:d.id,recorded:null};const j=JSON.parse(readFileSync(f,'utf8'));return {doc:d.id,recorded:f,...score(j.architecture??j,d.rubric)};});
 for(const r of res)console.log(JSON.stringify(r));process.exit(0);
}
if(mock)installMock();
else{const need=['OPENAI_API_KEY','TYPESAFE_API_KEY'].filter(k=>!process.env[k]);if(need.length){console.log(`E1 not run: set ${need.join(' and ')} (values are read from the environment and never written). Everything else is ready: this command runs the whole experiment under a hard $${cap} cap.`);process.exit(0);}}
mkdirSync(`${out}/svg`,{recursive:true});
const ledgerPath=`${out}/ledger.json`;
const ledger:{cap:number;spentUsd:number;runs:number}=existsSync(ledgerPath)&&!mock?JSON.parse(readFileSync(ledgerPath,'utf8')):{cap,spentUsd:0,runs:0};
const PER_RUN=0.05;
const rows:Record<string,unknown>[]=[];
const keys={openai:process.env.OPENAI_API_KEY??'mock',typesafe:process.env.TYPESAFE_API_KEY??'mock'};
const alone=(primary:Extract)=>({primary,fallback:(async()=>{throw Error('fallback disabled in E1');}) as Extract});
const anon=(s:string)=>createHash('sha256').update(`e1:${s}`).digest('hex').slice(0,8);
outer:for(let rep=1;rep<=repeats;rep++)for(const d of DOCS)for(const path of ['legacy','compact'] as const){
 if(ledger.spentUsd+PER_RUN>cap){console.log(`Stopping: the next run could take spend past $${cap} (spent $${ledger.spentUsd.toFixed(4)}).`);break outer;}
 const document=readFileSync(d.path,'utf8'),budget=new SpendBudget(PER_RUN),started=Date.now();
 let row:Record<string,unknown>={doc:d.id,path,rep};
 try{
  const r=await generateWithFallback(document,keys,AbortSignal.timeout(240000),alone(path==='compact'?compact:legacy),budget,{extractor:path});
  const a=r.architecture as Architecture,blind=anon(`${d.id}:${path}:${rep}`);
  writeFileSync(`${out}/svg/${d.id}-${blind}.svg`,renderSvg(a));
  row={...row,ok:true,blind,ms:Date.now()-started,input:r.usage.inputTokens,cached:r.usage.cachedTokens,output:r.usage.outputTokens,usd:+budget.spentUsd.toFixed(6),attempts:r.usage.attempts,softened:r.usage.softenedEdges,nodes:a.nodes.length,edges:a.edges.length,flows:a.flows.length,
   icons:'icons' in r&&Array.isArray(r.icons)?Object.fromEntries(['exact','needs-review','generic'].map(k=>[k,(r.icons as {status:string}[]).filter(i=>i.status===k).length])):undefined,...score(a,d.rubric)};
 }catch(e){const err=e as Error&{usage?:{outputTokens:number}};row={...row,ok:false,ms:Date.now()-started,usd:+budget.spentUsd.toFixed(6),output:err.usage?.outputTokens??0,error:err.message.slice(0,200)};}
 ledger.spentUsd+=budget.spentUsd;ledger.runs++;
 rows.push(row);console.log(JSON.stringify(row));
 writeFileSync(ledgerPath,JSON.stringify(ledger,null,1));writeFileSync(`${out}/runs.jsonl`,rows.map(r=>JSON.stringify(r)).join('\n')+'\n');
}
const pct=(xs:number[],p:number)=>{const s=[...xs].sort((a,b)=>a-b);return s.length?s[Math.min(s.length-1,Math.ceil(p*s.length)-1)]:0;};
const mean=(xs:number[])=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:0;
const summary=Object.fromEntries((['legacy','compact'] as const).map(p=>{const rs=rows.filter(r=>r.path===p),ok=rs.filter(r=>r.ok);return [p,{runs:rs.length,ok:ok.length,meanUsd:+mean(rs.map(r=>r.usd as number)).toFixed(6),meanOutput:Math.round(mean(rs.map(r=>r.output as number))),p50ms:pct(ok.map(r=>r.ms as number),.5),p95ms:pct(ok.map(r=>r.ms as number),.95),meanRubric:+mean(ok.filter(r=>typeof r.rubric==='number').map(r=>r.rubric as number)).toFixed(3),prohibitedIcons:ok.reduce((n,r)=>n+((r.prohibitedIcons as number)||0),0)}];}));
writeFileSync(`${out}/summary.json`,JSON.stringify({mock,repeats,cap,ledger,summary},null,1));
console.log(JSON.stringify({mock,ledger,summary}));
if(mock)console.log('PASS: E1 harness plumbing (mock answers; these numbers are not results).');
