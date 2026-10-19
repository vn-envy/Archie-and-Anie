/* How a space telescope focuses: ONE world, opened in place, and its beat library.
 * Level L1: a two-mirror space telescope in cutaway (1 unit = 1 m). The main mirror is 2.4 m across and the small
 * mirror 0.58 m, as on the telescope in the news; their spacing, the curve and the box of relay optics behind the
 * main mirror are SCHEMATIC. Starlight is drawn as rays on their true geometric paths for these mirrors: they reflect
 * off the main mirror toward one point, are caught by the small mirror and sent back through the hole to the camera.
 * Moving the small mirror moves the point where the rays meet (its motion is EXAGGERATED on screen). A magnifier shows
 * the star's image on the camera, blurred or sharp. Every number is in script.md with its source. */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A, seg, clamp, inOut, f1, col, live, accent, page, SW } = K;
const pathEl = K.path;

/* ================= the optics (metres) ================= */
const RP = 1.2, HOLE = .26, F1 = 2.45;          // main mirror: radius, central hole, focal length (schematic)
const WS0 = 1.9, RS = .29;                      // small mirror: height above the main mirror (schematic), radius
const WD = -1.0;                                // the camera's sensor, behind the main mirror
const TUBE = 1.45, TOP = 3.0;
const zP = (r: number) => r * r / (4 * F1);     // the main mirror's curve (a paraboloid)
const GAIN = 2;                                 // how far the meeting point moves per metre of small-mirror motion (drawn)
/** the small mirror's offset from best focus, m (EXAGGERATED on screen), keyed to the beats in setup() */
let dOf = (_t: number) => 0;
function setup(T: Timeline) {
  const f = (id: string) => T.beats.find(b => b.id === id);
  const foc = f('focus'), sto = f('stowed'), nud = f('nudge');
  const keys: { t: number; d: number }[] = [{ t: 0, d: 0 }];
  if (foc) { const a = foc.at('blur') - 1.2, b = foc.at('sharp') - .9; keys.push({ t: a, d: 0 }, { t: a + 1, d: .25 }, { t: b - .2, d: .25 }, { t: b + .8, d: 0 }); }
  if (sto) { keys.push({ t: sto.a, d: 0 }, { t: sto.a + .01, d: .38 }, { t: sto.at('mot') + 1.3, d: .38 }, { t: sto.readEnd - 1, d: .065 }); }
  if (nud) { keys.push({ t: nud.a, d: .065 }, { t: nud.at('hair') + 1.3, d: .065 }, { t: nud.readEnd - 1.2, d: 0 }); }
  keys.sort((a, b) => a.t - b.t);
  dOf = t => { for (let i = 1; i < keys.length; i++) if (t < keys[i].t) { const a = keys[i - 1], b = keys[i]; return a.d + (b.d - a.d) * inOut(seg(t, a.t, b.t)); } return keys[keys.length - 1].d; };
}
/** one ray in the plane of unit vector e (horizontal), at signed radius r: its four points, with the small mirror at offset d */
function ray(e: V3, r: number, d: number) {
  const at = (rr: number, w: number): V3 => [e[0] * rr, e[1] * rr, w];
  const p0 = at(r, TOP + .5), p1 = at(r, zP(r));
  const ws = WS0 + d, k = (ws - p1[2]) / (F1 - p1[2]), p2 = at(r * (1 - k), ws);
  // the meeting point moves along the axis as the small mirror moves; the rays then run on to the sensor
  const fz = WD + GAIN * d, kk = (WD - p2[2]) / (fz - p2[2]), rr2 = r * (1 - k) * (1 - kk), p3 = at(rr2, WD);
  return { p0, p1, p2, p3, fz, spot: Math.abs(rr2) };
}
const PLANES: V3[] = [[1, 0, 0], [0, 1, 0]];
const RADII = [-1.05, -.6, .6, 1.05];
type WS = { lit?: 'primary' | 'secondary' | 'box' | 'sensor'; rays?: number; raysLive?: boolean; stage?: number; box?: number; arrow?: number };
const ellipse = (c: Cam, ctr: V3, r: number, n = 72) => K.ringPts(ctr, [0, 0, 1], r, n).map(q => scr(c, q));
function draw(v: View, t: number) {
  const c = v.cam, ws: WS = v.ws || {}, PG = page(), d = dOf(t);
  K.setLOD(c.k);
  const st = col('structure', 'stroke'), fc = col('structure', 'face'), md = col('structure', 'mid');
  const litS = (k: string) => ws.lit === k ? accent('structure') : st;
  let s = '';
  // the tube, cut open: its back half as a ghost, rings top and bottom
  const top = ellipse(c, [0, 0, TOP], TUBE), bot = ellipse(c, [0, 0, -.25], TUBE);
  s += pathEl(top.concat([top[0]]), st, 1.3 * SW, { dash: K.DASH, op: .6 }) + pathEl(bot.concat([bot[0]]), st, 1.3 * SW, { dash: K.DASH, op: .6 });
  [[-1, 1], [1, -1]].forEach(([a, b]) => { const u = TUBE * .7071 * a, vv = TUBE * .7071 * b; s += pathEl([scr(c, [u, vv, -.25]), scr(c, [u, vv, TOP])], st, 1.3 * SW, { dash: K.DASH, op: .6 }); });
  // the relay box behind the main mirror (three mirrors and the camera, drawn as one box: SCHEMATIC)
  const bo = ws.box ?? .8;
  s += K.em(K.box(-.42, -.42, -1.25, .84, .84, .95, { top: 'face' }), c, 'structure', ws.lit === 'box' ? 'lit' : 'normal', { op: bo });
  // the main mirror: a 2.4 m disc, its curved face up, a hole in the middle
  s += K.em(K.cylAxis([0, 0, -.12], [0, 0, 0], RP), c, 'structure', ws.lit === 'primary' ? 'lit' : 'normal');
  const rimP = ellipse(c, [0, 0, zP(RP)], RP), holeP = ellipse(c, [0, 0, 0], HOLE);
  s += `<path d="${K.pth(rimP, true)}" fill="${ws.lit === 'primary' ? col('structure', 'face', 'lit') : fc}" stroke="${litS('primary')}" stroke-width="${f1(1.8 * SW)}"/>`;
  [.45, .8].forEach(r => { const e = ellipse(c, [0, 0, zP(r * RP)], r * RP); s += pathEl(e.concat([e[0]]), md, 1 * SW, { op: .7 }); });
  s += `<path d="${K.pth(holeP, true)}" fill="${PG.bg}" stroke="${st}" stroke-width="${f1(1.4 * SW)}"/>`;
  // the sensor at the bottom of the box
  const sen = ellipse(c, [0, 0, WD], .2, 40);
  s += `<path d="${K.pth(sen, true)}" fill="${ws.lit === 'sensor' ? accent('signal') : col('signal', 'mid')}" stroke="${col('signal', 'stroke')}" stroke-width="1.6"/>`;
  // the rays
  const ro = ws.rays ?? .45;
  if (ro > 0) {
    const cl = ws.raysLive ? K.markOn('power', PG.bg) : col('power', 'shade'), w = (ws.raysLive ? 2.2 : 1.4) * SW, stg = ws.stage ?? 4, rop = ws.raysLive ? 1 : ro;
    PLANES.forEach(e => RADII.forEach(r => {
      const R = ray(e, r, d), segs: V3[][] = [[R.p0, R.p1], [R.p1, R.p2], [R.p2, R.p3]];
      segs.forEach((sg, i) => { const k = clamp(stg - i); if (k <= 0) return; const a = scr(c, sg[0]), b = scr(c, K.lerp3(sg[0], sg[1], k)); s += pathEl([a, b], cl, w, { op: rop }); });
    }));
    if (ws.raysLive) K.mark('rays', cl, 1, PG.bg);
  }
  // the small mirror on its four struts (it moves with d; motion EXAGGERATED)
  const ws_ = WS0 + d;
  [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([u, vv]) => { s += pathEl([scr(c, [u * TUBE, vv * TUBE, ws_ + .08]), scr(c, [u * RS, vv * RS, ws_ + .08])], st, 1.6 * SW); });
  s += K.em(K.cylAxis([0, 0, ws_], [0, 0, ws_ + .1], RS), c, 'structure', ws.lit === 'secondary' ? 'lit' : 'normal');
  if (Math.abs(d) > .0005 || (ws.arrow ?? 0) > 0) K.moving('secondary', c, K.ringPts([0, 0, ws_ + .05], [0, 0, 1], RS + .05, 12));
  // the front edge of the tube
  return s;
}

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const C = {
  wide: () => A(cam(150, [0, 0, .9], 600, 560), cam(150, [0, 0, .9], 500, 1150)),
  primary: () => A(cam(230, [0, 0, .2], 620, 600), cam(200, [0, 0, .2], 520, 1150)),
  secondary: () => A(cam(330, [0, 0, 1.9], 1250, 560), cam(270, [0, 0, 1.9], 520, 1120)),
  focus: () => A(cam(150, [0, 0, .9], 420, 560), cam(120, [0, 0, .9], 300, 1150)),
  box: () => A(cam(260, [0, 0, -.6], 600, 520), cam(230, [0, 0, -.6], 520, 1100)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
const P = (c: Cam, q: V3) => scr(c, q) as [number, number];
const sch = { id: 'sch', text: 'SCHEMATIC SPACING', phase: 'reveal' as const, at: .2, until: 'keep' as const };
const tag = (b: Clock, id: string, t: number, dy = 0) => { const p = A([1824, 940 - dy], [K.FR.safe.x0 + 4 + (dy ? 380 : 0), 1470]); return K.tagItem(b, id, t, p[0], p[1], A('end', 'start') as any); };
/** the rim of the tube at the top right: a still anchor for captions */
const rimR = (c: Cam): [number, number] => P(c, [TUBE * .7071, -TUBE * .7071, TOP]);

/* ---------- the star's image on the sensor: a magnifier ---------- */
const SV = { c: () => A([1300, 330], [740, 1100]), r: () => A(190, 170) };
function starView(b: Clock, t: number, o: { open: boolean; chipId: string; close?: boolean }): string {
  const c = b.cam(t), d = dOf(t), src = P(c, [0, 0, WD]);
  const bc = SV.c(), R2 = SV.r();
  const tb = o.open ? t - b.revealStart : 9;
  const blur = Math.abs(ray([1, 0, 0], 1.05, d).spot);
  const overTop = K.bubble({ src, r1: 20, c: bc, r2: R2, acc: accent('signal'), chip: b.txt(o.chipId), chipA: A(-.6, 2.4), chipOp: b.op(o.chipId, t), chipId: o.chipId,
    inner: () => {
      let s = `<circle cx="${f1(bc[0])}" cy="${f1(bc[1])}" r="${f1(R2)}" fill="${col('signal', 'body')}"/>`;
      const sc = K.markOn('power', col('signal', 'body')), r = 5 + 1700 * blur, op = clamp(1 - 26 * blur);
      s += `<path d="M${f1(bc[0] - 40)} ${f1(bc[1])}H${f1(bc[0] + 40)}M${f1(bc[0])} ${f1(bc[1] - 40)}V${f1(bc[1] + 40)}" stroke="${col('signal', 'shade')}" stroke-width="1" opacity=".6"/>`;
      s += `<circle cx="${f1(bc[0])}" cy="${f1(bc[1])}" r="${f1(r)}" fill="${sc}" opacity="${(.25 + .75 * op).toFixed(3)}"/>`;
      if (blur < .02) s += `<circle cx="${f1(bc[0])}" cy="${f1(bc[1])}" r="4" fill="${sc}"/>`;
      K.mark('star-image', sc, 1, col('signal', 'body'));
      return s;
    } }, tb - .15, o.close ? seg(t, b.readEnd, b.readEnd + .9) : 0);
  return overTop;
}

/* ================= the beat library ================= */
const beats: Record<string, BeatDef> = {
  /* 01 the idea */
  site: {
    acc: 'power', text: 'A space telescope is a light bucket: a big curved mirror gathers starlight and brings it to a sharp point.',
    short: 'A space telescope is a light bucket: a big curved mirror gathers starlight and brings it to a point.',
    shot: C.wide,
    items: [sch],
    view: (b, t) => {
      const c = b.cam(t);
      return { level: 'L1', cam: c, ws: { rays: .35 + .65 * b.live(t, .8), raysLive: b.capUp(t), stage: 4 * seg(t, b.settleEnd, b.settleEnd + 2.4) + (t < b.settleEnd ? 4 : 0) }, over: tag(b, 'sch', t), cap: A(capH(rimR(c), 'right', { x: 1180 }), capV(rimR(c), 'top')) };
    },
  },
  /* 02 the main mirror */
  primary: {
    acc: 'structure', text: 'Its main mirror is 2.4 m across. Its gentle curve reflects every incoming ray toward one point.',
    short: 'The main mirror is 2.4 m across. Its curve reflects every ray toward one point.',
    shot: C.primary,
    items: [sch, { id: 'd24', text: '2.4 m', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      const o = .9, over = tag(b, 'sch', t) + K.dimItem(b, 'd24', t, [-RP * .7071 + o, RP * .7071 + o, -.12], [RP * .7071 + o, -RP * .7071 + o, -.12], [1, 1, 0], c, { ly: 30 });
      return { level: 'L1', cam: c, ws: { lit: b.capUp(t) ? 'primary' : undefined, rays: .9, raysLive: b.capUp(t), stage: 2 }, over, cap: A(capH(P(c, [RP * .7071, -RP * .7071, 0]), 'right', { x: 1180 }), capV(P(c, [0, 0, .6]), 'top')) };
    },
  },
  /* 03 the small mirror */
  secondary: {
    acc: 'structure', text: 'Before the rays meet, a small 58 cm mirror catches them and sends them back down through a hole in the main mirror.',
    short: 'Before they meet, a small 58 cm mirror catches the rays and sends them back through a hole in the main mirror.',
    shot: C.wide,
    items: [sch, { id: 'sm', text: 'SMALL MIRROR', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), p = P(c, [RS, 0, WS0 + .05]);
      const over = tag(b, 'sch', t) + K.label(b, 'sm', t, p, [p[0] + A(170, 150), p[1] - A(90, 110)], 'start');
      return { level: 'L1', cam: c, ws: { lit: b.capUp(t) ? 'secondary' : undefined, rays: .9, raysLive: b.capUp(t), stage: 2 + 2 * seg(t, b.settleEnd, b.settleEnd + 1.6) }, over, cap: A(capH(rimR(c), 'right', { x: 1180 }), capV(rimR(c), 'top')) };
    },
  },
  /* 04 the relay optics and the camera */
  fold: {
    acc: 'signal', text: 'Behind it, three more mirrors steer the beam into the camera. Here they are drawn as one box.',
    short: 'Behind it, three more mirrors steer the beam into the camera, drawn here as one box.',
    shot: C.box,
    items: [sch, { id: 'cam', text: 'MIRRORS + CAMERA', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), p = P(c, [.42, .42, -.9]);
      const over = tag(b, 'sch', t) + K.label(b, 'cam', t, p, [p[0] + A(200, 150), p[1] + A(40, 90)], 'start');
      return { level: 'L1', cam: c, ws: { lit: b.capUp(t) ? 'box' : undefined, rays: .9, raysLive: b.capUp(t), box: .9 }, over, cap: A(capH(P(c, [.42, -.42, -.6]), 'right', { x: 1180 }), capV(P(c, [-.42, -.42, -.4]), 'top')) };
    },
  },
  /* 05 focus: the rays must meet on the sensor (a demonstration: the small mirror moves away, then back) */
  focus: {
    acc: 'signal', text: 'For a sharp picture, every ray must meet exactly on the camera\'s sensor. Meet a little off, and each star becomes a blur.',
    short: 'For a sharp picture, every ray must meet exactly on the sensor. Meet a little off, and a star blurs.',
    shot: C.focus, reveal: 1.0,
    items: [sch, { id: 'img', text: 'ON THE SENSOR', phase: 'reveal', at: .9, until: 'keep' }, { id: 'blur', text: 'OUT OF FOCUS', at: 1.4 }, { id: 'sharp', text: 'IN FOCUS', at: 8.2 }],
    view: (b, t) => {
      const c = b.cam(t), bc = SV.c(), R2 = SV.r();
      let over = tag(b, 'sch', t);
      // two slots, one under the other: each tag is read for its full time
      const tp = A([bc[0] + R2 + 30, bc[1] - 30], [bc[0] + 20, bc[1] + R2 + 80]), dy = A(64, 56), ta = A('start', 'middle') as any;
      over += K.tagItem(b, 'blur', t, tp[0], tp[1], ta, 1 - seg(t, b.at('sharp') - .7, b.at('sharp') - .2));
      over += K.tagItem(b, 'sharp', t, tp[0], tp[1], ta);
      void dy;
      const overTop = starView(b, t, { open: true, chipId: 'img' });
      return { level: 'L1', cam: c, ws: { rays: 1, raysLive: true, lit: 'sensor' }, over, overTop, cap: A(capH([bc[0], bc[1] + R2], 'down', { gap: 60 }), capV([bc[0] - R2, bc[1]], 'top')) };
    },
  },
  /* 06 stowed for launch, then moved to best focus by motors */
  stowed: {
    acc: 'structure', text: 'In space, the small mirror\'s two focus drives can raise or lower it, moving the point where the rays meet.',
    short: 'Two focus drives raise or lower the small mirror, moving the point where the rays meet.',
    shot: C.focus,
    items: [sch, { id: 'img', text: 'ON THE SENSOR', until: 'keep' }, { id: 'exg', text: 'MOTION EXAGGERATED', phase: 'reveal', at: .3, until: 'keep' }, { id: 'mot', text: 'FOCUS DRIVES', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), p = P(c, [-RS, 0, WS0 + dOf(t) + .05]);
      let over = tag(b, 'sch', t) + tag(b, 'exg', t, A(62, 62));
      over += K.label(b, 'mot', t, p, [p[0] - A(150, 130), p[1] - A(80, 100)], 'end');
      const overTop = starView(b, t, { open: false, chipId: 'img', close: true });
      const bc = SV.c(), R2 = SV.r();
      return { level: 'L1', cam: c, ws: { rays: 1, raysLive: true, lit: 'secondary', arrow: 1 }, over, overTop, cap: A(capH([bc[0], bc[1] + R2], 'down', { gap: 60 }), capV([bc[0] - R2, bc[1]], 'top')) };
    },
  },
  /* 07 the final nudge: one-sixteenth of a hair */
  nudge: {
    acc: 'structure', text: 'Then came the final nudge: the small mirror moved by about one-sixteenth of the width of a human hair.',
    short: 'The final nudge: the small mirror moved about one-sixteenth of the width of a human hair.',
    shot: C.secondary,
    items: [sch, { id: 'exg', text: 'MOTION EXAGGERATED', until: 'beat' }, { id: 'hair', text: '≈ 1/16 OF A HAIR', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), p = P(c, [RS, 0, WS0 + .1]);
      const over = tag(b, 'sch', t) + tag(b, 'exg', t, A(62, 62)) + K.qtyItem(b, 'hair', t, p[0] + A(60, 50), p[1] - A(70, 90), 'start');
      return { level: 'L1', cam: c, ws: { rays: 1, raysLive: true, lit: 'secondary', arrow: 1 }, over, cap: A(capH(P(c, [-RS, 0, WS0]), 'left', { x: 150 }), capV(P(c, [0, 0, WS0 + .3]), 'top')) };
    },
  },
  /* the drives under the small mirror */
  drives: {
    acc: 'structure', text: 'The small mirror rides on six alignment drives and two focus drives, so it can be tilted, shifted, and raised or lowered.',
    shot: C.secondary,
    items: [sch, { id: 'drv', text: '6 + 2 DRIVES', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), p = P(c, [RS, 0, WS0 + .1]);
      const over = tag(b, 'sch', t) + K.label(b, 'drv', t, p, [p[0] + A(140, 120), p[1] - A(90, 110)], 'start');
      return { level: 'L1', cam: c, ws: { rays: .9, raysLive: b.capUp(t), lit: b.capUp(t) ? 'secondary' : undefined }, over, cap: A(capH(P(c, [-RS, 0, WS0]), 'left', { x: 150 }), capV(P(c, [0, 0, WS0 + .3]), 'top')) };
    },
  },
  /* the nudge, to scale with a skyscraper */
  scale: {
    acc: 'structure', text: 'Scale the telescope up to the size of a skyscraper, and that move would be a little less than the thickness of a single coin.',
    short: 'Scaled up to a skyscraper, that move is a little less than the thickness of a coin.',
    shot: C.secondary, holdCam: true,
    items: [sch],
    view: (b, t) => {
      const c = b.cam(t);
      return { level: 'L1', cam: c, ws: { rays: 1, raysLive: true, lit: 'secondary' }, over: tag(b, 'sch', t), cap: A(capH(P(c, [-RS, 0, WS0]), 'left', { x: 150 }), capV(P(c, [0, 0, WS0 + .3]), 'top')) };
    },
  },
  /* the mirrors' temperature */
  cold: {
    acc: 'structure', text: 'Both mirrors are cooled to about -7 °C and held steady there.',
    shot: C.wide,
    items: [sch, { id: 'tmp', text: 'ABOUT -7 °C', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), p = P(c, [-RP * .7071, RP * .7071, 0]);
      const over = tag(b, 'sch', t) + K.qtyItem(b, 'tmp', t, p[0] - 30, p[1] + A(70, 80), 'end');
      return { level: 'L1', cam: c, ws: { rays: .9, raysLive: true, lit: 'primary' }, over, cap: A(capH(rimR(c), 'right', { x: 1180 }), capV(rimR(c), 'top')) };
    },
  },
  /* 08 how sharp: the goal */
  goal: {
    acc: 'signal', text: 'Image quality is graded as an error measured in nanometres: billionths of a metre. The goal allowed about 90.',
    short: 'Image quality is graded as an error in nanometres, billionths of a metre. The goal allowed about 90.',
    shot: C.wide,
    items: [sch, { id: 'req', text: '90 nm · GOAL', at: 1.4 }],
    view: (b, t) => meterView(b, t, false),
  },
  /* 09 how sharp: the result */
  result: {
    acc: 'signal', text: 'The measured error is just 63 nanometres, and the camera\'s image quality is nearly 30 % better than predicted.',
    short: 'The measured error is just 63 nanometres, and image quality is nearly 30 % better than predicted.',
    shot: C.wide, holdCam: true,
    items: [sch, { id: 'req', text: '90 nm · GOAL', until: 'beat' }, { id: 'meas', text: '63 nm · MEASURED', at: 1.4 }],
    view: (b, t) => meterView(b, t, true),
  },
  /* recap (long cut) */
  'r-mirrors': {
    acc: 'structure', text: 'A big curved mirror gathers the light; a small one sends it back through a hole to the camera.', shot: C.primary,
    items: [sch],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: { rays: 1, raysLive: b.capUp(t), lit: b.capUp(t) ? 'primary' : undefined }, over: tag(b, 'sch', t), cap: A(capH(P(c, [RP * .7071, -RP * .7071, 0]), 'right', { x: 1180 }), capV(P(c, [0, 0, .6]), 'top')) }; },
  },
  'r-focus': {
    acc: 'structure', text: 'Moving the small mirror moves the point where the rays meet, until it sits on the sensor.', shot: C.secondary,
    items: [sch],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: { rays: 1, raysLive: b.capUp(t), lit: b.capUp(t) ? 'secondary' : undefined }, over: tag(b, 'sch', t), cap: A(capH(P(c, [-RS, 0, WS0]), 'left', { x: 150 }), capV(P(c, [0, 0, WS0 + .3]), 'top')) }; },
  },
  'r-sharp': {
    acc: 'signal', text: 'With its focus tuned, the camera\'s measured error is just 63 nanometres.', shot: C.wide,
    items: [sch],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: { rays: 1, raysLive: b.capUp(t), lit: 'sensor' }, over: tag(b, 'sch', t), cap: A(capH(rimR(c), 'right', { x: 1180 }), capV(rimR(c), 'top')) }; },
  },
  hold: { acc: 'power', text: '', shot: C.wide, items: [sch], view: (b, t) => ({ level: 'L1', cam: b.cam(t), ws: { rays: 1, raysLive: true }, over: tag(b, 'sch', t) }) },
  'hold-short': { acc: 'signal', text: '', shot: C.wide, holdCam: true, items: [sch], view: (b, t) => ({ level: 'L1', cam: b.cam(t), ws: { rays: 1, raysLive: true }, over: tag(b, 'sch', t) }) },
};

/* ---------- the error meter: the goal (90 nm) and the measured error (63 nm), to scale with each other ---------- */
function meterView(b: Clock, t: number, measured: boolean): View {
  const c = b.cam(t), PG = page();
  const mx = A(1260, 830), my = A(860, 1330), mh = A(330, 260), mw = A(46, 46), SC = mh / 100;
  const op = b.live(t, .5) * (1 - seg(t, b.readEnd, b.readEnd + .6));
  let over = tag(b, 'sch', t);
  if (op > .003) {
    const g = measured ? seg(t, b.at('meas') - .8, b.at('meas') - .1) : 0, lv = live('signal');
    over += `<g opacity="${op.toFixed(3)}"><rect x="${f1(mx)}" y="${f1(my - mh)}" width="${mw}" height="${mh}" rx="3" fill="${PG.surface}" stroke="${PG.muted}" stroke-width="1.6"/>`;
    over += `<path d="M${f1(mx - 10)} ${f1(my - 90 * SC)}H${f1(mx + mw + 10)}" stroke="${PG.ink}" stroke-width="2.4" stroke-dasharray="6 4"/>`;
    if (g > 0) over += `<rect x="${f1(mx + 6)}" y="${f1(my - 63 * SC * g)}" width="${mw - 12}" height="${f1(63 * SC * g)}" rx="2" fill="${lv}"/>`;
    over += `</g>`;
    if (g > .9) K.mark('error-bar', lv, op, PG.surface);
  }
  if (K.FR.vertical) {
    over += K.qtyItem(b, 'req', t, mx + mw / 2, my - mh - 34, 'middle');
    if (measured) over += K.qtyItem(b, 'meas', t, mx + mw / 2, my + 56, 'middle');
  } else {
    over += K.qtyItem(b, 'req', t, mx + mw + 22, my - 90 * SC + 8, 'start');
    if (measured) over += K.qtyItem(b, 'meas', t, mx + mw + 22, my - 63 * SC + 30, 'start');
  }
  return { level: 'L1', cam: c, ws: { rays: 1, raysLive: true, lit: 'sensor' }, over, cap: A(capH(rimR(c), 'right', { x: 1180 }), capV(rimR(c), 'top')) };
}

const world: K.World = { slug: 'telescope-focus', title: 'How a space telescope *focuses*', beats, draw, setup };
export default world;
