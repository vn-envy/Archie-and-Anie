// node --test tools/qa.test.mjs          (npm test runs every tools/*.test.mjs; tools/selftest.mjs spawns that once)
// node tools/qa.test.mjs --capture       re-captures tools/fixtures/wind-turbine-registry.json from a live render
// The planted-fault controls of tools/qa.mjs (ruling Q7, the Anatomy skill's rule: a control that does not fail means
// the check is broken, references/verify.md:162). The pattern is re-expressed from the skill's scripts/lines.test.mjs
// lines 13-38 (wheresryan22/anatomy at commit 1482e84, MIT, licence text in kit/vendor/anatomy/LICENSE): a planted
// floating line in a small SVG must fail the line-end check and a closed path must pass; nothing is copied from it,
// the two SVG plants below are check-qa.mjs's. One planted fault and one clean twin
// per check id, driven from a registry captured live from wind-turbine: the example built by tools/build.mjs, opened
// with lib.mjs openPage, window.__geom set, window.render(t) at two settled frames a cut (the read-end of the `lift`
// beat, nine solids and six labels, and of the `gen` beat, twenty solids and the generator's marks), the timeline
// trimmed to the fields the checks read. A hand-written registry would drift from REG's shape; the captured one is
// re-made with --capture whenever that shape changes. The page is stood in for by pageOf(): layoutQA and staticQA read
// it only through evaluate(), so a stub answers render(t) with a fixture frame, camSpeedAt with a chosen speed, the
// vendored line-end check with chosen problems and window.__allow with a list. The example is held at QA v2 with
// nine solids under the v4 floor, so the layout controls on the `lift` frame lift its count to PARTS_MIN (parts has
// its own control on the real counts).
// Controls here, by check id:
//   timeline   duration, window, pace-profile, chapters, reading-time, caption-hold, beat-reading-load, item-spacing,
//              text-gap, big-moves, no-url, beat-order, glyphs, kit-warning, camera-settled, long-slower
//   narrated   voice, voice-every-caption, voice-clips-in-beat, voice-no-overlap, voice-frame-aligned,
//              voice-caption-text, voice-hold, no-dotted-circle (a narrated twin of the long cut; the committed
//              Devanagari subset through HarfBuzz)
//   frame      safe-area, overlap, caption-on-moving, contrast, mark-contrast, min-size, leader-crosses-text,
//              port-clear, leader-reaches-text, leader-length, subject-in-ui, label-on-mark, item-during-action,
//              parts, lit
//   geometry   line-ends (the wiring on the stubbed page; the vendored check itself in a headless Chromium on a planted
//              SVG, skipped by name when no Chromium is installed), depth-order, support, screen-folds, crowding,
//              self-overlap
//   frames     frames-complete, reading-time-measured, text-gap-measured, camera-settled-measured
//   file       pops (its rule on synthetic signalstats rows)
// Without a control here, and why: dimensions, format, faststart, file-duration, x-limit, loudness, bed-no-drone,
// bed-dynamics, black-frames, empty-frames and frozen-stretches read an encoded MP4 through ffmpeg (probe, the
// loudness and signalstats filters, freezedetect): a control would encode a video with a soundtrack, about a minute,
// and the make step's qa.txt is their record; voice-onset-mp4, voice-clips-decoded, subs-srt, subs-vtt, voice-tails,
// voice-heads, voice-over-bed, voice-dry and voice-approved read a narrated MP4, its decoded clips and the clip
// store (tools/voice-selftest.mjs drives the voice step against the mock server).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import assert from 'node:assert/strict';
import { KIT, CHROME, today } from './lib.mjs';
import { timelineChecks, voiceHoldNeed, paceRatioCheck, crossQA, staticQA, layoutQA, framesQA, geomAcc, geomFrame, geomReport, popWindows, popsOf, POP_DIF, POP_AVG, limitsOf, Report, PARTS_MIN, EXAMPLES_QA_VERSION, QA_VERSION, LINE_OPTS } from './qa.mjs';
import { projectionAt } from './routes.mjs';
import { cameraOf } from '../kit/vendor/anatomy/iso-kit.mjs';
import { fillet } from '../kit/vendor/anatomy/lathe.mjs';

const SLUG = 'wind-turbine', FILE = path.join(KIT, 'tools/fixtures', `${SLUG}-registry.json`);
/** the frames captured per cut, by beat id: `lift` is the dense layout (six labels, the section cone, nine solids),
 *  `gen` the full one (twenty solids, two marks, the floor met) */
const BEATS = ['lift', 'gen'];
/** the timeline fields the checks read (qa.mjs timelineChecks, staticQA, layoutQA, frameChecks, popWindows) */
const INFO_KEYS = ['slug', 'cut', 'aspect', 'duration', 'width', 'height', 'palette', 'safe', 'minText', 'capBody', 'bg', 'target', 'xDrop', 'pace', 'warnings', 'titleCard', 'chapters', 'beats', 'events', 'holds', 'end'];
const BEAT_KEYS = ['id', 'chapter', 'text', 'hold', 'a', 'b', 'M', 'moveEnd', 'capIn', 'textAt', 'typedAt', 'readEnd', 'capOut', 'chars', 'kRatio', 'hand', 'enter', 'items', 'push', 'voice'];
const pickKeys = (o, keys) => Object.fromEntries(keys.filter(k => o[k] !== undefined).map(k => [k, o[k]]));
/** the live capture: build the example, render the two frames of each cut with the geometry registry on, write the
 *  fixture (one line per frame, so a diff reads) */
async function capture() {
  const { chromium, openPage } = await import('./lib.mjs'), { buildScene } = await import('./build.mjs');
  await buildScene(SLUG);
  const git = spawnSync('git', ['-C', KIT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }), commit = git.status === 0 ? git.stdout.trim().slice(0, 10) : null;
  const out = { captured: { slug: SLUG, date: today(), kit: commit, qaVersion: QA_VERSION, palette: 'colour-light', how: 'node tools/qa.test.mjs --capture: window.__geom = true, then window.render(t) at the read-end of the lift and gen beats (geomTimes), the timeline trimmed to what the checks read' } };
  const b = await chromium();
  try {
    for (const cut of ['long', 'short']) {
      const [p, info] = await openPage(b, SLUG, cut, 'colour-light');
      await p.evaluate(() => { window.__geom = true; });
      const frames = {};
      for (const id of BEATS) {
        const bt = info.beats.find(x => x.id === id), t = +(bt.readEnd - .2).toFixed(2);
        frames[id] = { t, reg: await p.evaluate(t2 => window.render(t2), t) };
      }
      out[cut] = { info: { ...pickKeys(info, INFO_KEYS), beats: info.beats.map(x => pickKeys(x, BEAT_KEYS)) }, frames };
      await p.close();
    }
  } finally { await b.close(); }
  const L = ['{', ` "captured": ${JSON.stringify(out.captured)},`];
  for (const cut of ['long', 'short']) {
    L.push(` "${cut}": {`, `  "info": ${JSON.stringify(out[cut].info)},`, '  "frames": {');
    BEATS.forEach((id, i) => L.push(`   "${id}": ${JSON.stringify(out[cut].frames[id])}${i < BEATS.length - 1 ? ',' : ''}`));
    L.push('  }', ` }${cut === 'long' ? ',' : ''}`);
  }
  L.push('}', '');
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, L.join('\n'));
  console.log(`captured ${path.relative(KIT, FILE)}: ${(fs.statSync(FILE).size / 1024).toFixed(0)} KB, ${['long', 'short'].map(c => `${c} ${BEATS.map(id => `${id} at ${out[c].frames[id].t} s (${out[c].frames[id].reg.parts} parts, ${(out[c].frames[id].reg.solids || []).length} solids, ${out[c].frames[id].reg.texts.length} texts)`).join(', ')}`).join('; ')}`);
}
if (process.argv.includes('--capture')) { await capture(); process.exit(0); }

/* ---------- the fixture and the stand-in page ---------- */
const FIX = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const copy = o => JSON.parse(JSON.stringify(o));
const infoOf = cut => copy(FIX[cut].info);
/** a captured frame, copied, with its time; o.parts lifts the count (see the header) */
const frameOf = (cut, id, o = {}) => { const f = FIX[cut].frames[id]; return { t: f.t, reg: { ...copy(f.reg), ...(o.parts ? { parts: o.parts } : {}) } }; };
const BLANK = { texts: [], moving: [], marks: [], leaders: [], keep: [], cam: 0 };
/** a stand-in for the Playwright page: render(t) answers from o.frame (a registry, or a function of t), camSpeedAt
 *  from o.speed(t), the vendored line-end check (evaluated as a string) from o.lines, window.__allow from o.allow */
function pageOf(o = {}) {
  return { evaluate: async (src, arg) => {
    if (typeof src === 'string') return o.lines || { lines: 0, ends: 0, problems: [] };
    const s = src.toString();
    if (s.includes('camSpeedAt')) return o.speed ? o.speed(arg) : 0;
    if (s.includes('render')) return typeof o.frame === 'function' ? o.frame(arg) : (o.frame || BLANK);
    if (s.includes('__allow')) return o.allow || [];
    return undefined;
  } };
}
const ids = R => R.failures.map(f => f.id);
const detail = (R, id) => R.checks.find(c => c.id === id)?.detail || '';
/** the layout (and with o.geom the geometry) checks on one registry at time t, through layoutQA */
const layout = (info, reg, t, o = {}) => layoutQA(pageOf({ frame: reg, ...o }), info, [t], 'control', null, o.geom ? { geom: [t] } : {});
/** the timeline checks on an info */
const timeline = (info, cut = 'long', fonts = null) => { const R = new Report('control'); timelineChecks(info, R, cut, fonts); return R; };
/** a moment at least a second clear of every scheduled text, for a planted event */
const freeAt = info => { for (let t = 1; t < info.duration; t += .5) if (!info.events.some(e => Math.abs(e.at - t) < 1)) return t; throw new Error('no free moment'); };
const event = (info, text, at = freeAt(info)) => ({ id: 'plant', kind: 'item', beat: 'none', text, at, until: at + 100 });
const text = (reg, id) => reg.texts.find(x => x.id === id);
const caption = reg => reg.texts.find(x => x.kind === 'caption');
const leader = (reg, id) => reg.leaders.find(l => l.id === id);
/** a 60 px square inside the frame that no solid's hull touches (a hand-made hull for a planted solid) */
function emptySquare(reg, info, dx = 0) {
  const boxes = (reg.solids || []).map(s => s.hull.reduce((b, q) => [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[0]), Math.max(b[3], q[1])], [1e9, 1e9, -1e9, -1e9]));
  for (let y = 20; y < info.height - 100; y += 40) for (let x = 20; x < info.width - 100; x += 40) {
    if (!boxes.some(b => x + 80 >= b[0] - 4 && x <= b[2] + 4 && y + 80 >= b[1] - 4 && y <= b[3] + 4)) return [[x + dx, y], [x + dx + 60, y], [x + dx + 60, y + 60], [x + dx, y + 60]];
  }
  throw new Error('no empty square');
}

/* ---------- the fixture itself ---------- */
test('the fixture is a live capture of wind-turbine: both cuts, the two beats, the registry shape of window.render(t)', () => {
  assert.equal(FIX.captured.slug, SLUG);
  for (const cut of ['long', 'short']) {
    const I = FIX[cut].info;
    assert.equal(I.slug, SLUG); assert.equal(I.cut, cut); assert.ok(I.events.length > 30 && I.beats.length >= 10 && I.chapters.length >= 3);
    for (const id of BEATS) {
      const { t, reg } = FIX[cut].frames[id], bt = I.beats.find(x => x.id === id);
      assert.ok(Math.abs(t - (bt.readEnd - .2)) < .006, `${cut} ${id} at ${t}`);
      for (const k of ['texts', 'moving', 'marks', 'leaders', 'keep', 'solids', 'routes']) assert.ok(Array.isArray(reg[k]), `${cut} ${id} ${k}`);
      assert.ok(typeof reg.parts === 'number' && typeof reg.cam === 'number' && caption(reg) && caption(reg).id === `cap:${id}`);
      assert.ok(reg.solids.every(s => Array.isArray(s.hull) && (s.box === null || (s.box.length === 2 && s.box[0].length === 3))));
    }
    assert.ok(FIX[cut].frames.gen.reg.parts >= PARTS_MIN, `the gen frame meets the floor (${FIX[cut].frames.gen.reg.parts})`);
  }
  assert.ok(fs.statSync(FILE).size < 200 * 1024, 'under 200 KB');
});

/* ---------- the timeline checks ---------- */
/** one timeline control: plant(info) mutates a copy; the planted copy fails exactly [id], the clean twin nothing */
async function tlControl(id, plant, cut = 'long') {
  const bad = infoOf(cut); plant(bad);
  assert.deepEqual(ids(timeline(bad, cut)), [id], `planted: ${detail(timeline(bad, cut), id)}`);
  assert.deepEqual(ids(timeline(infoOf(cut), cut)), []);
}
test('duration: a cut outside its window fails', () => tlControl('duration', i => { i.duration = limitsOf(i, 'long').lim[1] + 10; }));
test('window: a page built against another window fails', () => tlControl('window', i => { i.target = [1, 2]; }));
test('pace-profile: the wrong profile on a cut fails', () => tlControl('pace-profile', i => { i.pace = { ...i.pace, name: 'short' }; }));
test('chapters: fewer than three fails', () => tlControl('chapters', i => { i.chapters = i.chapters.slice(0, 2); }));
test('reading-time: a text up shorter than its typing and reading fails', () => tlControl('reading-time', i => { const e = i.events.find(x => x.id === 'cap:gen'); e.until = e.at + .1; }));
test('caption-hold: a caption held short of its reading time fails', () => tlControl('caption-hold', i => { const b = i.beats.find(x => x.id === 'gen'); b.text = [b.text, b.text, b.text].join(' '); }));
test('beat-reading-load: a beat put up more characters than its reading can take fails', () => tlControl('beat-reading-load', i => { const b = i.beats.find(x => x.id === 'gen'); i.events.push({ ...event(i, 'x'.repeat(300), b.typedAt + 2), beat: 'gen' }); }));
test('item-spacing: a label arriving while the caption types fails', () => tlControl('item-spacing', i => { const b = i.beats.find(x => x.id === 'lift'); b.items.find(x => x.phase !== 'reveal').at = b.typedAt + .1; }));
test('text-gap: two texts within 0.6 s fail', () => tlControl('text-gap', i => { const e = i.events.find(x => x.id === 'cap:gen'); i.events.push(event(i, 'x', e.at + .3)); }));
test('big-moves: a big scale change done quickly fails', () => tlControl('big-moves', i => { i.beats.find(x => x.id === 'gen').M = 1; }));
test('no-url: a web address on screen fails', () => tlControl('no-url', i => { i.events.push(event(i, 'see nasa.gov')); }));
test('beat-order: a beat starting before the previous caption left fails', () => tlControl('beat-order', i => { i.beats[1].a = i.beats[0].capOut - 1; }));
test('glyphs: a character outside the font subsets fails', () => tlControl('glyphs', i => { i.events.push(event(i, 'Ω')); }));
test('kit-warning: the kit warning that a cut is outside its target fails', () => tlControl('kit-warning', i => { i.warnings = ['the long cut is 12 s outside the target 280-320 s']; }));
test('camera-settled: text appearing while the camera moves fails; the captured cut at rest passes (held at its example version)', async () => {
  const info = infoOf('long'), frames = new Map(BEATS.map(id => [FIX.long.frames[id].t, FIX.long.frames[id].reg])), frame = t => frames.get(t) || BLANK, e0 = info.events[0];
  const bad = await staticQA(pageOf({ frame, speed: t => (Math.abs(t - e0.at) < 1e-9 ? 50 : 0) }), info, 'long');
  assert.deepEqual(ids(bad), ['camera-settled', 'parts']);
  assert.match(detail(bad, 'camera-settled'), new RegExp(`^${e0.id} at ${e0.at.toFixed(2)} \\(50\\.0 px/s\\)`));
  const good = (await staticQA(pageOf({ frame }), info, 'long')).holdTo(EXAMPLES_QA_VERSION, 'an example');
  assert.deepEqual(ids(good), []);
  assert.deepEqual(good.held.map(c => c.id), ['parts']);
});
test('long-slower: a long cut no slower than the short fails; the captured pair passes', () => {
  const R = new Report('control'); paceRatioCheck(infoOf('long'), infoOf('long'), R);
  assert.deepEqual(ids(R), ['long-slower']); assert.match(detail(R, 'long-slower'), /x1\.00, needs >= 1\.15/);
  assert.deepEqual(ids(crossQA(infoOf('long'), infoOf('short'))), []);
});

/* ---------- the narrated checks, on a narrated twin of the long cut ---------- */
/** the long cut as if narrated in Hindi: every caption one spoken sentence from its onset (on a frame), 0.3 s long,
 *  each beat held for its voice */
function narrated() {
  const i = infoOf('long'); i.lang = 'hi'; i.voice = { captionsOnly: false, script: 'deva', pad: .6 }; i.target = limitsOf(i, 'long').lim;
  i.beats.filter(b => b.text).forEach(b => {
    const on = Math.ceil(b.textAt * 30 - 1e-6) / 30;
    b.voice = { text: [b.text], on: [on], end: [on + .3], hash: ['plant'] };
    b.readEnd = Math.max(b.readEnd, voiceHoldNeed(b, i) + .02);
  });
  return i;
}
const VOICE = ['voice-every-caption', 'voice-clips-in-beat', 'voice-no-overlap', 'voice-frame-aligned', 'voice-caption-text', 'voice-hold'];
async function voiceControl(id, plant) {
  const bad = narrated(); plant(bad);
  assert.deepEqual(ids(timeline(bad)), [id], `planted: ${detail(timeline(bad), id)}`);
  const good = timeline(narrated());
  assert.deepEqual(ids(good), []);
  assert.deepEqual(VOICE.filter(k => good.checks.some(c => c.id === k)), VOICE);
}
const voiced = i => i.beats.filter(b => b.voice);
test('voice-every-caption: a caption without narration fails', () => voiceControl('voice-every-caption', i => { delete voiced(i)[2].voice; }));
test('voice-clips-in-beat: a clip starting before its caption fails', () => voiceControl('voice-clips-in-beat', i => { voiced(i)[2].voice.on[0] -= .5; }));
test('voice-no-overlap: two sentences whose clips overlap fail', () => voiceControl('voice-no-overlap', i => {
  const b = voiced(i)[2], w = b.text.split(' '), h = Math.floor(w.length / 2), on = b.voice.on[0];
  b.voice = { text: [w.slice(0, h).join(' '), w.slice(h).join(' ')], on: [on, on + .2], end: [on + .5, on + .7], hash: ['a', 'b'] };
}));
test('voice-frame-aligned: an onset half a frame off the grid fails', () => voiceControl('voice-frame-aligned', i => { voiced(i)[2].voice.on[0] += 1 / 60; }));
test('voice-caption-text: a caption that is not its spoken sentences fails', () => voiceControl('voice-caption-text', i => { voiced(i)[2].voice.text = ['something else entirely']; }));
test('voice-hold: a beat ending before its voice and the tail pad fails', () => voiceControl('voice-hold', i => { const b = voiced(i)[2]; b.voice.end[0] = b.readEnd; }));
test('voice: a captions-only language prints the line and no voice checks', () => {
  const i = narrated(); i.voice.captionsOnly = true;
  const R = timeline(i);
  assert.deepEqual(ids(R), []); assert.match(detail(R, 'voice'), /captions only in hi: no narration/);
  assert.deepEqual(VOICE.filter(k => R.checks.some(c => c.id === k)), []);
});
test('no-dotted-circle: a vowel sign with no base shapes to a dotted circle and fails; a Hindi word passes', async () => {
  const { indicFonts } = await import('./fonts.mjs'), F = await indicFonts();
  const bad = narrated(); bad.events.push(event(bad, 'क ि'));
  const R = timeline(bad, 'long', F);
  assert.deepEqual(ids(R), ['no-dotted-circle'], detail(R, 'no-dotted-circle'));
  const good = narrated(); good.events.push(event(good, 'पवन चक्की'));
  assert.deepEqual(ids(timeline(good, 'long', F)), []);
});

/* ---------- the frame checks, on the captured registries ---------- */
/** one frame control: plant(reg, info) mutates a copy of the captured frame; it fails exactly [id], the clean twin
 *  nothing. `lift` carries its count lifted to the floor (the header) */
async function frameControl(id, plant, cut = 'long', beat = 'lift', at = null) {
  const info = infoOf(cut), lift = beat === 'lift' ? { parts: PARTS_MIN } : {}, bad = frameOf(cut, beat, lift), good = frameOf(cut, beat, lift), t = at ?? bad.t;
  plant(bad.reg, info);
  const R = await layout(info, bad.reg, t);
  assert.deepEqual(ids(R), [id], `planted: ${detail(R, id)}`);
  assert.deepEqual(ids(await layout(info, good.reg, t)), []);
  return R;
}
test('safe-area: a text outside the text-safe area fails', () => frameControl('safe-area', r => { text(r, 'lift').x = 10; }));
test('overlap: two texts overlapping fail', () => frameControl('overlap', r => { const l = text(r, 'lift'); r.texts.push({ ...l, id: 'plant', x: l.x + 5 }); }));
test('caption-on-moving: the caption over a moving region fails', () => frameControl('caption-on-moving', r => { const c = caption(r); r.moving.push({ kind: 'rotor', x: c.x, y: c.y, w: c.w, h: c.h }); }, 'long', 'gen'));
test('contrast: a text under 4.5:1 fails', () => frameControl('contrast', r => { Object.assign(text(r, 'lift'), { fg: '#777777', bg: '#ffffff' }); }));
test('mark-contrast: a phenomenon mark under 3:1 fails', () => frameControl('mark-contrast', r => { r.marks.push({ id: 'plant', kind: 'plant', fg: '#999999', bg: '#ffffff', op: 1 }); }, 'long', 'gen'));
test('min-size: a text under the aspect\'s floor fails', () => frameControl('min-size', (r, i) => { text(r, 'lift').size = i.minText - 1; }));
test('leader-crosses-text: a leader through another text fails', () => frameControl('leader-crosses-text', r => { const l = text(r, 'lift'); r.leaders.push({ id: 'plant', x0: l.x - 60, y0: l.y + l.h / 2, x1: l.x + l.w + 60, y1: l.y + l.h / 2 }); }));
test('port-clear: a chip within 16 px of the caption leader\'s end dot fails', () => frameControl('port-clear', r => {
  const l = leader(r, 'cap:lift'), c = caption(r), d = Math.hypot(l.x1 - l.x0, l.y1 - l.y0), nx = -(l.y1 - l.y0) / d, ny = (l.x1 - l.x0) / d;
  r.texts.push({ id: 'plant', kind: 'chip', text: '7', x: l.x0 + nx * 22 - 10, y: l.y0 + ny * 22 - 10, w: 20, h: 20, size: c.size, fg: c.fg, bg: c.bg, op: 1 });
}));
test('leader-reaches-text: a caption leader ending short of its plate fails', () => frameControl('leader-reaches-text', r => { const l = leader(r, 'cap:lift'); l.y0 -= 35; l.y1 -= 35; }));
test('leader-length: a stub under 30 px fails', () => frameControl('leader-length', r => { const l = leader(r, 'cap:lift'); l.y0 = l.y1 - 15; }));
test('subject-in-ui: a 9:16 anchor under the platform UI fails', () => frameControl('subject-in-ui', (r, i) => { leader(r, 'cap:lift').x0 = i.safe.x1 + 50; }, 'short'));
test('label-on-mark: a text over a keep-clear box fails', () => frameControl('label-on-mark', r => { const l = text(r, 'lift'); r.keep.push({ kind: 'arrow head', x: l.x, y: l.y, w: l.w, h: l.h }); }));
test('item-during-action: a label arriving while the beat\'s action runs fails', async () => {
  const at = FIX.long.info.beats.find(b => b.id === 'lift').items.find(x => x.id === 'wind').at + .5;
  const R = await frameControl('item-during-action', r => { r.moving.push({ kind: 'blade', x: 100, y: 100, w: 50, h: 50, action: true }); }, 'long', 'lift', at);
  assert.match(detail(R, 'item-during-action'), /wind \(lift\) appeared at .* with blade moving/);
});
test('parts: fewer solids than the floor under a caption fails; the gen frame\'s real count passes', async () => {
  const info = infoOf('long'), { t, reg } = frameOf('long', 'gen');
  assert.ok(reg.parts >= PARTS_MIN);
  const R = await layout(info, { ...reg, parts: PARTS_MIN - 1 }, t);
  assert.deepEqual(ids(R), ['parts']); assert.match(detail(R, 'parts'), new RegExp(`^only ${PARTS_MIN - 1} solids on screen under cap:gen at .* \\(floor ${PARTS_MIN}\\)`));
  const good = await layout(info, reg, t);
  assert.deepEqual(ids(good), []); assert.match(detail(good, 'parts'), new RegExp(`^at least ${reg.parts} solids`));
});
test('lit: the information line counts the lit solids and never fails', async () => {
  const info = infoOf('long'), { t, reg } = frameOf('long', 'lift', { parts: PARTS_MIN });
  const R = await layout(info, { ...reg, lit: 4 }, t), c = R.checks.find(x => x.id === 'lit');
  assert.ok(c.ok); assert.match(c.detail, new RegExp(`^4 lit solid\\(s\\) on the 1 caption frames \\(4 of the ${PARTS_MIN} under cap:lift\\); information, never failed`));
  assert.match(detail(await layout(info, { ...reg, lit: 0 }, t), 'lit'), /^0 lit solid/);
});

/* ---------- the geometry checks ---------- */
const GEOM = ['line-ends', 'depth-order', 'screen-folds', 'crowding', 'self-overlap'];
test('line-ends: a reported float inside the frame fails with the fix text; one outside the frame and a clean report pass', async () => {
  const info = infoOf('long'), { t, reg } = frameOf('long', 'gen'), problem = at => ({ what: 'line', end: 'end', gap: 5, at, d: 'M0 0L10 0', mark: false });
  const R = await layout(info, reg, t, { geom: true, lines: { lines: 1, ends: 2, problems: [problem([100, 100])] } });
  assert.deepEqual(ids(R), ['line-ends']); assert.match(detail(R, 'line-ends'), /^1 line end\(s\) in the air on 1 frames: .* line end 5\.0 px from anything at 100,100 d M0 0L10 0; fix: root the end/);
  assert.deepEqual(ids(await layout(info, reg, t, { geom: true, lines: { lines: 1, ends: 2, problems: [problem([-10, 100])] } })), []);
  const good = await layout(info, reg, t, { geom: true, lines: { lines: 12, ends: 24, problems: [] } });
  assert.deepEqual(ids(good), []); assert.match(detail(good, 'line-ends'), /^every texture line ends on something \(12 lines, 24 ends checked over 1 frames\)/);
});
test('line-ends: the vendored check in a headless Chromium on a planted SVG (a float 5 px from a stroke fails, a rooted line passes)', { skip: fs.existsSync(CHROME) ? false : `no Chromium at ${CHROME}` }, async () => {
  const { chromium } = await import('./lib.mjs'), b = await chromium();
  try {
    const page = await b.newPage({ viewport: { width: 400, height: 300 } }), info = { width: 400, height: 300 };
    const run = async inner => {
      await page.setContent(`<!doctype html><html><body style="margin:0"><div id="stage" style="position:relative;width:400px;height:300px"><svg width="400" height="300" viewBox="0 0 400 300">${inner}</svg></div></body></html>`);
      const G = geomAcc(), R = new Report('control'); await geomFrame(page, { solids: [], routes: [], cam: 0 }, info, G, 1); geomReport(G, R); return R;
    };
    const rooter = x => `<path d="M${x} 0L${x} 300" fill="none" stroke="#000" stroke-width="2"/>`, line = '<path class="iso-line" d="M20 20L120 20" fill="none" stroke="#000" stroke-width="2"/>';
    const bad = await run(rooter(20) + rooter(125) + line), good = await run(rooter(20) + rooter(121.5) + line);
    assert.deepEqual(ids(bad), ['line-ends']); assert.match(detail(bad, 'line-ends'), /line end \(a mark\) 5\.0 px from anything at 120,20|line end 5\.0 px from anything at 120,20/);
    assert.deepEqual(ids(good), []); assert.match(detail(good, 'line-ends'), /\(1 lines, 2 ends checked over 1 frames\)/);
    assert.equal(LINE_OPTS.tolerance, 2);
  } finally { await b.close(); }
});
test('depth-order: a rider painted before its carrier fails; the captured gen frame\'s solids are in painter\'s order', async () => {
  const info = infoOf('long'), { t, reg } = frameOf('long', 'gen'), n = reg.solids.length;
  const RAIL = [[300, 0, 0], [303, .3, .3]], RIDER = [[301, 0, .3], [301.4, .3, .6]];
  reg.solids.push({ i: n, name: 'rider', role: 'structure', box: RIDER, hull: emptySquare(reg, info), key: 1 }, { i: n + 1, name: 'rail', role: 'structure', box: RAIL, hull: emptySquare(reg, info, 20), key: 2.3 });
  const R = await layout(info, reg, t, { geom: true });
  assert.deepEqual(ids(R), ['depth-order']);
  assert.match(detail(R, 'depth-order'), new RegExp(`^1 wrong overlap\\(s\\) on 1 frames \\(\\d+ pairs checked, \\d+ undecided, 0 solids without a box\\): .* rider \\(#${n}\\) is nearer than rail \\(#${n + 1}\\) along w .*; fix: split the longer part at its supports \\(K\\.boxRun\\)`));
  const good = await layout(info, frameOf('long', 'gen').reg, t, { geom: true });
  assert.deepEqual(ids(good), []); assert.match(detail(good, 'depth-order'), /^\d+ overlapping pairs in painter's order over 1 frames \(\d+ undecided, 0 solids without a box, \d+ solids at most\)/);
});
test('support: a part resting on nothing is listed by name and never fails; the captured lift frame rests on the stage', async () => {
  const info = infoOf('long'), { t, reg } = frameOf('long', 'lift', { parts: PARTS_MIN });
  reg.solids.push({ i: reg.solids.length, name: 'plant', role: 'structure', box: [[10, 10, 5], [11, 11, 6]], hull: emptySquare(reg, info) });
  const R = await layout(info, reg, t, { geom: true }), c = R.checks.find(x => x.id === 'support');
  assert.deepEqual(ids(R), []); assert.ok(c.ok); assert.match(c.detail, /^1 part\(s\) resting on nothing: plant at 1:28\.8/);
  assert.match(detail(await layout(info, frameOf('long', 'lift', { parts: PARTS_MIN }).reg, t, { geom: true }), 'support'), /^every part rests on the stage or on another part/);
});
// the route plants of tools/routes.test.mjs: routes in the tube builder's centimetres at the Projection the adapter
// builds for a 150 px/m camera on the origin, bent the README recipe's way (fillet at 3.2 r)
const P = projectionAt(150, 960, 540), route = (name, points, r = 3) => ({ name, points, r, P }), bent = (points, r, R = 3.2 * r) => fillet(points, R, 7, { P, tube: r });
const STRAIGHT = route('straight', [[0, 0, 0], [100, 0, 0]]);
/** two parallel pipes whose outlines sit px apart on screen (routes.test.mjs pair()) */
function pair(px, r = 2) { const { k, cosE } = cameraOf(P), dw = (2 * r * k + px) / (k * cosE * Math.cos(Math.PI / 6)); return [route('pipe-a', [[0, 0, 0], [100, 0, 0]], r), route('pipe-b', [[0, 0, -dw], [100, 0, -dw]], r)]; }
const withRoutes = (routes, allow = []) => { const info = infoOf('long'), { t, reg } = frameOf('long', 'gen'); return layout(info, { ...reg, routes }, t, { geom: true, allow }); };
// a thin pipe whose middle leg runs along the eye: it reverses on screen at both ends (180° for 11° and 7° in 3-D)
// without pinching or folding its outline back, so the fold line fails alone (a hairpin trips self-overlap too)
test('screen-folds: a route folding on screen fails; a straight route passes', async () => {
  const R = await withRoutes([route('folded', fillet([[0, 0, 0], [300, 0, 0], [300, 300, 300], [600, 300, 300]], 40, 7, { P, tube: 1 }), 1)]);
  assert.deepEqual(ids(R), ['screen-folds']); assert.match(detail(R, 'screen-folds'), /^2 fold\(s\) or pinch\(es\): .* folded turns 180° on screen for 11° in 3D at .*; fix: /);
  const good = await withRoutes([STRAIGHT]);
  assert.deepEqual(ids(good), []); assert.match(detail(good, 'screen-folds'), /^no route folds on screen or pinches at a bend \(1 pipe routes at most over 1 frames\)/);
});
test('crowding: two pipes 1 px apart fail; the pair allowed with a reason passes and is listed; 6 px apart passes', async () => {
  const R = await withRoutes(pair(1));
  assert.deepEqual(ids(R), ['crowding']); assert.match(detail(R, 'crowding'), /^1 pair\(s\) of routes within 2 px: .* pipe-a start × pipe-b: outlines 1\.\d\d apart px, .*; fix: /);
  const allowed = await withRoutes(pair(1), [['pipe-a', 'pipe-b', 'they share a clamp block']]);
  assert.deepEqual(ids(allowed), []); assert.match(detail(allowed, 'crowding'), /; allowed: pipe-a x pipe-b \(they share a clamp block\)$/);
  assert.deepEqual(ids(await withRoutes(pair(6))), []);
});
// a 45° bend of a 4 cm tube on a 1 cm fillet: its outline folds back without a pinch (a pinch wants over 90°), so the
// self-overlap line fails alone (routes.test.mjs's hairpin pinches as well)
test('self-overlap: a bend tighter than its half-width fails; a wide U-turn passes', async () => {
  const R = await withRoutes([route('bend', fillet([[0, 0, 0], [40, 0, 0], [80, 40, 0]], 1, 7), 4)]);
  assert.deepEqual(ids(R), ['self-overlap']); assert.match(detail(R, 'self-overlap'), /^1 route\(s\) folding back on themselves: .* bend: its outline folds back on screen, the line turns on a \d+\.\d\d px radius, under its \d+\.\d\d px half-width at .*; fix: widen the bend/);
  assert.deepEqual(ids(await withRoutes([route('u-turn', bent([[0, 0, 0], [80, 0, 0], [80, 80, 0], [0, 80, 0]], 4, 30), 4)])), []);
});
test('the geometry lines are printed only with geometry frames, and a transit frame (cam 9999) is skipped', async () => {
  const info = infoOf('long'), { t, reg } = frameOf('long', 'gen'), plain = await layout(info, reg, t);
  assert.deepEqual(GEOM.filter(k => plain.checks.some(c => c.id === k)), []);
  const R = await layout(info, { ...reg, cam: 9999 }, t, { geom: true, lines: { lines: 1, ends: 2, problems: [{ what: 'line', end: 'end', gap: 5, at: [100, 100], d: 'M0 0' }] } });
  assert.deepEqual(ids(R), []); assert.match(detail(R, 'line-ends'), /over 0 frames/);
});

/* ---------- the frames checks, on a frames.json built from the captured gen frame ---------- */
/** a run folder's frames.json: 5 s at 30 fps, the gen frame's texts arriving one by one 2/3 s apart and staying to the
 *  end (so no run is short), the camera still; o.frames(rows) edits the rows (a planted fault) */
function framesDir(o = {}) {
  const { reg } = frameOf('long', 'gen'), fps = 30, to = 150, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-frames-'));
  const row = (i, cam, texts) => [i, cam, texts.map(x => [x.id, x.kind, x.x, x.y, x.w, x.h, +x.size.toFixed(1), x.fg, x.bg, x.op]), reg.moving.map(m => [m.kind, m.x, m.y, m.w, m.h, 0]), reg.marks.map(m => [m.id, m.fg, m.bg, m.op]), reg.leaders.map(l => [l.id, l.x0, l.y0, l.x1, l.y1, 0]), []];
  const rows = Array.from({ length: to }, (_, i) => row(i, 0, reg.texts.filter((x, k) => i >= k * 20)));
  if (o.rows) o.rows(rows, reg, row);
  fs.writeFileSync(path.join(dir, 'frames.json'), JSON.stringify({ fps, from: 0, to, frames: rows }));
  return dir;
}
async function framesControl(id, rows) {
  const info = infoOf('long'), bad = framesDir({ rows }), good = framesDir();
  try {
    const R = framesQA(bad, info, 'long');
    assert.deepEqual(ids(R), [id], `planted: ${detail(R, id)}`);
    assert.deepEqual(ids(framesQA(good, info, 'long')), []);
    return R;
  } finally { fs.rmSync(bad, { recursive: true, force: true }); fs.rmSync(good, { recursive: true, force: true }); }
}
/** a small note at (x, 300) in the empty top-left of the gen frame, appearing on frame `from` (with the camera at
 *  `cam` on that frame) and staying to frame `to` */
const plantText = (rows, reg, row, id, from, to, cam = 0, x = 100) => { const n = { id, kind: 'note', text: 'PLANT', x, y: 300, w: 100, h: 24, size: 24, fg: '#1d2129', bg: '#ffffff', op: 1 }; for (let i = from; i < to; i++) rows[i] = row(i, i === from ? cam : 0, [...rows[i][2].map(a => ({ id: a[0], kind: a[1], x: a[2], y: a[3], w: a[4], h: a[5], size: a[6], fg: a[7], bg: a[8], op: a[9] })), n]); };
test('frames-complete: a frame missing from frames.json fails', async () => { const R = await framesControl('frames-complete', rows => { rows[5] = null; }); assert.match(detail(R, 'frames-complete'), /150 frames, 1 missing/); });
// the schem tag (a scheduled item, no leader of its own) up for six frames instead of its reading time
test('reading-time-measured: a label measured on screen for 0.2 s fails', async () => {
  const R = await framesControl('reading-time-measured', (rows, reg, row) => { for (let i = 0; i < 150; i++) rows[i] = row(i, 0, reg.texts.filter((x, k) => i >= k * 20 && x.id !== 'schem')); plantText(rows, reg, row, 'schem', 100, 106); });
  assert.match(detail(R, 'reading-time-measured'), /^schem up 0\.20 s at 0:03\.3 < 4\.40 s/);
});
test('text-gap-measured: two texts appearing 0.17 s apart fail', async () => {
  const R = await framesControl('text-gap-measured', (rows, reg, row) => { plantText(rows, reg, row, 'p1', 100, 150); plantText(rows, reg, row, 'p2', 105, 150, 0, 300); });
  assert.match(detail(R, 'text-gap-measured'), /^p1 \/ p2 at 0:03\.5/);
});
test('camera-settled-measured: a text appearing while the camera moves fails', async () => {
  const R = await framesControl('camera-settled-measured', (rows, reg, row) => { plantText(rows, reg, row, 'plant', 100, 150, 100); });
  assert.match(detail(R, 'camera-settled-measured'), /^plant at 0:03\.3 \(100\.0 px\/s\)/);
});

/* ---------- pops, on synthetic signalstats rows ---------- */
test('pops: a luma jump with an average step outside the scheduled windows is listed, one inside a window or without the step is not', () => {
  const info = infoOf('long'), W = popWindows(info), busy = info.beats[0].capIn + .01;
  // two seconds of frames clear of every window, the jump on frame 40 of them; or the same rows with the jump moved
  // into the first caption's typing window
  let t0 = 0; while (!W.every(([a, b]) => b < t0 || a > t0 + 2)) t0 += .5;
  const st = (step, at = t0 + 40 / 30) => Array.from({ length: 60 }, (_, i) => ({ i, t: at + (i - 40) / 30, YDIF: i === 40 ? 6 : .05, YAVG: 80 + (i >= 40 ? step : 0) }));
  assert.ok(t0 < info.duration && W.some(([a, b]) => busy >= a && busy <= b));
  const pops = popsOf(st(1), W);
  assert.equal(pops.length, 1); assert.ok(pops[0].jump > POP_DIF && Math.abs(pops[0].step) > POP_AVG && Math.abs(pops[0].t - (t0 + 40 / 30)) < 1e-9);
  assert.deepEqual(popsOf(st(0), W), []);
  assert.deepEqual(popsOf(st(1, busy), W), []);
});
