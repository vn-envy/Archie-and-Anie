// node --test tools/session.test.mjs        (tools/check-tools.mjs runs it; selftest runs check-tools)
// Copied from the Anatomy skill and modified. Copyright (c) 2026 Ryan: wheresryan22/anatomy, scripts/session.test.mjs
// at commit 1482e84. MIT, licence text in kit/vendor/anatomy/LICENSE. Changed here: the expected window (the day runs
// from its first non-sidechain user turn to now, so the readme turn and every later message count), a sidechain user
// turn that must not anchor it, the null cases of a missing or empty log, and the kit's quote style.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { describe, fromThisSession, measure, parseMinutes, parseTokens, sessionFiles } from './session.mjs';

const at = minute => new Date(Date.UTC(2026, 9, 12, 10, 0) + minute * 60000).toISOString();
const user = (minute, text, extra = {}) => ({ type: 'user', timestamp: at(minute), message: { role: 'user', content: text }, ...extra });
const reply = (minute, id, input, output, extra = {}) => ({ type: 'assistant', timestamp: at(minute), message: { id, usage: { input_tokens: input, cache_creation_input_tokens: 1000, cache_read_input_tokens: 999999, output_tokens: output } }, ...extra });
const lines = entries => entries.map(entry => JSON.stringify(entry)).join('\n') + '\n';
const ID = '0123abcd-0000-0000-0000-000000000000';

function session(entries, side = [reply(7, 's1', 300, 300, { isSidechain: true, agentId: 'a1' })]) {
  const root = mkdtempSync(join(tmpdir(), 'session-'));
  mkdirSync(join(root, '-work', ID, 'subagents'), { recursive: true });
  writeFileSync(join(root, '-work', `${ID}.jsonl`), lines(entries));
  if (side.length) writeFileSync(join(root, '-work', ID, 'subagents', 'agent-1.jsonl'), lines(side));
  return root;
}
const day = [
  { type: 'queue-operation', timestamp: at(-1) },
  user(0, 'fix the readme'),
  reply(1, 'm0', 50, 50),
  user(5, 'make today\'s explainer'),
  reply(6, 'm1', 100, 200),
  reply(6, 'm1', 100, 400),
  reply(8, 'm2', 10, 20),
  reply(70, 'm3', 10, 20),
  user(80, 'deliver it'),
  reply(81, 'm4', 5000, 5000),
];

test('time and tokens run from the first user turn to the last entry, idle gaps capped, a streamed message counted once, subagents included', () => {
  const root = session(day);
  const result = fromThisSession({ env: { CLAUDE_CODE_SESSION_ID: ID }, root });
  assert.equal(result.tokens, 1100 + 1500 + 1030 + 1030 + 11000 + 1600);
  // gaps 0-1, 1-5, 5-6, 6-7 (the subagent), 7-8, 8-70 (capped at 10), 70-80 (capped), 80-81 = 29 min
  assert.equal(result.minutes, 29);
  assert.equal(result.from, at(0));
  assert.equal(result.to, at(81));
});

test('a sidechain user turn never anchors the window; the queue entry before the first turn is left out', () => {
  const root = session([{ type: 'queue-operation', timestamp: at(-30) }, user(-20, 'a subagent brief', { isSidechain: true }), ...day.slice(1)]);
  const result = fromThisSession({ env: { CLAUDE_CODE_SESSION_ID: ID }, root });
  assert.equal(result.from, at(0));
  assert.equal(result.minutes, 29);
});

test('no session, no log, no user turn or no usage: null, never a throw', () => {
  assert.equal(fromThisSession({ env: {} }), null);
  assert.equal(fromThisSession({ env: { CLAUDE_CODE_SESSION_ID: ID }, root: join(tmpdir(), 'no-such-root') }), null);
  assert.equal(measure([]), null);
  assert.deepEqual(sessionFiles('../../etc'), []);
  assert.equal(measure(sessionFiles(ID, session([reply(1, 'm0', 5, 5)]))), null);
  assert.equal(measure(sessionFiles(ID, session([user(0, 'hello'), { type: 'assistant', timestamp: at(1), message: {} }], []))), null);
  assert.equal(describe(null), 'no session record');
});

test('hand-given values are read the way the ledger takes them', () => {
  assert.equal(parseMinutes('1h30m'), 90);
  assert.equal(parseMinutes('45'), 45);
  assert.equal(parseMinutes('soon'), undefined);
  assert.equal(parseTokens('1.2M'), 1200000);
  assert.equal(parseTokens('450k'), 450000);
  assert.equal(parseTokens('lots'), undefined);
  assert.equal(describe({ minutes: 95, tokens: 1240000 }), 'about 1 h 35 min and 1.2M tokens');
});
