// Episode 02 footage: the blank studio, a Mermaid file typing into the source panel, Repo and Image modes, the draw.
import {chromium} from 'playwright-core';import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
const [base,theme,src,out]=process.argv.slice(2);mkdirSync(out+'/burst',{recursive:true});
const me={enabled:true,checkout:true,signIn:{github:true,email:false},siteKey:'',contact:'x',signedIn:true,account:{name:'N',email:'n@x',github:true,bonus:true},plan:'affogato',entitlements:{credits:25,edit:true,badge:false,repos:3,parallel:5},balance:9,expires:null,launch:{remaining:1,credits:2}};
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome'});
const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:2,colorScheme:theme});
await ctx.addInitScript(s=>{try{localStorage.setItem('aa-page-theme',s);localStorage.setItem('aa-tour-v1','done');}catch{}},theme);
const p=await ctx.newPage();p.on('pageerror',e=>console.log('pageerror',e.message));await p.route('**/api/me',r=>r.fulfill({json:me}));await p.route('**/api/events',r=>r.fulfill({json:{ok:true}}));
await p.goto(base+'/#studio');await p.waitForSelector('.studio-tabs',{timeout:30000});await p.waitForTimeout(800);
await p.screenshot({path:`${out}/empty.png`});
await p.getByRole('button',{name:/Bring your architecture/}).click();await p.waitForTimeout(700);
await p.screenshot({path:`${out}/panel.png`});
const text=readFileSync(src,'utf8'),ed=p.locator('.document-editor');
const cuts=[0.18,0.42,0.7,1];for(const [i,c] of cuts.entries()){await ed.fill(text.slice(0,Math.round(text.length*c)));await p.waitForTimeout(250);await p.screenshot({path:`${out}/type${i}.png`});}
// Repo and Image modes
await p.locator('.source-modes').getByText('Repo',{exact:true}).click();await p.waitForTimeout(400);
await p.getByPlaceholder('github.com/owner/repo').fill('github.com/acme/order-platform');await p.waitForTimeout(300);await p.screenshot({path:`${out}/repo.png`});
await p.locator('.source-modes').getByText('Image',{exact:true}).click();await p.waitForTimeout(500);await p.screenshot({path:`${out}/image.png`});
await p.locator('.source-modes').getByText('Paste',{exact:true}).click();await p.waitForTimeout(400);await ed.fill(text);await p.waitForTimeout(300);await p.screenshot({path:`${out}/ready.png`});
// The draw: a burst of real frames with their timestamps
await p.getByRole('button',{name:/Draw it · instant, free/}).click();const t0=Date.now(),times=[];
for(let i=0;Date.now()-t0<3200;i++){await p.screenshot({path:`${out}/burst/${String(i).padStart(3,'0')}.png`});times.push(Date.now()-t0);}
writeFileSync(`${out}/burst/times.json`,JSON.stringify(times));await p.waitForTimeout(800);await p.screenshot({path:`${out}/drawn.png`});
await b.close();console.log('ok',times.length);
