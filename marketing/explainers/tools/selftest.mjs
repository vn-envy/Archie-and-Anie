// node marketing/explainers/tools/selftest.mjs [--quick] [--all] [--dev] [--voice]
// The kit's quick test (about a minute, no video). First the day's memory: tools/sync.mjs must have run today (its
// stamp in out/.sync.json), so the ledger holds every earlier day (--dev skips this outside the daily job). Then it
// type-checks the kit and every topic, runs each lane check script (tools/check-*.mjs: the look, adapter and motion
// lanes, no browser; one passes only on exit 0 and its output is printed when it fails), runs the test script once
// (npm test: node --test tools/*.test.mjs, the planted-fault controls of every QA check and of the gates that are not
// QA, qa.test.mjs and gates.test.mjs, with the geometry and route unit tests; its output is printed when it fails),
// checks that every check id qa.mjs can print for the English pair has a You see / Fix row in DAILY.md (the ids read
// from qa.mjs's source, the rows from the table; a narrated-cut id belongs to section 11 and is only reported), builds
// the examples and the topics not yet published (--all: every topic in
// topics/, which grows by one a day), checks each topic's paperwork (rules.mjs: sources, trend, post copy, imports
// only from the kit), then for each topic and cut:
//   - the full static QA in colour-light: the pacing QA on the timeline (length window, chapters, reading time, 0.6 s
//     text gaps, beat order, glyphs, the camera at rest at every text appearance) and the layout QA (safe areas,
//     overlaps, captions off moving parts, WCAG AA contrast, minimum text size) on frames sampled at every text;
//   - in every other palette: the layout QA on a sample of moments, and three rendered screenshots that must not be
//     blank (a real render through Chromium, so a palette that breaks drawing fails here);
//   - the X trim (cut x, the short minus its xDrop beats): the full static QA;
//   - the long cut clearly slower than the short (seconds per character >= 1.15x);
// a published topic (--all) is held to the QA version its day shipped with (ledger.json qaVersion, tools/qa.mjs): a
// check added since is printed as HELD, not failed;
// plus the palette picker over 60 simulated days against its rules and the ledger, and the voice step against the local
// MOCK Sarvam server (tools/voice-selftest.mjs: text checks, every request parameter, the cache, error.code handling,
// the key, the clip store, translation engines, approval, Indic fonts, narration-first timing). --voice runs only that.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { args, chromium, openPage, allTopics, PALETTES, KIT, readJSON, log, today, windowsFor } from './lib.mjs';
import { buildScene } from './build.mjs';
import { staticQA, layoutQA, crossQA, heldVersion, QA_VERSION, QA_SINCE, Report } from './qa.mjs';
import { pick, checkHistory, readLedger } from './pick-palettes.mjs';
import { topicProblems } from './rules.mjs';
import { readStamp } from './sync.mjs';
import { voiceSelftest } from './voice-selftest.mjs';

const a = args(), t0 = Date.now(), fails = [];
const ok = (cond, what) => { if (!cond) fails.push(what); log(`${cond ? 'ok  ' : 'FAIL'} ${what}`); return cond; };
if (a.voice) {
  await voiceSelftest(ok);
  log(`\nselftest --voice: ${fails.length ? fails.length + ' FAILED' : 'all passed'} in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  fails.forEach(f => log('  - ' + f));
  process.exit(fails.length ? 1 : 0);
}

// the day's memory: earlier days live on other branches; sync.mjs must have brought them in today
const stamp = readStamp(), ledger = readLedger();
if (!a.dev) {
  ok(!!stamp && stamp.date === today() && stamp.ok, `sync: tools/sync.mjs ran today (${stamp ? `stamp ${stamp.date}${stamp.localOnly ? ', LOCAL ONLY' : `, ${stamp.branches} branches read`}` : 'no stamp: run node tools/sync.mjs first'})`);
  if (stamp?.localOnly) log('WARN sync was local only: the ledger may miss earlier days; say so in the delivery message');
}
const lastDay = ledger.days.length ? ledger.days[ledger.days.length - 1].date : null;
if (lastDay) { const gap = Math.round((Date.parse(today()) - Date.parse(lastDay)) / 864e5); if (gap > 1) log(`WARN the last published day is ${lastDay}, ${gap} days ago: if a day was missed, say so in the delivery message`); }
const published = new Set(ledger.days.map(d => d.slug));

const tsc = spawnSync(process.execPath, [path.join(KIT, 'node_modules/typescript/bin/tsc'), '-p', KIT], { encoding: 'utf8' });
ok(tsc.status === 0, 'typescript: kit and topics type-check' + (tsc.status ? '\n' + (tsc.stdout || tsc.stderr).slice(0, 2000) : ''));

// the lane checks (tools/check-*.mjs: check-look, check-adapter, check-motion for the K batch, and any later one), each
// a Node script that prints one ok / FAIL line per check and exits 1 on any failure: whichever exist run here, pass
// only on exit 0, and a failing one has its whole output printed
for (const f of fs.readdirSync(path.join(KIT, 'tools')).filter(f => /^check-[a-z0-9-]+\.mjs$/.test(f)).sort()) {
  const r = spawnSync(process.execPath, [path.join(KIT, 'tools', f)], { cwd: KIT, encoding: 'utf8', maxBuffer: 1 << 26 });
  const text = (r.stdout || '') + (r.stderr || ''), lines = text.trim().split('\n'), passed = lines.filter(l => /^ok /.test(l)).length, failed = lines.filter(l => /^FAIL/.test(l));
  if (r.status !== 0) log(`---- tools/${f} (exit ${r.status ?? r.signal}) ----\n${text.trim()}\n----`);
  ok(r.status === 0, `tools/${f}: ${r.status === 0 ? `${passed} checks passed` : `exit ${r.status ?? r.signal}, ${failed.length} FAIL${failed.length ? ': ' + failed.map(l => l.replace(/^FAIL\s*/, '').slice(0, 120)).join('; ') : (r.error ? ' ' + r.error.message : '')}`}`);
}

// the test script (package.json "test": node --test tools/*.test.mjs), spawned once with the glob expanded here: the
// planted-fault controls of qa.test.mjs and gates.test.mjs and the unit tests beside them pass only on exit 0, and
// the whole run is printed when it fails
{
  const files = fs.readdirSync(path.join(KIT, 'tools')).filter(f => /\.test\.mjs$/.test(f)).sort().map(f => path.join(KIT, 'tools', f));
  const r = spawnSync(process.execPath, ['--test', ...files], { cwd: KIT, encoding: 'utf8', maxBuffer: 1 << 26 });
  const text = (r.stdout || '') + (r.stderr || ''), n = k => +(new RegExp(`^# ${k} (\\d+)`, 'm').exec(text) || [])[1] || 0;
  if (r.status !== 0) log(`---- npm test (exit ${r.status ?? r.signal}) ----\n${text.trim()}\n----`);
  ok(r.status === 0 && n('fail') === 0, `npm test: ${files.length} files, ${n('pass')} passed, ${n('fail')} failed${n('skipped') ? `, ${n('skipped')} skipped` : ''}${r.status ? ` (exit ${r.status ?? r.signal}${r.error ? ': ' + r.error.message : ''})` : ''}`);
}
// every check id qa.mjs can print has a You see / Fix row in DAILY.md (step 6): the ids are read from qa.mjs's source
// (every R.check('id'), the flush list, the subs-<ext> pair), the rows from the table under "You see / Fix"; the
// narrated-cut ids (voiceChecks, voiceFileQA, the no-dotted-circle line) belong to section 11 and are reported, never
// failed, so the English pair's table is what must keep step with qa.mjs
{
  const src = fs.readFileSync(path.join(KIT, 'tools/qa.mjs'), 'utf8'), daily = fs.readFileSync(path.join(KIT, 'DAILY.md'), 'utf8');
  const idsIn = s => [...new Set([...s.matchAll(/\.check\((?:`([a-z0-9-]+)-\$\{ext\}`|'([a-z0-9-]+)')/g)].flatMap(m => (m[1] ? ['srt', 'vtt'].map(e => `${m[1]}-${e}`) : [m[2]])).concat(...[...s.matchAll(/for \(const k of \[([^\]]+)\]\) R\.check\(k/g)].map(m => [...m[1].matchAll(/'([a-z0-9-]+)'/g)].map(x => x[1]))))];
  const body = name => { const m = new RegExp(`^export function ${name}\\([^]*?^}`, 'm').exec(src); return m ? m[0] : ''; };
  const narrated = new Set([...idsIn(body('voiceChecks')), ...idsIn(body('voiceFileQA')), ...idsIn(src.split('\n').filter(l => /if \(info\.voice\) R\.check/.test(l)).join('\n'))]);
  const all = idsIn(src), english = all.filter(id => !narrated.has(id));
  const table = daily.slice(daily.indexOf('**You see / Fix**')), rows = new Set([...table.slice(0, table.search(/\n## /)).matchAll(/^\| `([a-z0-9-]+)`/gm)].map(m => m[1]));
  const missing = english.filter(id => !rows.has(id)), extra = [...rows].filter(id => !all.includes(id)), s11 = daily.slice(daily.indexOf('## 11 ')), noS11 = [...narrated].filter(id => !s11.includes(`\`${id}\``));
  ok(all.length > 40 && narrated.size > 5 && !missing.length && !extra.length, `DAILY.md You see / Fix: ${english.length} English-pair check ids of qa.mjs${missing.length ? `, MISSING rows for ${missing.join(', ')}` : ', each with a row'}${extra.length ? `; rows for ids qa.mjs no longer prints: ${extra.join(', ')}` : ''} (${narrated.size} narrated ids are section 11's${noS11.length ? `, which does not name ${noS11.join(', ')}` : ''})`);
}

// the examples and today's work (topics not yet in the ledger); --all checks every published topic too
const topics = allTopics().filter(t => a.all || t.kind === 'examples' || !published.has(t.slug)), palettes = Object.keys(PALETTES.palettes);
log(`     topics: ${topics.map(t => t.slug).join(', ')}${a.all ? '' : ` (published topics skipped: ${allTopics().filter(t => t.kind === 'topics' && published.has(t.slug)).length}; --all checks them)`}`);
for (const tp of topics) {
  const b0 = Date.now();
  const r = await buildScene(tp.slug).then(x => x, e => ({ error: e.message }));
  if (!ok(!r.error, `${tp.slug}: builds (${r.kb || 0} KB)${r.error ? ' ' + r.error : ''}`)) continue;
  // the paperwork: >= 3 real sources, the trend (daily topics), real post copy, imports from the kit only
  const paper = topicProblems(tp.dir);
  ok(!paper.length, `${tp.slug}: topic paperwork (sources, trend, post copy, kit-only imports)${paper.length ? ': ' + paper.join('; ') : ''}`);
  // a published topic (--all) is held to the QA version its day shipped with (ledger.json qaVersion): checks added
  // since run and are printed as HELD, never failed; its published MP4s are not re-rendered to pass them
  const hv = heldVersion(tp.slug, ledger);
  const hold = R => (hv ? R.holdTo(hv.version, hv.why) : R);
  if (hv) log(`     ${tp.slug}: ${hv.why} (QA v${hv.version}, current v${QA_VERSION}): newer checks are HELD, not failed`);
  let heldN = 0;
  const browser = await chromium(), cutInfo = {};
  try {
    for (const cut of ['long', 'short']) {
      for (const pal of palettes) {
        const [p, info] = await openPage(browser, tp.slug, cut, pal);
        if (pal === 'colour-light') {
          cutInfo[cut] = info;
          const R = hold(await staticQA(p, info, cut)); heldN += R.held.length; R.failures.forEach(f => fails.push(`${tp.slug} ${cut} ${pal}: ${f.id}: ${f.detail}`)); log(R.text());
          const W = windowsFor(tp.dir);
          ok(JSON.stringify(info.target) === JSON.stringify(W[cut]), `${tp.slug} ${cut}: the kit's window ${JSON.stringify(info.target)} is the tools' ${JSON.stringify(W[cut])}${W.notes[cut] ? ` (${W.notes[cut]})` : ''}`);
        }
        else if (!a.quick) {
          const times = info.events.filter((e, i) => i % 3 === 0).map(e => +((e.at + e.until) / 2).toFixed(2));
          const R = hold(await layoutQA(p, info, times, `${tp.slug} ${cut} ${pal} layout`)); heldN += R.held.length;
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
    const X = hold(crossQA(cutInfo.long, cutInfo.short)); X.failures.forEach(f => fails.push(`${tp.slug}: ${f.id}: ${f.detail}`)); log(X.text());
    // the X trim (the short cut minus its xDrop beats) must pass the same static QA, so the day it is needed it works
    const [px, ix] = await openPage(browser, tp.slug, 'x', 'colour-light');
    if (ix.xDrop?.length) { const R = hold(await staticQA(px, ix, 'x')); heldN += R.held.length; R.failures.forEach(f => fails.push(`${tp.slug} x: ${f.id}: ${f.detail}`)); log(R.text()); }
    await px.close();
  } finally { await browser.close(); }
  if (heldN) log(`WARN ${tp.slug}: ${heldN} check(s) newer than its QA v${hv.version} HELD (${hv.why}; a new render of it must pass them)`);
  log(`     ${tp.slug}: ${((Date.now() - b0) / 1000).toFixed(0)} s`);
}

// the voice step, against the mock (no key, no network)
await voiceSelftest(ok);

// the palette picker over 60 days keeps its rules; the real ledger does too
const L = { days: [] };
for (let i = 0; i < 60; i++) { const d = new Date(Date.parse('2027-01-01T00:00:00Z') + i * 864e5).toISOString().slice(0, 10), pk = pick(L, d); L.days.push({ date: d, slug: 'sim-' + i, palettes: { '16x9': pk['16x9'], '9x16': pk['9x16'] } }); }
const bad = checkHistory(L);
ok(!bad.length, `palette picker: 60 simulated days keep the rules${bad.length ? ': ' + bad.slice(0, 3).join('; ') : ''}`);
// ... and with a topic that needs colour every fifth day (an aurora, a rainbow): colour palettes only on those days, the
// mono quota made up on the days after
const LC = { days: [] };
for (let i = 0; i < 60; i++) {
  const d = new Date(Date.parse('2027-03-01T00:00:00Z') + i * 864e5).toISOString().slice(0, 10), nc = i % 5 === 2, pk = pick(LC, d, { needsColour: nc });
  LC.days.push({ date: d, slug: 'simc-' + i, palettes: { '16x9': pk['16x9'], '9x16': pk['9x16'] }, ...(pk.rule ? { paletteRule: pk.rule } : {}) });
}
const badC = checkHistory(LC), colourOk = LC.days.filter(e => e.paletteRule).every(e => ['16x9', '9x16'].every(k => PALETTES.palettes[e.palettes[k]].kind === 'colour'));
ok(!badC.length && colourOk, `palette picker: 60 days with a colour-only topic every fifth day keep the rules${badC.length ? ': ' + badC.slice(0, 3).join('; ') : ''}${colourOk ? '' : ' (a colour-only day got a mono or accent palette)'}`);
const realBad = checkHistory(readLedger());
ok(!realBad.length, `ledger.json keeps the rules${realBad.length ? ': ' + realBad.join('; ') : ''}`);
// the published-topic rule: every day records the QA version it shipped with, and a report held to an older version
// keeps a newer check's failure as HELD (not a failure) while an older check still fails
const noVer = ledger.days.filter(d => !Number.isInteger(d.qaVersion) || d.qaVersion < 1 || d.qaVersion > QA_VERSION);
ok(!noVer.length, `ledger.json: every published day records its QA version (1-${QA_VERSION})${noVer.length ? ': missing or out of range on ' + noVer.map(d => d.date + ' ' + d.slug).join(', ') : ''}`);
const newer = Object.keys(QA_SINCE).find(k => QA_SINCE[k] === QA_VERSION), HR = new Report('hold');
HR.check('overlap', false, 'a v1 check'); if (newer) HR.check(newer, false, `a v${QA_VERSION} check`); HR.check('contrast', true); HR.holdTo(QA_VERSION - 1, 'test');
ok(HR.failures.length === 1 && HR.failures[0].id === 'overlap' && HR.held.length === (newer ? 1 : 0), `QA versions: a topic held to QA v${QA_VERSION - 1} keeps a v${QA_VERSION} check (${newer || 'none'}) as HELD and still fails a v1 one`);

// the vendored Anatomy modules (kit/vendor/anatomy, MIT): their camera at azimuth 45°, elevation atan(1/√2) and
// scale k × cos30/(sin45·√1.6) reproduces isogen's P(u, v, w) = ((u − v) cos30, (u + v)/2 − w) (kit/src/anatomy.ts
// builds that Projection from a Cam), and a lathe and a tube still draw
{
  const AN = await import('../kit/vendor/anatomy/iso-kit.mjs'), LA = await import('../kit/vendor/anatomy/lathe.mjs'), TU = await import('../kit/vendor/anatomy/tube.mjs');
  const C30 = Math.cos(Math.PI / 6), k = 137, P = { origin: [0, 0], scale: k * C30 / (Math.SQRT1_2 * Math.sqrt(1.6)), azimuth: 45, elevation: Math.atan(1 / Math.SQRT2) * 180 / Math.PI };
  let worst = 0, depthOk = true;
  for (const q of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [3, -2, 1.5], [-4, 7, -2], [10, 10, 10]]) {
    const a = AN.iso(q, P), b = [(q[0] - q[1]) * C30 * k, ((q[0] + q[1]) / 2 - q[2]) * k];
    worst = Math.max(worst, Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
    const sum = q[0] + q[1] + q[2]; if (sum && Math.abs(AN.depthOf(q, P) / sum - 1 / Math.sqrt(3)) > 1e-9) depthOk = false;
  }
  ok(worst < 1e-6 && depthOk, `anatomy: the vendored camera reproduces isogen's projection (worst ${worst.toExponential(1)} px at ${k} px/unit) and its depth is (u+v+w)/√3`);
  const F = LA.frameAlong([0, 0, 1], [1, 0, 0]), body = LA.solidOf([[0, .9], [.3, .9], [.3, .7], [2, .7], [2.3, .5, 1], [2.6, .2, 1], [3, .1]], F, P);
  const route = LA.fillet([[0, 0, 1.6], [0, 0, 2.6], [3, -1, 2.6]], .4, 7, { P, tube: .14 }), pieces = TU.tubePieces(route, .14, P, { spacing: .06, maxLength: 1.2, gaps: [[1.2, 1.4]] });
  ok(body.fill.length > 50 && body.outline.length > 50 && body.shades.some(d => d) && body.seamless === true && pieces.length >= 3 && pieces.every(p => p.body && p.edges) && pieces.some(p => p.wide), `anatomy: a smooth lathe body shades (${body.shades.filter(Boolean).length} side tones, seamless) and a filleted tube splits into ${pieces.length} chunks with a gap`);
}

const secs = (Date.now() - t0) / 1000;
log(`\nselftest: ${fails.length ? fails.length + ' FAILED' : 'all passed'} in ${secs.toFixed(0)} s`);
fails.forEach(f => log('  - ' + f));
process.exit(fails.length ? 1 : 0);
