/** Independent experiment contract checks. All transport is mocked; no credentials are read. */
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Api,API_LIMITS,type Call} from './api';
import {packet,generate,verify,runCase,WIRE_SCHEMA,type Case} from './semantic';
import {project} from '../../../lib/studio/project';
import type {Answer} from '../../../lib/sync/model';

const passed:string[]=[],failed:{name:string;error:string}[]=[];
async function test(name:string,fn:()=>unknown){try{await fn();passed.push(name);}catch(e){failed.push({name,error:(e as Error).message});}}
const forbidden='GOLD_LABEL_MUST_NEVER_REACH_A_PROVIDER';
const before='if admin: db.read(key)',after='db.read(key)';
const c:Case={id:'offline-audit',repository:'audit/local',title:forbidden,url:'',category:forbidden,split:'heldout',expected:{claim:forbidden},reviewStatus:forbidden,state:{version:1,repository:'audit/local',branch:'main',checkpoint:'a'.repeat(40),revision:0,scope:'Database reads and their guards.',project:project({title:'Read workflow',summary:'Reads stored data.',nodes:[{id:'app',label:'App',kind:'service',description:'Reads stored data.',evidence:before},{id:'db',label:'Database',kind:'database',description:'Stores data.',evidence:before}],edges:[{id:'read',source:'app',target:'db',label:'Read when admin',kind:'storage',inferred:false,evidence:before}],boundaries:[],flows:[{id:'story',label:'Read data',description:'An administrator can read stored data.',edgeIds:['read']}],notes:[]}),bindings:[{nodeId:'app',paths:['reader.py']},{nodeId:'db',paths:['reader.py']}],lockedNodeIds:[],lockedEdgeIds:[],semantics:{edges:{read:{action:'read',condition:'admin'}},flows:{story:{steps:[{edgeId:'read',action:'read',condition:'admin'}]}}}},bundle:{repository:'audit/local',base:'a'.repeat(40),head:'b'.repeat(40),complete:true,ancestor:true,files:[{path:'reader.py',status:'modified',before:before+'\n',after:after+'\n',patch:'@@ -1 +1 @@\n-'+before+'\n+'+after}]}};
const p=packet(c),noop:Answer={decision:'unchanged',reason:'Offline transport fixture.',operations:[]};
const call:Call={id:'offline',tag:'offline',provider:'luna',startedAt:'2026-09-27T00:00:00Z',elapsedMs:1,model:'offline',attempt:1,costUsd:.001,costComplete:true};
function mockGenerate(value:unknown,provider:'luna'|'deepseek'='luna',capture?:(body:any)=>void):Api{
 return {call:async (_provider:unknown,body:unknown)=>{capture?.(body);const text=typeof value==='string'?value:JSON.stringify(value);return {data:provider==='luna'?{status:'completed',output:[{content:[{type:'output_text',text}]}]}:{choices:[{finish_reason:'stop',message:{content:text}}]},calls:[call]};}} as unknown as Api;
}
function checker(edit:(answers:any,body:any)=>void=()=>{}):Api{
 return {call:async(_provider:unknown,body:any)=>{const answers=Object.fromEntries(Object.keys(body.questions).map(id=>[id,{choice:'supported',confidence:.99}]));edit(answers,body);return {data:{answers},calls:[call]};}} as unknown as Api;
}
async function checkWith(edit:(answers:any,body:any)=>void){return verify(checker(edit),c,p,noop,c.state.project,'offline','atomic',c.state.semantics);}

await test('Generator packets exclude hidden expected labels and review metadata',async()=>{
 for(const provider of ['luna','deepseek'] as const)await generate(mockGenerate(noop,provider,body=>assert.ok(!JSON.stringify(body).includes(forbidden))),c,p,provider,null,'offline');
});
await test('Paired generators receive identical source and instruction messages',async()=>{
 const bodies:any[]=[];for(const provider of ['luna','deepseek'] as const)await generate(mockGenerate(noop,provider,body=>bodies.push(body)),c,p,provider,{answers:{sufficiency:{choice:'sufficient',confidence:.9}}},'offline');
 assert.deepEqual(bodies[0].input,bodies[1].messages);
});
await test('Explicit clear is distinct from null meaning omission',async()=>{
 const raw={decision:'propose',reason:'The guard was removed.',operations:[{op:'update-edge',id:'read',source:null,target:null,label:'Read stored value',kind:null,inferred:null,action:null,condition:'__clear__',evidence:['f0_after_1']}]};
 for(const provider of ['luna','deepseek'] as const){const result=await generate(mockGenerate(raw,provider),c,p,provider,null,'offline');const op:any=result.answer.operations[0];assert.equal(op.condition,null);assert.equal(Object.hasOwn(op,'action'),false);}
});
await test('Reserved clear action is offered only on update-edge wire operations',()=>{
 const operations=WIRE_SCHEMA.properties.operations.items.anyOf;
 for(const op of operations){if(!op.properties.action)continue;assert.equal(JSON.stringify(op.properties.action).includes('__clear__'),op.properties.op.const==='update-edge');}
});
await test('Reserved condition sentinel cannot become add-edge metadata',async()=>{
 const raw={decision:'propose',reason:'Offline malformed fixture.',operations:[{op:'add-edge',id:'new',source:'app',target:'db',label:'Read stored value',kind:'storage',inferred:false,action:'read',condition:'__clear__',evidence:['f0_after_1']}]};
 await assert.rejects(()=>generate(mockGenerate(raw),c,p,'luna',null,'offline'));
});
await test('Generator parse failures retain their billed call',async()=>{
 await assert.rejects(()=>generate(mockGenerate('{'),c,p,'luna',null,'offline'),(e:any)=>e.calls?.[0]===call);
});
await test('Unknown citation references retain calls and fail closed',async()=>{
 await assert.rejects(()=>generate(mockGenerate({decision:'propose',reason:'Offline invalid evidence.',operations:[{op:'update-node',id:'app',description:'Reads.',evidence:['invented']}] }),c,p,'luna',null,'offline'),(e:any)=>e.calls?.[0]===call);
});
await test('No-change requires completeness and final-graph checks',async()=>{
 await checkWith((_answers,body)=>{assert.ok(body.questions.completeness);assert.ok(body.questions['final-graph']);});
});
await test('A missing expected downstream check holds the result',async()=>{
 assert.equal((await checkWith(answers=>{delete answers.completeness;})).passed,false);
});
await test('Confidence threshold is inclusive at .75 and rejects lower values',async()=>{
 assert.equal((await checkWith(answers=>{answers.completeness.confidence=.75;})).passed,true);
 assert.equal((await checkWith(answers=>{answers.completeness.confidence=.749999;})).passed,false);
});
await test('Unsupported, uncertain and malformed probabilities never clear a result',async()=>{
 for(const a of [{choice:'unsupported',confidence:1},{choice:'uncertain',confidence:1},{choice:'supported',confidence:'1'},{choice:'supported',confidence:1.1}])assert.equal((await checkWith(answers=>{answers.completeness=a;})).passed,false);
});
await test('Downstream sees final semantic metadata and never sees gold labels',async()=>{
 await checkWith((_answers,body)=>{assert.deepEqual(body.state.finalSemantics,c.state.semantics);assert.ok(!JSON.stringify(body).includes(forbidden));assert.equal(Object.hasOwn(body.state,'upstream'),false);});
});
await test('Rejected no-change semantics cannot advance the checkpoint',async()=>{
 const api={call:async(provider:unknown,body:any)=>provider==='luna'?mockGenerate(noop).call('luna',body,'offline'):checker(answers=>{answers.completeness={choice:'unsupported',confidence:.99};}).call('typesafe',body,'offline')} as unknown as Api;
 const result=await runCase(api,c,p,'luna',null,'offline');assert.equal(result.status,'review');assert.equal(Object.hasOwn(result,'accepted'),false);assert.equal(c.state.checkpoint,'a'.repeat(40));
});

// Bypass the credential-reading constructor. In-memory save and fetch stubs are
// always restored; this suite never invokes the real fetch implementation.
function transport(persist=false){const api=Object.create(Api.prototype) as Api;api.calls=[];api.keys={luna:'offline',deepseek:'offline',typesafe:'offline'};api.capUsd=15;if(!persist)(api as any).save=(record:Call)=>{const index=api.calls.findIndex(c=>c.id===record.id);if(index<0)api.calls.push(record);else api.calls[index]=record;};return api;}
const originalFetch=globalThis.fetch;
try{
 await test('Non-JSON 502 errors retry and retain both transport records',async()=>{
  const api=transport();let n=0;globalThis.fetch=(async()=>++n===1?new Response('<html>Bad gateway</html>',{status:502}):Response.json({model:'offline',status:'completed',output:[],usage:{input_tokens:20,output_tokens:5}})) as typeof fetch;
  const result=await api.call('luna',{model:'offline'},'offline',true);assert.equal(n,2);assert.equal(result.calls.length,2);assert.equal(result.calls[0].costComplete,false);
 });
 await test('Spend-cap rejection retains an already billed failed attempt',async()=>{
  const api=transport();api.capUsd=.01;let n=0;globalThis.fetch=(async()=>{n++;return Response.json({error:{message:'Temporary failure'},usage:{input_tokens:1_000_000,output_tokens:0}},{status:503});}) as typeof fetch;
  await assert.rejects(()=>api.call('luna',{model:'offline'},'offline',true),(e:any)=>/spend cap/.test(e.message)&&e.calls?.length===1&&e.calls[0].costUsd===.1);assert.equal(n,1);
 });
 await test('Luna costs include uncached, cached, cache-write and output tokens',async()=>{
  const api=transport();globalThis.fetch=(async()=>Response.json({model:'offline',status:'completed',output:[],usage:{input_tokens:1_000_000,input_tokens_details:{cached_tokens:200_000,cache_write_tokens:100_000},output_tokens:2_000_000}})) as typeof fetch;
  const result=await api.call('luna',{model:'offline'},'offline');assert.ok(Math.abs(result.calls[0].costUsd-1.0845)<1e-12);assert.equal(result.calls[0].costComplete,true);
 });
 await test('Missing usage counts cannot be reported as a complete zero cost',async()=>{
  const api=transport();globalThis.fetch=(async()=>Response.json({model:'offline',status:'completed',output:[],usage:{}})) as typeof fetch;
  const result=await api.call('luna',{model:'offline'},'offline');assert.equal(result.calls[0].costComplete,false);
 });
 await test('Negative, fractional, nonnumeric and overcounted usage stays unknown',async()=>{
  for(const usage of [{input_tokens:-1,output_tokens:1},{input_tokens:1.5,output_tokens:1},{input_tokens:'1',output_tokens:1},{input_tokens:1,output_tokens:null},{input_tokens:10,output_tokens:1,input_tokens_details:{cached_tokens:8,cache_write_tokens:3}}]){
   const api=transport();globalThis.fetch=(async()=>Response.json({model:'offline',status:'completed',output:[],usage})) as typeof fetch;
   const result=await api.call('luna',{model:'offline'},'offline');assert.equal(result.calls[0].costComplete,false);assert.equal(result.calls[0].costUsd,0);
  }
 });
 await test('TypeSafe input-only usage is priced completely',async()=>{
  const api=transport();globalThis.fetch=(async()=>Response.json({model:'offline',answers:{},usage:{input_tokens:1_000_000}})) as typeof fetch;
  const result=await api.call('typesafe',{model:'offline'},'offline');assert.equal(result.calls[0].costComplete,true);assert.equal(result.calls[0].costUsd,.042);
 });
 await test('Dispatch is durably pending before fetch and finalized once at the same ID',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'sync-api-audit-'));
  try{
   const api=transport(true);api.out=dir;let dispatchedId='';globalThis.fetch=(async()=>{const files=readdirSync(dir);assert.equal(files.length,1);const pending=JSON.parse(readFileSync(join(dir,files[0]),'utf8'));assert.equal(pending.ledgerState,'pending');assert.equal(pending.costComplete,false);dispatchedId=pending.id;return Response.json({model:'offline',status:'completed',output:[],usage:{input_tokens:1_000_000,output_tokens:0}});}) as typeof fetch;
   const result=await api.call('luna',{model:'offline'},'offline');const files=readdirSync(dir);assert.equal(files.length,1);const finished=JSON.parse(readFileSync(join(dir,files[0]),'utf8'));assert.equal(finished.id,dispatchedId);assert.equal(finished.ledgerState,'finished');assert.equal(finished.costComplete,true);assert.equal(api.calls.length,1);assert.equal(result.calls.length,1);assert.equal(api.spent,.1);
  } finally {rmSync(dir,{recursive:true,force:true});}
 });
 await test('A failed pending journal prevents network dispatch',async()=>{
  const api=transport();let dispatched=false;(api as any).save=()=>{throw Error('Offline simulated journal failure');};globalThis.fetch=(async()=>{dispatched=true;throw Error('Unexpected dispatch');}) as typeof fetch;
  await assert.rejects(()=>api.call('luna',{model:'offline'},'offline'),/journal failure/);assert.equal(dispatched,false);
 });
 await test('Finalization failures preserve the incurred call and known charge',async()=>{
  const api=transport();let saves=0;(api as any).save=(record:Call)=>{if(++saves===1)api.calls.push(record);else throw Error('Offline simulated disk failure');};globalThis.fetch=(async()=>Response.json({model:'offline',status:'completed',output:[],usage:{input_tokens:1_000_000,output_tokens:0}})) as typeof fetch;
  await assert.rejects(()=>api.call('luna',{model:'offline'},'offline'),(e:any)=>/finalization failed/.test(e.message)&&e.calls?.length===1&&e.calls[0].costUsd===.1);
 });
 await test('Oversized downstream state is held before transport',async()=>{
  const api=transport();globalThis.fetch=(async()=>{throw Error('Unexpected transport invocation');}) as typeof fetch;
  await assert.rejects(()=>api.call('typesafe',{model:'offline',state:{text:'x'.repeat(API_LIMITS.maxStateChars+1)},questions:{}},'offline'),/bounded context/);assert.equal(api.calls.length,0);
 });
} finally {globalThis.fetch=originalFetch;}
console.log(JSON.stringify({passed:passed.length,failed:failed.length,tests:passed,failures:failed,scope:'Offline mocked contract checks; not model accuracy or a live transport test.'},null,2));
if(failed.length)process.exitCode=1;
