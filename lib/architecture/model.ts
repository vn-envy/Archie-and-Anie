import {iconIds,type IconId} from './icon-catalog.ts';
import type {IconRep} from './rep.ts';
import type {CsId,ShapeSpec} from '../shapes/types.ts';
/** The eight component roles and the four connection kinds. Exported as values because the
 *  schema, the validator and the verification layer must all enumerate exactly the same set. */
export const KINDS=['client','service','database','queue','storage','external','pipeline','security'] as const;
export const EDGE_KINDS=['request','event','dependency','storage','transfer'] as const;
export type Kind = (typeof KINDS)[number];
/** `shape` draws the node with one of the diagram's kit shapes (it must be a key of Architecture.shapes); `rep` is
 *  editor metadata about the icon choice (rep.ts). Both are version-2 project fields. */
export type Node = {id:string;label:string;kind:Kind;icon?:IconId;description:string;evidence:string;shape?:CsId;rep?:IconRep};
export type Edge = {id:string;source:string;target:string;label:string;kind:(typeof EDGE_KINDS)[number];evidence:string;inferred:boolean};
export type Flow = {id:string;label:string;description:string;edgeIds:string[]};
/** A region that houses components rather than being one. `parent` is '' at the top level;
 *  nesting is capped at two levels, so a boundary with a parent may not itself be a parent. */
export type Boundary = {id:string;label:string;parent:string;nodeIds:string[];evidence:string};
/** `shapes` holds the registry specs the nodes draw with (lib/shapes/registry.ts); `subject:'general'` marks a
 *  non-software diagram for honest rendering. Both are version-2 project fields; no existing diagram carries them. */
export type Architecture = {title:string;summary:string;nodes:Node[];edges:Edge[];boundaries:Boundary[];flows:Flow[];notes:string[];shapes?:Record<CsId,ShapeSpec>;subject?:'general'};
/** `rescueUsd` is the part of costUsd a rescue billed (generate-compact.ts), when one ran. */
export type Usage = {model:string;inputTokens:number;cachedTokens:number;outputTokens:number;costUsd:number;latencyMs:number;attempts:number;softenedEdges:number;rescueUsd?:number};
/** A provider that could not answer: an outage, an overload, a refusal, an answer cut off. A second
 *  provider does not share the failure, so this is a fallback's cue; `usage` is what it billed. */
export class ProviderUnavailable extends Error{
 override name='ProviderUnavailable';usage?:Usage;raw?:string;readonly reason:string;readonly status?:number;
 constructor(message:string,reason:string,status?:number){super(message);this.reason=reason;this.status=status;}
}
/** The input itself cannot become a diagram as given: a picture that is not one, or too detailed to read; a
 *  document too dense for one pass. The message is written for the person, so the studio shows it as it is
 *  rather than calling it an outage and inviting the same retry. `usage` is what reading it billed. */
export class UnusableInput extends Error{
 override name='UnusableInput';usage?:Usage;raw?:string;
 constructor(message:string,usage?:Usage){super(message);this.usage=usage;}
}
export const MAX_CHARS=80000;
const str={type:'string'};
const object=(properties:Record<string,unknown>)=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const short=(maxLength:number)=>({type:'string',maxLength});
export const architectureSchema=object({title:short(70),summary:short(400),nodes:{type:'array',minItems:0,maxItems:15,items:object({id:short(40),label:short(30),kind:{type:'string',enum:KINDS},icon:{type:'string',enum:iconIds},description:short(200),evidence:{type:'integer',minimum:0}})},edges:{type:'array',maxItems:26,items:object({id:short(40),source:short(40),target:short(40),label:short(40),kind:{type:'string',enum:EDGE_KINDS},evidence:{type:'integer',minimum:0},inferred:{type:'boolean'}})},boundaries:{type:'array',maxItems:6,items:object({id:short(40),label:short(40),parent:short(40),nodeIds:{type:'array',minItems:1,maxItems:15,items:short(40)},evidence:{type:'integer',minimum:0}})},flows:{type:'array',maxItems:3,items:object({id:short(40),label:short(60),description:short(250),edgeIds:{type:'array',minItems:2,maxItems:12,items:short(40)}})},notes:{type:'array',maxItems:6,items:short(300)}});
const normalize=(s:string)=>s.replace(/\\(["'])/g,'$1').replace(/[*`_]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
export function validateArchitecture(value:unknown,document?:string):Architecture {
 if(!value||typeof value!=='object')throw new Error('No architecture was returned.');
 const a=value as Architecture;
 if(typeof a.title!=='string'||!a.title.trim()||a.title.length>100||typeof a.summary!=='string'||a.summary.length>700)throw new Error(`Invalid title/summary: title type=${typeof a.title}, length=${a.title?.length}; summary type=${typeof a.summary}, length=${a.summary?.length}.`);
 if(!Array.isArray(a.nodes)||a.nodes.length<2||a.nodes.length>15)throw new Error('The document must describe 2–15 identifiable components.');
 if(!Array.isArray(a.edges)||a.edges.length<1||a.edges.length>26||!Array.isArray(a.flows)||a.flows.length>4||!Array.isArray(a.notes)||a.notes.some(n=>typeof n!=='string'||n.length>500))throw new Error('Invalid diagram relationships.');
 const ids=new Set<string>(); const source=document?normalize(document):null;
 for(const n of a.nodes){
  if(n.icon!==undefined&&!iconIds.includes(n.icon))throw new Error('Unknown component icon.');
  if(!/^[a-z][a-z0-9_-]{0,40}$/.test(n.id)||ids.has(n.id)||typeof n.label!=='string'||!n.label.trim()||n.label.length>45||typeof n.description!=='string'||n.description.length>350||!(KINDS as readonly string[]).includes(n.kind)||typeof n.evidence!=='string'||n.evidence.length<3||n.evidence.length>1200)throw new Error('Invalid or duplicate component.');
  if(source&&!source.includes(normalize(n.evidence)))throw new Error(`Source evidence could not be verified for ${n.label}.`);
  ids.add(n.id);
 }
 const edgeIds=new Set<string>();
 for(const e of a.edges){
  if(!/^[a-z][a-z0-9_-]{0,40}$/.test(e.id)||edgeIds.has(e.id)||!ids.has(e.source)||!ids.has(e.target)||e.source===e.target||typeof e.label!=='string'||e.label.length>55||!(EDGE_KINDS as readonly string[]).includes(e.kind)||typeof e.inferred!=='boolean'||typeof e.evidence!=='string'||e.evidence.length>1200)throw new Error('Invalid connection.');
  if(!e.inferred&&(!e.evidence||source&&!source.includes(normalize(e.evidence))))throw new Error(`Source evidence could not be verified for ${e.label}.`);
  edgeIds.add(e.id);
 }
 // Boundaries house components. They are grounded like everything else, a component may sit in
 // at most one, and nesting stops at two levels so a region can never contain itself.
 if(!Array.isArray(a.boundaries))a.boundaries=[];
 if(a.boundaries.length>6)throw new Error('Too many regions.');
 // A parent that also lists its children's components means the innermost region, which is
 // what the prompt asks for. Normalise rather than reject: the intent is unambiguous.
 for(const parent of a.boundaries){
  const claimed=new Set(a.boundaries.filter(c=>c.parent===parent.id).flatMap(c=>c.nodeIds||[]));
  if(claimed.size&&Array.isArray(parent.nodeIds))parent.nodeIds=parent.nodeIds.filter(id=>!claimed.has(id));
 }
 const boundaryIds=new Set<string>(),housed=new Set<string>();
 for(const b of a.boundaries){
  if(!/^[a-z][a-z0-9_-]{0,40}$/.test(b.id)||boundaryIds.has(b.id)||typeof b.label!=='string'||!b.label.trim()||b.label.length>60)throw new Error('Invalid or duplicate region.');
  // A parent region may hold no components directly when all of them sit in its children.
  if(!Array.isArray(b.nodeIds)||new Set(b.nodeIds).size!==b.nodeIds.length||b.nodeIds.some(id=>!ids.has(id)))throw new Error('A region lists a component that is not in the diagram.');
  for(const id of b.nodeIds){if(housed.has(id))throw new Error('A component cannot sit in two regions.');housed.add(id);}
  if(typeof b.evidence!=='string'||b.evidence.length>1200)throw new Error('Invalid region evidence.');
  if(b.evidence&&source&&!source.includes(normalize(b.evidence)))throw new Error(`Source evidence could not be verified for ${b.label}.`);
  boundaryIds.add(b.id);
 }
 for(const b of a.boundaries){
  if(typeof b.parent!=='string')throw new Error('Invalid region nesting.');
  if(!b.parent)continue;
  if(b.parent===b.id||!boundaryIds.has(b.parent))throw new Error('A region names a parent that does not exist.');
  const parent=a.boundaries.find(x=>x.id===b.parent)!;
  if(parent.parent)throw new Error('Regions may nest only two levels deep.');
 }
 for(const b of a.boundaries)if(!b.nodeIds.length&&!a.boundaries.some(x=>x.parent===b.id))throw new Error('A region must hold at least one component.');
 const flowIds=new Set<string>();
 for(const f of a.flows){
  if(typeof f.id!=='string'||flowIds.has(f.id)||typeof f.label!=='string'||f.label.length>70||typeof f.description!=='string'||f.description.length>400||!Array.isArray(f.edgeIds)||f.edgeIds.length<1||f.edgeIds.length>12||new Set(f.edgeIds).size!==f.edgeIds.length||f.edgeIds.some(id=>!edgeIds.has(id)))throw new Error('Invalid animation sequence.');
  flowIds.add(f.id);
 }
 return a;
}
