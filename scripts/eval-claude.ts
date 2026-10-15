import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {compact,legacy,viaClaude,type Extract} from '../lib/architecture/provider.ts';
import {CLAUDE_PRICING,type ClaudeConfig,type ClaudeModel} from '../lib/architecture/claude.ts';
import {SpendBudget,DEFAULT_BUDGET} from '../lib/architecture/budget.ts';
import type {Architecture} from '../lib/architecture/model.ts';

/** Model choice for MODEL_PROVIDER=claude, with data. Runs fixture documents through the compact
 *  extractor on each Claude model and on GPT-6 Luna (its compact path, the same extractor, and its
 *  current default full-graph path), each called on its own with no fallback.
 *  Reports the validity rate, node and edge counts against the gold graphs where a fixture has
 *  one (docs/v3-validation/benchmarks.json, matched by label words), latency and $ per generation
 *  as billed (cache reads included: runs on one model share its cached system prompt, as
 *  production traffic does). Not run by CI. Live calls only: needs ANTHROPIC_API_KEY, and
 *  OPENAI_API_KEY for the Luna rows (TYPESAFE_API_KEY is used if set).
 *    node --import tsx scripts/eval-claude.ts [--docs 12] [--repeats 1] [--models claude-haiku-5-5,...,luna-compact,luna-typesafe]
 *                                             [--effort low|medium|high] [--budget 0.05] [--cap 5] [--out .wrangler/eval-claude] [--base-url URL]
 *  Each generation runs under its own spending guard (the production default unless --budget), and
 *  a run that could take the total past --cap (hard maximum $20) is not started. The key goes to
 *  api.anthropic.com unless --base-url names another host: ANTHROPIC_BASE_URL in the shell (set by
 *  some tools for their own proxy) is deliberately not read. */
const arg=(k:string,d:string)=>{const i=process.argv.indexOf(k);return i<0?d:process.argv[i+1];};
const ALL=[...Object.keys(CLAUDE_PRICING),'luna-compact','luna-typesafe'];
const models=arg('--models',ALL.join(',')).split(',').filter(m=>ALL.includes(m)),effort=arg('--effort','low') as ClaudeConfig['effort'];
const repeats=Math.max(1,Number(arg('--repeats','1'))),perRun=Math.min(Number(arg('--budget',String(DEFAULT_BUDGET.usd))),0.25),cap=Math.min(Number(arg('--cap','5')),20),out=arg('--out','.wrangler/eval-claude'),baseURL=arg('--base-url','')||undefined;
// A non-number would disable the cap check (NaN compares false) and give the guard NaN max_tokens.
if(!(perRun>=0.005)||!(cap>0)||!(repeats>=1)){console.error('--budget must be at least 0.005, --cap above 0 and --repeats at least 1.');process.exit(1);}
const keys={anthropic:process.env.ANTHROPIC_API_KEY??'',openai:process.env.OPENAI_API_KEY??'',typesafe:process.env.TYPESAFE_API_KEY??''};
if(!keys.anthropic){console.log('eval-claude not run: set ANTHROPIC_API_KEY (and OPENAI_API_KEY for the Luna rows). Values are read from the environment and never written.');process.exit(0);}

type Gold={id:string;nodes:{id:string;label:string}[];edges:{from:string;to:string}[]};
const gold=JSON.parse(readFileSync('docs/v3-validation/benchmarks.json','utf8')).benchmarks as Gold[];
const FIXTURES=[...gold.map(g=>({id:`v3-${g.id}`,path:`public/examples/v3-${g.id}.md`,gold:g as Gold|undefined})),
 ...['deno','tauri','rust-analyzer','lettuce','prometheus'].map(id=>({id,path:`public/examples/${id}.md`,gold:undefined})),
 {id:'article',path:'docs/evaluations/consistency-article/article.md',gold:undefined},{id:'chatgpt-codex',path:'docs/chatgpt-codex-architecture.md',gold:undefined}].slice(0,Number(arg('--docs','12')));

const words=(s:string)=>new Set(s.toLowerCase().match(/[a-z0-9]+/g)??[]);
/** A gold label matches a node when at least half its words appear in the node's label and description. */
const match=(a:Architecture,label:string)=>{const w=[...words(label)];let best='',score=0;for(const n of a.nodes){const nw=words(`${n.label} ${n.description}`),s=w.filter(x=>nw.has(x)).length/w.length;if(s>=0.5&&s>score){best=n.id;score=s;}}return best;};
function versusGold(a:Architecture,g:Gold){
 const id=new Map(g.nodes.map(n=>[n.id,match(a,n.label)]));
 const edges=g.edges.filter(e=>{const f=id.get(e.from),t=id.get(e.to);return f&&t&&a.edges.some(x=>(x.source===f&&x.target===t)||(x.source===t&&x.target===f));}).length;
 return {goldNodes:g.nodes.length,goldEdges:g.edges.length,matchedNodes:[...id.values()].filter(Boolean).length,matchedEdges:edges};
}

const run=(model:string):Extract|null=>model==='luna-compact'?(keys.openai?compact:null):model==='luna-typesafe'?(keys.openai?legacy:null):viaClaude({apiKey:keys.anthropic,model:model as ClaudeModel,baseURL,effort});
mkdirSync(out,{recursive:true});
const rows:Record<string,unknown>[]=[];let spent=0;
outer:for(let rep=1;rep<=repeats;rep++)for(const model of models){
 const extract=run(model);if(!extract){if(rep===1)console.log(`${model}: skipped (no OPENAI_API_KEY)`);continue;}
 for(const f of FIXTURES){
  if(spent+perRun>cap){console.log(`Stopping: the next run could take spend past $${cap} (spent $${spent.toFixed(4)}).`);break outer;}
  const document=readFileSync(f.path,'utf8'),budget=new SpendBudget(perRun),started=Date.now();
  let row:Record<string,unknown>={model,doc:f.id,rep};
  try{
   // Straight to the extractor, so a provider failure is reported as itself rather than as a fallback.
   const r=await extract(document,{openai:keys.openai,typesafe:keys.typesafe},AbortSignal.timeout(150000),budget);
   row={...row,valid:true,ms:Date.now()-started,usd:+budget.spentUsd.toFixed(6),input:r.usage.inputTokens,cached:r.usage.cachedTokens,output:r.usage.outputTokens,attempts:r.usage.attempts,nodes:r.architecture.nodes.length,edges:r.architecture.edges.length,...f.gold?versusGold(r.architecture,f.gold):{}};
  }catch(e){const err=e as Error&{reason?:string};row={...row,valid:false,ms:Date.now()-started,usd:+budget.spentUsd.toFixed(6),error:(err.reason?`${err.reason}: `:'')+err.message.slice(0,160)};}
  spent+=budget.spentUsd;rows.push(row);console.log(JSON.stringify(row));
  writeFileSync(`${out}/runs.jsonl`,rows.map(x=>JSON.stringify(x)).join('\n')+'\n');
 }
}
const pct=(xs:number[],p:number)=>{const s=[...xs].sort((a,b)=>a-b);return s.length?s[Math.min(s.length-1,Math.ceil(p*s.length)-1)]:0;};
const mean=(xs:number[])=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:0;
const summary=models.map(model=>{const rs=rows.filter(r=>r.model===model),ok=rs.filter(r=>r.valid),g=ok.filter(r=>typeof r.goldNodes==='number');
 return {model,runs:rs.length,valid:`${ok.length}/${rs.length}`,usdPerGeneration:+mean(rs.map(r=>r.usd as number)).toFixed(6),p50ms:pct(ok.map(r=>r.ms as number),.5),p95ms:pct(ok.map(r=>r.ms as number),.95),
  meanNodes:+mean(ok.map(r=>r.nodes as number)).toFixed(1),meanEdges:+mean(ok.map(r=>r.edges as number)).toFixed(1),
  goldNodesMatched:g.length?+(mean(g.map(r=>(r.matchedNodes as number)/(r.goldNodes as number)))).toFixed(3):null,goldEdgesMatched:g.length?+(mean(g.map(r=>(r.matchedEdges as number)/(r.goldEdges as number)))).toFixed(3):null,
  cachedShare:+(mean(ok.map(r=>(r.cached as number)/Math.max(1,r.input as number)))).toFixed(3)};}).filter(s=>s.runs);
writeFileSync(`${out}/summary.json`,JSON.stringify({effort,repeats,perRunCap:perRun,cap,spentUsd:+spent.toFixed(6),summary},null,1));
console.table(summary);console.log(`Spent $${spent.toFixed(4)} of a $${cap} cap. Rows in ${out}/runs.jsonl.`);
