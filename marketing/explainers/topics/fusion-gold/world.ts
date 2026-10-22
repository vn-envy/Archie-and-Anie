/* How fusion turns mercury into gold: ONE world, opened in place, and its beat library (SCHEMATIC, NOT TO SCALE).
 * Level L1: a plinth (the stage tile, 14 x 14 m) with a compact fusion machine at its centre: a doughnut-shaped chamber
 * on a pedestal round a central column, its top half cut away (a dashed ghost keeps its shape) so the glowing PLASMA RING
 * shows in the channel. Deuterium and tritium ions (two dot sizes) circle in it; pairs fuse with a flash and each fusion
 * throws one NEUTRON out in a straight line (drawn SLOWED: the real one crosses the plinth in under a microsecond).
 * Three target trays stand round it on the plinth: a pool of MERCURY, a capsule of RADIUM, and an unlabelled plate (the
 * molybdenum-99 target: on paper ruthenium-102, by a different reaction; never called "the same reaction" on screen).
 * A MAGNIFIER BUBBLE on one nucleus of a tray shows the (n,2n) knock-out (one neutron in, two out) and, on a decay clock
 * (TIME-LAPSE), the decay that follows: Hg-198 -> Hg-197 -> Au-197, Ra-226 -> Ra-225 -> Ac-225. Radioactivity is shown
 * only as a soft symbol-free glow round the nucleus and the clock. Two log rulers rise from the back of the plinth when
 * their beat opens: the VALUE LADDER (dollars per neutron, ten decades) and the GAIN BAR (energy out / energy in the
 * plasma must reach for each product to pay). A chart in free sky compares a fission reactor's neutron energies with
 * fusion's single 14.1 MeV line. Every motion is a pure function of the beat clock and the setup() schedule.
 * Every number on screen is an item's or a caption's text; the geometry reads its positions from VAL / GAIN / THR below,
 * so a sourced number changes in one place. long.ts and short.ts pick beats from this library (the long cut is never
 * rendered for this topic: it lists the same beats). */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A, seg, clamp, inOut, lerp, f1, col, live, accent, page, SW } = K;
const pathEl = K.path;
/** a cut may leave an item out of a beat (BeatRef items): draw it only when it is scheduled */
const has = (b: Clock, id: string) => !!b.items[id];
const TAU = Math.PI * 2;

/* ================= the numbers the geometry places (sourced: script.md, "Numbers and how they were rounded") ====== */
/** dollars per fusion neutron, by what it is used for (the startup's preprint, Table I: electricity at $100/MWh) */
const VAL = { el: 3e-20, au: 2.6e-20, mo: 2.6e-17, ac: 9.3e-11 };
/** the plasma gain (energy out / heating energy in) each product needs to pay, by the startup's model (electricity
 *  10-22, gold about 3-4: the collar sits at 3.5, molybdenum-99 0.001), and the best a magnetic machine has reached
 *  (JET's peak of about 0.6 in 1997, pulse 42976: 0.62; it held 0.33 for 5 s in 2021) */
const GAIN = { el: [10, 22] as [number, number], au: 3.5, mo: .001, best: .62 };
/** MeV: mercury-198's knock-out threshold (about 9 MeV; radium-226's is 6.4), the D-T neutron, the chart's range */
const THR = 9, EFUS = 14.1, EMAX = 16;

/* ================= the world (1 u = 1 m, SCHEMATIC) ================= */
const PL = 7, PT = 1.0;                          // the plinth: half-size, thickness
const RM = 2.3, RT = .95, ZC = 1.75;             // the torus: major radius, tube radius, mid-plane height
const WALL = .2;                                 // the chamber wall seen on the cut
const CR = .55, CH = 3.5;                        // the central column
const HG: V3 = [5.0, -.9, 0], RA: V3 = [-.9, 5.0, 0], MO: V3 = [3.75, 3.75, 0];   // the trays
const VC: V3 = [-5.4, -2.6, 0], GCP: V3 = [-2.6, -5.4, 0];                     // the two rulers (back of the plinth)
const POST = .32;                                // a ruler post's half-width
/** the value ladder: log10($ per neutron) from -20.5 to -9.5 over w 1.2 .. 12.2 */
const VW0 = 1.2, VL0 = -20.5, VPD = 1.0, VTOP = VW0 + 11 * VPD;
const vW = (x: number) => VW0 + (Math.log10(x) - VL0) * VPD;
/** the gain bar: log10(gain) from -3.4 to 1.6 over w 1.2 .. 10.2 */
const GW0 = 1.2, GL0 = -3.4, GPD = 1.8, GTOP = GW0 + 5 * GPD;
const gW = (x: number) => GW0 + (Math.log10(x) - GL0) * GPD;

/* ================= physics keyed to the cut (setup) ================= */
type Key = { t: number; v: number };
const keyed = (keys: Key[], t: number) => {
  if (t <= keys[0].t) return keys[0].v;
  for (let i = 1; i < keys.length; i++) if (t < keys[i].t) { const a = keys[i - 1], b = keys[i]; return lerp(a.v, b.v, inOut(seg(t, a.t, b.t))); }
  return keys[keys.length - 1].v;
};
/** AU gold in the mercury pool 0..1, VG the value ladder's height 0..1 (.55: up to molybdenum, 1: to actinium),
 *  GG the gain bar's height 0..1, BEST the gain bar's 'best so far' level 0..1 */
let AUK: Key[] = [{ t: 0, v: 0 }], VGK: Key[] = [{ t: 0, v: 0 }], GGK: Key[] = [{ t: 0, v: 0 }], BSK: Key[] = [{ t: 0, v: 0 }];
/** each beat's ACTION window [start, end] (the subject itself moving), from its labels' scheduled times */
let ACT: Record<string, [number, number]> = {};
const auK = (t: number) => keyed(AUK, t), vgK = (t: number) => keyed(VGK, t), ggK = (t: number) => keyed(GGK, t), bsK = (t: number) => keyed(BSK, t);
const actK = (id: string, t: number) => (ACT[id] ? seg(t, ACT[id][0], ACT[id][1]) : 0);
const inAct = (id: string, t: number) => !!ACT[id] && t >= ACT[id][0] && t <= ACT[id][1];
const VG1 = .4;                                   // the ladder's height before the actinium action (well above electricity and gold)

function setup(T: Timeline) {
  const AU: Key[] = [{ t: 0, v: 0 }], VG: Key[] = [{ t: 0, v: 0 }], GG: Key[] = [{ t: 0, v: 0 }], BS: Key[] = [{ t: 0, v: 0 }];
  const to = (ks: Key[], t0: number, t1: number, v: number) => { const last = ks[ks.length - 1], a = Math.max(t0, last.t); ks.push({ t: a, v: last.v }, { t: Math.max(t1, a + .05), v }); };
  ACT = {};
  /** the window between a label and the next one: starts 1.2 s after the first, ends 1.05 s before the second */
  const between = (b: Clock, a0: number, a1: number) => { const s = a0 + 1.2, e = Math.max(s + .8, a1 - 1.05); return [s, e] as [number, number]; };
  for (const b of T.beats) {
    switch (b.id) {
      case 'hook': to(AU, b.typedAt + .4, b.readEnd - .4, 1); break;
      case 'knock': if (has(b, 'hg197')) ACT.knock = between(b, b.typedAt - .2, b.at('hg197')); break;
      case 'gold': if (has(b, 'au197')) ACT.gold = between(b, b.typedAt - .2, b.at('au197')); break;
      case 'radium': if (has(b, 'ra225')) ACT.radium = between(b, b.typedAt - .2, b.at('ra225')); break;
      case 'actinium': if (has(b, 'ac225')) ACT.actinium = between(b, b.typedAt - .2, b.at('ac225')); break;
      case 'value': {
        to(VG, b.revealStart, b.revealStart + Math.max(.6, b.revealEnd - b.revealStart - .6), VG1);
        if (has(b, 'vel') && has(b, 'vac')) { ACT.value = between(b, b.at('vel'), b.at('vac')); to(VG, ACT.value[0], ACT.value[1], 1); }
        else to(VG, b.typedAt + 1, b.typedAt + 3, 1);
        break;
      }
      case 'gain': {
        const g1 = b.revealStart + Math.max(.6, b.revealEnd - b.revealStart - .6);
        to(GG, b.revealStart, g1, 1); to(BS, g1 - .2, b.textAt - .3, 1);
        break;
      }
    }
  }
  // a cut that leaves out the beat that raises a ruler still shows it whole from the plan on
  const plan = T.beats.find(b => b.id === 'plan');
  if (plan) { if (VG[VG.length - 1].v < 1) to(VG, plan.a, plan.a + .8, 1); if (GG[GG.length - 1].v < 1) to(GG, plan.a, plan.a + .8, 1); if (BS[BS.length - 1].v < 1) to(BS, plan.a, plan.a + .8, 1); }
  AUK = AU; VGK = VG; GGK = GG; BSK = BS;
}

/* ================= colours (roles and tokens only) ================= */
/** the first candidate that keeps `min` contrast against every background it crosses (a margin over 3:1) */
function pick(cands: string[], bgs: string[], min = 3.4) {
  const ok = cands.filter(c => c && c.startsWith('#'));
  for (const c of ok) if (bgs.every(b => K.contrast(c, b) >= min)) return c;
  const worst = (c: string) => Math.min(...bgs.map(b => K.contrast(c, b)));
  return ok.reduce((a, b) => (worst(b) > worst(a) ? b : a));
}
const PLASMA = () => live('signal');
const CHAN = () => col('structure', 'face');                 // the channel's inside
/** the colour under the ions: the plasma glow over the channel */
const plasmaBg = () => K.mixHex(CHAN(), PLASMA(), .42);
const ionC = () => pick([page().ink, col('signal', 'card'), page().bg, col('structure', 'stroke')], [plasmaBg(), K.mixHex(CHAN(), PLASMA(), .2)]);
/** a neutron: drawn on a halo of the page colour wherever it flies, so it keeps 3:1 on any face it crosses */
const NC = () => pick([live('structure'), page().ink, col('structure', 'card')], [page().bg]);
const GOLD = () => col('power', 'gold');
const GOLDE = () => col('power', 'goldEdge');

/* ================= the machine ================= */
const tor = (th: number, ph: number, rr = RT): V3 => [(RM + rr * Math.cos(ph)) * Math.cos(th), (RM + rr * Math.cos(ph)) * Math.sin(th), ZC + rr * Math.sin(ph)];
const ringAt = (rad: number, z: number, n = 96) => Array.from({ length: n }, (_, i) => { const a = TAU * i / n; return [rad * Math.cos(a), rad * Math.sin(a), z] as V3; });
/** the screen polygon of an annulus (outer ring, then inner ring reversed), drawn with even-odd fill */
const ringPath = (S: (q: V3) => number[], ro: number, ri: number, z: number) => {
  const o = ringAt(ro, z).map(S), i = ringAt(ri, z).map(S);
  return `M${o.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L')}ZM${i.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L')}Z`;
};
/** fusion spots on the plasma ring (angles), and the trays they fire at */
const FUS = { hg: Math.atan2(HG[1], HG[0]), ra: Math.atan2(RA[1], RA[0]), mo: Math.atan2(MO[1], MO[0]) };
const spot = (th: number): V3 => [RM * Math.cos(th), RM * Math.sin(th), ZC - .1];
/** the fixed spot the 'D + T' label names (towards the viewer, right of front) */
const DT_TH = Math.PI / 4 - .55;

/** neutron streams: [start angle, direction (world), length, period, phase, target] */
type Stream = { th: number; dir: V3; L: number; P: number; ph: number; tgt?: 'hg' | 'ra' | 'mo' };
const STREAMS: Stream[] = (() => {
  const out: Stream[] = [], rnd = K.rng(7);
  (['hg', 'ra', 'mo'] as const).forEach((k, j) => {
    const T = k === 'hg' ? HG : k === 'ra' ? RA : MO, s = spot(FUS[k]), d: V3 = [T[0] - s[0], T[1] - s[1], .25 - s[2]], L = Math.hypot(...d);
    for (let i = 0; i < 2; i++) out.push({ th: FUS[k], dir: [d[0] / L, d[1] / L, d[2] / L], L, P: 2.2, ph: (i * .5 + j * .21) % 1, tgt: k });
  });
  for (let i = 0; i < 10; i++) {
    const th = TAU * (i + .5 * rnd()) / 10, el = (rnd() - .3) * .35, d: V3 = [Math.cos(th) * Math.cos(el), Math.sin(th) * Math.cos(el), Math.sin(el)];
    out.push({ th, dir: d, L: 3.6 + 1.2 * rnd(), P: 2.6 + 1.4 * rnd(), ph: rnd() });
  }
  return out;
})();
const NSPEED = 3.2;                               // world units / s on screen (SLOWED: the real 14.1 MeV neutron is ~5e7 m/s)

type WS = { lit?: 'hg' | 'ra' | 'mo' | 'machine' | 'all' | ''; plasma?: number; focus?: 'hg' | 'ra' | 'mo'; vcol?: boolean; gcol?: boolean; vlit?: string; glit?: string };

function machine(c: Cam, t: number, ws: WS) {
  const S = (q: V3) => scr(c, q), PG = page(), lit = ws.lit === 'machine' || ws.lit === 'all';
  let s = '';
  // the pedestal and the lower half of the torus (its silhouette: the hull of the lower-half surface)
  s += K.em(K.cylAxis([0, 0, 0], [0, 0, ZC - RT + .25], 1.9), c, 'structure');
  const low: V3[] = [];
  for (let i = 0; i < 72; i++) for (let j = 0; j <= 12; j++) low.push(tor(TAU * i / 72, Math.PI + Math.PI * j / 12));
  s += K.em([K.convex(low, 'mid', 'stroke', 1.3)], c, 'structure', lit ? 'lit' : 'normal');
  // coil bands round the tube on its visible outer side
  for (let i = 0; i < 12; i++) {
    const th = TAU * (i + .5) / 12, pts: number[][] = [];
    for (let j = 0; j <= 16; j++) {
      const ph = Math.PI + Math.PI * j / 16, n: V3 = [Math.cos(ph) * Math.cos(th), Math.cos(ph) * Math.sin(th), Math.sin(ph)];
      if (n[0] + n[1] + n[2] > .08 && Math.cos(ph) > -.05) pts.push(S(tor(th, ph, RT + .01)));
    }
    if (pts.length > 1) s += pathEl(pts, col('structure', 'stroke'), 2.4 * SW, { op: .55 });
  }
  // the cut: the channel's inside, the hole, the central column, the wall lips
  s += `<path d="${ringPath(S, RM + RT - WALL, RM - RT + WALL, ZC)}" fill="${CHAN()}" fill-rule="evenodd" stroke="${col('structure', 'stroke')}" stroke-width="${f1(1.1 * SW)}"/>`;
  s += pathEl(ringAt(RM - RT, ZC).map(S), 'none', 1, { close: true, fill: col('structure', 'shade') });
  s += K.em(K.cylAxis([0, 0, ZC - .9], [0, 0, CH], CR), c, 'structure', lit ? 'lit' : 'normal');
  s += `<path d="${ringPath(S, RM + RT, RM + RT - WALL, ZC)}" fill="${col('structure', 'face', 'lit')}" fill-rule="evenodd" stroke="${col('structure', 'stroke')}" stroke-width="${f1(1.1 * SW)}"/>`;
  s += `<path d="${ringPath(S, RM - RT + WALL, RM - RT, ZC)}" fill="${col('structure', 'face', 'lit')}" fill-rule="evenodd" stroke="${col('structure', 'stroke')}" stroke-width="${f1(1.1 * SW)}"/>`;
  // the plasma ring: a soft glow that always breathes (the large element that keeps every frame changing)
  const P = ws.plasma ?? 1, pul = .5 + .5 * Math.sin(TAU * t / 1.7), pul2 = .5 + .5 * Math.sin(TAU * t / 2.9 + 1);
  const ring = ringAt(RM, ZC - .12, 120).map(S), k = c.k;
  s += pathEl(ring, PLASMA(), RT * k * 1.05, { close: true, op: P * (.16 + .12 * pul2) });
  s += pathEl(ring, PLASMA(), RT * k * .62, { close: true, op: P * (.3 + .2 * pul) });
  s += pathEl(ring, PLASMA(), Math.max(3, RT * k * .16), { close: true, op: P * (.75 + .25 * pul) });
  // a bright wave travelling round the ring
  const wv = (t * .35) % 1, sub = K.subPath(ring.concat([ring[0]]), wv, Math.min(1, wv + .18));
  if (sub.length > 1) s += pathEl(sub, col('signal', 'card'), Math.max(3, RT * k * .22), { op: P * .55 });
  // ions: deuterium (small) and tritium (larger) circling, drawn on a halo
  const ic = ionC(), rad = Math.max(2.6, k * .05);
  let ions = '';
  for (let i = 0; i < 36; i++) {
    const tri = i % 2 === 1, sp = (.22 + .06 * ((i * 7) % 5)) * (i % 3 === 0 ? -1 : 1), a = TAU * i / 36 + sp * t, dr = RT * .38 * Math.sin(i * 2.3), dz = RT * .18 * Math.cos(i * 1.7 + t * .8);
    const p = S([(RM + dr) * Math.cos(a), (RM + dr) * Math.sin(a), ZC - .12 + dz]);
    ions += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(tri ? rad * 1.45 : rad)}" fill="${ic}"${K.opAttr(P)}/>`;
  }
  s += ions;
  if (P >= .9) K.mark('ions', ic, 1, plasmaBg());
  // fusion flashes at the stream sources, and at the labelled D + T spot a pair that closes in and fuses
  STREAMS.forEach(st => {
    const ph = ((t / st.P + st.ph) % 1 + 1) % 1, age = ph * st.P;
    if (age < .45) { const p = S(spot(st.th)); s += K.pulse(p, age / .45, col('signal', 'card')); }
  });
  const dtP = 1.6, dk = ((t / dtP) % 1 + 1) % 1, a0 = DT_TH;
  if (dk < .55) {
    const g = inOut(dk / .55), off = (1 - g) * .55;
    const pD = S([RM * Math.cos(a0 - off), RM * Math.sin(a0 - off), ZC - .12]), pT = S([RM * Math.cos(a0 + off), RM * Math.sin(a0 + off), ZC - .12]);
    s += `<circle cx="${f1(pD[0])}" cy="${f1(pD[1])}" r="${f1(rad * 1.25)}" fill="${ic}" opacity="${P.toFixed(3)}"/><circle cx="${f1(pT[0])}" cy="${f1(pT[1])}" r="${f1(rad * 1.8)}" fill="${ic}" opacity="${P.toFixed(3)}"/>`;
  } else s += K.pulse(S(spot(a0)), (dk - .55) / .45, col('signal', 'card'));
  // the upper half, cut away: its silhouette as a dashed ghost
  const up: V3[] = [];
  for (let i = 0; i < 72; i++) for (let j = 0; j <= 12; j++) up.push(tor(TAU * i / 72, Math.PI * j / 12));
  s += pathEl(K.hull(up.map(q => scr(c, q) as [number, number])), col('structure', 'stroke'), 1.3 * SW, { close: true, dash: K.DASH, op: .5 });
  return s;
}

/** the neutrons in flight (SLOWED), each on a halo; a tray they reach flashes */
function neutrons(c: Cam, t: number, ws: WS, op = 1) {
  if (op <= .003) return '';
  const S = (q: V3) => scr(c, q), nc = NC(), PG = page(), rr = Math.max(3.2, c.k * .06);
  let s = '', n = 0;
  STREAMS.forEach(st => {
    const dense = st.tgt && ws.focus === st.tgt ? 2 : 1;
    for (let m = 0; m < dense; m++) {
      const ph = ((t / st.P + st.ph + m * .5) % 1 + 1) % 1, d = ph * st.P * NSPEED;
      if (d > st.L + .2) continue;
      const o = spot(st.th), q: V3 = [o[0] + st.dir[0] * d, o[1] + st.dir[1] * d, o[2] + st.dir[2] * d], tl = Math.max(0, d - .9);
      const p = S(q), p0 = S([o[0] + st.dir[0] * tl, o[1] + st.dir[1] * tl, o[2] + st.dir[2] * tl]);
      const f = clamp(d / .3) * (st.tgt ? 1 : clamp((st.L - d) / .8));
      if (f <= .02) continue;
      s += pathEl([p0, p], nc, rr * .9, { op: op * f * .55 });
      s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(rr + 2)}" fill="${PG.bg}"${K.opAttr(op * f)}/><circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(rr)}" fill="${nc}"${K.opAttr(op * f)}/>`;
      n++;
      if (st.tgt && d > st.L - .2) s += K.pulse(S(st.tgt === 'hg' ? HG : st.tgt === 'ra' ? RA : MO), clamp((d - st.L + .2) / .4), nc);
    }
  });
  if (n && op >= .9) K.mark('neutron', nc, 1, PG.bg);
  return s;
}

/* ================= the trays ================= */
function trays(c: Cam, t: number, ws: WS) {
  const S = (q: V3) => scr(c, q), PG = page(), L = (k: string) => (ws.lit === k || ws.lit === 'all' ? 'lit' : 'normal');
  let s = '';
  // MERCURY: a round dish, its silver pool rippling; gold flecks gather in it (AU)
  s += K.em(K.cylAxis([HG[0], HG[1], 0], [HG[0], HG[1], .32], 1.15), c, 'structure', L('hg'));
  const pool = ringAt(.98, .33, 64).map(q => S([q[0] + HG[0], q[1] + HG[1], q[2]]));
  s += pathEl(pool, col('structure', 'stroke'), 1.2 * SW, { close: true, fill: PG.muted });
  for (let i = 0; i < 3; i++) {
    const k = ((t / 2.4 + i / 3) % 1 + 1) % 1, rr = .15 + .75 * k;
    s += pathEl(ringAt(rr, .335, 48).map(q => S([q[0] + HG[0], q[1] + HG[1], q[2]])), col('structure', 'face'), 1.4 * SW, { close: true, op: .5 * (1 - k) });
  }
  const au = auK(t);
  if (au > .01) {
    const rnd = K.rng(3);
    for (let i = 0; i < 26; i++) {
      const a = TAU * rnd(), d = .75 * Math.sqrt(rnd()), on = clamp(au * 26 - i), dr = .04 * Math.sin(t * 1.3 + i);
      if (on <= .02) continue;
      const p = S([HG[0] + (d + dr) * Math.cos(a + t * .05), HG[1] + (d + dr) * Math.sin(a + t * .05), .34]), rr = Math.max(2.5, c.k * (.035 + .03 * ((i * 5) % 3)));
      s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(rr + 1.6)}" fill="${GOLDE()}"${K.opAttr(on)}/><circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(rr)}" fill="${GOLD()}"${K.opAttr(on)}/>`;
    }
  }
  // RADIUM: a capsule lying in a cradle
  s += K.em(K.box(RA[0] - .8, RA[1] - .8, 0, 1.6, 1.6, .22, { top: 'face' }), c, 'structure', L('ra'));
  s += K.em(K.cylAxis([RA[0] - .55, RA[1] + .1, .5], [RA[0] + .55, RA[1] + .1, .5], .26), c, 'power', L('ra'));
  const rg = .5 + .5 * Math.sin(TAU * t / 2.1);
  s += `<circle cx="${f1(S([RA[0], RA[1] + .1, .5])[0])}" cy="${f1(S([RA[0], RA[1] + .1, .5])[1])}" r="${f1(c.k * (.62 + .1 * rg))}" fill="${live('power')}" opacity="${(.1 + .08 * rg).toFixed(3)}"/>`;
  // the molybdenum-99 target (on paper ruthenium-102): a plate on a stand, never labelled
  s += K.em(K.box(MO[0] - .8, MO[1] - .8, 0, 1.6, 1.6, .22, { top: 'face' }), c, 'structure', L('mo'));
  s += K.em(K.box(MO[0] - .6, MO[1] - .6, .22, 1.2, 1.2, .1, { top: 'face' }), c, 'ground', L('mo'));
  return s;
}

/* ================= the rulers (rise from the back of the plinth) ================= */
function post(c: Cam, base: V3, h: number, role: string, lit: boolean) {
  if (h <= .02) return '';
  return K.em(K.box(base[0] - POST, base[1] - POST, 0, 2 * POST, 2 * POST, h, { top: 'face' }), c, role, lit ? 'lit' : 'normal');
}
/** a decade tick across the post's two visible faces */
const tick = (c: Cam, base: V3, w: number, colr: string, op = .9, wd = 1.6) =>
  pathEl([scr(c, [base[0] - POST, base[1] + POST, w]), scr(c, [base[0] + POST, base[1] + POST, w]), scr(c, [base[0] + POST, base[1] - POST, w])], colr, wd * SW, { op });
/** a collar round the post at height w (a marker on the ruler) */
const collar = (c: Cam, base: V3, w: number, role: string, state: string, tok?: Record<string, string>, op = 1, half = .58) =>
  K.em(K.box(base[0] - half, base[1] - half, w - .09, 2 * half, 2 * half, .18, { top: 'face' }), c, role, state, { op, tok });
/** a tab out of the value ladder's right (+u) face, and out of its left (+v) face */
const TAB = .9;
const tabU = (w: number) => K.box(VC[0] + POST, VC[1] - .26, w - .13, TAB, .52, .26, { top: 'face' });
const tabV = (w: number) => K.box(VC[0] - .26, VC[1] + POST, w - .13, .52, TAB, .26, { top: 'face' });
/** where a label names a right tab: its outer tip (screen) */
const tabPt = (c: Cam, w: number) => scr(c, [VC[0] + POST + TAB, VC[1] + .26, w]);
/** where a label names a collar: its front corner (screen) */
const collarPt = (c: Cam, base: V3, w: number, half = .58) => scr(c, [base[0] + half, base[1] + half, w]);
const goldTok = () => ({ face: GOLD(), mid: GOLD(), shade: GOLDE(), stroke: GOLDE() });

function valueLadder(c: Cam, t: number, ws: WS) {
  const g = vgK(t); if (g <= .003) return '';
  const top = lerp(0, VTOP + .6, g), PG = page();
  let s = post(c, VC, top, 'structure', false);
  for (let d = 0; d <= 11; d++) { const w = VW0 + d * VPD; if (w < top - .05) s += tick(c, VC, w, PG.muted, .9); }
  const L = ws.vlit || '';
  const show = (w: number) => w < top - .1;
  // the markers: tabs out of the post's two faces, so electricity (right) and gold (left) show side by side
  if (show(vW(VAL.el))) {
    s += K.em(tabV(vW(VAL.au)), c, 'power', 'normal', { tok: goldTok() });
    s += K.em(tabU(vW(VAL.el)), c, 'structure', L.includes('el') ? 'lit' : 'normal');
  }
  // the actinium tab rides the top of the post while it climbs, and stops at its value
  const wac = Math.min(vW(VAL.ac), top - .3);
  if (g > VG1 + .01) s += K.em(tabU(wac), c, 'signal', L.includes('ac') ? 'lit' : 'normal');
  // a glow that runs up the post (keeps the frame alive while it is held)
  const gk = ((t / 2.2) % 1 + 1) % 1, gw = VW0 + (Math.min(top, VTOP) - VW0) * gk;
  s += pathEl([scr(c, [VC[0] + POST, VC[1] + POST, Math.max(VW0, gw - 1.2)]), scr(c, [VC[0] + POST, VC[1] + POST, gw])], live('structure'), 4 * SW, { op: .55 * Math.sin(Math.PI * gk) });
  return s;
}
function gainBar(c: Cam, t: number, ws: WS) {
  const g = ggK(t); if (g <= .003) return '';
  const top = lerp(0, GTOP + .6, g), PG = page();
  let s = post(c, GCP, top, 'structure', false);
  for (let d = 0; d <= 5; d++) { const w = GW0 + d * GPD; if (w < top - .05) s += tick(c, GCP, w, PG.muted, .9); }
  const L = ws.glit || '';
  // electricity's band (10-22 x), gold's collar (~3 x), molybdenum-99's collar (0.001 x)
  const e0 = gW(GAIN.el[0]), e1 = gW(GAIN.el[1]);
  if (e1 < top) s += K.em(K.box(GCP[0] - .5, GCP[1] - .5, e0, 1, 1, e1 - e0, { top: 'face' }), c, 'structure', L.includes('el') ? 'lit' : 'normal');
  if (gW(GAIN.au) < top) s += collar(c, GCP, gW(GAIN.au), 'power', 'normal', goldTok(), 1, .55);
  if (gW(GAIN.mo) < top) s += collar(c, GCP, gW(GAIN.mo), 'ground', L.includes('mo') || bsK(t) > .02 ? 'lit' : 'normal');
  // the best-so-far level: a live bar climbing the post's front edge from the bottom
  const bk = bsK(t);
  if (bk > .003) {
    const wb = lerp(GW0, gW(GAIN.best), bk), lv = pick([live('signal'), page().ink], [PG.bg, col('structure', 'mid'), col('structure', 'shade')]);
    const e = [scr(c, [GCP[0] + POST + .02, GCP[1] + POST + .02, GW0]), scr(c, [GCP[0] + POST + .02, GCP[1] + POST + .02, wb])];
    s += pathEl(e, lv, 9 * SW) + collar(c, GCP, wb, 'signal', 'lit', undefined, 1, .44);
    K.mark('best-level', lv, 1, col('structure', 'mid'));
  }
  const gk = ((t / 2.4) % 1 + 1) % 1, gw = GW0 + (Math.min(top, GTOP) - GW0) * gk;
  s += pathEl([scr(c, [GCP[0] - POST, GCP[1] + POST, Math.max(GW0, gw - 1.2)]), scr(c, [GCP[0] - POST, GCP[1] + POST, gw])], live('structure'), 4 * SW, { op: .45 * Math.sin(Math.PI * gk) });
  return s;
}

/* ================= draw ================= */
function draw(v: View, t: number) {
  const c = v.cam, ws: WS = v.ws || {};
  K.setLOD(c.k);
  let s = K.em(K.stage(-PL, -PL, PL, PL, PT), c, 'ground');
  s += valueLadder(c, t, ws) + gainBar(c, t, ws);
  s += trays(c, t, ws);
  s += machine(c, t, ws);
  s += neutrons(c, t, ws);
  K.moving('plasma', c, ringAt(RM + RT * .45, ZC - .12, 24));
  return s;
}

/* ================= the magnifier: one nucleus ================= */
type Nuc = 'hg198' | 'hg197' | 'au197' | 'ra226' | 'ra225' | 'ac225';
const NUC_BALLS = (() => { const r = K.rng(19), out: { x: number; y: number; p: boolean }[] = []; for (let i = 0; i < 34; i++) { const a = i * 2.39996, d = Math.sqrt((i + .5) / 34); out.push({ x: d * Math.cos(a) + .04 * (r() - .5), y: d * Math.sin(a) + .04 * (r() - .5), p: i % 5 === 1 || i % 5 === 3 }); } return out; })();
/** the inside of the bubble: the nucleus (balls), the glow while it is radioactive, the neutrons of the knock-out.
 *  knock 0..1: one neutron flies in from the left, hits; two fly out to the right. decay 0..1 the glow fading out as the
 *  nucleus becomes the daughter (gold: a gold rim, no glow). */
function nucleus(C: number[], Rb: number, t: number, o: { knock: number; glow: number; gold: number; big?: boolean }) {
  const PG = page(), nr = Rb * (o.big ? .48 : .44), nc = NC();
  let s = `<circle cx="${f1(C[0])}" cy="${f1(C[1])}" r="${f1(Rb + 2)}" fill="${PG.surface}"/>`;
  // the glow (radioactive): a soft breathing halo, no symbol
  if (o.glow > .01) {
    const br = .5 + .5 * Math.sin(TAU * t / 1.3);
    for (const [k, op] of [[1.9, .12], [1.5, .2], [1.2, .28]] as [number, number][]) s += `<circle cx="${f1(C[0])}" cy="${f1(C[1])}" r="${f1(nr * (k + .12 * br))}" fill="${live('power')}" opacity="${(op * o.glow * (.75 + .25 * br)).toFixed(3)}"/>`;
  }
  // nucleons: protons and neutrons, a slow jiggle
  const pc = pick([live('power'), col('power', 'card')], [PG.surface]), ncl = pick([col('structure', 'card'), live('structure')], [PG.surface]);
  const rim = o.gold > .01 ? K.mixHex(PG.bg, GOLD(), o.gold) : PG.bg, br = nr * .2;
  NUC_BALLS.forEach((b, i) => {
    const x = C[0] + nr * .82 * b.x + 1.5 * Math.sin(t * 2.1 + i), y = C[1] + nr * .82 * b.y + 1.5 * Math.cos(t * 1.7 + i * 1.3);
    s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(br)}" fill="${b.p ? pc : ncl}" stroke="${rim}" stroke-width="${f1(1.6 + 1.6 * o.gold)}"/>`;
  });
  if (o.gold > .01) s += `<circle cx="${f1(C[0])}" cy="${f1(C[1])}" r="${f1(nr * 1.1)}" fill="none" stroke="${GOLD()}" stroke-width="${f1(4 * o.gold)}"/>`;
  // the knock-out: in from the left (0 .. .45), out to the right as two (.5 .. 1)
  const k = o.knock, rn = Math.max(5, Rb * .055), inP = (x: number) => [C[0] - Rb * 1.05 + (Rb * 1.05 - nr * .9) * x, C[1] - Rb * .05];
  const dot = (p: number[], op = 1) => `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(rn + 2)}" fill="${PG.bg}"${K.opAttr(op)}/><circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(rn)}" fill="${nc}"${K.opAttr(op)}/>`;
  if (k > .001 && k < .47) { const p = inP(k / .45); s += pathEl([[p[0] - Rb * .25, p[1]], p], nc, rn * 1.1, { op: .5 }) + dot(p); }
  if (k >= .45 && k < .55) s += K.pulse([C[0] - nr * .6, C[1]], (k - .45) / .1 * .99, nc);
  if (k >= .5 && k < .999) {
    const x = (k - .5) / .5;
    [-.32, .3].forEach(a => { const d = nr * .9 + (Rb * 1.1 - nr * .9) * x, p = [C[0] + d * Math.cos(a), C[1] + d * Math.sin(a)]; s += pathEl([[p[0] - Rb * .22 * Math.cos(a), p[1] - Rb * .22 * Math.sin(a)], p], nc, rn * 1.1, { op: .5 }) + dot(p); });
  }
  K.mark('nucleus-neutron', nc, 1, PG.bg);
  K.mark('protons', pc, 1, PG.surface);
  return s;
}

/* ================= the decay clock (TIME-LAPSE): a dial, a hand that sweeps, the elapsed sector filled ================= */
function clock(cx: number, cy: number, R: number, k: number, t: number, op: number) {
  if (op <= .003) return '';
  const PG = page(), hand = pick([live('power'), PG.ink], [PG.surface]), a = -Math.PI / 2 + TAU * 3 * k + TAU * .08 * Math.sin(t * .0);
  let s = `<g opacity="${op.toFixed(3)}"><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R)}" fill="${PG.surface}" stroke="${accent('power')}" stroke-width="2.4"/>`;
  // days elapsed: the filled ring round the dial (three turns of the hand fill it)
  if (k > .002) s += pathEl(K.arcPts(cx, cy, R * .86, -Math.PI / 2, -Math.PI / 2 + TAU * k, 64), live('power'), R * .14, { op: .55 });
  for (let i = 0; i < 12; i++) { const b = TAU * i / 12; s += pathEl([[cx + R * .66 * Math.cos(b), cy + R * .66 * Math.sin(b)], [cx + R * .78 * Math.cos(b), cy + R * .78 * Math.sin(b)]], PG.muted, 2); }
  s += pathEl([[cx, cy], [cx + R * .6 * Math.cos(a), cy + R * .6 * Math.sin(a)]], hand, 4.4) + `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="5" fill="${hand}"/></g>`;
  K.mark('clock-hand', hand, op, PG.surface);
  return s;
}

/* ================= the chart: neutron energies, fission vs fusion (free sky) ================= */
const CH9 = { x0: 120, x1: 880, y0: 1235, h: 330 };
const CH16 = { x0: 1060, x1: 1760, y0: 760, h: 420 };
const chartBox = () => A(CH16, CH9);
const ex = (E: number) => { const B = chartBox(); return B.x0 + (B.x1 - B.x0) * E / EMAX; };
/** Watt's fission spectrum (U-235, thermal), normalised to its peak */
const watt = (E: number) => Math.exp(-E / .988) * Math.sinh(Math.sqrt(2.249 * E)) / .79;
function chart(t: number, draw: number, op: number, lit: { fis?: boolean; fus?: boolean; thr?: boolean }) {
  if (op <= .003) return '';
  const B = chartBox(), PG = page(), y = (h: number) => B.y0 - B.h * h;
  let s = `<g opacity="${op.toFixed(3)}">`;
  s += pathEl([[B.x0, B.y0 - B.h - 30], [B.x0, B.y0], [B.x1 + 20, B.y0]], PG.muted, 2.2);
  // the region above the threshold (shaded) and the threshold line (dashed)
  const xt = ex(THR);
  s += `<rect x="${f1(xt)}" y="${f1(B.y0 - B.h - 20)}" width="${f1(B.x1 - xt)}" height="${f1(B.h + 20)}" fill="${live('power')}" opacity="${(.07 + (lit.thr ? .05 : 0) + .03 * Math.sin(TAU * t / 1.9)).toFixed(3)}"/>`;
  s += pathEl([[xt, B.y0], [xt, B.y0 - B.h - 20]], accent('power'), 2.4, { dash: '8 6' });
  // fission: a broad hump that draws on left to right; its tail above the threshold glows
  const fis = pick([live('structure'), PG.ink], [PG.bg]), fus = pick([live('signal'), PG.ink], [PG.bg]);
  const N = 120, pts: number[][] = [];
  for (let i = 0; i <= N * draw; i++) { const E = EMAX * i / N; pts.push([ex(E), y(.78 * watt(E))]); }
  if (pts.length > 1) {
    s += pathEl(pts.concat([[pts[pts.length - 1][0], B.y0], [B.x0, B.y0]]), 'none', 1, { close: true, fill: fis, fop: .14 });
    s += pathEl(pts, fis, (lit.fis ? 4.4 : 3.2) * SW * .8);
  }
  // fusion: one tall line at 14.1 MeV, breathing
  if (draw > .6) {
    const g = seg(draw, .6, 1), br = .5 + .5 * Math.sin(TAU * t / 1.4), xf = ex(EFUS), hgt = (.9 + .04 * br) * g;
    s += `<rect x="${f1(xf - 9)}" y="${f1(y(hgt))}" width="18" height="${f1(B.h * hgt)}" fill="${fus}" opacity="${(lit.fus ? .95 : .8).toFixed(3)}"/>`;
    s += `<rect x="${f1(xf - 26)}" y="${f1(y(hgt) - 10)}" width="52" height="${f1(B.h * hgt + 10)}" fill="${fus}" opacity="${(.1 + .08 * br).toFixed(3)}"/>`;
  }
  // a few neutrons streaming along the axis at the energies they carry (dots rising in each curve)
  for (let i = 0; i < 14; i++) {
    const k = ((t / 2.6 + i / 14) % 1 + 1) % 1, fusN = i % 2 === 0, E = fusN ? EFUS : .3 + 3.2 * ((i * .37) % 1), hh = fusN ? .9 : .78 * watt(E);
    if (!fusN && draw < E / EMAX) continue; if (fusN && draw < .7) continue;
    const p = [ex(E), y(hh * k)];
    s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="5" fill="${fusN ? fus : fis}" opacity="${(Math.sin(Math.PI * k) * .9).toFixed(3)}"/>`;
  }
  s += '</g>';
  if (op >= .9) { K.mark('fission-curve', fis, 1, PG.bg); if (draw > .9) K.mark('fusion-line', fus, 1, PG.bg); }
  return s;
}

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const C = {
  /** the plinth, the machine and its three trays */
  wide: () => A(cam(62, [0, 0, 1.2], 820, 600), cam(64, [.5, .5, 1.0], 470, 1080)),
  /** the machine, close: the cut-open chamber and its plasma */
  machine: () => A(cam(110, [0, 0, 1.8], 760, 560), cam(96, [.4, .4, 1.8], 480, 1040)),
  /** a tray and room for the magnifier */
  tray: (q: V3) => A(cam(120, [q[0], q[1], .3], 560, 820), cam(110, [q[0], q[1], .3], 390, 1350)),
  /** the machine low, free sky above it for the chart */
  chart: () => A(cam(56, [0, 0, 1.2], 520, 700), cam(56, [0, 0, 1.2], 470, 1490)),
  /** the value ladder, whole */
  value: () => A(cam(70, [VC[0], VC[1], 6.6], 700, 560), cam(60, [VC[0], VC[1], 6.4], 170, 1090)),
  /** the gain bar, whole */
  gain: () => A(cam(70, [GCP[0], GCP[1], 5.8], 700, 560), cam(70, [GCP[0], GCP[1], 5.6], 200, 1100)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
const P = (c: Cam, q: V3) => scr(c, q) as [number, number];

/* ---------- the tags: ONE combined tag carried from the first beat to the end (it never leaves, so it never comes back
 * after a move); TIME-LAPSE while a decay clock runs, one row above it, beat-local ---------- */
const SCH = { id: 'sch', text: 'SCHEMATIC · SLOWED', phase: 'reveal' as const, at: .3, until: 'keep' as const };
const schTag = (b: Clock, t: number) => { if (!has(b, 'sch')) return ''; const p = A([K.FR.safe.x0 + 4, 930], [K.FR.safe.x0 + 4, 1468]); return K.tagItem(b, 'sch', t, p[0], p[1], 'start'); };
const TL = (id: string) => ({ id, text: 'TIME-LAPSE', phase: 'reveal' as const, at: .3, until: 'beat' as const });
const tlTag = (b: Clock, id: string, t: number) => { if (!has(b, id)) return ''; const p = A([K.FR.safe.x0 + 4, 872], [K.FR.safe.x0 + 4, 1408]); return K.tagItem(b, id, t, p[0], p[1], 'start'); };
/** the gold claim's tag (the hook): the startup's own claim, with no amount given and no outside check; on the
 *  TIME-LAPSE row, which the hook does not use */
const CLAIM = { id: 'claim', text: 'UNVERIFIED COMPANY CLAIM', until: 'beat' as const };

/* ---------- the magnifier per tray and aspect ---------- */
const BUB = (_q: V3) => A({ c: [1300, 420], r: 230 }, { c: [390, 935], r: 180 });
/** the magnifier's tag: above the bubble (9:16) or beside it (16:9), on its own row clear of the cone */
const magTag = (b: Clock, id: string, t: number, q: V3) => { if (!has(b, id)) return ''; const B = BUB(q); const p = A([B.c[0] + B.r + 20, B.c[1] - B.r * .7], [K.FR.safe.x0 + 4, B.c[1] - B.r + 30]); return K.tagItem(b, id, t, p[0], p[1], 'start'); };
/** the nucleus' name: a plate beside the bubble, its hairline from the nucleus' rim */
function nucLabel(b: Clock, id: string, t: number, q: V3, op = 1) {
  if (!has(b, id)) return '';
  const B = BUB(q), from = [B.c[0] + B.r * .42, B.c[1]];
  return K.label(b, id, t, from, [B.c[0] + B.r + 40, B.c[1]], 'start', op);
}
function magnifier(b: Clock, t: number, c: Cam, q: V3, t0: number, leaving: number, o: { knock: number; glow: number; gold: number; big?: boolean }) {
  const B = BUB(q), src = scr(c, [q[0], q[1], .4]);
  return K.bubble({ src, r1: 22, c: B.c, r2: B.r, acc: accent('power'), inner: () => nucleus(B.c, B.r, t, o) }, t - t0, leaving);
}
const clockAt = (_q: V3) => A([1600, 660], [800, 1105]);

/* ================= the beat library ================= */
const beats: Record<string, BeatDef> = {
  /* 01 the hook: a fusion machine, a pool of mercury, gold gathering in it (the startup's claim: tagged, unverified) */
  hook: {
    acc: 'power',
    text: 'A startup says fusion turned mercury into gold. By its math, gold is the cheap part.',
    short: 'A startup says fusion turned mercury into gold. By its math, gold is the cheap part.',
    shot: C.wide,
    items: [SCH, CLAIM, { id: 'hgpool', text: 'MERCURY', at: 1.4, until: 'read' }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: b.capUp(t) ? 'hg' : '', focus: 'hg' };
      let over = schTag(b, t) + tlTag(b, 'claim', t);
      const pp = P(c, [HG[0] - .2, HG[1] + 1.0, .3]);
      over += K.label(b, 'hgpool', t, pp, A([pp[0] + 120, pp[1] + 120], [pp[0] - 40, pp[1] + 150]), A('start', 'middle') as any);
      return { level: 'L1', cam: c, ws, over, cap: A(capH(P(c, [HG[0] - .9, HG[1] - .6, .35]), 'right', { x: 1200 }), capV(P(c, [0, 0, CH]), 'top')) };
    },
  },
  /* 02 the reaction: deuterium + tritium fuse; every fusion throws out one 14.1 MeV neutron (SLOWED) */
  fuse: {
    acc: 'signal',
    text: 'Every deuterium-tritium fusion fires a neutron at about 17% of lightspeed.',
    short: 'Every deuterium-tritium fusion fires a neutron at about 17% of lightspeed.',
    shot: C.machine,
    items: [SCH, { id: 'dt', text: 'D + T FUSE', at: 1.4 }, { id: 'mev', text: '14.1 MeV', at: 2.8 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: '', focus: 'hg' };
      let over = schTag(b, t);
      const dp = P(c, spot(DT_TH));
      over += K.label(b, 'dt', t, [dp[0], dp[1] + 8], A([dp[0] + 200, dp[1] + 150], [dp[0] - 60, dp[1] + 175]), A('start', 'middle') as any);
      // the neutron's line to the mercury tray: the hairline starts on it, mid-way (a still point on the path)
      const st = STREAMS[0], o = spot(st.th), mid: V3 = [o[0] + st.dir[0] * 1.9, o[1] + st.dir[1] * 1.9, o[2] + st.dir[2] * 1.9], mp = P(c, mid);
      if (has(b, 'mev')) { const to = A([mp[0] + 60, mp[1] - 170], [mp[0] + 20, mp[1] + 190]); const dy = A(-1, 1) * 22 * K.FR.TS / 2; over += K.hair(mp, [to[0], to[1] - dy], b.op('mev', t), 'mev') + K.qtyItem(b, 'mev', t, to[0], to[1], 'middle'); }
      return { level: 'L1', cam: c, ws, over, cap: A(capH(P(c, [0, 0, CH]), 'left', { x: 140 }), capV(P(c, [-.4, -.4, CH]), 'top')) };
    },
  },
  /* 03 the knock-out: one fast neutron in, two out: mercury-198 becomes mercury-197 (the ACTION, in the magnifier) */
  knock: {
    acc: 'power',
    text: 'It hits mercury-198: one neutron in, two out, leaving mercury-197.',
    short: 'It hits mercury-198: one neutron in, two out, leaving mercury-197.',
    shot: () => C.tray(HG), reveal: .7, push: 0,
    items: [SCH, { id: 'mgA', text: 'MAGNIFIED', phase: 'reveal', at: .5, until: 'keep' }, { id: 'hg197', text: 'MERCURY-197', at: 4.6, until: 'keep' }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: 'hg', focus: 'hg' };
      const k = actK('knock', t), leave198 = has(b, 'hg197') ? seg(t, b.at('hg197') - 1.0, b.at('hg197') - .7) : 0;
      let over = schTag(b, t) + magnifier(b, t, c, HG, b.revealStart, 0, { knock: k, glow: seg(t, ACT.knock ? ACT.knock[1] - .3 : 1e9, ACT.knock ? ACT.knock[1] + .4 : 1e9), gold: 0 });
      over += magTag(b, 'mgA', t, HG) + nucLabel(b, 'hg197', t, HG);
      if (inAct('knock', t)) { const B = BUB(HG); K.action('knock-out', c, [[HG[0], HG[1], 0], [HG[0], HG[1], 0]]); K.keepClear('knock-out', [[B.c[0] - B.r * .6, B.c[1] - B.r * .6], [B.c[0] + B.r * .6, B.c[1] + B.r * .6]], 1, 0); }
      const B = BUB(HG);
      return { level: 'L1', cam: c, ws, over, cap: A(capH([B.c[0], B.c[1] + B.r], 'down', { y: B.c[1] + B.r + 56 }), capV([B.c[0], B.c[1] - B.r], 'top')) };
    },
  },
  /* 04 the decay: mercury-197 becomes gold-197 in a few days (TIME-LAPSE: the clock; the ACTION: the glow dies out) */
  gold: {
    acc: 'power',
    text: 'Mercury-197 decays into gold-197, the only stable gold: half in 2.7 days.',
    short: 'Mercury-197 decays into gold-197, the only stable gold: half in 2.7 days.',
    shot: () => C.tray(HG), push: 0,
    items: [SCH, TL('tl1'), { id: 'mgA', text: 'MAGNIFIED', phase: 'reveal', until: 'read' }, { id: 'hg197', text: 'MERCURY-197', phase: 'reveal', until: 'beat' }, { id: 'au197', text: 'GOLD-197', at: 4.6, until: 'read' }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: 'hg', focus: 'hg' };
      const d = actK('gold', t), au = has(b, 'au197') ? seg(t, b.at('au197') - 1.0, b.at('au197') - .6) : d;
      const leave = b.unreveal(t, .8);
      let over = schTag(b, t) + tlTag(b, 'tl1', t) + magnifier(b, t, c, HG, -99, leave, { knock: 0, glow: 1 - d, gold: d });
      const ck = clockAt(HG);
      over += clock(ck[0], ck[1], A(70, 64), d, t, b.live(t, .5) * (1 - seg(t, b.readEnd, b.readEnd + .5)));
      over += magTag(b, 'mgA', t, HG) + nucLabel(b, 'hg197', t, HG, 1 - au) + nucLabel(b, 'au197', t, HG, 1 - leave);
      if (inAct('gold', t)) { const B = BUB(HG); K.action('decay', c, [[HG[0], HG[1], 0], [HG[0], HG[1], 0]]); K.keepClear('decay', [[B.c[0] - B.r * .6, B.c[1] - B.r * .6], [B.c[0] + B.r * .6, B.c[1] + B.r * .6]], 1, 0); }
      const B = BUB(HG);
      return { level: 'L1', cam: c, ws, over, cap: A(capH([B.c[0], B.c[1] + B.r], 'down', { y: B.c[1] + B.r + 56 }), capV([B.c[0], B.c[1] - B.r], 'top')) };
    },
  },
  /* 05 why fusion: mercury's knock-out needs a neutron above ~9 MeV; a fission reactor's peak near 0.75 MeV, fusion's are all 14.1 */
  fast: {
    acc: 'structure',
    text: 'Mercury-198 needs neutrons above about 9 MeV. Fission makes few; every fusion makes one.',
    short: 'Mercury-198 needs neutrons above about 9 MeV. Fission makes few; every fusion makes one.',
    shot: C.chart, reveal: .9,
    items: [SCH, { id: 'faxis', text: 'NEUTRON ENERGY →', phase: 'reveal', at: .4, until: 'read' }, { id: 'fthr', text: 'ABOVE ~9 MeV', at: 1.2 }, { id: 'ffis', text: 'FISSION', at: 2.4 }, { id: 'ffus', text: 'FUSION', at: 3.6 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: 'machine', focus: 'hg' };
      const op = b.live(t, .4) * (1 - seg(t, b.readEnd, b.readEnd + .5)), dr = b.reveal(t);
      const lit = { thr: has(b, 'fthr') && t > b.at('fthr') - .3, fis: has(b, 'ffis') && t > b.at('ffis') - .3, fus: has(b, 'ffus') && t > b.at('ffus') - .3 };
      let over = schTag(b, t) + chart(t, dr, op, lit);
      const B = chartBox();
      if (has(b, 'faxis')) over += K.noteItem(b, 'faxis', t, B.x1 + 10, B.y0 + 44, 'end');
      if (has(b, 'fthr')) { const xt = ex(THR), y0 = B.y0 - B.h - 20; over += K.hair([xt, y0], [xt + 44, y0], b.op('fthr', t), 'fthr') + K.qtyItem(b, 'fthr', t, xt + 44, y0, 'start'); }
      const hx = ex(.75), hy = B.y0 - B.h * .78 * watt(.75);
      over += K.label(b, 'ffis', t, [hx, hy - 6], A([hx + 120, hy - 120], [hx + 14, hy - 80]), 'start');
      const fx = ex(EFUS), fy = B.y0 - B.h * .55;
      over += K.label(b, 'ffus', t, [fx - 12, fy], [fx - 150, fy], 'end');
      return { level: 'L1', cam: c, ws, over, cap: A(capH([B.x0, B.y0 - B.h], 'left', { x: 140 }), capV([B.x0, B.y0 - B.h - 30], 'top')) };
    },
  },
  /* 06 a pricier metal: radium-226, the same knock-out, radium-225 (the ACTION in the magnifier; a proposal, "on paper") */
  radium: {
    acc: 'power',
    text: 'On paper, swap in radium-226: the same knock-out leaves radium-225.',
    short: 'On paper, swap in radium-226: the same knock-out leaves radium-225.',
    shot: () => C.tray(RA), reveal: .7, push: 0,
    items: [SCH, { id: 'mgC', text: 'MAGNIFIED', phase: 'reveal', at: .5, until: 'keep' }, { id: 'ra225', text: 'RADIUM-225', at: 4.4, until: 'keep' }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: 'ra', focus: 'ra' };
      const k = actK('radium', t), leave = has(b, 'ra225') ? seg(t, b.at('ra225') - 1.0, b.at('ra225') - .7) : 0;
      let over = schTag(b, t) + magnifier(b, t, c, RA, b.revealStart, 0, { knock: k, glow: .55 + .45 * seg(t, ACT.radium ? ACT.radium[1] - .3 : 1e9, ACT.radium ? ACT.radium[1] + .4 : 1e9), gold: 0, big: true });
      over += magTag(b, 'mgC', t, RA) + nucLabel(b, 'ra225', t, RA);
      if (inAct('radium', t)) { const B = BUB(RA); K.action('knock-out', c, [[RA[0], RA[1], 0], [RA[0], RA[1], 0]]); K.keepClear('knock-out', [[B.c[0] - B.r * .6, B.c[1] - B.r * .6], [B.c[0] + B.r * .6, B.c[1] + B.r * .6]], 1, 0); }
      const B = BUB(RA);
      return { level: 'L1', cam: c, ws, over, cap: A(capH([B.c[0], B.c[1] + B.r], 'down', { y: B.c[1] + B.r + 56 }), capV([B.c[0], B.c[1] - B.r], 'top')) };
    },
  },
  /* 07 actinium-225: radium-225 decays (TIME-LAPSE); an isotope in cancer-drug trials, at the startup's own price */
  actinium: {
    acc: 'power',
    text: 'Within weeks it decays into actinium-225, an isotope in cancer-drug trials.',
    short: 'Within weeks it decays into actinium-225, an isotope in cancer-drug trials.',
    shot: () => C.tray(RA), push: 0,
    items: [SCH, TL('tl2'), { id: 'mgC', text: 'MAGNIFIED', phase: 'reveal', until: 'read' }, { id: 'ra225', text: 'RADIUM-225', phase: 'reveal', until: 'beat' }, { id: 'ac225', text: 'ACTINIUM-225', at: 4.6, until: 'read' }, { id: 'price', text: 'STARTUP: ~$500B/GRAM', at: 5.8, until: 'read' }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: 'ra', focus: 'ra' };
      const d = actK('actinium', t), ac = has(b, 'ac225') ? seg(t, b.at('ac225') - 1.0, b.at('ac225') - .6) : d;
      const leave = b.unreveal(t, .8);
      let over = schTag(b, t) + tlTag(b, 'tl2', t) + magnifier(b, t, c, RA, -99, leave, { knock: 0, glow: .55 + .45 * Math.max(1 - d, d), gold: 0, big: true });
      const ck = clockAt(RA);
      over += clock(ck[0], ck[1], A(70, 64), d, t, b.live(t, .5) * (1 - seg(t, b.readEnd, b.readEnd + .5)));
      over += magTag(b, 'mgC', t, RA) + nucLabel(b, 'ra225', t, RA, 1 - ac) + nucLabel(b, 'ac225', t, RA, 1 - leave);
      if (has(b, 'price')) { const B = BUB(RA); over += K.qtyItem(b, 'price', t, A(B.c[0] + B.r + 30, K.FR.safe.x1 - 4), A(B.c[1] + B.r * .7, 1262), A('start', 'end') as any); }
      if (inAct('actinium', t)) { const B = BUB(RA); K.action('decay', c, [[RA[0], RA[1], 0], [RA[0], RA[1], 0]]); K.keepClear('decay', [[B.c[0] - B.r * .6, B.c[1] - B.r * .6], [B.c[0] + B.r * .6, B.c[1] + B.r * .6]], 1, 0); }
      const B = BUB(RA);
      return { level: 'L1', cam: c, ws, over, cap: A(capH([B.c[0], B.c[1] + B.r], 'down', { y: B.c[1] + B.r + 56 }), capV([B.c[0], B.c[1] - B.r], 'top')) };
    },
  },
  /* 08 what a neutron is worth: the value ladder rises; electricity ~ gold; molybdenum-99 higher; actinium shoots up (ACTION) */
  value: {
    acc: 'structure',
    text: "Per neutron, the startup's math puts gold near electricity; actinium, about 3 billion times higher.",
    short: "Per neutron, the startup's math puts gold near electricity; actinium, about 3 billion times higher.",
    shot: C.value, reveal: .9,
    items: [SCH, { id: 'vaxis', text: '$ PER NEUTRON', phase: 'reveal', at: .5, until: 'read' }, { id: 'vel', text: 'ELECTRICITY ≈ GOLD', at: 1.2 }, { id: 'vac', text: 'ACTINIUM-225', at: 5.6 }],
    view: (b, t) => {
      const c = b.cam(t), lit = (id: string) => has(b, id) && t > b.at(id) - .3 && t < b.readEnd;
      const ws: WS = { focus: 'hg', vlit: (lit('vel') ? 'el ' : '') + (lit('vmo') ? 'mo ' : '') + (lit('vac') ? 'ac' : '') };
      let over = schTag(b, t);
      const lab = (id: string, w: number) => { if (!has(b, id)) return ''; const p = tabPt(c, w); return K.label(b, id, t, p, [p[0] + A(120, 70), p[1]], 'start'); };
      if (has(b, 'vaxis')) { const p = P(c, [VC[0] + POST, VC[1] - POST, 4.4]); over += K.noteItem(b, 'vaxis', t, p[0] + 40, p[1], 'start'); }
      over += lab('vel', vW(VAL.el)) + lab('vac', vW(VAL.ac));
      if (inAct('value', t)) K.action('ladder', c, [[VC[0] - .6, VC[1] - .6, vW(VAL.mo)], [VC[0] + .6, VC[1] + .6, VTOP + .6]]);
      const an = P(c, [VC[0], VC[1] + POST, 5]);
      // 9:16: the leader comes straight down to the gold tab's tip (beside the electricity tab: the two the caption compares)
      return { level: 'L1', cam: c, ws, over, cap: A(capH(an, 'right', { x: 1180 }), capV(P(c, [VC[0] + .26, VC[1] + POST + TAB, vW(VAL.au) + .13]), 'top')) };
    },
  },
  /* 09 the gain each product needs (the startup's model): electricity 10-22 x, gold ~3-4 x, molybdenum-99 0.001 x; the
   *  best a magnetic machine has reached (~0.6) climbs (ACTION) */
  gain: {
    acc: 'structure',
    text: 'Their math: electricity pays far above breakeven; a medical-scan isotope, far below.',
    short: 'Their math: electricity pays far above breakeven; a medical-scan isotope, far below.',
    shot: C.gain, reveal: .9,
    items: [SCH, { id: 'gel', text: 'ELECTRICITY 10-22×', at: 1.2 }, { id: 'gau', text: 'GOLD ~3-4×', at: 2.4 }, { id: 'gmo', text: 'MOLYBDENUM-99 0.001×', at: 3.6 }, { id: 'gbest', text: 'BEST MAGNETIC ~0.6×', at: 4.8 }],
    view: (b, t) => {
      const c = b.cam(t), lit = (id: string) => has(b, id) && t > b.at(id) - .3 && t < b.readEnd;
      const ws: WS = { focus: 'mo', glit: (lit('gel') ? 'el ' : '') + (lit('gmo') ? 'mo' : '') };
      let over = schTag(b, t);
      const lab = (id: string, w: number, half: number) => { if (!has(b, id)) return ''; const p = collarPt(c, GCP, w, half); return K.label(b, id, t, p, [p[0] + A(120, 80), p[1]], 'start'); };
      if (has(b, 'gaxis')) { const p = P(c, [GCP[0] + POST, GCP[1] + POST, GTOP + .3]); over += K.noteItem(b, 'gaxis', t, A(p[0] + 40, 70), A(p[1] - 20, p[1] - 70), 'start'); }
      over += lab('gel', (gW(GAIN.el[0]) + gW(GAIN.el[1])) / 2, .5) + lab('gau', gW(GAIN.au), .55) + lab('gmo', gW(GAIN.mo), .58);
      if (has(b, 'gbest')) { const p = collarPt(c, GCP, gW(GAIN.best), .44); over += K.label(b, 'gbest', t, p, [p[0] + A(120, 80), p[1]], 'start'); }
      const an = P(c, [GCP[0], GCP[1] + POST, gW(GAIN.au) + .8]);
      return { level: 'L1', cam: c, ws, over, cap: A(capH(an, 'right', { x: 1180 }), capV(P(c, [GCP[0] + POST, GCP[1] + POST, GTOP - .25]), 'top')) };
    },
  },
  /* 10 the plan, as the startup tells it: medical isotopes from small machines first (the plate lit), gold later at scale
   *  (mercury lit); no timeline is given */
  plan: {
    acc: 'power',
    text: 'Their plan: medical isotopes from small machines first, gold to help fund big ones.',
    short: 'Their plan: medical isotopes from small machines first, gold to help fund big ones.',
    shot: C.wide,
    items: [SCH, { id: 'piso', text: 'ISOTOPES: FIRST', at: 1.2 }, { id: 'pau', text: 'GOLD: LATER', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      const iso = has(b, 'piso') && t > b.at('piso') - .3, au = has(b, 'pau') && t > b.at('pau') - .3;
      const ws: WS = { lit: !b.capUp(t) ? '' : au ? 'hg' : iso ? 'mo' : 'machine', focus: au ? 'hg' : 'mo' };
      let over = schTag(b, t);
      const mp = P(c, [MO[0] + .8, MO[1] + .2, .2]);
      over += K.label(b, 'piso', t, mp, A([mp[0] + 140, mp[1] + 100], [mp[0] + 110, mp[1] + 80]), 'start');
      const hp = P(c, [HG[0] + .7, HG[1] + .7, .3]);
      over += K.label(b, 'pau', t, hp, A([hp[0] + 140, hp[1] - 120], [hp[0], hp[1] + 110]), 'middle');
      return { level: 'L1', cam: c, ws, over, cap: A(capH(P(c, [0, 0, CH]), 'left', { x: 140 }), capV(P(c, [0, 0, CH]), 'top')) };
    },
  },
  /* the final hold: the machine running, neutrons out, the trays */
  hold: {
    acc: 'power', text: '', shot: C.wide, holdCam: true, items: [SCH],
    view: (b, t) => ({ level: 'L1', cam: b.cam(t), ws: { focus: 'hg' }, over: schTag(b, t) }),
  },
};

const world: K.World = { slug: 'fusion-gold', title: 'How fusion turns mercury into *gold*', beats, draw, setup };
export default world;
