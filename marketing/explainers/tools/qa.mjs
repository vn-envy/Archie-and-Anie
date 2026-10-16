// node tools/qa.mjs <run dir>                 full QA of a made run (both cuts): timelines, every rendered frame, the MP4s
// node tools/qa.mjs --static <slug> [--palette p] [--cut long|short|x]   static QA: no frames needed (selftest, writing)
// Exits 1 if any check fails. Writes qa.json and qa.txt into the run dir (full mode).
//
// Fails on: text outside the platform safe area; text overlapping text; a caption over a declared moving part; caption
// or label text below WCAG AA (4.5:1) against what it sits on; a phenomenon mark (a beam, a footprint ring, current)
// below 3:1 against what it is drawn on (WCAG 1.4.11); text below the aspect's minimum size; a black or empty frame;
// wrong dimensions, codec, audio or no faststart; a cut outside its window (long 4:40-5:20, short 2:00-2:50, X trim
// <= 2:20; or the window the founder set for one topic in its topic.json `windows`, read from there); YouTube chapters that are not 0:00-first, >= 3, >= 10 s each; the pace (the cut's profile, kit/src/
// pacing.ts): any text shorter on screen than typing + its reading time (minHold + perWord x words, <= maxCps,
// counted from fully shown); a beat whose reading load (all its characters / time from its first text to the end
// of its reading) is over maxCps; a label arriving while the caption types or within itemGap of another; two texts
// appearing within 0.6 s; text appearing while the camera moves; a big change of scale done quickly; the long cut not
// clearly slower than the short (seconds per character >= 1.15x); a beat starting before the previous caption's hold
// ended; frozen stretches over 6 s outside the deliberate holds; loudness off -14 LUFS by more than 1 LU or true peak
// above -1 dBTP; a music bed that drones (20-120 Hz over 35 % of the energy) or never moves (RMS p5-p95 under 6 dB);
// a URL or handle in any text; glyphs the fonts lack; a leader line (a caption's or a label's) across another text; a
// caption leader's end dot within 16 px of a chip or tag (port-clear: it reads as the leader running into it); any
// text over a keep-clear box (a force arrow's head, K.keepClear); a label, plate or note arriving while a beat's action
// runs or within 1 s before it starts (K.action: the subject itself moving), so the viewer never gets two new things.
import fs from 'node:fs';
import path from 'node:path';
import { args, chromium, openPage, readJSON, writeJSON, ffmpeg, probe, isFaststart, log, CUTS, X_LIMIT, KIT, WINDOWS, URL_RE, windowsFor } from './lib.mjs';
import { buildScene } from './build.mjs';
import { loudness, audioStats, BED_LIMITS } from './mix.mjs';

export const LIMITS = WINDOWS;
/** the window a topic's cut is held to: the house window (LIMITS), or the one its topic.json records as the founder's
 *  decision for that topic (lib.mjs windowsFor); never loosened here */
export function limitsOf(info, cut) { const W = windowsFor(info.slug); return { lim: W[cut] || LIMITS[cut], note: W.notes[cut] || '' }; }
const PAL = JSON.parse(fs.readFileSync(path.join(KIT, 'palettes.json'), 'utf8'));
const words = s => s.trim().split(/\s+/).filter(Boolean).length, chars = s => [...s.replace(/\s+/g, ' ').trim()].length;
/** the founder's floor (2.5 s + 0.3 s per word, <= 12 chars/s), used where no profile is known */
export const FLOOR = { minHold: 2.5, perWord: .3, maxCps: 12, typeSecs: 1.4, typeMin: 60 };
/** reading seconds once a text is fully shown, for a pace profile (info.pace) */
export const readTime = (s, P = FLOOR) => (!s || !s.trim() ? 0 : Math.max(P.minHold + P.perWord * words(s), chars(s) / P.maxCps));
export const typeDur = (s, P = FLOOR) => chars(s) / Math.max(P.typeMin, chars(s) / P.typeSecs);
/** how long an event must stay on screen from its appearance, recomputed here from the profile (not trusted from the kit) */
export function needOf(e, info) {
  const P = info.pace || FLOOR, r = readTime(e.text, P);
  if (e.kind === 'caption') return typeDur(e.text, P) + r;
  if (e.kind === 'payload') { const b = info.beats.find(x => x.id === e.beat); return (b?.hand?.travel ?? 0) * .4 + r; }
  return r;
}
/** seconds of reading hold per caption character over the story beats (recaps left out): the long cut's must be >= 1.15x */
export function secsPerChar(info) {
  const recap = new Set(info.chapters.filter(c => /recap/i.test(c.title)).map(c => c.title));
  const bs = info.beats.filter(b => b.text && !recap.has(b.chapter));
  const n = bs.reduce((k, b) => k + b.chars, 0);
  return n ? bs.reduce((k, b) => k + (b.readEnd - b.textAt), 0) / n : 0;
}
/** the founder asked for the horizontal cut to be SLOWER, not just longer: compare the two cuts of one topic */
export function paceRatioCheck(long, short, R) {
  const a = secsPerChar(long), b = secsPerChar(short), k = b ? a / b : 0;
  const mv = i => { const m = i.beats.filter(x => x.M > 0).map(x => x.M).sort((p, q) => p - q); return m.length ? m[Math.floor(m.length / 2)] : 0; };
  R.check('long-slower', k >= 1.15 && long.pace?.maxCps < short.pace?.maxCps, `long ${a.toFixed(3)} s/char vs short ${b.toFixed(3)} (x${k.toFixed(2)}, needs >= 1.15); reading ${long.pace?.maxCps} vs ${short.pace?.maxCps} chars/s; median camera move ${mv(long).toFixed(1)} vs ${mv(short).toFixed(1)} s`);
  return k;
}
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const lum = h => { const [r, g, b] = hex(h).map(c => c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4)); return .2126 * r + .7152 * g + .0722 * b; };
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
/** the glyphs the committed font subsets carry (latin: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA,
 *  U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215); mono text also draws → and ≈ as paths */
const okGlyph = (c, mono) => { const u = c.codePointAt(0); return u <= 0xff || u === 0x131 || (u >= 0x152 && u <= 0x153) || u === 0x2bb || u === 0x2bc || u === 0x2c6 || u === 0x2da || u === 0x2dc || (u >= 0x2000 && u <= 0x206f) || u === 0x20ac || u === 0x2122 || u === 0x2191 || u === 0x2193 || u === 0x2212 || u === 0x2215 || (mono && (u === 0x2192 || u === 0x2248)); };

class Report {
  constructor(name) { this.name = name; this.checks = []; }
  check(id, ok, detail = '', n = 0) { this.checks.push({ id, ok: !!ok, detail, n }); return ok; }
  get failures() { return this.checks.filter(c => !c.ok); }
  text() { return [`${this.name}: ${this.failures.length ? this.failures.length + ' FAILED' : 'all passed'} (${this.checks.length} checks)`, ...this.checks.map(c => `  ${c.ok ? 'ok  ' : 'FAIL'} ${c.id}${c.detail ? ': ' + c.detail : ''}`)].join('\n'); }
}
const fmt = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

/** checks on the timeline alone (no rendering): length, chapters, reading time, gaps, beat order, glyphs */
export function timelineChecks(info, R, cut) {
  const { lim, note } = limitsOf(info, cut), P = info.pace || FLOOR;
  R.check('duration', info.duration >= lim[0] && info.duration <= lim[1], `${fmt(info.duration)} (window ${fmt(lim[0])}-${fmt(lim[1])}${note ? '; ' + note + ', topic.json' : ''})`);
  R.check('window', !info.target || (info.target[0] === lim[0] && info.target[1] === lim[1]), `kit window ${info.target ? info.target.join('-') : '-'} s = QA window ${lim.join('-')} s`);
  R.check('pace-profile', P.name === (cut === 'long' ? 'long' : 'short') && P.maxCps <= 12 && P.minHold >= 2.5 && P.perWord >= .3, `${P.name}: ${P.maxCps} chars/s, ${P.minHold} s + ${P.perWord} s/word, settle ${P.settle} s, breath ${P.breath} / ${P.breathAfter} s`);
  if (cut === 'long') {
    const ch = info.chapters, bad = ch.filter((c, i) => (ch[i + 1] ? ch[i + 1].at : info.duration) - (i === 0 ? 0 : c.at) < 10);
    R.check('chapters', ch.length >= 3 && !bad.length, `${ch.length} chapters${bad.length ? '; under 10 s: ' + bad.map(c => c.title).join(', ') : ''}`);
  }
  const ev = info.events.slice().sort((a, b) => a.at - b.at);
  const short = ev.filter(e => e.until - e.at < needOf(e, info) - .05);
  R.check('reading-time', !short.length, short.length ? short.slice(0, 4).map(e => `${e.id} up ${(e.until - e.at).toFixed(2)} s < ${needOf(e, info).toFixed(2)} s`).join('; ') : `${ev.length} texts, each up for its typing + reading time`);
  const caps = info.beats.filter(b => b.text);
  const capShort = caps.filter(b => b.readEnd - b.typedAt < readTime(b.text, P) - .01 || b.typedAt - b.textAt < typeDur(b.text, P) - .01);
  R.check('caption-hold', !capShort.length, capShort.length ? capShort.map(b => `${b.id} ${(b.readEnd - b.typedAt).toFixed(1)} s after typing < ${readTime(b.text, P).toFixed(1)}`).join('; ') : `${caps.length} captions held >= ${P.minHold} s + ${P.perWord} s/word and <= ${P.maxCps} chars/s, counted from fully typed`);
  // the reading load of a beat: everything it puts up to read, from its first text to the end of its reading hold
  // (with and without the header's chapter label: the heavier of the two counts)
  const loads = caps.map(b => {
    const all = ev.filter(e => e.beat === b.id && ['caption', 'item', 'chapter', 'payload'].includes(e.kind) && e.at <= b.readEnd + 1e-6);
    return [all, all.filter(e => e.kind !== 'chapter')].map(mine => {
      const a0 = Math.min(...mine.map(e => e.at)), n = mine.reduce((k, e) => k + [...e.text].length, 0);
      return { id: b.id, cps: n / Math.max(.1, b.readEnd - a0), n, s: b.readEnd - a0, items: mine.length };
    }).sort((x, y) => y.cps - x.cps)[0];
  });
  const heavy = loads.filter(l => l.cps > P.maxCps + .05), worst = loads.slice().sort((x, y) => y.cps - x.cps)[0];
  R.check('beat-reading-load', !heavy.length, heavy.length ? heavy.slice(0, 4).map(l => `${l.id} ${l.n} chars in ${l.s.toFixed(1)} s = ${l.cps.toFixed(1)} chars/s`).join('; ') : `every beat <= ${P.maxCps} chars/s of everything on screen (heaviest ${worst ? `${worst.id} ${worst.cps.toFixed(1)}` : '-'})`);
  // labels never arrive while the caption types, and come one at a time
  const early = [];
  caps.forEach(b => {
    const its = b.items.filter(i => !i.carried).sort((x, y) => x.at - y.at);
    its.forEach((i, k) => {
      if (i.phase !== 'reveal' && i.at < b.typedAt + P.itemDelay - .01) early.push(`${b.id}/${i.id} ${(i.at - b.typedAt).toFixed(2)} s after typing`);
      if (k && i.at - its[k - 1].at < P.itemGap - .01) early.push(`${b.id}/${i.id} ${(i.at - its[k - 1].at).toFixed(2)} s after ${its[k - 1].id}`);
    });
  });
  R.check('item-spacing', !early.length, early.slice(0, 4).join('; ') || `labels wait ${P.itemDelay} s after the caption is typed and come >= ${P.itemGap} s apart`);
  const close = []; for (let i = 1; i < ev.length; i++) if (ev[i].at - ev[i - 1].at < P.textGap - 1e-6) close.push(`${ev[i - 1].id} ${ev[i - 1].at.toFixed(2)} / ${ev[i].id} ${ev[i].at.toFixed(2)}`);
  R.check('text-gap', !close.length, close.length ? close.slice(0, 4).join('; ') : `${ev.length} appearances, all >= ${P.textGap} s apart`);
  const quick = info.beats.filter(b => b.M > 0 && (b.enter !== 'glide' || b.kRatio > P.bigScale) && b.M < P.bigMove - 1e-6);
  R.check('big-moves', !quick.length, quick.map(b => `${b.id} x${b.kRatio} in ${b.M} s`).join('; ') || `every dive and every scale change over x${P.bigScale} takes >= ${P.bigMove} s`);
  const urls = ev.filter(e => URL_RE.test(e.text));
  R.check('no-url', !urls.length, urls.map(e => `${e.id}: "${e.text}"`).slice(0, 3).join('; ') || 'no text on screen looks like a web address or a handle');
  const order = []; for (let i = 1; i < info.beats.length; i++) { const p = info.beats[i - 1], b = info.beats[i]; if (b.a < p.capOut - 1e-6 || b.a < p.b - 1e-6) order.push(`${b.id} starts ${b.a.toFixed(2)} before ${p.id} ends ${Math.max(p.capOut, p.b).toFixed(2)}`); }
  R.check('beat-order', !order.length, order.join('; ') || 'each beat starts after the previous caption hold and hand-off');
  const glyphs = new Set();
  ev.forEach(e => [...e.text].forEach(c => { if (!okGlyph(c, e.kind !== 'caption' && e.kind !== 'title' && e.kind !== 'card')) glyphs.add(`${c} (U+${c.codePointAt(0).toString(16)}) in ${e.id}`); }));
  R.check('glyphs', !glyphs.size, [...glyphs].slice(0, 5).join('; ') || 'every character is in the committed fonts');
  (info.warnings || []).forEach(w => R.check('kit-warning', !/outside the target/.test(w), w));
}

const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/** a colour seen at opacity op over bg */
export const over = (fg, bg, op) => '#' + hx(fg).map((v, i) => Math.round(hx(bg)[i] + (v - hx(bg)[i]) * Math.min(1, op)).toString(16).padStart(2, '0')).join('');
/** does the segment (x0,y0)-(x1,y1) pass through the inside of box b (shrunk by `inset` px)? (Liang-Barsky clip) */
export function segHitsBox(x0, y0, x1, y1, b, inset = 3) {
  const bx0 = b.x + inset, by0 = b.y + inset, bx1 = b.x + b.w - inset, by1 = b.y + b.h - inset;
  if (bx1 <= bx0 || by1 <= by0) return false;
  let t0 = 0, t1 = 1; const dx = x1 - x0, dy = y1 - y0;
  for (const [p, q] of [[-dx, x0 - bx0], [dx, bx1 - x0], [-dy, y0 - by0], [dy, by1 - y0]]) {
    if (p === 0) { if (q < 0) return false; continue; }
    const r = q / p; if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return t1 - t0 > 1e-6;
}
/** a leader shorter than this (px) is a stub: its plate sits on the subject it names */
export const MIN_LEADER = 30;
/** distance from a point to a box (0 inside) */
const boxGap = (x, y, b) => Math.hypot(Math.max(b.x - x, 0, x - (b.x + b.w)), Math.max(b.y - y, 0, y - (b.y + b.h)));
/** the scheduled event a registered text belongs to at time t (ids such as 'chip' recur beat after beat) */
function eventOf(info, id, t) {
  const ix = info._evIx || (info._evIx = info.events.reduce((m, e) => ((m[e.id] = m[e.id] || []).push(e), m), {}));
  let best = null; for (const e of ix[id] || []) if (e.at <= t + .05 && t <= e.until + .5 && (!best || e.at > best.at)) best = e;
  return best;
}
/** the phase of an item (reveal-phase items come with the phenomenon, before the caption) */
function phaseOf(info, e) { const b = info.beats.find(x => x.id === e.beat); return b?.items?.find(i => i.id === e.id)?.phase || 'caption'; }
/** text kinds that a beat's action must not share the screen with as they arrive: labels, plates, notes, and claim
 *  chips and tags too (a REPORTED chip popping in mid-hop is a second new thing to read); reveal-phase items, which
 *  come with the phenomenon before the caption, are exempt (phaseOf) */
const ACTION_SHY = new Set(['label', 'qty', 'note', 'tag', 'chip']);
/** px between a caption leader's end dot and any chip or tag (port-clear) */
const PORT_CLEAR = 16;
/** checks on one frame's registry: safe area, overlap, caption vs moving parts, contrast, min size, mark contrast,
 *  leaders across text, text over keep-clear boxes, labels arriving during an action */
function frameChecks(texts, moving, info, acc, t, marks = [], leaders = [], keep = []) {
  const S = info.safe, bg = info.bg, tol = 1.5;
  const bad = (k, m) => { (acc[k] = acc[k] || []).length < 6 && acc[k].push(`${fmt(t)} ${m}`); acc['#' + k] = (acc['#' + k] || 0) + 1; };
  texts.forEach(x => {
    if (x.x < S.x0 - tol || x.y < S.y0 - tol || x.x + x.w > S.x1 + tol || x.y + x.h > S.y1 + tol) bad('safe-area', `${x.id} [${x.x.toFixed(0)},${x.y.toFixed(0)},${(x.x + x.w).toFixed(0)},${(x.y + x.h).toFixed(0)}]`);
    if (x.size < info.minText - .05) bad('min-size', `${x.id} ${x.size.toFixed(1)} px < ${info.minText}`);
    const c = contrast(x.fg, x.bg || bg); if (c < 4.5) bad('contrast', `${x.id} ${c.toFixed(2)}:1 (${x.fg} on ${x.bg || bg})`);
  });
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j], ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (ix > 2 && iy > 2) bad('overlap', `${a.id} x ${b.id}`);
  }
  // non-text contrast: a meaning-carrying mark keeps 3:1 against what it is drawn on, after its opacity
  marks.forEach(m => { if (!/^#[0-9a-f]{6}$/i.test(m.fg) || !/^#[0-9a-f]{6}$/i.test(m.bg)) return; const c = contrast(over(m.fg, m.bg, m.op), m.bg); if (c < 3 - 1e-6) bad('mark-contrast', `${m.id} ${c.toFixed(2)}:1 (${m.fg} at ${m.op} on ${m.bg})`); });
  texts.filter(x => x.kind === 'caption').forEach(c => moving.forEach(m => {
    const ix = Math.min(c.x + c.w, m.x + m.w) - Math.max(c.x, m.x), iy = Math.min(c.y + c.h, m.y + m.h) - Math.max(c.y, m.y);
    if (ix > 0 && iy > 0 && ix * iy > .04 * c.w * c.h) bad('caption-on-moving', `${c.id} over ${m.kind} (${Math.round(100 * ix * iy / (c.w * c.h))} %)`);
  }));
  // a leader line never strikes through another text (its own plate is where it ends). A magnifier bubble's zoom-cone
  // tangents register as 'cone:<chip id>' leaders: held to the same rule against every label, plate and chip, the
  // bubble's own chip on its rim included (a tangent running under it reads as a leader into it), but not against the
  // caption and the hand-off payload, which the kit draws above every layer (the cone passes behind them)
  const ABOVE_ALL = new Set(['caption', 'payload']);
  leaders.forEach(l => {
    const cone = l.id.startsWith('cone:'), owner = cone ? null : l.id;
    texts.forEach(x => { if (x.id !== owner && !(cone && ABOVE_ALL.has(x.kind)) && segHitsBox(l.x0, l.y0, l.x1, l.y1, x)) bad('leader-crosses-text', `${l.id}'s ${cone ? 'zoom cone' : 'leader'} through ${x.id}`); });
  });
  // a caption leader's end dots (on its subject, and its port on the plate) keep PORT_CLEAR px clear of every chip and
  // tag: a dot right above a chip reads as the leader running into it, though no line crosses the chip
  const dotR = 2.6 * (info.capBody || 13) / 13;   // the kit's leader dot (caption.ts: 2.6 x TS)
  leaders.filter(l => l.id.startsWith('cap:')).forEach(l => [[l.x0, l.y0], [l.x1, l.y1]].forEach(([px, py]) => texts.forEach(x => {
    if (x.kind !== 'chip' && x.kind !== 'tag') return;
    const gap = Math.hypot(Math.max(x.x - px, 0, px - x.x - x.w), Math.max(x.y - py, 0, py - x.y - x.h)) - dotR;
    if (gap < PORT_CLEAR) bad('port-clear', `${l.id}'s end dot ${Math.max(0, gap).toFixed(0)} px from ${x.id}`);
  })));
  // a caption or label leader runs from its subject all the way to its own text: it reaches the plate (a hairline
  // aimed where a clamped plate would have been reaches nothing), it is a real line (a plate sitting on its own subject
  // leaves a stub or a dot), and on a phone the part it names is not under the platform's buttons or captions (9:16
  // text-safe area). A leader withdrawing from a subject that has left (part) is held to the first rule only
  leaders.forEach(l => {
    const own = texts.find(x => x.id === l.id); if (!own) return;
    const len = Math.hypot(l.x1 - l.x0, l.y1 - l.y0), gap = boxGap(l.x1, l.y1, own);
    if (gap > 8) bad('leader-reaches-text', `${l.id}'s leader ends ${gap.toFixed(0)} px from its text`);
    if (l.part) return;
    // a leader that starts under its own plate draws nothing the viewer can follow (the anchor hides behind the text)
    if (boxGap(l.x0, l.y0, own) < 2) bad('leader-length', `${l.id}'s leader starts under its own plate, at (${l.x0.toFixed(0)}, ${l.y0.toFixed(0)})`);
    else if (len < MIN_LEADER) bad('leader-length', `${l.id}'s leader is ${len.toFixed(0)} px (< ${MIN_LEADER}): its plate sits on its subject`);
    if (info.aspect === '9x16' && (l.x0 > S.x1 + tol || l.y0 > S.y1 + tol || l.y0 < S.y0 - tol)) bad('subject-in-ui', `${l.id} names a point at (${l.x0.toFixed(0)}, ${l.y0.toFixed(0)}), under the platform UI`);
  });
  // no text sits on a keep-clear box (a force arrow's head: the arrow must read as an arrow)
  keep.forEach(k => texts.forEach(x => {
    const ix = Math.min(x.x + x.w, k.x + k.w) - Math.max(x.x, k.x), iy = Math.min(x.y + x.h, k.y + k.h) - Math.max(x.y, k.y);
    if (ix > 1 && iy > 1) bad('label-on-mark', `${x.id} covers ${k.kind}`);
  }));
  // one new thing at a time: no label, plate or note arrives while the beat's action runs, nor within 1 s before it
  if (moving.some(m => m.action)) texts.filter(x => ACTION_SHY.has(x.kind)).forEach(x => {
    const e = eventOf(info, x.id, t);
    if (e && e.kind === 'item' && t - e.at >= -.05 && t - e.at <= 1.0 && phaseOf(info, e) !== 'reveal') bad('item-during-action', `${x.id} (${e.beat}) appeared at ${fmt(e.at)} with ${moving.filter(m => m.action).map(m => m.kind).join(', ')} moving`);
  });
}
function flush(acc, R, what) {
  for (const k of ['safe-area', 'overlap', 'caption-on-moving', 'contrast', 'mark-contrast', 'min-size', 'leader-crosses-text', 'port-clear', 'leader-reaches-text', 'leader-length', 'subject-in-ui', 'label-on-mark', 'item-during-action']) R.check(k, !acc['#' + k], acc['#' + k] ? `${acc['#' + k]} ${what}: ${acc[k].join('; ')}` : `clean on every ${what.replace(/s$/, '')}`);
}

/** checks across the two cuts of one topic: the long cut is clearly slower than the short */
export function crossQA(long, short) {
  const R = new Report(`${long.slug} long vs short`);
  paceRatioCheck(long, short, R);
  return R;
}
/** static QA of one cut in a page: timeline checks, the camera at every text appearance, layout at sampled moments */
export async function staticQA(page, info, cut) {
  const R = new Report(`${info.slug} ${cut} (${info.aspect}, ${info.palette}) static`);
  timelineChecks(info, R, cut);
  const moving = [];
  for (const e of info.events) {
    const s = Math.max(await page.evaluate(t => window.camSpeedAt(t), e.at), await page.evaluate(t => window.camSpeedAt(t), Math.max(0, e.at - .2)));
    if (s > info.pace.speedEps) moving.push(`${e.id} at ${e.at.toFixed(2)} (${s >= 9999 ? 'dive' : s.toFixed(1) + ' px/s'})`);
  }
  R.check('camera-settled', !moving.length, moving.slice(0, 5).join('; ') || `camera at rest (< ${info.pace.speedEps} px/s) at all ${info.events.length} text appearances`);
  const times = new Set();
  info.events.forEach(e => { times.add(+(e.at + .25).toFixed(2)); times.add(+((e.at + e.until) / 2).toFixed(2)); times.add(+(Math.min(e.until, info.duration) - .2).toFixed(2)); });
  // the second after a label arrives: no action may start in it (item-during-action)
  info.events.filter(e => e.kind === 'item').forEach(e => [.6, .95].forEach(d => times.add(+(e.at + d).toFixed(2))));
  info.beats.forEach(b => { if (b.hand) { times.add(+(b.hand.a + .5).toFixed(2)); times.add(+(b.hand.land).toFixed(2)); } });
  // scene text drawn by the world during a camera move or the captionless hold has no event of its own: sample those too
  info.beats.forEach(b => { if (b.M > 0) [.35, .7].forEach(k => times.add(+(b.a + b.M * k).toFixed(2))); if (b.hold) [b.a + .5, (b.a + b.b) / 2, b.b - .3].forEach(x => times.add(+x.toFixed(2))); });
  await layoutQA(page, info, [...times], null, R);
  return R;
}
/** the layout checks (safe area, overlap, caption on moving parts, contrast, size) on frames at the given times */
export async function layoutQA(page, info, times, name, into) {
  const R = into || new Report(name || `${info.slug} layout`), acc = {};
  for (const t of times.slice().sort((a, b) => a - b)) { const r = await page.evaluate(t2 => window.render(t2), t); frameChecks(r.texts, r.moving, info, acc, t, r.marks || [], r.leaders || [], r.keep || []); }
  flush(acc, R, `${times.length} sampled frames`);
  return R;
}

/** measured QA of a rendered cut: every frame's text registry and camera speed (frames.json) */
export function framesQA(dir, info, cut) {
  const R = new Report(`${info.slug} ${cut} (${info.aspect}, ${info.palette}) frames`);
  const F = readJSON(path.join(dir, 'frames.json')), fps = F.fps, acc = {};
  const runs = new Map(), open = new Map(), evText = new Map(info.events.map(e => [e.id, e.text])), evById = new Map(info.events.map(e => [e.id, e]));
  const P = info.pace || FLOOR, need = r => { const e = evById.get(r.id); return e ? needOf(e, info) : readTime(r.text, P); };
  let missing = 0;
  F.frames.forEach((fr, k) => {
    if (!fr) { missing++; return; }
    const [i, cam, tx, mv, mk, ld, kp] = fr, t = i / fps;
    const texts = tx.map(a => ({ id: a[0], kind: a[1], x: a[2], y: a[3], w: a[4], h: a[5], size: a[6], fg: a[7], bg: a[8], op: a[9] }));
    frameChecks(texts, mv.map(m => ({ kind: m[0], x: m[1], y: m[2], w: m[3], h: m[4], action: !!m[5] })), info, acc, t, (mk || []).map(m => ({ id: m[0], fg: m[1], bg: m[2], op: m[3] })),
      (ld || []).map(l => ({ id: l[0], x0: l[1], y0: l[2], x1: l[3], y1: l[4], part: l[5] ? 1 : 0 })), (kp || []).map(m => ({ kind: m[0], x: m[1], y: m[2], w: m[3], h: m[4] })));
    const ids = new Set(texts.map(x => x.id));
    ids.forEach(id => { if (!open.has(id)) open.set(id, { id, a: i, cam: Math.max(cam, k ? (F.frames[k - 1]?.[1] ?? 0) : 0), text: texts.find(x => x.id === id).text }); });
    [...open.keys()].forEach(id => { if (!ids.has(id)) { const r = open.get(id); r.b = i; (runs.get(id) || runs.set(id, []).get(id)).push(r); open.delete(id); } });
  });
  open.forEach((r, id) => { r.b = F.to; (runs.get(id) || runs.set(id, []).get(id)).push(r); });
  R.check('frames-complete', !missing && F.frames.length === F.to - F.from, `${F.frames.length} frames${missing ? ', ' + missing + ' missing' : ''}`);
  flush(acc, R, 'frames');
  const all = [...runs.values()].flat().sort((a, b) => a.a - b.a);
  const shortRuns = all.filter(r => r.b < F.to && (r.b - r.a) / fps < need(r) - 2 / fps);
  R.check('reading-time-measured', !shortRuns.length, shortRuns.length ? shortRuns.slice(0, 5).map(r => `${r.id} up ${((r.b - r.a) / fps).toFixed(2)} s at ${fmt(r.a / fps)} < ${need(r).toFixed(2)} s`).join('; ') : `${all.length} text appearances, each up for its typing + reading time (${P.name} pace)`);
  const close = []; for (let k = 1; k < all.length; k++) if ((all[k].a - all[k - 1].a) / fps < P.textGap - 1 / fps) close.push(`${all[k - 1].id} / ${all[k].id} at ${fmt(all[k].a / fps)}`);
  R.check('text-gap-measured', !close.length, close.slice(0, 5).join('; ') || `no two texts appeared within ${P.textGap} s`);
  const mov = all.filter(r => r.cam > info.pace.speedEps);
  R.check('camera-settled-measured', !mov.length, mov.slice(0, 5).map(r => `${r.id} at ${fmt(r.a / fps)} (${r.cam >= 9999 ? 'dive' : r.cam.toFixed(1) + ' px/s'})`).join('; ') || 'camera at rest whenever text appeared');
  return R;
}

/** checks on the encoded file: format, length, loudness, black / empty / frozen frames */
export function fileQA(file, info, cut) {
  const R = new Report(`${path.basename(file)}`);
  const pr = probe(file), want = cut === 'long' ? [1920, 1080] : [1080, 1920], { lim } = limitsOf(info, cut);
  R.check('dimensions', pr.width === want[0] && pr.height === want[1], `${pr.width}x${pr.height}`);
  R.check('format', pr.vcodec === 'h264' && /High/.test(pr.profile || '') && pr.pix === 'yuv420p' && Math.round(pr.fps) === 30 && pr.acodec === 'aac' && pr.rate === 48000, `${pr.vcodec} ${pr.profile} ${pr.pix} ${pr.fps} fps, ${pr.acodec} ${pr.rate} Hz`);
  R.check('faststart', isFaststart(file), 'moov before mdat');
  R.check('file-duration', pr.duration >= lim[0] && pr.duration <= lim[1] && Math.abs(pr.duration - info.duration) < .2, `${fmt(pr.duration)} (timeline ${fmt(info.duration)})`);
  if (cut !== 'long') R.check('x-limit', cut === 'x' ? pr.duration <= X_LIMIT : true, pr.duration <= X_LIMIT ? `${fmt(pr.duration)} fits X (<= 2:20)` : `${fmt(pr.duration)} is over X's 2:20: post the X trim (cut x) there`);
  const L = loudness(file);
  R.check('loudness', Math.abs(L.I + 14) <= 1 && L.TP <= -1, `${L.I} LUFS, true peak ${L.TP} dBTP, LRA ${L.LRA} LU`);
  const A = audioStats(file);
  R.check('bed-no-drone', A.bassFrac < BED_LIMITS.bassFrac, `20-120 Hz carries ${(A.bassFrac * 100).toFixed(1)} % of the energy (< ${BED_LIMITS.bassFrac * 100} %); bands ${JSON.stringify(A.bands)}`);
  R.check('bed-dynamics', A.rangeDb >= BED_LIMITS.rangeDb, `RMS of 100 ms windows p5 ${A.rms.p5} / p50 ${A.rms.p50} / p95 ${A.rms.p95} dBFS: range ${A.rangeDb} dB (>= ${BED_LIMITS.rangeDb})`);
  // black / empty frames: every frame, downscaled, luma range and mean
  const e = ffmpeg(['-nostats', '-i', file, '-vf', 'scale=240:-2,signalstats,metadata=print:file=-', '-an', '-f', 'null', '-'], { allowFail: true, stdout: true });
  const st = []; let cur = null;
  for (const line of e.split('\n')) {
    const m = /^frame:(\d+)\s+pts:\d+\s+pts_time:([\d.]+)/.exec(line); if (m) { cur = { i: +m[1], t: +m[2] }; st.push(cur); continue; }
    const k = /lavfi\.signalstats\.(YMIN|YMAX|YAVG)=([\d.]+)/.exec(line); if (k && cur) cur[k[1]] = +k[2];
  }
  const black = st.filter(s => s.YMAX < 40), empty = st.filter(s => s.YMAX - s.YMIN < 6);
  R.check('black-frames', st.length > 0 && !black.length, st.length ? (black.length ? `${black.length} black, first at ${fmt(black[0].t)}` : `${st.length} frames, none black`) : 'no frame statistics read');
  R.check('empty-frames', st.length > 0 && !empty.length, empty.length ? `${empty.length} empty (one flat colour), first at ${fmt(empty[0].t)}` : 'no frame is a single flat colour');
  // frozen stretches: nothing changing for > 6 s, outside the deliberate holds
  const fz = ffmpeg(['-nostats', '-i', file, '-vf', 'freezedetect=n=0.0008:d=6', '-an', '-f', 'null', '-'], { allowFail: true });
  const starts = [...fz.matchAll(/freeze_start: ([\d.]+)/g)].map(m => +m[1]), ends = [...fz.matchAll(/freeze_end: ([\d.]+)/g)].map(m => +m[1]);
  const holds = info.holds || [];
  const frozen = starts.map((a, i) => [a, ends[i] ?? pr.duration]).filter(([a, b]) => !holds.some(([h0, h1]) => a >= h0 - .5 && b <= h1 + .5));
  R.check('frozen-stretches', !frozen.length, frozen.length ? frozen.map(([a, b]) => `${fmt(a)}-${fmt(b)}`).join(', ') : 'something moves at least every 6 s');
  return R;
}

/** full QA of a run dir made by make.mjs */
export async function runQA(run) {
  const reports = [], meta = fs.existsSync(path.join(run, 'run.json')) ? readJSON(path.join(run, 'run.json')) : null;
  const cuts = Object.keys(CUTS).filter(c => fs.existsSync(path.join(run, c, 'timeline.json')));
  const b = await chromium();
  try {
    for (const cut of cuts) {
      const dir = path.join(run, cut), info = readJSON(path.join(dir, 'timeline.json'));
      const [p] = await openPage(b, info.slug, cut, info.palette);
      reports.push(await staticQA(p, info, cut)); await p.close();
      if (fs.existsSync(path.join(dir, 'frames.json'))) reports.push(framesQA(dir, info, cut));
      const file = path.join(run, `${info.slug}-${CUTS[cut].file}.mp4`);
      if (fs.existsSync(file)) reports.push(fileQA(file, info, cut));
    }
  } finally { await b.close(); }
  if (cuts.includes('long') && cuts.includes('short')) reports.push(crossQA(readJSON(path.join(run, 'long', 'timeline.json')), readJSON(path.join(run, 'short', 'timeline.json'))));
  const txt = reports.map(r => r.text()).join('\n\n');
  const fails = reports.reduce((n, r) => n + r.failures.length, 0);
  fs.writeFileSync(path.join(run, 'qa.txt'), txt + `\n\n${fails ? fails + ' check(s) FAILED' : 'QA GREEN'}\n`);
  writeJSON(path.join(run, 'qa.json'), { ok: !fails, failures: fails, meta, reports: reports.map(r => ({ name: r.name, checks: r.checks })) });
  return { ok: !fails, failures: fails, text: txt, reports };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args();
  if (a.static) {
    const slug = a.static === true ? a._[0] : a.static, cuts = a.cut ? [a.cut] : ['long', 'short'];
    await buildScene(slug);
    const b = await chromium(); let fails = 0; const infos = {};
    try { for (const cut of cuts) { const [p, info] = await openPage(b, slug, cut, a.palette || 'colour-light'); infos[cut] = info; const R = await staticQA(p, info, cut); log(R.text()); fails += R.failures.length; await p.close(); } } finally { await b.close(); }
    if (infos.long && infos.short) { const R = crossQA(infos.long, infos.short); log(R.text()); fails += R.failures.length; }
    process.exit(fails ? 1 : 0);
  }
  if (!a._[0]) { console.error('usage: node tools/qa.mjs <run dir> | --static <slug>'); process.exit(2); }
  const r = await runQA(path.resolve(a._[0]));
  log(r.text); log(r.ok ? 'QA GREEN' : `${r.failures} check(s) FAILED`);
  process.exit(r.ok ? 0 : 1);
}
