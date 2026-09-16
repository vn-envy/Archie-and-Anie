import {writeFileSync} from 'node:fs';
import sharp from 'sharp';
import {iconIds,catalog,iconColors} from '../../lib/architecture/icon-catalog.ts';
import {rawIconShape,iconShape} from '../../lib/architecture/shapes.ts';
const out='../outputs/icon-refinement',frames={};
for(const id of iconIds){const c=iconColors(id,false);const {data,info}=await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200" width="400" height="400">${rawIconShape(id,c.primary,c.secondary,false)}</svg>`)).ensureAlpha().raw().toBuffer({resolveWithObject:true});let minX=400,minY=400,maxX=0,maxY=0;for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++)if(data[(y*info.width+x)*4+3]>32){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}const scale=200/Math.max(maxX-minX+1,maxY-minY+1);frames[id]={scale:+scale.toFixed(5),x:+(-(minX+maxX+1-400)/4*scale).toFixed(4),y:+(-(minY+maxY+1-400)/4*scale).toFixed(4)};}
writeFileSync('lib/architecture/icon-frames.ts',`// Generated optical bounds from raw silhouettes; fixed at a 100-unit maximum span.\nimport type {IconId} from './icon-catalog';\nexport const iconFrames:Record<IconId,{scale:number;x:number;y:number}>=${JSON.stringify(frames,null,2)};\n`);
console.log(`Measured and centered all ${iconIds.length} raw silhouettes.`);
