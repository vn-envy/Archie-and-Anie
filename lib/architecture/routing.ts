import type {Architecture} from './model';
import type {FixedPath} from './layouts/types.ts';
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
export type RouteOptions={fixed?:ReadonlyMap<string,FixedPath>};
/** The obstacle rectangle of a component centred at p: its icon and caption, which no route may enter except at its
 *  own ports (the bounds routeOnGrid tests, open on every side). diagram-lint's port and foreign-node counts use it. */
export const nodeRect=(p:Point)=>({x0:p.x-96,x1:p.x+96,y0:p.y-76,y1:p.y+148});
/** How close to a fixed path a stranger may not turn: the lint's clearance (two 1.6-unit strokes and 1 unit), plus a
 *  margin for the chords between samples. */
const NEAR=6;
type Occupied={id:string;ends:[string,string];samples:Point[]};
export function routeEdges(a:Architecture,points:Map<string,Point>,stats?:RouteStats,plan:[number,'source'|'span'][]=[[2,'source'],[4,'source'],[2,'span'],[4,'span'],[6,'span']],opts:RouteOptions={}):Map<string,string>{
 // With no fixed path, the search and its result are today's.
 const fixed=opts.fixed;
 if(fixed?.size){
  const occupied:Occupied[]=a.edges.flatMap(e=>{const f=fixed.get(e.id);return f?[{id:e.id,ends:[e.source,e.target] as [string,string],samples:f.samples}]:[];});
  const routes=searchRoutes({...a,edges:a.edges.filter(e=>!fixed.has(e.id))},points,stats,plan,occupied);
  return new Map(a.edges.map(e=>[e.id,fixed.get(e.id)?.d??routes.get(e.id)!]));
 }
 return searchRoutes(a,points,stats,plan,[]);
}
function searchRoutes(a:Architecture,points:Map<string,Point>,stats:RouteStats|undefined,plan:[number,'source'|'span'][],occupied:readonly Occupied[]):Map<string,string>{
 // Try the original grid first so diagrams that already route cleanly keep identical paths. Only
 // when a connection cannot keep clear of unrelated routes, open more spare channels between
 // columns and rows and keep whichever attempt leaves the fewest compromised connections.
 let best:{routes:Map<string,string>;stats:Required<RouteStats>}|null=null;
 const score=(x:Required<RouteStats>)=>x.fallbacks.length+x.relaxed.length;
 const attempt=(spare:number,order:'source'|'span',first:string[]=[])=>{
  const tried={fallbacks:[] as string[],relaxed:[] as string[]},routes=routeOnGrid(a,points,tried,spare,order,first,occupied);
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
 stats?.fallbacks.push(...best!.stats.fallbacks);stats?.relaxed?.push(...best!.stats.relaxed);
 return best!.routes;
}
function routeOnGrid(a:Architecture,points:Map<string,Point>,stats:Required<RouteStats>,spare:number,order:'source'|'span'='source',first:string[]=[],occupied:readonly Occupied[]=[]){
 const ps=[...points.values()];
 // Sides are decided before the grid exists so each port can claim its own track.
 const geom=a.edges.map(e=>{const s=points.get(e.source)!,t=points.get(e.target)!;const direction=t.x>=s.x?1:-1;const same=s.x===t.x;
  return {e,s,t,direction,same,sourceSide:direction,targetSide:same?direction:-direction,sy:s.y,ty:t.y};});
 // Incoming and outgoing edges on one side of a node share a slot pool, so nothing docks twice on a pixel.
 const pools=new Map<string,{g:typeof geom[number];source:boolean;peer:number}[]>();
 for(const g of geom){
  const add=(k:string,source:boolean,peer:number)=>{const list=pools.get(k)||[];list.push({g,source,peer});pools.set(k,list);};
  add(`${g.e.source}:${g.sourceSide}`,true,g.t.y);add(`${g.e.target}:${g.targetSide}`,false,g.s.y);
 }
 for(const list of pools.values()){
  list.sort((a,b)=>a.peer-b.peer);const n=list.length,pitch=n<2?0:Math.min(36,108/(n-1));
  list.forEach((item,i)=>{const offset=(i-(n-1)/2)*pitch;if(item.source)item.g.sy=item.g.s.y+offset;else item.g.ty=item.g.t.y+offset;});
 }
 const portYs=geom.flatMap(g=>[g.sy,g.ty]);
 // Node-derived tracks alone leave no room between columns, so parallel edges are forced to share one.
 // Opening spare channels in every wide gap gives the reuse penalty somewhere to send them.
 const channel=(v:number[],gap:number,count:number)=>{const out:number[]=[];
  for(let i=0;i<v.length;i++){out.push(v[i]);const d=i+1<v.length?v[i+1]-v[i]:0;
   if(d>gap)for(let k=1;k<=count;k++)out.push(v[i]+d*k/(count+1));}
  return out;};
 const xs=channel([...new Set(ps.flatMap(p=>[p.x-138,p.x-116,p.x+116,p.x+138]))].sort((a,b)=>a-b),60,spare);
 const ys=channel([...new Set([...ps.flatMap(p=>[p.y-104,p.y-86,p.y,p.y+164,p.y+182]),...portYs])].sort((a,b)=>a-b),60,spare);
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
  for(const end of [s[0],s[s.length-1]]){
   // The grid points round the end, and the tracks to the next grid point right or down that pass within NEAR of it.
   for(const j of within(ys,end.y))for(let i=0;i<xs.length;i++){
    if(Math.abs(xs[i]-end.x)<NEAR)claim(turns,j*xs.length+i,o.id);
    if(xs[i]-NEAR<end.x&&xs[i+1]+NEAR>end.x)claim(tracks,key(j*xs.length+i,j*xs.length+i+1),o.id);
   }
   for(const i of within(xs,end.x))for(let j=0;j+1<ys.length;j++)if(ys[j]-NEAR<end.y&&ys[j+1]+NEAR>end.y)claim(tracks,key(j*xs.length+i,(j+1)*xs.length+i),o.id);
  }
 }
}
