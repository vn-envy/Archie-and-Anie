// PNG stills of a compiled spec (or a reference) at given times, for looking at a frame QA names.
//   node pilot/tools/stills.mjs --spec <file> [--lesson] --cut long|short --times 12.5,40 --dir <out dir> [--palette p] [--boxes]
//   node pilot/tools/stills.mjs --ref <slug> --cut short --times 39.4 --dir <out dir>
// --boxes outlines every registered text box and leader, as QA sees them. Stills are scratch: never commit them.
import fs from 'node:fs';
import path from 'node:path';
import { args, buildRef, buildSpec } from './lib.mjs';
import { chromium, openPage } from '../../tools/lib.mjs';

const a = args(), dir = path.resolve(a.dir || '.'); fs.mkdirSync(dir, { recursive: true });
const built = a.ref ? await buildRef(a.ref) : await buildSpec(a.spec, { lesson: !!a.lesson });
const b = await chromium();
try {
  const [p, info] = await openPage(b, built.name, a.cut || 'long', a.palette || 'colour-light');
  for (const t of String(a.times).split(',').map(Number)) {
    const r = await p.evaluate(t2 => window.render(t2), t);
    if (a.boxes) await p.evaluate(r2 => {
      const svg = document.querySelector('#stage svg'), ns = 'http://www.w3.org/2000/svg';
      for (const x of r2.texts) { const e = document.createElementNS(ns, 'rect'); Object.entries({ x: x.x, y: x.y, width: x.w, height: x.h, fill: 'none', stroke: '#e0f', 'stroke-width': 1.5 }).forEach(([k, v]) => e.setAttribute(k, v)); svg.appendChild(e); }
      for (const l of r2.leaders) { const e = document.createElementNS(ns, 'line'); Object.entries({ x1: l.x0, y1: l.y0, x2: l.x1, y2: l.y1, stroke: '#0c0', 'stroke-width': 2 }).forEach(([k, v]) => e.setAttribute(k, v)); svg.appendChild(e); }
      for (const m of r2.moving) { const e = document.createElementNS(ns, 'rect'); Object.entries({ x: m.x, y: m.y, width: m.w, height: m.h, fill: 'none', stroke: '#f80', 'stroke-dasharray': '6 4', 'stroke-width': 1.5 }).forEach(([k, v]) => e.setAttribute(k, v)); svg.appendChild(e); }
    }, r);
    const f = path.join(dir, `${built.name}-${a.cut || 'long'}-${t.toFixed(2)}.png`);
    await p.screenshot({ path: f });
    console.log(f, r.texts.map(x => x.id).join(' '));
  }
  console.log(`${info.duration} s`);
} finally { await b.close(); }
