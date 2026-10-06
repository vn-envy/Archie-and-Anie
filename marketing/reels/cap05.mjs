// Episode 05 footage: five studio tabs, each drawn from a real source, hopping between them, renaming one in its tab.
import {chromium} from 'playwright-core';import {readFileSync,mkdirSync} from 'node:fs';
const [base,theme,srcDir,out]=process.argv.slice(2);mkdirSync(out,{recursive:true});
const me={enabled:true,checkout:true,signIn:{github:true,email:false},siteKey:'',contact:'x',signedIn:true,account:{name:'N',email:'n@x',github:true,bonus:true},plan:'affogato',entitlements:{credits:25,edit:true,badge:false,repos:3,parallel:5},balance:9,expires:null,launch:{remaining:1,credits:2}};
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome'});
const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:2,colorScheme:theme});
await ctx.addInitScript(s=>{try{localStorage.setItem('aa-page-theme',s);localStorage.setItem('aa-tour-v1','done');}catch{}},theme);
const p=await ctx.newPage();p.on('pageerror',e=>console.log('pageerror',e.message));await p.route('**/api/me',r=>r.fulfill({json:me}));await p.route('**/api/events',r=>r.fulfill({json:{ok:true}}));
await p.goto(base+'/#studio');await p.waitForSelector('.studio-tabs',{timeout:30000});await p.waitForTimeout(600);
const shut=async()=>{const c=p.locator('button[aria-label="Close library"]:visible');if(await c.count()){await c.first().click();await p.waitForTimeout(450);}};
const files=['1.archie','2.mmd','3.yml','4.mmd','5.mmd'];
for(const [i,f] of files.entries()){
 if(i){await p.getByRole('button',{name:'New diagram tab'}).click();await p.waitForTimeout(700);await p.screenshot({path:`${out}/newtab${i}.png`});}
 const panel=p.locator('[role=tabpanel]:visible, #studio-tab-panel').last();
 if(!(await p.locator('.document-editor:visible').count())){await p.locator('button:visible',{hasText:/Bring your architecture/}).first().click();await p.waitForTimeout(400);}
 await p.locator('.document-editor:visible').fill(readFileSync(`${srcDir}/${f}`,'utf8'));await p.waitForTimeout(200);
 await p.locator('button:visible',{hasText:/Draw it · instant, free/}).first().click();
 await p.waitForSelector('.editor-canvas:visible svg [data-node]');await p.waitForTimeout(600);const close=p.locator('button[aria-label="Close library"]:visible');if(await close.count())await close.first().click();await p.waitForTimeout(500);await p.screenshot({path:`${out}/drawn${i}.png`});
}
for(const [i,n] of [[1,'Payments'],[2,'Blog stack'],[4,'Support bot']]){await p.locator('[role=tab]').nth(i).dblclick();await p.waitForTimeout(200);await p.locator('.studio-tab-input').fill(n);await p.keyboard.press('Enter');await p.waitForTimeout(200);}
await p.waitForTimeout(4000);await shut();await p.screenshot({path:`${out}/five.png`});
// hop back through the tabs
for(let i=0;i<5;i++){await p.locator('[role=tab]').nth(i).click();await p.waitForTimeout(400);await shut();await p.screenshot({path:`${out}/hop${i}.png`});}
// rename tab 4 in place
await p.locator('[role=tab]').nth(3).click();await p.waitForTimeout(400);await shut();const t=p.locator('[role=tab]').nth(3);await t.dblclick();await p.waitForTimeout(300);
const name='Analytics pipeline';for(let k=0;k<=name.length;k+=4){await p.locator('.studio-tab-input').fill(name.slice(0,k));await p.waitForTimeout(80);await p.screenshot({path:`${out}/rename${String(k).padStart(2,'0')}.png`});}
await p.locator('.studio-tab-input').fill(name);await p.keyboard.press('Enter');await p.waitForTimeout(400);await p.screenshot({path:`${out}/renamed.png`});
await p.locator('.studio-tab-new').hover();await p.waitForTimeout(600);await p.screenshot({path:`${out}/full.png`});
await b.close();console.log('ok');
