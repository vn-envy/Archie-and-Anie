/* Time and easing. Every motion in an explainer is a pure function of t built from these. */
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
/** 0..1 progress of t through [a, b] */
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a || 1e-9));
/** 0..1 progress of t through [a, a + d] */
export const frac = (t: number, a: number, d: number) => clamp((t - a) / (d || 1e-9));
export const lerp = (a: number, b: number, s: number) => a + (b - a) * s;
export const inOut = (x: number) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export const ease = (x: number) => inOut(clamp(x));
export const out3 = (x: number) => 1 - Math.pow(1 - x, 3);
export const smooth = (x: number) => x * x * (3 - 2 * x);
/** cubic-bezier(x1,y1,x2,y2) solved numerically */
export function bez(x1: number, y1: number, x2: number, y2: number) {
  return (x: number) => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let lo = 0, hi = 1, s = x;
    for (let i = 0; i < 24; i++) { s = (lo + hi) / 2; const bx = 3 * (1 - s) * (1 - s) * s * x1 + 3 * (1 - s) * s * s * x2 + s * s * s; if (bx < x) lo = s; else hi = s; }
    return 3 * (1 - s) * (1 - s) * s * y1 + 3 * (1 - s) * s * s * y2 + s * s * s;
  };
}
/** the house ease, cubic-bezier(.45, 0, .25, 1) */
export const EASE = bez(.45, 0, .25, 1);
/** a trapezoid speed profile (accelerate, cruise, decelerate) integrated to 0..1 */
export const trap = (x: number, f = .12) => { const vm = 1 / (1 - f); return x <= 0 ? 0 : x >= 1 ? 1 : x < f ? .5 * vm * x * x / f : x < 1 - f ? vm * (x - f / 2) : 1 - .5 * vm * (1 - x) * (1 - x) / f; };
/** deterministic pseudo-random sequence (never Math.random in a frame) */
export function rng(seed: number) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
/* smoothIn and burst re-express the envelope helpers of the Anatomy skill (wheresryan22/anatomy kit/gl.mjs lines
 * 159-164, commit 1482e84; MIT, licence text in kit/vendor/anatomy/LICENSE): a smoothstep between two times and the
 * envelope of a one-shot event from its age */
/** smoothstep of x through [a, b]: 0 before a, 1 after b, zero slope at both ends (smooth(x) above is the unit form) */
export const smoothIn = (a: number, b: number, x: number) => smooth(seg(x, a, b));
/** a one-shot event (a flash, a click, a pop, a shake) from its age in s: a smoothstep attack over `rise` s to exactly
 *  1, then an exponential decay with time constant `fall`; 0 before the event. Overlapping events add. Never a value
 *  set to 1 between two frames: rise 0.08-0.12 s is three frames at 30 fps */
export const burst = (age: number, rise: number, fall: number) => age > 0 ? smoothIn(0, rise, age) * Math.exp(-Math.max(0, age - rise) / fall) : 0;
export type Key = { t: number; v: number };
/** eased keyframes: the value at t between {t, v} keys (e between each pair, inOut by default), flat before the first
 *  and after the last. The house form of "ease toward targets", promoted from the wind-turbine example's windOf */
export function keyed(keys: Key[], t: number, e: (x: number) => number = inOut) {
  if (t <= keys[0].t) return keys[0].v;
  for (let i = 1; i < keys.length; i++) if (t < keys[i].t) { const a = keys[i - 1], b = keys[i]; return lerp(a.v, b.v, e(seg(t, a.t, b.t))); }
  return keys[keys.length - 1].v;
}
/** share i of n staggered moves (an exploded view): assembly i leaves `gap` s after the previous one, each over `dur` s
 *  with the house ease; closing reverses the order (the last out is the first home). i = 0 is the outermost part, the
 *  one everything else sits on or inside. Fit (n - 1) x gap + dur inside the beat's reveal R, and the close inside
 *  capLeave + breathAfter after readEnd */
export const staggered = (i: number, n: number, t: number, t0: number, gap: number, dur: number, closing = false) => { const j = closing ? n - 1 - i : i; return EASE(seg(t, t0 + j * gap, t0 + j * gap + dur)); };
/** the step response of a spring as a closed form of t: from `from` at t0 toward `to` with the model's stiffness and
 *  damping (zeta = damping / 2 sqrt(stiffness): under 1 it overshoots once and rings, 1 is the critical settle, over 1
 *  creeps in without overshoot). Only where the subject is springy (a wire that twangs, a needle, a lever that
 *  bounces; the Anatomy test rig's RELEASE [320, 16] is zeta .45); a readout or an arriving part never overshoots.
 *  Declare the ringing part with K.moving while it rings. Re-expressed from the Anatomy skill's spring
 *  (wheresryan22/anatomy kit/react/live.tsx lines 109-122, commit 1482e84; MIT, licence text in kit/vendor/anatomy/LICENSE) */
export function springTo(t: number, t0: number, from: number, to: number, stiffness: number, damping: number) {
  if (t <= t0) return from;
  const w = Math.sqrt(stiffness), z = damping / (2 * w), x = t - t0, d = from - to;
  if (Math.abs(z - 1) < 1e-9) return to + d * (1 + w * x) * Math.exp(-w * x);
  if (z > 1) { const s = w * Math.sqrt(z * z - 1), r1 = -z * w + s, r2 = -z * w - s; return to + d * (r2 * Math.exp(r1 * x) - r1 * Math.exp(r2 * x)) / (r2 - r1); }
  const wd = w * Math.sqrt(1 - z * z);
  return to + d * Math.exp(-z * w * x) * (Math.cos(wd * x) + (z * w / wd) * Math.sin(wd * x));
}
/** a table on the fixed grid read back by linear interpolation: exact for the same t on every frame */
const gridFn = (T: Float64Array, n: number, dt: number) => (t: number) => { const x = clamp(t / dt, 0, n - 1), i = Math.floor(x), f = x - i; return T[i] + (T[i + 1] - T[i]) * f; };
/** a running integral of rate(t) on a fixed grid, for anything whose speed changes over time (rotors, flows):
 *  returns phase(t) = integral of rate from 0 to t, exact for the same t on every frame */
export function integrator(rate: (t: number) => number, until: number, dt = 1 / 600) {
  const n = Math.ceil((until + 1) / dt), T = new Float64Array(n + 1);
  for (let i = 1; i <= n; i++) T[i] = T[i - 1] + rate((i - .5) * dt) * dt;
  return gridFn(T, n, dt);
}
/** a first-order lag on the integrator grid: y starts at f(0) and follows f with time constant tau in s ({up, down}
 *  for a quantity that rises faster than it falls), y += (f - y)(1 - e^(-dt / tau)) a step, so a unit step is
 *  followed as 1 - e^(-t / tau). For a part that tracks a changing quantity (a rotor behind the wind, a needle behind
 *  a pressure) built in setup(T) with until = T.DURATION + 2; never the camera, which is at rest at settleEnd. The
 *  label that names a lagged value reads this value, scheduled for when it has arrived. The step of the Anatomy
 *  skill's follow (wheresryan22/anatomy kit/react/live.tsx lines 98-102, commit 1482e84; MIT, licence text in
 *  kit/vendor/anatomy/LICENSE) */
export function lagged(f: (t: number) => number, tau: number | { up: number; down: number }, until: number, dt = 1 / 600) {
  const n = Math.ceil((until + 1) / dt), Y = new Float64Array(n + 1);
  Y[0] = f(0);
  for (let i = 1; i <= n; i++) { const g = f((i - .5) * dt), tt = typeof tau === 'number' ? tau : g > Y[i - 1] ? tau.up : tau.down; Y[i] = Y[i - 1] + (g - Y[i - 1]) * (1 - Math.exp(-dt / tt)); }
  return gridFn(Y, n, dt);
}
/** a critically damped settle on the integrator grid: x starts at f(0) and follows f like a mass on a critically
 *  damped spring (w = 1 / seconds; v += (w^2 (f - x) - 2 w v) h, x += v h, four sub-steps a grid step), so it leaves
 *  with zero slope and arrives without overshoot: 99 % of a step at 6.64 x seconds. For a bar, a needle or a hue that
 *  settles toward a target that moves more than once. Re-expressed from the Anatomy skill's settle
 *  (wheresryan22/anatomy kit/gl.mjs lines 166-184, commit 1482e84; MIT, licence text in kit/vendor/anatomy/LICENSE) */
export function damped(f: (t: number) => number, seconds: number, until: number, dt = 1 / 600) {
  const n = Math.ceil((until + 1) / dt), X = new Float64Array(n + 1), w = 1 / seconds, h = dt / 4;
  let x = f(0), v = 0;
  X[0] = x;
  for (let i = 1; i <= n; i++) {
    const g = f((i - .5) * dt);
    for (let k = 0; k < 4; k++) { v += (w * w * (g - x) - 2 * w * v) * h; x += v * h; }
    X[i] = x;
  }
  return gridFn(X, n, dt);
}
