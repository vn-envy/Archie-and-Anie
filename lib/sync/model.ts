import {z} from 'zod';
import type {Project} from '../studio/project';
import {KINDS,EDGE_KINDS} from '../architecture/model';
export const ENGINE_VERSION='sync-prototype-2';
export type ChangeFile={path:string;previousPath?:string;status:'added'|'removed'|'modified'|'renamed';patch?:string;before:string;after:string};
export type ChangeBundle={repository:string;base:string;head:string;complete:boolean;ancestor:boolean;files:ChangeFile[]};
export type Binding={nodeId:string;paths:string[]};
/** Optional experimental metadata lives outside Project, whose portable schema stays unchanged. */
export const SEMANTIC_ACTIONS=['read','write','request','response','event','dependency','transfer','offer','evaluate','configure'] as const;
export type SemanticAction=(typeof SEMANTIC_ACTIONS)[number];
export type EdgeSemantics={action?:SemanticAction;condition?:string};
export type FlowStep={edgeId:string;action?:SemanticAction;condition?:string};
export type GraphSemantics={edges:Record<string,EdgeSemantics>;flows:Record<string,{steps?:FlowStep[];evidence?:Citation[];source?:{repository:string;base:string;head:string}}>};
export type SyncState={version:1;repository:string;branch:string;checkpoint:string;revision:number;project:Project;bindings:Binding[];lockedNodeIds:string[];lockedEdgeIds:string[];scope:string;semantics?:GraphSemantics;lockedFlowIds?:string[]};
const id=z.string().regex(/^[a-z][a-z0-9_-]{0,40}$/).refine(x=>!['constructor','prototype','__proto__'].includes(x));
export const citationSchema=z.object({path:z.string().max(350),side:z.enum(['before','after']),line:z.number().int().positive(),quote:z.string().min(2).max(500)}).strict();
const proof=z.array(citationSchema).min(1).max(5);
const action=z.enum(SEMANTIC_ACTIONS);
const condition=z.string().trim().min(1).max(240);
export const flowStepSchema=z.object({edgeId:id,action:action.optional(),condition:condition.optional()}).strict();
export const graphSemanticsSchema=z.object({
 edges:z.record(id,z.object({action:action.optional(),condition:condition.optional()}).strict()),
 flows:z.record(id,z.object({steps:z.array(flowStepSchema).min(1).max(300).optional(),evidence:z.array(citationSchema).max(5).optional(),source:z.object({repository:z.string(),base:z.string().regex(/^[a-f0-9]{40}$/),head:z.string().regex(/^[a-f0-9]{40}$/)}).strict().optional()}).strict())
}).strict();
export const operationSchema=z.discriminatedUnion('op',[
 z.object({op:z.literal('add-node'),id,label:z.string().min(1).max(45),kind:z.enum(KINDS),description:z.string().max(350),evidence:proof}).strict(),
 z.object({op:z.literal('update-node'),id,description:z.string().max(350),evidence:proof}).strict(),
 z.object({op:z.literal('remove-node'),id,evidence:proof}).strict(),
 z.object({op:z.literal('add-edge'),id,source:id,target:id,label:z.string().max(55),kind:z.enum(EDGE_KINDS),inferred:z.boolean(),action:action.optional(),condition:condition.optional(),evidence:proof}).strict(),
 z.object({op:z.literal('update-edge'),id,source:id.optional(),target:id.optional(),label:z.string().max(55).optional(),kind:z.enum(EDGE_KINDS).optional(),inferred:z.boolean().optional(),action:action.nullable().optional(),condition:condition.nullable().optional(),evidence:proof}).strict(),
 z.object({op:z.literal('remove-edge'),id,evidence:proof}).strict(),
 z.object({op:z.literal('update-flow'),id,label:z.string().max(70).optional(),description:z.string().max(400).optional(),edgeIds:z.array(id).min(1).max(300).optional(),steps:z.array(flowStepSchema).min(1).max(300).optional(),evidence:proof}).strict()
]);
export const answerSchema=z.object({decision:z.enum(['unchanged','propose','review']),reason:z.string().min(1).max(1200),operations:z.array(operationSchema).max(12)}).strict().superRefine((v,c)=>{
 if((v.decision==='propose')!==!!v.operations.length)c.addIssue({code:'custom',message:'Only propose can contain operations; propose requires at least one.'});
 v.operations.forEach((op,i)=>{if((op.op==='update-edge'||op.op==='update-flow')&&!Object.entries(op).some(([key,value])=>!['op','id','evidence'].includes(key)&&value!==undefined))c.addIssue({code:'custom',path:['operations',i],message:'Update requires at least one changed field.'});});
});
export type Citation=z.infer<typeof citationSchema>;
export type Operation=z.infer<typeof operationSchema>;
export type Answer=z.infer<typeof answerSchema>;
export type Proposal={id:string;engine:string;repository:string;base:string;head:string;revision:number;stateHash:string;bundleHash:string;answer:Answer;candidate:Project|null;candidateSemantics?:GraphSemantics;status:'unchanged'|'proposed'|'review';issues:string[]};
export type SemanticCheck={id:string;status:'supported'|'unsupported'|'uncertain';reason?:string;evidence?:Citation[]};
/** A bound review record, not a cryptographic claim that model judgments are true. */
export type SemanticClearance={version:1;proposalId:string;stateHash:string;bundleHash:string;candidateHash:string;checks:SemanticCheck[];proofHash:string};
export const semanticCheckSchema=z.object({id:z.string().min(1).max(150),status:z.enum(['supported','unsupported','uncertain']),reason:z.string().max(3000).optional(),evidence:z.array(citationSchema).max(20).optional()}).strict();
export const semanticClearanceSchema=z.object({version:z.literal(1),proposalId:z.string().regex(/^[a-f0-9]{64}$/),stateHash:z.string().regex(/^[a-f0-9]{64}$/),bundleHash:z.string().regex(/^[a-f0-9]{64}$/),candidateHash:z.string().regex(/^[a-f0-9]{64}$/),checks:z.array(semanticCheckSchema).min(2).max(200),proofHash:z.string().regex(/^[a-f0-9]{64}$/)}).strict();
export const LIMITS={files:40,bytes:2_000_000,promptChars:65000,outputTokens:4000,peakUsdPerCall:.03};
export const shaPattern=/^[a-f0-9]{40}$/;
export function safePath(path:string){return path.length>0&&path.length<=350&&!path.startsWith('/')&&!/[\\\u0000-\u001f]/.test(path)&&path.split('/').every(p=>p!=='.'&&p!=='..'&&!!p);}
export function safeRepo(repo:string){return /^[\w.-]+\/[\w.-]+$/.test(repo)&&!repo.split('/').some(p=>p==='.'||p==='..');}

export function sensitivePath(path:string){return /(^|\/)(?:\.env(?:\.|$)|id_rsa|credentials(?:\.|$))|\.(?:pem|key|p12)$/i.test(path);}
