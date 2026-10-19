// Shared helpers for the explainer tools: paths, arguments, the browser, ffmpeg.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');          // marketing/explainers
export const REPO = path.resolve(KIT, '../..');
export const OUT = path.join(KIT, 'out');
export const CHROME = process.env.CHROME || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
export const FFMPEG = process.env.FFMPEG || '/usr/local/bin/ffmpeg';
export const ASPECTS = { '16x9': { width: 1920, height: 1080 }, '9x16': { width: 1080, height: 1920 } };
export const PALETTES = JSON.parse(fs.readFileSync(path.join(KIT, 'palettes.json'), 'utf8'));

/** --key value / --flag arguments plus positionals */
export function args(argv = process.argv.slice(2)) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) { const k = a.slice(2); const v = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true; o[k] = v; }
    else o._.push(a);
  }
  return o;
}
/** the topic folder for a slug: topics/<slug> (daily work) or examples/<slug>; it holds world.ts, long.ts, short.ts */
export function sceneDir(slug) {
  for (const base of ['topics', 'examples']) { const d = path.join(KIT, base, slug); if (fs.existsSync(path.join(d, 'world.ts'))) return d; }
  throw new Error(`no topic "${slug}": expected topics/${slug}/world.ts (+ long.ts, short.ts) or examples/${slug}/world.ts`);
}
/** every topic slug (examples and daily topics) */
export function allTopics() {
  const out = [];
  for (const base of ['examples', 'topics']) { const d = path.join(KIT, base); if (!fs.existsSync(d)) continue; for (const s of fs.readdirSync(d)) if (fs.existsSync(path.join(d, s, 'world.ts'))) out.push({ slug: s, kind: base, dir: path.join(d, s) }); }
  return out;
}
/** the cuts: long = 16:9 (YouTube), short = 9:16 (Shorts, Reels, TikTok, X, LinkedIn), x = the short's X trim */
export const CUTS = { long: { aspect: '16x9', file: 'youtube-16x9' }, short: { aspect: '9x16', file: 'vertical-9x16' }, x: { aspect: '9x16', file: 'x-9x16' } };
export const X_LIMIT = 140;
/** THE length windows (s), stated once; the kit carries the same numbers (kit/src/pacing.ts WINDOWS, checked by
 *  selftest): long 4:40-5:20 (about 5 minutes, YouTube), short 2:00-2:50 (Shorts, Reels, TikTok; 2:00-2:20 also fits
 *  X), the X trim at most 2:20 */
export const WINDOWS = { long: [280, 320], short: [120, 170], x: [60, X_LIMIT] };
/** the windows per language (the kit's LANG_WINDOWS, the same numbers; selftest checks they match): a narrated cut
 *  cannot read faster than its voice, so the Indic windows run to 5:35 (long) and 2:55 (short; Shorts and Reels stop
 *  at 3:00); the X trim stays at 2:20 */
export const LANG_WINDOWS = {
  en: WINDOWS,
  hi: { long: [280, 335], short: [120, 175], x: [60, X_LIMIT] },
  bn: { long: [280, 335], short: [120, 175], x: [60, X_LIMIT] },
  te: { long: [280, 335], short: [120, 175], x: [60, X_LIMIT] },
};
/** the file name of a cut's deliverable: <slug>-youtube-16x9.mp4, or for a narrated language <slug>-hi-youtube-16x9.mp4,
 *  and a dry run (mock audio, never published) says so in the name: <slug>-hi-vertical-9x16-DRY-mock-audio.mp4 */
export const fileBase = (info, cut) => `${info.slug}${info.lang ? '-' + info.lang : ''}-${CUTS[cut].file}${info.dry ? '-DRY-mock-audio' : ''}`;
/** user-perceived characters (grapheme clusters; identical to code points for Latin text), as the kit counts them */
const SEG = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
export const glyphCount = s => (/[\u0300-\u036f\u0900-\u0dff\u200c\u200d\ufe00-\ufe0f\ud800-\udfff]/.test(s) ? [...SEG.segment(s)].length : [...s].length);
/** the platform ceilings a topic's own window can never pass: Shorts and Reels take 3:00; a long cut stays under 12 min */
const WINDOW_CAP = { long: [120, 720], short: [60, 180] };
/** a topic's recorded window override, checked: topic.json `windows` = { long: { range: [360, 420], decidedBy:
 *  "founder", date: "YYYY-MM-DD", reason: "..." } }. The house windows stay the rule for every other topic; this is for
 *  one topic whose length the founder decided, and QA (qa.mjs), the page (build.mjs) and the selftest all read it from
 *  here, so the decision lives in one file next to the topic. Returns { ranges, notes, problems }. */
export function windowOverride(T) {
  const out = { ranges: {}, notes: {}, problems: [] }, W = T && T.windows;
  if (W === undefined) return out;
  if (!W || typeof W !== 'object' || Array.isArray(W)) { out.problems.push('topic.json windows: an object like {"long": {"range": [360, 420], "decidedBy": "founder", "date": "2026-10-16", "reason": "..."}}'); return out; }
  for (const [cut, o] of Object.entries(W)) {
    if (!WINDOW_CAP[cut]) { out.problems.push(`topic.json windows.${cut}: only the long and short cuts can have a topic window (the X trim's 2:20 is X's limit)`); continue; }
    const r = o && o.range, cap = WINDOW_CAP[cut];
    if (!Array.isArray(r) || r.length !== 2 || !r.every(Number.isFinite) || !(r[0] < r[1])) { out.problems.push(`topic.json windows.${cut}.range: [min, max] in seconds`); continue; }
    if (r[0] < cap[0] || r[1] > cap[1]) { out.problems.push(`topic.json windows.${cut}.range ${r.join('-')} s is outside what the platforms take (${cap.join('-')} s)`); continue; }
    if (!o.decidedBy || !String(o.decidedBy).trim()) out.problems.push(`topic.json windows.${cut}.decidedBy: who decided this length (the founder)`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(o.date || ''))) out.problems.push(`topic.json windows.${cut}.date: when it was decided (YYYY-MM-DD)`);
    if (!o.reason || String(o.reason).trim().length < 10) out.problems.push(`topic.json windows.${cut}.reason: why this topic needs it (one sentence)`);
    if (out.problems.some(p => p.includes(`windows.${cut}.`))) continue;
    out.ranges[cut] = [r[0], r[1]];
    out.notes[cut] = `topic window ${r.join('-')} s, decided by ${o.decidedBy} on ${o.date} (house window ${WINDOWS[cut].join('-')} s)`;
  }
  return out;
}
/** the windows QA holds a topic's cuts to (slug, topic folder or a parsed topic.json) in a language: the house windows
 *  for the language (LANG_WINDOWS; English and no language: WINDOWS) plus a valid topic override, which is a founder
 *  decision about the topic's cut and so holds for every language; `notes` says where a non-house window came from.
 *  The page applies the same rule (kit/src/pacing.ts windowOf(cut, lang)). */
export function windowsFor(topic, lang) {
  let T = topic;
  if (typeof topic === 'string') { const dir = fs.existsSync(path.join(topic, 'topic.json')) ? topic : (() => { try { return sceneDir(topic); } catch { return null; } })(); T = dir && fs.existsSync(path.join(dir, 'topic.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'topic.json'), 'utf8')) : {}; }
  const o = windowOverride(T || {}), H = (lang && LANG_WINDOWS[lang]) || WINDOWS;
  return { long: o.ranges.long || H.long, short: o.ranges.short || H.short, x: H.x, notes: o.notes, ranges: o.ranges };
}
/** anything that looks like a web address or a handle: a URL scheme, www., a dotted name with a 2+ letter ending
 *  (science.nasa.gov, esa.int, youtu.be/x, t.me/x) or an @handle. Used on the post copy, the source titles and every
 *  text the videos show */
export const URL_RE = /(https?:\/\/|www\.|[a-z0-9-]\.[a-z]{2,}(\/|\b)|(^|[\s(])@[a-z0-9_]{2,})/i;
export const buildDir = slug => path.join(OUT, '.build', slug);
export const pageUrl = slug => 'file://' + path.join(buildDir(slug), 'explainer.html');
export const today = () => new Date().toISOString().slice(0, 10);
/** the output folder for a run: out/<date>-<slug>/ */
export const runDir = (slug, date = today()) => path.join(OUT, `${date}-${slug}`);
export function checkAspect(a) { if (!ASPECTS[a]) throw new Error(`aspect must be 16x9 or 9x16, got ${a}`); return a; }
export function checkPalette(p) { if (!PALETTES.palettes[p]) throw new Error(`unknown palette ${p}; one of ${Object.keys(PALETTES.palettes).join(', ')}`); return p; }
/** the colour palettes (kind "colour": colour-light, colour-dark): the only ones that keep every hue a subject names */
export const COLOUR_PALETTES = Object.keys(PALETTES.palettes).filter(p => PALETTES.palettes[p].kind === 'colour');
/** a topic's palette needs (topic.json `palette`): {needsColour: true, why: "..."} for a subject whose colours ARE the
 *  explanation (an aurora's green and red, a rainbow, a flame test): its captions name colours, so both cuts are made
 *  in colour palettes and the mono quota moves to another day. Accepts a parsed topic.json, a topic folder or a slug.
 *  Returns { needsColour, why, problems } */
export function paletteNeeds(topic) {
  let T = topic;
  if (typeof topic === 'string') { const dir = fs.existsSync(path.join(topic, 'topic.json')) ? topic : (() => { try { return sceneDir(topic); } catch { return null; } })(); T = dir && fs.existsSync(path.join(dir, 'topic.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'topic.json'), 'utf8')) : {}; }
  const P = T && T.palette, out = { needsColour: false, why: '', problems: [] };
  if (P === undefined) return out;
  if (!P || typeof P !== 'object' || Array.isArray(P) || typeof P.needsColour !== 'boolean') { out.problems.push('topic.json palette: {"needsColour": true, "why": "its captions name the colours it shows"}'); return out; }
  if (P.needsColour && (!P.why || String(P.why).trim().length < 10)) out.problems.push('topic.json palette.why: say why this topic needs colour (one sentence)');
  out.needsColour = P.needsColour; out.why = String(P.why || '');
  return out;
}

let pw = null;
export async function chromium() {
  if (!pw) pw = await import('playwright-core');
  return pw.chromium.launch({ executablePath: CHROME, args: ['--disable-gpu', '--force-color-profile=srgb', '--autoplay-policy=no-user-gesture-required'] });
}
/** a page with the built explainer loaded for a cut and palette; returns [page, info] */
export async function openPage(browser, slug, cut, palette, o = {}) {
  if (!CUTS[cut]) throw new Error(`cut must be long, short or x, got ${cut}`);
  const { width, height } = ASPECTS[CUTS[cut].aspect];
  const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: o.dsf || 1 });
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await p.goto(pageUrl(slug) + '?still');
  // a narrated language: the narration (built from the stored clips by tools/voice.mjs) goes in with the cut
  const info = await p.evaluate(o2 => window.load(o2), { cut, palette, fps: o.fps || 30, ...(o.voice ? { lang: o.voice.lang, voice: o.voice } : {}) });
  if (errors.length) throw new Error(`page errors in ${slug}: ${errors.join(' | ')}`);
  p._errors = errors;
  return [p, info];
}
export function ffmpeg(argv, o = {}) {
  const r = spawnSync(FFMPEG, ['-hide_banner', ...argv], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0 && !o.allowFail) throw new Error(`ffmpeg ${argv.join(' ')}\n${r.stderr.slice(-3000)}`);
  return o.stdout ? (r.stdout || '') + (r.stderr || '') : (r.stderr || '');
}
/** duration (s), size and streams of a media file, from ffmpeg -i (there is no ffprobe here) */
export function probe(file) {
  const e = ffmpeg(['-i', file], { allowFail: true });
  const d = /Duration: (\d+):(\d+):([\d.]+)/.exec(e), v = /Stream #\d+:\d+[^:]*: Video: (\w+)[^\n]*?, (\w+)\([^)]*\)?[^\n]*?, (\d+)x(\d+)/.exec(e) || /Video: (\w+).*?(yuv\w+).*?(\d{3,4})x(\d{3,4})/.exec(e);
  const fps = /(\d+(?:\.\d+)?) fps/.exec(e), a = /Audio: (\w+)[^\n]*?(\d+) Hz/.exec(e), prof = /Video: h264 \((\w+)\)/.exec(e);
  return { duration: d ? (+d[1]) * 3600 + (+d[2]) * 60 + (+d[3]) : 0, vcodec: v && v[1], pix: v && v[2], width: v ? +v[3] : 0, height: v ? +v[4] : 0, fps: fps ? +fps[1] : 0,
    acodec: a && a[1], rate: a ? +a[2] : 0, profile: prof && prof[1], faststart: null, raw: e };
}
/** moov before mdat (faststart) */
export function isFaststart(file) {
  const fd = fs.openSync(file, 'r'), b = Buffer.alloc(1 << 16); fs.readSync(fd, b, 0, b.length, 0); fs.closeSync(fd);
  const m = b.indexOf('moov'), d = b.indexOf('mdat');
  return m >= 0 && (d < 0 || m < d);
}
/** the kit a run was made with, for run.json, the ledger and the delivery BRIEF: the repository's HEAD commit (kit) and
 *  what git sees changed under marketing/explainers (changed: every modified, added or untracked path relative to
 *  this folder; kitFiles: those outside topics/ and ledger.json, the kit work the daily job never commits; kitDirty:
 *  whether there are any). Outside a git checkout every field is null or empty, never a throw */
export function kitFingerprint() {
  const git = argv => { const r = spawnSync('git', ['-C', REPO, ...argv], { encoding: 'utf8', maxBuffer: 1 << 24 }); return r.status === 0 ? r.stdout : null; };
  const kit = (git(['rev-parse', 'HEAD']) || '').trim() || null;
  const rel = path.relative(REPO, KIT).split(path.sep).join('/') + '/';
  const changed = (git(['status', '--porcelain', '--', rel]) || '').split('\n').filter(Boolean).map(l => l.slice(3).replace(/^.* -> /, '')).filter(f => f.startsWith(rel)).map(f => f.slice(rel.length));
  const kitFiles = changed.filter(f => !f.startsWith('topics/') && f !== 'ledger.json' && !f.startsWith('out/'));
  return { kit, kitDirty: kitFiles.length > 0, kitFiles, changed };
}
export function log(...a) { console.log(...a); }
export function writeJSON(f, o) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(o, null, 1) + '\n'); }
export function readJSON(f) { return JSON.parse(fs.readFileSync(f, 'utf8')); }
