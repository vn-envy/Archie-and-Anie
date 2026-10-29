import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {build} from 'esbuild';
import {anthropicMock} from './anthropic-mock.ts';
import {boot,person,api,dodoMock,dodoVars} from './switch-worker.ts';
import {publishBody} from './lib/share-fixture.ts';
import {parseProject,project} from '../lib/studio/project.ts';
import {renderSvg} from '../lib/architecture/render.ts';
import {kitArt} from '../lib/architecture/kit-art.ts';
import {renderPresentation} from '../lib/studio/presentation.ts';
import {adoptPlayer,expectedShare,playerSource} from '../lib/studio/share-page.ts';
import {surfaceCopy} from '../lib/studio/copy.ts';
import {KIT_SHAPE_NAMES} from '../lib/shapes/registry.ts';
import {parseIr} from '../lib/ir/text.ts';
import {compileIr,loadDomainResolver} from '../lib/ir/compile.ts';
import {catalog} from '../lib/architecture/icon-catalog.ts';
import {ARCHITECTURE,ROLE_LABELS,SOFTWARE_LABELS,softwareCaptions,softwareIcons} from './lib/software-captions.ts';
import {beyond,encoderCanary,unusable,crashedEncoder} from './lib/browser-engines.mjs';

/** Exit 4 in a browser (docs/strategy/p2-explain-foundation-plan.md, D11 and section 4 WS-D), the browser half of exit
 *  5, and the studio's explain-only parts (status chips, the shortlist and kit shapes), on the BUILT Worker on the local
 *  runtime (scripts/switch-worker.ts: workerd through Miniflare, what npm start runs, with every outside host mocked),
 *  with plans in force and sales paused as production runs today. Three Workers share one D1 and R2, one after another:
 *  B with EXPLAIN=staff, C with EXPLAIN=on, A with EXPLAIN unset (each on its own origin).
 *
 *  scripts/fixtures/projects/cs-civic.v2.archie.json (its court is drawn with the registry gavel) must round-trip
 *  byte-stably:
 *  - Save: the downloaded .archie.json is JSON.stringify(project, null, 2) of the parsed fixture, and re-parses equal.
 *  - Open: the canvas markup the studio sets is identical before and after reopening the saved file (another project
 *    opened in between), and equals Node's renderSvg with the studio's options.
 *  - SVG: two exports are identical and equal Node's renderSvg with the same options (printed).
 *  - PNG: two exports are identical.
 *  - Animated HTML: equals Node's renderPresentation (ref 'download'), the inlined player aside (share-page.ts).
 *  - /s, /e, the README image and project.json: published by an admin under EXPLAIN=staff (B), equal to Node as stored;
 *    then on A, with EXPLAIN unset and another origin, still served and redrawn equal to Node (the read path stays on),
 *    while publishing version 2 there gets today's 400 (D16).
 *  - MP4: the first export in a fresh renderer, run cold --cold times (3 by default, each in a new browser context),
 *    a second export in one of those pages and an export after two GIFs give identical FNV-1a hashes of every
 *    pre-encode frame (exportVideo's frameProbe), and a pixel probe finds the cs_ node drawn with non-background pixels;
 *    a version 1 project (v3-03-researcher-water) gives the same frames in its first export in a fresh page and in a
 *    second one; GIF: a fresh page's first two exports are byte-identical; the title and end cards say the subject's
 *    words. These run lib/studio/video-export.ts, bundled for this engine, on pages served from the Worker's origin
 *    (see video()).
 *  Exit 5's browser half: the SVG and PNG of prometheus and v3-03-researcher-water from the same admin with EXPLAIN
 *  unset (A) and with EXPLAIN=staff (B) are byte-identical, and each SVG is Node's.
 *  Exit 6's browser half: scripts/fixtures/ir/water-cycle.ir pasted into the studio by the explain admin (B) is drawn
 *  through resolver 'domain' exactly as Node compiles it, and no surface shows a software-family icon or a software
 *  caption (D12, scripts/lib/software-captions.ts): the studio canvas, the story as it plays, the SVG export, the SVG
 *  the PNG export rasterises, the animated HTML, the Worker's /s and /e, and every snapshot the MP4 export draws, with
 *  its title and end cards' words. Each component's chip and shortlist show its node.rep, the resolver's own answer.
 *  With EXPLAIN unset (A) the same paste is today's legacy drawing, with no chips.
 *  Explain: on A the studio shows no chip and no kit shapes, and picking a library icon on the last cs_ component (the
 *  real inspector) saves a project with no shapes; on B an explain admin sees the three chips with their shortlist (and
 *  the kit-shape chip on a component drawn with a kit shape, never a status about a library icon it no longer shows),
 *  picks a kit shape on a component that carries a report and an alternative from the shortlist, and saving, opening
 *  and saving that again gives the same bytes; on C a view-only plan (Espresso) sees them read-only. The screenshots
 *  for the owner's UX review go to --review.
 *
 *  ENGINE=chromium (default) | webkit | firefox. Chromium uses CHROME (default /opt/pw-browsers/chromium-1194); the
 *  others launch from PLAYWRIGHT_BROWSERS_PATH. A step a browser cannot run (MP4 without WebCodecs) says so.
 *    npm run -s build && PW_ROOT=<dir holding node_modules/playwright-core> ENGINE=chromium npm run -s check:shapes:browser \
 *      [-- --port 8871 --out .wrangler/check-shapes-browser --review <dir for the chip screenshots>]
 *  It uses ports --port to --port+2. Who sees the explain parts is the Worker's own answer: /api/me sends `explain:true`
 *  only to a viewer D1a lets in (a signed-in admin under staff, anyone signed in under on), and each step asserts it. */
const arg=(name,fallback)=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:fallback;
const ENGINE=(process.env.ENGINE||'chromium').toLowerCase();
if(!['chromium','webkit','firefox'].includes(ENGINE))throw new Error(`ENGINE must be chromium, webkit or firefox, not ${ENGINE}`);
const PORT=Number(arg('--port','8871')),OUT=arg('--out','.wrangler/check-shapes-browser'),REVIEW=arg('--review',''),COLD=Math.max(2,Number(arg('--cold','3'))||3);
mkdirSync(OUT,{recursive:true});if(REVIEW)mkdirSync(REVIEW,{recursive:true});
const require=createRequire(path.join(process.env.PW_ROOT||process.cwd(),'package.json'));
const pw=require('playwright-core');

const CIVIC_TEXT=readFileSync('scripts/fixtures/projects/cs-civic.v2.archie.json','utf8'),CIVIC=parseProject(CIVIC_TEXT);
const GAVEL=KIT_SHAPE_NAMES.gavel,BALLOT=KIT_SHAPE_NAMES.ballot_box,ADMIN='admin@example.test',VIEWER='viewer@example.test';
const LESSON_TEXT=readFileSync('scripts/fixtures/render-golden/lesson-v1.archie.json','utf8');
const example=name=>JSON.stringify(project(JSON.parse(readFileSync(`public/examples/${name}.json`,'utf8')).architecture),null,2);
const sha=b=>createHash('sha256').update(b).digest('hex');
// Exit 6: the water cycle as Node compiles it, through the explain resolver and through today's.
await loadDomainResolver();
const WATER_TEXT=readFileSync('scripts/fixtures/ir/water-cycle.ir','utf8'),WATER=compileIr(parseIr(WATER_TEXT),{resolver:'domain'}).architecture,WATER_LEGACY=compileIr(parseIr(WATER_TEXT)).architecture;
/** The chip's words for each status (components/studio/icon-report.tsx). */
const CHIP={exact:'Exact match','needs-review':'Needs review',generic:'Generic stand-in'};

const results=[];let last=null;
/** One check; a failure keeps a screenshot of the page it was on. */
const step=async(name,run)=>{const t=Date.now();last=null;
 try{const evidence=await run();results.push({name,result:'pass',evidence});console.log(`pass  ${ENGINE} | ${name} (${((Date.now()-t)/1000).toFixed(1)} s)${evidence?`: ${evidence}`:''}`);}
 catch(e){const evidence=(e instanceof Error?e.message:String(e)).replace(/\s+/g,' ').slice(0,900);if(last)await last.screenshot({path:`${OUT}/failed-${name.replace(/[^a-z0-9]+/gi,'-').toLowerCase()}.png`}).catch(()=>{});
  results.push({name,result:'fail',evidence});console.log(`FAIL  ${ENGINE} | ${name}: ${evidence}`);}};
const na=(name,why)=>{results.push({name,result:'not applicable',evidence:why});console.log(`n/a   ${ENGINE} | ${name}: ${why}`);};

const claude=await anthropicMock();
const browser=await pw[ENGINE].launch(ENGINE==='chromium'?{executablePath:process.env.CHROME||'/opt/pw-browsers/chromium-1194/chrome-linux/chrome',args:['--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1']}:{});
const VERSION=browser.version();console.log(`engine ${ENGINE} ${VERSION}`);
// Whether this engine's own VideoEncoder works on this machine (scripts/lib/browser-engines.mjs). Where its bare canary
// page crashes or never answers, the video rows export GIFs only and the MP4 frame hashes are not applicable, as for an engine without it.
const ENCODER=await encoderCanary(browser),ENCODES=!unusable(ENCODER),NO_ENCODER=crashedEncoder(ENGINE,VERSION,ENCODER);console.log(`encoder canary ${ENGINE}: ${ENCODER}`);

// The video harness: lib/studio/video-export.ts as the studio runs it, bundled for this engine and served from the
// Worker's origin (so the brand art it draws comes from the Worker's static assets).
const harness=(await build({stdin:{contents:"import {exportVideo} from './lib/studio/video-export.ts';import {parseProject} from './lib/studio/project.ts';import {pruneShapes} from './lib/shapes/prune.ts';import {softwareCaptions,softwareIcons} from './scripts/lib/software-captions.ts';globalThis.__harness={exportVideo,parseProject,pruneShapes,softwareCaptions,softwareIcons};",resolveDir:process.cwd(),loader:'ts'},
 bundle:true,format:'esm',platform:'browser',target:'es2022',write:false,logLevel:'silent',define:{'import.meta.env.SSR':'false'}})).outputFiles[0].text;

/** A browser context on `w`: the tour already seen, the page theme set, nothing outside the Worker reachable. It records
 *  every canvas markup string the studio sets and every website embed written to the clipboard. */
async function context(w,{theme='light',width=1440,height=900}={}){
 const ctx=await browser.newContext({viewport:{width,height},locale:'en-GB',timezoneId:'UTC',acceptDownloads:true,deviceScaleFactor:1});
 await ctx.addInitScript(theme=>{
  try{localStorage.setItem('aa-tour-v1','done');localStorage.setItem('aa-page-theme',theme);}catch{}
  const d=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
  Object.defineProperty(Element.prototype,'innerHTML',{configurable:true,enumerable:d.enumerable,get(){return d.get.call(this);},set(v){if(this.classList&&this.classList.contains('editor-art'))(window.__canvas||(window.__canvas=[])).push(String(v));d.set.call(this,v);}});
  const clip=[];window.__clipboard=clip;
  try{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{clip.push(String(t));},write:async()=>{}}});}catch{}
 },theme);
 await ctx.route(beyond(w.origin),r=>r.abort());
 await ctx.route(url=>url.pathname==='/__check-shapes/harness.js',r=>r.fulfill({contentType:'text/javascript',body:harness}));
 await ctx.route(url=>url.pathname==='/__check-shapes/harness',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><title>harness</title><body><script type="module" src="/__check-shapes/harness.js"></script>'}));
 return ctx;
}
const frame=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
/** The studio, once the page knows who is signed in; `me` is the Worker's own /api/me answer. */
async function studio(w,ctx){
 const p=await ctx.newPage();last=p;const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>void d.accept());
 const who=p.waitForResponse(r=>new URL(r.url()).pathname==='/api/me',{timeout:60000});await p.goto(`${w.origin}/#studio`);await p.waitForSelector('.studio-tabs',{timeout:60000});
 const me=await (await who).json();await frame(p);return {p,errors,me};
}
/** The source panel, opened if it is not already. */
async function sourcePanel(p){if(await p.locator('.document-editor').isVisible().catch(()=>false))return;const bring=p.getByRole('button',{name:/Bring your architecture/});if(await bring.first().isVisible().catch(()=>false))await bring.first().click();else await p.locator('#editor-tool-source').click();await p.locator('.document-editor').waitFor();}
/** D12's findings on one surface: software-family icons and software captions, as one list. */
const software=(surface,a)=>[...softwareIcons(surface).map(i=>`icon ${i}`),...softwareCaptions(surface,a)];
/** Opens `text` from the Project menu and returns the canvas markup the studio set for it. */
async function open(p,name,text,count){
 const before=await p.evaluate(()=>(window.__canvas||[]).length);
 await p.getByRole('button',{name:'Project menu'}).click();const chooser=p.waitForEvent('filechooser',{timeout:10000});await p.getByRole('menuitem',{name:/Open editable project/}).click();
 await (await chooser).setFiles({name,mimeType:'application/json',buffer:Buffer.from(text)});
 await p.waitForFunction(([n,b])=>document.querySelectorAll('.editor-canvas svg [data-node]').length===n&&(window.__canvas||[]).length>b,[count,before],{timeout:30000});
 await frame(p);return p.evaluate(()=>window.__canvas.at(-1));
}
/** A file from the Project menu ('project') or the Download menu, as bytes. */
async function download(p,menu,item){
 const d=p.waitForEvent('download',{timeout:240000});
 if(menu==='project'){await p.getByRole('button',{name:'Project menu'}).click();await p.getByRole('menuitem',{name:item}).click();}
 else{await p.locator('.editor-floating-actions [aria-label="Download"]').click();await p.getByRole('menuitem',{name:item}).click();}
 const got=await d;return readFileSync(await got.path());
}
const studioOptions=q=>({dark:q.dark,componentPalette:q.componentPalette,nodePalettes:q.nodePalettes,positions:q.positions,flowId:q.flowId,speed:1});
const modeOf=async p=>(await p.locator('.diagram-studio').first().getAttribute('class')).match(/\bmode-(compose|story|flow)\b/)[1];
/** Selects a component on the canvas, so the inspector shows it. */
async function select(p,id){await p.locator(`.editor-canvas svg [data-node="${id}"]`).first().click();await p.locator('#editor-properties').waitFor({state:'visible',timeout:10000});await frame(p);}
/** Picks `label` in the Component shape picker. */
async function pick(p,label){await p.getByRole('combobox',{name:'Component shape'}).click();await p.getByRole('option',{name:new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\/]/g,'\\$&')}`)}).first().click();await frame(p);}
const iconOf=(p,id)=>p.locator(`.editor-canvas svg [data-node="${id}"]`).first().getAttribute('data-icon');
const shoot=async(p,name)=>{if(!REVIEW)return '';const file=path.join(REVIEW,`${name}.png`);await p.screenshot({path:file});return file;};

const state=mkdtempSync(path.join(tmpdir(),'check-shapes-browser-'));
let w;const dispose=async()=>{if(w){const odd=w.unexpected();await w.dispose();w=undefined;if(odd.length)throw new Error(`the Worker reached outside hosts: ${odd.join(', ')}`);}};
let share=null;const exports5={};
try{
 // --- Worker B: EXPLAIN=staff. The admin publishes the cs_ share and sees the explain parts. -------------------------
 // Plans in force with sales paused, as production runs today (the Dodo mock answers): Espresso is view-only.
 const dodo=dodoMock(),plans={...dodoVars(dodo),PAYMENTS_ENABLED:'true',CHECKOUT_ENABLED:'false'};
 w=await boot({port:PORT,claude,persist:state,vars:{...plans,EXPLAIN:'staff',ADMIN_EMAILS:ADMIN},mocks:{dodo}});const B=w;
 const adminB=await person(B,{account:true,tier:'latte',email:ADMIN,credits:0});
 await step('/s and /e: an explain admin publishes cs-civic, stored equal to Node',async()=>{
  const body=publishBody(CIVIC.architecture),r=await api(B,'/api/shares',{method:'POST',body,cookie:adminB.cookie,ip:'198.51.100.21'});
  assert.equal(r.status,201,`publish: ${r.status} ${JSON.stringify(r.body)}`);
  const id=r.body.id,badge=!!(await B.db.prepare('SELECT badge FROM diagram_shares WHERE id = ?').bind(id).first())?.badge;
  const want=expectedShare(body.project,body.routes,{id,origin:B.origin,badge});assert.equal(want.project.version,2);
  const get=async(route,render)=>{const x=await fetch(B.origin+route);const t=await x.text();assert.equal(x.status,200,`${route}: ${x.status}`);if(render)assert.equal(x.headers.get('x-share-render'),render,route);return t;};
  const same=(what,got,expected)=>{const wanted=adoptPlayer(expected,got);if(got!==wanted){const at=[...got].findIndex((c,i)=>c!==wanted[i]);throw new Error(`${what} differs from Node at byte ${at}: …${got.slice(Math.max(0,at-40),at+60)}…`);}assert(playerSource(got)===null||playerSource(got).length>100);};
  const page=await get(`/s/${id}`,'stored'),embed=await get(`/e/${id}`,'stored');
  same('/s',page,want.published.page);same('/e',embed,want.published.embed);
  same('project.json',await get(`/s/${id}/project.json`,''),JSON.stringify(want.project));
  same('README image',await get(`/s/${id}/animated.svg`,''),want.drawn().readme);
  for(const [what,html] of [['/s',page],['/e',embed]]){assert(html.includes(`data-icon="${GAVEL}"`)&&html.includes(kitArt(GAVEL).light.clean),`${what} draws the gavel`);}
  share={id,body,badge,origin:B.origin};return `share ${id.slice(0,8)}…: /s, /e, project.json and the README image byte-equal to Node (player adopted), badge ${badge}`;});
 await step('explain viewer: status chips, the shortlist and kit shapes',async()=>{
  const c=await context(B);await c.addCookies([{name:'aa-wallet-local',value:adminB.token,domain:'127.0.0.1',path:'/',httpOnly:true,sameSite:'Strict'}]);
  const s=await studio(B,c),q=s.p;assert.equal(s.me.signedIn,true);assert.equal(s.me.explain,true,'/api/me admits the admin under EXPLAIN=staff (D1a)');
  await open(q,'cs-civic.v2.archie.json',CIVIC_TEXT,4);
  assert.equal(await iconOf(q,'court'),GAVEL,'the court is the gavel');
  await select(q,'council');const chip=q.locator('.editor-status-chip');await chip.waitFor({timeout:10000});
  assert.equal(await chip.innerText(),'Needs review');assert.equal(await q.locator('.editor-shortlist-item').count(),3,'the council\'s shortlist');
  const light=await shoot(q,'chips-needs-review-light');
  // The court is drawn with the gavel and keeps its report on the library icon it had: the chip says what it shows.
  await select(q,'court');assert.equal(await chip.innerText(),'Kit shape');assert.equal((await q.getByRole('combobox',{name:'Component shape'}).innerText()).trim(),'Gavel','the picker names the kit shape');
  assert.match(await q.locator('.editor-icon-report-head small').innerText(),/^Drawn with the Gavel kit shape\./);assert.equal(await q.locator('.editor-shortlist-item').count(),2,'the court\'s shortlist of library icons');
  await shoot(q,'chips-kit-shape-light');
  await select(q,'citizens');assert.equal(await chip.innerText(),'Exact match');
  // Kit shapes in the picker: the registry's six, and picking one draws it and makes it the diagram's.
  await select(q,'bill');await q.getByRole('combobox',{name:'Component shape'}).click();const group=q.locator('[cmdk-group-heading]',{hasText:'Kit shapes'});await group.waitFor({timeout:10000});
  assert.equal(await q.locator('[cmdk-group]',{has:group}).locator('[cmdk-item]').count(),Object.keys(KIT_SHAPE_NAMES).length,'every current registry shape is offered');
  await shoot(q,'chips-kit-shapes-picker-light');await q.keyboard.press('Escape');
  await pick(q,'Ballot box');await q.waitForFunction(id=>document.querySelector(`.editor-canvas svg [data-node="bill"]`)?.getAttribute('data-icon')===id,BALLOT,{timeout:10000});
  assert.equal(await q.locator('.editor-status-chip').innerText(),'Kit shape','the bill, now drawn with the ballot box, says so');
  // The shortlist: picking the council's alternative replaces the icon and clears its report.
  await select(q,'council');await q.getByRole('button',{name:'Use Discussion / debate'}).click();await q.waitForFunction(()=>document.querySelector('.editor-canvas svg [data-node="council"]')?.getAttribute('data-icon')==='discussion',null,{timeout:10000});
  assert.equal(await q.locator('.editor-status-chip').count(),0,'no report left on the council');
  const savedText=(await download(q,'project',/Save editable project/)).toString('utf8'),saved=JSON.parse(savedText);
  assert.equal(saved.version,2);assert.deepEqual(Object.keys(saved.architecture.shapes),[GAVEL,BALLOT],'both kit shapes, in the order they were picked');
  const council=saved.architecture.nodes.find(n=>n.id==='council');assert.equal(council.icon,'discussion');assert(!('rep' in council),'the council\'s report is gone');
  const bill=saved.architecture.nodes.find(n=>n.id==='bill');assert.deepEqual(Object.keys(bill).slice(-2),['shape','rep'],'the bill keeps parseProject\'s key order: shape, then rep');
  assert.equal(savedText,JSON.stringify(parseProject(savedText),null,2),'the saved project reopens to the same bytes');
  // A component with no library icon that fits and no kit shape: the "Generic stand-in" chip (the court on its icon).
  const plain={...CIVIC,architecture:{...CIVIC.architecture,nodes:CIVIC.architecture.nodes.map(n=>n.id==='court'?Object.fromEntries(Object.entries(n).filter(([k])=>k!=='shape')):n)}};delete plain.architecture.shapes;
  await open(q,'cs-civic-generic.archie.json',JSON.stringify(plain,null,2),4);await select(q,'court');
  assert.equal(await q.locator('.editor-status-chip').innerText(),'Generic stand-in');assert.equal(await iconOf(q,'court'),'approval');
  const generic=await shoot(q,'chips-generic-light');
  // Save, open, save again: byte-identical (D11), with a kit shape picked on a component that carries a report. The
  // project above sits in between, so opening the saved file sets the canvas again.
  await open(q,'cs-civic-picked.archie.json',savedText,4);
  const again=(await download(q,'project',/Save editable project/)).toString('utf8');
  if(again!==savedText){const at=[...again].findIndex((c,i)=>c!==savedText[i]);throw new Error(`save, open, save differs at byte ${at}: …${again.slice(Math.max(0,at-60),at+60)}…`);}
  assert.deepEqual(s.errors,[]);await c.close();
  // Dark page, dark diagram.
  const d=await context(B,{theme:'dark'});await d.addCookies([{name:'aa-wallet-local',value:adminB.token,domain:'127.0.0.1',path:'/',httpOnly:true,sameSite:'Strict'}]);
  const t=await studio(B,d);assert.equal(t.me.explain,true);await open(t.p,'cs-civic-dark.archie.json',JSON.stringify({...CIVIC,dark:true,componentPalette:'dark'},null,2),4);
  await select(t.p,'council');await t.p.locator('.editor-status-chip').waitFor({timeout:10000});const dark=await shoot(t.p,'chips-needs-review-dark');
  await select(t.p,'court');assert.equal(await t.p.locator('.editor-status-chip').innerText(),'Kit shape');await shoot(t.p,'chips-kit-shape-dark');assert.deepEqual(t.errors,[]);await d.close();
  return `/api/me explain:true for the admin; chips Exact match / Needs review / Generic stand-in / Kit shape, 3-item shortlist, ${Object.keys(KIT_SHAPE_NAMES).length} kit shapes; saved shapes [gavel, ballot box]; save, open, save byte-identical (${savedText.length} bytes)${REVIEW?`; screenshots ${[light,generic,dark].map(f=>path.basename(f)).join(', ')} and 3 more in ${REVIEW}`:''}`;});
 await step('exit 6 (EXPLAIN=staff, admin): the water cycle pasted as Archie IR draws no software in the studio, story, chips, SVG, PNG, animated HTML, /s, /e and MP4 frames',async()=>water(B,adminB,true));
 await step('exit 5 (EXPLAIN=staff, admin): SVG and PNG of prometheus and v3-03-researcher-water',async()=>{exports5.staff=await exit5(B,adminB,true);return Object.keys(exports5.staff).join(', ');});
 await dispose();

 // --- Worker C: EXPLAIN=on, where every signed-in viewer has the explain parts; a view-only plan (Espresso). --------
 w=await boot({port:PORT+2,claude,persist:state,fresh:false,vars:{...plans,EXPLAIN:'on'},mocks:{dodo}});const C=w;
 const viewer=await person(C,{account:true,email:VIEWER,credits:0});
 await step('a view-only plan sees the chip and the shortlist read-only',async()=>{
  const v=await context(C);await v.addCookies([{name:'aa-wallet-local',value:viewer.token,domain:'127.0.0.1',path:'/',httpOnly:true,sameSite:'Strict'}]);
  const u=await studio(C,v);assert.equal(u.me.plan,'espresso');assert.equal(u.me.explain,true,'/api/me admits any signed-in viewer under EXPLAIN=on');await open(u.p,'cs-civic.v2.archie.json',CIVIC_TEXT,4);await select(u.p,'council');
  await u.p.locator('.editor-readonly .editor-status-chip').waitFor({timeout:10000});assert.equal(await u.p.locator('.editor-readonly button.editor-shortlist-item').count(),0,'read-only: nothing to press');
  assert.equal(await u.p.locator('.editor-readonly span.editor-shortlist-item').count(),3);assert.equal(await u.p.getByRole('combobox',{name:'Component shape'}).count(),0,'no picker');
  const file=await shoot(u.p,'chips-view-only-light');assert.deepEqual(u.errors,[]);await v.close();
  return `Espresso under EXPLAIN=on: the "Needs review" chip and 3 shortlist items, none of them buttons${file?`; ${path.basename(file)}`:''}`;});
 await dispose();

 // --- Worker A: EXPLAIN unset, another origin, the same D1 and R2. ---------------------------------------------------
 w=await boot({port:PORT+1,claude,persist:state,fresh:false,vars:{...plans,ADMIN_EMAILS:ADMIN},mocks:{dodo}});const A=w;
 // The same admin, signed in with the same session: only the switch differs.
 const adminA=adminB;
 await step('/s and /e with EXPLAIN unset: the cs_ share still serves, redrawn for the new origin equal to Node',async()=>{
  assert(share,'the share was published');const {id,body,badge}=share,want=expectedShare(body.project,body.routes,{id,origin:A.origin,badge}).drawn(A.origin);
  const get=async route=>{const x=await fetch(A.origin+route);assert.equal(x.status,200,`${route}: ${x.status}`);return {text:await x.text(),render:x.headers.get('x-share-render')};};
  const page=await get(`/s/${id}`),embed=await get(`/e/${id}`);assert.equal(page.render,'drawn','another origin redraws');
  for(const [what,got,expected] of [['/s',page.text,want.page],['/e',embed.text,want.embed]])assert.equal(got,adoptPlayer(expected,got),`${what} redrawn equals Node`);
  assert.equal((await get(`/s/${id}/project.json`)).text,JSON.stringify(expectedShare(body.project,body.routes,{id,origin:A.origin,badge}).project));
  const readme=(await get(`/s/${id}/animated.svg`)).text;assert(readme.includes(kitArt(GAVEL).light.clean));
  // And publishing version 2 is today's refusal for the same admin with the switch off (D16).
  const refused=await api(A,'/api/shares',{method:'POST',body,cookie:adminA.cookie,ip:'198.51.100.22'});
  assert.equal(refused.status,400);assert.equal(refused.body.error,'This diagram is not a valid studio project.');
  return `share ${id.slice(0,8)}…: /s and /e redrawn for ${A.origin} byte-equal to Node, project.json and the README image served; a version-2 publish gets today's 400`;});
 await step('exit 4 in the studio: save, open, SVG, PNG and animated HTML of cs-civic',async()=>{
  const ctx=await context(A);await ctx.addCookies([{name:'aa-wallet-local',value:adminA.token,domain:'127.0.0.1',path:'/',httpOnly:true,sameSite:'Strict'}]);const {p,errors,me}=await studio(A,ctx);
  assert.equal(me.signedIn,true);assert(!('explain' in me),'/api/me has no explain key with the switch unset');
  const o=studioOptions(CIVIC),canvasWant=renderSvg(CIVIC.architecture,{...o,animated:true,interactive:true});
  const first=await open(p,'cs-civic.v2.archie.json',CIVIC_TEXT,4);
  assert.equal(first,canvasWant,'the canvas is Node\'s renderSvg with the studio\'s options');assert.equal(await iconOf(p,'court'),GAVEL);
  // No explain parts for this viewer, even though the file carries icon reports.
  await select(p,'council');assert.equal(await p.locator('.editor-status-chip').count(),0,'no chip');
  await p.getByRole('combobox',{name:'Component shape'}).click();await p.locator('[cmdk-group-heading]').first().waitFor();assert.equal(await p.locator('[cmdk-group-heading]',{hasText:'Kit shapes'}).count(),0,'no kit shapes');await p.keyboard.press('Escape');
  // Save.
  const saved=(await download(p,'project',/Save editable project/)).toString('utf8');
  assert.equal(saved,JSON.stringify(CIVIC,null,2),'save: JSON.stringify(project, null, 2)');assert.deepEqual(parseProject(saved),CIVIC,'and it re-parses equal');
  // Open: another project in between, then the saved file; the canvas is set again, identical.
  await open(p,'lesson.archie.json',LESSON_TEXT,parseProject(LESSON_TEXT).architecture.nodes.length);
  const again=await open(p,'cs-civic-saved.archie.json',saved,4);assert.equal(again,first,'open: the same canvas before and after reopening');
  const mode=await modeOf(p);
  // SVG, twice, and Node's.
  const svg1=(await download(p,'download',/Vector · SVG/)).toString('utf8'),svg2=(await download(p,'download',/Vector · SVG/)).toString('utf8');
  assert.equal(svg1,svg2,'two SVG exports are identical');const badge=svg1.includes('data-badge="archie-anie"');
  const svgOptions={...o,interactive:false,badge};assert.equal(svg1,renderSvg(CIVIC.architecture,svgOptions),`the SVG export is Node's renderSvg(${JSON.stringify(svgOptions)})`);
  assert(svg1.includes(kitArt(GAVEL).light.clean),'with the gavel\'s art');
  // PNG, twice.
  const png1=await download(p,'download',/Image · PNG/),png2=await download(p,'download',/Image · PNG/);
  assert.equal(png1.subarray(1,4).toString(),'PNG');assert.equal(sha(png1),sha(png2),'two PNG exports are identical');
  // Animated HTML: Node's renderPresentation for the same project, the inlined player aside.
  const html=(await download(p,'download',/Animation · HTML/)).toString('utf8');
  const htmlWant=renderPresentation({...CIVIC,presentation:{...CIVIC.presentation,mode:mode==='compose'?CIVIC.presentation.mode:mode}},{origin:A.origin,ref:'download',badge});
  assert.equal(html,adoptPlayer(htmlWant,html),'the animated HTML equals Node\'s renderPresentation');assert(playerSource(html)?.length>100);
  // The website embed's title comes from the subject's words.
  await p.getByRole('button',{name:'Project menu'}).click();await p.getByRole('menuitem',{name:/Copy website embed/}).click();
  const code=await p.waitForFunction(()=>window.__clipboard?.at(-1),null,{timeout:10000}).then(h=>h.jsonValue());
  assert(code.startsWith(`<iframe title="${surfaceCopy('general').embedTitle}"`)&&code.includes(`data-icon=&quot;${GAVEL}&quot;`),'the embed is titled Diagram animation and draws the gavel');
  // Picking a library icon on the last cs_ component, through the real inspector, leaves no shapes behind.
  await select(p,'court');await pick(p,'Human approval');await p.waitForFunction(()=>document.querySelector('.editor-canvas svg [data-node="court"]')?.getAttribute('data-icon')==='approval',null,{timeout:10000});
  const plain=JSON.parse((await download(p,'project',/Save editable project/)).toString('utf8'));
  assert.equal(plain.version,2,'never downgraded');assert(!('shapes' in plain.architecture),'no shapes left');const court=plain.architecture.nodes.find(n=>n.id==='court');assert(!('shape' in court)&&!('rep' in court));
  assert.deepEqual(errors,[]);await ctx.close();
  return `canvas = Node renderSvg (animated, interactive), reopened identical; save = JSON.stringify(p,null,2); SVG ×2 = Node renderSvg(${JSON.stringify({interactive:false,badge})} + the studio's options); PNG ×2 sha256 ${sha(png1).slice(0,12)}; HTML = Node renderPresentation (ref download, mode ${mode}); embed titled "${surfaceCopy('general').embedTitle}"; no chips or kit shapes; library icon on the last cs_ node saves with no shapes`;});
 await step('MP4 frames and GIF bytes of cs-civic and a version 1 project, the first export cold (video-export in this engine)',async()=>video(A));
 await step('the water cycle pasted with EXPLAIN unset: today\'s legacy drawing, no chips',async()=>water(A,adminA,false));
 await step('exit 5 (EXPLAIN unset, admin): SVG and PNG of prometheus and v3-03-researcher-water',async()=>{exports5.off=await exit5(A,adminA,false);return Object.keys(exports5.off).join(', ');});
 await step('exit 5: the exports are byte-identical with EXPLAIN unset and staff',async()=>{
  assert(exports5.off&&exports5.staff,'both runs exported');
  for(const k of Object.keys(exports5.off))assert.equal(exports5.off[k],exports5.staff[k],`${k} differs between EXPLAIN unset and staff`);
  return Object.entries(exports5.off).map(([k,v])=>`${k} ${v.slice(0,12)}`).join(', ');});
 await dispose();
}finally{await dispose().catch(e=>results.push({name:'worker',result:'fail',evidence:String(e)}));await browser.close();claude.close();rmSync(state,{recursive:true,force:true});}

/** Exit 6 in a browser. `explain`: the viewer /api/me admits (B), whose pasted Archie IR goes through resolver
 *  'domain'; otherwise (A) the legacy resolver, as today. Either way the studio draws exactly what Node compiles. */
async function water(world,who,explain){
 const ctx=await context(world);await ctx.addCookies([{name:'aa-wallet-local',value:who.token,domain:'127.0.0.1',path:'/',httpOnly:true,sameSite:'Strict'}]);const {p,errors,me}=await studio(world,ctx);
 if(explain)assert.equal(me.explain,true,'/api/me admits the admin');else assert(!('explain' in me),'/api/me has no explain key');
 const want=project(explain?WATER:WATER_LEGACY).architecture,notes=[];
 // Paste the IR and draw it (Tier 0: in the browser, no model, no credit).
 const before=await p.evaluate(()=>(window.__canvas||[]).length);
 await sourcePanel(p);await p.locator('.document-editor').fill(WATER_TEXT);await p.getByRole('button',{name:/Draw it · instant, free/}).click();
 await p.waitForFunction(([n,b])=>document.querySelectorAll('.editor-canvas svg [data-node]').length===n&&(window.__canvas||[]).length>b,[want.nodes.length,before],{timeout:60000});await frame(p);
 // The studio's diagram is Node's compile: the saved project's architecture, and the canvas drawn from it.
 const savedText=(await download(p,'project',/Save editable project/)).toString('utf8'),saved=parseProject(savedText);
 assert.deepEqual(saved.architecture,want,`the studio drew Node's ${explain?'domain':'legacy'} compile of the water cycle`);assert.equal(saved.version,explain?2:1);
 const o=studioOptions(saved),canvas=await p.evaluate(()=>window.__canvas.at(-1));
 assert.equal(canvas,renderSvg(saved.architecture,{...o,animated:true,interactive:true}),'the canvas is Node\'s renderSvg with the studio\'s options');
 if(!explain){
  assert.equal(saved.architecture.subject,undefined);assert(saved.architecture.nodes.every(n=>!('rep' in n)),'no reports');
  await select(p,'ocean');assert.equal(await p.locator('.editor-status-chip').count(),0,'no chip');
  assert.deepEqual(errors,[]);await ctx.close();
  return `legacy: the saved project (version 1, no subject, no rep) is Node's compileIr; canvas = Node renderSvg; no chips; icons ${[...new Set(want.nodes.map(n=>n.icon))].join(', ')}`;}
 const a=saved.architecture;assert.equal(a.subject,'general');
 assert.deepEqual(software(canvas,a),[],'studio canvas');notes.push(`studio canvas: ${softwareIcons(canvas).length} software icons, icons ${[...new Set(a.nodes.map(n=>n.icon))].join(', ')}`);
 // The chips: each component's status and shortlist are its node.rep, which is the resolver's answer (check-explain-render).
 for(const n of a.nodes){
  await select(p,n.id);const chip=p.locator('.editor-status-chip');await chip.waitFor({timeout:10000});
  assert.equal(await chip.innerText(),CHIP[n.rep.status],`${n.id}: the chip`);
  const offered=await p.locator('button.editor-shortlist-item').evaluateAll(b=>b.map(x=>x.getAttribute('aria-label')));
  assert.deepEqual(offered,n.rep.candidates.filter(id=>Object.hasOwn(catalog,id)).slice(0,4).map(id=>`${id===n.icon?'Keep':'Use'} ${catalog[id].label}`),`${n.id}: the shortlist`);
 }
 notes.push(`chips ${a.nodes.map(n=>`${n.id} ${CHIP[n.rep.status]} (${n.rep.candidates.length})`).join(', ')}`);
 await p.keyboard.press('Escape');await p.locator('.editor-canvas').click({position:{x:8,y:8}}).catch(()=>{});
 // The story as it plays in the studio: the live canvas, sampled while the player walks the tour.
 await p.getByRole('button',{name:'Story',exact:true}).click();await frame(p);assert.equal(await modeOf(p),'story');
 const samples=new Set();for(let i=0;i<10;i++){samples.add(await p.evaluate(()=>document.querySelector('.editor-canvas svg').outerHTML));await p.waitForTimeout(450);}
 for(const svg of samples)assert.deepEqual(software(svg,a),[],'the story as it plays');
 const shown=await p.evaluate(()=>document.querySelector('.editor-canvas').innerText);assert(!ARCHITECTURE.test(shown)&&!shown.includes('COMPONENT ROLES'),`the canvas text: ${shown.slice(0,200)}`);
 notes.push(`story: ${samples.size} distinct live canvases while playing`);
 // SVG, and the SVG the PNG export rasterises (captured as the studio hands it to the browser).
 const svg=(await download(p,'download',/Vector · SVG/)).toString('utf8');assert.equal(svg,renderSvg(a,{...o,interactive:false,badge:svg.includes('data-badge="archie-anie"')}),'the SVG export is Node\'s');
 assert.deepEqual(software(svg,a),[],'SVG export');
 await p.evaluate(()=>{window.__svgSources=[];const make=URL.createObjectURL;URL.createObjectURL=function(b){if(b instanceof Blob&&b.type==='image/svg+xml')window.__svgSources.push(b.text());return make.call(URL,b);};});
 const png=await download(p,'download',/Image · PNG/);assert.equal(png.subarray(1,4).toString(),'PNG');
 const rastered=await p.evaluate(()=>Promise.all(window.__svgSources));assert.deepEqual(rastered,[svg],'the PNG is the SVG export, rasterised');
 notes.push(`SVG export = Node, and the PNG rasterises it (sha256 ${sha(png).slice(0,12)})`);
 // Animated HTML.
 const mode=await modeOf(p),html=(await download(p,'download',/Animation · HTML/)).toString('utf8'),badge=svg.includes('data-badge="archie-anie"');
 const htmlWant=renderPresentation({...saved,presentation:{...saved.presentation,mode:mode==='compose'?saved.presentation.mode:mode}},{origin:world.origin,ref:'download',badge});
 assert.equal(html,adoptPlayer(htmlWant,html),'the animated HTML is Node\'s renderPresentation');assert.deepEqual(software(html,a),[],'animated HTML');
 assert.deepEqual(errors,[]);await ctx.close();
 // /s and /e: the explain admin publishes it (version 2), stored as Node draws it, with no software either.
 const body=publishBody(a),res=await api(world,'/api/shares',{method:'POST',body,cookie:who.cookie,ip:'198.51.100.23'});assert.equal(res.status,201,`publish: ${res.status} ${JSON.stringify(res.body)}`);
 const id=res.body.id,shareBadge=!!(await world.db.prepare('SELECT badge FROM diagram_shares WHERE id = ?').bind(id).first())?.badge,expected=expectedShare(body.project,body.routes,{id,origin:world.origin,badge:shareBadge});
 for(const [route,stored] of [[`/s/${id}`,expected.published.page],[`/e/${id}`,expected.published.embed]]){const x=await fetch(world.origin+route),t=await x.text();assert.equal(x.status,200,route);
  assert.equal(t,adoptPlayer(stored,t),`${route} is stored as Node draws it`);assert.deepEqual(software(t,a),[],route);}
 const pub=await (await fetch(`${world.origin}/s/${id}/project.json`)).json();assert.equal(pub.architecture.subject,'general');assert(!JSON.stringify(pub).includes('"rep"'),'project.json drops node.rep');
 notes.push(`/s and /e of share ${id.slice(0,8)}… = Node, project.json subject general without rep`);
 // MP4: every snapshot the export draws, and its cards' words.
 notes.push(await waterVideo(world,savedText,a));
 return notes.join('; ');
}
/** The water cycle through lib/studio/video-export.ts in this engine: every SVG snapshot a frame is drawn from (as the
 *  exporter hands it to the browser) is checked with D12's rules in the page, and the words the canvas paints (title
 *  and end cards, header) are returned. */
async function waterVideo(world,text,a){
 const ctx=await context(world),p=await ctx.newPage();last=p;const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(`${world.origin}/__check-shapes/harness`);await p.waitForFunction(()=>!!globalThis.__harness,null,{timeout:60000});
 const got=await p.evaluate(async({text,encodes})=>{
  const {exportVideo,parseProject,softwareCaptions,softwareIcons}=globalThis.__harness,q=parseProject(text),pending=[],words=[];
  const make=URL.createObjectURL,fill=CanvasRenderingContext2D.prototype.fillText;
  URL.createObjectURL=function(b){if(b instanceof Blob&&b.type==='image/svg+xml')pending.push(b.text());return make.call(URL,b);};
  CanvasRenderingContext2D.prototype.fillText=function(t,...rest){words.push(String(t));return fill.call(this,t,...rest);};
  const format=typeof VideoEncoder!=='undefined'&&encodes?'mp4':'gif';let r;
  try{r=await exportVideo(q,{format,preset:'16:9',height:480,fps:12,sound:false});}finally{URL.createObjectURL=make;CanvasRenderingContext2D.prototype.fillText=fill;}
  const snaps=await Promise.all(pending),found=new Set(),icons=new Set();let drawn=0;
  for(const s of snaps){for(const f of softwareCaptions(s,q.architecture))found.add(f);for(const i of softwareIcons(s))found.add(`icon ${i}`);const ids=[...s.matchAll(/data-icon="([^"]+)"/g)].map(m=>m[1]);if(ids.length)drawn++;ids.forEach(i=>icons.add(i));}
  return {format,frames:r.frames,realtime:!!r.realtime,snapshots:snaps.length,drawn,found:[...found],icons:[...icons].sort(),words:[...new Set(words)]};
 },{text,encodes:ENCODES});
 assert.deepEqual(errors,[]);await ctx.close();
 assert(got.snapshots>10&&got.drawn===got.snapshots,`${got.snapshots} snapshots, ${got.drawn} of them drawing the components`);
 assert.deepEqual(got.found,[],'MP4 frame snapshots: no software-family icon or software caption');
 assert.deepEqual(got.icons,[...new Set(a.nodes.map(n=>n.icon))].sort(),'the snapshots draw the resolver\'s icons');
 const general=surfaceCopy('general');assert(got.words.includes(general.videoKicker)&&got.words.includes(general.videoEndLine),`the cards say ${general.videoKicker} / ${general.videoEndLine}`);
 for(const t of got.words)assert(!ARCHITECTURE.test(t)&&!ROLE_LABELS.includes(t.toUpperCase())&&!SOFTWARE_LABELS.has(t.toUpperCase()),`the video paints ${JSON.stringify(t)}`);
 return `${got.format.toUpperCase()} ${got.frames} frames: ${got.snapshots} snapshots, none with a software icon or caption; cards "${general.videoKicker}" / "${general.videoEndLine}"${ENCODES?'':`; a GIF, not an MP4: ${NO_ENCODER}`}`;
}

/** The SVG and PNG of two saved projects, as sha256, from an admin on Latte. */
async function exit5(world,who,explain){
 const ctx=await context(world);await ctx.addCookies([{name:'aa-wallet-local',value:who.token,domain:'127.0.0.1',path:'/',httpOnly:true,sameSite:'Strict'}]);const {p,errors,me}=await studio(world,ctx);const out={};
 if(explain)assert.equal(me.explain,true,'/api/me admits the admin');else assert(!('explain' in me),'/api/me has no explain key');
 for(const name of ['prometheus','v3-03-researcher-water']){
  const text=example(name),q=parseProject(text);await open(p,`${name}.archie.json`,text,q.architecture.nodes.length);
  const svg=(await download(p,'download',/Vector · SVG/)).toString('utf8');assert.equal(svg,renderSvg(q.architecture,{...studioOptions(q),interactive:false,badge:svg.includes('data-badge="archie-anie"')}),`${name}: the SVG is Node's`);
  out[`${name}.svg`]=sha(svg);out[`${name}.png`]=sha(await download(p,'download',/Image · PNG/));
 }
 assert.deepEqual(errors,[]);await ctx.close();return out;
}

/** MP4 and GIF of cs-civic through lib/studio/video-export.ts on pages from the Worker's origin.
 *  The first export in a renderer that has drawn nothing must equal every later one. So the MP4 runs cold COLD times,
 *  each the first export in a new browser context (a fresh renderer), and twice warm: a second export in the first
 *  page, and an export after two GIFs in another (a GIF draws its palette frames first, late frames before early
 *  ones). A version 1 project, v3-03-researcher-water, runs cold in one more fresh page and then again in that page.
 *  The FNV-1a hashes of every pre-encode frame (exportVideo's frameProbe) must be identical across each project's
 *  exports; any difference fails. Until video-export laid its text out with text-rendering geometricPrecision, a
 *  page's first export differed from later ones (cs-civic: frames 44-45 of 325; v3-03-researcher-water: 46 frames
 *  from frame 36, and a caption plate's width by one unit): Chromium laid text out at the camera-scaled size, and how
 *  it drew and measured text at such a size depended on the nearby sizes the page had drawn text at before. Which
 *  layer keeps that state is not identified.
 *  A pixel probe finds the gavel drawn: where cs-civic's frames differ from the same project with the court on its
 *  library icon, that region holds pixels other than the frame's background (its most common colour). */
async function video(world){
 const plain={...CIVIC,architecture:{...CIVIC.architecture,nodes:CIVIC.architecture.nodes.map(n=>n.id==='court'?Object.fromEntries(Object.entries(n).filter(([k])=>k!=='shape')):n)}};delete plain.architecture.shapes;
 const PLAIN=JSON.stringify(plain);assert.equal(parseProject(PLAIN).architecture.nodes.find(n=>n.id==='court').shape,undefined,'the plain copy draws the court with its library icon');
 const errors=[],pages=[];
 // Page 0: the first MP4 cold, a second one, the plain copy (for the probe) and the card words. Page 1: two GIFs, the
 // first one cold, then an MP4. Pages 2..COLD: the first MP4 cold.
 // Page COLD+1: the version 1 project's first MP4 cold, then a second one.
 const WATER=example('v3-03-researcher-water');
 for(let k=0;k<=COLD+1;k++){
  const ctx=await context(world),p=await ctx.newPage();last=p;p.on('pageerror',e=>errors.push(e.message));
  await p.goto(`${world.origin}/__check-shapes/harness`);await p.waitForFunction(()=>!!globalThis.__harness,null,{timeout:60000});
  pages.push(await p.evaluate(async({k,v1page,civic,plain,lesson,water,encodes,noEncoder})=>{
   const {exportVideo,parseProject}=globalThis.__harness,hex=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',await b.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('');
   const C=parseProject(civic),SAMPLE=12;
   const mp4=async(q,keep)=>{const hashes=[],frames=new Map();const r=await exportVideo(q,{format:'mp4',preset:'16:9',height:480,fps:12,sound:false,frameProbe:(i,h)=>{hashes[i]=h;},onFrame:keep?((i,ctx)=>{if(i%SAMPLE===0)frames.set(i,ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height).data.slice());}):undefined});
    return {hashes,frames,realtime:r.realtime,codec:r.codec,count:r.frames,width:r.width,height:r.height};};
   const gif=async q=>hex((await exportVideo(q,{format:'gif',preset:'16:9'})).blob);
   // The words the title and end cards paint, for a general subject and for an existing (version 1) project.
   const words=async q=>{const seen=[],fill=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...rest){seen.push(String(t));return fill.call(this,t,...rest);};
    try{await exportVideo(q,{format:'gif',preset:'16:9',height:270,fps:4});}finally{CanvasRenderingContext2D.prototype.fillText=fill;}return seen;};
   const run=(what,m)=>({what,realtime:m.realtime,codec:m.codec,count:m.count,size:`${m.width}x${m.height}`,hashes:m.hashes,complete:m.hashes.filter(h=>h!==undefined).length});
   const webcodecs=typeof VideoEncoder!=='undefined'&&encodes;
   if(k===1){const gifs=[await gif(C),await gif(C)];return {gifs,mp4:webcodecs?[run('an MP4 after two GIFs in fresh page 2',await mp4(C,false))]:[]};}
   if(k===v1page){if(!webcodecs)return {mp4:[],v1:[]};const V=parseProject(water),cold=await mp4(V,false),warm=await mp4(V,false);
    return {mp4:[],v1:[run(`the first MP4 of v3-03-researcher-water (version 1) in fresh page ${k+1}`,cold),run('a second one in that page',warm)]};}
   if(!webcodecs)return {mp4:[],why:typeof VideoEncoder==='undefined'?'no VideoEncoder (WebCodecs) in this browser':noEncoder,...(k===0?{words:{general:await words(C),today:await words(parseProject(lesson))}}:{})};
   const first=await mp4(C,k===0);
   if(k>0)return {mp4:[run(`the first MP4 in fresh page ${k+1}`,first)]};
   const again=await mp4(C,false),P=await mp4(parseProject(plain),true);
   let probe=null;
   if(!first.realtime){
    for(const [i,fa] of first.frames){const fb=P.frames.get(i);if(!fb||first.hashes[i]===P.hashes[i])continue;
     const W=first.width,count=new Map();let x0=W,y0=first.height,x1=-1,y1=-1,diff=0;
     for(let j=0;j<fa.length;j+=4){const c=(fa[j]<<16)|(fa[j+1]<<8)|fa[j+2];count.set(c,(count.get(c)||0)+1);if(fa[j]!==fb[j]||fa[j+1]!==fb[j+1]||fa[j+2]!==fb[j+2]){diff++;const px=(j/4)%W,py=Math.floor(j/4/W);x0=Math.min(x0,px);y0=Math.min(y0,py);x1=Math.max(x1,px);y1=Math.max(y1,py);}}
     const bg=[...count].sort((u,v)=>v[1]-u[1])[0][0];let ink=0;
     for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const j=(y*W+x)*4;if(((fa[j]<<16)|(fa[j+1]<<8)|fa[j+2])!==bg)ink++;}
     if(!probe||diff>probe.diff)probe={frame:i,diff,box:[x0,y0,x1,y1],ink,background:'#'+bg.toString(16).padStart(6,'0')};}
   }
   return {mp4:[run('the first MP4 in fresh page 1',first),run('a second MP4 in that page',again)],differs:first.hashes.filter((h,i)=>h!==P.hashes[i]).length,probe,
    words:{general:await words(C),today:await words(parseProject(lesson))}};
  },{k,v1page:COLD+1,civic:CIVIC_TEXT,plain:PLAIN,lesson:LESSON_TEXT,water:WATER,encodes:ENCODES,noEncoder:NO_ENCODER}));
  await ctx.close();
 }
 assert.deepEqual(errors,[]);
 const notes=[],[main,gifPage]=pages,runs=pages.flatMap(x=>x.mp4),mp4=runs.length&&!runs.some(r=>r.realtime);
 // Every way the output depends on what the page drew before, reported together.
 const drift=[];
 if(gifPage.gifs[0]!==gifPage.gifs[1])drift.push(`the first GIF in a fresh page (sha256 ${gifPage.gifs[0].slice(0,12)}) differs from the second (${gifPage.gifs[1].slice(0,12)})`);
 const v1=pages[COLD+1].v1;
 if(mp4)for(const group of [runs,v1]){const [ref]=group;
  for(const r of group){assert.equal(r.count,ref.count,`${r.what}: ${r.count} frames, not ${ref.count}`);assert.equal(r.complete,r.count,`${r.what}: every frame was probed`);}
  for(const r of group.slice(1)){const frames=r.hashes.map((h,i)=>h===ref.hashes[i]?-1:i).filter(i=>i>=0);
   if(frames.length)drift.push(`${r.what}: frames ${frames.slice(0,12).join(', ')}${frames.length>12?', …':''} of ${ref.count} differ from ${ref.what}`);}}
 assert(!drift.length,`the frames must not depend on what the page drew before: ${drift.join('; ')}`);
 notes.push(`GIF ×2 (a fresh page's first two) sha256 ${gifPage.gifs[0].slice(0,12)}`);
 if(!runs.length)na('MP4 frame hashes',main.why);
 else if(!mp4)na('MP4 frame hashes','this browser records MP4 in real time (MediaRecorder), with no frame order to hash');
 else{
  const [ref]=runs;
  assert(main.differs>0&&main.probe,'the cs_ node changes frames: it is drawn');assert(main.probe.ink>200,`the cs_ node is drawn with non-background pixels (${main.probe.ink})`);
  notes.push(`MP4 ${ref.codec} ${ref.size}: ${ref.count} frames, identical FNV-1a across ${runs.length} exports (the first export in ${COLD} fresh pages, a second one, and one after two GIFs)`);
  notes.push(`version 1 MP4 (v3-03-researcher-water) ${v1[0].size}: ${v1[0].count} frames, identical FNV-1a in the first export in a fresh page and a second one`);
  notes.push(`${main.differs} frames differ from the court on its library icon; pixel probe at frame ${main.probe.frame}: box ${main.probe.box.join(',')}, ${main.probe.ink} non-background pixels (background ${main.probe.background})`);
 }
 const general=surfaceCopy('general'),today=surfaceCopy();
 assert(main.words.general.includes(general.videoKicker)&&main.words.general.includes(general.videoEndLine),`a general subject's cards: ${general.videoKicker} / ${general.videoEndLine}`);
 assert(!main.words.general.some(t=>/architecture/i.test(t)),'and no "architecture" anywhere in the frame text');
 assert(main.words.today.includes(today.videoKicker)&&main.words.today.includes(today.videoEndLine),'a version 1 project keeps today\'s card words');
 notes.push(`card words "${general.videoKicker}" / "${general.videoEndLine}" (cs-civic, general), "${today.videoKicker}" / "${today.videoEndLine}" (the lesson, version 1)`);
 return notes.join('; ');
}

writeFileSync(`${OUT}/browser.json`,JSON.stringify({engine:ENGINE,version:VERSION,results},null,1));
const failed=results.filter(r=>r.result==='fail');
console.log(`${failed.length?'FAIL':'PASS'}: check-shapes-browser on ${ENGINE}: ${results.filter(r=>r.result==='pass').length} pass, ${failed.length} fail, ${results.filter(r=>r.result==='not applicable').length} not applicable.`);
process.exit(failed.length?1:0);
