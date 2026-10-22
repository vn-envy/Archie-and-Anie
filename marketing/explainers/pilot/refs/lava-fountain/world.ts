/* How a lava fountain fires: ONE world, opened in place, and its beat library.
 * Level L1: a block of a summit volcano as the stage tile, 1 unit = 100 m: 40 x 24 units on the tile and 30 deep (3 km),
 * its top a gentle shield dome with a crater (a pit with a flat floor). The near section face (v = 0, the +v face in the
 * kit's projection) is cut through the vent's axis, so it shows the plumbing (SCHEMATIC): a shallow MAGMA RESERVOIR (a
 * glowing lens about 1.5 km under the summit), a narrow CONDUIT up to the VENT in the crater floor, and a FEEDER coming
 * in from below the slab. Heights are to scale (the fountain's 220 m is 2.2 units); the plumbing's widths and the
 * ground's bulge are not (the tag says so). A TILTMETER on the rim reads the bulge on a dial (its needle tips out as the
 * summit swells, back as it sinks). The FOUNTAIN is a column of glowing clots rebuilt from their launch phase every frame
 * (real time: g = 9.8 m/s2), cooling to darker cinders that fall downwind, under a soft GAS PLUME that always drifts.
 * A magnifier bubble rides a parcel of magma up the conduit for the gas beats: dissolved gas as dots, then bubbles
 * nucleating, growing and merging into foam that rises faster. Every motion is a pure function of the beat clock
 * (setup). Every number is in script.md with its source. long.ts and short.ts pick beats from this library. */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A, seg, clamp, inOut, lerp, f1, col, live, accent, page, SW } = K;
const pathEl = K.path;
const REST = .35;
/** a cut may leave an item out of a beat (BeatRef items): draw it only when it is scheduled */
const has = (b: Clock, id: string) => !!b.items[id];

/* ================= the tile (world units, 1 u = 100 m) ================= */
const U0 = -20, U1 = 20, V0 = -24, V1 = 0, D = 30;
const HD = 1.8, RD = 16;                 // the shield dome: 180 m over 1.6 km
const SWA = 2.6, RSW = 6.5;              // the bulge at full swell (EXAGGERATED: drawn against the ground's rest line) and its width
const RC = 3.2, RF = 2.6, CD = 1.2;      // the crater: rim radius, floor radius, depth (320 m, 120 m deep)
const RZ = -15, RA = 5.4, RB = 1.7;      // the reservoir lens: centre depth, half-width, half-height at rest
const HF = 2.2;                          // the fountain's height (220 m)
const G = .098;                          // gravity, units / s^2 (9.8 m/s^2)
const TM: V3 = [(RC + .45) * Math.cos(5 * Math.PI / 6), -(RC + .45) * Math.sin(5 * Math.PI / 6), 0];   // the tiltmeter on the rim
const gauss = (x: number) => Math.exp(-x * x);
/** the rim's lift at swell s over the first framing's (a .45 u bulge): the summit cameras add it so they keep their framing */
const LIFT = (s: number) => s * (SWA * gauss(RC / RSW) - .45 * gauss(RC / 7));

/* ================= physics: pure functions of t, keyed to the cut's beats in setup() ================= */
type Key = { t: number; v: number };
const keyed = (keys: Key[], t: number) => {
  if (t <= keys[0].t) return keys[0].v;
  for (let i = 1; i < keys.length; i++) if (t < keys[i].t) { const a = keys[i - 1], b = keys[i]; return lerp(a.v, b.v, inOut(seg(t, a.t, b.t))); }
  return keys[keys.length - 1].v;
};
/** F fountain strength 0..1, S swell 0..1 (the reservoir's fill: the bulge and the tilt), FD feeder flow, GS the gas in
 *  the magnified parcel (0 dissolved, 1 bubbles, 2 foam), SRC where the parcel is (0 reservoir .. 1 the vent) */
let FK: Key[] = [{ t: 0, v: 1 }], SK: Key[] = [{ t: 0, v: .08 }], FDK: Key[] = [{ t: 0, v: REST }], GSK: Key[] = [{ t: 0, v: 0 }], SRCK: Key[] = [{ t: 0, v: 0 }];
let ACT: Record<string, [number, number]> = {};
let GPH = (t: number) => t * .03;
const fK = (t: number) => keyed(FK, t);
const sK = (t: number) => keyed(SK, t);
const fdK = (t: number) => keyed(FDK, t);
const gsK = (t: number) => keyed(GSK, t);
const srcK = (t: number) => keyed(SRCK, t);
/** the gas plume: thin at rest (the vent always degasses), thick a little after the fountain is (and thins after it) */
const plK = (t: number) => .3 + .7 * (fK(t - .4) + fK(t - 1.4) + fK(t - 2.8)) / 3;
const inAct = (k: string, t: number) => !!ACT[k] && t >= ACT[k][0] - .05 && t <= ACT[k][1] + .05;

function setup(T: Timeline) {
  const cur: Record<string, number> = { f: 1, s: .08, fd: REST, g: 0, src: 0, sp: .03 };
  const F: Key[] = [{ t: 0, v: 1 }], S: Key[] = [{ t: 0, v: .08 }], FD: Key[] = [{ t: 0, v: REST }], GS: Key[] = [{ t: 0, v: 0 }], SR: Key[] = [{ t: 0, v: 0 }], SP: Key[] = [{ t: 0, v: .03 }];
  const KS: Record<string, Key[]> = { f: F, s: S, fd: FD, g: GS, src: SR, sp: SP };
  const to = (k: string, t0: number, t1: number, v: number) => { const ks = KS[k], t0b = Math.max(t0, ks[ks.length - 1].t); ks.push({ t: t0b, v: cur[k] }, { t: Math.max(t1, t0b + .05), v }); cur[k] = v; };
  ACT = {};
  const lastItem = (b: Clock) => Math.max(b.textAt, ...Object.values(b.items).filter(i => !i.carried && i.def.phase !== 'reveal').map(i => i.at));
  const ids = new Set(T.beats.map(b => b.id));
  for (const b of T.beats) {
    switch (b.id) {
      case 'site': { const s0 = Math.max(b.typedAt + 2.4, b.readEnd - 2.6); to('f', s0, s0 + 1.4, 0); break; }
      case 'recharge': {
        to('fd', b.settleEnd + .2, b.settleEnd + .8, 1);
        const R0 = lastItem(b) + 1.2, R1 = Math.max(R0 + 4.2, b.readEnd - .3); ACT.recharge = [R0, R1]; to('s', R0, R1, ids.has('tilt') ? .62 : 1);   // a cut without tilt (the X trim) fills it here: the fountain shot is framed for a full swell
        break;
      }
      case 'tilt': to('s', b.settleEnd + .2, b.readEnd - .3, 1); to('fd', b.readEnd, b.readEnd + .8, REST); break;
      case 'fizz': to('sp', b.settleEnd, b.settleEnd + .5, .06); break;
      case 'bubbles': to('src', b.revealStart + .1, b.revealStart + 1.4, .5); to('sp', b.revealStart + .1, b.revealStart + 1.4, .09); to('g', b.textAt + .6, b.textAt + 3.6, 1); break;
      case 'foam': {
        const fa = has(b, 'foam') ? b.at('foam') : b.textAt + 2;
        to('src', b.revealStart + .1, b.revealStart + 1.4, .86);
        if (cur.g < .5) to('g', b.revealStart + .3, b.revealStart + 1.4, 1);
        to('g', b.textAt + .6, fa + .2, 1.75); to('g', fa + .4, b.readEnd - .6, 2.1);
        to('sp', b.textAt + .6, fa + .2, .38); break;
      }
      case 'fountain': {
        to('f', b.settleEnd + .1, b.settleEnd + 1, .2);
        const F0 = (has(b, 'plm') ? b.at('plm') : lastItem(b)) + 1.2, F1 = F0 + 3.0; ACT.fountain = [F0, F1]; to('f', F0, F1, 1);   // the 220 m bar (h220) arrives after F1, once the jet stands that high
        break;
      }
      case 'drain': {
        const D0 = Math.max(b.typedAt + .4, lastItem(b) + 1.2), D1 = Math.max(D0 + 4.5, b.readEnd - .4); ACT.drain = [D0, D1]; to('s', D0, D1, .1);
        if (!ids.has('stop')) to('f', D1 + .2, D1 + 1.6, 0);
        break;
      }
      case 'stop': to('f', b.textAt + 1.2, b.textAt + 3.6, 0); break;
      case 'reset': {
        to('fd', b.settleEnd + .2, b.settleEnd + .8, 1);
        const S0 = Math.max(b.typedAt + .4, lastItem(b) + 1.2), S1 = Math.max(S0 + 5, b.readEnd - .3); ACT.reset = [S0, S1]; to('s', S0, S1, .8);
        to('fd', b.readEnd, b.readEnd + .8, REST);
        break;
      }
      case 'record': to('f', b.settleEnd + .1, b.settleEnd + 1.4, 1); to('s', b.settleEnd + 1.4, b.readEnd, .6); to('f', b.readEnd, b.readEnd + 1.6, 0); break;
      case 'r-charge': to('fd', b.settleEnd, b.settleEnd + .6, 1); to('s', b.settleEnd + .2, b.readEnd, .95); to('fd', b.readEnd, b.readEnd + .8, REST); break;
      case 'r-gas': to('src', b.a, b.a + .1, .86); to('g', b.a, b.a + .1, 2.1); to('sp', b.a, b.a + .1, .38); break;
      case 'r-cycle': to('f', b.settleEnd + .1, b.settleEnd + 1.3, 1); to('s', b.settleEnd + 1, b.readEnd - 1.8, .25); to('f', b.readEnd - 2, b.readEnd - .4, 0); break;
      case 'hold': to('s', b.a, b.b + 2, Math.min(1, cur.s + .15)); to('fd', b.a, b.a + 1, .6); break;
    }
  }
  FK = F; SK = S; FDK = FD; GSK = GS; SRCK = SR;
  GPH = K.integrator(t => keyed(SP, t), T.DURATION + 2);
}

/* ================= the geometry ================= */
/** the summit surface: the shield dome plus the bulge (exaggerated) over the reservoir */
const zTopS = (u: number, v: number, sw: number) => HD * gauss(Math.hypot(u, v) / RD) + SWA * sw * gauss(Math.hypot(u, v) / RSW);
const zTop = (u: number, v: number, t: number) => zTopS(u, v, sK(t));
/** the section's top edge at swell sw (the crater cut through: its wall a straight slope, its floor flat) */
const profS = (u: number, sw: number) => { const a = Math.abs(u), zr = zTopS(RC, 0, sw); return a >= RC ? zTopS(u, V1, sw) : a >= RF ? lerp(zr - CD, zr, (a - RF) / (RC - RF)) : zr - CD; };
const zRim = (t: number) => zTop(RC, 0, t);
const zFl = (t: number) => zRim(t) - CD;
/** the reservoir's half-axes: it swells as the pressure builds */
const resAB = (t: number) => { const s = sK(t); return [RA * (1 + .1 * s), RB * (1 + .45 * s)]; };
/** the conduit's centreline (u at depth w): a gentle wiggle, centred at the reservoir's top and at the vent */
const condTop = () => RZ + RB * .6;
const condU = (w: number, t: number) => { const a = condTop(), b = zFl(t); return .35 * Math.sin(Math.PI * clamp((w - a) / (b - a))); };
const CW = .24, FW = .55;
/** the feeder: up from below the slab into the reservoir's underside */
const feedPts = (t: number): [number, number][] => { const [, rb] = resAB(t), top = RZ - rb * .55, out: [number, number][] = []; for (let i = 0; i <= 12; i++) { const k = i / 12, w = lerp(-D - 2.5, top, k); out.push([lerp(-5.5, -1.2, Math.sqrt(k)), w]); } return out; };
/** the magnified parcel's path: in the reservoir (0), up the conduit, near the vent (1) */
function parcel(s: number, t: number): V3 {
  if (s <= .12) { const k = s / .12; return [lerp(-1.2, condU(condTop() + .2, t), k), V1, lerp(RZ + .1, condTop() + .2, k)]; }
  const w = lerp(condTop() + .2, zFl(t) - .7, (s - .12) / .88);
  return [condU(w, t), V1, w];
}

/* ================= colours (roles and tokens only) ================= */
const MAG = () => col('power', 'face', 'lit');
/** the first candidate that keeps `min` contrast against every background it crosses (with a margin over 3:1) */
function pick(cands: string[], bgs: string[], min = 3.4) {
  for (const c of cands) if (c && c.startsWith('#') && bgs.every(b => K.contrast(c, b) >= min)) return c;
  const worst = (c: string) => Math.min(...bgs.map(b => K.contrast(c, b)));
  return cands.reduce((a, b) => (worst(b) > worst(a) ? b : a));
}
const worstOf = (c: string, bgs: string[]) => bgs.reduce((a, b) => (K.contrast(c, b) < K.contrast(c, a) ? b : a));
/** dark marks on the glowing magma (flow dashes, dissolved gas, bubble rims) */
const onMag = () => pick([col('power', 'face'), page().bg, page().ink, col('power', 'stroke')], [MAG()]);

/* ================= the world ================= */
type WS = {
  plumb?: number; lit?: 'res' | 'cond' | 'feed' | 'vent' | 'all'; gauge?: number; gaugeLit?: boolean; feedLive?: boolean; condLive?: boolean;
  /** the ground's rest line (dashed) and the lifted sliver above it, 0..1 */
  rest?: number;
  extra?: (c: Cam) => string;
};
const restWS = (): WS => ({ plumb: 1 });
/** comets riding a screen polyline (flow inside the conduit and the feeder) */
function comets(S: number[][], phase: number, colr: string, op: number, n = 3, len = .12, w = 2.2 * SW) {
  let s = '';
  for (let k = 0; k < n; k++) {
    const b = ((phase + k / n) % 1 + 1) % 1, a = Math.max(0, b - len), f = Math.min(1, b / .1, (1 - b) / .1);
    const P = K.subPath(S, a, b);
    if (P.length > 1 && f > 0) s += pathEl(P, colr, w, { op: op * f });
  }
  return s;
}
function draw(v: View, t: number) {
  const c = v.cam, ws: WS = v.ws || restWS();
  K.setLOD(c.k);
  const S = (q: V3) => scr(c, q);
  const zr = zRim(t), zf = zFl(t), N = 40;
  const us = Array.from({ length: N + 1 }, (_, i) => U0 + (U1 - U0) * i / N);
  const prof = (u: number) => (Math.abs(u) < RC ? zr : zTop(u, V1, t));
  let s = '';
  // the summit's top surface (the crater is drawn over it)
  const top: V3[] = [];
  us.forEach(u => top.push([u, V1, prof(u)]));
  for (let i = 1; i <= 12; i++) { const vv = V1 + (V0 - V1) * i / 12; top.push([U1, vv, zTop(U1, vv, t)]); }
  us.slice().reverse().forEach(u => top.push([u, V0, zTop(u, V0, t)]));
  for (let i = 11; i >= 1; i--) { const vv = V1 + (V0 - V1) * i / 12; top.push([U0, vv, zTop(U0, vv, t)]); }
  s += K.em([K.poly(top.map(K.proj), 'face', 'stroke', 1.1)], c, 'ground');
  // faint contour rings on the dome so its shape reads (back half only: the front is the section)
  const ringsW = [.6, 1.2];
  ringsW.forEach(h => {
    const pts: number[][] = [];
    for (let i = 0; i <= 48; i++) {
      const a = Math.PI * i / 48, dir = [Math.cos(a), -Math.sin(a)];
      let lo = RC + .1, hi = 40; for (let j = 0; j < 30; j++) { const m = (lo + hi) / 2; if (zTop(dir[0] * m, dir[1] * m, t) > h) lo = m; else hi = m; }
      const u = dir[0] * lo, vv = dir[1] * lo; if (u < U0 || u > U1 || vv < V0) continue; pts.push(S([u, vv, h]));
    }
    s += pathEl(pts, col('ground', 'stroke'), 1.0 * SW, { dash: '4 7', op: .35 });
  });
  // the crater (its back half): the pit, the walls that face the eye, the flat floor, the vent
  const rim = (a: number): V3 => [RC * Math.cos(a), -RC * Math.sin(a), zr], flo = (a: number): V3 => [RF * Math.cos(a), -RF * Math.sin(a), zf];
  const AS = Array.from({ length: 37 }, (_, i) => Math.PI * i / 36);
  s += K.em([K.poly(AS.map(a => K.proj(rim(a))), 'mid', 'stroke', 1.1)], c, 'ground');
  s += K.em([K.poly(AS.map(a => K.proj(flo(a))), 'mid', 'stroke', .9)], c, 'ground');
  const vis = AS.filter(a => -Math.cos(a) * CD + Math.sin(a) * CD + (RC - RF) > 0);
  if (vis.length > 1) s += K.em([K.poly(vis.map(a => K.proj(rim(a))).concat(vis.slice().reverse().map(a => K.proj(flo(a)))), 'shade', 'stroke', 1.1)], c, 'ground');
  // the vent: a glowing mouth on the floor (brighter while the fountain runs)
  const ventPts = Array.from({ length: 25 }, (_, i) => { const a = Math.PI * i / 24; return K.proj([.5 * Math.cos(a), -.5 * Math.sin(a), zf + .01]); });
  const vop = (ws.plumb ?? 1) > 0 || fK(t) > .01 ? 1 : 0;
  if (vop) s += K.em([K.poly(ventPts, 'face', 'stroke', 1.1)], c, 'power', 'lit');
  // the tiltmeter on the rim: a post and its head (schematic: the dial is drawn in the overlay)
  const tz = zTop(TM[0], TM[1], t);
  s += K.em([...K.box(TM[0] - .09, TM[1] - .09, tz, .18, .18, .42, { top: 'face' }), ...K.box(TM[0] - .16, TM[1] - .16, tz + .42, .32, .32, .14, { top: 'face' })], c, 'structure', ws.gaugeLit ? 'lit' : 'normal');
  // the near section face (v = 0, through the vent's axis) and the end (u = U1): the inside of the volcano
  const face: [number, number][] = [[U0, -D], [U1, -D]];
  for (let i = N; i >= 0; i--) { const u = us[i]; if (u >= RC) face.push([u, zTop(u, V1, t)]); }
  face.push([RC, zr], [RF, zf], [-RF, zf], [-RC, zr]);
  for (let i = N; i >= 0; i--) { const u = U0 + (U1 - U0) * (N - i) / N; if (u <= -RC) face.push([u, zTop(u, V1, t)]); }
  const endF: V3[] = [[U1, V1, -D], [U1, V0, -D]];
  for (let i = 12; i >= 0; i--) { const vv = V1 + (V0 - V1) * i / 12; endF.push([U1, vv, zTop(U1, vv, t)]); }
  s += K.em([K.poly(face.map(([u, w]) => K.proj([u, V1, w])), 'mid', 'stroke', 1.1), K.poly(endF.map(K.proj), 'shade', 'stroke', 1.1)], c, 'ground');
  // layers of old lava flows: lines under the summit on the section and round the end
  const st = col('ground', 'stroke');
  [1.6, 3.2, 5.2, 7.6, 10.4].forEach(d => {
    const pts = us.filter(u => Math.abs(u) > RC + .2 || zTop(u, V1, t) - d < zf - .25).map(u => [u, zTop(u, V1, t) - d]);
    // split where the crater cuts the layer
    let run: number[][] = [];
    const flush = () => { if (run.length > 1) s += pathEl(run, st, 1.0 * SW, { dash: '4 7', op: .32 }); run = []; };
    let prevU = -99;
    pts.forEach(([u, w]) => { if (u - prevU > (U1 - U0) / N + .01) flush(); run.push(S([u, V1 + .01, w])); prevU = u; });
    flush();
    const e: number[][] = []; for (let i = 0; i <= 12; i++) { const vv = V1 + (V0 - V1) * i / 12; e.push(S([U1 + .01, vv, zTop(U1, vv, t) - d])); }
    s += pathEl(e, st, 1.0 * SW, { dash: '4 7', op: .32 });
  });
  [-21, -26].forEach(w => { s += pathEl([S([U0, V1 + .01, w]), S([U1, V1 + .01, w]), S([U1 + .01, V0, w])], st, 1.0 * SW, { dash: '4 7', op: .25 }); });
  // the ground at rest: a dashed line along the section's top edge, the lifted sliver above it tinted (BULGE EXAGGERATED)
  const rop = ws.rest ?? 0;
  if (rop > .003) {
    const PG = page(), sNow = sK(t), uu: number[] = [];
    for (let u = -11; u <= 11.001; u += .25) uu.push(u);
    uu.push(-RC, -RF, RF, RC); uu.sort((a, b) => a - b);
    const cur = uu.map(u => S([u, V1 + .01, profS(u, sNow)])), rest = uu.map(u => S([u, V1 + .01, profS(u, 0)]));
    const restC = pick([PG.ink, PG.muted], [col('ground', 'mid'), col('ground', 'face'), col('ground', 'shade'), PG.bg]);
    s += pathEl(cur.concat(rest.slice().reverse()), 'none', 1, { close: true, fill: PG.muted, fop: .26, op: rop });
    s += pathEl(rest, restC, 1.8 * SW, { dash: '8 6', op: rop * .95 });
    K.mark('rest-level', restC, rop * .95, worstOf(restC, [col('ground', 'mid'), col('ground', 'face'), col('ground', 'shade')]));
  }
  // the plumbing on the section face (SCHEMATIC): the feeder, the reservoir and its glow, the conduit
  const pop = ws.plumb ?? 0, lit = ws.lit, mag = MAG(), flowC = onMag();
  if (pop > .003) {
    const [ra, rb] = resAB(t);
    const P2 = (u: number, w: number) => K.proj([u, V1 + .02, w]);
    const ell = (k: number) => Array.from({ length: 64 }, (_, i) => { const a = 2 * Math.PI * i / 64; return P2(ra * k * Math.cos(a), RZ + rb * k * Math.sin(a)); });
    // a soft glow round the lens
    s += K.em([K.poly(ell(1.35), 'face', null as any)], c, 'power', 'lit', { op: pop * .22 });
    s += K.em([K.poly(ell(1.15), 'face', null as any)], c, 'power', 'lit', { op: pop * .3 });
    // the feeder (and its ghost below the slab)
    const fp = feedPts(t), band = (pts: [number, number][], hw: number) => { const L: number[][] = [], R: number[][] = []; pts.forEach(([u, w]) => { L.push(P2(u - hw, w)); R.push(P2(u + hw, w)); }); return L.concat(R.reverse()); };
    const inSlab = fp.filter(([, w]) => w >= -D), below = fp.filter(([, w]) => w <= -D + .3);
    s += K.em([K.poly(band(inSlab, FW), 'face', lit === 'feed' || lit === 'all' ? 'accent' : 'stroke', lit === 'feed' ? 2.4 : 1.2)], c, 'power', 'lit', { op: pop });
    if (below.length > 1) [-FW, FW].forEach(o => { s += pathEl(below.map(([u, w]) => S([u + o, V1, w])), col('power', 'stroke'), 1.3 * SW, { dash: K.DASH, op: pop * .8 }); });
    // the reservoir lens
    s += K.em([K.poly(ell(1), 'face', lit === 'res' || lit === 'all' ? 'accent' : 'stroke', lit === 'res' ? 2.6 : 1.4)], c, 'power', 'lit', { op: pop });
    // the conduit up to the vent
    const ws2: [number, number][] = []; for (let i = 0; i <= 24; i++) { const w = lerp(condTop() - .3, zf + .02, i / 24); ws2.push([condU(w, t), w]); }
    s += K.em([K.poly(band(ws2, CW), 'face', lit === 'cond' || lit === 'all' ? 'accent' : 'stroke', lit === 'cond' ? 2.4 : 1.1)], c, 'power', 'lit', { op: pop });
    // flow: dark dashes riding up the feeder and the conduit (faster while the fountain runs)
    const fl = fdK(t), ff = fK(t);
    if (pop > .5) {
      const fS = fp.filter(([, w]) => w >= -D).map(([u, w]) => S([u, V1 + .03, w]));
      s += comets(fS, t * (.05 + .12 * fl), flowC, Math.min(1, pop * (.45 + .55 * fl)), 3, .1, 2.0 * SW);
      if (fl > .9 && ws.feedLive) K.mark('feeder-flow', flowC, 1, mag);
      const cS = ws2.map(([u, w]) => S([u, V1 + .03, w]));
      s += comets(cS, t * (.04 + .5 * ff), flowC, Math.min(1, pop * (.45 + .55 * Math.max(ff, ws.condLive ? 1 : 0))), 3, .12, 1.6 * SW);
      if ((ff > .9 || ws.condLive) && pop > .9) K.mark('conduit-flow', flowC, 1, mag);
    }
  }
  // the gas plume (always drifting downwind: the vent degasses between fountains too) and the fountain
  s += plume(c, t);
  s += fountain(c, t);
  if (ws.extra) s += ws.extra(c);
  // the beat's action: the reservoir and the summit swelling or sinking, or the fountain climbing
  for (const k of ['recharge', 'drain', 'reset'] as const) if (inAct(k, t)) K.action('reservoir', c, [[-RA * 1.2, V1, RZ - RB * 2], [RA * 1.2, V1, RZ - RB * 2], [-RA * 1.2, V1, RZ + RB * 2], [-7, -7, 2.6], [7, -7, 2.6], [7, 0, 2.6], [-7, 0, 2.6]]);
  if (inAct('fountain', t)) K.action('fountain', c, [[-1, -.3, zf], [1.4, -.3, zf], [-1, -.3, zf + HF + .3], [1.4, -.3, zf + HF + .3]]);
  return s;
}

/* ---------- the fountain: clots launched from the vent, rebuilt from their launch phase every frame ---------- */
const NC = 120, PER = 13.6;                 // a clot's longest flight: 2 v0 / g at 220 m
const CL = (() => { const r = K.rng(11); return Array.from({ length: NC }, (_, i) => ({ ph: (i + r() * .6) / NC, h: .5 + .5 * Math.sqrt(r()), du: r() - .5, dv: r(), sz: r() })); })();
const JET: [number, number] = [0, -.25];
function fountain(c: Cam, t: number) {
  const zf = zFl(t), PG = page(), hot = live('power');
  const bgs = [PG.bg, col('ground', 'mid'), col('ground', 'shade'), col('ground', 'face'), col('air', 'face')];
  const hotOk = bgs.every(b => K.contrast(hot, b) >= 3.4);
  const rimC = hotOk ? '' : pick([col('power', 'stroke'), PG.ink], bgs);
  const cinder = pick([PG.muted, col('ground', 'stroke'), PG.ink], bgs);
  let s = '', nHot = 0, nCin = 0;
  const r0 = clamp(.08 * c.k, 2.4, 8) * A(1, 1.15);
  // the column's core: the jet as the vent delivers it now (it stops at once when the tap closes), in a soft glow
  const F = fK(t);
  if (F > .02) {
    const hc = HF * F * .97, core = (k: number) => { const pts: number[][] = [], wv = (h: number) => lerp(.34, .03, Math.pow(h / Math.max(.01, hc), 1.4)) * k; for (let i = 0; i <= 12; i++) { const h = hc * i / 12; pts.push(scr(c, [JET[0] - wv(h) + .08 * h * h, JET[1], zf + h])); } for (let i = 12; i >= 0; i--) { const h = hc * i / 12; pts.push(scr(c, [JET[0] + wv(h) + .08 * h * h, JET[1], zf + h])); } return pts; };
    const on = clamp(F * 4);
    s += pathEl(core(2.6), 'none', 1, { close: true, fill: MAG(), fop: .16, op: on * .9 }) + pathEl(core(1.7), 'none', 1, { close: true, fill: MAG(), fop: .3, op: on * .9 });
    s += pathEl(core(1), col('power', 'stroke'), 1.2 * SW, { close: true, fill: MAG(), op: on });
  }
  CL.forEach(cl => {
    const age = ((t - cl.ph * PER) % PER + PER) % PER, tl = t - age, Fl = fK(tl);
    if (Fl < .03) return;
    const v0 = Math.sqrt(2 * G * HF * Fl * cl.h), z = v0 * age - G * age * age / 2;
    if (z < 0) return;
    const ap = v0 / G, after = Math.max(0, age - ap);
    const q: V3 = [JET[0] + cl.du * .2 * v0 * age + .07 * after, JET[1] - cl.dv * .1 * v0 * age, zf + z];
    const p = scr(c, q), cool = age > ap * 1.25;
    const r = r0 * (cool ? .75 : 1) * (.8 + .4 * cl.sz);
    if (cool) { s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(r)}" fill="${cinder}"/>`; nCin++; }
    else { s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(r)}" fill="${hot}"${rimC ? ` stroke="${rimC}" stroke-width="1.6"` : ''}/>`; nHot++; }
  });
  if (nHot > 3) K.mark('clots', hotOk ? hot : rimC, 1, worstOf(hotOk ? hot : rimC, bgs));
  if (nCin > 3) K.mark('cinders', cinder, 1, worstOf(cinder, bgs));
  if (nHot + nCin > 0 || F > .02) K.moving('fountain', c, [[-1.2, -.3, zf], [1.8, -.3, zf], [-1.2, -.3, zf + HF + .2], [1.8, -.3, zf + HF + .2]]);
  return s;
}

/* ---------- the gas plume: soft puffs rising from the vent and drifting downwind ---------- */
function plume(c: Cam, t: number) {
  const PL = plK(t), zf = zFl(t), n = 16, Pp = 12, haze = page().muted;
  let top = zf, s = '';
  for (let i = 0; i < n; i++) {
    const k = ((t / Pp + i / n) % 1 + 1) % 1, grow = Math.min(1, k / .1) * Math.min(1, (1 - k) / .35);
    if (grow <= .02) continue;
    const h = zf + 1.0 + (1.8 + 3.6 * PL) * k, r = (.35 + 1.3 * k) * (.45 + .55 * PL);
    const q: V3 = [.25 + (1.2 + 2.8 * PL) * Math.pow(k, 1.3), -.7 - .4 * k, h], p = scr(c, q);
    s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(r * c.k * 1.2247)}" fill="${haze}"${K.opAttr((.06 + .09 * PL) * grow)}/>`;
    if (grow > .4) top = Math.max(top, h + r * .8);
  }
  if (!s) return '';
  K.moving('plume', c, [[-.6, -.8, zf + 1], [4.6, -.8, zf + 1], [-.6, -.8, top], [4.6, -.8, top]]);
  return s;
}

/* ---------- the tiltmeter's dial (an instrument readout, drawn at a fixed screen size above the post) ---------- */
/** where the dial sits (screen px) whatever its opacity: above the post's head */
function dialAt(c: Cam, t: number, big = false) {
  const tz = zTop(TM[0], TM[1], t), p = scr(c, [TM[0], TM[1], tz + .56]), R = big ? A(66, 76) : A(50, 58);
  return { p, R, ctr: [p[0], p[1] - R - 10] as [number, number] };
}
/** a 9:16 caption's anchor on the dial's rim (3 o'clock): the vertical leader from the top band just meets the dial */
const dialRim = (c: Cam, t: number, big = false): [number, number] => { const d = dialAt(c, t, big); return [d.ctr[0] + d.R - 1, d.ctr[1]]; };
function gauge(c: Cam, t: number, op: number, lit: boolean, big = false) {
  if (op <= .003) return { svg: '', ctr: [0, 0] as [number, number], R: 0, scale: [0, 0] as [number, number] };
  const PG = page(), { p, R, ctr } = dialAt(c, t, big);
  const ang = (x: number) => (-90 - 60 * x) * Math.PI / 180;           // 0 level (up), 1 tipped fully outward (left)
  const pt = (a: number, r: number) => [ctr[0] + r * Math.cos(a), ctr[1] + r * Math.sin(a)];
  const needle = lit ? live('structure') : PG.ink, ncol = K.contrast(needle, PG.surface) >= 3.4 ? needle : PG.ink;
  let s = `<g opacity="${op.toFixed(3)}">`;
  s += pathEl([p, [ctr[0], ctr[1] + R]], PG.muted, 1.6);
  s += `<circle cx="${f1(ctr[0])}" cy="${f1(ctr[1])}" r="${f1(R)}" fill="${PG.surface}" stroke="${accent('structure')}" stroke-width="2"/>`;
  s += pathEl(K.arcPts(ctr[0], ctr[1], R * .78, ang(1.05), ang(-.35), 32), PG.muted, 1.6);
  for (let i = -1; i <= 4; i++) { const a = ang(i / 4), w = i === 0 ? 2.6 : 1.4; s += pathEl([pt(a, R * .66), pt(a, R * (i === 0 ? .92 : .86))], i === 0 ? PG.ink : PG.muted, w); }
  const a = ang(clamp(sK(t), -.2, 1.05));
  s += pathEl([ctr, pt(a, R * .8)], ncol, 3.2) + `<circle cx="${f1(ctr[0])}" cy="${f1(ctr[1])}" r="4.5" fill="${ncol}"/>`;
  s += `</g>`;
  K.mark('tilt-needle', ncol, op, PG.surface);
  K.keepClear('dial', [[ctr[0] - R, ctr[1] - R], [ctr[0] + R, ctr[1] + R]], op, 2);
  return { svg: s, ctr, R, scale: pt(ang(.5), R * .78) as [number, number] };
}

/* ---------- the magnifier: a parcel of magma, its gas dissolved, nucleating, growing, merging into foam ---------- */
const SITES = (() => { const r = K.rng(5), out: { x: number; y: number; n: number; g: number; dot: boolean }[] = []; for (let i = 0; i < 90; i++) out.push({ x: r() * 2 - 1, y: r() * 2 - 1, n: r() * .85, g: r(), dot: i >= 44 }); return out; })();
function magma(C: number[], R: number, t: number) {
  const g = gsK(t), ph = GPH(t), mag = MAG(), out = onMag(), gas = page().surface;
  let s = `<circle cx="${f1(C[0])}" cy="${f1(C[1])}" r="${f1(R + 2)}" fill="${mag}"/>`;
  const pos = (st: { x: number; y: number }, j: number) => {
    const y = ((st.y + 1 - ph * 2) % 2 + 2) % 2 - 1;
    return [C[0] + R * (st.x + .015 * Math.sin(t * 3 + j)), C[1] + R * (y + .015 * Math.cos(t * 2.6 + j * 1.7))];
  };
  // dissolved gas: dots, fading as the gas comes out of solution
  const dop = clamp(1 - g * 1.2);
  if (dop > .01) SITES.forEach((st, j) => { const p = pos(st, j); s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(R * .013 + 1.3)}" fill="${out}"${K.opAttr(dop)}/>`; });
  // bubbles: nucleate (g 0..1), grow and merge into foam (g 1..2): rims first, then the gas, so touching bubbles merge
  const bs: { p: number[]; r: number }[] = [];
  SITES.forEach((st, j) => {
    if (st.dot) return;
    const born = clamp((g - st.n) * 3), grow = clamp(g - 1);
    const r = R * (born * (.055 + .03 * st.g) + grow * (.06 + .08 * st.g));
    if (r > .5) bs.push({ p: pos(st, j), r });
  });
  if (bs.length) {
    s += bs.map(b => `<circle cx="${f1(b.p[0])}" cy="${f1(b.p[1])}" r="${f1(b.r + 1.6)}" fill="${out}"/>`).join('');
    s += bs.map(b => `<circle cx="${f1(b.p[0])}" cy="${f1(b.p[1])}" r="${f1(Math.max(.2, b.r - 1.2))}" fill="${gas}"/>`).join('');
  }
  // the rise: chevrons up the bubble's left edge, as fast as the parcel climbs
  K.mark('gas', out, 1, mag);
  return s;
}

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const C = {
  /** the whole block, the fountain and its plume */
  wide: () => A(cam(12.5, [0, -12, -14], 600, 600), cam(13.6, [0, -12, -14], 470, 1010)),
  /** the section face: the plumbing from the feeder to the vent */
  sect: () => A(cam(17, [0, V1, -13], 560, 560), cam(14, [0, V1, -15], 700, 1150)),
  /** the tiltmeter on the rim, close (sw: the swell the beat is framed for) */
  tilt: (sw = .81) => A(cam(78, [TM[0] + .6, TM[1], 1.4 + LIFT(sw)], 640, 640), cam(70, [TM[0] + .6, TM[1], 1.4 + LIFT(sw)], 470, 1170)),
  /** the conduit and the reservoir, room for the magnifier */
  gas: () => A(cam(26, [0, V1, -8], 470, 560), cam(24, [0, V1, -8], 300, 1130)),
  /** the crater close: the fountain and its plume */
  fnt: (sw = 1) => A(cam(92, [.6, -.4, 2.2 + LIFT(sw)], 560, 640), cam(80, [.6, -.4, 2.2 + LIFT(sw)], 470, 1200)),
  /** the summit and the reservoir together: the gauge and the lens */
  drain: () => A(cam(25, [0, V1, -6.5], 560, 580), cam(20, [-1, V1, -6.5], 470, 1100)),
  /** the summit, the crater and the fountain with its plume, the top of the section under them */
  summit: (sw = .08) => A(cam(46, [.5, -1.5, 1 + LIFT(sw)], 620, 620), cam(58, [.5, -1.5, 1 + LIFT(sw)], 450, 1150)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
/** a 16:9 side caption on a part that rides the swelling ground: the leader follows the part, the plate stays put at
 *  the height the part has at swell sw (the shift cancels the anchor's rise) */
const capRide = (now: [number, number], still: [number, number], side: 'left' | 'right', o: { x?: number; shift?: number } = {}) => capH(now, side, { ...o, shift: (o.shift ?? 0) + still[1] - now[1] });
const P = (c: Cam, q: V3) => scr(c, q) as [number, number];

/* ---------- the tags: SCHEMATIC (carried from the beat that opens the section to the end), TIME-LAPSE while the
 * reservoir fills or empties; 16:9 bottom left, 9:16 bottom left (the time-lapse one row above) ---------- */
const SCH = { id: 'sch', text: 'SCHEMATIC · BULGE EXAGGERATED', phase: 'reveal' as const, at: .3, until: 'keep' as const };
const schTag = (b: Clock, t: number) => { if (!has(b, 'sch') || t >= b.b) return ''; const p = A([K.FR.safe.x0 + 4, 930], [K.FR.safe.x0 + 4, 1468]); return K.tagItem(b, 'sch', t, p[0], p[1], 'start'); };
const TLD = (until: 'keep' | 'beat' | 'read') => ({ id: 'tld', text: 'TIME-LAPSE: days in seconds', phase: 'reveal' as const, at: .3, until });
const TLH = { id: 'tlh', text: 'TIME-LAPSE: hours in seconds', phase: 'reveal' as const, at: .3, until: 'beat' as const };
/** the tiltmeter is drawn far over size: NOT TO SCALE while the to-scale fountain and its dimension are on screen (the
 *  time-lapse tag's place: no beat carries both) */
const NTS = { id: 'nts', text: 'TILTMETER NOT TO SCALE', phase: 'reveal' as const, at: .3, until: 'beat' as const };
const tlTag = (b: Clock, id: string, t: number) => { if (!has(b, id) || t >= b.b) return ''; const p = A([K.FR.safe.x0 + 520, 930], [K.FR.safe.x0 + 4, 1408]); return K.tagItem(b, id, t, p[0], p[1], 'start'); };
/** the plumbing is opened once the inside beat has run */
const plumbOf = (b: Clock, t: number) => (b.id === 'site' ? 0 : b.id === 'inside' ? b.reveal(t) : 1);
/** the ground's rest line: it appears with its label in recharge and stays through the beats where the ground moves */
const REST_BEATS = new Set(['recharge', 'tilt', 'drain', 'reset', 'r-charge', 'r-cycle', 'hold']);
const restOf = (b: Clock, t: number) => {
  const inn = b.id === 'recharge' ? (has(b, 'rest') ? seg(t, b.at('rest') - .4, b.at('rest') + .2) : b.live(t, .6)) : b.prev && REST_BEATS.has(b.prev.id) ? 1 : seg(t, b.a, b.a + .8);
  return inn * (b.next && !REST_BEATS.has(b.next.id) ? 1 - seg(t, b.b - .6, b.b) : 1);
};

/* ---------- the magnifier bubble per aspect ---------- */
const BUB = () => A({ c: [1230, 380], r: 210 }, { c: [690, 1010], r: 200 });
const R1 = 20;
function magBubble(b: Clock, t: number, c: Cam, t0: number, leaving: number, chip: string | undefined, chipOp: number) {
  const B = BUB(), src = scr(c, parcel(srcK(t), t));
  const tp = A([B.c[0] + B.r + 16, B.c[1] - B.r * .62], [B.c[0] + B.r * .9, B.c[1] - B.r * .95]), tag = chip && chipOp > .003 ? K.tagItem(b, 'mag', t, tp[0], tp[1], A('start', 'middle') as any, chipOp) : '';   // beside the disc (16:9) or above it (9:16), never on the foam it labels (9:16: off its upper-right rim, clear of the caption band's leader and the zoom cone)
  return K.bubble({ src, r1: R1, c: B.c, r2: B.r, acc: accent('power'), inner: () => magma(B.c, B.r, t) }, t - t0, leaving) + tag;
}

/** a label on the magnified magma: the plate right of the bubble (16:9) or under it (9:16), the leader from the point
 *  (bubble fractions) straight out of the bubble */
function gasLabel(b: Clock, id: string, t: number, f: [number, number], op = 1) {
  const B = BUB(), p = [B.c[0] + B.r * f[0], B.c[1] + B.r * f[1]];
  return K.label(b, id, t, p, A([B.c[0] + B.r + 46, p[1]], [B.c[0] + B.r * .45, B.c[1] + B.r + 84]), A('start', 'middle') as any, op);
}
/** the gas beats' caption: 16:9 under the bubble, 9:16 the top band, its leader from the bubble's rim */
const gasCap = () => { const B = BUB(); return A(capH([B.c[0], B.c[1] + B.r], 'down', { y: B.c[1] + B.r + 56 }), capV([B.c[0], B.c[1] - B.r], 'top')); };

/* ================= the beat library ================= */
const beats: Record<string, BeatDef> = {
  /* 01 a summit volcano throws a fountain of glowing lava, then it stops */
  site: {
    acc: 'power', text: 'A volcano\'s glowing lava fountain can rise hundreds of metres for hours, then weaken and abruptly stop, like a tap closing.',
    short: 'A volcano\'s lava fountain can rise hundreds of metres for hours, then weaken and abruptly stop, like a tap closing.',
    shot: () => C.summit(.08),
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { plumb: 0 };
      const an = P(c, [RC, V1, zRim(t)]);
      // 9:16: the leader comes down beside the jet and ends at its foot, the vent (still while the jet dies)
      return { level: 'L1', cam: c, ws, cap: A(capH(an, 'right', { x: 1180 }), capV(P(c, [JET[0] - .45, JET[1], zFl(t) + .05]), 'top')) };
    },
  },
  /* 02 slice it open: the reservoir, the conduit, the vent */
  inside: {
    acc: 'power', text: 'Slice it open: a magma reservoir 1 to 2 km down, and a conduit up to a vent in the crater floor.',
    short: 'Inside: a magma reservoir 1 to 2 km down, and a conduit up to a vent in the crater floor.',
    shot: C.sect, reveal: 1.2,
    items: [SCH, { id: 'res', text: 'MAGMA RESERVOIR', at: 1.4 }, { id: 'cond', text: 'CONDUIT', at: 2.9 }, { id: 'vent', text: 'VENT', at: 4.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { plumb: plumbOf(b, t) };
      ws.lit = t > b.at('res') - .4 && t < b.at('cond') - .4 ? 'res' : t >= b.at('cond') - .4 && t < b.at('vent') - .4 ? 'cond' : t >= b.at('vent') - .4 && t < b.readEnd ? 'vent' : undefined;
      let over = schTag(b, t);
      const [ra] = resAB(t);
      const rp = P(c, [-ra, V1, RZ]);
      over += K.label(b, 'res', t, rp, A([rp[0] - 60, rp[1]], [440, rp[1]]), 'end');
      const cw = -6.5, cp = P(c, [condU(cw, t) - CW, V1, cw]);
      over += K.label(b, 'cond', t, cp, A([cp[0] - 240, cp[1]], [440, cp[1]]), 'end');
      const vp = P(c, [-.3, -.2, zFl(t) + .02]);
      over += K.label(b, 'vent', t, vp, A([vp[0] + 60, vp[1] - 165], [440, vp[1]]), A('start', 'end') as any);
      const an = P(c, [RA, V1, RZ]);
      return { level: 'L1', cam: c, ws, over, cap: A(capH(an, 'right', { x: 1180 }), capV(P(c, [RA * .96, V1, RZ]), 'top')) };
    },
  },
  /* 03 recharge: fresh magma rises up the feeder; the reservoir swells (the ACTION) */
  recharge: {
    acc: 'power', text: 'Fresh magma rises from deeper down into the reservoir, which swells as the pressure builds.',
    shot: C.sect,
    items: [SCH, TLD('keep'), { id: 'feed', text: 'FEEDER', at: 1.4 }, { id: 'rest', text: 'GROUND AT REST', at: 2.9 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { plumb: 1, feedLive: b.capUp(t), rest: restOf(b, t) };
      ws.lit = b.capUp(t) ? (t < (has(b, 'feed') ? b.at('feed') + 1 : b.textAt) ? 'feed' : 'res') : undefined;
      let over = schTag(b, t) + tlTag(b, 'tld', t);
      const fp = feedPts(t)[1], pp = P(c, [fp[0] - FW, V1, fp[1]]);
      over += K.label(b, 'feed', t, pp, [pp[0] - A(150, 110), pp[1]], 'end');
      // the rest line's label: on the dashed line (still: the ground lifts off it), 16:9 up right, 9:16 out left
      const ru = A(7, -6.5), rp = P(c, [ru, V1 + .01, profS(ru, 0)]);
      over += K.label(b, 'rest', t, rp, A([rp[0] + 70, rp[1] - 120], [440, rp[1] - 70]), A('start', 'end') as any);
      const an = P(c, [RA, V1, RZ]);
      return { level: 'L1', cam: c, ws, over, cap: A(capH(an, 'right', { x: 1180 }), capV(P(c, [RA * .96, V1, RZ]), 'top')) };
    },
  },
  /* 04 the ground bulges slightly; the tiltmeter near the summit (drawn by the rim) tips outward (microradians: the volcano's pressure gauge) */
  tilt: {
    acc: 'structure', text: 'The ground bulges slightly. A tiltmeter near the summit tips by millionths of a radian: the volcano\'s pressure gauge.',
    short: 'The ground bulges slightly. A tiltmeter near the summit tips by millionths of a radian: a pressure gauge.',
    shot: () => C.tilt(.81),
    items: [SCH, TLD('read'), { id: 'urad', text: 'MICRORADIANS', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { plumb: 1, gaugeLit: b.capUp(t), rest: restOf(b, t) };
      const g = gauge(c, t, b.live(t, .5) * (1 - seg(t, b.readEnd, b.readEnd + .5)), b.capUp(t), true);
      let over = g.svg + schTag(b, t) + tlTag(b, 'tld', t);
      const sp = g.scale;
      over += K.label(b, 'urad', t, sp, [sp[0] - A(120, 70), sp[1] - A(90, 120)], 'end');
      const an = P(c, [TM[0] + .2, TM[1], zTop(TM[0], TM[1], t) + .2]), st = P(c, [TM[0] + .2, TM[1], zTopS(TM[0], TM[1], .81) + .2]);
      // 16:9: the leader rides the post as the ground lifts it (the plate stays put); 9:16: it ends on the dial's rim
      return { level: 'L1', cam: c, ws, over, cap: A(capRide(an, st, 'right', { x: 1180 }), capV(dialRim(c, t, true), 'top')) };
    },
  },
  /* 05 the fizz: in the reservoir the gas is dissolved under pressure (the magnifier opens on a parcel of magma) */
  fizz: {
    acc: 'power', text: 'Deep down, magma holds a little water, carbon dioxide and sulfur gas, dissolved under pressure like fizz in a sealed bottle.',
    short: 'Deep down, magma holds a little water, carbon dioxide and sulfur gas, dissolved under pressure like bottled fizz.',
    shot: C.gas, reveal: 1.2, push: 0,
    items: [SCH, { id: 'mag', text: 'MAGNIFIED', phase: 'reveal', at: 1.0, until: 'keep' }, { id: 'dis', text: 'DISSOLVED GAS', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { plumb: 1, lit: b.capUp(t) ? 'res' : undefined };
      let over = schTag(b, t) + magBubble(b, t, c, b.revealStart, 0, has(b, 'mag') ? b.txt('mag') : undefined, b.op('mag', t));
      over += gasLabel(b, 'dis', t, [-.15, .3]);
      return { level: 'L1', cam: c, ws, over, cap: gasCap() };
    },
  },
  /* 06 the climb: the weight above drops, the gas comes out as bubbles (the magnifier rides the parcel up the conduit) */
  bubbles: {
    acc: 'power', text: 'As magma climbs the conduit, the weight above it drops and the gas comes out as bubbles.',
    shot: C.gas, reveal: .8, push: 0,
    items: [SCH, { id: 'mag', text: 'MAGNIFIED', phase: 'reveal', until: 'keep' }, { id: 'bub', text: 'GAS BUBBLES', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { plumb: 1, lit: b.capUp(t) ? 'cond' : undefined, condLive: true };
      let over = schTag(b, t) + magBubble(b, t, c, -99, 0, has(b, 'mag') ? b.txt('mag') : undefined, b.op('mag', t));
      over += gasLabel(b, 'bub', t, [.2, .25]);
      return { level: 'L1', cam: c, ws, over, cap: gasCap() };
    },
  },
  /* 07 the foam: bubbles grow and merge, the magma gets lighter and speeds upward (the engine) */
  foam: {
    acc: 'power', text: 'The bubbles keep growing: the magma turns to foam, gets lighter, and the expanding gas drives it up.',
    short: 'As magma rises, the pressure drops: its gas forms bubbles that grow into lighter foam, which the expanding gas drives up.',
    shot: C.gas, reveal: .8, push: 0,
    items: [SCH, { id: 'mag', text: 'MAGNIFIED', phase: 'reveal', until: 'read' }, { id: 'foam', text: 'FOAM', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { plumb: 1, lit: b.capUp(t) ? 'cond' : undefined, condLive: true };
      const leave = b.unreveal(t, .8);
      let over = schTag(b, t) + magBubble(b, t, c, -99, leave, has(b, 'mag') ? b.txt('mag') : undefined, b.op('mag', t));
      over += gasLabel(b, 'foam', t, [.1, .1], 1 - leave);
      return { level: 'L1', cam: c, ws, over, cap: gasCap() };
    },
  },
  /* 08 the fountain: the foam bursts out of the vent and tears into clots (the ACTION: the jet climbs to 220 m) */
  fountain: {
    acc: 'power', text: 'The foam bursts from the vent and tears into glowing clots: most land as lava, small bits cool into cinders.',
    shot: () => C.fnt(1),
    items: [SCH, NTS, { id: 'fnt', text: 'FOUNTAIN', at: 1.4 }, { id: 'plm', text: 'GAS PLUME', at: 2.9 }, { id: 'h220', text: 'about 220 m', at: 9.8 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { plumb: 1, lit: b.capUp(t) ? 'vent' : undefined };
      let over = schTag(b, t) + tlTag(b, 'nts', t);
      const zf = zFl(t), jp = P(c, [JET[0] - .25, JET[1], zf + .25]);
      over += K.label(b, 'fnt', t, jp, A([jp[0] - 220, jp[1]], [jp[0] - 170, jp[1] + 60]), 'end');
      const pp = P(c, [1.2, -.9, zf + 3.6]);
      over += K.label(b, 'plm', t, pp, A([pp[0] + 200, pp[1] - 60], [pp[0] + 60, pp[1] - 140]), A('start', 'middle') as any);
      if (has(b, 'h220')) over += K.dimItem(b, 'h220', t, A([-1.1, .85, zf] as V3, [-.75, .5, zf] as V3), A([-1.1, .85, zf + HF] as V3, [-.75, .5, zf + HF] as V3), [1, -1, 0], c, { anchor: 'end', lx: -16, ly: 7 });   // level with the vent on screen (same u + v as the jet)
      const an = P(c, [RC, V1, zRim(t)]);
      // 9:16: the leader comes down beside the jet and ends at its foot, the vent (still while the jet climbs)
      return { level: 'L1', cam: c, ws, over, cap: A(capH(an, 'right', { x: 1180, shift: 120 }), capV(P(c, [JET[0] - .45, JET[1], zf + .05]), 'top')) };
    },
  },
  /* 09 the drain: the reservoir drains far faster than it refills, the summit sinks, the needle swings back (the ACTION) */
  drain: {
    acc: 'power', text: 'The reservoir drains far faster than it refills: the ground sinks, the tiltmeter swings back.',
    shot: C.drain,
    items: [SCH, TLH],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { plumb: 1, lit: b.capUp(t) ? 'res' : undefined, condLive: true, gaugeLit: b.capUp(t), rest: restOf(b, t) };
      const g = gauge(c, t, b.live(t, .5) * (1 - seg(t, b.readEnd, b.readEnd + .5)), b.capUp(t));
      const over = g.svg + schTag(b, t) + tlTag(b, 'tlh', t);
      const an = P(c, [RA, V1, RZ]);
      // 9:16: the leader ends on the dial's rim (the gauge that swings back; the reservoir is lit under it)
      return { level: 'L1', cam: c, ws, over, cap: A(capH(an, 'right', { x: 1180 }), capV(dialRim(c, t), 'top')) };
    },
  },
  /* 10 the stop: as the pressure drops the fountain weakens, then shuts off abruptly; the plume thins */
  stop: {
    acc: 'power', text: 'As the pressure drops, the fountain weakens, then shuts off abruptly.',
    shot: () => C.fnt(.1),
    items: [SCH],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { plumb: 1, lit: b.capUp(t) ? 'cond' : undefined };
      const an = P(c, [RC, V1, zRim(t)]);
      return { level: 'L1', cam: c, ws, over: schTag(b, t), cap: A(capH(an, 'right', { x: 1180 }), capV(P(c, [-1.5, V1, zRim(t)]), 'top')) };
    },
  },
  /* 11 the reset: the refilling starts at once, the gauge creeps back up (TIME-LAPSE) */
  reset: {
    acc: 'power', text: 'Refilling starts at once and the gauge creeps back up: the cycle usually repeats days or weeks later.',
    short: 'Refilling starts at once and the gauge creeps up: the cycle usually repeats days or weeks later.',
    shot: C.drain,
    items: [SCH, TLD('beat')],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { plumb: 1, lit: b.capUp(t) ? 'feed' : undefined, feedLive: b.capUp(t), gaugeLit: b.capUp(t), rest: restOf(b, t) };
      const g = gauge(c, t, b.live(t, .5) * (b.next && b.next.id === 'hold' ? 1 : 1 - seg(t, b.readEnd, b.readEnd + .5)), b.capUp(t));
      const over = g.svg + schTag(b, t) + tlTag(b, 'tld', t);
      const an = P(c, [RA, V1, RZ]);
      // 9:16: the leader ends on the dial's rim (the gauge that creeps back up)
      return { level: 'L1', cam: c, ws, over, cap: A(capH(an, 'right', { x: 1180 }), capV(dialRim(c, t), 'top')) };
    },
  },
  /* 12 the record: one such fountain (17 October 2026), about 220 m, under six hours */
  record: {
    acc: 'power', text: 'On 17 October 2026, one such fountain reached about 220 m and lasted under six hours.',
    shot: () => C.summit(.7),
    items: [SCH, NTS, { id: 'h220r', text: 'about 220 m', at: 1.4, until: 'beat' }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { plumb: 1 };
      let over = schTag(b, t) + tlTag(b, 'nts', t);
      const zf = zFl(t);
      if (has(b, 'h220r')) over += K.dimItem(b, 'h220r', t, [-1.4, 1.15, zf], [-1.4, 1.15, zf + HF], [1, -1, 0], c, { anchor: 'end', lx: -16, ly: 7 });
      const an = P(c, [RC, V1, zRim(t)]), st = P(c, [RC, V1, zTopS(RC, 0, .7)]);
      return { level: 'L1', cam: c, ws, over, cap: A(capRide(an, st, 'right', { x: 1180 }), capV(P(c, [JET[0] - .45, JET[1], zf + .05]), 'top')) };
    },
  },
  /* recap (long cut): each line reopens its part */
  'r-charge': {
    acc: 'power', text: 'Magma refills a shallow reservoir, and the summit swells.', shot: C.sect, push: 0,
    items: [SCH],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { plumb: 1, lit: b.capUp(t) ? 'res' : undefined, feedLive: b.capUp(t), rest: restOf(b, t) };
      const an = P(c, [RA, V1, RZ]);
      return { level: 'L1', cam: c, ws, over: schTag(b, t), cap: A(capH(an, 'right', { x: 1180 }), capV(P(c, [RA * .96, V1, RZ]), 'top')) };
    },
  },
  'r-gas': {
    acc: 'power', text: 'Rising, it fizzes into foam, and the expanding gas drives it up.', shot: C.gas, push: 0, reveal: 1.0,
    items: [SCH, { id: 'mag', text: 'MAGNIFIED', phase: 'reveal', at: .6, until: 'read' }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { plumb: 1, lit: b.capUp(t) ? 'cond' : undefined, condLive: true };
      const leave = b.unreveal(t, .8);
      const over = schTag(b, t) + magBubble(b, t, c, b.revealStart, leave, has(b, 'mag') ? b.txt('mag') : undefined, b.op('mag', t));
      return { level: 'L1', cam: c, ws, over, cap: gasCap() };
    },
  },
  'r-cycle': {
    acc: 'power', text: 'The fountain releases pressure, stops, and the slow refill begins at once.', shot: C.drain, push: 0,
    items: [SCH],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { plumb: 1, lit: b.capUp(t) ? 'res' : undefined, gaugeLit: b.capUp(t), rest: restOf(b, t) };
      const g = gauge(c, t, b.live(t, .5) * (b.next && b.next.id === 'hold' ? 1 : 1 - seg(t, b.readEnd, b.readEnd + .5)), b.capUp(t));
      const an = P(c, [RA, V1, RZ]);
      return { level: 'L1', cam: c, ws, over: g.svg + schTag(b, t), cap: A(capH(an, 'right', { x: 1180 }), capV(dialRim(c, t), 'top')) };
    },
  },
  /* the final hold: the summit between fountains, the plume drifting, the reservoir refilling */
  hold: {
    acc: 'power', text: '', shot: C.drain, holdCam: true, items: [SCH],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: { plumb: 1, rest: restOf(b, t) }, over: gauge(c, t, 1, false).svg + schTag(b, t) }; },
  },
};

const world: K.World = { slug: 'lava-fountain', title: 'How a lava fountain *fires*', beats, draw, setup };
export default world;
