// The beat-time gate (split plan S15 (1)): every beat of a compiled spec against the kit's own timeline of the
// reference (pilot/refs/<slug>/kit-timeline.json), long and short.
//   node pilot/tools/compare.mjs --spec <file> --ref <slug> [--node] [--tol 0.5] [--out file]
// For each beat in both cuts it compares every clock mark the kit computes:
//   abs  the mark's time in the cut (a, moveEnd, settleEnd, textAt, typedAt, readEnd, capOut, b, each item);
//   rel  the same mark measured from the beat's own start (what the beat's words, items, reveal and camera move cost).
// A beat passes when every mark is within --tol (0.5 s) both ways; the cut's length is reported beside it.
// Default: the spec's timelines from the real page in Chromium (timelines.mjs), as the references were made.
// --node: both sides from the Node page (node-page.mjs), for a quick look while writing a spec; never the gate.
import fs from 'node:fs';
import path from 'node:path';
import { args, buildSpec, compact, REFS } from './lib.mjs';

// item ids are not on screen, and a spec's are lower case: they are compared lower-cased
// moveEnd is not in a compact timeline (lib.mjs compact): it is a + M, as the kit's timeline.ts computes it, on both sides
const MARKS = ['a', 'moveEnd', 'settleEnd', 'textAt', 'typedAt', 'readEnd', 'capOut', 'b'];
const marksOf = b => { const o = {}; MARKS.forEach(k => { if (b[k] !== undefined) o[k] = b[k]; }); if (o.moveEnd === undefined && b.a !== undefined && b.M !== undefined) o.moveEnd = +(b.a + b.M).toFixed(3);
  (b.items || []).forEach(([id, at]) => { o['item:' + id.toLowerCase()] = at; }); return o; };
export function compareCut(ref, got, tol = .5) {
  const rows = [], byId = new Map(got.beats.map(b => [b.id, b]));
  let worstAbs = 0, worstRel = 0;
  for (const r of ref.beats) {
    const g = byId.get(r.id);
    if (!g) { rows.push({ id: r.id, missing: true, ok: false }); continue; }
    const mr = marksOf(r), mg = marksOf(g), mr0 = r.a, mg0 = g.a;
    let abs = 0, rel = 0, absAt = '', relAt = '';
    for (const k of Object.keys(mr)) {
      if (mg[k] === undefined) { rel = abs = Infinity; absAt = relAt = k + ' missing'; continue; }
      // a carried item (until 'keep' from the beat before) keeps its first time: it has no time of its own in this beat
      const da = Math.abs(mg[k] - mr[k]), dr = k.startsWith('item:') && mr[k] < mr0 - 1e-6 ? 0 : Math.abs((mg[k] - mg0) - (mr[k] - mr0));
      if (da > abs) { abs = da; absAt = k; }
      if (dr > rel) { rel = dr; relAt = k; }
    }
    for (const k of Object.keys(mg)) if (mr[k] === undefined) { rel = abs = Infinity; absAt = relAt = k + ' extra'; }
    worstAbs = Math.max(worstAbs, abs); worstRel = Math.max(worstRel, rel);
    rows.push({ id: r.id, M: [r.M, g.M], abs: +abs.toFixed(3), absAt, rel: +rel.toFixed(3), relAt, ok: abs <= tol && rel <= tol });
  }
  for (const g of got.beats) if (!ref.beats.some(r => r.id === g.id)) rows.push({ id: g.id, extra: true, ok: false });
  return { duration: [ref.duration, got.duration], dDuration: +(got.duration - ref.duration).toFixed(3), worstAbs: +worstAbs.toFixed(3), worstRel: +worstRel.toFixed(3), ok: rows.every(x => x.ok), rows };
}
export async function specTimelines(specFile, o = {}) {
  if (o.node) {
    const { nodePage } = await import('./node-page.mjs');
    const g = await nodePage({ spec: specFile, lesson: o.lesson }), out = {};
    for (const cut of ['long', 'short']) out[cut] = compact(await g.load({ cut, palette: 'colour-light' }));
    return out;
  }
  const { timelinesOf } = await import('./timelines.mjs');
  const built = await buildSpec(specFile, { lesson: o.lesson }), T = await timelinesOf(built.name);
  return { long: compact(T.long), short: compact(T.short) };
}
export async function refTimelines(slug, o = {}) {
  if (!o.node) return JSON.parse(fs.readFileSync(path.join(REFS, slug, 'kit-timeline.json'), 'utf8'));
  const { nodePage } = await import('./node-page.mjs');
  const g = await nodePage({ ref: slug }), out = {};
  for (const cut of ['long', 'short']) out[cut] = compact(await g.load({ cut, palette: 'colour-light' }));
  return out;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args(), tol = +(a.tol || .5);
  const ref = await refTimelines(a.ref, { node: !!a.node }), got = await specTimelines(a.spec, { node: !!a.node });
  const res = { spec: path.relative(process.cwd(), path.resolve(a.spec)), ref: a.ref, source: a.node ? 'node (not the gate)' : 'chromium', tol, long: compareCut(ref.long, got.long, tol), short: compareCut(ref.short, got.short, tol) };
  for (const cut of ['long', 'short']) {
    const C = res[cut];
    console.log(`${cut}: ${C.ok ? 'PASS' : 'FAIL'}  duration ${C.duration[0]} -> ${C.duration[1]} s (${C.dDuration >= 0 ? '+' : ''}${C.dDuration}), worst abs ${C.worstAbs} s, worst rel ${C.worstRel} s`);
    for (const r of C.rows) console.log(`  ${r.ok ? 'ok  ' : 'FAIL'} ${r.id.padEnd(10)} ${r.missing ? 'missing from the spec' : r.extra ? 'not in the reference' : `M ${r.M[0]} -> ${r.M[1]}  abs ${r.abs.toFixed(2)} (${r.absAt})  rel ${r.rel.toFixed(2)} (${r.relAt})`}`);
  }
  if (a.out) fs.writeFileSync(a.out, JSON.stringify(res, null, 1) + '\n');
  process.exitCode = res.long.ok && res.short.ok ? 0 : 1;
}
