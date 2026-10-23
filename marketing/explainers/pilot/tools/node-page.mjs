// A pilot page in Node, with no browser: the bundle runs in a vm with the probe's canvas stub (text measured at 0.52 em
// a character, mono 0.6 em, as pilot/tools/probe/probe.mjs does). Fast enough to iterate on a spec: it builds the
// timeline of a cut and draws frames, so a compile error or a frame that throws shows at once. The numbers that gate
// (beat times, QA) come from the real page in Chromium (timelines.mjs, qa-spec.mjs), never from here.
//   node pilot/tools/node-page.mjs --spec <file> [--lesson] [--cut long|short|x] [--frames 200]
//   node pilot/tools/node-page.mjs --ref <slug> [--cut long]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { args, bundle, refEntry, specEntry, REFS, PILOT, REPO } from './lib.mjs';

export async function nodePage(o) {
  const { js } = o.ref ? await bundle(refEntry(), path.join(REFS, o.ref)) : await bundle(specEntry(path.resolve(o.spec), o.lesson ? 'lesson' : 'kit', { familyPreview: !!o.familyPreview }), PILOT);
  return vmContext(js);
}
/** a vm with the page's host objects stubbed (a canvas for text, no DOM), isogen loaded, then the bundle `js` run */
export function vmContext(js) {
  const ctx = { font: '', measureText(t) { const m = /(\d+(?:\.\d+)?)px\s+(.*)$/.exec(this.font) || [0, 16, '']; const em = /Mono/.test(m[2]) ? .6 : .52; return { width: [...t].length * +m[1] * em }; } };
  const stage = { style: {}, innerHTML: '' };
  // the vm has its own built-ins (Object, Array, JSON ...): only host objects are passed in, so a parsed spec's objects
  // and the compiler's Object.prototype are the same realm's
  const g = { console, TextEncoder, URL, setTimeout,
    navigator: { webdriver: true }, location: { search: '?still' }, performance,
    document: { createElement: () => ({ getContext: () => ctx }), getElementById: () => stage, documentElement: { style: {} }, fonts: { load: async () => [], ready: Promise.resolve() } },
    URLSearchParams, requestAnimationFrame: () => 0 };
  g.window = g; g.globalThis = g; g.self = g;
  vm.createContext(g);
  vm.runInContext(fs.readFileSync(path.join(REPO, 'assets/isometry/source/isogen.js'), 'utf8'), g);
  vm.runInContext(js, g);
  return g;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args(), g = await nodePage(a), cuts = a.cut ? [a.cut] : ['long', 'short'];
  for (const cut of cuts) {
    const info = await g.load({ cut, palette: a.palette || 'colour-light' });
    console.log(`${cut}: ${info.duration} s, ${info.beats.length} beats, warnings: ${JSON.stringify(info.warnings)}`);
    const n = +(a.frames || 120), times = [];
    let worst = 0;
    for (let i = 0; i < n; i++) { const t = info.duration * ((i * .618034) % 1); const t0 = performance.now(); try { await g.render(t); } catch (e) { console.log(`  frame ${t.toFixed(2)} threw: ${e.stack.split('\n').slice(0, 4).join(' | ')}`); process.exitCode = 1; break; } const d = performance.now() - t0; times.push(d); worst = Math.max(worst, d); }
    times.sort((x, y) => x - y);
    if (times.length) console.log(`  ${times.length} frames, p50 ${times[times.length >> 1].toFixed(1)} ms, p95 ${times[Math.floor(times.length * .95)].toFixed(1)} ms, max ${worst.toFixed(1)} ms`);
  }
}
