// node tools/check-qa.mjs
// The QA v4 lane's checks (the Q batch from the Anatomy skill, 19 Oct 2026); tools/selftest.mjs runs it:
//   - the parts floor counts solids (Q3): the kit bundled from its TypeScript source under isogen.js, no page; a box,
//     a cylinder, a plate, an extrusion, a lofted blade count one each (their other faces are tagged sub), lines,
//     tubes, rings and ghosts nothing, a union one per puff; em() counts and lights the same way; the adapter's pipe
//     counts once per run between its gaps, its dots never; K.allowCrowding wants a reason and keeps the pair for QA;
//   - the vendored line-end check (Q1) against planted faults in a page (a headless Chromium on an inline SVG, the
//     same LINE_OPTS qa.mjs runs with): a line ending 5 px from a stroke fails, 1.5 px passes (tolerance 2), a closed
//     path passes, an end inside a filled ellipse passes, a free end passes, an outline (iso-edge) is never checked;
//   - the wired geometry checks (Q2, Q4) on planted registries through qa.mjs geomFrame / geomReport, the page stubbed:
//     a rider painted before its carrier fails depth-order and the same pair in order passes; a floating part is
//     listed under support; two pipes 1 px apart fail crowding, the pair allowed with a reason passes and is listed;
//   - the bump: QA v4, every new failing check in QA_SINCE at 4, support / lit / pops unversioned, a report held to v3
//     keeps a line-ends failure as HELD; geomTimes samples each caption twice, the hold three times, a beat once;
//     pops (Q5) flags a luma step outside the scheduled windows, not inside one, and never a dash step (YAVG still).
// Prints one line per check (ok / FAIL) and exits 1 on any failure.
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { KIT, REPO, chromium, log } from './lib.mjs';
import { QA_VERSION, QA_SINCE, QA_HISTORY, Report, LINE_OPTS, geomTimes, geomAcc, geomFrame, geomReport, popWindows, popsOf, POP_DIF, POP_AVG, PARTS_MIN } from './qa.mjs';
import { boxHull } from './geom.mjs';
import { projectionAt } from './routes.mjs';
import { LINE_ENDS } from '../kit/vendor/anatomy/line-ends.mjs';
import { cameraOf } from '../kit/vendor/anatomy/iso-kit.mjs';

const t0 = Date.now(), fails = [];
const ok = (cond, what) => { if (!cond) fails.push(what); log(`${cond ? 'ok  ' : 'FAIL'} qa: ${what}`); return cond; };

// the kit's modules, bundled from source; isogen.js (the house generator, unmodified) goes in front as the page has it
const isogen = fs.readFileSync(path.join(REPO, 'assets/isometry/source/isogen.js'), 'utf8');
const names = [...isogen.matchAll(/^function ([A-Za-z0-9_]+)\(/gm)].map(m => m[1]);
const banner = '(function () {\n' + isogen + '\n' + names.map(n => `globalThis.${n} = ${n};`).join('') + '\n})();\n';
const kb = await build({ stdin: { contents: "export * from './palette'; export * from './iso'; export * from './svg'; export * from './cam'; export * from './anatomy';", resolveDir: path.join(KIT, 'kit/src'), loader: 'ts' }, bundle: true, format: 'esm', write: false, logLevel: 'silent', loader: { '.json': 'json' } });
const K = await import('data:text/javascript;base64,' + Buffer.from(banner + kb.outputFiles[0].text).toString('base64'));
K.setPalette('colour-light');
const cam = { k: 160, f: [.3, -.2, .9], sx: 600, sy: 500 };
/** what regParts counts for shapes, from a clean registry */
const n = sh => { K.resetReg(); return K.regParts(Array.isArray(sh) ? sh : [sh]); };

// ---------- Q3: the parts floor counts solids
{
  const bx = n(K.box(0, 0, 0, 1, 1, 1)), bt = n(K.boxT(0, 0, 0, 1, 1, 1, (u, v, w) => [u, v + .1 * w, w])), bq = n(K.boxQ([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1])), cb = n(K.clipBox(0, 0, 0, 2, 1, 1, 'u', .5, 1.5));
  ok(bx === 1 && bt === 1 && bq === 1 && cb === 1 && K.box(0, 0, 0, 1, 1, 1).filter(s => s.sub).length === 2, `a box counts one solid, not three (box ${bx}, boxT ${bt}, boxQ ${bq}, clipBox ${cb}; the second and third faces are sub)`);
  const ca = n(K.cylAxis([0, 0, 0], [1, 0, 0], .2)), cy = n(K.cyl(0, 0, 0, .3, 1)), fr = n(K.frustum([0, 0, 0], [[0, 1], [1, .5]])), la = n(K.lathe(0, 0, 0, [[1, 0], [1, 1]], 'mid', { cap: 'face' }));
  const ex = n(K.extrude(K.hexP(.3), [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1])), pr = n(K.prism(K.hexP(.3), 0, .2));
  ok(ca === 1 && cy === 1 && fr === 1 && la === 1 && ex === 1 && pr === 1, `a cylinder, a frustum, a lathe, an extrusion and a prism count one each (cylAxis ${ca}, cyl ${cy}, frustum ${fr}, lathe ${la}, extrude ${ex}, prism ${pr}: their caps are sub)`);
  const p3 = n(K.plate3([[0, 0], [1, 0], [1, 1], [0, 1]], [0, 0, 0], [1, 0, 0], [0, 0, 1], .05, 'mid')), pw = n(K.plateW([[0, 0], [1, 0], [1, 1]], 0, .05, 'mid')), pu = n(K.plateU([[0, 0], [1, 0], [1, 1]], 0, .05, 'mid'));
  const lf = n(K.loft([{ c: [0, 0, 0], le: [0, 1, 0], chord: .3, off: .1 }, { c: [1, 0, .2], le: [0, 1, .2], chord: .2, off: .08 }, { c: [2, 0, .5], le: [0, .8, .4], chord: .1, off: .04 }], .02)), st = n(K.stage(0, 0, 4, 4, .3));
  ok(p3 === 1 && pw === 1 && pu === 1 && lf === 1 && st === 1, `a plate and a lofted blade count one, the stage tile one with its strata lines never (plate3 ${p3}, plateW ${pw}, plateU ${pu}, loft ${lf}, stage ${st})`);
  const ln = n(K.line([[0, 0], [10, 10]], 'stroke', 1)), tb = n(K.tube([[0, 0, 0], [1, 0, 0]], 3)), rg = n(K.ring([0, 0], 2)), gh = n(K.ghost(K.box(0, 0, 0, 1, 1, 1))), dt = n(K.dot([0, 0], 2, 'detail')), sp = n(K.sphere([0, 0, 0], .3)), un = n(K.union([{ c: [0, 0, 0], r: .5 }, { c: [.6, 0, 0], r: .4 }], 'mid'));
  ok(ln === 0 && tb === 0 && rg === 0 && gh === 0 && dt === 1 && sp === 1 && un === 2, `lines, tubes, rings and ghosts count nothing (${ln}, ${tb}, ${rg}, ${gh}); a dot ${dt}, a sphere ${sp}, a union of two puffs ${un}`);
  K.resetReg(); K.em(K.box(0, 0, 0, 1, 1, 1), cam); K.em(K.cylAxis([0, 0, 1], [0, 0, 2], .2), cam, 'structure', 'lit'); K.em(K.box(2, 0, 0, 1, 1, 1), cam, 'structure', .6);
  ok(K.REG.parts === 3 && K.REG.lit === 2, `em() registers one part per solid and lights them the same way (parts ${K.REG.parts}, lit ${K.REG.lit} for a box, a lit cylinder and a box at .6 lit)`);
  // the adapter: a pipe with one gap is two runs, two parts; without a gap one; its screws never
  const P = K.anatProj(cam), route = K.anatRoute([[0, 0, .5], [0, 0, 1.5], [2, 0, 1.5]]);
  const gapped = K.anatTubePieces(route, 6, P, { gaps: [[120, 140]] }), plain = K.anatTubePieces(route, 6, P);
  K.resetReg(); K.anatTubes(gapped); const g = K.REG.parts; K.resetReg(); K.anatTubes(plain); const p = K.REG.parts;
  K.resetReg(); K.anatScrews([[0, 0, 1], [1, 0, 1]], cam); const sc = K.REG.parts;
  ok(gapped.length > 2 && g === 2 && plain.length > 1 && p === 1 && sc === 0, `a pipe counts once per run between its gaps (${gapped.length} chunks with a gap: ${g} parts; ${plain.length} chunks without: ${p}); screws never (${sc})`);
  // allowCrowding: a reason each, kept only with the geometry registry on and mirrored for qa.mjs
  let thrown = false; try { K.allowCrowding([['a', 'b']]); } catch { thrown = true; }
  globalThis.__geom = false; K.resetReg(); K.allowCrowding([['pipe-a', 'pipe-b', 'they share a clamp']]); const off = K.REG.allow.length;
  globalThis.__geom = true; K.resetReg(); K.allowCrowding([['pipe-a', 'pipe-b', 'they share a clamp']]); const on = K.REG.allow.length, mirrored = globalThis.__allow === K.REG.allow;
  globalThis.__geom = false; K.resetReg();
  ok(thrown && off === 0 && on === 1 && mirrored, `allowCrowding refuses a pair without a reason, keeps nothing without window.__geom (${off}) and with it keeps the pair (${on}) on REG.allow, mirrored as window.__allow`);
}

// ---------- Q1: the vendored line-end check on planted faults
{
  const b = await chromium();
  try {
    const page = await b.newPage({ viewport: { width: 400, height: 300 } });
    const run = async inner => {
      await page.setContent(`<!doctype html><html><body style="margin:0"><div id="stage" style="position:relative;width:400px;height:300px"><svg width="400" height="300" viewBox="0 0 400 300">${inner}</svg></div></body></html>`);
      return page.evaluate(`(${LINE_ENDS})(${JSON.stringify(LINE_OPTS)})`);
    };
    const L = (d, extra = '') => `<path class="iso-line"${extra} d="${d}" fill="none" stroke="#000" stroke-width="2"/>`;
    const rooter = x => `<path d="M${x} 0L${x} 300" fill="none" stroke="#000" stroke-width="2"/>`;
    const float = await run(rooter(20) + rooter(125) + L('M20 20L120 20')), near = await run(rooter(20) + rooter(121.5) + L('M20 20L120 20'));
    ok(float.lines === 1 && float.ends === 2 && float.problems.length === 1 && float.problems[0].end === 'end' && Math.abs(float.problems[0].gap - 5) < .3 && near.problems.length === 0,
      `a planted float fails: a line ending 5 px from a stroke is reported at its end (gap ${float.problems[0]?.gap?.toFixed(1)} px, ${float.ends} ends of ${float.lines} line checked); the same end 1.5 px off passes (tolerance ${LINE_OPTS.tolerance})`);
    const closed = await run(L('M50 150L150 150L150 250Z')), ellipse = await run('<ellipse cx="300" cy="100" rx="20" ry="10" fill="#888"/><path d="M250 200L350 200" fill="none" stroke="#000" stroke-width="2"/>' + L('M300 100L300 200'));
    ok(closed.problems.length === 0 && closed.ends === 0 && ellipse.problems.length === 0 && ellipse.ends === 2, `a closed path passes (${closed.ends} ends to check); a line from inside a filled ellipse to a stroke passes (${ellipse.ends} ends checked, ${ellipse.problems.length} problems)`);
    const free = await run(L('M20 20L120 20', ' data-free=""')), oneFree = await run(rooter(20) + L('M20 20L120 20', ' data-free="end"')), edge = await run(`<path class="iso-line iso-edge" d="M20 20L120 20" fill="none" stroke="#000" stroke-width="2"/>`);
    ok(free.problems.length === 0 && free.ends === 0 && oneFree.problems.length === 0 && oneFree.ends === 1 && edge.lines === 0 && edge.problems.length === 0, `a free line passes (${free.ends} ends checked), data-free="end" exempts that end only (${oneFree.ends} checked), an outline (iso-edge) is never a checked line (${edge.lines})`);
    await page.close();
  } finally { await b.close(); }
}

// ---------- Q2 / Q4: the wired geometry checks on planted registries (the page stubbed: no lines, an allow list)
{
  const info = { width: 1920, height: 1080 }, solid = (i, name, box, extra = {}) => ({ i, name, role: 'structure', box, hull: boxHull(box), ...extra });
  const RAIL = [[0, 0, 0], [3, .3, .3]], RIDER = [[1, 0, .3], [1.4, .3, .6]];
  const page = allow => ({ evaluate: async src => (typeof src === 'string' ? { ends: 0, lines: 0, problems: [] } : allow) });
  const report = async (solids, routes, allow = []) => { const G = geomAcc(), R = new Report('plant'); await geomFrame(page(allow), { solids, routes, cam: 0 }, info, G, 1); geomReport(G, R); return R; };
  const byId = (R, id) => R.checks.find(c => c.id === id);
  const bad = await report([solid(0, 'rider', RIDER, { key: 1 }), solid(1, 'rail', RAIL, { key: 2.3 })], []), good = await report([solid(0, 'rail', RAIL, { key: 2.3 }), solid(1, 'rider', RIDER, { key: 2.35 })], []);
  ok(!byId(bad, 'depth-order').ok && /rider \(#0\) is nearer than rail \(#1\) along w/.test(byId(bad, 'depth-order').detail) && /K\.boxRun/.test(byId(bad, 'depth-order').detail) && byId(good, 'depth-order').ok && /1 overlapping pairs/.test(byId(good, 'depth-order').detail),
    `depth-order fails a rider painted before its carrier (${byId(bad, 'depth-order').detail.slice(0, 90)}...) and passes the same pair in order`);
  const floating = await report([solid(0, 'base', RAIL), solid(1, 'loose', [[1, 0, .4], [1.4, .3, .7]])], []), seated = await report([solid(0, 'base', RAIL), solid(1, 'seated', RIDER)], []);
  ok(byId(floating, 'support').ok && /1 part\(s\) resting on nothing: loose at 0:01\.0/.test(byId(floating, 'support').detail) && byId(seated, 'support').ok && /every part rests/.test(byId(seated, 'support').detail),
    `support lists a part resting on nothing by name and never fails (${byId(floating, 'support').detail.slice(0, 60)}...); a seated part is not listed`);
  // two parallel pipes along u, the second dropped so its outline sits 1 px from the first's (tools/routes.test.mjs
  // pair(): a drop of dw cm moves a point k cosE cos30 dw px across the screen, each outline r k px from its centre)
  const P = projectionAt(150, 960, 540), { k, cosE } = cameraOf(P), r = 2, dw = (2 * r * k + 1) / (k * cosE * Math.cos(Math.PI / 6));
  const pipes = [{ name: 'pipe-a', points: [[0, 0, 0], [100, 0, 0]], r, P }, { name: 'pipe-b', points: [[0, 0, -dw], [100, 0, -dw]], r, P }];
  const crowd = await report([], pipes), allowed = await report([], pipes, [['pipe-a', 'pipe-b', 'they share a clamp block']]);
  ok(!byId(crowd, 'crowding').ok && /pipe-a .* pipe-b/.test(byId(crowd, 'crowding').detail) && byId(crowd, 'screen-folds').ok && byId(crowd, 'self-overlap').ok && byId(allowed, 'crowding').ok && /allowed: pipe-a x pipe-b \(they share a clamp block\)/.test(byId(allowed, 'crowding').detail),
    `crowding fails two pipes 1 px apart (${byId(crowd, 'crowding').detail.slice(0, 80)}...), the pair allowed with a reason passes and is listed with it; no fold, no self-overlap`);
}

// ---------- the bump, geomTimes, pops
{
  const v4 = ['line-ends', 'depth-order', 'screen-folds', 'crowding', 'self-overlap', 'parts'];
  ok(QA_VERSION === 4 && v4.every(k => QA_SINCE[k] === 4) && ['support', 'lit', 'pops'].every(k => !(k in QA_SINCE)) && v4.every(k => QA_HISTORY[4].includes(k)) && PARTS_MIN === 20,
    `QA v4: ${v4.join(', ')} are v4 checks, support / lit / pops carry no version, QA_HISTORY[4] names each, PARTS_MIN ${PARTS_MIN}`);
  const R = new Report('hold'); R.check('line-ends', false, 'a float'); R.check('parts', false, 'few'); R.check('overlap', false, 'a v1 check'); R.check('support', true, 'listed'); R.holdTo(3, 'published');
  ok(R.failures.length === 1 && R.failures[0].id === 'overlap' && R.held.length === 2 && R.held.every(c => c.held === 4), 'a report held to v3 keeps line-ends and parts failures as HELD and still fails a v1 check');
  const info = { duration: 100, beats: [{ a: 0, b: 20, text: 'one', textAt: 2, readEnd: 10 }, { a: 20, b: 40, text: 'two', textAt: 22, readEnd: 30 }, { a: 40, b: 50 }, { a: 50, b: 70, hold: true }] };
  const T = geomTimes(info);
  ok(T.length === 10 && [6, 9.8, 10, 26, 29.8, 30, 45, 50.5, 60, 69.7].every(t => T.includes(t)), `geomTimes: each caption's mid-hold and read-end, every beat's mid, the hold's three moments (${T.join(', ')})`);
  const frames = (jumpAt, avgStep) => Array.from({ length: 40 }, (_, i) => ({ i, t: i / 30, YDIF: i === jumpAt ? 6 : .05, YAVG: 80 + (i >= jumpAt ? avgStep : 0) }));
  const W = popWindows({ pace: { fade: .4 }, beats: [{ a: 0, b: 2, M: 0, text: 'x', capIn: 1.1, typedAt: 1.3, readEnd: 1.8, capOut: 1.9, items: [] }], chapters: [], titleCard: { at: 0, morphA: .2, morphB: .3 }, end: { a: 99 }, duration: 100 });
  const pop = popsOf(frames(20, 1), W), inWindow = popsOf(frames(35, 1), W), dash = popsOf(frames(20, 0), W);
  ok(pop.length === 1 && Math.abs(pop[0].t - 20 / 30) < 1e-9 && pop[0].jump > POP_DIF && Math.abs(pop[0].step) > POP_AVG && inWindow.length === 0 && dash.length === 0,
    `pops flags a luma jump with an average step outside the windows (${pop.length} at ${pop[0]?.t.toFixed(2)} s, +${pop[0]?.jump}, average ${pop[0]?.step > 0 ? '+' : ''}${pop[0]?.step}), not one while a caption types (${inWindow.length}), never a dash step that leaves the average still (${dash.length})`);
}

const secs = (Date.now() - t0) / 1000;
log(`\ncheck-qa: ${fails.length ? fails.length + ' FAILED' : 'all passed'} in ${secs.toFixed(1)} s`);
fails.forEach(f => log('  - ' + f));
process.exit(fails.length ? 1 : 0);
