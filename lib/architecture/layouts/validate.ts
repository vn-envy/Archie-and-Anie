import {VIEW_KINDS,type Architecture,type Edge,type View} from '../model.ts';

/** The preconditions of every kinded view (plan D29, section 3.4), shared by compileIr, "Show as", parseProject and the
 *  layout dispatcher, so an engine never runs on a graph it cannot draw. Pure and linear in the graph's size: the
 *  dispatcher calls it on every layout, and on data no one has validated, so it never throws. */
export const MAX_RING=16,MAX_KINDED_NODES=60;
const NOUN={process:'A process',cycle:'A cycle',journey:'A journey',timeline:'A timeline'} as const;

/** '' when the view fits the graph; otherwise a sentence for the studio. A diagram without a view is always ''. */
export function viewProblem(a:Architecture,view:View|undefined=a.view):string{
 if(!view)return '';
 if(!(VIEW_KINDS as readonly unknown[]).includes(view.kind))return 'Lay the diagram out as a process, cycle, journey or timeline.';
 const noun=NOUN[view.kind],label=(id:string)=>a.nodes.find(n=>n.id===id)?.label||id;
 if(a.nodes.length>MAX_KINDED_NODES)return `${noun} holds up to ${MAX_KINDED_NODES} components; this diagram has ${a.nodes.length}.`;
 const edgeIds=new Set(a.edges.map(e=>e.id)),feedback=new Set(view.feedback??[]);
 if([...feedback].some(id=>!edgeIds.has(id)))return 'A feedback connection is not in the diagram.';
 // Every engine ranks the graph without its feedback edges.
 const forward=a.edges.filter(e=>!feedback.has(e.id));
 if(view.kind==='cycle'){
  const loop=view.loop??[],nodes=new Set(a.nodes.map(n=>n.id));
  if(!loop.length)return 'A cycle needs its ring named in order.';
  if(loop.length<3||loop.length>MAX_RING)return `A cycle's ring holds 3 to ${MAX_RING} steps; this one has ${loop.length}.`;
  if(new Set(loop).size!==loop.length)return 'A step appears twice in the ring.';
  const missing=loop.find(id=>!nodes.has(id));if(missing!==undefined)return `The ring names ${missing}, which is not in the diagram.`;
  for(let i=0;i<loop.length;i++){
   const from=loop[i],to=loop[(i+1)%loop.length];
   if(!forward.some(e=>e.source===from&&e.target===to))return `The ring needs a connection from ${label(from)} to ${label(to)}.`;
  }
 }
 if(view.kind==='journey'){
  // A lane is a top-level group; a component sits in its lane directly or through one child group.
  if(a.boundaries.filter(b=>!b.parent).length<2)return 'A journey needs at least two top-level groups, one per lane.';
  const byId=new Map(a.boundaries.map(b=>[b.id,b])),lanes=new Map<string,number>(),stray=new Set<string>();
  for(const b of a.boundaries){
   const parent=b.parent?byId.get(b.parent):undefined,inLane=!b.parent||!!parent&&!parent.parent;
   for(const id of b.nodeIds){lanes.set(id,(lanes.get(id)??0)+1);if(!inLane)stray.add(id);}
  }
  const loose=a.nodes.find(n=>lanes.get(n.id)!==1||stray.has(n.id));
  if(loose)return `Every component needs one lane: put ${loose.label||loose.id} in exactly one top-level group.`;
 }
 if(view.kind==='journey'||view.kind==='timeline'){
  const looped=onCycle(a,forward);
  if(looped!==undefined)return `${noun} runs one way, but ${label(looped)} leads back to itself.`;
 }
 if(view.kind==='timeline'&&view.wrap!==undefined&&!(Number.isInteger(view.wrap)&&view.wrap>=2&&view.wrap<=8))return 'A timeline turns back after 2 to 8 events.';
 return '';
}

/** A component on a directed cycle of these edges, or undefined when they are acyclic. Kahn's algorithm leaves every
 *  component that is on or after a cycle; walking back through the leftover ones must close a cycle, and the first
 *  component seen twice is on it. */
function onCycle(a:Architecture,edges:Edge[]):string|undefined{
 const ids=new Set(a.nodes.map(n=>n.id)),live=edges.filter(e=>ids.has(e.source)&&ids.has(e.target));
 const indegree=new Map(a.nodes.map(n=>[n.id,0])),out=new Map<string,string[]>();
 for(const e of live){indegree.set(e.target,indegree.get(e.target)!+1);const o=out.get(e.source);if(o)o.push(e.target);else out.set(e.source,[e.target]);}
 const todo=a.nodes.filter(n=>!indegree.get(n.id)).map(n=>n.id);
 while(todo.length)for(const t of out.get(todo.pop()!)??[]){const d=indegree.get(t)!-1;indegree.set(t,d);if(!d)todo.push(t);}
 const left=a.nodes.find(n=>indegree.get(n.id)!>0);if(!left)return undefined;
 const back=new Map<string,string>();for(const e of live)if(indegree.get(e.source)!>0)back.set(e.target,e.source);
 const seen=new Set<string>();let id=left.id;
 while(!seen.has(id)){seen.add(id);id=back.get(id)!;}
 return id;
}
