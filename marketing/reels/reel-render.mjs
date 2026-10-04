// node reel-render.mjs <reelsDir> <episode.json> <outDir> [times]
import {chromium} from 'playwright-core';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
const [dir,epPath,outDir,only]=process.argv.slice(2),fps=30,ep=JSON.parse(readFileSync(epPath,'utf8'));
mkdirSync(outDir,{recursive:true});
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome'});
const p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
p.on('pageerror',e=>console.log('pageerror',e.message));
await p.goto(`file://${dir}/reel.html?theme=${ep.theme}&mark=${encodeURIComponent(`file://${dir}/archie-anie-${ep.theme}-static.svg`)}`);
const info=await p.evaluate(e=>window.load(e),ep);writeFileSync(`${outDir}/timeline.json`,JSON.stringify(info));
const frames=only?only.split(',').map(Number):[...Array(Math.round(info.duration*fps)).keys()];
for(const i of frames){await p.evaluate(t=>window.render(t),only?i:i/fps);await p.screenshot({path:`${outDir}/${only?'t'+i:String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:94});}
await b.close();console.log('done',frames.length,info.duration);
