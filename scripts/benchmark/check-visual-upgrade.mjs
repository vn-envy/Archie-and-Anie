import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {architectureFromReadme} from '../../lib/architecture/readme.ts';
import {renderSvg,renderHtml,layout} from '../../lib/architecture/render.ts';
import {roles,shape,packetShape} from '../../lib/architecture/shapes.ts';
import {routeEdges} from '../../lib/architecture/routing.ts';
const pathPts=d=>{const t=d.split(' ');const p=[{x:parseFloat(t[0].slice(1)),y:parseFloat(t[1])}];
 for(let i=2;i<t.length;i++){const l=p[p.length-1],v=parseFloat(t[i].slice(1));p.push(t[i][0]==='H'?{x:v,y:l.y}:{x:l.x,y:v});}return p;};
const pathSegs=d=>{const p=pathPts(d),s=[];for(let i=1;i<p.length;i++)s.push([p[i-1],p[i]]);return s;};
// Two runs on one track read as a single line; a proper crossing is a horizontal meeting a vertical.
const shares=(a,b)=>{const ah=a[0].y===a[1].y;if(ah!==(b[0].y===b[1].y))return false;const k=ah?'y':'x',m=ah?'x':'y';
 if(a[0][k]!==b[0][k])return false;
 return Math.min(Math.max(a[0][m],a[1][m]),Math.max(b[0][m],b[1][m]))-Math.max(Math.min(a[0][m],a[1][m]),Math.min(b[0][m],b[1][m]))>1;};
const crossing=(a,b)=>{const ah=a[0].y===a[1].y;if(ah===(b[0].y===b[1].y))return false;const h=ah?a:b,v=ah?b:a;
 return v[0].x>Math.min(h[0].x,h[1].x)&&v[0].x<Math.max(h[0].x,h[1].x)&&h[0].y>Math.min(v[0].y,v[1].y)&&h[0].y<Math.max(v[0].y,v[1].y);};
const overprints=(p,q)=>p.x<q.x+q.w&&q.x<p.x+p.w&&p.y<q.y+q.h&&q.y<p.y+p.h;
let crossings=0,labelled=0;
const architecture='The frontend sends requests to the authenticated API. The API writes to PostgreSQL and publishes jobs to the queue. Workers consume the queue and persist results in storage. '.repeat(3);
const focused=architectureFromReadme('# Project\nMarketing\n## Architecture\n'+architecture+'\n### Security\nAuthentication is checked.\n## Installation\nnpm install');assert(focused.focused);assert(!focused.document.includes('npm install'));assert(focused.document.includes('Authentication'));
const readme='# Project\n'+architecture;assert.equal(architectureFromReadme(readme).document,readme);
assert.equal(architectureFromReadme('```md\n## Architecture\n'+architecture+'\n```').focused,false);
assert.equal(new Set(Object.keys(roles).map(k=>shape(k,roles[k].color,false))).size,8);assert.equal(new Set(['request','event','storage','dependency'].map(packetShape)).size,4);
for(const id of ['deno','tauri','rust-analyzer','lettuce','prometheus']){
 const a=JSON.parse(readFileSync(`public/examples/${id}.json`)).architecture;
 const stats={fallbacks:[]};const pos=layout(a),routes=routeEdges(a,pos.points,stats);for(const path of routes.values())assert(!/[CQAST]/.test(path));
 assert.equal(stats.fallbacks.length,0,`${id} should route every edge without a fallback`);
 const ports=new Set(),drawn=[];
 for(const e of a.edges){const p=pathPts(routes.get(e.id));
  for(const end of [p[0],p[p.length-1]]){const at=`${end.x},${end.y}`;assert(!ports.has(at),`${id} docks two edges on ${at}`);ports.add(at);}
  drawn.push(pathSegs(routes.get(e.id)));}
 for(let i=0;i<drawn.length;i++)for(let j=i+1;j<drawn.length;j++)for(const x of drawn[i])for(const y of drawn[j]){
  assert(!shares(x,y),`${id} draws two edges along one track`);if(crossing(x,y))crossings++;}
 const plates=[...renderSvg(a,{}).matchAll(/<g data-edge-label="[^"]*"><rect x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="(\d+)"/g)].map(m=>({x:+m[1],y:+m[2],w:+m[3],h:+m[4]}));
 labelled+=plates.length;
 for(let i=0;i<plates.length;i++)for(let j=i+1;j<plates.length;j++)assert(!overprints(plates[i],plates[j]),`${id} overprints two edge labels`);
 for(const dark of [false,true]){const svg=renderSvg(a,{dark,animated:true});assert(svg.includes('COMPONENT ROLES'));assert(svg.includes('data-packet-kind'));assert(!svg.includes('undefined'));assert(!svg.includes('NaN'));assert(renderHtml(a,{dark}).includes('data-callout'));}
}
assert(crossings<=40,`edge crossings regressed to ${crossings} (baseline 40)`);
assert(labelled>=51,`visible edge labels regressed to ${labelled} (baseline 51)`);
// A pair the grid cannot serve must degrade to a fallback path. Throwing here loses an already-paid diagram.
const boxed={title:'Boxed',summary:'s',nodes:['a','z','b','c','d','e'].map(i=>({id:i,label:i,kind:'service',description:'d',evidence:'e'})),
 edges:[{id:'x',source:'a',target:'z',label:'calls',kind:'request',evidence:'e',inferred:false}],flows:[],notes:[]};
const boxedAt=new Map([['a',{x:0,y:0}],['z',{x:600,y:0}],['b',{x:600,y:-190}],['c',{x:600,y:190}],['d',{x:480,y:0}],['e',{x:720,y:0}]]);
const boxedStats={fallbacks:[]};const boxedPath=routeEdges(boxed,boxedAt,boxedStats).get('x');
assert.equal(boxedStats.fallbacks.length,1,'a boxed-in pair should fall back, not route');
assert(!/[CQAST]/.test(boxedPath));assert(/^M[-\d.]+ [-\d.]+(?: [HV][-\d.]+)+$/.test(boxedPath));
console.log(`PASS: README sections, 8 shapes, 4 packets, five fixtures light/dark orthogonal; ${labelled} edge labels with no overprint, ${crossings} crossings, no shared tracks, no duplicate ports, fallback instead of throw.`);
