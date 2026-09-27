import {parse} from 'yaml';
import type {IconId} from '../architecture/icon-catalog.ts';
import type {Kind} from '../architecture/model.ts';
import {emptyIr,slug,type IrDocument,type Relation} from '../ir/model.ts';
import {SourceLines,escapeRe,type Imported} from './source.ts';

/** Workflow exports are already graphs: nodes and typed connections. Import them as they are. */
type Role={icon:IconId;kind:Kind};
const role=(icon:IconId,kind:Kind='pipeline'):Role=>({icon,kind});

// n8n node types, matched on the final segment of `type` (e.g. n8n-nodes-base.httpRequest).
const N8N:[RegExp,Role][]=[
 [/^(manualTrigger|webhook|formTrigger|chatTrigger|executeWorkflowTrigger|.*Trigger)$/i,role('start')],
 [/^(scheduleTrigger|cron|interval)$/i,role('scheduler','service')],
 [/^(if|switch|filter)$/i,role('decision')],[/^merge$/i,role('merge')],[/^(splitInBatches|loopOverItems)$/i,role('batch')],
 [/^wait$/i,role('wait')],[/^(code|function|functionItem|set|itemLists|splitOut|aggregate|renameKeys|dateTime|crypto|html|xml|markdown)$/i,role('transform')],
 [/^httpRequest$/i,role('gateway','external')],[/^respondToWebhook$/i,role('complete')],[/^(noOp|stopAndError)$/i,role('complete')],
 [/^(postgres|mySql|microsoftSql|mongoDb|supabase|airtable|googleSheets|baserow|nocoDb)$/i,role('database','database')],
 [/^redis$/i,role('cache','database')],[/^(awsS3|googleDrive|dropbox|ftp|readWriteFile|readBinaryFile|writeBinaryFile)$/i,role('storage','storage')],
 [/^(agent|chainLlm|chainSummarization|chainRetrievalQa|openAi|informationExtractor|textClassifier|sentimentAnalysis)$/i,role('model','service')],
 [/^lmChat.*|^lm[A-Z].*/,role('model','external')],[/^memory.*/i,role('memory','database')],[/^vectorStore.*/i,role('vector_store','database')],
 [/^embeddings.*/i,role('embedding','service')],[/^(tool.*|mcpClientTool)$/i,role('tool','service')],[/^(documentDefaultDataLoader|textSplitter.*)$/i,role('ingest','service')],
 [/^(emailSend|gmail|slack|discord|telegram|microsoftTeams|twilio|sendGrid|mailchimp|hubspot|salesforce|notion|jira|github|gitlab)$/i,role('external','external')],
 [/^executeWorkflow$/i,role('handoff')],
];
const AI_LINK:Record<string,string>={ai_languageModel:'uses model',ai_memory:'uses memory',ai_tool:'uses tool',ai_embedding:'uses embeddings',ai_vectorStore:'uses vector store',ai_document:'loads documents',ai_textSplitter:'splits text',ai_outputParser:'parses output',ai_retriever:'retrieves'};

type N8nNode={id?:string;name:string;type:string;disabled?:boolean;notes?:string};
type N8nWorkflow={name?:string;nodes:N8nNode[];connections:Record<string,Record<string,({node:string;type?:string;index?:number}[]|null)[]>>};

export function importN8n(text:string):Imported<IrDocument>{
 const src=new SourceLines(text),warnings:string[]=[];
 let wf:N8nWorkflow;try{wf=JSON.parse(text);}catch{throw new Error('This is not valid n8n workflow JSON.');}
 if(!wf||!Array.isArray(wf.nodes)||typeof wf.connections!=='object')throw new Error('An n8n workflow needs "nodes" and "connections".');
 const ir=emptyIr(wf.name||'n8n workflow'),taken=new Set<string>(),ids=new Map<string,string>();
 const byName=new Map(wf.nodes.map(n=>[n.name,n]));
 for(const n of wf.nodes){
  if(typeof n?.name!=='string'||typeof n.type!=='string')throw new Error('A workflow node is missing its name or type.');
  const kind=n.type.split('.').pop()!;
  if(/stickyNote/i.test(kind)){continue;}
  const match=N8N.find(([re])=>re.test(kind))?.[1];
  const id=slug(n.name,taken);ids.set(n.name,id);
  ir.concepts.push({id,label:n.name.slice(0,45),...(match?{kind:match.kind,icon:match.icon}:{kind:'service' as const}),
   description:`${n.type.replace(/^@?n8n[/-]?nodes-(base|langchain)\./,'')}${n.disabled?' (disabled)':''}${n.notes?` · ${n.notes}`:''}`.slice(0,350),
   evidence:src.quote(new RegExp(`"name"\\s*:\\s*"${escapeRe(JSON.stringify(n.name).slice(1,-1))}"`))||n.name});
 }
 for(const [from,outputs] of Object.entries(wf.connections)){
  const source=byName.get(from);if(!source||!ids.has(from)){warnings.push(`Connections from unknown node ${from} were skipped.`);continue;}
  const branching=/\.(if|switch|filter)$/i.test(source.type);
  for(const [kind,lists] of Object.entries(outputs??{}))(lists??[]).forEach((targets,index)=>{
   for(const t of targets??[]){
    if(!ids.has(t.node)){warnings.push(`${from} connects to unknown node ${t.node}.`);continue;}
    const evidence=src.quote(new RegExp(`"node"\\s*:\\s*"${escapeRe(JSON.stringify(t.node).slice(1,-1))}"`))||`${from} → ${t.node}`;
    if(kind==='main'){
     const label=branching?(/\.if$/i.test(source.type)?(index===0?'true':'false'):/\.filter$/i.test(source.type)?(index===0?'kept':'discarded'):`output ${index+1}`):'';
     ir.relations.push({from:ids.get(from)!,to:ids.get(t.node)!,type:'sequence',label,evidence});
    }else{
     // Sub-nodes connect into the agent or chain that uses them; draw dependent → provider.
     ir.relations.push({from:ids.get(t.node)!,to:ids.get(from)!,type:'dependency',label:AI_LINK[kind]??kind.replace(/^ai_/,'uses '),evidence});
    }
   }
  });
 }
 return {ir,warnings};
}

// Dify workflow DSL node types.
const DIFY:Record<string,Role>={start:role('start'),end:role('complete'),answer:role('complete'),llm:role('model','service'),
 'knowledge-retrieval':role('retrieval','database'),'question-classifier':role('decision'),'if-else':role('decision'),code:role('sandbox','service'),
 'template-transform':role('transform'),'http-request':role('gateway','external'),tool:role('tool','service'),'variable-aggregator':role('merge'),
 'variable-assigner':role('transform'),assigner:role('transform'),iteration:role('batch'),loop:role('feedback_loop'),'parameter-extractor':role('transform'),
 'document-extractor':role('ingest','service'),'list-operator':role('transform'),agent:role('plan','service'),'iteration-start':role('start'),'loop-start':role('start'),
 'loop-end':role('complete'),'trigger-webhook':role('start'),'trigger-schedule':role('scheduler','service'),'datasource':role('ingest','service'),'knowledge-index':role('vector_store','database')};
type DifyNode={id:string;parentId?:string;data:{type:string;title?:string;desc?:string;isInIteration?:boolean;isInLoop?:boolean;iteration_id?:string;loop_id?:string;cases?:{case_id:string}[];classes?:{id:string;name?:string}[]}};
type DifyEdge={source:string;target:string;sourceHandle?:string;data?:{isInIteration?:boolean}};

export function importDify(text:string):Imported<IrDocument>{
 const src=new SourceLines(text),warnings:string[]=[];
 const doc=parse(text,{maxAliasCount:50}) as {app?:{name?:string;mode?:string;description?:string};workflow?:{graph?:{nodes?:DifyNode[];edges?:DifyEdge[]}};kind?:string};
 const graph=doc?.workflow?.graph;
 if(!graph||!Array.isArray(graph.nodes))throw new Error(doc?.app?`This Dify app (${doc.app.mode??'unknown mode'}) has no workflow graph to draw. Export a Workflow or Chatflow app.`:'This is not a Dify DSL export.');
 const ir=emptyIr(doc.app?.name||'Dify workflow'),taken=new Set<string>(),ids=new Map<string,string>();
 if(doc.app?.description)ir.summary=doc.app.description.slice(0,700);
 const containers=new Map<string,string[]>();
 for(const n of graph.nodes){
  const type=n?.data?.type;if(!n?.id||typeof type!=='string')throw new Error('A Dify node is missing its id or type.');
  if(type==='custom-note'||type==='note')continue;
  const r=DIFY[type];if(!r)warnings.push(`Unknown Dify node type ${type}; drawn as a generic step.`);
  // Iteration and loop start markers are layout scaffolding inside a container, not steps.
  if(type==='iteration-start'||type==='loop-start')continue;
  const title=(n.data.title||type).slice(0,45),id=slug(title,taken);ids.set(n.id,id);
  ir.concepts.push({id,label:title,...(r?{kind:r.kind,icon:r.icon}:{kind:'pipeline' as const}),description:(n.data.desc||type).slice(0,350),
   evidence:src.quote(new RegExp(`title:\\s*["']?${escapeRe(n.data.title??type)}["']?\\s*$`))||src.quote(new RegExp(`id:\\s*["']?${escapeRe(n.id)}["']?\\s*$`))||title});
  const parent=n.parentId||n.data.iteration_id||n.data.loop_id;
  if(parent)containers.set(parent,[...(containers.get(parent)??[]),n.id]);
 }
 const classLabel=new Map<string,string>();
 for(const n of graph.nodes)for(const c of n.data?.classes??[])classLabel.set(`${n.id}:${c.id}`,c.name??c.id);
 for(const e of graph.edges??[]){
  const from=ids.get(e.source),to=ids.get(e.target);if(!from||!to)continue;
  const handle=e.sourceHandle&&e.sourceHandle!=='source'?e.sourceHandle:'';
  const label=handle==='true'?'true':handle==='false'?'else':classLabel.get(`${e.source}:${handle}`)??'';
  const type:Relation='sequence';
  ir.relations.push({from,to,type,label:label.slice(0,55),evidence:src.quote(new RegExp(`source:\\s*["']?${escapeRe(e.source)}["']?\\s*$`))||`${e.source} → ${e.target}`});
 }
 for(const [parent,members] of containers){
  const label=ir.concepts.find(c=>c.id===ids.get(parent))?.label??'Iteration';
  const inside=members.map(m=>ids.get(m)).filter((x):x is string=>!!x);
  if(inside.length)ir.groups.push({id:slug(`g_${label}`,taken),label:`${label} (repeats)`,members:inside});
 }
 if(!ir.relations.length)throw new Error('This Dify workflow has no connections to draw.');
 return {ir,warnings};
}
