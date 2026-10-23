import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,mkdtempSync,readFileSync,readdirSync,rmSync,statSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {explainMode,explainFor,type ExplainMode} from '../lib/explain/flag.ts';
import {canonicalJson,csIdOf} from '../lib/shapes/id.ts';
import {pruneShapes} from '../lib/shapes/prune.ts';
import {KIT_SHAPES,KIT_SHAPE_NAMES,MAX_SHAPES,assertShapes,shapeById,shapeByName} from '../lib/shapes/registry.ts';
import {ART_STATES,CS_ID,KIT_MAJOR,KIT_MAJORS,ShapeError,type CsId,type IconArt,type ShapeSpec} from '../lib/shapes/types.ts';
import {addArtSource,artFor,artIdsOf,ArtMissing,mapSource,type ArtSource} from '../lib/art/source.ts';
import {isometryShape} from '../lib/architecture/isometry-assets.ts';
import {iconGroups,type IconId} from '../lib/architecture/icon-catalog.ts';
import type {Architecture,Node} from '../lib/architecture/model.ts';
import type {IconStatus as RepStatus} from '../lib/architecture/rep.ts';
import {SOFTWARE_GROUPS,SOFTWARE_WORDS,isSoftwareDiagram,isSoftwareIcon} from '../lib/architecture/software.ts';
import type {IconStatus as ResolverStatus} from '../lib/ir/resolve-icon.ts';
import {LESSON_COPY,LESSON_LIMITS,lessonDocument,lessonFor,parseLessonBody,scriptDocument,type LessonInput} from '../lib/architecture/lesson.ts';
import {UnusableInput,type Usage} from '../lib/architecture/model.ts';
import {HttpError} from '../lib/security/http.ts';

/** The P2 explain contracts (docs/strategy/p2-explain-foundation-plan.md, WS-0): the EXPLAIN switch (D1, D1a), the
 *  canonical JSON that shape ids hash (D5), shape pruning (D18) and the registry-only rule (D17), both over the
 *  registry as it stands and over a temporary registry-data.json in a child process, the software family the
 *  renderer branches on, and the art seam (D7). WS-F adds the lesson's own rules: the bounds and copy of a lesson body
 *  and the evidence document a lesson draws from (section 3.9).
 *  Run: node --import tsx scripts/check-explain.ts */
let checks=0;const ok=()=>checks++;

// The registry group runs this file again in a child process whose registry.ts reads a temporary registry-data.json
// (see tempRegistry). The child runs only its own checks, so the log-once test below stays the parent's first call.
const REGISTRY_CHILD='--registry-child';
/** The child's module hook: registry.ts's own import of registry-data.json resolves to the temporary file. */
const SWAP_REGISTRY='data:text/javascript,'+encodeURIComponent(`import {register} from 'node:module';register(${JSON.stringify('data:text/javascript,'+encodeURIComponent(
 'export async function resolve(s,c,next){const r=await next(s,c);return r.url===process.env.CHECK_EXPLAIN_REGISTRY?{...r,url:process.env.CHECK_EXPLAIN_REGISTRY_TEMP}:r;}'))});`);
if(process.argv[2]===REGISTRY_CHILD){registryChild();process.exit(0);}

// Helpers. Function declarations, so the child above can use them too.
function sha(s:string){return createHash('sha256').update(s,'utf8').digest('hex');}
function node(id:string,extra:Partial<Node>={}):Node{return {id,label:id,kind:'service',description:'',evidence:'',...extra};}
function graph(extra:Partial<Architecture>={}):Architecture{return {title:'T',summary:'',nodes:[node('a'),node('b')],edges:[],boundaries:[],flows:[],notes:[],...extra};}
function refuses(a:unknown,why:RegExp){assert.throws(()=>assertShapes(a as Architecture),(e:unknown)=>e instanceof ShapeError&&why.test(e.message));}
/** The same value with its keys in reverse order at every level. */
function reverseKeys(v:unknown):unknown{return Array.isArray(v)?v.map(reverseKeys):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).reverse().map(k=>[k,reverseKeys((v as Record<string,unknown>)[k])])):v;}

// rep.ts and the resolver name the same three statuses: a compile-time check, so tsc fails if either drifts.
const sameStatus:[RepStatus] extends [ResolverStatus]?[ResolverStatus] extends [RepStatus]?true:never:never=true;
assert(sameStatus);ok();

// ---- The switch (D1): trimmed, lower-cased, then off | staff | on; anything else is off.
// Like lib/commerce/runtime.ts `setting`: a missing name reads as ''.
const env=(vars:Record<string,string|undefined>)=>{const read:string[]=[];const setting=(k:string)=>{read.push(k);return vars[k]??'';};return {setting,read};};
{
 // An unknown value is logged once per isolate (this runs first, so nothing has warned yet): trimmed, lower-cased
 // and cut to 40 characters.
 const logged:string[]=[],log=console.log;console.log=(...a:unknown[])=>{logged.push(a.map(String).join(' '));};
 try{
  assert.equal(explainMode(env({EXPLAIN:` Beta-${'X'.repeat(60)}\n`}).setting),'off');
  assert.equal(explainMode(env({EXPLAIN:'beta'}).setting),'off');
  assert.equal(explainMode(env({EXPLAIN:'yes'}).setting),'off');
  assert.equal(explainMode(env({EXPLAIN:'BETA'}).setting),'off');
  assert.equal(explainMode(env({EXPLAIN:''}).setting),'off');
  assert.equal(explainMode(env({EXPLAIN:'on'}).setting),'on');
 }finally{console.log=log;}
 assert.deepEqual(logged.map(l=>JSON.parse(l)),[{event:'explain_unknown_value',value:`beta-${'x'.repeat(35)}`}],'one log line for the first unknown value, none after');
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

// ---- Lessons (WS-F, section 3.9): what parseLessonBody accepts and the copy it refuses with, before any reservation.
{
 const refusedWith=(v:unknown,copy:string,what:string)=>assert.throws(()=>parseLessonBody(v),(e:unknown)=>e instanceof HttpError&&e.status===400&&e.message===copy&&e.code===undefined,what);
 // A topic: 3 words or more, at most 300 characters, spaces collapsed.
 assert.deepEqual(parseLessonBody({kind:'topic',text:'  How   a vaccine\ntrains the immune system '}),{kind:'topic',text:'How a vaccine trains the immune system'});
 assert.deepEqual(parseLessonBody({kind:'topic',text:'How tides work'}),{kind:'topic',text:'How tides work'},'three words are enough');
 const t300=['a'.repeat(100),'b'.repeat(99),'c'.repeat(99)].join(' ');assert.equal(t300.length,LESSON_LIMITS.topicMaxChars);assert.equal(parseLessonBody({kind:'topic',text:t300}).text,t300);
 refusedWith({kind:'topic',text:`${t300}c`},LESSON_COPY.short,'a 301-character topic');refusedWith({kind:'topic',text:'Vaccines work'},LESSON_COPY.short,'a 2-word topic');
 refusedWith({kind:'topic',text:'vaccines - work'},LESSON_COPY.short,'a dash is not a word');refusedWith({kind:'topic',text:'   '},LESSON_COPY.short,'a blank topic');
 for(const v of [undefined,null,'How a vaccine trains the immune system',[],{},{kind:'essay',text:'How a vaccine trains the immune system'},{kind:'topic'},{kind:'topic',text:42},{kind:'Topic',text:'How a vaccine trains'},{kind:['topic'],text:'How a vaccine trains'}])
  refusedWith(v,LESSON_COPY.short,`body ${JSON.stringify(v)}`);
 // An outline or a script: 3 non-blank lines and 80 characters once blank lines and edge spaces are gone; an outline
 // up to 8,000 characters, a script up to 80,000.
 const three='The heart pumps blood into the arteries.\nThe arteries carry blood to the body.\nThe veins bring the blood back.';
 for(const kind of ['outline','script'] as const)assert.deepEqual(parseLessonBody({kind,text:three}),{kind,text:three});
 refusedWith({kind:'script',text:'The heart pumps blood into the arteries all day long.\nThe arteries carry the blood to every part of the body.'},LESSON_COPY.shortText,'a 2-line script');
 refusedWith({kind:'script',text:'The heart pumps blood into the arteries all day long.\n\n   \nThe arteries carry the blood to every part of the body.\n'},LESSON_COPY.shortText,'blank lines are not lines');
 const seventy=['a'.repeat(22),'b'.repeat(22),'c'.repeat(24)].join('\n'),eighty=['a'.repeat(26),'b'.repeat(26),'c'.repeat(26)].join('\n');assert.deepEqual([seventy.length,eighty.length],[70,80]);
 refusedWith({kind:'outline',text:seventy},LESSON_COPY.shortText,'a 70-character outline');assert.equal(parseLessonBody({kind:'outline',text:eighty}).text,eighty,'80 characters are enough');
 refusedWith({kind:'outline',text:eighty.replace(/^/gm,'      ').replace('a','')},LESSON_COPY.shortText,'edge spaces do not count');
 const big=(n:number)=>'The heart pumps blood into the arteries.\n'.repeat(Math.ceil(n/41)).slice(0,n);
 assert.equal(parseLessonBody({kind:'outline',text:big(8000)}).kind,'outline');refusedWith({kind:'outline',text:big(8001)},LESSON_COPY.long,'an 8,001-character outline');
 assert.equal(parseLessonBody({kind:'script',text:big(80000)}).kind,'script');refusedWith({kind:'script',text:big(80001)},LESSON_COPY.long,'an 80,001-character script');
 assert.deepEqual(LESSON_COPY,{short:'Add a topic of at least three words, or paste an outline or script.',shortText:'Add an outline or script of at least three lines.',long:'Use a lesson under 80,000 characters.',
  both:'Send a lesson, a document or a picture, one at a time.',unusable:'That lesson could not be turned into a diagram. Try a more specific topic.'},'the copy is the plan\'s, word for word');
}
ok();
// ---- The gate before the body (D1b, D13): lessonFor decides the switch first, asks who the viewer is only when the
// switch is not off, and parses the lesson only for a viewer it admits. A malformed lesson from anyone else is ignored
// unread, so the route answers it as today; with the switch off the account is never looked up (no D1 query).
{
 const topic={kind:'topic',text:'How a vaccine trains the immune system'};
 const malformed:unknown[]=[null,'junk',42,[],{},{kind:'topic',text:'x'},{kind:'essay',text:'How a vaccine trains the immune system'},{kind:'outline',text:'a\nb'},{kind:'script',text:'x'.repeat(80001)}];
 const viewer=(account:{email:string|null;github_id:string|null}|null)=>{let asked=0;return {asked:()=>asked,account:async()=>{asked++;return account;}};};
 const run=async(mode:string|undefined,account:{email:string|null;github_id:string|null}|null,raw:unknown)=>{const e=env({EXPLAIN:mode,...admins}),v=viewer(account);
  let got:unknown,threw:unknown;try{got=await lessonFor(raw,e.setting,v.account);}catch(x){threw=x;}return {got,threw,asked:v.asked(),read:e.read};};
 // Not admitted: off (unset, off, an unknown value) never asks who the viewer is; staff and on ask once, then ignore.
 for(const [mode,account,asks] of [[undefined,owner,0],['off',owner,0],['beta',owner,0],['staff',someone,1],['staff',null,1],['on',null,1]] as [string|undefined,typeof owner|null,number][])
  for(const raw of [topic,...malformed]){const r=await run(mode,account,raw),what=`${mode??'unset'}, ${account?.email??'no account'}: ${JSON.stringify(raw).slice(0,40)}`;
   assert.equal(r.threw,undefined,`${what}: ignored, not parsed`);assert.equal(r.got,null,what);assert.equal(r.asked,asks,`${what}: the account is looked up ${asks} time(s)`);
   if(!asks)assert.ok(r.read.every(k=>k==='EXPLAIN'),`${what}: off reads nothing but EXPLAIN`);}
 // No lesson key: nothing is decided or looked up, in any mode.
 for(const mode of [undefined,'off','staff','on']){const r=await run(mode,owner,undefined);assert.deepEqual([r.got,r.threw,r.asked,r.read],[null,undefined,0,[]],`no lesson key under ${mode??'unset'}`);}
 // Admitted: the lesson is parsed, and a malformed one is refused with the lesson copy.
 for(const [mode,account] of [['staff',owner],['staff',octo],['on',someone]] as const){
  assert.deepEqual((await run(mode,account,topic)).got,topic,`${mode}: admitted`);
  for(const raw of malformed){const r=await run(mode,account,raw);assert.ok(r.threw instanceof HttpError&&r.threw.status===400&&(Object.values(LESSON_COPY) as string[]).includes(r.threw.message),`${mode}: ${JSON.stringify(raw).slice(0,40)} refused with lesson copy`);}
 }
 // The route reads the lesson through lessonFor only: it never parses a lesson, asks the switch or looks up the account
 // for one itself, so an extra D1 query under off (which no answer shows) cannot creep back in.
 const route=readFileSync('app/api/generate/route.ts','utf8');
 assert.equal(route.match(/\blessonFor\(body\.lesson,setting,\(\)=>accountForWallet\(db,wallet\.id\)\)/g)?.length,1,'route.ts reads the lesson through lessonFor, once');
 for(const name of ['parseLessonBody(','explainFor(','explainMode(','accountForWallet('])assert.equal(route.split(name).length-1,name==='accountForWallet('?1:0,`route.ts calls ${name} only inside lessonFor`);
}
ok();
// ---- The evidence document: a drafted script loses citations, list marks, blank lines, the marker and a heading that
// only repeats the topic, keeps at most 40 lines, and is unusable under 3 lines or 80 characters, carrying its usage.
{
 const topic:LessonInput={kind:'topic',text:'How a vaccine trains the immune system'},u:Usage={model:'claude-haiku-5-5',inputTokens:1,cachedTokens:0,outputTokens:1,costUsd:.0002,latencyMs:1,attempts:1,softenedEdges:0};
 const raw='ARCHIE LESSON DRAFT v1\n# How a vaccine trains the immune system\n\n- [L1] A vaccine teaches the immune system to recognise a germ.\n2. The vaccine holds a harmless antigen [L2].\n3) Dendritic cells   pick up the antigen.\n  * The lymph node shows the antigen to T cells.  \n\u2022 Memory cells give 1.5 years of protection or more.\n(6) -5 degrees is not part of this lesson.\n';
 assert.equal(lessonDocument(raw,topic,u),['A vaccine teaches the immune system to recognise a germ.','The vaccine holds a harmless antigen.','Dendritic cells pick up the antigen.','The lymph node shows the antigen to T cells.','Memory cells give 1.5 years of protection or more.','-5 degrees is not part of this lesson.'].join('\n'));
 assert.equal(lessonDocument('How a vaccine trains the immune system\nThe heart pumps blood into the arteries.\nThe arteries carry blood to the body.\nThe veins bring the blood back.',{kind:'outline',text:'x'}).split('\n')[0],'How a vaccine trains the immune system','only a topic drops a heading that repeats it');
 const fifty=Array.from({length:50},(_,i)=>`Line ${i+1} names one fact about the immune system.`).join('\n');assert.equal(lessonDocument(fifty,topic).split('\n').length,40,'at most 40 lines');
 for(const [what,text] of [['2 lines','The immune system makes antibodies after a vaccine.\nMemory cells stay in the body for many years.'],['79 characters',['a'.repeat(25),'b'.repeat(25),'c'.repeat(27)].join('\n')],['only marks and citations','ARCHIE LESSON DRAFT v1\n- \n[L1]\n1.\n#\n'],['empty','']])
  assert.throws(()=>lessonDocument(text,topic,u),(e:unknown)=>e instanceof UnusableInput&&e.message===LESSON_COPY.unusable&&e.usage===u,what);
 assert.equal(lessonDocument(['a'.repeat(26),'b'.repeat(26),'c'.repeat(26)].join('\n'),topic),['a'.repeat(26),'b'.repeat(26),'c'.repeat(26)].join('\n'),'80 characters on 3 lines are enough');
 // A pasted script is the visitor's text, line for line: only line endings, edge spaces and blank lines change, and the
 // same text always gives the same document.
 const pasted='- The heart pumps blood.\r\n\r\n  2. The arteries carry it.  \nThe veins bring it back.\n';
 assert.equal(scriptDocument(pasted),'- The heart pumps blood.\n2. The arteries carry it.\nThe veins bring it back.');assert.equal(scriptDocument(pasted),scriptDocument(pasted.replace(/\r\n/g,'\n')));
 assert.equal(scriptDocument(scriptDocument(pasted)),scriptDocument(pasted),'normalising twice changes nothing');
}
ok();

// ---- canonicalJson (D5): sorted keys at every level, no whitespace, String(n), arrays in order.
assert.equal(canonicalJson({b:1,a:{d:[3,{z:1,y:2}],c:'x'}}),'{"a":{"c":"x","d":[3,{"y":2,"z":1}]},"b":1}');
assert.equal(canonicalJson({a:1,b:2}),canonicalJson({b:2,a:1}),'insertion order does not matter');
assert.equal(canonicalJson([3,1,2]),'[3,1,2]','arrays keep their order');
for(const [n,s] of [[0,'0'],[-0,'0'],[1.5,'1.5'],[0.1,'0.1'],[1e21,'1e+21'],[5e-7,'5e-7'],[-12,'-12'],[100,'100']] as [number,string][])assert.equal(canonicalJson(n),s,String(n));
for(const s of ['','a"b','line\nbreak','tab\t','é',' ','</script>'])assert.equal(canonicalJson(s),JSON.stringify(s));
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
assertShapes(graph());assertShapes(graph({shapes:{}}));assertShapes({nodes:[]});
refuses(graph({nodes:[node('a',{shape:absent})]}),/does not include/);
refuses(graph({nodes:[node('a',{shape:'toString' as CsId})],shapes:{}}),/does not include/);
refuses(graph({shapes:{[absent]:spec}}),/not in the kit/);
refuses(graph({nodes:[node('a',{shape:absent})],shapes:{[absent]:spec}}),/not in the kit/);
refuses({nodes:[],shapes:JSON.parse('{"__proto__":{"kit":1}}')},/not in the kit/);
refuses(graph({shapes:Object.fromEntries(Array.from({length:MAX_SHAPES+1},(_,i)=>[`cs_${i.toString(16).padStart(12,'0')}`,spec]))}),/at most 12/);
for(const bad of [null,[],'cs_000000000000',1])refuses({nodes:[],shapes:bad},/map shape ids/);
const ids=Object.keys(KIT_SHAPES) as CsId[];
for(const id of ids){
 // Once WS-C fills the registry: every registry spec passes in any key order; a changed one does not.
 const kit=KIT_SHAPES[id],flipped=reverseKeys(kit) as ShapeSpec;
 assertShapes(graph({nodes:[node('a',{shape:id})],shapes:{[id]:flipped}}));
 refuses(graph({nodes:[node('a',{shape:id})],shapes:{[id]:{...flipped,label:flipped.label+'!'}}}),/differs/);
 refuses(graph({nodes:[node('a',{shape:id})],shapes:{[id]:{...flipped,size:undefined}}}),/differs/);
 assert.throws(()=>{(kit as {label:string}).label='changed';},TypeError,'registry specs are frozen');
}
{
 // Until then, and always for the loader's own rules: the same checks over a temporary registry-data.json.
 const dir=mkdtempSync(join(tmpdir(),'check-explain-'));
 try{
  const file=join(dir,'registry-data.json');writeFileSync(file,JSON.stringify(tempRegistry().data));
  const run=spawnSync(process.execPath,[...process.execArgv,'--import',SWAP_REGISTRY,fileURLToPath(import.meta.url),REGISTRY_CHILD],{encoding:'utf8',
   env:{...process.env,CHECK_EXPLAIN_REGISTRY:new URL('../lib/shapes/registry-data.json',import.meta.url).href,CHECK_EXPLAIN_REGISTRY_TEMP:pathToFileURL(file).href}});
  assert.equal(run.status,0,`the registry over a temporary registry-data.json failed:\n${run.stderr}`);
  assert.match(run.stdout,/^registry child: \d+ checks\n$/,'the child ran its checks');
 }finally{rmSync(dir,{recursive:true,force:true});}
}
ok();

/** A registry-data.json as WS-C's build-shapes writes it: a current spec, a retired one, and the entries the loader
 *  must drop or ignore (specs under keys that are not cs_ ids; names for a retired id, an id with no spec and a key
 *  that is not an id). */
function tempRegistry(){
 const kettle={kit:1,label:'Kettle',family:'amber',accents:{hot:'the element'},parts:[{p:'box',id:'body',w:2,h:1.5,d:2},{p:'spout',at:[1,0.5,2]}],motion:{part:'body',verb:'steam',amount:0.4}} as ShapeSpec;
 const old={...kettle,label:'Old kettle',size:90} as ShapeSpec;
 const id=csIdOf(canonicalJson(kettle),sha),oldId=csIdOf(canonicalJson(old),sha),ghost='cs_0123456789ab' as CsId;
 return {id,oldId,ghost,kettle,old,data:{names:{kettle:id,'old-kettle':oldId,ghost,broken:'not-an-id'},specs:{[id]:kettle,[oldId]:old,'not-an-id':kettle,CS_ABCDEFABCDEF:old},retired:[oldId]}};
}
/** The child: registry.ts has loaded tempRegistry().data in place of lib/shapes/registry-data.json. */
function registryChild(){
 let n=0;const t=tempRegistry();
 assert(new Set([t.id,t.oldId,t.ghost]).size===3);
 assert.deepEqual(Object.keys(KIT_SHAPES).sort(),[t.id,t.oldId].sort(),'the temporary registry is loaded: keys that are not cs_ ids are dropped, a retired spec stays');n++;
 assert.deepEqual({...KIT_SHAPE_NAMES},{kettle:t.id},'names for a retired id, a missing spec and a non-id are left out');n++;
 assert.equal(shapeByName('old-kettle'),undefined,'a retired shape is not offered by name');
 assert.deepEqual(shapeById(t.oldId),t.old,'but it stays drawable by id');
 assert.deepEqual(shapeByName('kettle'),{id:t.id,spec:t.kettle});
 for(const k of ['not-an-id','CS_ABCDEFABCDEF',t.ghost,'ghost','broken'])assert.equal(shapeById(k),undefined,k);
 for(const k of ['ghost','broken'])assert.equal(shapeByName(k),undefined,k);
 n++;
 for(const id of [t.id,t.oldId]){
  const kit=shapeById(id)!,flipped=reverseKeys(kit) as ShapeSpec;
  assert.notEqual(JSON.stringify(flipped),JSON.stringify(kit),'the copy really is in another key order');
  const one=(s:unknown)=>graph({nodes:[node('a',{shape:id}),node('b')],shapes:{[id]:s as ShapeSpec}});
  assertShapes(one(flipped));assertShapes(one(structuredClone(kit)));assertShapes(one(JSON.parse(canonicalJson(kit))));
  const noMotion:Partial<ShapeSpec>={...flipped};delete noMotion.motion;
  const changed:[unknown,string][]=[[{...flipped,label:kit.label+'!'},'a changed label'],[{...flipped,extra:1},'an extra field'],[noMotion,'a missing field'],
   [{...flipped,size:undefined},'an undefined field'],[{...flipped,size:(kit.size??100)+1},'a changed size'],[{...flipped,kit:2},'another kit major'],
   [{...flipped,parts:[...kit.parts].reverse()},'parts in another order'],[{...flipped,parts:kit.parts.map((p,i)=>i?p:{...p,w:2.0001})},'a nested number'],
   [{...flipped,motion:{...kit.motion!,amount:String(kit.motion!.amount)}},'a number written as a string'],[{...flipped,accents:{}},'an emptied map'],[null,'null'],[canonicalJson(kit),'its canonical text']];
  for(const [bad,what] of changed)assert.throws(()=>assertShapes(one(bad)),(e:unknown)=>e instanceof ShapeError&&/differs/.test(e.message),`${what} is refused`);
  assertShapes(one(flipped));
  assert(Object.isFrozen(kit)&&Object.isFrozen(kit.parts)&&Object.isFrozen(kit.parts[0])&&Object.isFrozen(kit.motion)&&Object.isFrozen(kit.accents));
  assert.throws(()=>{kit.parts[0].w=3;},TypeError,'registry specs are frozen all the way down');
  n++;
 }
 assertShapes(graph({nodes:[node('a',{shape:t.id}),node('b',{shape:t.oldId})],shapes:{[t.oldId]:t.old,[t.id]:t.kettle}}));
 assertShapes(graph({nodes:[node('a',{shape:t.id})],shapes:{[t.id]:t.kettle,[t.oldId]:t.old}}));
 refuses(graph({nodes:[node('a',{shape:t.oldId})],shapes:{[t.id]:t.kettle}}),/does not include/);
 for(const k of ['not-an-id','CS_ABCDEFABCDEF',t.ghost])refuses(graph({shapes:{[k]:t.kettle}}),/not in the kit/);
 n++;
 process.stdout.write(`registry child: ${n} checks\n`);
}

// ---- The software family (lib/architecture/software.ts, moved verbatim from render.ts): the renderer's software
// branch reads it, and so does WS-A's subjectOf.
assert.deepEqual([...SOFTWARE_GROUPS],['architecture','frontend','ai','training','agentic','cognition']);
for(const [g,list] of Object.entries(iconGroups as Record<string,readonly string[]>))for(const id of list)assert.equal(isSoftwareIcon(id),(SOFTWARE_GROUPS as readonly string[]).includes(g),`${id} (${g})`);
assert.equal(isSoftwareIcon('zz_none'),false);
const labels:[string,boolean][]=[['Orders service',true],['Billing services',true],['Microservice',true],['microservices',true],['Edge (service)',true],['Public API',true],['APIs',true],
 ['api-gateway',true],['ORDERS API',true],['Web server',true],['Servers',true],['Backend',true],['backends',true],['Endpoint',true],['Endpoints',true],['Mobile app',true],['Apps',true],
 ['Payments SDK',true],['SDKs',true],['Daemon',true],['daemons',true],['Lambda',true],['Lambdas',true],
 ['Application',false],['Apple',false],['webapp',false],['Serverless',false],['Observer',false],['Rapids',false],['Disservice',false],['Servicing',false],['Microscope',false],
 ['Daemonic',false],['Endpointless',false],['Lake',false],['Water cycle',false],['Evaporation',false],['',false]];
for(const [label,want] of labels){
 assert.equal(SOFTWARE_WORDS.test(label),want,`label ${JSON.stringify(label)}`);
 assert.equal(isSoftwareDiagram({nodes:[node('n',{label,icon:'lake'})]}),want,`a diagram labelled ${JSON.stringify(label)}`);
}
const drawnAs:[Partial<Node>,boolean][]=[[{},false],[{icon:'service'},false],[{kind:'service'},false],[{icon:'external'},true],[{kind:'external'},true],[{kind:'database'},true],
 [{icon:'cache'},true],[{icon:'checkout'},true],[{icon:'attach'},true],[{icon:'dataset'},true],[{icon:'sandbox'},true],[{icon:'reasoning'},true],
 [{icon:'approval'},false],[{icon:'invoice'},false],[{icon:'beaker'},false],[{icon:'tree'},false],[{icon:'rain'},false],[{kind:'database',icon:'rain'},false]];
for(const [extra,want] of drawnAs)assert.equal(isSoftwareDiagram({nodes:[node('n',{label:'Lake',...extra})]}),want,`a node drawn as ${JSON.stringify(extra)}`);
assert.equal(isSoftwareDiagram({nodes:[]}),false);
assert.equal(isSoftwareDiagram({nodes:[node('a',{label:'Lake',icon:'lake'}),node('b',{label:'Rain',icon:'rain'})]}),false);
assert.equal(isSoftwareDiagram({nodes:[node('a',{label:'Lake',icon:'lake'}),node('b',{label:'Store',icon:'cache'})]}),true,'one software node is enough');
ok();

// ---- The art seam (D7): a chain of sources; renderers read only through artFor.
// This group leaves its fake sources in this process's chain for good (a source is never removed): 'first' and
// 'second' answer for `service`, and 'later' adds zz_later. Put every render or isometryShape assertion above this
// group, or run it in a child process.
const fake=(tag:string):IconArt=>Object.fromEntries(ART_STATES.map(s=>[s,{clean:`<g data-fake="${tag}-${s}"/>`,animated:`<g data-fake="${tag}-${s}-animated"/>`}])) as IconArt;
const bundled=artFor('service');
assert.deepEqual(Object.keys(bundled).sort(),[...ART_STATES].sort(),'a library entry has exactly the six states');
for(const s of ART_STATES)assert(typeof bundled[s].clean==='string'&&typeof bundled[s].animated==='string'&&bundled[s].clean.length>0);
assert.equal(isometryShape('service',false),bundled.light.clean,'isometry-assets draws what artFor returns');
for(const id of ['__proto__','toString','zz_none'])assert.throws(()=>artFor(id as IconId),(e:unknown)=>e instanceof ArtMissing&&e.id===id&&e.name==='ArtMissing');
const later=mapSource(new Map([['zz_later' as IconId,fake('later')],['service',fake('ignored')]]));
addArtSource(later);assert.equal(artFor('zz_later' as IconId).light.clean,'<g data-fake="later-light"/>','a source added last answers for ids nothing else has');
assert.equal(artFor('service'),bundled,'but never shadows an earlier one');
const dark=()=>artFor('service').dark.clean;
const first=mapSource(new Map([['service',fake('first')]])),second=mapSource(new Map([['service',fake('second')]]));
addArtSource(first,'first');assert.equal(dark(),'<g data-fake="first-dark"/>','a source added first wins');
addArtSource(second,'first');assert.equal(dark(),'<g data-fake="second-dark"/>','and a newer one added first goes ahead of it');
// Adding a source that is already in the chain is a no-op wherever it is asked to go: it never moves (section 3.4;
// WS-E's loader adds its source 'first' once and relies on this).
for(const [s,at,what] of [[first,'first','first at the front'],[second,'last','the winner at the back'],[first,'last','first at the back'],
 [later,'first','later at the front'],[second,'first','the winner at the front']] as [ArtSource,'first'|'last',string][]){
 addArtSource(s,at);assert.equal(dark(),'<g data-fake="second-dark"/>',`re-adding ${what} does nothing`);
}
assert.equal(artFor('zz_later' as IconId).light.clean,'<g data-fake="later-light"/>','the source added last still answers');
assert.equal(isometryShape('service',true),'<g data-fake="second-dark"/>','the renderer reads through the chain');
assert(!artFor('database').light.clean.includes('data-fake'),'other ids still come from the bundle');
const drawn=graph({nodes:[node('a',{icon:'tree'}),node('b',{kind:'database'}),node('c',{icon:'cloud',shape:x}),node('d',{icon:'tree'}),node('e',{icon:'rain',shape:absent})],shapes:{[x]:spec}});
assert.deepEqual(artIdsOf(drawn),[x,'database','rain','tree'],'sorted and distinct; a node drawn from its own kit shape needs that shape (D8: /kit/<id>.json on the Worker), not library art; a shape the diagram lacks falls back');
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

console.log(`PASS: ${checks} explain contract checks (EXPLAIN off/staff/on with unknown values off and logged once, signed-in viewers only, staff = admins; canonical JSON and cs_ ids; shape pruning; registry-only shapes over ${ids.length} registry specs and over a temporary registry; the software family; the art source chain and its single entry point; lesson bodies, their copy, the gate decided before the body (no lookup when off) and the evidence document).`);
