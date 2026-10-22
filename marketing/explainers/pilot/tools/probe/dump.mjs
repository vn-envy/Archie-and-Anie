// Vendored for the scene pilot (split plan S11) from scratchpad split-scene/tools/dump.mjs (2026-10-21 09:49 UTC, sha256 d6d9d824424f2b006f7ae9a0e49c09d176d430fd6219d46d1605ecd173aebd6d),
// the scene reader's read-only probe of 21 Oct. Changes from the source are marked PILOT.
// dump N consecutive frames (30 fps) of a cut as SVG strings into one JSON file
import { build } from 'esbuild';   // PILOT: the kit's own esbuild (marketing/explainers/node_modules)
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const [W, dirRel, cutName, from, count, out] = process.argv.slice(2);
const KIT = path.join(W, 'marketing/explainers'), dir = path.join(KIT, dirRel);
const entry = `import * as K from '${path.relative(dir, path.join(KIT, 'kit/src'))}';\nimport world from './world';\nimport long from './long';\nimport short from './short';\nK.mount(world, { long, short });\n`;
const r = await build({ stdin: { contents: entry, resolveDir: dir, sourcefile: 'e.ts', loader: 'ts' }, bundle: true, format: 'iife', target: 'es2020', write: false, logLevel: 'silent' });
const ctx = { font: '', measureText(t) { const m = /(\d+(?:\.\d+)?)px\s+(.*)$/.exec(this.font) || [0, 16, '']; const em = /Mono/.test(m[2]) ? .6 : .52; return { width: [...t].length * +m[1] * em }; } };
const stage = { style: {}, innerHTML: '' };
const g = { console, Math, JSON, Date, Intl, Promise, Set, Map, WeakMap, Array, Object, Number, String, Symbol, Error, RegExp, Uint8Array, Float32Array, Float64Array, Int16Array, ArrayBuffer, isFinite, parseFloat, parseInt, setTimeout, navigator: { webdriver: true }, location: { search: '?still' }, performance,
  document: { createElement: () => ({ getContext: () => ctx }), getElementById: () => stage, documentElement: { style: {} }, fonts: { load: async () => [], ready: Promise.resolve() } }, URLSearchParams, requestAnimationFrame: () => 0 };
g.window = g; g.globalThis = g; vm.createContext(g);
vm.runInContext(fs.readFileSync(path.join(W, 'assets/isometry/source/isogen.js'), 'utf8'), g); vm.runInContext(r.outputFiles[0].text, g);
const info = await g.load({ cut: cutName, palette: 'colour-dark' });
const frames = []; for (let i = 0; i < +count; i++) frames.push(g.frameSVG(+from + i / 30));
fs.writeFileSync(out, JSON.stringify({ w: info.aspect === '16x9' ? 1920 : 1080, h: info.aspect === '16x9' ? 1080 : 1920, frames }));
console.log('wrote', frames.length, 'frames', (fs.statSync(out).size / 1048576).toFixed(1), 'MB');
