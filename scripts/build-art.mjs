import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,readdirSync,rmSync,statSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

/** Per-id artwork for the Worker (docs/strategy/p2-explain-foundation-plan.md, D7). The Worker's RSC build carries no
 *  art; share renders fetch it from static assets instead, one file per icon holding its six states:
 *    public/art/<ART_VERSION>/<id>.json = JSON.stringify(artwork[id])
 *  ART_VERSION is the first 12 hex digits of sha256 of lib/architecture/isometry-data.json's bytes, written to
 *  lib/art/version.ts (committed; scripts/check-art.ts keeps the two in step). A new art file gets a new folder, so a
 *  Worker only ever reads the art it was built with; folders of other versions are removed. Nothing is written when
 *  the folder is already complete. scripts/run-framework.mjs runs this before every `dev` and `build`.
 *    node scripts/build-art.mjs */
const root=fileURLToPath(new URL('..',import.meta.url));
const SOURCE=path.join(root,'lib/architecture/isometry-data.json'),OUT=path.join(root,'public/art'),VERSION_FILE=path.join(root,'lib/art/version.ts');
export const artVersion=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,12);
export const versionModule=version=>`/** The version of the per-id art in static assets: the first 12 hex digits of sha256 of
 *  lib/architecture/isometry-data.json. Written by scripts/build-art.mjs, which serves the art at /art/<ART_VERSION>/<id>.json;
 *  scripts/check-art.ts fails when it is stale. */
export const ART_VERSION = '${version}';
`;
export function buildArt({log=console.log}={}){
 const bytes=readFileSync(SOURCE),version=artVersion(bytes),artwork=JSON.parse(bytes.toString('utf8')),ids=Object.keys(artwork);
 const bad=ids.find(id=>!/^[a-z0-9_]+$/.test(id));
 if(bad!==undefined)throw new Error(`build-art: icon id ${JSON.stringify(bad)} cannot be a file name.`);
 const stamp=versionModule(version);
 if(!existsSync(VERSION_FILE)||readFileSync(VERSION_FILE,'utf8')!==stamp)writeFileSync(VERSION_FILE,stamp);
 mkdirSync(OUT,{recursive:true});
 for(const d of readdirSync(OUT))if(d!==version)rmSync(path.join(OUT,d),{recursive:true,force:true});
 const dir=path.join(OUT,version),body=id=>JSON.stringify(artwork[id]);
 mkdirSync(dir,{recursive:true});
 const want=new Set(ids.map(id=>`${id}.json`)),have=readdirSync(dir);
 for(const f of have)if(!want.has(f))rmSync(path.join(dir,f),{recursive:true,force:true});
 const stale=ids.filter(id=>{const f=path.join(dir,`${id}.json`);return !existsSync(f)||statSync(f).size!==Buffer.byteLength(body(id));});
 for(const id of stale)writeFileSync(path.join(dir,`${id}.json`),body(id));
 log(stale.length?`art: wrote ${stale.length} of ${ids.length} icons to public/art/${version}/`:`art: public/art/${version}/ is complete (${ids.length} icons)`);
 return {version,ids:ids.length,written:stale.length};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)buildArt();
