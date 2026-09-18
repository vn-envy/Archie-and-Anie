import type {Architecture} from './model';
type Point={x:number;y:number};
/** Orthogonal visibility grid. Component/label rectangles are hard obstacles;
 * previously occupied tracks and crossings carry a cost so routes spread out. */
export function routeEdges(a:Architecture,points:Map<string,Point>,stats?:{fallbacks:string[]}){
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
 const xs=channel([...new Set(ps.flatMap(p=>[p.x-138,p.x-116,p.x+116,p.x+138]))].sort((a,b)=>a-b),60,2);
 const ys=channel([...new Set([...ps.flatMap(p=>[p.y-104,p.y-86,p.y,p.y+164,p.y+182]),...portYs])].sort((a,b)=>a-b),60,2);
 const blocked=(x:number,y:number)=>ps.some(p=>x>p.x-96&&x<p.x+96&&y>p.y-76&&y<p.y+148);
 const clear=(p:Point,q:Point)=>!ps.some(n=>p.x===q.x?p.x>n.x-96&&p.x<n.x+96&&Math.max(p.y,q.y)>n.y-76&&Math.min(p.y,q.y)<n.y+148:p.y>n.y-76&&p.y<n.y+148&&Math.max(p.x,q.x)>n.x-96&&Math.min(p.x,q.x)<n.x+96);
 const used=new Map<string,number>(),visits=new Map<number,number>();const output=new Map<string,string>();
 const key=(i:number,j:number)=>i<j?`${i}:${j}`:`${j}:${i}`;
 const point=(id:number)=>({x:xs[id%xs.length],y:ys[Math.floor(id/xs.length)]});
 for(const {e,s,t,direction,same,sy,ty} of geom){
  const start={x:s.x+116*direction,y:sy},end={x:t.x+(same?116:-116)*direction,y:ty};
  const sid=ys.indexOf(start.y)*xs.length+xs.indexOf(start.x),tid=ys.indexOf(end.y)*xs.length+xs.indexOf(end.x);
  const distance=new Map<number,number>([[sid*3,0]]),previous=new Map<number,number>();
  const queue=[{state:sid*3,cost:0,score:0}];let final=-1;
  while(queue.length){queue.sort((a,b)=>b.score-a.score);const cur=queue.pop()!;if(cur.cost!==distance.get(cur.state))continue;const id=Math.floor(cur.state/3),dir=cur.state%3,p=point(id);if(id===tid){final=cur.state;break;}
   const x=id%xs.length,y=Math.floor(id/xs.length);
   for(const [nx,ny,nd] of [[x-1,y,1],[x+1,y,1],[x,y-1,2],[x,y+1,2]]){if(nx<0||ny<0||nx>=xs.length||ny>=ys.length)continue;const next=ny*xs.length+nx,q=point(next);if(blocked(q.x,q.y)||!clear(p,q))continue;
    const cost=cur.cost+Math.abs(q.x-p.x)+Math.abs(q.y-p.y)+(dir&&dir!==nd?34:0)+(used.get(key(id,next))||0)*220+(visits.get(next)||0)*18;const state=next*3+nd;
    if(cost<(distance.get(state)??Infinity)){distance.set(state,cost);previous.set(state,cur.state);queue.push({state,cost,score:cost+Math.abs(q.x-end.x)+Math.abs(q.y-end.y)});}
   }
  }
  // A pair the grid cannot serve falls back to a Z path. An ugly edge beats losing the diagram.
  let mid:Point[];
  if(final<0){stats?.fallbacks.push(e.id);const m=(start.x+end.x)/2;mid=start.y===end.y?[start,end]:[start,{x:m,y:start.y},{x:m,y:end.y},end];}
  else{
   const ids:number[]=[];for(let v:number|undefined=final;v!==undefined;v=previous.get(v))ids.unshift(Math.floor(v/3));
   ids.forEach((id,i)=>{visits.set(id,(visits.get(id)||0)+1);if(i)used.set(key(ids[i-1],id),(used.get(key(ids[i-1],id))||0)+1);});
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
