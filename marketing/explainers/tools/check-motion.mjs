// node tools/check-motion.mjs
// The motion lane's checks (K19 of the K batch from the Anatomy skill, 19 Oct 2026): the kit's own modules bundled
// from their TypeScript source with esbuild (the way voice-selftest.mjs does), isogen.js loaded as the page loads it,
// no browser. Every curve gets the critics' numbers:
//   - ease.ts: smoothIn and burst (burst is 0 before the event, exactly 1 at the end of its rise, 1/e at rise + fall),
//     keyed (flat outside its keys, the example's form), staggered (leaves in order, closes in reverse, fits
//     (n - 1) x gap + dur <= R), springTo (overshoots e^(-zeta pi / sqrt(1 - zeta^2)) = 20.5 % at zeta .45, settles,
//     never overshoots when critical or over-damped), lagged (starts at the input's own value, follows a unit step as
//     1 - e^(-t / tau), asymmetric tau), damped (zero slope at the onset, 99 % at 6.64 tau, no overshoot), and the
//     integrator unchanged on the shared grid;
//   - timeline.ts: live() and liveRest() through smooth (zero slope at both ends, .5 at mid-ramp), litK beside capUp,
//     op() still linear and centred on its time (ruling C7);
//   - phen.ts: pulse byte-identical for the same inputs and now registering its mark, pulseAt from an age (zero-slope
//     attack, exactly 1 at the end of its rise), glow (a saturated body with a pale core, one group opacity, its mark
//     on the face it sits on).
// Prints one line per check (ok / FAIL) and exits 1 on any failure; selftest.mjs runs it.
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { KIT, REPO, log } from './lib.mjs';

const t0 = Date.now(), fails = [];
const ok = (cond, what) => { if (!cond) fails.push(what); log(`${cond ? 'ok  ' : 'FAIL'} motion: ${what}`); return cond; };
const near = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;
const E = Math.exp;

// the kit's modules, bundled from source; isogen.js (the house generator, unmodified) goes in front as the page has it
const isogen = fs.readFileSync(path.join(REPO, 'assets/isometry/source/isogen.js'), 'utf8');
const names = [...isogen.matchAll(/^function ([A-Za-z0-9_]+)\(/gm)].map(m => m[1]);
const banner = '(function () {\n' + isogen + '\n' + names.map(n => `globalThis.${n} = ${n};`).join('') + '\n})();\n';
const kb = await build({ stdin: { contents: "export * from './ease'; export * from './timeline'; export * from './phen'; export * from './svg'; export * from './palette'; export * from './pacing'; export * from './cam';", resolveDir: path.join(KIT, 'kit/src'), loader: 'ts' }, bundle: true, format: 'esm', write: false, logLevel: 'silent', loader: { '.json': 'json' }, banner: { js: banner } });
const K = await import('data:text/javascript;base64,' + Buffer.from(kb.outputFiles[0].text).toString('base64'));

// ---------- ease.ts
{
  // smoothIn: the clone's smooth(a, b, x), a clamped smoothstep between two times
  const clone = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const same = [-1, 2, 2.3, 3, 3.9, 4, 7].every(x => near(K.smoothIn(2, 4, x), clone(2, 4, x), 1e-12));
  ok(same && K.smoothIn(2, 4, 3) === .5 && K.smoothIn(2, 4, 1) === 0 && K.smoothIn(2, 4, 5) === 1 && K.smoothIn(0, 1, .01) < 3.1e-4 && K.smoothIn(0, 1, .99) > 1 - 3.1e-4,
    'smoothIn(a, b, x) is the clamped smoothstep of gl.mjs:159-162: .5 at mid, zero slope at both ends (1 % in is 3e-4, not 1e-2)');
  // burst: 0 before the event, exactly 1 at the end of its rise, 1/e one fall after that, decaying
  const cloneBurst = (age, rise, fall) => age > 0 ? clone(0, rise, age) * E(-Math.max(0, age - rise) / fall) : 0;
  const sameB = [-.5, 0, .02, .05, .1, .2, .4, 1.3].every(a => near(K.burst(a, .1, .3), cloneBurst(a, .1, .3), 1e-12));
  const mono = Array.from({ length: 40 }, (_, i) => K.burst(.1 + i * .05, .1, .3)).every((v, i, A) => i === 0 || v < A[i - 1]);
  ok(sameB && K.burst(-1, .1, .3) === 0 && K.burst(0, .1, .3) === 0 && near(K.burst(.1, .1, .3), 1, 1e-12) && K.burst(.01, .1, .3) < .03 && near(K.burst(.4, .1, .3), E(-1), 1e-12) && mono,
    'burst(age, rise, fall) is 0 before the event, eases in with zero slope (1 % of the rise is .03), reaches exactly 1 at the end of its rise and decays to 1/e one fall later (gl.mjs:164)');
  // keyed: the wind-turbine form, flat outside its keys, inOut between them unless another ease is passed
  const keys = [{ t: 0, v: 0 }, { t: 1, v: 1 }, { t: 3, v: -1 }];
  const monoK = Array.from({ length: 21 }, (_, i) => K.keyed(keys, i / 20)).every((v, i, A) => i === 0 || v >= A[i - 1]);
  ok(K.keyed(keys, .5) === .5 && K.keyed(keys, -1) === 0 && K.keyed(keys, 9) === -1 && K.keyed(keys, 2) === 0 && near(K.keyed(keys, .25, x => x), .25) && near(K.keyed(keys, .25), K.inOut(.25)) && monoK,
    'keyed(keys, t, e) interpolates between {t, v} keys with inOut (or the ease passed), .5 at mid, flat before the first and after the last key');
  // staggered: share i leaves i x gap after the first, in order; closing reverses; the budget (n - 1) x gap + dur <= R
  const S = K.staggered;
  const rev = [0, 1, 2, 3].every(i => [10.1, 10.4, 10.8].every(t => S(i, 4, t, 10, .13, .6, true) === S(3 - i, 4, t, 10, .13, .6)));
  ok(S(0, 3, 10.5, 10, .15, .5) === 1 && S(2, 3, 10.2, 10, .15, .5) === 0 && S(2, 3, 10.2, 10, .15, .5, true) > 0 && S(2, 3, 10.3, 10, .15, .5) === 0 && S(2, 3, 10.31, 10, .15, .5) > 0 && rev && S(3, 4, 10 + 3 * .13 + .6, 10, .13, .6) === 1 && 3 * .13 + .6 <= 1,
    'staggered(i, n, t, t0, gap, dur, closing) leaves in order (the third starts at t0 + 2 gap), closes in reverse, and n 4 / gap .13 / dur .6 is home by t0 + .99 <= R 1.0');
  // springTo: the step response of a spring; peak overshoot e^(-zeta pi / sqrt(1 - zeta^2))
  const peak = (k, c) => { let mx = 0; for (let x = 0; x < 3; x += 1e-4) mx = Math.max(mx, K.springTo(x, 0, 0, 1, k, c)); return mx; };
  const over = z => E(-z * Math.PI / Math.sqrt(1 - z * z));
  const z45 = .45, c45 = 2 * z45 * Math.sqrt(320), p45 = peak(320, c45), pRig = peak(320, 16), zRig = 16 / (2 * Math.sqrt(320));
  const crit = 2 * Math.sqrt(100), critMono = Array.from({ length: 300 }, (_, i) => K.springTo(i / 100, 0, 0, 1, 100, crit)).every((v, i, A) => v <= 1 + 1e-12 && (i === 0 || v >= A[i - 1]));
  const overMono = Array.from({ length: 300 }, (_, i) => K.springTo(i / 100, 0, 0, 1, 100, 40)).every((v, i, A) => v <= 1 + 1e-12 && (i === 0 || v >= A[i - 1]));
  ok(near(p45, 1 + over(z45), 1e-3) && near(pRig, 1 + over(zRig), 1e-3) && near(K.springTo(6, 0, 0, 1, 320, 16), 1, 1e-3) && K.springTo(-1, 0, 2, 1, 320, 16) === 2 && K.springTo(0, 0, 2, 1, 320, 16) === 2 && critMono && overMono && near(K.springTo(.3, 0, 0, 1, 100, crit), 1 - (1 + 3) * E(-3), 1e-12) && near(K.springTo(1, 0, 5, 3, 100, 40), 3 + 2 * K.springTo(1, 0, 1, 0, 100, 40), 1e-12),
    `springTo overshoots ${((p45 - 1) * 100).toFixed(1)} % at zeta .45 (the rig's RELEASE [320, 16], zeta ${zRig.toFixed(3)}: ${((pRig - 1) * 100).toFixed(1)} %), settles to 1e-3 by 6 s, holds \`from\` until t0, and never overshoots when critical (the (1 + wt) e^(-wt) settle) or over-damped`);
  // the integrator is unchanged on the shared grid (midpoint rule: exact for a constant and a linear rate)
  ok(near(K.integrator(() => 2, 3)(1.5), 3, 1e-9) && near(K.integrator(t => t, 3)(2), 2, 1e-9) && K.integrator(() => 2, 3)(0) === 0 && near(K.integrator(() => 2, 3)(1.2345), 2.469, 1e-9),
    'integrator(rate, until) still integrates on the 1/600 s grid with the midpoint rule (2 x 1.5 = 3, t over 0..2 = 2) and reads back by linear interpolation');
  // lagged: a first-order lag on the grid; starts at f(0), follows a unit step as 1 - e^(-t / tau)
  const L = K.lagged(t => t >= 1 ? 1 : 0, .5, 4), Lc = K.lagged(() => 3, .2, 2), La = K.lagged(t => t >= 1 && t < 2 ? 1 : 0, { up: .2, down: .8 }, 4);
  ok(L(.99) === 0 && L(0) === 0 && near(L(1.5), 1 - E(-1), 2e-3) && near(L(2), 1 - E(-2), 2e-3) && near(L(3.5), 1 - E(-5), 2e-3) && Lc(0) === 3 && Lc(1.3) === 3 && La(1.3) > .7 && La(2.3) > .6 && La(2.3) < La(2) && La(1.3) > K.lagged(t => t >= 1 && t < 2 ? 1 : 0, { up: .8, down: .2 }, 4)(1.3),
    'lagged(f, tau, until) starts at the input\'s own value (a constant stays constant, no jump), follows a unit step as 1 - e^(-t / tau) to 2e-3, and {up, down} rises on one time constant and falls on the other (live.tsx:98-102)');
  // damped: the critically damped settle on the grid; zero slope at the onset, 99 % at 6.64 tau, never over
  const Dd = K.damped(t => t >= 1 ? 1 : 0, .3, 4), Dc = K.damped(() => 3, .3, 2);
  let dmax = 0, dmono = true, prev = 0;
  for (let t = 0; t <= 4; t += .01) { const v = Dd(t); dmax = Math.max(dmax, v); if (v < prev - 1e-12) dmono = false; prev = v; }
  const tau = .3, lin = K.lagged(t => t >= 1 ? 1 : 0, tau, 4);
  ok(Dd(.99) === 0 && Dd(1.05) < .02 && near(Dd(1 + 6.64 * tau), .99, 5e-3) && near(Dd(1 + tau), 1 - 2 * E(-1), 2e-3) && dmax <= 1 + 1e-6 && dmono && Dc(0) === 3 && Dc(1.7) === 3 && Dd(1.05) < lin(1.05) / 5,
    `damped(f, seconds, until) leaves a step with zero slope (${(Dd(1.05) * 100).toFixed(1)} % after 50 ms where a lag of the same tau is ${(lin(1.05) * 100).toFixed(1)} %), is at 99 % after 6.64 tau, matches 1 - (1 + x) e^(-x) and never overshoots (gl.mjs:166-184)`);
}

// ---------- timeline.ts: the Clock's curves
{
  K.setPace('long');
  const c = new K.Clock({ acc: 'power', text: 'x', shot: () => null, view: () => null }, 'probe', { name: 'long', aspect: '16x9', chapters: [] }, 'x');
  c.settleEnd = 10; c.textAt = 12; c.readEnd = 16; c.b = 20;
  ok(c.live(9) === 0 && c.live(10) === 0 && near(c.live(10.2), .5) && c.live(10.4) === 1 && c.live(15) === 1 && c.live(10.04) < .03 && c.live(10.36) > .97 && near(c.live(10.5, .4, .3), .5) && near(c.live(10.25, .5), .5),
    'Clock.live(t, ramp, delay) rises from settleEnd over the ramp as a smoothstep: .5 at mid-ramp, zero slope at both ends (10 % in is 2.8 %, not 10 %), 1 after (a deliberate look change: every live phenomenon of the examples)');
  ok(c.liveRest(15) === 1 && near(c.liveRest(20.3), .35 + .65 * .5) && c.liveRest(21) === .35 && c.liveRest(20.06) > .98 && near(c.liveRest(20.3, .5), .5 + .5 * .5) && c.liveRest(9) === .35,
    'Clock.liveRest(t, rest, ramp) is live strength that relaxes to rest over .6 s after the beat ends, as a smoothstep (.675 at .3 s, zero slope leaving)');
  ok(c.litK(11.7) === 0 && near(c.litK(11.85), .5) && c.litK(12) === 1 && c.litK(14) === 1 && c.litK(16) === 1 && near(c.litK(16.15), .5) && c.litK(16.3) === 0 && near(c.litK(11.75, .5), .5) && near(c.litK(16.3, .3, .6), .5) && c.litK(11.73) < .03 && c.litK(11.97) > .97,
    'Clock.litK(t, inS, outS) cross-fades a lit part in over .3 s to be fully lit as the caption\'s words appear and out over .3 s after readEnd, zero slope at every end');
  const f = K.PACE.fade / 2;
  c.items = { lb: { def: { id: 'lb', text: 'X' }, at: 13, out: 16.4, carried: false }, kept: { def: { id: 'kept', text: 'Y' }, at: 13, out: 16.4, carried: true } };
  ok(near(c.op('lb', 13), .5) && near(c.op('lb', 13 - f / 2), .25) && near(c.op('lb', 13 + f / 2), .75) && c.op('lb', 13 + f) === 1 && c.op('lb', 13 - f) === 0 && near(c.op('lb', 16.4 - K.PACE.fade / 2), .5) && c.op('lb', 16.4) === 0 && c.op('kept', 13 - f) === 1 && c.op('none', 13) === 0,
    'Clock.op(id, t) is unchanged: a linear fade centred on the item\'s time (.25 / .5 / .75 at quarter steps), linear out at its end, 1 for a carried item (ruling C7: text fades stay linear)');
}

// ---------- phen.ts: pulse, pulseAt, glow
{
  K.setPalette('colour-light');
  const PG = K.page(), cam = K.cam(60, [0, 0, 0], 500, 400);
  // pulse: the HELD form, byte for byte; its mark registered at live strength (k <= .1) and not later
  const held = (p, k, colr) => k <= 0 || k >= 1 ? '' : `<circle cx="${K.f1(p[0])}" cy="${K.f1(p[1])}" r="${K.f1(4 + 12 * k)}" fill="none" stroke="${colr}" stroke-width="2.6"${K.opAttr(1 - k)}/>`;
  const sameP = [-.1, 0, .05, .1, .3, .5, .9, 1, 1.2].every(k => K.pulse([10.04, 20], k, '#abc') === held([10.04, 20], k, '#abc'));
  K.resetReg(); K.pulse([10, 20], .05, '#abc'); const m1 = K.REG.marks.filter(m => m.kind === 'pulse');
  K.resetReg(); K.pulse([10, 20], .5, '#abc'); const m2 = K.REG.marks.filter(m => m.kind === 'pulse');
  K.resetReg(); K.pulse([10, 20], .05, '#abc', '#123456'); const m3 = K.REG.marks.filter(m => m.kind === 'pulse');
  ok(sameP && K.pulse([10, 20], .5, '#abc') === '<circle cx="10" cy="20" r="10" fill="none" stroke="#abc" stroke-width="2.6" opacity="0.500"/>' && m1.length === 1 && m1[0].fg === '#abc' && m1[0].bg === PG.bg && m1[0].op === 1 && m2.length === 0 && m3.length === 1 && m3[0].bg === '#123456',
    'pulse(p, k, colr, on) draws the HELD examples\' ring byte for byte (identity-neutral) and registers a pulse mark at its live strength (k <= .1) on `on` or the page');
  // mark: a phenomenon at live strength (op >= .9) is registered at its designed look, not its transition opacity
  K.resetReg(); K.mark('probe', '#bd7d24', .93); K.mark('loop', '#bd7d24', .93, PG.surface, undefined, .85); K.mark('faint', '#bd7d24', .89); const mm = K.REG.marks;
  ok(mm.length === 2 && mm[0].kind === 'probe' && mm[0].op === 1 && mm[1].kind === 'loop' && near(mm[1].op, .85) && mm[1].bg === PG.surface && K.contrast(K.mixHex(PG.bg, '#bd7d24', .93), PG.bg) < 3 && K.contrast('#bd7d24', PG.bg) > 3,
    `mark(kind, fg, op, on, id, look) registers a mark at op >= .9 with its look (1, or .85 for a dashed loop) and nothing under .9: amber live ${K.contrast('#bd7d24', PG.bg).toFixed(2)}:1 on the page is judged at full strength, not blended to ${K.contrast(K.mixHex(PG.bg, '#bd7d24', .93), PG.bg).toFixed(2)}:1 on a ramp's last frame`);
  // pulseAt: from an age; zero-slope attack, exactly 1 at the end of its rise, the ring growing, then decaying out
  const opOf = s => { const m = s.match(/ opacity="([\d.]+)"/); return m ? +m[1] : (s ? 1 : 0); }, rOf = s => +s.match(/ r="([\d.]+)"/)[1];
  const a1 = K.pulseAt([10, 20], .01, '#abc'), a2 = K.pulseAt([10, 20], .1, '#abc'), a3 = K.pulseAt([10, 20], 1.5, '#abc'), a4 = K.pulseAt([10, 20], .5, '#abc', { rise: .2, fall: 1, r0: 6, r1: 30, w: 1 });
  K.resetReg(); K.pulseAt([10, 20], .1, '#abc', { on: '#123456' }); const m4 = K.REG.marks.filter(m => m.kind === 'pulse');
  K.resetReg(); K.pulseAt([10, 20], 1.5, '#abc'); const m5 = K.REG.marks.filter(m => m.kind === 'pulse');
  ok(K.pulseAt([10, 20], -1, '#abc') === '' && K.pulseAt([10, 20], 0, '#abc') === '' && K.pulseAt([10, 20], 3, '#abc') === '' && opOf(a1) < .03 && opOf(K.pulseAt([10, 20], .005, '#abc')) < .01 && opOf(a2) === 1 && near(rOf(a2), 7, .05) && rOf(a3) > rOf(a2) && near(opOf(a3), E(-4), 1e-3) && a4.includes('stroke-width="1.3"') && near(rOf(a4), 6 + 24 * (1 - E(-.5)), .05) && m4.length === 1 && m4[0].bg === '#123456' && m5.length === 0 && a2.includes('stroke-width="2.6"') && a2.includes('fill="none"'),
    'pulseAt(p, age, colr, o) is empty before the event, eases in with zero slope (1 % of the rise is .03), is at full strength exactly at the end of its rise with its mark registered, grows r0 -> r1 and dies with the fall (e^-4 at 1.5 s), honouring rise / fall / r0 / r1 / w');
  // glow: a saturated body with a pale core, one group opacity; on a face the body is the role colour that keeps 3:1
  const lv = K.live('power'), g1 = K.glow(cam, [0, 0, 0], 10, 'power'), g5 = K.glow(cam, [0, 0, 0], 10, 'power', .5), face = K.col('power', 'face'), gF = K.glow(cam, [0, 0, 0], 10, 'power', 1, face), bodyF = K.markOn('power', face);
  K.resetReg(); K.glow(cam, [0, 0, 0], 10, 'power'); const m6 = K.REG.marks.filter(m => m.kind === 'glow:power');
  K.resetReg(); K.glow(cam, [0, 0, 0], 10, 'power', 1, face); const m7 = K.REG.marks.filter(m => m.kind === 'glow:power');
  const p = K.scr(cam, [0, 0, 0]);
  ok(g1 === `<g>${K.circle(p, 10, lv)}${K.circle(p, 4.5, K.mixHex(lv, '#ffffff', .7))}</g>` && g5.startsWith('<g opacity="0.500">') && (g5.match(/<circle/g) || []).length === 2 && !g5.includes('opacity="0.500"/>') && K.glow(cam, [0, 0, 0], 10, 'power', 0) === '' && gF.includes(`fill="${bodyF}"`) && gF.includes(`fill="${K.mixHex(bodyF, '#ffffff', .7)}"`) && K.contrast(bodyF, face) >= 3 && m6.length === 1 && m6[0].fg === lv && m6[0].bg === PG.bg && m7.length === 1 && m7[0].fg === bodyF && m7[0].bg === face && K.luminance(K.mixHex(lv, '#ffffff', .7)) > K.luminance(lv),
    'glow(c, centre, r, role, op, on) is a saturated body in the role\'s live colour with a pale core (.45 r, mixed .7 toward white), faded by one group opacity, its mark on the page or on the face it sits on (where the body is markOn\'s 3:1 colour)');
}

log(`\ncheck-motion: ${fails.length ? fails.length + ' FAILED' : 'all passed'} in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
fails.forEach(f => log('  - ' + f));
process.exit(fails.length ? 1 : 0);
