import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {geometry,type Geometry} from '../../lib/architecture/geometry.ts';
import {parsePath} from '../../lib/architecture/path.ts';
import {nodeRect} from '../../lib/architecture/routing.ts';
import {RING_X,RING_Y} from '../../lib/architecture/scaffold.ts';
import {kindLint} from '../../lib/architecture/layouts/lint.ts';
import {planAngle,ringLength,DOCK,DOCK_GAP} from '../../lib/architecture/layouts/cycle.ts';
import {parseIr} from '../../lib/ir/text.ts';
import {compileIr} from '../../lib/ir/compile.ts';
import {parseProject} from '../../lib/studio/project.ts';
import {flattenPath} from '../lib/flatten.ts';
import type {Architecture} from '../../lib/architecture/model.ts';

/** Deterministic readability baseline for saved projects. No model calls.
 *  - Unrelated contact: two connections that share no component still touch. Usually a crossing.
 *  - Corner touch: that contact sits on a bend of either route, so it reads as a junction that
 *    does not exist (the defect the article review found at (446,-86) and (446,0)).
 *  - Tour coverage: connections and components reached by at least one animated tour.
 *  - D34's fail-closed counts (P3 plan D34, 3.5), over every route flattened by scripts/lib/flatten.ts to 0.25 units:
 *    clearance touches (a bend or end of one route within 2.6 units of an unrelated route: two 1.6-unit strokes and
 *    1 unit), ends off their port (a ring arc's dock, as the cycle engine places it), routes through a foreign
 *    component's rectangle, and segments measured. Ring arcs
 *    are measured too, and an unknown command throws, so no route is ever skipped.
 *  Usage: node --import tsx scripts/benchmark/diagram-lint.ts [--gate] [project.json ...]
 *  --gate exits nonzero on any corner touch or router fallback, so it can block a release. With no file named it also
 *  lints the kinded exit-3 fixtures (scripts/fixtures/layouts/*.ir) and WS-F's templates, gated on every D34 count,
 *  and runs the planted controls, each of which must fail or throw. The 20 projects keep today's counts, and their D34 counts are reported. */
type P={x:number;y:number};type Seg=[P,P];
// parsePath throws on a command it does not read, so no route is ever measured as shorter than it is drawn (D34).
// A ring arc is flattened to 0.25 units; its flattening points are not bends. Every join of two segments is a bend, as
// every interior vertex of an H/V route is, so a route without an arc reads exactly as it always has.
type Poly={pts:P[];bend:boolean[];arc:boolean};
const TOL=.25,STROKE=1.6,CLEAR=STROKE+1;
function route(d:string):Poly{
 const segs=parsePath(d);if(!segs.length)return {pts:[],bend:[],arc:false};
 const pts=[segs[0].from],bend=[false];
 segs.forEach((s,i)=>{
  if(s.kind==='arc')for(const q of flattenPath(`M${s.from.x} ${s.from.y}A${s.rx} ${s.ry} 0 0 ${s.sweep} ${s.to.x} ${s.to.y}`,{tol:TOL})[0].points.slice(1,-1)){pts.push(q);bend.push(false);}
  pts.push(s.to);bend.push(i<segs.length-1);
 });
 return {pts,bend,arc:segs.some(s=>s.kind==='arc')};
}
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
/** Where two segments meet when either is not horizontal or vertical: a proper crossing, or an end of one on the other
 *  (the first such end, in a fixed order), or null. */
function meet(a:Seg,b:Seg):P|null{
 const side=(p:P,q:P,r:P)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
 const d1=side(b[0],b[1],a[0]),d2=side(b[0],b[1],a[1]),d3=side(a[0],a[1],b[0]),d4=side(a[0],a[1],b[1]);
 if(d1*d2<0&&d3*d4<0){const t=d1/(d1-d2);return {x:a[0].x+(a[1].x-a[0].x)*t,y:a[0].y+(a[1].y-a[0].y)*t};}
 const on=(p:P,s:Seg,d:number)=>d===0&&p.x>=Math.min(s[0].x,s[1].x)&&p.x<=Math.max(s[0].x,s[1].x)&&p.y>=Math.min(s[0].y,s[1].y)&&p.y<=Math.max(s[0].y,s[1].y);
 return on(a[0],b,d1)?a[0]:on(a[1],b,d2)?a[1]:on(b[0],a,d3)?b[0]:on(b[1],a,d4)?b[1]:null;
}
const square=(s:Seg)=>s[0].x===s[1].x||s[0].y===s[1].y;
const gap=(p:P,s:Seg)=>{const dx=s[1].x-s[0].x,dy=s[1].y-s[0].y,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((p.x-s[0].x)*dx+(p.y-s[0].y)*dy)/l)):0;return Math.hypot(p.x-s[0].x-t*dx,p.y-s[0].y-t*dy);};
type Rect={x0:number;x1:number;y0:number;y1:number};
/** Whether a segment runs through the open rectangle (Liang-Barsky): touching its edge or a corner does not count. */
function enters(a:P,b:P,r:Rect){
 let t0=0,t1=1;const dx=b.x-a.x,dy=b.y-a.y;
 for(const [p,q] of [[-dx,a.x-r.x0],[dx,r.x1-a.x],[-dy,a.y-r.y0],[dy,r.y1-a.y]]){
  if(p===0){if(q<=0)return false;continue;}
  const t=q/p;if(p<0){if(t>t1)return false;t0=Math.max(t0,t);}else{if(t<t0)return false;t1=Math.min(t1,t);}
 }
 if(t1<=t0)return false;
 const m={x:a.x+dx*(t0+t1)/2,y:a.y+dy*(t0+t1)/2};return m.x>r.x0&&m.x<r.x1&&m.y>r.y0&&m.y<r.y1;
}
/** What a lint reads of a geometry: where components sit, how each edge runs, and the ring an arc must follow. */
export type Drawn=Pick<Geometry,'points'|'paths'|'routeStats'|'scaffold'>;
/** Today's counts and D34's, over a drawn geometry. Throws on any route it cannot read. */
export function measure(a:Architecture,g:Drawn){
 const stats=g.routeStats,path=new Map(a.edges.map(e=>[e.id,route(g.paths.get(e.id)!)]));
 let contacts=0,corners=0,clearance=0,offPort=0,foreign=0,measured=0;
 for(let i=0;i<a.edges.length;i++)for(let j=i+1;j<a.edges.length;j++){
  const e=a.edges[i],f=a.edges[j];
  if([e.source,e.target].some(n=>n===f.source||n===f.target))continue;
  const re=path.get(e.id)!,rf=path.get(f.id)!,pe=re.pts,pf=rf.pts,seen=new Set<string>();
  // Today's touch() for two orthogonal segments, exactly as before; a general intersection only where an arc is.
  const bend=(r:Poly,c:P)=>r.pts.some((p,k)=>r.bend[k]&&p.x===c.x&&p.y===c.y);
  for(const s of segments(pe))for(const t of segments(pf)){const c=square(s)&&square(t)?touch(s,t):meet(s,t);if(!c||seen.has(`${c.x},${c.y}`))continue;
   seen.add(`${c.x},${c.y}`);contacts++;if(bend(re,c)||bend(rf,c))corners++;}
  // D34 clearance: each bend or end of one route, against every segment of the other.
  for(const [r,other] of [[re,pf],[rf,pe]] as const)r.pts.forEach((p,k)=>{
   if((k===0||k===r.pts.length-1||r.bend[k])&&segments(other).some(t=>gap(p,t)<CLEAR))clearance++;});
 }
 const ring=g.scaffold?.find(s=>s.kind==='ring');
 for(const e of a.edges){
  const r=path.get(e.id)!,segs=parsePath(g.paths.get(e.id)!),s=g.points.get(e.source),t=g.points.get(e.target);
  measured+=Math.max(0,r.pts.length-1);
  for(const n of a.nodes)if(n.id!==e.source&&n.id!==e.target&&segments(r.pts).some(([p,q])=>enters(p,q,nodeRect(g.points.get(n.id)!))))foreign++;
  if(!s||!t||!segs.length){offPort++;continue;}
  if(r.arc){
   // A ring arc: one arc on the ring's own ellipse, each end on it within 0.5 units, in the direction of travel, and
   // docked as the cycle engine docks (cycle.ts): at least DOCK - 1 units of arc from its component's centre, outside
   // the component's rectangle grown by DOCK_GAP, and no farther out than it must be: an end beyond DOCK + 1 units of
   // arc is still inside that rectangle 1 unit back along the ring. Measured here by its own walk, not the engine's.
   const arc=segs[0];
   if(segs.length!==1||arc.kind!=='arc'||!ring||ring.kind!=='ring'||arc.sweep!==1||Math.abs(arc.rx-RING_X*ring.r)>.01||Math.abs(arc.ry-RING_Y*ring.r)>.01){offPort+=2;continue;}
   const onTrack=(p:P)=>Math.abs(Math.hypot((p.x-ring.cx)/RING_X,(p.y-ring.cy)/RING_Y)-ring.r)*RING_X<=.5;
   const along=(from:P,to:P)=>{const a0=planAngle(ring,from);let a1=planAngle(ring,to);while(a1<=a0)a1+=2*Math.PI;return ringLength(ring.r,a0,a1);};
   const inBox=(p:P,n:P,grow:number)=>{const b=nodeRect(n);return p.x>b.x0-grow&&p.x<b.x1+grow&&p.y>b.y0-grow&&p.y<b.y1+grow;};
   // The ring point 1 unit of arc from p, back towards the component (dir -1 is anticlockwise).
   const back=(p:P,dir:1|-1)=>{const a=planAngle(ring,p),v=ring.r*Math.hypot(RING_X*Math.sin(a),RING_Y*Math.cos(a)),b=a+dir/v;return {x:ring.cx+RING_X*ring.r*Math.cos(b),y:ring.cy+RING_Y*ring.r*Math.sin(b)};};
   const docked=(end:P,n:P,length:number,dir:1|-1)=>onTrack(end)&&length>=DOCK-1&&!inBox(end,n,DOCK_GAP-.5)&&(length<=DOCK+1||inBox(back(end,dir),n,DOCK_GAP+.5));
   if(!docked(arc.from,s,along(s,arc.from),-1))offPort++;
   if(!docked(arc.to,t,along(arc.to,t),1))offPort++;
   continue;
  }
  // A routed run leaves and arrives horizontally, from inside its own component's rectangle out through a side face.
  const port=(seg:typeof segs[number],end:P,far:P,n:P)=>{const b=nodeRect(n);
   return seg.kind==='line'&&seg.from.y===seg.to.y&&end.x>b.x0&&end.x<b.x1&&end.y>b.y0&&end.y<b.y1&&(far.x>=b.x1||far.x<=b.x0);};
  const first=segs[0],last=segs[segs.length-1];
  if(!port(first,first.from,first.to,s))offPort++;
  if(!port(last,last.to,last.from,t))offPort++;
 }
 return {contacts,corners,fallbacks:stats.fallbacks.length,relaxed:stats.relaxed.length,clearance,offPort,foreign,segments:measured};
}
export function lint(a:Architecture,positions?:Record<string,P>){
 // The geometry the renderer draws (its layout, cache and routes), so the lint measures the very paths that are drawn.
 const m=measure(a,geometry(a,positions));
 const toured=new Set(a.flows.flatMap(f=>f.edgeIds));
 const reached=new Set(a.edges.filter(e=>toured.has(e.id)).flatMap(e=>[e.source,e.target]));
 return {nodes:a.nodes.length,edges:a.edges.length,contacts:m.contacts,corners:m.corners,fallbacks:m.fallbacks,relaxed:m.relaxed,
  touredEdges:toured.size,touredNodes:reached.size};
}
/** The kinded exit-3 fixtures (P3 plan D13), compiled from their IR. */
export const KINDED=['water-cycle','restaurant','hospital','bill-to-law','fundraising'];
export const kinded=(id:string)=>compileIr(parseIr(readFileSync(`scripts/fixtures/layouts/${id}.ir`,'utf8')));
/** WS-F's templates (templates/index.json, P3 plan 3.14), each with the kind its entry gives: its built project when
 *  public/templates/<id>.archie.json exists, as the gallery serves it, and otherwise its IR compiled. Every
 *  templates/*.ir must be in the index, so a template is never present but unchecked; check-layouts and --gate check
 *  each one as they check the fixtures. */
export function templates(dir='templates'):{id:string;kind:string;architecture:Architecture}[]{
 const files=existsSync(dir)?readdirSync(dir).filter(f=>f.endsWith('.ir')).sort():[];
 if(!files.length)return [];
 const index=JSON.parse(readFileSync(`${dir}/index.json`,'utf8')) as {id:string;kind:string;ir:string}[];
 const stray=files.filter(f=>!index.some(t=>t.ir===f));
 if(stray.length)throw new Error(`${stray.map(f=>`${dir}/${f}`).join(', ')}: not in ${dir}/index.json, so nothing would check it.`);
 return index.map(t=>{
  const built=`public/templates/${t.id}.archie.json`;
  return {id:t.id,kind:t.kind,architecture:existsSync(built)?parseProject(readFileSync(built,'utf8')).architecture:compileIr(parseIr(readFileSync(`${dir}/${t.ir}`,'utf8'))).architecture};
 });
}
/** D34's planted controls, on the water cycle's own geometry. Each must fail or throw, or the lint is not measuring:
 *  an arc grazing an unrelated route's corner, a route with an unknown command, a route through a foreign component,
 *  and an arc ending 5 units off its dock. Returns what each one gave. */
export function plantedControls(){
 const a=kinded('water-cycle').architecture,g=geometry(a),paths=(over:Record<string,string>)=>({...g,paths:new Map([...g.paths,...Object.entries(over)])});
 const base=measure(a,g),out:string[]=[];
 // The ring arc evap → cloud is unrelated to rain → ground: put a corner of rain → ground on that arc's track.
 const arc=parsePath(g.paths.get('e_evap_cloud')!)[0] as Extract<ReturnType<typeof parsePath>[number],{kind:'arc'}>,on=arc.samples[arc.samples.length/2-1];
 const graze=measure(a,paths({e_rain_ground:`M-355 240 H${on.x+1} V${on.y} H-821`}));
 if(!(graze.clearance>base.clearance||graze.corners>base.corners))throw new Error('Planted control: an arc grazing a corner was not counted.');
 out.push(`arc grazing a corner: ${graze.clearance-base.clearance} clearance, ${graze.corners-base.corners} corner`);
 let threw='';try{measure(a,paths({e_rain_ground:'M-355 240 L-821 -146'}));}catch(e){threw=(e as Error).message;}
 if(!threw)throw new Error('Planted control: a route with an unknown command was measured.');
 out.push(`unknown command: throws (${threw.slice(0,40)}…)`);
 const ocean=g.points.get('ocean')!,via=measure(a,paths({e_rain_ground:`M-355 240 H${ocean.x} V-146 H-821`}));
 if(!(via.foreign>base.foreign))throw new Error('Planted control: a route through a foreign component was not counted.');
 out.push(`route through a foreign component: ${via.foreign-base.foreign} counted`);
 const d=g.paths.get('e_ocean_evap')!,end=parsePath(d)[0].to,moved=d.replace(/ [-\d.]+ [-\d.]+$/,` ${+(end.x+5*Math.cos(Math.PI/4)).toFixed(2)} ${+(end.y-5*Math.sin(Math.PI/4)).toFixed(2)}`);
 const off=measure(a,paths({e_ocean_evap:moved}));
 if(!(off.offPort>base.offPort))throw new Error('Planted control: an arc ending 5 units off its dock was not counted.');
 out.push(`arc 5 units off its dock: ${off.offPort-base.offPort} off port`);
 return out;
}
// Run as a command only when executed directly; other checks import `lint`.
if(import.meta.url===pathToFileURL(process.argv[1]??'').href)main();
function main(){
 const gate=process.argv.includes('--gate'),named=process.argv.slice(2).filter(a=>a!=='--gate');
 const files=named.length?named:[
  ...readdirSync('public/examples').filter(n=>n.endsWith('.json')).map(n=>`public/examples/${n}`),
  'docs/evaluations/consistency-article/consistency.archie.json'];
 const total={projects:0,edges:0,nodes:0,contacts:0,corners:0,withCorners:0,fallbacks:0,relaxed:0,touredEdges:0,touredNodes:0,fullyToured:0},d34={clearance:0,offPort:0,foreign:0,segments:0};
 for(const file of files){
  const saved=JSON.parse(readFileSync(file,'utf8'));if(!saved.architecture)continue;
  const r=lint(saved.architecture,saved.positions);
  console.log(`${file.split('/').pop()}\tnodes ${r.nodes}\tedges ${r.edges}\tunrelated contacts ${r.contacts}\tcorner touches ${r.corners}\ttoured edges ${r.touredEdges}/${r.edges}\ttoured nodes ${r.touredNodes}/${r.nodes}\trouter fallbacks ${r.fallbacks}\tcompromised routes ${r.relaxed}`);
  total.projects++;total.edges+=r.edges;total.nodes+=r.nodes;total.contacts+=r.contacts;total.corners+=r.corners;total.fallbacks+=r.fallbacks;total.relaxed+=r.relaxed;
  total.touredEdges+=r.touredEdges;total.touredNodes+=r.touredNodes;if(r.corners)total.withCorners++;if(r.touredEdges===r.edges)total.fullyToured++;
  const m=measure(saved.architecture,geometry(saved.architecture,saved.positions));d34.clearance+=m.clearance;d34.offPort+=m.offPort;d34.foreign+=m.foreign;d34.segments+=m.segments;
 }
 const pct=(a:number,b:number)=>`${Math.round(100*a/b)}%`;
 console.log(`\n${total.projects} projects, ${total.edges} connections: ${total.contacts} unrelated contacts, ${total.corners} corner touches in ${total.withCorners} projects, ${total.fallbacks} router fallbacks, ${total.relaxed} compromised routes.`);
 console.log(`Tours reach ${total.touredEdges}/${total.edges} connections (${pct(total.touredEdges,total.edges)}) and ${total.touredNodes}/${total.nodes} components (${pct(total.touredNodes,total.nodes)}); ${total.fullyToured}/${total.projects} projects have every connection in a tour.`);
 console.log(`D34, reported for these projects: ${d34.clearance} clearance touches, ${d34.offPort} ends off their port, ${d34.foreign} routes through a foreign component, ${d34.segments} segments measured.`);
 // The kinded fixtures are gated on every count, and the planted controls must each fail or throw.
 let failed=gate&&(total.corners||total.fallbacks)?'false junctions or router fallbacks present':'';
 if(!named.length){
  for(const id of KINDED){
   const c=kinded(id),m=measure(c.architecture,geometry(c.architecture));
   console.log(`${id} (${c.architecture.view?.kind})\tcorner touches ${m.corners}\tclearance touches ${m.clearance}\tends off their port ${m.offPort}\tthrough a foreign component ${m.foreign}\tsegments ${m.segments}\trouter fallbacks ${m.fallbacks}\tcompromised routes ${m.relaxed}`);
   if(m.corners||m.clearance||m.offPort||m.foreign||!m.segments||m.fallbacks)failed||=`the kinded fixture ${id} fails D34`;
  }
  for(const t of templates()){
   const g=geometry(t.architecture),m=measure(t.architecture,g),warn=kindLint(t.architecture,g).warnings;
   console.log(`template ${t.id} (${t.kind})\tcorner touches ${m.corners}\tclearance touches ${m.clearance}\tends off their port ${m.offPort}\tthrough a foreign component ${m.foreign}\tsegments ${m.segments}\trouter fallbacks ${m.fallbacks}\tcompromised routes ${m.relaxed}${warn.length?`\tgroups not drawn as their own region: ${warn.join(', ')}`:''}`);
   if(m.corners||m.clearance||m.offPort||m.foreign||!m.segments||m.fallbacks)failed||=`the template ${t.id} fails D34`;
  }
  for(const line of plantedControls())console.log(`Planted control fails as it must: ${line}`);
 }
 if(gate&&failed){console.error(`Gate failed: ${failed}.`);process.exit(1);}
}
