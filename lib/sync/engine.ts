import {createHash} from 'node:crypto';
import {parseProject,cleanGraph,type Project} from '../studio/project';
import {layout} from '../architecture/render';
import {answerSchema,graphSemanticsSchema,semanticCheckSchema,semanticClearanceSchema,ENGINE_VERSION,type Answer,type ChangeBundle,type GraphSemantics,type Operation,type Proposal,type SemanticAction,type SemanticCheck,type SemanticClearance,type SyncState} from './model';
import {preflight,verifyCitation,citationUrl,boundPaths} from './evidence';

export const digest=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const emptySemantics=():GraphSemantics=>({edges:{},flows:{}});
const neutralLabel='Updated connection path';
const neutralDescription='This path changed with the source. Its previous narrative was removed; review the remaining connections before publishing.';
const hasMetadata=(s:GraphSemantics)=>Object.keys(s.edges).length>0||Object.keys(s.flows).length>0;
function evidence(op:Operation,b:ChangeBundle){return op.evidence.map(c=>citationUrl(c,b)+': '+c.quote).join('\n').slice(0,1200);}

/** Validate the final project and typed story; this does not prove natural-language entailment. */
export function validateFinalGraph(project:Project,rawSemantics:GraphSemantics=emptySemantics()):{project:Project;semantics:GraphSemantics}{
 const p=parseProject(JSON.stringify(project)),semantics=graphSemanticsSchema.parse(rawSemantics);
 const edges=new Map(p.architecture.edges.map(edge=>[edge.id,edge])),flows=new Map(p.architecture.flows.map(flow=>[flow.id,flow]));
 const kinds:Record<SemanticAction,readonly string[]>={read:['request','storage','dependency'],write:['request','storage'],request:['request'],response:['request','event','storage'],event:['event'],dependency:['dependency'],transfer:['transfer'],offer:['event','request'],evaluate:['request','event','dependency'],configure:['request','event','dependency']};
 for(const [id,meaning] of Object.entries(semantics.edges)){
  const edge=edges.get(id);if(!edge)throw Error('Semantic metadata refers to missing edge '+id);
  if(meaning.action&&!kinds[meaning.action].includes(edge.kind))throw Error('Action '+meaning.action+' is incompatible with '+edge.kind+' edge '+id);
 }
 for(const [id,meaning] of Object.entries(semantics.flows)){
  const flow=flows.get(id);if(!flow)throw Error('Semantic metadata refers to missing flow '+id);
  if(!meaning.steps)continue;
  if(JSON.stringify(meaning.steps.map(step=>step.edgeId))!==JSON.stringify(flow.edgeIds))throw Error('Story mapping differs from final edge sequence for '+id);
  for(const step of meaning.steps){
   const edge=semantics.edges[step.edgeId];
   if(step.action&&step.action!==edge?.action)throw Error('Story action '+step.action+' does not match edge '+step.edgeId+' action '+(edge?.action||'unspecified'));
   if((step.condition||edge?.condition)&&step.condition!==edge?.condition)throw Error('Story condition does not match edge '+step.edgeId);
  }
 }
 return {project:p,semantics};
}

/** Metadata is a sidecar to portable Project files. No repository code is executed. */
export function candidateStateGraph(state:SyncState,b:ChangeBundle,raw:Answer):{project:Project;semantics:GraphSemantics}{
 preflight(state,b);const answer=answerSchema.parse(raw);
 if(answer.decision==='review')throw Error('A review decision has no candidate graph');
 const baseline=validateFinalGraph(state.project,state.semantics||emptySemantics());
 if(answer.decision==='unchanged')return {project:structuredClone(state.project),semantics:baseline.semantics};
 const p=structuredClone(state.project),semantics=structuredClone(baseline.semantics);
 p.positions=Object.fromEntries(layout(p.architecture,p.positions).points);
 const seen=new Set<string>(),dirtyEdges=new Set<string>(),dirtyNodes=new Set<string>();
 const flowUpdates=answer.operations.filter(op=>op.op==='update-flow');
 const oldEdges=new Map(state.project.architecture.edges.map(edge=>[edge.id,edge]));
 const changedAt=(op:Operation,side:'before'|'after',paths?:Set<string>)=>op.evidence.some(c=>{
  try{return c.side===side&&(!paths||paths.has(c.path))&&!!verifyCitation(c,b,true);}catch{return false;}
 });
 const endpointPaths=(ids:string[])=>{
  const paths=boundPaths(state,b,ids);
  for(const op of answer.operations)if(op.op==='add-node'&&ids.includes(op.id))for(const c of op.evidence)if(c.side==='after')paths.add(c.path);
  return paths;
 };
 const setMeaning=(op:Extract<Operation,{op:'add-edge'|'update-edge'}>)=>{
  const value={...semantics.edges[op.id]};
  if(op.action!==undefined){if(op.action===null)delete value.action;else value.action=op.action;}
  if(op.condition!==undefined){if(op.condition===null)delete value.condition;else value.condition=op.condition;}
  if(Object.keys(value).length)semantics.edges[op.id]=value;else delete semantics.edges[op.id];
 };
 for(const op of answer.operations){
  const category=op.op.endsWith('node')?'node':op.op.endsWith('flow')?'flow':'edge',key=category+':'+op.id;
  if(seen.has(key))throw Error('Conflicting operations on the same object');seen.add(key);
  for(const citation of op.evidence)verifyCitation(citation,b,false);
  if(!op.evidence.some(c=>{try{verifyCitation(c,b,true);return true;}catch{return false;}}))throw Error('Every operation needs changed-line evidence');
  const locked=category==='node'?state.lockedNodeIds:category==='edge'?state.lockedEdgeIds:state.lockedFlowIds||[];
  if(locked.includes(op.id))throw Error('Manual lock protects '+op.id);
 }
 const operations=[...answer.operations.filter(op=>op.op==='add-node'),...answer.operations.filter(op=>op.op!=='add-node'&&op.op!=='update-flow')];
 for(const op of operations){
  const node=p.architecture.nodes.find(n=>n.id===op.id),edge=p.architecture.edges.find(e=>e.id===op.id);
  if(op.op==='update-node'||op.op==='remove-node'){
   if(!node)throw Error('Unknown component');
   const binding=state.bindings.find(x=>x.nodeId===op.id),paths=boundPaths(state,b,[op.id]);
   if(!binding||!changedAt(op,op.op==='remove-node'?'before':'after',paths))throw Error('Changed source on the correct side is not bound to this component');
   dirtyNodes.add(op.id);
   if(op.op==='remove-node'){
    if(!binding.paths.length||!binding.paths.every(path=>b.files.some(f=>f.path===path&&f.status==='removed')))throw Error('Partial component deletion requires more source context');
    const incident=p.architecture.edges.filter(e=>e.source===op.id||e.target===op.id);
    if(incident.some(e=>state.lockedEdgeIds.includes(e.id)))throw Error('Deletion would remove a manually locked connection');
    for(const e of incident){dirtyEdges.add(e.id);delete semantics.edges[e.id];}
    p.architecture.nodes=p.architecture.nodes.filter(n=>n.id!==op.id);
    p.architecture.edges=p.architecture.edges.filter(e=>e.source!==op.id&&e.target!==op.id);
   }else{node.description=op.description;node.evidence=evidence(op,b);}
  }else if(op.op==='add-node'){
   if(node||p.architecture.nodes.length>=100||!changedAt(op,'after'))throw Error('Invalid new component');
   const icon={client:'client',service:'service',database:'database',queue:'queue',storage:'storage',external:'external',pipeline:'pipeline',security:'security'}[op.kind] as Project['architecture']['nodes'][number]['icon'];
   p.architecture.nodes.push({id:op.id,label:op.label,kind:op.kind,icon,description:op.description,evidence:evidence(op,b)});
   let placed=false;for(let x=0;x<=14500&&!placed;x+=300)for(let y=0;y<=14500&&!placed;y+=330){if(!Object.values(p.positions).some(at=>Math.abs(at.x-x)<220&&Math.abs(at.y-y)<270)){p.positions[op.id]={x,y};placed=true;}}
   if(!placed)throw Error('No free canvas position');
  }else if(op.op==='remove-edge'){
   if(!edge)throw Error('Unknown connection');
   if(!changedAt(op,'before',endpointPaths([edge.source,edge.target])))throw Error('Removed connection needs bound before evidence');
   dirtyEdges.add(op.id);delete semantics.edges[op.id];p.architecture.edges=p.architecture.edges.filter(e=>e.id!==op.id);
  }else if(op.op==='update-edge'){
   if(!edge)throw Error('Unknown connection');
   const source=op.source??edge.source,target=op.target??edge.target;
   if(source===target||![source,target].every(id=>p.architecture.nodes.some(n=>n.id===id)))throw Error('Invalid updated connection endpoints');
   const priorPaths=endpointPaths([edge.source,edge.target]);
   if(!changedAt(op,'before',priorPaths)&&!changedAt(op,'after',priorPaths))throw Error('Updated connection needs evidence bound to its prior endpoints');
   if(!changedAt(op,'after',endpointPaths([source,target])))throw Error('Updated connection needs head evidence bound to its final endpoints');
   for(const key of ['source','target','label','kind','inferred'] as const)if(op[key]!==undefined)Object.assign(edge,{[key]:op[key]});
   edge.evidence=evidence(op,b);setMeaning(op);dirtyEdges.add(op.id);
  }else if(op.op==='add-edge'){
   if(edge||op.source===op.target||![op.source,op.target].every(id=>p.architecture.nodes.some(n=>n.id===id)))throw Error('Invalid new connection');
   if(!changedAt(op,'after',endpointPaths([op.source,op.target])))throw Error('Connection evidence must change a bound endpoint source');
   p.architecture.edges.push({id:op.id,source:op.source,target:op.target,label:op.label,kind:op.kind,inferred:op.inferred,evidence:evidence(op,b)});setMeaning(op);
   const flowId=('sync-'+op.id).slice(0,41);if(p.architecture.flows.some(f=>f.id===flowId))throw Error('New flow ID collision');
   p.architecture.flows.push({id:flowId,label:op.label,description:'New connection proposed from code evidence; review before publishing.',edgeIds:[op.id]});
   if(op.action||op.condition)semantics.flows[flowId]={steps:[{edgeId:op.id,...(op.action?{action:op.action}:{}),...(op.condition?{condition:op.condition}:{})}]};
  }
 }
 const finalEdges=new Map(p.architecture.edges.map(edge=>[edge.id,edge]));
 const affected=new Set(p.architecture.flows.filter(flow=>flow.edgeIds.some(id=>{
  const old=oldEdges.get(id),current=finalEdges.get(id);
  return !current||dirtyEdges.has(id)||[old?.source,old?.target,current?.source,current?.target].some(id=>id!==undefined&&dirtyNodes.has(id));
 })).map(flow=>flow.id));
 for(const id of affected){
  if(state.lockedFlowIds?.includes(id))throw Error('Graph change would alter locked flow '+id);
  const flow=p.architecture.flows.find(f=>f.id===id)!;
  flow.label=neutralLabel;flow.description=neutralDescription;delete semantics.flows[id];
 }
 for(const op of flowUpdates){
  const original=state.project.architecture.flows.find(flow=>flow.id===op.id);
  if(!original)throw Error('Unknown existing story');
  const flow=p.architecture.flows.find(flow=>flow.id===op.id);if(!flow)throw Error('Story disappeared before repair');
  const edgeIds=op.edgeIds??op.steps?.map(step=>step.edgeId)??flow.edgeIds;
  if(new Set(edgeIds).size!==edgeIds.length||edgeIds.some((id,i)=>!finalEdges.has(id)||(i>0&&finalEdges.get(edgeIds[i-1])!.target!==finalEdges.get(id)!.source)))throw Error('Updated story must map to a connected final edge sequence');
  const nodeIds=new Set([...original.edgeIds,...edgeIds].flatMap(id=>{const edge=finalEdges.get(id)||oldEdges.get(id);return edge?[edge.source,edge.target]:[];}));
  if(!changedAt(op,'after',endpointPaths([...nodeIds])))throw Error('Story update needs changed head evidence bound to its path');
  if(op.label!==undefined)flow.label=op.label;if(op.description!==undefined)flow.description=op.description;flow.edgeIds=edgeIds;
  semantics.flows[op.id]={...(semantics.flows[op.id]||{}),...(op.steps?{steps:op.steps}:op.edgeIds?{steps:undefined}:{}),evidence:op.evidence,source:{repository:b.repository,base:b.base,head:b.head}};
 }
 p.architecture=cleanGraph(p.architecture);
 const nodes=new Set(p.architecture.nodes.map(node=>node.id));
 p.positions=Object.fromEntries(Object.entries(p.positions).filter(([id])=>nodes.has(id)));
 p.nodePalettes=Object.fromEntries(Object.entries(p.nodePalettes).filter(([id])=>nodes.has(id)));
 p.presentation={...p.presentation,dwell:Object.fromEntries(Object.entries(p.presentation.dwell).filter(([id])=>nodes.has(id)))};
 p.flowId=p.architecture.flows.some(flow=>flow.id===p.flowId)?p.flowId:p.architecture.flows[0]?.id||'';
 const flowIds=new Set(p.architecture.flows.map(flow=>flow.id));
 for(const id of Object.keys(semantics.flows))if(!flowIds.has(id))delete semantics.flows[id];
 return validateFinalGraph(p,semantics);
}

/** Compatibility helper for callers that only need a portable studio project. */
export function candidateProject(state:SyncState,b:ChangeBundle,answer:Answer):Project{return candidateStateGraph(state,b,answer).project;}
export function propose(state:SyncState,b:ChangeBundle,raw:unknown):Proposal{
 const stateHash=digest(state),bundleHash=digest(b),id=digest([ENGINE_VERSION,stateHash,bundleHash,raw]);
 const result:Proposal={id,engine:ENGINE_VERSION,repository:b.repository,base:b.base,head:b.head,revision:state.revision,stateHash,bundleHash,answer:{decision:'review',reason:'Validation required.',operations:[]},candidate:null,status:'review',issues:[]};
 try{preflight(state,b);const answer=answerSchema.parse(raw);result.answer=answer;if(answer.decision==='review')return result;
  const graph=candidateStateGraph(state,b,answer);result.candidate=graph.project;result.candidateSemantics=graph.semantics;result.status=answer.decision==='unchanged'?'unchanged':'proposed';
 }catch(e){result.issues.push((e as Error).message);}
 return result;
}
function revalidate(state:SyncState,b:ChangeBundle,p:Proposal){
 if(p.stateHash!==digest(state)||p.bundleHash!==digest(b)||p.base!==state.checkpoint||p.engine!==ENGINE_VERSION||p.revision!==state.revision||p.repository!==b.repository||p.head!==b.head)throw Error('Stale or mismatched proposal; reanalyze the latest state');
 const verified=propose(state,b,p.answer);if(verified.id!==p.id||verified.status==='review'||!verified.candidate)throw Error('Proposal cannot be accepted');return verified;
}
/** Prototype compatibility: explicit manual acceptance without a semantic clearance contract. */
export function accept(state:SyncState,b:ChangeBundle,p:Proposal,approval:{proposalId:string;revision:number}):SyncState{
 if(approval.proposalId!==p.id||approval.revision!==state.revision)throw Error('Stale or mismatched approval; reanalyze the latest state');
 const verified=revalidate(state,b,p),candidate=verified.candidate!;
 const bindings=state.bindings.filter(x=>candidate.architecture.nodes.some(n=>n.id===x.nodeId)).map(x=>({...x,paths:x.paths.map(path=>b.files.find(f=>f.previousPath===path)?.path||path)}));
 for(const op of verified.answer.operations)if(op.op==='add-node')bindings.push({nodeId:op.id,paths:[...new Set(op.evidence.filter(c=>c.side==='after').map(c=>c.path))]});
 return {...structuredClone(state),revision:state.revision+1,checkpoint:b.head,project:candidate,bindings,...(state.semantics||hasMetadata(verified.candidateSemantics!)?{semantics:verified.candidateSemantics}:{})};
}
function strictCandidate(state:SyncState,b:ChangeBundle,p:Proposal){
 const verified=revalidate(state,b,p);
 for(const binding of state.bindings)if(binding.paths.length&&verified.candidate!.architecture.nodes.some(node=>node.id===binding.nodeId)&&binding.paths.every(path=>b.files.some(file=>file.path===path&&file.status==='removed')))throw Error('Retained component '+binding.nodeId+' lost all bound source; rebaseline or remove it');
 return verified;
}
/** Bind completed semantic checks to this exact final graph, including no-change.
 * A trusted verifier/reviewer issues this record: a hash proves integrity, not truth. */
export function createSemanticClearance(state:SyncState,b:ChangeBundle,p:Proposal,input:{checks:SemanticCheck[]}):SemanticClearance{
 const verified=strictCandidate(state,b,p);
 const checks=input.checks.map(check=>semanticCheckSchema.parse(check)),ids=new Set(checks.map(check=>check.id));
 if(checks.length<2||checks.length>200||ids.size!==checks.length)throw Error('Semantic checks must have unique IDs within the bounded review contract');
 for(const id of ['completeness','final-graph',...verified.answer.operations.map((_,i)=>'op-'+i)])if(!ids.has(id))throw Error('Missing semantic check '+id);
 for(const check of checks){if(check.status!=='supported')throw Error('Semantic check '+check.id+' requires review: '+check.status);for(const citation of check.evidence||[])verifyCitation(citation,b,false);}
 const payload={version:1 as const,proposalId:verified.id,stateHash:verified.stateHash,bundleHash:verified.bundleHash,candidateHash:digest({project:verified.candidate,semantics:verified.candidateSemantics}),checks};
 return {...payload,proofHash:digest(payload)};
}
/** Experimental acceptance requires approval of the exact bound semantic proof. */
export function acceptStrict(state:SyncState,b:ChangeBundle,p:Proposal,approval:{proposalId:string;revision:number;proofHash:string},rawClearance:SemanticClearance):SyncState{
 const clearance=semanticClearanceSchema.parse(rawClearance),expected=createSemanticClearance(state,b,p,{checks:clearance.checks});
 if(approval.proofHash!==clearance.proofHash||digest(clearance)!==digest(expected))throw Error('Semantic clearance or approval does not match the final candidate');
 return accept(state,b,p,approval);
}
