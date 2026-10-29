import type {Architecture} from './model';
import type {FixedPath,Scaffold} from './layouts/types.ts';
import {RAIL_WIDTH} from './scaffold.ts';
type Point={x:number;y:number};
type Entry={state:number;cost:number;score:number};
/** Binary heap with the exact pop order of the original "sort descending, pop the last" queue:
 *  lowest score first and, among equal scores, the most recently pushed. Same routes, without
 *  re-sorting the whole frontier on every step. */
class Frontier{
 private items:(Entry&{seq:number})[]=[];private seq=0;
 get size(){return this.items.length;}
 private before(a:Entry&{seq:number},b:Entry&{seq:number}){return a.score<b.score||(a.score===b.score&&a.seq>b.seq);}
 push(e:Entry){const h=this.items;h.push({...e,seq:this.seq++});let i=h.length-1;
  while(i){const p=(i-1)>>1;if(!this.before(h[i],h[p]))break;[h[i],h[p]]=[h[p],h[i]];i=p;}}
 pop():Entry{const h=this.items,top=h[0],last=h.pop()!;
  if(h.length){h[0]=last;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;
   if(l<h.length&&this.before(h[l],h[m]))m=l;if(r<h.length&&this.before(h[r],h[m]))m=r;if(m===i)break;[h[i],h[m]]=[h[m],h[i]];i=m;}}
  return top;}
}
/** Orthogonal visibility grid. Component/label rectangles are hard obstacles;
 * previously occupied tracks and crossings carry a cost so routes spread out. */
export type RouteStats={fallbacks:string[];relaxed?:string[]};
/** `fixed`: paths a layout engine drew itself (a cycle's ring arcs). They are returned as they are and never searched.
 *  Their samples mark the grid occupied (P3 plan 3.5), as an earlier route's points and tracks are: a connection that
 *  shares no component with a fixed path may cross it, but never turns within NEAR units of it, and never turns at,
 *  steps onto or runs past its two ends. Contact at a shared component's dock is allowed. */
export type RouteOptions={fixed?:ReadonlyMap<string,FixedPath>;scaffold?:readonly Scaffold[];ranks?:ReadonlyMap<string,number>};
/** The obstacle rectangle of a component centred at p: its icon and caption, which no route may enter except at its
 *  own ports (the bounds routeOnGrid tests, open on every side). diagram-lint's port and foreign-node counts use it. */
export const nodeRect=(p:Point)=>({x0:p.x-96,x1:p.x+96,y0:p.y-76,y1:p.y+148});
/** How close to a fixed path a stranger may not turn: the lint's clearance (two 1.6-unit strokes and 1 unit), plus a
 *  margin for the chords between samples. */
const NEAR=6;
/** How far a port keeps from a fixed path's dock on the same side of its component, how far beyond a timeline rail
 *  row's band (RAIL_WIDTH) no horizontal grid line runs, half the height of a side's face that ports move in, and how
 *  far a staggered attempt moves a column's ports (searchRoutes). */
const SEP=36,RAIL_CLEAR=40,FACE=68,STAGGER=12;
type Occupied={id:string;ends:[string,string];samples:Point[]};
/** What a kinded view adds to the search (P3 plan 3.5; the integrator's 23 Oct call 3). Empty for every diagram
 *  without a view, so its search and result are today's:
 *  - `occupied`, the engine's fixed paths;
 *  - `rows`, a timeline rail's rows (y): no horizontal grid line lies within RAIL_CLEAR of a row's band, so no route
 *    runs along the rail, though one may cross it. Its U-turns need nothing: each sits RAIL_END + TURN (315) beyond
 *    the outermost column, past every vertical grid line (at most 138 beyond a column; spare channels only fill
 *    gaps between lines);
 *  - `kinded`: ports on one side with peers at the same height are ordered by reach, the farther peer's port farthest
 *    from the peers, so the nearer route turns off inside the farther one and they do not cross (bill to law's veto). */
type Kinded={occupied:readonly Occupied[];rows:number[];kinded:boolean};
export function routeEdges(a:Architecture,points:Map<string,Point>,stats?:RouteStats,plan:[number,'source'|'span'][]=[[2,'source'],[4,'source'],[2,'span'],[4,'span'],[6,'span']],opts:RouteOptions={}):Map<string,string>{
 const fixed=opts.fixed??new Map();
 const occupied:Occupied[]=a.edges.flatMap(e=>{const f=fixed.get(e.id);return f?[{id:e.id,ends:[e.source,e.target] as [string,string],samples:f.samples}]:[];});
 const routes=searchRoutes({...a,edges:a.edges.filter(e=>!fixed.has(e.id))},points,stats,plan,{occupied,kinded:!!opts.ranks,
  rows:opts.scaffold?.find((s):s is Extract<Scaffold,{kind:'rail'}>=>s.kind==='rail')?.points.map(p=>p.y)??[]});
 return new Map(a.edges.map(e=>[e.id,fixed.get(e.id)?.d??routes.get(e.id)!]));
}
function searchRoutes(a:Architecture,points:Map<string,Point>,stats:RouteStats|undefined,plan:[number,'source'|'span'][],k:Kinded):Map<string,string>{
 // Try the original grid first so diagrams that already route cleanly keep identical paths. Only
 // when a connection cannot keep clear of unrelated routes, open more spare channels between
 // columns and rows and keep whichever attempt leaves the fewest compromised connections.
 let best:{routes:Map<string,string>;stats:Required<RouteStats>}|null=null;
 const score=(x:Required<RouteStats>)=>x.fallbacks.length+x.relaxed.length;
 const attempt=(spare:number,order:'source'|'span',first:string[]=[],stagger=false)=>{
  const tried={fallbacks:[] as string[],relaxed:[] as string[]},routes=routeOnGrid(a,points,tried,spare,order,first,k,stagger);
  if(!best||score(tried)<score(best.stats))best={routes,stats:tried};
  return tried;
 };
 let last:Required<RouteStats>={fallbacks:[],relaxed:[]};
 for(const [spare,order] of plan)if(!score(last=attempt(spare,order)))break;
 // Negotiate: whatever is still compromised routes first next time, so the connections that find
 // it hardest get first pick of the tracks. Bounded, and only for diagrams that need it.
 // Routing is deterministic, so a round that starts from the same stuck set cannot do better.
 const seen=new Set<string>();
 // Seed each round from the previous attempt on the same grid, not from the best one elsewhere.
 for(let round=0;round<4&&score(last)&&best&&score((best as {stats:Required<RouteStats>}).stats);round++){
  const first=[...last.relaxed,...last.fallbacks];
  if(seen.has(first.join()))break;seen.add(first.join());
  if(!score(last=attempt(plan[plan.length-1][0],'span',first)))break;
 }
 // A kinded view whose routes are still compromised runs the plan once more with its ports staggered (routeOnGrid).
 // Components side by side on one row share their port levels, so a long run along one level passes the ports of the
 // components it runs by, and a later route that leaves from one of them has no clean first step: the stored kidneys
 // lesson in two rows, and the library lesson with its side input moved (the 25 Oct verify). A diagram whose routes
 // are clean never gets here, so its routes are today's; one without a view never does either.
 for(const [spare,order] of k.kinded?plan:[]){if(!score(best!.stats))break;attempt(spare,order,[],true);}
 stats?.fallbacks.push(...best!.stats.fallbacks);stats?.relaxed?.push(...best!.stats.relaxed);
 return best!.routes;
}
function routeOnGrid(a:Architecture,points:Map<string,Point>,stats:Required<RouteStats>,spare:number,order:'source'|'span',first:string[],{occupied,rows,kinded}:Kinded,stagger:boolean){
 const ps=[...points.values()];
 // Sides are decided before the grid exists so each port can claim its own track.
 const geom=a.edges.map(e=>{const s=points.get(e.source)!,t=points.get(e.target)!;const direction=t.x>=s.x?1:-1;const same=s.x===t.x;
  return {e,s,t,direction,same,sourceSide:direction,targetSide:same?direction:-direction,sy:s.y,ty:t.y};});
 // Incoming and outgoing edges on one side of a node share a slot pool, so nothing docks twice on a pixel.
 const pools=new Map<string,{g:typeof geom[number];source:boolean;peer:number;at:number}[]>();
 for(const g of geom){
  const add=(k:string,source:boolean)=>{const list=pools.get(k)||[];list.push({g,source,peer:source?g.t.y:g.s.y,at:source?g.s.y:g.t.y});pools.set(k,list);};
  add(`${g.e.source}:${g.sourceSide}`,true);add(`${g.e.target}:${g.targetSide}`,false);
 }
 // Where each fixed path docks, by the same keys: its component and the side its end is on.
 const docks=new Map<string,number[]>();
 for(const o of occupied)if(o.samples.length)[o.samples[0],o.samples.at(-1)!].forEach((p,i)=>{const k=`${o.ends[i]}:${Math.sign(p.x-points.get(o.ends[i])!.x)}`;docks.set(k,[...docks.get(k)??[],p.y]);});
 for(const [k,list] of pools){
  // Kinded: the farther peer's port farthest from the peers (reach is negated when the peers are not above).
  const reach=(i:typeof list[number])=>Math.abs(i.g.t.x-i.g.s.x)*(i.peer<i.at?1:-1),fs=docks.get(k)??[],dir=list.some(i=>i.peer>i.at)?1:-1;
  list.sort((a,b)=>a.peer-b.peer||(kinded?reach(a)-reach(b):0));const n=list.length,at=list[0].at,L=at-70,U=at+66;let p=n<2?0:Math.max(fs.length?8:0,Math.min(36,108/(n-1))),move:number,ys:number[];
  // On a side a fixed path docks on, the ports step together, 6 at a time, until each is SEP from every dock, inside
  // the side's face, FACE either side of 2 above the centre (L to U, -70 to 66): no port leaves its component
  // (nodeRect) or meets its caption. They step towards their peers first and, where that cannot clear the docks, away
  // from them (a top member whose peers sit above and below it, the 25 Oct verify's C1j). Where neither way clears,
  // they close up 6 at a time, to 8 apart at the closest (an arrowhead's height), and step again. On every other side,
  // this is today's spread (gap is SEP with no dock).
  const gap=(c:number[])=>Math.min(SEP,...c.flatMap(y=>fs.map(f=>Math.abs(y-f)))),by=(m:number)=>ys.map(y=>y+m);
  const step=(d:number)=>{let m=0;while(gap(by(m))<SEP&&ys.every(y=>Math.abs(y+m+d*6-at+2)<=FACE))m+=d*6;return m;};
  for(;;){ys=list.map((_,i)=>at+(i-(n-1)/2)*p);const to=step(dir),from=step(-dir);move=gap(by(to))>=gap(by(from))?to:from;if(gap(by(move))>=SEP||p<=8)break;p=Math.max(8,p-6);}
  ys=by(move);
  // Where 8 apart still leaves a port nearer a dock than SEP, the block goes where it is farthest from the docks, at an
  // exact place: flush with either end of the face, or SEP or 8 beyond a dock (the 29 Oct review: nine or more ends
  // on a docked side). Where no such block keeps 8 from every dock, the ports split round a dock by their peers: those
  // whose peers sit above it go above it, the rest below. Only where neither keeps 8 do they close up below 8 apart,
  // 1 at a time.
  for(let q=8;q&&gap(ys)<(q<8?8:SEP);q--){
   const h=(n-1)*q,pick=(c:number[])=>{if(c.every(y=>y>=L&&y<=U)&&gap(c)>gap(ys))ys=c;};
   for(const T of [L,U-h,...fs.flatMap(f=>[f+SEP,f+8,f-SEP-h,f-8-h])])pick(list.map((_,i)=>T+i*q));
   for(const f of gap(ys)<8?fs:[]){const s=list.filter(i=>i.peer<f).length,u=Math.min(SEP,f-L-(s-1)*q),l=Math.min(SEP,U-f-(n-s-1)*q);
    if(s%n&&Math.min(u,l)>=q/2)pick(list.map((_,i)=>i<s?f-u-(s-1-i)*q:f+l+(i-s)*q));}
  }
  // A staggered attempt (searchRoutes) moves the ports of a side no fixed path docks on by STAGGER: down one column
  // on, up the next, cycling every three columns of 330, so neighbours on a row never share a port level. They stay
  // within 66 of the centre, inside the face.
  const own=list[0].source?list[0].g.s:list[0].g.t,st=stagger&&!fs.length?STAGGER*[0,1,-1][(Math.round(own.x/330)%3+3)%3]:0;
  list.forEach((item,i)=>{if(item.source)item.g.sy=ys[i]+st;else item.g.ty=ys[i]+st;});
 }
 const portYs=geom.flatMap(g=>[g.sy,g.ty]);
 // Node-derived tracks alone leave no room between columns, so parallel edges are forced to share one.
 // Opening spare channels in every wide gap gives the reuse penalty somewhere to send them.
 const channel=(v:number[],gap:number,count:number)=>{const out:number[]=[];
  for(let i=0;i<v.length;i++){out.push(v[i]);const d=i+1<v.length?v[i+1]-v[i]:0;
   if(d>gap)for(let k=1;k<=count;k++)out.push(v[i]+d*k/(count+1));}
  return out;};
 const xs=channel([...new Set(ps.flatMap(p=>[p.x-138,p.x-116,p.x+116,p.x+138]))].sort((a,b)=>a-b),60,spare);
 const ys=channel([...new Set([...ps.flatMap(p=>[p.y-104,p.y-86,p.y,p.y+164,p.y+182]),...portYs])].sort((a,b)=>a-b),60,spare).filter(y=>!rows.some(r=>Math.abs(y-r)<RAIL_WIDTH/2+RAIL_CLEAR));
 const rects=ps.map(nodeRect);
 const blocked=(x:number,y:number)=>rects.some(r=>x>r.x0&&x<r.x1&&y>r.y0&&y<r.y1);
 const clear=(p:Point,q:Point)=>!rects.some(r=>p.x===q.x?p.x>r.x0&&p.x<r.x1&&Math.max(p.y,q.y)>r.y0&&Math.min(p.y,q.y)<r.y1:p.y>r.y0&&p.y<r.y1&&Math.max(p.x,q.x)>r.x0&&Math.min(p.x,q.x)<r.x1);
 const used=new Map<string,number>(),visits=new Map<number,number>();const output=new Map<string,string>();
 // Where earlier routes run and where they turn, by edge. Two connections that share no component
 // must never meet at a bend or run along the same track: either reads as a junction that does
 // not exist. A plain perpendicular crossing stays legal, because it reads as a crossing.
 const through=new Map<number|string,Set<string>>(),turns=new Map<number|string,Set<string>>(),tracks=new Map<number|string,Set<string>>();
 const ends=new Map<string,string[]>(a.edges.map(e=>[e.id,[e.source,e.target]]));for(const o of occupied)ends.set(o.id,o.ends);
 const key=(i:number,j:number)=>i<j?`${i}:${j}`:`${j}:${i}`;
 // Obstacles never move within one attempt, so test each grid point and track once.
 const blockCache=new Map<number,boolean>(),clearCache=new Map<string,boolean>();
 const blockedAt=(id:number)=>{let v=blockCache.get(id);if(v===undefined){const q=point(id);v=blocked(q.x,q.y);blockCache.set(id,v);}return v;};
 const clearAt=(i:number,j:number)=>{const k=key(i,j);let v=clearCache.get(k);if(v===undefined){v=clear(point(i),point(j));clearCache.set(k,v);}return v;};
 const point=(id:number)=>({x:xs[id%xs.length],y:ys[Math.floor(id/xs.length)]});
 if(occupied.length)occupy(occupied,xs,ys,through,turns,tracks,key);
 const span=(g:typeof geom[number])=>Math.abs(g.t.x-g.s.x)+Math.abs(g.t.y-g.s.y);
 const rank=(g:typeof geom[number])=>{const i=first.indexOf(g.e.id);return i<0?first.length:i;};
 const sequence=order==='source'&&!first.length?geom:[...geom].sort((x,y)=>rank(x)-rank(y)||(order==='span'?span(y)-span(x):0));
 for(const {e,s,t,direction,same,sy,ty} of sequence){
  const start={x:s.x+116*direction,y:sy},end={x:t.x+(same?116:-116)*direction,y:ty};
  const sid=ys.indexOf(start.y)*xs.length+xs.indexOf(start.x),tid=ys.indexOf(end.y)*xs.length+xs.indexOf(end.x);
  const mine=ends.get(e.id)!,stranger=(other:string)=>!ends.get(other)!.some(n=>mine.includes(n));
  const foreign=(map:Map<number|string,Set<string>>,at:number|string)=>{const who=map.get(at);if(who)for(const other of who)if(stranger(other))return true;return false;};
  // Ports leave and arrive horizontally, so a vertical first or last step turns at the port too.
  const search=(strict:boolean)=>{
   const distance=new Map<number,number>([[sid*3,0]]),previous=new Map<number,number>();
   const queue=new Frontier();queue.push({state:sid*3,cost:0,score:0});
   while(queue.size){const cur=queue.pop();if(cur.cost!==distance.get(cur.state))continue;const id=Math.floor(cur.state/3),dir=cur.state%3,p=point(id);
    if(id===tid){if(strict&&dir===2&&foreign(through,tid))continue;return {final:cur.state,previous};}
    const x=id%xs.length,y=Math.floor(id/xs.length);
    for(const [nx,ny,nd] of [[x-1,y,1],[x+1,y,1],[x,y-1,2],[x,y+1,2]]){if(nx<0||ny<0||nx>=xs.length||ny>=ys.length)continue;const next=ny*xs.length+nx,q=point(next);if(blockedAt(next)||!clearAt(id,next))continue;
     const hazards=(((dir||1)!==nd&&foreign(through,id))?1:0)+(foreign(turns,next)?1:0)+(foreign(tracks,key(id,next))?1:0);
     if(strict&&hazards)continue;
     const cost=hazards*4000+cur.cost+Math.abs(q.x-p.x)+Math.abs(q.y-p.y)+(dir&&dir!==nd?34:0)+(used.get(key(id,next))||0)*220+(visits.get(next)||0)*18;const state=next*3+nd;
     if(cost<(distance.get(state)??Infinity)){distance.set(state,cost);previous.set(state,cur.state);queue.push({state,cost,score:cost+Math.abs(q.x-end.x)+Math.abs(q.y-end.y)});}
    }
   }
   return null;
  };
  // A route that cannot keep clear of every stranger still beats losing the connection: fall back
  // to a search that makes each hazard very expensive, so it takes as few as it must, and report
  // the route as compromised so a lint can find the diagram.
  let found=search(true);if(!found){found=search(false);if(found)stats.relaxed.push(e.id);}
  const final=found?found.final:-1,previous=found?found.previous:new Map<number,number>();
  // A pair the grid cannot serve falls back to a Z path. An ugly edge beats losing the diagram.
  let mid:Point[];
  if(final<0){stats.fallbacks.push(e.id);const m=(start.x+end.x)/2;mid=start.y===end.y?[start,end]:[start,{x:m,y:start.y},{x:m,y:end.y},end];}
  else{
   const ids:number[]=[];for(let v:number|undefined=final;v!==undefined;v=previous.get(v))ids.unshift(Math.floor(v/3));
   ids.forEach((id,i)=>{visits.set(id,(visits.get(id)||0)+1);if(i)used.set(key(ids[i-1],id),(used.get(key(ids[i-1],id))||0)+1);});
   const claim=(map:Map<number|string,Set<string>>,at:number|string)=>map.set(at,(map.get(at)||new Set()).add(e.id));
   const axis=(i:number,j:number)=>point(ids[i]).y===point(ids[j]).y?1:2;
   ids.forEach((id,i)=>{claim(through,id);if(i)claim(tracks,key(ids[i-1],id));
    const before=i?axis(i-1,i):1,after=i<ids.length-1?axis(i,i+1):1;if(before!==after)claim(turns,id);});
   mid=ids.map(point);
  }
  const sr=53,tr=53;
  const seen=[{x:s.x+sr*direction,y:sy},...mid,{x:t.x+(same?tr:-tr)*direction,y:ty}].filter((p,i,all)=>!i||p.x!==all[i-1].x||p.y!==all[i-1].y);
  // Drop interior points that sit on a straight run so the path string stays minimal.
  const route=seen.filter((p,i)=>!i||i===seen.length-1||!((seen[i-1].x===p.x&&p.x===seen[i+1].x)||(seen[i-1].y===p.y&&p.y===seen[i+1].y)));
  output.set(e.id,route.map((p,i)=>i?(p.x===route[i-1].x?`V${p.y}`:`H${p.x}`):`M${p.x} ${p.y}`).join(' '));
 }
 return output;
}
/** Marks the grid round each fixed path (routeEdges' `fixed`) as an earlier route's would be: every grid point within
 *  NEAR of its polyline in `through` (no stranger turns there), and, round each of its two ends, the grid points in
 *  `turns` (no stranger steps there) and the tracks that pass within NEAR in `tracks` (no stranger runs past). It
 *  only searches the grid lines inside each chord's box, so it costs little beside the route search. */
function occupy(occupied:readonly Occupied[],xs:number[],ys:number[],through:Map<number|string,Set<string>>,turns:Map<number|string,Set<string>>,tracks:Map<number|string,Set<string>>,key:(i:number,j:number)=>string){
 const claim=(map:Map<number|string,Set<string>>,at:number|string,id:string)=>map.set(at,(map.get(at)||new Set()).add(id));
 // The indices of the grid lines strictly within NEAR of c (or of the span lo..hi).
 const within=(v:number[],lo:number,hi=lo)=>{const out:number[]=[];for(let i=0;i<v.length;i++)if(v[i]>lo-NEAR&&v[i]<hi+NEAR)out.push(i);return out;};
 const gap=(p:Point,a:Point,b:Point)=>{const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/l)):0;return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);};
 for(const o of occupied){
  const s=o.samples;if(!s.length)continue;
  for(let k=1;k<s.length;k++){const a=s[k-1],b=s[k];
   for(const j of within(ys,Math.min(a.y,b.y),Math.max(a.y,b.y)))for(const i of within(xs,Math.min(a.x,b.x),Math.max(a.x,b.x)))
    if(gap({x:xs[i],y:ys[j]},a,b)<NEAR)claim(through,j*xs.length+i,o.id);}
  for(const end of [s[0],s.at(-1)!]){
   // The grid points round the end, and the tracks to the next grid point right or down that pass within NEAR of it.
   for(const j of within(ys,end.y))for(let i=0;i<xs.length;i++){
    if(Math.abs(xs[i]-end.x)<NEAR)claim(turns,j*xs.length+i,o.id);
    if(xs[i]-NEAR<end.x&&xs[i+1]+NEAR>end.x)claim(tracks,key(j*xs.length+i,j*xs.length+i+1),o.id);
   }
   for(const i of within(xs,end.x))for(let j=0;j+1<ys.length;j++)if(ys[j]-NEAR<end.y&&ys[j+1]+NEAR>end.y)claim(tracks,key(j*xs.length+i,(j+1)*xs.length+i),o.id);
  }
 }
}
