import type {IconId} from '../architecture/icon-catalog.ts';
import type {Architecture,Boundary,Edge,Kind,Node} from '../architecture/model.ts';
import {MAX_SHAPES,shapeById} from '../shapes/registry.ts';
import type {CsId,ShapeSpec} from '../shapes/types.ts';
import type {DomainResolver} from './domain.ts';
import type {DomainIconReport} from './explain.ts';
import {EDGE_KIND_OF,IR_VERSION,IR_VERSIONS,isRelation,slug,type IrDocument,type IrVersion} from './model.ts';
import {resolveConcept} from './icons.ts';
import {completeTours} from './tours.ts';

let domainResolver:DomainResolver|undefined;
/** Loads the explain resolver that compileIr's resolver 'domain' (and importSource's) runs: await it once before the
 *  first such call. It is a separate chunk, so a viewer who never uses the explain path never downloads the resolver
 *  and its guidance table; the default 'legacy' path never needs it. */
export async function loadDomainResolver():Promise<void>{domainResolver??=(await import('./domain.ts')).domainResolver;}

/** The studio's own ceiling. Larger sources need views, not a bigger canvas. */
export const MAX_CONCEPTS=100,MAX_RELATIONS=300;
const cut=(s:string|undefined,n:number)=>(s??'').replace(/\s+/g,' ').trim().slice(0,n);
/** Evidence is quoted source and descriptions are authored text: bound them, never rewrite them. */
const clip=(s:string|undefined,n:number)=>(s??'').slice(0,n);

/** IR → Architecture, deterministically. Anything that cannot be drawn faithfully is dropped with
 *  a warning rather than guessed: a relation to a missing concept, a second group membership, a
 *  third level of nesting.
 *
 *  `resolver` picks icons for concepts that name none. 'legacy' (the default) is today's path: named products, then
 *  the lexical classifier; every importer and every existing project uses it. 'domain' runs the explain resolver
 *  (resolveIcon, profile 2) on the concept's own words, records each choice as node.rep, reports it in `icons`, and
 *  sets Architecture.subject through finishExplain (plan D2, D3); it needs `await loadDomainResolver()` first, and
 *  throws without it. A concept with an explicit icon= is the author's choice on both paths and gets no rep. A
 *  version-2 document may also name kit shapes (shape=, registry ids only) and state its subject: `subject general`
 *  turns honest rendering on, `subject software` keeps it off. */
export function compileIr(ir:IrDocument,opts:{tours?:boolean;resolveIcons?:boolean;hints?:Record<string,string>;resolver?:'legacy'|'domain'}={}):{architecture:Architecture;warnings:string[];icons?:DomainIconReport[]}{
 if(!(IR_VERSIONS as readonly number[]).includes(ir.version))throw new Error(`Unsupported IR version ${ir.version}.`);
 const explain=opts.resolver==='domain'?domainResolver:undefined;
 if(opts.resolver==='domain'&&!explain)throw new Error("compileIr's resolver 'domain' is not loaded: await loadDomainResolver() first.");
 if(ir.concepts.length>MAX_CONCEPTS)throw new Error(`This source describes ${ir.concepts.length} components; the studio holds up to ${MAX_CONCEPTS}. Import a smaller part.`);
 if(ir.relations.length>MAX_RELATIONS)throw new Error(`This source has ${ir.relations.length} connections; the studio holds up to ${MAX_RELATIONS}. Import a smaller part.`);
 const warnings:string[]=[],taken=new Set<string>(),idOf=new Map<string,string>();
 const nodes:Node[]=[],reports:DomainIconReport[]=[],v2=ir.version===2,shapes:Record<CsId,ShapeSpec>={};
 const context=[ir.title,ir.summary].filter(Boolean).join(' ');
 for(const c of ir.concepts){
  if(idOf.has(c.id)){warnings.push(`Duplicate component ${c.id} ignored.`);continue;}
  const id=/^[a-z][a-z0-9_-]{0,40}$/.test(c.id)&&!taken.has(c.id)?(taken.add(c.id),c.id):slug(c.id,taken);
  idOf.set(c.id,id);
  // Existing projects may leave the icon to the renderer; converting them must not pick one.
  const keep=opts.resolveIcons===false&&!c.icon;
  let kind:Kind,icon:IconId;
  if(explain&&!c.icon&&!keep){const r=explain.resolve(c,id,context);({kind,icon}=r);reports.push(r.report);}
  else ({kind,icon}=resolveConcept(c,opts.hints?.[c.id]));
  const shape=c.shape===undefined?undefined:shapeFor(c.shape,c.id,v2,shapes,warnings);
  nodes.push({id,label:cut(c.label,45)||id,kind,...(keep?{}:{icon}),description:clip(c.description,350),evidence:clip(c.evidence,1200),...(shape?{shape}:{})});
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
 let architecture:Architecture={title:cut(ir.title,100)||'Untitled diagram',summary:cut(ir.summary,700),nodes,edges,boundaries:live,flows,notes:ir.notes.map(n=>clip(n,500)).slice(0,30),...(Object.keys(shapes).length?{shapes}:{})};
 if(opts.tours!==false)architecture=completeTours(architecture);
 if(explain)architecture=explain.finish(architecture,reports);
 // The author's statement outranks the inference.
 if(v2&&ir.subject==='general')architecture.subject='general';
 else if(v2&&ir.subject==='software')delete architecture.subject;
 return explain?{architecture,warnings,icons:reports}:{architecture,warnings};
}

/** A kit shape for one concept: a registry id in a version-2 document, at most MAX_SHAPES distinct per diagram. The
 *  registry's own spec is copied in, so the diagram carries exactly what the kit ships (D17). */
function shapeFor(id:CsId,concept:string,v2:boolean,shapes:Record<CsId,ShapeSpec>,warnings:string[]):CsId|undefined{
 if(!v2){warnings.push(`Shape ${String(id).slice(0,20)} on ${concept} needs IR version 2 and was left out.`);return undefined;}
 const spec=shapeById(id);
 if(!spec){warnings.push(`Unknown shape ${String(id).slice(0,20)} was left out.`);return undefined;}
 if(!Object.hasOwn(shapes,id)){
  if(Object.keys(shapes).length>=MAX_SHAPES){warnings.push(`A diagram holds at most ${MAX_SHAPES} kit shapes; ${id} on ${concept} was left out.`);return undefined;}
  shapes[id]=structuredClone(spec) as ShapeSpec;
 }
 return id;
}

/** Architecture → IR, losslessly, so every existing project has a text form. Kit shapes and the subject are written
 *  (as version 2); node.rep is not, since compiling regenerates it. */
export function architectureToIr(a:Architecture):IrDocument{
 const version:IrVersion=a.subject||a.nodes.some(n=>n.shape)?2:IR_VERSION;
 return {version,title:a.title,summary:a.summary,
  concepts:a.nodes.map(n=>({id:n.id,label:n.label,kind:n.kind,...(n.icon?{icon:n.icon}:{}),...(n.shape?{shape:n.shape}:{}),description:n.description,evidence:n.evidence})),
  relations:a.edges.map(e=>({id:e.id,from:e.source,to:e.target,type:e.kind,label:e.label,evidence:e.evidence,...(e.inferred?{inferred:true}:{})})),
  groups:a.boundaries.map(b=>({id:b.id,label:b.label,...(b.parent?{parent:b.parent}:{}),members:b.nodeIds,evidence:b.evidence})),
  stories:a.flows.map(f=>({id:f.id,label:f.label,description:f.description,path:f.edgeIds})),
  notes:a.notes,...(a.subject?{subject:a.subject}:{})};
}
