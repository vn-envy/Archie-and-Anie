// node pilot/tools/timelines.mjs --ref <slug> [--out file]      a reference's kit timelines (long, short)
// node pilot/tools/timelines.mjs --spec <file> [--lesson] [--out]  a compiled spec's timelines (long, short; or the lesson cut, both aspects)
// Loads the page through the kit's own tools/lib.mjs openPage, as tools/timeline.mjs does, and prints (or writes) the
// compact timeline: every beat's clock marks. No frames, no network.
import fs from 'node:fs';
import { args, buildRef, buildSpec, compact } from './lib.mjs';
import { chromium, openPage } from '../../tools/lib.mjs';

export async function timelinesOf(name, cuts = ['long', 'short'], palette = 'colour-light') {
  const b = await chromium(), out = {};
  try { for (const cut of cuts) { const [p, info] = await openPage(b, name, cut, palette); out[cut] = info; await p.close(); } } finally { await b.close(); }
  return out;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args();
  const built = a.ref ? await buildRef(a.ref) : await buildSpec(a.spec, { lesson: !!a.lesson });
  const T = await timelinesOf(built.name);
  const res = { name: built.name, long: compact(T.long), short: compact(T.short) };
  if (a.out) { fs.writeFileSync(a.out, JSON.stringify(res, null, 1) + '\n'); console.log('wrote', a.out, `long ${T.long.duration} s, short ${T.short.duration} s`); }
  else console.log(JSON.stringify({ long: T.long.duration, short: T.short.duration, warnings: [...T.long.warnings, ...T.short.warnings] }));
}
