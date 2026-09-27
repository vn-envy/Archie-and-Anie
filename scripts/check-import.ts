import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {detectFormat,importSource} from '../lib/import/index.ts';
import {importMermaid} from '../lib/import/mermaid.ts';
import {importCompose} from '../lib/import/compose.ts';
import {project,parseProject} from '../lib/studio/project.ts';
import {renderSvg} from '../lib/architecture/render.ts';
import {lint} from './benchmark/diagram-lint.ts';

/** Tier 0 importers: real and hand-written sources become valid, deterministic, readable projects
 *  with no model call. Run: node --import tsx scripts/check-import.ts */
let checks=0;const ok=()=>checks++;
const dir='scripts/fixtures/import',read=(f:string)=>readFileSync(`${dir}/${f}`,'utf8');
const expected:Record<string,string>={'support.mmd':'mermaid','lead-agent.workflow.json':'n8n','n8n-starter.workflow.json':'n8n'};
const rows:string[]=[];
for(const file of readdirSync(dir).filter(f=>f!=='README.md')){
 const text=read(file),want=expected[file]??(file.includes('compose')?'compose':'dify');
 assert.equal(detectFormat(text,file),want,`${file} detected`);
 const started=performance.now(),result=importSource(text,file),ms=performance.now()-started;
 const a=result.architecture;
 assert.equal(result.format,want);
 assert.deepEqual(importSource(text,file),result,`${file} is deterministic`);
 const p=project(a);assert.deepEqual(parseProject(JSON.stringify(p)),p,`${file} is a valid project`);
 const svg=renderSvg(a,{animated:true});assert(!/NaN|Infinity|undefined/.test(svg),`${file} renders cleanly`);
 const r=lint(a);assert.equal(r.corners,0,`${file} has no false junctions`);assert.equal(r.fallbacks,0,`${file} routes every connection`);
 const toured=new Set(a.flows.flatMap(f=>f.edgeIds));
 assert(toured.size===a.edges.length||a.notes.some(n=>n.startsWith('Shown only in the full view:')),`${file} tours or discloses every connection`);
 for(const n of a.nodes)assert(n.evidence.length>0,`${file} ${n.id} quotes its source`);
 rows.push(`${file}: ${result.format}, ${a.nodes.length} components, ${a.edges.length} connections, ${ms.toFixed(0)} ms`);
 ok();
}
// Mermaid: shapes set roles, labels survive, chains and & expand, subgraphs nest two levels.
const support=importSource(read('support.mmd')).architecture;
const node=(id:string)=>support.nodes.find(n=>n.id===id)!;
assert.equal(node('db').kind,'database');assert.equal(node('classify').icon,'decision');assert.equal(node('user').label,'Customer');
assert.equal(support.edges.find(e=>e.source==='user')!.label,'opens ticket');
assert.equal(support.edges.find(e=>e.source==='classify'&&e.target==='pager')!.label,'yes');
assert.equal(support.edges.filter(e=>e.target==='agent').length,2,'& fans in');
assert.equal(support.edges.find(e=>e.target==='db'&&e.source==='api')!.kind,'storage','writes to a database shape');
assert.equal(support.edges.find(e=>e.target==='kb')!.kind,'dependency','dotted link');
assert.deepEqual(support.boundaries.map(b=>[b.label,b.parent]),[['Intake',''],['Automated checks','g_intake']]);
assert.equal(importMermaid('flowchart LR\n  A --> B --> C').ir.relations.length,2,'chains');
for(const [bad,line] of [['flowchart LR\n  A --> B\n  subgraph x\n  A --> C',0],['flowchart LR\n  A --> B\n  end',3],['sequenceDiagram\n  A->>B: hi',1],['flowchart LR\n  A{{broken --> B',2]] as const)
 assert.throws(()=>importMermaid(bad),(e:unknown)=>e instanceof Error&&(!line||e.message.startsWith(`Line ${line}:`)),bad);
ok();
// docker-compose: only declared facts become connections.
const dify=importSource(read('dify.compose.yaml')).architecture;
const edge=(a:typeof dify,from:string,to:string)=>a.edges.find(e=>e.source===from&&e.target===to);
assert(edge(dify,'api','db_postgres'),'depends_on is kept');assert(edge(dify,'outside_traffic','nginx')?.label.startsWith('port'),'published ports');
assert(dify.notes.some(n=>n.startsWith('Optional services behind compose profiles are not drawn: ')&&n.includes('weaviate')),'optional vector stores are named, not drawn');
assert(dify.nodes.some(n=>n.id==='db_postgres'),'the optional service core depends on is kept');
const supa=importSource(read('supabase.compose.yml')).architecture;
assert.equal(supa.nodes.find(n=>n.id==='meta')!.kind,'service','postgres-meta is not a database');
const env=importCompose('services:\n  web:\n    image: node:22\n    environment:\n      DATABASE_URL: postgres://u:p@db:5432/app\n      CACHE_HOST: cache\n  db:\n    image: postgres:16\n  cache:\n    image: redis:7\n').ir;
assert.deepEqual(env.relations.map(r=>[r.from,r.to,r.type,r.label]),[['web','db','request','database'],['web','cache','request','cache']]);
// Billion laughs: nested aliases must be refused, not expanded.
const laughs=['a: &a [x,x,x,x,x,x,x,x,x,x]',...'bcdefgh'.split('').map((k,i)=>`${k}: &${k} [${Array(10).fill('*'+'abcdefgh'[i]).join(',')}]`),'services:\n  web:\n    image: nginx\n    environment: *h'].join('\n');
assert.throws(()=>importCompose(laughs),/alias/i,'alias expansion is bounded');
ok();
// n8n: branch labels, and AI sub-nodes drawn from the agent to what it uses.
const lead=importSource(read('lead-agent.workflow.json')).architecture;
assert.deepEqual(lead.edges.filter(e=>e.source==='is_qualified').map(e=>e.label),['true','false']);
assert(edge(lead,'qualify_lead','openai_chat_model')?.label==='uses model','agent depends on its model');
assert(edge(lead,'qualify_lead','crm_lookup'),'agent uses its tool');
assert(!lead.nodes.some(n=>n.label==='Note'),'sticky notes are not components');
ok();
// Dify: branches, parallel code and iteration containers.
const branch=importSource(read('dify.conditional_parallel_code_execution_workflow.yml')).architecture;
assert(branch.nodes.some(n=>n.icon==='decision'));
const iter=importSource(read('dify.iteration_flatten_output_enabled_workflow.yml')).architecture;
assert.equal(iter.boundaries.length,1,'iteration children are grouped');
ok();
// Detection refuses prose and unknown formats rather than guessing.
assert.equal(detectFormat('# Architecture\nThe API calls the database.'),null);
assert.throws(()=>importSource('# Architecture\nThe API calls the database.'));
assert.throws(()=>importSource('x'.repeat(200001)));
ok();
console.log(rows.join('\n'));
console.log(`Import checks passed: ${checks}.`);
