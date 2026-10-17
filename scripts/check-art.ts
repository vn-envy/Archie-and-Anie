import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import path from 'node:path';
import {ART_VERSION} from '../lib/art/version.ts';
import {ArtMissing,addArtSource,artFor} from '../lib/art/source.ts';
import {loadArtFromAssets,withArt} from '../lib/art/worker.ts';
import {artEnvPlugin} from '../build/art-env-plugin.ts';
import type {IconId} from '../lib/architecture/icon-catalog.ts';
import type {IconArt} from '../lib/shapes/types.ts';

/** Per-id art (docs/strategy/p2-explain-foundation-plan.md, D7, WS-E): the version stamp, the files build-art writes,
 *  the Worker's loader and the build plugin that keeps the bundled art out of the RSC environment. This process
 *  never imports lib/art/default.ts, so the art chain holds only what the loader adds, as on the Worker.
 *  Run: node --import tsx scripts/check-art.ts */
let checks=0;const ok=()=>checks++;
const SOURCE='lib/architecture/isometry-data.json',bytes=readFileSync(SOURCE);
const artwork=JSON.parse(bytes.toString('utf8')) as Record<string,IconArt>,ids=Object.keys(artwork);

// ---- lib/art/version.ts is the art file's hash, and public/art (when built) is exactly the art, one file per icon.
assert.equal(ART_VERSION,createHash('sha256').update(bytes).digest('hex').slice(0,12),'lib/art/version.ts is stale: run node scripts/build-art.mjs and commit it');
assert.equal(ids.length,385,'the library has 385 icons');
assert(ids.every(id=>/^[a-z0-9_]+$/.test(id)),'every icon id is a safe file name');
ok();
let files='public/art not built';
if(existsSync('public/art')){
 assert.deepEqual(readdirSync('public/art'),[ART_VERSION],'public/art holds the current version only');
 const dir=`public/art/${ART_VERSION}`;
 assert.deepEqual(readdirSync(dir).sort(),ids.map(id=>`${id}.json`).sort(),'one file per icon, nothing else');
 for(const id of ids)assert.equal(readFileSync(`${dir}/${id}.json`,'utf8'),JSON.stringify(artwork[id]),`public/art/${ART_VERSION}/${id}.json`);
 files=`${ids.length} files in public/art/${ART_VERSION} byte-equal`;
 ok();
}

// ---- The loader, against a stand-in for the ASSETS binding.
const logs:string[]=[],log=console.log;console.log=(...a:unknown[])=>{logs.push(a.join(' '));};
const calls:string[]=[];
const assets=(o:{missing?:string[];broken?:string[]}={})=>({fetch:async(input:RequestInfo|URL)=>{
 const url=new URL(input instanceof Request?input.url:String(input));calls.push(url.pathname);
 const m=/^\/art\/([0-9a-f]{12})\/([a-z0-9_]+)\.json$/.exec(url.pathname);
 if(!m||m[1]!==ART_VERSION||!Object.hasOwn(artwork,m[2])||o.missing?.includes(m[2]))return new Response('Not found',{status:404});
 return new Response(o.broken?.includes(m[2])?'{"light":{}}':JSON.stringify(artwork[m[2]]),{headers:{'Content-Type':'application/json'}});
}}) as unknown as Fetcher;
try{
 assert.throws(()=>artFor('ab_test'),ArtMissing,'no art before anything is loaded');
 await loadArtFromAssets(['ab_test'],undefined);
 assert.equal(calls.length,0,'no binding: nothing is fetched');
 assert.throws(()=>artFor('ab_test'),ArtMissing,'and nothing joins the chain');
 ok();
 const a=assets();
 await loadArtFromAssets(['accelerator','ab_test','accelerator','../etc' as IconId,'AB' as IconId],a);
 assert.deepEqual(calls.sort(),[`/art/${ART_VERSION}/ab_test.json`,`/art/${ART_VERSION}/accelerator.json`],'each id once, in parallel; ids that are not file names are never fetched');
 assert.deepEqual(artFor('ab_test'),artwork.ab_test);assert.deepEqual(artFor('accelerator'),artwork.accelerator);
 await loadArtFromAssets(['ab_test','accelerator'],a);
 assert.equal(calls.length,2,'loaded icons are kept for the isolate');
 await Promise.all([loadArtFromAssets(['cloud'],a),loadArtFromAssets(['cloud','cloud'],a)]);
 assert.equal(calls.length,4,'two draws at once each fetch what they lack (no I/O is shared across requests), once per id');
 assert.deepEqual(artFor('cloud'),artwork.cloud);
 ok();
 // The loaded map answers first: a source added behind it is not asked for an icon it holds.
 const behind={get:(id:IconId)=>id==='ab_test'||(id as string)==='zz_behind'?{...artwork.accelerator,light:{clean:'<g data-behind/>',animated:''}}:undefined};
 addArtSource(behind,'last');
 assert.deepEqual(artFor('ab_test'),artwork.ab_test,'the per-id map is first in the chain');
 assert.equal(artFor('zz_behind' as IconId).light.clean,'<g data-behind/>','sources behind it still answer for the rest');
 ok();
 // withArt: an icon the list missed is loaded and the draw runs again; at most twice, each retry logged.
 calls.length=0;logs.length=0;
 assert.deepEqual(await withArt([],a,()=>artFor('database')),artwork.database);
 assert.deepEqual([calls,logs],[[`/art/${ART_VERSION}/database.json`],['{"event":"art_missing_retry","id":"database"}']]);
 calls.length=0;logs.length=0;
 const gone=assets({missing:['queue']});let draws=0;
 await assert.rejects(withArt(['queue'],gone,()=>{draws++;return artFor('queue');}),ArtMissing);
 assert.equal(draws,3,'the first draw and two retries');
 assert.equal(calls.length,3,'one fetch to load, one per retry');
 assert.deepEqual(logs.map(l=>JSON.parse(l).event),['art_fetch_failed','art_missing_retry','art_fetch_failed','art_missing_retry','art_fetch_failed']);
 calls.length=0;logs.length=0;
 await loadArtFromAssets(['storage'],assets({broken:['storage']}));
 assert.throws(()=>artFor('storage'),ArtMissing,'a file that is not six states of art is not kept');
 assert.deepEqual(JSON.parse(logs[0]),{event:'art_fetch_failed',id:'storage',status:200});
 ok();
 draws=0;
 await assert.rejects(withArt(['ab_test'],a,()=>{draws++;throw new Error('not art');}),/not art/);
 assert.equal(draws,1,'other errors are not retried');
 draws=0;
 await assert.rejects(withArt([],undefined,()=>{draws++;return artFor('zz_unknown' as IconId);}),ArtMissing);
 assert.equal(draws,1,'without a binding there is nothing to load, so no retry');
 assert.equal(await withArt([],undefined,()=>'drawn'),'drawn','without a binding withArt just draws');
 ok();
}finally{console.log=log;}

// ---- build/art-env-plugin.ts: lib/art/default.ts becomes lib/art/none.ts in the rsc environment only.
const plugin=artEnvPlugin(),hook=plugin.resolveId as unknown as (this:unknown,source:string,importer:string|undefined,options:object)=>Promise<unknown>;
const context=(name:string)=>({environment:{name},resolve:async(source:string,importer:string)=>({id:path.resolve(path.dirname(importer),source)})});
const importer=path.resolve('lib/architecture/isometry-assets.ts'),DEFAULT=path.resolve('lib/art/default.ts'),NONE=path.resolve('lib/art/none.ts');
assert.equal(plugin.enforce,'pre');
assert.equal(await hook.call(context('rsc'),'../art/default.ts',importer,{}),NONE,'rsc: no bundled art');
for(const env of ['ssr','client'])assert.deepEqual(await hook.call(context(env),'../art/default.ts',importer,{}),{id:DEFAULT},`${env}: the bundled art stays`);
assert.equal(await hook.call(context('rsc'),'./source.ts',importer,{}),null,'other imports are not looked at');
assert.deepEqual(await hook.call(context('rsc'),'./default.ts',path.resolve('lib/other/x.ts'),{}),{id:path.resolve('lib/other/default.ts')},'another default.ts is left alone');
assert.equal(await hook.call(context('worker'),'../art/default.ts',importer,{}).then(r=>(r as {id:string}).id),DEFAULT);
const custom=artEnvPlugin({without:['ssr']}),customHook=custom.resolveId as unknown as typeof hook;
assert.equal(await customHook.call(context('ssr'),'../art/default.ts',importer,{}),NONE,'`without` names the environments');
assert.equal(readFileSync('lib/art/none.ts','utf8').replace(/\/\*\*[\s\S]*?\*\/\s*/,'').trim(),'export {};','none.ts carries nothing');
ok();

console.log(`PASS: ${checks} per-id art checks (ART_VERSION ${ART_VERSION} = the art's sha256; ${files}; the loader fetches each missing icon once per draw and only with a binding, answers first in the chain, retries a missing icon at most twice; the build plugin swaps the art out of rsc only).`);
