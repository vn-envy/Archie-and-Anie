import assert from 'node:assert/strict';
import {existsSync,mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {parseProject,project,type Project} from '../../lib/studio/project.ts';
import {expectedShare,adoptPlayer} from '../../lib/studio/share-page.ts';
import {edgeRoutes} from '../../lib/architecture/render.ts';
import {KIT_SHAPE_NAMES} from '../../lib/shapes/registry.ts';
import {canonicalJson,csIdOf} from '../../lib/shapes/id.ts';
import {ShapeError} from '../../lib/shapes/types.ts';
import type {Architecture,View} from '../../lib/architecture/model.ts';
import {previewPng} from '../lib/share-fixture.ts';
import {credits,doc,ir,type Answer,type Drawn,type Person,type Worker} from '../switch-worker.ts';

/** The P3 rows of the switch matrix (docs/strategy/p3-explain-anything-plan.md 3.15 and section 5), registered under
 *  R21. Before the P1 sync they run through scripts/check-p3-worker.ts, which re-implements the helpers, so every row
 *  is provisional; after it, check-switches.ts calls explainP3Rows with its own helpers (a 2-line hook after R21 that
 *  the integrator adds). A row whose feature has not landed is not applicable, with the stream it waits on. */

/** A row's lane: a fresh built Worker per boot (scripts/switch-worker.ts) and the Anthropic mock's next answers. */
export type P3Lane={port:number;boot:(vars?:Record<string,string>,o?:{persist?:string;fresh?:boolean;port?:number})=>Promise<Worker>;play:(scenes:{text?:string}[])=>void};
/** What the studio posts to POST /api/shares: the project, its edge routes and a preview. */
export type ShareBody={publish:true;project:Project;routes:Record<string,string>;preview:string};
export type Published={id:string;badge:boolean;page:string;embed:string;want:ReturnType<typeof expectedShare>};
export type P3Helpers={
 /** An ADMIN_EMAILS account, with its monthly credits granted, so a row counts only what it spends. */
 boss:(w:Worker)=>Promise<Person>;
 person:(w:Worker,o?:{account?:boolean})=>Promise<Person>;
 me:(w:Worker,who?:{cookie:string})=>Promise<Answer>;
 draw:(w:Worker,who:Person|{cookie:string},body:Record<string,unknown>)=>Promise<Drawn>;
 api:(w:Worker,route:string,o?:{method?:string;body?:unknown;cookie?:string;ip?:string})=>Promise<Answer>;
 /** Publishes as `who`: 201, and the stored page and embed equal Node's expectedShare. */
 share:(w:Worker,who:Person,body:ShareBody,ip:string)=>Promise<Published>;
 /** POSTs `body` and asserts today's 400: byte for byte the answer to `base` (by default a project that was never
  *  valid), with nothing stored and no Turnstile call. */
 refused:(w:Worker,what:string,body:object,cookie?:string,base?:object)=>Promise<string>;
};
export type RowKit<Lane extends P3Lane=P3Lane>={
 check:(row:string,value:string,run:(l:Lane)=>Promise<string>)=>void;
 same:(row:string,value:string,from:string,fromValue:RegExp)=>void;
 notApplicable:(row:string,values:string,reason:string)=>void;
 /** The vars for EXPLAIN `mode` (unset when undefined), with ADMIN_EMAILS and the Claude settings. */
 explain:(mode?:string)=>Record<string,string>;
 helpers:P3Helpers;
};

/** The fields only P3 adds to a diagram or a project; a document generation never writes any of them. */
const P3_FIELDS=['view','carries','say','stepDwell','shape','shapes'];
const p3Keys=(v:unknown,at='result'):string[]=>Array.isArray(v)?v.flatMap((x,i)=>p3Keys(x,`${at}[${i}]`)):v&&typeof v==='object'?Object.entries(v).flatMap(([k,x])=>[...P3_FIELDS.includes(k)?[`${at}.${k}`]:[],...p3Keys(x,`${at}.${k}`)]):[];
/** A publish body for a whole project (scripts/lib/share-fixture.ts builds one from an architecture alone, which
 *  drops the presentation's stepDwell). */
export const bodyOf=(p:Project):ShareBody=>({publish:true,project:p,routes:edgeRoutes(p.architecture,p.positions),preview:'data:image/png;base64,'+previewPng().toString('base64')});
const node=(id:string)=>({id,label:id.toUpperCase(),kind:'service' as const,description:`Step ${id}.`,evidence:''});
const edge=(source:string,target:string)=>({id:`${source}_${target}`,source,target,label:'next',kind:'request' as const,evidence:'',inferred:false});
/** A small diagram for the view rows: a chain a → b → c → d, or with c → a, a cycle. */
const graphOf=(cyclic:boolean,view?:View,boundaries:Architecture['boundaries']=[]):Architecture=>({title:'Steps',summary:'Four steps.',nodes:['a','b','c','d'].map(node),
 edges:[edge('a','b'),edge('b','c'),edge('c','d'),...cyclic?[edge('c','a')]:[]],boundaries,flows:[],notes:[],...view?{view}:{}});
const lanes:Architecture['boundaries']=[{id:'one',label:'One',parent:'',nodeIds:['a','b'],evidence:''},{id:'two',label:'Two',parent:'',nodeIds:['c','d'],evidence:''}];
const get=async(w:Worker,route:string)=>{const r=await fetch(w.origin+route,{headers:{Connection:'close'}});assert.equal(r.status,200,`${route}: ${r.status}`);return {text:await r.text(),render:r.headers.get('x-share-render')};};
const equalNode=(what:string,got:string,want:string)=>{const expected=adoptPlayer(want,got);if(got!==expected){const at=[...got].findIndex((c,i)=>c!==expected[i]);throw new Error(`${what} differs from Node at byte ${at}: …${got.slice(Math.max(0,at-50),at+50)}…`);}};
const median=(xs:number[])=>[...xs].sort((a,b)=>a-b)[Math.floor(xs.length/2)];
let network=80;
const ip=()=>`198.51.100.${network++}`;

export function explainP3Rows<Lane extends P3Lane>(row:string,k:RowKit<Lane>):void{
 const {check,notApplicable,explain,helpers:h}=k;

 check(row,'R21-p3-off-identical: EXPLAIN unset, off and on: an admin\'s document draw holds no view, carries, say, stepDwell or shape; /api/me at unset and off has no explain and no templates key',async l=>{
  const seen:string[]=[];
  for(const mode of [undefined,'off','on']){
   const w=await l.boot(explain(mode));const p=await h.boss(w);
   if(mode!=='on'){const m=(await h.me(w,p)).body;assert.ok(!('explain' in m)&&!('templates' in m),`/api/me at ${mode??'unset'} carries ${Object.keys(m).filter(x=>x==='explain'||x==='templates').join(' and ')}`);}
   l.play([{text:ir}]);const d=await h.draw(w,p,{document:doc});assert.equal(d.result.error,undefined,`${d.status} ${JSON.stringify(d.result).slice(0,200)}`);
   const found=p3Keys(d.result);assert.deepEqual(found,[],`at ${mode??'unset'} the answer holds ${found.join(', ')}`);
   seen.push(`${mode??'unset'}: ${(d.result.architecture as {nodes:unknown[]}).nodes.length} components, 0 P3 fields`);
  }
  return `${seen.join('; ')}; /api/me at unset and off: no explain, no templates`;});
 const INDEX='dist/client/templates/index.json';
 if(existsSync(INDEX))check(row,'R21-p3-off-identical: /templates/index.json is a static asset: 0 /api/generate calls, 0 credits',async l=>{
  const w=await l.boot(explain());const p=await h.person(w);const before=await credits(w,p.wallet);
  const r=await fetch(`${w.origin}/templates/index.json`,{headers:{Connection:'close',Cookie:p.cookie}});assert.equal(r.status,200);JSON.parse(await r.text());
  assert.equal(w.calls.filter(c=>c.path.startsWith('/api/generate')).length,0);assert.equal(await credits(w,p.wallet),before,'no credit spent');
  return `200 JSON from static assets; 0 generate calls; credits ${before} before and after`;});
 else notApplicable(row,'R21-p3-off-identical: /templates/index.json as a static asset','Waits on WS-F: no template has landed, so this build serves no templates/index.json.');

 check(row,'R21-p3-stepdwell-publish: at staff an admin publishes narrated-stepdwell.v2: the public copy is version 2 with its stepDwell; project.json, a remix, the README image and another origin\'s redraw all parse or equal Node',async l=>{
  const fixture=parseProject(readFileSync('scripts/fixtures/projects/narrated-stepdwell.v2.archie.json','utf8'));assert.ok(fixture.presentation.stepDwell,'the fixture has a stepDwell');
  const dir=mkdtempSync(`${tmpdir()}/p3-stepdwell-`);
  try{
   const w=await l.boot(explain('staff'),{persist:dir});const p=await h.boss(w);const body=bodyOf(fixture);
   const {id,badge,want}=await h.share(w,p,body,ip());
   assert.equal(want.project.version,2,'the public copy is version 2');assert.deepEqual(want.project.presentation.stepDwell,fixture.presentation.stepDwell,'and keeps the stepDwell');
   const json=await get(w,`/s/${id}/project.json`),served=parseProject(json.text);assert.equal(json.text,JSON.stringify(want.project));assert.equal(served.version,2);
   // A remix: the studio opens project.json and the admin publishes it again.
   const remix=await h.share(w,p,bodyOf(served),ip());assert.equal(remix.want.project.version,2,'the remix publishes as version 2');
   // Another origin over the same D1 and R2: every route redraws for it, equal to Node.
   const v=await l.boot(explain('staff'),{persist:dir,fresh:false,port:l.port+1});assert.notEqual(v.origin,w.origin);
   const drawn=expectedShare(body.project,body.routes,{id,origin:v.origin,badge}).drawn(v.origin);
   const s=await get(v,`/s/${id}`),e=await get(v,`/e/${id}`);assert.deepEqual([s.render,e.render],['drawn','drawn'],'the new origin redraws');
   equalNode('/s redrawn',s.text,drawn.page);equalNode('/e redrawn',e.text,drawn.embed);
   const readme=await get(v,`/s/${id}/animated.svg`);assert.equal(readme.text,drawn.readme,'the README image equals Node');
   return `share ${id.slice(0,8)}…: 201, stored page and embed equal to Node, public copy version 2 with stepDwell ${JSON.stringify(want.project.presentation.stepDwell)}; project.json parses as version 2; the remix publishes as version 2 (${remix.id.slice(0,8)}…); on ${v.origin}: /s and /e redrawn equal to Node, the README image equal`;}
  finally{rmSync(dir,{recursive:true,force:true});}});

 /** Each view parseProject refuses (viewProblem, D29), on a diagram it does not fit. */
 const invalid:[string,Architecture][]=[
  ['a journey view on a cyclic graph',graphOf(true,{kind:'journey'},lanes)],
  ['a cycle view with no loop',graphOf(true,{kind:'cycle'})],
  ['a cycle view with a repeated member',graphOf(true,{kind:'cycle',loop:['a','b','a']})],
  ['a cycle view with a missing ring edge',graphOf(true,{kind:'cycle',loop:['a','c','b']})],
  ['a timeline on a cycle',graphOf(true,{kind:'timeline'})],
 ];
 const wide:Architecture={...graphOf(false),nodes:Array.from({length:61},(_,i)=>node(`n${i}`)),edges:Array.from({length:60},(_,i)=>edge(`n${i}`,`n${i+1}`)),view:{kind:'process'}};
 check(row,'R21-p3-view-refused: at staff an admin publishing an invalid view gets today\'s 400, nothing written, each answered within 40 ms',async l=>{
  const w=await l.boot(explain('staff'));const p=await h.boss(w);const seen:string[]=[];
  for(const [what,a] of invalid){
   const pr=project(a);assert.equal(pr.version,2);assert.throws(()=>parseProject(JSON.stringify(pr)),/./,`parseProject refuses ${what}`);
   seen.push(await h.refused(w,`${what}:`,bodyOf(pr),p.cookie));
  }
  // 61 components with a view: parseProject refuses the view (viewProblem) before the share limits are read, so it gets
  // the answer for an invalid project. The same diagram without a view is a valid project over the limits: a 413.
  seen.push(await h.refused(w,'a 61-node process view:',bodyOf(project(wide)),p.cookie));
  const flat:Architecture={...wide};delete flat.view;
  const over=await h.api(w,'/api/shares',{method:'POST',body:bodyOf(project(flat)),cookie:p.cookie,ip:ip()});assert.equal(over.status,413,`the same 61 components with no view: ${over.status}`);
  seen.push('(the same 61 components with no view: 413, over the share limits)');
  // The time to refuse, median of 3, each a new network (the publish limit counts per network).
  const ms:string[]=[];
  for(const [what,a] of [...invalid,['a 61-node process view',wide] as [string,Architecture]]){
   const body=JSON.stringify(bodyOf(project(a))),t:number[]=[];
   for(let i=0;i<3;i++){const at=performance.now();const r=await fetch(`${w.origin}/api/shares`,{method:'POST',headers:{Connection:'close',Origin:w.origin,'Content-Type':'application/json',Cookie:p.cookie,'cf-connecting-ip':ip()},body});await r.text();t.push(performance.now()-at);assert.equal(r.status,400);}
   const m=median(t);assert.ok(m<40,`${what}: refused in ${m.toFixed(1)} ms, median of 3 (the limit is 40 ms)`);ms.push(`${what} ${m.toFixed(1)} ms`);
  }
  return `${seen.join('; ')}; each byte-identical to today's answer, nothing stored; refused in (median of 3, wall time, which bounds CPU): ${ms.join(', ')}`;});

 check(row,'R21-p3-kinded-publish-refused: at staff a non-admin\'s kinded version-2 publish gets today\'s 400 (D16), and the admin\'s same body publishes',async l=>{
  const w=await l.boot(explain('staff'));const q=await h.person(w,{account:true});const kinded=project(graphOf(false,{kind:'process'}));assert.equal(kinded.version,2);parseProject(JSON.stringify(kinded));
  const no=await h.refused(w,'a process view, staff non-admin:',bodyOf(kinded),q.cookie);
  const p=await h.boss(w);const {id}=await h.share(w,p,bodyOf(kinded),ip());
  return `${no}, byte-identical to a never-valid project, nothing stored; the admin's same body publishes (${id.slice(0,8)}…, equal to Node)`;});

 /** cs-civic's gavel with its handle thickened (a spec that still compiles): under the registry's id (not that id's
  *  spec) or under its own content id (not in the registry). */
 const civic=parseProject(readFileSync('scripts/fixtures/projects/cs-civic.v2.archie.json','utf8')),GAVEL=KIT_SHAPE_NAMES.gavel;
 const tampered=(ownId:boolean)=>{const p=JSON.parse(JSON.stringify(civic)) as {architecture:{shapes:Record<string,{parts:{id?:string;r?:number}[]}>;nodes:{shape?:string}[]}};
  const spec=p.architecture.shapes[GAVEL],handle=spec.parts.find(x=>x.id==='handle');assert.ok(handle&&typeof handle.r==='number','the gavel has a handle');handle.r=(handle.r as number)+1;
  const id=ownId?csIdOf(canonicalJson(spec),t=>createHash('sha256').update(t,'utf8').digest('hex')):GAVEL;p.architecture.shapes={[id]:spec};for(const n of p.architecture.nodes)if(n.shape===GAVEL)n.shape=id;
  assert.throws(()=>parseProject(JSON.stringify(p)),ShapeError);return bodyOf(p as unknown as Project);};
 check(row,'R21-p3-kit-per-id: an admin under staff: a cs_ id the registry lacks, and a registry id carrying another spec: today\'s 400, nothing written',async l=>{
  const w=await l.boot(explain('staff'));const p=await h.boss(w);
  const seen=[await h.refused(w,'an altered gavel under its own id:',tampered(true),p.cookie),await h.refused(w,'an altered gavel under the registry id:',tampered(false),p.cookie)];
  const {id}=await h.share(w,p,bodyOf(civic),ip());
  return `${seen.join('; ')}; the untouched cs-civic then publishes (${id.slice(0,8)}…). With only the six registered, both refusals take the text comparison; the hash check for an id the bundle does not hold is planted in check-startup (i)`;});
 notApplicable(row,'R21-p3-kit-per-id: a share with 12 P3 shapes: 12 ASSETS kit fetches, the page equal to Node, 0 compiles','Waits on WS-Bb\'s first registered batch (wave 2): the registry holds only the six P2 shapes, which every bundle holds, so no kit file is fetched yet. The route is planted in check-startup (i) "kit chain and route".');
 notApplicable(row,'R21-p3-kinded-publish-staff: an admin publishes the water-cycle template (routes with A): stored pages equal Node, README and project.json keep view, say and carries','Waits on WS-C (the engines, ROUTE_PATH and routesFor with A tokens; wave 1, after WS-E) and WS-F\'s water-cycle template (wave 3).');
 notApplicable(row,'R21-p3-route-grammar: malformed A tokens, too many tokens or characters, A outside a cycle\'s ring, two arcs, radii over 1500 or 900: 400 "Reload the studio and publish again."','Waits on WS-C\'s routesFor (D21), wave 1, after WS-E.');
 notApplicable(row,'R21-p3-on-publish and R21-p3-on-anonymous: at on, non-admins and anonymous viewers publish kinded version 2; /api/me has templates:true','Waits on the P1 sync (day 17): the D22 predicate in shares.ts and `templates` in /api/me are P1 files.');
 notApplicable(row,'R21-p3-read-path-off: a stored kinded share with P3 shapes serves /s, /e, the README and project.json with EXPLAIN off','Waits on a kinded share with P3 shapes: WS-C\'s engines and WS-Bb\'s first registered batch.');
 notApplicable(row,'R21-p3-lesson-feedback: a staff lesson with a feedback relation returns view {kind: process, feedback}','Waits on D15\'s process view in the lesson branch, which has not landed.');
 notApplicable(row,'R21-p3-lesson-shapes: a staff lesson with role concepts draws Person v2 shapes','Waits on WS-A\'s first "Index shape batch" commit (day 17): no shape is indexed, so a lesson draws none.');
}
