import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {architectureToIr,compileIr} from '../lib/ir/compile.ts';
import {parseIr,serializeIr,IrSyntaxError} from '../lib/ir/text.ts';
import {completeTours} from '../lib/ir/tours.ts';
import {project,parseProject} from '../lib/studio/project.ts';
import {renderSvg} from '../lib/architecture/render.ts';

let checks=0;const ok=()=>checks++;
const files=[...readdirSync('public/examples').filter(n=>n.endsWith('.json')).map(n=>`public/examples/${n}`),'docs/evaluations/consistency-article/consistency.archie.json'];
let projects=0,toured=0,edges=0,disclosed=0;
for(const file of files){
 const saved=JSON.parse(readFileSync(file,'utf8'));if(!saved.architecture)continue;projects++;
 const a=project(saved.architecture).architecture;
 // Lossless: Architecture → IR → text → IR → Architecture gives the same graph and the same SVG.
 const text=serializeIr(architectureToIr(a));
 const back=compileIr(parseIr(text),{tours:false,resolveIcons:false});
 assert.deepEqual(back.warnings,[],file);assert.deepEqual(back.architecture,a,`${file} round-trip`);
 assert.equal(renderSvg(back.architecture),renderSvg(a),`${file} render parity`);
 assert.equal(serializeIr(parseIr(text)),text,`${file} text is canonical`);
 // Planned tours: every connection is toured or disclosed, and the result is still a valid project.
 const planned=completeTours(a);
 const covered=new Set(planned.flows.flatMap(f=>f.edgeIds));
 const byId=new Map(planned.edges.map(e=>[e.id,e]));
 for(const f of planned.flows)for(let i=1;i<f.edgeIds.length;i++)assert.equal(byId.get(f.edgeIds[i-1])!.target,byId.get(f.edgeIds[i])!.source,`${file} ${f.id} is connected`);
 const missing=planned.edges.filter(e=>!covered.has(e.id));
 if(missing.length){assert(planned.notes.some(n=>n.startsWith('Shown only in the full view:')),`${file} discloses untoured connections`);disclosed++;}
 assert.deepEqual(completeTours(planned),planned,`${file} planning is idempotent`);
 parseProject(JSON.stringify(project(planned)));
 toured+=covered.size;edges+=planned.edges.length;
}
ok();ok();ok();ok();
// Parser: quoting, escapes, options and errors are strict and located.
const ir=parseIr(['title Demo','concept api "API: v2 = new" kind=service desc="Says \\"hi\\"\\nthere" ev=L3','concept db "Store" icon=database','rel api -> db write "saves = rows" ev="L4" if="user is signed in"','group core "Core : services" : api db','story s1 "Main" : e_api_db','note Retention is not described.'].join('\n'));
assert.equal(ir.concepts[0].label,'API: v2 = new');assert.equal(ir.concepts[0].description,'Says "hi"\nthere');assert.equal(ir.relations[0].label,'saves = rows');assert.equal(ir.relations[0].condition,'user is signed in');assert.equal(ir.groups[0].label,'Core : services');
assert.deepEqual(parseIr(serializeIr(ir)),ir);ok();
const compiled=compileIr(ir);assert.equal(compiled.architecture.edges[0].kind,'storage');assert.equal(compiled.architecture.nodes[1].icon,'database');assert.deepEqual(compiled.architecture.flows[0].edgeIds,['e_api_db']);ok();
for(const [bad,why] of [['concept Api "x"','uppercase id'],['concept a "x" colour=red','unknown option'],['rel a => b request','bad arrow'],['rel a -> b shouts','unknown relation'],['concept a "unclosed','unclosed quote'],['frobnicate x','unknown statement'],['concept a "x" icon=not_real','unknown component']] as const)
 assert.throws(()=>parseIr(bad),(e:unknown)=>e instanceof IrSyntaxError&&e.line===1,why);
ok();
// Compiler: bad references and deep nesting degrade with warnings, never throw or guess.
const messy=compileIr(parseIr(['concept a "A"','concept b "B"','concept a "A again"','rel a -> ghost request','rel a -> a event','rel a -> b request','group g1 "Outer" : a','group g2 "Mid" parent=g1 : b','group g3 "Inner" parent=g2 : a'].join('\n')));
assert.equal(messy.architecture.nodes.length,2);assert.equal(messy.architecture.edges.length,1);assert(messy.warnings.length>=4);
assert(messy.architecture.boundaries.every(b=>!b.parent||!messy.architecture.boundaries.find(x=>x.id===b.parent)?.parent));
parseProject(JSON.stringify(project(messy.architecture)));ok();
// Same input, same output.
assert.deepEqual(compileIr(parseIr(serializeIr(ir))),compileIr(parseIr(serializeIr(ir))));ok();
console.log(`IR checks passed: ${checks}. ${projects} projects round-trip losslessly with identical SVG; planned tours reach ${toured}/${edges} connections, with the rest disclosed in ${disclosed} projects.`);
