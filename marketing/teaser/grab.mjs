import {chromium} from 'playwright-core';import {serve} from './serve.mjs';
import {mkdirSync} from 'node:fs';const out=process.argv[2];mkdirSync(out,{recursive:true});const times=process.argv.slice(3).map(Number);const srv=await serve(8124);
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1920,height:1080}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
await p.goto('http://127.0.0.1:8124/index.html');const t0=Date.now();
try{await p.waitForFunction(()=>window.ready&&window.ready.then?true:false);await p.evaluate(()=>window.ready);}catch(e){console.log('init fail',e.message,errs);}
console.log('init ms',Date.now()-t0,errs.slice(0,5));
for(const t of times){const s=Date.now();await p.evaluate(t=>{for(let k=6;k>=0;k--)window.renderAt(Math.max(0,t-k/30));},t);await p.screenshot({path:`${out}/f-${t.toFixed(2)}.jpg`,type:'jpeg',quality:85});console.log(t,Date.now()-s,'ms');}
console.log(errs.slice(0,8).join('\n'));await b.close();srv.close();
