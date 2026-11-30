/* How a GitHub link becomes a diagram you can check: ONE world, opened in place (SCHEMATIC: an office on a tile, not to
 * scale). This is an ANALOGY for real code in the Archie & Anie repository: every prop stands for a function or module
 * and its label names it, the analogy's word first, then the code's name. script.md cites each caption and label with
 * file:line at the commit it was made from.
 *
 * THE MAP OFFICE. A customer hands a repository link in at the COUNTER's slot (app/api/github/route). If the
 * repository holds a file written as its architecture (an Archie file, or Mermaid named architecture), the PLAN RACK
 * (planRepoImport) hands it to the LIGHT TABLE (detectFormat), which traces it onto the MAP TABLE: no drafter, no
 * credit. Otherwise the repository's own words (its architecture notes or README) are pinned up as the JOURNAL BOARD,
 * and the NUMBERING STAMP prints a number in the margin of every line, blank lines included ([L1] [L2] ...); a JOURNAL
 * card beside the board shows the same lines, legible. DESK A's drafting arm (the model) sends PINS, one statement
 * each, citing a line number (each pin's SLIP is the literal statement). The LOUPE on the examiner's lectern
 * (acceptLine) holds each pin's number against the board: no such line, or a blank one, and the pin drops into the
 * BIN; a road that cites a bad line is kept but rolled DASHED (inferred). A map with fewer than two connected towns
 * lights the LAMP and rides the RETURN PIPE back to desk A once, with the examiner's note. Two failures (and, with
 * Claude leading, no answer at all) send the journal across the STREET to DESK B, once. At the end three props carry
 * their real module names and the map is shown as the studio draws it, with one part's Source evidence.
 *
 * What the drafting beats show is the COMPACT path, which leads on staging (MODEL_PROVIDER claude). In production
 * (MODEL_PROVIDER luna, EXTRACTOR unset) Luna's full-graph path leads and the compact path is only its fallback, run
 * without streaming: the frame tag and the street beat's note say so.
 *
 * The demo the pins act out (a 6-line journal, a failing first draft, a repaired second draft with one dashed road, an
 * invented part citing a heading) was run through the real generateCompact and generateWithFallback with a scripted
 * fake model: ../../../demo/run-demo.ts. */
import * as K from 'isometric-explainers/kit';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from 'isometric-explainers/kit';
const { scr, A, clamp, inOut, lerp, f1, col, page, SW } = K;
const pathEl = K.path;
const has = (b: Clock, id: string) => !!b.items[id];
const P = (c: Cam, q: V3) => scr(c, q) as [number, number];
const seg = (t: number, a: number, d: number) => clamp((t - a) / d);
const sm = (t: number, a: number, d: number) => inOut(seg(t, a, d));
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const lerp3 = (a: V3, b: V3, s: number): V3 => [lerp(a[0], b[0], s), lerp(a[1], b[1], s), lerp(a[2], b[2], s)];

/* ================= the world (u, v on the floor, w up; schematic units) ================= */
const T = 8;                                      // the office tile: u, v in [-8, 8]
const TABLE = { u0: 1.6, v0: .4, du: 4.8, dv: 4.4, h: .9 };        // the map table (the studio's live canvas)
const TOP = TABLE.h;
/** where each town sits on the map table; the invented island (ph) stands in open water, clear of every real town */
const TOWN: Record<string, [number, number]> = {
  web: [2.5, 4.0], api: [3.9, 2.8], db: [5.4, 3.9], q: [5.4, 1.5], w: [3.1, 1.25], pay: [5.85, 2.75], ph: [2.3, 2.25], cache: [2.3, 2.25],
  t1: [2.4, 1.6], t2: [3.6, 3.9], t3: [5.6, 2.3], t4: [4.3, 1.1],
};
const townAt = (id: string, dw = 0): V3 => [TOWN[id][0], TOWN[id][1], TOP + dw];
/** the journal board: an upright sheet in the plane v = BV, its face towards +v */
const BV = -5.2, BU0 = -2.8, BU1 = 2.4, BW0 = .6, BW1 = 4.3;
export const JOURNAL = ['# Shop', '', 'Web app sends orders to the API.', 'The API saves orders in Postgres.', 'The API puts jobs on a queue.', 'A Worker takes jobs off the queue.'];
/** the journal as the numbering stamp leaves it, legible: the card beside the board */
const JLINES = JOURNAL.map((s, i) => `L${i + 1}${s ? '  ' + s : ''}`);
const lineW = (i: number) => 3.85 - .55 * (i - 1);                 // line i (1..6) on the board
const CH = .112;                                                   // board units per character
const DESK = { u0: -6.2, v0: -3.4, du: 2.6, dv: 1.6, h: 1.1 };
const LECT = { u0: -1.0, v0: -3.7, du: 1.3, dv: 1.3, h: 1.4 };
const LENS: V3 = [-.35, -3.05, 2.55];
const LENS_R = .72;
const BIN = { u0: 1.6, v0: -3.9, du: 1.2, dv: 1.2, h: 1.0 };
const COUNTER = { u0: -5.2, v0: 4.6, du: 3.0, dv: 1.4, h: 1.2 };
const LIGHT = { u0: -2.4, v0: 1.4, du: 2.4, dv: 2.0, h: .9 };
const RACK_U = -7.5;
const DESKB = { u0: 2.6, v0: -14.4, du: 2.6, dv: 1.6, h: 1.1 };
const LECTB = { u0: 5.6, v0: -13.2, du: 1.2, dv: 1.2, h: 1.4 };
/** points pins travel through */
const DROP: V3 = [-3.75, -2.2, DESK.h + .02], UNDER: V3 = [-.35, -3.05, LECT.h + .02], BINP: V3 = [2.2, -3.3, .35];
/** the lamp's bulb on the lectern */
const BULB: V3 = [LECT.u0 + .15, LECT.v0 + LECT.dv - .15, LECT.h + .75];
/** the return pipe, along the floor from the lectern back to desk A */
const PIPE: V3[] = [[-1.0, -2.6, .9], [-1.25, -2.1, .28], [-3.2, -1.6, .28], [-3.62, -1.75, .7]];
const PIPEB: V3[] = [[5.6, -12.6, .9], [5.3, -12.2, .28], [5.3, -12.4, .28], [5.2, -12.9, .7]];
/** the journal's copy crosses the street: from the board to desk B */
const CROSS: V3[] = [[1.4, -4.9, 1.0], [2.3, -7.4, .8], [2.3, -10.6, .5], [3.6, -12.2, .9], [3.9, -12.9, DESKB.h + .05]];
/** the order slip (the GitHub link) crosses the counter top to its slot */
const SLIP0: V3 = [-4.4, 7.4, COUNTER.h + .02], SLIP1: V3 = [-4.4, 5.3, COUNTER.h + .02];

/** a point along a world polyline (0..1 by length) */
function along(pts: V3[], s: number): V3 {
  const L: number[] = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  const d = clamp(s) * L[L.length - 1]; let i = 1; while (i < L.length - 1 && L[i] < d) i++;
  return lerp3(pts[i - 1], pts[i], clamp((d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1])));
}
/** a hop through the air from a to b, peaking `hgt` above the straight line */
const hop = (a: V3, b: V3, s: number, hgt = 1.2): V3 => { const p = lerp3(a, b, inOut(s)); return [p[0], p[1], p[2] + hgt * Math.sin(Math.PI * clamp(s))]; };

/* ================= the state of the office at a moment (set per beat) ================= */
type Road = { a: string; b: string; draw: number; dashed?: number; ghost?: number; op?: number };
type Pin = { at: V3; op: number };
type WS = {
  lit?: string[];                  // props drawn lit
  towns?: Record<string, number>;  // town id -> 0..1 (grows in)
  roads?: Road[];
  cards?: number;                  // the map as the studio draws it: towns -> component cards (beat 9)
  slip?: number;                   // order slip, 0 on the customer's side .. 1 in the counter's slot (-1 hidden)
  roll?: number;                   // a plan from the rack: 0 in the rack .. 1 on the light table (-1 in the rack)
  lightOn?: number;
  journal?: number;                // the journal's lines on the board
  stamp?: number;                  // the numbering stamp's position: 0 parked above, 1..6 on line n
  press?: number;                  // the stamp pressing (0..1)
  marks?: number;                  // margin numbers printed so far (0..6)
  litLine?: number; litOp?: number;
  pins?: Pin[];
  binned?: number;                 // pins lying in the bin
  arm?: number;                    // the drafting arm's motion (0 idle .. 1 drafting)
  lamp?: number;                   // the lectern's red lamp: the draft failed
  pipe?: number;                   // the capsule in the return pipe (0..1; -1 hidden)
  roller?: number;                 // the dash roller along the Worker-to-queue road (-1 hidden)
  check?: number;                  // the final stamp's check mark on the map table
  stampDrop?: number;              // the final stamp (validateArchitecture) coming down (0..1..0)
  closed?: number;                 // desk A's CLOSED sign
  cross?: number;                  // the journal's copy crossing the street (-1 hidden)
  deskB?: number;                  // desk B at work
  pipeB?: number;                  // desk B's own return pipe (-1 hidden)
  code?: number;                   // the props sink into plain boxes (beat 9)
  phantom?: number;                // the invented island's opacity
  traced?: number;                 // the traced plan (tier 0) on the map table
};
const ROADS_FINAL: Road[] = [{ a: 'web', b: 'api', draw: 1 }, { a: 'api', b: 'db', draw: 1 }, { a: 'api', b: 'q', draw: 1 }, { a: 'w', b: 'q', draw: 1, dashed: 1 }];
const TOWNS_FINAL = { web: 1, api: 1, db: 1, q: 1, w: 1 };
const ROADS_TRACED: Road[] = [{ a: 't1', b: 't2', draw: 1 }, { a: 't2', b: 't3', draw: 1 }, { a: 't3', b: 't4', draw: 1 }, { a: 't1', b: 't4', draw: 1 }];

/* ================= drawing ================= */
const isLit = (ws: WS, id: string) => !!ws.lit?.includes(id);
const st = (ws: WS, id: string) => (isLit(ws, id) ? 'lit' : 'normal');
const box = (o: { u0: number; v0: number; du: number; dv: number; h: number }, w0 = 0) => K.box(o.u0, o.v0, w0, o.du, o.dv, o.h, { top: 'face' });
/** a prop, or the plain box it becomes in the code beat */
function prop(c: Cam, ws: WS, id: string, drawIt: () => string, foot: { u0: number; v0: number; du: number; dv: number }, hgt = 1.0) {
  const k = ws.code ?? 0;
  if (k <= .001) return drawIt();
  const real = k < .999 ? `<g opacity="${(1 - k).toFixed(3)}">${drawIt()}</g>` : '';
  return real + K.em(K.box(foot.u0, foot.v0, 0, foot.du, foot.dv, Math.max(.05, hgt * k), { top: 'face' }), c, 'structure', 'lit', { op: k });
}
/** a pin: a post with its slip (the statement) on top, drawn large enough to follow (schematic size) */
function pinSVG(c: Cam, p: V3, op: number) {
  if (op <= .01) return '';
  return K.em([K.cyl(p[0], p[1], p[2], .17, .62)], c, 'signal', 'lit', { op }) + K.em(K.box(p[0] - .03, p[1] - .05, p[2] + .4, .06, .6, .32, { top: 'face' }), c, 'signal', 'normal', { op });
}
function townSVG(c: Cam, id: string, k: number, cards: number) {
  if (k <= .01) return '';
  const [u, v] = TOWN[id], g = .6 + .4 * k;
  let s = K.em([K.poly(K.ringPts([u, v, TOP + .01], [0, 0, 1], .48 * g, 28).map(K.proj), 'face', 'stroke', 1)], c, 'ground', 'lit', { op: k });
  if (cards < .999) s += K.em(K.box(u - .2 * g, v - .2 * g, TOP, .4 * g, .4 * g, .3 * g, { top: 'face' }), c, 'structure', 'lit', { op: k * (1 - cards) })
    + K.em(K.box(u - .02, v - .19 * g, TOP + .3 * g, .2 * g, .17 * g, .18 * g, { top: 'face' }), c, 'structure', 'lit', { op: k * (1 - cards) });
  if (cards > .001) s += K.em(K.box(u - .42, v - .3, TOP, .84, .6, .16, { top: 'face' }), c, 'signal', 'lit', { op: k * cards });
  return s;
}
/** the invented island: a dashed ghost of a town with a question flag, in open water (it cites nothing) */
function phantomSVG(c: Cam, k: number) {
  if (k <= .01) return '';
  const [u, v] = TOWN.ph, PG = page();
  let s = K.em(K.ghost([K.poly(K.ringPts([u, v, TOP + .01], [0, 0, 1], .5, 28).map(K.proj), 'face', 'stroke', 1)]), c, 'ground', 'lit', { op: k });
  s += K.em(K.ghost(K.box(u - .2, v - .2, TOP, .4, .4, .3, { top: 'face' })), c, 'structure', 'lit', { op: k });
  // the flag: a pole and a pennant with a question mark
  const foot: V3 = [u + .28, v - .28, TOP], tip: V3 = [u + .28, v - .28, TOP + 1.25];
  const ink = K.markOn('structure', col('water', 'face'), 3.2);
  s += pathEl([P(c, foot), P(c, tip)], ink, 2 * SW, { op: k });
  const f0 = P(c, tip), f1p = P(c, [tip[0], tip[1] - 1.0, tip[2] - .25]), f2 = P(c, [tip[0], tip[1], tip[2] - .55]);
  s += `<path d="M${f1(f0[0])} ${f1(f0[1])}L${f1(f1p[0])} ${f1(f1p[1])}L${f1(f2[0])} ${f1(f2[1])}Z" fill="${PG.bg}" fill-opacity="${(.9 * k).toFixed(3)}" stroke="${ink}" stroke-width="${f1(1.6 * SW)}" stroke-dasharray="4 3" opacity="${k.toFixed(3)}"/>`;
  const qx = (f0[0] + f1p[0] + f2[0]) / 3 + 2, qy = (f0[1] + f1p[1] + f2[1]) / 3 - 1, r = .12 * c.k;
  s += `<path d="M${f1(qx - r)} ${f1(qy - r * .9)}a${f1(r)} ${f1(r)} 0 1 1 ${f1(r)} ${f1(r * .9)}v${f1(r * .55)}" fill="none" stroke="${ink}" stroke-width="${f1(2 * SW)}" stroke-linecap="round" opacity="${k.toFixed(3)}"/>`;
  s += `<circle cx="${f1(qx)}" cy="${f1(qy + r * 1.05)}" r="${f1(1.6 * SW)}" fill="${ink}" opacity="${k.toFixed(3)}"/>`;
  K.mark('phantom-flag', ink, k, col('water', 'face'));
  return s;
}
function roadSVG(c: Cam, r: Road, seaCol: string) {
  const op = r.op ?? 1; if (op <= .01 || r.draw <= .01) return '';
  const a = P(c, townAt(r.a, .02)), b = P(c, townAt(r.b, .02)), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d;
  const r0 = .38 * c.k, A0 = [a[0] + ux * r0, a[1] + uy * r0], B0 = [b[0] - ux * r0, b[1] - uy * r0], end = [lerp(A0[0], B0[0], r.draw), lerp(A0[1], B0[1], r.draw)];
  if (r.ghost !== undefined) { if (r.ghost <= .01) return ''; return pathEl([A0, end], page().muted, 1.6 * SW, { dash: '4 6', op: op * r.ghost }); }
  const rc = K.markOn('structure', seaCol, 3.2), dash = (r.dashed ?? 0) > .5 ? '10 9' : undefined;
  K.mark(`road-${r.a}-${r.b}`, rc, op, seaCol);
  return pathEl([A0, end], rc, 3.4 * SW, { dash, op, cap: 'butt' });
}
function mapTableSVG(c: Cam, ws: WS) {
  const k = ws.code ?? 0;
  let s = prop(c, ws, 'table', () => K.em(K.box(TABLE.u0, TABLE.v0, 0, TABLE.du, TABLE.dv, TABLE.h, { top: 'face' }), c, 'structure', st(ws, 'table')), { u0: TABLE.u0, v0: TABLE.v0, du: TABLE.du, dv: TABLE.dv }, TABLE.h);
  // the sheet on the table: a sea the towns stand in
  const m = .25, sea = [[TABLE.u0 + m, TABLE.v0 + m], [TABLE.u0 + TABLE.du - m, TABLE.v0 + m], [TABLE.u0 + TABLE.du - m, TABLE.v0 + TABLE.dv - m], [TABLE.u0 + m, TABLE.v0 + TABLE.dv - m]].map(q => K.proj([q[0], q[1], TOP * Math.max(.05, k < .001 ? 1 : k) + .005]));
  s += K.em([K.poly(sea, 'face', 'stroke', 1)], c, 'water', 'normal');
  const seaCol = col('water', 'face');
  // the traced plan (tier 0): the same kind of map, but drawn in one pass from a file
  const tr = ws.traced ?? 0;
  if (tr > .01) { ['t1', 't2', 't3', 't4'].forEach(id => { s += townSVG(c, id, tr, 0); }); ROADS_TRACED.forEach(r => { s += roadSVG(c, { ...r, op: tr }, seaCol); }); }
  (ws.roads || []).forEach(r => { s += roadSVG(c, r, seaCol); });
  Object.entries(ws.towns || {}).forEach(([id, v]) => { s += townSVG(c, id, v, ws.cards ?? 0); });
  s += phantomSVG(c, ws.phantom ?? 0);
  // the dash roller on the Worker-to-queue road
  const rl = ws.roller ?? -1;
  if (rl >= 0) {
    const p = lerp3(townAt('w'), townAt('q'), lerp(.2, .8, rl)), q: V3 = [p[0], p[1], p[2] + .14];
    s += K.em(K.cylAxis([q[0] - .22, q[1] - .22, q[2]], [q[0] + .22, q[1] + .22, q[2]], .14), c, 'air', 'lit');
    s += pathEl([P(c, q), P(c, [q[0] - .5, q[1] + .3, q[2] + 1.3])], page().ink, 2.2 * SW);
    K.moving('roller', c, [q, [q[0] - .5, q[1] + .3, q[2] + 1.3]]);
  }
  // the final stamp's check mark
  const ck = ws.check ?? 0;
  if (ck > .01 && k < .5) {
    const pts = CHECK.map(d => P(c, [CHECK_AT[0] + d[0], CHECK_AT[1] + d[1], CHECK_AT[2]]));
    const cc = K.markOn('signal', seaCol, 3.2); K.mark('check', cc, ck, seaCol);
    s += pathEl(pts, cc, 4 * SW, { op: ck });
  }
  return s;
}
const CHECK_AT: V3 = [TABLE.u0 + .55, TABLE.v0 + .55, TOP + .02], CHECK = [[0, .25], [.2, .45], [.55, -.05]];
function boardSVG(c: Cam, ws: WS) {
  const j = ws.journal ?? 0;
  let s = prop(c, ws, 'board', () => K.em(K.box(BU0, BV - .2, BW0, BU1 - BU0, .2, BW1 - BW0, { top: 'face' }), c, 'structure', st(ws, 'board'))
    + K.em(K.box(BU0 + .1, BV - .15, 0, .14, .1, BW0, { top: 'face' }), c, 'structure') + K.em(K.box(BU1 - .24, BV - .15, 0, .14, .1, BW0, { top: 'face' }), c, 'structure'), { u0: BU0, v0: BV - .2, du: BU1 - BU0, dv: .2 }, BW1);
  if ((ws.code ?? 0) > .5) return s;
  const v = BV + .01, face = col('structure', 'face'), ink = K.markOn('structure', face, 3.2);
  // the lit line (the one a pin cites)
  const ll = ws.litLine ?? 0, lo = ws.litOp ?? 0;
  if (ll && lo > .01) {
    const w = lineW(ll), u1 = -1.95 + Math.max(6, JOURNAL[ll - 1].length) * CH + .15;
    s += K.em([K.poly([[-2.68, v + .005, w - .24], [u1, v + .005, w - .24], [u1, v + .005, w + .24], [-2.68, v + .005, w + .24]].map(q => K.proj(q as V3)), 'face', 'stroke', 1.2)], c, 'signal', 'lit', { op: lo });
  }
  if (j > .01) {
    // each line drawn as its words (bars as long as the words), line 2 left blank; the journal card beside the
    // board carries the same lines as text
    JOURNAL.forEach((txt, i) => {
      const w = lineW(i + 1); let u = -1.95;
      txt.split(' ').forEach(word => { const L = word.length * CH; if (L > 0) s += pathEl([P(c, [u, v, w]), P(c, [u + L, v, w])], ink, 4.2 * SW, { op: j, cap: 'butt' }); u += L + CH; });
    });
    K.mark('journal', ink, j, face);
  }
  // margin numbers printed by the stamp: a box per line (blank line 2 included)
  const mk = ws.marks ?? 0;
  for (let i = 1; i <= 6; i++) {
    const k = clamp(mk - (i - 1)); if (k <= .01) continue;
    const w = lineW(i), q = [[-2.62, v, w - .17], [-2.18, v, w - .17], [-2.18, v, w + .17], [-2.62, v, w + .17]].map(p => K.proj(p as V3));
    s += K.em([K.poly(q, 'face', 'stroke', 1.2)], c, 'power', 'lit', { op: k });
  }
  // the numbering stamp, on the margin
  const sp = ws.stamp ?? 0, sw = sp >= 1 ? lineW(Math.min(6, sp)) : BW1 + .5, pr = ws.press ?? 0, sv = BV + .05 + .35 * (1 - pr);
  s += K.em(K.box(-2.72, sv, sw - .25, .65, .45, .5, { top: 'face' }), c, 'power', st(ws, 'stamp')) + K.em(K.box(-2.52, sv + .45, sw - .1, .25, .5, .2, { top: 'face' }), c, 'power', 'normal');
  return s;
}
function deskSVG(c: Cam, ws: WS, D: typeof DESK, idDesk: string, armK: number, t: number) {
  let s = prop(c, ws, idDesk, () => K.em(box(D), c, 'structure', st(ws, idDesk)), D, D.h);
  if ((ws.code ?? 0) > .5) return s;
  // the drafting arm: a base, an upright and a jointed boom whose head works over the desk's front corner
  const base: V3 = [D.u0 + .6, D.v0 + .5, D.h], sway = armK * Math.sin(t * 2.6), head: V3 = [D.u0 + D.du - .55 + .15 * sway, D.v0 + D.dv - .35, D.h + .55 + .2 * Math.abs(sway)];
  const elbow: V3 = [base[0] + .1, base[1], D.h + 2.1], on = armK > .05 ? 'lit' : 'normal';
  s += K.em([K.cyl(base[0], base[1], base[2], .26, .22)], c, 'power', on);
  s += K.em(K.tube([[base[0], base[1], base[2] + .2], elbow, head], 9, 'mid'), c, 'power', on);
  s += K.em(K.box(head[0] - .15, head[1] - .15, head[2] - .3, .3, .3, .3, { top: 'face' }), c, 'power', on);
  if (armK > .05) K.moving(idDesk + '-arm', c, [head, elbow, [head[0] + .4, head[1], head[2]]]);
  return s;
}
function lecternSVG(c: Cam, ws: WS, t: number) {
  const PG = page();
  let s = prop(c, ws, 'lect', () => K.em(box(LECT), c, 'structure', st(ws, 'lect')), LECT, LECT.h);
  if ((ws.code ?? 0) > .5) return s;
  // the loupe: a post at the back corner and a lens over the lectern
  const post0: V3 = [LECT.u0 + LECT.du - .2, LECT.v0 + .2, LECT.h], post1: V3 = [post0[0], post0[1], LENS[2] + .1];
  s += K.em(K.tube([post0, post1, [LENS[0] + .55, LENS[1] - .2, LENS[2]]], 6, 'mid'), c, 'structure');
  const lc = P(c, LENS), r = LENS_R * c.k, rimC = isLit(ws, 'lens') ? K.accent('signal') : PG.ink;
  s += `<circle cx="${f1(lc[0])}" cy="${f1(lc[1])}" r="${f1(r)}" fill="${col('air', 'face')}" fill-opacity=".35" stroke="${rimC}" stroke-width="${f1(3.6 * SW)}"/>`;
  // the lamp: off, or lit and ringing when a draft fails
  const lp: V3 = [BULB[0], BULB[1], LECT.h], la = ws.lamp ?? 0;
  s += K.em([K.cyl(lp[0], lp[1], lp[2], .06, .6)], c, 'structure');
  const bp = P(c, BULB), hot = K.markOn('power', PG.bg, 3.6);
  s += `<circle cx="${f1(bp[0])}" cy="${f1(bp[1])}" r="${f1(.24 * c.k)}" fill="${la > .05 ? hot : col('structure', 'face')}" stroke="${PG.ink}" stroke-width="${f1(1.6 * SW)}"/>`;
  if (la > .05) {
    for (let i = 0; i < 2; i++) { const ph = (t * 1.1 + i / 2) % 1; s += `<circle cx="${f1(bp[0])}" cy="${f1(bp[1])}" r="${f1(.28 * c.k + ph * .6 * c.k)}" fill="none" stroke="${hot}" stroke-width="${f1(2.2 * SW)}" opacity="${(la * (1 - ph)).toFixed(3)}"/>`; }
    K.mark('lamp', hot, la, PG.bg); K.moving('lamp', c, [add(BULB, [-.9, -.9, 0]), add(BULB, [.9, .9, 0]), add(BULB, [0, 0, .95]), add(BULB, [0, 0, -.95])]);
  }
  return s;
}
function binSVG(c: Cam, ws: WS, front: boolean) {
  if (!front) return prop(c, ws, 'bin', () => K.em(K.box(BIN.u0, BIN.v0, 0, BIN.du, BIN.dv, BIN.h, { top: 'shade' }), c, 'structure', st(ws, 'bin')), BIN, BIN.h);
  if ((ws.code ?? 0) > .5) return '';
  // the rim drawn again over the pins inside, so they read as in the bin
  const r = [[BIN.u0, BIN.v0 + BIN.dv], [BIN.u0 + BIN.du, BIN.v0 + BIN.dv], [BIN.u0 + BIN.du, BIN.v0]].map(q => P(c, [q[0], q[1], BIN.h]));
  return pathEl(r, page().ink, 1.6 * SW, { op: 1 - (ws.code ?? 0) });
}
function pipeSVG(c: Cam, ws: WS, pts: V3[], capsule: number) {
  if ((ws.code ?? 0) > .5) return '';
  let s = K.em(K.tube(pts, 11, 'mid'), c, 'air', 'normal', { op: 1 - (ws.code ?? 0) });
  if (capsule >= 0) {
    const p = along(pts, capsule), q: V3 = [p[0], p[1], p[2] + .05];
    s += K.em([K.cyl(q[0], q[1], q[2] - .1, .24, .36)], c, 'power', 'lit');
    K.moving('capsule', c, [add(q, [-.4, -.4, 0]), add(q, [.4, .4, .5])]);
  }
  return s;
}
function counterSVG(c: Cam, ws: WS) {
  const PG = page();
  // the counter, its slot for the customer's link on the top, and the window's mark on its front
  let s = prop(c, ws, 'counter', () => K.em(box(COUNTER), c, 'structure', st(ws, 'counter'))
    + pathEl([P(c, [COUNTER.u0 + 1.1, COUNTER.v0 + COUNTER.dv + .005, .85]), P(c, [COUNTER.u0 + 2.0, COUNTER.v0 + COUNTER.dv + .005, .85])], PG.ink, 3.4 * SW)
    + pathEl([P(c, [SLIP1[0] - .5, SLIP1[1], COUNTER.h + .005]), P(c, [SLIP1[0] + .5, SLIP1[1], COUNTER.h + .005])], PG.ink, 3.4 * SW), COUNTER, COUNTER.h);
  if ((ws.code ?? 0) > .5) return s;
  // the order slip (the GitHub link): slides across the counter top and down into the slot
  const sl = ws.slip ?? -1;
  if (sl >= 0 && sl < 1) {
    const p = lerp3(SLIP0, SLIP1, inOut(clamp(sl / .8))), dn = seg(sl, .8, .2);
    s += K.em(K.box(p[0] - .55, p[1] - .4, p[2] - .3 * dn, 1.1, .8, .06, { top: 'face' }), c, 'signal', 'lit', { op: 1 - dn });
    K.moving('slip', c, [add(p, [-.7, -.5, 0]), add(p, [.7, .5, .4])]);
  }
  return s;
}
function rackSVG(c: Cam, ws: WS) {
  let s = prop(c, ws, 'rack', () => K.em(K.box(RACK_U - .15, .6, 0, .3, .2, 2.8, { top: 'face' }), c, 'structure', st(ws, 'rack')) + K.em(K.box(RACK_U - .15, 3.6, 0, .3, .2, 2.8, { top: 'face' }), c, 'structure', st(ws, 'rack')), { u0: RACK_U - .3, v0: .6, du: .6, dv: 3.2 }, 2.8);
  if ((ws.code ?? 0) > .5) return s;
  const rl = ws.roll ?? -1;
  [1.0, 1.65, 2.3].forEach((h, i) => {
    if (i === 1 && rl >= 0) return;
    s += K.em(K.cylAxis([RACK_U, .7, h], [RACK_U, 3.7, h], .24), c, 'water', 'normal');
  });
  if (rl >= 0) {
    const a: V3 = [RACK_U, 2.2, 1.65], b: V3 = [LIGHT.u0 + 1.2, LIGHT.v0 + 1.0, LIGHT.h + .3], p = hop(a, b, rl, .9);
    s += K.em(K.cylAxis([p[0], p[1] - 1.3, p[2]], [p[0], p[1] + 1.3, p[2]], .24), c, 'water', 'lit', { op: 1 - seg(rl, 1, 1) });
    if (rl > 0 && rl < 1) K.moving('roll', c, [[p[0], p[1] - 1.4, p[2]], [p[0], p[1] + 1.4, p[2] + .4]]);
  }
  return s;
}
function lightSVG(c: Cam, ws: WS) {
  return prop(c, ws, 'light', () => K.em(box(LIGHT), c, 'structure', st(ws, 'light'))
    + K.em([K.poly([[LIGHT.u0 + .2, LIGHT.v0 + .2], [LIGHT.u0 + LIGHT.du - .2, LIGHT.v0 + .2], [LIGHT.u0 + LIGHT.du - .2, LIGHT.v0 + LIGHT.dv - .2], [LIGHT.u0 + .2, LIGHT.v0 + LIGHT.dv - .2]].map(q => K.proj([q[0], q[1], LIGHT.h + .005])), 'face', 'stroke', 1)], c, 'air', (ws.lightOn ?? 0) > .5 ? 'lit' : 'normal'), LIGHT, LIGHT.h);
}
function deskBSVG(c: Cam, ws: WS, t: number) {
  let s = K.em(K.stage(1.0, -16.6, 8, -10.8, .6), c, 'ground', 'normal');
  s += pipeSVG(c, ws, PIPEB, ws.pipeB ?? -1);
  s += prop(c, ws, 'lectB', () => K.em(box(LECTB), c, 'structure', st(ws, 'deskB')), LECTB, LECTB.h);
  s += deskSVG(c, ws, DESKB, 'deskB', ws.deskB ?? 0, t);
  return s;
}
function draw(vw: View, t: number) {
  const c = vw.cam, ws: WS = vw.ws || {}, PG = page();
  K.setLOD(c.k);
  let s = '';
  // the far side of the street: desk B's office, then the street
  s += deskBSVG(c, ws, t);
  s += K.em(K.stage(-8, -10.8, 8, -8, .45), c, 'structure', 'normal');
  s += pathEl([P(c, [-7.6, -9.4, .01]), P(c, [7.6, -9.4, .01])], PG.bg, 2.4 * SW, { dash: '18 16', op: .9 });
  // the office tile and its two back walls (a gap in the back-right wall onto the street)
  s += K.em(K.stage(-T, -T, T, T, .7), c, 'ground', 'normal');
  s += K.em(K.box(-T, -T, 0, .25, 2 * T, .8, { top: 'face' }), c, 'structure');
  s += K.em(K.box(-T, -T, 0, 9.4, .25, .8, { top: 'face' }), c, 'structure') + K.em(K.box(3.4, -T, 0, T - 3.4, .25, .8, { top: 'face' }), c, 'structure');
  // back to front
  s += rackSVG(c, ws);
  s += boardSVG(c, ws);
  s += deskSVG(c, ws, DESK, 'desk', ws.arm ?? 0, t);
  // desk A's attempt counter (lit while the draft goes back) and its CLOSED sign
  if ((ws.code ?? 0) < .5) {
    s += K.em(K.box(DESK.u0 + .2, DESK.v0 + 1.0, DESK.h, .5, .4, .35, { top: 'face' }), c, 'signal', isLit(ws, 'attempts') ? 'lit' : 'normal');
    const cl = ws.closed ?? 0;
    if (cl > .01) {
      const u = DESK.u0 + DESK.du + .01, q = [[u, DESK.v0 + .25, .2], [u, DESK.v0 + 1.35, .2], [u, DESK.v0 + 1.35, .9], [u, DESK.v0 + .25, .9]].map(p => K.proj(p as V3));
      s += K.em([K.poly(q, 'face', 'stroke', 1.4)], c, 'power', 'lit', { op: cl });
      const x1 = P(c, [u, DESK.v0 + .45, .3]), x2 = P(c, [u, DESK.v0 + 1.15, .8]), x3 = P(c, [u, DESK.v0 + .45, .8]), x4 = P(c, [u, DESK.v0 + 1.15, .3]);
      s += pathEl([x1, x2], PG.ink, 2.4 * SW, { op: cl }) + pathEl([x3, x4], PG.ink, 2.4 * SW, { op: cl });
    }
  }
  s += pipeSVG(c, ws, PIPE, ws.pipe ?? -1);
  s += lecternSVG(c, ws, t);
  s += binSVG(c, ws, false);
  for (let i = 0; i < Math.round(ws.binned ?? 0); i++) if ((ws.code ?? 0) < .5) s += pinSVG(c, [BINP[0] - .3 + .35 * i, BINP[1] + .2 * (i % 2), BINP[2] + .2], 1);
  s += binSVG(c, ws, true);
  s += lightSVG(c, ws);
  s += counterSVG(c, ws);
  s += mapTableSVG(c, ws);
  // the final stamp (validateArchitecture) comes down on the map table's back corner
  const sd = ws.stampDrop ?? 0;
  if (sd > .01) { const w = TOP + .05 + 2.2 * (1 - sd), u = TABLE.u0 + .3, v = TABLE.v0 + .3; s += K.em(K.box(u, v, w, .8, .8, .5, { top: 'face' }), c, 'signal', 'lit') + K.em(K.box(u + .3, v + .3, w + .5, .2, .2, .9, { top: 'face' }), c, 'signal', 'normal'); K.moving('final-stamp', c, [[u, v, w], [u + .8, v + .8, w + 1.4]]); }
  // the journal's copy crossing the street
  const cr = ws.cross ?? -1;
  if (cr >= 0 && cr < 1) { const p = along(CROSS, cr); s += K.em(K.cylAxis([p[0] - .55, p[1] + .55, p[2]], [p[0] + .55, p[1] - .55, p[2]], .2), c, 'structure', 'lit'); K.moving('journal-copy', c, [add(p, [-.7, .7, 0]), add(p, [.7, -.7, .4])]); }
  // pins in flight or waiting
  (ws.pins || []).forEach(p => { s += pinSVG(c, p.at, p.op); if (p.op > .05) K.moving('pin', c, [p.at, add(p.at, [0, 0, 1.1])]); });
  return s;
}

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const C = {
  /** the whole office, the street and desk B's office (the code beat: the office on the left, the studio's view on the right) */
  wide: () => A(cam(30, [2.0, -2.0, 0], 540, 600), cam(30, [1.0, -2.0, 0], 500, 900)),
  /** the map table, close (the hook) */
  map: () => A(cam(80, [4.0, 2.6, TOP], 660, 560), cam(80, [4.0, 2.6, TOP], 500, 1060)),
  /** the counter, the rack, the light table and the map table (two ways in) */
  front: () => A(cam(55, [-1.68, 1.02, 0], 650, 620), cam(48, [-1.6, 1.6, 0], 500, 880)),
  /** desk A, the board, the lectern, the bin and the map table, close (the drafting beats; the journal card on the right) */
  work: () => A(cam(60, [-.6, -2.0, 0], 601, 575), cam(44, [-.4, -1.0, 0], 500, 1080)),
  /** desk A, the street and desk B */
  street: () => A(cam(46, [.05, -8.55, 0], 590, 560), cam(36, [1.0, -8.0, 0], 500, 1080)),
};
const capR = (anchor: [number, number]): K.CapPlaceLike => ({ anchor, side: 'right', x: 1180 });
const capT = (anchor: [number, number]): K.CapPlaceLike => ({ anchor, band: 'top', shift: 0 });
/** the caption's still anchor per shot: a corner of a prop on the right of the picture (16:9), or above it (9:16) */
const cap = (c: Cam, h: V3, v: V3) => A(capR(P(c, h)), capT(P(c, v)));

/* ================= texts: tags, code labels (case kept), code blocks, the journal card, the studio's view ================= */
const TAGS: Record<string, number> = { fa: 0, ic: 0, sc: 1, wi: 2 };
function tags(b: Clock, t: number) {
  let s = '';
  for (const [id, slot] of Object.entries(TAGS)) if (has(b, id)) { const p = A([K.FR.safe.x0 + 4, 165 + 52 * slot], [K.FR.safe.x0 + 4, 1468 - 56 * slot]); s += K.tagItem(b, id, t, p[0], p[1], 'start'); }
  return s;
}
/** an item that gives its slot to the next one: it fades after `dur` s (each is held at least its reading time) */
const early = (b: Clock, id: string, t: number, dur: number) => (has(b, id) ? 1 - seg(t, b.at(id) + dur, .4) : 0);
/** a label that keeps its case (a function or file name), on a hairline from the part to its plate */
function codeLabel(b: Clock, id: string, t: number, from: number[], to: number[], anchor: 'start' | 'middle' | 'end' = 'start', mul = 1) {
  if (!has(b, id)) return '';
  const op = b.op(id, t) * mul; if (op <= .003) return '';
  const text = b.txt(id), size = 11 * K.FR.TS, h = 22 * K.FR.TS, w = K.monoWidth(text, size, 0) + 2 * 9 * K.FR.TS;
  const [bx, by] = K.clampBox(anchor === 'middle' ? to[0] - w / 2 : anchor === 'end' ? to[0] - w : to[0], to[1] - h / 2, w, h);
  const inX = (x: number) => clamp(x, bx + 6, bx + w - 6), inY = (y: number) => clamp(y, by + 6, by + h - 6);
  const end = from[1] <= by ? [inX(from[0]), by] : from[1] >= by + h ? [inX(from[0]), by + h] : [from[0] < bx ? bx : bx + w, inY(from[1])];
  return K.hair(from, end, op, id) + K.qty(to[0], to[1], text, K.accent(b.acc), { op, anchor, id });
}
/** a code block: lines of mono text on one plate (one text for QA), with an optional hairline from a part */
function codeBlock(b: Clock, id: string, t: number, x: number, y: number, lines: string[], from?: number[], anchor: 'start' | 'end' = 'start', mul = 1, fs = 11) {
  if (!has(b, id)) return '';
  const op = b.op(id, t) * mul; if (op <= .003) return '';
  const PG = page(), size = fs * K.FR.TS, lh = size * 1.32, padX = 9 * K.FR.TS, padY = 6 * K.FR.TS;
  const w = Math.max(...lines.map(l => K.monoWidth(l, size, 0))) + 2 * padX, h = 2 * padY + size + (lines.length - 1) * lh;
  const [x0, y0] = K.clampBox(anchor === 'end' ? x - w : x, y - h / 2, w, h);
  K.regText({ id, kind: 'qty', text: b.txt(id), x: x0, y: y0, w, h, size, fg: PG.ink, bg: PG.surface, op });
  let s = `<g${K.opAttr(op)}><rect x="${f1(x0)}" y="${f1(y0)}" width="${f1(w)}" height="${f1(h)}" rx="2" fill="${PG.surface}" fill-opacity=".97" stroke="${K.accent(b.acc)}" stroke-opacity=".6" stroke-width="${f1(K.FR.TS)}"/>`;
  lines.forEach((l, i) => { s += K.monoText(x0 + padX, y0 + padY + size * .8 + i * lh, l, size, PG.ink, { noReg: true }); });
  s += '</g>';
  if (from) {
    const inX = (xx: number) => clamp(xx, x0 + 6, x0 + w - 6), inY = (yy: number) => clamp(yy, y0 + 6, y0 + h - 6);
    const end = from[1] <= y0 ? [inX(from[0]), y0] : from[1] >= y0 + h ? [inX(from[0]), y0 + h] : [from[0] < x0 ? x0 : x0 + w, inY(from[1])];
    s = K.hair(from, end, op, id) + s;
  }
  return s;
}
/** the journal card: the board's lines as text, numbered as the stamp numbered them, with the cited line outlined
 *  (`lit` 1..6, at `litOp`), on a hairline from the board */
function journalCard(b: Clock, t: number, x: number, y: number, from: number[], lit = 0, litOp = 0) {
  const id = 'jr';
  if (!has(b, id)) return '';
  const op = b.op(id, t); if (op <= .003) return '';
  const PG = page(), size = A(9.5, 9.5) * K.FR.TS, lh = size * 1.36, padX = 8 * K.FR.TS, padY = 6 * K.FR.TS;
  const w = Math.max(...JLINES.map(l => K.monoWidth(l, size, 0))) + 2 * padX, h = 2 * padY + size + (JLINES.length - 1) * lh;
  const [x0, y0] = K.clampBox(x, y - h / 2, w, h);
  K.regText({ id, kind: 'qty', text: b.txt(id), x: x0, y: y0, w, h, size, fg: PG.ink, bg: PG.surface, op });
  let s = `<g${K.opAttr(op)}><rect x="${f1(x0)}" y="${f1(y0)}" width="${f1(w)}" height="${f1(h)}" rx="2" fill="${PG.surface}" fill-opacity=".97" stroke="${K.accent('power')}" stroke-opacity=".7" stroke-width="${f1(K.FR.TS)}"/>`;
  JLINES.forEach((l, i) => {
    const by = y0 + padY + size * .8 + i * lh;
    // the margin number in the stamp's colour (at text contrast on the card), the words in ink
    const num = `L${i + 1}`, nw = K.monoWidth(num, size, 0);
    s += K.monoText(x0 + padX, by, num, size, K.inkTint(K.accent('power'), PG.surface), { noReg: true });
    if (l.length > num.length) s += K.monoText(x0 + padX + nw, by, l.slice(num.length), size, PG.ink, { noReg: true });
  });
  if (lit && litOp > .01) {
    const ry = y0 + padY + (lit - 1) * lh - .18 * size, rc = K.markOn('signal', PG.surface, 3.2);
    s += `<rect x="${f1(x0 + 3)}" y="${f1(ry)}" width="${f1(w - 6)}" height="${f1(lh)}" rx="2" fill="none" stroke="${rc}" stroke-width="${f1(1.3 * K.FR.TS)}" opacity="${litOp.toFixed(3)}"/>`;
    K.mark('journal-lit', rc, litOp * op, PG.surface);
  }
  s += '</g>';
  const end = from[1] <= y0 ? [clamp(from[0], x0 + 6, x0 + w - 6), y0] : from[1] >= y0 + h ? [clamp(from[0], x0 + 6, x0 + w - 6), y0 + h] : [from[0] < x0 ? x0 : x0 + w, clamp(from[1], y0 + 6, y0 + h - 6)];
  return K.hair(from, end, op, id) + s;
}
/** the studio's view of run A's final map: five named cards, three solid connections, one dashed (inferred), drawn
 *  flat as the product's diagram is; each card's name is a text of item `rv` */
const RV_CARDS: Record<string, { n: string; x: number; y: number }> = {
  web: { n: 'Web app', x: 0, y: 0 }, api: { n: 'API', x: 1, y: 0 }, db: { n: 'Postgres', x: 2, y: 0 }, q: { n: 'Queue', x: 1, y: 1 }, w: { n: 'Worker', x: 2, y: 1 },
};
function realView(b: Clock, t: number, x0: number, y0: number) {
  const id = 'rv';
  if (!has(b, id)) return '';
  const op = b.op(id, t); if (op <= .003) return '';
  const PG = page(), size = 9.5 * K.FR.TS, cw = 7.2 * size, ch = 2.1 * size, gx = 2.9 * size, gy = 2.2 * size;
  const box0 = (k: string) => { const q = RV_CARDS[k]; return [x0 + q.x * (cw + gx), y0 + q.y * (ch + gy)]; };
  const ink = PG.ink, lc = K.markOn('structure', PG.bg, 3.2);
  let s = `<g${K.opAttr(op)}>`;
  // connections first: web -> api -> db, api -> q (solid), w -> q (dashed: inferred)
  const mid = (k: string) => { const [x, y] = box0(k); return [x + cw / 2, y + ch / 2]; };
  const edge = (a: string, bb: string, dashed = false) => {
    const A0 = mid(a), B0 = mid(bb), horiz = Math.abs(B0[1] - A0[1]) < 1;
    const p0 = horiz ? [A0[0] + (B0[0] > A0[0] ? cw / 2 : -cw / 2), A0[1]] : [A0[0], A0[1] + ch / 2];
    const p1 = horiz ? [B0[0] - (B0[0] > A0[0] ? cw / 2 : -cw / 2) - (B0[0] > A0[0] ? 4 : -4), B0[1]] : [B0[0], B0[1] - ch / 2 - 4];
    return pathEl([p0, p1], lc, 2.4 * SW, dashed ? { dash: '9 7' } : {}) + K.arrowHead([p1[0] + (horiz ? (B0[0] > A0[0] ? 4 : -4) : 0), p1[1] + (horiz ? 0 : 4)], p0, lc, 9 * SW);
  };
  s += edge('web', 'api') + edge('api', 'db') + edge('api', 'q') + edge('w', 'q', true);
  K.mark('real-edges', lc, op, PG.bg);
  Object.keys(RV_CARDS).forEach(k => {
    const [x, y] = box0(k), lit = k === 'web' && has(b, 'ev') && b.op('ev', t) > .5;
    s += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(cw)}" height="${f1(ch)}" rx="${f1(.3 * size)}" fill="${PG.surface}" stroke="${lit ? K.accent('signal') : K.accent(b.acc)}" stroke-width="${f1((lit ? 1.4 : .9) * K.FR.TS)}"/>`;
    const name = RV_CARDS[k].n;
    s += K.monoText(x + cw / 2, y + ch / 2 + size * .36, name, size, ink, { anchor: 'middle', noReg: true });
    const nw = K.monoWidth(name, size, 0);
    K.regText({ id, kind: 'qty', text: b.txt(id), x: x + cw / 2 - nw / 2, y: y + ch / 2 - size * .5, w: nw, h: size * 1.02, size, fg: ink, bg: PG.surface, op });
  });
  return s + '</g>';
}
const rvSize = () => { const size = 9.5 * K.FR.TS; return { cw: 7.2 * size, ch: 2.1 * size, gx: 2.9 * size, gy: 2.2 * size }; };

/* ================= the story: the office's state, beat by beat ================= */
let TL: Timeline | null = null;
function setup(Tl: Timeline) { TL = Tl; }
const tail = (b: Clock, t: number, d = 1.2) => seg(t, b.b - d, d);           // the last d seconds of a beat
const after = (b: Clock, id: string, t: number, dt = 0, d = 1) => (has(b, id) ? seg(t, b.at(id) + dt, d) : 0);
/** a pin's flight: from the desk to the loupe (a hold there), then to its town on the map table or into the bin */
function flight(t: number, t0: number, to: V3 | 'bin', hold = .8): { at: V3; op: number; phase: number } {
  const a = DROP, u = UNDER;
  if (t < t0) return { at: a, op: seg(t, t0 - .6, .5), phase: 0 };
  const s1 = seg(t, t0, 1.6); if (s1 < 1) return { at: hop(a, u, s1, 1.4), op: 1, phase: 1 };
  const s2 = seg(t, t0 + 1.6 + hold, to === 'bin' ? 1.4 : 1.6);
  if (s2 <= 0) return { at: u, op: 1, phase: 2 };
  if (to === 'bin') { const top: V3 = [BINP[0], BINP[1], BIN.h + .8]; return { at: s2 < .7 ? hop(u, top, s2 / .7, .8) : lerp3(top, BINP, (s2 - .7) / .3), op: 1, phase: s2 < 1 ? 3 : 4 }; }
  return { at: hop(u, to, s2, 1.6), op: 1 - seg(s2, .85, .15), phase: s2 < 1 ? 3 : 4 };
}
const pinTop = (c: Cam, p: { at: V3 }) => P(c, add(p.at, [0, 0, .95]));

/* ================= the layout of the drafting shot (C.work) =================
 * 16:9: the office on the left (x 300-925); on the right, top to bottom: a label slot (S1, y 190), a second slot
 * (S2, y 262), the journal card (y 370-600), a slot under it (S3, y 650) and the caption (anchored on the map table's
 * right corner, y about 800). 9:16: the caption band on top, the office in the middle, the journal card below it. */
const S1 = () => A([1112, 190], [60, 1395]), S2 = () => A([1112, 262], [60, 1465]), S3 = () => A([1112, 652], [60, 1465]);
const JR_AT = () => A([1112, 482], [60, 1180]);
const boardEdge = (c: Cam) => A(P(c, [BU1, BV, 2.6]), P(c, [-.2, BV, BW0]));
const workCap = (c: Cam) => cap(c, [TABLE.u0 + TABLE.du, TABLE.v0, TOP], [.29, -5.3, 4.42]);

/* ================= the beat library (every caption and label is sourced in script.md) ================= */
const FA = { id: 'fa', text: 'THE ANALOGY · SIMPLIFIED', phase: 'reveal' as const, at: .2, until: 'keep' as const };
const SC = { id: 'sc', text: 'COMPACT PATH · STAGING LEAD', phase: 'reveal' as const, at: .3, until: 'keep' as const };
const WI = { id: 'wi', text: 'WHAT IF', phase: 'reveal' as const, at: .3, until: 'keep' as const };
const JR = (at: number, until: 'keep' | 'beat' = 'keep') => ({ id: 'jr', text: JLINES.join(' ').replace(/\s+/g, ' '), at, until });
const view = (c: Cam, ws: WS, over: string, capPl: K.CapPlaceLike): View => ({ level: 'L1', cam: c, ws, over, cap: capPl });
const W_FINAL = { towns: { ...TOWNS_FINAL }, roads: ROADS_FINAL.map(r => ({ ...r })) };

const beats: Record<string, BeatDef> = {
  hook: {
    acc: 'signal',
    text: 'A map can show an island that isn’t there. How does an AI diagram avoid that?',
    short: 'A map can show an island that isn’t there. How does an AI diagram avoid that?',
    shot: C.map, push: .03,
    items: [FA, { id: 'inv', text: 'an invented component', at: 1.0 }],
    view: (b, t) => {
      const c = b.cam(t), flick = .72 + .28 * Math.sin(t * 3.1), out = tail(b, t, 1.4);
      const ws: WS = { towns: Object.fromEntries(Object.keys(TOWNS_FINAL).map(k => [k, 1 - out])), roads: ROADS_FINAL.map(r => ({ ...r, op: 1 - out })), phantom: clamp(flick) * (1 - tail(b, t, 1.6)) };
      const ph = P(c, townAt('ph', .55));
      const over = tags(b, t) + codeLabel(b, 'inv', t, ph, A([ph[0] - 80, ph[1] - 175], [ph[0] - 60, ph[1] + 300]), 'end');
      return view(c, ws, over, cap(c, [TABLE.u0 + TABLE.du, TABLE.v0, TOP], [3.0, 1.0, TOP + 1.6]));
    },
  },
  traced: {
    acc: 'water',
    text: 'First it looks for an Archie or Mermaid architecture file, traced as is: no AI, no credit.',
    short: 'First it looks for an Archie or Mermaid architecture file, traced as is: no AI, no credit.',
    shot: C.front, push: .02,
    items: [FA, { id: 'gl', text: 'your GitHub link', at: .8 }, { id: 'rk', text: 'rack · planRepoImport()', at: 3.8 }, { id: 'dt', text: 'light table · detectFormat()', at: 7.6 }],
    view: (b, t) => {
      const c = b.cam(t);
      const slip = has(b, 'gl') ? seg(t, b.at('gl') + .6, 2.4) : -1, roll = has(b, 'rk') ? seg(t, b.at('rk') + .8, 2.6) : 0, traced = after(b, 'dt', t, .8, 1.4) * (1 - tail(b, t, 1.4));
      const ws: WS = { slip: slip >= 0 && slip < 1 ? slip : -1, roll: roll > 0 ? roll + tail(b, t, 1.4) : -1, lightOn: roll >= 1 ? 1 - tail(b, t, 1.4) : 0, traced, lit: [...(has(b, 'rk') && b.op('rk', t) > .5 ? ['rack'] : []), ...(roll >= 1 ? ['light'] : [])] };
      const sp = P(c, add(lerp3(SLIP0, SLIP1, inOut(clamp(clamp(slip) / .8))), [0, 0, .1])), rk = P(c, [RACK_U, .7, 2.0]), lt = P(c, [LIGHT.u0 + .2, LIGHT.v0 + LIGHT.dv, LIGHT.h]);
      const over = tags(b, t) + codeLabel(b, 'gl', t, sp, A([110, 805], [sp[0], sp[1] + 240]), 'start')
        + codeLabel(b, 'rk', t, rk, A([110, 256], [rk[0], rk[1] - 150]), 'start')
        + codeLabel(b, 'dt', t, lt, A([110, 892], [lt[0], lt[1] + 330]), 'start');
      return view(c, ws, over, cap(c, [TABLE.u0, TABLE.v0, TOP], [0, 0, 4]));
    },
  },
  stamped: {
    acc: 'power',
    text: 'Otherwise it takes the repo’s notes or README and numbers every line.',
    short: 'If nothing is there to trace, it takes the repo’s notes or README and numbers each line.',
    shot: C.work, push: .02,
    items: [FA, { id: 'af', text: 'architectureFromReadme()', at: 1.0 }, JR(8.2)],
    view: (b, t) => {
      const c = b.cam(t), j = seg(t, b.settleEnd, 1.0), s0 = has(b, 'af') ? b.at('af') + 1.0 : b.textAt + 2;
      const k = clamp((t - s0) / 4.8) * 6, line = Math.min(6, Math.floor(k) + 1), inLine = k - Math.floor(k);
      const ws: WS = { journal: j, stamp: t < s0 || k >= 6 ? 0 : line, press: k > 0 && k < 6 ? Math.sin(Math.PI * clamp(inLine / .6)) : 0, marks: k < 6 ? Math.floor(k) + (inLine > .35 ? 1 : 0) : 6, lit: has(b, 'af') && b.op('af', t) > .5 ? ['board'] : [] };
      if (k > 0 && k < 6) K.moving('stamp', c, [[-2.8, BV, lineW(line) - .4], [-2.0, BV + .9, lineW(line) + .6]]);
      const bd = A(P(c, [BU0 + .3, BV, BW1]), P(c, [BU0, BV, BW0 + .2]));
      const over = tags(b, t) + codeLabel(b, 'af', t, bd, A(S1(), [bd[0], bd[1] + 230]), 'start')
        + journalCard(b, t, JR_AT()[0], JR_AT()[1], boardEdge(c));
      return view(c, ws, over, workCap(c));
    },
  },
  towns: {
    acc: 'signal',
    text: 'An AI drafter sends parts, each citing a line. One citing no real line is binned.',
    short: 'An AI drafter sends parts, each citing a line. One citing no real line is binned.',
    shot: C.work, holdCam: true, push: 0,
    items: [FA, SC, JR(0),
      { id: 'sl', text: 'concept web "Web app" ev=L3', at: .8 }, { id: 'al', text: 'loupe · acceptLine()', at: 4.4 },
      { id: 'c2', text: 'concept cache "Cache" ev=L40', at: 8.4 }, { id: 'nl', text: 'L40: no such line', at: 11.0 },
      { id: 'c3', text: 'concept api "API"', at: 14.1 }, { id: 'n3', text: 'no line cited', at: 16.7 }],
    view: (b, t) => {
      const c = b.cam(t);
      const t1 = has(b, 'sl') ? b.at('sl') + 1.0 : b.textAt + 2, t2 = has(b, 'c2') ? b.at('c2') + 1.0 : t1 + 6, t3 = has(b, 'c3') ? b.at('c3') + 1.0 : t2 + 6;
      const p1 = flight(t, t1, townAt('web', .02), 1.0), p2 = flight(t, t2, 'bin', 1.0), p3 = flight(t, t3, 'bin', 1.0);
      const webK = seg(t, t1 + 1.6 + 1.0 + 1.3, .6);
      const under = (p: { phase: number }) => p.phase === 2;
      const ws: WS = { journal: 1, marks: 6, pins: [p1, p2, p3].filter(p => p.phase < 4 && p.op > .01).map(p => ({ at: p.at, op: p.op })), binned: (p2.phase >= 4 ? 1 : 0) + (p3.phase >= 4 ? 1 : 0), towns: { web: webK },
        arm: Math.max(seg(t, t1 - 1.2, .6) * (1 - seg(t, t1 + .4, .6)), seg(t, t2 - 1.2, .6) * (1 - seg(t, t2 + .4, .6)), seg(t, t3 - 1.2, .6) * (1 - seg(t, t3 + .4, .6))),
        litLine: 3, litOp: under(p1) ? 1 : p1.phase === 3 ? .5 : 0, lamp: (under(p2) || p2.phase === 3 || under(p3) || p3.phase === 3) ? 1 : 0,
        lit: [...(under(p1) || under(p2) || under(p3) ? ['lens'] : []), ...(p2.phase >= 3 ? ['bin'] : [])] };
      const lens = P(c, [LENS[0] - .5, LENS[1] - .5, LENS[2] + .25]), bulb = P(c, BULB);
      const over = tags(b, t)
        + codeLabel(b, 'sl', t, A(pinTop(c, p1), P(c, add(DROP, [0, 0, .75]))), A(S1(), [940, 1330]), A<'start' | 'end'>('start', 'end'), early(b, 'sl', t, 5.2))
        + codeLabel(b, 'al', t, lens, A(S2(), [940, 1190]), A<'start' | 'end'>('start', 'end'))
        + codeLabel(b, 'c2', t, pinTop(c, p2), S1(), 'start', early(b, 'c2', t, 5.2))
        + codeLabel(b, 'nl', t, bulb, S3(), 'start', early(b, 'nl', t, 5.2))
        + codeLabel(b, 'c3', t, pinTop(c, p3), S1(), 'start')
        + codeLabel(b, 'n3', t, bulb, S3(), 'start')
        + journalCard(b, t, JR_AT()[0], JR_AT()[1], boardEdge(c), 3, under(p1) ? 1 : p1.phase === 3 ? .6 : 0);
      return view(c, ws, over, workCap(c));
    },
  },
  back: {
    acc: 'power',
    text: 'With one town and no road, the draft fails. It goes back once, with a note.',
    short: 'With one town and no road, the draft fails. It goes back once, with a note.',
    shot: C.work, holdCam: true, push: .015,
    items: [FA, SC, JR(0), { id: 'er', text: 'fewer than two grounded components with a connection', at: 1.0 }, { id: 'rp', text: 'return pipe', at: 3.6 }],
    view: (b, t) => {
      const c = b.cam(t), g = seg(t, b.settleEnd, .8) * (1 - (has(b, 'er') ? seg(t, b.at('er') - .2, 1.0) : 0));
      const tube = has(b, 'rp') ? seg(t, b.at('rp') + .8, 3.0) : 0;
      const ws: WS = { journal: 1, marks: 6, binned: 2, towns: { web: 1 }, roads: [{ a: 'web', b: 'cache', draw: 1, ghost: g }, { a: 'web', b: 'api', draw: 1, ghost: g }],
        lamp: has(b, 'er') ? after(b, 'er', t, -.4, .3) * (1 - tail(b, t, 1.0)) : 0, pipe: tube > 0 && tube < 1 ? tube : -1, lit: tube >= 1 ? ['attempts'] : [], arm: seg(t, b.b - 1.6, .4) };
      const bulb = P(c, BULB), pipeP = P(c, along(PIPE, .62));
      const over = tags(b, t) + codeBlock(b, 'er', t, A(S1()[0], 60), A(S1()[1] + 32, 1180), ['fewer than two grounded', 'components with a connection'], bulb)
        + codeLabel(b, 'rp', t, pipeP, S3(), 'start')
        + journalCard(b, t, JR_AT()[0], JR_AT()[1], boardEdge(c));
      return view(c, ws, over, workCap(c));
    },
  },
  dashed: {
    acc: 'air',
    text: 'The second draft passes. A road citing the blank line stays, but drawn dashed.',
    short: 'The second draft passes. A road citing the blank line stays, but drawn dashed.',
    shot: C.work, holdCam: true, push: 0,
    items: [FA, SC, JR(0), { id: 'sr', text: 'rel w -> q ev=L2', at: 5.4 }, { id: 'inf', text: 'dash roller · inferred: true', at: 9.2 }, { id: 'va', text: 'final stamp · validateArchitecture()', at: 11.0 }],
    view: (b, t) => {
      const c = b.cam(t), t0 = b.typedAt + .3;
      // the repaired draft's parts pass the loupe one a second; then the whole map replaces the first one
      const pins: Pin[] = []; for (let i = 0; i < 4; i++) { const f = flight(t, t0 + .85 * i, UNDER, .2); if (f.phase < 3) pins.push({ at: f.at, op: f.op }); }
      const swap = seg(t, t0 + 4.3, .7);
      // the road that cites the blank line: its own pin, then the roller
      const tr = has(b, 'sr') ? b.at('sr') + 1.0 : t0 + 8, pr = flight(t, tr, lerp3(townAt('w', .02), townAt('q', .02), .5), 1.2);
      if (pr.phase < 4 && pr.op > .01) pins.push({ at: pr.at, op: pr.op });
      const roll = has(b, 'inf') ? seg(t, b.at('inf') + .6, 1.6) : 0;
      const ws: WS = { journal: 1, marks: 6, binned: 2, pins, arm: Math.max(seg(t, t0 - 1.2, .6) * (1 - seg(t, t0 + 2.8, .6)), seg(t, tr - 1.2, .6) * (1 - seg(t, tr + .4, .6))),
        towns: { web: 1, api: swap, db: swap, q: swap, w: swap }, roads: ROADS_FINAL.map(r => ({ ...r, op: r.dashed ? (pr.phase >= 4 ? 1 : 0) : swap, dashed: r.dashed ? (roll >= .5 ? 1 : 0) : 0 })),
        roller: roll > 0 && roll < 1 ? roll : -1, litLine: 2, litOp: pr.phase === 2 || pr.phase === 3 || roll > 0 ? 1 - tail(b, t, 1.0) : 0, lit: pr.phase === 2 ? ['lens'] : [],
        stampDrop: has(b, 'va') ? Math.sin(Math.PI * seg(t, b.at('va') + .8, 1.4)) : 0, check: has(b, 'va') ? seg(t, b.at('va') + 1.5, .4) : 0 };
      const wq = P(c, lerp3(townAt('w', .1), townAt('q', .1), .5)), ck = P(c, add(CHECK_AT, [.2, .2, 0]));
      const jrLit = pr.phase === 2 || pr.phase === 3 || roll > 0 ? 1 - tail(b, t, 1.0) : 0;
      const over = tags(b, t) + codeLabel(b, 'sr', t, pinTop(c, pr), S1(), 'start', early(b, 'sr', t, 5.2))
        + codeLabel(b, 'inf', t, wq, A(S3(), [wq[0], wq[1] + 120]), 'start')
        + codeLabel(b, 'va', t, ck, A(S2(), [60, 812]), 'start')
        + journalCard(b, t, JR_AT()[0], JR_AT()[1], boardEdge(c), 2, jrLit);
      return view(c, ws, over, workCap(c));
    },
  },
  limit: {
    acc: 'signal',
    text: 'The loupe checks that a cited line is real, not that the line names the part.',
    short: 'The loupe checks that a cited line is real, not that the line names the part.',
    shot: C.work, holdCam: true, push: .02,
    items: [FA, SC, WI, JR(0, 'beat'), { id: 'pl', text: 'concept pay "Payments" ev=L1', at: .8 }, { id: 'ck', text: 'LINE EXISTS: YES. NOT BLANK: YES. NAMES IT: NOT CHECKED.', at: 8.4 }],
    view: (b, t) => {
      const c = b.cam(t), t1 = has(b, 'pl') ? b.at('pl') + 1.0 : b.textAt + 2, p = flight(t, t1, townAt('pay', .02), 1.4);
      const payK = seg(t, t1 + 1.6 + 1.4 + 1.3, .6) * (1 - tail(b, t, 1.2));
      // line 1 lights when the pin reaches the loupe and stays lit while the checklist is up
      const l1 = p.phase >= 2 ? 1 - tail(b, t, 1.2) : 0;
      const ws: WS = { journal: 1, marks: 6, binned: 2, check: 1, pins: p.phase < 4 ? [{ at: p.at, op: p.op }] : [], arm: seg(t, t1 - 1.2, .6) * (1 - seg(t, t1 + .2, .6)),
        litLine: 1, litOp: l1, lit: p.phase === 2 ? ['lens'] : [],
        towns: { ...TOWNS_FINAL, pay: payK }, roads: [...ROADS_FINAL, { a: 'api', b: 'pay', draw: payK, op: payK }] };
      const lens = P(c, [LENS[0] - .5, LENS[1] - .5, LENS[2] + .25]);
      const over = tags(b, t) + codeLabel(b, 'pl', t, pinTop(c, p), S1(), 'start', early(b, 'pl', t, 5.2))
        + codeBlock(b, 'ck', t, A(S1()[0], 615), A(S1()[1] + 56, 1397), A(['LINE EXISTS:  YES', 'NOT BLANK:    YES', 'NAMES IT:     NOT CHECKED'], ['LINE EXISTS: YES', 'NOT BLANK:   YES', 'NAMES IT:', '  NOT CHECKED']), lens, 'start', 1, A(11, 9))
        + journalCard(b, t, JR_AT()[0], JR_AT()[1], boardEdge(c), 1, l1);
      return view(c, ws, over, workCap(c));
    },
  },
  across: {
    acc: 'air',
    text: 'Two failures send it across the street, once. With Claude leading, so does no answer.',
    short: 'Two failures send it across the street, once. With Claude leading, so does no answer.',
    shot: C.street, push: .02,
    items: [FA, SC, WI, { id: 'pu', text: 'CLOSED · ProviderUnavailable', at: 1.0 }, { id: 'pr', text: 'production: Luna full graph, then compact', at: 4.4 }],
    view: (b, t) => {
      const c = b.cam(t), cr = has(b, 'pu') ? seg(t, b.at('pu') + 1.0, 3.6) : 0, wB = has(b, 'pu') ? seg(t, b.at('pu') + 4.6, .6) : 0, pb = has(b, 'pr') ? seg(t, b.at('pr') + .8, 2.4) : 0;
      const ws: WS = { journal: 1, marks: 6, binned: 2, closed: seg(t, b.settleEnd, .6), cross: cr > 0 && cr < 1 ? cr : -1, deskB: wB * (1 - tail(b, t, 1.0)), pipeB: pb > 0 && pb < 1 ? pb : -1, lit: wB > .5 ? ['deskB'] : [] };
      const sign = P(c, [DESK.u0 + DESK.du, DESK.v0 + .8, .55]);
      const over = tags(b, t) + codeLabel(b, 'pu', t, sign, A([600, 310], [sign[0], sign[1] + 170]), 'start')
        + (has(b, 'pr') ? K.noteItem(b, 'pr', t, A(1818, 60), A(722, 1310), A<'start' | 'end'>('end', 'start')) : '');
      return view(c, ws, over, cap(c, [LECTB.u0 + LECTB.du, LECTB.v0, LECTB.h], [3, -10, 5]));
    },
  },
  code: {
    acc: 'structure',
    text: 'The model only writes text; code checks each line and draws the map.',
    short: 'The model only writes text; code checks each line and draws the map.',
    shot: C.wide, push: .03,
    items: [{ id: 'm2', text: 'app/api/github/route', at: 1.0 }, { id: 'm1', text: 'lib/architecture/generate-compact', at: 2.5 }, { id: 'm4', text: 'lib/architecture/provider', at: 4.0 },
      { id: 'rv', text: 'Web app API Postgres Queue Worker', at: 6.4, until: 'beat' as const }, { id: 'ev', text: 'Source evidence: Web app sends orders to the API.', at: 8.6, until: 'beat' as const }],
    view: (b, t) => {
      const c = b.cam(t), k = sm(t, b.settleEnd, 2.0);
      const ws: WS = { ...W_FINAL, code: k, cards: k, journal: 1, marks: 6 };
      const rack = P(c, [RACK_U - .3, 2.2, 2.8]), lect = P(c, [LECT.u0 + LECT.du, LECT.v0 + LECT.dv, LECT.h]), dB = P(c, [DESKB.u0 + DESKB.du, DESKB.v0 + DESKB.dv, DESKB.h]);
      const { cw, ch, gx, gy } = rvSize(), RX = A(1135, 70), RY = A(300, 1225), web: number[] = A([RX + cw / 2, RY], [RX + cw / 2, RY + ch]);
            const over = tags(b, t) + codeLabel(b, 'm2', t, rack, A([110, 930], [70, 1440]), 'start')
        + codeLabel(b, 'm1', t, lect, A([110, 200], [70, 640]), 'start')
        + codeLabel(b, 'm4', t, dB, A([640, 284], [400, 700]), 'start')
        + realView(b, t, RX, RY)
                + codeBlock(b, 'ev', t, A(RX, 70), A(RY - 85, 1480), ['Source evidence:', 'Web app sends orders to the API.'], web, 'start', 1, 9.5);
      void gx; void gy;
      return view(c, ws, over, cap(c, [TABLE.u0 + TABLE.du, TABLE.v0, TOP], [2, -2, 6]));
    },
  },
  hold: {
    acc: 'structure', text: '', shot: C.wide, holdCam: true,
    view: (b, t) => ({ level: 'L1', cam: b.cam(t), ws: { ...W_FINAL, code: A(1, 0), cards: A(1, 0), journal: 1, marks: 6 }, over: tags(b, t) }), // the short has no code beat: it ends on the office
  },
};
void TL;

const world: K.World = { slug: 'map-office', title: 'How a GitHub link becomes a diagram you can *check*', beats, draw, setup };
export default world;
