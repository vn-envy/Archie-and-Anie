import {spawnSync} from 'node:child_process';
import {createHash,randomBytes} from 'node:crypto';
import {cpSync,existsSync,mkdirSync,readFileSync,readdirSync,realpathSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {gzipSync} from 'node:zlib';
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
import {KitArtMissing,hasKitArt,kitArt,onKitArtLoaded,setKitArtPlaceholder,strictKitArt} from '../lib/architecture/kit-art';
import {KIT_SHAPES,addLoadedSpec,assertShapes,isKitId,shapeById,shapeByName,specFor} from '../lib/shapes/registry';
import {canonicalJson} from '../lib/shapes/id';
import {ShapeError,type ShapeSpec} from '../lib/shapes/types';
import {KIT_DIR,P2_IDS,THUMB_PALETTES,kitOutputs,thumbFile} from './build-kit-art';
import {artEnvPlugin} from '../build/art-env-plugin';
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
 *    (e) Non-art code (total gzip minus art gzip). The Worker's line, baseline + 60 KiB, was retired by the Q13
 *        re-base (WS-E step 1b): the P3 ledger below gates the Worker, and prints its change over this baseline
 *        beside its own. Client home-page graph: art ≤ baseline, non-art gzip ≤ baseline + 40 KiB.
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
 *    (e) The byte ledger. The Worker is every module the deploy uploads, whatever its kind, as wrangler's own dry-run
 *        lists them (deployModules); one the module ledger cannot place counts whole outside every item.
 *        build/module-ledger-plugin.ts writes, for every chunk of the build, which source module each
 *        character came from (dist/.module-ledger). Each Worker item of section 7 is a set of modules; its bytes per
 *        copy are, in each chunk holding them, the chunk's non-art gzip-6 less the chunk's without them (leave one
 *        out), summed over the chunks of an environment (rsc, ssr), so a copy spread over two chunks counts once. Each
 *        copy may grow by the item's cap per copy, and a copy in an environment the baseline (or, for a new item, the
 *        plan) had none in fails the item by name; both print beside the bytes. Host markers, string literals each
 *        host module holds alone, must sit inside the ranges the ledger gives that module. Code outside every item may
 *        grow by OUTSIDE_SLACK; the Worker in all by T; the client home graph by 30 KiB. The cumulative change over
 *        8a68dbc prints beside it. Since the Q13 re-base (WS-E step 1b; integrator log, 21 Oct, call 8) the base is
 *        M - S: the baseline less S, what WS-0a's SSR guard on the studio importer removes (ssrGuardS, measured on
 *        days 0-2), with the IR item's ssr copy gone (lessS). P2's 8a68dbc + 60 KiB Worker line is retired. The items'
 *        caps times their copies sum to T, so a line added later is taken from another item's cap (ITEMS): the schema
 *        item's 1.25 KiB (call 6), the stand-in marks, and SCENE_EVENTS, whose copies may grow by 300 B raw in all. An
 *        item may hold part of its cap for a module not landed yet (the IR item: 429 B for lib/ir/icon-variety.ts).
 *        WS-G's client line: the router and its chip, lazy, at most 2.5 KiB gzip in the client chunks that hold them.
 *        Their entries in the client-asset manifest, which both Worker copies hold, are a Worker item at 0.1 KiB per
 *        copy (integrator log, 23 Oct, mid-morning, call 2), its 204 B taken from the full specs' cap. WS-D's carries=
 *        tokens and packetLegend in shapes.ts are an item at 0.5 KiB per copy on 2 copies (23 Oct, midday, call 2),
 *        its 1,024 B taken from the full specs' cap too (8.3 to 7.3 KiB). An item module in a dist/server chunk the
 *        ledger cannot place fails that item by name. Each `since` base is re-checked where its modules are unchanged.
 *        The client home line's items (integrator log, 23 Oct, call 1): render.ts is in the client home graph, so
 *        WS-C's engines are an item of that line, at most 5.0 KiB over their a3cff9d bytes there (HOME_BASE, measured
 *        on a fresh a3cff9d build), and the rest of the line at most 25 KiB; measured from the client module ledger.
 *    (i) --player-out <file> writes the built mountStory found in the RSC output (check-player-parity's second pass).
 *        The kit route of lib/art/worker.ts is probed in Node: a cs_ id outside the bundled six is fetched once from
 *        /kit/<id>.json, the six never, a malformed file is logged and not kept, and a KitArtMissing redraws.
 *    (j) kit-art.json is the pinned six-shape file; no chunk holds P3 kit art (an id kit-art-all.json adds); no
 *        runtime chunk holds createKit; by the module ledger, no chunk holds a build-time module (the kit, the
 *        compiler's schema and validator, the geometry gates, the scripts the runtime may not import), no dist/server
 *        chunk a client-only one (the studio panels, prepare.ts), and no dist/server/ssr chunk the importer or the
 *        domain resolver (WS-0a's SSR guard); no dist/server chunk holds webgl, navigator.gpu or GPUDevice (D37); and
 *        build/art-env-plugin.ts's kit swaps resolve to the none modules in every bundle.
 *    (k) dist/client/kit/ holds exactly build-kit-art's files, byte for byte: {spec, art} for every registry id, each
 *        at most KIT_FILE_MAX, and the 4 thumbnail sheets, each at most 64 KiB gzip.
 *    Static assets in dist/client (deploy.mjs's count) at most the baseline + 150.
 *  Each P3 gate evaluates planted faults in the same run and fails if one of them passes.
 *  Run: node --import tsx scripts/check-startup.ts [--measure [--base <sha>]] [--skip-cold] [--out <file>] [--player-out <file>] */
// es-module-lexer is not a dependency of this project. It is loaded from @vitejs/plugin-rsc, a direct dependency that
// declares it, so this check does not rest on npm hoisting it to the top of node_modules.
type Lexer={init:Promise<void>;parse:(source:string,name?:string)=>readonly [readonly {n:string|undefined;d:number;s:number;e:number}[],...unknown[]]};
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
/** dist/client's script and wasm files under `dir`, as gate (e) has always walked them. The Worker's modules are the
 *  deploy dry-run's (deployModules), not a walk. */
const walk=(root:string,dir='',out:string[]=[])=>{for(const n of readdirSync(path.join(root,dir),{withFileTypes:true})){const f=path.posix.join(dir,n.name);if(n.isDirectory()){if(n.name!=='.vite')walk(root,f,out);}else if(/\.(m?js|wasm)$/.test(n.name)&&n.name!=='edge.js')out.push(f);}return out;};
const sum=(cs:Chunk[])=>({files:cs.length,raw:cs.reduce((n,c)=>n+c.raw,0),gzip:cs.reduce((n,c)=>n+c.gzip,0),artRaw:cs.reduce((n,c)=>n+c.artRaw,0),artGzip:cs.reduce((n,c)=>n+c.artGzip,0),artChunks:cs.filter(c=>c.artRaw>0).map(c=>({file:c.file.replace(/-[\w-]{8}\.js$/,'-*.js'),raw:c.raw,artRaw:c.artRaw,artGzip:c.artGzip,icons:c.artIcons}))});

// --- the Worker's modules, as the deploy uploads them ---------------------------------------------------------------
/** wrangler's module types, as its dry-run table names them, and as Miniflare takes them. */
const MODULE_TYPES={esm:'ESModule',commonjs:'CommonJS','compiled-wasm':'CompiledWasm',text:'Text',buffer:'Data'} as const;
type WorkerModule={file:string;type:(typeof MODULE_TYPES)[keyof typeof MODULE_TYPES]};
/** The wrapper deploy.mjs writes into dist/server at deploy time for a Worker with custom domains
 *  (scripts/edge-wrapper.mjs). It is not part of the build, so a copy an earlier deploy left there is left out, as
 *  gate (e) has always left it out. */
const EDGE_WRAPPER='edge.js';
/** Every file under `root`, dot folders included, as posix paths relative to it. */
const filesUnder=(root:string,dir=''):string[]=>readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(n=>{const f=path.posix.join(dir,n.name);return n.isDirectory()?filesUnder(root,f):[f];});
/** Every module the Worker uploads, from wrangler's own account of the deploy: `wrangler deploy --dry-run --outdir`
 *  over the built wrangler.json under `server`. It uploads the main module and every file a module rule takes,
 *  imported or not, in any folder, dot folders too: the build's ESModule rule (**\/*.js, **\/*.mjs), then wrangler's
 *  defaults (.wasm, .txt, .html, .sql, .bin). Its table of attached modules (name and type), its module total and the
 *  files it writes to the outdir must agree, and each file it writes must be byte-equal to the one under `server`, so
 *  measuring `server` measures the upload. A file no rule takes (.json, .css, .map, .cjs) is not uploaded and not
 *  measured. Before 29 Oct gate (e) walked dist/server for .js, .mjs and .wasm, and the byte ledger kept the .js files
 *  only: an unplaced .mjs chunk counted in the Worker total but not outside every item, and a .txt, .html, .sql or
 *  .bin module counted nowhere (the 25 Oct controls review). Returns the modules, wrangler's Total Upload line, and
 *  what was left out. */
function deployModules(server=SERVER,out=path.join(WORK,'dry-run')):{modules:WorkerModule[];upload:string;left:string[]}{
 rmSync(out,{recursive:true,force:true});
 const config=path.join(server,'wrangler.json'),main=(JSON.parse(readFileSync(config,'utf8')) as {main:string}).main;
 const r=spawnSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','deploy','--dry-run','--config',config,'--outdir',out],{encoding:'utf8',env:{...childEnv(),WRANGLER_SEND_METRICS:'false'}});
 const text=`${r.stdout||''}${r.stderr||''}`.replace(/\x1b\[[0-9;]*m/g,''),fail=(why:string)=>new Error(`the deploy dry-run of ${config}: ${why}\n${text.slice(0,3000)}`);
 try{
  if(r.status!==0)throw fail(`wrangler exited ${r.status}`);
  const rows=[...text.matchAll(/^│ (\S.*?) +│ (\S+) +│ +[\d.]+ [KMG]?i?B +│$/gm)].map(m=>({file:m[1],type:m[2]}));
  const total=Number(/^│ Total \((\d+) modules?\)/m.exec(text)?.[1]??0),upload=/Total Upload: ([^\n]+)/.exec(text)?.[1]?.trim();
  if(rows.length!==total)throw fail(`its table names ${rows.length} modules, and its total says ${total}`);
  if(!upload)throw fail('it printed no Total Upload line');
  const unknown=rows.filter(x=>!Object.hasOwn(MODULE_TYPES,x.type));
  if(unknown.length)throw fail(`it uploads ${unknown.map(x=>`${x.file} as ${x.type}`).join(', ')}, a type this check does not know`);
  const named=[main,...rows.map(x=>x.file)],written=filesUnder(out).filter(f=>f!=='README.md'||named.includes(f));
  if([...written].sort().join('\n')!==[...named].sort().join('\n'))throw fail(`the ${written.length} files it wrote are not its main module and the ${rows.length} it attached`);
  const other=named.filter(f=>!existsSync(path.join(server,f))||!readFileSync(path.join(out,f)).equals(readFileSync(path.join(server,f))));
  if(other.length)throw fail(`it uploads ${other.slice(0,3).join(', ')} with bytes other than ${server}'s`);
  const left=main!==EDGE_WRAPPER&&rows.some(x=>x.file===EDGE_WRAPPER)?[EDGE_WRAPPER]:[],types=new Map(rows.map(x=>[x.file,MODULE_TYPES[x.type as keyof typeof MODULE_TYPES]]));
  return {modules:named.filter(f=>!left.includes(f)).map(f=>({file:f,type:f===main?'ESModule':types.get(f)!})),upload,left};
 }finally{rmSync(out,{recursive:true,force:true});}
}
/** The Worker's modules as measure() found them: the share and cold paths load these into Miniflare. */
let lastModules:WorkerModule[]=[];

// --- the static import graph ----------------------------------------------------------------------------------------
async function graph(root:string){
 await init;const cache=new Map<string,string[]>();
 const imports=(file:string)=>{
  if(cache.has(file))return cache.get(file)!;
  if(!/\.m?js$/.test(file)){cache.set(file,[]);return [];}
  const [found]=parse(readFileSync(path.join(root,file),'utf8'),file);
  const out=found.filter(i=>i.d===-1&&i.n&&(i.n.startsWith('.')||i.n.startsWith('/'))).map(i=>i.n!.startsWith('/')?i.n!.slice(1):path.posix.normalize(path.posix.join(path.posix.dirname(file),i.n!)));
  cache.set(file,out);return out;
 };
 /** Every chunk `entries` reach through static imports and re-exports (dynamic import() edges are lazy, not followed). */
 return (entries:string[])=>{const seen=new Set<string>(),todo=[...entries];while(todo.length){const f=todo.pop()!;if(seen.has(f)||!existsSync(path.join(root,f)))continue;seen.add(f);todo.push(...imports(f));}return [...seen];};
}

// --- startup CPU ----------------------------------------------------------------------------------------------------
type Profile={nodes:{id:number;callFrame:{functionName:string}}[];samples:number[];timeDeltas:number[]};
/** `wrangler check startup` builds the Worker with an inner `wrangler deploy --dry-run`, and passes that deploy only
 *  what --args holds: not its own --config. Without --args the deploy looks for a config itself, through the build's
 *  .wrangler/deploy/config.json redirect. In a tree with no redirect (a copied dist/, say) it found none, and
 *  wrangler's auto-configuration then ran `npm install --save-dev wrangler@latest` in that tree (the 29 Oct controls
 *  review). So the built config is passed to the inner deploy too, as one argument, since wrangler splits --args on
 *  spaces. */
const startupArgs=(config:string)=>{if(/\s/.test(config))throw new Error(`wrangler check startup: the config path ${config} has a space, and --args cannot carry it`);return ['check','startup','--config',config,`--args=--config=${config}`];};
function startupOnce(n:number){
 const out=path.join(WORK,`startup-${n}.cpuprofile`);rmSync(out,{force:true});
 const r=spawnSync(process.execPath,['node_modules/wrangler/bin/wrangler.js',...startupArgs(`${SERVER}/wrangler.json`),'--outfile',out],{encoding:'utf8',env:{...childEnv(),WRANGLER_SEND_METRICS:'false'}});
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
 if(!lastModules.length)throw new Error('worker(): the Worker\'s modules are not read yet (measure() reads them from the deploy dry-run)');
 const modules=lastModules.map(m=>({type:m.type,path:path.join(SERVER,m.file)})).sort((a,b)=>Number(b.path===`${SERVER}/index.js`)-Number(a.path===`${SERVER}/index.js`));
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
  const rsc=lastModules.filter(x=>!x.file.startsWith('ssr/')&&x.type==='ESModule').map(x=>readFileSync(path.join(SERVER,x.file),'utf8'));
  if(!players.size||[...players].some(src=>!rsc.some(t=>t.includes(src))))throw new Error(`the inlined player is not the built mountStory (${players.size} distinct sources)`);
  if(arg('--player-out')){if(players.size!==1)throw new Error(`--player-out: the shares inline ${players.size} distinct player sources, wanted one`);writeFileSync(arg('--player-out')!,[...players][0]);}
  // The Worker's own account of its art: no retries, no failed fetches, and only the files this diagram draws.
  // A kit shape outside the bundled six is fetched from /kit/<id>.json (3.13), a library icon from /art/.
  const expected=artIdsOf(want.project.architecture).filter(id=>!(P2_IDS as readonly string[]).includes(id)).map(id=>id.startsWith('cs_')?`/kit/${id}.json`:`/art/${ART_VERSION}/${id}.json`).sort(),fetched:string[]=[];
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
/** Host modules, each found in dist/server by a string literal that no other runtime source holds. Gate (e) checks that
 *  each marker is its module's alone in the sources, and that in the built chunks it sits inside the ranges the module
 *  ledger gives that module: so the ledger places the hosts where they really are. */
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
type Env='rsc'|'ssr';
/** Section 7's Worker items: the modules whose bytes are the item's, the modules whose chunks are its copies when they
 *  are not the same (registry-ids.json lives where registry.ts does), the environments a new item may first appear in,
 *  and its cap per copy, KiB gzip. Narration and the player batch (D35) both edit mountStory in story-player.ts, so they
 *  are one item at 1 + 1 KiB per copy. The caps times the copies sum to T (gate 'e P3 ledger caps'), so a line added
 *  later, or a cap raised, is taken from another item's cap, never from T:
 *  - the schema item is 1.25 KiB per copy (integrator log, 21 Oct, call 6), which also holds the ~30 B of `mark` on
 *    nodeV2 (p3-icon-variety.md section 9);
 *  - the lines reserved on 22 Oct for later streams: SCENE_EVENTS (WS-G, split plan 8.3 and S5: the Worker grows by
 *    at most 0.3 KB raw) and the stand-in marks (icon variety section 9, 0.6 KiB per copy on 2 Worker copies; the
 *    client home copy is in the client's +30 KiB);
 *  - each of these is taken from the item with the most measured slack, as call 6 says. On the merged tree (1d7677a)
 *    that was the layout item, at +142 B rsc and +275 B ssr of 4.5 KiB per copy, so it went to 3.5 KiB per copy;
 *  - 23 Oct, call 1: with WS-C's engines and WS-A's carry items measured, the layout item is 5.0 KiB per copy (+1.5 x 2
 *    = +3,072 B) and the IR item 4.0 KiB per copy (+1.5 x 1 = +1,536 B), +4,608 B in all. The two items with the
 *    most measured slack give the same 4,608 B: the full specs (10,240 B of slack, no copy yet) go from 10 to 8.5 KiB
 *    (-1,536 B), and the shape index (5,120 B, no copy yet) from 5 to 2 KiB (-3,072 B). Both are the lesson's lazy
 *    chunk, and both are what Q13's ASSETS path would move off the Worker after the day-17 sync. 8.5 KiB holds the six
 *    and the plan's 70 P3 specs at the 109 B each that WS-Bb's 8 drafts cost (1,043 + 70 x 109 = 8,673 B of 8,704 B);
 *    2 KiB holds 70 index entries of the structural fields (name, domains, fallbackIcon, kind, requires: about 1.6 KiB
 *    from the same 8 sidecars), not entries that carry each sidecar's object and useWhen text (about 6.0 KiB, over
 *    the old 5 KiB as well). WS-C's engines are also an item of the client home line (HOME_ENGINES).
 *  - 23 Oct, mid-morning, call 2: WS-G's lazy chunks add their entries to the client-asset manifest
 *    (vinext-client-assets.js), which both Worker copies hold: 396 B raw and 54 B gzip-6 per copy on a throwaway merge
 *    of p3-G-lists (156eaef). That counts against the Worker, so it is booked under G's line as its own item, 0.1 KiB
 *    per copy on 2 copies (102 x 2 = 204 B). The item with the most measured slack gives it: the full specs (8,704 B,
 *    still no copy) go from 8.5 to 8.3 KiB (8,704 - 8,499 = 205 B). The caps then sum to 43,006 B of T = 43,008 B.
 *    8.3 KiB holds the six and 68 P3 specs at 109 B each (1,043 + 68 x 109 = 8,455 B), not 70; if the specs outgrow
 *    it, Q13's ASSETS path moves them off the Worker after the day-17 sync, with no T raise.
 *  - 23 Oct, midday, call 2: the carries= item (D18, WS-D's carries tokens and packetLegend in shapes.ts), 0.5 KiB per
 *    copy on its 2 Worker copies (rsc shares, ssr render), 512 x 2 = 1,024 B. Its base is shapes.ts where it holds only
 *    WS-0a's seams (blob ac0fa19, eb042a3): 366 B rsc and 373 B ssr, which leave the code outside every item. D's
 *    carries measure 439 and 433 B over it (call 2). WS-0a's own seam bytes in shapes.ts (a3cff9d's 731245b to
 *    ac0fa19: the carries parameter and packetLegend) leave the outside line with that base.
 *    The donor reading, stated: an item's measured slack is its cap times its copies less its measured growth and the
 *    bookings in it, with an item that has no copy yet counted at its whole cap (as in 5bd544d and 174054b); items whose
 *    cap a call has just set are not donors (layout and IR, call 1; the schema item, call 6; G's manifest item). By
 *    that reading the full specs have the most (8,499 B, no copy), then registry-ids.json (4,736 B on WS-E alone) and
 *    narration (4,077 B on WS-E alone, about 2,690 B with D). So the full specs go from 8.3 to 7.3 KiB
 *    (8,499 - 7,475 = 1,024 B), and the caps still sum to 43,006 B of T = 43,008 B. 7.3 KiB holds the six and 59 P3
 *    specs (1,043 + 59 x 109 = 7,474 B), not 70: from the 60th, the specs need Q13's ASSETS path (after the day-17
 *    sync). The other two have little slack once their planned growth is in: 70 more ids cost about 2,277 B per copy
 *    against registry-ids.json's 2,560 B (about 79 B left per copy), and narration keeps 1 KiB per copy for D35.
 *  - 23 Oct, evening: the IR item's cap (evening call 3) and WS-C's presentation.ts (WS-C's entry, call 3), measured on
 *    the wave-1 throwaway (E + C af8c926 + G cd73741 + D 0259752). The donor reading for these two: an item's measured
 *    slack is its cap times its copies less its measured growth, its bookings and the growth the plan or a call
 *    reserves for it, and a donor's cap per copy may not fall below its largest copy's growth with those. Items whose
 *    cap a call has just set are not donors.
 *    - The IR item is 4,410 B on its one copy (E + C1 + G + A read 4,409 B), +314 B. Narration gives it, as the call
 *      says, keeping D35's 1 KiB per copy whole: 2,048 - 157 = 1,891 B per copy (2 x 157 = 314 B). Narration itself
 *      then has 1,891 - 1,024 = 867 B per copy, and measures rsc +695 B and ssr +772 B (95 B left on the ssr copy).
 *    - ROUTE_PATH and routesFor are an item of their own, 0.15 KiB (154 B) on the one copy they grow in, rsc: +120 B
 *      on E + C, +80 B on the wave-1 tree. presentation.ts's ssr copy (publicProject) does not move, and stays outside
 *      every item. The base is presentation.ts as WS-0b left it (blob 2025c3a), measured on E at 588c4ef. By the
 *      reading above the kit runtime has the most measured slack: 3,072 - 1,171 - 797 = 1,104 B, with no planned
 *      growth (3.13 has landed). Next come the studio code (1,536 - 565 = 971 B, less about 300 B for icon variety's
 *      studio line) and narration (581 B beyond D35, 267 B after the IR's 314 B). registry-ids.json reads 5,120 - 387
 *      = 4,733 B, but 70 more ids at about 2,277 B per copy leave about 78 B per copy; the full specs (no copy) hold
 *      their 59 specs with 1 B left at 109 B a spec, and batch 1 averages about 123 B (WS-Bb, 23 Oct evening). So the
 *      kit runtime goes from 1,536 to 1,459 B per copy (2 x 77 = 154 B), and keeps 288 B on its rsc copy (+1,171 B;
 *      254 B on E alone, +1,205 B) and 662 B on its ssr copy. The one kit runtime growth in view is the ASSETS path for
 *      the specs past the 59th, after the day-17 sync; it fits in what the rsc copy keeps, or it asks first.
 *    The caps still sum to 43,006 B of T = 43,008 B (+314 - 314 + 154 - 154).
 *  - 29 Oct, the budgets review's note: ROUTE_PATH's cap sat inside leave-one-out noise. The same presentation.ts blob
 *    (WS-C's, af8c926) reads +120 B on E + C and +80 B on the wave-1 tree: 40 B apart, with no change to its code.
 *    SINCE_NOISE (96 B) is how far the ledger already lets an unchanged module read from its base. At 154 B the cap
 *    left 34 B over the larger reading, so a later merge that moves nothing in presentation.ts could fail it. So an
 *    item may record `readings`, its landed code's growth per copy as measured on named trees, and gate 'e P3 ledger
 *    caps' holds its cap to at least the largest reading plus SINCE_NOISE. ROUTE_PATH's is 120 + 96 = 216 B. The
 *    62 B come from the item with the most measured slack, by the reading above: the kit runtime, 2,918 - 1,171 - 797
 *    = 950 B on the wave-1 tree (857 B on E alone), with no planned growth but the ASSETS path past the 59th spec.
 *    Next come the studio code (about 671 B, after icon variety's 300 B) and the shape index (about 410 B beyond its
 *    70 planned entries, no copy yet). The kit runtime goes from 1,459 to 1,428 B per copy (2 x 31 B) and keeps 223 B
 *    on its rsc copy (+1,205 B on E alone; 257 B at +1,171 B on the wave-1 tree) and 572 B on its ssr copy (+856 B),
 *    each more than SINCE_NOISE. Real growth in presentation.ts still fails ROUTE_PATH once it passes the noise.
 *    The caps still sum to 43,006 B of T = 43,008 B (+62 - 62).
 *  `since` is the base of an item a3cff9d's baseline does not itemise: its bytes per copy there, which move out of the
 *  base's code outside every item, measured where its modules are the blobs `blobs` names (`of` says whose: a3cff9d's
 *  own, or for the carries= item WS-0a's seams). Gate 'e P3 since bases' re-checks each base on the build where every
 *  one of its modules is still that blob: each copy must read within SINCE_NOISE of it. `rawCap` caps the raw
 *  characters its copies grow by in all. `booked` holds part of its cap for a named module that has not landed yet:
 *  the copy's growth and the bookings not landed must fit the cap together. `manifest` marks an item that holds no
 *  module: its bytes are WS-G's entries in the client-asset manifest (sideManifest), which would otherwise count whole
 *  outside every item. `envs` limits an item to the copies it names: in another environment its modules are code
 *  outside every item (presentation.ts's ssr copy). `readings` are the landed code's growth per copy, B gzip-6, on
 *  the trees they name: the cap must hold the largest plus SINCE_NOISE, so noise alone cannot fail the item. */
type Item={item:string;modules:RegExp;hosts?:RegExp;envs?:Env[];planned?:Env[];perCopy:number;since?:{measured:string;of:string;blobs:Record<string,string>;gzip:Partial<Record<Env,number>>;raw:Partial<Record<Env,number>>};rawCap?:number;booked?:{module:string;what:string;bytes:number}[];manifest?:true;readings?:Record<string,number>};
const ITEMS:Item[]=[
 {item:'layout engines, geometry, path, scaffold, router occupancy',modules:/^lib\/architecture\/(?:render|geometry|path|routing|scaffold)\.ts$|^lib\/architecture\/layouts\/(?!validate\.ts$)/,perCopy:5},
 {item:'viewProblem and the version-2 schema checks',modules:/^lib\/studio\/project\.ts$|^lib\/architecture\/layouts\/validate\.ts$/,perCopy:1.25},
 {item:'IR grammar, planView, inferLoop, profile-2 rules and aliases',modules:/^lib\/ir\/[^/]+\.ts$/,perCopy:4410/KIB,booked:[{module:'lib/ir/icon-variety.ts',what:'standInMarks and the same-thing key (icon variety section 9, WS-A 4.13)',bytes:429}]},
 {item:'registry-ids.json',modules:/^lib\/shapes\/registry-ids\.json$/,hosts:/^lib\/shapes\/registry\.ts$/,perCopy:2.5},
 {item:'kit runtime: sha256, the kit-art and spec chains, the art route',modules:/^lib\/shapes\/(?:registry|registry-none|sha256)\.ts$|^lib\/architecture\/kit-art\.ts$|^lib\/art\/(?:source|worker|kit-none)\.ts$/,perCopy:1428/KIB},
 {item:'full specs (registry-all), lazy',modules:/^lib\/shapes\/registry-all\.json$/,planned:['rsc'],perCopy:7.3},
 {item:'shape index, lazy',modules:/^lib\/shapes\/shape-index\.json$|^lib\/ir\/indexed-shapes\.json$/,planned:['rsc'],perCopy:2},
 {item:'narration and the player batch (D35)',modules:/^lib\/studio\/(?:story-player|story-player-narrated|story-schedule|captions)\.ts$/,perCopy:1891/KIB},
 {item:'studio code that stays static',modules:/^components\/studio\/(?:diagram-studio|studio-tab|icon-report)\.tsx$|^lib\/studio\/kit-client\.ts$/,perCopy:1.5},
 {item:'stand-in marks (icon variety)',modules:/^lib\/architecture\/stand-in-marks\.ts$/,planned:['rsc','ssr'],perCopy:0.6},
 {item:'SCENE_EVENTS (WS-G, S5)',modules:/^lib\/studio\/referrals\.ts$/,perCopy:0.3,rawCap:300,since:{measured:'1d7677a',of:"a3cff9d's",blobs:{'lib/studio/referrals.ts':'35da0dae67db0ebeb59cb5b2bf4dae8f50dba23e'},gzip:{rsc:277},raw:{rsc:456}}},
 {item:'WS-G\'s lazy chunks in the client-asset manifest',modules:/(?!)/,manifest:true,planned:['rsc','ssr'],perCopy:0.1},
 {item:'carries= tokens and packetLegend (D18, WS-D)',modules:/^lib\/architecture\/shapes\.ts$/,perCopy:0.5,since:{measured:'27a71b5',of:"WS-0a's seams (eb042a3), as call 2 measures D's carries over them",blobs:{'lib/architecture/shapes.ts':'ac0fa19f123547df071339d925f0fab4387702af'},gzip:{rsc:366,ssr:373},raw:{rsc:1080,ssr:1080}}},
 {item:'ROUTE_PATH and routesFor (WS-C, presentation.ts, rsc only)',modules:/^lib\/studio\/presentation\.ts$/,envs:['rsc'],perCopy:216/KIB,readings:{'E + C af8c926, 23 and 29 Oct':120,'E + C af8c926 + G cd73741 + D 0259752, 23 and 29 Oct':80},since:{measured:'588c4ef',of:"WS-0b's (2025c3a), as WS-C's entry measures ROUTE_PATH and routesFor against E",blobs:{'lib/studio/presentation.ts':'2025c3af217f69199d4b26d4160cef5dad23863a'},gzip:{rsc:3821},raw:{rsc:11504}}},
];
/** T (Q13, approved 20 Oct); code outside every item (hash and import-line noise); the client home line; static files. */
const T_KIB=42,OUTSIDE_SLACK=1024,CLIENT_HOME_KIB=30,STATIC_SLACK=150;
/** WS-G's client line (split plan 8.3 and A.2): the router and its chip load with the Lesson tab, so no chunk of the
 *  client home graph holds them, and every client chunk that does counts whole, at most 2.5 KiB gzip in all. On the
 *  Worker their code is 0 B: gate (j) guards both out of dist/server. Their entries in the client-asset manifest are
 *  on the Worker, and are an item of the ledger (23 Oct, mid-morning, call 2). The line is the chunks this build wrote,
 *  read from dist/client at gzip-6 as WS-G measures them, so at each merge it is the merged tree's own figure, never a
 *  figure carried from G's branch (23 Oct, evening, call 1): 2,547-2,549 B at p3-G-lists2 (cd73741), 2,552 B on the
 *  wave-1 throwaway (E + C af8c926 + G + D 0259752), where the chip's chunk names the merged tree's hashed imports.
 *  Where G's modules are in the tree but no client chunk of the build holds them, the line cannot be read, and fails. */
const SIDE_MODULES=['lib/architecture/lesson-side.ts','components/studio/lesson-side-chip.tsx'],SIDE_CLIENT_KIB=2.5;
/** The client-asset manifest (vinext-client-assets.js, one in each Worker copy) names every lazy client chunk
 *  (lazyChunks) and, for every dynamic import target, the chunks it preloads, its own chunk first (dynamicPreloads).
 *  G's lazy chunks are the client chunks that hold one of SIDE_MODULES, and every chunk that only they import
 *  dynamically: the chip reads WS-F's templates.ts through import(), which gives templates.ts a chunk and an entry of
 *  its own. Their entries are the manifest item's bytes, measured as every item is, by leaving them out. SIDE_LAZY is
 *  set from the build by measure(). */
let SIDE_LAZY=new Set<string>();
const MANIFEST_FILE='vinext-client-assets.js',MANIFEST_HEAD='export default ',MANIFEST_TAIL=';\n';
type ClientManifest={lazyChunks:string[];dynamicPreloads:Record<string,string[]>};
/** G's lazy chunks: those holding SIDE_MODULES, then, until none is added, any chunk all of whose dynamic importers are
 *  G's. */
function sideLazyChunks(members:Map<string,Set<string>>,dynamic:Map<string,string[]>):Set<string>{
 const out=new Set([...members].filter(([,m])=>SIDE_MODULES.some(x=>m.has(x))).map(([f])=>f)),by=new Map<string,Set<string>>();
 for(const [f,targets] of dynamic)for(const t of targets){if(!by.has(t))by.set(t,new Set());by.get(t)!.add(f);}
 for(let grew=true;grew;){grew=false;for(const [t,importers] of by)if(!out.has(t)&&[...importers].every(f=>out.has(f))){out.add(t);grew=true;}}
 return out;
}
/** Each client chunk's dynamic import() targets, as paths under `root`. The build writes them as template literals
 *  (import(`./x-<hash>.js`)), which the lexer finds but leaves unnamed, so the specifier is read from the text. */
async function dynamicTargets(root:string,files:string[]):Promise<Map<string,string[]>>{
 await init;const out=new Map<string,string[]>();
 for(const file of files.filter(f=>f.endsWith('.js'))){
  const text=readFileSync(path.join(root,file),'utf8'),[found]=parse(text,file),targets:string[]=[];
  for(const i of found){
   if(i.d<0)continue;
   const spec=i.n??/^`([^`$]*)`$/.exec(text.slice(i.s,i.e))?.[1];
   if(spec&&(spec.startsWith('.')||spec.startsWith('/')))targets.push(spec.startsWith('/')?spec.slice(1):path.posix.normalize(path.posix.join(path.posix.dirname(file),spec)));
  }
  if(targets.length)out.set(file,targets);
 }
 return out;
}
/** G's entries in one client-asset manifest: how many, and their gzip-6 and raw bytes, as the manifest less the
 *  manifest without them. The file is `export default <JSON>;\n` as JSON.stringify writes it; a file in any other form
 *  cannot be measured, and says why. */
function sideManifest(text:string,side:Set<string>):{gzip:number;raw:number;entries:number;problem?:string}{
 const none={gzip:0,raw:0,entries:0},bad=(why:string)=>({...none,problem:`${MANIFEST_FILE} ${why}, so WS-G's entries in it cannot be measured`});
 if(!text.startsWith(MANIFEST_HEAD)||!text.endsWith(MANIFEST_TAIL))return bad(`is not "${MANIFEST_HEAD}<JSON>;"`);
 let m:ClientManifest;
 try{m=JSON.parse(text.slice(MANIFEST_HEAD.length,-MANIFEST_TAIL.length)) as ClientManifest;}catch{return bad('does not parse as JSON');}
 if(MANIFEST_HEAD+JSON.stringify(m)+MANIFEST_TAIL!==text)return bad('is not written as JSON.stringify writes it');
 if(!Array.isArray(m.lazyChunks)||!m.dynamicPreloads||typeof m.dynamicPreloads!=='object')return bad('has no lazyChunks or dynamicPreloads');
 const ours=(f:string|undefined)=>!!f&&side.has(f.replace(/^\//,''));
 const lazy=m.lazyChunks.filter(f=>!ours(f)),preloads=Object.entries(m.dynamicPreloads).filter(([,v])=>!ours(v[0]));
 const entries=m.lazyChunks.length-lazy.length+Object.keys(m.dynamicPreloads).length-preloads.length;
 if(!entries)return none;
 const without=MANIFEST_HEAD+JSON.stringify({...m,lazyChunks:lazy,dynamicPreloads:Object.fromEntries(preloads)})+MANIFEST_TAIL;
 return {gzip:gz(text)-gz(without),raw:text.length-without.length,entries};
}
const envOf=(file:string):Env=>file.startsWith('ssr/')?'ssr':'rsc';
const kibs=(n:number)=>`${(n/KIB).toFixed(2)} KiB`;
/** An item's cap per copy in whole bytes, as 'ledger caps' counts it in T and 'items per copy' holds each copy to it:
 *  0.15 KiB is 154 B in both. Before 25 Oct a copy was held to 153.6 B, so to 153 B, while T counted 154 B. */
const capBytes=(it:{perCopy:number})=>Math.round(it.perCopy*KIB);
/** An item's cap per copy as the calls give it: in KiB, or in bytes where a call set it in bytes (the IR item's 4,410 B). */
const capOf=(it:{perCopy:number})=>Math.abs(it.perCopy*100-Math.round(it.perCopy*100))<1e-9?`${it.perCopy} KiB`:`${capBytes(it).toLocaleString('en-US')} B`;
/** The library art's module: left out of every chunk before an item is measured, as (e) leaves art out. */
const ART_MODULE=/^lib\/architecture\/isometry-data\.json$/;
const LEDGER_DIR='dist/.module-ledger';
type Placed={file:string;env:Env;text:string;modules:Record<string,number[]>|null;why?:string;members?:string[]};
/** The Worker's modules `files` with the source module of each character, from build/module-ledger-plugin.ts. Each
 *  chunk it names must be the built file (sha256). Any other of `files`, whatever its kind (written by a plugin, not
 *  bundled), is unplaced, and is read from `root` (the planted controls measure a copy of dist/server). */
function placedChunks(files:string[],root=SERVER):Placed[]{
 const out=new Map<string,Placed>();
 for(const env of ['rsc','ssr'] as const){
  const f=path.join(LEDGER_DIR,`${env}.json`);
  if(!existsSync(f))throw new Error(`${f} is missing: build with build/module-ledger-plugin.ts (npm run build).`);
  const l=JSON.parse(readFileSync(f,'utf8')) as {outDir:string;chunks:{file:string;sha256:string;modules:Record<string,number[]>|null;why?:string;members?:string[]}[]};
  for(const c of l.chunks){
   const file=path.posix.relative(SERVER,path.posix.join(l.outDir,c.file)),p=path.join(SERVER,file);
   if(!existsSync(p)||createHash('sha256').update(readFileSync(p,'utf8')).digest('hex')!==c.sha256)throw new Error(`${f}: ${file} is not the built file: rebuild.`);
   out.set(file,{file,env,text:readFileSync(p,'utf8'),modules:c.modules,why:c.why,members:c.members});
  }
 }
 return files.map(file=>out.get(file)??{file,env:envOf(file),text:readFileSync(path.join(root,file),'utf8'),modules:null,why:'not a bundle chunk (a plugin writes it)'});
}
/** The [start, end) ranges of the modules `test` matches, sorted. */
const rangesOf=(c:Pick<Placed,'modules'>,test:(m:string)=>boolean)=>Object.entries(c.modules??{}).filter(([m])=>test(m)).flatMap(([,r])=>r.flatMap((x,i)=>i%2?[]:[[x,r[i+1]]])).sort((a,b)=>a[0]-b[0]);
const cut=(text:string,ranges:number[][])=>{let out='',at=0;for(const [s,e] of [...ranges].sort((a,b)=>a[0]-b[0])){if(s>at)out+=text.slice(at,s);at=Math.max(at,e);}return out+text.slice(at);};
/** Per item and environment: gzip bytes per copy, by chunk; raw characters; and the gzip bytes of each booked module
 *  that has landed, by booking. */
type ItemBytes=Record<string,Partial<Record<Env,{bytes:number;chunks:Record<string,number>;raw?:number;booked?:Record<string,number>}>>>;
type Ledger={items:ItemBytes;copies:Record<string,Env[]>;outside:number;unplaced:{file:string;bytes:number;why:string}[];blind?:{item:string;env:Env;file:string}[];manifest?:{file:string;env:Env;gzip:number;raw:number;entries:number;problem?:string}[]};
/** Each item's non-art gzip-6 per copy: in every chunk holding its modules, the chunk's gzip less the gzip of the chunk
 *  without them (leave one out), summed over the chunks of an environment, so one copy is counted once however many
 *  chunks of that environment hold it. `outside` is the gzip of every chunk with all items (and art) left out; an
 *  unplaced chunk counts there whole, except WS-G's entries in a client-asset manifest (`side`, G's lazy client
 *  chunks), which count in the manifest item. An unplaced chunk that renders one of an item's modules (its `members`)
 *  is listed under that item (`blind`), as homeItems does for the client: the item cannot be measured there, so
 *  ledger() fails it by name rather than let its bytes count only as growth outside every item. */
/** Whether `it` is measured in `env`'s copies: an item with `envs` counts its modules only there. */
const inEnv=(it:Item,env:Env)=>!it.envs||it.envs.includes(env);
function measureLedger(chunks:Placed[],nonArt:(file:string)=>number,side:Set<string>=SIDE_LAZY):Ledger{
 const items:ItemBytes={},copies:Record<string,Env[]>={},unplaced:Ledger['unplaced']=[],blind:NonNullable<Ledger['blind']>=[],manifest:NonNullable<Ledger['manifest']>=[];let outside=0;
 const mi=ITEMS.find(it=>it.manifest);
 for(const c of chunks){
  if(!c.modules){
   for(const it of ITEMS)if(inEnv(it,c.env)&&c.members?.some(m=>it.modules.test(m)))blind.push({item:it.item,env:c.env,file:c.file});
   let bytes=nonArt(c.file),why=c.why??'';
   if(mi&&path.posix.basename(c.file)===MANIFEST_FILE){
    const s=sideManifest(c.text,side);manifest.push({file:c.file,env:c.env,...s});
    if(s.entries&&!s.problem){
     const at=((items[mi.item]??={})[c.env]??={bytes:0,chunks:{}});at.bytes+=s.gzip;at.chunks[c.file]=s.gzip;at.raw=(at.raw??0)+s.raw;
     copies[mi.item]=[...new Set([...copies[mi.item]??[],c.env])].sort() as Env[];bytes-=s.gzip;why+=`, less WS-G's ${s.entries} entries (${s.gzip} B), counted in their item`;
    }
   }
   outside+=bytes;unplaced.push({file:c.file,bytes,why});continue;
  }
  const art=rangesOf(c,m=>ART_MODULE.test(m)),whole=gz(cut(c.text,art)),all:number[][]=[];
  for(const it of ITEMS){
   if(!inEnv(it,c.env))continue;
   const r=rangesOf(c,m=>it.modules.test(m));
   if(r.length||rangesOf(c,m=>!!it.hosts?.test(m)).length)copies[it.item]=[...new Set([...copies[it.item]??[],c.env])].sort() as Env[];
   if(!r.length)continue;
   all.push(...r);
   const at=((items[it.item]??={})[c.env]??={bytes:0,chunks:{}}),bytes=whole-gz(cut(c.text,[...art,...r]));
   at.chunks[c.file]=bytes;at.bytes+=bytes;at.raw=(at.raw??0)+r.reduce((n,[s,e])=>n+e-s,0);
   for(const k of it.booked??[]){const rb=rangesOf(c,m=>m===k.module);if(rb.length)(at.booked??={})[k.what]=(at.booked[k.what]??0)+whole-gz(cut(c.text,[...art,...rb]));}
  }
  outside+=gz(cut(c.text,[...art,...all]));
 }
 return {items,copies,outside,unplaced,blind,manifest};
}
/** The base with every item that has a `since` measured into it: its bytes per copy move out of the code outside every
 *  item, where a3cff9d's baseline counted them. */
function withSince(base:{ledger:Ledger;code:number}):{ledger:Ledger;code:number}{
 const items:ItemBytes=JSON.parse(JSON.stringify(base.ledger.items)),copies:Ledger['copies']=JSON.parse(JSON.stringify(base.ledger.copies));let moved=0;
 for(const it of ITEMS){
  if(!it.since)continue;
  const envs=Object.keys(it.since.gzip).sort() as Env[];items[it.item]={};copies[it.item]=envs;
  for(const env of envs){const bytes=it.since.gzip[env]!;items[it.item][env]={bytes,chunks:{},raw:it.since.raw[env]??0};moved+=bytes;}
 }
 return {ledger:{...base.ledger,items,copies,outside:base.ledger.outside-moved},code:base.code};
}
/** How far leave one out moves an unchanged copy with the chunks around it, from clean trees. 96 B until 29 Oct, from
 *  the schema item's +1,146 and +1,050 B on two trees. The 29 Oct budgets review measured more on three cold builds
 *  where the item's modules were byte-identical (E alone, E + C af8c926, wave 1): viewProblem's ssr copy +1,212,
 *  +1,096 and +1,104 B (116 B apart), its rsc copy 94 B apart, the kit runtime's ssr copy 59 B apart. So the bound is
 *  the largest spread measured, 116 B, rounded up to 128 B. A re-checked base may be this far off, and an item's cap
 *  holds its largest reading plus this much (`readings`). */
const SINCE_NOISE=128;
/** A file's git blob id, as git hash-object gives it, so the check needs no git. */
const blobOf=(file:string)=>{const b=readFileSync(file);return createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');};
/** Each `since` base re-checked on this build: where every module of the item is still the blob its base was measured
 *  at, each copy must read within SINCE_NOISE of the base. Where one has changed, the base cannot be re-checked here,
 *  and it is listed as such. */
function sinceCheck(rows:ReturnType<typeof ledger>['rows'],blob:(f:string)=>string=blobOf){
 const checked:string[]=[],changed:string[]=[],problems:string[]=[],name=(it:Item)=>it.item.split(/[,:(]/)[0].trim();
 for(const r of rows){
  if(!r.since)continue;
  const moved=Object.entries(r.since.blobs).filter(([f,b])=>!existsSync(f)||blob(f)!==b).map(([f])=>f);
  if(moved.length){changed.push(`${name(r)} (${moved.join(', ')} changed since ${r.since.measured})`);continue;}
  const off=r.per.filter(p=>Math.abs(p.growth)>SINCE_NOISE);
  problems.push(...off.map(p=>`${r.item}: its ${p.env} copy reads ${p.now} B where its modules are the blobs its base was measured at, ${p.growth>0?'+':''}${p.growth} B off its ${p.base} B base, over ${SINCE_NOISE} B`));
  if(!off.length)checked.push(`${name(r)} (${r.per.map(p=>`${p.env} ${p.growth>0?'+':''}${p.growth} B`).join(', ')})`);
 }
 return {checked,changed,problems};
}
/** The copies an item's cap is counted for in T: the base's (after lessS and withSince), and those the item plans. */
const capEnvs=(it:Item,base:Ledger)=>[...new Set([...base.copies[it.item]??[],...it.planned??[]])].sort() as Env[];
/** The bookings of `it` that have not landed in `env`'s copy of `l`, and the bytes they hold. */
const pendingIn=(it:Item,l:Ledger,env:Env)=>{const p=(it.booked??[]).filter(k=>l.items[it.item]?.[env]?.booked?.[k.what]===undefined);return {pending:p,reserved:p.reduce((n,k)=>n+k.bytes,0)};};
/** Each item's copies and growth per copy against the baseline: a copy in an environment the baseline had none in (and
 *  that the item does not plan) fails the item by name, and so does a copy whose growth, with the bookings that have
 *  not landed in it, passes the item's cap per copy, and an item whose copies grew past its raw cap in all. */
function ledger(base:{ledger:Ledger;code:number},now:{ledger:Ledger;code:number}){
 const rows=ITEMS.map(it=>{
  const was=base.ledger.copies[it.item]??[],is=now.ledger.copies[it.item]??[],allowed=new Set([...was,...it.planned??[]]);
  const envs=[...new Set([...was,...is,...Object.keys(base.ledger.items[it.item]??{}),...Object.keys(now.ledger.items[it.item]??{})])].sort() as Env[];
  const per=envs.map(env=>{
   const b=base.ledger.items[it.item]?.[env]?.bytes??0,nx=now.ledger.items[it.item]?.[env],n=nx?.bytes??0,{pending,reserved}=pendingIn(it,now.ledger,env);
   return {env,base:b,now:n,growth:n-b,reserved,pending:pending.map(k=>`${k.bytes} B booked for ${k.what}`),landed:(it.booked??[]).flatMap(k=>nx?.booked?.[k.what]===undefined?[]:[`${k.what}: ${nx.booked[k.what]} B of the ${k.bytes} B booked`])};
  });
  const rawOf=(l:Ledger)=>envs.reduce((n,env)=>n+(l.items[it.item]?.[env]?.raw??0),0),rawGrowth=rawOf(now.ledger)-rawOf(base.ledger);
  return {...it,was,is,added:is.filter(e=>!allowed.has(e)),blind:(now.ledger.blind??[]).filter(b=>b.item===it.item),per,over:per.filter(p=>p.growth+p.reserved>capBytes(it)),rawGrowth,rawOver:it.rawCap!==undefined&&rawGrowth>it.rawCap};
 });
 const outside=now.ledger.outside-base.ledger.outside,total=now.code-base.code;
 const problems=[...rows.flatMap(r=>[...r.added.map(e=>`${r.item}: a new copy in ${e} (its modules reached another environment)`),...r.blind.map(b=>`${r.item}: ${b.file} (${b.env}) renders its modules and the ledger cannot place it, so they cannot be measured there`),...r.over.map(p=>`${r.item}: its ${p.env} copy grew ${p.growth} B (${p.base} to ${p.now} B)${p.reserved?`, with ${p.pending.join(' and ')}`:''}, over its ${capOf(r)} per copy`),...r.rawOver?[`${r.item}: its copies grew ${r.rawGrowth} B raw in all, over its ${r.rawCap} B raw`]:[]]),
  ...(outside>OUTSIDE_SLACK?[`code outside every item grew ${outside} B, over ${OUTSIDE_SLACK} B`]:[]),
  ...(total>T_KIB*KIB?[`the Worker's non-art code grew ${kibs(total)}, over T = ${T_KIB} KiB`]:[])];
 return {rows,outside,total,problems};
}
/** Deterministic text gzip cannot shrink: `n` base64 characters from a fixed seed. */
function incompressible(n:number,seed=1){let s=seed>>>0,out='';const B='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';while(out.length<n){s=(Math.imul(s,1664525)+1013904223)>>>0;out+=B[s>>>26];}return out;}
/** `c` with `extra` inserted at the end of `module`'s last range. The text is counted in `as`: by default `module`,
 *  which grows by it; any other name is a module of its own there, as a module outside every item would be. Every range
 *  that starts at or ends after the insertion point moves by the text's length. `at` is where the text went. */
function plant<C extends Pick<Placed,'text'|'modules'>>(c:C,module:string,extra:string,as=module):C&{at:number}{
 const r=c.modules![module],at=r[r.length-1],n=extra.length;
 const modules=Object.fromEntries(Object.entries(c.modules!).map(([m,x])=>[m,x.map((v,i)=>v>at||(v===at&&i%2===0)?v+n:v)]));
 if(as===module)modules[module][modules[module].length-1]=at+n;else modules[as]=[...modules[as]??[],at,at+n];
 return {...c,text:c.text.slice(0,at)+extra+c.text.slice(at),modules,at};
}
/** What is wrong with `p`, `c` planted with `n` characters at `p.at` counted in `as`: each planted character must lie in
 *  `as`'s ranges and in no other module's, and with the text taken out again every module's ranges and the text must be
 *  `c`'s. */
function plantedOnce(c:Pick<Placed,'file'|'text'|'modules'>,p:Pick<Placed,'text'|'modules'>&{at:number},n:number,as:string):string[]{
 const out:string[]=[],end=p.at+n,back=(v:number)=>v<=p.at?v:v>=end?v-n:p.at;
 const over=Object.entries(p.modules??{}).map(([m,r])=>[m,r.reduce((s,v,i)=>i%2?s+Math.max(0,Math.min(v,end)-Math.max(r[i-1],p.at)):s,0)] as const).filter(([,k])=>k>0);
 if(over.length!==1||over[0][0]!==as||over[0][1]!==n)out.push(`the ${n} characters planted in ${c.file} at ${p.at} lie in ${over.map(([m,k])=>`${m} (${k})`).join(', ')||'no module'}, not in ${as} alone`);
 if(p.text.slice(0,p.at)+p.text.slice(end)!==c.text)out.push(`${c.file} planted at ${p.at} is not the chunk with ${n} characters added there`);
 for(const m of new Set([...Object.keys(c.modules??{}),...Object.keys(p.modules??{})])){
  const was=c.modules?.[m]??[],is=(p.modules?.[m]??[]).map(back),pairs=is.flatMap((v,i)=>i%2&&v>is[i-1]?[is[i-1],v]:[]);
  if(pairs.join()!==was.join()){out.push(`planting into ${c.file} at ${p.at} did not move ${m}'s ranges by ${n}`);break;}
 }
 return out;
}
const itemOf=(name:string)=>ITEMS.find(it=>it.item.startsWith(name))!;
/** Planting into an item and measuring again moves the other items of the chunk too, though their code is the same:
 *  each is the chunk's gzip less the chunk's without it, and the planted characters push code that pointed back across
 *  the insertion point out of gzip's 32 KiB window, while random literals change the Huffman codes of the deflate
 *  blocks they join, whose boundaries move with every module left out. A fixed tolerance on the neighbours cannot
 *  separate that from a misattribution: 64 B held on E alone, but on E + C (af8c926) 2.6 KiB in path.ts moved the kit
 *  runtime in shares-*.js by 106 B, and a sweep of every module end of that tree's item chunks by up to 233 B (the
 *  narration item, 2 KiB planted in kit-client.ts in ssr diagram-studio-*.js), 11% of what was planted. So each plant has
 *  a twin, the same text at the same place counted in a module outside every item (TWIN): the window and the blocks are
 *  the same in both, and only whose the text is differs. Against the twin, the planted item must grow by at least the
 *  text's own gzip less 64 B (at most 1.5 times it), every other item must read the same to NEIGHBOUR_TOLERANCE (0 B:
 *  the same text with the same ranges gives the same bytes), and the code outside every item must lose at least the
 *  text's own gzip less 64 B. The plant must fail its item by name, and the twin must fail the code outside every item.
 *  Each planted character must lie in one module only, every other range moved by the text's length (plantedOnce),
 *  since the twin, made by the same plant(), cannot see a range plant() failed to move. How far the window moved the
 *  other items is printed beside the gate (windowDone), not gated. */
const NEIGHBOUR_TOLERANCE=0,TWIN='planted/outside-every-item.ts';
/** Planted faults the ledger must catch by name, and growth it must let through; returns what it got wrong. The first
 *  three plant incompressible text into modules' ranges of real chunks, with their twins, and measure them again. */
function ledgerControls(now:{ledger:Ledger;code:number},chunks:Placed[],nonArt:(file:string)=>number):string[]{
 const wrong:string[]=[],copy=(l:Ledger):Ledger=>JSON.parse(JSON.stringify(l));
 const flagged=(l:Ledger,code:number,want:RegExp)=>ledger(now,{ledger:l,code}).problems.some(p=>want.test(p));
 const holder=(module:string,env:Env)=>chunks.find(x=>x.env===env&&x.modules?.[module])?.file;
 type Spot={file:string;module:string;extra:string};
 const placed=(spots:Spot[],twin:boolean)=>chunks.map(c=>spots.filter(s=>s.file===c.file).reduce<Placed&{at?:number}>((x,s)=>plant(x,s.module,s.extra,twin?TWIN:s.module),c));
 const short=(f:string)=>f.replace(/-[\w-]{8}\.js$/,'-*.js'),moved:{d:number;what:string}[]=[];
 /** The plant `li` against its twin `lt`, in `files` of `env`: the item counts the text, no other item moves, and the
  *  code outside every item counts the twin's text. */
 const attribution=(it:Item,env:Env,files:string[],alone:number,li:Ledger,lt:Ledger)=>{
  const out:string[]=[],per=(l:Ledger,x:Item)=>files.reduce((n,f)=>n+(l.items[x.item]?.[env]?.chunks[f]??0),0),a=per(li,it)-per(lt,it),o=lt.outside-li.outside;
  if(a<alone-64||a>alone*1.5)out.push(`${it.item}: ${alone} B planted in ${files.map(short).join(' and ')} counted as ${a} B over the same text outside every item`);
  for(const other of ITEMS.filter(x=>x!==it))for(const f of files){const d=(li.items[other.item]?.[env]?.chunks[f]??0)-(lt.items[other.item]?.[env]?.chunks[f]??0);if(Math.abs(d)>NEIGHBOUR_TOLERANCE)out.push(`planting into ${short(f)} moved ${other.item} by ${d} B over the same text outside every item`);}
  if(o<alone-64)out.push(`the ${alone} B planted in ${files.map(short).join(' and ')}, counted outside every item, added ${o} B there`);
  return out;
 };
 let checked=false;
 const realPlant=(it:Item,env:Env,where:{file:string|undefined;module:string;target:number}[],want:RegExp)=>{
  const spots:Spot[]=[];let alone=0;
  for(const [k,w] of where.entries()){
   if(!w.file){wrong.push(`no ${env} chunk holds ${w.module} to plant into`);return;}
   let n=Math.ceil(w.target/0.75);while(gz(incompressible(n,k+1))<w.target)n+=64;
   const extra=incompressible(n,k+1);alone+=gz(extra);spots.push({file:w.file,module:w.module,extra});
  }
  const files=spots.map(s=>s.file),inside=placed(spots,false),twin=placed(spots,true);
  for(const s of spots){const c=chunks.find(x=>x.file===s.file)!;wrong.push(...plantedOnce(c,inside.find(x=>x.file===s.file) as Placed&{at:number},s.extra.length,s.module),...plantedOnce(c,twin.find(x=>x.file===s.file) as Placed&{at:number},s.extra.length,TWIN));}
  const li=measureLedger(inside,nonArt),lt=measureLedger(twin,nonArt);
  wrong.push(...attribution(it,env,files,alone,li,lt));
  if(!flagged(li,now.code+alone,want))wrong.push(`${kibs(alone)} planted in ${where.map(w=>`${w.module} (${w.file})`).join(' and ')} passed`);
  if(!flagged(lt,now.code+alone,/^code outside every item grew/))wrong.push(`${kibs(alone)} planted at the same place in ${files.map(short).join(' and ')}, counted outside every item, passed`);
  for(const other of ITEMS.filter(x=>x!==it))for(const f of files){const was=now.ledger.items[other.item]?.[env]?.chunks[f];if(was!==undefined)moved.push({d:(li.items[other.item]?.[env]?.chunks[f]??0)-was,what:`${other.item.split(/[,:(]/)[0].trim()} in ${short(f)}`});}
  if(checked)return;checked=true;
  // The rules' own controls, on this plant: a plant a neighbour also counts, the twin's text taken as the plant, and a
  // plant() that leaves a later module's ranges where they were, are each caught.
  const s=spots[0],c=chunks.find(x=>x.file===s.file)!,p=inside.find(x=>x.file===s.file) as Placed&{at:number},n=s.extra.length;
  const ownerOf=(m:string)=>ITEMS.find(x=>x!==it&&inEnv(x,env)&&x.modules.test(m)),nb=Object.keys(c.modules!).find(m=>m!==s.module&&ownerOf(m));
  if(!nb)wrong.push(`no other item's module in ${short(s.file)} to check the neighbour rule by`);
  else{
   const twice={...p,modules:{...p.modules!,[nb]:[...p.modules![nb],p.at,p.at+n]}},l2=measureLedger(inside.map(x=>x===p?twice:x),nonArt);
   if(!attribution(it,env,files,alone,l2,lt).some(x=>x.includes(`moved ${ownerOf(nb)!.item} by`)))wrong.push(`the planted text counted in ${nb} as well passed the neighbour rule`);
   if(!plantedOnce(c,twice,n,s.module).length)wrong.push(`the planted text counted in ${nb} as well passed plantedOnce`);
  }
  if(!attribution(it,env,files,alone,lt,lt).some(x=>x.startsWith(`${it.item}: `)))wrong.push('the twin taken as the plant passed the item rule');
  if(!attribution(it,env,files,alone,li,li).some(x=>x.includes('counted outside every item')))wrong.push('the plant taken as the twin passed the outside rule');
  const later=Object.keys(c.modules!).find(m=>m!==s.module&&c.modules![m][0]>p.at);
  if(!later)wrong.push(`no module after the insertion point in ${short(s.file)} to check plantedOnce by`);
  else if(!plantedOnce(c,{...p,modules:{...p.modules!,[later]:c.modules![later]}},n,s.module).length)wrong.push(`a plant that left ${later}'s ranges unmoved passed plantedOnce`);
 };
 realPlant(itemOf('viewProblem'),'rsc',[{file:holder('lib/studio/project.ts','rsc'),module:'lib/studio/project.ts',target:2*KIB}],/^viewProblem.*rsc copy grew/);
 realPlant(itemOf('narration'),'ssr',[{file:holder('lib/studio/story-player.ts','ssr'),module:'lib/studio/story-player.ts',target:2.1*KIB}],/^narration.*ssr copy grew/);
 // One copy spread over two chunks of an environment: half the cap and 0.1 KiB in each fails, as the copy is their sum.
 const split=ITEMS.flatMap(it=>(['rsc','ssr'] as const).map(env=>({it,env,files:Object.keys(now.ledger.items[it.item]?.[env]?.chunks??{})}))).find(x=>x.files.length>=2);
 if(!split)wrong.push('no item has a copy over two chunks of one environment to check the sum by');
 else{splitDone=`${split.it.item.split(':')[0]} (${split.env}: ${split.files.slice(0,2).map(f=>f.replace(/-[\w-]{8}\.js$/,'-*.js')).join(', ')})`;realPlant(split.it,split.env,split.files.slice(0,2).map(file=>({file,module:Object.keys(chunks.find(c=>c.file===file)!.modules!).find(m=>split.it.modules.test(m))!,target:(split.it.perCopy/2+0.1)*KIB})),new RegExp(`^${split.it.item.slice(0,12).replace(/[()]/g,'\\$&')}.*${split.env} copy grew`));}
 {const l=copy(now.ledger),it=itemOf('studio code');l.copies[it.item]=[...new Set([...l.copies[it.item]??[],'rsc' as const])];if(!flagged(l,now.code,/^studio code.*a new copy in rsc/))wrong.push('the static studio code in the RSC output passed');}
 // An item limited to some copies (`envs`): a real chunk of another environment that holds its modules counts them
 // outside every item, and measured without the limit it gives the item a new copy, which fails the item by name.
 for(const it of ITEMS.filter(x=>x.envs)){
  const other=chunks.find(c=>c.modules&&!inEnv(it,c.env)&&Object.keys(c.modules).some(m=>it.modules.test(m)));
  if(!other){wrong.push(`${it.item}: no chunk outside its ${it.envs!.join('+')} copies holds its modules to check the limit by`);continue;}
  const limited=measureLedger([other],nonArt),was=it.envs;delete it.envs;let open:Ledger;try{open=measureLedger([other],nonArt);}finally{it.envs=was;}
  const x=open.items[it.item]?.[other.env];
  if(limited.items[it.item]?.[other.env]||!x)wrong.push(`${it.item}: its modules in ${short(other.file)} (${other.env}) were ${x?'counted in the item':'not found'} with its copies limited to ${was!.join('+')}`);
  else{const l=copy(now.ledger);(l.items[it.item]??={})[other.env]=x;l.copies[it.item]=[...new Set([...l.copies[it.item]??[],other.env])].sort() as Env[];if(!flagged(l,now.code,new RegExp(`^${it.item.slice(0,12)}.*a new copy in ${other.env}`)))wrong.push(`${it.item}: its ${other.env} copy in ${short(other.file)}, counted without the limit, passed`);else limitDone.push(`${it.item.split(' (')[0]} in ${short(other.file)}`);}
 }
 {const l=copy(now.ledger);l.outside+=2*KIB;if(!flagged(l,now.code+2*KIB,/outside every item/))wrong.push('2 KiB outside every item passed');}
 // An item module in a chunk the ledger cannot place fails that item by name: planted into the real unplaced chunk that
 // records its members (today ssr plus-*.js), or a planted one if the build has none.
 {const real=chunks.find(c=>!c.modules&&c.members?.length),mod='lib/studio/project.ts';
  const blindChunk:Placed=real?{...real,members:[...real.members!,mod]}:{file:'ssr/_next/static/planted-AAAAAAAA.js',env:'ssr',text:'',modules:null,why:'planted',members:[mod]};
  blindDone=`${mod} in ${blindChunk.file.replace(/-[\w-]{8}\.js$/,'-*.js')}`;
  const l=measureLedger(real?chunks.map(c=>c===real?blindChunk:c):[...chunks,blindChunk],nonArt);
  if(!flagged(l,now.code,/^viewProblem.*cannot place it/))wrong.push(`${blindDone}, which the ledger cannot place, passed`);}
 if(!flagged(copy(now.ledger),now.code+(T_KIB+1)*KIB,/over T/))wrong.push('T + 1 KiB passed');
 for(const it of ITEMS)for(const env of now.ledger.copies[it.item]??[]){const l=copy(now.ledger),x=((l.items[it.item]??={})[env]??={bytes:0,chunks:{}});x.bytes+=capBytes(it)-64-pendingIn(it,now.ledger,env).reserved;if(ledger(now,{ledger:l,code:now.code}).problems.length)wrong.push(`${it.item}: 64 B under its cap (less its bookings) in ${env} failed`);}
 // A booking holds its bytes: growth that fits the cap only without it fails while the booked module has not landed,
 // and the same growth passes once it has.
 const flaggedBy=(l:Ledger,test:(p:string)=>boolean)=>ledger(now,{ledger:l,code:now.code}).problems.some(test);
 let bookings=0;
 for(const it of ITEMS.filter(x=>x.booked?.length))for(const env of now.ledger.copies[it.item]??[]){
  const {pending,reserved}=pendingIn(it,now.ledger,env);if(!reserved)continue;bookings++;
  const l=copy(now.ledger),x=((l.items[it.item]??={})[env]??={bytes:0,chunks:{}});x.bytes+=capBytes(it)-reserved+64;
  if(!flaggedBy(l,p=>p.startsWith(`${it.item}: its ${env} copy grew`)&&p.includes('booked for')))wrong.push(`${it.item}: growth into the ${reserved} B booked in its ${env} copy passed`);
  const landed=copy(l),y=landed.items[it.item]![env]!;y.booked??={};for(const k of pending)y.booked[k.what]=k.bytes;
  if(flaggedBy(landed,p=>p.startsWith(it.item)))wrong.push(`${it.item}: the same growth, with the booked module landed, failed`);
 }
 if(!bookings)wrong.push('no booking is pending to check bookings by');
 // A raw cap: one more raw byte than the cap fails, one fewer passes.
 for(const it of ITEMS.filter(x=>x.rawCap!==undefined)){
  const env=(now.ledger.copies[it.item]??[])[0];if(!env){wrong.push(`${it.item}: no copy to check its raw cap by`);continue;}
  for(const [d,fails] of [[it.rawCap!+1,true],[it.rawCap!-1,false]] as const){const l=copy(now.ledger),x=((l.items[it.item]??={})[env]??={bytes:0,chunks:{}});x.raw=(x.raw??0)+d;if(flaggedBy(l,p=>p.startsWith(`${it.item}: its copies grew`))!==fails)wrong.push(`${it.item}: ${d} B more raw ${fails?'passed':'failed'}`);}
 }
 const most=[...moved].sort((a,b)=>Math.abs(b.d)-Math.abs(a.d)).slice(0,2);
 windowDone=most.map(x=>`${x.what} ${x.d>0?'+':''}${x.d} B`).join(', ')||'none';
 return wrong;
}
/** The item and chunks the two-chunk control planted into, the unplaced chunk the blind control used, the largest
 *  moves of other items with a plant (gzip's window, the same in the twin), and the chunks the copy-limit control used,
 *  for the gate's line. */
let splitDone='',blindDone='',windowDone='';const limitDone:string[]=[];

// --- P3 (e): growth planted where the gates must catch it, judged against the real base -----------------------------
/** On 25 Oct the controls review planted growth of 100-2,000 B gzip and ran the gates, and an unplaced .mjs chunk
 *  passed all of them. These controls plant the same kinds of growth into this build, and judge each by the gate it
 *  belongs to, against the real base (M - S, with the since bases), through the same module list, ledger and non-art
 *  figures as the build itself:
 *  - outside every item: at the end of a module in a chunk index.js imports statically (no item lives in one);
 *  - inside an item: in the copy with the least room left (its cap less its growth and its pending bookings);
 *  - in a lazy chunk (one only import() reaches): the one that holds the most items, beside them, at the end of a
 *    module of no item;
 *  - a new unplaced module with a non-.js extension: a real .mjs file written into a copy of dist/server, found by the
 *    deploy dry-run over that copy, and counted whole outside every item.
 *  Each plant is incompressible text: the room its gate has left on this tree, plus PLANT_MARGIN, so the gate fails at
 *  the first bytes past what it allows. The ledger must count each at least at its own gzip less 64 B, where its gate
 *  counts it (the twin controls' bound). A plant inside a chunk can cost more than its own gzip, because it also
 *  pushes the code after it out of gzip's 32 KiB window (843 B in index.js read +1,176 B on E alone), so only the
 *  unplaced .mjs, a file of its own whose cost is exactly its gzip, has a control that must pass: one of the room less
 *  PLANT_MARGIN, where that is still PLANT_MIN or more. Each plant is at least PLANT_MIN. It is at most PLANT_MAX
 *  (the 25 Oct review's largest) while the room allows: on a tree with more room than PLANT_MAX - PLANT_MARGIN a plant
 *  of PLANT_MAX would not pass the room, so the control could only fail a clean tree. There the plant is the room plus
 *  PLANT_MARGIN, and its line says it is over PLANT_MAX (29 Oct controls review). A last control writes one module of
 *  each kind wrangler uploads, and files of kinds it does not upload, into the copy: each file the dry-run lists
 *  counts whole outside every item, and the others count nowhere. */
const PLANT_MARGIN=128,PLANT_MIN=100,PLANT_MAX=2000;
/** Incompressible text whose gzip-6, wrapped by `wrap`, is at least `target` B (within 4 characters of it). */
const plantText=(target:number,seed:number,wrap=(s:string)=>s)=>{let n=Math.max(4,Math.floor((target-48)/0.8));while(gz(wrap(incompressible(n,seed)))<target)n+=4;return wrap(incompressible(n,seed));};
const span=(r:number[])=>r.reduce((s,v,i)=>i%2?s+v-r[i-1]:s,0);
type Controls={wrong:string[];done:string[]};
function growthControls(base:{ledger:Ledger;code:number},now:{ledger:Ledger;code:number},chunks:Placed[],nonArt:(file:string)=>number,L:ReturnType<typeof ledger>){
 const outside:Controls={wrong:[],done:[]},item:Controls={wrong:[],done:[]},kinds:Controls={wrong:[],done:[]};
 const problems=(l:Ledger,code:number)=>ledger(base,{ledger:l,code}).problems,outsideRule=(p:string)=>p.startsWith('code outside every item grew');
 const short=(f:string)=>f.replace(/-[\w-]{8}\.js$/,'-*.js'),ofItem=(c:Placed,m:string)=>ITEMS.some(it=>inEnv(it,c.env)&&it.modules.test(m));
 const sized=(room:number)=>Math.max(PLANT_MIN,room+PLANT_MARGIN),over=(n:number)=>n>PLANT_MAX?` (over ${PLANT_MAX} B, as the room left needs)`:'';
 /** The module of no item (and not art) with the most characters in `c`. */
 const ownerless=(c:Placed)=>Object.entries(c.modules??{}).filter(([m])=>!ART_MODULE.test(m)&&!ofItem(c,m)).sort((a,b)=>span(b[1])-span(a[1]))[0]?.[0];
 /** `c` with `bytes` planted at the end of `module`, measured again with the rest of the build. */
 const inChunk=(c:Placed,module:string,bytes:number,seed:number)=>{const extra=plantText(bytes,seed),p=plant(c,module,extra),l=measureLedger(chunks.map(x=>x===c?p:x),nonArt);return {alone:gz(extra),l,problems:problems(l,now.code+gz(p.text)-gz(c.text))};};
 const room=OUTSIDE_SLACK-L.outside;
 for(const [where,pick,seed] of [['a chunk index.js imports statically',(c:Placed)=>lastStatic.has(c.file)&&!Object.keys(c.modules!).some(m=>ofItem(c,m)),21],['the lazy chunk with the most items, beside them',(c:Placed)=>!lastStatic.has(c.file)&&Object.keys(c.modules!).some(m=>ofItem(c,m)),22]] as const){
  const items=(x:Placed)=>ITEMS.filter(it=>inEnv(it,x.env)&&Object.keys(x.modules!).some(m=>it.modules.test(m))).length;
  const c=chunks.filter(x=>x.modules&&pick(x)&&ownerless(x)).sort((a,b)=>items(b)-items(a)||b.text.length-a.text.length)[0],n=sized(room);
  if(!c){outside.wrong.push(`no placed chunk is ${where}, with a module of no item to plant into`);continue;}
  const m=ownerless(c)!,hit=inChunk(c,m,n,seed),grew=hit.l.outside-now.ledger.outside;
  if(grew<hit.alone-64)outside.wrong.push(`${hit.alone} B planted in ${m} (${short(c.file)}) added ${grew} B outside every item`);
  if(!hit.problems.some(outsideRule))outside.wrong.push(`${hit.alone} B planted in ${m} (${short(c.file)}, ${where}), outside every item, passed`);
  outside.done.push(`${hit.alone} B in ${m} (${short(c.file)}, ${where})${over(hit.alone)} reads +${grew} B there and fails it`);
 }
 {
  const copies=L.rows.filter(r=>!r.manifest).flatMap(r=>r.per.filter(p=>Object.keys(now.ledger.items[r.item]?.[p.env]?.chunks??{}).length).map(p=>({r,p,room:capBytes(r)-p.growth-p.reserved}))).sort((a,b)=>a.room-b.room),t=copies[0];
  if(!t)item.wrong.push('no item copy to plant into');
  else{
   const name=t.r.item.split(/[,:(]/)[0].trim(),c=chunks.find(x=>x.file===Object.entries(now.ledger.items[t.r.item]![t.p.env]!.chunks).sort((a,b)=>b[1]-a[1])[0][0])!;
   const m=Object.entries(c.modules??{}).filter(([x])=>t.r.modules.test(x)).sort((a,b)=>span(b[1])-span(a[1]))[0]?.[0],n=sized(t.room);
   if(!m)item.wrong.push(`${short(c.file)} holds none of ${name}'s modules to plant into`);
   else{
    const hit=inChunk(c,m,n,23),grew=(hit.l.items[t.r.item]?.[t.p.env]?.bytes??0)-t.p.now;
    if(grew<hit.alone-64)item.wrong.push(`${hit.alone} B planted in ${m} (${short(c.file)}) added ${grew} B to ${name}'s ${t.p.env} copy`);
    if(!hit.problems.some(p=>p.startsWith(`${t.r.item}: its ${t.p.env} copy grew`)))item.wrong.push(`${hit.alone} B planted in ${m} (${short(c.file)}), in ${name}'s ${t.p.env} copy with ${t.room} B left, passed`);
    item.done.push(`${hit.alone} B in ${m} (${short(c.file)})${over(hit.alone)} reads +${grew} B in ${name}'s ${t.p.env} copy, the one with the least room left (${t.room} B), and fails it by name`);
   }
  }
 }
 // A copy of dist/server, with real files planted in it, read by the deploy dry-run.
 const dir=path.join(WORK,'planted-server'),server=path.join(dir,'server'),known=new Set(lastModules.map(x=>x.file));
 /** `f`, or `f` numbered, so that no file of the build has its name: a plant never replaces a module of the build. */
 const free=(f:string)=>{let x=f;for(let i=1;known.has(x)||existsSync(path.join(SERVER,x));i++)x=f.replace(/(\.[\w.]+)$/,`-${i}$1`);return x;};
 const write=(f:string,body:string|Buffer)=>{mkdirSync(path.dirname(path.join(server,f)),{recursive:true});writeFileSync(path.join(server,f),body);};
 const measured=()=>{
  const d=deployModules(server,path.join(dir,'dry-run')),files=d.modules.map(x=>x.file),added=files.filter(f=>!known.has(f)),lost=[...known].filter(f=>!files.includes(f));
  const scan=new Map(added.map(f=>{const c=scanChunk(server,f);return [f,c.gzip-c.artGzip] as const;})),bytes=[...scan.values()].reduce((s,b)=>s+b,0);
  const l=measureLedger(placedChunks(files,server),f=>scan.get(f)??nonArt(f));
  return {d,added,lost,scan,bytes,grew:l.outside-now.ledger.outside,problems:problems(l,now.code+bytes)};
 };
 let mjsDone=false;rmSync(dir,{recursive:true,force:true});
 try{
  cpSync(SERVER,server,{recursive:true});symlinkSync(path.resolve(CLIENT),path.join(dir,'client'),'dir');
  const mjs=free('_next/static/planted-unplaced.mjs'),mjsText=(target:number)=>plantText(target,24,s=>`export const PLANTED="${s}";\n`);
  const n=sized(room);let under='';
  {
   for(const [target,fails] of [...room-PLANT_MARGIN>=PLANT_MIN?[[room-PLANT_MARGIN,false] as const]:[],[n,true] as const]){
    write(mjs,mjsText(target));
    const x=measured(),gzip=x.scan.get(mjs);
    if(x.lost.length)outside.wrong.push(`the dry-run of the planted copy lost ${x.lost.slice(0,3).join(', ')}`);
    if(gzip===undefined){outside.wrong.push(`the deploy dry-run did not list a planted ${mjs}`);continue;}
    if(x.grew!==gzip)outside.wrong.push(`an unplaced .mjs chunk of ${gzip} B gzip added ${x.grew} B outside every item`);
    if(x.problems.some(outsideRule)!==fails)outside.wrong.push(`an unplaced .mjs chunk of ${gzip} B gzip ${fails?'passed':`failed, within the room left`}`);
    if(fails)outside.done.push(`a new unplaced ${mjs} of ${gzip} B${over(gzip)} (listed by the deploy dry-run over a copy of dist/server) fails it${under}`);else under=` (one of ${gzip} B passes)`;
   }
   rmSync(path.join(server,mjs));
  }
  mjsDone=true;
  // Each kind wrangler uploads, and kinds it does not: what the dry-run lists counts whole, the rest nowhere.
  const wasm=Buffer.from([0,0x61,0x73,0x6d,1,0,0,0]),body=(f:string)=>f.endsWith('.wasm')?wasm:`export const P=${JSON.stringify(f)};\n`;
  // A nested edge.js is a module like any other: only the wrapper at the root is left out (EDGE_WRAPPER).
  const nestedEdge=`planted/${EDGE_WRAPPER}`;
  const up=['planted/kind.mjs','ssr/planted/kind.mjs','.planted/kind.js','planted/kind.wasm','planted/kind.txt','planted/kind.html','planted/kind.sql','planted/kind.bin'].map(free).concat(nestedEdge),notUp=[...['planted/kind.cjs','planted/kind.json','planted/kind.css','planted/kind.js.map'].map(free),EDGE_WRAPPER];
  if(known.has(nestedEdge)||existsSync(path.join(SERVER,nestedEdge)))kinds.wrong.push(`the build has a ${nestedEdge}, so a nested ${EDGE_WRAPPER} cannot be planted`);
  for(const f of [...up,...notUp])write(f,body(f));
  // Whatever the dry-run lists counts whole outside every item, whichever kinds wrangler takes. Every kind planted in
  // `up` must be listed, each by its own name: one left out of the module list (an ssr .mjs, a nested edge.js) is
  // uploaded but never measured, so the control fails.
  const x=measured(),kind=(f:string)=>(path.posix.basename(f)===EDGE_WRAPPER?`nested ${EDGE_WRAPPER}`:f.replace(/^.*?(\.[\w.]+)$/,'$1'))+(f.startsWith('ssr/')?' (ssr)':f.startsWith('.')?' (dot folder)':'');
  const listed=[...up,...notUp].filter(f=>x.added.includes(f)),not=[...up,...notUp].filter(f=>!x.added.includes(f)&&f!==EDGE_WRAPPER),missed=up.filter(f=>!x.added.includes(f));
  if(missed.length)kinds.wrong.push(`the planted ${missed.map(kind).join(', ')} (${missed.join(', ')}) ${missed.length>1?'are':'is'} not in the Worker's module list, so ${missed.length>1?'they are':'it is'} not measured`);
  if(x.added.some(f=>!listed.includes(f)))kinds.wrong.push(`the deploy dry-run of the planted copy listed ${x.added.filter(f=>!listed.includes(f)).join(', ')}, which were not planted`);
  if(!x.d.left.includes(EDGE_WRAPPER))kinds.wrong.push(`a root ${EDGE_WRAPPER} was not left out`);
  if(x.grew!==x.bytes||x.bytes<=0)kinds.wrong.push(`the ${x.added.length} planted modules the dry-run listed (${x.bytes} B gzip) added ${x.grew} B outside every item`);
  kinds.done.push(`the deploy dry-run of a copy of dist/server lists the planted ${listed.map(kind).join(', ')} (${x.bytes} B gzip in all, each counted whole outside every item), not the planted ${not.map(kind).join(', ')} (not uploaded, not counted), and a root ${EDGE_WRAPPER} is left out`);
 }catch(e){const why=`the planted copy of dist/server: ${e instanceof Error?e.message.split('\n')[0]:String(e)}`;kinds.wrong.push(why);if(!mjsDone)outside.wrong.push(why);}
 finally{rmSync(dir,{recursive:true,force:true});}
 return {outside,item,kinds};
}

// --- P3 (e): the client home line's items ---------------------------------------------------------------------------
/** WS-C's engines in the client home line (integrator log, 23 Oct, call 1). render.ts is in the client home graph, not
 *  in a lazy studio chunk as section 7 assumed, so the engines load with the home page. They are an item of the line:
 *  their bytes in the home graph may grow by at most 5.0 KiB gzip, as each Worker copy may, and the rest of the line by
 *  at most CLIENT_HOME_KIB - 5 = 25 KiB, so the line stays +30 KiB. They are measured as the Worker items are: in every
 *  home-graph chunk that holds their modules, the chunk's non-art gzip-6 less the chunk's without them, from
 *  dist/.module-ledger/client.json (the plugin places the client for this item), summed. The other Worker items'
 *  home-graph bytes print beside them, reported only. */
const HOME_ENGINES={item:'layout engines (WS-C) in the client home graph',modules:ITEMS[0].modules,perCopy:5};
const HOME_REPORTED=[HOME_ENGINES,...ITEMS.slice(1).filter(it=>!it.manifest)].map(it=>({item:it.item,modules:it.modules}));
/** The home graph's bytes per item at a3cff9d. The baseline does not itemise the client, so they were measured with
 *  --home-items-of on a fresh build of 97ec8a3 (a3cff9d's sources, with build/module-ledger-plugin.ts placing the
 *  client), as accabc5 measured the Worker's items. In that build the one home chunk that holds the engines'
 *  modules (render.ts and routing.ts) is the baseline's recorded chunk byte for byte (`chunk`, which the gate checks
 *  against the baseline file). Its home graph is 294,372 B against the recorded 294,373 B: 5 other home chunks differ
 *  only in hashed chunk names (the same raw length, gzip within 3 B), so the total may differ by HOME_NOISE. The
 *  engines' home copy, 9,872 B, is the same as their ssr copy at a3cff9d. */
const HOME_BASE={measured:'a fresh build of 97ec8a3 with the module ledger plugin, 23 Oct',clientHome:294372,
 chunk:{file:'_next/static/chunks/render-DoegtYlM.js',raw:14219445,gzip:520568},
 items:{[HOME_ENGINES.item]:9872,[ITEMS[4].item]:323} as Record<string,number>};
const HOME_NOISE=16;
/** The client chunks the a3cff9d baseline recorded (file, raw and gzip bytes). */
const homeRecorded=()=>(JSON.parse(readFileSync(BASELINE_P3,'utf8')) as {chunks:{client:{file:string;raw:number;gzip:number}[]}}).chunks.client;
type HomeChunk={file:string;text:string;modules:Record<string,number[]>|null;members:string[]};
/** The client home graph of the build under `root`: its files, its non-art gzip as gate (e) counts it, and each chunk
 *  with its module ranges from the client ledger, each checked against the built file. */
async function homeOf(root:string){
 const server=path.join(root,'server'),client=path.join(root,'client'),lf=path.join(root,'.module-ledger','client.json');
 const assets=(await import(pathToFileURL(path.resolve(server,'vinext-client-assets.js')).href)).default as {appBootstrapPreinitModules:string[];dynamicPreloads:Record<string,string[]>};
 const entries=[...assets.appBootstrapPreinitModules.map(f=>f.replace(/^\//,'')),...(assets.dynamicPreloads['app/page.tsx']||[])].filter(f=>f.endsWith('.js'));
 const files=(await graph(client))(entries),code=files.map(f=>scanChunk(client,f)).reduce((n,c)=>n+c.gzip-c.artGzip,0);
 if(!existsSync(lf))throw new Error(`${lf} is missing: build with build/module-ledger-plugin.ts (npm run build).`);
 const l=JSON.parse(readFileSync(lf,'utf8')) as {chunks:{file:string;sha256:string;modules:Record<string,number[]>|null;members?:string[]}[]},by=new Map(l.chunks.map(c=>[c.file,c]));
 const chunks:HomeChunk[]=files.filter(f=>f.endsWith('.js')).map(f=>{
  const c=by.get(f),text=readFileSync(path.join(client,f),'utf8');
  if(!c)return {file:f,text,modules:null,members:[]};
  if(createHash('sha256').update(text).digest('hex')!==c.sha256)throw new Error(`${lf}: ${f} is not the built file: rebuild.`);
  return {file:f,text,modules:c.modules,members:c.modules?Object.keys(c.modules):c.members??[]};
 });
 return {files,code,chunks};
}
/** Each item's bytes in the home graph: leave one out, summed over the home chunks that hold its modules. A home chunk
 *  the ledger cannot place but which renders one of the item's modules is listed, as the item cannot be measured there. */
function homeItems(chunks:HomeChunk[],items:{item:string;modules:RegExp}[]){
 const out=Object.fromEntries(items.map(it=>[it.item,{bytes:0,chunks:{} as Record<string,number>,unplaced:[] as string[]}]));
 for(const c of chunks){
  if(!c.modules){for(const it of items)if(c.members.some(m=>it.modules.test(m)))out[it.item].unplaced.push(c.file);continue;}
  const art=rangesOf(c,m=>ART_MODULE.test(m)),whole=gz(cut(c.text,art));
  for(const it of items){const r=rangesOf(c,m=>it.modules.test(m));if(!r.length)continue;const b=whole-gz(cut(c.text,[...art,...r]));out[it.item].chunks[c.file]=b;out[it.item].bytes+=b;}
 }
 return out;
}
/** The engines item and the rest of the client home line against HOME_BASE and the baseline's clientHome. */
function homeLine(baseHome:number,engines:{bytes:number;unplaced:string[]},home:number,recorded:{file:string;raw:number;gzip:number}[]=homeRecorded()){
 const growth=engines.bytes-(HOME_BASE.items[HOME_ENGINES.item]??NaN),rest=home-baseHome-growth,restCap=(CLIENT_HOME_KIB-HOME_ENGINES.perCopy)*KIB;
 const c=HOME_BASE.chunk,same=recorded.some(r=>r.file===c.file&&r.raw===c.raw&&r.gzip===c.gzip);
 const problems=[
  ...Math.abs(HOME_BASE.clientHome-baseHome)>HOME_NOISE?[`the home line's base was measured on a build whose home graph is ${HOME_BASE.clientHome} B, not within ${HOME_NOISE} B of the baseline's ${baseHome} B`]:[],
  ...!same?[`the engines' base chunk ${c.file} (${c.raw} B, ${c.gzip} B gzip) is not the baseline's recorded chunk`]:[],
  ...engines.unplaced.map(f=>`${HOME_ENGINES.item}: ${f} renders its modules and the client ledger cannot place it`),
  ...!(growth<=HOME_ENGINES.perCopy*KIB)?[`${HOME_ENGINES.item} grew ${growth} B, over its ${HOME_ENGINES.perCopy} KiB`]:[],
  ...rest>restCap?[`the rest of the client home line grew ${rest} B, over ${CLIENT_HOME_KIB-HOME_ENGINES.perCopy} KiB`]:[]];
 return {growth,rest,restCap,problems};
}
/** Planted: incompressible text past the engines' cap in render.ts's range of the real home chunk, measured again,
 *  fails the item by name; 64 B under the cap passes; the rest of the line 1 B over its 25 KiB, and an engines chunk
 *  the ledger cannot place, fail. Returns what it got wrong. */
function homeControls(chunks:HomeChunk[],baseHome:number,now:{bytes:number;unplaced:string[]},home:number):string[]{
 const wrong:string[]=[],at=chunks.find(c=>c.modules?.['lib/architecture/render.ts']);
 if(!at)return ['no placed home chunk holds lib/architecture/render.ts to plant into'];
 const target=HOME_ENGINES.perCopy*KIB+128;let n=Math.ceil(target/0.75);while(gz(incompressible(n,7))<target)n+=64;
 const extra=incompressible(n,7),alone=gz(extra),again=homeItems(chunks.map(c=>c===at?plant(c,'lib/architecture/render.ts',extra):c),[HOME_ENGINES])[HOME_ENGINES.item],grew=again.bytes-now.bytes;
 if(grew<alone-64||grew>alone*1.5)wrong.push(`${alone} B planted in render.ts (${at.file}) measured as ${grew} B`);
 if(!homeLine(baseHome,again,home+alone).problems.some(p=>p.startsWith(`${HOME_ENGINES.item} grew`)))wrong.push(`${kibs(alone)} planted in render.ts passed`);
 const base=HOME_BASE.items[HOME_ENGINES.item]??0,under=HOME_ENGINES.perCopy*KIB-64;
 if(homeLine(baseHome,{bytes:base+under,unplaced:[]},baseHome+under).problems.length)wrong.push('the engines 64 B under their cap failed');
 const g=homeLine(baseHome,now,home);
 if(!homeLine(baseHome,now,baseHome+g.growth+g.restCap+1).problems.some(p=>p.startsWith('the rest of the client home line')))wrong.push('the rest of the line 1 B over its cap passed');
 if(!homeLine(baseHome,{...now,unplaced:['planted-AAAAAAAA.js']},home).problems.some(p=>p.includes('cannot place')))wrong.push('an engines chunk the ledger cannot place passed');
 if(!homeLine(baseHome,now,home,homeRecorded().map(r=>r.file===HOME_BASE.chunk.file?{...r,gzip:r.gzip+1}:r)).problems.some(p=>p.includes('not the baseline\'s recorded chunk')))wrong.push('a base chunk 1 B off the baseline\'s passed');
 return wrong;
}
/** Each host marker is its own module's alone among `sources`, some dist/server chunk holds it, and in every chunk
 *  that does the marker sits inside the ranges the ledger gives that module. */
function hostProblems(sources:Map<string,string>,chunks:Placed[]):string[]{
 return Object.entries(HOSTS).flatMap(([h,x])=>{
  const in_=[...sources].filter(([,t])=>t.includes(x.marker)).map(([f])=>f);
  if(in_.join()!==x.module)return [`${h}'s marker is in ${in_.join(', ')||'no source'}, not ${x.module} alone`];
  const holding=chunks.filter(c=>c.text.includes(x.marker));
  if(!holding.length)return [`no dist/server chunk holds ${h}'s marker`];
  return holding.flatMap(c=>{
   if(!c.modules)return [`${h}'s marker is in ${c.file}, which the module ledger cannot place (${c.why})`];
   const at=c.text.indexOf(x.marker),r=c.modules[x.module]??[];
   return r.some((s,i)=>i%2===0&&at>=s&&at+x.marker.length<=r[i+1])?[]:[`${h}'s marker in ${c.file} is outside the ranges the ledger gives ${x.module}`];
  });
 });
}

// --- P3 (j): modules that must reach no chunk, found by the module ledger -------------------------------------------
const CODE_FILE=/\.(?:[mc]?[jt]s|tsx|jsx)$/;
const sourceWalk=(dir:string):string[]=>!existsSync(dir)?[]:readdirSync(dir,{withFileTypes:true}).flatMap(e=>{const f=path.posix.join(dir,e.name);return e.isDirectory()?sourceWalk(f):CODE_FILE.test(e.name)?[f]:[];});
/** Build-time modules: the compiler, the kit and the geometry gates (check-explain-render guards their imports). */
const BUILD_ONLY=/^lib\/shapes\/(?:compile|spec|validate|depth|seat|face|meta)\.ts$|^lib\/shapes\/kit\//;
const runtimeSources=()=>[...sourceWalk('app'),...sourceWalk('components'),...sourceWalk('lib'),...sourceWalk('hooks'),...existsSync('proxy.ts')?['proxy.ts']:[]];
/** Where a module may not appear: every chunk, dist/server, or dist/server/ssr. `pending` names what must merge first;
 *  until it does, hits are reported, not gated. Section 7's modules that are not in the Worker at all (the compiler's
 *  own markers are COMPILER's) and the scripts the runtime may not import (D31) are 'all'. The importer and the domain
 *  resolver are gated in ssr since the day-3 merge brought WS-0a's SSR guard on the studio importer
 *  (studio-tab.tsx:140), which is what takes S off the P3 base (gate e, lessS). */
type Guard={modules:string|RegExp;where:'all'|'server'|'ssr';why:string;pending?:string};
const GUARDED:Guard[]=[
 {modules:'lib/shapes/kit/isogen.ts',where:'all',why:'createKit, the kit closure'},
 {modules:'lib/shapes/depth.ts',where:'all',why:'the geometry gates (D31)'},
 {modules:'lib/shapes/seat.ts',where:'all',why:'the geometry gates (D31)'},
 {modules:'lib/shapes/validate.ts',where:'all',why:'the shape validator, build-time'},
 {modules:'lib/shapes/spec.ts',where:'all',why:'the spec schema, build-time'},
 {modules:'lib/shapes/meta.ts',where:'all',why:'the kit-2 metadata, build-time'},
 {modules:'lib/shapes/face.ts',where:'all',why:'the kit-2 faces, build-time'},
 {modules:'scripts/lib/flatten.ts',where:'all',why:'the flattener (router lint, screen gates)'},
 {modules:/^scripts\/lib\/(?:screen-gates|gates-raster|raster|authoring|flash)\.ts$/,where:'all',why:'the screen and raster gates, authoring records, the flash check'},
 {modules:'lib/studio/prepare.ts',where:'server',why:'client-only: kitThumbs and the loaders'},
 {modules:'components/studio/view-control.tsx',where:'server',why:'a client-only studio panel'},
 {modules:'components/studio/narration-panel.tsx',where:'server',why:'a client-only studio panel'},
 {modules:'components/studio/template-gallery.tsx',where:'server',why:'a client-only studio panel'},
 {modules:SIDE_MODULES[0],where:'server',why:'WS-G\'s router: 0 B on the Worker (split plan exit 7)'},
 {modules:SIDE_MODULES[1],where:'server',why:'WS-G\'s chip: client-only, lazy behind the SSR guard'},
 {modules:/^lib\/import\/(?!detect\.ts$)/,where:'ssr',why:'the studio importer (detect.ts stays static in studio-tab; the GitHub route keeps parts in the RSC output)'},
 {modules:'lib/ir/resolve-icon.ts',where:'ssr',why:'the domain resolver (the lesson branch keeps it in the RSC output)'},
];
/** Every built chunk, with where it is and the modules it holds: dist/server from the module ledger's placed chunks
 *  (or, for one it cannot place, the modules the bundler says it renders), dist/client from the ledger's client file.
 *  A file no ledger names (a plugin writes it) holds no module. */
type Scoped={file:string;text:string;scope:Set<'all'|'server'|'ssr'>;members:Set<string>};
function clientMembers(){
 const f=path.join(LEDGER_DIR,'client.json');
 if(!existsSync(f))throw new Error(`${f} is missing: build with build/module-ledger-plugin.ts (npm run build).`);
 const l=JSON.parse(readFileSync(f,'utf8')) as {outDir:string;chunks:{file:string;sha256:string;modules:Record<string,number[]>|null;members?:string[]}[]},out=new Map<string,Set<string>>();
 for(const c of l.chunks){
  const file=path.posix.relative(CLIENT,path.posix.join(l.outDir,c.file)),p=path.join(CLIENT,file);
  if(!existsSync(p)||createHash('sha256').update(readFileSync(p,'utf8')).digest('hex')!==c.sha256)throw new Error(`${f}: ${file} is not the built file: rebuild.`);
  out.set(file,new Set(c.modules?Object.keys(c.modules):c.members??[]));
 }
 return out;
}
/** Each guard's hits: the chunks in its scope that hold one of its modules. */
function guardedScan(chunks:Scoped[],guards:Guard[]=GUARDED){
 const files=[...runtimeSources(),...sourceWalk('scripts/lib')];
 return guards.map(g=>{
  const mods=new Set(typeof g.modules==='string'?(existsSync(g.modules)?[g.modules]:[]):files.filter(f=>(g.modules as RegExp).test(f)));
  const hits=chunks.filter(c=>c.scope.has(g.where)).flatMap(c=>{const held=[...c.members].filter(m=>mods.has(m));return held.length?[`${c.file} holds ${held.join(', ')}`]:[];});
  return {name:typeof g.modules==='string'?g.modules:String(g.modules),why:g.why,where:g.where,pending:g.pending,exists:mods.size>0,hits};
 });
}
/** The guarded scan's controls on the real chunks: three bundled modules guarded as if they could not be there are found
 *  in exactly the chunks of their scope that hold them (server or ssr only), and in dist/client too for 'all'; the
 *  bundler's own module list agrees with each host marker in dist/client. Returns what it got wrong. */
function guardedControls(chunks:Scoped[]):string[]{
 const wrong:string[]=[],holders=(m:string,scope:'all'|'server'|'ssr')=>chunks.filter(c=>c.scope.has(scope)&&c.members.has(m)).map(c=>c.file).sort();
 for(const [module,where] of [['lib/studio/presentation.ts','server'],['lib/architecture/render.ts','ssr'],['lib/studio/story-player.ts','all']] as const){
  const [r]=guardedScan(chunks,[{modules:module,where,why:'control'}]),got=r.hits.map(h=>h.split(' holds ')[0]).sort(),want=holders(module,where);
  if(!want.length||got.join()!==want.join())wrong.push(`${module} guarded in ${where}: found in ${got.join(', ')||'no chunk'}, held by ${want.join(', ')||'no chunk'}`);
  if(where==='ssr'&&got.some(f=>!f.startsWith('server/ssr/')))wrong.push(`${module} guarded in ssr was found outside dist/server/ssr`);
  if(where==='all'&&!got.some(f=>f.startsWith('client/')))wrong.push(`${module} guarded everywhere was not found in dist/client`);
 }
 for(const [h,x] of Object.entries(HOSTS))for(const c of chunks.filter(c=>c.file.startsWith('client/')&&c.text.includes(x.marker)))if(!c.members.has(x.module))wrong.push(`${c.file} holds ${h}'s marker, but the client ledger does not list ${x.module} in it`);
 if(!chunks.some(c=>c.file.startsWith('client/')&&Object.values(HOSTS).some(x=>c.text.includes(x.marker))))wrong.push('no dist/client chunk holds a host marker to check the client ledger by');
 return wrong;
}
const GPU=/webgl|navigator\.gpu|GPUDevice/i;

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

// --- P3 (i): the kit chain and the Worker's kit route, in bundle mode ----------------------------------------------
/** The probe runs in a child process that resolves registry-default.ts and kit-default.ts to their none modules, as
 *  build/art-env-plugin.ts does in every bundle, and registry-ids.json to a copy with three probe ids added: so it sees
 *  what the Worker and the browser see, a registry id whose spec and art are not held. */
const BUNDLE_CHILD='--kit-bundle-child';
const PROBE_SPECS:ShapeSpec[]=['Probe kept','Probe late','Probe broken'].map((label,i)=>({kit:1,label,family:'amber',parts:[{p:'box',id:'body',w:2+i,h:1.5,d:2}]}) as ShapeSpec);
const probeIds=()=>PROBE_SPECS.map(spec=>{const h=createHash('sha256').update(canonicalJson(spec),'utf8').digest('hex');return {id:`cs_${h.slice(0,12)}` as CsId,h:h.slice(12,32),spec};});
const SWAP_HOOK='data:text/javascript,'+encodeURIComponent(`import {register} from 'node:module';register(${JSON.stringify('data:text/javascript,'+encodeURIComponent(
 'export async function resolve(s,c,next){const r=await next(s,c),m=JSON.parse(process.env.CHECK_STARTUP_SWAP||"{}");return Object.hasOwn(m,r.url)?{...r,url:m[r.url]}:r;}'))});`);
/** Runs bundleProbe in a child over the swapped modules; its answer, or why it failed. */
function kitRoute():{ok:boolean;detail:string}{
 const dir=path.resolve(WORK,'bundle-child');rmSync(dir,{recursive:true,force:true});mkdirSync(dir,{recursive:true});
 try{
  const ids=JSON.parse(readFileSync('lib/shapes/registry-ids.json','utf8')) as {names:Record<string,string>;ids:Record<string,{kit:number;h:string}>;retired:string[]};
  for(const [k,x] of probeIds().entries()){ids.ids[x.id]={kit:1,h:x.h};ids.names[`probe_${k}`]=x.id;}
  const temp=path.join(dir,'registry-ids.json');writeFileSync(temp,JSON.stringify(ids));
  const url=(f:string)=>pathToFileURL(path.resolve(f)).href;
  const swap={[url('lib/shapes/registry-default.ts')]:url('lib/shapes/registry-none.ts'),[url('lib/art/kit-default.ts')]:url('lib/art/kit-none.ts'),[url('lib/shapes/registry-ids.json')]:pathToFileURL(temp).href};
  const r=spawnSync(process.execPath,[...process.execArgv,'--import',SWAP_HOOK,process.argv[1],BUNDLE_CHILD],{encoding:'utf8',env:{...childEnv(),CHECK_STARTUP_SWAP:JSON.stringify(swap)}});
  const line=(r.stdout||'').trim().split('\n').pop()||'';
  try{return JSON.parse(line) as {ok:boolean;detail:string};}catch{return {ok:false,detail:`the bundle-mode child failed (${r.status}): ${(r.stderr||r.stdout||'').slice(-600)}`};}
 }finally{rmSync(dir,{recursive:true,force:true});}
}
/** In the child: the registry and kit-art chains as a bundle has them, and lib/art/worker.ts's kit route. */
async function bundleProbe(){
 const [kept,late,broken]=probeIds(),outside='cs_00000000000e' as CsId,art=kitArtwork[P2_IDS[0]] as unknown as IconArt,wrong:string[]=[];
 const paths:string[]=[],lines:string[]=[];
 const throwsAs=(f:()=>unknown,test:(e:unknown)=>boolean)=>{try{f();return false;}catch(e){return test(e);}};
 const isMissing=(id:CsId)=>(e:unknown)=>e instanceof KitArtMissing&&e.id===id;
 // The registry: the six held, the probes known by id and hash only.
 if(Object.keys(KIT_SHAPES).sort().join()!==[...P2_IDS].sort().join())wrong.push(`the bundle holds specs ${Object.keys(KIT_SHAPES).length}, not the six (the swap did not happen)`);
 if(!isKitId(kept.id)||isKitId(outside))wrong.push('isKitId does not follow registry-ids.json');
 if(shapeById(kept.id)!==undefined||!throwsAs(()=>specFor(kept.id),e=>e instanceof ShapeError&&/not loaded yet/.test((e as Error).message))||!throwsAs(()=>specFor(outside),e=>e instanceof ShapeError&&/not in the kit/.test((e as Error).message)))wrong.push('specFor answers an id whose spec is not held');
 const shaped=(id:CsId,spec:unknown)=>({nodes:[{id:'a',label:'A',kind:'service' as const,description:'',evidence:'',shape:id}],shapes:{[id]:spec}}) as unknown as Architecture;
 const flipped=Object.fromEntries(Object.entries(kept.spec).reverse());
 try{assertShapes(shaped(kept.id,flipped));}catch(e){wrong.push(`a probe spec in another key order was refused by hash: ${(e as Error).message}`);}
 if(!throwsAs(()=>assertShapes(shaped(kept.id,{...kept.spec,label:'Changed'})),e=>/differs/.test((e as Error).message)))wrong.push('a changed spec passed the hash check (planted)');
 if(!throwsAs(()=>assertShapes(shaped(outside,kept.spec)),e=>/not in the kit/.test((e as Error).message)))wrong.push('an id the registry lacks passed');
 if(!throwsAs(()=>addLoadedSpec(late.id,kept.spec),e=>e instanceof ShapeError))wrong.push('a loaded spec that is not its id\'s was kept (planted)');
 if(shapeByName('probe_0')!==undefined)wrong.push('a name answered before its spec loaded');
 addLoadedSpec(kept.id,kept.spec);
 if(JSON.stringify(shapeById(kept.id))!==JSON.stringify(kept.spec)||!Object.isFrozen(shapeById(kept.id))||shapeByName('probe_0')?.id!==kept.id)wrong.push('a loaded spec is not kept, frozen and named');
 // The kit-art chain: KitArtMissing for a registry id with no art; the placeholder only outside a strict draw.
 if(!hasKitArt(P2_IDS[0])||hasKitArt(kept.id))wrong.push('hasKitArt does not follow what is held');
 if(!throwsAs(()=>kitArt(late.id),isMissing(late.id)))wrong.push('a registry id with no art did not throw KitArtMissing');
 if(!throwsAs(()=>kitArt(outside),e=>e instanceof ShapeError&&!(e instanceof KitArtMissing)))wrong.push('an id the registry lacks did not throw ShapeError');
 const stand=kitArt(P2_IDS[1]);setKitArtPlaceholder(()=>stand);
 try{
  if(kitArt(late.id)!==stand)wrong.push('the placeholder did not answer outside a strict draw');
  if(!throwsAs(()=>strictKitArt(()=>kitArt(late.id)),isMissing(late.id)))wrong.push('a strict draw drew the placeholder (planted)');
  const later=await strictKitArt(async()=>{await new Promise(r=>setTimeout(r,1));return kitArt(late.id);}).then(()=>false,isMissing(late.id));
  if(!later)wrong.push('an async strict draw drew the placeholder after its first await (planted)');
  if(kitArt(late.id)!==stand)wrong.push('the placeholder did not come back after a strict draw');
 }finally{setKitArtPlaceholder(null);}
 if(artIdsOf({nodes:[{id:'a',label:'A',kind:'service',description:'',evidence:'',shape:kept.id,icon:'cloud'},{id:'b',label:'B',kind:'service',description:'',evidence:'',icon:'tree'}],shapes:{[kept.id]:kept.spec}}).join()!==[kept.id,'tree'].join())wrong.push('artIdsOf does not name a shape node\'s cs_ id');
 // The Worker's route: /kit/<id>.json for a registry id not held, kept in the chain; nothing for the six or another id.
 let heard=0;const off=onKitArtLoaded(()=>heard++);
 const assets={fetch:async(u:string)=>{const p=new URL(u).pathname;paths.push(p);
  if(p===`/kit/${kept.id}.json`||p===`/kit/${late.id}.json`)return new Response(JSON.stringify({spec:kept.spec,art}));
  if(p===`/kit/${broken.id}.json`)return new Response('{"spec":{},"art":{"light":1}}');
  if(p===`/art/${ART_VERSION}/database.json`)return new Response(JSON.stringify(artwork.database));
  return new Response('',{status:404});}} as unknown as Fetcher;
 const log=console.log;console.log=(...a:unknown[])=>{lines.push(a.map(String).join(' '));};
 try{
  await loadArtFromAssets([...P2_IDS,kept.id,broken.id,outside,'database'],assets);
  if(paths.some(p=>P2_IDS.some(id=>p.includes(id))))wrong.push('a bundled P2 shape was fetched');
  if(paths.some(p=>p.includes(outside)))wrong.push('an id the registry lacks was fetched');
  if(paths.filter(p=>p===`/kit/${kept.id}.json`).length!==1||JSON.stringify(loadedKitArt(kept.id))!==JSON.stringify(art)||JSON.stringify(kitArt(kept.id))!==JSON.stringify(art)||heard!==1)wrong.push(`${kept.id} was not fetched once from /kit/, kept in the chain and announced once`);
  if(!paths.includes(`/art/${ART_VERSION}/database.json`))wrong.push('a library icon did not go to /art/');
  if(loadedKitArt(broken.id)||!lines.some(l=>l.includes('kit_fetch_failed')&&l.includes(broken.id)))wrong.push('a malformed kit file was kept, or not logged');
  paths.length=0;await loadArtFromAssets([kept.id],assets);if(paths.length)wrong.push('a loaded shape was fetched again');
  let draws=0;
  const r=await withArt([],assets,()=>{draws++;return kitArt(late.id);});
  if(JSON.stringify(r)!==JSON.stringify(art)||draws!==2)wrong.push(`a KitArtMissing did not load the shape and redraw (${draws} draws)`);
  // Planted: an error that is not a missing art is thrown at once.
  draws=0;await withArt([],assets,()=>{draws++;throw new Error('not art');}).catch(()=>{});if(draws!==1)wrong.push('a plain error was retried');
 }finally{console.log=log;off();}
 return {ok:!wrong.length,detail:wrong.length?wrong.join('; '):`in bundle mode (registry-none, kit-none, 3 probe ids in registry-ids.json): the six held, a probe spec checked by its hash in any key order and refused when changed, specFor and a name answer only once the spec loads (a wrong one refused); KitArtMissing for a registry id with no art and ShapeError for another id, the placeholder only outside strictKitArt (sync and async, planted); the Worker fetches a probe once from /kit/ into the chain, never the six or an id the registry lacks, drops and logs a malformed file, redraws after a KitArtMissing, and does not retry a plain error (planted)`};
}
/** build/art-env-plugin.ts's kit swaps, run on a mock resolve: kit-default and registry-default become their none
 *  modules in each environment kitWithout names (by default rsc, ssr and client), and stay themselves elsewhere. */
async function kitSwaps(){
 type Hook=(this:unknown,source:string,importer:string|undefined,options:object)=>Promise<unknown>;
 const ctx=(name:string)=>({environment:{name},resolve:async(source:string,importer:string)=>({id:path.resolve(path.dirname(importer),source)})});
 const cases=[['lib/architecture/kit-art.ts','../art/kit-default.ts','lib/art/kit-none.ts'],['lib/shapes/registry.ts','./registry-default.ts','lib/shapes/registry-none.ts']] as const;
 const wrong:string[]=[];let n=0;
 for(const [plugin,named,what] of [[artEnvPlugin(),['rsc','ssr','client'],'by default'],[artEnvPlugin({kitWithout:['ssr']}),['ssr'],"with kitWithout ['ssr']"]] as const){
  const hook=plugin.resolveId as unknown as Hook;
  for(const env of ['rsc','ssr','client','worker'])for(const [importer,source,none] of cases){
   const r=await hook.call(ctx(env),source,path.resolve(importer),{}),got=typeof r==='string'?r:(r as {id?:string}|null)?.id;
   const swap=(named as readonly string[]).includes(env),want=path.resolve(swap?none:path.join(path.dirname(importer),source));n++;
   if(got!==want)wrong.push(`${what}, ${env}: ${source} from ${importer} resolved to ${got?path.relative('.',got):got}, wanted ${path.relative('.',want)}`);
  }
 }
 return {ok:!wrong.length,detail:wrong.join('; ')||`${n} resolves: kit-default and registry-default become kit-none and registry-none in rsc, ssr and client and stay themselves in another environment; with kitWithout ['ssr'] only ssr swaps`};
}
const CREATE_KIT=['kit path: '],holdsCreateKit=(text:string)=>CREATE_KIT.some(k=>text.includes(k));
const ALL_ART_FILE='lib/architecture/kit-art-all.json';
type ArtMap=Record<string,Record<string,{clean:string;animated:string}>>;
/** 64-character openings of long paths in `art` that `skip` does not claim, by id. */
function openings(art:[string,ArtMap[string]][],skip:(x:string)=>boolean){const out=new Map<string,string>();for(const [id,a] of art)for(const s of Object.values(a))for(const x of [s.clean,s.animated])for(const k of x.matchAll(/\bd="([^"\\]{64})/g))if(!skip(k[1]))out.set(k[1],id);return out;}
const holds=(text:string,m:Map<string,string>)=>{const ids=new Set<string>();for(const k of text.matchAll(SLICE)){const id=m.get(k[1]);if(id)ids.add(id);}return ids;};
/** Every scan that reads the chunk texts: guarded modules, GPU code, createKit, and P3 kit art (an id kit-art-all.json
 *  holds and kit-art.json does not), with the six themselves scanned as if they were P3 as the positive control. */
function p3Scans(serverFiles:string[],clientFiles:string[],placed:Placed[]){
 const held=new Map(placed.map(c=>[c.file,new Set(c.modules?Object.keys(c.modules):c.members??[])])),client=clientMembers();
 const chunks:Scoped[]=[...serverFiles.map(f=>({file:`server/${f}`,text:readFileSync(path.join(SERVER,f),'utf8'),scope:new Set<'all'|'server'|'ssr'>(f.startsWith('ssr/')?['all','server','ssr']:['all','server']),members:held.get(f)??new Set<string>()})),
  ...clientFiles.map(f=>({file:`client/${f}`,text:readFileSync(path.join(CLIENT,f),'utf8'),scope:new Set<'all'|'server'|'ssr'>(['all']),members:client.get(f)??new Set<string>()}))];
 lastScoped=chunks;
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
/** dist/server's chunks as the module ledger places them, and every chunk with its modules, kept from the measurement
 *  for the controls. */
let lastPlaced:Placed[]=[],lastScoped:Scoped[]=[],lastHome:string[]=[],lastStatic=new Set<string>();
/** Where this tree was built. The build writes it into the Worker: index.js holds proxy.ts's absolute path, and both
 *  client-asset manifests hold node_modules paths relative to the tree. So a tree built elsewhere reads some tens of
 *  bytes apart outside every item (82 B gzip for a GitHub runner's path in index.js; the 29 Oct budgets review), and
 *  its chunk hash names change with them. Item readings do not move. Recorded with every measurement, so a base
 *  re-recorded later says where it was built; startup-baseline-p3.json (a3cff9d) predates this and does not. */
const builtAt=()=>({tree:path.resolve('.'),nodeModules:existsSync('node_modules')?path.relative('.',realpathSync('node_modules')):null});
async function measure(){
 if(!existsSync(`${SERVER}/wrangler.json`)||!existsSync(`${SERVER}/.vite/manifest.json`))throw new Error('No built Worker in dist/: run `npm run build` first.');
 mkdirSync(WORK,{recursive:true});
 const deploy=deployModules(),workerFiles=deploy.modules.map(x=>x.file);lastModules=deploy.modules;
 const server=workerFiles.map(f=>scanChunk(SERVER,f)),clientFiles=walk(CLIENT,'_next'),client=clientFiles.map(f=>scanChunk(CLIENT,f));
 const art=new Map([...server.map(c=>[`server:${c.file}`,c.artRaw>0] as const),...client.map(c=>[`client:${c.file}`,c.artRaw>0] as const)]);
 const serverGraph=await graph(SERVER),manifest=JSON.parse(readFileSync(`${SERVER}/.vite/manifest.json`,'utf8')) as Record<string,{file:string}>;
 const reach=(files:string[])=>({chunks:files.length,art:files.some(f=>art.get(`server:${f}`)),artChunks:files.filter(f=>art.get(`server:${f}`)).map(f=>f.replace(/-[\w-]{8}\.js$/,'-*.js'))});
 const routes:Record<string,ReturnType<typeof reach>>={};
 for(const [src,m] of Object.entries(manifest).sort())if(/^app\/.*\/(route|page)\.tsx?$|^app\/page\.tsx$/.test(src))routes[src]=reach(serverGraph([m.file]));
 lastStatic=new Set(serverGraph(['index.js']));
 // The client home page: the bootstrap modules and the page's own preloads, with everything they import statically.
 const assets=(await import(pathToFileURL(path.resolve(SERVER,'vinext-client-assets.js')).href)).default as {appBootstrapPreinitModules:string[];dynamicPreloads:Record<string,string[]>};
 const homeEntries=[...assets.appBootstrapPreinitModules.map(f=>f.replace(/^\//,'')),...(assets.dynamicPreloads['app/page.tsx']||[])].filter(f=>f.endsWith('.js'));
 const homeFiles=(await graph(CLIENT))(homeEntries),home=sum(client.filter(c=>homeFiles.includes(c.file)));
 lastHome=homeFiles;
 const rsc=server.filter(c=>!c.file.startsWith('ssr/')),ssr=server.filter(c=>c.file.startsWith('ssr/'));
 const all=sum(server),placed=placedChunks(workerFiles),nonArt=new Map(server.map(c=>[c.file,c.gzip-c.artGzip]));
 lastPlaced=placed;
 // WS-G's lazy client chunks, whose entries in the client-asset manifest are an item of the Worker's ledger.
 SIDE_LAZY=sideLazyChunks(clientMembers(),await dynamicTargets(CLIENT,clientFiles));
 const startupRuns=[0,1,2].map(startupOnce);
 const sRoute=manifest['app/s/[id]/route.ts']?.file;
 const out={
  base:arg('--base')??'',measured:new Date().toISOString().slice(0,10),builtAt:builtAt(),
  startupMs:{median:median(startupRuns),runs:startupRuns},
  server:{...sum(server),rsc:sum(rsc),ssr:sum(ssr)},
  client:{all:sum(client),home:{...home,entries:homeEntries.length}},
  graph:{index:reach(serverGraph(['index.js'])),routes},
  cold:SKIP_COLD?null:await cold(),
  heapSRouteMb:SKIP_COLD||!sRoute?null:heap(sRoute),
  perIdArt:perIdArt(),
  shares:await sharePaths(rsc.some(c=>c.artRaw>0)),
  kit:{ids:kitIds.length,raw:Buffer.byteLength(kitText),gzip:gz(kitText),chunks:[...kitScan(SERVER,workerFiles),...kitScan(CLIENT,clientFiles)]},
  deploy:{modules:deploy.modules.length,types:Object.fromEntries([...new Set(deploy.modules.map(x=>x.type))].map(ty=>[ty,deploy.modules.filter(x=>x.type===ty).length])),upload:deploy.upload,left:deploy.left},
  chunks:{server:server.map(c=>({file:c.file,raw:c.raw,gzip:c.gzip,artRaw:c.artRaw,artGzip:c.artGzip})),client:client.map(c=>({file:c.file,raw:c.raw,gzip:c.gzip,artRaw:c.artRaw,artGzip:c.artGzip}))},
  // P3: each host's chunks by marker, the byte ledger (non-art gzip-6 per item and copy), the totals it compares, and
  // the (j)/(k) scans.
  p3:{
   hosts:Object.fromEntries(Object.entries(HOSTS).map(([h,x])=>[h,{...x,chunks:placed.filter(c=>c.text.includes(x.marker)).map(c=>c.file)}])),
   ledger:measureLedger(placed,f=>nonArt.get(f)??0),
   code:all.gzip-all.artGzip,clientHome:home.gzip-home.artGzip,
   staticAssets:{distClient:countFiles(CLIENT)},
   kitArtSha256:createHash('sha256').update(kitText).digest('hex'),
   kitFiles:countFiles(path.join(CLIENT,'kit')),
   ...p3Scans(workerFiles,clientFiles,placed),
  },
 };
 return out;
}
type Measured=Awaited<ReturnType<typeof measure>>;

// --- gates -----------------------------------------------------------------------------------------------------------
// --home-items-of <dist>: the client home graph's bytes per item in another build (how HOME_BASE was recorded).
if(arg('--home-items-of')){const h=await homeOf(arg('--home-items-of')!),items=homeItems(h.chunks,HOME_REPORTED);console.log(JSON.stringify({clientHome:h.code,files:h.files.length,items:Object.fromEntries(Object.entries(items).map(([k,v])=>[k,v.bytes])),chunks:Object.fromEntries(Object.entries(items).map(([k,v])=>[k,v.chunks])),unplaced:Object.fromEntries(Object.entries(items).filter(([,v])=>v.unplaced.length).map(([k,v])=>[k,v.unplaced]))},null,1));process.exit(0);}
if(process.argv.includes(BUNDLE_CHILD)){console.log(JSON.stringify(await bundleProbe().catch((e:unknown)=>({ok:false,detail:`the bundle-mode probe threw: ${e instanceof Error?e.message:String(e)}`}))));process.exit(0);}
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
// The Worker's line (8a68dbc + 60 KiB) was retired by the Q13 re-base: 'e P3 Worker total' gates the Worker, and prints
// the change over 8a68dbc beside its own.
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
const p3b=JSON.parse(readFileSync(BASELINE_P3,'utf8')) as {base:string;p3:Measured['p3']&{ssrGuardS:number}},pb=p3b.p3,pm=m.p3;
// (e) the byte ledger
const sources=runtimeSources().filter(f=>!BUILD_ONLY.test(f)),sourceText=new Map(sources.map(f=>[f,readFileSync(f,'utf8')]));
const badHosts=hostProblems(sourceText,lastPlaced),renderChunk=lastPlaced.find(c=>c.modules?.[HOSTS.render.module]);
// Planted: a host marker copied into a second module, and a ledger that places render.ts away from its marker.
const hostPlanted=[
 hostProblems(new Map([...sourceText,['planted/copy.ts',`x(${JSON.stringify(HOSTS.project.marker)})`]]),lastPlaced).some(p=>/^project's marker is in .*planted\/copy\.ts/.test(p))?'':'a host marker copied into a second module passed',
 !renderChunk?'no chunk holds render.ts':hostProblems(sourceText,lastPlaced.map(c=>c===renderChunk?{...c,modules:{...c.modules!,[HOSTS.render.module]:[0,1]}}:c)).some(p=>/^render's marker in .* is outside/.test(p))?'':'a ledger that places render.ts away from its marker passed',
].filter(Boolean);
const placedShare=(()=>{let all=0,placed=0;for(const c of lastPlaced){all+=c.text.length;for(const r of Object.values(c.modules??{}))for(let i=0;i<r.length;i+=2)placed+=r[i+1]-r[i];}return placed/all;})();
gate('e P3 host markers',!badHosts.length&&!hostPlanted.length,[...badHosts,...hostPlanted.map(x=>`planted: ${x}`)].join('; ')||`${Object.keys(HOSTS).length} hosts, each marker its module's alone and, in the ${Object.values(pm.hosts).reduce((n,h)=>n+h.chunks.length,0)} chunk copies that hold one, inside the ranges the module ledger gives that module (${(placedShare*100).toFixed(1)}% of dist/server's characters placed); a marker copied into a second module and render.ts placed away from its marker are caught (planted)`);
/** M - S, the base gate (e) compares against since the Q13 re-base (WS-E step 1b; integrator log, 21 Oct, call 8): the
 *  a3cff9d baseline as WS-0a's SSR guard on the studio importer leaves it. S (ssrGuardS, 78,476 B) is what the guard
 *  took out of dist/server on a throwaway build of a3cff9d with it (days 0-2): the importer's and the domain
 *  resolver's ssr chunks (domain-*.js, import-*.js and icons-*.js). They held the whole ssr copy of each item in
 *  GUARD_REMOVES and code outside every item. So at M - S the Worker total is the baseline's less S; those items have
 *  no ssr copy, and one that comes back fails by name; and the code outside every item is the baseline's less the
 *  rest of S. In 8a68dbc's terms the base is 8a68dbc - 24.8 KiB, and with T on it +17.2 KiB, inside P2's approved
 *  +60 KiB: nothing is raised. */
const GUARD_REMOVES:{item:string;env:Env}[]=[{item:itemOf('IR grammar').item,env:'ssr'}];
function lessS(base:{ledger:Ledger;code:number;ssrGuardS:number}):{ledger:Ledger;code:number;sOutside:number}{
 const items:ItemBytes=JSON.parse(JSON.stringify(base.ledger.items)),copies:Ledger['copies']=JSON.parse(JSON.stringify(base.ledger.copies));let inItems=0;
 for(const {item,env} of GUARD_REMOVES){inItems+=items[item]?.[env]?.bytes??0;if(items[item])delete items[item][env];copies[item]=(copies[item]??[]).filter(e=>e!==env);}
 const sOutside=base.ssrGuardS-inItems;
 return {ledger:{...base.ledger,items,copies,outside:base.ledger.outside-sOutside},code:base.code-base.ssrGuardS,sOutside};
}
const S_GUARD=pb.ssrGuardS,rebased=lessS(pb),S_OUTSIDE=rebased.sOutside,baseL=withSince(rebased);
const nonArtOf=new Map(m.chunks.server.map(c=>[c.file,c.gzip-c.artGzip])),nowL={ledger:pm.ledger,code:pm.code};
const baseName=`${p3b.base} less S (${kibs(S_GUARD)})`;
const L=ledger(baseL,nowL),planted=ledgerControls(nowL,lastPlaced,f=>nonArtOf.get(f)??0),cum=code(m.server)-code(b.server),sign=(n:number)=>n>=0?'+':'';
const grown=growthControls(baseL,nowL,lastPlaced,f=>nonArtOf.get(f)??0,L);planted.push(...grown.kinds.wrong);
// Planted on the re-based base: the ssr copy each guard-removed item lost comes back, and fails that item by name.
for(const {item,env} of GUARD_REMOVES){const l:Ledger=JSON.parse(JSON.stringify(nowL.ledger));l.copies[item]=[...new Set([...l.copies[item]??[],env])].sort() as Env[];if(!ledger(baseL,{ledger:l,code:nowL.code}).problems.some(p=>p.startsWith(`${item}: a new copy in ${env}`)))planted.push(`${item}: its ${env} copy, which the SSR guard removed, came back and passed`);}
console.log(`Worker modules: the ${m.deploy.modules} the deploy dry-run uploads (${Object.entries(m.deploy.types).map(([ty,n])=>`${n} ${ty}`).join(', ')}; wrangler's Total Upload ${m.deploy.upload})${m.deploy.left.length?`; left out, not part of the build: ${m.deploy.left.join(', ')}`:''}. Each is measured below.`);
console.log(`P3 byte ledger, against ${baseName}: non-art gzip-6 per copy, each item measured by leaving its modules out of the chunks that hold them (dist/.module-ledger), its copies summed per environment; cap per copy x the copies at ${baseName}:`);
for(const r of L.rows){
 const envs=capEnvs(r,baseL.ledger),notes=[...r.per.flatMap(p=>[...p.pending.map(x=>`${p.env}: ${x}, not landed`),...p.landed.map(x=>`${p.env}: ${x}`)]),...r.rawCap!==undefined?[`raw ${sign(r.rawGrowth)}${r.rawGrowth} B of ${r.rawCap} B in all`]:[],...r.since?[`base measured at ${r.since.measured}, its modules ${r.since.of}`]:[],...r.blind.map(b=>`its modules are in ${b.file}, which the ledger cannot place`)];
 console.log(`  ${r.item.padEnd(66)} ${r.per.map(p=>`${p.env} ${p.now} B (${sign(p.growth)}${p.growth} B)`).join(', ')||'no copy yet'}; cap ${capOf(r)} per copy x ${envs.length} (${envs.join('+')||'none'}${r.was.length?'':', planned'})${r.is.join()!==r.was.join()?`; now in ${r.is.join('+')||'none'}`:''}${notes.length?`; ${notes.join('; ')}`:''}`);
}
// Copies whose room left is inside the leave-one-out noise: noise alone could fail them on another tree. Reported for
// the integrator, whose the caps are; only an item with `readings` is held to the noise ('e P3 ledger caps').
const tight=L.rows.flatMap(r=>r.per.filter(p=>p.now>0).map(p=>({r,p,room:capBytes(r)-p.growth-p.reserved}))).filter(x=>x.room<SINCE_NOISE).sort((a,b)=>a.room-b.room);
console.log(`  copies with less room left than SINCE_NOISE (${SINCE_NOISE} B), reported, not gated: ${tight.map(x=>`${x.r.item.split(/[,:(]/)[0].trim()} ${x.p.env} ${x.room} B left (${sign(x.p.growth)}${x.p.growth} B of ${capBytes(x.r)} B${x.p.reserved?`, ${x.p.reserved} B booked`:''})`).join('; ')||'none'}.`);
const unplacedNew=pm.ledger.unplaced.filter(u=>!pb.ledger.unplaced.some(x=>x.file.replace(/-[\w-]{8}\.js$/,'')===u.file.replace(/-[\w-]{8}\.js$/,'')));
console.log(`  outside every item ${sign(L.outside)}${L.outside} B (slack ${OUTSIDE_SLACK} B, the base less S's ${S_OUTSIDE} B outside the items; ${pm.ledger.unplaced.length} module(s) the ledger cannot place count there whole: ${pm.ledger.unplaced.map(u=>`${u.file.replace(/-[\w-]{8}\.js$/,'-*.js')} ${u.bytes} B, ${u.why}`).join('; ')||'none'}; new since ${p3b.base}: ${unplacedNew.map(u=>u.file).join(', ')||'none'}). Built at ${m.builtAt.tree} (${m.builtAt.tree.length} characters; node_modules at ${m.builtAt.nodeModules}), which the Worker holds; the base's location ${(p3b as {builtAt?:{tree:string}}).builtAt?`was ${(p3b as {builtAt?:{tree:string}}).builtAt!.tree}`:'was not recorded'}, so this line may read tens of bytes apart from a build elsewhere.`);
console.log(`  Worker non-art ${kib(pm.code)}: P3 ${sign(L.total)}${kibs(L.total)} over ${baseName} (T = ${T_KIB} KiB, Q13); cumulative ${sign(cum)}${kibs(cum)} over ${b.base}, where M - S + T is ${sign(baseL.code+T_KIB*KIB-code(b.server))}${kibs(baseL.code+T_KIB*KIB-code(b.server))} (P2's +60 KiB line, retired at the re-base).`);
const newCopies=L.rows.filter(r=>r.added.length),over=L.rows.filter(r=>r.over.length);
const blindRows=L.rows.filter(r=>r.blind.length);
gate('e P3 item copies',!newCopies.length&&!blindRows.length,newCopies.length||blindRows.length?L.problems.filter(x=>x.includes('a new copy')||x.includes('cannot place it')).join('; '):`${L.rows.filter(r=>r.is.length).length} items with copies, none in an environment new since ${p3b.base} (or unplanned), and no item module in a chunk the ledger cannot place (${pm.ledger.unplaced.length} such chunks)`);
const rawOver=L.rows.filter(r=>r.rawOver),booked=L.rows.flatMap(r=>r.per.filter(p=>p.reserved).map(p=>`${r.item.split(',')[0]} (${p.env}) ${p.reserved} B`));
gate('e P3 items per copy',!over.length&&!rawOver.length&&!grown.item.wrong.length,over.length||rawOver.length||grown.item.wrong.length?[...L.problems.filter(x=>x.includes('copy grew')||x.includes('copies grew')),...grown.item.wrong.map(x=>`planted: ${x}`)].join('; '):`${grown.item.done.join('; ')} (planted, against ${baseName}); ${L.rows.filter(r=>r.per.length).length} items measured, each copy within its cap per copy with what is booked in it (${booked.join(', ')||'nothing booked'}), and each raw cap held (${L.rows.filter(r=>r.rawCap!==undefined).map(r=>`${r.item.split(' (')[0]} ${sign(r.rawGrowth)}${r.rawGrowth} B of ${r.rawCap} B`).join(', ')})`);
// The caps times the copies sum to T: a line added later, or a cap raised, is taken from another item's cap.
const capSum=(items:Item[])=>items.reduce((n,it)=>n+capBytes(it)*capEnvs(it,baseL.ledger).length,0),caps=capSum(ITEMS);
const capsPlanted=capSum([...ITEMS,{item:'planted',modules:/^$/,planned:['rsc'],perCopy:(T_KIB*KIB-caps+1)/KIB}])>T_KIB*KIB&&capSum(ITEMS.map((it,i)=>i?it:{...it,perCopy:it.perCopy+0.1}))>caps;
// An item that records readings of its landed code has room for the leave-one-out noise over the largest of them.
const noiseRoom=(it:Item)=>!it.readings||capBytes(it)>=Math.max(...Object.values(it.readings))+SINCE_NOISE,noisy=ITEMS.filter(it=>!noiseRoom(it)),read=ITEMS.filter(it=>it.readings);
const noisePlanted=read.length>0&&read.every(it=>!noiseRoom({...it,perCopy:(Math.max(...Object.values(it.readings!))+SINCE_NOISE-1)/KIB}));
gate('e P3 ledger caps',caps<=T_KIB*KIB&&capsPlanted&&!noisy.length&&noisePlanted,`${ITEMS.map(it=>`${it.item.split(/[,:(]/)[0].trim()} ${capOf(it)} x ${capEnvs(it,baseL.ledger).length}`).join(', ')}: ${caps} B of T = ${T_KIB*KIB} B${capsPlanted?'; a line 1 B over what is left, and a cap raised by 0.1 KiB, are counted (planted)':'; PLANTED CONTROL FAILED'}; ${noisy.length?`${noisy.map(it=>`${it.item}: its ${capBytes(it)} B cap per copy leaves less than SINCE_NOISE (${SINCE_NOISE} B) over its largest reading, ${Math.max(...Object.values(it.readings!))} B`).join('; ')}`:`${read.map(it=>`${it.item.split(/[,:(]/)[0].trim()}'s ${capBytes(it)} B holds its largest reading (${Object.entries(it.readings!).map(([k,v])=>`+${v} B on ${k}`).join(', ')}) plus SINCE_NOISE, ${SINCE_NOISE} B`).join('; ')}`}${noisePlanted?', and a cap 1 B short of that fails (planted)':'; NOISE CONTROL FAILED'}`);
// The since bases: re-checked where their modules are unchanged. Planted, on every since item with its blobs taken as
// unchanged: each copy SINCE_NOISE + 1 B over or under its base fails, and SINCE_NOISE - 1 B over passes.
const sc=sinceCheck(L.rows),sinceRows=L.rows.filter(r=>r.since),at=(d:number)=>sinceRows.map(r=>({...r,per:r.per.map(p=>({...p,growth:d}))}));
const same=(f:string)=>sinceRows.flatMap(r=>Object.entries(r.since!.blobs)).find(([x])=>x===f)?.[1]??'',copiesN=sinceRows.reduce((n,r)=>n+r.per.length,0);
const sincePlanted=[...[SINCE_NOISE+1,-SINCE_NOISE-1].flatMap(d=>sinceCheck(at(d),same).problems.length===copiesN&&copiesN?[]:[`a base ${d} B off passed`]),...sinceCheck(at(SINCE_NOISE-1),same).problems.length?[`a base ${SINCE_NOISE-1} B off failed`]:[]];
gate('e P3 since bases',!sc.problems.length&&!sincePlanted.length,[...sc.problems,...sincePlanted.map(x=>`planted: ${x}`)].join('; ')||`re-checked where the modules are the blobs measured: ${sc.checked.join(', ')||'none'}; not re-checkable here: ${sc.changed.join(', ')||'none'}; within ${SINCE_NOISE} B; every copy ${SINCE_NOISE+1} B over or under its base fails and ${SINCE_NOISE-1} B over passes (planted)`);
gate('e P3 outside the items',L.outside<=OUTSIDE_SLACK&&!grown.outside.wrong.length,[...L.outside>OUTSIDE_SLACK?[`${sign(L.outside)}${L.outside} B outside every item against ${baseName}, over its slack of ${OUTSIDE_SLACK} B`]:[],...grown.outside.wrong.map(x=>`planted: ${x}`)].join('; ')||`${sign(L.outside)}${L.outside} B outside every item against ${baseName}, slack ${OUTSIDE_SLACK} B, so ${OUTSIDE_SLACK-L.outside} B left, over every module the deploy dry-run uploads; planted, against the same base: ${grown.outside.done.join('; ')}`);
gate('e P3 Worker total',L.total<=T_KIB*KIB,`${sign(L.total)}${kibs(L.total)} over ${baseName} (M - S, the Q13 re-base), T = ${T_KIB} KiB; cumulative ${sign(cum)}${kibs(cum)} over ${b.base}`);
gate('e P3 ledger controls',!planted.length,planted.length?planted.join('; '):`planted in real chunks and measured again beside a twin, the same text at the same place counted outside every item, each plant failing its item by name and each twin the code outside every item; against its twin each item counts at least its text's own gzip less 64 B and every other item reads the same to ${NEIGHBOUR_TOLERANCE} B (gzip's window moved them, in both alike, by up to ${windowDone}); a neighbour also counting the text, the twin taken as the plant and a range plant() left unmoved are caught: 2 KiB in project.ts (rsc) on viewProblem's ${capOf(itemOf('viewProblem'))} copy, 2.1 KiB in story-player.ts (ssr) on narration and the player batch's ${capOf(itemOf('narration'))} copy; half the cap and 0.1 KiB in each of two chunks of one copy fails it (${splitDone}); a new copy, an item's modules outside the copies it is limited to counted in it (${limitDone.join(', ')||'none'}), an item module in a chunk the ledger cannot place (${blindDone}); ${grown.kinds.done.join('; ')}; the IR item's ssr copy back after the SSR guard took it, growth into a booking not landed, a raw cap + 1 B, 2 KiB outside every item and T + 1 KiB fail; every item 64 B under its cap less its bookings, the same growth once the booked module lands, and a raw cap - 1 B pass`);
const withinHome=(n:number)=>n<=pb.clientHome+CLIENT_HOME_KIB*KIB;
gate('e P3 client home',withinHome(pm.clientHome)&&!withinHome(pb.clientHome+CLIENT_HOME_KIB*KIB+1),`${kib(pm.clientHome)} gzip, ${sign(pm.clientHome-pb.clientHome)}${kibs(pm.clientHome-pb.clientHome)} over ${p3b.base}, budget +${CLIENT_HOME_KIB} KiB (1 B over it fails, planted); cumulative ${sign(code(m.client.home)-code(b.client.home))}${kibs(code(m.client.home)-code(b.client.home))} over ${b.base} (P2's line, +40 KiB)`);
// The client home line's items (23 Oct, call 1): WS-C's engines, at most 5.0 KiB, and the rest of the line, 25 KiB.
const home=await homeOf('dist'),homeNow=homeItems(home.chunks,HOME_REPORTED),engines=homeNow[HOME_ENGINES.item],hl=homeLine(pb.clientHome,engines,home.code);
const homePlanted=[...home.code!==pm.clientHome?[`the home graph measured twice gave ${home.code} B and ${pm.clientHome} B`]:[],...homeControls(home.chunks,pb.clientHome,engines,home.code)];
const short=(f:string)=>f.replace(/-[\w-]{8}\.js$/,'-*.js');
console.log(`P3 client home line, against ${p3b.base} (+${CLIENT_HOME_KIB} KiB): ${HOME_ENGINES.item} ${engines.bytes} B (${sign(hl.growth)}${hl.growth} B of ${HOME_ENGINES.perCopy} KiB; ${Object.keys(engines.chunks).map(short).join(', ')||'no chunk'}); the rest of the line ${sign(hl.rest)}${kibs(hl.rest)} of ${CLIENT_HOME_KIB-HOME_ENGINES.perCopy} KiB; base measured on ${HOME_BASE.measured}. Reported, the other items' bytes in the home graph: ${HOME_REPORTED.slice(1).map(it=>{const x=homeNow[it.item],was=HOME_BASE.items[it.item]??0;return `${it.item.split(/[,:(]/)[0].trim()} ${x.bytes} B (${sign(x.bytes-was)}${x.bytes-was} B)${x.unplaced.length?`, and in ${x.unplaced.map(short).join(', ')}, which the ledger cannot place`:''}`;}).join('; ')}.`);
gate('e P3 client home items',!hl.problems.length&&!homePlanted.length,[...hl.problems,...homePlanted.map(x=>`planted: ${x}`)].join('; ')||`${HOME_ENGINES.item} ${sign(hl.growth)}${hl.growth} B of ${HOME_ENGINES.perCopy} KiB (render.ts is in the home graph), the rest of the line ${sign(hl.rest)}${kibs(hl.rest)} of ${CLIENT_HOME_KIB-HOME_ENGINES.perCopy} KiB, over a base whose home graph is the baseline's ${pb.clientHome} B; ${kibs(HOME_ENGINES.perCopy*KIB+128)} planted in render.ts fails the engines by name, 64 B under passes, the rest 1 B over, an engines chunk the ledger cannot place and a base chunk 1 B off the baseline's fail (planted)`);
// WS-G's client line: lazy with the Lesson tab, at most 2.5 KiB gzip, every client chunk holding its modules counted whole.
type SideChunk={file:string;gzip:number;members:Set<string>;home:boolean};
function sideLine(chunks:SideChunk[],inTree:string[]){
 const held=chunks.filter(c=>SIDE_MODULES.some(x=>c.members.has(x))),gzip=held.reduce((n,c)=>n+c.gzip,0),short=(f:string)=>f.replace(/-[\w-]{8}\.js$/,'-*.js');
 const missing=inTree.filter(x=>!held.some(c=>c.members.has(x)));
 const problems=[...missing.length?[`${missing.join(' and ')} ${missing.length>1?'are':'is'} in the tree, but no client chunk of this build holds ${missing.length>1?'them':'it'}, so G's line cannot be read from the build`]:[],...held.filter(c=>c.home).map(c=>`${short(c.file)} holds ${SIDE_MODULES.filter(x=>c.members.has(x)).join(' and ')} and is in the client home graph`),...gzip>SIDE_CLIENT_KIB*KIB?[`${gzip} B gzip in ${held.length} chunk(s), over ${SIDE_CLIENT_KIB} KiB`]:[]];
 return {held:held.map(c=>`${short(c.file)} ${c.gzip} B`),gzip,problems,others:[...new Set(held.flatMap(c=>[...c.members].filter(x=>!SIDE_MODULES.includes(x))))]};
}
const members=new Map(lastScoped.filter(c=>c.file.startsWith('client/')).map(c=>[c.file.slice(7),c.members]));
const sideInTree=SIDE_MODULES.filter(x=>existsSync(x));
const side=sideLine(m.chunks.client.map(c=>({file:c.file,gzip:c.gzip-c.artGzip,members:members.get(c.file)??new Set<string>(),home:lastHome.includes(c.file)})),sideInTree);
const fakeSide=(gzipKib:number,home:boolean,mods:string[])=>({file:'_next/static/chunks/planted-AAAAAAAA.js',gzip:Math.round(gzipKib*KIB),members:new Set(mods),home});
const sidePlanted=[
 sideLine([fakeSide(SIDE_CLIENT_KIB+0.1,false,[SIDE_MODULES[0]])],[]).problems.length?'':`a lazy chunk of ${SIDE_CLIENT_KIB+0.1} KiB holding the router passed`,
 sideLine([fakeSide(0.5,true,[SIDE_MODULES[1]])],[]).problems.length?'':'the chip in the client home graph passed',
 sideLine([fakeSide(SIDE_CLIENT_KIB-0.1,false,SIDE_MODULES)],SIDE_MODULES).problems.length?`a lazy chunk of ${SIDE_CLIENT_KIB-0.1} KiB holding both failed`:'',
 sideLine([fakeSide(1,false,[SIDE_MODULES[1]])],SIDE_MODULES).problems.length?'':'the router in the tree with no client chunk holding it passed',
 sideLine([],[]).problems.length?'G not landed (neither module in the tree) failed':'',
].filter(Boolean);
// On the Worker, G's lazy chunks' entries in the client-asset manifest: an item of the ledger (23 Oct, mid-morning,
// call 2), measured with the rest of it. Its controls plant entries into the real manifest of the RSC output.
const mItem=ITEMS.find(it=>it.manifest)!,mNow=pm.ledger.manifest??[],mFound=mNow.filter(x=>x.entries&&!x.problem);
const mProblems=[...mNow.flatMap(x=>x.problem?[x.problem]:[]),...side.held.length&&mFound.length<2?[`G's lazy chunks are built, but ${2-mFound.length} of the 2 Worker copies of ${MANIFEST_FILE} name none of them`]:[]];
function manifestControls():string[]{
 const wrong:string[]=[],real=lastPlaced.find(c=>c.env==='rsc'&&path.posix.basename(c.file)===MANIFEST_FILE);
 if(!real)return [`no ${MANIFEST_FILE} in the RSC output to plant into`];
 // The chip's chunk, a chunk only it imports and one only that chunk imports are G's; one the page imports too is not.
 const lazy=sideLazyChunks(new Map([['chip.js',new Set([SIDE_MODULES[1]])],['page.js',new Set(['app/page.tsx'])],['t1.js',new Set(['lib/studio/templates.ts'])],['t2.js',new Set(['lib/x.ts'])],['t3.js',new Set(['lib/y.ts'])]]),new Map([['page.js',['chip.js','t2.js']],['chip.js',['t1.js','t2.js']],['t1.js',['t3.js']]]));
 if([...lazy].sort().join()!=='chip.js,t1.js,t3.js')wrong.push(`G's lazy chunks came out as ${[...lazy].sort().join(', ')}, not chip.js, t1.js and t3.js`);
 if(sideLazyChunks(new Map([['page.js',new Set(['app/page.tsx'])],['t1.js',new Set(['lib/x.ts'])]]),new Map([['page.js',['t1.js']]])).size)wrong.push('with no chunk holding G\'s modules, a chunk was counted as G\'s');
 const m=JSON.parse(real.text.slice(MANIFEST_HEAD.length,-MANIFEST_TAIL.length)) as ClientManifest,file='_next/static/chunks/planted-side-AAAAAAAA.js';
 const entry=(deps:number)=>MANIFEST_HEAD+JSON.stringify({...m,lazyChunks:[...m.lazyChunks,file],dynamicPreloads:{...m.dynamicPreloads,'planted/side.tsx':[file,...Array.from({length:deps},(_,i)=>`_next/static/chunks/p${i}-${incompressible(8,i+7).replace(/[+/]/g,'_')}.js`)]}})+MANIFEST_TAIL;
 // The real ledger with the RSC manifest measured again from `text`: only that chunk is measured, and its share of the
 // item and of the code outside every item replaces the real one's.
 const one=(text:string,s:Set<string>)=>measureLedger([{...real,text}],()=>gz(text),s),was=one(real.text,SIDE_LAZY);
 const measured=(text:string,s:Set<string>):Ledger=>{
  const o=one(text,s),l:Ledger=JSON.parse(JSON.stringify(nowL.ledger)),x=o.items[mItem.item]?.rsc,at=(l.items[mItem.item]??={});
  l.outside+=o.outside-was.outside;if(x)at.rsc=x;else delete at.rsc;
  l.copies[mItem.item]=[...new Set([...(l.copies[mItem.item]??[]).filter(e=>e!=='rsc'),...x?['rsc' as const]:[]])].sort() as Env[];
  return l;
 };
 const grew=(l:Ledger)=>(l.items[mItem.item]?.rsc?.bytes??0)-(nowL.ledger.items[mItem.item]?.rsc?.bytes??0);
 const fails=(l:Ledger)=>ledger(nowL,{ledger:l,code:nowL.code}).problems.some(p=>p.startsWith(`${mItem.item}: its rsc copy grew`));
 const ours=new Set([...SIDE_LAZY,file]);let deps=0;
 while(deps<400&&(one(entry(deps),ours).items[mItem.item]?.rsc?.bytes??0)-(was.items[mItem.item]?.rsc?.bytes??0)<=capBytes(mItem)+32)deps+=4;
 const big=measured(entry(deps),ours),small=measured(entry(0),ours),blind=measured(entry(deps),SIDE_LAZY);
 if(!fails(big))wrong.push(`${grew(big)} B of planted G entries passed the item's ${mItem.perCopy} KiB`);
 if(fails(small)||grew(small)<=0)wrong.push(`one planted G entry (${grew(small)} B) failed the item, or was not counted in it`);
 // G's own entries, measured again beside the planted ones, may move by a few bytes of gzip context, not more.
 if(Math.abs(grew(blind))>16||blind.outside-nowL.ledger.outside<grew(big)/2)wrong.push(`entries for a chunk that is not G's moved the item by ${grew(blind)} B, or did not count outside every item (+${blind.outside-nowL.ledger.outside} B)`);
 // A manifest in another form cannot be measured, and says so.
 for(const [what,text] of [['without its semicolon',real.text.slice(0,-MANIFEST_TAIL.length)+'\n'],['pretty-printed',MANIFEST_HEAD+JSON.stringify(m,null,1)+MANIFEST_TAIL]] as const)if(!sideManifest(text,SIDE_LAZY).problem)wrong.push(`a manifest ${what} was measured`);
 return wrong;
}
const mPlanted=manifestControls(),mLine=mFound.length?mFound.map(x=>`${x.env} ${x.gzip} B gzip, ${x.raw} B raw (${x.entries} entries)`).join(', '):'none yet';
gate('e P3 WS-G client line',!side.problems.length&&!sidePlanted.length&&!mProblems.length&&!mPlanted.length,[...side.problems,...mProblems,...[...sidePlanted,...mPlanted].map(x=>`planted: ${x}`)].join('; ')||`${side.held.length?`${side.gzip} B gzip-6 in ${side.held.join(', ')}, as this build wrote it${side.others.length?` (also holding ${side.others.slice(0,4).join(', ')}${side.others.length>4?', …':''})`:''}, none in the client home graph`:`not landed yet (${SIDE_MODULES.join(', ')}): reserved`}, at most ${SIDE_CLIENT_KIB} KiB gzip, lazy; their code 0 B on the Worker (gate j); a lazy chunk over the line, the chip in the home graph and a module in the tree that no chunk holds fail, one under it passes (planted). On the Worker, their entries in ${MANIFEST_FILE}: ${mLine}, the item "${mItem.item}" at ${mItem.perCopy} KiB per copy; planted G entries over it fail it by name and one under it passes, a chunk only G's chunks import is G's and one the page also imports is not, and a manifest in another form is not measured`);
// (i) the kit route, in Node
const route=kitRoute();
gate('i kit chain and route',route.ok,route.detail);
const swaps=await kitSwaps();
gate('j kit swaps (plugin)',swaps.ok,swaps.detail);
// (j)
const sha=(t:string)=>createHash('sha256').update(t).digest('hex');
const pinned=(t:string)=>sha(t)===pb.kitArtSha256;
gate('j kit-art.json pinned',pinned(kitText)&&pm.kitArtSha256===pb.kitArtSha256&&!pinned(kitText.replace('"art"','"art" ')),`sha256 ${pm.kitArtSha256.slice(0,16)}…, the six-shape file pinned at ${p3b.base}${pm.kitArtSha256===pb.kitArtSha256?'':` (${pb.kitArtSha256.slice(0,16)}…)`}; a one-byte change does not match (planted)`);
const sixFound=pm.sixAsP3.filter(f=>kit.chunks.some(c=>c.ids>0&&f===c.file));
gate('j no P3 kit art',!pm.p3Art.chunks.length&&sixFound.length===kitHeld.length&&kitHeld.length>0,pm.p3Art.chunks.length?`P3 kit art in ${pm.p3Art.chunks.join(', ')}`:`${pm.p3Art.ids} P3 id(s) in ${ALL_ART_FILE} (${pm.p3Art.slices} path openings), in no chunk; the six, scanned as if they were P3, are found in all ${sixFound.length} chunks that bundle them (planted)`);
const kitProbe=holdsCreateKit('x;function f(w){throw new Error("kit path: "+w)}')&&!holdsCreateKit('x;')&&CREATE_KIT.every(k=>readFileSync('lib/shapes/kit/isogen.ts','utf8').includes(k));
gate('j no createKit',!pm.createKit.length&&kitProbe,pm.createKit.length?`createKit is in ${pm.createKit.join(', ')}`:`no chunk in dist/server or dist/client holds ${CREATE_KIT.map(k=>JSON.stringify(k)).join(', ')} (lib/shapes/kit/isogen.ts); a planted chunk holding it is caught`);
const gated=pm.guarded.filter(g=>!g.pending),waiting=pm.guarded.filter(g=>g.pending),guardWrong=guardedControls(lastScoped);
gate('j guarded modules',!gated.some(g=>g.hits.length)&&!guardWrong.length,[...gated.filter(g=>g.hits.length).map(g=>`${g.name} (${g.why}): ${g.hits.slice(0,3).join('; ')}`),...guardWrong.map(x=>`control: ${x}`)].join('; ')||`${gated.filter(g=>g.exists).map(g=>`${g.name} (${g.where})`).join(', ')}: in no chunk they must not reach, by the module ledger of every chunk; not yet created: ${gated.filter(g=>!g.exists).map(g=>g.name).join(', ')}; controls: presentation.ts, render.ts and story-player.ts, guarded as if they could not be there, are found in exactly the chunks of their scope that hold them, and every host marker in dist/client is in a chunk the client ledger lists its module in`);
for(const g of waiting)console.log(`j ${g.name} (${g.why}, ${g.where}): ${g.hits.length?`in ${g.hits.length} chunk(s), first ${g.hits[0]}`:'in no chunk'}; reported until ${g.pending}`);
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
