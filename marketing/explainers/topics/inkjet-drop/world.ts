/* How an inkjet fires its drops: ONE world, opened in place, and its beat library (SCHEMATIC, NOT TO SCALE, SLOWED).
 * Level L1: a platen with a sheet of PAPER on it and, hanging over it on a rail, a PRINT HEAD with its ink tank on top.
 * The head's near face (v = HV, the +v face in the kit's projection) is a section through its NOZZLE ROW: the ink
 * MANIFOLD along the top, a feed slot down through the silicon die into each FIRING CHAMBER, a thin-film HEATER on each
 * chamber's ceiling, and the NOZZLE PLATE below with one nozzle per chamber. Nozzles fire on a pattern; each drop falls
 * the gap (SLOWED: the real one crosses about a millimetre in a fraction of a millisecond) and lands as a dot, and the
 * paper feeds the dots out as letters. A MAGNIFIER BUBBLE opens one chamber and plays its firing cycle (SLOWED: the real
 * one takes tens of microseconds): the heater pulses, a thin film of ink flash-boils into a vapour bubble, the bubble
 * shoves a jet out of the nozzle, collapses, the jet pinches off into a drop and a satellite, and surface tension draws
 * fresh ink back in. The piezo beat swaps the heater for a plate that flexes. Every motion is a pure function of the
 * beat clock. Every number on screen is an item's or a caption's text (script.md sources each). */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A, seg, clamp, inOut, lerp, f1, col, live, accent, page, SW } = K;
const pathEl = K.path;
/** a cut may leave an item out of a beat (BeatRef items): draw it only when it is scheduled */
const has = (b: Clock, id: string) => !!b.items[id];
const TAU = Math.PI * 2;
const frac = (x: number) => ((x % 1) + 1) % 1;

/* ================= the world (SCHEMATIC) ================= */
const PL = 6.5, PT = .8;                                         // the platen
const PAP = { u0: -5.2, u1: 5.2, v0: -5.6, v1: 8.6 };            // the sheet of paper (the platen runs on under it at the front)
const PV1 = PL + 2.6;                                            // the platen's front edge
const HD = { u0: -3.7, u1: 3.7, v0: -1.0, w0: 2.2, w1: 4.8 };    // the print head; its near face is the section
const HV = 1.0;                                                  // the section's plane (v)
const TK = { u0: -2.4, u1: 2.4, v0: -.75, v1: .55, w1: 6.2 };     // the ink tank: its own block sitting on the head
const NN = 7, NU = (i: number) => -3 + i;                        // the nozzles along u
const W_MAN = [4.1, 4.5], W_DIE = [3.35, 4.1], W_CH = [2.85, 3.35], W_PL = [2.2, 2.85];
const CH = 3;                                                    // the chamber the magnifier opens (u = 0)
const FALL = .75;                                                // a drop's fall time (SLOWED)
const FEED = 1.6;                                                // the paper's feed (units / s, SLOWED)
const SLOT = .55;                                                // the firing pattern's time slot (s): a dot row every .88 units, close to the nozzle pitch

/* ---------- the firing pattern: letters, columns = nozzles (u), rows = time slots, bottom row printed first ---------- */
const GLY: Record<string, string[]> = {
  I: ['.#####.', '...#...', '...#...', '...#...', '...#...', '...#...', '.#####.'],
  N: ['#.....#', '##....#', '#.#...#', '#..#..#', '#...#.#', '#....##', '#.....#'],
  K: ['#....#.', '#...#..', '#..#...', '###....', '#..#...', '#...#..', '#....#.'],
};
const PATTERN: string[] = (() => { const rows: string[] = []; for (const g of ['I', 'N', 'K']) { rows.push(...GLY[g].slice().reverse(), '.......'); } return rows; })();
const fires = (i: number, k: number) => { const r = PATTERN[((k % PATTERN.length) + PATTERN.length) % PATTERN.length]; return r[i] === '#'; };

/* ================= physics keyed to the cut (setup) ================= */
let ACT: Record<string, [number, number]> = {};
const inAct = (id: string, t: number) => !!ACT[id] && t >= ACT[id][0] - .05 && t <= ACT[id][1] + .05;
function setup(_T: Timeline) { ACT = {}; }

/* ================= colours (roles and tokens only) ================= */
function pick(cands: string[], bgs: string[], min = 3.4) {
  const ok = cands.filter(c => c && c.startsWith('#'));
  for (const c of ok) if (bgs.every(b => K.contrast(c, b) >= min)) return c;
  const worst = (c: string) => Math.min(...bgs.map(b => K.contrast(c, b)));
  return ok.reduce((a, b) => (worst(b) > worst(a) ? b : a));
}
const PAPER = () => page().surface;
const INK = () => col('water', 'face', 'lit');                  // ink in the channels (a fill)
const BODY = () => col('structure', 'face');
const DIE = () => col('structure', 'shade');
/** a drop or a dot: keeps 3:1 on the paper and the page */
const DROP = () => pick([live('water'), col('water', 'stroke'), page().ink], [PAPER(), page().bg]);
const HOT = () => pick([col('power', 'hot'), live('power'), page().ink], [DIE(), INK()]);

/* ================= the head ================= */
/** the section drawing on the head's near face: a rectangle in (u, w) on the plane v = HV */
const secR = (c: Cam, u0: number, u1: number, w0: number, w1: number, fill: string, stroke?: string) =>
  pathEl([[u0, w0], [u1, w0], [u1, w1], [u0, w1]].map(p => scr(c, [p[0], HV + .002, p[1]])), stroke || 'none', stroke ? 1.1 * SW : 1, { close: true, fill });
/** nozzle i's heater glow at time t (it fires on its pattern slot) and the time since it last fired */
function fireAge(i: number, t: number) {
  const k = Math.floor(t / SLOT);
  for (let j = 0; j < 4; j++) if (fires(i, k - j)) return t - (k - j) * SLOT;
  return 99;
}
function head(c: Cam, t: number, ws: WS) {
  const S = (q: V3) => scr(c, q), PG = page(), lit = ws.lit === 'head';
  let s = '';
  // the rail behind and the carriage
  s += K.em(K.cylAxis([-3.5, -1.6, 5.4], [4.6, -1.6, 5.4], .2), c, 'structure');
  s += K.em(K.box(-1.2, -2.0, 4.9, 2.4, 1.0, 1.0, { top: 'face' }), c, 'structure');
  // (the tank is drawn after the head body below)
  const tank = () => K.em(K.box(TK.u0, TK.v0, HD.w1, TK.u1 - TK.u0, TK.v1 - TK.v0, TK.w1 - HD.w1, { top: 'face' }), c, 'water', ws.lit === 'tank' ? 'lit' : 'normal')
    + pathEl([[TK.u0 + .4, HD.w1 + .2], [TK.u1 - .4, HD.w1 + .2], [TK.u1 - .4, HD.w1 + .9], [TK.u0 + .4, HD.w1 + .9]].map(q => scr(c, [q[0], TK.v1 + .002, q[1]])), col('structure', 'stroke'), 1.1 * SW, { close: true, fill: INK() });
  
  // the head body, then its near face drawn as the section
  s += K.em(K.box(HD.u0, HD.v0, HD.w0, HD.u1 - HD.u0, HV - HD.v0, HD.w1 - HD.w0, { top: 'face' }), c, 'structure', lit ? 'lit' : 'normal');
  s += tank();
  s += secR(c, HD.u0, HD.u1, W_DIE[0], W_DIE[1], DIE());
  s += secR(c, HD.u0 + .25, HD.u1 - .25, W_MAN[0], W_MAN[1], INK(), col('structure', 'stroke'));
  for (let i = 0; i < NN; i++) {
    const u = NU(i), age = fireAge(i, t), hot = age < .12 ? 1 - age / .12 : 0, hi = ws.lit === 'chamber' && i === CH;
    s += secR(c, u - .4, u - .27, W_DIE[0], W_MAN[0], INK());                                        // the feed slot
    s += secR(c, u - .4, u + .38, W_CH[0], W_CH[1], INK(), hi ? accent('water') : col('structure', 'stroke'));   // the chamber
    s += secR(c, u - .22, u + .22, W_CH[1] - .04, W_CH[1], hot > .02 ? K.mixHex(col('power', 'face'), HOT(), hot) : col('power', 'face'));   // the heater
    s += secR(c, u - .09, u + .09, W_PL[0], W_PL[1], INK());                                         // the nozzle
  }
  s += pathEl([[HD.u0, W_PL[1]], [HD.u1, W_PL[1]]].map(p => S([p[0], HV + .003, p[1]])), col('structure', 'stroke'), 1.1 * SW);
  K.mark('heater-pulse', HOT(), 1, DIE());
  return s;
}
/** how far a screen point is from the SCHEMATIC tag's plate (the dots fade before they reach it) */
const offTag = (p: number[]) => { const T = A({ x0: 96, x1: 424, y0: 898, y1: 954 }, { x0: 54, x1: 438, y0: 1436, y1: 1501 }); return Math.hypot(Math.max(T.x0 - p[0], 0, p[0] - T.x1), Math.max(T.y0 - p[1], 0, p[1] - T.y1)); };
/** the drops in flight (SLOWED) and the dots on the paper, fed out as letters */
function drops(c: Cam, t: number, ws: WS) {
  const S = (q: V3) => scr(c, q), PG = page(), dc = DROP();
  let s = '';
  // dots: every pattern slot in the last stretch, carried by the feed
  const k1 = Math.floor(t / SLOT), back = Math.ceil((PAP.v1 - HV) / FEED / SLOT) + 1, rr = Math.max(2.5, c.k * .26);
  for (let k = k1 - back; k <= k1; k++) {
    const tl = k * SLOT + FALL; if (tl > t) continue;
    const v = HV + .02 + (t - tl) * FEED; if (v > PAP.v1 - .1) continue;
    for (let i = 0; i < NN; i++) if (fires(i, k)) {
      const p = S([NU(i), v, .065]), op = clamp((PAP.v1 - .1 - v) / .6) * clamp((offTag(p) - rr * 1.3) / 40);
      s += `<ellipse cx="${f1(p[0])}" cy="${f1(p[1])}" rx="${f1(rr * 1.22)}" ry="${f1(rr * .7)}" fill="${dc}"${K.opAttr(op)}/>`;
    }
  }
  // drops falling from the nozzles (not while a magnifier holds the eye: the bubble shows the drop)
  if (!ws.calm) for (let i = 0; i < NN; i++) {
    const k = Math.floor(t / SLOT);
    for (let j = 0; j < 3; j++) {
      if (!fires(i, k - j)) continue;
      const a = t - (k - j) * SLOT - .05; if (a < 0 || a > FALL) continue;
      const w = lerp(W_PL[0] - .12, .1, a / FALL), p = S([NU(i), HV, w]), dr = Math.max(3, c.k * .12);
      s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(dr + 1.6)}" fill="${PG.bg}"/><circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(dr)}" fill="${dc}"/>`;
      if (a > .08) { const q = S([NU(i), HV, w + .22]); s += `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(dr * .45)}" fill="${dc}"/>`; }   // the satellite
    }
  }
  K.mark('drop', dc, 1, PAPER());
  return s;
}

type WS = { lit?: string; calm?: boolean };

function draw(v: View, t: number) {
  const c = v.cam, ws: WS = v.ws || {};
  K.setLOD(c.k);
  const S = (q: V3) => scr(c, q);
  let s = K.em(K.stage(-PL, -PL, PL, PV1, PT), c, 'ground');
  // the paper: a sheet on the platen, its grain lines drifting with the feed (it keeps moving)
  s += pathEl([[PAP.u0, PAP.v0], [PAP.u1, PAP.v0], [PAP.u1, PAP.v1], [PAP.u0, PAP.v1]].map(p => S([p[0], p[1], .05])), col('structure', 'stroke'), 1.2 * SW, { close: true, fill: PAPER() });
  for (let i = 0; i < 9; i++) {
    const v = PAP.v0 + frac(i / 9 + t * FEED / (PAP.v1 - PAP.v0)) * (PAP.v1 - PAP.v0);
    s += pathEl([S([PAP.u0 + .2, v, .055]), S([PAP.u1 - .2, v, .055])], page().track, 1.2 * SW, { op: .6 });
  }
  s += drops(c, t, ws) + head(c, t, ws);
  if (!ws.calm) K.moving('drops', c, [[HD.u0, HV, 0], [HD.u1, HV, HD.w0]]);
  return s;
}

/* ================= the magnifier: one firing chamber (screen space) ================= */
const CYC = 3.2;                                                 // one firing cycle (SLOWED)
/** the cycle at phase p: heater glow, bubble size, jet length, drop position, meniscus pull-in, refill flow */
function cycle(p: number) {
  const g = seg(p, .06, .1) * (1 - seg(p, .14, .2));
  const b = inOut(seg(p, .12, .32)) * (1 - inOut(seg(p, .34, .5)));
  const j = inOut(seg(p, .14, .42)) * (1 - seg(p, .5, .56));
  const d = p >= .48 ? (p - .48) / .52 : -1;
  const m = seg(p, .5, .6) * (1 - inOut(seg(p, .62, .95)));
  const f = seg(p, .56, .62) * (1 - seg(p, .9, .98));
  return { g, b, j, d, m, f };
}
function chamberIn(C: number[], R: number, t: number, o: { mode: 'thermal' | 'piezo'; stage?: [number, number, number] }) {
  const PG = page(), ink = INK(), dc = pick([live('water'), PG.ink], [PG.surface]), body = col('structure', 'shade'), die = body;
  const x = o.stage ? frac(t / o.stage[2]) : 0, p = o.stage ? o.stage[0] + (o.stage[1] - o.stage[0]) * inOut(clamp(x / .4)) : frac(t / CYC), q = cycle(p);
  let s = `<circle cx="${f1(C[0])}" cy="${f1(C[1])}" r="${f1(R + 2)}" fill="${PG.surface}"/>`;
  const X = (k: number) => C[0] + k * R, Y = (k: number) => C[1] + k * R;
  const rect = (x0: number, y0: number, x1: number, y1: number, fill: string, stroke?: string) => pathEl([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], stroke || 'none', 2, { close: true, fill });
  // the die (ceiling), the walls, the nozzle plate
  s += rect(X(-1), Y(-.78), X(1), Y(-.45), die);
  s += rect(X(-1), Y(-.45), X(-.42), Y(.05), body) + rect(X(.42), Y(-.45), X(1), Y(.05), body);
  s += rect(X(-1), Y(.05), X(-.12), Y(.25), body) + rect(X(.12), Y(.05), X(1), Y(.25), body);
  // the ink: chamber, the feed from the left, the nozzle (pulled in a little after each drop)
  s += rect(X(-.42), Y(-.45), X(.42), Y(.05), ink, col('structure', 'stroke'));
  s += rect(X(-1), Y(-.38), X(-.42), Y(-.12), ink);
  const my = Y(.25) - q.m * R * .16;
  s += rect(X(-.12), Y(.05), X(.12), my, ink);
  s += pathEl([[X(-.12), my], [X(0), my + R * .035 * (1 - 2 * q.m)], [X(.12), my]], col('water', 'stroke'), 2.2);
  // the refill: chevrons running in along the feed
  if (q.f > .01) for (let i = 0; i < 4; i++) {
    const k = frac(t * .9 + i / 4), x = X(-.95 + .5 * k), y = Y(-.25);
    s += pathEl([[x - 10, y - 9], [x, y], [x - 10, y + 9]], col('water', 'stroke'), 3, { op: q.f * Math.sin(Math.PI * k) });
  }
  if (o.mode === 'thermal') {
    // the heater on the ceiling, glowing on its pulse
    const hc = q.g > .02 ? K.mixHex(col('power', 'face'), HOT(), q.g) : col('power', 'face');
    s += rect(X(-.24), Y(-.47), X(.24), Y(-.43), hc, col('power', 'stroke'));
    if (q.g > .02) {
      s += `<rect x="${f1(X(-.3))}" y="${f1(Y(-.45))}" width="${f1(R * .6)}" height="${f1(R * .06)}" fill="${HOT()}" opacity="${(.35 * q.g).toFixed(3)}"/>`;
      s += rect(X(-.22), Y(-.43), X(.22), Y(-.405), PG.surface) ;
      for (let i = -2; i <= 2; i++) { const x = X(i * .09), y0 = Y(-.39); s += pathEl([[x, y0], [x + 5, y0 + 9], [x, y0 + 18], [x + 5, y0 + 27]], HOT(), 2.6, { op: q.g }); }
    }
    // the vapour bubble, from the heater down
    if (q.b > .01) {
      const rx = R * .34 * Math.sqrt(q.b), ry = R * .22 * q.b + 2, cy = Y(-.43) + ry;
      s += `<ellipse cx="${f1(C[0])}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${PG.surface}" stroke="${col('water', 'stroke')}" stroke-width="2.4"/>`;
    }
  } else {
    // the piezo plate in the ceiling: it bows down when charged and squeezes the chamber
    const bend = R * .12 * (inOut(seg(p, .1, .3)) * (1 - inOut(seg(p, .36, .56))));
    const pts: number[][] = []; for (let i = 0; i <= 20; i++) { const x = lerp(X(-.4), X(.4), i / 20); pts.push([x, Y(-.47) + bend * Math.sin(Math.PI * i / 20)]); }
    s += pathEl(pts.concat([[X(.4), Y(-.55)], [X(-.4), Y(-.55)]]), col('power', 'stroke'), 2, { close: true, fill: col('power', 'face', 'lit') });
  }
  // the jet out of the nozzle, then the drop and its satellite flying down
  const ye = Y(.25);
  if (q.j > .01) {
    const L = R * .46 * q.j, neck = 1 - .7 * seg(p, .4, .5);
    s += pathEl([[X(-.09), ye], [X(.09), ye], [X(.09 * neck), ye + L * .6], [X(.1), ye + L - R * .08], [X(0), ye + L], [X(-.1), ye + L - R * .08], [X(-.09 * neck), ye + L * .6]], 'none', 1, { close: true, fill: dc });
  }
  if (q.d >= 0) {
    const y = ye + R * .46 + q.d * R * 1.1, y2 = y - R * .22 - q.d * R * .1;
    if (y < C[1] + R - R * .1) s += `<circle cx="${f1(C[0])}" cy="${f1(y)}" r="${f1(R * .1)}" fill="${dc}"/>`;
    if (y2 < C[1] + R - R * .05 && y2 > ye) s += `<circle cx="${f1(C[0])}" cy="${f1(y2)}" r="${f1(R * .045)}" fill="${dc}"/>`;
  }
  K.mark('drop-big', dc, 1, PG.surface);
  return s;
}

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const C = {
  /** the platen, the paper, the head over it */
  wide: () => A(cam(54, [0, 0, 2.2], 900, 590), cam(42, [0, .5, 2.2], 500, 1000)),
  /** the head's section, whole */
  head: () => A(cam(96, [0, HV, 3.5], 600, 600), cam(88, [0, HV, 3.5], 480, 1100)),
  /** one chamber close, the magnifier beside it */
  chamber: () => A(cam(120, [-.6, HV, 3.0], 500, 640), cam(118, [-.4, HV, 3.0], 430, 1330)),
  /** the gap and the paper in front of the head */
  paper: () => A(cam(80, [0, 2.6, 1.2], 600, 700), cam(65, [0, 2.4, 1.2], 500, 1260)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
const P = (c: Cam, q: V3) => scr(c, q) as [number, number];

/* ---------- the tag: ONE, carried from the first beat to the end ---------- */
const SCH = { id: 'sch', text: 'SCHEMATIC · SLOWED', phase: 'reveal' as const, at: .3, until: 'keep' as const };
const schTag = (b: Clock, t: number) => { if (!has(b, 'sch')) return ''; const p = A([K.FR.safe.x0 + 4, 930], [K.FR.safe.x0 + 4, 1468]); return K.tagItem(b, 'sch', t, p[0], p[1], 'start'); };

/* ---------- the magnifier on chamber CH ---------- */
const BUB = () => A({ c: [1330, 420], r: 235 }, { c: [600, 935], r: 180 });
const SRC: V3 = [NU(CH), HV, (W_CH[0] + W_CH[1]) / 2];
const magTag = (b: Clock, id: string, t: number) => { if (!has(b, id)) return ''; const B = BUB(); const p = A([B.c[0] - B.r - 10, B.c[1] - B.r * .9], [K.FR.safe.x0 + 4, B.c[1] + 60]); return K.tagItem(b, id, t, p[0], p[1], A('end', 'start') as any); };
function magnifier(t: number, c: Cam, t0: number, leaving: number, mode: 'thermal' | 'piezo', id: string, stage?: [number, number, number]) {
  const B = BUB();
  return K.bubble({ src: scr(c, SRC), r1: A(30, 26), c: B.c, r2: B.r, acc: accent('water'), chipId: id, inner: () => chamberIn(B.c, B.r, t, { mode, stage }) }, t - t0, leaving);
}
/** a plate beside the bubble (16:9: to its right; 9:16: as given, or below it), its hairline from a point inside it */
function bubLabel(b: Clock, id: string, t: number, from: number[], o: { dy?: number; v?: number[]; h?: number[]; op?: number } = {}) {
  if (!has(b, id)) return '';
  const B = BUB(), to = A(o.h || [B.c[0] + B.r + 40, from[1] + (o.dy ?? 0)], o.v || [700, B.c[1] + B.r + 110]);
  return K.label(b, id, t, from, to, A(o.h ? 'end' : 'start', 'start') as any, o.op ?? 1);
}
const capBub = (): K.CapPlaceLike => { const B = BUB(); return A(capH([B.c[0], B.c[1] + B.r], 'down', { y: B.c[1] + B.r + 60 }), capV([B.c[0], B.c[1] - B.r], 'top')); };
/** points inside the bubble */
const BP = (kx: number, ky: number) => { const B = BUB(); return [B.c[0] + kx * B.r, B.c[1] + ky * B.r]; };

/* ================= the beat library ================= */
const beats: Record<string, BeatDef> = {
  /* 01 the hook: the head over the paper, drops falling, dots feeding out */
  hook: {
    acc: 'water',
    text: 'A prize-winning microscope photo caught inkjet drops in mid-air, each far narrower than a human hair.',
    short: 'A prize-winning microscope photo caught inkjet drops in mid-air, each far narrower than a human hair.',
    shot: C.wide,
    items: [SCH, { id: 'hd', text: 'PRINT HEAD', at: 1.2 }, { id: 'pp', text: 'PAPER', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: b.capUp(t) ? 'head' : '' };
      let over = schTag(b, t);
      const hp = A(P(c, [HD.u0, HV, HD.w1]), P(c, [HD.u1, HV, HD.w1]));
      over += K.label(b, 'hd', t, hp, A([hp[0] - 140, hp[1] - 70], [hp[0] + 40, hp[1] - 150]), A('end', 'start') as any);
      const pp = P(c, [PAP.u1 - .6, PAP.v1 - 1.5, .05]);
      over += K.label(b, 'pp', t, pp, A([pp[0] + 140, pp[1] + 60], [pp[0] + 60, pp[1] + 110]), 'start');
      return { level: 'L1', cam: c, ws, over, cap: A(capH(P(c, [TK.u1, TK.v1, TK.w1]), 'right', { x: 1180 }), capV(P(c, [0, TK.v1, TK.w1]), 'top')) };
    },
  },
  /* 02 the head: rows of nozzles on its underside, fed from a tank */
  head: {
    acc: 'structure',
    text: 'A print head carries hundreds of nozzles or more in rows, each narrower than a hair, fed from an ink tank.',
    short: 'A print head carries hundreds of nozzles or more, each narrower than a hair, fed from an ink tank.',
    shot: C.head,
    items: [SCH, { id: 'nz', text: 'NOZZLES', at: 1.2 }, { id: 'tk', text: 'INK TANK', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: b.capUp(t) ? 'head' : '' };
      let over = schTag(b, t);
      const np = A(P(c, [NU(1), HV, W_PL[0]]), P(c, [NU(5), HV, W_PL[0]]));
      over += K.label(b, 'nz', t, np, A([np[0] - 120, np[1] + 100], [np[0] + 40, np[1] + 130]), A('end', 'start') as any);
      const tp = A(P(c, [TK.u0 + .5, TK.v1, HD.w1 + .6]), P(c, [TK.u1 - .5, TK.v1, HD.w1 + .6]));
      const tc = P(c, [TK.u1, TK.v0, TK.w1]);
      over += K.label(b, 'tk', t, tp, A([tp[0] - 80, tp[1] - 120], [tp[0] + 40, tc[1] - 90]), A('end', 'start') as any);
      return { level: 'L1', cam: c, ws, over, cap: A(capH(P(c, [HD.u1, HV, 3.4]), 'right', { x: 1180 }), capV(P(c, [0, TK.v1, TK.w1]), 'top')) };
    },
  },
  /* 03 the chamber: behind every nozzle, a tiny chamber of ink with a heater on its ceiling */
  chamber: {
    acc: 'water',
    text: 'Behind every nozzle sits a tiny chamber of ink, with a heater facing the nozzle.',
    short: 'Behind every nozzle sits a tiny chamber of ink, with a heater facing the nozzle.',
    shot: C.chamber, reveal: .7, push: 0,
    items: [SCH, { id: 'mg', text: 'MAGNIFIED', phase: 'reveal', at: .5, until: 'keep' }, { id: 'cb', text: 'CHAMBER', at: 1.2 }, { id: 'ht', text: 'HEATER', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: b.capUp(t) ? 'chamber' : '', calm: true };
      let over = schTag(b, t) + magnifier(t, c, b.revealStart, 0, 'thermal', 'mg') + magTag(b, 'mg', t);
      over += bubLabel(b, 'cb', t, A(BP(.3, -.15), BP(-.3, -.15)), { dy: 0, v: [K.FR.safe.x0 + 4, BUB().c[1] - 40] });
      over += bubLabel(b, 'ht', t, BP(.18, -.45), { dy: -70, v: [K.FR.safe.x0 + 4, BUB().c[1] - BUB().r + 30] });
      return { level: 'L1', cam: c, ws, over, cap: capBub() };
    },
  },
  /* 04 the pulse: a few microseconds of current heats the heater to about 300 C (the glow) */
  heat: {
    acc: 'power',
    text: 'To fire, a current pulse lasting a few millionths of a second heats the ink touching the heater to about 300 °C.',
    short: 'To fire, a current pulse lasting a few millionths of a second heats the ink at the heater to about 300 °C.',
    shot: C.chamber, push: 0,
    items: [SCH, { id: 'mg', text: 'MAGNIFIED', phase: 'reveal', until: 'keep' }, { id: 'pl', text: 'HEAT PULSE', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: '', calm: true };
      let over = schTag(b, t) + magnifier(t, c, -99, 0, 'thermal', 'mg', [.04, .12, 1.6]) + magTag(b, 'mg', t);
      over += bubLabel(b, 'pl', t, BP(.18, -.45), { dy: -70, v: [K.FR.safe.x0 + 4, BUB().c[1] - BUB().r + 30] });
      return { level: 'L1', cam: c, ws, over, cap: capBub() };
    },
  },
  /* 05 the bubble: a thin film flash-boils; the vapour bubble shoves ink out of the nozzle */
  bubble: {
    acc: 'water',
    text: 'A thin film of ink flash-boils into a vapour bubble, which shoves ink out through the nozzle.',
    short: 'A thin film of ink flash-boils into a vapour bubble, which shoves ink out through the nozzle.',
    shot: C.chamber, push: 0,
    items: [SCH, { id: 'mg', text: 'MAGNIFIED', phase: 'reveal', until: 'keep' }, { id: 'vb', text: 'VAPOUR BUBBLE', at: 1.2 }, { id: 'jt', text: 'JET', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: '', calm: true };
      let over = schTag(b, t) + magnifier(t, c, -99, 0, 'thermal', 'mg', [.1, .33, 2.6]) + magTag(b, 'mg', t);
      over += bubLabel(b, 'vb', t, BP(.3, -.3), { dy: -110, v: [K.FR.safe.x0 + 4, BUB().c[1] - BUB().r + 30] });
      over += bubLabel(b, 'jt', t, BP(.13, .4), { dy: 40, v: [800, BUB().c[1] + 40] });
      return { level: 'L1', cam: c, ws, over, cap: capBub() };
    },
  },
  /* 06 the pinch: the bubble collapses, the jet necks, surface tension pinches off a drop and a satellite */
  pinch: {
    acc: 'water',
    text: 'The bubble collapses and tugs ink back, the jet snaps, and a drop flies free, sometimes trailing tiny droplets.',
    short: 'The bubble collapses and tugs ink back, the jet snaps, and a drop flies free, sometimes trailing tiny droplets.',
    shot: C.chamber, push: 0,
    items: [SCH, { id: 'mg', text: 'MAGNIFIED', phase: 'reveal', until: 'keep' }, { id: 'dr', text: 'DROP', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: '', calm: true };
      let over = schTag(b, t) + magnifier(t, c, -99, 0, 'thermal', 'mg', [.42, .56, 2.6]) + magTag(b, 'mg', t);
      over += bubLabel(b, 'dr', t, BP(.07, .88), { dy: 20, v: [800, BUB().c[1] + 110] });
      return { level: 'L1', cam: c, ws, over, cap: capBub() };
    },
  },
  /* 07 the refill: surface tension pulls fresh ink in; the nozzle fires again thousands of times a second */
  refill: {
    acc: 'water',
    text: 'Surface tension draws fresh ink back in, so each nozzle can fire again thousands of times a second.',
    short: 'Surface tension draws fresh ink back in, so each nozzle can fire again thousands of times a second.',
    shot: C.chamber, push: 0,
    items: [SCH, { id: 'mg', text: 'MAGNIFIED', phase: 'reveal', until: 'read' }, { id: 'rf', text: 'FRESH INK', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: '', calm: true };
      const leave = b.unreveal(t, .8);
      let over = schTag(b, t) + magnifier(t, c, -99, leave, 'thermal', 'mg', [.56, .8, 2.6]) + magTag(b, 'mg', t);
      over += bubLabel(b, 'rf', t, A(BP(-.92, -.25), BP(-.7, -.25)), { h: [BUB().c[0] + BUB().r * .05, BUB().c[1] - BUB().r - 34], v: [K.FR.safe.x0 + 4, BUB().c[1] - BUB().r + 30] });
      return { level: 'L1', cam: c, ws, over, cap: capBub() };
    },
  },
  /* 08 the flight: the drop crosses about a millimetre of air to the paper */
  flight: {
    acc: 'water',
    text: 'The drop flies across a gap of a millimetre or two and hits the paper in a fraction of a millisecond.',
    short: 'The drop flies across a gap of a millimetre or two and hits the paper in a fraction of a millisecond.',
    shot: C.paper,
    items: [SCH, { id: 'gp', text: '1-2 mm', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: '' };
      let over = schTag(b, t);
      if (has(b, 'gp')) {
        const a = P(c, [HD.u0 - .4, HV, W_PL[0]]), z = P(c, [HD.u0 - .4, HV, .05]), op = b.op('gp', t);
        over += pathEl([a, z], page().muted, 2, { op }) + pathEl([[a[0] - 12, a[1]], [a[0] + 12, a[1]]], page().muted, 2, { op }) + pathEl([[z[0] - 12, z[1]], [z[0] + 12, z[1]]], page().muted, 2, { op });
        const m = [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2];
        over += K.hair(m, [m[0] - A(90, 70), m[1]], op, 'gp') + K.qtyItem(b, 'gp', t, m[0] - A(90, 70), m[1] + 10, 'end');
      }
      return { level: 'L1', cam: c, ws, over, cap: A(capH(P(c, [HD.u1, HV, W_PL[0]]), 'right', { x: 1180 }), capV(P(c, [0, HV, HD.w1]), 'top')) };
    },
  },
  /* 09 the dots: each drop lands as a dot; nozzles firing on cue build letters as the paper feeds */
  dot: {
    acc: 'water',
    text: 'Each drop lands as a dot. Nozzles firing on cue, as the paper moves, build up letters and pictures.',
    short: 'Each drop lands as a dot. Nozzles firing on cue, as the paper moves, build up letters and pictures.',
    shot: C.paper,
    items: [SCH, { id: 'dt', text: 'DOTS', at: 1.2 }, { id: 'fd', text: 'PAPER FEED', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: '' };
      let over = schTag(b, t);
      const dp = P(c, [NU(3), HV + 2.2, .05]);
      over += K.label(b, 'dt', t, dp, A([dp[0] + 60, dp[1] + 80], [dp[0] + 60, dp[1] + 70]), 'start');
      if (has(b, 'fd')) {
        const op = b.op('fd', t), a = P(c, [NU(0) - .9, HV + 1.0, .06]), z = P(c, [NU(0) - .9, HV + 3.1, .06]);
        over += pathEl([a, z], accent('water'), 3, { op }) + K.arrowHead(z, a, accent('water'), 14, op);
        over += K.label(b, 'fd', t, [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2], A([(a[0] + z[0]) / 2 + 60, (a[1] + z[1]) / 2 + 100], [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2 - 90]), A('start', 'middle') as any);
      }
      return { level: 'L1', cam: c, ws, over, cap: A(capH(P(c, [HD.u1, HV, W_PL[0]]), 'right', { x: 1180 }), capV(P(c, [0, HV, HD.w1]), 'top')) };
    },
  },
  /* 10 the other way: a piezo plate flexes and squeezes the drop out, no heat */
  piezo: {
    acc: 'power',
    text: 'Other printers skip the heat: a piezo element flexes under voltage, pushing a drop out.',
    short: 'Other printers skip the heat: a piezo element flexes under voltage, pushing a drop out.',
    shot: C.chamber, reveal: .7, push: 0,
    items: [SCH, { id: 'mgp', text: 'MAGNIFIED', phase: 'reveal', at: .5, until: 'read' }, { id: 'pz', text: 'PIEZO ELEMENT', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: '', calm: true };
      const leave = b.unreveal(t, .8);
      let over = schTag(b, t) + magnifier(t, c, b.revealStart, leave, 'piezo', 'mgp', [.05, .33, 2.6]) + magTag(b, 'mgp', t);
      over += bubLabel(b, 'pz', t, BP(.3, -.5), { dy: -70, v: [K.FR.safe.x0 + 4, BUB().c[1] - BUB().r + 30] });
      return { level: 'L1', cam: c, ws, over, cap: capBub() };
    },
  },
  /* the recap (long cut) */
  'r-fire': {
    acc: 'power', text: 'A heat pulse boils a film of ink, and the bubble fires a drop out of the nozzle.',
    shot: C.head, push: 0, items: [SCH],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: { lit: b.capUp(t) ? 'head' : '' }, over: schTag(b, t), cap: A(capH(P(c, [HD.u1, HV, 3.4]), 'right', { x: 1180 }), capV(P(c, [0, TK.v1, TK.w1]), 'top')) }; },
  },
  'r-refill': {
    acc: 'water', text: 'Surface tension pulls in fresh ink, ready for the next pulse thousands of times a second.',
    shot: C.wide, push: 0, items: [SCH],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: { lit: b.capUp(t) ? 'tank' : '' }, over: schTag(b, t), cap: A(capH(P(c, [TK.u1, TK.v1, TK.w1]), 'right', { x: 1180 }), capV(P(c, [0, TK.v1, TK.w1]), 'top')) }; },
  },
  'r-dot': {
    acc: 'water', text: 'Drops fired on cue land as dots, and the dots become every letter on the page.',
    shot: C.paper, push: 0, items: [SCH],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: {}, over: schTag(b, t), cap: A(capH(P(c, [HD.u1, HV, W_PL[0]]), 'right', { x: 1180 }), capV(P(c, [0, HV, HD.w1]), 'top')) }; },
  },
  /* the final hold: the head printing */
  hold: {
    acc: 'water', text: '', shot: C.wide, items: [SCH],
    view: (b, t) => ({ level: 'L1', cam: b.cam(t), ws: {}, over: schTag(b, t) }),
  },
};

const world: K.World = { slug: 'inkjet-drop', title: 'How an inkjet fires its *drops*', beats, draw, setup };
export default world;
