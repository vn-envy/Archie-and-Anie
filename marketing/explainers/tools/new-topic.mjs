// node tools/new-topic.mjs <slug> "How a heat pump moves *heat*"
// Scaffolds topics/<slug>/ with a working skeleton: world.ts (a stage tile and a placeholder hero, three beats and the
// hold), long.ts, short.ts, topic.json and a script.md template. It builds and renders at once
// (node tools/stills.mjs <slug> --cut long --beats); then replace the hero, the beats and the words. The skeleton's
// cuts are far too short on purpose: tools/timeline.mjs shows how much story is still missing.
import fs from 'node:fs';
import path from 'node:path';
import { args, KIT, log } from './lib.mjs';

const a = args(), slug = a._[0], title = a._[1];
if (!slug || !title || !/^[a-z0-9-]+$/.test(slug)) { console.error('usage: node tools/new-topic.mjs <slug: a-z 0-9 -> "<Headline with one *payoff* word>"'); process.exit(2); }
const dir = path.join(KIT, 'topics', slug);
if (fs.existsSync(dir)) { console.error(`${dir} exists`); process.exit(1); }
fs.mkdirSync(dir, { recursive: true });
const w = (f, s) => fs.writeFileSync(path.join(dir, f), s);
w('world.ts', `/* ${title.replace(/\*/g, '')}: ONE world, opened in place, and its beat library.
 * Levels: L1 the hero on its stage tile (1 u = 1 m). Replace the placeholder hero with the real machine (kit primitives:
 * box, cylAxis, frustum, extrude, lathe, loft ...) and write one beat per idea. Every number goes in script.md with its
 * source. Read kit/README.md and the two examples first. */
import * as K from '../../kit/src';
import type { V3, Cam, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A } = K;

/* ---------- the world ---------- */
const TILE = 60;
function hero(t: number) {
  // placeholder: a box with a turning wheel on its +v face (rebuilt from its angle every frame, never rotated on screen)
  const shapes = [...K.box(-8, -8, 0, 16, 16, 10, { top: 'face' })];
  const a = t * 2 * Math.PI / 6, c: V3 = [0, 8.01, 6], spokes = [0, 1, 2].map(i => K.line([K.proj(c), K.proj([4 * Math.cos(a + i * 2.09), 8.01, 6 + 4 * Math.sin(a + i * 2.09)])], 'stroke', 2.2));
  return { body: shapes, wheel: [K.poly(K.ringPts(c, [0, 1, 0], 4.5).map(K.proj), 'face', 'stroke', 1.7), ...spokes] };
}
function draw(v: View, t: number) {
  const c = v.cam, ws = v.ws || {};
  K.setLOD(c.k);
  let s = K.em(K.stage(-TILE / 2, -TILE / 2, TILE / 2, TILE / 2, 6), c, 'ground');
  const h = hero(t);
  s += K.em(h.body, c, 'structure', ws.lit ? 'lit' : 'normal') + K.em(h.wheel, c, 'structure');
  K.moving('wheel', c, K.ringPts([0, 8, 6], [0, 1, 0], 5, 12));
  return s;
}

/* ---------- cameras (16:9 | 9:16) ---------- */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const C = {
  wide: () => A(cam(8, [0, 0, 0], 700, 720), cam(10, [0, 0, 0], 540, 1300)),
  close: () => A(cam(16, [0, 4, 6], 700, 600), cam(18, [0, 4, 6], 540, 1150)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom'): K.CapPlaceLike => ({ anchor, band });

/* ---------- the beat library ---------- */
const beats: Record<string, BeatDef> = {
  site: {
    acc: 'structure', text: 'Say what the machine does, in one plain sentence a curious 14-year-old would follow.',
    shot: C.wide,
    items: [{ id: 'size', text: '16 m', at: 1.6 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = K.dimItem(b, 'size', t, [-8, 10, 0], [8, 10, 0], [0, 1, 0], c, { ly: 30 });
      return { level: 'L1', cam: c, ws: {}, over, cap: A(capH(scr(c, [8, -8, 10]), 'right', { gap: 160 }), capV(scr(c, [0, 0, 12]), 'top')) };
    },
  },
  part: {
    acc: 'structure', text: 'One beat, one idea: what this part does and why, with the part lit.',
    shot: C.close,
    items: [{ id: 'name', text: 'THE PART', at: 1.4 }],
    hand: { text: '1 → 2' },
    view: (b, t) => {
      const c = b.cam(t), p = scr(c, [0, 8, 6]);
      return { level: 'L1', cam: c, ws: { lit: b.capUp(t) }, over: K.label(b, 'name', t, p, [p[0] + 140, p[1] - 120], 'start'), pay: { pts: [p, [p[0] + 200, p[1] + 60]] },
        cap: A(capH(p, 'left', { gap: 260 }), capV(p, 'top')) };
    },
  },
  'r-one': {
    acc: 'structure', text: 'A recap line: one short sentence per chapter.', shot: C.wide, push: 0,
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: { lit: b.capUp(t) }, cap: A(capH(scr(c, [8, -8, 10]), 'right', { gap: 160 }), capV(scr(c, [0, 0, 12]), 'top')) }; },
  },
  hold: { acc: 'structure', text: '', shot: C.wide, view: (b, t) => ({ level: 'L1', cam: b.cam(t), ws: {} }) },
};

const world: K.World = { slug: '${slug}', title: '${title.replace(/'/g, "\\'")}', beats, draw, setup: (_T: Timeline) => {} };
export default world;
`);
w('long.ts', `/* The long cut: 16:9 for YouTube, 4:40-5:20 (about 5 minutes), the SLOWER cut (pace profile 'long'): 5-7 chapters,
 * one idea per beat, a recap of 3-4 lines that reopens each part. The kit times every beat from its words; if the cut
 * runs long, drop a beat or tighten the words (never speed it up). */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'The big picture', beats: ['site'] },
    { title: 'The part', beats: ['part'] },
    { title: 'Recap', beats: ['r-one'] },
  ],
};
export default long;
`);
w('short.ts', `/* The short cut: 9:16, 2:00-2:50 (2:00-2:20 fits X too; over 2:20, list xDrop beats for the X trim). A tighter story
 * of the same world (pace profile 'short'), not a sped-up copy. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true,
  chapters: [
    { title: 'The big picture', beats: ['site'] },
    { title: 'The part', beats: ['part'] },
  ],
  xDrop: [],
};
export default short;
`);
// topic.json: fill trend, sources (>= 3, publisher and title + url) and post before make.mjs (rules.mjs checks them)
w('topic.json', JSON.stringify({ slug, topic: title.replace(/\*/g, ''), kind: 'daily', trend: { what: '', where: [], seen: '' },
  sources: [{ title: 'Primary or authoritative source 1', url: 'https://...' }, { title: 'Source 2', url: 'https://...' }, { title: 'Source 3 (the long cut needs three)', url: 'https://...' }],
  post: { youtubeTitle: title.replace(/\*/g, ''), hook: 'One line that makes a scroller stop.', lines: ['One short line.', 'Another short line.'], hashtags: ['#howitworks', '#science', '#engineering'], tags: ['how it works'] } }, null, 1) + '\n');
w('script.md', `# ${title}: script and sources

Why now: (what is trending, where, since when; the search results that showed it)

## Long cut, chapter by chapter

| Chapter | Beat | Caption | On screen | Sources |
|---|---|---|---|---|
| 1 · ... | \`site\` | ... | ... | [S1] |

## Short cut

The beats it keeps, in order, with their \`short\` captions.

## Numbers and how they were rounded

## Sources

- **[S1]** ...
`);
log(`created ${dir}\n  next: node tools/timeline.mjs ${slug}   and   node tools/stills.mjs ${slug} --cut long --beats`);
