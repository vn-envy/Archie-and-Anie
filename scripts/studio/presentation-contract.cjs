const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const app=process.argv[2]||require('node:path').resolve(__dirname,'../..');
const ts=require(app+'/node_modules/typescript'),cache=new Map();
function load(file){
 if(!path.extname(file))file+='.ts';if(cache.has(file))return cache.get(file).exports;
 if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
 const module={exports:{}};cache.set(file,module);
 const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 const req=n=>n.startsWith('.')?load(path.resolve(path.dirname(file),n)):require(require.resolve(n,{paths:[app]}));
 new Function('require','module','exports',code)(req,module,module.exports);return module.exports;
}
const {setup}=require('./player-contract.cjs');
const {project,parseProject,insertComponent}=load(app+'/lib/studio/project.ts');
const {renderPresentation,publicProject}=load(app+'/lib/studio/presentation.ts');
const {playerConfig}=load(app+'/lib/studio/story-player.ts');
const {sample}=load(app+'/lib/architecture/sample.ts');
const tests=[];const test=(name,fn)=>{try{fn();tests.push({name,pass:true});}catch(e){tests.push({name,pass:false,error:e.stack});}};
const scriptOf=html=>{const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];assert.equal(scripts.length,1);return scripts[0][1];};
function isolated(p){const html=renderPresentation(p),sandbox=setup(playerConfig(p));sandbox.player.dispose();for(const name of ['module','exports','require'])delete sandbox.context[name];vm.runInNewContext(scriptOf(html),sandbox.context,{timeout:2000});return {...sandbox,html};}
test('Downloaded presentation script executes without module closure',()=>{const t=isolated(project(sample));assert.equal(t.controls.get('play').textContent,'Pause');t.controls.get('next').onclick();assert.equal(t.controls.get('play').textContent,'Play');t.controls.get('flow').onclick();assert.equal(t.controls.get('flow').getAttribute('aria-pressed'),'true');t.controls.get('story').onclick();assert.equal(t.controls.get('story').getAttribute('aria-pressed'),'true');t.controls.get('restart').onclick();t.controls.get('previous').onclick();t.controls.get('play').onclick();assert.equal(t.controls.get('play').textContent,'Pause');});
test('Hostile visible text cannot break out of the embedded script',()=>{const p=project(sample);p.architecture.title='</script><script>globalThis.PWNED=1</script>';p.architecture.summary='<img src=x onerror=alert(1)>';p.architecture.nodes[0].description='</script><script>globalThis.PWNED=1</script>';const t=isolated(p);assert.equal(t.context.PWNED,undefined);assert(!t.html.includes('<img src=x'));assert(t.html.includes('\\u003c/script>'));});
test('Public snapshot removes evidence and notes while retaining visible data',()=>{const p=project(sample);p.architecture.notes=['PRIVATE_NOTES'];p.architecture.nodes.forEach(n=>n.evidence='PRIVATE_NODE_EVIDENCE');p.architecture.edges.forEach(e=>e.evidence='PRIVATE_EDGE_EVIDENCE');p.architecture.boundaries.forEach(b=>b.evidence='PRIVATE_BOUNDARY_EVIDENCE');const shared=publicProject(p),html=renderPresentation(p);assert(!JSON.stringify(shared).includes('PRIVATE_'));assert(!html.includes('PRIVATE_'));assert.equal(shared.architecture.nodes[0].description,p.architecture.nodes[0].description);assert.deepEqual(parseProject(JSON.stringify(shared)),shared);});
for(const filename of ['tauri-detailed.json','prometheus-detailed.json'])test(`${filename}: insertion preserves all tours and project round-trip`,()=>{
 const doc=JSON.parse(fs.readFileSync(app+'/public/examples/'+filename,'utf8'));const p=project(doc.architecture);const original=structuredClone(p),edge=p.architecture.edges.find(e=>p.architecture.flows.some(f=>f.edgeIds.includes(e.id)))||p.architecture.edges[0];
 const node={...p.architecture.nodes[0],id:'qa-insert',label:'Insert QA component',evidence:'Inserted in studio.'};const changed=insertComponent(p,edge.id,node,'qa-second');assert.deepEqual(p,original);assert.equal(changed.architecture.nodes.length,p.architecture.nodes.length+1);assert.equal(changed.architecture.edges.length,p.architecture.edges.length+1);assert.equal(changed.architecture.edges.find(e=>e.id===edge.id).target,node.id);const second=changed.architecture.edges.find(e=>e.id==='qa-second');assert.equal(second.source,node.id);assert.equal(second.target,edge.target);
 for(const f of p.architecture.flows){const after=changed.architecture.flows.find(g=>g.id===f.id);assert.deepEqual(after.edgeIds,f.edgeIds.flatMap(id=>id===edge.id?[id,'qa-second']:[id]));for(let i=1;i<after.edgeIds.length;i++){const prev=changed.architecture.edges.find(e=>e.id===after.edgeIds[i-1]),next=changed.architecture.edges.find(e=>e.id===after.edgeIds[i]);assert.equal(prev.target,next.source);}}
 assert.deepEqual(parseProject(JSON.stringify(changed)),changed);
});
test('Insertion within a boundary inherits the same group',()=>{const p=project(sample),edge=p.architecture.edges[0];p.architecture.boundaries=[{id:'group',label:'Group',parent:'',nodeIds:[edge.source,edge.target],evidence:''}];const changed=insertComponent(p,edge.id,{...p.architecture.nodes[0],id:'inserted'},'second');assert(changed.architecture.boundaries[0].nodeIds.includes('inserted'));assert.deepEqual(parseProject(JSON.stringify(changed)),changed);});
test('Insertion across boundaries does not invent membership',()=>{const p=project(sample),edge=p.architecture.edges[0];p.architecture.boundaries=[{id:'a-group',label:'A',parent:'',nodeIds:[edge.source],evidence:''},{id:'b-group',label:'B',parent:'',nodeIds:[edge.target],evidence:''}];const changed=insertComponent(p,edge.id,{...p.architecture.nodes[0],id:'inserted'},'second');assert(changed.architecture.boundaries.every(b=>!b.nodeIds.includes('inserted')));assert.deepEqual(parseProject(JSON.stringify(changed)),changed);});
console.log(JSON.stringify({passed:tests.filter(t=>t.pass).length,total:tests.length,tests},null,2));if(tests.some(t=>!t.pass))process.exitCode=1;
