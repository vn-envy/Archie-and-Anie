import type {Architecture,Edge} from '../model.ts';
import type {Layout} from '../render.ts';
import type {Point} from './types.ts';

/** What the four engines (and the kind-aware tours) share: the graph they rank, its layers, the spacing rule and the
 *  canvas frame. Pure, and linear or quadratic in the graph's size, with no iteration that could run unbounded. */

/** The edges a kinded view ranks by: every edge but the view's feedback edges, between two components it holds. */
export function forward(a:Architecture,feedback:readonly string[]=a.view?.feedback??[]):Edge[]{
 const back=new Set(feedback),ids=new Set(a.nodes.map(n=>n.id));
 return a.edges.filter(e=>!back.has(e.id)&&ids.has(e.source)&&ids.has(e.target));
}
/** Each component's longest-path layer over acyclic edges (Kahn's order). A component on a cycle, which the
 *  preconditions keep away from the engines that call this, keeps the layer it had reached instead of looping.
 *  The start is the component nothing leads to with the longest forward chain (the first such in concept order on a
 *  tie). Every other component nothing leads to is a side input (the integrator's 23 Oct call 3): it takes the layer
 *  before its first consumer's, so it sorts after the steps that lead there, not at the start, and joins `moved`.
 *  That consumer is at layer 1 or more, so the result is never below 0. The process engine moves `moved` the same way
 *  among its columns, and timelineOrder sorts each after the other events of its layer. */
export function layers(a:Architecture,edges:readonly Edge[],moved=new Set<string>()):Map<string,number>{
 const layer=new Map(a.nodes.map(n=>[n.id,0])),indegree=new Map(layer),chain=new Map(layer),out=new Map(a.nodes.map(n=>[n.id,[] as Edge[]]));
 for(const e of edges){indegree.set(e.target,indegree.get(e.target)!+1);out.get(e.source)!.push(e);}
 const todo=a.nodes.filter(n=>!indegree.get(n.id)).map(n=>n.id),starts=todo.slice();
 for(let i=0;i<todo.length;i++)for(const e of out.get(todo[i])!){
  layer.set(e.target,Math.max(layer.get(e.target)!,layer.get(todo[i])!+1));
  if(indegree.set(e.target,indegree.get(e.target)!-1).get(e.target)===0)todo.push(e.target);
 }
 // Each component's longest forward chain, effects before causes.
 for(const id of todo.reverse())for(const e of out.get(id)!)chain.set(id,Math.max(chain.get(id)!,chain.get(e.target)!+1));
 const start=starts.reduce((s,id)=>chain.get(id)!>chain.get(s)!?id:s,starts[0]);
 for(const id of starts){const to=out.get(id)!.map(e=>layer.get(e.target)!);if(id!==start&&to.length){layer.set(id,Math.min(...to)-1);moved.add(id);}}
 return layer;
}
/** parseProject's spacing rule (lib/studio/project.ts): no two components within 220 across and 270 down. */
export const spaced=(points:ReadonlyMap<string,Point>,also:readonly Point[]=[])=>{
 const ps=[...points.values(),...also];
 for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++)if(Math.abs(ps[i].x-ps[j].x)<220&&Math.abs(ps[i].y-ps[j].y)<270)return false;
 return true;
};
export type Extent={x0:number;y0:number;x1:number;y1:number};
/** The canvas of a layout, with the system layout's margins round its components and regions (render.ts), widened to
 *  hold every scaffold extent with the same 30-unit margin as a region. */
export function frame(points:Map<string,Point>,boxes:Layout['boxes'],extents:readonly Extent[]=[]):Layout{
 const ps=[...points.values()];
 let minX=Math.min(...ps.map(p=>p.x))-170,minY=Math.min(...ps.map(p=>p.y))-220,maxX=Math.max(...ps.map(p=>p.x))+170,maxY=Math.max(...ps.map(p=>p.y))+210;
 for(const b of [...boxes.map(b=>({x0:b.x,y0:b.y,x1:b.x+b.w,y1:b.y+b.h})),...extents]){minX=Math.min(minX,b.x0-30);minY=Math.min(minY,b.y0-30);maxX=Math.max(maxX,b.x1+30);maxY=Math.max(maxY,b.y1+30);}
 return {points,boxes,width:maxX-minX,height:maxY-minY,minX,minY};
}
/** The top-level groups, and each component's index among them: a nested group's components are its top-level
 *  group's. A component in no group has none. */
export function topGroups(a:Architecture){
 const top=a.boundaries.filter(b=>!b.parent),of=new Map<string,number>();
 top.forEach((b,i)=>{for(const g of [b,...a.boundaries.filter(k=>k.parent===b.id)])for(const id of g.nodeIds)of.set(id,i);});
 return {top,of};
}
/** Components in lanes, top to bottom (a journey's lanes, a grouped process's bands), each at x = column·330. Those of
 *  one lane that share a column stack 350 apart, in `order` (concept order unless given). A lane is 390 + 350·(stack − 1) tall, and lanes are
 *  pitched at that height plus 30. A lane with a group is drawn as one full-width region by the existing region
 *  renderer, so lane membership is exact. Linear in the graph's size. */
export function laned(a:Architecture,lanes:readonly ({id:string;label:string}|undefined)[],laneOf:ReadonlyMap<string,number>,column:ReadonlyMap<string,number>,order=a.nodes):Layout{
 const last=Math.max(0,...column.values()),points=new Map<string,Point>(),boxes:Layout['boxes']=[];
 let y=0;
 lanes.forEach((b,i)=>{
  const stack=new Map<number,number>();
  for(const n of order){
   if(laneOf.get(n.id)!==i)continue;
   const l=column.get(n.id)!,k=stack.get(l)??0;stack.set(l,k+1);
   // The system layout's region margins: its first row sits 202 below the region's top edge (render.ts).
   points.set(n.id,{x:l*330,y:y+202+350*k});
  }
  const h=390+350*(Math.max(1,...stack.values())-1);
  if(b)boxes.push({id:b.id,label:b.label,depth:0,x:-221,y,w:last*330+442,h});
  y+=h+30;
 });
 return frame(points,boxes);
}
/** The view's own slot captions, by component. */
export const viewSlots=(a:Architecture)=>new Map(Object.entries(a.view?.slots??{}));
/** A timeline's events in order (plan 3.4): `view.order`, then the forward layer, then concept order, with a side
 *  input (layers) after the other events of its layer. An event takes the largest of its own order= key (0 without
 *  one) and the keys of the events that lead to it, so it never sorts before its own cause, even when its order= key
 *  is the smaller: chronology along the rail holds for every view viewProblem accepts. The timeline engine lays them
 *  out in this order, and the tours walk it. */
export function timelineOrder(a:Architecture):string[]{
 const edges=forward(a),moved=new Set<string>(),layer=layers(a,edges,moved),index=new Map(a.nodes.map((n,i)=>[n.id,i]));
 const own=a.view?.order??{},key=new Map<string,number>(),into=new Map<string,string[]>(a.nodes.map(n=>[n.id,[]]));
 for(const e of edges)into.get(e.target)!.push(e.source);
 // Layer order is a topological order of the forward graph, so every cause has its key before its effects.
 const byLayer=[...a.nodes].sort((x,y)=>layer.get(x.id)!-layer.get(y.id)!||index.get(x.id)!-index.get(y.id)!);
 for(const n of byLayer)key.set(n.id,Math.max(Object.hasOwn(own,n.id)?own[n.id]:0,...into.get(n.id)!.map(s=>key.get(s)!)));
 return a.nodes.map(n=>n.id).sort((x,y)=>key.get(x)!-key.get(y)!||layer.get(x)!-layer.get(y)!||+moved.has(x)-+moved.has(y)||index.get(x)!-index.get(y)!);
}
