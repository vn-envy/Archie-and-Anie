// node tools/post.mjs <run dir>            write chapters.txt and post.md from topic.json and the timelines, and check them
// node tools/post.mjs <run dir> --check    check post.md exactly as it is written (after a hand edit), change nothing
// The copy for every channel comes from the topic's topic.json "post" block: EDIT topic.json, then rerun this. If
// post.md was edited by hand since this tool wrote it, it is never overwritten: it is checked as written (the text
// that is actually sent), and the tool says so.
// Rules (exit 1 on any problem): the topic paperwork (rules.mjs: >= 3 real sources, the trend, a real hook and
// lines, 3-5 hashtags, no scaffold text); a YouTube title under 70 characters; chapters first at 0:00, >= 3, >= 10 s
// each; nothing anywhere in the copy that looks like a URL, a domain or a handle; "Archie & Anie. Coming soon." on every
// channel; the X post within 280 characters (accounts without Premium).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { args, readJSON, sceneDir, log, X_LIMIT, CUTS, URL_RE, fileBase } from './lib.mjs';
import { topicProblems } from './rules.mjs';
import { loadTranslation, approvalState, LANGS } from './voice-lib.mjs';

export { URL_RE };
export const SIGN = 'Archie & Anie. Coming soon.';
/** every narrated video says so, on every channel (Sarvam's terms; India's synthetic-media rules are with counsel) */
export const DISCLOSE = 'Narration: AI voice (Sarvam Bulbul)';
export const X_CHARS = 280;
const ts = s => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`; };
export function chaptersTxt(info) { return info.chapters.map((c, i) => `${ts(i === 0 ? 0 : c.at)} ${c.title}`).join('\n') + '\n'; }
const sha = s => crypto.createHash('sha1').update(s).digest('hex');
/** the publishers of the sources (the part of each title before its first comma or colon), for the short X line */
const publishers = sources => [...new Set(sources.map(s => String(s.title).split(/[,:(]/)[0].trim()))];
/** the X post: hook, a line, hashtags, a short sources line and the sign, within 280 characters (X counts characters) */
export function xPost(P, sources, extra = []) {
  const tags = (P.hashtags || []).join(' '), pubs = publishers(sources);
  const build = (lines, n) => [P.hook || '', ...lines, '', tags, `Sources: ${pubs.slice(0, n).join(', ')}${pubs.length > n ? ' and others' : ''}.`, ...extra, SIGN].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n');
  for (const [lines, n] of [[(P.lines || []).slice(0, 1), 4], [(P.lines || []).slice(0, 1), 2], [[], 3], [[], 1]]) { const s = build(lines, n); if ([...s].length <= X_CHARS) return s; }
  return build([], 1);
}

/** check a post.md as written: URL / handle anywhere, the sign on every channel, the X section length, the title */
export function checkPostMd(md, o = {}) {
  const problems = [], body = md.replace(/^Files:.*$/m, '');
  body.split('\n').forEach((l, i) => { if (URL_RE.test(l)) problems.push(`post.md line ${i + 1} looks like a URL, a domain or a handle: "${l.trim().slice(0, 80)}"`); });
  const sections = md.split(/^##+ /m).slice(1);
  sections.filter(s => /^(YouTube|YouTube Shorts|Instagram Reels|TikTok|X|LinkedIn)\b/.test(s)).forEach(s => { if (!s.includes(SIGN)) problems.push(`post.md "${s.split('\n')[0]}" has no "${SIGN}"`); });
  if (o.voiced) sections.filter(s => /^(YouTube|YouTube Shorts|Instagram Reels|TikTok|X|LinkedIn)\b/.test(s)).forEach(s => { if (!s.includes(DISCLOSE)) problems.push(`post.md "${s.split('\n')[0]}" does not disclose the AI narration ("${DISCLOSE}")`); });
  const x = /^### X\n([\s\S]*?)(?=^###? |\n?$(?![\s\S]))/m.exec(md);
  if (x) { const text = x[1].replace(/^\(.*\)$/m, '').trim(); if ([...text].length > X_CHARS) problems.push(`the X post is ${[...text].length} characters (X allows ${X_CHARS} without Premium)`); }
  const t = /\*\*Title:\*\* (.*)/.exec(md);
  if (t && [...t[1]].length >= 70) problems.push(`YouTube title is ${[...t[1]].length} characters (keep it under 70)`);
  return problems;
}

export function writePost(run, o = {}) {
  const meta = readJSON(path.join(run, 'run.json')), dir = sceneDir(meta.slug), topic = readJSON(path.join(dir, 'topic.json'));
  let P = topic.post || {};
  const long = fs.existsSync(path.join(run, 'long', 'timeline.json')) ? readJSON(path.join(run, 'long', 'timeline.json')) : null;
  const short = fs.existsSync(path.join(run, 'short', 'timeline.json')) ? readJSON(path.join(run, 'short', 'timeline.json')) : null;
  const problems = topicProblems(dir);
  const file = path.join(run, 'post.md'), stampF = path.join(run, '.post.sha1');
  const handEdited = fs.existsSync(file) && fs.existsSync(stampF) && sha(fs.readFileSync(file, 'utf8')) !== fs.readFileSync(stampF, 'utf8').trim();
  const voiced = !!meta.lang;
  if (o.check || handEdited) {
    if (!fs.existsSync(file)) return { problems: ['no post.md yet: run post.mjs without --check'], file, checkedAsWritten: true };
    const md = fs.readFileSync(file, 'utf8');
    return { problems: [...problems, ...checkPostMd(md, { voiced })], file, checkedAsWritten: true, handEdited };
  }
  // a narrated language: the copy in that language where the topic's translation has it (it is part of what the
  // reviewer approves), the disclosure on every channel, and a dry run says it is not for publishing
  let PL = P, langNote = '';
  if (voiced) {
    const T = loadTranslation(meta.slug, meta.lang), tp = T.post || {};
    PL = { ...P, hook: tp.hook?.text || P.hook, lines: tp.lines ? tp.lines.map(l => l.text) : P.lines };
    const st = approvalState(meta.slug, meta.lang);
    langNote = meta.dry ? `**DRY RUN: the narration is MOCK audio from the local mock Sarvam server, for timing and layout only. Never publish these files.**` : st.ok ? `${LANGS[meta.lang].name} narration approved by ${st.A.by} on ${st.A.on}.` : `**NOT APPROVED: the ${LANGS[meta.lang].name} text is not signed off (${st.why}). Do not publish.**`;
    if (!meta.dry && !st.ok) problems.push(`${meta.lang}: not approved (${st.why})`);
  }
  const P0 = P; P = PL;
  const title = P.youtubeTitle || topic.topic, tags = P.hashtags || [];
  const srcLine = 'Sources: ' + topic.sources.map(s => s.title).join('; ') + '.';
  const chapters = long ? chaptersTxt(long) : '';
  if (long) {
    fs.writeFileSync(path.join(run, 'chapters.txt'), chapters);
    const ch = long.chapters, short10 = ch.filter((c, i) => (ch[i + 1] ? ch[i + 1].at : long.duration) - (i === 0 ? 0 : c.at) < 10);
    if (ch.length < 3 || short10.length) problems.push(`YouTube chapters: ${ch.length} (needs >= 3), under 10 s: ${short10.map(c => c.title).join(', ') || 'none'}`);
  }
  const overX = short && short.duration > X_LIMIT;
  const dis = voiced ? ['', DISCLOSE] : [];
  const vertical = (channel, extra = '') => [`### ${channel}`, '', P.hook || '', ...(P.lines || []).slice(0, 3), '', tags.join(' '), '', srcLine, ...dis, '', SIGN, extra ? '\n' + extra : ''].join('\n');
  const xName = short ? `${fileBase({ ...short, slug: meta.slug }, 'x')}.mp4` : `${meta.slug}-${CUTS.x.file}.mp4`;
  const xNote = overX ? `(the vertical cut is ${ts(short.duration)}, over X's 2:20 for accounts without Premium: post ${xName} here)` : `(${short ? ts(short.duration) : '-'} fits X's 2:20 limit)`;
  const md = [`# ${topic.topic} · ${meta.date}${voiced ? ` · ${LANGS[meta.lang].name} narration` : ''}`, '', ...(langNote ? [langNote, ''] : []),
    `Files: ${Object.values(meta.files || {}).map(f => path.basename(f)).join(', ')}`, '',
    ...(long || !voiced ? [`## YouTube (16:9 long cut, ${long ? ts(long.duration) : '-'})`, '', `**Title:** ${title}`, '', '**Description:**', '', P.hook || '', '', ...(P.lines || []), '',
      'Chapters:', chapters.trim(), '', srcLine, ...dis, '', SIGN, '', `**Tags:** ${(P.tags || []).join(', ')}`, ''] : []),
    `## Vertical (9:16 short cut, ${short ? ts(short.duration) : '-'})`, '',
    vertical('YouTube Shorts'), vertical('Instagram Reels'), vertical('TikTok'),
    `### X\n\n${xPost(P, topic.sources, voiced ? [DISCLOSE] : [])}\n\n${xNote}\n`,
    vertical('LinkedIn'), ''].join('\n');
  P = P0;
  problems.push(...checkPostMd(md, { voiced }));
  fs.writeFileSync(file, md); fs.writeFileSync(stampF, sha(md) + '\n');
  return { problems, chapters, file };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args(); if (!a._[0]) { console.error('usage: node tools/post.mjs <run dir> [--check]'); process.exit(2); }
  const r = writePost(path.resolve(a._[0]), { check: !!a.check });
  log(r.file + (r.checkedAsWritten ? (r.handEdited ? ' (edited by hand: checked as written, not regenerated; delete it to regenerate from topic.json)' : ' (checked as written)') : ''));
  r.problems.forEach(p => log('  ! ' + p)); log(r.problems.length ? `${r.problems.length} problem(s): not ready to post` : 'post copy ok');
  process.exit(r.problems.length ? 1 : 0);
}
