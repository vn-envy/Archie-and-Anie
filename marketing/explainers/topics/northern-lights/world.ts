/* How the northern lights glow: ONE world, opened in place, and its beat library.
 * Levels: L0 the Sun-Earth line (a section through the noon-midnight plane; Earth and its field to scale, the Sun NOT
 * TO SCALE behind a scale break); L1 the same Earth up close, its north polar cap and the auroral oval; L2 a 300 km
 * tile of northern land under the oval and the sky above it (true proportions, km); L3 one oxygen atom, a SCHEMATIC in
 * a magnifier bubble over the curtain. space.ts draws L0 / L1, sky.ts draws L2 / L3. Every number is in script.md.
 * long.ts and short.ts pick beats from this library; the kit times them (pacing.ts). */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
import * as S from './space';
import * as Y from './sky';
const { add, mul, scr, clamp, seg, lerp, inOut, f1, col, live, accent, page, A } = K;
const REST = .35;
/** a cut may leave an item out of a beat (BeatRef items): draw it only when it is scheduled */
const has = (b: Clock, id: string) => !!b.items[id];

/* ================= physics keyed to the cut's beats (setup) ================= */
type Seg = { t0: number; t1: number; x0: number; x1: number };
let CLOUD: Seg[] = [], CLOUD_FADE = { a: 1e9, b: 1e9 }, CLOUD_ON = 1e9;
let R2: Seg[] = [];                       // the recap's second cloud
let OPEN = (_t: number) => 0, STRETCH = (_t: number) => .35, SNAP = 1e9, R0 = (_t: number) => S.MP0, SHIFT = (_t: number) => 0;
let RSNAP = 1e9, RSTRETCH = (_t: number) => .35;
const rOf = (x: number) => 1.4 + Math.max(0, S.SUN_X - S.SUN_R - x) * .3;       // the cloud widens as it travels
const X_NOSE = 15.2;
function segX(L: Seg[], t: number) {
  if (!L.length || t < L[0].t0) return null;
  for (let i = L.length - 1; i >= 0; i--) if (t >= L[i].t0) { const s = L[i]; return lerp(s.x0, s.x1, inOut(seg(t, s.t0, s.t1))); }
  return null;
}
function cloudAt(t: number): S.CmeO | null {
  const x = segX(CLOUD, t);
  if (x === null) return null;
  const op = seg(t, CLOUD_ON, CLOUD_ON + .5) * (1 - seg(t, CLOUD_FADE.a, CLOUD_FADE.b));
  return { x, r: rOf(Math.max(x, 4)), op, t };
}
function setup(T: Timeline) {
  const f = (id: string) => T.beats.find(b => b.id === id);
  const cm = f('cme'), cr = f('cross'), sh = f('shield'), lk = f('link'), tl = f('tail'), st = f('storm');
  CLOUD = []; CLOUD_ON = 1e9; CLOUD_FADE = { a: 1e9, b: 1e9 };
  if (cm) {
    const x0 = S.SUN_X - S.SUN_R - .4;
    CLOUD_ON = cm.settleEnd;
    CLOUD.push({ t0: cm.settleEnd, t1: cm.readEnd, x0, x1: 21 });
    const arrive = cr ? cr.readEnd - .4 : sh ? sh.moveEnd : cm.b;
    CLOUD.push({ t0: cr ? cr.settleEnd : cm.readEnd, t1: arrive, x0: 21, x1: X_NOSE });
    const leave = lk ? lk.readEnd : sh ? sh.readEnd : arrive + 4;
    // the cloud is turned aside, never drawn over Earth: it fades where it stands, outside the magnetopause
    CLOUD.push({ t0: leave, t1: leave + 1.6, x0: X_NOSE, x1: X_NOSE + .6 });
    CLOUD_FADE = { a: leave, b: leave + 1.4 };
    // the cloud presses the magnetopause in while it pushes on it
    R0 = t => S.MP0 - 1.4 * seg(t, arrive - 1.2, arrive) * (1 - seg(t, leave, leave + 2.5));
  } else R0 = () => S.MP0;
  // the joined field line closes again as the tail snaps (SNAP is set just below; the closure reads it when drawn)
  OPEN = lk ? (t => seg(t, lk.at('join') - .6, lk.at('join') + .6) * (tl ? 1 - seg(t, SNAP - .6, SNAP) : 1)) : (() => 0);
  if (tl) {
    // the stretch runs as MAGNETOTAIL arrives; the snap is the beat's ACTION (K.action below): it starts 1.2 s after
    // SNAPS BACK has appeared (or, in a cut without that label, 1.6 s after MAGNETOTAIL), so the viewer reads, then watches
    const a = tl.settleEnd + .3, b = tl.at('tail') + .6; SNAP = tl.items.snap ? tl.at('snap') + 1.2 : tl.at('tail') + 1.6;
    STRETCH = t => .35 + 1.65 * inOut(seg(t, a, b)) * (1 - inOut(seg(t, SNAP, SNAP + .45)));
  } else { SNAP = 1e9; STRETCH = () => .35; }
  SHIFT = st ? (t => 10 * inOut(seg(t, st.at('g2') - 1.6, st.at('g2') - .1))) : (() => 0);
  // the recap replays the storm cloud and the snap, briefly
  const rs = f('r-sun'), rf = f('r-field');
  R2 = rs ? [{ t0: rs.settleEnd, t1: rs.readEnd + .6, x0: S.SUN_X - S.SUN_R - .4, x1: 21 }] : [];
  if (rf) { const a = rf.settleEnd + .2, b = rf.textAt + 1.6; RSNAP = b + .2; RSTRETCH = t => .35 + 1.5 * inOut(seg(t, a, b)) * (1 - inOut(seg(t, RSNAP, RSNAP + .45))); }
  else { RSNAP = 1e9; RSTRETCH = () => .35; }
}

/* ================= the space scene (L0, L1) ================= */
type SpO = {
  t: number; sun?: number; cloud?: S.CmeO | null; wind?: { op: number; live?: boolean; z?: number[] }; field?: Partial<S.FieldO> & { op: number };
  mp?: number; earth?: S.EarthO; oval?: { op: number; live?: boolean; e?: number; rMax?: number }; tailE?: { op: number; t0: number }; brk?: number; extra?: (c: Cam) => string;
};
function space(c: Cam, o: SpO) {
  const t = o.t, r0 = R0(t);
  K.setLOD(Math.min(c.k, 60));
  let s = '';
  if ((o.sun ?? 0) > 0) s += S.sun(c, t, o.sun);
  if ((o.brk ?? 0) > 0) {
    // the Sun-Earth line, broken: the real gap is 150 million km
    const a = scr(c, S.PL(S.SUN_X - S.SUN_R - .3, 0)), m = scr(c, S.PL(24.5, 0)), e = scr(c, S.PL(r0 + .3, 0)), mu = page().muted;
    s += `<g opacity="${o.brk!.toFixed(3)}">` + K.path([a, [m[0] - 9, m[1]]], mu, 1.4, { dash: '2 6' }) + K.path([[m[0] + 9, m[1]], e], mu, 1.4, { dash: '2 6' }) + K.scaleBreak(m, [1, 0], 13) + `</g>`;
  }
  if (o.wind) s += S.wind(c, t, { ...o.wind, r0, x0: (o.sun ?? 0) > 0 ? undefined : 64 });
  if ((o.mp ?? 0) > 0) { const m = S.mpPts(r0); s += K.path(m.n.map(q => scr(c, q)), page().muted, 1.5, { op: o.mp! * .7 }) + K.path(m.s.map(q => scr(c, q)), page().muted, 1.5, { op: o.mp! * .7 }); }
  s += S.earth(c, t, o.earth || { lat: [0] });
  if (o.field) s += S.drawField(c, { t, stretch: STRETCH(t), open: OPEN(t), ...o.field });
  if (o.oval) s += S.ovalLines(c, t, { op: o.oval.op, live: o.oval.live, shift: SHIFT(t), e: o.oval.e, rMax: o.oval.rMax });
  if (o.tailE && o.tailE.op > 0) s += tailElectrons(c, t, o.tailE.op, o.field?.stretch ?? STRETCH(t));
  if (o.cloud) s += S.cme(c, o.cloud);
  if (o.extra) s += o.extra(c);
  return s;
}
/** electrons fired from the snapping tail along the night-side shells to both polar caps */
function tailElectrons(c: Cam, t: number, op: number, stretch: number) {
  const paths: number[][][] = [];
  [5.0, 7.2].forEach(L => {
    const pts = S.dipoleLine(L, -1, stretch * (L >= 5 ? 1 : .5)), mid = Math.floor(pts.length / 2);
    const north = pts.slice(mid), south = pts.slice(0, mid + 1).reverse();
    [north, south].forEach(h => { const vis = h.filter(q => !S.behindDisc(q)).map(q => scr(c, q)); if (vis.length > 1) paths.push(vis); });
  });
  return S.electrons(paths, t, op, 1.1);
}

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const C = {
  space: () => A(cam(17, S.PL(16, 0), 820, 600), cam(26, S.PL(30, 0), 330, 1000)),
  /** 9:16: the phone pans with the cloud, from the Sun toward Earth */
  cross: () => A(cam(17, S.PL(16, 0), 820, 600), cam(17, S.PL(14, 0), 540, 1000)),
  /** 9:16: Earth's centre at x 780, clear of the platforms' button column; the cloud runs off the left edge */
  shield: () => A(cam(28, S.PL(4, 0), 1000, 560), cam(37, S.PL(4, 0), 599, 1000)),
  tail: () => A(cam(21, S.PL(-12, 0), 960, 570), cam(26, S.PL(-10, 0), 560, 1000)),
  globe: () => A(cam(380, [0, 0, 1], 1240, 650), cam(560, [0, 0, 1], 540, 930)),
  /** 9:16: the tile a little smaller and higher, so the clouds sit above the platforms' caption zone (y < 1497) */
  sky: () => A(cam(1.12, [0, 0, 150], 600, 560), cam(1.45, [0, 0, 150], 560, 1185)),
  atom: () => A(cam(1.0, [0, 0, 150], 420, 560), cam(1.12, [0, 0, 150], 380, 1115)),
  edge: () => A(cam(1.55, [-20, -40, 150], 640, 520), cam(1.85, [-20, -40, 150], 540, 980)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
/* caption anchors in the space beats, each on its subject and BELOW the plate (the plate sits under the header), so
 * the leader runs down to the thing it names and never ends under the plate's own text:
 * a point on the magnetopause's north flank, th degrees round from the nose, and Earth's north pole */
const mpFlank = (t: number, thDeg: number): V3 => {
  const th = thDeg * Math.PI / 180, r = R0(t) * Math.pow(2 / (1 + Math.cos(th)), S.MPA);
  return S.PL(r * Math.cos(th), r * Math.sin(th));
};
const POLE_N: V3 = [0, 0, 1.06];
/** the Sun's upper Earth-facing limb (the caption of the beat that starts there points at it) */
const sunLimb = (c: Cam): [number, number] => { const p = scr(c, S.PL(S.SUN_X, 0)), R = 1.2247 * S.SUN_R * c.k; return [p[0] + R * .64, p[1] - R * .77]; };
/** the cloud is drawn about 5 Earth radii across beside Earth's to-scale field; a real one near Earth is millions of km
 *  across: CLOUD NOT TO SCALE stays up while it is beside the field (beats shield and link) */
function cloudTag(b: Clock, t: number, c: Cam) {
  if (!has(b, 'ntsc')) return '';
  const p = A([K.FR.safe.x0 + 4, 900], [K.FR.safe.x1 - 4, 1440]);
  void c;
  return K.tagItem(b, 'ntsc', t, p[0], p[1], A('start', 'end') as any);
}
const TOP = 1;   // capH({ y: TOP }) with side 'up': the plate's bottom wants y = 1, so it is clamped up under the header

/* the oval's midnight point (where the dive to the sky tile goes in) */
const OVAL_IN = () => S.geo(S.ovalLat(180, SHIFT(1e9)), 180, 1.01);
const skyPaint = (t: number, o: Omit<Partial<Y.SkyO>, 'glow'> & { glow?: Partial<Y.Glow> } = {}) => (c: Cam) =>
  Y.sky(c, { t, ruler: 1, field: REST, e: REST, ...o, glow: { op: 1, green: REST, red: REST, fringe: REST, t, ...(o.glow || {}) } });
const restSpace = (t: number): SpO => ({ t, sun: 1, brk: 1, wind: { op: REST, z: [-8, -4.5, -1.2, 1.2, 4.5, 8] }, field: { op: REST }, mp: 1, cloud: cloudAt(t), earth: { lat: [0], night: 1 } });

/* ================= the magnifier bubbles over the curtain (beats atom, red) ================= */
const LOW_Z = 150, HIGH_Z = 380, SRC_S = .18;
/* 9:16: every bubble stays left of x 900 (the platforms' buttons), the high one below the caption band with room for
 * its TIME-LAPSE tag above it, the low one under it with BUMPED: NO LIGHT inside the text-safe area */
const BUB = () => A({ low: { c: [860, 480], r: 210 }, high: { c: [860, 300], r: 148 }, low2: { c: [860, 660], r: 148 } },
  { low: { c: [740, 1080], r: 160 }, high: { c: [760, 905], r: 112 }, low2: { c: [760, 1248], r: 112 } });
const srcPt = (c: Cam, z: number, t: number) => scr(c, Y.at(SRC_S, z, t));

/* ================= the beat library ================= */
const beats: Record<string, BeatDef> = {
  /* 01 the sky: the curtain over the land, 100 km and more up, far above the clouds */
  sky: {
    extra: 1.0, acc: 'signal', text: 'The northern lights are not in the clouds. They are thin air glowing high above them, from 100 km up.',
    short: 'The northern lights are thin air glowing, 100 km and more above the ground.',
    shot: C.sky,
    items: [{ id: 'clouds', text: 'CLOUDS', at: 1.4 }, { id: 'alt', text: '100 km', at: 2.6 }],
    view: (b, t) => {
      const c = b.cam(t), on = b.live(t);
      const paint = skyPaint(t, { glow: { green: REST + (1 - REST) * on, red: REST + (1 - REST) * on, fringe: REST + (1 - REST) * on } });
      const cl = scr(c, [46, 18, 9]);
      // 9:16: CLOUDS below-left of the cloud bank, inside the text-safe area
      let over = K.label(b, 'clouds', t, cl, A([cl[0] + 150, cl[1] + 40], [cl[0] - 90, cl[1] + 22]), A('start', 'end') as any);
      over += K.dimItem(b, 'alt', t, Y.RULER, add(Y.RULER, [0, 0, 100]), [1, -1, 0], c, { anchor: 'end', lx: -18, ly: 8 });
      const ca = scr(c, Y.at(.9, 260, t));
      return { level: 'L2', cam: c, ws: { paint }, over, cap: A(capH(ca, 'right', { x: 1110 }), capV(scr(c, Y.at(0, 440, t)), 'top')) } as any;
    },
  },
  /* 02 the storm cloud leaves the Sun (NOT TO SCALE) */
  cme: {
    extra: 1.0, acc: 'power', text: 'The Sun always blows a wind of charged gas. A storm hurls out billions of tonnes more, with its own magnetic field.',
    short: 'A storm on the Sun hurls out billions of tonnes of charged gas, with its own magnetic field.',
    shot: C.space, enter: { surface: { src: [0, 0, 0], r1: 34, m: 1, c0px: () => scr(C.space(), [0, 0, 0]) as [number, number], inA: () => { const p = scr(C.space(), [0, 0, 0]), s = C.sky(); return { k: s.k * .06, f: s.f, sx: p[0], sy: p[1] }; } } as any },
    items: [{ id: 'nts', text: 'NOT TO SCALE', phase: 'reveal', at: .3, until: 'keep' }, { id: 'wind', text: 'SOLAR WIND', at: 1.4 }, { id: 'cmel', text: 'CORONAL MASS EJECTION', at: 2.8 }],
    view: (b, t) => {
      const c = b.cam(t), o = restSpace(t);
      if (o.cloud) o.cloud.live = b.settled(t) && t < b.readEnd;
      const paint = (cc: Cam) => space(cc, o);
      const cl = o.cloud ? scr(c, S.PL(o.cloud.x, -o.cloud.r * .7)) : scr(c, S.PL(26, 0)), lp = scr(c, S.PL(22, -rOf(22) - 2.6));
      let over = K.label(b, 'cmel', t, cl, [lp[0], lp[1]], 'middle');
      // the steady wind: the streamline above the Sun-Earth line, between the cloud and Earth (the long cut names it)
      if (has(b, 'wind')) { const wp = scr(c, S.PL(11, 8)); over += K.label(b, 'wind', t, wp, [wp[0] + 90, wp[1] - 80], 'start'); }
      const np = A([1700, 200], [K.FR.safe.x1 - 4, 1440]);
      over += K.tagItem(b, 'nts', t, np[0], np[1], A('middle', 'end') as any);
      return { level: 'L0', cam: c, ws: { paint }, over, cap: A(capH(sunLimb(c), 'up', { gap: 60 }), capV(sunLimb(c), 'top')) } as any;
    },
  },
  /* 03 the crossing: 150 million km; the fastest clouds take about 15 hours */
  cross: {
    extra: 1.0, acc: 'power', text: 'The cloud crosses 150 million km of space. The fastest reach Earth in about 15 hours; slower ones take days.',
    short: 'It takes 15 hours to several days to cross 150 million km.',
    shot: C.cross,
    items: [{ id: 'nts', text: 'NOT TO SCALE', until: 'beat' }, { id: 'dist', text: '150 million km', at: 1.4 }, { id: 'spd', text: '250–3 000 km/s', at: 2.8 }],
    view: (b, t) => {
      const c = b.cam(t), o = restSpace(t);
      if (o.cloud) o.cloud.live = b.settled(t) && t < b.readEnd;
      const paint = (cc: Cam) => space(cc, o);
      const m = scr(c, S.PL(24.5, 0));
      let over = has(b, 'dist') ? K.noteItem(b, 'dist', t, m[0], m[1] + A(250, 290), 'middle') + K.hair([m[0], m[1] + 16], [m[0], m[1] + A(222, 262)], b.op('dist', t)) : '';
      const sp2 = scr(c, S.PL(X_NOSE, -rOf(X_NOSE) - 2.2));
      over += K.qtyItem(b, 'spd', t, sp2[0], sp2[1], 'middle');
      const np = A([1700, 200], [K.FR.safe.x1 - 4, 1440]);
      over += K.tagItem(b, 'nts', t, np[0], np[1], A('middle', 'end') as any);
      // the caption names the crossing: its leader lands on the broken Sun-Earth line, at the scale break
      return { level: 'L0', cam: c, ws: { paint }, over, cap: A(capH([m[0], m[1] - 14], 'up', { gap: 60 }), capV([m[0], m[1] - 14], 'top')) } as any;
    },
  },
  /* 04 the shield: the field meets the gas about 10 Earth radii out and turns it aside (to scale) */
  shield: {
    extra: 1.0, acc: 'structure', text: 'Earth\'s magnetic field is a shield. About 60 000 km out, it meets the gas and turns most of it aside.',
    short: 'Earth\'s magnetic field is a shield. About 60 000 km out, it turns most gas aside.',
    shot: C.shield,
    items: [{ id: 'ntsc', text: 'CLOUD NOT TO SCALE', phase: 'reveal', at: .3, until: 'keep' }, { id: 'field', text: 'MAGNETIC FIELD', at: 1.4 }, { id: 'r60', text: '~60 000 km', at: 2.8 }],
    view: (b, t) => {
      const c = b.cam(t), on = b.live(t), o = restSpace(t);
      o.sun = 0; o.brk = 0; o.wind = { op: REST + (1 - REST) * on, live: on > .5, z: [-15, -11.5, -8, -4.5, -1.2, 1.2, 4.5, 8, 11.5, 15] };
      o.field = { op: REST + (1 - REST) * on, live: on > .5 };
      const paint = (cc: Cam) => space(cc, o);
      const fp = scr(c, A(S.PL(-4.2, 3.85), S.PL(2.6, -3.2)));
      let over = K.label(b, 'field', t, fp, A([fp[0] + 160, fp[1] - 150], [fp[0], fp[1] + 150]), A('start', 'middle') as any);
      const zd = A(-7.6, -9);
      over += K.dimItem(b, 'r60', t, S.PL(0, zd), S.PL(R0(t), zd), [0, 0, 1], c, { ly: 34 });
      over += cloudTag(b, t, c);
      return { level: 'L0', cam: c, ws: { paint }, over, cap: A(capH(scr(c, mpFlank(t, 20)), 'up', { y: TOP, shift: -120 }), capV(scr(c, mpFlank(t, 35)), 'top')) } as any;
    },
  },
  /* 05 the door: the cloud's field points south, the fields join at the nose, energy pours in over the poles */
  link: {
    extra: 1.0, acc: 'structure', text: 'But when the cloud\'s own field points south, against Earth\'s, the two fields join, and energy pours in.',
    short: 'But if the cloud\'s field points south, against Earth\'s, the fields join and energy pours in.',
    shot: C.shield,
    items: [{ id: 'ntsc', text: 'CLOUD NOT TO SCALE', phase: 'reveal', until: 'beat' }, { id: 'south', text: 'ITS FIELD: SOUTH', at: 1.4 }, { id: 'join', text: 'FIELDS JOIN', at: 2.8 }],
    view: (b, t) => {
      const c = b.cam(t), on = b.live(t), o = restSpace(t);
      o.sun = 0; o.brk = 0; o.wind = { op: REST, z: [-15, -11.5, -8, -4.5, -1.2, 1.2, 4.5, 8, 11.5, 15] };
      o.field = { op: REST + (1 - REST) * on, live: t > b.at('join') - .6 && t < b.readEnd };
      if (o.cloud) { o.cloud.south = seg(t, b.at('south') - .7, b.at('south') - .1) * (1 - seg(t, b.readEnd, b.readEnd + .5)); o.cloud.live = b.settled(t) && t < b.readEnd; }
      const flow = seg(t, b.at('join') - .2, b.at('join') + .6) * (1 - seg(t, b.readEnd, b.readEnd + .6));
      const north = seg(t, b.at('south') - .7, b.at('south') - .1) * (1 - seg(t, b.readEnd, b.readEnd + .5));
      o.extra = cc => energyIn(cc, t, flow) + earthArrow(cc, north, t);
      const paint = (cc: Cam) => space(cc, o);
      const cl = o.cloud ? scr(c, S.PL(o.cloud.x, 0)) : scr(c, S.PL(X_NOSE, 0)), rr = o.cloud ? 1.2247 * o.cloud.r * c.k : 60;
      let over = K.label(b, 'south', t, [cl[0], cl[1] + rr * .55], [cl[0], cl[1] + rr + A(150, 120)], 'middle');
      const jp = scr(c, S.PL(R0(t), 0));
      over += K.label(b, 'join', t, jp, [jp[0], jp[1] + A(150, 220)], 'middle');
      over += cloudTag(b, t, c);
      return { level: 'L0', cam: c, ws: { paint }, over, cap: A(capH(scr(c, mpFlank(t, 20)), 'up', { y: TOP, shift: -120 }), capV(scr(c, mpFlank(t, 35)), 'top')) } as any;
    },
  },
  /* 06 the tail: stretched on the night side, it snaps back and fires electrons toward both poles */
  tail: {
    extra: 1.0, acc: 'structure', text: 'The energy stretches the field\'s night-side tail even longer. When it snaps back, it fires electrons toward the poles.',
    short: 'That energy stretches the night-side tail even longer. When it snaps back, it fires electrons at the poles.',
    shot: C.tail,
    items: [{ id: 'tail', text: 'MAGNETOTAIL', at: 1.4 }, { id: 'snap', text: 'SNAPS BACK', at: 2.8 }],
    view: (b, t) => {
      const c = b.cam(t), on = b.live(t), o = restSpace(t);
      o.sun = 0; o.brk = 0; o.wind = { op: REST, z: [-15, -11.5, -8, -4.5, 4.5, 8, 11.5, 15] };
      o.field = { op: REST + (1 - REST) * on, live: on > .5 && t < b.readEnd };
      o.tailE = { op: seg(t, SNAP, SNAP + .3) * (1 - seg(t, b.readEnd + .4, b.b)), t0: SNAP };
      const paint = (cc: Cam) => space(cc, o);
      // the snap is the beat's action: no label may arrive while it runs or in the second before it (QA)
      if (t >= SNAP - .05 && t <= SNAP + .55) K.action('snap', c, [S.PL(-2, 7), S.PL(-40, -7)]);
      const tp = scr(c, A(S.PL(-24, 6.2), S.PL(-16, -5.6)));
      let over = K.label(b, 'tail', t, tp, [tp[0], tp[1] + A(-150, 240)], 'middle');
      const sp = scr(c, S.PL(-9, 0));
      if (has(b, 'snap')) over += K.label(b, 'snap', t, sp, [sp[0], sp[1] + A(230, 260)], 'middle');
      return { level: 'L0', cam: c, ws: { paint }, over, cap: A(capH(scr(c, POLE_N), 'up', { y: TOP, shift: -260 }), capV(scr(c, POLE_N), 'top')) } as any;
    },
  },
  /* 07 the oval: the electrons pour down into a ring round the magnetic pole (L1, the same Earth up close) */
  oval: {
    extra: 1.0, acc: 'signal', text: 'The electrons pour down the field lines into a ring around each magnetic pole: the auroral oval.',
    short: 'They pour down into a ring around each magnetic pole: the auroral oval.',
    shot: C.globe, enter: { dive: { src: S.geo(68, 180, 1.0), r1: 40, m: 6 } },
    items: [{ id: 'ring', text: 'AURORAL OVAL', at: 1.4 }, { id: 'lat', text: '~65–75° MAGNETIC LAT.', at: 2.8 }],
    view: (b, t) => globeView(b, t, { ring: true }),
  },
  /* 08 a stronger storm widens the ring toward the equator (to about 55 deg in a moderate storm) */
  storm: {
    extra: 1.0, acc: 'signal', text: 'A stronger storm pushes the ring toward the equator, so the lights reach places that rarely see them.',
    short: 'A stronger storm pushes the ring toward the equator, so the lights reach farther south.',
    shot: C.globe,
    items: [{ id: 'g2', text: 'STORM: ~55° MAGNETIC LAT.', at: 1.4 }],
    view: (b, t) => globeView(b, t, { storm: true }),
  },
  /* 09 one hit: an oxygen atom lifted, and in about a second, green light (dive into the sky; bubble over the curtain).
   * The hit and the green light repeat while the caption is read; the first time is keyed to the labels. */
  atom: {
    extra: 1.0, acc: 'signal', text: 'A hit lifts an oxygen atom\'s electron to a higher level. Within a second it drops down a level, giving off green light.',
    short: 'A hit lifts an oxygen atom\'s electron. Within a second it drops a level, giving off green light.',
    shot: C.atom, reveal: 1.0,
    enter: { dive: { src: [0, 0, 0], r1: 40, m: 1, c0px: () => scr(C.globe(), OVAL_IN()) as [number, number], inA: () => { const p = scr(C.globe(), OVAL_IN()), s = C.atom(); return { k: s.k * .1, f: s.f, sx: p[0], sy: p[1] }; } } as any },
    items: [{ id: 'schem', text: 'SCHEMATIC', phase: 'reveal', at: .7 }, { id: 'ex', text: 'LIFTED', at: 1.4 }, { id: 'gl', text: 'GREEN · 557.7 nm', at: 2.8 }],
    view: (b, t) => {
      const c = b.cam(t), B = BUB().low, h0 = b.at('ex') - .35, g0 = b.at('gl') - .45, P = 4.2;
      const n = Math.max(0, Math.floor((t - h0) / P)), hit = h0 + n * P, green = hit + Math.min(.85, g0 - h0);
      const paint = skyPaint(t, { e: REST + (1 - REST) * b.live(t), glow: { green: REST + (1 - REST) * b.live(t) } });
      const src = srcPt(c, LOW_Z, t);
      let overTop = K.bubble({ src, r1: 24, c: B.c, r2: B.r, acc: accent('signal'), chip: b.txt('schem'), chipA: A(1.25, 1.2), chipOp: b.op('schem', t), chipId: 'schem',
        inner: () => Y.atom(B.c, B.r, t, { hit, green, bump: green + 2.2 }) }, t - b.revealStart, 0);
      const k = B.r / 172, ae = Y.atomPt(B.c, B.r, t, 2);
      // 9:16: LIFTED sits just above its electron, the green plate a row higher, both left of the caption's leader
      // (which drops to the bubble's upper right rim)
      // (16:9 too: LIFTED above the bubble's rim, on a vertical leader from the electron it names)
      overTop += K.label(b, 'ex', t, ae, A([ae[0] - 20, B.c[1] - B.r - 34], [ae[0] - 20, B.c[1] - B.r - 44]), 'middle');
      // one qtyItem call (A() evaluates both its arguments, and each call registers its text box for QA)
      const gp = A([B.c[0] + B.r * .42, B.c[1] - B.r * .86], [B.c[0] + B.r * .58, B.c[1] - B.r - 128]);
      overTop += K.qtyItem(b, 'gl', t, gp[0], gp[1], A('start', 'end') as any);
      void k;
      return { level: 'L2', cam: c, ws: { paint }, overTop, cap: A(capH([B.c[0] + B.r, B.c[1] + 40], 'right', { gap: 40 }), capV([B.c[0] + B.r * .72, B.c[1] - B.r * .7], 'top')) } as any;
    },
  },
  /* 10 red: the middle level takes over a minute; low down a collision empties it first, so red glows only up high.
   * Two bubbles: high (380 km, alone, TIME-LAPSE) and low (150 km, crowded, the green beat's bubble moved down) */
  red: {
    extra: 1.0, acc: 'signal', text: 'Red light takes over a minute to come. Low down, a collision steals the energy first, so red glows only up high.',
    short: 'Red light takes over a minute. Low down, a collision steals it first, so red glows only up high.',
    shot: C.atom, reveal: 1.0,
    items: [{ id: 'tl', text: 'TIME-LAPSE ×15', phase: 'reveal', at: .7, until: 'beat' }, { id: 'bump', text: 'BUMPED: NO LIGHT', at: 1.4 }, { id: 'redl', text: 'RED · 630 nm', at: 2.8 }],
    view: (b, t) => {
      const c = b.cam(t), B = BUB(), r0 = b.revealStart;
      // the high atom: hit at the reveal, red light when its label comes, then again every PH s
      const hH0 = r0 + .55, red0 = b.at('redl') - .45, PH = (red0 - hH0) + 2.2;
      const nH = Math.max(0, Math.floor((t - hH0) / PH)), hitH = hH0 + nH * PH, red = hitH + (red0 - hH0);
      // the low atom: still on the middle level from the green beat; bumped when its label comes, then again every PL s
      const bump0 = b.at('bump') - .4, PL = 3.8;
      let hitL = b.a - 9, bump = bump0;
      if (t >= bump0 + 1.4) { const nL = Math.floor((t - bump0 - 1.4) / PL); hitL = bump0 + 1.4 + nL * PL; bump = hitL + 1.6; }
      const paint = skyPaint(t, { e: REST + (1 - REST) * b.live(t), glow: { red: REST + (1 - REST) * b.live(t) } });
      // the low bubble slides down from where the green beat left it
      const mv = inOut(seg(t, b.a, b.a + .9)), lc = [lerp(B.low.c[0], B.low2.c[0], mv), lerp(B.low.c[1], B.low2.c[1], mv)], lr = lerp(B.low.r, B.low2.r, mv);
      // both bubbles close once the reading is over (the next picture never pops them away)
      const shut = seg(t, b.readEnd, b.b);
      let overTop = K.bubble({ src: srcPt(c, LOW_Z, t), r1: 24, c: lc, r2: lr, acc: accent('signal'), inner: () => Y.atom(lc, lr, t, { hit: hitL, bump, crowd: seg(t, b.a + .5, b.a + 1.2) }) }, 9, shut);
      // TIME-LAPSE x15 on the high bubble's top, clear of its levels and of the electron waiting on the middle one
      // (16:9: the bubble's own chip on its upper-right rim, off the zoom cone; 9:16: a tag above the rim, under the caption band)
      overTop += K.bubble({ src: srcPt(c, HIGH_Z, t), r1: 24, c: B.high.c, r2: B.high.r, acc: accent('signal'), ...(K.FR.vertical ? {} : { chip: b.txt('tl'), chipA: -1.0, chipOp: b.op('tl', t) * (1 - shut), chipId: 'tl' }),
        inner: () => Y.atom(B.high.c, B.high.r, t, { hit: hitH, red, dial: { a: hitH, per: 4, op: seg(t, hitH, hitH + .3) * (1 - seg(t, red + .9, red + 1.3)) } }) }, t - r0, shut);
      if (K.FR.vertical) overTop += K.tagItem(b, 'tl', t, B.high.c[0], B.high.c[1] - B.high.r - 32, 'middle', 1 - shut);
      const bl = A([B.low2.c[0], B.low2.c[1] + B.low2.r + 42], [B.low2.c[0], B.low2.c[1] + B.low2.r + 40]);
      overTop += K.qtyItem(b, 'bump', t, bl[0], bl[1], 'middle');
      const rl = A([B.high.c[0] + B.high.r + 40, B.high.c[1] - B.high.r * .44], [B.high.c[0], B.high.c[1] + B.high.r + 33]);
      overTop += K.qtyItem(b, 'redl', t, rl[0], rl[1], A('start', 'middle') as any);
      // the caption points at the high bubble (16:9: its lower-right rim) or, on a phone, at the high part of the curtain
      // that bubble magnifies (a vertical leader to the bubble would cross its tag)
      const hr = [B.high.c[0] + B.high.r * .73, B.high.c[1] + B.high.r * .68] as [number, number], hs = srcPt(c, HIGH_Z, t);
      return { level: 'L2', cam: c, ws: { paint }, overTop, cap: A(capH(hr, 'right', { x: 1110 }), capV([hs[0], hs[1] - 28], 'top')) } as any;
    },
  },
  /* 11 nitrogen: the blue-purple fringe along the curtain's lowest edge */
  nitro: {
    extra: 1.0, acc: 'signal', text: 'Nitrogen glows too: a thin fringe of blue and purple along the curtain\'s lowest edge, near 100 km.',
    shot: C.edge,
    items: [{ id: 'n2', text: 'NITROGEN', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), on = b.live(t);
      const paint = skyPaint(t, { e: REST + (1 - REST) * on, glow: { fringe: REST + (1 - REST) * on, green: REST + .3 * on } });
      const fp = scr(c, Y.at(-.55, Y.zBot(-.55, t), t));
      const over = K.label(b, 'n2', t, [fp[0], fp[1] + 4], [fp[0], fp[1] + A(150, 190)], 'middle');
      const fr = scr(c, Y.at(.62, Y.zBot(.62, t), t));
      return { level: 'L2', cam: c, ws: { paint }, over, cap: A(capH([fr[0], fr[1] + 2], 'right', { x: 1110 }), capV(scr(c, Y.at(0, 300, t)), 'top')) } as any;
    },
  },
  /* recap (long cut): each line reopens its part, the camera easing slowly to it */
  'r-sun': {
    extra: .6, acc: 'power', text: 'A storm on the Sun sends a cloud of charged gas toward Earth.', shot: C.space, push: 0,
    enter: { surface: { src: [0, 0, 0], r1: 34, m: 1, c0px: () => scr(C.space(), [0, 0, 0]) as [number, number], inA: () => { const p = scr(C.space(), [0, 0, 0]), s = C.edge(); return { k: s.k * .03, f: s.f, sx: p[0], sy: p[1] }; } } as any },
    view: (b, t) => {
      const c = b.cam(t), o = restSpace(t), x = segX(R2, t);
      o.cloud = x === null ? null : { x, r: rOf(x), op: seg(t, b.settleEnd, b.settleEnd + .4), live: b.capUp(t), t };
      o.wind = { op: REST + (1 - REST) * b.live(t) * (1 - seg(t, b.readEnd, b.b)), live: b.capUp(t), z: [-8, -4.5, -1.2, 1.2, 4.5, 8] };
      const paint = (cc: Cam) => space(cc, o);
      const sp = scr(c, S.PL(S.SUN_X - S.SUN_R, 0));
      return { level: 'L0', cam: c, ws: { paint }, cap: A(capH([sp[0] + 40, sp[1] - 60], 'up', { gap: 70, shift: 260 }), capV(scr(c, S.PL(22, 6)), 'top')) } as any;
    },
  },
  'r-field': {
    extra: .6, acc: 'structure', text: 'Earth\'s field takes in its energy, then fires electrons toward the poles.', shot: C.tail, push: 0,
    view: (b, t) => {
      const c = b.cam(t), o = restSpace(t), on = b.live(t) * (1 - seg(t, b.readEnd, b.b));
      o.sun = 0; o.brk = 0; o.cloud = null; o.wind = { op: REST + .4 * on, live: on > .5, z: [-15, -11.5, -8, 8, 11.5, 15] };
      o.field = { op: REST + (1 - REST) * on, live: b.capUp(t), stretch: RSTRETCH(t) };
      o.tailE = { op: seg(t, RSNAP, RSNAP + .3) * (1 - seg(t, b.readEnd, b.b)), t0: RSNAP };
      const paint = (cc: Cam) => space(cc, o);
      return { level: 'L0', cam: c, ws: { paint }, cap: A(capH(scr(c, POLE_N), 'up', { y: TOP, shift: -260 }), capV(scr(c, POLE_N), 'top')) } as any;
    },
  },
  'r-glow': {
    extra: .6, acc: 'signal', text: 'There they make the air glow: green lower down, red up high.', shot: C.sky, push: 0,
    enter: { dive: { src: [0, 0, 0], r1: 34, m: 1, c0px: () => scr(C.tail(), [0, 0, .9]) as [number, number], inA: () => { const p = scr(C.tail(), [0, 0, .9]), s = C.sky(); return { k: s.k * .06, f: s.f, sx: p[0], sy: p[1] }; } } as any },
    view: (b, t) => {
      const c = b.cam(t), on = b.live(t) * (1 - seg(t, b.readEnd, b.b));
      const paint = skyPaint(t, { e: REST + (1 - REST) * on, glow: { green: REST + (1 - REST) * on, red: REST + (1 - REST) * on, fringe: REST + (1 - REST) * on } });
      const ca = scr(c, Y.at(.9, 260, t));
      return { level: 'L2', cam: c, ws: { paint }, cap: A(capH(ca, 'right', { x: 1110 }), capV(scr(c, Y.at(0, 440, t)), 'top')) } as any;
    },
  },
  /* the final hold: the sky, everything running at rest strength */
  hold: { acc: 'signal', text: '', shot: C.sky, view: (b, t) => ({ level: 'L2', cam: b.cam(t), ws: { paint: skyPaint(t, { glow: { green: .6, red: .5, fringe: .5 } }) } }) as any },
  /* the short's final hold: the curtain where the red beat left it (no glide back), the bubbles closed; brief */
  'hold-short': { acc: 'signal', text: '', shot: C.atom, holdCam: true, view: (b, t) => ({ level: 'L2', cam: b.cam(t), ws: { paint: skyPaint(t, { glow: { green: .6, red: .5, fringe: .5 } }) } }) as any },
};

/** the globe beats (L1): the polar cap, the oval and field lines rising out of it, electrons pouring down */
function globeView(b: Clock, t: number, o: { ring?: boolean; storm?: boolean }): View {
  const c = b.cam(t), on = b.live(t);
  const ov = { op: REST + (1 - REST) * on, live: on > .5 && t < b.readEnd, shift: SHIFT(t), t, rays: 0 };
  const paint = (cc: Cam) => space(cc, { t, earth: { lat: [0, 60], night: 1, pole: 1, oval: ov }, oval: { op: REST + (1 - REST) * on, live: on > .5 && t < b.readEnd, e: REST + (1 - REST) * on, rMax: 2.0 } });
  let over = '';
  if (o.ring) {
    const rp = scr(c, S.geo(S.ovalLat(0, 0), 0, 1.012));
    over += K.label(b, 'ring', t, rp, [rp[0] - A(150, 0), rp[1] + A(0, 190)], A('end', 'middle') as any);
    const lp = scr(c, S.geo(S.ovalLat(270, 0) - S.OVAL_HALF, 270, 1.012));
    if (has(b, 'lat')) over += K.qtyItem(b, 'lat', t, lp[0], lp[1] + A(130, 150), 'middle') + K.hair(lp, [lp[0], lp[1] + A(110, 130)], b.op('lat', t));
  }
  if (o.storm) {
    const sp = scr(c, S.geo(S.ovalLat(270, SHIFT(t)) - S.OVAL_HALF, 270, 1.012));
    over += K.label(b, 'g2', t, sp, [sp[0], sp[1] + A(110, 140)], 'middle');
  }
  // the oval's caption points into the field lines it pours down; the storm's at the west rim of the ring where the
  // storm moves it (the ring slides out to meet the leader as the caption is read)
  // (9:16: the oval's on the central field line just above the pole, below the caption band; the storm's on the far
  // rim of the ring where the storm moves it)
  let pa = scr(c, S.geo(80, 0, 1.6)), pv = scr(c, [0, 0, 1.3]);
  if (o.storm) {
    const rim = Array.from({ length: 72 }, (_, i) => S.geo(S.ovalLat(i * 5, SHIFT(1e9)) - S.OVAL_HALF, i * 5, 1.012)).filter(S.facing).map(q => scr(c, q));
    pa = rim.reduce((m, q) => (q[0] < m[0] ? q : m), rim[0]); pv = rim.reduce((m, q) => (q[1] < m[1] ? q : m), rim[0]);
  }
  return { level: 'L1', cam: c, ws: { paint }, over, cap: A(capH(pa, 'left', { gap: o.storm ? 180 : 260, shift: -120 }), capV(pv, 'top')) } as any;
}
/** energy pouring in where the fields join: power-role streams from the nose, just inside the magnetopause, over
 *  both poles and back into the tail */
function energyIn(c: Cam, t: number, op: number) {
  if (op <= .003) return '';
  let s = '';
  const r0 = R0(t);
  [1, -1].forEach((h, i) => {
    const pts: V3[] = [];
    for (let j = 0; j <= 70; j++) { const th = j / 70 * 2.25, r = r0 * Math.pow(2 / (1 + Math.cos(th)), S.MPA) * (.9 - .06 * th); pts.push(S.PL(r * Math.cos(th), h * r * Math.sin(th))); }
    s += K.stream(c, pts, t * 9 + i * 4, { role: 'power', op: S.liveQ(op), live: true, n: 6, len: 2.4, spacing: 12 });
  });
  return s;
}
/** Earth's own field at the nose points north: a force arrow just inside the magnetopause */
function earthArrow(c: Cam, k: number, t: number) {
  if (k <= .003) return '';
  const colr = live('structure');
  K.mark('earth-north', colr, S.liveQ(k));
  return K.force(c, S.PL(R0(t) - 1.6, -1.8), [0, 0, 1], S.XS, 3.6, colr, k, 1);
}
function draw(v: View, _t: number) { return v.ws?.paint ? v.ws.paint(v.cam) : ''; }

// no episode number: the published series is not numbered (the kit's examples 01 and 02 are never published)
const world: K.World = { slug: 'northern-lights', title: 'How the northern lights *glow*', beats, draw, setup };
export default world;
export { f1, live, col, clamp, mul };
