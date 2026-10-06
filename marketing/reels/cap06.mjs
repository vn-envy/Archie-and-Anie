// Episode 06 footage: the component library, the four component styles applied to one diagram, an isometric close-up.
import {chromium} from 'playwright-core';import {readFileSync,mkdirSync} from 'node:fs';
const [base,theme,src,out]=process.argv.slice(2);mkdirSync(out,{recursive:true});
const me={enabled:true,checkout:true,signIn:{github:true,email:false},siteKey:'',contact:'x',signedIn:true,account:{name:'N',email:'n@x',github:true,bonus:true},plan:'affogato',entitlements:{credits:25,edit:true,badge:false,repos:3,parallel:5},balance:9,expires:null,launch:{remaining:1,credits:2}};
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome'});
const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:2,colorScheme:theme});
await ctx.addInitScript(s=>{try{localStorage.setItem('aa-page-theme',s);localStorage.setItem('aa-tour-v1','done');}catch{}},theme);
const p=await ctx.newPage();p.on('pageerror',e=>console.log('pageerror',e.message));await p.route('**/api/me',r=>r.fulfill({json:me}));await p.route('**/api/events',r=>r.fulfill({json:{ok:true}}));
await p.goto(base+'/#studio');await p.waitForSelector('.studio-tabs',{timeout:30000});
await p.getByRole('button',{name:/Bring your architecture/}).click();await p.waitForTimeout(400);
await p.locator('.document-editor').fill(readFileSync(src,'utf8'));await p.getByRole('button',{name:/Draw it · instant, free/}).click();
await p.waitForSelector('.editor-canvas svg [data-node]');await p.waitForTimeout(4500);
const shut=async()=>{const c=p.locator('button[aria-label="Close library"]:visible');if(await c.count()){await c.first().click();await p.waitForTimeout(400);}};await shut();
await p.screenshot({path:`${out}/drawn.png`});
await p.getByRole('button',{name:'Component library'}).click();await p.waitForTimeout(700);await p.screenshot({path:`${out}/library0.png`});
const lib=p.locator('#editor-library');for(let i=1;i<=3;i++){await lib.evaluate((el,i)=>{const s=[...el.querySelectorAll('*')].find(n=>n.scrollHeight>n.clientHeight+20&&getComputedStyle(n).overflowY!=='visible');if(s)s.scrollTop=i*520;},i);await p.waitForTimeout(350);await p.screenshot({path:`${out}/library${i}.png`});}
await shut();
await p.locator('#editor-settings-toggle').click();await p.waitForTimeout(700);
const labels=['Colour on light','Colour on dark','Ink on paper','Ink on dark'];
for(const [i,l] of labels.entries()){const it=p.getByRole('radio',{name:l}).or(p.getByLabel(l)).first();await it.scrollIntoViewIfNeeded();await it.click();await p.waitForTimeout(700);await p.screenshot({path:`${out}/style${i}.png`});}
await p.getByRole('radio',{name:'Colour on light'}).or(p.getByLabel('Colour on light')).first().click();await p.waitForTimeout(400);
await p.keyboard.press('Escape');await p.waitForTimeout(400);await p.locator('.editor-canvas').click({position:{x:5,y:5}}).catch(()=>{});await p.keyboard.press('Escape');await p.waitForTimeout(300);
for(let i=0;i<3;i++){await p.getByRole('button',{name:/Zoom in/i}).first().click().catch(()=>{});await p.waitForTimeout(250);}
await p.waitForTimeout(600);await p.screenshot({path:`${out}/zoom.png`});
await b.close();console.log('ok');
