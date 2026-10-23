/* How your phone knows the time: ONE world, opened in place, and its beat library (SCHEMATIC, NOT TO SCALE).
 * Level L1: a plinth (the stage tile, 14 x 14 m) holding the chain that hands the time to a phone, as small dioramas
 * (open rooms: a floor and two back walls). Back left, a TIME LAB: an atomic clock (a caesium beam tube on a bench:
 * an oven, a microwave cavity, a detector), a row of clock cubes on the back wall wired to one AVERAGE node (the world's
 * time scale, UTC), and a seconds counter. Back centre, a TIME SERVER (a rack) fed by a cable from the lab; right, a
 * PHONE MAST, cabled from the server, that always broadcasts (rings). Front, a BEDROOM: a bedside table with the PHONE on
 * a stand (its screen a seven-segment display drawn as shapes, never text) and an analogue WALL CLOCK on the back wall.
 * Packets (dots) carry the phone's question to the server and the reply back (SLOWED: the real round trip takes
 * hundredths of a second). A MAGNIFIER BUBBLE opens the cavity (caesium atoms crossing the microwaves: hollow dots that
 * flip to filled) and the phone (its quartz crystal ringing, SLOWED; the drift and the sync; the UTC count, the offset
 * and the screen). The display and the wall clock change only at the beat's ACTION (the hour falling back). Every
 * motion is a pure function of the beat clock and the setup() schedule. Every number on screen is an item's or a
 * caption's text (script.md sources each). long.ts and short.ts pick beats from this library. */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A, seg, clamp, inOut, lerp, f1, col, live, accent, page, SW } = K;
const pathEl = K.path;
/** a cut may leave an item out of a beat (BeatRef items): draw it only when it is scheduled */
const has = (b: Clock, id: string) => !!b.items[id];
const TAU = Math.PI * 2;
const frac = (x: number) => ((x % 1) + 1) % 1;

/* ================= the world (1 u = 1 m, SCHEMATIC) ================= */
const PL = 7, PT = .9;                                           // the plinth: half-size, thickness
const LAB = { u0: -6.8, u1: -1.6, v0: .2, v1: 6.6, h: 2.8 };     // the lab's room
const WT = .14;                                                  // a wall's thickness
const BEN = { u0: -5.0, u1: -3.8, v0: 1.0, v1: 6.0, h: .9 };     // the bench
const TU = -4.4, TW = 1.25, TV0 = 1.55, TV1 = 5.55, TR = .2;     // the caesium tube (along v)
const CAV = 3.55;                                                // the microwave cavity's centre (v)
const ENS = [1.5, 2.4, 3.3, 4.2, 5.1, 6.0];                      // the clock cubes on the back wall (v)
const EU = LAB.u0 + WT + .3, EW = 1.75;                          // the cubes' u and their shelf height
const NODE: V3 = [EU, .75, 2.55];                                // where the clocks are averaged
const CTR = { u0: -4.6, u1: -2.3, w0: 2.15, w1: 2.65 };          // the seconds counter on the lab's right wall (v = v0 + WT)
const SRV = { u0: -6.1, v0: -6.1, s: 1.4, h: 2.6 };              // the time server's rack
const MST: V3 = [3.4, -5.4, 0], MH = 6.2;                        // the mast's base, its height
const ROOM = { u0: .8, u1: 6.8, v0: .8, v1: 6.8, h: 2.7 };       // the bedroom
const TAB = { u0: 2.0, u1: 3.2, v0: ROOM.v0 + WT, v1: 2.0, h: .7 };
const PHN = { u0: 2.3, u1: 2.9, v: 1.62, w0: .82, w1: 1.92 };    // the phone on its stand (screen on the +v face)
const WCL: V3 = [5.0, ROOM.v0 + WT + .02, 2.0], WCR = .46;       // the wall clock on the back wall

/* ---------- paths (world) ---------- */
/** the reference: the node down the lab's corner, out under the wall, to the server */
const P_LAB: V3[] = [NODE, [EU, .75, .1], [-5.5, .75, .06], [-5.5, -4.7, .06], [-5.5, -4.7, .4]];
/** server to mast: along the back of the plinth */
const P_SM: V3[] = [[SRV.u0 + SRV.s, -5.4, .4], [SRV.u0 + SRV.s + .1, -5.4, .06], [MST[0] - .7, -5.4, .06], [MST[0] - .7, -5.4, .3]];
const MTOP: V3 = [MST[0], MST[1], MH - .7];
const PHTOP: V3 = [(PHN.u0 + PHN.u1) / 2, PHN.v, PHN.w1 + .02];
/** a packet's way out: the phone, up to the mast's antennas, down the mast, along the cable to the server */
const P_OUT: V3[] = [PHTOP, MTOP, [MST[0] - .2, MST[1], .5], [MST[0] - .7, -5.4, .3], [MST[0] - .7, -5.4, .06], [SRV.u0 + SRV.s + .1, -5.4, .06], [SRV.u0 + SRV.s, -5.4, .4]];
const P_BACK: V3[] = P_OUT.slice().reverse();
const plen3 = (ps: V3[]) => { let L = 0; for (let i = 1; i < ps.length; i++) L += K.len3(K.sub(ps[i], ps[i - 1])); return L; };
/** the round trip (SLOWED): out, a pause at the server, back, a pause at the phone (s) */
const TOUT = 1.9, TSRV = .35, TIDLE = .9, TRIP = 2 * TOUT + TSRV + TIDLE;

/* ================= physics keyed to the cut (setup) ================= */
type Key = { t: number; v: number };
const keyed = (keys: Key[], t: number) => {
  if (t <= keys[0].t) return keys[0].v;
  for (let i = 1; i < keys.length; i++) if (t < keys[i].t) { const a = keys[i - 1], b = keys[i]; return lerp(a.v, b.v, inOut(seg(t, a.t, b.t))); }
  return keys[keys.length - 1].v;
};
/** HR the hour (0: 1:59 on the phone and the wall, 00:59 UTC; 1: the phone 1:00, the wall 2:00, 01:00 UTC),
 *  DR the quartz drift (0..1 of the gauge) */
let HRK: Key[] = [{ t: 0, v: 0 }], DRK: Key[] = [{ t: 0, v: 0 }];
let ACT: Record<string, [number, number]> = {};
/** the packet clock: the phase of the round trip is (t - T0) / TRIP */
let T0 = 0;
/** when the rule beat's hour falls back: the lab's readout reaches 00:59:59 there (SLOWED) and rolls on to 01:00:00 */
let TFLIP = 1e9;
const hrK = (t: number) => keyed(HRK, t), drK = (t: number) => keyed(DRK, t);
const inAct = (id: string, t: number) => !!ACT[id] && t >= ACT[id][0] - .05 && t <= ACT[id][1] + .05;
const lastItem = (b: Clock) => Math.max(b.textAt, ...Object.values(b.items).filter(i => !i.carried && i.def.phase !== 'reveal').map(i => i.at));

function setup(T: Timeline) {
  const HR: Key[] = [{ t: 0, v: 0 }], DR: Key[] = [{ t: 0, v: 0 }];
  const step = (ks: Key[], t0: number, v: number, d = .08) => { const last = ks[ks.length - 1], a = Math.max(t0, last.t); ks.push({ t: a, v: last.v }, { t: a + d, v }); };
  const to = (ks: Key[], t0: number, t1: number, v: number) => { const last = ks[ks.length - 1], a = Math.max(t0, last.t); ks.push({ t: a, v: last.v }, { t: Math.max(t1, a + .05), v }); };
  ACT = {}; T0 = 0;
  let first = true;
  for (const b of T.beats) {
    switch (b.id) {
      case 'hook': { const f = lastItem(b) + 1.2; ACT.hook = [f, f + .9]; step(HR, f + .3, 1); break; }
      case 'rule': { const f = b.typedAt + 1.0; ACT.rule = [f, f + .9]; step(HR, f + .3, 1); break; }   // OFFSET 0 is labelled after the flip
      case 'drift': {
        // the quartz runs fast (the needle creeps), then a reply arrives and the phone corrects (the needle snaps home)
        const d0 = lastItem(b) + 1.2, d1 = Math.max(d0 + 3.4, b.readEnd - 1.6); ACT.drift = [d0, d1 + .6];
        to(DR, d0, d1, .8); to(DR, d1 + .05, d1 + .5, 0);
        break;
      }
      case 'ask': case 'delay': if (!T0) T0 = b.settleEnd + .4; break;
    }
    // after the hook the story goes back to the minute before the change (the camera has left the bedroom)
    if (!first && HR[HR.length - 1].v > .5 && b.id !== 'wall' && b.id !== 'hold' && !b.id.startsWith('r-') && !ACT.rule) step(HR, b.a + .2, 0, .05);
    first = false;
  }
  HRK = HR; DRK = DR; TFLIP = ACT.rule ? ACT.rule[0] + .3 : T.DURATION + 1;
}

/* ================= colours (roles and tokens only) ================= */
/** the first candidate that keeps `min` contrast against every background it crosses (a margin over 3:1) */
function pick(cands: string[], bgs: string[], min = 3.4) {
  const ok = cands.filter(c => c && c.startsWith('#'));
  for (const c of ok) if (bgs.every(b => K.contrast(c, b) >= min)) return c;
  const worst = (c: string) => Math.min(...bgs.map(b => K.contrast(c, b)));
  return ok.reduce((a, b) => (worst(b) > worst(a) ? b : a));
}
/** the phone's screen (dark glass) and its digits */
const GLASS = () => col('structure', 'shade', 'lit');
const DIG = () => pick([live('signal'), col('signal', 'card'), page().ink, page().bg], [GLASS()], 3.6);
/** a packet, a tick: drawn on a halo of the page colour, so it keeps 3:1 on any face it crosses */
const PKT = () => pick([live('signal'), page().ink], [page().bg]);
const TICK = () => pick([live('power'), page().ink], [page().bg]);

/* ================= seven-segment digits (shapes, not text) ================= */
const SEGS: Record<string, string> = { '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg' };
/** draw `str` (digits and ':') in a local frame (x right, y down; one digit is w wide and 2w tall) mapped to the screen
 *  by `m`; lit segments in `on`, the unlit ones faint */
function seg7(str: string, m: (x: number, y: number) => number[], w: number, on: string, off: string, op = 1) {
  const th = w * .2, h = w, gap = w * .45;
  const R = (x0: number, y0: number, x1: number, y1: number) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(p => m(p[0], p[1]));
  let s = '', x = 0;
  for (const ch of str) {
    if (ch === ':') {
      const cw = w * .35;
      [h * .65, h * 1.35].forEach(y => { s += pathEl(R(x + cw * .25, y - th * .55, x + cw * .25 + th * 1.1, y + th * .55), 'none', 1, { close: true, fill: on, fop: op }); });
      x += cw + gap * .4; continue;
    }
    const S = SEGS[ch] || '';
    const seg = (k: string) => {
      switch (k) {
        case 'a': return R(x + th, 0, x + w - th, th);
        case 'b': return R(x + w - th, th * .6, x + w, h - th * .2);
        case 'c': return R(x + w - th, h + th * .2, x + w, 2 * h - th * .6);
        case 'd': return R(x + th, 2 * h - th, x + w - th, 2 * h);
        case 'e': return R(x, h + th * .2, x + th, 2 * h - th * .6);
        case 'f': return R(x, th * .6, x + th, h - th * .2);
        default: return R(x + th, h - th / 2, x + w - th, h + th / 2);
      }
    };
    for (const k of 'abcdefg') s += pathEl(seg(k), 'none', 1, { close: true, fill: S.includes(k) ? on : off, fop: (S.includes(k) ? 1 : .1) * op });
    x += w + gap;
  }
  return s;
}
/** the width of `str` in the local frame */
const seg7W = (str: string, w: number) => { let x = 0; for (const ch of str) x += ch === ':' ? w * .35 + w * .45 * .4 : w * 1.45; return x - w * .45; };

/* ================= the rooms ================= */
function room(c: Cam, R: { u0: number; u1: number; v0: number; v1: number; h: number }, role: string, lit: boolean) {
  let s = K.em(K.box(R.u0, R.v0, 0, WT, R.v1 - R.v0, R.h, { top: 'face' }), c, role, lit ? 'lit' : 'normal');
  s += K.em(K.box(R.u0 + WT, R.v0, 0, R.u1 - R.u0 - WT, WT, R.h, { top: 'face' }), c, role, lit ? 'lit' : 'normal');
  s += K.em(K.box(R.u0 + WT, R.v0 + WT, 0, R.u1 - R.u0 - WT, R.v1 - R.v0 - WT, .06, { top: 'face' }), c, 'ground', 'normal');
  return s;
}

type WS = { lit?: string; labs?: number; trip?: number; rt?: number; hot?: string };

/** the lab: the bench, the caesium tube, the cavity, the atoms, the clock cubes and their wires, the counter */
function lab(c: Cam, t: number, ws: WS) {
  const S = (q: V3) => scr(c, q), PG = page(), L = (k: string) => (ws.lit === k || ws.lit === 'lab' ? 'lit' : 'normal');
  let s = room(c, LAB, 'structure', false);
  // the clock cubes on a shelf on the back-left wall, wired up to a rail and along it to the node
  s += K.em(K.box(LAB.u0 + WT, ENS[0] - .5, EW - .1, .7, ENS[ENS.length - 1] - ENS[0] + 1, .1, { top: 'face' }), c, 'structure');
  ENS.forEach(v => { s += K.em(K.box(EU - .25, v - .25, EW, .5, .5, .5, { top: 'face' }), c, 'power', L('ens')); });
  const rail: V3[] = [[EU, ENS[ENS.length - 1], 2.55], NODE];
  s += pathEl(rail.map(S), col('structure', 'stroke'), 2.4 * SW);
  ENS.forEach(v => { s += pathEl([S([EU, v, EW + .5]), S([EU, v, 2.55])], col('structure', 'stroke'), 1.6 * SW); });
  // the node: a ring that glows on every tick
  const tk = frac(t), np = S(NODE);
  s += `<circle cx="${f1(np[0])}" cy="${f1(np[1])}" r="${f1(Math.max(6, c.k * .14))}" fill="${PG.surface}" stroke="${accent('power')}" stroke-width="${f1(2.2 * SW)}"/>`;
  s += `<circle cx="${f1(np[0])}" cy="${f1(np[1])}" r="${f1(Math.max(3, c.k * .07))}" fill="${TICK()}" opacity="${(.45 + .55 * (1 - tk)).toFixed(3)}"/>`;
  // the bench and the tube
  s += K.em(K.box(BEN.u0, BEN.v0, 0, BEN.u1 - BEN.u0, BEN.v1 - BEN.v0, BEN.h, { top: 'face' }), c, 'structure');
  s += K.em(K.box(TU - .3, TV0 - .55, BEN.h, .6, .5, .7, { top: 'face' }), c, 'power', L('tube'));             // the oven
  s += K.em(K.box(TU - .3, TV1 + .02, BEN.h, .6, .45, .7, { top: 'face' }), c, 'structure', L('tube'));        // the detector
  const tube = K.cylAxis([TU, TV0 - .05, TW], [TU, TV1 + .05, TW], TR);
  s += K.em(K.glass(tube), c, 'structure', L('tube'));
  // the atoms (SLOWED): hollow from the oven, filled once flipped in the cavity
  const ac = pick([live('signal'), PG.ink], [col('structure', 'mid'), PG.bg]), rr = Math.max(1.8, c.k * .045);
  for (let i = 0; i < 16; i++) {
    const k = frac(t * .16 + i / 16), v = lerp(TV0, TV1, k), off = .09 * Math.sin(i * 2.7), p = S([TU + off, v, TW + .06 * Math.cos(i * 1.9)]);
    const flipped = v > CAV + .1 && i % 5 !== 2;
    s += flipped ? `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(rr)}" fill="${ac}"/>` : `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(rr * .8)}" fill="none" stroke="${ac}" stroke-width="${f1(Math.max(1.2, rr * .45))}"/>`;
  }
  // the cavity: a sleeve round the tube, its microwave glow breathing
  s += K.em(K.cylAxis([TU, CAV - .32, TW], [TU, CAV + .32, TW], TR + .2), c, 'signal', L('cav'));
  const cp = S([TU, CAV + .33, TW]), br = .5 + .5 * Math.sin(TAU * t / 1.1);
  s += `<circle cx="${f1(cp[0])}" cy="${f1(cp[1])}" r="${f1(c.k * (.32 + .05 * br))}" fill="${live('signal')}" opacity="${(.14 + .1 * br).toFixed(3)}"/>`;
  // the seconds counter on the right wall: UTC (00:59:ss before the change, 01:00:ss after)
  const on = pick([live('power'), PG.ink], [col('structure', 'shade', 'lit')], 3.6), vW = LAB.v0 + WT + .01;
  s += K.em([K.poly([[CTR.u0, vW, CTR.w0], [CTR.u1, vW, CTR.w0], [CTR.u1, vW, CTR.w1], [CTR.u0, vW, CTR.w1]].map(q => K.proj(q as V3)), 'shade', 'stroke', 1.2)], c, 'structure', 'lit');
  const pre = t < TFLIP, sec = pre ? Math.min(59, Math.floor(60 * t / TFLIP)) : Math.min(59, Math.floor((t - TFLIP) * .5)), str = `${pre ? '00:59' : '01:00'}:${String(sec).padStart(2, '0')}`, dw = .2, sw = seg7W(str, dw);
  const m = (x: number, y: number) => S([CTR.u0 + (CTR.u1 - CTR.u0 - sw) / 2 + x, vW + .005, CTR.w1 - .05 - y]);
  s += seg7(str, m, dw, on, on);
  if (c.k > 70) K.mark('lab-counter', on, 1, col('structure', 'shade', 'lit'));
  K.mark('atoms', ac, 1, col('structure', 'mid'));
  return s;
}
/** the other labs: dashed lines off the plinth (far away) into the node */
const FAR: V3[] = [[-9.5, 7.5, 2.55], [-10.5, 5.5, 3.0], [-9.0, 9.5, 2.2]];
/** the cables, and the ticks that run down them once a second */
function cables(c: Cam, t: number, ws: WS) {
  const S = (q: V3) => scr(c, q), PG = page();
  let s = '';
  for (const P of [P_LAB, P_SM]) s += pathEl(P.map(S), col('structure', 'shade'), 5 * SW) + pathEl(P.map(S), col('structure', 'stroke'), 1.6 * SW, { op: .8 });
  const tc = TICK(), rr = Math.max(3, c.k * .06);
  const tickOn = (P: V3[], k: number) => { const p = S(K.along(P, k)); return `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(rr + 2)}" fill="${PG.bg}"/><circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(rr)}" fill="${tc}"/>`; };
  const k1 = frac(t * .5); s += tickOn(P_LAB, k1);
  const k2 = frac(t * .5 + .5); s += tickOn(P_SM, k2);
  // the clocks' ticks along the rail to the node, and the other labs' (dashed lines off the plinth) when asked
  if (ws.labs && ws.labs > .01) {
    const far = FAR;
    far.forEach((q, i) => {
      const pts = [S(NODE), S(q)];
      s += pathEl(pts, accent('power'), 1.8 * SW, { dash: K.DASH, op: .8 * ws.labs! });
      const k = frac(t * .45 + i * .27), p = S(K.lerp3(q, NODE, k));
      s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(rr * .9)}" fill="${tc}" opacity="${(ws.labs! * Math.sin(Math.PI * k)).toFixed(3)}"/>`;
    });
  }
  ENS.forEach((v, i) => {
    const k = frac(t + i * .13);
    if (k < .7) { const p = S(K.along([[EU, v, EW + .5], [EU, v, 2.55], NODE], k / .7)); s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(rr * .7)}" fill="${tc}" opacity="${(Math.sin(Math.PI * k / .7)).toFixed(3)}"/>`; }
  });
  K.mark('tick', tc, 1, PG.bg);
  return s;
}
/** the time server: a rack with slots and blinking lights */
function server(c: Cam, t: number, ws: WS) {
  const S = (q: V3) => scr(c, q), lit = ws.lit === 'srv';
  let s = K.em(K.box(SRV.u0, SRV.v0, 0, SRV.s, SRV.s, SRV.h, { top: 'face' }), c, 'structure', lit ? 'lit' : 'normal');
  const vF = SRV.v0 + SRV.s + .005, u0 = SRV.u0 + .15, u1 = SRV.u0 + SRV.s - .15;
  for (let i = 0; i < 6; i++) {
    const w = .35 + i * .36;
    s += pathEl([S([u0, vF, w]), S([u1, vF, w])], col('structure', 'stroke'), 1.6 * SW);
    const on = frac(t * (.7 + .13 * i) + i * .31) < .5, p = S([u1 - .12, vF, w + .14]);
    s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(Math.max(2, c.k * .035))}" fill="${on ? live('signal') : col('structure', 'shade')}"/>`;
  }
  return s;
}
/** the mast: four legs, braces, three antenna panels, and its broadcast (always on) */
function mast(c: Cam, t: number, ws: WS) {
  const S = (q: V3) => scr(c, q), lit = ws.lit === 'mast';
  const leg = (sx: number, sy: number): V3[] => [[MST[0] + .62 * sx, MST[1] + .62 * sy, 0], [MST[0] + .16 * sx, MST[1] + .16 * sy, MH]];
  const st = col('structure', lit ? 'stroke' : 'stroke');
  let s = K.em(K.box(MST[0] - .8, MST[1] - .8, 0, 1.6, 1.6, .15, { top: 'face' }), c, 'structure');
  const L = [leg(-1, -1), leg(1, -1), leg(1, 1), leg(-1, 1)];
  L.forEach(l => { s += pathEl(l.map(S), st, 3 * SW); });
  for (let i = 0; i < 6; i++) {
    const a = i / 6, b2 = (i + 1) / 6;
    [[0, 1], [1, 2], [2, 3]].forEach(([p, q]) => { s += pathEl([S(K.lerp3(L[p][0], L[p][1], a)), S(K.lerp3(L[q][0], L[q][1], b2))], st, 1.4 * SW, { op: .8 }); });
  }
  [[.45, 0], [0, .45], [.32, .32]].forEach(([du, dv]) => { s += K.em(K.box(MST[0] + du - .12, MST[1] + dv - .12, MH - 1.2, .24, .24, .9, { top: 'face' }), c, 'signal', lit ? 'lit' : 'normal'); });
  s += K.rings(c, MTOP, t, { role: 'signal', op: .55, r0: .4, r1: 3.6, period: 2.4, n: 3 });
  return s;
}
/** the bedroom: the table, the phone on its stand, the bed, the wall clock */
function bedroom(c: Cam, t: number, ws: WS) {
  const S = (q: V3) => scr(c, q), PG = page(), hr = hrK(t);
  let s = room(c, ROOM, 'structure', false);
  // the bed (against the back-right wall): frame, mattress, pillow
  s += K.em(K.box(3.7, ROOM.v0 + WT, 0, 2.9, 3.3, .45, { top: 'face' }), c, 'structure');
  s += K.em(K.box(3.8, ROOM.v0 + WT + .1, .45, 2.7, 3.1, .22, { top: 'face' }), c, 'ground');
  s += K.em(K.box(4.4, ROOM.v0 + WT + .2, .67, 1.5, .6, .16, { top: 'face' }), c, 'ground', 'lit');
  // the phone's radio link (it keeps in touch with the mast): faint rings round its top, always running
  { const lc = live('signal'), ctr: V3 = [PHTOP[0], PHTOP[1], PHTOP[2] + .12];
    for (let i = 0; i < 3; i++) { const k = frac(t / 2.2 + i / 3), r = .25 + 1.45 * k; s += pathEl(K.ringFrame(ctr, [1, 0, 0], [0, 1, 0], r, 64).map(S), lc, 5 * SW, { op: .55 * (1 - k), close: true }); } }
  // the bedside table
  s += K.em(K.box(TAB.u0, TAB.v0, 0, TAB.u1 - TAB.u0, TAB.v1 - TAB.v0, TAB.h, { top: 'face' }), c, 'structure');
  // the phone on its stand: a slab, its screen on the +v face
  s += K.em(K.box(PHN.u0 + .1, PHN.v - .45, TAB.h, PHN.u1 - PHN.u0 - .2, .3, .14, { top: 'face' }), c, 'structure');
  s += K.em(K.box(PHN.u0, PHN.v - .1, PHN.w0, PHN.u1 - PHN.u0, .1, PHN.w1 - PHN.w0, { top: 'face' }), c, 'structure', ws.lit === 'phone' ? 'lit' : 'normal');
  const sc = [[PHN.u0 + .04, PHN.v + .003, PHN.w0 + .04], [PHN.u1 - .04, PHN.v + .003, PHN.w0 + .04], [PHN.u1 - .04, PHN.v + .003, PHN.w1 - .04], [PHN.u0 + .04, PHN.v + .003, PHN.w1 - .04]] as V3[];
  s += pathEl(sc.map(S), 'none', 1, { close: true, fill: GLASS() });
  const str = hr > .5 ? '1:00' : '1:59', dw = .1, sw = seg7W(str, dw), dg = DIG();
  const m = (x: number, y: number) => S([PHN.u0 + (PHN.u1 - PHN.u0 - sw) / 2 + x, PHN.v + .006, PHN.w1 - .3 - y]);
  s += seg7(str, m, dw, dg, dg);
  if (c.k > 120) K.mark('phone-digits', dg, 1, GLASS());
  // the wall clock: face, ticks, hands (1:59, then 2:00 once the hour has fallen back on the phone)
  const ring = (r: number, n = 64) => Array.from({ length: n }, (_, i) => { const a = TAU * i / n; return S([WCL[0] + r * Math.cos(a), WCL[1], WCL[2] + r * Math.sin(a)]); });
  s += pathEl(ring(WCR + .06), 'none', 1, { close: true, fill: col('structure', 'stroke') });
  s += pathEl(ring(WCR), col('structure', 'stroke'), 1.2 * SW, { close: true, fill: PG.surface });
  for (let i = 0; i < 12; i++) { const a = TAU * i / 12, q = i % 3 === 0; s += pathEl([S([WCL[0] + WCR * (q ? .6 : .78) * Math.cos(a), WCL[1], WCL[2] + WCR * (q ? .6 : .78) * Math.sin(a)]), S([WCL[0] + WCR * .93 * Math.cos(a), WCL[1], WCL[2] + WCR * .93 * Math.sin(a)])], q ? PG.ink : PG.muted, (q ? 4.2 : 1.6) * SW); }
  const mins = hr > .5 ? 120 + Math.min(1, (t % 600) / 600) * 0 : 119, ma = Math.PI / 2 - TAU * (mins % 60) / 60, ha = Math.PI / 2 - TAU * (mins / 60) / 12;
  const hand = (a: number, r: number, w: number) => pathEl([S(WCL), S([WCL[0] + r * Math.cos(a), WCL[1], WCL[2] + r * Math.sin(a)])], PG.ink, w);
  s += hand(ha, WCR * .5, Math.max(3, c.k * .05)) + hand(ma, WCR * .78, Math.max(2, c.k * .03));
  // the second hand sweeps (it keeps the wall clock alive)
  const sa = Math.PI / 2 - TAU * frac(t / 60);
  s += pathEl([S(WCL), S([WCL[0] + WCR * .85 * Math.cos(sa), WCL[1], WCL[2] + WCR * .85 * Math.sin(sa)])], accent('power'), Math.max(1.2, c.k * .012));
  K.mark('wall-hands', PG.ink, 1, PG.surface);
  return s;
}
/** the packets (SLOWED): the question out (hollow), the reply back (filled) */
function packets(c: Cam, t: number, ws: WS) {
  const op = ws.trip ?? 0;
  if (op <= .003) return '';
  const S = (q: V3) => scr(c, q), PG = page(), pc = PKT(), rr = Math.max(4, c.k * .085);
  const ph = (t - T0) / TRIP, k = frac(ph) * TRIP;
  let s = '';
  const dot = (q: V3, filled: boolean) => { const p = S(q); return `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(rr + 2.5)}" fill="${PG.bg}"${K.opAttr(op)}/>` + (filled ? `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(rr)}" fill="${pc}"${K.opAttr(op)}/>` : `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(rr * .78)}" fill="none" stroke="${pc}" stroke-width="${f1(rr * .42)}"${K.opAttr(op)}/>`); };
  // the faint route
  s += pathEl([S(PHTOP), S(MTOP)], pc, 1.4 * SW, { dash: K.DASH, op: .45 * op });
  if (k < TOUT) s += dot(K.along(P_OUT, inOut(k / TOUT)), false);
  else if (k < TOUT + TSRV) { const p = S(P_OUT[P_OUT.length - 1]); s += K.pulse(p, (k - TOUT) / TSRV, pc) + dot(P_OUT[P_OUT.length - 1], true); }
  else if (k < 2 * TOUT + TSRV) s += dot(K.along(P_BACK, inOut((k - TOUT - TSRV) / TOUT)), true);
  else s += K.pulse(S(PHTOP), (k - 2 * TOUT - TSRV) / TIDLE, pc);
  if (op >= .9) K.mark('packet', pc, 1, PG.bg);
  return s;
}

function draw(v: View, t: number) {
  const c = v.cam, ws: WS = v.ws || {};
  K.setLOD(c.k);
  let s = K.em(K.stage(-PL, -PL, PL, PL, PT), c, 'ground');
  s += server(c, t, ws) + cables(c, t, ws) + mast(c, t, ws) + lab(c, t, ws) + bedroom(c, t, ws) + packets(c, t, ws);
  K.moving('broadcast', c, [[MTOP[0] - 3, MTOP[1] - 3, MTOP[2]], [MTOP[0] + 3, MTOP[1] + 3, MTOP[2]]]);
  return s;
}

/* ================= the stopwatch (the round trip): a ring by the phone that fills while the packet is away ======== */
function stopwatch(cx: number, cy: number, R: number, t: number, op: number, half: number) {
  if (op <= .003) return '';
  const PG = page(), k = frac((t - T0) / TRIP) * TRIP, away = clamp(k / (2 * TOUT + TSRV)), fc = pick([live('signal'), PG.ink], [PG.surface]);
  let s = `<g opacity="${op.toFixed(3)}"><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R)}" fill="${PG.surface}" stroke="${accent('signal')}" stroke-width="2.4"/>`;
  s += pathEl([[cx, cy - R - 4], [cx, cy - R - 14]], accent('signal'), 5);
  for (let i = 0; i < 12; i++) { const b = TAU * i / 12; s += pathEl([[cx + R * .7 * Math.cos(b), cy + R * .7 * Math.sin(b)], [cx + R * .82 * Math.cos(b), cy + R * .82 * Math.sin(b)]], PG.muted, 2); }
  if (away > .002) s += pathEl(K.arcPts(cx, cy, R * .5, -Math.PI / 2, -Math.PI / 2 + TAU * away, 64), fc, R * .26, { op: .5 });
  if (half > .01 && away > .5) s += pathEl(K.arcPts(cx, cy, R * .5, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(away, 1) / 2, 64), fc, R * .26, { op: .9 * half });
  const a = -Math.PI / 2 + TAU * away;
  s += pathEl([[cx, cy], [cx + R * .62 * Math.cos(a), cy + R * .62 * Math.sin(a)]], PG.ink, 3.4) + `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="4" fill="${PG.ink}"/></g>`;
  if (op >= .9) K.mark('stopwatch', fc, 1, PG.surface);
  return s;
}

/* ================= the magnifier contents (screen space) ================= */
/** the cavity: atoms crossing left to right, microwaves between two plates; hollow atoms flip to filled */
function atomsIn(C: number[], R: number, t: number) {
  const PG = page(), ac = pick([live('signal'), PG.ink], [PG.surface]), wc = pick([live('power'), PG.ink], [PG.surface]);
  let s = `<circle cx="${f1(C[0])}" cy="${f1(C[1])}" r="${f1(R + 2)}" fill="${PG.surface}"/>`;
  const y0 = C[1] - R * .34, y1 = C[1] + R * .34, xL = C[0] - R * .22, xR = C[0] + R * .22;
  // the tube's walls
  s += pathEl([[C[0] - R, y0 - 8], [C[0] + R, y0 - 8]], col('structure', 'stroke'), 2.4) + pathEl([[C[0] - R, y1 + 8], [C[0] + R, y1 + 8]], col('structure', 'stroke'), 2.4);
  // the cavity's plates and the standing microwave between them
  s += `<rect x="${f1(xL - 10)}" y="${f1(y0 - 40)}" width="10" height="${f1(y1 - y0 + 80)}" fill="${col('signal', 'face')}" stroke="${col('signal', 'stroke')}" stroke-width="1.6"/>`;
  s += `<rect x="${f1(xR)}" y="${f1(y0 - 40)}" width="10" height="${f1(y1 - y0 + 80)}" fill="${col('signal', 'face')}" stroke="${col('signal', 'stroke')}" stroke-width="1.6"/>`;
  const amp = (xR - xL) * .34 * Math.sin(TAU * t / .9);
  for (let j = 0; j < 2; j++) {
    const pts: number[][] = [];
    for (let i = 0; i <= 40; i++) { const y = lerp(y0 - 30, y1 + 30, i / 40); pts.push([C[0] + (j ? -1 : 1) * amp * Math.sin(Math.PI * 3 * i / 40), y]); }
    s += pathEl(pts, wc, 5, { op: j ? .45 : .9 });
  }
  // atoms: hollow until they cross the field, then filled (most of them: the ones that flip)
  const rr = R * .075;
  for (let i = 0; i < 9; i++) {
    const k = frac(t * .14 + i / 9), x = C[0] - R * 1.05 + 2.1 * R * k, y = C[1] + (y1 - y0) * .42 * Math.sin(i * 2.1);
    if (Math.hypot(x - C[0], y - C[1]) > R - rr - 4) continue;
    const flipped = x > xR + 4 && i % 4 !== 1;
    s += flipped ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr)}" fill="${ac}"/>` : `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr * .82)}" fill="none" stroke="${ac}" stroke-width="${f1(rr * .42)}"/>`;
  }
  K.mark('atoms-big', ac, 1, PG.surface);
  K.mark('microwave', wc, 1, PG.surface);
  return s;
}
/** the phone's insides: the quartz fork ringing (SLOWED), or the drift gauge, or the count (UTC, the offset, the screen) */
function phoneIn(C: number[], R: number, t: number, o: { mode: 'quartz' | 'drift' | 'count'; hr?: number; dr?: number }) {
  const PG = page();
  let s = `<circle cx="${f1(C[0])}" cy="${f1(C[1])}" r="${f1(R + 2)}" fill="${PG.surface}"/>`;
  const fc = pick([live('power'), PG.ink], [PG.surface]);
  if (o.mode === 'quartz' || o.mode === 'drift') {
    // the crystal: a tuning fork in its can, its prongs swinging (SLOWED)
    const cx = C[0] + (o.mode === 'drift' ? R * .42 : 0), cy = C[1] + (o.mode === 'drift' ? -R * .05 : R * .05), sc = o.mode === 'drift' ? .55 : 1;
    const H = R * 1.15 * sc, Wd = R * .62 * sc;
    s += `<rect x="${f1(cx - Wd * .75)}" y="${f1(cy - H * .55)}" width="${f1(Wd * 1.5)}" height="${f1(H * 1.15)}" rx="${f1(Wd * .5)}" fill="none" stroke="${col('structure', 'stroke')}" stroke-width="2.2" stroke-dasharray="7 6"/>`;
    const sw = Math.sin(TAU * t / .8) * Wd * .09;
    const prong = (sx: number) => { const x0 = cx + sx * Wd * .22, pts = [[x0 - Wd * .08, cy + H * .1], [x0 + Wd * .08, cy + H * .1], [x0 + Wd * .08 + sx * sw, cy - H * .45], [x0 - Wd * .08 + sx * sw, cy - H * .45]]; return pathEl(pts, col('structure', 'stroke'), 1.6, { close: true, fill: col('power', 'face', 'lit') }); };
    s += pathEl([[cx - Wd * .3, cy + H * .1], [cx + Wd * .3, cy + H * .1], [cx + Wd * .12, cy + H * .32], [cx - Wd * .12, cy + H * .32]], col('structure', 'stroke'), 1.6, { close: true, fill: col('power', 'face', 'lit') });
    s += prong(-1) + prong(1);
    // the ringing: short arcs off each prong's tip
    for (let i = 0; i < 3; i++) {
      const k = frac(t / .8 + i / 3), r = Wd * (.2 + .5 * k);
      [-1, 1].forEach(sx => { const x = cx + sx * Wd * .3, y = cy - H * .3; s += pathEl(K.arcPts(x, y, r, sx > 0 ? -.6 : Math.PI - .6, sx > 0 ? .6 : Math.PI + .6, 16), fc, 2.6, { op: .8 * (1 - k) }); });
    }
    K.mark('quartz-ring', fc, .8, PG.surface);
  }
  if (o.mode === 'drift') {
    // the drift gauge: -2 s .. +2 s, the needle creeping fast, then pulled home by a sync
    const gx0 = C[0] - R * .82, gx1 = C[0] + R * .05, gy = C[1] + R * .05, mid = (gx0 + gx1) / 2;
    s += pathEl([[gx0, gy], [gx1, gy]], PG.muted, 3);
    for (let i = 0; i <= 8; i++) { const x = lerp(gx0, gx1, i / 8); s += pathEl([[x, gy - (i === 4 ? 22 : 10)], [x, gy + (i === 4 ? 22 : 10)]], i === 4 ? PG.ink : PG.muted, i === 4 ? 3 : 2); }
    const x = mid + (gx1 - mid) * (o.dr ?? 0) * .95, nc = pick([live('signal'), PG.ink], [PG.surface]);
    s += pathEl([[x, gy - 34], [x - 13, gy - 58], [x + 13, gy - 58]], 'none', 1, { close: true, fill: nc });
    s += pathEl([[x, gy - 34], [x, gy + 26]], nc, 3.4);
    K.mark('drift-needle', nc, 1, PG.surface);
  }
  if (o.mode === 'count') {
    const hr = o.hr ?? 0, dg = pick([live('signal'), PG.ink], [PG.surface], 3.6), uc = pick([col('structure', 'stroke'), PG.muted, PG.ink], [PG.surface], 3.2);
    // the count (UTC): small, top
    const u = hr > .5 ? '01:00' : '00:59', uw = R * .13, uW = seg7W(u, uw);
    s += seg7(u, (x, y) => [C[0] - uW / 2 + x, C[1] - R * .62 + y], uw, uc, uc);
    // the offset: an arrow down
    const ay0 = C[1] - R * .28, ay1 = C[1] + R * .02, ax = C[0] - R * .45;
    s += pathEl([[ax, ay0], [ax, ay1 - 10]], accent('power'), 4) + pathEl([[ax - 13, ay1 - 18], [ax + 13, ay1 - 18], [ax, ay1]], 'none', 1, { close: true, fill: accent('power') });
    // the screen: big, bottom, on its glass
    const sv = hr > .5 ? '1:00' : '1:59', sw = R * .2, sW = seg7W(sv, sw);
    s += `<rect x="${f1(C[0] - sW / 2 - 22)}" y="${f1(C[1] + R * .1)}" width="${f1(sW + 44)}" height="${f1(sw * 2 + 40)}" rx="14" fill="${GLASS()}"/>`;
    const dg2 = DIG();
    s += seg7(sv, (x, y) => [C[0] - sW / 2 + x, C[1] + R * .1 + 20 + y], sw, dg2, dg2);
    K.mark('utc-digits', uc, 1, PG.surface); K.mark('screen-digits', dg2, 1, GLASS());
  }
  return s;
}

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const C = {
  /** the whole plinth */
  wide: () => A(cam(50, [0, 0, 1.2], 960, 590), cam(36, [0, 0, 1.2], 500, 930)),
  /** the bedroom: the phone and the wall clock, room on one side for the magnifier */
  room: () => A(cam(150, [3.6, 1.6, 1.4], 640, 640), cam(120, [3.4, 1.6, 1.4], 470, 1180)),
  /** the bedroom, closer on the phone, the magnifier beside it */
  phone: () => A(cam(170, [3.2, 1.6, 1.3], 1340, 700), cam(130, [3.0, 1.6, 1.3], 300, 1340)),
  /** the lab: the tube, the cubes, the counter */
  lab: () => A(cam(88, [-4.3, 3.2, 1.4], 560, 600), cam(74, [-4.3, 3.2, 1.4], 540, 1240)),
  /** the chain: the server, the mast, the bedroom */
  chain: () => A(cam(58, [0, -1.8, 1.8], 640, 560), cam(44, [0, -1.6, 1.8], 520, 1120)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
const P = (c: Cam, q: V3) => scr(c, q) as [number, number];

/* ---------- the tag: ONE, carried from the first beat to the end (it never leaves, so it never comes back after a move) */
const SCH = { id: 'sch', text: 'SCHEMATIC · SLOWED', phase: 'reveal' as const, at: .3, until: 'keep' as const };
const schTag = (b: Clock, t: number) => { if (!has(b, 'sch')) return ''; const p = A([K.FR.safe.x0 + 4, 930], [K.FR.safe.x0 + 4, 1468]); return K.tagItem(b, 'sch', t, p[0], p[1], 'start'); };

/* ---------- the magnifiers ---------- */
const BUBA = () => A({ c: [1290, 430], r: 230 }, { c: [600, 920], r: 175 });
const BUBP = () => A({ c: [820, 360], r: 220 }, { c: [600, 920], r: 175 });
/** the magnifier in use: BUBA (the cavity, plates right of it in 16:9) or BUBP (the phone, plates left of it in 16:9) */
let BUB = BUBA;
const magTag = (b: Clock, id: string, t: number) => { if (!has(b, id)) return ''; const B = BUB(), L = BUB === BUBP; const p = A(L ? [B.c[0] + B.r + 10, B.c[1] - B.r * .9] : [B.c[0] - B.r - 10, B.c[1] - B.r * .9], [K.FR.safe.x0 + 4, B.c[1] + 40]); return K.tagItem(b, id, t, p[0], p[1], A(L ? 'start' : 'end', 'start') as any); };
function magnifier(t: number, c: Cam, src: V3, t0: number, leaving: number, inner: (C: number[], R: number) => string, id: string) {
  const B = BUB();
  return K.bubble({ src: scr(c, src), r1: A(26, 24), c: B.c, r2: B.r, acc: accent('signal'), chipId: id, inner: () => inner(B.c, B.r) }, t - t0, leaving);
}
/** a plate beside the bubble, its hairline from a point inside it */
function bubLabel(b: Clock, id: string, t: number, from: number[], o: { dy?: number; v?: number[]; vEnd?: boolean; op?: number } = {}) {
  if (!has(b, id)) return '';
  const B = BUB(), L = BUB === BUBP, to = A([L ? B.c[0] - B.r - 40 : B.c[0] + B.r + 40, from[1] + (o.dy ?? 0)], o.v || [600, B.c[1] + B.r + 110]);
  return K.label(b, id, t, from, to, A(L ? 'end' : 'start', o.vEnd ? 'end' : 'start') as any, o.op ?? 1);
}
const offAt = (B: { c: number[]; r: number }) => [B.c[0] - B.r * .45 - 14, B.c[1] - B.r * .14];
const offTo = (B: { c: number[]; r: number }) => [K.FR.safe.x0 + 4, B.c[1] - B.r * .5];
const capBub = (): K.CapPlaceLike => { const B = BUB(); return A(capH([B.c[0], B.c[1] + B.r], 'down', { y: B.c[1] + B.r + 60 }), capV([B.c[0], B.c[1] - B.r], 'top')); };

/* ================= the beat library ================= */
/** the magnifier's source: the phone's lower corner on the bubble's side, so the zoom lines leave clear of its digits */
const SRCP = (): V3 => A([PHN.u0 - .02, PHN.v, PHN.w0 + .15], [PHN.u1 + .02, PHN.v, PHN.w0 + .15]);
const SRVTOP: V3 = [SRV.u0 + .2, SRV.v0 + .2, SRV.h];   // the server's top, its back corner: a caption's leader runs clear of the mast's rings
const beats: Record<string, BeatDef> = {
  /* 01 the hook: the clocks go back; the phone's screen falls from 1:59 to 1:00 (the ACTION), the wall clock does not */
  hook: {
    acc: 'signal',
    text: 'When the clocks go back, your phone moves itself back an hour. Ordinary wall clocks do not.',
    short: 'When the clocks go back, your phone moves itself back an hour. Ordinary wall clocks do not.',
    shot: C.room,
    items: [SCH, { id: 'phone', text: 'PHONE', at: 1.2 }, { id: 'wclock', text: 'WALL CLOCK', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: b.capUp(t) ? 'phone' : '' };
      let over = schTag(b, t);
      const pp = P(c, [PHN.u0, PHN.v, PHN.w0 + .3]);
      over += K.label(b, 'phone', t, pp, A([pp[0] - 170, pp[1] + 120], [pp[0] - 60, pp[1] + 170]), 'middle');
      const wp = P(c, [WCL[0] + WCR, WCL[1], WCL[2] - .1]);
      over += K.label(b, 'wclock', t, wp, A([wp[0] + 120, wp[1] + 180], [wp[0] + 10, wp[1] + 230]), 'middle');
      if (inAct('hook', t)) K.action('fall-back', c, [[PHN.u0, PHN.v, PHN.w0], [PHN.u1, PHN.v, PHN.w1]]);
      return { level: 'L1', cam: c, ws, over, cap: A(capH(P(c, PHTOP), 'right', { x: 1180 }), capV(P(c, PHTOP), 'top')) };
    },
  },
  /* 02 the second: microwaves steered until they flip the most caesium atoms; 9,192,631,770 of their waves = 1 s */
  atom: {
    acc: 'signal',
    text: 'A caesium clock tunes microwaves until they flip the most caesium atoms. 9,192,631,770 waves make one second.',
    short: 'A caesium clock tunes microwaves to flip caesium atoms. 9,192,631,770 waves make one second.',
    shot: C.lab, reveal: .7, push: 0,
    items: [SCH, { id: 'mg1', text: 'MAGNIFIED', phase: 'reveal', at: .5, until: 'read' }, { id: 'cs', text: 'CAESIUM ATOMS', at: 1.2 }, { id: 'mw', text: 'MICROWAVES', at: 2.4 }],
    view: (b, t) => {
      BUB = BUBA; const c = b.cam(t), ws: WS = { lit: b.capUp(t) ? 'cav' : '' };
      const leave = b.unreveal(t, .8);
      let over = schTag(b, t) + magnifier(t, c, [TU, CAV, TW], b.revealStart, leave, (C2, R) => atomsIn(C2, R, t), 'mg1') + magTag(b, 'mg1', t);
      const B = BUB();
      over += bubLabel(b, 'cs', t, A([B.c[0] + B.r * .6, B.c[1]], [B.c[0] - B.r * .55, B.c[1] + B.r * .12]), { dy: 60, v: [K.FR.safe.x0 + 4, B.c[1] + 140] });
      over += bubLabel(b, 'mw', t, [B.c[0] + B.r * .05, B.c[1] - B.r * .45], { dy: 45, v: [K.FR.safe.x0 + 4, B.c[1] - B.r + 10] });
      return { level: 'L1', cam: c, ws, over, cap: capBub() };
    },
  },
  /* 03 the counter: every 9,192,631,770 waves the counter adds a second (steady for ages) */
  count: {
    acc: 'power',
    text: 'A counter adds a second every 9,192,631,770 waves. One lab\'s best caesium clock would not slip a second in 300 million years.',
    short: 'A counter adds a second every 9,192,631,770 waves. One lab\'s best caesium clock would not slip a second in 300 million years.',
    shot: C.lab,
    items: [SCH, { id: 'ctr', text: 'COUNTER', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: b.capUp(t) ? 'tube' : '' };
      let over = schTag(b, t);
      const cp = P(c, [(CTR.u0 + CTR.u1) / 2, LAB.v0 + WT, CTR.w1]);
      over += K.label(b, 'ctr', t, cp, A([cp[0] - 30, cp[1] - 100], [cp[0] - 30, cp[1] - 130]), 'middle');
      return { level: 'L1', cam: c, ws, over, cap: A(capH(P(c, [CTR.u1, LAB.v0 + WT, (CTR.w0 + CTR.w1) / 2]), 'right', { x: 1180 }), capV(P(c, [-4.3, 3.2, LAB.h + .4]), 'top')) };
    },
  },
  /* 04 one world time: about 450 clocks in about 80 labs, averaged into UTC */
  ensemble: {
    acc: 'power',
    text: 'Over 400 atomic clocks in over 80 labs are averaged into one time for the whole world: UTC.',
    short: 'Over 400 atomic clocks in over 80 labs are averaged into one world time: UTC.',
    shot: C.lab,
    items: [SCH, { id: 'labs', text: 'OTHER LABS', at: 1.2 }, { id: 'utc', text: 'UTC', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: b.capUp(t) ? 'ens' : '', labs: b.live(t, .6) };
      let over = schTag(b, t);
      const lp = P(c, K.lerp3(NODE, FAR[1], .55));
      over += K.label(b, 'labs', t, lp, A([lp[0], lp[1] - 70], [lp[0], lp[1] - 90]), 'middle');
      const np = P(c, NODE);
      over += K.label(b, 'utc', t, np, A([np[0] + 170, np[1] - 40], [np[0] + 210, np[1] - 60]), 'start');
      return { level: 'L1', cam: c, ws, over, cap: A(capH(P(c, [EU + .25, ENS[2], EW + .25]), 'right', { x: 1180 }), capV(P(c, [-4.3, 3.2, LAB.h + .4]), 'top')) };
    },
  },
  /* 05 the server: copies UTC from a lab and hands it out */
  server: {
    acc: 'structure',
    text: 'Labs keep live copies of UTC, and time servers pass that time on to any computer or phone that asks.',
    short: 'Labs keep live copies of UTC, and time servers pass it on to any phone that asks.',
    shot: C.chain,
    items: [SCH, { id: 'srv', text: 'TIME SERVER', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: b.capUp(t) ? 'srv' : '' };
      let over = schTag(b, t);
      const sp = P(c, [SRV.u0 + SRV.s, SRV.v0 + SRV.s, SRV.h]);
      over += K.label(b, 'srv', t, sp, A([sp[0] + 60, sp[1] + 130], [sp[0] + 60, sp[1] - 140]), 'start');
      return { level: 'L1', cam: c, ws, over, cap: A(capH(P(c, SRVTOP), 'right', { x: 1180 }), capV(P(c, SRVTOP), 'top')) };
    },
  },
  /* 06 the question and the reply: the packets (SLOWED) */
  ask: {
    acc: 'signal',
    text: 'Your phone can ask a time server; the server stamps its time on the reply.',
    short: 'Your phone can ask a time server; the server stamps its time on the reply.',
    shot: C.chain,
    items: [SCH, { id: 'q', text: 'QUESTION', at: 1.2 }, { id: 'r', text: 'REPLY + TIME', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: b.capUp(t) ? 'phone' : '', trip: b.live(t, .6) };
      let over = schTag(b, t);
      const pp = P(c, PHTOP);
      over += K.label(b, 'q', t, pp, A([pp[0] - 190, pp[1] - 40], [pp[0] - 150, pp[1] - 120]), 'middle');
      const sp = P(c, [SRV.u0 + SRV.s, SRV.v0 + SRV.s, SRV.h]);
      over += K.label(b, 'r', t, sp, A([sp[0] + 40, sp[1] - 110], [sp[0] - 40, sp[1] - 140]), A('start', 'end') as any);
      return { level: 'L1', cam: c, ws, over, cap: A(capH(P(c, SRVTOP), 'right', { x: 1180 }), capV(P(c, SRVTOP), 'top')) };
    },
  },
  /* 07 the delay: the phone times the round trip and adds half of it (the stopwatch) */
  delay: {
    acc: 'signal',
    text: 'The reply is late by its trip, so the phone times the round trip and adds half of it.',
    short: 'The reply is late by its trip, so the phone times the round trip and adds half.',
    shot: C.chain,
    items: [SCH, { id: 'rt', text: 'ROUND TRIP', at: 1.2 }, { id: 'half', text: '+ HALF OF IT', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: b.capUp(t) ? 'phone' : '', trip: 1 };
      let over = schTag(b, t);
      const sw = A([1160, 820], [830, 1350]), R = A(56, 44);
      over += stopwatch(sw[0], sw[1], R, t, b.live(t, .5) * (1 - seg(t, b.readEnd, b.readEnd + .5)), has(b, 'half') ? seg(t, b.at('half') - .2, b.at('half') + .3) : 0);
      if (has(b, 'rt')) over += K.label(b, 'rt', t, A([sw[0] + R * .7, sw[1] + R * .5], [sw[0], sw[1] + R]), A([sw[0] + 110, sw[1] + 55], [sw[0], sw[1] + R + 72]), A('start', 'middle') as any);
      if (has(b, 'half')) over += K.label(b, 'half', t, A([sw[0] + R * .6, sw[1] - R * .5], [sw[0], sw[1] - R]), A([sw[0] + 110, sw[1] - 30], [948, sw[1] - R - 70]), A('start', 'end') as any);
      return { level: 'L1', cam: c, ws, over, cap: A(capH(P(c, SRVTOP), 'right', { x: 1180 }), capV(P(c, SRVTOP), 'top')) };
    },
  },
  /* 08 the quartz: between checks a crystal keeps the beat, ringing 32,768 times a second (SLOWED) */
  quartz: {
    acc: 'power',
    text: 'Between checks, a quartz crystal keeps the beat. Many vibrate 32,768 times a second.',
    short: 'Between checks, a quartz crystal keeps the beat. Many vibrate 32,768 times a second.',
    shot: C.phone, reveal: .7, push: 0,
    items: [SCH, { id: 'mg2', text: 'MAGNIFIED', phase: 'reveal', at: .5, until: 'keep' }, { id: 'qz', text: 'QUARTZ CRYSTAL', at: 1.2 }],
    view: (b, t) => {
      BUB = BUBP; const c = b.cam(t), ws: WS = { lit: b.capUp(t) ? 'phone' : '' };
      let over = schTag(b, t) + magnifier(t, c, SRCP(), b.revealStart, 0, (C2, R) => phoneIn(C2, R, t, { mode: 'quartz' }), 'mg2') + magTag(b, 'mg2', t);
      const B = BUB();
      over += bubLabel(b, 'qz', t, A([B.c[0] - B.r * .2, B.c[1] - B.r * .25], [B.c[0] + B.r * .2, B.c[1] - B.r * .2]), { dy: -30 });
      return { level: 'L1', cam: c, ws, over, cap: capBub() };
    },
  },
  /* 09 the drift: quartz runs a little off (about 1.7 s a day at 20 parts per million); a check pulls it back */
  drift: {
    acc: 'power',
    text: 'A cheap crystal can be off by up to about 2 seconds a day, so the phone checks again and pulls it back.',
    short: 'A cheap crystal can be off by up to about 2 seconds a day, so the phone checks again and corrects it.',
    shot: C.phone, push: 0,
    items: [SCH, { id: 'mg2', text: 'MAGNIFIED', phase: 'reveal', until: 'read' }, { id: 'dft', text: 'DRIFT', at: 1.2 }],
    view: (b, t) => {
      BUB = BUBP; const c = b.cam(t), ws: WS = { lit: '', trip: 0 };
      const leave = b.unreveal(t, .8);
      let over = schTag(b, t) + magnifier(t, c, SRCP(), -99, leave, (C2, R) => phoneIn(C2, R, t, { mode: 'drift', dr: drK(t) }), 'mg2') + magTag(b, 'mg2', t);
      const B = BUB();
      over += bubLabel(b, 'dft', t, [B.c[0] - B.r * .6, B.c[1] + B.r * .05], { dy: 70 });
      if (inAct('drift', t)) K.action('drift', c, [[PHN.u0, PHN.v, PHN.w0], [PHN.u1, PHN.v, PHN.w1]]);
      return { level: 'L1', cam: c, ws, over, cap: capBub() };
    },
  },
  /* 10 the count: inside, the phone counts UTC (no jumps); the screen shows UTC plus the zone's offset */
  utc: {
    acc: 'signal',
    text: 'Inside, the phone counts seconds in UTC, which has no summer time. The screen adds your zone\'s offset.',
    short: 'Inside, the phone counts seconds in UTC, which has no summer time. The screen adds your zone\'s offset.',
    shot: C.phone, reveal: .7, push: 0,
    items: [SCH, { id: 'mg3', text: 'MAGNIFIED', phase: 'reveal', at: .5, until: 'keep' }, { id: 'ucnt', text: 'UTC COUNT', at: 1.2, until: 'keep' }, { id: 'off1', text: 'OFFSET +1 HOUR', at: 2.4, until: 'keep' }],
    view: (b, t) => {
      BUB = BUBP; const c = b.cam(t), ws: WS = { lit: b.capUp(t) ? 'phone' : '' };
      let over = schTag(b, t) + magnifier(t, c, SRCP(), b.revealStart, 0, (C2, R) => phoneIn(C2, R, t, { mode: 'count', hr: hrK(t) }), 'mg3') + magTag(b, 'mg3', t);
      const B = BUB();
      over += bubLabel(b, 'ucnt', t, [B.c[0] - B.r * .45, B.c[1] - B.r * .6], { dy: -20, v: [K.FR.safe.x0 + 4, B.c[1] - B.r - 10] });
      over += bubLabel(b, 'off1', t, offAt(B), { v: offTo(B) });
      return { level: 'L1', cam: c, ws, over, cap: capBub() };
    },
  },
  /* 11 the rule: last Sunday of October, 01:00 UTC, the offset drops to 0: 1:59 -> 1:00 (the ACTION) */
  rule: {
    acc: 'signal',
    text: 'A built-in rulebook says when: at 01:00 UTC on October\'s last Sunday, the UK offset drops from 1 hour to 0.',
    short: 'A built-in rulebook says when: at 01:00 UTC on October\'s last Sunday, the UK offset drops from 1 hour to 0.',
    shot: C.phone, push: 0,
    items: [SCH, { id: 'mg3', text: 'MAGNIFIED', phase: 'reveal', until: 'read' }, { id: 'ucnt', text: 'UTC COUNT', phase: 'reveal', until: 'read' }, { id: 'off1', text: 'OFFSET +1 HOUR', phase: 'reveal', until: 'beat' }, { id: 'off0', text: 'OFFSET 0', at: 4.4, until: 'read' }],
    view: (b, t) => {
      BUB = BUBP; const c = b.cam(t), ws: WS = { lit: b.capUp(t) ? 'phone' : '' };
      const leave = b.unreveal(t, .8), sw = ACT.rule ? seg(t, ACT.rule[0] + .3, ACT.rule[0] + .6) : 0;
      let over = schTag(b, t) + magnifier(t, c, SRCP(), -99, leave, (C2, R) => phoneIn(C2, R, t, { mode: 'count', hr: hrK(t) }), 'mg3') + magTag(b, 'mg3', t);
      const B = BUB();
      over += bubLabel(b, 'ucnt', t, [B.c[0] - B.r * .45, B.c[1] - B.r * .6], { dy: -20, v: [K.FR.safe.x0 + 4, B.c[1] - B.r - 10] });
      over += bubLabel(b, 'off1', t, offAt(B), { v: offTo(B), op: 1 - sw });
      over += bubLabel(b, 'off0', t, offAt(B), { v: offTo(B) });
      if (inAct('rule', t)) K.action('fall-back', c, [[PHN.u0, PHN.v, PHN.w0], [PHN.u1, PHN.v, PHN.w1]]);
      return { level: 'L1', cam: c, ws, over, cap: capBub() };
    },
  },
  /* 12 the wall clock: no link, no rulebook; an hour ahead until someone turns it back */
  wall: {
    acc: 'structure',
    text: 'The wall clock has no link and no rulebook, so it stays an hour ahead until someone turns it back.',
    short: 'The wall clock has no link and no rulebook, so it stays an hour ahead until someone resets it.',
    shot: C.room,
    items: [SCH, { id: 'ahead', text: 'AN HOUR AHEAD', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), ws: WS = { lit: '' };
      let over = schTag(b, t);
      const wp = P(c, [WCL[0] + WCR, WCL[1], WCL[2] - .1]);
      over += K.label(b, 'ahead', t, wp, A([wp[0] + 120, wp[1] + 180], [wp[0] + 10, wp[1] + 230]), 'middle');
      return { level: 'L1', cam: c, ws, over, cap: A(capH(P(c, [WCL[0] + WCR, WCL[1], WCL[2] + .3]), 'right', { x: 1180 }), capV(P(c, [WCL[0], WCL[1], WCL[2] + WCR + .2]), 'top')) };
    },
  },
  /* the recap (long cut): each line reopens its part */
  'r-atom': {
    acc: 'power', text: 'Caesium atoms set the second, and hundreds of clocks are averaged into UTC.',
    shot: C.lab, push: 0, items: [SCH],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: { lit: b.capUp(t) ? 'lab' : '', labs: b.live(t, .6) }, over: schTag(b, t), cap: A(capH(P(c, [LAB.u1, LAB.v0, 1.0]), 'right', { x: 1180 }), capV(P(c, [-4.3, 3.2, LAB.h + .4]), 'top')) }; },
  },
  'r-ask': {
    acc: 'signal', text: 'Phones can ask a server, correct for the trip, and let quartz keep time in between.',
    shot: C.chain, push: 0, items: [SCH],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: { lit: b.capUp(t) ? 'phone' : '', trip: 1 }, over: schTag(b, t), cap: A(capH(P(c, SRVTOP), 'right', { x: 1180 }), capV(P(c, SRVTOP), 'top')) }; },
  },
  'r-hour': {
    acc: 'signal', text: 'It counts in UTC and adds an offset; when the rulebook changes the offset, the hour falls back.',
    shot: C.room, push: 0, items: [SCH],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: { lit: b.capUp(t) ? 'phone' : '' }, over: schTag(b, t), cap: A(capH(P(c, PHTOP), 'right', { x: 1180 }), capV(P(c, PHTOP), 'top')) }; },
  },
  /* the final hold: the whole chain, ticking */
  hold: {
    acc: 'signal', text: '', shot: C.wide, items: [SCH],
    view: (b, t) => ({ level: 'L1', cam: b.cam(t), ws: { trip: 1 }, over: schTag(b, t) }),
  },
};

const world: K.World = { slug: 'phone-time', title: 'How your phone knows the *time*', beats, draw, setup };
export default world;
