import type {Architecture,Flow} from '../architecture/model.ts';
import {forward,layers,timelineOrder} from '../architecture/layouts/shared.ts';

/** Deterministic tour planning. Authored stories are kept as they are; the planner adds connected
 *  paths until every connection is in a tour, then discloses whatever still is not, so nothing in
 *  the diagram is silently left out of the animation. Same graph in, same tours out.
 *  A diagram with a view (P3 plan 3.6) is toured along it; without one, every tour is today's.
 *  - A cycle's first tour runs once round its loop from loop[0].
 *  - A journey's, timeline's or process's tours walk in the engine's rank order: forward edges first, starts and
 *    branches taken lowest rank first, and only then the feedback edges, which run back against it. A forward edge
 *    into a component whose only ways on are feedback edges waits for that second pass, so a loop back (bill to
 *    law's sign → veto → floor) is toured as one walk, not as two one-step tours. */
export const MAX_TOURS=8,MAX_STEPS=12;
const DISCLOSE=/^Shown only in the full view: /;

/** Each component's rank for touring a kinded view: its place on a timeline's rail, else its forward layer (a journey's
 *  column, and a process's column order). Undefined for a diagram without a view. */
function rankOf(a:Architecture):Map<string,number>|undefined{
 const view=a.view;if(!view)return undefined;
 if(view.kind==='timeline')return new Map(timelineOrder(a).map((id,i)=>[id,i]));
 return layers(a,forward(a));
}
export function completeTours(a:Architecture,opts:{maxTours?:number;maxSteps?:number}={}):Architecture{
 const maxTours=opts.maxTours??MAX_TOURS,maxSteps=opts.maxSteps??MAX_STEPS;
 const byId=new Map(a.edges.map(e=>[e.id,e]));
 const flows:Flow[]=a.flows.filter(f=>f.edgeIds.every(id=>byId.has(id)));
 const covered=new Set(flows.flatMap(f=>f.edgeIds));
 const labelOf=new Map(a.nodes.map(n=>[n.id,n.label]));
 const taken=new Set(flows.map(f=>f.id));
 const add=(found:string[])=>{
  found.forEach(id=>covered.add(id));
  const first=byId.get(found[0])!,last=byId.get(found[found.length-1])!;
  let id=`tour_${flows.length+1}`;for(let i=2;taken.has(id);i++)id=`tour_${flows.length+1}_${i}`;taken.add(id);
  flows.push({id,label:`${labelOf.get(first.source)} → ${labelOf.get(last.target)}`.slice(0,70),
   description:`Connected path: ${found.map(e=>byId.get(e)!.label||'connection').join(' → ')}.`.slice(0,400),edgeIds:found});
 };
 // A cycle: once round the loop, on the edges its engine draws as the ring, unless a story already covers them all.
 const view=a.view,loop=view?.kind==='cycle'?view.loop??[]:[];
 if(loop.length&&flows.length<maxTours){
  const fwd=forward(a),ring=loop.map((from,i)=>fwd.find(e=>e.source===from&&e.target===loop[(i+1)%loop.length])?.id);
  if(ring.every((id):id is string=>!!id)&&ring.some(id=>!covered.has(id)))add(ring);
 }
 // A kinded view's other tours walk in rank order: forward edges first, then everything.
 const rank=rankOf(a),back=new Set(view?.feedback);
 const loopsBack=(id:string)=>{const on=a.edges.filter(e=>e.source===id);return on.length>0&&on.every(e=>back.has(e.id));};
 for(const edges of rank?[a.edges.filter(e=>!back.has(e.id)&&!loopsBack(e.target)),a.edges]:[a.edges])plan(edges);
 function plan(edges:typeof a.edges){
  const out=new Map<string,typeof a.edges>();for(const n of a.nodes)out.set(n.id,[]);
  const ordered=rank?[...edges].sort((x,y)=>(rank.get(x.target)??0)-(rank.get(y.target)??0)):edges;
  for(const e of ordered)out.get(e.source)?.push(e);
  const indegree=new Map(a.nodes.map(n=>[n.id,0]));for(const e of edges)indegree.set(e.target,(indegree.get(e.target)||0)+1);
  const open=()=>edges.some(e=>!covered.has(e.id));
  while(flows.length<maxTours&&open()){
   // Longest walk by newly covered connections; ties prefer walks from an entry point, then fewer
   // steps, then document order. Covered connections may bridge, but never twice in one tour.
   let best:{path:string[];gain:number;entry:boolean}|null=null;let budget=20000;
   const better=(path:string[],gain:number,entry:boolean)=>!best||gain>best.gain||(gain===best.gain&&(entry&&!best.entry||(entry===best.entry&&path.length<best.path.length)));
   const walk=(node:string,path:string[],gain:number,entry:boolean)=>{
    if(--budget<0)return;
    if(gain&&path.length&&!covered.has(path[path.length-1])&&better(path,gain,entry))best={path:[...path],gain,entry};
    if(path.length>=maxSteps)return;
    for(const e of out.get(node)||[]){if(path.includes(e.id))continue;path.push(e.id);walk(e.target,path,gain+(covered.has(e.id)?0:1),entry);path.pop();}
   };
   const byRank=(ids:string[])=>rank?[...ids].sort((x,y)=>(rank.get(x)??0)-(rank.get(y)??0)):ids;
   const starts=byRank([...new Set(ordered.filter(e=>!covered.has(e.id)).map(e=>e.source))]);
   const entries=byRank(a.nodes.map(n=>n.id).filter(id=>indegree.get(id)===0&&(out.get(id)||[]).length));
   for(const s of [...entries,...starts])walk(s,[],0,indegree.get(s)===0);
   if(!best)break;
   const found:string[]=(best as {path:string[]}).path;
   // Trim leading bridges so a tour starts where it has something new to show.
   while(found.length>1&&covered.has(found[0]))found.shift();
   add(found);
 }
 }
 const missing=a.edges.filter(e=>!covered.has(e.id));
 const notes=a.notes.filter(n=>!DISCLOSE.test(n));
 if(missing.length)notes.push(`Shown only in the full view: ${missing.map(e=>`${labelOf.get(e.source)} → ${labelOf.get(e.target)}`).join('; ')}.`.slice(0,500));
 return {...a,flows,notes};
}
