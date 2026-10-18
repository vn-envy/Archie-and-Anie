/* How shooting stars glow: ONE world, opened in place, and its beat library.
 * Levels: L0 space, seen from above the plane of Earth's orbit (1 unit = 0.01 AU): the Sun, Earth's orbit, and the
 * inner part of Comet Halley's orbit with its dust (SCHEMATIC: the orbit's tilt is not shown; sizes not to scale).
 * L1 the upper air over a 300 km square of ground (1 unit = 1 km, heights to scale): meteors at their true speed
 * (66 km/s), drawn far larger than the grains are. A dive joins them (Earth -> the air) and a surface goes back.
 * Two magnifiers: the grain meeting the air (SCHEMATIC) and the view from the ground (the radiant).
 * Every number is in script.md with its source. */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A, seg, clamp, inOut, f1, col, live, accent, page, SW } = K;
const pathEl = K.path;
const D2R = Math.PI / 180;

/* ================= L0: the orbits ================= */
const RE = 100, SGN = -1;                                // Earth's orbit (1 AU); the planets go anticlockwise seen from the north
const Q = 57.5, ECC = .968;                              // Halley: perihelion 0.575 AU, eccentricity 0.968 (JPL SBDB)
const PHP = 190.9, NUX = 80.9;                           // perihelion direction; Earth's orbit is crossed at true anomaly +-80.9 deg
const PHX = PHP - NUX;                                   // the October crossing (110 deg, front left)
const pos = (r: number, deg: number): V3 => [r * Math.cos(deg * D2R), r * Math.sin(deg * D2R), 0];
const rH = (nu: number) => Q * (1 + ECC) / (1 + ECC * Math.cos(nu * D2R));
const halleyAt = (nu: number, dr = 0): V3 => pos(rH(nu) + dr, PHP + nu);
const XP = pos(RE, PHX);                                 // where Earth meets the stream
let earthAngOf = (t: number) => PHX - SGN * 20 + SGN * t * 0;
let cometNuOf = (_t: number) => -100;
function setup(T: Timeline) {
  const f = (id: string) => T.beats.find(b => b.id === id);
  const cross = f('cross'), comet = f('comet');
  // Earth reaches the crossing as the cross beat is read (about 0.6 days a second: TIME-LAPSE)
  const tx = cross ? cross.settleEnd + 3.5 : (comet ? comet.b : 20);
  earthAngOf = t => PHX + SGN * (t - tx) * .6 * 360 / 365.25 * (t < tx + 40 ? 1 : 0) + SGN * Math.max(0, t - tx - 40) * .05;
  // the comet swings past the Sun while the comet beat is held (TIME-LAPSE)
  if (comet) { const a = comet.settleEnd, b = comet.readEnd; cometNuOf = t => -95 + 190 * inOut(seg(t, a, b)); }
}
type WS0 = { lit?: 'earth' | 'comet' | 'stream'; comet?: number; dust?: number; streamLive?: boolean; earthLive?: boolean };
const sphereSVG = (c: Cam, ctr: V3, R: number, role: string, lit = false) => {
  const p = scr(c, ctr), id = K.uid('gl'), hc = [p[0] - R * .38, p[1] - R * .42];
  return `<defs><radialGradient id="${id}" cx="${f1(hc[0])}" cy="${f1(hc[1])}" r="${f1(R * .62)}" gradientUnits="userSpaceOnUse">` +
    `<stop offset="0" stop-color="${col(role, 'glint')}" stop-opacity=".42"/><stop offset="1" stop-color="${col(role, 'glint')}" stop-opacity="0"/></radialGradient></defs>` +
    `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(R)}" fill="${col(role, 'body')}"/>` +
    `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(R)}" fill="url(#${id})" stroke="${lit ? accent(role) : col(role, 'stroke')}" stroke-width="${f1((lit ? 2.6 : 1.7) * SW)}"/>`;
};
const ringS = (c: Cam, r: number, n = 160) => K.ringPts([0, 0, 0], [0, 0, 1], r, n).map(q => scr(c, q));
/** the dust: grains spread along the orbit (seeded, a pure function of t), drifting along it */
const DUST = (() => { const R = K.rng(7), out: { nu: number; dr: number; dz: number; sp: number }[] = []; for (let i = 0; i < 220; i++) out.push({ nu: -150 + 300 * R(), dr: (R() - .5) * 16, dz: (R() - .5) * 4, sp: .4 + .6 * R() }); return out; })();
function worldL0(c: Cam, t: number, ws: WS0) {
  K.setLOD(c.k);
  const PG = page();
  let s = `<path d="${K.pth(ringS(c, 132), true)}" fill="${PG.surface}" stroke="${PG.track}" stroke-width="1.4"/>`;
  const er = ringS(c, RE);
  s += pathEl(er.concat([er[0]]), col('water', 'stroke'), 1.6 * SW, { op: .75 });
  // Halley's orbit, inside the frame (r < 260): dashed, schematic
  const hp: number[][] = []; for (let nu = -150; nu <= 150; nu += 1.5) { if (rH(nu) < 300) hp.push(scr(c, halleyAt(nu))); }
  s += pathEl(hp, col('signal', 'stroke'), 1.6 * SW, { dash: K.DASH, op: .8 });
  // the dust
  const dop = ws.dust ?? .45;
  if (dop > 0) {
    const dc = ws.streamLive ? live('signal') : col('signal', 'shade');
    DUST.forEach(g => { const nu = ((g.nu + t * g.sp * 1.2 + 150) % 300 + 300) % 300 - 150; if (rH(nu) > 300) return; const p = scr(c, [...halleyAt(nu, g.dr).slice(0, 2), g.dz] as V3); s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="2.2" fill="${dc}" opacity="${(dop * (ws.streamLive ? 1 : .8)).toFixed(3)}"/>`; });
    if (ws.streamLive && dop > .9) K.mark('dust', dc, 1, PG.surface);
  }
  // the bodies
  s += sphereSVG(c, [0, 0, 0], 1.2247 * 9 * c.k, 'power');
  const E = pos(RE, earthAngOf(t));
  s += sphereSVG(c, E, 13, 'water', ws.lit === 'earth');
  K.moving('earth', c, K.ringPts(E, [0, 0, 1], 6, 10));
  if ((ws.comet ?? 0) > 0) {
    const nu = cometNuOf(t), P = halleyAt(nu), p = scr(c, P), away = K.unit2([p[0] - scr(c, [0, 0, 0])[0], p[1] - scr(c, [0, 0, 0])[1]]);
    const near = clamp((150 - rH(nu)) / 80), L = 30 + 90 * near, cl = live('signal'), op = ws.comet!;
    // the tail points away from the Sun and grows near it
    s += pathEl([p, [p[0] + away[0] * L, p[1] + away[1] * L]], cl, 5, { op: op * .55 }) + pathEl([p, [p[0] + away[0] * L * .6, p[1] + away[1] * L * .6]], cl, 9, { op: op * .35 });
    s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="7" fill="${cl}" stroke="${PG.bg}" stroke-width="2" opacity="${op.toFixed(3)}"/>`;
    if (op > .9) K.mark('comet', cl, 1, PG.surface);
    K.moving('comet', c, K.ringPts(P, [0, 0, 1], 8, 10));
  }
  return s;
}

/* ================= L1: the upper air (km) ================= */
const TILE = 150, H0 = 132;
const DIR: V3 = K.unit([-.7, .45, -.55]);                 // every Orionid arrives along this one direction (parallel paths)
const V = 66;                                             // km/s, true speed
type Met = { o: V3; t0: number; per: number };            // o: where the path crosses 100 km; first passage, repeat
const METS: Met[] = [
  { o: [10, 20, 100], t0: .4, per: 2.9 }, { o: [-60, 60, 100], t0: 1.3, per: 3.4 }, { o: [70, -50, 100], t0: 2.1, per: 3.1 },
  { o: [-20, -80, 100], t0: 2.7, per: 3.7 }, { o: [60, 90, 100], t0: .9, per: 3.3 }, { o: [-90, -10, 100], t0: 1.7, per: 2.7 },
  { o: [100, 20, 100], t0: 2.4, per: 3.9 }, { o: [-40, 110, 100], t0: .2, per: 3.5 },
];
const HERO: V3 = [0, 0, 100];
/** a path point at altitude w */
const atAlt = (o: V3, w: number): V3 => K.add(o, K.mul(DIR, (w - o[2]) / DIR[2]));
/** brightness against altitude: from 120 km, brightest near 100, gone by about 82 */
const glowAt = (w: number) => w > 121 || w < 81 ? 0 : Math.pow(Math.sin(Math.PI * (121 - w) / 40), .8);
type WS1 = { mets?: number; hero?: number; heroStill?: boolean; train?: number; planes?: number; lit?: 'planes'; trainLive?: boolean };
function meteorSVG(c: Cam, o: V3, tl: number, op: number, train = 0, still = false) {
  // tl: seconds since the grain crossed 132 km; it moves at 66 km/s along DIR
  const PG = page(), cl = live('power');
  const sKm = tl * V, wHead = H0 + DIR[2] * sKm;
  let s = '';
  if (train > 0) {
    // the train: excited, ionised air left along the bright stretch, fading over seconds
    const tr = clamp(1 - (tl - .9) / 6) * train; if (tr > .01 && tl > .4) { s += pathEl([scr(c, atAlt(o, 118)), scr(c, atAlt(o, Math.max(84, wHead)))], cl, 2.2 * SW, { op: tr * .55 * op }); }
  }
  const g = glowAt(wHead); if (g <= 0 || op <= 0) return s;
  const head = atAlt(o, wHead), tail = atAlt(o, Math.min(121, wHead + 26)), ph = scr(c, head), pt = scr(c, tail);
  for (let i = 0; i < 4; i++) { const a = scr(c, K.add(head, K.mul(K.sub(tail, head), (i + 1) / 4))), b0 = scr(c, K.add(head, K.mul(K.sub(tail, head), i / 4))); s += pathEl([a, b0], cl, (8 - 1.6 * i) * SW, { op: g * op * (1 - i * .22) }); }
  void pt;
  s += `<circle cx="${f1(ph[0])}" cy="${f1(ph[1])}" r="${f1(7 + 6 * g)}" fill="${cl}" stroke="${PG.bg}" stroke-width="1.5" opacity="${(g * op).toFixed(3)}"/>`;
  if (g * op > .9) K.mark('meteor', cl, 1, PG.bg);
  if (!still) K.moving('meteor', c, [head, tail]);
  return s;
}
function worldL1(c: Cam, t: number, ws: WS1) {
  K.setLOD(c.k);
  let s = K.em(K.stage(-TILE, -TILE, TILE, TILE, 10), c, 'ground');
  // the altitude planes at 80 and 120 km: dashed outlines
  const po = ws.planes ?? .35;
  [80, 120].forEach(w => { const pts = [[-TILE, -TILE, w], [TILE, -TILE, w], [TILE, TILE, w], [-TILE, TILE, w], [-TILE, -TILE, w]].map(q => scr(c, q as V3)); s += pathEl(pts, ws.lit === 'planes' ? accent('air') : col('air', 'shade'), (ws.lit === 'planes' ? 1.8 : 1.3) * SW, { dash: K.DASH, op: Math.max(po, ws.lit === 'planes' ? 1 : 0) }); });
  // the corner posts that carry the planes (to scale)
  [[-TILE, TILE], [TILE, TILE], [TILE, -TILE]].forEach(([u, v]) => { s += pathEl([scr(c, [u, v, 0]), scr(c, [u, v, 125])], col('air', 'shade'), 1.1 * SW, { op: .5 }); });
  const mo = ws.mets ?? .8;
  if (mo > 0) METS.forEach((m, i) => { const tl = ((t - m.t0) % m.per + m.per) % m.per; s += meteorSVG(c, K.add(m.o, [0, 0, 0]), tl - .2, mo, ws.train ?? 0); void i; });
  if (ws.heroStill) s += meteorSVG(c, HERO, (100 - H0) / (DIR[2] * V), 1, 0, true);
  else if ((ws.hero ?? 0) > 0) { const per = 3.2, tl = ((t - .7) % per + per) % per; s += meteorSVG(c, HERO, tl - .2, ws.hero!, ws.train ?? 0); }
  return s;
}
function draw(v: View, t: number) {
  if (v.level === 'L0') return worldL0(v.cam, t, v.ws || {});
  return worldL1(v.cam, t, v.ws || {});
}

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const C = {
  air: () => A(cam(2.0, [0, 0, 95], 520, 500), cam(1.9, [0, 0, 95], 500, 1060)),
  space: () => A(cam(2.6, [0, 0, 0], 640, 560), cam(2.2, [0, 0, 0], 500, 1120)),
  hero: () => A(cam(4.2, [0, 0, 100], 420, 860), cam(3.6, [0, 0, 100], 780, 1390)),
};
const xpScreen = () => scr(C.space(), XP) as [number, number];
const intoAir = () => { const p = xpScreen(), a = C.air(); return { k: a.k * .04, f: a.f, sx: p[0], sy: p[1] }; };
const DIVE = { dive: { src: XP, r1: 20, m: 4, c0px: xpScreen, inA: intoAir } } as any;
const SURF = { surface: { src: XP, r1: 20, m: 4, c0px: xpScreen, inA: intoAir } } as any;
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
const sunRim = (c: Cam): [number, number] => { const p = scr(c, [0, 0, 0]), R = 1.2247 * 9 * c.k * .72; return [p[0] + R, p[1] - R]; };
/** the air's caption anchor: the far corner post at 120 km (still) */
const postTop = (c: Cam): [number, number] => scr(c, [TILE, -TILE, 110]) as [number, number];
const nts0 = { id: 'nts0', text: 'NOT TO SCALE · TIME-LAPSE', phase: 'reveal' as const, at: .2, until: 'keep' as const };
const nts1 = { id: 'nts1', text: 'METEORS ENLARGED · FAR MORE THAN REAL', phase: 'reveal' as const, at: .2, until: 'keep' as const };
const tag = (b: Clock, id: string, t: number) => { const p = A([1824, 940], [K.FR.safe.x0 + 4, 1470]); return K.tagItem(b, id, t, p[0], p[1], A('end', 'start') as any); };

/* ================= the beat library ================= */
const beats: Record<string, BeatDef> = {
  /* 01 the idea, over the night air: meteors at true speed */
  site: {
    acc: 'power', text: 'A shooting star is not a star. It is a speck of comet dust, from a grain of sand to a small pebble.',
    short: 'A shooting star is not a star. It is a speck of comet dust, from a grain of sand to a small pebble.',
    shot: C.air,
    items: [nts1],
    view: (b, t) => {
      const c = b.cam(t);
      return { level: 'L1', cam: c, ws: { mets: .5 + .5 * b.live(t) }, over: tag(b, 'nts1', t), cap: A(capH(postTop(c), 'right', { x: 1180 }), capV(postTop(c), 'top')) };
    },
  },
  /* 02 the comet sheds dust near the Sun (surface to space; TIME-LAPSE) */
  comet: {
    acc: 'signal', text: 'Comet Halley sheds dust each time it swings past the Sun, and the dust spreads out along its orbit.',
    short: 'Comet Halley sheds dust each time it swings past the Sun, and the dust spreads along its orbit.',
    shot: C.space, enter: SURF,
    items: [nts0, { id: 'hal', text: 'COMET HALLEY', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS0 = { comet: b.live(t, .5) * (1 - seg(t, b.readEnd, b.readEnd + .6)), dust: .45 + .4 * b.live(t), streamLive: t > b.settleEnd && t < b.readEnd };
      const p = scr(c, halleyAt(cometNuOf(t)));
      const over = tag(b, 'nts0', t) + (K.FR.vertical ? K.label(b, 'hal', t, p, [p[0] + 40, p[1] - 130], 'start') : K.label(b, 'hal', t, p, [p[0] - 60, p[1] - 120], 'end'));
      const tr = scr(c, halleyAt(-45, 4)) as [number, number];
      return { level: 'L0', cam: c, ws, over, cap: A(capH(tr, 'right', { x: 1180 }), capV(tr, 'top')) };
    },
  },
  /* 03 Earth crosses the stream every October */
  cross: {
    acc: 'water', text: 'Every October, Earth\'s orbit carries it through that dust stream. That is the Orionid meteor shower.',
    short: 'Every October, Earth passes through that dust stream: the Orionid meteor shower.',
    shot: C.space,
    items: [nts0, { id: 'oct', text: 'OCTOBER', at: 1.4 }],
    hand: { text: '66 km/s' },
    view: (b, t) => {
      const c = b.cam(t), ws: WS0 = { dust: .85, streamLive: t > b.settleEnd && t < b.readEnd, lit: 'earth' };
      const p = scr(c, XP);
      const over = tag(b, 'nts0', t) + K.label(b, 'oct', t, p, [p[0] - A(70, 60), p[1] + A(110, 130)], 'end');
      return { level: 'L0', cam: c, ws, over, pay: { pts: [p, [p[0] + 60, p[1] + 40]] }, cap: A(capH([p[0] + 16, p[1] - 12], 'right', { x: 1180 }), capV([p[0] + 10, p[1] - 14], 'top')) };
    },
  },
  /* 04 dive into the air: each grain arrives at 66 km/s */
  entry: {
    acc: 'power', text: 'Each grain hits the thin upper air at about 66 km/s: roughly 240 000 km/h.',
    short: 'Each grain hits the thin upper air at about 66 km/s: roughly 240 000 km/h.',
    shot: C.air, enter: DIVE,
    items: [nts1, { id: 'v66', text: '66 km/s · TRUE SPEED', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), q = scr(c, atAlt(METS[0].o, 126));
      const over = tag(b, 'nts1', t) + (K.FR.vertical ? K.qtyItem(b, 'v66', t, q[0] - 30, q[1] - 40, 'end') : K.qtyItem(b, 'v66', t, q[0] + 30, q[1] - 40, 'start'));
      return { level: 'L1', cam: c, ws: { mets: .5 + .5 * b.live(t) }, over, cap: A(capH(postTop(c), 'right', { x: 1180 }), capV(postTop(c), 'top')) };
    },
  },
  /* 05 the grain meets the air: a magnifier (SCHEMATIC) */
  ram: {
    acc: 'power', text: 'Air molecules crash into the grain so hard that its surface heats up, boils away and is stripped off.',
    short: 'Air molecules crash into it so hard that its surface heats up, boils away and is stripped off.',
    shot: C.hero, reveal: 1.0,
    items: [nts1, { id: 'sch', text: 'SCHEMATIC', phase: 'reveal', at: .9, until: 'keep' }, { id: 'air', text: 'AIR MOLECULES', at: 1.4 }, { id: 'vap', text: 'VAPOUR', at: 2.8 }],
    view: (b, t) => grainView(b, t, 'ram'),
  },
  /* 06 the glow: excited atoms give their energy back as light */
  glow: {
    acc: 'power', text: 'The atoms in that hot cloud, from the grain and from the air, are excited, and give that energy back as light.',
    short: 'The atoms in that hot cloud, from the grain and the air, are excited, and give that energy back as light.',
    shot: C.hero, holdCam: true,
    items: [nts1, { id: 'sch', text: 'SCHEMATIC', until: 'keep' }, { id: 'lit', text: 'LIGHT', at: 1.4 }],
    view: (b, t) => grainView(b, t, 'glow'),
  },
  /* 07 mostly air: about 95 % of the glowing cloud is the air's own atoms */
  mostly: {
    acc: 'power', text: 'In fact about 95 % of that glowing cloud is the air\'s own atoms; the rest is the vaporised grain.',
    shot: C.hero, holdCam: true,
    items: [nts1, { id: 'sch', text: 'SCHEMATIC', until: 'keep' }, { id: 'p95', text: '~95 % AIR', at: 1.4 }],
    view: (b, t) => grainView(b, t, 'mostly'),
  },
  /* 08 the train: a glowing trail of excited, ionised air */
  train: {
    acc: 'air', text: 'A fast meteor can leave a train: a glowing trail of excited, charged air that can last for seconds or more.',
    shot: C.air,
    items: [nts1, { id: 'trn', text: 'TRAIN', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), q = scr(c, atAlt(METS[1].o, 104));
      const over = tag(b, 'nts1', t) + K.label(b, 'trn', t, q, [q[0] - A(110, 90), q[1] - A(90, 110)], 'end');
      return { level: 'L1', cam: c, ws: { mets: .9, train: b.live(t, .6) * (1 - seg(t, b.readEnd, b.readEnd + .8)) }, over, cap: A(capH(postTop(c), 'right', { x: 1180 }), capV(postTop(c), 'top')) };
    },
  },
  /* 09 how high: 80-120 km, burnt up long before the ground */
  height: {
    acc: 'air', text: 'Almost all of this happens 80 to 120 km up. The grain is gone long before it could reach the ground.',
    short: 'Almost all of it happens 80 to 120 km up. The grain is gone long before it could reach the ground.',
    shot: C.air,
    items: [nts1, { id: 'h120', text: '120 km', at: 1.4 }, { id: 'h80', text: '80 km', at: 2.8 }],
    view: (b, t) => {
      const c = b.cam(t), up = b.capUp(t);
      const q1 = scr(c, [TILE, TILE, 120]), q2 = scr(c, [TILE, TILE, 80]);
      const over = tag(b, 'nts1', t) + K.noteItem(b, 'h120', t, q1[0] - 20, q1[1] + 8, 'end') + K.noteItem(b, 'h80', t, q2[0] - 20, q2[1] + 8, 'end');
      return { level: 'L1', cam: c, ws: { mets: .9, lit: up ? 'planes' : undefined }, over, cap: A(capH(postTop(c), 'right', { x: 1180 }), capV(postTop(c), 'top')) };
    },
  },
  /* 10 the radiant: parallel paths, seen from the ground, fan out from one point */
  radiant: {
    acc: 'signal', text: 'The grains all arrive side by side, on parallel paths. Seen from the ground, they seem to fly out of one point.',
    short: 'The grains arrive on parallel paths, so from the ground they seem to fly out of one point.',
    shot: C.air, reveal: 1.0,
    items: [nts1, { id: 'gv', text: 'FROM THE GROUND', phase: 'reveal', at: .9, until: 'keep' }, { id: 'rad', text: 'RADIANT', at: 1.4 }],
    view: (b, t) => skyView(b, t, 'radiant'),
  },
  /* 11 near Orion; the peak night */
  orion: {
    acc: 'signal', text: 'For this shower that point lies near Orion, which gives the Orionids their name. The peak is the night of 21-22 October.',
    short: 'That point lies near Orion, which names the Orionids. The peak is the night of 21-22 October.',
    shot: C.air, holdCam: true,
    items: [nts1, { id: 'gv', text: 'FROM THE GROUND', until: 'keep' }, { id: 'ori', text: 'NEAR ORION', at: 1.4 }],
    view: (b, t) => skyView(b, t, 'orion'),
  },
  /* 12 the rate: 10 to 20 an hour under dark skies */
  rate: {
    acc: 'signal', text: 'Under a dark sky at the peak, you might see about 10 to 20 an hour.',
    shot: C.air, holdCam: true,
    items: [nts1, { id: 'gv', text: 'FROM THE GROUND', until: 'keep' }, { id: 'hr', text: '10–20 AN HOUR', at: 1.4 }],
    view: (b, t) => skyView(b, t, 'rate'),
  },
  /* recap (long cut): each line reopens its part */
  'r-dust': {
    acc: 'signal', text: 'Comet Halley leaves dust along its orbit, and Earth crosses that stream every October.', shot: C.space, enter: SURF,
    items: [nts0],
    view: (b, t) => { const c = b.cam(t); return { level: 'L0', cam: c, ws: { dust: .85, streamLive: b.capUp(t), lit: b.capUp(t) ? 'earth' : undefined }, over: tag(b, 'nts0', t), cap: A(capH(scr(c, XP) as [number, number], 'right', { x: 1180 }), capV(scr(c, XP) as [number, number], 'top')) }; },
  },
  'r-glow': {
    acc: 'power', text: 'Each grain is boiled away by the air, and the excited atoms glow 80 to 120 km up.', shot: C.air, enter: DIVE,
    items: [nts1],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: { mets: 1, lit: b.capUp(t) ? 'planes' : undefined }, over: tag(b, 'nts1', t), cap: A(capH(postTop(c), 'right', { x: 1180 }), capV(postTop(c), 'top')) }; },
  },
  'r-radiant': {
    acc: 'signal', text: 'Their parallel paths seem to fan out from one point near Orion.', shot: C.air,
    items: [nts1],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: { mets: 1 }, over: tag(b, 'nts1', t), cap: A(capH(postTop(c), 'right', { x: 1180 }), capV(postTop(c), 'top')) }; },
  },
  hold: { acc: 'power', text: '', shot: C.air, items: [nts1], view: (b, t) => ({ level: 'L1', cam: b.cam(t), ws: { mets: 1 }, over: tag(b, 'nts1', t) }) },
  'hold-short': { acc: 'signal', text: '', shot: C.air, holdCam: true, items: [nts1], view: (b, t) => ({ level: 'L1', cam: b.cam(t), ws: { mets: 1 }, over: tag(b, 'nts1', t) }) },
};

/* ---------- the grain meeting the air: a magnifier on the hero meteor's head (SCHEMATIC) ---------- */
function grainView(b: Clock, t: number, mode: 'ram' | 'glow' | 'mostly'): View {
  const c = b.cam(t), PG = page();
  // the hero meteor, held at 100 km while the magnifier is open (a still frame of it)
  const head = HERO, src = scr(c, head);
  const d2 = K.unit2([scr(c, K.add(head, DIR))[0] - src[0], scr(c, K.add(head, DIR))[1] - src[1]]);
  const bc = A([620, 470], [520, 1040]), R2 = A(230, 220);
  const tb = mode === 'ram' ? t - b.revealStart : 9, leave = mode === 'ram' ? 0 : 0;
  const end = b.unreveal(t, 1.0) * (mode === 'ram' ? 0 : 1);
  const lit = mode !== 'ram' ? b.live(t, .6) : .25 + .3 * b.live(t, 1);
  const overTop = K.bubble({ src, r1: 18, c: bc, r2: R2, acc: accent('power'), chip: b.txt('sch'), chipA: A(-.6, -2.6), chipOp: b.op('sch', t), chipId: 'sch',
    inner: () => {
      const g = [bc[0] + d2[0] * 20, bc[1] + d2[1] * 20], n = [-d2[1], d2[0]], cl = live('power'), ca = live('air');
      const P = (x: number, y: number) => [g[0] + d2[0] * x + n[0] * y, g[1] + d2[1] * x + n[1] * y];
      let s = '';
      // the glow around the head (excited atoms)
      if (lit > .01) s += `<circle cx="${f1(g[0])}" cy="${f1(g[1])}" r="${f1(70 + 40 * lit)}" fill="${cl}" opacity="${(.12 + .18 * lit).toFixed(3)}"/>` + `<circle cx="${f1(g[0])}" cy="${f1(g[1])}" r="${f1(46 + 20 * lit)}" fill="${cl}" opacity="${(.15 + .25 * lit).toFixed(3)}"/>`;
      // the air ahead, squeezed into a cap (arcs in front of the grain)
      [34, 46, 58].forEach((r, i) => { const arc: number[][] = []; for (let a = -70; a <= 70; a += 5) arc.push(P(Math.cos(a * D2R) * r, Math.sin(a * D2R) * r)); s += pathEl(arc, ca, (2.4 - i * .5) * SW, { op: .9 - i * .2 }); });
      // air molecules streaming at the grain (relative to it), and vapour stripped off behind (pure functions of t)
      for (let i = 0; i < 14; i++) { const ph = ((t * 1.6 + i * .37) % 1), y = ((i * 37) % 90) - 45, x = 150 - 110 * ph; if (Math.abs(y) < 20 + (x - 30) * .6 || x > 30) { const q = P(x, y * (x > 40 ? 1 : .6)); s += `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="3.4" fill="${ca}"/>`; } }
      K.mark('air-molecules', ca, 1, PG.surface);
      for (let i = 0; i < 16; i++) { const ph = ((t * 1.1 + i * .29) % 1), y = (((i * 53) % 60) - 30) * (.4 + ph), x = -30 - 150 * ph, q = P(x, y); s += `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(3.2 - 2 * ph)}" fill="${cl}" opacity="${(1 - ph).toFixed(3)}"/>`; }
      K.mark('vapour', cl, 1, PG.surface);
      // the grain: an irregular rock
      const rock: number[][] = []; for (let i = 0; i < 11; i++) { const a = i / 11 * 2 * Math.PI, r = 24 * (1 + .18 * Math.sin(i * 2.3) + .1 * Math.cos(i * 4.1)); rock.push([g[0] + Math.cos(a) * r, g[1] + Math.sin(a) * r]); }
      s += `<path d="${K.pth(rock, true)}" fill="${col('structure', 'mid')}" stroke="${col('structure', 'stroke')}" stroke-width="2.4"/>`;
      return s;
    } }, tb - .15, leave + end * 0);
  let over = '';
  const g = [bc[0] + d2[0] * 20, bc[1] + d2[1] * 20], n = [-d2[1], d2[0]];
  const P = (x: number, y: number) => [g[0] + d2[0] * x + n[0] * y, g[1] + d2[1] * x + n[1] * y];
  if (mode === 'ram') {
    // AIR MOLECULES on the molecules ahead of the grain, VAPOUR on the wisps behind it
    const pa = P(95, 0), pv = P(-100, 0), side = (q: number[]) => q[0] < bc[0] ? -1 : 1;
    over += K.label(b, 'air', t, pa, A([bc[0] - R2 * .6, bc[1] - R2 - 34], [pa[0] + side(pa) * 30, bc[1] + R2 + 70]), A('end', side(pa) < 0 ? 'end' : 'start') as any);
    over += K.label(b, 'vap', t, pv, A([bc[0] + side(pv) * (R2 + 50), pv[1] - 30], [pv[0] + side(pv) * 30, bc[1] - R2 - 40]), side(pv) < 0 ? 'end' : 'start');
  } else if (mode === 'glow') {
    // LIGHT on the halo's edge
    const pl = P(-20, -78);
    over += K.label(b, 'lit', t, pl, A([bc[0] + R2 + 50, pl[1]], [pl[0] + 40, bc[1] - R2 - 40]), 'start');
  } else {
    const pl = P(40, -70);
    over += K.FR.vertical ? K.qtyItem(b, 'p95', t, bc[0] + 60, bc[1] - R2 - 40, 'start') : K.qtyItem(b, 'p95', t, bc[0] + R2 * .3, bc[1] - R2 - 34, 'start');
    void pl;
  }
  over += tag(b, 'nts1', t);
  return { level: 'L1', cam: c, ws: { mets: 0, heroStill: true }, over, overTop, cap: A(capH([bc[0] + R2, bc[1]], 'right', { x: 1180 }), capV([bc[0], bc[1] - R2], 'top')) };
}

/* ---------- the view from the ground: a magnifier, the sky with its radiant ---------- */
const STARS = (() => { const R = K.rng(11), o: number[][] = []; for (let i = 0; i < 26; i++) o.push([R() * 2 - 1, R() * 2 - 1, R()]); return o; })();
function skyView(b: Clock, t: number, mode: 'radiant' | 'orion' | 'rate'): View {
  const c = b.cam(t), PG = page();
  const ground = scr(c, [-60, 80, 0]);
  const bc = A([1240, 500], [540, 1080]), R2 = A(270, 240), rp = [bc[0] - R2 * .2, bc[1] - R2 * .25];
  const tb = mode === 'radiant' ? t - b.revealStart : 9;
  const overTop = K.bubble({ src: ground, r1: 16, c: bc, r2: R2, acc: accent('signal'), chip: b.txt('gv'), chipA: A(-.7, -.7), chipOp: b.op('gv', t), chipId: 'gv',
    inner: () => {
      let s = `<circle cx="${f1(bc[0])}" cy="${f1(bc[1])}" r="${f1(R2)}" fill="${col('signal', 'body')}"/>`;
      STARS.forEach(st => { const x = bc[0] + st[0] * R2 * .9, y = bc[1] + st[1] * R2 * .9; s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(1.2 + 1.6 * st[2])}" fill="${col('signal', 'glint')}" opacity=".8"/>`; });
      // streaks: each starts a little way out from the radiant and runs outward (perspective of parallel paths)
      const cl = K.markOn('power', col('signal', 'body'));
      for (let i = 0; i < 14; i++) {
        const per = 1.6 + (i % 4) * .35, ph = ((t + i * .61) % per) / per; if (ph > .4) continue;
        const k = ph / .4, a = i * 2.4 + .3, r0 = 34 + (i % 3) * 26, L = 90 + (i % 2) * 50;
        const ux = Math.cos(a), uy = Math.sin(a), h = r0 + L * k;
        s += pathEl([[rp[0] + ux * (h - 60), rp[1] + uy * (h - 60)], [rp[0] + ux * h, rp[1] + uy * h]], cl, 4.2, { op: Math.sin(Math.PI * k) });
      }
      K.mark('sky-meteors', cl, 1, col('signal', 'body'));
      // the radiant: a small ring, and faint guide lines back to it
      s += `<circle cx="${f1(rp[0])}" cy="${f1(rp[1])}" r="9" fill="none" stroke="${cl}" stroke-width="2.4"/>`;
      return s;
    } }, tb - .15, 0);
  let over = tag(b, 'nts1', t);
  // in the air: the paths are parallel
  if (mode === 'radiant') over += K.label(b, 'rad', t, [rp[0] - 8, rp[1] + 8], [bc[0] - A(R2 * .55, 40), bc[1] + R2 + A(60, 80)], 'end');
  if (mode === 'orion') over += K.tagItem(b, 'ori', t, bc[0], bc[1] + R2 + A(60, 80), 'middle');
  if (mode === 'rate') over += K.qtyItem(b, 'hr', t, bc[0], bc[1] + R2 + A(60, 80), 'middle');
  void PG;
  return { level: 'L1', cam: c, ws: { mets: 1 }, over, overTop, cap: A(capH([bc[0] - R2, bc[1]], 'left', { x: 150 }), capV([bc[0], bc[1] - R2], 'top')) };
}

const world: K.World = { slug: 'orionid-meteors', title: 'How shooting stars *glow*', beats, draw, setup };
export default world;
