// Vendored for the scene pilot (split plan S11) from scratchpad split-scene/tools/probe.mjs (2026-10-21 09:48 UTC, sha256 d352c49eb9855eea289ab8c4d9f7e49e37648f07cffce5fdad6a63d9acc1fa79),
// the scene reader's read-only probe of 21 Oct. Changes from the source are marked PILOT.
// Probe: bundle a kit topic, run it in Node with a canvas-measure stub, time frameSVG(t) and measure sizes.
import { build } from 'esbuild';   // PILOT: the kit's own esbuild (marketing/explainers/node_modules)
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import zlib from 'node:zlib';
const [W, dirRel, cutName, samples = '400'] = process.argv.slice(2);
const KIT = path.join(W, 'marketing/explainers');
const dir = path.join(KIT, dirRel);
const entry = `import * as K from '${path.relative(dir, path.join(KIT, 'kit/src'))}';\nimport world from './world';\nimport long from './long';\nimport short from './short';\nK.mount(world, { long, short });\n`;
const mk = minify => build({ stdin: { contents: entry, resolveDir: dir, sourcefile: 'e.ts', loader: 'ts' }, bundle: true, format: 'iife', target: 'es2020', write: false, logLevel: 'silent', minify, legalComments: 'none', metafile: true });
// PILOT: dirRel may name a prebuilt bundle (<name>.js and <name>.min.js, from pilot/tools/lib.mjs bundle) for a
// compiled spec or a reference in pilot/refs; then nothing is built here and the metafile split is read from <name>.meta.json
const pre = dirRel.endsWith('.js'), r = pre ? null : await mk(false), rm = pre ? null : await mk(true);
const js = pre ? fs.readFileSync(dirRel, 'utf8') : r.outputFiles[0].text, jsm = pre ? fs.readFileSync(dirRel.replace(/\.js$/, '.min.js'), 'utf8') : rm.outputFiles[0].text;
const gz = s => zlib.gzipSync(Buffer.from(s), { level: 9 }).length;
// bytes per input: kit vs topic (minified share from the metafile of the minified build)
const mf = pre ? JSON.parse(fs.readFileSync(dirRel.replace(/\.js$/, '.meta.json'), 'utf8')) : rm.metafile;   // PILOT
const ins = mf.outputs[Object.keys(mf.outputs)[0]].inputs;
let kitB = 0, topicB = 0; for (const [f, v] of Object.entries(ins)) { if (f.includes('kit/src') || f.includes('kit/sound')) kitB += v.bytesInOutput; else topicB += v.bytesInOutput; }   // PILOT: kit/spec (the grammar) and zod count on the topic's side
const isogen = fs.readFileSync(path.join(W, 'assets/isometry/source/isogen.js'), 'utf8');
// a minimal page: canvas measure approximated (0.55 em per char; mono 0.6 em)
const ctx = { font: '', measureText(t) { const m = /(\d+(?:\.\d+)?)px\s+(.*)$/.exec(this.font) || [0, 16, '']; const em = /Mono/.test(m[2]) ? .6 : .52; return { width: [...t].length * +m[1] * em }; } };
const stage = { style: {}, innerHTML: '' };
const g = { console, Math, JSON, Date, Intl, Promise, Set, Map, WeakMap, Array, Object, Number, String, Symbol, Error, RegExp, Uint8Array, Float32Array, Float64Array, Int16Array, ArrayBuffer, isFinite, parseFloat, parseInt, setTimeout, TextEncoder, URL,   // PILOT: a compiled spec measures its bytes and checks its source URLs
  navigator: { webdriver: true }, location: { search: '?still' }, performance,
  document: { createElement: () => ({ getContext: () => ctx }), getElementById: () => stage, documentElement: { style: {} }, fonts: { load: async () => [], ready: Promise.resolve() } },
  URLSearchParams, requestAnimationFrame: () => 0 };
g.window = g; g.globalThis = g; g.self = g;
vm.createContext(g);
vm.runInContext(isogen, g); vm.runInContext(js, g);
const info = await g.load({ cut: cutName, palette: 'colour-dark' });
const D = info.duration, n = +samples;
const times = [], sizes = [];
for (let i = 0; i < 30; i++) g.frameSVG(D * i / 30);           // warm
for (let i = 0; i < n; i++) { const t = D * ((i * 0.618034) % 1); const t0 = performance.now(); const s = g.frameSVG(t); times.push(performance.now() - t0); sizes.push(s.length); }
times.sort((a, b) => a - b); sizes.sort((a, b) => a - b);
const q = (a, p) => a[Math.min(a.length - 1, Math.floor(p * a.length))];
const beats = info.beats.length, texts = (info.events || info.texts || []).length;
console.log(JSON.stringify({ topic: dirRel, cut: cutName, aspect: info.aspect, duration_s: +D.toFixed(1), beats,
  bundle_kb: +(js.length / 1024).toFixed(1), bundle_min_kb: +(jsm.length / 1024).toFixed(1), bundle_min_gz_kb: +(gz(jsm) / 1024).toFixed(1), kit_min_kb: +(kitB / 1024).toFixed(1), topic_min_kb: +(topicB / 1024).toFixed(1), isogen_gz_kb: +(gz(isogen) / 1024).toFixed(1),
  frame_ms_p50: +q(times, .5).toFixed(2), frame_ms_p95: +q(times, .95).toFixed(2), frame_ms_max: +times[times.length - 1].toFixed(2), svg_kb_p50: +(q(sizes, .5) / 1024).toFixed(1), svg_kb_p95: +(q(sizes, .95) / 1024).toFixed(1) }));
