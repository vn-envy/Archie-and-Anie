// node tools/parts.mjs <slug> [--cut long|short|x] [--palette <name>] [--json]
// The parts manifest (World.parts, read through window.partsAt) at every caption mid-hold of a cut, by group: a line
// per beat (how many named parts of each group, how many lit) and the union over the cut as a markdown table by group
// with its counts, ready to paste into script.md's "Parts list". Exits 1 when the world has a manifest and any caption
// mid-hold names fewer than PARTS_MIN parts (tools/qa.mjs, the parts floor) or leaves one of the five groups (base,
// structure, mechanism, controls, subject) empty. A world with no manifest (today every example and every published
// topic: none defines World.parts) prints a note and exits 0: the manifest is the next topic's work, not a QA failure
// (QA's `parts` check counts the solids drawn, never this list).
import { args, chromium, openPage, sceneDir, log } from './lib.mjs';
import { buildScene } from './build.mjs';
import { PARTS_MIN } from './qa.mjs';

export const GROUPS = ['base', 'structure', 'mechanism', 'controls', 'subject'];
/** one manifest by group: ids per group (the five groups first, then any other the world used), the total, the lit
 *  ids and which of the five groups are empty */
export function summarise(parts) {
  const groups = Object.fromEntries(GROUPS.map(g => [g, []]));
  for (const p of parts) (groups[p.group] || (groups[p.group] = [])).push(p.id);
  return { groups, total: parts.length, lit: parts.filter(p => p.lit).map(p => p.id), empty: GROUPS.filter(g => !groups[g].length) };
}
/** the problems of a cut's manifests at its caption mid-holds ([{ beat, t, parts }]): under the floor, an empty group */
export function partsProblems(beats, floor = PARTS_MIN) {
  const P = [];
  for (const b of beats) {
    const s = summarise(b.parts);
    if (s.total < floor) P.push(`${b.beat} at ${b.t.toFixed(2)} s names ${s.total} part(s), under the floor of ${floor}`);
    if (s.empty.length) P.push(`${b.beat} at ${b.t.toFixed(2)} s has no ${s.empty.join(', ')} part`);
  }
  return P;
}
/** the markdown parts table of a cut for script.md: the union of its manifests by group, the count in each row */
export function partsTable(beats) {
  const seen = new Map();
  for (const b of beats) for (const p of b.parts) if (!seen.has(p.id)) seen.set(p.id, p);
  const s = summarise([...seen.values()]);
  return ['| Group | Count | Parts |', '|---|---|---|', ...Object.entries(s.groups).map(([g, ids]) => `| ${g} | ${ids.length} | ${ids.join(', ')} |`), '', `Total: ${s.total} named parts over ${beats.length} caption mid-hold(s)`].join('\n');
}
/** the manifests of a cut at every caption mid-hold: { info, beats: [{ beat, t, parts }], manifest } */
export async function partsReport(slug, cut, palette = 'colour-light', o = {}) {
  if (!o.noBuild) await buildScene(slug);
  const b = await chromium();
  try {
    const [p, info] = await openPage(b, slug, cut, palette);
    const beats = [];
    for (const bt of info.beats.filter(x => x.text)) {
      const t = +((bt.textAt + bt.readEnd) / 2).toFixed(2);
      beats.push({ beat: bt.id, t, parts: await p.evaluate(t2 => window.partsAt(t2), t) });
    }
    if (p._errors.length) throw new Error('page errors: ' + p._errors.join(' | '));
    return { info, beats, manifest: beats.some(x => x.parts.length) };
  } finally { await b.close(); }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args();
  if (!a._[0]) { console.error('usage: node tools/parts.mjs <slug> [--cut long|short|x] [--palette <name>] [--json]'); process.exit(2); }
  const slug = a._[0], cut = a.cut || 'long', r = await partsReport(slug, cut, a.palette || 'colour-light');
  if (a.json) { log(JSON.stringify({ slug, cut, manifest: r.manifest, beats: r.beats }, null, 1)); process.exit(0); }
  if (!r.manifest) {
    log(`${slug} ${cut}: NO PARTS MANIFEST. World.parts is not defined in ${sceneDir(slug)}/world.ts, so window.partsAt(t) is empty at all ${r.beats.length} caption mid-holds (today the examples and every published topic have none). Nothing to check here; QA's \`parts\` floor counts the solids drawn.`);
    log(`  To get the table for script.md: parts: (v, t) => [{ id: 'rail-1', group: 'structure', q: K.centreOf(...) }, ...] in world.ts (groups: ${GROUPS.join(', ')}), then run this again.`);
    process.exit(0);
  }
  log(`${slug} ${cut} (${r.info.palette}): the parts manifest at ${r.beats.length} caption mid-holds (floor ${PARTS_MIN}, every group named)`);
  log(`  ${'beat'.padEnd(12)} ${'t'.padStart(7)}  total ${GROUPS.map(g => g.padStart(9)).join('')}    other  lit`);
  for (const b of r.beats) { const s = summarise(b.parts), other = Object.keys(s.groups).filter(g => !GROUPS.includes(g)).reduce((k, g) => k + s.groups[g].length, 0); log(`  ${b.beat.padEnd(12)} ${b.t.toFixed(2).padStart(7)}  ${String(s.total).padStart(5)} ${GROUPS.map(g => String(s.groups[g].length).padStart(9)).join('')} ${String(other).padStart(8)}  ${s.lit.join(', ') || '-'}`); }
  log('\nFor script.md (## Parts list):\n' + partsTable(r.beats));
  const P = partsProblems(r.beats);
  if (P.length) { log(`\n${P.length} problem(s):`); P.forEach(x => log('  FAIL ' + x)); process.exit(1); }
  log(`\nok: every caption mid-hold names at least ${PARTS_MIN} parts and every group`);
}
