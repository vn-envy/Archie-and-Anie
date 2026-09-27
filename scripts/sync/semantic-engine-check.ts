/** Offline semantic-contract regressions. No repository code or network calls are executed. */
import assert from 'node:assert/strict';
import {project} from '../../lib/studio/project';
import {accept,acceptStrict,candidateStateGraph,createSemanticClearance,digest,propose,validateFinalGraph} from '../../lib/sync/engine';
import {citationUrl} from '../../lib/sync/evidence';
import {answerSchema,type Answer,type ChangeBundle,type Citation,type GraphSemantics,type SemanticCheck,type SyncState} from '../../lib/sync/model';

const tests:string[]=[];
function test(name:string,run:()=>void){run();tests.push(name);}
const before='export const operation = "read";',after='export const operation = "write";';
function fixture():{state:SyncState;bundle:ChangeBundle}{
 const p=project({title:'Storage query',summary:'An app asks its adapter to read storage.',nodes:[
  {id:'app',label:'App',kind:'client',description:'Requests stored data.',evidence:'Base fixture.'},
  {id:'adapter',label:'Adapter',kind:'service',description:'Reads requested data.',evidence:'Base fixture.'},
  {id:'store',label:'Store',kind:'database',description:'Stores application data.',evidence:'Base fixture.'}
 ],edges:[
  {id:'call',source:'app',target:'adapter',label:'Requests data',kind:'request',inferred:false,evidence:'Base fixture.'},
  {id:'io',source:'adapter',target:'store',label:'Reads data',kind:'storage',inferred:false,evidence:'Base fixture.'}
 ],boundaries:[],flows:[{id:'query',label:'Read stored data',description:'The adapter reads data from storage and returns it.',edgeIds:['call','io']}],notes:[]});
 p.positions={app:{x:0,y:0},adapter:{x:400,y:0},store:{x:800,y:0}};
 const state:SyncState={version:1,repository:'example/project',branch:'main',checkpoint:'a'.repeat(40),revision:0,scope:'Application storage interactions',project:p,bindings:[{nodeId:'app',paths:['app.ts']},{nodeId:'adapter',paths:['adapter.ts']},{nodeId:'store',paths:['store.ts']}],lockedNodeIds:[],lockedEdgeIds:[],semantics:{edges:{call:{action:'request'},io:{action:'read'}},flows:{query:{steps:[{edgeId:'call',action:'request'},{edgeId:'io',action:'read'}]}}}};
 const bundle:ChangeBundle={repository:state.repository,base:state.checkpoint,head:'b'.repeat(40),complete:true,ancestor:true,files:[{path:'adapter.ts',status:'modified',before:before+'\n',after:after+'\n',patch:'@@ -1 +1 @@\n-'+before+'\n+'+after}]};
 return {state,bundle};
}
const citation=(bundle:ChangeBundle,side:'before'|'after'='after'):Citation=>({path:bundle.files[0].path,side,line:1,quote:bundle.files[0][side].trim()});
const answer=(operations:Answer['operations']):Answer=>({decision:'propose',reason:'Observed source change.',operations});
const writeAnswer=(b:ChangeBundle):Answer=>answer([{op:'update-edge',id:'io',label:'Writes data',kind:'storage',action:'write',evidence:[citation(b)]},{op:'update-flow',id:'query',label:'Write stored data',description:'The adapter writes data into storage.',steps:[{edgeId:'call',action:'request'},{edgeId:'io',action:'write'}],evidence:[citation(b)]}]);
const noop:Answer={decision:'unchanged',reason:'No scoped effect.',operations:[]};
const checks=(a:Answer):SemanticCheck[]=>['completeness','final-graph',...a.operations.map((_,i)=>'op-'+i)].map(id=>({id,status:'supported',reason:'Offline trusted fixture oracle.'}));
function cleared(state:SyncState,bundle:ChangeBundle,a:Answer){
 const proposal=propose(state,bundle,a);assert.notEqual(proposal.status,'review',proposal.issues.join(';'));
 const clearance=createSemanticClearance(state,bundle,proposal,{checks:checks(a)});
 return {proposal,clearance,approval:{proposalId:proposal.id,revision:state.revision,proofHash:clearance.proofHash}};
}
function rejected(state:SyncState,bundle:ChangeBundle,a:Answer,pattern:RegExp){const p=propose(state,bundle,a);assert.equal(p.status,'review');assert.match(p.issues.join(';'),pattern);}

test('Identity-preserving kind changes keep edge IDs, styles and positions',()=>{
 const {state,bundle}=fixture(),old=digest(state),a=answer([{op:'update-edge',id:'io',kind:'request',evidence:[citation(bundle)]}]);
 const c=cleared(state,bundle,a),next=acceptStrict(state,bundle,c.proposal,c.approval,c.clearance);
 assert.equal(next.project.architecture.edges.find(e=>e.id==='io')!.kind,'request');
 assert.deepEqual(next.project.positions,state.project.positions);assert.deepEqual(next.project.nodePalettes,state.project.nodePalettes);assert.equal(digest(state),old);
});
test('Direction changes keep identity and neutralize broken old stories',()=>{
 const {state,bundle}=fixture(),a=answer([{op:'update-edge',id:'io',source:'store',target:'adapter',label:'Returns data',kind:'event',action:'response',evidence:[citation(bundle)]}]);
 const g=candidateStateGraph(state,bundle,a),e=g.project.architecture.edges.find(e=>e.id==='io')!;
 assert.equal(e.source,'store');assert.equal(e.target,'adapter');assert.equal(e.id,'io');
 assert.equal(g.project.architecture.flows.length,2);assert.ok(g.project.architecture.flows.every(f=>f.description.includes('previous narrative was removed')));
 validateFinalGraph(g.project,g.semantics);
});
test('Explicit story repair is grounded in final connected edges',()=>{
 const {state,bundle}=fixture(),c=cleared(state,bundle,writeAnswer(bundle)),next=acceptStrict(state,bundle,c.proposal,c.approval,c.clearance);
 assert.equal(next.project.architecture.flows[0].id,'query');assert.match(next.project.architecture.flows[0].description,/writes data/);
 assert.equal(next.semantics!.flows.query.steps![1].action,'write');assert.equal(next.semantics!.flows.query.source!.head,bundle.head);
});
test('Read stories cannot map to explicitly typed write operations',()=>{
 const {state,bundle}=fixture(),a=writeAnswer(bundle);a.operations[1]={op:'update-flow',id:'query',description:'Read from storage.',steps:[{edgeId:'call',action:'request'},{edgeId:'io',action:'read'}],evidence:[citation(bundle)]};
 rejected(state,bundle,a,/Story action read/);
});
test('Final-graph validation catches contradictions even with no operation to inspect',()=>{
 const {state}=fixture();state.semantics!.edges.io.action='write';assert.throws(()=>validateFinalGraph(state.project,state.semantics),/Story action read/);
});
test('Story mappings cannot hide or reorder final edges',()=>{
 const {state}=fixture();state.semantics!.flows.query.steps=[{edgeId:'io',action:'read'}];assert.throws(()=>validateFinalGraph(state.project,state.semantics),/Story mapping/);
});
test('An offer cannot be encoded as physical transfer',()=>{
 const {state,bundle}=fixture();rejected(state,bundle,answer([{op:'update-edge',id:'io',kind:'transfer',action:'offer',evidence:[citation(bundle)]}]),/incompatible/);
});
test('Conditional steps must preserve the exact declared condition',()=>{
 const {state}=fixture();state.semantics!.edges.io.condition='only after user approval';
 assert.throws(()=>validateFinalGraph(state.project,state.semantics),/Story condition/);
 state.semantics!.flows.query.steps![1].condition='only after user approval';validateFinalGraph(state.project,state.semantics);
 state.semantics!.flows.query.steps![1].condition='always';assert.throws(()=>validateFinalGraph(state.project,state.semantics),/Story condition/);
});
test('Conditions can be added with explicit source-backed narrative repair',()=>{
 const {state,bundle}=fixture(),a=writeAnswer(bundle);a.operations[0]={...a.operations[0],condition:'when approved'} as Answer['operations'][number];
 a.operations[1]={op:'update-flow',id:'query',label:'Approved write',description:'Writes after approval.',steps:[{edgeId:'call',action:'request'},{edgeId:'io',action:'write',condition:'when approved'}],evidence:[citation(bundle)]};
 const g=candidateStateGraph(state,bundle,a);assert.equal(g.semantics.edges.io.condition,'when approved');
});
test('Locked edges reject kind, direction and metadata changes',()=>{
 const {state,bundle}=fixture();state.lockedEdgeIds=['io'];
 for(const change of [{kind:'request' as const},{source:'store',target:'adapter'},{condition:'when approved'}])rejected(state,bundle,answer([{op:'update-edge',id:'io',...change,evidence:[citation(bundle)]}]),/Manual lock/);
});
test('Locked stories block direct and indirect narrative mutation',()=>{
 const {state,bundle}=fixture();state.lockedFlowIds=['query'];
 rejected(state,bundle,answer([{op:'update-flow',id:'query',description:'Changed.',evidence:[citation(bundle)]}]),/Manual lock/);
 rejected(state,bundle,answer([{op:'update-edge',id:'io',label:'Changed operation',evidence:[citation(bundle)]}]),/locked flow/);
});
test('Removing an edge discards its stale prose and typed story claims',()=>{
 const {state,bundle}=fixture(),g=candidateStateGraph(state,bundle,answer([{op:'remove-edge',id:'io',evidence:[citation(bundle,'before')]}]));
 assert.deepEqual(g.project.architecture.flows[0].edgeIds,['call']);assert.equal(g.project.architecture.flows[0].label,'Updated connection path');
 assert.ok(!g.project.architecture.flows[0].description.includes('returns it'));assert.equal(g.semantics.flows.query,undefined);assert.equal(g.semantics.edges.io,undefined);
});
test('Removing a component repairs paths, metadata, positions and prose together',()=>{
 const {state,bundle}=fixture();bundle.files=[{path:'store.ts',status:'removed',before:'export const store = true;\n',after:'',patch:'@@ -1 +0,0 @@\n-export const store = true;'}];
 const g=candidateStateGraph(state,bundle,answer([{op:'remove-node',id:'store',evidence:[citation(bundle,'before')]}]));
 assert.ok(!g.project.architecture.nodes.some(n=>n.id==='store'));assert.equal(g.project.positions.store,undefined);assert.ok(g.project.architecture.flows[0].description.includes('previous narrative was removed'));
});
test('Updates cannot cite correct changed text from an unrelated binding',()=>{
 const {state,bundle}=fixture();bundle.files[0].path='unrelated.ts';
 rejected(state,bundle,answer([{op:'update-edge',id:'io',label:'Writes data',evidence:[citation(bundle)]}]),/prior endpoints/);
 rejected(state,bundle,answer([{op:'update-flow',id:'query',description:'Changed story.',evidence:[citation(bundle)]}]),/bound to its path/);
});
test('An edge update needs changed head evidence, not only a deleted line',()=>{
 const {state,bundle}=fixture();rejected(state,bundle,answer([{op:'update-edge',id:'io',label:'Writes data',evidence:[citation(bundle,'before')]}]),/head evidence/);
});
test('Explicitly repaired stories cannot silently split or reference missing edges',()=>{
 const {state,bundle}=fixture();rejected(state,bundle,answer([{op:'update-flow',id:'query',edgeIds:['io','call'],description:'Reversed order.',evidence:[citation(bundle)]}]),/connected final/);
 rejected(state,bundle,answer([{op:'update-flow',id:'query',edgeIds:['absent'],description:'Missing step.',evidence:[citation(bundle)]}]),/connected final/);
});
test('No-field updates and remove/add identity tricks are rejected',()=>{
 const {state,bundle}=fixture();assert.throws(()=>answerSchema.parse(answer([{op:'update-edge',id:'io',evidence:[citation(bundle)]}])));
 rejected(state,bundle,answer([{op:'remove-edge',id:'io',evidence:[citation(bundle,'before')]},{op:'add-edge',id:'io',source:'adapter',target:'store',kind:'storage',label:'Writes',inferred:false,evidence:[citation(bundle)]}]),/Conflicting operations/);
});
test('Renamed files retain endpoint binding and correct before-source URLs',()=>{
 const {state,bundle}=fixture();bundle.files[0]={...bundle.files[0],path:'renamed adapter.ts',previousPath:'adapter.ts',status:'renamed'};
 assert.equal(citationUrl(citation(bundle,'before'),bundle),'https://github.com/example/project/blob/'+bundle.base+'/adapter.ts#L1');
 const c=cleared(state,bundle,writeAnswer(bundle)),next=acceptStrict(state,bundle,c.proposal,c.approval,c.clearance);
 assert.deepEqual(next.bindings.find(x=>x.nodeId==='adapter')!.paths,['renamed adapter.ts']);assert.match(next.project.architecture.edges.find(e=>e.id==='io')!.evidence,/renamed%20adapter.ts/);
});
test('No-change requires completeness and final-graph clearance',()=>{
 const {state,bundle}=fixture(),p=propose(state,bundle,noop);
 assert.throws(()=>createSemanticClearance(state,bundle,p,{checks:[]}));
 assert.throws(()=>acceptStrict(state,bundle,p,{proposalId:p.id,revision:0,proofHash:'0'.repeat(64)},undefined as never));
 assert.throws(()=>createSemanticClearance(state,bundle,p,{checks:[{id:'completeness',status:'unsupported'},{id:'final-graph',status:'supported'}]}),/requires review/);
});
test('Complete source removal cannot be cleared as unchanged even by an incorrect supported check',()=>{
 const {state,bundle}=fixture();bundle.files=[{path:'store.ts',status:'removed',before:'export const store = true;\n',after:'',patch:'@@ -1 +0,0 @@\n-export const store = true;'}];
 const p=propose(state,bundle,noop);assert.equal(p.status,'unchanged');
 assert.throws(()=>createSemanticClearance(state,bundle,p,{checks:checks(noop)}),/lost all bound source/);
 // Legacy explicit-manual acceptance remains available; strict semantics is an opt-in contract.
 assert.equal(accept(state,bundle,p,{proposalId:p.id,revision:0}).checkpoint,bundle.head);
});
test('A supported no-change proof preserves every byte of the project',()=>{
 const {state,bundle}=fixture(),c=cleared(state,bundle,noop),next=acceptStrict(state,bundle,c.proposal,c.approval,c.clearance);
 assert.equal(digest(next.project),digest(state.project));assert.equal(next.revision,1);
});
test('Every operation and every extra semantic check must be supported',()=>{
 const {state,bundle}=fixture(),a=writeAnswer(bundle),p=propose(state,bundle,a);
 assert.throws(()=>createSemanticClearance(state,bundle,p,{checks:checks(noop)}),/op-0/);
 assert.throws(()=>createSemanticClearance(state,bundle,p,{checks:[...checks(a),{id:'direction',status:'uncertain'}]}),/requires review/);
 assert.throws(()=>createSemanticClearance(state,bundle,p,{checks:[...checks(a),{id:'completeness',status:'supported'}]}),/unique IDs/);
});
test('Proofs bind check content, source bundle, baseline, final metadata and approval',()=>{
 const {state,bundle}=fixture(),a=writeAnswer(bundle),c=cleared(state,bundle,a),tampered=structuredClone(c.clearance);
 tampered.checks[0].reason='Substituted reasoning';assert.throws(()=>acceptStrict(state,bundle,c.proposal,c.approval,tampered),/does not match/);
 assert.throws(()=>acceptStrict(state,bundle,c.proposal,{...c.approval,proofHash:'0'.repeat(64)},c.clearance),/does not match/);
 const altered=structuredClone(state);altered.semantics!.edges.call.condition='new condition';assert.throws(()=>acceptStrict(altered,bundle,c.proposal,c.approval,c.clearance),/Stale/);
 const changedSource={...bundle,head:'c'.repeat(40)};assert.throws(()=>acceptStrict(state,changedSource,c.proposal,c.approval,c.clearance),/Stale/);
 const changedAnswer=propose(state,bundle,answer([{op:'update-edge',id:'io',action:'read',evidence:[citation(bundle)]}]));assert.throws(()=>acceptStrict(state,bundle,changedAnswer,{...c.approval,proposalId:changedAnswer.id},c.clearance),/does not match/);
});
test('Semantic check citations are verified instead of trusting their labels',()=>{
 const {state,bundle}=fixture(),a=writeAnswer(bundle),p=propose(state,bundle,a),cs=checks(a);cs[0].evidence=[{...citation(bundle),quote:'invented();'}];
 assert.throws(()=>createSemanticClearance(state,bundle,p,{checks:cs}),/does not match/);
});
test('Acceptance regenerates the graph rather than trusting a substituted candidate',()=>{
 const {state,bundle}=fixture(),c=cleared(state,bundle,writeAnswer(bundle));c.proposal.candidate!.architecture.edges[1].label='Invented interaction';c.proposal.candidateSemantics!.edges.io.action='read';
 const next=acceptStrict(state,bundle,c.proposal,c.approval,c.clearance);assert.equal(next.project.architecture.edges[1].label,'Writes data');assert.equal(next.semantics!.edges.io.action,'write');
});
test('A later revert needs fresh evidence and proof; old approval cannot replay',()=>{
 const {state,bundle}=fixture(),first=cleared(state,bundle,writeAnswer(bundle)),next=acceptStrict(state,bundle,first.proposal,first.approval,first.clearance);
 assert.throws(()=>acceptStrict(next,bundle,first.proposal,first.approval,first.clearance),/Stale/);
 const revert:ChangeBundle={...bundle,base:bundle.head,head:'c'.repeat(40),files:[{...bundle.files[0],before:after+'\n',after:before+'\n',patch:'@@ -1 +1 @@\n-'+after+'\n+'+before}]};
 const a=answer([{op:'update-edge',id:'io',label:'Reads data',action:'read',evidence:[citation(revert)]},{op:'update-flow',id:'query',label:'Read stored data',description:state.project.architecture.flows[0].description,steps:[{edgeId:'call',action:'request'},{edgeId:'io',action:'read'}],evidence:[citation(revert)]}]);
 const second=cleared(next,revert,a),restored=acceptStrict(next,revert,second.proposal,second.approval,second.clearance);
 assert.equal(restored.revision,2);assert.equal(restored.checkpoint,revert.head);assert.equal(restored.project.architecture.edges[1].id,'io');assert.equal(restored.semantics!.edges.io.action,'read');assert.deepEqual(restored.project.positions,state.project.positions);
});

console.log(JSON.stringify({passed:tests.length,total:tests.length,scope:'Deterministic contracts and trusted offline oracle inputs; this does not measure model semantic accuracy.',tests},null,2));
