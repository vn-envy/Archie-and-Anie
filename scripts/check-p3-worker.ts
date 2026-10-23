import assert from 'node:assert/strict';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {anthropicMock} from './anthropic-mock.ts';
import {boot,person,api,draw,ir,sleep,type Boot,type Claude,type Person,type Worker} from './switch-worker.ts';
import {expectedShare,adoptPlayer,playerSource} from '../lib/studio/share-page.ts';
import type {Project} from '../lib/studio/project.ts';
import {explainP3Rows,type P3Helpers,type P3Lane,type ShareBody} from './switches/explain-p3.ts';

/** The P3 rows of the switch matrix (scripts/switches/explain-p3.ts; P3 plan 3.15 and section 5) on the BUILT Worker,
 *  before the P1 sync (plan 8.4 step 5). A small runner on scripts/switch-worker.ts, as check-switches.ts is: a fresh
 *  Worker per boot, models and every outside service mocked, nothing leaving the machine. It has its own copies of the
 *  helpers check-switches will pass the same rows (boss, me, the share publish, today's refusal), so every value is
 *  PROVISIONAL until the first cumulative check:switches after the sync runs them with the real ones (the 2-line hook,
 *  day 17). A row whose feature has not landed is not applicable, with the stream it waits on. Writes the table as
 *  JSON, and exits 1 on a failure or on a value that did not run.
 *    npm run -s build && node --import tsx scripts/check-p3-worker.ts [--port 8871] [--only <regex>] [--out <dir>] */
const arg=(name:string,fallback:string)=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:fallback;
const PORT=Number(arg('--port','8871')),ONLY=new RegExp(arg('--only','.'),'i'),OUT=arg('--out','.wrangler/check-p3-worker');
const S='challenges.cloudflare.com',BOSS='boss@example.test';
const on={MODEL_PROVIDER:'claude',CLAUDE_MODEL:'claude-haiku-5-5',ANTHROPIC_API_KEY:'sk-ant-matrix-key'};
const REFUSED='This diagram is not a valid studio project.';

// --- the runner (check-switches.ts's, with one lane) ----------------------------------------------------------------
type Result='pass'|'fail'|'not-applicable'|'not-run';
type Lane=P3Lane&{claude:Claude;worker?:Worker;odd:string[]};
type Check={row:string;value:string;run:(l:Lane)=>Promise<string>;result?:Result;evidence?:string;ms?:number};
const checks:Check[]=[],links:{row:string;value:string;from:string;fromValue:RegExp}[]=[],absent:{row:string;values:string;reason:string}[]=[];

// --- the helpers check-switches passes, re-implemented ----------------------------------------------------------------
const me=(w:Worker,who?:{cookie:string})=>api(w,'/api/me',{cookie:who?.cookie});
const boss=async(w:Worker)=>{const p=await person(w,{account:true,email:BOSS});await me(w,p);return p;};
const stored=async(w:Worker,key:string)=>{const o=await w.bucket.get(key);assert.ok(o,`${key} is stored`);return {text:await o.text(),origin:o.customMetadata?.origin};};
const equalNode=(what:string,got:string,want:string)=>{const expected=adoptPlayer(want,got);if(got!==expected){const at=[...got].findIndex((c,i)=>c!==expected[i]);throw new Error(`${what} differs from Node at byte ${at}: …${got.slice(Math.max(0,at-50),at+50)}…`);}assert.ok((playerSource(got)?.length??0)>100,`${what} inlines the built player`);};
const badgeOf=async(w:Worker,id:string)=>!!(await w.db.prepare('SELECT badge FROM diagram_shares WHERE id = ?').bind(id).first<{badge:number}>())?.badge;
const share=async(w:Worker,who:Person,body:ShareBody,ip:string)=>{const r=await api(w,'/api/shares',{method:'POST',body,cookie:who.cookie,ip});assert.equal(r.status,201,`publish: ${r.status} ${JSON.stringify(r.body).slice(0,200)}`);
 const id=r.body.id,badge=await badgeOf(w,id),want=expectedShare(body.project,body.routes,{id,origin:w.origin,badge});
 const page=await stored(w,`shares/${id}/r1/page.html`),embed=await stored(w,`shares/${id}/r1/embed.html`);assert.deepEqual([page.origin,embed.origin],[w.origin,w.origin]);
 equalNode('the stored r1/page.html',page.text,want.published.page);equalNode('the stored r1/embed.html',embed.text,want.published.embed);
 const source=JSON.parse((await stored(w,`shares/${id}/source.json`)).text) as {project:Project};assert.equal(JSON.stringify(source.project),JSON.stringify(want.project),'source.json holds the public project');
 return {id,badge,want,page:page.text,embed:embed.text};};
const objects=async(w:Worker)=>(await w.bucket.list()).objects.map(o=>o.key).sort();
let network=40;
const refused=async(w:Worker,what:string,body:object,cookie?:string,base:object={...body,project:{version:7}})=>{const ip=`198.51.100.${network++}`;
 const before={objects:await objects(w),shares:(await w.db.prepare('SELECT COUNT(*) AS n FROM diagram_shares').first<{n:number}>())!.n,siteverify:w.count(S)};
 const send=async(b:object)=>{const r=await fetch(`${w.origin}/api/shares`,{method:'POST',headers:{Connection:'close',Origin:w.origin,'Content-Type':'application/json',...cookie?{Cookie:cookie}:{},'cf-connecting-ip':ip},body:JSON.stringify(b)});return {status:r.status,type:r.headers.get('content-type'),text:await r.text()};};
 const got=await send(body),today=await send(base);
 assert.deepEqual(got,today,`${what} the same answer as today's`);assert.equal(got.status,400,what);
 assert.deepEqual({objects:await objects(w),shares:(await w.db.prepare('SELECT COUNT(*) AS n FROM diagram_shares').first<{n:number}>())!.n,siteverify:w.count(S)},before,`${what} nothing stored, no Turnstile call`);
 const said=(JSON.parse(got.text) as {error?:string}).error;return `${what} 400${said===REFUSED?'':` "${said}"`}`;};
const helpers:P3Helpers={boss,person:(w,o)=>person(w,o),me,draw:(w,who,body)=>draw(w,who,body),api:(w,route,o)=>api(w,route,o),share,refused};
const explain=(mode?:string)=>({...on,ADMIN_EMAILS:BOSS,...mode===undefined?{}:{EXPLAIN:mode}});
const ROW='EXPLAIN (P3 rows, provisional)';
explainP3Rows<Lane>(ROW,{check:(row,value,run)=>{checks.push({row,value,run});},same:(row,value,from,fromValue)=>{links.push({row,value,from,fromValue});},notApplicable:(row,values,reason)=>{absent.push({row,values,reason});},explain,helpers});

// --- run --------------------------------------------------------------------------------------------------------------
// The Worker reads process.env as a fallback for settings, so a key in this shell must never reach it.
for(const k of Object.keys(process.env))if(/KEY|TOKEN|SECRET|BUSINESS_ID|ACCOUNT_ID|CLIENT_ID|BASE_URL|^DODO_|^ANTHROPIC_|^OPENAI_|^CLOUDFLARE_|^CF_|^RESEND_|^GITHUB_|^GOOGLE_|^TYPESAFE_|^EXPLAIN$/.test(k))delete process.env[k];
process.env.WRANGLER_SEND_METRICS='false';
mkdirSync(OUT,{recursive:true});
const todo=checks.filter(c=>ONLY.test(`${c.row} ${c.value}`)),started=Date.now();
const claude=await anthropicMock();
const lane:Lane={port:PORT,claude,odd:[],
 async boot(vars={},o:Omit<Boot,'port'|'claude'|'vars'>&{port?:number}={}){if(lane.worker){lane.odd.push(...lane.worker.unexpected());await lane.worker.dispose();lane.worker=undefined;}claude.play([{text:ir}]);if(!o.persist||o.fresh!==false)claude.reset();lane.worker=await boot({port:lane.port,claude,vars,...o});return lane.worker;},
 play:s=>claude.play(s)};
for(const c of todo){const t=Date.now();lane.odd=[];
 try{const evidence=await Promise.race([c.run(lane),sleep(240000).then(()=>{throw new Error('timed out after 240 s');})]);if(lane.worker)lane.odd.push(...lane.worker.unexpected());assert.deepEqual(lane.odd,[],'outbound calls to unmocked hosts');c.result='pass';c.evidence=evidence;}
 catch(e){c.result='fail';c.evidence=(e instanceof Error?`${e.message}${e.cause?` (${e.cause instanceof Error?e.cause.message:String(e.cause)})`:''}`:String(e)).replace(/\s+/g,' ').slice(0,600);}
 finally{if(lane.worker){await lane.worker.dispose().catch(()=>{});lane.worker=undefined;}c.ms=Date.now()-t;console.log(`${c.result==='pass'?'pass':'FAIL'}  ${c.value} (${(c.ms/1000).toFixed(1)} s)\n      ${c.evidence}`);}}
claude.close();
const table=[...todo.map(c=>({row:c.row,value:c.value,result:c.result!,evidence:c.evidence!}))];
for(const s of links){const from=table.filter(t=>t.row===s.from&&s.fromValue.test(t.value));table.push({row:s.row,value:s.value,result:!from.length?'not-run':from.some(t=>t.result==='fail')?'fail':from.every(t=>t.result==='pass')?'pass':'not-run',evidence:from.length?`as ${s.from}: ${from.map(t=>`${t.value} (${t.result})`).join('; ')}`:`${s.from} did not run`});}
for(const a of absent)table.push({row:a.row,value:a.values,result:'not-applicable',evidence:a.reason});
for(const a of absent)console.log(`n/a   ${a.values}\n      ${a.reason}`);
const build=existsSync('dist/server/BUILD_ID')?readFileSync('dist/server/BUILD_ID','utf8').trim():'unknown';
writeFileSync(`${OUT}/matrix.json`,JSON.stringify({build,at:new Date().toISOString(),provisional:true,seconds:Math.round((Date.now()-started)/1000),rows:table},null,1));
const failed=table.filter(t=>t.result==='fail'),missing=process.argv.includes('--only')?[]:table.filter(t=>t.result==='not-run'),passed=table.filter(t=>t.result==='pass').length;
console.log(`\n${failed.length?'FAIL':missing.length?'INCOMPLETE':'PASS (provisional)'}: ${passed} P3 values pass, ${failed.length} fail, ${missing.length} not run, ${absent.length} not applicable (waiting on the streams they name), in ${Math.round((Date.now()-started)/1000)} s on build ${build}. Provisional until the cumulative check:switches after the P1 sync. Table: ${OUT}/matrix.json`);
process.exit(failed.length||missing.length?1:0);
