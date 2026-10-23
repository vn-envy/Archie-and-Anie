import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {build} from 'esbuild';
import {parseIr} from '../lib/ir/text.ts';
import {compileIr,loadDomainResolver} from '../lib/ir/compile.ts';
import {parseProject,project} from '../lib/studio/project.ts';
import {parseSubs} from '../lib/studio/captions.ts';
import {safeArea} from '../lib/studio/video-layout.ts';

/** Captioned 9:16 exports in a browser (docs/strategy/p3-explain-anything-plan.md WS-D step 10, D11, D12; exit 5).
 *  Each project is exported as the studio exports it (lib/studio/video-export.ts, bundled for this engine): MP4, 9:16 at
 *  1080×1920, 30 fps, with captions and the caption probe. Until WS-F lands the templates (public/templates), the
 *  projects are the vaccine and water-cycle lessons (compiled through resolver 'domain') and the say= fixture.
 *  (a) each step's first and last visible frame (D12: a typed character of the step's own text, the eyebrow excluded),
 *      from the probe, within 1 frame of its SRT cue;
 *  (b) ffmpeg showinfo on the MP4: the frame count, and pts = n/fps within 1 ms;
 *  (c) the caption onset on decoded pixels, for every step of up to 3 projects: the largest change inside the probe's
 *      typed-line rects at the first visible frame, searched from the frame typing begins (the plate is whole then, and
 *      the outline and plate animate before it), within 1 frame of (a)'s (the kit's captionOnsetFrame, qa.mjs:439-449);
 *  (d) the video lasts 60.0 s or less;
 *  (e) every typed-line rect in every sampled frame (each 5th, and each caption onset) inside the 9:16 text-safe box,
 *      and every caption body at least 26 px; planted: a rect moved out of the box is caught;
 *  (f) the SRT and VTT are written, and read back to the export's cues;
 *  (g) D36's flash check, once WS-E lands scripts/lib/flash.ts; (h) the narrated footer readout, with D35's batch.
 *  And the exporter's guards (3.7, 3.8): captions are refused for a GIF, without pop-ups, below 0.6x and on the
 *  real-time path, each before a frame is drawn; planted: a player whose timings drifted (.55 to .56, bundled apart)
 *  disagrees with the schedule, and the captioned export stops at the guard.
 *  Planted for (e) on a real export: the vaccine lesson (whatever --only or the templates select) exported with the
 *  player's clamp to config.safe removed (bundled apart, 10 fps) puts typed lines outside the box, which (e)'s rule
 *  catches; so the clamp, not the layout, keeps them in.
 *  The codec is reported. Without ffmpeg, (b) and (c) are not applicable here and required in the browser matrix; on an
 *  engine without VideoEncoder, the exports are not applicable (D26: the real-time fallback refuses captions).
 *    PW_ROOT=<dir holding node_modules/playwright-core> node --import tsx scripts/check-captions-browser.mjs [--out <dir>] [--keep]
 *      [--only <project name substring>] */
const arg=(name,fallback)=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:fallback;
const ENGINE=(process.env.ENGINE||'chromium').toLowerCase();
const OUT=arg('--out','.wrangler/check-captions-browser'),ONLY=arg('--only',''),KEEP=process.argv.includes('--keep'),FFMPEG=process.env.FFMPEG||'ffmpeg',FPS=30;
mkdirSync(OUT,{recursive:true});
const require=createRequire(path.join(process.env.PW_ROOT||process.cwd(),'package.json'));
const pw=require('playwright-core');
const hasFfmpeg=spawnSync(FFMPEG,['-version']).status===0;

// The projects.
await loadDomainResolver();
const lesson=f=>{const c=compileIr(parseIr(readFileSync(f,'utf8')),{resolver:'domain'});assert.deepEqual(c.warnings,[],`${f} compiles cleanly`);return JSON.stringify(project(c.architecture));};
const TEMPLATES=existsSync('public/templates')?readdirSync('public/templates').filter(n=>n.endsWith('.archie.json')).sort().map(n=>({name:n,text:readFileSync(`public/templates/${n}`,'utf8'),template:true})):[];
const PROJECTS=TEMPLATES.length?TEMPLATES:[
 {name:'vaccine.ir',text:lesson('scripts/fixtures/lesson/vaccine.ir'),template:false},
 {name:'water-cycle.ir',text:lesson('scripts/fixtures/ir/water-cycle.ir'),template:false},
 {name:'narrated-say.v2.archie.json',text:readFileSync('scripts/fixtures/captions/narrated-say.v2.archie.json','utf8'),template:false}].filter(x=>!ONLY||x.name.includes(ONLY));
for(const x of PROJECTS)parseProject(x.text);
const S=safeArea('9:16',1080),BOX={x0:S.x,y0:S.y,x1:S.x+S.w,y1:S.y+S.h},MIN_FONT=26;

const bundle=async(name,plugins=[])=>(await build({stdin:{contents:`import {exportVideo} from './lib/studio/video-export.ts';import {parseProject} from './lib/studio/project.ts';globalThis.${name}={exportVideo,parseProject};`,resolveDir:process.cwd(),loader:'ts'},
 bundle:true,format:'esm',platform:'browser',target:'es2022',write:false,logLevel:'silent',define:{'import.meta.env.SSR':'false'},plugins})).outputFiles[0].text;
const harness=await bundle('__harness');
// The planted drift: mountStory's step timings with .55 read as .56, so the player's length is not the schedule's.
const drift={name:'drift',setup(b){b.onLoad({filter:/lib[\\/]studio[\\/]story-player\.ts$/},a=>{
 const src=readFileSync(a.path,'utf8'),out=src.replace(/^(\s*const timings = .*)$/m,l=>l.replace(/\.55\b/g,'.56'));
 if(out===src)throw new Error('the planted drift found no timing constant');return {contents:out,loader:'ts'};});}};
const drifted=await bundle('__drifted',[drift]);
// The planted unclamped player: place() without its clamps to the safe zone (S19 b), so captions sit where today's do.
const CLAMPS=[/ if \(z\) x = clamp\(x, vx, Math\.max\(vx, vw - w\)\);/,/ if \(z\) y = clamp\(y, vy, Math\.max\(vy, vh - h\)\);/];
const unclamp={name:'unclamp',setup(b){b.onLoad({filter:/lib[\\/]studio[\\/]story-player\.ts$/},a=>{
 let src=readFileSync(a.path,'utf8');for(const re of CLAMPS){if(!re.test(src))throw new Error(`the planted unclamp found no ${re}`);src=src.replace(re,'');}
 return {contents:src,loader:'ts'};});}};
const unclamped=await bundle('__unclamped',[unclamp]);

const results=[];
const record=(name,result,evidence='')=>{results.push({name,result,evidence});console.log(`${result==='pass'?'pass ':result==='fail'?'FAIL ':'n/a  '} ${ENGINE} | ${name}${evidence?`: ${evidence}`:''}`);};
const step=(name,run)=>{try{const e=run();record(name,'pass',e||'');}catch(err){record(name,'fail',String(err instanceof Error?err.message:err).replace(/\s+/g,' ').slice(0,900));}};

const browser=await pw[ENGINE].launch(ENGINE==='chromium'?{executablePath:process.env.CHROME||'/opt/pw-browsers/chromium-1194/chrome-linux/chrome',args:['--no-proxy-server']}:{});
const VERSION=browser.version();console.log(`engine ${ENGINE} ${VERSION}; ffmpeg ${hasFfmpeg?'present':'missing'}`);
// A loopback origin is a secure context, which WebCodecs needs; every request is answered here, nothing listens.
const ORIGIN='http://127.0.0.1:8997';
const ctx=await browser.newContext({viewport:{width:1280,height:800},deviceScaleFactor:1});
let upload=null;
await ctx.route(url=>!url.href.startsWith(ORIGIN),r=>r.abort());
await ctx.route(`${ORIGIN}/**`,async r=>{
 const u=new URL(r.request().url());
 if(u.pathname==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><title>captions</title><body><script type="module" src="/harness.js"></script><script type="module" src="/drifted.js"></script><script type="module" src="/unclamped.js"></script>'});
 if(u.pathname==='/harness.js')return r.fulfill({contentType:'text/javascript',body:harness});
 if(u.pathname==='/drifted.js')return r.fulfill({contentType:'text/javascript',body:drifted});
 if(u.pathname==='/unclamped.js')return r.fulfill({contentType:'text/javascript',body:unclamped});
 if(u.pathname==='/upload'){upload=r.request().postDataBuffer();return r.fulfill({status:204,body:''});}
 const f=path.join('public',decodeURIComponent(u.pathname));
 if(u.pathname.startsWith('/brand/')&&existsSync(f))return r.fulfill({contentType:'image/svg+xml',body:readFileSync(f)});
 return r.fulfill({status:404,body:''});
});
const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto(ORIGIN+'/');await page.waitForFunction(()=>!!globalThis.__harness&&!!globalThis.__drifted&&!!globalThis.__unclamped,null,{timeout:60000});
const support=await page.evaluate(()=>typeof VideoEncoder!=='undefined');

// The guards, on the first project: each refusal comes before a frame is drawn (the frame probe never runs), and the
// drifted player is stopped by the timeline guard. Without captions the drifted player meets no guard.
if(!support)record('the exporter refuses what captions cannot keep',ENGINE==='chromium'?'fail':'not applicable','no VideoEncoder on this engine');
else{
 const guards=await page.evaluate(async text=>{
  const {exportVideo,parseProject}=globalThis.__harness,p=parseProject(text),out={};
  const tryIt=async(name,proj,o,api=exportVideo)=>{let frames=0;try{await api(proj,{format:'mp4',preset:'9:16',height:360,fps:30,sound:false,captions:true,frameProbe:()=>frames++,...o});out[name]={error:null,frames};}catch(e){out[name]={error:String(e&&e.message||e),frames};}};
  await tryIt('gif',p,{format:'gif'});
  await tryIt('popups off',{...p,presentation:{...p.presentation,popups:false}},{});
  await tryIt('0.5x',{...p,speed:.5},{});
  await tryIt('real time',p,{realtime:true});
  await tryIt('drifted player',p,{},globalThis.__drifted.exportVideo);
  // Set up, then cancelled at its first frame: an AbortError, not the guard.
  const c=new AbortController();await tryIt('drifted, no captions',p,{captions:false,signal:c.signal,onFrame:()=>c.abort()},globalThis.__drifted.exportVideo);
  return out;
 },PROJECTS[0].text);
 step('the exporter refuses what captions cannot keep, before any frame',()=>{
  const want={'gif':/MP4 video only/,'popups off':/pop-ups on/,'0.5x':/speed of 1× or faster/,'real time':/frame by frame/};
  for(const [k,re] of Object.entries(want)){assert(guards[k].error&&re.test(guards[k].error),`${k}: ${guards[k].error}`);assert.equal(guards[k].frames,0,`${k}: no frame drawn`);}
  return Object.keys(want).join(', ');});
 step('planted: a player whose timings drifted stops a captioned export at the guard',()=>{
  assert(/disagree on the story's length/.test(guards['drifted player'].error||''),`drifted: ${guards['drifted player'].error}`);assert.equal(guards['drifted player'].frames,0);
  assert(/cancelled/.test(guards['drifted, no captions'].error||''),`without captions the drifted player is not refused: ${guards['drifted, no captions'].error}`);
  return `refused: "${guards['drifted player'].error}"`;});
}

/** The decoded frames `want` of an MP4 as grey pictures at 1/k size (the kit's framesAt: select on n, no seeking). */
function framesAt(file,width,height,want,k=2){
 const ns=[...new Set(want)].filter(n=>n>=0).sort((a,b)=>a-b),w=Math.round(width/k)&~1,h=Math.round(height/k)&~1;
 const sel=ns.map(n=>`eq(n\\,${n})`).join('+');
 const r=spawnSync(FFMPEG,['-hide_banner','-loglevel','error','-i',file,'-an','-vf',`select='${sel}',scale=${w}:${h},format=gray`,'-vsync','0','-f','rawvideo','-'],{maxBuffer:1<<30});
 if(r.status!==0)throw new Error('ffmpeg frames: '+String(r.stderr).slice(-400));
 const px=w*h,out=new Map();ns.forEach((n,i)=>{if((i+1)*px<=r.stdout.length)out.set(n,r.stdout.subarray(i*px,(i+1)*px));});
 return {frames:out,w,h,k};
}
/** The kit's captionOnsetFrame, searched forward from `from` only: the frame with the largest mean change inside `box`. */
function onsetFrame(FR,from,box,span=6){
 const x0=Math.max(0,Math.floor(box.x/FR.k)),y0=Math.max(0,Math.floor(box.y/FR.k)),x1=Math.min(FR.w,Math.ceil((box.x+box.w)/FR.k)),y1=Math.min(FR.h,Math.ceil((box.y+box.h)/FR.k));
 let best=null,bd=0;
 for(let f=Math.max(1,from);f<=from+span;f++){const a=FR.frames.get(f-1),b=FR.frames.get(f);if(!a||!b)continue;let d=0,n=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=y*FR.w+x;d+=Math.abs(b[i]-a[i]);n++;}d/=Math.max(1,n);if(d>bd){bd=d;best=f;}}
 return {frame:best,change:+bd.toFixed(2)};
}
/** (e)'s rule over a probe log: every typed-line rect inside the box and every caption body at least 26 px. */
function safeProblems(probe,frames){
 const bad=[];
 for(const i of frames){const s=probe[i];if(!s||s.step===null)continue;
  for(const r of s.text)if(r.x<BOX.x0-.5||r.y<BOX.y0-.5||r.x+r.w>BOX.x1+.5||r.y+r.h>BOX.y1+.5)bad.push(`frame ${i} step ${s.step}: line at x ${r.x.toFixed(0)}..${(r.x+r.w).toFixed(0)}, y ${r.y.toFixed(0)}..${(r.y+r.h).toFixed(0)}`);
  if(s.fontPx<MIN_FONT-1e-6)bad.push(`frame ${i} step ${s.step}: caption body ${s.fontPx.toFixed(1)} px`);}
 return bad;
}

let onsetProjects=0;
for(const x of PROJECTS){
 const label=x.name;
 if(!support){record(`${label}: captioned 9:16 export`,ENGINE==='chromium'?'fail':'not applicable','no VideoEncoder on this engine (D26: the real-time fallback refuses captions; Chromium must run them)');continue;}
 upload=null;
 const t0=Date.now();
 const r=await page.evaluate(async text=>{
  const {exportVideo,parseProject}=globalThis.__harness,probe=[];
  const res=await exportVideo(parseProject(text),{format:'mp4',preset:'9:16',height:1080,fps:30,sound:false,captions:true,captionProbe:(i,s)=>{probe[i]={step:s.step,fontPx:s.fontPx,text:s.text.map(q=>({x:q.x,y:q.y,w:q.w,h:q.h}))};}});
  await fetch('/upload',{method:'POST',body:res.blob});
  return {frames:res.frames,fps:res.fps,width:res.width,height:res.height,duration:res.duration,codec:res.codec,captions:res.captions,probe};
 },x.text).catch(e=>({error:String(e&&e.message||e)}));
 if(r.error){record(`${label}: captioned 9:16 export`,'fail',r.error);continue;}
 const base=path.join(OUT,label.replace(/[^a-z0-9.-]+/gi,'-'));
 const mp4=base+'.mp4';writeFileSync(mp4,upload);
 record(`${label}: captioned 9:16 export`,'pass',`${r.frames} frames ${r.width}×${r.height} at ${r.fps} fps, ${r.codec}, ${(upload.length/1e6).toFixed(1)} MB in ${((Date.now()-t0)/1000).toFixed(1)} s`);
 // (f) The sidecars, written and read back.
 writeFileSync(base+'.srt',r.captions.srt);writeFileSync(base+'.vtt',r.captions.vtt);
 const cues=parseSubs(readFileSync(base+'.srt','utf8'));
 step(`${label} (f): SRT and VTT written and read back`,()=>{
  assert.equal(cues.length,r.captions.cues.length,'SRT cue count');
  const vtt=parseSubs(readFileSync(base+'.vtt','utf8'));
  r.captions.cues.forEach((c,i)=>{for(const back of [cues[i],vtt[i]]){assert.equal(back.text,c.text,`cue ${i} text`);assert(Math.abs(back.start-c.start)<=5e-4+1e-9&&Math.abs(back.end-c.end)<=5e-4+1e-9,`cue ${i} times`);}});
  return `${cues.length} cues in ${path.basename(base)}.srt and .vtt`;});
 // (a) First and last visible frame of each step against its cue.
 const visible=new Map();r.probe.forEach((s,i)=>{if(s&&s.step!==null){const v=visible.get(s.step)||{first:i,last:i};v.last=i;visible.set(s.step,v);}});
 step(`${label} (a): each step's visible frames within 1 frame of its SRT cue`,()=>{
  let worst=0;const bad=[];
  cues.forEach((c,i)=>{const v=visible.get(i);if(!v){bad.push(`step ${i} never shows`);return;}
   const ds=v.first-Math.ceil(c.start*FPS-1e-6),de=v.last-(Math.ceil(c.end*FPS-1e-6)-1);worst=Math.max(worst,Math.abs(ds),Math.abs(de));
   if(Math.abs(ds)>1||Math.abs(de)>1)bad.push(`step ${i}: frames ${v.first}..${v.last}, cue ${c.start.toFixed(3)}..${c.end.toFixed(3)} s (${ds}, ${de} frames)`);});
  assert.equal(visible.size,cues.length,`${visible.size} steps show a caption, ${cues.length} cues`);
  assert.deepEqual(bad,[]);return `${cues.length} steps, worst ${worst} frame${worst===1?'':'s'}`;});
 // (d) Length.
 step(`${label} (d): 60.0 s or less`,()=>{assert(r.frames/r.fps<=60+1e-9,`${(r.frames/r.fps).toFixed(2)} s`);return `${(r.frames/r.fps).toFixed(2)} s`;});
 // (e) The safe box and the type size, on each 5th frame and every caption onset; then a planted rect outside the box.
 const sampled=[...new Set([...r.probe.map((_,i)=>i).filter(i=>i%5===0),...[...visible.values()].map(v=>v.first)])];
 step(`${label} (e): typed lines inside the 9:16 safe box, bodies at least ${MIN_FONT} px`,()=>{
  const bad=safeProblems(r.probe,sampled);assert.deepEqual(bad.slice(0,5),[]);
  const fonts=r.probe.filter(s=>s&&s.step!==null).map(s=>s.fontPx);
  return `${sampled.length} frames sampled, box x ${BOX.x0}..${BOX.x1}, y ${BOX.y0}..${BOX.y1}; body ${Math.min(...fonts).toFixed(1)} px`;});
 step(`${label} (e) planted: a line moved out of the box is caught`,()=>{
  const f=[...visible.values()][0].first,moved=r.probe.map((s,i)=>i===f?{...s,text:s.text.map((q,k)=>k?q:{...q,x:BOX.x0-60})}:s);
  assert(safeProblems(moved,[f]).length>0,'the planted line passed');return `frame ${f}`;});
 // (b) The decoded file.
 if(!hasFfmpeg){record(`${label} (b): decoded frames and timestamps`,'not applicable','no ffmpeg here; required in the browser matrix');}
 else step(`${label} (b): ffmpeg showinfo, frame count and pts = n/fps`,()=>{
  const s=spawnSync(FFMPEG,['-hide_banner','-i',mp4,'-an','-vf','showinfo','-f','null','-'],{encoding:'utf8',maxBuffer:1<<28});
  const pts=[...s.stderr.matchAll(/\sn:\s*(\d+)\s+pts:\s*\d+\s+pts_time:([\d.]+)/g)].map(m=>[+m[1],+m[2]]);
  assert.equal(pts.length,r.frames,`decoded ${pts.length} frames, exported ${r.frames}`);
  const off=pts.filter(([n,t])=>Math.abs(t-n/r.fps)>1e-3);assert.deepEqual(off.slice(0,3),[],'pts = n/fps within 1 ms');
  return `${pts.length} frames, every pts within 1 ms of n/${r.fps}`;});
 // (c) The onset on decoded pixels, for up to 3 projects.
 if(hasFfmpeg&&onsetProjects<3){onsetProjects++;
  step(`${label} (c): caption onsets on decoded pixels within 1 frame of the probe`,()=>{
   const want=[];cues.forEach((c,i)=>{const from=Math.ceil(c.start*FPS-1e-6);for(let f=from-1;f<=from+7;f++)want.push(f);void i;});
   const FR=framesAt(mp4,r.width,r.height,want);let worst=0;const bad=[],seen=[];
   cues.forEach((c,i)=>{const v=visible.get(i),from=Math.ceil(c.start*FPS-1e-6),s=r.probe[v.first],box=s.text.reduce((u,q)=>u?{x:Math.min(u.x,q.x),y:Math.min(u.y,q.y),w:Math.max(u.x+u.w,q.x+q.w)-Math.min(u.x,q.x),h:Math.max(u.y+u.h,q.y+q.h)-Math.min(u.y,q.y)}:q,null);
    const o=onsetFrame(FR,from,box);const d=o.frame===null?Infinity:o.frame-v.first;worst=Math.max(worst,Math.abs(d));seen.push(`${o.frame}`);
    if(!(Math.abs(d)<=1))bad.push(`step ${i}: onset ${o.frame} (change ${o.change}), probe ${v.first}`);});
   assert.deepEqual(bad,[]);return `${cues.length} onsets, worst ${worst} frame${worst===1?'':'s'}`;});
 }
 // (g) and (h) wait on their owners.
 if(existsSync('scripts/lib/flash.ts'))record(`${label} (g): D36 flash check`,'not run','scripts/lib/flash.ts has landed: wire it in here');
 else record(`${label} (g): D36 flash check`,'not applicable','scripts/lib/flash.ts is WS-E\'s and has not landed');
 record(`${label} (h): narrated 9:16 footer readout`,'not applicable','arrives with D35\'s batch (days 10-18)');
 if(!KEEP)for(const e of ['.mp4'])rmSync(base+e,{force:true});
}
// (e) planted on a real export: without the clamp, the vaccine lesson's typed lines leave the box.
if(support){
 const outside=[];
 for(const x of [{name:'vaccine.ir',text:lesson('scripts/fixtures/lesson/vaccine.ir')}]){
  const probe=await page.evaluate(async text=>{const {exportVideo,parseProject}=globalThis.__unclamped,probe=[];
   await exportVideo(parseProject(text),{format:'mp4',preset:'9:16',height:1080,fps:10,sound:false,captions:true,captionProbe:(i,s)=>{probe[i]={step:s.step,fontPx:s.fontPx,text:s.text.map(q=>({x:q.x,y:q.y,w:q.w,h:q.h}))};}});
   return probe;},x.text).catch(e=>({error:String(e&&e.message||e)}));
  if(probe.error){record(`${x.name} (e) planted export without the clamp`,'fail',probe.error);continue;}
  const bad=safeProblems(probe,probe.map((_,i)=>i));outside.push(`${x.name} ${bad.length}`);console.log(`  unclamped ${x.name}: ${bad.length} frame lines outside the box${bad.length?`, first ${bad[0]}`:''}`);
 }
 step('(e) planted: the vaccine lesson exported without the safe-area clamp puts typed lines outside the box',()=>{assert(outside.length&&outside.every(o=>!/ 0$/.test(o)),`the unclamped export stayed in the box: ${outside.join(', ')}`);return `${outside.join(', ')} frame lines outside`;});
}
step('page errors',()=>{assert.deepEqual(errors,[]);});
await browser.close();
writeFileSync(path.join(OUT,`captions-${ENGINE}.json`),JSON.stringify({engine:ENGINE,version:VERSION,ffmpeg:hasFfmpeg,results},null,1));
const failed=results.filter(r=>r.result==='fail');
console.log(failed.length?`FAIL: captions browser (${ENGINE}): ${failed.length} of ${results.length} checks failed`:`PASS: captions browser (${ENGINE}): ${results.filter(r=>r.result==='pass').length} checks passed, ${results.filter(r=>r.result!=='pass').length} not applicable here`);
process.exit(failed.length?1:0);
