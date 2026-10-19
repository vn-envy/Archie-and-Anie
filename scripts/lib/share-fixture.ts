import {deflateSync} from 'node:zlib';
import {project} from '../../lib/studio/project';
import {edgeRoutes} from '../../lib/architecture/render';
import type {Architecture} from '../../lib/architecture/model';
/** What the studio posts to POST /api/shares, built in Node: for scripts/check-startup.ts and scripts/smoke-staging.mjs.
 *  Compare the result with expectedShare() in lib/studio/share-page.ts. */
const crc=(b:Buffer)=>{let c=0xffffffff;for(const n of b){c^=n;for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;}return (c^0xffffffff)>>>0;};
const chunk=(type:string,data:Buffer)=>{const t=Buffer.from(type),l=Buffer.alloc(4),s=Buffer.alloc(4);l.writeUInt32BE(data.length);s.writeUInt32BE(crc(Buffer.concat([t,data])));return Buffer.concat([l,t,data,s]);};
/** A flat 1200 × 627 PNG with real framing (IHDR, IDAT, IEND), which is what publishShare accepts as a preview. */
export function previewPng():Buffer{
 const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(1200);ihdr.writeUInt32BE(627,4);ihdr[8]=8;ihdr[9]=2;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(Buffer.alloc((1200*3+1)*627,240))),chunk('IEND',Buffer.alloc(0))]);
}
/** A publish body for `architecture`, as the studio sends it: the project, its edge routes and a preview. */
export function publishBody(architecture:Architecture){
 const p=project(architecture);
 return {publish:true as const,project:p,routes:edgeRoutes(p.architecture,p.positions),preview:'data:image/png;base64,'+previewPng().toString('base64')};
}
