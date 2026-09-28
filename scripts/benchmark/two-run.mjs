import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {renderSvg,renderHtml} from '../../lib/architecture/render.ts';
import {LUNA_PRICING as PRICING} from '../../lib/architecture/luna.ts';
import sharp from 'sharp';
const out='../outputs/visual-upgrade-benchmark';mkdirSync(out,{recursive:true});
const supabase=JSON.parse(readFileSync('../work/supabase-import.json','utf8'));
const response=await fetch('http://localhost:5173/api/github',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:'https://github.com/tauri-apps/tauri'})});const tauri=await response.json();if(!response.ok)throw Error(tauri.error);
const inputs=[{id:'supabase',...supabase},{id:'tauri',...tauri}];
const records=[];
for(const input of inputs){
 writeFileSync(`${out}/${input.id}-input.md`,input.document);
 const response=await fetch('http://localhost:5173/api/generate',{method:'POST',headers:{'Content-Type':'application/json',Origin:'http://localhost:5173'},body:JSON.stringify({document:input.document}),signal:AbortSignal.timeout(195000)});
 const result=await response.json();if(!response.ok){records.push({id:input.id,passed:false,error:result.error});console.log(JSON.stringify(records.at(-1)));continue;}
 const t=performance.now(),svg=renderSvg(result.architecture),html=renderHtml(result.architecture);const renderMs=performance.now()-t;
 writeFileSync(`${out}/${input.id}.svg`,svg);writeFileSync(`${out}/${input.id}.html`,html);writeFileSync(`${out}/${input.id}.json`,JSON.stringify(result,null,2));
 await sharp(Buffer.from(svg)).resize({width:2400}).png().toFile(`${out}/${input.id}.png`);
 const record={id:input.id,source:input.source,selection:input.selection,inputChars:input.document.length,inputHash:createHash('sha256').update(input.document).digest('hex'),passed:true,usage:result.usage,nodes:result.architecture.nodes.length,edges:result.architecture.edges.length,kinds:[...new Set(result.architecture.nodes.map(n=>n.kind))],renderMs,svgBytes:Buffer.byteLength(svg),htmlBytes:Buffer.byteLength(html)};records.push(record);console.log(JSON.stringify(record));
}
const report={at:new Date().toISOString(),pricing:PRICING,records,totalCostUsd:records.reduce((s,r)=>s+(r.usage?.costUsd||0),0),limitations:'Two fresh live generations, not a statistical accuracy benchmark. Token cost excludes hosting, payment fees, and support. Source validation does not establish semantic correctness. Reusable vector artwork and playback do not call AI.'};
writeFileSync(`${out}/report.json`,JSON.stringify(report,null,2));writeFileSync('public/visual-upgrade-benchmark.json',JSON.stringify(report,null,2));console.log(JSON.stringify({totalCostUsd:report.totalCostUsd,passed:records.filter(r=>r.passed).length}));
