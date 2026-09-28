import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {continuousFlows} from '../lib/architecture/flows.ts';
import {completeTours} from '../lib/ir/tours.ts';
import {sample} from '../lib/architecture/sample.ts';
import {generateWithFallback} from '../lib/architecture/provider.ts';
import {generateArchitectureViaLuna} from '../lib/architecture/generate-luna.ts';
import {renderHtml} from '../lib/architecture/render.ts';
const a={...sample,flows:[{id:'branch',label:'Branch',description:'',edgeIds:['upload','save','enqueue','consume','write','complete','notify_browser']}]};
const fixed=continuousFlows(a);assert.deepEqual(fixed.edges,a.edges);assert.deepEqual(continuousFlows(fixed),fixed);assert(fixed.flows.some(f=>f.edgeIds.join(',')==='upload,enqueue,consume,complete,notify_browser'));for(const f of fixed.flows)for(let i=1;i<f.edgeIds.length;i++)assert.equal(a.edges.find(e=>e.id===f.edgeIds[i-1]).target,a.edges.find(e=>e.id===f.edgeIds[i]).source);
const usage={model:'test',inputTokens:1,cachedTokens:0,outputTokens:1,costUsd:.01,latencyMs:1,attempts:1,softenedEdges:0};
const result=await generateWithFallback('x'.repeat(100),{openai:'test',typesafe:'test'},new AbortController().signal,{primary:async()=>{throw Object.assign(new Error('failed'),{usage})},fallback:async()=>({architecture:a,usage})});assert.equal(result.usage.costUsd,.02);assert.equal(result.fallbackUsed,true);
// The model's connected tours are kept first; planned tours then cover what they missed.
assert.deepEqual(result.architecture,completeTours(fixed));assert.deepEqual(result.architecture.flows.slice(0,fixed.flows.length),fixed.flows);assert.deepEqual(result.architecture.edges,a.edges);
const controller=new AbortController();controller.abort();let fallback=false;await assert.rejects(()=>generateWithFallback('x'.repeat(100),{openai:'test',typesafe:'test'},controller.signal,{primary:async()=>{throw Error()},fallback:async()=>{fallback=true}}));assert(!fallback);
// An answer that ran out of room before any text stops at once; a strict-schema answer validates. No live network.
const originalFetch=globalThis.fetch,bodies=[];const parsed={title:'Example',summary:'Example',nodes:[{id:'a',label:'Alpha',kind:'client',icon:'client',description:'Client',evidence:1},{id:'b',label:'Beta',kind:'service',icon:'service',description:'Server',evidence:2}],edges:[{id:'e',source:'a',target:'b',label:'Calls',kind:'request',evidence:3,inferred:false}],boundaries:[],flows:[],notes:[]};
globalThis.fetch=async(url,options)=>{bodies.push(JSON.parse(options.body));const empty=bodies.length===1;return Response.json({status:empty?'incomplete':'completed',incomplete_details:empty?{reason:'max_output_tokens'}:null,usage:{input_tokens:100,output_tokens:empty?9000:500},output:empty?[]:[{type:'message',content:[{type:'output_text',text:JSON.stringify(parsed)}]}]})};
const doc='Alpha is the frontend application and serves users.\nBeta is the server application.\nAlpha calls Beta for every incoming request.';
try{await assert.rejects(()=>generateArchitectureViaLuna(doc,{openai:'test',typesafe:''}),e=>/too dense/.test(e.message)&&e.usage?.outputTokens===9000);assert.equal(bodies.length,1);
 const r=await generateArchitectureViaLuna(doc,{openai:'test',typesafe:''});assert.equal(bodies[1].model,'gpt-6-luna');assert.equal(bodies[1].text.format.strict,true);assert.equal(r.architecture.nodes.length,2);}finally{globalThis.fetch=originalFetch;}
const footer=renderHtml({...sample,flows:[{...sample.flows[0],id:'short',label:'Short tour',edgeIds:['upload']},{...sample.flows[0],id:'long',label:'Long tour'}]});assert(footer.includes('Document processing · Long tour'));
const manifest=JSON.parse(await readFile('public/showcase/manifest.json','utf8'));assert.equal(manifest.length,9);for(const e of manifest){const {architecture}=JSON.parse(await readFile(`public/examples/${e.id}.json`,'utf8'));assert.deepEqual(continuousFlows(architecture),architecture);}
console.log('PASS: connected branch prefixes, idempotence, graph preservation, fallback costs, abort, out-of-room stop, strict schema, export caption, nine examples.');
