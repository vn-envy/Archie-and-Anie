import type {Architecture, Edge} from '../architecture/model';
import {catalog,type IconId,iconIds} from '../architecture/icon-catalog';
import type {Scene} from '../../components/marketing/v3/v3-scenes';

/** Marketing templates are illustrative, not claims extracted from a customer's source. */
export function sceneToArchitecture(scene:Scene):Architecture {
 const nodes=scene.nodes.map(n=>{
  if(!(iconIds as readonly string[]).includes(n.icon))throw Error('This example contains an unsupported component.');
  const icon=n.icon as IconId;
  return {id:n.id,label:n.label.slice(0,45),icon,kind:catalog[icon].kind,description:catalog[icon].meaning.slice(0,350),evidence:'Illustrative editable template; verify against your own process.'};
 });
 const edges:Edge[]=scene.edges.map(([source,target],i)=>({id:'connection_'+i,source,target,label:`${nodes.find(n=>n.id===source)!.label} → ${nodes.find(n=>n.id===target)!.label}`.slice(0,55),kind:scene.edgeKind||'event',evidence:'Illustrative relationship in the example template.',inferred:true}));
 const paths:string[][]=[];
 const walk=(at:string,path:string[],visited:Set<string>)=>{const next=edges.filter(e=>e.source===at&&!path.includes(e.id));if(!next.length||path.length===12){if(path.length)paths.push(path);return;}for(const edge of next){const p=[...path,edge.id];if(visited.has(edge.target))paths.push(p);else walk(edge.target,p,new Set([...visited,edge.target]));}};
 for(const n of nodes)walk(n.id,[],new Set([n.id]));
 const unique=paths.sort((a,b)=>b.length-a.length).filter((p,i,all)=>!all.slice(0,i).some(prev=>p.every(id=>prev.includes(id)))).slice(0,3);
 return {title:scene.title,summary:'An illustrative workflow. Adapt the components and connections to your own source.',nodes,edges,boundaries:[],flows:unique.map((edgeIds,i)=>({id:'flow_'+i,label:i?'Alternative path '+(i+1):scene.title,description:'Follow the connected steps in this illustrative example.',edgeIds})),notes:['Illustrative template, not a verified system or an AI extraction. Review its meaning before publishing.']};
}
