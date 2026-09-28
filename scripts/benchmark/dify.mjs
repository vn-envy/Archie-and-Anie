import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {generateArchitectureViaLuna} from '../../lib/architecture/generate-luna.ts';
import {renderSvg,renderHtml,layout} from '../../lib/architecture/render.ts';
import {iconIds,nodeIcon} from '../../lib/architecture/icon-catalog.ts';
process.loadEnvFile('../.env.local');
const out='../outputs/dify-benchmark';mkdirSync(out,{recursive:true});
const sources=JSON.parse(readFileSync('../work/dify/sources.json','utf8'));
const views=[['deployment','docker/README.md'],['frontend','web/app/components/workflow/block-selector/README.md'],['process','dify-agent-runtime/README.md'],['ai','README.md'],['ux-flow','ux-flow.md'],['execution-flow','execution-flow.md']];
const records=await Promise.all(views.map(async([id,path])=>{
const file=out+'/'+id+'.json';if(existsSync(file))return JSON.parse(readFileSync(file,'utf8'));
const document=readFileSync('../work/dify/'+path.replaceAll('/','__'),'utf8');
const result=await generateArchitectureViaLuna(document,{openai:process.env.OPENAI_API_KEY,typesafe:process.env.TYPESAFE_API_KEY||''});const record={id,source:(sources.find(s=>s.path===path)||sources.find(s=>s.path===(id==='ux-flow'?'web/app/components/workflow/block-selector/README.md':'dify-agent-runtime/README.md'))).url,sourceHash:createHash('sha256').update(document).digest('hex'),...result};writeFileSync(file,JSON.stringify(record,null,2));writeFileSync(out+'/'+id+'.md',document);console.log(JSON.stringify({id,usage:result.usage,nodes:result.architecture.nodes.length}));return record;
}));
function stats(a){const counts={};a.nodes.forEach(n=>{const id=nodeIcon(n);counts[id]=(counts[id]||0)+1});return {distinct:Object.keys(counts).length,largestRepeatedGroup:Math.max(...Object.values(counts)),counts};}
for(const r of records){const a=r.architecture;r.comparison={};for(const [variant,graph] of [['8', {...a,nodes:a.nodes.map(n=>({...n,icon:n.kind}))}],['30',{...a,nodes:a.nodes.map(n=>({...n,icon:iconIds.slice(0,30).includes(n.icon)?n.icon:n.kind}))}],['66',a]]){assert.deepEqual(graph.edges,a.edges);assert.deepEqual(layout(graph),layout(a));r.comparison[variant]=stats(graph);const svg=renderSvg(graph);writeFileSync(`${out}/${r.id}-${variant}.svg`,svg);writeFileSync(`${out}/${r.id}-${variant}.html`,renderHtml(graph));await sharp(Buffer.from(svg)).resize({width:2400}).png().toFile(`${out}/${r.id}-${variant}.png`);}r.newIcons=[...new Set(a.nodes.map(nodeIcon).filter(id=>!iconIds.slice(0,30).includes(id)))];writeFileSync(`public/examples/dify-${r.id}.json`,JSON.stringify(r,null,2));writeFileSync(`public/examples/dify-${r.id}.md`,readFileSync(`${out}/${r.id}.md`));}
const report={repository:'langgenius/dify',revision:JSON.parse(readFileSync('../work/dify/revision.json')).sha,createdAt:new Date().toISOString(),method:'Six live extractions (four full READMEs and two verbatim focused excerpts) from pinned README files; each graph rendered unchanged with 8, 30 and 66 icons. Counts measure repetition, not semantic correctness. Overview diagrams capped at 15 nodes, not the complete repository graph. Costs use application pricing constants and actual provider token usage.',totalCostUsd:records.reduce((sum,r)=>sum+r.usage.costUsd,0),records};writeFileSync(out+'/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify({totalCostUsd:report.totalCostUsd,comparisons:records.map(r=>({id:r.id,comparison:r.comparison,newIcons:r.newIcons}))}));
