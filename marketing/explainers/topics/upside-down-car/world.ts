/* How a car can hang upside down, then hop: ONE world, opened in place, and its beat library.
 * Founder-directed exception: the topic is a brand's still-fresh demo (Tesla's Roadster prototype, 15 Oct 2026); see
 * topic.json "exception" and the top of script.md. On screen Tesla is named only in captions and attributions; the
 * world is our own generic design (geo.ts), and the persistent header carries no brand.
 * Levels: L1 the night test site (slab, plain pad, the hook wall, the hop row, the wing stand) with the car;
 * L2 the same coordinates close on the parked car, its body ghosted so the floor, skirts, fans and the air under the
 * floor show; bubbles (true-shape, schematic): the section across the car (pressure), the skirt gap, the nozzle.
 * Separation of concerns, so a change of the kit's pacing keeps this file valid:
 *   copy.ts  every word (captions, short captions, chips, labels) and its sources;
 *   SHOTS    camera targets as world points framed into screen rectangles (one per aspect), not hand cameras;
 *   PLAN     where the car is and what it does in each beat (poses and actions, no times);
 *   views    every motion keyed to the beat's Clock (settleEnd, textAt, at(id), readEnd, b), never to seconds;
 *   TIMING   the only hand-set numbers: earliest offsets for the few items that must follow an animation. */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline, ItemDef } from '../../kit/src';
import * as G from './geo';
import { COPY } from './copy';
const { add, sub, mul, unit, dot3, scr, clamp, seg, inOut, out3, EASE, lerp, f1, col, live, accent, page, A } = K;
const pathEl = K.path, PI = Math.PI;
/** one scale for every force arrow: 1 W (the car's weight) = FW metres */
const FW = 1.7;
/** the thrust beat (and its recap) draws its pair to a smaller scale, THR_K x FW per W: the 4 W thrust fits the frame
 *  beside the car on the ground, and the 1 W weight arrow from the centre of mass ends inside the body, clear of the
 *  near front wheel (at 0.62 its head sat on that wheel's rim). The 4:1 ratio is kept */
const THR_K = .45;

/* ================= the car's plan: poses, actions and the motion they make (no times here) ================= */
type PoseKey = 'park' | 'vertical' | 'ceiling' | 'landed' | 'hopA' | 'hopB';
const TRACK: Partial<Record<PoseKey, number>> = { park: -7, vertical: G.S_V, ceiling: G.S_CEIL };
const FREE: Partial<Record<PoseKey, () => G.Pose>> = {
  landed: () => G.freePose([7.0, 0, 0], PI, PI), hopA: () => G.freePose([22, G.HOP_V, 0], 0, 0), hopB: () => G.freePose([.5, G.HOP_V, 0], 0, 0),
};
const poseOf = (k: PoseKey) => (TRACK[k] !== undefined ? G.onTrack(TRACK[k]!) : FREE[k]!());
type Act = 'climb' | 'climbLate' | 'reverse' | 'toVertical' | 'toCeiling' | 'leave' | 'leaveSlow' | 'kickflip' | 'none';
/** cut: change pose by a fade even between two track poses (no drive down the whole wall during a camera move);
 *  dissolve: a pose change on the same spot is a cross-dissolve instead of a fade out and in (the old pose fades out
 *  as the new one fades in, each drawn as one flat picture, so the car never leaves the screen), and the old pose's
 *  landing mist fades out with it */
type Plan = { start?: PoseKey; act?: Act; end?: PoseKey; cut?: boolean; dissolve?: boolean };
const PLAN: Record<string, Plan> = {
  demo: { start: 'park', act: 'climb', end: 'ceiling' }, hop: { start: 'ceiling', act: 'leave', end: 'landed' }, plan: { start: 'landed' },
  // wings follows the landing in both cuts (plan and loop are not in a cut): the car waits parked by the wing stand
  loop: { start: 'ceiling' }, wings: { start: 'park' },
  fans: { start: 'park' }, pressure: { start: 'park' }, small: { start: 'park' }, skirts: { start: 'park' },
  twog: { start: 'park', act: 'toVertical', end: 'vertical' }, ceiling: { start: 'vertical', act: 'toCeiling', end: 'ceiling' },
  // the thrust is drawn on the car after the roll has landed it, on the ground (never on the overhang, where the plume
  // and the arrow toward the lip would suggest the thrusters pushed it off)
  coldgas: { start: 'ceiling' }, roll: { start: 'ceiling', act: 'leaveSlow', end: 'landed' }, thrust: { start: 'landed' },
  burn: { start: 'hopA' }, seconds: { start: 'hopA', act: 'kickflip', end: 'hopB' }, unknowns: { start: 'hopB' },
  // the recap reopens each part where it happened: the overhang, the wing stand, the thrust (the landed car), the hop,
  // the demo
  'r-fans': { start: 'ceiling' }, 'r-wings': { start: 'park', cut: true }, 'r-gas': { start: 'landed', cut: true },
  'r-seconds': { start: 'hopA', act: 'kickflip', end: 'hopB' }, 'r-claims': { start: 'ceiling' },
  notice: { start: 'ceiling' }, hold: { start: 'ceiling' },
  history: { start: 'ceiling' }, land: { start: 'ceiling', act: 'leave', end: 'landed' }, hover: { start: 'ceiling', act: 'leave', end: 'landed' }, even: {}, refill: {},
};
/* the actions: a duration (s) and the motion as a function of seconds since the action started.
 * Jets: `down` fires every lift jet (hover, landing); `roll` fires the lift jets on ONE side only (differential lift,
 * on the reported layout: four lift nozzles behind the wheels): an off-centre push turns the car about its long axis
 * (rollSign +1: the +y side, a torque about the forward axis that starts the roll; -1: the -y side, which stops it).
 * Never the sideways nose jets: those yaw (MotorTrend). */
type Jets = { down: number; roll: number; rollSign: number; rear: number };
type Moment = { pose: G.Pose; jets: Jets; mist?: { c: V3; k: number } };
const NOJ: Jets = { down: 0, roll: 0, rollSign: 1, rear: 0 };
const trackDrive = (s0: number, s1: number, k: number): G.Pose => G.onTrack(lerp(s0, s1, K.trap(clamp(k), .3)));
const LEAVE = 5.6, FLIP = 3.9;
/** an action starts this long after the text before it: the kit's second of "nothing new just before the action",
 *  plus a few frames, so a frame exactly one second after the text never shows the car moving */
const ACT_AFTER = 1.1;
function leaveAt(tau: number): Moment {
  const sA = G.S_CEIL, sB = G.S_LIP + 1.4, DA = 1.3;
  if (tau <= DA) { const k = tau / DA; return { pose: G.onTrack(sA + (sB - sA) * k * k), jets: NOJ }; }
  const pA = G.onTrack(sB).p, vT: V3 = [Math.cos(30 * PI / 180), 0, -Math.sin(30 * PI / 180)], vEnd = 2 * (sB - sA) / DA;
  const H: V3 = [6.0, 0, 3.4], H2: V3 = [6.6, 0, 2.5], Ld: V3 = [7.0, 0, 0];
  if (tau <= 3.0) {
    const k = (tau - DA) / (3.0 - DA), d = 3.0 - DA;
    const b1 = add(pA, mul(vT, vEnd * d / 3)), b2 = add(H, [-.6, 0, 2.2]);
    const p = add(add(mul(pA, (1 - k) ** 3), mul(b1, 3 * k * (1 - k) ** 2)), add(mul(b2, 3 * k * k * (1 - k)), mul(H, k ** 3)));
    // the roll: eased, so it speeds up over its first half (the starting couple fires) and slows over its second (the
    // opposite couple stops it); the hover's lift jets come once it is upright
    const ph = lerp(210, 180, EASE(seg(tau, DA, 2.7))) * PI / 180, ps = PI * EASE(seg(tau, 1.7, 2.8));
    const r1 = seg(tau, 1.62, 1.72) * (1 - seg(tau, 2.12, 2.22)), r2 = seg(tau, 2.3, 2.4) * (1 - seg(tau, 2.74, 2.84));
    return { pose: G.freePose(p, ph, ps), jets: { ...NOJ, roll: Math.max(r1, r2), rollSign: r1 >= r2 ? 1 : -1, down: seg(tau, 2.78, 2.98) } };
  }
  if (tau <= 4.4) { const k = EASE(seg(tau, 3.0, 4.4)); return { pose: G.freePose(K.lerp3(H, H2, k), PI, PI), jets: { ...NOJ, down: 1 } }; }
  const k = seg(tau, 4.4, LEAVE), w = H2[2] * (1 - out3(k)), p: V3 = [lerp(H2[0], Ld[0], k), 0, w];
  return { pose: G.freePose(p, PI, PI), jets: { ...NOJ, down: 1 - seg(tau, 5.3, 5.6) }, mist: tau > 5.0 ? { c: [Ld[0] - .4, 0, 0], k: seg(tau, 5.0, 5.6) } : undefined };
}
const ROW_TOP = Math.max(...G.ROW.map(r => r.h));
function flipAt(tau: number): Moment {
  const v = G.HOP_V;
  if (tau <= .8) { const k = tau / .8; return { pose: G.freePose([22 - 3 * (k * k * .5 + k * .5), v, 0], 0, 0), jets: { ...NOJ, down: seg(tau, .55, .8) } }; }
  if (tau <= 3.05) {
    const k = (tau - .8) / 2.25, peak = ROW_TOP + 2.3;
    const p: V3 = [lerp(19, 2.5, k), v, 4 * peak * k * (1 - k)], ps = 2 * PI * EASE(seg(k, .12, .88));
    const roll = Math.max(seg(k, .1, .16) * (1 - seg(k, .3, .36)), seg(k, .64, .7) * (1 - seg(k, .84, .9)));
    return { pose: G.freePose(p, 0, ps), jets: { ...NOJ, down: (1 - seg(k, .04, .14)) + seg(k, .84, .92), roll, rollSign: k < .5 ? 1 : -1 }, mist: k > .96 ? { c: [2.5, v, 0], k: seg(k, .96, 1) } : undefined };
  }
  const k = seg(tau, 3.05, FLIP);
  return { pose: G.freePose([lerp(2.5, .5, out3(k)), v, 0], 0, 0), jets: NOJ, mist: { c: [2.5, v, 0], k: .2 + .8 * k } };
}
/** the jets' use over the kickflip, in full-jet seconds (it drains only while jets fire) */
const gasUsed = (tau: number) => { let used = 0; for (let x = 0; x < Math.min(tau, FLIP); x += .05) { const j = flipAt(x).jets; used += (j.down + .5 * j.roll) * .05; } return used; };
/** what the gauge shows at the landing: nearly empty. The caption says the gas lasts seconds (about 2 s at full
 *  thrust); a gauge still half full after the hop read as a contradiction */
const GAS_END = .08, GAS_HOP = gasUsed(FLIP);
/** fraction of the gas left during the kickflip */
const gasAt = (tau: number) => clamp(1 - gasUsed(tau) / GAS_HOP * (1 - GAS_END), 0, 1);
/** the roll beat replays the leave with its roll slowed to a third (the bubble's chip: SLOWED ×3): action time tau runs
 *  at 1/3 of real time over the roll and the start of the hover, easing in and out of it; the bubble closes as the
 *  slowing ends, so everything it shows is slowed. WARP maps real seconds since the action started to tau */
const SLOW = { a: 1.35, b: 1.6, c: 3.05, d: 3.3, k: 1 / 3 };
const slowRate = (tau: number) => tau < SLOW.a || tau > SLOW.d ? 1 : tau < SLOW.b ? lerp(1, SLOW.k, (tau - SLOW.a) / (SLOW.b - SLOW.a)) : tau <= SLOW.c ? SLOW.k : lerp(SLOW.k, 1, (tau - SLOW.c) / (SLOW.d - SLOW.c));
const WARP: { x: number; tau: number }[] = (() => { const out = [{ x: 0, tau: 0 }]; let x = 0, tau = 0; const d = 1 / 400; while (tau < LEAVE) { x += d / slowRate(tau + d / 2); tau += d; out.push({ x, tau }); } return out; })();
const LEAVE_SLOW = WARP[WARP.length - 1].x;
function warpTau(x: number) {
  if (x <= 0) return 0; if (x >= LEAVE_SLOW) return LEAVE;
  let lo = 0, hi = WARP.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (WARP[m].x <= x) lo = m; else hi = m; }
  const A0 = WARP[lo], B0 = WARP[hi]; return A0.tau + (B0.tau - A0.tau) * (x - A0.x) / Math.max(1e-9, B0.x - A0.x);
}
const unwarp = (tau: number) => (WARP.find(w => w.tau >= tau) || WARP[WARP.length - 1]).x;

type Seg = { c: Clock; from: G.Pose; fromKey?: PoseKey; start: G.Pose; startKey?: PoseKey; tA: number; tB: number; jump: boolean; dissolve: boolean; act: Act; aA: number; aB: number; end: G.Pose; endKey?: PoseKey };
let SEGS: Seg[] = [];
/** a landing's mist: from `at`; `gone` (a dissolve away from the landing pose) fades it out with that pose */
let LAST_MIST: { at: number; c: V3; gone?: [number, number] }[] = [];
/** the cross-dissolve of a dissolve segment: its share of [tA, tB] (the camera move) */
const DISSOLVE: [number, number] = [.15, .85];
function actWindow(c: Clock, act: Act): [number, number] {
  switch (act) {
    case 'climb': return [c.settleEnd + .3, c.settleEnd + .3 + 4.6];
    case 'climbLate': { const e = c.at('stop') - .35; return [e - 4.6, e]; }
    case 'reverse': return [c.a, c.a + 4.2];
    case 'toVertical': return [c.a, c.a + Math.max(c.M + .9, 2.6)];
    case 'toCeiling': return [c.a, c.a + Math.max(c.M + .6, 2.4)];
    // read first, then watch: the hop leaves a second after its chip (QA: no new text in the second before an action;
    // ACT_AFTER keeps a frame's margin over that second)
    case 'leave': {
      if (c.id === 'hop' && c.items.chip) { const a = c.at('chip') + ACT_AFTER; return [a, a + LEAVE]; }
      return c.id === 'hop' || c.id === 'land' || c.id === 'hover' ? [c.settleEnd + .4, c.settleEnd + .4 + LEAVE] : [c.textAt + 1.0, c.textAt + 1.0 + LEAVE];
    }
    // the slowed roll starts a second after its chip (its SLOWED ×3 is on the bubble's chip, up before the caption)
    case 'leaveSlow': { const a = (c.items.chip ? c.at('chip') : c.typedAt) + ACT_AFTER; return [a, a + LEAVE_SLOW]; }
    // the hop starts only after its last plate (the gauge) has been up for a label gap: one new thing at a time
    case 'kickflip': { const a = lastItemAt(c, c.textAt + .2) + K.PACE.itemGap; return [a, a + FLIP]; }
    default: return [c.a, c.a];
  }
}
/** the time of a beat's last scheduled item (or `none`) */
const lastItemAt = (c: Clock, none: number) => Math.max(none, ...Object.values(c.items).filter(it => !it.carried).map(it => it.at));
/** the plan for a beat in this cut: the short cut opens on the car already hanging (its first frame is the cover), and
 *  its notice and hold stay where its last beat left the car (they keep that camera: holdCam). The X trim is the short
 *  without its xDrop beats, so a NARRATED X trim plans as the short does (a narrated short is over X's 2:20, so its
 *  trim is made: planned as the long cut, it opened on the parked car and moved the car up out of the notice's held
 *  camera, the notice's leader pointing at the empty overhang). Voice off, the x cut keeps its plan, byte-identical
 *  (the English short fits X, so no English X trim is made) */
const planOf = (c: Clock, cut: string, narrated = false): Plan => {
  const short = cut === 'short' || (cut === 'x' && narrated);
  if (short && c.id === 'demo') return { start: 'ceiling' };
  if (short && (c.id === 'notice' || c.id === 'hold')) return {};
  // the short goes from the landing straight to the wing stand, with no chapter card between: the car, landed on the
  // parking spot but facing the other way, cross-dissolves to its parked pose during the camera move, and the landing
  // mist goes with it (the fade out and in left the mist alone on the slab for half a second). The long cut keeps its
  // fade, behind the chapter card
  if (short && c.id === 'wings') return { ...PLAN.wings, dissolve: true };
  return PLAN[c.id] || {};
};
function setup(T: Timeline) {
  SEGS = []; LAST_MIST = [];
  const narrated = !!T.voice;
  const first = T.beats[0] ? planOf(T.beats[0], T.cut.name, narrated).start : undefined;
  let prev: G.Pose = poseOf(first || 'park'), prevKey: PoseKey | undefined = first || 'park';
  T.beats.forEach(c => {
    const pl = planOf(c, T.cut.name, narrated), startKey = pl.start ?? prevKey, start = pl.start ? poseOf(pl.start) : prev;
    const tA = c.a, tB = c.a + Math.max(c.M, 1.3), act = pl.act || 'none';
    const jump = !!(startKey && prevKey && startKey !== prevKey && (pl.cut || !(TRACK[startKey] !== undefined && TRACK[prevKey] !== undefined)));
    // a dissolve only between two poses on the same spot (within half a metre); anywhere else it stays a fade
    const dissolve = jump && !!pl.dissolve && Math.hypot(...sub(start.p, prev.p)) < .5;
    const [aA, aB] = actWindow(c, act);
    const endKey = pl.end ?? startKey, end = pl.end ? poseOf(pl.end) : start;
    SEGS.push({ c, from: prev, fromKey: prevKey, start, startKey, tA, tB, jump, dissolve, act, aA, aB, end, endKey });
    if (dissolve) { const m = LAST_MIST.filter(x => x.at <= tA).pop(); if (m) m.gone = [lerp(tA, tB, DISSOLVE[0]), lerp(tA, tB, DISSOLVE[1])]; }
    if (act === 'leave') LAST_MIST.push({ at: aA + 5.0, c: [6.6, 0, 0] });
    if (act === 'leaveSlow') LAST_MIST.push({ at: aA + unwarp(5.0), c: [6.6, 0, 0] });
    if (act === 'kickflip') LAST_MIST.push({ at: aA + 3.0, c: [2.5, G.HOP_V, 0] });
    prev = end; prevKey = endKey;
  });
}
/** the car at time t: its pose, opacity (a pose jump between beats fades out and in), whether it moves, its jets;
 *  during a dissolve, `from` is the old pose fading out (drawn under the new one, each as one flat picture: `flat`) */
function carAt(t: number): { pose: G.Pose; op: number; moving: boolean; jets: Jets; tau?: number; act?: Act; jt?: number; from?: { pose: G.Pose; op: number }; flat?: boolean } {
  if (!SEGS.length) return { pose: poseOf('park'), op: 1, moving: false, jets: NOJ };
  let sg = SEGS[0]; for (const x of SEGS) if (t >= x.c.a) sg = x;
  if (t < sg.tB && (sg.startKey !== sg.fromKey)) {
    const k = seg(t, sg.tA, sg.tB);
    if (sg.dissolve) { const d = inOut(seg(k, DISSOLVE[0], DISSOLVE[1])); return { pose: sg.start, op: d, moving: false, jets: NOJ, from: { pose: sg.from, op: 1 - d }, flat: true }; }
    if (sg.jump) return k < .5 ? { pose: sg.from, op: 1 - seg(k, 0, .4), moving: false, jets: NOJ } : { pose: sg.start, op: seg(k, .6, 1), moving: false, jets: NOJ };
    if (sg.act === 'none' || sg.aA > sg.tA + .01) return { pose: trackDrive(TRACK[sg.fromKey!]!, TRACK[sg.startKey!]!, k), op: 1, moving: true, jets: NOJ };
  }
  if (sg.act !== 'none' && t >= sg.aA && t < sg.aB) {
    const tau = t - sg.aA, k = (t - sg.aA) / (sg.aB - sg.aA);
    if (sg.act === 'leave') { const m = leaveAt(tau); return { pose: m.pose, op: 1, moving: true, jets: m.jets, tau, act: sg.act }; }
    // slow motion: the jets' gas runs on the slowed clock too
    if (sg.act === 'leaveSlow') { const w = warpTau(tau), m = leaveAt(w); return { pose: m.pose, op: 1, moving: true, jets: m.jets, tau: w, act: sg.act, jt: sg.aA + w }; }
    if (sg.act === 'kickflip') { const m = flipAt(tau); return { pose: m.pose, op: 1, moving: true, jets: m.jets, tau, act: sg.act }; }
    const s0 = sg.act === 'reverse' ? G.S_CEIL : sg.act === 'toCeiling' ? G.S_V : -7;
    const s1 = sg.act === 'reverse' ? -7 : sg.act === 'toVertical' ? G.S_V : G.S_CEIL;
    return { pose: trackDrive(s0, s1, k), op: 1, moving: true, jets: NOJ, tau, act: sg.act };
  }
  return { pose: t < sg.aA ? sg.start : sg.end, op: 1, moving: false, jets: NOJ };
}
const mistAt = (t: number) => { let m: { c: V3; k: number; op: number } | null = null; LAST_MIST.forEach(x => { if (t >= x.at && t < x.at + 7) m = { c: x.c, k: seg(t, x.at, x.at + .7), op: (1 - seg(t, x.at + 3, x.at + 7)) * (x.gone ? 1 - inOut(seg(t, x.gone[0], x.gone[1])) : 1) }; }); return m as { c: V3; k: number; op: number } | null; };
const fanAngle = (t: number) => t * 2 * PI * 1.4;

/* ================= drawing ================= */
type WS = {
  car?: { ghost?: number; floorGhost?: boolean; lit?: Record<string, boolean>; hide?: boolean; show?: G.CarO['show'] };
  streams?: number; fans?: boolean; loop?: number; ghostCar?: { th: number; op: number } | null;
  wing?: { v: number; lit?: boolean; op?: number }; boxesLit?: boolean; under?: (c: Cam) => string; extra?: (c: Cam) => string;
};
const restWS = (): WS => ({ car: {} });
/** tone steps: the wall a step lighter, the car body a step darker (roles and tokens only, so every palette works) */
const WALL_TOK = () => ({ mid: col('structure', 'face'), shade: col('structure', 'mid') });
const CAR_TOK = (lit: boolean): Record<string, string> => (lit ? { mid: col('structure', 'shade') } : { face: col('structure', 'mid'), mid: col('structure', 'shade') });
function carSVG(c: Cam, pose: G.Pose, o: WS['car'], t: number, op = 1) {
  const g = clamp(o?.ghost ?? 0), lit = o?.lit, fa = fanAngle(t);
  let s = '';
  const pass = (ghost: boolean, a: number) => { if (a <= .003) return ''; return G.carLayers(pose, { ghost, inside: ghost, floorGhost: ghost && o?.floorGhost, lit, fanA: fa, show: o?.show, k: c.k }).map(l => K.em(l.shapes, c, l.role, l.state || 'normal', { op: a, tok: l.role === 'structure' && !ghost ? CAR_TOK(l.state === 'lit') : undefined })).join(''); };
  if (g < .999) s += pass(false, op * (1 - g));
  if (g > .001) s += pass(true, op * g);
  return s;
}
/** the cold-gas jets: a pulse at the nozzle and a cone of dots that spread apart as they speed up */
function jetSVG(c: Cam, q: V3, dir: V3, k: number, t: number, len = 2.6, seed = 0, rk = 1) {
  if (k <= .01) return '';
  const d = unit(dir), [e1, e2] = K.basis(d), paths: number[][][] = [];
  for (let i = 0; i < 12; i++) {
    const a = i * 2.39996 + seed, sp = .12 + .22 * ((i * .618 + seed) % 1), side = add(mul(e1, Math.cos(a) * sp), mul(e2, Math.sin(a) * sp));
    paths.push([scr(c, add(q, mul(d, .05))), scr(c, add(add(q, mul(d, len * .45)), mul(side, len * .3))), scr(c, add(add(q, mul(d, len)), mul(side, len * .75)))]);
  }
  const r = Math.max(3.6, Math.min(7, c.k * .07)) * rk;
  // a meaning-carrying mark: checked against the darker tone it can cross (the wall, the slab)
  K.mark('jets', live('air'), k, JET_ON());
  return K.particles(paths, t, { role: 'air', op: k, r, speed: 1.6, seed }) + K.pulse(scr(c, q), (t * 2.2 + seed) % 1, live('air'));
}
/** what the jets and the arrows over the site are drawn on, at worst: the darker tone of the wall and the slab */
const JET_ON = () => col('structure', 'mid');
function jetsSVG(c: Cam, pose: G.Pose, j: Jets, t: number) {
  let s = '';
  if (j.rear > 0) G.NOZ.rear.forEach((q, i) => { s += jetSVG(c, G.toW(pose, q), G.dirW(pose, G.NOZ_DIR.rear), j.rear, t, 3.4, i * .3); });
  // the roll: the lift jets on the rollSign side fire alone, an off-centre push that turns the car about its long axis
  // (the other side's lift jets then stop the turn); the hover fires every lift jet
  const liftSide = (q: V3) => Math.sign(q[1]) === Math.sign(j.rollSign);
  // the roll's jets are drawn longer and bolder than the hover's: they are what the roll beat is about
  G.NOZ.down.forEach((q, i) => { const rl = liftSide(q) ? j.roll : 0, k = Math.min(1, j.down + rl); if (k > .01) s += jetSVG(c, G.toW(pose, q), G.dirW(pose, G.NOZ_DIR.down), k, t, rl > j.down ? 2.9 : 2.1, i * .41, rl > j.down ? 1.35 : 1); });
  return s;
}
function mistSVG(c: Cam, m: { c: V3; k: number; op: number } | null) {
  if (!m || m.op <= .01) return '';
  const R = .5 + .9 * out3(m.k), ps = [[1.6, .9], [-1.7, .8], [1.4, -1.1], [-1.5, -1.0], [2.6, 0], [-2.6, .1]].map(([x, y], i) => K.puff(add(m.c, [x * R, y * R, 0]), R * (.62 - i * .04), 0));
  // the cloud reads by its outline (its fill is the air's palest tone): the outline is the mark, on the slab, and is
  // drawn at full strength (at .85 it fell to 2.7:1 on the slab in colour-light)
  K.mark('mist', col('air', 'stroke'), m.op, col('ground', 'mid'));
  return K.em(K.union(ps as any, 'face'), c, 'air', 'normal', { op: m.op });
}
/** the 10 m loop (the loop beat): a ghost circle continuing the rise, and the ghost car riding it */
function loopSVG(c: Cam, op: number, gc: { th: number; op: number } | null | undefined) {
  if (op <= .003) return '';
  let s = pathEl(K.ringFrame([0, 0, 10], [1, 0, 0], [0, 0, 1], 10, 96).map(q => scr(c, q)), col('structure', 'shade'), 1.6 * K.SW, { dash: K.DASH, op });
  if (gc && gc.op > .003) {
    const th = gc.th, pose = G.freePose([-10 * Math.sin(th) + Math.sin(th) * .1, 0, 10 - 10 * Math.cos(th) + Math.cos(th) * .1], th, 0);
    s += G.carLayers(pose, { ghost: true, noCabin: false }).filter(l => l.role === 'structure').map(l => K.em(l.shapes, c, 'structure', 'normal', { op: gc.op })).join('');
  }
  return s;
}
function draw(v: View, t: number) {
  const c = v.cam, ws: WS = v.ws || restWS();
  K.setLOD(c.k);
  let s = K.em(G.slab(), c, 'ground') + K.em(G.pad(), c, 'ground');
  if (ws.under) s += ws.under(c);
  const W = G.wall();
  const wt = WALL_TOK();
  s += K.em(W.back, c, 'structure', 'normal', { tok: wt }) + K.em(W.front, c, 'structure', 'normal', { tok: wt }) + K.em(W.ghost, c, 'structure');
  if (ws.loop) s += loopSVG(c, ws.loop, ws.ghostCar);
  const car = carAt(t), mist = mistAt(t);
  const items: { d: number; svg: () => string }[] = [];
  G.ROW.forEach(b => items.push({ d: b.u + G.HOP_V + b.h / 2, svg: () => K.em(G.boxShapes(b), c, 'structure', ws.boxesLit ? 'lit' : 'normal') }));
  const ws0 = ws.wing || { v: 0 };
  items.push({ d: G.WING.c[0] + G.WING.c[1] + 1, svg: () => G.wingStand().map((sh, i) => K.em(sh, c, i === 2 ? 'structure' : 'ground', i === 2 && ws0.lit ? 'lit' : 'normal')).join('') });
  // a dissolve draws each pose as one flat picture (group opacity), the old one under the new: at half strength each
  // the car's own hidden faces never show through
  const flat = (pose: G.Pose, op: number) => (op <= .003 ? '' : `<g opacity="${op.toFixed(3)}">${carSVG(c, pose, ws.car, t, 1)}</g>`);
  if (!ws.car?.hide && car.flat) items.push({ d: dot3(G.carC(car.pose), K.VIEW) * 1 + 2, svg: () => flat(car.from!.pose, car.from!.op) + flat(car.pose, car.op) });
  else if (!ws.car?.hide) items.push({ d: dot3(G.carC(car.pose), K.VIEW) * 1 + 2, svg: () => carSVG(c, car.pose, ws.car, t, car.op) });
  items.sort((a, b) => a.d - b.d).forEach(it => { s += it.svg(); });
  if (car.op > .5) s += jetsSVG(c, car.pose, car.jets, car.jt ?? t);
  s += mistSVG(c, mist);
  // the car moving is the beat's ACTION: captions stay off it, and no label arrives while it runs (QA)
  if (car.moving && car.op > .5) K.action('car', c, G.carHull(car.pose, .3));
  if (car.jets.down + car.jets.roll + car.jets.rear > .05) K.moving('jets', c, [...G.carHull(car.pose, 1.0), add(car.pose.p, [0, 0, -2.2])]);
  if (ws.extra) s += ws.extra(c);
  return s;
}

/* ================= overlays: forces (one scale: 1 W = FW metres), streams, chips ================= */
type AStyle = 'solid' | 'hollow' | 'dashed' | 'double';
function arrowS(A0: number[], B: number[], style: AStyle, colr: string, op = 1, scale = 1, on = JET_ON()) {
  const L = Math.hypot(B[0] - A0[0], B[1] - A0[1]); if (L < 6 || op <= .003) return '';
  K.mark('force:' + style, colr, op, on);
  const d = [(B[0] - A0[0]) / L, (B[1] - A0[1]) / L], n = [-d[1], d[0]], U = K.FR.U * scale;
  const hl = Math.min(L * .55, 26 * U), hw = 12 * U, sw = 5.5 * U, base = [B[0] - d[0] * hl, B[1] - d[1] * hl];
  const head = [B, [base[0] + n[0] * hw, base[1] + n[1] * hw], [base[0] - n[0] * hw, base[1] - n[1] * hw]];
  let s = '';
  if (style === 'double') [1, -1].forEach(k => { const o = sw * .85 * k; s += pathEl([[A0[0] + n[0] * o, A0[1] + n[1] * o], [base[0] + n[0] * o + d[0] * 2, base[1] + n[1] * o + d[1] * 2]], colr, sw * .62, { cap: 'butt' }); });
  else if (style === 'dashed') s += pathEl([A0, base], colr, sw, { dash: `${f1(11 * U)} ${f1(7 * U)}`, cap: 'butt' });
  else s += pathEl([A0, [base[0] + d[0] * 2, base[1] + d[1] * 2]], colr, sw, { cap: 'butt' });
  // the head is what makes it read as a force: no label may cover it (QA label-on-mark)
  K.keepClear('arrowhead:' + style, head, op);
  if (style === 'hollow') s += `<path d="${K.pth(head, true)}" fill="${page().surface}" stroke="${colr}" stroke-width="${f1(3 * U)}" stroke-linejoin="round"/>`;
  else if (style === 'dashed') s += pathEl([head[1], B, head[2]], colr, sw * .85);
  else s += `<path d="${K.pth(head, true)}" fill="${colr}" stroke="${colr}" stroke-width="1.5" stroke-linejoin="round"/>`;
  return op < .999 ? `<g opacity="${op.toFixed(3)}">${s}</g>` : s;
}
const arrowW = (c: Cam, from: V3, dir: V3, len: number, style: AStyle, colr: string, op = 1, scale = 1, on?: string) => arrowS(scr(c, from), scr(c, add(from, mul(unit(dir), len))), style, colr, op, scale, on);
/** the suction / downforce drawing: a row of n short arrows from a toward b, each along dir, to scale (W units) */
function tickRow(c: Cam, a: V3, b: V3, dir: V3, W: number, grow: number, op = 1, n = 5, on?: string) {
  let s = ''; const colr = live('air');
  for (let i = 0; i < n; i++) { const q = K.lerp3(a, b, n === 1 ? .5 : i / (n - 1)); s += arrowW(c, q, dir, W * FW * grow, 'solid', colr, op, .72, on); }
  return s;
}
const FCOL = { weight: () => col('ground', 'stroke'), normal: () => col('structure', 'stroke'), grip: () => col('structure', 'stroke'), thrust: () => col('power', 'stroke') };
/** an arrow grows over the 0.6 s before its label appears (cause first, then its name), and leaves with the reading */
const growK = (b: Clock, id: string, t: number) => (b.items[id] ? out3(seg(t, b.at(id) - .7, b.at(id) - .1)) * shrinkK(b, t) : 0);
/** arrows shrink away only once their labels have faded (a shrinking arrowhead never slides under a label) */
const shrinkK = (b: Clock, t: number) => 1 - seg(t, b.readEnd + .3, b.readEnd + .8);
/** the claim-status chip: top-left of the world region in 16:9; in 9:16 opposite the caption band */
function chip(b: Clock, t: number, band: 'top' | 'bottom' = 'top', at?: number[]) {
  // a beat may carry a second chip for the other cut's caption (twog: the short's caption adds our inference)
  const id = b.items.chip ? 'chip' : b.items.chip2 ? 'chip2' : ''; if (!id) return '';
  const S = K.FR.safe;
  const p = at || (K.FR.vertical ? (band === 'bottom' ? [S.x0 + 6, K.FR.world.y0 + 40] : [S.x0 + 6, S.y1 - 40]) : [S.x0 + 6, K.FR.world.y0 + 36]);
  return K.tagItem(b, id, t, p[0], p[1], 'start');
}
/** the underfloor air: from the skirt edges, rearward under the floor, up through the fans and out of the back */
function underflowPaths(pose: G.Pose): V3[][] {
  const out: V3[][] = [];
  [.8, .3, -.3, -.8].forEach((y, i) => {
    const fy = G.FANS[i][1];
    out.push([[1.9, y * 1.12, .03], [1.4, y, .07], [-.6, y * .9, .07], [-1.4, fy, .08], [-1.62, fy, .2], [-1.62, fy, .42], [-1.95, fy * .9, .5], [-2.6, fy * .9, .58], [-3.6, fy * .9, .72]].map(q => G.toW(pose, q as V3)));
  });
  return out;
}
function streamsSVG(c: Cam, pose: G.Pose, t: number, op: number, liveOn: boolean, on = col('ground', 'mid')) {
  if (op <= .003) return '';
  K.mark(liveOn ? 'comets' : 'comets-rest', liveOn ? live('air') : col('air', 'stroke'), Math.min(1, op * (liveOn ? 1 : 1.4)), on);
  return underflowPaths(pose).map((P0, i) => cometsW(c, P0, t * 2.4 + i * 1.3, 5, .7, op, liveOn)).join('');
}
/** the stream drawing with comets thick enough to read over a ghosted body: a faint path, comets riding it */
function cometsW(c: Cam, pts: V3[], phase: number, n: number, len: number, op: number, liveOn: boolean) {
  const S = pts.map(q => scr(c, q)); let Lw = 0; for (let i = 1; i < pts.length; i++) Lw += K.len3(sub(pts[i], pts[i - 1]));
  let o = pathEl(S, col('air', 'shade'), 1.5 * K.SW, { op: op * .8 });
  const w = Math.max(3.4, Math.min(7, c.k * .035)) * (K.FR.vertical ? 1.15 : 1);
  for (let k = 0; k < n; k++) {
    const d = ((phase + k * Lw / n) % Lw + Lw) % Lw, f = clamp(d / (Lw * .1)) * clamp((Lw - d) / (Lw * .1)); if (f <= 0) continue;
    o += pathEl(K.subPath(S, Math.max(0, (d - len) / Lw), d / Lw), liveOn ? live('air') : col('air', 'stroke'), w, { op: Math.min(1, op * (liveOn ? 1 : 1.4)) * f });
  }
  return o;
}

/* ================= cameras: world targets framed per aspect (16:9 rect | 9:16 rect, fractions of the frame) ================= */
type Rect = [number, number, number, number];
const shot = (pts: () => V3[], h: Rect, v: Rect, o: { kMax?: number; ax?: number; ay?: number } = {}) => () => K.shotFit(pts(), h, v, o);
/** a shot with its own 9:16 rect for a narrated cut (vN, when K.narratedLang() is set); voice off it is exactly
 *  shot(pts, h, v), so the English cuts are byte-identical. A narrated cut is a new render held to today's QA (v2:
 *  subject-in-ui), which the English short shipped before (v1): where the English 9:16 framing puts a labelled part or
 *  a caption's subject under the platform UI (below the safe area's y1, 1497), the narrated cut frames it higher, and
 *  keeps the subject itself (not only the caption's anchor on it) above y1 and its centre left of x 900 (DAILY.md 3) */
const shotN = (pts: () => V3[], h: Rect, v: Rect, vN: Rect) => () => K.shotFit(pts(), h, K.narratedLang() ? vN : v);
const WALLB: V3[] = [[-10.5, -2, 0], [-10.5, 2, 0], [-10.5, -2, 17.5], [-3, 2, 17.5], [1.2, -2, 16.5], [1.2, 2, 16.5], [0, 2, 0], [10, 2, 0], [10, -2, 0]];
const PARK = () => G.onTrack(-7);
const SHOTS = {
  wide: shot(() => WALLB, [.05, .17, .6, .92], [.05, .42, .95, .93]),
  wall: shot(() => [[-10.5, -2, 0], [-10.5, 2, 0], [-10.5, -2, 17.5], [-3, 2, 17.5], [1.2, -2, 16.5], [1.2, 2, 16.5], [4, 0, 0]], [.08, .17, .58, .93], [.06, .42, .94, .93]),
  loop: shot(() => [[-10.5, 0, 0], [-10.5, 0, 20.5], [10.5, 0, 20.5], [10.5, 2, 0], [-3, -2, 17.5], [12, 0, 0]], [.05, .16, .6, .93], [.05, .41, .95, .92]),
  // 9:16 narrated (the hop beat): the drop, the roll and the landing all above the platform UI. The English framing
  // landed the car at y 1568-1785 under the 'set it down' caption; the narrated one is about 0.73 of its scale, from
  // the car on the lip just under the caption plate (y 761) to the landed car (bottom y 1482, above y1 1497)
  land: shotN(() => [[-10.5, -2, 0], [-3, -2, 17.5], [1.2, 2, 16.5], [10, 2, 0], [10, -2, 0], [9, 0, 6]], [.05, .17, .6, .92], [.05, .42, .95, .93], [.05, .405, .95, .772]),
  // the roll, closer: the car under the lip, the arc it falls along while it rolls, the hover and the landing
  roll: shot(() => [[-4.5, -2, 17.4], [-4.5, 2, 17.4], [1.2, 2, 16.6], [1.2, -2, 16.6], [8.8, 2.2, 0], [8.8, -2.2, 0], [4.6, -2.2, 0], [7.5, 0, 5]], [.05, .17, .6, .92], [.05, .42, .95, .93]),
  // 9:16 frames the whole parked car too (the fans beat dives into it from here)
  wings: () => K.FR.vertical ? K.fit([[11, -11.5, 0], [19, -11.5, 0], [19, -6.5, 0], [11, -6.5, 4.4], [15, -9, 4.8], [12, -9, 0], ...G.carHull(PARK(), .2)], [.04, .44, .98, .95]) : K.fit([[10, -11.5, 0], [19, -11.5, 0], [19, -6.5, 0], [10, -6.5, 4.4], [15, -9, 4.6], ...G.carHull(PARK())], [.05, .2, .64, .92]),
  park: shot(() => G.carHull(PARK(), .5), [.04, .2, .52, .9], [.04, .45, .96, .88]),
  parkB: shot(() => G.carHull(PARK(), .5), [.04, .26, .5, .9], [.08, .7, .92, .97]),
  // 9:16 sits a little higher, so the WEIGHT plate has room under the weight arrow inside the safe area
  vert: shot(() => [...G.carHull(G.onTrack(G.S_V), .4), add(G.carC(G.onTrack(G.S_V)), [2 * FW + 1.2, 0, 0]), add(G.carC(G.onTrack(G.S_V)), [0, 0, -FW - .8]), [-10.6, 2, 6.5]], [.05, .2, .52, .92], [.03, .38, .9, .85]),
  ceil: shot(() => [...G.carHull(G.onTrack(G.S_CEIL), .4), [-3, 0, 17.6 + 2 * FW], [-3, 0, 16.4 - FW - 1.2], [-6.5, -2, 17.4], [.6, -2, 16.2]], [.06, .2, .58, .92], [.06, .42, .94, .9]),
  // the landed car on the ground, its plume back toward the wall and the 4 W arrow forward from its nose (the frame
  // keeps the room it gave the arrow at its earlier 0.62 scale: the picture is unchanged, the arrows shorter)
  thrust: shot(() => { const P0 = poseOf('landed'), nose = G.toW(P0, [2.3, 0, .55]); return [...G.carHull(P0, .3), add(nose, mul(P0.f, 4 * FW * .62 + .5)), G.toW(P0, [-5.4, 0, 1.2]), add(G.carC(P0), [0, 0, -FW * .62 - 1.0])]; }, [.05, .2, .6, .92], [.06, .42, .94, .9]),
  // 9:16 narrated: the car up out of the platform UI under the nozzle bubble, smaller and a little left, so the tanks
  // the TANKS plate names sit inside the safe area (the English framing put them at y 1667) and the plate, which stays
  // where it is, clears the car's nose
  ceilLow: shotN(() => [...G.carHull(G.onTrack(G.S_CEIL), .4), [-6.5, -2, 17.4], [.6, -2, 16.2]], [.06, .2, .58, .92], [.08, .74, .92, .97], [.04, .655, .81, .83]),
  ceilWide: shot(() => [[-10.5, -2, 9], [-10.5, 2, 9], [2, -2, 12], [2, 2, 12], [-3, 0, 19], [8, 0, 10]], [.05, .2, .58, .92], [.05, .42, .95, .92]),
  // 16:9: the whole run left of the caption's column (the car starts the hop at u = 22, bottom right)
  // (the car lands at u = 2.5 and slides to 0.5, its tail near u = -1.7: the frame keeps it inside the safe margin)
  // 9:16 narrated: the whole hop raised, a little smaller and to the left, so the car at its start, the seconds
  // caption's subject, sits inside the safe area and clear of the buttons' column (the English framing put it at
  // y 1578; raised at the same scale its centre was at x 908 and its nose at x 1034: now x 814 and 934, bottom y 1486);
  // the flight still passes under the gauge (the car's top at y 842, the gauge's bottom at 836)
  hop: shotN(() => [[-3.4, G.HOP_V, 0], [24.4, G.HOP_V, 0], [24.4, G.HOP_V - 1.2, 1.2], [11.5, G.HOP_V, 8.6], [11.5, G.HOP_V + 3.5, 0], [11.5, G.HOP_V - 3.5, 0], [-3.4, G.HOP_V, 4]], [.06, .2, .55, .93], [.07, .44, .95, .92], [.02, .42, .86, .755]),
  hopA: shot(() => G.carHull(G.freePose([22, G.HOP_V, 0], 0, 0), 1.2).concat([[16, G.HOP_V, 0]]), [.06, .22, .6, .92], [.06, .46, .94, .9]),
  // 16:9: the car high on the left, its caption under it and the plates in the column on the right
  hopB: shot(() => G.carHull(G.freePose([.5, G.HOP_V, 0], 0, 0), .7), [.05, .2, .5, .62], [.06, .37, .94, .64]),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
/** the default caption: 16:9 to the right of the subject at a fixed column; 9:16 a band */
/** the caption under a bubble (16:9) or as the top band (9:16) */
const capBubble = (B: { c: number[]; r: number }) => A(capH([B.c[0], B.c[1] + B.r], 'down', { gap: 30 }), capV([B.c[0], B.c[1] - B.r], 'top'));
const capR = (c: Cam, q: V3, band: 'top' | 'bottom' = 'top', x = 1240) => A(capH(scr(c, q), 'right', { x }), capV(scr(c, q), band));

/* ================= the beat library ================= */
/** earliest offsets (s after the caption's words) for items that must follow an animation; everything else is
 *  scheduled by the kit from the words */
const TIMING: Record<string, Record<string, number>> = {
  // hop: the mist label follows the landing (the leave runs from ACT_AFTER after the chip: chip + ACT_AFTER + LEAVE
  // after the words, the chip itself typeDur + itemDelay after them, at most 1.8 + 1.0 in the long cut)
  loop: { v36: 3.2, stop: 5.8 }, wings: { v100: 2.8, slow: 3.6, v200: 5.0, v200f: 5.0 }, hop: { mist: 1.8 + 1.0 + ACT_AFTER + LEAVE + .4 },
};
/** beats whose claim chip comes after their own plates (the wing's plates follow the air speeding up) */
const CHIP_LAST = new Set(['loop', 'wings']);
function itemsOf(id: string): ItemDef[] {
  const c = COPY[id], tm = TIMING[id] || {}, its: ItemDef[] = [];
  const own = (c.items || []).map(it => ({ ...it, ...(tm[it.id] !== undefined ? { at: tm[it.id] } : {}) }) as ItemDef);
  const ch: ItemDef[] = [...(c.chip ? [{ id: 'chip', text: c.chip, until: 'beat' as const }] : []), ...(c.chip2 ? [{ id: 'chip2', text: c.chip2, until: 'beat' as const }] : [])];
  if (CHIP_LAST.has(id)) its.push(...own, ...ch); else its.push(...ch, ...own);
  return its;
}
function beat(id: string, d: Omit<BeatDef, 'text' | 'short' | 'items'>): BeatDef {
  const c = COPY[id]; if (!c) throw new Error('no copy for beat ' + id);
  return { ...d, text: c.text, short: c.short, items: itemsOf(id) };
}
const carNow = (t: number) => carAt(t).pose;
/** the caption's leader withdraws into its plate as the car leaves the anchor, d0..d1 s after the beat's action
 *  starts: a leader never points at the empty spot the car has left (the plate stays put) */
function leadOff(b: Clock, t: number, d0: number, d1: number) {
  const sg = SEGS.find(x => x.c === b); if (!sg || sg.act === 'none') return 1;
  return 1 - inOut(seg(t, sg.aA + d0, sg.aA + d1));
}
const withLead = (cap: K.CapPlaceLike, k: number): K.CapPlaceLike => (k < 1 ? { ...cap, lead: k } : cap);
const lab = (b: Clock, id: string, t: number, from: number[], to: number[], anchor?: 'start' | 'middle' | 'end') => (b.items[id] ? K.label(b, id, t, from, to, anchor) : '');
const qty = (b: Clock, id: string, t: number, x: number, y: number, anchor: 'start' | 'middle' | 'end' = 'middle') => (b.items[id] ? K.qtyItem(b, id, t, x, y, anchor) : '');
const tagI = (b: Clock, id: string, t: number, x: number, y: number, anchor: 'start' | 'middle' | 'end' = 'middle') => (b.items[id] ? K.tagItem(b, id, t, x, y, anchor) : '');

/* ---------- chapter 1 ---------- */
const beats: Record<string, BeatDef> = {
  demo: beat('demo', {
    acc: 'structure', shot: SHOTS.wall,
    view: (b, t) => {
      const c = b.cam(t), car = carNow(t);
      const S = K.FR.safe;
      let over = tagI(b, 'nts', t, A(S.x0 + 6, S.x0 + 6), A(K.FR.world.y0 + 36 + 54 * K.FR.U, S.y1 - 40 - 50 * K.FR.U), 'start') + chip(b, t);
      const cp = scr(c, G.carC(car));
      over += lab(b, 'nob', t, cp, A([cp[0] - 60, cp[1] + 190], [cp[0] + 120, cp[1] + 230]), A('end', 'start') as any);
      return { level: 'L1', cam: c, ws: { car: { lit: { body: b.capUp(t) } } }, over, cap: capR(c, [1, 0, 16.5]) };
    },
  }),
  hop: beat('hop', {
    acc: 'power', shot: SHOTS.land,
    view: (b, t) => {
      const c = b.cam(t), m = mistAt(t);
      let over = chip(b, t);
      if (m) { const p = scr(c, add(m.c, [0, 0, .6])); over += lab(b, 'mist', t, p, A([p[0] + 170, p[1] + 90], [p[0] + 40, p[1] + 150]), A('start', 'middle')); }
      // the leader withdraws as the car drives off the lip (it pointed at the car on the overhang)
      return { level: 'L1', cam: c, ws: restWS(), over, cap: withLead(capR(c, [1, 0, 16.5]), leadOff(b, t, 1.0, 1.6)) };
    },
  }),
  plan: beat('plan', {
    acc: 'air', shot: shot(() => G.carHull(poseOf('landed'), .9), [.05, .22, .55, .92], [.06, .46, .94, .9]),
    view: (b, t) => {
      const c = b.cam(t), P0 = poseOf('landed'), gk = b.live(t, .5);
      const fansOn = t > b.at('fans') - .5 && t < b.readEnd, gasOn = t > b.at('gas') - .5 && t < b.readEnd;
      const ws: WS = { car: { ghost: gk * (1 - seg(t, b.readEnd, b.b)), lit: { fans: fansOn, tanks: gasOn, nozzles: gasOn } } };
      const fp = scr(c, G.toW(P0, [-1.62, -.52, .45])), gp = scr(c, G.toW(P0, G.TANK_SEAT));
      let over = chip(b, t) + lab(b, 'fans', t, fp, A([fp[0] - 40, fp[1] + 190], [fp[0] - 30, fp[1] + 260]), 'end') + lab(b, 'gas', t, gp, A([gp[0] + 30, gp[1] + 250], [gp[0] + 40, gp[1] + 290]), A('middle', 'start') as any);
      return { level: 'L1', cam: c, ws, over, cap: capR(c, G.toW(P0, [1.5, 0, 1.0]), 'top', 1200) };
    },
  }),
  /* ---------- chapter 2 ---------- */
  loop: beat('loop', {
    acc: 'structure', shot: SHOTS.loop,
    view: (b, t) => {
      const c = b.cam(t), lk = b.live(t, .6) * (1 - seg(t, b.readEnd, b.b));
      const g = loopRun(b, t), ws: WS = { car: {}, loop: lk, ghostCar: g };
      let over = '';
      if (g && g.op > .01) {
        const th = g.th, ctr: V3 = [-10 * Math.sin(th) * .9, 0, 10 - 10 * Math.cos(th) * .9];
        const vdir: V3 = [-Math.cos(th), 0, Math.sin(th)], spd = Math.sqrt(100 + 2 * 9.81 * (10 + 10 * Math.cos(th)));
        over += arrowW(c, ctr, vdir, .22 * spd, 'solid', col('structure', 'stroke'), g.op, .8) + arrowW(c, ctr, sub([0, 0, 10], ctr), 3.2, 'hollow', live('air'), g.op * clamp((th - .3) * 3), .8);
      }
      const top = scr(c, [0, 0, 20.4]);
      over += qty(b, 'v36', t, top[0], top[1] - 40 * K.FR.U, 'middle');
      const cp = scr(c, G.carC(G.onTrack(G.S_CEIL)));
      over += tagI(b, 'stop', t, A(cp[0] - 120, cp[0] - 40), A(cp[1] + 110, cp[1] + 130), 'end') + chip(b, t);
      return { level: 'L1', cam: c, ws, over, cap: capR(c, [10.2, 0, 10], 'top', 1260) };
    },
  }),
  wings: beat('wings', {
    acc: 'air', shot: SHOTS.wings,
    view: (b, t) => {
      const c = b.cam(t), V = wingSpeed(b, t);
      const ws: WS = { car: {}, wing: { v: V, lit: b.capUp(t) } };
      const W0 = G.WING.c, k = (V / 200) ** 2;
      let over = wingAir(c, t, V, b.live(t)) + wingForce(c, k, b.live(t) * (1 - seg(t, b.readEnd, b.b)));
      const qp = scr(c, add(W0, [0, 1.9, -.4]));
      const dy = A(50, 58) * K.FR.U;
      // 9:16 sits the stack a little higher, so the short's long F1 plate clears the parked car's roof (and stays under
      // the AIR SLOWED tag)
      const y0 = qp[1] - A(0, 2.85) * dy;
      over += qty(b, 'parked', t, qp[0] - 24, y0, 'end') + qty(b, 'v100', t, qp[0] - 24, y0 + dy, 'end') + qty(b, 'v200', t, qp[0] - 24, y0 + 2 * dy, 'end') + qty(b, 'v200f', t, qp[0] - 24, y0 + 2 * dy, 'end');
      const sp = scr(c, add(W0, [-3.2, 0, 2.6])), cap = capR(c, add(W0, [.7, -1.3, .1]), 'top', 1300);
      // 9:16: the chip under the caption band on the left (at the bottom it would sit on the parked car). A narrated
      // cut's plate (Indic lines are larger, and the plate is laid out for every sentence) can reach past y 674 and
      // cover it: there the chip keeps the English cut's 38 px under the plate (the English plate ends at y 636)
      let chipY = 700;
      if (K.FR.vertical && b.voice) { const P = K.capPlace(b.text, cap, b.voice.text); chipY = Math.max(700, P.box[1] + P.box[3] + 38 + K.chipBox('').h / 2); }
      over += tagI(b, 'slow', t, sp[0], sp[1] - A(0, 40), 'middle') + chip(b, t, 'top', A(undefined as any, [K.FR.safe.x0 + 6, chipY]));
      return { level: 'L1', cam: c, ws, over, cap };
    },
  }),
};
/* the ghost car on the 10 m loop: real time, energy conserved (36 km/h at the top) */
const LOOPT: { t: number; th: number }[] = (() => { const out = [{ t: 0, th: 0 }]; let th = 0, t = 0; const dt = 1 / 200; while (th < 2 * PI) { const v = Math.sqrt(100 + 2 * 9.81 * (10 + 10 * Math.cos(th))); th += v / 10 * dt; t += dt; out.push({ t, th }); } return out; })();
const LOOP_DUR = LOOPT[LOOPT.length - 1].t, LOOP_TOP = LOOPT.find(x => x.th >= PI)!.t;
function loopRun(b: Clock, t: number) {
  const t0 = b.at('v36') - .15 - LOOP_TOP, x = t - t0;
  if (x < -.6 || x > LOOP_DUR + .6) return null;
  const xx = clamp(x, 0, LOOP_DUR); let th = 0; for (const p of LOOPT) { if (p.t > xx) break; th = p.th; }
  return { th, op: seg(x, -.6, 0) * (1 - seg(x, LOOP_DUR, LOOP_DUR + .6)) };
}
/* the wing: air speed steps 0 -> 100 -> 200 km/h with the plates; downforce grows with its square */
function wingSpeed(b: Clock, t: number) {
  if (!b.items.v100) return 0;
  const v2 = b.items.v200 ? 'v200' : 'v200f';
  return 100 * inOut(seg(t, b.at('v100') - 1.4, b.at('v100') - .2)) + (b.items[v2] ? 100 * inOut(seg(t, b.at(v2) - 1.4, b.at(v2) - .2)) : 0);
}
function wingAir(c: Cam, t: number, V: number, op: number) {
  if (V < 1) return '';
  const W0 = G.WING.c, ph = (t * V / 3.6 / 10);   // shown 10 x slower than the air
  let s = '';
  [-.9, 0, .9].forEach((y, i) => [.75, -.55].forEach((z, j) => {
    const pts: V3[] = [[6, y, z], [2, y, z * (1 + .25 * (z > 0 ? 1 : -1))], [-2, y, z * .9], [-6, y, z]].map(q => add(W0, q as V3));
    s += K.stream(c, pts, ph + i * 1.7 + j * 2.9, { role: 'air', op: op * clamp(V / 40), live: true, n: 3, len: .9, on: col('ground', 'mid') });
  }));
  return s;
}
function wingForce(c: Cam, k: number, op: number) {
  const W0 = G.WING.c, a = add(W0, [0, -1.0, -.25]), b2 = add(W0, [0, 1.0, -.25]);
  let s = '';
  const ref = [scr(c, add(a, [0, 0, -FW])), scr(c, add(b2, [0, 0, -FW]))];
  s += pathEl(ref, page().muted, 1.6, { dash: '6 5', op: op * .9 });
  if (k > .002) s += tickRow(c, a, b2, [0, 0, -1], 1, k, op, 3);
  return s;
}
/* ---------- chapter 3: L2, the parked car close, body ghosted ---------- */
const parkC = () => G.carC(PARK());
function l2WS(t: number, b: Clock, o: { streams?: number; liveOn?: boolean; floor?: boolean } = {}): WS {
  const P0 = PARK();
  return { car: { ghost: 1, floorGhost: !o.floor, lit: { fans: !!o.liveOn, skirts: false, floor: !!o.floor }, show: { tanks: false, nozzles: false, seats: true, fans: true } },
    extra: c => streamsSVG(c, P0, t, o.streams ?? .35, !!o.liveOn) };
}
/** 9:16 stacks the small beat's chip and plate between the caption band and this bubble (151 px from the plate's
 *  bottom to the bubble's top). A narrated cut's plate is taller (Indic lines are larger, and the plate is laid out
 *  for every sentence), so there the bubble moves down by as much as it needs to keep that room; voice off, it stays.
 *  (Each beat measures its own plate: no 9:16 cut has the pressure -> small hand-off, which would need one shift) */
const SEC_B = (b?: Clock) => {
  const B = A({ c: [1390, 418], r: 255 }, { c: [540, 1062], r: 275 });
  if (!K.FR.vertical || !b?.voice) return B;
  const P = K.capPlace(b.text, capV([B.c[0], B.c[1] - B.r], 'top'), b.voice.text);
  return { c: [B.c[0], B.c[1] + Math.max(0, P.box[1] + P.box[3] + 151 - (B.c[1] - B.r))], r: B.r };
};
/** a magnifier whose zoom cone is drawn UNDER the beat's plates and labels: [cone, for the start of \`over\`; the bubble
 *  itself, for \`overTop\`] (the kit registers the cone's tangents, and QA keeps every text off them) */
const bubble2 = (bb: K.Bubble, tl: number, leave: number): [string, string] => [K.bubbleCone(bb, tl, leave), K.bubble({ ...bb, cone: 'apart' }, tl, leave)];
/** the chip sits on the rim clear of the zoom cone and of the pressure arrows' heads: 16:9 lower right; 9:16 upper
 *  right, above the arrows' tails (at the bottom both cone lines ran under it), its top edge 24 px below the caption
 *  leader's end dot (at -1.05 it sat right under the dot, and the leader read as running into it; QA port-clear) */
function sectionBubble(b: Clock, t: number, c: Cam, mode: 'pressure' | 'small') {
  const B = SEC_B(b), src = scr(c, G.toW(PARK(), [0, 0, .4]));
  // continuity: pressure -> small is one bubble (no undraw and redraw)
  const keepIn = b.prev && (b.prev.id === 'pressure' || b.prev.id === 'small') && b.prev.id !== b.id;
  const keepOut = b.next && (b.next.id === 'small') && b.id === 'pressure';
  const tl = keepIn ? 9 : t - b.revealStart, leave = keepOut ? 0 : b.unreveal(t, .8);
  return bubble2({ src, r1: 46, c: B.c, r2: B.r, acc: accent(b.acc), chip: b.txt('sec'), chipA: A(.62, -.95), chipOp: b.op('sec', t), chipId: 'sec', inner: () => sectionSVG(B.c, B.r, b, t, mode) }, tl, leave);
}
/** the true-shape section across the car (NOT TO SCALE: the slot under the floor is drawn deep enough to hold dots) */
function sectionSVG(bc: number[], R: number, b: Clock, t: number, mode: 'pressure' | 'small') {
  const s = R / 1.45, cx = bc[0], gy = bc[1] + R * .42, PG = page();
  const Y = (y: number) => cx + y * s, Z = (z: number) => gy - z * s, zf = .3, zg = .07;
  let o = `<rect x="${f1(cx - R)}" y="${f1(gy)}" width="${f1(2 * R)}" height="${f1(R)}" fill="${col('ground', 'mid')}"/>` + pathEl([[cx - R, gy], [cx + R, gy]], col('ground', 'stroke'), 2.4);
  const body = [[-1.0, zf], [1.0, zf], [1.0, zf + .42], [.94, zf + .52], [.76, zf + .54], [.72, zf + .86], [.5, zf + 1.0], [-.5, zf + 1.0], [-.72, zf + .86], [-.76, zf + .54], [-.94, zf + .52], [-1.0, zf + .42]].map(([y, z]) => [Y(y), Z(z)]);
  o += `<path d="${K.pth(body, true)}" fill="${col('structure', 'face')}" stroke="${col('structure', 'stroke')}" stroke-width="${f1(2.2)}" stroke-linejoin="round"/>`;
  // cabin glass and the empty seat outline
  o += pathEl([[Y(-.62), Z(zf + .56)], [Y(-.5), Z(zf + .92)], [Y(.5), Z(zf + .92)], [Y(.62), Z(zf + .56)]], col('structure', 'shade'), 1.6);
  // floor and skirts (thick lines)
  o += pathEl([[Y(-.98), Z(zf)], [Y(.98), Z(zf)]], col('structure', 'stroke'), 4.2);
  [-.99, .99].forEach(y => { o += pathEl([[Y(y), Z(zf + .05)], [Y(y), Z(zg)]], col('structure', 'stroke'), 5.2, { cap: 'butt' }); });
  // the air: dense dots outside, sparse dots in the slot under the floor (they jitter in place)
  const inSlot = (x: number, y: number) => Math.abs(x - cx) < .93 * s && y < Z(zg + .02) && y > Z(zf - .03);
  const dots = (pts: number[][], r: number, op: number) => K.particles(pts.map(([x, y], i) => K.arcPts(x, y, 5, i, i + 2 * PI, 10)), t, { role: 'air', op, r, speed: .5 });
  const inBody = (x: number, y: number) => Math.abs(x - cx) < 1.06 * s && y > Z(zf + 1.06) - 6;
  const outside = DOTS_OUT.map(([dx, dy]) => [cx + dx * R, bc[1] + dy * R]).filter(([x, y]) => y < gy - 9 && !inBody(x, y) && Math.hypot(x - bc[0], y - bc[1]) < R - 10);
  const dk = b.live(t, .6);
  K.mark('section-dots', live('air'), dk, page().surface);
  for (let i = 0; i < outside.length; i += 24) o += dots(outside.slice(i, i + 24), 4.6, dk);
  const slot = [[-.7, .18], [-.15, .12], [.35, .21], [.8, .14]].map(([y, z]) => [Y(y), Z(z)]);
  o += dots(slot, 5, dk);
  // pressure arrows into the car: from outside (longer) and from the thinner air under the floor (shorter)
  const ak = mode === 'pressure' ? (b.items.chip ? out3(seg(t, b.at('chip') - 1.0, b.at('chip') - .3)) : 1) : 1;
  const ac = live('air');
  if (ak > 0) {
    [-.55, -.2, .2, .55].forEach(y => { o += arrowS([Y(y), Z(zf + 1.0) - 64], [Y(y), Z(zf + 1.0) - 64 + 58 * ak], 'solid', ac, 1, .6, PG.surface); });
    [-1, 1].forEach(sg => { o += arrowS([Y(1.0 * sg) + 66 * sg, Z(zf + .25)], [Y(1.0 * sg) + 66 * sg - 58 * ak * sg, Z(zf + .25)], 'solid', ac, 1, .6, PG.surface); });
    [-.5, 0, .5].forEach(y => { o += arrowS([Y(y), Z(zg - .02)], [Y(y), Z(zg - .02) - 44 * ak], 'solid', ac, 1, .5, PG.surface); });
  }
  return o;
}
/** the roll, seen from behind (the `roll` beat): the car's section turning about its long axis, in step with the slowed
 *  roll in the scene. Differential lift: the lift jets on one side fire alone and their push (a double-shaft arrow, the
 *  thrust's drawing) beside that side turns the car; then the other side's lift jets stop the turn, and the hover fires
 *  both (both pushes the same way). Schematic: HOW IT COULD WORK. */
const ROLL_B = () => A({ c: [1500, 712], r: 212 }, { c: [540, 1180], r: 250 });
function rollBubble(b: Clock, t: number) {
  if (!b.items.rv) return '';
  const B = ROLL_B(), sg = SEGS.find(x => x.c === b), car = carAt(t);
  // it closes as the slowing ends, once the hover has started (the car then lands in the scene, the reading carries on):
  // its chip says SLOWED ×3, and all it shows is slowed
  // it fades out as one piece (rim, fill, drawing and chip together): undrawn the kit's way, a rim with no tangents
  // shrinks to a stray arc at its top for a frame or two after the fill has gone
  const closeAt = sg ? sg.aA + unwarp(SLOW.d) : b.readEnd, fade = 1 - EASE(seg(t, closeAt, closeAt + .6));
  if (fade <= .003) return '';
  const chipOp = b.op('rv', t) * fade;
  const svg = K.bubble({ src: B.c, r1: 0, c: B.c, r2: B.r, acc: accent(b.acc), chip: b.txt('rv'), chipA: -PI / 2, chipOp, chipId: 'rv', noTangents: true, inner: () => rollSVG(B.c, B.r, car, !!sg && t >= sg.aB) }, t - b.revealStart, 0);
  return fade < .999 ? `<g opacity="${fade.toFixed(3)}">${svg}</g>` : svg;
}
function rollSVG(bc: number[], R: number, car: ReturnType<typeof carAt>, after: boolean) {
  const s = R / 2.05, z0 = .8, PG = page();
  const tau = car.act === 'leaveSlow' && car.tau !== undefined ? car.tau : after ? LEAVE : 0;
  // the roll angle: 0 upside down (as it leaves the lip) to PI upright (leaveAt's ps); theta turns the section
  const ps = PI * EASE(seg(tau, 1.7, 2.8)), th = PI + ps;
  const jt = car.jt ?? 0, j = car.act === 'leaveSlow' ? car.jets : NOJ;
  // car-local (y left, z up), seen from behind: +y on the left of the screen; rotated about the long axis at z0
  const P = (y: number, z: number) => { const dz = z - z0, yr = y * Math.cos(th) - dz * Math.sin(th), zr = y * Math.sin(th) + dz * Math.cos(th); return [bc[0] - yr * s, bc[1] - zr * s]; };
  const D = (dy: number, dz: number) => { const yr = dy * Math.cos(th) - dz * Math.sin(th), zr = dy * Math.sin(th) + dz * Math.cos(th); return [-yr, -zr]; };
  const zf = .3;
  let o = '';
  // tyres (seen end-on), the body section, the cabin glass and the empty seat line
  [-1, 1].forEach(sg => { o += `<path d="${K.pth([P(sg * .74, 0), P(sg * .98, 0), P(sg * .98, .66), P(sg * .74, .66)], true)}" fill="${col('structure', 'shade')}" stroke="${col('structure', 'stroke')}" stroke-width="2" stroke-linejoin="round"/>`; });
  const body = [[-1.0, zf], [1.0, zf], [1.0, zf + .42], [.94, zf + .52], [.76, zf + .54], [.72, zf + .86], [.5, zf + 1.0], [-.5, zf + 1.0], [-.72, zf + .86], [-.76, zf + .54], [-.94, zf + .52], [-1.0, zf + .42]].map(([y, z]) => P(y, z));
  o += `<path d="${K.pth(body, true)}" fill="${col('structure', 'face')}" stroke="${col('structure', 'stroke')}" stroke-width="2.2" stroke-linejoin="round"/>`;
  o += pathEl([P(-.62, zf + .56), P(-.5, zf + .92), P(.5, zf + .92), P(.62, zf + .56)], col('structure', 'shade'), 1.6);
  // the long axis, end-on (a ring with a dot), the turn's centre
  const ax = P(0, z0);
  o += `<circle cx="${f1(ax[0])}" cy="${f1(ax[1])}" r="7" fill="none" stroke="${PG.muted}" stroke-width="1.6"/><circle cx="${f1(ax[0])}" cy="${f1(ax[1])}" r="2.4" fill="${PG.muted}"/>`;
  // the nozzles: a lift nozzle under each sill, exhaust down (the reported lift nozzles behind the wheels)
  const NZ = { lift: (sg: number) => ({ q: [sg * .86, zf - .02], ex: -1 }) };
  [-1, 1].forEach(sg => { const p = P(NZ.lift(sg).q[0], NZ.lift(sg).q[1]); o += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="4.2" fill="${col('power', 'stroke')}"/>`; });
  // which jets fire: the roll (the lift jets on the rollSign side alone), the hover's lift jets on both sides
  const fire: { sg: number; kind: 'lift'; k: number }[] = [];
  [-1, 1].forEach(sg => {
    const kl = Math.min(1, j.down + (sg === Math.sign(j.rollSign) ? j.roll : 0));
    if (kl > .02) fire.push({ sg, kind: 'lift', k: kl });
  });
  fire.forEach((f, i) => {
    const n = NZ[f.kind](f.sg), p = P(n.q[0], n.q[1]), d = D(0, n.ex), e = [-d[1], d[0]], len = 1.05 * s, paths: number[][][] = [];
    for (let m = 0; m < 10; m++) {
      const sp = ((m * .618 + i * .37) % 1 - .5) * .5;
      paths.push([[p[0] + d[0] * 4, p[1] + d[1] * 4], [p[0] + d[0] * len * .45 + e[0] * sp * len * .25, p[1] + d[1] * len * .45 + e[1] * sp * len * .25], [p[0] + d[0] * len + e[0] * sp * len * .6, p[1] + d[1] * len + e[1] * sp * len * .6]]);
    }
    K.mark('jets', live('air'), f.k, PG.surface);
    o += K.particles(paths, jt, { role: 'air', op: f.k, r: 4.2, speed: 1.6, seed: i * .41 });
    // the push on the car: opposite to the exhaust, beside that side of the body (one per firing jet)
    const yA = f.sg * 1.3, zA = n.q[1] - n.ex * .05;
    const a0 = P(yA, zA + n.ex * .38), a1 = P(yA, zA - n.ex * .38);
    o += arrowS(a0, a1, 'double', FCOL.thrust(), f.k, .8, PG.surface);
  });
  // the turn itself, while the car rolls: an arc on the right, clockwise (the sense the first side's push starts)
  const rk = car.act === 'leaveSlow' ? seg(tau, 1.66, 1.8) * (1 - seg(tau, 2.7, 2.86)) : 0;
  if (rk > .01) {
    const r = 1.78 * s, pts = K.arcPts(bc[0], bc[1], r, -PI / 4, PI / 4, 32);
    K.mark('arc-arrow', live('structure'), rk, PG.surface);
    o += pathEl(pts.slice(0, -2), live('structure'), 2.8, { op: rk }) + arrowS(pts[pts.length - 4], pts[pts.length - 1], 'solid', live('structure'), rk, .9, PG.surface);
  }
  return o;
}
/** the outside air: a jittered grid over the bubble (about 4 times the slot's density), in bubble radii */
const DOTS_OUT: [number, number][] = (() => { const r = K.rng(7), out: [number, number][] = []; for (let y = -.95; y < .5; y += .135) for (let x = -.95; x < .96; x += .135) out.push([x + (r() - .5) * .08, y + (r() - .5) * .08]); return out; })();
/** the skirt gap, magnified: the skirt's lower edge over the surface, leak air streaming in (short fast comets) */
const GAP_B = () => A({ c: [1390, 418], r: 255 }, { c: [540, 1062], r: 275 });
function gapSVG(bc: number[], R: number, b: Clock, t: number) {
  const PG = page(), gy = bc[1] + R * .3, wide = b.items.p20 ? inOut(seg(t, b.at('p20') - 1.0, b.at('p20') - .2)) : 0;
  const gap = lerp(22, 70, wide), sx = bc[0] + 20, top = bc[1] - R;
  let o = `<rect x="${f1(bc[0] - R)}" y="${f1(gy)}" width="${f1(2 * R)}" height="${f1(R)}" fill="${col('ground', 'mid')}"/>` + pathEl([[bc[0] - R, gy], [bc[0] + R, gy]], col('ground', 'stroke'), 2.4);
  // the skirt (a thick plate) and the floor it hangs from (inside to the left, outside to the right)
  o += `<rect x="${f1(sx - 14)}" y="${f1(top)}" width="28" height="${f1(gy - gap - top)}" fill="${col('structure', 'mid')}" stroke="${col('structure', 'stroke')}" stroke-width="2.2"/>`;
  o += `<rect x="${f1(bc[0] - R)}" y="${f1(bc[1] - R * .55)}" width="${f1(sx - 14 - (bc[0] - R))}" height="22" fill="${col('structure', 'face')}" stroke="${col('structure', 'stroke')}" stroke-width="2"/>`;
  // leak jets: comets from outside (right) through the gap into the low-pressure side (left)
  const n = Math.round(lerp(3, 7, wide)), on = b.live(t, .5);
  for (let i = 0; i < n; i++) {
    const y = gy - gap * (i + .5) / n, pts = [[bc[0] + R, y - 30 + i * 4], [sx + 40, y], [sx - 40, y], [bc[0] - R * .8, y - 50 - i * 6]];
    o += comets2(pts, t * 420 + i * 37, 3, 34, on);
  }
  return o;
}
/** comets riding a screen polyline (the stream drawing, in a flat bubble): phase in px travelled */
function comets2(S: number[][], phase: number, n: number, len: number, op: number) {
  if (op <= .003) return '';
  K.mark('leak-comets', live('air'), op, page().surface);
  const L = K.plen(S); let o = pathEl(S, col('air', 'shade'), 1.4, { op: op * .7 });
  for (let k = 0; k < n; k++) {
    const d = ((phase + k * L / n) % L + L) % L, f = clamp(d / (L * .12)) * clamp((L - d) / (L * .12));
    if (f <= 0) continue;
    o += pathEl(K.subPath(S, Math.max(0, (d - len) / L), d / L), live('air'), 2.9, { op: op * f });
  }
  return o;
}
/* ---------- the nozzle, schematic: tank -> valve -> throat -> bell; gas speeds up and spreads ---------- */
/** 9:16: where the caption's leader meets the nozzle bubble's rim (rad): upper right, about 48 px right of the tag */
const NOZ_CAP_A9 = -1.2;
/** 9:16 puts the NOZZLE tag's middle 50 px above this bubble, 74 px under the English caption plate (which ends at y
 *  636). A narrated cut's plate is taller (Indic lines are larger, and the plate is laid out for every sentence), so
 *  there the bubble, and the tag with it, move down by as much as it takes to keep that room (the Hindi plate left the
 *  tag 8 px); voice off, it stays */
const NOZ_B = (b?: Clock) => {
  const B = A({ c: [1390, 418], r: 255 }, { c: [540, 1015], r: 255 });
  if (!K.FR.vertical || !b?.voice) return B;
  const ca: [number, number] = [B.c[0] + B.r * Math.cos(NOZ_CAP_A9), B.c[1] + B.r * Math.sin(NOZ_CAP_A9)];
  const P = K.capPlace(b.text, capV(ca, 'top', B.c[0] - ca[0]), b.voice.text);
  return { c: [B.c[0], B.c[1] + Math.max(0, P.box[1] + P.box[3] + 74 - (B.c[1] - B.r - 50))], r: B.r };
};
function nozzleSVG(bc: number[], R: number, b: Clock, t: number) {
  const PG = page(), x0 = bc[0] - R * .9, xt = bc[0] - R * .05, xe = bc[0] + R * .5, y = bc[1], st = col('structure', 'stroke');
  const rw = (x: number) => x < bc[0] - R * .45 ? 64 : x < xt ? lerp(64, 14, (x - (bc[0] - R * .45)) / (xt - (bc[0] - R * .45))) : x < xe ? lerp(14, 70, Math.sqrt((x - xt) / (xe - xt))) : 70;
  let o = '';
  // the tank (carbon-wrapped: bands), the valve, the converging-diverging nozzle
  o += `<rect x="${f1(x0 - 40)}" y="${f1(y - 92)}" width="${f1(R * .5)}" height="184" rx="60" fill="${col('power', 'mid')}" stroke="${col('power', 'stroke')}" stroke-width="2.4"/>`;
  for (let i = 1; i < 4; i++) { const xx = x0 - 40 + R * .5 * i / 4; o += pathEl([[xx, y - 90], [xx, y + 90]], col('power', 'detail'), 2.2); }
  const xv = bc[0] - R * .3;
  o += pathEl([[x0 - 40 + R * .5, y - 14], [xv - 18, y - 14]], st, 2.4) + pathEl([[x0 - 40 + R * .5, y + 14], [xv - 18, y + 14]], st, 2.4);
  o += `<path d="M${f1(xv - 18)} ${f1(y - 22)}L${f1(xv + 18)} ${f1(y + 22)}L${f1(xv + 18)} ${f1(y - 22)}L${f1(xv - 18)} ${f1(y + 22)}Z" fill="${col('structure', 'face')}" stroke="${st}" stroke-width="2.4" stroke-linejoin="round"/>`;
  const wall = (sg: number) => { const pts: number[][] = []; for (let x = xv + 18; x <= xe; x += 6) pts.push([x, y + sg * Math.max(14, Math.min(rw(x), x < xt ? 14 + (xt - x) * .0 : rw(x)))]); return pts; };
  // converging then diverging walls
  const conv = (sg: number) => [[xv + 18, y + sg * 14], [xv + 30, y + sg * 40], [xt - 40, y + sg * 40], [xt, y + sg * 14]];
  const bell = (sg: number) => { const pts: number[][] = []; for (let i = 0; i <= 20; i++) { const f = i / 20, x = lerp(xt, xe, f); pts.push([x, y + sg * lerp(14, 74, Math.sqrt(f))]); } return pts; };
  [-1, 1].forEach(sg => { o += pathEl([...conv(sg), ...bell(sg).slice(1)], st, 3.4); });
  void wall;
  // gas dots: dense and slow in the tank, faster and further apart through the throat and the bell, spreading after
  const on = b.live(t, .5);
  // the gas dots cross the bubble's surface and the tank (power mid)
  K.mark('nozzle-dots', live('air'), on, PG.surface); K.mark('nozzle-dots:tank', live('air'), on, col('power', 'mid'));
  if (on > 0) {
    const N = 22, paths: string[] = [];
    for (let i = 0; i < N; i++) {
      const k = ((t * .55 + i / N) % 1 + 1) % 1, lat = ((i * .618) % 1) * 2 - 1;
      const x = lerp(x0 + 20, xe + R * .45, Math.pow(k, 2.3));
      const half = x < xv ? 70 : x < xt ? lerp(30, 12, (x - xv) / (xt - xv)) : x < xe ? lerp(12, 66, Math.sqrt((x - xt) / (xe - xt))) : 66 + (x - xe) * .55;
      const yy = y + lat * half;
      if (Math.hypot(x - bc[0], yy - bc[1]) > R - 6) continue;
      paths.push(`<circle cx="${f1(x)}" cy="${f1(yy)}" r="5" fill="${live('air')}" opacity="${(on * Math.min(1, k * 8)).toFixed(3)}"/>`);
    }
    o += paths.join('');
  }
  return o;
}

Object.assign(beats, {
  fans: beat('fans', {
    acc: 'air', shot: SHOTS.park, enter: { dive: { src: G.toW(G.onTrack(-7), [0, 0, .5]), r1: 46, m: 6, c0: [.62, .5] } },
    view: (b, t) => {
      const c = b.cam(t), on = b.live(t, .5) * (1 - seg(t, b.readEnd, b.b)), ws = l2WS(t, b, { streams: .35 + .65 * on, liveOn: on > .5 && t < b.readEnd });
      K.moving('fans', c, G.FANS.map(q => G.toW(PARK(), q)));
      return { level: 'L2', cam: c, ws, over: chip(b, t), cap: A(capH(scr(c, G.toW(PARK(), [-1.6, 0, .6])), 'right', { x: 1180 }), capV(scr(c, G.toW(PARK(), [0, 0, 1])), 'top')) };
    },
  }),
  pressure: beat('pressure', {
    acc: 'air', shot: SHOTS.parkB, reveal: 1.0,
    view: (b, t) => {
      const c = b.cam(t), ws = l2WS(t, b, { streams: .35 });
      const B = SEC_B(b), [cone, overTop] = sectionBubble(b, t, c, 'pressure');
      return { level: 'L2', cam: c, ws, over: cone + chip(b, t, 'top', A(undefined as any, [K.FR.safe.x0 + 6, K.FR.safe.y1 - 34])), overTop, cap: capBubble(B) };
    },
  }),
  small: beat('small', {
    acc: 'air', shot: SHOTS.parkB, reveal: 1.0,
    view: (b, t) => {
      const c = b.cam(t), ws = l2WS(t, b, { streams: .35, floor: t > b.at('area') - .5 && t < b.readEnd });
      const B = SEC_B(b), [cone, overTop] = sectionBubble(b, t, c, 'small');
      // 9:16: the chip and the plate stacked between the caption band and the bubble, left of the caption's leader (under
      // the bubble the zoom cone leaves no room for them)
      let over = cone + chip(b, t, 'top', A(undefined as any, [K.FR.safe.x0 + 6, B.c[1] - B.r - 114]));
      const P0 = PARK(), fp = scr(c, G.toW(P0, [.6, -.6, .14]));
      over += qty(b, 'area', t, A(fp[0] + 30, K.FR.safe.x0 + 6), A(fp[1] + 120, B.c[1] - B.r - 46), 'start');
      const top = [B.c[0] - B.r * .62, B.c[1] + B.r * .02], low = [B.c[0], B.c[1] + B.r * .42 + 34 * K.FR.U];
      return { level: 'L2', cam: c, ws, over, overTop: overTop + qty(b, 'atm', t, top[0], top[1], 'middle') + qty(b, 'less', t, low[0], low[1], 'middle'), cap: capBubble(B) };
    },
  }),
  skirts: beat('skirts', {
    acc: 'air', shot: SHOTS.parkB, reveal: 1.0,
    view: (b, t) => {
      const c = b.cam(t), ws = l2WS(t, b, { streams: .5, liveOn: true });
      ws.car!.lit = { ...(ws.car!.lit || {}), skirts: b.capUp(t) };
      const B = GAP_B(), src = scr(c, G.toW(PARK(), [.2, .985, .05])), leave = b.unreveal(t, .8);
      let [cone, overTop] = bubble2({ src, r1: 40, c: B.c, r2: B.r, acc: accent(b.acc), inner: () => gapSVG(B.c, B.r, b, t) }, t - b.revealStart, leave);
      // the gap's dimension (exaggerated), and the two plates
      const gy = B.c[1] + B.r * .3, wide = b.items.p20 ? inOut(seg(t, b.at('p20') - 1.0, b.at('p20') - .2)) : 0, gap = lerp(22, 70, wide), dx = B.c[0] - 40;
      const dop = b.op('gap', t);
      if (dop > .01) overTop += `<g opacity="${dop.toFixed(3)}">${pathEl([[dx, gy], [dx, gy - gap]], page().muted, 1.6)}${pathEl([[dx - 8, gy], [dx + 8, gy]], page().muted, 1.6)}${pathEl([[dx - 8, gy - gap], [dx + 8, gy - gap]], page().muted, 1.6)}</g>`;
      overTop += b.items.gap ? K.noteItem(b, 'gap', t, A(B.c[0] - B.r - 24, K.FR.safe.x0 + 8), A(gy - gap / 2 + 6, B.c[1] + B.r + 40 + 100 * K.FR.U), A('end', 'start') as any) : '';
      // 16:9: a hairline from the note to the dimension line it names (the note sits outside the bubble)
      if (b.items.gap && !K.FR.vertical && dop > .01) overTop += K.hair([B.c[0] - B.r - 14, gy - gap / 2], [dx - 12, gy - gap / 2], dop, 'gap');
      // 16:9: the two plates up and left, above the zoom cone's upper line (QA keeps every text off the cone)
      const px = A(B.c[0] - B.r - 230, K.FR.safe.x0 + 8), py = A(B.c[1] - 188, B.c[1] + B.r + 50 * K.FR.U);
      overTop += qty(b, 'p5', t, px, py, A('end', 'start') as any) + qty(b, 'p20', t, px, py + 50 * K.FR.U, A('end', 'start') as any);
      return { level: 'L2', cam: c, ws, over: cone + chip(b, t, 'top', A(undefined as any, [K.FR.safe.x1 - 6 - 300, K.FR.safe.y1 - 34])), overTop, cap: capBubble(B) };
    },
  }),
  /* ---------- chapter 4: the grip, on the vertical part and upside down ---------- */
  twog: beat('twog', {
    acc: 'air', shot: SHOTS.vert,
    view: (b, t) => {
      const c = b.cam(t), P0 = G.onTrack(G.S_V), gk = 1 - seg(t, b.a, b.a + .6);
      const ws: WS = { car: { ghost: gk } };
      // 9:16: the chip right-aligned under the caption band (the caption's leader comes down at the car's left wheel)
      let over = K.FR.vertical ? K.tagItem(b, 'chip2', t, K.FR.safe.x1 - 6, 745, 'end') : chip(b, t);
      // the short shows no SUCTION label (its caption says it): there the row grows once the caption is typed
      const a = G.toW(P0, [-1.5, .2, 1.2]), e = G.toW(P0, [1.5, .2, 1.2]), into = mul(P0.up, -1);
      const gs = b.items.suck ? growK(b, 'suck', t) : out3(seg(t, b.typedAt + .2, b.typedAt + .9)) * shrinkK(b, t);
      // to scale: 2 W long, heads on the roof, pressing the car into the wall (they grow from outside inward)
      for (let i = 0; i < 5; i++) { const q = K.lerp3(a, e, i / 4), tail = add(q, mul(P0.up, 2 * FW)); over += arrowS(scr(c, add(tail, mul(into, 0))), scr(c, add(tail, mul(into, 2 * FW * gs))), 'solid', live('air'), gs > 0 ? 1 : 0, .72); }
      const cm = G.carC(P0), gw = growK(b, 'wt', t);
      over += arrowW(c, cm, [0, 0, -1], FW * gw, 'solid', FCOL.weight(), gw > 0 ? 1 : 0);
      const gg = growK(b, 'grip', t);
      [-1.32, 1.32].forEach(x => { const q = G.toW(P0, [x, -1.15, 0]); over += arrowW(c, q, [0, 0, 1], FW * .5 * gg, 'dashed', FCOL.grip(), gg > 0 ? 1 : 0); });
      const sp = scr(c, add(G.toW(P0, [1.5, .2, 1.2]), mul(P0.up, A(FW, 2 * FW)))), wp = scr(c, add(cm, [0, 0, -FW])), gp = scr(c, add(G.toW(P0, [1.32, -1.15, 0]), [0, 0, FW * .5]));
      // SUCTION: 16:9 above the top arrow, from its middle; 9:16 at its tail. WEIGHT: below the weight arrow's tip, on
      // the side away from the suction row (no label on an arrowhead: QA label-on-mark)
      const wl = A([wp[0] - 20, wp[1] + 80], [wp[0] + 40, Math.min(wp[1] + 90, K.FR.safe.y1 - 40)]);
      over += lab(b, 'suck', t, sp, A([sp[0] + 40, sp[1] - 125], [sp[0] + 40, sp[1] - 70]), A('middle', 'start') as any) + lab(b, 'wt', t, wp, wl, 'end') + lab(b, 'grip', t, gp, [gp[0] - A(80, 60), gp[1] - A(60, 70)], 'end');
      // 9:16: the caption's leader comes down onto the car's left flank, clear of the chip on the right
      const flank: number[][] = [];
      for (const x of [-1.2, -.6, 0, .6]) for (const y of [-.95, .95]) for (const z of [.25, .55]) flank.push(scr(c, G.toW(P0, [x, y, z])));
      const lw0 = flank.sort((p, q) => p[0] - q[0])[0], lw = [lw0[0] + 12, lw0[1]];
      return { level: 'L1', cam: c, ws, over, cap: A(capR(c, G.toW(P0, [0, 0, 1.1]), 'top', 1250), capV(lw as [number, number], 'top')) };
    },
  }),
  ceiling: beat('ceiling', {
    acc: 'air', shot: SHOTS.ceil,
    view: (b, t) => {
      const c = b.cam(t), P0 = G.onTrack(G.S_CEIL);
      let over = chip(b, t);
      const a = G.toW(P0, [-1.4, 0, .2]), e = G.toW(P0, [1.4, 0, .2]), gs = growK(b, 'suck', t);
      over += tickRow(c, add(a, mul(P0.up, -0.05)), add(e, mul(P0.up, -0.05)), [0, 0, 1], 2, gs > 0 ? 1 : 0, gs, 5);
      const cm = G.carC(P0), gw = growK(b, 'wt', t);
      over += arrowW(c, cm, [0, 0, -1], FW * gw, 'solid', FCOL.weight(), gw > 0 ? 1 : 0);
      const gn = growK(b, 'net', t);
      // the tyres' push, 1 W in all: half at each axle (the same convention as the grip arrows on the vertical part),
      // from the far side's contact patches, so the rear one's hollow head stays clear of the weight arrow's head
      [-1.32, 1.32].forEach(x => { const q = G.toW(P0, [x, 1.0, 0]); over += arrowW(c, add(q, [0, 0, 0]), [0, 0, -1], FW * .5 * gn, 'hollow', FCOL.normal(), gn > 0 ? 1 : 0, .8); });
      const sp = scr(c, add(e, [0, 0, 2 * FW])), wp = scr(c, add(cm, [0, 0, -FW]));
      over += lab(b, 'suck', t, sp, [sp[0] + A(70, 50), sp[1] - A(10, 40)], 'start') + lab(b, 'wt', t, wp, [wp[0] + A(-70, 90), wp[1] + A(20, 20)], A('end', 'start') as any);
      const np = scr(c, add(cm, [0, 0, -FW]));
      over += K.FR.vertical ? qty(b, 'net', t, np[0] + 90, np[1] + 110, 'start') : qty(b, 'net', t, sp[0] + 70, sp[1] + 75, 'start');
      return { level: 'L1', cam: c, ws: { car: {} }, over, cap: capR(c, G.toW(P0, [1.9, -.5, .2]), 'top', 1250) };
    },
  }),
  /* ---------- chapter 5: the thrusters ---------- */
  coldgas: beat('coldgas', {
    acc: 'power', shot: SHOTS.ceilLow, reveal: 1.2,
    view: (b, t) => {
      const c = b.cam(t), P0 = G.onTrack(G.S_CEIL), gk = b.live(t, .5) * (1 - seg(t, b.readEnd, b.b));
      const ws: WS = { car: { ghost: gk, floorGhost: true, lit: { tanks: b.capUp(t), nozzles: b.capUp(t) }, show: { seats: false, fans: false } } };
      const B = NOZ_B(b), src = scr(c, G.toW(P0, G.NOZ.rear[0])), leave = b.unreveal(t, .8), V = K.FR.vertical;
      // 9:16: the tag is wider than the bubble, so on the rim it straddled it: it sits outside, above the bubble's upper
      // left (the 9:16 chips' left column), and the caption's leader meets the rim right of it (the plate stays put)
      const [cone, overTop] = bubble2({ src, r1: 34, c: B.c, r2: B.r, acc: accent(b.acc), chip: V ? undefined : b.txt('noz'), chipA: A(-.8, -2.45), chipOp: b.op('noz', t), chipId: 'noz', inner: () => nozzleSVG(B.c, B.r, b, t) }, t - b.revealStart, leave);
      const tp = scr(c, G.toW(P0, G.TANK_SEAT));
      // 9:16: the tanks' plate (its shorter text) right of the zoom cone's right-hand line, low in the safe area
      let over = cone + chip(b, t) + lab(b, 'copv', t, tp, [tp[0] - 40, tp[1] + 200], 'middle') + lab(b, 'copv9', t, tp, [585, K.FR.safe.y1 - 47], 'start');
      if (V) over += tagI(b, 'noz', t, K.FR.safe.x0 + 6, B.c[1] - B.r - 50, 'start');
      const ca = V ? [B.c[0] + B.r * Math.cos(NOZ_CAP_A9), B.c[1] + B.r * Math.sin(NOZ_CAP_A9)] as [number, number] : null;
      return { level: 'L1', cam: c, ws, over, overTop, cap: ca ? capV(ca, 'top', B.c[0] - ca[0]) : capBubble(B) };
    },
  }),
  thrust: beat('thrust', {
    acc: 'power', shot: SHOTS.thrust,
    view: (b, t) => {
      const c = b.cam(t), P0 = poseOf('landed'), gt = growK(b, 'thr', t), gw = growK(b, 'wt', t);
      const cm = G.carC(P0), front = G.toW(P0, [2.3, 0, .55]);
      let over = chip(b, t) + arrowW(c, front, P0.f, 4 * FW * gt * THR_K, 'double', FCOL.thrust(), gt > 0 ? 1 : 0);
      over += arrowW(c, cm, [0, 0, -1], FW * gw * THR_K, 'solid', FCOL.weight(), gw > 0 ? 1 : 0);
      const tp = scr(c, add(front, mul(P0.f, 4 * FW * THR_K))), wp = scr(c, add(cm, [0, 0, -FW * THR_K]));
      // 16:9: the thrust label right of the arrowhead, under the caption (the arrow runs toward the lip, down-right)
      over += lab(b, 'thr', t, tp, A([tp[0] + 40, tp[1] - 10], [tp[0] - 10, tp[1] + 120]), A('start', 'end') as any) + lab(b, 'wt', t, wp, [wp[0] - A(60, 40), wp[1] + A(50, 60)], 'end');
      const wl = [wp[0] - A(60, 40), wp[1] + A(50, 60)];
      over += qty(b, 'mass', t, wl[0], wl[1] + 56 * K.FR.U, 'end');
      const pl = b.live(t, .4) * (1 - seg(t, b.readEnd, b.b));
      const plume = G.NOZ.rear.map((q, i) => jetSVG(c, G.toW(P0, q), G.dirW(P0, G.NOZ_DIR.rear), pl, t, 3.2, i * .3)).join('');
      if (pl > .05) K.moving('jets', c, [G.toW(P0, [-2.2, -1, 0]), G.toW(P0, [-5.6, 1, 1.2])]);
      // the body ghosts while the arrows are up, so the weight arrow from the centre of mass reads through it (the car
      // stands on the ground: the arrow runs down inside the body); the caption's leader meets the car above the arrows
      const gk = b.live(t, .5) * (1 - seg(t, b.readEnd, b.b));
      const ws: WS = { car: { ghost: gk, floorGhost: true, show: { seats: true, fans: false, nozzles: true } } };
      return { level: 'L1', cam: c, ws, over: plume + over, cap: capR(c, add(front, [0, 0, 1.4]), 'top', 1250) };
    },
  }),
  roll: beat('roll', {
    // the bubble (seen from behind) opens first, then the caption, then the slowed roll plays in both
    acc: 'power', shot: SHOTS.roll, reveal: .9,
    view: (b, t) => {
      const c = b.cam(t), car = carAt(t), sg = SEGS.find(x => x.c === b);
      let over = chip(b, t) + rollBubble(b, t);
      // read first, then watch: the car leaves a second after the chip, and the roll plays at a third of its speed (the
      // bubble's chip, up before the caption, says SLOWED ×3), the firing jets and the turning arrow held long enough to see
      if ((car.act === 'leave' || car.act === 'leaveSlow') && car.tau !== undefined && car.tau > 1.5 && car.tau < 3.0) {
        const P0 = car.pose, k = seg(car.tau, 1.6, 1.8) * (1 - seg(car.tau, 2.8, 3.0));
        over += K.arcArrow(c, G.carC(P0), P0.l, P0.up, 3.1, -.6, 1.6, live('structure'), k, k, JET_ON());
      }
      void sg;
      // the leader withdraws as the car drives off the lip (it pointed at the car under the overhang)
      return { level: 'L1', cam: c, ws: restWS(), over, cap: withLead(capR(c, G.toW(G.onTrack(G.S_CEIL), [1.6, 0, .3]), 'top', 1250), leadOff(b, t, 1.0, 1.6)) };
    },
  }),
  /* ---------- chapter 6: why only seconds ---------- */
  burn: beat('burn', {
    acc: 'power', shot: SHOTS.hopA,
    view: (b, t) => {
      const c = b.cam(t), P0 = poseOf('hopA'), pl = b.live(t, .4) * (1 - seg(t, b.readEnd, b.b));
      const plume = G.NOZ.rear.map((q, i) => jetSVG(c, G.toW(P0, q), G.dirW(P0, G.NOZ_DIR.rear), pl, t, 3.6, i * .3)).join('');
      if (pl > .05) K.moving('jets', c, [G.toW(P0, [-2.2, -1, 0]), G.toW(P0, [-6, 1, 1.4])]);
      // the estimate plate sits beside the plume it is about, between it and the caption: clear of the car's roof, the
      // caption's leader and the safe area's bottom edge
      const rp = scr(c, G.toW(P0, [-4.0, 0, 0]));
      return { level: 'L1', cam: c, ws: { car: { show: { nozzles: true } } }, over: plume + chip(b, t) + qty(b, 'rate', t, rp[0] + 190, rp[1] - 40, 'start'), cap: capR(c, G.toW(P0, [1.5, 0, 1.0]), 'top', 1230) };
    },
  }),
  seconds: beat('seconds', {
    acc: 'power', shot: SHOTS.hop,
    view: (b, t) => {
      const c = b.cam(t), sg = SEGS.find(x => x.c === b), tau = sg ? t - sg.aA : 0, gas = sg ? gasAt(clamp(tau, 0, FLIP)) : 1;
      // 9:16: the chip and the gauge above the hop (the row and the flight fill the lower half of the phone). The chip
      // and the gauge are up before the hop starts; while it runs only the car and the draining gauge move
      const over = chip(b, t, 'top', A(undefined as any, [K.FR.safe.x0 + 6, GAUGE_Y9() - 80])) + gauge(b, t, gas);
      // the leader withdraws as the car pulls away for the hop (it pointed at the car's start)
      return { level: 'L1', cam: c, ws: { car: {} }, over, cap: withLead(capR(c, G.carC(poseOf('hopA')), 'top', 1260), leadOff(b, t, .15, .65)) };
    },
  }),
  unknowns: beat('unknowns', {
    acc: 'structure', shot: SHOTS.hopB,
    view: (b, t) => {
      const c = b.cam(t), P0 = poseOf('hopB'), gk = b.live(t, .5) * (1 - seg(t, b.readEnd, b.b));
      // the parts the plates are about light as they appear: the nozzles (hop time) and the tanks (their rating). The
      // weight and refill plates are about OTHER versions (the lightest; the 200 L one), so nothing on this car lights
      const on = (id: string) => !!b.items[id] && t > b.at(id) - .3 && t < b.readEnd;
      const ws: WS = { car: { ghost: gk, lit: { tanks: on('np'), nozzles: on('nf') } } };
      const S = K.FR.safe, ids = (['nf', 'nm', 'np', 'nr'] as const).filter(id => b.items[id]);
      let over = '';
      // a list of plates, no leaders (none of them is tied to a point on the stunt car): 16:9 under the car, the caption
      // on the right; 9:16 at the bottom of the safe area, the caption band on top
      const dy = A(64, 52 * K.FR.U), y0 = A(706, S.y1 - 40 - (ids.length - 1) * dy);
      ids.forEach((id, i) => { over += qty(b, id, t, S.x0 + A(6, 10), y0 + i * dy, 'start'); });
      return { level: 'L1', cam: c, ws, over, cap: A(capR(c, G.toW(P0, [.4, .3, .6]), 'top', 1150), capV(scr(c, G.toW(P0, [0, 0, 1.15])), 'top')) };
    },
  }),
});
/** 9:16: the gauge's row, under the caption band and above the hop's flight */
const GAUGE_Y9 = () => 800;
/** the gas gauge: a bar that drains while the jets fire (label item 'gas') */
function gauge(b: Clock, t: number, k: number) {
  if (!b.items.gas) return '';
  const op = b.op('gas', t); if (op <= .003) return '';
  const S = K.FR.safe, w = A(300, 420), h = A(26, 36), x = A(S.x0 + 6, S.x0 + 6), y = A(K.FR.world.y0 + 36 + 54 * K.FR.U + 6, GAUGE_Y9());
  const lx = x + w + 18;
  K.mark('gauge', col('power', 'stroke'), op, page().surface);
  return `<g opacity="${op.toFixed(3)}"><rect x="${f1(x)}" y="${f1(y - h / 2)}" width="${f1(w)}" height="${f1(h)}" rx="3" fill="${page().surface}" stroke="${col('power', 'stroke')}" stroke-width="2"/><rect x="${f1(x + 4)}" y="${f1(y - h / 2 + 4)}" width="${f1(Math.max(0, (w - 8) * k))}" height="${f1(h - 8)}" rx="2" fill="${col('power', 'stroke')}"/></g>` + K.qtyItem(b, 'gas', t, lx, y, 'start');
}

/* ---------- recap, notice, hold: each recap line reopens its part where it happened (its own shot: the camera eases
 * there, >= 2.5 s for a change of scale), so the recap re-explains instead of padding a wide shot ---------- */
const CEIL = () => G.onTrack(G.S_CEIL);
/** the suction row on the car at the overhang: five ticks from the floor up to the surface, 2 W to scale */
const suctionNow = (c: Cam, k: number) => { const P0 = CEIL(); return tickRow(c, G.toW(P0, [-1.4, 0, .15]), G.toW(P0, [1.4, 0, .15]), [0, 0, 1], 2, 1, k, 5); };
/** the suction pressing a parked car onto the ground (the twog drawing on the flat): 2 W from above the roof */
function suctionParked(c: Cam, k: number) {
  if (k <= .003) return '';
  const P0 = PARK(); let s = '';
  for (let i = 0; i < 5; i++) { const q = G.toW(P0, [-1.5 + .75 * i, .2, 1.2]), tail = add(q, mul(P0.up, 2 * FW)); s += arrowS(scr(c, tail), scr(c, add(tail, mul(P0.up, -2 * FW * k))), 'solid', live('air'), 1, .72, col('ground', 'mid')); }
  return s;
}
const recapK = (b: Clock, t: number) => b.live(t, .5) * (1 - seg(t, b.readEnd, b.b));
/** the closing world: the car under the overhang with its fans' air running at rest strength (r-claims, notice, hold) */
const runningWS = (t: number, lit: Record<string, boolean> = {}): WS => ({ car: { lit }, extra: cc => streamsSVG(cc, carNow(t), t, .35, false, JET_ON()) });
Object.assign(beats, {
  /* 1 the fans: the car under the overhang, body ghosted, the air streaming out from under its floor, the suction row */
  'r-fans': beat('r-fans', {
    acc: 'air', shot: SHOTS.ceil, push: 0,
    view: (b, t) => {
      const c = b.cam(t), P0 = CEIL(), k = recapK(b, t), up = t > b.settleEnd && t < b.readEnd;
      const ws: WS = { car: { ghost: k, floorGhost: true, lit: { fans: up }, show: { tanks: false, nozzles: false, seats: true, fans: true } }, extra: cc => streamsSVG(cc, P0, t, .35 + .65 * k, up, JET_ON()) };
      if (k > .05) K.moving('fans', c, G.FANS.map(q => G.toW(P0, q)));
      return { level: 'L1', cam: c, ws, over: suctionNow(c, k), cap: capR(c, G.toW(P0, [1.9, -.5, .2]), 'top', 1250) };
    },
  }),
  /* 2 the wing at rest beside the parked car: no air, no downforce; the car's fans run and press it down (2 W) */
  'r-wings': beat('r-wings', {
    acc: 'air', shot: SHOTS.wings, push: 0,
    view: (b, t) => {
      const c = b.cam(t), P0 = PARK(), k = recapK(b, t), up = t > b.settleEnd && t < b.readEnd;
      const ws: WS = { car: { ghost: k, floorGhost: true, lit: { fans: up }, show: { tanks: false, nozzles: false, seats: true, fans: true } }, wing: { v: 0, lit: up }, extra: cc => streamsSVG(cc, P0, t, .35 + .65 * k, up) };
      if (k > .05) K.moving('fans', c, G.FANS.map(q => G.toW(P0, q)));
      const W0 = G.WING.c;
      return { level: 'L1', cam: c, ws, over: wingForce(c, 0, k) + suctionParked(c, k), cap: capR(c, add(W0, [.7, -1.3, .1]), 'top', 1300) };
    },
  }),
  /* 3 the thrusters: the landed car on the ground, the tanks lit inside the ghosted body, gas streaming out of the rear
   *  nozzles, the push forward (where the thrust beat drew it) */
  'r-gas': beat('r-gas', {
    acc: 'power', shot: SHOTS.thrust, push: 0,
    view: (b, t) => {
      const c = b.cam(t), P0 = poseOf('landed'), k = recapK(b, t), up = t > b.settleEnd && t < b.readEnd;
      const front = G.toW(P0, [2.3, 0, .55]), gt = out3(seg(t, b.settleEnd + .4, b.settleEnd + 1.4)) * (1 - seg(t, b.readEnd, b.readEnd + .5));
      const plume = G.NOZ.rear.map((q, i) => jetSVG(c, G.toW(P0, q), G.dirW(P0, G.NOZ_DIR.rear), k, t, 3.2, i * .3)).join('');
      if (k > .05) K.moving('jets', c, [G.toW(P0, [-2.2, -1, 0]), G.toW(P0, [-5.6, 1, 1.2])]);
      const ws: WS = { car: { ghost: k, floorGhost: true, lit: { tanks: up, nozzles: up }, show: { seats: false, fans: false, nozzles: true } } };
      return { level: 'L1', cam: c, ws, over: plume + arrowW(c, front, P0.f, 4 * FW * gt * THR_K, 'double', FCOL.thrust(), gt > 0 ? 1 : 0), cap: capR(c, add(front, [0, 0, 1.4]), 'top', 1250) };
    },
  }),
  /* 4 the seconds: the hop over the row again, the gas bar draining while the jets fire */
  'r-seconds': beat('r-seconds', {
    acc: 'power', shot: SHOTS.hop, push: 0,
    view: (b, t) => {
      const c = b.cam(t), sg = SEGS.find(x => x.c === b), tau = sg ? t - sg.aA : 0, gas = sg ? gasAt(clamp(tau, 0, FLIP)) : 1;
      return { level: 'L1', cam: c, ws: { car: {} }, over: gauge(b, t, gas), cap: withLead(capR(c, G.carC(poseOf('hopA')), 'top', 1260), leadOff(b, t, .15, .65)) };
    },
  }),
  /* 5 the claims: back to the demo itself, the car held under the overhang, lit, its fans' air still running (at rest
   * strength) and the camera's slow push, so the picture never freezes while the line is read */
  'r-claims': beat('r-claims', {
    acc: 'structure', shot: SHOTS.wall,
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: runningWS(t, { body: b.capUp(t) }), cap: capR(c, G.toW(CEIL(), [1.6, 0, .3])) }; },
  }),
});
Object.assign(beats, {
  notice: beat('notice', {
    acc: 'structure', shot: SHOTS.wide, holdCam: true,
    view: (b, t) => {
      const c = b.cam(t), S = K.FR.safe;
      const over = tagI(b, 'nts', t, S.x0 + 6, A(K.FR.world.y0 + 36, S.y1 - 40), 'start');
      return { level: 'L1', cam: c, ws: runningWS(t), over, cap: capR(c, G.toW(carNow(b.textAt), [1.6, 0, .3])) };
    },
  }),
  hold: { acc: 'structure', text: '', shot: SHOTS.wide, holdCam: true, view: (b, t) => ({ level: 'L1', cam: b.cam(t), ws: runningWS(t) }) },
  /* spare beats (not in either cut unless the long cut runs short) */
  history: beat('history', {
    acc: 'air', shot: SHOTS.ceilWide,
    view: (b, t) => { const c = b.cam(t), S = K.FR.safe, x = A(S.x0 + 6, S.x0 + 6), y0 = A(K.FR.world.y0 + 100, S.y1 - 40 - 2 * 50 * K.FR.U), dy = A(54, 50) * K.FR.U; return { level: 'L1', cam: c, ws: restWS(), over: qty(b, 'y70', t, x, y0, 'start') + qty(b, 'y78', t, x, y0 + dy, 'start') + qty(b, 'y25', t, x, y0 + 2 * dy, 'start'), cap: capR(c, G.carC(CEIL())) }; },
  }),
  land: beat('land', { acc: 'power', shot: SHOTS.land, view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: restWS(), over: chip(b, t), cap: capR(c, [1, 0, 16.5]) }; } }),
  hover: beat('hover', { acc: 'power', shot: SHOTS.land, view: (b, t) => { const c = b.cam(t), p = scr(c, [6.3, 0, 5.5]); return { level: 'L1', cam: c, ws: restWS(), over: chip(b, t) + qty(b, 'h30', t, p[0], p[1], 'middle'), cap: capR(c, [1, 0, 16.5]) }; } }),
  even: beat('even', { acc: 'power', shot: SHOTS.ceil, view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: { car: { ghost: b.live(t, .5), lit: { tanks: b.capUp(t), nozzles: b.capUp(t) } } }, over: chip(b, t), cap: capR(c, [1.2, 0, 16], 'top', 1250) }; } }),
  refill: beat('refill', { acc: 'power', shot: SHOTS.ceil, view: (b, t) => { const c = b.cam(t), p = scr(c, [-3, 0, 19.6]); return { level: 'L1', cam: c, ws: { car: { ghost: b.live(t, .5), lit: { tanks: b.capUp(t) } } }, over: chip(b, t) + qty(b, 'kwh', t, p[0], p[1], 'middle'), cap: capR(c, [1.2, 0, 16], 'top', 1250) }; } }),
});

// no episode number: this is Archie & Anie's first post, and the kit's examples (01, 02) are never published
const world: K.World = { slug: 'upside-down-car', title: 'How a car can hang *upside down*', beats, draw, setup };
export default world;
