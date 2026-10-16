/* Type. Instrument Serif 400 for headlines (italic marks the one payoff word), IBM Plex Mono 500 for all machine text
 * (eyebrows, part names, quantities, chips, chapters, dimensions), Inter 400 for caption prose. Widths come from a
 * canvas measure of the loaded faces, so wrapping is identical on every frame and in the cue list. */
import { f1, opAttr, regText } from './svg';

export const FONT = { mono: "'IBM Plex Mono'", sans: 'Inter', serif: "'Instrument Serif'" };
/** The Indic faces (Noto Sans Devanagari, Bengali, Telugu; SIL OFL 1.1, fonts/): each family is its script subset
 *  plus its own Latin subset (unicode-range), so an English term inside Indic text (cold-gas, kN) is drawn in the same
 *  design. These scripts have no italics: a headline's payoff word is set in colour instead. Labels, chips and
 *  quantities stay English (IBM Plex Mono has no Indic glyphs). Bengali and Telugu are checked before Devanagari,
 *  because they share its danda (U+0964). */
export const INDIC: Record<'deva' | 'beng' | 'telu', { family: string; face: string; re: RegExp; lang: string; sample: string }> = {
  beng: { family: "'Noto Sans Bengali'", face: 'Noto Sans Bengali', re: /[\u0980-\u09ff]/, lang: 'bn', sample: 'অa' },
  telu: { family: "'Noto Sans Telugu'", face: 'Noto Sans Telugu', re: /[\u0c00-\u0c7f]/, lang: 'te', sample: 'అa' },
  deva: { family: "'Noto Sans Devanagari'", face: 'Noto Sans Devanagari', re: /[\u0900-\u097f]/, lang: 'hi', sample: 'अa' },
};
export type Script = keyof typeof INDIC;
export function scriptOf(s: string): Script | null { for (const k of ['beng', 'telu', 'deva'] as Script[]) if (INDIC[k].re.test(s)) return k; return null; }
/** the prose family for a text: Inter for Latin, the script's Noto face for Indic */
export const sansFor = (s: string) => { const k = scriptOf(s); return k ? INDIC[k].family : FONT.sans; };
/** caption line pitch in caption units (13 px body): Latin 19 (1.46 em); Indic glyphs stand 15-18 px tall at 13 px
 *  (top vowel signs and below-base marks), so 21.5 (1.65 em) */
export const linePitch = (s: string) => (scriptOf(s) ? 21.5 : 19);
const mcv = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d')! : null;
const MW = new Map<string, number>();
export function measure(text: string, size: number, weight: number | string, family: string, style = 'normal') {
  const key = `${size}|${weight}|${family}|${style}|${text}`; let w = MW.get(key);
  if (w === undefined) { mcv!.font = `${style} ${weight} ${size}px ${family}`; w = mcv!.measureText(text).width; MW.set(key, w); }
  return w;
}
export const resetMeasure = () => MW.clear();
export const esc = (s: string) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** glyphs the font subsets lack, drawn as paths in their own mono cell */
const PATHGLYPH = new Set(['→', '≈']);
export const monoAdvance = (size: number, ls = 0, weight = 500) => measure('0', size, weight, FONT.mono) + ls;
export const monoWidth = (text: string, size: number, ls = 0, weight = 500) => [...text].length * monoAdvance(size, ls, weight) - ls;

/** mono text at (x, baseline y). Registers its box for QA unless o.noReg (id: a stable key; bg: the colour behind it). */
export function monoText(x: number, y: number, text: string, size: number, fill: string, o: { ls?: number; anchor?: 'start' | 'middle' | 'end'; weight?: number; op?: number; regOp?: number; noReg?: boolean; kind?: string; id?: string; bg?: string } = {}) {
  const ls = o.ls ?? 0, anchor = o.anchor || 'start', weight = o.weight || 500;
  const adv = monoAdvance(size, ls, weight), chars = [...text], width = chars.length * adv - ls;
  const x0 = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
  let out = '';
  const plain = chars.map(c => PATHGLYPH.has(c) ? ' ' : c).join('');
  out += `<text x="${f1(x0)}" y="${f1(y)}" font-family="${FONT.mono}" font-weight="${weight}" font-size="${f1(size)}" letter-spacing="${f1(ls)}" fill="${fill}" xml:space="preserve">${esc(plain)}</text>`;
  chars.forEach((c, i) => {
    if (!PATHGLYPH.has(c)) return;
    const cx = x0 + i * adv + (adv - ls) / 2, cy = y - size * .33, a = size * .34, sw = f1(size * .085);
    if (c === '→') out += `<path d="M${f1(cx - a)} ${f1(cy)}H${f1(cx + a)}M${f1(cx + a * .35)} ${f1(cy - a * .6)}L${f1(cx + a)} ${f1(cy)}L${f1(cx + a * .35)} ${f1(cy + a * .6)}" fill="none" stroke="${fill}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
    else { const w2 = a * .9, h = a * .28; out += `<path d="M${f1(cx - w2)} ${f1(cy - h)}q${f1(w2 / 2)} ${f1(-h)} ${f1(w2)} 0t${f1(w2)} 0M${f1(cx - w2)} ${f1(cy + h)}q${f1(w2 / 2)} ${f1(-h)} ${f1(w2)} 0t${f1(w2)} 0" fill="none" stroke="${fill}" stroke-width="${sw}" stroke-linecap="round"/>`; }
  });
  if (!o.noReg) regText({ id: o.id || `${o.kind || 'mono'}:${text}`, kind: o.kind || 'mono', text, x: x0, y: y - size * .78, w: width, h: size * 1.02, size, fg: fill, bg: o.bg, op: o.regOp ?? o.op ?? 1 });
  return o.op !== undefined && o.op < .999 ? `<g${opAttr(o.op)}>${out}</g>` : out;
}
/** greedy wrap to max width */
export function wrapText(text: string, max: number, size: number, weight: number | string, family: string, style = 'normal') {
  const words = text.trim().split(/\s+/), out: string[] = []; let ln = '';
  for (const w of words) { const next = ln ? ln + ' ' + w : w; if (measure(next, size, weight, family, style) <= max || !ln) ln = next; else { out.push(ln); ln = w; } }
  if (ln) out.push(ln);
  return out;
}
/** a headline with one *payoff* word in italic: "How a wind turbine makes *electricity*" -> segments */
export function payoff(title: string): { t: string; it: boolean }[] {
  return title.split(/(\*[^*]+\*)/).filter(Boolean).map(s => (s.startsWith('*') ? { t: s.slice(1, -1), it: true } : { t: s, it: false }));
}
export const plainTitle = (title: string) => title.replace(/\*/g, '');
/** break a headline into lines (words keep their payoff italics) at a size and max width */
/** the headline face: Instrument Serif (payoff in italic), or for an Indic headline its Noto face (payoff in colour) */
export const headFamily = (title: string) => { const k = scriptOf(title); return k ? INDIC[k].family : FONT.serif; };
export const headStyle = (title: string, it: boolean) => (it && !scriptOf(title) ? 'italic' : 'normal');
export function serifBreak(title: string, size: number, max: number) {
  const segs = payoff(title), words: { t: string; it: boolean }[] = [];
  segs.forEach(s => s.t.split(/(\s+)/).filter(w => w.trim()).forEach(w => words.push({ t: w, it: s.it })));
  const fam = headFamily(title);
  const wW = (w: { t: string; it: boolean }) => measure(w.t, size, 400, fam, headStyle(title, w.it));
  const space = measure(' ', size, 400, fam);
  const lines: { t: string; it: boolean }[][] = []; let cur: { t: string; it: boolean }[] = [], cw = 0;
  for (const w of words) { const ww = wW(w); if (cur.length && cw + space + ww > max) { lines.push(cur); cur = [w]; cw = ww; } else { cw += (cur.length ? space : 0) + ww; cur.push(w); } }
  if (cur.length) lines.push(cur);
  return lines;
}
/** serif headline lines (wrapped to max, or the given line breaks), with the payoff word in italic; returns svg + box */
export function serifLines(title: string, x: number, y: number, size: number, lineH: number, max: number, fill: string, o: { anchor?: 'start' | 'middle'; op?: number; regOp?: number; kind?: string; id?: string; bg?: string; lines?: { t: string; it: boolean }[][]; pay?: string; payBold?: boolean; fam?: string } = {}) {
  const fam = o.fam || headFamily(title), ind = fam !== FONT.serif;
  const wW = (w: { t: string; it: boolean }) => measure(w.t, size, 400, fam, w.it && !ind ? 'italic' : 'normal');
  const space = measure(' ', size, 400, fam);
  const lines = o.lines || serifBreak(title, size, max);
  let out = '', bw = 0;
  lines.forEach((ln, i) => {
    const lw = ln.reduce((s, w, j) => s + wW(w) + (j ? space : 0), 0); bw = Math.max(bw, lw);
    const x0 = o.anchor === 'middle' ? x - lw / 2 : x;
    out += `<text x="${f1(x0)}" y="${f1(y + i * lineH)}" font-family="${fam}" font-size="${f1(size)}" fill="${fill}" xml:space="preserve">` +
      ln.map((w, j) => `${j ? ' ' : ''}${w.it ? (ind ? `<tspan fill="${o.pay || fill}"${o.payBold ? ` stroke="${o.pay || fill}" stroke-width="${f1(size * .045)}" stroke-linejoin="round"` : ''}>${esc(w.t)}</tspan>` : `<tspan font-style="italic">${esc(w.t)}</tspan>`) : esc(w.t)}`).join('') + `</text>`;
  });
  const bx = o.anchor === 'middle' ? x - bw / 2 : x;
  regText({ id: o.id || `${o.kind || 'serif'}:${plainTitle(title)}`, kind: o.kind || 'serif', text: plainTitle(title), x: bx, y: y - size * .8, w: bw, h: (lines.length - 1) * lineH + size * 1.05, size, fg: fill, bg: o.bg, op: o.regOp ?? o.op ?? 1 });
  return { svg: o.op !== undefined && o.op < .999 ? `<g${opAttr(o.op)}>${out}</g>` : out, lines: lines.length, w: bw, h: (lines.length - 1) * lineH + size };
}
