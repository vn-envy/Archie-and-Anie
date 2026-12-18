/** After npm run build, run with CHROME and PW_ROOT as for check:switches:browser.
 * Local built Worker and D1 only. The open-checkout control uses the Dodo fixture. */
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {intents} from '../lib/commerce/features.ts';
import {anthropicMock} from './anthropic-mock.ts';
import {boot,dodoMock,dodoVars,person} from './switch-worker.ts';

const require=createRequire(path.join(process.env.PW_ROOT||process.cwd(),'package.json'));
const {chromium}=require('playwright-core');
const out='.wrangler/check-waitlist';
mkdirSync(out,{recursive:true});
const desktop={width:1440,height:940},mobile={width:390,height:844};
const button=(root,name)=>root.getByRole('button',{name,exact:true});
const shot=(page,name)=>page.screenshot({path:out+'/'+name+'.png',animations:'disabled'});
const waitForPost=(page,route)=>page.waitForResponse(r=>new URL(r.url()).pathname===route&&r.request().method()==='POST');
const join='Join the waitlist';
const claude=await anthropicMock();
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'});

async function verify(checkout){
 const dodo=dodoMock();
 const worker=await boot({port:8891,claude,mocks:{dodo},vars:{
  ...dodoVars(dodo),PAYMENTS_ENABLED:'true',CHECKOUT_ENABLED:String(checkout),
  GITHUB_CLIENT_ID:'mock-id',GITHUB_CLIENT_SECRET:'mock-secret',
 }});
 const espresso=await person(worker,{account:true,email:'espresso@example.test'});
 const sales=[],signups=[];
 const count=()=>worker.db.prepare('SELECT COUNT(*) AS n FROM waitlist').first('n');
 async function visit(name,viewport,who,test){
  const ctx=await browser.newContext({viewport,reducedMotion:'reduce',hasTouch:viewport===mobile});
  if(who)await ctx.addCookies([{name:'aa-wallet-local',value:who.token,domain:'127.0.0.1',path:'/',httpOnly:true,sameSite:'Strict'}]);
  await ctx.addInitScript(light=>{
   localStorage.setItem('aa-tour-v1','done');
   if(light)localStorage.setItem('aa-page-theme','light');
  },viewport===mobile);
  await ctx.route(url=>url.origin!==worker.origin,r=>r.abort());
  const page=await ctx.newPage(),errors=[];
  page.setDefaultTimeout(25000);
  page.on('pageerror',e=>errors.push(e.message));
  ctx.on('request',r=>{
   const url=new URL(r.url());
   if(url.pathname==='/api/subscribe'||url.hostname.endsWith('.dodopayments.com'))sales.push(url.pathname);
   if(url.pathname==='/api/waitlist')signups.push(r.method());
  });
  try{
   const me=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/me');
   await page.goto(worker.origin,{waitUntil:'domcontentloaded'});
   const account=await (await me).json();
   assert.deepEqual([account.plans,account.checkout,account.signedIn,account.plan],[true,checkout,!!who,'espresso']);
   await page.locator('.coffee-latte').waitFor();
   await test(page);
   assert.deepEqual(errors,[]);
   console.log('PASS',name,viewport.width+'px');
  }catch(e){
   await shot(page,'failed-'+name).catch(()=>{});
   throw e;
  }finally{await ctx.close();}
 }

 async function submit(page,name,expected,retry=false){
  const box=page.locator('.waitlist-dialog'),input=box.locator('input[type=email]');
  await input.waitFor();
  assert.ok(await box.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().width<=innerWidth));
  assert.equal(await page.locator('.upg-buy').count(),0);
  assert.equal(await input.inputValue(),expected.source==='pricing'?'':expected.email);
  const kicker=await box.locator('.waitlist-kicker').textContent();
  assert.ok(kicker.toLowerCase().startsWith(expected.tier));
  if(expected.interval)assert.ok(kicker.includes(expected.interval==='year'?'Annual':'Monthly'));
  if(expected.source==='studio')assert.equal(await box.locator('.upg-title').textContent(),intents[expected.intent].title);
  const before=await count();
  await input.fill(expected.email);
  await shot(page,name);
  const send=async()=>{
   const [result]=await Promise.all([waitForPost(page,'/api/waitlist'),button(box,join).click()]);
   assert.deepEqual(result.request().postDataJSON(),expected);
   return result;
  };
  if(retry){
   await page.route('**/api/waitlist',r=>r.fulfill({status:503,json:{error:'Try again later.'}}),{times:1});
   assert.equal((await send()).status(),503);
   await box.getByRole('alert').waitFor();
   assert.equal(await input.inputValue(),expected.email);
   assert.equal(await count(),before);
   await shot(page,name+'-retry');
  }
  const response=await send();
  assert.equal(response.status(),200);
  assert.deepEqual(await response.json(),{ok:true});
  await box.getByText(/You’re on the list/).waitFor();
  assert.equal(await count(),before+1);
  const stored=await worker.db.prepare('SELECT email,tier,interval,intent,source FROM waitlist WHERE email=? AND intent=?')
   .bind(expected.email,expected.intent).first();
  assert.deepEqual(stored,{...expected,interval:expected.interval??''});
  await shot(page,name+'-success');
  await button(box,'Done').click();
  await box.waitFor({state:'hidden'});
 }

 try{
  if(!checkout){
   for(const [tier,interval,viewport] of [['latte','year',desktop],['affogato','month',mobile]]){
    await visit('pricing-'+tier,viewport,null,async page=>{
     const billing=page.getByRole('group',{name:'Billing',exact:true});
     if(interval==='month')await button(billing,'Monthly').click();
     const choice=page.locator('.coffee-'+tier+' .coffee-choose');
     assert.equal((await choice.textContent()).trim(),join);
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
     await choice.scrollIntoViewIfNeeded();
     await shot(page,'pricing-'+tier);
     const before=signups.length;
     await choice.click();
     await page.locator('.waitlist-dialog').waitFor();
     const box=page.locator('.waitlist-dialog');
     await box.locator('input[type=email]').fill('invalid');
     await button(box,join).click();
     assert.equal(await box.locator('input:invalid').count(),1);
     await page.keyboard.press('Escape');
     await box.waitFor({state:'hidden'});
     assert.equal(signups.length,before,'opening, invalid email and dismissal must not sign up');
     await choice.click();
     await submit(page,'guest-'+tier,{email:tier+'@example.test',tier,interval,source:'pricing',intent:'plan'},tier==='latte');
     assert.match(await billing.locator('[aria-pressed=true]').textContent(),interval==='month'?/^Monthly/:/^Annual/);
    });
   }
   await visit('espresso',desktop,espresso,async page=>{
    await button(page.locator('.v3-footer'),'Your wallet').click();
    await button(page.locator('.account-dialog'),join).click();
    const choice={email:espresso.email,tier:'latte',interval:null};
    await submit(page,'account',{...choice,source:'account',intent:'plan'});
    await page.keyboard.press('Escape');
    await page.locator('.account-dialog').waitFor({state:'hidden'});
    await page.goto(worker.origin+'/#studio');
    await page.locator('.studio-tabs').waitFor();
    if(!await page.locator('.document-editor').isVisible())await button(page,'Source document').click();
    await button(page,'Order flow').click();
    await page.locator('.editor-art [data-node]').nth(7).waitFor();
    const edit=page.locator('[data-tour="edit"]');
    for(const [intent,control] of [
     ['edit',edit],['customize',button(page,'Customize')],
     ['badge',page.getByRole('menuitem',{name:/Remove the badge/})],
     ['tabs',page.locator('.studio-tab-new')],
    ]){
     if(intent==='badge')await button(page,'Download').click();
     await control.click();
     await submit(page,intent,{...choice,source:'studio',intent});
     assert.notEqual(await edit.getAttribute('aria-pressed'),'true');
     assert.equal(await page.locator('#editor-properties').isVisible(),false);
     assert.equal(await page.locator('.studio-tab').count(),1);
     assert.equal(await page.locator('.editor-art [data-node]').count(),8);
    }
   });
   assert.deepEqual(sales,[]);
   assert.equal(dodo.checkouts.size,0);
   assert.deepEqual(signups,Array(8).fill('POST')); // Two guests, one failed attempt, account and four gates.
   assert.equal(await count(),7);
  }else{
   await visit('open-checkout',desktop,espresso,async page=>{
    const home=page.locator('#v3-pricing');
    await button(home,'Choose Latte').click();
    const wallet=page.locator('.account-dialog');
    await button(wallet,'Choose Latte').waitFor();
    assert.equal(await page.locator('.waitlist-dialog').count(),0);
    const result=waitForPost(page,'/api/subscribe');
    await button(wallet,'Choose Latte').click();
    assert.equal((await result).status(),200);
    await wallet.getByRole('link',{name:/Open secure checkout/}).waitFor();
    await shot(page,'open-checkout');
   });
   assert.deepEqual(sales,['/api/subscribe']);
   assert.equal(dodo.checkouts.size,1);
   assert.deepEqual(signups,[]);
   assert.equal(await count(),0);
  }
  assert.deepEqual(worker.unexpected(),[]);
 }finally{await worker.dispose();}
}

try{
 await verify(false);
 await verify(true);
}finally{await browser.close();claude.close();}
