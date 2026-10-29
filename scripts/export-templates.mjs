import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {build} from 'esbuild';
import {buildTemplates} from './build-templates.ts';
import {MIN_LABEL_PX,STILLS_DIR,STILLS_FILE,stillProblems} from './template-sheet.ts';

/** The tier-0 templates' 9:16 video in a browser (P3 plan WS-F steps 4 and 5).
 *
 *  --stills (step 4, the owner's fact review): one frame of each template's captioned 9:16 MP4 (1080 x 1920), made by
 *  the studio's own exporter (lib/studio/video-export.ts exportVideo, bundled for the browser, through its onFrame
 *  hook). The template is opened the way the studio opens one (loadTemplate), from this tree's build in memory. The
 *  frame is the last one of the middle story step's reading time, so its caption is complete and the camera has
 *  settled. It is written to outputs/p3-review/stills/<id>.jpg at 720 x 1280, with stills.json (each template's
 *  textSha256 and built file's sha256, the tree, the step, and the sizes). template-sheet.ts puts each still on the
 *  owner's sheet, so the owner can judge readability on a phone (plan risk 18), and refuses a still of other text.
 *  Run it on a throwaway merge of the wave's streams to draw the stills with their engines and narrated captions (the
 *  captions then show say=), and name that merge with --tree; then copy outputs/p3-review/stills back.
 *
 *  The readability gate, measured on the exporter's own diagram at that frame: the current component's label must be
 *  at least MIN_LABEL_PX tall in the 1080 x 1920 frame. A planted control runs first: farm-to-shelf played with the
 *  shallow lens (the whole 2,650-unit-wide diagram framed) must fall under the bar, or the run fails.
 *
 *  --h264 (step 5, the owner's exit run on their own machine) is not built yet.
 *
 *    PW_ROOT=<dir holding node_modules/playwright-core> CHROME=<chromium binary> npm run -s export:templates -- --stills [--tree <name>]
 *
 *  Chromium needs WebCodecs (VideoEncoder): the real-time fallback has no onFrame hook, and the run says so. No network:
 *  every request outside the page's own origin is refused. */
const STILLS=process.argv.includes('--stills'),H264=process.argv.includes('--h264');
/** --probe <id>: measure one template's still (and the planted control) and write nothing. */
const PROBE=process.argv.includes('--probe')?process.argv[process.argv.indexOf('--probe')+1]:'';
const TREE=process.argv.includes('--tree')?process.argv[process.argv.indexOf('--tree')+1]:(()=>{try{const head=execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8'}).trim();return execFileSync('git',['status','--porcelain','--untracked-files=no'],{encoding:'utf8'}).trim()?`${head} with uncommitted changes`:head;}catch{return 'an unknown tree';}})();
if(H264){console.error('export-templates --h264: the exit run (WS-F step 5) is not built yet.');process.exit(2);}
if(!STILLS){console.error('Usage: npm run -s export:templates -- --stills');process.exit(2);}
const require=createRequire(path.join(process.env.PW_ROOT||process.cwd(),'package.json'));
const pw=require('playwright-core');
const chrome=process.env.CHROME||(()=>{const root='/opt/pw-browsers';const dir=existsSync(root)?readdirSync(root).filter(n=>/^chromium-\d+$/.test(n)).sort().at(-1):undefined;return dir?['chrome-linux64','chrome-linux'].map(d=>`${root}/${dir}/${d}/chrome`).find(existsSync):undefined;})();
if(!chrome)throw new Error('export-templates: set CHROME to a Chromium binary.');

/** A loopback origin, so the page is a secure context and has WebCodecs; nothing listens there: every request is
 *  answered by the route below. */
const ORIGIN='http://127.0.0.1:8997',sha=b=>createHash('sha256').update(b).digest('hex');
const all=buildTemplates(),built=new Map(all.built.map(b=>[b.entry.id,b]));
const harness=(await build({stdin:{contents:"import {exportVideo} from './lib/studio/video-export.ts';import {loadTemplate} from './lib/studio/templates.ts';import {parseProject} from './lib/studio/project.ts';import {prepareProject} from './lib/studio/prepare.ts';globalThis.__stills={exportVideo,loadTemplate,parseProject,prepareProject};",resolveDir:process.cwd(),loader:'ts'},
 bundle:true,format:'esm',platform:'browser',target:'es2022',write:false,logLevel:'silent',define:{'import.meta.env.SSR':'false'}})).outputFiles[0].text;
/** What the page may fetch: the gallery index and the templates as built now, the harness, and public/ (brand art). */
function body(pathname){
 if(pathname==='/')return {type:'text/html',body:'<!doctype html><meta charset="utf-8"><title>stills</title><body style="margin:0"><script type="module" src="/harness.js"></script>'};
 if(pathname==='/harness.js')return {type:'text/javascript',body:harness};
 if(pathname==='/templates/index.json')return {type:'application/json',body:all.index};
 const t=/^\/templates\/([a-z0-9-]+)\.archie\.json$/.exec(pathname);if(t)return built.has(t[1])?{type:'application/json',body:built.get(t[1]).file}:null;
 const file=path.join('public',path.normalize(pathname).replace(/^(\.\.[/\\])+/,''));
 return pathname.startsWith('/brand/')&&existsSync(file)?{type:file.endsWith('.svg')?'image/svg+xml':'application/octet-stream',body:readFileSync(file)}:null;
}

/** In the page: opens a template, exports its 9:16 MP4 frame by frame, and keeps the last frame of story step `k`'s
 *  reading time (the exporter's player marks the component being read with .journey-current; the connect phase that
 *  follows has none). Returns the frame as a 720 x 1280 JPEG, and the label sizes in the 1080 x 1920 frame. */
async function still({id,k,lens}){
 const {exportVideo,loadTemplate,parseProject,prepareProject}=globalThis.__stills;
 const p=await loadTemplate(id,fetch,{parse:parseProject,prepare:prepareProject});
 if(lens)p.presentation={...p.presentation,lens};
 const flow=p.architecture.flows.find(f=>f.id===p.flowId),edges=new Map(p.architecture.edges.map(e=>[e.id,e]));
 const tour=flow.edgeIds.map(e=>edges.get(e)),sequence=[tour[0].source,...tour.map(e=>e.target)];
 const spare=document.createElement('canvas'),abort=new AbortController();let entered=0,current=null,kept=null,codec='';
 const measure=svg=>{
  // A text's font size in the frame's pixels: its font size in its own units, times how tall its box is drawn on the
  // page against its own units (every transform, the camera and the text scale included), times the page-to-frame
  // ratio (1: the exporter lays the svg out at the diagram rect's size and draws it 1:1 into the frame).
  const page=svg.getBoundingClientRect(),ratio=Number(svg.getAttribute('width'))/Math.max(1,page.width)||1;
  const px=t=>{const own=t.getBBox(),drawn=t.getBoundingClientRect();return own.height>0?parseFloat(getComputedStyle(t).fontSize)*(drawn.height/own.height)*ratio:0;};
  const shown=el=>{for(let e=el;e&&e!==svg;e=e.parentElement)if(getComputedStyle(e).opacity==='0'||getComputedStyle(e).display==='none')return false;return true;};
  // The current component's label: the texts in its group whose words are the label's (a label may wrap over several
  // texts, matched as written, so a slot caption in capitals is not taken); a slot caption, a step chip or an eyebrow in
  // the same group is not the label.
  const words=t=>t.textContent.replace(/\s+/g,' ').trim(),name=words({textContent:p.architecture.nodes.find(n=>n.id===sequence[k])?.label??''});
  const group=svg.querySelector(`[data-node="${CSS.escape(sequence[k])}"]`),inGroup=group?[...group.querySelectorAll('text')].filter(t=>words(t)):[];
  const own=inGroup.filter(t=>name.includes(words(t)));
  // Every text of the diagram (labels, lanes, slot captions, connection names) that is drawn and inside the frame.
  const box=page,inside=t=>{const r=t.getBoundingClientRect();return r.width>0&&r.right>box.left&&r.left<box.right&&r.bottom>box.top&&r.top<box.bottom;};
  const visible=[...svg.querySelectorAll('text')].filter(t=>t.textContent.trim()&&shown(t)&&inside(t));
  return {label:own.length?Math.min(...own.map(px)):0,smallest:visible.length?Math.min(...visible.map(px)):0,labels:visible.length,
   texts:inGroup.map(t=>`${words(t)} ${px(t).toFixed(1)} px`)};
 };
 try{
  await exportVideo(p,{format:'mp4',preset:'9:16',height:1080,sound:false,badge:true,link:'https://archieanie.app',signal:abort.signal,onFrame:(i,ctx,frames)=>{
   const svg=document.querySelector('body > div[aria-hidden="true"] svg');
   const now=svg?.querySelector('[data-node].journey-current')?.getAttribute('data-node')??null;
   if(now!==null&&now!==current)entered++;
   current=now;
   if(entered===k+1&&now===sequence[k]){spare.width=ctx.canvas.width;spare.height=ctx.canvas.height;spare.getContext('2d').drawImage(ctx.canvas,0,0);kept={frame:i,frames,...measure(svg)};}
   else if(kept&&(entered>k+1||now===null))abort.abort();
  }}).then(r=>{codec=r.codec;});
 }catch(e){if(e?.name!=='AbortError')throw e;}
 if(!kept)return {error:codec.startsWith('webm')?'this browser exported in real time (no VideoEncoder), so no frame reached onFrame':`step ${k+1} (${sequence[k]}) was never marked .journey-current in the exporter's player`};
 const out=document.createElement('canvas');out.width=720;out.height=1280;const o=out.getContext('2d');o.imageSmoothingQuality='high';o.drawImage(spare,0,0,out.width,out.height);
 return {...kept,width:spare.width,height:spare.height,node:sequence[k],step:k+1,of:sequence.length,jpeg:out.toDataURL('image/jpeg',.82)};
}

const browser=await pw.chromium.launch({executablePath:chrome,args:['--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']});
const context=await browser.newContext({viewport:{width:800,height:800},deviceScaleFactor:1,locale:'en-GB',timezoneId:'UTC'});
await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==ORIGIN)return r.abort();const b=body(u.pathname);return b?r.fulfill({status:200,contentType:b.type,body:b.body}):r.fulfill({status:404,body:'not here'});});
const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto(`${ORIGIN}/`);await page.waitForFunction(()=>!!globalThis.__stills,null,{timeout:30000});
console.log(`export-templates --stills: Chromium ${browser.version()}, drawn by ${TREE}`);
const middle=b=>Math.floor(b.schedule.steps.length/2);
try{
 // Planted: the shallow lens on the widest template must fall under the label bar.
 const farm=built.get('farm-to-shelf'),planted=await page.evaluate(still,{id:'farm-to-shelf',k:middle(farm),lens:'shallow'});
 if(planted.error)throw new Error(`planted control: ${planted.error}`);
 if(!(planted.label>0&&planted.label<MIN_LABEL_PX))throw new Error(`planted control: farm-to-shelf with the shallow lens measured a ${planted.label.toFixed(1)} px label, not under ${MIN_LABEL_PX} px, so the gate cannot tell`);
 console.log(`planted  farm-to-shelf with the shallow lens: label ${planted.label.toFixed(1)} px, under ${MIN_LABEL_PX} px: caught`);
 if(PROBE){const b=built.get(PROBE),r=b?await page.evaluate(still,{id:PROBE,k:middle(b)}):{error:`no template ${PROBE}`};console.log(`probe  ${PROBE}: ${r.error??`step ${r.step} (${r.node}): current label ${r.label.toFixed(1)} px; smallest diagram text in view ${r.smallest.toFixed(1)} px, of ${r.labels}; the component's texts: ${r.texts.join(', ')}`}`);process.exit(r.error?1:0);}
 rmSync(STILLS_DIR,{recursive:true,force:true});mkdirSync(STILLS_DIR,{recursive:true});
 const stills=[],failed=[];
 for(const b of all.built){
  const r=await page.evaluate(still,{id:b.entry.id,k:middle(b)});
  if(r.error){failed.push(`${b.entry.id}: ${r.error}`);continue;}
  const file=`${b.entry.id}.jpg`;writeFileSync(`${STILLS_DIR}/${file}`,Buffer.from(r.jpeg.split(',')[1],'base64'));
  const entry={id:b.entry.id,file,textSha256:b.textSha256,fileSha256:sha(b.file),tree:TREE,lens:b.project.presentation.lens??null,step:r.step,of:r.of,node:r.node,frame:r.frame,frames:r.frames,size:`${r.width}x${r.height}`,labelPx:Math.round(r.label*10)/10,smallestPx:Math.round(r.smallest*10)/10,labels:r.labels};
  stills.push(entry);
  console.log(`${r.label>=MIN_LABEL_PX?'pass':'FAIL'}  ${b.entry.id}: step ${r.step} of ${r.of} (${r.node}), frame ${r.frame} of ${r.frames}, ${r.width}x${r.height}; current label ${entry.labelPx} px; smallest diagram text in view ${entry.smallestPx} px, of ${r.labels}`);
 }
 writeFileSync(STILLS_FILE,`${JSON.stringify({chromium:browser.version(),tree:TREE,minLabelPx:MIN_LABEL_PX,stills},null,1)}\n`);
 const problems=[...failed,...stillProblems(all.built,{minLabelPx:MIN_LABEL_PX,stills})];
 if(errors.length)problems.push(...errors.map(e=>`page error: ${e}`));
 if(problems.length){console.error(`export-templates --stills: FAIL: ${problems.join('; ')}`);process.exitCode=1;}
 else console.log(`export-templates --stills: PASS: ${stills.length} stills in ${STILLS_DIR}; every current label at least ${MIN_LABEL_PX} px in the 1080 x 1920 frame.`);
}finally{await browser.close();}
