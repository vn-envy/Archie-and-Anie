import {KINDS,EDGE_KINDS,type Carry,type Kind,type ViewKind} from '../architecture/model.ts';
import {iconIds,type IconId} from '../architecture/icon-catalog.ts';
import type {CsId} from '../shapes/types.ts';

/** Archie IR: what a diagram means, independent of how it is drawn. Front ends (importers, the
 *  prose extractor, the code fact graph) write it; deterministic passes turn it into the existing
 *  Architecture and project format, so rendering, editing, shares and old files are unchanged. */
export const IR_VERSION=1;
/** Every version the parser and compiler read. Version 2 adds the `subject`, `kind` and `loop` statements, the concept
 *  options `shape=`, `at=`, `slot=` and `order=`, the relation options `carries=` and `say=`, and the story option
 *  `say=`; a document is version 2 only when it uses one of them, so IR_VERSION stays what emptyIr writes. */
export const IR_VERSIONS=[1,2] as const;
export type IrVersion=(typeof IR_VERSIONS)[number];

/** Meaning-first roles, alongside the eight technical kinds, which stay valid roles on their own. */
export const ROLES=['actor','object','action','state','decision','resource','outcome'] as const;
export type Role=(typeof ROLES)[number];

/** One relation vocabulary for generation, sync and meaning-first. The five edge kinds are
 *  included as-is so any existing diagram converts without loss. */
export const RELATIONS=[...EDGE_KINDS,'response','read','write','offer','evaluate','configure','sequence','supports','contrasts','part_of','feedback'] as const;
export type Relation=(typeof RELATIONS)[number];

export type ClaimStatus='stated'|'inferred'|'claimed';
/** `shape` names a kit shape from the registry (lib/shapes/registry.ts); compileIr draws the node with it. `at` (the
 *  timeline's tick label) and `slot` are slot captions of at most 16 characters, slot winning; `order` (0-999) orders a
 *  timeline. */
export type IrConcept={id:string;label:string;kind?:Kind;role?:Role;icon?:IconId;shape?:CsId;domain?:string;description?:string;evidence?:string;status?:ClaimStatus;at?:string;slot?:string;order?:number};
/** `carries` draws the packet as that object; `say` (≤240 characters) narrates the step that arrives over it. */
export type IrRelation={id?:string;from:string;to:string;type:Relation;label?:string;evidence?:string;inferred?:boolean;condition?:string;carries?:Carry;say?:string};
export type IrGroup={id:string;label:string;parent?:string;members:string[];evidence?:string};
/** `say` (≤240 characters) narrates the story's first step. */
export type IrStory={id:string;label:string;description?:string;path:string[];say?:string};
/** `subject` is the author's statement about the subject matter: 'general' turns honest rendering on
 *  (Architecture.subject), 'software' keeps it off whatever the resolver infers. `kind` lays the diagram out as a view
 *  (Architecture.view): `loop` names a cycle's ring in clockwise order from 12 o'clock, `wrap` a timeline's events per
 *  row. */
export type IrDocument={version:IrVersion;title:string;summary?:string;concepts:IrConcept[];relations:IrRelation[];groups:IrGroup[];stories:IrStory[];notes:string[];subject?:'general'|'software';kind?:ViewKind;loop?:string[];wrap?:number};

/** How each relation is drawn. Several meanings share a line style; the meaning itself is kept. */
export const EDGE_KIND_OF:Record<Relation,(typeof EDGE_KINDS)[number]>={
 request:'request',response:'request',event:'event',storage:'storage',dependency:'dependency',transfer:'transfer',
 read:'storage',write:'storage',offer:'event',evaluate:'event',configure:'dependency',sequence:'event',
 supports:'dependency',contrasts:'dependency',part_of:'dependency',feedback:'event',
};
export const KIND_OF_ROLE:Record<Role,Kind>={actor:'external',object:'external',action:'pipeline',state:'service',decision:'pipeline',resource:'storage',outcome:'pipeline'};

export const isKind=(v:unknown):v is Kind=>(KINDS as readonly unknown[]).includes(v);
export const isRole=(v:unknown):v is Role=>(ROLES as readonly unknown[]).includes(v);
export const isRelation=(v:unknown):v is Relation=>(RELATIONS as readonly unknown[]).includes(v);
export const isIcon=(v:unknown):v is IconId=>(iconIds as readonly unknown[]).includes(v);

/** Stable, schema-safe IDs derived from a name, so the same source always yields the same IDs. */
export function slug(name:string,taken?:Set<string>){
 let base=name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,34)||'item';
 if(!/^[a-z]/.test(base))base=`n_${base}`.slice(0,34);
 if(['constructor','prototype','__proto__'].includes(base))base=`n_${base}`;
 if(!taken)return base;
 let id=base;for(let i=2;taken.has(id);i++)id=`${base}_${i}`;
 taken.add(id);return id;
}
export const emptyIr=(title='Untitled diagram'):IrDocument=>({version:IR_VERSION,title,concepts:[],relations:[],groups:[],stories:[],notes:[]});
