import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {renderSvg,renderHtml,layout} from '../../lib/architecture/render.ts';
import {routeEdges} from '../../lib/architecture/routing.ts';
const report=JSON.parse(readFileSync('public/benchmark.json','utf8'));
for(const record of report.records){
 const base=`../outputs/benchmark/${record.id}-${record.iteration}`;
 const result=JSON.parse(readFileSync(`${base}.json`,'utf8')),a=result.architecture;
 const points=layout(a).points,routes=routeEdges(a,points);
 for(const [id,path] of routes){
  assert(!/[CLQAST]/i.test(path),`${id}: non-orthogonal command`);
  const commands=[...path.matchAll(/([MHV])(-?[\d.]+)(?: (-?[\d.]+))?/g)];let p;
  for(const [,cmd,x,y] of commands){const q=cmd==='M'?{x:+x,y:+y}:cmd==='H'?{x:+x,y:p.y}:{x:p.x,y:+x};if(p){assert(p.x===q.x||p.y===q.y);for(const [node,n] of points){const edge=a.edges.find(e=>e.id===id);if(node===edge.source||node===edge.target)continue;assert(!(p.x===q.x?p.x>n.x-96&&p.x<n.x+96&&Math.max(p.y,q.y)>n.y-48&&Math.min(p.y,q.y)<n.y+148:p.y>n.y-48&&p.y<n.y+148&&Math.max(p.x,q.x)>n.x-96&&Math.min(p.x,q.x)<n.x+96),`${id}: crosses ${node}`);}}p=q;}
 }
 const before=performance.now(),svg=renderSvg(a),html=renderHtml(a);record.renderMs=performance.now()-before;record.svgBytes=Buffer.byteLength(svg);record.htmlBytes=Buffer.byteLength(html);record.orthogonalRoutes=true;
 assert.equal((html.match(/data-callout=/g)||[]).length,a.flows[0].edgeIds.length);
 writeFileSync(`${base}.svg`,svg);writeFileSync(`${base}.html`,html);result.checks=record;writeFileSync(`${base}.json`,JSON.stringify(result,null,2));
 if(record.iteration===1)await sharp(Buffer.from(svg)).resize({width:2400}).png().toFile(`../outputs/benchmark/${record.id}.png`);
}
report.rendererUpdatedAt=new Date().toISOString();
for(const f of ['public/benchmark.json','../outputs/benchmark/benchmark.json'])writeFileSync(f,JSON.stringify(report,null,2));
const times=report.records.map(r=>r.renderMs).sort((a,b)=>a-b);const median=times[Math.floor(times.length/2)];
const file='../outputs/benchmark-and-pricing.md';let text=readFileSync(file,'utf8').replace(/\*\*0\.73ms\*\*/,`**${median.toFixed(2)}ms**`).replace('Single-page editor,','Animated arrival highlights, synchronized explanation cards, obstacle-aware orthogonal routing, and centered layouts. Single-page editor,');writeFileSync(file,text);
console.log(JSON.stringify({passed:report.records.length,medianRenderMs:median,checks:'Axis-aligned paths, component avoidance, synchronized callouts, 5 PNG exports',additionalApiCostUsd:0}));
