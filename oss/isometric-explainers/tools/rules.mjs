// The topic's paperwork rules, in one place (post.mjs, make.mjs, ledger.mjs, selftest and qa.mjs --static, as its
// "paperwork" line, all call topicProblems):
//   - topic.json `sources`: at least 3 (the long cut's depth), each with a real title (publisher and work, 12+
//     characters) and a real http(s) URL; no scaffold placeholder survives, and no title or URL says PLACEHOLDER (any
//     case); no URL on a reserved example or test domain (example.com, .org, .net and their subdomains; .example,
//     .test, .invalid), on localhost or on a bare IP address; no title looks like a web address (titles are printed in
//     the post copy, which never carries a URL);
//   - a series topic's `trend` (kind "daily"): what is trending, where (at least one place) and when it was seen;
//   - the `post` block: a YouTube title under 70 characters, a hook and 1-3 lines that are not the scaffold's,
//     3-5 hashtags, nothing that looks like a URL or a handle anywhere in it, and no placeholder word (PLACEHOLDER,
//     TODO, TBD, FIXME, lorem ipsum);
//   - a topic window override (topic.json `windows`, lib.mjs windowOverride) names the cut, its range within what
//     the platforms take, who decided it, when and why;
//   - a palette need (topic.json `palette`, lib.mjs paletteNeeds): {needsColour, why} when the captions name colours;
//   - post.shortsTitle (optional, the YouTube Shorts title): at most 100 characters;
//   - a daily topic's world.ts sets no episode `number` (the examples' 01 and 02 are never published);
//   - script.md exists and keeps none of the scaffold's placeholders (the "(what is trending" line, "..." table cells,
//     the "[S1] ..." source line), and every caption cell of its tables (a column headed "Caption...") holds the
//     caption itself: not empty, not "...", not a pointer such as "(see world.ts)" or "as above" (a caption is checked
//     against its sources there); a row of the `hold` beat, or one that says it has no caption, is exempt;
//   - world.ts keeps none of the scaffold's captions, and no on-screen text (text: / short:) says PLACEHOLDER, TODO,
//     TBD, FIXME or lorem ipsum;
//   - world.ts, long.ts and short.ts import only the kit and their own folder, and no audio files (the sound is
//     synthesized by the kit, so every video's audio is licence-free).
import fs from 'node:fs';
import path from 'node:path';
import { readJSON, URL_RE, windowOverride, paletteNeeds, KIT, KIT_IMPORT } from './lib.mjs';

export const SCAFFOLD = ['Primary or authoritative source', 'Source 2', 'Source 3 (the long cut needs three)', 'One line that makes a scroller stop.', 'One short line.', 'Another short line.', 'https://...'];
const isScaffold = s => SCAFFOLD.some(p => String(s || '').trim() === p || String(s || '').startsWith(p));
const REAL_URL = /^https?:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i;
/** words that mark text nobody wrote yet */
const PLACEHOLDER = /placeholder|\b(todo|tbd|fixme)\b|lorem ipsum/i;
/** the captions `explainer new` writes into world.ts (tools/new-topic.mjs) */
export const SCAFFOLD_CAPTIONS = ['Say what the machine does, in one plain sentence', 'One beat, one idea: what this part does and why', 'A recap line: one short sentence per chapter.'];
/** why a source URL is no real source, or '': a reserved example or test domain (example.com, .org, .net and their
 *  subdomains; .example, .test, .invalid, .localhost), localhost, or a bare IP address */
export function badSourceHost(url) {
  let h; try { h = new URL(String(url)).hostname.toLowerCase().replace(/\.$/, ''); } catch { return ''; }
  if (/(^|\.)example\.(com|org|net)$/.test(h) || /(^|\.)(example|test|invalid|localhost)$/.test(h)) return `${h} is a reserved example or test address`;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h) || h.startsWith('[')) return `${h} is an IP address`;
  return '';
}
/** the caption cells of script.md's tables (a column whose header starts with "Caption"): each must hold the caption as
 *  it reads on screen, so it can be checked against its sources. Not empty or "...", not wrapped whole in brackets, not
 *  a pointer ("see world.ts", "as above", "same as the long cut"). A row of the `hold` beat, or one whose cell says
 *  there is no caption, is exempt */
export function captionCellProblems(md) {
  const P = [], lines = String(md).split(/\r?\n/), cells = l => l.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '').split(/(?<!\\)\|/).map(c => c.trim());
  // a pointer: a short cell that starts like one ("see above", "as in the long cut"), or any cell naming a topic file
  const POINTER = /^(see|cf\.?|as (above|below|before|in|for|on)|same as|ditto|idem|unchanged|to come|n\/?a)\b/i, FILE = /\b(world|long|short)\.ts\b|\btopic\.json\b|\bscript\.md\b/i;
  const pointer = s => FILE.test(s) || (POINTER.test(s) && s.split(/\s+/).length <= 6);
  let col = -1;   // -1: not in a table; -2: a table without a caption column; >= 0: the caption column
  for (let i = 0; i < lines.length; i++) {
    if (!/^\s*\|/.test(lines[i])) { col = -1; continue; }
    const c = cells(lines[i]);
    if (col === -1) {
      // a table starts: its header row, then the |---| rule
      const rule = /^\s*\|?\s*:?-{3,}/.test(lines[i + 1] || '');
      col = rule ? c.findIndex(x => /^caption\b/i.test(x)) : -2; if (col === -1) col = -2;
      if (rule) i++;
      continue;
    }
    if (col < 0) continue;
    const cell = c[col] ?? '', beat = (c.find(x => /^`[^`]+`/.test(x)) || '').replace(/^`([^`]+)`.*$/, '$1');
    if (beat === 'hold' || /\bno caption\b|\bcaptionless\b/i.test(cell)) continue;
    const bare = cell.replace(/`[^`]*`/g, '').replace(/\[[^\]]*\]/g, '').replace(/^[\s(*_]+|[\s)*_]+$/g, '');
    const why = !/[\p{L}\p{N}]/u.test(bare) || PLACEHOLDER.test(bare) ? 'is empty or a placeholder' : /^\(.*\)$|^\[.*\]$/.test(cell) || pointer(bare) ? 'points elsewhere instead of holding the caption' : '';
    if (why) P.push(`script.md line ${i + 1}${beat ? ` (\`${beat}\`)` : ''}: the caption cell ${why} ("${cell}"): write the caption as it reads on screen, so it can be checked against its sources`);
  }
  return P;
}

/** every problem with a topic folder's topic.json, script.md and imports; [] when it is ready to publish */
export function topicProblems(dir, o = {}) {
  const P = [], tj = path.join(dir, 'topic.json');
  if (!fs.existsSync(tj)) return ['no topic.json'];
  let T; try { T = readJSON(tj); } catch (e) { return ['topic.json does not parse: ' + e.message]; }
  // a series topic (kind "daily") must say what was trending; any other topic may (kind "topic", the default)
  const daily = T.kind === 'daily';
  const src = Array.isArray(T.sources) ? T.sources : [];
  if (src.length < 3) P.push(`topic.json has ${src.length} source(s): the long cut needs at least 3 (publisher and title, plus its URL)`);
  src.forEach((s, i) => {
    if (!s || isScaffold(s.title) || [...String(s.title || '')].length < 12) P.push(`source ${i + 1}: give its publisher and title ("${s?.title ?? ''}")`);
    else if (/placeholder/i.test(String(s.title))) P.push(`source ${i + 1}: the title is a placeholder ("${s.title}"): give the publisher and title of the page you took the facts from`);
    if (!s || isScaffold(s.url) || !REAL_URL.test(String(s.url || ''))) P.push(`source ${i + 1}: its url is not a real http(s) address ("${s?.url ?? ''}")`);
    else if (/placeholder/i.test(String(s.url))) P.push(`source ${i + 1}: the url is a placeholder ("${s.url}"): give the address of the page you took the facts from`);
    else { const bad = badSourceHost(s.url); if (bad) P.push(`source ${i + 1}: the url points at no real source (${bad}: "${s.url}"): give the address of the page you took the facts from`); }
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
  { const m = PLACEHOLDER.exec(JSON.stringify(post)); if (m) P.push(`the post block still has a placeholder ("${m[0]}"): write the real copy`); }
  if (post.shortsTitle !== undefined && (!String(post.shortsTitle).trim() || [...String(post.shortsTitle)].length > 100)) P.push(`post.shortsTitle must be 1-100 characters (is ${[...String(post.shortsTitle)].length})`);
  // a topic window (a publisher decision for this topic's length) must say who decided it, when and why
  P.push(...windowOverride(T).problems);
  // a topic whose captions name colours says so (palette.needsColour): the picker and make.mjs keep it in colour
  P.push(...paletteNeeds(T).problems);
  // the examples' episode numbers (01, 02) are never published: a daily topic that copies one tells viewers they
  // missed episodes. Numbering starts only when the publisher numbers the published series (then drop this rule)
  const wts = path.join(dir, 'world.ts'), ws = fs.existsSync(wts) ? fs.readFileSync(wts, 'utf8') : '';
  if (daily && /\bnumber\s*:\s*['"`]\d+/.test(ws)) P.push('world.ts sets an episode `number`: leave it out (the title card reads HOW IT WORKS); the published series is not numbered');
  // placeholders left in world.ts: the scaffold's captions, or on-screen text (text: / short:) nobody wrote yet
  const scaf = SCAFFOLD_CAPTIONS.filter(c => ws.includes(c));
  if (scaf.length) P.push(`world.ts still has ${scaf.length} of the scaffold's captions ("${scaf[0]}..."): write the topic's own beats`);
  const ph = [...ws.matchAll(/\b(?:text|short)\s*:\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)].map(m => m[2]).filter(s => PLACEHOLDER.test(s));
  if (ph.length) P.push(`world.ts: ${ph.length} on-screen text(s) still a placeholder ("${ph[0]}"): write the words that go on screen`);
  const sm = path.join(dir, 'script.md');
  if (!fs.existsSync(sm)) P.push('no script.md');
  else {
    const s = fs.readFileSync(sm, 'utf8');
    // the scaffold's placeholders (explainer new): the why-now line, "..." table cells, the "[S1] ..." source line
    const left = [[/\(what is trending/, 'the "Why now: (what is trending ..." line'], [/\|\s*\.\.\.\s*\|/, '"..." table cells'], [/\*\*\[S1\]\*\* \.\.\./, 'the "[S1] ..." source line']].filter(([re]) => re.test(s)).map(([, w]) => w);
    if (left.length) P.push(`script.md still has the scaffold's placeholders (${left.join(', ')}): fill them in${daily || !/what is trending/.test(left.join()) ? '' : ' (a topic that is not a series day may delete the why-now line instead)'}`);
    P.push(...captionCellProblems(s));
  }
  P.push(...importProblems(dir));
  return o.only ? P.filter(o.only) : P;
}
/** a topic may import the kit and its own folder only, and no audio files */
export function importProblems(dir) {
  const P = [];
  dir = path.resolve(dir);
  for (const f of fs.readdirSync(dir).filter(f => /\.(ts|js|mjs|json)$/.test(f))) {
    const s = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const m of s.matchAll(/(?:import|from)\s*(?:[^'"]*?from\s*)?['"]([^'"]+)['"]/g)) {
      const spec = m[1];
      if (spec === KIT_IMPORT) continue;
      if (!spec.startsWith('.')) { P.push(`${f}: imports "${spec}" (a topic imports only the kit, '${KIT_IMPORT}', and its own files)`); continue; }
      const abs = path.resolve(dir, spec), kit = path.join(KIT, 'kit');
      if (!(abs.startsWith(dir + path.sep) || abs === dir || abs.startsWith(kit + path.sep) || abs === kit)) P.push(`${f}: imports "${spec}", outside the kit and the topic's folder`);
    }
    if (/public\/sfx|story\.mp3|envato/i.test(s)) P.push(`${f}: mentions an audio file: the kit synthesizes all sound`);
  }
  return P;
}
