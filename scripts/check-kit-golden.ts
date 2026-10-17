import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import vm from 'node:vm';
import {createKit,type IconDef,type Kit,type KitPalette,type Shape} from '../lib/shapes/kit/isogen.ts';
import {MONO,isMonoState} from '../lib/shapes/kit/mono.ts';
import {ART_STATES,type ArtState} from '../lib/shapes/types.ts';

/** Exit criterion 2 (docs/strategy/p2-explain-foundation-plan.md, WS-B and D9): the TypeScript port of isogen.js,
 *  lib/shapes/kit/isogen.ts, reproduces the generator. It compares only and never writes art.
 *  (a) Reference: isogen.js and the 7 definition files run in a node:vm context with code generation off, in the
 *      order of assets/isometry/CHANGES.md ("loaded in that order"); label, family and group come from
 *      assets/isometry/index.json (120 of the 193 sourced icons have none in source); pal() is patched with the MONO
 *      tokens; then buildAll over the 6 states.
 *  (b) Port: a vm context whose global object is createKit(), running only the 7 definition files, which stay
 *      JavaScript.
 *  (c) Gate: port == reference, byte for byte, for 193/193 icons x 12 variants (6 states x clean/animated).
 *  Also: createKit() holds every global isogen.js defines, with the same arity and the same constants (STATES gains
 *  the two mono states); pal() equals isogen.js for the 4 colour states and gives MONO for the 2 mono states; the
 *  {t:'path'} passthrough; and no vm, eval or Function in the port.
 *  Run: node --import tsx scripts/check-kit-golden.ts */
const started=performance.now();
let checks=0;const ok=()=>checks++;

const SOURCE='assets/isometry/source';
/** The definition files, in the order assets/isometry/CHANGES.md gives (later files override by id). */
const DEFINITIONS=['icons-v7-arch.js','icons-v7-frontend.js','icons-v7-ai.js','icons-v7b-redesign.js','icons-v8-future.js','icons-v9-business.js','icons-v9-growth-org-cognition.js'];
const MODES=['clean','animated'] as const;
const STATES:readonly ArtState[]=ART_STATES;
const NO_CODEGEN={codeGeneration:{strings:false,wasm:false}};
const source=(f:string)=>readFileSync(`${SOURCE}/${f}`,'utf8');
const SOURCED=193;
type IndexEntry={id:string;label:string;group:string;family:string};
const index=JSON.parse(readFileSync('assets/isometry/index.json','utf8')) as {count:number;states:string[];icons:IndexEntry[]};
const byId=new Map(index.icons.map(i=>[i.id,i]));
assert.equal(index.icons.length,index.count);assert.deepEqual(index.states,[...STATES],'the library index lists the 6 art states in ART_STATES order');
/** A vm global, seen from here. The context objects are null-prototype records whose values come from the vm realm. */
type Globals=Record<string,unknown>;
const run=(ctx:vm.Context,f:string)=>new vm.Script(source(f),{filename:f}).runInContext(ctx,{timeout:3000});
/** label, family and group from the index, for every icon the source defines (the vm keeps any other own fields). */
const injectMeta=(icons:Record<string,IconDef>)=>{for(const id of Object.keys(icons)){const m=byId.get(id);assert.ok(m,`${id} is defined in source but missing from assets/isometry/index.json`);Object.assign(icons[id],{label:m.label,family:m.family,group:m.group});}};
const key=(mode:string,st:string,id:string)=>`icons/${mode}/${st}/${id}.svg`;

// ---- The inventory: createKit() holds every global isogen.js defines (isogen.js:7-320), ICONS and ANIM included.
const bare=Object.create(null) as Globals;vm.createContext(bare,NO_CODEGEN);run(bare,'isogen.js');
const kitShape=createKit() as unknown as Globals;
assert.deepEqual(Object.keys(kitShape).sort(),Object.keys(bare).sort(),'createKit() holds exactly the globals isogen.js defines');
for(const name of Object.keys(bare)){
 const a=bare[name],b=kitShape[name];
 if(typeof a==='function'){assert.equal(typeof b,'function',name);assert.equal((b as ()=>void).length,(a as ()=>void).length,`${name} takes as many parameters as in isogen.js`);continue;}
 const expected=name==='STATES'?JSON.stringify([...(a as string[]),'mono-light','mono-dark']):JSON.stringify(a);
 assert.equal(JSON.stringify(b),expected,`${name} has the value isogen.js gives it${name==='STATES'?', plus the two mono states':''}`);
}
assert.deepEqual((kitShape.STATES as string[]),[...STATES],'STATES is the 6 art states');
{const k1=createKit(),k2=createKit();k1.ICONS.x={build:()=>[],family:'blue'};assert.notEqual(k1.ICONS,k2.ICONS);assert.deepEqual(Object.keys(k2.ICONS),[],'every kit is fresh: registries are never shared');}
ok();

// ---- pal(): isogen.js for the 4 colour states, a copy of the MONO tokens for the 2 mono states (every family).
{
 const kit=createKit(),refPal=bare.pal as (f:string,s:string)=>KitPalette;
 for(const family of ['blue','violet','teal','amber'])for(const st of STATES){
  const got=kit.pal(family,st);
  if(isMonoState(st)){assert.deepEqual({...got},{...MONO[st]},`${family} ${st} is the MONO tokens`);assert.notEqual(got,MONO[st],'pal returns a copy');}
  else assert.equal(JSON.stringify(got),JSON.stringify(refPal(family,st)),`${family} ${st} equals isogen.js pal()`);
 }
 assert.deepEqual(Object.keys(MONO['mono-light']),Object.keys(refPal('blue','light')),'MONO names every token pal() names, in the same order');
 assert.deepEqual(Object.keys(MONO['mono-dark']),Object.keys(refPal('blue','light')));
}
ok();

// ---- The {t:'path'} passthrough (for WS-C): emitted as written; layout never moves it.
{
 const kit=createKit(),p=kit.pal('blue','light'),d='M0 0A10 5.77 0 0 0 20 0C20 6 0 6 0 0Z';
 const path=(o:Partial<Shape>):Shape=>({t:'path',d,fill:'face',stroke:'stroke',w:1.7,...o});
 assert.equal(kit.emit([path({})],p,false,1),`<path d="${d}" fill="#f3f7fc" stroke="#3c76b9" stroke-width="1.7" stroke-linejoin="round"/>`,'filled: written like a poly');
 assert.equal(kit.emit([path({stroke:null})],p,false,1),`<path d="${d}" fill="#f3f7fc" stroke-linejoin="round"/>`,'no stroke');
 assert.equal(kit.emit([path({fill:'none',stroke:'detail',w:2.2,dashed:true})],p,true,1),`<path d="${d}" fill="none" stroke="#357ac9" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="5 4"/>`,'unfilled: written like a line');
 assert.equal(kit.emit([path({fill:'gold',stroke:'goldEdge',w:1})],kit.pal('teal','mono-dark'),false,1),`<path d="${d}" fill="#c4cad3" stroke="#f3f5f8" stroke-width="1" stroke-linejoin="round"/>`,'mono tokens');
 kit.ICONS.pathy={family:'blue',label:'Pathy',build:()=>[kit.poly([kit.P(0,0,0),kit.P(20,0,0),kit.P(20,20,0)]),path({}),kit.G('m',[path({fill:'none',stroke:'detail',w:2.2})])]};
 kit.ANIM.pathy=()=>({m:kit.lift(4)});
 const L=kit.layout('pathy',100);
 assert.deepEqual(L.shapes[1],path({}),'fit and shiftAll leave a path as written');
 assert.equal(L.shapes[2].ch![0].d,d);
 assert.ok(kit.buildIcon('pathy','dark-active',true).includes(`<path d="${d}" fill="none" stroke="#111722" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`),'inside an animated group, through buildIcon');
}
ok();

// ---- No vm, eval or Function in the port: it runs on request paths.
for(const f of ['lib/shapes/kit/isogen.ts','lib/shapes/kit/mono.ts']){
 const code=readFileSync(f,'utf8').replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
 assert.doesNotMatch(code,/node:vm|\bfrom\s*['"]vm['"]|\beval\s*\(|\bFunction\s*\(|\bnew\s+Function\b|\bimport\s*\(/,`${f} has no vm, eval, Function or dynamic import`);
}
ok();

// ---- (a) The reference: isogen.js + the 7 definition files, pal() patched with MONO.
const refGlobals=Object.create(null) as Globals;vm.createContext(refGlobals,NO_CODEGEN);
for(const f of ['isogen.js',...DEFINITIONS])run(refGlobals,f);
const refIcons=refGlobals.ICONS as Record<string,IconDef>;
const sourced=Object.keys(refIcons);
assert.equal(sourced.length,SOURCED,`the source defines ${SOURCED} icons`);
assert.equal(sourced.filter(id=>!refIcons[id].label).length,120,'120 sourced icons have no label in source, so the index supplies it');
injectMeta(refIcons);
{const basePal=refGlobals.pal as (f:string,s:string)=>KitPalette;refGlobals.pal=(f:string,s:string)=>isMonoState(s)?Object.assign({},MONO[s]):basePal(f,s);}
const reference=(refGlobals.buildAll as (s:readonly string[])=>Record<string,string>)(STATES);
ok();

// ---- (b) The port: the definition files only, with createKit() as their global object.
const kit:Kit=createKit();vm.createContext(kit,NO_CODEGEN);
for(const f of DEFINITIONS)run(kit,f);
assert.deepEqual(Object.keys(kit.ICONS),sourced,'the definition files fill the kit\'s own ICONS, in the same order');
injectMeta(kit.ICONS);
const port=kit.buildAll(STATES);
ok();

// ---- (c) Gate: port == reference for 193/193 x 12, with no tolerance.
{
 assert.deepEqual(Object.keys(port).sort(),Object.keys(reference).sort(),'the same files');
 const variants=sourced.length*STATES.length*MODES.length;assert.equal(Object.keys(port).length,variants);
 const differ:string[]=[];
 for(const id of sourced)for(const st of STATES)for(const mode of MODES){
  const k=key(mode,st,id),a=port[k],b=reference[k];
  if(a!==b){let i=0;while(i<a.length&&a[i]===b[i])i++;differ.push(`${k} at byte ${i}: port ${JSON.stringify(a.slice(i,i+60))} vs isogen.js ${JSON.stringify(b.slice(i,i+60))}`);}
 }
 assert.deepEqual(differ.slice(0,5),[],`port == isogen.js for every variant (${differ.length} of ${variants} differ)`);
 console.log(`(c) port == isogen.js: ${sourced.length}/${sourced.length} icons x ${STATES.length*MODES.length} variants, byte for byte.`);
}
ok();

const ms=Math.round(performance.now()-started);
console.log(`PASS: ${checks} kit port checks in ${ms} ms (inventory and pal, path passthrough, no vm in the port, reference, port, port == isogen.js).`);
