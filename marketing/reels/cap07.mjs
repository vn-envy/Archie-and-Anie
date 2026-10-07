// Episode 07 footage: the HTML presentation export, playing full screen and stepped like slides, plus the share kit.
import {chromium} from 'playwright-core';import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
const [base,theme,src,out]=process.argv.slice(2);mkdirSync(out+'/cast',{recursive:true});
const me={enabled:true,checkout:true,signIn:{github:true,email:false},siteKey:'',contact:'x',signedIn:true,account:{name:'N',email:'n@x',github:true,bonus:true},plan:'affogato',entitlements:{credits:25,edit:true,badge:false,repos:3,parallel:5},balance:9,expires:null,launch:{remaining:1,credits:2}};
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome',args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:2,colorScheme:theme,acceptDownloads:true});
await ctx.addInitScript(s=>{try{localStorage.setItem('aa-page-theme',s);localStorage.setItem('aa-tour-v1','done');}catch{}},theme);
const p=await ctx.newPage();p.on('pageerror',e=>console.log('pageerror',e.message));await p.route('**/api/me',r=>r.fulfill({json:me}));await p.route('**/api/events',r=>r.fulfill({json:{ok:true}}));
await p.goto(base+'/#studio');await p.waitForSelector('.studio-tabs',{timeout:30000});
await p.getByRole('button',{name:/Bring your architecture/}).click();await p.waitForTimeout(400);
await p.locator('.document-editor').fill(readFileSync(src,'utf8'));await p.getByRole('button',{name:/Draw it · instant, free/}).click();
await p.waitForSelector('.editor-canvas svg [data-node]');await p.waitForTimeout(4500);
const c=p.locator('button[aria-label="Close library"]:visible');if(await c.count())await c.first().click();
await p.locator('.editor-floating-actions [aria-label="Download"]').click();await p.waitForTimeout(400);
await p.getByText('Animation · HTML').hover();await p.waitForTimeout(300);await p.screenshot({path:`${out}/menu.png`});
const dl=p.waitForEvent('download');await p.getByText('Animation · HTML').click();const d=await dl;await d.saveAs(`${out}/presentation.html`);await p.waitForTimeout(600);
await p.getByRole('button',{name:'Share'}).first().click();await p.waitForTimeout(2200);await p.screenshot({path:`${out}/share.png`});
// The exported presentation, on its own
const q=await ctx.newPage();await q.goto('file://'+out+'/presentation.html');await q.waitForTimeout(1200);await q.screenshot({path:`${out}/pres0.png`});
const cdp=await ctx.newCDPSession(q);const times=[];let n=0;
cdp.on('Page.screencastFrame',async f=>{const i=n++;writeFileSync(`${out}/cast/${String(i).padStart(4,'0')}.jpg`,Buffer.from(f.data,'base64'));times.push(f.metadata.timestamp);await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{});});
await cdp.send('Page.startScreencast',{format:'jpeg',quality:92,maxWidth:2880,maxHeight:1800});await q.waitForTimeout(16000);await cdp.send('Page.stopScreencast');writeFileSync(`${out}/cast/times.json`,JSON.stringify(times));
await q.getByRole('button',{name:'Story'}).click().catch(()=>{});await q.waitForTimeout(400);
for(let i=0;i<5;i++){await q.getByRole('button',{name:'Next component'}).click().catch(e=>console.log('next',e.message));await q.waitForTimeout(1600);await q.screenshot({path:`${out}/step${i}.png`});}
await b.close();console.log('ok',n);
