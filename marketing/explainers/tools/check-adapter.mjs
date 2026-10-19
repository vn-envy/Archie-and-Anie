// node tools/check-adapter.mjs
// The Node-side selftest of the TypeScript adapter to the vendored Anatomy modules (kit/src/anatomy.ts) and of the
// compositions built on it (kit/src/parts.ts): the kit's source bundled with esbuild (the pattern of
// tools/voice-selftest.mjs) under a stub of isogen's P and of the canvas measure, imported from a data: URL, no
// browser. One line per check, ok or FAIL; exits 1 on any failure. tools/selftest.mjs runs it with the rest.
//   - the projection: ANAT.iso of a point in skill units at anatProj(cam) is scr(cam, q) to 1e-9 px
//   - the typings match the modules: crossingsOf gives numbers, bandsOf gives { bands, sidesOf }
//   - anatTubes paints chunks far to near by the depth of each mid; anatSolid draws `inner` under the outline
//   - the memo: two analytic bodies (or two tube radius functions) never share an entry, an explicit key does, the cap
//     is 512 and a hit moves to the back (LRU: a body in use outlives more new entries than were older than it, which a
//     FIFO would evict it for; an untouched entry of the same age goes)
//   - anatWobble finds the turns of a hand-typed smooth profile; anatSolidOf refuses one with 4+ smooth knots, and
//     passes a two-knot dome, an analytic profile and smooth: false
//   - anatBands: one part per band (no outline of its own, its seam inside), one outline over all, counted once
//   - anatFadeLine: two gradients, no CSS variable, every piece stroked, the ramped ends free
//   - the tags: iso-line / data-free / opacity on lines, iso-edge, iso-crease, iso-bevel, tb-ring, tb-edge
//   - dots by tone, screws uncounted, flat slabs, outline levels, the lit count
//   - every composition in parts.ts renders once for a Cam: non-empty, the expected parts count, no text registered;
//     a part on a mount (the post on its collar, the bushings on the carriage) is cut at the mount, never drawn through it
//   - the vendored files are byte-identical to the clone (when it is on this machine) and audit.mjs / line-ends.mjs load
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), CLONE = process.env.ANATOMY_CLONE || '/home/user/wheresryan22/anatomy';
const fails = [];
const ok = (cond, what) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}`); if (!cond) fails.push(what); return cond; };
const near = (a, b, tol) => Math.abs(a - b) <= tol;

// the bundle: anatomy.ts and parts.ts with the registry, the palette and the camera they draw with. iso.ts wants
// isogen's P on the page; text.ts a canvas to measure with: both stubbed (the measure at .6 em a glyph, like Plex Mono)
const entry = `export * from './kit/src/anatomy'; export * as PARTS from './kit/src/parts'; export { REG, resetReg, resetIds } from './kit/src/svg';
export { setPalette, ramp, levelStroke } from './kit/src/palette'; export { scr } from './kit/src/cam'; export { depth } from './kit/src/iso';`;
const banner = `globalThis.P = (u, v, w = 0) => [(u - v) * Math.cos(Math.PI / 6), (u + v) / 2 - w];
globalThis.document = { createElement: () => ({ getContext: () => ({ font: '', measureText(t) { const s = parseFloat((this.font.match(/([\\d.]+)px/) || [0, 10])[1]); return { width: [...t].length * .6 * s }; } }) }) };`;
const b = await build({ stdin: { contents: entry, resolveDir: KIT, loader: 'ts' }, bundle: true, format: 'esm', write: false, logLevel: 'silent', loader: { '.json': 'json' }, banner: { js: banner } });
const A = await import('data:text/javascript;base64,' + Buffer.from(b.outputFiles[0].text).toString('base64'));
const { ANAT, LATHE, TUBE, PARTS, REG } = A;
const cam = { k: 160, f: [.3, -.2, .9], sx: 600, sy: 500 }, P = A.anatProj(cam);
const count = s => (s.match(/<path /g) || []).length, has = (s, re) => (s.match(re) || []).length;

// ---- the projection
{
  let worst = 0;
  for (const q of [[1.2, -.4, 2.1], [0, 0, 0], [-3, 7, .5], [10, 10, 10]]) {
    const a = ANAT.iso(A.anatCm(q), P), s = A.scr(cam, q);
    worst = Math.max(worst, Math.abs(a[0] - s[0]), Math.abs(a[1] - s[1]));
  }
  ok(worst < 1e-9, `adapter: anatProj(cam) puts the vendored camera on isogen's projection (worst ${worst.toExponential(1)} px at k ${cam.k})`);
}
// ---- the typings
{
  const x = TUBE.crossingsOf([[0, 0, 0], [100, 0, 0]], [50, 0, 0], [1, 0, 0], 10);
  const F = A.anatFrame([0, 0, 1], [1, 0, 0]), B = A.anatBandsOf([[0, 60], [220, 60]], [95, 125], F, P);
  ok(Array.isArray(x) && x.length === 1 && typeof x[0] === 'number' && near(x[0], 50, 1e-9) && Array.isArray(B.bands) && B.bands.length === 3 && typeof B.sidesOf === 'function' && B.s0 === 0 && B.s1 === 220,
    `adapter: tube.d.mts crossingsOf gives arc lengths (${JSON.stringify(x)}), lathe.d.mts bandsOf gives { bands, sidesOf } (${B.bands.length} bands), never a SolidPaths list`);
}
// ---- chunk order, inner under the outline
{
  const route = LATHE.fillet(A.anatRoute([[-2, 0, 1.9], [-2, 0, 3.2], [2.4, -1, 3.2], [2.4, -1, 2.6]]), 45, 7, { P, tube: 14 });
  const pieces = A.anatTubePieces(route, 14, P, { gaps: [[120, 150]] }), svg = A.anatTubes(pieces, 'power');
  const at = pieces.map(p => ({ d: A.depth(p.mid), i: svg.indexOf(`d="${p.edges}"`) })).sort((a, b) => a.i - b.i);
  const sorted = at.every((e, i) => e.i >= 0 && (i === 0 || e.d >= at[i - 1].d - 1e-12));
  ok(pieces.length >= 4 && sorted, `adapter: anatTubes paints ${pieces.length} chunks far to near by the depth of their mids`);
  const F = A.anatFrame([-3.6, 0, .95], [1, 0, 0]), motor = A.anatSolidOf([[0, 95], [30, 95], [30, 72], [230, 72], [230, 55], [255, 50, 1], [280, 36, 1], [305, 16], [390, 13]], F, P);
  const s = A.anatSolid(motor, 'structure', 'normal', { inner: '<path id="seam"/>' });
  ok(s.indexOf('id="seam"') > 0 && s.indexOf('id="seam"') < s.lastIndexOf('<path class="iso-line iso-edge"') && s.indexOf('id="seam"') > s.lastIndexOf('iso-crease'), 'adapter: anatSolid draws `inner` after the creases and under the outline');
}
// ---- the memo
{
  const F = A.anatFrame([0, 0, 1], [1, 0, 0]);
  const bellA = s => 36 + 29 * (1 - Math.pow(s / 120, 1.6)), slopeA = s => -29 * 1.6 * Math.pow(s / 120, .6) / 120;
  const bellB = s => 36 + 20 * (1 - Math.pow(s / 120, 1.2)), slopeB = s => -20 * 1.2 * Math.pow(s / 120, .2) / 120;
  const BA = A.anatBandsOf([[0, 65], [120, 36]], [40, 80], F, P, { radius: bellA, slope: slopeA }), BB = A.anatBandsOf([[0, 65], [120, 36]], [40, 80], F, P, { radius: bellB, slope: slopeB });
  const route = A.anatRoute([[0, 0, 1], [3, 0, 1]]), TA = A.anatTubePieces(route, t => 14, P), TB = A.anatTubePieces(route, t => 14 + 6 * t, P);
  ok(BA !== BB && BA.bands[0].paths.fill !== BB.bands[0].paths.fill && TA !== TB && TA[0].body !== TB[0].body, 'adapter: the memo keys a radius function by its source: two analytic bells and two tapered tubes never share an entry');
  const k1 = A.anatDisc(0, 10, 5, F, P, { key: 'boss:1' }), k2 = A.anatDisc(0, 20, 5, F, P, { key: 'boss:1' }), k3 = A.anatDisc(0, 20, 5, F, P, { key: 'boss:2' });
  ok(k1 === k2 && k1 !== k3, 'adapter: an explicit `key` stands in for the arguments (the builder and the camera stay in the key)');
  const Y = A.anatDisc(0, 10, 9, F, P), X = A.anatDisc(0, 10, 7, F, P), n0 = A.anatMemoSize();   // Y just before X: X is entry n0, with n0 - 1 older
  for (let i = 0; i < 512 - n0; i++) A.anatDisc(0, 10 + i * .01, 1, F, P);
  ok(A.anatMemoSize() === 512, `adapter: the memo holds 512 entries (${A.anatMemoSize()})`);
  A.anatDisc(0, 10, 7, F, P);                                                     // a hit: X moves to the back
  for (let i = 0; i < n0 + 1; i++) A.anatDisc(0, 30 + i * .01, 1, F, P);         // more new entries than were older than X: a FIFO evicts X here, an LRU evicts Y and keeps X
  const xKept = A.anatDisc(0, 10, 7, F, P) === X, yGone = A.anatDisc(0, 10, 9, F, P) !== Y;
  ok(xKept && yGone && A.anatMemoSize() === 512, `adapter: a memo hit re-inserts its entry (LRU): the hit body is still cached after ${n0 + 1} newer entries (a FIFO would have evicted it) while the untouched body inserted just before it is gone`);
}
// ---- the wobble guard
{
  const F = A.anatFrame([0, 0, 1], [1, 0, 0]);
  const typed = [[0, 50], [10, 54, 1], [20, 50, 1], [30, 56, 1], [40, 50, 1], [50, 55, 1], [60, 50]], turns = A.anatWobble(typed);
  let threw = '';
  try { A.anatSolidOf(typed, F, P); } catch (e) { threw = e.message; }
  ok(turns.length >= 2 && /wobbles at s = /.test(threw), `adapter: anatWobble finds ${turns.length} turns in a hand-typed smooth profile and anatSolidOf refuses it (${threw.slice(0, 60)}...)`);
  let bandsThrew = '';
  try { A.anatBandsOf(typed, [30], F, P); } catch (e) { bandsThrew = e.message; }
  const dome = A.anatSolidOf([[230, 55], [255, 50, 1], [280, 36, 1], [305, 16]], F, P);
  const analytic = A.anatSolidOf(typed, F, P, { smooth: { radius: s => 52 + 3 * Math.sin(s / 10), slope: s => .3 * Math.cos(s / 10) } }), faceted = A.anatSolidOf(typed, F, P, { smooth: false });
  const bandsOk = A.anatBandsOf([[0, 50], [60, 50]], [30], F, P, { radius: s => 50, slope: () => 0 });
  ok(/anatBandsOf/.test(bandsThrew) && dome.fill.length > 50 && analytic.fill.length > 50 && faceted.fill.length > 50 && bandsOk.bands.length === 2, 'adapter: anatBandsOf refuses the same; a two-knot dome, an analytic profile, smooth: false and analytic bands pass');
}
// ---- anatBands
{
  A.resetReg();
  const F = A.anatFrame([0, 0, 1], [1, 0, 0]), B = A.anatBandsOf([[0, 60], [220, 60]], [95, 125], F, P), parts = A.anatBands(B, F, 'structure');
  const bands = parts.slice(0, -1), last = parts[parts.length - 1];
  const sides = B.sidesOf(B.s0, B.s1, { ends: false }).d;
  ok(parts.length === 4 && bands.every(p => !/iso-edge/.test(p.svg) && /stroke-opacity="0.25"/.test(p.svg) || !/iso-edge/.test(p.svg)) && bands.filter(p => /stroke-opacity="0.25"/.test(p.svg)).length === 2 && /iso-line iso-edge/.test(last.svg) && has(sides, /M/g) === 2 && REG.parts === 1 && A.depth(last.q) > Math.max(...bands.map(p => A.depth(p.q))),
    `adapter: anatBands gives ${bands.length} bands (no outline of their own, the two inner seams as faint inner lines) + one outline (sidesOf: two side curves and the first rim) a hair nearer than the nearest band, the body counted once (REG.parts ${REG.parts})`);
}
// ---- anatFadeLine
{
  const s = A.anatFadeLine([[100, 100], [300, 100]], 'structure', 'lo', { fade: [20, 30] });
  ok(has(s, /<linearGradient /g) === 2 && !/var\(/.test(s) && has(s, /<path class="iso-line"/g) === 3 && has(s, /stroke-width="1\.43"/g) === 3 && has(s, /stroke-opacity="0\.45"/g) === 3 && /data-free="start"/.test(s) && /data-free="end"/.test(s) && has(s, /stroke:url\(#iso-fade-/g) === 2,
    'adapter: anatFadeLine wraps the vendored fadeLineSvg: two gradients, no CSS variable, three stroked iso-line pieces, the ramped ends free');
}
// ---- the tags
{
  const line = A.anatLine('M0 0L10 10', 'structure', 'lo', { free: 'end', op: .5 }), both = A.anatLine('M0 0L10 10', 'structure', 'hi', { free: true });
  ok(/^<path class="iso-line" data-free="end" d="M0 0L10 10" fill="none" stroke="#[0-9a-f]{6}" stroke-width="1\.43" stroke-opacity="0\.45" stroke-linecap="round" stroke-linejoin="round" opacity="0\.500"\/>$/.test(line) && /data-free=""/.test(both) && /stroke-opacity="1\.00"/.test(both),
    'adapter: anatLine writes class iso-line, data-free for a free end ("" for both), the tone in stroke-opacity and o.op in opacity');
  const F = A.anatFrame([0, 0, 1], [1, 0, 0]), motor = A.anatSolid(A.anatSolidOf([[0, 95], [30, 95], [30, 72], [230, 72]], F, P), 'structure'), bev = A.anatSolid(A.anatDisc(0, 20, 30, F, P, { bevel: 3 }), 'structure');
  const route = LATHE.fillet(A.anatRoute([[0, 0, 1], [1, 0, 1], [1, 1, 1]]), 20, 7, { P, tube: 8 }), tube = A.anatTubes(A.anatTubePieces(route, 8, P, { rings: { pitch: 6 } }), 'power');
  ok(/class="iso-line iso-edge"/.test(motor) && /class="iso-line iso-crease"/.test(motor) && /class="iso-line iso-bevel"/.test(bev) && /class="tb-ring"/.test(tube) && /class="iso-line tb-edge"/.test(tube) && !/data-tone/.test(motor + tube),
    'adapter: anatSolid tags its outline iso-edge, creases iso-crease, bevels iso-bevel; anatTube its rings tb-ring and edges tb-edge (the line-end check skips all five)');
  const faded = A.anatFaded([{ d: 'M0 0L5 5', alpha: .2 }, ['M0 0L6 6', 1]], 'structure', 'lo');
  ok(/opacity="0\.200"/.test(faded) && has(faded, /stroke-opacity="0\.45"/g) === 2 && !/opacity="1/.test(faded), 'adapter: anatFaded puts the fade in opacity (a rib under .3 is exempt from the line-end check, as in the skill) and keeps the tone in stroke-opacity');
}
// ---- dots, screws, slabs, levels, the lit count
{
  A.resetReg();
  const hi = A.anatDots([[10, 10]], 'structure'), faint = A.anatDots([[10, 10]], 'structure', { tone: 'faint' }), mid = A.anatDots([[10, 10, .5]], 'structure', { tone: 'mid' });
  const screws = A.anatScrews([[0, 0, 1], [1, 0, 1]], cam, 'structure', { ring: .03 });
  const t = A.ramp('structure'), fop = s => Number((s.match(/fill-opacity="([\d.]+)"/) || [0, 1])[1]);
  ok(near(fop(hi), .85, .006) && near(fop(faint), .12, .006) && near(fop(mid), .225, .006) && has(screws, /<circle /g) === 2 && near(fop(screws), .425, .006) && has(screws, /class="iso-line"/g) === 2 && new RegExp(`fill="${t.stroke}"`).test(screws) && !new RegExp(`fill="${t.detail}"`).test(screws) && REG.parts === 0,
    'adapter: dots take the tone opacities .85 / .45 / .22 / .12 (default hi), screws are hi dots at half strength in the stroke (never detail) with a ring each, none counted as parts');
  const thin = A.anatSlab(0, 0, 1, .4, .3, .005, cam, 'structure'), thick = A.anatSlab(0, 0, 1, .4, .3, .05, cam, 'structure', 'normal', { bevel: .005, r: .02 }), forced = A.anatSlab(0, 0, 1, .4, .3, .05, cam, 'structure', 'normal', { flat: true });
  ok(count(thin) === 2 && !/iso-crease/.test(thin) && count(thick) > 4 && /iso-crease/.test(thick) && /iso-bevel/.test(thick) && count(forced) === 2 && REG.parts === 3,
    `adapter: anatSlab draws a slab under 1 cm flat (one fill and the outline), a thick one with ${count(thick) - 2} shade sheets / top / crease / bevel paths, flat: true forces it; each counts one part`);
  const F = A.anatFrame([0, 0, 1], [1, 0, 0]), disc = A.anatDisc(0, 20, 30, F, P);
  const hiS = A.anatSolid(disc, 'structure'), loS = A.anatSolid(disc, 'structure', 'normal', { level: 'lo' }), cyl = A.anatCyl([0, 0, 1], [0, 0, 1.5], .1, cam, 'structure', 'lit');
  const edge = s => (s.match(/iso-edge" d="[^"]*" fill="none" stroke="(#[0-9a-f]{6})"/) || [])[1];
  ok(edge(hiS) === t.stroke && edge(loS) === A.levelStroke(t, 'lo') && edge(loS) !== t.stroke && cyl.length > 200 && REG.parts === 6 && REG.lit === 1,
    `adapter: level 'lo' mixes a solid's outline toward its face (${edge(loS)} for ${t.stroke}); anatCyl draws a lit cylinder from two metre points and counts it lit (REG.lit ${REG.lit})`);
}
// ---- the compositions
{
  const want = { labelPlate: 1, dial: 1, rails: 4, carriage: 5, post: 3, clampBlock: 1, thumbScrew: 2, drawerFront: 4, groove: 0, recess: 1, faceText: 0 };
  const run = {
    labelPlate: () => PARTS.labelPlate(0, 0, 1, .6, .3, cam, 'structure'),
    dial: () => PARTS.dial([0, 0, 1], [0, 0, 1], .6, .03, cam, 'structure', 'normal', { value: .6, id: 'score', turning: true }),
    rails: () => PARTS.rails(0, 2, 0, .8, 1, cam, 'ground'),
    carriage: () => PARTS.carriage(.5, .1, 1.08, .6, .6, .08, cam, 'structure'),
    post: () => PARTS.post(1, 1, 1, .9, .05, cam, 'structure'),
    clampBlock: () => PARTS.clampBlock(.9, .9, 1.4, .2, .2, .12, cam, 'structure'),
    thumbScrew: () => PARTS.thumbScrew([1.1, 1, 1.46], [1, 0, 0], .03, cam, 'structure'),
    drawerFront: () => PARTS.drawerFront(2, 0, 1, .5, .25, [1, 0, 0], cam, 'structure'),
    groove: () => PARTS.groove({ u: 0, v: 0, du: .6, dv: .3, r: .02 }, 1.012, .03, cam, 'structure'),
    recess: () => PARTS.recess(cam, [2.02, 0, 1], [0, 1, 0], [0, 0, 1], [[.05, .05], [.45, .05], [.45, .2], [.05, .2]], .03, 'structure'),
    faceText: () => PARTS.faceText(cam, [2.02, .1, 1.08], [0, 1, 0], [0, 0, 1], .3, .08, '8.88', '#123456', { fit: ['88.8', '8.88'], align: 'middle' }),
  };
  const got = {};
  for (const name of Object.keys(want)) { A.resetReg(); A.resetIds(); const s = run[name](); got[name] = { n: REG.parts, len: s.length, s }; }
  const bad = Object.keys(want).filter(n => got[n].n !== want[n] || got[n].len === 0);
  ok(!bad.length, `parts: every composition renders once for a Cam with its parts count (${Object.keys(want).map(n => `${n} ${got[n].n}`).join(', ')})${bad.length ? ': wrong ' + bad.join(', ') : ''}`);
  A.resetReg(); A.resetIds(); const d = run.dial();
  ok(REG.marks.length === 1 && REG.marks[0].id === 'dial:score' && REG.moving.length === 1 && /stroke-width="2\.9"/.test(d) && has(d, /class="iso-line"/g) === 3 && has(d, /stroke-opacity="0\.45"/g) === 2 && has(d, /stroke-opacity="0\.70"/g) === 1 && REG.texts.length === 0,
    `parts: the dial registers its needle as a mark on the face and a moving region while it turns (${REG.marks.length} mark, ${REG.moving.length} region; the minor ticks, the major ticks and the bezel ring as three lines)`);
  A.resetReg(); const away = PARTS.dial([0, 0, 1], [-1, -1, 0], .2, .03, cam, 'structure');
  ok(REG.marks.length === 0 && has(away, /class="iso-line"/g) === 0 && /iso-edge/.test(away) && REG.parts === 1, 'parts: a dial turned from the camera draws its puck only (no ticks, no needle, no mark)');
  A.resetReg(); A.resetIds(); const ft = run.faceText(), m = PARTS.planeMatrix(cam, [1, 2, 3], [1, 0, 0], [0, 0, 1]);
  const p0 = A.scr(cam, [1, 2, 3]), px = A.scr(cam, [2, 2, 3]), py = A.scr(cam, [1, 2, 4]), mv = m.match(/matrix\(([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+)\)/).slice(1).map(Number);
  ok(/^<g transform="matrix\(/.test(ft) && /<clipPath id="ft/.test(ft) && /<text /.test(ft) && REG.texts.length === 0 && near(mv[0], px[0] - p0[0], 1e-3) && near(mv[1], px[1] - p0[1], 1e-3) && near(mv[2], py[0] - p0[0], 1e-3) && near(mv[3], py[1] - p0[1], 1e-3) && near(mv[4], p0[0], .01) && near(mv[5], p0[1], .01),
    'parts: faceText sets the text in the window\'s plane through planeMatrix (three projected points), clipped to the window, never registered');
  const r = got.recess.s;
  ok(/<clipPath id="rc/.test(r) && has(r, /<path d="[^"]*" fill="#[0-9a-f]{6}"\/>/g) >= 3 && has(r, /class="iso-line"/g) === 2, `parts: the recess clips its walls and back plate to the opening (${has(r, /<path d="[^"]*" fill="#[0-9a-f]{6}"\/>/g)} filled quads) and outlines it lo on the face, faint at the back`);
  const tiny = { ...cam, k: 20 };
  A.resetReg(); const far = PARTS.dial([0, 0, 1], [0, 0, 1], .1, .03, tiny, 'structure');
  ok(has(far, /stroke-opacity="0\.45"/g) === 1 && has(far, /stroke-opacity="0\.70"/g) === 1, 'parts: a dial whose minor ticks would sit under 3 px apart drops them and keeps the majors');
  // a part on a mount is cut at the mount: its fill never reaches below the mount's top face (the lowest point of a
  // body standing on a face is on that face), else it paints over the mount's near wall (the ruling's painter's-order
  // rule: split, never bias)
  const face = A.ramp('structure').face, maxY = d => Math.max(...[...d.matchAll(/[ML]-?[\d.]+ (-?[\d.]+)/g)].map(m => Number(m[1])));
  const solids = s => [...s.matchAll(/<g[^>]*>(.*?)<\/g>/g)].map(m => m[1]).filter(g => /^<path d="/.test(g))
    .map(g => ({ fill: maxY(g.match(/^<path d="([^"]*)"/)[1]), top: maxY((g.match(new RegExp(`<path d="([^"]*)" fill="${face}"`)) || [, 'M0 0'])[1]) }));
  const postS = solids(got.post.s), carS = solids(got.carriage.s), under = (a, b) => a <= b + .05;
  ok(postS.length === 3 && under(postS[1].fill, postS[0].top) && carS.length === 5 && carS.slice(1).every(b => under(b.fill, carS[0].top)),
    `parts: a post rises from its collar's top (its fill ends at y ${postS[1]?.fill} with the collar's top at ${postS[0]?.top}) and a carriage's bushings stand on the slab's top (fills to y ${carS.slice(1).map(b => b.fill).join(', ')} with the top at ${carS[0]?.top}): cut at the mount, never drawn through it`);
}
// ---- the vendored files and the two new copies
{
  const files = ['iso-kit.mjs', 'lathe.mjs', 'tube.mjs', 'line-ends.mjs', 'audit.mjs'], src = { 'line-ends.mjs': 'scripts/line-ends.mjs' };
  if (fs.existsSync(CLONE)) {
    const diff = files.filter(f => !fs.readFileSync(path.join(KIT, 'kit/vendor/anatomy', f)).equals(fs.readFileSync(path.join(CLONE, src[f] || 'kit/' + f))));
    ok(!diff.length, `vendor: the five vendored files are byte-identical to the clone at ${CLONE}${diff.length ? ': ' + diff.join(', ') + ' differ' : ''}`);
  } else console.log(`skip vendor: no clone at ${CLONE} (set ANATOMY_CLONE) to cmp the five vendored files against`);
  const AUD = await import(path.join(KIT, 'kit/vendor/anatomy/audit.mjs')), LE = await import(path.join(KIT, 'kit/vendor/anatomy/line-ends.mjs'));
  ok(typeof AUD.wobble === 'function' && typeof AUD.folds === 'function' && typeof LE.LINE_ENDS === 'string' && /iso-line/.test(LE.LINE_ENDS), 'vendor: audit.mjs loads in Node on the three vendored modules alone; line-ends.mjs exports its function source');
  const notice = fs.readFileSync(path.join(KIT, 'kit/vendor/anatomy/NOTICE.md'), 'utf8');
  ok(files.every(f => notice.includes('`' + f + '`')) && /anatWobble/.test(notice) && /modified/.test(notice) && /planeMatrix/.test(notice) && /adapted/.test(notice) && fs.existsSync(path.join(KIT, 'kit/vendor/anatomy/LICENSE')), 'vendor: NOTICE.md lists every vendored file, the modified copy and the adapted ideas; LICENSE sits beside them');
}

console.log(`\ncheck-adapter: ${fails.length ? fails.length + ' FAILED' : 'all passed'}`);
fails.forEach(f => console.log('  - ' + f));
process.exit(fails.length ? 1 : 0);
