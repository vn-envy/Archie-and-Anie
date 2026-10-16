/* World W0 (levels L0 and L1): the Sun, the storm cloud, Earth and its magnetic field. 1 unit = 1 Earth radius
 * (6 371 km). Earth sits at the origin with its magnetic axis along +w (the field drawn as a dipole: simplified).
 * The Sun lies along XS (screen left); the night side and the magnetotail run the other way (screen right).
 *   L0  the Sun-Earth line, drawn as a SECTION through the noon-midnight plane (XS, w). Earth and its field are to
 *       scale with each other; the Sun is NOT TO SCALE (it is really 150 million km away: a scale break says so).
 *   L1  the same Earth up close: the north polar cap, the auroral oval, field lines rising out of it in 3-D.
 * Magnetopause: the Shue et al. shape r = r0 (2 / (1 + cos th))^a with r0 = 10 (NASA: the dayside reaches 6-10 Earth
 * radii). Every number is in script.md. */
import * as K from '../../kit/src';
import type { V3, Cam } from '../../kit/src';
const { add, mul, unit, dot3, scr, clamp, seg, lerp, f1, col, live, page, SW } = K;
const path = K.path;

export const XS: V3 = unit([-1, 1, 0]);           // toward the Sun: screen left
export const YS: V3 = unit([-1, -1, 0]);          // dusk, away from the viewer
export const ZN: V3 = [0, 0, 1];                  // magnetic north
/** a point in the noon-midnight plane: x toward the Sun, z north */
export const PL = (x: number, z: number): V3 => add(mul(XS, x), mul(ZN, z));
const VU = unit(K.VIEW);
const depth = (q: V3) => dot3(q, VU);
export const SUN_X = 36, SUN_R = 7.5;              // NOT TO SCALE
/** a phenomenon's opacity on its way to live strength: it stays under the live threshold (.9) until it is fully
 *  live, so a fade is never read as a weak live mark (QA checks 3:1 for marks at live strength); the last step is
 *  0.89 -> 1, too small to see */
export const liveQ = (op: number) => (op >= .995 ? 1 : Math.min(op, .89));
export const MP0 = 10, MPA = .58;                  // magnetopause stand-off (Earth radii) and flaring

/* ---------- the magnetopause: half-height at x (Shue model), sampled once ---------- */
const MPT: [number, number][] = [];
for (let i = 0; i <= 300; i++) { const th = i / 300 * 2.6, r = MP0 * Math.pow(2 / (1 + Math.cos(th)), MPA); MPT.push([r * Math.cos(th), r * Math.sin(th)]); }
/** magnetopause half-height at x (0 sunward of the nose) */
export function mpZ(x: number, r0 = MP0) {
  const s = r0 / MP0; x /= s;
  if (x >= MPT[0][0]) return 0;
  for (let i = 1; i < MPT.length; i++) if (MPT[i][0] <= x) { const a = MPT[i - 1], b = MPT[i], f = (x - a[0]) / ((b[0] - a[0]) || 1e-9); return lerp(a[1], b[1], f) * s; }
  return MPT[MPT.length - 1][1] * s;
}
/** the magnetopause outline in the section (north and south halves), r0 = stand-off */
export function mpPts(r0 = MP0, thMax = 2.2) {
  const n: V3[] = [], s: V3[] = [];
  for (let i = 0; i <= 80; i++) { const th = i / 80 * thMax, r = r0 * Math.pow(2 / (1 + Math.cos(th)), MPA); n.push(PL(r * Math.cos(th), r * Math.sin(th))); s.push(PL(r * Math.cos(th), -r * Math.sin(th))); }
  return { n, s };
}

/* ---------- field lines in the section ---------- */
/** a dipole line of shell L (equator crossing L Earth radii), dayside (side +1) or nightside (-1), from the south
 *  foot to the north foot. stretch pulls the night side out into the tail (0 = dipole). */
export function dipoleLine(L: number, side: 1 | -1, stretch = 0, n = 64): V3[] {
  const l0 = Math.acos(Math.sqrt(1 / L)), out: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const lam = -l0 + 2 * l0 * i / n, r = L * Math.cos(lam) ** 2;
    let x = r * Math.cos(lam) * side, z = r * Math.sin(lam);
    if (side < 0) { const g = Math.pow(r / L, 3); x *= 1 + stretch * g * L / 3; z *= 1 - .35 * Math.min(1, stretch / 2) * g; }
    out.push(PL(x, z));
  }
  return out;
}
/** an open line from the polar cap (foot latitude latF, north if hemi = 1) bending back into the tail lobe at height zl */
export function lobeLine(latF: number, zl: number, hemi: 1 | -1, xEnd = -62, n = 56): V3[] {
  const lf = latF * Math.PI / 180, P0 = [Math.cos(lf), Math.sin(lf)], P1 = [Math.cos(lf) * 3.2, Math.sin(lf) * 3.2], P2 = [-5, zl], P3 = [xEnd, zl];
  const out: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n, a = (1 - s) ** 3, b = 3 * (1 - s) ** 2 * s, c = 3 * (1 - s) * s * s, d = s ** 3;
    const x = a * P0[0] + b * P1[0] + c * P2[0] + d * P3[0], z = a * P0[1] + b * P1[1] + c * P2[1] + d * P3[1];
    out.push(PL(x, z * hemi));
  }
  return out;
}
/** the runs of a world polyline that are not hidden behind Earth's disc */
function visibleRuns(pts: V3[]) {
  const runs: V3[][] = []; let cur: V3[] = [];
  pts.forEach(q => { if (!behindDisc(q)) cur.push(q); else { if (cur.length > 1) runs.push(cur); cur = []; } });
  if (cur.length > 1) runs.push(cur);
  return runs;
}
/** a point is hidden if it projects onto the disc and lies behind the near surface */
export function behindDisc(q: V3) {
  const d = depth(q), perp = K.len3(K.sub(q, mul(VU, d)));
  if (perp >= 1) return false;
  return d < Math.sqrt(1 - perp * perp) - .004;
}

export type FieldO = { op: number; live?: boolean; stretch?: number; open?: number; snap?: number; lobes?: number; t: number };
export const SHELLS = [2.2, 3.4, 5.0, 7.2];
/** the field lines of the section: closed dayside and nightside shells, open lobe lines, drawn dashed (the field
 *  vocabulary) with a chevron travelling the field's own direction (out of the south, into the north) */
function fieldLines(o: FieldO) {
  const L: { pts: V3[]; off: number }[] = [];
  SHELLS.forEach((s, i) => {
    // the outermost dayside shell opens when the fields join (o.open): it is drawn as two lobe lines instead
    if (!(i === SHELLS.length - 1 && (o.open ?? 0) > .5)) L.push({ pts: dipoleLine(s, 1), off: i * .21 });
    L.push({ pts: dipoleLine(s, -1, (o.stretch ?? .35) * (i >= 2 ? 1 : .5)), off: i * .13 + .5 });
  });
  const lob = o.lobes ?? 1;
  if (lob > 0) [[78, 3.6], [83, 5.6], [88, 7.8]].forEach(([lat, zl], i) => {
    const pull = 1 - .25 * (o.stretch ?? .35);
    // the field points into the north polar cap and out of the south one
    L.push({ pts: lobeLine(lat, zl * pull, 1).reverse(), off: i * .3 }); L.push({ pts: lobeLine(lat, zl * pull, -1), off: i * .3 + .1 });
  });
  if ((o.open ?? 0) > .5) {
    const k = clamp((o.open! - .5) * 2);
    L.push({ pts: lobeLine(74, lerp(1.5, 2.6, k), 1, lerp(9, -62, k)).reverse(), off: .05 }); L.push({ pts: lobeLine(74, lerp(1.5, 2.6, k), -1, lerp(9, -62, k)), off: .55 });
  }
  return L;
}
/** draw the section's field lines (after Earth: the parts behind its disc are left out) */
export function drawField(c: Cam, o: FieldO) {
  if (o.op <= .003) return '';
  let s = '';
  fieldLines(o).forEach(l => visibleRuns(l.pts).forEach(run => {
    const S = run.map(q => scr(c, q)), on = clipToFrame(S);
    if (on.length > 1) s += K.fieldLoop(on, o.t, { role: 'structure', op: liveQ(o.op * (o.live ? 1 : .55)), period: 4, offset: l.off });
  }));
  return s;
}
const clipToFrame = (S: number[][]) => S.filter(p => p[0] > -400 && p[0] < K.FR.W + 400 && p[1] > -400 && p[1] < K.FR.H + 400);

/* ---------- bodies ---------- */
function sphereSVG(c: Cam, ctr: V3, r: number, role: string, o: { stroke?: string; op?: number } = {}) {
  const p = scr(c, ctr), R = 1.2247 * r * c.k, id = K.uid('gl'), hc = [p[0] - R * .38, p[1] - R * .42];
  const op = o.op ?? 1;
  return `<g${op < .999 ? ` opacity="${op.toFixed(3)}"` : ''}><defs><radialGradient id="${id}" cx="${f1(hc[0])}" cy="${f1(hc[1])}" r="${f1(R * .62)}" gradientUnits="userSpaceOnUse">` +
    `<stop offset="0" stop-color="${col(role, 'glint')}" stop-opacity=".42"/><stop offset="1" stop-color="${col(role, 'glint')}" stop-opacity="0"/></radialGradient></defs>` +
    `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(R)}" fill="${col(role, 'body')}"/>` +
    `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(R)}" fill="url(#${id})" stroke="${o.stroke || col(role, 'stroke')}" stroke-width="${f1(1.7 * SW)}"/></g>`;
}
/** a point on Earth's surface (or above it) at latitude lat, magnetic local time angle phi (0 = noon, toward the Sun) */
export function geo(lat: number, phi: number, r = 1): V3 {
  const l = lat * Math.PI / 180, p = phi * Math.PI / 180;
  return mul(add(add(mul(XS, Math.cos(l) * Math.cos(p)), mul(YS, Math.cos(l) * Math.sin(p))), mul(ZN, Math.sin(l))), r);
}
export const facing = (q: V3) => depth(unit(q)) > .02;
function sphereCurve(c: Cam, pts: V3[], colr: string, w: number, o: { op?: number; dash?: string } = {}) {
  let out = '', run: number[][] = [];
  for (const q of pts) { if (facing(q)) run.push(scr(c, q)); else { if (run.length > 1) out += path(run, colr, w, o); run = []; } }
  if (run.length > 1) out += path(run, colr, w, o);
  return out;
}
/** the night half of the disc (beyond the terminator), as a screen polygon: the visible half of the terminator
 *  (the great circle normal to XS), closed by the limb arc round the night side (screen right) */
function nightPoly(c: Cam) {
  const dY = depth(YS), dZ = depth(ZN), a0 = Math.atan2(-dY, dZ);   // depth(cos a YS + sin a ZN) = 0 at a0, a0 + pi
  const arc: number[][] = [];
  for (let i = 0; i <= 72; i++) { const a = a0 + Math.PI * i / 72; arc.push(scr(c, add(mul(YS, Math.cos(a)), mul(ZN, Math.sin(a))))); }
  if (depth(add(mul(YS, Math.cos(a0 + Math.PI / 2)), mul(ZN, Math.sin(a0 + Math.PI / 2)))) < 0) arc.reverse();
  const ctr = scr(c, [0, 0, 0]), R = 1.2247 * c.k;
  const ang = (p: number[]) => Math.atan2(p[1] - ctr[1], p[0] - ctr[0]);
  const ae = ang(arc[arc.length - 1]), as = ang(arc[0]);
  let d = as - ae; while (d < 0) d += 2 * Math.PI;
  if (Math.cos(ae + d / 2) < 0) d -= 2 * Math.PI;
  const limb: number[][] = [];
  for (let i = 1; i < 48; i++) { const a = ae + d * i / 48; limb.push([ctr[0] + R * Math.cos(a), ctr[1] + R * Math.sin(a)]); }
  return arc.concat(limb);
}
export type EarthO = { night?: number; lat?: number[]; pole?: number; oval?: OvalO | null };
export type OvalO = { op: number; live?: boolean; shift: number; t: number; rays?: number };
/** the auroral oval's centre latitude at local time phi: about 75 deg at noon, 65 deg at midnight; a storm moves it
 *  toward the equator by `shift` degrees (NOAA: mostly 60-75 deg; a G2 storm reaches about 55 deg) */
export const ovalLat = (phi: number, shift: number) => 70 + 5 * Math.cos(phi * Math.PI / 180) - shift;
export const OVAL_HALF = 2.6;
export function glowCol(kind: 'green' | 'red' | 'blue', on: string) {
  const c0 = kind === 'green' ? col('signal', 'go') : kind === 'red' ? col('signal', 'hot') : live('signal');
  return K.contrast(c0, on) >= 3 ? c0 : K.markOn('signal', on);
}
export function earth(c: Cam, t: number, o: EarthO = {}) {
  const gS = col('ground', 'stroke'), gF = col('ground', 'face'), body = col('ground', 'body');
  let s = sphereSVG(c, [0, 0, 0], 1, 'ground');
  if ((o.night ?? 0) > 0) { const np = nightPoly(c); if (np.length > 2) s += `<path d="${K.pth(np, true)}" fill="${page().ink}" fill-opacity="${(.06 * o.night!).toFixed(3)}"/>`; }
  const ref = K.contrast(gF, body) >= 1.6 ? gF : gS, rop = ref === gF ? .8 : .35;
  (o.lat ?? [0]).forEach(la => { s += sphereCurve(c, Array.from({ length: 121 }, (_, i) => geo(la, i * 3)), ref, 1.3 * SW, { op: rop, dash: la ? '5 6' : undefined }); });
  if ((o.pole ?? 0) > 0) { const p = scr(c, geo(90, 0)); s += `<g opacity="${o.pole!.toFixed(3)}"><circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="5" fill="${col('structure', 'face')}" stroke="${page().ink}" stroke-width="2"/></g>`; }
  if (o.oval && o.oval.op > .003) s += oval(c, o.oval);
  return s;
}
/** the oval on the sphere: a filled band between two latitude rings, solid edges, in the aurora's green */
export function oval(c: Cam, o: OvalO) {
  const g = glowCol('green', page().surface), N = 120;
  const lo: number[][] = [], hi: number[][] = [];
  for (let i = 0; i <= N; i++) { const ph = i / N * 360, la = ovalLat(ph, o.shift); lo.push(scr(c, geo(la - OVAL_HALF, ph, 1.012))); hi.push(scr(c, geo(la + OVAL_HALF, ph, 1.012))); }
  const op = liveQ(o.op), sf = page().surface;
  let s = `<path d="${K.pth(lo, true)}${K.pth(hi.slice().reverse(), true)}" fill="${g}" fill-opacity="${(.3 * op).toFixed(3)}" fill-rule="evenodd"/>`;
  s += path(lo, sf, 2.4 * SW + 5, { op: op * .9, close: true }) + path(hi, sf, 2 * SW + 5, { op: op * .9, close: true });
  s += path(lo, g, 2.4 * SW, { op, close: true }) + path(hi, g, 2 * SW, { op, close: true });
  // curtains seen from space: short rays standing on the band, flickering
  if ((o.rays ?? 0) > 0) for (let i = 0; i < 40; i++) {
    const ph = i * 9 + 3, la = ovalLat(ph, o.shift), b = .5 + .5 * Math.sin(t3(o.t, i));
    const a = scr(c, geo(la, ph, 1.012)), z = scr(c, geo(la, ph, 1.012 + .05 * (o.rays ?? 0) * (.6 + .4 * b)));
    s += path([a, z], g, 2 * SW, { op: op * (.4 + .6 * b) });
  }
  K.mark('oval', g, op, sf);
  return s;
}
const t3 = (t: number, i: number) => t * (1.1 + (i % 5) * .23) + i * 1.7;
/** field lines rising out of the oval in 3-D (L1), at n local times, from the surface up to r = rMax, with electrons
 *  riding down them (k = 0..1 strength) */
export function ovalLines(c: Cam, t: number, o: { op: number; shift: number; rMax?: number; e?: number; n?: number; live?: boolean }) {
  let s = '';
  if (o.op <= .003) return s;
  const n = o.n ?? 10, rMax = o.rMax ?? 2.4, paths: number[][][] = [];
  for (let i = 0; i < n; i++) {
    const ph = i * 360 / n + 18, la = ovalLat(ph, o.shift) * Math.PI / 180, Ls = 1 / Math.cos(la) ** 2;
    const pts: V3[] = [];
    for (let k = 0; k <= 40; k++) { const r = lerp(rMax, 1.01, k / 40), lam = Math.acos(Math.sqrt(Math.min(1, r / Ls))); pts.push(geo(lam * 180 / Math.PI, ph, r)); }
    const S = pts.filter(q => !behindDisc(q)).map(q => scr(c, q));
    if (S.length > 1) { s += K.fieldLoop(S, t, { role: 'structure', op: liveQ(o.op * (o.live ? 1 : .55)), period: 3.5, offset: i * .17 }); paths.push(S); }
  }
  if ((o.e ?? 0) > .003) s += electrons(paths, t, o.e!, 1.2);
  return s;
}
/** electrons: power-role dots riding screen paths (source -> load), each with a rim in the page surface, so the dot
 *  keeps 3:1 whatever it crosses (the page, a field line, the planet's body) */
export function electrons(paths: number[][][], t: number, op: number, speed = .9, r = 4.6) {
  if (op <= .003 || !paths.length) return '';
  op = liveQ(op);
  const sf = page().surface, cE = K.markOn('power', sf, 3.4);
  K.mark('electrons', cE, op, sf);
  let s = '';
  paths.concat(paths).slice(0, 24).forEach((P, i) => {
    const k = (((t * speed * .25) + ((i * .618 + .37) % 1)) % 1 + 1) % 1, q = K.pointAt(P, k), a = op * Math.min(1, Math.sin(Math.PI * k) * 3);
    if (a > .003) s += `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(r)}" fill="${cE}" stroke="${sf}" stroke-width="1.8" opacity="${a.toFixed(3)}"/>`;
  });
  return s;
}

/* ---------- the Sun, the cloud, the wind ---------- */
export function sun(c: Cam, t: number, op = 1) {
  let s = sphereSVG(c, PL(SUN_X, 0), SUN_R, 'power', { op });
  // a few short flares on its Earth-facing limb (rest strength)
  const p = scr(c, PL(SUN_X, 0)), R = 1.2247 * SUN_R * c.k, st = col('power', 'shade');
  for (let i = -2; i <= 2; i++) { const a = Math.PI + i * .22, k = .5 + .5 * Math.sin(t * 1.3 + i); s += path([[p[0] + R * 1.04 * Math.cos(a), p[1] + R * 1.04 * Math.sin(a)], [p[0] + R * (1.1 + .06 * k) * Math.cos(a), p[1] + R * (1.1 + .06 * k) * Math.sin(a)]], st, 2.4 * SW, { op: op * .8 }); }
  return s;
}
export type CmeO = { x: number; r: number; op: number; live?: boolean; south?: number; t: number };
/** the storm cloud (a coronal mass ejection) in the section: a lumpy bubble of charged gas with its own field loop
 *  inside; south > 0 draws its field's direction (pointing south) as a force arrow */
export function cme(c: Cam, o: CmeO) {
  if (o.op <= .003 || o.r <= .05) return '';
  const ctr = PL(o.x, 0), parts: { c: V3; r: number }[] = [];
  for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * Math.PI, rr = o.r * (.62 + .08 * Math.sin(i * 2.3 + o.t * .8)); parts.push({ c: add(ctr, add(mul(XS, Math.cos(a) * o.r * .42), mul(ZN, Math.sin(a) * o.r * .42))), r: rr * .62 }); }
  parts.push({ c: ctr, r: o.r * .75 });
  let s = K.em(K.union(parts.map(p => ({ c: p.c, r: p.r })), 'mid'), c, 'power', 'normal', { op: o.op * .9 });
  // its own field: a loop inside the cloud
  const loop: number[][] = [];
  for (let i = 0; i <= 48; i++) { const a = -Math.PI / 2 + i / 48 * 2 * Math.PI; loop.push(scr(c, add(ctr, add(mul(XS, Math.cos(a) * o.r * .45), mul(ZN, Math.sin(a) * o.r * .55))))); }
  // the loop reaches live strength only once the cloud is fully in (its fade is a transition, not a reading state)
  s += K.fieldLoop(loop, o.t, { role: 'structure', op: liveQ(o.op * (o.live ? 1 : .6)), period: 3 });
  if ((o.south ?? 0) > 0) {
    const a = add(ctr, mul(ZN, o.r * .55)), colr = K.markOn('structure', col('power', 'mid'));
    s += K.force(c, a, mul(ZN, -1), XS, o.r * 1.1, colr, o.south!, 1);
    K.mark('cme-south', colr, o.south!, col('power', 'mid'));
  }
  K.moving('cme', c, [add(ctr, PL(o.r, o.r)), add(ctr, PL(-o.r, -o.r))]);
  return s;
}
/** the solar wind: streamlines from the Sun past Earth, bending round the magnetopause; comets ride them */
export function wind(c: Cam, t: number, o: { op: number; live?: boolean; r0?: number; z?: number[]; x0?: number; x1?: number }) {
  if (o.op <= .003) return '';
  let s = '';
  const zs = o.z ?? [-15, -11.5, -8, -4.5, -1.2, 1.2, 4.5, 8, 11.5, 15];
  zs.forEach((z0, i) => {
    const pts: V3[] = [];
    for (let x = o.x0 ?? SUN_X - SUN_R - 1; x >= (o.x1 ?? -50); x -= 1) {
      const m = mpZ(x, o.r0 ?? MP0) + 1.4, az = Math.pow(Math.pow(Math.abs(z0), 5) + Math.pow(m, 5), 1 / 5);
      pts.push(PL(x, Math.sign(z0) * az));
    }
    s += K.stream(c, pts, t * 7 + i * 3.1, { role: 'power', op: o.live ? liveQ(o.op) : o.op, live: o.live, n: 4, len: 2.6, spacing: 22 });
  });
  return s;
}
export { depth };
