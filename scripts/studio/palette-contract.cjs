const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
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
const {project,parseProject,removeItem}=load(app+'/lib/studio/project.ts');
const {renderSvg}=load(app+'/lib/architecture/render.ts');
const {isometryShape}=load(app+'/lib/architecture/isometry-assets.ts');
const {nodeIcon}=load(app+'/lib/architecture/icon-catalog.ts');
const {sample}=load(app+'/lib/architecture/sample.ts');
const tests=[];const test=(name,fn)=>{try{fn();tests.push({name,pass:true});}catch(e){tests.push({name,pass:false,error:e.message});}};
const palettes=['light','dark','mono-light','mono-dark'];
const markup=(svg,id)=>svg.split('data-node="'+id+'"')[1]?.split('data-node="')[0];
for(const dark of [false,true])for(const componentPalette of palettes)test(`${dark?'Dark':'Light'} canvas / ${componentPalette} assets`,()=>{
 const p={...project(sample),dark,componentPalette};const svg=renderSvg(p.architecture,{dark,componentPalette});
 for(const n of p.architecture.nodes){const expected=isometryShape(nodeIcon(n),componentPalette.endsWith('dark'),false,false,1,componentPalette.startsWith('mono'));assert(markup(svg,n.id).includes(expected),'Wrong authored asset for '+n.id);}
 assert.deepEqual(parseProject(JSON.stringify(p)),p);
});
test('Per-node palette override leaves all remaining icons unchanged',()=>{
 const p=project(sample),first=p.architecture.nodes[0].id;const before=renderSvg(p.architecture,{componentPalette:'light'}),after=renderSvg(p.architecture,{componentPalette:'light',nodePalettes:{[first]:'mono-dark'}});
 assert.notEqual(markup(before,first),markup(after,first));for(const n of p.architecture.nodes.slice(1))assert.equal(markup(before,n.id),markup(after,n.id));
});
test('Legacy dark/mono project migrates to independent component palette',()=>{
 for(const dark of [false,true])for(const mono of [false,true]){const old=project(sample);delete old.componentPalette;delete old.nodePalettes;delete old.presentation;old.dark=dark;old.mono=mono;const p=parseProject(JSON.stringify(old));assert.equal(p.componentPalette,(mono?'mono-':'')+(dark?'dark':'light'));assert.equal(p.dark,dark);assert.equal(p.mono,false);}
});
test('Deleting a node removes only its appearance and dwell override',()=>{
 const p=project(sample),id=p.architecture.nodes[0].id,other=p.architecture.nodes[1].id;p.nodePalettes={[id]:'dark',[other]:'mono-light'};p.presentation.dwell={[id]:2,[other]:5};const removed=removeItem(p,'node',id);assert.deepEqual(removed.nodePalettes,{[other]:'mono-light'});assert.deepEqual(removed.presentation.dwell,{[other]:5});assert.deepEqual(parseProject(JSON.stringify(removed)),removed);
});
test('Missing component overrides are rejected on import',()=>{const p=project(sample);p.nodePalettes.missing='dark';assert.throws(()=>parseProject(JSON.stringify(p)));});
console.log(JSON.stringify({passed:tests.filter(t=>t.pass).length,total:tests.length,tests},null,2));if(tests.some(t=>!t.pass))process.exitCode=1;
