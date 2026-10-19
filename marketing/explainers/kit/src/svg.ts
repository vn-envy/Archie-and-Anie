/* Raw SVG helpers and the house emitter. em() places shapes at the camera, emits them with isogen's emit() in the
 * palette's token map for a role and state, then applies the calibrated stroke multiplier SW = 1.3 (grammar 4), tags
 * every isogen line it emitted with class iso-line (and its `free` mark) for QA's line-end check, and can draw the
 * call's edges Anatomy's way (silhouette strong, creases faint) or its outlines one level down.
 * The frame registry (REG) collects every text box, every declared moving region (and which of them is a beat's
 * action), every leader line and every keep-clear box (a force arrow's head), so qa.mjs can check safe areas, overlaps,
 * contrast, leaders across text, text over marks and labels arriving mid-action on the exact frame that was drawn;
 * with window.__geom set it also keeps every solid's world box and screen hull (REG.solids), every pipe route
 * (REG.routes) and the crowding pairs a world accepts (REG.allow, K.allowCrowding) for the depth-order, support and
 * route checks, and the crop points (REG.crops) the 4x crops centre on. */
import { Shape, isoEmit, walk, V3, V2, AABB, hull } from './iso';
import { Cam, place, scr } from './cam';
import { ramp, rampMix, Role, State, Tokens, Level, levelStroke, page } from './palette';
import { clamp } from './ease';
import { FR } from './frame';

export const SW = 1.3;
export const DASH = `${(5 * SW).toFixed(1)} ${(4 * SW).toFixed(1)}`;      // 6.5 5.2: ghosts, fields, envelopes, rays
export const f1 = (n: number) => (Math.round(n * 10) / 10).toString();
export const pt = (p: number[]) => `${f1(p[0])} ${f1(p[1])}`;
export const pth = (pts: number[][], close = false) => pts.length ? 'M' + pts.map(pt).join('L') + (close ? 'Z' : '') : '';
export const opAttr = (op?: number) => (op !== undefined && op < .999 ? ` opacity="${clamp(op).toFixed(3)}"` : '');

/** em()'s options: op group opacity; tok token overrides; level the outline level (hi = as drawn, mid and lo mixed
 *  toward the face: the base, feet and floor lo, structure mid, the subject hi); edges 'crease' draws the call's edges
 *  Anatomy's way (an edge between two faces of the call is a faint crease, an edge seen once the silhouette, the
 *  faces' own strokes dropped: opt in on one part per call); name wraps the output in <g data-name> (QA's reports and
 *  the line-end check read it); key the part's painter's key, kept with its solid in the registry */
export type EmOpt = { op?: number; tok?: Tokens; level?: Level; edges?: 'crease'; name?: string; key?: number };
/** the signature of an isogen line in emit()'s output (a poly has no stroke-linecap, nor has a cyl's side) */
const LINE_RE = /<path d="[^"]*" fill="none" stroke="[^"]*" stroke-width="[^"]*" stroke-linecap="round"/g;
const escAttr = (s: string) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
/** the data-free value of a `free` mark: '' = both ends may stop in the air, else the one end */
const freeAttr = (free: any) => (free === undefined || free === false ? '' : ` data-free="${free === true || free === 'both' ? '' : free}"`);
/** emit world shapes for a role in a state at a camera. The state may be a number 0..1 (part way from normal to lit,
 *  rampMix: a lit cross-fade). Every isogen line in the output gets class="iso-line" (plus its `cls`, `skip` = tb-edge)
 *  and its `free` mark as data-free, matched to the shapes in emit order; a count mismatch throws. */
export function em(shapes: Shape[], c: Cam, role: Role | string = 'structure', state: State | string | number = 'normal', o: EmOpt = {}): string {
  if (!shapes.length || (o.op !== undefined && o.op <= .003)) return '';
  const op = o.op ?? 1;
  const n = regParts(shapes, op);
  const litK = typeof state === 'number' ? state : (state === 'lit' ? 1 : 0);
  if (litK >= .5) countLit(n, op);
  let p = typeof state === 'number' ? rampMix(role, state) : ramp(role, state);
  if (o.tok) p = { ...p, ...o.tok };
  if (o.level && o.level !== 'hi') p = { ...p, stroke: levelStroke(p, o.level) };
  // the line shapes in isogen's emit order (depth-first, hidden and motionOnly skipped): the k-th <path> matching the
  // line signature is the k-th of them
  const L: any[] = [];
  const visit = (sh: any[]) => sh.forEach(x => { if (!x || x.hidden || x.motionOnly) return; if (x.t === 'g') visit(x.ch); else if (x.t === 'line') L.push(x); });
  visit(shapes);
  const placed = place(shapes, c);
  if (GEOM()) regSolidOf(placed, role, o, litK >= .5, op);
  const edges = o.edges === 'crease' ? creasesOf(placed, p) : '';
  let svg = isoEmit(placed, p, false, 1)
    .replace(/stroke-width="([\d.]+)"/g, (_m: string, w: string) => `stroke-width="${(Number(w) * SW).toFixed(2)}"`)
    .replace(/stroke-dasharray="5 4"/g, `stroke-dasharray="${DASH}"`);
  let k = 0;
  svg = svg.replace(LINE_RE, m => { const x = L[k++]; const cls = x?.cls === 'skip' ? 'iso-line tb-edge' : 'iso-line' + (x?.cls ? ' ' + x.cls : ''); return `<path class="${cls}"${freeAttr(x?.free)}` + m.slice(5); });
  if (k !== L.length) throw new Error(`em: ${k} line marks for ${L.length} line shapes${o.name ? ` in ${o.name}` : ''}`);
  svg += edges;
  if (o.name) svg = `<g data-name="${escAttr(o.name)}">${svg}</g>`;
  return o.op !== undefined && o.op < .999 ? `<g opacity="${o.op.toFixed(3)}">${svg}</g>` : svg;
}
/** the edges of a call's stroked polys, placed: an edge two faces share from opposite sides is a crease (faint,
 *  1.1·SW at .55), an edge seen once, or shared by a cap and the silhouette hull it sits on (both faces on one side
 *  of it), is the silhouette (1.7·SW). The polys' own strokes are dropped; cyl, line and circ shapes are untouched. */
function creasesOf(placed: Shape[], p: Tokens): string {
  type E = { a: number[]; b: number[]; sides: number[] };
  const edges = new Map<string, E>(), key = (q: number[]) => `${q[0]},${q[1]}`;
  walk(placed, (x: any) => {
    if (x.t !== 'poly' || !x.stroke || x.dashed || x.hidden || x.motionOnly || !x.pts || x.pts.length < 3) return;
    const pts: number[][] = x.pts, cx = pts.reduce((s, q) => s + q[0], 0) / pts.length, cy = pts.reduce((s, q) => s + q[1], 0) / pts.length;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], ka = key(a), kb = key(b);
      if (ka === kb) continue;
      const flip = kb < ka, k = flip ? kb + '|' + ka : ka + '|' + kb, A = flip ? b : a, B = flip ? a : b;
      const side = Math.sign((B[0] - A[0]) * (cy - A[1]) - (B[1] - A[1]) * (cx - A[0]));
      const e = edges.get(k); if (e) e.sides.push(side); else edges.set(k, { a: A, b: B, sides: [side] });
    }
    x.stroke = null;
  });
  const crease: E[] = [], sil: E[] = [];
  for (const e of edges.values()) (e.sides.length >= 2 && e.sides.some(s => s !== e.sides[0]) ? crease : sil).push(e);
  const d = (es: E[]) => es.map(e => 'M' + pt(e.a) + 'L' + pt(e.b)).join('');
  let out = '';
  if (crease.length) out += `<path class="iso-line iso-crease" d="${d(crease)}" fill="none" stroke="${p.stroke}" stroke-width="${(1.1 * SW).toFixed(2)}" stroke-opacity="0.55" stroke-linecap="round"/>`;
  if (sil.length) out += `<path class="iso-line iso-edge" d="${d(sil)}" fill="none" stroke="${p.stroke}" stroke-width="${(1.7 * SW).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return out;
}

/** line: the wire is a texture line for QA's line-end check (class iso-line); 'start' | 'end' | 'both' marks the end(s)
 *  that may stop in the air (data-free) */
type PathOpt = { op?: number; dash?: string; off?: number; close?: boolean; fill?: string; fop?: number; cap?: string; join?: string; line?: true | 'start' | 'end' | 'both' };
/** a screen polyline */
export function path(pts: number[][], stroke: string, w: number, o: PathOpt = {}) {
  if (pts.length < 2 || (o.op !== undefined && o.op <= .003)) return '';
  const cls = o.line ? ` class="iso-line"${o.line === true ? '' : freeAttr(o.line)}` : '';
  return `<path${cls} d="${pth(pts, o.close)}" fill="${o.fill || 'none'}"${o.fop !== undefined ? ` fill-opacity="${o.fop.toFixed(3)}"` : ''} stroke="${stroke}" stroke-width="${f1(w)}" stroke-linecap="${o.cap || 'round'}" stroke-linejoin="${o.join || 'round'}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${o.off !== undefined ? ` stroke-dashoffset="${f1(o.off)}"` : ''}${opAttr(o.op)}/>`;
}
export function circle(c: number[], r: number, fill: string, o: { stroke?: string; w?: number; op?: number; dash?: string } = {}) {
  if (o.op !== undefined && o.op <= .003) return '';
  return `<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${f1(r)}" fill="${fill}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${f1(o.w ?? 2)}"` : ''}${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${opAttr(o.op)}/>`;
}
export const plen = (pts: number[][]) => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };
/** the sub-polyline from fraction a to b of its length */
export function subPath(pts: number[][], a: number, b: number): number[][] {
  const L = plen(pts); if (L <= 0 || b <= a) return [];
  const A = a * L, B = b * L, out: number[][] = []; let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1], q = pts[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), s0 = acc, s1 = acc + l;
    if (s1 >= A && s0 <= B) {
      const t0 = clamp((A - s0) / (l || 1)), t1 = clamp((B - s0) / (l || 1));
      const P0 = [p[0] + (q[0] - p[0]) * t0, p[1] + (q[1] - p[1]) * t0], P1 = [p[0] + (q[0] - p[0]) * t1, p[1] + (q[1] - p[1]) * t1];
      if (!out.length) out.push(P0); out.push(P1);
    }
    acc = s1;
  }
  return out;
}
/** point and heading at fraction f of a screen polyline: [x, y, angle] */
export function pointAt(pts: number[][], f: number): [number, number, number] {
  const L = plen(pts), A = clamp(f) * L; let acc = 0;
  for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (acc + l >= A) { const s = (A - acc) / (l || 1); return [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s, Math.atan2(q[1] - p[1], q[0] - p[0])]; } acc += l; }
  const q = pts[pts.length - 1], p = pts[pts.length - 2] || q; return [q[0], q[1], Math.atan2(q[1] - p[1], q[0] - p[0])];
}
/** a filled arrow head at p pointing along ang */
export function headAt(p: number[], ang: number, size: number, fill: string, op = 1) {
  const h = [[p[0] + Math.cos(ang) * size * .55, p[1] + Math.sin(ang) * size * .55], [p[0] + Math.cos(ang + 2.5) * size * .7, p[1] + Math.sin(ang + 2.5) * size * .7], [p[0] + Math.cos(ang - 2.5) * size * .7, p[1] + Math.sin(ang - 2.5) * size * .7]];
  return `<path d="${pth(h, true)}" fill="${fill}" stroke="${fill}" stroke-width="1.5" stroke-linejoin="round"${opAttr(op)}/>`;
}
/** a filled arrow head at p1 coming from p0 */
export function arrowHead(p1: number[], p0: number[], c: string, len = 13, op = 1) {
  const a = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
  const q = [[p1[0], p1[1]], [p1[0] - Math.cos(a - .42) * len, p1[1] - Math.sin(a - .42) * len], [p1[0] - Math.cos(a + .42) * len, p1[1] - Math.sin(a + .42) * len]];
  return `<path d="${pth(q, true)}" fill="${c}" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"${opAttr(op)}/>`;
}
export const arcPts = (cx: number, cy: number, r: number, a0: number, a1: number, n = 64) =>
  Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
export const unit2 = (v: number[]) => { const m = Math.hypot(v[0], v[1]) || 1; return [v[0] / m, v[1] / m]; };
let IDN = 0;
/** unique ids for clip paths within a frame */
export const uid = (p: string) => p + (IDN++).toString(36);
export const resetIds = () => { IDN = 0; };

/* ---------- the halo: a soft shadow under the base and under anything lifted (never in empty air) ---------- */
let HALO = false;
/** whether a halo was drawn this frame: wrap() then emits the blur filters once (a frame without one is unchanged) */
export const haloUsed = () => HALO;
export const resetHalo = () => { HALO = false; };
/** the two blur filters a halo references, emitted once per frame by the runtime's wrap(): #halo for a base
 *  (stdDeviation .0075·W), #halo-lift, tighter, for a lifted part (.0037·W) */
export const haloDefs = () => `<defs><filter id="halo" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="${f1(.0075 * FR.W)}"/></filter><filter id="halo-lift" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="${f1(.0037 * FR.W)}"/></filter></defs>`;
/** a halo under a part: the convex hull of its world points (or of a plan's corners at z and z + h) offset .005·W px
 *  down-screen, in the page's halo colour and strength (palettes.json pages halo / haloOp; a lifted part at half
 *  strength, half offset, the tighter blur). Draw it before the stage or right under the lifted part. A raw string:
 *  never registered, never counted. */
export function halo(c: Cam, pts: V3[] | { plan: V2[]; z: number; h: number }, o: { op?: number; lift?: boolean } = {}): string {
  const W: V3[] = Array.isArray(pts) ? pts : pts.plan.flatMap(([u, v]) => [[u, v, pts.z], [u, v, pts.z + pts.h]] as V3[]);
  const S = hull(W.map(q => scr(c, q)));
  if (S.length < 3) return '';
  const PG = page(), lift = !!o.lift, op = Number(PG.haloOp ?? .3) * (o.op ?? 1) * (lift ? .5 : 1);
  if (!PG.halo || op <= .003) return '';
  HALO = true;
  return `<path d="${pth(S, true)}" fill="${PG.halo}" opacity="${op.toFixed(3)}" filter="url(#${lift ? 'halo-lift' : 'halo'})" transform="translate(0 ${f1((lift ? .0025 : .005) * FR.W)})"/>`;
}

/* ---------- the frame registry, read by qa.mjs through window.render(t)'s return value ----------
 * Every text the kit draws registers its box: a stable id (the same id on every frame it is up, so QA can measure how
 * long it stayed and when it appeared), the text it says, its size, its colour and the colour behind it (the plate it
 * sits on, or the page). A text under an opaque card (REG.vis < .5) is not visible and is not registered. */
export type TextBox = { id: string; kind: string; text: string; x: number; y: number; w: number; h: number; size: number; fg: string; bg: string; op: number };
/** a screen region: `action` marks the region of a beat's ACTION (the subject itself moving: a car driving, hopping,
 *  rolling), as opposed to a running phenomenon (a spinning fan, a beam): QA wants no new label while an action runs */
export type Region = { kind: string; x: number; y: number; w: number; h: number; action?: boolean };
/** a phenomenon mark that carries meaning (a live beam, a footprint ring, current): its colour, the colour it is drawn
 *  on and its opacity; QA wants 3:1 between the two after the opacity (WCAG 1.4.11, non-text contrast) */
export type Mark = { id: string; kind: string; fg: string; bg: string; op: number };
/** a leader line (a caption's or a label's hairline), owned by the text it leads to: QA wants it across no other text */
export type Leader = { id: string; x0: number; y0: number; x1: number; y1: number; part?: 1 };
/** a solid as QA's geometry checks see it (only with window.__geom set): its index in paint order, its name, role,
 *  world box [min, max] (null, and noShape, when nothing stamped one), the hull of its placed points in frame px,
 *  ground (the stage), lit, and the painter's key the world sorted it by */
export type Solid = { i: number; name?: string; role: string; box: AABB | null; hull: number[][]; ground?: true; lit?: true; key?: number; noShape?: true };
/** a pipe route (the vendored tube builder's) for the route checks: its points in the builder's units, its radius, and
 *  the Projection it was built for */
export type Route = { name?: string; points: V3[]; r: number | number[]; P?: any };
/** a crop point: a place the 4x crops should centre a window on besides the text anchors (a pipe end, a disc) */
export type Crop = { kind: string; x: number; y: number };
/** a crowding pair a world accepts: two route names (as regRoute got them: exact, a prefix before . : or #, or a
 *  trailing *) and the one-line reason; QA's crowding check lists the pair as allowed instead of failing it */
export type Allow = [string, string, string];
export const REG = { texts: [] as TextBox[], moving: [] as Region[], marks: [] as Mark[], leaders: [] as Leader[], keep: [] as Region[], subs: [] as Omit<TextBox, 'size' | 'fg' | 'bg' | 'op'>[], suppress: 0, vis: 1, parts: 0, lit: 0, solids: [] as Solid[], routes: [] as Route[], allow: [] as Allow[], crops: [] as Crop[] };
/** the geometry registry is on only when QA asks (window.__geom = true): a render pays nothing for it otherwise */
const GEOM = () => !!(globalThis as any).__geom;
/** count the solids a world draws this frame (every filled isogen shape em() emits at half strength or more, counted
 *  once per solid: a face tagged `sub` by its constructor (iso.ts oneSolid: a box's second and third faces, a
 *  cylinder's cap, a plate's back) is part of the solid before it; lines and rings never count): the Anatomy rule that
 *  a figure is a machine of many small parts, never one slab with a few lines on it. qa.mjs (`parts`) wants at least
 *  PARTS_MIN of them on screen whenever a caption is up. Returns what it counted. */
export function regParts(shapes: Shape[], op = 1) {
  if (REG.suppress || op * REG.vis < .5) return 0;
  let n = 0; walk(shapes, (x: any) => { if (x && x.t && x.t !== 'line' && x.t !== 'ring' && !x.sub && x.fill !== 'none') n++; });
  REG.parts += n;
  return n;
}
/** count n lit solids (em() in a lit state, anatSolid lit): QA prints the lit count beside parts, never failing */
export function countLit(n: number, op = 1) { if (!REG.suppress && op * REG.vis >= .5) REG.lit += n; }
/** register a solid for the geometry checks (em() does it for every call; the adapter's solids and tube chunks call it
 *  with their own box and hull); nothing is kept unless window.__geom is set */
export function regSolid(s: { name?: string; aabb?: AABB | null; key?: number; lit?: boolean; hull?: number[][]; role?: string; ground?: boolean }, op = 1) {
  if (!GEOM() || REG.suppress || op * REG.vis < .5) return;
  REG.solids.push({ i: REG.solids.length, ...(s.name ? { name: s.name } : {}), role: s.role || 'structure', box: s.aabb || null, hull: s.hull || [], ...(s.ground ? { ground: true as const } : {}), ...(s.lit ? { lit: true as const } : {}), ...(s.key !== undefined ? { key: s.key } : {}), ...(s.aabb ? {} : { noShape: true as const }) });
}
/** em()'s registration: the union of the shapes' stamped world boxes, the hull of their placed points */
function regSolidOf(placed: Shape[], role: string, o: EmOpt, lit: boolean, op: number) {
  let box: AABB | null = null, ground = false; const S: number[][] = [];
  walk(placed, (x: any) => {
    if (!x || x.hidden || x.motionOnly) return;
    if (x._w) box = box ? [[Math.min(box[0][0], x._w[0][0]), Math.min(box[0][1], x._w[0][1]), Math.min(box[0][2], x._w[0][2])], [Math.max(box[1][0], x._w[1][0]), Math.max(box[1][1], x._w[1][1]), Math.max(box[1][2], x._w[1][2])]] : [x._w[0].slice(), x._w[1].slice()] as AABB;
    if (x._ground) ground = true;
    if (x.pts) S.push(...x.pts);
    else if (x.t === 'cyl') S.push([x.top[0] - x.rx, x.top[1] - x.ry], [x.top[0] + x.rx, x.top[1] + x.ry], [x.bot[0] - x.rx, x.bot[1] - x.ry], [x.bot[0] + x.rx, x.bot[1] + x.ry]);
    else if (x.t === 'circ' || x.t === 'ring') { const rx = x.rx ?? x.r, ry = x.ry ?? x.r; S.push([x.c[0] - rx, x.c[1] - ry], [x.c[0] + rx, x.c[1] + ry]); }
  });
  regSolid({ name: o.name, aabb: box, key: o.key, lit, hull: S.length >= 3 ? hull(S.map(q => [q[0], q[1]] as V2)) : S, role, ground }, op);
}
/** register a pipe route for QA's route checks (folds, crowding, self-overlaps); kept only with window.__geom set */
export function regRoute(r: Route) { if (GEOM() && !REG.suppress) REG.routes.push(r); }
/** accept the crowding of two named pipe routes (a pair that must run close: a manifold's branches, a cable in its
 *  clamp), each with a one-line reason, which QA prints beside the pair under `crowding` as allowed; call it where the
 *  routes are drawn (every frame, like regRoute). An entry without a reason throws: the reason is the point. Kept
 *  only with window.__geom set, and then mirrored to window.__allow for tools/qa.mjs */
export function allowCrowding(pairs: Allow[]) {
  pairs.forEach((e, i) => { if (!Array.isArray(e) || e.length !== 3 || e.some(x => typeof x !== 'string' || !x.trim())) throw new Error(`allowCrowding: pairs[${i}] must be [routeA, routeB, reason]`); });
  if (GEOM() && !REG.suppress) REG.allow.push(...pairs);
}
/** register a crop point (a pipe end, a disc face): the 4x crops centre up to two extra windows on them */
export function regCrop(kind: string, x: number, y: number) { if (!REG.suppress) REG.crops.push({ kind, x: +x.toFixed(1), y: +y.toFixed(1) }); }
export function regText(b: Omit<TextBox, 'bg'> & { bg?: string }) {
  const op = b.op * REG.vis;
  if (REG.suppress || op < .5) return;
  REG.texts.push({ ...b, id: b.id || `${b.kind}:${b.text}`, bg: b.bg || '', op });
}
/** a part of a registered text (a narrated caption's sentence): not a text of its own for the layout checks, but its
 *  box, so QA can find the moment it appears in the final MP4 */
export function regSub(b: Omit<TextBox, 'size' | 'fg' | 'bg' | 'op'>) { if (!REG.suppress && REG.vis >= .5) REG.subs.push(b); }
/** register a meaning-carrying mark for the non-text contrast check (only marks drawn at op >= .5 count, and none
 *  while a card, the title or the end card veils the world: those fades are transitions, not what the viewer reads) */
export function regMark(m: Mark) {
  const op = m.op;
  if (REG.suppress || REG.vis < .9 || op < .5) return;
  if (REG.marks.some(x => x.id === m.id && x.fg === m.fg && x.bg === m.bg)) return;
  REG.marks.push({ ...m, op: +op.toFixed(2) });
}
/** declare a screen region where something moves this frame (rotor disc, live beam): captions must stay off it */
export function regMoving(kind: string, x0: number, y0: number, x1: number, y1: number, action = false) { if (!REG.suppress) REG.moving.push({ kind, x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.abs(x1 - x0), h: Math.abs(y1 - y0), ...(action ? { action: true } : {}) }); }
/** register a leader line from a to b, owned by the text `id` it leads to (only while it is visible: op >= .5);
 *  `part`: a leader withdrawing from a subject that has left (it no longer starts on what it names) */
export function regLeader(id: string, a: number[], b: number[], op = 1, part = false) {
  if (REG.suppress || op * REG.vis < .5) return;
  REG.leaders.push({ id, x0: a[0], y0: a[1], x1: b[0], y1: b[1], ...(part ? { part: 1 as const } : {}) });
}
/** register a screen box that no text may cover (a force arrow's head, the tip of a meaning-carrying mark) */
export function regKeep(kind: string, x0: number, y0: number, x1: number, y1: number, op = 1) {
  if (REG.suppress || op * REG.vis < .5) return;
  REG.keep.push({ kind, x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) });
}
export function resetReg() { REG.texts = []; REG.moving = []; REG.marks = []; REG.leaders = []; REG.keep = []; REG.subs = []; REG.suppress = 0; REG.vis = 1; REG.parts = 0; REG.lit = 0; REG.solids = []; REG.routes = []; REG.allow = []; REG.crops = []; if (GEOM()) (globalThis as any).__allow = REG.allow; }
/** draw something without registering its text (e.g. the shrinking inner world of a dive) */
export function quiet<T>(fn: () => T): T { REG.suppress++; try { return fn(); } finally { REG.suppress--; } }
/** draw something under a card of opacity a: its texts count as visible only while 1 - a >= .5 */
export function under<T>(a: number, fn: () => T): T { const v = REG.vis; REG.vis = v * (1 - a); try { return fn(); } finally { REG.vis = v; } }
