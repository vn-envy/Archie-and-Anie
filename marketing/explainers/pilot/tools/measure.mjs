// Frame-build time and bundle size of a compiled spec beside its reference, with the vendored probe (C.3's method:
// Node, measureText stubbed at 0.52 em a character, 400 frames per cut at golden-ratio times, after 30 warm frames).
//   node pilot/tools/measure.mjs --spec <file> --ref <slug> [--samples 400] [--out file.json]
// It builds each page's bundle (plain, minified, metafile) into out/.build/probe-*/ and runs pilot/tools/probe/probe.mjs
// on it for the long and short cuts (and the spec's lesson cut in both aspects). Run it through p3-tools/heavy.sh.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { args, bundle, refEntry, specEntry, OUT, PILOT, REFS, REPO } from './lib.mjs';

async function prebuilt(name, entry, dir) {
  const d = path.join(OUT, '.build', 'probe-' + name); fs.mkdirSync(d, { recursive: true });
  const a = await bundle(entry, dir), b = await bundle(entry, dir, { minify: true });
  fs.writeFileSync(path.join(d, 'bundle.js'), a.js); fs.writeFileSync(path.join(d, 'bundle.min.js'), b.js); fs.writeFileSync(path.join(d, 'bundle.meta.json'), JSON.stringify(b.meta));
  return path.join(d, 'bundle.js');
}
function probe(js, cut, samples) {
  const r = spawnSync(process.execPath, [path.join(PILOT, 'tools/probe/probe.mjs'), REPO, js, cut, String(samples)], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`probe failed on ${js} ${cut}:\n${r.stderr}`);
  return JSON.parse(r.stdout.trim().split('\n').pop());
}
const pick = r => ({ duration_s: r.duration_s, frame_ms_p50: r.frame_ms_p50, frame_ms_p95: r.frame_ms_p95, frame_ms_max: r.frame_ms_max, bundle_min_gz_kb: r.bundle_min_gz_kb, kit_min_kb: r.kit_min_kb, topic_min_kb: r.topic_min_kb, svg_kb_p95: r.svg_kb_p95 });
export async function measure(specFile, slug, samples = 400) {
  const spec = JSON.parse(fs.readFileSync(specFile, 'utf8')), out = { spec: path.basename(specFile), ref: slug, samples, method: 'pilot/tools/probe/probe.mjs (Node, measureText stub 0.52 em)' };
  const rjs = await prebuilt('ref-' + slug, refEntry(), path.join(REFS, slug));
  const sjs = await prebuilt('spec-' + spec.id, specEntry(path.resolve(specFile), 'kit'), PILOT);
  const ljs = await prebuilt('spec-' + spec.id + '-lesson', specEntry(path.resolve(specFile), 'lesson'), PILOT);
  for (const cut of ['long', 'short']) { out['ref-' + cut] = pick(probe(rjs, cut, samples)); out['spec-' + cut] = pick(probe(sjs, cut, samples)); out['lesson-' + (cut === 'long' ? '16x9' : '9x16')] = pick(probe(ljs, cut, samples)); }
  return out;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args(), r = await measure(a.spec, a.ref, +(a.samples || 400));
  const txt = JSON.stringify(r, null, 1) + '\n';
  if (a.out) fs.writeFileSync(a.out, txt); process.stdout.write(txt);
}
