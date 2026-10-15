/** Keep long model calls alive through proxies. `build` events carry each grounded component and
 *  connection as the extractor writes it, so the studio can draw the diagram while it is being
 *  made; the final `result` event is still the only one the client trusts.
 *
 *  A visitor who leaves (a closed tab, a refresh, a dropped connection) aborts `signal`. The runtime
 *  notices at the next write: the request's own signal fires on the first one (the enable_request_signal
 *  flag), the stream's cancel on the one after. The heartbeat is short so that is a second or two, and
 *  the run is handed to `keepAlive` (the Worker's waitUntil), so the runtime lets it finish its catch and
 *  finally, which release the credit and record the job, rather than dropping it at that write. */
export const HEARTBEAT_MS=2000;
export function generationStream(run:(signal:AbortSignal,build:(event:unknown)=>void)=>Promise<unknown>,requestSignal:AbortSignal,keepAlive?:(work:Promise<unknown>)=>void){
 const abort=new AbortController(),encoder=new TextEncoder();
 let stopped=false,timer:ReturnType<typeof setInterval>|undefined;
 const signal=AbortSignal.any([abort.signal,requestSignal]);
 return new Response(new ReadableStream<Uint8Array>({
  start(controller){
   // A stream the runtime has already torn down only stops the heartbeat; it never throws into the run.
   const send=(value:string)=>{if(stopped)return;try{controller.enqueue(encoder.encode(value));}catch{stopped=true;}};
   send(': working\n\n');
   timer=setInterval(()=>send(': working\n\n'),HEARTBEAT_MS);
   const work=(async()=>{
    try{const result=await run(signal,event=>send(`event: build\ndata: ${JSON.stringify(event)}\n\n`));send(`event: result\ndata: ${JSON.stringify(result)}\n\n`);}
    catch{send('event: result\ndata: {"error":"Generation was interrupted. Please retry the same document."}\n\n');}
    finally{clearInterval(timer);if(!stopped){stopped=true;try{controller.close();}catch{}}}
   })();
   keepAlive?.(work);
  },
  cancel(){stopped=true;clearInterval(timer);abort.abort();},
 }),{headers:{'Content-Type':'text/event-stream','Cache-Control':'no-store, no-transform','X-Content-Type-Options':'nosniff','X-Accel-Buffering':'no'}});
}

/** Handles fresh streamed jobs and ordinary JSON responses (validation errors and replays). */
export async function readGeneration<E=unknown>(response:Response,onBuild?:(event:E)=>void):Promise<any>{
 if(!response.headers.get('content-type')?.includes('text/event-stream')){
  if(!response.headers.get('content-type')?.includes('application/json'))throw new Error('The connection was interrupted. Retry this document to check the same generation.');
  return response.json();
 }
 const reader=response.body?.getReader();if(!reader)throw new Error('Generation returned no response.');
 const decoder=new TextDecoder();let buffer='';
 try{
  for(;;){
   const {value,done}=await reader.read();buffer+=decoder.decode(value,{stream:!done});
   if(buffer.length>2_000_000)throw new Error('Generation response is too large.');
   let at:number;
   while((at=buffer.indexOf('\n\n'))>=0){
    const event=buffer.slice(0,at);buffer=buffer.slice(at+2);
    if(event.startsWith('event: result\n'))return JSON.parse(event.slice(event.indexOf('data: ')+6));
    // A malformed or late build event only costs the preview; the result stays authoritative.
    if(event.startsWith('event: build\n')&&onBuild){try{onBuild(JSON.parse(event.slice(event.indexOf('data: ')+6)));}catch{}}
   }
   if(done)throw new Error('The connection was interrupted. Retry this document to check the same generation.');
  }
 }finally{reader.releaseLock();}
}
