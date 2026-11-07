/* How thin air pulls a satellite down: ONE world, opened in place, and its beat library (SCHEMATIC, NOT TO SCALE).
 * Level L1: EARTH and its upper ATMOSPHERE seen face-on, the air drawn as a halo of dots that thins with height and
 * three dashed lines of equal density; a SATELLITE circles on an ORBIT in the plane facing the viewer, its path drawn as
 * a fading trail (so a sinking orbit reads as a spiral). The heights are hugely exaggerated (the tag stays up). A
 * magnifier opens on the satellite: AIR MOLECULES streaming at it and bouncing off its front, the DRAG arrow behind.
 * An active SUN at the left edge pours energy in: the air swells and a denser line rises past the orbit. The orbit
 * sinks faster and faster, the satellite heats, breaks apart and burns up; another satellite fires its engine and
 * climbs. Time runs as a TIME-LAPSE (one lap in about ten seconds). Every motion is a pure function of the cut's
 * timeline (setup); every number on screen is an item's or a caption's text (script.md sources each). */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A, clamp, inOut, lerp, f1, col, live, page } = K;
const pathEl = K.path;
const has = (b: Clock, id: string) => !!b.items[id];

/* ================= the world (units: schematic) ================= */
const R = 3, AT = 1.9, SWK = .35;                     // Earth's radius, the air drawn (quiet Sun), how much it swells
const RO = 4.45;                                      // the satellite's first orbit
const W0 = 2 * Math.PI / 10;                          // the time-lapse: one lap in ten seconds at RO
// the plane facing the viewer: e1 runs to screen-right, e2 to screen-down (both scale 1.2247 on screen)
const E1: V3 = [1 / Math.SQRT2, -1 / Math.SQRT2, 0], E2: V3 = [1 / Math.sqrt(6), 1 / Math.sqrt(6), -2 / Math.sqrt(6)];
const Q = (x: number, y: number): V3 => [x * E1[0] + y * E2[0], x * E1[1] + y * E2[1], x * E1[2] + y * E2[2]];
/** a point at radius r, angle th (0 = screen-right, increasing clockwise on screen) */
const W = (r: number, th: number): V3 => Q(r * Math.cos(th), r * Math.sin(th));
const SUNR = 3;
/** the Sun's centre in the plane facing the viewer: left of Earth (16:9), up and left on a phone */
const SUNC = () => A([-9.4, 0], [-7.6, -2.4]);
type WS = { lit?: string; litK?: number; ghost?: number; gth?: number; outer?: number; flame?: number; ring?: number; sunOff?: number };

/* the air: dots that thin out with height (an exponential), deterministic */
const DOTS = (() => { const r = K.rng(11), out: { q: number; a: number }[] = []; const top = 1.3, e = Math.exp(-3 * top); for (let i = 0; i < 340; i++) { const u = r(); out.push({ q: -Math.log(1 - u * (1 - e)) / 3, a: r() * Math.PI * 2 }); } return out; })();
const CONT = [.22, .45, .85];                           // the dashed lines of equal density, as fractions of AT

/* ================= the motion, keyed to the cut (setup) ================= */
// the orbit's radius at the END of each beat (a beat sinks from where the one before ended), and resets
const RT: Record<string, number> = { hook: RO, orbit: RO, air: 4.42, drag: 4.36, faster: 3.95, sun: 3.9, denser: 3.8, runaway: 3.35, reentry: R + .12, boost: RO, 'r-fall': RO, 'r-drag': 4.0, 'r-sun': 3.55 };
const RS: Record<string, number> = { boost: 3.8 };
// the swelling of the air (0 quiet, 1 active Sun) and the Sun on screen, at the end of each beat
const SWT: Record<string, number> = { sun: 1, denser: 1, runaway: 1, reentry: 1, boost: 0, 'r-sun': 1 };
const SUNT: Record<string, number> = { sun: 1, denser: 1, runaway: 1, reentry: 1, 'r-sun': 1 };
let TL: Timeline | null = null;
let THf = (t: number) => W0 * t - Math.PI / 4;
const beatOf = (t: number): Clock | null => { if (!TL) return null; try { return TL.clockAt(t); } catch { return null; } };
const endOf = (tab: Record<string, number>, b: Clock | null | undefined, dflt: number): number => {
  if (!b) return dflt;
  if (b.id === 'hold') return b.prev ? endOf(tab, b.prev, dflt) : dflt;
  return b.id in tab ? tab[b.id] : (b.prev ? endOf(tab, b.prev, dflt) : dflt);
};
/** the re-entry: the dive starts after its label (read, then watch), lasts DIVE s; then the break-up, BREAK s */
const DIVE = 4.5, BREAK = 4;
const diveAt = (b: Clock) => (has(b, 'bu') ? b.at('bu') : b.settleEnd + 1) + 1.25;
const boostAt = (b: Clock) => (has(b, 'ho') ? b.at('ho') : b.settleEnd + 1) + 1.25;
const BOOST = 5;
function rOf(t: number): number {
  const b = beatOf(t);
  if (!b) return RO;
  if (b.id === 'hold') return endOf(RT, b.prev, RO);
  const r1 = RT[b.id] ?? RO, r0 = RS[b.id] ?? endOf(RT, b.prev, RO), k = clamp((t - b.a) / Math.max(.1, b.b - b.a));
  if (b.id === 'reentry') { const kd = clamp((t - diveAt(b)) / DIVE); return lerp(r0, r1, Math.pow(kd, 1.7)); }
  if (b.id === 'boost') return lerp(r0, r1, inOut(clamp((t - boostAt(b)) / BOOST)));
  if (b.id === 'runaway') return lerp(r0, r1, k * k);
  return lerp(r0, r1, k);
}
const swOf = (t: number) => { const b = beatOf(t); if (!b) return 0; const to = endOf(SWT, b, 0), from = endOf(SWT, b.prev, 0); if (b.id === 'sun' || b.id === 'r-sun') return lerp(from, to, inOut(clamp((t - b.textAt) / 5))); return lerp(from, to, inOut(clamp((t - b.a) / Math.max(.6, b.settleEnd - b.a)))); };
const sunOf = (t: number) => { const b = beatOf(t); if (!b) return 0; const to = endOf(SUNT, b, 0), from = endOf(SUNT, b.prev, 0); return lerp(from, to, inOut(clamp((t - b.a) / Math.max(.6, b.settleEnd - b.a)))); };
/** the satellite: 1 on screen, fading out in the break-up, back in for the next one */
function satOf(t: number): number {
  const b = beatOf(t);
  if (!b) return 1;
  if (b.id === 'reentry') return 1 - clamp((t - diveAt(b) - DIVE) / .15);
  if (b.id === 'hold' && b.prev && b.prev.id === 'reentry') return 0;
  if (b.id === 'boost') return clamp((t - b.a - .4) / 1.4);
  return 1;
}
function setup(T: Timeline) {
  TL = T;
  const find = (id: string) => T.beats.find(b => b.id === id);
  // slow the time-lapse while a magnifier looks at the satellite
  const slow = (t: number) => { let f = 1; for (const id of ['drag', 'denser']) { const b = find(id); if (!b) continue; const k = clamp((t - b.a - .2) / 1.4) * (1 - clamp((t - b.b + 1.6) / 1.4)); f = Math.min(f, 1 - .975 * k); } return f; };
  let sA = -1, sB = -1, sk = 1;
  const rate = (t: number) => W0 * Math.pow(RO / rOf(t), 1.5) * slow(t) * (t > sA && t < sB ? sk : 1);
  const d1 = find('drag'), d2 = find('denser');
  const mid = (b: Clock) => (b.a + b.b) / 2;
  if (d1 && d2) {
    // stretch the time-lapse a little between the two magnifiers so the satellite is in the same place for both
    const I0 = K.integrator(rate, T.DURATION + 2), N = I0(mid(d2)) - I0(mid(d1)), Nm = I0(d2.a) - I0(d1.b), Nr = N - Nm;
    let m = Math.max(1, Math.round(N / (2 * Math.PI))), s = (2 * Math.PI * m - Nr) / Nm;
    if (s < .6) s = (2 * Math.PI * (m + 1) - Nr) / Nm;
    sA = d1.b; sB = d2.a; sk = s;
  }
  let I = K.integrator(rate, T.DURATION + 2);
  const off = (T.aspect === '9x16' ? -Math.PI / 2 : -Math.PI / 4) - (d1 ? I(mid(d1)) : 0), re = find('reentry'), ra = find('runaway') || re;
  if (re && ra) {
    const tEnd = diveAt(re) + DIVE, target = T.aspect === '9x16' ? .3 : 2.0, N = I(tEnd) - I(ra.a);
    let dl = target - (I(tEnd) + off); dl = ((dl % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
    const k2 = (N + dl) / N, base = rate;
    I = K.integrator(t => base(t) * (t > ra.a && t < tEnd ? k2 : 1), T.DURATION + 2);
  }
  const I2 = I;
  THf = (t: number) => I2(t) + off;
}

/* ================= drawing ================= */
const sphereSVG = (c: Cam, ctr: V3, r: number, role: string, lit = 0) => {
  const p = scr(c, ctr), Rr = 1.2247 * r * c.k, id = K.uid('gl'), hc = [p[0] - Rr * .38, p[1] - Rr * .42];
  return `<defs><radialGradient id="${id}" cx="${f1(hc[0])}" cy="${f1(hc[1])}" r="${f1(Rr * .7)}" gradientUnits="userSpaceOnUse">` +
    `<stop offset="0" stop-color="${col(role, 'glint')}" stop-opacity=".45"/><stop offset="1" stop-color="${col(role, 'glint')}" stop-opacity="0"/></radialGradient></defs>` +
    `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(Rr)}" fill="${col(role, 'body')}"/>` +
    `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(Rr)}" fill="url(#${id})" stroke="${lit > .01 ? K.mixHex(col(role, 'stroke'), K.accent(role), lit) : col(role, 'stroke')}" stroke-width="${f1(1.8 + 1.2 * lit)}"/>`;
};
const ringPts = (c: Cam, r: number, n = 120) => Array.from({ length: n + 1 }, (_, i) => scr(c, W(r, i / n * Math.PI * 2)));
/** a screen arrow: shaft and head; registers its head with keepClear and its colour with mark */
function arrow(p0: number[], p1: number[], colr: string, w: number, op: number, kind: string, on?: string) {
  if (op <= .01) return '';
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, hl = Math.min(L * .45, 6 + w * 3.2), hw = hl * .62;
  const b = [p1[0] - ux * hl, p1[1] - uy * hl], head = [p1, [b[0] - uy * hw, b[1] + ux * hw], [b[0] + uy * hw, b[1] - ux * hw]];
  K.mark(kind, colr, op, on);
  K.keepClear(kind, head, op);
  return pathEl([p0, b], colr, w, { op, cap: 'butt' }) + pathEl(head, colr, 1, { close: true, fill: colr, op });
}
/** the satellite on screen: a body and two panels across its path (dir: the direction it moves) */
function satSVG(p: number[], dir: number[], op: number, sc = 1, cS0?: string) {
  if (op <= .01) return '';
  const cS = cS0 || live('signal'), nx = -dir[1], ny = dir[0], bw = 7 * sc, pl = 19 * sc, pw = 5 * sc, PG = page();
  K.mark('satellite', cS, op);
  const P = (a: number, b: number) => [p[0] + dir[0] * a + nx * b, p[1] + dir[1] * a + ny * b];
  const panel = (s: number) => [P(-pw, s * (bw + 2 * sc)), P(pw, s * (bw + 2 * sc)), P(pw, s * (bw + pl)), P(-pw, s * (bw + pl))];
  return pathEl(panel(1), PG.bg, 1.6, { close: true, fill: cS, op }) + pathEl(panel(-1), PG.bg, 1.6, { close: true, fill: cS, op }) +
    pathEl([P(-bw, -bw), P(bw, -bw), P(bw, bw), P(-bw, bw)], PG.bg, 2, { close: true, fill: cS, op });
}
const tanAt = (th: number) => [-Math.sin(th), Math.cos(th)];
function draw(v: View, t: number) {
  const c = v.cam, ws: WS = v.ws || {}, PG = page();
  K.setLOD(c.k);
  const sw = swOf(t), sun = sunOf(t), r = rOf(t), th = THf(t), sat = satOf(t), O = scr(c, [0, 0, 0]), kk = 1.2247 * c.k;
  const H = AT * (1 + SWK * sw), lk = (id: string) => (ws.lit === id ? ws.litK ?? 1 : 0);
  let s = '';
  // the Sun at the left edge, its energy pouring in (rays) while it is active
  if (sun > .01) {
    const sc = SUNC(), d = Math.hypot(sc[0], sc[1]), u = [-sc[0] / d, -sc[1] / d], n = [-u[1], u[0]];
    const so = sun * (1 - (ws.sunOff ?? 0)), sp = scr(c, Q(sc[0], sc[1])), gg = K.uid('sg'), Rs = 1.2247 * SUNR * c.k;
    s += `<defs><radialGradient id="${gg}" cx="${f1(sp[0])}" cy="${f1(sp[1])}" r="${f1(Rs * 1.35)}" gradientUnits="userSpaceOnUse"><stop offset=".72" stop-color="${col('power', 'hot')}" stop-opacity=".35"/><stop offset="1" stop-color="${col('power', 'hot')}" stop-opacity="0"/></radialGradient></defs>`;
    s += `<g${K.opAttr(so)}><circle cx="${f1(sp[0])}" cy="${f1(sp[1])}" r="${f1(Rs * 1.35)}" fill="url(#${gg})"/>${sphereSVG(c, Q(sc[0], sc[1]), SUNR, 'power', lk('sun'))}</g>`;
    const segs: V3[][] = [-1.6, -.8, 0, .8, 1.6].map(o => { const a = Math.sqrt(SUNR * SUNR - o * o) + .15, e = Math.sqrt(Math.max(.1, (R + H * .55) ** 2 - o * o)); return [Q(sc[0] + n[0] * o + u[0] * a, sc[1] + n[1] * o + u[1] * a), Q(n[0] * o - u[0] * e, n[1] * o - u[1] * e)]; });
    s += K.rays(c, segs, t, { op: so });
  }
  // the air: a halo that fades with height, its dots, and the dashed lines of equal density
  const gid = K.uid('air'), Rh = (R + H * 1.3) * kk, airC = K.mixHex(col('air', 'mid'), col('air', 'face', 'lit'), Math.max(sw * .6, lk('air')));
  s += `<defs><radialGradient id="${gid}" cx="${f1(O[0])}" cy="${f1(O[1])}" r="${f1(Rh)}" gradientUnits="userSpaceOnUse"><stop offset="${(R / (R + H * 1.3)).toFixed(3)}" stop-color="${airC}" stop-opacity=".62"/><stop offset="${((R + H * .35) / (R + H * 1.3)).toFixed(3)}" stop-color="${airC}" stop-opacity=".26"/><stop offset="1" stop-color="${airC}" stop-opacity="0"/></radialGradient></defs>`;
  s += `<circle cx="${f1(O[0])}" cy="${f1(O[1])}" r="${f1(Rh)}" fill="url(#${gid})"/>`;
  const dc = col('air', 'stroke');
  let dots = '';
  DOTS.forEach((d, i) => { const rr = R + AT * d.q * (1 + SWK * sw), a = d.a + t * .025 * (i % 2 ? 1 : -1); dots += `<circle cx="${f1(O[0] + kk * rr * Math.cos(a))}" cy="${f1(O[1] + kk * rr * Math.sin(a))}" r="1.9"/>`; });
  s += `<g fill="${dc}" opacity=".6">${dots}</g>`;
  CONT.forEach((f, i) => { const rr = R + AT * f * (1 + SWK * sw); s += pathEl(ringPts(c, rr), dc, i === 1 ? 1.8 + 1.2 * lk('cont') : 1.3, { dash: '6 7', op: i === 1 ? .7 + .3 * lk('cont') : .55 }); });
  // Earth
  s += sphereSVG(c, [0, 0, 0], R, 'water', lk('earth'));
  // the orbits: the satellite's own track, and the higher one it started on (faster beat, boost)
  const tc = col('signal', 'stroke');
  if ((ws.outer ?? 0) > .01) s += pathEl(ringPts(c, RO), tc, 1.6, { dash: '3 8', op: ws.outer });
  if (sat > .01) s += pathEl(ringPts(c, r), tc, 1.4 + 1.2 * lk('orbit'), { dash: '10 8', op: (.45 + .45 * lk('orbit')) * sat });
  // the trail: where it has been over the last lap or so (a sinking orbit reads as a spiral)
  const tr: number[][] = [], tTr = 9;
  for (let i = 0; i <= 60; i++) { const tt = t - tTr * i / 60; if (tt < 0) break; const b = beatOf(tt); if (b && b.id === 'boost' && tt < b.a + .4 && beatOf(t)?.id === 'boost') break; tr.push(scr(c, W(rOf(tt), THf(tt)))); }
  const bNow = beatOf(t), alt = !!bNow && (['boost', 'r-fall', 'r-drag', 'r-sun'].includes(bNow.id) || (bNow.id === 'hold' && !!bNow.prev && bNow.prev.id !== 'reentry')), altC = live('ground');
  const trC = alt ? altC : live('signal');
  for (let j = 0; j < 4; j++) { const seg = tr.slice(j * 15, (j + 1) * 15 + 1); s += pathEl(seg, trC, 2.6 - j * .4, { op: sat * (.85 - j * .2) }); }
  // a ghost on the higher orbit, going round more slowly (faster beat)
  if ((ws.ghost ?? 0) > .01) { const g = ws.gth ?? th, gp = scr(c, W(RO, g)); s += `<g${K.opAttr(ws.ghost)}>${satSVG(gp, tanAt(g), 1, .9)}</g>`; K.moving('ghost', c, [W(RO - .3, g - .2), W(RO + .3, g + .2)]); }
  // the satellite, its heat in the re-entry, then its pieces
  const b = beatOf(t), p = scr(c, W(r, th)), dir = tanAt(th);
  const rb = b && b.id === 'reentry' ? b : b && b.id === 'hold' && b.prev && b.prev.id === 'reentry' ? b.prev : null;
  if (rb) {
    const t0 = diveAt(rb), kd = clamp((t - t0) / DIVE), heat = clamp(kd * 1.6 - .25), tb = t0 + DIVE, hot = col('power', 'hot');
    if (heat > .01 && t < tb + .4) {
      const tail: number[][] = []; for (let i = 0; i <= 12; i++) { const tt = t - .5 * i / 12; tail.push(scr(c, W(rOf(tt), THf(tt)))); }
      s += pathEl(tail, hot, 4 + 7 * heat, { op: .5 * heat * sat }) + K.circle(p, 10 + 16 * heat, hot, { op: .35 * heat * sat }) + K.circle(p, 6 + 6 * heat, hot, { op: .8 * heat * sat });
      K.mark('heat', hot, heat * sat);
    }
    if (t >= tb) {
      const kb = clamp((t - tb) / BREAK), P0 = scr(c, W(RT.reentry, THf(tb))), d0 = tanAt(THf(tb)), rg = K.rng(5), n = [-d0[1], d0[0]];
      if (kb < .25) s += K.circle(P0, 30 + 40 * kb, hot, { op: .45 * (1 - kb / .25) });
      for (let i = 0; i < 5; i++) {
        const sp = 90 + rg() * 110, sd = (rg() - .5) * 120, rr = 8 + rg() * 5, q = [P0[0] + d0[0] * sp * kb + n[0] * sd * kb, P0[1] + d0[1] * sp * kb + n[1] * sd * kb];
        const q2 = [q[0] - d0[0] * 34, q[1] - d0[1] * 34], op = Math.pow(1 - kb, .6);
        s += pathEl([q2, q], hot, rr * .9, { op: op * .7 }) + K.circle(q, rr * 2.4, hot, { op: op * .3 }) + K.circle(q, rr, hot, { op });
      }
      if (kb < .3) K.mark('heat', hot, 1);
    }
  }
  if (ws.flame && ws.flame > .01 && sat > .01) {
    const hot = col('power', 'hot'), bk = [p[0] - dir[0] * 11, p[1] - dir[1] * 11], n = [-dir[1], dir[0]], L = 32 + 6 * Math.sin(t * 23);
    s += pathEl([[bk[0] + n[0] * 8, bk[1] + n[1] * 8], [bk[0] - dir[0] * L, bk[1] - dir[1] * L], [bk[0] - n[0] * 8, bk[1] - n[1] * 8]], hot, 1, { close: true, fill: hot, op: ws.flame });
    K.mark('flame', hot, ws.flame);
  }
  s += satSVG(p, dir, sat, 1, alt ? altC : undefined);
  if (sat > .01) K.moving('satellite', c, [W(r - .35, th - .15), W(r + .35, th + .15), W(r - .35, th + .15), W(r + .35, th - .15)]);
  return s;
}

/* ================= the magnifier: the satellite close up ================= */
/** air molecules streaming at the satellite (it flies to the right), bouncing off its front; the drag arrow behind it.
 *  dn: how dense the air is (1 thin, more: denser) */
function dragIn(C0: number[], Rb: number, t: number, dn: number, grow: number) {
  const PG = page(), sc = Rb / 200, cx = C0[0], cy = C0[1];
  let s = `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(Rb + 2)}" fill="${PG.surface}"/>`;
  // the molecules: dots coming from the right; those that meet the satellite's front bounce back off it
  const fx = cx + 34 * sc, hh = 92 * sc, mc = K.markOn('air', PG.surface, 3), rg = K.rng(3), N = Math.round(30 * dn);
  K.mark('air-molecules', mc, 1, PG.surface);
  for (let i = 0; i < N; i++) {
    const y0 = cy + (rg() * 2 - 1) * Rb * .85, ph = rg(), span = Rb * 2.2, sp = (95 + 30 * rg()) * sc;
    let x = cx + Rb * 1.1 - (((t * sp) / span + ph) % 1) * span, y = y0, op = 1;
    if (Math.abs(y0 - cy) < hh && x < fx) { const back = fx - x; x = fx + back * .55; y = y0 + (y0 >= cy ? 1 : -1) * back * .7; op = Math.max(0, 1 - back / (Rb * .5)); }
    if (op > .02) s += K.circle([x, y], 4.2 * sc, mc, { op });
  }
  // the satellite, side on: the body and its two panels across the flow
  const st = col('structure', 'stroke'), bx = cx - 30 * sc;
  s += pathEl([[bx - 2 * sc, cy - hh + 4 * sc], [bx - 2 * sc, cy + hh - 4 * sc]], st, 3 * sc);
  [-1, 1].forEach(k => { const y0 = cy + k * 34 * sc, y1 = cy + k * hh; s += `<rect x="${f1(bx - 12 * sc)}" y="${f1(Math.min(y0, y1))}" width="${f1(20 * sc)}" height="${f1(Math.abs(y1 - y0))}" fill="${col('signal', 'face')}" stroke="${st}" stroke-width="2"/>`; });
  s += `<rect x="${f1(bx - 34 * sc)}" y="${f1(cy - 34 * sc)}" width="${f1(68 * sc)}" height="${f1(68 * sc)}" rx="${f1(4 * sc)}" fill="${live('signal')}" stroke="${st}" stroke-width="2.4"/>`;
  // which way it flies (a small arrow above), and the drag holding it back (behind it, growing with the density)
  const ink = PG.muted;
  s += arrow([bx - 30 * sc, cy - 128 * sc], [bx + 40 * sc, cy - 128 * sc], ink, 2.4, 1, 'motion', PG.surface);
  const dcol = K.markOn('power', PG.surface, 3), L = (48 + 44 * (dn - 1)) * sc * grow;
  if (grow > .02) s += arrow([bx - 40 * sc, cy], [bx - 40 * sc - L, cy], dcol, 7 * sc, 1, 'drag', PG.surface);
  return s;
}
/* the magnifier sits upper right (16:9) or in the middle of the phone (9:16), the caption under it (16:9) or over it */
const BUB = () => A({ c: [1330, 410], r: 215 }, { c: [470, 905], r: 170 });
/** a tag inside the magnifier, under the drag arrow */
const inTag = (b: Clock, id: string, t: number) => { if (!has(b, id)) return ''; const B = BUB(); return K.tagItem(b, id, t, B.c[0] - B.r * .5, B.c[1] + B.r * .32, 'middle'); };
const magTag = (b: Clock, id: string, t: number) => { if (!has(b, id)) return ''; const B = BUB(); const p = A([B.c[0] + B.r * .45, B.c[1] - B.r - 26], [K.FR.safe.x0 + 4, B.c[1] - B.r * .72]); return K.tagItem(b, id, t, p[0], p[1], 'start'); };
/** a tag just outside the magnifier: kx -1 on its left, +1 on its right; ky the height (fraction of its radius) */
const sideTag = (b: Clock, id: string, t: number, kx: number, ky: number) => {
  if (!has(b, id)) return '';
  const B = BUB(), y = B.c[1] + ky * B.r;
  const p = kx < 0 ? A([B.c[0] - B.r - 16, y], [K.FR.safe.x0 + 4, y]) : [B.c[0] + B.r + 16, y];
  return K.tagItem(b, id, t, p[0], p[1], (kx < 0 ? A('end', 'start') : 'start') as any);
};
function magnifier(b: Clock, t: number, c: Cam, dn: number, id: string) {
  const B = BUB(), leave = b.unreveal(t, .8), t0 = b.revealStart, src = scr(c, W(rOf(t), THf(t)));
  const grow = has(b, 'dg') ? clamp((t - b.at('dg') + .4) / .8) : has(b, 'md') ? 1 + clamp((t - b.at('md') + .4) / .8) * 0 : 1;
  const bb: K.Bubble = { src, r1: A(26, 22), c: B.c, r2: B.r, acc: K.accent(b.acc), chipId: id, cone: 'apart', inner: () => dragIn(B.c, B.r, t, dn, grow) };
  const inBeat = t >= b.a && t <= b.b;
  return (inBeat ? K.bubbleCone(bb, t - t0, leave) : '') + K.bubble(bb, t - t0, leave);
}

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const C = {
  /** Earth, its air and the orbit, the caption on the right (16:9) or above (9:16) */
  wide: () => A(cam(70, [0, 0, 0], 620, 600), cam(50, [0, 0, 0], 470, 1038)),
  /** Earth lower left, the magnifier upper right (16:9); Earth low on the phone, the magnifier above it */
  bub: () => A(cam(64, [0, 0, 0], 560, 640), cam(46, [0, 0, 0], 700, 1300)),
  /** the last picture: Earth in the middle */
  hold: () => A(cam(70, [0, 0, 0], 960, 560), cam(50, [0, 0, 0], 470, 1038)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
const P = (c: Cam, q: V3) => scr(c, q) as [number, number];
/** captions anchor on Earth's limb (it never moves): its right edge (16:9), its top (9:16) */
const earthCap = (c: Cam) => A(capH(P(c, W(R, 0)), 'right', { x: 1180 }), capV(P(c, W(R, -Math.PI / 2)), 'top'));
const capBub = (): K.CapPlaceLike => { const B = BUB(); return A(capH([B.c[0], B.c[1] + B.r], 'down', { y: B.c[1] + B.r + 60 }), capV([B.c[0], B.c[1] - B.r], 'top')); };
const lab = (b: Clock, id: string, t: number, c: Cam, q: V3, h: number[], v: number[], ah: 'start' | 'end' = 'start', av: 'start' | 'end' = 'start') => {
  if (!has(b, id)) return '';
  const p = P(c, q);
  return K.label(b, id, t, p, A([p[0] + h[0], p[1] + h[1]], [p[0] + v[0], p[1] + v[1]]), A(ah, av) as any);
};
/* the tag: ONE, carried from the first beat to the end */
const NTS = { id: 'nts', text: 'SCHEMATIC · NOT TO SCALE', phase: 'reveal' as const, at: .3, until: 'keep' as const };
const ntsTag = (b: Clock, t: number) => { if (!has(b, 'nts')) return ''; const p = A([K.FR.safe.x0 + 4, 165], [K.FR.safe.x0 + 4, 1468]); return K.tagItem(b, 'nts', t, p[0], p[1], 'start'); };

/* ================= per beat ================= */
const litK = (b: Clock, t: number) => clamp((t - b.textAt + .35) / .35) * (1 - clamp((t - b.readEnd) / .35));
/** the satellite once more, above the labels and the tag, so a plate never hides it */
function satTop(t: number, c: Cam) {
  const sat = satOf(t);
  if (sat <= .01) return '';
  const b = beatOf(t), th = THf(t), alt = !!b && (['boost', 'r-fall', 'r-drag', 'r-sun'].includes(b.id) || (b.id === 'hold' && !!b.prev && b.prev.id !== 'reentry'));
  return satSVG(scr(c, W(rOf(t), th)), tanAt(th), sat, 1, alt ? live('ground') : undefined);
}
function view(b: Clock, t: number, c: Cam, over: string, cap: K.CapPlaceLike, lit?: string, extra: Partial<WS> = {}): View {
  return { level: 'L1', cam: c, ws: { ...(lit ? { lit, litK: litK(b, t) } : {}), ...extra }, over: over + satTop(t, c), cap };
}
/** the satellite's two arrows in the orbit beat: sideways (along its path) and falling (towards Earth) */
function orbitArrows(b: Clock, t: number, c: Cam) {
  const r = rOf(t), th = THf(t), k = clamp((t - b.textAt) / .8) * (1 - clamp((t - b.b + 1) / .8)) * (K.FR.vertical ? clamp((.35 - Math.sin(th)) / .3) : 1), p = scr(c, W(r, th)), d = tanAt(th), n = [-Math.cos(th), -Math.sin(th)];
  const ac = K.markOn('signal', page().bg, 3);
  return arrow([p[0] + d[0] * 16, p[1] + d[1] * 16], [p[0] + d[0] * 70, p[1] + d[1] * 70], ac, 3.4, k, 'sideways') + arrow([p[0] + n[0] * 14, p[1] + n[1] * 14], [p[0] + n[0] * 46, p[1] + n[1] * 46], ac, 3.4, k, 'falling');
}
/** an action region around the satellite */
const satPts = (t: number): V3[] => { const r = rOf(t), th = THf(t); return [W(r - .5, th - .3), W(r + .5, th + .3), W(r - .5, th + .3), W(r + .5, th - .3)]; };

/* ================= the beat library (captions are sourced in script.md) ================= */
const beats: Record<string, BeatDef> = {
  hook: {
    acc: 'signal',
    text: 'After nearly 22 years in space, NASA’s Swift telescope fell back to Earth on 4 November. Here’s how thin air pulls a satellite down.',
    short: 'After nearly 22 years in space, NASA’s Swift telescope fell back to Earth on 4 November. Here’s how thin air pulls a satellite down.',
    shot: C.wide,
    items: [NTS],
    view: (b, t) => { const c = b.cam(t); return view(b, t, c, ntsTag(b, t), earthCap(c)); },
  },
  orbit: {
    acc: 'signal',
    text: 'A satellite is always falling, but it moves sideways so fast, about 7.8 km a second, that it keeps missing Earth.',
    short: 'A satellite is always falling, but it moves sideways so fast, about 7.8 km a second, that it keeps missing Earth.',
    shot: C.wide,
    items: [NTS, { id: 'ob', text: 'ORBIT', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + orbitArrows(b, t, c) + lab(b, 'ob', t, c, W(RO, A(2.45, -1.0)), [-60, 90], [60, -40], 'end', 'start');
      return view(b, t, c, over, earthCap(c), 'orbit');
    },
  },
  air: {
    acc: 'air',
    text: 'Even hundreds of kilometres up, the atmosphere isn’t completely gone: a faint trace of gas is still there.',
    shot: C.wide,
    items: [NTS, { id: 'ta', text: 'THIN AIR', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'ta', t, c, W(R + AT * .95, A(2.6, 3.9)), [-70, 60], [-10, -90], 'end', 'start');
      return view(b, t, c, over, earthCap(c), 'air');
    },
  },
  drag: {
    acc: 'power',
    text: 'Every lap, the satellite ploughs through that gas. The faint drag holds it back, and its orbit slowly sinks.',
    short: 'The satellite ploughs through that thin gas every lap. The drag holds it back, and its orbit slowly sinks.',
    shot: C.bub, reveal: .8, push: 0,
    items: [NTS, { id: 'cu', text: 'CLOSE UP', phase: 'reveal', at: .5, until: 'read' }, { id: 'am', text: 'AIR MOLECULES', at: 1.2 }, { id: 'dg', text: 'DRAG', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + magnifier(b, t, c, 1, 'cu') + magTag(b, 'cu', t) + sideTag(b, 'am', t, 1, A(-.55, -.6)) + inTag(b, 'dg', t);
      return view(b, t, c, over, capBub());
    },
  },
  faster: {
    acc: 'signal',
    text: 'Strangely, it speeds up as it sinks: the lower the orbit, the faster a satellite has to travel.',
    short: 'Strangely, it speeds up as it sinks: a lower orbit is a faster one.',
    shot: C.wide,
    items: [NTS, { id: 'sl', text: 'HIGHER: SLOWER', at: 1.2 }, { id: 'fs', text: 'LOWER: FASTER', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t), g = clamp((t - b.settleEnd) / 1) * (1 - clamp((t - b.b + 1.2) / 1)), t0 = b.settleEnd;
      const gth = THf(t0) + W0 * (t - t0) * .82;
      const over = ntsTag(b, t) + lab(b, 'sl', t, c, W(RO, A(2.55, 3.75)), [-60, 90], [-190, -150], 'end', 'start') + lab(b, 'fs', t, c, W(rOf(b.b), A(.55, .05)), [80, 70], [-30, 120], 'start', 'end');
      return view(b, t, c, over, earthCap(c), 'orbit', { ghost: g, gth, outer: g });
    },
  },
  sun: {
    acc: 'power',
    text: 'When the Sun is active, it adds extra energy to the upper atmosphere, and the air there rises and swells outward.',
    short: 'An active Sun adds extra energy to the upper atmosphere, and the air there swells outward.',
    shot: C.wide,
    items: [NTS, { id: 'su', text: 'ACTIVE SUN', at: 1.2 }, { id: 'sw', text: 'AIR SWELLS', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'su', t, c, A<V3>(Q(SUNC()[0] + SUNR * .8, SUNC()[1] - SUNR * .45), Q(SUNC()[0] + SUNR * .645, SUNC()[1] - SUNR * .764)), [40, -100], [40, 5]) + lab(b, 'sw', t, c, W(R + AT * 1.1, A(2.6, .2)), [-60, 60], [-30, 110], 'end', 'end');
      return view(b, t, c, over, earthCap(c), 'sun');
    },
  },
  denser: {
    acc: 'power',
    text: 'Denser air rises to the satellite’s height, so drag grows. Recent solar activity did just this to Swift.',
    short: 'Denser air rises to the satellite’s height, so drag grows: recent solar activity did this to Swift.',
    shot: C.bub, reveal: .8, push: 0,
    items: [NTS, { id: 'cu', text: 'CLOSE UP', phase: 'reveal', at: .5, until: 'read' }, { id: 'dc', text: 'DENSER AIR', at: 1.2 }, { id: 'md', text: 'MORE DRAG', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + magnifier(b, t, c, 2.3, 'cu') + magTag(b, 'cu', t) + lab(b, 'dc', t, c, W(R + AT * CONT[1] * (1 + SWK), -2.5), [-40, -90], [-300, 100], 'end', 'start') + inTag(b, 'md', t);
      return view(b, t, c, over, capBub(), 'cont', { sunOff: K.FR.vertical ? inOut(clamp((t - b.a) / Math.max(.6, b.settleEnd - b.a))) : 0 });
    },
  },
  runaway: {
    acc: 'power',
    text: 'Lower down, the air is denser still, so the drag keeps growing: Swift went from 275 km up to re-entry in about two weeks.',
    short: 'Lower down the air is denser still: Swift went from 275 km up to re-entry in about two weeks.',
    shot: C.wide,
    items: [NTS, { id: 'lo', text: 'LOWER: DENSER', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'lo', t, c, W(R + AT * CONT[0] * (1 + SWK), A(2.35, .1)), [-80, 110], [-40, 120], 'end', 'end');
      return view(b, t, c, over, earthCap(c), 'cont', { sunOff: K.FR.vertical && b.prev && b.prev.id === 'denser' ? 1 - inOut(clamp((t - b.a) / Math.max(.6, b.settleEnd - b.a))) : 0 });
    },
  },
  reentry: {
    acc: 'power',
    text: 'Near 120 km up, moving at about 28,000 km/h, it plunges into denser air, heats up, breaks apart and mostly burns away.',
    short: 'Near 120 km up, at about 28,000 km/h, it heats up, breaks apart and mostly burns away.',
    shot: C.wide,
    items: [NTS, { id: 'bu', text: 'BURN-UP', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), t0 = diveAt(b), k = clamp((t - t0) / (DIVE + BREAK));
      if (k > 0 && k < 1) K.action('re-entry', c, satPts(t));
      // the label names the place it will burn up (read, then watch)
      const end = W(R + .7, THf(t0 + DIVE));
      const over = ntsTag(b, t) + lab(b, 'bu', t, c, end, [90, 20], [30, -100], 'start', 'start');
      return view(b, t, c, over, earthCap(c));
    },
  },
  boost: {
    acc: 'signal',
    text: 'Low satellites with engines fire them now and then to climb back up. Without one, drag wins in the end.',
    shot: C.wide,
    items: [NTS, { id: 'ho', text: 'HIGHER ORBIT', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), t0 = boostAt(b), k = clamp((t - t0) / BOOST);
      if (k > 0 && k < 1) K.action('climbing', c, satPts(t));
      const fl = clamp((t - t0) / .3) * (1 - clamp((t - t0 - BOOST + .3) / .3));
      const over = ntsTag(b, t) + lab(b, 'ho', t, c, W(RO, 2.5), [-60, 90], [-30, 110], 'end');
      return view(b, t, c, over, earthCap(c), 'orbit', { flame: fl, outer: clamp((t - b.a) / 1) * (1 - clamp((t - b.b + 1) / 1)) });
    },
  },
  'r-fall': {
    acc: 'signal',
    text: 'A satellite in orbit is always falling, but it moves sideways fast enough to keep missing Earth.',
    shot: C.wide, push: 0, items: [NTS],
    view: (b, t) => { const c = b.cam(t); return view(b, t, c, ntsTag(b, t), earthCap(c), 'orbit'); },
  },
  'r-drag': {
    acc: 'air',
    text: 'Thin air drags on it every lap and its orbit sinks, and lower down the air is denser, so the fall speeds up.',
    shot: C.wide, push: 0, items: [NTS],
    view: (b, t) => { const c = b.cam(t); return view(b, t, c, ntsTag(b, t), earthCap(c), 'air'); },
  },
  'r-sun': {
    acc: 'power',
    text: 'An active Sun swells the upper air and speeds up the fall; in the end the satellite mostly burns up.',
    shot: C.wide, push: 0, items: [NTS],
    view: (b, t) => { const c = b.cam(t); return view(b, t, c, ntsTag(b, t), earthCap(c), 'sun'); },
  },
  hold: {
    acc: 'signal', text: '', shot: C.hold, items: [NTS],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: {}, over: ntsTag(b, t) + satTop(t, c) }; },
  },
};

const world: K.World = { slug: 'satellite-drag', title: 'How thin air pulls a satellite *down*', beats, draw, setup };
export default world;
