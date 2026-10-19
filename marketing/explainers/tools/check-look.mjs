// node tools/check-look.mjs
// The look lane's checks (the K batch from the Anatomy skill, 19 Oct 2026): the kit's own modules bundled from their
// TypeScript source with esbuild (the way voice-selftest.mjs does), isogen.js loaded as the page loads it, no browser:
//   - palette.ts: the body tones keep one order in both modes (the top lightest, K1), the four side tones (K2), the
//     outline levels (K5), the cavity state (K7), the lit sides (K8), the halo page tokens (K9), rampMix (K19);
//   - iso.ts: tone4's buckets (K2), cylAxis's side tone (K3), nFor's 4 px chords (K16), the AABB stamps, boxRun,
//     centreOf and depthKey (K18), ghost and glass in `body` (K1);
//   - svg.ts: the iso-line tagging, names and path({line}) (K14), levels (K5), creases (K6), the halo (K9), the
//     numeric state, REG.lit and the geometry registry (K19), and that nothing new reaches a plain render;
//   - runtime.ts: truth() (K19).
// Prints one line per check (ok / FAIL) and exits 1 on any failure; selftest.mjs runs it.
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { KIT, REPO, log } from './lib.mjs';

const t0 = Date.now(), fails = [];
const ok = (cond, what) => { if (!cond) fails.push(what); log(`${cond ? 'ok  ' : 'FAIL'} look: ${what}`); return cond; };
const near = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;

// the kit's modules, bundled from source; isogen.js (the house generator, unmodified) goes in front as the page has it,
// its functions handed to globalThis the way a <script> would
const isogen = fs.readFileSync(path.join(REPO, 'assets/isometry/source/isogen.js'), 'utf8');
const names = [...isogen.matchAll(/^function ([A-Za-z0-9_]+)\(/gm)].map(m => m[1]);
const banner = '(function () {\n' + isogen + '\n' + names.map(n => `globalThis.${n} = ${n};`).join('') + '\n})();\n';
const kb = await build({ stdin: { contents: "export * from './palette'; export * from './iso'; export * from './svg'; export * from './cam'; export * from './frame'; export * from './runtime';", resolveDir: path.join(KIT, 'kit/src'), loader: 'ts' }, bundle: true, format: 'esm', write: false, logLevel: 'silent', loader: { '.json': 'json' }, banner: { js: banner } });
const K = await import('data:text/javascript;base64,' + Buffer.from(kb.outputFiles[0].text).toString('base64'));
const PAL = JSON.parse(fs.readFileSync(path.join(KIT, 'palettes.json'), 'utf8'));
const L = h => K.luminance(h);
const ROLES = ['structure', 'ground', 'water', 'air', 'power', 'signal'];

// ---------- palette.ts
{
  // K1: in every palette the top (face) is the lightest body tone and shade the darkest; the light ramps read as
  // written, the dark ramps swapped; body stays the raw shade (the tone farthest from the page) in both modes
  let order = true, raw = true, body = true;
  for (const name of K.PALETTE_NAMES) {
    K.setPalette(name);
    const dark = PAL.palettes[name].mode === 'dark';
    for (const role of ROLES) {
      const r = K.ramp(role), base = PAL.ramps[PAL.palettes[name].mode][PAL.palettes[name].roles[role]];
      if (!(L(r.face) > L(r.mid) && L(r.mid) > L(r.shade))) order = false;
      if (r.face !== (dark ? base.shade : base.face) || r.shade !== (dark ? base.face : base.shade) || r.mid !== base.mid) raw = false;
      if (r.body !== base.shade || r.rest !== base.shade || r.plate !== base.face || r.card !== base.card) body = false;
    }
  }
  ok(order && raw && body, 'K1 the top of a part is its lightest body tone in every palette (face > mid > shade by luminance; the dark ramps swap face and shade, body/rest/plate/card read the ramp as written)');
  K.setPalette('colour-light');
  const b = K.ramp('structure'), base = PAL.ramps.light.blue;
  ok(b.face === base.face && b.mid === base.mid && b.shade === base.shade && b.stroke === base.stroke && b.detail === base.detail, 'K1 colour-light normal tones are the raw ramp (identity in light)');
  K.setPalette('colour-dark');
  const d = K.ramp('structure');
  ok(d.face === '#4c688c' && d.mid === '#3e5271' && d.shade === '#313f55' && d.body === '#4c688c', `K1 colour-dark blue: top ${d.face}, left ${d.mid}, right ${d.shade}; body ${d.body} (the raw shade)`);
  // K1 (fix round): a raw-SVG guide that reads col(role, 'shade') (the examples' air-stream base lines and resting
  // comets, buried-cable route, rotor-disc ring, winding wires, structure arrows, signal-cone edges; phen.ts's wind and
  // cone) gets the darkest body tone after the swap and fades on a dark page; col(role, 'body') is the raw shade in
  // both modes, so moving such a reader to `body` restores its pre-K1 colour exactly. Measured and asserted here so
  // the change is on the record: colour-dark structure/air 3.06:1 -> 1.64:1, mono-dark 1.62:1 -> 1.07:1
  const guides = [];
  let guide = true;
  for (const name of K.PALETTE_NAMES) {
    K.setPalette(name); const dark = PAL.palettes[name].mode === 'dark', bg = K.page().bg;
    for (const role of ROLES) {
      const base = PAL.ramps[PAL.palettes[name].mode][PAL.palettes[name].roles[role]], cs = K.contrast(K.col(role, 'shade'), bg), cb = K.contrast(K.col(role, 'body'), bg);
      if (K.col(role, 'body') !== base.shade || (dark ? !(cb > cs) : cb !== cs)) guide = false;
      if (name === 'colour-dark' || (name === 'mono-dark' && role === 'structure')) guides.push(`${name} ${role} shade ${cs.toFixed(2)} body ${cb.toFixed(2)}`);
    }
  }
  K.setPalette('colour-dark');
  ok(guide && K.contrast(K.col('structure', 'body'), K.page().bg) >= 3 && K.contrast(K.col('structure', 'shade'), K.page().bg) < 2,
    `K1 a raw-SVG reader of col(role, 'shade') on a dark page: body is the raw shade and reads stronger than shade in every dark palette, equal in light (${guides.join('; ')})`);
  // K1 (fix round): the kit's own raw-SVG helpers in this lane's files never read the shade token for a guide
  const readers = fs.readdirSync(path.join(KIT, 'kit/src')).filter(f => /\.ts$/.test(f) && /col\([^)]*'shade'\)/.test(fs.readFileSync(path.join(KIT, 'kit/src', f), 'utf8')));
  ok(!readers.some(f => ['svg.ts', 'runtime.ts', 'iso.ts', 'palette.ts'].includes(f)), `K1 no raw-SVG reader of col(role, 'shade') in svg.ts, runtime.ts, iso.ts or palette.ts (readers today: ${readers.join(', ') || 'none'})`);
  // K2: shade1 and shade2 between shade and mid, the mix anatTones builds
  let four = true;
  for (const name of K.PALETTE_NAMES) { K.setPalette(name); for (const role of ROLES) for (const st of ['normal', 'lit', 'cavity']) { const r = K.ramp(role, st); if (r.shade1 !== K.mixHex(r.shade, r.mid, .35) || r.shade2 !== K.mixHex(r.shade, r.mid, .7) || !(L(r.shade) <= L(r.shade1) && L(r.shade1) <= L(r.shade2) && L(r.shade2) <= L(r.mid))) four = false; } }
  ok(four, 'K2 shade1 = mix(shade, mid, .35) and shade2 = mix(shade, mid, .7) in every ramp, ordered shade <= shade1 <= shade2 <= mid');
  // K5: the levels and levelStroke
  K.setPalette('colour-light');
  const lb = K.ramp('structure'), lo = K.levelStroke(lb, 'lo'), mid = K.levelStroke(lb, 'mid');
  K.setPalette('mono-light'); const ml = K.ramp('structure'), mlo = K.levelStroke(ml, 'lo');
  ok(K.LEVELS.hi === 0 && K.LEVELS.mid === .25 && K.LEVELS.lo === .45 && K.levelStroke(lb, 'hi') === lb.stroke && K.levelStroke(lb) === lb.stroke && lo === K.mixHex(lb.stroke, lb.face, .45) && mid === K.mixHex(lb.stroke, lb.face, .25) && K.contrast(lo, lb.face) > 2 && K.contrast(mlo, ml.face) > 3.5,
    `K5 outline levels hi 0 / mid .25 / lo .45 toward the face (light blue lo ${K.contrast(lo, lb.face).toFixed(2)}:1 on its face, mono-light lo ${K.contrast(mlo, ml.face).toFixed(2)}:1)`);
  // K7: cavity keeps the three tones and their order, nearer the page: toward the ink by .1 in light, the bg by .2 in dark
  let cav = true, det = [];
  for (const name of K.PALETTE_NAMES) {
    K.setPalette(name); const dark = PAL.palettes[name].mode === 'dark', PG = K.page();
    for (const role of ROLES) {
      const n = K.ramp(role), c = K.ramp(role, 'cavity'), to = dark ? PG.bg : PG.ink, k = dark ? .2 : .1;
      if (c.face !== K.mixHex(n.face, to, k) || c.mid !== K.mixHex(n.mid, to, k) || c.shade !== K.mixHex(n.shade, to, k) || c.stroke !== n.stroke || c.detail !== n.detail || c.active !== n.active || c.accent !== n.accent) cav = false;
      if (!(L(c.face) > L(c.mid) && L(c.mid) > L(c.shade))) cav = false;
      if (K.col(role, 'face', 'cavity') !== c.face) cav = false;
      if (name === 'colour-light') det.push(`${role} ${K.contrast(c.detail, c.face).toFixed(2)}`);
    }
  }
  K.setPalette('colour-light');
  const amberOn = K.markOn('power', K.col('power', 'face', 'cavity'));
  ok(cav && K.contrast(K.col('ground', 'detail'), K.col('ground', 'face', 'cavity')) >= 3 && K.contrast(amberOn, K.col('power', 'face', 'cavity')) >= 3,
    `K7 cavity: the three body tones mixed toward the ink by .1 in light and the page bg by .2 in dark, stroke/detail/active/accent kept; detail on the cavity face in colour-light: ${det.join(', ')} (amber falls back through markOn to ${amberOn})`);
  // K8: lit sides lean .3 toward active
  let lit = true;
  for (const name of K.PALETTE_NAMES) { K.setPalette(name); for (const role of ROLES) { const n = K.ramp(role), l = K.ramp(role, 'lit'); if (l.face !== n.active || l.mid !== K.mixHex(n.mid, n.active, .3) || l.shade !== K.mixHex(n.shade, n.active, .3) || l.stroke !== n.stroke) lit = false; } }
  ok(lit, 'K8 lit: the top is active, mid and shade mixed .3 toward active, the stroke unchanged, in every palette');
  // K9: the halo page tokens
  const pages = Object.entries(PAL.pages);
  ok(pages.every(([, p]) => /^#[0-9a-f]{6}$/.test(p.halo) && typeof p.haloOp === 'number' && p.haloOp > 0 && p.haloOp <= 1) && pages.filter(([n]) => /dark/.test(n)).every(([, p]) => p.haloOp >= .8) && pages.filter(([n]) => !/dark/.test(n)).every(([, p]) => p.haloOp <= .4),
    `K9 every page has halo / haloOp (${pages.map(([n, p]) => `${n} ${p.halo} ${p.haloOp}`).join(', ')})`);
  // K19: rampMix
  K.setPalette('colour-light');
  const n = K.ramp('structure'), l = K.ramp('structure', 'lit'), h = K.rampMix('structure', .5);
  const differ = Object.keys(n).filter(k => n[k] !== l[k]).sort().join(' ');
  ok(K.rampMix('structure', 0) === n && K.rampMix('structure', 1) === l && K.rampMix('structure', .5) === K.rampMix('structure', .49) && h.face === K.mixHex(n.face, l.face, .5) && h.mid === K.mixHex(n.mid, l.mid, .5) && h.shade === K.mixHex(n.shade, l.shade, .5) && h.detail === K.mixHex(n.detail, l.detail, .5) && h.stroke === n.stroke && differ === 'detail face mid shade shade1 shade2',
    `K19 rampMix: 0 and 1 are the normal and lit ramps, k quantised to 1/32, every differing token mixed (${differ})`);
}

// ---------- iso.ts
{
  const u = K.unit;
  ok(K.tone4([1, 0, 0]) === 'shade' && K.tone4([0, 1, 0]) === 'mid' && K.tone4([0, 0, 1]) === 'face' && K.tone4(u([-1, 1, 0])) === 'mid' && K.tone4(u([1, -1, 0])) === 'shade' && K.tone4([1, 0, 0], { right: 'x' }) === 'x' && K.tone4([0, 1, 0], { left: 'y' }) === 'y',
    'K2 tone4: +u shade, +v mid, +w face, the light 90 degrees left of the viewer; top/left/right overrides kept');
  const walls = n => Array.from({ length: n }, (_, i) => { const a = 2 * Math.PI * i / n, v = [Math.cos(a), Math.sin(a), 0]; return K.dot3(v, K.VIEW) > 1e-4 ? K.tone4(v) : null; }).filter(Boolean);
  const oct = new Set(walls(8)), hex16 = new Set(walls(16));
  ok(oct.size === 3 && oct.has('shade') && oct.has('shade2') && oct.has('mid') && hex16.size === 4, `K2 an octagon's visible walls take three tones (${[...oct].join(', ')}), a 16-gon all four`);
  const ex = K.extrude([[0, 0], [1, 0], [1, 1], [0, 1]], [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  ok(ex.length === 3 && ex.map(s => s.fill).sort().join(' ') === 'face mid shade' && K.boxQ([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]).map(s => s.fill).sort().join(' ') === 'face mid shade',
    'K2 extrude and boxQ of a unit cube: face, mid, shade (the same look as an isogen box)');
  const cu = K.cylAxis([0, 0, 0], [1, 0, 0], .1), cv = K.cylAxis([0, 0, 0], [0, 1, 0], .1), cw = K.cylAxis([0, 0, 0], [0, 0, 1], .1), ct = K.cylAxis([0, 0, 0], [1, 0, 0], .1, { left: 'x' }), cs = K.cylAxis([0, 0, 0], [1, 0, 0], .1, {}, { side: 'shade' });
  ok(cu[0].fill === 'mid' && cu[1].fill === 'shade' && cv[0].fill === 'mid' && cv[1].fill === 'mid' && cw[0].fill === 'mid' && cw[1].fill === 'face' && ct[0].fill === 'x' && cs[0].fill === 'shade',
    'K3 cylAxis: a horizontal axis sides in mid (a +u cap in shade, a +v cap in mid), a vertical one in mid with its cap in face; `left` and o.side still win');
  // K3 (fix round): the side is mid for EVERY axis, not only beyond 26 degrees of vertical: an axis tilted 1-25 degrees
  // toward -u or +v used to quantise its view-facing normal to shade, so wind-turbine's blade roots (cylAxis along
  // (sin th, 0, cos th)) toggled mid / shade / mid twice a revolution
  const D2R = Math.PI / 180, side = (az, tilt, t) => K.cylAxis([0, 0, 0], [Math.sin(tilt * D2R) * Math.cos(az * D2R), Math.sin(tilt * D2R) * Math.sin(az * D2R), Math.cos(tilt * D2R)], .1, t)[0].fill;
  let sweep = true; for (let az = 0; az < 360; az += 15) for (let tilt = 1; tilt < 90; tilt += 1) if (side(az, tilt) !== 'mid') sweep = false;
  const root = th => K.cylAxis([0, 0, 0], [Math.sin(th * D2R), 0, Math.cos(th * D2R)], .1)[0].fill;
  ok(sweep && root(-10) === 'mid' && root(170) === 'mid' && root(0) === 'mid' && side(180, 10, { left: 'x' }) === 'x' && K.cylAxis([0, 0, 0], [0, 0, -1], .1)[0].fill === 'mid',
    'K3 cylAxis: every tilt (1..89 degrees at 24 azimuths) sides in mid; a 10-degree tilt toward -u (a blade root at th = -10) is mid, not shade; a downward axis too; `left` still wins');
  ok(K.nFor(1) === 36 && K.nFor(100) === Math.ceil(2 * Math.PI * 100 / 4) && K.nFor(1e4) === 480, `K16 nFor: 4 px chords, 36 to 480 points (r 100 px: ${K.nFor(100)})`);
  // K18 stamps, boxRun, centreOf, depthKey
  const bx = K.box(1, 2, 3, 4, 5, 6), cy = K.cylAxis([0, 0, 0], [2, 0, 0], .5), st = K.stage(-5, -5, 5, 5, 1), ex2 = K.extrude([[0, 0], [1, 0], [1, 1]], [2, 2, 2], [1, 0, 0], [0, 1, 0], [0, 0, 3]), bq = K.boxQ([1, 1, 1], [1, 0, 0], [0, 2, 0], [0, 0, 3]);
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  ok(bx.every(s => eq(s._w, [[1, 2, 3], [5, 7, 9]])) && cy.every(s => s._w && near(s._w[0][0], 0) && near(s._w[1][0], 2) && near(s._w[0][1], -.5, 1e-6) && near(s._w[1][2], .5, 1e-6)) && st.every(s => s._ground === true && eq(s._w, [[-5, -5, -1], [5, 5, 0]])) && ex2.every(s => eq(s._w, [[2, 2, 2], [3, 3, 5]])) && bq.every(s => eq(s._w, [[1, 1, 1], [2, 3, 4]])),
    'K18 box, cylAxis, extrude, boxQ stamp their world box _w = [min, max]; stage adds _ground');
  const con = K.convex([[0, 0, 0], [1, 2, 3]], 'mid'), sp = K.sphere([1, 1, 1], .5), pl = K.plate3([[0, 0], [1, 0], [1, 1]], [0, 0, 0], [1, 0, 0], [0, 1, 0], .1, 'mid'), fr = K.frustum([0, 0, 0], [[0, 1], [2, .5]]), lf = K.loft([{ c: [0, 0, 0], le: [0, 1, 0], chord: 1, off: .5 }, { c: [0, 0, 2], le: [0, 1, 0], chord: 1, off: .5 }], .05), tb = K.tube([[0, 0, 0], [1, 1, 1]], 3), cl = K.cyl(0, 0, 0, 1, 2), pr = K.prism([[0, 0], [1, 0], [0, 1]], 1, 2), ou = K.onU([[0, 0], [1, 1]], 3, 'face');
  ok(eq(con._w, [[0, 0, 0], [1, 2, 3]]) && eq(sp._w, [[.5, .5, .5], [1.5, 1.5, 1.5]]) && pl.every(s => s._w) && fr.every(s => s._w && near(s._w[1][2], 2)) && lf.every(s => s._w) && tb.every(s => eq(s._w, [[0, 0, 0], [1, 1, 1]])) && eq(cl._w, [[-1, -1, 0], [1, 1, 2]]) && pr.every(s => eq(s._w, [[0, 0, 1], [1, 1, 3]])) && eq(ou._w, [[3, 0, 0], [3, 1, 1]]),
    'K18 convex, sphere, plate3, frustum, loft, tube, cyl, prism and the on* marks stamp _w too');
  const run = K.boxRun(0, 0, 0, 10, 1, 1, 4), runV = K.boxRun(0, 0, 0, 1, 6, 1, 3);
  ok(run.length === 4 && run.map(p => p.q[0]).join(' ') === '1.25 3.75 6.25 8.75' && run.every(p => p.q[1] === .5 && p.q[2] === .5 && p.shapes.length === 3 && eq(p.shapes[0]._w[1][0] - p.shapes[0]._w[0][0], 2.5)) && runV.length === 3 && runV.map(p => p.q[1]).join(' ') === '1 3 5' && runV.every(p => p.q[0] === .5),
    'K18 boxRun cuts a box along its long horizontal axis into n boxes with their own centres (10 m along u into 4, 6 m along v into 3)');
  ok(eq(K.centreOf(1, 2, 3, 4, 6, 8), [3, 5, 7]) && K.depthKey([1, 2, 3]) === 6 && K.depthKey([1, 2, 3], .05) === 6.05, 'K18 centreOf and depthKey(q, bias)');
  const gh = K.ghost(K.box(0, 0, 0, 1, 1, 1)), gl = K.glass(K.box(0, 0, 0, 1, 1, 1));
  ok(gh.every(s => s.stroke === 'body' && s.fill === 'none' && s.dashed) && gl.every(s => s.stroke === 'body' && s.fill === 'none'), 'K1 ghost() and glass() outline in body (the body tone farthest from the page in both modes)');
  const t2 = K.tube([[0, 0, 0], [1, 0, 0]], 2);
  ok(t2.length === 2 && t2.every(s => s.t === 'line' && s.cls === 'skip'), 'K14 tube: both lines carry cls skip (rooters, never line-checked)');
}

// ---------- svg.ts
{
  K.setPalette('colour-light');
  const cam = K.cam(100, [0, 0, 0], 500, 500), em = (sh, st, o) => K.em(sh, cam, 'structure', st, o);
  const count = (s, re) => (s.match(re) || []).length;
  // K14 tagging
  const eb = em(K.box(0, 0, 0, 1, 1, 1)), el = em([K.line([K.P(0, 0, 0), K.P(1, 1, 0)], 'stroke', 1.5)]), ef = em([K.line([K.P(0, 0, 0), K.P(1, 1, 0)], 'stroke', 1.5, { free: 'end' })]), eboth = em([K.line([K.P(0, 0, 0), K.P(1, 1, 0)], 'stroke', 1.5, { free: true })]), et = em(K.tube([[0, 0, 0], [1, 1, 1]], 3)), ec = em(K.cylAxis([0, 0, 0], [1, 0, 0], .2));
  ok(count(eb, /iso-line/g) === 0 && count(el, /class="iso-line"/g) === 1 && count(el, /data-free/g) === 0 && count(ef, /class="iso-line" data-free="end"/g) === 1 && count(eboth, /data-free=""/g) === 1 && count(et, /class="iso-line tb-edge"/g) === 2 && count(ec, /iso-line/g) === 0,
    'K14 em(): a box has no iso-line, one line exactly one (data-free from its free mark), a tube two tb-edge, a cylAxis none');
  const nested = em([K.G('g', [K.line([K.P(0, 0, 0), K.P(1, 0, 0)], 'stroke', 1), K.line([K.P(0, 0, 0), K.P(0, 1, 0)], 'stroke', 1, { hidden: true }), K.G('h', [K.line([K.P(0, 0, 0), K.P(0, 0, 1)], 'stroke', 1, { free: 'start', cls: 'tick' })])]), K.line([K.P(1, 1, 1), K.P(2, 2, 2)], 'stroke', 1, { motionOnly: true })]);
  ok(count(nested, /<path class="iso-line"/g) === 1 && count(nested, /class="iso-line tick" data-free="start"/g) === 1 && count(nested, /<path/g) === 2, 'K14 em(): lines in nested groups are matched in emit order; hidden and motionOnly lines are skipped on both sides');
  ok(em(K.box(0, 0, 0, 1, 1, 1), 'normal', { name: 'rail "A" & B' }).startsWith('<g data-name="rail &quot;A&quot; &amp; B">') && !em(K.box(0, 0, 0, 1, 1, 1)).includes('data-name'), 'K14 em({ name }) wraps the output in <g data-name> (escaped); no name, no wrapper');
  const pw = K.path([[0, 0], [10, 10]], '#000', 1, { line: 'end' }), pb = K.path([[0, 0], [10, 10]], '#000', 1, { line: true }), pn = K.path([[0, 0], [10, 10]], '#000', 1);
  ok(pw.startsWith('<path class="iso-line" data-free="end" d=') && pb.startsWith('<path class="iso-line" d=') && pn.startsWith('<path d=') && !pn.includes('class'), 'K14 path({ line }) tags a raw wire iso-line with its free end; without it the path is as before');
  // K5 levels: default identical, lo strokes in levelStroke
  const r = K.ramp('structure');
  ok(em(K.box(0, 0, 0, 1, 1, 1), 'normal', { level: 'hi' }) === eb && em(K.box(0, 0, 0, 1, 1, 1), 'normal', { level: 'lo' }).includes(`stroke="${K.levelStroke(r, 'lo')}"`) && !em(K.box(0, 0, 0, 1, 1, 1), 'normal', { level: 'lo' }).includes(`stroke="${r.stroke}"`),
    'K5 em({ level }): hi is the default output byte for byte, lo strokes every edge in levelStroke(ramp, lo)');
  // K6 creases: a box has 3 creases and a 6-edge silhouette, the faces lose their strokes; a cylAxis cap on its hull is silhouette, not crease
  const ecr = em(K.box(0, 0, 0, 1, 1, 1), 'normal', { edges: 'crease' }), cre = /<path class="iso-line iso-crease" d="([^"]*)"/.exec(ecr), sil = /<path class="iso-line iso-edge" d="([^"]*)"/.exec(ecr);
  const segs = d => count(d, /M/g);
  ok(cre && sil && segs(cre[1]) === 3 && segs(sil[1]) === 6 && count(ecr, /stroke-width/g) === 2 && ecr.includes('stroke-opacity="0.55"') && ecr.includes(`stroke-width="${(1.1 * K.SW).toFixed(2)}"`) && ecr.includes(`stroke-width="${(1.7 * K.SW).toFixed(2)}"`) && ecr.indexOf('iso-crease') > ecr.lastIndexOf('fill="#'),
    'K6 em({ edges: crease }) on a box: three faint creases (1.1 SW at .55), a six-edge silhouette (1.7 SW), no stroke on the faces, drawn after the fills');
  const ecy = em(K.cylAxis([0, 0, 0], [0, 0, 1], .5), 'normal', { edges: 'crease' });
  ok(!ecy.includes('iso-crease') && ecy.includes('iso-edge'), 'K6 a cylAxis cap sitting on its own hull keeps a full silhouette (no crease where both faces lie on one side of the edge)');
  ok(em([K.line([K.P(0, 0, 0), K.P(1, 1, 0)], 'stroke', 1.5)], 'normal', { edges: 'crease' }).includes('class="iso-line" d=') && !em(K.ghost(K.box(0, 0, 0, 1, 1, 1)), 'normal', { edges: 'crease' }).includes('iso-edge'), 'K6 lines and ghosts are untouched by edges: crease');
  // K9 halo
  K.setPalette('colour-light'); K.resetHalo();
  ok(K.halo(cam, [[0, 0, 0], [1, 0, 0]]) === '' && !K.haloUsed(), 'K9 halo: fewer than three hull points draw nothing and set no flag');
  const h = K.halo(cam, [[0, 0, 0], [2, 0, 0], [2, 2, 0], [0, 2, 0], [0, 0, 1], [2, 0, 1], [2, 2, 1], [0, 2, 1]]), PG = K.page();
  ok(h.startsWith('<path d="M') && h.includes(`fill="${PG.halo}"`) && h.includes('opacity="0.300"') && h.includes('filter="url(#halo)"') && h.includes(`transform="translate(0 ${K.f1(.005 * K.FR.W)})"`) && K.haloUsed(), `K9 halo: the hull in ${PG.halo} at ${PG.haloOp}, #halo, offset ${K.f1(.005 * K.FR.W)} px down-screen; the frame flag set`);
  const hl = K.halo(cam, { plan: [[0, 0], [2, 0], [2, 2], [0, 2]], z: 0, h: 1 }, { lift: true, op: .5 });
  ok(hl.includes('opacity="0.075"') && hl.includes('filter="url(#halo-lift)"') && hl.includes(`translate(0 ${K.f1(.0025 * K.FR.W)})`) && hl.includes('M') && K.halo(cam, { plan: [[0, 0], [2, 0], [2, 2], [0, 2]], z: 0, h: 1 }).replace(/opacity="[^"]*"|filter="[^"]*"|translate\([^)]*\)/g, '') === h.replace(/opacity="[^"]*"|filter="[^"]*"|translate\([^)]*\)/g, ''),
    'K9 halo: a lifted part at half strength, half offset, #halo-lift; a { plan, z, h } draws the hull of the plan at z and z + h');
  K.setPalette('colour-dark');
  ok(K.halo(cam, [[0, 0, 0], [2, 0, 0], [2, 2, 0], [0, 2, 0]]).includes('opacity="0.900"') && K.halo(cam, [[0, 0, 0], [2, 0, 0], [2, 2, 0], [0, 2, 0]]).includes(`fill="${K.page().halo}"`), 'K9 halo: colour-dark at .9 in the dark page halo colour');
  K.resetHalo(); K.setPalette('colour-light');
  const defs = K.haloDefs();
  ok(!K.haloUsed() && count(defs, /<filter id="halo"/g) === 1 && count(defs, /<filter id="halo-lift"/g) === 1 && defs.includes(`stdDeviation="${K.f1(.0075 * K.FR.W)}"`) && defs.includes(`stdDeviation="${K.f1(.0037 * K.FR.W)}"`), `K9 haloDefs: #halo stdDeviation ${K.f1(.0075 * K.FR.W)}, #halo-lift ${K.f1(.0037 * K.FR.W)} at W ${K.FR.W}; resetHalo clears the flag`);
  // K19: the numeric state, REG.lit, the geometry registry only with window.__geom
  const n = K.ramp('structure'), l = K.ramp('structure', 'lit');
  K.resetReg();
  const ehalf = em(K.box(0, 0, 0, 1, 1, 1), .5), elit = em(K.box(0, 0, 0, 1, 1, 1), 'lit'), enorm = em(K.box(0, 0, 0, 1, 1, 1), .4);
  ok(ehalf.includes(`fill="${K.mixHex(n.face, l.face, .5)}"`) && elit.includes(`fill="${l.face}"`) && enorm.includes(`fill="${K.mixHex(n.face, l.face, Math.round(.4 * 32) / 32)}"`) && K.REG.parts === 3 && K.REG.lit === 2,
    'K19 em(state: number) draws through rampMix; REG.lit counts the solids of lit calls (lit and k >= .5), REG.parts one solid each (Q3)');
  K.resetReg(); K.countLit(4); K.quiet(() => K.countLit(4));
  ok(K.REG.lit === 4, 'K19 countLit(n) adds n lit parts, nothing while quiet');
  K.resetReg(); em(K.box(0, 0, 0, 1, 1, 1), 'normal', { name: 'a', key: 3 }); K.regSolid({ name: 'b', aabb: [[0, 0, 0], [1, 1, 1]], key: 1 }); K.regRoute({ name: 'r', points: [[0, 0, 0]], r: 1 });
  ok(K.REG.solids.length === 0 && K.REG.routes.length === 0, 'K19 without window.__geom nothing is kept in REG.solids / REG.routes (a plain render pays nothing)');
  globalThis.__geom = true; K.resetReg();
  em(K.stage(-2, -2, 2, 2, .5), 'normal', { name: 'stage' }); em(K.box(0, 0, 0, 1, 1, 1), 'lit', { name: 'block', key: 1.5 }); em([K.poly([[0, 0], [1, 0], [1, 1]], 'face')], 'normal', { name: 'raw' }); K.regSolid({ name: 'lathe', aabb: [[0, 0, 0], [1, 1, 2]], key: 2, lit: true, hull: [[0, 0], [1, 0], [0, 1]] }); K.regRoute({ name: 'pipe', points: [[0, 0, 0], [1, 0, 0]], r: 7 }); K.regCrop('pipe-end', 10.26, 20);
  const S = K.REG.solids, eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  ok(S.length === 4 && S[0].name === 'stage' && S[0].ground === true && eq(S[0].box, [[-2, -2, -.5], [2, 2, 0]]) && S[0].hull.length >= 4 && S[1].name === 'block' && S[1].lit === true && S[1].key === 1.5 && eq(S[1].box, [[0, 0, 0], [1, 1, 1]]) && S[2].noShape === true && S[2].box === null && S[2].hull.length === 3 && S[3].name === 'lathe' && S[3].i === 3 && K.REG.routes.length === 1 && eq(K.REG.crops, [{ kind: 'pipe-end', x: 10.3, y: 20 }]),
    'K19 with window.__geom em() registers each call (name, the union of the _w stamps, the placed hull, ground, lit, key; noShape when nothing was stamped); regSolid, regRoute and regCrop take the adapter\'s');
  K.quiet(() => em(K.box(0, 0, 0, 1, 1, 1))); K.under(.8, () => em(K.box(0, 0, 0, 1, 1, 1)));
  ok(K.REG.solids.length === 4, 'K19 solids drawn quiet (a dive) or under an opaque card are not registered');
  delete globalThis.__geom; K.resetReg();
  const e3 = em(K.box(0, 0, 0, 1, 1, 1));
  ok(!e3.includes('_w') && !e3.includes('_ground') && !e3.includes('data-name') && !e3.includes('class=') && e3 === eb, 'K18 the stamps never reach the SVG; a plain em() is byte-identical to its first call');
  // K19 truth
  let threw = '';
  try { K.truth('rpm', 1140.4, 1140, 1); } catch (e) { threw = e.message; }
  let threw2 = ''; try { K.truth('rpm', 1152, 1140, 1); } catch (e) { threw2 = e.message; }
  let threw3 = ''; try { K.truth('rpm', NaN, 1140, 1); } catch (e) { threw3 = e.message; }
  ok(threw === '' && K.truth('x', 2, 2) === 2 && /^truth: rpm is 1152, the script says 1140/.test(threw2) && /truth: rpm is NaN/.test(threw3), 'K19 truth(name, got, want, tol) returns got within tol and throws (NaN too) with the name, the number and the script\'s');
}

const secs = (Date.now() - t0) / 1000;
log(`\ncheck-look: ${fails.length ? fails.length + ' FAILED' : 'all passed'} in ${secs.toFixed(1)} s`);
fails.forEach(f => log('  - ' + f));
process.exit(fails.length ? 1 : 0);
