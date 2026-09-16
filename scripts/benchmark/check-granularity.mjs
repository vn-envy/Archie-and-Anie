import assert from 'node:assert/strict';
import sharp from 'sharp';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {iconIds,catalog,iconColors,families} from '../../lib/architecture/icon-catalog.ts';
import {iconShape} from '../../lib/architecture/shapes.ts';
import {renderSvg} from '../../lib/architecture/render.ts';
assert.equal(iconIds.length,66);assert.equal(Object.keys(families).length,4);
assert.equal(new Set(iconIds.map(id=>iconShape(id,'#8060c9','#357ac9',false))).size,iconIds.length);
for(const id of iconIds)for(const dark of [false,true]){const c=iconColors(id,dark);const raster=await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-85 -80 170 165">${iconShape(id,c.primary,c.secondary,dark)}</svg>`)).ensureAlpha().raw().toBuffer({resolveWithObject:true});const {data,info}=raster;for(let x=0;x<info.width;x++)assert.equal(data[(x)*4+3]+data[((info.height-1)*info.width+x)*4+3],0,`${id}: vertical clipping`);for(let y=0;y<info.height;y++)assert.equal(data[(y*info.width)*4+3]+data[(y*info.width+info.width-1)*4+3],0,`${id}: horizontal clipping`);}
for(const id of ['tauri','prometheus']){const a=JSON.parse(readFileSync(`public/examples/${id}.json`)).architecture;await sharp(Buffer.from(renderSvg(a))).png().toBuffer();}
console.log(`PASS: ${iconIds.length} distinct sculptures, four color families, ${iconIds.length*2} light/dark rasterizations and two complete diagrams.`);
const {classifyIcon}=await import('../../lib/architecture/classify-icon.ts');
const base={id:'x',kind:'service',icon:'service',description:'A generic service.',evidence:'Source'};
assert.equal(classifyIcon({...base,label:'Scrape discovery manager'}),'discovery');
assert.equal(classifyIcon({...base,label:'Scrape manager'}),'scraper');
assert.equal(classifyIcon({...base,label:'Rule manager',description:'Evaluates rules periodically.'}),'scheduler');
assert.equal(classifyIcon({...base,label:'Customer API'}),'service');
assert.equal(classifyIcon({...base,label:'tauri-macros',icon:'plugin'}),'compiler');
console.log('PASS: discovery stays distinct from scraping; unknown services retain generic shapes.');
