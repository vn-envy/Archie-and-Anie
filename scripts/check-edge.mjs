import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {edgeWrapper,HSTS} from './edge-wrapper.mjs';

/** The custom-domain wrapper deploy.mjs writes, run around a stub app: production sends http to https in one 301
 *  (www included) and adds HSTS to every response; other environments only fold www. Nothing is deployed. */
const dir=mkdtempSync(path.join(tmpdir(),'aa-edge-'));let checks=0;
try{
 writeFileSync(path.join(dir,'package.json'),'{"type":"module"}');
 writeFileSync(path.join(dir,'app.js'),`export const Marker=1;export default {async fetch(request){const u=new URL(request.url);if(u.pathname==='/redirect')return Response.redirect('https://archieanie.app/next',302);if(u.pathname==='/hsts')return new Response('x',{headers:{'Strict-Transport-Security':'max-age=1'}});return new Response('app:'+u.protocol+u.host+u.pathname,{headers:{'X-App':'1'}});}};`);
 for(const secure of [true,false]){
  const file=path.join(dir,`edge-${secure}.js`);writeFileSync(file,edgeWrapper('app.js',secure));
  const mod=await import(file),edge=mod.default,go=(url,init)=>edge.fetch(new Request(url,{redirect:'manual',...init}),{},{});
  assert.equal(mod.Marker,1,'named exports pass through');
  let r=await go('http://archieanie.app/terms?x=1');
  if(secure){assert.equal(r.status,301);assert.equal(r.headers.get('location'),'https://archieanie.app/terms?x=1');}else assert.equal(await r.text(),'app:http:archieanie.app/terms');
  r=await go('http://www.archieanie.app/a');assert.equal(r.status,301);assert.equal(r.headers.get('location'),`${secure?'https':'http'}://archieanie.app/a`,'www and http fold in one hop');
  r=await go('https://www.archieanie.app/b');assert.equal(r.headers.get('location'),'https://archieanie.app/b');
  // 8080 is an http-only port at Cloudflare, so the upgrade drops it; a POST keeps its method and body with a 308.
  r=await go('http://archieanie.app:8080/p');assert.equal(r.headers.get('location'),secure?'https://archieanie.app/p':null);
  r=await go('http://www.archieanie.app/api/webhooks/dodo',{method:'POST',body:'{}'});assert.equal(r.status,308);assert.equal(r.headers.get('location'),`${secure?'https':'http'}://archieanie.app/api/webhooks/dodo`);
  r=await go('http://archieanie.app/h',{method:'HEAD'});assert.equal(r.status,secure?301:200);
  r=await go('https://archieanie.app/c');assert.equal(await r.text(),'app:https:archieanie.app/c');assert.equal(r.headers.get('x-app'),'1');assert.equal(r.headers.get('strict-transport-security'),secure?HSTS:null);
  r=await go('https://archieanie.app/redirect');assert.equal(r.status,302);assert.equal(r.headers.get('strict-transport-security'),secure?HSTS:null,'immutable redirects get HSTS too');
  r=await go('https://archieanie.app/hsts');assert.equal(r.headers.get('strict-transport-security'),'max-age=1','HSTS the app set is kept');
  checks+=9;
 }
}finally{rmSync(dir,{recursive:true,force:true});}
console.log(`PASS: ${checks} edge checks (production: http→https in one hop with www, default port, 308 for anything but GET/HEAD, HSTS on every response; staging-style: www only).`);
