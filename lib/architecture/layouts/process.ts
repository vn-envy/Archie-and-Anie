import type {Engine} from './types.ts';
import {laned,spaced,viewSlots} from './shared.ts';

/** The process engine (plan 3.4): the system layout of the graph without its feedback edges and without its groups,
 *  with no cap on its columns, so no two ranks share a column and the steps read left to right in order. Every edge,
 *  feedback included, is then routed as usual, so a return edge runs back on its own channel. `ranks` is the column.
 *  - With groups, each component keeps that column, and the groups become bands of rows: the ungrouped components
 *    first, then one full-width region per top-level group, in group order, laid out as a journey's lanes are
 *    (shared.ts laned). The system layout's own bands would restart each group's columns at the left and re-sort them,
 *    which breaks the order. A nested group's members sit in its top-level group's band, and only that band is drawn. */
export const processEngine:Engine=(a,c)=>{
 const back=new Set(a.view?.feedback);
 let placed=c.system({...a,edges:a.edges.filter(e=>!back.has(e.id)),boundaries:[]},undefined,{cap:Infinity});
 if(a.boundaries.length){
  const top=a.boundaries.filter(b=>!b.parent),band=new Map<string,number>(),laneOf=new Map<string,number>();
  top.forEach((b,i)=>{for(const g of [b,...a.boundaries.filter(k=>k.parent===b.id)])for(const id of g.nodeIds)band.set(id,i+1);});
  // Only the bands that hold a component, so no empty band leaves a gap.
  const used=[...new Set(a.nodes.map(n=>band.get(n.id)??0))].sort((x,y)=>x-y);
  for(const n of a.nodes)laneOf.set(n.id,used.indexOf(band.get(n.id)??0));
  // A column's components stack in the system layout's own order, whose barycentre sweep keeps edges from crossing.
  const at=placed.points;
  placed=laned(a,used.map(i=>top[i-1]),laneOf,new Map([...at].map(([id,p])=>[id,p.x/330])),[...a.nodes].sort((x,y)=>at.get(x.id)!.y-at.get(y.id)!.y));
 }
 if(!spaced(placed.points))return {...c.system(a),fallback:'spacing'};
 return {...placed,ranks:new Map([...placed.points].map(([id,p])=>[id,Math.round(p.x/330)])),slots:viewSlots(a)};
};
