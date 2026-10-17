/* How spacecraft reach Mars: ONE world, opened in place, and its beat library.
 * Level L1: the inner Solar System seen from above the plane of Earth's orbit (1 world unit = 0.01 AU, so Earth's
 * orbit has radius 100 and Mars's 152.4). Distances and the timing are to scale; the Sun, the planets and the spacecraft
 * are drawn far larger than they are (the PLANETS NOT TO SCALE tag stays up whenever they are on screen). Time runs
 * as a TIME-LAPSE keyed to the beats in setup(). Two bubbles open the scale: the departure burn at Earth and the
 * braking burn at Mars. Every number is in script.md with its source. */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A, seg, clamp, inOut, f1, col, live, accent, page, SW } = K;
const pathEl = K.path;
const D2R = Math.PI / 180;

/* ================= the orbits (NASA fact sheets; Hohmann transfer as in JPL's Basics of Space Flight) ================= */
const RE = 100, RM = 152.4;                       // AU x 100: Mars's semimajor axis is 1.524 AU
const PE = 365.256, PM = 686.98;                  // sidereal periods, days
const AT = (RE + RM) / 2, ECC = (RM - RE) / (RM + RE);
const PT = PE * Math.pow(AT / RE, 1.5);           // the transfer ellipse's full period, days (about 518)
export const HALF = PT / 2;                       // the trip: half the ellipse, about 259 days
export const LEAD = 180 - 360 * HALF / PM;        // Mars's lead at launch, degrees (about 44)
const SYN = 1 / (1 / PE - 1 / PM);                // the synodic period, days (about 780)
const A0 = 135, SGN = -1;                         // launch longitude on screen-left; the planets go anticlockwise seen from the north
const pos = (r: number, deg: number): V3 => [r * Math.cos(deg * D2R), r * Math.sin(deg * D2R), 0];
const earthAng = (d: number) => A0 + SGN * 360 * d / PE;
const marsAng = (d: number) => A0 + SGN * (LEAD + 360 * d / PM);
const earthAt = (d: number) => pos(RE, earthAng(d));
const marsAt = (d: number) => pos(RM, marsAng(d));
/** the spacecraft on the transfer ellipse, d days after the burn (Kepler's equation) */
function nuOf(d: number) {
  const M = 2 * Math.PI * clamp(d / PT, 0, .5);
  let E = M; for (let i = 0; i < 12; i++) E -= (E - ECC * Math.sin(E) - M) / (1 - ECC * Math.cos(E));
  return 2 * Math.atan(Math.sqrt((1 + ECC) / (1 - ECC)) * Math.tan(E / 2));
}
const rNu = (nu: number) => AT * (1 - ECC * ECC) / (1 + ECC * Math.cos(nu));
const xferAt = (nu: number) => pos(rNu(nu), A0 + SGN * nu / D2R);
function craftAt(d: number): V3 {
  if (d <= 0) return earthAt(d);
  if (d >= HALF) return marsAt(d);
  return xferAt(nuOf(d));
}
const LP = pos(RE, A0), RP = pos(RM, A0 + SGN * 180);      // the launch point and the arrival point (fixed)
/** in-plane unit vectors at longitude deg: forward (direction of travel) and outward */
const fwdAt = (deg: number): V3 => { const a = deg * D2R; return [-SGN * Math.sin(a), SGN * Math.cos(a), 0]; };
const outAt = (deg: number): V3 => { const a = deg * D2R; return [Math.cos(a), Math.sin(a), 0]; };

/* ================= time: days from the burn, keyed to the cut's beats ================= */
let dOf = (t: number) => t * .6 - 400;
function setup(T: Timeline) {
  const f = (id: string) => T.beats.find(b => b.id === id);
  const burn = f('burn'), capture = f('capture'), coast = f('coast'), arrive = f('arrive'), lead = f('lead'), win = f('window'), planets = f('planets');
  const SLOW = .25;                                                     // days per second while a picture is read
  const T0 = burn ? burn.settleEnd + .3 : (coast ? coast.a : 30);       // the burn: day 0
  type Key = { t: number; d: number; ease?: boolean };
  const keys: Key[] = [{ t: T0, d: 0 }];
  // the trip: about 259 days, swept while the coast beat is held (its action), then Mars catches up in the arrival beat
  const C0 = coast ? coast.at('d259') + 1.4 : T0 + 20, C1 = coast ? coast.readEnd - .4 : T0 + 40;
  const near = 177;                                                    // Mars is furthest behind (about 3°) here
  keys.push({ t: C0, d: (C0 - T0) * SLOW }, { t: C1, d: near, ease: true });
  if (arrive) { const a0 = arrive.at('vm') + 1.4, a1 = arrive.readEnd - .6; keys.push({ t: a0, d: near + (a0 - C1) * SLOW }, { t: a1, d: HALF, ease: true }); }
  // the launch window: time runs through one whole synodic period, so the line-up comes round again before the burn
  if (win) {
    const w1 = win.readEnd - .8, w0 = win.at('syn') + 1.4, dW1 = (w1 - T0) * SLOW;
    keys.push({ t: w1, d: dW1 }, { t: w0, d: dW1 - SYN, ease: true } as Key);
    // while the 44° is read, time barely moves: the angle on screen is the launch angle
    if (lead) keys.push({ t: lead.a, d: dW1 - SYN - .12 * (w0 - lead.a) });
  }
  keys.sort((a, b) => a.t - b.t);
  // before the first key: a slow drift, faster while the planets beat shows the two years
  const fast = planets ? (t: number) => K.smooth(seg(t, planets.settleEnd, planets.settleEnd + 1)) * (1 - K.smooth(seg(t, planets.readEnd - 1, planets.readEnd))) : () => 0;
  // the rest drift keeps something moving in every beat; while the 44° angle is read it slows right down
  const calm = lead ? (t: number) => K.smooth(seg(t, lead.a, lead.settleEnd)) * (1 - K.smooth(seg(t, lead.readEnd, lead.b))) : () => 0;
  // under the title card the planets wheel round faster (the world is faint there), easing down as the first beat starts
  const a1 = T.beats.length ? T.beats[0].a : 6, intro = (t: number) => 1 - K.smooth(seg(t, a1 - 2, a1));
  const rate = (t: number) => 2 - 1.75 * calm(t) + 10 * fast(t) + 14 * intro(t);
  const I = K.integrator(rate, T.DURATION + 2), k0 = keys[0];
  const kL = keys[keys.length - 1];
  dOf = (t: number) => {
    if (t <= k0.t) return k0.d - (I(k0.t) - I(t));
    for (let i = 1; i < keys.length; i++) if (t < keys[i].t) {
      const a = keys[i - 1], b = keys[i], s = seg(t, a.t, b.t);
      return a.d + (b.d - a.d) * (b.ease ? inOut(s) : s);
    }
    // slow while the capture is read (the bubble's cone follows Mars), then quicker through the recap and the hold
    const cE = Math.max(kL.t, capture ? capture.b : kL.t);
    return kL.d + .3 * (Math.min(t, cE) - kL.t) + 4 * Math.max(0, t - cE);
  };
}

/* ================= drawing ================= */
type WS = {
  lit?: 'earth' | 'mars' | 'sun' | 'craft';
  xfer?: number; xferLive?: boolean;    // the transfer path from the launch point, drawn 0..1 of the half ellipse
  oval?: number;                        // the whole transfer ellipse, faint
  dAt?: number;                         // draw the planets at this day instead of the cut's clock (the recap's launch line-up)
  lines?: number;                       // the Sun-Earth and Sun-Mars lines and the angle between them
  craft?: number;                       // the spacecraft's marker
  ends?: number;                        // the near-Sun and far-Sun points of the oval
  orbitLive?: number;                   // Earth's orbit drawn live (its motion)
  marsLive?: number;
};
const sphereSVG = (c: Cam, ctr: V3, r: number, role: string, lit = false, o: { cap?: boolean; dash?: boolean } = {}) => {
  const p = scr(c, ctr), R = 1.2247 * r * (o.cap ? Math.min(c.k, 2.7) : c.k), id = K.uid('gl'), hc = [p[0] - R * .38, p[1] - R * .42];
  return `<defs><radialGradient id="${id}" cx="${f1(hc[0])}" cy="${f1(hc[1])}" r="${f1(R * .62)}" gradientUnits="userSpaceOnUse">` +
    `<stop offset="0" stop-color="${col(role, 'glint')}" stop-opacity=".42"/><stop offset="1" stop-color="${col(role, 'glint')}" stop-opacity="0"/></radialGradient></defs>` +
    `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(R)}" fill="${col(role, 'body')}"/>` +
    `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(R)}" fill="url(#${id})" stroke="${lit ? accent(role) : col(role, 'stroke')}" stroke-width="${f1((lit ? 2.6 : 1.7) * SW)}"${o.dash ? ' stroke-dasharray="5 3"' : ''}/>`;
};
const R_SUN = 9, R_E = 4.4, R_M = 3.6;
const ringS = (c: Cam, r: number, n = 160) => K.ringPts([0, 0, 0], [0, 0, 1], r, n).map(q => scr(c, q));
export const xferPts = (c: Cam, k = 1, from = 0) => { const out: number[][] = []; const n = 90; for (let i = 0; i <= n; i++) { const nu = Math.PI * (from + (k - from) * i / n); out.push(scr(c, xferAt(nu))); } return out; };
function craftSVG(p: number[], op: number) {
  if (op <= .003) return '';
  const cS = live('signal'), r = 7.5;
  K.mark('spacecraft', cS, op);
  return `<path d="M${f1(p[0])} ${f1(p[1] - r)}L${f1(p[0] + r)} ${f1(p[1])}L${f1(p[0])} ${f1(p[1] + r)}L${f1(p[0] - r)} ${f1(p[1])}Z" fill="${cS}" stroke="${page().bg}" stroke-width="2"${op < .999 ? ` opacity="${op.toFixed(3)}"` : ''}/>`;
}
function draw(v: View, t: number) {
  const c = v.cam, ws: WS = v.ws || {}, d = ws.dAt ?? dOf(t), PG = page();
  K.setLOD(c.k);
  let s = '';
  // the plane of the orbits: a faint disc
  s += `<path d="${K.pth(ringS(c, RM + 22), true)}" fill="${PG.surface}" stroke="${PG.track}" stroke-width="1.4"/>`;
  // the orbits (to scale)
  s += pathEl(ringS(c, RE).concat([ringS(c, RE)[0]]), col('water', 'stroke'), 1.6 * SW, { op: .75 });
  s += pathEl(ringS(c, RM).concat([ringS(c, RM)[0]]), col('ground', 'stroke'), 1.6 * SW, { op: .75, dash: K.DASH });
  if ((ws.oval ?? 0) > 0) s += pathEl(xferPts(c, 2), col('signal', 'shade'), 1.4 * SW, { dash: K.DASH, op: ws.oval });
  if ((ws.xfer ?? 0) > 0) {
    const pts = xferPts(c, ws.xfer!);
    // live: the dashes run along the path, away from Earth (the direction of travel)
    s += pathEl(pts, ws.xferLive ? live('signal') : col('signal', 'stroke'), 2.4 * SW, { dash: '10 7', off: ws.xferLive ? -t * 24 : 0 });
    if (ws.xferLive) K.mark('transfer-path', live('signal'), 1, PG.surface);
  }
  if ((ws.ends ?? 0) > 0) {
    [LP, RP].forEach(q => { const p = scr(c, q); s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="6" fill="${PG.surface}" stroke="${live('signal')}" stroke-width="3" opacity="${ws.ends!.toFixed(3)}"/>`; });
    if (ws.ends! > .9) K.mark('oval-ends', live('signal'), 1, PG.surface);
  }
  // the angle Earth-Sun-Mars
  const E = earthAt(d), M = marsAt(d), Cr = craftAt(d);
  if ((ws.lines ?? 0) > 0) {
    const o = ws.lines!, sc = scr(c, [0, 0, 0]), lc = live('structure');
    s += pathEl([sc, scr(c, E)], lc, 2 * SW, { op: o }) + pathEl([sc, scr(c, M)], lc, 2 * SW, { op: o });
    const ae = earthAng(d), am = marsAng(d); let da = am - ae; da = ((da + 540) % 360) - 180;
    const arc: number[][] = []; for (let i = 0; i <= 40; i++) arc.push(scr(c, pos(45, ae + da * i / 40)));
    s += pathEl(arc, lc, 2.6 * SW, { op: o });
    if (o > .9) K.mark('angle', lc, 1, PG.surface);
  }
  // the bodies, back to front
  const bodies: { q: V3; fn: () => string }[] = [
    { q: [0, 0, 0], fn: () => sphereSVG(c, [0, 0, 0], R_SUN, 'power', ws.lit === 'sun') },
    { q: E, fn: () => sphereSVG(c, E, R_E, 'water', ws.lit === 'earth', { cap: true }) },
    { q: M, fn: () => sphereSVG(c, M, R_M, 'ground', ws.lit === 'mars', { cap: true, dash: true }) },
  ];
  bodies.sort((a, b) => K.depth(a.q) - K.depth(b.q)).forEach(bd => { s += bd.fn(); });
  if ((ws.craft ?? 0) > 0 && d > 0) {
    const p = scr(c, Cr);
    s += craftSVG(p, ws.craft!);
  }
  K.moving('earth', c, K.ringPts(E, [0, 0, 1], R_E * 1.6, 10));
  K.moving('mars', c, K.ringPts(M, [0, 0, 1], R_M * 1.6, 10));
  if (d > 0 && d < HALF) K.moving('spacecraft', c, K.ringPts(Cr, [0, 0, 1], 5, 10));
  return s;
}

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const O: V3 = [0, 0, 0];
const CAMS = {
  wide: () => A(cam(2.45, O, 600, 590), cam(2.1, O, 500, 1210)),
  launch: () => A(cam(3.6, [-30, 30, 0], 700, 600), cam(3.0, [-30, 30, 0], 480, 1010)),
  arrive: () => A(cam(4.6, pos(150, A0 + SGN * 160), 620, 600), cam(3.7, pos(150, A0 + SGN * 160), 500, 1000)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
/** captions point at things that stay still: the Sun's rim, the launch point, the arrival point */
const sunRim = (c: Cam): [number, number] => { const p = scr(c, O); return [p[0] + 1.2247 * R_SUN * c.k * .72, p[1] - 1.2247 * R_SUN * c.k * .72]; };
const ptOf = (c: Cam, q: V3): [number, number] => scr(c, q) as [number, number];
const nts = { id: 'nts', text: 'PLANETS NOT TO SCALE · TIME-LAPSE', phase: 'reveal' as const, at: .2, until: 'keep' as const };
const ntsTag = (b: Clock, t: number) => { const p = A([1824, 940], [K.FR.safe.x0 + 4, 1470]); return K.tagItem(b, 'nts', t, p[0], p[1], A('end', 'start') as any); };
const has = (b: Clock, id: string) => { try { return b.at(id) < 1e8; } catch { return false; } };

/* ================= the beat library ================= */
const beats: Record<string, BeatDef> = {
  /* 01 the idea: aim where Mars will be */
  site: {
    acc: 'signal', text: 'To reach Mars, a spacecraft does not aim at Mars. It aims at where Mars will be, months later.',
    short: 'To reach Mars, you don\'t aim at Mars. You aim at where Mars will be, months later.',
    shot: CAMS.wide,
    items: [nts, { id: 'earth', text: 'EARTH', at: 1.2 }, { id: 'mars', text: 'MARS', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t), d = dOf(t), E = scr(c, earthAt(d)), M = scr(c, marsAt(d));
      const ws: WS = {};
      let over = ntsTag(b, t);
      // each plate sits outward from the Sun, so no leader crosses the Sun's column (the caption's leader runs there)
      const S0 = scr(c, O), side = (P: number[], dx: number, dy: number) => { const sx = P[0] < S0[0] ? -1 : 1, sy = P[1] < S0[1] ? -1 : 1; return [P[0] + sx * dx, P[1] + sy * dy]; };
      // 16:9: every plate to the left of its planet (the caption is on the right)
      const lab = (id: string, P: number[], dx: number, dy: number) => K.FR.vertical
        ? K.label(b, id, t, P, side(P, dx, dy), P[0] < S0[0] ? 'end' : 'start')
        : K.label(b, id, t, P, [P[0] - dx, P[1] + (P[1] < S0[1] ? -dy : dy)], 'end');
      over += lab('earth', E, A(70, 60), A(110, 120)) + lab('mars', M, A(60, 50), A(100, 110));
      const ca = ptOf(c, RP);
      return { level: 'L1', cam: c, ws, over, cap: A(capH(ca, 'right', { gap: 140 }), capV(sunRim(c), 'top')) };
    },
  },
  /* 02 already moving: the pad circles the Sun with Earth */
  orbit: {
    acc: 'water', text: 'Even on the launch pad, it is already circling the Sun with Earth, at about 30 km/s.',
    short: 'On the launch pad, it is already circling the Sun with Earth, at about 30 km/s.',
    shot: CAMS.wide,
    items: [nts, { id: 've', text: '29.8 km/s', at: 1.4 }],
    hand: { text: '1 LAP = 1 YEAR' },
    view: (b, t) => {
      const c = b.cam(t), d = dOf(t), ae = earthAng(d);
      const ws: WS = { lit: b.capUp(t) ? 'earth' : undefined };
      let over = ntsTag(b, t);
      const on = b.live(t, .5) * (1 - seg(t, b.readEnd, b.readEnd + .5));
      over += K.arcArrow(c, O, [1, 0, 0], [0, 1, 0], RE, (ae + SGN * 8) * D2R, (ae + SGN * 48) * D2R, live('water'), on, on > 0 ? 1 : 0, page().surface);
      const E = scr(c, earthAt(d));
      const S0 = scr(c, O), lft = E[0] < S0[0];
      over += K.qtyItem(b, 've', t, E[0] + (lft ? -30 : 30), E[1] + (E[1] < S0[1] ? -50 : 70), lft ? 'end' : 'start');
      return { level: 'L1', cam: c, ws, over, pay: { pts: ringS(c, RE, 60).slice(0, 12) },
        cap: A(capH(sunRim(c), 'right', { x: 1180 }), capV(sunRim(c), 'top')) };
    },
  },
  /* 03 the two years: Earth laps in a year, Mars in 687 days (TIME-LAPSE) */
  planets: {
    acc: 'ground', text: 'Earth takes a year to circle the Sun. Mars, about 1.5 times as far out, is slower: it takes 687 days.',
    shot: CAMS.wide,
    items: [nts, { id: 'ye', text: '365 DAYS', at: 1.4 }, { id: 'ym', text: '687 DAYS', at: 2.8 }],
    view: (b, t) => {
      const c = b.cam(t);
      const ws: WS = { lit: t > b.settleEnd && t < b.readEnd ? 'mars' : undefined };
      let over = ntsTag(b, t);
      const qe = scr(c, pos(RE, 210)), qm = scr(c, pos(RM, 200));
      over += K.qtyItem(b, 'ye', t, qe[0] + 30, qe[1] + 20, 'start') + K.qtyItem(b, 'ym', t, qm[0] - 10, qm[1] - 30, 'middle');
      return { level: 'L1', cam: c, ws, over, cap: A(capH(sunRim(c), 'right', { x: 1180 }), capV(sunRim(c), 'top')) };
    },
  },
  /* 04 the oval: the least-fuel path touches both orbits */
  oval: {
    acc: 'signal', text: 'The path that needs the least fuel is an oval, touching Earth\'s orbit at one end and Mars\'s at the other.',
    short: 'The least-fuel path is an oval, touching Earth\'s orbit at one end and Mars\'s at the other.',
    shot: CAMS.wide, reveal: 1.4,
    items: [nts, { id: 'peri', text: 'CLOSEST TO THE SUN', at: 1.4 }, { id: 'aph', text: 'FARTHEST FROM THE SUN', at: 2.8 }],
    view: (b, t) => {
      const c = b.cam(t), up = 1 - seg(t, b.readEnd, b.readEnd + .6);
      const ws: WS = { oval: .9 * inOut(seg(t, b.revealStart, b.revealStart + 1)) * up, xfer: inOut(seg(t, b.revealStart, b.revealStart + 1.4)) * up, xferLive: t > b.settleEnd && t < b.readEnd, ends: seg(t, b.revealStart + 1, b.revealStart + 1.4) * up };
      let over = ntsTag(b, t);
      const lp = scr(c, LP), rp = scr(c, RP);
      over += K.label(b, 'peri', t, lp, [lp[0] + 30, lp[1] + A(-190, 150)], 'start');
      over += K.label(b, 'aph', t, rp, [rp[0] - A(40, 50), rp[1] + A(200, 70)], 'end');
      return { level: 'L1', cam: c, ws, over, cap: A(capH(sunRim(c), 'right', { x: 1180 }), capV(sunRim(c), 'top')) };
    },
  },
  /* 05 the lead: Mars must be about 44 degrees ahead at launch */
  lead: {
    acc: 'ground', text: 'Mars moves on while the spacecraft travels. So at launch, Mars must already be about 44° ahead of Earth.',
    short: 'Mars moves on during the trip. So at launch, Mars must already be about 44° ahead of Earth.',
    shot: CAMS.wide,
    items: [nts, { id: 'a44', text: '44°', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), up = b.live(t, .6) * (1 - seg(t, b.readEnd, b.readEnd + .6)), d = dOf(t);
      const ws: WS = { lines: up, oval: .5 * up, lit: t > b.settleEnd && t < b.readEnd ? 'mars' : undefined };
      let over = ntsTag(b, t);
      const ae = earthAng(d), am = marsAng(d), q = scr(c, pos(62, ae + ((((am - ae) % 360) + 540) % 360 - 180) / 2));
      over += K.qtyItem(b, 'a44', t, q[0], q[1] + 8, 'middle');
      return { level: 'L1', cam: c, ws, over, cap: A(capH(sunRim(c), 'right', { x: 1180 }), capV(sunRim(c), 'top')) };
    },
  },
  /* 06 the window: the line-up returns once every synodic period (TIME-LAPSE through 780 days) */
  window: {
    acc: 'ground', text: 'Earth gains on Mars and laps it, so that line-up comes round only about every 26 months: the launch window.',
    short: 'Earth laps Mars, so that line-up returns only about every 26 months: the launch window.',
    shot: CAMS.wide,
    items: [nts, { id: 'syn', text: 'EVERY ~780 DAYS', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), up = b.live(t, .6) * (1 - seg(t, b.readEnd, b.readEnd + .6));
      const ws: WS = { lines: up };
      let over = ntsTag(b, t);
      const q = scr(c, pos(RM + 10, 245));
      over += K.FR.vertical ? K.qtyItem(b, 'syn', t, 570, q[1] + 60, 'start') : K.qtyItem(b, 'syn', t, q[0], q[1] + 60, 'middle');
      return { level: 'L1', cam: c, ws, over, cap: A(capH(sunRim(c), 'right', { x: 1180 }), capV(sunRim(c), 'top')) };
    },
  },
  /* 07 the burn: a bubble at Earth; thrust forward along the orbit; the orbit stretches */
  burn: {
    acc: 'signal', text: 'A burn along Earth\'s direction of travel adds about 3 km/s to its speed around the Sun, stretching its orbit into the oval.',
    short: 'A burn forward along Earth\'s path adds about 3 km/s to its speed around the Sun, stretching its orbit.',
    shot: CAMS.launch, reveal: 1.0,
    items: [nts, { id: 'eng', text: 'ENGINE BURN', phase: 'reveal', at: .9 }, { id: 'dv', text: '+ about 3 km/s', at: 1.4 }],
    view: (b, t) => burnView(b, t),
  },
  /* 08 the coast: about 259 days, engine off (TIME-LAPSE; the trip is the beat's action) */
  coast: {
    acc: 'signal', text: 'Then the engine stops. For about 259 days it simply coasts halfway round the oval, steered almost entirely by the Sun\'s pull.',
    short: 'Then the engine stops. For about 259 days it just coasts halfway round the oval.',
    shot: CAMS.wide,
    items: [nts, { id: 'd259', text: 'ABOUT 259 DAYS', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), d = dOf(t), k = clamp(nuOf(Math.max(0, d)) / Math.PI);
      const ws: WS = { xfer: Math.max(.002, k), xferLive: true, oval: .35, craft: 1 };
      let over = ntsTag(b, t);
      const q = scr(c, pos(RM + 8, 150));
      over += K.qtyItem(b, 'd259', t, q[0], q[1] - 20, 'middle');
      if (d > 1 && d < HALF - 1 && t > b.at('d259') + 1) K.action('trip', c, [craftAt(d), craftAt(Math.min(HALF, d + 25))]);
      return { level: 'L1', cam: c, ws, over, cap: A(capH(sunRim(c), 'right', { x: 1180 }), capV(sunRim(c), 'top')) };
    },
  },
  /* 09 arrival: slower than Mars out there, so Mars catches up from behind */
  arrive: {
    acc: 'ground', text: 'Out at Mars\'s orbit it is moving slower than Mars, so Mars catches up with it from behind.',
    short: 'Out there it moves slower than Mars, so Mars catches up from behind.',
    shot: CAMS.arrive,
    items: [nts, { id: 'vc', text: 'SPACECRAFT 21.5 km/s', at: 1.4 }, { id: 'vm', text: 'MARS 24.1 km/s', at: 2.8 }],
    view: (b, t) => {
      const c = b.cam(t), d = dOf(t);
      const ws: WS = { xfer: 1, oval: .35, craft: 1, lit: t > b.settleEnd && t < b.readEnd ? 'mars' : undefined };
      let over = ntsTag(b, t);
      // each speed on its own body, along its own direction of travel (around the Sun), to scale with each other
      const dd = Math.min(d, HALF), Cr = craftAt(dd), M = marsAt(dd);
      const angC = A0 + SGN * nuOf(dd) / D2R, angM = marsAng(dd);
      const S = .8, gc = seg(t, b.at('vc') - .6, b.at('vc') - .1), gm = seg(t, b.at('vm') - .6, b.at('vm') - .1), out = 1 - seg(t, b.readEnd, b.readEnd + .5);
      const cC = live('signal'), cM = live('ground');
      const arrow = (at: V3, ang: number, v: number, colr: string, g: number, id: string, plate: (m: number[]) => number[]) => {
        if (g <= 0) return '';
        const fw = fwdAt(ang), ou = outAt(ang), a0: V3 = K.add(at, K.mul(fw, 3)), L = v * S;
        K.mark('v-' + id, colr, out, page().surface);
        K.keepClear('arrowhead:' + id, [scr(c, K.add(a0, K.mul(fw, L - 6))), scr(c, K.add(a0, K.mul(fw, L + 1)))], out, 10);
        const mid = scr(c, K.add(a0, K.mul(fw, L * .45))), pl = plate(mid);
        return K.force(c, a0, fw, ou, L, colr, g, out) + K.hair(mid, pl, b.op(id, t) * out, id);
      };
      // the plates sit beside the arrows (16:9 to the left, 9:16 to the right): the spacecraft's above (it is ahead), Mars's below
      const sx = A(-1, 1);
      over += arrow(Cr, angC, 21.5, cC, gc, 'vc', m => [m[0] + sx * 70, m[1] - A(60, 100)]);
      over += arrow(M, angM, 24.1, cM, gm, 'vm', m => [m[0] + sx * 70, m[1] + 60]);
      const mc = scr(c, K.add(Cr, K.mul(fwdAt(angC), 3 + 21.5 * S * .45))), mm = scr(c, K.add(M, K.mul(fwdAt(angM), 3 + 24.1 * S * .45)));
      over += K.qtyItem(b, 'vc', t, mc[0] + sx * 76, mc[1] - A(74, 114), A('end', 'start') as any) + K.qtyItem(b, 'vm', t, mm[0] + sx * 76, mm[1] + 90, A('end', 'start') as any);
      const ca = ptOf(c, pos(RM + 14, A0 + SGN * 200));
      const cv = ptOf(c, pos(RM - 16, A0 + SGN * 140));
      return { level: 'L1', cam: c, ws, over, cap: A(capH(ca, 'right', { x: 1240 }), capV(cv, 'top')) };
    },
  },
  /* 10 capture: a bubble at Mars; a braking burn and Mars's gravity hold it in orbit */
  capture: {
    acc: 'ground', text: 'A braking burn then slows it relative to Mars, so Mars\'s gravity can hold it in orbit.',
    short: 'A braking burn slows it relative to Mars, and Mars\'s gravity holds it in orbit.',
    shot: CAMS.arrive, holdCam: true, reveal: 1.0,
    items: [nts, { id: 'brk', text: 'BRAKING BURN', phase: 'reveal', at: .9 }],
    view: (b, t) => captureView(b, t),
  },
  /* recap (long cut): each line reopens its part */
  'r-oval': {
    acc: 'signal', text: 'A burn at Earth stretches the orbit into an oval that reaches out to Mars\'s orbit.', shot: CAMS.launch,
    items: [nts],
    view: (b, t) => {
      const c = b.cam(t), up = b.live(t, .8) * (1 - seg(t, b.readEnd, b.b));
      return { level: 'L1', cam: c, ws: { dAt: 0, xfer: up, xferLive: b.capUp(t), oval: .5 * up, ends: up }, over: ntsTag(b, t), cap: A(capH(ptOf(c, LP), 'right', { x: 1180 }), capV(ptOf(c, LP), 'top')) };
    },
  },
  'r-time': {
    acc: 'ground', text: 'Launch when Mars is about 44° ahead: a line-up that returns about every 26 months.', shot: CAMS.wide,
    items: [nts, { id: 'a44', text: '44°', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), up = b.live(t, .8) * (1 - seg(t, b.readEnd, b.b));
      const ae = earthAng(0), am = marsAng(0), q = scr(c, pos(62, ae + ((((am - ae) % 360) + 540) % 360 - 180) / 2));
      return { level: 'L1', cam: c, ws: { dAt: 0, lines: up, oval: .5 * up, lit: b.capUp(t) ? 'mars' : undefined }, over: ntsTag(b, t) + K.qtyItem(b, 'a44', t, q[0], q[1] + 8, 'middle'), cap: A(capH(sunRim(c), 'right', { x: 1180 }), capV(sunRim(c), 'top')) };
    },
  },
  'r-trip': {
    acc: 'signal', text: 'Then about 259 days of coasting, and a braking burn at Mars.', shot: CAMS.arrive,
    items: [nts],
    view: (b, t) => {
      const c = b.cam(t), up = b.live(t, .8) * (1 - seg(t, b.readEnd, b.b));
      return { level: 'L1', cam: c, ws: { dAt: HALF, xfer: 1, xferLive: true, oval: .35 * up, craft: 1, lit: b.capUp(t) ? 'mars' : undefined }, over: ntsTag(b, t), cap: A(capH(ptOf(c, RP), 'right', { x: 1180 }), capV(ptOf(c, RP), 'top')) };
    },
  },
  hold: {
    acc: 'signal', text: '', shot: CAMS.wide, items: [nts],
    view: (b, t) => ({ level: 'L1', cam: b.cam(t), ws: { xfer: 1, xferLive: true, oval: .35, craft: 1 }, over: ntsTag(b, t) }),
  },
  'hold-short': {
    acc: 'signal', text: '', shot: CAMS.arrive, holdCam: true, items: [nts],
    view: (b, t) => ({ level: 'L1', cam: b.cam(t), ws: { xfer: 1, xferLive: true, oval: .35, craft: 1 }, over: ntsTag(b, t) }),
  },
};

/* ---------- the departure burn: a magnifier on Earth (SCHEMATIC) ---------- */
function rocket(cx: number, cy: number, dir: number[], sc: number, flame: number, t: number, flip = false) {
  // a schematic spacecraft: a body, a nozzle and (while it burns) a flame; dir = its screen direction of travel
  const PG = page(), st = col('structure', 'stroke'), fc = col('structure', 'face'), n = [-dir[1], dir[0]];
  const P = (x: number, y: number) => [cx + dir[0] * x * sc + n[0] * y * sc, cy + dir[1] * x * sc + n[1] * y * sc];
  const body = [P(34, 0), P(20, -12), P(-26, -12), P(-26, 12), P(20, 12)];
  const noz = [P(-26, -8), P(-40, -14), P(-40, 14), P(-26, 8)];
  const wing = [P(-6, -12), P(-6, -40), P(4, -40), P(4, -12)], wing2 = [P(-6, 12), P(-6, 40), P(4, 40), P(4, 12)];
  let s = '';
  [wing, wing2].forEach(w => { s += `<path d="${K.pth(w, true)}" fill="${col('signal', 'face')}" stroke="${col('signal', 'stroke')}" stroke-width="2"/>`; });
  s += `<path d="${K.pth(body, true)}" fill="${fc}" stroke="${st}" stroke-width="2.4"/>`;
  s += `<path d="${K.pth(noz, true)}" fill="${col('structure', 'mid')}" stroke="${st}" stroke-width="2.2"/>`;
  if (flame > .01) {
    const fl = 40 + 8 * Math.sin(t * 23) , L = fl * flame, fcol = live('power');
    const f = [P(-40, -10), P(-40 - L, 0), P(-40, 10)];
    s += `<path d="${K.pth(f, true)}" fill="${fcol}" stroke="${fcol}" stroke-width="1.5"/>`;
    K.mark('flame', fcol, 1, PG.surface);
  }
  void flip;
  return s;
}
let BURN_INNER = { flame: 0, arrow: 0 };
function burnView(b: Clock, t: number): View {
  const c = b.cam(t), d = dOf(t), ae = earthAng(d), E = earthAt(d);
  const ws: WS = { lit: 'earth', xfer: d > 0 ? clamp(nuOf(d) / Math.PI * 6) : 0, xferLive: true, craft: d > 0 ? 1 : 0, oval: .35 * (1 - seg(t, b.readEnd, b.readEnd + .5)) };
  // the bubble: high above the launch point; the burn runs from the settle through the reading
  const src = scr(c, E), bc = A([560, 390], [620, 1080]), R2 = A(170, 190);
  const fwdS = K.unit2([scr(c, K.add(E, fwdAt(ae)))[0] - src[0], scr(c, K.add(E, fwdAt(ae)))[1] - src[1]]);
  const burning = seg(t, b.settleEnd + .1, b.settleEnd + .5) * (1 - seg(t, b.readEnd - 1.5, b.readEnd - .8));
  const tb = t - b.revealStart, leave = b.unreveal(t, 1.0);
  BURN_INNER = { flame: burning, arrow: burning };
  const overTop = K.bubble({ src, r1: 26, c: bc, r2: R2, acc: accent('signal'), chip: b.txt('eng'), chipA: A(-2.2, -.6), chipOp: b.op('eng', t), chipId: 'eng',
    inner: () => {
      let s = rocket(bc[0] - fwdS[0] * 20, bc[1] - fwdS[1] * 20, fwdS, A(1.5, 1.8), BURN_INNER.flame, t);
      // the thrust: a force arrow ahead of the nose, along the direction of travel
      const g = BURN_INNER.arrow;
      if (g > 0) {
        const p0 = [bc[0] + fwdS[0] * A(50, 60), bc[1] + fwdS[1] * A(50, 60)], L = A(100, 110) * g, cl = live('signal');
        const p1 = [p0[0] + fwdS[0] * L, p0[1] + fwdS[1] * L];
        s += pathEl([p0, [p1[0] - fwdS[0] * 16, p1[1] - fwdS[1] * 16]], cl, 7) + K.headAt(p1, Math.atan2(fwdS[1], fwdS[0]), 26, cl, 1);
        K.mark('thrust', cl, g, page().surface);
      }
      return s;
    } }, tb - .15, leave);
  let over = ntsTag(b, t);
  const pd = A([bc[0] + R2 + 30, bc[1] + 40], [bc[0] - 40, bc[1] + R2 + 70]);
  over += K.qtyItem(b, 'dv', t, pd[0], pd[1], A('start', 'middle') as any);
  return { level: 'L1', cam: c, ws, over, overTop, cap: A(capH([bc[0] + R2 * .7, bc[1] + R2 * .7], 'right', { x: 1180, shift: 120 }), capV([bc[0], bc[1] - R2], 'top')) };
}

/* ---------- capture: a magnifier on Mars (SCHEMATIC) ---------- */
function captureView(b: Clock, t: number): View {
  const c = b.cam(t), d = dOf(t), M = marsAt(Math.max(d, HALF));
  const ws: WS = { xfer: 1, oval: .35, craft: 0, lit: 'mars' };
  const src = scr(c, M), bc = A([330, 640], [400, 1215]), R2 = A(190, 190);
  const tb = t - b.revealStart, leave = b.unreveal(t, 1.0);
  const t0 = b.settleEnd, brake = seg(t, t0 + .2, t0 + .6) * (1 - seg(t, b.readEnd - 2, b.readEnd - 1.4));
  const overTop = K.bubble({ src, r1: 24, c: bc, r2: R2, acc: accent('ground'), chip: b.txt('brk'), chipA: A(-2.3, -2.6), chipOp: b.op('brk', t), chipId: 'brk',
    inner: () => {
      const PG = page(), mr = R2 * .32;
      let s = `<circle cx="${f1(bc[0])}" cy="${f1(bc[1])}" r="${f1(mr)}" fill="${col('ground', 'body')}" stroke="${col('ground', 'stroke')}" stroke-width="2.6"/>`;
      // the captured orbit, an ellipse around Mars (screen), and the spacecraft riding it
      const rx = R2 * .7, ry = R2 * .36, ang = (t - t0) * .9;
      const ell: number[][] = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * 2 * Math.PI; ell.push([bc[0] + rx * Math.cos(a), bc[1] + ry * Math.sin(a)]); }
      const capk = seg(t, t0 + .4, t0 + 2.4);
      s += pathEl(ell, live('signal'), 2.4 * SW, { dash: '10 7', op: capk });
      if (capk > .9) K.mark('capture-orbit', live('signal'), 1, PG.surface);
      const a = Math.PI * .85 - ang, p = [bc[0] + rx * Math.cos(a), bc[1] + ry * Math.sin(a)];
      const dir = K.unit2([rx * Math.sin(a), -ry * Math.cos(a)]);
      s += rocket(p[0], p[1], dir, A(.55, .6), 0, t);
      if (brake > 0) {
        // the braking burn: thrust against the direction of motion (the engine points forward)
        const cl = live('power'), q0 = [p[0] - dir[0] * 30, p[1] - dir[1] * 30], q1 = [q0[0] - dir[0] * 60 * brake, q0[1] - dir[1] * 60 * brake];
        s += pathEl([q0, [q1[0] + dir[0] * 12, q1[1] + dir[1] * 12]], cl, 6) + K.headAt(q1, Math.atan2(-dir[1], -dir[0]), 20, cl, 1);
        K.mark('brake', cl, brake, PG.surface);
      }
      return s;
    } }, tb - .15, leave);
  const over = ntsTag(b, t);
  return { level: 'L1', cam: c, ws, over, overTop, cap: A(capH([bc[0] + R2 * .72, bc[1] - R2 * .69], 'right', { x: 1180 }), capV([bc[0], bc[1] - R2], 'top')) };
}

const world: K.World = { slug: 'mars-transfer', title: 'How spacecraft reach *Mars*', beats, draw, setup };
export default world;
