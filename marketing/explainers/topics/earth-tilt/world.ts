/* How Earth's tilt shortens the days: ONE world, opened in place, and its beat library (SCHEMATIC, NOT TO SCALE).
 * Level L1: Earth as a globe in space (radius R, schematic units), the Sun far off to the left (its light comes in as
 * parallel rays from screen left). Earth's AXIS leans toward the Sun (June) or away from it (December): the globe shows
 * only that lean (the part of the 23.5 degree tilt that points at the Sun), which is what sets the length of the day.
 * The Sun lights the half facing it; the night half is shaded. A circle of latitude splits into a day arc and a night
 * arc, and a place riding it shows how long it stays in sunlight. A 24-hour bar shows the daylight. Magnifiers open the
 * orbit (the axis keeps pointing the same way all year), and a low Sun's light spread over more ground. Every motion
 * is a pure function of the beat clock; every number on screen is an item's or a caption's text (script.md sources
 * each). */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A, clamp, inOut, lerp, f1, col, live, accent, page, unit, dot3, cross, add, mul } = K;
const pathEl = K.path;
const has = (b: Clock, id: string) => !!b.items[id];
const frac = (x: number) => ((x % 1) + 1) % 1;
const rad = (d: number) => d * Math.PI / 180;

/* ================= the world ================= */
const R = 3;                                                       // Earth's radius (schematic units)
const S: V3 = unit([-1, 1, 0]);                                    // toward the Sun (screen left)
const N: V3 = unit([1, 1, 0]);                                     // across, toward the viewer's side
const UP: V3 = [0, 0, 1];
const VV: V3 = unit([1, 1, 1]);                                    // toward the viewer
const TILT = 23.44;                                                // the axis' tilt (deg)
const NOW = -14.2;                                                 // the Sun's declination on 1 November (deg)
/** the axis: always tilted 23.44 deg from upright (fixed in space); in this Earth-Sun view it turns once a year, and
 *  `lean` is the part of the tilt toward the Sun (the Sun's declination; negative: away). The rest tips it sideways */
function axisOf(lean: number): V3 {
  const st = Math.sin(rad(TILT)), cT = clamp(Math.sin(rad(lean)) / st, -1, 1), sT = Math.sqrt(1 - cT * cT);
  return unit(add(mul(UP, Math.cos(rad(TILT))), mul(add(mul(S, cT), mul(N, -sT)), st)));
}
/** a point of the circle of latitude `lat` at angle `a` from local noon (a = 0 faces the Sun; a decreases with time) */
function latPt(lean: number, lat: number, a: number): V3 {
  const Ax = axisOf(lean), e1 = unit(add(S, mul(Ax, -dot3(S, Ax)))), e2 = cross(Ax, e1), c = mul(Ax, R * Math.sin(rad(lat))), r = R * Math.cos(rad(lat));
  const n = dot3(e2, N) >= 0 ? e2 : mul(e2, -1);
  return add(c, add(mul(e1, r * Math.cos(a)), mul(n, r * Math.sin(a))));
}
/** the share of a day a latitude spends in sunlight (geometry only: no refraction) */
const dayShare = (lean: number, lat: number) => { const x = -Math.tan(rad(lat)) * Math.tan(rad(lean)); return Math.acos(clamp(x, -1, 1)) / Math.PI; };
/** a day in the picture (s): one turn of the globe */
const DAY = 8;

type WS = { mer?: number; lean?: number; night?: number; rays?: number; axis?: number; lats?: number[]; hot?: number; dot?: number; dotLat?: number; spin?: number; meter?: number; mLat?: number; shift?: number; angle?: number };

const BODY = () => col('ground', 'body');
function globe(c: Cam, t: number, ws: WS) {
  const lean = ws.lean ?? 0, cc = scr(c, [0, 0, 0]), r = 1.2247 * R * c.k, PG = page();
  let s = '';
  // the planet, then its night half (the half turned away from the Sun: right of the terminator, which is seen edge-on)
  s += `<circle cx="${f1(cc[0])}" cy="${f1(cc[1])}" r="${f1(r)}" fill="${BODY()}" stroke="${col('ground', 'stroke')}" stroke-width="${f1(1.7 * K.SW)}"/>`;
  const nOp = ws.night ?? 1;
  if (nOp > .01) {
    const half: number[][] = [];
    for (let i = 0; i <= 48; i++) { const a = -Math.PI / 2 + Math.PI * i / 48; half.push([cc[0] + r * Math.cos(a), cc[1] + r * Math.sin(a)]); }
    const dark = K.contrast(PG.bg, '#000000') < 3;
    s += `<path d="${K.pth(half, true)}" fill="${dark ? PG.bg : col('ground', 'ink')}" fill-opacity="${((dark ? .62 : .22) * nOp).toFixed(3)}"/>`;
    s += pathEl([[cc[0], cc[1] - r], [cc[0], cc[1] + r]], col('ground', 'stroke'), 1.8, { op: .8 * nOp });
  }
  // the circles of latitude: the faint equator, and any lit circle split into its day arc and its night arc (front only)
  const lats = ws.lats || [];
  const arcs = (lat: number, hot: boolean) => {
    let o = '', run: number[][] = [], runDay: boolean | null = null;
    const flush = () => { if (run.length > 1) o += pathEl(run, hot ? (runDay ? live('power') : col('ground', 'ink')) : col('ground', 'stroke'), hot ? (runDay ? 4.2 : 2.6) : 1.3, { op: hot ? 1 : .55, dash: hot && !runDay ? '7 6' : undefined }); run = []; };
    for (let i = 0; i <= 160; i++) {
      const q = latPt(lean, lat, Math.PI * 2 * i / 160);
      if (dot3(q, VV) <= 0) { flush(); runDay = null; continue; }
      const day = dot3(q, S) > 0;
      if (runDay !== null && day !== runDay) { const p = scr(c, q); run.push(p); flush(); run.push(p); }
      runDay = day; run.push(scr(c, q));
    }
    flush();
    return o;
  };
  // the meridians, turning with Earth (one turn a DAY), drawn where they face the viewer (bolder under the title card)
  const mW = 1.2 + 2.4 * (ws.mer ?? 0), mO = .45 + .45 * (ws.mer ?? 0);
  for (let k = 0; k < 6; k++) {
    const a = Math.PI * 2 * k / 6 + Math.PI * .9 + 2 * Math.PI * frac(t / DAY);
    let run: number[][] = [];
    for (let i = 0; i <= 36; i++) {
      const q = latPt(lean, -90 + i * 5, a);
      if (dot3(q, VV) > 0) run.push(scr(c, q)); else { if (run.length > 1) s += pathEl(run, col('ground', 'stroke'), mW, { op: mO }); run = []; }
    }
    if (run.length > 1) s += pathEl(run, col('ground', 'stroke'), mW, { op: mO });
  }
  s += arcs(0, false);
  const hot = ws.hot ?? 1;
  for (const lat of lats) { s += arcs(lat, false); if (hot > .01) s += `<g opacity="${hot.toFixed(3)}">${arcs(lat, true)}</g>`; }
  if (lats.length && hot >= .9) { K.mark('day-arc', live('power'), 1, BODY()); }
  // the place riding its circle: one turn a DAY, lit in the day half
  if ((ws.dot ?? 0) > .01) {
    const lat = ws.dotLat ?? 40, a = Math.PI * .9 + 2 * Math.PI * frac(t / DAY), q = latPt(lean, lat, a);
    if (dot3(q, VV) > 0) {
      const p = scr(c, q), day = dot3(q, S) > 0;
      s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(Math.max(7, r * .045))}" fill="${day ? live('power') : PG.bg}" stroke="${col('ground', 'ink')}" stroke-width="2.4"${K.opAttr(ws.dot)}/>`;
    }
    K.moving('place', c, [latPt(lean, lat, 0), latPt(lean, lat, Math.PI / 2), latPt(lean, lat, Math.PI), latPt(lean, lat, -Math.PI / 2)].map(q => q));
  }
  // the axis: out of the poles (solid), through the planet (dashed)
  const ax = ws.axis ?? 1;
  if (ax > .01) {
    const Ax = axisOf(lean), np = scr(c, mul(Ax, R)), sp = scr(c, mul(Ax, -R)), nt = scr(c, mul(Ax, R * 1.45)), st = scr(c, mul(Ax, -R * 1.12));
    s += pathEl([sp, np], col('ground', 'ink'), 1.6, { dash: '6 6', op: .55 * ax }) + pathEl([np, nt], col('ground', 'ink'), 3.2, { op: ax }) + pathEl([sp, st], col('ground', 'ink'), 3.2, { op: ax });
    s += `<circle cx="${f1(np[0])}" cy="${f1(np[1])}" r="5" fill="${col('ground', 'ink')}"${K.opAttr(ax)}/>`;
  }
  // the tilt's angle: from straight up to the axis
  if ((ws.angle ?? 0) > .01) {
    const Ax = axisOf(lean), pts: number[][] = [];
    for (let i = 0; i <= 24; i++) { const k = i / 24, d = unit(add(mul(UP, 1 - k), mul(Ax, k))); pts.push(scr(c, mul(d, R * 1.32))); }
    s += pathEl([scr(c, mul(UP, R)), scr(c, mul(UP, R * 1.45))], col('ground', 'ink'), 1.6, { dash: '5 5', op: ws.angle }) + pathEl(pts, accent('ground'), 2.4, { op: ws.angle });
  }
  return s;
}
/** sunlight: parallel rays from the left, ending on the sunward limb */
function sunRays(c: Cam, t: number, op: number, bold = 0) {
  if (op <= .01) return '';
  const u2 = unit(cross(VV, S)), segs: V3[][] = [];
  for (let k = -3; k <= 3; k++) { const a = k * 24 * Math.PI / 180, q = mul(add(mul(S, Math.cos(a)), mul(u2, Math.sin(a))), R); segs.push([add(q, mul(S, 5.5)), q]); }
  return K.rays(c, segs, t, { op, w: 1.8 + 1.6 * bold, speed: 40 + 60 * bold, color: K.markOn('power', page().bg), on: page().bg });
}
/** the 24-hour bar: midnight to midnight, the daylight centred on noon, shifted by `shift` hours on the clock */
function meter(x: number, y: number, w: number, share: number, shift: number, op: number) {
  if (op <= .01) return '';
  const h = 26, X = (hr: number) => x + w * hr / 24, d0 = 12 - 12 * share - shift, d1 = 12 + 12 * share - shift;
  let s = `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${h}" fill="${col('ground', 'shade')}" stroke="${col('ground', 'stroke')}" stroke-width="1.6"${K.opAttr(op)}/>`;
  const dc = K.markOn('power', col('ground', 'shade'), 3.8);
  s += `<rect x="${f1(X(d0))}" y="${f1(y)}" width="${f1(X(d1) - X(d0))}" height="${h}" fill="${dc}"${K.opAttr(op)}/>`;
  for (let hr = 0; hr <= 24; hr += 6) s += pathEl([[X(hr), y + h], [X(hr), y + h + (hr % 12 ? 8 : 14)]], col('ground', 'ink'), 1.6, { op });
  K.mark('daylight', dc, op, col('ground', 'shade'));
  return s;
}
function draw(v: View, t: number) {
  const c = v.cam, ws: WS = v.ws || {};
  K.setLOD(c.k);
  return sunRays(c, t, ws.rays ?? 1, ws.mer ?? 0) + globe(c, t, ws);
}

/* ================= the magnifier (screen space): the orbit, and a low Sun's light ================= */
function orbit(C0: number[], R0: number, t: number, mode: string) {
  const PG = page(), cx = C0[0], cy = C0[1] + R0 * .02, ox = R0 * .74, oy = R0 * .34;
  let s = pathEl(Array.from({ length: 73 }, (_, i) => [cx + ox * Math.cos(i * Math.PI / 36), cy + oy * Math.sin(i * Math.PI / 36)]), col('ground', 'stroke'), 1.6, { dash: '6 6' });
  // the Sun (slightly off centre: Earth is a little closer in early January, on the left)
  const sx = cx - (mode === 'closest' ? R0 * .07 : 0);
  s += `<circle cx="${f1(sx)}" cy="${f1(cy)}" r="${f1(R0 * .09)}" fill="${col('structure', 'hot')}"/>`;
  const er = R0 * .115, tilt = rad(TILT);
  const earthAt = (a: number, op: number, lit: boolean) => {
    const ex = cx + ox * Math.cos(a), ey = cy + oy * Math.sin(a), dx = sx - ex, dy = cy - ey, ang = Math.atan2(dy, dx);
    let o = `<circle cx="${f1(ex)}" cy="${f1(ey)}" r="${f1(er)}" fill="${BODY()}" stroke="${col('ground', 'stroke')}" stroke-width="1.6"${K.opAttr(op)}/>`;
    // the half facing the Sun lit
    const p0 = [ex + er * Math.cos(ang - Math.PI / 2), ey + er * Math.sin(ang - Math.PI / 2)], p1 = [ex + er * Math.cos(ang + Math.PI / 2), ey + er * Math.sin(ang + Math.PI / 2)];
    if (lit) { const dark = K.contrast(PG.bg, '#000000') < 3; o += `<path d="M${f1(p1[0])} ${f1(p1[1])}A${f1(er)} ${f1(er)} 0 0 1 ${f1(p0[0])} ${f1(p0[1])}Z" fill="${dark ? PG.bg : col('ground', 'ink')}" fill-opacity="${((dark ? .62 : .3) * op).toFixed(2)}"/>`; }
    // the axis: always the same direction, its top leaning left
    const ux = -Math.sin(tilt), uy = -Math.cos(tilt);
    o += pathEl([[ex - ux * er * 1.7, ey - uy * er * 1.7], [ex + ux * er * 1.7, ey + uy * er * 1.7]], col('ground', 'ink'), 2.4, { op });
    return o;
  };
  // June on the right (the axis leans toward the Sun), December on the left (away)
  s += earthAt(0, .55, true) + earthAt(Math.PI, .55, true);
  const a = -Math.PI * 2 * frac(t / 9);
  s += earthAt(a, 1, true);
  K.mark('orbit-lit', live('power'), 1, BODY());
  return s;
}
function slant(C0: number[], R0: number, t: number) {
  const X = (k: number) => C0[0] + k * R0, Y = (k: number) => C0[1] + k * R0, gy = Y(.45), w = R0 * .2;
  let s = pathEl([[X(-.85), gy], [X(.85), gy]], col('ground', 'ink'), 3);
  // a high Sun: a beam straight down, lighting a narrow patch; a low Sun: the same beam at a slant, a patch twice as wide
  const beam = (x0: number, ang: number) => {
    const dx = Math.cos(ang), dy = Math.sin(ang), L = R0 * .9, top = [x0 - dx * L, gy - dy * L], half = w / 2 / Math.sin(ang);
    const nx = -dy, ny = dx, a = [top[0] + nx * w / 2, top[1] + ny * w / 2], b = [top[0] - nx * w / 2, top[1] - ny * w / 2];
    let o = pathEl([a, [x0 - half, gy], [x0 + half, gy], b], col('structure', 'stroke'), 1.6, { close: true, fill: live('power'), fop: .25 });
    o += pathEl([[x0 - half, gy], [x0 + half, gy]], live('power'), 7);
    for (let j = 0; j < 7; j++) { const k = frac(t * .5 + j / 7), p = [lerp(top[0], x0, k), lerp(top[1], gy, k)]; o += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(R0 * .04)}" fill="${live('power')}"/>`; }
    return o;
  };
  s += beam(X(-.45), Math.PI / 2) + beam(X(.42), Math.PI / 6);
  K.mark('beam', live('power'), 1, page().surface);
  return s;
}
function bubbleIn(C0: number[], R0: number, t: number, mode: string) {
  let s = `<circle cx="${f1(C0[0])}" cy="${f1(C0[1])}" r="${f1(R0 + 2)}" fill="${page().surface}"/>`;
  if (mode === 'orbit' || mode === 'closest') s += orbit(C0, R0, t, mode);
  else if (mode === 'slant') s += slant(C0, R0, t);
  return s;
}
const BUB = () => A({ c: [1330, 378], r: 215 }, { c: [520, 955], r: 190 });
const BP = (kx: number, ky: number) => { const B = BUB(); return [B.c[0] + kx * B.r, B.c[1] + ky * B.r]; };
const inTag = (b: Clock, id: string, t: number, kx: number, ky: number) => has(b, id) ? K.tagItem(b, id, t, BP(kx, ky)[0], BP(kx, ky)[1], 'middle') : '';
/** inside the magnifier in 16:9; beside it on a phone (left or right), where the tags are wider than the room inside */
const sideTag = (b: Clock, id: string, t: number, kx: number, ky: number) => {
  if (!has(b, id)) return '';
  const B = BUB(), p = A(BP(kx, ky), kx < 0 ? [K.FR.safe.x0 + 4, B.c[1] + B.r * .25] : [B.c[0] + B.r + 14, B.c[1] + B.r * .25]);
  return K.tagItem(b, id, t, p[0], p[1], A('middle', 'start') as any);
};
const magTag = (b: Clock, id: string, t: number) => { if (!has(b, id)) return ''; const B = BUB(); const p = A([B.c[0] + B.r * .7, B.c[1] - B.r - 26], [K.FR.safe.x0 + 4, B.c[1] - B.r * .62]); return K.tagItem(b, id, t, p[0], p[1], 'start'); };
function magnifier(b: Clock, t: number, c: Cam, src: V3, mode: string, id: string) {
  const B = BUB(), leave = b.unreveal(t, .8), t0 = b.revealStart;
  const bb: K.Bubble = { src: scr(c, src), r1: A(30, 26), c: B.c, r2: B.r, acc: accent('ground'), chipId: id, cone: 'apart', inner: () => bubbleIn(B.c, B.r, t, mode) };
  const inBeat = t >= b.a && t <= b.b;
  return (inBeat ? K.bubbleCone(bb, t - t0, leave) : '') + K.bubble(bb, t - t0, leave);
}

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const C = {
  /** the globe, the Sun's light from the left */
  globe: () => A(cam(72, [0, 0, 0], 640, 520), cam(56, [0, 0, 0], 500, 1150)),
  /** the globe smaller (16:9 left; 9:16 low) under a magnifier */
  side: () => A(cam(58, [0, 0, 0], 560, 600), cam(38, [0, 0, 0], 700, 1330)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
const P = (c: Cam, q: V3) => scr(c, q) as [number, number];
/** the meter's place: under the globe */
const MET = (c: Cam) => { const cc = scr(c, [0, 0, 0]), r = 1.2247 * R * c.k; return A({ x: cc[0] - 240, y: cc[1] + r + 46, w: 480 }, { x: cc[0] - 170, y: cc[1] + r + 40, w: 280 }); };
const meterOf = (c: Cam, share: number, shift: number, op: number) => { const m = MET(c); return meter(m.x, m.y, m.w, share, shift, op); };

/* the tag: ONE, carried from the first beat to the end */
const NTS = { id: 'nts', text: 'SCHEMATIC · NOT TO SCALE', phase: 'reveal' as const, at: .3, until: 'keep' as const };
const ntsTag = (b: Clock, t: number) => { if (!has(b, 'nts')) return ''; const p = A([K.FR.safe.x0 + 4, 930], [K.FR.safe.x0 + 4, 1468]); return K.tagItem(b, 'nts', t, p[0], p[1], 'start'); };

/* captions: anchored on the globe's sunlit limb (still) */
const limb = (k: number): V3 => { const u2 = unit(cross(VV, S)); return mul(add(mul(S, Math.cos(k)), mul(u2, Math.sin(k))), R); };
const rightLimb = (k: number): V3 => mul(limb(k), -1);
const globeCap = (c: Cam) => A(capH(P(c, rightLimb(.15)), 'right', { x: 1180 }), capV(P(c, limb(Math.PI / 2)), 'top'));
const capBub = (): K.CapPlaceLike => { const B = BUB(); return A(capH([B.c[0], B.c[1] + B.r], 'down', { y: B.c[1] + B.r + 60 }), capV([B.c[0], B.c[1] - B.r], 'top')); };
/** a label from a point on the globe to a plate (16:9 | 9:16 offsets) */
const lab = (b: Clock, id: string, t: number, c: Cam, q: V3, h: number[], v: number[], ah: 'start' | 'end' = 'start', av: 'start' | 'end' = 'start') => {
  if (!has(b, id)) return '';
  const p = P(c, q);
  return K.label(b, id, t, p, A([p[0] + h[0], p[1] + h[1]], [p[0] + v[0], p[1] + v[1]]), A(ah, av) as any);
};
const qty = (b: Clock, id: string, t: number, c: Cam) => { if (!has(b, id)) return ''; const m = MET(c); return K.qtyItem(b, id, t, m.x + m.w + A(18, 46), m.y + 22, 'start'); };
const LEAN_T = 1.25;                                                 // the lean's change, after its label (s)
const leanMove = (b: Clock, t: number, id: string, from: number, to: number, c: Cam) => {
  const t0 = has(b, id) ? b.at(id) + LEAN_T : b.settleEnd + 1, k = inOut(clamp((t - t0) / 3));
  if (t >= t0 - .1 && t <= t0 + 3.1) K.action('lean', c, [mul(UP, R * 1.5), mul(UP, -R * 1.5), mul(S, R), mul(S, -R)]);
  return lerp(from, to, k);
};

/* ================= the beat library (captions are filled from the sources in script.md) ================= */
/** the state carried across beats: helpers to ease from where the previous beat left off */
const into = (b: Clock, t: number, d = 1.2) => inOut(clamp((t - b.a) / Math.max(.6, Math.min(d, b.b - b.a))));
const overMove = (b: Clock, t: number) => inOut(clamp((t - b.a) / Math.max(.6, b.settleEnd - b.a)));
const outro = (b: Clock, t: number, d = 1.5) => clamp((b.b - t) / d);
const seasonMoving = (c: Cam) => K.moving('season', c, [mul(UP, R * 1.5), mul(UP, -R * 1.5), mul(S, R), mul(S, -R)]);
const beats: Record<string, BeatDef> = {
  /* 01 the hook: today's clocks, and the shrinking days */
  hook: {
    acc: 'power',
    text: 'Most US clocks fall back an hour on 1 November, but northern days have been shrinking since June, because of Earth’s tilt.',
    short: 'Most US clocks fall back an hour on 1 November, but northern days have been shrinking since June, because of Earth’s tilt.',
    shot: C.globe,
    items: [NTS, { id: 'sl', text: 'SUNLIGHT', at: 1.2 }, { id: 'ax', text: 'AXIS', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      let over = ntsTag(b, t);
      over += lab(b, 'sl', t, c, add(limb(.95), mul(S, 2.2)), [-20, -70], [10, -80], 'end', 'start');
      over += lab(b, 'ax', t, c, mul(axisOf(NOW), R * 1.4), [70, -40], [90, 40]);
      return { level: 'L1', cam: c, ws: { lean: NOW, dot: 1, lats: [40], hot: 0, mer: 1 - clamp((t - b.a) / 2) }, over, cap: globeCap(c) };
    },
  },
  /* 02 the clocks: the same daylight, an hour earlier by the clock */
  clocks: {
    acc: 'power',
    text: 'Turning the clocks back doesn’t change the daylight: it just moves an hour of it from the evening to the morning.',
    short: 'Turning the clocks back doesn’t change the daylight: it just moves an hour of it from the evening to the morning.',
    shot: C.globe,
    items: [NTS, { id: 'dl', text: 'DAYLIGHT', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), t0 = has(b, 'dl') ? b.at('dl') + LEAN_T : b.settleEnd + 1, k = inOut(clamp((t - t0) / 2)), m = MET(c);
      if (t >= t0 - .1 && t <= t0 + 2.1) K.action('shift', c, [[0, 0, -R * 1.6], [0, 0, -R * 2]]);
      let over = ntsTag(b, t) + meterOf(c, dayShare(NOW, 40), -1 + k, b.live(t));
      if (has(b, 'dl')) { const p = [m.x + m.w / 2, m.y]; over += K.label(b, 'dl', t, p, A([p[0] + 60, p[1] - 70], [p[0] + 60, p[1] - 70]), 'start'); }
      return { level: 'L1', cam: c, ws: { lean: NOW, dot: 1, lats: [40], hot: 0 }, over, cap: globeCap(c) };
    },
  },
  /* 03 the tilt: 23.5 degrees, pointing the same way all year (the axis of 1 November, unchanged) */
  tilt: {
    acc: 'ground',
    text: 'Earth spins on an axis tilted about 23.5 degrees, and the axis keeps pointing the same way in space all year.',
    short: 'Earth spins on an axis tilted about 23.5 degrees, and it keeps pointing the same way in space all year.',
    shot: C.globe,
    items: [NTS, { id: 'tg', text: '≈ 23.5°', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      // the long cut comes from the clocks' bar: it fades out (the short cut comes from the hook, with no bar)
      let over = ntsTag(b, t) + (K.FR.vertical ? '' : meterOf(c, dayShare(NOW, 40), 0, 1 - into(b, t)));
      if (has(b, 'tg')) { const p = P(c, mul(unit(add(UP, axisOf(NOW))), R * 1.36)); over += K.hair(p, [p[0] + 80, p[1] + 10], b.op('tg', t), 'tg') + K.qtyItem(b, 'tg', t, p[0] + 86, p[1] + 18, 'start'); }
      return { level: 'L1', cam: c, ws: { lean: NOW, angle: b.live(t), dot: 1, lats: [40], hot: 0 }, over, cap: globeCap(c) };
    },
  },
  /* 04 the orbit: the north leans toward the Sun for half the year, away for the other half */
  orbit: {
    acc: 'ground',
    text: 'So for half of each orbit the north end leans toward the Sun, and for the other half it leans away.',
    short: 'So for half of each orbit the north end leans toward the Sun, and for the other half it leans away.',
    shot: C.side, reveal: .7, push: 0,
    items: [NTS, { id: 'mo', text: 'EARTH’S ORBIT', phase: 'reveal', at: .5, until: 'read' }, { id: 'jn', text: 'JUNE', at: 1.2 }, { id: 'dc', text: 'DECEMBER', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + magnifier(b, t, c, [0, 0, 0], 'orbit', 'mo') + magTag(b, 'mo', t) + sideTag(b, 'jn', t, .5, .5) + sideTag(b, 'dc', t, -.38, .5);
      return { level: 'L1', cam: c, ws: { lean: NOW, rays: 1 - .4 * overMove(b, t), dot: 1, lats: [40], hot: 0 }, over, cap: capBub() };
    },
  },
  /* 05 half lit: the Sun lights about half at a time */
  half: {
    acc: 'power',
    text: 'The Sun lights about half of Earth at a time. As Earth spins, most places ride through the day, then the night.',
    short: 'The Sun lights about half of Earth at a time. As Earth spins, most places ride through day, then night.',
    shot: C.globe,
    items: [NTS, { id: 'dy', text: 'DAY', at: 1.2 }, { id: 'nt', text: 'NIGHT', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      let over = ntsTag(b, t);
      over += lab(b, 'dy', t, c, limb(.55).map(x => x * .55) as V3, [-150, -120], [-130, -150], 'end');
      over += lab(b, 'nt', t, c, rightLimb(-.5).map(x => x * .55) as V3, [120, 210], [110, 150]);
      return { level: 'L1', cam: c, ws: { lean: NOW, rays: .6 + .4 * overMove(b, t), dot: 1, lats: [40], hot: 0 }, over, cap: globeCap(c) };
    },
  },
  /* 06 the circle: how long a place stays on the sunlit side */
  circle: {
    acc: 'power',
    text: 'A place’s day lasts as long as its circle of latitude spends on the sunlit side.',
    short: 'A place’s day lasts as long as its circle of latitude spends on the sunlit side.',
    shot: C.globe,
    items: [NTS, { id: 'cn', text: '40° N', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'cn', t, c, latPt(NOW, 40, Math.PI * .5), [140, -60], [120, -90]);
      // the short cut comes from the orbit (dimmer rays): they brighten as the camera comes back
      return { level: 'L1', cam: c, ws: { lean: NOW, rays: K.FR.vertical ? .6 + .4 * overMove(b, t) : 1, dot: 1, lats: [40], hot: b.live(t) }, over, cap: globeCap(c) };
    },
  },
  /* 07 June: half a year on, leaning toward the Sun; long days */
  june: {
    acc: 'power',
    text: 'In June the north leans toward the Sun, so most of each northern circle is sunlit: at 40 degrees north, about 15 hours.',
    short: 'In June the north leans toward the Sun, so most of each northern circle is sunlit: at 40° north, about 15 hours.',
    shot: C.globe,
    items: [NTS, { id: 'h15', text: '≈ 15 h', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), lean = lerp(NOW, TILT, inOut(clamp((t - b.a) / 2)));
      if (t < b.a + 2) seasonMoving(c);
      const over = ntsTag(b, t) + meterOf(c, dayShare(lean, 40), 0, b.live(t)) + qty(b, 'h15', t, c);
      return { level: 'L1', cam: c, ws: { lean, dot: 1, lats: [40] }, over, cap: globeCap(c) };
    },
  },
  /* 08 December: leaning away, short days (the turn comes first, the number after) */
  december: {
    acc: 'power',
    text: 'Six months later the north leans away, and most of that circle is in shadow: the day shrinks to about 9 hours 20 minutes.',
    short: 'Six months later the north leans away, and most of that circle is in shadow: about 9 hours 20 minutes of day.',
    shot: C.globe,
    items: [NTS, { id: 'h9', text: '≈ 9 h 20 min', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), lean = lerp(TILT, -TILT, inOut(clamp((t - b.a) / 2.2)));
      if (t < b.a + 2.2) seasonMoving(c);
      const over = ntsTag(b, t) + meterOf(c, dayShare(lean, 40), 0, 1) + qty(b, 'h9', t, c);
      return { level: 'L1', cam: c, ws: { lean, dot: 1, lats: [40] }, over, cap: globeCap(c) };
    },
  },
  /* 09 the equator: always cut in half (the circle slides down to it, the seasons swing, and it slides back) */
  equator: {
    acc: 'power',
    text: 'The equator’s circle is always cut in half, so it gets about 12 hours of daylight all year round.',
    short: 'The equator’s circle is always cut in half, so it gets about 12 hours of daylight all year round.',
    shot: C.globe,
    items: [NTS, { id: 'h12', text: '≈ 12 h', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), lt = t - b.settleEnd, lat = 40 * (1 - into(b, t)) + 40 * (1 - outro(b, t));
      const lean = -TILT + 2 * TILT * (.5 - .5 * Math.cos(lt * .7)) * clamp(lt / 1.5) * outro(b, t, 2.5);
      seasonMoving(c);
      const over = ntsTag(b, t) + meterOf(c, dayShare(lean, lat), 0, 1) + qty(b, 'h12', t, c);
      return { level: 'L1', cam: c, ws: { lean, dot: 1, dotLat: lat, lats: [lat] }, over, cap: globeCap(c) };
    },
  },
  /* 10 the slant: a low Sun spreads its light */
  slant: {
    acc: 'power',
    text: 'A low winter Sun also strikes at a slant, spreading the same sunlight over more ground, so each patch warms less.',
    short: 'A low winter Sun also strikes at a slant, spreading the same sunlight over more ground, so each patch warms less.',
    shot: C.side, reveal: .7, push: 0,
    items: [NTS, { id: 'ms', text: 'ON THE GROUND', phase: 'reveal', at: .5, until: 'read' }, { id: 'hs', text: 'HIGH SUN', at: 1.2 }, { id: 'ls', text: 'LOW SUN', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t), k = overMove(b, t);
      const over = ntsTag(b, t) + meterOf(c, dayShare(-TILT, 40), 0, 1 - k) + magnifier(b, t, c, latPt(-TILT, 40, Math.PI * .1), 'slant', 'ms') + magTag(b, 'ms', t) + sideTag(b, 'hs', t, -.38, .54) + sideTag(b, 'ls', t, .38, .54);
      return { level: 'L1', cam: c, ws: { lean: -TILT, lats: [40], rays: 1 - .4 * k, dot: 1 - k }, over, cap: capBub() };
    },
  },
  /* 11 not distance: Earth is closest in early January */
  distance: {
    acc: 'ground',
    text: 'It isn’t distance: Earth is actually closest to the Sun in early January, during northern winter.',
    short: 'It isn’t distance: Earth is actually closest to the Sun in early January, during northern winter.',
    shot: C.side, reveal: .7, push: 0,
    items: [NTS, { id: 'mc', text: 'EARTH’S ORBIT', phase: 'reveal', at: .5, until: 'read' }, { id: 'cl', text: 'CLOSEST', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + magnifier(b, t, c, [0, 0, 0], 'closest', 'mc') + magTag(b, 'mc', t) + sideTag(b, 'cl', t, -.38, .5);
      return { level: 'L1', cam: c, ws: { lean: -TILT, rays: .6, lats: [40], dot: 0 }, over, cap: capBub() };
    },
  },
  /* 12 the south: the reverse (from the December lean back to today's, the circle sliding south) */
  south: {
    acc: 'power',
    text: 'South of the equator it’s the reverse: there, the days are getting longer right now.',
    short: 'South of the equator it’s the reverse: there, the days are getting longer right now.',
    shot: C.globe,
    items: [NTS, { id: 'cs', text: '40° S', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), k = overMove(b, t), lean = lerp(-TILT, NOW, k), lat = lerp(40, -40, k);
      if (t < b.settleEnd) seasonMoving(c);
      const over = ntsTag(b, t) + lab(b, 'cs', t, c, latPt(NOW, -40, Math.PI * .5), [170, -40], [150, -60]) + meterOf(c, dayShare(NOW, -40), 0, b.live(t));
      return { level: 'L1', cam: c, ws: { lean, rays: .6 + .4 * k, dot: k, dotLat: lat, lats: [lat] }, over, cap: globeCap(c) };
    },
  },
  /* the recap (long cut) */
  'r-tilt': {
    acc: 'ground', text: 'The tilted axis keeps pointing the same way, so each hemisphere takes its turn leaning toward the Sun.',
    shot: C.side, reveal: .7, push: 0, items: [NTS],
    view: (b, t) => { const c = b.cam(t), k = overMove(b, t); return { level: 'L1', cam: c, ws: { lean: NOW, rays: 1 - .4 * k, dot: 1, dotLat: -40, lats: [-40] }, over: ntsTag(b, t) + meterOf(c, dayShare(NOW, -40), 0, 1 - k) + magnifier(b, t, c, [0, 0, 0], 'orbit', 'mr'), cap: capBub() }; },
  },
  'r-day': {
    acc: 'power', text: 'Lean away from the Sun, and your circle of latitude spends less of each turn in sunlight.',
    shot: C.globe, push: 0, items: [NTS],
    view: (b, t) => {
      const c = b.cam(t), k = overMove(b, t), lat = lerp(-40, 40, k);
      const lean = lerp(NOW, -TILT, k * outro(b, t));
      seasonMoving(c);
      return { level: 'L1', cam: c, ws: { lean, rays: .6 + .4 * k, dot: 1, dotLat: lat, lats: [lat] }, over: ntsTag(b, t) + meterOf(c, dayShare(lean, lat), 0, k), cap: globeCap(c) };
    },
  },
  'r-clock': {
    acc: 'power', text: 'The clocks only move the daylight around; the tilt is what takes it away.',
    shot: C.globe, push: 0, items: [NTS],
    view: (b, t) => { const c = b.cam(t), k = .5 - .5 * Math.cos((t - b.a) * .8); return { level: 'L1', cam: c, ws: { lean: NOW, dot: 1, lats: [40], hot: 1 - into(b, t) }, over: ntsTag(b, t) + meterOf(c, dayShare(NOW, 40), -k, outro(b, t)), cap: globeCap(c) }; },
  },
  hold: {
    acc: 'power', text: '', shot: C.globe, items: [NTS],
    // the long cut comes from the clocks recap (40 N, thin); the short cut from the south (40 S, its bar fading)
    view: (b, t) => { const c = b.cam(t); return K.FR.vertical
      ? { level: 'L1', cam: c, ws: { lean: NOW, dot: 1, dotLat: -40, lats: [-40] }, over: ntsTag(b, t) + meterOf(c, dayShare(NOW, -40), 0, 1 - into(b, t)) }
      : { level: 'L1', cam: c, ws: { lean: NOW, dot: 1, lats: [40], hot: 0 }, over: ntsTag(b, t) }; },
  },
};

const world: K.World = { slug: 'earth-tilt', title: 'How Earth’s tilt shortens the *days*', beats, draw, setup: (_T: Timeline) => {} };
export default world;
