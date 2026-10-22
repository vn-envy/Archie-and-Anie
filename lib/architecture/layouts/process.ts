import type {Engine} from './types.ts';
import {spaced,viewSlots} from './shared.ts';

/** The process engine (plan 3.4): the system layout of the graph without its feedback edges, with no cap on its
 *  columns, so no two ranks share a column and the steps read left to right in order. Every edge, feedback included,
 *  is then routed as usual, so a return edge runs back on its own channel. `ranks` is the column. */
export const processEngine:Engine=(a,c)=>{
 const back=new Set(a.view?.feedback),placed=c.system({...a,edges:a.edges.filter(e=>!back.has(e.id))},undefined,{cap:Infinity});
 if(!spaced(placed.points))return {...c.system(a),fallback:'spacing'};
 return {...placed,ranks:new Map([...placed.points].map(([id,p])=>[id,Math.round(p.x/330)])),slots:viewSlots(a)};
};
