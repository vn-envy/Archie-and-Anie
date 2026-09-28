// Renders the teaser frame by frame in headless Chromium and encodes chunks with ffmpeg.
// Usage: node render.mjs WORKERS [FPS] [FROM_S] [TO_S]
import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import {writeFileSync,mkdirSync} from 'node:fs';import {serve} from './serve.mjs';
const [workers=3,fps=30,from=0,to]=process.argv.slice(2).map(Number);const srv=await serve(8125);mkdirSync('out',{recursive:true});
const launch=()=>chromium.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
async function open(b){const p=await b.newPage({viewport:{width:1920,height:1080}});p.on('pageerror',e=>console.log('pageerror',e.message));await p.goto('http://127.0.0.1:8125/index.html');await p.evaluate(()=>window.ready);return p;}
const b0=await launch(),p0=await open(b0);const {cues,duration}=await p0.evaluate(()=>({cues:window.CUES,duration:window.DURATION}));await b0.close();
writeFileSync('out/cues.json',JSON.stringify({cues,duration}));
const end=to||duration,first=Math.round(from*fps),last=Math.round(end*fps),n=last-first,per=Math.ceil(n/workers);const t0=Date.now();let done=0;
await Promise.all([...Array(workers)].map(async(_,w)=>{const a=first+w*per,z=Math.min(last,a+per);if(a>=z)return;
 const b=await launch(),p=await open(b);
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','15','-pix_fmt','yuv420p','-r',String(fps),`out/chunk-${String(w).padStart(2,'0')}.mp4`],{stdio:['pipe','inherit','inherit']});
 for(let f=a;f<z;f++){await p.evaluate(t=>window.renderAt(t),f/fps);const buf=await p.screenshot({type:'jpeg',quality:94});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));
  if(++done%60===0)console.log(`${done}/${n} frames, ${((Date.now()-t0)/done).toFixed(0)} ms/frame, eta ${((n-done)*(Date.now()-t0)/done/60000).toFixed(1)} min`);}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();}));
writeFileSync('out/chunks.txt',[...Array(workers)].map((_,w)=>`file 'chunk-${String(w).padStart(2,'0')}.mp4'`).join('\n')+'\n');
console.log('frames done in',((Date.now()-t0)/60000).toFixed(1),'min');srv.close();
