/* The Anatomy skill's round parts and pipes, drawn into our frames (kit/vendor/anatomy/NOTICE.md: MIT, copied
 * unmodified from wheresryan22/anatomy). Its lathe turns a half-section [s, r] into a smoothly shaded body along any
 * axis; its tube builder splits a 3-D route into depth-sortable chunks with gaps under collars and rings for a braid.
 * Both take a Projection; anatProj() builds one from our Cam so their paths land exactly on isogen's projection
 * (azimuth 45°, elevation atan(1/√2), scale k × 0.968246: proved to 1e-13 px, same painter's order), and the emitters
 * here colour them from our palette ramps instead of the skill's CSS classes: the top in `face`, four side tones from
 * `shade` (facing away) to `mid` (facing the light), outlines in `stroke` at the house width. Every solid and tube
 * chunk counts toward the QA parts floor (REG.parts). */
import * as ISO from '../vendor/anatomy/iso-kit.mjs';
import * as LATHE from '../vendor/anatomy/lathe.mjs';
import * as TUBE from '../vendor/anatomy/tube.mjs';
import type { Projection, SolidPaths } from '../vendor/anatomy/iso-kit.mjs';
import type { TubePiece } from '../vendor/anatomy/tube.mjs';
import { V3, proj, depth } from './iso';
import { Cam } from './cam';
import { ramp, mixHex, Role, State, Tokens } from './palette';
import { SW, opAttr, REG } from './svg';
import { clamp } from './ease';

export { ISO as ANAT, LATHE, TUBE };
export type { Projection as AnatProjection, SolidPaths as AnatSolid, TubePiece as AnatTube };

/** the vendored modules work in the skill's units, about a pixel of the real thing: ANAT_UNIT of them to one of our
 *  metres, so their built-in sizes (chunk overlap 0.5, resample spacing 2.2, chunk length 30, bends of 2.6 radii)
 *  mean centimetres. Build frames with anatFrame() and routes with anatRoute() from metres; write profiles and radii
 *  in centimetres; sort with anatDepth() */
export const ANAT_UNIT = 100;
export const anatCm = (q: V3, unit = ANAT_UNIT): V3 => [q[0] * unit, q[1] * unit, q[2] * unit];
/** a route in metres to the skill's units */
export const anatRoute = (pts: V3[], unit = ANAT_UNIT): V3[] => pts.map(q => anatCm(q, unit));
/** the painter's depth of a skill-unit point, in our metre depths (sort it with everything else) */
export const anatDepth = (q: V3, unit = ANAT_UNIT) => depth(q) / unit;
/** the skill's elevation that makes its camera isogen's: atan(1/√2) = 35.264° */
export const ANAT_ELEVATION = Math.atan(1 / Math.SQRT2) * 180 / Math.PI;
/** the skill's scale for our k px per unit: k·sinA·√1.6·scale/k = cos30 → scale = k·cos30/(sin45·√1.6) */
export const ANAT_SCALE = Math.cos(Math.PI / 6) / (Math.SQRT1_2 * Math.sqrt(1.6));
/** the Projection that draws the vendored modules' paths at our camera, in frame px */
export function anatProj(c: Cam, unit = ANAT_UNIT): Projection {
  const pf = proj(c.f);
  return { origin: [c.sx - c.k * pf[0], c.sy - c.k * pf[1]], scale: c.k * ANAT_SCALE / unit, azimuth: 45, elevation: ANAT_ELEVATION };
}
/** a lathe frame from an origin in metres and an axis direction */
export const anatFrame = (o: V3, a: V3, unit = ANAT_UNIT) => LATHE.frameAlong(anatCm(o, unit), a);
/** memoised geometry: the lathe and tube builders cost 8-300 ms a call, and a frame at rest repeats the call with
 *  the same inputs, so key the result on its inputs (the Projection included) and keep the last 96 */
const MEMO = new Map<string, any>();
export function anatMemo<T>(key: string, fn: () => T): T {
  const hit = MEMO.get(key); if (hit !== undefined) return hit;
  const v = fn(); MEMO.set(key, v); if (MEMO.size > 96) MEMO.delete(MEMO.keys().next().value as string); return v;
}
const keyOf = (name: string, P: Projection, ...a: any[]) => name + '|' + P.origin[0].toFixed(1) + ',' + P.origin[1].toFixed(1) + ',' + P.scale.toFixed(4) + '|' + JSON.stringify(a);
/** memoised builders: the same calls as LATHE.solidOf / disc / sphereOf / bandsOf and TUBE.tubePieces */
export const anatSolidOf = (profile: any[], F: any, P: Projection, o: any = {}) => anatMemo(keyOf('solidOf', P, profile, F, o), () => LATHE.solidOf(profile, F, P, o));
export const anatDisc = (s0: number, s1: number, r: number, F: any, P: Projection, o: any = {}) => anatMemo(keyOf('disc', P, s0, s1, r, F, o), () => LATHE.disc(s0, s1, r, F, P, o));
export const anatSphere = (c: V3, r: number, P: Projection, o: any = {}) => anatMemo(keyOf('sphere', P, c, r, o), () => LATHE.sphereOf(c, r, P, o));
export const anatBandsOf = (profile: any[], cuts: number[], F: any, P: Projection, o: any = {}) => anatMemo(keyOf('bands', P, profile, cuts, F, o), () => LATHE.bandsOf(profile, cuts, F, P, o));
export const anatTubePieces = (route: V3[], r: number | ((t: number) => number), P: Projection, o: any = {}) => anatMemo(keyOf('tube', P, route, typeof r === 'function' ? 'fn' : r, o), () => TUBE.tubePieces(route, r, P, o));

type Opt = { op?: number; tok?: Tokens; crease?: boolean; outline?: boolean; w?: number; inner?: string };
const count = (n: number, op: number) => { if (!REG.suppress && op * REG.vis >= .5) REG.parts += n; };
/** the four side tones of a role: shade (away from the light) to mid (toward it); lit parts keep their ramp */
export function anatTones(role: Role | string, state: State | string = 'normal', tok?: Tokens) {
  const t = { ...ramp(role, state), ...(tok || {}) };
  const sides = [t.shade, mixHex(t.shade, t.mid, .35), mixHex(t.shade, t.mid, .7), t.mid];
  return { fill: t.mid, top: t.face, sides, stroke: t.stroke, lit: state === 'lit' };
}
/** a turned body (lathe, disc, sphere, band) in a role and state at the camera */
export function anatSolid(paths: SolidPaths, role: Role | string = 'structure', state: State | string = 'normal', o: Opt = {}): string {
  const op = o.op ?? 1; if (op <= .003 || !paths || !paths.fill) return '';
  const T = anatTones(role, state, o.tok), w = (o.w ?? 1.7) * SW, seam = paths.seamless ? ' stroke-width="0.6" stroke-linejoin="round"' : '';
  let s = `<path d="${paths.fill}" fill="${T.fill}"/>`;
  paths.shades.forEach((d, i) => { if (d) s += `<path d="${d}" fill="${T.sides[i]}"${seam ? ` stroke="${T.sides[i]}"${seam}` : ''}/>`; });
  if (paths.top) s += `<path d="${paths.top}" fill="${T.top}"${seam ? ` stroke="${T.top}"${seam}` : ''}/>`;
  if (o.crease !== false && paths.crease) s += `<path d="${paths.crease}" fill="none" stroke="${T.stroke}" stroke-width="${(1.1 * SW).toFixed(2)}" stroke-opacity="0.55" stroke-linecap="round"/>`;
  if (o.crease !== false && paths.bevel) s += `<path d="${paths.bevel}" fill="none" stroke="${T.stroke}" stroke-width="${(1.1 * SW).toFixed(2)}" stroke-opacity="0.55" stroke-linecap="round"/>`;
  if (o.inner) s += o.inner;                                                     // seams and arcs drawn under the outline (arcOf trims them to the limb)
  if (o.outline !== false && paths.outline) s += `<path d="${paths.outline}" fill="none" stroke="${T.stroke}" stroke-width="${w.toFixed(2)}" stroke-linejoin="round" stroke-linecap="round"/>`;
  count(1, op);
  return `<g${opAttr(op)}>${s}</g>`;
}
/** several bodies (bandsOf) at once */
export const anatSolids = (list: SolidPaths[], role: Role | string = 'structure', state: State | string = 'normal', o: Opt = {}) => list.map(p => anatSolid(p, role, state, o)).join('');
/** a seam or band line on a turned body, to pass as `inner` so it sits under the outline */
export const anatSeam = (F: any, s: number, r: number, P: Projection, role: Role | string = 'structure', o: { slope?: number; inward?: boolean; tone?: 'hi' | 'mid' | 'lo' | 'faint' } = {}) =>
  anatLine(LATHE.arcOf(F, s, r, P, { slope: o.slope ?? 0, inward: !!o.inward }), role, o.tone || 'faint');
/** one chunk of a pipe or cable: body one tone under the lit side (the skill's shade-2), shine in face, shade in the darkest side, rings and edges in stroke */
export function anatTube(piece: TubePiece, role: Role | string = 'structure', state: State | string = 'normal', o: Opt = {}): string {
  const op = o.op ?? 1; if (op <= .003 || !piece) return '';
  const T = anatTones(role, state, o.tok), w = (o.w ?? 1.7) * SW;
  let s = `<path d="${piece.body}" fill="${T.sides[2]}"/>`;
  if (piece.wide) s += `<path d="${piece.shine}" fill="${T.top}"/><path d="${piece.shade}" fill="${T.sides[0]}"/>`;
  for (const r of piece.rings || []) if (r.alpha > .02) s += `<path d="${r.d}" fill="none" stroke="${T.stroke}" stroke-width="${(0.9 * SW).toFixed(2)}" stroke-opacity="${(0.6 * clamp(r.alpha)).toFixed(2)}"/>`;
  s += `<path d="${piece.edges}" fill="none" stroke="${T.stroke}" stroke-width="${w.toFixed(2)}" stroke-linejoin="round" stroke-linecap="round"/>`;
  count(1, op);
  return `<g${opAttr(op)}>${s}</g>`;
}
/** a whole route, chunks sorted far to near by the depth of each chunk's midpoint (use when nothing else of the world
 *  passes between its chunks; else draw the chunks as parts of their own, keyed by anatDepth(piece.mid)) */
export const anatTubes = (pieces: TubePiece[], role: Role | string = 'structure', state: State | string = 'normal', o: Opt = {}) =>
  pieces.slice().sort((a, b) => depth(a.mid) - depth(b.mid)).map(p => anatTube(p, role, state, o)).join('');
/** a line (seam, tick, groove, rib) in a role; tone hi = stroke, mid/lo/faint = stroke at falling opacity */
export function anatLine(d: string, role: Role | string = 'structure', tone: 'hi' | 'mid' | 'lo' | 'faint' = 'lo', o: { op?: number; w?: number; state?: State | string } = {}): string {
  if (!d) return '';
  const t = ramp(role, o.state || 'normal'), a = { hi: 1, mid: .7, lo: .45, faint: .25 }[tone];
  return `<path d="${d}" fill="none" stroke="${t.stroke}" stroke-width="${((o.w ?? 1.1) * SW).toFixed(2)}" stroke-opacity="${(a * (o.op ?? 1)).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
/** faded ribs or dots from ribsOf/dotsOf with fade: [{d, alpha}] or [[d, alpha]] */
export function anatFaded(list: Array<{ d: string; alpha: number } | [string, number]>, role: Role | string = 'structure', tone: 'hi' | 'mid' | 'lo' | 'faint' = 'lo', o: { op?: number; w?: number } = {}): string {
  return list.map(e => { const [d, a] = Array.isArray(e) ? e : [e.d, e.alpha]; return a > .02 ? anatLine(d, role, tone, { ...o, op: (o.op ?? 1) * Math.min(1, a) }) : ''; }).join('');
}
/** screws, rivets, bolt circles: points in frame px (dotsOf gives [x, y, alpha]), r in px */
export function anatDots(points: Array<[number, number] | [number, number, number]>, role: Role | string = 'structure', o: { r?: number; op?: number } = {}): string {
  const t = ramp(role), r = o.r ?? 2.2;
  const s = points.map(p => { const a = (p[2] ?? 1) * (o.op ?? 1); return a > .02 ? `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r}" fill="${t.stroke}"${a < .99 ? ` fill-opacity="${a.toFixed(2)}"` : ''}/>` : ''; }).join('');
  return s ? `<g>${s}</g>` : '';
}
