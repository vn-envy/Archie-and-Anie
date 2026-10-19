/* loose types for the vendored Anatomy core (kit/vendor/anatomy/NOTICE.md); worlds reach it through K.ANAT */
export type Flat = [number, number];
export type Point3 = [number, number, number];
export type Plane = [number, number];
export interface Projection { origin: Flat; scale: number; azimuth?: number; elevation?: number }
export interface Plan { x: number; y: number; w: number; d: number; r: number }
export interface SolidPaths { fill: string; outline: string; crease: string; top: string; shades: string[]; bevel?: string; seamless?: boolean }
export const AZIMUTH: number; export const ELEVATION: number; export const SHADES: number;
export function cameraOf(p: Projection): { sinA: number; cosA: number; sinE: number; cosE: number; k: number };
export function iso(p: Point3, projection: Projection): Flat;
export function towardViewer(projection: Projection): Plane;
export function depthOf(p: Point3, projection: Projection): number;
export function pathOf(points: Flat[], closed?: boolean): string;
export const joinPaths: (paths: string[]) => string;
export function roundedPlan(plan: Plan, steps?: number): Plane[];
export function extrude(ring: Plane[], z: number, height: number, projection: Projection, options?: any): SolidPaths;
export const ringOf: (plan: Plan, steps?: number) => Plane[];
export function slabOf(plan: Plan, z: number, height: number, projection: Projection, steps?: number, bevel?: number): SolidPaths;
export function circleRing(cx: number, cy: number, radius: number, steps?: number): Plane[];
export function cylinder(cx: number, cy: number, radius: number, z: number, height: number, projection: Projection, steps?: number, bevel?: number): SolidPaths;
export const insetPlan: (plan: Plan, by: number) => Plan;
export function onTop(points: Plane[], z: number, projection: Projection, closed?: boolean): string;
export const planOutline: (plan: Plan, z: number, projection: Projection, steps?: number) => string;
export const lineOnTop: (from: Plane, to: Plane, z: number, projection: Projection) => string;
export const segment: (from: Point3, to: Point3, projection: Projection) => string;
export const rise: (at: Plane, from: number, to: number, projection: Projection) => string;
export const ring: (cx: number, cy: number, radius: number, z: number, projection: Projection, steps?: number) => string;
export const pointsAt: (points: Point3[], projection: Projection) => Flat[];
export function dotGrid(x: number, y: number, columns: number, rows: number, gap: number, z: number, projection: Projection): Flat[];
export function corners(plan: Plan, inset?: number): Plane[];
export function boxCorners(plan: Plan, z0: number, z1: number): Point3[];
export function knurl(cx: number, cy: number, radius: number, z0: number, z1: number, count: number, projection: Projection, inset?: number): string;
export function sideArc(cx: number, cy: number, radius: number, z: number, projection: Projection, steps?: number): string;
export function ringSeam(ring: Plane[], z: number, projection: Projection): string;
export const sideSeam: (plan: Plan, z: number, projection: Projection, steps?: number) => string;
export function sideRing(center: Point3, radius: number, axis: 'x' | 'y', projection: Projection, steps?: number): string;
export function coil(from: number, to: number, center: Plane, radius: number, turns: number, axis: 'x' | 'y', projection: Projection, perTurn?: number): { back: string; front: string };
export interface Ticks { minor: string; major: string }
export function topTicks(from: number, to: number, step: number, every: number, edge: number, z: number, lengths: [number, number], projection: Projection, axis?: 'x' | 'y'): Ticks;
export function sideTicks(from: number, to: number, step: number, every: number, face: number, top: number, lengths: [number, number], projection: Projection, axis?: 'x' | 'y'): Ticks;
export function radialTicks(cx: number, cy: number, radius: number, count: number, every: number, z: number, lengths: [number, number], projection: Projection, from?: number, span?: number): Ticks;
export const haloOf: (plan: Plan, z: number, height: number, projection: Projection) => string;
export function axisVector(projection: Projection, by: Point3): Flat;
export function translateAlong(projection: Projection, by: Point3): string;
/** SVG matrix() strings that put a group's local (x, y) on a top face or a side face at z (skill units) */
export function topMatrix(at: Plane, z: number, projection: Projection, along?: 'x' | 'y'): string;
export function sideMatrix(at: Plane, z: number, projection: Projection, face: 'left' | 'right'): string;
export function screenRise(height: number, projection: Projection): number;
export function fitProjection(points: Point3[], width: number, height: number, options?: any): Projection;
/* the skill's CSS-tokened emitters: they write var(--anatomy-*) and iso-* classes, which our frames do not style;
 * kit/src/anatomy.ts replaces them with palette emitters (anatSolid, anatLine, anatFaded, anatDots, anatFadeLine) */
export function solidSvg(paths: SolidPaths, options?: any): string;
export function lineSvg(d: string, options?: { tone?: string; dotted?: boolean; dashed?: boolean; flow?: boolean; className?: string; free?: true | string }): string;
export function dotsSvg(points: Array<[number, number] | [number, number, number]>, options?: any): string;
export function fadedSvg(list: Array<{ d: string; alpha: number } | [string, number]>, style?: any): string;
/** a line whose ends ramp out over `fade` px (a userSpaceOnUse gradient each); K.anatFadeLine wraps it */
export function fadeLineSvg(points: Flat[], options?: { fade?: number | [number, number]; tone?: string; className?: string; stops?: number }): string;
