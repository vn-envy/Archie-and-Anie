// node tools/mix.mjs <run dir> --cut long|short|x [--stems]
// The soundtrack for one cut, from the same timeline as its frames: the synthesized story cues (kit/sound/story-synth.ts)
// and the kit's synthesized music bed (kit/sound/bed.ts), ducked under the cues, rendered offline in the page
// (OfflineAudioContext, 48 kHz stereo), then loudness-normalised to -14 LUFS integrated (true peak <= -2 dBTP) with
// ffmpeg's two-pass loudnorm. Never the Envato sprite, never downloaded music. Writes <run dir>/<cut>/mix.wav.
// --stems also writes cues.wav and bed.wav (to check the balance).
import fs from 'node:fs';
import path from 'node:path';
import { args, chromium, openPage, readJSON, ffmpeg, log } from './lib.mjs';
import { buildScene } from './build.mjs';

export const LOUD = { I: -14, TP: -2, LRA: 11 };   // -2 dBTP in the WAV leaves room for the AAC encoder's overshoot (QA wants <= -1 in the MP4)
function wav(file, pcm, rate = 48000) {
  const h = Buffer.alloc(44), n = pcm.length;
  h.write('RIFF', 0); h.writeUInt32LE(36 + n, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(n, 40);
  fs.writeFileSync(file, Buffer.concat([h, pcm]));
}
async function renderStem(p, stems) {
  const r = await p.evaluate(s => window.renderSound({ stems: s }), stems);
  const parts = [];
  for (let i = 0; ; i++) { const b64 = await p.evaluate(k => window.soundChunk(k, 20), i); if (!b64) break; parts.push(Buffer.from(b64, 'base64')); }
  return { pcm: Buffer.concat(parts), ...r };
}
/** integrated loudness, true peak and loudness range of a file (ffmpeg ebur128) */
export function loudness(file) {
  const e = ffmpeg(['-nostats', '-i', file, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-'], { allowFail: true });   // -vn: never decode the picture to measure the sound
  const I = /I:\s+(-?[\d.]+) LUFS/.exec(e.slice(e.lastIndexOf('Summary'))), TP = /Peak:\s+(-?[\d.]+) dBFS/.exec(e.slice(e.lastIndexOf('Summary'))), LRA = /LRA:\s+(-?[\d.]+) LU/.exec(e.slice(e.lastIndexOf('Summary')));
  return { I: I ? +I[1] : NaN, TP: TP ? +TP[1] : NaN, LRA: LRA ? +LRA[1] : NaN };
}
export function normalise(src, dst) {
  const e = ffmpeg(['-nostats', '-i', src, '-af', `loudnorm=I=${LOUD.I}:TP=${LOUD.TP}:LRA=${LOUD.LRA}:print_format=json`, '-f', 'null', '-'], { allowFail: true });
  const j = JSON.parse(e.slice(e.lastIndexOf('{'), e.lastIndexOf('}') + 1));
  ffmpeg(['-y', '-i', src, '-af', `loudnorm=I=${LOUD.I}:TP=${LOUD.TP}:LRA=${LOUD.LRA}:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', dst]);
  return { before: { I: +j.input_i, TP: +j.input_tp, LRA: +j.input_lra }, after: loudness(dst) };
}

export async function mixCut(dir, cut, o = {}) {
  const info = readJSON(path.join(dir, 'timeline.json'));
  if (!o.noBuild) await buildScene(info.slug);
  const b = await chromium(), t0 = Date.now();
  try {
    const [p] = await openPage(b, info.slug, cut, info.palette);
    const raw = path.join(dir, 'mix-raw.wav'), out = path.join(dir, 'mix.wav');
    const m = await renderStem(p, 'mix'); wav(raw, m.pcm);
    if (o.stems) for (const s of ['cues', 'bed']) { const r = await renderStem(p, s); wav(path.join(dir, `${s}.wav`), r.pcm); }
    const n = normalise(raw, out);
    fs.rmSync(raw, { force: true });
    const secs = (Date.now() - t0) / 1000;
    log(`  ${info.slug} ${cut}: mix ${m.seconds.toFixed(1)} s, ${info.cues.length} cues, ${n.before.I.toFixed(1)} -> ${n.after.I.toFixed(1)} LUFS (TP ${n.after.TP.toFixed(1)} dBTP) in ${secs.toFixed(0)} s`);
    return { file: out, seconds: m.seconds, loud: n.after, before: n.before, renderSecs: secs };
  } finally { await b.close(); }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args();
  if (!a._[0] || !a.cut) { console.error('usage: node tools/mix.mjs <run dir> --cut long|short|x [--stems]'); process.exit(2); }
  const dir = path.resolve(a._[0], fs.existsSync(path.join(a._[0], a.cut, 'timeline.json')) ? a.cut : '.');
  await mixCut(dir, a.cut, { stems: !!a.stems });
}
