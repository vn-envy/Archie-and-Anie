import {createHash} from 'node:crypto';
/** The hash kit-shape ids are made with (D5), in Node only: ids are computed at build and test time by
 *  scripts/build-shapes.ts and scripts/check-shapes.ts, and no request path hashes anything. */
export const nodeSha256=(s:string)=>createHash('sha256').update(s,'utf8').digest('hex');
