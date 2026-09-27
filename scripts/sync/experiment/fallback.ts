import {readFileSync,readdirSync,mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {Api} from './api';
import {packet,runCase,hash,CONFIG} from './semantic';
// Exploratory development failures only: no shopping for approval after a
// semantic rejection. One alternate extractor, plus at most one network retry.
const root=resolve('../outputs/sync-semantic-2026-09-27'),main=resolve(root,'runs/main'),out=resolve(root,'fallback');
mkdirSync(out,{recursive:true});
const manifest=JSON.parse(readFileSync(resolve(main,'manifest.json'),'utf8'));
const development=new Set(manifest.cases.filter((c:any)=>c.split==='development').map((c:any)=>c.id));
const seen=new Set<string>();
const selected=readdirSync(main).filter(f=>/--(?:luna|deepseek)--\d+\.json$/.test(f)).map(f=>JSON.parse(readFileSync(resolve(main,f),'utf8'))).sort((a,b)=>a.id.localeCompare(b.id)).filter(r=>{
 const key=r.caseId+'--'+r.provider;
 if(!development.has(r.caseId)||r.status!=='failed'||r.answer||!r.calls.some((c:any)=>c.provider===r.provider)||seen.has(key))return false;
 seen.add(key);return true;
}).slice(0,6);
const specification={settings:CONFIG,primaryManifest:manifest.fingerprint,primaryIds:selected.map(r=>r.id),policy:'Exploratory failures selected only from development cases. Retry only generator/API format failures, never semantic denials. Reuse original upstream report. Exactly one alternate extractor; max one transient network retry. Previous diagram remains unless every strict check passes.',codeHash:hash(readFileSync('scripts/sync/experiment/fallback.ts','utf8'))};
const fingerprint=hash(specification),file=resolve(out,'manifest.json');
if(existsSync(file)&&JSON.parse(readFileSync(file,'utf8')).fingerprint!==fingerprint)throw Error('Frozen fallback selection mismatch');
writeFileSync(file,JSON.stringify({...specification,fingerprint},null,2));
if(!process.argv.includes('--live')){console.log(JSON.stringify(specification));process.exit(0);}
const api=new Api(resolve(root,'ledger'));const results=[];
for(const primary of selected){const dest=resolve(out,primary.id+'.json');if(existsSync(dest)){results.push(JSON.parse(readFileSync(dest,'utf8')));continue;}
 const c=JSON.parse(readFileSync(resolve(main,'cases',primary.caseId+'.json'),'utf8')),p=packet(c),up=JSON.parse(readFileSync(primary.upstreamFile,'utf8'));
 const provider=primary.provider==='luna'?'deepseek':'luna';
 const next=await runCase(api,c,p,provider,up,`fallback/${primary.id}/alternate`,{retry:true});
 const extra=next.calls.reduce((s,c)=>s+c.costUsd,0);
 const result={fingerprint,primaryId:primary.id,caseId:c.id,primaryProvider:primary.provider,alternateProvider:provider,primaryStatus:primary.status,primaryReason:primary.reason,result:next,extraCostUsd:extra,totalStandaloneCostUsd:primary.standalonePipelineCostUsd+extra,totalSequentialLatencyMs:primary.standaloneLatencyMs+next.latencyMs,costComplete:primary.costComplete&&next.calls.every(c=>c.costComplete)};
 writeFileSync(dest,JSON.stringify(result,null,2));results.push(result);console.log(JSON.stringify({primary:primary.id,alternate:provider,status:next.status,extraCostUsd:extra}));
}
writeFileSync(resolve(out,'summary.json'),JSON.stringify({selected:results.length,formatRecovered:results.filter(r=>!!r.result.answer).length,cleared:results.filter(r=>['cleared','unchanged'].includes(r.result.status)).length,extraKnownSpendUsd:results.reduce((s,r)=>s+r.extraCostUsd,0),unknownCostPipelines:results.filter(r=>!r.costComplete).length,scope:specification.policy},null,2));
