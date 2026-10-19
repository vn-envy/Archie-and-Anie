/* loose types for the vendored Anatomy lathe (kit/vendor/anatomy/NOTICE.md); worlds reach it through K.LATHE */
import type { Projection, SolidPaths, Flat, Point3 } from './iso-kit.mjs';
export type Frame = { o: Point3; a: Point3; u: Point3; v: Point3 };
export type Profile = Array<[number, number] | [number, number, number]>;
/** one band of bandsOf: its paths (outline cleared), its own chord outline, and the seam arc to the next band */
export type Band = { s0: number; s1: number; profile: Profile; paths: SolidPaths; outline: string; seam: string };
/** what bandsOf returns: never a SolidPaths list (K.anatBands draws it) */
export type Bands = { bands: Band[]; sidesOf(from?: number, to?: number, o?: { ends?: boolean | 'first' | 'last'; count?: number }): { d: string; points: Point3[][] }; radius(s: number): number; slope(s: number): number; steps: number; s0: number; s1: number };
/** a smooth run's Hermite curve per profile segment, null where the segment is straight */
export type CurveSegment = { radius(s: number): number; slope(s: number): number };
export const dot3: (a: Point3, b: Point3) => number; export const add3: (a: Point3, b: Point3) => Point3; export const sub3: (a: Point3, b: Point3) => Point3;
export const mul3: (a: Point3, k: number) => Point3; export const len3: (a: Point3) => number; export const unit3: (a: Point3) => Point3;
export const cross3: (a: Point3, b: Point3) => Point3; export const lerp3: (a: Point3, b: Point3, t: number) => Point3;
export function viewOf(P: Projection): Point3; export function lightOf(P: Projection): Point3; export const scaleOf: (P: Projection) => number;
export function bandOf(score: number): number; export const toneOf: (normal: Point3, P: Projection) => number;
export function frameAlong(o: Point3, a: Point3): Frame; export const frameOf: (o: Point3, a: Point3, u: Point3, v: Point3) => Frame;
export function pointOf(F: Frame, s: number, r: number, angle: number): Point3;
export const radialOf: (F: Frame, angle: number) => Point3; export const tangentOf: (F: Frame, angle: number) => Point3; export const angleToward: (F: Frame, direction: Point3) => number;
export const hullOf: (points: Flat[]) => Flat[]; export function runsOf(flags: boolean[]): number[][];
export const stepsFor: (radius: number, least?: number, most?: number, scale?: number) => number;
export function curveRuns(meridian: Profile): Array<CurveSegment | null>; export const softOf: (meridian: Profile) => boolean;
export function lathe(meridian: Profile, F: Frame, P: Projection, options?: any): SolidPaths;
export function outlineOf(meridian: Profile, F: Frame, P: Projection, options?: any): { fill: string; outline: string };
export const saddleStart: (R: number, a: number, angle: number) => number;
export function saddleOf(F: Frame, a: number, start: (angle: number) => number, s1: number, P: Projection, options?: any): SolidPaths;
export function prismOf(F: Frame, polygon: Flat[], s0: number, s1: number, P: Projection): SolidPaths;
export function stadium(r0: number, r1: number, offset: number, steps?: number): Flat[];
export function sphereOf(centre: Point3, r: number, P: Projection, options?: any): SolidPaths;
export const disc: (s0: number, s1: number, r: number, F: Frame, P: Projection, options?: any) => SolidPaths;
export const ringBand: (s0: number, s1: number, rIn: number, rOut: number, F: Frame, P: Projection, options?: any) => SolidPaths;
export function solidOf(profile: Profile, F: Frame, P: Projection, options?: any): SolidPaths;
export function bandOfProfile(profile: Profile, F: Frame, P: Projection, options?: any): SolidPaths;
export function silhouettePoints(profile: Profile, F: Frame, P: Projection, options?: any): any;
export const silhouetteOf: (profile: Profile, F: Frame, P: Projection, options?: any) => string;
export function profileCurve(profile: Profile, options?: any): any;
export function bandsOf(profile: Profile, cuts: number[], F: Frame, P: Projection, options?: any): Bands;
export function arcOf(F: Frame, s: number, r: number, P: Projection, options?: any): string;
export function circleOf(F: Frame, s: number, r: number, P: Projection, steps?: number): string;
export function spokesOf(F: Frame, s: number, r0: number, r1: number, count: number, P: Projection, options?: any): string;
export const fadeOf: (value: number, range: [number, number]) => number;
/** one path string, or with `fade` a list of { d, alpha } (K.anatFaded draws it) */
export function ribsOf(F: Frame, s0: number, s1: number, r: number, count: number, P: Projection, options?: any): string | Array<{ d: string; alpha: number }>;
export function rodOut(F: Frame, from: number, to: number, r: number, P: Projection, options?: any): any;
/** frame-px dots [x, y] or [x, y, alpha] under a fade (K.anatDots takes both) */
export function dotsOf(F: Frame, s: number, r: number, count: number, P: Projection, options?: any): Array<[number, number] | [number, number, number]>;
export function facingOf(F: Frame, angle: number, P: Projection, slope?: number): number;
export function fillet(points: Point3[], radius: number, perArc?: number, options?: any): Point3[];
export function resample(points: Point3[], spacing: number): Point3[];
export function pathLength(points: Point3[]): number;
export function cut(points: Point3[], from: number, to: number): Point3[];
export const pointAlong: (points: Point3[], at: number) => Point3;
export function tangentAlong(points: Point3[], at: number): Point3;
export function spiral(F: Frame, s: number, r0: number, r1: number, a0: number, a1: number, steps?: number): Point3[];
export function arcPoints(F: Frame, s: number, r: number, a0: number, a1: number, steps?: number): Point3[];
