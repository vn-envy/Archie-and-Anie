// Vendored for the scene pilot (split plan S11) from scratchpad split-scene/tools/usage.mjs (2026-10-21 09:38 UTC, sha256 067c42caba033bc46880c28fad2d372ba4feb49957b215cf0af6d7bc056f7883),
// the scene reader's read-only probe of 21 Oct. Changes from the source are marked PILOT.
import fs from 'node:fs';
const dir = process.argv[2];
const files = fs.readdirSync(dir).filter(f => f.endsWith('.world.ts'));
const PHEN = ['stream','arcArrow','current','conductor','fieldLoop','waveArcs','cone','rings','rays','heat','particles','force','pulse','moving','action','keepClear','mark','markOn','bubble','bubbleCone','transit'];
const PRIM = ['box','cyl','poly','line','ring','prism','plateW','plateU','onU','onV','onW','cylAxis','extrude','lathe','union','puff','convex','ellipsoidPts','visibleArc','tube','plate3','boxQ','frustum','ghost','glass','loft','stage','sphere','sectionW','ellipseW','onPlane','lineOn','along','circleP','rectP','hexP','gearP','arrowP','thickPath','proj','em'];
const LAB = ['label','tagItem','qtyItem','noteItem','dimItem','hair','note','qty','tag','chip','dimLine','scaleBreak','stepTag','packet','payload','partLabel','plateLabel'];
const rows = [];
for (const f of files) {
  const src = fs.readFileSync(dir + '/' + f, 'utf8');
  const L = src.split('\n');
  const n = L.length;
  const find = re => L.findIndex(l => re.test(l));
  const iBeats = find(/^const beats\b|^export const beats\b|^const BEATS\b|beats: Record<string, *(K\.)?BeatDef>/);
  const iCam = find(/^const C\s*=|^const CAM|^const cams|^const SHOT/);
  // K.* counts
  const kc = {};
  for (const m of src.matchAll(/\bK\.([A-Za-z0-9_]+)/g)) kc[m[1]] = (kc[m[1]] || 0) + 1;
  // destructured
  const de = (src.match(/const \{([^}]+)\} = K;/) || [,''])[1].split(',').map(s => s.trim().split(':')[0].trim()).filter(Boolean);
  for (const d of de) { const re = new RegExp('\\b' + d + '\\(', 'g'); const c = (src.match(re) || []).length; kc[d] = (kc[d] || 0) + c; }
  const sum = names => names.reduce((a, k) => a + (kc[k] || 0), 0);
  const raw = (src.match(/<circle|<path|<rect|<line|<polygon|<ellipse|<g /g) || []).length;
  const textLines = L.filter(l => /\btext: '|\bshort: '/.test(l)).length;
  const items = (src.match(/\{ id: '/g) || []).length;
  const nBeats = (src.slice(src.indexOf('beats')).match(/^  ['a-z0-9-]+'?: \{/gm) || []).length;
  const mathy = L.filter(l => /Math\.(sin|cos|sqrt|exp|hypot|atan2|pow)/.test(l)).length;
  const setupL = (() => { const a = find(/^function setup|^const setup|setup\s*[:=]\s*\(/); if (a < 0) return 0; let d = 0, i = a; for (; i < n; i++) { d += (L[i].match(/\{/g)||[]).length - (L[i].match(/\}/g)||[]).length; if (d <= 0 && i > a) break; } return i - a + 1; })();
  rows.push({ f, n, beatsFrom: iBeats + 1, beatLines: iBeats >= 0 ? n - iBeats : 0, camAt: iCam + 1, setupL, nBeats, textLines, items, raw, mathy, phen: sum(PHEN), prim: sum(PRIM), lab: sum(LAB), phenUsed: PHEN.filter(k => kc[k]).map(k => k + ':' + kc[k]).join(' '), kDistinct: Object.keys(kc).length });
}
console.table(rows.map(({ phenUsed, ...r }) => r));
for (const r of rows) console.log(r.f, '|', r.phenUsed);
