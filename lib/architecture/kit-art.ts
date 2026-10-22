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
/** No art is held for this id. WS-E's chain throws it from a strict draw, where the browser would otherwise draw a
 *  placeholder (P3 plan 3.13, D8). */
export class KitArtMissing extends ShapeError{override name='KitArtMissing';readonly id:CsId;constructor(id:CsId){super('Some shapes did not load. Check your connection and try again.');this.id=id;}}
/** Runs one synchronous draw for a file or a share with the browser's placeholder off, so none can reach either. Every
 *  kit shape is bundled today, so it is a pass-through until WS-E adds the placeholder. */
export function strictKitArt<T>(draw:()=>T):T{return draw();}
