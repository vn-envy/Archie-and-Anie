import {KINDS,EDGE_KINDS,type Usage} from './model.ts';
import {catalog,iconIds} from './icon-catalog.ts';
import {estimateTokens,type SpendBudget} from './budget.ts';

/** Verification layer for the full-graph extraction path.
 *
 *  GPT-6 Luna answers under a strict JSON Schema, so an off-enum value cannot come back; the
 *  kind repair below is kept for any answer that did not come through the schema. What a schema
 *  cannot rule out is a component citing a line that does not exist. Jev's Choice primitive turns
 *  that into a selection over real candidate lines rather than a generated number, and cannot
 *  return a value outside its own option set. Both are repairs of a claim, so both are reported,
 *  never silent. */
export const VERIFY_MODEL='jev-latest';
export const VERIFY_ENDPOINT='https://api.typesafe.ai/v1/systemone';
/** Jev bills input only; output tokens are free. */
export const VERIFY_PRICING={input:0.042,output:0,per:1_000_000,verified:'2026-09-25',url:'https://docs.typesafe.ai/models'};
export const verifyCost=(input:number)=>input*VERIFY_PRICING.input/VERIFY_PRICING.per;
/** Below this the chosen line is treated as no answer. A component dropped for want of evidence
 *  is a smaller loss than one that cites a line chosen on a coin flip. */
export const MIN_CONFIDENCE=0.5;
const MAX_CANDIDATES=8;

const EDGE_MEANING:Record<string,string>={
 request:'A caller invoking a receiver and waiting on its answer.',
 event:'A producer emitting an event, or a documented workflow handover or state transition.',
 transfer:'Physical material, goods or energy moving from its source to its recipient. Not an API call or a recorded measurement.',
 dependency:'One component depending on another that it uses, imports or is built upon.',
 storage:'Reading or writing data that is kept.',
};

export type Repair={field:'kind'|'evidence';subject:string;was:string;now:string;confidence:number};
export type VerifyReport={repairs:Repair[];dropped:string[];asked:number;usage:Usage};

type Answer={choice?:string;confidence?:number};

/** TypeSafe is never required (generate-luna.ts goes on unverified without it). Each call is held to
 *  VERIFY_CALL_MS rather than a minute, and after a failure verification is skipped for VERIFY_PAUSE_MS,
 *  so an outage costs one short wait for this isolate, not a wait on every generation. */
export const VERIFY_CALL_MS=15000,VERIFY_PAUSE_MS=60000;
let verifyDownUntil=0;
export const verifierDown=()=>Date.now()<verifyDownUntil;
export function verifierFailed(error:unknown){
 verifyDownUntil=Date.now()+VERIFY_PAUSE_MS;
 const status=(error as {status?:number})?.status??null,name=(error as {name?:string})?.name||'Error';
 // An account problem (key or billing) is the owner's to fix; anything else is a passing outage.
 if(status===401||status===402)console.error({event:'provider_account',provider:'typesafe',status});
 else console.warn({event:'verification_skipped',provider:'typesafe',name,status,pauseMs:VERIFY_PAUSE_MS});
}

/** A failed call carries what the calls before it billed (`verifyUsage`), so the generation still records that cost. */
const billed=(e:unknown,usage:Usage)=>Object.assign(e instanceof Error?e:new Error(String(e)),{verifyUsage:usage});

async function askJev(state:unknown,questions:Record<string,unknown>,key:string,usage:Usage,signal?:AbortSignal,budget?:SpendBudget){
 if(!Object.keys(questions).length)return {} as Record<string,Answer>;
 // Jev bills input only, so the guard needs just the input estimate; output is free.
 budget?.allow('verification',{input:VERIFY_PRICING.input,output:0,per:VERIFY_PRICING.per},estimateTokens(JSON.stringify({state,questions})),1,1);
 usage.attempts++;
 let response!:Response;
 for(let transient=0;;transient++){
  response=await fetch(VERIFY_ENDPOINT,{method:'POST',
   headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},
   body:JSON.stringify({model:VERIFY_MODEL,state,questions}),signal:signal?AbortSignal.any([signal,AbortSignal.timeout(VERIFY_CALL_MS)]):AbortSignal.timeout(VERIFY_CALL_MS)});
  if(response.ok)break;
  // One bounded retry absorbs a transient rate limit or upstream blip.
  if(transient<1&&(response.status===429||response.status>=500)){await new Promise(r=>setTimeout(r,900+Math.random()*700));continue;}
  if(response.status===401||response.status===402)throw Object.assign(new Error('The verification account is not available. Your document has not been changed.'),{status:response.status});
  if(response.status===429)throw Object.assign(new Error('Verification is busy. Please try again in a minute.'),{status:429});
  throw Object.assign(new Error(`Verification service returned ${response.status}. Please try again.`),{status:response.status});
 }
 const result:any=await response.json();
 usage.inputTokens+=result.usage?.input_tokens||0;
 usage.outputTokens+=result.usage?.output_tokens||0;
 usage.costUsd=verifyCost(usage.inputTokens);
 budget?.settle('verification',verifyCost(result.usage?.input_tokens||0),0);
 return (result.answers||{}) as Record<string,Answer>;
}

/** Lines that could plausibly evidence `label`, best first. A line matching more of the label's
 *  words wins; between equals the longer line wins, because the prompt asks for a full
 *  supporting sentence rather than a section heading. */
export function candidateLines(label:string,description:string,sourceLines:string[]){
 const words=`${label} ${description}`.toLowerCase().match(/[a-z0-9][a-z0-9+.#-]{2,}/g)||[];
 const terms=[...new Set(words)].filter(w=>!['the','and','for','that','with','from','this','are','its','into','over','all'].includes(w));
 if(!terms.length)return [];
 const scored:{line:number;text:string;hits:number}[]=[];
 sourceLines.forEach((text,i)=>{
  const trimmed=text.trim();
  if(trimmed.length<3)return;
  const low=trimmed.toLowerCase();
  const hits=terms.filter(t=>low.includes(t)).length;
  if(hits)scored.push({line:i+1,text:trimmed,hits});
 });
 return scored.sort((a,b)=>b.hits-a.hits||b.text.length-a.text.length).slice(0,MAX_CANDIDATES);
}

const evidenceMissing=(value:unknown,sourceLines:string[])=>
 !Number.isInteger(value)||(value as number)<1||!sourceLines[(value as number)-1]?.trim();

/** Repairs a loosely-schema'd extraction in place and reports every change it made.
 *  Runs two rounds: one for values that fell outside a closed set, one for citations that
 *  point at nothing. Anything it cannot ground is dropped, not guessed. */
export async function verifyExtraction(parsed:any,sourceLines:string[],key:string,signal?:AbortSignal,budget?:SpendBudget):Promise<VerifyReport>{
 if(!key)throw new Error('Verification is not configured. Please contact the site owner.');
 const started=Date.now();
 const usage:Usage={model:VERIFY_MODEL,inputTokens:0,cachedTokens:0,outputTokens:0,costUsd:0,latencyMs:0,attempts:0,softenedEdges:0};
 const repairs:Repair[]=[],dropped:string[]=[];
 let asked=0;
 const nodes=Array.isArray(parsed.nodes)?parsed.nodes:[];
 const edges=Array.isArray(parsed.edges)?parsed.edges:[];
 const boundaries=Array.isArray(parsed.boundaries)?parsed.boundaries:[];

 // An icon outside the catalogue needs no judgement: classifyIcon derives one from the role and
 // the label deterministically, so the wrong value is simply removed.
 for(const n of nodes)if(n.icon!==undefined&&!(iconIds as readonly string[]).includes(n.icon))delete n.icon;

 // Round one — values that fell outside a closed set. Jev cannot answer outside its options.
 const kindState:Record<string,unknown>={},kindQuestions:Record<string,unknown>={};
 for(const n of nodes){
  if((KINDS as readonly string[]).includes(n.kind))continue;
  const at=`node_${n.id}`;
  kindState[at]={label:String(n.label??''),description:String(n.description??''),rejected_value:String(n.kind??'')};
  kindQuestions[at]={type:'choice',
   instructions:`Choose the one role that best describes the component at \`${at}\` in an architecture, industrial, business, scientific or learning diagram. Judge it by its label and description; \`${at}.rejected_value\` is the value the extractor produced and is not one of the permitted roles.`,
   criteria:Object.fromEntries(KINDS.map(k=>[k,k==='pipeline'?'A named process, manufacturing or learning step; also software build and deployment stages.':k==='external'?'An external actor, physical entity, material or natural phenomenon.':catalog[k as keyof typeof catalog]?.meaning||k]))};
 }
 for(const e of edges){
  if((EDGE_KINDS as readonly string[]).includes(e.kind))continue;
  const at=`edge_${e.id}`;
  kindState[at]={label:String(e.label??''),from:String(e.source??''),to:String(e.target??''),rejected_value:String(e.kind??'')};
  kindQuestions[at]={type:'choice',
   instructions:`Choose the one kind that best describes the connection at \`${at}\`, which runs from \`${at}.from\` to \`${at}.to\`. \`${at}.rejected_value\` is the value the extractor produced and is not one of the permitted kinds.`,
   criteria:EDGE_MEANING};
 }
 asked+=Object.keys(kindQuestions).length;
 const kindAnswers=await askJev(kindState,kindQuestions,key,usage,signal,budget).catch(e=>{throw billed(e,usage);});
 for(const n of nodes){
  const a=kindAnswers[`node_${n.id}`];if(!a?.choice)continue;
  repairs.push({field:'kind',subject:n.label||n.id,was:String(n.kind??''),now:a.choice,confidence:a.confidence??0});
  n.kind=a.choice;
 }
 for(const e of edges){
  const a=kindAnswers[`edge_${e.id}`];if(!a?.choice)continue;
  repairs.push({field:'kind',subject:e.label||e.id,was:String(e.kind??''),now:a.choice,confidence:a.confidence??0});
  e.kind=a.choice;
 }
 // A connection kind that came back with no answer falls to the weakest of the four. It drives
 // line style and packet shape, not a claim about the source, so a neutral default is honest
 // where discarding a grounded connection over a cosmetic field would not be.
 for(const e of edges)if(!(EDGE_KINDS as readonly string[]).includes(e.kind))e.kind='dependency';

 // Round two — citations that point at nothing. The line is selected from real candidates
 // rather than generated, and validateArchitecture still re-checks the text against the source.
 const evState:Record<string,unknown>={},evQuestions:Record<string,unknown>={};
 const pending:{at:string;subject:any;label:string;isBoundary:boolean}[]=[];
 const queue=(subject:any,label:string,description:string,isBoundary:boolean)=>{
  const candidates=candidateLines(label,description,sourceLines);
  if(!candidates.length)return;
  const at=`${isBoundary?'region':'part'}_${subject.id}`;
  evState[at]={label,description};
  evQuestions[at]={type:'choice',
   instructions:isBoundary
    ? `Which line of the source document names the region at \`${at}\` — a network, zone, subnet, cluster, namespace or tier that houses components? Choose none if no line here names it.`
    : `Which line of the source document explicitly names or describes the component at \`${at}\`? Prefer a full supporting sentence over a section heading. Choose none if no line here does.`,
   criteria:{...Object.fromEntries(candidates.map(c=>[`L${c.line}`,c.text.slice(0,240)])),
    none:'No line offered here names or describes it.'}};
  pending.push({at,subject,label,isBoundary});
 };
 for(const n of nodes)if(evidenceMissing(n.evidence,sourceLines))queue(n,String(n.label??''),String(n.description??''),false);
 for(const b of boundaries)if(evidenceMissing(b.evidence,sourceLines))queue(b,String(b.label??''),'',true);
 asked+=Object.keys(evQuestions).length;
 const evAnswers=await askJev(evState,evQuestions,key,usage,signal,budget).catch(e=>{throw billed(e,usage);});
 const lost=new Set<string>();
 for(const {at,subject,label,isBoundary} of pending){
  const a=evAnswers[at];
  const line=a?.choice&&a.choice!=='none'?Number(a.choice.slice(1)):0;
  if(line&&(a?.confidence??0)>=MIN_CONFIDENCE&&sourceLines[line-1]?.trim()){
   repairs.push({field:'evidence',subject:label||subject.id,was:String(subject.evidence??''),now:`L${line}`,confidence:a!.confidence??0});
   subject.evidence=line;
  }else if(!isBoundary)lost.add(subject.id);
 }
 // A component with nothing to cite is a fabricated component. It goes, and so does everything
 // that only existed because of it. An ungrounded region is dropped by resolveEvidence already.
 for(const id of lost){const n=nodes.find((x:any)=>x.id===id);dropped.push(n?.label||id);}
 if(lost.size){
  parsed.nodes=nodes.filter((n:any)=>!lost.has(n.id));
  const keptEdges=edges.filter((e:any)=>!lost.has(e.source)&&!lost.has(e.target));
  const keptIds=new Set(keptEdges.map((e:any)=>e.id));
  parsed.edges=keptEdges;
  for(const b of boundaries)if(Array.isArray(b.nodeIds))b.nodeIds=b.nodeIds.filter((id:string)=>!lost.has(id));
  parsed.boundaries=boundaries.filter((b:any)=>(b.nodeIds?.length||0)>0||boundaries.some((c:any)=>c.parent===b.id));
  if(Array.isArray(parsed.flows))parsed.flows=parsed.flows
   .map((f:any)=>({...f,edgeIds:(f.edgeIds||[]).filter((id:string)=>keptIds.has(id))}))
   .filter((f:any)=>f.edgeIds.length>=2);
 }
 usage.latencyMs=Date.now()-started;
 return {repairs,dropped,asked,usage};
}
