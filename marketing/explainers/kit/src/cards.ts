/* Header, progress line, title card, chapter card and end card, laid out per aspect inside the safe area.
 *
 * The title card's headline IS the header's question: after its reading time it glides (scale + translate, same line
 * breaks) into the header, so the viewer never reads it twice and no new text appears. A cut may carry its own
 * headline instead (CutSpec.headline: the short cut's hook): it is held for its reading time and fades out in place
 * while the header's question fades in. The chapter card covers only
 * the world region (the header stays), and the header's chapter label changes 0.7 s after the card's words.
 * The end card is the reels' Archie & Anie card: the brand mark, the name, and a "Coming soon" pill. No URL, ever. */
import { FR } from './frame';
import { clamp, inOut, lerp, out3, seg, smooth } from './ease';
import { page, markTheme, grey, paletteKind } from './palette';
import { FONT, monoText, serifLines, serifBreak, measure, monoWidth, plainTitle } from './text';
import { f1, regText, quiet } from './svg';
import { PACE } from './pacing';

const MARKS: Record<string, string> = ((globalThis as any).__MARKS) || {};
/** the brand mark's inner svg for the palette (mono palettes get it in greys of the same luminance) */
function markSvg() {
  const theme = markTheme(), base = MARKS[theme.endsWith('dark') ? 'dark' : 'light'] || '';
  return theme.startsWith('mono') || paletteKind() === 'mono' ? base.replace(/#[0-9a-fA-F]{6}\b/g, h => grey(h)) : base;
}
type Lines = { t: string; it: boolean }[][];
/** header geometry for the aspect: the question's size, its line breaks and baselines, the chapter label spot */
let HG: { size: number; lh: number; lines: Lines; x: number; y: number; labX: number; labY: number; labSize: number; labLs: number; anchor: 'start' | 'end'; barY: number } | null = null;
const LABEL_MAX = 'INSIDE THE SATELLITE';
/** lay out the header for the current aspect and title; sets FR.header and FR.world */
export function layoutHeader(title: string) {
  const S = FR.safe;
  if (!FR.vertical) {
    const labSize = 24, labLs = 3, labW = monoWidth(LABEL_MAX, labSize, labLs);
    const size = 44, max = S.x1 - S.x0 - labW - 70;
    const lines = quiet(() => serifBreak(title, size, max));
    const lh = 48, y = S.y0 + 40;
    const barY = y + (lines.length - 1) * lh + 22;
    HG = { size, lh, lines, x: S.x0, y, labX: S.x1, labY: S.y0 + 32, labSize, labLs, anchor: 'end', barY };
    FR.header = { x0: S.x0, y0: S.y0, x1: S.x1, y1: barY + 4 };
    FR.world = { x0: 0, y0: barY + 20, x1: FR.W, y1: FR.H };
  } else {
    const size = 58, lh = 62, W0 = S.x1 - S.x0;
    let lines = quiet(() => serifBreak(title, size, W0));
    // a one-word last line reads badly: rebreak the headline into lines of about equal width
    for (let f = .55; lines.length > 1 && lines[lines.length - 1].length < 2 && f <= .95; f += .05) { const L2 = quiet(() => serifBreak(title, size, W0 * f * lines.length / (lines.length))); if (L2.length === lines.length && L2[L2.length - 1].length >= 2) lines = L2; }
    const labSize = 26, labY = S.y0 + 26, y = labY + 22 + size;
    const barY = y + (lines.length - 1) * lh + 24;
    HG = { size, lh, lines, x: S.x0, y, labX: S.x0, labY, labSize, labLs: 4, anchor: 'start', barY };
    FR.header = { x0: S.x0, y0: S.y0, x1: S.x1, y1: barY + 6 };
    FR.world = { x0: 0, y0: barY + 26, x1: FR.W, y1: FR.H };
  }
}
/** header: the question (serif, payoff word italic), the chapter label (mono, muted) and the progress line.
 *  op: 0..1 the header's arrival (the title glides in as it rises) */
export function header(title: string, chapter: { cur: string | null; prev: string | null; at: number }, progress: number, acc: string, op: number, t: number, o: { fade?: boolean } = {}) {
  if (op <= .003 || !HG) return '';
  const S = FR.safe, PG = page(), G = HG;
  // a soft scrim of the page colour behind the header band, so world geometry that rises into it (a cable, a beam, a
  // tile corner) fades out under the words instead of crossing them
  const sh = G.barY + 40, so = ((G.barY + 4) / sh).toFixed(3);
  let s = `<defs><linearGradient id="hdr-scrim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PG.bg}" stop-opacity=".94"/>` +
    `<stop offset="${so}" stop-color="${PG.bg}" stop-opacity=".78"/><stop offset="1" stop-color="${PG.bg}" stop-opacity="0"/></linearGradient></defs>` +
    `<rect x="0" y="0" width="${FR.W}" height="${f1(sh)}" fill="url(#hdr-scrim)" opacity="${op.toFixed(3)}"/>`;
  const chap = (txt: string, o: number) => o > .003 ? monoText(G.labX, G.labY, txt.toUpperCase(), G.labSize, PG.muted, { ls: G.labLs, anchor: G.anchor, op: o, kind: 'chapter', id: 'chapter:' + txt, bg: PG.bg }) : '';
  if (chapter.cur) {
    const f = PACE.fade / 2;
    const kin = seg(t, chapter.at - f, chapter.at + f), kout = 1 - seg(t, chapter.at - .3 - f, chapter.at - .3 + f);
    if (chapter.prev && kin < 1) s += chap(chapter.prev, kout);
    s += chap(chapter.cur, kin);
  }
  // the question: drawn by the title card while it glides, by the header once it has landed; after a cut's own
  // headline (o.fade) nothing glides: the question fades in here as a text of its own (id 'header')
  if (op >= 1) s += serifLines(title, G.x, G.y, G.size, G.lh, 9999, PG.ink, { lines: G.lines, kind: 'header', id: o.fade ? 'header' : 'title', bg: PG.bg }).svg;
  else if (o.fade && op > .003) s += serifLines(title, G.x, G.y, G.size, G.lh, 9999, PG.ink, { lines: G.lines, kind: 'header', id: 'header', bg: PG.bg, op }).svg;
  const w = S.x1 - S.x0, a = op.toFixed(3);
  s += `<rect x="${f1(S.x0)}" y="${f1(G.barY)}" width="${f1(w)}" height="4" rx="2" fill="${PG.track}" opacity="${a}"/><rect x="${f1(S.x0)}" y="${f1(G.barY)}" width="${f1(w * progress)}" height="4" rx="2" fill="${acc}" opacity="${a}"/>`;
  return s;
}
/** title card: eyebrow and headline (one item, appearing at `at`), over the established scene; a = the scrim's
 *  opacity; morph 0..1 glides the headline into the header's question */
export function titleCard(title: string, eyebrow: string, t: number, at: number, a: number, morph: number, o: { headline?: boolean } = {}) {
  if (!HG) return '';
  if (o.headline) return headlineCard(title, eyebrow, t, at, a, morph);
  const PG = page(), S = FR.safe, G = HG, cx = (S.x0 + S.x1) / 2, cy = (S.y0 + S.y1) / 2;
  const f = .2, e = seg(t, at - f, at + f), m = inOut(clamp(morph));
  // the big headline keeps the header's line breaks, scaled up to fill the card
  const widest = Math.max(...G.lines.map(l => lineW(l, G.size)));
  const big = Math.min(FR.vertical ? 92 : 84, G.size * (FR.vertical ? (S.x1 - S.x0) : 1500) / widest);
  const lh = big * 1.08, n = G.lines.length, top = cy - (n * lh) / 2 + big * .7 + (eyebrow ? 30 : 0);
  // 16:9: the world waits under a strong veil; 9:16 (the hook): the world runs at full strength from the first second,
  // with a soft scrim behind the headline block only
  const veil = FR.vertical ? .12 : .86;
  let s = a > .003 ? `<rect width="${FR.W}" height="${FR.H}" fill="${PG.bg}" opacity="${(veil * a).toFixed(3)}"/>` : '';
  if (FR.vertical && a > .003) {
    const pad = 36, wB = widest * big / G.size + 2 * pad, y0 = top - big * .8 - pad, y1 = top + (n - 1) * lh + big * .3 + pad;
    s += `<rect x="${f1(cx - wB / 2)}" y="${f1(y0)}" width="${f1(wB)}" height="${f1(y1 - y0)}" rx="18" fill="${PG.bg}" opacity="${(.9 * a).toFixed(3)}"/>`;
  }
  let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
  G.lines.forEach((ln, i) => {
    const size = lerp(big, G.size, m), w = lineW(ln, size);
    const x0 = lerp(cx - lineW(ln, big) / 2, G.x, m), y = lerp(top + i * lh, G.y + i * G.lh, m);
    s += quiet(() => serifLines(plainLine(ln), x0, y, size, 0, 9999, PG.ink, { lines: [ln], op: e })).svg;
    bx0 = Math.min(bx0, x0); bx1 = Math.max(bx1, x0 + w); by0 = Math.min(by0, y - size * .8); by1 = Math.max(by1, y + size * .25);
  });
  let ebSvg = '';
  if (eyebrow) {
    const es = 22 * FR.U, ey = top - big * 1.05, eo = e * (1 - seg(morph, 0, .4));
    ebSvg = monoText(cx, ey, eyebrow, es, PG.muted, { ls: es * .26, anchor: 'middle', op: eo, noReg: true });
    if (eo >= .5) { const ew = monoWidth(eyebrow, es, es * .26); bx0 = Math.min(bx0, cx - ew / 2); bx1 = Math.max(bx1, cx + ew / 2); by0 = Math.min(by0, ey - es * .8); }
  }
  s += ebSvg;
  regText({ id: 'title', kind: 'title', text: (eyebrow ? eyebrow + ' ' : '') + plainTitle(title), x: bx0, y: by0, w: bx1 - bx0, h: by1 - by0, size: lerp(big, G.size, m), fg: PG.ink, bg: PG.bg, op: e });
  return s;
}
/** a cut's own headline on the title card (CutSpec.headline, the short cut's hook): its own line breaks, as big as
 *  the card allows; it stays in place and fades out over the morph while the header's question fades in */
function headlineCard(title: string, eyebrow: string, t: number, at: number, a: number, morph: number) {
  const PG = page(), S = FR.safe, cx = (S.x0 + S.x1) / 2, cy = (S.y0 + S.y1) / 2;
  const f = .2, m = inOut(clamp(morph)), e = seg(t, at - f, at + f) * (1 - m);
  const W0 = FR.vertical ? S.x1 - S.x0 - 40 : 1500;
  let big = FR.vertical ? 92 : 84, lines = quiet(() => serifBreak(title, big, W0));
  const wid = (ls: { t: string; it: boolean }[][], z: number) => Math.max(...ls.map(l => lineW(l, z)));
  while (big > 40 && wid(lines, big) > W0) { big -= 2; lines = quiet(() => serifBreak(title, big, W0)); }
  const lh = big * 1.08, n = lines.length, top = cy - (n * lh) / 2 + big * .7 + (eyebrow ? 30 : 0), widest = wid(lines, big);
  const veil = FR.vertical ? .12 : .86;
  let s = a > .003 ? `<rect width="${FR.W}" height="${FR.H}" fill="${PG.bg}" opacity="${(veil * a).toFixed(3)}"/>` : '';
  if (FR.vertical && a > .003) {
    const pad = 36, wB = widest + 2 * pad, y0 = top - big * .8 - pad - (eyebrow ? 60 : 0), y1 = top + (n - 1) * lh + big * .3 + pad;
    s += `<rect x="${f1(cx - wB / 2)}" y="${f1(y0)}" width="${f1(wB)}" height="${f1(y1 - y0)}" rx="18" fill="${PG.bg}" opacity="${(.9 * a).toFixed(3)}"/>`;
  }
  let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
  lines.forEach((ln, i) => {
    const w = lineW(ln, big), x0 = cx - w / 2, y = top + i * lh;
    s += quiet(() => serifLines(plainLine(ln), x0, y, big, 0, 9999, PG.ink, { lines: [ln], op: e })).svg;
    bx0 = Math.min(bx0, x0); bx1 = Math.max(bx1, x0 + w); by0 = Math.min(by0, y - big * .8); by1 = Math.max(by1, y + big * .25);
  });
  if (eyebrow) {
    const es = 22 * FR.U, ey = top - big * 1.05;
    s += monoText(cx, ey, eyebrow, es, PG.muted, { ls: es * .26, anchor: 'middle', op: e, noReg: true });
    if (e >= .5) { const ew = monoWidth(eyebrow, es, es * .26); bx0 = Math.min(bx0, cx - ew / 2); bx1 = Math.max(bx1, cx + ew / 2); by0 = Math.min(by0, ey - es * .8); }
  }
  regText({ id: 'title', kind: 'title', text: (eyebrow ? eyebrow + ' ' : '') + plainTitle(title), x: bx0, y: by0, w: bx1 - bx0, h: by1 - by0, size: big, fg: PG.ink, bg: PG.bg, op: e });
  return s;
}
const lineW = (ln: { t: string; it: boolean }[], size: number) => ln.reduce((s, w, j) => s + measure(w.t, size, 400, FONT.serif, w.it ? 'italic' : 'normal') + (j ? measure(' ', size, 400, FONT.serif) : 0), 0);
const plainLine = (ln: { t: string; it: boolean }[]) => ln.map(w => w.it ? `*${w.t}*` : w.t).join(' ');

/** chapter card (long cut): covers the world region, leaves the header; one item (number + title) at textAt */
export function chapterCard(title: string, n: number, of: number, t: number, textAt: number, a: number) {
  if (a <= .003) return '';
  const PG = page(), S = FR.safe, cx = (S.x0 + S.x1) / 2, y0 = FR.world.y0, cy = (Math.max(y0, S.y0) + S.y1) / 2;
  const f = PACE.fade / 2, e = seg(t, textAt - f, textAt + f) * clamp(a / .9);
  let s = `<rect x="0" y="${f1(y0 - 8)}" width="${FR.W}" height="${f1(FR.H - y0 + 8)}" fill="${PG.bg}" opacity="${(.9 * a).toFixed(3)}"/>`;
  const es = 20 * FR.U, size = FR.vertical ? 84 : 76, eb = `CHAPTER ${n} OF ${of}`;
  const r = quiet(() => serifLines(title, cx, 0, size, size * 1.08, S.x1 - S.x0 - 40, PG.ink, { anchor: 'middle' }));
  const yT = cy - (r.lines - 1) * size * 1.08 / 2 + size * .3;
  s += monoText(cx, yT - size * 1.0, eb, es, PG.muted, { ls: es * .22, anchor: 'middle', op: e, noReg: true });
  s += serifLines(title, cx, yT, size, size * 1.08, S.x1 - S.x0 - 40, PG.ink, { anchor: 'middle', op: e, regOp: 0 }).svg;
  const ew = Math.max(r.w, monoWidth(eb, es, es * .22));
  regText({ id: 'card:' + n, kind: 'card', text: `${String(n).padStart(2, '0')} ${title}`, x: cx - ew / 2, y: yT - size * 1.0 - es * .8, w: ew, h: size * 1.0 + es * .8 + (r.lines - 1) * size * 1.08 + size * .3, size, fg: PG.ink, bg: PG.bg, op: e });
  return s;
}
/** end card: mark, "Archie & Anie" (at nameAt), "Coming soon" (at soonAt). l = seconds since the card started */
export function endCard(l: number, nameAt: number, soonAt: number) {
  if (l < 0) return '';
  // centred on the FRAME, like the reels' end card (its lockup is narrow enough to clear the 9:16 button column)
  const PG = page(), S = FR.safe, cx = FR.W / 2, cy = (S.y0 + S.y1) / 2, f = .2;
  const a = smooth(clamp(l / .45)), e1 = seg(l, nameAt - f, nameAt + f), e2 = seg(l, soonAt - f, soonAt + f), m = out3(seg(l, .05, .7));
  const big = FR.vertical ? 132 : 120, markH = FR.vertical ? 250 : 220, gap = FR.vertical ? 70 : 54;
  const yMark = cy - (markH + gap + big + 120) / 2, yName = yMark + markH + gap + big * .8, yPill = yName + 96;
  const mk = markSvg(), mw = markH * 232 / 228;
  let s = `<g opacity="${a.toFixed(3)}"><rect width="${FR.W}" height="${FR.H}" fill="${PG.bg}"/>`;
  if (mk) s += `<g opacity="${m.toFixed(3)}" transform="translate(${f1(cx)} ${f1(yMark + markH / 2 - (1 - m) * 10)}) scale(${(.75 + .25 * m).toFixed(3)})"><svg x="${f1(-mw / 2)}" y="${f1(-markH / 2)}" width="${f1(mw)}" height="${f1(markH)}" viewBox="74 24 232 228" overflow="visible">${mk}</svg></g>`;
  s += `<text x="${f1(cx)}" y="${f1(yName + (1 - out3(e1)) * 16)}" text-anchor="middle" font-family="${FONT.serif}" font-size="${big}" fill="${PG.ink}" opacity="${e1.toFixed(3)}">Archie &amp; Anie</text>`;
  const nw = measure('Archie & Anie', big, 400, FONT.serif);
  regText({ id: 'end:name', kind: 'end', text: 'Archie & Anie', x: cx - nw / 2, y: yName - big * .78, w: nw, h: big, size: big, fg: PG.ink, bg: PG.bg, op: e1 * a });
  const ps = FR.vertical ? 30 : 26, ls = ps * .28, txt = 'COMING SOON', tw = [...txt].length * (measure('0', ps, 500, FONT.mono) + ls) - ls, pw = tw + 2 * ps * 1.3, ph = ps * 2.2;
  s += `<g opacity="${(e2 * a).toFixed(3)}" transform="translate(0 ${f1((1 - out3(e2)) * 16)})"><rect x="${f1(cx - pw / 2)}" y="${f1(yPill - ph / 2)}" width="${f1(pw)}" height="${f1(ph)}" rx="${f1(ph / 2)}" fill="none" stroke="${PG.ink}" stroke-width="1.6"/>` +
    monoText(cx, yPill + ps * .36, txt, ps, PG.ink, { ls, anchor: 'middle', regOp: e2 * a, kind: 'end', id: 'end:soon', bg: PG.bg }) + `</g>`;
  return s + `</g>`;
}
