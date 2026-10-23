// The scene pilot's two model arms (split plan S13, C.4 days 6-7, C.5), run here against a MOCK only.
//
//   node pilot/arms.mjs [--arm pack|compose|both] [--packs elnino,northern-lights] [--stub] [--models haiku,sonnet]
//                       [--repeats 3] [--out out/arms/<stamp>] [--cap 5] [--ledger <file.json>]
//
// pack fill  the world is given (a pack: parts, channels, phenomena, shots, facts); the arm's model drafts a lesson
//            outline, then fills the lesson's beats, gets at most 1 repair, and one batched Haiku call fact-checks
//            every line on screen against the pack's fact sheet. About 20k tokens in and 7k out on Haiku.
// compose    within a family: the arm's model writes the parts, channels, phenomena, shots and beats from the family
//            card, the kit grammar and the topic's fact sheet and sources; at most 1 repair; the same fact-check.
//
// WHAT EACH ARM IS GIVEN
//   packs   full hand-ported specs (pilot/specs/*.spec.json): pack fill uses their world; compose uses only their id,
//           title, family, facts and sources.
//   topics  stubs for compose only: { id, title, family, facts: [{id, text, source}], sources: [{title, url}] }. This is
//           how the held-out topic is passed on day 6 (C.4: compose "from the family card only", before the port): the
//           integrator's wrapper builds the stub from the held-out film's topic.json and script.md sources. Pack fill on
//           the held-out topic waits for the port (day 7) and then takes its spec as a pack.
//   cards   one family card per family ({ 'body.organ': text }); a family with no card composes from the grammar.
//
// THE LINT is what the product can run at request time (S14): G0 (kit/spec/spec.ts), the compiler, whose drawn check
// refuses anything it does not draw (compile.ts drawnIssues), and the lesson cut's timeline at 16:9 and 9:16 inside
// 60-90 s. A compose run lints as a FAMILY PREVIEW: the family's declared additions that its first pack draws (for
// body.organ: valve, membrane, cell, the figure, a side organ, a squeeze wave, phenomena and magnifiers on them;
// compile.ts FAMILY_ADDS) compile as stand-ins and are listed in the run's `undrawn`, not refused. Anything else
// undrawn is refused as for pack fill. Such a spec renders only after the port draws what it lists; days 8-9 report the
// runs whose `undrawn` the port did not cover with the rate of lint-clean specs that full QA fails.
// Kit QA on frames (tools/qa.mjs) is not run here: the integrator runs it on every lint-clean spec on days 8-9, and gate
// (2) counts a run only if it passes both. assemble() and the compose prompt make a run's long and short cuts repeat its
// lesson chapters (the schema needs all three), so that QA runs on the lesson pages only (qa-spec.mjs --only lesson):
// the long and short pages would fail the house windows by design.
//
// THERE IS NO LIVE MODE AND NO KEY PATH IN THIS FILE. runArms() takes a `client`:
//   client.call({ model, system, user, maxTokens, ctx }) -> Promise<{ text, usage: { input, output, cacheRead, cacheWrite } }>
//   (usage.input: every prompt token, cache reads and writes included, as claude.ts's usage reads them)
// and the command line only ever passes mockClient() below. `--live` is refused. The integrator's live run (day 6,
// 07:00 UTC) imports runArms() through its own wrapper and passes its own client; the builder never sees it.
// THE CAP is for the whole pilot, not for one call of runArms: pass the same `ledger` file on day 6 and day 7, and a
// run starts from the spend the ledger already holds. runArms refuses to run without a ledger; it writes its own entry
// when it starts and after every call, so a run killed part way still counts, and a call that throws (it may have been
// billed) is charged its worst case.
import fs from 'node:fs';
import path from 'node:path';
import { args, bundle, sha256, PILOT, KIT, SPECS } from './tools/lib.mjs';
import { nodePage, vmContext } from './tools/node-page.mjs';
import { stubTopic, stubAnswer } from './tools/body-stub.mjs';

/* ---------- models and prices (lib/architecture/claude.ts:21-27 on claude/p3-explain-anything, per million tokens) ---------- */
export const MODELS = { haiku: 'claude-haiku-5-5', sonnet: 'claude-sonnet-5-5' };
export const PRICES = {
  'claude-haiku-5-5': { input: .10, output: .50, cacheRead: .01, long: { above: 100_000, input: .50, output: 2.50, cacheRead: .05 } },
  'claude-sonnet-5-5': { input: 2, output: 10, cacheRead: .20 },
};
/** a cache write bills 1.25x input for the 5-minute TTL and 2x for the hour (claude.ts CLAUDE_PRICES.cacheWrite) */
export const CACHE_WRITE = { '5m': 1.25, '1h': 2 };
/** the cost of one call: Haiku's second rate card (5x) bills every token of a request whose prompt is over 100,000
 *  tokens, cache reads and writes included */
export const costOf = (model, u, ttl = '1h') => {
  const p0 = PRICES[model], p = p0.long && u.input > p0.long.above ? p0.long : p0, read = u.cacheRead || 0, write = u.cacheWrite || 0;
  return ((u.input - read - write) * p.input + write * p.input * CACHE_WRITE[ttl] + read * p.cacheRead + u.output * p.output) / 1e6;
};
const estTokens = s => Math.ceil(s.length / 3.5);
export const LESSON_WINDOW = [60, 90];

/* ---------- the grammar, read from kit/spec/spec.ts itself (never restated by hand), and the phenomena the compiler
 *            draws on no host (compile.ts UNHOSTED_PHEN) ---------- */
async function grammarOf() {
  const { js } = await bundle(`import * as G from '../kit/spec/spec';\nimport { UNHOSTED_PHEN } from '../kit/spec/compile';\n(globalThis as any).G = { ...G, UNHOSTED_PHEN };\n`, PILOT);
  const G = vmContext(js).G;
  return { parts: G.PART_KINDS, phen: G.PHEN_KINDS.filter(k => !G.UNHOSTED_PHEN.includes(k)), anchors: G.ANCHORS, rooms: G.ROOMS, marks: G.MARKS, tags: G.TAG_KINDS, families: G.FAMILIES, roles: G.ROLES, maxBytes: G.MAX_SPEC_BYTES };
}
const plain = s => s.replace(/\*/g, '');
const factSheet = t => t.facts.map(f => `${f.id}: ${f.text} [source ${f.source}]`).join('\n') + '\nSources:\n' + t.sources.map((s, i) => `${i}: ${s.title} ${s.url}`).join('\n');
const worldOf = spec => ({ parts: spec.parts, channels: spec.channels, phen: spec.phen, shots: spec.shots, tags: spec.tags || [], hold: spec.hold });

/* ---------- prompts ---------- */
const RULES = g => `Write JSON only, never code and never prose around it. The schema is strict: an unknown key is an error and nothing
has a default. Closed vocabularies: anchors ${g.anchors.join(', ')}; rooms ${g.rooms.join(', ')}; honesty tags
${g.tags.join(', ')} (a tag's text contains its kind); clock marks ${g.marks.join(', ')} or item:<id>, each with an
optional offset in seconds ("items+1.2"). A beat: {id, text (the 16:9 caption, at most 22 words), short (the 9:16
caption, optional), acc (role), shot (a shot id), enter? ("glide" or {dive: part} or {surface: part}), reveal?, lit?
(part ids), labels? [{id, part, text (upper case, at most 28 characters), at?, t?}], tags?, notes? [{id, form: dim|qty|note,
part, text, at?, t?}], caption: {part, at?}, drive? [{ch, to (inside the channel's min..max), from, until}], facts (fact
ids)}. Every digit on screen must appear in a fact the beat cites; cite facts by id only. A title, a chapter title, a
headline and a world tag hold no digit. Keep two or three labels a beat. Say what happens and why; never call a topic
simple; no web addresses.`;
export function packPrompts(g, spec, topic) {
  const system = `You fill a lesson cut of 60 to 90 seconds for an explainer scene whose world is already built. Use only the
world's part ids, shot ids, channels and fact ids. A lesson cut is 4 or 5 beats in 3 or 4 chapters.\n${RULES(g)}`;
  const world = JSON.stringify(worldOf(spec));
  return {
    system,
    draft: `Topic: ${topic}\nWorld: ${world}\nFact sheet:\n${factSheet(spec)}\nReturn {"outline":[{"shot","what happens and why","facts":[ids]}]} for 4 or 5 beats.`,
    fill: outline => `Topic: ${topic}\nWorld: ${world}\nFact sheet:\n${factSheet(spec)}\nOutline: ${outline}\nReturn {"beats":[...],"lesson":{"chapters":[{"title","beats":[ids]}]}}.`,
    repair: (prev, issues) => `Your answer did not pass the lint. Fix only these issues and return the whole answer again.\nIssues:\n${issues.join('\n')}\nYour answer: ${prev}`,
  };
}
export function composePrompts(g, card, topic, family, t) {
  const system = `You compose an explainer scene inside the family ${family}: its parts placed by relation, never by coordinates, its
channels, phenomena, shots and a lesson cut of 60 to 90 seconds. Part kinds: ${g.parts.join(', ')}. Phenomena:
${g.phen.join(', ')}. Roles: ${g.roles.join(', ')}. The spec is at most ${g.maxBytes} bytes. The compiler draws a part or
a phenomenon only where it has a drawing for it, and refuses the rest; ${card ? 'the family card says what this family draws and what it adds' : 'keep to what the grammar draws'}.\n${RULES(g)}${card ? `\nThe family card:\n${card}` : ''}`;
  return {
    system,
    compose: `Topic: ${topic}\nFact sheet:\n${factSheet(t)}\nReturn the whole ExplainerSpec v0 (v, id, title with one *payoff* word, family, unit, parts, channels, phen, shots, beats, hold, facts and sources as given, cuts {long, short, lesson}; long and short repeat the lesson's chapters).`,
    repair: (prev, issues) => `Your spec did not pass the lint. Fix only these issues and return the whole spec again.\nIssues:\n${issues.join('\n')}\nYour spec: ${prev}`,
  };
}
/** one batched check of every line on screen: captions, labels, notes, tags and hand-offs against the facts their beat
 *  cites; titles, chapter titles, headlines and world tags cite no fact, so they must claim nothing a fact would hold */
export function factCheckPrompt(spec) {
  const facts = new Map(spec.facts.map(f => [f.id, f.text]));
  const lines = [], none = '(none: this line cites no fact, so it must state no number and no claim a fact would hold)';
  for (const b of spec.beats) {
    const cites = (b.facts || []).map(id => `${id}: ${facts.get(id)}`).join(' | ') || none;
    for (const [k, s] of [['text', b.text], ['short', b.short], ...(b.labels || []).map(l => ['label', l.text]), ...(b.notes || []).map(n => ['note', n.text]), ...(b.tags || []).map(x => ['tag', x.text]), ['hand', b.hand?.text]]) if (s) lines.push({ beat: b.id, k, s, cites });
  }
  lines.push({ beat: '(title)', k: 'title', s: plain(spec.title), cites: none });
  for (const t of spec.tags || []) lines.push({ beat: '(world)', k: 'tag', s: t.text, cites: none });
  for (const [name, c] of Object.entries(spec.cuts)) {
    c.chapters.forEach(ch => lines.push({ beat: `(${name} chapter)`, k: 'chapter', s: ch.title, cites: none }));
    if (c.headline) lines.push({ beat: `(${name})`, k: 'headline', s: c.headline, cites: none });
  }
  const seen = new Set(), uniq = lines.filter(l => { const key = `${l.k}|${l.s}|${l.cites}`; if (seen.has(key)) return false; seen.add(key); return true; });
  return { lines: uniq, system: 'You check each line of an explainer against the facts it cites. Answer JSON only: {"verdicts":[{"i","verdict":"supported|unsupported|contradicted","why"}]}. A line is supported only if the cited facts say it; a number must match a cited fact; a line that cites no fact is supported only if it claims nothing.', user: uniq.map((l, i) => `${i}. [${l.beat} ${l.k}] ${l.s}\n   cites: ${l.cites}`).join('\n') };
}

/* ---------- the static lint (what the product can run at request time) ---------- */
export async function lint(spec, dir, o = {}) {
  const f = path.join(dir, `${spec.id || 'spec'}-${sha256(JSON.stringify(spec)).slice(0, 8)}.spec.json`);
  fs.writeFileSync(f, JSON.stringify(spec, null, 1));
  const issues = [];
  let lesson = null, undrawn = [];
  try {
    const g = await nodePage({ spec: f, lesson: true, familyPreview: !!o.familyPreview }), h = await g.load({ cut: 'long', palette: 'colour-light' }), v = await g.load({ cut: 'short', palette: 'colour-light' });
    lesson = [h.duration, v.duration]; undrawn = g.__SPEC?.warnings || [];
    for (const d of lesson) if (d < LESSON_WINDOW[0] || d > LESSON_WINDOW[1]) issues.push(`the lesson cut runs ${d.toFixed(1)} s; it must run ${LESSON_WINDOW.join('-')} s`);
    for (const w of [...h.warnings, ...v.warnings]) issues.push(`kit warning: ${w}`);
  } catch (e) { issues.push(...String(e.message).split('\n').map(s => s.trim()).filter(s => s && !/^(not an ExplainerSpec|the compiler does not draw)/.test(s)).slice(0, 20)); }
  return { file: f, issues, lesson, undrawn };
}
const parse = text => { try { return JSON.parse(text.replace(/^```(json)?\s*|```\s*$/g, '')); } catch { return null; } };
/** a filled pack: the given world, the model's beats, its lesson cut (long and short repeat it to satisfy the schema);
 *  the world's honesty tags hold from the first beat of the library (a tag's `from` counts in library order) */
const firstOf = fill => fill?.beats?.[0]?.id;
const assemble = (pack, fill) => ({ v: 0, id: pack.id, title: pack.title, family: pack.family, unit: pack.unit, ...(pack.tags ? { tags: pack.tags.map(t => ({ ...t, from: firstOf(fill) || t.from })) } : {}), parts: pack.parts, channels: pack.channels, phen: pack.phen,
  shots: pack.shots, beats: fill?.beats || [], hold: pack.hold, facts: pack.facts, sources: pack.sources, cuts: { long: fill?.lesson || { chapters: [] }, short: fill?.lesson || { chapters: [] }, lesson: fill?.lesson || { chapters: [] } } });

/* ---------- one run ---------- */
async function oneRun(o) {
  const { client, arm, model, pack, card, g, budget, dir, repeat } = o, topic = plain(pack.title), calls = [], t0 = performance.now();
  const call = async (step, m, system, user, maxTokens) => {
    const est = estTokens(system + user), worst = costOf(m, { input: est, cacheWrite: est, output: maxTokens });   // the whole prompt written to the hour's cache
    if (budget.spent + worst > budget.cap) throw Object.assign(new Error(`cap: $${budget.spent.toFixed(4)} spent, this call could cost $${worst.toFixed(4)}, cap $${budget.cap}`), { capped: true });
    const s = performance.now();
    let r;
    // a call that throws may still have been billed: it is charged its worst case, so the cap never undercounts
    try { r = await client.call({ model: m, system, user, maxTokens, ctx: { arm, step, pack: pack.id, repeat } }); }
    catch (e) { budget.spent += worst; budget.save(); calls.push({ step, model: m, ms: Math.round(performance.now() - s), error: String(e.message || e), usd: +worst.toFixed(6), charged: 'worst case' }); throw e; }
    const usd = costOf(m, r.usage); budget.spent += usd; budget.save();
    calls.push({ step, model: m, ms: Math.round(performance.now() - s), ...r.usage, usd: +usd.toFixed(6) });
    return r.text;
  };
  let spec = null, first = null, repaired = false, text = '';
  const preview = arm === 'compose';
  try {
    if (arm === 'pack') {
      const P = packPrompts(g, pack, topic);
      const outline = await call('draft', model, P.system, P.draft, 2000);
      text = await call('fill', model, P.system, P.fill(outline), 6000);
      spec = assemble(pack, parse(text));
      first = await lint(spec, dir);
      if (first.issues.length) { repaired = true; text = await call('repair', model, P.system, P.repair(text, first.issues), 6000); spec = assemble(pack, parse(text)); }
    } else {
      const C = composePrompts(g, card, topic, pack.family, pack);
      text = await call('compose', model, C.system, C.compose, 12000);
      spec = parse(text);
      first = spec ? await lint(spec, dir, { familyPreview: preview }) : { issues: ['the answer is not JSON'] };
      if (first.issues.length) { repaired = true; text = await call('repair', model, C.system, C.repair(text, first.issues), 12000); spec = parse(text); }
    }
    const final = spec ? await lint(spec, dir, { familyPreview: preview }) : { issues: ['the answer is not JSON'], file: null, lesson: null, undrawn: [] };
    let check = null;
    if (spec && !final.issues.length) {
      const F = factCheckPrompt(spec), r = parse(await call('factcheck', MODELS.haiku, F.system, F.user, 3000)), vs = Array.isArray(r?.verdicts) ? r.verdicts : null;
      const n = k => (vs ? vs.filter(v => v.verdict === k).length : null);
      check = { lines: F.lines.length, answered: vs ? vs.length : null, supported: n('supported'), unsupported: n('unsupported'), contradicted: n('contradicted'), verdicts: vs };
    }
    const usd = calls.reduce((a, c) => a + c.usd, 0);
    return { arm, pack: pack.id, model, repeat, ok: !final.issues.length, repaired, firstIssues: first?.issues || [], issues: final.issues, undrawn: final.undrawn || [], lesson: final.lesson, spec: final.file && path.relative(KIT, final.file),
      bytes: spec ? Buffer.byteLength(JSON.stringify(spec)) : 0, factCheck: check, calls, usd: +usd.toFixed(6), ms: Math.round(performance.now() - t0) };
  } catch (e) { return { arm, pack: pack.id, model, repeat, ok: false, capped: !!e.capped, error: e.message, calls, usd: +calls.reduce((a, c) => a + c.usd, 0).toFixed(6), ms: Math.round(performance.now() - t0) }; }
}

/** every (arm, pack or topic, model, repeat), in that order; a run that would pass the cap stops there and is recorded.
 *  `ledger` (required): a JSON file of every earlier run's spend ({ runs: [{ at, out, spent }] }). The cap counts it,
 *  and this run's entry is written when it starts and rewritten after every call, so a run killed part way leaves its
 *  spend so far in the ledger for the next one */
export async function runArms({ client, arms = ['pack', 'compose'], packs = [], topics = [], models = ['haiku', 'sonnet'], repeats = 3, out, cap = 5, cards = {}, ledger = null }) {
  if (!client || typeof client.call !== 'function') throw new Error('runArms needs a client with call()');
  if (!ledger) throw new Error('runArms needs a ledger file: the cap is for the whole pilot, so every call of runArms (day 6 and day 7) passes the same one');
  fs.mkdirSync(out, { recursive: true });
  const L = fs.existsSync(ledger) ? JSON.parse(fs.readFileSync(ledger, 'utf8')) : { runs: [] }, before = L.runs.reduce((a, r) => a + r.spent, 0);
  const entry = { at: new Date().toISOString(), out: path.relative(KIT, out), spent: 0 }; L.runs.push(entry);
  const g = await grammarOf(), runs = [];
  const budget = { spent: before, cap, save() { entry.spent = +(this.spent - before).toFixed(6); fs.writeFileSync(ledger, JSON.stringify(L, null, 1) + '\n'); } };
  budget.save();
  const close = capped => {
    budget.save();
    return { runs, before: +before.toFixed(6), spent: +(budget.spent - before).toFixed(6), total: +budget.spent.toFixed(6), capped };
  };
  for (const arm of arms) for (const pack of arm === 'pack' ? packs : [...packs, ...topics]) for (const mk of models) for (let r = 1; r <= repeats; r++) {
    const run = await oneRun({ client, arm, model: MODELS[mk], pack, card: cards[pack.family] || '', g, budget, dir: out, repeat: r });
    runs.push(run); fs.writeFileSync(path.join(out, 'runs.json'), JSON.stringify(runs, null, 1));
    if (run.capped) return close(true);
  }
  return close(false);
}
/** the measures C.5 asks of the arms: per arm, pack and model, the lint-within-1-repair rate, what a family preview left
 *  undrawn, the fact-check's verdicts, cost and time */
export function summary(res) {
  const key = r => `${r.arm} ${r.pack} ${r.model}`, groups = new Map();
  for (const r of res.runs) (groups.get(key(r)) || groups.set(key(r), []).get(key(r))).push(r);
  const sum = (rs, f) => rs.reduce((a, r) => a + (f(r) || 0), 0);
  const rows = [...groups].map(([k, rs]) => { const ms = rs.map(r => r.ms).sort((a, b) => a - b);
    return { group: k, runs: rs.length, lintWithin1Repair: rs.filter(r => r.ok).length, repaired: rs.filter(r => r.repaired).length, withUndrawn: rs.filter(r => r.ok && r.undrawn?.length).length,
      factLines: sum(rs, r => r.factCheck?.lines), supported: sum(rs, r => r.factCheck?.supported), unsupported: sum(rs, r => r.factCheck?.unsupported), contradicted: sum(rs, r => r.factCheck?.contradicted),
      unanswered: sum(rs, r => (r.factCheck ? r.factCheck.lines - (r.factCheck.answered || 0) : 0)),
      meanUsd: +(rs.reduce((a, r) => a + r.usd, 0) / rs.length).toFixed(6), p50Ms: ms[ms.length >> 1],
      tokensIn: sum(rs, r => r.calls.reduce((b, c) => b + c.input, 0)), tokensOut: sum(rs, r => r.calls.reduce((b, c) => b + c.output, 0)) }; });
  return { before: res.before, spent: res.spent, total: res.total, capped: res.capped, rows };
}

/* ---------- the mock: deterministic answers built from the pack itself, with a planted fault on repeat 3 ---------- */
export function mockClient() {
  const answer = (ctx, pack) => {
    const lessonIds = new Set(pack.cuts.lesson.chapters.flatMap(c => c.beats.map(b => (typeof b === 'string' ? b : b.id))));
    const beats = pack.beats.filter(b => lessonIds.has(b.id)), lesson = { chapters: pack.cuts.lesson.chapters };
    if (ctx.step === 'draft') return JSON.stringify({ outline: beats.map(b => ({ shot: b.shot, what: b.text, facts: b.facts || [] })) });
    if (ctx.step === 'factcheck') return JSON.stringify({ verdicts: [] });
    // repeat 3 plants one fault the lint catches (a label on a part the world does not have), fixed on repair
    const fault = ctx.repeat === 3 && ctx.step !== 'repair';
    const bs = fault ? beats.map((b, i) => (i ? b : { ...b, labels: [...(b.labels || []), { id: 'mockx', part: 'no-such-part', text: 'MOCK' }] })) : beats;
    if (ctx.arm === 'pack') return JSON.stringify({ beats: bs, lesson: pack.cuts.lesson });
    return JSON.stringify({ ...pack, ...(pack.tags ? { tags: pack.tags.map(t => ({ ...t, from: bs[0].id })) } : {}), beats: bs, cuts: { long: lesson, short: lesson, lesson: pack.cuts.lesson } });
  };
  return { call: async ({ system, user, ctx }) => {
    const text = answer(ctx, mockClient.packs.get(ctx.pack));
    return { text, usage: { input: estTokens(system + user), output: estTokens(text), cacheRead: 0, cacheWrite: 0 } };
  } };
}
mockClient.packs = new Map();

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args();
  if (a.live) { console.error('arms.mjs has no live mode: the integrator\'s wrapper imports runArms() and passes its own client.'); process.exit(2); }
  const packs = a.packs === undefined && a.stub ? [] : String(a.packs || 'elnino').split(',').map(id => JSON.parse(fs.readFileSync(path.join(SPECS, `${id}.spec.json`), 'utf8')));
  packs.forEach(p => mockClient.packs.set(p.id, p));
  // --stub: a compose-only plumbing run of a neutral body.organ stub topic with the body family card (pilot/tools/body-stub.mjs)
  const topics = [];
  if (a.stub) { const lava = JSON.parse(fs.readFileSync(path.join(SPECS, 'lava.spec.json'), 'utf8')), t = stubTopic(lava); topics.push(t); mockClient.packs.set(t.id, stubAnswer(lava)); }
  const card = fs.readFileSync(path.join(PILOT, 'family/body.organ.md'), 'utf8');
  const out = path.resolve(a.out || path.join(KIT, 'out/arms', new Date().toISOString().replace(/[:.]/g, '-') + '-mock'));
  // with no --ledger, the mock keeps its own in the run's folder (a run of its own, for the cap)
  const res = await runArms({ client: mockClient(), arms: a.arm && a.arm !== 'both' ? [a.arm] : ['pack', 'compose'], packs, topics, models: String(a.models || 'haiku,sonnet').split(','),
    repeats: +(a.repeats || 3), out, cap: +(a.cap || 5), cards: { 'body.organ': card }, ledger: a.ledger ? path.resolve(a.ledger) : path.join(out, 'ledger.json') });
  const s = summary(res); fs.writeFileSync(path.join(out, 'summary.json'), JSON.stringify(s, null, 1));
  for (const r of s.rows) console.log(`${r.group.padEnd(44)} lint ok ${r.lintWithin1Repair}/${r.runs} (repaired ${r.repaired}${r.withUndrawn ? `, ${r.withUndrawn} with family-preview items not drawn` : ''}), fact lines ${r.factLines}, mean $${r.meanUsd.toFixed(5)}, ${r.tokensIn} in / ${r.tokensOut} out`);
  console.log(`mock run: $${s.spent.toFixed(5)} this run, $${s.total.toFixed(5)} with the ledger, of the $${a.cap || 5} cap (mock tokens, priced as the models would be), ${res.runs.length} runs -> ${path.relative(KIT, out)}`);
}
