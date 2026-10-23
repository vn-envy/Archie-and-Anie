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
import {safeArea,videoLayout} from '../lib/studio/video-layout.ts';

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
 *  (e) every text box drawn in every sampled frame (each 5th, and each caption onset) inside the 9:16 text-safe box: the
 *      typed caption lines from the probe, the canvas words of the header, the footer and both cards (each fillText,
 *      measured as drawn), and the svg words the diagram snapshot draws (labels, eyebrow, payloads, tags: every visible
 *      svg text, as clipped to the diagram rect); every caption body at least 26 px. Planted: a line moved out of the box
 *      is caught; and the title card laid out on the full frame (paintCard without the safe box, bundled apart) puts its
 *      words outside the box, which (e)'s rule catches on its first frames. And lone over-long words (the restaurant-order
 *      lesson with a title, summary and flow label that each hold a word wider than the box): through the title card and
 *      into the story at 10 fps, every word stays inside and the card and header cut those words with an ellipsis;
 *      planted, the header and title card without wrapText's strict mode draw them whole, which (e) catches on both; and
 *      a title whose word fits at a smaller hero ("Electroencephalography basics") is shrunk to fit whole, not cut;
 *  (f) the SRT and VTT are written, and read back to the export's cues;
 *  (g) D36's flash check, once WS-E lands scripts/lib/flash.ts (not applicable before; a failure from the day the file
 *      exists until it is wired in); (h) the narrated footer readout, with D35's batch.
 *  Caption placement under the safe clamp (S19 b), on every export above and on the narrated restaurant-order lesson
 *  (scripts/fixtures/captions, 10 fps): no frame draws a leader shorter than its 30 px gap (at text scale), and on the
 *  restaurant-order and vaccine lessons each step keeps the side the unclamped player chooses whenever that choice
 *  already fits the zone (the clamp moves a caption only when no side fits). Planted: the 0d91940 placement (side()
 *  without the clamp penalty, the leader drawn however short) fails both at restaurant-order step 07.
 *  And the exporter's guards (3.7, 3.8): captions are refused for a GIF, without pop-ups, below 0.6x and on the
 *  real-time path, each before a frame is drawn; planted: a player whose timings drifted (.55 to .56, bundled apart)
 *  disagrees with the schedule, and the captioned export stops at the guard. An encoder that says yes to the caption
 *  guard and no when the exporter asks again (isConfigSupported stubbed in the page) stops a captioned export before any
 *  frame; planted: without that second guard, the export leaves as a real-time WebM.
 *  Planted for (e) on real exports: the vaccine lesson and the narrated restaurant-order lesson (whatever --only or the
 *  templates select) exported with the player's clamp to config.safe removed (bundled apart, 10 fps) put typed lines
 *  outside the box, which (e)'s rule catches; so the clamp, not the layout, keeps them in.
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
// The narrated layout: the diagram rect, and the caption zone the exporter hands the player (config.safe), in the svg's pixels.
const NL=videoLayout('9:16',1080,{safe:true}),D=NL.diagram,ZONE={x0:Math.max(0,S.x-D.x),y0:Math.max(0,S.y-D.y),x1:Math.min(D.w,S.x+S.w-D.x),y1:Math.min(D.h,S.y+S.h-D.y)};
const GAP=30*NL.textScale,MARGIN=10*NL.textScale;   // story-player.ts place(): gap = 30·s, m = 10·s, s = units × textScale
const RESTAURANT={name:'restaurant-order.v2.archie.json',text:readFileSync('scripts/fixtures/captions/restaurant-order.v2.archie.json','utf8')};
parseProject(RESTAURANT.text);
// Lone over-long words: the restaurant-order lesson retitled so that its title, summary and flow label each hold a word
// wider than the box at its own size (the 84 px hero and the 56 px header title, the 30 px summary, the 35 px flow label),
// followed by words that wrap, as a long identifier or compound would.
const LONG=(()=>{const p=JSON.parse(RESTAURANT.text),a=p.architecture;
 a.title='Pneumonoultramicroscopicsilicovolcanoconiosis and the order ticket';
 a.summary='restaurant_order_ticket_from_the_dining_room_to_the_kitchen_stations_and_back_to_the_table explains how one dinner order travels.';
 for(const f of a.flows)f.label='dining_room_to_kitchen_stations_to_expediter_to_table_and_cleanup';
 return {name:'restaurant-order (long words)',text:JSON.stringify(p)};})();
parseProject(LONG.text);
// A realistic long word: at the 84 px hero it is wider than the box, and the narrated hero shrinks until it fits whole.
const SHRINK=(()=>{const p=JSON.parse(RESTAURANT.text);p.architecture.title='Electroencephalography basics';return {name:'restaurant-order (one long word)',text:JSON.stringify(p)};})();
parseProject(SHRINK.text);

const bundle=async(name,plugins=[])=>(await build({stdin:{contents:`import {exportVideo} from './lib/studio/video-export.ts';import {parseProject} from './lib/studio/project.ts';globalThis.${name}={exportVideo,parseProject};`,resolveDir:process.cwd(),loader:'ts'},
 bundle:true,format:'esm',platform:'browser',target:'es2022',write:false,logLevel:'silent',define:{'import.meta.env.SSR':'false'},plugins})).outputFiles[0].text;
const harness=await bundle('__harness');
// The planted drift: mountStory's step timings with .55 read as .56, so the player's length is not the schedule's.
const drift={name:'drift',setup(b){b.onLoad({filter:/lib[\\/]studio[\\/]story-player\.ts$/},a=>{
 const src=readFileSync(a.path,'utf8'),out=src.replace(/^(\s*const timings = .*)$/m,l=>l.replace(/\.55\b/g,'.56'));
 if(out===src)throw new Error('the planted drift found no timing constant');return {contents:out,loader:'ts'};});}};
const drifted=await bundle('__drifted',[drift]);
// The planted unclamped player: place() without its clamps to the safe zone (S19 b), so captions sit where today's do.
const plant=(name,file,edits)=>({name,setup(b){b.onLoad({filter:file},a=>{
 let src=readFileSync(a.path,'utf8');for(const [re,to] of edits){if(!re.test(src))throw new Error(`the planted ${name} found no ${re}`);src=src.replace(re,to);}
 return {contents:src,loader:'ts'};});}});
const PLAYER=/lib[\\/]studio[\\/]story-player\.ts$/;
const unclamped=await bundle('__unclamped',[plant('unclamp',PLAYER,[[/z \? clamp\(free, vx, Math\.max\(vx, vw - w\)\) : free/,'free'],[/z \? clamp\(free, vy, Math\.max\(vy, vh - h\)\) : free/,'free']])]);
// The planted 0d91940 placement: side() scores a box the clamp moved as if it fitted (only a leader pushed back past its
// own component, collapsed to nothing, is a last resort), and any other leader is drawn however short.
const oldSide=await bundle('__oldSide',[plant('old side',PLAYER,[[/if \(zone && r\.moved\) score \+= [^\n]*/,'if (zone && r.a[0] === r.b[0] && r.a[1] === r.b[1]) score += 1e12;'],
 [/\(j === 0 \? x < free : x > free\) \? to : from/,'(j === 0 ? from > to : from < to) ? to : from'],[/\(j === 2 \? y > free : y < free\) \? by : ay/,'(j === 2 ? by > ay : by < ay) ? by : ay']])]);
// The planted full-frame title card: paintCard without the narrated layout's safe box, as at 0d91940.
const EXPORTER=/lib[\\/]studio[\\/]video-export\.ts$/;
const fullCard=await bundle('__fullCard',[plant('full card',EXPORTER,[[/,B=L\.safe,/,',B=null,']])]);
// The planted loose wrap: the narrated header (title, flow label) and title card (hero, summary) without wrapText's strict
// mode, as before a00789a, so a lone word wider than the box is drawn whole.
const loose=await bundle('__loose',[plant('loose wrap',EXPORTER,[[/,L\.titleLines,!!L\.safe\)/,',L.titleLines)'],[/,titleW,1,!!L\.safe\)/,',titleW,1)'],[/,tall\?4:3,!!B\)/,',tall?4:3)'],[/,tall\?4:2,!!B\)/,',tall?4:2)']])]);
// The planted unguarded exporter: c944527's guard on the second pickCodec answer removed, so a captioned export whose
// second answer is null takes the real-time WebM path.
const noGuard=await bundle('__noGuard',[plant('no second guard',EXPORTER,[[/^[ \t]*if\(!codec&&o\.captions\)throw new Error\(FRAME_BY_FRAME\);\n/m,'']])]);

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
 if(u.pathname==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><title>captions</title><body><script type="module" src="/harness.js"></script><script type="module" src="/drifted.js"></script><script type="module" src="/unclamped.js"></script><script type="module" src="/oldside.js"></script><script type="module" src="/fullcard.js"></script><script type="module" src="/loose.js"></script><script type="module" src="/noguard.js"></script>'});
 if(u.pathname==='/harness.js')return r.fulfill({contentType:'text/javascript',body:harness});
 if(u.pathname==='/drifted.js')return r.fulfill({contentType:'text/javascript',body:drifted});
 if(u.pathname==='/unclamped.js')return r.fulfill({contentType:'text/javascript',body:unclamped});
 if(u.pathname==='/oldside.js')return r.fulfill({contentType:'text/javascript',body:oldSide});
 if(u.pathname==='/fullcard.js')return r.fulfill({contentType:'text/javascript',body:fullCard});
 if(u.pathname==='/loose.js')return r.fulfill({contentType:'text/javascript',body:loose});
 if(u.pathname==='/noguard.js')return r.fulfill({contentType:'text/javascript',body:noGuard});
 if(u.pathname==='/upload'){upload=r.request().postDataBuffer();return r.fulfill({status:204,body:''});}
 const f=path.join('public',decodeURIComponent(u.pathname));
 if(u.pathname.startsWith('/brand/')&&existsSync(f))return r.fulfill({contentType:'image/svg+xml',body:readFileSync(f)});
 return r.fulfill({status:404,body:''});
});
/** In the page: what each frame draws in words, and where its caption sits. Canvas words are taken from fillText as it
 *  draws them (measured with the context's own font and alignment), and a card's words travel with the card when it is
 *  drawn onto the frame; the svg words are the visible text of the snapshot the frame was drawn from, clipped to the
 *  diagram rect as the snapshot is. `frame` returns null when the frame repeats the previous one (nothing was drawn). */
await ctx.addInitScript(()=>{
 const P=CanvasRenderingContext2D.prototype,fill=P.fillText,draw=P.drawImage,drawn=new WeakMap(),of=c=>{let b=drawn.get(c);if(!b)drawn.set(c,b=[]);return b;};
 P.fillText=function(text,x,y,...rest){
  if(String(text).trim()&&this.globalAlpha>0){const m=this.measureText(text),t=this.getTransform(),px=+(/(\d+(?:\.\d+)?)px/.exec(this.font)||[0,0])[1];
   const x0=x-m.actualBoundingBoxLeft,x1=x+m.actualBoundingBoxRight,y0=y-m.actualBoundingBoxAscent,y1=y+m.actualBoundingBoxDescent;
   of(this.canvas).push({text:String(text).slice(0,48),x:t.a*x0+t.e,y:t.d*y0+t.f,w:t.a*(x1-x0),h:t.d*(y1-y0),px:px*t.a,src:'canvas',ell:/…$/.test(String(text))});}
  return fill.call(this,text,x,y,...rest);};
 P.drawImage=function(src,...a){
  if(src instanceof HTMLCanvasElement&&drawn.has(src)&&this.globalAlpha>0){const t=this.getTransform(),dx=a[0]||0,dy=a[1]||0;for(const b of drawn.get(src))of(this.canvas).push({...b,x:t.a*(b.x+dx)+t.e,y:t.d*(b.y+dy)+t.f,src:'card'});}
  return draw.call(this,src,...a);};
 const host=()=>[...document.body.children].filter(e=>e.tagName==='DIV'&&e.getAttribute('aria-hidden')==='true').pop()?.querySelector('svg')||null;
 let last=null;
 globalThis.__words={
  frame(canvas,D){
   const list=drawn.get(canvas)||[];drawn.set(canvas,[]);
   if(!list.length)return last;
   const svg=host(),out=[...list];
   // The diagram was drawn when the frame's own chrome was (a full card frame draws only the card).
   if(svg&&list.some(b=>b.src==='canvas')){const R=svg.getBoundingClientRect();
    for(const t of svg.querySelectorAll('text')){
     if(!t.textContent.trim()||t.closest('defs'))continue;
     let a=1;for(let e=t;e&&e!==svg.parentNode;e=e.parentElement){const o=e.getAttribute('opacity');if(o!==null)a*=+o;if(e.style.opacity!=='')a*=+e.style.opacity;if(e.style.display==='none'||e.getAttribute('display')==='none')a=0;}
     if(!(a>0))continue;
     const r=t.getBoundingClientRect(),x0=Math.max(r.left,R.left),y0=Math.max(r.top,R.top),x1=Math.min(r.right,R.right),y1=Math.min(r.bottom,R.bottom);
     if(!(x1>x0&&y1>y0))continue;
     out.push({text:t.textContent.slice(0,48),x:D.x+x0-R.left,y:D.y+y0-R.top,w:x1-x0,h:y1-y0,src:'svg',cut:x0>r.left+.5||y0>r.top+.5||x1<r.right-.5||y1<r.bottom-.5});}}
   return last=out;},
  reset(){last=null;},
  /** The caption on show: its step, side (from its outline), plate (svg pixels) and leader (drawn, length in pixels). */
  caption(){
   const svg=host(),cap=svg?.querySelector('.journey-caption');if(!cap||cap.getAttribute('opacity')==='0')return null;
   const R=svg.getBoundingClientRect(),p=cap.querySelector('rect').getBoundingClientRect(),d=cap.querySelector('path').getAttribute('d')||'',m=/^M(\S+) (\S+?)([HV])/.exec(d);
   const side=!m?-1:m[3]==='V'?(+m[1]===0?0:1):(+m[2]===0?3:2),lead=svg.querySelector('.journey-text > path'),k=lead.getScreenCTM().a,e=(lead.getAttribute('d')||'').match(/-?[\d.]+/g)?.map(Number)||[0,0,0,0];
   return {step:cap.getAttribute('data-caption-step'),side,plate:[p.left-R.left,p.top-R.top,p.width,p.height],lead:+(lead.getAttribute('opacity')||0)>0?Math.hypot(e[2]-e[0],e[3]-e[1])*k:null};}};
});
const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto(ORIGIN+'/');await page.waitForFunction(()=>['__harness','__drifted','__unclamped','__oldSide','__fullCard','__loose','__noGuard'].every(k=>!!globalThis[k]),null,{timeout:60000});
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
 // The second refusal (c944527): VideoEncoder.isConfigSupported answers truthfully until the caption guard's pickCodec
 // finds a codec, then refuses every later config, so the exporter's own pickCodec comes back null. The captioned export
 // must stop there with the first refusal's message, before a frame. Planted: the exporter without that guard leaves with
 // a real-time WebM and its sidecars. Speed 2 (captions take 1× or faster) halves the time the planted recording takes.
 const second=await page.evaluate(async text=>{
  const E=VideoEncoder,real=E.isConfigSupported,p=globalThis.__harness.parseProject(text),out={};
  for(const [name,api] of [['head','__harness'],['planted','__noGuard']]){
   let found=0,calls=0,frames=0;
   E.isConfigSupported=async c=>{calls++;if(found)return {supported:false,config:c};const r=await real.call(E,c);if(r.supported)found=calls;return r;};
   try{const res=await globalThis[api].exportVideo({...p,speed:2},{format:'mp4',preset:'9:16',height:360,fps:30,sound:false,captions:true,frameProbe:()=>frames++,onFrame:()=>{frames++;}});
    out[name]={error:null,found,calls,frames,mime:res.mime,codec:res.codec,realtime:res.realtime,cues:res.captions?.cues.length??0};}
   catch(e){out[name]={error:String(e&&e.message||e),found,calls,frames};}
   finally{E.isConfigSupported=real;}}
  return out;},PROJECTS[0].text);
 /** What the row asks of an export whose second pickCodec answer is null: the second answer was asked for (a codec found
  *  first, more calls after it), and the export threw the frame-by-frame refusal with no frame drawn and no result. */
 const secondProblems=x=>[...(x.found>0?[]:['the caption guard found no codec']),...(x.calls>x.found?[]:['the second pickCodec was never asked']),
  ...(x.error===null?[`it returned ${x.mime} (${x.codec}${x.realtime?', real time':''}) with ${x.cues} cues`]:/frame by frame/.test(x.error)?[]:[`it threw "${x.error}"`]),...(x.frames===0?[]:[`${x.frames} frame calls`])];
 step('a captioned export whose second codec answer is null stops, before any frame',()=>{
  assert.deepEqual(secondProblems(second.head),[]);return `refused after ${second.head.calls} isConfigSupported calls (codec found at call ${second.head.found}): "${second.head.error}"`;});
 step('planted: without the second guard that export leaves as a real-time WebM, which the row refuses',()=>{
  const x=second.planted;assert.equal(x.error,null,`the planted exporter threw "${x.error}"`);assert.equal(x.mime,'video/webm');assert.equal(x.realtime,true);
  assert(secondProblems(x).length>0,'the row passed the planted export');return `${x.codec}, ${x.cues} cues: ${secondProblems(x).join('; ')}`;});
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

/** (e)'s rule over the words of each frame (__words.frame, summarised in the page by RECORD): every box inside the box. */
function wordProblems(words,frames){
 const bad=[];
 for(const i of frames){const w=words[i];if(!w)continue;for(const b of w.out)bad.push(`frame ${i}: ${b.src} "${b.text}" at x ${b.x.toFixed(0)}..${(b.x+b.w).toFixed(0)}, y ${b.y.toFixed(0)}..${(b.y+b.h).toFixed(0)}`);}
 return bad;
}
/** The page side of a frame's record: its words summarised against the box, and its caption. */
const RECORD=`(i,c,box,D)=>{const w=globalThis.__words.frame(c.canvas,D),cap=globalThis.__words.caption();
 const out=w?w.filter(b=>b.x<box.x0-.5||b.y<box.y0-.5||b.x+b.w>box.x1+.5||b.y+b.h>box.y1+.5).slice(0,4):[];
 return {words:w?{n:w.length,svg:w.filter(b=>b.src==='svg').length,cut:w.filter(b=>b.cut).length,px:Math.min(Infinity,...w.filter(b=>b.px).map(b=>b.px)),out,ell:w.filter(b=>b.ell).map(b=>b.src+' "'+b.text+'"')}:null,cap};}`;
/** Placement rows over one export's caption records: no drawn leader shorter than the gap; and, against the unclamped
 *  player's records of the same project, each step keeps the unclamped side wherever that side fits the zone. */
function shortLeaders(caps){const bad=[];caps.forEach((c,i)=>{if(c&&c.lead!==null&&c.lead<GAP-.5)bad.push({i,step:c.step,lead:c.lead});});return bad;}
function sideProblems(head,free){
 const first=new Map(),fits=new Map(),bad=[];
 free.forEach((c,i)=>{if(c&&c.step!==null&&!first.has(c.step))first.set(c.step,i);});
 for(const [step,i] of first){const [x,y,w,h]=free[i].plate,side=free[i].side;
  // Only the axis the leader runs along: the other is clamped in both players alike (story-player.ts place()). Within
  // half a pixel of the clamp's bound the reading is ambiguous, and that step is left out.
  const edges=side<2?[x-(ZONE.x0+MARGIN),ZONE.x1-MARGIN-(x+w)]:[y-(ZONE.y0+MARGIN),ZONE.y1-MARGIN-(y+h)];
  fits.set(step,edges.every(e=>e>.5)?true:edges.some(e=>e<-.5)?false:null);}
 const sideOf=new Map([...first].map(([step,i])=>[step,free[i].side]));
 head.forEach((c,i)=>{if(c&&c.step!==null&&fits.get(c.step)===true&&c.side!==sideOf.get(c.step))bad.push({i,step:c.step,side:c.side,free:sideOf.get(c.step)});});
 return {bad,fit:[...fits.values()].filter(v=>v===true).length,steps:fits.size,ambiguous:[...fits.values()].filter(v=>v===null).length};
}
const exportRecords=(bundle,text,o)=>page.evaluate(async ({bundle,text,o,box,D,RECORD})=>{
 const {exportVideo,parseProject}=globalThis[bundle],record=eval(RECORD),probe=[],frames=[],c=new AbortController();globalThis.__words.reset();
 const res=await exportVideo(parseProject(text),{format:'mp4',preset:'9:16',height:1080,fps:o.fps,sound:false,captions:true,signal:c.signal,
  onFrame:(i,ctx)=>{frames[i]=record(i,ctx,box,D);if(o.stop&&i+1>=o.stop)c.abort();},
  captionProbe:(i,s)=>{probe[i]={step:s.step,fontPx:s.fontPx,text:s.text.map(q=>({x:q.x,y:q.y,w:q.w,h:q.h}))};}}).catch(e=>({error:String(e&&e.message||e)}));
 if(res.error&&!(o.stop&&/cancelled/.test(res.error)))return {error:res.error};
 return {probe,frames};
},{bundle,text,o,box:BOX,D,RECORD});

let onsetProjects=0;
for(const x of PROJECTS){
 const label=x.name;
 if(!support){record(`${label}: captioned 9:16 export`,ENGINE==='chromium'?'fail':'not applicable','no VideoEncoder on this engine (D26: the real-time fallback refuses captions; Chromium must run them)');continue;}
 upload=null;
 const t0=Date.now();
 const r=await page.evaluate(async ({text,box,D,RECORD})=>{
  const {exportVideo,parseProject}=globalThis.__harness,probe=[],records=[],record=eval(RECORD);globalThis.__words.reset();
  const res=await exportVideo(parseProject(text),{format:'mp4',preset:'9:16',height:1080,fps:30,sound:false,captions:true,onFrame:(i,c)=>{records[i]=record(i,c,box,D);},captionProbe:(i,s)=>{probe[i]={step:s.step,fontPx:s.fontPx,text:s.text.map(q=>({x:q.x,y:q.y,w:q.w,h:q.h}))};}});
  await fetch('/upload',{method:'POST',body:res.blob});
  return {frames:res.frames,fps:res.fps,width:res.width,height:res.height,duration:res.duration,codec:res.codec,captions:res.captions,probe,records};
 },{text:x.text,box:BOX,D,RECORD}).catch(e=>({error:String(e&&e.message||e)}));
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
 step(`${label} (e): every word drawn (cards, header, footer, svg text) inside the 9:16 safe box`,()=>{
  const last=r.frames-1,frames=[...new Set([...sampled,last])],seen=frames.map(i=>r.records[i]?.words).filter(Boolean);
  assert.equal(seen.length,frames.length,'every sampled frame has its words');
  const bad=wordProblems(r.records.map(x=>x?.words),frames);assert.deepEqual(bad.slice(0,5),[]);
  const boxes=seen.reduce((n,w)=>n+w.n,0),svg=seen.reduce((n,w)=>n+w.svg,0),cut=seen.reduce((n,w)=>n+w.cut,0),px=Math.min(...seen.map(w=>w.px));
  // Reported, not gated here: canvas words under the kit's 26 px (exit 6), and svg words cut at the diagram's edge.
  return `${frames.length} frames (title card from frame 0, end card to ${last}), ${boxes} word boxes (${svg} svg, ${cut} cut by the diagram's edge); smallest canvas text ${px} px`;});
 step(`${label}: no caption leader drawn shorter than its ${GAP.toFixed(1)} px gap`,()=>{
  const caps=r.records.map(x=>x?.cap),bad=shortLeaders(caps),drawn=caps.filter(c=>c&&c.lead!==null);
  assert.deepEqual(bad.slice(0,4),[]);return `${drawn.length} frames draw a leader, the shortest ${drawn.length?Math.min(...drawn.map(c=>c.lead)).toFixed(1):'-'} px`;});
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
 // Once flash.ts exists the row fails until it is wired in, so the check cannot print PASS without D36.
 if(existsSync('scripts/lib/flash.ts'))record(`${label} (g): D36 flash check`,'fail','scripts/lib/flash.ts has landed: (g) must run it on the pre-encode frames (WS-D step 10 g)');
 else record(`${label} (g): D36 flash check`,'not applicable','scripts/lib/flash.ts is WS-E\'s and has not landed');
 record(`${label} (h): narrated 9:16 footer readout`,'not applicable','arrives with D35\'s batch (days 10-18)');
 if(!KEEP)for(const e of ['.mp4'])rmSync(base+e,{force:true});
}
// At 10 fps, with the same layout and story clock: the placement rows, and (e)'s planted exports.
if(support){
 const vaccine={name:'vaccine.ir',text:lesson('scripts/fixtures/lesson/vaccine.ir')},runs={};
 for(const [key,bundleName,x] of [['vaccine free','__unclamped',vaccine],['vaccine','__harness',vaccine],['restaurant free','__unclamped',RESTAURANT],['restaurant','__harness',RESTAURANT],['restaurant 0d91940','__oldSide',RESTAURANT]]){
  const t0=Date.now(),res=await exportRecords(bundleName,x.text,{fps:10});runs[key]=res;
  if(res.error)record(`${key}: captioned 9:16 export at 10 fps`,'fail',res.error);else console.log(`  ${key}: ${res.frames.length} frames at 10 fps in ${((Date.now()-t0)/1000).toFixed(1)} s`);
 }
 const ok=k=>runs[k]&&!runs[k].error;
 // (e) planted on real exports: without the clamp, the vaccine lesson's typed lines leave the box (by a few pixels), and
 // so do the narrated restaurant-order lesson's (step 03, by far more). Each must be caught.
 for(const [name,key] of [['vaccine.ir','vaccine free'],[RESTAURANT.name,'restaurant free']])if(ok(key)){
  const probe=runs[key].probe,bad=safeProblems(probe,probe.map((_,i)=>i));
  console.log(`  unclamped ${name}: ${bad.length} frame lines outside the box${bad.length?`, first ${bad[0]}`:''}`);
  step(`(e) planted: ${name} exported without the safe-area clamp puts typed lines outside the box`,()=>{assert(bad.length>0,'the unclamped export stayed in the box');return `${bad.length} frame lines outside, first ${bad[0]}`;});}
 // The clamp moves a caption only when no side fits: each step keeps the unclamped choice wherever that choice fits.
 for(const [name,head,free] of [['vaccine.ir','vaccine','vaccine free'],[RESTAURANT.name,'restaurant','restaurant free']])if(ok(head)&&ok(free))
  step(`${name}: each step keeps the unclamped player's side wherever that side fits the zone`,()=>{
   const p=sideProblems(runs[head].frames.map(f=>f?.cap),runs[free].frames.map(f=>f?.cap));
   assert.deepEqual(p.bad.slice(0,3),[]);assert(p.fit>0,'no step\'s unclamped side fits: the row tests nothing');
   return `${p.steps} steps: the unclamped side fits on ${p.fit}, kept on all ${p.fit}${p.ambiguous?`; ${p.ambiguous} within 0.5 px of the bound, left out`:''}`;});
 for(const key of ['vaccine','restaurant'])if(ok(key))step(`${key==='vaccine'?'vaccine.ir':RESTAURANT.name}: no caption leader drawn shorter than its gap, at 10 fps`,()=>{
  const caps=runs[key].frames.map(f=>f?.cap),bad=shortLeaders(caps),drawn=caps.filter(c=>c&&c.lead!==null);
  assert.deepEqual(bad.slice(0,4),[]);return `${drawn.length} frames draw a leader, the shortest ${drawn.length?Math.min(...drawn.map(c=>c.lead)).toFixed(1):'-'} px`;});
 // Planted: the 0d91940 placement, which put restaurant-order step 07 against its component with a leader running to 0.
 if(ok('restaurant 0d91940')&&ok('restaurant free'))step(`planted: the 0d91940 placement fails both rows at ${RESTAURANT.name} step 07`,()=>{
  const caps=runs['restaurant 0d91940'].frames.map(f=>f?.cap),p=sideProblems(caps,runs['restaurant free'].frames.map(f=>f?.cap)),short=shortLeaders(caps);
  const at7=p.bad.filter(b=>b.step==='6'),short7=short.filter(b=>b.step==='6');
  assert(at7.length>0,`step 07 kept the unclamped side (${JSON.stringify(p.bad.slice(0,2))})`);assert(short7.length>0,'step 07 drew no short leader');
  return `step 07 on side ${at7[0].side} where side ${at7[0].free} fits (${at7.length} frames); ${short7.length} frames draw a leader under ${GAP.toFixed(1)} px, down to ${Math.min(...short7.map(b=>b.lead)).toFixed(1)} px`;});
 // (e) planted: the title card laid out on the full frame, as at 0d91940; its first 3 frames are enough.
 const card=await exportRecords('__fullCard',RESTAURANT.text,{fps:10,stop:3});
 if(card.error)record('(e) planted: a full-frame title card','fail',card.error);
 else step('(e) planted: the title card laid out on the full frame puts words outside the box, and (e) catches them',()=>{
  const bad=wordProblems(card.frames.map(f=>f?.words),[0,1,2]);assert(bad.length>0,'the full-frame title card stayed in the box');return `${bad.length} word boxes outside, e.g. ${bad[0]}`;});
 // (e) on lone over-long words (a00789a's strict wrap, at its narrated call sites): through the title card, its fade and
 // the first story frames at 10 fps (the card alone to frame 20, the header under it from 21, the header alone from 25),
 // every word stays in the box and the long words are cut with an ellipsis on the card and in the header. Planted: the
 // same export without the strict arguments draws them whole, outside the box, on the card and in the header.
 const STOP=27,span=[...Array(STOP).keys()],header=STOP-1,longRuns={};
 for(const [key,bundleName] of [['head','__harness'],['loose','__loose']])longRuns[key]=await exportRecords(bundleName,LONG.text,{fps:10,stop:STOP});
 const wordsAt=(run,i)=>run.frames[i]?.words;
 const tagged=(run,i,src)=>(wordsAt(run,i)?.ell||[]).filter(t=>t.startsWith(src+' '));
 if(longRuns.head.error)record(`${LONG.name}: title card and header at 10 fps`,'fail',longRuns.head.error);
 else step(`${LONG.name} (e): every word of the title card and the header inside the box, the long words cut`,()=>{
  assert(span.every(i=>wordsAt(longRuns.head,i)),'every frame has its words');
  const bad=wordProblems(longRuns.head.frames.map(f=>f?.words),span);assert.deepEqual(bad.slice(0,5),[]);
  const card=tagged(longRuns.head,0,'card'),head=tagged(longRuns.head,header,'canvas');
  assert(card.length>=2,`the title card cut ${card.length} lines (hero and summary expected): ${card.join(', ')}`);
  assert(head.length>=2,`the header cut ${head.length} lines (title and flow label expected): ${head.join(', ')}`);
  return `${STOP} frames; card ${card.join(', ')}; header ${head.join(', ')}`;});
 if(longRuns.loose.error)record(`planted: ${LONG.name} without strict wrap`,'fail',longRuns.loose.error);
 else step(`(e) planted: the narrated title card and header without strict wrap put a long word outside the box, and (e) catches it`,()=>{
  const words=longRuns.loose.frames.map(f=>f?.words),card=wordProblems(words,[0]).filter(b=>/: card "/.test(b)),head=wordProblems(words,[header]).filter(b=>/: canvas "/.test(b));
  assert(card.length>0,'the loose title card stayed in the box');assert(head.length>0,'the loose header stayed in the box');
  return `card: ${card[0]}; header: ${head[0]}`;});
 // A word that fits at a smaller size is shrunk to fit, not cut: the title card draws no ellipsis.
 const shrink=await exportRecords('__harness',SHRINK.text,{fps:10,stop:3});
 if(shrink.error)record(`${SHRINK.name}: title card at 10 fps`,'fail',shrink.error);
 else step(`${SHRINK.name}: the narrated title card shrinks "Electroencephalography" to fit whole, inside the box`,()=>{
  const w=wordsAt(shrink,0);assert(w,'frame 0 has its words');assert.deepEqual(wordProblems(shrink.frames.map(f=>f?.words),[0,1,2]).slice(0,5),[]);
  assert.deepEqual(w.ell,[],'the title card cut a word');return `${w.n} word boxes on frame 0, none cut, smallest ${w.px} px`;});
}
step('page errors',()=>{assert.deepEqual(errors,[]);});
await browser.close();
writeFileSync(path.join(OUT,`captions-${ENGINE}.json`),JSON.stringify({engine:ENGINE,version:VERSION,ffmpeg:hasFfmpeg,results},null,1));
const failed=results.filter(r=>r.result==='fail');
console.log(failed.length?`FAIL: captions browser (${ENGINE}): ${failed.length} of ${results.length} checks failed`:`PASS: captions browser (${ENGINE}): ${results.filter(r=>r.result==='pass').length} checks passed, ${results.filter(r=>r.result!=='pass').length} not applicable here`);
process.exit(failed.length?1:0);
