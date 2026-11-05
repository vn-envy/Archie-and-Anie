/* How the polar vortex breaks down: ONE world, opened in place, and its beat library (SCHEMATIC, NOT TO SCALE: the
 * height of the air is stretched many times against the width of the Arctic).
 * Level L1: the ARCTIC as a round slab (an ocean round the pole, a rim of land, two mountain ranges), and the column
 * of air above it: the troposphere (our weather) under a dashed tropopause, the STRATOSPHERE above. High in the
 * stratosphere the POLAR VORTEX: a ring of west-to-east wind circling the pole (anticlockwise, seen from above),
 * holding a pool of very COLD AIR over the pole. Waves rise from the mountains below and break against the ring, the
 * ring slows, the air over the pole sinks and warms, the winds reverse, and the ring pinches and splits in two; below,
 * the jet stream turns wavy and cold air spills south. A magnifier follows a parcel of sinking air, squeezed and warmed.
 * Every motion is a pure function of the beat clock (setup); every number on screen is an item's or a caption's text
 * (script.md sources each). */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A, clamp, inOut, lerp, f1, col, live, page } = K;
const pathEl = K.path;
const has = (b: Clock, id: string) => !!b.items[id];
const frac = (x: number) => ((x % 1) + 1) % 1;

/* ================= the world (units: schematic) ================= */
const RG = 5.5, GD = .6;                     // the Arctic slab: radius, thickness
const TP = 1.7, ZT = 6.4;                  // the tropopause, the top of the stratosphere drawn
const Z = 4.8, R0 = 3.3;                     // the vortex: height, radius
const JZ = 1, JR = 4.5;                  // the jet stream below: height, radius
/** a point at radius r, angle th round the pole, height z; th increasing reads anticlockwise on screen (the projection
 *  mirrors +u/+v, so the angle turns from +u toward -v) */
const PT = (r: number, th: number, z: number): V3 => [r * Math.cos(th), -r * Math.sin(th), z];
/** the split's axis: lobes go left and right on screen */
const AX = Math.PI / 4;
type WS = { lit?: string; litK?: number; ring?: number; sp?: number; wav?: number; split?: number; cold?: number; tmp?: number; waves?: number; brk?: number; sink?: number; jet?: number; jw?: number; spill?: number };
type P2 = [number, number];

/** the vortex's outline(s) at height z, as closed loops of (r, th): one ring (split 0), pinched (about .7), two lobes (1).
 *  A Cassini oval round two foci on the split axis: |p - f1| |p - f2| = a^2 */
function vortexLoops(split: number, wav: number, t: number, scale = 1): P2[][] {
  const k = clamp(split), c = 3.8 * Math.sqrt(k), a = lerp(R0, 3.2, k), N = 96;
  const wob = (ph: number) => 1 + .09 * wav * Math.cos(2 * ph + t * .5) + .05 * wav * Math.cos(3 * ph - t * .4);
  if (a > c + 1e-3) {
    const loop: P2[] = [];
    for (let i = 0; i <= N; i++) {
      const ph = i / N * Math.PI * 2, s2 = Math.sin(2 * ph), r2 = c * c * Math.cos(2 * ph) + Math.sqrt(Math.max(0, a ** 4 - c ** 4 * s2 * s2));
      loop.push([Math.sqrt(Math.max(0, r2)) * wob(ph) * scale, ph + AX]);
    }
    return [loop];
  }
  const pm = .5 * Math.asin(Math.min(1, (a * a) / (c * c))) - 1e-4, loops: P2[][] = [];
  for (const side of [0, Math.PI]) {
    const outer: P2[] = [], inner: P2[] = [];
    for (let i = 0; i <= N / 2; i++) {
      const ph = -pm + 2 * pm * i / (N / 2), s2 = Math.sin(2 * ph), d = Math.sqrt(Math.max(0, a ** 4 - c ** 4 * s2 * s2)), cc = c * c * Math.cos(2 * ph);
      outer.push([Math.sqrt(Math.max(0, cc + d)) * scale, ph + side + AX]);
      inner.push([Math.sqrt(Math.max(0, cc - d)) * scale, ph + side + AX]);
    }
    loops.push([...outer, ...inner.reverse(), outer[0]]);
  }
  return loops;
}
const loop3 = (lp: P2[], z: number): V3[] => lp.map(([r, th]) => PT(r, th, z));

/** the Arctic slab: land, the ocean round the pole, two mountain ranges */
const COAST = (th: number) => 2.6 + .4 * Math.sin(3 * th + .5) + .2 * Math.sin(5 * th + 1.3);
const RANGES = [{ th: .9, r: 4.1 }, { th: 3.9, r: 4.0 }];
function ground(c: Cam, ws: WS) {
  const S = (q: V3) => scr(c, q), st = col('ground', 'stroke');
  let s = K.em(K.cylAxis([0, 0, -GD], [0, 0, 0], RG), c, 'ground');
  const lit = (id: string) => ws.lit === id ? (ws.litK ?? 1) : 0;
  // the ocean round the pole
  const sea = Array.from({ length: 97 }, (_, i) => { const th = i / 96 * Math.PI * 2; return S(PT(COAST(th), th, .002)); });
  s += pathEl(sea, col('water', 'stroke'), 1.2, { close: true, fill: col('water', 'mid') });
  // the cold lobes spilling south over the land (the aftermath)
  if ((ws.spill ?? 0) > .01) s += spillLobes(c, ws.spill ?? 0, ws.jw ?? 0);
  // the mountain ranges: rows of pyramids, the two faces toward the viewer
  const lm = lit('mount');
  RANGES.forEach((R, ri) => {
    for (let j = -2; j <= 2; j++) {
      const th = R.th + j * .19, r = R.r + (j % 2 ? .22 : -.08), h = .5 + .22 * Math.cos(j * 1.3 + ri), b = .36;
      const [u, v] = PT(r, th, 0), top: V3 = [u, v, h];
      const fA = K.mixHex(col('ground', 'face'), col('ground', 'face', 'lit'), lm), fB = K.mixHex(col('ground', 'shade'), col('ground', 'mid', 'lit'), lm);
      s += pathEl([S([u + b, v - b, 0]), S(top), S([u + b, v + b, 0])], st, 1.1, { close: true, fill: fA });
      s += pathEl([S([u + b, v + b, 0]), S(top), S([u - b, v + b, 0])], st, 1.1, { close: true, fill: fB });
    }
  });
  return s;
}
/** cold air spilling south: tongues over the land under the jet stream's troughs (poleward of the jet) */
function spillLobes(c: Cam, o: number, jw: number) {
  let s = '';
  for (let k = 0; k < 3; k++) {
    const th0 = k * Math.PI * 2 / 3 + .4, pts: number[][] = [];
    for (let i = 0; i <= 24; i++) { const f = i / 24, th = th0 + (f - .5) * .9, r = lerp(2.7, 2.7 + 1.6 * o * (.6 + .4 * jw), Math.sin(Math.PI * f) ** 1.6); pts.push(scr(c, PT(r, th, .01))); }
    s += pathEl(pts, col('water', 'stroke'), 1.4, { close: true, fill: col('water', 'face', 'lit'), op: .75 * o, dash: '6 5' });
  }
  return s;
}
/** the column of air: the tropopause and the stratosphere's top as dashed rings, and the silhouette edges */
function column(c: Cam, ws: WS, front: boolean) {
  const ring = (z: number, a0: number, a1: number) => Array.from({ length: 49 }, (_, i) => scr(c, PT(RG, lerp(a0, a1, i / 48), z)));
  const mut = page().muted, ls = ws.lit === 'strat' ? (ws.litK ?? 1) : 0, sc = K.mixHex(mut, live('air'), ls);
  // the back half lies at th in (pi/4 .. 5pi/4) (u + v < 0); the front half the rest
  const [a0, a1] = front ? [-Math.PI * 3 / 4, Math.PI / 4] : [Math.PI / 4, Math.PI * 5 / 4];
  let s = pathEl(ring(TP, a0, a1), mut, 1.3, { dash: '7 7', op: .8 });
  s += pathEl(ring(ZT, a0, a1), sc, lerp(1.3, 2.4, ls), { dash: '7 7', op: .8 });
  if (front) for (const th of [Math.PI / 4, Math.PI * 5 / 4]) s += pathEl([scr(c, PT(RG, th, 0)), scr(c, PT(RG, th, ZT))], mut, 1.2, { dash: '3 8', op: .55 });
  return s;
}
/** the pool of cold air held inside the ring: stacked translucent slices from the tropopause to the ring's top */
function coldPool(c: Cam, ws: WS, t: number) {
  const o = ws.cold ?? 0;
  if (o <= .01) return '';
  const tmp = clamp(ws.tmp ?? 0), lk = ws.lit === 'cold' ? (ws.litK ?? 1) : 0;
  const cold = K.mixHex(col('water', 'face'), col('water', 'face', 'lit'), lk);
  // warmed: the power colour in a colour palette; a pale neutral elsewhere (mono and accent palettes give every lit part
  // the same tone, so the change reads by lightness, with the heat rising in it)
  const warm = K.paletteKind() === 'colour' ? col('power', 'face', 'lit') : K.mixHex(col('structure', 'face'), page().bg, .55);
  const fill = K.mixHex(cold, warm, tmp), loops = vortexLoops(ws.split ?? 0, ws.wav ?? 0, t).map(lp => {
    const uv = lp.map(([r, th]) => [r * Math.cos(th), r * Math.sin(th)]), cu = uv.reduce((a, q) => a + q[0], 0) / uv.length, cv = uv.reduce((a, q) => a + q[1], 0) / uv.length;
    return uv.map(([x, y]) => { const X = cu + (x - cu) * .82, Y = cv + (y - cv) * .82; return [Math.hypot(X, Y), Math.atan2(Y, X)] as P2; });
  });
  let s = '';
  const zs = [TP + .15, TP + .95, TP + 1.75, Z - .3, Z + .55];
  zs.forEach((z, i) => loops.forEach(lp => {
    const top = i === zs.length - 1;
    s += pathEl(loop3(lp, z).map(q => scr(c, q)), top ? col('water', 'stroke') : fill, top ? 1.4 : 0, { close: true, fill, fop: top ? .42 * o : .16 * o, op: top ? o : 1 });
  }));
  // once warmed: heat (short wavy strokes) rising inside the pool, so the change reads in every palette
  const hk = clamp((tmp - .3) / .5) * o;
  if (hk > .01) {
    const on = K.mixHex(page().bg, fill, .42), hot = K.markOn('power', on, 3.4);
    K.mark('heat', hot, hk, on);
    loops.forEach((lp, li) => [.25, .5, .75].forEach((fr, i) => {
      const [r, th] = lp[Math.floor(fr * (lp.length - 1))], q0 = PT(r * .55, th, 0), ph = frac(t * .4 + i * .33 + li * .2), pts: number[][] = [];
      for (let j = 0; j <= 10; j++) { const z = lerp(TP + .5, Z + .2, Math.min(1, ph + j * .035)), w = .16 * Math.sin(j * 1.4 + t * 4); pts.push(scr(c, [q0[0] + w, q0[1], z])); }
      s += pathEl(pts, hot, 2.6 * K.SW, { op: hk * Math.sin(Math.PI * ph) });
    }));
  }
  return s;
}
/** comets riding a closed loop of world points (live: the role colour that keeps 3:1 on `on`) */
function comets(c: Cam, pts: V3[], phase: number, o: number, on: string, n: number, len: number, role = 'air', w = 2.8) {
  if (o <= .003 || pts.length < 2) return '';
  const lvK = clamp((o - .55) / .35), lv = lvK >= .999, live0 = K.markOn(role, on, 3.4), colr = K.mixHex(page().muted, live0, lvK);
  if (lv) K.mark('flow', colr, o, on);
  let L = 0; const acc = [0]; for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); acc.push(L); }
  const at = (d: number) => { d = ((d % L) + L) % L; for (let i = 1; i < acc.length; i++) if (d <= acc[i]) { const f = (d - acc[i - 1]) / ((acc[i] - acc[i - 1]) || 1); return scr(c, [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f), lerp(pts[i - 1][2], pts[i][2], f)]); } return scr(c, pts[pts.length - 1]); };
  let out = '';
  for (let k = 0; k < n; k++) {
    const d = phase + k * L / n, seg: number[][] = [];
    for (let j = 0; j <= 6; j++) seg.push(at(d - len * (1 - j / 6)));
    out += pathEl(seg, colr, w * K.SW, { op: Math.min(1, o * lerp(1.4, 1, lvK)) });
    const e = seg[6], p = seg[4];
    if (lvK > .01) out += K.headAt(e, Math.atan2(e[1] - p[1], e[0] - p[0]), 13, colr, Math.min(1, o) * lvK);
  }
  return out;
}
/** the vortex: a translucent band along each loop and comets of wind riding it (split into back and front halves so
 *  the cold pool sits between them) */
function vortex(c: Cam, ws: WS, t: number, half: 'back' | 'front') {
  const o = ws.ring ?? 0;
  if (o <= .01) return '';
  const lk = ws.lit === 'ring' ? (ws.litK ?? 1) : 0, loops = vortexLoops(ws.split ?? 0, ws.wav ?? 0, t);
  let s = '';
  loops.forEach(lp => {
    const pts = loop3(lp, Z), scrPts = pts.map(q => scr(c, q));
    // the band: drawn per segment, back (u + v < 0) or front
    const segs: number[][][] = []; let cur: number[][] = [];
    const want = (q: V3) => (half === 'back') === (q[0] + q[1] < 0);
    pts.forEach((q, i) => {
      if (i > 0) {
        const pq = pts[i - 1], d0 = pq[0] + pq[1], d1 = q[0] + q[1];
        if ((d0 < 0) !== (d1 < 0)) {           // the crossing: both halves end on the same interpolated point
          const f = d0 / (d0 - d1), x = scr(c, [lerp(pq[0], q[0], f), lerp(pq[1], q[1], f), Z]);
          if (cur.length) { cur.push(x); segs.push(cur); cur = []; } else cur = [x];
        }
      }
      if (want(q)) cur.push(scrPts[i]);
    });
    if (cur.length) segs.push(cur);
    const bandC = K.mixHex(col('air', 'mid'), col('air', 'face', 'lit'), lk);
    segs.forEach(sg => { if (sg.length > 1) s += pathEl(sg, bandC, 22 * c.k / 52, { op: .55 * o, cap: 'butt' }); });
  });
  if (half === 'front') {
    const sp = ws.sp ?? 1, on = col('air', 'mid');
    loops.forEach((lp, li) => { s += comets(c, loop3(lp, Z), PH(t) * 2.2 + li * 3, o * Math.min(1, .35 + .65 * Math.abs(sp) / .6), on, loops.length > 1 ? 4 : 7, (sp >= 0 ? 1 : -1) * lerp(.5, 1.3, Math.min(1, Math.abs(sp)))); });
  }
  return s;
}
/** the waves rising from the mountains into the stratosphere, and breaking (curling over) at the ring */
function waves(c: Cam, ws: WS, t: number) {
  const o = ws.waves ?? 0, br = ws.brk ?? 0, k52 = c.k / 52;
  if (o <= .01) return '';
  const lv = o > .85, on = page().bg, colr = lv ? K.markOn('signal', on, 3.4) : page().muted;
  if (lv) K.mark('waves', colr, o, on);
  let s = '';
  RANGES.forEach((R, ri) => [-.18, .18].forEach((dth, j) => {
    const th = R.th + dth, top = Z - .1, pts: number[][] = [];
    for (let i = 0; i <= 40; i++) {
      const f = i / 40, z = lerp(.8, top, f), amp = .38 * Math.sin(Math.PI * Math.min(1, f * 1.15)), w = amp * Math.sin(f * 14 - t * 3.2 + ri * 1.7 + j);
      pts.push(scr(c, PT(R.r - .2 + w, th, z)));
    }
    s += pathEl(pts, colr, 3.4 * K.SW * Math.max(1, k52), { op: Math.min(1, o * (lv ? 1 : 1.4)) });
    // the wave front climbing: a dot riding up the train
    const k = frac(t * .28 + ri * .37 + j * .5), q = pts[Math.round(k * 40)];
    s += `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(5 * K.SW)}" fill="${colr}"${K.opAttr(o * Math.sin(Math.PI * k))}/>`;
    // the break: a crest curling over toward the ring at the top
    if (br > .01) {
      const crest: number[][] = [], ph = frac(t * .5 + ri * .3 + j * .5);
      for (let i = 0; i <= 14; i++) { const f = i / 14, a = Math.PI * 1.4 * f; crest.push(scr(c, PT(R.r - .2 - .55 * (1 - Math.cos(a)) * (.6 + .4 * ph), th, top + .35 * Math.sin(a) * (.6 + .4 * ph)))); }
      s += pathEl(crest, colr, 3 * K.SW, { op: br * Math.min(1, o * 1.2) * (.4 + .6 * Math.sin(Math.PI * ph)) });
    }
  }));
  return s;
}
/** air sinking over the pole: comets going down inside the cold pool */
function sinking(c: Cam, ws: WS, t: number) {
  const o = ws.sink ?? 0;
  if (o <= .01) return '';
  const on = col('water', 'face'), lv = o > .85, colr = lv ? K.markOn('power', on, 3.4) : page().muted;
  if (lv) K.mark('sinking', colr, o, on);
  let s = '';
  const spots: P2[] = [[0, 0], [1, .6], [1, 2.2], [1, 3.8], [1, 5.4]];
  spots.forEach(([r, th], i) => {
    const k = frac(t * .35 + i * .21), z1 = lerp(Z + .5, TP + .4, k), z0 = Math.min(Z + .5, z1 + .7), a = scr(c, PT(r, th, z0)), b = scr(c, PT(r, th, z1)), f = Math.sin(Math.PI * k);
    s += pathEl([a, b], colr, 3.2 * K.SW, { op: Math.min(1, o * (lv ? 1 : 1.4)) * f });
    if (lv) s += K.headAt(b, Math.atan2(b[1] - a[1], b[0] - a[0]), 12, colr, o * f);
  });
  return s;
}
/** the jet stream in the troposphere below: a ring of comets that turns wavy (jw) */
function jet(c: Cam, ws: WS, t: number) {
  const o = ws.jet ?? 0;
  if (o <= .01) return '';
  const jw = ws.jw ?? 0, pts: V3[] = [];
  for (let i = 0; i <= 96; i++) { const th = i / 96 * Math.PI * 2, r = JR - (.25 + 1.35 * jw) * (1 - Math.cos(3 * (th - .4))) / 2; pts.push(PT(r, th, JZ)); }
  const lk = ws.lit === 'jet' ? (ws.litK ?? 1) : 0;
  let s = pathEl(pts.map(q => scr(c, q)), K.mixHex(col('air', 'mid'), col('air', 'face', 'lit'), lk), 9 * c.k / 52, { op: .5 * o });
  s += comets(c, pts, PH0(t) * 2.4, o, col('ground', 'face'), 8, 1.1, 'air', 2.4);
  return s;
}
function draw(v: View, t: number) {
  const c = v.cam, ws: WS = v.ws || {};
  K.setLOD(c.k);
  let s = ground(c, ws) + column(c, ws, false) + jet(c, ws, t);
  s += vortex(c, ws, t, 'back') + waves(c, ws, t) + coldPool(c, ws, t) + sinking(c, ws, t) + vortex(c, ws, t, 'front');
  s += column(c, ws, true);
  return s;
}

/* ================= the ring's wind, integrated (it slows, stalls and reverses without a jump) ================= */
let PH: (t: number) => number = t => t, PH0: (t: number) => number = t => t;

/* ================= the magnifier (screen space) ================= */
const dot = (x: number, y: number, r: number, f: string, op = 1, st = '') => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${f}"${st}${K.opAttr(op)}/>`;
/** a parcel of air sinking: squeezed by the denser air below, it shrinks and warms (its molecules crowd and speed up) */
function parcelIn(C0: number[], R: number, t: number) {
  const X = (k: number) => C0[0] + k * R, Y = (k: number) => C0[1] + k * R, P = 5.5, k = frac(t / P), m = inOut(clamp(k / .8)), mt = m * (1 - inOut(clamp((k - .84) / .16)));
  const st = col('structure', 'stroke'), hot = K.markOn('power', page().surface, 3.6), cold = K.markOn('water', page().surface, 3.2);
  // the path down
  let s = pathEl([[X(-.2), Y(-.78)], [X(-.2), Y(.72)]], page().muted, 2, { dash: '6 7', op: .7 });
  s += K.headAt([X(-.2), Y(.78)], Math.PI / 2, 14, page().muted, .8);
  // the parcel: a box that shrinks as it sinks
  const cy = lerp(-.5, .42, m), hs = lerp(.3, .19, m), fill = K.mixHex(col('water', 'face'), col('power', 'face', 'lit'), m);
  const op = clamp(k / .05) * (1 - clamp((k - .82) / .08));
  s += pathEl([[X(-.2 - hs), Y(cy - hs)], [X(-.2 + hs), Y(cy - hs)], [X(-.2 + hs), Y(cy + hs)], [X(-.2 - hs), Y(cy + hs)]], st, 2.2, { close: true, fill, op });
  // its molecules, crowding and jiggling faster as it warms
  for (let i = 0; i < 9; i++) { const gx = (i % 3 - 1) * .55 * hs, gy = (Math.floor(i / 3) - 1) * .55 * hs, j = (.02 + .045 * m) * R; s += dot(X(-.2 + gx) + j * Math.sin(t * (9 + 14 * m) + i * 2.1), Y(cy + gy) + j * Math.cos(t * (8 + 13 * m) + i), R * .03, st, op); }
  // squeeze arrows on the sides, stronger lower down
  for (const sg of [-1, 1]) { const x0 = -.2 + sg * (hs + .2), x1 = -.2 + sg * (hs + .06); s += pathEl([[X(x0), Y(cy)], [X(x1), Y(cy)]], hot, 3, { op: op * m }); s += K.headAt([X(x1), Y(cy)], sg > 0 ? Math.PI : 0, 12, hot, op * m); }
  // a thermometer on the right whose level rises
  const tx = X(.55), ty0 = Y(.55), ty1 = Y(-.6), lv = lerp(lerp(ty0, ty1, .25), lerp(ty0, ty1, .9), mt);
  s += pathEl([[tx - 9, ty1], [tx + 9, ty1], [tx + 9, ty0], [tx - 9, ty0]], st, 2, { close: true, fill: page().surface });
  s += pathEl([[tx - 5, lv], [tx + 5, lv], [tx + 5, ty0 - 3], [tx - 5, ty0 - 3]], 'none', 0, { close: true, fill: K.mixHex(cold, hot, mt) });
  s += dot(tx, ty0 + 10, 15, K.mixHex(cold, hot, mt), 1, ` stroke="${st}" stroke-width="2"`);
  K.mark('squeeze', hot, 1, page().surface); K.mark('thermo', K.mixHex(cold, hot, mt), 1, page().surface);
  return s;
}
function bubbleIn(C0: number[], R: number, t: number, mode: string) {
  let s = `<circle cx="${f1(C0[0])}" cy="${f1(C0[1])}" r="${f1(R + 2)}" fill="${page().surface}"/>`;
  if (mode === 'parcel') s += parcelIn(C0, R, t);
  return s;
}
const BUB = () => A({ c: [1330, 410], r: 215 }, { c: [520, 955], r: 190 });
const magTag = (b: Clock, id: string, t: number) => { if (!has(b, id)) return ''; const B = BUB(); const p = A([B.c[0] + B.r * .55, B.c[1] - B.r - 26], [K.FR.safe.x0 + 4, B.c[1] - B.r - 22]); return K.tagItem(b, id, t, p[0], p[1], 'start'); };
/** just outside the ring in 16:9; beside it on a phone */
const sideTag = (b: Clock, id: string, t: number, kx: number, ky: number) => {
  if (!has(b, id)) return '';
  const B = BUB(), w = [kx < 0 ? B.c[0] - B.r - 16 : B.c[0] + B.r + 16, B.c[1] + ky * B.r];
  const p = A(w, kx < 0 ? [K.FR.safe.x0 + 4, B.c[1] + B.r * .25] : [B.c[0] + B.r * .66, B.c[1] - B.r - 22]);
  return K.tagItem(b, id, t, p[0], p[1], A(kx < 0 ? 'end' : 'start', 'start') as any);
};
function magnifier(b: Clock, t: number, c: Cam, src: V3, mode: string, id: string) {
  const B = BUB(), leave = b.unreveal(t, .8), t0 = b.revealStart;
  const bb: K.Bubble = { src: scr(c, src), r1: A(28, 24), c: B.c, r2: B.r, acc: K.accent('power'), chipId: id, cone: 'apart', inner: () => bubbleIn(B.c, B.r, t, mode) };
  const inBeat = t >= b.a && t <= b.b;
  return (inBeat ? K.bubbleCone(bb, t - t0, leave) : '') + K.bubble(bb, t - t0, leave);
}
/** a thermometer beside the column (screen space), its level rising with the warming */
function thermo(c: Cam, tmp: number, op: number) {
  if (op <= .01) return '';
  const p = scr(c, PT(0, 0, ZT + .2)), x = p[0] + A(-250, -230), y1 = p[1] + 40, y0 = y1 + 150;
  const st = col('structure', 'stroke'), hot = K.markOn('power', page().bg, 3.6), cold = K.markOn('water', page().bg, 3.4), f = K.mixHex(cold, hot, tmp);
  const lv = lerp(y0 - 25, y1 + 12, tmp);
  let s = pathEl([[x - 10, y1], [x + 10, y1], [x + 10, y0], [x - 10, y0]], st, 2, { close: true, fill: page().bg, op });
  s += pathEl([[x - 5, lv], [x + 5, lv], [x + 5, y0 - 2], [x - 5, y0 - 2]], 'none', 0, { close: true, fill: f, op });
  s += dot(x, y0 + 12, 17, f, op, ` stroke="${st}" stroke-width="2"`);
  K.mark('thermo', f, op, page().bg);
  return s;
}

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const C = {
  /** the whole Arctic and its column of air */
  wide: () => A(cam(60, [0, 0, 2.85], 600, 610), cam(46, [0, 0, 2.85], 500, 1150)),
  /** the stratosphere and the ring, closer */
  high: () => A(cam(70, [0, 0, 4.1], 590, 560), cam(58, [0, 0, 4.1], 500, 1100)),
  /** the mountains and the waves rising from them */
  low: () => A(cam(64, [0, 0, 2.5], 590, 600), cam(52, [0, 0, 2.5], 500, 1175)),
  /** the world on the left (16:9) or low (9:16) under a magnifier */
  side: () => A(cam(44, [0, 0, 2.85], 500, 620), cam(36, [0, 0, 2.85], 480, 1330)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
const P = (c: Cam, q: V3) => scr(c, q) as [number, number];
/** captions anchor on the still column: its right edge at the tropopause (16:9), the back of its top ring (9:16) */
const colCap = (c: Cam) => A(capH(P(c, PT(RG, Math.PI / 4, TP)), 'right', { x: 1180 }), capV(P(c, PT(RG, Math.PI * 3 / 4, ZT)), 'top'));
const capBub = (): K.CapPlaceLike => { const B = BUB(); return A(capH([B.c[0], B.c[1] + B.r], 'down', { y: B.c[1] + B.r + 60 }), capV([B.c[0], B.c[1] - B.r], 'top')); };
const lab = (b: Clock, id: string, t: number, c: Cam, q: V3, h: number[], v: number[], ah: 'start' | 'end' = 'start', av: 'start' | 'end' = 'start') => {
  if (!has(b, id)) return '';
  const p = P(c, q);
  return K.label(b, id, t, p, A([p[0] + h[0], p[1] + h[1]], [p[0] + v[0], p[1] + v[1]]), A(ah, av) as any);
};
/* the tag: ONE, carried from the first beat to the end */
const NTS = { id: 'nts', text: 'SCHEMATIC · NOT TO SCALE', phase: 'reveal' as const, at: .3, until: 'keep' as const };
const ntsTag = (b: Clock, t: number) => { if (!has(b, 'nts')) return ''; const p = A([K.FR.safe.x0 + 4, 930], [K.FR.safe.x0 + 4, 1468]); return K.tagItem(b, 'nts', t, p[0], p[1], 'start'); };

/* ================= continuity: each part's state per beat; a beat starts from where the one before ended ================= */
type St = { ring: number; sp: number; wav: number; split: number; cold: number; tmp: number; waves: number; brk: number; sink: number; jet: number; jw: number; spill: number };
const Rr = .45, L = 1;
const ST: Record<string, St> = {
  hook: { ring: L, sp: 1, wav: 0, split: 0, cold: L, tmp: 0, waves: 0, brk: 0, sink: 0, jet: Rr, jw: 0, spill: 0 },
  night: { ring: L, sp: 1, wav: 0, split: 0, cold: L, tmp: 0, waves: 0, brk: 0, sink: 0, jet: Rr, jw: 0, spill: 0 },
  high: { ring: L, sp: 1, wav: 0, split: 0, cold: L, tmp: 0, waves: 0, brk: 0, sink: 0, jet: Rr, jw: 0, spill: 0 },
  cold: { ring: L, sp: 1, wav: 0, split: 0, cold: L, tmp: 0, waves: 0, brk: 0, sink: 0, jet: Rr, jw: 0, spill: 0 },
  waves: { ring: L, sp: 1, wav: .3, split: 0, cold: L, tmp: 0, waves: L, brk: 0, sink: 0, jet: Rr, jw: 0, spill: 0 },
  break: { ring: L, sp: .35, wav: 1, split: 0, cold: L, tmp: 0, waves: L, brk: L, sink: 0, jet: Rr, jw: 0, spill: 0 },
  sink: { ring: L, sp: .3, wav: 1, split: 0, cold: L, tmp: .45, waves: Rr, brk: 0, sink: L, jet: Rr, jw: 0, spill: 0 },
  warm: { ring: L, sp: .25, wav: 1, split: 0, cold: L, tmp: 1, waves: Rr, brk: 0, sink: L, jet: Rr, jw: 0, spill: 0 },
  reverse: { ring: L, sp: -.5, wav: 1, split: 0, cold: L, tmp: 1, waves: Rr, brk: 0, sink: Rr, jet: Rr, jw: 0, spill: 0 },
  split: { ring: L, sp: .5, wav: .6, split: 1, cold: L, tmp: .3, waves: 0, brk: 0, sink: 0, jet: Rr, jw: 0, spill: 0 },
  spill: { ring: Rr, sp: .5, wav: .6, split: 1, cold: L, tmp: .3, waves: 0, brk: 0, sink: 0, jet: L, jw: 0, spill: .3 },
  notalways: { ring: Rr, sp: .5, wav: .6, split: 1, cold: L, tmp: .3, waves: 0, brk: 0, sink: 0, jet: L, jw: 1, spill: 1 },
  'r-ring': { ring: L, sp: 1, wav: 0, split: 0, cold: L, tmp: 0, waves: 0, brk: 0, sink: 0, jet: Rr, jw: 0, spill: 0 },
  'r-warm': { ring: L, sp: .3, wav: 1, split: 0, cold: L, tmp: 1, waves: L, brk: L, sink: L, jet: Rr, jw: 0, spill: 0 },
  'r-split': { ring: L, sp: .5, wav: .6, split: 1, cold: L, tmp: .3, waves: 0, brk: 0, sink: 0, jet: L, jw: 1, spill: 1 },
  hold: { ring: L, sp: .5, wav: .6, split: 1, cold: L, tmp: .3, waves: 0, brk: 0, sink: 0, jet: L, jw: 1, spill: 1 },
};
const into = (b: Clock, t: number, d = 1.2) => inOut(clamp((t - b.a) / Math.max(.6, Math.min(d, b.b - b.a))));
const litK = (b: Clock, t: number) => clamp((t - b.textAt + .35) / .35) * (1 - clamp((t - b.readEnd) / .35));
/** this beat's states at t, blended in from the beat before (over its camera move) */
function st(b: Clock, t: number): St {
  const to = ST[b.id] || ST.hold, from = (b.prev && ST[b.prev.id]) ? endState(b.prev.id) : to, k = inOut(clamp((t - b.a) / Math.max(.6, (b.settleEnd - b.a) || 1.2))), o: any = {};
  (Object.keys(to) as (keyof St)[]).forEach(key => { o[key] = lerp(from[key], to[key], k); });
  return o;
}
/** an ACTION after its label: 0 -> 1 over d seconds, starting `after` s after the item (or after the settle) */
const act = (b: Clock, t: number, id: string, d = 4, after = 1.25) => { const t0 = has(b, id) ? b.at(id) + after : b.settleEnd + 1; return inOut(clamp((t - t0) / d)); };
/** the beat's own change, run as an action after its label, on top of the carried-in state */
type Ch = { id: string; key: keyof St; from?: number | 'prev'; to: number; d?: number; kind: string };
const CHANGE: Record<string, Ch[]> = {
  break: [{ id: 'sl', key: 'sp', from: 1, to: .35, kind: 'slowing' }, { id: 'sl', key: 'wav', from: .3, to: 1, kind: 'slowing' }],
  warm: [{ id: 'dt', key: 'tmp', from: .45, to: 1, d: 5, kind: 'warming' }],
  reverse: [{ id: 'rv', key: 'sp', from: .25, to: -.5, d: 4, kind: 'reversing' }],
  split: [{ id: 'sp2', key: 'split', from: 0, to: 1, d: 6, kind: 'splitting' }, { id: 'sp2', key: 'sp', from: 'prev', to: .5, d: 6, kind: 'splitting' }, { id: 'sp2', key: 'tmp', from: 1, to: .3, d: 6, kind: 'splitting' }],
  spill: [{ id: 'cs', key: 'jw', from: 0, to: 1, d: 5, kind: 'spilling' }, { id: 'cs', key: 'spill', to: 1, d: 5, kind: 'spilling' }],
  // the recap replays the changes slowly (a second after the settle), never as a quick blend
  'r-warm': [{ id: '-', key: 'tmp', from: 'prev', to: 1, d: 3, kind: 'warming' }, { id: '-', key: 'sp', from: 'prev', to: .3, d: 3, kind: 'warming' }, { id: '-', key: 'wav', from: 'prev', to: 1, d: 3, kind: 'warming' }],
  'r-split': [{ id: '-', key: 'split', from: 'prev', to: 1, d: 3.5, kind: 'splitting' }, { id: '-', key: 'tmp', from: 'prev', to: .3, d: 3.5, kind: 'splitting' }, { id: '-', key: 'jw', from: 'prev', to: 1, d: 3.5, kind: 'splitting' }, { id: '-', key: 'spill', from: 'prev', to: 1, d: 3.5, kind: 'splitting' }, { id: '-', key: 'sp', from: 'prev', to: .5, d: 3.5, kind: 'splitting' }, { id: '-', key: 'wav', from: 'prev', to: .6, d: 3.5, kind: 'splitting' }],
};
/** where a beat leaves things: its resting state with its own change run to the end (the next beat starts here) */
function endState(id: string): St {
  const o: St = { ...(ST[id] || ST.hold) };
  (CHANGE[id] || []).forEach(ch => { o[ch.key] = ch.to; });
  return o;
}
function state(b: Clock, t: number): St {
  const o = st(b, t);
  (CHANGE[b.id] || []).forEach(ch => { const f0 = ch.from === 'prev' ? (b.prev && ST[b.prev.id] ? endState(b.prev.id) : ST[b.id])[ch.key] : ch.from ?? o[ch.key]; o[ch.key] = lerp(f0, ch.to, act(b, t, ch.id, ch.d ?? 4)); });
  return o;
}
/** a point on the (unsplit) ring at angle th, wobble included, so a label's leader stays on the band */
const onRing = (th: number, wav: number, t: number): V3 => { const ph = th - AX; return PT(R0 * (1 + .09 * wav * Math.cos(2 * ph + t * .5) + .05 * wav * Math.cos(3 * ph - t * .4)), th, Z); };
const ringPts = (c: Cam): V3[] => Array.from({ length: 12 }, (_, i) => PT(R0, i / 12 * Math.PI * 2, Z));
function actions(b: Clock, t: number, c: Cam) {
  (CHANGE[b.id] || []).slice(0, 1).forEach(ch => { const k = act(b, t, ch.id, ch.d ?? 4); if (k > 0 && k < 1) K.action(ch.kind, c, ringPts(c)); });
}
function setup(T: Timeline) {
  const spAt = (t: number) => { const b = T.clockAt(t); return b ? state(b, t).sp : 1; };
  PH = K.integrator(spAt, T.DURATION + 2);
  PH0 = t => t;
}

/* ================= the beat library (captions are sourced in script.md) ================= */
const view = (b: Clock, t: number, c: Cam, over: string, cap: K.CapPlaceLike, lit?: string, extra: Partial<WS> = {}) => {
  actions(b, t, c);
  return { level: 'L1', cam: c, ws: { ...state(b, t), ...(lit ? { lit, litK: litK(b, t) } : {}), ...extra }, over, cap };
};
const beats: Record<string, BeatDef> = {
  /* 01 the hook */
  hook: {
    acc: 'air',
    text: 'Forecasters say the polar vortex, a ring of wind high above the Arctic, is being disturbed. Here’s how it can break down.',
    short: 'Forecasters say the polar vortex, a ring of wind high above the Arctic, is being disturbed. Here’s how it can break down.',
    shot: C.wide,
    items: [NTS, { id: 'pv', text: 'THE POLAR VORTEX', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'pv', t, c, PT(R0, Math.PI * .1, Z), [120, -170], [110, -150]);
      return view(b, t, c, over, colCap(c), 'ring');
    },
  },
  /* 02 why it forms: the dark, cold Arctic winter */
  night: {
    acc: 'air',
    text: 'As the Arctic slips into winter darkness, the air high above it turns very cold, far colder than the air farther south.',
    short: 'In winter darkness, the air high over the Arctic turns very cold, far colder than the air farther south.',
    shot: C.wide,
    items: [NTS, { id: 'ca', text: 'VERY COLD AIR', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'ca', t, c, PT(1.4, Math.PI * .75, Z - .5), [-230, -150], [-150, -170], 'end', 'end');
      return view(b, t, c, over, colCap(c), 'cold');
    },
  },
  /* 03 where it is: the stratosphere */
  high: {
    acc: 'air',
    text: 'That contrast drives a ring of strong west-to-east winds round the pole, in the stratosphere, roughly 10 to 50 km up.',
    short: 'That contrast drives a ring of strong west-to-east winds, roughly 10 to 50 km up, enclosing the cold air.',
    shot: C.wide,
    items: [NTS, { id: 'we', text: 'WEST-TO-EAST WINDS', at: 1.2 }, { id: 'km', text: '≈ 10–50 km UP', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t), q0 = PT(RG, Math.PI * 5 / 4, TP), q1 = PT(RG, Math.PI * 5 / 4, ZT);
      const over = ntsTag(b, t) + lab(b, 'we', t, c, PT(R0, -Math.PI * .45, Z), [-80, 170], [-60, 190], 'end', 'start') + K.dimItem(b, 'km', t, q0, q1, [-.7, .7, 0], c, { lx: A(26, 0), ly: -(ZT - TP) * c.k / 2 - 24, anchor: 'middle' });
      return view(b, t, c, over, colCap(c), 'ring');
    },
  },
  /* 04 the cold pool it holds */
  cold: {
    acc: 'water',
    text: 'The ring of winds encloses a huge pool of extremely cold air, keeping it locked in over the pole.',
    short: 'The ring of winds encloses a huge pool of extremely cold air, keeping it locked in over the pole.',
    shot: C.high,
    items: [NTS, { id: 'lk', text: 'LOCKED IN', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'lk', t, c, PT(1.6, Math.PI * .75, Z - .4), [-200, -150], [-120, -160], 'end', 'end');
      return view(b, t, c, over, colCap(c), 'cold');
    },
  },
  /* 05 waves from below */
  waves: {
    acc: 'signal',
    text: 'Down below, in our weather, big mountain ranges and the contrast between land and sea stir up giant waves in the air.',
    short: 'Down below, big mountain ranges and the contrast between land and sea stir up giant waves in the air.',
    shot: C.low,
    items: [NTS, { id: 'mt', text: 'MOUNTAINS', at: 1.2 }, { id: 'gw', text: 'GIANT WAVES', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t), m = RANGES[1], m0 = RANGES[0];
      const over = ntsTag(b, t) + lab(b, 'mt', t, c, PT(m0.r + .2, m0.th + .3, .3), [40, 160], [30, 150]) + lab(b, 'gw', t, c, PT(m.r - .2, m.th - .18, Z - .8), [-60, -150], [-40, -150], 'end');
      return view(b, t, c, over, colCap(c), 'mount');
    },
  },
  /* 06 they rise and break against the ring, slowing it */
  break: {
    acc: 'signal',
    text: 'Some of them climb into the stratosphere and break over the ring, like waves on a beach, slowing its winds.',
    short: 'Some climb into the stratosphere and break over the ring, like waves on a beach, slowing its winds.',
    shot: C.wide,
    items: [NTS, { id: 'sl', text: 'WINDS SLOW', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'sl', t, c, onRing(-Math.PI * .45, state(b, t).wav, t), [-80, 170], [-60, 190], 'end', 'start');
      return view(b, t, c, over, colCap(c), 'ring');
    },
  },
  /* 07 the air over the pole sinks, squeezed and warmed */
  sink: {
    acc: 'power',
    text: 'As the ring weakens, the air over the pole sinks fast. As it sinks, it is squeezed, and squeezed air warms up.',
    short: 'As the ring weakens, the air over the pole sinks. Squeezed as it sinks, it warms up.',
    shot: C.side, reveal: .7, push: 0,
    items: [NTS, { id: 'pa', text: 'SINKING AIR', phase: 'reveal', at: .5, until: 'read' }, { id: 'sq', text: 'SQUEEZED', at: 1.2 }, { id: 'wm', text: 'WARMER', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + magnifier(b, t, c, PT(.6, .6, (Z + TP) / 2), 'parcel', 'pa') + magTag(b, 'pa', t) + sideTag(b, 'sq', t, -1, -.1) + sideTag(b, 'wm', t, 1, -.45);
      return view(b, t, c, over, capBub());
    },
  },
  /* 08 a sudden stratospheric warming */
  warm: {
    acc: 'power',
    text: 'Within days, the air high over the pole can warm by 50 °C or more. This is a sudden stratospheric warming.',
    short: 'Within days, the air high over the pole can warm by 50 °C or more: a sudden stratospheric warming.',
    shot: C.wide,
    items: [NTS, { id: 'dt', text: '50 °C OR MORE', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), s = state(b, t), p = scr(c, PT(0, 0, ZT + .2)), x = p[0] + A(-250, -230), y = p[1] + 40;
      const over = ntsTag(b, t) + thermo(c, s.tmp, into(b, t) * (1 - clamp((t - b.readEnd) / .5))) + (has(b, 'dt') ? K.qtyItem(b, 'dt', t, x - 30, y + 230, 'end') : '');
      return view(b, t, c, over, colCap(c), 'cold');
    },
  },
  /* 09 the winds stall and reverse */
  reverse: {
    acc: 'air',
    text: 'The ring’s winds can stall, and even turn around to blow from east to west.',
    short: 'The ring’s winds can stall, and even turn around, east to west.',
    shot: C.high,
    items: [NTS, { id: 'rv', text: 'WINDS REVERSE', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'rv', t, c, onRing(-Math.PI * .45, state(b, t).wav, t), [-80, 150], [-60, 170], 'end', 'start');
      return view(b, t, c, over, colCap(c), 'ring');
    },
  },
  /* 10 the vortex splits */
  split: {
    acc: 'air',
    text: 'The weakened vortex can be pushed off the pole, or pinched and split into two smaller swirls.',
    short: 'The weakened vortex can be pushed off the pole, or split into two smaller swirls.',
    shot: C.wide,
    items: [NTS, { id: 'sp2', text: 'SPLIT IN TWO', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'sp2', t, c, PT(3.4, AX + Math.PI, Z), [-40, -190], [-20, -200], 'end', 'end');
      return view(b, t, c, over, colCap(c), 'ring');
    },
  },
  /* 11 the aftermath below */
  spill: {
    acc: 'air',
    text: 'Weeks later, the effects can reach our weather: the jet stream can turn wavy and let cold air spill south.',
    short: 'Weeks later, the jet stream below can turn wavy and let cold air spill south, but not always.',
    shot: C.wide,
    items: [NTS, { id: 'js', text: 'JET STREAM', at: 1.2 }, { id: 'cs', text: 'COLD AIR SPILLS', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'js', t, c, PT(JR, Math.PI * .9, JZ), [-60, 160], [-40, 150], 'end') + lab(b, 'cs', t, c, A<V3>(PT(3, .4, .05), PT(3, .4 + Math.PI * 4 / 3, .05)), [200, 140], [210, 40]);
      return view(b, t, c, over, colCap(c), 'jet');
    },
  },
  /* 12 not always */
  notalways: {
    acc: 'air',
    text: 'It doesn’t always happen: only about two in three major warmings clearly affect the weather at the surface, and not everywhere.',
    shot: C.wide,
    items: [NTS, { id: 'tt', text: '≈ 2 IN 3', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + (has(b, 'tt') ? K.tagItem(b, 'tt', t, K.FR.safe.x0 + 4, A(180, 760), 'start') : '');
      return view(b, t, c, over, colCap(c), 'jet');
    },
  },
  /* the recap */
  'r-ring': {
    acc: 'air',
    text: 'Each winter, a ring of west-to-east winds high over the dark Arctic encloses a pool of very cold air.',
    shot: C.wide, push: 0,
    items: [NTS],
    view: (b, t) => { const c = b.cam(t); return view(b, t, c, ntsTag(b, t), colCap(c), 'cold'); },
  },
  'r-warm': {
    acc: 'power',
    text: 'Giant waves from below break over it and slow it, and the air over the pole sinks, squeezed and warmed.',
    shot: C.wide, push: 0,
    items: [NTS],
    view: (b, t) => { const c = b.cam(t); return view(b, t, c, ntsTag(b, t), colCap(c), 'cold'); },
  },
  'r-split': {
    acc: 'air',
    text: 'The weakened vortex can shift or split, and weeks later the jet stream can turn wavy and let cold air spill south.',
    shot: C.wide, push: 0,
    items: [NTS],
    view: (b, t) => { const c = b.cam(t); return view(b, t, c, ntsTag(b, t), colCap(c), 'jet'); },
  },
  hold: {
    acc: 'air', text: '', shot: C.wide, items: [NTS],
    view: (b, t) => ({ level: 'L1', cam: b.cam(t), ws: state(b, t), over: ntsTag(b, t) }),
  },
};

const world: K.World = { slug: 'polar-vortex', title: 'How the polar vortex *breaks down*', beats, draw, setup };
export default world;
