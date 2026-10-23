// Kit QA of a compiled spec: the kit's own static QA (tools/qa.mjs staticQA and crossQA, QA_VERSION 2, unchanged) on
// the spec's pages, built by pilot/tools/lib.mjs the way tools/build.mjs builds a topic.
//   node pilot/tools/qa-spec.mjs --spec <file> [--palette colour-light] [--only kit|lesson] [--out file.txt]
// Two pages: spec-<id> (the long and short cuts, held to the house windows) and spec-<id>-lesson (the lesson cut in
// 16:9 and 9:16). The lesson cut has no window in the kit (pilot/gaps.md G1, G2): three checks read the kit's house
// window, and on a lesson page they are re-read: `duration` against the lesson window of 60-90 s (split plan S12),
// `window` passed (the kit holds no lesson window, so it adds no reading room), and a `kit-warning` that says the cut is
// "outside the target" (the same duration-window warning) passed, since `duration` checks the length. Each says so in
// its detail; every other check is the kit's, run as it runs on a topic. Run it through p3-tools/heavy.sh: it drives
// Chromium.
import fs from 'node:fs';
import { args, buildSpec } from './lib.mjs';
import { chromium, openPage, log } from '../../tools/lib.mjs';
import { staticQA, crossQA } from '../../tools/qa.mjs';

export const LESSON_WINDOW = [60, 90];
const fmt = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
/** the lesson page's two window checks, read against 60-90 s */
function lessonWindow(R, info) {
  for (const c of R.checks) {
    if (c.id === 'duration') { c.ok = info.duration >= LESSON_WINDOW[0] && info.duration <= LESSON_WINDOW[1]; c.detail = `${fmt(info.duration)} (lesson window ${fmt(LESSON_WINDOW[0])}-${fmt(LESSON_WINDOW[1])}, split plan S12; read here, the kit has none: gaps.md G2)`; }
    if (c.id === 'window') { c.ok = true; c.detail = `lesson cut: the kit holds no lesson window (gaps.md G1), so it adds no reading room; its length is checked against ${LESSON_WINDOW.join('-')} s above`; }
    if (c.id === 'kit-warning' && /outside the target/.test(c.detail)) { c.ok = true; c.detail += ' (lesson cut: the house window does not apply; duration checks 60-90 s)'; }
  }
  return R;
}
export async function qaSpec(specFile, o = {}) {
  const palette = o.palette || 'colour-light', out = [], sets = [];
  if (o.only !== 'lesson') sets.push({ built: await buildSpec(specFile), lesson: false });
  if (o.only !== 'kit') sets.push({ built: await buildSpec(specFile, { lesson: true }), lesson: true });
  const b = await chromium(); let fails = 0, checks = 0;
  try {
    for (const S of sets) {
      const infos = {};
      for (const cut of ['long', 'short']) {
        const [p, info] = await openPage(b, S.built.name, cut, palette); infos[cut] = info;
        const R = await staticQA(p, info, cut);
        if (S.lesson) { R.name = R.name.replace(/ (long|short) /, ` lesson-${info.aspect} `); lessonWindow(R, info); }
        out.push(R.text()); fails += R.failures.length; checks += R.checks.length; await p.close();
      }
      const X = crossQA(infos.long, infos.short); if (S.lesson) X.name += ' (lesson 16:9 against 9:16)';
      out.push(X.text()); fails += X.failures.length; checks += X.checks.length;
    }
  } finally { await b.close(); }
  return { fails, checks, text: out.join('\n') };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args(), r = await qaSpec(a.spec, { palette: a.palette, only: a.only });
  const head = `kit QA (tools/qa.mjs staticQA + crossQA, QA_VERSION 2) of ${a.spec}, palette ${a.palette || 'colour-light'}: ${r.fails ? r.fails + ' FAILED' : 'GREEN'} (${r.checks} checks)`;
  log(r.text); log(head);
  if (a.out) fs.writeFileSync(a.out, head + '\n' + r.text + '\n');
  process.exitCode = r.fails ? 1 : 0;
}
