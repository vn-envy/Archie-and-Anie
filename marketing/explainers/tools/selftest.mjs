// node marketing/explainers/tools/selftest.mjs [--quick]
// The kit's quick test (a few minutes, no video): type-checks the kit and every topic, builds both examples (and any
// topics/), then for each topic and cut:
//   - the full static QA in colour-light: the pacing QA on the timeline (length window, chapters, reading time, 0.6 s
//     text gaps, beat order, glyphs, the camera at rest at every text appearance) and the layout QA (safe areas,
//     overlaps, captions off moving parts, WCAG AA contrast, minimum text size) on frames sampled at every text;
//   - in every other palette: the layout QA on a sample of moments, and three rendered screenshots that must not be
//     blank (a real render through Chromium, so a palette that breaks drawing fails here);
//   - the X trim (cut x, the short minus its xDrop beats): the full static QA;
// plus the palette picker over 60 simulated days against its rules, the ledger, and each topic's post copy rules.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { args, chromium, openPage, allTopics, PALETTES, KIT, readJSON, log } from './lib.mjs';
import { buildScene } from './build.mjs';
import { staticQA, layoutQA } from './qa.mjs';
import { pick, checkHistory, readLedger } from './pick-palettes.mjs';
import { URL_RE } from './post.mjs';

const a = args(), t0 = Date.now(), fails = [];
const ok = (cond, what) => { if (!cond) fails.push(what); log(`${cond ? 'ok  ' : 'FAIL'} ${what}`); return cond; };

const tsc = spawnSync(process.execPath, [path.join(KIT, 'node_modules/typescript/bin/tsc'), '-p', KIT], { encoding: 'utf8' });
ok(tsc.status === 0, 'typescript: kit and topics type-check' + (tsc.status ? '\n' + (tsc.stdout || tsc.stderr).slice(0, 2000) : ''));

const topics = allTopics(), palettes = Object.keys(PALETTES.palettes);
for (const tp of topics) {
  const b0 = Date.now();
  const r = await buildScene(tp.slug).then(x => x, e => ({ error: e.message }));
  if (!ok(!r.error, `${tp.slug}: builds (${r.kb || 0} KB)${r.error ? ' ' + r.error : ''}`)) continue;
  const topic = fs.existsSync(path.join(tp.dir, 'topic.json')) ? readJSON(path.join(tp.dir, 'topic.json')) : null;
  ok(!!topic && topic.sources?.length >= 2, `${tp.slug}: topic.json with at least two sources`);
  // the sources line goes into every post: titles name the publisher and the work, never a web address
  ok(!!topic && !topic.sources.some(s => URL_RE.test(s.title || '')), `${tp.slug}: source titles carry no URL or domain (the post copy prints them)`);
  if (topic?.post) {
    const P = topic.post, n = (P.hashtags || []).length;
    ok([...(P.youtubeTitle || '')].length > 0 && [...P.youtubeTitle].length < 70 && n >= 3 && n <= 5 && !URL_RE.test(JSON.stringify(P)), `${tp.slug}: post copy rules (title < 70 chars, 3-5 hashtags, no URL)`);
  }
  ok(fs.existsSync(path.join(tp.dir, 'script.md')), `${tp.slug}: script.md with sources`);
  const browser = await chromium();
  try {
    for (const cut of ['long', 'short']) {
      for (const pal of palettes) {
        const [p, info] = await openPage(browser, tp.slug, cut, pal);
        if (pal === 'colour-light') { const R = await staticQA(p, info, cut); R.failures.forEach(f => fails.push(`${tp.slug} ${cut} ${pal}: ${f.id}: ${f.detail}`)); log(R.text()); }
        else if (!a.quick) {
          const times = info.events.filter((e, i) => i % 3 === 0).map(e => +((e.at + e.until) / 2).toFixed(2));
          const R = await layoutQA(p, info, times, `${tp.slug} ${cut} ${pal} layout`);
          R.failures.forEach(f => fails.push(`${R.name}: ${f.id}: ${f.detail}`));
          log(`${R.failures.length ? 'FAIL' : 'ok  '} ${R.name}: ${times.length} moments${R.failures.length ? ' ' + R.failures.map(f => f.id + ' ' + f.detail).join('; ') : ''}`);
        }
        // three real screenshots: the title, the middle, the end card; none may be blank or throw
        for (const t of [info.titleCard.at + .8, info.duration / 2, info.duration - .5]) {
          await p.evaluate(x => window.render(x), t);
          const png = await p.screenshot({ type: 'jpeg', quality: 60 });
          if (png.length < 15000) fails.push(`${tp.slug} ${cut} ${pal}: frame at ${t.toFixed(1)} s looks blank (${png.length} bytes)`);
        }
        if (p._errors.length) fails.push(`${tp.slug} ${cut} ${pal}: page errors ${p._errors.join(' | ')}`);
        await p.close();
      }
      log(`ok   ${tp.slug} ${cut}: ${palettes.length} palettes rendered`);
    }
    // the X trim (the short cut minus its xDrop beats) must pass the same static QA, so the day it is needed it works
    const [px, ix] = await openPage(browser, tp.slug, 'x', 'colour-light');
    if (ix.xDrop?.length) { const R = await staticQA(px, ix, 'x'); R.failures.forEach(f => fails.push(`${tp.slug} x: ${f.id}: ${f.detail}`)); log(R.text()); }
    await px.close();
  } finally { await browser.close(); }
  log(`     ${tp.slug}: ${((Date.now() - b0) / 1000).toFixed(0)} s`);
}

// the palette picker over 60 days keeps its rules; the real ledger does too
const L = { days: [] };
for (let i = 0; i < 60; i++) { const d = new Date(Date.parse('2027-01-01T00:00:00Z') + i * 864e5).toISOString().slice(0, 10), pk = pick(L, d); L.days.push({ date: d, slug: 'sim-' + i, palettes: { '16x9': pk['16x9'], '9x16': pk['9x16'] } }); }
const bad = checkHistory(L);
ok(!bad.length, `palette picker: 60 simulated days keep the rules${bad.length ? ': ' + bad.slice(0, 3).join('; ') : ''}`);
const realBad = checkHistory(readLedger());
ok(!realBad.length, `ledger.json keeps the rules${realBad.length ? ': ' + realBad.join('; ') : ''}`);

const secs = (Date.now() - t0) / 1000;
log(`\nselftest: ${fails.length ? fails.length + ' FAILED' : 'all passed'} in ${secs.toFixed(0)} s`);
fails.forEach(f => log('  - ' + f));
process.exit(fails.length ? 1 : 0);
