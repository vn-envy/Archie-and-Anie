import {spawnSync} from 'node:child_process';
import {createHash,randomBytes} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {gzipSync} from 'node:zlib';
import ts from 'typescript';
import {project} from '../lib/studio/project';
import {publicProject} from '../lib/studio/presentation';
import {adoptPlayer,expectedShare,playerSource} from '../lib/studio/share-page';
import {edgeRoutes} from '../lib/architecture/render';
import {createSession,walletCookie} from '../lib/commerce/ledger';
import {signIn} from '../lib/commerce/accounts';
import type {Architecture} from '../lib/architecture/model';
import {publishBody} from './lib/share-fixture';
import {artIdsOf} from '../lib/art/source';
import {ART_VERSION} from '../lib/art/version';
import {loadArtFromAssets,loadedKitArt,withArt} from '../lib/art/worker';
import {KIT_DIR,P2_IDS,THUMB_PALETTES,kitOutputs,thumbFile} from './build-kit-art';
import type {CsId,IconArt} from '../lib/shapes/types';

/** Exit criterion 8 (docs/strategy/p2-explain-foundation-plan.md, D14 and section 7) on the BUILT Worker: startup stays
 *  under 400 ms with no growth from art. It reads dist/ (run `npm run build` first) and gates it against
 *  scripts/fixtures/startup-baseline.json, which `--measure` recorded at the branch point:
 *    (a) `wrangler check startup` non-idle CPU < 400 ms (median of 3); an alert prints above baseline + 25 ms.
 *    (b) Art bytes in dist/server, found by a marker scan (not by chunk size), ≤ baseline; none at all in the RSC
 *        output, at most one copy under dist/server/ssr.
 *    (c) No route chunk for /s, /e, /api/events, /api/oembed, /api/shares, /api/admin/shares, /api/generate or /api/me
 *        statically imports a chunk holding art.
 *    (d) index.js statically imports no art, so startup stays art-free.
 *    (e) Non-art code (total gzip minus art gzip): Worker ≤ baseline + 60 KiB. Client home-page graph: art ≤ baseline,
 *        non-art gzip ≤ baseline + 40 KiB.
 *    (f) Cold first-hit times in Miniflare, median of 5 isolates, printed against the baseline; only a 400 ms cap fails.
 *    (g) Node heap growth from importing the /s route chunk, reported against a 20 MB target.
 *    (h) dist/client/art/<ART_VERSION>/ holds exactly the 385 files, each byte-equal to JSON.stringify(artwork[id]).
 *    (i) Every share path on the built Worker draws with that per-id art, byte-equal to Node (lib/studio/share-page.ts):
 *        publish v3-01-plant-ai-quality, then project.json, the README image and a redraw of /s and of /e for a new
 *        origin, each in a new isolate over the same D1 and R2. Every isolate logs no art_missing_retry and no
 *        art_fetch_failed, and fetches from ASSETS exactly the art files its draw needs, each once, at most 30.
 *    (j) Kit shapes (D17): the registry's drawn art (lib/architecture/kit-art.json) is reported on its own, with every
 *        chunk that holds it and its bytes there; the scans in (b) and (e) know library art only, so these bytes are
 *        counted as code in (e). Gated: no chunk holds it twice, and no runtime chunk holds the shape compiler.
 *  P3 (docs/strategy/p3-explain-anything-plan.md, section 7 and WS-E step 7), against
 *  scripts/fixtures/startup-baseline-p3.json, recorded at a3cff9d (8a68dbc's file above is left alone):
 *    (e) The byte ledger. Each Worker item of section 7 lives in host modules, each found in dist/server by a string
 *        literal of its own. An item's copies are the environments (rsc, ssr) whose chunks hold a host; a copy where
 *        the baseline had none fails the item by name. Host chunks are matched to the baseline's through the hosts
 *        they share, so a renamed or merged chunk is still the same copy, and each group may grow by the per-copy
 *        caps of the items it hosts. Code outside the host chunks may grow by OUTSIDE_SLACK; the Worker in all by T;
 *        the client home graph by 30 KiB. The cumulative change over 8a68dbc prints beside it. P2's 8a68dbc + 60 KiB
 *        line above stays until the Q13 re-base (WS-E step 1b).
 *    (i) --player-out <file> writes the built mountStory found in the RSC output (check-player-parity's second pass).
 *        The kit route of lib/art/worker.ts is probed in Node: a cs_ id outside the bundled six is fetched once from
 *        /kit/<id>.json, the six never, a malformed file is logged and not kept, and a KitArtMissing redraws.
 *    (j) kit-art.json is the pinned six-shape file; no chunk holds P3 kit art (an id kit-art-all.json adds); no
 *        runtime chunk holds createKit; no chunk holds a string literal of its own from a build-time module (the
 *        geometry gates) or, in dist/server, from a client-only one (the studio panels, prepare.ts), or, in
 *        dist/server/ssr, from the importer and the domain resolver (WS-0a's SSR guard); no dist/server chunk holds
 *        webgl, navigator.gpu or GPUDevice (D37).
 *    (k) dist/client/kit/ holds exactly build-kit-art's files, byte for byte: {spec, art} for every registry id, each
 *        at most KIT_FILE_MAX, and the 4 thumbnail sheets, each at most 64 KiB gzip.
 *    Static assets in dist/client (deploy.mjs's count) at most the baseline + 150.
 *  Each P3 gate evaluates planted faults in the same run and fails if one of them passes.
 *  Run: node --import tsx scripts/check-startup.ts [--measure [--base <sha>]] [--skip-cold] [--out <file>] [--player-out <file>] */
// es-module-lexer is not a dependency of this project. It is loaded from @vitejs/plugin-rsc, a direct dependency that
// declares it, so this check does not rest on npm hoisting it to the top of node_modules.
type Lexer={init:Promise<void>;parse:(source:string,name?:string)=>readonly [readonly {n:string|undefined;d:number}[],...unknown[]]};
const {init,parse}=createRequire(path.resolve('node_modules/@vitejs/plugin-rsc/package.json'))('es-module-lexer') as Lexer;
const arg=(name:string)=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:undefined;
const MEASURE=process.argv.includes('--measure'),SKIP_COLD=process.argv.includes('--skip-cold');
const SERVER='dist/server',CLIENT='dist/client',WORK='.wrangler/check-startup',BASELINE='scripts/fixtures/startup-baseline.json',BASELINE_P3='scripts/fixtures/startup-baseline-p3.json';
const KIB=1024,MB=1048576;
/** Every route chunk gate (c) names, by the route file the Vite manifest maps it from. */
const GATED:Record<string,string[]>={
 '/s':['app/s/[id]/route.ts','app/s/[id]/animated.svg/route.ts','app/s/[id]/project.json/route.ts','app/s/[id]/preview.png/route.ts','app/s/[id]/report/route.ts'],
 '/e':['app/e/[id]/route.ts'],
 '/api/events':['app/api/events/route.ts'],
 '/api/oembed':['app/api/oembed/route.ts'],
 '/api/shares':['app/api/shares/route.ts','app/api/shares/[id]/route.ts','app/api/shares/[id]/report/route.ts'],
 '/api/admin/shares':['app/api/admin/shares/route.ts'],
 '/api/generate':['app/api/generate/route.ts'],
 '/api/me':['app/api/me/route.ts'],
};
// Never pass a provider or account credential to anything this check starts.
const SCRUB=/^(OPENAI_API_KEY|ANTHROPIC_API_KEY|STAGING_ANTHROPIC_API_KEY|ANTHROPIC_BASE_URL|SARVAM_API_KEY|GITHUB_TOKEN|GITHUB_CLIENT_\w+|DODO_\w+|CLOUDFLARE_\w+)$/;
const childEnv=()=>Object.fromEntries(Object.entries(process.env).filter(([k])=>!SCRUB.test(k))) as NodeJS.ProcessEnv;

// --- the art, as the scan knows it ----------------------------------------------------------------------------------
const ART_FILE='lib/architecture/isometry-data.json',artText=readFileSync(ART_FILE,'utf8');
const artwork=JSON.parse(artText) as Record<string,Record<string,{clean:string;animated:string}>>,artIds=Object.keys(artwork);
const expectedVersion=createHash('sha256').update(readFileSync(ART_FILE)).digest('hex').slice(0,12);
/** The art map the bundler writes: `{<first id>:JSON.parse(`…`),…}` (small entries may be plain object literals).
 *  Keyed by the catalogue's first id. */
const MARKER=`${artIds[0]}:JSON.parse(`;
/** 64-character openings of every long path in the art, whatever the escaping around them: a chunk that holds any of
 *  them holds art, in the marker's form or not. */
const slices=new Map<string,string>();
for(const id of artIds)for(const s of Object.values(artwork[id]))for(const m of s.clean.matchAll(/\bd="([^"\\]{64})/g))slices.set(m[1],id);
const SLICE=/d=\\*"([^"\\]{64})/g;
// The kit shapes' drawn art, found the same way: 64-character openings of its long paths that no library icon has.
const KIT_FILE='lib/architecture/kit-art.json',kitText=readFileSync(KIT_FILE,'utf8');
const kitArtwork=(JSON.parse(kitText) as {art:Record<string,Record<string,{clean:string;animated:string}>>}).art,kitIds=Object.keys(kitArtwork);
const kitSlices=new Map<string,string>();
for(const id of kitIds)for(const s of Object.values(kitArtwork[id]))for(const x of [s.clean,s.animated])for(const m of x.matchAll(/\bd="([^"\\]{64})/g))if(!slices.has(m[1]))kitSlices.set(m[1],id);
/** One slice per id (the first of its light still) and how often kit-art.json itself holds it: a chunk holding it k
 *  times as often holds k copies. */
const count=(text:string,x:string)=>text.split(x).length-1;
const kitFirst=kitIds.map(id=>[...kitArtwork[id].light.clean.matchAll(/\bd="([^"\\]{64})/g)].map(m=>m[1]).find(x=>kitSlices.has(x))).filter((x):x is string=>!!x).map(x=>({x,once:count(kitText,x)}));
/** Strings only the shape compiler (lib/shapes/compile.ts) holds: none of them may reach a runtime chunk. */
const COMPILER=['has no compiler.','A cylinder runs along u, v or w.'];
type KitChunk={file:string;ids:number;copies:number;compiler:boolean};
function kitScan(root:string,files:string[]):KitChunk[]{
 return files.flatMap(file=>{
  const text=readFileSync(path.join(root,file),'utf8'),ids=new Set<string>();
  for(const m of text.matchAll(SLICE)){const id=kitSlices.get(m[1]);if(id)ids.add(id);}
  const copies=Math.max(0,...kitFirst.map(k=>count(text,k.x)/k.once)),compiler=COMPILER.some(c=>text.includes(c));
  return ids.size||compiler?[{file:`${root.replace(/^dist\//,'')}/${file.replace(/-[\w-]{8}\.js$/,'-*.js')}`,ids:ids.size,copies,compiler}]:[];
 });
}
type Span={start:number;end:number;icons:number};
/** The end of the string or template literal that opens at `i` (art holds no `${`, so a template is plain text). */
function skipString(text:string,i:number,file:string){
 const q=text[i];
 for(i++;text[i]!==q;i++){if(text[i]==='\\')i++;else if(q==='`'&&text[i]==='$'&&text[i+1]==='{')throw new Error(`${file}: art template with a substitution at ${i}`);if(i>=text.length)throw new Error(`${file}: unterminated string at ${i}`);}
 return i+1;
}
/** The art maps in a chunk: from the `{` before the marker to its matching `}`, with the entries at the top level
 *  counted. Throws when the marker is there but not at the head of an object literal. */
function artSpans(text:string,file:string):Span[]{
 const spans:Span[]=[];
 for(let from=0;;){
  const at=text.indexOf(MARKER,from);if(at<0)return spans;
  if(text[at-1]!=='{')throw new Error(`${file}: art marker outside an object literal at ${at}`);
  let i=at-1,depth=0,icons=1;
  while(i<text.length){
   const c=text[i];
   if(c==='"'||c==="'"||c==='`'){i=skipString(text,i,file);continue;}
   if(c==='{'||c==='['||c==='(')depth++;
   else if(c==='}'||c===']'||c===')'){if(--depth===0){i++;break;}}
   else if(c===','&&depth===1)icons++;
   i++;
  }
  if(depth)throw new Error(`${file}: art map at ${at} is not closed`);
  spans.push({start:at-1,end:i,icons});from=i;
 }
}
type Chunk={file:string;raw:number;gzip:number;artRaw:number;artGzip:number;artIcons:number;artMaps:number};
const gz=(s:string|Buffer)=>gzipSync(s,{level:6}).length;
function scanChunk(root:string,file:string):Chunk{
 const buf=readFileSync(path.join(root,file)),text=buf.toString('utf8');
 const spans=artSpans(text,file),found=new Set<string>();let outside=0;
 for(const m of text.matchAll(SLICE)){const id=slices.get(m[1]);if(!id)continue;found.add(id);if(!spans.some(s=>m.index!>=s.start&&m.index!<s.end))outside++;}
 // Art outside a recognised map is still art: count the whole chunk, so the gates fail rather than miss it.
 const art=outside?text:spans.map(s=>text.slice(s.start,s.end)).join('');
 return {file,raw:buf.length,gzip:gz(buf),artRaw:Buffer.byteLength(art),artGzip:art?gz(art):0,artIcons:outside?found.size:spans.reduce((n,s)=>n+s.icons,0),artMaps:outside?-1:spans.length};
}
const walk=(root:string,dir='',out:string[]=[])=>{for(const n of readdirSync(path.join(root,dir),{withFileTypes:true})){const f=path.posix.join(dir,n.name);if(n.isDirectory()){if(n.name!=='.vite')walk(root,f,out);}else if(/\.(m?js|wasm)$/.test(n.name)&&n.name!=='edge.js')out.push(f);}return out;};
const sum=(cs:Chunk[])=>({files:cs.length,raw:cs.reduce((n,c)=>n+c.raw,0),gzip:cs.reduce((n,c)=>n+c.gzip,0),artRaw:cs.reduce((n,c)=>n+c.artRaw,0),artGzip:cs.reduce((n,c)=>n+c.artGzip,0),artChunks:cs.filter(c=>c.artRaw>0).map(c=>({file:c.file.replace(/-[\w-]{8}\.js$/,'-*.js'),raw:c.raw,artRaw:c.artRaw,artGzip:c.artGzip,icons:c.artIcons}))});

// --- the static import graph ----------------------------------------------------------------------------------------
async function graph(root:string){
 await init;const cache=new Map<string,string[]>();
 const imports=(file:string)=>{
  if(cache.has(file))return cache.get(file)!;
  const [found]=parse(readFileSync(path.join(root,file),'utf8'),file);
  const out=found.filter(i=>i.d===-1&&i.n&&(i.n.startsWith('.')||i.n.startsWith('/'))).map(i=>i.n!.startsWith('/')?i.n!.slice(1):path.posix.normalize(path.posix.join(path.posix.dirname(file),i.n!)));
  cache.set(file,out);return out;
 };
 /** Every chunk `entries` reach through static imports and re-exports (dynamic import() edges are lazy, not followed). */
 return (entries:string[])=>{const seen=new Set<string>(),todo=[...entries];while(todo.length){const f=todo.pop()!;if(seen.has(f)||!existsSync(path.join(root,f)))continue;seen.add(f);todo.push(...imports(f));}return [...seen];};
}

// --- startup CPU ----------------------------------------------------------------------------------------------------
type Profile={nodes:{id:number;callFrame:{functionName:string}}[];samples:number[];timeDeltas:number[]};
function startupOnce(n:number){
 const out=path.join(WORK,`startup-${n}.cpuprofile`);rmSync(out,{force:true});
 const r=spawnSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','check','startup','--config',`${SERVER}/wrangler.json`,'--outfile',out],{encoding:'utf8',env:{...childEnv(),WRANGLER_SEND_METRICS:'false'}});
 if(r.status!==0||!existsSync(out))throw new Error(`wrangler check startup failed:\n${(r.stdout||'')+(r.stderr||'')}`.slice(0,4000));
 const p=JSON.parse(readFileSync(out,'utf8')) as Profile,name=new Map(p.nodes.map(x=>[x.id,x.callFrame.functionName]));
 return +(p.samples.reduce((t,s,i)=>t+(name.get(s)==='(idle)'?0:p.timeDeltas[i]||0),0)/1000).toFixed(1);
}
const median=(xs:number[])=>{const s=[...xs].sort((a,b)=>a-b);return s.length%2?s[(s.length-1)/2]:+((s[s.length/2-1]+s[s.length/2])/2).toFixed(1);};

// --- cold first hits on the built Worker (workerd via Miniflare) -----------------------------------------------------
const COLD_ORIGIN='http://127.0.0.1:8899',COLD_SHARE='c'.repeat(32);
const TARGETS:[string,()=>[string,RequestInit?]][]=[
 ['GET /terms',()=>[COLD_ORIGIN+'/terms']],
 ['GET /api/me',()=>[COLD_ORIGIN+'/api/me']],
 ['POST /api/events',()=>[COLD_ORIGIN+'/api/events',{method:'POST',headers:{'content-type':'application/json',origin:COLD_ORIGIN},body:JSON.stringify({event:'visit'})}]],
 ['GET /s/<id> 404',()=>[COLD_ORIGIN+'/s/'+'a'.repeat(32)]],
 ['GET /s/<id> drawn',()=>[COLD_ORIGIN+'/s/'+COLD_SHARE]],
 ['GET /api/oembed',()=>[COLD_ORIGIN+'/api/oembed?url='+encodeURIComponent(COLD_ORIGIN+'/s/'+'a'.repeat(32))]],
 ['GET / (SSR)',()=>[COLD_ORIGIN+'/']],
];
/** What gate (i) puts between the Worker and its ASSETS binding: every /art/ and /kit/ request is logged, then answered by the
 *  same static assets (dist/client) the Worker would reach directly. */
const ASSETS_COUNTER=`export default {async fetch(request,env){const path=new URL(request.url).pathname;if(path.startsWith('/art/')||path.startsWith('/kit/'))console.log(JSON.stringify({event:'assets_art_fetch',path}));return env.ASSETS.fetch(request);}};`;
/** A fresh isolate of the built Worker, with D1 migrated, an empty R2 and dist/client as ASSETS. Nothing leaves it.
 *  With `state`, D1 and R2 live in that folder, so an isolate opened on it later sees what this one stored (migrated
 *  only when `migrate`). With `logs`, the runtime's output is kept there instead of printed, and the Worker's ASSETS
 *  binding goes through ASSETS_COUNTER, so each art file the Worker asks for is a line in it. */
async function worker(o:{state?:string;migrate?:boolean;logs?:string[]}={}){
 const {Miniflare}=createRequire(path.resolve('package.json'))('miniflare') as typeof import('miniflare');
 const built=JSON.parse(readFileSync(`${SERVER}/wrangler.json`,'utf8'));
 const modules=walk(SERVER).filter(f=>/\.m?js$/.test(f)).map(f=>({type:'ESModule' as const,path:path.join(SERVER,f)})).sort((a,b)=>Number(b.path===`${SERVER}/index.js`)-Number(a.path===`${SERVER}/index.js`));
 const migrations=JSON.parse(readFileSync('drizzle/meta/_journal.json','utf8')).entries.flatMap((e:{tag:string})=>readFileSync(`drizzle/${e.tag}.sql`,'utf8').split('--> statement-breakpoint').filter(s=>s.trim()));
 const logs=o.logs;let closed:Promise<unknown>=Promise.resolve();
 const main={name:'worker',modulesRoot:SERVER,modules,compatibilityDate:built.compatibility_date,compatibilityFlags:built.compatibility_flags,d1Databases:{DB:'cold-db'},r2Buckets:{BUCKET:'cold-bucket'},
  assets:{directory:CLIENT,...logs?{}:{binding:'ASSETS'},routerConfig:{has_user_worker:true,invoke_user_worker_ahead_of_assets:false,static_routing:{user_worker:built.assets.run_worker_first}},assetConfig:{has_static_routing:true}},
  ...logs?{serviceBindings:{ASSETS:'assets-counter'}}:{},
  bindings:{SITE_ORIGIN:COLD_ORIGIN,OPENAI_API_KEY:'sk-cold-placeholder',RATE_LIMIT_SECRET:'r'.repeat(64)},outboundService:()=>new Response('no outside requests',{status:599})};
 const counter={name:'assets-counter',modules:true,script:ASSETS_COUNTER,compatibilityDate:built.compatibility_date,assets:{directory:CLIENT,binding:'ASSETS',routerConfig:{has_user_worker:true,invoke_user_worker_ahead_of_assets:true}}};
 const mf=new Miniflare({
  ...o.state?{d1Persist:path.join(o.state,'d1'),r2Persist:path.join(o.state,'r2')}:{},
  ...logs?{handleRuntimeStdio:(out:NodeJS.ReadableStream,err:NodeJS.ReadableStream)=>{
   closed=Promise.all([out,err].map(stream=>new Promise(done=>{let rest='';stream.on('data',(b:Buffer)=>{const lines=(rest+b.toString('utf8')).split('\n');rest=lines.pop()!;logs.push(...lines);});stream.on('close',()=>{if(rest)logs.push(rest);done(null);});})));
  }}:{},
  workers:logs?[main,counter]:[main]});
 /** Ends the isolate; with `logs`, once the runtime's output has all arrived (or after 5 s). */
 const dispose=async()=>{await mf.dispose();await Promise.race([closed,new Promise(r=>setTimeout(r,5000))]);};
 try{await mf.ready;const db=await mf.getD1Database('DB');if(o.migrate??true)for(const s of migrations)await db.prepare(s).run();return {mf,db,bucket:await mf.getR2Bucket('BUCKET'),dispose};}
 catch(e){await dispose();throw e;}
}
async function cold(){
 // A real share for the drawn row: prometheus with its edge routes, stored the way publishShare stores it.
 const saved=JSON.parse(readFileSync('public/examples/prometheus.json','utf8')) as {architecture:Architecture},p=publicProject(project(saved.architecture));
 const source=JSON.stringify({project:p,routes:edgeRoutes(p.architecture,p.positions)});
 const rows:Record<string,{status:string;firstMs:number;secondMs:number;runs:number[][]}>={};
 for(const [name,make] of TARGETS){
  const runs:number[][]=[],statuses=new Set<string>();
  for(let k=0;k<5;k++){
   const {mf,db,bucket,dispose}=await worker();
   try{
    if(name.endsWith('drawn')){await db.prepare("INSERT INTO diagram_shares (id, project, owner_hash, created_at, title, badge, bytes) VALUES (?, '', 'x', ?, 'Cold', 1, 0)").bind(COLD_SHARE,Date.now()).run();await bucket.put(`shares/${COLD_SHARE}/source.json`,source);}
    // One static asset first, so the isolate is up before anything is timed: only the route's own cost is measured.
    const warm=await mf.dispatchFetch(COLD_ORIGIN+'/favicon.svg');await warm.arrayBuffer();
    const time=async()=>{const [u,initReq]=make(),t=performance.now(),r=await mf.dispatchFetch(u,initReq as never);await r.arrayBuffer();statuses.add(`${r.status}${r.headers.get('x-share-render')?' '+r.headers.get('x-share-render'):''}`);return +(performance.now()-t).toFixed(1);};
    runs.push([await time(),await time()]);
   }finally{await dispose();}
  }
  rows[name]={status:[...statuses].join(', '),firstMs:median(runs.map(r=>r[0])),secondMs:median(runs.map(r=>r[1])),runs};
 }
 return rows;
}

// --- (i) every share path on the built Worker, against Node's bytes ----------------------------------------------------
/** Publish v3-01-plant-ai-quality on the built Worker, then open every later path in an isolate of its own over the
 *  same D1 and R2, the way Cloudflare often serves them: no art the publish loaded is still around. Each output must
 *  be byte-equal to Node's, each isolate must log no art_missing_retry and no art_fetch_failed, and each must fetch
 *  only the art files the diagram draws, each once and at most 30 (section 7). A Worker whose RSC output still
 *  bundles art (the baseline) must fetch none. */
async function sharePaths(bundlesArt:boolean){
 const state=path.resolve(WORK,'share-state'),seen:string[]=[],isolates:{name:string;lines:string[];draws:boolean}[]=[];
 rmSync(state,{recursive:true,force:true});
 const saved=JSON.parse(readFileSync('public/examples/v3-01-plant-ai-quality.json','utf8')) as {architecture:Architecture},body=publishBody(saved.architecture);
 // Byte for byte, except the inlined player function, whose source the Worker's bundle minifies: that part must be
 // the built mountStory itself, found verbatim in the RSC output.
 const players=new Set<string>();
 const same=(what:string,got:string,expected:string)=>{
  const player=playerSource(got);if(player!==null)players.add(player);
  const want=adoptPlayer(expected,got);
  if(got!==want){const at=[...got].findIndex((ch,i)=>ch!==want[i]);throw new Error(`${what} differs from Node at byte ${at} (${got.length} vs ${want.length} bytes): …${got.slice(Math.max(0,at-40),at+60)}…`);}
  seen.push(what);
 };
 /** One isolate: `run` gets it, then it is disposed and its log kept. */
 const isolate=async<T>(name:string,draws:boolean,run:(w:Awaited<ReturnType<typeof worker>>)=>Promise<T>)=>{
  const lines:string[]=[];isolates.push({name,lines,draws});
  const w=await worker({state,migrate:isolates.length===1,logs:lines});
  try{return await run(w);}finally{await w.dispose();}
 };
 const get=async(mf:Awaited<ReturnType<typeof worker>>['mf'],route:string,render:string)=>{const x=await mf.dispatchFetch(COLD_ORIGIN+route);const t=await x.text();if(x.status!==200||(render&&x.headers.get('x-share-render')!==render))throw new Error(`${route}: ${x.status} ${x.headers.get('x-share-render')}, wanted 200 ${render}`);return t;};
 try{
  const {id,want}=await isolate('publish',true,async({mf,db,bucket})=>{
   const who=(await signIn(db as unknown as D1Database,{email:'startup@example.test'})).account;
   const cookie=walletCookie(new Request(COLD_ORIGIN),await createSession(db as unknown as D1Database,who.wallet_id)).split(';')[0];
   const r=await mf.dispatchFetch(COLD_ORIGIN+'/api/shares',{method:'POST',headers:{'Content-Type':'application/json',Origin:COLD_ORIGIN,Cookie:cookie,'cf-connecting-ip':'198.51.100.9'},body:JSON.stringify(body)});
   const reply=await r.json() as {id?:string;error?:string};
   if(r.status!==201||!reply.id)throw new Error(`publish: ${r.status} ${JSON.stringify(reply)}`);
   const id=reply.id,badge=!!(await db.prepare('SELECT badge FROM diagram_shares WHERE id = ?').bind(id).first<{badge:number}>())?.badge;
   const want=expectedShare(body.project,body.routes,{id,origin:COLD_ORIGIN,badge});
   same('stored page.html',await (await bucket.get(`shares/${id}/r1/page.html`))!.text(),want.published.page);
   same('stored embed.html',await (await bucket.get(`shares/${id}/r1/embed.html`))!.text(),want.published.embed);
   same('/s (stored)',await get(mf,`/s/${id}`,'stored'),want.published.page);
   same('/e (stored)',await get(mf,`/e/${id}`,'stored'),want.published.embed);
   return {id,want};
  });
  const drawn=want.drawn();
  await isolate('project.json',false,async({mf})=>same('project.json (new isolate)',await get(mf,`/s/${id}/project.json`,''),JSON.stringify(want.project)));
  await isolate('README',true,async({mf})=>{
   same('README image (drawn, new isolate)',await get(mf,`/s/${id}/animated.svg`,'drawn'),drawn.readme);
   same('README image (stored)',await get(mf,`/s/${id}/animated.svg`,'stored'),drawn.readme);
  });
  // A page drawn for another origin is drawn again for this one, from source.json.
  for(const [kind,route] of [['page',`/s/${id}`],['embed',`/e/${id}`]] as const)await isolate(`${route.slice(0,2)} redraw`,true,async({mf,bucket})=>{
   const key=`shares/${id}/r1/${kind}.html`,old=await bucket.get(key);
   await bucket.put(key,await old!.text(),{httpMetadata:old!.httpMetadata,customMetadata:{...old!.customMetadata,origin:'https://old.example'}});
   same(`${route.slice(0,2)} (redrawn, new isolate)`,await get(mf,route,'drawn'),drawn[kind]);
  });
  const rsc=walk(SERVER).filter(f=>!f.startsWith('ssr/')&&f.endsWith('.js')).map(f=>readFileSync(path.join(SERVER,f),'utf8'));
  if(!players.size||[...players].some(src=>!rsc.some(t=>t.includes(src))))throw new Error(`the inlined player is not the built mountStory (${players.size} distinct sources)`);
  if(arg('--player-out')){if(players.size!==1)throw new Error(`--player-out: the shares inline ${players.size} distinct player sources, wanted one`);writeFileSync(arg('--player-out')!,[...players][0]);}
  // The Worker's own account of its art: no retries, no failed fetches, and only the files this diagram draws.
  const expected=artIdsOf(want.project.architecture).map(icon=>`/art/${ART_VERSION}/${icon}.json`).sort(),fetched:string[]=[];
  for(const x of isolates){
   const events=x.lines.flatMap(l=>{try{const e=JSON.parse(l.slice(l.indexOf('{')));return e&&typeof e.event==='string'?[e as {event:string;path?:string;id?:string}]:[];}catch{return [];}});
   const bad=events.filter(e=>e.event==='art_missing_retry'||e.event==='art_fetch_failed'||e.event==='kit_fetch_failed'),paths=events.filter(e=>e.event==='assets_art_fetch').map(e=>e.path!).sort();
   if(bad.length)throw new Error(`${x.name} isolate logged ${bad.map(e=>`${e.event} ${e.id}`).join(', ')}`);
   const want=x.draws&&!bundlesArt?expected:[];
   if(paths.length>30||paths.join()!==want.join())throw new Error(`${x.name} isolate fetched ${paths.length} art file(s) (${paths.map(p=>p.split('/').pop()).join(', ')||'none'}), wanted ${want.length}${want.length?` (${want.map(p=>p.split('/').pop()).join(', ')})`:''}, each once, at most 30`);
   fetched.push(`${x.name} ${paths.length}`);
  }
  return {ok:true,detail:`share ${id.slice(0,8)}…: ${seen.join(', ')} byte-equal to Node (the inlined player is the built mountStory); ${isolates.length} isolates over one D1 and R2, 0 art_missing_retry, 0 art_fetch_failed; ASSETS art fetches per isolate: ${fetched.join(', ')} ${bundlesArt?'(the Worker bundles its art)':`(≤ 30, the diagram's ${expected.length} icons each once)`}`};
 }catch(e){return {ok:false,detail:(e instanceof Error?e.message:String(e)).slice(0,600)+(seen.length?` (after ${seen.join(', ')})`:'')};}
 finally{rmSync(state,{recursive:true,force:true});}
}

// --- Node heap from importing the /s route chunk ---------------------------------------------------------------------
function heap(file:string){
 const dir=path.resolve(WORK,'heap');mkdirSync(dir,{recursive:true});
 writeFileSync(path.join(dir,'hooks.mjs'),`export async function resolve(s,c,n){if(s.startsWith('cloudflare:'))return {url:'data:text/javascript,export const env={};export const waitUntil=()=>{};export class DurableObject{};export class WorkerEntrypoint{};export class RpcTarget{};',shortCircuit:true};return n(s,c);}\n`);
 writeFileSync(path.join(dir,'register.mjs'),`import {register} from 'node:module';register(new URL('./hooks.mjs',import.meta.url));\n`);
 writeFileSync(path.join(dir,'probe.mjs'),`globalThis.gc();const before=process.memoryUsage().heapUsed;await import(process.argv[2]);globalThis.gc();globalThis.gc();console.log(JSON.stringify({mb:(process.memoryUsage().heapUsed-before)/${MB}}));\n`);
 const r=spawnSync(process.execPath,['--expose-gc','--import',pathToFileURL(path.join(dir,'register.mjs')).href,path.join(dir,'probe.mjs'),pathToFileURL(path.resolve(SERVER,file)).href],{encoding:'utf8',env:childEnv()});
 try{return +(JSON.parse(r.stdout.trim().split('\n').pop()!) as {mb:number}).mb.toFixed(1);}catch{return null;}
}

// --- (h) the per-id art in the static assets -------------------------------------------------------------------------
function perIdArt(){
 const version=/ART_VERSION\s*=\s*'([0-9a-f]{12})'/.exec(existsSync('lib/art/version.ts')?readFileSync('lib/art/version.ts','utf8'):'')?.[1]??null;
 const dir=path.join(CLIENT,'art'),versions=existsSync(dir)?readdirSync(dir):[];
 const files=version&&existsSync(path.join(dir,version))?readdirSync(path.join(dir,version)).sort():[];
 const wrong=files.length?artIds.filter(id=>{const f=path.join(dir,version!,`${id}.json`);return !existsSync(f)||readFileSync(f,'utf8')!==JSON.stringify(artwork[id]);}):artIds;
 return {version,expectedVersion,versions,files:files.length,extra:files.filter(f=>!Object.hasOwn(artwork,f.replace(/\.json$/,''))).length,wrong:wrong.length};
}

// --- P3: the byte ledger (section 7) ---------------------------------------------------------------------------------
/** Host modules, each found in dist/server by a string literal that no other runtime source holds (gate e checks it,
 *  so a reworded message fails here instead of hiding a host). */
const HOSTS:Record<string,{module:string;marker:string}>={
 render:{module:'lib/architecture/render.ts',marker:'Group boundaries need more space. Move the component away from the other group.'},
 project:{module:'lib/studio/project.ts',marker:'The project contains duplicate IDs.'},
 grammar:{module:'lib/ir/text.ts',marker:'A concept needs a lowercase id.'},
 resolver:{module:'lib/ir/resolve-icon.ts',marker:'an activity only the description names'},
 registry:{module:'lib/shapes/registry.ts',marker:'This diagram uses a shape that is not in the kit.'},
 kitArt:{module:'lib/architecture/kit-art.ts',marker:'This shape is not in the kit.'},
 player:{module:'lib/studio/story-player.ts',marker:'M0 -4.5A4.5 4.5 0 1 1 -4.5 0'},
 studio:{module:'components/studio/diagram-studio.tsx',marker:'Choose two different components without an existing connection in this direction.'},
 studioTab:{module:'components/studio/studio-tab.tsx',marker:'That draw did not finish. Your credit was given back.'},
 iconReport:{module:'components/studio/icon-report.tsx',marker:'This icon matched the component exactly.'},
};
/** Section 7's Worker items: the hosts each lives in and its cap per copy, KiB. The lesson branch's lazy chunk (full
 *  specs, the shape index) gets a host when WS-E step 3 and WS-A create it; until then it would be code outside the
 *  hosts, which OUTSIDE_SLACK fails. */
const ITEMS:{item:string;hosts:string[];perCopy:number}[]=[
 {item:'layout engines, geometry, path, scaffold, router occupancy',hosts:['render'],perCopy:4.5},
 {item:'viewProblem and the version-2 schema checks',hosts:['project'],perCopy:1},
 {item:'IR grammar, planView, inferLoop, profile-2 rules and aliases',hosts:['grammar','resolver'],perCopy:2.5},
 {item:'registry-ids.json',hosts:['registry'],perCopy:2.5},
 {item:'kit runtime: sha256, the kit-art and spec chains, the art route',hosts:['registry','kitArt'],perCopy:1.5},
 {item:'full specs (registry-all), lazy',hosts:[],perCopy:10},
 {item:'shape index, lazy',hosts:[],perCopy:5},
 {item:'narration: story-schedule, playerConfig steps, the mountStory edits',hosts:['player'],perCopy:1},
 {item:'player behaviour batch (D35)',hosts:['player'],perCopy:1},
 {item:'studio code that stays static',hosts:['studio','studioTab','iconReport'],perCopy:1.5},
];
/** T (Q13, approved 20 Oct); hash and import-line noise outside the hosts; the client home line; static files. */
const T_KIB=42,OUTSIDE_SLACK=1024,CLIENT_HOME_KIB=30,STATIC_SLACK=150;
type HostChunk={file:string;env:'rsc'|'ssr';hosts:string[];code:number};
type P3Side={chunks:HostChunk[];code:number};
const envOf=(file:string)=>file.startsWith('ssr/')?'ssr' as const:'rsc' as const;
function hostChunks(chunks:{file:string;gzip:number;artGzip:number}[]):HostChunk[]{
 return chunks.flatMap(c=>{const text=readFileSync(path.join(SERVER,c.file),'utf8'),hosts=Object.keys(HOSTS).filter(h=>text.includes(HOSTS[h].marker));return hosts.length?[{file:c.file,env:envOf(c.file),hosts,code:c.gzip-c.artGzip}]:[];});
}
const kibs=(n:number)=>`${(n/KIB).toFixed(2)} KiB`;
/** Copies per item, and the host chunks grouped with the baseline's: base and current chunks of one environment that
 *  hold a common host are one copy, so a rename, a merge or a split is matched, and the group's growth is gated by
 *  the caps of the items it hosts. */
function ledger(base:P3Side,now:P3Side){
 const envs=(cs:HostChunk[],hosts:string[])=>[...new Set(cs.filter(c=>c.hosts.some(h=>hosts.includes(h))).map(c=>c.env))].sort();
 const items=ITEMS.map(it=>{const was=envs(base.chunks,it.hosts),is=envs(now.chunks,it.hosts);return {...it,was,is,added:is.filter(e=>!was.includes(e))};});
 const nodes=[...base.chunks.map(c=>({side:'base',c})),...now.chunks.map(c=>({side:'now',c}))],up=nodes.map((_,i)=>i);
 const find=(i:number):number=>up[i]===i?i:(up[i]=find(up[i]));
 nodes.forEach((a,i)=>nodes.forEach((b,j)=>{if(j>i&&a.c.env===b.c.env&&a.c.hosts.some(h=>b.c.hosts.includes(h)))up[find(i)]=find(j);}));
 const groups=new Map<number,typeof nodes>();nodes.forEach((n,i)=>groups.set(find(i),[...(groups.get(find(i))??[]),n]));
 const clusters=[...groups.values()].map(g=>{
  const hosts=[...new Set(g.flatMap(n=>n.c.hosts))].sort(),hosted=ITEMS.filter(it=>it.hosts.some(h=>hosts.includes(h)));
  const side=(s:string)=>g.filter(n=>n.side===s),bytes=(s:string)=>side(s).reduce((t,n)=>t+n.c.code,0);
  return {env:g[0].c.env,hosts,base:side('base').map(n=>n.c.file),now:side('now').map(n=>n.c.file),growth:bytes('now')-bytes('base'),budget:hosted.reduce((t,it)=>t+it.perCopy*KIB,0),items:hosted.map(it=>it.item)};
 }).sort((a,b)=>a.env.localeCompare(b.env)||b.budget-a.budget);
 const inHosts=(s:P3Side)=>s.chunks.reduce((t,c)=>t+c.code,0);
 const outside=(now.code-inHosts(now))-(base.code-inHosts(base)),total=now.code-base.code;
 const problems=[...items.filter(it=>it.added.length).map(it=>`${it.item}: a new copy in ${it.added.join(', ')} (its host reached another environment)`),
  ...clusters.filter(c=>c.growth>c.budget).map(c=>`${c.env} ${c.now.join(' + ')||'(gone)'}: +${c.growth} B, over its ${kibs(c.budget)} (${c.items.join('; ')})`),
  ...(outside>OUTSIDE_SLACK?[`code outside the host chunks grew ${outside} B, over ${OUTSIDE_SLACK} B`]:[]),
  ...(total>T_KIB*KIB?[`the Worker's non-art code grew ${kibs(total)}, over T = ${T_KIB} KiB`]:[])];
 return {items,clusters,outside,total,problems};
}
/** Planted faults the ledger must catch, and a merge it must not flag; returns what it got wrong. */
function ledgerControls(base:P3Side):string[]{
 const copy=():P3Side=>({code:base.code,chunks:base.chunks.map(c=>({...c,hosts:[...c.hosts]}))}),wrong:string[]=[];
 const caught=(now:P3Side,what:string,want:RegExp)=>{if(!ledger(base,now).problems.some(p=>want.test(p)))wrong.push(`${what} passed`);};
 {const now=copy();now.chunks.push({file:'planted-studio.js',env:'rsc',hosts:['studio'],code:0});caught(now,'the studio host in the RSC output',/a new copy in rsc/);}
 {const cap=(c:HostChunk)=>ITEMS.filter(it=>it.hosts.some(h=>c.hosts.includes(h))).reduce((t,it)=>t+it.perCopy*KIB,0),now=copy(),c=now.chunks.reduce((a,x)=>cap(x)<cap(a)?x:a),extra=cap(c)+KIB;c.code+=extra;now.code+=extra;caught(now,`1 KiB past the tightest host chunk's cap (${c.file})`,/over its/);}
 {const now=copy();now.code+=2*KIB;caught(now,'2 KiB outside the hosts',/outside the host chunks/);}
 {const now=copy(),c=now.chunks[0],extra=(T_KIB+1)*KIB;c.code+=extra;now.code+=extra;caught(now,'T + 1 KiB',/over T/);}
 const ssr=base.chunks.filter(c=>c.env==='ssr');
 if(ssr.length<2)wrong.push(`the merge control needs two SSR host chunks (${ssr.length})`);
 else{const [a,b]=ssr,now=copy();now.chunks=now.chunks.filter(c=>c.file!==a.file&&c.file!==b.file);now.chunks.push({file:'planted-merged.js',env:'ssr',hosts:[...new Set([...a.hosts,...b.hosts])],code:a.code+b.code});const r=ledger(base,now);if(r.problems.length)wrong.push(`two SSR host chunks merged with the same bytes were flagged: ${r.problems[0]}`);}
 return wrong;
}

// --- P3 (j): modules that must reach no chunk, found by string literals only they hold ---------------------------------
const CODE_FILE=/\.(?:[mc]?[jt]s|tsx|jsx)$/;
const sourceWalk=(dir:string):string[]=>!existsSync(dir)?[]:readdirSync(dir,{withFileTypes:true}).flatMap(e=>{const f=path.posix.join(dir,e.name);return e.isDirectory()?sourceWalk(f):CODE_FILE.test(e.name)?[f]:[];});
/** Build-time modules: the compiler, the kit and the geometry gates (check-explain-render guards their imports). */
const BUILD_ONLY=/^lib\/shapes\/(?:compile|spec|validate|depth|seat|face|meta)\.ts$|^lib\/shapes\/kit\//;
const runtimeSources=()=>[...sourceWalk('app'),...sourceWalk('components'),...sourceWalk('lib'),...sourceWalk('hooks'),...existsSync('proxy.ts')?['proxy.ts']:[]];
/** The JSON a runtime module may bundle (the art among it): a literal that also occurs there is not a module's own. */
const dataWalk=(dir:string):string[]=>!existsSync(dir)?[]:readdirSync(dir,{withFileTypes:true}).flatMap(e=>{const f=path.posix.join(dir,e.name);return e.isDirectory()?dataWalk(f):e.name.endsWith('.json')?[f]:[];});
/** Where a module's own literals may not appear: every chunk, dist/server, or dist/server/ssr. `pending` names what
 *  must merge first; until it does, hits are reported, not gated. */
const SSR_GUARD_PENDING='WS-0a\'s SSR guard on the studio importer (studio-tab.tsx:135), merging on day 2';
const GUARDED:{modules:string|RegExp;where:'all'|'server'|'ssr';why:string;pending?:string}[]=[
 {modules:'lib/shapes/kit/isogen.ts',where:'all',why:'createKit, the kit closure'},
 {modules:'lib/shapes/depth.ts',where:'all',why:'the geometry gates (D31)'},
 {modules:'lib/shapes/seat.ts',where:'all',why:'the geometry gates (D31)'},
 {modules:'lib/studio/prepare.ts',where:'server',why:'client-only: kitThumbs and the loaders'},
 {modules:'components/studio/view-control.tsx',where:'server',why:'a client-only studio panel'},
 {modules:'components/studio/narration-panel.tsx',where:'server',why:'a client-only studio panel'},
 {modules:'components/studio/template-gallery.tsx',where:'server',why:'a client-only studio panel'},
 {modules:/^lib\/import\/(?!detect\.ts$)/,where:'ssr',why:'the studio importer (detect.ts stays static in studio-tab; the GitHub route keeps parts in the RSC output)',pending:SSR_GUARD_PENDING},
 {modules:'lib/ir/resolve-icon.ts',where:'ssr',why:'the domain resolver (the lesson branch keeps it in the RSC output)',pending:SSR_GUARD_PENDING},
];
/** A module's string and template literals of 20 or more printable ASCII characters with no quote or backslash, so
 *  the minifier prints them as they are; import specifiers are left out. */
function literalsOf(file:string,text:string):string[]{
 const out:string[]=[],sf=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,file.endsWith('x')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
 const visit=(n:ts.Node)=>{
  if((ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)||ts.isTemplateHead(n)||ts.isTemplateMiddle(n)||ts.isTemplateTail(n))&&!ts.isImportDeclaration(n.parent)&&!ts.isExportDeclaration(n.parent)&&!(ts.isCallExpression(n.parent)&&n.parent.expression.kind===ts.SyntaxKind.ImportKeyword)&&/^[\x20-\x7e]{20,200}$/.test(n.text)&&!/['"`\\]/.test(n.text)&&n.text.trim().length>=20)out.push(n.text);
  ts.forEachChild(n,visit);
 };
 visit(sf);return out;
}
/** The literals of `files` that no other runtime source, and no JSON under lib/, holds. */
function ownLiterals(files:string[],texts:Map<string,string>):string[]{
 const others=[...[...texts].filter(([f])=>!files.includes(f)&&!BUILD_ONLY.test(f)).map(([,t])=>t),...dataWalk('lib').map(f=>readFileSync(f,'utf8'))],out=new Set<string>();
 for(const f of files)for(const s of literalsOf(f,texts.get(f)??readFileSync(f,'utf8')))if(!others.some(t=>t.includes(s)))out.add(s);
 return [...out];
}
type Scoped={file:string;text:string;scope:Set<'all'|'server'|'ssr'>};
const guardedHits=(chunks:{file:string;text:string}[],lits:string[])=>chunks.flatMap(c=>{const l=lits.find(x=>c.text.includes(x));return l?[`${c.file} holds ${JSON.stringify(l.slice(0,48))}`]:[];});
function guardedScan(chunks:Scoped[]){
 const files=runtimeSources(),texts=new Map(files.map(f=>[f,readFileSync(f,'utf8')]));
 return GUARDED.map(g=>{
  const mods=typeof g.modules==='string'?(existsSync(g.modules)?[g.modules]:[]):files.filter(f=>(g.modules as RegExp).test(f));
  const lits=mods.length?ownLiterals([...new Set(mods)],texts):[];
  const hits=guardedHits(chunks.filter(c=>c.scope.has(g.where)),lits);
  return {name:typeof g.modules==='string'?g.modules:String(g.modules),why:g.why,where:g.where,pending:g.pending,exists:mods.length>0,literals:lits.length,hits,sample:lits[0]};
 });
}
const GPU=/webgl|navigator\.gpu|GPUDevice/i;
/** The guarded scan's planted chunk: one own literal inside minified code, put through the scan's own matcher. */
const guardedScanProbe=(literal:string)=>guardedHits([{file:'planted.js',text:`x;throw new Error(${JSON.stringify(literal)});`}],[literal]).length===1&&!guardedHits([{file:'clean.js',text:'x;'}],[literal]).length;

// --- P3 (k): the per-id kit files ------------------------------------------------------------------------------------
/** 6 states × (check-shapes' 4,000 B cap on a clean entry + 4,800 B for its animated twin) + 2,048 B for the spec. */
const STATE_CLEAN=4000,STATE_ANIMATED=4800,SPEC_SLACK=2048,KIT_FILE_MAX=6*(STATE_CLEAN+STATE_ANIMATED)+SPEC_SLACK,THUMBS_MAX=64*KIB;
function kitDirProblems(dir:string,want:Map<string,string>):string[]{
 const out:string[]=[],names=new Set([...want.keys()].map(f=>path.basename(f)));
 for(const [f,text] of want){
  const n=path.basename(f),p=path.join(dir,n);
  if(n.startsWith('thumbs-')?gz(text)>THUMBS_MAX:Buffer.byteLength(text)>KIT_FILE_MAX)out.push(`${n} is above its cap (${n.startsWith('thumbs-')?`${gz(text)} B gzip, cap ${THUMBS_MAX}`:`${Buffer.byteLength(text)} B, cap ${KIT_FILE_MAX}`})`);
  if(!existsSync(p))out.push(`${n} is missing`);else if(readFileSync(p,'utf8')!==text)out.push(`${n} differs from build-kit-art's`);
 }
 for(const n of existsSync(dir)?readdirSync(dir):[])if(!names.has(n))out.push(`${n} is not a registry file`);
 return out;
}
function kitDirControls(want:Map<string,string>):string[]{
 const dir=path.join(WORK,'planted-kit'),wrong:string[]=[],[first]=[...want].filter(([f])=>!f.includes('thumbs-'));
 rmSync(dir,{recursive:true,force:true});mkdirSync(dir,{recursive:true});
 for(const [f,text] of want)writeFileSync(path.join(dir,path.basename(f)),text);
 writeFileSync(path.join(dir,path.basename(first[0])),first[1].replace('"kit":','"kit" :'));
 writeFileSync(path.join(dir,'cs_ffffffffffff.json'),'{}');
 const big=new Map(want);big.set(`${KIT_DIR}/cs_eeeeeeeeeeee.json`,'x'.repeat(KIT_FILE_MAX+1));big.set(thumbFile('light'),randomBytes(96*KIB).toString('base64'));
 writeFileSync(path.join(dir,'cs_eeeeeeeeeeee.json'),big.get(`${KIT_DIR}/cs_eeeeeeeeeeee.json`)!);writeFileSync(path.join(dir,'thumbs-light.json'),big.get(thumbFile('light'))!);
 const got=kitDirProblems(dir,big).join('\n');
 for(const [what,want2] of [['a changed byte',/differs/],['a file for no id',/cs_ffffffffffff\.json is not/],['a file above 54,848 B',/cs_eeeeeeeeeeee\.json is above/],['a sheet above 64 KiB gzip',/thumbs-light\.json is above/]] as const)if(!want2.test(got))wrong.push(`${what} passed`);
 rmSync(WORK,{recursive:true,force:true});
 return wrong;
}
const countFiles=(dir:string):number=>existsSync(dir)?readdirSync(dir,{withFileTypes:true}).reduce((n,e)=>n+(e.isDirectory()?countFiles(path.join(dir,e.name)):1),0):0;

// --- P3 (i): the Worker's kit route, in Node --------------------------------------------------------------------------
async function kitRoute(){
 const fake='cs_00000000000f' as CsId,late='cs_0000000000c1' as CsId,broken='cs_0000000000b0' as CsId,art=kitArtwork[P2_IDS[0]] as unknown as IconArt;
 const paths:string[]=[],lines:string[]=[],wrong:string[]=[];
 const assets={fetch:async(u:string)=>{const p=new URL(u).pathname;paths.push(p);
  if(p===`/kit/${fake}.json`||p===`/kit/${late}.json`)return new Response(JSON.stringify({spec:{kit:1},art}));
  if(p===`/kit/${broken}.json`)return new Response('{"spec":{},"art":{"light":1}}');
  if(p===`/art/${ART_VERSION}/database.json`)return new Response(JSON.stringify(artwork.database));
  return new Response('',{status:404});}} as unknown as Fetcher;
 const log=console.log;console.log=(...a:unknown[])=>{lines.push(a.map(String).join(' '));};
 try{
  await loadArtFromAssets([...P2_IDS,fake,broken,'database'],assets);
  if(paths.some(p=>P2_IDS.some(id=>p.includes(id))))wrong.push('a bundled P2 shape was fetched');
  if(paths.filter(p=>p===`/kit/${fake}.json`).length!==1||JSON.stringify(loadedKitArt(fake))!==JSON.stringify(art))wrong.push(`${fake} was not fetched once from /kit/ and kept`);
  if(!paths.includes(`/art/${ART_VERSION}/database.json`))wrong.push('a library icon did not go to /art/');
  if(loadedKitArt(broken)||!lines.some(l=>l.includes('kit_fetch_failed')&&l.includes(broken)))wrong.push('a malformed kit file was kept, or not logged');
  paths.length=0;await loadArtFromAssets([fake],assets);if(paths.length)wrong.push('a loaded shape was fetched again');
  let draws=0;
  const missing=()=>{const e=Object.assign(new Error('No art is loaded for this kit shape.'),{id:late});e.name='KitArtMissing';return e;};
  const r=await withArt([],assets,()=>{draws++;if(!loadedKitArt(late))throw missing();return 'drawn';});
  if(r!=='drawn'||draws!==2)wrong.push(`a KitArtMissing did not load the shape and redraw (${draws} draws)`);
  // Planted: an error that is not a missing art is thrown at once.
  draws=0;await withArt([],assets,()=>{draws++;throw new Error('not art');}).catch(()=>{});if(draws!==1)wrong.push('a plain error was retried');
 }finally{console.log=log;}
 return {ok:!wrong.length,detail:wrong.length?wrong.join('; '):`the six never fetched; ${fake} once from /kit/ and kept; a malformed file logged (kit_fetch_failed) and dropped; a KitArtMissing redraws once loaded; a plain error is not retried (planted)`};
}
const CREATE_KIT=['kit path: '],holdsCreateKit=(text:string)=>CREATE_KIT.some(k=>text.includes(k));
const ALL_ART_FILE='lib/architecture/kit-art-all.json';
type ArtMap=Record<string,Record<string,{clean:string;animated:string}>>;
/** 64-character openings of long paths in `art` that `skip` does not claim, by id. */
function openings(art:[string,ArtMap[string]][],skip:(x:string)=>boolean){const out=new Map<string,string>();for(const [id,a] of art)for(const s of Object.values(a))for(const x of [s.clean,s.animated])for(const k of x.matchAll(/\bd="([^"\\]{64})/g))if(!skip(k[1]))out.set(k[1],id);return out;}
const holds=(text:string,m:Map<string,string>)=>{const ids=new Set<string>();for(const k of text.matchAll(SLICE)){const id=m.get(k[1]);if(id)ids.add(id);}return ids;};
/** Every scan that reads the chunk texts: guarded modules, GPU code, createKit, and P3 kit art (an id kit-art-all.json
 *  holds and kit-art.json does not), with the six themselves scanned as if they were P3 as the positive control. */
function p3Scans(serverFiles:string[],clientFiles:string[]){
 const chunks:Scoped[]=[...serverFiles.map(f=>({file:`server/${f}`,text:readFileSync(path.join(SERVER,f),'utf8'),scope:new Set<'all'|'server'|'ssr'>(f.startsWith('ssr/')?['all','server','ssr']:['all','server'])})),
  ...clientFiles.map(f=>({file:`client/${f}`,text:readFileSync(path.join(CLIENT,f),'utf8'),scope:new Set<'all'|'server'|'ssr'>(['all'])}))];
 const short=(f:string)=>f.replace(/-[\w-]{8}\.js$/,'-*.js');
 const p3Art=existsSync(ALL_ART_FILE)?Object.entries((JSON.parse(readFileSync(ALL_ART_FILE,'utf8')) as {art:ArtMap}).art).filter(([id])=>!Object.hasOwn(kitArtwork,id)):[];
 const p3Slices=openings(p3Art,x=>slices.has(x)||kitSlices.has(x)),sixSlices=openings(Object.entries(kitArtwork),x=>slices.has(x));
 return {
  guarded:guardedScan(chunks),
  gpu:chunks.filter(c=>c.scope.has('server')&&GPU.test(c.text)).map(c=>short(c.file)),
  createKit:chunks.filter(c=>holdsCreateKit(c.text)).map(c=>short(c.file)),
  p3Art:{ids:p3Art.length,slices:p3Slices.size,chunks:chunks.filter(c=>holds(c.text,p3Slices).size).map(c=>short(c.file))},
  sixAsP3:chunks.filter(c=>holds(c.text,sixSlices).size).map(c=>short(c.file)),
 };
}

// --- measure ---------------------------------------------------------------------------------------------------------
async function measure(){
 if(!existsSync(`${SERVER}/wrangler.json`)||!existsSync(`${SERVER}/.vite/manifest.json`))throw new Error('No built Worker in dist/: run `npm run build` first.');
 mkdirSync(WORK,{recursive:true});
 const server=walk(SERVER).map(f=>scanChunk(SERVER,f)),clientFiles=walk(CLIENT,'_next'),client=clientFiles.map(f=>scanChunk(CLIENT,f));
 const art=new Map([...server.map(c=>[`server:${c.file}`,c.artRaw>0] as const),...client.map(c=>[`client:${c.file}`,c.artRaw>0] as const)]);
 const serverGraph=await graph(SERVER),manifest=JSON.parse(readFileSync(`${SERVER}/.vite/manifest.json`,'utf8')) as Record<string,{file:string}>;
 const reach=(files:string[])=>({chunks:files.length,art:files.some(f=>art.get(`server:${f}`)),artChunks:files.filter(f=>art.get(`server:${f}`)).map(f=>f.replace(/-[\w-]{8}\.js$/,'-*.js'))});
 const routes:Record<string,ReturnType<typeof reach>>={};
 for(const [src,m] of Object.entries(manifest).sort())if(/^app\/.*\/(route|page)\.tsx?$|^app\/page\.tsx$/.test(src))routes[src]=reach(serverGraph([m.file]));
 // The client home page: the bootstrap modules and the page's own preloads, with everything they import statically.
 const assets=(await import(pathToFileURL(path.resolve(SERVER,'vinext-client-assets.js')).href)).default as {appBootstrapPreinitModules:string[];dynamicPreloads:Record<string,string[]>};
 const homeEntries=[...assets.appBootstrapPreinitModules.map(f=>f.replace(/^\//,'')),...(assets.dynamicPreloads['app/page.tsx']||[])].filter(f=>f.endsWith('.js'));
 const homeFiles=(await graph(CLIENT))(homeEntries),home=sum(client.filter(c=>homeFiles.includes(c.file)));
 const rsc=server.filter(c=>!c.file.startsWith('ssr/')),ssr=server.filter(c=>c.file.startsWith('ssr/'));
 const hosted=hostChunks(server),all=sum(server);
 const startupRuns=[0,1,2].map(startupOnce);
 const sRoute=manifest['app/s/[id]/route.ts']?.file;
 const out={
  base:arg('--base')??'',measured:new Date().toISOString().slice(0,10),
  startupMs:{median:median(startupRuns),runs:startupRuns},
  server:{...sum(server),rsc:sum(rsc),ssr:sum(ssr)},
  client:{all:sum(client),home:{...home,entries:homeEntries.length}},
  graph:{index:reach(serverGraph(['index.js'])),routes},
  cold:SKIP_COLD?null:await cold(),
  heapSRouteMb:SKIP_COLD||!sRoute?null:heap(sRoute),
  perIdArt:perIdArt(),
  shares:await sharePaths(rsc.some(c=>c.artRaw>0)),
  kit:{ids:kitIds.length,raw:Buffer.byteLength(kitText),gzip:gz(kitText),chunks:[...kitScan(SERVER,walk(SERVER)),...kitScan(CLIENT,clientFiles)]},
  chunks:{server:server.map(c=>({file:c.file,raw:c.raw,gzip:c.gzip,artRaw:c.artRaw,artGzip:c.artGzip})),client:client.map(c=>({file:c.file,raw:c.raw,gzip:c.gzip,artRaw:c.artRaw,artGzip:c.artGzip}))},
  // P3: the ledger's hosts and host chunks (non-art gzip-6), the totals it compares, and the (j)/(k) scans.
  p3:{
   hosts:Object.fromEntries(Object.entries(HOSTS).map(([h,x])=>[h,{...x,chunks:hosted.filter(c=>c.hosts.includes(h)).map(c=>c.file)}])),
   chunks:hosted,code:all.gzip-all.artGzip,clientHome:home.gzip-home.artGzip,
   staticAssets:{distClient:countFiles(CLIENT)},
   kitArtSha256:createHash('sha256').update(kitText).digest('hex'),
   kitFiles:countFiles(path.join(CLIENT,'kit')),
   ...p3Scans(walk(SERVER),clientFiles),
  },
 };
 return out;
}
type Measured=Awaited<ReturnType<typeof measure>>;

// --- gates -----------------------------------------------------------------------------------------------------------
const m=await measure();
rmSync(WORK,{recursive:true,force:true});
if(arg('--out'))writeFileSync(arg('--out')!,JSON.stringify(m,null,1)+'\n');
if(MEASURE){console.log(JSON.stringify(m,null,1));process.exit(0);}
const b=JSON.parse(readFileSync(BASELINE,'utf8')) as Measured&{base:string};
const rows:{gate:string;ok:boolean;detail:string}[]=[],gate=(g:string,ok:boolean,detail:string)=>rows.push({gate:g,ok,detail});
const kib=(n:number)=>`${(n/KIB).toFixed(1)} KiB`,mb=(n:number)=>`${(n/1e6).toFixed(2)} MB`;
// (a)
gate('a startup CPU',m.startupMs.median<400,`${m.startupMs.median} ms non-idle (runs ${m.startupMs.runs.join(', ')}), baseline ${b.startupMs.median} ms, limit 400 ms`);
if(m.startupMs.median>b.startupMs.median+25)console.log(`ALERT: startup ${m.startupMs.median} ms is more than 25 ms above the baseline ${b.startupMs.median} ms.`);
// (b)
gate('b art in dist/server',m.server.artRaw<=b.server.artRaw,`${mb(m.server.artRaw)} raw, ${kib(m.server.artGzip)} gzip in ${m.server.artChunks.length} chunk(s); baseline ${mb(b.server.artRaw)}, ${kib(b.server.artGzip)} in ${b.server.artChunks.length}`);
gate('b no art in the RSC output',m.server.rsc.artChunks.length===0,m.server.rsc.artChunks.length?`art in ${m.server.rsc.artChunks.map(c=>c.file).join(', ')}`:`0 of ${m.server.rsc.files} RSC chunks hold art (baseline ${b.server.rsc.artChunks.length})`);
gate('b at most one SSR copy',m.server.ssr.artChunks.length<=1,`${m.server.ssr.artChunks.length} art chunk(s) under dist/server/ssr: ${m.server.ssr.artChunks.map(c=>`${c.file} (${c.icons} icons)`).join(', ')||'none'}`);
// (c)
for(const [route,files] of Object.entries(GATED)){
 const missing=files.filter(f=>!m.graph.routes[f]),withArt=files.filter(f=>m.graph.routes[f]?.art);
 gate(`c ${route}`,!missing.length&&!withArt.length,missing.length?`no built chunk for ${missing.join(', ')}`:withArt.length?`${withArt.join(', ')} import ${[...new Set(withArt.flatMap(f=>m.graph.routes[f].artChunks))].join(', ')}`:`${files.length} route chunk(s), no art (baseline: ${files.filter(f=>b.graph.routes[f]?.art).length} with art)`);
}
// (d)
gate('d index.js',!m.graph.index.art,`${m.graph.index.chunks} chunks statically reachable, ${m.graph.index.art?'with art: '+m.graph.index.artChunks.join(', '):'none holds art'}`);
// (e)
const code=(t:{gzip:number;artGzip:number})=>t.gzip-t.artGzip;
gate('e Worker non-art code',code(m.server)<=code(b.server)+60*KIB,`${kib(code(m.server))} gzip, baseline ${kib(code(b.server))}, change ${kib(code(m.server)-code(b.server))}, budget +60 KiB`);
gate('e client home art',m.client.home.artRaw<=b.client.home.artRaw,`${m.client.home.artRaw} B raw (${kib(m.client.home.artGzip)} gzip), baseline ${b.client.home.artRaw} B`);
gate('e client home non-art code',code(m.client.home)<=code(b.client.home)+40*KIB,`${kib(code(m.client.home))} gzip over ${m.client.home.files} chunks, baseline ${kib(code(b.client.home))}, change ${kib(code(m.client.home)-code(b.client.home))}, budget +40 KiB`);
// (f)
if(m.cold){
 const table=Object.entries(m.cold).map(([route,r])=>({route,status:r.status,firstMs:r.firstMs,secondMs:r.secondMs,baselineFirstMs:b.cold?.[route]?.firstMs??null,baselineSecondMs:b.cold?.[route]?.secondMs??null}));
 console.table(table);
 const slow=table.filter(r=>r.firstMs>=400||r.secondMs>=400),bad=table.filter(r=>!/^(200|404)/.test(r.status));
 gate('f cold first hits',!slow.length&&!bad.length,slow.length?`over 400 ms: ${slow.map(r=>`${r.route} ${r.firstMs} ms`).join(', ')}`:bad.length?`unexpected status: ${bad.map(r=>`${r.route} ${r.status}`).join(', ')}`:`all under 400 ms (median of 5 isolates); reported, not gated, against the baseline`);
}else gate('f cold first hits',true,'skipped (--skip-cold)');
// (g)
console.log(m.heapSRouteMb===null?'g heap: not measured':`g heap: importing the /s route chunk grows the Node heap by ${m.heapSRouteMb} MB (baseline ${b.heapSRouteMb} MB, target ≤ 20 MB${m.heapSRouteMb>20?', NOT MET':''}); reported, not gated`);
// (h)
const a=m.perIdArt;
gate('h per-id art',a.version===a.expectedVersion&&a.versions.length===1&&a.versions[0]===a.version&&a.files===artIds.length&&!a.extra&&!a.wrong,
 `ART_VERSION ${a.version??'missing'} (art hash ${a.expectedVersion}); dist/client/art holds [${a.versions.join(', ')}]; ${a.files} files, ${a.extra} extra, ${a.wrong} missing or different of ${artIds.length}`);
// (i)
gate('i share paths',m.shares.ok,m.shares.detail);
// (j)
const kit=m.kit,kitHeld=kit.chunks.filter(c=>c.ids>0),kitOdd=kitHeld.filter(c=>c.copies>1),kitCompiler=kit.chunks.filter(c=>c.compiler);
console.log(`j kit art: ${KIT_FILE} (${kit.ids} ids, ${kib(kit.raw)} raw, ${kib(kit.gzip)} gzip) in ${kitHeld.length} chunk(s): ${kitHeld.map(c=>`${c.file} (${c.ids} ids)`).join(', ')||'none'}; reported, and counted as code in (e), not as art`);
gate('j kit art once per chunk',!kitOdd.length,kitOdd.length?`more than one copy in ${kitOdd.map(c=>`${c.file} (${c.copies})`).join(', ')}`:`${kitHeld.length} chunk(s), one copy each`);
gate('j no shape compiler',!kitCompiler.length,kitCompiler.length?`the compiler is in ${kitCompiler.map(c=>c.file).join(', ')}`:`no chunk in dist/server or dist/client holds lib/shapes/compile.ts`);

// --- P3, against startup-baseline-p3.json (section 7, WS-E step 7) --------------------------------------------------
const p3b=JSON.parse(readFileSync(BASELINE_P3,'utf8')) as {base:string;p3:Measured['p3']},pb=p3b.p3,pm=m.p3;
// (e) the byte ledger
const sources=runtimeSources().filter(f=>!BUILD_ONLY.test(f)),sourceText=new Map(sources.map(f=>[f,readFileSync(f,'utf8')]));
const badHosts=Object.entries(HOSTS).flatMap(([h,x])=>{const in_=sources.filter(f=>sourceText.get(f)!.includes(x.marker));return in_.join()!==x.module?[`${h}'s marker is in ${in_.join(', ')||'no source'}, not ${x.module} alone`]:pm.hosts[h].chunks.length?[]:[`no dist/server chunk holds ${h}'s marker`];});
gate('e P3 host markers',!badHosts.length,badHosts.length?badHosts.join('; '):`${Object.keys(HOSTS).length} hosts, each marker in its own module alone, ${pm.chunks.length} host chunks in dist/server`);
const L=ledger(pb,pm),planted=ledgerControls(pb),cum=code(m.server)-code(b.server),sign=(n:number)=>n>=0?'+':'';
console.log(`P3 byte ledger: non-art gzip-6 per copy x copies, against ${p3b.base} (cap per item = per copy x its copies at ${p3b.base}):`);
for(const it of L.items)console.log(`  ${it.item.padEnd(66)} ${it.perCopy} KiB x ${it.was.length} (${it.was.join('+')||'none yet'}) = ${(it.perCopy*it.was.length).toFixed(1)} KiB${it.is.join()!==it.was.join()?`; now in ${it.is.join('+')||'none'}`:''}`);
for(const c of L.clusters)console.log(`  ${c.env} ${(c.now.join(' + ')||'(gone)').replace(/-[\w-]{8}\.js/g,'-*.js').padEnd(56)} ${sign(c.growth)}${c.growth} B of ${kibs(c.budget)} [${c.hosts.join(', ')}]`);
console.log(`  outside the host chunks ${sign(L.outside)}${L.outside} B (slack ${OUTSIDE_SLACK} B). Worker non-art ${kib(pm.code)}: P3 ${sign(L.total)}${kibs(L.total)} over ${p3b.base} (T = ${T_KIB} KiB); cumulative ${sign(cum)}${kibs(cum)} over ${b.base} (P2's line, +60 KiB).`);
const newCopies=L.items.filter(it=>it.added.length),over=L.clusters.filter(c=>c.growth>c.budget);
gate('e P3 item copies',!newCopies.length,newCopies.length?L.problems.filter(x=>x.includes('a new copy')).join('; '):`${L.items.filter(it=>it.is.length).length} items with copies, none in an environment new since ${p3b.base}`);
gate('e P3 host chunks',!over.length,over.length?L.problems.filter(x=>x.includes('over its')).join('; '):`${L.clusters.length} host chunk groups, each within the caps of the items it hosts`);
gate('e P3 outside the hosts',L.outside<=OUTSIDE_SLACK,`${sign(L.outside)}${L.outside} B outside the host chunks, slack ${OUTSIDE_SLACK} B`);
gate('e P3 Worker total',L.total<=T_KIB*KIB,`${sign(L.total)}${kibs(L.total)} over ${p3b.base}, T = ${T_KIB} KiB (re-based at M - S by WS-E step 1b)`);
gate('e P3 ledger controls',!planted.length,planted.length?planted.join('; '):'a new copy, a host chunk over its cap, growth outside the hosts and T + 1 KiB all fail; two SSR host chunks merged with the same bytes pass');
gate('e P3 client home',pm.clientHome<=pb.clientHome+CLIENT_HOME_KIB*KIB,`${kib(pm.clientHome)} gzip, ${sign(pm.clientHome-pb.clientHome)}${kibs(pm.clientHome-pb.clientHome)} over ${p3b.base}, budget +${CLIENT_HOME_KIB} KiB; cumulative ${sign(code(m.client.home)-code(b.client.home))}${kibs(code(m.client.home)-code(b.client.home))} over ${b.base} (P2's line, +40 KiB)`);
// (i) the kit route, in Node
const route=await kitRoute();
gate('i kit route (Node)',route.ok,route.detail);
// (j)
const sha=(t:string)=>createHash('sha256').update(t).digest('hex');
const pinned=(t:string)=>sha(t)===pb.kitArtSha256;
gate('j kit-art.json pinned',pinned(kitText)&&pm.kitArtSha256===pb.kitArtSha256&&!pinned(kitText.replace('"art"','"art" ')),`sha256 ${pm.kitArtSha256.slice(0,16)}…, the six-shape file pinned at ${p3b.base}${pm.kitArtSha256===pb.kitArtSha256?'':` (${pb.kitArtSha256.slice(0,16)}…)`}; a one-byte change does not match (planted)`);
const sixFound=pm.sixAsP3.filter(f=>kit.chunks.some(c=>c.ids>0&&f===c.file));
gate('j no P3 kit art',!pm.p3Art.chunks.length&&sixFound.length===kitHeld.length&&kitHeld.length>0,pm.p3Art.chunks.length?`P3 kit art in ${pm.p3Art.chunks.join(', ')}`:`${pm.p3Art.ids} P3 id(s) in ${ALL_ART_FILE} (${pm.p3Art.slices} path openings), in no chunk; the six, scanned as if they were P3, are found in all ${sixFound.length} chunks that bundle them (planted)`);
const kitProbe=holdsCreateKit('x;function f(w){throw new Error("kit path: "+w)}')&&!holdsCreateKit('x;')&&CREATE_KIT.every(k=>readFileSync('lib/shapes/kit/isogen.ts','utf8').includes(k));
gate('j no createKit',!pm.createKit.length&&kitProbe,pm.createKit.length?`createKit is in ${pm.createKit.join(', ')}`:`no chunk in dist/server or dist/client holds ${CREATE_KIT.map(k=>JSON.stringify(k)).join(', ')} (lib/shapes/kit/isogen.ts); a planted chunk holding it is caught`);
const gated=pm.guarded.filter(g=>!g.pending),waiting=pm.guarded.filter(g=>g.pending),noMarker=pm.guarded.filter(g=>g.exists&&!g.literals);
const sample=gated.find(g=>g.sample)?.sample,guardProbe=!!sample&&guardedScanProbe(sample);
gate('j guarded modules',!gated.some(g=>g.hits.length)&&!noMarker.length&&guardProbe,[...gated.filter(g=>g.hits.length).map(g=>`${g.name} (${g.why}): ${g.hits.slice(0,3).join('; ')}`),...noMarker.map(g=>`${g.name} has no string literal of its own to find it by: add one`)].join('; ')||`${gated.filter(g=>g.exists).map(g=>`${g.name} (${g.literals} literals, ${g.where})`).join(', ')}: in no chunk they must not reach; not yet created: ${gated.filter(g=>!g.exists).map(g=>g.name).join(', ')}; a planted chunk holding one is caught`);
for(const g of waiting)console.log(`j ${g.name} (${g.why}, ${g.where}): ${g.literals} literals, ${g.hits.length?`in ${g.hits.length} chunk(s), first ${g.hits[0]}`:'in no chunk'}; reported until ${g.pending}`);
const gpuProbe=['canvas.getContext("webgl2")','navigator.gpu.requestAdapter()','new GPUDevice'].every(t=>GPU.test(t))&&!GPU.test('Accelerator / GPU');
gate('j no GPU code',!pm.gpu.length&&gpuProbe,pm.gpu.length?`webgl, navigator.gpu or GPUDevice in ${pm.gpu.join(', ')}`:'no dist/server chunk holds webgl, navigator.gpu or GPUDevice; planted probes of each are caught and "Accelerator / GPU" is not (D37)');
// (k)
const kitWant=new Map([...kitOutputs().files].filter(([f])=>f.startsWith(`${KIT_DIR}/`))),kitBad=kitDirProblems(path.join(CLIENT,'kit'),kitWant),kitPlanted=kitDirControls(kitWant);
const perId=[...kitWant].filter(([f])=>!f.includes('thumbs-')).map(([,t])=>Buffer.byteLength(t)),sheets=THUMB_PALETTES.map(p=>gz(kitWant.get(thumbFile(p))!));
gate('k per-id kit files',!kitBad.length&&!kitPlanted.length&&perId.length>=P2_IDS.length,[...kitBad,...kitPlanted.map(x=>`planted: ${x}`)].join('; ')||`dist/client/kit holds ${perId.length} {spec, art} files (${Math.min(...perId)}-${Math.max(...perId)} B, cap ${KIT_FILE_MAX}) and ${sheets.length} thumbnail sheets (${Math.max(...sheets)} B gzip at most, cap ${THUMBS_MAX}), byte-equal to build-kit-art; a changed byte, a stray file and files over each cap are caught (planted)`);
const withinStatic=(n:number)=>n<=pb.staticAssets.distClient+STATIC_SLACK;
gate('static assets',withinStatic(pm.staticAssets.distClient)&&!withinStatic(pb.staticAssets.distClient+STATIC_SLACK+1),`${pm.staticAssets.distClient} files in dist/client (${sign(pm.staticAssets.distClient-pb.staticAssets.distClient)}${pm.staticAssets.distClient-pb.staticAssets.distClient} over ${p3b.base}), budget +${STATIC_SLACK}; P2's own ceiling is 8,000`);
for(const r of rows)console.log(`${r.ok?'pass':'FAIL'}  ${r.gate.padEnd(28)} ${r.detail}`);
const failed=rows.filter(r=>!r.ok);
if(failed.length){console.log(`FAIL: ${failed.length} of ${rows.length} startup and bundle gates (baselines ${b.base} and ${p3b.base}).`);process.exit(1);}
console.log(`PASS: ${rows.length} startup and bundle gates against the baselines at ${b.base} and ${p3b.base}: startup ${m.startupMs.median} ms, art in dist/server ${mb(m.server.artRaw)} (was ${mb(b.server.artRaw)}), no library art in the RSC output, per-id art complete; kit art ${kib(kit.gzip)} gzip in ${kitHeld.length} chunk(s), no shape compiler, no createKit, no P3 kit art; the P3 ledger ${sign(L.total)}${kibs(L.total)} of T = ${T_KIB} KiB (${sign(cum)}${kibs(cum)} over ${b.base}); ${perId.length} per-id kit files.`);
