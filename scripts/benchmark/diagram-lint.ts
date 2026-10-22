import {readFileSync,readdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {geometry} from '../../lib/architecture/geometry.ts';
import {parsePath} from '../../lib/architecture/path.ts';
import type {Architecture} from '../../lib/architecture/model.ts';

/** Deterministic readability baseline for saved projects. No model calls.
 *  - Unrelated contact: two connections that share no component still touch. Usually a crossing.
 *  - Corner touch: that contact sits on a bend of either route, so it reads as a junction that
 *    does not exist (the defect the article review found at (446,-86) and (446,0)).
 *  - Tour coverage: connections and components reached by at least one animated tour.
 *  Usage: node --import tsx scripts/benchmark/diagram-lint.ts [--gate] [project.json ...]
 *  --gate exits nonzero on any corner touch or router fallback, so it can block a release. */
type P={x:number;y:number};type Seg=[P,P];
// parsePath throws on a command it does not read, so no route is ever measured as shorter than it is drawn (D34).
const polyline=(d:string)=>{const s=parsePath(d);return s.length?[s[0].from,...s.map(x=>x.to)]:[];};
const segments=(ps:P[])=>ps.slice(1).map((p,i)=>[ps[i],p] as Seg);
const span=(u:number,v:number)=>[Math.min(u,v),Math.max(u,v)];
/** Routes are orthogonal, so every contact is a perpendicular hit or a collinear overlap. */
function touch(a:Seg,b:Seg):P|null{
 const ah=a[0].y===a[1].y,bh=b[0].y===b[1].y;
 if(ah!==bh){const h=ah?a:b,v=ah?b:a,[x0,x1]=span(h[0].x,h[1].x),[y0,y1]=span(v[0].y,v[1].y);
  return v[0].x>=x0&&v[0].x<=x1&&h[0].y>=y0&&h[0].y<=y1?{x:v[0].x,y:h[0].y}:null;}
 const axis=ah?'x':'y',other=ah?'y':'x';if(a[0][other]!==b[0][other])return null;
 const [a0,a1]=span(a[0][axis],a[1][axis]),[b0,b1]=span(b[0][axis],b[1][axis]);
 return Math.max(a0,b0)<=Math.min(a1,b1)?{[axis]:Math.max(a0,b0),[other]:a[0][other]} as P:null;
}
export function lint(a:Architecture,positions?:Record<string,P>){
 // The geometry the renderer draws (its layout, cache and routes), so the lint measures the very paths that are drawn.
 const g=geometry(a,positions),stats=g.routeStats;
 const path=new Map(a.edges.map(e=>[e.id,polyline(g.paths.get(e.id)!)]));
 let contacts=0,corners=0;
 for(let i=0;i<a.edges.length;i++)for(let j=i+1;j<a.edges.length;j++){
  const e=a.edges[i],f=a.edges[j];
  if([e.source,e.target].some(n=>n===f.source||n===f.target))continue;
  const pe=path.get(e.id)!,pf=path.get(f.id)!,seen=new Set<string>();
  const bend=(ps:P[],c:P)=>ps.slice(1,-1).some(p=>p.x===c.x&&p.y===c.y);
  for(const s of segments(pe))for(const t of segments(pf)){const c=touch(s,t);if(!c||seen.has(`${c.x},${c.y}`))continue;
   seen.add(`${c.x},${c.y}`);contacts++;if(bend(pe,c)||bend(pf,c))corners++;}
 }
 const toured=new Set(a.flows.flatMap(f=>f.edgeIds));
 const reached=new Set(a.edges.filter(e=>toured.has(e.id)).flatMap(e=>[e.source,e.target]));
 return {nodes:a.nodes.length,edges:a.edges.length,contacts,corners,fallbacks:stats.fallbacks.length,relaxed:stats.relaxed.length,
  touredEdges:toured.size,touredNodes:reached.size};
}
// Run as a command only when executed directly; other checks import `lint`.
if(import.meta.url===pathToFileURL(process.argv[1]??'').href)main();
function main(){
 const gate=process.argv.includes('--gate'),named=process.argv.slice(2).filter(a=>a!=='--gate');
 const files=named.length?named:[
  ...readdirSync('public/examples').filter(n=>n.endsWith('.json')).map(n=>`public/examples/${n}`),
  'docs/evaluations/consistency-article/consistency.archie.json'];
 const total={projects:0,edges:0,nodes:0,contacts:0,corners:0,withCorners:0,fallbacks:0,relaxed:0,touredEdges:0,touredNodes:0,fullyToured:0};
 for(const file of files){
  const saved=JSON.parse(readFileSync(file,'utf8'));if(!saved.architecture)continue;
  const r=lint(saved.architecture,saved.positions);
  console.log(`${file.split('/').pop()}\tnodes ${r.nodes}\tedges ${r.edges}\tunrelated contacts ${r.contacts}\tcorner touches ${r.corners}\ttoured edges ${r.touredEdges}/${r.edges}\ttoured nodes ${r.touredNodes}/${r.nodes}\trouter fallbacks ${r.fallbacks}\tcompromised routes ${r.relaxed}`);
  total.projects++;total.edges+=r.edges;total.nodes+=r.nodes;total.contacts+=r.contacts;total.corners+=r.corners;total.fallbacks+=r.fallbacks;total.relaxed+=r.relaxed;
  total.touredEdges+=r.touredEdges;total.touredNodes+=r.touredNodes;if(r.corners)total.withCorners++;if(r.touredEdges===r.edges)total.fullyToured++;
 }
 const pct=(a:number,b:number)=>`${Math.round(100*a/b)}%`;
 console.log(`\n${total.projects} projects, ${total.edges} connections: ${total.contacts} unrelated contacts, ${total.corners} corner touches in ${total.withCorners} projects, ${total.fallbacks} router fallbacks, ${total.relaxed} compromised routes.`);
 console.log(`Tours reach ${total.touredEdges}/${total.edges} connections (${pct(total.touredEdges,total.edges)}) and ${total.touredNodes}/${total.nodes} components (${pct(total.touredNodes,total.nodes)}); ${total.fullyToured}/${total.projects} projects have every connection in a tour.`);
 if(gate&&(total.corners||total.fallbacks)){console.error('Gate failed: false junctions or router fallbacks present.');process.exit(1);}
}
