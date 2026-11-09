/* How an octopus squeezes through a tiny hole: ONE world, opened in place, and its beat library (SCHEMATIC, NOT TO
 * SCALE). Level L1: two clear ACRYLIC BOXES joined by a PARTITION with a round HOLE, and an OCTOPUS in the left box: a
 * soft MANTLE, a HEAD with two eyes, and eight ARMS drawn as tapering curves. Its only hard parts (a BEAK and a CARTILAGE
 * CASE round the brain) glow inside the head when named. A magnifier opens an arm as a muscular hydrostat (thinner
 * means longer, the volume kept). The escape runs in steps: one arm probes the hole, more arms thread through and grip
 * the wall with their suckers, then the body squeezes through (squashed thinner and longer to fit); with a narrower
 * hole, all the arms go first and the body follows as a step of its own. Every motion is a pure function of the beat
 * clock; every number on screen is an item's or a caption's text (script.md sources each). */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A, clamp, inOut, lerp, f1, col, page } = K;
const pathEl = K.path;
const has = (b: Clock, id: string) => !!b.items[id];

/* ================= the world (units: schematic) ================= */
const BX = 3.2, BV = 1.2, BH = 2.2;                    // each box: length along u, half-depth, height
const HC: V3 = [0, 0, 1.05];                           // the hole's centre in the partition (u = 0)
const RW = .42, RN = .2;                               // the hole's radius: wide (wider than the eye gap) and narrow
const EG = .5;                                         // the gap between the eyes
const MA = .58, MB = .46, HR = .32;                    // the mantle's half-length and half-width, the head's radius
const REST: V3 = [-1.75, .05, .5];                     // where the mantle sits in the left box
const PASS: V3 = [1.75, .05, .55];                     // where it ends up in the right box
type WS = { lit?: string; litK?: number; rh?: number; hard?: number; eyes?: number; pool?: number[] };

const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** the mantle's path through the hole: s = 0 resting, .5 in the hole, 1 through */
function bodyAt(s: number): V3 {
  const k = clamp(s);
  if (k < .5) { const q = inOut(k * 2); return [lerp(REST[0], HC[0], q), lerp(REST[1], 0, q), lerp(REST[2], HC[2], Math.sin(q * Math.PI / 2))]; }
  const q = inOut((k - .5) * 2); return [lerp(HC[0], PASS[0], q), lerp(0, PASS[1], q), lerp(HC[2], PASS[2], 1 - Math.cos(q * Math.PI / 2))];
}

/* ================= the octopus's pose, per beat ================= */
// p: for each arm, how far through the hole it is (0 resting, 1 through); s: the body's way through; f: fade
type Pose = { p: number[]; s: number; rh: number };
const P0 = (): number[] => [0, 0, 0, 0, 0, 0, 0, 0];
let TL: Timeline | null = null;
/** an arm's three control points: root, middle, tip, given the body's progress s and the arm's progress p */
function armCtl(i: number, s: number, p: number, t: number, rh: number): V3[] {
  const head = add(bodyAt(Math.min(s + .12, 1)), [MA + .25, 0, 0]);
  const phi = (i / 8) * Math.PI * 2 + .3, root: V3 = [head[0] + .1, head[1] + .2 * Math.cos(phi), head[2] - .12 + .14 * Math.sin(phi)];
  // resting: splayed on the floor round the body, swaying gently
  const tk = TL && TL.beats.length ? clamp((TL.beats[0].a - t) / 1.5) : 0;
  const psi = (-150 + i * 300 / 7) * Math.PI / 180 + (.2 + .3 * tk) * Math.sin(t * (.9 + .9 * tk) + i * 1.7), reach = .92 + (.18 + .22 * tk) * Math.sin(t * (.7 + .8 * tk) + i * 2.3);
  const restT: V3 = [root[0] + reach * Math.cos(psi), root[1] + reach * Math.sin(psi) * .9, .05], restM: V3 = [(root[0] + restT[0]) / 2, (root[1] + restT[1]) / 2, .3 + (.14 + .22 * tk) * Math.sin(t * (1.1 + tk) + i * .9)];
  // through: two arms grip the wall round the hole (suckers), the others lie on the far floor
  const g = i % 4 === 1, a = i * 1.1;
  const thrT: V3 = g ? [.07, .5 * Math.cos(a) + .05 * Math.sin(t * 1.3 + i), HC[2] + .48 * Math.sin(a)] : [1.0 + .35 * Math.cos(a + t * .5), .7 * Math.sin(a), .05];
  const holeIn: V3 = [-.05, .55 * rh * Math.cos(phi), HC[2] + .55 * rh * Math.sin(phi)];
  let M: V3, T: V3;
  if (p < .5) { const k = inOut(p * 2); T = lerp3(restT, holeIn, k); M = lerp3(restM, lerp3(root, holeIn, .5), k); }
  else { const k = inOut((p - .5) * 2); T = lerp3(add(holeIn, [.1, 0, 0]), thrT, k); M = holeIn; }
  // once the body has gone through, the middles follow it
  if (s > .5) { const k = inOut((s - .5) * 2); M = lerp3(M, lerp3(root, T, .5), k); }
  return [root, M, T];
}
const bez = (P: V3[], u: number): V3 => { const a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u; return [a * P[0][0] + b * P[1][0] + c * P[2][0], a * P[0][1] + b * P[1][1] + c * P[2][1], a * P[0][2] + b * P[1][2] + c * P[2][2]]; };

/* ================= drawing ================= */
function glassBox(c: Cam, u0: number, op = 1) {
  return K.em(K.box(u0, -BV, 0, BX, 2 * BV, BH, { top: 'face' }), c, 'water', 'lit', { op: .1 * op }) + K.em(K.glass(K.box(u0, -BV, 0, BX, 2 * BV, BH, { top: 'face' })), c, 'water', 'normal', { op });
}
/** the partition: a clear plate at u = 0 with the round hole */
function partition(c: Cam, rh: number, lit: number) {
  const PG = page(), corners: V3[] = [[0, -BV, 0], [0, BV, 0], [0, BV, BH], [0, -BV, BH]].map(q => q as V3), cp = corners.map(q => scr(c, q));
  const hole = Array.from({ length: 49 }, (_, k) => scr(c, [0, rh * Math.cos(k / 48 * Math.PI * 2), HC[2] + rh * Math.sin(k / 48 * Math.PI * 2)]));
  const id = K.uid('hm'), hc = col('water', 'stroke'), rimC = lit > .01 ? K.mixHex(hc, K.accent('signal'), lit) : hc;
  return `<defs><mask id="${id}"><rect x="0" y="0" width="4000" height="4000" fill="white"/><path d="${K.pth(hole, true)}" fill="black"/></mask></defs>` +
    `<path d="${K.pth(cp, true)}" fill="${col('water', 'face', 'lit')}" fill-opacity=".22" stroke="${hc}" stroke-width="1.6" mask="url(#${id})"/>` +
    pathEl(hole, rimC, 2.6 + 1.6 * lit, { close: true }) + `<path d="${K.pth(cp, true)}" fill="none" stroke="${PG.muted}" stroke-width="1" opacity=".5"/>`;
}
function draw(v: View, t: number) {
  const c = v.cam, ws: WS = v.ws || {};
  K.setLOD(c.k);
  const ps: Pose = poseOf(t), rh = ws.rh ?? ps.rh, lk = (id: string) => (ws.lit === id ? ws.litK ?? 1 : 0);
  let back = '', front = '';
  // the octopus: arms as tapering strokes, split at the partition so the far side is drawn behind it
  const body = bodyAt(ps.s), oc = col('power', 'face', 'lit'), os = col('power', 'stroke'), armLit = lk('arms');
  K.mark('octopus', K.markOn('power', page().bg, 3), 1);
  for (let i = 0; i < 8; i++) {
    const P = armCtl(i, ps.s, ps.p[i], t, rh), lit = (ws.pool && ws.pool[i]) ? 1 : 0;
    for (let k = 0; k < 14; k++) {
      const a = bez(P, k / 14), b = bez(P, (k + 1) / 14), w = (16 - k * 1.0) * c.k / 110;
      const seg = pathEl([scr(c, a), scr(c, b)], os, w + 3, { cap: 'round' }) + pathEl([scr(c, a), scr(c, b)], lit || armLit > .5 ? K.mixHex(oc, K.accent('power'), .45) : oc, w, { cap: 'round' });
      if ((a[0] + b[0]) / 2 < 0) back += seg; else front += seg;
    }
    // suckers on the arms gripping the wall
    if (i % 4 === 1 && ps.p[i] > .9) { const tp = scr(c, P[2]); front += K.circle(tp, 6 * c.k / 110, os, { op: .9 }) + K.circle([tp[0] - 7, tp[1] + 5], 4.5 * c.k / 110, os, { op: .8 }); }
  }
  // the mantle: thinner and longer while it is in the hole (its volume kept), and the head in front
  const near = clamp(1 - Math.abs(body[0]) / (MA + .5)), bw = lerp(MB, Math.max(rh * 1.02, MB * .45), near), ba = Math.min(MA * Math.pow(MB / bw, 2), MA * 2.6);
  const bp = scr(c, body), dir = [.866, .5], L = Math.hypot(dir[0], dir[1]), ux = dir[0] / L, uy = dir[1] / L, ang = Math.atan2(uy, ux) * 180 / Math.PI;
  const breath = 1 + .06 * Math.sin(t * 1.3);
  const mantle = `<ellipse cx="${f1(bp[0])}" cy="${f1(bp[1] - 6)}" rx="${f1(ba * c.k * 1.12 * breath)}" ry="${f1(bw * c.k * 1.05 * breath)}" transform="rotate(${f1(ang)} ${f1(bp[0])} ${f1(bp[1] - 6)})" fill="${oc}" stroke="${os}" stroke-width="2.6"/>`;
  const headW = add(bodyAt(Math.min(ps.s + .12, 1)), [MA + .05, 0, .08]), hp = scr(c, headW), hrr = Math.min(HR, Math.max(rh * 1.1, HR * .7) + (1 - clamp(1 - Math.abs(headW[0]) / .6)) * HR) * c.k * 1.1;
  const hardK = ws.hard ?? 0, PG = page();
  let head = `<circle cx="${f1(hp[0])}" cy="${f1(hp[1])}" r="${f1(hrr)}" fill="${oc}" stroke="${os}" stroke-width="2.6"/>`;
  // the eyes (and the gap between them when it is measured)
  const e1 = scr(c, add(headW, [.12, -EG / 2, .1])), e2 = scr(c, add(headW, [.12, EG / 2, .1]));
  head += K.circle(e1, 6.5 * c.k / 110, PG.surface, { stroke: os, w: 2 }) + K.circle(e2, 6.5 * c.k / 110, PG.surface, { stroke: os, w: 2 }) + K.circle(e1, 2.8 * c.k / 110, PG.ink) + K.circle(e2, 2.8 * c.k / 110, PG.ink);
  if ((ws.eyes ?? 0) > .01) {
    const dc = K.markOn('signal', PG.bg, 3), o = ws.eyes!, d1 = [e1[0], e1[1] - 16], d2 = [e2[0], e2[1] - 16];
    K.mark('eye-gap', dc, o);
    head += pathEl([d1, d2], dc, 2.6, { op: o }) + pathEl([[d1[0], d1[1] - 7], [d1[0], d1[1] + 7]], dc, 2.6, { op: o }) + pathEl([[d2[0], d2[1] - 7], [d2[0], d2[1] + 7]], dc, 2.6, { op: o });
  }
  // the hard parts, glowing inside the head: the cartilage case round the brain, and the beak
  if (hardK > .01) {
    const hc = K.markOn('signal', oc, 3);
    K.mark('hard-parts', hc, hardK, oc);
    head += `<ellipse cx="${f1(hp[0] - 4)}" cy="${f1(hp[1] - 4)}" rx="${f1(hrr * .55)}" ry="${f1(hrr * .42)}" fill="none" stroke="${hc}" stroke-width="3"${K.opAttr(hardK)}/>`;
    const bk = [hp[0] + hrr * .45, hp[1] + hrr * .45];
    head += pathEl([[bk[0] - 8, bk[1] - 6], [bk[0] + 9, bk[1]], [bk[0] - 8, bk[1] + 6]], hc, 1, { close: true, fill: hc, op: hardK });
  }
  const octoFront = body[0] >= 0;
  let s = glassBox(c, -BX, 1) + back;
  if (!octoFront) s += mantle + head;
  s += partition(c, rh, lk('hole'));
  if (octoFront) s += mantle + head;
  s += front + glassBox(c, 0, .55);
  K.moving('octopus', c, [add(body, [-MA, -MB, -.3]), add(body, [MA + .6, MB, .5])]);
  return s;
}

/* ================= the poses, keyed to the beat clock ================= */
/** the beat's own action: after its label, over d seconds (read, then watch) */
const actK = (b: Clock, t: number, id: string, d: number) => { const t0 = has(b, id) ? b.at(id) + 1.25 : b.settleEnd + 1; return inOut(clamp((t - t0) / d)); };
function poseOf(t: number): Pose {
  const b = TL ? (() => { try { return TL!.clockAt(t); } catch { return null; } })() : null;
  if (!b) return { p: P0(), s: 0, rh: RW };
  return POSE[b.id === 'hold' && b.prev ? b.prev.id : b.id]?.(b, t) ?? { p: P0(), s: 0, rh: RW };
}
const POSE: Record<string, (b: Clock, t: number) => Pose> = {
  probe: (b, t) => { const k = actK(b, t, 'pr', 3); return { p: [k, 0, 0, 0, 0, 0, 0, 0], s: 0, rh: RW }; },
  shift: (b, t) => { const k = actK(b, t, 'gr', 4); return { p: [1, k, clamp(k * 1.3 - .1), clamp(k * 1.3 - .3), 0, k, 0, 0], s: 0, rh: RW }; },
  squeeze: (b, t) => { const k = actK(b, t, 'sq', 5.5); return { p: [1, 1, 1, 1, clamp(k * 1.6 - .3), 1, clamp(k * 1.6 - .5), clamp(k * 1.6 - .6)], s: k, rh: RW }; },
  small: (b, t) => ({ p: P0(), s: 0, rh: RN }),
  split: (b, t) => { const k = actK(b, t, 'af', 4), k2 = actK(b, t, 'bf', 5.5); return { p: [k, k, k, k, k, k, k, k].map((v, i) => clamp(v * 1.2 - i * .03)), s: k2, rh: RN }; },
  limit: (b, t) => ({ p: [1, 1, 1, 1, .5, 1, .5, .5], s: .38 + .03 * Math.sin(t * 1.1), rh: RN }),
  'r-steps': (b, t) => { const k = clamp((t - b.settleEnd) / Math.max(4, (b.b - b.settleEnd) * .85)); return { p: [0, 1, 2, 3, 4, 5, 6, 7].map(i => clamp(k * 3 - (i < 1 ? 0 : i < 5 ? .5 + i * .05 : 1.2))), s: clamp(k * 2.2 - 1.1), rh: RW }; },
  'r-tight': (b, t) => { const k = clamp((t - b.settleEnd) / Math.max(4, (b.b - b.settleEnd) * .85)); return { p: [0, 1, 2, 3, 4, 5, 6, 7].map(() => clamp(k * 2.2)), s: clamp(k * 2.4 - 1.3), rh: RN }; },
};
function setup(T: Timeline) { TL = T; }

/* ================= the magnifier: an arm as a muscular hydrostat ================= */
function armIn(C0: number[], Rb: number, t: number) {
  const PG = page(), sc = Rb / 200, cx = C0[0], cy = C0[1], oc = col('power', 'face', 'lit'), os = col('power', 'stroke');
  let s = `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(Rb + 2)}" fill="${PG.surface}"/>`;
  // a piece of arm: as it narrows it lengthens, its area (its volume) kept
  const k = .5 + .5 * Math.sin(t * 1.1), w = lerp(64, 30, k) * sc, L = (64 * 120) / lerp(64, 30, k) * sc;
  s += `<rect x="${f1(cx - L / 2)}" y="${f1(cy - w / 2)}" width="${f1(L)}" height="${f1(w)}" rx="${f1(w / 2)}" fill="${oc}" stroke="${os}" stroke-width="3"/>`;
  // muscle fibres: rings and lengthwise lines
  for (let j = 1; j < 6; j++) { const x = cx - L / 2 + L * j / 6; s += pathEl([[x, cy - w / 2 + 3], [x, cy + w / 2 - 3]], os, 1.6, { op: .6 }); }
  s += pathEl([[cx - L / 2 + w / 2, cy], [cx + L / 2 - w / 2, cy]], os, 1.6, { op: .6 });
  // arrows: squeezed in from the sides, longer at the ends
  const ac = K.markOn('signal', PG.surface, 3);
  K.mark('squeeze', ac, 1, PG.surface);
  const ar = (x0: number, y0: number, x1: number, y1: number) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, hb = [x1 - ux * 12, y1 - uy * 12]; return pathEl([[x0, y0], hb], ac, 3.4, { cap: 'butt' }) + pathEl([[x1, y1], [hb[0] - uy * 8, hb[1] + ux * 8], [hb[0] + uy * 8, hb[1] - ux * 8]], ac, 1, { close: true, fill: ac }); };
  s += ar(cx, cy - w / 2 - 54 * sc, cx, cy - w / 2 - 8 * sc) + ar(cx, cy + w / 2 + 54 * sc, cx, cy + w / 2 + 8 * sc);
  s += ar(cx + L / 2 + 6 * sc, cy, cx + L / 2 + 40 * sc, cy) + ar(cx - L / 2 - 6 * sc, cy, cx - L / 2 - 40 * sc, cy);
  return s;
}
/** the hole seen face-on, the bases of the eight arms crowding through it round the beak */
function holeIn(C0: number[], Rb: number, t: number) {
  const PG = page(), sc = Rb / 200, cx = C0[0], cy = C0[1], oc = col('power', 'face', 'lit'), os = col('power', 'stroke'), R = 130 * sc;
  let s = `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(Rb + 2)}" fill="${PG.surface}"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(Rb + 2)}" fill="${col('water', 'face', 'lit')}" fill-opacity=".35"/>`;
  s += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R)}" fill="${PG.surface}" stroke="${col('water', 'stroke')}" stroke-width="4"/>`;
  const sq = .92 + .06 * Math.sin(t * 1.2);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + .2, r = R * .62 * sq; s += K.circle([cx + r * Math.cos(a), cy + r * Math.sin(a)], R * .3 * (1.02 - .04 * Math.sin(t * 1.2 + i)), oc, { stroke: os, w: 2.4 }); }
  const hc = K.markOn('signal', oc, 3);
  K.mark('beak', hc, 1, PG.surface);
  s += pathEl([[cx - 14 * sc, cy - 12 * sc], [cx + 18 * sc, cy], [cx - 14 * sc, cy + 12 * sc]], hc, 1, { close: true, fill: hc });
  return s;
}
const BUB = () => A({ c: [1330, 400], r: 215 }, { c: [540, 965], r: 185 });
const magTag = (b: Clock, id: string, t: number) => { if (!has(b, id)) return ''; const B = BUB(); const p = A([B.c[0] + B.r * .45, B.c[1] - B.r - 26], [B.c[0], B.c[1] - B.r * .7]); return K.tagItem(b, id, t, p[0], p[1], A('start', 'middle') as any); };
const sideTag = (b: Clock, id: string, t: number, ky: number) => { if (!has(b, id)) return ''; const B = BUB(), p = A([B.c[0] + B.r + 16, B.c[1] + ky * B.r], [B.c[0], B.c[1] + B.r * .72]); return K.tagItem(b, id, t, p[0], p[1], A('start', 'middle') as any); };
function magnifier(b: Clock, t: number, c: Cam, src: V3, id: string, inner: (C0: number[], R: number) => string) {
  const B = BUB(), leave = b.unreveal(t, .8), t0 = b.revealStart;
  const bb: K.Bubble = { src: scr(c, src), r1: A(34, 28), c: B.c, r2: B.r, acc: K.accent(b.acc), chipId: id, cone: 'apart', inner: () => inner(B.c, B.r) };
  const inBeat = t >= b.a && t <= b.b;
  return (inBeat ? K.bubbleCone(bb, t - t0, leave) : '') + K.bubble(bb, t - t0, leave);
}

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const C = {
  /** both boxes, the caption on the right (16:9) or above (9:16) */
  wide: () => A(cam(100, [0, 0, .9], 640, 620), cam(72, [0, 0, .9], 500, 1150)),
  /** closer on the octopus at rest */
  near: () => A(cam(150, [-1.2, 0, .7], 600, 600), cam(110, [-1.1, 0, .7], 480, 1150)),
  /** the boxes lower left, a magnifier upper right (16:9) or above (9:16) */
  bub: () => A(cam(85, [0, 0, .9], 560, 720), cam(62, [0, 0, .9], 500, 1380)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
const P = (c: Cam, q: V3) => scr(c, q) as [number, number];
/** captions anchor on the right box (it never moves): its far top corner (16:9), the partition's top (9:16) */
const boxCap = (c: Cam) => A(capH(P(c, [BX, BV, BH * .55]), 'right', { x: 1180 }), capV(P(c, [0, -BV, BH]), 'top'));
const capBub = (): K.CapPlaceLike => { const B = BUB(); return A(capH([B.c[0], B.c[1] + B.r], 'down', { y: B.c[1] + B.r + 60 }), capV([B.c[0], B.c[1] - B.r], 'top')); };
const lab = (b: Clock, id: string, t: number, c: Cam, q: V3, h: number[], v: number[], ah: 'start' | 'end' = 'start', av: 'start' | 'end' = 'start') => {
  if (!has(b, id)) return '';
  const p = P(c, q);
  return K.label(b, id, t, p, A([p[0] + h[0], p[1] + h[1]], [p[0] + v[0], p[1] + v[1]]), A(ah, av) as any);
};
const NTS = { id: 'nts', text: 'SCHEMATIC · NOT TO SCALE', phase: 'reveal' as const, at: .3, until: 'keep' as const };
const ntsTag = (b: Clock, t: number) => { if (!has(b, 'nts')) return ''; const p = A([K.FR.safe.x0 + 4, 165], [K.FR.safe.x0 + 4, 1468]); return K.tagItem(b, 'nts', t, p[0], p[1], 'start'); };

/* ================= per beat ================= */
const litK = (b: Clock, t: number) => clamp((t - b.textAt + .35) / .35) * (1 - clamp((t - b.readEnd) / .35));
function view(b: Clock, t: number, c: Cam, over: string, cap: K.CapPlaceLike, lit?: string, extra: Partial<WS> = {}): View {
  return { level: 'L1', cam: c, ws: { ...(lit ? { lit, litK: litK(b, t) } : {}), ...extra }, over, cap };
}
const into = (b: Clock, t: number) => inOut(clamp((t - b.a) / Math.max(.6, b.settleEnd - b.a)));
const outof = (b: Clock, t: number) => 1 - clamp((t - b.b + 1) / 1);
/** the octopus's own move, declared while it runs (labels come first) */
function moving(b: Clock, t: number, c: Cam, id: string, d: number) {
  if (!has(b, id)) return;
  const t0 = b.at(id) + 1.25;
  if (t > t0 && t < t0 + d) K.action('squeezing', c, [[-2.4, -1, 0], [2.4, 1, 1.8]]);
}
const headAt = (s = 0): V3 => add(bodyAt(Math.min(s + .12, 1)), [MA + .05, 0, .08]);

/* ================= the beat library (captions are sourced in script.md) ================= */
const beats: Record<string, BeatDef> = {
  hook: {
    acc: 'power',
    text: 'Octopuses can squeeze through holes smaller than their bodies. A new study filmed how they do it, step by step.',
    short: 'Octopuses can squeeze through holes smaller than their bodies. A new study filmed how they do it, step by step.',
    shot: C.wide,
    items: [NTS],
    view: (b, t) => { const c = b.cam(t); return view(b, t, c, ntsTag(b, t), boxCap(c)); },
  },
  boneless: {
    acc: 'power',
    text: 'An octopus has no bones. Its arms are muscle that keeps its volume, so as an arm gets thinner, it gets longer.',
    short: 'An octopus has no bones. Its arms are muscle that keeps its volume, so a thinner arm gets longer.',
    shot: C.bub, reveal: .8, push: 0,
    items: [NTS, { id: 'cu', text: 'AN ARM, CLOSE UP', phase: 'reveal', at: .5, until: 'read' }, { id: 'sv', text: 'SAME VOLUME', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), P0a = armCtl(2, 0, 0, t, RW), src = bez(P0a, .5);
      const over = ntsTag(b, t) + magnifier(b, t, c, src, 'cu', (C0, R) => armIn(C0, R, t)) + magTag(b, 'cu', t) + sideTag(b, 'sv', t, .3);
      return view(b, t, c, over, capBub());
    },
  },
  hard: {
    acc: 'signal',
    text: 'But it does have hard parts: a beak, and a stiff case of cartilage around its brain.',
    shot: C.near,
    items: [NTS, { id: 'bk', text: 'BEAK', at: 1.2 }, { id: 'bc', text: 'BRAIN CASE', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t), h = headAt();
      const over = ntsTag(b, t) + lab(b, 'bk', t, c, add(h, [.2, .15, -.2]), [80, 90], [70, 120], 'start', 'start') + lab(b, 'bc', t, c, add(h, [0, -.05, .05]), [-60, -130], [-40, -150], 'end', 'end');
      return view(b, t, c, over, boxCap(c), undefined, { hard: clamp((t - b.textAt) / .8) * outof(b, t) });
    },
  },
  eyes: {
    acc: 'signal',
    text: 'Researchers used the gap between its eyes as a guide to that brain case, and made holes just wider or just narrower than it.',
    short: 'It has a hard beak and a stiff cartilage case round its brain; the gap between its eyes is a guide to that case.',
    shot: C.near,
    items: [NTS, { id: 'eg', text: 'EYE GAP', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), h = headAt();
      const over = ntsTag(b, t) + lab(b, 'eg', t, c, add(h, [.12, 0, .32]), [-40, -120], [-40, -130], 'end', 'end');
      return view(b, t, c, over, boxCap(c), 'hole', { eyes: clamp((t - b.textAt) / .8) * outof(b, t), hard: .5 * clamp((t - b.a) / 1) * outof(b, t) });
    },
  },
  probe: {
    acc: 'signal',
    text: 'When the hole is wider than the gap between its eyes, the octopus first explores it, then pushes one arm through.',
    short: 'With a hole wider than the gap between its eyes, the octopus first explores it, then pushes one arm through.',
    shot: C.wide,
    items: [NTS, { id: 'pr', text: 'PROBE', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t); moving(b, t, c, 'pr', 3);
      const over = ntsTag(b, t) + lab(b, 'pr', t, c, [.6, 0, HC[2] - .1], [60, -110], [60, -120], 'start', 'start');
      return view(b, t, c, over, boxCap(c), 'hole');
    },
  },
  shift: {
    acc: 'signal',
    text: 'Next it threads three to five more arms through, and two of them grip the far side of the wall with their suckers.',
    short: 'Next it threads three to five more arms through, and two of them grip the far wall with their suckers.',
    shot: C.wide,
    items: [NTS, { id: 'gr', text: 'SUCKERS GRIP', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t); moving(b, t, c, 'gr', 4);
      const over = ntsTag(b, t) + lab(b, 'gr', t, c, [.07, .5 * Math.cos(1.1), HC[2] + .48 * Math.sin(1.1)], [90, -120], [80, 120], 'start', 'start');
      return view(b, t, c, over, boxCap(c));
    },
  },
  squeeze: {
    acc: 'power',
    text: 'Those arms stiffen and push on the wall, and the head, body and other arms come through in one squeeze.',
    short: 'Those arms stiffen and push on the wall, and the head, body and other arms come through in one squeeze.',
    shot: C.wide,
    items: [NTS, { id: 'sq', text: 'ONE SQUEEZE', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t); moving(b, t, c, 'sq', 5.5);
      const over = ntsTag(b, t) + lab(b, 'sq', t, c, [0, -RW, HC[2] - RW], [80, 120], [60, 140], 'start', 'start');
      return view(b, t, c, over, boxCap(c), 'hole');
    },
  },
  small: {
    acc: 'signal',
    text: 'In the study, with a hole narrower than their eye gap, common octopuses added a fourth step.',
    shot: C.wide,
    items: [NTS, { id: 'nh', text: 'NARROWER HOLE', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'nh', t, c, [0, -RN, HC[2] + RN], [70, -120], [80, 150], 'start', 'start');
      return view(b, t, c, over, boxCap(c), 'hole');
    },
  },
  split: {
    acc: 'power',
    text: 'It pulls all its remaining arms through first, then squashes its body slightly and drags it through after.',
    short: 'It pulls all its remaining arms through first, then squashes its body slightly and drags it through after.',
    shot: C.wide,
    items: [NTS, { id: 'af', text: 'ARMS FIRST', at: 1.2 }, { id: 'bf', text: 'THEN THE BODY', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t); moving(b, t, c, 'bf', 5.5);
      const over = ntsTag(b, t) + lab(b, 'af', t, c, [1.0, .6, .1], [60, 90], [40, 120], 'start', 'start') + lab(b, 'bf', t, c, [-1.75, -.4, .7], [-60, -120], [-40, -130], 'end', 'end');
      return view(b, t, c, over, boxCap(c));
    },
  },
  mayan: {
    acc: 'signal',
    text: 'Faced with only the narrower hole, the Mayan octopuses in the study sat in a corner and didn’t try it.',
    shot: C.wide,
    items: [NTS, { id: 'my', text: 'MAYAN OCTOPUS', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'my', t, c, [-1.75, -.3, .9], [-60, -120], [-40, -130], 'end', 'end');
      return view(b, t, c, over, boxCap(c));
    },
  },
  limit: {
    acc: 'power',
    text: 'So what limits it? The researchers suggest the thickness of all its arms where they meet the body, not just its beak.',
    short: 'What limits it? The researchers suggest the thickness of all its arms where they meet the body, not just its beak.',
    shot: C.bub, reveal: .8, push: 0,
    items: [NTS, { id: 'cu', text: 'THE HOLE, FACE ON', phase: 'reveal', at: .5, until: 'read' }, { id: 'ab', text: 'ARM BASES', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + magnifier(b, t, c, HC, 'cu', (C0, R) => holeIn(C0, R, t)) + magTag(b, 'cu', t) + sideTag(b, 'ab', t, .3);
      return view(b, t, c, over, capBub(), undefined, { rh: RN });
    },
  },
  'r-soft': {
    acc: 'power',
    text: 'With no bones, an octopus’s arms are muscle that keeps its volume, so they get longer as they get thinner.',
    shot: C.wide, push: 0, items: [NTS],
    view: (b, t) => { const c = b.cam(t); return view(b, t, c, ntsTag(b, t), boxCap(c), 'arms'); },
  },
  'r-steps': {
    acc: 'signal',
    text: 'Probe with one arm, thread more through and grip the wall, then pull the body through in one squeeze.',
    shot: C.wide, push: 0, items: [NTS],
    view: (b, t) => { const c = b.cam(t); return view(b, t, c, ntsTag(b, t), boxCap(c)); },
  },
  'r-tight': {
    acc: 'power',
    text: 'For a hole narrower than its eyes are apart, a common octopus sends its arms first, then its squashed body.',
    shot: C.wide, push: 0, items: [NTS],
    view: (b, t) => { const c = b.cam(t); return view(b, t, c, ntsTag(b, t), boxCap(c)); },
  },
  hold: {
    acc: 'power', text: '', shot: C.wide, items: [NTS],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: {}, over: ntsTag(b, t) }; },
  },
};

const world: K.World = { slug: 'octopus-squeeze', title: 'How an octopus squeezes through a *tiny hole*', beats, draw, setup };
export default world;
