import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {generateArchitectureViaLuna} from '../../lib/architecture/generate-luna.ts';
import {renderSvg,renderHtml,layout} from '../../lib/architecture/render.ts';
import {LUNA_MODEL as MODEL,LUNA_PRICING as PRICING} from '../../lib/architecture/luna.ts';
// Never log the API key or include it in saved benchmark data.
const env=readFileSync('../.env.local','utf8');const key=env.match(/^OPENAI_API_KEY=(.+)$/m)?.[1]?.trim().replace(/^["']|["']$/g,'');
if(!key)throw new Error('No API key configured');
const manifest=JSON.parse(readFileSync('scripts/benchmark/corpus.json','utf8'));
const runs=Number(process.argv[2]||3);const out='../outputs/benchmark';mkdirSync(out,{recursive:true});
const records=[];const median=xs=>{const a=[...xs].sort((a,b)=>a-b);return a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2};
for(let iteration=1;iteration<=runs;iteration++){
 await Promise.all(manifest.map(async repo=>{
 const document=readFileSync(`public/examples/${repo.id}.md`,'utf8');const begin=Date.now();
 try{
  const result=await generateArchitectureViaLuna(document,{openai:key,typesafe:process.env.TYPESAFE_API_KEY||''});const a=result.architecture;const beginRender=performance.now();const svg=renderSvg(a);const html=renderHtml(a);const renderMs=performance.now()-beginRender;const positions=layout(a);let overlap=false;const nodes=[...positions.points.values()];for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++)if(Math.abs(nodes[i].x-nodes[j].x)<155&&Math.abs(nodes[i].y-nodes[j].y)<155)overlap=true;
  const record={id:repo.id,iteration,passed:!overlap,usage:result.usage,renderMs,nodes:a.nodes.length,edges:a.edges.length,inferredEdges:a.edges.filter(e=>e.inferred).length,svgBytes:Buffer.byteLength(svg),htmlBytes:Buffer.byteLength(html),nodeOverlap:overlap,sourceHash:createHash('sha256').update(document).digest('hex')};records.push(record);
  writeFileSync(`${out}/${repo.id}-${iteration}.json`,JSON.stringify({...repo,...result,checks:record},null,2));writeFileSync(`${out}/${repo.id}-${iteration}.svg`,svg);writeFileSync(`${out}/${repo.id}-${iteration}.html`,html);
  if(iteration===1)writeFileSync(`public/examples/${repo.id}.json`,JSON.stringify({...result,source:repo.source},null,2));
  console.log(JSON.stringify({id:repo.id,iteration,passed:record.passed,costUsd:result.usage.costUsd,latencyMs:result.usage.latencyMs,nodes:a.nodes.length,edges:a.edges.length,attempts:result.usage.attempts}));
 }catch(e){records.push({id:repo.id,iteration,passed:false,error:e.message,usage:e.usage||null,latencyMs:Date.now()-begin});console.log(JSON.stringify({id:repo.id,iteration,error:e.message}));}
 }));
 writeFileSync(`${out}/runs.json`,JSON.stringify(records,null,2));
}
const successes=records.filter(r=>r.passed);const billed=records.filter(r=>r.usage);const totalCost=billed.reduce((s,r)=>s+r.usage.costUsd,0);
const report={generatedAt:new Date().toISOString(),model:MODEL,pricing:PRICING,totalRuns:records.length,passed:successes.length,totalCostUsd:totalCost,meanCostUsd:totalCost/(successes.length||1),medianLatencyMs:median(successes.map(r=>r.usage.latencyMs)),maxCostUsd:Math.max(...billed.map(r=>r.usage.costUsd)),repositories:manifest.map(repo=>{const rr=records.filter(r=>r.id===repo.id);const ok=rr.filter(r=>r.passed);return {...repo,runs:rr.length,passed:ok.length,meanCostUsd:rr.reduce((s,r)=>s+(r.usage?.costUsd||0),0)/(ok.length||1),medianLatencyMs:ok.length?median(ok.map(r=>r.usage.latencyMs)):0}}),records,limitations:['Five selected documents and three repetitions are a regression corpus, not a statistically broad reliability claim.','Source quote presence is checked automatically; semantic direction and omissions require human review.','Costs are computed from provider-reported token usage and published standard API rates; hosting, egress, payment processing, and support are excluded.','Prometheus document explicitly describes version 2.3.1,.']};
writeFileSync('public/benchmark.json',JSON.stringify(report,null,2));writeFileSync(`${out}/benchmark.json`,JSON.stringify(report,null,2));console.log(JSON.stringify({summary:{totalRuns:report.totalRuns,passed:report.passed,totalCostUsd:totalCost,meanCostUsd:report.meanCostUsd}}));
