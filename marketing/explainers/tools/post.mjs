// node tools/post.mjs <run dir>
// Writes the run's chapters.txt (YouTube chapter timestamps from the long cut) and post.md (the copy for every channel)
// from the topic's topic.json "post" block and the timelines. Checks the copy rules: a YouTube title under 70
// characters, 3-5 hashtags, no URL anywhere, the sources line, and "Archie & Anie. Coming soon." on every post.
import fs from 'node:fs';
import path from 'node:path';
import { args, readJSON, sceneDir, log, X_LIMIT, CUTS } from './lib.mjs';

const ts = s => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`; };
export const URL_RE = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|app|io|net|org|ai|co|dev)\b)/i;
export function chaptersTxt(info) { return info.chapters.map((c, i) => `${ts(i === 0 ? 0 : c.at)} ${c.title}`).join('\n') + '\n'; }

export function writePost(run) {
  const meta = readJSON(path.join(run, 'run.json')), topic = readJSON(path.join(sceneDir(meta.slug), 'topic.json')), P = topic.post || {};
  const long = fs.existsSync(path.join(run, 'long', 'timeline.json')) ? readJSON(path.join(run, 'long', 'timeline.json')) : null;
  const short = fs.existsSync(path.join(run, 'short', 'timeline.json')) ? readJSON(path.join(run, 'short', 'timeline.json')) : null;
  const problems = [];
  const title = P.youtubeTitle || topic.topic;
  if ([...title].length >= 70) problems.push(`YouTube title is ${[...title].length} characters (keep it under 70)`);
  const tags = P.hashtags || [];
  if (tags.length < 3 || tags.length > 5) problems.push(`${tags.length} hashtags (use 3-5)`);
  const srcLine = 'Sources: ' + topic.sources.map(s => s.title).join('; ') + '.';
  const sign = 'Archie & Anie. Coming soon.';
  const chapters = long ? chaptersTxt(long) : '';
  if (long) fs.writeFileSync(path.join(run, 'chapters.txt'), chapters);
  const overX = short && short.duration > X_LIMIT;
  const vertical = (channel, extra = '') => [`### ${channel}`, '', P.hook || '', ...(P.lines || []).slice(0, 3), '', tags.join(' '), '', srcLine, '', sign, extra ? '\n' + extra : ''].join('\n');
  const md = [`# ${topic.topic} · ${meta.date}`, '',
    `Files: ${Object.values(meta.files || {}).map(f => path.basename(f)).join(', ')}`, '',
    `## YouTube (16:9 long cut, ${long ? ts(long.duration) : '-'})`, '', `**Title:** ${title}`, '', '**Description:**', '', P.hook || '', '', ...(P.lines || []), '',
    'Chapters:', chapters.trim(), '', srcLine, '', sign, '', `**Tags:** ${(P.tags || []).join(', ')}`, '',
    `## Vertical (9:16 short cut, ${short ? ts(short.duration) : '-'})`, '',
    vertical('YouTube Shorts'), vertical('Instagram Reels'), vertical('TikTok'),
    vertical('X', overX ? `(the vertical cut is ${ts(short.duration)}, over X's 2:20 for accounts without Premium: post ${meta.slug}-${CUTS.x.file}.mp4 here)` : `(${short ? ts(short.duration) : '-'} fits X's 2:20 limit)`),
    vertical('LinkedIn'), ''].join('\n');
  if (URL_RE.test(md.replace(/^Files:.*$/m, ''))) problems.push('the copy contains a URL or a domain: remove it');
  fs.writeFileSync(path.join(run, 'post.md'), md);
  return { problems, chapters, file: path.join(run, 'post.md') };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args(); if (!a._[0]) { console.error('usage: node tools/post.mjs <run dir>'); process.exit(2); }
  const r = writePost(path.resolve(a._[0]));
  log(r.file); r.problems.forEach(p => log('  ! ' + p)); process.exit(r.problems.length ? 1 : 0);
}
