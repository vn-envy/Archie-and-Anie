import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync,renameSync} from 'node:fs';
import {resolve} from 'node:path';
import {Api,PRICES} from './api';
import {packet,upstream,runCase,CONFIG,POLICY,SYSTEM,WIRE_SCHEMA,hash,type Case} from './semantic';
const root=resolve((process.argv[2]&&!process.argv[2].startsWith('--')?process.argv[2]:'../outputs/sync-semantic-2026-09-27'));
const value=(name:string,fallback:string)=>process.argv.find(a=>a.startsWith(`--${name}=`))?.slice(name.length+3)||fallback;
const phase=value('phase','smoke'),trials=Number(value('trials',phase==='main'?'3':'1')),take=Number(value('take',phase==='smoke'?'10':'50')),split=value('split',phase==='smoke'?'development':'all');
const live=process.argv.includes('--live');const out=resolve(root,'runs',phase);mkdirSync(out,{recursive:true});
function walk(dir:string):string[]{return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(resolve(dir,e.name)):[resolve(dir,e.name)]);}
const loaded=readdirSync(resolve(root,'corpus'),{withFileTypes:true}).filter(e=>e.isDirectory()).flatMap(e=>readdirSync(resolve(root,'corpus',e.name)).filter(f=>f.endsWith('.json')).map(f=>resolve(root,'corpus',e.name,f))).map(f=>({path:f,data:JSON.parse(readFileSync(f,'utf8'))})).filter(x=>x.data.state&&x.data.bundle);
const eligible=loaded.filter(x=>split==='all'||x.data.split===split).sort((a,b)=>a.data.id.localeCompare(b.data.id));const groups=[...new Set(eligible.map(x=>x.data.repository))].sort().map(repo=>eligible.filter(x=>x.data.repository===repo));const ordered=Array.from({length:Math.max(...groups.map(g=>g.length))},(_,i)=>groups.flatMap(g=>g[i]?[g[i]]:[])).flat();const cases=ordered.slice(0,take);
if(!cases.length)throw Error('No corpus cases');
if(new Set(cases.map(x=>x.data.id)).size!==cases.length)throw Error('Duplicate case IDs');
const codeFiles=['scripts/sync/experiment/api.ts','scripts/sync/experiment/semantic.ts','scripts/sync/experiment/run.ts','lib/sync/model.ts','lib/sync/engine.ts','lib/sync/evidence.ts'];
const manifest:any={policy:POLICY,phase,settings:CONFIG,prices:PRICES,trials,plannedCases:cases.length,upstream:phase!=='ablation',fallback:false,networkRetry:phase==='retry-policy',scope:'Local source-bound diff experiment. Corpus labels and baselines are independently assistant-source-reviewed, not human certified. Never sends expected labels to providers. No production writes.',cases:cases.map(x=>({id:x.data.id,path:x.path,hash:hash(x.data),repository:x.data.repository,category:x.data.category,split:x.data.split})),systemHash:hash(SYSTEM),schemaHash:hash(WIRE_SCHEMA),codeHashes:Object.fromEntries(codeFiles.map(f=>[f,hash(readFileSync(f,'utf8'))]))};
manifest.fingerprint=hash(manifest);
if(existsSync(resolve(out,'manifest.json'))){const prior=JSON.parse(readFileSync(resolve(out,'manifest.json'),'utf8'));if(prior.fingerprint!==manifest.fingerprint)throw Error('Frozen experiment mismatch. Use a new phase/output folder.');manifest.startedAt=prior.startedAt;}else manifest.startedAt=new Date().toISOString();
mkdirSync(resolve(out,'cases'),{recursive:true});for(const x of cases){const f=resolve(out,'cases',x.data.id+'.json');if(existsSync(f)&&hash(JSON.parse(readFileSync(f,'utf8')))!==hash(x.data))throw Error('Frozen case mismatch');writeFileSync(f,JSON.stringify(x.data,null,2));}manifest.frozenCaseDirectory=resolve(out,'cases');
writeFileSync(resolve(out,'manifest.json'),JSON.stringify(manifest,null,2));
const packets=new Map<string,ReturnType<typeof packet>>();
const audit=cases.map(({data:c})=>{try{const p=packet(c);packets.set(c.id,p);return {id:c.id,ok:true,packetChars:JSON.stringify(p.input).length,sourceHash:p.sourceHash,packetHash:p.packetHash,omittedContext:p.input.omittedContext};}catch(e){return {id:c.id,ok:false,error:(e as Error).message};}});
writeFileSync(resolve(out,'preflight.json'),JSON.stringify(audit,null,2));console.log(JSON.stringify({phase,cases:cases.length,trials,preflightPassed:audit.filter(c=>c.ok).length,live}));if(!live)process.exit(0);
const api=new Api(resolve(root,'ledger'),15);
const save=(f:string,x:any)=>{writeFileSync(f+'.tmp',JSON.stringify(x,null,2));renameSync(f+'.tmp',f);};
const queue=Array.from({length:trials},(_,t)=>cases.map(x=>({c:x.data as Case,trial:t+1}))).flat();let at=0;
async function work(){while(at<queue.length){const {c,trial}=queue[at++],p=packets.get(c.id),stem=`${c.id}--${trial}`,upPath=resolve(out,`${stem}--upstream.json`);let up:any=null,upError:string|undefined;
 if(!p)upError=audit.find(x=>x.id===c.id)?.error;
 else if(phase!=='ablation'){
  if(existsSync(upPath))up=JSON.parse(readFileSync(upPath,'utf8'));
  else try{up=await upstream(api,p,`${phase}/${stem}/upstream`);save(upPath,up);}catch(e){up={failed:true,error:(e as Error).message,calls:(e as any).calls||[]};save(upPath,up);}
  if(up?.failed)upError=up.error;
 }
 const order=(trial+c.id.length)%2?['deepseek','luna'] as const:['luna','deepseek'] as const;
 const pair=await Promise.allSettled(order.map(async provider=>{const id=`${c.id}--${provider}--${trial}`,dest=resolve(out,id+'.json');if(existsSync(dest))return;
  let result:any=upError?{provider,status:p?'failed':'review',technicalFailure:!!p,stage:p?'upstream':'preflight',reason:upError,calls:[],latencyMs:0}:await runCase(api,c,p!,provider,up,`${phase}/${id}`,{upstream:phase!=='ablation',retry:phase==='retry-policy'});
  const ownCost=result.calls.reduce((s:number,x:any)=>s+x.costUsd,0),upCost=(up?.calls||[]).reduce((s:number,x:any)=>s+x.costUsd,0);
  result={...result,id,caseId:c.id,trial,phase,caseHash:hash(c),sourceHash:p?.sourceHash,packetHash:p?.packetHash,upstreamFile:phase==='ablation'?null:upPath,upstreamCostUsd:upCost,ownCostUsd:ownCost,standalonePipelineCostUsd:ownCost+upCost,costComplete:[...result.calls,...(up?.calls||[])].every(x=>x.costComplete),standaloneLatencyMs:result.latencyMs+(up?.latencyMs||0),at:new Date().toISOString()};
  save(dest,result);console.log(JSON.stringify({id,status:result.status,costUsd:result.standalonePipelineCostUsd,seconds:Math.round(result.standaloneLatencyMs/100)/10,operations:result.answer?.operations.length,reason:result.reason}));
 }));const rejected=pair.find(r=>r.status==='rejected');if(rejected?.status==='rejected')throw rejected.reason;
}}
await Promise.all(Array.from({length:3},work));
const savedCount=readdirSync(out).filter(f=>/--(?:luna|deepseek)--\d+\.json$/.test(f)).length;if(savedCount!==cases.length*trials*2)throw Error('Incomplete matrix: missing result records');
save(resolve(out,'completed.json'),{finishedAt:new Date().toISOString(),startedAt:manifest.startedAt,phase,actualLedgerKnownCostUsd:api.spent,unknownUsageCalls:api.calls.filter(c=>!c.costComplete).length,planned:cases.length*trials*2,records:readdirSync(out).filter(f=>/--(?:luna|deepseek)--\d+\.json$/.test(f)).length});
console.log(JSON.stringify({complete:true,phase,actualLedgerKnownCostUsd:api.spent,unknownUsageCalls:api.calls.filter(c=>!c.costComplete).length}));
