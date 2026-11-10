/* How Earth catches a mini-moon: ONE world, opened in place, and its beat library (SCHEMATIC: the bodies are drawn far
 * larger than they are; the NOT TO SCALE tag stays up). Level L1: the plane of Earth's orbit round Earth, seen from
 * above at an angle (1 world unit = 100,000 km): EARTH in the middle, the MOON on its ring (3.84 units out), and the
 * edge of EARTH'S SPHERE OF PULL (its Hill sphere, 15 units out: about 1.5 million km), drawn where it meets the plane.
 * The Sun is far off towards +u (an arrow points to it); Earth runs round the Sun towards -v. A small ROCK on a path
 * round the Sun just inside Earth's (a slightly shorter year) catches Earth up slowly from behind, crosses into the
 * zone near its sunward side, swings round Earth on a wide, lopsided path (once well past the zone's edge) while the
 * Sun keeps tugging, then slips out on the far side and drifts away. Every number on screen is an item's or a
 * caption's text; script.md sources each. */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A, clamp, inOut, lerp, f1, col, live, accent, page, SW } = K;
const pathEl = K.path;
const has = (b: Clock, id: string) => !!b.items[id];

/* ================= the world (units: 100,000 km) ================= */
const RH = 15;                     // the edge of Earth's sphere of pull (Hill sphere): about 1.5 million km
const RMOON = 3.84;                // the Moon's distance: about 384,000 km
const R_E = 1.0, R_MO = .42;       // Earth and the Moon as drawn (NOT TO SCALE: Earth's true radius is 0.064 units)
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const pol = (r: number, deg: number): V3 => [r * Math.cos(deg * Math.PI / 180), r * Math.sin(deg * Math.PI / 180), 0];

/* ================= the rock's path (built once): in from ahead, loops, out ================= */
function catmull(P: V3[], n: number): V3[] {
  const out: V3[] = [];
  for (let j = 0; j < P.length - 1; j++) {
    const p0 = P[Math.max(0, j - 1)], p1 = P[j], p2 = P[j + 1], p3 = P[Math.min(P.length - 1, j + 2)];
    for (let k = 0; k < n; k++) { const u = k / n, u2 = u * u, u3 = u2 * u; out.push([0, 1, 2].map(d => .5 * ((2 * p1[d]) + (-p0[d] + p2[d]) * u + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * u2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * u3)) as V3); }
  }
  out.push(P[P.length - 1]);
  return out;
}
const PHI_IN = 28, PHI_OUT = 159 - 3 * 360;            // clockwise, a little over two and a half loops
const IN_PTS: V3[] = [[5, 46, 0], [6.5, 33, 0], [8.6, 22, 0], [11, 13.5, 0]];
const OUT_PTS: V3[] = [[-12.4, 16, 0], [-10, 27, 0], [-8, 38, 0], [-6.5, 50, 0]];
function loopR(phi: number) {
  const a = (phi - PHI_IN) / (PHI_OUT - PHI_IN), x = phi * Math.PI / 180;
  const rl = 8.6 + 2.4 * Math.sin(1.62 * x + .8) + .5 * Math.sin(.55 * x) + 9.6 * Math.exp(-Math.pow((phi + 826) / 40, 2));   // lopsided, never closing; late on, one swing out to about 1.9 million km
  const e = Math.max(K.smooth(clamp(1 - a / .14)), K.smooth(clamp((a - .94) / .06)));
  return lerp(rl, RH, e);
}
const LOOP: V3[] = []; for (let i = 0; i <= 260; i++) { const phi = lerp(PHI_IN, PHI_OUT, i / 260); LOOP.push(pol(loopR(phi), phi)); }
const PATH: V3[] = catmull([...IN_PTS], 8).concat(LOOP).concat(catmull([LOOP[LOOP.length - 1], ...OUT_PTS], 8).slice(1));
const CUM: number[] = [0]; for (let i = 1; i < PATH.length; i++) CUM.push(CUM[i - 1] + Math.hypot(PATH[i][0] - PATH[i - 1][0], PATH[i][1] - PATH[i - 1][1]));
const TOTAL = CUM[CUM.length - 1];
const pIdx = (i: number) => CUM[i] / TOTAL;
const IN_N = (IN_PTS.length - 1) * 8;
/** where the path crosses into and out of the sphere (fractions of its length) */
const PE = pIdx(IN_N), PX = pIdx(IN_N + LOOP.length - 1), PW = PX - PE;
/** the farthest the path swings out while caught (about 1.9 million km, late October) */
const FAR_I = LOOP.reduce((m, q, i) => (i > 40 && i < LOOP.length - 10 && Math.hypot(q[0], q[1]) > Math.hypot(LOOP[m][0], LOOP[m][1]) ? i : m), 40);
const FAR: V3 = LOOP[FAR_I], PF = pIdx(IN_N + FAR_I);
/** a point along the loop (0 caught .. 1 leaving) as a fraction of the whole path */
const pL = (a: number) => pIdx(IN_N + Math.round(clamp(a) * (LOOP.length - 1)));
const POUT = PX + .009;                                   // just outside the edge, after leaving (still in frame)
function rockAt(p: number): V3 {
  const L = clamp(p) * TOTAL; let i = 1; while (i < CUM.length - 1 && CUM[i] < L) i++;
  const k = (L - CUM[i - 1]) / Math.max(1e-6, CUM[i] - CUM[i - 1]);
  return [lerp(PATH[i - 1][0], PATH[i][0], k), lerp(PATH[i - 1][1], PATH[i][1], k), 0];
}
const pathPts = (c: Cam, p0: number, p1: number, n = 90) => { const out: number[][] = []; for (let i = 0; i <= n; i++) out.push(scr(c, rockAt(lerp(p0, p1, i / n)))); return out; };
/** the fast rock that flies straight past (it is never caught) */
const FAST0: V3 = [24, -4, 0], FAST1: V3 = [-10, 26, 0];

/* ================= the rocks on screen, per beat ================= */
type Pose = { ps: number[]; op: number; fast?: number };
let TL: Timeline | null = null;
const IA = PE + .06 * PW, IB = PX - .12 * PW;          // the idle stretch: caught and looping
const idleK = (t: number) => { const a1 = TL && TL.beats.length ? TL.beats[0].a : 4; return clamp((t + 9 * Math.min(t, a1)) / 170); };
const idle = (t: number) => lerp(IA, IB, idleK(t));
/** the beat's own action: after its label, over d seconds (read, then watch) */
const actT0 = (b: Clock, id: string) => (has(b, id) ? b.at(id) + 1.25 : b.settleEnd + 1);
const actK = (b: Clock, t: number, id: string, d: number) => inOut(clamp((t - actT0(b, id)) / d));
const actD = (b: Clock, id: string, dMax: number) => (has(b, id) ? clamp(b.b - actT0(b, id) - .6, 3, dMax) : dMax);
const lin = (b: Clock, t: number) => clamp((t - b.a) / Math.max(1, b.b - b.a));
/** before the action: creep a little; then the action */
function creepThen(b: Clock, t: number, id: string, p0: number, p1: number, p2: number, dMax: number) {
  const t0 = actT0(b, id), d = actD(b, id, dMax);
  if (t < t0) return lerp(p0, p1, clamp((t - b.a) / Math.max(1, t0 - b.a)));
  return lerp(p1, p2, inOut(clamp((t - t0) / d)));
}
const POSE: Record<string, (b: Clock, t: number) => Omit<Pose, 'op'>> = {
  twin: (b, t) => ({ ps: [lerp(0, .3 * PE, lin(b, t))] }),
  slow: (b, t) => ({ ps: [lerp(.3 * PE, .6 * PE, lin(b, t))], fast: clamp((t - actT0(b, 'fast')) / 2.4) }),
  capture: (b, t) => { const tc = actT0(b, 'cg') + 1; return { ps: [t < tc ? lerp(.6 * PE, PE, clamp((t - b.a) / Math.max(1, tc - b.a))) : lerp(PE, PE + .14 * PW, clamp((t - tc) / Math.max(1, b.b - tc)))] }; },
  loops: (b, t) => ({ ps: [lerp(PE + .14 * PW, pL(.8), lin(b, t))] }),
  // out past the edge to its farthest (while the dimension is up) and back in
  far: (b, t) => {
    const t0 = actT0(b, 'fa'), d = actD(b, 'fa', 6.5);
    if (t < t0) return { ps: [lerp(pL(.8), pL(.86), clamp((t - b.a) / Math.max(1, t0 - b.a)))] };
    const k = clamp((t - t0) / d), g = k + Math.sin(2 * Math.PI * k) / (2 * Math.PI);    // slowest at its farthest
    return { ps: [lerp(pL(.86), pL(.95), g)] };
  },
  // out once, on the far side, and on its way (it stays in frame, drifting)
  leave: (b, t) => { const t0 = actT0(b, 'fr'), d = actD(b, 'fr', 6); return { ps: [t > t0 + d ? POUT + .0006 * (t - t0 - d) : creepThen(b, t, 'fr', pL(.95), pL(.965), POUT, d)] }; },
  common: (b, t) => { const k = lin(b, t); return { ps: [lerp(.72 * PE, PE + .12 * PW, k), lerp(PE + .35 * PW, PE + .62 * PW, k), lerp(PX - .1 * PW, .96, k)] }; },
  'r-zone': (b, t) => ({ ps: [lerp(PE + .2 * PW, PE + .6 * PW, lin(b, t))] }),
  'r-slow': (b, t) => ({ ps: [lerp(.7 * PE, PE + .15 * PW, lin(b, t))] }),
  'r-leave': (b, t) => ({ ps: [lerp(pL(.83), POUT, lin(b, t))] }),
};
const rawPose = (b: Clock, t: number): Omit<Pose, 'op'> => (POSE[b.id] ? POSE[b.id](b, t) : { ps: [idle(t)] });
const same = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < .004);
function poseOf(t: number): Pose {
  if (!TL) return { ps: [idle(t)], op: 1 };
  const bs = TL.beats;
  if (!bs.length || t < bs[0].a) return { ps: [idle(t)], op: 1 };
  let b: Clock | null = null; try { b = TL.clockAt(t); } catch { b = null; }
  if (!b) return { ps: [idle(t)], op: 1 };
  const self = b.id === 'hold' && b.prev ? b.prev : b, tt = b.id === 'hold' ? Math.min(t, self.b) : t, base = rawPose(self, tt);
  const idx = bs.findIndex(x => x.id === self.id), next = idx >= 0 ? bs[idx + 1] : undefined;
  let op = 1;
  // a beat that starts somewhere else fades in, and the beat before it fades out (no jumps)
  if (b.id !== 'hold' && self.prev && !same(rawPose(self.prev, self.prev.b).ps, rawPose(self, self.a).ps)) op *= clamp((t - self.a - .2) / .8);
  if (b.id !== 'hold' && next && next.id !== 'hold' && !same(rawPose(self, self.b).ps, rawPose(next, next.a).ps)) op *= clamp((self.b - t - .2) / .8);
  return { ...base, op };
}
function setup(T: Timeline) { TL = T; }
/** the Moon's angle: round once in about 18 s (faster under the title card) */
const moonAng = (t: number) => { const a1 = TL && TL.beats.length ? TL.beats[0].a : 4; return 200 + 20 * (t + 8 * Math.min(t, a1)); };

/* ================= drawing ================= */
type WS = { fastTrack?: number; lit?: string; litK?: number; zone?: number; tracks?: number; forces?: number; trail?: number; dimH?: number; dimM?: number; dimF?: number; sunArrow?: number };
const sphereSVG = (c: Cam, ctr: V3, r: number, role: string, lit = false) => {
  const p = scr(c, ctr), R = 1.2247 * r * c.k, id = K.uid('gl'), hc = [p[0] - R * .38, p[1] - R * .42];
  return `<defs><radialGradient id="${id}" cx="${f1(hc[0])}" cy="${f1(hc[1])}" r="${f1(R * .62)}" gradientUnits="userSpaceOnUse">` +
    `<stop offset="0" stop-color="${col(role, 'glint')}" stop-opacity=".42"/><stop offset="1" stop-color="${col(role, 'glint')}" stop-opacity="0"/></radialGradient></defs>` +
    `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(R)}" fill="${col(role, 'body')}"/>` +
    `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(R)}" fill="url(#${id})" stroke="${lit ? accent(role) : col(role, 'stroke')}" stroke-width="${f1((lit ? 2.8 : 1.7) * SW)}"/>`;
};
const ringS = (c: Cam, r: number, n = 160) => K.ringPts([0, 0, 0], [0, 0, 1], r, n).map(q => scr(c, q));
/** the rock: a small lumpy body, drawn far larger than it is */
function rockSVG(c: Cam, q: V3, t: number, op: number, i = 0) {
  if (op <= .003) return '';
  const p = scr(c, q), R = Math.max(A(12, 16), .45 * c.k * 1.2247), fill = live('ground'), PG = page(), rot = t * .6 + i;
  const pts: number[][] = []; for (let j = 0; j < 7; j++) { const a = j / 7 * Math.PI * 2 + rot, rr = R * (1 + .18 * Math.sin(j * 2.3 + i)); pts.push([p[0] + rr * Math.cos(a), p[1] + rr * .82 * Math.sin(a)]); }
  K.mark('rock', fill, op, PG.bg);
  // a faint halo so the little rock reads on a phone
  return `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(R + 8)}" fill="none" stroke="${fill}" stroke-width="2"${K.opAttr(op * .45)}/>` +
    `<path d="${K.pth(pts, true)}" fill="${fill}" stroke="${PG.bg}" stroke-width="2"${K.opAttr(op)}/>`;
}
function draw(v: View, t: number) {
  const c = v.cam, ws: WS = v.ws || {}, PG = page(), ps = poseOf(t), lk = (id: string) => (ws.lit === id ? ws.litK ?? 1 : 0);
  K.setLOD(c.k);
  let s = '';
  // Earth's sphere of pull, where it meets the plane: a tinted disc, its edge drifting slowly (lit when named)
  const zl = Math.max(lk('zone'), ws.zone ?? 0), zc = zl > .01 ? K.mixHex(col('water', 'stroke'), accent('water'), zl) : col('water', 'stroke');
  // under the title card the zone breathes (the world is faint there, and something must keep moving)
  const a1 = TL && TL.beats.length ? TL.beats[0].a : 4, tp = t < a1 ? .2 * (.5 - .5 * Math.cos(2 * Math.PI * t / 2.6)) * clamp((a1 - t) / 1) : 0;
  s += `<path d="${K.pth(ringS(c, RH), true)}" fill="${col('water', 'face', 'lit')}" fill-opacity="${(.16 + .14 * zl + tp).toFixed(3)}" stroke="none"/>`;
  s += pathEl(ringS(c, RH).concat([ringS(c, RH)[0]]), zc, (1.8 + 1.4 * zl) * SW, { dash: '9 7', off: -(t * 6 + 45 * Math.min(t, TL && TL.beats.length ? TL.beats[0].a : 4)) });
  if (zl > .9) K.mark('sphere-edge', zc, 1, PG.surface);
  // the tracks round the Sun: Earth's and the rock's, side by side (twin beat)
  if ((ws.tracks ?? 0) > .01) {
    const o = ws.tracks!, tc = live('signal');
    s += pathEl([scr(c, [0, -RH - 3, 0]), scr(c, [0, RH + 30, 0])], col('water', 'stroke'), 2 * SW, { dash: '10 8', off: t * 18, op: o * .9 });
    s += pathEl([scr(c, [5.5, 2, 0]), scr(c, [5.5, RH + 34, 0])], tc, 2 * SW, { dash: '10 8', off: t * 20, op: o });   // a shade faster than Earth: a slightly shorter year
    if (o > .9) K.mark('tracks', tc, 1, PG.surface);
  }
  // the Moon's ring and the Moon
  const ml = lk('moon');
  s += pathEl(ringS(c, RMOON).concat([ringS(c, RMOON)[0]]), ml > .01 ? accent('ground') : col('ground', 'stroke'), (1.5 + 1.2 * ml) * SW, { op: .85 });
  // the rock's path so far (a fading trail), and the whole path while it is read
  const tr = ws.trail ?? 1;
  ps.ps.forEach((p, i) => {
    const p0 = Math.max(0, p - .13);
    if (tr > .01 && p > .002) s += pathEl(pathPts(c, p0, p, 50), live('ground'), 2.8 * SW, { op: ps.op * tr * .85 });
  });
  if (lk('path') > .01) s += pathEl(pathPts(c, 0, 1, 260), col('ground', 'shade'), 1.6 * SW, { dash: K.DASH, op: lk('path') * .8 });
  // the bodies (Earth in the middle; the Moon and the rocks sorted by depth)
  const mq = pol(RMOON, moonAng(t));
  const bodies: { q: V3; fn: () => string }[] = [
    { q: [0, 0, 0], fn: () => sphereSVG(c, [0, 0, 0], R_E, 'water', lk('earth') > .5) },
    { q: mq, fn: () => sphereSVG(c, mq, R_MO, 'ground', ml > .5) },
  ];
  ps.ps.forEach((p, i) => { const q = rockAt(p); bodies.push({ q, fn: () => rockSVG(c, q, t, ps.op, i) }); });
  bodies.sort((a, b) => K.depth(a.q) - K.depth(b.q)).forEach(bd => { s += bd.fn(); });
  // the fast rock that flies straight past (its track stays drawn while it is named)
  if ((ws.fastTrack ?? 0) > .01) s += pathEl([scr(c, FAST0), scr(c, FAST1)], live('power'), 1.8 * SW, { dash: K.DASH, op: ws.fastTrack! * .8 });
  if (ps.fast !== undefined && ps.fast > 0 && ps.fast < 1) {
    const q = add(FAST0, mul(add(FAST1, mul(FAST0, -1)), ps.fast)), p0 = scr(c, add(FAST0, mul(add(FAST1, mul(FAST0, -1)), Math.max(0, ps.fast - .12))));
    s += pathEl([p0, scr(c, q)], live('power'), 2.4 * SW, { op: .8 });
    s += rockSVG(c, q, t, 1, 5).replace(live('ground'), live('power'));
    K.mark('fast-rock', live('power'), 1, PG.surface);
    K.action('fast-rock', c, [q, add(q, [1, 1, 0]), add(q, [-1, -1, 0])]);
  }
  // the pulls on the rock: Earth's (towards Earth) and the Sun's tug (towards the Sun, +u)
  if ((ws.forces ?? 0) > .01 && ps.ps.length) {
    const q = rockAt(ps.ps[0]), dist = Math.hypot(q[0], q[1]) || 1, toE: V3 = [-q[0] / dist, -q[1] / dist, 0], o = ws.forces! * ps.op;
    // the Sun's tug: its pull on the rock minus its pull on Earth, which points away from Earth along the Sun line
    const eL = clamp(4.2 * Math.pow(6 / dist, 1.2), 2.2, 5.5), sg = q[0] >= 0 ? 1 : -1, sL = Math.max(.6, 3.4 * Math.abs(q[0]) / RH);
    const ec = live('water'), sc = live('power');
    s += K.force(c, q, toE, [-toE[1], toE[0], 0], eL, ec, 1, o) + K.force(c, q, [sg, 0, 0], [0, 1, 0], sL, sc, 1, o);
    K.mark('pull-earth', ec, o, PG.surface); K.mark('pull-sun', sc, o, PG.surface);
    K.keepClear('pull-earth', [scr(c, add(q, mul(toE, eL))), scr(c, add(q, mul(toE, eL * .75)))], o, 6);
    K.keepClear('pull-sun', [scr(c, add(q, [sg * sL, 0, 0])), scr(c, add(q, [sg * sL * .75, 0, 0]))], o, 6);
  }
  // dimensions: the sphere's radius, the Moon's distance
  const dim = (r: number, ang: number, o: number, id: string, role: string) => {
    if (o <= .01) return '';
    const a = scr(c, [0, 0, 0]), e = scr(c, pol(r, ang)), dc = live(role);
    K.mark(id, dc, o, PG.surface);
    return pathEl([a, e], dc, 2.6 * SW, { op: o }) + `<circle cx="${f1(e[0])}" cy="${f1(e[1])}" r="5" fill="${dc}"${K.opAttr(o)}/>`;
  };
  s += dim(RH, -60, ws.dimH ?? 0, 'dim-zone', 'signal') + dim(RMOON, moonAng(t), ws.dimM ?? 0, 'dim-moon', 'signal');
  if ((ws.dimF ?? 0) > .01) { const fr = Math.hypot(FAR[0], FAR[1]); s += dim(fr, Math.atan2(FAR[1], FAR[0]) * 180 / Math.PI, ws.dimF!, 'dim-far', 'signal') + `<circle cx="${f1(scr(c, FAR)[0])}" cy="${f1(scr(c, FAR)[1])}" r="7" fill="none" stroke="${live('signal')}" stroke-width="2.4"${K.opAttr(ws.dimF!)}/>`; }
  // the way to the Sun (far off towards +u)
  const so = ws.sunArrow ?? 1;
  if (so > .01) {
    const a0 = scr(c, [RH + 1.5, 0, 0]), a1 = scr(c, [RH + 6.5, 0, 0]), sc = live('power');
    s += pathEl([a0, a1], sc, 3 * SW, { op: so }) + K.arrowHead(a1, a0, sc, 16, so);
    K.mark('to-sun', sc, so, PG.surface);
  }
  K.moving('moon', c, K.ringPts(mq, [0, 0, 1], R_MO * 1.4, 8));
  ps.ps.forEach((p, i) => { if (ps.op > .3) K.moving('rock' + i, c, K.ringPts(rockAt(p), [0, 0, 1], .8, 8)); });
  return s;
}

/* ================= the magnifier: the rock, close up ================= */
function rockIn(C0: number[], Rb: number, t: number) {
  const PG = page(), sc = Rb / 200, cx = C0[0], cy = C0[1], fill = live('ground');
  let s = `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(Rb + 2)}" fill="${PG.surface}"/>`;
  const R = 92 * sc, rot = t * .25, pts: number[][] = [];
  for (let j = 0; j < 11; j++) { const a = j / 11 * Math.PI * 2 + rot, rr = R * (1 + .16 * Math.sin(j * 2.1) + .07 * Math.sin(j * 5.3)); pts.push([cx + rr * Math.cos(a), cy - 10 * sc + rr * .8 * Math.sin(a)]); }
  s += `<path d="${K.pth(pts, true)}" fill="${fill}" stroke="${col('ground', 'stroke')}" stroke-width="3"/>`;
  for (let j = 0; j < 4; j++) { const a = j * 1.7 + rot, rr = R * .45; s += `<circle cx="${f1(cx + rr * Math.cos(a))}" cy="${f1(cy - 10 * sc + rr * .7 * Math.sin(a))}" r="${f1(R * (.1 + .04 * j))}" fill="none" stroke="${col('ground', 'stroke')}" stroke-width="1.6" opacity=".6"/>`; }
  // a 1 m bar under it
  const dc = K.markOn('signal', PG.surface, 3), y = cy + R * .95 + 8 * sc, x0 = cx - R, x1 = cx + R;
  K.mark('one-metre', dc, 1, PG.surface);
  s += pathEl([[x0, y], [x1, y]], dc, 3.2) + pathEl([[x0, y - 9], [x0, y + 9]], dc, 3.2) + pathEl([[x1, y - 9], [x1, y + 9]], dc, 3.2);
  return s;
}
const BUB = () => A({ c: [1320, 360], r: 205 }, { c: [540, 760], r: 175 });
const magTag = (b: Clock, id: string, t: number) => { if (!has(b, id)) return ''; const B = BUB(); const p = A([B.c[0] + B.r * .45, B.c[1] - B.r - 26], [B.c[0], B.c[1] - B.r - 24]); return K.tagItem(b, id, t, p[0], p[1], A('start', 'middle') as any); };
const sideTag = (b: Clock, id: string, t: number) => { if (!has(b, id)) return ''; const B = BUB(), p = A([B.c[0] + B.r + 16, B.c[1] + .55 * B.r], [B.c[0], B.c[1] + B.r + 30]); return K.tagItem(b, id, t, p[0], p[1], A('start', 'middle') as any); };
function magnifier(b: Clock, t: number, c: Cam, src: V3, id: string) {
  const B = BUB(), leave = b.unreveal(t, .8), t0 = b.revealStart;
  const bb: K.Bubble = { src: scr(c, src), r1: A(26, 22), c: B.c, r2: B.r, acc: accent(b.acc), chipId: id, cone: 'apart', inner: () => rockIn(B.c, B.r, t) };
  const inBeat = t >= b.a && t <= b.b;
  return (inBeat ? K.bubbleCone(bb, t - t0, leave) : '') + K.bubble(bb, t - t0, leave);
}

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const O: V3 = [0, 0, 0];
const C = {
  /** the whole sphere of pull, the caption on the right (16:9) or above (9:16) */
  wide: () => A(cam(27, O, 560, 600), cam(24, O, 480, 1085)),
  /** further out, the tracks in from ahead (16:9 lower left) */
  out: () => A(cam(20, [2, 10, 0], 570, 520), cam(16, [2, 10, 0], 520, 1060)),
  /** the sphere lower left, a magnifier upper right (16:9) or above (9:16) */
  bub: () => A(cam(24, O, 520, 680), cam(20, O, 470, 1290)),
  /** closer on Earth and the Moon */
  near: () => A(cam(62, O, 600, 600), cam(52, O, 470, 1150)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
const P = (c: Cam, q: V3) => scr(c, q) as [number, number];
/** captions anchor on the sphere's edge (it never moves): its right-hand point (16:9), its top point (9:16) */
const zoneCap = (c: Cam, ang = -45) => A(capH(P(c, pol(RH, ang)), 'right', { x: 1180 }), capV(P(c, pol(RH, -135)), 'top'));
const capBub = (): K.CapPlaceLike => { const B = BUB(); return A(capH([B.c[0], B.c[1] + B.r], 'down', { y: B.c[1] + B.r + 60 }), capV([B.c[0], B.c[1] - B.r], 'top')); };
const lab = (b: Clock, id: string, t: number, c: Cam, q: V3, h: number[], v: number[], ah: 'start' | 'end' = 'start', av: 'start' | 'end' = 'start') => {
  if (!has(b, id)) return '';
  const p = P(c, q);
  return K.label(b, id, t, p, A([p[0] + h[0], p[1] + h[1]], [p[0] + v[0], p[1] + v[1]]), A(ah, av) as any);
};
/** a label whose plate stays put while the thing it names moves (its leader follows) */
const labFix = (b: Clock, id: string, t: number, c: Cam, q: V3, plate: number[], plateV: number[], ah: 'start' | 'end' = 'start', av: 'start' | 'end' = 'start') => {
  if (!has(b, id)) return '';
  return K.label(b, id, t, P(c, q), A(plate, plateV), A(ah, av) as any);
};
const PL1 = [300, 985], PL2 = [700, 985], PV1 = [600, 790], PV2 = [110, 1395];
/** THE MOON: the plate rides out from the Moon, away from Earth (the leader stays short) */
function moonLab(b: Clock, t: number, c: Cam) {
  if (!has(b, 'mo')) return '';
  const mp = P(c, pol(RMOON, moonAng(t))), e = P(c, O), dx = mp[0] - e[0], dy = mp[1] - e[1], l = Math.hypot(dx, dy) || 1, d = A(78, 84);
  return K.label(b, 'mo', t, mp, [mp[0] + dx / l * d, mp[1] + dy / l * d], dx < 0 ? 'end' : 'start');
}
const NTS = { id: 'nts', text: 'SCHEMATIC · NOT TO SCALE', phase: 'reveal' as const, at: .3, until: 'keep' as const };
const ntsTag = (b: Clock, t: number) => { if (!has(b, 'nts')) return ''; const p = A([K.FR.safe.x0 + 4, 165], [930, 1468]); return K.tagItem(b, 'nts', t, p[0], p[1], A('start', 'end') as any); };
const SUNT = { id: 'sun', text: 'TO THE SUN', at: 0, phase: 'reveal' as const, until: 'keep' as const };
const sunTag = (b: Clock, t: number, c: Cam) => { if (!has(b, 'sun')) return ''; const p = scr(c, [RH + 6.5, 0, 0]); if (!K.FR.vertical && p[1] > 750) return K.tagItem(b, 'sun', t, p[0] + 12, p[1] + 16, 'start'); return K.tagItem(b, 'sun', t, p[0] - 10, p[1] + 34, 'end'); };

/* ================= per beat ================= */
const litK = (b: Clock, t: number) => clamp((t - b.textAt + .35) / .35) * (1 - clamp((t - b.readEnd) / .35));
const into = (b: Clock, t: number) => clamp((t - b.settleEnd) / .8);
const outof = (b: Clock, t: number) => 1 - clamp((t - b.b + 1) / 1);
function view(b: Clock, t: number, c: Cam, over: string, cap: K.CapPlaceLike, lit?: string, extra: Partial<WS> = {}): View {
  return { level: 'L1', cam: c, ws: { ...(lit ? { lit, litK: litK(b, t) } : {}), ...extra }, over, cap };
}
const rockNow = (t: number, i = 0) => { const ps = poseOf(t); return rockAt(ps.ps[Math.min(i, ps.ps.length - 1)]); };
/** the rock's action, declared while it runs (labels come first) */
function acting(b: Clock, t: number, c: Cam, id: string, d: number) {
  const t0 = actT0(b, id);
  if (t > t0 && t < t0 + d) { const q = rockNow(t); K.action('rock', c, [add(q, [1.2, 1.2, 0]), add(q, [-1.2, -1.2, 0])]); }
}

/* ================= the beat library (captions are sourced in script.md) ================= */
const beats: Record<string, BeatDef> = {
  hook: {
    acc: 'power',
    text: 'Earth has a new mini-moon: a rock only a metre or two across, caught by Earth’s gravity for several months. Here’s how.',
    short: 'Earth has a new mini-moon: a rock only a metre or two across, caught by Earth’s gravity for months. Here’s how.',
    shot: C.wide,
    items: [NTS, SUNT, { id: 'mm', text: 'MINI-MOON', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + sunTag(b, t, c) + labFix(b, 'mm', t, c, rockNow(t), PL1, PV1, 'start', 'start');
      return view(b, t, c, over, zoneCap(c));
    },
  },
  tiny: {
    acc: 'ground',
    text: 'It was spotted in August and at first taken for space junk. More telescope views showed it is natural rock.',
    shot: C.bub, reveal: .8, push: 0,
    items: [NTS, SUNT, { id: 'cu', text: 'THE ROCK, CLOSE UP', phase: 'reveal', at: .5, until: 'read' }, { id: 'm1', text: 'NATURAL ROCK, 1-2 M', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + sunTag(b, t, c) + magnifier(b, t, c, rockNow(t), 'cu') + magTag(b, 'cu', t) + sideTag(b, 'm1', t);
      return view(b, t, c, over, capBub());
    },
  },
  hill: {
    acc: 'water',
    text: 'Around Earth is a zone where Earth can hold on to things against the Sun’s tug. It reaches about 1.5 million km out.',
    short: 'Around Earth is a zone where Earth can hold on to things against the Sun’s tug: about 1.5 million km out.',
    shot: C.wide,
    items: [NTS, SUNT, { id: 'zn', text: 'EARTH HOLDS ON', at: 1.2 }, { id: 'km', text: '1.5 MILLION KM', at: 2.6 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + sunTag(b, t, c) + lab(b, 'zn', t, c, pol(RH * .8, 200), [-40, 150], [-30, 170], 'end', 'end') + lab(b, 'km', t, c, pol(RH * .55, -60), [-40, -120], [60, -130], 'end', 'start');
      return view(b, t, c, over, zoneCap(c), 'zone', { dimH: has(b, 'km') ? b.op('km', t) : 0 });
    },
  },
  moon: {
    acc: 'ground',
    text: 'The Moon orbits well inside that zone, about 384,000 km away. Far beyond its edge, the Sun takes over.',
    shot: C.wide,
    items: [NTS, SUNT, { id: 'md', text: '384,000 KM', at: 1.2 }, { id: 'sw', text: 'SUN TAKES OVER', at: 2.6 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + sunTag(b, t, c) + labFix(b, 'md', t, c, pol(RMOON * .6, moonAng(t)), [P(c, pol(RMOON * .6, 120))[0] - 60, P(c, pol(RMOON * .6, 120))[1] + 120], [P(c, pol(RMOON * .6, 120))[0] - 50, P(c, pol(RMOON * .6, 120))[1] + 140], 'end', 'end') + lab(b, 'sw', t, c, pol(RH + 2.5, 45), [40, 30], [40, 40], 'start', 'start');
      return view(b, t, c, over, zoneCap(c), 'moon', { dimM: has(b, 'md') ? b.op('md', t) : 0 });
    },
  },
  twin: {
    acc: 'signal',
    text: 'This rock goes round the Sun in just under a year, on a path much like Earth’s, so it can meet Earth slowly, not at speed.',
    short: 'The rock goes round the Sun in just under a year, on a path much like Earth’s, so it can meet Earth slowly.',
    shot: C.out,
    items: [NTS, SUNT, { id: 'ep', text: 'EARTH’S PATH', at: 1.2 }, { id: 'rp', text: 'THE ROCK’S PATH', at: 2.6 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + sunTag(b, t, c) + lab(b, 'ep', t, c, [0, RH + 14, 0], [-60, -100], [-60, -110], 'end', 'end') + lab(b, 'rp', t, c, [5.5, RH + 20, 0], [80, 60], [70, 90], 'start', 'start');
      return view(b, t, c, over, zoneCap(c, -10), undefined, { tracks: into(b, t) * outof(b, t) });
    },
  },
  slow: {
    acc: 'power',
    text: 'That is the key: a rock that meets Earth slowly can be caught. A fast one just swings past and keeps going.',
    shot: C.out,
    items: [NTS, SUNT, { id: 'sl', text: 'SLOW: CAN BE CAUGHT', at: 1.2 }, { id: 'fast', text: 'FAST: FLIES PAST', at: 2.6 }],
    view: (b, t) => {
      const c = b.cam(t); acting(b, t, c, 'fast', 2.4);
      const over = ntsTag(b, t) + sunTag(b, t, c) + labFix(b, 'sl', t, c, rockNow(t), [300, 985], [120, 1390], 'start', 'start') + lab(b, 'fast', t, c, add(FAST0, mul(add(FAST1, mul(FAST0, -1)), .5)), [-60, -70], [-60, 80], 'end', 'end');
      return view(b, t, c, over, zoneCap(c, -10), undefined, { fastTrack: has(b, 'fast') ? b.op('fast', t) * outof(b, t) : 0 });
    },
  },
  capture: {
    acc: 'water',
    text: 'In April, it drifted across the edge of Earth’s zone, and Earth took hold: the rock began to swing round Earth.',
    short: 'In April it drifted across the edge of Earth’s zone, and Earth took hold: the rock began to swing round Earth.',
    shot: C.wide,
    items: [NTS, SUNT, { id: 'cg', text: 'CAUGHT', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t); acting(b, t, c, 'cg', b.b - actT0(b, 'cg'));
      const over = ntsTag(b, t) + sunTag(b, t, c) + lab(b, 'cg', t, c, pol(RH, PHI_IN), [70, 70], [-200, -40], 'start', 'end');
      return view(b, t, c, over, zoneCap(c), 'zone');
    },
  },
  loops: {
    acc: 'power',
    text: 'But the Sun keeps tugging too, so the rock never settles into a neat orbit. It swings round Earth on a wide, lopsided path.',
    short: 'The Sun keeps tugging too, so it never settles into a neat orbit. It swings round Earth on a wide, lopsided path.',
    shot: C.wide,
    items: [NTS, SUNT, { id: 'pe', text: 'EARTH’S PULL', at: 1.2 }, { id: 'pss', text: 'SUN’S TUG', at: 2.6 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + sunTag(b, t, c) + labFix(b, 'pe', t, c, rockNow(t), PL1, PV1, 'start', 'start') + labFix(b, 'pss', t, c, add(rockNow(t), [rockNow(t)[0] >= 0 ? .5 : -.5, 0, 0]), PL2, PV2, 'start', 'start');
      return view(b, t, c, over, zoneCap(c), 'path', { forces: into(b, t) * outof(b, t) });
    },
  },
  far: {
    acc: 'signal',
    text: 'In late October it was about 1.9 million km away: a little past the zone’s edge, but still held by Earth.',
    short: 'In late October it was about 1.9 million km away: past the zone’s edge, yet still held by Earth.',
    shot: C.wide,
    items: [NTS, SUNT, { id: 'fa', text: '1.9 MILLION KM', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t); acting(b, t, c, 'fa', actD(b, 'fa', 6.5));
      const over = ntsTag(b, t) + sunTag(b, t, c) + lab(b, 'fa', t, c, K.FR.vertical ? mul(FAR, .55) : FAR, [60, 0], [-70, 60], 'start', 'end');
      return view(b, t, c, over, zoneCap(c), undefined, { dimF: has(b, 'fa') ? b.op('fa', t) : 0 });
    },
  },
  leave: {
    acc: 'signal',
    text: 'Earth can’t keep it for good: by December or January it should break free and carry on round the Sun on its own.',
    short: 'Earth can’t keep it: by December or January it should break free and carry on round the Sun alone.',
    shot: C.wide,
    items: [NTS, SUNT, { id: 'fr', text: 'FREE AGAIN', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t); acting(b, t, c, 'fr', actD(b, 'fr', 6));
      const over = ntsTag(b, t) + sunTag(b, t, c) + lab(b, 'fr', t, c, pol(RH, 159), [70, 70], [60, 70], 'start', 'start');
      return view(b, t, c, over, zoneCap(c), 'zone');
    },
  },
  common: {
    acc: 'ground',
    text: 'Catches like this are not unusual. Models suggest Earth often has a mini-moon at any one time, most of them smaller than this.',
    short: 'Catches like this are not unusual. Models suggest Earth often has one at any time, plus many smaller ones.',
    shot: C.wide,
    items: [NTS, SUNT, { id: 'cm', text: 'COMING AND GOING', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + sunTag(b, t, c) + labFix(b, 'cm', t, c, rockNow(t, 1), PL1, PV1, 'start', 'start');
      return view(b, t, c, over, zoneCap(c));
    },
  },
  'r-zone': {
    acc: 'water',
    text: 'Close to Earth, inside about 1.5 million km, Earth can hold on to things against the Sun’s tug.',
    shot: C.wide, push: 0, items: [NTS, SUNT],
    view: (b, t) => { const c = b.cam(t); return view(b, t, c, ntsTag(b, t) + sunTag(b, t, c), zoneCap(c), 'zone'); },
  },
  'r-slow': {
    acc: 'power',
    text: 'A rock on a path like Earth’s can meet Earth slowly, so when it drifts into that zone, Earth can catch it.',
    shot: C.wide, push: 0, items: [NTS, SUNT],
    view: (b, t) => { const c = b.cam(t); return view(b, t, c, ntsTag(b, t) + sunTag(b, t, c), zoneCap(c)); },
  },
  'r-leave': {
    acc: 'signal',
    text: 'The Sun keeps tugging, so it swings round Earth on a lopsided path for months, then slips away again.',
    shot: C.wide, push: 0, items: [NTS, SUNT],
    view: (b, t) => { const c = b.cam(t); return view(b, t, c, ntsTag(b, t) + sunTag(b, t, c), zoneCap(c)); },
  },
  hold: {
    acc: 'power', text: '', shot: C.wide, items: [NTS, SUNT],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: {}, over: ntsTag(b, t) + sunTag(b, t, c) }; },
  },
};

const world: K.World = { slug: 'mini-moon', title: 'How Earth catches a *mini-moon*', beats, draw, setup };
export default world;
