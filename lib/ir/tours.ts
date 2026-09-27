import type {Architecture,Flow} from '../architecture/model.ts';

/** Deterministic tour planning. Authored stories are kept as they are; the planner adds connected
 *  paths until every connection is in a tour, then discloses whatever still is not, so nothing in
 *  the diagram is silently left out of the animation. Same graph in, same tours out. */
export const MAX_TOURS=8,MAX_STEPS=12;
const DISCLOSE=/^Shown only in the full view: /;

export function completeTours(a:Architecture,opts:{maxTours?:number;maxSteps?:number}={}):Architecture{
 const maxTours=opts.maxTours??MAX_TOURS,maxSteps=opts.maxSteps??MAX_STEPS;
 const byId=new Map(a.edges.map(e=>[e.id,e]));
 const flows:Flow[]=a.flows.filter(f=>f.edgeIds.every(id=>byId.has(id)));
 const covered=new Set(flows.flatMap(f=>f.edgeIds));
 const out=new Map<string,typeof a.edges>();for(const n of a.nodes)out.set(n.id,[]);
 for(const e of a.edges)out.get(e.source)?.push(e);
 const indegree=new Map(a.nodes.map(n=>[n.id,0]));for(const e of a.edges)indegree.set(e.target,(indegree.get(e.target)||0)+1);
 const labelOf=new Map(a.nodes.map(n=>[n.id,n.label]));
 const taken=new Set(flows.map(f=>f.id));
 while(flows.length<maxTours&&covered.size<a.edges.length){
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
  const starts=[...new Set(a.edges.filter(e=>!covered.has(e.id)).map(e=>e.source))];
  const entries=a.nodes.map(n=>n.id).filter(id=>indegree.get(id)===0&&(out.get(id)||[]).length);
  for(const s of [...entries,...starts])walk(s,[],0,indegree.get(s)===0);
  if(!best)break;
  const found:string[]=(best as {path:string[]}).path;
  // Trim leading bridges so a tour starts where it has something new to show.
  while(found.length>1&&covered.has(found[0]))found.shift();
  found.forEach(id=>covered.add(id));
  const first=byId.get(found[0])!,last=byId.get(found[found.length-1])!;
  let id=`tour_${flows.length+1}`;for(let i=2;taken.has(id);i++)id=`tour_${flows.length+1}_${i}`;taken.add(id);
  flows.push({id,label:`${labelOf.get(first.source)} → ${labelOf.get(last.target)}`.slice(0,70),
   description:`Connected path: ${found.map(e=>byId.get(e)!.label||'connection').join(' → ')}.`.slice(0,400),edgeIds:found});
 }
 const missing=a.edges.filter(e=>!covered.has(e.id));
 const notes=a.notes.filter(n=>!DISCLOSE.test(n));
 if(missing.length)notes.push(`Shown only in the full view: ${missing.map(e=>`${labelOf.get(e.source)} → ${labelOf.get(e.target)}`).join('; ')}.`.slice(0,500));
 return {...a,flows,notes};
}
