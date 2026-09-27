import assert from 'node:assert/strict';
import {extractFacts} from '../lib/facts/extract.ts';
import {diffFiles,type ChangedFile} from '../lib/facts/diff.ts';
import {repoBaseline} from '../lib/facts/repo.ts';
import {compileIr} from '../lib/ir/compile.ts';
import {project} from '../lib/studio/project.ts';
import {accept,propose} from '../lib/sync/engine.ts';
import {factSync} from '../lib/sync/fact-sync.ts';
import type {ChangeBundle,SyncState} from '../lib/sync/model.ts';

/** Fact extraction, the fact diff and fact-backed sync. No model, no network.
 *  Run: node --import tsx scripts/check-facts.ts */
let checks=0;const ok=()=>checks++;
const names=(path:string,text:string)=>extractFacts(path,text).facts.filter(f=>f.kind==='symbol').map(f=>`${f.name}@${f.line}-${f.end}`);
/** A unified diff for a whole-file replacement, so tests exercise the real patch path. */
function patch(before:string,after:string){const a=before.split('\n'),b=after.split('\n');let s=0;while(s<a.length&&s<b.length&&a[s]===b[s])s++;let e=0;while(e<a.length-s&&e<b.length-s&&a[a.length-1-e]===b[b.length-1-e])e++;
 const old=a.slice(s,a.length-e),neu=b.slice(s,b.length-e);return `@@ -${s+1},${old.length} +${s+1},${neu.length} @@\n${[...old.map(l=>'-'+l),...neu.map(l=>'+'+l)].join('\n')}`;}
const rows=(t:string)=>{const a=t.split('\n');if(a.at(-1)==='')a.pop();return a;};
const change=(path:string,before:string,after:string):ChangedFile=>({path,status:before?after?'modified':'removed':'added',before,after,
 patch:before&&after?patch(before,after):before?`@@ -1,${rows(before).length} +0,0 @@\n${rows(before).map(l=>'-'+l).join('\n')}`:`@@ -0,0 +1,${rows(after).length} @@\n${rows(after).map(l=>'+'+l).join('\n')}`});

// Extraction across languages, including shapes that broke earlier versions.
assert.deepEqual(names('a.ts','export async function api(\n\tthis: X,\n\n\t{ id, ...body }: any = {},\n): Promise<any> {\n\treturn body;\n}\n'),['api@1-7'],'blank line inside a multi-line signature');
assert.deepEqual(names('a.go','package x\nconst (\n\tBatch = 1000\n\t// note\n\tFlush = 1 << 20\n)\nfunc (m *Mgr) Run() {\n}\n'),['Batch@3-3','Flush@5-5','Mgr.Run@7-8'],'Go const blocks become entries');
assert.deepEqual(names('a.rs','impl Store {\n    pub fn get(&self) -> u8 {\n        0\n    }\n}\nmod tests {\n    fn it() {}\n}\n'),['Store@1-5','Store::get@2-4','mod tests@6-8','tests::it@7-7']);
assert.deepEqual(names('a.py','@app.get("/items")\ndef items():\n    return []\n\nclass Repo:\n    def save(self):\n        pass\n'),['items@1-3','Repo@5-7','Repo.save@6-7']);
assert.deepEqual(extractFacts('a.py','@app.get("/items")\ndef items():\n    return []\n').facts.filter(f=>f.kind==='route').map(f=>f.name),['GET /items']);
assert.deepEqual(extractFacts('app/api/events/route.ts','export async function POST(r: Request) {}\n').facts.filter(f=>f.kind==='route').map(f=>f.name),['POST /api/events']);
assert.deepEqual(extractFacts('x.ts','const k = process.env.STRIPE_KEY; const d = env.DB; fetch("https://api.stripe.com/v1")\n').facts.filter(f=>f.kind!=='symbol').map(f=>`${f.kind}:${f.name}`),['env:STRIPE_KEY','env:DB','host:api.stripe.com']);
ok();
// Cosmetic changes are free: comments, whitespace, docstrings, schema descriptions.
const ts='export function add(a: number, b: number) {\n  return a + b;\n}\n';
assert.equal(diffFiles([change('m.ts',ts,'// Adds numbers.\nexport function add(a: number,  b: number) {\n  /* sum */ return a + b;\n}\n')]).decision,'unchanged');
assert.equal(diffFiles([change('m.py','def f():\n    return 1\n','def f():\n    """Return one."""\n    return 1\n')]).decision,'unchanged');
assert.equal(diffFiles([change('schema.json','{\n  "description": "Old",\n  "type": "string"\n}\n','{\n  "description": "New words",\n  "type": "string"\n}\n')]).decision,'unchanged');
ok();
// Real changes are found and cite whole declarations on both sides.
const guarded=diffFiles([change('m.ts',ts,'export function add(a: number, b: number) {\n  if (a < 0) throw Error("negative");\n  return a + b;\n}\n')]);
assert.equal(guarded.decision,'propose');assert.deepEqual(guarded.items.map(i=>[i.kind,i.change,i.name,i.severity,i.after]),[['symbol','changed','add','behavioural',{line:1,end:4}]]);
const signed=diffFiles([change('m.ts',ts,'export function add(a: number, b: number, c = 0) {\n  return a + b + c;\n}\n')]);
assert.equal(signed.items[0].severity,'structural','public signature changes are contract changes');
const imported=diffFiles([change('m.ts',ts,'import Stripe from "stripe";\n'+ts)]);
assert.deepEqual(imported.items.map(i=>`${i.kind}:${i.change}:${i.name}:${i.severity}`),['import:added:stripe:structural']);
ok();
// Renames, moves and their callers are not changes; unused private code removal is noise.
const renamed=diffFiles([change('m.ts','function helper(x) {\n  return x * 2;\n}\nexport function run(y) {\n  return helper(y);\n}\n','function double(x) {\n  return x * 2;\n}\nexport function run(y) {\n  return double(y);\n}\n')]);
assert.equal(renamed.decision,'unchanged');assert.deepEqual(renamed.renames,[{from:'helper',to:'double'}]);
const moved=diffFiles([change('a.ts','export function parse(s) {\n  return JSON.parse(s);\n}\n',''),change('b.ts','','export function parse(s) {\n  return JSON.parse(s);\n}\n')]);
assert.equal(moved.decision,'unchanged');
const dead=diffFiles([change('m.py','import zlib\n\ndef _unused():\n    return zlib.compress(b"")\n\ndef keep():\n    return 1\n','\ndef keep():\n    return 1\n')]);
assert.equal(dead.decision,'unchanged','unused private code and its import');
ok();
// Tests, docs and styles are noise unless a component is bound to them; tests stay as context.
const noise=diffFiles([change('src/a.test.ts','function setup() {\n  return 1;\n}\n','function setup() {\n  return 2;\n}\n'),change('README.md','# A\n','# B\n'),change('a.css','a{color:red}\n','a{color:blue}\n')]);
assert.equal(noise.decision,'unchanged');assert.equal(noise.supporting.length,1);
assert.equal(diffFiles([change('README.md','# A\n','# B\n')],{bindings:[{nodeId:'docs',paths:['README.md']}]}).decision,'unchanged','markdown has no facts even when bound');
ok();

// Fact-backed sync through the existing engine: a new module, a new external call and a removal.
const v1=[{path:'app/api/orders/route.ts',text:'import {save} from "@/lib/store/db";\nexport async function POST(r: Request) {\n  return save(await r.json());\n}\n'},
 {path:'lib/store/db.ts',text:'export async function save(x: unknown) {\n  return env.DB.prepare("insert").bind(JSON.stringify(x)).run();\n}\n'},
 {path:'lib/store/read.ts',text:'export async function read(id: string) {\n  return env.DB.prepare("select").bind(id).first();\n}\n'},
 {path:'lib/store/util.ts',text:'export const id = () => crypto.randomUUID();\n'}];
const base=repoBaseline(v1,'Shop');const arch=compileIr(base.ir).architecture;
assert(arch.nodes.some(n=>n.label==='Database'));assert(arch.edges.some(e=>e.source==='client'));
const sha=(n:number)=>n.toString(16).padStart(40,'0');
let state:SyncState={version:1,repository:'acme/shop',branch:'main',checkpoint:sha(1),revision:0,project:project(arch),bindings:base.bindings,lockedNodeIds:[],lockedEdgeIds:[],scope:'System'};
const payBefore='',payA='export async function charge(amount: number) {\n  return fetch("https://api.stripe.com/v1/charges", {method: "POST", body: String(amount)});\n}\n',payB='export function refund(id: string) {\n  return id;\n}\n';
const routeAfter='import {save} from "@/lib/store/db";\nimport {charge} from "@/lib/payments/charge";\nexport async function POST(r: Request) {\n  await charge(1);\n  return save(await r.json());\n}\n';
const b1:ChangeBundle={repository:'acme/shop',base:sha(1),head:sha(2),complete:true,ancestor:true,files:[
 {...change('lib/payments/charge.ts',payBefore,payA)},{...change('lib/payments/refund.ts','',payB)},{...change('app/api/orders/route.ts',v1[0].text,routeAfter)}]};
const run1=factSync(state,b1);
assert.equal(run1.answer.decision,'propose');
assert.deepEqual(run1.answer.operations.map(o=>o.op).sort(),['add-edge','add-edge','add-node','add-node']);
const p1=propose(run1.state,b1,run1.answer);assert.equal(p1.status,'proposed',p1.issues.join('; '));
state=accept(run1.state,b1,p1,{proposalId:p1.id,revision:run1.state.revision});
const a2=state.project.architecture;
assert(a2.nodes.some(n=>n.id==='payments')&&a2.nodes.some(n=>n.id==='ext_stripe_com'));
assert(a2.edges.some(e=>e.source==='payments'&&e.target==='ext_stripe_com'&&e.kind==='request'));
assert.equal(state.checkpoint,sha(2));assert.equal(state.revision,1);
ok();
// Removing the call goes to review; nothing is deleted automatically, and the checkpoint advances.
const b2:ChangeBundle={repository:'acme/shop',base:sha(2),head:sha(3),complete:true,ancestor:true,files:[change('lib/payments/charge.ts',payA,'export async function charge(amount: number) {\n  return amount;\n}\n')]};
const run2=factSync(state,b2);
assert.equal(run2.answer.decision,'unchanged');assert(run2.review.length>0);
const p2=propose(run2.state,b2,run2.answer);state=accept(run2.state,b2,p2,{proposalId:p2.id,revision:run2.state.revision});
assert(state.project.architecture.nodes.some(n=>n.id==='ext_stripe_com'),'removal waits for review');assert.equal(state.checkpoint,sha(3));
// A locked component is never touched by an automatic update.
const locked={...state,lockedNodeIds:['payments']};
const b3:ChangeBundle={repository:'acme/shop',base:sha(3),head:sha(4),complete:true,ancestor:true,files:[change('lib/payments/refund.ts',payB,'export function refund(id: string) {\n  return fetch("https://api.paypal.com/v1/refunds/" + id);\n}\n')]};
const run3=factSync(locked,b3),p3=propose(run3.state,b3,run3.answer);
assert(!run3.answer.operations.some(o=>o.id==='payments'),'no operation targets a locked component');
const kept=p3.candidate?.architecture.nodes.find(n=>n.id==='payments'),was=state.project.architecture.nodes.find(n=>n.id==='payments')!;
assert(!kept||(kept.label===was.label&&kept.description===was.description),'locked component text unchanged');
assert(p3.status==='proposed'&&p3.candidate!.architecture.nodes.some(n=>n.id==='ext_paypal_com'),'a new call from a locked component is still recorded');
ok();
console.log(`Fact checks passed: ${checks}.`);
