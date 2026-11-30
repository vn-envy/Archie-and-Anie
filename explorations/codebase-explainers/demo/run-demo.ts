/* The explainer's demo, run through the REAL code with a scripted fake model (no API key, no spend).
 *
 * Every number a caption or label quotes comes from this run: the 6-line journal the video shows, the two drafts
 * beats 4-6 draw, the phantom part of beat 7, and the fallback branches of beat 8.
 *
 *   cd explorations/codebase-explainers/demo
 *   node --experimental-transform-types --no-warnings --import ./reg.mjs run-demo.ts
 *
 * The worktree has no node_modules, so reg.mjs maps @anthropic-ai/sdk to a stub (stub.mjs): claude.ts is imported by
 * provider.ts but never called here, because the fake models are injected (generateCompact takes a CompactModel,
 * generateWithFallback takes {primary, fallback}). */
import {generateCompact,type CompactModel} from '../../../lib/architecture/generate-compact.ts';
import {generateWithFallback} from '../../../lib/architecture/provider.ts';
import {ProviderUnavailable} from '../../../lib/architecture/model.ts';

/** The journal on screen (beat 3): six lines, line 2 blank. */
export const JOURNAL=[
 '# Shop',
 '',
 'Web app sends orders to the API.',
 'The API saves orders in Postgres.',
 'The API puts jobs on a queue.',
 'A Worker takes jobs off the queue.',
];
const doc=JOURNAL.join('\n');

/** Beat 4: the first draft. Web app cites L3 (real); Cache cites L40 (the journal has 6 lines); the API cites nothing. */
export const FIRST=[
 'title Shop',
 'concept web "Web app" role=actor kind=client domain=software ev=L3 desc="The storefront."',
 'concept cache "Cache" role=resource kind=database domain=software ev=L40 desc="A cache."',
 'rel web -> cache read "reads" ev=L3',
 'concept api "API" role=action kind=service domain=software desc="Takes orders."',
 'rel web -> api request "sends orders" ev=L3',
];
/** Beat 6: the repaired draft. Every part cites a real line; the Worker-to-queue road cites L2, the blank line. */
export const SECOND=[
 'title Shop',
 'concept web "Web app" role=actor kind=client domain=software ev=L3 desc="The storefront."',
 'concept api "API" role=action kind=service domain=software ev=L4 desc="Takes orders."',
 'rel web -> api request "sends orders" ev=L3',
 'concept db "Postgres" role=resource kind=database domain=software ev=L4 desc="Stores orders."',
 'rel api -> db write "saves orders" ev=L4',
 'concept q "Queue" role=resource kind=queue domain=software ev=L5 desc="Holds jobs."',
 'rel api -> q event "puts jobs" ev=L5',
 'concept w "Worker" role=action kind=service domain=software ev=L6 desc="Takes jobs."',
 'rel w -> q read "takes jobs" ev=L2',
];
/** Beat 7: an invented part (the journal never mentions payments) citing L1, a real, non-blank heading, with a road. */
export const PHANTOM=[
 'concept pay "Payments" role=action kind=service domain=software ev=L1 desc="Charges cards."',
 'rel api -> pay request "charges" ev=L1',
];

type Answer=string[]|'refuse';
const fake=(name:string,answers:Answer[],log:{sent:number;asks:any[]})=>({name,rate:{input:1,output:1,cached:1,per:1e6} as any,maxOutput:4000,
 prompt:(numbered:string,repair:any)=>{log.asks.push({numbered,repair});return {text:[numbered,repair?.error??'',repair?.previous??''],body:{}};},
 async *send(_a:any,_m:any,_s:any,final:any){const a=answers[log.sent++];final.tokens={input:100,cached:0,output:50};final.costUsd=0.001;
  if(a==='refuse')throw new ProviderUnavailable('Claude declined this request.','refusal');for(const l of a)yield l;}}) as CompactModel;
const out:Record<string,unknown>={};

// A · beats 3-6: number, ground, fail the structure check, repair once, soften one road
{const log={sent:0,asks:[] as any[]},events:any[]=[];
 const r=await generateCompact(doc,{openai:''},undefined,undefined,e=>events.push(e),fake('lead',[FIRST,SECOND],log));
 out.A={
  numberedFirstLines:log.asks[0].numbered.split('\n').slice(0,3),
  streamedFirstAttempt:events.map(e=>`${e.type}:${e.id??e.title}`),
  repairNote:log.asks[1].repair.error,
  repairCarriesPreviousAnswer:log.asks[1].repair.previous===FIRST.join('\n'),
  attempts:r.usage.attempts,softenedEdges:r.usage.softenedEdges,costUsd:r.usage.costUsd,
  warnings:r.warnings,
  nodes:r.architecture.nodes.map(n=>`${n.label} <- "${n.evidence}"`),
  edges:r.architecture.edges.map(e=>`${e.source}->${e.target}${e.inferred?' (inferred, dashed)':''}`),
 };}
// B · beat 7: the phantom part citing a real heading line is accepted
{const log={sent:0,asks:[] as any[]};
 const r=await generateCompact(doc,{openai:''},undefined,undefined,undefined,fake('lead',[[...SECOND,...PHANTOM]],log));
 const pay=r.architecture.nodes.find(n=>n.label==='Payments');
 out.B={accepted:!!pay,evidence:pay?.evidence,attempts:r.usage.attempts,payEdge:r.architecture.edges.filter(e=>e.target==='pay').map(e=>`${e.source}->${e.target} inferred=${e.inferred}`),warnings:r.warnings};}
// C · beat 8: a refusal skips the repair and goes straight across the street; both bills are added
{const lead={sent:0,asks:[] as any[]},other={sent:0,asks:[] as any[]};
 const r:any=await generateWithFallback(doc,{openai:'x',typesafe:''} as any,AbortSignal.timeout(30000),{primary:(d,k,s,b,e)=>generateCompact(d,k,s,b,e,fake('lead',['refuse',SECOND],lead)),fallback:(d,k,s,b,e)=>generateCompact(d,k,s,b,e,fake('other',[SECOND],other))});
 out.C={leadSends:lead.sent,fallbackUsed:r.fallbackUsed,fallbackPromptHasNote:!!other.asks[0].repair,costUsd:r.usage.costUsd,primaryCostUsd:r.primaryUsage.costUsd};}
// D · beat 8: two invalid answers use both lead attempts, then the fallback runs once
{const lead={sent:0,asks:[] as any[]},other={sent:0,asks:[] as any[]};
 const r:any=await generateWithFallback(doc,{openai:'x',typesafe:''} as any,AbortSignal.timeout(30000),{primary:(d,k,s,b,e)=>generateCompact(d,k,s,b,e,fake('lead',[FIRST,FIRST],lead)),fallback:(d,k,s,b,e)=>generateCompact(d,k,s,b,e,fake('other',[SECOND],other))});
 out.D={leadSends:lead.sent,fallbackSends:other.sent,fallbackUsed:r.fallbackUsed,primaryAttempts:r.primaryUsage.attempts,costUsd:r.usage.costUsd};}
// E · beat 8: once the visitor has left, nothing crosses the street
{const lead={sent:0,asks:[] as any[]},other={sent:0,asks:[] as any[]},ac=new AbortController();let name='';
 try{await generateWithFallback(doc,{openai:'x',typesafe:''} as any,ac.signal,{primary:async(d,k,s,b,e)=>{ac.abort();return generateCompact(d,k,s,b,e,fake('lead',['refuse'],lead));},fallback:(d,k,s,b,e)=>generateCompact(d,k,s,b,e,fake('other',[SECOND],other))});}catch(e:any){name=e.name;}
 out.E={error:name,fallbackSends:other.sent};}

console.log(JSON.stringify(out,null,1));
