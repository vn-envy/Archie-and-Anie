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
/** what QA wants from the soundtrack's balance: no sub-bass drone, and a level that moves with the story */
export const BED_LIMITS = { bassFrac: .35, rangeDb: 6 };
/** in-place radix-2 FFT (re, im of length 2^k) */
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const p = i + k, q = p + len / 2, xr = re[q] * cr - im[q] * ci, xi = re[q] * ci + im[q] * cr;
        re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}
/** the soundtrack's balance, from any media file (decoded by ffmpeg to 48 kHz mono): the share of energy per band
 *  (mean over ~0.68 s windows, 20 Hz-16 kHz), and the RMS level of 100 ms windows (p5, p50, p95, dBFS) */
export function audioStats(file) {
  const raw = path.join(path.dirname(file), `.stats-${process.pid}.pcm`);
  ffmpeg(['-y', '-loglevel', 'error', '-i', file, '-vn', '-ac', '1', '-ar', '48000', '-f', 's16le', raw]);
  const buf = fs.readFileSync(raw); fs.rmSync(raw, { force: true });
  const x = new Float32Array(buf.length >> 1); for (let i = 0; i < x.length; i++) x[i] = buf.readInt16LE(i * 2) / 32768;
  const SR = 48000, N = 32768, bands = [[20, 120], [120, 500], [500, 2000], [2000, 6000], [6000, 16000]], hann = new Float32Array(N);
  for (let i = 0; i < N; i++) hann[i] = .5 - .5 * Math.cos(2 * Math.PI * i / (N - 1));
  const frac = bands.map(() => 0); let wins = 0;
  for (let s0 = 0; s0 + N <= x.length; s0 += N) {
    const re = new Float64Array(N), im = new Float64Array(N);
    for (let i = 0; i < N; i++) re[i] = x[s0 + i] * hann[i];
    fft(re, im);
    const e = bands.map(() => 0);
    for (let k = 1; k < N / 2; k++) { const f = k * SR / N, p = re[k] * re[k] + im[k] * im[k]; bands.forEach(([a, b], j) => { if (f >= a && f < b) e[j] += p; }); }
    const tot = e.reduce((p, q) => p + q, 0); if (tot <= 1e-9) continue;
    e.forEach((v, j) => { frac[j] += v / tot; }); wins++;
  }
  const H = SR / 10, rms = [];
  for (let s0 = 0; s0 + H <= x.length; s0 += H) { let a = 0; for (let i = s0; i < s0 + H; i++) a += x[i] * x[i]; rms.push(10 * Math.log10(a / H + 1e-12)); }
  rms.sort((p, q) => p - q);
  const pct = q => rms[Math.min(rms.length - 1, Math.floor(q * rms.length))];
  const F = frac.map(v => +(v / Math.max(1, wins)).toFixed(3));
  return { bands: Object.fromEntries(bands.map(([a, b], j) => [`${a}-${b}`, F[j]])), bassFrac: F[0], rms: { p5: +pct(.05).toFixed(1), p50: +pct(.5).toFixed(1), p95: +pct(.95).toFixed(1) }, rangeDb: +(pct(.95) - pct(.05)).toFixed(1) };
}
/** the sample-peak ceiling after loudness normalisation (-4 dBFS): synthesized transients (the word ticks, arrive and
 *  depart) overshoot by 1-2 dB in AAC, so the WAV keeps that room and the MP4 lands at or under -1 dBTP */
export const PEAK_CEILING = 0.63;
export function normalise(src, dst) {
  const e = ffmpeg(['-nostats', '-i', src, '-af', `loudnorm=I=${LOUD.I}:TP=${LOUD.TP}:LRA=${LOUD.LRA}:print_format=json`, '-f', 'null', '-'], { allowFail: true });
  const j = JSON.parse(e.slice(e.lastIndexOf('{'), e.lastIndexOf('}') + 1));
  const ln = `loudnorm=I=${LOUD.I}:TP=${LOUD.TP}:LRA=${LOUD.LRA}:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`;
  // loudnorm works at 192 kHz inside: back to 48 kHz, then the peak limiter (it costs a few tenths of a dB of loudness)
  ffmpeg(['-y', '-i', src, '-af', `${ln},aresample=48000,alimiter=limit=${PEAK_CEILING}:attack=0.5:release=40:level=disabled`, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', dst]);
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
    const st = audioStats(out), secs = (Date.now() - t0) / 1000;
    log(`  ${info.slug} ${cut}: mix ${m.seconds.toFixed(1)} s, ${info.cues.length} cues, ${n.before.I.toFixed(1)} -> ${n.after.I.toFixed(1)} LUFS (TP ${n.after.TP.toFixed(1)} dBTP), 20-120 Hz ${(st.bassFrac * 100).toFixed(0)} % of the energy, RMS p5-p95 ${st.rangeDb} dB, in ${secs.toFixed(0)} s`);
    if (st.bassFrac >= BED_LIMITS.bassFrac || st.rangeDb < BED_LIMITS.rangeDb) log(`  ! the bed is off its limits (20-120 Hz < ${BED_LIMITS.bassFrac * 100} %, range >= ${BED_LIMITS.rangeDb} dB): QA will fail`);
    return { file: out, seconds: m.seconds, loud: n.after, before: n.before, stats: st, renderSecs: secs };
  } finally { await b.close(); }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args();
  if (!a._[0] || !a.cut) { console.error('usage: node tools/mix.mjs <run dir> --cut long|short|x [--stems]'); process.exit(2); }
  const dir = path.resolve(a._[0], fs.existsSync(path.join(a._[0], a.cut, 'timeline.json')) ? a.cut : '.');
  await mixCut(dir, a.cut, { stems: !!a.stems });
}
