// node tools/stills.mjs <slug> --cut long|short|x --palette <name> [--times 3,12.5] [--beats] [--every 2 --from 0:40 --to 1:10] [--out dir]
// (--at is the same as --times; with none of --times, --every, the default is --beats)
// Renders full-size PNG stills straight from the page (no video needed), to look at frames while writing a cut:
//   --times t1,t2       those times
//   --beats             every beat at three moments: its caption just up, mid-hold, and just before it leaves
//   --every s           one still every s seconds over [--from, --to] (watch the pacing across a chapter)
// Files: <out>/<cut>-<palette>-t<time>.png (default out: out/stills/<slug>/)
import fs from 'node:fs';
import path from 'node:path';
import { args, chromium, openPage, OUT, log, isMain } from './lib.mjs';
import { buildScene } from './build.mjs';

export async function stills(slug, cut, palette, times, o = {}) {
  if (!o.noBuild) await buildScene(slug);
  const out = o.out || path.join(OUT, 'stills', slug);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium(), files = [];
  try {
    const [p, info] = await openPage(b, slug, cut, palette);
    const T = (typeof times === 'function' ? times(info) : times).filter(t => t >= 0 && t <= info.duration);
    for (const t of T) {
      const r = await p.evaluate(t2 => window.render(t2), t);
      const f = path.join(out, `${cut}-${palette}-t${t.toFixed(2)}.png`);
      await p.screenshot({ path: f });
      files.push({ t, file: f, texts: r.texts, cam: r.cam });
    }
    if (p._errors.length) throw new Error('page errors: ' + p._errors.join(' | '));
    return { info, files };
  } finally { await b.close(); }
}
/** seconds from "75", "75.5" or "1:15" (chapters.txt gives m:ss) */
export const secs = v => { const s = String(v).trim(), m = /^(\d+):(\d{1,2}(?:\.\d+)?)$/.exec(s); return m ? +m[1] * 60 + +m[2] : Number(s); };
export const beatMoments = info => info.beats.flatMap(b => b.text ? [b.textAt + .6, (b.textAt + b.readEnd) / 2, b.readEnd - .15] : [b.a + 1.5]);

if (isMain(import.meta.url)) {
  const a = args();
  if (!a._[0] || !a.cut) { console.error('usage: node tools/stills.mjs <slug> --cut long|short|x --palette <name> [--times ..|--beats|--every s]'); process.exit(2); }
  let times;
  const known = new Set(['_', 'cut', 'palette', 'times', 'at', 'beats', 'every', 'from', 'to', 'out']);
  const unknown = Object.keys(a).filter(k => !known.has(k));
  if (unknown.length) { console.error(`unknown option ${unknown.map(k => '--' + k).join(', ')}: use --times t1,t2 | --beats | --every s [--from t --to t] | --out dir`); process.exit(2); }
  if (a.at !== undefined && a.times === undefined) a.times = a.at;
  if (a.times) times = String(a.times).split(',').map(secs);
  else if (a.every) {
    const s = Number(a.every), from = secs(a.from ?? 0), to = a.to === undefined ? null : secs(a.to);
    if (!(s > 0) || Number.isNaN(from) || Number.isNaN(to ?? 0)) { console.error('--every needs seconds; --from / --to take seconds or m:ss (e.g. 1:59)'); process.exit(2); }
    times = info => { const out = []; for (let t = from; t <= (to ?? info.duration); t += s) out.push(+t.toFixed(2)); return out; };
  }
  else times = beatMoments;
  const r = await stills(a._[0], a.cut, a.palette || 'colour-light', times, { out: a.out });
  if (!r.files.length) { console.error(`no stills: the times asked for are outside the cut (0-${r.info.duration.toFixed(1)} s)`); process.exit(1); }
  r.files.forEach(f => log(f.file, `cam ${f.cam.toFixed(1)} px/s`, f.texts.map(x => x.id).join(' | ')));
}
