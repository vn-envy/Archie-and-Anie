import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseProject} from '../lib/studio/project.ts';
import {adoptPlayer,expectedShare} from '../lib/studio/share-page.ts';
import {edgeRoutes} from '../lib/architecture/render.ts';
import {previewPng,publishBody} from './lib/share-fixture.ts';

/** The P2 staging smoke (docs/strategy/p2-explain-foundation-plan.md, section 5.1 and WS-E step 7). The owner runs it
 *  against staging with an admin's session cookie, after staging is deployed with EXPLAIN=staff and ADMIN_EMAILS set:
 *    npm run smoke:staging -- --origin https://archie-anie-staging.<account>.workers.dev --cookie-file <path>
 *        [--with-shapes [--shapes-file <project.archie.json>]] [--keep] [--out <file>] [--dry-run]
 *  It checks, in order:
 *    1. /api/me says explain:true for this session;
 *    2. one topic lesson ("How a vaccine trains the immune system") draws, every node's evidence is a line of the
 *       returned script (result.lesson.script), and it prints what the lesson cost;
 *    3. that lesson publishes as a share (201), and /s, /e and the README image serve (X-Share-Render drawn, then
 *       stored);
 *    4. publishing the prometheus example gives a page and an embed equal to Node's render for the same origin
 *       (lib/studio/share-page.ts; only the inlined player's minified source may differ);
 *    5. only with --with-shapes (LIC-5 is written down since 19 Oct 2026): publishing a project with kit shapes
 *       (default scripts/fixtures/projects/cs-civic.v2.archie.json) serves /s and /e equal to Node, with the cs_ art.
 *  The shares it published are removed at the end unless --keep. Results go to ../outputs/p2-review/staging-smoke.json
 *  (beside the repository), or --out. --dry-run sends nothing and prints the requests it would send.
 *  The cookie file holds the session cookie (`__Host-aa-wallet=<64 hex>`, or just the 64 hex). It is never printed or
 *  written anywhere. Before a run, draw anything once in the browser with that session: the security check it passes
 *  is remembered for 12 hours, and the lesson draw needs it on the Espresso plan. Staging only: production refuses. */
const root=fileURLToPath(new URL('..',import.meta.url)),argv=process.argv.slice(2);
const flag=n=>argv.includes(n),opt=n=>{const i=argv.indexOf(n);return i>=0?argv[i+1]:undefined;};
const DRY=flag('--dry-run'),SHAPES=flag('--with-shapes'),KEEP=flag('--keep');
const fail=m=>{console.error(m);process.exit(2);};
const origin=(opt('--origin')||'').replace(/\/+$/,'');
let url;try{url=new URL(origin);}catch{fail('Pass --origin https://<staging host>.');}
if(url.origin!==origin)fail('--origin is an origin only: scheme, host and port, no path.');
if(/(^|\.)archieanie\.app$/i.test(url.hostname))fail('This smoke is for staging; it never runs against production.');
if(url.protocol!=='https:'&&!['localhost','127.0.0.1'].includes(url.hostname))fail('Use the https staging origin.');
const cookieFile=opt('--cookie-file');
if(!DRY&&!cookieFile)fail('Pass --cookie-file <file holding the admin session cookie>.');
let cookie='';
if(cookieFile){
 const raw=readFileSync(cookieFile,'utf8').trim(),name=url.protocol==='https:'?'__Host-aa-wallet':'aa-wallet-local';
 cookie=/^[a-f0-9]{64}$/.test(raw)?`${name}=${raw}`:raw;
 if(!/^[\w-]+=[a-f0-9]{64}$/.test(cookie))fail(`${cookieFile} does not hold a session cookie (${name}=<64 hex>).`);
}
const out=path.resolve(opt('--out')||path.join(root,'..','outputs','p2-review',DRY?'staging-smoke.dry-run.json':'staging-smoke.json'));
const shapesFile=path.resolve(root,opt('--shapes-file')||'scripts/fixtures/projects/cs-civic.v2.archie.json');
if(SHAPES&&!existsSync(shapesFile))fail(`No kit-shape project at ${shapesFile} (--shapes-file).`);

const TOPIC='How a vaccine trains the immune system';
const steps=[],requests=[],published=[];
const step=(name,ok,detail)=>{steps.push({name,ok,detail});console.log(`${ok?'pass':'FAIL'}  ${name}: ${detail}`);return ok;};
/** One request to staging. In a dry run it is printed (the cookie never is) and `dry` stands in for the answer. */
async function send(method,route,{body,dry=null,stream=false}={}){
 const headers={Origin:origin,...body!==undefined?{'Content-Type':'application/json'}:{},...cookie?{Cookie:cookie}:{}};
 const shown={method,url:origin+route,headers:Object.keys(headers).map(h=>h==='Cookie'?'Cookie: (session cookie, not shown)':`${h}: ${headers[h]}`),body:summary(body)};
 requests.push(shown);
 if(DRY){console.log(`${method} ${origin}${route}\n  ${shown.headers.join('\n  ')}${body!==undefined?`\n  body ${JSON.stringify(shown.body)}`:''}`);return dry;}
 const r=await fetch(origin+route,{method,headers,body:body===undefined?undefined:JSON.stringify(body),redirect:'manual',signal:AbortSignal.timeout(300000)});
 if(stream&&r.headers.get('content-type')?.includes('text/event-stream'))return {status:r.status,headers:r.headers,body:await events(r)};
 const text=await r.text();let json=null;try{json=JSON.parse(text);}catch{/* not JSON */}
 return {status:r.status,headers:r.headers,text,body:json};
}
/** What a request body looks like, without its bulk: the project's size, never a preview's bytes. */
function summary(body){
 if(body===undefined)return undefined;
 if(body.publish)return {publish:true,project:{version:body.project.version,title:body.project.architecture?.title,nodes:body.project.architecture?.nodes?.length,shapes:Object.keys(body.project.architecture?.shapes||{}).length},routes:Object.keys(body.routes||{}).length,preview:`PNG ${Buffer.from(body.preview.split(',')[1],'base64').length} bytes`};
 if(body.token)return {token:'(removal key, not shown)'};
 return body;
}
/** The /api/generate stream as the studio reads it: build events, then the result. */
async function events(r){
 const reader=r.body.getReader(),decoder=new TextDecoder();let buffer='',result=null,builds=0;
 for(;;){const {value,done}=await reader.read();buffer+=decoder.decode(value,{stream:!done});let at;
  while((at=buffer.indexOf('\n\n'))>=0){const e=buffer.slice(0,at);buffer=buffer.slice(at+2);const data=e.slice(e.indexOf('data: ')+6);if(e.startsWith('event: build\n'))builds++;if(e.startsWith('event: result\n'))result=JSON.parse(data);}
  if(done)break;}
 return {...result,builds};
}
const publish=async(body,what,dry)=>{const r=await send('POST','/api/shares',{body,dry:{status:201,body:{id:dry,token:'0'.repeat(64)}}});if(r.status===201&&r.body?.id)published.push({id:r.body.id,token:r.body.token,what});return r;};
/** /s, /e and the README image: each answers 200, the first view says drawn or stored and the second stored. */
async function serves(id){
 const seen=[];
 for(const route of [`/s/${id}`,`/e/${id}`,`/s/${id}/animated.svg`]){
  const a=await send('GET',route,{dry:{status:200,headers:new Headers({'X-Share-Render':'stored'}),text:''}}),b=await send('GET',route,{dry:{status:200,headers:new Headers({'X-Share-Render':'stored'}),text:''}});
  seen.push({route,status:[a.status,b.status],render:[a.headers.get('x-share-render'),b.headers.get('x-share-render')],body:a.text});
 }
 return seen;
}
const okServes=seen=>seen.every(s=>s.status.every(x=>x===200)&&['drawn','stored'].includes(s.render[0])&&s.render[1]==='stored');
const showServes=seen=>seen.map(s=>`${s.route.replace(/[a-f0-9]{32}/,'<id>')} ${s.status.join('/')} ${s.render.join('→')}`).join('; ');
/** The page and embed staging served for share `id`, against Node's for the same project, origin and badge. */
function sameAsNode(seen,body,id,badge){
 const want=expectedShare(body.project,body.routes,{id,origin,badge}).published,page=seen[0].body,embed=seen[1].body;
 const diff=(got,exp)=>{const w=adoptPlayer(exp,got);if(got===w)return null;let i=0;while(i<got.length&&got[i]===w[i])i++;return `first difference at byte ${i} (${got.length} vs ${w.length} bytes)`;};
 return DRY?{ok:true,detail:`dry run: Node draws a ${want.page.length}-byte page and a ${want.embed.length}-byte embed`}:{ok:!diff(page,want.page)&&!diff(embed,want.embed),detail:diff(page,want.page)?`page: ${diff(page,want.page)}`:diff(embed,want.embed)?`embed: ${diff(embed,want.embed)}`:`page (${page.length} bytes) and embed (${embed.length} bytes) equal Node for ${origin}`};
}

let badge=true,lessonCost=null;
try{
 // 1. The switch lets this session in.
 const me=await send('GET','/api/me',{dry:{status:200,body:{signedIn:true,explain:true,entitlements:{badge:true}}}});
 badge=me.body?.entitlements?.badge!==false;
 if(!step('/api/me explain',me.status===200&&me.body?.signedIn===true&&me.body?.explain===true,`status ${me.status}, signed in ${me.body?.signedIn}, explain ${me.body?.explain}, plan ${me.body?.plan??'?'}`))throw new Error('stop');
 // 2. One topic lesson, grounded line by line in the script it returns.
 const dryLesson={status:200,body:{architecture:{title:TOPIC,nodes:[]},lesson:{kind:'topic',drafted:true,script:''},usage:{costUsd:0}}};
 const g=await send('POST','/api/generate',{body:{lesson:{kind:'topic',text:TOPIC},requestId:crypto.randomUUID()},stream:true,dry:dryLesson});
 const result=g.body||{},script=result.lesson?.script||'',nodes=result.architecture?.nodes||[];
 const lines=new Set(script.split('\n').map(l=>l.trim().slice(0,1200)).filter(Boolean)),loose=nodes.filter(n=>!lines.has(String(n.evidence||'').trim()));
 lessonCost=result.usage?.costUsd??null;
 if(g.status===403&&/challenge/.test(JSON.stringify(g.body)))step('lesson draws',false,`403 security check: draw once in the browser with this session, then run again`);
 else step('lesson draws',DRY||(g.status===200&&nodes.length>0&&!!script&&!loose.length),DRY?'dry run':`status ${g.status}, ${nodes.length} concepts, ${lines.size} script lines, ${loose.length} not grounded${loose.length?` (${loose.map(n=>n.label).join(', ')})`:''}; cost $${lessonCost}; ${result.builds??0} build events`);
 if(lessonCost!==null)console.log(`lesson cost: $${lessonCost} (${result.usage?.model??'model unknown'})`);
 // 3. The lesson as a share.
 if(DRY||nodes.length){
  const body=publishBody(DRY?{title:TOPIC,summary:'',nodes:[],edges:[],boundaries:[],flows:[],notes:[]}:result.architecture),r=await publish(body,'lesson','a'.repeat(32));
  if(step('lesson publishes',r.status===201,`status ${r.status}${r.body?.error?` (${r.body.error})`:''}`)){const seen=await serves(r.body.id);step('lesson share serves',DRY||okServes(seen),DRY?'dry run':showServes(seen));}
 }
 // 4. prometheus: the Worker's bytes with per-id art, against Node's with the bundled art.
 const saved=JSON.parse(readFileSync(path.join(root,'public/examples/prometheus.json'),'utf8')),prom=publishBody(saved.architecture);
 const pr=await publish(prom,'prometheus','b'.repeat(32));
 if(step('prometheus publishes',pr.status===201,`status ${pr.status}${pr.body?.error?` (${pr.body.error})`:''}`)){
  const seen=await serves(pr.body.id),same=sameAsNode(seen,prom,pr.body.id,badge);
  step('prometheus serves',DRY||okServes(seen),DRY?'dry run':showServes(seen));step('prometheus equals Node',same.ok,same.detail);
 }
 // 5. Kit shapes (LIC-5 is written down in THIRD_PARTY_NOTICES.md).
 if(SHAPES){
  const file=JSON.parse(readFileSync(shapesFile,'utf8')),p=parseProject(JSON.stringify(file)),body={publish:true,project:file,routes:edgeRoutes(p.architecture,p.positions),preview:'data:image/png;base64,'+previewPng().toString('base64')};
  const sr=await publish(body,'kit shapes','c'.repeat(32));
  if(step('kit-shape project publishes',sr.status===201,`status ${sr.status}${sr.body?.error?` (${sr.body.error})`:''}`)){
   const seen=await serves(sr.body.id),same=sameAsNode(seen,body,sr.body.id,badge);
   step('kit-shape share serves',DRY||okServes(seen),DRY?'dry run':showServes(seen));step('kit-shape share equals Node (cs_ art)',same.ok,same.detail);
  }
 }else console.log('skip  kit shapes: run with --with-shapes to publish them too (LIC-5 is in THIRD_PARTY_NOTICES.md)');
}catch(e){if(e?.message!=='stop')step('smoke',false,(e instanceof Error?e.message:String(e)).slice(0,400));}
finally{
 if(!KEEP)for(const s of published){const r=await send('DELETE',`/api/shares/${s.id}`,{body:{token:s.token},dry:{status:200}});console.log(`${r.status===200?'removed':'NOT removed'} the ${s.what} share${r.status===200?'':` (status ${r.status}; take it down from /admin)`}`);}
}
const failed=steps.filter(s=>!s.ok);
mkdirSync(path.dirname(out),{recursive:true});
writeFileSync(out,JSON.stringify({origin,at:new Date().toISOString(),dryRun:DRY,withShapes:SHAPES,lessonCostUsd:lessonCost,steps,shares:published.map(s=>({what:s.what,id:s.id,removed:!KEEP})),...DRY?{requests}:{}},null,1)+'\n');
console.log(`${failed.length?'FAIL':'PASS'}: ${steps.length-failed.length} of ${steps.length} staging smoke steps${DRY?' (dry run: nothing was sent)':''}. Written to ${out}.`);
process.exit(failed.length?1:0);
