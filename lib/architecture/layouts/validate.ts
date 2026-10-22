import {VIEW_KINDS,type Architecture,type Edge,type View} from '../model.ts';

/** The preconditions of every kinded view (plan D29, section 3.4), shared by compileIr, "Show as", parseProject and the
 *  layout dispatcher, so an engine never runs on a graph it cannot draw. Pure and linear in the graph's size: the
 *  dispatcher calls it on every layout, and on data no one has validated, so it never throws. */
export const MAX_RING=16,MAX_KINDED_NODES=60;

/** '' when the view fits the graph; otherwise a sentence for the studio. A diagram without a view is always ''. */
export function viewProblem(a:Architecture,view:View|undefined=a.view):string{
 if(!view)return '';
 const {kind}=view,label=(id:string)=>a.nodes.find(n=>n.id===id)?.label||id;
 if(!(VIEW_KINDS as readonly unknown[]).includes(kind))return 'Lay the diagram out as a process, cycle, journey or timeline.';
 if(a.nodes.length>MAX_KINDED_NODES)return `A ${kind} holds up to ${MAX_KINDED_NODES} components; this diagram has ${a.nodes.length}.`;
 const feedback=new Set(view.feedback);
 if([...feedback].some(id=>!a.edges.some(e=>e.id===id)))return 'A feedback connection is not in the diagram.';
 // Every engine ranks the graph without its feedback edges.
 const forward=a.edges.filter(e=>!feedback.has(e.id));
 if(kind==='cycle'){
  // A member that is not in the diagram has no connection, so the ring test below names it.
  const loop=view.loop??[];
  if(!loop.length)return 'A cycle needs its ring named in order.';
  if(loop.length<3||loop.length>MAX_RING)return `A cycle's ring holds 3 to ${MAX_RING} steps; this one has ${loop.length}.`;
  if(new Set(loop).size<loop.length)return 'A step appears twice in the ring.';
  for(let i=0;i<loop.length;i++){
   const from=loop[i],to=loop[(i+1)%loop.length];
   if(!forward.some(e=>e.source===from&&e.target===to))return `The ring needs a connection from ${label(from)} to ${label(to)}.`;
  }
 }
 if(kind==='journey'){
  // A lane is a top-level group; a component sits in its lane directly or through one child group.
  const top=a.boundaries.filter(b=>!b.parent),lanes=new Map<string,number>();
  if(top.length<2)return 'A journey needs at least two top-level groups, one per lane.';
  for(const b of a.boundaries){
   const inLane=!b.parent||top.some(t=>t.id===b.parent);
   for(const id of b.nodeIds)lanes.set(id,(lanes.get(id)??0)+(inLane?1:2));
  }
  const loose=a.nodes.find(n=>lanes.get(n.id)!==1);
  if(loose)return `Every component needs one lane: put ${loose.label||loose.id} in exactly one top-level group.`;
 }
 const looped=kind==='journey'||kind==='timeline'?onCycle(a,forward):undefined;
 if(looped!==undefined)return `A ${kind} runs one way, but ${label(looped)} leads back to itself.`;
 if(kind==='timeline'&&view.wrap!==undefined&&!(Number.isInteger(view.wrap)&&view.wrap>=2&&view.wrap<=8))return 'A timeline turns back after 2 to 8 events.';
 return '';
}

/** A component on a directed cycle of these edges, or undefined when they are acyclic. Kahn's algorithm leaves every
 *  component that is on or after a cycle, each with an edge from another one left; walking back along those edges must
 *  close a cycle, and the first component seen twice is on it. */
function onCycle(a:Architecture,edges:Edge[]):string|undefined{
 const indegree=new Map(a.nodes.map(n=>[n.id,0])),live=edges.filter(e=>indegree.has(e.source)&&indegree.has(e.target));
 for(const e of live)indegree.set(e.target,indegree.get(e.target)!+1);
 const todo=a.nodes.filter(n=>!indegree.get(n.id)).map(n=>n.id);
 for(let id;(id=todo.pop())!==undefined;)for(const e of live)if(e.source===id&&indegree.set(e.target,indegree.get(e.target)!-1).get(e.target)===0)todo.push(e.target);
 const back=new Map(live.filter(e=>indegree.get(e.source)!>0).map(e=>[e.target,e.source])),seen=new Set<string>();
 let id=a.nodes.find(n=>indegree.get(n.id)!>0)?.id;
 while(id!==undefined&&!seen.has(id)){seen.add(id);id=back.get(id);}
 return id;
}
