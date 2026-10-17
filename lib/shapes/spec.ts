import {z} from 'zod';
import {ShapeError,type ShapeSpec} from './types.ts';
/** WS-C writes the real schema: strict, closed vocabularies (gate G0), no .default() anywhere, so a parsed spec
 *  deep-equals what was written. Until then every parse throws, and nothing on a request path calls it. */
const notYet=():never=>{throw new ShapeError('P2-C: not implemented');};
export const shapeSpecSchema:z.ZodType<ShapeSpec>=z.custom<ShapeSpec>(()=>notYet());
/** Returns a value deep-equal to `v`, or throws ShapeError. */
export function parseShapeSpec(v:unknown):ShapeSpec{void v;return notYet();}
