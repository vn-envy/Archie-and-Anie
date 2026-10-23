import type {Engine} from './types.ts';
import {forward,laned,spaced,topGroups,viewSlots} from './shared.ts';

/** The process engine (plan 3.4): the system layout of the graph without its feedback edges and without its groups,
 *  with no cap on its columns, so no two ranks share a column and the steps read left to right in order. Every edge,
 *  feedback included, is then routed as usual, so a return edge runs back on its own channel. `ranks` is the column.
 *  - A layer-0 side input (shared.ts layers: a component nothing leads to, other than the first) moves to the column
 *    before its first consumer's.
 *  - With groups, or a side input moved, each component keeps its column, and the groups become bands of rows: the
 *    ungrouped components (all of them, without groups)
 *    first, then one full-width region per top-level group, in group order, laid out as a journey's lanes are
 *    (shared.ts laned). The system layout's own bands would restart each group's columns at the left and re-sort them,
 *    which breaks the order. A nested group's members sit in its top-level group's band, and only that band is drawn
 *    (kindLint warns of it). */
export const processEngine:Engine=(a,c)=>{
 const back=new Set(a.view?.feedback);
 let placed=c.system({...a,edges:a.edges.filter(e=>!back.has(e.id)),boundaries:[]},undefined,{cap:Infinity});
 const at=placed.points,column=new Map([...at].map(([id,p])=>[id,p.x/330]));let moved=0;
 const f=forward(a),led=new Set(f.map(e=>e.target));
 for(const {id} of a.nodes.filter(n=>!led.has(n.id)).slice(1)){const k=Math.min(...f.filter(e=>e.source===id).map(e=>column.get(e.target)!))-1;if(k>column.get(id)!&&k<1/0){column.set(id,k);moved++;}}
 if(a.boundaries.length||moved){
  // Band -1 holds the ungrouped components. Only the bands that hold a component are laid out, so none leaves a gap.
  const {top,of}=topGroups(a),band=(id:string)=>of.get(id)??-1,used=[...new Set(a.nodes.map(n=>band(n.id)))].sort((x,y)=>x-y);
  // A column's components stack in the system layout's own order, whose barycentre sweep keeps edges from crossing.
  placed=laned(a,used.map(i=>top[i]),new Map(a.nodes.map(n=>[n.id,used.indexOf(band(n.id))])),column,[...a.nodes].sort((x,y)=>at.get(x.id)!.y-at.get(y.id)!.y));
 }
 if(!spaced(placed.points))return {...c.system(a),fallback:'spacing'};
 return {...placed,ranks:new Map([...placed.points].map(([id,p])=>[id,Math.round(p.x/330)])),slots:viewSlots(a)};
};
