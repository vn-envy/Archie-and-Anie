import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {shapeArt} from '../lib/shapes/compile.ts';
import {KIT_SHAPES} from '../lib/shapes/registry.ts';
import {ART_STATES,type CsId,type IconArt} from '../lib/shapes/types.ts';

/** Writes lib/architecture/kit-art.json: the drawn art of every kit-shape registry id, retired ones included, in
 *  the 6 states, clean and animated (docs/strategy/p2-explain-foundation-plan.md, D17 and section 7).
 *
 *  In P2 a diagram may hold registry specs only (D17), so a kit shape's art is a pure function of registry data and
 *  can be drawn once, here, at build time. Every runtime renderer (the studio, the Worker's shares, SSR, Node) reads
 *  this file through lib/architecture/kit-art.ts, and the 25 KB gzip compiler (lib/shapes/compile.ts) stays out of
 *  every bundle: the art of the 6 shapes is about 5 KB gzip, and no request ever compiles. check-explain-render
 *  proves the file equals compileShape for every registry id and matches the bytes shapes-golden.json pins, so it can
 *  never drift from the compiler or from what a shipped id once drew.
 *  npm run build:shapes runs it afterwards (package.json postbuild:shapes), so the registry and its drawn art are
 *  written together; on its own: npm run build:kit-art. With --check it writes nothing and fails when the file is
 *  stale (check-explain-render, in check:engine, fails the same way). */
export const KIT_ART_FILE='lib/architecture/kit-art.json';
export const KIT_ART_COMMENT='Drawn art of every kit-shape registry id (scripts/build-kit-art.ts, from lib/shapes/compile.ts over lib/shapes/registry-data.json). Generated: run npm run build:kit-art after npm run build:shapes.';
export function kitArtText():string{
 const art:Record<string,IconArt>={};
 for(const id of Object.keys(KIT_SHAPES).sort()){
  const drawn=shapeArt(id as CsId);
  art[id]=Object.fromEntries(ART_STATES.map(s=>[s,{clean:drawn[s].clean,animated:drawn[s].animated}])) as IconArt;
 }
 return JSON.stringify({$comment:KIT_ART_COMMENT,art},null,1)+'\n';
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 const want=kitArtText(),have=(()=>{try{return readFileSync(KIT_ART_FILE,'utf8');}catch{return '';}})();
 if(process.argv.includes('--check')){
  if(want!==have){console.error(`${KIT_ART_FILE} is not current: run npm run build:kit-art.`);process.exit(1);}
  console.log(`${KIT_ART_FILE}: current (${Object.keys(KIT_SHAPES).length} ids).`);
 }else if(want===have)console.log(`${KIT_ART_FILE}: already current (${Object.keys(KIT_SHAPES).length} ids).`);
 else{writeFileSync(KIT_ART_FILE,want);console.log(`${KIT_ART_FILE}: written (${Object.keys(KIT_SHAPES).length} ids, ${want.length} bytes).`);}
}
