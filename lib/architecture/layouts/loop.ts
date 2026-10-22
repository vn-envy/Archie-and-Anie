import type {Architecture} from '../model.ts';
import {MAX_RING} from './validate.ts';
import {forward} from './shared.ts';

/** Loop inference for cycle views (plan 3.2, 3.6): the ring a `kind cycle` without a `loop` statement is drawn round.
 *  compileIr's planView, "Show as: Cycle" and the deletion repair of D20 all call it. */
export type LoopBounds={maxNodes:number;maxEdges:number;maxSteps:number};
export const LOOP_BOUNDS:LoopBounds={maxNodes:20,maxEdges:40,maxSteps:20000};
/** The ring, or null with the bound that stopped the search (null when the search finished and found no ring). */
export type LoopResult={loop:string[];bound?:undefined}|{loop:null;bound:'nodes'|'edges'|'steps'|null};

/** The longest simple directed cycle of 3 to MAX_RING components over the non-feedback edges.
 *  - It stops, with no ring, at the first bound it meets: more than maxNodes components, more than maxEdges
 *    non-feedback edges, or maxSteps edge visits.
 *  - Ties go to the cycle whose edge indices (in the diagram's edge order, ascending) are lexicographically smallest,
 *    so the water cycle's two five-step rings resolve to the river, not the groundwater.
 *  - The ring starts at its member with the lowest component index; parallel edges count once, by their first index.
 *  Each cycle is found once, from its lowest-index member, by a depth-first walk over higher-index members only. */
export function inferLoop(a:Architecture,o:LoopBounds=LOOP_BOUNDS,feedback?:readonly string[]):LoopResult{
 if(a.nodes.length>o.maxNodes)return {loop:null,bound:'nodes'};
 const edges=forward(a,feedback);
 if(edges.length>o.maxEdges)return {loop:null,bound:'edges'};
 const index=new Map(a.nodes.map((n,i)=>[n.id,i])),order=new Map(edges.map((e,i)=>[e,i]));
 // out[i]: [target index, first edge index] in edge order, self-loops and repeats dropped.
 const out=a.nodes.map(()=>[] as [number,number][]);
 for(const e of edges){const s=index.get(e.source)!,t=index.get(e.target)!;if(s!==t&&!out[s].some(([x])=>x===t))out[s].push([t,order.get(e)!]);}
 let best:{nodes:number[];key:number[]}|null=null,steps=0;
 const path:number[]=[],via:number[]=[],on=new Set<number>();
 const before=(x:number[],y:number[])=>{for(let i=0;i<x.length;i++)if(x[i]!==y[i])return x[i]<y[i];return false;};
 const better=(key:number[])=>!best||path.length>best.nodes.length||(path.length===best.nodes.length&&before(key,best.key));
 const walk=(start:number,at:number):boolean=>{
  for(const [next,edge] of out[at]){
   if(++steps>o.maxSteps)return false;
   if(next===start){if(path.length>=3){const key=[...via,edge].sort((x,y)=>x-y);if(better(key))best={nodes:[...path],key};}continue;}
   if(next<start||on.has(next)||path.length>=MAX_RING)continue;
   path.push(next);via.push(edge);on.add(next);
   const ok=walk(start,next);
   path.pop();via.pop();on.delete(next);
   if(!ok)return false;
  }
  return true;
 };
 for(let s=0;s<a.nodes.length;s++){path.push(s);on.add(s);const ok=walk(s,s);path.pop();on.delete(s);if(!ok)return {loop:null,bound:'steps'};}
 return best?{loop:(best as {nodes:number[]}).nodes.map(i=>a.nodes[i].id)}:{loop:null,bound:null};
}
