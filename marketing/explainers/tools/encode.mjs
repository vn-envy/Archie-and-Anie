// node tools/encode.mjs <run dir> --cut long|short|x
// The platform file for one cut: the picture frames.mjs encoded (H.264 High, yuv420p, closed GOP, copied as is) and
// the -14 LUFS mix (AAC-LC 192 kb/s, 48 kHz stereo), with the moov atom first (+faststart) for streaming uploads.
// Writes <run dir>/<slug>-youtube-16x9.mp4 (long), <slug>-vertical-9x16.mp4 (short) or <slug>-x-9x16.mp4 (X trim).
import fs from 'node:fs';
import path from 'node:path';
import { args, readJSON, ffmpeg, probe, isFaststart, log, CUTS } from './lib.mjs';

export function encodeCut(dir, cut) {
  const info = readJSON(path.join(dir, 'timeline.json'));
  const video = path.join(dir, 'video.mp4'), mix = path.join(dir, 'mix.wav');
  for (const f of [video, mix]) if (!fs.existsSync(f)) throw new Error(`missing ${f}: run frames.mjs and mix.mjs first`);
  const file = path.join(path.dirname(dir), `${info.slug}-${CUTS[cut].file}.mp4`);
  ffmpeg(['-y', '-loglevel', 'error', '-i', video, '-i', mix, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
    '-t', String(info.duration), '-movflags', '+faststart', '-metadata', `title=${info.title}`, file]);
  const pr = probe(file);
  log(`  ${path.basename(file)}: ${pr.width}x${pr.height} ${pr.vcodec} ${pr.profile} ${pr.pix} ${pr.fps} fps, ${pr.acodec} ${pr.rate} Hz, ${pr.duration.toFixed(2)} s, ${(fs.statSync(file).size / 1e6).toFixed(1)} MB, faststart ${isFaststart(file)}`);
  return { file, probe: pr, bytes: fs.statSync(file).size };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args();
  if (!a._[0] || !a.cut) { console.error('usage: node tools/encode.mjs <run dir> --cut long|short|x'); process.exit(2); }
  const dir = path.resolve(a._[0], fs.existsSync(path.join(a._[0], a.cut, 'timeline.json')) ? a.cut : '.');
  encodeCut(dir, a.cut);
}
