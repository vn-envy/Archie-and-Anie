import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {preflight,verifyPatch,verifyCitation,lines} from '../../lib/sync/evidence';
import {propose,accept,digest} from '../../lib/sync/engine';
import {analyze} from '../../lib/sync/analyze';
import {verifyPush} from '../../lib/sync/github';
import {prepareFixture} from './fixtures';
import type {Answer,ChangeBundle,SyncState} from '../../lib/sync/model';
const root=process.argv[2]||'../outputs/github-sync-fixtures';
const manifest=JSON.parse(readFileSync(root+'/manifest.json','utf8'));
const {state,bundle}=prepareFixture(manifest.fixtures.find((f:any)=>f.id==='tauri-process-ipc-removal'),root);
const file=bundle.files.find(f=>f.path==='core/tauri/src/endpoints/process.rs')!;
const proofLine=lines(file.before).findIndex(s=>s.includes('pub enum'))+1;
const evidence=[{path:file.path,side:'before' as const,line:proofLine,quote:lines(file.before)[proofLine-1]}];
const removal:Answer={decision:'propose',reason:'Core process endpoint sources removed.',operations:[{op:'remove-node',id:'process_commands',evidence}]};
const noop:Answer={decision:'unchanged',reason:'No high-level architecture change.',operations:[]};
const tests:{name:string;passed:boolean}[]=[];
function test(name:string,fn:()=>void){fn();tests.push({name,passed:true});}
function review(s:SyncState,b:ChangeBundle,a:unknown){assert.equal(propose(s,b,a).status,'review');}
test('All five public fixture comparisons pass bounded source validation',()=>{for(const f of manifest.fixtures){const t=prepareFixture(f,root);preflight(t.state,t.bundle);}});
test('Document-only change bypasses semantic analysis',()=>{const t=prepareFixture(manifest.fixtures[0],root);assert.equal(preflight(t.state,t.bundle).relevant.length,0);});
test('Bound document overrides ignore rule',()=>{const t=prepareFixture(manifest.fixtures[0],root);t.state.bindings[0].paths.push('RELEASE.md');assert.equal(preflight(t.state,t.bundle).relevant.length,1);});
test('Relevant missing or truncated patches are refused',()=>{const f={...file,patch:undefined};assert.throws(()=>verifyPatch(f));assert.throws(()=>verifyPatch({...file,patch:file.patch!.slice(0,100)}));});
test('Hunk evidence reconstructs full head and cannot silently omit edits',()=>{assert.throws(()=>verifyPatch({...file,after:'unreported new content'}));});
test('Forged line numbers and quotes are rejected',()=>{assert.throws(()=>verifyCitation({...evidence[0],line:99999},bundle,true));assert.throws(()=>verifyCitation({...evidence[0],quote:'invented code'},bundle,true));});
test('File-list truncation and force-push require resnapshot',()=>{review(state,{...bundle,complete:false},noop);review(state,{...bundle,ancestor:false},noop);});
test('Wrong repository and stale base cannot advance',()=>{review(state,{...bundle,repository:'attacker/repo'},noop);review(state,{...bundle,base:'a'.repeat(40)},noop);});
test('Unsafe path and oversized source fail closed',()=>{review(state,{...bundle,files:[{...file,path:'../../private'}]},noop);review(state,{...bundle,files:[{...file,before:'x'.repeat(2_000_001)}]},noop);});
test('Secret-looking and binary files are not sent to the model',()=>{review(state,{...bundle,files:[{...file,path:'.env.production'}]},noop);review(state,{...bundle,files:[{...file,before:'binary\0'}]},noop);});
test('Unknown operation and extra generated fields are rejected',()=>{review(state,bundle,{...removal,operations:[{op:'execute',command:'rm -rf /'}]});review(state,bundle,{...removal,commands:['publish']});});
test('Removed component cleans incident edges/tours while preserving positions and styles',()=>{const p=propose(state,bundle,removal);assert.equal(p.status,'proposed',p.issues.join(';'));const next=accept(state,bundle,p,{proposalId:p.id,revision:0});assert.equal(next.checkpoint,bundle.head);assert.equal(next.project.architecture.nodes.length,2);assert.equal(next.project.architecture.edges.length,1);assert.equal(next.project.architecture.flows[0].edgeIds.length,1);for(const node of next.project.architecture.nodes){const old=state.project.architecture.nodes.find(n=>n.id===node.id)!;assert.equal(node.label,old.label);assert.equal(node.icon,old.icon);assert.deepEqual(next.project.positions[node.id],state.project.positions[node.id]);}assert.deepEqual(next.project.nodePalettes,state.project.nodePalettes);});
test('Original state is immutable',()=>{const before=digest(state);propose(state,bundle,removal);assert.equal(digest(state),before);});
test('Duplicate acceptance and stale approval are refused',()=>{const p=propose(state,bundle,removal),next=accept(state,bundle,p,{proposalId:p.id,revision:0});assert.throws(()=>accept(next,bundle,p,{proposalId:p.id,revision:0}));assert.throws(()=>accept(state,bundle,p,{proposalId:'wrong',revision:0}));});
test('Edits after proposal invalidate approval even when revision was not advanced',()=>{const p=propose(state,bundle,removal),edited=structuredClone(state);edited.project.architecture.nodes[0].label='My custom label';assert.throws(()=>accept(edited,bundle,p,{proposalId:p.id,revision:0}));});
test('Candidate tampering is ignored; application recalculates validated changes',()=>{const p=propose(state,bundle,removal);p.candidate!.architecture.nodes[0].label='tampered';const next=accept(state,bundle,p,{proposalId:p.id,revision:0});assert.equal(next.project.architecture.nodes[0].label,state.project.architecture.nodes[0].label);});
test('Locked component and indirectly removed locked connection are protected',()=>{review({...state,lockedNodeIds:['process_commands']},bundle,removal);review({...state,lockedEdgeIds:['process_dispatch']},bundle,removal);});
test('Partial source deletion never proves removal of an entire component',()=>{const s=structuredClone(state);s.bindings.find(b=>b.nodeId==='process_commands')!.paths.push('still-present.rs');review(s,bundle,removal);});
test('No-op advances checkpoint without changing one byte of the diagram',()=>{const p=propose(state,bundle,noop),next=accept(state,bundle,p,{proposalId:p.id,revision:0});assert.equal(digest(next.project),digest(state.project));});
test('Valid raw-body HMAC binds repository, installation, branch and event',()=>{const track={repositoryId:123,installationId:9,branch:'main'},p={repository:{id:123},installation:{id:9},ref:'refs/heads/main',after:bundle.head,forced:false};const bytes=Buffer.from(JSON.stringify(p)),secret='test-only-secret',headers={'x-github-event':'push','x-github-delivery':'test-id','x-hub-signature-256':'sha256='+createHmac('sha256',secret).update(bytes).digest('hex')};assert.equal(verifyPush(bytes,headers,secret,track)!.observedHead,bundle.head);assert.throws(()=>verifyPush(Buffer.from(JSON.stringify({...p,forced:true})),headers,secret,track));assert.throws(()=>verifyPush(bytes,headers,secret,{...track,installationId:10}));assert.equal(verifyPush(bytes,headers,secret,{...track,branch:'develop'}),null);assert.equal(verifyPush(bytes,{...headers,'x-github-event':'pull_request'},secret,track),null);});
test('Renaming a sensitive file cannot bypass source filtering',()=>{review(state,{...bundle,files:[{path:'config.ts',previousPath:'.env',status:'renamed',before:'OLD_SECRET=x',after:'NEW_SECRET=y',patch:'@@ -1 +1 @@\n-OLD_SECRET=x\n+NEW_SECRET=y'}]},noop);});
test('Unrelated changed source cannot authorize a bound component edit',()=>{const b={...bundle,files:[{path:'tooling/api/src/index.ts',status:'modified' as const,before:'stable();\n',after:'stable();\n',patch:''},{path:'unrelated.ts',status:'modified' as const,before:'old();\n',after:'new();\n',patch:'@@ -1 +1 @@\n-old();\n+new();'}]};review(state,b,{decision:'propose',reason:'Unrelated evidence attack',operations:[{op:'update-node',id:'javascript_api',description:'Invented new responsibility',evidence:[{path:'tooling/api/src/index.ts',side:'after',line:1,quote:'stable();'},{path:'unrelated.ts',side:'after',line:1,quote:'new();'}]}]});});
{
 const t=prepareFixture(manifest.fixtures[1],root),originalFetch=globalThis.fetch;let call=0;
 globalThis.fetch=async()=>{call++;if(call===1){t.state.revision++;t.state.project.architecture.nodes[0].description='Concurrent manual edit';return new Response(JSON.stringify({status:'completed',usage:{input_tokens:10,output_tokens:10},output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(noop)}]}]}));}return new Response(JSON.stringify({usage:{input_tokens:10,output_tokens:1},answers:{faithfulness:{choice:'supported',confidence:.99}}}));};
 try{const result=await analyze(t.state,t.bundle,{openai:'test',typesafe:'test'});test('Concurrent edit during provider await invalidates the old analysis',()=>{assert.equal(result.revision,0);assert.throws(()=>accept(t.state,t.bundle,result,{proposalId:result.id,revision:1}));});}finally{globalThis.fetch=originalFetch;}
}
{
 const t=prepareFixture(manifest.fixtures[1],root),originalFetch=globalThis.fetch;let call=0;
 globalThis.fetch=async()=>new Response(JSON.stringify(++call===1?{status:'completed',usage:{input_tokens:10,output_tokens:10},output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(noop)}]}]}:{usage:{input_tokens:10,output_tokens:1},answers:{faithfulness:{choice:'supported',confidence:'garbage'}}}));
 try{const result=await analyze(t.state,t.bundle,{openai:'test',typesafe:'test'});test('Malformed verifier confidence cannot pass the review gate',()=>assert.equal(result.status,'review'));}finally{globalThis.fetch=originalFetch;}
}
console.log(JSON.stringify({passed:tests.length,total:tests.length,tests},null,2));
