// Measures deterministic MP4/GIF export in Chromium and writes JSON (+ thumbnails).
// Usage: npm run build && npm run cf:local   (another shell)
//        node scripts/benchmark/video-export.mjs [--base http://127.0.0.1:8787] [--example deno] [--out docs/evaluations/video-export-2026-09-27] [--quick]
// The page is the running app (same origin: brand assets and fonts resolve as in the studio); the exporter source is
// bundled here with esbuild so the benchmark does not depend on hashed/minified chunk export names.
import {build} from 'esbuild';
import {execSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
// Playwright is installed globally in CI/agent images, not as a project dependency.
const {chromium}=await import('playwright').catch(()=>import(path.join(execSync('npm root -g').toString().trim(),'playwright/index.mjs')));
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d;},quick=process.argv.includes('--quick');
const base=arg('base','http://127.0.0.1:8787'),example=arg('example','deno'),out=path.resolve(root,arg('out','docs/evaluations/video-export-2026-09-27')),shots=arg('shots',path.join(out,'thumbs'));
mkdirSync(out,{recursive:true});mkdirSync(shots,{recursive:true});
const bundle=await build({stdin:{contents:`export {exportVideo} from './lib/studio/video-export.ts';export {project} from './lib/studio/project.ts';export {videoLayout} from './lib/studio/video-layout.ts';`,resolveDir:root,loader:'ts'},bundle:true,format:'iife',globalName:'VX',write:false,platform:'browser',target:'es2022',logLevel:'warning'});
const source=bundle.outputFiles[0].text,architecture=JSON.parse(readFileSync(path.join(root,'public/examples',example+'.json'),'utf8')).architecture;
const browser=await chromium.launch({channel:'chromium',args:['--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:800}});
page.on('console',m=>{if(m.type()==='error')console.error('[page]',m.text());});
await page.goto(base+'/',{waitUntil:'load'});
await page.addScriptTag({content:source});
const env=await page.evaluate(async()=>({userAgent:navigator.userAgent,webcodecs:typeof VideoEncoder!=='undefined',hardwareConcurrency:navigator.hardwareConcurrency,
 codecs:Object.fromEntries(await Promise.all(['avc1.640028','avc1.4d0028','avc1.420028','vp09.00.41.08','av01.0.09M.08'].map(async c=>{try{return [c,(await VideoEncoder.isConfigSupported({codec:c,width:1920,height:1080,bitrate:6e6,framerate:30})).supported];}catch(e){return [c,'error: '+e.message];}})))}));
console.log(JSON.stringify(env));
// Runs one export in the page. `inspect` hashes every pre-encode frame and captures title/mid/end thumbnails.
async function run(o,inspect=false){
 return page.evaluate(async({architecture,o,inspect})=>{
  const p=VX.project(architecture),hashes=[],thumbs={};
  const fnv=d=>{let h=0x811c9dc5;const u=new Uint32Array(d.buffer,d.byteOffset,d.byteLength>>2);for(let i=0;i<u.length;i++){h^=u[i];h=Math.imul(h,0x01000193);}return (h>>>0).toString(16).padStart(8,'0');};
  const onFrame=inspect?(i,ctx,total)=>{const c=ctx.canvas,f=Math.round(o.fps||(o.format==='gif'?12:30));hashes.push(fnv(ctx.getImageData(0,0,c.width,c.height).data));
   if(i===f||i===Math.round(total*.45)||i===total-f){const t=document.createElement('canvas'),k=Math.min(1,Math.sqrt(500*281/(c.width*c.height)));t.width=Math.round(c.width*k);t.height=Math.round(c.height*k);const tx=t.getContext('2d');tx.imageSmoothingQuality='high';tx.drawImage(c,0,0,t.width,t.height);thumbs[i===f?'title':i===total-f?'end':'mid']={small:t.toDataURL('image/png'),full:c.toDataURL('image/png')};}}:undefined;
  const r=await VX.exportVideo(p,{...o,onFrame});
  const url=URL.createObjectURL(r.blob),check={};
  if(r.mime.startsWith('video/')){const v=document.createElement('video');v.muted=true;v.src=url;await new Promise((res,rej)=>{v.onloadedmetadata=res;v.onerror=()=>rej(new Error('video did not load: '+v.error?.message));});
   check.duration=v.duration;check.videoWidth=v.videoWidth;check.videoHeight=v.videoHeight;
   const lum=async t=>{v.currentTime=t;await new Promise(res=>v.onseeked=res);const c=document.createElement('canvas');c.width=160;c.height=Math.round(160*v.videoHeight/v.videoWidth);const x=c.getContext('2d');x.drawImage(v,0,0,c.width,c.height);const d=x.getImageData(0,0,c.width,c.height).data;let s=0,s2=0,n=d.length/4;for(let i=0;i<d.length;i+=4){const y=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];s+=y;s2+=y*y;}return {mean:+(s/n).toFixed(1),stddev:+Math.sqrt(s2/n-(s/n)**2).toFixed(1)};};
   check.decodedTitle=await lum(1);check.decodedMid=await lum(v.duration*.45);check.decodedEnd=await lum(v.duration-.5);}
  else{const img=new Image();img.src=url;await img.decode();check.naturalWidth=img.naturalWidth;check.naturalHeight=img.naturalHeight;}
  URL.revokeObjectURL(url);
  const bytes=new Uint8Array(await r.blob.arrayBuffer());let h=0x811c9dc5;for(const b of bytes){h^=b;h=Math.imul(h,0x01000193);}
  return {format:o.format,preset:o.preset,codec:r.codec,realtime:r.realtime,width:r.width,height:r.height,fps:r.fps,frames:r.frames,duration:+r.duration.toFixed(3),ms:r.ms,realtimeFactor:+(r.duration*1000/r.ms).toFixed(2),bytes:r.blob.size,mb:+(r.blob.size/1048576).toFixed(2),fileHash:(h>>>0).toString(16),stats:r.stats,check,data:o.save?await new Promise(res=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.readAsDataURL(r.blob);}):undefined,hashes:inspect?hashes:undefined,thumbs:inspect?thumbs:undefined};
 },{architecture,o,inspect});
}
const presets=['16:9','1:1','4:5','9:16'],results=[];
const strip=r=>Object.fromEntries(Object.entries(r).filter(([k])=>!['hashes','thumbs','data'].includes(k)));
for(const preset of presets){const r=await run({format:'mp4',preset});results.push(strip(r));console.log(JSON.stringify(strip(r)));}
{const r=await run({format:'mp4',preset:'16:9',fps:24});results.push(strip(r));console.log(JSON.stringify(strip(r)));}
for(const preset of quick?['16:9']:presets){const r=await run({format:'gif',preset});results.push(strip(r));console.log(JSON.stringify(strip(r)));}
// Determinism: two inspected runs must produce identical pre-encode frames; thumbnails come from the first.
const determinism=[];
for(const [format,preset] of [['mp4','16:9'],['gif','9:16']]){
 const a=await run({format,preset},true),b=await run({format,preset},true);
 const same=a.hashes.length===b.hashes.length&&a.hashes.every((h,i)=>h===b.hashes[i]);
 determinism.push({format,preset,frames:a.hashes.length,identicalFrames:same,firstDiff:same?null:a.hashes.findIndex((h,i)=>h!==b.hashes[i]),identicalFileBytes:a.fileHash===b.fileHash,frameSetHash:createHash('sha256').update(a.hashes.join()).digest('hex').slice(0,16)});
 console.log(JSON.stringify(determinism.at(-1)));
}
for(const preset of presets){const r=await run({format:'mp4',preset,height:quick?540:1080},true);
 for(const [k,v] of Object.entries(r.thumbs)){const name=`${preset.replace(':','x')}-${k}`;writeFileSync(path.join(shots,name+'.png'),Buffer.from(v.small.split(',')[1],'base64'));if(arg('full',''))writeFileSync(path.join(arg('full'),name+'.png'),Buffer.from(v.full.split(',')[1],'base64'));}}
// The fallback: MediaRecorder in real time (what browsers without WebCodecs get). Short and small to keep the run brief.
const fallback=strip(await run({format:'mp4',preset:'16:9',height:360,realtime:true}));console.log(JSON.stringify(fallback));
// Optional: keep sample files for external probing (never committed).
if(arg('save','')){mkdirSync(arg('save'),{recursive:true});for(const o of [{format:'mp4',preset:'16:9'},{format:'gif',preset:'9:16'}]){const r=await run({...o,save:true});writeFileSync(path.join(arg('save'),'sample-'+o.preset.replace(':','x')+'.'+(r.format==='gif'?'gif':'mp4')),Buffer.from(r.data.split(',')[1],'base64'));}}
const report={date:new Date().toISOString(),base,example,environment:env,results,determinism,fallback};
writeFileSync(path.join(out,'results.json'),JSON.stringify(report,null,1)+'\n');
console.log('wrote',path.relative(root,path.join(out,'results.json')));
await browser.close();
