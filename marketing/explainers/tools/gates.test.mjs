// node --test tools/gates.test.mjs       (npm test runs every tools/*.test.mjs; tools/selftest.mjs spawns that once)
// The planted-fault controls of the gates that are not QA (ruling Q7): the refusals the unattended day relies on,
// each triggered on purpose through the exported functions on a temp run folder, a temp ledger and temp topic folders,
// never by running a delivery or writing the real ledger:
//   - deliver.mjs deliver(): a run that is not QA green, --cut of the wrong name or of a cut that is not green, a
//     --dry run, a narrated run that is not approved, a run without its post copy, a destination inside the
//     repository, a missing cut, missing files; then the same run delivered whole and with --cut long; brief() says
//     when a day is dated after today (DAILY.md step 4 lets a late day take tomorrow's date, and the BRIEF must say so);
//   - ledger.mjs addDay(): a narrated run, an unknown topic, a run that is not green, no qaVersion, a repeated date, a
//     repeated topic, a palette pair that breaks the rules; then a day recorded into a temp copy of the real ledger;
//   - rules.mjs topicProblems(): every refusal on a daily topic's paperwork (sources, scaffold text, a title or a post
//     that looks like a web address or a handle, hashtags, the Shorts title, the trend, an episode number, the script
//     scaffold, a window or palette record without its reason, an import outside the kit, the icon archive);
//   - lib.mjs URL_RE (the no-url gate of the post copy, the source titles and every text on screen) and post.mjs
//     checkPostMd() on a post with an address in it.
// The run's timelines are the fixture of tools/qa.test.mjs (wind-turbine, both cuts), so post.mjs writes a real post.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { KIT, REPO, URL_RE, today } from './lib.mjs';
import { deliver, brief } from './deliver.mjs';
import { writePost, checkPostMd } from './post.mjs';
import { addDay } from './ledger.mjs';
import { topicProblems } from './rules.mjs';
import { pick, checkHistory } from './pick-palettes.mjs';

const FIX = JSON.parse(fs.readFileSync(path.join(KIT, 'tools/fixtures/wind-turbine-registry.json'), 'utf8'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gates-'));
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
const throws = (fn, re) => assert.throws(fn, e => { assert.match(e.message, re); return true; });
const SLUG = 'wind-turbine', DATE = '2030-01-01';
/** a run folder under tmp: run.json from `meta` over a green English pair, the two timelines (the fixture's), and
 *  o.files (empty deliverables), o.qa (a qa.json), o.post (post.md and chapters.txt written by post.mjs) */
function runDir(name, meta = {}, o = {}) {
  const run = path.join(tmp, `${DATE}-${name}`);
  fs.rmSync(run, { recursive: true, force: true });
  for (const cut of o.cuts || ['long', 'short']) { fs.mkdirSync(path.join(run, cut), { recursive: true }); fs.writeFileSync(path.join(run, cut, 'timeline.json'), JSON.stringify(FIX[cut].info)); }
  fs.mkdirSync(run, { recursive: true });
  const M = { slug: SLUG, date: DATE, topic: 'How a wind turbine makes electricity', qa: 'green', qaVersion: 4, palettes: { '16x9': 'colour-light', '9x16': 'mono-dark' }, durations: { long: 303, short: 151.5 }, files: { long: `/x/${SLUG}-youtube-16x9.mp4`, short: `/x/${SLUG}-vertical-9x16.mp4` }, kit: 'abc123', kitDirty: false, page: 'p1', sources: [], ...meta };
  fs.writeFileSync(path.join(run, 'run.json'), JSON.stringify(M));
  if (o.qa) fs.writeFileSync(path.join(run, 'qa.json'), JSON.stringify(o.qa));
  if (o.post) writePost(run);
  (o.files || []).forEach(f => fs.writeFileSync(path.join(run, f), ''));
  return run;
}
const DELIVERABLES = [`${SLUG}-youtube-16x9.mp4`, `${SLUG}-youtube-16x9-sheet.jpg`, `${SLUG}-vertical-9x16.mp4`, `${SLUG}-vertical-9x16-sheet.jpg`];
const dest = name => path.join(tmp, 'out', name);

/* ---------- deliver.mjs ---------- */
test('deliver refuses a run that is not QA green', () => throws(() => deliver(runDir('red', { qa: 'red' }), dest('red')), /is not QA green \(red\): fix it and re-make, never deliver it/));
test('deliver refuses a run with no QA yet', () => throws(() => deliver(runDir('noqa', { qa: undefined }), dest('noqa')), /is not QA green \(no QA yet\)/));
test('deliver refuses --cut of a name that is not long or short', () => throws(() => deliver(runDir('cutx'), dest('cutx'), { cut: 'x' }), /^--cut: long or short$/));
test('deliver refuses a --dry run (mock audio)', () => throws(() => deliver(runDir('dry', { dry: true }), dest('dry')), /is a --dry run \(MOCK audio\): it is never delivered/));
test('deliver refuses a narrated run whose text is not approved', () => throws(() => deliver(runDir('hi', { lang: 'hi' }), dest('hi')), /the Hindi text is not approved \(no approval\.json\): a narrated cut is delivered only after the founder signs it off/));
test('deliver refuses a run without its post copy', () => throws(() => deliver(runDir('nopost'), dest('nopost')), /post\.md has 1 problem\(s\): no post\.md yet/));
test('deliver refuses a destination inside the repository', () => throws(() => deliver(runDir('inside', {}, { post: true }), path.join(REPO, 'x')), /is inside the repository: deliverables go to the session's scratchpad/));
test('deliver refuses a missing cut (the day is the pair)', () => throws(() => deliver(runDir('nolong', {}, { post: true, cuts: ['short'] }), dest('nolong')), /the long cut is missing: the day is the pair \(--cut short delivers the one that passed/));
test('deliver refuses a run whose files are missing', () => throws(() => deliver(runDir('nofiles', {}, { post: true }), dest('nofiles')), new RegExp(`missing in .*: ${SLUG}-youtube-16x9\\.mp4, ${SLUG}-youtube-16x9-sheet\\.jpg, ${SLUG}-vertical-9x16\\.mp4, ${SLUG}-vertical-9x16-sheet\\.jpg`)));
test('deliver copies the whole green pair, the post copy and the chapters outside the repository', () => {
  const r = deliver(runDir('green', {}, { post: true, files: DELIVERABLES }), dest('green'));
  assert.deepEqual(r.files.map(f => path.basename(f)), [...DELIVERABLES, 'post-copy.md', 'chapters.txt']);
  assert.ok(r.files.every(f => fs.existsSync(f) && f.startsWith(dest('green'))));
  assert.equal(r.meta.slug, SLUG);
});
/** a qa.json whose long cut's static and file reports are green (or not), the short's red */
const qaOf = longOk => ({ ok: false, qaVersion: 4, reports: [{ name: `${SLUG} long (16x9, colour-light) static`, checks: [{ id: 'parts', ok: longOk }] }, { name: `${SLUG}-youtube-16x9.mp4`, checks: [{ id: 'format', ok: true }] }, { name: `${SLUG} short (9x16, mono-dark) static`, checks: [{ id: 'overlap', ok: false }] }] });
test('deliver --cut long delivers the one cut that passed when every report of that cut is green', () => {
  const r = deliver(runDir('cutlong', { qa: 'red' }, { post: true, files: DELIVERABLES, qa: qaOf(true) }), dest('cutlong'), { cut: 'long' });
  assert.deepEqual(r.files.map(f => path.basename(f)), [DELIVERABLES[0], DELIVERABLES[1], 'post-copy.md', 'chapters.txt']);
});
test('deliver --cut long refuses a long cut with a failed check', () => throws(() => deliver(runDir('cutred', { qa: 'red' }, { post: true, files: DELIVERABLES, qa: qaOf(false) }), dest('cutred'), { cut: 'long' }), /long cut is not QA green \(red\)/));
test('deliver --cut long refuses a run without qa.json', () => throws(() => deliver(runDir('cutnoqa', { qa: 'red' }, { post: true, files: DELIVERABLES }), dest('cutnoqa'), { cut: 'long' }), /long cut is not QA green/));
test('brief says when the day is dated after today, and that today is today', () => {
  const tomorrow = new Date(Date.parse(today()) + 864e5).toISOString().slice(0, 10);
  const late = brief(runDir('late', { date: tomorrow }), { session: null }), now = brief(runDir('now', { date: today() }), { session: null });
  assert.ok(late.some(l => l.includes(`the day is dated ${tomorrow}, after today (${today()}): say so (DAILY.md step 4)`)), late.join('\n'));
  assert.ok(now.some(l => l.includes(`date: ${today()} (today)`)), now.join('\n'));
});

/* ---------- ledger.mjs ---------- */
const LEDGER = path.join(KIT, 'ledger.json');
/** a temp copy of the real ledger, so the rules about yesterday and the week hold as they do on the day */
function ledgerCopy(name) { const f = path.join(tmp, `ledger-${name}.json`); fs.copyFileSync(LEDGER, f); return f; }
const lastDay = JSON.parse(fs.readFileSync(LEDGER, 'utf8')).days.at(-1), nextDate = new Date(Date.parse(lastDay.date) + 864e5).toISOString().slice(0, 10);
const add = (name, meta) => addDay(runDir(name, meta), { file: ledgerCopy(name), session: null });
test('the ledger refuses a narrated run (the English pair is the day)', () => throws(() => add('l-hi', { lang: 'hi', date: nextDate }), /is a hi narrated run: the ledger records the English pair only/));
test('the ledger refuses an unknown topic', () => throws(() => add('l-unknown', { slug: 'zz-no-such-topic', date: nextDate }), /no topic "zz-no-such-topic"/));
test('the ledger refuses a run that is not QA green', () => throws(() => add('l-red', { qa: 'red', date: nextDate }), /is not QA green \(red\): record only what was delivered/));
test('the ledger refuses a run with no qaVersion', () => throws(() => add('l-nover', { qaVersion: undefined, date: nextDate }), /has no qaVersion in run\.json \(made by an older make\.mjs\): re-make it/));
test('the ledger refuses a repeated date', () => throws(() => add('l-date', { date: lastDay.date }), new RegExp(`the ledger already has ${lastDay.date}`)));
test('the ledger refuses a repeated topic', () => throws(() => add('l-slug', { slug: lastDay.slug, date: nextDate }), new RegExp(`topic ${lastDay.slug} was already published`)));
test('the ledger refuses a palette pair that breaks its rules (both cuts in one palette)', () => throws(() => add('l-pal', { date: nextDate, palettes: { '16x9': 'colour-light', '9x16': 'colour-light' } }), /the ledger would break its rules: .*both cuts use colour-light/));
test('the ledger records a green day picked by the palette rules, into the temp copy only', () => {
  const file = ledgerCopy('ok'), L = JSON.parse(fs.readFileSync(file, 'utf8')), pk = pick(L, nextDate), n = L.days.length;
  const e = addDay(runDir('l-ok', { date: nextDate, palettes: { '16x9': pk['16x9'], '9x16': pk['9x16'] } }), { file, session: null });
  assert.equal(e.date, nextDate); assert.equal(e.slug, SLUG); assert.equal(e.qaVersion, 4); assert.equal(e.minutes, null); assert.equal(e.kit, 'abc123'); assert.equal(e.kitDirty, false); assert.equal(e.page, 'p1');
  const after = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(after.days.length, n + 1); assert.deepEqual(checkHistory(after), []);
  assert.equal(JSON.parse(fs.readFileSync(LEDGER, 'utf8')).days.length, n, 'the real ledger is untouched');
});

/* ---------- rules.mjs ---------- */
/** a daily topic folder that passes every rule; plant(T, dir) edits its topic.json (returned) or its files */
function topicDir(name, plant = () => {}) {
  const dir = path.join(tmp, 'topics', name); fs.mkdirSync(dir, { recursive: true });
  const T = { slug: name, topic: 'How a thing works', kind: 'daily', sources: [1, 2, 3].map(i => ({ title: `Publisher ${i}, a real work title`, url: `https://example${i}.org/paper` })),
    trend: { what: 'everyone is asking how the thing works this week', where: ['YouTube', 'news'], seen: '2026-10-19' },
    post: { youtubeTitle: 'How a thing works, step by step', hook: 'A line that stops a scroller.', lines: ['One real line.', 'Another real line.'], hashtags: ['#howitworks', '#engineering', '#science'] } };
  fs.writeFileSync(path.join(dir, 'script.md'), '# A thing\n\nWhy now: it is in the news.\n\n| Chapter | Beat |\n|---|---|\n| One | The thing turns |\n');
  fs.writeFileSync(path.join(dir, 'world.ts'), "import * as K from '../../kit/src';\nexport default { title: 'How a thing works' };\n");
  plant(T, dir);
  fs.writeFileSync(path.join(dir, 'topic.json'), JSON.stringify(T));
  return dir;
}
test('a daily topic with real paperwork passes every rule', () => assert.deepEqual(topicProblems(topicDir('clean')), []));
/** one refusal: the planted topic (its folder numbered: a slug holding the word import would trip the import scanner
 *  itself) has exactly n problems, the first matching re */
let nth = 0;
const refusal = (name, plant, re, n = 1) => test(`rules refuse ${name}`, () => { const P = topicProblems(topicDir(`plant-${++nth}`, plant)); assert.equal(P.length, n, P.join('; ')); assert.match(P[0], re); });
refusal('fewer than three sources', T => { T.sources.pop(); }, /has 2 source\(s\): the long cut needs at least 3/);
refusal('a scaffold source title', T => { T.sources[1].title = 'Source 2'; }, /source 2: give its publisher and title/);
refusal('a source url that is not an address', T => { T.sources[2].url = 'https://...'; }, /source 3: its url is not a real http\(s\) address/);
refusal('a source title that looks like a web address', T => { T.sources[0].title = 'the paper at science.nasa.gov today'; }, /source 1: the title looks like a web address; name the publisher instead/);
refusal('a missing trend (what, where and when)', T => { delete T.trend; }, /trend\.what: say what is trending/, 3);
refusal('a trend without where it was seen', T => { T.trend.where = []; }, /trend\.where: list where it is trending/);
refusal('a YouTube title of 70 characters', T => { T.post.youtubeTitle = 'x'.repeat(70); }, /post\.youtubeTitle must be 1-69 characters \(is 70\)/);
refusal('the scaffold hook', T => { T.post.hook = 'One line that makes a scroller stop.'; }, /post\.hook: write the line that makes a scroller stop/);
refusal('four post lines', T => { T.post.lines = ['a', 'b', 'c', 'd']; }, /post\.lines: one to three real lines/);
refusal('two hashtags', T => { T.post.hashtags = ['#one', '#two']; }, /post\.hashtags: 3-5 hashtags like #howitworks \(has 2\)/);
refusal('a web address in the post', T => { T.post.lines = ['watch the rest at youtu.be/abc']; }, /the post block contains something that looks like a URL, a domain or a handle/);
refusal('a handle in the post', T => { T.post.hook = 'made with @archie'; }, /looks like a URL, a domain or a handle/);
refusal('a Shorts title over 100 characters', T => { T.post.shortsTitle = 'x'.repeat(101); }, /post\.shortsTitle must be 1-100 characters \(is 101\)/);
refusal('a topic window without its reason', T => { T.windows = { long: { range: [360, 420], decidedBy: 'founder', date: '2026-10-19' } }; }, /topic\.json windows\.long\.reason: why this topic needs it/);
refusal('a topic window outside what the platforms take', T => { T.windows = { short: { range: [60, 200], decidedBy: 'founder', date: '2026-10-19', reason: 'a long subject' } }; }, /windows\.short\.range 60-200 s is outside what the platforms take/);
refusal('a colour need without its why', T => { T.palette = { needsColour: true }; }, /topic\.json palette\.why: say why this topic needs colour/);
refusal('an episode number in world.ts', (T, dir) => { fs.writeFileSync(path.join(dir, 'world.ts'), "export default { title: 'x', number: '03' };\n"); }, /world\.ts sets an episode `number`: leave it out/);
refusal('the script scaffold', (T, dir) => { fs.writeFileSync(path.join(dir, 'script.md'), '# x\n\n(what is trending)\n\n| ... | ... |\n'); }, /script\.md is still the scaffold/);
refusal('a missing script', (T, dir) => { fs.rmSync(path.join(dir, 'script.md')); }, /^no script\.md$/);
refusal('an import from outside the kit', (T, dir) => { fs.writeFileSync(path.join(dir, 'world.ts'), "import x from '../../../product/world';\nexport default {};\n"); }, /world\.ts: imports "\.\.\/\.\.\/\.\.\/product\/world", outside the kit and the topic's folder/);
refusal('a package import', (T, dir) => { fs.writeFileSync(path.join(dir, 'world.ts'), "import x from 'three';\nexport default {};\n"); }, /world\.ts: imports "three" \(a topic imports only/);
refusal('a mention of the icon archive', (T, dir) => { fs.writeFileSync(path.join(dir, 'world.ts'), "// drawn from icons-v3\nexport default {};\n"); }, /mentions the icon archive or the sound sprite \(LIC-5 \/ LIC-1\)/);
refusal('the sound sprite', (T, dir) => { fs.writeFileSync(path.join(dir, 'world.ts'), "import x from '../../../public/sfx/story';\nexport default {};\n"); }, /world\.ts: imports "\.\.\/\.\.\/\.\.\/public\/sfx\/story", outside the kit/, 2);
test('an example topic needs no trend', () => assert.deepEqual(topicProblems(topicDir('example', T => { T.kind = 'example'; delete T.trend; })), []));
test('the real example topics pass their paperwork', () => { for (const s of ['wind-turbine', 'satellite-comms']) assert.deepEqual(topicProblems(path.join(KIT, 'examples', s)), [], s); });

/* ---------- the no-url gate ---------- */
test('URL_RE matches addresses, domains and handles, and leaves ordinary prose alone', () => {
  for (const s of ['https://nasa.gov/x', 'http://a.b', 'see www.esa.int', 'science.nasa.gov', 'youtu.be/dQw4', 't.me/channel', 'made by @archie', '(@anie)']) assert.ok(URL_RE.test(s), s);
  for (const s of ['e.g. a turbine', 'i.e. the rotor', '3.5 m/s of wind', '0.5 mm steel', 'Mt. Everest', 'the U.S. DOE', 'Dr. Betz', 'at 2.5x the speed', 'archie@home', 'Sources: NREL/TP-5000-73492']) assert.ok(!URL_RE.test(s), s);
});
test('checkPostMd refuses a post copy with an address in it and passes the one post.mjs writes', () => {
  const run = runDir('post', {}, { post: true }), md = fs.readFileSync(path.join(run, 'post.md'), 'utf8');
  assert.deepEqual(checkPostMd(md), []);
  const P = checkPostMd(md.replace('Wind in. Electricity out.', 'Wind in. Electricity out. Full data at eia.gov.'));
  assert.equal(P.length, 1); assert.match(P[0], /^post\.md line \d+ looks like a URL, a domain or a handle: "Wind in\. Electricity out\. Full data at eia\.gov\./);
});
