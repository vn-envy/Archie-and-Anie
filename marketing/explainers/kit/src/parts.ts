/* Parts: the machine vocabulary the Anatomy skill's craft rules ask for (a label plate, a dial, rails and a carriage,
 * a post with its collar, a clamp block, a thumb screw, a drawer front, a groove, a recess, a face text), composed
 * from the vendored round parts and slabs through kit/src/anatomy.ts. Each takes metres and a Cam and returns a
 * string, coloured from the palette ramp of a role and state, its solids counted toward the parts floor (screws, lines
 * and texts never). A world keeps them as Parts, { q, svg }, and sorts them with everything else by K.depth(q); a
 * composition paints its own pieces far to near. Nothing here registers a text: a face text is part of the object
 * (ruling C6), and a number the viewer must read is a K.qtyItem chip with a leader. */
import * as ISO from '../vendor/anatomy/iso-kit.mjs';
import * as LATHE from '../vendor/anatomy/lathe.mjs';
import { V3, V2, add, sub, mul, unit, cross, dot3, mean, depth, tone, ringPts, VIEW } from './iso';
import { Cam, scr } from './cam';
import { ramp, live, col, Role, State, Level } from './palette';
import { SW, path, pth, uid, opAttr } from './svg';
import { monoText, monoWidth } from './text';
import { mark, moving } from './phen';
import { clamp } from './ease';
import { ANAT_UNIT, anatCm, anatProj, anatSolid, anatDisc, anatCyl, anatSlab, anatLine, anatTicks, anatScrews, anatSeam, anatFaded, anatSteps, anatCount } from './anatomy';

/** a part of a world: its sort point in metres and its drawing for a Cam */
export type Part = { q: V3; svg: (c: Cam) => string };
export const part = (q: V3, svg: (c: Cam) => string): Part => ({ q, svg });
/** a plan on the floor in metres: the min corner, the run along u and v, the corner radius */
export type PlanM = { u: number; v: number; du: number; dv: number; r?: number };
const planCm = (p: PlanM, unit = ANAT_UNIT) => ({ x: p.u * unit, y: p.v * unit, w: p.du * unit, d: p.dv * unit, r: (p.r || 0) * unit });
/** what every composition takes: the group opacity and the outline level (lo for the base, mid for structure) */
type Look = { op?: number; level?: Level };
const U = ANAT_UNIT;

/** a groove inset from a plate's edge on its top at w (metres): the inset outline in faint */
export function groove(plan: PlanM, w: number, inset: number, c: Cam, role: Role | string = 'structure', o: Look = {}): string {
  const P = anatProj(c), p = ISO.insetPlan(planCm(plan), inset * U);
  return anatLine(ISO.planOutline(p, w * U, P, p.r > 0 ? Math.max(2, Math.ceil(anatSteps(p.r, P) / 4)) : 1), role, 'faint', { op: o.op });
}
/** a label plate on a floor or a top at w0: a thin slab, a groove inside its edge, rule lines standing for printed
 *  text (lo, free: they stop on the face by design) and a screw at each end. An upright card is the same recipe
 *  drawn with K.lineOn in the card's plane through em() */
export function labelPlate(u0: number, v0: number, w0: number, W: number, D: number, c: Cam, role: Role | string = 'structure', state: State | string = 'normal', o: Look & { t?: number; lines?: number } = {}): string {
  const t = o.t ?? .012, top = w0 + t, P = anatProj(c), inset = .08 * Math.min(W, D), lines = o.lines ?? 3, runs = [.7, .55, .7, .6, .5];
  let s = anatSlab(u0, v0, w0, W, D, t, c, role, state, { r: inset * .5, bevel: t * .3, op: o.op, level: o.level });
  s += groove({ u: u0, v: v0, du: W, dv: D, r: inset * .5 }, top, inset * .5, c, role, o);
  for (let i = 0; i < lines; i++) {
    const v = v0 + D * (i + 1) / (lines + 1), L = (W - 2 * inset) * runs[i % runs.length];
    s += anatLine(ISO.lineOnTop([(u0 + inset) * U, v * U], [(u0 + inset + L) * U, v * U], top * U, P), role, 'lo', { free: true, op: o.op });
  }
  return s + anatScrews([[u0 + inset * .5, v0 + D / 2, top], [u0 + W - inset * .5, v0 + D / 2, top]], c, role, { op: o.op });
}
/** a dial on any face: a puck on `normal` at `centre`, R across and h thick, a bezel ring, minor and major ticks over
 *  `span` from `from` (radians in LATHE.frameAlong(centre, normal)), a hub screw and a needle at `value` (0..1 of the
 *  span) in the role's live colour at 2.2·SW, registered as a mark on the face (o.on: the colour it is checked
 *  against) and, with turning, as a moving region. Minor ticks drop out under 3 px of pitch; no marks at all while
 *  the face is turned from the camera (dot(normal, VIEW) <= .2). The reading itself stays a K.qtyItem chip */
export function dial(centre: V3, normal: V3, R: number, h: number, c: Cam, role: Role | string = 'structure', state: State | string = 'normal', o: Look & { ticks?: number; every?: number; from?: number; span?: number; value?: number; on?: string; id?: string; turning?: boolean } = {}): string {
  const P = anatProj(c), n = unit(normal), F = LATHE.frameAlong(anatCm(centre), n), Rc = R * U, hc = h * U, op = o.op ?? 1;
  let s = anatSolid(anatDisc(0, hc, Rc, F, P, { bevel: Rc * .06 }), role, state, { op, level: o.level });
  if (dot3(n, unit(VIEW)) <= .2) return s;
  const top = hc + .2, ticks = o.ticks ?? 50, every = o.every ?? 5, from = o.from ?? Math.PI * .75, span = o.span ?? Math.PI * 1.5;
  s += anatLine(LATHE.circleOf(F, top, Rc * .9, P), role, 'lo', { op });
  const spoke = (i: number, r0: number, r1: number) => { const a = from + span * i / ticks; return ISO.pathOf([ISO.iso(LATHE.pointOf(F, top, r0, a), P), ISO.iso(LATHE.pointOf(F, top, r1, a), P)]); };
  let minor = '', major = '';
  for (let i = 0; i <= ticks; i++) (i % every ? (minor += spoke(i, Rc * .78, Rc * .86)) : (major += spoke(i, Rc * .72, Rc * .86)));
  s += anatTicks({ minor: span * Rc * .86 * P.scale / ticks < 3 ? '' : minor, major }, role, { op });
  const a = from + span * clamp(o.value ?? 0), tail = LATHE.pointOf(F, top + .2, Rc * .17, a + Math.PI), tip = LATHE.pointOf(F, top + .2, Rc * .8, a);
  const colr = live(role), id = 'dial:' + (o.id || 'dial');
  s += path([ISO.iso(tail, P), ISO.iso(tip, P)], colr, 2.2 * SW, { op });
  mark(id, colr, op, o.on || col(role, 'face', state), id);
  if (o.turning) moving(id, c, ringPts(centre, n, R * 1.1, 24));
  return s + anatScrews([add(centre, mul(n, h + .002))], c, role, { op });
}
/** two rails along u from u0 to u1, centred on v0 and v1, standing on w0: bevelled slabs with a screw near each end,
 *  and an end stop across both at each end (2.3 h tall, two screws); far to near */
export function rails(u0: number, u1: number, v0: number, v1: number, w0: number, c: Cam, role: Role | string = 'structure', state: State | string = 'normal', o: Look & { d?: number; h?: number; stops?: boolean } = {}): string {
  const d = o.d ?? .1, h = o.h ?? .08, top = w0 + h, [va, vb] = v0 <= v1 ? [v0, v1] : [v1, v0], look = { bevel: .01, r: d * .15, op: o.op, level: o.level };
  const stop = (u: number) => anatSlab(u, va - d, w0, d, vb - va + 2 * d, 2.3 * h, c, role, state, look) + anatScrews([[u + d / 2, va, w0 + 2.3 * h], [u + d / 2, vb, w0 + 2.3 * h]], c, role, { op: o.op });
  let s = o.stops === false ? '' : stop(u0 - d);
  for (const v of [va, vb]) s += anatSlab(u0, v - d / 2, w0, u1 - u0, d, h, c, role, state, look) + anatScrews([[u0 + d, v, top], [u1 - d, v, top]], c, role, { op: o.op });
  return s + (o.stops === false ? '' : stop(u1));
}
/** a carriage on rails: a bevelled slab, a bushing at each corner standing on the slab's top (a step taller, a screw
 *  on each; cut at the mount, never drawn through the slab) and a rivet row along its near edge */
export function carriage(u0: number, v0: number, w0: number, W: number, D: number, h: number, c: Cam, role: Role | string = 'structure', state: State | string = 'normal', o: Look = {}): string {
  const b = Math.min(W, D) * .18, hb = h * 1.4, look = { r: b * .3, op: o.op, level: o.level };
  let s = anatSlab(u0, v0, w0, W, D, h, c, role, state, { ...look, bevel: .02 });
  for (const [u, v] of [[u0, v0], [u0 + W - b, v0], [u0, v0 + D - b], [u0 + W - b, v0 + D - b]]) s += anatSlab(u, v, w0 + h, b, b, hb - h, c, role, state, look) + anatScrews([[u + b / 2, v + b / 2, w0 + hb]], c, role, { op: o.op });
  return s + anatScrews(Array.from({ length: 5 }, (_, i) => [u0 + W - b * .5, v0 + b + (D - 2 * b) * i / 4, w0 + h] as V3), c, role, { r: 1.6, tone: 'mid', op: o.op });
}
/** a post standing on (u, v, w0), h tall and r across: a collar at its foot, the post rising from the collar's top
 *  (cut at the mount, never drawn through it) with two seam rings as inner at thirds of its visible length, and a cap */
export function post(u: number, v: number, w0: number, h: number, r: number, c: Cam, role: Role | string = 'structure', state: State | string = 'normal', o: Look & { collar?: boolean; cap?: boolean } = {}): string {
  const P = anatProj(c), F = LATHE.frameAlong(anatCm([u, v, w0]), [0, 0, 1]), look = { op: o.op, level: o.level }, base = o.collar === false ? 0 : 1.2 * r;
  let s = base ? anatCyl([u, v, w0], [u, v, w0 + base], 1.4 * r, c, role, state, { ...look, bevel: r * .15 }) : '';
  const seam = (f: number) => anatSeam(F, (base + (h - base) * f) * U, r * U, P, role);   // a ring at a fraction of the post above its collar
  s += anatCyl([u, v, w0 + base], [u, v, w0 + h], r, c, role, state, { ...look, inner: seam(1 / 3) + seam(2 / 3) });
  return s + (o.cap === false ? '' : anatCyl([u, v, w0 + h], [u, v, w0 + h + .5 * r], 1.15 * r, c, role, state, { ...look, bevel: r * .15 }));
}
/** a clamp block round a post: a bevelled block, its split line across the top (edge to edge) and two ringed screws */
export function clampBlock(u0: number, v0: number, w0: number, W: number, D: number, h: number, c: Cam, role: Role | string = 'structure', state: State | string = 'normal', o: Look = {}): string {
  const top = w0 + h, P = anatProj(c), m = Math.min(W, D);
  return anatSlab(u0, v0, w0, W, D, h, c, role, state, { bevel: h * .12, r: m * .08, op: o.op, level: o.level })
    + anatLine(ISO.lineOnTop([(u0 + W / 2) * U, v0 * U], [(u0 + W / 2) * U, (v0 + D) * U], top * U, P), role, 'lo', { op: o.op })
    + anatScrews([[u0 + W * .75, v0 + D * .25, top], [u0 + W * .75, v0 + D * .75, top]], c, role, { op: o.op, ring: m * .06 });
}
/** a thumb screw at `at` pointing along `axis`, r across its head: a neck and a knurled head (ribs that fade toward
 *  the limb, left out when the facets would be under 3 px apart); far piece first */
export function thumbScrew(at: V3, axis: V3, r: number, c: Cam, role: Role | string = 'structure', state: State | string = 'normal', o: Look & { neck?: number; knurl?: number } = {}): string {
  const a = unit(axis), neck = o.neck ?? r * 1.2, head = r * 1.3, n = o.knurl ?? 18, P = anatProj(c), look = { op: o.op, level: o.level };
  const p1 = add(at, mul(a, neck)), p2 = add(p1, mul(a, head)), F = LATHE.frameAlong(anatCm(p1), a);
  const ribs = 2 * Math.PI * r * c.k / n >= 3 ? anatFaded(LATHE.ribsOf(F, head * U * .15, head * U * .85, r * U, n, P, { fade: [.1, .55] }) as Array<{ d: string; alpha: number }>, role, 'lo', { op: o.op }) : '';
  const N = anatCyl(at, p1, r * .5, c, role, state, look), H = anatCyl(p1, p2, r, c, role, state, { ...look, bevel: r * .2, inner: ribs });
  return depth(p2) >= depth(at) ? N + H : H + N;
}
/** a drawer front: a vertical plate standing on w0 whose face looks along `normal` ([1, 0, 0] or [0, 1, 0], the faces
 *  that look at the camera), W wide and H tall, with a pull (two posts out of the face and a bar between them) and a
 *  label holder (an inset outline on the face with a rivet at each end) */
export function drawerFront(u0: number, v0: number, w0: number, W: number, H: number, normal: V3, c: Cam, role: Role | string = 'structure', state: State | string = 'normal', o: Look & { t?: number; pull?: boolean; label?: boolean } = {}): string {
  const t = o.t ?? .02, nu = Math.abs(normal[0]) > Math.abs(normal[1]), P = anatProj(c), look = { op: o.op, level: o.level };
  const n: V3 = nu ? [1, 0, 0] : [0, 1, 0], run: V3 = nu ? [0, 1, 0] : [1, 0, 0], face: V3 = [u0 + (nu ? t : 0), v0 + (nu ? 0 : t), w0];
  const at = (x: number, z: number, out = 0): V3 => add(add(face, mul(run, x)), add(mul(n, out), [0, 0, z]));   // on the face: x along its run, z up, out of it
  let s = anatSlab(u0, v0, w0, nu ? t : W, nu ? W : t, H, c, role, state, { ...look, bevel: t * .4, r: t * .3 });
  if (o.pull !== false) {
    const pr = Math.min(W, H) * .035, px = [W * .38, W * .62], pz = H * .58, out = pr * 3;
    for (const x of px) s += anatCyl(at(x, pz), at(x, pz, out), pr, c, role, state, look);
    s += anatCyl(at(px[0], pz, out - pr * .5), at(px[1], pz, out - pr * .5), pr * 1.2, c, role, state, look);
  }
  if (o.label !== false) {
    const lw = W * .36, lh = H * .16, x0 = W * .5 - lw / 2, z0 = H * .22, e = .001;
    s += anatLine(ISO.pathOf([at(x0, z0, e), at(x0 + lw, z0, e), at(x0 + lw, z0 + lh, e), at(x0, z0 + lh, e)].map(q => ISO.iso(anatCm(q), P)), true), role, 'faint', { op: o.op });
    s += anatScrews([at(x0 + lw * .08, z0 + lh / 2, e), at(x0 + lw * .92, z0 + lh / 2, e)], c, role, { r: 1.6, op: o.op });
  }
  return s;
}
/** a recess in a face: `origin` and the in-plane axes e1, e2 (metres) give the face's plane, `outline` its opening as
 *  [x, y] in that plane, sunk by `depth` along the normal away from the eye. The opening clips everything inside it:
 *  the inner walls as quads toned by facing in the role's cavity ramp, the back plate in its shade, o.inner drawn
 *  behind the opening (a sight glass, a gauge face); the outline lo on the face and faint at the back. Counts once */
export function recess(c: Cam, origin: V3, e1: V3, e2: V3, outline: V2[], deep: number, role: Role | string = 'structure', o: Look & { inner?: string } = {}): string {
  let n = unit(cross(e1, e2)); if (dot3(n, VIEW) < 0) n = mul(n, -1);
  const W = (p: V2, back: number): V3 => add(add(origin, mul(n, -back)), add(mul(e1, p[0]), mul(e2, p[1])));
  const face = outline.map(p => W(p, 0)), back = outline.map(p => W(p, deep)), ctr = mean(face), t = ramp(role, 'cavity'), S = (q: V3) => scr(c, q), op = o.op ?? 1;
  let inner = `<path d="${pth(back.map(S), true)}" fill="${t.shade}"/>`;
  face.forEach((a, i) => {
    const j = (i + 1) % face.length, b = face[j];
    let nw = unit(cross(sub(b, a), n)); if (dot3(nw, sub(ctr, mean([a, b]))) < 0) nw = mul(nw, -1);   // the wall's normal, into the recess
    if (dot3(nw, VIEW) > 1e-4) inner += `<path d="${pth([S(a), S(b), S(back[j]), S(back[i])], true)}" fill="${t[tone(nw)]}"/>`;
  });
  inner += (o.inner || '') + anatLine(pth(back.map(S), true), role, 'faint');
  const open = pth(face.map(S), true), id = uid('rc');
  anatCount(1, op);                                                              // the back plate is the counted solid
  return `<g${opAttr(op)}><clipPath id="${id}"><path d="${open}"/></clipPath><g clip-path="url(#${id})">${inner}</g>${anatLine(open, role, 'lo')}</g>`;
}
/* planeMatrix: the idea of the Anatomy skill's examples/arcade-cabinet/build.mjs lines 150-156 (commit 1482e84, MIT,
 * Copyright (c) 2026 Ryan; licence text in kit/vendor/anatomy/LICENSE), re-expressed for our Cam in metres. */
/** an SVG matrix() that puts a group's local (x, y) on the plane through o spanned by e1 and e2 (one local unit =
 *  one e1 or e2, in metres), from the three projected points; any plane of a part, not only axis-aligned faces */
export function planeMatrix(c: Cam, o: V3, e1: V3, e2: V3): string {
  const p0 = scr(c, o), px = scr(c, add(o, e1)), py = scr(c, add(o, e2)), v = (x: number) => x.toFixed(4);
  return `matrix(${v(px[0] - p0[0])} ${v(px[1] - p0[1])} ${v(py[0] - p0[0])} ${v(py[1] - p0[1])} ${p0[0].toFixed(2)} ${p0[1].toFixed(2)})`;
}
/** text the machine displays (a counter's digits, a nameplate, a unit on a dial), part of the object and never a
 *  label: set in the plane of a window w × h (metres) at `origin` (its bottom-left corner), reading along e1 with e2
 *  up, at a cap height about .55 of the window's height, shrunk until the widest string it will ever show (o.fit) fits
 *  the width with a tenth of the height spare at each side, clipped to the window, never registered (ruling C6; a
 *  number the viewer must read is a K.qtyItem chip); nothing while the face is turned from the camera */
export function faceText(c: Cam, origin: V3, e1: V3, e2: V3, w: number, h: number, text: string, fill: string, o: { fit?: string[]; align?: 'start' | 'middle' | 'end'; op?: number; weight?: number } = {}): string {
  const a = unit(e1), b = unit(e2), n = unit(cross(a, b));
  if (!text || Math.abs(dot3(n, unit(VIEW))) <= .2) return '';
  const k = c.k, wp = w * k, hp = h * k, widest = Math.max(...[text, ...(o.fit || [])].map(s => monoWidth(s, 100, 0, o.weight))) / 100;
  const size = Math.max(1, Math.min(.55 * hp / .7, (wp - .2 * hp) / Math.max(widest, 1e-6))), align = o.align || 'start';
  const m = planeMatrix(c, add(origin, mul(b, h)), mul(a, 1 / k), mul(b, -1 / k)), id = uid('ft');   // local units: face px, y down from the top-left corner
  const x = align === 'middle' ? wp / 2 : align === 'end' ? wp - .1 * hp : .1 * hp, y = hp / 2 + .35 * size;
  return `<g transform="${m}"${opAttr(o.op)}><clipPath id="${id}"><rect x="0" y="0" width="${wp.toFixed(2)}" height="${hp.toFixed(2)}"/></clipPath><g clip-path="url(#${id})">${monoText(x, y, text, size, fill, { noReg: true, anchor: align, weight: o.weight })}</g></g>`;
}
