import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {iconIds,iconGroups,functionalGroups,catalog} from '../lib/architecture/icon-catalog.ts';
import {iconShape} from '../lib/architecture/shapes.ts';
import {renderSvg,renderHtml} from '../lib/architecture/render.ts';
import {sample} from '../lib/architecture/sample.ts';
import {architectureSchema} from '../lib/architecture/model.ts';
const sharp=(await import(process.env.ICON_SHARP_MODULE||'/Users/kshitijvatsa/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp/dist/index.cjs')).default;
const out='../outputs/isometry-library',index=JSON.parse(await readFile('assets/isometry/index.json','utf8'));
assert.equal(iconIds.length,385);assert.equal(new Set(iconIds).size,385);assert.deepEqual(new Set(iconIds),new Set(index.icons.map(i=>i.id)));
const grouped=Object.values(iconGroups).flat();assert.equal(grouped.length,385);assert.equal(new Set(grouped).size,385);
const classified=Object.values(functionalGroups).flatMap(g=>g.icons);assert(iconIds.every(id=>classified.includes(id)));
assert.equal(architectureSchema.properties.nodes.items.properties.icon.enum.length,385);
let variants=0;for(const state of index.states)for(const id of iconIds){
 const clean=await readFile(`${out}/svg/${state}/${id}.svg`,'utf8'),motion=await readFile(`${out}/animated/${state}/${id}.svg`,'utf8');
 assert(!clean.includes('<animate'));assert(motion.includes('<animate'));
 assert.equal(clean,await readFile(`assets/isometry/clean/${state}/${id}.svg`,'utf8'));assert.equal(motion,await readFile(`assets/isometry/animated/${state}/${id}.svg`,'utf8'));
 const {data,info}=await sharp(`${out}/png/${state}/${id}.png`).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.equal(info.width,256);assert.equal(info.height,256);
 let minX=256,minY=256,maxX=0,maxY=0;for(let y=0;y<256;y++)for(let x=0;x<256;x++)if(data[(y*256+x)*4+3]>16){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}assert(minX>0&&minY>0&&maxX<255&&maxY<255,`${state}/${id} static clipped`);variants++;
}
const staticSvg=renderSvg(sample),movingSvg=renderSvg(sample,{animated:true});assert(!staticSvg.includes('<animate'));assert(movingSvg.includes('aa-icon-loop'));assert(movingSvg.includes('aa-icon-still'));assert(movingSvg.includes('prefers-reduced-motion'));assert(movingSvg.includes('data-packet-kind'));
assert.notEqual(iconShape('voice','','',false,false,true,2),iconShape('voice','','',false,false,true,1));
for(const dark of [false,true]){const mono=renderSvg(sample,{dark,mono:true,animated:true});assert(mono.includes('aa-icon-loop'));for(const hex of mono.match(/#[0-9a-f]{6}\b/gi)||[])assert(hex.slice(1,3)===hex.slice(3,5)&&hex.slice(3,5)===hex.slice(5,7),'Mono export contains colour '+hex);}
await writeFile(`${out}/integration-static.svg`,staticSvg);await writeFile(`${out}/integration-animated.html`,renderHtml(sample));
// Every supplied role, including the expanded business and cognition set, must render in an actual diagram.
for(let offset=0;offset<iconIds.length;offset+=12){const ids=iconIds.slice(offset,offset+12);const a={...sample,nodes:ids.map((id,i)=>({id:'node'+i,icon:id,kind:catalog[id].kind,label:catalog[id].label,description:catalog[id].meaning,evidence:'Test fixture'})),edges:[],flows:[],boundaries:[]};assert(renderSvg(a).includes('data-node'));}
const report={icons:385,groups:Object.fromEntries(Object.entries(iconGroups).map(([k,v])=>[k,v.length])),staticVariants:variants,animatedVariants:variants,sourceArtUnchanged:true,staticExportHasNoAnimation:true,reducedMotionFallback:true};await writeFile(`${out}/validation.json`,JSON.stringify(report,null,2));console.log(report);
