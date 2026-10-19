// node tools/deliver.mjs out/<date>-<slug> --to <the session's scratchpad>/<date>-<slug> [--cut long|short]
// DAILY.md step 7: writes the day's deliverables into a folder OUTSIDE the repository (the scheduled session's
// scratchpad: what it sends to the founder comes from there, never from out/ and never from a commit):
//   <slug>-youtube-16x9.mp4, <slug>-vertical-9x16.mp4 (+ <slug>-x-9x16.mp4 when the X trim was made),
//   <slug>-youtube-16x9-sheet.jpg, <slug>-vertical-9x16-sheet.jpg, post-copy.md (post.md as checked), chapters.txt
// then prints their absolute paths, one per line, for SendUserFile. It refuses a run that is not QA green, a post copy
// with problems (post.mjs --check), a pair with a cut or a file missing, and a narrated run that is a --dry run (mock
// audio) or whose text is not approved. Voice is off by default: the daily delivery is the English pair.
// --cut long|short (DAILY.md step 10: one cut passed, the other did not): only that cut's files (the short's X trim too
// when its own checks passed) and the post copy, when every QA report of that cut is green.
// After the paths it prints the BRIEF: the fixed tick list of DAILY.md step 9 (QA version, sync, selftest, review
// rounds, frames and crops read, the parts floor, size tier and measured times, minutes and tokens, beats dropped, a
// day dated tomorrow, the push, uncommitted kit files, X), each line ticked from run.json, qa.json, out/.sync.json,
// ledger.json, PROGRESS.md and git, or left for the session to tick or explain. --brief prints only that, for any run
// (nothing is copied or checked).
import fs from 'node:fs';
import path from 'node:path';
import { args, readJSON, log, REPO, KIT, CUTS, fileBase, today, kitFingerprint } from './lib.mjs';
import { writePost } from './post.mjs';
import { approvalState, LANGS } from './voice-lib.mjs';
import { readStamp } from './sync.mjs';
import { fromThisSession, describe } from './session.mjs';

/** every QA report of one cut green (qa.json): its static, frames and file reports, by name */
function cutGreen(run, meta, cut) {
  const f = path.join(run, 'qa.json'), tl = path.join(run, cut, 'timeline.json');
  if (!fs.existsSync(f) || !fs.existsSync(tl)) return false;
  const q = readJSON(f), info = readJSON(tl), name = `${meta.slug}${meta.lang ? ' ' + meta.lang : ''} ${cut} (`, file = `${fileBase(info, cut)}.mp4`;
  const mine = (q.reports || []).filter(r => r.name.startsWith(name) || r.name.startsWith(file));
  return mine.length >= 2 && mine.every(r => r.checks.every(c => c.ok || c.held));
}

export function deliver(run, to, o = {}) {
  const meta = readJSON(path.join(run, 'run.json')), only = o.cut;
  if (only && !['long', 'short'].includes(only)) throw new Error('--cut: long or short');
  if (only ? !cutGreen(run, meta, only) : meta.qa !== 'green') throw new Error(`${path.basename(run)}${only ? ` ${only} cut` : ''} is not QA green (${meta.qa || 'no QA yet'}): fix it and re-make, never deliver it`);
  if (meta.dry) throw new Error(`${path.basename(run)} is a --dry run (MOCK audio): it is never delivered`);
  if (meta.lang) { const st = approvalState(meta.slug, meta.lang); if (!st.ok) throw new Error(`the ${LANGS[meta.lang]?.name || meta.lang} text is not approved (${st.why}): a narrated cut is delivered only after the founder signs it off`); }
  const post = writePost(run, { check: true });
  if (post.problems.length) throw new Error(`post.md has ${post.problems.length} problem(s): ${post.problems.join('; ')}`);
  const dest = path.resolve(to);
  if (dest === REPO || dest.startsWith(REPO + path.sep)) throw new Error(`--to ${dest} is inside the repository: deliverables go to the session's scratchpad (outside the clone)`);
  // the cuts this run made (English: the pair, both required; a narrated run: what it made)
  let cuts = Object.keys(CUTS).filter(c => fs.existsSync(path.join(run, c, 'timeline.json')));
  if (only) cuts = cuts.filter(c => c === only || (only === 'short' && c === 'x' && cutGreen(run, meta, 'x')));
  else if (!meta.lang) for (const c of ['long', 'short']) if (!cuts.includes(c)) throw new Error(`the ${c} cut is missing: the day is the pair (--cut ${c === 'long' ? 'short' : 'long'} delivers the one that passed, DAILY.md step 10)`);
  const want = [];
  for (const c of cuts) {
    const info = readJSON(path.join(run, c, 'timeline.json')), base = fileBase(info, c);
    want.push([`${base}.mp4`, `${base}.mp4`]);
    if (c !== 'x') want.push([`${base}-sheet.jpg`, `${base}-sheet.jpg`]);
  }
  want.push(['post.md', 'post-copy.md']);
  if (cuts.includes('long')) want.push(['chapters.txt', 'chapters.txt']);
  const missing = want.filter(([f]) => !fs.existsSync(path.join(run, f))).map(([f]) => f);
  if (missing.length) throw new Error(`missing in ${run}: ${missing.join(', ')}`);
  fs.mkdirSync(dest, { recursive: true });
  const out = want.map(([f, name]) => { const p = path.join(dest, name); fs.copyFileSync(path.join(run, f), p); return p; });
  return { dest, files: out, meta };
}

const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const tick = (on, text) => `${on ? '[x]' : '[ ]'} ${text}`;
/** a section of a markdown file (the lines under "## <name>" up to the next heading); null when the file or the
 *  heading is missing */
function section(file, name) {
  if (!fs.existsSync(file)) return null;
  const L = fs.readFileSync(file, 'utf8').split('\n'), i = L.findIndex(l => l.trim().toLowerCase() === `## ${name}`.toLowerCase());
  if (i < 0) return null;
  const out = []; for (let k = i + 1; k < L.length && !/^#{1,2} /.test(L[k]); k++) out.push(L[k]);
  return out;
}
/** the BRIEF of a run: the tick list of DAILY.md step 9, one line each, ticked from the records on disk or left to the
 *  session to tick or explain; o.session (null) skips reading the transcript; o.topicDir reads another topic folder's
 *  PROGRESS.md and script.md (the checks) */
export function brief(run, o = {}) {
  const meta = readJSON(path.join(run, 'run.json')), slug = meta.slug, L = [];
  const qf = path.join(run, 'qa.json'), q = fs.existsSync(qf) ? readJSON(qf) : null;
  const cuts = Object.keys(CUTS).filter(c => fs.existsSync(path.join(run, c, 'timeline.json')));
  const tdir = o.topicDir || (fs.existsSync(path.join(KIT, 'topics', slug)) ? path.join(KIT, 'topics', slug) : path.join(KIT, 'examples', slug));
  const topic = (() => { try { return readJSON(path.join(tdir, 'topic.json')); } catch { return null; } })();
  L.push(`BRIEF ${slug} ${meta.date}${meta.lang ? ' ' + meta.lang : ''} (DAILY.md step 9: paste into the message; tick or explain every line)`);
  // QA
  if (!q) L.push(tick(false, `QA: no qa.json in ${path.basename(run)} (run node tools/qa.mjs ${path.relative(KIT, run)})`));
  else {
    const failed = (q.reports || []).flatMap(r => r.checks.filter(c => !c.ok && !c.held).map(c => `${r.name}: ${c.id}`));
    L.push(tick(q.ok && !failed.length, q.ok && !failed.length ? `QA GREEN at QA v${q.qaVersion ?? meta.qaVersion} (${(q.reports || []).length} reports${q.held ? `, ${q.held} HELD` : ''})` : `QA: ${failed.length} FAILED at QA v${q.qaVersion ?? meta.qaVersion}: ${failed.slice(0, 6).join('; ')}`));
  }
  // sync
  const st = readStamp();
  L.push(tick(!!st && st.ok && st.date === today() && !st.localOnly, !st ? 'sync: no stamp (node tools/sync.mjs did not run)' : `sync: ${st.date}${st.date !== today() ? ' (not today)' : ''}, ${st.localOnly ? 'LOCAL ONLY: the ledger may miss earlier days, say so' : `${st.branches} branches read`}, ${st.days} days${st.warnings?.length ? `, warnings: ${st.warnings.join('; ')}` : ''}`));
  L.push(tick(false, 'selftest passed today (not on record: tick it from step 0\'s run, or say what failed)'));
  // the review round(s), from PROGRESS.md: one list item per finding (- or 1.), tagged BLOCKING, NON-BLOCKING or KEPT
  // WITH REASON as a word; the section's prose (the scaffold names the three tags) is never an item
  const pf = path.join(tdir, 'PROGRESS.md'), rr = section(pf, 'review rounds'), items = (rr || []).filter(l => /^\s*(?:[-*]|\d+\.)\s/.test(l) && /\b(?:NON-BLOCKING|BLOCKING|KEPT WITH REASON)\b/.test(l));
  const blocking = items.filter(l => /\bBLOCKING\b/.test(l) && !/NON-BLOCKING/.test(l)).length, non = items.filter(l => /NON-BLOCKING/.test(l)).length, kept = items.filter(l => /KEPT WITH REASON/.test(l)).length;
  L.push(tick(items.length > 0, rr === null ? `review round: ${fs.existsSync(pf) ? 'PROGRESS.md has no "## review rounds" section' : 'no PROGRESS.md in the topic'} (step 3b: facts n blocking fixed / frames n blocking fixed / rounds run)` : !items.length ? 'review round: no findings listed under "## review rounds" in PROGRESS.md (one list item per finding, tagged BLOCKING / NON-BLOCKING / KEPT WITH REASON): say the rounds run, or that the round found nothing' : `review round: ${items.length} item(s) in PROGRESS.md (${blocking} BLOCKING, ${non} NON-BLOCKING, ${kept} KEPT WITH REASON): say the rounds run and what was fixed`));
  // frames and crops read
  const stills = cuts.map(c => `${c} ${fs.existsSync(path.join(run, c, 'stills')) ? fs.readdirSync(path.join(run, c, 'stills')).filter(f => /\.(jpg|png)$/.test(f)).length : 0} stills`);
  const cropsOf = cuts.map(c => { const jf = path.join(run, c, 'crops', 'crops.json'); if (!fs.existsSync(jf)) return `${c} none`; const J = readJSON(jf), pals = [...new Set(J.crops.map(x => x.palette))]; return `${c} ${J.crops.length} in ${pals.join(' + ')}`; });
  const noCrops = cropsOf.some(x => / none$/.test(x));
  L.push(tick(!noCrops, `frames and crops on record: ${stills.join(', ')} (<run>/<cut>/stills; say how many you read per aspect, six at least); crops: ${cropsOf.join(', ')}${noCrops ? ` (node tools/crops.mjs ${path.relative(KIT, run)} writes them)` : ' (say that both palettes\' sheets were read)'}`));
  // the parts floor, per cut
  const parts = q ? (q.reports || []).filter(r => / static$/.test(r.name)).map(r => { const c = r.checks.find(x => x.id === 'parts'); return c ? `${(/ (long|short|x) \(/.exec(r.name) || [, '?'])[1]}: ${c.detail}${c.held ? ' (HELD)' : ''}` : null; }).filter(Boolean) : [];
  L.push(tick(parts.length > 0 && !/\bonly\b/.test(parts.join(' ')), parts.length ? `parts floor: ${parts.join('; ')}` : 'parts floor: no parts check in qa.json (QA v3+ records the fewest solids under a caption per cut)'));
  // the size tier (script.md ## Size) and the measured times (run.json timings, PROGRESS.md timings)
  const size = (section(path.join(tdir, 'script.md'), 'Size') || []).map(l => l.trim()).filter(Boolean)[0];
  const T = meta.timings || {}, tl = Object.entries(T).map(([k, v]) => `${k} ${v}`).join(', ');
  const dated = (section(pf, 'timings') || []).map(l => l.trim()).filter(l => /^- .+:\s*\S/.test(l)).length;
  L.push(tick(!!size && !/^Figure \(40-80 parts/.test(size), `size tier: ${size || '(write it in script.md under ## Size: Figure or Hero, and why)'}; make ${meta.totalSeconds ?? '?'} s (${tl || 'no timings'}); PROGRESS.md timings: ${dated} step(s) dated (report the measured step times, never a promised one)`));
  // minutes and tokens: the ledger entry, else this session so far
  const ledger = readJSON(path.join(KIT, 'ledger.json')), day = ledger.days.find(d => d.slug === slug && d.date === meta.date);
  const S = o.session === undefined ? fromThisSession() : o.session;
  L.push(tick(!!(day && day.minutes) || !!S, day && day.minutes ? `minutes and tokens: ${describe(day)} (ledger ${day.date})` : `minutes and tokens: ${S ? describe(S) + ' this session so far (the ledger entry records them at step 8)' : 'no session transcript: pass --minutes and --tokens to ledger.mjs add and say them'}${day && !day.minutes ? '; the ledger entry has none' : ''}`));
  L.push(tick(false, 'beats dropped: none / which and why (both cuts still in their windows)'));
  L.push(tick(true, meta.date > today() ? `the day is dated ${meta.date}, after today (${today()}): say so (DAILY.md step 4)` : `date: ${meta.date}${meta.date < today() ? ` (before today ${today()}: an older run)` : ' (today)'}`));
  L.push(tick(false, 'push: after step 8, accepted / refused and why (a refused push means tomorrow cannot see today)'));
  // uncommitted files outside the topic and the ledger (DAILY.md step 8): kit work the daily job never commits
  const fp = kitFingerprint(), outside = fp.changed.filter(f => !f.startsWith(`topics/${slug}/`) && f !== 'ledger.json');
  const kitHash = (meta.kit || fp.kit || '?').slice(0, 10);
  L.push(tick(!outside.length, outside.length ? `uncommitted outside topics/${slug} and ledger.json: ${outside.join(', ')} (kit work made today; the daily job does not commit it: name each; run.json kit ${kitHash}${meta.kitDirty ? ', made with DIRTY kit files' : ''})` : `uncommitted kit files: none outside topics/${slug} and ledger.json (kit ${kitHash})`));
  // X: which file
  const dS = meta.durations?.short, dX = meta.durations?.x;
  L.push(tick(true, dX ? `X: ${path.basename(meta.files.x)} (the X trim, ${mmss(dX)}; the vertical cut is ${mmss(dS)})` : dS && dS <= 140 ? `X: ${path.basename(meta.files.short)} (the vertical cut, ${mmss(dS)}, fits 2:20)` : dS ? `X: no trim and the vertical cut is ${mmss(dS)}, over 2:20: post a link-free teaser and say so` : 'X: no vertical cut in this run'));
  if (topic?.post?.disclaimer) L.push(tick(true, 'the post carries its disclaimer (topic.json post.disclaimer)'));
  return L;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args();
  if (a.brief && a._[0]) { brief(path.resolve(a._[0])).forEach(l => console.log(l)); process.exit(0); }
  if (!a._[0] || !a.to || a.to === true) { console.error('usage: node tools/deliver.mjs out/<date>-<slug> --to <scratchpad>/<date>-<slug> [--cut long|short]  |  node tools/deliver.mjs out/<date>-<slug> --brief'); process.exit(2); }
  try {
    const r = deliver(path.resolve(a._[0]), a.to, { cut: a.cut });
    log(`deliver: ${r.files.length} files for ${r.meta.slug} ${r.meta.date} in ${r.dest} (send every one with SendUserFile):`);
    r.files.forEach(f => console.log(f));
    console.log('');
    brief(path.resolve(a._[0])).forEach(l => console.log(l));
  } catch (e) { console.error('deliver FAILED: ' + e.message); process.exit(1); }
}
