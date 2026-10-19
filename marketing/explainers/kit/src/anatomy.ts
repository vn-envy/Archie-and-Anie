/* The Anatomy skill's round parts and pipes, drawn into our frames (kit/vendor/anatomy/NOTICE.md: MIT, copied
 * unmodified from wheresryan22/anatomy). Its lathe turns a half-section [s, r] into a smoothly shaded body along any
 * axis; its tube builder splits a 3-D route into depth-sortable chunks with gaps under collars and rings for a braid.
 * Both take a Projection; anatProj() builds one from our Cam so their paths land exactly on isogen's projection
 * (azimuth 45°, elevation atan(1/√2), scale k × 0.968246: proved to 1e-13 px, same painter's order), and the emitters
 * here colour them from our palette ramps instead of the skill's CSS classes: the top in `face`, four side tones from
 * `shade` (facing away) to `mid` (facing the light), outlines in `stroke` at the house width (one level down, mixed
 * toward the face, for a part that is not the subject: `level`). Every solid counts once toward the QA parts floor
 * (REG.parts): a banded body once, a pipe once per run between its gaps; screws and lines never do. Lines carry the
 * skill's tags (class `iso-line`, `data-free` on an end
 * that may stop in the air; outlines, creases, bevels and tube edges `iso-edge`/`iso-crease`/`iso-bevel`/`tb-edge`),
 * so the vendored line-end check reads exactly the texture lines. The wrappers below (anatCyl, anatSlab, anatScrews,
 * anatTicks, anatFadeLine, anatBands) are the vocabulary kit/src/parts.ts composes machines from. */
import * as ISO from '../vendor/anatomy/iso-kit.mjs';
import * as LATHE from '../vendor/anatomy/lathe.mjs';
import * as TUBE from '../vendor/anatomy/tube.mjs';
import type { Projection, SolidPaths, Plan } from '../vendor/anatomy/iso-kit.mjs';
import type { Frame, Profile, Bands } from '../vendor/anatomy/lathe.mjs';
import type { TubePiece } from '../vendor/anatomy/tube.mjs';
import { V3, proj, depth, sub, unit, len3 } from './iso';
import { Cam, scr } from './cam';
import { ramp, mixHex, levelStroke, Level, Role, State, Tokens } from './palette';
import { SW, opAttr, REG, countLit } from './svg';
import { clamp } from './ease';

export { ISO as ANAT, LATHE, TUBE };
export type { Projection as AnatProjection, SolidPaths as AnatSolid, TubePiece as AnatTube, Frame as AnatFrame, Profile as AnatProfile, Bands as AnatBands, Plan as AnatPlan };
/** a line's tone: hi = the stroke, mid / lo / faint = the stroke at falling opacity (Anatomy's line hierarchy: the
 *  zero mark hi, major ticks mid, minor ticks and ribs lo, grooves and seams faint) */
export type Tone = 'hi' | 'mid' | 'lo' | 'faint';
export const TONE_ALPHA: Record<Tone, number> = { hi: 1, mid: .7, lo: .45, faint: .25 };
/** dot (screw, rivet, vent) opacities by tone, the skill's iso-dots values */
export const DOT_ALPHA: Record<Tone, number> = { hi: .85, mid: .45, lo: .22, faint: .12 };

/** the vendored modules work in the skill's units, about a pixel of the real thing: ANAT_UNIT of them to one of our
 *  metres, so their built-in sizes (chunk overlap 0.5, resample spacing 2.2, chunk length 30, bends of 2.6 radii)
 *  mean centimetres. Build frames with anatFrame() and routes with anatRoute() from metres; write profiles and radii
 *  in centimetres; sort with anatDepth(). The wrappers that mirror a house primitive (anatCyl like cylAxis, anatSlab
 *  like box, the parts) take metres and convert */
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
/** the facet count for a radius in the skill's units at a Projection: a facet about 3 px long on screen, 32 to 160
 *  (what disc / solidOf pick on their own; pass it when calling ANAT.cylinder / ANAT.slabOf directly) */
export const anatSteps = (rCm: number, P: Projection) => LATHE.stepsFor(rCm, 32, 160, LATHE.scaleOf(P));
/** memoised geometry: the lathe and tube builders cost 8-300 ms a call, and a frame at rest repeats the call with
 *  the same inputs, so key the result on its inputs (the Projection included) and keep the 512 most recently used
 *  (a hit moves to the back; a Hero of 150 bodies never pushes its own entries out) */
const MEMO = new Map<string, any>(), MEMO_CAP = 512;
export function anatMemo<T>(key: string, fn: () => T): T {
  const hit = MEMO.get(key);
  if (hit !== undefined) { MEMO.delete(key); MEMO.set(key, hit); return hit; }
  const v = fn(); MEMO.set(key, v); if (MEMO.size > MEMO_CAP) MEMO.delete(MEMO.keys().next().value as string); return v;
}
export const anatMemoSize = () => MEMO.size;
/** the memo key: the builder, the Projection's numbers and every argument, a function by its source (`fn:` + its
 *  text, so two analytic bodies with different radius functions never share an entry). A closure whose source never
 *  changes but whose value does (a bell that reads a model number) passes `key` in the options: it stands in for the
 *  arguments (the builder and the Projection stay in the key), e.g. key: `dome:${model.h}` */
type MemoOpt = { key?: string };
const keyOf = (name: string, P: Projection, o: MemoOpt | undefined, ...a: any[]) =>
  name + '|' + P.origin[0].toFixed(1) + ',' + P.origin[1].toFixed(1) + ',' + P.scale.toFixed(4) + '|' + (o && o.key !== undefined ? 'key:' + o.key : JSON.stringify(a, (_k, v) => (typeof v === 'function' ? 'fn:' + v.toString() : v)));
/** memoised builders: the same calls as LATHE.solidOf / disc / sphereOf / bandsOf and TUBE.tubePieces. anatSolidOf
 *  and anatBandsOf refuse a hand-typed smooth profile that wobbles (anatWobble, below) */
export const anatSolidOf = (profile: Profile, F: Frame, P: Projection, o: any = {}): SolidPaths => {
  anatGuard(profile, o.smooth === false || !!(o.smooth && o.smooth.slope), 'anatSolidOf');
  return anatMemo(keyOf('solidOf', P, o, profile, F, o), () => LATHE.solidOf(profile, F, P, o));
};
export const anatDisc = (s0: number, s1: number, r: number, F: Frame, P: Projection, o: any = {}): SolidPaths => anatMemo(keyOf('disc', P, o, s0, s1, r, F, o), () => LATHE.disc(s0, s1, r, F, P, o));
export const anatSphere = (c: V3, r: number, P: Projection, o: any = {}): SolidPaths => anatMemo(keyOf('sphere', P, o, c, r, o), () => LATHE.sphereOf(c, r, P, o));
export const anatBandsOf = (profile: Profile, cuts: number[], F: Frame, P: Projection, o: any = {}): Bands => {
  anatGuard(profile, !!o.slope, 'anatBandsOf');
  return anatMemo(keyOf('bands', P, o, profile, cuts, F, o), () => LATHE.bandsOf(profile, cuts, F, P, o));
};
export const anatTubePieces = (route: V3[], r: number | ((t: number) => number), P: Projection, o: any = {}): TubePiece[] => anatMemo(keyOf('tube', P, o, route, r, o), () => TUBE.tubePieces(route, r, P, o));

/* anatWobble: copied from the Anatomy skill, kit/audit.mjs lines 1687-1724 (`wobble`), commit 1482e84.
 * Copyright (c) 2026 Ryan. MIT, licence text in kit/vendor/anatomy/LICENSE. Modified: it takes one profile and returns
 * the s positions where its Hermite slope turns, where the original walks a list of recorded solids and reports
 * { name, at, from, to } for each; the sampling and the sign-change count are the original's. */
/** where a smooth profile's monotone Hermite slope turns between its knots (the tone bands stall there and lurch: a
 *  staircase in scallops at 4x). Empty for a profile that reads as one curve. The audit's rule: any curved body larger
 *  than a fitting gets an analytic r(s) and smooth: { radius, slope } instead of hand-typed smooth knots */
export function anatWobble(profile: Profile, samples = 20): number[] {
  const segments = LATHE.curveRuns(profile), out: number[] = [];
  let run: number[] = [];
  const flush = () => {
    if (run.length) {
      const values: [number, number][] = [];
      for (const index of run) {
        const [s0] = profile[index];
        const [s1] = profile[index + 1];
        for (let j = values.length ? 1 : 0; j <= samples; j++) {
          const s = s0 + ((s1 - s0) * j) / samples;
          values.push([s, segments[index]!.slope(s)]);
        }
      }
      const scale = Math.max(1, ...values.map(([, g]) => Math.abs(g))) * 1e-6;
      let last = 0;
      for (let i = 1; i < values.length; i++) {
        const d = values[i][1] - values[i - 1][1];
        if (Math.abs(d) <= scale) continue;
        const sign = Math.sign(d);
        if (last && sign !== last) out.push(Math.round(values[i - 1][0] * 100) / 100);
        last = sign;
      }
    }
    run = [];
  };
  segments.forEach((segment, index) => (segment ? run.push(index) : flush()));
  flush();
  return out;
}
/** the refusal: a hand-typed smooth profile (4 or more smooth knots, no analytic slope) whose slope turns throws, with
 *  the s positions, so the author gives it an analytic quarter-ellipse or bell instead; a dome of two or three smooth
 *  knots (a fillet, a cap) passes */
function anatGuard(profile: Profile, analytic: boolean, what: string) {
  if (analytic || profile.filter(p => p[2]).length < 4) return;
  const turns = anatWobble(profile);
  if (turns.length) throw new Error(`${what}: the profile wobbles at s = ${turns.join(', ')}: give it an analytic radius and slope (smooth: { radius, slope }, or slope/radius on bandsOf)`);
}

/** options of the solid emitters: op (group opacity), tok (token overrides), crease / outline off, w (outline width in
 *  house units), inner (seams drawn under the outline), flat (one fill, no shade sheets, top or crease: an inlay under
 *  1 cm), level (the outline one or two steps toward the face: 'mid' for structure, 'lo' for the base), count: false
 *  (a piece of a body counted elsewhere) */
type Opt = { op?: number; tok?: Tokens; crease?: boolean; outline?: boolean; w?: number; inner?: string; flat?: boolean; level?: Level; count?: boolean };
/** count n solids toward the parts floor (and, lit, toward the lit count QA reads): what every emitter here does for
 *  each body or chunk at half strength or more; a composition that draws a solid its own way (parts.ts recess) calls it */
export const anatCount = (n: number, op: number, lit = false) => { if (!REG.suppress && op * REG.vis >= .5) REG.parts += n; if (lit) countLit(n, op); };
const count = anatCount;
/** the four side tones of a role: shade (away from the light) to mid (toward it); lit parts keep their ramp; the
 *  outline at its level */
export function anatTones(role: Role | string, state: State | string = 'normal', tok?: Tokens, level?: Level) {
  const t = { ...ramp(role, state), ...(tok || {}) };
  const sides = [t.shade, mixHex(t.shade, t.mid, .35), mixHex(t.shade, t.mid, .7), t.mid];
  return { fill: t.mid, top: t.face, sides, stroke: level ? levelStroke(t, level) : t.stroke, lit: state === 'lit' };
}
const LINE = (cls: string, d: string, stroke: string, w: number, alpha: number) => `<path class="${cls}" d="${d}" fill="none" stroke="${stroke}" stroke-width="${w.toFixed(2)}"${alpha < .999 ? ` stroke-opacity="${alpha.toFixed(2)}"` : ''} stroke-linecap="round" stroke-linejoin="round"/>`;
/** a turned body (lathe, disc, sphere, band) or a slab in a role and state at the camera */
export function anatSolid(paths: SolidPaths, role: Role | string = 'structure', state: State | string = 'normal', o: Opt = {}): string {
  const op = o.op ?? 1; if (op <= .003 || !paths || !paths.fill) return '';
  const T = anatTones(role, state, o.tok, o.level), w = (o.w ?? 1.7) * SW, seam = paths.seamless ? ' stroke-width="0.6" stroke-linejoin="round"' : '';
  let s = `<path d="${paths.fill}" fill="${T.fill}"/>`;
  if (!o.flat) {
    paths.shades.forEach((d, i) => { if (d) s += `<path d="${d}" fill="${T.sides[i]}"${seam ? ` stroke="${T.sides[i]}"${seam}` : ''}/>`; });
    if (paths.top) s += `<path d="${paths.top}" fill="${T.top}"${seam ? ` stroke="${T.top}"${seam}` : ''}/>`;
    if (o.crease !== false && paths.crease) s += LINE('iso-line iso-crease', paths.crease, T.stroke, 1.1 * SW, .55);
    if (o.crease !== false && paths.bevel) s += LINE('iso-line iso-bevel', paths.bevel, T.stroke, 1.1 * SW, .55);
  }
  if (o.inner) s += o.inner;                                                     // seams and arcs drawn under the outline (arcOf trims them to the limb)
  if (o.outline !== false && paths.outline) s += LINE('iso-line iso-edge', paths.outline, T.stroke, w, 1);
  if (o.count !== false) count(1, op, T.lit);
  return `<g${opAttr(op)}>${s}</g>`;
}
/** several bodies at once (a list of SolidPaths; a bandsOf result goes through anatBands) */
export const anatSolids = (list: SolidPaths[], role: Role | string = 'structure', state: State | string = 'normal', o: Opt = {}) => list.map(p => anatSolid(p, role, state, o)).join('');
/** a long turned body cut into bands (anatBandsOf) as parts that sort with the world: one { q, svg } per band (q its
 *  mid-point on the axis, in metres) with the seam to the next band drawn as its inner, and one more for the body's
 *  single outline (sidesOf: both sides as one curve, the rim at the first end unless `ends` says otherwise), keyed a
 *  hair nearer than the nearest band so it paints over every joint. seams: false drops them all, [i, ...] keeps those
 *  bands' seams only. The body counts once toward the parts floor */
export function anatBands(B: Bands, F: Frame, role: Role | string = 'structure', state: State | string = 'normal', o: Opt & { ends?: boolean | 'first' | 'last'; seams?: boolean | number[]; unit?: number } = {}): Array<{ q: V3; svg: string }> {
  const op = o.op ?? 1, u = o.unit ?? ANAT_UNIT;
  const at = (s: number): V3 => { const p = LATHE.pointOf(F, s, 0, 0); return [p[0] / u, p[1] / u, p[2] / u]; };
  const out = B.bands.map((b, i) => ({ q: at((b.s0 + b.s1) / 2), svg: anatSolid(b.paths, role, state, { ...o, inner: (o.seams === false || (Array.isArray(o.seams) && !o.seams.includes(i)) ? '' : anatLine(b.seam, role, 'faint')) + (o.inner || ''), outline: false, count: false }) }));
  if (!out.length) return out;
  const T = anatTones(role, state, o.tok, o.level), near = out.reduce((a, b) => (depth(b.q) > depth(a.q) ? b : a)).q;
  out.push({ q: [near[0] + .001, near[1] + .001, near[2] + .001], svg: `<g${opAttr(op)}>${LINE('iso-line iso-edge', B.sidesOf(B.s0, B.s1, { ends: o.ends ?? 'first' }).d, T.stroke, (o.w ?? 1.7) * SW, 1)}</g>` });
  count(1, op, T.lit);
  return out;
}
/** a seam or band line on a turned body, to pass as `inner` so it sits under the outline */
export const anatSeam = (F: Frame, s: number, r: number, P: Projection, role: Role | string = 'structure', o: { slope?: number; inward?: boolean; tone?: Tone } = {}) =>
  anatLine(LATHE.arcOf(F, s, r, P, { slope: o.slope ?? 0, inward: !!o.inward }), role, o.tone || 'faint');
/** a cylinder between two points in metres (a post, a boss, a pin, a shaft) through the vendored disc: four side
 *  tones and a true outline, where cylAxis gives one flat tone. r, o.bevel in metres; o.inner for seam rings */
export function anatCyl(p0: V3, p1: V3, r: number, c: Cam, role: Role | string = 'structure', state: State | string = 'normal', o: Opt & { bevel?: number; steps?: number; unit?: number } = {}): string {
  const u = o.unit ?? ANAT_UNIT, a = sub(p1, p0), L = len3(a) * u;
  if (L <= 1e-9 || r <= 0) return '';
  const P = anatProj(c, u), F = LATHE.frameAlong(anatCm(p0, u), unit(a));
  return anatSolid(anatDisc(0, L, r * u, F, P, { ...(o.bevel ? { bevel: o.bevel * u } : {}), ...(o.steps ? { steps: o.steps } : {}) }), role, state, o);
}
/** a slab in metres like box(u0, v0, w0, du, dv, dw) through the vendored slabOf (plan on the floor, rounded corners
 *  of radius o.r, a bevel highlight o.bevel, both in metres): four side tones by facing and a lighter top, the 2-D
 *  light model of boxes and extrusions (never mix it with LATHE bodies on one assembly). A slab under 1 cm thick is
 *  drawn flat (one fill) unless o.flat says otherwise */
export function anatSlab(u0: number, v0: number, w0: number, du: number, dv: number, dw: number, c: Cam, role: Role | string = 'structure', state: State | string = 'normal', o: Opt & { bevel?: number; r?: number; steps?: number; unit?: number } = {}): string {
  const u = o.unit ?? ANAT_UNIT, P = anatProj(c, u), r = (o.r ?? 0) * u;
  const steps = o.steps ?? (r > 0 ? Math.max(2, Math.ceil(anatSteps(r, P) / 4)) : 1);
  const paths = ISO.slabOf({ x: u0 * u, y: v0 * u, w: du * u, d: dv * u, r }, w0 * u, dw * u, P, steps, (o.bevel ?? 0) * u);
  return anatSolid(paths, role, state, { flat: dw < .01, ...o });
}
/** one chunk of a pipe or cable: body one tone under the lit side (the skill's shade-2), shine in face, shade in the
 *  darkest side, rings and edges in stroke. A pipe is one part per run between its gaps: the chunk that starts a run
 *  (the route's first, or the first after a gap: ends[0]) counts, the chunks that continue it do not */
export function anatTube(piece: TubePiece, role: Role | string = 'structure', state: State | string = 'normal', o: Opt = {}): string {
  const op = o.op ?? 1; if (op <= .003 || !piece) return '';
  const T = anatTones(role, state, o.tok, o.level), w = (o.w ?? 1.7) * SW;
  let s = `<path d="${piece.body}" fill="${T.sides[2]}"/>`;
  if (piece.wide) s += `<path d="${piece.shine}" fill="${T.top}"/><path d="${piece.shade}" fill="${T.sides[0]}"/>`;
  for (const r of piece.rings || []) if (r.alpha > .02) s += `<path class="tb-ring" d="${r.d}" fill="none" stroke="${T.stroke}" stroke-width="${(0.9 * SW).toFixed(2)}" stroke-opacity="${(0.6 * clamp(r.alpha)).toFixed(2)}"/>`;
  s += LINE('iso-line tb-edge', piece.edges, T.stroke, w, 1);
  if (o.count !== false && (!piece.ends || piece.ends[0] || !(piece.from > 1e-6))) count(1, op, T.lit);
  return `<g${opAttr(op)}>${s}</g>`;
}
/** a whole route, chunks sorted far to near by the depth of each chunk's midpoint (use when nothing else of the world
 *  passes between its chunks; else draw the chunks as parts of their own, keyed by anatDepth(piece.mid)) */
export const anatTubes = (pieces: TubePiece[], role: Role | string = 'structure', state: State | string = 'normal', o: Opt = {}) =>
  pieces.slice().sort((a, b) => depth(a.mid) - depth(b.mid)).map(p => anatTube(p, role, state, o)).join('');
/** a line (seam, tick, groove, rib) in a role; tone hi = stroke, mid/lo/faint = stroke at falling opacity. Tagged
 *  `iso-line` for the line-end check; free marks an end that may stop in the air (true or 'both': either end,
 *  'start' | 'end': that one), o.cls adds a class, o.op is the group opacity (a faded rib under .3 is exempt from the
 *  check, as in the skill), the tone stays in stroke-opacity */
export function anatLine(d: string, role: Role | string = 'structure', tone: Tone = 'lo', o: { op?: number; w?: number; state?: State | string; free?: boolean | 'start' | 'end' | 'both'; cls?: string } = {}): string {
  if (!d || (o.op !== undefined && o.op <= .003)) return '';
  const t = ramp(role, o.state || 'normal'), free = o.free ? ` data-free="${o.free === true || o.free === 'both' ? '' : o.free}"` : '';
  return `<path class="iso-line${o.cls ? ' ' + o.cls : ''}"${free} d="${d}" fill="none" stroke="${t.stroke}" stroke-width="${((o.w ?? 1.1) * SW).toFixed(2)}" stroke-opacity="${TONE_ALPHA[tone].toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"${opAttr(o.op)}/>`;
}
/** faded ribs or dots from ribsOf/dotsOf with fade: [{d, alpha}] or [[d, alpha]] (the fade goes to opacity) */
export function anatFaded(list: Array<{ d: string; alpha: number } | [string, number]>, role: Role | string = 'structure', tone: Tone = 'lo', o: { op?: number; w?: number } = {}): string {
  return list.map(e => { const [d, a] = Array.isArray(e) ? e : [e.d, e.alpha]; return a > .02 ? anatLine(d, role, tone, { ...o, op: (o.op ?? 1) * Math.min(1, a) }) : ''; }).join('');
}
/** ticks from ANAT.topTicks / sideTicks / radialTicks or a dial's spokes: the minor ones lo, the major ones mid (they
 *  hang from a strip's edge or a dial face, so each is rooted at one end) */
export const anatTicks = (t: { minor: string; major: string }, role: Role | string = 'structure', o: { op?: number; w?: number; state?: State | string } = {}) =>
  anatLine(t.minor, role, 'lo', o) + anatLine(t.major, role, 'mid', o);
/** a single line that must stop on a bare face ramps out instead (the skill's fadeLineSvg, vendored): points in frame
 *  px, fade = the ramp length in px at each end (one number: both). The ramped ends keep the skill's data-free, so the
 *  line-end check passes them; the plain middle piece is an iso-line like any other */
export function anatFadeLine(points: number[][], role: Role | string = 'structure', tone: Tone = 'lo', o: { fade?: number | [number, number]; w?: number; op?: number; stops?: number } = {}): string {
  if (points.length < 2 || (o.op !== undefined && o.op <= .003)) return '';
  const t = ramp(role), w = ((o.w ?? 1.1) * SW).toFixed(2), a = TONE_ALPHA[tone].toFixed(2);
  const raw = ISO.fadeLineSvg(points as any, { fade: o.fade ?? [0, 0], tone: 'lo', stops: o.stops ?? 6 });
  if (!raw) return '';
  const s = raw.replace(/var\(--anatomy-lo\)/g, t.stroke)
    .replace(/<path class="iso-line" data-tone="lo"( data-free="(?:start|end)")? d=/g, (_m, free) => `<path class="iso-line"${free || ''} fill="none" stroke="${t.stroke}" stroke-width="${w}" stroke-opacity="${a}" stroke-linecap="round" stroke-linejoin="round" d=`);
  return `<g${opAttr(o.op)}>${s}</g>`;
}
/** screws, rivets, bolt circles, vents: points in frame px (dotsOf and dotGrid give them), r in px; filled with the
 *  role's stroke at the tone's opacity (never `detail`: a dot is texture, not a mark), never counted as parts */
export function anatDots(points: Array<[number, number] | [number, number, number]>, role: Role | string = 'structure', o: { r?: number; op?: number; tone?: Tone } = {}): string {
  const t = ramp(role), r = o.r ?? 2.2, a0 = DOT_ALPHA[o.tone || 'hi'] * (o.op ?? 1);
  const s = points.map(p => { const a = (p[2] ?? 1) * a0; return a > .02 ? `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r}" fill="${t.stroke}"${a < .99 ? ` fill-opacity="${a.toFixed(2)}"` : ''}/>` : ''; }).join('');
  return s ? `<g>${s}</g>` : '';
}
/** screws and rivets at world points in metres (the corners of a plate, a flange): a hi dot at half strength (about
 *  the skill's mid dot), r in px, and with o.ring a ring of that radius (metres) round each, on a face that looks up */
export function anatScrews(pts: V3[], c: Cam, role: Role | string = 'structure', o: { r?: number; op?: number; ring?: number; tone?: Tone; unit?: number } = {}): string {
  const u = o.unit ?? ANAT_UNIT, P = anatProj(c, u);
  return anatDots(pts.map(q => scr(c, q)), role, { r: o.r ?? 2.2, op: o.op ?? .5, tone: o.tone })
    + (o.ring ? pts.map(q => anatLine(ISO.ring(q[0] * u, q[1] * u, o.ring! * u, q[2] * u, P, 16), role, 'lo')).join('') : '');
}
