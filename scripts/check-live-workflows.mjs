import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {continuousFlows} from '../lib/architecture/flows.ts';
import {completeTours} from '../lib/ir/tours.ts';
import {sample} from '../lib/architecture/sample.ts';
import {generateWithFallback} from '../lib/architecture/provider.ts';
import {generateArchitectureViaDeepSeek} from '../lib/architecture/generate-deepseek.ts';
import {renderHtml} from '../lib/architecture/render.ts';
const a={...sample,flows:[{id:'branch',label:'Branch',description:'',edgeIds:['upload','save','enqueue','consume','write','complete','notify_browser']}]};
const fixed=continuousFlows(a);assert.deepEqual(fixed.edges,a.edges);assert.deepEqual(continuousFlows(fixed),fixed);assert(fixed.flows.some(f=>f.edgeIds.join(',')==='upload,enqueue,consume,complete,notify_browser'));for(const f of fixed.flows)for(let i=1;i<f.edgeIds.length;i++)assert.equal(a.edges.find(e=>e.id===f.edgeIds[i-1]).target,a.edges.find(e=>e.id===f.edgeIds[i]).source);
const usage={model:'test',inputTokens:1,cachedTokens:0,outputTokens:1,costUsd:.01,latencyMs:1,attempts:1,softenedEdges:0};
const result=await generateWithFallback('x'.repeat(100),{deepseek:'test',typesafe:'test',openai:'test'},new AbortController().signal,{primary:async()=>{throw Object.assign(new Error('failed'),{usage})},fallback:async()=>({architecture:a,usage})});assert.equal(result.usage.costUsd,.02);assert.equal(result.fallbackUsed,true);
// The model's connected tours are kept first; planned tours then cover what they missed.
assert.deepEqual(result.architecture,completeTours(fixed));assert.deepEqual(result.architecture.flows.slice(0,fixed.flows.length),fixed.flows);assert.deepEqual(result.architecture.edges,a.edges);
const controller=new AbortController();controller.abort();let fallback=false;await assert.rejects(()=>generateWithFallback('x'.repeat(100),{deepseek:'test',typesafe:'test',openai:'test'},controller.signal,{primary:async()=>{throw Error()},fallback:async()=>{fallback=true}}));assert(!fallback);
// Reproduce an empty 16k response followed by a valid schema answer; no live network here.
const originalFetch=globalThis.fetch,bodies=[];const parsed={title:'Example',summary:'Example',nodes:[{id:'a',label:'Alpha',kind:'client',icon:'client',description:'Client',evidence:1},{id:'b',label:'Beta',kind:'service',icon:'service',description:'Server',evidence:2}],edges:[{id:'e',source:'a',target:'b',label:'Calls',kind:'request',evidence:3,inferred:false}],boundaries:[],flows:[],notes:[]};
globalThis.fetch=async(url,options)=>{bodies.push(JSON.parse(options.body));return Response.json({usage:{prompt_tokens:100,completion_tokens:bodies.length===1?16000:500},choices:[{finish_reason:bodies.length===1?'length':'stop',message:{content:bodies.length===1?'':JSON.stringify(parsed)}}]})};
try{const r=await generateArchitectureViaDeepSeek('Alpha is the frontend application and serves users.\nBeta is the server application.\nAlpha calls Beta for every incoming request.',{deepseek:'test',typesafe:'test'});assert.equal(bodies.length,2);assert.equal(bodies[1].reasoning_effort,'low');assert.equal(r.usage.outputTokens,16500);assert.equal(r.architecture.nodes.length,2);}finally{globalThis.fetch=originalFetch;}
const footer=renderHtml({...sample,flows:[{...sample.flows[0],id:'short',label:'Short tour',edgeIds:['upload']},{...sample.flows[0],id:'long',label:'Long tour'}]});assert(footer.includes('Document processing · Long tour'));
const manifest=JSON.parse(await readFile('public/showcase/manifest.json','utf8'));assert.equal(manifest.length,9);for(const e of manifest){const {architecture}=JSON.parse(await readFile(`public/examples/${e.id}.json`,'utf8'));assert.deepEqual(continuousFlows(architecture),architecture);}
console.log('PASS: connected branch prefixes, idempotence, graph preservation, fallback costs, abort, empty-budget retry, export caption, nine examples.');
