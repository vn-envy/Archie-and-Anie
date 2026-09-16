import {readFileSync,writeFileSync} from 'node:fs';
import sharp from 'sharp';
import {renderSvg,renderHtml} from '../../lib/architecture/render.ts';
import {roles,shape} from '../../lib/architecture/shapes.ts';
const out='../outputs/visual-upgrade-benchmark';
for(const id of ['supabase','tauri']){const a=JSON.parse(readFileSync(`${out}/${id}.json`)).architecture;const svg=renderSvg(a);writeFileSync(`${out}/${id}.svg`,svg);writeFileSync(`${out}/${id}.html`,renderHtml(a));await sharp(Buffer.from(svg)).resize({width:2400}).png().toFile(`${out}/${id}.png`);}
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540"><rect width="960" height="540" fill="#f8f9fc"/><text x="35" y="45" font-size="23" font-family="Arial" fill="#282a35">Archie &amp; Anie · reusable architecture shapes</text>${Object.entries(roles).map(([kind,r],i)=>`<g transform="translate(${120+(i%4)*240} ${165+Math.floor(i/4)*240})">${shape(kind,r.color,false)}<text y="105" text-anchor="middle" font-family="Arial" font-size="17" fill="${r.color}">${r.label}</text></g>`).join('')}</svg>`;writeFileSync(`${out}/icon-library.svg`,svg);await sharp(Buffer.from(svg)).png().toFile(`${out}/icon-library.png`);
