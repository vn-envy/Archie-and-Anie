/* The world of "How a car can hang upside down", geometry only: no timing and no words (those live in copy.ts and
 * world.ts). One coordinate system, 1 unit = 1 m: u lower-right on screen, v lower-left, w up (the eye looks from
 * +u +v +w). Everything is our own design, drawn from the written descriptions only (brief section 6):
 *   - the night test-site slab (ground role) with a plain pad;
 *   - the hook wall (structure role): a J profile in the (u, w) plane, 4 m wide along v. A 10 m arc rises from the
 *     ground to vertical, then a 7 m arc curls over into an overhanging lip (17 m tall, no height on screen). The
 *     overhang is drawn CUT AWAY over its near 3.2 m (ghost outline kept), so the car under it can be seen;
 *   - the hero: a generic two-door roadster (4.3 x 2.0 x 1.15 m, our choice), no badges, no brand cues, an empty seat;
 *     floor plate, skirts to an exaggerated gap, four rear fans, two carbon-wrapped gas tanks (as reported: a squat one
 *     behind the seats and a larger one in place of the passenger seat), cold-gas nozzles;
 *   - a row of five plain boxes (the hop), a generic inverted wing on a stand (the wings beat).
 * The car's pose is a frame {p, f, l, up}; on the wall it is computed from the two wheel contacts on the track. */
import * as K from '../../kit/src';
import type { V3, Shape } from '../../kit/src';
const { P, poly, line, add, sub, mul, unit, cross, dot3, proj, tone, rotAxis, VIEW, lerp } = K;
export const D2R = Math.PI / 180;

/* ================= the hook wall ================= */
export const WALL = {
  r1: 10, c1: [0, 10] as [number, number],          // the rise: ground to vertical (the 10 m loop of the loop beat)
  r2: 7, c2: [-3, 10] as [number, number],          // the curl: vertical to the lip
  lip: 210 * D2R, half: 2, t: .45,
  cut: 100 * D2R, vc: -1.2,                         // the overhang is cut away above 100 deg for v > vc
};
export const S_V = WALL.r1 * Math.PI / 2;                         // arc length to the vertical
export const S_CEIL = S_V + WALL.r2 * Math.PI / 2;                // to the top (fully inverted)
export const S_LIP = S_V + WALL.r2 * (WALL.lip - Math.PI / 2);    // to the lip
export type Prof = { u: number; w: number; tu: number; tw: number; nu: number; nw: number; th: number };
/** the inner (driving) surface at angle th, pushed d outward into the shell */
export function arcPt(th: number, d = 0): [number, number] {
  const lo = th <= Math.PI / 2, c = lo ? WALL.c1 : WALL.c2, r = (lo ? WALL.r1 : WALL.r2) + d;
  return [c[0] - r * Math.sin(th), c[1] - r * Math.cos(th)];
}
/** the track at arc length s (s < 0: the flat approach at u = -s; past the lip: straight on along its tangent) */
export function prof(s: number): Prof {
  if (s <= 0) return { u: -s, w: 0, tu: -1, tw: 0, nu: 0, nw: 1, th: 0 };
  if (s <= S_LIP) {
    const th = s <= S_V ? s / WALL.r1 : Math.PI / 2 + (s - S_V) / WALL.r2, [u, w] = arcPt(th);
    return { u, w, tu: -Math.cos(th), tw: Math.sin(th), nu: Math.sin(th), nw: Math.cos(th), th };
  }
  const L = prof(S_LIP), d = s - S_LIP;
  return { ...L, u: L.u + L.tu * d, w: L.w + L.tw * d };
}
export const trackPt = (s: number, v = 0): V3 => { const p = prof(s); return [p.u, v, p.w]; };
/** the s at which the track reaches angle th */
export const sAt = (th: number) => (th <= Math.PI / 2 ? th * WALL.r1 : S_V + (th - Math.PI / 2) * WALL.r2);

const arcRun = (a: number, b: number, d: number, step = 2 * D2R) => {
  const n = Math.max(2, Math.ceil(Math.abs(b - a) / step)), out: [number, number][] = [];
  for (let i = 0; i <= n; i++) out.push(arcPt(a + (b - a) * i / n, d));
  return out;
};
const at3 = (p: [number, number], v: number): V3 => [p[0], v, p[1]];
/** the wall as layers (all of it is behind anything else on the site, so it is drawn first) */
export function wall(o: { lit?: boolean } = {}) {
  const W = WALL, h = W.half, back: Shape[] = [], front: Shape[] = [], ghost: Shape[] = [];
  // the driving surface: visible while its inner normal faces the eye (th < 135 deg); bands by tone
  const bands: [number, number, number, string][] = [[0, 45 * D2R, h, 'face'], [45 * D2R, W.cut, h, 'shade'], [W.cut, 135 * D2R, W.vc, 'shade']];
  bands.forEach(([a, b, v1, tn]) => {
    const r = arcRun(a, b, 0);
    back.push(poly([...r.map(p => proj(at3(p, -h))), ...r.slice().reverse().map(p => proj(at3(p, v1)))], tn, 'stroke', 1.2));
  });
  // lane lines on the driving surface (the car's track), so the curve reads as a road that bends up and over
  [-1.6, 1.6].forEach(v => { if (v < h) back.push(line(arcRun(0, v > W.vc ? W.cut : 135 * D2R, 0).map(p => proj(at3(p, v))), 'stroke', .7)); });
  // the overhang's outer top (normal -n faces the eye beyond 135 deg), the far strip only
  const top = arcRun(135 * D2R, W.lip, W.t);
  back.push(poly([...top.map(p => proj(at3(p, -h))), ...top.slice().reverse().map(p => proj(at3(p, W.vc)))], 'face', 'stroke', 1.2));
  // the lip's end face
  const li = arcPt(W.lip), lo = arcPt(W.lip, W.t);
  back.push(poly([proj(at3(li, -h)), proj(at3(lo, -h)), proj(at3(lo, W.vc)), proj(at3(li, W.vc))], 'shade', 'stroke', 1.2));
  // section faces (the cut): across the shell where the cutaway starts, and along it at v = vc
  const ci = arcPt(W.cut), co = arcPt(W.cut, W.t);
  front.push(poly([proj(at3(ci, W.vc)), proj(at3(co, W.vc)), proj(at3(co, h)), proj(at3(ci, h))], 'face', 'stroke', 1.2));
  const inner = arcRun(W.cut, W.lip, 0), outer = arcRun(W.cut, W.lip, W.t);
  front.push(poly([...inner.map(p => proj(at3(p, W.vc))), ...outer.slice().reverse().map(p => proj(at3(p, W.vc)))], 'mid', 'stroke', 1.2));
  // the +v end: the rise is a solid block (a quarter pipe) with its section face; the curl is a shell band to the cut
  const rise = arcRun(0, Math.PI / 2, 0), curl = arcRun(Math.PI / 2, W.cut, 0), curlO = arcRun(Math.PI / 2, W.cut, W.t);
  const backU = arcPt(Math.PI / 2, W.t)[0];
  const endF = [...rise, ...curl.slice(1), ...curlO.slice().reverse(), [backU, 0] as [number, number]];
  front.push(poly(endF.map(p => proj(at3(p, h))), 'mid', 'stroke', 1.4));
  // strata on the section face (like the stage tile's): two lines following the curve inside the block
  [2.2, 4.6].forEach(d => {
    const pts = arcRun(5 * D2R, Math.PI / 2, d).filter(p => p[1] >= .3 && p[0] >= backU + .2);
    if (pts.length > 1) front.push(line(pts.map(p => proj(at3(p, h))), 'stroke', .8));
  });
  // the cut-away part of the overhang, kept as a ghost outline
  const gi = arcRun(W.cut, W.lip, 0), go = arcRun(W.cut, W.lip, W.t);
  ghost.push(line(gi.map(p => proj(at3(p, h))), 'shade', 1.2), line(go.map(p => proj(at3(p, h))), 'shade', 1.2),
    line([proj(at3(li, h)), proj(at3(lo, h)), proj(at3(lo, W.vc))], 'shade', 1.2), line([proj(at3(li, h)), proj(at3(li, W.vc))], 'shade', 1.2));
  K.ghost(ghost);
  return { back, front, ghost, lit: !!o.lit };
}

/* ================= the site ================= */
export const SITE = { u0: -18, v0: -15, u1: 28, v1: 22, T: 3 };
export const PAD = { u0: -12, v0: -3.4, u1: 25, v1: 3.4 };
export function slab(): Shape[] { return K.stage(SITE.u0, SITE.v0, SITE.u1, SITE.v1, SITE.T, [.4, .75]); }
export function pad(): Shape[] {
  const z = .02, q = PAD;
  const out: Shape[] = [poly([P(q.u0, q.v0, z), P(q.u1, q.v0, z), P(q.u1, q.v1, z), P(q.u0, q.v1, z)], 'face', 'stroke', .9)];
  // the hop lane, a second plain pad beside the approach
  out.push(poly([P(-4, HOP_V - 4.4, z), P(25, HOP_V - 4.4, z), P(25, HOP_V + 4.4, z), P(-4, HOP_V + 4.4, z)], 'face', 'stroke', .9));
  return out;
}

/* ================= the hop row: five plain boxes of varied height (no vehicle silhouettes) ================= */
export const HOP_V = 16;
export const ROW: { u: number; du: number; dv: number; h: number }[] = [
  { u: 16.6, du: 2.0, dv: 4.6, h: 1.35 }, { u: 14.2, du: 2.1, dv: 4.8, h: 1.7 }, { u: 11.5, du: 2.6, dv: 7.0, h: 3.9 },
  { u: 8.7, du: 2.1, dv: 4.7, h: 1.5 }, { u: 6.3, du: 2.0, dv: 4.6, h: 1.8 }];
export const boxShapes = (b: typeof ROW[number]) => K.box(b.u - b.du / 2, HOP_V - b.dv / 2, 0, b.du, b.dv, b.h, { top: 'face' });

/* ================= the wing on a stand (a generic inverted wing; the wings beat) ================= */
export const WING = { c: [15, -9, 2.6] as V3, chord: 2.0, span: 3.4 };
export function wingStand(): Shape[][] {
  const { c, chord, span } = WING, out: Shape[][] = [];
  out.push([...K.box(c[0] - .7, c[1] - .45, 0, 1.4, .9, .12, { top: 'face' })]);
  out.push(K.cylAxis([c[0], c[1], .12], [c[0], c[1], c[2] - .1], .07));
  // an inverted (upside-down) cambered section, leading edge toward +u (into the air flow), extruded along v
  const foil: [number, number][] = [];
  for (let i = 0; i <= 16; i++) { const x = i / 16, yt = .12 * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1015 * x ** 4) / .1, cam = -.06 * Math.sin(Math.PI * x); foil.push([chord / 2 - chord * x, (cam + yt) * chord * .5]); }
  for (let i = 15; i >= 1; i--) { const x = i / 16, yt = .12 * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1015 * x ** 4) / .1, cam = -.06 * Math.sin(Math.PI * x); foil.push([chord / 2 - chord * x, (cam - yt) * chord * .5]); }
  out.push(K.extrude(foil, [c[0], c[1] - span / 2, c[2]], [1, 0, 0], [0, 0, 1], [0, span, 0], {}, { stroke: 'stroke', w: 1.2 }));
  return out;
}

/* ================= the hero car (local frame: x forward, y left, z up; origin on the ground under its middle) ================= */
export const CAR = { L: 4.3, W: 2.0, H: 1.15, wb: 2.64, track: .86, wr: .34, ww: .24, floor: .14, gap: .05 };
export type Pose = { p: V3; f: V3; l: V3; up: V3 };
export const toW = (P0: Pose, q: V3): V3 => add(P0.p, add(add(mul(P0.f, q[0]), mul(P0.l, q[1])), mul(P0.up, q[2])));
export const dirW = (P0: Pose, d: V3): V3 => add(add(mul(P0.f, d[0]), mul(P0.l, d[1])), mul(P0.up, d[2]));
/** a pose from a forward direction and an up hint (made orthogonal) */
export function frame(p: V3, f: V3, upHint: V3): Pose {
  const F = unit(f), Lr = unit(cross(upHint, F)), Up = cross(F, Lr);
  return { p, f: F, l: Lr, up: Up };
}
/** the car on the track: both axles on the surface (chord), so it sits right on the curves */
export function onTrack(s: number): Pose {
  const a = prof(s - CAR.wb / 2), b = prof(s + CAR.wb / 2);
  const A: V3 = [a.u, 0, a.w], B: V3 = [b.u, 0, b.w], f = unit(sub(B, A));
  const nm = unit(add([a.nu, 0, a.nw], [b.nu, 0, b.nw]));
  return frame(mul(add(A, B), .5), f, nm);
}
/** a free pose: heading along -u (the approach direction), pitch ph about the lateral axis, roll ps about the
 *  forward axis (ps = PI: upside down). ph = PI with ps = PI is the car upright heading +u. */
export function freePose(p: V3, ph: number, ps: number, yaw = 0): Pose {
  let f: V3 = [-Math.cos(ph), 0, Math.sin(ph)], up: V3 = [Math.sin(ph), 0, Math.cos(ph)];
  if (yaw) { f = rotAxis(f, [0, 0, 1], yaw); up = rotAxis(up, [0, 0, 1], yaw); }
  up = rotAxis(up, f, ps);
  return frame(p, f, up);
}
export function lerpPose(A: Pose, B: Pose, k: number): Pose {
  if (k <= 0) return A; if (k >= 1) return B;
  const f = unit(K.lerp3(A.f, B.f, k)), up = unit(K.lerp3(A.up, B.up, k));
  return frame(K.lerp3(A.p, B.p, k), dot3(f, f) > .01 ? f : A.f, up);
}

/* a small 3-D convex hull (brute force over point triples; the shapes are tiny) -> faces as index loops */
type Solid = { v: V3[]; faces: number[][]; n: V3[] };
function hull3(pts: V3[]): Solid {
  const faces: number[][] = [], ns: V3[] = [], seen: string[] = [], eps = 1e-6;
  const c = K.mean(pts);
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) for (let k = j + 1; k < pts.length; k++) {
    let n = cross(sub(pts[j], pts[i]), sub(pts[k], pts[i])); const m = K.len3(n); if (m < 1e-9) continue; n = mul(n, 1 / m);
    let d = dot3(n, pts[i]); if (dot3(n, c) > d) { n = mul(n, -1); d = -d; }
    if (pts.some(q => dot3(n, q) > d + eps)) continue;
    const key = n.map(x => x.toFixed(4)).join(',') + ',' + d.toFixed(4); if (seen.includes(key)) continue; seen.push(key);
    const on = pts.map((q, ix) => ix).filter(ix => Math.abs(dot3(n, pts[ix]) - d) < 1e-5);
    const fc = K.mean(on.map(ix => pts[ix])), [e1, e2] = K.basis(n);
    on.sort((x, y) => { const px = sub(pts[x], fc), py = sub(pts[y], fc); return Math.atan2(dot3(px, e2), dot3(px, e1)) - Math.atan2(dot3(py, e2), dot3(py, e1)); });
    faces.push(on); ns.push(n);
  }
  return { v: pts, faces, n: ns };
}
const ring = (z: number, pts: [number, number][]): V3[] => pts.map(([x, y]) => [x, y, z] as V3);
const sym = (half: [number, number][]): [number, number][] => [...half, ...half.slice().reverse().map(([x, y]) => [x, -y] as [number, number])];
/* the lower body: a low wedge with a short raked nose and a squared tail (our own lines) */
const BODY = hull3([
  ...ring(.2, sym([[2.0, .62], [1.75, .97], [-1.95, .99], [-2.12, .8]])),
  ...ring(.42, sym([[2.15, .58], [1.85, .98], [-2.0, 1.0], [-2.15, .82]])),
  ...ring(.66, sym([[1.55, .9], [.6, .97], [-1.9, .97], [-2.1, .78]])),
  ...ring(.5, sym([[2.08, .5]])),
]);
/* the cabin: a rounded canopy set back on the body (two seats under it) */
const CABIN = hull3([
  ...ring(.62, sym([[1.0, .9], [-1.3, .92]])),
  ...ring(.95, sym([[.4, .8], [-1.1, .84]])),
  ...ring(1.18, sym([[-.05, .62], [-.85, .64]])),
]);
export const WHEELS: V3[] = [[1.32, .86, .34], [1.32, -.86, .34], [-1.32, .86, .34], [-1.32, -.86, .34]];
/** four rear fans (MotorTrend reports four, below the rear bumper; the patent P1 names two central and two outboard) */
export const FANS: V3[] = [[-1.62, .72, .14], [-1.62, .24, .14], [-1.62, -.24, .14], [-1.62, -.72, .14]];
export const FAN_R = .2;
/** the two gas tanks the presenters described ("there's two of them in the car. They are a total of 600 liters",
 *  Hagerty), placed as reported: a squat, almost spherical tank behind the seats where the luggage would go (the 200 L
 *  of the thrust version, MotorTrend) and a tank twice as large in place of the passenger seat (400 L: MotorTrend, Top
 *  Gear, Moravy via InsideEVs). +y is the car's left, the driver's side; the passenger seat (-y) is gone. Sizes are
 *  illustrative (the ILLUSTRATION tag): they stay inside the body. */
export const TANKS: { a: V3; b: V3; r: number }[] = [
  { a: [-1.2, -.34, .5], b: [-1.2, .34, .5], r: .24 }, { a: [-.85, -.4, .45], b: [.55, -.4, .45], r: .24 }];
/** the middle of the passenger-seat tank (labels point here) */
export const TANK_SEAT: V3 = [-.15, -.4, .45];
/** nozzles: position, exhaust direction (local). The reported layout (MotorTrend, the Rocket trim; Tesla's stated ten
 *  nozzles): four rear main thrusters, four pointing down behind the wheels (lift), two at the nose pointing sideways
 *  (yaw). Ten, as reported: the roll is the lift jets of one side firing alone (how it could work). Placement is
 *  illustrative. */
export const NOZ = {
  rear: [[-2.16, .3, .5], [-2.16, -.3, .5], [-2.16, .62, .46], [-2.16, -.62, .46]] as V3[],
  down: [[.86, .8, .2], [.86, -.8, .2], [-1.78, .8, .2], [-1.78, -.8, .2]] as V3[],
  side: [[1.95, .58, .44], [1.95, -.58, .44]] as V3[],
};
export const NOZ_DIR = { rear: [-1, 0, 0] as V3, down: [0, 0, -1] as V3, side: (q: V3): V3 => [0, Math.sign(q[1]), 0] };

export type CarO = { ghost?: boolean; floorGhost?: boolean; lit?: Record<string, boolean>; fanA?: number; inside?: boolean; noCabin?: boolean;
  /** which inner parts a ghost body shows (default all) */ show?: { tanks?: boolean; seats?: boolean; fans?: boolean; nozzles?: boolean }; /** camera scale: nozzles draw only close up */ k?: number };
type Layer = { d: number; shapes: Shape[]; role: string; state?: string; ghost?: boolean; kind?: string };
function solidShapes(S: Solid, P0: Pose, o: { ghost?: boolean; glass?: boolean; tones?: K.Tones; windows?: boolean } = {}) {
  const v = S.v.map(q => toW(P0, q)), out: Shape[] = [], win: Shape[] = [];
  S.faces.forEach((f, i) => {
    const n = dirW(P0, S.n[i]); if (dot3(n, VIEW) <= 1e-4) return;
    out.push(poly(f.map(ix => proj(v[ix])), tone(n, o.tones), 'stroke', 1.3));
    // glass: an inset pane on every side face of the cabin (its roof stays solid)
    if (o.windows && Math.abs(S.n[i][2]) < .8) {
      const c = K.mean(f.map(ix => S.v[ix])), zs = f.map(ix => S.v[ix][2]), z0 = Math.min(...zs), z1 = Math.max(...zs);
      const pane = f.map(ix => { const q = S.v[ix], lift = (q[2] - z0) / Math.max(1e-6, z1 - z0); return toW(P0, add(c, mul(sub(q, c), .78 - .08 * (1 - lift))) as V3); });
      win.push(poly(pane.map(proj), 'shade', 'stroke', 1));
    }
  });
  if (o.ghost) K.ghost(out); else if (o.glass) K.glass(out);
  return { shapes: out.concat(o.ghost ? [] : win), d: dot3(K.mean(v), VIEW) };
}
/** a thin plate in the car frame: rectangle [x0, x1] x [a0, a1] in the plane spanned by local axes e1 (x) and e2 */
function plateL(P0: Pose, o3: V3, e1: V3, e2: V3, w: number, h: number, t: number, fill: string) {
  return K.plate3([[0, 0], [w, 0], [w, h], [0, h]], toW(P0, o3), dirW(P0, e1), dirW(P0, e2), t, fill);
}
/** a cold-gas nozzle (a small bell) at local q pointing along local d */
export function nozzleShapes(P0: Pose, q: V3, d: V3, s = 1): Shape[] {
  const a = toW(P0, q), dir = unit(dirW(P0, d)), b = add(a, mul(dir, .16 * s));
  const r0 = K.ringPts(a, dir, .045 * s, 16), r1 = K.ringPts(b, dir, .1 * s, 20);
  const shapes: Shape[] = [K.convex(r0.concat(r1), 'mid', 'stroke', 1.2)];
  if (dot3(dir, VIEW) > 0) shapes.push(poly(r1.map(proj), 'stroke', 'stroke', 1));
  return shapes;
}
/** every layer of the car at a pose, depth-sorted; roles: body structure, fans air, tanks and nozzles power */
export function carLayers(P0: Pose, o: CarO = {}): Layer[] {
  const L: Layer[] = [], lit = o.lit || {};
  const ghost = !!o.ghost, inside = !!o.inside || ghost;
  // wheels
  WHEELS.forEach(w => {
    const c = toW(P0, w), ax = dirW(P0, [0, 1, 0]), hw = CAR.ww / 2;
    const sh = K.cylAxis(add(c, mul(ax, -hw)), add(c, mul(ax, hw)), CAR.wr, {}, { side: 'shade', cap: 'mid', stroke: 'stroke', w: 1.3 });
    const capC = dot3(ax, VIEW) >= 0 ? add(c, mul(ax, hw + .002)) : add(c, mul(ax, -hw - .002));
    sh.push(poly(K.ringPts(capC, ax, CAR.wr * .5, 20).map(proj), 'face', 'stroke', 1.1));
    L.push({ d: dot3(c, VIEW), shapes: sh, role: 'structure', ghost, kind: 'wheel' });
  });
  // the floor plate and the skirts (thin plates hanging to the gap: exaggerated)
  const fl = plateL(P0, [-1.96, -.96, CAR.floor], [1, 0, 0], [0, 1, 0], 3.92, 1.92, .03, o.floorGhost ? 'none' : 'mid');
  if (o.floorGhost) K.ghost(fl);
  L.push({ d: 0, shapes: fl, role: 'structure', state: lit.floor ? 'lit' : 'normal', kind: 'floor' });
  const g = CAR.gap, sk: Shape[] = [];
  [1, -1].forEach(sy => sk.push(...plateL(P0, [-1.9, .985 * sy, g], [1, 0, 0], [0, 0, 1], 3.8, .2 - g, .02, 'mid')));
  [1, -1].forEach(sx => sk.push(...plateL(P0, [1.96 * sx, -.96, g], [0, 1, 0], [0, 0, 1], 1.92, .2 - g, .02, 'mid')));
  L.push({ d: 0, shapes: sk, role: 'structure', state: lit.skirts ? 'lit' : 'normal', kind: 'skirt' });
  // the fans (rebuilt from their angle every frame): discs in the floor, axis along the car's up
  const fa = o.fanA ?? 0, fanSh: Shape[] = [];
  const upD = P0.up, faceUp = dot3(upD, VIEW) > 0;
  FANS.forEach(q => {
    const c0 = toW(P0, q), c1 = toW(P0, [q[0], q[1], .42]);
    fanSh.push(...K.cylAxis(c0, c1, FAN_R, {}, { side: 'shade', cap: 'face', stroke: 'stroke', w: 1.2 }));
    const cc = faceUp ? c1 : c0;
    for (let i = 0; i < 5; i++) {
      const a = fa + i * 2 * Math.PI / 5, e = dirW(P0, [Math.cos(a), Math.sin(a), 0]), e2 = dirW(P0, [Math.cos(a + .5), Math.sin(a + .5), 0]);
      fanSh.push(poly([proj(add(cc, mul(e, .04))), proj(add(cc, mul(e, FAN_R * .92))), proj(add(cc, mul(e2, FAN_R * .85)))], 'stroke', 'stroke', .8));
    }
  });
  const show = { tanks: true, seats: true, fans: true, nozzles: true, ...(o.show || {}) };
  if ((inside && show.fans) || !faceUp) L.push({ d: dot3(toW(P0, [-1.62, 0, .1]), VIEW) + (faceUp ? 0 : .5), shapes: fanSh, role: 'air', state: lit.fans ? 'lit' : 'normal', kind: 'fans' });
  if (inside) {
    // the tanks (carbon-fibre wrapped capsules): power role, wrap bands in the detail token
    if (show.tanks) TANKS.forEach(tk => {
      const a = toW(P0, tk.a), b = toW(P0, tk.b), sh: Shape[] = [...K.cylAxis(a, b, tk.r, {}, { side: 'mid', cap: 'face', stroke: 'stroke', w: 1.2 })];
      const ax = unit(sub(b, a));
      for (let i = 1; i < 6; i++) { const c = K.lerp3(a, b, i / 6); sh.push(line(K.visibleArc(c, ax, tk.r), 'detail', 1.6)); }
      L.push({ d: dot3(K.mean([a, b]), VIEW), shapes: sh, role: 'power', state: lit.tanks ? 'lit' : 'normal', kind: 'inner' });
    });
    // the driver's seat, empty (no one on board); the passenger seat's place holds the larger tank
    const seats: Shape[] = [];
    [.38].forEach(y => {
      seats.push(...K.boxQ(toW(P0, [-.82, y - .22, .3]), dirW(P0, [.5, 0, 0]), dirW(P0, [0, .44, 0]), dirW(P0, [0, 0, .12])));
      seats.push(...K.boxQ(toW(P0, [-.9, y - .22, .3]), dirW(P0, [.13, 0, 0]), dirW(P0, [0, .44, 0]), dirW(P0, [-.08, 0, .62])));
    });
    if (show.seats) L.push({ d: dot3(toW(P0, [-.6, 0, .5]), VIEW), shapes: seats, role: 'structure', kind: 'inner' });
  }
  // nozzles (small at the site scale; they read in close-ups)
  const nz: Shape[] = [], close = (o.k ?? 100) > 55;
  if (close && (o.show?.nozzles || lit.nozzles)) {
    NOZ.rear.forEach(q => nz.push(...nozzleShapes(P0, q, NOZ_DIR.rear, .8)));
    if (lit.nozzles) { NOZ.down.forEach(q => nz.push(...nozzleShapes(P0, q, NOZ_DIR.down, .45))); NOZ.side.forEach(q => nz.push(...nozzleShapes(P0, q, NOZ_DIR.side(q), .45))); }
  }
  if (nz.length) L.push({ d: dot3(toW(P0, [-2.1, 0, .5]), VIEW), shapes: nz, role: 'power', state: lit.nozzles ? 'lit' : 'normal', kind: 'noz' });
  // the body and the cabin (glass, so the empty seats show)
  const body = solidShapes(BODY, P0, { ghost });
  L.push({ d: body.d, shapes: body.shapes, role: 'structure', state: lit.body ? 'lit' : 'normal', kind: 'body' });
  if (!o.noCabin) {
    const cab = solidShapes(CABIN, P0, { ghost, windows: !ghost });
    L.push({ d: cab.d + .05, shapes: cab.shapes, role: 'structure', kind: 'cabin' });
  }
  // painter's order by part, not only by depth: the floor and skirts sit under an upright car and on top of an
  // inverted one (seen from above), and the wheels stick out above an inverted floor
  const up = faceUp, rank: Record<string, number> = up ? { floor: 0, skirt: 1, fans: 2, inner: 3, wheel: 4, body: 4, cabin: 5, noz: 6 }
    : { cabin: 0, body: 1, inner: 2, floor: 3, skirt: 4, fans: 5, noz: 6, wheel: 7 };
  return L.sort((a, b) => (rank[a.kind || 'body'] - rank[b.kind || 'body']) || a.d - b.d);
}
/** the car's screen-relevant points (for framing and for the moving-region box) */
export function carHull(P0: Pose, pad = 0): V3[] {
  const out: V3[] = [];
  for (const x of [-2.2 - pad, 2.2 + pad]) for (const y of [-1.05 - pad, 1.05 + pad]) for (const z of [-pad, 1.2 + pad]) out.push(toW(P0, [x, y, z]));
  return out;
}
export const carC = (P0: Pose): V3 => toW(P0, [0, 0, .55]);
export { lerp };
