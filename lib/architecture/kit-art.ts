import data from './kit-art.json';
import {ART_STATES,CS_ID,ShapeError,type CsId,type IconArt} from '../shapes/types.ts';
/** The art of the kit-shape registry, drawn at build time (scripts/build-kit-art.ts writes kit-art.json from
 *  lib/shapes/compile.ts). In P2 a diagram holds registry specs only (D17), so this is exactly what compiling the
 *  spec would draw, and check-explain-render proves it for every id, retired ones included, against the compiler and
 *  the bytes scripts/fixtures/shapes-golden.json pins. Reading it here keeps the compiler out of every runtime bundle
 *  (the client's home page, SSR and the Worker), and no request ever compiles a spec. */
const raw=(data as unknown as {art:Record<string,IconArt>}).art;
const table=Object.create(null) as Record<string,IconArt>;
for(const [id,art] of Object.entries(raw)){
 if(!CS_ID.test(id))continue;
 for(const s of ART_STATES)Object.freeze(art[s]);
 table[id]=Object.freeze(art);
}
Object.freeze(table);
/** The six states of a registry shape. Throws ShapeError for any other id, as shapeArt does. */
export function kitArt(id:CsId):IconArt{
 if(!CS_ID.test(id)||!Object.hasOwn(table,id))throw new ShapeError('This shape is not in the kit.');
 return table[id];
}
/** Every id this file draws, sorted. */
export const KIT_ART_IDS:readonly CsId[]=Object.freeze(Object.keys(table).sort() as CsId[]);
