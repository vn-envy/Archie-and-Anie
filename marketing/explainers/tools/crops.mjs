// node tools/crops.mjs <slug> --cut long|short|x --palette <name> [--beats | --times 3,12.5] [--out dir]
// node tools/crops.mjs <run dir> [--cut long|short|x]            (a made run: every cut, its own palette)
// The 4x close-ups: for every beat (its caption mid-hold), the frame around the caption's anchor and around each
// label's anchor, rendered at four times the pixel density and saved full size, so a 480x270 window of the 16:9 frame
// (270x480 of 9:16) is a 1920x1080 picture to read. The Anatomy rule (DAILY.md step 3): at normal size the world reads
// as one machine; zoomed in, every region still has something true to find. Look for a bare face, a line that ends
// on nothing, a part shaded wrong, a leader dot off its subject. Writes <out>/<cut>-<palette>-t<time>-<id>.png and
// one sheet of all of them at 2x, <out>/<cut>-<palette>-crops.jpg.
import fs from 'node:fs';
import path from 'node:path';
import { args, chromium, openPage, readJSON, OUT, KIT, log, ASPECTS, CUTS } from './lib.mjs';
import { buildScene } from './build.mjs';
import { secs } from './stills.mjs';

const DSF = 4;
/** the crop windows of one rendered frame: the caption's anchor first, then each label's anchor (at most `max`) */
export function cropBoxes(r, aspect, max = 3) {
  const { width: W, height: H } = ASPECTS[aspect], cw = aspect === '9x16' ? 270 : 480, ch = aspect === '9x16' ? 480 : 270;
  const at = (x, y, id) => ({ id, x: Math.round(Math.min(Math.max(x - cw / 2, 0), W - cw)), y: Math.round(Math.min(Math.max(y - ch / 2, 0), H - ch)), w: cw, h: ch });
  const L = r.leaders || [], cap = L.find(l => l.id.startsWith('cap:')), labels = L.filter(l => !l.id.startsWith('cap:') && !l.id.startsWith('cone:') && !l.part);
  const out = [];
  if (cap) out.push(at(cap.x0, cap.y0, 'caption'));
  labels.forEach(l => { if (out.length < max) out.push(at(l.x0, l.y0, l.id.replace(/[^a-z0-9]+/gi, '-'))); });
  if (!out.length) out.push(at(W / 2, H / 2, 'centre'));
  return out;
}
export async function crops(slug, cut, palette, times, o = {}) {
  if (!o.noBuild) await buildScene(slug);
  const out = o.out || path.join(OUT, 'crops', slug);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium(), files = [];
  try {
    const [p, info] = await openPage(b, slug, cut, palette, { dsf: DSF });
    const T = (typeof times === 'function' ? times(info) : times).filter(t => t >= 0 && t <= info.duration);
    for (const t of T) {
      const r = await p.evaluate(t2 => window.render(t2), t);
      const beat = (r.texts.find(x => x.kind === 'caption') || {}).id || 'no-caption';
      for (const box of cropBoxes(r, info.aspect)) {
        const f = path.join(out, `${cut}-${palette}-t${t.toFixed(2)}-${beat.replace(/^cap:/, '')}-${box.id}.png`);
        await p.screenshot({ path: f, clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
        files.push({ t, beat, box: box.id, file: f });
      }
    }
    if (p._errors.length) throw new Error('page errors: ' + p._errors.join(' | '));
    // the sheet: every crop at 2x, labelled
    const PG = JSON.parse(fs.readFileSync(path.join(KIT, 'palettes.json'), 'utf8')), page = PG.pages[PG.palettes[palette].page];
    const vertical = info.aspect === '9x16', cols = vertical ? 5 : 3, cw = vertical ? 270 * 2 : 480 * 2, ch = vertical ? 480 * 2 : 270 * 2;
    const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:${page.bg};color:${page.muted};font:500 13px ui-monospace,monospace}h1{font:400 28px serif;color:${page.ink};margin:22px 24px 14px}
.g{display:grid;grid-template-columns:repeat(${cols},${cw}px);gap:14px;padding:0 24px 24px}.c img{width:${cw}px;height:${ch}px;display:block;border:1px solid ${page.track}}.c div{margin-top:5px;color:${page.ink}}</style>
<h1>${esc(info.title)} · ${cut} · ${palette} · 4x crops (shown at 2x)</h1><div class="g">${files.map(f => `<div class="c"><img src="file://${f.file}"><div>${f.t.toFixed(1)} s · ${esc(f.beat)} · ${esc(f.box)}</div></div>`).join('')}</div>`;
    const hf = path.join(out, `${cut}-${palette}-crops.html`); fs.writeFileSync(hf, html);
    const sp = await b.newPage({ viewport: { width: 24 * 2 + cols * cw + (cols - 1) * 14, height: 800 }, deviceScaleFactor: 1 });
    await sp.goto('file://' + hf); await sp.waitForTimeout(150);
    const sheet = path.join(out, `${cut}-${palette}-crops.jpg`);
    await sp.screenshot({ path: sheet, fullPage: true, type: 'jpeg', quality: 86 });
    return { info, files, sheet };
  } finally { await b.close(); }
}
/** each beat's caption mid-hold */
export const beatMid = info => info.beats.filter(b => b.text).map(b => +((b.textAt + b.readEnd) / 2).toFixed(2));

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args();
  if (!a._[0]) { console.error('usage: node tools/crops.mjs <slug> --cut long|short|x --palette <name> [--beats|--times ..]  |  node tools/crops.mjs <run dir> [--cut ..]'); process.exit(2); }
  const runDir = path.resolve(a._[0]);
  if (fs.existsSync(path.join(runDir, 'run.json'))) {
    const run = readJSON(path.join(runDir, 'run.json')), cuts = a.cut ? [a.cut] : Object.keys(CUTS).filter(c => fs.existsSync(path.join(runDir, c, 'timeline.json')));
    for (const cut of cuts) {
      const info = readJSON(path.join(runDir, cut, 'timeline.json'));
      const r = await crops(info.slug, cut, info.palette, beatMid, { out: path.join(runDir, cut, 'crops'), noBuild: !!run });
      log(`${r.files.length} crops -> ${r.sheet}`);
    }
  } else {
    if (!a.cut) { console.error('--cut long|short|x is needed'); process.exit(2); }
    const times = a.times ? String(a.times).split(',').map(secs) : beatMid;
    const r = await crops(a._[0], a.cut, a.palette || 'colour-light', times, { out: a.out });
    log(`${r.files.length} crops -> ${r.sheet}`);
  }
}
