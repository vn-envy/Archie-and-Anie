// Films the real studio: draws a source, takes hi-DPI screenshots of named states, exports a real video.
// node reel-capture.mjs <base> <theme> <source.archie> <outDir> [preset=9:16] [shots=1]
import {chromium} from 'playwright-core';
import {readFileSync,mkdirSync} from 'node:fs';
const [base,theme,src,out,preset='9:16',shots='1']=process.argv.slice(2);mkdirSync(out,{recursive:true});
const me={enabled:true,checkout:true,signIn:{github:true,email:false},siteKey:'',contact:'x',signedIn:true,account:{name:'N',email:'n@x',github:true,bonus:true},plan:'affogato',entitlements:{credits:25,edit:true,badge:false,repos:3,parallel:5},balance:9,expires:null,launch:{remaining:1,credits:2}};
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome'});
const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:2,colorScheme:theme,acceptDownloads:true});
await ctx.addInitScript(s=>{try{localStorage.setItem('aa-page-theme',s);localStorage.setItem('aa-tour-v1','done');}catch{}},theme);
const p=await ctx.newPage();p.on('pageerror',e=>console.log('pageerror',e.message));await p.route('**/api/me',r=>r.fulfill({json:me}));await p.route('**/api/events',r=>r.fulfill({json:{ok:true}}));
await p.goto(base+'/#studio');await p.waitForSelector('.studio-tabs',{timeout:30000});
if(shots==='1')await p.screenshot({path:`${out}/studio-empty-${theme}.png`});
await p.getByRole('button',{name:/Bring your architecture/}).click();await p.waitForTimeout(400);
await p.locator('.document-editor').fill(readFileSync(src,'utf8'));
if(shots==='1')await p.screenshot({path:`${out}/studio-source-${theme}.png`});
await p.getByRole('button',{name:/Draw it · instant, free/}).click();
await p.waitForSelector('.editor-canvas svg [data-node]');await p.waitForTimeout(1200);
if(shots==='1')await p.screenshot({path:`${out}/studio-diagram-${theme}.png`});
await p.locator('.editor-floating-actions [aria-label="Download"]').click();await p.waitForTimeout(300);
if(shots==='1')await p.screenshot({path:`${out}/studio-download-${theme}.png`});
await p.getByText('Video · MP4 or GIF').click();await p.waitForTimeout(500);
await p.getByRole('radio',{name:new RegExp(preset==='9:16'?'Vertical':preset==='4:5'?'Portrait':preset==='1:1'?'Square':'Landscape')}).click();await p.waitForTimeout(300);
if(shots==='1')await p.screenshot({path:`${out}/studio-video-${theme}.png`});
const dl=p.waitForEvent('download',{timeout:900000});await p.getByRole('button',{name:/^Create MP4/}).click();const d=await dl;await d.saveAs(`${out}/export-${preset.replace(':','x')}-${theme}.mp4`);
await b.close();console.log('saved');
