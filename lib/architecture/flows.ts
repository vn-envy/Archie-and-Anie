import type {Architecture} from './model';
/** Split discontinuous model-authored tours; never invent edges or reverse their meaning. */
export function continuousFlows(a:Architecture):Architecture {
 const byId=new Map(a.edges.map(e=>[e.id,e]));let changed=false;
 const candidates=a.flows.flatMap(flow=>{
  const paths:string[][]=[];let path:string[]=[];
  for(const id of flow.edgeIds){const edge=byId.get(id);if(!edge)continue;
   if(path.length&&byId.get(path[path.length-1])!.target!==edge.source){paths.push(path);
    // Reuse an already documented prefix when a branch returns to an earlier node.
    // This preserves a complete journey without inventing a connecting relationship.
    const prefixes=paths.flatMap(p=>p.flatMap((eid,i)=>byId.get(eid)!.target===edge.source?[p.slice(0,i+1)]:[])).filter(p=>!p.includes(id)&&p.length<12);
    path=prefixes.sort((a,b)=>b.length-a.length)[0]||[];}
   path.push(id);
  }
  if(path.length)paths.push(path);
  if(paths.length<=1)return paths.length?[flow]:[];
  changed=true;
  return paths.map((edgeIds,i)=>{const first=byId.get(edgeIds[0])!,last=byId.get(edgeIds.at(-1)!)!;const start=a.nodes.find(n=>n.id===first.source)!.label,end=a.nodes.find(n=>n.id===last.target)!.label;return {...flow,id:`${flow.id.slice(0,30)}_part${i+1}`,label:`${start} → ${end}`.slice(0,70),description:`Connected path: ${edgeIds.map(id=>byId.get(id)!.label).join(' → ')}.`.slice(0,400),edgeIds};});
 });
 if(!changed)return a;
 // Keep the most informative connected tours. The full graph retains every relationship.
 const flows=candidates.map((flow,i)=>({flow,i})).sort((a,b)=>b.flow.edgeIds.length-a.flow.edgeIds.length||a.i-b.i).slice(0,4).map(x=>x.flow);
 const note='Branching tours were split into connected paths. All relationships remain in the full-system view.';
 return {...a,flows,notes:[...a.notes.filter(n=>n!==note),note].slice(-6)};
}
