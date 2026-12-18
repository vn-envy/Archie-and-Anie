/** Run after npm run build with CHROME and PW_ROOT set as for check:switches:browser.
 * Uses the actual browser, Worker and D1, including the session and plan checks.
 * The model and billing endpoints are local fixtures. */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,readFileSync} from 'node:fs';
import path from 'node:path';
import {anthropicMock} from './anthropic-mock.ts';
import {boot,dodoMock,dodoVars,person} from './switch-worker.ts';

const require=createRequire(path.join(process.env.PW_ROOT||process.cwd(),'package.json'));
const {chromium}=require('playwright-core');
const out='.wrangler/check-captions';
mkdirSync(out,{recursive:true});
const model='gpt-6.3-astra-test',dodo=dodoMock(),claude=await anthropicMock(),requests=[];
const w=await boot({
 port:8874,claude,
 vars:{...dodoVars(dodo),PAYMENTS_ENABLED:'true',CHECKOUT_ENABLED:'false',GITHUB_CLIENT_ID:'mock-id',
  GITHUB_CLIENT_SECRET:'mock-secret',ASTRA_MODEL:model,ASTRA_MAX_INPUT_USD_PER_MILLION:'4',ASTRA_OUTPUT_USD_PER_MILLION:'5'},
 mocks:{dodo,luna:body=>{
  const steps=JSON.parse(body.input);
  requests.push(steps);
  if(requests.length===1)return Response.json({error:'test outage'},{status:503});
  const lines=steps.map(s=>'Draft for '+s.label);
  return Response.json({model,status:'completed',usage:{input_tokens:100,output_tokens:50},
   output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({lines})}]}]});
 }},
});
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'});
try {
 for(const tier of ['espresso','latte','affogato']){
  const who=await person(w,tier==='espresso'?{account:true}:{tier});
  const viewport=tier==='affogato'?{width:390,height:844}:{width:1440,height:940};
  const ctx=await browser.newContext({viewport,reducedMotion:'reduce'});
  await ctx.addCookies([{name:'aa-wallet-local',value:who.token,domain:'127.0.0.1',path:'/',httpOnly:true,sameSite:'Strict'}]);
  await ctx.addInitScript(()=>localStorage.setItem('aa-tour-v1','done'));
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>void d.accept());
  await page.route(url=>url.origin!==w.origin,route=>route.abort());
  const btn=name=>page.getByRole('button',{name,exact:true});
  page.setDefaultTimeout(35000);
  try {
   const me=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/me');
   const home=await page.goto(w.origin,{waitUntil:'domcontentloaded'});
   assert.equal(home.status(),200);
   const account=await (await me).json();
   assert.equal(account.plan,tier);
   assert.ok(account.narration&&account.plans&&!account.checkout);
   await page.locator('.coffee-latte').waitFor();
   for(const plan of ['latte','affogato']){
    assert.match(await page.locator('.coffee-'+plan).innerText(),/GPT-6.3 Astra/);
    const choice=page.locator('.coffee-'+plan+' .coffee-choose');
    const canJoin=tier==='espresso'||tier==='latte'&&plan==='affogato';
    assert.equal(await choice.isEnabled(),canJoin);
    if(canJoin)assert.equal(await choice.innerText(),'Join the waitlist');
   }
   await page.goto(w.origin+'/#studio');
   await page.locator('.studio-tabs').waitFor();
   if(!await page.locator('.document-editor').isVisible())await btn('Source document').click();
   await btn('Order flow').click();
   await page.locator('.editor-art [data-node]').nth(7).waitFor();
   await btn('Download').click();
   await page.getByRole('menuitem',{name:'Script & captions'}).click();
   const box=page.locator('.caption-dialog'),lines=page.locator('.caption-list textarea');
   await lines.first().waitFor();
   assert.equal(await lines.count(),5);
   const manual='Internal edit & notes';
   await lines.first().fill(manual);
   if(tier==='espresso'){
    assert.equal(await btn('Draft script').count(),0);
    assert.equal(await btn('See plans').count(),0);
    await box.getByRole('button',{name:'Join the waitlist'}).click();
    const waitlist=page.locator('.waitlist-dialog');
    await waitlist.waitFor();
    assert.match(await waitlist.innerText(),/Write for your audience/);
    await page.keyboard.press('Escape');
    await waitlist.waitFor({state:'hidden'});
    assert.equal(await lines.first().inputValue(),manual);
    assert.equal(requests.length,0);
   }else{
    const audience=page.getByLabel('Audience',{exact:true});
    assert.deepEqual(await audience.locator('option').allTextContents(),['General audience','Engineering team','Leadership']);
    if(tier==='latte'){
     await btn('Draft script').click();
     await box.getByRole('alert').waitFor();
     assert.equal(await lines.first().inputValue(),manual);
    }
    for(const option of ['technical','executive','general']){
     await audience.selectOption(option);
     await btn('Draft script').click();
     await btn('Undo draft').waitFor();
     assert.equal(await lines.first().inputValue(),'Draft for Storefront');
     assert.equal(await lines.last().inputValue(),'Draft for Inventory');
     assert.equal(requests.at(-1).length,5);
     assert.ok(!JSON.stringify(requests.at(-1)).includes(manual));
     await btn('Undo draft').click();
     assert.equal(await lines.first().inputValue(),manual);
    }
   }
   assert.ok(await box.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   await page.screenshot({path:out+'/'+tier+'.png'});
   const file=page.waitForEvent('download');
   await btn('SRT').click();
   const srt=readFileSync(await (await file).path(),'utf8');
   assert.ok(srt.includes(manual)&&srt.includes('00:00:02,500 --> 00:00:07,850'));
   await btn('Use captions in video').click();
   const toggle=page.getByRole('checkbox',{name:/Show captions in video/});
   await toggle.waitFor();
   assert.ok(await toggle.isChecked());
   await page.getByRole('radio',{name:/Vertical/}).click();
   await btn('Edit script & download timed captions').click();
   assert.equal(await lines.first().inputValue(),manual);
   await btn('Use captions in video').click();
   assert.equal(await page.getByRole('radio',{name:/Vertical/}).getAttribute('aria-checked'),'true');
   await toggle.uncheck();
   assert.equal(await toggle.isChecked(),false);
   assert.deepEqual(errors,[]);
   console.log('PASS',tier,viewport.width,'px, paused checkout, order flow, captions, download, video round trip');
  } catch(e) {
   await page.screenshot({path:out+'/failed-'+tier+'.png'}).catch(()=>{});
   throw e;
  } finally {await ctx.close();}
 }
 assert.deepEqual(w.unexpected(),[]);
 assert.equal(requests.length,7);
} finally {await browser.close();await w.dispose();claude.close();}
