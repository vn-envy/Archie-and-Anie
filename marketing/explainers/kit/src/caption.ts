/* The live caption: one per beat, the beat's voice (story-player geometry x TS). A plate in free sky joined to the lit
 * subject by one straight leader (horizontal or vertical, never diagonal), its rim traced in two halves from the
 * leader's port, an "NN / MM" eyebrow with a spinner that turns into a check, and prose that types in with a caret.
 * Timing (seconds since the caption started building): leader .1-.4, rim .34-.84, plate .5-.9, words at exactly
 * PACE.capDraw (0.9 s: the moment the scheduler counts as "appeared"), typed in at typeRate() (done within PACE.typeSecs:
 * 1.8 s in the long cut, 1.4 s in the short); reading is counted from the moment the last letter is typed.
 * Placement is safe-area aware: the plate is always clamped inside FR.safe. In 9:16 the default is a band (the top or
 * the bottom of the world region) with a vertical leader, which keeps the plate off the hero on a narrow frame. */
import { FR } from './frame';
import { clamp, inOut, seg } from './ease';
import { page, textOn } from './palette';
import { FONT, measure, wrapText, esc } from './text';
import { f1, regText, regLeader } from './svg';
import { PACE, typeRate } from './pacing';

export type CapSide = 'left' | 'right' | 'up' | 'down';
export type CapPlace = {
  /** screen point on the lit subject where the leader starts */
  anchor: [number, number];
  /** which side of the anchor the plate sits on (16:9 default 'right'); or a band in 9:16 */
  side?: CapSide; band?: 'top' | 'bottom';
  /** px between anchor and plate edge (left/right/up/down) */
  gap?: number;
  /** absolute near-edge x (left/right) or near-edge y (up/down) of the plate, instead of gap */
  x?: number; y?: number;
  /** slide the plate along the leader's perpendicular, px */
  shift?: number;
  /** 0..1 (default 1): how much of the leader shows. Below 1 it withdraws into the plate's port, from the anchor end:
   *  a scene sets it when the leader's subject leaves the anchor (a car that drives away), so a leader never points at
   *  an empty spot; the plate stays where it is */
  lead?: number;
};
const CW = 272, CP = 14;
export function capLayout(text: string) {
  const TS = FR.TS, maxW = Math.min(CW, (FR.safe.x1 - FR.safe.x0 - 8) / TS);
  const lines = wrapText(text, maxW - CP * 2, 13, 400, FONT.sans);
  const w = Math.max(150, Math.min(maxW, Math.ceil(Math.max(...lines.map(l => measure(l, 13, 400, FONT.sans)))) + CP * 2 + 4));
  const top = CP + 9 + 22, h = top + (lines.length - 1) * 19 + CP - 1;
  const total = lines.reduce((n, l) => n + l.length, 0), words: number[] = [];
  let at = 0; lines.forEach(l => { [...l].forEach((c, k) => { if (c !== ' ' && (k === 0 || l[k - 1] === ' ')) words.push(at + k); }); at += l.length; });
  return { lines, w, h, top, total, words };
}

/** where the plate goes: box [x, y, w, h] in px, the anchor actually used, the port (plate units) and the side */
export function capPlace(text: string, c: CapPlace) {
  const L = capLayout(text), s = FR.TS, w = L.w * s, h = L.h * s, S = FR.safe;
  let [ax, ay] = c.anchor, x = 0, y = 0, side: CapSide = c.side || (FR.vertical ? 'down' : 'right');
  const shift = c.shift || 0, gap = c.gap ?? 70 * FR.U;
  if (c.band || (FR.vertical && !c.side)) {
    const band = c.band || (ay > (FR.world.y0 + S.y1) / 2 ? 'top' : 'bottom');
    side = band === 'top' ? 'up' : 'down';
    x = clamp(ax - w / 2 + shift, S.x0 + 4, S.x1 - 4 - w);
    y = band === 'top' ? Math.max(FR.world.y0 + 12, S.y0 + 4) : S.y1 - 8 - h;
  } else if (side === 'right' || side === 'left') {
    x = c.x !== undefined ? (side === 'right' ? c.x : c.x - w) : side === 'right' ? ax + gap : ax - gap - w;
    x = clamp(x, S.x0 + 4, S.x1 - 4 - w);
    y = clamp(ay - h / 2 + shift, Math.max(S.y0, FR.world.y0) + 4, S.y1 - 4 - h);
  } else {
    x = clamp(ax - w / 2 + shift, S.x0 + 4, S.x1 - 4 - w);
    y = c.y !== undefined ? (side === 'down' ? c.y : c.y - h) : side === 'down' ? ay + gap : ay - gap - h;
    y = clamp(y, Math.max(S.y0, FR.world.y0) + 4, S.y1 - 4 - h);
  }
  // the leader is straight: it leaves the anchor along one axis and meets the plate at its port
  let bx: number, by: number, port: [number, number];
  if (side === 'right' || side === 'left') {
    const ly = clamp(ay, y + 12 * s, y + h - 12 * s); ay = ly;
    bx = side === 'right' ? x : x + w; by = ly; port = [side === 'right' ? 0 : L.w, (ly - y) / s];
  } else {
    const lx = clamp(ax, x + 12 * s, x + w - 12 * s); ax = lx;
    bx = lx; by = side === 'down' ? y : y + h; port = [(lx - x) / s, side === 'down' ? 0 : L.h];
  }
  return { L, box: [x, y, w, h] as [number, number, number, number], a: [ax, ay] as [number, number], b: [bx, by] as [number, number], port, side };
}

export type CapDraw = { id: string; text: string; n: number; of: number; acc: string; place: CapPlace; time: number };
/** draw the caption at tl seconds since it started building; leaving 0..1 undraws it in reverse */
export function caption(c: CapDraw, tl: number, leaving: number) {
  const P = capPlace(c.text, c.place), { L, box: [x, y, w, h], a: [ax, ay], b: [bx, by], port: [px, py], side } = P;
  const s = FR.TS, PG = page(), acc = c.acc, accT = textOn(acc, PG.surface), D0 = PACE.capDraw;
  // the leader leaves WITH the plate (it retracts while the rim undraws), so no leader or port dot is ever left in the
  // sky after its plate has gone
  const lead = inOut(seg(tl, .1, .4)) * (1 - inOut(seg(leaving, .2, .7)));
  const edge = inOut(seg(tl, .34, .84)) * (1 - inOut(seg(leaving, .2, .7)));
  const fill = seg(tl, .5, D0 - .05) * (1 - seg(leaving, .15, .6)), words = seg(tl, D0 - .1, D0 + .1) * (1 - seg(leaving, 0, .3));
  const rate = typeRate(c.text), since = tl - D0;
  const typed = clamp(Math.floor(since * rate + 1), 0, L.total), typing = typed < L.total, doneFor = since - L.total / rate;
  if (lead <= 0 && edge <= 0) return { svg: '', box: P.box, rate };
  const Wd = L.w, Hd = L.h;
  const halves = side === 'right' ? [`M0 ${py}V0H${Wd}V${py}`, `M0 ${py}V${Hd}H${Wd}V${py}`]
    : side === 'left' ? [`M${Wd} ${py}V0H0V${py}`, `M${Wd} ${py}V${Hd}H0V${py}`]
      : side === 'up' ? [`M${px} ${Hd}H0V0H${px}`, `M${px} ${Hd}H${Wd}V0H${px}`]
        : [`M${px} 0H0V${Hd}H${px}`, `M${px} 0H${Wd}V${Hd}H${px}`];
  let out = '';
  // the visible part of the leader runs from u0 to u1 along anchor -> port: the draw-on grows u1 from the anchor; a
  // withdrawing leader (place.lead < 1) pulls u0 toward the port, its anchor dot riding the free end
  const pull = clamp(c.place.lead ?? 1), u0 = 1 - pull, u1 = lead;
  if (u1 > u0 + .002) {
    const sx0 = ax + (bx - ax) * u0, sy0 = ay + (by - ay) * u0, ex = ax + (bx - ax) * u1, ey = ay + (by - ay) * u1;
    out += `<path d="M${f1(sx0)} ${f1(sy0)}L${f1(ex)} ${f1(ey)}" stroke="${acc}" stroke-width="${f1(1.4 * s)}" stroke-linecap="round" opacity=".75"/>`;
    // the anchor dot fades as the leader retracts with its plate (no lone dot left in the sky)
    if (pull > .03) out += `<circle cx="${f1(sx0)}" cy="${f1(sy0)}" r="${f1(2.6 * s)}" fill="${acc}" opacity="${Math.min(1, lead * 1.6).toFixed(3)}"/>`;
    if (lead >= .98 && pull > .03) out += `<circle cx="${f1(bx)}" cy="${f1(by)}" r="${f1(2.6 * s)}" fill="${acc}"/>`;
    regLeader(c.id, [sx0, sy0], [ex, ey], lead >= .5 && pull > .03 ? 1 : 0, pull < .97);
  }
  out += `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s.toFixed(4)})">`;
  out += `<rect width="${Wd}" height="${Hd}" rx="2" fill="${PG.surface}" fill-opacity="${(.94 * fill).toFixed(3)}"/>`;
  halves.forEach(d => { out += `<path d="${d}" fill="none" stroke="${acc}" stroke-width="1.2" stroke-linejoin="miter" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="${(1 - edge).toFixed(4)}"/>`; });
  if (words > 0) {
    const eb = `${String(c.n).padStart(2, '0')} / ${String(c.of).padStart(2, '0')}`;
    out += `<g opacity="${words.toFixed(3)}">`;
    out += `<text x="${CP}" y="${CP + 9}" font-family="${FONT.mono}" font-weight="500" font-size="10" letter-spacing="1" fill="${accT}">${eb}</text>`;
    const sx = L.w - CP - 4, sy = CP + 5.5;
    if (typing) out += `<path transform="translate(${sx} ${sy}) rotate(${((c.time * 400) % 360).toFixed(1)})" d="M0 -4.5A4.5 4.5 0 1 1 -4.5 0" fill="none" stroke="${acc}" stroke-width="1.5" stroke-linecap="round"/>`;
    else out += `<path transform="translate(${sx} ${sy})" d="M-4 .2 -1.3 2.9 4 -2.7" fill="none" stroke="${acc}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;
    let left = typed, cl = -1, ctext = '';
    out += `<text font-family="${FONT.sans}" font-size="13" fill="${PG.ink}">`;
    L.lines.forEach((l, j) => { const shown = l.slice(0, Math.max(0, left)); left -= l.length; if (cl < 0 && shown.length < l.length) { cl = j; ctext = shown; } out += `<tspan x="${CP}" y="${L.top + j * 19}">${esc(shown)}</tspan>`; });
    out += `</text>`;
    if (cl < 0) { cl = L.lines.length - 1; ctext = L.lines[cl]; }
    const blink = typing || (doneFor < 1.2 && Math.floor(doneFor * 2.6) % 2 === 0);
    if (blink && words > .5 && since > 0) out += `<rect x="${(CP + measure(ctext, 13, 400, FONT.sans) + 1.5).toFixed(1)}" y="${L.top + cl * 19 - 11}" width="1.6" height="14" rx=".8" fill="${acc}"/>`;
    out += `</g>`;
  }
  out += `</g>`;
  // one box for the plate (its eyebrow is accent text that textOn() keeps at AA on the plate; size 10 x TS >= minText)
  regText({ id: c.id, kind: 'caption', text: c.text, x, y, w, h, size: 13 * s, fg: PG.ink, bg: PG.surface, op: words });
  return { svg: out, box: P.box, rate };
}
