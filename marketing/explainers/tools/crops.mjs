// node tools/crops.mjs <slug> --cut long|short|x --palette <name> [--beats | --times 3,12.5] [--out dir] [--both] [--grid] [--geom] [--part id,id]
// node tools/crops.mjs <run dir> [--cut long|short|x]      (a made run: every cut in its own palette and the partner; the make step's record)
// The 4x close-ups: for every beat (its caption mid-hold), a 480x270 window of the 16:9 frame (270x480 of 9:16) around
// the caption's anchor and around every label's anchor, rendered at four times the pixel density and saved full size,
// so each is a 1920x1080 picture to read. The Anatomy rule (DAILY.md step 3): at normal size the world reads as one
// machine; zoomed in, every region still has something true to find. Look for a bare face, a line that ends on
// nothing, a part shaded wrong, a leader dot off its subject. More windows:
//   crop points    up to two a world registered with K.regCrop (a pipe end, a disc face; pipe ends first), each at least
//                  CROP_GAP (200 px) from every window already chosen;
//   --part a,b     a window on each named part (World.parts through window.partsAt); a world without a manifest says so;
//   --grid         the detail pass (a Hero): every 480x270 / 270x480 window of the world region (under the header's
//                  progress bar) that holds at least half of a filled shape (getBBox of the stage's paths, circles and
//                  ellipses; plates and cards are rects and never count), ids g<col>x<row>; with --geom the solids'
//                  screen hulls from window.render(t).solids (window.__geom) are the shapes instead;
//   --both         the partner palette too: the same kind in the other mode (colour-light <-> colour-dark, mono-light
//                  <-> mono-dark, archie-*, anie-*): what one page tone hides the other shows.
// Names: in beat mode (--beats, the default) <out>/<cut>-<palette>-<beat>-<box>.png, the same from round to round, so
// the fixer opens round r2's crop beside r1's (--out out/crops/<slug>/r<N>, read from the cwd); with --times the time is in the name,
// <cut>-<palette>-t<time>-<beat>-<box>.png. crops.json beside them carries every crop's time, beat, box and window
// (one file per --out, merged per cut and palette), and <cut>-<palette>-crops.jpg is the sheet of all of them at 2x,
// each labelled with its time. A made run (run dir mode; make.mjs's crops step after the sheets): <run>/<cut>/crops/
// in the cut's palette and its partner, the anchors of every beat and the grid at the hold and the three beats with
// the most solids on screen: the delivery record, read once in the step 6 gates.
import fs from 'node:fs';
import path from 'node:path';
import { args, chromium, openPage, readJSON, writeJSON, OUT, PALETTES, log, ASPECTS, CUTS } from './lib.mjs';
import { buildScene } from './build.mjs';
import { secs } from './stills.mjs';
import { sheetHTML, shootSheet } from './sheet.mjs';

const DSF = 4;
/** the least distance (px) between a registered crop point's window and every other window */
export const CROP_GAP = 200;
/** the partner palette of a palette: the same kind (and accent) in the other mode, or null when it has none */
export function partnerPalette(name) {
  const p = PALETTES.palettes[name];
  if (!p) throw new Error(`unknown palette ${name}; one of ${Object.keys(PALETTES.palettes).join(', ')}`);
  return Object.keys(PALETTES.palettes).find(n => n !== name && PALETTES.palettes[n].kind === p.kind && PALETTES.palettes[n].mode !== p.mode && (PALETTES.palettes[n].accent || '') === (p.accent || '')) || null;
}
const slugify = s => String(s).replace(/[^a-z0-9]+/gi, '-');
/** the crop windows of one rendered frame (r = window.render(t)): the caption's anchor first, then every label's
 *  anchor (a second anchor within 24 px of a window's centre is that window), then up to two registered crop points
 *  (pipe ends before discs, each >= CROP_GAP from every window so far; ids <kind>-<n>), then the named parts asked
 *  for (o.parts: window.partsAt(t) entries; ids part-<id>), then the grid (o.grid = { top, boxes }: every window of
 *  the region below top that holds at least half of one of the boxes [x, y, w, h]; ids g<col>x<row>); a frame with
 *  none of these gets its centre */
export function cropBoxes(r, aspect, o = {}) {
  const { width: W, height: H } = ASPECTS[aspect], cw = aspect === '9x16' ? 270 : 480, ch = aspect === '9x16' ? 480 : 270;
  const out = [];
  const far = (x, y, d) => out.every(b => Math.hypot(b.cx - x, b.cy - y) >= d);
  const at = (x, y, id) => ({ id, x: Math.round(Math.min(Math.max(x - cw / 2, 0), W - cw)), y: Math.round(Math.min(Math.max(y - ch / 2, 0), H - ch)), w: cw, h: ch, cx: x, cy: y });
  const L = r.leaders || [], cap = L.find(l => l.id.startsWith('cap:')), labels = L.filter(l => !l.id.startsWith('cap:') && !l.id.startsWith('cone:') && !l.part);
  if (cap) out.push(at(cap.x0, cap.y0, 'caption'));
  labels.forEach(l => { if (far(l.x0, l.y0, 24)) out.push(at(l.x0, l.y0, slugify(l.id))); });
  const RANK = { 'pipe-end': 0, disc: 1 }, pts = (r.crops || []).slice().sort((a, b) => (RANK[a.kind] ?? 2) - (RANK[b.kind] ?? 2)), nOf = {};
  let extra = 0;
  for (const c of pts) {
    if (extra >= 2) break;
    if (!far(c.x, c.y, CROP_GAP)) continue;
    extra++; nOf[c.kind] = (nOf[c.kind] || 0) + 1;
    out.push(at(c.x, c.y, `${slugify(c.kind)}-${nOf[c.kind]}`));
  }
  (o.parts || []).forEach(p => { if (far(p.x, p.y, 24)) out.push(at(p.x, p.y, 'part-' + slugify(p.id))); });
  if (o.grid) {
    const top = Math.max(0, Math.min(o.grid.top || 0, H - ch)), cols = Math.ceil(W / cw), rows = Math.ceil((H - top) / ch), boxes = o.grid.boxes || [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = Math.min(i * cw, W - cw), y = Math.min(top + j * ch, H - ch);
      const hit = boxes.some(([bx, by, bw, bh]) => { const ix = Math.max(0, Math.min(x + cw, bx + bw) - Math.max(x, bx)), iy = Math.max(0, Math.min(y + ch, by + bh) - Math.max(y, by)); return bw > 0 && bh > 0 && ix * iy >= .5 * bw * bh; });
      if (hit) out.push({ id: `g${i + 1}x${j + 1}`, x, y, w: cw, h: ch, cx: x + cw / 2, cy: y + ch / 2 });
    }
  }
  if (!out.length) out.push(at(W / 2, H / 2, 'centre'));
  return out;
}
/** in the page: the world region's top (the header's progress bar at barY plus the gap cards.ts leaves, else the safe
 *  area's top while the title card is up) and the boxes of the filled shapes on the stage, in frame coordinates */
const WORLD_BOXES = ({ vertical, safe }) => {
  const st = document.getElementById('stage');
  const bar = [...st.querySelectorAll('rect[height="4"][rx="2"]')].find(e => Math.abs(+e.getAttribute('x') - safe.x0) < 1);
  const top = bar ? +bar.getAttribute('y') + (vertical ? 26 : 20) : safe.y0;
  const boxes = [];
  for (const el of st.querySelectorAll('path, circle, ellipse')) {
    if (el.closest('defs, clipPath, mask, pattern, marker, symbol')) continue;
    const f = el.getAttribute('fill');
    if (!f || f === 'none') continue;
    const b = el.getBBox(), m = el.getCTM();
    if (!(b.width > 0 && b.height > 0)) continue;
    const P = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].map(([x, y]) => (m ? [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f] : [x, y]));
    const xs = P.map(q => q[0]), ys = P.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
    boxes.push([x0, y0, Math.max(...xs) - x0, Math.max(...ys) - y0]);
  }
  return { top, boxes };
};
/** in the page: the solids' screen hulls as boxes (window.__geom on for one render, then off; the stage is left at t) */
const GEOM_BOXES = async t => {
  window.__geom = true;
  try {
    const r = await window.render(t);
    return (r.solids || []).filter(s => s.hull && s.hull.length).map(s => { const xs = s.hull.map(q => q[0]), ys = s.hull.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys); return [x0, y0, Math.max(...xs) - x0, Math.max(...ys) - y0]; });
  } finally { window.__geom = false; }
};
/** the crops of one cut at the given times (a list, or a function of the cut's timeline) into o.out: the PNGs, the
 *  sheet and crops.json (merged per cut and palette; older crops of this cut and palette are removed first, so the
 *  folder is the record of this run; o.out is read from the cwd when relative). o.grid: true (every frame), 'dense' (the hold and the three story beats with the
 *  most solids on screen) or a list of times; o.geom: grid boxes from the geometry registry; o.part: part ids for
 *  --part; o.names 'time' puts the time in every file name; o.voice: a narrated cut's spec */
export async function crops(slug, cut, palette, times, o = {}) {
  if (!o.noBuild) await buildScene(slug);
  const out = path.resolve(o.out || path.join(OUT, 'crops', slug));
  fs.mkdirSync(out, { recursive: true });
  for (const f of fs.readdirSync(out)) if (f.startsWith(`${cut}-${palette}-`) && /\.(png|html|jpg)$/.test(f)) fs.rmSync(path.join(out, f), { force: true });
  const b = await chromium(), files = [];
  try {
    const [p, info] = await openPage(b, slug, cut, palette, { dsf: DSF, ...(o.voice ? { voice: o.voice } : {}) });
    const T = [...new Set((typeof times === 'function' ? times(info) : times).filter(t => t >= 0 && t <= info.duration))].sort((a, b) => a - b);
    const inBeat = t => info.beats.find(x => t >= x.a && t < x.b);
    const beatOf = (r, t) => ((r.texts.find(x => x.kind === 'caption') || {}).id || '').replace(/^cap:/, '') || (inBeat(t) || {}).id || 'no-beat';
    // the frames that get the grid sweep
    let gridAt = new Set();
    if (o.grid === true) gridAt = new Set(T);
    else if (Array.isArray(o.grid)) gridAt = new Set(o.grid.map(t => +(+t).toFixed(2)));
    else if (o.grid === 'dense') {
      const dens = [];
      for (const t of T) { const r = await p.evaluate(t2 => window.render(t2), t); dens.push({ t, parts: r.parts || 0, hold: !!(inBeat(t) || {}).hold }); }
      gridAt = new Set([...dens.filter(d => d.hold).map(d => d.t), ...dens.filter(d => !d.hold).sort((a, b) => b.parts - a.parts || a.t - b.t).slice(0, 3).map(d => d.t)]);
    }
    const want = typeof o.part === 'string' ? o.part.split(',').map(s => s.trim()).filter(Boolean) : null;
    let noManifest = false;
    for (const t of T) {
      const r = await p.evaluate(t2 => window.render(t2), t), beat = beatOf(r, t), x = {};
      if (want) {
        const P = await p.evaluate(t2 => window.partsAt(t2), t);
        if (!P.length) noManifest = true;
        x.parts = P.filter(q => want.includes(q.id));
        const miss = want.filter(id => !P.some(q => q.id === id));
        if (miss.length && P.length) log(`[crops] ! ${cut} ${beat} at ${t.toFixed(2)} s: no part ${miss.join(', ')} in the manifest (${P.length} parts: ${P.slice(0, 12).map(q => q.id).join(', ')}${P.length > 12 ? ', ...' : ''})`);
      }
      if (gridAt.has(t)) {
        x.grid = await p.evaluate(WORLD_BOXES, { vertical: info.aspect === '9x16', safe: info.safe });
        if (o.geom) x.grid.boxes = await p.evaluate(GEOM_BOXES, t);
      }
      for (const box of cropBoxes(r, info.aspect, x)) {
        const name = `${cut}-${palette}-${o.names === 'time' ? `t${t.toFixed(2)}-` : ''}${beat}-${box.id}.png`;
        await p.screenshot({ path: path.join(out, name), clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
        files.push({ cut, palette, t, beat, box: box.id, file: name, x: box.x, y: box.y, w: box.w, h: box.h });
      }
    }
    if (noManifest) log(`[crops] ! ${slug} has no parts manifest (World.parts is not defined): --part found nothing; define parts in world.ts (tools/parts.mjs prints it)`);
    if (p._errors.length) throw new Error('page errors: ' + p._errors.join(' | '));
    // the sheet: every crop at 2x, labelled with its time, beat and window
    const vertical = info.aspect === '9x16', cols = vertical ? 5 : 3, cw = vertical ? 270 * 2 : 480 * 2, ch = vertical ? 480 * 2 : 270 * 2;
    const html = sheetHTML({ palette, cols, cw, ch, title: `${info.title} · ${cut} · ${palette} · 4x crops (shown at 2x)`,
      sub: `${files.length} crops · ${T.length} frames${gridAt.size ? ` · grid on ${gridAt.size}` : ''}${want ? ` · parts ${want.join(', ')}` : ''}`,
      tiles: files.map(f => ({ file: path.join(out, f.file), label: `${f.t.toFixed(1)} s · ${f.beat} · ${f.box}`, sub: '' })) });
    const hf = path.join(out, `${cut}-${palette}-crops.html`); fs.writeFileSync(hf, html);
    const sheet = await shootSheet(b, hf, path.join(out, `${cut}-${palette}-crops.jpg`), cols, cw);
    // crops.json: every crop in this folder with its time (beat-mode names carry none), merged per cut and palette
    const jf = path.join(out, 'crops.json');
    let J = { version: 1, dsf: DSF, crops: [] };
    try { const old = readJSON(jf); if (Array.isArray(old.crops)) J = { ...J, ...old }; } catch {}
    J.crops = J.crops.filter(c => !(c.cut === cut && c.palette === palette)).concat(files);
    writeJSON(jf, J);
    return { info, files, sheet, json: jf, grid: [...gridAt] };
  } finally { await b.close(); }
}
/** each beat's caption mid-hold */
export const beatMid = info => info.beats.filter(b => b.text).map(b => +((b.textAt + b.readEnd) / 2).toFixed(2));
/** the mid frame of the captionless final hold (the run's grid sweep includes it) */
export const holdMid = info => info.beats.filter(b => b.hold).map(b => +((b.a + b.b) / 2).toFixed(2));
/** a made run's crops, the delivery record (make.mjs's crops step; run dir mode): the cut's palette and its partner,
 *  every beat's anchors at its caption mid-hold and the grid at the hold and the three densest beats, into
 *  <dir>/crops/ (one sheet per palette, crops.json); a narrated cut renders with its voice.json */
export async function cropRun(dir, cut, o = {}) {
  const info = readJSON(path.join(dir, 'timeline.json'));
  const vf = path.join(dir, 'voice.json'), voice = fs.existsSync(vf) ? readJSON(vf).spec : null;
  const palettes = [info.palette, partnerPalette(info.palette)].filter(Boolean), out = path.join(dir, 'crops');
  const r = { out, palettes, count: 0, sheets: [], grid: [] };
  for (const pal of palettes) {
    const c = await crops(info.slug, cut, pal, i => [...beatMid(i), ...holdMid(i)], { out, noBuild: o.noBuild, voice, grid: 'dense' });
    r.count += c.files.length; r.sheets.push(c.sheet); r.grid = c.grid;
  }
  return r;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args();
  if (!a._[0]) { console.error('usage: node tools/crops.mjs <slug> --cut long|short|x --palette <name> [--beats|--times ..] [--out dir] [--both] [--grid] [--geom] [--part a,b]  |  node tools/crops.mjs <run dir> [--cut ..]'); process.exit(2); }
  const runDir = path.resolve(a._[0]);
  if (fs.existsSync(path.join(runDir, 'run.json'))) {
    const cuts = a.cut ? [a.cut] : Object.keys(CUTS).filter(c => fs.existsSync(path.join(runDir, c, 'timeline.json')));
    let built = false;
    for (const cut of cuts) {
      const info = readJSON(path.join(runDir, cut, 'timeline.json'));
      if (!built) { await buildScene(info.slug); built = true; }
      const r = await cropRun(path.join(runDir, cut), cut, { noBuild: true });
      log(`${r.count} crops of ${cut} in ${r.palettes.join(' + ')} (grid on ${r.grid.length} frames) -> ${r.out}: ${r.sheets.map(f => path.basename(f)).join(', ')}, crops.json`);
    }
  } else {
    if (!a.cut) { console.error('--cut long|short|x is needed'); process.exit(2); }
    const byTime = !!a.times, times = byTime ? String(a.times).split(',').map(secs) : beatMid;
    const pals = [a.palette || 'colour-light'];
    if (a.both) { const q = partnerPalette(pals[0]); if (q) pals.push(q); else log(`[crops] ! ${pals[0]} has no partner palette`); }
    let noBuild = false;
    for (const pal of pals) {
      const r = await crops(a._[0], a.cut, pal, times, { out: a.out, names: byTime ? 'time' : 'beat', grid: !!a.grid, geom: !!a.geom, part: a.part, noBuild });
      noBuild = true;
      log(`${r.files.length} crops -> ${r.sheet}${r.grid.length ? ` (grid on ${r.grid.length} frames)` : ''}; ${r.json}`);
    }
  }
}
