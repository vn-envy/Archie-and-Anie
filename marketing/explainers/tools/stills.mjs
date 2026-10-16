// node tools/stills.mjs <slug> --cut long|short|x --palette <name> [--times 3,12.5] [--beats] [--every 2 --from 40 --to 70] [--out dir]
// Renders full-size PNG stills straight from the page (no video needed), to look at frames while writing a cut:
//   --times t1,t2       those times
//   --beats             every beat at three moments: its caption just up, mid-hold, and just before it leaves
//   --every s           one still every s seconds over [--from, --to] (watch the pacing across a chapter)
// Files: <out>/<cut>-<palette>-t<time>.png (default out: out/stills/<slug>/)
import fs from 'node:fs';
import path from 'node:path';
import { args, chromium, openPage, OUT, log } from './lib.mjs';
import { buildScene } from './build.mjs';

export async function stills(slug, cut, palette, times, o = {}) {
  if (!o.noBuild) await buildScene(slug);
  const out = o.out || path.join(OUT, 'stills', slug);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium(), files = [];
  try {
    const [p, info] = await openPage(b, slug, cut, palette);
    const T = typeof times === 'function' ? times(info) : times;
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
export const beatMoments = info => info.beats.flatMap(b => b.text ? [b.textAt + .6, (b.textAt + b.readEnd) / 2, b.readEnd - .15] : [b.a + 1.5]);

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args();
  if (!a._[0] || !a.cut) { console.error('usage: node tools/stills.mjs <slug> --cut long|short|x --palette <name> [--times ..|--beats|--every s]'); process.exit(2); }
  let times;
  if (a.times) times = String(a.times).split(',').map(Number);
  else if (a.every) { const s = Number(a.every); times = info => { const out = []; for (let t = Number(a.from || 0); t <= Number(a.to || info.duration); t += s) out.push(+t.toFixed(2)); return out; }; }
  else times = beatMoments;
  const r = await stills(a._[0], a.cut, a.palette || 'colour-light', times, { out: a.out });
  r.files.forEach(f => log(f.file, `cam ${f.cam.toFixed(1)} px/s`, f.texts.map(x => x.id).join(' | ')));
}
