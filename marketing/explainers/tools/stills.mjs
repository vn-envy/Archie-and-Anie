// node tools/stills.mjs <slug> --cut long|short|x --palette <name> [--times 3,12.5] [--beats] [--every 2 --from 0:40 --to 1:10]
//      [--at loop:textAt+1.5,library:at(lb)+1.8] [--transitions] [--sheet] [--lines] [--out dir]
// Renders full-size PNG stills straight from the page (no video needed), to look at frames while writing a cut:
//   --times t1,t2       those times
//   --beats             every beat at three moments: its caption just up, mid-hold, and just before it leaves
//   --every s           one still every s seconds over [--from, --to] (watch the pacing across a chapter)
//   --at <spec>         moments named from a beat's own times, comma-separated: <beat>:<field>[+-secs] with a beat
//                       field (a, b, moveEnd, settleEnd, revealEnd, capIn, textAt, typedAt, readEnd, capOut, hand.a,
//                       hand.land, hand.end, hand.out) or at(<item>) / out(<item>) for one of its labels; resolved on
//                       the cut's timeline (window.timeline(), the same record as a run's timeline.json), so a
//                       re-timed beat keeps its spec
//   --transitions       every camera move, hand-off, the title morph and each chapter card's in and out, at 0.1 s
//                       (every third frame; --every sets another step) with 0.3 s either side: read them for a plate
//                       arriving mid-move, a leader pointing where its subject was, a round part that pops a facet, a
//                       part that pops in at full strength
//   --sheet             one contact sheet of the stills (<out>/<cut>-<palette>-sheet-<what>.jpg, the grid of
//                       tools/sheet.mjs), each tile labelled with its time and the texts on screen
//   --lines             the Anatomy line-end check (kit/vendor/anatomy/line-ends.mjs, run on the page with select
//                       '#stage' and tolerance 2) on every frame: each texture line (class iso-line, not marked free)
//                       must start and end on a stroke, a dot, an outline or under a fill; every floating end is ringed
//                       on the still and listed with its gap
// Files: <out>/<cut>-<palette>-t<time>.png (default out: out/stills/<slug>/; a relative --out is read from the cwd)
import fs from 'node:fs';
import path from 'node:path';
import { args, chromium, openPage, OUT, log } from './lib.mjs';
import { buildScene } from './build.mjs';
import { sheetHTML, shootSheet } from './sheet.mjs';
import { LINE_ENDS } from '../kit/vendor/anatomy/line-ends.mjs';

const mmss = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
/** in the page: ring the given frame points (an overlay over the stage, removed by UNRING after the shot) */
const RING = pts => {
  const ns = 'http://www.w3.org/2000/svg', svg = document.querySelector('#stage svg'), o = document.createElementNS(ns, 'svg');
  o.setAttribute('data-rings', ''); o.setAttribute('width', svg.getAttribute('width')); o.setAttribute('height', svg.getAttribute('height'));
  o.setAttribute('style', 'position:absolute;left:0;top:0;pointer-events:none');
  for (const [x, y] of pts) { const c = document.createElementNS(ns, 'circle'); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', 14); c.setAttribute('style', 'fill:none;stroke:#ff0050;stroke-width:3'); o.append(c); }
  document.body.append(o);
};
const UNRING = () => document.querySelectorAll('svg[data-rings]').forEach(e => e.remove());

export async function stills(slug, cut, palette, times, o = {}) {
  if (!o.noBuild) await buildScene(slug);
  const out = path.resolve(o.out || path.join(OUT, 'stills', slug));
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium(), files = [];
  try {
    const [p, info] = await openPage(b, slug, cut, palette);
    const T = (typeof times === 'function' ? times(info) : times).filter(t => t >= 0 && t <= info.duration);
    for (const t of T) {
      const r = await p.evaluate(t2 => window.render(t2), t);
      const f = path.join(out, `${cut}-${palette}-t${t.toFixed(2)}.png`);
      let lines = null;
      if (o.lines) {
        lines = await p.evaluate(`(${LINE_ENDS})(${JSON.stringify({ select: '#stage', tolerance: 2 })})`);
        if (lines.problems.length) await p.evaluate(RING, lines.problems.map(x => x.at));
      }
      await p.screenshot({ path: f });
      if (lines && lines.problems.length) await p.evaluate(UNRING);
      files.push({ t, file: f, texts: r.texts, cam: r.cam, ...(lines ? { lines } : {}) });
    }
    if (p._errors.length) throw new Error('page errors: ' + p._errors.join(' | '));
    let sheet = null;
    if (o.sheet && files.length) {
      const vertical = info.aspect === '9x16', cols = vertical ? 6 : 5, cw = vertical ? 300 : 372, ch = vertical ? 533 : 209, what = o.sheetName || 'stills';
      const html = sheetHTML({ palette, cols, cw, ch, title: `${info.title} · ${cut} · ${palette} · stills (${what})`,
        sub: `${files.length} stills · ${mmss(files[0].t)} to ${mmss(files[files.length - 1].t)}${o.lines ? ` · ${files.reduce((k, f) => k + f.lines.problems.length, 0)} loose line ends ringed` : ''}`,
        tiles: files.map(f => ({ file: f.file, label: `${mmss(f.t)}${f.lines ? ` · ${f.lines.problems.length} loose` : ''}`, sub: f.texts.map(x => x.id).join(' | ') })) });
      const hf = path.join(out, `${cut}-${palette}-sheet-${what}.html`); fs.writeFileSync(hf, html);
      sheet = await shootSheet(b, hf, path.join(out, `${cut}-${palette}-sheet-${what}.jpg`), cols, cw);
    }
    return { info, files, sheet };
  } finally { await b.close(); }
}
/** seconds from "75", "75.5" or "1:15" (chapters.txt gives m:ss) */
export const secs = v => { const s = String(v).trim(), m = /^(\d+):(\d{1,2}(?:\.\d+)?)$/.exec(s); return m ? +m[1] * 60 + +m[2] : Number(s); };
export const beatMoments = info => info.beats.flatMap(b => b.text ? [b.textAt + .6, (b.textAt + b.readEnd) / 2, b.readEnd - .15] : [b.a + 1.5]);

const AT_RE = /^([a-z0-9_-]+):([a-zA-Z][a-zA-Z0-9.]*)(?:\(([^()]*)\))?([+-]\d+(?:\.\d+)?)?$/;
/** --at parsed: [{ raw, beat, field, arg, offset }] for "loop:textAt+1.5,library:at(lb)+1.8" (arg is the item of
 *  at(item) / out(item)); a part that does not fit the grammar throws, naming it */
export function parseAt(spec) {
  return String(spec).split(',').map(s => s.trim()).filter(Boolean).map(s => {
    const m = AT_RE.exec(s);
    if (!m) throw new Error(`--at: "${s}" is not <beat>:<field>[(item)][+-secs] (loop:textAt+1.5, library:at(lb)+1.8, shaft:hand.land-0.2)`);
    return { raw: s, beat: m[1], field: m[2], arg: m[3], offset: m[4] ? Number(m[4]) : 0 };
  });
}
/** --at resolved on a cut's timeline (window.timeline() or timeline.json): [{ t, label }], each time rounded to 0.01 s;
 *  an unknown beat, item or field throws with what the beat has */
export function resolveAt(info, spec) {
  const FIELDS = 'a, b, moveEnd, settleEnd, revealEnd, capIn, textAt, typedAt, readEnd, capOut, hand.a, hand.land, hand.end, hand.out, at(item), out(item)';
  return parseAt(spec).map(q => {
    const b = info.beats.find(x => x.id === q.beat);
    if (!b) throw new Error(`--at: no beat "${q.beat}" in the ${info.cut || ''} cut (${info.beats.map(x => x.id).join(', ')})`);
    let v;
    if (q.arg !== undefined) {
      if (q.field !== 'at' && q.field !== 'out') throw new Error(`--at: ${q.raw}: only at(item) and out(item) take an item`);
      const it = (b.items || []).find(i => i.id === q.arg);
      if (!it) throw new Error(`--at: beat ${q.beat} has no item "${q.arg}" (${(b.items || []).map(i => i.id).join(', ') || 'no items'})`);
      v = it[q.field];
    } else v = q.field.split('.').reduce((o, k) => (o == null ? undefined : o[k]), b);
    if (typeof v !== 'number') throw new Error(`--at: beat ${q.beat} has no time ${q.field}${q.arg !== undefined ? `(${q.arg})` : ''} (fields: ${FIELDS})`);
    return { t: +(v + q.offset).toFixed(2), label: q.raw };
  });
}
/** the transitions of a cut, each padded by pad s and clipped to the cut: the title morph, every chapter card's in
 *  (card.a to its words) and out, every camera move (b.a to moveEnd) and every hand-off (hand.a to hand.end) */
export function transitionRanges(info, pad = .3) {
  const R = [{ id: 'title-morph', a: info.titleCard.morphA - pad, b: info.titleCard.morphB + pad }];
  info.chapters.forEach((c, i) => { if (c.card) { R.push({ id: `card-${i + 1}-in`, a: c.card.a - pad, b: c.card.textAt + pad }); R.push({ id: `card-${i + 1}-out`, a: c.card.out - pad, b: c.card.b + pad }); } });
  info.beats.forEach(b => {
    if (b.M > 0) R.push({ id: `${b.id}-move`, a: b.a - pad, b: b.moveEnd + pad });
    if (b.hand) R.push({ id: `${b.id}-hand`, a: b.hand.a - pad, b: b.hand.end + pad });
  });
  return R.map(r => ({ ...r, a: +Math.max(0, r.a).toFixed(2), b: +Math.min(info.duration, r.b).toFixed(2) })).filter(r => r.b > r.a).sort((x, y) => x.a - y.a || x.b - y.b);
}
/** the sampled times of every transition, step s apart (0.1 s = every third frame), merged and sorted */
export function transitionTimes(info, step = .1) {
  const S = new Set();
  for (const r of transitionRanges(info)) for (let t = r.a; t <= r.b + 1e-9; t += step) S.add(+t.toFixed(2));
  return [...S].sort((a, b) => a - b);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args();
  if (!a._[0] || !a.cut) { console.error('usage: node tools/stills.mjs <slug> --cut long|short|x --palette <name> [--times ..|--beats|--every s|--at spec|--transitions] [--sheet] [--lines] [--out dir]'); process.exit(2); }
  let times, what = 'beats', ats = null;
  if (a.times) { times = String(a.times).split(',').map(secs); what = 'times'; }
  else if (a.transitions) {
    const s = a.every ? Number(a.every) : .1;
    if (!(s > 0)) { console.error('--every needs seconds'); process.exit(2); }
    times = info => { const T = transitionTimes(info, s); log(`transitions: ${transitionRanges(info).map(r => `${r.id} ${r.a.toFixed(1)}-${r.b.toFixed(1)}`).join(', ')} (${T.length} stills at ${s} s)`); return T; };
    what = 'transitions';
  }
  else if (a.every) {
    const s = Number(a.every), from = secs(a.from ?? 0), to = a.to === undefined ? null : secs(a.to);
    if (!(s > 0) || Number.isNaN(from) || Number.isNaN(to ?? 0)) { console.error('--every needs seconds; --from / --to take seconds or m:ss (e.g. 1:59)'); process.exit(2); }
    times = info => { const out = []; for (let t = from; t <= (to ?? info.duration); t += s) out.push(+t.toFixed(2)); return out; };
    what = `${from}-${to ?? 'end'}`;
  }
  else if (typeof a.at === 'string') { times = info => { ats = resolveAt(info, a.at); return ats.map(x => x.t); }; what = 'at'; }
  else times = beatMoments;
  const r = await stills(a._[0], a.cut, a.palette || 'colour-light', times, { out: a.out, sheet: !!a.sheet, sheetName: what, lines: !!a.lines }).catch(e => { console.error('stills FAILED: ' + e.message); process.exit(1); });
  if (!r.files.length) { console.error(`no stills: the times asked for are outside the cut (0-${r.info.duration.toFixed(1)} s)`); process.exit(1); }
  if (ats) ats.forEach(x => log(`${x.label} = ${x.t.toFixed(2)} s`));
  r.files.forEach(f => log(f.file, `cam ${f.cam.toFixed(1)} px/s`, f.texts.map(x => x.id).join(' | '), f.lines ? `lines: ${f.lines.ends} ends of ${f.lines.lines} lines checked, ${f.lines.problems.length} loose` : ''));
  if (a.lines) {
    const loose = r.files.flatMap(f => f.lines.problems.map(q => `  ${f.t.toFixed(2)} s: ${q.what} ${q.end} end floats ${q.gap.toFixed(1)} px at (${q.at[0]}, ${q.at[1]})${q.mark ? ' (a mark: neither end rooted)' : ''}, ${q.length} px long, opacity ${q.opacity}`));
    log(loose.length ? `${loose.length} loose line end(s), ringed on the stills:\n${loose.join('\n')}` : `line ends: every texture line ends on something in all ${r.files.length} stills`);
  }
  if (r.sheet) log(r.sheet);
}
