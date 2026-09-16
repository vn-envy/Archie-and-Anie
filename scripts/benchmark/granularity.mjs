import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {renderSvg,renderHtml} from '../../lib/architecture/render.ts';
import {catalog,iconIds,iconColors,nodeIcon,families} from '../../lib/architecture/icon-catalog.ts';
import {iconShape} from '../../lib/architecture/shapes.ts';
const out='../outputs/icon-granularity';mkdirSync(out,{recursive:true});
const manifest=JSON.parse(readFileSync('scripts/benchmark/corpus.json','utf8'));
const records=[];
function repetition(a,selector){const counts={};a.nodes.forEach(n=>{const k=selector(n);counts[k]=(counts[k]||0)+1});const n=a.nodes.length;return {distinct:Object.keys(counts).length,largestRepeatedGroup:Math.max(...Object.values(counts)),sameIconPairRate:Object.values(counts).reduce((s,x)=>s+x*(x-1)/2,0)/(n*(n-1)/2),counts};}
for(const id of ['tauri','prometheus']){
 const document=readFileSync(`public/examples/${id}.md`,'utf8'),source=manifest.find(r=>r.id===id).source;
 const r=await fetch('http://localhost:5173/api/generate',{method:'POST',headers:{'Content-Type':'application/json',Origin:'http://localhost:5173'},body:JSON.stringify({document}),signal:AbortSignal.timeout(195000)});const result=await r.json();if(!r.ok)throw Error(`${id}: ${result.error}`);
 writeFileSync(`${out}/${id}-raw.json`,JSON.stringify(result,null,2));
 const a=result.architecture;assert(a.nodes.every(n=>iconIds.includes(n.icon)));
 const coarse={...a,nodes:a.nodes.map(n=>({...n,icon:n.kind}))};
 for(const [variant,graph] of [['eight-shapes',coarse],['thirty-shapes',a]]){
  const svg=renderSvg(graph);writeFileSync(`${out}/${id}-${variant}.svg`,svg);writeFileSync(`${out}/${id}-${variant}.html`,renderHtml(graph));await sharp(Buffer.from(svg)).resize({width:2400}).png().toFile(`${out}/${id}-${variant}.png`);
 }
 const record={id,source,sourceHash:createHash('sha256').update(document).digest('hex'),usage:result.usage,nodes:a.nodes.length,edges:a.edges.length,coarse:repetition(a,n=>n.kind),detailed:repetition(a,nodeIcon),assignments:a.nodes.map(n=>({label:n.label,kind:n.kind,icon:n.icon,description:n.description,evidence:n.evidence}))};records.push(record);writeFileSync(`${out}/${id}.json`,JSON.stringify({...result,comparison:record},null,2));console.log(JSON.stringify(record));
 writeFileSync(`public/examples/${id}-detailed.json`,JSON.stringify({...result,source},null,2));
}
const report={at:new Date().toISOString(),iconCount:iconIds.length,colorFamilies:Object.keys(families).length,records,totalCostUsd:records.reduce((s,r)=>s+r.usage.costUsd,0),method:'Same generated graph, labels, positions and four-color palette rendered with eight broad shapes versus thirty role-specific shapes. Same-icon pair rate measures visual repetition, not factual correctness or readability. Shared roles should retain shared icons. Both are overview graphs capped at 15 nodes, not a stress test of arbitrarily large systems.'};
writeFileSync(`${out}/report.json`,JSON.stringify(report,null,2));writeFileSync('public/icon-granularity-benchmark.json',JSON.stringify(report,null,2));
const gallery=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1330"><rect width="1200" height="1330" fill="#f8f9fc"/><text x="35" y="42" font-size="24" font-family="Arial" fill="#282a35">30 architecture shapes · four color families</text>${iconIds.map((id,i)=>{const c=iconColors(id,false);return `<g transform="translate(${120+i%5*240} ${145+Math.floor(i/5)*210})">${iconShape(id,c.primary,c.secondary,false)}<text y="95" font-family="Arial" font-size="15" text-anchor="middle" fill="${c.primary}">${catalog[id].label.replace(/&/g,'&amp;')}</text></g>`}).join('')}</svg>`;writeFileSync(`${out}/icon-library.svg`,gallery);await sharp(Buffer.from(gallery)).png().toFile(`${out}/icon-library.png`);
console.log(JSON.stringify({totalCostUsd:report.totalCostUsd}));
