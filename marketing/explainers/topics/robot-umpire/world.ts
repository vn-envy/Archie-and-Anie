/* How a robot umpire calls a strike: ONE world, opened in place, and its beat library (SCHEMATIC, NOT TO SCALE, SLOWED).
 * Level L1: a ballpark's slice from the pitcher's mound to home plate (1 u = 1 m), a generic batter in the box (no team,
 * no number, no face), and TRACKING CAMERAS on poles around the field. A pitch flies from the release point to the plate
 * on a gravity-curved path (SLOWED: the real flight takes under half a second). The cameras' SIGHT LINES meet at the
 * ball (triangulation); frame by frame the points string into the TRACKED PATH; the batter's STRIKE ZONE is built from
 * their height and judged on one slice across the middle of the plate. A magnifier shows one camera's flat picture and,
 * later, the zone seen from behind the plate with the ball crossing it. Every motion is a pure function of the beat clock;
 * every number on screen is an item's or a caption's text (script.md sources each). */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A, seg, clamp, inOut, lerp, f1, col, live, accent, page } = K;
const pathEl = K.path;
const has = (b: Clock, id: string) => !!b.items[id];
const frac = (x: number) => ((x % 1) + 1) % 1;

/* ================= the world (1 u = 1 m) ================= */
const FLD = { u0: -21, u1: 5, v0: -11, v1: 9 };                    // the field tile
const PW = .216;                                                   // half the plate's width (17 in)
const RUB = -18.22;                                                // the pitching rubber (60 ft 6 in to the plate's back point)
const H = 1.88;                                                    // the batter's height
const ZB = .27 * H, ZT = .535 * H;                                 // the zone's bottom and top (share of the batter's height)
const BAT_V = -1.0;                                                // the batter's box (the far side of the plate)
/** the twelve tracking cameras on their poles, [u, v, height]: the first five watch the ball (the mound-to-plate area),
 *  the other seven the field */
const CAMS: V3[] = [[-4, -7, 6.5], [-4, 6.5, 6.5], [-11, -6.5, 6.5], [-11, 6, 6.5], [1.5, -7.5, 8.5],
  [2, -10, 7.5], [2, 8.5, 7.5], [-8, -10.5, 8], [-8, 8.5, 8], [-17, -10, 7.5], [-17, 8, 7.5], [4, -4.5, 8]];
const NBALL = 5;

/** the pitch: from the release point to the plate's middle and a little beyond, on a gravity-curved path (s = 0..1 at
 *  the zone's plane) */
const REL: V3 = [-16.4, .35, 1.8], END: V3 = [0, .04, .74];
function pitchAt(s: number): V3 {
  return [lerp(REL[0], END[0], s), lerp(REL[1], END[1], s), lerp(REL[2], END[2], s) + .32 * s * (1 - s)];
}
const FLIGHT = 2.2, CYCLE = 4.4;                                    // the pitch's flight (SLOWED) and its repeat
/** where the pitch is at time t (s past the plate keeps it flying a little further, then gone) */
const pitchS = (t: number) => { const x = frac(t / CYCLE) * CYCLE; return x / FLIGHT; };

type WS = { lit?: string; pitch?: boolean | number; calm?: boolean; zone?: number; slice?: number; box?: number; hgt?: number; flash?: number; batter?: number; tap?: number;
  /** sight lines: how many cameras look at the ball, and their strength */ lines?: number; lineOp?: number;
  /** the tracked path: the frames' dots and the fitted curve, up to the ball */ track?: number; err?: number };

const BALL = () => page().ink;
function ballDot(c: Cam, q: V3, op = 1) {
  const p = scr(c, q), r = Math.max(4.5, c.k * .037 * 1.22);
  return `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(r + 2)}" fill="${page().bg}"${K.opAttr(op)}/><circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(r)}" fill="${BALL()}"${K.opAttr(op)}/>`;
}

/** a generic batter: legs, body, head with a helmet, arms up holding the bat (no number, no face) */
function batter(c: Cam, lit: boolean, tap = 0, t = 0, hgt = H) {
  const v = BAT_V, st = lit ? 'lit' : 'normal', g = hgt / H, Z = (q: V3): V3 => [q[0], q[1], q[2] * g];
  let s = '';
  s += K.em(K.cylAxis(Z([-.18, v, 0]), Z([-.12, v, .92]), .085), c, 'structure', st) + K.em(K.cylAxis(Z([.18, v, 0]), Z([.12, v, .92]), .085), c, 'structure', st);
  s += K.em(K.cylAxis(Z([0, v, .9]), Z([0, v, 1.5]), .19), c, 'structure', st);
  s += K.em([K.sphere(Z([0, v, 1.68]), .13, 'face')], c, 'structure', st);
  s += K.em([K.sphere(Z([0, v + .02, 1.73]), .14, 'shade')], c, 'structure', st);           // the helmet
  // arms to the hands at the back shoulder; the bat up and back; a tap lifts one hand to the helmet
  const wag = .32 * Math.sin(t * 2.1) + .12 * Math.sin(t * 3.7), hand: V3 = [.16, v - .02, 1.42];
  const top: V3 = [hand[0] + .34 * Math.cos(wag) - .1 * Math.sin(wag), v - .32 + .12 * Math.sin(wag), hand[2] + .56 * Math.cos(wag * .6)];
  s += K.em(K.cylAxis(Z([.05, v + .12, 1.45]), Z(hand), .05), c, 'structure', st);
  if (tap > .01) s += K.em(K.cylAxis(Z([.04, v + .17, 1.45]), Z([lerp(.06, .08, tap), lerp(v + .22, v + .13, tap), lerp(1.2, 1.74, tap)]), .055), c, 'structure', st);
  s += K.em(K.cylAxis(Z(hand), Z(top), .03), c, 'ground', 'normal');
  return s;
}

/** the strike zone: a box over the plate, its judging slice at the plate's middle (u = 0) */
function zone(c: Cam, ws: WS) {
  const S = (q: V3) => scr(c, q), z = ws.zone ?? 0, sl = ws.slice ?? 0, ZB = .27 * (ws.hgt ?? H), ZT = .535 * (ws.hgt ?? H);
  if (z <= .01) return '';
  let s = '';
  const box = (u: number) => [[u, -PW, ZB], [u, PW, ZB], [u, PW, ZT], [u, -PW, ZT]].map(q => S(q as V3));
  // the box through the plate's depth (faint), then the slice at the middle
  const bx = ws.box ?? 0;
  if (bx > .01) {
    // the space over the whole plate (dashed): its front and back faces and the edges between them
    for (const u of [-PW, PW]) s += pathEl(box(u), accent('signal'), 1.4, { close: true, dash: '6 5', op: z * bx * .8 });
    for (const [v, w] of [[-PW, ZB], [PW, ZB], [PW, ZT], [-PW, ZT]]) s += pathEl([S([-PW, v, w]), S([PW, v, w])], accent('signal'), 1.4, { dash: '6 5', op: z * bx * .8 });
  }
  // dashed drops from the slice's bottom corners to the plate's sides, so it reads as standing over the plate
  for (const v of [-PW, PW]) s += pathEl([S([0, v, ZB]), S([0, v, .006])], accent('signal'), 1.4, { dash: '4 5', op: z * .8 });
  s += pathEl(box(0), accent('signal'), 2.4 + 1.2 * sl, { close: true, fill: live('signal'), fop: (.22 + .1 * sl + .4 * (ws.flash ?? 0)) * z, op: z });
  K.mark('zone', accent('signal'), 1, col('ground', 'mid'));
  return s;
}

function field(c: Cam, t: number, ws: WS) {
  const S = (q: V3) => scr(c, q), PG = page();
  let s = K.em(K.stage(FLD.u0, FLD.v0, FLD.u1, FLD.v1, .6), c, 'ground');
  // the dirt around the plate and the mound, the base lines, the batter's boxes
  const ring = (cu: number, r: number) => K.ringPts([cu, 0, .002], [0, 0, 1], r, 40).map(q => S(q));
  s += pathEl(ring(0, 3.6), col('ground', 'stroke'), 1.2, { close: true, fill: col('ground', 'shade') });
  s += pathEl(ring(RUB + .5, 2.7), col('ground', 'stroke'), 1.2, { close: true, fill: col('ground', 'shade') });
  s += K.em(K.frustum([RUB + .5, 0, 0], [[0, 2.7], [.25, .9]], 'shade', 'shade'), c, 'ground');
  s += pathEl([S([RUB, -.3, .27]), S([RUB, .3, .27])], PG.surface, 4);                          // the rubber
  for (const sv of [-1, 1]) s += pathEl([[-.9, .37], [.9, .37], [.9, 1.6], [-.9, 1.6]].map(p => S([p[0], sv * p[1], .004])), PG.surface, 1.6, { close: true, op: .7 });   // the batter's boxes
  // home plate (white): front edge, the sides back to the middle, the point
  s += pathEl([[-PW, -PW], [-PW, PW], [0, PW], [PW, 0], [0, -PW]].map(p => S([p[0], p[1], .006])), col('structure', 'stroke'), 1.2, { close: true, fill: PG.surface });
  // the cameras on their poles, each lens toward the plate
  CAMS.forEach((q, i) => {
    const lit = ws.lit === 'cams' || (ws.lit === 'ballcams' && i < NBALL);
    s += K.em(K.cylAxis([q[0], q[1], 0], [q[0], q[1], q[2] - .3], .07), c, 'structure');
    s += K.em(K.box(q[0] - .25, q[1] - .25, q[2] - .3, .5, .5, .4, { top: 'face' }), c, 'signal', lit ? 'lit' : 'normal');
  });
  s += zone(c, ws);
  // the batter, drawn after the zone (the box is on the far side) unless hidden
  if ((ws.batter ?? 1) > .01) s += batter(c, ws.lit === 'batter', ws.tap ?? 0, t, ws.hgt ?? H);
  // the pitch
  if (ws.pitch !== undefined && ws.pitch !== false) {
    const sp = typeof ws.pitch === 'number' ? ws.pitch : pitchS(t);
    if (sp <= 1.08) s += ballDot(c, pitchAt(Math.min(sp, 1.08)), sp > 1.0 ? clamp((1.08 - sp) / .08) : 1);
    K.moving('pitch', c, [REL, pitchAt(.25), pitchAt(.5), pitchAt(.75), pitchAt(1.08)]);
  }
  K.mark('ball', BALL(), 1, col('ground', 'mid'));
  return s;
}
/** the cameras' sight lines to the ball, its error cloud, and the tracked path, drawn over the field */
function tracking(c: Cam, t: number, ws: WS) {
  const S = (q: V3) => scr(c, q);
  let s = '';
  const sp = typeof ws.pitch === 'number' ? ws.pitch : pitchS(t), ball = pitchAt(Math.min(sp, 1));
  if ((ws.track ?? 0) > .01) {
    // every frame's measured point (dots), and the smooth path fitted through them
    const n = Math.floor(Math.min(sp, 1) / .07);
    for (let k = 0; k <= n; k++) { const q = S(pitchAt(k * .07)); s += `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="5" fill="${live('signal')}"${K.opAttr(ws.track)}/>`; }
    const pts: number[][] = []; for (let k = 0; k <= 40; k++) pts.push(S(pitchAt(Math.min(sp, 1) * k / 40)));
    s += pathEl(pts, accent('signal'), 3.4, { op: (ws.track ?? 0) * .9 });
    K.mark('track', live('signal'), 1, col('ground', 'mid'));
  }
  const nl = Math.min(CAMS.length, Math.floor(ws.lines ?? 0));
  if (nl > 0 && sp <= 1.05) {
    for (let i = 0; i < nl; i++) {
      const q = CAMS[i], lens: V3 = [q[0], q[1], q[2] - .1];
      s += pathEl([S(lens), S(ball)], live('signal'), 3.2, { op: (ws.lineOp ?? 1) * (.8 + .2 * Math.sin(t * 6 + i)) });
    }
    if ((ws.err ?? 0) > .01) {
      const p = S(ball), r = Math.max(9, 70 / Math.sqrt(nl));
      s += `<ellipse cx="${f1(p[0])}" cy="${f1(p[1])}" rx="${f1(r)}" ry="${f1(r * .7)}" fill="none" stroke="${accent('signal')}" stroke-width="2" stroke-dasharray="5 4"${K.opAttr(ws.err)}/>`;
    }
    K.mark('sight', live('signal'), 1, col('ground', 'mid'));
  }
  return s;
}

function draw(v: View, t: number) {
  const c = v.cam, ws: WS = v.ws || {};
  K.setLOD(c.k);
  return field(c, t, ws) + tracking(c, t, ws);
}

/* ================= the magnifier (screen space): one camera's flat picture, or the zone seen from behind the plate ================= */
/** where the ball's dot is in one camera's picture (k = 0..1 across its flight) */
const sensorAt = (C0: number[], R: number, k: number) => [lerp(C0[0] - .75 * R + 20, C0[0] + .75 * R - 30, k), lerp(C0[1] - .2 * R, C0[1] + .25 * R, k) - R * .18 * Math.sin(Math.PI * k)];
function bubbleIn(C0: number[], R: number, t: number, lt: number, mode: string) {
  const PG = page(), ink = PG.ink;
  let s = `<circle cx="${f1(C0[0])}" cy="${f1(C0[1])}" r="${f1(R + 2)}" fill="${PG.surface}"/>`;
  const X = (k: number) => C0[0] + k * R, Y = (k: number) => C0[1] + k * R;
  if (mode === 'sensor') {
    // the camera's frame: a grid of pixels, the ball a dot crossing it, its last frames trailing
    const x0 = X(-.75), x1 = X(.75), y0 = Y(-.5), y1 = Y(.5);
    s += pathEl([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], col('signal', 'stroke'), 2, { close: true, fill: col('signal', 'face') });
    for (let i = 1; i < 12; i++) s += pathEl([[lerp(x0, x1, i / 12), y0], [lerp(x0, x1, i / 12), y1]], col('signal', 'stroke'), .8, { op: .35 });
    for (let j = 1; j < 8; j++) s += pathEl([[x0, lerp(y0, y1, j / 8)], [x1, lerp(y0, y1, j / 8)]], col('signal', 'stroke'), .8, { op: .35 });
    const sp = frac(t / CYCLE) * CYCLE / FLIGHT, at = (k: number) => sensorAt(C0, R, k);
    if (sp > 1) for (let k = 0; k <= 7; k++) { const p = at(k / 7); s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(R * .03)}" fill="${ink}" opacity="${(.35 + .5 * k / 7).toFixed(2)}"/>`; }
    if (sp <= 1) {
      for (let k = 0; k < 6; k++) { const kk = sp - k * .07; if (kk < 0) continue; const p = at(kk); s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(R * .03)}" fill="${ink}" opacity="${(.8 - k * .13).toFixed(2)}"/>`; }
      const p = at(sp);
      s += pathEl([[p[0] - 18, p[1]], [p[0] + 18, p[1]]], accent('signal'), 2) + pathEl([[p[0], p[1] - 18], [p[0], p[1] + 18]], accent('signal'), 2);
    }
    K.mark('ball-dot', ink, 1, col('signal', 'face'));
  } else if (mode === 'call') {
    // the zone from behind the plate: the box, the plate's edge under it, the ball arriving at the corner and touching
    const zw = R * .78, zh = zw * (ZT - ZB) / (2 * PW), zx = C0[0], zy = Y(-.1), br = zw * .037 / (2 * PW);
    const k = clamp(frac(t / 3.6) / .35), e = inOut(k);
    const flash = k >= 1 ? .5 + .5 * Math.sin((frac(t / 3.6) - .35) * 3.6 * 7) : 0;
    s += pathEl([[zx - zw / 2, zy - zh / 2], [zx + zw / 2, zy - zh / 2], [zx + zw / 2, zy + zh / 2], [zx - zw / 2, zy + zh / 2]], accent('signal'), 3, { close: true, fill: live('signal'), fop: .14 + .42 * flash });
    s += pathEl([[zx - zw / 2, Y(.72)], [zx + zw / 2, Y(.72)]], ink, 4);
    // the ball's last position: its centre just outside the lower outside corner, its edge touching
    const tx = zx + zw / 2 + br * .55, ty = zy + zh / 2 + br * .4;
    const bx = lerp(X(-.1), tx, e), by = lerp(Y(-.55), ty, e), rr = lerp(br * .4, br, e);
    for (let j = 1; j <= 5; j++) { const ej = inOut(clamp(k - j * .05)), jx = lerp(X(-.1), tx, ej), jy = lerp(Y(-.55), ty, ej); if (k < 1) s += `<circle cx="${f1(jx)}" cy="${f1(jy)}" r="${f1(lerp(br * .4, br, ej))}" fill="${ink}" opacity="${(.5 - j * .08).toFixed(2)}"/>`; }
    s += `<circle cx="${f1(bx)}" cy="${f1(by)}" r="${f1(rr)}" fill="${ink}"/>`;
    if (k >= 1) s += `<circle cx="${f1(tx)}" cy="${f1(ty)}" r="${f1(br + 6 + 3 * Math.sin(t * 5))}" fill="none" stroke="${live('signal')}" stroke-width="2.4"/>`;
    K.mark('ball-call', ink, 1, PG.surface);
  }
  return s;
}
const BUB = () => A({ c: [1330, 385], r: 220 }, { c: [560, 985], r: 185 });
const magTag = (b: Clock, id: string, t: number) => { if (!has(b, id)) return ''; const B = BUB(); const p = A([B.c[0] - B.r - 10, B.c[1] + B.r * .55], [K.FR.safe.x0 + 4, B.c[1] - B.r * .75]); return K.tagItem(b, id, t, p[0], p[1], A('end', 'start') as any); };
function magnifier(b: Clock, t: number, c: Cam, src: V3, t0: number, leaving: number, mode: string, id: string) {
  const B = BUB(), bb: K.Bubble = { src: scr(c, src), r1: A(26, 22), c: B.c, r2: B.r, acc: accent('signal'), chipId: id, cone: 'apart', inner: () => bubbleIn(B.c, B.r, t, t - b.settleEnd, mode) };
  const inBeat = t >= b.a && t <= b.b;
  return (inBeat ? K.bubbleCone(bb, t - t0, leaving) : '') + K.bubble(bb, t - t0, leaving);
}
function bubLabel(b: Clock, id: string, t: number, from: number[], o: { dy?: number; v?: number[] } = {}) {
  if (!has(b, id)) return '';
  const B = BUB(), to = A([B.c[0] + B.r + 40, from[1] + (o.dy ?? 0)], o.v || [790, B.c[1] + B.r * .6]);
  return K.label(b, id, t, from, to, 'start');
}
const capBub = (): K.CapPlaceLike => { const B = BUB(); return A(capH([B.c[0], B.c[1] + B.r], 'down', { y: B.c[1] + B.r + 60 }), capV([B.c[0], B.c[1] - B.r], 'top')); };
const BP = (kx: number, ky: number) => { const B = BUB(); return [B.c[0] + kx * B.r, B.c[1] + ky * B.r]; };

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const C = {
  /** the field from the mound to the plate, the cameras around */
  wide: () => A(cam(32, [-8, 0, 2], 760, 560), cam(26, [-8, 0, 2], 520, 1180)),
  /** the pitch's path, closer */
  path: () => A(cam(52, [-8, 0, 1.2], 640, 560), cam(40, [-7, 0, 1.2], 560, 1180)),
  /** the plate, the batter and the zone */
  plate: () => A(cam(210, [0, -.45, .95], 640, 600), cam(190, [0, -.45, .95], 520, 1120)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
const P = (c: Cam, q: V3) => scr(c, q) as [number, number];

/* the tag: ONE, carried from the first beat to the end */
const NTS = { id: 'nts', text: 'SCHEMATIC · SLOWED', phase: 'reveal' as const, at: .3, until: 'keep' as const };
const ntsTag = (b: Clock, t: number) => { if (!has(b, 'nts')) return ''; const p = A([K.FR.safe.x0 + 4, 930], [K.FR.safe.x0 + 4, 1468]); return K.tagItem(b, 'nts', t, p[0], p[1], 'start'); };

/* ================= the beat library (captions are filled from the sources in script.md) ================= */
const wideCap = (c: Cam) => A(capH(P(c, [PW, 0, 0]), 'right', { x: 1180 }), capV(P(c, [RUB + .5, 0, .25]), 'top'));
const plateCap = (c: Cam) => A(capH(P(c, [0, PW, ZB]), 'right', { x: 1180 }), capV(P(c, [0, -PW, ZT]), 'top'));
const pathCap = (c: Cam) => A(capH(P(c, [0, 0, 0]), 'right', { x: 1180 }), capV(P(c, [RUB + .5, 0, .25]), 'top'));
const TAP = 1.25;                                                    // the tap's start after the label (s)
const beats: Record<string, BeatDef> = {
  /* 01 the hook: the pitch, the cameras, the plate */
  hook: {
    acc: 'signal',
    text: 'The World Series that just ended was the first with a robot umpire: when a player challenged the umpire’s call, cameras settled it.',
    short: 'The World Series that just ended was the first with a robot umpire: when a player challenged the umpire’s call, cameras settled it.',
    shot: C.wide,
    items: [NTS, { id: 'cm', text: 'TRACKING CAMERAS', at: 1.2 }, { id: 'hp', text: 'HOME PLATE', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      let over = ntsTag(b, t);
      const cq = A(CAMS[0], CAMS[4]), cp = P(c, cq);
      over += K.label(b, 'cm', t, cp, A([cp[0] + 120, cp[1] - 60], [cp[0] - 20, cp[1] + 70]), A('start', 'end') as any);
      const hp = P(c, [0, 0, 0]);
      over += K.label(b, 'hp', t, hp, A([hp[0] - 110, hp[1] - 140], [hp[0] + 60, hp[1] + 120]), A('end', 'start') as any);
      return { level: 'L1', cam: c, ws: { pitch: true }, over, cap: wideCap(c) };
    },
  },
  /* 02 the flight: under half a second from the hand to the plate */
  flight: {
    acc: 'power',
    text: 'A 95 mph fastball reaches the plate, 18.4 metres from the mound, in about four tenths of a second.',
    short: 'A 95 mph fastball reaches the plate, 18.4 metres from the mound, in about four tenths of a second.',
    shot: C.path,
    items: [NTS, { id: 'ds', text: '18.4 m', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + K.dimItem(b, 'ds', t, [RUB, -2.4, 0], [PW, -2.4, 0], [0, -1, 0], c, { ly: -34 });
      return { level: 'L1', cam: c, ws: { pitch: true }, over, cap: pathCap(c) };
    },
  },
  /* 03 the cameras: a ring of high-speed cameras, all on the ball */
  cams: {
    acc: 'signal',
    text: 'Twelve cameras ring the field and track every pitch. Five of them are dedicated to the ball, filming it at least 100 times a second.',
    short: 'Twelve cameras ring the field. Five are dedicated to the ball, filming it at least 100 times a second.',
    shot: C.wide,
    items: [NTS, { id: 'cs', text: 'BALL CAMERAS', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      let over = ntsTag(b, t);
      const cq = A(CAMS[0], CAMS[4]), cp = P(c, cq);
      over += K.label(b, 'cs', t, cp, A([cp[0] + 120, cp[1] - 60], [cp[0] - 20, cp[1] + 70]), A('start', 'end') as any);
      return { level: 'L1', cam: c, ws: { pitch: true, lit: b.capUp(t) ? 'ballcams' : '', lines: NBALL * b.live(t), lineOp: .7 }, over, cap: wideCap(c) };
    },
  },
  /* 04 one camera's picture: a flat dot, a direction without a distance */
  sensor: {
    acc: 'signal',
    text: 'Each camera records only a flat picture: the ball is a dot that shows which way it lies, but not exactly how far away.',
    short: 'Each camera records only a flat picture: the ball is a dot that shows which way it lies, not how far.',
    shot: C.wide, reveal: .7, push: 0,
    items: [NTS, { id: 'mg', text: 'ONE CAMERA’S VIEW', phase: 'reveal', at: .5, until: 'read' }, { id: 'dt', text: 'THE BALL', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), leave = b.unreveal(t, .8);
      let over = ntsTag(b, t) + magnifier(b, t, c, CAMS[0], b.revealStart, leave, 'sensor', 'mg') + magTag(b, 'mg', t);
      { const B = BUB(); over += bubLabel(b, 'dt', t, sensorAt(B.c, B.r, Math.min(1, frac(t / CYCLE) * CYCLE / FLIGHT)), { dy: 60, v: [790, B.c[1] + B.r * .62] }); }
      return { level: 'L1', cam: c, ws: { pitch: true, lines: NBALL, lineOp: .6 }, over, cap: capBub() };
    },
  },
  /* 05 triangulation: two sight lines cross at one point */
  triangulate: {
    acc: 'signal',
    text: 'But two cameras’ sight lines cross at just one point: that is where the ball is, in three dimensions.',
    short: 'Two cameras’ sight lines cross at just one point: that is where the ball is, in three dimensions.',
    shot: C.path,
    items: [NTS, { id: 'sl', text: 'SIGHT LINES', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), lt = t - b.settleEnd, n = 2 + Math.max(0, Math.floor((lt - 4) / 1.4));
      let over = ntsTag(b, t);
      const q = CAMS[0], mid = P(c, [lerp(q[0], pitchAt(.55)[0], .5), lerp(q[1], pitchAt(.55)[1], .5), lerp(q[2], pitchAt(.55)[2], .5)]);
      over += K.label(b, 'sl', t, mid, A([mid[0] - 150, mid[1] - 70], [mid[0] + 40, mid[1] + 130]), A('end', 'start') as any);
      return { level: 'L1', cam: c, ws: { pitch: .55, lines: Math.max(0, Math.min(NBALL, n)) * clamp(b.live(t) * 3), err: clamp((lt - 2) / 1.5) }, over, cap: pathCap(c) };
    },
  },
  /* 06 the track: frame after frame, a smooth path */
  track: {
    acc: 'signal',
    text: 'Frame after frame, those points trace the pitch, pinning its path down to a fraction of an inch.',
    short: 'Frame after frame, the points trace the pitch, pinning its path down to a fraction of an inch.',
    shot: C.path,
    items: [NTS, { id: 'tp', text: 'TRACKED PATH', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      let over = ntsTag(b, t);
      const tp = P(c, pitchAt(.3));
      over += K.label(b, 'tp', t, tp, A([tp[0] - 60, tp[1] - 150], [tp[0] + 160, tp[1] + 120]), A('end', 'start') as any);
      return { level: 'L1', cam: c, ws: { pitch: true, track: b.live(t) }, over, cap: pathCap(c) };
    },
  },
  /* 07 the zone: built from the batter's height */
  zone: {
    acc: 'signal',
    text: 'The zone is set for each batter: from 27 percent of their height up to 53.5 percent, and 17 inches wide, like the plate.',
    short: 'The zone is set for each batter: from 27 to 53.5 percent of their height, and 17 inches wide, like the plate.',
    shot: C.plate,
    items: [NTS, { id: 'zt', text: '53.5 % OF HEIGHT', at: 1.2 }, { id: 'zb', text: '27 % OF HEIGHT', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      let over = ntsTag(b, t);
      const tp = P(c, [0, PW, ZT]), bp = P(c, [0, PW, ZB]);
      if (has(b, 'zt')) over += K.hair(tp, [tp[0] + 120, tp[1] - 40], b.op('zt', t), 'zt') + K.qtyItem(b, 'zt', t, tp[0] + 126, tp[1] - 30, 'start');
      if (has(b, 'zb')) over += K.hair(bp, [bp[0] + 120, bp[1] + 40], b.op('zb', t), 'zb') + K.qtyItem(b, 'zb', t, bp[0] + 126, bp[1] + 50, 'start');
      return { level: 'L1', cam: c, ws: { zone: b.live(t), lit: b.capUp(t) ? 'batter' : '' }, over, cap: plateCap(c) };
    },
  },
  /* 08 the slice: one plane across the middle of the plate */
  slice: {
    acc: 'signal',
    text: 'It is a flat rectangle, judged as the ball passes the middle of the plate, not its front edge.',
    short: 'It is a flat rectangle, judged as the ball passes the middle of the plate, not its front.',
    shot: C.plate,
    items: [NTS, { id: 'md', text: 'MIDDLE OF THE PLATE', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      let over = ntsTag(b, t);
      const mp = P(c, [0, PW * .5, .006]);
      over += K.label(b, 'md', t, mp, A([mp[0] + 110, mp[1] + 120], [mp[0] + 100, mp[1] + 75]), 'start');
      return { level: 'L1', cam: c, ws: { zone: 1, box: clamp(b.live(t) * 2), slice: .5 + .5 * Math.sin(t * 2.2) }, over, cap: plateCap(c) };
    },
  },
  /* 09 the call: any part of the ball touching the zone is a strike */
  call: {
    acc: 'signal',
    text: 'If any part of the ball touches any part of that rectangle, the pitch is a strike.',
    short: 'If any part of the ball touches any part of that rectangle, the pitch is a strike.',
    shot: C.plate, reveal: .7, push: 0,
    items: [NTS, { id: 'mz', text: 'BEHIND THE PLATE', phase: 'reveal', at: .5, until: 'read' }, { id: 'sk', text: 'STRIKE', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), leave = b.unreveal(t, .8);
      let over = ntsTag(b, t) + magnifier(b, t, c, [0, 0, (ZB + ZT) / 2], b.revealStart, leave, 'call', 'mz') + magTag(b, 'mz', t);
      over += bubLabel(b, 'sk', t, BP(.43, .38), { dy: 70, v: [790, BUB().c[1] + BUB().r * .62] });
      return { level: 'L1', cam: c, ws: { zone: 1, slice: 1, calm: true }, over, cap: capBub() };
    },
  },
  /* 10 the challenge: a tap on the head */
  challenge: {
    acc: 'power',
    text: 'Only the batter, pitcher or catcher can challenge, by tapping their cap or helmet right after the call. Each team starts with two.',
    short: 'Only the batter, pitcher or catcher can challenge, by tapping their cap or helmet right after the call.',
    shot: C.plate,
    items: [NTS, { id: 'ch', text: 'CHALLENGE', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), t0 = b.at('ch') + TAP, k = clamp((t - t0) / .5);
      if (t >= t0 - .1 && t <= t0 + .7) K.action('tap', c, [[-.3, BAT_V - .3, 1.1], [.3, BAT_V + .3, 1.95]]);
      let over = ntsTag(b, t);
      const hp = P(c, [0, BAT_V, 1.85]);
      over += K.label(b, 'ch', t, hp, A([hp[0] - 140, hp[1] - 80], [hp[0] + 60, hp[1] - 130]), A('end', 'start') as any);
      return { level: 'L1', cam: c, ws: { zone: 1, slice: 1, tap: k }, over, cap: plateCap(c) };
    },
  },
  /* 11 the verdict: the tracked pitch on the big screen */
  verdict: {
    acc: 'signal',
    text: 'In about 15 seconds, a graphic of the tracked pitch against the zone goes up on the scoreboard, and the call stands or is overturned.',
    short: 'In about 15 seconds, the tracked pitch goes up on the scoreboard, and the call stands or is overturned.',
    shot: C.plate, reveal: .7, push: 0,
    items: [NTS, { id: 'mv', text: 'THE GRAPHIC', phase: 'reveal', at: .5, until: 'read' }],
    view: (b, t) => {
      const c = b.cam(t), leave = b.unreveal(t, .8);
      const over = ntsTag(b, t) + magnifier(b, t, c, [0, 0, (ZB + ZT) / 2], b.revealStart, leave, 'call', 'mv') + magTag(b, 'mv', t);
      return { level: 'L1', cam: c, ws: { zone: 1, slice: 1, calm: true }, over, cap: capBub() };
    },
  },
  /* the recap (long cut) */
  'r-see': {
    acc: 'signal', text: 'Each camera sees a flat dot; crossing their sight lines fixes the ball in three dimensions.',
    shot: C.path, push: 0, items: [NTS],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: { pitch: true, lines: NBALL, err: 1 }, over: ntsTag(b, t), cap: pathCap(c) }; },
  },
  'r-zone': {
    acc: 'signal', text: 'The zone is the batter’s own: a rectangle set from their height, in the middle of the plate.',
    shot: C.plate, push: 0, items: [NTS],
    view: (b, t) => { const c = b.cam(t), hgt = H + .22 * Math.sin((t - b.settleEnd) * 1.5); K.moving('batter', c, [[-.3, BAT_V - .4, 0], [.6, BAT_V + .4, 0], [-.3, BAT_V - .4, 2.2], [.6, BAT_V + .4, 2.2], [0, -PW, .45], [0, PW, 1.1]]); return { level: 'L1', cam: c, ws: { zone: 1, slice: .5 + .5 * Math.sin(t * 2.2), hgt, flash: .5 + .5 * Math.sin((t - b.settleEnd) * 3), lit: b.capUp(t) ? 'batter' : '' }, over: ntsTag(b, t), cap: plateCap(c) }; },
  },
  'r-call': {
    acc: 'signal', text: 'And a pitch that so much as touches it is a strike; a challenge settles it in seconds.',
    shot: C.wide, push: 0, items: [NTS],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: { pitch: true, track: 1, lines: NBALL, lineOp: .6 }, over: ntsTag(b, t), cap: wideCap(c) }; },
  },
  hold: {
    acc: 'signal', text: '', shot: C.wide, items: [NTS],
    view: (b, t) => ({ level: 'L1', cam: b.cam(t), ws: { pitch: true }, over: ntsTag(b, t) }),
  },
};

const world: K.World = { slug: 'robot-umpire', title: 'How a robot umpire calls a *strike*', beats, draw, setup: (_T: Timeline) => {} };
export default world;
