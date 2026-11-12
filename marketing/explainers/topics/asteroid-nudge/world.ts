/* How a crash nudged an asteroid's moon: ONE world, opened in place, and its beat library (SCHEMATIC: the spacecraft are
 * drawn far larger than they are, and the change of orbit is exaggerated; the NOT TO SCALE tag stays up). Level L1: a
 * 780 m MAIN ASTEROID spinning in space with a 150 m MOONLET circling it just over a kilometre out (units of 100 m, the
 * orbit in the ground plane). A PROBE flies head-on into the moonlet; a PLUME of rock and dust blasts back out of the
 * impact face; its RECOIL adds to the probe's push; the slowed moonlet drops into a TIGHTER ORBIT, timed from Earth by
 * the LIGHT DIPS of its eclipses (a magnifier); an INSPECTOR spacecraft arrives to weigh it. Every number on screen is an
 * item's or a caption's text; script.md sources each. */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A, clamp, inOut, lerp, f1, col, live, accent, page, SW } = K;
const pathEl = K.path;
const has = (b: Clock, id: string) => !!b.items[id];
const D2R = Math.PI / 180;

/* ================= the world (units of 100 m) ================= */
const R_D = 3.9;                      // the main asteroid: about 780 m across
const R_M = .76;                      // the moonlet: about 150 m across
const R_O = 11.5;                     // its orbit: just over 1 km out
const R_N = 10.2;                     // the tighter orbit after the push (much exaggerated)
const TH_I = 60;                      // where the moonlet was when it was hit (degrees round the orbit)
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const pol = (r: number, deg: number): V3 => [r * Math.cos(deg * D2R), r * Math.sin(deg * D2R), 0];
const O: V3 = [0, 0, 0];
const IMP = pol(R_O, TH_I);                                   // the moonlet's centre at the moment of impact
const VI: V3 = [-Math.sin(TH_I * D2R), Math.cos(TH_I * D2R), 0]; // its direction of travel there
const FACE = add(IMP, mul(VI, R_M));                          // the face the probe struck (it came head-on)
const PROBE0 = add(add(IMP, mul(VI, 3.1)), [0, 0, .55]);       // where the probe comes in from (in view, just above the orbit line)
const HIT = add(FACE, [0, 0, .12]);
const INS: V3 = [-5, -13, 4];                                 // the inspector, parked off to one side (not to scale)

/* ================= what is on screen, per beat ================= */
type Pose = { th: number; r: number; probe?: number; flash?: number; plume?: number; push?: number; craft?: number; op: number };
let TL: Timeline | null = null;
const actT0 = (b: Clock, id: string) => (has(b, id) ? b.at(id) + 1.25 : b.settleEnd + 1);
const actD = (b: Clock, id: string, dMax: number) => (has(b, id) ? clamp(b.b - actT0(b, id) - .8, 3, dMax) : dMax);
const actK = (b: Clock, t: number, id: string, d: number) => inOut(clamp((t - actT0(b, id)) / d));
const lin = (b: Clock, t: number) => clamp((t - b.a) / Math.max(1, b.b - b.a));
/** from when the caption comes up, moving from the first moment and easing to a stop */
const sweep = (b: Clock, t: number) => { const k = clamp((t - b.textAt + .2) / Math.max(3, b.b - b.textAt - 1.2)); return 1 - Math.pow(1 - k, 2.2); };
const pre = (t: number) => { const a1 = TL && TL.beats.length ? TL.beats[0].a : 4; return 8 + 10 * clamp(t / Math.max(1, a1)); };
const POSE: Record<string, (b: Clock, t: number) => Omit<Pose, 'op'>> = {
  hook: (b, t) => ({ th: lerp(18, 32, lin(b, t)), r: R_O }),
  pair: (b, t) => ({ th: lerp(32, 46, lin(b, t)), r: R_O }),
  rubble: (b, t) => ({ th: lerp(46, 53, lin(b, t)), r: R_O }),
  impact: (b, t) => { const d = actD(b, 'sp', 6), t1 = actT0(b, 'sp') + d; return { th: TH_I, r: R_O, probe: actK(b, t, 'sp', d), flash: t >= t1 ? 1 - clamp((t - t1) / .6) : 0 }; },
  plume: (b, t) => ({ th: TH_I, r: R_O, probe: 1, plume: 1 - Math.pow(1 - clamp((t - b.a) / 6), 2) }),
  recoil: (b, t) => ({ th: TH_I, r: R_O, probe: 1, plume: 1, push: inOut(clamp((t - b.settleEnd) / 1.6)) }),
  orbit: (b, t) => { const k = sweep(b, t); return { th: lerp(TH_I, 112, k), r: lerp(R_O - .01, R_N, clamp(k * 2.5)) }; },
  measure: (b, t) => ({ th: lerp(112, 138, lin(b, t)), r: R_N }),
  arrive: (b, t) => ({ th: lerp(138, 158, lin(b, t)), r: R_N, craft: inOut(clamp((t - b.a) / 1.5)) }),
  weigh: (b, t) => ({ th: lerp(158, 178, lin(b, t)), r: R_N, craft: 1 }),
  recipe: (b, t) => ({ th: lerp(178, 198, lin(b, t)), r: R_N, craft: 1 }),
  'r-plume': (b, t) => ({ th: TH_I, r: R_O, probe: 1, plume: 1, push: 1 }),
  'r-orbit': (b, t) => ({ th: lerp(TH_I, 120, lin(b, t)), r: R_N }),
  'r-inspect': (b, t) => ({ th: lerp(160, 196, lin(b, t)), r: R_N, craft: 1 }),
};
const rawPose = (b: Clock, t: number): Omit<Pose, 'op'> => (POSE[b.id] ? POSE[b.id](b, t) : { th: pre(t), r: R_O });
const same = (a: Omit<Pose, 'op'>, b: Omit<Pose, 'op'>) => Math.abs(a.th - b.th) < 2 && Math.abs(a.r - b.r) < .05 && !!a.craft === !!b.craft && (a.plume ?? 0) === 0 === ((b.plume ?? 0) === 0) && (a.probe ?? 0) < 1.01 && Math.abs((a.probe ?? 0) - (b.probe ?? 0)) < .02;
function poseOf(t: number): Pose {
  if (!TL) return { th: pre(t), r: R_O, op: 1 };
  const bs = TL.beats;
  if (!bs.length || t < bs[0].a) return { th: pre(t), r: R_O, op: 1 };
  let b: Clock | null = null; try { b = TL.clockAt(t); } catch { b = null; }
  if (!b) return { th: pre(t), r: R_O, op: 1 };
  const self = b.id === 'hold' && b.prev ? b.prev : b, tt = b.id === 'hold' ? Math.min(t, self.b) : t, base = rawPose(self, tt);
  const idx = bs.findIndex(x => x.id === self.id), next = idx >= 0 ? bs[idx + 1] : undefined;
  let op = 1;
  if (b.id !== 'hold' && self.prev && !same(rawPose(self.prev, self.prev.b), rawPose(self, self.a))) op *= clamp((t - self.a - .2) / .8);
  if (b.id !== 'hold' && next && next.id !== 'hold' && !same(rawPose(self, self.b), rawPose(next, next.a))) op *= clamp((self.b - t - .2) / .8);
  return { ...base, op };
}
function setup(T: Timeline) { TL = T; }
const moonAt = (ps: Pose): V3 => pol(ps.r, ps.th);

/* ================= drawing ================= */
type WS = { lit?: string; litK?: number; oldRing?: number; arrows?: number; radio?: number; dist?: number; mass?: number };
const sphereSVG = (c: Cam, ctr: V3, r: number, role: string, lit = false, op = 1, rim?: string) => {
  const p = scr(c, ctr), R = 1.2247 * r * c.k, id = K.uid('as'), hc = [p[0] - R * .38, p[1] - R * .42];
  return `<g${K.opAttr(op)}><defs><radialGradient id="${id}" cx="${f1(hc[0])}" cy="${f1(hc[1])}" r="${f1(R * .7)}" gradientUnits="userSpaceOnUse">` +
    `<stop offset="0" stop-color="${col(role, 'glint')}" stop-opacity=".4"/><stop offset="1" stop-color="${col(role, 'glint')}" stop-opacity="0"/></radialGradient></defs>` +
    `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(R)}" fill="${col(role, 'body')}"/>` +
    `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(R)}" fill="url(#${id})" stroke="${rim ?? (lit ? accent(role) : col(role, 'stroke'))}" stroke-width="${f1((rim || lit ? 2.8 : 1.7) * SW)}"/></g>`;
};
/** boulders on a spinning body: dots on its near side, sliding round as it turns */
function boulders(c: Cam, ctr: V3, r: number, t: number, spin: number, n: number, op = 1) {
  const p = scr(c, ctr), R = 1.2247 * r * c.k, sc = col('ground', 'stroke');
  let s = '';
  for (let i = 0; i < n; i++) {
    const lat = ((i * 37) % 120 - 60) * D2R, lon = (i * 73 + t * spin) * D2R, z = Math.cos(lat) * Math.cos(lon);
    if (z < .1) continue;
    const x = p[0] + R * Math.cos(lat) * Math.sin(lon), y = p[1] - R * Math.sin(lat) * .92, rr = R * (.05 + .03 * ((i * 7) % 3)) * (.5 + .5 * z);
    s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(Math.max(1.6, rr))}" fill="${col('ground', 'shade')}" stroke="${sc}" stroke-width="1.2"${K.opAttr(op * (.5 + .5 * z))}/>`;
  }
  return s;
}
const ringS = (c: Cam, r: number, n = 180) => K.ringPts(O, [0, 0, 1], r, n).map(q => scr(c, q));
/** the probe: a small box with two long solar panels (drawn far larger than it is) */
function probeSVG(c: Cam, q: V3, op: number) {
  if (op <= .003) return '';
  const p = scr(c, q), u = A(14, 15), PG = page(), sc = live('signal');
  K.mark('probe', sc, op, PG.bg);
  return `<g${K.opAttr(op)}><rect x="${f1(p[0] - 3.4 * u)}" y="${f1(p[1] - .7 * u)}" width="${f1(2.2 * u)}" height="${f1(1.4 * u)}" fill="${sc}" stroke="${PG.ink}" stroke-width="1.4"/>` +
    `<rect x="${f1(p[0] + 1.2 * u)}" y="${f1(p[1] - .7 * u)}" width="${f1(2.2 * u)}" height="${f1(1.4 * u)}" fill="${sc}" stroke="${PG.ink}" stroke-width="1.4"/>` +
    `<rect x="${f1(p[0] - u)}" y="${f1(p[1] - u)}" width="${f1(2 * u)}" height="${f1(2 * u)}" fill="${PG.surface}" stroke="${PG.ink}" stroke-width="2"/></g>`;
}
/** the inspector: a box with two square panels and a dish (drawn far larger than it is) */
function craftSVG(c: Cam, q: V3, op: number) {
  if (op <= .003) return '';
  const p = scr(c, q), u = A(14, 16), PG = page(), sc = live('water');
  K.mark('inspector', sc, op, PG.bg);
  return `<g${K.opAttr(op)}><rect x="${f1(p[0] - 4.2 * u)}" y="${f1(p[1] - 1.2 * u)}" width="${f1(2.8 * u)}" height="${f1(2.4 * u)}" fill="${sc}" stroke="${PG.ink}" stroke-width="1.4"/>` +
    `<rect x="${f1(p[0] + 1.4 * u)}" y="${f1(p[1] - 1.2 * u)}" width="${f1(2.8 * u)}" height="${f1(2.4 * u)}" fill="${sc}" stroke="${PG.ink}" stroke-width="1.4"/>` +
    `<rect x="${f1(p[0] - 1.2 * u)}" y="${f1(p[1] - 1.2 * u)}" width="${f1(2.4 * u)}" height="${f1(2.4 * u)}" fill="${PG.surface}" stroke="${PG.ink}" stroke-width="2"/>` +
    `<ellipse cx="${f1(p[0])}" cy="${f1(p[1] + 1.9 * u)}" rx="${f1(1.1 * u)}" ry="${f1(.45 * u)}" fill="${PG.surface}" stroke="${PG.ink}" stroke-width="1.6"/></g>`;
}
/** the plume: rock and dust thrown out of the struck face, back the way the probe came (a wide cone round +VI) */
function plumeSVG(c: Cam, k: number, t: number, op: number) {
  if (k <= .003 || op <= .003) return '';
  const PG = page(), pc = live('power'), side: V3 = [Math.cos(TH_I * D2R), Math.sin(TH_I * D2R), 0], L = 3.4 * k;
  const edge = (a: number): V3 => add(FACE, mul(add(mul(VI, Math.cos(a * D2R)), mul(side, Math.sin(a * D2R))), L));
  const cone = [scr(c, FACE), scr(c, edge(-55)), scr(c, edge(-25)), scr(c, edge(0)), scr(c, edge(25)), scr(c, edge(55))];
  let s = `<path d="${K.pth(cone, true)}" fill="${pc}" fill-opacity="${(.2 * op).toFixed(3)}" stroke="none"/>`;
  for (let i = 0; i < 80; i++) {
    const a = (((i * 47) % 100) / 100 - .5) * 100 * D2R, e = (((i * 29) % 100) / 100 - .4) * 40 * D2R;
    const dir = add(add(mul(VI, Math.cos(a) * Math.cos(e)), mul(side, Math.sin(a) * Math.cos(e))), [0, 0, Math.sin(e)]);
    const ph = ((t * .22 + i * .137) % 1), d = L * (.08 + .92 * ph);
    const q = add(FACE, mul(dir, d)), p = scr(c, q), rr = Math.max(1.5, (1.4 + 2.6 * (((i * 13) % 10) / 10)) * c.k / 70);
    s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(rr * 1.3)}" fill="${pc}"${K.opAttr(op * (.95 - .5 * ph))}/>`;
  }
  K.mark('plume', pc, op, PG.bg);
  return s;
}
function draw(v: View, t: number) {
  const c = v.cam, ws: WS = v.ws || {}, PG = page(), ps = poseOf(t), lk = (id: string) => (ws.lit === id ? ws.litK ?? 1 : 0);
  K.setLOD(c.k);
  let s = '';
  // under the title card the space round the pair breathes (the world is faint there, and something must keep moving)
  const a1 = TL && TL.beats.length ? TL.beats[0].a : 4;
  const tp = t < a1 ? .32 * (.5 - .5 * Math.cos(2 * Math.PI * t / 2.6)) * clamp((a1 - t) / 1) : 0;
  s += `<path d="${K.pth(ringS(c, R_O + .6), true)}" fill="${col('water', 'face', 'lit')}" fill-opacity="${(.1 + tp).toFixed(3)}" stroke="none"/>`;
  // the orbits: the old one (solid before the crash, dashed after), the tighter one after
  const after = ps.r < R_O - .005, ol = Math.max(lk('old'), ws.oldRing ?? 0), rc = col('ground', 'stroke');
  const oldPts = ringS(c, R_O), newPts = ringS(c, R_N);
  s += pathEl(oldPts.concat([oldPts[0]]), ol > .01 ? K.mixHex(rc, accent('ground'), ol) : rc, (1.6 + 1.2 * ol) * SW, after ? { dash: K.DASH, op: .85 } : { op: .85 });
  if (after) { const nc = live('signal'); s += pathEl(newPts.concat([newPts[0]]), nc, (2 + 1.2 * lk('new')) * SW, { op: .95 }); K.mark('new-orbit', nc, 1, PG.bg); }
  // the bodies, far one first
  const mq = moonAt(ps), mo = ps.op, rimC = K.markOn('ground', PG.bg, 3);
  const bodies: { q: V3; fn: () => string }[] = [
    { q: O, fn: () => (c.k > 90 ? '' : sphereSVG(c, O, R_D, 'ground', lk('main') > .5) + boulders(c, O, R_D, t, 9, 26)) },
    { q: mq, fn: () => sphereSVG(c, mq, R_M, 'ground', false, mo, lk('moon') > .5 ? accent('ground') : rimC) + boulders(c, mq, R_M, t, 4, 9, mo) },
  ];
  bodies.sort((a, b) => K.depth(a.q) - K.depth(b.q)).forEach(bd => { s += bd.fn(); });
  K.mark('moonlet', rimC, mo, PG.bg);
  // the crash: the probe flying in, the flash, the plume, the pushes
  if (ps.probe !== undefined && ps.probe < 1) {
    const q = add(PROBE0, mul(add(HIT, mul(PROBE0, -1)), ps.probe));
    s += pathEl([scr(c, PROBE0), scr(c, q)], col('signal', 'stroke'), 1.8 * SW, { dash: K.DASH, op: .7 * mo });
    s += probeSVG(c, q, mo);
    if (ps.probe > .01) K.action('probe', c, [q, add(q, mul(VI, .5)), add(q, mul(VI, -.5))]);
  }
  if ((ps.flash ?? 0) > .01) {
    const fk = ps.flash!, p = scr(c, HIT), R = c.k * (.2 + .55 * (1 - fk));
    s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(R)}" fill="${live('power')}"${K.opAttr(.9 * fk * mo)}/>`;
  }
  if ((ps.plume ?? 0) > .003) { s += plumeSVG(c, ps.plume!, t, mo); K.moving('plume', c, [FACE, add(FACE, mul(VI, 3.4 * ps.plume!))]); }
  const ar = (ps.push ?? 0) * mo;
  if (ar > .01) {
    const e1 = mul(VI, -1), off: V3 = [Math.cos(TH_I * D2R), Math.sin(TH_I * D2R), 0], pc = K.markOn('signal', PG.bg, 3.4), rcl = K.markOn('power', PG.bg, 3.4);
    s += K.force(c, add(add(add(IMP, mul(e1, R_M + .1)), mul(off, -.3)), [0, 0, .32]), e1, off, .55, pc, ar, 1) + K.force(c, add(add(add(IMP, mul(e1, R_M + .1)), mul(off, .3)), [0, 0, .32]), e1, off, 1.5, rcl, ar, 1);
    K.mark('push-probe', pc, ar, PG.bg); K.mark('push-plume', rcl, ar, PG.bg);
    K.keepClear('push-probe', [scr(c, add(IMP, mul(e1, R_M + .65))), scr(c, add(IMP, mul(e1, R_M + .45)))], ar, 6);
    K.keepClear('push-plume', [scr(c, add(IMP, mul(e1, R_M + 1.6))), scr(c, add(IMP, mul(e1, R_M + 1.3)))], ar, 6);
  }
  // the inspector, its distance, its radio
  const cr = (ps.craft ?? 0) * mo;
  if (cr > .01) {
    const dl = ws.dist ?? 0;
    if (dl > .01) s += pathEl([scr(c, INS), scr(c, O)], col('ground', 'stroke'), 1.6 * SW, { dash: '9 7', op: dl * cr });
    if ((ws.radio ?? 0) > .01) { s += K.rings(c, INS, t, { role: 'water', op: ws.radio! * cr, r0: .6, r1: 3.6, period: 1.6, n: 3 }); K.mark('radio', live('water'), ws.radio! * cr, PG.bg); }
    s += craftSVG(c, INS, cr);
  }
  if ((ws.mass ?? 0) > .01) { const p = scr(c, mq), R = 1.2247 * R_M * c.k + 8; s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(R + 4 * Math.sin(t * 3))}" fill="none" stroke="${live('water')}" stroke-width="3"${K.opAttr(ws.mass! * mo)}/>`; K.mark('mass-ring', live('water'), ws.mass! * mo, PG.bg); }
  if (ps.probe === undefined && mo > .3) K.moving('moonlet', c, K.ringPts(mq, [0, 0, 1], R_M * 1.6, 8));
  return s;
}

/* ================= the magnifiers: the moonlet's rubble, the light from Earth ================= */
function rubbleIn(C0: number[], Rb: number, t: number) {
  const PG = page(), sc = Rb / 200, cx = C0[0], cy = C0[1], rk = K.markOn('ground', PG.surface, 3);
  let s = `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(Rb + 2)}" fill="${PG.surface}"/>`;
  for (let i = 0; i < 46; i++) {
    const a = i * 2.39996, rr = 150 * sc * Math.sqrt((i + .5) / 46), x = cx + rr * Math.cos(a + t * .05), y = cy + rr * Math.sin(a + t * .05) * .9;
    const r = (6 + 22 * (((i * 37) % 100) / 100) ** 2) * sc;
    s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${col('ground', i % 3 ? 'body' : 'shade')}" stroke="${rk}" stroke-width="2"/>`;
  }
  K.mark('rubble', rk, 1, PG.surface);
  return s;
}
function curveIn(C0: number[], Rb: number, t: number) {
  const PG = page(), sc = Rb / 200, cx = C0[0], cy = C0[1], ink = PG.ink, x0 = cx - 140 * sc, x1 = cx + 140 * sc, yb = cy + 70 * sc, yt = cy - 40 * sc;
  let s = `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(Rb + 2)}" fill="${PG.surface}"/>`;
  s += pathEl([[x0, yt - 40 * sc], [x0, yb], [x1, yb]], ink, 2.4);
  // brightness against time: a dip at each eclipse. The dashed marks keep the old timing; the new dips come closer
  // together, so each falls a little earlier than the last mark (revealed by a sweeping cursor)
  const perO = 80 * sc, perN = 64 * sc, xs = x0 + 34 * sc, cur = x0 + 6 + clamp(((t / 8) % 1) / .72) * (x1 - x0 - 6);
  const dip = (x: number) => { let v = 0; for (let j = 0; j < 5; j++) { const d = x - (xs + j * perN); v += 46 * sc * Math.exp(-(d * d) / (2 * (8 * sc) ** 2)); } return v; };
  const pts: number[][] = []; for (let i = 0; i <= 140; i++) { const x = lerp(x0 + 4, cur, i / 140); pts.push([x, yt + dip(x)]); }
  const lc = K.markOn('power', PG.surface, 3);
  for (let j = 0; j < 4; j++) { const x = xs + j * perO; if (x < x1) s += pathEl([[x, yt - 26 * sc], [x, yb - 6 * sc]], col('ground', 'stroke'), 1.6, { dash: '6 6' }); }
  s += pathEl(pts, lc, 3.4, { cap: 'round' }) + `<circle cx="${f1(cur)}" cy="${f1(yt + dip(cur))}" r="5" fill="${lc}"/>`;
  K.mark('light-curve', lc, 1, PG.surface);
  return s;
}
const BUB = () => A({ c: [1330, 380], r: 210 }, { c: [540, 925], r: 150 });
const magTag = (b: Clock, id: string, t: number) => { if (!has(b, id)) return ''; const B = BUB(); const p = A([B.c[0] + B.r * .45, B.c[1] - B.r - 26], [B.c[0] - B.r * .7, B.c[1] - B.r * .95]); return K.tagItem(b, id, t, p[0], p[1], A('start', 'end') as any); };
const sideTag = (b: Clock, id: string, t: number) => { if (!has(b, id)) return ''; const B = BUB(), p = A([B.c[0] + B.r + 16, B.c[1] + .55 * B.r], [B.c[0] + B.r + 14, B.c[1] + 40]); return K.tagItem(b, id, t, p[0], p[1], 'start'); };
/** LIGHT DIPS, with a leader to the first dip's trough inside the magnifier */
const dipLab = (b: Clock, t: number) => {
  if (!has(b, 'dp')) return '';
  const B = BUB(), sc = B.r / 200, x = B.c[0] - 140 * sc + 34 * sc, y = B.c[1] - 40 * sc + 44 * sc;
  return K.label(b, 'dp', t, [x, y], A([B.c[0] + B.r + 24, B.c[1] + .62 * B.r], [B.c[0] + B.r + 14, B.c[1] + 70]), 'start' as any);
};
function magnifier(b: Clock, t: number, c: Cam, src: V3, id: string, inner: (C0: number[], Rb: number, t: number) => string) {
  const B = BUB(), leave = b.unreveal(t, .8), t0 = b.revealStart;
  const bb: K.Bubble = { src: scr(c, src), r1: A(26, 22), c: B.c, r2: B.r, acc: accent(b.acc), chipId: id, cone: 'apart', inner: () => inner(B.c, B.r, t) };
  const inBeat = t >= b.a && t <= b.b;
  return (inBeat ? K.bubbleCone(bb, t - t0, leave) : '') + K.bubble(bb, t - t0, leave);
}

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const C = {
  /** the pair and the orbit; the caption on the right (16:9) or above (9:16) */
  wide: () => A(cam(33, O, 560, 620), cam(29, O, 520, 1150)),
  /** close on the moonlet where it was struck */
  near: () => A(cam(150, IMP, 720, 600), cam(118, IMP, 600, 1130)),
  /** the pair lower left, a magnifier upper right (16:9) or above (9:16) */
  bub: () => A(cam(26, O, 520, 660), cam(20, O, 500, 1265)),
  /** further out: room for the inspector */
  out: () => A(cam(26, [-1, -3, 1], 600, 650), cam(22, [-1, -3, 1], 520, 1190)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
const P = (c: Cam, q: V3) => scr(c, q) as [number, number];
/** captions anchor on the old orbit (it never moves): its right-hand point (16:9), its top point (9:16) */
const ringCap = (c: Cam) => A(capH(P(c, pol(R_O, -45)), 'right', { x: 1180 }), capV(P(c, pol(R_O, -135)), 'top'));
/** close up: on the top of the moonlet (still while it is close up) */
const nearCap = (c: Cam) => A(capH(P(c, add(IMP, [0, 0, R_M * 1.25])), 'right', { x: 1200 }), capV(P(c, add(IMP, [0, 0, R_M * 1.25])), 'top'));
const capBub = (): K.CapPlaceLike => { const B = BUB(); return A(capH([B.c[0], B.c[1] + B.r], 'down', { y: B.c[1] + B.r + 60 }), capV([B.c[0], B.c[1] - B.r], 'top')); };
const lab = (b: Clock, id: string, t: number, c: Cam, q: V3, h: number[], v: number[], ah: 'start' | 'end' = 'start', av: 'start' | 'end' = 'start') => {
  if (!has(b, id)) return '';
  const p = P(c, q);
  return K.label(b, id, t, p, A([p[0] + h[0], p[1] + h[1]], [p[0] + v[0], p[1] + v[1]]), A(ah, av) as any);
};
/** a label whose plate stays put while the thing it names moves */
const labFix = (b: Clock, id: string, t: number, c: Cam, q: V3, plate: number[], plateV: number[], ah: 'start' | 'end' = 'start', av: 'start' | 'end' = 'start') => {
  if (!has(b, id)) return '';
  return K.label(b, id, t, P(c, q), A(plate, plateV), A(ah, av) as any);
};
const NTS = { id: 'nts', text: 'SCHEMATIC · NOT TO SCALE', phase: 'reveal' as const, at: .3, until: 'keep' as const };
const ntsTag = (b: Clock, t: number) => { if (!has(b, 'nts')) return ''; const p = A([K.FR.safe.x0 + 4, 165], [K.FR.safe.x0 + 4, 1468]); return K.tagItem(b, 'nts', t, p[0], p[1], 'start'); };

/* ================= per beat ================= */
const litK = (b: Clock, t: number) => clamp((t - b.textAt + .35) / .35) * (1 - clamp((t - b.readEnd) / .35));
const into = (b: Clock, t: number) => clamp((t - b.settleEnd) / .8);
const outof = (b: Clock, t: number) => 1 - clamp((t - b.b + 1) / 1);
function view(b: Clock, t: number, c: Cam, over: string, cap: K.CapPlaceLike, lit?: string, extra: Partial<WS> = {}): View {
  return { level: 'L1', cam: c, ws: { ...(lit ? { lit, litK: litK(b, t) } : {}), ...extra }, over, cap };
}
const moonNow = (t: number) => moonAt(poseOf(t));
const MID_PATH = add(FACE, mul(VI, 3.2));

/* ================= the beat library (captions are sourced in script.md) ================= */
const beats: Record<string, BeatDef> = {
  hook: {
    acc: 'power',
    text: 'A spacecraft has begun close checks on an asteroid moon that a probe rammed on purpose in 2022. What changed?',
    shot: C.wide,
    items: [NTS, { id: 'mo', text: 'THE MOONLET', at: 1.2 }, { id: 'ma', text: 'THE MAIN ASTEROID', at: 2.6 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + labFix(b, 'mo', t, c, moonNow(t), [860, 930], [560, 1450], 'start', 'start') + lab(b, 'ma', t, c, [0, 0, R_D * .9], [-90, -150], [-60, -140], 'end', 'end');
      return view(b, t, c, over, ringCap(c), 'moon');
    },
  },
  pair: {
    acc: 'ground',
    text: 'Before the hit, the 150-metre moonlet circled a 780-metre asteroid, just over a kilometre away, every 11 hours 55 minutes.',
    short: 'Before the hit, the 150 m moonlet circled a 780 m asteroid, just over a kilometre away, every 11 hours 55 minutes.',
    shot: C.wide,
    items: [NTS, { id: 'w1', text: 'ABOUT 150 M', at: 1.2 }, { id: 'lp', text: '11 H 55 MIN A LAP', at: 2.6 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + labFix(b, 'w1', t, c, moonNow(t), [860, 930], [560, 1450], 'start', 'start') + lab(b, 'lp', t, c, pol(R_O, 100), [-80, 110], [-163, -400], 'start', 'start');
      return view(b, t, c, over, ringCap(c), 'moon');
    },
  },
  rubble: {
    acc: 'ground',
    text: 'Up close it looks like a loose pile of boulders and rubble, barely held together.',
    shot: C.bub, reveal: .8, push: 0,
    items: [NTS, { id: 'cu', text: 'THE MOONLET, CLOSE UP', phase: 'reveal', at: .5, until: 'read' }, { id: 'rb', text: 'LOOSE RUBBLE', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + magnifier(b, t, c, moonNow(t), 'cu', rubbleIn) + magTag(b, 'cu', t) + sideTag(b, 'rb', t);
      return view(b, t, c, over, capBub());
    },
  },
  impact: {
    acc: 'signal',
    text: 'A probe of about 580 kilograms flew straight into it, hitting near its centre at about 6 kilometres a second.',
    short: 'A probe of about 580 kg flew straight into it at about 6 kilometres a second.',
    shot: C.near,
    items: [NTS, { id: 'pr', text: 'THE PROBE', at: 1.2 }, { id: 'sp', text: 'ABOUT 6 KM/S', at: 2.6 }],
    view: (b, t) => {
      const c = b.cam(t), ps = poseOf(t), q = add(PROBE0, mul(add(HIT, mul(PROBE0, -1)), Math.min(ps.probe ?? 0, .985)));
      const over = ntsTag(b, t) + labFix(b, 'pr', t, c, q, [180, 300], [80, 800], 'start', 'start') + labFix(b, 'sp', t, c, q, [180, 820], [80, 1330], 'start', 'start');
      return view(b, t, c, over, nearCap(c));
    },
  },
  plume: {
    acc: 'power',
    text: 'The blow blasted out a huge plume of rock and dust, flung back towards where the probe came from.',
    shot: C.near, push: 0,
    items: [NTS, { id: 'pl', text: 'ROCK AND DUST', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'pl', t, c, add(FACE, mul(VI, 1.5)), [-40, 170], [-20, 200], 'end', 'end');
      return view(b, t, c, over, nearCap(c));
    },
  },
  recoil: {
    acc: 'power',
    text: 'The plume’s recoil pushed it too, like a rocket’s exhaust: in all, about two to five times the probe’s own push.',
    short: 'The plume’s recoil pushed it too, like a rocket’s exhaust: in all, two to five times the probe’s own push.',
    shot: C.near, push: 0,
    items: [NTS, { id: 'pp', text: 'PROBE’S PUSH', at: 1.2 }, { id: 'rc', text: 'PLUME’S RECOIL', at: 2.6 }],
    view: (b, t) => {
      const c = b.cam(t), e1 = mul(VI, -1), off: V3 = [Math.cos(TH_I * D2R), Math.sin(TH_I * D2R), 0];
      const over = ntsTag(b, t) + lab(b, 'pp', t, c, add(add(add(IMP, mul(e1, R_M + .4)), mul(off, -.3)), [0, 0, .32]), [-40, 205], [-40, 190], 'end', 'end') + lab(b, 'rc', t, c, add(add(add(IMP, mul(e1, R_M + 1.1)), mul(off, .3)), [0, 0, .32]), [40, 200], [-20, 250], 'start', 'end');
      return view(b, t, c, over, nearCap(c), undefined, { arrows: 1 });
    },
  },
  orbit: {
    acc: 'signal',
    text: 'The push slowed the moonlet slightly, so it dropped into a tighter orbit: one lap now takes about 33 minutes less.',
    short: 'The push slowed it slightly, so it dropped into a tighter orbit: one lap now takes about 33 minutes less.',
    shot: C.wide,
    items: [NTS, { id: 'od', text: 'OLD ORBIT', at: 1.2 }, { id: 'nw', text: 'NOW 11 H 22 MIN', at: 2.6 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'od', t, c, pol(R_O, -120), [60, -60], [40, -50], 'start', 'start') + lab(b, 'nw', t, c, pol(R_N, 100), [-80, 110], [-150, -380], 'start', 'start');
      return view(b, t, c, over, ringCap(c), 'new');
    },
  },
  measure: {
    acc: 'power',
    text: 'Telescopes on Earth timed it: each time one body’s shadow falls on the other, their combined light dips.',
    shot: C.bub, reveal: .8, push: 0,
    items: [NTS, { id: 'cu', text: 'SEEN FROM EARTH', phase: 'reveal', at: .5, until: 'read' }, { id: 'dp', text: 'LIGHT DIPS', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + magnifier(b, t, c, moonNow(t), 'cu', curveIn) + magTag(b, 'cu', t) + dipLab(b, t);
      return view(b, t, c, over, capBub());
    },
  },
  arrive: {
    acc: 'water',
    text: 'Now a second spacecraft has arrived and is studying the pair from about 25 to 30 kilometres away.',
    shot: C.out,
    items: [NTS, { id: 'in', text: 'THE INSPECTOR', at: 1.2 }, { id: 'ds', text: 'ABOUT 25-30 KM AWAY', at: 2.6 }],
    view: (b, t) => {
      const c = b.cam(t), mid = mul(INS, .45);
      const over = ntsTag(b, t) + lab(b, 'in', t, c, INS, [80, -40], [90, -60], 'start', 'start') + lab(b, 'ds', t, c, mid, [-110, -90], [-90, -80], 'end', 'end');
      return view(b, t, c, over, ringCap(c), undefined, { dist: into(b, t) });
    },
  },
  weigh: {
    acc: 'water',
    text: 'It will measure the moonlet’s mass and look closely at where the probe struck it.',
    shot: C.out,
    items: [NTS, { id: 'ms', text: 'ITS MASS', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + labFix(b, 'ms', t, c, moonNow(t), [140, 960], [80, 1500 - 130], 'start', 'start');
      return view(b, t, c, over, ringCap(c), undefined, { radio: into(b, t) * outof(b, t), mass: clamp((t - (has(b, 'ms') ? b.at('ms') : b.settleEnd)) / .6) });
    },
  },
  recipe: {
    acc: 'signal',
    text: 'Knowing the mass will pin down the true push: a recipe for how hard to hit, if an asteroid ever threatens Earth.',
    short: 'A second spacecraft has arrived to weigh the moonlet and pin down the push: a recipe for how hard to hit.',
    shot: C.out,
    items: [NTS, { id: 'hw', text: 'HOW HARD TO HIT', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + labFix(b, 'hw', t, c, moonNow(t), [140, 960], [70, 900], 'start', 'start');
      return view(b, t, c, over, ringCap(c), undefined, { radio: 1, mass: 1, dist: 1 });
    },
  },
  'r-plume': {
    acc: 'power',
    text: 'A probe hit the moonlet, and the plume of rubble it blasted out pushed it again, like a rocket.',
    shot: C.near, push: 0, items: [NTS],
    view: (b, t) => { const c = b.cam(t); return view(b, t, c, ntsTag(b, t), nearCap(c)); },
  },
  'r-orbit': {
    acc: 'signal',
    text: 'The slowed moonlet dropped into a tighter orbit, about 33 minutes shorter, timed by its eclipses from Earth.',
    shot: C.wide, items: [NTS],
    view: (b, t) => { const c = b.cam(t); return view(b, t, c, ntsTag(b, t), ringCap(c), 'new'); },
  },
  'r-inspect': {
    acc: 'water',
    text: 'Now a second spacecraft will weigh it, turning one test into a recipe. Neither asteroid poses any hazard to Earth.',
    shot: C.out, items: [NTS],
    view: (b, t) => { const c = b.cam(t); return view(b, t, c, ntsTag(b, t), ringCap(c), undefined, { radio: 1, dist: 1 }); },
  },
  hold: {
    acc: 'water', text: '', shot: C.out, items: [NTS],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: { radio: 1, dist: 1 }, over: ntsTag(b, t) }; },
  },
};

const world: K.World = { slug: 'asteroid-nudge', title: 'How a crash nudged an asteroid’s *moon*', beats, draw, setup };
export default world;
