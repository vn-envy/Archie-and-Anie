// The topic's paperwork rules, in one place (post.mjs, make.mjs, ledger.mjs and selftest all call topicProblems):
//   - topic.json `sources`: at least 3 (the long cut's depth), each with a real title (publisher and work, 12+
//     characters) and a real http(s) URL; no scaffold placeholder survives; no title looks like a web address
//     (titles are printed in the post copy, which never carries a URL);
//   - a daily topic's `trend`: what is trending, where (at least one place) and when it was seen;
//   - the `post` block: a YouTube title under 70 characters, a hook and 1-3 lines that are not the scaffold's,
//     3-5 hashtags, and nothing that looks like a URL or a handle anywhere in it;
//   - a topic window override (topic.json `windows`, lib.mjs windowOverride) names the cut, its range within what
//     the platforms take, who decided it, when and why;
//   - a palette need (topic.json `palette`, lib.mjs paletteNeeds): {needsColour, why} when the captions name colours;
//   - post.shortsTitle (optional, the YouTube Shorts title): at most 100 characters;
//   - a daily topic's world.ts sets no episode `number` (the examples' 01 and 02 are never published);
//   - script.md exists and is not the scaffold (no "..." table rows, no "(what is trending" placeholder);
//   - world.ts, long.ts and short.ts import only the kit and their own folder, and never the sound sprite
//     (public/sfx, LIC-1). The icon archive (assets/isometry/source/icons-*, public/icon-library) is no longer
//     banned: LIC-5 is written down (THIRD_PARTY_NOTICES.md, "Isometric icon library and kit shapes (LIC-5)"), and
//     the icons are the founder's own work, free to use and change. An archive icon still reaches a topic only through
//     the kit, as isogen does.
import fs from 'node:fs';
import path from 'node:path';
import { readJSON, URL_RE, windowOverride, paletteNeeds } from './lib.mjs';

export const SCAFFOLD = ['Primary or authoritative source', 'Source 2', 'Source 3 (the long cut needs three)', 'One line that makes a scroller stop.', 'One short line.', 'Another short line.', 'https://...'];
const isScaffold = s => SCAFFOLD.some(p => String(s || '').trim() === p || String(s || '').startsWith(p));
const REAL_URL = /^https?:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i;

/** every problem with a topic folder's topic.json, script.md and imports; [] when it is ready to publish */
export function topicProblems(dir, o = {}) {
  const P = [], tj = path.join(dir, 'topic.json');
  if (!fs.existsSync(tj)) return ['no topic.json'];
  let T; try { T = readJSON(tj); } catch (e) { return ['topic.json does not parse: ' + e.message]; }
  const daily = (T.kind || 'daily') === 'daily';
  const src = Array.isArray(T.sources) ? T.sources : [];
  if (src.length < 3) P.push(`topic.json has ${src.length} source(s): the long cut needs at least 3 (publisher and title, plus its URL)`);
  src.forEach((s, i) => {
    if (!s || isScaffold(s.title) || [...String(s.title || '')].length < 12) P.push(`source ${i + 1}: give its publisher and title ("${s?.title ?? ''}")`);
    if (!s || isScaffold(s.url) || !REAL_URL.test(String(s.url || ''))) P.push(`source ${i + 1}: its url is not a real http(s) address ("${s?.url ?? ''}")`);
    if (s && URL_RE.test(String(s.title || ''))) P.push(`source ${i + 1}: the title looks like a web address; name the publisher instead ("${s.title}")`);
  });
  if (daily) {
    const tr = T.trend || {};
    if (!tr.what || String(tr.what).trim().length < 10) P.push('topic.json trend.what: say what is trending (one sentence)');
    if (!Array.isArray(tr.where) || !tr.where.filter(Boolean).length) P.push('topic.json trend.where: list where it is trending (e.g. "YouTube", "Reddit r/space", "news")');
    if (!tr.seen || !String(tr.seen).trim()) P.push('topic.json trend.seen: when it was seen trending (dates)');
  }
  const post = T.post || {};
  const title = post.youtubeTitle || '';
  if (!title || [...title].length >= 70) P.push(`post.youtubeTitle must be 1-69 characters (is ${[...title].length})`);
  if (!post.hook || isScaffold(post.hook)) P.push('post.hook: write the line that makes a scroller stop (the scaffold\'s is still there)');
  const lines = Array.isArray(post.lines) ? post.lines : [];
  if (!lines.length || lines.length > 3 || lines.some(isScaffold)) P.push('post.lines: one to three real lines (no scaffold text)');
  const tags = Array.isArray(post.hashtags) ? post.hashtags : [];
  if (tags.length < 3 || tags.length > 5 || tags.some(h => !/^#[a-z0-9]+$/i.test(h))) P.push(`post.hashtags: 3-5 hashtags like #howitworks (has ${tags.length})`);
  if (URL_RE.test(JSON.stringify(post))) P.push('the post block contains something that looks like a URL, a domain or a handle');
  if (post.shortsTitle !== undefined && (!String(post.shortsTitle).trim() || [...String(post.shortsTitle)].length > 100)) P.push(`post.shortsTitle must be 1-100 characters (is ${[...String(post.shortsTitle)].length})`);
  // a topic window (a founder decision for this topic's length) must say who decided it, when and why
  P.push(...windowOverride(T).problems);
  // a topic whose captions name colours says so (palette.needsColour): the picker and make.mjs keep it in colour
  P.push(...paletteNeeds(T).problems);
  // the examples' episode numbers (01, 02) are never published: a daily topic that copies one tells viewers they
  // missed episodes. Numbering starts only when the founder numbers the published series (then drop this rule)
  const wts = path.join(dir, 'world.ts');
  if (daily && fs.existsSync(wts) && /\bnumber\s*:\s*['"`]\d+/.test(fs.readFileSync(wts, 'utf8'))) P.push('world.ts sets an episode `number`: leave it out (the title card reads HOW IT WORKS); the published series is not numbered');
  const sm = path.join(dir, 'script.md');
  if (!fs.existsSync(sm)) P.push('no script.md');
  else if (daily) { const s = fs.readFileSync(sm, 'utf8'); if (/\(what is trending|\|\s*\.\.\.\s*\||\*\*\[S1\]\*\* \.\.\./.test(s)) P.push('script.md is still the scaffold (fill the why-now, the chapter table and the sources)'); }
  P.push(...importProblems(dir));
  return o.only ? P.filter(o.only) : P;
}
/** a topic may import the kit and its own folder only, and no sound sprite (LIC-1). Archive icons are allowed (LIC-5
 *  is written down), through the kit */
export function importProblems(dir) {
  const P = [];
  dir = path.resolve(dir);
  for (const f of fs.readdirSync(dir).filter(f => /\.(ts|js|mjs|json)$/.test(f))) {
    const s = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const m of s.matchAll(/(?:import|from)\s*(?:[^'"]*?from\s*)?['"]([^'"]+)['"]/g)) {
      const spec = m[1];
      if (!spec.startsWith('.')) { P.push(`${f}: imports "${spec}" (a topic imports only ../../kit/src and its own files)`); continue; }
      const abs = path.resolve(dir, spec), kit = path.resolve(dir, '../../kit');
      if (!(abs.startsWith(dir + path.sep) || abs === dir || abs.startsWith(kit + path.sep) || abs === kit)) P.push(`${f}: imports "${spec}", outside the kit and the topic's folder`);
    }
    if (/public\/sfx|story\.mp3|envato/i.test(s)) P.push(`${f}: mentions the sound sprite (LIC-1): sound with the synth only`);
  }
  return P;
}
