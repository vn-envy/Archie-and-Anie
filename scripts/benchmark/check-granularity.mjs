import assert from 'node:assert/strict';
import sharp from 'sharp';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {iconIds,catalog,iconColors,families} from '../../lib/architecture/icon-catalog.ts';
import {iconShape} from '../../lib/architecture/shapes.ts';
import {renderSvg} from '../../lib/architecture/render.ts';
assert.equal(iconIds.length,73);assert.equal(Object.keys(families).length,4);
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
assert.equal(classifyIcon({...base,label:'RedisCodec'}),'transform');
assert.equal(classifyIcon({...base,label:'CommandEncoder'}),'transform');
assert.equal(classifyIcon({...base,label:'MultiNodeExecution (aggregator)'}),'merge');
assert.equal(classifyIcon({...base,label:'sqlite_driver'}),'library');
assert.equal(classifyIcon({...base,label:'Connection writer chain'}),'service');
// The seven roles added for the icon expansion.
assert.equal(classifyIcon({...base,label:'Vector Sink'}),'sink');
assert.equal(classifyIcon({...base,label:'Healthcheck'}),'probe');
assert.equal(classifyIcon({...base,label:'TerminalCharacter',description:'A data model for one cell.'}),'schema');
assert.equal(classifyIcon({...base,label:'Receivers'}),'ingest');
assert.equal(classifyIcon({...base,label:'Screen',description:'A layout manager for panes.'}),'compositor');
assert.equal(classifyIcon({...base,label:'Fanout'}),'fanout');
assert.equal(classifyIcon({...base,label:'Builder',description:'Wires components together at startup.'}),'builder');
// And the cases they must not steal.
assert.equal(classifyIcon({...base,label:'fanout storage',description:'A proxy that merges reads.'}),'bridge');
assert.equal(classifyIcon({...base,label:'Node exporter',description:'Exposes host metrics for scraping.'}),'scraper');
assert.equal(classifyIcon({...base,label:'OTLP exporter',description:'Forwards spans to a destination backend.'}),'sink');
assert.equal(classifyIcon({...base,label:'RedisCommandBuilder',description:'Builds command objects.'}),'service');
// Every id must have a catalogue entry and exactly one functional group.
const {functionalGroups}=await import('../../lib/architecture/icon-catalog.ts');
const grouped=Object.values(functionalGroups).flatMap(g=>g.icons);
assert.equal(grouped.length,iconIds.length);
assert.equal(new Set(grouped).size,iconIds.length);
for(const id of iconIds)assert(catalog[id],`${id} has no catalogue entry`);
console.log('PASS: discovery stays distinct from scraping; unknown services retain generic shapes.');
