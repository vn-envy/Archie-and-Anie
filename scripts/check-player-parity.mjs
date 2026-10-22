import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {build} from 'esbuild';
import * as acorn from 'acorn';
import {goldenInputs} from './check-render-golden.ts';
import {parseProject} from '../lib/studio/project.ts';
import {presentationSvg} from '../lib/studio/presentation.ts';
import {playerConfig,playerCss} from '../lib/studio/story-player.ts';
import {storySchedule} from '../lib/studio/story-schedule.ts';

/** Player parity (docs/strategy/p3-explain-anything-plan.md, WS-D step 1, D10, D30, D35; Anatomy lesson 7).
 *  A differential test: the base story player, the text check-player-parity was pinned with
 *  (scripts/fixtures/render-golden/player-parity-<pin>.txt, sha256 in scripts/fixtures/p3-pins.json), against the head
 *  player, the esbuild bundle of lib/studio/story-player.ts, mounted side by side on identical hosts in one page.
 *  - Inputs: the 24 golden inputs (check-render-golden.ts goldenInputs), each in compose, story and flow mode, with the
 *    same playerConfig(p, mode), on the svg the page and embed draw (presentationSvg). Math.random is replaced by the
 *    same seeded generator before each mount, so the lens ids match. A second context repeats story mode under
 *    prefers-reduced-motion.
 *  - Live phase: mount, a few frames of play (both players get the same frame timestamps), go, step, seek, a hover on
 *    a component and its end, flow mode, restart, pause and play.
 *  - Scripted phase: renderAt(t) at each step's start, reveal+0.1, start+0.8, start+1.2, read-0.1, read+0.2, read+0.6
 *    and end, then the total, from the head's storySchedule.
 *  - At every check: the serialised svg, the caption text, the onCue and onUpdate logs, renderAt's answer, and the
 *    host's DOM outside the svg with exactly D35's closed list stripped (the live region's text, the host's tabindex
 *    and inline focus outline; the key listener is not in the DOM; aria-hidden on the page's #status is outside every
 *    host here). Any other difference fails.
 *  - Per-step timing (lesson 7): for every input, and every narrated fixture (whose steps the base player cannot play,
 *    so they are head-only), bisecting the head's renderAt(t).step finds each step's start, which must equal
 *    storySchedule's within 1 ms; the head's renderAt(0).duration must equal storySchedule's total within 1e-6 s.
 *  - Planted: a head with reveal and read's .55 perturbed to .56 must fail both parity and the per-step timing; a head
 *    with only the reveal field perturbed (used by go and step) must fail parity.
 *  - The built Worker's player (minified, what shares actually run, share-page.ts): --built <file> holds its text (WS-E's
 *    check-startup --player-out), or --dist <dir> takes it from the built chunks under <dir>/server. Each distinct copy
 *    is compared with the base the same way, so a free variable renamed only by the Worker's minifier throws here.
 *    Without either flag that pass is reported not run.
 *  ENGINE=chromium (default) | webkit | firefox. Chromium uses CHROME (default /opt/pw-browsers/chromium-1194); the
 *  others launch from PLAYWRIGHT_BROWSERS_PATH.
 *    PW_ROOT=<dir holding node_modules/playwright-core> node --import tsx scripts/check-player-parity.mjs \
 *      [--built <file> | --dist dist] [--out <dir>] [--only <input name substring>] */
const arg=(name,fallback)=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:fallback;
const ENGINE=(process.env.ENGINE||'chromium').toLowerCase();
if(!['chromium','webkit','firefox'].includes(ENGINE))throw new Error(`ENGINE must be chromium, webkit or firefox, not ${ENGINE}`);
const OUT=arg('--out','.wrangler/check-player-parity'),ONLY=arg('--only',''),BUILT=arg('--built',''),DIST=arg('--dist','');
mkdirSync(OUT,{recursive:true});
const require=createRequire(path.join(process.env.PW_ROOT||process.cwd(),'package.json'));
const pw=require('playwright-core');
const sha256=s=>createHash('sha256').update(s,'utf8').digest('hex');

// The base: the pinned player text (D30: the only player pin a "Re-base P3 pins" commit moves).
const pins=JSON.parse(readFileSync('scripts/fixtures/p3-pins.json','utf8'));
const BASE_FILE=`scripts/fixtures/render-golden/player-parity-${pins.pin}.txt`,BASE=readFileSync(BASE_FILE,'utf8');
assert.equal(sha256(BASE),pins.playerParity,`${BASE_FILE} is the pinned parity base`);

// The head: lib/studio/story-player.ts bundled for this engine. mountStory imports nothing (it is inlined by toString),
// so the module's own imports, which only playerConfig uses, are stubbed rather than bundled with all their art.
const stub={name:'stub-player-deps',setup(b){
 b.onResolve({filter:/.*/},a=>a.importer.endsWith(path.join('lib','studio','story-player.ts'))?{path:a.path,namespace:'stub'}:undefined);
 b.onLoad({filter:/.*/,namespace:'stub'},()=>({contents:'module.exports={}',loader:'js'}));}};
const HEAD_BUNDLE=(await build({entryPoints:['lib/studio/story-player.ts'],bundle:true,format:'iife',globalName:'__headModule',platform:'browser',target:'es2022',write:false,logLevel:'silent',plugins:[stub]})).outputFiles[0].text;

/** The built player's text: --built <file>, or every distinct mountStory in the chunks under <dist>/server. */
function builtPlayers(){
 if(BUILT)return [readFileSync(BUILT,'utf8')];
 if(!DIST)return [];
 const walk=d=>readdirSync(d).flatMap(n=>{const f=path.join(d,n);return statSync(f).isDirectory()?walk(f):/\.m?js$/.test(n)?[f]:[];});
 const found=new Set();
 for(const f of walk(path.join(DIST,'server'))){
  const src=readFileSync(f,'utf8');if(!src.includes('journey-packet')||!src.includes('prefers-reduced-motion: reduce'))continue;
  const ast=acorn.parse(src,{ecmaVersion:'latest',sourceType:'module',allowHashBang:true});
  // The innermost function whose text holds both markers is mountStory.
  let best=null;const visit=n=>{if(!n||typeof n.type!=='string')return;
   if(/Function/.test(n.type)){const t=src.slice(n.start,n.end);if(t.includes('journey-packet')&&t.includes('prefers-reduced-motion: reduce')&&(!best||n.end-n.start<best.end-best.start))best=n;}
   for(const k in n){const v=n[k];if(Array.isArray(v))v.forEach(visit);else if(v&&typeof v.type==='string')visit(v);}};
  visit(ast);if(best)found.add(src.slice(best.start,best.end));
 }
 assert(found.size,`no built mountStory found under ${DIST}/server`);
 return [...found];
}

// The inputs: the 24 golden projects; the narrated fixtures for the head-only timing pass.
const inputs=goldenInputs().filter(i=>!ONLY||i.name.includes(ONLY));
const NARRATED=[['narrated-stepdwell.v2.archie.json','scripts/fixtures/projects/narrated-stepdwell.v2.archie.json'],
 ...(existsSync('scripts/fixtures/captions')?readdirSync('scripts/fixtures/captions').filter(n=>n.endsWith('.archie.json')).sort().map(n=>[n,`scripts/fixtures/captions/${n}`]):[])]
 .filter(([n])=>!ONLY||n.includes(ONLY)).map(([name,f])=>({name,p:parseProject(readFileSync(f,'utf8'))}));
const MODES=['compose','story','flow'];
/** The renderAt times of 3.7's checklist for one config, in story order, then the total and past it. */
function times(config){
 const {steps,total}=storySchedule(config),out=[];
 for(const s of steps)out.push(s.start,s.reveal+.1,s.start+.8,s.start+1.2,s.read-.1,s.read+.2,s.read+.6,s.end);
 out.push(total,total+1);
 return out.map(t=>Math.max(0,Math.round(t*1e6)/1e6));
}

/** Runs in the page: mounts two players side by side and compares them at every step of the script. */
const HARNESS=String.raw`
(()=>{
 const seed=()=>{let a=0x2545f491;Math.random=()=>{a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};};
 const frames=n=>new Promise(r=>{const go=k=>k?requestAnimationFrame(()=>go(k-1)):r();go(n);});
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const serializer=new XMLSerializer();
 /** The host's DOM outside its svg, with D35's closed list stripped: the live region's text, and the host's tabindex
  *  and inline focus outline. */
 function outside(host){
  const svg=host.querySelector(':scope>svg'),t=document.createElement('div');t.style.cssText=host.getAttribute('style')||'';
  ['outline','outline-color','outline-style','outline-width','outline-offset'].forEach(k=>t.style.removeProperty(k));
  const attrs=[...host.attributes].filter(a=>a.name!=='tabindex'&&a.name!=='style').map(a=>a.name+'='+a.value).concat('style='+t.style.cssText).join(' ');
  const kids=[...host.childNodes].map(n=>n===svg?'<svg/>':n.nodeType!==1?n.textContent:n.classList.contains('journey-live')?n.cloneNode(false).outerHTML:n.outerHTML).join('');
  return attrs+'|'+kids;
 }
 function snapshot(s){
  const svg=s.host.querySelector(':scope>svg');
  return {svg:svg?serializer.serializeToString(svg):'',caption:svg?[...svg.querySelectorAll('.journey-caption text')].map(t=>t.textContent).join('|'):'',
   host:outside(s.host),cues:JSON.stringify(s.cues),updates:JSON.stringify(s.ups)};
 }
 function differ(a,b){
  for(const k of Object.keys(a)){if(a[k]===b[k])continue;const x=a[k],y=b[k];let i=0;while(i<x.length&&x[i]===y[i])i++;
   return {part:k,at:i,base:x.slice(Math.max(0,i-120),i+160),head:y.slice(Math.max(0,i-120),i+160)};}
  return null;
 }
 function mount(which,svg,config,room){
  const host=document.createElement('div');host.className='parity-host';host.innerHTML=svg;room.appendChild(host);
  const s={host,cues:[],ups:[]};seed();
  s.p=window.__players[which](host,JSON.parse(JSON.stringify(config)),u=>s.ups.push([u.time,u.duration,u.mode,u.playing,u.step]),(c,at,n)=>s.cues.push([c,at,n]));
  return s;
 }
 window.__parity=async({svg,config,a,b,times,live})=>{
  const room=document.getElementById('room'),A=mount(a,svg,config,room),B=mount(b,svg,config,room);let checks=0,failure=null;
  const check=(label,extraA,extraB)=>{if(failure)return;checks++;const sa=snapshot(A),sb=snapshot(B);if(extraA!==undefined){sa.answer=JSON.stringify(extraA);sb.answer=JSON.stringify(extraB);}
   const d=differ(sa,sb);if(d)failure={label,...d};};
  try{
   if(!A.p||!B.p){if(!!A.p!==!!B.p)failure={label:'mount',part:'player',base:String(!!A.p),head:String(!!B.p)};return {checks,failure};}
   check('mount');
   if(live){
    await frames(2);check('first frames');await frames(6);check('playing');
    A.p.go(1);B.p.go(1);check('go 1');await frames(3);check('after go');
    A.p.step(1);B.p.step(1);check('step +1');A.p.step(-1);B.p.step(-1);check('step -1');
    A.p.seek(live.seek);B.p.seek(live.seek);check('seek');await frames(3);check('after seek');
    const node=s=>s.host.querySelectorAll('[data-node]')[1]||s.host.querySelector('[data-node]');
    const na=node(A),nb=node(B);
    if(na&&nb){na.dispatchEvent(new PointerEvent('pointerenter',{pointerType:'mouse'}));nb.dispatchEvent(new PointerEvent('pointerenter',{pointerType:'mouse'}));check('hover');
     na.dispatchEvent(new PointerEvent('pointerleave',{pointerType:'mouse'}));nb.dispatchEvent(new PointerEvent('pointerleave',{pointerType:'mouse'}));await wait(260);check('hover ends');}
    A.p.setMode('flow');B.p.setMode('flow');check('flow mode');await frames(4);check('flow frames');
    A.p.restart();B.p.restart();check('restart');await frames(3);check('after restart');
    A.p.play(false);B.p.play(false);check('pause');A.p.play(true);B.p.play(true);await frames(3);check('play');
    A.p.setMode(config.mode);B.p.setMode(config.mode);check('back to '+config.mode);
   }
   let prev=-1;
   for(const t of times){const dt=prev<0?0:Math.min(.06,Math.max(0,t-prev));prev=t;const ra=A.p.renderAt(t,dt),rb=B.p.renderAt(t,dt);check('renderAt '+t.toFixed(3),ra,rb);if(failure)break;}
   A.p.dispose();B.p.dispose();check('dispose');
  }catch(e){failure=failure||{label:'threw',part:'error',base:'',head:String(e&&e.stack||e).slice(0,600)};}
  finally{A.host.remove();B.host.remove();}
  return {checks,failure};
 };
 /** Each step's start in player \`which\`, found by bisecting renderAt(t).step. */
 window.__starts=({svg,config,which,n,total})=>{
  const room=document.getElementById('room'),S=mount(which,svg,config,room);
  try{
   if(!S.p)return {error:'no player'};
   const at=t=>S.p.renderAt(t).step,starts=[0],first=S.p.renderAt(0);
   if(first.step!==0&&n)return {error:'step at 0 is '+first.step,duration:first.duration};
   for(let i=1;i<n;i++){let lo=starts[i-1],hi=total;if(at(hi)<i)return {error:'step '+i+' never starts',starts,duration:first.duration};
    for(let k=0;k<60&&hi-lo>1e-6;k++){const mid=(lo+hi)/2;if(at(mid)>=i)hi=mid;else lo=mid;}starts.push(hi);}
   return {starts,duration:first.duration,last:S.p.renderAt(total)};
  }finally{S.p?.dispose();S.host.remove();}
 };
})();`;

const results=[];
const record=(name,result,evidence='')=>{results.push({name,result,evidence});console.log(`${result==='pass'?'pass ':result==='fail'?'FAIL ':'n/a  '} ${ENGINE} | ${name}${evidence?`: ${evidence}`:''}`);};

const browser=await pw[ENGINE].launch(ENGINE==='chromium'?{executablePath:process.env.CHROME||'/opt/pw-browsers/chromium-1194/chrome-linux/chrome',args:['--no-proxy-server']}:{});
const VERSION=browser.version();console.log(`engine ${ENGINE} ${VERSION}`);
const PAGE=`<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#f8f9fc;font:14px system-ui}#room{display:flex;gap:8px;padding:8px}.parity-host{position:relative;flex:none;width:880px;height:540px;overflow:hidden}.parity-host>svg{width:100%;height:100%;display:block}${playerCss}</style></head><body><div id="room"></div></body></html>`;
async function page(reducedMotion){
 const ctx=await browser.newContext({viewport:{width:1800,height:600},deviceScaleFactor:1,reducedMotion});
 await ctx.route(()=>true,r=>r.abort());
 const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.setContent(PAGE);
 await p.addScriptTag({content:HEAD_BUNDLE});
 // The pinned text is mountStory.toString() as Node ran it under tsx, whose keep-names transform wraps inner functions
 // in __name(fn,"name"): esbuild's own helper, which only sets fn.name. The page defines it as esbuild does.
 await p.addScriptTag({content:`var __name=(target,value)=>Object.defineProperty(target,'name',{value,configurable:true});window.__players={base:(${BASE}),head:__headModule.mountStory};${HARNESS}`});
 return {p,ctx,errors};
}
/** Adds a player variant made from the head's own text (planted perturbations) or the built text. */
async function addPlayer(p,name,text){await p.evaluate(([n,t])=>{window.__players[n]=(0,eval)('('+t+')');},[name,text]);}

const cases=inputs.flatMap(({name,p})=>{const svg=presentationSvg(p);return MODES.map(mode=>{const config=playerConfig(p,mode);return {name:`${name} ${mode}`,input:name,svg,config,times:times(config),live:{seek:Math.round(storySchedule(config).total*.37*1000)/1000}};});});
async function parityPass(label,{p,errors},a,b,list){
 let checks=0;const failed=[];const t0=Date.now();
 for(const c of list){const r=await p.evaluate(x=>window.__parity(x),{svg:c.svg,config:c.config,a,b,times:c.times,live:c.live});checks+=r.checks;if(r.failure)failed.push({case:c.name,...r.failure});}
 if(errors.length)failed.push({case:'page',label:'page errors',part:'error',base:'',head:errors.join(' | ').slice(0,600)});
 return {label,checks,failed,cases:list.length,seconds:(Date.now()-t0)/1000};
}
const say=f=>f?`${f.case}: ${f.label}, ${f.part} at ${f.at??0}\n    base …${f.base}…\n    head …${f.head}…`:'';

// Pass 1: base against head, every input in every mode; then story mode under reduced motion.
const live=await page('no-preference');
const p1=await parityPass('head',live,'base','head',cases);
if(p1.failed.length)record(`parity base vs head: ${p1.cases} cases`,'fail',`${p1.failed.length} differ\n  ${p1.failed.slice(0,4).map(say).join('\n  ')}`);
else record(`parity base vs head: ${inputs.length} inputs × ${MODES.length} modes`,'pass',`${p1.checks} checks identical (svg, caption text, cues, updates, renderAt, host DOM less D35's list) in ${p1.seconds.toFixed(1)} s`);
const reduce=await page('reduce');
const p1r=await parityPass('head, reduced motion',reduce,'base','head',cases.filter(c=>c.name.endsWith(' story')));
if(p1r.failed.length)record('parity base vs head under reduced motion','fail',`${p1r.failed.length} differ\n  ${p1r.failed.slice(0,4).map(say).join('\n  ')}`);
else record(`parity base vs head under reduced motion: ${p1r.cases} inputs, story mode`,'pass',`${p1r.checks} checks identical in ${p1r.seconds.toFixed(1)} s`);
await reduce.ctx.close();

// Per-step timing: the head's own step starts against storySchedule, for every input and every narrated fixture.
async function startsOf(pg,which,c){
 const s=storySchedule(c.config);
 const r=await pg.evaluate(x=>window.__starts(x),{svg:c.svg,config:c.config,which,n:s.steps.length,total:s.total});
 if(r.error)return {bad:[`${c.name}: ${r.error}`],n:0};
 const bad=[];if(Math.abs(r.duration-s.total)>1e-6)bad.push(`${c.name}: renderAt(0).duration ${r.duration} against storySchedule's ${s.total}`);
 r.starts.forEach((t,i)=>{if(Math.abs(t-s.steps[i].start)>1e-3)bad.push(`${c.name}: step ${i} starts at ${t.toFixed(4)} s, storySchedule says ${s.steps[i].start.toFixed(4)} s`);});
 if(s.steps.length&&(r.last.step!==s.steps.length-1||!r.last.complete))bad.push(`${c.name}: at the total the player is on step ${r.last.step}, complete ${r.last.complete}`);
 return {bad,n:r.starts.length};
}
const narratedCases=NARRATED.map(({name,p})=>({name:`${name} story`,svg:presentationSvg(p),config:playerConfig(p,'story')}));
{
 const story=[...cases.filter(c=>c.name.endsWith(' story')),...narratedCases];let n=0;const bad=[];
 for(const c of story){const r=await startsOf(live.p,'head',c);n+=r.n;bad.push(...r.bad);}
 const stepped=narratedCases.filter(c=>c.config.steps).length;
 if(bad.length)record('per-step timing: head against storySchedule','fail',bad.slice(0,6).join('; '));
 else record(`per-step timing: ${story.length} stories (${narratedCases.length} narrated fixtures, ${stepped} with steps)`,'pass',`${n} step starts found by bisecting renderAt(t).step, each within 1 ms of storySchedule; every duration within 1e-6 s of its total`);
}

// Planted: perturbed heads must fail.
{
 const head=await live.p.evaluate(()=>window.__players.head.toString());
 // The reveal's .55 is one constant written three times in the timings (reveal, read and end): moved in all three, every
 // later step starts 10 ms late; moved in the reveal alone, only go and step (which land on reveal + .1) see it.
 const line=head.match(/const timings\s*=.*\n?.*?end:[^}]*\}/)?.[0]??'';
 const both=head.replace(line,line.replace(/\b0?\.55\b/g,'.56')),reveal=head.replace(/(reveal:\s*total\s*\+\s*)0?\.55/,'$1.56');
 assert.equal((line.match(/\b0?\.55\b/g)||[]).length,3,'the timings hold the reveal three times');
 assert.notEqual(both,head,'the planted perturbation found its constants');assert.notEqual(reveal,head);assert.notEqual(both,reveal);
 await addPlayer(live.p,'plantedBoth',both);await addPlayer(live.p,'plantedReveal',reveal);
 const pick=cases.filter(c=>c.name.endsWith(' story')&&storySchedule(c.config).steps.length>=3).slice(0,2);
 assert(pick.length,'a story with at least 3 steps to plant into');
 const a=await parityPass('planted both',live,'base','plantedBoth',pick),b=await parityPass('planted reveal',live,'base','plantedReveal',pick);
 const timing=await startsOf(live.p,'plantedBoth',pick[0]);
 const caught=a.failed.length===pick.length&&b.failed.length===pick.length&&timing.bad.length>0;
 record('planted: reveal .55 → .56',caught?'pass':'fail',`reveal, read and end perturbed: ${a.failed.length}/${pick.length} cases fail parity (first at ${a.failed[0]?.label}), per-step timing ${timing.bad.length?'fails':'PASSES'}; reveal only (go, step): ${b.failed.length}/${pick.length} fail (first at ${b.failed[0]?.label})`);
}

// Pass 2: the built Worker's minified player against the base.
{
 const built=builtPlayers();
 if(!built.length)record('parity base vs the built Worker player','not run','pass --built <file> (check-startup --player-out) or --dist <dir> after npm run build');
 for(const [k,text] of built.entries()){
  await addPlayer(live.p,'built'+k,text);
  const r=await parityPass('built',live,'base','built'+k,cases);
  if(r.failed.length)record(`parity base vs built player ${k+1}/${built.length}`,'fail',`${r.failed.length} differ\n  ${r.failed.slice(0,4).map(say).join('\n  ')}`);
  else record(`parity base vs built player ${k+1}/${built.length} (${text.length} chars, sha256 ${sha256(text).slice(0,12)})`,'pass',`${r.checks} checks identical in ${r.seconds.toFixed(1)} s`);
 }
}
await live.ctx.close();await browser.close();
writeFileSync(`${OUT}/parity-${ENGINE}.json`,JSON.stringify({engine:ENGINE,version:VERSION,base:BASE_FILE,results},null,1));
const failed=results.filter(r=>r.result==='fail');
console.log(failed.length?`FAIL: player parity (${ENGINE}): ${failed.length} of ${results.length} checks failed`:`PASS: player parity (${ENGINE}): ${results.filter(r=>r.result==='pass').length} checks passed${results.some(r=>r.result==='not run')?', the built pass not run':''}`);
process.exit(failed.length?1:0);
