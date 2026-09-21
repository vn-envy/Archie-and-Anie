import sharp from '/Users/kshitijvatsa/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp/dist/index.cjs';
import {uxIconIds} from '../lib/architecture/ux-components.ts';
import {catalog} from '../lib/architecture/icon-catalog.ts';
import {readFile} from 'node:fs/promises';
const out='../outputs/symmetry-audit';
for(let batch=0;batch<3;batch++){
 const ids=uxIconIds.slice(batch*7,batch*7+7),layers=[];
 for(let row=0;row<ids.length;row++)for(let col=0;col<4;col++){
 const variant=['light','dark','light-active','dark-active'][col];
 const bg=col%2?'#171923':'#f8f9fc',ink=col%2?'#edf0fb':'#292d3b';
 layers.push({input:Buffer.from(`<svg width="256" height="290"><rect width="256" height="290" fill="${bg}"/><text x="128" y="279" text-anchor="middle" font-family="Arial" font-size="14" fill="${ink}">${catalog[ids[row]].label.replaceAll('&','&amp;')}</text></svg>`),left:col*256,top:row*290});
 layers.push({input:await readFile(`../outputs/final-component-library/png/${variant}/${ids[row]}.png`),left:col*256,top:row*290});}
 await sharp({create:{width:1024,height:ids.length*290,channels:4,background:'#fff'}}).composite(layers).png().toFile(`${out}/audit-${batch+1}.png`);
}
