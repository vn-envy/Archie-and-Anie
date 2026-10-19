// node tools/check-worlds.mjs
// The worlds lane's checks (the W batch from the Anatomy skill, 19 Oct 2026); tools/selftest.mjs runs it:
//   - guide tones: no raw-SVG line in the two examples reads a role's `shade` (the darkest body tone, 1.6:1 on a dark
//     page): a guide stroke (a stream's base line, a dashed route, a ring, a cone's edges) reads `body`;
//   - W3: the wind-turbine gear faces (the gearbox beat, both cuts) have a hub dot per wheel and every spoke and
//     pointer ends on its rim, so the vendored line-end check finds no line end in the air on those frames, and the
//     hub dots are details of the wheels, never counted as parts (the same count as the frame had without them);
//   - the satellite's reflector struts stand on the rim edge that shows (the silhouette, seen from behind), so the
//     x7 bubble frames have no line end in the air either.
// Prints one line per check (ok / FAIL) and exits 1 on any failure.
import fs from 'node:fs';
import path from 'node:path';
import { KIT, chromium, openPage, log } from './lib.mjs';
import { buildScene } from './build.mjs';
import { LINE_OPTS } from './qa.mjs';
import { LINE_ENDS } from '../kit/vendor/anatomy/line-ends.mjs';

const t0 = Date.now(), fails = [];
const ok = (cond, what) => { if (!cond) fails.push(what); log(`${cond ? 'ok  ' : 'FAIL'} worlds: ${what}`); return cond; };

// ---------- guide tones: the examples' raw-SVG lines never read `shade`
{
  const files = ['examples/wind-turbine/world.ts', 'examples/satellite-comms/globe.ts', 'examples/satellite-comms/ground.ts', 'examples/satellite-comms/world.ts'];
  const hits = files.flatMap(f => fs.readFileSync(path.join(KIT, f), 'utf8').split('\n').map((l, i) => (/col\(\s*'[a-z]+'\s*,\s*'shade'\s*\)/.test(l) ? `${f}:${i + 1}` : null)).filter(Boolean));
  ok(!hits.length, `no raw-SVG guide line in the examples reads col(role, 'shade') (the darkest body tone on a dark page; a guide reads 'body')${hits.length ? ': ' + hits.join(', ') : ''}`);
}

// ---------- W3 and the struts: the frames that floated, on the page as drawn
{
  const b = await chromium();
  const inFrame = (L, info) => L.problems.filter(q => q.at[0] >= 0 && q.at[0] <= info.width && q.at[1] >= 0 && q.at[1] <= info.height);
  const fmt = q => `${q.end} ${q.gap.toFixed(1)} px off at ${q.at.join(',')}`;
  try {
    // wind-turbine: the gearbox explode held in both cuts; 10 hub dots (3 planets + the sun on each of two stage
    // faces, the two parallel-stage wheels); the parts count without the dots is the count with them (sub)
    await buildScene('wind-turbine');
    for (const [cut, t] of [['long', 127.0], ['short', 77.3]]) {
      const [p, info] = await openPage(b, 'wind-turbine', cut, 'colour-light');
      const r = await p.evaluate(x => window.render(x), t), svg = await p.evaluate(x => window.frameSVG(x), t);
      const L = await p.evaluate(`(${LINE_ENDS})(${JSON.stringify(LINE_OPTS)})`), bad = inFrame(L, info);
      const hubs = (svg.match(/<circle [^>]*r="2\.4"/g) || []).length, spokes = (svg.match(/class="iso-line"/g) || []).length;
      ok(info.beats.some(x => x.id === 'gearbox' && t > x.a && t < x.b) && hubs === 10 && spokes >= 10 && !bad.length,
        `wind-turbine ${cut} gearbox at ${t} s: ${hubs} hub dots, ${spokes} spokes and pointers, ${L.ends} line ends checked, ${bad.length} in the air${bad.length ? ' (' + bad.slice(0, 3).map(fmt).join('; ') + ')' : ''}; ${r.parts} parts on screen`);
      await p.close();
    }
    // satellite-comms: the x7 bubble (catch), where a strut stood 2.1 px inside the reflector's silhouette
    await buildScene('satellite-comms');
    const [p, info] = await openPage(b, 'satellite-comms', 'long', 'colour-light');
    const L = await p.evaluate(`window.render(112.5), (${LINE_ENDS})(${JSON.stringify(LINE_OPTS)})`), bad = inFrame(L, info);
    ok(info.beats.some(x => x.id === 'catch' && 112.5 > x.a && 112.5 < x.b) && L.lines >= 40 && !bad.length,
      `satellite-comms long catch at 112.5 s: ${L.lines} lines, ${L.ends} ends checked, ${bad.length} in the air${bad.length ? ' (' + bad.slice(0, 3).map(fmt).join('; ') + ')' : ''}`);
    await p.close();
  } finally { await b.close(); }
}

log(`check-worlds: ${fails.length ? fails.length + ' FAILED' : 'all passed'} in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
process.exit(fails.length ? 1 : 0);
