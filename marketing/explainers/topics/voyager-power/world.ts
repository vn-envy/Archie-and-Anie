/* How Voyager makes power from heat: ONE world, opened in place, and its beat library (SCHEMATIC, NOT TO SCALE).
 * Level L1: the Voyager spacecraft (a ten-sided BUS, the big DISH on top, a BOOM carrying three radioisotope
 * thermoelectric GENERATORS, a short science boom with an instrument platform). The camera then closes in on the
 * nearest generator, CUT THROUGH along its axis: the PLUTONIUM-238 fuel core in the middle, the ring of THERMOCOUPLES
 * around it, the outer CASE and its radiating FINS. Heat flows out from the core through the thermocouples to the fins
 * and away into space; a current runs from the generator along the boom to the bus. Magnifiers open a plutonium atom
 * (an alpha particle fired out, its energy becoming heat) and one thermocouple (two different materials, a hot end and
 * a cold end, a current round the loop). Every motion is a pure function of the beat clock; every number on screen is
 * an item's or a caption's text (script.md sources each). */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A, clamp, inOut, lerp, f1, col, live, page } = K;
const pathEl = K.path;
const has = (b: Clock, id: string) => !!b.items[id];
const frac = (x: number) => ((x % 1) + 1) % 1;

/* ================= the world (metres, roughly; schematic) ================= */
const RR = .2, FIN = .12, RL = .58;              // a generator: radius, fin height, length
const RTG = [0, 1, 2].map(i => ({ u0: -1.82 - .62 * i, u1: -1.82 - .62 * i - RL }));
const G1 = RTG[0], GC: V3 = [(G1.u0 + G1.u1) / 2, 0, 0];
type WS = { cut?: number; lit?: string; litK?: number; heat?: number; waste?: number; cur?: number; sig?: number; glow?: number; off?: number };

const cyl = (c: Cam, a: V3, b: V3, r: number, role: string, state = 'normal', op?: number) => K.em(K.cylAxis(a, b, r), c, role, state, op === undefined ? {} : { op });
/** a fin: a thin plate along the generator's axis at angle phi round it ((v, z) = (r sin phi, r cos phi)) */
function fin(c: Cam, g: { u0: number; u1: number }, phi: number, fill: string, op = 1) {
  const sv = Math.sin(phi), cz = Math.cos(phi), P = (u: number, r: number) => scr(c, [u, r * sv, r * cz]);
  return pathEl([P(g.u0, RR - .01), P(g.u1, RR - .01), P(g.u1, RR + FIN), P(g.u0, RR + FIN)], col('structure', 'stroke'), 1.2, { close: true, fill, op });
}
/** a whole generator: a finned cylinder (the fins behind it first, then the body, then the near fins) */
function rtgClosed(c: Cam, g: { u0: number; u1: number }, op = 1) {
  if (op <= .003) return '';
  const phis = Array.from({ length: 8 }, (_, k) => k * Math.PI / 4), near = (p: number) => Math.sin(p) + Math.cos(p) > 0;
  let s = '';
  phis.filter(p => !near(p)).forEach(p => { s += fin(c, g, p, col('structure', 'mid'), op); });
  s += cyl(c, [g.u0, 0, 0], [g.u1, 0, 0], RR, 'structure', 'normal', op);
  phis.filter(near).forEach(p => { s += fin(c, g, p, col('structure', 'face'), op); });
  return s;
}
/** the nearest generator cut through along its axis (the v = 0 plane): the back half, its end, and the cut face with
 *  the layers: the fuel core, the thermocouples, the case, and the two fins in the cut plane */
function rtgCut(c: Cam, ws: WS, t: number) {
  const g = G1, S = (u: number, v: number, z: number) => scr(c, [u, v, z]);
  const st = col('structure', 'stroke');
  let s = '';
  // the fins behind the cut (v < 0)
  for (const p of [5, 6, 7].map(k => k * Math.PI / 4)) s += fin(c, g, p, col('structure', 'mid'));
  // the back half of the shell: its outline from the near end round the back to the far end
  const half = (u: number) => Array.from({ length: 25 }, (_, i) => { const ph = Math.PI * i / 24; return S(u, -RR * Math.sin(ph), RR * Math.cos(ph)); });
  s += pathEl([...half(g.u1), ...half(g.u0).reverse()], st, 1.2, { close: true, fill: col('structure', 'shade') });
  // the near end (+u), a half disc, then the cut face's layers
  s += pathEl(half(g.u0), st, 1.2, { close: true, fill: col('structure', 'mid') });
  const rect = (z0: number, z1: number, fill: string, w = 1.1, u0 = g.u1, u1 = g.u0, stc = st) => pathEl([S(u0, 0, z0), S(u1, 0, z0), S(u1, 0, z1), S(u0, 0, z1)], stc, w, { close: true, fill });
  // the case
  s += rect(.85 * RR, RR, col('structure', 'face')) + rect(-RR, -.85 * RR, col('structure', 'face'));
  // the thermocouples: legs of two different materials side by side, a hot end on the core and a cold end on the case
  const litT = ws.lit === 'tc' ? (ws.litK ?? 1) : 0, legA = K.mixHex(col('structure', 'shade'), K.mixHex(col('structure', 'shade'), col('structure', 'card'), .55), litT), legB = K.mixHex(K.mixHex(col('structure', 'mid'), col('power', 'face', 'lit'), .45), col('power', 'face', 'lit'), litT);
  s += rect(.5 * RR, .85 * RR, col('structure', 'mid')) + rect(-.85 * RR, -.5 * RR, col('structure', 'mid'));
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = lerp(g.u1 + .02, g.u0 - .02, i / n), b = a + (g.u0 - g.u1 - .04) / n * .62, f = i % 2 ? legB : legA;
    s += rect(.52 * RR, .83 * RR, f, .8, a, b) + rect(-.83 * RR, -.52 * RR, f, .8, a, b);
  }
  // the fuel core: a stack of pellets glowing with their own heat
  const gl = ws.glow ?? 1, litF = ws.lit === 'fuel' ? (ws.litK ?? 1) : 0;
  const core = K.mixHex(col('power', 'mid'), col('power', 'face', 'lit'), clamp(gl * (.35 + .65 * Math.max(litF, .5))));
  s += rect(-.5 * RR, .5 * RR, core, 1.4);
  // the stack of fuel pellets: thin seams across the core
  for (let i = 1; i < 6; i++) { const u = lerp(g.u1, g.u0, i / 6); s += pathEl([S(u, 0, -.5 * RR), S(u, 0, .5 * RR)], st, 1, { op: .6 }); }
  // the two fins in the cut plane (top and bottom)
  s += rect(RR, RR + FIN, col('structure', 'face')) + rect(-RR - FIN, -RR, col('structure', 'face'));
  return s;
}
/** heat leaving the core: comets out through the thermocouples and the case into the fins (both sides) */
function heatFlow(c: Cam, t: number, o: number) {
  if (o <= .01) return '';
  const lv = o > .85, colr = lv ? K.markOn('power', col('structure', 'mid'), 3.4) : col('power', 'shade');
  if (lv) K.mark('heat', colr, o, col('structure', 'mid'));
  let s = '';
  for (let i = 0; i < 5; i++) for (const sg of [1, -1]) {
    const u = lerp(G1.u1 + .08, G1.u0 - .08, i / 4), k = frac(t * .45 + i * .21 + (sg > 0 ? 0 : .5));
    const z0 = sg * lerp(.5 * RR, RR + FIN * .8, k), z1 = sg * lerp(.5 * RR, RR + FIN * .8, Math.max(0, k - .28));
    const a = scr(c, [u, .002, z1]), b = scr(c, [u, .002, z0]), f = Math.sin(Math.PI * k);
    s += `<path d="M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}" stroke="${colr}" stroke-width="${f1(3.8 * K.SW)}" stroke-linecap="round"${K.opAttr(Math.min(1, o * (lv ? 1 : 1.5)) * f)}/>`;
    if (lv) s += K.headAt(b, Math.atan2(b[1] - a[1], b[0] - a[0]), 13, colr, Math.min(1, o) * f);
  }
  return s;
}
/** the leftover heat radiated away from the fin tips: wavy strokes moving out into space */
function wasteHeat(c: Cam, t: number, o: number) {
  if (o <= .01) return '';
  const lv = o > .85, colr = lv ? K.markOn('power', page().bg, 3.4) : page().muted;
  if (lv) K.mark('radiated', colr, o, page().bg);
  let s = '';
  for (let i = 0; i < 4; i++) for (const sg of [1, -1]) {
    const u = lerp(G1.u1 + .1, G1.u0 - .1, i / 3), k = frac(t * .35 + i * .27 + (sg > 0 ? 0 : .4)), pts: number[][] = [];
    for (let j = 0; j <= 10; j++) { const z = sg * (RR + FIN + .02 + (k * .22) + j * .012), w = .012 * Math.sin(j * 1.4 + t * 6); pts.push(scr(c, [u + w, .002, z])); }
    s += pathEl(pts, colr, 2.2 * K.SW, { op: Math.min(1, o * (lv ? 1 : 1.4)) * Math.sin(Math.PI * k) });
  }
  return s;
}
function draw(v: View, t: number) {
  const c = v.cam, ws: WS = v.ws || {};
  K.setLOD(Math.min(c.k, 400));
  const cut = ws.cut ?? 0, off = ws.off ?? 0, body = clamp((400 - c.k) / 150);
  let s = '';
  // the spacecraft's body (bus, dish, science boom) fades as one group as the camera closes in
  const grp = (g: string) => body < .997 ? `<g opacity="${body.toFixed(3)}">${g}</g>` : g;
  // the boom to the generators
  s += cyl(c, [-.85, 0, 0], [RTG[2].u1 - .05, 0, 0], .035, 'structure');
  // the generators: the far two whole, the nearest whole or cut through
  s += rtgClosed(c, RTG[2]) + rtgClosed(c, RTG[1]);
  if (cut > .003) s += rtgCut(c, ws, t);
  s += rtgClosed(c, G1, 1 - cut);
  if (cut > .5) s += heatFlow(c, t, (ws.heat ?? 0) * cut) + wasteHeat(c, t, (ws.waste ?? 0) * cut);
  // the current: from the generator along the boom into the bus
  if ((ws.cur ?? 0) > .01) {
    const pts = [scr(c, [G1.u0 - .04, 0, .12]), scr(c, [G1.u0 + .08, 0, .1]), scr(c, [-1.4, 0, .06]), scr(c, [-.86, 0, .02])];
    s += K.current(pts, t * 1.4, { role: 'power', op: ws.cur, color: K.markOn('power', page().bg, 3.6), on: page().bg });
  }
  // the bus (ten-sided, drawn round) and the big dish on top, with its feed
  if (body > .003) {
    // the science boom and its instrument box (greyed when instruments are switched off), under the bus
    let g = cyl(c, [.9, 0, -.05], [2.6, 0, -.25], .035, 'structure', 'normal');
    g += K.em(K.box(2.45, -.25, -.55, .5, .5, .4, { top: 'face' }), c, 'signal', 'normal');
    if (off > .003) {
      const bg = page().bg, dim = K.mixHex(page().muted, bg, .62), fl = K.mixHex(col('structure', 'face'), bg, .5);
      g += K.em(K.box(2.45, -.25, -.55, .5, .5, .4, { top: 'face' }), c, 'structure', 'normal', { op: off, tok: { face: fl, mid: fl, shade: fl, stroke: dim, detail: dim, mark: dim } });
    }
    g += cyl(c, [0, 0, -.3], [0, 0, .25], .85, 'structure', 'normal');
    const dk = ws.lit === 'dish' ? (ws.litK ?? 1) : 0;
    g += cyl(c, [0, 0, .3], [0, 0, .45], 1.85, 'structure', 'normal');
    if (dk > .003) g += cyl(c, [0, 0, .3], [0, 0, .45], 1.85, 'structure', 'lit', .6 * dk);
    g += pathEl(Array.from({ length: 49 }, (_, i) => scr(c, [1.05 * Math.cos(i / 48 * Math.PI * 2), 1.05 * Math.sin(i / 48 * Math.PI * 2), .455])), col('structure', 'stroke'), 1.2, { op: .6 });
    g += cyl(c, [0, 0, .45], [0, 0, 1.25], .05, 'structure', 'normal');
    s += grp(g);
  }
  // the radio signal leaving the dish, toward Earth (up and away)
  if ((ws.sig ?? 0) * body > .01) {
    const colr = K.markOn('signal', page().bg, 3.6), o = ws.sig! * body;
    K.mark('signal', colr, o, page().bg);
    for (let i = 0; i < 4; i++) {
      const k = frac(t * .4 + i / 4), z = lerp(1.4, 4.2, k), r = lerp(.9, 1.5, k);
      s += pathEl(Array.from({ length: 33 }, (_, j) => { const a = Math.PI * (.15 + .7 * j / 32); return scr(c, [r * Math.cos(a) * .6, -r * Math.sin(a) * .6 + .4, z]); }), colr, 2.4 * K.SW, { op: o * Math.sin(Math.PI * k), dash: '9 6' });
    }
  }
  return s;
}

/* ================= the magnifiers (screen space) ================= */
const dot = (x: number, y: number, r: number, f: string, op = 1, st = '') => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${f}"${st}${K.opAttr(op)}/>`;
/** a plutonium-238 atom: the nucleus fires an alpha particle (two protons, two neutrons); stopped by the atoms round it,
 *  its energy shakes them: heat */
function decayIn(C0: number[], R: number, t: number) {
  const X = (k: number) => C0[0] + k * R, Y = (k: number) => C0[1] + k * R, P = 3.2, k = frac(t / P);
  // the alpha's protons: the lit power tone, or a darker one where that would read below 3:1 on the magnifier
  const pc0 = col('power', 'face', 'lit'), pc = K.contrast(pc0, page().surface) >= 3 ? pc0 : K.markOn('power', page().surface, 3.4), nc = col('structure', 'mid'), st = ` stroke="${col('structure', 'stroke')}" stroke-width="1.6"`;
  let s = '';
  // neighbouring atoms of the fuel, shaking harder once the alpha reaches them
  const hit = clamp((k - .45) / .15) * (1 - clamp((k - .85) / .15));
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + .2, r = .72 + (i % 2) * .1, j = (.012 + .05 * hit) * R; s += dot(X(r * Math.cos(a)) + j * Math.sin(t * 23 + i * 2), Y(r * Math.sin(a)) + j * Math.cos(t * 19 + i), R * .07, col('structure', 'face'), 1, st); }
  // the nucleus: a cluster of protons and neutrons
  for (let i = 0; i < 13; i++) { const a = i * 2.4, r = .05 + .1 * Math.sqrt(i / 13); s += dot(X(-.15 + r * Math.cos(a)), Y(.05 + r * Math.sin(a)), R * .055, i % 2 ? pc : nc, 1, st); }
  // the alpha particle flying out toward the upper right
  const fly = clamp(k / .5), ax = lerp(-.05, .55, inOut(fly)), ay = lerp(-.02, -.42, inOut(fly)), ao = clamp(k / .05) * (1 - clamp((k - .55) / .1));
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .6; s += dot(X(ax + .04 * Math.cos(a)), Y(ay + .04 * Math.sin(a)), R * .045, i % 2 ? pc : nc, ao, st); }
  // heat: short wavy strokes off the shaken atoms
  const hot = K.markOn('power', page().surface, 3.6);
  if (hit > .02) for (let i = 0; i < 5; i++) {
    const a = 2.3 + i * .32, pts: number[][] = [];
    for (let j = 0; j <= 8; j++) { const r = .58 + j * .035, w = .02 * Math.sin(j * 1.7); pts.push([X(r * Math.cos(a) - w * Math.sin(a)), Y(r * Math.sin(a) + w * Math.cos(a))]); }
    s += pathEl(pts, hot, 3, { op: hit });
  }
  K.mark('alpha', pc, 1, page().surface); K.mark('heat', hot, 1, page().surface);
  return s;
}
/** one thermocouple: two different materials (legs) joined by a hot plate on top, their cold ends on two plates below,
 *  wired round through the load; charges flow round the loop while one end is hot and the other cold */
function coupleIn(C0: number[], R: number, t: number) {
  const X = (k: number) => C0[0] + k * R, Y = (k: number) => C0[1] + k * R, st = col('structure', 'stroke');
  const hotF = K.mixHex(col('power', 'face'), col('power', 'face', 'lit'), .8), coldF = col('signal', 'face');
  const box = (x0: number, y0: number, x1: number, y1: number, f: string) => pathEl([[X(x0), Y(y0)], [X(x1), Y(y0)], [X(x1), Y(y1)], [X(x0), Y(y1)]], st, 2, { close: true, fill: f });
  let s = box(-.55, -.62, .55, -.47, hotF);                                      // the hot plate (on the fuel side)
  s += box(-.45, -.47, -.12, .25, col('structure', 'shade')) + box(.12, -.47, .45, .25, K.mixHex(col('structure', 'mid'), col('power', 'face', 'lit'), .45));   // the two legs
  s += box(-.55, .25, -.08, .38, coldF) + box(.08, .25, .55, .38, coldF);        // the cold plates (on the case side)
  // the circuit below: down from each cold plate, across through the load
  const loop = [[X(-.32), Y(.38)], [X(-.32), Y(.62)], [X(.32), Y(.62)], [X(.32), Y(.38)]];
  s += pathEl(loop, st, 2.6);
  s += pathEl([[X(-.1), Y(.56)], [X(.1), Y(.56)], [X(.1), Y(.68)], [X(-.1), Y(.68)]], st, 2, { close: true, fill: page().surface });
  // charges riding the loop: up one leg, across the hot plate, down the other, round the circuit
  const path = [[X(-.28), Y(.32)], [X(-.28), Y(-.54)], [X(.28), Y(-.54)], [X(.28), Y(.32)], [X(.32), Y(.62)], [X(-.32), Y(.62)], [X(-.28), Y(.32)]];
  s += K.particles(Array.from({ length: 12 }, () => path.map(p => [p[0], p[1]])), t, { role: 'power', r: R * .03, speed: .18 });
  // heat in at the top
  const hot = K.markOn('power', page().surface, 3.6);
  for (let i = 0; i < 4; i++) { const x = X(-.4 + i * .27), ph = frac(t * .9 + i * .25); s += pathEl([[x, Y(-.9)], [x, Y(-.66)]], hot, 3, { dash: '7 5', off: -ph * 12 }); }
  K.mark('heat-in', hot, 1, page().surface);
  return s;
}
function bubbleIn(C0: number[], R: number, t: number, mode: string) {
  let s = `<circle cx="${f1(C0[0])}" cy="${f1(C0[1])}" r="${f1(R + 2)}" fill="${page().surface}"/>`;
  if (mode === 'decay') s += decayIn(C0, R, t);
  else if (mode === 'couple') s += coupleIn(C0, R, t);
  return s;
}
const BUB = () => A({ c: [1330, 410], r: 215 }, { c: [520, 955], r: 190 });
const magTag = (b: Clock, id: string, t: number) => { if (!has(b, id)) return ''; const B = BUB(); const p = A([B.c[0] + B.r * .7, B.c[1] - B.r - 26], [K.FR.safe.x0 + 4, B.c[1] - B.r - 22]); return K.tagItem(b, id, t, p[0], p[1], 'start'); };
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

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const C = {
  /** the spacecraft */
  wide: () => A(cam(150, [-.7, 0, .3], 600, 560), cam(112, [-.7, 0, .3], 500, 1150)),
  /** the nearest generator, cut through */
  rtg: () => A(cam(880, [GC[0], 0, .02], 560, 560), cam(700, [GC[0], 0, .02], 480, 1150)),
  /** the generator on the left (16:9) or low (9:16) under a magnifier */
  side: () => A(cam(640, [GC[0], 0, 0], 500, 660), cam(520, [GC[0], 0, 0], 480, 1320)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
const P = (c: Cam, q: V3) => scr(c, q) as [number, number];
/** captions anchor on still parts: the bus in the wide shots, the generator's case in the close ones */
const busCap = (c: Cam) => A(capH(P(c, [.5, .6, -.2]), 'right', { x: 1180 }), capV(P(c, [.5, .6, -.2]), 'top'));
const rtgCap = (c: Cam) => A(capH(P(c, [G1.u0 - .05, 0, -RR]), 'right', { x: 1180 }), capV(P(c, [G1.u0 - .05, 0, RR]), 'top'));
const capBub = (): K.CapPlaceLike => { const B = BUB(); return A(capH([B.c[0], B.c[1] + B.r], 'down', { y: B.c[1] + B.r + 60 }), capV([B.c[0], B.c[1] - B.r], 'top')); };
const lab = (b: Clock, id: string, t: number, c: Cam, q: V3, h: number[], v: number[], ah: 'start' | 'end' = 'start', av: 'start' | 'end' = 'start') => {
  if (!has(b, id)) return '';
  const p = P(c, q);
  return K.label(b, id, t, p, A([p[0] + h[0], p[1] + h[1]], [p[0] + v[0], p[1] + v[1]]), A(ah, av) as any);
};
/* the tag: ONE, carried from the first beat to the end */
const NTS = { id: 'nts', text: 'SCHEMATIC · NOT TO SCALE', phase: 'reveal' as const, at: .3, until: 'keep' as const };
const ntsTag = (b: Clock, t: number) => { if (!has(b, 'nts')) return ''; const p = A([K.FR.safe.x0 + 4, 930], [K.FR.safe.x0 + 4, 1468]); return K.tagItem(b, 'nts', t, p[0], p[1], 'start'); };
/** the Sun, far off: a small disc high on the left with faint rays (schematic) */
function sunMark(b: Clock, t: number) {
  const o = into(b, t, 1.2) * (1 - clamp((t - b.readEnd) / .5)), p = A([300, 240], [860, 820]), colr = K.markOn('power', page().bg, 3.6);
  K.mark('sun', colr, o, page().bg);
  let s = `<circle cx="${p[0]}" cy="${p[1]}" r="14" fill="${colr}"${K.opAttr(o)}/>`;
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + t * .2; s += pathEl([[p[0] + 22 * Math.cos(a), p[1] + 22 * Math.sin(a)], [p[0] + 34 * Math.cos(a), p[1] + 34 * Math.sin(a)]], colr, 2.4, { op: o * .9 }); }
  return s;
}

/* continuity: each beat's flows and states, blended in from the beat before */
type St = { cut: number; heat: number; waste: number; cur: number; sig: number; glow: number; off: number };
const Z = .4;
const ST: Record<string, St> = {
  hook: { cut: 0, heat: 0, waste: 0, cur: .45, sig: 1, glow: 1, off: 0 },
  delay: { cut: 0, heat: 0, waste: 0, cur: .45, sig: 1, glow: 1, off: 0 },
  far: { cut: 0, heat: 0, waste: 0, cur: .45, sig: Z, glow: 1, off: 0 },
  fuel: { cut: 1, heat: Z, waste: Z, cur: Z, sig: 0, glow: 1, off: 0 },
  decay: { cut: 1, heat: 1, waste: Z, cur: Z, sig: 0, glow: 1, off: 0 },
  junction: { cut: 1, heat: 1, waste: Z, cur: Z, sig: 0, glow: 1, off: 0 },
  seebeck: { cut: 1, heat: Z, waste: Z, cur: 1, sig: 0, glow: 1, off: 0 },
  fins: { cut: 1, heat: Z, waste: 1, cur: Z, sig: 0, glow: 1, off: 0 },
  many: { cut: 1, heat: Z, waste: Z, cur: 1, sig: 0, glow: 1, off: 0 },
  decline: { cut: 1, heat: Z, waste: Z, cur: Z, sig: 0, glow: .2, off: 0 },
  shutdown: { cut: 0, heat: 0, waste: 0, cur: Z, sig: Z, glow: .2, off: 1 },
  'r-heat': { cut: 1, heat: 1, waste: Z, cur: Z, sig: 0, glow: 1, off: 0 },
  'r-couple': { cut: 1, heat: Z, waste: 1, cur: 1, sig: 0, glow: 1, off: 0 },
  'r-decline': { cut: 0, heat: 0, waste: 0, cur: 1, sig: 1, glow: .2, off: 1 },
  hold: { cut: 0, heat: 0, waste: 0, cur: .45, sig: 1, glow: 1, off: 0 },
};
const into = (b: Clock, t: number, d = 1.2) => inOut(clamp((t - b.a) / Math.max(.6, Math.min(d, b.b - b.a))));
const litK = (b: Clock, t: number) => clamp((t - b.textAt + .35) / .35) * (1 - clamp((t - b.readEnd) / .35));
/** this beat's states at t, blended in from the beat before (over its camera move) */
function st(b: Clock, t: number, extra: WS = {}): WS {
  const to = ST[b.id] || ST.hold, from = (b.prev && ST[b.prev.id]) || to, k = inOut(clamp((t - b.a) / Math.max(.6, (b.settleEnd - b.a) || 1.2))), o: any = {};
  (Object.keys(to) as (keyof St)[]).forEach(key => { o[key] = lerp(from[key], to[key], k); });
  return { ...o, ...extra };
}
/** the power fading (the decline beat's ACTION, after its label) */
const DEC_T = 1.25, DEC_D = 6;
const decK = (b: Clock, t: number) => { const t0 = has(b, 'wy') ? b.at('wy') + DEC_T : b.settleEnd + 1; return inOut(clamp((t - t0) / DEC_D)); };

/* ================= the beat library (captions are filled from the sources in script.md) ================= */
const beats: Record<string, BeatDef> = {
  /* 01 the hook: one light-day away, still running */
  hook: {
    acc: 'power',
    text: 'On 18 November, Voyager 1 will be one light-day from Earth, about 25.9 billion km away. It still runs on heat.',
    short: 'On 18 November, Voyager 1 will be one light-day from Earth, about 25.9 billion km away. It still runs on heat.',
    shot: C.wide,
    items: [NTS, { id: 'dh', text: 'DISH', at: 1.2 }, { id: 'gn', text: 'GENERATORS', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      let over = ntsTag(b, t);
      over += lab(b, 'dh', t, c, [-1.3, -1.2, .45], [-60, -110], [-40, -120], 'end', 'end');
      over += lab(b, 'gn', t, c, [RTG[1].u1 + .1, 0, -RR - .05], [-40, 110], [-20, 120], 'end');
      return { level: 'L1', cam: c, ws: st(b, t), over, cap: busCap(c) };
    },
  },
  /* 02 a day each way */
  delay: {
    acc: 'signal',
    text: 'A radio command now takes about a full day to reach it, and its reply takes another day to come back.',
    short: 'A command now takes about a full day to reach it, and its reply another day to come back.',
    shot: C.wide,
    items: [NTS, { id: 'dl', text: '≈ 1 DAY EACH WAY', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'dl', t, c, [.3, .2, 3.2], [140, -20], [120, -40]);
      return { level: 'L1', cam: c, ws: st(b, t, { lit: 'dish', litK: litK(b, t) }), over, cap: busCap(c) };
    },
  },
  /* 03 too far for sunlight */
  far: {
    acc: 'power',
    text: 'Out there, sunlight is about 30,000 times fainter than at Earth: far too weak to run on solar panels.',
    short: 'Out there, sunlight is about 30,000 times fainter than at Earth: far too weak for solar panels.',
    shot: C.wide,
    items: [NTS, { id: 'sn', text: 'THE SUN', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), p = A([300, 240], [860, 820]);
      const over = ntsTag(b, t) + sunMark(b, t) + (has(b, 'sn') ? K.label(b, 'sn', t, p as [number, number], A([p[0] + 70, p[1] + 90], [p[0] + 75, p[1] + 80]) as [number, number], A('start', 'end') as any) : '');
      return { level: 'L1', cam: c, ws: st(b, t), over, cap: busCap(c) };
    },
  },
  /* 04 the fuel */
  fuel: {
    acc: 'power',
    text: 'So it carries three generators on a boom, each packed with plutonium-238, which stays hot on its own.',
    short: 'So it carries three generators on a boom, each packed with plutonium-238, which stays hot on its own.',
    shot: C.rtg,
    items: [NTS, { id: 'ct', text: 'ONE GENERATOR, CUT THROUGH', phase: 'reveal', at: .6, until: 'beat' }, { id: 'pu', text: 'PLUTONIUM-238', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + ctTag(b, t) + lab(b, 'pu', t, c, [G1.u1 + .12, 0, 0], [-60, 130], [-317, -290], 'end', 'start');
      return { level: 'L1', cam: c, ws: st(b, t, { lit: 'fuel', litK: litK(b, t) }), over, cap: rtgCap(c) };
    },
  },
  /* 05 decay heat */
  decay: {
    acc: 'power',
    text: 'Its atoms decay, firing alpha particles. Stopped by the material around them, their energy becomes heat.',
    short: 'Its atoms decay, firing alpha particles. Stopped by the material around, their energy becomes heat.',
    shot: C.side, reveal: .7, push: 0,
    items: [NTS, { id: 'ma', text: 'A PLUTONIUM-238 ATOM', phase: 'reveal', at: .5, until: 'read' }, { id: 'ap', text: 'ALPHA PARTICLE', at: 1.2 }, { id: 'hh', text: 'HEAT', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + magnifier(b, t, c, [GC[0], 0, 0], 'decay', 'ma') + magTag(b, 'ma', t) + sideTag(b, 'ap', t, 1, -.45) + sideTag(b, 'hh', t, -1, .3);
      return { level: 'L1', cam: c, ws: st(b, t), over, cap: capBub() };
    },
  },
  /* 06 the thermocouples */
  junction: {
    acc: 'signal',
    text: 'Around the hot core sit thermocouples: pairs of different materials, each with a hot end and a cold end.',
    short: 'Around the hot core sit thermocouples: pairs of different materials, each with a hot end and a cold end.',
    shot: C.rtg,
    items: [NTS, { id: 'tc', text: 'THERMOCOUPLES', at: 1.2 }, { id: 'cs', text: 'COOLER CASE', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      let over = ntsTag(b, t);
      over += lab(b, 'tc', t, c, [G1.u1 + .15, 0, .68 * RR], [-120, -110], [-80, -120], 'end', 'end');
      over += lab(b, 'cs', t, c, A<V3>([G1.u0 - .12, 0, .93 * RR], [G1.u1 + .3, 0, -.93 * RR]), [190, -150], [40, 55], 'start', 'start');
      return { level: 'L1', cam: c, ws: st(b, t, { lit: 'tc', litK: litK(b, t) }), over, cap: rtgCap(c) };
    },
  },
  /* 07 the Seebeck effect */
  seebeck: {
    acc: 'signal',
    text: 'Keep one end hot and the other cold, and a voltage appears, so a current flows, with no moving parts.',
    short: 'Keep one end hot and the other cold, and a voltage appears, so a current flows, with no moving parts.',
    shot: C.side, reveal: .7, push: 0,
    items: [NTS, { id: 'mc', text: 'ONE THERMOCOUPLE', phase: 'reveal', at: .5, until: 'read' }, { id: 'he', text: 'HOT END', at: 1.2 }, { id: 'ce', text: 'COLD ENDS', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + magnifier(b, t, c, [GC[0], 0, .68 * RR], 'couple', 'mc') + magTag(b, 'mc', t) + sideTag(b, 'he', t, 1, -.45) + sideTag(b, 'ce', t, -1, .3);
      return { level: 'L1', cam: c, ws: st(b, t), over, cap: capBub() };
    },
  },
  /* 08 the fins */
  fins: {
    acc: 'power',
    text: 'Fins on the outer case shed the leftover heat into space, which keeps the cold ends cool.',
    short: 'Fins on the outer case shed the leftover heat into space, which keeps the cold ends cool.',
    shot: C.rtg,
    items: [NTS, { id: 'fn', text: 'FIN', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'fn', t, c, [G1.u1 + .1, 0, RR + FIN * .6], [-120, -60], [-90, -80], 'end', 'end');
      return { level: 'L1', cam: c, ws: st(b, t), over, cap: rtgCap(c) };
    },
  },
  /* 09 hundreds of them */
  many: {
    acc: 'power',
    text: 'Hundreds of thermocouples are wired together, so their small voltages add up to useful power.',
    short: 'Hundreds of thermocouples are wired together, so their small voltages add up to useful power.',
    shot: C.rtg,
    items: [NTS, { id: 'cu', text: 'CURRENT', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'cu', t, c, [G1.u0 + .05, 0, .1], [60, -110], [40, -120], 'start', 'end');
      return { level: 'L1', cam: c, ws: st(b, t, { lit: 'tc', litK: litK(b, t) }), over, cap: rtgCap(c) };
    },
  },
  /* 10 running down */
  decline: {
    acc: 'power',
    text: 'As the plutonium decays it gives off less heat, and its thermocouples wear, so each Voyager loses about 4 watts a year.',
    short: 'As the plutonium decays it gives off less heat, and its thermocouples wear, so each Voyager loses about 4 watts a year.',
    shot: C.rtg,
    items: [NTS, { id: 'wy', text: '≈ 4 W LESS EACH YEAR', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), k = decK(b, t);
      if (k > 0 && k < 1) K.action('fading', c, [[G1.u1, 0, -RR], [G1.u0, 0, -RR], [G1.u1, 0, RR], [G1.u0, 0, RR]]);
      const over = ntsTag(b, t) + lab(b, 'wy', t, c, [G1.u1 + .12, 0, 0], [-60, 130], [-317, -290], 'end', 'start');
      const s0 = st(b, t);
      return { level: 'L1', cam: c, ws: { ...s0, glow: lerp(1, .2, k) }, over, cap: rtgCap(c) };
    },
  },
  /* 11 saving power */
  shutdown: {
    acc: 'signal',
    text: 'To keep going, engineers switch off what the spacecraft can spare, including some science instruments.',
    short: 'To keep going, engineers switch off what it can spare, including some science instruments.',
    shot: C.wide,
    items: [NTS, { id: 'so', text: 'SWITCHED OFF', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), k = has(b, 'so') ? inOut(clamp((t - b.at('so') - 1) / 1.2)) : 0;
      if (k > 0 && k < 1) K.action('switch-off', c, [[2.45, -.25, -.55], [2.95, .25, -.15]]);
      const over = ntsTag(b, t) + lab(b, 'so', t, c, [2.7, .25, -.55], [-40, 120], [-60, 130], 'end');
      return { level: 'L1', cam: c, ws: { ...st(b, t), off: k }, over, cap: busCap(c) };
    },
  },
  /* the recap (long cut) */
  'r-heat': {
    acc: 'power', text: 'Decaying plutonium-238 keeps the generator’s core hot for decades, with no moving parts.',
    shot: C.rtg, items: [NTS],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: st(b, t, { lit: 'fuel', litK: litK(b, t) }), over: ntsTag(b, t), cap: rtgCap(c) }; },
  },
  'r-couple': {
    acc: 'signal', text: 'Thermocouples turn the temperature difference between the hot core and the cooler fins into current.',
    shot: C.rtg, items: [NTS],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: st(b, t, { lit: 'tc', litK: litK(b, t) }), over: ntsTag(b, t), cap: rtgCap(c) }; },
  },
  'r-decline': {
    acc: 'power', text: 'As the heat fades, Voyager loses about 4 watts a year, so engineers save every watt they can.',
    shot: C.wide, items: [NTS],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: st(b, t), over: ntsTag(b, t), cap: busCap(c) }; },
  },
  hold: {
    acc: 'power', text: '', shot: C.wide, items: [NTS],
    view: (b, t) => ({ level: 'L1', cam: b.cam(t), ws: { ...st(b, t), off: (b.prev && ST[b.prev.id]?.off) ?? 0 }, over: ntsTag(b, t) }),
  },
};
/** the cut-through tag, top left */
function ctTag(b: Clock, t: number) { if (!has(b, 'ct')) return ''; const p = A([K.FR.safe.x0 + 4, 170], [K.FR.safe.x0 + 4, 760]); return K.tagItem(b, 'ct', t, p[0], p[1], 'start'); }

const world: K.World = { slug: 'voyager-power', title: 'How Voyager makes power from *heat*', beats, draw, setup: (_T: Timeline) => {} };
export default world;
