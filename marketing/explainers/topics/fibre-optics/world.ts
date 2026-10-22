/* How a fibre cable carries light: ONE world, opened in place, and its beat library.
 * Level L1 (SCHEMATIC, NOT TO SCALE): a block of sea floor as the stage tile, the sea over it a low translucent body,
 * a strip of land at each end (one shore, the other shore) with a shore station on it: a LASER transmitter fed by a
 * data line at one, a light-sensing RECEIVER at the other. A subsea CABLE lies across the floor from shore to shore
 * (a tube drawn far too thick, so it reads). Opened in place (the cable beat), a short stretch of the armoured near-shore
 * cable is cut away: its cut face shows the layers as concentric rings, outside in (ARMOUR WIRES, INSULATION, the COPPER
 * layer that carries power, the unlabelled steel strength wires, the TUBE holding the fibres; deep-sea cable has no
 * armour) and the fibres keep running across the gap. One REPEATER housing sits on the cable midway; it
 * opens (its shell ghosted) to show a coil of doped fibre and a small PUMP LASER box. A MAGNIFIER bubble on one fibre of
 * the cut face shows the inside of a fibre in section: a lighter CORE inside the CLADDING, a ray zig-zagging by total
 * internal reflection, a steeper ray leaking out past the critical angle (both angles far steeper than real: only rays
 * within a few degrees of the axis stay trapped), and several wavelengths as lanes of pulses
 * told apart by their dash pattern (never by colour). The light (infrared, drawn visible) is short bright dashes riding
 * the cable from the laser to the sensor, SLOWED, growing thinner and fainter with distance, restored by the repeater;
 * bits ride the data lines as squares (filled 1, hollow 0). Every motion is a pure function of t and of the cut's
 * beat clocks (setup); every number is in script.md with its source. long.ts and short.ts pick beats from this library. */
import * as K from '../../kit/src';
import type { V3, V2, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A, seg, clamp, lerp, f1, col, live, accent, page, SW } = K;
const pathEl = K.path;
/** a cut may leave an item out of a beat (BeatRef items): draw it only when it is scheduled */
const has = (b: Clock, id: string) => !!b.items[id];
const FR9 = () => K.FR.vertical;
/** a chapter card sits between this beat and the next (long cut): a bubble closes before it and reopens after */
const cardAfter = (b: Clock) => !!b.next && b.next.a - b.b > .5;
const cardBefore = (b: Clock) => !!b.prev && b.a - b.prev.b > .5;
const REST = .45;

/* ================= the tile (world units; SCHEMATIC, NOT TO SCALE) ================= */
const U0 = -34, U1 = 34, V0 = -6, V1 = 6, DS = 3;    // the slab and its depth under the floor
const HL = 5, WSL = 4.2;                             // the shore land's top, the sea level
const SA = 22, SB = 17;                              // the shore's top edge and the foot of its slope (|u|)
const RC = .4;                                       // the cable's radius (drawn far too thick)
const UC = -11, GAP = 2.6;                           // the section: the cut face at u = UC, the opened stretch to UC + GAP
const RR = .95, RL = 2.2, RT = .8;                   // the repeater: radius, half-length, taper
const TXA = -26, TXB = -24.6, RXA = 24.6, RXB = 26;  // the laser unit and the receiver unit (u)
const BLD = 29.5;                                    // the station buildings start at |u| = BLD
const DLW = HL + .75;                                // the data lines' height
/** the cable's centreline: out of the laser unit, down the shore slope, along the floor, up the far slope, into the receiver */
const CAB: V3[] = [[TXB, 0, HL + RC], [-SA + .2, 0, HL + RC], [-SB + .2, 0, RC], [SB - .2, 0, RC], [SA - .2, 0, HL + RC], [RXA, 0, HL + RC]];
const SEGL = CAB.slice(1).map((p, i) => K.len3(K.sub(p, CAB[i])));
const CUM = SEGL.reduce((a, l) => (a.push(a[a.length - 1] + l), a), [0] as number[]);
const LTOT = CUM[CUM.length - 1];
/** the point at distance s along the cable */
function atS(s: number): V3 {
  const d = clamp(s, 0, LTOT);
  for (let i = 0; i < SEGL.length; i++) if (d <= CUM[i + 1] || i === SEGL.length - 1) return K.lerp3(CAB[i], CAB[i + 1], SEGL[i] ? clamp((d - CUM[i]) / SEGL[i]) : 0);
  return CAB[CAB.length - 1];
}
/** the cable from s0 to s1 as world points (its corners kept) */
function runW(s0: number, s1: number): V3[] {
  const out: V3[] = [atS(s0)];
  CUM.forEach(c => { if (c > s0 + 1e-6 && c < s1 - 1e-6) out.push(atS(c)); });
  out.push(atS(s1));
  return out;
}
/** distance along the cable of a point of the floor run at u */
const sOfU = (u: number) => CUM[2] + (u - CAB[2][0]);
const S_REP = sOfU(0), S_IN = sOfU(-RL - RT), S_OUT = sOfU(RL + RT);

/* ================= the light: pulses keyed to t, slowed ================= */
const SP = 6, SL = 1.8, PL = 1.0;                    // pulse speed (units/s, SLOWED), bit slot, pulse length
const PAT = [1, 0, 1, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1, 0, 1];
/** the bit carried in slot k (the stream starts "1 0 1 1") */
const bitOf = (k: number) => PAT[((k % 16) + 16) % 16];
/** how bright a pulse is at s: the glass absorbs and scatters a little all the way, so it fades with distance; the
 *  repeater's coil restores it */
const KF = Math.log(1 / .26) / S_REP;
function bright(s: number) {
  if (s <= S_IN) return Math.exp(-KF * s);
  const bIn = Math.exp(-KF * S_IN);
  if (s <= S_OUT) return lerp(bIn, 1, K.smooth(clamp((s - S_IN) / (S_OUT - S_IN))));
  return Math.exp(-KF * (s - S_OUT));
}
/** a burst: four stream pulses (bits 1 0 1 1) drawn live for a beat's action, the rest of the stream at rest */
type Burst = { k0: number; a: number; b: number; kind?: string };
let BURSTS: Burst[] = [];
let ACT: Record<string, [number, number]> = {};
const inAct = (k: string, t: number) => !!ACT[k] && t >= ACT[k][0] - .05 && t <= ACT[k][1] + .05;
/** the slot whose head is at s at time t */
const slotAt = (t: number, s: number) => Math.round((SP * t - s) / SL);
const burstOf = (t: number, k: number) => BURSTS.find(B => k >= B.k0 && k < B.k0 + 4 && t >= B.a - .4 && t <= B.b + .8);
const bitAt = (t: number, k: number) => { const B = burstOf(t, k); return B ? [1, 0, 1, 1][k - B.k0] : bitOf(k); };

function setup(T: Timeline) {
  BURSTS = []; ACT = {};
  const lastItem = (b: Clock) => Math.max(b.textAt, ...Object.values(b.items).filter(i => !i.carried && i.def.phase !== 'reveal').map(i => i.at));
  for (const b of T.beats) {
    switch (b.id) {
      case 'fade': {
        // the burst leaves the laser 1.2 s after the beat's last label before it, and reaches the repeater faint
        const pre = has(b, 'faint') ? Math.max(b.textAt, ...Object.values(b.items).filter(i => !i.carried && i.def.phase !== 'reveal' && i.def.id !== 'faint').map(i => i.at)) : lastItem(b);
        const A0 = pre + 1.2, k0 = slotAt(A0, 0), a = (k0 * SL) / SP, A1 = a + (S_IN + 3 * SL) / SP;
        BURSTS.push({ k0, a, b: A1, kind: 'fade' }); ACT.fade = [a, A1];
        break;
      }
      case 'amplify': case 'r-boost': {
        const A0 = b.id === 'amplify' ? lastItem(b) + 1.2 : b.settleEnd + .6, s0 = sOfU(-7.5), k0 = slotAt(A0, s0), a = (k0 * SL + s0) / SP, A1 = (k0 * SL + sOfU(7.5) + 3 * SL) / SP;
        BURSTS.push({ k0, a, b: A1, kind: b.id === 'amplify' ? 'amplify' : undefined }); if (b.id === 'amplify') ACT.amplify = [a, A1];
        break;
      }
    }
  }
}

/* ================= colours (roles and tokens only) ================= */
/** the first candidate that keeps `min` contrast against every background it crosses (a margin over 3:1) */
function pick(cands: string[], bgs: string[], min = 3.4) {
  for (const c of cands) if (c && c.startsWith('#') && bgs.every(b => K.contrast(c, b) >= min)) return c;
  const worst = (c: string) => Math.min(...bgs.map(b => K.contrast(c, b)));
  return cands.reduce((a, b) => (worst(b) > worst(a) ? b : a));
}
const worstOf = (c: string, bgs: string[]) => bgs.reduce((a, b) => (K.contrast(c, b) < K.contrast(c, a) ? b : a));
const CABF = () => col('structure', 'shade');               // the cable's fill (apart from the floor's tone)
const TUBEF = () => col('structure', 'mid');                // the fibre tube's fill (in the opened stretch)
/** the light's colour: the live signal colour where it keeps 3.4:1 on every fill it rides */
const lightBgs = () => [CABF(), TUBEF(), col('ground', 'mid'), page().bg];
const LIGHT = () => pick([live('signal'), col('signal', 'face', 'lit'), page().ink], lightBgs());
/** inside the magnifier: the core is the lighter band, the cladding round it */
const tones = () => { const dark = K.isDark(); return { CORE: col('structure', dark ? 'shade' : 'face'), CLAD: col('structure', dark ? 'mid' : 'shade') }; };
const RAY = () => { const { CORE, CLAD } = tones(); return pick([live('signal'), col('signal', 'face', 'lit'), page().ink], [CORE, CLAD, page().surface]); };

/* ================= the world ================= */
type WS = {
  /** the cut-away stretch opened 0..1 (its face, the ghost, the bare fibre tube) */
  open?: number;
  /** the repeater's shell ghosted 0..1 (its coil and pump inside) */
  rep?: number;
  /** the stream of pulses: REST .. 1 (live) */
  str?: number;
  lit?: 'tx' | 'rx' | 'rep' | 'armour' | 'ins' | 'copper' | 'tube' | 'coil' | 'pump' | 'feed' | 'fibre';
  /** the power feed: current along the copper sleeve 0..1 */
  power?: number;
  /** the bits on the data lines 0..1 (live) */
  bits?: number;
  extra?: (c: Cam) => string;
};
const ringOn = (u: number, r: number, n = 56): V3[] => K.ringFrame([u, 0, RC], [0, 1, 0], [0, 0, 1], r, n);
/** the cable as a thick screen path (butt ends: the cut face sits exactly on the end) */
function cablePath(c: Cam, pts: V3[], r: number, fill: string, stroke: string, op = 1, sw = 1.3) {
  const S = pts.map(q => scr(c, q)), w = 2.449 * r * c.k;
  return pathEl(S, stroke, w + 2 * sw * SW, { op, cap: 'butt' }) + pathEl(S, fill, w, { op, cap: 'butt' });
}
/** the cut face at u = UC: armour wires, insulation, the copper sleeve, the tube with its fibres */
const NF = 7;
const FIB = Array.from({ length: NF }, (_, i) => (i === 0 ? [0, 0] : [Math.cos(i * Math.PI / 3 + .5) * .13 * RC, Math.sin(i * Math.PI / 3 + .5) * .13 * RC]));
const MAGF = 1;                                       // the magnified fibre (upper right of the tube)
const fibreAt = (i: number): V3 => [UC + .01, FIB[i][0], RC + FIB[i][1]];
/** is fibre i lit at the cut at t (each fibre carries its own stream) */
const fibreLit = (i: number, t: number) => { const ph = SP * t / SL + i * .37, k = Math.floor(ph); return bitOf(k + i * 5) === 1 && ph - k < PL / SL; };
function face(c: Cam, t: number, op: number, lit?: WS['lit']) {
  if (op <= .003) return '';
  const S = (q: V3) => scr(c, q), PG = page(), st = col('structure', 'stroke');
  const disc = (r: number, fill: string, stroke = st, w = 1.2) => pathEl(ringOn(UC + .01, r).map(S), stroke, w * SW, { close: true, fill, op });
  const L = (k: string) => lit === k;
  let s = disc(RC, col('structure', 'shade'));
  // armour: a ring of steel wires
  const NW = 22;
  for (let i = 0; i < NW; i++) {
    const a = 2 * Math.PI * i / NW, cq: V3 = [UC + .01, .85 * RC * Math.cos(a), RC + .85 * RC * Math.sin(a)];
    s += pathEl(K.ringFrame(cq, [0, 1, 0], [0, 0, 1], .13 * RC, 20).map(S), L('armour') ? accent('structure') : st, (L('armour') ? 1.6 : 1) * SW, { close: true, fill: L('armour') ? col('structure', 'face', 'lit') : col('structure', 'mid'), op });
  }
  s += disc(.71 * RC, L('ins') ? col('structure', 'face', 'lit') : col('structure', 'face'), L('ins') ? accent('structure') : st, L('ins') ? 2 : 1.2);
  s += disc(.55 * RC, L('copper') ? col('power', 'face', 'lit') : col('power', 'mid'), L('copper') ? accent('power') : st, L('copper') ? 2 : 1.2);
  s += disc(.47 * RC, col('structure', 'mid'));
  s += disc(.29 * RC, L('tube') ? col('structure', 'face', 'lit') : col('structure', 'shade'), L('tube') ? accent('structure') : st, L('tube') ? 2 : 1.2);
  s += disc(.23 * RC, PG.surface, st, .8);
  // the fibres: each blinks as its own pulses pass the cut
  const lc = LIGHT();
  FIB.forEach((_, i) => {
    const on = fibreLit(i, t), pts = K.ringFrame(fibreAt(i), [0, 1, 0], [0, 0, 1], .045 * RC, 24).map(S);
    s += pathEl(pts, st, 1.1 * SW, { close: true, fill: on ? lc : col('structure', 'mid'), op });
    if (i === MAGF && lit === 'fibre') s += pathEl(K.ringFrame(fibreAt(i), [0, 1, 0], [0, 0, 1], .075 * RC, 24).map(S), accent('signal'), 2, { close: true, op });
  });
  if (op > .9) K.mark('fibre-light', lc, 1, PG.surface);
  return s;
}
/** the station buildings and the two units */
function stations(c: Cam, ws: WS) {
  let s = '';
  s += K.em(K.box(-U1 + .8, -4, HL, U1 - .8 - BLD, 7, 2.8, { top: 'face' }), c, 'structure');
  s += K.em(K.box(TXA, -.7, HL, TXB - TXA, 1.4, 1.15, { top: 'face' }), c, 'structure', ws.lit === 'tx' ? 'lit' : 'normal');
  s += K.em(K.box(RXA, -.7, HL, RXB - RXA, 1.4, 1.15, { top: 'face' }), c, 'structure', ws.lit === 'rx' ? 'lit' : 'normal');
  s += K.em(K.box(BLD, -4, HL, U1 - .8 - BLD, 7, 2.8, { top: 'face' }), c, 'structure');
  return s;
}
/** the data lines (bits as squares: filled 1, hollow 0) from the building to the laser, and from the sensor to the building */
const DSP = .9;
function dataLines(c: Cam, t: number, op: number) {
  const S = (q: V3) => scr(c, q), PG = page(), st = col('structure', 'stroke');
  let s = pathEl([S([-BLD, 0, DLW]), S([TXA, 0, DLW])], st, 1.6 * SW) + pathEl([S([RXB, 0, DLW]), S([BLD, 0, DLW])], st, 1.6 * SW);
  const sz = clamp(.5 * c.k, 5, 30), bc = pick([live('signal'), PG.ink], [PG.bg, col('ground', 'face'), col('ground', 'mid')]);
  const sq = (p: number[], one: boolean, o: number) => `<rect x="${f1(p[0] - sz / 2)}" y="${f1(p[1] - sz / 2)}" width="${f1(sz)}" height="${f1(sz)}" rx="${f1(sz * .15)}" fill="${one ? bc : PG.bg}" stroke="${bc}" stroke-width="${f1(Math.max(1.6, sz * .12))}"${K.opAttr(o)}/>`;
  const ph = SP * t / SL;
  let any = false;
  // into the laser: slot k reaches the laser as its pulse leaves it
  for (let k = Math.ceil(ph); k <= Math.ceil(ph) + 6; k++) {
    const d = (k - ph) * DSP, u = TXA - d;
    if (u < -BLD + .3) continue;
    const o = op * clamp((u + BLD - .3) / .6) * clamp((TXA - u) / .25 + .2);
    if (o > .01) { s += sq(S([u, 0, DLW]), bitAt(t, k) === 1, o); any = true; }
  }
  // out of the sensor: slot k leaves it once its pulse has fully arrived
  for (let k = Math.floor((SP * t - LTOT - PL) / SL); k >= Math.floor((SP * t - LTOT - PL) / SL) - 6; k--) {
    const d = ((SP * t - k * SL) - LTOT - PL) / SL * DSP, u = RXB + d;
    if (u > BLD - .3 || d < 0) continue;
    const o = op * clamp((BLD - .3 - u) / .6) * clamp(d / .25 + .2);
    if (o > .01) { s += sq(S([u, 0, DLW]), bitAt(t, k) === 1, o); any = true; }
  }
  if (any && op > .9) K.mark('bits', bc, op, worstOf(bc, [PG.bg, col('ground', 'face'), col('ground', 'mid')]));
  return s;
}
/** the pulses: short bright dashes riding the cable, thinner and fainter as they go, restored by the repeater */
function pulses(c: Cam, t: number, str: number, s0 = 0, s1 = LTOT) {
  if (c.k > 150) return '';
  const lc = LIGHT(), cw = 2.449 * RC * c.k, wmax = clamp(cw * .5, 5, 15), ph = SP * t;
  let s = '', live1 = false;
  const k1 = Math.floor(ph / SL), k0 = Math.ceil((ph - LTOT - PL) / SL);
  for (let k = k0; k <= k1; k++) {
    if (bitAt(t, k) !== 1) continue;
    const head = ph - k * SL, a = Math.max(s0, head - PL), b = Math.min(s1, head);
    if (b - a < .05) continue;
    const B = bright((a + b) / 2), bu = burstOf(t, k);
    const lv = bu ? clamp(Math.min(seg(t, bu.a - .4, bu.a), 1 - seg(t, bu.b + .3, bu.b + .8))) : 0, sl = Math.max(str, lv);
    const op = Math.min(1, lerp(REST, 1, sl) * lerp(.5, 1, B) * (bu && lv > 0 ? 1 : 1));
    const w = lerp(3.2, wmax * (bu && lv > .5 ? 1.15 : 1), B);
    s += pathEl(runW(a, b).map(q => scr(c, q)), lc, w, { op, cap: 'round' });
    if (op >= .9) live1 = true;
  }
  if (live1) K.mark('pulses', lc, 1, worstOf(lc, lightBgs()));
  return s;
}
/** the repeater: a fat housing on the cable; opened, a coil of doped fibre and a small pump laser */
function repeater(c: Cam, t: number, ws: WS) {
  const o = ws.rep ?? 0, lit = ws.lit === 'rep';
  const body = () => [
    K.convex([...K.ringPts([-RL - RT, 0, RC], [1, 0, 0], RC * 1.25), ...K.ringPts([-RL, 0, RC], [1, 0, 0], RR)], 'mid', 'stroke', 1.2),
    ...K.cylAxis([-RL, 0, RC], [RL, 0, RC], RR, {}, { stroke: 'stroke', w: 1.2 }),
    K.convex([...K.ringPts([RL, 0, RC], [1, 0, 0], RR), ...K.ringPts([RL + RT, 0, RC], [1, 0, 0], RC * 1.25)], 'mid', 'stroke', 1.2),
    K.poly(K.ringPts([RL + RT, 0, RC], [1, 0, 0], RC * 1.25).map(K.proj), 'face', 'stroke', 1.2),
  ];
  let s = '';
  if (o < .999) s += K.em(body(), c, 'structure', lit ? 'lit' : 'normal', { op: 1 - o });
  if (o > .003) {
    s += K.em(K.ghost(body()), c, 'structure', 'normal', { op: o });
    s += inside(c, t, o, ws);
  }
  return s;
}
const COIL0 = -1.5, COIL1 = 1.7, CR = .5;
function inside(c: Cam, t: number, o: number, ws: WS) {
  const S = (q: V3) => scr(c, q), PG = page(), st = col('structure', 'stroke');
  let s = '';
  // the pump laser: a small box under the coil's start, its light (dashed) feeding the coil
  const pl = ws.lit === 'pump';
  s += K.em(K.box(-2.0, -.35, RC - RR + .12, .75, .7, .5, { top: 'face' }), c, 'structure', pl ? 'lit' : 'normal', { op: o });
  const pumpC = pick([live('power'), PG.ink], [PG.bg, col('ground', 'mid')]);
  s += K.rays(c, [[[-1.62, 0, RC - RR + .62], [-1.45, 0, RC - .2], [COIL0 + .3, 0, RC]]], t, { op: o, color: pumpC, w: 2 });
  // the coil of doped fibre (back half fainter)
  const N = 220, front: number[][][] = [], back: number[][][] = [];
  let cur: number[][] = [], curF = true;
  for (let i = 0; i <= N; i++) {
    const u = lerp(COIL0, COIL1, i / N), a = 2 * Math.PI * (u - COIL0) / .34, q: V3 = [u, CR * Math.cos(a), RC + CR * Math.sin(a)];
    const fr = Math.cos(a) + Math.sin(a) > 0;
    if (i && fr !== curF) { (curF ? front : back).push(cur); cur = [cur[cur.length - 1]]; }
    curF = fr; cur.push(S(q));
  }
  (curF ? front : back).push(cur);
  const cl = ws.lit === 'coil', cc = cl ? accent('signal') : st;
  back.forEach(P => { s += pathEl(P, cc, 1.4 * SW, { op: o * .45 }); });
  front.forEach(P => { s += pathEl(P, cc, (cl ? 2.4 : 1.8) * SW, { op: o }); });
  if (o > .9) K.mark('pump-light', pumpC, o, worstOf(pumpC, [PG.bg, col('ground', 'mid')]));
  return s;
}
/** the current in the copper sleeve: dashes along the cable's lower edge, from the station's power feed outward */
function current(c: Cam, t: number, op: number) {
  if (op <= .003 || c.k > 150) return '';
  const pts = runW(0, LTOT).map(q => scr(c, [q[0], q[1] + RC * .55, q[2] - RC * .45] as V3));
  return K.current(pts, t * 1.4, { role: 'power', op, on: CABF(), w: clamp(.16 * c.k, 2.4, 5) });
}
function draw(v: View, t: number) {
  const c = v.cam, ws: WS = v.ws || {};
  K.setLOD(c.k);
  const S = (q: V3) => scr(c, q), PG = page(), st = col('structure', 'stroke');
  let s = K.em(K.stage(U0, V0, U1, V1, DS), c, 'ground');
  // the shores: land at each end, sloping down to the floor
  const land = (pr: V2[]) => K.extrude(pr, [0, V0, 0], [1, 0, 0], [0, 0, 1], [0, V1 - V0, 0], { top: 'face', left: 'mid', right: 'shade' }, { stroke: 'stroke', w: 1.1 });
  s += K.em(land([[U0, 0], [-SB, 0], [-SA, HL], [U0, HL]]), c, 'ground');
  // the sea: a low translucent body between the shores (its surface and front face), the sea level dashed
  const ue = SB + (SA - SB) * WSL / HL;
  const top = ([[-ue, V0, WSL], [ue, V0, WSL], [ue, V1, WSL], [-ue, V1, WSL]] as V3[]).map(S);
  const fr = ([[-SB, V1, 0], [SB, V1, 0], [ue, V1, WSL], [-ue, V1, WSL]] as V3[]).map(S);
  s += pathEl(fr, 'none', 1, { close: true, fill: col('water', 'shade'), fop: .5 }) + pathEl(top, 'none', 1, { close: true, fill: col('water', 'shade'), fop: .28 });
  s += pathEl([S([-ue, V1, WSL]), S([ue, V1, WSL]), S([ue, V0, WSL])], col('water', 'stroke'), 1.2 * SW, { op: .55 });
  // ripples drifting on the surface (the sea reads as water, and something always moves)
  for (let i = 0; i < 9; i++) {
    const u0 = -17 + ((i * 7.3 + t * .35) % 34), v0 = V0 + 1.5 + (i * 3.7) % (V1 - V0 - 3), R: number[][] = [];
    for (let j = 0; j <= 12; j++) R.push(S([u0 + j * .22, v0 + .18 * Math.sin(j * Math.PI / 3 + t * 1.3 + i), WSL]));
    const fo = Math.min(1, (u0 + 17) / 2, (17 - u0) / 2);
    if (fo > 0) s += pathEl(R, col('water', 'stroke'), 1.1 * SW, { op: .4 * fo });
  }
  // the cable: whole, or opened at the cut (the face, the ghosted stretch, the bare fibre tube across it)
  const o = ws.open ?? 0, sC = sOfU(UC), sG = sOfU(UC + GAP);
  s += cablePath(c, runW(0, sC), RC, CABF(), st);
  if (o < .999) s += cablePath(c, runW(sC, sG), RC, CABF(), st, 1 - o);
  if (o > .003) {
    s += cablePath(c, [[UC, 0, RC], [UC + GAP, 0, RC]], .29 * RC, TUBEF(), st, o, 1);
    s += K.em(K.ghost(K.cylAxis([UC, 0, RC], [UC + GAP, 0, RC], RC)), c, 'structure', 'normal', { op: o });
  }
  s += cablePath(c, runW(sG, LTOT), RC, CABF(), st);
  // the armour's helical wires on the cable near the cut, where the camera is close enough to see them
  if (c.k > 60) {
    const hs: number[][][] = [];
    for (let j = 0; j < 10; j++) {
      const P: number[][] = [];
      for (let u = UC - 7; u <= UC; u += .05) { const a = j * Math.PI / 5 + (u - UC) * 1.6; if (Math.cos(a) * .7 + Math.sin(a) * .7 > .15) P.push(S([u, RC * Math.cos(a), RC + RC * Math.sin(a)])); else if (P.length) { hs.push(P.splice(0)); } }
      if (P.length) hs.push(P);
    }
    hs.forEach(P => { s += pathEl(P, st, .9, { op: .35 }); });
  }
  // the pulses ride the cable (under the repeater's shell), the power under them
  s += current(c, t, ws.power ?? 0);
  s += pulses(c, t, ws.str ?? REST, 0, CUM[3] + .3);
  s += repeater(c, t, ws);
  s += face(c, t, o, ws.lit);
  // the far shore's land (in front of the cable's end), the stations and their data lines
  s += K.em(land([[SB, 0], [U1, 0], [U1, HL], [SA, HL]]), c, 'ground');
  s += cablePath(c, runW(CUM[4] - .01, LTOT), RC, CABF(), st);
  s += pulses(c, t, ws.str ?? REST, CUM[4], LTOT);
  s += stations(c, ws);
  s += dataLines(c, t, ws.bits ?? REST);
  // the laser's and the sensor's glow while a pulse leaves or arrives
  const ph = SP * t, kT = Math.floor(ph / SL), onT = bitAt(t, kT) === 1 && ph - kT * SL < PL;
  const kR = Math.floor((ph - LTOT) / SL), onR = bitAt(t, kR) === 1 && ph - kR * SL - LTOT < PL;
  const lc = LIGHT(), gr = clamp(.28 * c.k, 4, 22);
  [[TXB + .05, onT], [RXA - .05, onR]].forEach(([u, on]) => { if (on) { const p = S([u as number, 0, HL + RC]); s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(gr * 1.8)}" fill="${lc}" opacity=".25"/><circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(gr)}" fill="${lc}"/>`; } });
  if ((onT || onR) && c.k < 150) K.mark('emitter', lc, 1, worstOf(lc, [col('structure', 'face'), col('structure', 'mid'), col('structure', 'shade'), PG.bg]));
  if (ws.extra) s += ws.extra(c);
  // the beat's action: a burst of pulses travelling (fading, or boosted in the repeater)
  // (each pulse of the burst is its own moving box, so a caption may sit beside the cable it travels along)
  BURSTS.forEach(B => { if (B.kind && inAct(B.kind, t)) burstBoxes(c, t, B); });
  return s;
}

/** the burst's pulses where they are now, each declared as the beat's ACTION (a box round its stretch of cable) */
function burstBoxes(c: Cam, t: number, B: Burst) {
  let any = false;
  for (let k = B.k0; k < B.k0 + 4; k++) {
    if ([1, 0, 1, 1][k - B.k0] !== 1) continue;
    const head = SP * t - k * SL, a = clamp(head - PL, 0, LTOT), b = clamp(head, 0, LTOT);
    if (b - a < .02) continue;
    const pts = runW(a, b).flatMap(q => [[q[0], q[1], q[2] - RC * 1.3], [q[0], q[1], q[2] + RC * 1.3]] as V3[]);
    K.action('burst', c, pts); any = true;
  }
  if (!any) { const q = atS(0); K.action('burst', c, [[q[0], q[1], q[2] - RC * 1.3], [q[0] + .6, q[1], q[2] + RC * 1.3]]); }
}

/* ================= the magnifier: one fibre in section ================= */
const HK = .2, HC = .62;                             // core and cladding half-heights, in bubble radii (SCHEMATIC)
/** the zig-zag of a ray in the core: from x0 at height y0 (bubble radii), slope angle a (rad from the axis) */
function zig(Cx: number, Cy: number, R: number, x0: number, y0: number, a: number, x1: number) {
  const P: number[][] = [[Cx + x0 * R, Cy + y0 * R]];
  let x = x0, y = y0, dy = -Math.tan(a);
  for (let i = 0; i < 40 && x < x1; i++) {
    const yt = dy < 0 ? -HK : HK, dx = (yt - y) / dy;
    if (x + dx >= x1) { y += dy * (x1 - x); x = x1; P.push([Cx + x * R, Cy + y * R]); break; }
    x += dx; y = yt; dy = -dy; P.push([Cx + x * R, Cy + y * R]);
  }
  return P;
}
/** comets riding a screen polyline */
function comets(P: number[][], ph: number, colr: string, op: number, n = 3, len = .12, w = 3) {
  let s = '';
  for (let k = 0; k < n; k++) {
    const b = ((ph + k / n) % 1 + 1) % 1, a = Math.max(0, b - len), f = Math.min(1, b / .06, (1 - b) / .06);
    const Q = K.subPath(P, a, b);
    if (Q.length > 1 && f > 0) s += pathEl(Q, colr, w, { op: op * f });
  }
  return s;
}
type FV = { ray?: number; leak?: number; lanes?: number; litCore?: boolean; litClad?: boolean };
const LEAK = { x0: -.85, y0: .12, a: 52 * Math.PI / 180 };
/** the trapped ray: start height and angle from the axis (shallower than the critical angle allows) */
const TRAP = { y0: -.12, a: 26 * Math.PI / 180 };
/** the leaking ray's hit on the core wall, in bubble radii */
const leakHit = () => ({ x: LEAK.x0 + (LEAK.y0 + HK) / Math.tan(LEAK.a), y: -HK });
const NREL = 1.2, CRIT = Math.asin(1 / NREL);         // core / cladding index ratio (SCHEMATIC) and the critical angle
function fibreView(C: number[], R: number, t: number, f: FV) {
  const { CORE, CLAD } = tones(), PG = page(), st = col('structure', 'stroke'), rc = RAY();
  const band = (h: number, fill: string, edge: string, w: number, dash?: string) => pathEl([[C[0] - R - 4, C[1] - h * R], [C[0] + R + 4, C[1] - h * R], [C[0] + R + 4, C[1] + h * R], [C[0] - R - 4, C[1] + h * R]], 'none', 1, { close: true, fill }) +
    pathEl([[C[0] - R - 4, C[1] - h * R], [C[0] + R + 4, C[1] - h * R]], edge, w, { dash }) + pathEl([[C[0] - R - 4, C[1] + h * R], [C[0] + R + 4, C[1] + h * R]], edge, w, { dash });
  let s = band(HC, CLAD, f.litClad ? accent('signal') : st, f.litClad ? 2.6 : 1.6);
  s += band(HK, CORE, f.litCore ? accent('signal') : st, f.litCore ? 2.6 : 1.6);
  // the trapped ray: a shallow zig-zag, always running (rest strength when another view leads)
  const ray = f.ray ?? 0;
  if (ray > .003) {
    // light flowing along the core: a glow travelling down the band (it also keeps every encoded frame changing:
    // QA frozen-stretches needs a mean frame change of 0.0008 of full scale, which thin rays alone never reach)
    const gx = C[0] - R - 4 + ((t * 780) % 150), gid = 'coreflow', gop = Math.max(ray, f.leak ?? 0, .75);
    s += `<defs><linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${f1(gx)}" y1="0" x2="${f1(gx + 150)}" y2="0" spreadMethod="repeat"><stop offset="0" stop-color="${rc}" stop-opacity="0"/><stop offset=".5" stop-color="${rc}" stop-opacity="${f1(gop)}"/><stop offset="1" stop-color="${rc}" stop-opacity="0"/></linearGradient></defs>`;
    s += `<rect x="${f1(C[0] - R - 4)}" y="${f1(C[1] - HK * R)}" width="${f1(2 * R + 8)}" height="${f1(2 * HK * R)}" fill="url(#${gid})"/>`;
    const P = zig(C[0], C[1], R, -1.05, TRAP.y0, TRAP.a, 1.05);
    s += pathEl(P, rc, 1.6, { op: ray * .5 }) + comets(P, t * 1.0, rc, ray, 8, .2, 18);   // fast, wide pulses: the encoded frames must change by 0.0008 of full scale (QA frozen-stretches)
    if (ray > .9) K.mark('ray', rc, ray, worstOf(rc, [CORE, CLAD]));
  }
  // the leaking ray: steeper than the critical angle allows, it crosses into the cladding and out (a faint part reflects)
  const lk = f.leak ?? 0;
  if (lk > .003) {
    const h = leakHit(), H = [C[0] + h.x * R, C[1] + h.y * R];
    const th1 = Math.PI / 2 - LEAK.a, th2 = Math.asin(Math.min(1, NREL * Math.sin(th1))), out = Math.PI / 2 - th2;
    const P0 = [C[0] + LEAK.x0 * R, C[1] + LEAK.y0 * R], dyC = (HC - HK) * R, X2 = [H[0] + dyC / Math.tan(out), C[1] - HC * R], X3 = [X2[0] + .5 * R / Math.tan(out), X2[1] - .5 * R];
    const P = [P0, H, X2, X3];
    s += pathEl(P, rc, 1.6, { op: lk * .5 }) + comets(P, t * 1.2, rc, lk, 5, .22, 18);
    s += pathEl([H, [H[0] + .3 * R / Math.tan(LEAK.a), H[1] + .3 * R]], rc, 1.6, { op: lk * .45, dash: '5 5' });
    // the normal at the hit and the critical angle measured from it (on the core's side)
    const nl = .34 * R, ca = Math.PI / 2 + CRIT;  // screen angle of the critical direction, below the wall, toward the incoming side
    s += pathEl([[H[0], H[1] - .16 * R], [H[0], H[1] + nl]], PG.muted, 1.6, { dash: '4 5', op: lk });
    s += pathEl([H, [H[0] + Math.cos(ca) * nl * 1.15, H[1] + Math.sin(ca) * nl * 1.15]], PG.muted, 1.6, { dash: '2 5', op: lk });
    s += pathEl(K.arcPts(H[0], H[1], .2 * R, Math.PI / 2, ca, 24), accent('signal'), 2.4, { op: lk });
    if (lk > .9) K.mark('leak', rc, lk, worstOf(rc, [CORE, CLAD, PG.surface]));
  }
  // several wavelengths sharing the core: lanes of pulses told apart by their dash pattern (never by colour)
  const ln = f.lanes ?? 0;
  if (ln > .003) {
    const pats = ['30 16', '2 13', '13 6 3 6', '48 22'], ys = [-.66, -.22, .22, .66];
    ys.forEach((y, i) => {
      const yy = C[1] + y * HK * R, per = pats[i].split(' ').reduce((a, b) => a + +b, 0);
      s += pathEl([[C[0] - R, yy], [C[0] + R, yy]], rc, i === 1 ? 6 : 5, { dash: pats[i], off: -((t * 70) % per), op: ln, cap: i === 1 ? 'round' : 'butt' });
    });
    if (ln > .9) K.mark('lanes', rc, ln, worstOf(rc, [CORE]));
  }
  return s;
}
/* ---------- the magnifier bubble per aspect ---------- */
const BUB = () => A({ c: [1110, 380], r: 200 }, { c: [660, 905], r: 170 });
const R1 = 16;
function magBubble(b: Clock, t: number, c: Cam, t0: number, leaving: number, f: FV) {
  const B = BUB(), src = scr(c, fibreAt(MAGF));
  const tp = A([B.c[0] + B.r + 18, B.c[1] - B.r * .72], [B.c[0] - B.r - 30, B.c[1] - B.r * .86]);
  const tag = has(b, 'mag') && leaving < .999 ? K.tagItem(b, 'mag', t, tp[0], tp[1], A('start', 'end') as any, 1 - leaving) : '';   // beside the disc, never on it
  return K.bubble({ src, r1: R1, c: B.c, r2: B.r, acc: accent('signal'), inner: () => fibreView(B.c, B.r, t, f) }, t - t0, leaving) + tag;
}
/** a label on the magnified fibre: the plate right of the bubble (16:9) or left of it (9:16), the leader straight out */
function magLabel(b: Clock, id: string, t: number, p: number[], dy = 0, op = 1) {
  const B = BUB();
  return K.label(b, id, t, p, A([B.c[0] + B.r + 46, p[1] + dy], [B.c[0] - B.r - 40, p[1] + dy]), A('start', 'end') as any, op);
}
/** a quantity on the magnified fibre (keeps its case: µm): a dimension bar across a band, a hairline to the plate */
function magDim(b: Clock, id: string, t: number, xr: number, h: number, py: number) {
  if (!has(b, id)) return '';
  const B = BUB(), op = b.op(id, t), side = A(1, -1);
  if (op <= .003) return '';
  const x = B.c[0] + side * xr * B.r, y0 = B.c[1] - h * B.r, y1 = B.c[1] + h * B.r, m = page().muted, tk = 9;
  let s = `<g${K.opAttr(op)}><path d="M${f1(x)} ${f1(y0)}L${f1(x)} ${f1(y1)}M${f1(x - tk)} ${f1(y0)}L${f1(x + tk)} ${f1(y0)}M${f1(x - tk)} ${f1(y1)}L${f1(x + tk)} ${f1(y1)}" stroke="${m}" stroke-width="2.2" fill="none"/></g>`;
  const q = [B.c[0] + side * (B.r + A(46, 70)), py], from = [x, py];
  s += K.hair(from, [q[0] - side * 2, q[1]], op, id) + K.qtyItem(b, id, t, q[0], q[1], A('start', 'end') as any);
  return s;
}

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const C = {
  /** the whole block: both shores, the cable, the repeater */
  wide: () => A(cam(19, [0, 0, 0], 820, 640), cam(15, [0, 0, 0], 520, 1060)),
  /** the laser shore, close: the building, its data line, the laser unit, the cable leaving */
  tx: () => A(cam(62, [-26.5, 0, HL + .5], 760, 560), cam(56, [-26.5, 0, HL + .5], 460, 980)),
  /** the cut face, close; room for the magnifier */
  sect: () => A(cam(340, [UC, 0, RC], 560, 620), cam(250, [UC, 0, RC], 800, 1290)),
  /** the first half: the laser shore to the repeater */
  half: () => A(cam(40, [-12, 0, 2.5], 820, 600), cam(30, [-12, 0, 2.5], 520, 1000)),
  /** the repeater */
  rep: () => A(cam(78, [0, 0, RC], 820, 600), cam(70, [0, 0, RC], 460, 1000)),
  /** the repeater, closer: opened */
  amp: () => A(cam(130, [0, 0, RC], 680, 660), cam(105, [-.3, 0, RC], 470, 980)),
  /** the far shore: the receiver */
  rx: () => A(cam(62, [26.5, 0, HL + .5], 1180, 600), cam(56, [26.5, 0, HL + .5], 560, 980)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
const P = (c: Cam, q: V3) => scr(c, q) as [number, number];

/* ---------- the tags, carried from the first beat to the end (16:9 bottom left, 9:16 bottom left, two rows) ---------- */
const SCH = { id: 'sch', text: 'SCHEMATIC · SLOWED · INFRARED SHOWN', phase: 'reveal' as const, at: .3, until: 'keep' as const };   // one tag: two carried tags reappear together after a move (QA text-gap)
const IRS = { id: 'irs', text: 'SLOWED · INFRARED DRAWN VISIBLE', phase: 'reveal' as const, at: 1.7, until: 'keep' as const };   // 1.4 s after SCHEMATIC and .7 s after MAGNIFIED, so no two texts arrive together
const TAGS = [SCH];
function tags(b: Clock, t: number) {
  if (t >= b.b) return '';
  let s = '';
  if (has(b, 'sch')) { const p = A([K.FR.safe.x0 + 4, 930], [K.FR.safe.x0 + 4, 1408]); s += K.tagItem(b, 'sch', t, p[0], p[1], 'start'); }
  if (has(b, 'irs')) { const p = A([K.FR.safe.x0 + 4, 876], [K.FR.safe.x0 + 4, 1468]); s += K.tagItem(b, 'irs', t, p[0], p[1], 'start'); }
  return s;
}
/** the cut is opened in the cable beat and stays open */
const OPENED = new Set(['site', 'laser']);
const openOf = (b: Clock, t: number) => (OPENED.has(b.id) ? 0 : b.id === 'cable' ? b.reveal(t) : 1);
/** the bubble beats' caption: 16:9 under the bubble, 9:16 the top band, its leader from the bubble's rim */
const magCap = () => { const B = BUB(); return A(capH([B.c[0], B.c[1] + B.r], 'down', { y: B.c[1] + B.r + 52 }), capV([B.c[0], B.c[1] - B.r], 'top')); };
/** the repeater beats' caption: 16:9 above the cable to the upper right, its leader up from the housing's top; 9:16 the top band */
const ampCap = (c: Cam) => { const an = P(c, [RL * .7, 0, RC + RR]); return A(capH(an, 'up', { gap: 150, shift: 300 }), capV(P(c, [RL * .4, 0, RC + RR]), 'top')); };
/** the floor-run anchor for captions on the cable (still) */
const onCable = (c: Cam, u: number): [number, number] => P(c, [u, 0, RC * 2.1]);
const MAG = (until: 'keep' | 'read' = 'keep') => ({ id: 'mag', text: 'MAGNIFIED', phase: 'reveal' as const, at: 1.0, until });

/* ================= the beat library ================= */
const beats: Record<string, BeatDef> = {
  /* 01 the cable across the sea floor, shore to shore, pulses of light riding it */
  site: {
    acc: 'signal', text: 'Nearly all data between continents crosses the sea floor as flashes of light in hair-thin glass fibres.',
    shot: C.wide,
    items: [...TAGS],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { open: 0, str: REST + (1 - REST) * b.live(t), bits: 1 };
      const an = onCable(c, 6);
      return { level: 'L1', cam: c, ws, over: tags(b, t), cap: A(capH(an, 'up', { gap: 210, shift: 120 }), capV(P(c, [4, 0, RC * 2]), 'top')) };
    },
  },
  /* 02 the laser: the bits switch it on and off */
  laser: {
    acc: 'signal', text: 'In the simplest form, bits switch a shore laser on and off: pulses of invisible infrared light.',
    short: 'In the simplest form, bits switch a shore laser on and off: pulses of invisible infrared light.',
    shot: C.tx,
    items: [...TAGS, { id: 'bits', text: 'BITS', at: 1.4 }, { id: 'laser', text: 'LASER', at: 2.9 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { open: 0, str: 1, bits: 1, lit: b.capUp(t) && t > (has(b, 'laser') ? b.at('laser') - .4 : b.textAt) ? 'tx' : undefined };
      let over = tags(b, t);
      const dp = P(c, [-28.4, 0, DLW]);
      over += K.label(b, 'bits', t, dp, A([dp[0] - 40, dp[1] - 150], [dp[0] + 40, dp[1] - 160]), 'middle');
      const lp = P(c, [TXA + .7, .7, HL + .5]);
      over += K.label(b, 'laser', t, lp, A([lp[0] - 30, lp[1] + 170], [lp[0] - 10, lp[1] + 170]), 'middle');
      const an = P(c, [TXB, 0, HL + RC]);
      return { level: 'L1', cam: c, ws, over, cap: A(capH(an, 'right', { gap: 330, shift: -60 }), capV(P(c, [TXB + 1.2, 0, HL + RC * 2]), 'top')) };
    },
  },
  /* 03 the cable cut open: its layers as rings */
  cable: {
    acc: 'structure', text: 'Near shore, cut it open: steel armour, insulation, a copper layer that carries power, and a tube of fibres.',
    short: 'Near shore, cut it open: steel armour, insulation, copper that carries power, and a tube of fibres.',
    shot: C.sect, reveal: 1.2,
    items: [...TAGS, { id: 'arm', text: 'ARMOUR WIRES', at: 1.4 }, { id: 'ins', text: 'INSULATION', at: 2.9 }, { id: 'cu', text: 'COPPER LAYER', at: 4.4 }, { id: 'tube', text: 'FIBRE TUBE', at: 5.9 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { open: openOf(b, t), str: REST };
      const L = (id: string, nx?: string) => has(b, id) && t > b.at(id) - .4 && (!nx || !has(b, nx) || t < b.at(nx) - .4) && t < b.readEnd;
      ws.lit = L('arm', 'ins') ? 'armour' : L('ins', 'cu') ? 'ins' : L('cu', 'tube') ? 'copper' : L('tube') ? 'tube' : undefined;
      let over = tags(b, t);
      const ring = (r: number, a: number) => P(c, [UC + .01, r * RC * Math.cos(a), RC + r * RC * Math.sin(a)]);
      const px = A(c.sx - 330, 640), ys = A([c.sy - 200, c.sy - 80, c.sy + 40, c.sy + 160], [c.sy - 290, c.sy - 190, c.sy - 90, c.sy + 10]);
      const pa = ring(.85, A(.55, 1.3)), pi = ring(.63, A(-.2, .8)), pc = ring(.51, A(-.75, .3)), pt = ring(.26, A(-1.25, -.3));
      const lab = (id: string, p: number[], y: number) => K.label(b, id, t, p, [px, y], 'end');
      over += lab('arm', pa, ys[0]) + lab('ins', pi, ys[1]) + lab('cu', pc, ys[2]) + lab('tube', pt, ys[3]);
      const an = ring(.9, A(.9, 1.4));
      return { level: 'L1', cam: c, ws, over, cap: A(capH(an, 'right', { x: 760, shift: -120 }), capV(ring(.95, Math.PI / 2 + .3), 'top')) };   // 16:9: the plate clears the ring (frame review, 22 Oct)
    },
  },
  /* 04 one fibre, magnified: a glass core inside glass cladding */
  fibre: {
    acc: 'signal', text: 'Each fibre is a glass core inside glass cladding that slows light slightly less.',
    shot: C.sect, reveal: 1.2, push: 0,
    items: [...TAGS, MAG(), { id: 'core', text: 'CORE: 9-15 µm', at: 1.4 }, { id: 'clad', text: 'CLADDING: 125 µm', at: 2.9 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { open: 1, str: REST, lit: 'fibre' };
      const lc = has(b, 'core') && t > b.at('core') - .4 && t < (has(b, 'clad') ? b.at('clad') - .4 : b.readEnd), lk = has(b, 'clad') && t > b.at('clad') - .4 && t < b.readEnd;
      const B = BUB();
      const leave = cardAfter(b) ? b.unreveal(t, .8) : 0;
      let over = tags(b, t) + magBubble(b, t, c, b.revealStart, leave, { ray: REST, litCore: lc, litClad: lk });
      over += magDim(b, 'core', t, .38, HK, B.c[1]);
      over += magDim(b, 'clad', t, .66, HC, B.c[1] + HC * B.r - A(40, 18));
      return { level: 'L1', cam: c, ws, over, cap: magCap() };
    },
  },
  /* 05 total internal reflection: a shallow ray bounces along the core */
  reflect: {
    acc: 'signal', text: 'Light meeting the cladding at a shallow angle reflects back into the core every time: no mirror coating needed.',
    short: 'Light meeting the cladding at a shallow angle reflects back into the core, with no mirror coating.',
    shot: C.sect, push: 0,
    items: [...TAGS, { ...MAG(), at: 2.0 }, { id: 'tir', text: 'TOTAL INTERNAL REFLECTION', at: 1.4 }],   // MAGNIFIED a second after the carried tag returns from the dive (QA text-gap-measured)
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { open: 1, str: REST, lit: 'fibre' };
      const B = BUB();
      let over = tags(b, t) + magBubble(b, t, c, cardBefore(b) ? b.a + .1 : -99, 0, { ray: REST + (1 - REST) * b.live(t) });
      const P0 = zig(B.c[0], B.c[1], B.r, -1.05, TRAP.y0, TRAP.a, 1.05), hits = P0.slice(1, -1), hit = FR9() ? hits.find(p => p[1] > B.c[1]) || hits[0] : hits[hits.length - 1];
      over += K.label(b, 'tir', t, hit, A([B.c[0] + B.r + 46, hit[1] + 120], [58, 1280]), 'start');
      return { level: 'L1', cam: c, ws, over, cap: magCap() };
    },
  },
  /* 06 too steep: the ray escapes; the critical angle */
  leak: {
    acc: 'signal', text: 'Too steep, and the light escapes into the cladding: only rays nearly parallel to the core stay trapped.',
    short: 'Too steep, and the light escapes: only rays nearly parallel to the core stay trapped.',
    shot: C.sect, push: 0,
    items: [...TAGS, MAG('read'), { id: 'crit', text: 'CRITICAL ANGLE', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { open: 1, str: REST, lit: 'fibre' };
      const B = BUB(), leave = b.unreveal(t, .8), h = leakHit(), H = [B.c[0] + h.x * B.r, B.c[1] + h.y * B.r];
      let over = tags(b, t) + magBubble(b, t, c, -99, leave, { ray: REST, leak: b.live(t, .6) });
      const am = Math.PI / 2 + CRIT / 2, ap = [H[0] + Math.cos(am) * .2 * B.r, H[1] + Math.sin(am) * .2 * B.r];
      over += K.label(b, 'crit', t, ap, A([B.c[0] + B.r + 46, ap[1] + 150], [58, 1280]), 'start', 1 - leave);
      return { level: 'L1', cam: c, ws, over, cap: magCap() };
    },
  },
  /* 07 fading: the glass absorbs and scatters a little; a burst of pulses grows faint before the repeater (ACTION) */
  fade: {
    acc: 'signal', text: 'Glass absorbs and scatters a little light: subsea fibre loses about 4% per kilometre, so the pulses fade.',
    short: 'Glass absorbs and scatters a little light: subsea fibre loses about 4% per kilometre, so the pulses fade.',
    shot: C.half,
    items: [...TAGS, { id: 'strong', text: 'BRIGHT', at: 1.4 }, { id: 'faint', text: 'FAINT', at: 10.6 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { open: 1, str: REST };
      let over = tags(b, t);
      const sp = P(c, atS(CUM[1] + 2.2)), fp = P(c, [-RL - RT - 1.2, 0, RC * 1.6]);
      over += K.label(b, 'strong', t, sp, A([sp[0] - 60, sp[1] + 150], [sp[0] - 50, sp[1] + 160]), 'end');
      if (has(b, 'faint')) over += K.label(b, 'faint', t, fp, A([fp[0] + 40, fp[1] - 160], [fp[0] - 40, fp[1] + 150]), A('start', 'middle') as any);
      const an = onCable(c, -14);
      return { level: 'L1', cam: c, ws, over, cap: A(capH(an, 'up', { gap: 250, shift: 200 }), capV(P(c, [-15, 0, RC * 2]), 'top')) };
    },
  },
  /* 08 the repeater on the sea floor */
  repeater: {
    acc: 'signal', text: 'So roughly every 70-100 km, a repeater on the seabed boosts the light.',
    shot: C.rep,
    items: [...TAGS, { id: 'rep', text: 'REPEATER', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { open: 1, str: REST + (1 - REST) * b.live(t), lit: b.capUp(t) ? 'rep' : undefined };
      let over = tags(b, t);
      const rp = P(c, [-.6, 0, RC + RR]);
      over += K.label(b, 'rep', t, rp, A([rp[0] - 60, rp[1] - 170], [rp[0] - 40, rp[1] - 170]), 'end');
      const an = P(c, [RL * .65, 0, RC]);   // on the repeater's body, not the seabed beside it
      return { level: 'L1', cam: c, ws, over, cap: A(capH(an, 'right', { gap: 120, shift: -170 }), capV(P(c, [RL * .5, 0, RC + RR]), 'top')) };
    },
  },
  /* 09 inside the repeater: the pump laser, the doped fibre; a burst enters faint and leaves bright (ACTION) */
  amplify: {
    acc: 'signal', text: 'Inside, a pump laser energises erbium-laced fibre; the passing signal makes it release matching light, without becoming electricity.',
    short: 'Roughly every 70-100 km, a repeater\'s pump laser energises erbium-laced fibre; the passing signal makes it release matching light.',
    shot: C.amp, reveal: 1.0,
    items: [...TAGS, { id: 'pump', text: 'PUMP LASER', at: 1.4 }, { id: 'coil', text: 'DOPED FIBRE', at: 2.9 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { open: 1, str: REST, rep: b.reveal(t) * (1 - b.unreveal(t, .8)) };
      ws.lit = has(b, 'pump') && t > b.at('pump') - .4 && t < (has(b, 'coil') ? b.at('coil') - .4 : b.readEnd) ? 'pump' : has(b, 'coil') && t > b.at('coil') - .4 && t < b.readEnd ? 'coil' : undefined;
      let over = tags(b, t);
      const pp = P(c, [-1.62, -.35, RC - RR + .35]);
      over += K.label(b, 'pump', t, pp, A([pp[0] - 160, pp[1] + 120], [pp[0] - 30, pp[1] + 170]), 'end');
      const cp = P(c, [.9, 0, A(RC + CR + .02, RC - CR - .02)]);
      over += K.label(b, 'coil', t, cp, A([cp[0] - 60, cp[1] - 200], [cp[0] + 40, cp[1] + 230]), A('end', 'start') as any);
      return { level: 'L1', cam: c, ws, over, cap: ampCap(c) };
    },
  },
  /* 10 the power feed: current from the shore station along the copper sleeve to every repeater */
  power: {
    acc: 'power', text: 'Shore stations push about 1 amp, at around 10,000 volts, along the copper to power every repeater.',
    shot: C.half,
    items: [...TAGS, { id: 'feed', text: 'POWER FEED', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { open: 1, str: REST, power: b.live(t, .6), lit: b.capUp(t) ? 'copper' : undefined };
      let over = tags(b, t);
      const fp = P(c, atS(1.1));   // on the cable where the current leaves the station
      over += K.label(b, 'feed', t, fp, A([fp[0] - 80, fp[1] + 170], [fp[0] - 60, fp[1] + 180]), 'end');
      const an = onCable(c, -14);
      return { level: 'L1', cam: c, ws, over, cap: A(capH(an, 'up', { gap: 250, shift: 200 }), capV(P(c, [-15, 0, RC * 2]), 'top')) };
    },
  },
  /* 11 many wavelengths share one fibre: lanes of pulses told apart by their dash pattern */
  lanes: {
    acc: 'signal', text: 'Dozens of wavelengths share one fibre, all boosted together; a planned cable puts two cores in each fibre.',
    shot: C.sect, reveal: 1.2, push: 0,
    items: [...TAGS, MAG('read'), { id: 'wl', text: 'WAVELENGTHS', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { open: 1, str: REST, lit: 'fibre' };
      const B = BUB(), leave = b.unreveal(t, .8);
      let over = tags(b, t) + magBubble(b, t, c, b.revealStart, leave, { lanes: b.live(t, .6) * (1 - leave) + 0 });
      const lp = [B.c[0] + A(.5, -.5) * B.r, B.c[1] - .66 * HK * B.r];
      over += K.label(b, 'wl', t, lp, A([B.c[0] + B.r + 46, lp[1] - 60], [58, 1280]), 'start', 1 - leave);
      return { level: 'L1', cam: c, ws, over, cap: magCap() };
    },
  },
  /* 12 the far shore: a light sensor turns the flashes back into bits */
  arrive: {
    acc: 'signal', text: 'At the far shore, a light sensor turns pulses back into bits; 7,000 km of glass took them about 0.035 seconds.',
    short: 'At the far shore, a light sensor turns pulses back into bits; 7,000 km of glass took them about 0.035 seconds.',
    shot: C.rx,
    items: [...TAGS, { id: 'sensor', text: 'LIGHT SENSOR', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { open: 1, str: REST + (1 - REST) * b.live(t), bits: 1, lit: b.capUp(t) ? 'rx' : undefined };
      let over = tags(b, t);
      const rp = P(c, [RXA + .7, .7, HL + .5]);
      over += K.label(b, 'sensor', t, rp, A([rp[0] + 20, rp[1] + 170], [rp[0] + 10, rp[1] + 170]), 'middle');
      const an = P(c, [RXA, 0, HL + RC]);
      return { level: 'L1', cam: c, ws, over, cap: A(capH(an, 'left', { gap: 300, shift: -60 }), capV(P(c, [RXA - 1.2, 0, HL + RC * 2]), 'top')) };
    },
  },
  /* recap (long cut): each line reopens its part */
  'r-trap': {
    acc: 'signal', text: 'Glass traps the light: shallow rays reflect back into the core.',
    shot: C.sect, push: 0, reveal: 1.0,
    items: [...TAGS, MAG('read')],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { open: 1, str: REST, lit: 'fibre' }, leave = b.unreveal(t, .8);
      return { level: 'L1', cam: c, ws, over: tags(b, t) + magBubble(b, t, c, b.revealStart, leave, { ray: lerp(REST, 1, b.live(t, .6)) * (1 - leave) }), cap: magCap() };
    },
  },
  'r-boost': {
    acc: 'signal', text: 'Powered from the shore, repeaters boost the fading pulses.',
    shot: C.amp, push: 0, reveal: .8,
    items: [...TAGS],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { open: 1, str: REST, rep: b.reveal(t) * (1 - b.unreveal(t, .8)), power: b.live(t, .6) * (1 - b.unreveal(t, .8)), lit: b.capUp(t) ? 'coil' : undefined };
      return { level: 'L1', cam: c, ws, over: tags(b, t), cap: ampCap(c) };
    },
  },
  'r-lanes': {
    acc: 'signal', text: 'Dozens of wavelengths share a fibre without mixing.',
    shot: C.sect, push: 0,
    items: [...TAGS, MAG('read')],
    view: (b, t) => {
      // the magnifier reopens on the fibre once the camera is at rest: the lanes of pulses running in the core
      const c = b.cam(t), ws: WS = { open: 1, str: REST, lit: 'fibre' }, leave = b.unreveal(t, .8);
      return { level: 'L1', cam: c, ws, over: tags(b, t) + magBubble(b, t, c, b.moveEnd, leave, { lanes: b.live(t, .6) * (1 - leave) }), cap: magCap() };
    },
  },
  /* the final hold: the last picture kept, the light running */
  hold: {
    acc: 'signal', text: '', shot: C.wide, holdCam: true, items: [...TAGS],
    view: (b, t) => ({ level: 'L1', cam: b.cam(t), ws: { open: 1, str: 1, bits: 1 }, over: tags(b, t) }),
  },
};

const world: K.World = { slug: 'fibre-optics', title: 'How a fibre cable carries *light*', beats, draw, setup };
export default world;
