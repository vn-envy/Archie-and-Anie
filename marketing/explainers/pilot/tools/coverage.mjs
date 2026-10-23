// Single-use lines (S, split plan C.5): V8 precise coverage of kit/spec/** over every spec given.
//   node pilot/tools/coverage.mjs pilot/specs/*.spec.json [--since <git ref>] [--frames 240] [--out file.json]
// For each spec, in a fresh vm with its own coverage run: compile it, build its long, short and lesson timelines (both
// aspects) and draw --frames frames of each at golden-ratio times, so the setup, draw and overlay paths run. The bundle
// carries an inline source map; every executed range is mapped back to its kit/spec source line. A line is executed by a
// spec when any code on it ran at least once. It prints, per file, the executable lines, the lines each spec ran, and
// the lines only one spec ran. With --since, S counts only lines added after that ref (git diff), as C.5 defines it:
// "kit/spec/** lines added after pilot-grammar-v0 that only one topic's spec executes".
// With --format, both sides are first run through one fixed formatter (TypeScript's own printer, comments dropped: one
// statement a line, every block opened), the formatted HEAD is what runs, and S counts the formatted lines added since
// the ref: a reading of S that does not depend on how densely the code was written (the 23 Oct review, gates 1).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import inspector from 'node:inspector';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { args, bundle, PILOT, KIT, REPO, OUT } from './lib.mjs';

/** the fixed formatter: TypeScript's printer (the kit's own typescript), comments dropped */
export function formatTs(src) {
  const ts = createRequire(path.join(KIT, 'node_modules/'))('typescript');
  return ts.createPrinter({ newLine: ts.NewLineKind.LineFeed, removeComments: true }).printFile(ts.createSourceFile('x.ts', src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS));
}
const SPEC_FILES = ['kit/spec/spec.ts', 'kit/spec/compile.ts'];
/** a formatted copy of kit/spec at HEAD (and of the ref, for the diff) under out/.build/pilot-fmt, kit/src linked */
function formatted(since) {
  const root = path.join(OUT, '.build', 'pilot-fmt'), base = path.join(root, 'base');
  fs.rmSync(root, { recursive: true, force: true }); fs.mkdirSync(path.join(root, 'kit/spec'), { recursive: true }); fs.mkdirSync(path.join(root, 'pilot')); fs.mkdirSync(path.join(base, 'kit/spec'), { recursive: true });
  fs.symlinkSync(path.join(KIT, 'kit/src'), path.join(root, 'kit/src'));
  for (const f of SPEC_FILES) {
    fs.writeFileSync(path.join(root, f), formatTs(fs.readFileSync(path.join(KIT, f), 'utf8')));
    fs.writeFileSync(path.join(base, f), formatTs(execFileSync('git', ['-C', REPO, 'show', `${since}:marketing/explainers/${f}`], { encoding: 'utf8', maxBuffer: 1 << 26 })));
  }
  return { root, base };
}

/* ---- source maps: decode esbuild's inline map (base64 VLQ) ---- */
const B64 = Object.fromEntries([...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'].map((c, i) => [c, i]));
function vlq(s) { const out = []; let v = 0, sh = 0; for (const ch of s) { const d = B64[ch]; v += (d & 31) << sh; if (d & 32) sh += 5; else { out.push(v & 1 ? -(v >> 1) : v >> 1); v = 0; sh = 0; } } return out; }
function decodeMap(map) {
  const segs = []; let src = 0, sl = 0, sc = 0;
  map.mappings.split(';').forEach((line, gl) => { let gc = 0; if (!line) return; for (const seg of line.split(',')) { const f = vlq(seg); gc += f[0]; if (f.length >= 4) { src += f[1]; sl += f[2]; sc += f[3]; segs.push({ gl, gc, src, sl }); } } });
  return segs;
}
const lineStarts = s => { const o = [0]; for (let i = 0; i < s.length; i++) if (s[i] === '\n') o.push(i + 1); return o; };
/** the count at a byte offset: the innermost block range (of all functions) that contains it */
function countAt(fns, off) {
  let best = null;
  for (const f of fns) for (const r of f.ranges) if (r.startOffset <= off && off < r.endOffset && (!best || r.endOffset - r.startOffset <= best.endOffset - best.startOffset)) best = r;
  return best ? best.count : 0;
}
async function covered(js, segs, sources, specFile, frames) {
  const session = new inspector.Session(); session.connect();
  const post = (m, p = {}) => new Promise((res, rej) => session.post(m, p, (e, r) => (e ? rej(e) : res(r))));
  await post('Profiler.enable'); await post('Profiler.startPreciseCoverage', { callCount: true, detailed: true });
  const ctx = { font: '', measureText(t) { const m = /(\d+(?:\.\d+)?)px\s+(.*)$/.exec(this.font) || [0, 16, '']; return { width: [...t].length * +m[1] * (/Mono/.test(m[2]) ? .6 : .52) }; } };
  const stage = { style: {}, innerHTML: '' };
  const g = { console, TextEncoder, URL, setTimeout, navigator: { webdriver: true }, location: { search: '?still' }, performance,
    document: { createElement: () => ({ getContext: () => ctx }), getElementById: () => stage, documentElement: { style: {} }, fonts: { load: async () => [], ready: Promise.resolve() } }, URLSearchParams, requestAnimationFrame: () => 0 };
  g.window = g; g.globalThis = g; g.self = g; vm.createContext(g);
  vm.runInContext(fs.readFileSync(path.join(REPO, 'assets/isometry/source/isogen.js'), 'utf8'), g);
  const url = 'pilot-coverage-' + path.basename(specFile) + '.js';
  new vm.Script(js, { filename: url }).runInContext(g);
  const spec = JSON.parse(fs.readFileSync(specFile, 'utf8'));
  // the page: the kit cuts, then the lesson cut in both aspects (mounted as the runtime's long and short)
  for (const set of ['kit', 'lesson']) {
    g.PILOT.mount(spec, set);
    for (const cut of ['long', 'short']) {
      const info = await g.load({ cut, palette: 'colour-light' });
      for (let i = 0; i < frames; i++) await g.render(info.duration * ((i * .618034) % 1));
    }
  }
  const { result } = await post('Profiler.takePreciseCoverage'); await post('Profiler.stopPreciseCoverage'); session.disconnect();
  const sc = result.find(r => r.url.endsWith(url)); if (!sc) throw new Error('no coverage for the bundle');
  const starts = lineStarts(js), ran = new Map(), all = new Map();
  for (const s of segs) {
    const file = sources[s.src]; if (!file) continue;
    const key = s.sl + 1, off = starts[s.gl] + s.gc;
    (all.get(file) || all.set(file, new Set()).get(file)).add(key);
    if (countAt(sc.functions, off) > 0) (ran.get(file) || ran.set(file, new Set()).get(file)).add(key);
  }
  return { ran, all };
}
export async function coverage(specFiles, o = {}) {
  const entry = `import * as K from '../kit/src';\nimport { compileSpec } from '../kit/spec/compile';\n` +
    `(globalThis as any).PILOT = { mount(spec: unknown, set: string) { const c = compileSpec(spec); K.mount(c.world, set === 'lesson' ? { long: c.lesson.h, short: c.lesson.v } : { long: c.long, short: c.short }); } };\n`;
  const F = o.format ? formatted(o.since) : null, home = F ? F.root : KIT;
  const { js } = await bundle(entry, F ? path.join(F.root, 'pilot') : PILOT, { sourcemap: true });
  const map = JSON.parse(Buffer.from(js.slice(js.lastIndexOf('base64,') + 7).trim(), 'base64').toString('utf8'));
  const segs = decodeMap(map), mine = /kit\/spec\/[^/]+\.ts$/;
  // esbuild names the sources relative to the working directory (the kit folder, as env-pilot.sh runs every tool)
  const sources = map.sources.map(s => { const abs = path.resolve(process.cwd(), s); return mine.test(abs) ? path.relative(home, abs) : null; });
  const per = {}; let allLines = null;
  for (const f of specFiles) { const r = await covered(js, segs, sources, f, +(o.frames || 240)); per[path.basename(f)] = r.ran; allLines = r.all; }
  // lines added since a ref (C.5's S counts only those)
  let added = null;
  if (o.since) {
    added = new Map();
    // --format: the formatted ref against the formatted HEAD (git diff --no-index exits 1 when they differ)
    const diff = F ? SPEC_FILES.map(f => { try { return execFileSync('git', ['diff', '--no-index', '-U0', path.join(F.base, f), path.join(F.root, f)], { encoding: 'utf8', maxBuffer: 1 << 26 }); } catch (e) { return e.stdout.replace(/^\+\+\+ b?\/?.*$/m, `+++ b/marketing/explainers/${f}`); } }).join('\n')
      : execFileSync('git', ['-C', REPO, 'diff', '-U0', o.since, '--', 'marketing/explainers/kit/spec'], { encoding: 'utf8' });
    let file = null;
    for (const l of diff.split('\n')) {
      const fm = /^\+\+\+ b\/marketing\/explainers\/(.*)$/.exec(l); if (fm) { file = fm[1]; added.set(file, new Set()); continue; }
      const hm = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(l); if (hm && file) { const a = +hm[1], n = hm[2] === undefined ? 1 : +hm[2]; for (let i = 0; i < n; i++) added.get(file).add(a + i); }
    }
  }
  const out = { specs: specFiles.map(f => path.basename(f)), since: o.since || null, formatted: !!F, files: {} };
  for (const [file, lines] of allLines) {
    const row = { executable: lines.size, ran: {}, only: {}, unused: 0 };
    const counted = l => !added || (added.get(file) && added.get(file).has(l));
    for (const s of out.specs) row.ran[s] = per[s].get(file)?.size || 0;
    for (const l of lines) {
      const who = out.specs.filter(s => per[s].get(file)?.has(l));
      if (!who.length) row.unused++;
      else if (who.length === 1 && counted(l)) (row.only[who[0]] = row.only[who[0]] || []).push(l);
    }
    for (const s of Object.keys(row.only)) row.only[s] = { n: row.only[s].length, lines: row.only[s] };
    out.files[file] = row;
  }
  return out;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args(), r = await coverage(a._, { since: a.since, frames: a.frames, format: !!a.format });
  if (a.format && !a.since) throw new Error('--format needs --since <ref>');
  for (const [f, row] of Object.entries(r.files)) {
    console.log(`${f}: ${row.executable} executable lines, ${row.unused} run by no spec`);
    for (const s of r.specs) console.log(`  ${s.padEnd(22)} ran ${row.ran[s]}, only this spec${r.since ? ` (added since ${r.since})` : ''}: ${row.only[s]?.n || 0}`);
  }
  if (a.out) fs.writeFileSync(a.out, JSON.stringify(r, null, 1) + '\n');
}
