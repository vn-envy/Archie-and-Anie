// Episode 03 footage: the Download menu, the video dialog's formats and shapes, export progress, real exports per shape.
import {chromium} from 'playwright-core';import {readFileSync,mkdirSync} from 'node:fs';
const [base,theme,src,out]=process.argv.slice(2);mkdirSync(out,{recursive:true});
const me={enabled:true,checkout:true,signIn:{github:true,email:false},siteKey:'',contact:'x',signedIn:true,account:{name:'N',email:'n@x',github:true,bonus:true},plan:'affogato',entitlements:{credits:25,edit:true,badge:false,repos:3,parallel:5},balance:9,expires:null,launch:{remaining:1,credits:2}};
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome'});
const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:2,colorScheme:theme,acceptDownloads:true});
await ctx.addInitScript(s=>{try{localStorage.setItem('aa-page-theme',s);localStorage.setItem('aa-tour-v1','done');}catch{}},theme);
const p=await ctx.newPage();p.on('pageerror',e=>console.log('pageerror',e.message));await p.route('**/api/me',r=>r.fulfill({json:me}));await p.route('**/api/events',r=>r.fulfill({json:{ok:true}}));
await p.goto(base+'/#studio');await p.waitForSelector('.studio-tabs',{timeout:30000});
await p.getByRole('button',{name:/Bring your architecture/}).click();await p.waitForTimeout(400);
await p.locator('.document-editor').fill(readFileSync(src,'utf8'));await p.getByRole('button',{name:/Draw it · instant, free/}).click();
await p.waitForSelector('.editor-canvas svg [data-node]');await p.waitForTimeout(4500); // let the toast clear
const open=async()=>{await p.locator('.editor-floating-actions [aria-label="Download"]').click();await p.waitForTimeout(350);};
await open();await p.screenshot({path:`${out}/menu.png`});
await p.getByText('Video · MP4 or GIF').click();await p.waitForTimeout(600);
const shape=async n=>{await p.getByRole('radio',{name:new RegExp(n)}).click();await p.waitForTimeout(250);};
for(const [i,n] of ['Landscape','Square','Portrait','Vertical'].entries()){await shape(n);await p.screenshot({path:`${out}/shape${i}.png`});}
await p.getByRole('radio',{name:/GIF/}).click();await p.waitForTimeout(250);await p.screenshot({path:`${out}/gif.png`});
await p.getByRole('radio',{name:/MP4/}).click();await p.waitForTimeout(250);
async function exportShape(n,file,shots){await shape(n);const dl=p.waitForEvent('download',{timeout:900000});await p.getByRole('button',{name:/^Create MP4/}).click();
 if(shots)for(let i=0;i<6;i++){await p.waitForTimeout(i?5000:1200);await p.screenshot({path:`${out}/progress${i}.png`});}
 const d=await dl;await d.saveAs(`${out}/${file}`);await p.waitForTimeout(800);
 if(!(await p.getByRole('button',{name:/^Create MP4/}).isVisible().catch(()=>false))){await open();await p.getByText('Video · MP4 or GIF').click();await p.waitForTimeout(600);}}
await exportShape('Landscape','export-16x9.mp4',true);console.log('16:9');
await exportShape('Square','export-1x1.mp4');console.log('1:1');
await exportShape('Portrait','export-4x5.mp4');console.log('4:5');
await b.close();console.log('ok');
