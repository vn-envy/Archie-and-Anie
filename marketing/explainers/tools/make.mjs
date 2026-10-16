// node marketing/explainers/tools/make.mjs <slug> --palette-16x9 <p> --palette-9x16 <p> [--date YYYY-MM-DD] [--workers 4] [--keep] [--reuse] [--force] [--only long|short]
// Makes a day's two videos end to end, into marketing/explainers/out/<date>-<slug>/ (gitignored):
//   1 build       the topic + kit -> one page
//   2 static QA   both timelines (pacing, safe areas, contrast, camera settle) - stops here on failure unless --force
//   3 frames      the long cut (16:9) and the short cut (9:16), then the X trim if the short cut is over 2:20
//   4 mix         synthesized cues + music bed per cut, -14 LUFS
//   5 encode      the platform MP4s: <slug>-youtube-16x9.mp4, <slug>-vertical-9x16.mp4 (+ <slug>-x-9x16.mp4)
//   6 sheets      one contact sheet per cut
//   7 post        chapters.txt and post.md (copy for every channel)
//   8 QA          every frame and every file (qa.txt / qa.json); exits 1 if anything failed
// run.json records the palettes, durations, files and how long each step took.
// --keep keeps the picture-only video.mp4 of each cut; --reuse (with --keep) skips re-rendering a cut whose page and
// timeline did not change, so fixing the copy or the sound costs minutes, not a render.
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { args, chromium, openPage, runDir, today, writeJSON, readJSON, sceneDir, log, checkPalette, X_LIMIT, windowsFor, paletteNeeds, COLOUR_PALETTES } from './lib.mjs';
import { buildScene } from './build.mjs';
import { staticQA, runQA, crossQA } from './qa.mjs';
import { renderCut } from './frames.mjs';
import { mixCut } from './mix.mjs';
import { encodeCut } from './encode.mjs';
import { buildSheet } from './sheet.mjs';
import { writePost } from './post.mjs';
import { topicProblems } from './rules.mjs';

export async function make(slug, o) {
  const date = o.date || today(), run = runDir(slug, date), T = {}, t0 = Date.now();
  const pal = { long: checkPalette(o['palette-16x9']), short: checkPalette(o['palette-9x16']) };
  // a topic whose captions name colours is made in colour palettes only; it may then use one colour palette for both
  // cuts (when yesterday took the other: tools/pick-palettes.mjs <slug> decides)
  const needs = paletteNeeds(sceneDir(slug));
  if (needs.needsColour && [pal.long, pal.short].some(p => !COLOUR_PALETTES.includes(p))) throw new Error(`${slug} needs colour (topic.json palette: ${needs.why}): use ${COLOUR_PALETTES.join(' or ')} for both cuts (node tools/pick-palettes.mjs ${slug})`);
  if (pal.long === pal.short && !needs.needsColour) throw new Error('use two different palettes for the two cuts (tools/pick-palettes.mjs picks them)');
  fs.mkdirSync(run, { recursive: true });
  const topic = readJSON(path.join(sceneDir(slug), 'topic.json'));
  // the paperwork first (sources, trend, post copy, imports): a video without its sources is not deliverable
  const paper = topicProblems(sceneDir(slug));
  if (paper.length) { paper.forEach(p => log('[make] ! topic: ' + p)); if (!o.force) throw new Error(`topic.json / script.md not ready (${paper.length} problem(s) above): fix them, or pass --force to render anyway`); }
  const step = async (name, fn) => { const s = Date.now(); log(`[make] ${name}`); const r = await fn(); T[name] = +((Date.now() - s) / 1000).toFixed(1); return r; };
  const built = await step('build', () => buildScene(slug));
  const page = crypto.createHash('sha1').update(fs.readFileSync(built.html)).digest('hex');
  // static QA first: a cut that breaks a pacing rule is not worth 15 minutes of rendering
  const cuts = o.only ? [o.only] : ['long', 'short'];
  const infos = {};
  await step('static-qa', async () => {
    const b = await chromium(); let fails = [];
    try {
      for (const cut of cuts) { const [p, info] = await openPage(b, slug, cut, pal[cut]); infos[cut] = info; const R = await staticQA(p, info, cut); log(R.text()); fails = fails.concat(R.failures.map(f => `${cut}: ${f.id}`)); await p.close(); }
      if (infos.long && infos.short) { const R = crossQA(infos.long, infos.short); log(R.text()); fails = fails.concat(R.failures.map(f => `pace: ${f.id}`)); }
      if (infos.short && infos.short.duration > X_LIMIT) {
        if (!infos.short.xDrop.length) log(`[make] ! the short cut is ${infos.short.duration.toFixed(1)} s, over X's ${X_LIMIT} s, and has no xDrop: no X trim will be made (post a teaser on X)`);
        else { const [p, info] = await openPage(b, slug, 'x', pal.short); infos.x = info; const R = await staticQA(p, info, 'x'); log(R.text()); fails = fails.concat(R.failures.map(f => `x: ${f.id}`)); await p.close(); }
      }
    } finally { await b.close(); }
    if (fails.length && !o.force) throw new Error(`static QA failed (${fails.join(', ')}): fix the topic, or pass --force to render anyway`);
  });
  const all = Object.keys(infos), files = {}, durations = {}, loud = {};
  // --reuse: keep a cut's rendered picture when the page (kit + topic) and its timeline (times, texts, palette) are exactly
  // the ones rendered before
  const sig = info => JSON.stringify([info.palette, info.duration, info.events, info.beats.map(b => [b.id, b.a, b.b])]);
  const pageOf = dir => { try { return fs.readFileSync(path.join(dir, 'page.sha1'), 'utf8').trim(); } catch { return ''; } };
  for (const cut of all) {
    const dir = path.join(run, cut), old = path.join(dir, 'timeline.json');
    if (o.reuse && fs.existsSync(path.join(dir, 'video.mp4')) && fs.existsSync(path.join(dir, 'frames.json')) && fs.existsSync(old) && pageOf(dir) === page && sig(readJSON(old)) === sig(infos[cut])) { log(`[make] frames-${cut}: reusing the rendered picture (page and timeline unchanged)`); continue; }
    await step(`frames-${cut}`, () => renderCut(slug, cut, cut === 'long' ? pal.long : pal.short, { date, workers: o.workers, noBuild: true }));
    fs.writeFileSync(path.join(dir, 'page.sha1'), page + '\n');
  }
  for (const cut of all) await step(`mix-${cut}`, async () => { const r = await mixCut(path.join(run, cut), cut, { noBuild: true }); loud[cut] = r.loud; });
  for (const cut of all) await step(`encode-${cut}`, () => { const r = encodeCut(path.join(run, cut), cut); files[cut] = r.file; durations[cut] = +r.probe.duration.toFixed(2); loud[cut] = { mix: loud[cut], mp4: r.loud }; if (!o.keep) fs.rmSync(path.join(run, cut, 'video.mp4'), { force: true }); });
  for (const cut of all) await step(`sheet-${cut}`, async () => { const r = await buildSheet(path.join(run, cut), cut, { noBuild: true }); files[cut + '-sheet'] = r.file; });
  const meta = { date, slug, topic: topic.topic, palettes: { '16x9': pal.long, '9x16': pal.short }, ...(needs.needsColour ? { paletteRule: 'needs-colour' } : {}), durations, files, loudness: loud, sources: topic.sources.map(s => `${s.title} <${s.url}>`), timings: T };
  // a founder-decided window for this topic (topic.json windows) goes on the record with the run
  const wn = windowsFor(sceneDir(slug)).notes; if (Object.keys(wn).length) meta.windows = wn;
  writeJSON(path.join(run, 'run.json'), meta);
  const post = await step('post', () => writePost(run));
  post.problems.forEach(p => log('[make] ! post: ' + p));
  const qa = await step('qa', () => runQA(run));
  meta.timings = T; meta.qa = qa.ok ? 'green' : `${qa.failures} failed`; meta.totalSeconds = +((Date.now() - t0) / 1000).toFixed(0);
  if (post.problems.length) meta.postProblems = post.problems;
  writeJSON(path.join(run, 'run.json'), meta);
  log(qa.text);
  const ready = qa.ok && !post.problems.length;
  log(`[make] ${slug} ${date}: ${qa.ok ? 'QA GREEN' : qa.failures + ' QA check(s) FAILED'}${post.problems.length ? `, but the post copy has ${post.problems.length} problem(s) (above): NOT READY` : ''} in ${meta.totalSeconds} s -> ${run}`);
  log(ready ? '[make] READY: deliver it (DAILY.md step 7)' : '[make] NOT READY: fix what failed and re-make (--reuse --keep keeps an unchanged picture)');
  Object.entries(files).forEach(([k, f]) => log(`  ${k.padEnd(12)} ${f}`));
  return { ok: ready, run, meta };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args();
  if (!a._[0] || !a['palette-16x9'] || !a['palette-9x16']) { console.error('usage: node tools/make.mjs <slug> --palette-16x9 <p> --palette-9x16 <p> [--date YYYY-MM-DD] [--workers 4] [--keep] [--force]'); process.exit(2); }
  const r = await make(a._[0], a).catch(e => { console.error('[make] FAILED:', e.message); process.exit(1); });
  process.exit(r.ok ? 0 : 1);
}
