import {chromium} from '/Users/kshitijvatsa/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import {resolve} from 'node:path';
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const out='../outputs/isometry-library';const index=JSON.parse(await readFile('assets/isometry/index.json','utf8'));
const browser=await chromium.launch({headless:true,channel:'chrome'});const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('file://'+resolve(`${out}/index.html`));assert.equal(await page.locator('article:visible').count(),121);await page.getByRole('button',{name:'Dark',exact:true}).click();await page.getByRole('button',{name:'Active',exact:true}).click();assert((await page.locator('article .loop').first().getAttribute('href')).includes('dark-active'));
await page.getByRole('combobox',{name:'Category'}).selectOption('training');assert.equal(await page.locator('article:visible').count(),14);await page.getByRole('combobox',{name:'Category'}).selectOption('all');await page.getByRole('textbox',{name:'Search components'}).fill('voice');assert.equal(await page.locator('article:visible').count(),1);
await page.getByRole('button',{name:'Pause loops'}).click();assert((await page.locator('article:visible img').getAttribute('src')).startsWith('svg/'));await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>document.querySelector('#motion').disabled);assert(await page.getByRole('button',{name:'Play loops'}).isDisabled());await page.emulateMedia({reducedMotion:'no-preference'});await page.getByRole('textbox',{name:'Search components'}).fill('');await page.getByRole('button',{name:'Active',exact:true}).click();await page.screenshot({path:`${out}/gallery-dark.png`});await page.getByRole('button',{name:'Dark',exact:true}).click();await page.screenshot({path:`${out}/gallery-light.png`});
// Inspect the actual SMIL animated values, not the presence of animation tags.
const motionChecks=[];
for(const state of ['light','dark','light-active','dark-active']){
 const svgs=await Promise.all(index.icons.map(i=>readFile(`assets/isometry/animated/${state}/${i.id}.svg`,'utf8')));
 await page.setContent(svgs.map((svg,i)=>`<div data-test="${index.icons[i].id}">${svg}</div>`).join(''));
 const checks=await page.evaluate(()=>[...document.querySelectorAll('[data-test]')].map(host=>{
  const svg=host.querySelector('svg');svg.pauseAnimations();
  const signature=()=>[...svg.querySelectorAll('animate,animateTransform')].map(a=>{const e=a.parentElement,css=getComputedStyle(e),m=e.getCTM();return [a.getAttribute('attributeName'),css.opacity,css.d,css.strokeDashoffset,m&&[m.a,m.b,m.c,m.d,m.e,m.f],...['cx','cy','r'].map(k=>e[k]?.animVal?.value)].join('|')}).join('\n');
  const times=new Set([0.15,.7,1.3,2.2,3.1]);for(const a of svg.querySelectorAll('animate,animateTransform'))for(const key of (a.getAttribute('keyTimes')||'0;0.5;1').split(';'))times.add(parseFloat(a.getAttribute('begin')||'0')+Number(key)*parseFloat(a.getAttribute('dur'))+.001);const samples=[...times].map(t=>{svg.setCurrentTime(t);return signature()});return {id:host.dataset.test,moves:new Set(samples).size>1};
 }));motionChecks.push(...checks.map(c=>({...c,state})));
}
assert(motionChecks.every(c=>c.moves),JSON.stringify(motionChecks.filter(c=>!c.moves)));
// Inline loops share the exported diagram clock; pause and reduced motion work there too.
await page.goto('file://'+resolve(`${out}/integration-animated.html`));await page.getByRole('button',{name:'Pause animation'}).click();assert(await page.locator('svg').evaluate(s=>s.animationsPaused()));await page.getByRole('button',{name:'Play animation'}).click();assert(!(await page.locator('svg').evaluate(s=>s.animationsPaused())));await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.locator('.aa-icon-loop').first().evaluate(e=>getComputedStyle(e).display),'none');assert.equal(await page.locator('.aa-icon-still').first().evaluate(e=>getComputedStyle(e).display),'inline');await page.emulateMedia({reducedMotion:'no-preference'});await page.screenshot({path:`${out}/diagram-integration.png`,fullPage:true});
assert.deepEqual(errors,[]);await writeFile(`${out}/browser-validation.json`,JSON.stringify({animatedVariantsWithChangingValues:motionChecks.length,galleryControls:true,diagramPause:true,reducedMotion:true,pageErrors:errors},null,2));console.log('484 animated variants change in Chrome; gallery, diagram pause and reduced motion passed.');await browser.close();
