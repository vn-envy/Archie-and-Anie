// node tools/frames.mjs <slug> --aspect 16x9|9x16 --palette <name> [--out dir] [--fps 30] [--workers 4] [--times t1,t2,..] [--png]
// Renders every frame (window.render(t) is a pure function of t) to <out>/frames/%05d.jpg with parallel Chromium pages,
// and writes <out>/timeline.json (duration, beats, cues). With --times, renders only those stills as t<time>.png.
import fs from 'node:fs';
import path from 'node:path';
import { args, chromium, openPage, checkAspect, checkPalette, runDir, writeJSON, log } from './lib.mjs';
import { buildScene } from './build.mjs';

export async function renderFrames(slug, o) {
  const aspect = checkAspect(o.aspect), palette = checkPalette(o.palette), fps = Number(o.fps || 30), W = Number(o.workers || 4);
  const out = o.out || path.join(runDir(slug), aspect);
  if (!o.noBuild) await buildScene(slug);
  const b = await chromium();
  try {
    const [p0, info] = await openPage(b, slug, aspect, palette, { fps });
    fs.mkdirSync(out, { recursive: true });
    writeJSON(path.join(out, 'timeline.json'), { ...info, fps });
    if (o.times) {
      const times = String(o.times).split(',').map(Number);
      const files = [];
      for (const t of times) { await p0.evaluate(t2 => window.render(t2), t); const f = path.join(out, `t${t.toFixed(2)}${o.suffix || ''}.png`); await p0.screenshot({ path: f }); files.push(f); }
      return { info, files, out };
    }
    const dir = path.join(out, 'frames');
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const N = Math.round(info.duration * fps), t0 = Date.now();
    const pages = [p0];
    for (let i = 1; i < W; i++) pages.push((await openPage(b, slug, aspect, palette, { fps }))[0]);
    let done = 0;
    await Promise.all(pages.map(async (p, w) => {
      for (let i = w; i < N; i += W) {
        await p.evaluate(t => window.render(t), i / fps);
        await p.screenshot({ path: path.join(dir, `${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 93 });
        if (++done % 300 === 0) log(`  ${aspect} ${done}/${N} ${((Date.now() - t0) / 1000).toFixed(0)} s`);
      }
    }));
    const errs = pages.flatMap(p => p._errors);
    if (errs.length) throw new Error('page errors while rendering: ' + errs.slice(0, 5).join(' | '));
    log(`  ${aspect} ${palette}: ${N} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    return { info, frames: dir, n: N, out };
  } finally { await b.close(); }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args();
  if (!a._[0] || !a.aspect || !a.palette) { console.error('usage: node tools/frames.mjs <slug> --aspect 16x9|9x16 --palette <name> [--out dir] [--times t1,t2]'); process.exit(2); }
  const r = await renderFrames(a._[0], a);
  if (r.files) r.files.forEach(f => log(f));
}
