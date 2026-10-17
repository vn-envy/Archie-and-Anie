import {ShapeError,type CsId,type IconArt,type KitMajor,type ShapeSpec} from './types.ts';
/** WS-C writes the compilers. One per kit major, dispatched on spec.kit; every major ever shipped stays here. */
const notYet=():never=>{throw new ShapeError('P2-C: not implemented');};
export const COMPILERS:{[K in KitMajor]:(spec:ShapeSpec)=>IconArt}={1:()=>notYet()};
/** COMPILERS[spec.kit]: pure, deterministic, at most 5 ms per spec. */
export function compileShape(spec:ShapeSpec):IconArt{void spec;return notYet();}
/** The six states of a registry shape, compiled once and kept; any other id throws ShapeError. */
export function shapeArt(id:CsId):IconArt{void id;return notYet();}
