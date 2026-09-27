import type {Architecture,Boundary,Edge,Node} from '../architecture/model.ts';
import {EDGE_KIND_OF,IR_VERSION,isRelation,slug,type IrDocument} from './model.ts';
import {resolveConcept} from './icons.ts';
import {completeTours} from './tours.ts';

/** The studio's own ceiling. Larger sources need views, not a bigger canvas. */
export const MAX_CONCEPTS=100,MAX_RELATIONS=300;
const cut=(s:string|undefined,n:number)=>(s??'').replace(/\s+/g,' ').trim().slice(0,n);
/** Evidence is quoted source and descriptions are authored text: bound them, never rewrite them. */
const clip=(s:string|undefined,n:number)=>(s??'').slice(0,n);

/** IR → Architecture, deterministically. Anything that cannot be drawn faithfully is dropped with
 *  a warning rather than guessed: a relation to a missing concept, a second group membership, a
 *  third level of nesting. */
export function compileIr(ir:IrDocument,opts:{tours?:boolean;resolveIcons?:boolean;hints?:Record<string,string>}={}):{architecture:Architecture;warnings:string[]}{
 if(ir.version!==IR_VERSION)throw new Error(`Unsupported IR version ${ir.version}.`);
 if(ir.concepts.length>MAX_CONCEPTS)throw new Error(`This source describes ${ir.concepts.length} components; the studio holds up to ${MAX_CONCEPTS}. Import a smaller part.`);
 if(ir.relations.length>MAX_RELATIONS)throw new Error(`This source has ${ir.relations.length} connections; the studio holds up to ${MAX_RELATIONS}. Import a smaller part.`);
 const warnings:string[]=[],taken=new Set<string>(),idOf=new Map<string,string>();
 const nodes:Node[]=[];
 for(const c of ir.concepts){
  if(idOf.has(c.id)){warnings.push(`Duplicate component ${c.id} ignored.`);continue;}
  const id=/^[a-z][a-z0-9_-]{0,40}$/.test(c.id)&&!taken.has(c.id)?(taken.add(c.id),c.id):slug(c.id,taken);
  idOf.set(c.id,id);
  const {kind,icon}=resolveConcept(c,opts.hints?.[c.id]);
  // Existing projects may leave the icon to the renderer; converting them must not pick one.
  const keep=opts.resolveIcons===false&&!c.icon;
  nodes.push({id,label:cut(c.label,45)||id,kind,...(keep?{}:{icon}),description:clip(c.description,350),evidence:clip(c.evidence,1200)});
 }
 const edges:Edge[]=[],edgeTaken=new Set<string>(),edgeOf=new Map<string,string>();
 ir.relations.forEach((r,i)=>{
  const source=idOf.get(r.from),target=idOf.get(r.to);
  if(!source||!target){warnings.push(`Connection ${r.from} → ${r.to} refers to a missing component and was left out.`);return;}
  if(source===target){warnings.push(`Self-connection on ${r.from} was left out.`);return;}
  if(!isRelation(r.type)){warnings.push(`Unknown relation ${r.type} was left out.`);return;}
  const id=r.id&&/^[a-z][a-z0-9_-]{0,40}$/.test(r.id)&&!edgeTaken.has(r.id)?(edgeTaken.add(r.id),r.id):slug(`e_${source}_${target}`,edgeTaken);
  edgeOf.set(r.id??`#${i}`,id);
  const label=r.condition&&!r.label?`if ${r.condition}`:r.label;
  edges.push({id,source,target,label:cut(label,55),kind:EDGE_KIND_OF[r.type],evidence:clip(r.evidence,1200),inferred:!!r.inferred});
 });
 // Groups: at most two levels, one group per component, the innermost wins.
 const boundaries:Boundary[]=[],housed=new Set<string>(),groupIds=new Set(ir.groups.map(g=>g.id));
 const depth=(id:string)=>{const g=ir.groups.find(x=>x.id===id);return g?.parent&&groupIds.has(g.parent)?2:1;};
 const ordered=[...ir.groups].sort((x,y)=>depth(y.id)-depth(x.id));
 const kept=new Set<string>();
 for(const g of ordered){
  const parent=g.parent&&groupIds.has(g.parent)?g.parent:'';
  if(parent&&ir.groups.find(x=>x.id===parent)?.parent){warnings.push(`Group ${g.label} is nested more than two levels deep; it was moved to the top level.`);}
  const members:string[]=[];
  for(const m of g.members){const id=idOf.get(m);if(!id){warnings.push(`Group ${g.label} lists unknown ${m}.`);continue;}if(housed.has(id)){warnings.push(`${m} already sits in another group.`);continue;}housed.add(id);members.push(id);}
  const hasChildren=ir.groups.some(x=>x.parent===g.id);
  if(!members.length&&!hasChildren)continue;
  kept.add(g.id);
  boundaries.push({id:g.id,label:cut(g.label,60)||g.id,parent,nodeIds:members,evidence:clip(g.evidence,1200)});
 }
 // A child whose parent vanished rises to the top level; a parent with no surviving members or
 // children is dropped. Keep the source order so layout bands stay stable.
 const final=ir.groups.filter(g=>kept.has(g.id)).map(g=>boundaries.find(b=>b.id===g.id)!).map(b=>({...b,parent:b.parent&&kept.has(b.parent)&&!ir.groups.find(x=>x.id===b.parent)?.parent?b.parent:''}));
 const live=final.filter(b=>b.nodeIds.length||final.some(c=>c.parent===b.id));
 const flows=ir.stories.flatMap(s=>{
  const edgeIds=s.path.map(p=>edgeOf.get(p)??(edges.some(e=>e.id===p)?p:'')).filter(Boolean);
  if(edgeIds.length!==s.path.length)warnings.push(`Story ${s.label} refers to missing connections; those steps were left out.`);
  return edgeIds.length?[{id:s.id,label:cut(s.label,70),description:clip(s.description,400),edgeIds}]:[];
 });
 let architecture:Architecture={title:cut(ir.title,100)||'Untitled diagram',summary:cut(ir.summary,700),nodes,edges,boundaries:live,flows,notes:ir.notes.map(n=>clip(n,500)).slice(0,30)};
 if(opts.tours!==false)architecture=completeTours(architecture);
 return {architecture,warnings};
}

/** Architecture → IR, losslessly, so every existing project has a text form. */
export function architectureToIr(a:Architecture):IrDocument{
 return {version:IR_VERSION,title:a.title,summary:a.summary,
  concepts:a.nodes.map(n=>({id:n.id,label:n.label,kind:n.kind,...(n.icon?{icon:n.icon}:{}),description:n.description,evidence:n.evidence})),
  relations:a.edges.map(e=>({id:e.id,from:e.source,to:e.target,type:e.kind,label:e.label,evidence:e.evidence,...(e.inferred?{inferred:true}:{})})),
  groups:a.boundaries.map(b=>({id:b.id,label:b.label,...(b.parent?{parent:b.parent}:{}),members:b.nodeIds,evidence:b.evidence})),
  stories:a.flows.map(f=>({id:f.id,label:f.label,description:f.description,path:f.edgeIds})),
  notes:a.notes};
}
