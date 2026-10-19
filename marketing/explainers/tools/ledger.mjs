// node tools/ledger.mjs add --run out/<date>-<slug> [--minutes 95] [--tokens 1.2M]   record a published day from its run (run.json)
// node tools/ledger.mjs list                             the published days
// node tools/ledger.mjs seen "<topic words>"             has a topic like this been done? (the ledger and the examples)
// The ledger (marketing/explainers/ledger.json) is the memory of the daily session: date, slug, topic, the palette of
// each cut, the sources and the QA version the day shipped with (qaVersion: tools/qa.mjs holds a published topic to it).
// The palette picker reads it; the topic must never repeat. Since 19 Oct 2026 a day also records its cost and its
// kit: minutes and tokens (the session's active time and tokens from its own transcript, tools/session.mjs; null when
// no transcript is found; --minutes / --tokens set them by hand), page (the sha1 of the built page the run rendered,
// run.json), kit (the repository commit the run was made on) and kitDirty (whether kit files were changed and
// uncommitted at that time; run.json carries all three, lib.mjs kitFingerprint measures them now for a run made
// before they were kept).
import fs from 'node:fs';
import path from 'node:path';
import { args, KIT, readJSON, log, allTopics, sceneDir, kitFingerprint } from './lib.mjs';
import { topicProblems } from './rules.mjs';
import { checkHistory } from './pick-palettes.mjs';
import { fromThisSession, parseMinutes, parseTokens, describe } from './session.mjs';

const FILE = path.join(KIT, 'ledger.json');
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(w => w.length > 3);

/** the day's cost and kit for a ledger entry: minutes and tokens from o (hand-given), else this session's transcript
 *  (null without one); page, kit and kitDirty from the run's record, else measured now */
export function dayRecord(meta, o = {}) {
  const S = o.session === undefined ? fromThisSession() : o.session, fp = meta.kit !== undefined && meta.kitDirty !== undefined ? null : kitFingerprint();
  return { minutes: o.minutes ?? S?.minutes ?? null, tokens: o.tokens ?? S?.tokens ?? null, page: meta.page ?? null, kit: meta.kit ?? fp.kit, kitDirty: meta.kitDirty ?? fp.kitDirty };
}
/** record a run as a published day; o.minutes / o.tokens override the session's measure, o.session (null) skips it,
 *  o.file is the ledger to write (the real one by default) */
export function addDay(run, o = {}) {
  const FILE_ = o.file || FILE, meta = readJSON(path.join(run, 'run.json')), L = readJSON(FILE_);
  // a narrated run (make.mjs --lang) is not a day of its own: the English pair is the day; a per-language ledger is K3
  if (meta.lang) throw new Error(`${path.basename(run)} is a ${meta.lang} narrated run${meta.dry ? ' (DRY, mock audio)' : ''}: the ledger records the English pair only (commit the topic's voice/${meta.lang}/ instead)`);
  const paper = topicProblems(sceneDir(meta.slug));
  if (paper.length) throw new Error(`the topic is not ready to record: ${paper.join('; ')}`);
  if (meta.qa !== 'green') throw new Error(`run ${meta.slug} is not QA green (${meta.qa}): record only what was delivered`);
  if (!Number.isInteger(meta.qaVersion)) throw new Error(`run ${meta.slug} has no qaVersion in run.json (made by an older make.mjs): re-make it, so the day records the QA it shipped under`);
  if (L.days.some(d => d.date === meta.date)) throw new Error(`the ledger already has ${meta.date}`);
  if (L.days.some(d => d.slug === meta.slug)) throw new Error(`topic ${meta.slug} was already published`);
  const entry = { date: meta.date, slug: meta.slug, topic: meta.topic, palettes: meta.palettes, ...(meta.paletteRule ? { paletteRule: meta.paletteRule } : {}), durations: meta.durations, files: Object.fromEntries(Object.entries(meta.files || {}).map(([k, v]) => [k, path.basename(v)])), qa: meta.qa, qaVersion: meta.qaVersion, ...dayRecord(meta, o), sources: meta.sources, ...(meta.windows ? { windows: meta.windows } : {}) };
  L.days.push(entry); L.days.sort((a, b) => a.date.localeCompare(b.date));
  const bad = checkHistory(L);
  if (bad.length) throw new Error('the ledger would break its rules: ' + bad.join('; '));
  fs.writeFileSync(FILE_, JSON.stringify(L, null, 1) + '\n');
  return entry;
}
export function seen(q) {
  // the published days, plus the kit's examples (their topics count as done)
  const L = readJSON(FILE), want = new Set(norm(q));
  const examples = allTopics().filter(t => t.kind === 'examples' && fs.existsSync(path.join(t.dir, 'topic.json')))
    .map(t => ({ date: 'example', slug: t.slug, topic: readJSON(path.join(t.dir, 'topic.json')).topic }));
  return [...L.days, ...examples].map(d => ({ d, hits: norm(d.slug + ' ' + d.topic).filter(w => want.has(w)).length })).filter(x => x.hits).sort((a, b) => b.hits - a.hits).map(x => x.d);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args(), cmd = a._[0];
  if (cmd === 'add' && a.run) {
    const minutes = a.minutes === undefined ? undefined : parseMinutes(a.minutes), tokens = a.tokens === undefined ? undefined : parseTokens(a.tokens);
    if (minutes === undefined && a.minutes !== undefined) { console.error(`--minutes ${a.minutes}: give minutes (95, 1h35m)`); process.exit(2); }
    if (tokens === undefined && a.tokens !== undefined) { console.error(`--tokens ${a.tokens}: give a count (120000, 450k, 1.2M)`); process.exit(2); }
    const e = addDay(path.resolve(a.run), { minutes: minutes ?? undefined, tokens: tokens ?? undefined });
    log(`ledger: added ${e.date} ${e.slug} (${e.palettes['16x9']} / ${e.palettes['9x16']}); ${describe(e)}${e.minutes === null ? ' (no session transcript: pass --minutes and --tokens to record them)' : ''}; kit ${e.kit ? e.kit.slice(0, 10) : '-'}${e.kitDirty ? ' DIRTY (uncommitted kit files at make time)' : ''}, page ${e.page ? e.page.slice(0, 10) : '-'}`);
  }
  else if (cmd === 'list') readJSON(FILE).days.forEach(d => log(`${d.date}  ${d.slug.padEnd(28)} ${d.palettes['16x9']} / ${d.palettes['9x16']}  ${d.topic}${d.minutes ? `  (${describe(d)})` : ''}`));
  else if (cmd === 'seen' && a._[1]) { const r = seen(a._.slice(1).join(' ')); log(r.length ? r.map(d => `${d.date} ${d.slug}: ${d.topic}`).join('\n') : 'not seen'); process.exit(r.length ? 1 : 0); }
  else { console.error('usage: node tools/ledger.mjs add --run <dir> [--minutes 95] [--tokens 1.2M] | list | seen "<topic>"'); process.exit(2); }
}
