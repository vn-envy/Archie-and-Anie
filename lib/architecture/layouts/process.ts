import type {Layout} from '../render.ts';
import type {Engine} from './types.ts';
import {forward,laned,layers,spaced,topGroups,viewSlots} from './shared.ts';

/** The process engine (plan 3.4): the system layout of the graph without its feedback edges and without its groups,
 *  with no cap on its columns, so no two ranks share a column and the steps read left to right in order. Every edge,
 *  feedback included, is then routed as usual, so a return edge runs back on its own channel. `ranks` is the column.
 *  - A side input (shared.ts layers: a component nothing leads to, other than the start) moves to the column before
 *    its first consumer's. A column the moves leave empty (four or more components at rank 0 fill two columns, and
 *    the start may sit in the second) closes up, so the steps never show a gap. The engine never routes: its
 *    placement is a function of the graph alone, so the renderer, the player and parseProject agree on it without a
 *    route search (the 25 Oct verify), and the router makes a moved input's routes clean (routing.ts, staggered ports).
 *  - With groups, or a side input moved, each component keeps its column, and the groups become bands of rows: the
 *    ungrouped components (all of them, without groups) first, then one full-width region per top-level group, in
 *    group order, laid out as a journey's lanes are (shared.ts laned). The system layout's own bands would restart
 *    each group's columns at the left and re-sort them, which breaks the order. A nested group's members sit in its
 *    top-level group's band, and only that band is drawn (kindLint warns of it). */
export const processEngine:Engine=(a,c)=>{
 const back=new Set(a.view?.feedback),system=c.system({...a,edges:a.edges.filter(e=>!back.has(e.id)),boundaries:[]},undefined,{cap:Infinity});
 const at=system.points,column=new Map([...at].map(([id,p])=>[id,p.x/330])),f=forward(a),side=new Set<string>();let moved=0;
 layers(a,f,side);
 // A consumer is never a side input (something leads to it), so each move reads unmoved columns.
 for(const id of side){const k=Math.min(...f.filter(e=>e.source===id).map(e=>column.get(e.target)!))-1;if(k>column.get(id)!){column.set(id,k);moved++;}}
 const cols=[...new Set(column.values())].sort((x,y)=>x-y);for(const [id,k] of column)column.set(id,cols.indexOf(k));
 // Band -1 holds the ungrouped components. Only the bands that hold a component are laid out, so none leaves a gap.
 // A column's components stack in the system layout's own order, whose barycentre sweep keeps edges from crossing.
 const {top,of}=topGroups(a),band=(id:string)=>of.get(id)??-1,used=[...new Set(a.nodes.map(n=>band(n.id)))].sort((x,y)=>x-y);
 const done=(l:Layout)=>({...l,ranks:new Map([...l.points].map(([id,p])=>[id,Math.round(p.x/330)])),slots:viewSlots(a)});
 const lanes=(col:Map<string,number>)=>done(laned(a,used.map(i=>top[i]),new Map(a.nodes.map(n=>[n.id,used.indexOf(band(n.id))])),col,[...a.nodes].sort((x,y)=>at.get(x.id)!.y-at.get(y.id)!.y)));
 const placed=moved||a.boundaries.length?lanes(column):done(system);
 return spaced(placed.points)?placed:{...c.system(a),fallback:'spacing'};
};
