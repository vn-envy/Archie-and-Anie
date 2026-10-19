/* How an AI agent harness improves itself: ONE world, opened in place, and its beat library.
 * The object is the explanation (DAILY.md step 3): an AI agent drawn as a TEST STAND. The model is a sealed engine
 * (its weights are frozen: it is never opened). The harness is the steel frame around it and everything bolted to
 * that frame: the loop track (think, act, observe) that carries work past the engine, the tool rack with its standard
 * sockets, the memory cabinet, the skill cards, the guard rail, the control panel, a small helper stand (a subagent)
 * and a clamp on the track (a plugin). Harness² is the workshop beside the stand: an editor's desk that proposes two
 * edited blueprints, three probe rigs that run the same job, a composer's desk and a library cabinet of lessons.
 * It is a software system drawn as a machine (tagged); every number on screen comes from MODEL below, which is
 * script.md's table. Level L1 only; 1 unit = 1 m on a 19 x 11 m bench slab. */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A, seg, clamp, inOut, f1, col, live, accent, page, SW } = K;
const pathEl = K.path;

/* ================= the truth: numbers the motion and the readouts read from (script.md) ================= */
export const MODEL = {
  base: 64.2,      // WorkBuddy-Bench average, GLM-5 under the OpenCode harness, before any edit (Harness² Table 1)
  step: 75.7,      // after one Harness² step (k = 1): +11.5, the paper's headline gain
  parts: ['system prompt', 'guardrails', 'memory', 'skills', 'tool guidance', 'scripts', 'subagents', 'plugin'],
};
const LOOP_SPEED = .9;                 // work pieces: metres a second along the track (a drawing speed, SCHEMATIC)

/* ================= geometry (metres) ================= */
const B = { u0: -6.2, v0: -5.4, u1: 12.6, v1: 5.6, T: .5 };          // the bench slab
const ENG = { u0: -1.3, u1: 1.3, r: .55, w: 1.05 };                  // the sealed engine
const FR = { u: 2.2, v: 1.6, h: 2.5, t: .2 };                         // the frame: half-sizes, height, bar thickness
const TRK = { u: 3.1, v: 2.5, w: .32, t: .22 };                       // the loop track: half-sizes, height, bar width
const SHOP = { u: 8.6 };                                             // the workshop's centre line
const box = K.box, cyl = K.cylAxis;
const vert = (u: number, v: number, w0: number, r: number, h: number) => cyl([u, v, w0], [u, v, w0 + h], r);
/** a ring of boxes: the loop track */
function trackShapes(u: number, v: number, cu: number, cv: number, w: number, t: number, h = .14) {
  return [...box(cu - u, cv - v, w, 2 * u, t, h, { top: 'face' }), ...box(cu - u, cv + v - t, w, 2 * u, t, h, { top: 'face' }),
    ...box(cu - u, cv - v + t, w, t, 2 * v - 2 * t, h, { top: 'face' }), ...box(cu + u - t, cv - v + t, w, t, 2 * v - 2 * t, h, { top: 'face' })];
}
/** a point along the track, s in 0..1 (clockwise seen from above), at the track's centre line */
function trackAt(s: number, cu = 0, cv = 0, u = TRK.u - TRK.t / 2, v = TRK.v - TRK.t / 2, w = TRK.w + .14): V3 {
  const L = 2 * (2 * u + 2 * v), d = ((s % 1) + 1) % 1 * L;
  if (d < 2 * u) return [cu - u + d, cv - v, w];
  if (d < 2 * u + 2 * v) return [cu + u, cv - v + (d - 2 * u), w];
  if (d < 4 * u + 2 * v) return [cu + u - (d - 2 * u - 2 * v), cv + v, w];
  return [cu - u, cv + v - (d - 4 * u - 2 * v), w];
}
const trackPts = (cu = 0, cv = 0, u = TRK.u - TRK.t / 2, v = TRK.v - TRK.t / 2, w = TRK.w + .14): V3[] => Array.from({ length: 41 }, (_, i) => trackAt(i / 40, cu, cv, u, v, w));

/* ---------- the parts, grouped (script.md lists them) ---------- */
type Era = { bench: number; frame: number; loop: number; tools: number; mem: number; shop: number };
type WS = { era?: Partial<Era>; lit?: string; loopLive?: boolean; flow?: boolean; probe?: number; propose?: number; compose?: number; lesson?: number; pieces?: number; gauges?: number[]; extra?: (c: Cam) => string };
const ERA_ALL: Era = { bench: 1, frame: 1, loop: 1, tools: 1, mem: 1, shop: 1 };
type Part = { q: V3; shapes: K.Shape[]; role?: string; lit?: string; op?: number };
function parts(ws: WS, t: number): Part[] {
  const e: Era = { ...ERA_ALL, ...(ws.era || {}) }, P: Part[] = [];
  const add = (q: V3, shapes: K.Shape[], op: number, o: { role?: string; lit?: string } = {}) => { if (op > .003) P.push({ q, shapes, op, ...o }); };
  // BASE (always): four pads under the frame, a cable trench, two floor rails
  [[-FR.u, -FR.v], [FR.u, -FR.v], [-FR.u, FR.v], [FR.u, FR.v]].forEach(([u, v]) => add([u, v, 0], box(u - .3, v - .3, 0, .6, .6, .08, { top: 'face' }), e.bench));
  add([0, -3.6, 0], box(-4.2, -3.75, 0, 8.4, .3, .06, { top: 'face' }), e.bench * .9);
  add([-4.1, 0, 0], box(-4.3, -3.4, 0, .18, 6.8, .1, { top: 'face' }), e.bench * .9);
  add([4.1, 0, 0], box(4.1, -3.4, 0, .18, 6.8, .1, { top: 'face' }), e.bench * .9);
  // THE ENGINE (the model): two saddle blocks, the sealed cylinder, six fins, two caps, the seal plate, two lifting lugs
  const lit = (k: string) => ws.lit === k ? 'lit' : 'normal';
  add([-.85, 0, .3], box(-1.05, -.7, .08, .4, 1.4, .5, { top: 'face' }), e.bench);
  add([.65, 0, .3], box(.45, -.7, .08, .4, 1.4, .5, { top: 'face' }), e.bench);
  add([0, 0, ENG.w], cyl([ENG.u0, 0, ENG.w], [ENG.u1, 0, ENG.w], ENG.r), e.bench, { lit: lit('engine') });
  [-1.0, -.6, -.2, .2, .6, 1.0].forEach(u => add([u, 0, ENG.w + .3], cyl([u - .03, 0, ENG.w], [u + .03, 0, ENG.w], ENG.r + .08), e.bench, { lit: lit('engine') }));
  add([ENG.u0 - .06, 0, ENG.w], cyl([ENG.u0 - .12, 0, ENG.w], [ENG.u0, 0, ENG.w], ENG.r + .04), e.bench, { lit: lit('engine') });
  add([ENG.u1 + .06, 0, ENG.w], cyl([ENG.u1, 0, ENG.w], [ENG.u1 + .12, 0, ENG.w], ENG.r + .04), e.bench, { lit: lit('engine') });
  add([0, -.6, ENG.w + .1], box(-.5, -ENG.r - .08, ENG.w - .25, 1.0, .06, .5, { top: 'face' }), e.bench, { lit: lit('seal') });   // the seal plate (FROZEN)
  [-.7, .7].forEach(u => add([u, 0, ENG.w + .7], box(u - .08, -.06, ENG.w + ENG.r - .02, .16, .12, .22, { top: 'face' }), e.bench));
  // the intake and exhaust ducts (words in, words out)
  add([-2.0, 0, 1.0], box(-2.7, -.25, .8, 1.3, .5, .45, { top: 'face' }), e.bench);
  add([-2.75, 0, 1.0], box(-2.85, -.33, .72, .12, .66, .6, { top: 'face' }), e.bench);
  add([2.0, 0, 1.0], box(1.4, -.25, .8, 1.3, .5, .45, { top: 'face' }), e.bench);
  add([2.75, 0, 1.0], box(2.73, -.33, .72, .12, .66, .6, { top: 'face' }), e.bench);
  // THE FRAME (the harness): four uprights, two lower and two upper side beams, two top cross beams, four gussets, eight bolts
  const F = e.frame, fl = lit('frame');
  [[-FR.u, -FR.v], [FR.u, -FR.v], [-FR.u, FR.v], [FR.u, FR.v]].forEach(([u, v]) => add([u, v, 1.2], box(u - FR.t / 2, v - FR.t / 2, .08, FR.t, FR.t, FR.h, { top: 'face' }), F, { lit: fl }));
  [-FR.v, FR.v].forEach(v => { add([0, v, .3], box(-FR.u, v - FR.t / 2, .08, 2 * FR.u, FR.t, .18, { top: 'face' }), F, { lit: fl }); add([0, v, FR.h], box(-FR.u, v - FR.t / 2, FR.h - .1, 2 * FR.u, FR.t, .18, { top: 'face' }), F, { lit: fl }); });
  [-FR.u, FR.u].forEach(u => add([u, 0, FR.h], box(u - FR.t / 2, -FR.v, FR.h - .1, FR.t, 2 * FR.v, .18, { top: 'face' }), F, { lit: fl }));
  [[-FR.u + .1, -FR.v + .1], [FR.u - .3, -FR.v + .1], [-FR.u + .1, FR.v - .3], [FR.u - .3, FR.v - .3]].forEach(([u, v]) => add([u, v, FR.h - .3], box(u, v, FR.h - .4, .2, .2, .3, { top: 'face' }), F, { lit: fl }));
  [-1.4, -.5, .5, 1.4].forEach(u => [-FR.v, FR.v].forEach(v => add([u, v, FR.h + .1], vert(u, v, FR.h + .08, .05, .05), F)));
  // THE LOOP (think, act, observe): the track, three stations, the pieces of work riding it
  const L = e.loop, ll = lit('loop');
  add([0, 0, TRK.w], trackShapes(TRK.u, TRK.v, 0, 0, TRK.w, TRK.t), L, { lit: ll });
  const st = (q: V3, name: string) => { add(q, [...box(q[0] - .22, q[1] - .22, TRK.w + .14, .44, .44, .5, { top: 'face' }), ...vert(q[0], q[1], TRK.w + .64, .06, .5)], L, { lit: lit(name) }); };
  st([-TRK.u + .1, -TRK.v + .1, 0], 'think'); st([TRK.u - .1, -TRK.v + .1, 0], 'act'); st([TRK.u - .1, TRK.v - .1, 0], 'observe');
  add([-TRK.u + .1, -TRK.v + .1, TRK.w + 1.2], cyl([-TRK.u + .1, -TRK.v + .1, TRK.w + 1.14], [-TRK.u + .1, -TRK.v + .1, TRK.w + 1.3], .14), L, { role: 'power', lit: lit('think') });   // the think lamp
  add([TRK.u - .1, -TRK.v + .1, TRK.w + 1.2], box(TRK.u - .4, -TRK.v - .08, TRK.w + 1.1, .5, .14, .12, { top: 'face' }), L, { lit: lit('act') });   // the act arm
  add([TRK.u - .1, TRK.v - .1, TRK.w + 1.2], cyl([TRK.u - .1, TRK.v - .1 - .16, TRK.w + 1.2], [TRK.u - .1, TRK.v - .1 + .16, TRK.w + 1.2], .11), L, { role: 'signal', lit: lit('observe') });   // the observe eye
  const n = ws.pieces ?? 5;
  for (let i = 0; i < n; i++) { const q = trackAt(((ws.loopLive ? t : 0) * LOOP_SPEED / 22.4) + i / n); add(q, box(q[0] - .1, q[1] - .1, q[2], .2, .2, .2, { top: 'face' }), L, { role: 'signal' }); }
  add([2.0, -TRK.v, TRK.w + .2], box(1.7, -TRK.v - .2, TRK.w, .6, .62, .34, { top: 'face' }), e.mem, { lit: lit('plugin') });   // the plugin: a clamp on the track
  // THE TOOL RACK (behind, left): two posts, two rails, four tool cartridges, four sockets
  const T = e.tools, tl = lit('tools');
  [-1.3, 1.3].forEach(v => add([-4.9, v, .9], vert(-4.9, v, .1, .07, 1.9), T, { lit: tl }));
  add([-4.9, 0, 1.0], box(-4.95, -1.3, .95, .1, 2.6, .1, { top: 'face' }), T, { lit: tl });
  add([-4.9, 0, 2.0], box(-4.95, -1.3, 1.95, .1, 2.6, .1, { top: 'face' }), T, { lit: tl });
  [-.9, -.3, .3, .9].forEach((v, i) => { add([-4.75, v, 1.5], box(-4.9, v - .22, 1.1, .3, .44, .7, { top: 'face' }), T, { lit: i === 1 ? lit('tools') : 'normal' }); add([-4.75, v, 1.02], box(-4.86, v - .15, .95, .22, .3, .14, { top: 'face' }), T, { role: 'signal', lit: lit('socket') }); });
  // MEMORY, SKILLS, THE GUARD RAIL, THE CONTROLS, THE HELPER STAND
  const M = e.mem;
  add([-4.6, 3.4, .8], box(-5.1, 2.9, .1, 1.0, 1.0, 1.6, { top: 'face' }), M, { lit: lit('memory') });   // the memory cabinet
  [.35, .85, 1.35].forEach(w => add([-4.08, 3.4, w], box(-4.12, 3.0, w - .18, .06, .8, .36, { top: 'face' }), M, { lit: lit('memory') }));   // three drawer fronts
  add([4.4, -3.4, .2], box(3.8, -3.9, .1, 1.2, .9, .16, { top: 'face' }), M, { lit: lit('skills') });   // the skills tray
  [0, 1, 2, 3, 4].forEach(i => add([4.0 + i * .2, -3.4, .5], box(3.95 + i * .2, -3.75, .26, .04, .6, .5, { top: 'face' }), M, { lit: lit('skills') }));   // five skill cards
  [[-5.6, -4.6], [5.0, -4.6], [-5.6, 4.6], [5.0, 4.6]].forEach(([u, v]) => add([u, v, .5], vert(u, v, .1, .05, .9), M, { lit: lit('guard') }));
  add([-.3, -4.6, 1.0], box(-5.6, -4.63, .9, 10.6, .06, .06, { top: 'face' }), M, { lit: lit('guard') });
  add([-.3, 4.6, 1.0], box(-5.6, 4.57, .9, 10.6, .06, .06, { top: 'face' }), M, { lit: lit('guard') });
  add([-5.6, 0, 1.0], box(-5.63, -4.6, .9, .06, 9.2, .06, { top: 'face' }), M, { lit: lit('guard') });
  add([4.6, 3.2, .7], box(4.2, 2.9, .1, .8, .6, 1.3, { top: 'face' }), M, { lit: lit('panel') });   // the control panel
  add([4.2, 3.2, 1.2], cyl([4.14, 3.2, 1.15], [4.22, 3.2, 1.15], .18), M, { role: 'signal', lit: lit('panel') });   // the score dial
  [2.98, 3.42].forEach(v => add([4.2, v, .75], cyl([4.14, v, .72], [4.22, v, .72], .06), M, { role: 'power' }));   // two lamps
  add([4.6, 3.2, 1.6], cyl([4.6, 3.2, 1.4], [4.75, 3.2, 1.75], .04), M, { lit: lit('panel') });   // the lever
  // the helper stand (a subagent): a quarter-size stand with its own small engine
  const H: V3 = [-3.6, -3.9, 0];
  add([H[0], H[1], .5], box(H[0] - .5, H[1] - .35, .1, 1.0, .7, .1, { top: 'face' }), M, { lit: lit('sub') });
  [[-.45, -.3], [.45, -.3], [-.45, .3], [.45, .3]].forEach(([du, dv]) => add([H[0] + du, H[1] + dv, .6], box(H[0] + du - .04, H[1] + dv - .04, .2, .08, .08, .8, { top: 'face' }), M, { lit: lit('sub') }));
  add([H[0], H[1], 1.0], box(H[0] - .5, H[1] - .04, .95, 1.0, .08, .06, { top: 'face' }), M, { lit: lit('sub') });
  add([H[0], H[1], .55], cyl([H[0] - .32, H[1], .55], [H[0] + .32, H[1], .55], .16), M, { lit: lit('sub') });
  // THE WORKSHOP (Harness²): the editor's desk with blueprints, three probe rigs with gauges, the composer's desk, the library
  const S = e.shop, su = SHOP.u;
  add([su - 2.4, -3.6, .5], box(su - 3.2, -4.1, .1, 1.6, 1.0, .85, { top: 'face' }), S, { lit: lit('editor') });   // the editor's desk
  const pr = ws.propose ?? 0;
  add([su - 2.4, -3.6, .97], box(su - 3.0, -3.95, .95, 1.2, .7, .03, { top: 'face' }), S, { role: 'signal', lit: lit('editor') });   // the current blueprint
  add([su - 2.9, -3.6, .97 + .9 * pr], box(su - 3.1, -3.95 - .5 * pr, .95 + .9 * pr, 1.0, .7, .03, { top: 'face' }), S * (pr > .02 ? 1 : 0), { role: 'power', lit: 'lit' });     // candidate A (general)
  add([su - 1.8, -3.6, .97 + .9 * pr], box(su - 2.3, -3.95 + .5 * pr, .95 + .9 * pr, 1.0, .7, .03, { top: 'face' }), S * (pr > .02 ? 1 : 0), { role: 'power', lit: 'lit' });     // candidate B (domain)
  const rigs: V3[] = [[su, -1.9, 0], [su, 0, 0], [su, 1.9, 0]];
  rigs.forEach((R, i) => {
    const rl = ws.lit === 'rigs' ? 'lit' : 'normal';
    add([R[0], R[1], .5], box(R[0] - .7, R[1] - .55, .1, 1.4, 1.1, .1, { top: 'face' }), S, { lit: rl });
    [[-.65, -.5], [.65, -.5], [-.65, .5], [.65, .5]].forEach(([du, dv]) => add([R[0] + du, R[1] + dv, .8], box(R[0] + du - .05, R[1] + dv - .05, .2, .1, .1, 1.2, { top: 'face' }), S, { lit: rl }));
    add([R[0], R[1], 1.4], box(R[0] - .7, R[1] - .05, 1.35, 1.4, .1, .08, { top: 'face' }), S, { lit: rl });
    add([R[0], R[1], .7], cyl([R[0] - .45, R[1], .7], [R[0] + .45, R[1], .7], .22), S, { lit: rl });
    add([R[0], R[1], .3], trackShapes(.95, .75, R[0], R[1], .22, .1, .08), S, { lit: rl });
    const g = (ws.gauges || [0, 0, 0])[i];
    add([R[0] - 1.2, R[1], .5], box(R[0] - 1.3, R[1] - .2, .1, .14, .4, .9, { top: 'face' }), S, { lit: ws.lit === 'gauges' ? 'lit' : 'normal' });   // the gauge post
    if (g > .01) add([R[0] - 1.2, R[1], .55 + .4 * g], box(R[0] - 1.27, R[1] - .13, .16, .08, .26, .8 * g, { top: 'face' }), S, { role: i === 0 ? 'structure' : 'power', lit: 'lit' });   // its bar: how the run behaved
  });
  add([su + 2.2, 3.4, .5], box(su + 1.4, 2.9, .1, 1.6, 1.0, .85, { top: 'face' }), S, { lit: lit('composer') });   // the composer's desk
  const cp = ws.compose ?? 0;
  add([su + 2.2, 3.4, .97], box(su + 1.6, 3.05, .95, 1.2, .7, .03 + .1 * cp, { top: 'face' }), S, { role: 'signal', lit: lit('composer') });   // the composed blueprint
  add([su + 3.6, -2.6, 1.0], box(su + 3.1, -3.1, .1, 1.0, 1.0, 2.0, { top: 'face' }), S, { lit: lit('library') });   // the library cabinet
  [.4, .85, 1.3, 1.75].forEach(w => add([su + 3.08, -2.6, w], box(su + 3.04, -3.0, w - .18, .06, .8, .36, { top: 'face' }), S, { lit: lit('library') }));
  const ls = ws.lesson ?? 0;
  if (ls > .01) add([su + 3.0 - 1.2 * (1 - ls), -2.6, 1.6 + .6 * (1 - ls)], box(su + 2.9 - 1.2 * (1 - ls), -2.9, 1.5 + .6 * (1 - ls), .04, .6, .4, { top: 'face' }), S, { role: 'power', lit: 'lit' });   // the lesson card, filed
  return P;
}
function draw(v: View, t: number) {
  const c = v.cam, ws: WS = v.ws || {};
  K.setLOD(c.k);
  let s = K.em(K.stage(B.u0, B.v0, B.u1, B.v1, B.T), c, 'ground');
  const P = parts(ws, t).sort((a, b) => K.depth(a.q) - K.depth(b.q));
  P.forEach(p => { s += K.em(p.shapes, c, p.role || 'structure', p.lit || 'normal', p.op! < .999 ? { op: p.op } : {}); });
  // the loop's motion: while the loop is live the work pieces ride the track (declared moving); the dashed current shows its direction while flow is on
  const e: Era = { ...ERA_ALL, ...(ws.era || {}) };
  if (e.loop > .5) {
    const S = trackPts().map(q => scr(c, q));
    if (ws.flow) s += K.current(S, t * LOOP_SPEED / 1.4, { role: 'signal', op: 1, w: 2.4, dash: [10, 9] });
    if (ws.loopLive) K.moving('work', c, trackPts(0, 0, TRK.u + .2, TRK.v + .2, TRK.w + .3));
  }
  if (ws.extra) s += ws.extra(c);
  return s;
}

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const O: V3 = [0, 0, .9];
const C = {
  bench: () => A(cam(150, O, 600, 600), cam(120, O, 500, 1060)),
  engine: () => A(cam(230, [0, 0, 1.0], 560, 560), cam(190, [0, 0, 1.0], 520, 1000)),
  loop: () => A(cam(120, [.4, -.4, .9], 560, 560), cam(92, [.4, 0, .9], 500, 1070)),
  stand: () => A(cam(92, [-.4, 0, .8], 560, 560), cam(78, [-.4, 0, .8], 500, 1060)),
  shop: () => A(cam(100, [SHOP.u + .4, 0, .8], 600, 580), cam(80, [SHOP.u + .4, 0, .8], 500, 1040)),
  editor: () => A(cam(170, [SHOP.u - 2.2, -3.0, .9], 520, 600), cam(150, [SHOP.u - 2.2, -3.0, .9], 500, 1120)),
  rigs: () => A(cam(130, [SHOP.u - .3, 0, .8], 560, 580), cam(105, [SHOP.u - .3, 0, .8], 500, 1040)),
  library: () => A(cam(160, [SHOP.u + 3.0, -2.2, 1.0], 560, 600), cam(140, [SHOP.u + 3.0, -2.2, 1.0], 500, 1060)),
  wide: () => A(cam(62, [4.2, 0, .7], 640, 580), cam(52, [4.2, 0, .7], 520, 1060)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
const P2 = (c: Cam, q: V3) => scr(c, q) as [number, number];
const sch = { id: 'sch', text: 'A SOFTWARE SYSTEM, DRAWN AS A MACHINE', phase: 'reveal' as const, at: .2, until: 'keep' as const };
const tag = (b: Clock, id: string, t: number) => { const p = A([1824, 940], [K.FR.safe.x0 + 4, 1470]); return K.tagItem(b, id, t, p[0], p[1], A('end', 'start') as any); };
/** the still anchors captions point at */
const engineTop = (c: Cam) => P2(c, [0, 0, ENG.w + ENG.r + .1]);
const frameCorner = (c: Cam) => P2(c, [FR.u, -FR.v, FR.h + .1]);
const railBack = (c: Cam) => P2(c, [-1.2, -TRK.v, TRK.w + .14]);

/* ================= the beat library ================= */
const beats: Record<string, BeatDef> = {
  /* 01 the model alone (2022): a sealed engine on a bench; it answers, it cannot act */
  site: {
    acc: 'structure', text: 'An AI model alone is a sealed engine: words in, words out. It cannot open a file or run a tool.',
    short: 'An AI model alone is a sealed engine: words in, words out. It cannot open a file or run a tool.',
    shot: C.engine,
    items: [sch, { id: 'frz', text: 'WEIGHTS FROZEN', at: 1.4 }],
    view: (b, t) => {
      const c = b.cam(t), p = P2(c, [0, -ENG.r - .1, ENG.w]);
      const over = tag(b, 'sch', t) + K.label(b, 'frz', t, p, [p[0] - A(170, 120), p[1] + A(120, 150)], 'end');
      return { level: 'L1', cam: c, ws: { era: { frame: 0, loop: 0, tools: 0, mem: 0, shop: 0 }, lit: b.capUp(t) ? 'engine' : undefined }, over, cap: A(capH(engineTop(c), 'right', { x: 1180 }), capV(engineTop(c), 'top')) };
    },
  },
  /* 02 the loop (2022): think, act, observe */
  loop: {
    acc: 'signal', text: 'In 2022 researchers put the model in a loop: think, act, observe, repeat. Now it could work through a task.',
    short: 'In 2022 researchers put the model in a loop: think, act, observe, repeat. Now it could work through a task.',
    shot: C.loop, reveal: 1.2,
    items: [sch, { id: 'th', text: 'THINK', at: 1.2 }, { id: 'ac', text: 'ACT', at: 2.4 }, { id: 'ob', text: 'OBSERVE', at: 3.6 }],
    view: (b, t) => {
      const c = b.cam(t), up = inOut(seg(t, b.revealStart, b.revealStart + 1.2));
      const q1 = P2(c, [-TRK.u + .1, -TRK.v + .1, TRK.w + 1.3]), q2 = P2(c, [TRK.u - .1, -TRK.v + .1, TRK.w + 1.2]), q3 = P2(c, [TRK.u - .1, TRK.v - .1, TRK.w + 1.2]);
      let over = tag(b, 'sch', t);
      over += K.label(b, 'th', t, q1, [q1[0] - A(40, 120), q1[1] + A(-110, 60)], 'end') + K.label(b, 'ac', t, q2, [q2[0] + A(40, -110), q2[1] + A(90, -110)], 'start') + K.label(b, 'ob', t, q3, [q3[0] + A(60, 80), q3[1] + A(90, 120)], 'start');
      return { level: 'L1', cam: c, ws: { era: { frame: 0, loop: up, tools: 0, mem: 0, shop: 0 }, loopLive: true, flow: b.capUp(t), lit: b.capUp(t) ? 'loop' : undefined }, over, cap: A(capH(railBack(c), 'right', { x: 1180 }), capV(engineTop(c), 'top')) };
    },
  },
  /* 03 tools (2023) and the standard socket (2024) */
  tools: {
    acc: 'signal', text: 'By 2023 it called real tools: search, code, files. By late 2024 one open standard let any tool plug in.',
    short: 'By 2023 it called real tools: search, code, files. By late 2024 one open standard let any tool plug in.',
    shot: C.stand, reveal: 1.2,
    items: [sch, { id: 'tr', text: 'TOOLS', at: 1.2 }, { id: 'so', text: 'STANDARD SOCKET', at: 2.6 }],
    view: (b, t) => {
      const c = b.cam(t), up = inOut(seg(t, b.revealStart, b.revealStart + 1.2));
      const q1 = P2(c, [-4.75, -.3, 1.85]), q2 = P2(c, [-4.75, .9, 1.0]);
      let over = tag(b, 'sch', t) + K.label(b, 'tr', t, q1, [q1[0] - A(40, 20), q1[1] - A(130, 150)], 'end') + K.label(b, 'so', t, q2, [q2[0] - A(60, 30), q2[1] + A(120, 140)], 'end');
      return { level: 'L1', cam: c, ws: { era: { frame: 0, loop: 1, tools: up, mem: 0, shop: 0 }, loopLive: true, flow: true, lit: b.capUp(t) ? (t < b.at('so') ? 'tools' : 'socket') : undefined }, over, cap: A(capH(engineTop(c), 'right', { x: 1180 }), capV(engineTop(c), 'top')) };
    },
  },
  /* 04 the harness: the frame and everything on it; the engine stays sealed */
  harness: {
    acc: 'structure', text: 'The frame around the engine is the harness: the loop, the tools, the memory, the rules. The weights never change.',
    short: 'The frame around the engine is the harness: the loop, the tools, the memory, the rules. The weights never change.',
    shot: C.stand, reveal: 1.4,
    items: [sch, { id: 'hn', text: 'THE HARNESS', at: 1.2 }, { id: 'me', text: 'MEMORY', at: 2.6 }],
    view: (b, t) => {
      const c = b.cam(t), up = inOut(seg(t, b.revealStart, b.revealStart + 1.4));
      const q1 = P2(c, A([-FR.u, -FR.v, FR.h + .1] as V3, [FR.u, -FR.v, FR.h + .1] as V3)), q2 = P2(c, [-4.1, 3.4, 1.4]);
      let over = tag(b, 'sch', t) + K.label(b, 'hn', t, q1, [q1[0] + A(60, 30), q1[1] - A(70, 140)], 'start') + K.label(b, 'me', t, q2, [q2[0] - A(60, 20), q2[1] + A(130, 150)], 'end');
      return { level: 'L1', cam: c, ws: { era: { frame: up, loop: 1, tools: 1, mem: up, shop: 0 }, loopLive: true, flow: true, lit: b.capUp(t) ? (t < b.at('me') ? 'frame' : 'memory') : undefined }, over, cap: A(capH(engineTop(c), 'right', { x: 1180 }), capV(engineTop(c), 'top')) };
    },
  },
  /* 05 the harness matters: the same engine, different frames, different scores */
  matters: {
    acc: 'signal', text: 'The frame matters as much as the engine. In a 2026 test one model scored 64 in a basic frame, 76 in a better one.',
    short: 'The frame matters as much as the engine: in a 2026 test one model scored 64 in a basic frame, 76 in a better one.',
    shot: C.stand,
    items: [sch, { id: 'b64', text: '64 · BASIC FRAME', at: 1.2 }, { id: 'b76', text: '76 · IMPROVED FRAME', at: 3.0 }],
    view: (b, t) => meterView(b, t, 'matters'),
  },
  /* 06 the eight parts, each a file */
  parts8: {
    acc: 'structure', text: 'By 2026 a harness can be eight editable files: system prompt, guardrails, memory, skills, tool guidance, scripts, subagents, plugin.',
    short: 'By 2026 a harness can be eight editable files: system prompt, guardrails, memory, skills, tool guidance, scripts, subagents, plugin.',
    shot: C.stand,
    items: [sch, { id: 'gd', text: 'GUARDRAILS', at: 1.2 }, { id: 'sk', text: 'SKILLS', at: 2.6 }, { id: 'sa', text: 'SUBAGENT', at: 4.0 }, { id: 'pl', text: 'PLUGIN', at: 5.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      const q1 = P2(c, [-5.6, -4.6, A(.55, 1.0)]), q2 = P2(c, [4.6, -3.4, .8]), q3 = P2(c, [-3.6, -3.9, 1.0]), q4 = P2(c, [2.0, -TRK.v - .2, TRK.w + .34]);
      let over = tag(b, 'sch', t);
      over += K.label(b, 'gd', t, q1, [q1[0] - A(50, 10), q1[1] - A(20, 130)], 'end') + K.label(b, 'sk', t, q2, [q2[0] + A(80, 40), q2[1] + A(70, 100)], 'start');
      over += K.label(b, 'sa', t, q3, [q3[0] - A(40, 20), q3[1] + A(110, 130)], 'end') + K.label(b, 'pl', t, q4, [q4[0] + A(90, 50), q4[1] + A(160, 130)], 'start');
      const which = ['gd', 'sk', 'sa', 'pl'].filter(id => t >= b.at(id)).pop();
      const litOf: Record<string, string> = { gd: 'guard', sk: 'skills', sa: 'sub', pl: 'plugin' };
      return { level: 'L1', cam: c, ws: { era: ERA_ALL, loopLive: true, flow: true, lit: which ? litOf[which] : undefined }, over, cap: A(capH(engineTop(c), 'right', { x: 1180, shift: -140 }), capV(engineTop(c), 'top')) };
    },
  },
  /* 07 Harness²: the workshop; propose two edited blueprints */
  propose: {
    acc: 'power', text: 'Harness² adds a workshop. For each task an editor model drafts two edited frames: one general fix, one for the task\'s field.',
    short: 'Harness² adds a workshop. For each task an editor model drafts two edited frames: one general fix, one for the field.',
    shot: C.editor, reveal: 1.2,
    items: [sch, { id: 'ed', text: 'EDITOR', phase: 'reveal', at: .6 }, { id: 'ca', text: 'GENERAL FIX', at: 1.2 }, { id: 'cb', text: 'FOR THIS FIELD', at: 2.6 }],
    view: (b, t) => {
      const c = b.cam(t), pr = inOut(seg(t, b.revealStart + .2, b.revealStart + 1.2));
      const qa = P2(c, A([SHOP.u - 2.4, -4.1, 1.9] as V3, [SHOP.u - 3.1, -3.75, 1.9] as V3)), qb = P2(c, [SHOP.u - 1.3, -3.1, 1.9]), qe = P2(c, [SHOP.u - 3.2, -3.6, .9]);
      let over = tag(b, 'sch', t) + K.label(b, 'ed', t, qe, [qe[0] - A(80, 40), qe[1] + A(110, 130)], 'end');
      over += K.label(b, 'ca', t, qa, [qa[0] - A(60, 60), qa[1] - A(110, 10)], 'end') + K.label(b, 'cb', t, qb, [qb[0] + A(60, 30), qb[1] - A(100, 120)], 'start');
      return { level: 'L1', cam: c, ws: { era: ERA_ALL, propose: pr, lit: 'editor' }, over, cap: A(capH(P2(c, [SHOP.u - 2.4, -3.1, .95]), 'right', { x: 1180 }), capV(P2(c, [SHOP.u - 2.4, -3.6, 1.0]), 'top')) };
    },
  },
  /* 08 probe: three rigs run the same task; the contrast, not an answer key */
  probe: {
    acc: 'power', text: 'Both run the same task beside the original. With no answer key, it compares how each one behaved: a contrast.',
    short: 'Both run the same task beside the original. With no answer key, it compares how each one behaved: a contrast.',
    shot: C.rigs,
    items: [sch, { id: 'ref', text: 'ORIGINAL', at: 1.2 }, { id: 'ct', text: 'BEHAVIOUR, NOT A SCORE', at: 2.8 }],
    view: (b, t) => {
      const c = b.cam(t), g = seg(t, b.settleEnd + .4, b.settleEnd + 2.6);
      const q1 = P2(c, [SHOP.u, -1.9, 1.45]), q2 = P2(c, [SHOP.u - 1.2, 0, 1.0]);
      let over = tag(b, 'sch', t) + K.label(b, 'ref', t, q1, [q1[0] + A(-60, 90), q1[1] - A(110, 90)], A('end', 'start') as any) + K.label(b, 'ct', t, q2, [q2[0] - A(60, 20), q2[1] + A(130, 150)], 'end');
      return { level: 'L1', cam: c, ws: { era: ERA_ALL, propose: 1, gauges: [.45 * g, .8 * g, .62 * g], lit: t < b.at('ct') ? 'rigs' : 'gauges' }, over, cap: A(capH(P2(c, [SHOP.u + .7, 1.9, 1.45]), 'right', { x: 1180 }), capV(P2(c, [SHOP.u, 0, 1.45]), 'top')) };
    },
  },
  /* 09 compose: keep what the evidence supports; the result */
  compose: {
    acc: 'signal', text: 'A composer keeps what the evidence supports and builds the next frame. One such step lifted a score from 64 to 76.',
    short: 'A composer keeps what the evidence supports and builds the next frame. One such step lifted a score from 64 to 76.',
    shot: C.shop,
    items: [sch, { id: 'cm', text: 'COMPOSER', at: 1.2 }, { id: 'g115', text: '+11.5 POINTS', at: 2.8 }],
    view: (b, t) => {
      const c = b.cam(t), cp = seg(t, b.settleEnd + .3, b.settleEnd + 1.5);
      const q = P2(c, [SHOP.u + 2.2, 3.05, 1.0]);
      let over = tag(b, 'sch', t) + K.label(b, 'cm', t, q, [q[0] + A(80, 40), q[1] + A(90, 120)], 'start') + K.qtyItem(b, 'g115', t, q[0] + A(330, 200), q[1] + A(150, 40), 'start');
      return { level: 'L1', cam: c, ws: { era: ERA_ALL, propose: 1, gauges: [.45, .8, .62], compose: cp, lit: 'composer' }, over, cap: A(capH(P2(c, [SHOP.u - 2.4, -3.1, .95]), 'right', { x: 1180 }), capV(P2(c, [SHOP.u + .4, 0, 1.45]), 'top')) };
    },
  },
  /* 10 the library: lessons for the next task */
  library: {
    acc: 'power', text: 'After each task it files the frame it kept and the lesson behind it. The next task starts from a better workshop.',
    short: 'After each task it files the frame it kept and the lesson behind it. The next task starts from a better workshop.',
    shot: C.library,
    items: [sch, { id: 'lb', text: 'THE LIBRARY', at: 1.2 }, { id: 'ls', text: 'A LESSON', at: 4.8 }],
    view: (b, t) => {
      const c = b.cam(t), ls = seg(t, b.at('lb') + 1.8, b.at('ls') - .6);
      const q1 = P2(c, [SHOP.u + 3.6, -2.1, 2.1]), q2 = P2(c, [SHOP.u + 3.0, -2.9, 1.7]);
      let over = tag(b, 'sch', t) + K.label(b, 'lb', t, q1, [q1[0] + A(60, -60), q1[1] - A(100, 40)], A('start', 'end') as any) + K.label(b, 'ls', t, q2, [q2[0] - A(90, 40), q2[1] - A(120, 140)], 'end');
      if (ls > 0 && ls < 1) K.action('lesson', c, [[SHOP.u + 1.8, -2.6, 2.2], [SHOP.u + 3.0, -2.6, 1.5]]);
      return { level: 'L1', cam: c, ws: { era: ERA_ALL, propose: 1, compose: 1, lesson: ls, lit: 'library' }, over, cap: A(capH(P2(c, [SHOP.u + 3.6, -2.6, 2.1]), 'right', { x: 1180 }), capV(P2(c, [SHOP.u + 3.6, -2.6, 2.1]), 'top')) };
    },
  },
  /* 11 limits: it costs runs; no answer key means it can be fooled */
  limits: {
    acc: 'structure', text: 'It costs extra runs, and with no answer key the evidence can mislead it. But now the harness improves itself.',
    short: 'It costs extra runs, and with no answer key the evidence can mislead it. But now the harness improves itself.',
    shot: C.wide,
    items: [sch],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: { era: ERA_ALL, loopLive: true, flow: true, propose: 1, gauges: [.45, .8, .62], compose: 1, lesson: 1 }, over: tag(b, 'sch', t), cap: A(capH(frameCorner(c), 'right', { x: 1180 }), capV(engineTop(c), 'top')) }; },
  },
  /* recap (long cut) */
  'r-harness': {
    acc: 'structure', text: 'The model is a sealed engine; the harness is the frame around it, with its loop, tools, memory and rules.', shot: C.stand,
    items: [sch],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: { era: ERA_ALL, loopLive: true, flow: b.capUp(t), lit: b.capUp(t) ? 'frame' : undefined }, over: tag(b, 'sch', t), cap: A(capH(engineTop(c), 'right', { x: 1180 }), capV(engineTop(c), 'top')) }; },
  },
  'r-ppc': {
    acc: 'power', text: 'Harness² proposes two edited frames, probes them on the same task, and composes the next frame from the contrast.', shot: C.rigs,
    items: [sch],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: { era: ERA_ALL, propose: 1, gauges: [.45, .8, .62], compose: 1, lit: b.capUp(t) ? 'rigs' : undefined }, over: tag(b, 'sch', t), cap: A(capH(P2(c, [SHOP.u + .7, 1.9, 1.45]), 'right', { x: 1180 }), capV(P2(c, [SHOP.u, 0, 1.45]), 'top')) }; },
  },
  'r-library': {
    acc: 'power', text: 'Each task leaves a lesson in the library, so the next harness is improved by a better improver.', shot: C.library,
    items: [sch],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: { era: ERA_ALL, propose: 1, compose: 1, lesson: 1, lit: b.capUp(t) ? 'library' : undefined }, over: tag(b, 'sch', t), cap: A(capH(P2(c, [SHOP.u + 3.6, -2.6, 2.1]), 'right', { x: 1180 }), capV(P2(c, [SHOP.u + 3.6, -2.6, 2.1]), 'top')) }; },
  },
  hold: { acc: 'structure', text: '', shot: C.wide, items: [sch], view: (b, t) => ({ level: 'L1', cam: b.cam(t), ws: { era: ERA_ALL, loopLive: true, flow: true, propose: 1, gauges: [.45, .8, .62], compose: 1, lesson: 1 }, over: tag(b, 'sch', t) }) },
  'hold-short': { acc: 'structure', text: '', shot: C.wide, items: [sch], view: (b, t) => ({ level: 'L1', cam: b.cam(t), ws: { era: ERA_ALL, loopLive: true, flow: true, propose: 1, gauges: [.45, .8, .62], compose: 1, lesson: 1 }, over: tag(b, 'sch', t) }) },
};

/* ---------- the score meter beside the stand: the same engine, two frames (MODEL.base, MODEL.step) ---------- */
function meterView(b: Clock, t: number, _mode: 'matters'): View {
  const c = b.cam(t), PG = page();
  const mx = A(1250, 820), my = A(850, 1400), mh = A(300, 280), mw = A(44, 44), SC = mh / 100;
  const op = b.live(t, .5) * (1 - seg(t, b.readEnd, b.readEnd + .6));
  const g1 = seg(t, b.at('b64') - .7, b.at('b64') - .1), g2 = seg(t, b.at('b76') - .7, b.at('b76') - .1);
  let over = tag(b, 'sch', t);
  if (op > .003) {
    const lv = live('signal'), mid = col('structure', 'mid');
    over += `<g opacity="${op.toFixed(3)}"><rect x="${f1(mx)}" y="${f1(my - mh)}" width="${mw * 2 + 14}" height="${mh}" rx="3" fill="${PG.surface}" stroke="${PG.muted}" stroke-width="1.6"/>`;
    if (g1 > 0) over += `<rect x="${f1(mx + 5)}" y="${f1(my - MODEL.base * SC * g1)}" width="${mw - 10}" height="${f1(MODEL.base * SC * g1)}" rx="2" fill="${mid}"/>`;
    if (g2 > 0) over += `<rect x="${f1(mx + mw + 9)}" y="${f1(my - MODEL.step * SC * g2)}" width="${mw - 10}" height="${f1(MODEL.step * SC * g2)}" rx="2" fill="${lv}"/>`;
    over += `</g>`;
    if (g2 > .9) K.mark('score-bars', lv, op, PG.surface);
  }
  const lx = A(mx + 2 * mw + 30, mx + 2 * mw + 26), la = 'start';
  over += K.qtyItem(b, 'b64', t, lx, my - MODEL.base * SC + 8, la) + K.qtyItem(b, 'b76', t, lx, my - MODEL.step * SC - 26, la);
  return { level: 'L1', cam: c, ws: { era: ERA_ALL, loopLive: true, flow: true, lit: 'panel' }, over, cap: A(capH(engineTop(c), 'right', { x: 1180, shift: -200 }), capV(engineTop(c), 'top')) };
}

const world: K.World = { slug: 'harness-evolution', title: 'How an AI agent harness *improves itself*', beats, draw, setup: (_T: Timeline) => {} };
export default world;
