/* loose types for the vendored Anatomy tube builder (kit/vendor/anatomy/NOTICE.md); worlds reach it through K.TUBE */
import type { Projection, Point3 } from './iso-kit.mjs';
export type TubePiece = { body: string; shine: string; shade: string; edges: string; rings: Array<{ d: string; alpha: number }>; ringTone: string; wide: boolean; mid: Point3; points: Point3[]; radii: number[]; ends: [boolean, boolean]; from: number; to: number };
export function runsOf(total: number, gaps?: Array<[number, number]>): Array<[number, number]>;
/** the arc lengths along `points` where the route crosses the plane of a ring (centre, axis, radius): one number each */
export function crossingsOf(points: Point3[], centre: Point3, axis: Point3, radius: number): number[];
export function tubePieces(points3: Point3[], radius: number | ((t: number) => number), P: Projection, options?: any): TubePiece[];
export function ringsSvg(rings: Array<{ d: string; alpha: number }>, tone?: string): string;
export function tubeSvg(piece: TubePiece, options?: any): string;
