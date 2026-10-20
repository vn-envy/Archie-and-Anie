/* How El Niño builds in the Pacific: ONE world, opened in place, and its beat library.
 * Level L1: a slab of the equatorial Pacific as the stage tile (60 x 20 units, west at -u, east at +u), the sea a body
 * 12 deep standing for the top ~300 m. NOT TO SCALE: the basin is some 15 000 km long and the depth is exaggerated
 * (the tag stays up on every beat). The front section face and the east end show the warm surface layer (a lighter
 * tone) over the cold deep (a darker tone with faint strata lines, so mono palettes keep the difference by form), the
 * THERMOCLINE as a bold line between them tilting deep in the west and shallow in the east, and the sea surface a
 * little higher in the west (exaggerated). Above the sea, the air to the cloud tops: the trade winds as comets along
 * the surface blowing east to west, the Walker loop as a dashed loop with comets circling in the section plane, a
 * cloud tower over the warm pool with rain under it, cold upwelling as rising comets at the coast (a generic low
 * ridge of land at the east end). A radar altimeter satellite above and a moored buoy with a string of sensors at the
 * front edge for the measuring beat. The Kelvin wave is a smooth bump of the warm layer sliding east along the
 * thermocline (TIME-LAPSE: months in seconds). Every motion is a pure function of the beat clock (setup); every number
 * is in script.md with its source. long.ts and short.ts pick beats from this library; the kit times them. */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A, seg, clamp, inOut, lerp, f1, col, live, accent, page, SW } = K;
const pathEl = K.path;
const REST = .35;
/** a cut may leave an item out of a beat (BeatRef items): draw it only when it is scheduled */
const has = (b: Clock, id: string) => !!b.items[id];

/* ================= the tile (world units; NOT TO SCALE) ================= */
const U0 = -30, U1 = 30, V0 = -10, V1 = 10, D = 12, FL = 1.5;
const xk = (u: number) => clamp((u - U0) / (U1 - U0));
const gauss = (x: number) => Math.exp(-x * x);
const LX0 = -18, LX1 = 4;                 // the Walker loop's rising branch: over the warm pool, then shifted east
const SAT: V3 = [10, -4, 20];
const BU = 16;                            // the moored buoy, at the front edge of the section

/* ================= physics: pure functions of t, keyed to the cut's beats in setup() ================= */
type Key = { t: number; v: number };
const keyed = (keys: Key[], t: number) => {
  if (t <= keys[0].t) return keys[0].v;
  for (let i = 1; i < keys.length; i++) if (t < keys[i].t) { const a = keys[i - 1], b = keys[i]; return lerp(a.v, b.v, inOut(seg(t, a.t, b.t))); }
  return keys[keys.length - 1].v;
};
/** a bulge of the warm layer sliding from x0 to x1 (a Kelvin wave east, a slower wave back west) */
type Run = { t0: number; t1: number; x0: number; x1: number; amp: number; inD: number; hold: number; outD: number; w: number };
let EAST: Key[] = [{ t: 0, v: 0 }], WIND: Key[] = [{ t: 0, v: 1 }], GUST: Key[] = [{ t: 0, v: 0 }], LOOP: Key[] = [{ t: 0, v: LX0 }];
let RUNS: Run[] = [], ACT: Record<string, [number, number]> = {};
let WPH = (t: number) => t * 7;
/** 0 at rest (the thermocline tilted, the east shallow); 1 when the warm water has slid east (flat, the east deep) */
const eastK = (t: number) => keyed(EAST, t);
const windK = (t: number) => keyed(WIND, t);
const gustK = (t: number) => keyed(GUST, t);
const loopX = (t: number) => keyed(LOOP, t);
function runAt(t: number) {
  for (const r of RUNS) if (t >= r.t0 - r.inD && t <= r.t1 + r.hold + r.outD) {
    const k = K.trap(seg(t, r.t0, r.t1));
    return { x: lerp(r.x0, r.x1, k), a: r.amp * seg(t, r.t0 - r.inD, r.t0) * (1 - seg(t, r.t1 + r.hold, r.t1 + r.hold + r.outD)), w: r.w, amp: r.amp, moving: t >= r.t0 - .05 && t <= r.t1 + .05 };
  }
  return null;
}
/** the thermocline's depth under u (negative): tilted at rest (west -8, east -2), flat at -5.6 once the warm water has
 *  slid east; a Kelvin bulge pushes it down, a returning wave lifts it */
function zT(u: number, t: number) {
  let z = lerp(lerp(-8, -2, xk(u)), -5.6, eastK(t));
  const r = runAt(t);
  if (r) z += (r.amp < 0 ? 1.4 : -2.8) * Math.abs(r.a) * gauss((u - r.x) / r.w);
  return Math.max(z, -D + .8);
}
/** the sea surface: higher in the west at rest (exaggerated), higher in the east after the slide; the bulge lifts it */
function zS(u: number, t: number) {
  let z = lerp(2.0 * (1 - xk(u)), .3 + 1.1 * xk(u), eastK(t));
  const r = runAt(t);
  if (r && r.amp > 0) z += .5 * r.a * gauss((u - r.x) / r.w);
  return z;
}
function setup(T: Timeline) {
  const f = (id: string) => T.beats.find(b => b.id === id);
  const E: Key[] = [{ t: 0, v: 0 }], W: Key[] = [{ t: 0, v: 1 }], G: Key[] = [{ t: 0, v: 0 }], L: Key[] = [{ t: 0, v: LX0 }];
  const cur = { e: 0, w: 1, g: 0, l: LX0 };
  const to = (keys: Key[], k: 'e' | 'w' | 'g' | 'l', t0: number, t1: number, v: number) => { keys.push({ t: t0, v: cur[k] }, { t: t1, v }); cur[k] = v; };
  RUNS = []; ACT = {};
  const lastItem = (b: Clock) => Math.max(b.textAt, ...Object.values(b.items).filter(i => !i.carried && i.def.phase !== 'reveal').map(i => i.at));
  const sl = f('slacken'), wv = f('wave'), ar = f('arrive'), fb = f('feedback'), rs = f('reset'), rw = f('r-wave'), rf = f('r-feedback');
  // the trigger: the trades thin as the caption is read; the westerly burst blows in the west as its label comes
  if (sl) { const a = sl.settleEnd + .3; to(W, 'w', a, a + 1.8, .4); const g0 = (has(sl, 'gust') ? sl.at('gust') : sl.textAt + 1.6) - .6; to(G, 'g', g0, g0 + .6, 1); to(G, 'g', sl.readEnd, sl.readEnd + .8, 0); }
  // the Kelvin wave: the beat's ACTION (K.action), starting 1.2 s after KELVIN WAVE has appeared, at the coast before
  // the reading ends; it waits there for the arrival beat, where the thermocline sinks (that beat's action)
  if (wv) {
    const W0 = lastItem(wv) + 1.2, W1 = Math.max(W0 + 4.5, wv.readEnd - .3);
    ACT.wave = [W0, W1];
    const run: Run = { t0: W0, t1: W1, x0: -19, x1: 24, amp: 1, inD: .7, hold: 1.0, outD: 1.0, w: 7 };
    if (ar) { const A0 = (has(ar, 'capped') ? ar.at('capped') : ar.textAt) + 1.2, A1 = A0 + 2.6; run.hold = A0 + .5 - W1; run.outD = 1.6; to(E, 'e', A0, A1, .75); ACT.arrive = [A0, A1]; }
    RUNS.push(run);
  } else if (ar) { const A0 = ar.settleEnd + .4; to(E, 'e', A0, A0 + 2.6, .75); ACT.arrive = [A0, A0 + 2.6]; }
  // the feedback: the loop and its cloud shift east in the reveal (before the caption), the trades fade; then, after
  // the labels, more warm water slides east (the action) until the warm pool spans the basin
  if (fb) {
    const s = fb.settleEnd + .2; to(L, 'l', s, s + 1.6, LX1); to(W, 'w', s, s + 1.6, .15);
    const F0 = lastItem(fb) + 1.2, F1 = F0 + 3.4; ACT.feedback = [F0, F1];
    RUNS.push({ t0: F0, t1: F1, x0: -8, x1: 23, amp: .8, inD: .6, hold: .6, outD: 1.2, w: 7 });
    to(E, 'e', F0 + 1.6, F1 + .4, 1);
  }
  // the reset: a slower wave bounces back west off the coast, the thermocline re-tilts, the trades and the loop recover
  if (rs) {
    const R0 = lastItem(rs) + 1.2, R1 = R0 + 3.2; ACT.reset = [R0, R1];
    RUNS.push({ t0: R0, t1: R1, x0: 26, x1: -4, amp: -1, inD: .5, hold: .4, outD: 1.0, w: 6 });
    to(E, 'e', R0, R1, 0); to(W, 'w', R0 + .4, R1, 1); to(L, 'l', R0, R0 + 2.6, LX0);
  }
  // the recap replays the wave and the feedback, briefly; the hold is the Pacific at rest again
  if (rw) { const a = rw.settleEnd + .4, b = Math.max(a + 3.5, rw.readEnd - .3); ACT.rwave = [a, b]; RUNS.push({ t0: a, t1: b, x0: -19, x1: 24, amp: 1, inD: .6, hold: .3, outD: .9, w: 7 }); }
  if (rf) {
    const s = rf.settleEnd + .3; to(L, 'l', s, s + 1.8, LX1); to(W, 'w', s, s + 1.8, .5); to(E, 'e', s, s + 1.8, .8);
    RUNS.push({ t0: s + 1.0, t1: Math.max(s + 4.5, rf.readEnd - .3), x0: -8, x1: 23, amp: .8, inD: .6, hold: .6, outD: 1.2, w: 7 });   // the warm water keeps sliding east while the recap line is read (nothing freezes)
    const e = rf.readEnd; to(L, 'l', e, e + 1.2, LX0); to(W, 'w', e, e + 1.2, 1); to(E, 'e', e, e + 1.2, 0);
  }
  EAST = E; WIND = W; GUST = G; LOOP = L;
  WPH = K.integrator(t => 7 * keyed(W, t), T.DURATION + 2);
}

/* ================= the world ================= */
type WS = {
  wind?: number; windLive?: boolean; loop?: number; loopLive?: boolean; rain?: number; up?: number; upLive?: boolean;
  lit?: 'pool' | 'thermo' | 'loop' | 'sat' | 'buoy' | 'coast'; sat?: number; satLive?: boolean; buoy?: number; buoyLive?: boolean;
  ref?: number; refZ?: 'east' | 'west'; extra?: (c: Cam) => string;
};
const restWS = (): WS => ({ wind: REST, loop: REST, rain: REST, up: REST });
/** the water tones: the warm layer lighter than the cold deep on every page (the dark ramps run the other way) */
const tones = () => { const dark = K.isDark(); return { WARM: dark ? 'shade' : 'face', COLD: dark ? 'face' : 'shade', TOP: 'mid' }; };
/** a comet riding a closed screen loop: the Walker cell's air */
function loopComets(S: number[][], t: number, colr: string, op: number, n = 5, len = .07, period = 6) {
  let s = '';
  const Sc = S.concat([S[0]]);
  for (let k = 0; k < n; k++) {
    const b = ((t / period + k / n) % 1 + 1) % 1, a = b - len;
    const seg2 = a >= 0 ? K.subPath(Sc, a, b) : K.subPath(Sc, a + 1, 1).concat(K.subPath(Sc, 0, b));
    if (seg2.length > 1) s += pathEl(seg2, colr, 2.2 * SW, { op });
  }
  return s;
}
/** the Walker loop's path in the section plane (world points): along the surface west, up over the warm pool, east
 *  along the cloud tops, down over the cool east */
function loopPath(t: number): V3[] {
  const lx = loopX(t), vp = V1 + .4, zt = 14.2, ue = 26, rc = 2.4, Q: [number, number][] = [];
  const zb = (u: number) => zS(u, t) + 1.6;
  const corner = (cx: number, cz: number, a0: number, a1: number) => { for (let i = 1; i < 7; i++) { const a = a0 + (a1 - a0) * i / 7; Q.push([cx + rc * Math.cos(a), cz + rc * Math.sin(a)]); } };
  for (let u = ue - rc; u >= lx + rc; u -= 2) Q.push([u, zb(u)]);
  corner(lx + rc, zb(lx) + rc, -Math.PI / 2, -Math.PI);
  for (let z = zb(lx) + rc; z <= zt - rc; z += 1.5) Q.push([lx, z]);
  corner(lx + rc, zt - rc, Math.PI, Math.PI / 2);
  for (let u = lx + rc; u <= ue - rc; u += 2) Q.push([u, zt]);
  corner(ue - rc, zt - rc, Math.PI / 2, 0);
  for (let z = zt - rc; z >= zb(ue) + rc; z -= 1.5) Q.push([ue, z]);
  corner(ue - rc, zb(ue) + rc, 0, -Math.PI / 2);
  return Q.map(([u, z]) => [u, vp, z] as V3);
}
function draw(v: View, t: number) {
  const c = v.cam, ws: WS = v.ws || restWS(), { WARM, COLD, TOP } = tones();
  K.setLOD(c.k);
  const S = (q: V3) => scr(c, q);
  const N = 48, us = Array.from({ length: N + 1 }, (_, i) => U0 + (U1 - U0) * i / N);
  let s = '';
  // the sea floor slab
  s += K.em(K.box(U0, V0, -D - FL, U1 - U0, V1 - V0, FL, { top: 'mid' }), c, 'ground');
  // the sea: the cold deep and the warm layer on the front section face and the east end, the surface on top
  const fcold = us.map(u => K.proj([u, V1, zT(u, t)])).concat([K.proj([U1, V1, -D]), K.proj([U0, V1, -D])]);
  const ecold = ([[U1, V0, zT(U1, t)], [U1, V1, zT(U1, t)], [U1, V1, -D], [U1, V0, -D]] as V3[]).map(K.proj);
  const fwarm = us.map(u => K.proj([u, V1, zS(u, t)])).concat(us.slice().reverse().map(u => K.proj([u, V1, zT(u, t)])));
  const ewarm = ([[U1, V0, zS(U1, t)], [U1, V1, zS(U1, t)], [U1, V1, zT(U1, t)], [U1, V0, zT(U1, t)]] as V3[]).map(K.proj);
  const top = us.map(u => K.proj([u, V0, zS(u, t)])).concat(us.slice().reverse().map(u => K.proj([u, V1, zS(u, t)])));
  const pool = ws.lit === 'pool';
  s += K.em([K.poly(fcold, COLD, 'stroke', 1.1), K.poly(ecold, COLD, 'stroke', 1.1), K.poly(top, TOP, 'stroke', 1.1),
    K.poly(fwarm, WARM, pool ? 'accent' : 'stroke', pool ? 2.2 : 1.1), K.poly(ewarm, WARM, pool ? 'accent' : 'stroke', pool ? 2.2 : 1.1)], c, 'water');
  // the cold deep keeps its difference by form too: faint strata lines under the thermocline
  const st = col('water', 'stroke');
  [.36, .7].forEach(fr => {
    const zz = (u: number) => zT(u, t) + (-D - zT(u, t)) * fr;
    s += pathEl(us.map(u => S([u, V1 + .01, zz(u)])), st, 1.0 * SW, { dash: '4 7', op: .3 });
    s += pathEl([S([U1 + .01, V1, zz(U1)]), S([U1 + .01, V0, zz(U1)])], st, 1.0 * SW, { dash: '4 7', op: .3 });
  });
  // the east's sea level, as a reference along the section (the pile beat: the west stands higher)
  if ((ws.ref ?? 0) > 0) { const zr = zS(ws.refZ === 'west' ? U0 : U1, t); s += pathEl([S([U0, V1 + .02, zr]), S([U1, V1 + .02, zr])], page().muted, 1.3, { dash: '6 5', op: ws.ref }); }
  // the thermocline: a bold line on the section and round the east end
  const thermo = ws.lit === 'thermo';
  s += pathEl(us.map(u => S([u, V1 + .02, zT(u, t)])).concat([S([U1 + .02, V1, zT(U1, t)]), S([U1 + .02, V0, zT(U1, t)])]), thermo ? accent('water') : st, (thermo ? 2.8 : 1.8) * SW);
  // cold upwelling at the coast: comets rising along the section face; capped when the warm water has arrived
  const upOp = (ws.up ?? 0) * (1 - .95 * eastK(t));
  if (upOp > .003) {
    const cw = col('water', WARM), cc = col('water', COLD), worse = K.contrast(live('water'), cw) < K.contrast(live('water'), cc) ? cw : cc;
    const colr = ws.upLive ? ([live('water'), col('water', 'stroke'), page().ink].find(x => K.contrast(x, cw) >= 3.4 && K.contrast(x, cc) >= 3.4) || page().ink) : page().muted;
    if (ws.upLive) K.mark('upwelling', colr, upOp, worse);
    [27.2, 25.9, 24.6].forEach((u, i) => {
      const z0 = -D + 1, z1 = zS(u, t) - .5;
      for (let j = 0; j < 2; j++) {
        const k = ((t * .4 + i * .31 + j * .5) % 1 + 1) % 1, zh = lerp(z0, z1, k), zt = Math.max(z0, zh - 1.6), f = Math.sin(Math.PI * k);
        s += pathEl([S([u - .5 * (zt - z0) / (z1 - z0), V1 + .05, zt]), S([u - .5 * k, V1 + .05, zh])], colr, 2.2 * SW, { op: Math.min(1, upOp * (ws.upLive ? 1 : 1.6)) * f });
      }
    });
  }
  // the moored buoy at the front edge: a float, its string of sensors down to the thermocline, the mooring to the floor
  if ((ws.buoy ?? 0) > 0) {
    const zb = zS(BU, t), bop = ws.buoy!;
    s += pathEl([S([BU, V1 + .03, zb - .3]), S([BU, V1 + .03, -D + .2])], col('structure', 'stroke'), 1.3 * SW, { op: bop });
    const sc = ws.buoyLive ? live('signal') : col('structure', 'mid');
    for (let z = zb - 1.5; z > zT(BU, t) - .5; z -= 1.3) { const p = S([BU, V1 + .03, z]); s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(Math.max(3.5, .2 * c.k))}" fill="${sc}" stroke="${col('structure', 'stroke')}" stroke-width="1.4"${K.opAttr(bop)}/>`; }
    if (ws.buoyLive) K.mark('buoy-sensors', sc, bop, col('water', WARM));
    s += K.em(K.cylAxis([BU, V1 - .3, zb - .3], [BU, V1 - .3, zb + .7], .55), c, 'structure', ws.lit === 'buoy' ? 'lit' : 'normal', { op: bop });
  }
  // the coast: a low ridge of land at the east end (generic)
  s += K.em(K.extrude([[28, 0], [30, 0], [30, 1.6], [29.3, 2.0], [28.4, 1.2]], [0, V0, 0], [1, 0, 0], [0, 0, 1], [0, V1 - V0, 0], {}, { stroke: 'stroke', w: 1.1 }), c, 'ground', ws.lit === 'coast' ? 'lit' : 'normal');
  // the trade winds: comets along the surface blowing east to west, thinner and slower as they slacken
  const wk = windK(t), wop = ws.wind ?? 0;
  if (wop > 0) [-6, 0, 6].forEach((vv, i) => {
    const pts: V3[] = []; for (let u = 28; u >= -28; u -= 4) pts.push([u, vv, zS(u, t) + 1.3]);
    s += K.stream(c, pts, WPH(t) + i * 9, { role: 'air', op: wop * (.3 + .7 * wk), live: ws.windLive && wk > .6, n: 4, len: 1.5 + 3.5 * wk, spacing: 14, base: false, on: col('water', TOP) });
  });
  // a burst of westerly wind in the west (the trigger)
  const g = gustK(t);
  if (g > .003) { const pts: V3[] = []; for (let u = -28; u <= -4; u += 3) pts.push([u, 2, zS(u, t) + 3.2]); s += K.stream(c, pts, t * 11, { role: 'air', op: g, live: true, n: 4, len: 5, spacing: 8, base: false, on: col('water', TOP) }); }
  // the Walker loop: a dashed loop in the section plane with comets circling it
  const lop = ws.loop ?? 0, LP = loopPath(t).map(S);
  if (lop > 0) {
    const cl = ws.loopLive ? live('air') : page().muted;
    s += pathEl(LP.concat([LP[0]]), cl, 1.4 * SW, { dash: '7 5', op: lop * .85 });
    s += loopComets(LP, t, cl, Math.min(1, lop * (ws.loopLive ? 1 : 1.5)));
    if (ws.loopLive) K.mark('walker', cl, lop);
  }
  // the cloud tower over the rising branch, rain under it
  const lx = loopX(t);
  const puffs = ([[0, 0, 9.2, 3.1], [-2.4, .4, 8.4, 2.3], [2.5, -.3, 8.6, 2.4], [.3, 0, 11.6, 2.7], [-1.6, 0, 13.4, 2.0], [1.7, 0, 13.1, 1.9]] as number[][]).map(([du, dv, w, r]) => K.puff([lx + du, 5 + dv, w], r, 7.2));
  if ((ws.rain ?? 0) > 0) for (let i = 0; i < 5; i++) { const u = lx - 3 + i * 1.5, vv = 5 + (i % 2 ? 1.2 : -1.2); s += pathEl([S([u, vv, 7.1]), S([u, vv, zS(u, t) + .4])], col('air', 'shade'), 1.6 * SW, { dash: '3 8', off: -((t * 28 + i * 3) % 11), op: ws.rain }); }
  s += K.em(K.union(puffs, 'face'), c, 'air', ws.lit === 'loop' ? 'lit' : 'normal');
  if (Math.abs(lx - keyed(LOOP, t + 1 / 30)) > 1e-4) K.moving('cloud-tower', c, [[lx - 4, 5, 7], [lx + 4, 5, 7], [lx - 4, 5, 15.5], [lx + 4, 5, 15.5]]);
  // the radar altimeter satellite above: its pulse down to the sea and the echo back up
  s += K.em([...K.box(SAT[0] - 2.9, SAT[1] - .35, SAT[2] - .05, 2.3, .7, .12, { top: 'mid' }), ...K.box(SAT[0] + .6, SAT[1] - .35, SAT[2] - .05, 2.3, .7, .12, { top: 'mid' }), ...K.box(SAT[0] - .6, SAT[1] - .6, SAT[2] - .5, 1.2, 1.2, 1.0, { top: 'face' })], c, 'structure', ws.lit === 'sat' ? 'lit' : 'normal');
  if ((ws.sat ?? 0) > 0) {
    const foot: V3 = [SAT[0], SAT[1], zS(SAT[0], t)], L = SAT[2] - foot[2] - .6, sop = ws.sat!;
    s += K.cone(c, SAT, [0, 0, -1], .07, .8, L, 'signal', sop * .8);
    const P = 3.0, ph = ((t / P) % 1 + 1) % 1, d = (ph < .5 ? ph : ph - .5) * 2 * (L + 3);
    if (ph < .5) s += K.waveArcs(c, SAT, [0, 0, -1], .07, 1.2, d, .8, L, live('signal'), { op: sop, packet: [d - 3.2, d], fadeIn: .3, fadeOut: .5 });
    else s += K.waveArcs(c, foot, [0, 0, 1], .07, 1.2, d, .5, L - .3, live('signal'), { op: sop, packet: [d - 3.2, d], fadeIn: .3, fadeOut: .5 });
    if (ph > .47 && ph < .57) s += K.pulse(S(foot), seg(ph, .47, .57), live('signal'));
  }
  // the beat's action: the bulge sliding, the thermocline sinking or re-tilting (QA keeps labels off those moments)
  const r = runAt(t);
  if (r && r.moving) K.action('bulge', c, [[r.x - 8, V1, zS(r.x, t) + 1], [r.x + 8, V1, zS(r.x, t) + 1], [r.x - 8, V1, zT(r.x, t) - 1.5], [r.x + 8, V1, zT(r.x, t) - 1.5]]);
  for (const k of ['arrive', 'reset'] as const) if (ACT[k] && t >= ACT[k][0] - .05 && t <= ACT[k][1] + .05) K.action('thermocline', c, [[U0, V1, 0], [U1, V1, 0], [U0, V1, -9], [U1, V1, -9], [U1, V0, 0], [U1, V0, -9]]);
  if (ws.extra) s += ws.extra(c);
  return s;
}

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const C = {
  /** the whole tile and the air above it; 9:16: the tile's centre left of the buttons' column */
  wide: () => A(cam(9.5, [0, 0, 0], 640, 590), cam(9.5, [0, 0, 0], 480, 1060)),
  /** the west half: the warm pool */
  pool: () => A(cam(13, [-12, 0, -2], 640, 560), cam(11, [-12, 0, -2], 580, 1060)),
  /** the section face, close */
  sect: () => A(cam(14, [0, V1, -5], 490, 600), cam(11.5, [0, V1, -5], 480, 1152)),   // 9:16: the cloud top (y 776) clears a 4-line band (bottom y 755)
  /** the air over the warm pool: the loop and its cloud tower */
  loop: () => A(cam(11, [-10, 0, 6], 600, 560), cam(10, [-10, 0, 6], 480, 1040)),
  /** the east, the satellite above it and the buoy */
  meas: () => A(cam(12, [12, 4, 2], 620, 560), cam(10.5, [12, 4, 2], 480, 1060)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
const P = (c: Cam, q: V3) => scr(c, q) as [number, number];
/** the scale tag, carried on every beat (16:9 bottom left, 9:16 bottom left under the tile) */
const nts = { id: 'nts', text: 'NOT TO SCALE', phase: 'reveal' as const, at: .3, until: 'keep' as const };
const ntsTag = (b: Clock, t: number) => { if (!has(b, 'nts') || t >= b.b || b.transiting(t)) return ''; const p = A([K.FR.safe.x0 + 4, 940], [K.FR.safe.x0 + 4, 1465]); return K.tagItem(b, 'nts', t, p[0], p[1], 'start'); };
/** the time-lapse tag while warm water slides (16:9 top left; 9:16 bottom right, clear of the scale tag) */
const tlTag = (b: Clock, t: number) => { if (!has(b, 'tl') || t >= b.b || b.transiting(t)) return ''; const p = A([K.FR.safe.x1 - 4, K.FR.world.y0 + 40], [K.FR.safe.x1 - 4, 1465]); return K.tagItem(b, 'tl', t, p[0], p[1], 'end'); };
const TL = (until: 'keep' | 'beat') => ({ id: 'tl', text: 'TIME-LAPSE: months in seconds', phase: 'reveal' as const, at: .3, until });
/** caption anchors on still things: the sea surface near the east end (16:9: towards the back edge, so the leader
 *  runs above the thermocline's end on the east face), or the satellite */
const eastSurf = (c: Cam, t: number) => A(P(c, [26, -4, zS(26, t) + .1]), P(c, [26, 6, zS(26, t) + .1]));
const capEast = (c: Cam, t: number) => A(capH(eastSurf(c, t), 'right', { x: 1180 }), capV(eastSurf(c, t), 'top'));
/** the pool beats' caption anchor: the west surface (16:9 towards the front, well under the satellite's panels; 9:16
 *  towards the back, so the band's leader drops just east of the cloud tower) */
const poolAnchor = (c: Cam, t: number) => A(P(c, [-20, 1, zS(-20, t) + .1]), P(c, [-20, -6, zS(-20, t) + .1]));

/* ================= the beat library ================= */
const beats: Record<string, BeatDef> = {
  /* 01 the Pacific at rest: the trades blow west along the equator */
  site: {
    acc: 'air', text: 'At rest, the trade winds blow west along the equator, across the widest ocean on Earth.',
    shot: C.wide,
    items: [nts, { id: 'tw', text: 'TRADE WINDS', at: 1.4 }, { id: 'west', text: 'WEST', at: 2.9, until: 'beat' }, { id: 'east', text: 'EAST', at: 4.4, until: 'beat' }],
    view: (b, t) => {
      const c = b.cam(t), ws = restWS(); ws.wind = REST + (1 - REST) * b.live(t); ws.windLive = b.capUp(t);
      let over = ntsTag(b, t);
      const wp = P(c, [8, 0, zS(8, t) + 1.3]);
      over += K.label(b, 'tw', t, wp, A([wp[0] + 60, wp[1] - 110], [600, 790]), A('start', 'end') as any);   // 9:16: in the strip between the band and the slab
      if (has(b, 'west')) { const w = P(c, [U0 - 2, V1 + 2, zS(U0, t) + .4]); over += K.noteItem(b, 'west', t, w[0], w[1] + A(40, 44), 'middle'); }
      if (has(b, 'east')) { const e = P(c, [U1 + 2, V0 - 2, 2.4]); over += K.noteItem(b, 'east', t, e[0], e[1] - A(12, 14), 'middle'); }
      return { level: 'L1', cam: c, ws, over, cap: capEast(c, t) };
    },
  },
  /* 02 the warm pool: the winds pile warm water up in the west, the sea higher there */
  pile: {
    acc: 'water', text: 'The winds drag warm water west into a pool about 8 °C warmer, half a metre higher than the east.',
    shot: C.pool,
    items: [nts, { id: 'pool', text: 'WARM POOL', at: 1.4 }, { id: 'half', text: 'about 0.5 m', at: 3.0 }],
    view: (b, t) => {
      const c = b.cam(t), ws = restWS(); ws.wind = REST + (1 - REST) * b.live(t); ws.windLive = b.capUp(t); ws.lit = b.capUp(t) ? 'pool' : undefined;
      ws.ref = seg(t, b.at('half') - 1.0, b.at('half') - .5) * (1 - seg(t, b.readEnd, b.readEnd + .5));
      let over = ntsTag(b, t);
      const pp = P(c, [-18, V1, -2.2]);
      over += K.label(b, 'pool', t, pp, A([pp[0] - 20, 780], [pp[0], 1250]), A('end', 'middle') as any);
      over += K.dimItem(b, 'half', t, [U0 - 1.2, V1 + 1.2, zS(U1, t)], [U0 - 1.2, V1 + 1.2, zS(U0, t)], [1, -1, 0], c, { anchor: 'end', lx: -14, ly: 7 });
      const an = poolAnchor(c, t);
      return { level: 'L1', cam: c, ws, over, cap: A(capH(an, 'right', { x: 1180 }), capV(an, 'top')) };
    },
  },
  /* 03 the thermocline (a dive onto the section): deep in the west, shallow in the east, cold water welling up */
  thermocline: {
    acc: 'water', text: 'The thermocline tilts: 150 m deep in the west, 30 m in the east, so cold water wells up at the coast.',
    shot: C.sect, enter: { dive: { src: [-6, V1, -4], r1: 40, m: 1.3, c0: [.5, .55] } },
    items: [nts, { id: 'thermo', text: 'THERMOCLINE', at: 1.4 }, { id: 'dw', text: 'about 150 m', at: 2.9 }, { id: 'de', text: 'about 30 m', at: 4.4 }, { id: 'upw', text: 'COLD UPWELLING', at: 5.9 }],
    view: (b, t) => {
      const c = b.cam(t), ws = restWS(); ws.lit = b.capUp(t) ? 'thermo' : undefined; ws.up = REST + (1 - REST) * b.live(t); ws.upLive = t > b.at('upw') - .8 && t < b.readEnd;
      let over = ntsTag(b, t);
      const tp = P(c, [-18, V1, zT(-18, t)]);
      over += K.label(b, 'thermo', t, tp, [tp[0], tp[1] + A(250, 230)], 'middle');
      if (has(b, 'dw')) over += K.dimItem(b, 'dw', t, [-27, V1 + .02, zS(-27, t)], [-27, V1 + .02, zT(-27, t)], [1, -1, 0], c, { anchor: 'start', lx: 14, ly: 7 });
      if (has(b, 'de')) over += K.dimItem(b, 'de', t, [27, V1 + .02, zS(27, t)], [27, V1 + .02, zT(27, t)], [1, -1, 0], c, { anchor: 'end', lx: -20, ly: 7 });
      const up = P(c, [25.9, V1, -5]);
      over += K.label(b, 'upw', t, up, A([up[0] - 100, 900], [up[0] - 250, 1403]), 'middle');   // 9:16: under the front face, off the floor slab's corner
      return { level: 'L1', cam: c, ws, over, cap: capEast(c, t) };
    },
  },
  /* 04 the loop: moist air rises over the pool into cloud towers, returns high, sinks over the cool east */
  loop: {
    acc: 'air', text: 'Moist air rises over the pool into cloud towers, returns high and sinks over the cool east, closing the loop.',
    shot: C.loop,
    items: [nts, { id: 'tower', text: 'CLOUD TOWER', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws = restWS(), on = b.live(t); ws.loop = REST + (1 - REST) * on; ws.loopLive = b.capUp(t); ws.rain = REST + (1 - REST) * on; ws.wind = REST + .4 * on; ws.lit = b.capUp(t) ? 'loop' : undefined;
      let over = ntsTag(b, t);
      const cp = P(c, [LX0 - 2.6, 5, 12.6]);
      over += K.label(b, 'tower', t, cp, [cp[0] - A(70, 60), cp[1] - A(70, 70)], 'end');
      const an = A(P(c, [26, V1 + .4, 8]), P(c, [24, V1 + .4, 14.2]));
      return { level: 'L1', cam: c, ws, over, cap: A(capH(an, 'right', { x: 1180 }), capV(an, 'top')) };
    },
  },
  /* 05 the trigger: the trades slacken, a westerly burst in the west */
  slacken: {
    acc: 'air', text: 'Then the trades slacken. A westerly burst blows in the west, and the piled warm water is no longer held back.',
    shot: C.wide,
    items: [nts, { id: 'gust', text: 'WESTERLY BURST', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws = restWS(); ws.wind = REST + (1 - REST) * b.live(t); ws.windLive = b.capUp(t);
      let over = ntsTag(b, t);
      const gp = P(c, [-10, 2, zS(-10, t) + 2.6]);   // on the gust, east of the cloud tower
      over += K.label(b, 'gust', t, gp, A([gp[0] + 130, gp[1] + 20], [gp[0] + 50, 790]), A('start', 'middle') as any);   // 9:16: in the strip above the slab
      return { level: 'L1', cam: c, ws, over, cap: capEast(c, t) };
    },
  },
  /* 06 the Kelvin wave: a warm bulge slides east along the thermocline (the beat's ACTION; TIME-LAPSE) */
  wave: {
    acc: 'water', text: 'A Kelvin wave: a warm bulge thousands of km long slides east at a jogging pace, crossing in two to three months.',
    shot: C.sect,
    items: [nts, TL('keep'), { id: 'kw', text: 'KELVIN WAVE', at: 1.4 }, { id: 'spd', text: 'ABOUT 2.4 m/s', at: 2.9 }],
    view: (b, t) => {
      const c = b.cam(t), ws = restWS(); ws.lit = b.capUp(t) ? 'thermo' : undefined;
      let over = ntsTag(b, t) + tlTag(b, t);
      const r = runAt(t), x = r ? r.x : -19;
      const kp = P(c, [x, V1, zT(x, t) + .6]);
      over += K.label(b, 'kw', t, kp, A([280, 730], [250, 1250]), 'middle');   // parked below the front face's west end in both aspects
      const sp = A([300, 815], [230, 1350]);
      over += K.qtyItem(b, 'spd', t, sp[0], sp[1], 'middle');
      return { level: 'L1', cam: c, ws, over, cap: capEast(c, t) };
    },
  },
  /* 07 arrival: the eastern thermocline sinks and flattens, the upwelling is capped, the east warms */
  arrive: {
    acc: 'water', text: 'On arrival the eastern thermocline sinks and flattens, capping the upwelling; the sea there typically warms 1.5-2.5 °C.',
    short: 'The eastern thermocline sinks and flattens, capping the upwelling: the east typically warms 1.5-2.5 °C.',
    shot: C.sect,
    items: [nts, TL('keep'), { id: 'capped', text: 'UPWELLING CAPPED', at: 1.4 }],
    hand: { text: 'cool → warm', travel: 1.6 },
    view: (b, t) => {
      const c = b.cam(t), ws = restWS(); ws.lit = b.capUp(t) ? 'thermo' : undefined; ws.up = REST + (1 - REST) * b.live(t); ws.upLive = b.capUp(t) && eastK(t) < .3;
      let over = ntsTag(b, t) + tlTag(b, t);
      const up = P(c, [25.9, V1, -5]);
      over += K.label(b, 'capped', t, up, A([up[0] - 100, 900], [up[0] - 272, 1398]), 'middle');
      const pay = [P(c, [26.5, V1 + .3, -5]), P(c, [25.5, V1 + .3, zS(25, t) + .6]), P(c, [20, V1 + .3, zS(20, t) + 4.5])];
      return { level: 'L1', cam: c, ws, over, pay: { pts: pay, anchor: 'left', dx: 24 }, cap: capEast(c, t) };
    },
  },
  /* 08 the feedback: the warm east heats its own air, the loop shifts east, the trades weaken, more warm water slides */
  feedback: {
    acc: 'air', text: 'The warm east heats its own air: clouds shift east, the trades weaken further, more warm water slides east.',
    short: 'The warm east heats its own air: clouds shift east, the trades weaken, more warm water slides east. It feeds itself.',
    shot: C.wide, reveal: 1.6,
    items: [nts, { ...TL('beat'), at: 1.1 }, { id: 'fb', text: 'THE FEEDBACK', at: 1.4 }, { id: 'rain', text: 'RAIN MOVES EAST', at: 2.9 }],
    view: (b, t) => {
      const c = b.cam(t), ws = restWS(), on = b.live(t); ws.loop = REST + (1 - REST) * on; ws.loopLive = b.capUp(t); ws.rain = REST + (1 - REST) * on; ws.wind = REST + .5 * on; ws.windLive = false; ws.lit = b.capUp(t) ? 'loop' : undefined;
      let over = ntsTag(b, t) + tlTag(b, t);
      const lx = loopX(t), fp = A(P(c, [22, V1 + .4, 14.2]), P(c, [lx, V1 + .4, 9]));   // 16:9: the loop's top branch, the plate in the air right of the satellite; 9:16: the rising branch
      over += K.label(b, 'fb', t, fp, A([960, 480], [fp[0] - 70, fp[1] - 190]), 'middle');
      const rp = A(P(c, [lx - 3, 6.2, 5]), P(c, [lx, 5, 4]));                  // 16:9: the westmost rain dash, the plate in the air left of the slab's far corner
      over += K.label(b, 'rain', t, rp, A([450, 350], [rp[0] - 170, rp[1] + 95]), 'end');
      return { level: 'L1', cam: c, ws, over, cap: capEast(c, t) };
    },
  },
  /* 09 reading it: the expanded water stands higher; a radar altimeter satellite times its echo; buoys read below */
  measure: {
    acc: 'signal', text: 'Warm water stands higher, this year up to 40 cm in places. A radar altimeter satellite times its echo; buoys read below.',
    shot: C.meas,
    items: [nts, { id: 'sat', text: 'RADAR ALTIMETER', at: 1.4 }, { id: 'h', text: 'up to 40 cm (2026)', at: 2.9 }, { id: 'buoy', text: 'MOORED BUOY', at: 4.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws = restWS(), on = b.live(t); ws.sat = REST + (1 - REST) * on; ws.satLive = true; ws.buoy = 1; ws.buoyLive = t > b.at('buoy') - .6 && t < b.readEnd; ws.lit = t > b.at('sat') - .6 && t < b.at('buoy') - .6 ? 'sat' : ws.buoyLive ? 'buoy' : undefined; ws.wind = REST + .3 * on; ws.ref = seg(t, b.at('h') - 1.0, b.at('h') - .5) * (1 - seg(t, b.readEnd, b.readEnd + .5)); ws.refZ = 'west';
      let over = ntsTag(b, t);
      const sp = P(c, [SAT[0] - .6, SAT[1], SAT[2]]);
      over += K.label(b, 'sat', t, sp, [sp[0] - 60, sp[1] + A(-70, 10)], 'end');
      const hp = P(c, [28, -6, zS(28, t)]), hq = A([960, 560], [940, 1180]);
      over += K.hair(hp, A([hq[0] - 2, hq[1] + 10], [hp[0] + 44, hq[1] - 26]), b.op('h', t), 'h') + K.qtyItem(b, 'h', t, hq[0], hq[1], A('start', 'end') as any);
      const bp = P(c, [BU, V1 - .3, zS(BU, t) + .3]);
      over += K.label(b, 'buoy', t, bp, A([bp[0] - 40, 860], [bp[0] - 40, 1340]), 'end');
      const an = P(c, [SAT[0], SAT[1], SAT[2] + .5]);
      return { level: 'L1', cam: c, ws, over, cap: A(capH(an, 'right', { x: 1180 }), capV(an, 'top')) };
    },
  },
  /* 10 the planet: the shifted rain belt nudges the winds that steer weather; a warmer year */
  planet: {
    acc: 'air', text: 'The shifted rain nudges the winds that steer weather, and the whole planet usually has a warmer year.',
    shot: C.wide,
    items: [nts, { id: 'slosh', text: 'WEATHER FAR AWAY', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws = restWS(), on = b.live(t); ws.loop = REST + (1 - REST) * on; ws.loopLive = b.capUp(t); ws.rain = REST + (1 - REST) * on; ws.lit = b.capUp(t) ? 'loop' : undefined;
      let over = ntsTag(b, t);
      const sp = A([K.FR.safe.x1 - 4, K.FR.world.y0 + 40], [K.FR.safe.x1 - 4, 1465]);
      over += K.tagItem(b, 'slosh', t, sp[0], sp[1], 'end');
      const an = P(c, [loopX(t) + .3, 5, 15.2]);
      return { level: 'L1', cam: c, ws, over, cap: A(capH(an, 'right', { x: 1180 }), capV(an, 'top')) };
    },
  },
  /* 11 the reset: slower waves bounce west, the thermocline re-tilts, the trades recover; every two to seven years */
  reset: {
    acc: 'air', text: 'Waves can bounce back west, the thermocline re-tilts, the trades recover: it repeats every two to seven years.',
    shot: C.wide,
    items: [nts, TL('beat'), { id: 'rec', text: 'TRADE WINDS RECOVER', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws = restWS(); ws.wind = REST + (1 - REST) * b.live(t); ws.windLive = b.capUp(t);
      let over = ntsTag(b, t) + tlTag(b, t);
      const wp = P(c, A([8, 0, zS(8, t) + 1.3], [6, 0, zS(6, t) + 1.3]));   // 9:16: on the winds mid-slab, clear of the cloud at the west end
      over += K.label(b, 'rec', t, wp, A([wp[0] + 120, wp[1] - 200], [600, 800]), A('start', 'end') as any);   // 16:9: in the air right of the satellite; 9:16: the strip above the slab
      return { level: 'L1', cam: c, ws, over, cap: capEast(c, t) };
    },
  },
  /* 12 scale: a mountain of warm water the size of a continent, read to the centimetre from orbit */
  scale: {
    acc: 'signal', text: 'A continent-sized mountain of warm water, moving at a jogging pace, read to the centimetre from orbit.',
    shot: C.wide, holdCam: true,
    items: [nts],
    view: (b, t) => {
      const c = b.cam(t), ws = restWS(), on = b.live(t); ws.sat = REST + (1 - REST) * on; ws.satLive = b.capUp(t); ws.lit = b.capUp(t) ? 'sat' : undefined;
      const an = P(c, [SAT[0], SAT[1], SAT[2] + .5]);
      return { level: 'L1', cam: c, ws, over: ntsTag(b, t), cap: A(capH(an, 'right', { x: 1180 }), capV(an, 'top')) };
    },
  },
  /* recap (long cut): each line reopens its part */
  'r-pool': {
    acc: 'water', text: 'The trades pile warm water into a western pool over a deep thermocline.', shot: C.pool, push: 0,
    items: [nts],
    view: (b, t) => {
      const c = b.cam(t), ws = restWS(); ws.wind = REST + (1 - REST) * b.live(t) * (1 - seg(t, b.readEnd, b.b)); ws.windLive = b.capUp(t); ws.lit = b.capUp(t) ? 'pool' : undefined;
      const an = poolAnchor(c, t);
      return { level: 'L1', cam: c, ws, over: ntsTag(b, t), cap: A(capH(an, 'right', { x: 1180 }), capV(an, 'top')) };
    },
  },
  'r-wave': {
    acc: 'water', text: 'When they slacken, a Kelvin wave slides that warm water east.', shot: C.sect, push: 0,
    items: [nts],
    view: (b, t) => { const c = b.cam(t), ws = restWS(); ws.lit = b.capUp(t) ? 'thermo' : undefined; return { level: 'L1', cam: c, ws, over: ntsTag(b, t), cap: capEast(c, t) }; },
  },
  'r-feedback': {
    acc: 'air', text: 'The warm east shifts the rain and weakens the trades: it feeds itself.', shot: C.loop, push: 0,
    items: [nts],
    view: (b, t) => {
      const c = b.cam(t), ws = restWS(), on = b.live(t) * (1 - seg(t, b.readEnd, b.b)); ws.loop = REST + (1 - REST) * on; ws.loopLive = b.capUp(t); ws.rain = REST + (1 - REST) * on; ws.lit = b.capUp(t) ? 'loop' : undefined;
      const an = A(P(c, [26, V1 + .4, 8]), P(c, [24, V1 + .4, 14.2]));
      return { level: 'L1', cam: c, ws, over: ntsTag(b, t), cap: A(capH(an, 'right', { x: 1180 }), capV(an, 'top')) };
    },
  },
  /* the final hold: the Pacific at rest again, everything running at rest strength */
  hold: { acc: 'air', text: '', shot: C.wide, items: [nts], view: (b, t) => ({ level: 'L1', cam: b.cam(t), ws: restWS(), over: ntsTag(b, t) }) },
};

const world: K.World = { slug: 'el-nino', title: 'How El Niño *builds* in the Pacific', beats, draw, setup };
export default world;
