// node tools/pick-palettes.mjs [--date YYYY-MM-DD] [--ledger file] [--json]
// node tools/pick-palettes.mjs --check [--ledger file]          verify the ledger's history keeps the rules
// Chooses today's two palettes (one for the 16:9 long cut, one for the 9:16 short cut) from palettes.json and the
// ledger of published days:
//   1. the two cuts use different palettes;
//   2. no palette that appeared yesterday (in either cut) appears today: never the same palette two days running;
//   3. a mono palette (mono-light / mono-dark) appears on at least two days of every seven: if the six days before
//      today have fewer than two mono days, today includes one;
//   4. otherwise the least recently used palettes win (ties broken by a hash of the date, so a rerun picks the same).
// Prints e.g. --palette-16x9 archie-dark --palette-9x16 mono-light (ready to paste into make.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { args, KIT, PALETTES, today, log } from './lib.mjs';

const NAMES = Object.keys(PALETTES.palettes);
const isMono = p => PALETTES.palettes[p]?.kind === 'mono';
const day = d => Math.round(Date.parse(d + 'T00:00:00Z') / 864e5);
const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const readLedger = (f = path.join(KIT, 'ledger.json')) => JSON.parse(fs.readFileSync(f, 'utf8'));
const used = e => [e.palettes?.['16x9'], e.palettes?.['9x16']].filter(Boolean);

export function pick(ledger, date = today()) {
  const D = day(date), days = (ledger.days || []).filter(e => day(e.date) < D).sort((a, b) => day(a.date) - day(b.date));
  const yesterday = days.filter(e => day(e.date) === D - 1).flatMap(used);
  const monoDays = days.filter(e => day(e.date) >= D - 6 && used(e).some(isMono)).length;
  const needMono = monoDays < 2;
  const last = new Map(NAMES.map(n => [n, -1e9]));
  days.forEach(e => used(e).forEach(p => last.set(p, Math.max(last.get(p), day(e.date)))));
  const why = [];
  const ok = NAMES.filter(n => !yesterday.includes(n));
  if (yesterday.length) why.push(`not yesterday's ${yesterday.join(' / ')}`);
  const rank = list => list.slice().sort((a, b) => last.get(a) - last.get(b) || (hash(date + a) - hash(date + b)));
  let first, second;
  if (needMono) {
    first = rank(ok.filter(isMono))[0];
    why.push(`mono needed: ${monoDays} mono day(s) in the last six`);
  }
  const rest = rank(ok.filter(n => n !== first));
  if (!first) first = rest.shift();
  // two different palettes, and not both mono (one mono cut a day is enough)
  second = rest.find(n => n !== first && !(isMono(n) && isMono(first))) || rest.find(n => n !== first);
  // the mono pick goes on the cut that used mono least recently (alternate which aspect carries it)
  const lastMonoLong = days.filter(e => isMono(e.palettes?.['16x9'])).length, lastMonoShort = days.filter(e => isMono(e.palettes?.['9x16'])).length;
  let long = first, short = second;
  if (isMono(first) && lastMonoLong > lastMonoShort) { long = second; short = first; }
  if (!isMono(first) && (hash(date) & 1)) { long = second; short = first; }
  why.push('least recently used first');
  return { '16x9': long, '9x16': short, why };
}
/** check a history against the rules: returns a list of violations */
export function checkHistory(ledger) {
  const days = (ledger.days || []).slice().sort((a, b) => day(a.date) - day(b.date)), bad = [];
  days.forEach((e, i) => {
    const u = used(e);
    if (u.length === 2 && u[0] === u[1]) bad.push(`${e.date}: both cuts use ${u[0]}`);
    const y = days.find(x => day(x.date) === day(e.date) - 1);
    if (y) used(y).forEach(p => { if (u.includes(p)) bad.push(`${e.date}: ${p} again after ${y.date}`); });
    const span = days.filter(x => day(x.date) > day(e.date) - 7 && day(x.date) <= day(e.date));
    if (day(e.date) - day(days[0].date) >= 6 && span.filter(x => used(x).some(isMono)).length < 2) bad.push(`${e.date}: fewer than two mono days in the week ending here`);
    if (days.slice(0, i).some(x => x.slug === e.slug)) bad.push(`${e.date}: topic ${e.slug} repeats`);
  });
  return bad;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args(), L = readLedger(a.ledger);
  if (a.check) { const bad = checkHistory(L); log(bad.length ? bad.join('\n') : `ledger ok: ${L.days.length} day(s)`); process.exit(bad.length ? 1 : 0); }
  const r = pick(L, a.date || today());
  if (a.json) log(JSON.stringify(r, null, 1));
  else { log(`--palette-16x9 ${r['16x9']} --palette-9x16 ${r['9x16']}`); log('  ' + r.why.join('; ')); }
}
