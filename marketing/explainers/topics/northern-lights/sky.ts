/* World W1 (level L2): a 300 km tile of northern land under the auroral oval, and the sky above it up to 700 km.
 * 1 unit = 1 km, true proportions (heights and widths at the same scale). The curtain hangs above the tile's far side,
 * along the oval (east-west), from about 95 km to 440 km: a fringe of nitrogen blue-purple at its lowest edge, oxygen
 * green up to about 300 km, oxygen red above (UCAR: green 100-300 km, red above 300 km). Field lines stand almost
 * vertical this close to the pole; electrons ride down them into the curtain. Clouds sit at about 5-10 km.
 * Level L3 is drawn here too: the atom, a SCHEMATIC inside a magnifier bubble (three levels of one oxygen atom). */
import * as K from '../../kit/src';
import type { V3, Cam } from '../../kit/src';
import { glowCol, electrons } from './space';
const { add, mul, scr, clamp, seg, lerp, f1, col, live, page, SW, inOut } = K;
const path = K.path;

export const HALF = 150, SLAB = 18;
const CU = -6, CV = -40, D = 140, DU = .958, DV = -.287;    // the curtain runs along (DU, DV), folds along (-DV, DU)
export const Z_BOT = 96, Z_GREEN = 300, Z_TOP = 440, Z_FIELD = 720;
/** the curtain's base line at s in -1..1 (west to east), folding slowly with time */
export function base(s: number, t: number): V3 {
  const w = 24 * Math.sin(2.4 * s + .2 * t) + 9 * Math.sin(5.7 * s - .3 * t + 1);
  return [CU + D * s * DU - w * DV, CV + D * s * DV + w * DU, 0];
}
export const zBot = (s: number, t: number) => Z_BOT + 5 * Math.sin(3.1 * s + .5 * t);
export const at = (s: number, z: number, t: number): V3 => { const b = base(s, t); return [b[0], b[1], z]; };
/** the ground point under the curtain's west end (where the altitude ruler stands) */
export const RULER: V3 = [CU - D * 1.04 * DU, CV - D * 1.04 * DV, 0];

const LAKES: [number, number][][] = [
  [[30, 60], [62, 48], [80, 70], [70, 96], [40, 102], [24, 84]],
  [[-90, 20], [-60, 6], [-44, 28], [-62, 52], [-92, 44]],
  [[96, -40], [118, -52], [130, -30], [112, -12], [94, -20]],
  [[-20, 120], [6, 110], [14, 132], [-8, 140]],
];
const CLOUDS: [number, number, number, number][] = [[46, 18, 4.2, 5.6], [60, 8, 3.8, 5], [32, 32, 4, 5.2], [72, 22, 3.4, 4.4], [-70, 96, 4, 5.2], [-56, 108, 3.6, 4.6]];   // tops at 6-9 km

export type Glow = { op: number; green: number; red: number; fringe: number; t: number; dim?: number };
export type SkyO = { t: number; glow: Glow; field?: number; fieldLive?: boolean; e?: number; ruler?: number; lit?: { fringe?: boolean }; extra?: (c: Cam) => string; low?: number };
export function sky(c: Cam, o: SkyO) {
  K.setLOD(c.k);
  const t = o.t;
  let s = K.em(K.stage(-HALF, -HALF, HALF, HALF, SLAB, [.4, .75]), c, 'ground');
  s += K.em(LAKES.map(L => K.onW(L, 0.02, 'mid', 'stroke', 1.1)), c, 'water');
  if ((o.ruler ?? 0) > 0) s += ruler(c, o.ruler!);
  s += curtain(c, o.glow);
  if ((o.field ?? 0) > 0) s += fieldLines(c, t, o.field!, !!o.fieldLive);
  if ((o.e ?? 0) > 0) s += rain(c, t, o.e!);
  s += K.em(K.union(CLOUDS.flatMap(([u, v, w, r]) => [K.puff([u, v, w], r, 2), K.puff([u + r * .8, v - r * .5, w - 1], r * .75, 2)]), 'face'), c, 'air');
  if (o.extra) s += o.extra(c);
  return s;
}
/** the altitude ruler: a vertical line on the ground under the curtain's west end, a tick every 100 km */
function ruler(c: Cam, op: number) {
  const m = page().muted, a = scr(c, RULER), b = scr(c, add(RULER, [0, 0, 500]));
  let s = path([a, b], m, 1.4, { op });
  for (let z = 100; z <= 500; z += 100) { const p = scr(c, add(RULER, [0, 0, z])); s += path([[p[0] - 7, p[1]], [p[0] + 7, p[1]]], m, 1.4, { op }); }
  return s;
}
const NR = 64;
const flick = (i: number, t: number) => { const u = i / NR, band = .7 + .3 * Math.sin(u * 9.4 - t * .5); return band * (.62 + .38 * Math.sin(t * (.9 + (i % 7) * .13) + i * 2.17) * Math.sin(t * .37 + i * .7)); };
/** a fold turned toward the eye looks brighter (more glowing air along the line of sight) */
function foldK(u: number, t: number) {
  const a = base(u - .01, t), b = base(u + .01, t), du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv) || 1, sx = Math.abs(du - dv) * .866 / L;
  return clamp(.55 / (sx + .2), .5, 1.25);
}
/** the curtain: a faint glow band behind rays standing along the field (green low, red high, dashed), and the
 *  nitrogen fringe along the lowest edge. Each band's strength is 0..1 (rest .35); in mono and accent palettes the
 *  bands stay apart by form: solid green rays, dashed red rays, a thick fringe line. */
export function curtain(c: Cam, g: Glow) {
  if (g.op <= .003) return '';
  const t = g.t, bg = page().bg, cG = glowCol('green', bg), cR = glowCol('red', bg), cB = glowCol('blue', bg);
  let s = '';
  const bot: number[][] = [], gTop: number[][] = [], rTop: number[][] = [];
  for (let i = 0; i <= 48; i++) { const u = -1 + 2 * i / 48; bot.push(scr(c, at(u, zBot(u, t), t))); gTop.push(scr(c, at(u, Z_GREEN, t))); rTop.push(scr(c, at(u, Z_TOP, t))); }
  const op = g.op;
  s += `<path d="${K.pth(bot.concat(gTop.slice().reverse()), true)}" fill="${cG}" fill-opacity="${(.13 * op * (.35 + .65 * g.green)).toFixed(3)}"/>`;
  s += `<path d="${K.pth(gTop.concat(rTop.slice().reverse()), true)}" fill="${cR}" fill-opacity="${(.08 * op * (.35 + .65 * g.red)).toFixed(3)}"/>`;
  for (let i = 0; i < NR; i++) {
    const u = -1 + 2 * (i + .5) / NR, f = flick(i, t) * foldK(u, t), z0 = zBot(u, t) + 8;
    const zg = lerp(190, 290, .5 + .5 * Math.sin(i * 1.3 + t * .4));
    const gop = op * (.35 + .65 * g.green) * f, rop = op * (.35 + .65 * g.red) * f;
    s += path([scr(c, at(u, z0, t)), scr(c, at(u, 175, t))], cG, 2.2 * SW, { op: gop });
    s += path([scr(c, at(u, 175, t)), scr(c, at(u, zg, t))], cG, 1.8 * SW, { op: gop * .6 });
    if (i % 2 === 0) s += path([scr(c, at(u, Z_GREEN + 12, t)), scr(c, at(u, Z_TOP - 20 * f, t))], cR, 1.8 * SW, { op: rop * .8, dash: '7 6' });
  }
  const fw = (g.dim ?? 1) * (3.4 + 1.6 * g.fringe) * SW;
  s += path(bot, cB, fw, { op: op * (.4 + .6 * g.fringe) });
  K.mark('aurora-green', cG, op * g.green); K.mark('aurora-red', cR, op * g.red); K.mark('aurora-fringe', cB, op * g.fringe);
  K.moving('curtain', c, [at(-1, Z_BOT - 10, t), at(1, Z_BOT - 10, t), at(-1, Z_TOP, t), at(1, Z_TOP, t)]);
  return s;
}
/** field lines: nearly vertical this close to the pole, pointing down into the ground (north); dashed, chevrons */
function fieldLines(c: Cam, t: number, op: number, liveOn: boolean) {
  let s = '';
  [-.86, -.43, 0, .43, .86].forEach((u, i) => {
    const b = base(u, 0), top: V3 = [b[0] - 18, b[1] - 18, Z_FIELD], low: V3 = [b[0], b[1], Z_TOP + 20];
    s += K.fieldLoop([scr(c, top), scr(c, low)], t, { role: 'structure', op: op * (liveOn ? 1 : .55), period: 3, offset: i * .2 });
  });
  return s;
}
/** electrons raining down the field lines into the curtain, stopping where they hit the air (95-300 km) */
function rain(c: Cam, t: number, op: number) {
  const paths: number[][][] = [];
  for (let i = 0; i < 12; i++) {
    const u = -.9 + 1.8 * ((i * .618) % 1), b = base(u, 0), zEnd = lerp(Z_BOT + 4, 280, (i * .37) % 1);
    paths.push([scr(c, [b[0] - 18, b[1] - 18, Z_FIELD]), scr(c, [b[0], b[1], zEnd])]);
  }
  return electrons(paths, t, op, .8, 4.2);
}

/* ================= L3: one oxygen atom (SCHEMATIC), drawn flat inside a bubble ================= */
export type AtomO = {
  /** times (s): the electron's hit, the drop that gives green light (from the top level to the middle one), the drop
   *  that gives red light (middle to the ground level), a collision that empties the middle level with no light */
  hit?: number; green?: number; red?: number; bump?: number;
  /** neighbour molecules drifting round the atom (the crowded lower air) */
  crowd?: number;
  /** time-lapse dial: its hand turns once per `per` s of the beat (one minute at the time-lapse) */
  dial?: { a: number; per: number; op: number };
};
const LV = [78, 104, 128], OUTER_A = -2.25;
/** where the atom's outer electron sits on level `lv` (0 ground, 1 middle, 2 top): for a label's leader */
export const atomPt = (bc: number[], R: number, _t: number, lv: number) => { const k = R / 172; return [bc[0] + LV[lv] * k * Math.cos(OUTER_A), bc[1] + LV[lv] * k * Math.sin(OUTER_A)]; };
/** the atom: nucleus, two inner shells, the outer electron on one of three levels; light leaves as a wave packet */
export function atom(bc: number[], R: number, t: number, o: AtomO) {
  const k = R / 172, PG = page(), sf = PG.surface, ink = col('structure', 'stroke'), mid = col('structure', 'mid'), mu = PG.muted;
  const cG = glowCol('green', sf), cR = glowCol('red', sf), cE = K.markOn('power', sf, 3.4), cL = live('signal');
  let s = '';
  // the levels: the ground orbit solid, the two higher levels dashed
  s += K.circle(bc, 40 * k, 'none', { stroke: mu, w: 1.3, op: .7 });
  LV.forEach((r, i) => { s += K.circle(bc, r * k, 'none', { stroke: mu, w: 1.4, op: i ? .55 : .8, dash: i ? '5 5' : undefined }); });
  s += K.circle(bc, 15 * k, mid, { stroke: ink, w: 2 });
  // inner electrons, slowly orbiting
  for (let i = 0; i < 2; i++) { const a = t * .7 + i * Math.PI; s += K.circle([bc[0] + 40 * k * Math.cos(a), bc[1] + 40 * k * Math.sin(a)], 5.2 * k + 1.5, ink); }
  for (let i = 0; i < 5; i++) { const a = OUTER_A + (i + 1) * 2 * Math.PI / 6; s += K.circle([bc[0] + LV[0] * k * Math.cos(a), bc[1] + LV[0] * k * Math.sin(a)], 5.6 * k + 1.5, ink); }
  // the outer electron: its level over time
  const lvl = levelAt(t, o), a6 = OUTER_A, r6 = lerp(LV[0], LV[lvl.to], lvl.k) * k;
  const lit = lvl.to > 0 && lvl.k > .5;
  const pe = [bc[0] + r6 * Math.cos(a6), bc[1] + r6 * Math.sin(a6)];
  if (lit) { s += K.circle(pe, 11 * k + 3, 'none', { stroke: cL, w: 2.2 }); K.mark('lifted', cL, 1, sf); }
  s += K.circle(pe, 6.2 * k + 1.8, lit ? cL : ink);
  // the incoming electron: in from the upper left, a flash on the hit, out to the right
  if (o.hit !== undefined) {
    const hk = seg(t, o.hit - .8, o.hit), ok = seg(t, o.hit, o.hit + .7);
    if (hk > 0 && hk < 1) { const p = [lerp(bc[0] - R * .95, pe[0], hk), lerp(bc[1] - R * .55, pe[1], hk)]; s += K.path([[p[0] - 26 * k, p[1] - 15 * k], p], cE, 2.4, { op: .6 }) + K.circle(p, 6 * k + 1.5, cE); K.mark('electron-in', cE, 1, sf); }
    if (ok > 0 && ok < 1) { const p = [lerp(pe[0], bc[0] + R * .9, ok), lerp(pe[1], bc[1] - R * .2, ok)]; s += K.circle(p, 6 * k + 1.5, cE, { op: 1 - ok }); s += K.pulse(pe, ok, cE); }
  }
  // light: a wave packet leaving the atom (the red one has the longer wave: 630 nm against 557.7 nm)
  const packet = (t0: number, colr: string, lam: number, dir: number, dashed: boolean) => {
    const pk = seg(t, t0, t0 + 1.8); if (pk <= 0 || pk >= 1) return '';
    const d = [Math.cos(dir), Math.sin(dir)], n = [-d[1], d[0]], r0 = lerp((LV[2] + 6) * k, R * .42, inOut(pk)), fade = 1 - seg(pk, .8, 1);
    const pts: number[][] = [];
    for (let j = 0; j <= 72; j++) { const x = j / 72 * 130 * k, env = Math.sin(Math.PI * j / 72) ** .7, y = Math.sin(x / (lam * k) * 2 * Math.PI) * 15 * k * env; pts.push([bc[0] + d[0] * (r0 + x) + n[0] * y, bc[1] + d[1] * (r0 + x) + n[1] * y]); }
    K.mark('light', colr, fade, sf);
    return K.path(pts, colr, 10, { op: .22 * fade }) + K.path(pts, colr, 4, { op: fade, dash: dashed ? '10 6' : undefined }) + K.headAt(pts[pts.length - 1], dir, 16, colr, fade);
  };
  if (o.green !== undefined) s += packet(o.green, cG, 20, -.6, false);
  if (o.red !== undefined) s += packet(o.red, cR, 20 * 630 / 557.7, -.6, true);
  // the crowd: nitrogen molecules (two joined atoms) drifting; one of them strikes the atom at `bump`
  if ((o.crowd ?? 0) > 0) {
    for (let i = 0; i < 5; i++) {
      const ph = i * 1.256 + .4, rr = R * (.66 + .1 * Math.sin(i * 2.1)), a = ph + t * .23 * (i % 2 ? 1 : -1);
      let p = [bc[0] + rr * Math.cos(a), bc[1] + rr * Math.sin(a)];
      if (i === 0 && o.bump !== undefined) { const bk = seg(t, o.bump - 1.1, o.bump), back = seg(t, o.bump, o.bump + 1.2); p = [lerp(p[0], pe[0] + 16 * k, inOut(bk) * (1 - back * .8)), lerp(p[1], pe[1] - 10 * k, inOut(bk) * (1 - back * .8))]; }
      s += molecule(p, a, k, o.crowd!);
    }
    if (o.bump !== undefined) { const hk = seg(t, o.bump, o.bump + 1); if (hk > 0 && hk < 1) s += heatMarks(pe, hk, k); }
  }
  if (o.dial && o.dial.op > .003) {
    const dc = [bc[0], bc[1] + R * .74], dr = 22 * k + 8, a = -Math.PI / 2 + Math.max(0, t - o.dial.a) / o.dial.per * 2 * Math.PI;
    s += K.circle(dc, dr, sf, { stroke: mu, w: 1.6, op: o.dial.op }) + K.path([dc, [dc[0] + dr * .8 * Math.cos(a), dc[1] + dr * .8 * Math.sin(a)]], ink, 2.4, { op: o.dial.op });
  }
  return s;
}
function heatMarks(p: number[], k: number, sc: number) {
  const m = page().muted; let s = '';
  for (let i = 0; i < 3; i++) { const x = p[0] + (i - 1) * 16 * sc, y0 = p[1] - 18 * sc - k * 30 * sc; const pts = Array.from({ length: 9 }, (_, j) => [x + Math.sin(j / 8 * Math.PI * 2) * 4 * sc, y0 - j * 3 * sc]); s += K.path(pts, m, 2, { op: Math.sin(Math.PI * k) }); }
  return s;
}
function molecule(p: number[], a: number, k: number, op: number) {
  const d = [Math.cos(a * 1.7) * 8 * k, Math.sin(a * 1.7) * 8 * k], st = col('structure', 'stroke'), f = col('structure', 'face');
  return `<g opacity="${op.toFixed(3)}">` + K.circle([p[0] - d[0], p[1] - d[1]], 9 * k + 1.5, f, { stroke: st, w: 1.8 }) + K.circle([p[0] + d[0], p[1] + d[1]], 9 * k + 1.5, f, { stroke: st, w: 1.8 }) + `</g>`;
}
/** the outer electron's level at t: 0 ground, 1 the middle level (red comes from here), 2 the top level (green) */
function levelAt(t: number, o: AtomO): { to: number; k: number } {
  const up = (t0: number) => inOut(seg(t, t0, t0 + .18));
  if (o.hit === undefined) return { to: 0, k: 0 };
  if (t < o.hit) return { to: 0, k: 0 };
  // the hit lifts it to the top level (green beat) or straight to the middle level (red beat: no green drop given)
  if (o.green !== undefined) {
    if (t < o.green) return { to: 2, k: up(o.hit) };
    const end = o.red ?? o.bump;
    if (end === undefined || t < end) return { to: 1, k: 1 };
    return { to: 1, k: 1 - up(end) };
  }
  const end = o.red ?? o.bump;
  if (end === undefined || t < end) return { to: 1, k: up(o.hit) };
  return { to: 1, k: 1 - up(end) };
}
export { clamp, f1, mul };
