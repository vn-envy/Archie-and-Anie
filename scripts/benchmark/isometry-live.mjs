import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {parseEnv} from 'node:util';
import {createHash} from 'node:crypto';
import {generateWithFallback} from '../../lib/architecture/provider.ts';
import {renderSvg,renderHtml} from '../../lib/architecture/render.ts';
const env={...parseEnv(await readFile('../.env.local','utf8').catch(()=>'')),...Object.fromEntries(Object.entries(parseEnv(await readFile('../work/launch-review/private-config/.env','utf8'))).filter(([,v])=>v))};
const keys={deepseek:env.DEEPSEEK_API_KEY||'',typesafe:env.TYPESAFE_API_KEY||'',openai:env.OPENAI_API_KEY||''};
if(!keys.deepseek||!keys.typesafe)throw Error('Primary providers are not configured.');
const out='../outputs/isometry-live';await mkdir(out,{recursive:true});
const corpus=JSON.parse(await readFile('scripts/benchmark/corpus.json','utf8'));
for(const id of ['dify-deployment','dify-ux-flow','dify-execution-flow','dify-ai']){const old=JSON.parse(await readFile(`public/examples/${id}.json`,'utf8'));corpus.push({id,name:id.replace('dify-','Dify · '),source:old.source,repo:'langgenius/dify'});}
if(!process.argv[2])await writeFile(`${out}/manifest.json`,JSON.stringify(corpus,null,2));
const selected=process.argv[2]?corpus.filter(x=>x.id===process.argv[2]):corpus;
const records=[];
async function run(repo){const document=await readFile(`public/examples/${repo.id}.md`,'utf8');const hash=createHash('sha256').update(document).digest('hex');if(repo.sha256&&repo.sha256!==hash)throw Error('Pinned input hash changed: '+repo.id);const start=Date.now();
 try{const result=await generateWithFallback(document,keys,AbortSignal.timeout(240000));const a=result.architecture;const gaps=a.flows.map(f=>({id:f.id,label:f.label,jumps:f.edgeIds.flatMap((id,i)=>{if(!i)return [];const prev=a.edges.find(e=>e.id===f.edgeIds[i-1]),curr=a.edges.find(e=>e.id===id);return prev.target===curr.source?[]:[i+1]})}));const record={...repo,sourceHash:hash,ok:true,scope:'Live provider calls through the production generation function; independent of the hosted wallet/Turnstile endpoint.',elapsedMs:Date.now()-start,provider:result.provider,fallbackUsed:result.fallbackUsed,costComplete:result.costComplete!==false,usage:result.usage,verification:result.verification,nodes:a.nodes.length,edges:a.edges.length,boundaries:a.boundaries.length,flowChecks:gaps};await writeFile(`${out}/${repo.id}.json`,JSON.stringify({...result,source:repo.source,review:record},null,2));await writeFile(`${out}/${repo.id}.md`,document);await writeFile(`${out}/${repo.id}.svg`,renderSvg(a));await writeFile(`${out}/${repo.id}.html`,renderHtml(a));records.push(record);console.log(JSON.stringify({id:repo.id,ok:true,elapsedMs:record.elapsedMs,costUsd:result.usage.costUsd,provider:result.provider,nodes:record.nodes,edges:record.edges,gaps:gaps.filter(g=>g.jumps.length)}));}
 catch(e){const record={...repo,ok:false,elapsedMs:Date.now()-start,error:e.message,usage:e.usage||null};records.push(record);await writeFile(`${out}/${repo.id}-failure.json`,JSON.stringify(record,null,2));console.log(JSON.stringify(record));}
 await writeFile(`${out}/${process.argv[2]?"retry-"+process.argv[2]:"report"}.json`,JSON.stringify({at:new Date().toISOString(),records,totalReportedProviderCostUsd:records.reduce((s,r)=>s+(r.usage?.costUsd||0),0),limitations:'Nine selected pinned documents, one fresh extraction each; not a statistical reliability guarantee. Costs use application rates and provider token usage; billing, hosting and payment costs are excluded. Hosted endpoint checks are reported separately.'},null,2));
}
for(let i=0;i<selected.length;i+=2)await Promise.all(selected.slice(i,i+2).map(run));
