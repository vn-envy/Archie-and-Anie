/* Header, progress bar, title card and end card, laid out per aspect inside the safe area.
 * The end card is the reels' Archie & Anie card: the brand mark, the name, and a "Coming soon" pill. No URL, ever. */
import { FR } from './frame';
import { clamp, out3, seg, smooth } from './ease';
import { page, markTheme, grey, paletteKind } from './palette';
import { FONT, monoText, serifLines, measure } from './text';
import { f1, regText, quiet } from './svg';

const MARKS: Record<string, string> = ((globalThis as any).__MARKS) || {};
/** the brand mark's inner svg for the palette (mono palettes get it in greys of the same luminance) */
function markSvg() {
  const theme = markTheme(), base = MARKS[theme.endsWith('dark') ? 'dark' : 'light'] || '';
  return theme.startsWith('mono') || paletteKind() === 'mono' ? base.replace(/#[0-9a-fA-F]{6}\b/g, h => grey(h)) : base;
}
/** lay out the header for the current aspect and title; sets FR.header and FR.world */
export function layoutHeader(title: string) {
  const S = FR.safe;
  if (!FR.vertical) {
    FR.header = { x0: S.x0, y0: S.y0, x1: S.x1, y1: S.y0 + 64 };
    FR.world = { x0: 0, y0: S.y0 + 76, x1: FR.W, y1: FR.H };
  } else {
    const r = quiet(() => serifLines(title, S.x0, 0, 62, 66, S.x1 - S.x0, '#000'));
    const yBar = S.y0 + 30 + 18 + 62 + (r.lines - 1) * 66 + 26;
    FR.header = { x0: S.x0, y0: S.y0, x1: S.x1, y1: yBar + 6 };
    FR.world = { x0: 0, y0: yBar + 24, x1: FR.W, y1: FR.H };
  }
}
/** header: the question (serif, payoff word italic) and the chapter (the current level's name, mono, muted) */
export function header(title: string, chapter: { cur: string; prev: string | null; k: number }, progress: number, acc: string, op = 1) {
  if (op <= .003) return '';
  const S = FR.safe, PG = page();
  let s = '';
  const chap = (txt: string, o: number) => o > .003 ? (FR.vertical
    ? monoText(S.x0, S.y0 + 30, txt, 24, PG.muted, { ls: 4, op: o * op, kind: 'chapter' })
    : monoText(S.x1, S.y0 + 34, txt, 20, PG.muted, { ls: 3, anchor: 'end', op: o * op, kind: 'chapter' })) : '';
  if (chapter.prev && chapter.k < 1) s += chap(chapter.prev, 1 - clamp(chapter.k * 2)) + chap(chapter.cur, clamp(chapter.k * 2 - 1));
  else s += chap(chapter.cur, 1);
  if (!FR.vertical) {
    const maxW = S.x1 - S.x0 - measure(chapter.cur, 20, 500, FONT.mono) - 60;
    s += serifLines(title, S.x0, S.y0 + 44, 50, 54, Math.max(600, maxW), PG.ink, { op, kind: 'header' }).svg;
    s += `<rect x="0" y="${FR.H - 6}" width="${FR.W}" height="6" fill="${PG.track}" opacity="${op.toFixed(3)}"/><rect x="0" y="${FR.H - 6}" width="${f1(FR.W * progress)}" height="6" fill="${acc}" opacity="${op.toFixed(3)}"/>`;
  } else {
    s += serifLines(title, S.x0, S.y0 + 30 + 18 + 62, 62, 66, S.x1 - S.x0, PG.ink, { op, kind: 'header' }).svg;
    const y = FR.header.y1 - 6, w = S.x1 - S.x0;
    s += `<rect x="${f1(S.x0)}" y="${f1(y)}" width="${f1(w)}" height="6" rx="3" fill="${PG.track}" opacity="${op.toFixed(3)}"/><rect x="${f1(S.x0)}" y="${f1(y)}" width="${f1(w * progress)}" height="6" rx="3" fill="${acc}" opacity="${op.toFixed(3)}"/>`;
  }
  return s;
}
/** title card: eyebrow "HOW IT WORKS · NN" and the headline, over the established scene; a = 1 visible, 0 gone */
export function titleCard(title: string, eyebrow: string, t: number, a: number) {
  if (a <= 0) return '';
  const PG = page(), S = FR.safe, cx = (S.x0 + S.x1) / 2, cy = (S.y0 + S.y1) / 2;
  const e = out3(seg(t, .15, .8)), h = out3(seg(t, .35, 1.05));
  const size = FR.vertical ? 84 : 80, lh = size * 1.06, max = FR.vertical ? S.x1 - S.x0 : 1500;
  const probe = quiet(() => serifLines(title, cx, 0, size, lh, max, PG.ink, { anchor: 'middle' }));
  const top = cy - (probe.lines * lh) / 2 + size * .35;
  let s = `<g opacity="${a.toFixed(3)}"><rect width="${FR.W}" height="${FR.H}" fill="${PG.bg}" opacity=".93"/>`;
  s += monoText(cx, top - size * .9 - (1 - e) * 14, eyebrow, 22 * FR.U, PG.muted, { ls: 22 * FR.U * .26, anchor: 'middle', op: e, regOp: e * a, kind: 'title' });
  s += `<g transform="translate(0 ${f1((1 - h) * 18)})">` + serifLines(title, cx, top, size, lh, max, PG.ink, { anchor: 'middle', op: h, regOp: h * a, kind: 'title' }).svg + `</g>`;
  return s + `</g>`;
}
/** end card: mark, "Archie & Anie", "Coming soon". l = seconds since the card started */
export function endCard(l: number) {
  if (l < 0) return '';
  const PG = page(), S = FR.safe, cx = (S.x0 + S.x1) / 2, cy = (S.y0 + S.y1) / 2;
  const a = smooth(clamp(l / .45)), e1 = out3(seg(l, .25, .75)), e2 = out3(seg(l, .6, 1.1)), m = out3(seg(l, .05, .7));
  const big = FR.vertical ? 132 : 120, markH = FR.vertical ? 250 : 220, gap = FR.vertical ? 70 : 54;
  const yMark = cy - (markH + gap + big + 120) / 2, yName = yMark + markH + gap + big * .8, yPill = yName + 96;
  const mk = markSvg(), mw = markH * 232 / 228;
  let s = `<g opacity="${a.toFixed(3)}"><rect width="${FR.W}" height="${FR.H}" fill="${PG.bg}"/>`;
  if (mk) s += `<g opacity="${m.toFixed(3)}" transform="translate(${f1(cx)} ${f1(yMark + markH / 2 - (1 - m) * 10)}) scale(${(.75 + .25 * m).toFixed(3)})"><svg x="${f1(-mw / 2)}" y="${f1(-markH / 2)}" width="${f1(mw)}" height="${f1(markH)}" viewBox="74 24 232 228" overflow="visible">${mk}</svg></g>`;
  s += `<text x="${f1(cx)}" y="${f1(yName + (1 - e1) * 24)}" text-anchor="middle" font-family="${FONT.serif}" font-size="${big}" fill="${PG.ink}" opacity="${e1.toFixed(3)}">Archie &amp; Anie</text>`;
  const nw = measure('Archie & Anie', big, 400, FONT.serif);
  regText({ kind: 'end', text: 'Archie & Anie', x: cx - nw / 2, y: yName - big * .78, w: nw, h: big, size: big, fg: PG.ink, op: e1 * a });
  const ps = FR.vertical ? 30 : 26, ls = ps * .28, txt = 'COMING SOON', tw = [...txt].length * (measure('0', ps, 500, FONT.mono) + ls) - ls, pw = tw + 2 * ps * 1.3, ph = ps * 2.2;
  s += `<g opacity="${(e2 * a).toFixed(3)}" transform="translate(0 ${f1((1 - e2) * 24)})"><rect x="${f1(cx - pw / 2)}" y="${f1(yPill - ph / 2)}" width="${f1(pw)}" height="${f1(ph)}" rx="${f1(ph / 2)}" fill="none" stroke="${PG.ink}" stroke-width="1.6"/>` +
    monoText(cx, yPill + ps * .36, txt, ps, PG.ink, { ls, anchor: 'middle', regOp: e2 * a, kind: 'end' }) + `</g>`;
  return s + `</g>`;
}
