/* Isometric geometry. The house generator (assets/isometry/source/isogen.js, loaded unmodified before this bundle)
 * gives the projection P(u,v,w) = ((u-v)cos30, (u+v)/2 - w), the shape constructors and emit(). This file binds those
 * globals and adds the spike primitives P1-P9 (design/spike/spike.ts) and the explainer primitives N1-N4 that both
 * prototypes grew (oriented boxes, frustums, ghosts, lofted blades). Every point is authored in world (u, v, w);
 * nothing is ever rotated in screen space. Depth for painter's order is u + v + w (the eye looks along -(1,1,1)).
 * Every constructor here stamps its shapes with `_w`, the world box [min, max] they fill (isogen keeps extra props and
 * emit() never reads them, so nothing reaches the SVG): em() unions them into REG.solids for QA's depth-order and
 * support checks, and stage() adds `_ground: true` so the contact graph knows what everything rests on. A constructor
 * that draws one solid as several faces tags every face after the first `sub` (oneSolid), so QA's parts floor counts
 * the solid once (regParts skips sub faces): a box is one part, not three. */
/* eslint-disable @typescript-eslint/no-explicit-any */
export type V3 = [number, number, number];
export type V2 = [number, number];
export type Shape = any;
export type Tones = { top?: string; left?: string; right?: string };
/** a world axis-aligned box: [min, max] corners */
export type AABB = [V3, V3];
/** a line shape's options: `free` marks an end that may stop in the air (a pointer's tip, a needle's tail, a label
 *  plate's rule lines; each with a one-line reason in the world), `cls` an extra class (`skip` = a rooter the line
 *  check never checks, tagged tb-edge); em() writes them on the emitted <path> for QA's line-end check */
export type LineOpt = { free?: true | 'start' | 'end' | 'both'; cls?: string; dashed?: boolean; [k: string]: any };

const g: any = globalThis as any;
if (typeof g.P !== 'function') throw new Error('isogen.js must load before the explainer bundle');
export const P: (u: number, v: number, w?: number) => V2 = g.P;
export const poly: (pts: number[][], fill?: string, stroke?: string | null, w?: number, o?: any) => Shape = g.poly;
export const line: (pts: number[][], stroke?: string, w?: number, o?: LineOpt) => Shape = g.line;
export const dot: (p: number[], r: number, fill?: string, o?: any) => Shape = g.dot;
export const circ: (p: number[], r: number, fill?: string, stroke?: string, w?: number, o?: any) => Shape = g.circ;
export const ring: (p: number[], r: number, stroke?: string, w?: number, o?: any) => Shape = g.ring;
export const G: (cls: string, ch: Shape[], o?: any) => Shape = g.G;
export const walk: (sh: Shape[], fn: (s: any) => void) => void = g.walk;
export const isoEmit: (shapes: Shape[], p: Record<string, string>, animated: boolean, S: number) => string = g.emit;
/** the world box of points */
export function aabbOf(pts: V3[]): AABB {
  const lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity];
  for (const q of pts) for (let i = 0; i < 3; i++) { if (q[i] < lo[i]) lo[i] = q[i]; if (q[i] > hi[i]) hi[i] = q[i]; }
  return [lo, hi];
}
/** the world box of a box u0..u0+du, v0..v0+dv, w0..w0+dw (negative sizes allowed) */
const boxW = (u0: number, v0: number, w0: number, du: number, dv: number, dw: number): AABB => aabbOf([[u0, v0, w0], [u0 + du, v0 + dv, w0 + dw]]);
/** stamp the world box on shapes (every leaf, groups walked); returns the same shapes */
export function stampW<T extends Shape | Shape[]>(sh: T, box: AABB): T { walk(Array.isArray(sh) ? sh : [sh], (o: any) => { o._w = box; }); return sh; }
/** the faces of one solid: every leaf after the first is tagged `sub`, so the parts floor counts the solid once
 *  (a box's right and top faces, a cylinder's cap, a plate's back, an extrusion's cap); returns the same shapes */
export function oneSolid<T extends Shape[]>(sh: T, from = 1): T { sh.forEach((o: any, i: number) => { if (i >= from && o && o.t !== 'g') o.sub = true; }); return sh; }
export const cyl = (u: number, v: number, w0: number, r: number, h: number, o?: any): Shape => stampW(g.cyl(u, v, w0, r, h, o), boxW(u - r, v - r, w0, 2 * r, 2 * r, h));
export const box = (u0: number, v0: number, w0: number, du: number, dv: number, dw: number, o?: any): Shape[] => stampW(oneSolid(g.box(u0, v0, w0, du, dv, dw, o)), boxW(u0, v0, w0, du, dv, dw));
export const boxT = (u0: number, v0: number, w0: number, du: number, dv: number, dw: number, tf: any, o?: any): Shape[] => {
  const c: V3[] = []; for (const u of [u0, u0 + du]) for (const v of [v0, v0 + dv]) for (const w of [w0, w0 + dw]) c.push(tf ? tf(u, v, w) : [u, v, w]);
  return stampW(oneSolid(g.boxT(u0, v0, w0, du, dv, dw, tf, o)), aabbOf(c));
};
export const clipBox = (u0: number, v0: number, w0: number, du: number, dv: number, dw: number, axis: 'u' | 'v' | 'w', lo: number, hi: number, o?: any): Shape[] => {
  const sh = g.clipBox(u0, v0, w0, du, dv, dw, axis, lo, hi, o), s: Record<string, [number, number]> = { u: [u0, du], v: [v0, dv], w: [w0, dw] }, r = s[axis];
  const a = Math.max(r[0], lo), b = Math.min(r[0] + r[1], hi);
  if (b - a < .05) { const p = Math.min(Math.max(r[0], lo), hi); s.u = [s.u[0], 0]; s.v = [s.v[0], 0]; s.w = [s.w[0], 0]; s[axis] = [p, 0]; } else s[axis] = [a, b - a];
  return stampW(oneSolid(sh), boxW(s.u[0], s.v[0], s.w[0], s.u[1], s.v[1], s.w[1]));
};
const prW = (pr: number[][], at: (p: number[]) => V3): AABB => aabbOf(pr.map(at));
export const onU = (pr: number[][], u: number, fill?: string, stroke?: string | null, w?: number): Shape => stampW(g.onU(pr, u, fill, stroke, w), prW(pr, p => [u, p[0], p[1]]));
export const onV = (pr: number[][], v: number, fill?: string, stroke?: string | null, w?: number): Shape => stampW(g.onV(pr, v, fill, stroke, w), prW(pr, p => [p[0], v, p[1]]));
export const onW = (pr: number[][], w0: number, fill?: string, stroke?: string | null, w?: number): Shape => stampW(g.onW(pr, w0, fill, stroke, w), prW(pr, p => [p[0], p[1], w0]));
export const plateU = (pr: number[][], u: number, d: number, fill: string): Shape[] => stampW(oneSolid(g.plateU(pr, u, d, fill)), prW(pr.flatMap(p => [[u - d, ...p], [u, ...p]]), p => [p[0], p[1], p[2]]));
export const plateW = (pr: number[][], w0: number, t: number, fill: string): Shape[] => stampW(oneSolid(g.plateW(pr, w0, t, fill)), prW(pr.flatMap(p => [[...p, w0], [...p, w0 + t]]), p => [p[0], p[1], p[2]]));
export const prism = (profile: number[][], w0: number, h: number, o?: any): Shape[] => stampW(oneSolid(g.prism(profile, w0, h, o)), prW(profile.flatMap(p => [[p[0], p[1], w0], [p[0], p[1], w0 + h]]), p => [p[0], p[1], p[2]]));
export const circleP: (r: number, n?: number, cx?: number, cy?: number) => V2[] = g.circleP;
export const rectP: (w: number, h: number, cx?: number, cy?: number) => V2[] = g.rectP;
export const hexP: (r: number) => V2[] = g.hexP;
export const gearP: (r: number, teeth: number, depth: number) => V2[] = g.gearP;
export const arrowP: (len: number, shaft: number, head: number, headLen: number) => V2[] = g.arrowP;
export const rot2: (pr: number[][], deg: number, cx?: number, cy?: number) => V2[] = g.rot2;
export const shift2: (pr: number[][], dx: number, dy: number) => V2[] = g.shift2;
export const thickPath: (pts: number[][], t: number) => V2[] = g.thickPath;

/* ---------- vectors ---------- */
export const VIEW: V3 = [1, 1, 1];          // (1,1,1) projects to a point: it is the eye direction
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len3 = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V3): V3 => { const m = len3(a) || 1; return [a[0] / m, a[1] / m, a[2] / m]; };
export const lerp3 = (a: V3, b: V3, s: number): V3 => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s];
export const proj = (q: V3): V2 => P(q[0], q[1], q[2]);
export const mean = (ps: V3[]): V3 => mul(ps.reduce(add, [0, 0, 0] as V3), 1 / ps.length);
export const depth = (q: V3) => q[0] + q[1] + q[2];
/** the painter's key of a part anchored at q: its depth, plus a bias for a rider that must sort right after its carrier
 *  (depthKey(carrier) + .05; a mounted part uses its mount's key). A bias to fix a wrong overlap stays forbidden: that is
 *  what QA's depth-order check reports; the fix is a split (boxRun) */
export const depthKey = (q: V3, bias = 0) => depth(q) + bias;
/** the centre of a box u0..u0+du, v0..v0+dv, w0..w0+dw: the anchor every part sorts by (never its footprint) */
export const centreOf = (u0: number, v0: number, w0: number, du: number, dv: number, dw: number): V3 => [u0 + du / 2, v0 + dv / 2, w0 + dw / 2];
/** rotate v about unit axis a by ang (rad), Rodrigues */
export function rotAxis(v: V3, a: V3, ang: number): V3 {
  const c = Math.cos(ang), s = Math.sin(ang), k = dot3(a, v);
  return add(add(mul(v, c), mul(cross(a, v), s)), mul(a, k * (1 - c)));
}
export const U: V3 = [1, 0, 0], Vv: V3 = [0, 1, 0], Wz: V3 = [0, 0, 1];

/* ---------- P1 tone quantiser: +w face, +v mid, +u shade ---------- */
export function tone(n: V3, t: Tones = {}) {
  const [u, v, w] = n;
  if (w >= u - 1e-6 && w >= v - 1e-6) return t.top || 'face';
  return v >= u - 1e-6 ? (t.left || 'mid') : (t.right || 'shade');
}
/** the light of the four-tone model (Anatomy's iso-kit extrude, kit/vendor/anatomy/iso-kit.mjs:150-160): in the plan,
 *  90 degrees left of the viewer, so the +v wall is lightest and the +u wall darkest, exactly isogen's left / right */
export const LIGHT: V3 = unit([-1, 1, 0]);
/** the four-tone quantiser for prisms (extrude, boxQ): a top face is `face`; a wall takes one of four even buckets of
 *  its facing to LIGHT, shade (away) · shade1 · shade2 · mid (toward). tone() stays for loft, cylAxis and plate3, which
 *  want two tones (the 2-D light model; the vendored LATHE builders use a 3-D light: never both on one assembly) */
export function tone4(n: V3, t: Tones = {}) {
  const [u, v, w] = n;
  if (w >= u - 1e-6 && w >= v - 1e-6) return t.top || 'face';
  const k = Math.min(3, Math.max(0, Math.floor((dot3(n, LIGHT) + 1) / 2 * 4 + 1e-9)));       // + 1e-9: a wall at exactly 45 degrees lands in bucket 2, not on the boundary
  return [t.right || 'shade', 'shade1', 'shade2', t.left || 'mid'][k];
}
export const ONE = (c: string): Tones => ({ top: c, left: c, right: c });
export function hull(pts: V2[]): V2[] {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: V2[] = [], up: V2[] = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
export function basis(axis: V3): [V3, V3] {
  const a = unit(axis), ref: V3 = Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const e1 = unit(cross(a, ref)), e2 = unit(cross(a, e1));
  return [e1, e2];
}
/* curves are sampled by screen length (about 4 px a segment at the current camera scale: measured at 4x density, 4 px
 * chords leave no device pixel off a true circle where 9 px left a sub-pixel scallop), never fewer than 36, at most 480 */
let LODK = 1;
export const setLOD = (k: number) => { LODK = k; };
export const nFor = (r: number) => Math.max(36, Math.min(480, Math.ceil(2 * Math.PI * Math.abs(r) * LODK / 4)));
export const ringPts = (c: V3, axis: V3, r: number, n?: number): V3[] => {
  n = n || nFor(r); const [e1, e2] = basis(axis);
  return Array.from({ length: n }, (_, i) => { const t = i / n! * Math.PI * 2; return add(c, add(mul(e1, r * Math.cos(t)), mul(e2, r * Math.sin(t)))); });
};
/** ring with an explicit in-plane frame (so marks on it turn with a part); a0..a1 radians */
export const ringFrame = (c: V3, e1: V3, e2: V3, r: number, n = 36, a0 = 0, a1 = Math.PI * 2): V3[] =>
  Array.from({ length: n + 1 }, (_, i) => { const t = a0 + (a1 - a0) * i / n; return add(c, add(mul(e1, r * Math.cos(t)), mul(e2, r * Math.sin(t)))); });

/** P2 cylinder along any axis: side = hull of both end rings, the cap facing the eye on top. The side is `left` (mid)
 *  for EVERY axis, as isogen's cyl tones a vertical one: a tilted or horizontal axis used to quantise its view-facing
 *  normal, which gave `face` (the box-top tone) to rods and shafts and `shade` to an axis within 26 degrees of vertical
 *  leaning away from the light, so a turning blade root flickered mid / shade; o.side still wins */
export function cylAxis(p0: V3, p1: V3, r: number, t: Tones = {}, o: { side?: string; cap?: string; stroke?: string; w?: number } = {}): Shape[] {
  const ax = sub(p1, p0), a = unit(ax);
  const front = dot3(a, VIEW) >= 0 ? p1 : p0, nCap = dot3(a, VIEW) >= 0 ? a : mul(a, -1);
  const r0 = ringPts(p0, ax, r), r1 = ringPts(p1, ax, r);
  return stampW(oneSolid([poly(hull(r0.concat(r1).map(proj)), o.side || t.left || 'mid', o.stroke, o.w),
    poly(ringPts(front, ax, r).map(proj), o.cap || tone(nCap, t), o.stroke, o.w)]), aabbOf(r0.concat(r1)));
}
/** P3 extrusion of a 2-D profile along any direction; visible walls whose normals turn < 40 deg merge into one band */
export function extrude(profile: V2[], origin: V3, e1: V3, e2: V3, dep: V3, t: Tones = {}, o: { cap?: string; band?: string; stroke?: string; w?: number } = {}): Shape[] {
  const Wp = (p: V2) => add(origin, add(mul(e1, p[0]), mul(e2, p[1])));
  const B = profile.map(Wp), F = B.map(q => add(q, dep)), n = B.length, ctr = mean(B);
  const walls = B.map((b, i) => {
    const j = (i + 1) % n; let nn = unit(cross(sub(B[j], b), dep));
    if (dot3(nn, sub(mean([b, B[j]]), ctr)) < 0) nn = mul(nn, -1);
    return { i, j, n: nn, vis: dot3(nn, VIEW) > 1e-4 };
  });
  let start = walls.findIndex(w => !w.vis); if (start < 0) start = 0;
  const runs: typeof walls[] = []; let cur: typeof walls = [];
  for (let k = 1; k <= n; k++) {
    const w = walls[(start + k) % n], prev = cur[cur.length - 1];
    const sharp = prev && dot3(prev.n, w.n) < Math.cos(40 * Math.PI / 180);
    if (!w.vis || sharp) { if (cur.length) runs.push(cur); cur = w.vis ? [w] : []; } else cur.push(w);
  }
  if (cur.length) runs.push(cur);
  const bands = runs.map(r => {
    const back = [B[r[0].i], ...r.map(w => B[w.j])], fr = [F[r[0].i], ...r.map(w => F[w.j])];
    const nm = unit(r.reduce((s, w) => add(s, w.n), [0, 0, 0] as V3));
    return { pts: back.concat(fr.reverse()), fill: o.band || tone4(nm, t), depth: dot3(mean(back.concat(fr)), VIEW) };
  }).sort((a, b) => a.depth - b.depth);
  const dn = unit(dep), capFront = dot3(dn, VIEW) >= 0;
  const cap = (capFront ? F : B).map(proj);
  return stampW(oneSolid([...bands.map(b => poly(b.pts.map(proj), b.fill, o.stroke, o.w)), poly(cap, o.cap || tone(capFront ? dn : mul(dn, -1), t), o.stroke, o.w)]), aabbOf(B.concat(F)));
}
/** P4 lathe about a vertical axis from a [radius, height] profile (pinches on tall thin bodies: use frustum) */
export function lathe(u: number, v: number, w0: number, prof: V2[], fill = 'mid', o: { cap?: string } = {}): Shape[] {
  const S: V2[] = [];
  for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < 12; k++) { const s = k / 12; S.push([prof[i][0] + (prof[i + 1][0] - prof[i][0]) * s, prof[i][1] + (prof[i + 1][1] - prof[i][1]) * s]); }
  S.push(prof[prof.length - 1]);
  const el = S.map(([r, h]) => { const c = P(u, v, w0 + h); return { cx: c[0], cy: c[1], rx: 1.2247 * r, ry: 0.7071 * r }; });
  const y0 = Math.min(...el.map(e => e.cy - e.ry)), y1 = Math.max(...el.map(e => e.cy + e.ry)), N = 90;
  const right: V2[] = [], left: V2[] = [];
  for (let i = 0; i <= N; i++) {
    const y = y0 + (y1 - y0) * i / N; let hw = 0;
    for (const e of el) { const d = (y - e.cy) / (e.ry || 1e-6); if (Math.abs(d) <= 1) hw = Math.max(hw, e.rx * Math.sqrt(1 - d * d)); }
    right.push([el[0].cx + hw, y]); left.unshift([el[0].cx - hw, y]);
  }
  const out = [poly(right.concat(left), fill)];
  const top = prof[prof.length - 1];
  if (o.cap && top[0] > 0.5) out.push(poly(ringPts([u, v, w0 + top[1]], [0, 0, 1], top[0]).map(proj), o.cap));
  const rm = Math.max(...prof.map(p => p[0])), hs = prof.map(p => p[1]);
  return stampW(oneSolid(out), boxW(u - rm, v - rm, w0 + Math.min(...hs), 2 * rm, 2 * rm, Math.max(...hs) - Math.min(...hs)));
}
/** P5 outlined union ("blob"): only the outer silhouette keeps an outline (clouds, foliage) */
export function union(parts: { c?: V3; r?: number; pts?: V2[]; _w?: AABB }[], fill: string): Shape[] {
  const a: Shape[] = [], b: Shape[] = [], W: V3[] = [];
  for (const p of parts) {
    if (p.c) { a.push(circ(proj(p.c), 1.2247 * p.r!, fill, 'stroke', 3.4)); b.push(dot(proj(p.c), 1.2247 * p.r!, fill)); W.push(sub(p.c, [p.r!, p.r!, p.r!]), add(p.c, [p.r!, p.r!, p.r!])); }
    else { a.push(poly(p.pts!, fill, 'stroke', 3.4)); b.push(poly(p.pts!, fill, null)); if (p._w) W.push(...p._w); }
  }
  const out = [G('u', a.concat(oneSolid(b, 0)))];                                   // one part per puff: the fill copies are sub
  return W.length ? stampW(out, aabbOf(W)) : out;
}
export const sphere = (c: V3, r: number, fill = 'mid') => stampW(circ(proj(c), 1.2247 * r, fill, 'stroke', 1.7), boxW(c[0] - r, c[1] - r, c[2] - r, 2 * r, 2 * r, 2 * r));
/** P8 convex smooth solid: any convex body projects to the hull of its sampled surface points */
export function ellipsoidPts(c: V3, a: V3, b: V3, h: V3, clip?: (q: V3) => boolean, n = 24): V3[] {
  const pts: V3[] = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j < n; j++) {
    const th = Math.PI * i / n, ph = 2 * Math.PI * j / n;
    const q = add(c, add(add(mul(a, Math.sin(th) * Math.cos(ph)), mul(b, Math.sin(th) * Math.sin(ph))), mul(h, Math.cos(th))));
    if (!clip || clip(q)) pts.push(q);
  }
  return pts;
}
export const convex = (pts3: V3[], fill: string, stroke?: string, w?: number) => stampW(poly(hull(pts3.map(proj)), fill, stroke, w), aabbOf(pts3));
/** flat cut of an ellipsoid at w = wc (its section ellipse), for half-solids */
export function sectionW(c: V3, a: V3, b: V3, h: V3, wc: number, n = 48): V3[] {
  const k = (wc - c[2]) / (h[2] || 1e-6), s = Math.sqrt(Math.max(0, 1 - k * k));
  return Array.from({ length: n }, (_, j) => { const ph = 2 * Math.PI * j / n; return add(add(c, mul(h, k)), add(mul(a, s * Math.cos(ph)), mul(b, s * Math.sin(ph)))); });
}
/** a sphere clipped to w >= wmin: flat-bottomed puffs (clouds, foliage, mounds), for union() */
export const puff = (c: V3, r: number, wmin: number) => ({ pts: hull(ellipsoidPts(c, [r, 0, 0], [0, r, 0], [0, 0, r], q => q[2] >= wmin, 20)
  .concat(sectionW(c, [r, 0, 0], [0, r, 0], [0, 0, r], Math.max(wmin, c[2] - r + 0.01))).map(proj)), _w: boxW(c[0] - r, c[1] - r, Math.max(wmin, c[2] - r), 2 * r, 2 * r, c[2] + r - Math.max(wmin, c[2] - r)) });
/** P9 visible half of a ring around an axis (bands, seams, the front arcs of the wrap rule) */
export function visibleArc(c: V3, axis: V3, r: number, n?: number): V2[] {
  n = n || Math.max(48, nFor(r));
  const [e1, e2] = basis(axis), out: V2[] = [];
  const ts = Array.from({ length: n + 1 }, (_, i) => i / n! * Math.PI * 2);
  const vis = (t: number) => dot3(add(mul(e1, Math.cos(t)), mul(e2, Math.sin(t))), VIEW) > 0.05;
  let s0 = ts.findIndex(t => !vis(t)); if (s0 < 0) s0 = 0;
  for (let k = 0; k <= n; k++) { const t = ts[(s0 + k) % n]; if (vis(t)) out.push(proj(add(c, add(mul(e1, r * Math.cos(t)), mul(e2, r * Math.sin(t)))))); }
  return out;
}
export const ellipseW = (c: V3, r: number) => ringPts(c, [0, 0, 1], r).map(proj);
/** P6 outlined tube along a 3-D polyline; the width is fixed on screen. Its two lines root each other's ends, so they
 *  are tagged `skip` (tb-edge): the line-end check never judges them; a tube's ends are proved by the registry instead */
export function tube(pts: V3[], width: number, fill = 'mid', outline = 1.4): Shape[] {
  const s = pts.map(proj); return stampW([line(s, 'stroke', width + 2 * outline, { cls: 'skip' }), line(s, fill, width, { cls: 'skip' })], aabbOf(pts));
}
/** P7 thin plate in any plane: back copy offset along the hidden side in `back`, front in `fill` */
export function plate3(profile: V2[], origin: V3, e1: V3, e2: V3, t: number, fill: string, back = 'shade'): Shape[] {
  let n = unit(cross(e1, e2)); if (dot3(n, VIEW) < 0) n = mul(n, -1);
  const Wp = (p: V2, off: number) => add(add(origin, mul(n, off)), add(mul(e1, p[0]), mul(e2, p[1])));
  const B = profile.map(p => Wp(p, -t)), F = profile.map(p => Wp(p, 0));
  return stampW(oneSolid([poly(B.map(proj), back), poly(F.map(proj), fill)]), aabbOf(B.concat(F)));
}
/** flat mark on any plane (generalised onU/onV/onW) */
export function onPlane(profile: V2[], origin: V3, e1: V3, e2: V3, fill: string, stroke: string | null = null, w?: number) {
  const W = profile.map(p => add(origin, add(mul(e1, p[0]), mul(e2, p[1]))));
  return stampW(poly(W.map(proj), fill, stroke, w), aabbOf(W));
}
export function lineOn(pts: V2[], origin: V3, e1: V3, e2: V3, stroke: string, w: number, o?: LineOpt) {
  const W = pts.map(p => add(origin, add(mul(e1, p[0]), mul(e2, p[1]))));
  return stampW(line(W.map(proj), stroke, w, o), aabbOf(W));
}
/* 2-D profiles */
export const leafP = (L: number, Wd: number, n = 16): V2[] => {
  const a: V2[] = [], b: V2[] = [];
  for (let i = 0; i <= n; i++) { const s = i / n, hw = Wd * Math.pow(Math.sin(Math.PI * s), 0.85) * (1 - 0.3 * s); a.push([L * s, hw]); b.unshift([L * s, -hw]); }
  return a.concat(b.slice(1, -1));
};
export const stadiumP = (L: number, R: number, n = 14): V2[] => {
  const p: V2[] = [];
  for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + Math.PI * i / n; p.push([L / 2 + R * Math.cos(t), R * Math.sin(t)]); }
  for (let i = 0; i <= n; i++) { const t = Math.PI / 2 + Math.PI * i / n; p.push([-L / 2 + R * Math.cos(t), R * Math.sin(t)]); }
  return p;
};
export const archP = (Wd: number, H: number, R: number, n = 12): V2[] => {
  const p: V2[] = [[-Wd / 2, 0], [Wd / 2, 0]];
  for (let i = 0; i <= n; i++) { const t = Math.PI / 2 * i / n; p.push([Wd / 2 - R + R * Math.cos(t), H - R + R * Math.sin(t)]); }
  for (let i = 0; i <= n; i++) { const t = Math.PI / 2 + Math.PI / 2 * i / n; p.push([-Wd / 2 + R + R * Math.cos(t), H - R + R * Math.sin(t)]); }
  return p;
};

/* ---------- explainer primitives ---------- */
/** N1 oriented box: origin + edge vectors a, b, c. Only faces turned to the eye, toned by P1; ov overrides by key (+a,-a,+b,-b,+c,-c) */
export function boxQ(o: V3, a: V3, b: V3, c: V3, ov: Record<string, string> = {}, sty: { stroke?: string; w?: number } = {}): Shape[] {
  const q = (x: number, y: number, z: number) => add(o, add(add(mul(a, x), mul(b, y)), mul(c, z)));
  const faces: [string, V3[], V3][] = [
    ['+a', [q(1, 0, 0), q(1, 1, 0), q(1, 1, 1), q(1, 0, 1)], a], ['-a', [q(0, 0, 0), q(0, 1, 0), q(0, 1, 1), q(0, 0, 1)], mul(a, -1)],
    ['+b', [q(0, 1, 0), q(1, 1, 0), q(1, 1, 1), q(0, 1, 1)], b], ['-b', [q(0, 0, 0), q(1, 0, 0), q(1, 0, 1), q(0, 0, 1)], mul(b, -1)],
    ['+c', [q(0, 0, 1), q(1, 0, 1), q(1, 1, 1), q(0, 1, 1)], c], ['-c', [q(0, 0, 0), q(1, 0, 0), q(1, 1, 0), q(0, 1, 0)], mul(c, -1)]];
  const W: V3[] = []; for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) W.push(q(x, y, z));
  return stampW(oneSolid(faces.filter(f => dot3(unit(f[2]), VIEW) > 1e-3).map(f => poly(f[1].map(proj), ov[f[0]] || tone4(unit(f[2])), sty.stroke, sty.w))), aabbOf(W));
}
/** a box cut along its long horizontal axis into n parts with their own centres (a rail, a trench, a guard: a part
 *  longer than what sits on or passes it is cut into pieces no longer than those parts, so each sorts by its own
 *  centre and nothing behind a piece paints over it; cut at the uprights so the seams sit under them) */
export function boxRun(u0: number, v0: number, w0: number, du: number, dv: number, dw: number, n: number, o?: any): { q: V3; shapes: Shape[] }[] {
  const along = Math.abs(du) >= Math.abs(dv) ? 'u' : 'v', N = Math.max(1, Math.round(n)), out: { q: V3; shapes: Shape[] }[] = [];
  for (let i = 0; i < N; i++) {
    const a = i / N, b = (i + 1) / N;
    const p = along === 'u' ? { u0: u0 + du * a, v0, du: du * (b - a), dv } : { u0, v0: v0 + dv * a, du, dv: dv * (b - a) };
    out.push({ q: centreOf(p.u0, p.v0, w0, p.du, p.dv, dw), shapes: box(p.u0, p.v0, w0, p.du, p.dv, dw, o) });
  }
  return out;
}
/** N2 frustum / stepped tower: convex hull of horizontal rings [[h, r], ...] plus the top cap */
export function frustum(c: V3, rings: V2[], fill = 'mid', cap = 'face'): Shape[] {
  const pts: V3[] = []; rings.forEach(([h, r]) => pts.push(...ringPts([c[0], c[1], c[2] + h], [0, 0, 1], r)));
  const top = rings[rings.length - 1];
  return stampW(oneSolid([convex(pts, fill), poly(ringPts([c[0], c[1], c[2] + top[0]], [0, 0, 1], top[1]).map(proj), cap)]), aabbOf(pts));
}
/** N3 ghost state: fill none, dashed outline in `body` (the body tone farthest from the page in both modes). A shell
 *  that has been removed and is kept as memory (a lid lifted off, a wall taken away): never the hidden edges of a part
 *  that is there, and never an occluder to see through (that is the wireframe anti-pattern). */
export function ghost(shapes: Shape[], stroke = 'body'): Shape[] {
  walk(shapes, (o: any) => {
    if (o.t === 'poly') { o.fill = 'none'; o.stroke = stroke; o.dashed = true; o.w = 1.4; }
    else if (o.t === 'line') { o.stroke = stroke; o.dashed = true; o.w = 1.4; }
    else if (o.t === 'circ') { o.fill = 'none'; o.stroke = stroke; }
    else if (o.t === 'cyl') { o.side = 'none'; o.face = 'none'; }
  });
  return shapes;
}
/** glass state: fill none, solid outline in `body` (something genuinely transparent) */
export function glass(shapes: Shape[], stroke = 'body'): Shape[] { walk(shapes, (o: any) => { if (o.t === 'poly') { o.fill = 'none'; o.stroke = stroke; } }); return shapes; }
/** N4 lofted, twisted thin plate (blades, vanes, wings). stations: {c axis point, le unit dir to the leading edge, chord, off LE ahead of axis} */
export function loft(st: { c: V3; le: V3; chord: number; off: number }[], thick: number, o: { fill?: string; back?: string } = {}): Shape[] {
  const LE = st.map(s => add(s.c, mul(s.le, s.off))), TE = st.map(s => add(s.c, mul(s.le, s.off - s.chord)));
  const N = st.length, strips: { i: number; n: V3; sgn: number; tone: string }[] = [];
  for (let i = 0; i < N - 1; i++) {
    const span = sub(add(LE[i + 1], TE[i + 1]), add(LE[i], TE[i])), ch = sub(add(TE[i], TE[i + 1]), add(LE[i], LE[i + 1]));
    let n = unit(cross(span, ch)); const sgn = dot3(n, VIEW) >= 0 ? 1 : -1; n = mul(n, sgn);
    strips.push({ i, n, sgn, tone: o.fill || tone(n) });
  }
  const bands: { a: number; j: number; sgn: number; tone: string; ns: V3[] }[] = []; let cur: any = null;
  strips.forEach(s => { if (cur && cur.sgn === s.sgn && cur.tone === s.tone) { cur.j = s.i + 1; cur.ns.push(s.n); } else { cur = { a: s.i, j: s.i + 1, sgn: s.sgn, tone: s.tone, ns: [s.n] }; bands.push(cur); } });
  const out: { d: number; back: Shape; front: Shape }[] = [];
  bands.forEach(b => {
    const nv = unit(b.ns.reduce(add, [0, 0, 0] as V3)), ptsF: V3[] = [];
    for (let i = b.a; i <= b.j; i++) ptsF.push(LE[i]);
    for (let i = b.j; i >= b.a; i--) ptsF.push(TE[i]);
    const ptsB = ptsF.map(q => add(q, mul(nv, -thick)));
    out.push({ d: dot3(mean(ptsF), VIEW), back: poly(ptsB.map(proj), o.back || 'shade'), front: poly(ptsF.map(proj), b.tone) });
  });
  out.sort((x, y) => x.d - y.d);
  const W = LE.concat(TE), th = Math.abs(thick);
  return stampW(oneSolid(out.flatMap(x => [x.back, x.front])), aabbOf(W.flatMap(q => [sub(q, [th, th, th]), add(q, [th, th, th])])));
}
/** the stage tile: a terrain slab S x S x T whose two visible sides are section faces, with up to 3 strata lines; its
 *  shapes carry `_ground: true` (what everything rests on, for QA's support listing) */
export function stage(u0: number, v0: number, u1: number, v1: number, T: number, strata: number[] = [.35, .7]): Shape[] {
  const s = box(u0, v0, -T, u1 - u0, v1 - v0, T, { top: 'mid' });
  strata.slice(0, 3).forEach(f => s.push(line([P(u1, v0, -T * f), P(u1, v1, -T * f), P(u0, v1, -T * f)], 'stroke', 1.1)));
  walk(s, (o: any) => { o._ground = true; });
  return stampW(s, boxW(u0, v0, -T, u1 - u0, v1 - v0, T));
}
/** a cumulative-length point along a world polyline (s in 0..1) */
export function along(pts: V3[], s: number): V3 {
  const segs = pts.slice(1).map((p, i) => len3(sub(p, pts[i]))), tot = segs.reduce((a, b) => a + b, 0);
  let d = Math.max(0, Math.min(1, s)) * tot;
  for (let i = 0; i < segs.length; i++) { if (d <= segs[i] || i === segs.length - 1) return lerp3(pts[i], pts[i + 1], segs[i] ? Math.max(0, Math.min(1, d / segs[i])) : 0); d -= segs[i]; }
  return pts[pts.length - 1];
}
