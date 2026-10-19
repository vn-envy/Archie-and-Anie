// node tools/session.mjs            the day's active minutes and tokens so far, read from this Claude Code session's log
// The day's cost, for the ledger (tools/ledger.mjs add) and the delivery BRIEF (tools/deliver.mjs): the transcript of the
// session that made the day, ~/.claude/projects/<project>/<CLAUDE_CODE_SESSION_ID>.jsonl, plus every .jsonl under
// <project>/<session>/ (subagents and workflow agents). Active time is the sum of the gaps between consecutive entries,
// each capped at IDLE_CAP (10 min of idling counts as 10); tokens are input + cache-creation + output per assistant
// message (the largest usage seen for a message id, so a streamed message counts once; cache reads are not counted).
// The window runs from the first non-sidechain user turn (the scheduled morning message) to now. Without a session id,
// a transcript or a single assistant message every number is null: a missing log never fails a day.
//
// Copied from the Anatomy skill and modified. Copyright (c) 2026 Ryan: wheresryan22/anatomy, scripts/session.mjs at
// commit 1482e84. MIT, licence text in kit/vendor/anatomy/LICENSE. Changed here: the window's anchors (the skill ran
// from the figure's prompt to the request to publish it; the day runs from its first user turn to now), measure() takes
// no prompt, a statSync failure in the walk is skipped, describe() takes null, and the kit's quote style.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const IDLE_CAP = 10 * 60 * 1000;

/** minutes from a hand-given value ("90", "1h30m", "45 min"); null when empty, undefined when unreadable */
export function parseMinutes(text) {
  const value = String(text ?? '').trim().toLowerCase();
  if (!value) return null;
  if (/^\d+$/.test(value)) return Number(value);
  const match = value.match(/^(?:(\d+(?:[.,]\d+)?)\s*(?:h|hr|hrs|hours?))?\s*(?:(\d+)\s*(?:m|min|mins|minutes?))?$/);
  if (!match || (!match[1] && !match[2])) return undefined;
  return Math.round(Number((match[1] ?? '0').replace(',', '.')) * 60 + Number(match[2] ?? 0)) || undefined;
}

/** tokens from a hand-given value ("450k", "1.2M", "120000 tokens"); null when empty, undefined when unreadable */
export function parseTokens(text) {
  const value = String(text ?? '').trim().toLowerCase().replace(/[\s,_]/g, '').replace(/tokens?$/, '');
  if (!value) return null;
  const match = value.match(/^(\d+(?:\.\d+)?)([km]?)$/);
  if (!match) return undefined;
  const tokens = Math.round(Number(match[1]) * (match[2] === 'm' ? 1e6 : match[2] === 'k' ? 1e3 : 1));
  return tokens >= 1 && tokens <= 1e10 ? tokens : undefined;
}

/** every .jsonl under a folder (the session's subagents and workflow agents); an unreadable entry is skipped */
function walk(dir, out = []) {
  for (const name of existsSync(dir) ? readdirSync(dir) : []) {
    const full = join(dir, name);
    let st; try { st = statSync(full); } catch { continue; }
    if (st.isDirectory()) walk(full, out);
    else if (name.endsWith('.jsonl')) out.push(full);
  }
  return out;
}

/** the session's transcript files: the main log first, then every side log; [] without an id or a log */
export function sessionFiles(sessionId, root = join(homedir(), '.claude', 'projects')) {
  if (!sessionId || !/^[0-9a-f-]{8,64}$/i.test(sessionId) || !existsSync(root)) return [];
  for (const project of readdirSync(root)) {
    const main = join(root, project, `${sessionId}.jsonl`);
    if (existsSync(main)) return [main, ...walk(join(root, project, sessionId))];
  }
  return [];
}

/** the timestamped entries of one log (a line that does not parse is skipped) */
function entriesOf(file) {
  const out = [];
  let text; try { text = readFileSync(file, 'utf8'); } catch { return out; }
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    try {
      const entry = JSON.parse(line);
      if (entry && typeof entry.timestamp === 'string') out.push(entry);
    } catch {}
  }
  return out;
}

const textOf = entry => {
  const content = entry.message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.filter(part => part?.type === 'text').map(part => part.text).join('\n');
  return '';
};

/** active minutes and tokens over the session's logs, from its first non-sidechain user turn to now; null when there
 *  is no log, no user turn or no assistant message with a usage record */
export function measure(files) {
  if (!files.length) return null;
  const [main, ...side] = files;
  const mainEntries = entriesOf(main).sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  const start = mainEntries.find(entry => entry.type === 'user' && !entry.isSidechain && textOf(entry));
  if (!start) return null;
  const from = start.timestamp;
  const all = [...mainEntries, ...side.flatMap(entriesOf)].filter(entry => entry.timestamp >= from);
  const times = [...new Set(all.map(entry => Date.parse(entry.timestamp)).filter(Number.isFinite))].sort((a, b) => a - b);
  let active = 0;
  for (let i = 1; i < times.length; i++) active += Math.min(times[i] - times[i - 1], IDLE_CAP);

  const perMessage = new Map();
  for (const entry of all) {
    const usage = entry.type === 'assistant' ? entry.message?.usage : null;
    if (!usage) continue;
    const key = `${entry.sessionId ?? ''}:${entry.agentId ?? ''}:${entry.message?.id ?? entry.uuid}`;
    const spent = (usage.input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0) + (usage.output_tokens ?? 0);
    perMessage.set(key, Math.max(perMessage.get(key) ?? 0, spent));
  }
  const tokens = [...perMessage.values()].reduce((sum, spent) => sum + spent, 0);
  if (!tokens) return null;
  const last = times.length ? new Date(times[times.length - 1]).toISOString() : from;
  return { minutes: Math.max(1, Math.round(active / 60000)), tokens, from, to: last };
}

/** the measure of the session this process runs in (CLAUDE_CODE_SESSION_ID), or null outside Claude Code */
export function fromThisSession({ env = process.env, root } = {}) {
  return measure(sessionFiles(env.CLAUDE_CODE_SESSION_ID, root));
}

/** "about 1 h 35 min and 1.2M tokens"; "no session record" for null */
export function describe(m) {
  if (!m || !(m.minutes >= 1) || !(m.tokens >= 1)) return 'no session record';
  const { minutes, tokens } = m;
  const time = minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}`;
  const count = tokens >= 1e6 ? `${(tokens / 1e6).toFixed(1).replace(/\.0$/, '')}M` : tokens >= 1e3 ? `${Math.round(tokens / 1e3)}k` : String(tokens);
  return `about ${time} and ${count} tokens`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const m = fromThisSession();
  console.log(m ? `${describe(m)} (from ${m.from} to ${m.to}, session ${process.env.CLAUDE_CODE_SESSION_ID})` : `no session record (CLAUDE_CODE_SESSION_ID ${process.env.CLAUDE_CODE_SESSION_ID || 'unset'}: no transcript found)`);
}
