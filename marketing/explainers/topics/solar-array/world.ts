/* How a space station solar array unrolls: ONE world, opened in place, and its beat library (SCHEMATIC, NOT TO SCALE).
 * Level L1: a stretch of the station's main TRUSS (along u), one of the ORIGINAL solar wings reaching out from it (along
 * v: a mast with a solar blanket on each side), and in front of it, on a short mast, the NEW ROLL-OUT ARRAY: a yoke at
 * its root, a DRUM at its tip, two slit-tube BOOMS along its edges and the thin solar BLANKET between them. Rolled up,
 * everything is wound on the drum; released, the booms spring back into tubes and push the drum out, unrolling the
 * blanket. A magnifier opens a boom's cross-section (a flat strip when rolled, a tube when open), the drum's coil, and a
 * solar cell. Every motion is a pure function of the beat clock; every number on screen is an item's or a caption's
 * text (script.md sources each). */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A, clamp, inOut, lerp, f1, col, live, accent, page, unit, add, mul } = K;
const pathEl = K.path;
const has = (b: Clock, id: string) => !!b.items[id];
const frac = (x: number) => ((x % 1) + 1) % 1;

/* ================= the world (schematic units) ================= */
const TR = { u0: -4, u1: 4, h: .55 };                                // the truss: a square girder along u, half-size h
/** the original wing: a mast out along v, a blanket each side */
const OW = { v0: 1.6, v1: 12, u0: .35, u1: 2.6 };
/** the new array: root (yoke), direction (out and a little up), full length, half-width */
const R0: V3 = [0, 1.2, 1.2];
const DIR: V3 = unit([0, 1, .13]);
const LMAX = 7.2, HW = 1.35;
const at = (d: number, u = 0): V3 => add(add(R0, mul(DIR, d)), [u, 0, 0]);

type WS = { L?: number; lit?: string; litK?: number; rays?: number; current?: number; old?: number };
/** a part drawn normal, its lit version faded in over it by k (0..1); `mk` builds fresh shapes for each draw (placing them
 *  on screen transforms them in place) */
const emLit = (mk: () => Parameters<typeof K.em>[0], c: Cam, role: string, k: number) => k >= .999 ? K.em(mk(), c, role, 'lit') : K.em(mk(), c, role, 'normal') + (k > .003 ? K.em(mk(), c, role, 'lit', { op: k }) : '');

function truss(c: Cam, lit: number) {
  const S = (q: V3) => scr(c, q), h = TR.h;
  let s = emLit(() => K.box(TR.u0, -h, -h, TR.u1 - TR.u0, 2 * h, 2 * h, { top: 'face' }), c, 'structure', lit);
  // the lattice on the visible faces (top and front)
  for (let u = TR.u0; u < TR.u1 - .01; u += 1) {
    s += pathEl([S([u, -h, h]), S([u + 1, h, h])], col('structure', 'stroke'), 1.2, { op: .6 });
    s += pathEl([S([u, h, h]), S([u + 1, h, -h])], col('structure', 'stroke'), 1.2, { op: .6 });
  }
  return s;
}
/** a solar blanket: a flat panel with its cell grid, on a plane given by its corners */
function blanket(c: Cam, p00: V3, p10: V3, p01: V3, n1: number, n2: number, lit: number, op = 1, tone = 'face') {
  const S = (q: V3) => scr(c, q), p11 = add(p10, add(p01, mul(p00, -1)));
  let s = pathEl([S(p00), S(p10), S(p11), S(p01)], col('power', 'stroke'), 1.6, { close: true, fill: lit <= .003 ? col('power', tone) : lit >= .999 ? col('power', 'face', 'lit') : K.mixHex(col('power', tone), col('power', 'face', 'lit'), lit), op });
  for (let i = 1; i < n1; i++) { const k = i / n1; s += pathEl([S(lerpV(p00, p10, k)), S(lerpV(p01, p11, k))], col('power', 'stroke'), 1, { op: .5 * op }); }
  for (let j = 1; j < n2; j++) { const k = j / n2; s += pathEl([S(lerpV(p00, p01, k)), S(lerpV(p10, p11, k))], col('power', 'stroke'), 1, { op: .5 * op }); }
  return s;
}
const lerpV = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
function oldWing(c: Cam, op: number, lit: number) {
  let s = K.em(K.cylAxis([0, OW.v0 - .4, 0], [0, OW.v1 + .3, 0], .12), c, 'structure');
  for (const sg of [1, -1]) s += blanket(c, [sg * OW.u0, OW.v0, 0], [sg * OW.u1, OW.v0, 0], [sg * OW.u0, OW.v1, 0], 2, 9, lit, op);
  return s;
}
/** the new array, unrolled to length L: the mast and yoke, the blanket, the two booms, the drum at the tip */
function newArray(c: Cam, L: number, lit: string, lk: number) {
  let s = K.em(K.cylAxis([0, .4, TR.h], [0, R0[1], R0[2] - .05], .14), c, 'structure');
  s += K.em(K.cylAxis(at(0, -HW - .15), at(0, HW + .15), .16), c, 'structure');       // the yoke at the root
  if (L > .05) s += blanket(c, at(0, -HW + .1), at(0, HW - .1), at(L, -HW + .1), 2, Math.max(1, Math.round(L / .9)), lit === 'blanket' || lit === 'cells' ? lk : 0, 1, 'mid');
  // the booms: tubes along both edges (lit when they are the subject)
  for (const sg of [-1, 1]) if (L > .05) s += emLit(() => K.cylAxis(at(0, sg * HW), at(L, sg * HW), .08), c, 'signal', lit === 'booms' ? lk : 0);
  // the drum: fat when everything is wound on it, thinner as it pays out
  const rd = lerp(.36, .2, clamp(L / LMAX));
  s += emLit(() => K.cylAxis(at(L, -HW - .2), at(L, HW + .2), rd), c, 'structure', lit === 'drum' ? lk : 0);
  return s;
}
function flows(c: Cam, t: number, ws: WS) {
  let s = '';
  if ((ws.rays ?? 0) > .01) {
    const segs: V3[][] = [];
    for (let k = 0; k < 5; k++) { const q = at(1 + k * 1.3, (k % 2 ? .6 : -.6)); segs.push([add(q, [-.85, -.85, 2.25]), q]); }
    for (let k = 0; k < 3; k++) { const q: V3 = [1.6, 6 + k * 2, 0]; segs.push([add(q, [-.85, -.85, 2.25]), q]); }
    s += K.rays(c, segs, t, { op: ws.rays, w: 1.8, color: K.markOn('power', page().bg, 3.6), on: page().bg });    // 3.6: still 3:1 while it fades
  }
  if ((ws.current ?? 0) > .01) {
    const pts = [scr(c, at(3, 0)), scr(c, at(0, 0)), scr(c, [0, R0[1], R0[2] - .05]), scr(c, [0, .4, TR.h]), scr(c, [-3, 0, TR.h])];
    s += K.current(pts, t * 1.4, { role: 'power', op: ws.current, color: K.markOn('power', col('structure', 'face'), 3.6), on: col('structure', 'face') });
  }
  return s;
}
function draw(v: View, t: number) {
  const c = v.cam, ws: WS = v.ws || {};
  K.setLOD(c.k);
  const L = ws.L ?? LMAX, lit = ws.lit || '';
  const lk = ws.litK ?? 1;
  return truss(c, lit === 'truss' ? lk : 0) + oldWing(c, ws.old ?? 1, lit === 'old' ? lk : 0) + newArray(c, L, lit, lk) + flows(c, t, ws);
}

/* ================= the magnifier (screen space) ================= */
/** a boom's cross-section: a strip of fixed width bent into an arc; s = 0 flat (rolled), 1 a near-closed tube (open) */
function boomSection(cx: number, cy: number, w: number, s: number) {
  const th = Math.max(.02, s * Math.PI * 1.82), rho = w / th, pts: number[][] = [];
  for (let i = 0; i <= 48; i++) { const a = -th / 2 + th * i / 48; pts.push([cx + rho * Math.sin(a), cy - rho * (1 - Math.cos(a)) + rho * (s > .02 ? 1 - Math.cos(th / 2) : 0) * .5]); }
  return pathEl(pts, live('signal'), 9) + pathEl(pts, col('signal', 'stroke'), 1.4, { op: .6 });
}
/** the drum end-on: the blanket and booms wound in a spiral, turning as it pays out */
function drumCoil(cx: number, cy: number, R0p: number, t: number, turns: number) {
  let s = `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R0p * .25)}" fill="${col('structure', 'mid')}" stroke="${col('structure', 'stroke')}" stroke-width="2"/>`;
  // the spiral: its outer end always at the top, where the strip leaves along the tangent, out to the right
  const pts: number[][] = [];
  for (let i = 0; i <= 260; i++) { const a = turns * Math.PI * 2 * i / 260 - Math.PI / 2, r = R0p * (.28 + .7 * i / 260); pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  const e = pts[pts.length - 1], tail = [e, [e[0] + R0p * .9, e[1]]];
  s += pathEl(pts, live('signal'), 4) + pathEl(tail, live('signal'), 4);
  // the turning: the hub's spokes go round, and stitches run along the strip toward its free end
  const rot = t * .9;
  for (let k = 0; k < 3; k++) { const a = rot + k * Math.PI * 2 / 3; s += pathEl([[cx, cy], [cx + R0p * .24 * Math.cos(a), cy + R0p * .24 * Math.sin(a)]], col('structure', 'stroke'), 2.6); }
  s += pathEl([...pts, tail[1]], page().surface, 3, { dash: '6 12', off: -t * 24 });
  K.mark('coil', live('signal'), 1, page().surface);
  return s;
}
/** a solar cell: sunlight in, a current out round a loop */
function cell(C0: number[], R: number, t: number) {
  const X = (k: number) => C0[0] + k * R, Y = (k: number) => C0[1] + k * R;
  let s = pathEl([[X(-.6), Y(-.05)], [X(.6), Y(-.05)], [X(.6), Y(.18)], [X(-.6), Y(.18)]], col('power', 'stroke'), 2, { close: true, fill: col('power', 'face') });
  s += pathEl([[X(-.6), Y(.065)], [X(.6), Y(.065)]], col('power', 'stroke'), 1.4, { dash: '6 5' });
  // light coming in
  for (let k = 0; k < 4; k++) { const x = X(-.45 + k * .3), ph = frac(t * .8 + k * .25); s += pathEl([[x - R * .18, Y(-.7)], [x, Y(-.08)]], col('structure', 'hot'), 2.2, { dash: '8 6', off: -ph * 14 }); }
  // the circuit: up from the right end, over, down to the left end; charges riding it
  const loop = [[X(.6), Y(.065)], [X(.78), Y(.065)], [X(.78), Y(.55)], [X(-.78), Y(.55)], [X(-.78), Y(.065)], [X(-.6), Y(.065)]];
  s += pathEl(loop, col('structure', 'stroke'), 2.4);
  s += K.particles(Array.from({ length: 10 }, (_, i) => loop.map(p => [p[0], p[1]])), t, { role: 'power', r: R * .028, speed: .22 });
  K.mark('light', col('structure', 'hot'), 1, page().surface);
  return s;
}
let MODE_S = 0;
function bubbleIn(C0: number[], R: number, t: number, mode: string) {
  let s = `<circle cx="${f1(C0[0])}" cy="${f1(C0[1])}" r="${f1(R + 2)}" fill="${page().surface}"/>`;
  if (mode === 'boom') { s += boomSection(C0[0], C0[1] + R * .05, R * 1.05, MODE_S); K.mark('boom', live('signal'), 1, page().surface); }
  else if (mode === 'coil') s += drumCoil(C0[0] - R * .15, C0[1], R * .62, t, 5);
  else if (mode === 'cell') s += cell(C0, R, t);
  return s;
}
const BUB = () => A({ c: [1330, 410], r: 215 }, { c: [520, 955], r: 190 });
const BP = (kx: number, ky: number) => { const B = BUB(); return [B.c[0] + kx * B.r, B.c[1] + ky * B.r]; };
const magTag = (b: Clock, id: string, t: number) => { if (!has(b, id)) return ''; const B = BUB(); const p = A([B.c[0] + B.r * .7, B.c[1] - B.r - 26], [K.FR.safe.x0 + 4, B.c[1] - B.r - 22]); return K.tagItem(b, id, t, p[0], p[1], 'start'); };
/** SUNLIGHT: above the ring's top-left in 16:9 (clear of the cone, which comes in from the lower left); beside it on a phone */
const sunTag = (b: Clock, t: number) => {
  if (!has(b, 'sl')) return '';
  const B = BUB(), p = A([B.c[0] - B.r * .85, B.c[1] - B.r - 26], [K.FR.safe.x0 + 4, B.c[1] + B.r * .25]);
  return K.tagItem(b, 'sl', t, p[0], p[1], A('middle', 'start') as any);
};
/** inside the magnifier in 16:9 (or just outside its ring, `out`); beside it on a phone */
const sideTag = (b: Clock, id: string, t: number, kx: number, ky: number, out = false) => {
  if (!has(b, id)) return '';
  const B = BUB(), w = out ? [kx < 0 ? B.c[0] - B.r - 16 : B.c[0] + B.r + 16, B.c[1] + ky * B.r] : BP(kx, ky);
  const p = A(w, kx < 0 ? [K.FR.safe.x0 + 4, B.c[1] + B.r * .25] : [B.c[0] + B.r + 14, B.c[1] - B.r * .35]);
  return K.tagItem(b, id, t, p[0], p[1], A(out ? (kx < 0 ? 'end' : 'start') : 'middle', 'start') as any);
};
function magnifier(b: Clock, t: number, c: Cam, src: V3, mode: string, id: string) {
  const B = BUB(), leave = b.unreveal(t, .8), t0 = b.revealStart;
  const bb: K.Bubble = { src: scr(c, src), r1: A(28, 24), c: B.c, r2: B.r, acc: accent('signal'), chipId: id, cone: 'apart', inner: () => bubbleIn(B.c, B.r, t, mode) };
  const inBeat = t >= b.a && t <= b.b;
  return (inBeat ? K.bubbleCone(bb, t - t0, leave) : '') + K.bubble(bb, t - t0, leave);
}

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const C = {
  /** the truss, the old wing and the new array */
  wide: () => A(cam(52, [0, 5.5, 0], 660, 520), cam(42, [0, 5.5, 0], 470, 1150)),
  /** the new array, closer */
  array: () => A(cam(84, [0, 5, 1.4], 640, 540), cam(64, [0, 5, 1.4], 420, 1150)),
  /** the world on the left (16:9) or low (9:16) under a magnifier */
  side: () => A(cam(46, [0, 5.5, 0], 520, 600), cam(32, [0, 5.5, 0], 600, 1340)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
const P = (c: Cam, q: V3) => scr(c, q) as [number, number];
/** captions anchor on the truss' right end (still) */
const trussCap = (c: Cam, u = 1.5) => A(capH(P(c, [u, 0, TR.h]), 'right', { x: 1180 }), capV(P(c, [TR.u1 - 1, -TR.h, TR.h]), 'top'));
const capBub = (): K.CapPlaceLike => { const B = BUB(); return A(capH([B.c[0], B.c[1] + B.r], 'down', { y: B.c[1] + B.r + 60 }), capV([B.c[0], B.c[1] - B.r], 'top')); };
const lab = (b: Clock, id: string, t: number, c: Cam, q: V3, h: number[], v: number[], ah: 'start' | 'end' = 'start', av: 'start' | 'end' = 'start') => {
  if (!has(b, id)) return '';
  const p = P(c, q);
  return K.label(b, id, t, p, A([p[0] + h[0], p[1] + h[1]], [p[0] + v[0], p[1] + v[1]]), A(ah, av) as any);
};

/* the tag: ONE, carried from the first beat to the end */
const NTS = { id: 'nts', text: 'SCHEMATIC · NOT TO SCALE', phase: 'reveal' as const, at: .3, until: 'keep' as const };
const ntsTag = (b: Clock, t: number) => { if (!has(b, 'nts')) return ''; const p = A([K.FR.safe.x0 + 4, 930], [K.FR.safe.x0 + 4, 1468]); return K.tagItem(b, 'nts', t, p[0], p[1], 'start'); };

/** the unrolling: after its label, the array pays out over `dur` s (an ACTION) */
const ROLL_T = 1.25;
function rollOut(b: Clock, t: number, c: Cam, id: string, dur: number) {
  const t0 = has(b, id) ? b.at(id) + ROLL_T : b.settleEnd + 1, k = clamp((t - t0) / dur);
  if (t >= t0 - .1 && t <= t0 + dur + .1) K.action('unroll', c, [at(0, -HW - .4), at(LMAX + .4, HW + .4), at(LMAX + .4, -HW - .4), at(0, HW + .4)]);
  return LMAX * (k < 1 ? inOut(k) : 1);
}
const into = (b: Clock, t: number, d = 1.2) => inOut(clamp((t - b.a) / Math.max(.6, Math.min(d, b.b - b.a))));
const overMove = (b: Clock, t: number) => inOut(clamp((t - b.a) / Math.max(.6, b.settleEnd - b.a)));
/* continuity across beat changes: the rays, the current and the old wing's strength start where the beat before ended */
const RAYS: Record<string, number> = { stowed: .5, boom: .5, energy: .5, release: .5, nomotor: .7, tension: .8, 'r-roll': .6, 'r-unroll': .7 };
const CUR_END: Record<string, number> = { power: 1, cells: 1, 'r-power': 1, hold: 1 };
const OLD_END: Record<string, number> = { old: .65 };
const rays = (b: Clock, t: number) => { const to = RAYS[b.id] ?? 1, from = b.prev ? RAYS[b.prev.id] ?? 1 : to; return lerp(from, to, into(b, t)); };
/** the current: this beat's own strength, or the last beat's fading out */
const cur = (b: Clock, t: number, own = 0) => Math.max(own, (b.prev ? CUR_END[b.prev.id] ?? 0 : 0) * (1 - into(b, t)));
const curTo1 = (b: Clock, t: number) => lerp(b.prev ? CUR_END[b.prev.id] ?? 0 : 0, 1, into(b, t));
const oldFrom = (b: Clock) => (b.prev ? OLD_END[b.prev.id] ?? 1 : 1);
/** the subject's highlight: fades in as the caption arrives and out as it goes (no one-frame switch) */
const litK = (b: Clock, t: number) => clamp((t - b.textAt + .35) / .35) * (1 - clamp((t - b.readEnd) / .35));

/* ================= the beat library (captions are filled from the sources in script.md) ================= */
const beats: Record<string, BeatDef> = {
  /* 01 the hook: a new array, unrolling itself */
  hook: {
    acc: 'signal',
    text: 'On 29 October two astronauts added the seventh of eight new solar arrays to the space station. It unrolled itself.',
    short: 'On 29 October two astronauts added the seventh of eight new solar arrays to the space station. It unrolled itself.',
    shot: C.wide,
    items: [NTS, { id: 'na', text: 'NEW ARRAY', at: 1.2 }, { id: 'ow', text: 'ORIGINAL WING', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      let over = ntsTag(b, t);
      over += lab(b, 'na', t, c, at(LMAX * .5, 0), [-60, -150], [-40, -140], 'end', 'end');
      over += lab(b, 'ow', t, c, [0, OW.v1 + .3, 0], [-20, 110], [0, 90]);
      return { level: 'L1', cam: c, ws: { L: LMAX, rays: rays(b, t), current: cur(b, t) }, over, cap: trussCap(c) };
    },
  },
  /* 02 the power: 160 to about 215 kilowatts */
  power: {
    acc: 'power',
    text: 'All eight will raise the station’s power from 160 kilowatts to about 215, making up for the worn original wings.',
    short: 'All eight will raise the station’s power from 160 kilowatts to about 215, making up for the worn original wings.',
    shot: C.wide,
    items: [NTS, { id: 'kw', text: '160 → ≈ 215 kW', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      let over = ntsTag(b, t);
      if (has(b, 'kw')) { const p = P(c, [-2, 0, TR.h]); const q = A([p[0] - 60, p[1] - 150], [p[0] - 20, p[1] - 150]); over += K.hair(p, [q[0] - 20, q[1] + 8], b.op('kw', t), 'kw') + K.qtyItem(b, 'kw', t, q[0], q[1], 'end'); }
      return { level: 'L1', cam: c, ws: { L: LMAX, rays: rays(b, t), current: cur(b, t, b.live(t)) }, over, cap: trussCap(c) };
    },
  },
  /* 03 the old wings: 15 years by design, all now older than that */
  old: {
    acc: 'power',
    text: 'The original wings were built to last 15 years. All are now past that age, and they make less power.',
    short: 'The original wings were built to last 15 years. All are now past that age, and they make less power.',
    shot: C.wide,
    items: [NTS, { id: 'ol', text: 'ORIGINAL WING', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'ol', t, c, [0, OW.v1 + .3, 0], [-20, 110], [0, 90]);
      return { level: 'L1', cam: c, ws: { L: LMAX, rays: rays(b, t), current: cur(b, t), lit: 'old', litK: litK(b, t), old: lerp(oldFrom(b), .65, b.live(t)) }, over, cap: trussCap(c) };
    },
  },
  /* 04 in front: the new array shades part of the old one, which keeps working */
  front: {
    acc: 'power',
    text: 'So each new array is mounted in front of an old wing, which keeps making power from its unshaded parts.',
    short: 'So each new array is mounted in front of an old wing, which keeps making power from its unshaded parts.',
    shot: C.wide,
    items: [NTS, { id: 'nw', text: 'NEW ARRAY', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'nw', t, c, at(LMAX * .5, 0), [-60, -150], [-40, -140], 'end', 'end');
      return { level: 'L1', cam: c, ws: { L: LMAX, rays: rays(b, t), current: cur(b, t), old: lerp(oldFrom(b), 1, into(b, t)), lit: 'blanket', litK: litK(b, t) }, over, cap: trussCap(c) };
    },
  },
  /* 05 stowed: rolled on a drum like a tape measure */
  stowed: {
    acc: 'signal',
    text: 'Each array is launched rolled up on a drum: a thin solar blanket wound up together with its two booms.',
    short: 'Each array is launched rolled up on a drum: a thin solar blanket wound up together with its two booms.',
    shot: C.side, reveal: .7, push: 0,
    items: [NTS, { id: 'mc', text: 'THE DRUM, END ON', phase: 'reveal', at: .5, until: 'read' }, { id: 'dr', text: 'DRUM', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), L = LMAX * (1 - overMove(b, t));
      if (t < b.settleEnd) K.moving('reroll', c, [at(0, -HW - .4), at(LMAX + .4, HW + .4), at(LMAX + .4, -HW - .4), at(0, HW + .4)]);
      const over = ntsTag(b, t) + magnifier(b, t, c, at(0, 0), 'coil', 'mc') + magTag(b, 'mc', t) + lab(b, 'dr', t, c, at(0, -HW - .2), [-30, 110], [-20, 100], 'end');
      return { level: 'L1', cam: c, ws: { L, rays: rays(b, t), current: cur(b, t), old: lerp(oldFrom(b), 1, into(b, t)), lit: 'drum', litK: litK(b, t) }, over, cap: capBub() };
    },
  },
  /* 06 the boom: a slit tube, flattened to roll */
  boom: {
    acc: 'signal',
    text: 'Each boom is a carbon-fibre tube slit along its length. It is made round, then flattened and rolled up.',
    short: 'Each boom is a carbon-fibre tube slit along its length, made round, then flattened and rolled up.',
    shot: C.side, reveal: .7, push: 0,
    items: [NTS, { id: 'mb', text: 'A BOOM, CUT ACROSS', phase: 'reveal', at: .5, until: 'read' }, { id: 'tb', text: 'TUBE', at: 1.2 }, { id: 'fl', text: 'FLAT', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      // the cross-section: round, then pressed flat after the second label (and held), then round again at the end
      const tf = has(b, 'fl') ? b.at('fl') : b.settleEnd + 3;
      const u = t - tf + .2, flat = u < 1.4 ? inOut(clamp(u / 1.4)) : .5 + .5 * Math.cos((u - 1.4) * Math.PI * 2 / 5.5);
      MODE_S = 1 - flat * (1 - inOut(clamp((t - b.readEnd + 1.3) / 1.2)));
      const over = ntsTag(b, t) + magnifier(b, t, c, at(0, HW), 'boom', 'mb') + magTag(b, 'mb', t) + sideTag(b, 'tb', t, -.42, .58) + sideTag(b, 'fl', t, .42, .58);
      return { level: 'L1', cam: c, ws: { L: 0, rays: rays(b, t), lit: 'drum', litK: litK(b, t) }, over, cap: capBub() };
    },
  },
  /* 07 the energy: rolled flat, the booms store it like a spring */
  energy: {
    acc: 'signal',
    text: 'Flattened and rolled, the booms store energy in their bent walls, like a wound-up spring.',
    short: 'Flattened and rolled, the booms store energy in their bent walls, like a wound-up spring.',
    shot: C.array,
    items: [NTS, { id: 'se', text: 'STORED ENERGY', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'se', t, c, at(0, -HW - .2), [-150, 90], [-120, 110], 'end', 'end');
      return { level: 'L1', cam: c, ws: { L: 0, rays: rays(b, t), lit: 'drum', litK: litK(b, t) }, over, cap: trussCap(c, -1.5) };
    },
  },
  /* 08 the release: the booms spring back into tubes and push the drum out */
  release: {
    acc: 'signal',
    text: 'Once the astronauts release it, the booms spring back into tubes, pushing the drum outward and unrolling the blanket.',
    short: 'Once released, the booms spring back into tubes, pushing the drum outward and unrolling the blanket.',
    shot: C.array,
    items: [NTS, { id: 'bm', text: 'BOOMS', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), L = rollOut(b, t, c, 'bm', A(8, 6.5));
      // above the far boom's root: clear of the boom, the blanket and the drum as they pay out below it
      const over = ntsTag(b, t) + lab(b, 'bm', t, c, at(.6, -HW), [-150, -70], [-140, -110], 'end', 'end');
      return { level: 'L1', cam: c, ws: { L, rays: rays(b, t), lit: 'booms', litK: litK(b, t) }, over, cap: trussCap(c, -1.5) };
    },
  },
  /* 09 no motor: about ten minutes, on its own */
  nomotor: {
    acc: 'signal',
    text: 'No motor drives it: the array unrolls on its own in about 10 minutes, and the straightened booms then hold it out.',
    short: 'No motor drives it: the array unrolls on its own in about 10 minutes, and the booms then hold it out.',
    shot: C.array,
    items: [NTS, { id: 'tm', text: '≈ 10 min', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      let over = ntsTag(b, t);
      if (has(b, 'tm')) { const p = P(c, at(LMAX, HW + .3)); const q = A([p[0] + 60, p[1] + 100], [p[0] + 30, p[1] + 110]); over += K.hair(p, [q[0] - 8, q[1] - 26], b.op('tm', t), 'tm') + K.qtyItem(b, 'tm', t, q[0], q[1], 'start'); }
      return { level: 'L1', cam: c, ws: { L: LMAX, rays: rays(b, t), lit: 'booms', litK: litK(b, t) }, over, cap: trussCap(c, -1.5) };
    },
  },
  /* 10 tension: the blanket stretched between drum and root */
  tension: {
    acc: 'power',
    text: 'The thin blanket is pulled tight between the tip and the base, which keeps it flat and stiff in space.',
    short: 'The thin blanket is pulled tight between the tip and the base, which keeps it flat and stiff in space.',
    shot: C.array,
    items: [NTS, { id: 'bl', text: 'BLANKET', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'bl', t, c, at(LMAX * .45, 0), [185, 95], [95, 125]);
      return { level: 'L1', cam: c, ws: { L: LMAX, rays: rays(b, t), lit: 'blanket', litK: litK(b, t) }, over, cap: trussCap(c, -1.5) };
    },
  },
  /* 11 the cells: sunlight to current */
  cells: {
    acc: 'power',
    text: 'Its solar cells turn sunlight straight into electric current, which flows down into the station’s power system.',
    short: 'Its solar cells turn sunlight straight into electric current, which flows into the station’s power system.',
    shot: C.side, reveal: .7, push: 0,
    items: [NTS, { id: 'mx', text: 'A SOLAR CELL', phase: 'reveal', at: .5, until: 'read' }, { id: 'sl', text: 'SUNLIGHT', at: 1.2 }, { id: 'cu', text: 'CURRENT', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + magnifier(b, t, c, at(LMAX * .5, .5), 'cell', 'mx') + magTag(b, 'mx', t) + sunTag(b, t) + sideTag(b, 'cu', t, 1, .55, true);
      return { level: 'L1', cam: c, ws: { L: LMAX, rays: rays(b, t), current: cur(b, t, b.live(t)), lit: 'cells', litK: litK(b, t) }, over, cap: capBub() };
    },
  },
  /* the recap (long cut) */
  'r-roll': {
    acc: 'signal', text: 'Rolled flat on a drum, the slit-tube booms store energy like a spring.',
    shot: C.side, reveal: .7, push: 0, items: [NTS, { id: 'mr', text: 'A BOOM, CUT ACROSS', phase: 'reveal', at: .5, until: 'read' }],
    view: (b, t) => { const c = b.cam(t); MODE_S = 1 - (.5 - .5 * Math.cos((t - b.a) * 1.2)) * (1 - inOut(clamp((t - b.readEnd + 1.3) / 1.2))); return { level: 'L1', cam: c, ws: { L: LMAX, rays: rays(b, t), current: cur(b, t) }, over: ntsTag(b, t) + magnifier(b, t, c, at(0, HW), 'boom', 'mr') + magTag(b, 'mr', t), cap: capBub() }; },
  },
  'r-unroll': {
    acc: 'signal', text: 'Released, they spring back into tubes, unroll the blanket and hold it out, with no motor.',
    shot: C.array, push: 0, items: [NTS],
    view: (b, t) => { const c = b.cam(t), k = .5 - .5 * Math.cos((t - b.a) * .45), L = LMAX * (1 - .35 * k * clamp((b.b - t) / 2)); K.moving('unroll', c, [at(0, -HW - .4), at(LMAX + .4, HW + .4), at(LMAX + .4, -HW - .4), at(0, HW + .4)]); return { level: 'L1', cam: c, ws: { L, rays: rays(b, t), lit: 'booms', litK: litK(b, t) }, over: ntsTag(b, t), cap: trussCap(c, -1.5) }; },
  },
  'r-power': {
    acc: 'power', text: 'With all eight in front of the old wings, the station will have about 215 kilowatts.',
    shot: C.wide, items: [NTS],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: { L: LMAX, rays: rays(b, t), current: curTo1(b, t) }, over: ntsTag(b, t), cap: trussCap(c) }; },
  },
  hold: {
    acc: 'power', text: '', shot: C.wide, items: [NTS],
    view: (b, t) => ({ level: 'L1', cam: b.cam(t), ws: { L: LMAX, rays: rays(b, t), current: curTo1(b, t) }, over: ntsTag(b, t) }),
  },
};

const world: K.World = { slug: 'solar-array', title: 'How a space station solar array *unrolls*', beats, draw, setup: (_T: Timeline) => {} };
export default world;
