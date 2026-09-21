import type {Architecture} from '../architecture/model';
/** Explicit view selection only: the source graph remains intact. */
export function scopeFlow(a:Architecture,flowId:string):Architecture {
 const flow=a.flows.find(f=>f.id===flowId)||a.flows[0];if(!flow)return a;
 const edges=a.edges.filter(e=>flow.edgeIds.includes(e.id));const ids=new Set(edges.flatMap(e=>[e.source,e.target]));
 let boundaries=a.boundaries.map(b=>({...b,nodeIds:b.nodeIds.filter(id=>ids.has(id))}));
 for(let i=0;i<3;i++)boundaries=boundaries.filter(b=>b.nodeIds.length||boundaries.some(c=>c.parent===b.id));
 return {...a,nodes:a.nodes.filter(n=>ids.has(n.id)),edges,boundaries,flows:[flow]};
}
