import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {explainMode,explainFor,type ExplainMode} from '../lib/explain/flag.ts';
import {canonicalJson,csIdOf} from '../lib/shapes/id.ts';
import {pruneShapes} from '../lib/shapes/prune.ts';
import {KIT_SHAPES,KIT_SHAPE_NAMES,MAX_SHAPES,assertShapes,shapeById,shapeByName} from '../lib/shapes/registry.ts';
import {ART_STATES,CS_ID,KIT_MAJOR,KIT_MAJORS,ShapeError,type CsId,type IconArt,type ShapeSpec} from '../lib/shapes/types.ts';
import {addArtSource,artFor,artIdsOf,ArtMissing,mapSource} from '../lib/art/source.ts';
import {isometryShape} from '../lib/architecture/isometry-assets.ts';
import type {IconId} from '../lib/architecture/icon-catalog.ts';
import type {Architecture,Node} from '../lib/architecture/model.ts';
import type {IconStatus as RepStatus} from '../lib/architecture/rep.ts';
import type {IconStatus as ResolverStatus} from '../lib/ir/resolve-icon.ts';

/** The P2 explain contracts (docs/strategy/p2-explain-foundation-plan.md, WS-0): the EXPLAIN switch (D1, D1a), the
 *  canonical JSON that shape ids hash (D5), shape pruning (D18) and the registry-only rule (D17) over the registry as
 *  it stands, and the art seam (D7). WS-F extends it with the lesson rows.
 *  Run: node --import tsx scripts/check-explain.ts */
let checks=0;const ok=()=>checks++;

// rep.ts and the resolver name the same three statuses: a compile-time check, so tsc fails if either drifts.
const sameStatus:[RepStatus] extends [ResolverStatus]?[ResolverStatus] extends [RepStatus]?true:never:never=true;
assert(sameStatus);ok();

// ---- The switch (D1): trimmed, lower-cased, then off | staff | on; anything else is off.
// Like lib/commerce/runtime.ts `setting`: a missing name reads as ''.
const env=(vars:Record<string,string|undefined>)=>{const read:string[]=[];const setting=(k:string)=>{read.push(k);return vars[k]??'';};return {setting,read};};
{
 // An unknown value is logged once per isolate (this runs first, so nothing has warned yet).
 const logged:string[]=[],log=console.log;console.log=(...a:unknown[])=>{logged.push(a.map(String).join(' '));};
 try{
  assert.equal(explainMode(env({EXPLAIN:'beta'}).setting),'off');
  assert.equal(explainMode(env({EXPLAIN:'yes'}).setting),'off');
  assert.equal(explainMode(env({EXPLAIN:'BETA'}).setting),'off');
  assert.equal(explainMode(env({EXPLAIN:''}).setting),'off');
  assert.equal(explainMode(env({EXPLAIN:'on'}).setting),'on');
 }finally{console.log=log;}
 assert.deepEqual(logged.map(l=>JSON.parse(l)),[{event:'explain_unknown_value',value:'beta'}],'one log line for the first unknown value, none after');
}
const modes:[string|undefined,ExplainMode][]=[[undefined,'off'],['','off'],['   ','off'],['off','off'],['OFF','off'],['staff','staff'],[' Staff\n','staff'],['on','on'],['ON','on'],['\ton ','on'],
 ['beta','off'],['yes','off'],['true','off'],['1','off'],['enabled','off'],['o n','off'],['staff,on','off']];
for(const [v,want] of modes)assert.equal(explainMode(env({EXPLAIN:v}).setting),want,JSON.stringify(v));
assert.equal(explainMode(()=>undefined as unknown as string),'off','a setting that returns nothing is off');
ok();

// ---- Who may use it (D1a): every mode needs a signed-in account; staff means an admin; off reads nothing else.
const admins={ADMIN_EMAILS:'Owner@Example.com, second@example.com',ADMIN_GITHUB_IDS:'42'};
const owner={email:'owner@example.com',github_id:null},octo={email:null,github_id:'42'},someone={email:'someone@example.com',github_id:'7'},blank={email:null,github_id:null};
for(const mode of ['off','staff','on','beta',undefined]){
 for(const account of [null,undefined]){const e=env({EXPLAIN:mode,...admins});assert.equal(explainFor(account,e.setting),false,`signed out under ${mode}`);assert.deepEqual(e.read,[],'a signed-out viewer reads no setting');}
}
for(const account of [owner,octo,someone,blank]){
 const e=env({EXPLAIN:'off',...admins});assert.equal(explainFor(account,e.setting),false,'off is off for admins too');assert.deepEqual(e.read,['EXPLAIN'],'off never asks who is an admin');
 assert.equal(explainFor(account,env({EXPLAIN:'on',...admins}).setting),true,'on admits every signed-in account');
 assert.equal(explainFor(account,env({EXPLAIN:'beta',...admins}).setting),false,'an unknown value is off');
}
assert.equal(explainFor(owner,env({EXPLAIN:'staff',...admins}).setting),true,'staff: an admin by email, compared case-insensitively');
assert.equal(explainFor(octo,env({EXPLAIN:'staff',...admins}).setting),true,'staff: an admin by GitHub id');
assert.equal(explainFor(someone,env({EXPLAIN:'staff',...admins}).setting),false,'staff: not an admin');
assert.equal(explainFor(blank,env({EXPLAIN:'staff',...admins}).setting),false,'staff: an account with neither');
assert.equal(explainFor(owner,env({EXPLAIN:' STAFF '}).setting),false,'staff with no admin configured admits nobody');
ok();

// ---- canonicalJson (D5): sorted keys at every level, no whitespace, String(n), arrays in order.
assert.equal(canonicalJson({b:1,a:{d:[3,{z:1,y:2}],c:'x'}}),'{"a":{"c":"x","d":[3,{"y":2,"z":1}]},"b":1}');
assert.equal(canonicalJson({a:1,b:2}),canonicalJson({b:2,a:1}),'insertion order does not matter');
assert.equal(canonicalJson([3,1,2]),'[3,1,2]','arrays keep their order');
for(const [n,s] of [[0,'0'],[-0,'0'],[1.5,'1.5'],[0.1,'0.1'],[1e21,'1e+21'],[5e-7,'5e-7'],[-12,'-12'],[100,'100']] as [number,string][])assert.equal(canonicalJson(n),s,String(n));
for(const s of ['','a"b','line\nbreak','tab\t','é',' ','</script>'])assert.equal(canonicalJson(s),JSON.stringify(s));
assert.equal(canonicalJson(null),'null');assert.equal(canonicalJson(true),'true');assert.equal(canonicalJson([]),'[]');assert.equal(canonicalJson({}),'{}');
assert.equal(canonicalJson({'10':1,'9':2,b:3,B:4,_:5}),'{"10":1,"9":2,"B":4,"_":5,"b":3}','keys sort as strings, by UTF-16 code unit');
assert.equal(canonicalJson(Object.assign(Object.create(null),{b:1,a:2})),'{"a":2,"b":1}','a null-prototype object is plain');
const shared={x:1};assert.equal(canonicalJson({a:shared,b:shared}),'{"a":{"x":1},"b":{"x":1}}','a value seen twice is not a cycle');
const sortDeep=(v:unknown):unknown=>Array.isArray(v)?v.map(sortDeep):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sortDeep((v as Record<string,unknown>)[k])])):v;
const sample={kit:1,label:'Kettle',family:'amber',parts:[{p:'box',id:'body',w:2,h:1.5,d:2},{p:'spout',at:[1,0.5,2]}],motion:{part:'body',verb:'steam',amount:0.4}};
assert.equal(canonicalJson(sample),JSON.stringify(sortDeep(sample)),'for plain data it is JSON with sorted keys');
const cyclic:Record<string,unknown>={};cyclic.self=cyclic;
class Thing{a=1}
const symbolKeyed={a:1,[Symbol('s')]:2};
const holey:unknown[]=[1];holey[2]=3;
for(const [bad,what] of [[NaN,'NaN'],[Infinity,'Infinity'],[-Infinity,'-Infinity'],[undefined,'undefined'],[{a:undefined},'an undefined value'],[[1,undefined],'an undefined item'],
 [holey,'a hole'],[()=>1,'a function'],[Symbol('x'),'a symbol'],[BigInt(10),'a bigint'],[new Date(0),'a Date'],[new Map(),'a Map'],[new Thing(),'a class instance'],
 [symbolKeyed,'symbol keys'],[cyclic,'a cycle'],[{a:{b:[NaN]}},'a nested NaN']] as [unknown,string][])
 assert.throws(()=>canonicalJson(bad),TypeError,what);
ok();

// ---- csIdOf: cs_ + 12 hex of the hash, which the caller passes (ids are made in Node only).
const sha=(s:string)=>createHash('sha256').update(s,'utf8').digest('hex');
assert.equal(csIdOf(canonicalJson({}),sha),'cs_44136fa355b3','sha256("{}") starts 44136fa355b3');
const sampleId=csIdOf(canonicalJson(sample),sha);
assert.match(sampleId,CS_ID);assert.equal(sampleId,csIdOf(canonicalJson(JSON.parse(JSON.stringify(sample))),sha),'the id is the content: a copy has the same id');
assert.notEqual(sampleId,csIdOf(canonicalJson({...sample,kit:2}),sha),'the spec\'s own kit major is hashed with the rest');
assert.throws(()=>csIdOf('{}',s=>sha(s).toUpperCase()),ShapeError);assert.throws(()=>csIdOf('{}',()=>'abc'),ShapeError);
assert(KIT_MAJORS.includes(KIT_MAJOR)&&KIT_MAJOR===1);
assert(new ShapeError('x').issues.length===0&&new ShapeError('x') instanceof Error&&new ShapeError('x').name==='ShapeError');
ok();

// ---- pruneShapes (D18): unused specs go; an empty map takes its key with it; key order is kept.
const spec=sample as unknown as ShapeSpec;
const node=(id:string,extra:Partial<Node>={}):Node=>({id,label:id,kind:'service',description:'',evidence:'',...extra});
const graph=(extra:Partial<Architecture>={}):Architecture=>({title:'T',summary:'',nodes:[node('a'),node('b')],edges:[],boundaries:[],flows:[],notes:[],...extra});
const plain=graph();assert.equal(pruneShapes(plain),plain,'no shapes key: the very same object');
const [x,y,z]=['cs_aaaaaaaaaaaa','cs_bbbbbbbbbbbb','cs_cccccccccccc'] as CsId[];
const all=graph({nodes:[node('a',{shape:x}),node('b',{shape:y})],shapes:{[x]:spec,[y]:spec},subject:'general'});
const allBefore=JSON.stringify(all),pruned=pruneShapes(all);
assert.notEqual(pruned,all,'a copy');assert.equal(JSON.stringify(pruned),allBefore,'nothing to drop: same bytes, same key order');
const some=graph({nodes:[node('a',{shape:x}),node('b')],shapes:{[z]:spec,[x]:spec,[y]:spec},subject:'general'});
const someBefore=JSON.stringify(some);
assert.deepEqual(Object.keys(pruneShapes(some).shapes!),[x]);assert.deepEqual(Object.keys(pruneShapes(some)),Object.keys(some),'shapes keeps its place');
assert.equal(JSON.stringify(some),someBefore,'the input is not changed');
const none=pruneShapes(graph({shapes:{[x]:spec}}));
assert(!Object.hasOwn(none,'shapes'),'nothing used: the key is deleted');assert.equal(JSON.stringify(none),JSON.stringify(plain),'and the graph is a version-1 graph again');
assert(!Object.hasOwn(pruneShapes(graph({shapes:{}})),'shapes'),'an empty map goes');
assert(!Object.hasOwn(pruneShapes(graph({shapes:undefined})),'shapes'),'an undefined map goes');
const stray=pruneShapes(graph({nodes:[node('a',{shape:z})],shapes:{[x]:spec}}));
assert(!Object.hasOwn(stray,'shapes')&&stray.nodes[0].shape===z,'pruning never edits nodes; assertShapes refuses the dangling shape');
const partial=pruneShapes({nodes:[node('a',{shape:x})],shapes:{[x]:spec,[y]:spec}});assert.deepEqual(Object.keys(partial.shapes!),[x],'works on any value with nodes and shapes');
ok();

// ---- The registry (D17) as it stands, and assertShapes: registry specs only, at most MAX_SHAPES, every shape named.
const registry=JSON.parse(readFileSync('lib/shapes/registry-data.json','utf8')) as {names:Record<string,string>;specs:Record<string,unknown>;retired:string[]};
assert.deepEqual(Object.keys(registry).sort(),['names','retired','specs'],'registry-data.json holds names, specs and retired');
assert.equal(Object.getPrototypeOf(KIT_SHAPES),null);assert(Object.isFrozen(KIT_SHAPES)&&Object.isFrozen(KIT_SHAPE_NAMES));
assert.deepEqual(Object.keys(KIT_SHAPES).sort(),Object.keys(registry.specs).sort(),'every spec ever shipped, retired ones included');
for(const [name,id] of Object.entries(KIT_SHAPE_NAMES))assert(!registry.retired.includes(id)&&shapeByName(name)?.id===id,`${name} names a current shape`);
assert.equal(MAX_SHAPES,12);
const absent='cs_000000000000' as CsId;assert(!Object.hasOwn(KIT_SHAPES,absent),'the test id is not a real shape');
for(const k of ['__proto__','toString','constructor','hasOwnProperty',absent,'cs_','CS_AAAAAAAAAAAA',''])assert.equal(shapeById(k),undefined,k);
for(const k of ['__proto__','toString','constructor',''])assert.equal(shapeByName(k),undefined,k);
const refuses=(a:unknown,why:RegExp)=>assert.throws(()=>assertShapes(a as Architecture),(e:unknown)=>e instanceof ShapeError&&why.test(e.message));
assertShapes(graph());assertShapes(graph({shapes:{}}));assertShapes({nodes:[]});
refuses(graph({nodes:[node('a',{shape:absent})]}),/does not include/);
refuses(graph({nodes:[node('a',{shape:'toString' as CsId})],shapes:{}}),/does not include/);
refuses(graph({shapes:{[absent]:spec}}),/not in the kit/);
refuses(graph({nodes:[node('a',{shape:absent})],shapes:{[absent]:spec}}),/not in the kit/);
refuses({nodes:[],shapes:JSON.parse('{"__proto__":{"kit":1}}')},/not in the kit/);
refuses(graph({shapes:Object.fromEntries(Array.from({length:MAX_SHAPES+1},(_,i)=>[`cs_${i.toString(16).padStart(12,'0')}`,spec]))}),/at most 12/);
for(const bad of [null,[],'cs_000000000000',1])refuses({nodes:[],shapes:bad},/map shape ids/);
const ids=Object.keys(KIT_SHAPES) as CsId[];
if(ids.length){
 // Once WS-C fills the registry: a registry spec passes in any key order; a changed one does not.
 const id=ids[0],kit=KIT_SHAPES[id],flipped=JSON.parse(canonicalJson(kit)) as ShapeSpec;
 assertShapes(graph({nodes:[node('a',{shape:id})],shapes:{[id]:flipped}}));
 refuses(graph({nodes:[node('a',{shape:id})],shapes:{[id]:{...flipped,label:flipped.label+'!'}}}),/differs/);
 refuses(graph({nodes:[node('a',{shape:id})],shapes:{[id]:{...flipped,size:undefined}}}),/differs/);
 assert.throws(()=>{(kit as {label:string}).label='changed';},TypeError,'registry specs are frozen');
}
ok();

// ---- The art seam (D7): a chain of sources; renderers read only through artFor.
const fake=(tag:string):IconArt=>Object.fromEntries(ART_STATES.map(s=>[s,{clean:`<g data-fake="${tag}-${s}"/>`,animated:`<g data-fake="${tag}-${s}-animated"/>`}])) as IconArt;
const bundled=artFor('service');
assert.deepEqual(Object.keys(bundled).sort(),[...ART_STATES].sort(),'a library entry has exactly the six states');
for(const s of ART_STATES)assert(typeof bundled[s].clean==='string'&&typeof bundled[s].animated==='string'&&bundled[s].clean.length>0);
assert.equal(isometryShape('service',false),bundled.light.clean,'isometry-assets draws what artFor returns');
for(const id of ['__proto__','toString','zz_none'])assert.throws(()=>artFor(id as IconId),(e:unknown)=>e instanceof ArtMissing&&e.id===id&&e.name==='ArtMissing');
const later=mapSource(new Map([['zz_later' as IconId,fake('later')],['service',fake('ignored')]]));
addArtSource(later);assert.equal(artFor('zz_later' as IconId).light.clean,'<g data-fake="later-light"/>','a source added last answers for ids nothing else has');
assert.equal(artFor('service'),bundled,'but never shadows an earlier one');
const first=mapSource(new Map([['service',fake('first')]])),firstAgain=mapSource(new Map([['service',fake('second')]]));
addArtSource(first,'first');assert.equal(artFor('service').dark.clean,'<g data-fake="first-dark"/>','a source added first wins');
addArtSource(firstAgain,'first');addArtSource(first,'first');addArtSource(first,'last');
assert.equal(artFor('service').dark.clean,'<g data-fake="second-dark"/>','adding the same source again is a no-op: it does not move');
assert.equal(isometryShape('service',true),'<g data-fake="second-dark"/>','the renderer reads through the chain');
assert(!artFor('database').light.clean.includes('data-fake'),'other ids still come from the bundle');
const drawn=graph({nodes:[node('a',{icon:'tree'}),node('b',{kind:'database'}),node('c',{icon:'cloud',shape:x}),node('d',{icon:'tree'}),node('e',{icon:'rain',shape:absent})],shapes:{[x]:spec}});
assert.deepEqual(artIdsOf(drawn),['database','rain','tree'],'sorted and distinct; a node drawn from its own kit shape needs no library art; a shape the diagram lacks falls back');
assert.deepEqual(artIdsOf(graph()),['service']);
ok();

// ---- The seam is the only way in: nothing imports the artwork or the bundled source directly.
const CODE=/\.(?:[mc]?[jt]s|tsx|jsx)$/;
const walk=(dir:string):string[]=>!existsSync(dir)?[]:readdirSync(dir).flatMap(n=>{if(n==='node_modules'||n.startsWith('.'))return [];const f=`${dir}/${n}`;return statSync(f).isDirectory()?walk(f):CODE.test(n)?[f]:[];});
const importers=(re:RegExp)=>['app','components','lib','scripts','hooks','build','proxy.ts','vite.config.ts'].flatMap(d=>existsSync(d)&&statSync(d).isFile()?[d]:walk(d))
 .filter(f=>[...readFileSync(f,'utf8').matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|\bimport\s+)['"]([^'"]+)['"]/g)].some(m=>re.test(m[1])));
assert.deepEqual(importers(/isometry-data\.json$/),['lib/art/bundled.ts'],'only lib/art/bundled.ts imports isometry-data.json');
assert.deepEqual(importers(/(?:^|\/)art\/bundled(?:\.ts)?$|^\.\/bundled(?:\.ts)?$/),['lib/art/default.ts'],'only lib/art/default.ts imports bundled.ts');
ok();

console.log(`PASS: ${checks} explain contract checks (EXPLAIN off/staff/on with unknown values off and logged once, signed-in viewers only, staff = admins; canonical JSON and cs_ ids; shape pruning; registry-only shapes over ${ids.length} registry specs; the art source chain and its single entry point).`);
