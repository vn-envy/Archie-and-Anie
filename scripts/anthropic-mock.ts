import {createServer,type IncomingHttpHeaders} from 'node:http';
import {readFileSync} from 'node:fs';
import type {AddressInfo} from 'node:net';
import {LESSON_MARKER} from '../lib/architecture/lesson-prompt.ts';

/** A local stand-in for the Anthropic Messages API (POST /v1/messages), streamed SSE and plain
 *  JSON as the API documents them, for the official SDK to be pointed at through baseURL. Each
 *  request plays the next scene (the last one repeats). It caches a system prefix the way the API
 *  does: the first request with a breakpoint writes it (reported by TTL in cache_creation, 5m unless
 *  the breakpoint asks for 1h), an identical later prefix reads it. It answers thinking the way each
 *  model does: a 400 for `disabled` on Sonnet 5.5, for `between_tools` on any other model or with
 *  another field beside it, and for either at effort xhigh or max; thinking blocks come only when
 *  thinking is on. It refuses what the 5.5 models refuse: manual thinking budgets, sampling
 *  parameters, an assistant prefill, a `fallbacks` list on Haiku and a forced tool_choice on Sonnet.
 *  Each request's `seen` entry keeps the usage it was answered with. Token
 *  counts are characters/4, which is all a check needs. Half-way through the text a stream can
 *  send an error event (`midError`), end without its final events (`cut:'close'`), lose its
 *  connection (`cut:'destroy'`) or send an event that is not JSON (`garble`); `empty` ends a 200
 *  stream before any event, `noStop` ends one after message_delta without message_stop, and `cut`
 *  also stops a plain JSON answer half-way. `blocks` splits the answer over several text blocks.
 *  `delayMs` waits before each streamed delta, or before a plain JSON answer. `reset` empties the
 *  cache. */
export type Scene={text?:string;blocks?:string[];stop?:string;status?:number;type?:string;message?:string;headers?:Record<string,string>;midError?:string;cut?:'close'|'destroy';garble?:boolean;empty?:boolean;noStop?:boolean;delayMs?:number;output?:number|'max'};
export type Block={type:string;text?:string;source?:unknown;cache_control?:{type:string;ttl?:string}};
export type Body={model:string;stream?:boolean;max_tokens:number;system?:Block[]|string;messages:{role:string;content:Block[]}[];output_config?:{effort?:string};thinking?:{type:string};[k:string]:unknown};
export type Usage={input_tokens:number;cache_creation_input_tokens:number;cache_creation:{ephemeral_5m_input_tokens:number;ephemeral_1h_input_tokens:number};cache_read_input_tokens:number;output_tokens:number};

const sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms));
export async function anthropicMock(){
 const seen:{body:Body;headers:IncomingHttpHeaders;usage?:Usage}[]=[];
 let scenes:Scene[]=[{text:''}];const cache=new Set<string>();
 const server=createServer(async(req,res)=>{
  res.on('error',()=>{});
  let raw='';for await(const c of req)raw+=c;
  if(req.method!=='POST'||req.url!=='/v1/messages'){res.writeHead(404,{'content-type':'application/json'});res.end(JSON.stringify({type:'error',error:{type:'not_found_error',message:'mock'}}));return;}
  const body=JSON.parse(raw) as Body,entry:{body:Body;headers:IncomingHttpHeaders;usage?:Usage}={body,headers:req.headers};seen.push(entry);
  const off=body.thinking?.type==='disabled'||body.thinking?.type==='between_tools',high=/^(xhigh|max)$/.test(body.output_config?.effort??''),sonnet=body.model==='claude-sonnet-5-5';
  const refused=body.thinking?.type==='disabled'&&sonnet?'"thinking.type.disabled" is not supported for this model. Use "thinking.type.between_tools" for the lowest thinking setting.'
   :body.thinking?.type==='between_tools'&&!sonnet?'"thinking.type.between_tools" is not supported for this model.':body.thinking?.type==='between_tools'&&Object.keys(body.thinking).length>1?'thinking: Extra inputs are not permitted.'
   :off&&high?`output_config.effort '${body.output_config?.effort}' is not supported when thinking is disabled on this model.`:body.thinking?.type==='enabled'?'"thinking.type.enabled" is not supported for this model. Use "thinking.type.adaptive" and "output_config.effort" to control thinking behavior.'
   :['temperature','top_p','top_k'].some(k=>k in body)?'Sampling parameters are not supported for this model.':body.messages?.at(-1)?.role==='assistant'?'This model does not support assistant message prefill. The conversation must end with a user message.'
   :'fallbacks' in body&&!sonnet?'fallbacks: Extra inputs are not permitted.':sonnet&&/^(any|tool)$/.test((body.tool_choice as {type?:string}|undefined)?.type??'')?'tool_choice: type "tool" and "any" are not supported for this model.':'';
  if(refused){res.writeHead(400,{'content-type':'application/json'});res.end(JSON.stringify({type:'error',error:{type:'invalid_request_error',message:refused}}));return;}
  const scene=scenes.length>1?scenes.shift()!:scenes[0];
  if(scene.status){res.writeHead(scene.status,{'content-type':'application/json','request-id':'req_mock',...scene.headers});res.end(JSON.stringify({type:'error',error:{type:scene.type,message:scene.message??'mock'}}));return;}
  const system=Array.isArray(body.system)?body.system:[],mark=system.findIndex(b=>b.cache_control),ttl=mark>=0&&system[mark].cache_control?.ttl==='1h'?'1h':'5m';
  let writes=0,reads=0;
  if(mark>=0){const prefix=JSON.stringify({model:body.model,ttl,system:system.slice(0,mark+1).map(b=>({type:b.type,text:b.text}))}),tokens=Math.ceil(prefix.length/4);if(tokens>=512){if(cache.has(prefix))reads=tokens;else{cache.add(prefix);writes=tokens;}}}
  const plain=Math.ceil(JSON.stringify(body.messages).length/4)+(mark<0?Math.ceil(JSON.stringify(body.system??'').length/4):0);
  const parts=scene.blocks??[scene.text??''],text=parts.join(''),stop=scene.stop??'end_turn',output=scene.output==='max'?body.max_tokens:scene.output??Math.ceil(text.length/4)+40;
  const usage:Usage={input_tokens:plain,cache_creation_input_tokens:writes,cache_creation:{ephemeral_5m_input_tokens:ttl==='5m'?writes:0,ephemeral_1h_input_tokens:ttl==='1h'?writes:0},cache_read_input_tokens:reads,output_tokens:output};entry.usage=usage;
  const message={id:'msg_mock',type:'message',role:'assistant',model:body.model,content:parts.map(t=>({type:'text',text:t})),stop_reason:stop,stop_sequence:null,usage};
  if(!body.stream){
   if(scene.delayMs)await sleep(scene.delayMs);if(res.destroyed)return;
   const json=JSON.stringify(message);res.writeHead(200,{'content-type':'application/json','content-length':String(Buffer.byteLength(json))});
   if(scene.cut){res.write(json.slice(0,json.length/2));await sleep(100);if(scene.cut==='destroy')res.destroy();else res.end();return;}
   res.end(json);return;
  }
  res.writeHead(200,{'content-type':'text/event-stream'});
  if(scene.empty){res.end();return;}
  const send=(event:string,data:unknown)=>{if(!res.destroyed&&!res.writableEnded)res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);};
  send('message_start',{type:'message_start',message:{...message,content:[],stop_reason:null,usage:{...usage,output_tokens:1}}});
  // Adaptive thinking comes first (and between text blocks) and, with display omitted, carries only a signature.
  const thinking=(index:number)=>{send('content_block_start',{type:'content_block_start',index,content_block:{type:'thinking',thinking:'',signature:''}});send('content_block_delta',{type:'content_block_delta',index,delta:{type:'signature_delta',signature:'mock-signature'}});send('content_block_stop',{type:'content_block_stop',index});};
  let index=0,sent=0;if(!off)thinking(index++);
  for(const part of parts){
   if(index>1&&!off)thinking(index++);
   send('content_block_start',{type:'content_block_start',index,content_block:{type:'text',text:''}});
   // Deltas deliberately split lines mid-way, as a real stream does.
   for(let i=0;i<part.length;i+=37){
    if((scene.midError||scene.cut||scene.garble)&&sent>=text.length/2){
     if(scene.midError)send('error',{type:'error',error:{type:scene.midError,message:'mock'}});
     if(scene.garble)res.write('event: content_block_delta\ndata: {"type":"content_block_delta","index":\n\n');
     // Let what was sent reach the client before the connection goes.
     await sleep(100);if(scene.cut==='destroy')res.destroy();else res.end();
     return;
    }
    send('content_block_delta',{type:'content_block_delta',index,delta:{type:'text_delta',text:part.slice(i,i+37)}});sent+=part.slice(i,i+37).length;
    if(scene.delayMs)await sleep(scene.delayMs);
    if(res.destroyed)return;
   }
   send('content_block_stop',{type:'content_block_stop',index});index++;
  }
  send('message_delta',{type:'message_delta',delta:{stop_reason:stop,stop_sequence:null},usage:{output_tokens:output}});
  if(!scene.noStop)send('message_stop',{type:'message_stop'});res.end();
 });
 await new Promise<void>(r=>server.listen(0,'127.0.0.1',r));
 return {baseURL:`http://127.0.0.1:${(server.address() as AddressInfo).port}`,seen,
  play(next:Scene[]){scenes=next;seen.length=0;},
  /** Forgets every cached prefix, for a check that must start cold whatever ran before it. */
  reset(){cache.clear();},
  close(){server.closeAllConnections();server.close();}};
}

/** Lessons (WS-F) against the mock: whether a request is a lesson draft (its system prompt starts with the marker), and
 *  the scenes a lesson plays, from scripts/fixtures/lesson/. `draft` answers the plain JSON draft call with the vaccine
 *  script and `extract` streams the compact IR that cites it, at the output sizes check-claude section 30 projects the
 *  lesson's cost with (400 and 900 tokens); `thin` is a draft too short to use and `invalid` an extraction that fails
 *  validation (one concept, no relation). The live lesson eval's slips, each on that IR: `bareDomain` writes
 *  `domain health` on every concept, `relationWord` begins every relation `relation`, and `noEv` leaves ev off every
 *  concept (its relations keep theirs). */
export const isLessonDraft=(b:Body)=>Array.isArray(b.system)&&!!b.system[0]?.text?.startsWith(LESSON_MARKER);
export function lessonScenes(dir='scripts/fixtures/lesson'){
 const read=(f:string)=>readFileSync(`${dir}/${f}`,'utf8');
 const draft=read('vaccine.draft.txt'),ir=read('vaccine.ir'),invalid=read('invalid.ir'),topic=read('vaccine.topic.txt').trim();
 const slip=(text:string):Scene=>({text,output:900});
 return {topic,draftText:draft,irText:ir,invalidText:invalid,draft:{text:draft,output:400} as Scene,extract:{text:ir,output:900} as Scene,thin:{text:'Vaccines help.'} as Scene,invalid:{text:invalid} as Scene,
  bareDomain:slip(ir.replace(/\bdomain=(\w+)/g,'domain $1')),relationWord:slip(ir.replace(/^rel /gm,'relation ')),noEv:slip(ir.replace(/^(concept .*?) ev=L\d+/gm,'$1'))};
}
