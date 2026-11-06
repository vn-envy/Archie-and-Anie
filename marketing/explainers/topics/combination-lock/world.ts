/* How a combination padlock opens: ONE world, opened in place, and its beat library (SCHEMATIC, NOT TO SCALE).
 * Level L1: an old letter-combination PADLOCK on a display block: a stack of four LETTER RINGS between two end plates,
 * and a SHACKLE whose straight stem runs through the middle of the rings and whose other end hooks into the left end
 * plate. Each ring turns on its own; a mark on each ring stands for its letters. Magnifiers open one ring face-on (its
 * one NOTCH inside, the stem's TOOTH riding in it) and a side section through the rings (the teeth trapped until every
 * notch is lined up in a row; then the stem slides out). The lock opens: the shackle slides out to the right. Then a
 * CT scanner's ring passes over the lock, sending X-rays through it from every angle to a detector; a slice through a
 * ring shows where its notch sits, and so which letter is the code. Every motion is a pure function of the beat clock;
 * every letter or number on screen is an item's or a caption's text (script.md sources each). */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A, clamp, inOut, lerp, f1, col, live, page } = K;
const pathEl = K.path;
const has = (b: Clock, id: string) => !!b.items[id];
const frac = (x: number) => ((x % 1) + 1) % 1;

/* ================= the world (units: schematic) ================= */
const RO = 1, HW = .29;                              // a ring: outer radius, half-width along the axis
const UC = [-1.05, -.35, .35, 1.05];                  // the rings' centres along the axis (u)
const EP = 1.5, EPT = .16, ER = 1.1;                  // the end plates: position (+-u), thickness, radius
const ZA = 1.7;                                       // the lock's axis height above the display block
const SH = .12, SX = 2.25, SY = 1.95, SL = -1.95;     // the shackle: bar radius, its right leg, its top, its left leg
type WS = { lit?: string; litK?: number; rl?: number[]; th?: number[]; slide?: number; ct?: number; gu?: number; slice?: number; spin?: number };

const cyl = (c: Cam, a: V3, b: V3, r: number, role: string, state = 'normal', op?: number) => K.em(K.cylAxis(a, b, r), c, role, state, op === undefined ? {} : { op });
const P3 = (u: number, phi: number, r: number): V3 => [u, r * Math.cos(phi), ZA + r * Math.sin(phi)];
/** the display block under the lock */
function block(c: Cam) { return K.em(K.box(-2.6, -1.5, -.9, 5.2, 3, .9, { top: 'face' }), c, 'ground'); }
/** one ring: a short cylinder along u, with marks round it (they turn with the ring); the code mark is on top */
function ring(c: Cam, i: number, th: number, lk: number) {
  const u0 = UC[i] - HW, u1 = UC[i] + HW;
  let s = cyl(c, [u0, 0, ZA], [u1, 0, ZA], RO, 'power', 'normal');
  if (lk > .003) s += cyl(c, [u0, 0, ZA], [u1, 0, ZA], RO, 'power', 'lit', lk);
  // the letter marks: six round the ring (six letters each), drawn where the surface faces the viewer
  const mk = col('power', 'stroke');
  for (let k = 0; k < 6; k++) {
    const phi = Math.PI / 2 + th + k * Math.PI / 3, vis = Math.cos(phi) + Math.sin(phi);
    if (vis < .25) continue;
    const big = k === 0;
    s += pathEl([scr(c, P3(UC[i] - (big ? .2 : .12), phi, RO + .005)), scr(c, P3(UC[i] + (big ? .2 : .12), phi, RO + .005))], mk, big ? 3 : 1.6, { op: Math.min(1, (vis - .25) * 3) });
  }
  return s;
}
/** the shackle: the stem along the axis out of the right plate, round over the top, hooked into the left plate */
function shackle(c: Cam, s0: number, lk: number) {
  const P: V3[] = [[EP + EPT - s0, 0, ZA], [SX, 0, ZA], [SX, 0, ZA + SY], [SL, 0, ZA + SY], [SL, 0, ZA + .55], [-EP - EPT + .02, 0, ZA + .55]].map(q => [q[0] + s0, q[1], q[2]] as V3);
  let s = '';
  for (let i = 0; i < P.length - 1; i++) s += cyl(c, P[i], P[i + 1], SH, 'structure', 'normal') + (lk > .003 ? cyl(c, P[i], P[i + 1], SH, 'structure', 'lit', lk) : '');
  // the stem's teeth, seen once they have slid out past the right end plate
  UC.forEach(uc => { const u = uc + s0; if (u - .07 > EP + EPT) s += K.em(K.box(u - .07, -.05, ZA + SH * .6, .14, .1, .16, { top: 'face' }), c, 'signal', 'lit'); });
  return s;
}
/** the CT scanner's ring round the lock at u = gu: the X-ray source and the detector opposite turn round it; the beam
 *  fans from the source through the lock to the detector */
function scanner(c: Cam, ws: WS, t: number, front: boolean) {
  const o = ws.ct ?? 0;
  if (o <= .01) return '';
  const gu = ws.gu ?? 0, RG = 2.6, a = (ws.spin ?? 0) + t * 1.4, S = (phi: number, r: number) => scr(c, P3(gu, phi, r));
  const ringPts = (a0: number, a1: number, r: number) => Array.from({ length: 41 }, (_, i) => S(lerp(a0, a1, i / 40), r));
  const back = [Math.PI * .75, Math.PI * 1.75], fr = [-Math.PI * .25, Math.PI * .75];
  const [a0, a1] = front ? fr : back;
  const lk = ws.lit === 'ct' ? (ws.litK ?? 1) : 0, rc = K.mixHex(col('structure', 'mid'), col('structure', 'face', 'lit'), lk);
  let s = pathEl(ringPts(a0, a1, RG), rc, 16 * c.k / 60, { op: .8 * o, cap: 'butt' }) + pathEl(ringPts(a0, a1, RG + .14), col('structure', 'stroke'), 1.3, { op: o }) + pathEl(ringPts(a0, a1, RG - .14), col('structure', 'stroke'), 1.3, { op: o });
  // the source (a box on the ring) and the detector arc opposite, each drawn in the layer of the half it is on
  const isFront = (phi: number) => Math.cos(phi) + Math.sin(phi) > 0, on = page().bg, ray = K.markOn('signal', on, 3.4);
  const src = S(a, RG), det = (k: number) => a + Math.PI + (k - .5) * .9;
  if (front) {
    // the rays pass through the lock: drawn over it
    K.mark('x-rays', ray, o, on);
    for (let k = 0; k <= 6; k++) { const d = S(det(k / 6), RG - .05); s += pathEl([src, d], ray, 1.6, { op: o * .75, dash: '6 6', off: -t * 30 }); }
  }
  const dpts = Array.from({ length: 25 }, (_, i) => det(i / 24)).filter(phi => isFront(phi) === front).map(phi => S(phi, RG - .05));
  if (dpts.length > 1) s += pathEl(dpts, ray, 7 * c.k / 60, { op: o });
  if (isFront(a) === front) s += `<rect x="${f1(src[0] - 11)}" y="${f1(src[1] - 11)}" width="22" height="22" fill="${col('signal', 'face', 'lit')}" stroke="${col('structure', 'stroke')}" stroke-width="1.6"${K.opAttr(o)}/>`;
  return s;
}
/** the slice being read: a thin disc through one ring */
function slicePlane(c: Cam, ws: WS) {
  const o = ws.slice ?? 0;
  if (o <= .01) return '';
  const i = Math.max(0, Math.min(3, Math.round(ws.gu ?? 0)));
  void i;
  const u = ws.gu ?? 0, pts = Array.from({ length: 49 }, (_, k) => scr(c, P3(u, k / 48 * Math.PI * 2, RO + .35)));
  const on = page().bg, colr = K.markOn('signal', on, 3.4);
  K.mark('slice', colr, o, on);
  return pathEl(pts, colr, 2.4, { close: true, fill: col('signal', 'face', 'lit'), fop: .25 * o, op: o, dash: '8 6' });
}
function draw(v: View, t: number) {
  const c = v.cam, ws: WS = v.ws || {};
  K.setLOD(c.k);
  const th = ws.th ?? [0, 0, 0, 0], s0 = ws.slide ?? 0;
  const lk = (id: string) => ws.lit === id ? (ws.litK ?? 1) : 0;
  let s = block(c) + scanner(c, ws, t, false);
  // the left end plate, the rings back to front, the right end plate, then the shackle
  s += cyl(c, [-EP - EPT, 0, ZA], [-EP, 0, ZA], ER, 'structure', 'normal') + (lk('plates') > .003 ? cyl(c, [-EP - EPT, 0, ZA], [-EP, 0, ZA], ER, 'structure', 'lit', lk('plates')) : '');
  for (let i = 0; i < 4; i++) s += ring(c, i, th[i], Math.max(lk('rings'), ws.rl ? ws.rl[i] : 0));
  s += cyl(c, [EP, 0, ZA], [EP + EPT, 0, ZA], ER, 'structure', 'normal') + (lk('plates') > .003 ? cyl(c, [EP, 0, ZA], [EP + EPT, 0, ZA], ER, 'structure', 'lit', lk('plates')) : '');
  s += shackle(c, s0, lk('shackle'));
  s += slicePlane(c, ws) + scanner(c, ws, t, true);
  return s;
}

/* ================= the magnifiers (screen space) ================= */
const dot = (x: number, y: number, r: number, f: string, op = 1, st = '') => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${f}"${st}${K.opAttr(op)}/>`;
/** one ring face-on: its outer rim with letter marks, its bore, the one notch inside; the stem in the middle with its
 *  tooth pointing up. The ring turns; when the notch comes round to the tooth, they line up. */
function ringIn(C0: number[], R: number, t: number, th: number) {
  const X = (k: number) => C0[0] + k * R, Y = (k: number) => C0[1] + k * R, st = col('structure', 'stroke');
  const ro = .78, ri = .46, ng = .2;                  // ring outer, inner; the notch's half-angle
  // the ring: an annulus with the notch cut into its inner edge at angle th from the top
  const outer = Array.from({ length: 73 }, (_, i) => { const a = i / 72 * Math.PI * 2; return [X(ro * Math.sin(a)), Y(-ro * Math.cos(a))]; });
  const inner: number[][] = [];
  for (let i = 0; i <= 72; i++) {
    const a = i / 72 * Math.PI * 2, d = Math.abs(((a - th + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI), r = d < ng ? ri + .16 : ri;
    inner.push([X(r * Math.sin(a)), Y(-r * Math.cos(a))]);
  }
  const fill = K.mixHex(page().surface, page().ink, .22);
  let s = `<path d="M${outer.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L')}Z M${inner.reverse().map(p => `${f1(p[0])} ${f1(p[1])}`).join('L')}Z" fill="${fill}" fill-rule="evenodd" stroke="${st}" stroke-width="2"/>`;
  // the letter marks round the outside (turning with the ring), the top one bold
  for (let k = 0; k < 6; k++) { const a = th + k * Math.PI / 3; s += pathEl([[X((ro - .02) * Math.sin(a)), Y(-(ro - .02) * Math.cos(a))], [X((ro + .1) * Math.sin(a)), Y(-(ro + .1) * Math.cos(a))]], st, k === 0 ? 4 : 2); }
  // the stem and its tooth (fixed, pointing up)
  const tc = K.markOn('signal', page().surface, 3.4);
  s += dot(X(0), Y(0), R * .16, col('structure', 'mid'), 1, ` stroke="${st}" stroke-width="2"`);
  s += pathEl([[X(-.06), Y(-.14)], [X(.06), Y(-.14)], [X(.06), Y(-.58)], [X(-.06), Y(-.58)]], st, 2, { close: true, fill: tc });
  K.mark('tooth', tc, 1, page().surface);
  return s;
}
/** a side section through the four rings: the stem with one tooth per ring. k: how far the stem has slid out (0..1);
 *  aligned: which rings have their notch at the top (a gap through the ring's inner edge) */
function sideIn(C0: number[], R: number, t: number, slideK: number, aligned: boolean[]) {
  const X = (k: number) => C0[0] + k * R, Y = (k: number) => C0[1] + k * R, st = col('structure', 'stroke');
  const fill0 = K.mixHex(page().surface, page().ink, .22), hl = col('power', 'face', 'lit'), tc = K.markOn('signal', page().surface, 3.4);
  let s = '';
  const w = .34, x0 = -.72, hit = aligned.every(Boolean) ? 0 : clamp((slideK - .8) / .2);
  for (let i = 0; i < 4; i++) {
    const a = x0 + i * (w + .06), b = a + w, fill = aligned[i] ? fill0 : K.mixHex(K.mixHex(fill0, hl, .5), hl, hit);
    // the ring's top section: outer part solid; the inner edge has a groove the tooth rides in, or a gap right
    // through when its notch is at the top
    s += pathEl([[X(a), Y(-.7)], [X(b), Y(-.7)], [X(b), Y(-.36)], [X(a), Y(-.36)]], st, 2, { close: true, fill });
    if (!aligned[i]) s += pathEl([[X(a), Y(-.36)], [X(a + .04), Y(-.36)], [X(a + .04), Y(-.2)], [X(a), Y(-.2)]], st, 2, { close: true, fill }) + pathEl([[X(b - .04), Y(-.36)], [X(b), Y(-.36)], [X(b), Y(-.2)], [X(b - .04), Y(-.2)]], st, 2, { close: true, fill });
    // the bottom half of the ring section
    s += pathEl([[X(a), Y(.36)], [X(b), Y(.36)], [X(b), Y(.7)], [X(a), Y(.7)]], st, 2, { close: true, fill });
  }
  // the stem and its teeth, slid right by up to the free gap (blocked) or out (all aligned)
  const all = aligned.every(Boolean), dx = all ? slideK * 1.1 : slideK * .075;
  s += pathEl([[X(-.95 + dx), Y(-.09)], [X(.95 + dx), Y(-.09)], [X(.95 + dx), Y(.09)], [X(-.95 + dx), Y(.09)]], st, 2, { close: true, fill: col('structure', 'mid') });
  for (let i = 0; i < 4; i++) { const cx = x0 + i * (w + .06) + w / 2 + dx; s += pathEl([[X(cx - .05), Y(-.09)], [X(cx + .05), Y(-.09)], [X(cx + .05), Y(-.3)], [X(cx - .05), Y(-.3)]], st, 2, { close: true, fill: tc }); }
  // the catch: a flash where the blocked tooth hits its ring
  if (!all && slideK > .97) { const i = aligned.indexOf(false), px = X(x0 + i * (w + .06) + w - .04), py = Y(-.25); for (let k = 0; k < 5; k++) { const a2 = Math.PI * (.6 + k * .2); s += pathEl([[px + 10 * Math.cos(a2), py + 10 * Math.sin(a2)], [px + 24 * Math.cos(a2), py + 24 * Math.sin(a2)]], tc, 3); } }
  K.mark('tooth', tc, 1, page().surface);
  return s;
}
/** a CT slice through one ring: the ring's cross-section as the scan shows it (metal bright, air dark), its notch a
 *  gap in the inner edge; the stem in the middle */
function sliceIn(C0: number[], R: number, t: number, th: number) {
  const X = (k: number) => C0[0] + k * R, Y = (k: number) => C0[1] + k * R;
  const lo = K.isDark() ? page().bg : page().ink, hi = K.isDark() ? page().ink : page().surface, dark = K.mixHex(lo, hi, .06), metal = K.mixHex(lo, hi, .8);
  let s = `<circle cx="${f1(X(0))}" cy="${f1(Y(0))}" r="${f1(R * .96)}" fill="${dark}"/>`;
  const ro = .74, ri = .44, ng = .2, outer: number[][] = [], inner: number[][] = [];
  for (let i = 0; i <= 72; i++) {
    const a = i / 72 * Math.PI * 2, d = Math.abs(((a - th + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI);
    outer.push([X(ro * Math.sin(a)), Y(-ro * Math.cos(a))]);
    const r = d < ng ? ri + .15 : ri; inner.push([X(r * Math.sin(a)), Y(-r * Math.cos(a))]);
  }
  s += `<path d="M${outer.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L')}Z M${inner.reverse().map(p => `${f1(p[0])} ${f1(p[1])}`).join('L')}Z" fill="${metal}" fill-rule="evenodd"/>`;
  s += dot(X(0), Y(0), R * .15, metal);
  const hl = K.markOn('signal', dark, 3.4);
  // the notch, ringed
  const nx = X((ri + .08) * Math.sin(th)), ny = Y(-(ri + .08) * Math.cos(th));
  s += `<circle cx="${f1(nx)}" cy="${f1(ny)}" r="${f1(R * .13)}" fill="none" stroke="${hl}" stroke-width="3"/>`;
  K.mark('notch', hl, 1, dark);
  return s;
}
function bubbleIn(C0: number[], R: number, t: number, mode: string, p: { th?: number; slideK?: number; aligned?: boolean[] }) {
  let s = `<circle cx="${f1(C0[0])}" cy="${f1(C0[1])}" r="${f1(R + 2)}" fill="${page().surface}"/>`;
  if (mode === 'ring') s += ringIn(C0, R, t, p.th ?? 0);
  else if (mode === 'side') s += sideIn(C0, R, t, p.slideK ?? 0, p.aligned ?? [false, false, false, false]);
  else if (mode === 'slice') s += sliceIn(C0, R, t, p.th ?? 0);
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
function magnifier(b: Clock, t: number, c: Cam, src: V3, mode: string, id: string, p: { th?: number; slideK?: number; aligned?: boolean[] }) {
  const B = BUB(), leave = b.unreveal(t, .8), t0 = b.revealStart;
  const bb: K.Bubble = { src: scr(c, src), r1: A(28, 24), c: B.c, r2: B.r, acc: K.accent(b.acc), chipId: id, cone: 'apart', inner: () => bubbleIn(B.c, B.r, t, mode, p) };
  const inBeat = t >= b.a && t <= b.b;
  return (inBeat ? K.bubbleCone(bb, t - t0, leave) : '') + K.bubble(bb, t - t0, leave);
}

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const C = {
  /** the whole lock on its block */
  wide: () => A(cam(118, [0, 0, 1.6], 600, 600), cam(92, [0, 0, 1.6], 500, 1150)),
  /** closer on the rings */
  close: () => A(cam(150, [0, 0, 1.6], 580, 600), cam(116, [0, 0, 1.6], 480, 1150)),
  /** the lock on the left (16:9) or low (9:16) under a magnifier */
  side: () => A(cam(92, [0, 0, 1.6], 520, 680), cam(70, [0, 0, 1.6], 480, 1330)),
  /** the lock and the shackle slid out to the right */
  open: () => A(cam(100, [1.1, 0, 1.7], 560, 600), cam(80, [1.1, 0, 1.7], 470, 1150)),
  /** the scanner round the lock, a little wider */
  scan: () => A(cam(92, [0, 0, 1.7], 600, 600), cam(74, [0, 0, 1.7], 500, 1160)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
const P = (c: Cam, q: V3) => scr(c, q) as [number, number];
/** captions anchor on the still display block: its right corner (16:9), its back edge (9:16) */
const blockCap = (c: Cam) => A(capH(P(c, [2.6, -1.5, 0]), 'right', { x: 1180 }), capV(P(c, [-2.6, -1.5, 0]), 'top'));
/** in the close shots: on the right end plate (it never moves) */
const closeCap = (c: Cam) => A(capH(P(c, [EP + EPT, 0, ZA - ER * .75]), 'right', { x: 1180 }), capV(P(c, [EP + EPT, 0, ZA + ER * .9]), 'top'));
const capBub = (): K.CapPlaceLike => { const B = BUB(); return A(capH([B.c[0], B.c[1] + B.r], 'down', { y: B.c[1] + B.r + 60 }), capV([B.c[0], B.c[1] - B.r], 'top')); };
const lab = (b: Clock, id: string, t: number, c: Cam, q: V3, h: number[], v: number[], ah: 'start' | 'end' = 'start', av: 'start' | 'end' = 'start') => {
  if (!has(b, id)) return '';
  const p = P(c, q);
  return K.label(b, id, t, p, A([p[0] + h[0], p[1] + h[1]], [p[0] + v[0], p[1] + v[1]]), A(ah, av) as any);
};
/* the tag: ONE, carried from the first beat to the end */
const NTS = { id: 'nts', text: 'SCHEMATIC · NOT TO SCALE', phase: 'reveal' as const, at: .3, until: 'keep' as const };
const ntsTag = (b: Clock, t: number) => { if (!has(b, 'nts')) return ''; const p = A([K.FR.safe.x0 + 4, 930], [K.FR.safe.x0 + 4, 1468]); return K.tagItem(b, 'nts', t, p[0], p[1], 'start'); };

/* ================= the state of the lock, per beat (a beat starts from where the one before ended) ================= */
// the ring angles: SCR = scrambled (the code mark off the top), CODE = every ring's notch (and code mark) at the top
const SCR = [1.9, -2.5, .9, 3.6], CODE = [0, 0, 0, 0];
type St = { th: number[]; slide: number; ct: number; gu: number; slice: number };
const S0: St = { th: SCR, slide: 0, ct: 0, gu: -2.4, slice: 0 };
const ST: Record<string, Partial<St>> = {
  hook: {}, parts: {}, notch: {}, locked: {},
  code: { th: CODE }, open: { th: CODE, slide: 2.85 },
  stuck: { th: SCR, slide: 0 },
  ct: { th: SCR, ct: 1, gu: -1.05 }, slices: { th: SCR, ct: 1, gu: .35, slice: 1 }, read: { th: SCR, ct: 0, gu: .35, slice: 0 },
  'r-rings': { th: SCR }, 'r-open': { th: CODE, slide: 2.85 }, 'r-scan': { th: SCR, ct: 1, gu: .35, slice: 1 },
  hold: { th: CODE, slide: 2.85 },
};
const full = (id: string): St => ({ ...S0, ...(ST[id] || ST.hold) });
const into = (b: Clock, t: number, d = 1.2) => inOut(clamp((t - b.a) / Math.max(.6, Math.min(d, b.b - b.a))));
const litK = (b: Clock, t: number) => clamp((t - b.textAt + .35) / .35) * (1 - clamp((t - b.readEnd) / .35));
/** an ACTION after its label: 0 -> 1 over d seconds */
const act = (b: Clock, t: number, id: string, d = 3, after = 1.25) => { const t0 = has(b, id) ? b.at(id) + after : b.settleEnd + 1; return inOut(clamp((t - t0) / d)); };
/** the beat's own change runs as its action; everything else blends in from the beat before over the camera move */
const ACT: Record<string, { id: string; d: number; kind: string }> = {
  code: { id: 'cd', d: 4, kind: 'turning' }, open: { id: 'op', d: 2.5, kind: 'opening' }, stuck: { id: '-', d: 2.5, kind: 'closing' },
  // the scanner and the slice blend in over the camera move (before their labels), not as an action
  'r-open': { id: '-', d: 3, kind: 'opening' }, 'r-scan': { id: '-', d: 3, kind: 'scanning' },
};
function state(b: Clock, t: number): St {
  const to = full(b.id), from = b.prev ? full(b.prev.id) : to, a = ACT[b.id];
  const k = a ? act(b, t, a.id, a.d) : inOut(clamp((t - b.a) / Math.max(.6, (b.settleEnd - b.a) || 1.2)));
  return { th: to.th.map((v, i) => lerp(from.th[i], v, k)), slide: lerp(from.slide, to.slide, k), ct: lerp(from.ct, to.ct, k), gu: lerp(from.gu, to.gu, k), slice: lerp(from.slice, to.slice, k) };
}
const lockPts = (): V3[] => [[-EP, -RO, ZA - RO], [EP, RO, ZA + RO], [SX + 1.3, 0, ZA + SY], [SL, 0, ZA + SY]];
function actions(b: Clock, t: number, c: Cam) {
  const a = ACT[b.id];
  if (!a) return;
  const k = act(b, t, a.id, a.d);
  if (k > 0 && k < 1) K.action(a.kind, c, lockPts());
}
function view(b: Clock, t: number, c: Cam, over: string, cap: K.CapPlaceLike, lit?: string, extra: Partial<WS> = {}) {
  actions(b, t, c);
  const s = state(b, t);
  return { level: 'L1', cam: c, ws: { th: s.th, slide: s.slide, ct: s.ct, gu: s.gu, slice: s.slice, ...(lit ? { lit, litK: litK(b, t) } : {}), ...extra }, over, cap };
}
/* a slow idle turn of the rings in the opening beats, so something always moves */
const idle = (b: Clock, t: number) => { const s = state(b, t); return s.th.map((v, i) => v + .25 * Math.sin(t * .5 + i * 1.3) * (1 - clamp((t - b.readEnd) / 1))); };

/* ================= the beat library (captions are sourced in script.md) ================= */
const beats: Record<string, BeatDef> = {
  hook: {
    acc: 'power',
    text: 'Scans have cracked the code of a 400-year-old padlock found on a Welsh beach. Here’s how a lock like it works.',
    short: 'Scans have cracked the code of a 400-year-old padlock found on a Welsh beach. Here’s how one works.',
    shot: C.wide,
    items: [NTS],
    view: (b, t) => { const c = b.cam(t); return view(b, t, c, ntsTag(b, t), blockCap(c), undefined, { th: idle(b, t) }); },
  },
  parts: {
    acc: 'power',
    text: 'Its body has four rings that each turn freely, with six letters round each one: 1,296 possible codes.',
    short: 'Its body has four rings that each turn freely, with six letters round each one: 1,296 possible codes.',
    shot: C.wide,
    items: [NTS, { id: 'rg', text: 'LETTER RINGS', at: 1.2 }, { id: 'sk', text: 'SHACKLE', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'rg', t, c, P3(UC[1], -Math.PI * .3, RO), [-150, 110], [-40, 170], 'end') + lab(b, 'sk', t, c, [(SX + SL) / 2, 0, ZA + SY + SH], [80, -110], [60, -120]);
      return view(b, t, c, over, blockCap(c), 'rings', { th: idle(b, t) });
    },
  },
  notch: {
    acc: 'signal',
    text: 'Inside, each ring has a notch. A key-like bar runs through the middle, with a tooth sitting in every ring.',
    short: 'Inside, each ring has a notch, and a key-like bar has a tooth sitting in every ring.',
    shot: C.side, reveal: .7, push: 0,
    items: [NTS, { id: 'or', text: 'ONE RING, FACE ON', phase: 'reveal', at: .5, until: 'read' }, { id: 'nt', text: 'NOTCH', at: 1.2 }, { id: 'tt', text: 'TOOTH', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t), tn = has(b, 'nt') ? b.at('nt') : b.b, th = -Math.PI / 2 + Math.max(0, tn - t) * .55 + .45 * Math.sin(Math.max(0, t - tn) * 1.3) * clamp((t - tn) / 1);
      const over = ntsTag(b, t) + magnifier(b, t, c, P3(UC[2], Math.PI * .25, RO), 'ring', 'or', { th }) + magTag(b, 'or', t) + sideTag(b, 'nt', t, -1, .1) + sideTag(b, 'tt', t, 1, -.45);
      // once the ring settles, a slow light runs along the four rings: every ring has its own notch and tooth
      const env = clamp((t - tn) / 1.5) * (1 - clamp((t - b.b + 1.5) / 1.5)), rl = [0, 1, 2, 3].map(i => env * (.5 + .5 * Math.cos(2 * Math.PI * ((t - tn) / 5 - i / 4))));
      return view(b, t, c, over, capBub(), undefined, { rl });
    },
  },
  locked: {
    acc: 'signal',
    text: 'Turn any ring wrong, and its notch is out of line: the tooth catches on solid metal, and the bar can’t slide out.',
    short: 'Turn any ring wrong, and the tooth catches on solid metal: the bar can’t slide out.',
    shot: C.side, reveal: .7, push: 0,
    items: [NTS, { id: 'ss', text: 'SIDE SECTION', phase: 'reveal', at: .5, until: 'read' }, { id: 'ct2', text: 'CAUGHT', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), ph = ((t - b.a) % 2.4) / 2.4, k = ph < .25 ? (ph / .25) ** 2 : ph < .6 ? 1 : 1 - inOut((ph - .6) / .4);
      const over = ntsTag(b, t) + magnifier(b, t, c, [0, 0, ZA + .5], 'side', 'ss', { slideK: k, aligned: [true, false, true, true] }) + magTag(b, 'ss', t) + sideTag(b, 'ct2', t, -1, .1);
      return view(b, t, c, over, capBub());
    },
  },
  code: {
    acc: 'power',
    text: 'Turn every ring to its code letter, lined up under the shackle, and all four notches line up with the teeth.',
    short: 'Turn every ring to its code letter, and all four notches line up with the teeth.',
    shot: C.close,
    items: [NTS, { id: 'cd', text: 'THE CODE', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'cd', t, c, P3(UC[0], Math.PI * .5, RO + .02), [-80, -140], [-40, -150], 'end');
      return view(b, t, c, over, closeCap(c), 'rings');
    },
  },
  open: {
    acc: 'structure',
    text: 'Now every tooth can pass through its notch, so the bar slides out of the rings and the shackle comes free.',
    short: 'Now every tooth passes through its notch, the bar slides out, and the shackle comes free.',
    shot: C.open,
    items: [NTS, { id: 'op', text: 'OPEN', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), s = state(b, t);
      const over = ntsTag(b, t) + lab(b, 'op', t, c, [EP + EPT, 0, ZA - ER * .7], [-40, 150], [-40, 150], 'end', 'end');
      return view(b, t, c, over, blockCap(c), 'shackle');
    },
  },
  stuck: {
    acc: 'power',
    text: 'This lock had lain shut for centuries. Nobody who tried could find its code, and with grit inside, trying codes risked damage.',
    shot: C.wide,
    items: [NTS],
    view: (b, t) => { const c = b.cam(t); return view(b, t, c, ntsTag(b, t), blockCap(c)); },
  },
  ct: {
    acc: 'signal',
    text: 'So experts scanned it with CT, taking X-ray images of it from many angles. Dense metal blocks more X-rays than the gaps do.',
    short: 'Experts scanned it with CT, taking X-ray images from many angles. Dense metal blocks more X-rays than the gaps.',
    shot: C.scan,
    items: [NTS, { id: 'xr', text: 'X-RAYS', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), s = state(b, t);
      const over = ntsTag(b, t) + lab(b, 'xr', t, c, P3(s.gu, Math.PI * .1, 1.8), [110, -120], [120, 150]);
      return view(b, t, c, over, blockCap(c), 'ct', { spin: 0 });
    },
  },
  slices: {
    acc: 'signal',
    text: 'A computer builds the images into slices and a 3D picture, showing where each ring’s notch sits.',
    short: 'A computer builds them into slices and a 3D picture, showing where each ring’s notch sits.',
    shot: C.side, reveal: .7, push: 0,
    items: [NTS, { id: 'sc', text: 'ONE SLICE', phase: 'reveal', at: .5, until: 'read' }, { id: 'nn', text: 'NOTCH', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), s = state(b, t);
      const over = ntsTag(b, t) + magnifier(b, t, c, P3(s.gu, Math.PI * .3, RO), 'slice', 'sc', { th: -1.25 }) + magTag(b, 'sc', t) + sideTag(b, 'nn', t, -1, .1);
      return view(b, t, c, over, capBub(), 'ct');
    },
  },
  read: {
    acc: 'power',
    text: 'Match each notch to the letter it lines up with, and you have the code. For this lock, it spelled ANCE.',
    short: 'Match each notch to the letter it lines up with: the code is ANCE.',
    shot: C.close,
    items: [NTS, { id: 'an', text: 'A · N · C · E', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'an', t, c, A<V3>(P3(UC[1], Math.PI * .5, RO + .02), P3(UC[0], Math.PI * .5, RO + .02)), [-60, -170], [-40, -150], 'end', 'end');
      return view(b, t, c, over, closeCap(c), 'rings');
    },
  },
  'r-rings': {
    acc: 'power',
    text: 'A letter padlock is a stack of rings, each with a notch inside, and a key-like bar with a tooth in each.',
    shot: C.wide, push: 0, items: [NTS],
    view: (b, t) => {
      // the rings swing round and back (each its own way), so the recap moves; they start and end where the beats around them do
      // and a slow wave of light runs along the four rings, one after another
      const c = b.cam(t), f = Math.sin(Math.PI * clamp((t - b.a) / Math.max(1, b.b - b.a))) ** 2, sp = [1.7, -1.4, 1.2, -1.6];
      const env = clamp((t - b.a) / 1.5) * (1 - clamp((t - b.b + 1.5) / 1.5)), rl = [0, 1, 2, 3].map(i => env * (.5 + .5 * Math.cos(2 * Math.PI * ((t - b.a) / 5 - i / 4))));
      return view(b, t, c, ntsTag(b, t), blockCap(c), undefined, { th: state(b, t).th.map((v, i) => v + sp[i] * f), rl });
    },
  },
  'r-open': {
    acc: 'structure',
    text: 'Only the right letters line up every notch, letting the teeth pass and the bar slide out.',
    shot: C.open, push: 0, items: [NTS],
    view: (b, t) => {
      // the bar slides out, then keeps easing part way in and out (the rings stay on the code), so the recap never freezes
      const c = b.cam(t), tt = t - (b.settleEnd + 1), sl = tt < 3 ? 2.85 * inOut(clamp(tt / 3)) : 2.85 - .9 * (.5 - .5 * Math.cos(2 * Math.PI * (tt - 3) / 7));
      return view(b, t, c, ntsTag(b, t), blockCap(c), 'shackle', { slide: sl });
    },
  },
  'r-scan': {
    acc: 'signal',
    text: 'X-ray CT showed where each notch sat inside this old lock, and so gave away its code.',
    shot: C.scan, push: 0, items: [NTS],
    view: (b, t) => { const c = b.cam(t); return view(b, t, c, ntsTag(b, t), blockCap(c), 'ct'); },
  },
  hold: {
    acc: 'power', text: '', shot: C.open, items: [NTS],
    view: (b, t) => { const c = b.cam(t), s = state(b, t); return { level: 'L1', cam: c, ws: { th: s.th, slide: s.slide, ct: s.ct, gu: s.gu, slice: s.slice }, over: ntsTag(b, t) }; },
  },
};

const world: K.World = { slug: 'combination-lock', title: 'How a combination padlock *opens*', beats, draw, setup: (_T: Timeline) => {} };
export default world;
