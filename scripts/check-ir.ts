import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,normalize} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {nodeIcon} from '../lib/architecture/icon-catalog.ts';
import {isSoftwareIcon} from '../lib/architecture/software.ts';
import {generateCompact,type CompactModel} from '../lib/architecture/generate-compact.ts';
import type {Usage} from '../lib/architecture/model.ts';
import {importSource,loadDomainResolver as loadFromImport} from '../lib/import/index.ts';
import {architectureToIr,compileIr,loadDomainResolver} from '../lib/ir/compile.ts';
import {finishExplain,repOf,subjectOf} from '../lib/ir/explain.ts';
import {resolveIcon} from '../lib/ir/resolve-icon.ts';
import {parseIr,serializeIr,IrSyntaxError} from '../lib/ir/text.ts';
import {completeTours} from '../lib/ir/tours.ts';
import {canonicalJson,csIdOf} from '../lib/shapes/id.ts';
import {KIT_SHAPES,MAX_SHAPES,assertShapes} from '../lib/shapes/registry.ts';
import type {CsId,ShapeSpec} from '../lib/shapes/types.ts';
import {project,parseProject} from '../lib/studio/project.ts';
import {renderSvg} from '../lib/architecture/render.ts';

let checks=0;const ok=()=>checks++;

// The registry-shape checks also run in a child process whose registry.ts reads a temporary registry-data.json of
// MAX_SHAPES+1 specs (check-explain's module hook), so the shape path and its cap are tested before WS-C fills the
// registry. The child runs only those checks.
const REGISTRY_CHILD='--registry-child';
/** The child's module hook: registry.ts's own import of registry-data.json resolves to the temporary file. */
const SWAP_REGISTRY='data:text/javascript,'+encodeURIComponent(`import {register} from 'node:module';register(${JSON.stringify('data:text/javascript,'+encodeURIComponent(
 'export async function resolve(s,c,next){const r=await next(s,c);return r.url===process.env.CHECK_IR_REGISTRY?{...r,url:process.env.CHECK_IR_REGISTRY_TEMP}:r;}'))});`);
if(process.argv[2]===REGISTRY_CHILD){
 const ids=Object.keys(KIT_SHAPES) as CsId[];
 assert.deepEqual(ids,Object.keys(tempRegistry().specs),'the temporary registry is loaded');
 console.log(`registry child: ${await shapeChecks(ids)} checks`);process.exit(0);
}
/** A registry-data.json of MAX_SHAPES+1 current specs, as WS-C's build-shapes writes it. */
function tempRegistry(){
 const specs:Record<string,ShapeSpec>={},names:Record<string,string>={};
 for(let i=0;i<=MAX_SHAPES;i++){
  const spec={kit:1,label:`Kettle ${i}`,family:'amber',parts:[{p:'box',id:'body',w:2,h:1.5,d:2}]} as ShapeSpec;
  const id=csIdOf(canonicalJson(spec),s=>createHash('sha256').update(s,'utf8').digest('hex'));specs[id]=spec;names[`kettle-${i}`]=id;
 }
 return {names,specs,retired:[]};
}
/** compileIr's shape path over the registry as loaded (the real one, or the child's temporary one): node.shape and a
 *  deep copy of the registry spec, one copy per id, the IR text round trip, the domain path, and, when the registry
 *  holds more than MAX_SHAPES, the cap and its warning. Returns the number of checks run. */
async function shapeChecks(ids:CsId[]){
 let n=0;const [id]=ids;
 const k=compileIr(parseIr(`version 2\ntitle K\nconcept a "A" shape=${id}\nconcept b "B" shape=${id}\nrel a -> b request "x"\n`));
 assert.deepEqual(k.warnings,[]);assert.deepEqual(k.architecture.shapes,{[id]:KIT_SHAPES[id]});assert(k.architecture.nodes.every(x=>x.shape===id));
 assert.notEqual(k.architecture.shapes![id],KIT_SHAPES[id],'the diagram holds a copy of the spec, not the frozen registry object');
 assert(!Object.isFrozen(k.architecture.shapes![id]));assertShapes(k.architecture);n++;
 const text=serializeIr(architectureToIr(k.architecture));assert.match(text,new RegExp(`^version 2\\n[^]*shape=${id}`),'the text is version 2 and names the shape');
 const back=compileIr(parseIr(text),{tours:false,resolveIcons:false}).architecture;
 assert.deepEqual(back.shapes,k.architecture.shapes,'shapes round-trip through IR text');assert.deepEqual(back.nodes.map(x=>x.shape),[id,id]);n++;
 await loadDomainResolver();
 const d=compileIr(parseIr(`version 2\ntitle K\nconcept leaf "Leaf" role=object domain=science shape=${id}\nconcept sun "Sun" role=resource domain=science\nrel sun -> leaf transfer "light"\n`),{resolver:'domain'}).architecture;
 assert.equal(d.nodes[0].shape,id);assert(d.nodes.every(x=>x.rep),'the domain path keeps the shape and still writes rep');assert.deepEqual(d.shapes,{[id]:KIT_SHAPES[id]});n++;
 if(ids.length>MAX_SHAPES){
  const lines=['version 2','title Many',...ids.map((x,i)=>`concept c${i} "C${i}" shape=${x}`)];
  const m=compileIr(parseIr(lines.join('\n')));
  assert.deepEqual(Object.keys(m.architecture.shapes??{}),ids.slice(0,MAX_SHAPES),`the first ${MAX_SHAPES} shapes are kept`);
  assert.deepEqual(m.warnings,[`A diagram holds at most ${MAX_SHAPES} kit shapes; ${ids[MAX_SHAPES]} on c${MAX_SHAPES} was left out.`]);
  assert.equal(m.architecture.nodes[MAX_SHAPES].shape,undefined);assertShapes(m.architecture);n++;
  // A shape the diagram already holds is still drawn after the cap.
  const again=compileIr(parseIr([...lines,`concept d "D" shape=${ids[0]}`].join('\n'))).architecture;
  assert.equal(again.nodes.at(-1)!.shape,ids[0]);assert.equal(Object.keys(again.shapes??{}).length,MAX_SHAPES);n++;
 }
 return n;
}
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

// --- IR v2 and the domain resolver (P2 plan WS-A steps 5-7; exit 6, icons) -------------------------------------------
const sha=(v:unknown)=>createHash('sha256').update(typeof v==='string'?v:JSON.stringify(v)).digest('hex');
const water=readFileSync('scripts/fixtures/ir/water-cycle.ir','utf8');
// The fixture is the cycle.ts water-cycle IR verbatim (6 concepts, 7 transfer relations), which is also the render
// golden's legacy input, so check-render-golden pins every surface of its legacy rendering.
assert.equal(water,readFileSync('scripts/fixtures/render-golden/water-cycle-legacy.ir','utf8'),'water-cycle.ir is the golden legacy input');
const waterIr=parseIr(water);assert.equal(waterIr.concepts.length,6);assert.equal(waterIr.relations.filter(r=>r.type==='transfer').length,7);assert.equal(waterIr.version,1);
// Legacy: today's output, byte for byte (digests recorded at 503dda7, before any WS-A change to lib/ir).
assert.equal(sha(compileIr(waterIr)),'87c5e48066a8293ce66066c26280f032d89bfc05d71247c681c9dc5f26348edc','water cycle under the legacy resolver is unchanged');
assert.equal(sha(importSource(water,'water-cycle.ir')),'d7ff6bcc7e676352de746c989c394c438fea136de79850e5926a80c87859933a','importing the water cycle is unchanged');
assert.equal(compileIr(waterIr,{resolver:'legacy'}).icons,undefined,'the legacy path reports no icons');
ok();
// Domain: no software-family icon or caption source, honest subject, a rep on every node.
// The domain path is a separate chunk (lib/ir/domain.ts): nothing the default import path loads reaches the resolver
// or its guidance table, and the domain path refuses to run until loadDomainResolver() has loaded it.
const staticGraph=(entry:string)=>{
 const seen=new Set<string>(),todo=[entry];
 while(todo.length){const f=todo.pop()!;if(seen.has(f))continue;seen.add(f);if(!f.endsWith('.ts'))continue;
  for(const m of readFileSync(f,'utf8').matchAll(/^(?:import|export)\s+(?!type\b)[^;'"]*?from\s*'(\.{1,2}\/[^']+)'/gm))todo.push(normalize(join(dirname(f),m[1])));}
 return seen;
};
const importGraph=staticGraph('lib/import/index.ts');
assert(importGraph.has('lib/ir/compile.ts')&&importGraph.has('lib/ir/text.ts'),'the import graph walker sees the IR modules');
for(const heavy of ['lib/ir/resolve-icon.ts','lib/ir/explain.ts','lib/ir/domain.ts','assets/isometry/guidance.json'])assert(!importGraph.has(heavy),`the default import path does not load ${heavy}`);
assert.throws(()=>compileIr(waterIr,{resolver:'domain'}),/await loadDomainResolver\(\) first/,'the domain path needs its resolver loaded');
assert.deepEqual(importSource(water,'water-cycle.ir').architecture,compileIr(waterIr).architecture,'the legacy path needs nothing loaded');
assert.equal(loadFromImport,loadDomainResolver,'lib/import re-exports the loader');
await loadDomainResolver();await loadDomainResolver();
const wd=compileIr(waterIr,{resolver:'domain'}),wa=wd.architecture;
assert.deepEqual(wd.warnings,[]);
assert.deepEqual(wa.nodes.filter(n=>isSoftwareIcon(nodeIcon(n))).map(n=>`${n.id}:${nodeIcon(n)}`),[],'the water cycle draws no software-family icon');
assert.equal(wa.subject,'general','the water cycle is a general subject');
// Exit 6 (icons), gated since profile 2's tables landed (WS-A step 4; it was a strict PENDING until then).
const ocean=wa.nodes.find(n=>n.label==='Ocean');assert(ocean&&ocean.icon!=='coral_reef',`Ocean is not a coral reef (got ${ocean?.icon})`);
for(const n of wa.nodes){assert(n.rep,`${n.id} has a rep`);assert(n.rep.candidates.length<=4);assert.equal(n.rep.domain,'earth');}
assert.equal(wd.icons?.length,6,'one icon report per resolved concept');
assert.deepEqual(wd.icons?.map(r=>r.icon),wa.nodes.map(n=>n.icon),'the reports name the drawn icons');
assert.deepEqual(importSource(water,'water-cycle.ir',{resolver:'domain'}).architecture,wa,'importSource passes the domain resolver to Archie IR');
assert.deepEqual(compileIr(waterIr,{resolver:'domain'}),wd,'the domain path is deterministic');
// (Saving it needs Project v2, WS-D; check-explain-render covers that.)
ok();
// Other formats ignore the option: every tier-0 importer stays on the legacy resolver.
const mmd=readFileSync('scripts/fixtures/import/support.mmd','utf8');
assert.deepEqual(importSource(mmd,'support.mmd',{resolver:'domain'}),importSource(mmd,'support.mmd'),'Mermaid ignores the domain resolver');
ok();
// Explicit icons are the author's choice on both paths and carry no rep; the subject statement outranks inference.
const mixed=parseIr(['title Mixed','concept a "Ocean" icon=lake role=resource domain=earth','concept b "Evaporation" role=action domain=earth','rel a -> b transfer "heat"'].join('\n'));
const mx=compileIr(mixed,{resolver:'domain'}).architecture;
assert.equal(mx.nodes[0].icon,'lake');assert.equal(mx.nodes[0].rep,undefined,'an explicit icon gets no rep');assert(mx.nodes[1].rep);
assert.deepEqual(compileIr(mixed,{resolver:'domain'}).icons?.map(r=>r.id),['b']);
// An explicit kind= survives the domain path.
const kinded=compileIr(parseIr('title T\nconcept o "Ocean" role=resource domain=earth kind=database\nconcept e "Evaporation" role=action domain=earth kind=queue\nrel o -> e transfer "heat"'),{resolver:'domain'}).architecture;
assert.deepEqual(kinded.nodes.map(n=>n.kind),['database','queue'],'an explicit kind= is kept');assert(kinded.nodes.every(n=>n.rep));
// The title and summary reach the resolver as context: each report is resolveIcon with that context, and the context
// changes at least one of them.
{
 const title='The water cycle',summary='How water moves between the ocean, the air and the land as rain and rivers.';
 const ctx=parseIr([`title ${title}`,`summary ${summary}`,'concept collection "Collection" role=resource desc="where it gathers"','concept storage "Storage" role=resource desc="held for later"','concept flow "Flow" role=action desc="it moves downhill"','concept pump "Pump" role=action desc="pushed up"','rel collection -> storage transfer "water"','rel flow -> pump transfer "water"'].join('\n'));
 const icons=compileIr(ctx,{resolver:'domain'}).icons??[];assert.equal(icons.length,4);
 const of=(id:string,context?:string)=>{const c=ctx.concepts.find(x=>x.id===id)!;const r=resolveIcon({label:c.label,description:c.description,role:c.role,...(context?{context}:{})},{profile:2});return {icon:r.icon,status:r.status,candidates:r.candidates,domain:r.domain};};
 for(const r of icons)assert.deepEqual({icon:r.icon,status:r.status,candidates:r.candidates,domain:r.domain},of(r.id,`${title} ${summary}`),`${r.id} is resolved with the document's context`);
 assert(icons.some(r=>!isDeepStrictEqual(of(r.id),of(r.id,`${title} ${summary}`))),'the context changes at least one resolution (else this check proves nothing)');
}
const forcedOff=compileIr(parseIr('version 2\n'+water+'subject software\n'),{resolver:'domain'}).architecture;
assert.equal(forcedOff.subject,undefined,'subject software keeps honest rendering off');assert(forcedOff.nodes.every(n=>n.rep));
const forcedOn=compileIr(parseIr('version 2\nsubject general\nconcept api "Orders API" kind=service\n')).architecture;
assert.equal(forcedOn.subject,'general','subject general turns it on, on the legacy path too');
// A software IR that states no domain stays software under the domain resolver: stream, channel and subscriber are
// not media cues (the architect's decision, plan section 12). With them, profile 2 inferred business for all three
// concepts, drew business icons and set subject general on this diagram.
{
 const notify=compileIr(parseIr(['title Notifications','concept a "Event stream" desc="events arrive in order"','concept b "Fan-out" desc="copies each event to every subscriber"','concept c "Push channel" desc="sends to each device"','rel a -> b transfer "events"','rel b -> c transfer "messages"'].join('\n')),{resolver:'domain'});
 assert.equal(notify.architecture.subject,undefined,'a software IR that states no domain gets no subject general');
 assert.deepEqual(notify.icons?.map(r=>r.domain),[null,null,null],'stream, channel and subscriber infer no domain');
 assert.deepEqual(notify.architecture.nodes.slice(0,2).map(n=>isSoftwareIcon(nodeIcon(n))),[true,true],'Event stream and Fan-out keep software icons');
}
ok();
// subjectOf: an unknown domain counts for nothing; any software sign keeps it off.
const plain={nodes:wa.nodes};
assert.equal(subjectOf(plain,[null,undefined,null]),undefined,'every domain unknown');
assert.equal(subjectOf(plain,[]),undefined);assert.equal(subjectOf(plain,['  ']),undefined);
assert.equal(subjectOf(plain,[null,'earth']),'general');
assert.equal(subjectOf(plain,['earth','software']),undefined);assert.equal(subjectOf(plain,['earth','ai']),undefined);assert.equal(subjectOf(plain,['earth','infra']),undefined,'aliases of software count as software');
assert.equal(subjectOf({nodes:[...wa.nodes,{...wa.nodes[0],id:'svc',icon:'service'}]},['earth']),undefined,'the generic service icon is software');
assert.equal(subjectOf({nodes:[...wa.nodes,{...wa.nodes[0],id:'api',label:'Rain API'}]},['earth']),undefined,'a label that names software');
// repOf and finishExplain: at most 4 candidates, pure, the subject removed when it no longer holds.
assert.deepEqual(repOf({status:'needs-review',candidates:['a','b','c','d','e'].map(x=>({icon:x as 'lake',score:1})),domain:null}).candidates.length,4);
const before=JSON.stringify(wa),again=finishExplain(wa,[{id:wa.nodes[0].id,status:'exact',candidates:[{icon:'service'}],domain:'software'}]);
assert.equal(JSON.stringify(wa),before,'finishExplain does not mutate its input');assert.equal(again.subject,undefined);assert.deepEqual(again.nodes[0].rep,{status:'exact',candidates:['service'],domain:'software'});
ok();
// IR text v2: a version-2 document says `version 2` first and uses a v2 feature; `version 2` is written only then.
const shapeId='cs_0123456789ab';
const v2text=['version 2','title Kit shapes','subject general',`concept leaf "Leaf" kind=external role=object shape=${shapeId} domain="science" desc="Where light is caught."`,'concept sun "Sun" icon=sun','rel sun -> leaf transfer "light"',''].join('\n');
const v2=parseIr(v2text);assert.equal(v2.version,2);assert.equal(v2.subject,'general');assert.equal(v2.concepts[0].shape,shapeId);
assert.equal(serializeIr(v2),v2text,'IR v2 round-trips byte for byte');assert.deepEqual(parseIr(serializeIr(v2)),v2);
assert.equal(serializeIr(parseIr('concept a "A"')).split('\n')[0],'version 1','a v1 document is still written as version 1');
for(const [bad,line,why] of [['version 3',1,'unknown version'],['version 2\nsubject science',2,'unknown subject'],['version 2\nconcept a "x" shape=cs_123',2,'short shape id'],['version 2\nconcept a "x" shape=cs_0123456789AB',2,'uppercase shape id'],['version 2\nconcept a "x" shape=leaf',2,'shape by name']] as const)
 assert.throws(()=>parseIr(bad),(e:unknown)=>e instanceof IrSyntaxError&&e.line===line,why);
// Anywhere else the v2 forms raise exactly version 1's errors (each message as 503dda7 raised it), so a reader that
// parses one line at a time, as the compact extractor does with model output, skips them as it always did (D2).
const V1_ERRORS:[string,string][]=[
 ['version 2','Line 1: Unsupported IR version 2.'],
 ['subject general','Line 1: Unknown statement subject.'],
 ['subject software','Line 1: Unknown statement subject.'],
 [`concept a "A" role=object shape=${shapeId} ev="#L2"`,'Line 1: Unknown option shape.'],
 ['subject software\nconcept a "A"','Line 1: Unknown statement subject.'],
 ['version 2\ntitle T\nconcept a "A"','Line 1: Unsupported IR version 2.'],
 ['title X\nconcept a "A"\nversion 2','Line 3: Unsupported IR version 2.'],
 ['subject general\nversion 2','Line 1: Unknown statement subject.'],
 ['version 1\nversion 2','Line 2: Unsupported IR version 2.'],
 [`version 1\nconcept a "A" shape=${shapeId}`,'Line 2: Unknown option shape.'],
];
for(const [text,message] of V1_ERRORS)assert.throws(()=>parseIr(text),(e:unknown)=>e instanceof IrSyntaxError&&e.message===message,`${JSON.stringify(text)} raises version 1's error`);
ok();
// The compact extractor end to end, over a fake model whose answers carry version-2 lines. A document generation must
// return exactly what it returned at 503dda7 (digests of the whole result or failure, latency zeroed): model output
// cannot reach the v2 features, nor change success, attempts, billing, warnings or the response's ir (section 6).
{
 const doc=['# Orders','The web app sends orders to the API service.','The API service writes orders to Postgres.','A queue carries order events to a worker that emails the customer.'].join('\n');
 const fake=(lines:string[]):CompactModel=>({name:'fake',rate:{input:0,output:0,per:1e6},maxOutput:4000,prompt:()=>({text:['x'],body:{}}),
  async *send(_a,_m,_s,final){for(const l of lines)yield l;final.tokens={input:10,cached:0,output:5};final.costUsd=0;}});
 const run=async(lines:string[])=>{
  try{const r=await generateCompact(doc,{openai:''},AbortSignal.timeout(10000),undefined,undefined,fake(lines));r.usage.latencyMs=0;return {ok:r};}
  catch(e){const x=e as Error&{usage?:Usage;raw?:string};if(x.usage)x.usage.latencyMs=0;return {error:x.message,usage:x.usage,raw:x.raw};}
 };
 // The shape= line is skipped, which leaves one grounded component: the generation repairs once, then fails.
 const fails=await run(['title Orders',`concept web "Web app" role=actor kind=client domain=software ev=L2 desc="Sends orders." shape=${shapeId}`,'concept api "API service" role=actor kind=service domain=software ev=L2 desc="Receives orders."','rel web -> api request "sends" ev=L2']);
 assert.match(fails.error??'',/fewer than two grounded components/);assert.equal(fails.usage?.attempts,2,'a skipped shape= line still costs the repair');
 assert.equal(sha(fails),'d5a732495ce67fd8a952a819afdaa80bd58939a63c42d26963841bba05727ad7','the failing generation is unchanged');
 // The version and subject lines are skipped with a warning each, and the shape= concept is left out.
 const passes=await run(['version 2','title Orders','subject general','summary Orders flow from the web app to Postgres.','concept web "Web app" role=actor kind=client domain=software ev=L2 desc="Sends orders."','concept api "API service" role=actor kind=service domain=software ev=L2 desc="Receives orders."',`concept db "Postgres" role=resource kind=database domain=software ev=L3 desc="Stores orders." shape=${shapeId}`,'concept pg "Postgres" role=resource kind=database domain=software ev=L3 desc="Stores orders."','rel web -> api request "sends" ev=L2','rel api -> pg write "writes" ev=L3','subject software']);
 assert(passes.ok,'the generation succeeds');assert.equal(passes.ok.usage.attempts,1);
 assert.deepEqual(passes.ok.warnings,['Line 1: Unsupported IR version 2.','Line 1: Unknown statement subject.','Line 1: Unknown option shape.','Line 1: Unknown statement subject.'].map(m=>`Skipped a line the extractor wrote incorrectly: ${m}`));
 assert.deepEqual(passes.ok.ir.concepts.map(c=>c.id),['web','api','pg']);assert(passes.ok.ir.concepts.every(c=>c.shape===undefined));
 assert.equal(passes.ok.ir.subject,undefined);assert.equal(passes.ok.architecture.subject,undefined);assert.equal(passes.ok.ir.version,1);
 assert.equal(sha(passes),'3764c9bbd2bf036c7a4bd0abf608a0dbfd810d86bba0af3672c932ab1aa4aded','the passing generation is unchanged');
}
// Shapes resolve through the registry only: an unknown id is dropped with a warning, a v1 document cannot carry one.
const unknown=compileIr(v2);
if(!Object.hasOwn(KIT_SHAPES,shapeId)){assert.deepEqual(unknown.warnings,[`Unknown shape ${shapeId} was left out.`]);assert.equal(unknown.architecture.nodes[0].shape,undefined);assert.equal(unknown.architecture.shapes,undefined);}
assert.equal(unknown.architecture.subject,'general');
const v1shape=compileIr({...v2,version:1});assert.equal(v1shape.architecture.nodes[0].shape,undefined);assert.equal(v1shape.architecture.subject,undefined,'a v1 document cannot state a subject');assert.match(v1shape.warnings[0],/needs IR version 2/);
// Registry shapes: over the registry as it stands (once WS-C fills it), and always over a temporary one.
const kitIds=Object.keys(KIT_SHAPES) as CsId[];
const realShapeChecks=kitIds.length?await shapeChecks(kitIds):0;
{
 const dir=mkdtempSync(join(tmpdir(),'check-ir-'));
 try{
  const file=join(dir,'registry-data.json');writeFileSync(file,JSON.stringify(tempRegistry()));
  const run=spawnSync(process.execPath,[...process.execArgv,'--import',SWAP_REGISTRY,fileURLToPath(import.meta.url),REGISTRY_CHILD],{encoding:'utf8',
   env:{...process.env,CHECK_IR_REGISTRY:new URL('../lib/shapes/registry-data.json',import.meta.url).href,CHECK_IR_REGISTRY_TEMP:pathToFileURL(file).href}});
  assert.equal(run.status,0,`the shape checks over a temporary registry-data.json failed:\n${run.stderr}`);
  assert.match(run.stdout,/^registry child: 5 checks\n$/,'the child ran every shape check, the cap included');
 }finally{rmSync(dir,{recursive:true,force:true});}
}
// architectureToIr writes the subject and shapes (as version 2) and never the rep; compiling restores the subject.
const general=compileIr(waterIr,{resolver:'domain'}).architecture,asIr=architectureToIr(general);
assert.equal(asIr.version,2);assert.equal(asIr.subject,'general');assert(!serializeIr(asIr).includes('rep'),'rep is not written to IR text');
const restored=compileIr(parseIr(serializeIr(asIr)),{tours:false,resolveIcons:false}).architecture;
assert.equal(restored.subject,'general');assert.deepEqual(restored.nodes.map(n=>n.icon),general.nodes.map(n=>n.icon));assert(restored.nodes.every(n=>n.rep===undefined));
assert.equal(architectureToIr({...general,subject:undefined,nodes:general.nodes.map(n=>({...n,shape:shapeId}))}).version,2,'a node shape makes the text version 2');
ok();
console.log(`IR checks passed: ${checks}. ${projects} projects round-trip losslessly with identical SVG; planned tours reach ${toured}/${edges} connections, with the rest disclosed in ${disclosed} projects. The water cycle under the domain resolver: ${wa.nodes.length} nodes (${wa.nodes.map(n=>`${n.label} ${n.icon}/${n.rep?.status}`).join(', ')}), 0 software-family icons, Ocean not a coral reef, subject ${wa.subject}.`);
console.log(`Registry shapes: 5 checks over a temporary registry of ${MAX_SHAPES+1} specs; ${kitIds.length?`${realShapeChecks} over the ${kitIds.length} registry specs`:'the registry itself is still empty (WS-C fills it)'}.`);
