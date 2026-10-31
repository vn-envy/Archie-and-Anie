/* How a giant pumpkin gets so heavy: ONE world, opened in place, and its beat library (SCHEMATIC, NOT TO SCALE).
 * Level L1: a patch of soil (1 u = 1 m) with one giant pumpkin plant: the ROOTS in the soil's cut face, the main VINE
 * running across the patch, its big leaves held up on stalks, and ONE fruit on a short stalk off the vine. Water climbs
 * from the roots along the vine (the xylem); the leaves turn sunlight, water and carbon dioxide into sugar, and the
 * phloem carries it along the vine into the fruit. A magnifier opens the vine's cross-section (xylem and phloem), the
 * phloem's pressure flow from leaf to fruit, and the comparisons behind a giant: the same sugar from the leaves, more
 * phloem in the stalks. Every motion is a pure function of the beat clock; every number on screen is an item's or a
 * caption's text (script.md sources each). */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A, clamp, inOut, lerp, f1, col, live, accent, page } = K;
const pathEl = K.path;
const has = (b: Clock, id: string) => !!b.items[id];
const frac = (x: number) => ((x % 1) + 1) % 1;

/* ================= the world (1 u = 1 m) ================= */
const FLD = { u0: -4.5, u1: 2.8, v0: -3.1, v1: 3.2 };              // the patch
const DEPTH = .8;                                                  // the soil's cut face
/** the main vine, from the crown (where the root comes up) across the patch; the fruit's stalk leaves it at NODE */
const VINE: V3[] = [[-3.7, 3.0, .07], [-3.0, 1.9, .08], [-2.1, 1.1, .08], [-1.1, .45, .08], [-.2, .1, .09], [.1, -1.5, .08], [1.1, -2.4, .08], [1.9, -2.9, .07]];
/** a side vine running forward off the main vine (its own leaf) */
const SIDE: V3[] = [[-1.1, .45, .08], [-.9, 1.5, .07], [-.6, 2.5, .06]];
const NODE = 4;
/** the fruit: centre (u, v), half-width and half-height (about 1.8 m across, 1.2 m tall) */
const PC = [1.6, .3], PR = .9, PH = .58;
/** the leaves: the vine node they grow from, their centre, size, and whether they stand behind the vine */
type Leaf = { n: number; c: V3; r: number; back: boolean; via?: V3[] };
const LEAVES: Leaf[] = [
  { n: 1, c: [-3.7, 1.15, .6], r: .6, back: true },
  { n: 2, c: [-2.75, .25, .65], r: .62, back: true },
  { n: 3, c: [-1.65, -.55, .6], r: .6, back: true },
  { n: 5, c: [-.35, -2.3, .62], r: .62, back: true },
  { n: 6, c: [.75, -3.0, .58], r: .55, back: true },
  { n: 2, c: [-1.75, 2.05, .5], r: .56, back: false },
  { n: 3, c: [-.05, 1.8, .5], r: .5, back: false, via: [[-.78, 2.05, .065], SIDE[1]] },
  { n: 6, c: [1.95, -1.45, .5], r: .55, back: false },
  { n: 7, c: [2.35, -2.5, .5], r: .48, back: false },
];
/** the node a leaf's stalk grows from (on the main vine, or on the side vine) */
const nodeOf = (L: Leaf): V3 => L.via ? L.via[0] : VINE[L.n];
/** two young fruits the grower removes (the 'one fruit' beat), and the leaves that feed them */
const SMALL: V3[] = [[-2.35, 1.55, .15], [1.4, -1.95, .15]];
const SMALL_FED = [0, 7];
/** the roots in the soil's cut face (v = FLD.v1): [u, w] polylines from the crown */
const RU = -3.7, ROOTS: number[][][] = [
  [[RU, 0], [RU - .05, -.35], [RU + .1, -.7]],
  [[RU - .02, -.15], [RU - .45, -.3], [RU - .75, -.38]],
  [[RU, -.25], [RU + .6, -.42], [RU + 1.1, -.5]],
  [[RU - .05, -.45], [RU - .4, -.62]],
  [[RU + .05, -.5], [RU + .5, -.66]],
];
const rootPt = (p: number[]): V3 => [p[0], FLD.v1, p[1]];

type WS = { lit?: string; g?: number; water?: number; sugar?: number; sun?: number; co2?: number; small?: number; smallSugar?: number };

/** the fruit's stalk: from the vine node, arching up to the top of the fruit (scale g) */
const attach = (g: number): V3 => [PC[0], PC[1], PH * g * 2];
function stalkPts(g: number): V3[] {
  const n = VINE[NODE], a = attach(g), m = (s: number, up: number): V3 => [lerp(n[0], a[0], s), lerp(n[1], a[1], s), lerp(n[2], a[2], s) + up];
  return [n, m(.35, .4), m(.7, .36), m(.9, .2), [a[0], a[1], a[2] + .06]];
}
/** the vine between two nodes, in order from i to j */
const vineBetween = (i: number, j: number): V3[] => i <= j ? VINE.slice(i, j + 1) : VINE.slice(j, i + 1).reverse();
/** where a leaf's petiole meets its blade (the blade's notch, toward the node) */
function leafBase(L: Leaf): V3 {
  const n = nodeOf(L), d = [n[0] - L.c[0], n[1] - L.c[1]], l = Math.hypot(d[0], d[1]);
  return [L.c[0] + d[0] / l * L.r * .55, L.c[1] + d[1] / l * L.r * .55, L.c[2] - .04];
}
/** the sugar's path from a leaf to the fruit; the water's path from a root tip to the fruit */
const sugarPath = (L: Leaf, g: number): V3[] => [L.c, leafBase(L), ...(L.via || []), VINE[L.n], ...vineBetween(L.n, NODE).slice(1), ...stalkPts(g).slice(1)];
const waterPath = (r: number[][], g: number): V3[] => [...r.slice().reverse().map(rootPt), [RU, FLD.v1, 0], ...VINE.slice(0, NODE + 1), ...stalkPts(g).slice(1)];

/** a lobed leaf blade around its centre, in a plane tipped toward the viewer, swaying gently */
function leafPts(L: Leaf, t: number, sc = 1): V3[] {
  const n = nodeOf(L), dir = Math.atan2(L.c[1] - n[1], L.c[0] - n[0]), sway = .07 * Math.sin(t * .9 + L.c[0] * 1.7);
  const e1: V3 = [Math.cos(dir), Math.sin(dir), .22 + sway], e2: V3 = [-Math.sin(dir), Math.cos(dir), .1 - sway * .6], r = L.r * sc;
  const pts: V3[] = [];
  for (let i = 0; i < 60; i++) {
    const th = 2 * Math.PI * i / 60, notch = 1 - .55 * Math.exp(-(((th - Math.PI + 2 * Math.PI) % (2 * Math.PI) - Math.PI) ** 2) / .06);
    const rr = r * (.8 + .2 * Math.cos(5 * th)) * notch;
    pts.push([L.c[0] + rr * (Math.cos(th) * e1[0] + Math.sin(th) * e2[0]), L.c[1] + rr * (Math.cos(th) * e1[1] + Math.sin(th) * e2[1]), L.c[2] + rr * (Math.cos(th) * e1[2] + Math.sin(th) * e2[2])]);
  }
  return pts;
}
function leaf(c: Cam, L: Leaf, t: number, lit: boolean) {
  const S = (q: V3) => scr(c, q), st = lit ? 'lit' : 'normal', b = leafBase(L), pts = leafPts(L, t);
  const n = nodeOf(L);
  let s = K.em(K.tube([n, [lerp(n[0], b[0], .5), lerp(n[1], b[1], .5), L.c[2] * .75], b], Math.max(2.5, c.k * .035), 'mid', 1.2), c, 'ground', st);
  s += K.em([K.poly(pts.map(K.proj), 'face', 'stroke', 1.5)], c, 'ground', st);
  // the veins: from the base out to the five lobes
  for (let k = 0; k < 5; k++) { const tip = pts[(k * 12) % 60]; s += pathEl([S(b), S([lerp(b[0], tip[0], .85), lerp(b[1], tip[1], .85), lerp(b[2], tip[2], .85)])], col('ground', 'stroke'), 1.1, { op: .6 }); }
  return s;
}
/** the pumpkin: a squat ribbed body (scale g), the ribs drawn on its visible side */
function pumpkin(c: Cam, g: number, lit: boolean) {
  const cc: V3 = [PC[0], PC[1], PH * g], a = PR * g, h = PH * g;
  let s = K.em([K.convex(K.ellipsoidPts(cc, [a, 0, 0], [0, a, 0], [0, 0, h], undefined, 28), 'mid', 'stroke', 1.7)], c, 'power', lit ? 'lit' : 'normal');
  for (let k = 0; k < 16; k++) {
    const ph = 2 * Math.PI * k / 16, pts: number[][] = [];
    for (let i = 2; i < 30; i++) {
      const th = Math.PI * i / 30, q: V3 = [cc[0] + a * Math.sin(th) * Math.cos(ph), cc[1] + a * Math.sin(th) * Math.sin(ph), cc[2] + h * Math.cos(th)];
      const n = [(q[0] - cc[0]) / (a * a), (q[1] - cc[1]) / (a * a), (q[2] - cc[2]) / (h * h)];
      if (n[0] + n[1] + n[2] > .2 * Math.hypot(n[0], n[1], n[2])) pts.push(scr(c, q));
    }
    if (pts.length > 1) s += pathEl(pts, col('power', 'stroke'), 1.4, { op: .55 });
  }
  return s;
}
function smallFruit(c: Cam, q: V3, op: number) {
  if (op <= .01) return '';
  const r = .16 * (.4 + .6 * op);
  return `<g opacity="${op.toFixed(3)}">${K.em([K.convex(K.ellipsoidPts([q[0], q[1], r * .8], [r, 0, 0], [0, r, 0], [0, 0, r * .8], undefined, 14), 'mid', 'stroke', 1.4)], c, 'power')}</g>`;
}

function patch(c: Cam, t: number, ws: WS) {
  const S = (q: V3) => scr(c, q), g = ws.g ?? 1, lit = ws.lit || '';
  let s = K.em(K.stage(FLD.u0, FLD.v0, FLD.u1, FLD.v1, DEPTH), c, 'ground');
  // the roots in the cut face
  for (const r of ROOTS) s += pathEl(r.map(p => S(rootPt(p))), lit === 'roots' ? accent('ground') : col('ground', 'stroke'), lit === 'roots' ? 3.2 : 2.4);
  s += pathEl([S([RU, VINE[0][1], .07]), S([RU, FLD.v1, 0])], col('ground', 'stroke'), 3);
  // the leaves behind the vine, the vine, the young fruits, the leaves in front
  for (const L of LEAVES) if (L.back) s += leaf(c, L, t, lit === 'leaves');
  s += K.em(K.tube(VINE, Math.max(3, c.k * .07), 'mid', 1.3), c, 'ground', lit === 'vine' ? 'lit' : 'normal');
  s += K.em(K.tube(SIDE, Math.max(2.5, c.k * .05), 'mid', 1.2), c, 'ground', lit === 'vine' ? 'lit' : 'normal');
  for (let i = 0; i < SMALL.length; i++) s += smallFruit(c, SMALL[i], ws.small ?? 0);
  for (const L of LEAVES) if (!L.back) s += leaf(c, L, t, lit === 'leaves');
  // the fruit, then its stalk over the top of it
  s += pumpkin(c, g, lit === 'fruit');
  s += K.em(K.tube(stalkPts(g), Math.max(3, c.k * .075), 'mid', 1.3), c, 'ground', lit === 'vine' || lit === 'stalk' ? 'lit' : 'normal');
  return s;
}
/** comets riding a path (world points), in the role's colour that keeps 3:1 on the vine they ride */
function comets(c: Cam, pts: V3[], phase: number, role: string, op: number, n: number, len: number, spacing: number) {
  if (op <= .003 || pts.length < 2) return '';
  const on = col('ground', 'mid'), colr = K.markOn(role, on, 3.6);
  K.mark('comets:' + role, colr, op, on);
  const acc = [0]; let L = 0;
  for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); acc.push(L); }
  const atD = (d: number) => { for (let i = 1; i < acc.length; i++) if (d <= acc[i]) { const f = (d - acc[i - 1]) / ((acc[i] - acc[i - 1]) || 1); return scr(c, [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f), lerp(pts[i - 1][2], pts[i][2], f)]); } return scr(c, pts[pts.length - 1]); };
  const cyc = Math.max(L, spacing * n), fade = L * .08;
  let out = '';
  for (let k = 0; k < n; k++) {
    const d = ((phase + k * cyc / n) % cyc + cyc) % cyc;
    if (d > L) continue;
    const f = clamp(d / fade) * clamp((L - d) / fade); if (f <= 0) continue;
    const a = atD(Math.max(0, d - len)), b = atD(d);
    out += `<path d="M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}" stroke="${colr}" stroke-width="${f1(2.6 * K.SW)}" stroke-linecap="round"${K.opAttr(Math.min(1, op) * f)}/>`;
  }
  return out;
}
/** the live things: sunlight on the leaves, carbon dioxide drifting in, water and sugar riding the vine */
function flows(c: Cam, t: number, ws: WS) {
  const g = ws.g ?? 1;
  let s = '';
  if ((ws.sun ?? 0) > .01) {
    s += K.rays(c, LEAVES.map(L => [[L.c[0] - .5, L.c[1] - .1, L.c[2] + 1.35], L.c]), t, { op: ws.sun, w: 1.6, on: page().bg });
  }
  if ((ws.co2 ?? 0) > .01) {
    const paths = LEAVES.slice(0, 6).flatMap((L, i) => [0, 1, 2].map(j => [scr(c, [L.c[0] + .5 - .3 * j, L.c[1] - .7 + .2 * j, L.c[2] + .8]), scr(c, L.c)]));
    s += K.particles(paths, t, { role: 'air', op: ws.co2, r: Math.max(3, c.k * .03), speed: .3, seed: .2 });
  }
  if ((ws.water ?? 0) > .01) {
    ROOTS.slice(0, 3).forEach((r, i) => { s += comets(c, waterPath(r, g), t * 1.1 + i * .7, 'water', ws.water ?? 0, 9, .35, 1.2); });
  }
  if ((ws.sugar ?? 0) > .01) {
    LEAVES.forEach((L, i) => { s += comets(c, sugarPath(L, g), t * .9 + i * .5, 'power', ws.sugar ?? 0, 5, .3, 1.1); });
  }
  if ((ws.smallSugar ?? 0) > .01) {
    // sugar diverted into the young fruits while they are on the vine
    SMALL_FED.forEach((n, k) => { const L = LEAVES[n]; s += comets(c, [L.c, leafBase(L), VINE[L.n], SMALL[k]], t * .9 + k * .3, 'power', ws.smallSugar ?? 0, 3, .25, .9); });
  }
  return s;
}
function draw(v: View, t: number) {
  const c = v.cam, ws: WS = v.ws || {};
  K.setLOD(c.k);
  return patch(c, t, ws) + flows(c, t, ws);
}

/* ================= the magnifier (screen space) ================= */
/** a vine's cross-section: the hollow middle, a ring of bundles, each with its xylem (big vessels) between two phloem caps */
function section(cx: number, cy: number, R: number, t: number, lit: string, phl = 1) {
  const PG = page();
  let s = `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R)}" fill="${col('ground', 'face')}" stroke="${col('ground', 'stroke')}" stroke-width="2.4"/>`;
  s += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R * .32)}" fill="${PG.surface}" stroke="${col('ground', 'stroke')}" stroke-width="1.6"/>`;
  const lx = lit === 'xylem' || lit === 'both', lp = lit === 'phloem' || lit === 'both';
  for (let k = 0; k < 8; k++) {
    const a = 2 * Math.PI * k / 8 + .2, ux = Math.cos(a), uy = Math.sin(a), bx = cx + ux * R * .62, by = cy + uy * R * .62;
    // phloem caps on the outer and inner side of the bundle (sugar dots twinkling while lit)
    for (const side of [1, -1]) {
      const pr = R * (side > 0 ? .095 : .07) * Math.sqrt(phl), px = bx + ux * side * R * (.13 + (phl - 1) * .03), py = by + uy * side * R * (.13 + (phl - 1) * .03);
      s += `<ellipse cx="${f1(px)}" cy="${f1(py)}" rx="${f1(pr * 1.5)}" ry="${f1(pr)}" transform="rotate(${f1(a * 180 / Math.PI + 90)} ${f1(px)} ${f1(py)})" fill="${lp ? live('power') : col('power', 'face')}" stroke="${col('power', 'stroke')}" stroke-width="1.2"/>`;
      if (lp) for (let j = 0; j < 3; j++) { const ph = t * 2.4 + k * 1.3 + j * 2.1 + side, dx = Math.cos(ph) * pr * .8, dy = Math.sin(ph * 1.3) * pr * .4; s += `<circle cx="${f1(px + dx * -uy + dy * ux)}" cy="${f1(py + dx * ux + dy * uy)}" r="${f1(Math.max(2, R * .018))}" fill="${PG.surface}" opacity="${(.5 + .5 * Math.sin(ph * 2)).toFixed(2)}"/>`; }
    }
    // the xylem: three big vessels in a row across the bundle
    for (let j = -1; j <= 1; j++) {
      const vx = bx + ux * j * R * .045, vy = by + uy * j * R * .045, vr = R * .036 * (j === 0 ? 1.2 : 1);
      s += `<circle cx="${f1(vx)}" cy="${f1(vy)}" r="${f1(vr)}" fill="${lx ? live('water') : col('water', 'face')}" stroke="${col('water', 'stroke')}" stroke-width="1.2"/>`;
      if (lx) s += `<circle cx="${f1(vx)}" cy="${f1(vy)}" r="${f1(vr * (.3 + .25 * Math.sin(t * 3 + k + j)))}" fill="${PG.surface}" opacity=".8"/>`;
    }
  }
  if (lx) K.mark('xylem', live('water'), 1, col('ground', 'face'));
  if (lp) K.mark('phloem', live('power'), 1, col('ground', 'face'));
  return s;
}
/** the phloem's pressure flow: a leaf cell loads sugar into the phloem, water follows from the xylem below, the sap
 *  flows to the fruit's cells, where the sugar leaves and the water goes back to the xylem */
function flowBox(C0: number[], R: number, t: number, lit: string) {
  const PG = page(), X = (k: number) => C0[0] + k * R, Y = (k: number) => C0[1] + k * R;
  const lo = lit === 'load' || lit === 'both' ? 1 : .45, un = lit === 'unload' || lit === 'both' ? 1 : .45;
  let s = '';
  // the phloem (sugar) across the middle, the xylem (water) under it
  s += pathEl([[X(-.5), Y(-.1)], [X(.52), Y(-.1)], [X(.52), Y(.08)], [X(-.5), Y(.08)]], col('power', 'stroke'), 2, { close: true, fill: col('power', 'face') });
  s += pathEl([[X(-.32), Y(.26)], [X(.4), Y(.26)], [X(.4), Y(.42)], [X(-.32), Y(.42)]], col('water', 'stroke'), 2, { close: true, fill: col('water', 'face') });
  // the pressure: the phloem filled more strongly at the leaf end than at the fruit end
  for (let i = 0; i < 12; i++) { const x0 = X(-.5 + i * 1.02 / 12), x1 = X(-.5 + (i + 1) * 1.02 / 12); s += `<rect x="${f1(x0)}" y="${f1(Y(-.1))}" width="${f1(x1 - x0)}" height="${f1(R * .18)}" fill="${live('power')}" opacity="${(.45 * (1 - i / 12)).toFixed(3)}"/>`; }
  // the leaf cell (where the sugar is made) at the left end, the fruit's cells at the right end
  s += pathEl([[X(-.8), Y(-.22)], [X(-.5), Y(-.22)], [X(-.5), Y(.2)], [X(-.8), Y(.2)]], col('ground', 'stroke'), 2, { close: true, fill: col('ground', 'face'), op: lo });
  [[.66, -.12], [.8, .06], [.62, .13]].forEach(([kx, ky], k) => { const rr = R * (.09 + .006 * Math.sin(t * 1.6 + k)); s += `<circle cx="${f1(X(kx))}" cy="${f1(Y(ky))}" r="${f1(rr)}" fill="${col('power', 'mid')}" stroke="${col('power', 'stroke')}" stroke-width="1.6" opacity="${un.toFixed(2)}"/>`; });
  // sugar: from the leaf cell into the phloem, along it, out into the fruit's cells
  const sug = (k: number): number[] => k < .15 ? [lerp(X(-.7), X(-.5), k / .15), Y(-.01)] : k < .85 ? [lerp(X(-.5), X(.52), (k - .15) / .7), Y(-.01)] : [lerp(X(.52), X(.7), (k - .85) / .15), Y(-.01)];
  for (let j = 0; j < 10; j++) { const k = frac(t * .14 + j / 10), p = sug(k), op = k < .5 ? lo : un; s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(R * .032)}" fill="${live('power')}" stroke="${col('power', 'stroke')}" stroke-width="1"${K.opAttr(op)}/>`; }
  // water: up from the xylem into the phloem at the leaf end; back down at the fruit end
  const arrow = (x: number, ya: number, yb: number, op: number, ph: number) => {
    const d = Math.sign(yb - ya), yy = lerp(ya, yb, frac(ph));
    return pathEl([[x, ya], [x, yb]], live('water'), 3, { dash: '7 6', op: op * .7 }) + `<path d="M${f1(x - 7)} ${f1(yy - d * 6)}L${f1(x)} ${f1(yy + d * 4)}L${f1(x + 7)} ${f1(yy - d * 6)}Z" fill="${live('water')}"${K.opAttr(op)}/>`;
  };
  s += arrow(X(-.26), Y(.25), Y(.09), lo, t * .9) + arrow(X(-.1), Y(.25), Y(.09), lo, t * .9 + .5);
  s += arrow(X(.2), Y(.09), Y(.25), un, t * .9) + arrow(X(.34), Y(.09), Y(.25), un, t * .9 + .5);
  K.mark('sugar', live('power'), 1, col('power', 'face'));
  K.mark('water-in', live('water'), 1, PG.surface);
  return s;
}
/** a lobed leaf icon with its sugar dropping from the base (the same rate for both) */
function leafIcon(cx: number, cy: number, r: number, t: number) {
  const pts: number[][] = [];
  for (let i = 0; i < 60; i++) { const th = 2 * Math.PI * i / 60, notch = 1 - .5 * Math.exp(-((th - Math.PI / 2) ** 2) / .05), rr = r * (.8 + .2 * Math.cos(5 * (th - Math.PI / 2))) * notch; pts.push([cx + rr * Math.cos(th), cy - r * .1 + rr * Math.sin(th) * .85]); }
  let s = pathEl(pts, col('ground', 'stroke'), 2, { close: true, fill: col('ground', 'face') });
  const base = [cx, cy + r * .45];
  for (let k = 0; k < 5; k++) s += pathEl([base, pts[(k * 12 + 45) % 60]], col('ground', 'stroke'), 1.2, { op: .6 });
  for (let j = 0; j < 4; j++) { const k = frac(t * .45 + j / 4); s += `<circle cx="${f1(base[0])}" cy="${f1(base[1] + k * r * .9)}" r="${f1(r * .07)}" fill="${live('power')}" stroke="${col('power', 'stroke')}" stroke-width="1"${K.opAttr(Math.min(1, Math.sin(Math.PI * k) * 2.5))}/>`; }
  return s;
}
function bubbleIn(C0: number[], R: number, t: number, mode: string, lit: string) {
  const PG = page();
  let s = `<circle cx="${f1(C0[0])}" cy="${f1(C0[1])}" r="${f1(R + 2)}" fill="${PG.surface}"/>`;
  if (mode === 'section') s += section(C0[0], C0[1], R * .8, t, lit);
  else if (mode === 'flow') s += flowBox(C0, R, t, lit);
  else if (mode === 'leaves') { s += leafIcon(C0[0] - R * .4, C0[1] - R * .2, R * .3, t) + leafIcon(C0[0] + R * .4, C0[1] - R * .2, R * .3, t + .37); K.mark('leaf-sugar', live('power'), 1, PG.surface); }
  else if (mode === 'stalks') { s += section(C0[0] - R * .42, C0[1] - R * .1, R * .36, t, 'phloem', 1) + section(C0[0] + R * .42, C0[1] - R * .1, R * .36, t + .5, 'phloem', 1.9); }
  return s;
}
/** the magnifier: on a phone the leaf-to-fruit diagram gets a bigger one (BIG, set by the beat that opens it) */
let BIG = false;
const BUB = () => A({ c: [1330, 378], r: 215 }, BIG ? { c: [500, 1000], r: 265 } : { c: [520, 955], r: 190 });
const BP = (kx: number, ky: number) => { const B = BUB(); return [B.c[0] + kx * B.r, B.c[1] + ky * B.r]; };
const magTag = (b: Clock, id: string, t: number) => { if (!has(b, id)) return ''; const B = BUB(); const p = A([B.c[0] + B.r * .7, B.c[1] - B.r - 26], [K.FR.safe.x0 + 4, B.c[1] - B.r * .62]); return K.tagItem(b, id, t, p[0], p[1], 'start'); };
/** a tag inside the magnifier, at (kx, ky) of its radius */
const inTag = (b: Clock, id: string, t: number, kx: number, ky: number) => has(b, id) ? K.tagItem(b, id, t, BP(kx, ky)[0], BP(kx, ky)[1], 'middle') : '';
function magnifier(b: Clock, t: number, c: Cam, src: V3, mode: string, lit: string, id: string) {
  const B = BUB(), leave = b.unreveal(t, .8), t0 = b.revealStart;
  const bb: K.Bubble = { src: scr(c, src), r1: A(26, 24), c: B.c, r2: B.r, acc: accent('ground'), chipId: id, cone: 'apart', inner: () => bubbleIn(B.c, B.r, t, mode, lit) };
  const inBeat = t >= b.a && t <= b.b;
  return (inBeat ? K.bubbleCone(bb, t - t0, leave) : '') + K.bubble(bb, t - t0, leave);
}
/** a label from a point in the bubble to a plate beside it (16:9) or under it (9:16) */
function bubLabel(b: Clock, id: string, t: number, from: number[], h: number[], v: number[], ah: 'start' | 'end' = 'start', av: 'start' | 'end' = 'start') {
  if (!has(b, id)) return '';
  return K.label(b, id, t, from, A(h, v), A(ah, av) as any);
}

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const C = {
  /** the whole patch */
  wide: () => A(cam(86, [-.75, .15, 0], 600, 600), cam(66, [-.75, .15, 0], 490, 1220)),
  /** the leaves, the vine and the roots */
  plant: () => A(cam(140, [-2.39, 1.19, 0], 600, 600), cam(92, [-2.39, 1.19, 0], 400, 1130)),
  /** the fruit on its stalk */
  fruit: () => A(cam(170, [.46, -.3, 0], 600, 620), cam(150, [.46, -.3, 0], 470, 1150)),
  /** the patch on the left, the magnifier on the right (16:9); the patch low, the magnifier above it (9:16) */
  side: () => A(cam(70, [-.75, .15, 0], 500, 640), cam(44, [-.75, .15, 0], 500, 1330)),
  /** the same, the patch smaller and lower on a phone under the bigger magnifier */
  sideLow: () => A(cam(70, [-.75, .15, 0], 500, 640), cam(36, [-.75, .15, 0], 500, 1410)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
const P = (c: Cam, q: V3) => scr(c, q) as [number, number];
const LF = (i: number) => LEAVES[i].c;

/* the tag: ONE, carried from the first beat to the end */
const NTS = { id: 'nts', text: 'SCHEMATIC · NOT TO SCALE', phase: 'reveal' as const, at: .3, until: 'keep' as const };
const ntsTag = (b: Clock, t: number) => { if (!has(b, 'nts')) return ''; const p = A([K.FR.safe.x0 + 4, 930], [K.FR.safe.x0 + 4, 1468]); return K.tagItem(b, 'nts', t, p[0], p[1], 'start'); };

/* captions: anchored on still things (a leaf, the vine), never on the growing fruit */
const GROW = 1.25;                                                   // the growth's start after its label (s)
const g0 = .8;                                                       // the fruit's size, wound back, before it grows
/** a point on the fruit that stays on it at every size it takes (its right side, its top, at the smallest size) */
const FR_R: V3 = [PC[0] + PR * g0 * .7, PC[1] - PR * g0 * .7, PH * g0], FR_T: V3 = [PC[0], PC[1], 2 * PH * g0 - .05];
const wideCap = (c: Cam) => A(capH(P(c, FR_R), 'right', { x: 1180 }), capV(P(c, FR_T), 'top'));
const leafCap = (c: Cam) => A(capH(P(c, LF(4)), 'right', { x: 1180 }), capV(P(c, LF(3)), 'top'));
const plantCap = (c: Cam) => A(capH(P(c, LF(2)), 'right', { x: 1180 }), capV(P(c, LF(1)), 'top'));
const fruitCap = (c: Cam) => A(capH(P(c, FR_R), 'right', { x: 1220 }), capV(P(c, FR_T), 'top'));
const capBub = (): K.CapPlaceLike => { const B = BUB(); return A(capH([B.c[0], B.c[1] + B.r], 'down', { y: B.c[1] + B.r + 60 }), capV([B.c[0], B.c[1] - B.r], 'top')); };

/* ================= the beat library (captions are filled from the sources in script.md) ================= */
const beats: Record<string, BeatDef> = {
  /* 01 the hook: the record, and the plant that made it */
  hook: {
    acc: 'power',
    text: 'In October 2026 the heaviest pumpkin ever weighed in at 3,156 pounds, about 1,430 kilograms. How does one plant grow that?',
    short: 'In October 2026 the heaviest pumpkin ever weighed in at 3,156 pounds, about 1,430 kilograms. How does one plant grow that?',
    shot: C.wide,
    items: [NTS, { id: 'wt', text: '1,431.5 kg', at: 1.2 }, { id: 'op', text: 'ONE PLANT', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      let over = ntsTag(b, t);
      if (has(b, 'wt')) { const p = P(c, [PC[0] + .3, PC[1] + .55, PH * 1.2]); const q = A([p[0] + 40, p[1] + 150], [p[0] + 30, p[1] + 150]); over += K.hair(p, [q[0] - 6, q[1] - 26], b.op('wt', t), 'wt') + K.qtyItem(b, 'wt', t, q[0], q[1], 'start'); }
      const vp = P(c, VINE[2]);
      over += K.label(b, 'op', t, vp, A([vp[0] - 40, vp[1] + 170], [vp[0] + 10, vp[1] + 170]), 'end');
      return { level: 'L1', cam: c, ws: { water: .5, sugar: .6 }, over, cap: wideCap(c) };
    },
  },
  /* 02 the growth: up to about 50 pounds a day at its peak */
  growth: {
    acc: 'power',
    text: 'At its peak, a giant pumpkin can gain close to 50 pounds, over 20 kilograms, in a single day.',
    short: 'At its peak, a giant pumpkin can gain close to 50 pounds, over 20 kilograms, in a day.',
    shot: C.fruit,
    items: [NTS, { id: 'gr', text: 'peak: over 20 kg a day', at: 1.2 }],
    view: (b, t) => {
      // a time-lapse: the fruit is wound back to a smaller size while the camera moves in, then grows
      const c = b.cam(t), t0 = has(b, 'gr') ? b.at('gr') + GROW : b.settleEnd + 1, k = inOut(clamp((t - t0) / 7));
      const g = t < t0 ? lerp(1, g0, inOut(clamp((t - b.a) / Math.max(.5, b.settleEnd - b.a)))) : lerp(g0, 1, k);
      if (t < b.settleEnd) K.moving('rewind', c, [[PC[0] - PR, PC[1] - PR, 0], [PC[0] + PR, PC[1] + PR, 0], [PC[0] - PR, PC[1] + PR, 0], [PC[0] + PR, PC[1] - PR, 0], [PC[0], PC[1], 2 * PH + .2]]);
      if (t >= t0 - .1 && t <= t0 + 7.1) K.action('grow', c, [[PC[0] - PR, PC[1] - PR, 0], [PC[0] + PR, PC[1] + PR, 0], [PC[0] - PR, PC[1] + PR, 0], [PC[0] + PR, PC[1] - PR, 0], [PC[0], PC[1], 2 * PH + .2]]);
      let over = ntsTag(b, t);
      if (has(b, 'gr')) { const p = P(c, [PC[0] + .25, PC[1] + .45, PH * g0 * .9]); const q = A([p[0] + 120, p[1] + 150], [p[0] + 60, p[1] + 105]); over += K.hair(p, [q[0] - 6, q[1] - 26], b.op('gr', t), 'gr') + K.qtyItem(b, 'gr', t, q[0], q[1], 'start'); }
      return { level: 'L1', cam: c, ws: { g, water: .6, sugar: .9, lit: 'fruit' }, over, cap: fruitCap(c) };
    },
  },
  /* 03 the water: the roots, and the xylem along the vine */
  water: {
    acc: 'water',
    text: 'A pumpkin is about 90 percent water. Roots draw it from the soil, and pipes called xylem carry it along the vine.',
    short: 'A pumpkin is about 90 percent water. Roots draw it from the soil, and pipes called xylem carry it along the vine.',
    shot: C.plant,
    items: [NTS, { id: 'rt', text: 'ROOTS', at: 1.2 }, { id: 'xy', text: 'XYLEM', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      let over = ntsTag(b, t);
      const rp = P(c, rootPt(ROOTS[2][1])), xp = P(c, [lerp(VINE[3][0], VINE[4][0], .5), lerp(VINE[3][1], VINE[4][1], .5), .085]);
      over += K.label(b, 'rt', t, rp, A([rp[0] + 150, rp[1] + 90], [rp[0] + 120, rp[1] + 110]), 'start');
      over += K.label(b, 'xy', t, xp, A([xp[0] - 30, xp[1] + 85], [xp[0] - 60, xp[1] + 150]), 'start');
      return { level: 'L1', cam: c, ws: { water: b.live(t), lit: b.capUp(t) ? 'roots' : '' }, over, cap: plantCap(c) };
    },
  },
  /* 04 the leaves: sunlight, water and carbon dioxide into sugar */
  leaves: {
    acc: 'power',
    text: 'Its big leaves catch sunlight and use it to turn water and carbon dioxide from the air into sugar: photosynthesis.',
    short: 'Its big leaves use sunlight to turn water and carbon dioxide from the air into sugar: photosynthesis.',
    shot: C.wide,
    items: [NTS, { id: 'sn', text: 'SUNLIGHT', at: 1.2 }, { id: 'sg', text: 'SUGAR', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t), L = LEAVES[1];
      let over = ntsTag(b, t);
      const rq: V3 = [L.c[0] - .9 * .55, L.c[1] - .2 * .55, L.c[2] + 2.4 * .55], rp = P(c, rq);
      over += K.label(b, 'sn', t, rp, A([rp[0] + 150, rp[1] - 30], [rp[0] - 50, rp[1] - 80]), A('start', 'end') as any);
      const sp = P(c, leafBase(LEAVES[0]));
      over += K.label(b, 'sg', t, sp, A([sp[0] - 100, sp[1] - 170], [sp[0] - 70, sp[1] - 70]), 'end');
      return { level: 'L1', cam: c, ws: { sun: b.live(t), co2: b.live(t), sugar: clamp(b.live(t) * 2 - .6), lit: 'leaves' }, over, cap: leafCap(c) };
    },
  },
  /* 05 the phloem: a second set of pipes, for the sugar */
  phloem: {
    acc: 'power',
    text: 'A second set of pipes, the phloem, carries that sugar from the leaves along the vine to the growing pumpkin.',
    short: 'A second set of pipes, the phloem, carries that sugar from the leaves along the vine to the pumpkin.',
    shot: C.side, reveal: .7, push: 0,
    items: [NTS, { id: 'ms', text: 'INSIDE THE VINE', phase: 'reveal', at: .5, until: 'read' }, { id: 'ph', text: 'PHLOEM', at: 1.2 }, { id: 'xs', text: 'XYLEM', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      BIG = false;
      let over = ntsTag(b, t) + magnifier(b, t, c, VINE[3], 'section', b.capUp(t) ? 'both' : '', 'ms') + magTag(b, 'ms', t);
      // a phloem cap and a xylem vessel of the bundle at the upper right
      const R = BUB().r * .8, a = 2 * Math.PI * 7 / 8 + .2, ux = Math.cos(a), uy = Math.sin(a), B = BUB(), bx = B.c[0] + ux * R * .62, by = B.c[1] + uy * R * .62;
      over += bubLabel(b, 'ph', t, [bx + ux * R * .13, by + uy * R * .13], [B.c[0] + B.r + 40, B.c[1] - B.r * .55], [B.c[0] + B.r + 30, B.c[1] - B.r * .55]);
      const a2 = 2 * Math.PI * 1 / 8 + .2, vx = B.c[0] + Math.cos(a2) * R * .62, vy = B.c[1] + Math.sin(a2) * R * .62;
      over += bubLabel(b, 'xs', t, [vx, vy], [B.c[0] + B.r + 40, B.c[1] + B.r * .45], [B.c[0] + B.r + 30, B.c[1] + B.r * .45]);
      return { level: 'L1', cam: c, ws: { sugar: b.live(t), water: .35 }, over, cap: capBub() };
    },
  },
  /* 06 loading: sugar in, water follows, pressure rises */
  load: {
    acc: 'power',
    text: 'In a leaf, sugar is loaded into the phloem. Water follows it in from the xylem, raising the pressure.',
    short: 'In a leaf, sugar is loaded into the phloem. Water follows it in from the xylem, raising the pressure.',
    shot: C.sideLow, reveal: .7, push: 0,
    items: [NTS, { id: 'mf', text: 'LEAF TO FRUIT', phase: 'reveal', at: .5, until: 'read' }, { id: 'lf', text: 'LEAF', phase: 'reveal', at: 1.2, until: 'read' }, { id: 'hp', text: 'HIGH PRESSURE', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      BIG = true;
      let over = ntsTag(b, t) + magnifier(b, t, c, (() => { const L = LEAVES[2], n = nodeOf(L), q = leafBase(L); return [lerp(n[0], q[0], .5), lerp(n[1], q[1], .5), L.c[2] * .6] as V3; })(), 'flow', 'load', 'mf') + magTag(b, 'mf', t);
      over += inTag(b, 'lf', t, -.6, .44) + inTag(b, 'hp', t, -.2, -.4);
      return { level: 'L1', cam: c, ws: { sugar: .8 }, over, cap: capBub() };
    },
  },
  /* 07 unloading: at the fruit the pressure stays low, so the sap keeps coming */
  unload: {
    acc: 'power',
    text: 'At the pumpkin, sugar and water leave the phloem. Pressure stays lower there, so the sap keeps flowing in.',
    short: 'At the pumpkin, sugar and water leave the phloem. Pressure stays lower there, so the sap keeps flowing in.',
    shot: C.side, holdCam: true, reveal: .7, push: 0,
    items: [NTS, { id: 'mu', text: 'LEAF TO FRUIT', phase: 'reveal', at: .5, until: 'read' }, { id: 'fu', text: 'FRUIT', phase: 'reveal', at: 1.2, until: 'read' }, { id: 'lp', text: 'LOW PRESSURE', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      BIG = true;
      let over = ntsTag(b, t) + magnifier(b, t, c, stalkPts(1)[1], 'flow', 'unload', 'mu') + magTag(b, 'mu', t);
      over += inTag(b, 'fu', t, .45, .58) + inTag(b, 'lp', t, .24, -.4);
      return { level: 'L1', cam: c, ws: { sugar: .8 }, over, cap: capBub() };
    },
  },
  /* 08 the same leaves: a giant makes no more sugar */
  same: {
    acc: 'ground',
    text: 'Surprisingly, giant pumpkin plants make no more sugar than their smaller cousins. Much of the difference is in the pipes.',
    short: 'Surprisingly, giant pumpkin plants make no more sugar than their smaller cousins. Much of the difference is in the pipes.',
    shot: C.side, reveal: .7, push: 0,
    items: [NTS, { id: 'ml', text: 'LEAVES COMPARED', phase: 'reveal', at: .5, until: 'read' }, { id: 'lo', text: 'SMALLER', at: 1.2 }, { id: 'lg', text: 'GIANT', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      BIG = false;
      let over = ntsTag(b, t) + magnifier(b, t, c, LEAVES[3].c, 'leaves', '', 'ml') + magTag(b, 'ml', t);
      over += inTag(b, 'lo', t, -.4, .5) + inTag(b, 'lg', t, .4, .5);
      return { level: 'L1', cam: c, ws: { sugar: .7, sun: .6 }, over, cap: capBub() };
    },
  },
  /* 08b the stalk: everything the fruit gains passes through it */
  stalk: {
    acc: 'ground',
    text: 'Everything the pumpkin gains must squeeze through its stalk, and that stalk is usually narrow enough to get your hands around.',
    short: 'Everything the pumpkin gains squeezes through its stalk, usually narrow enough to get your hands around.',
    shot: C.fruit,
    items: [NTS, { id: 'sk', text: 'STALK', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      let over = ntsTag(b, t);
      const sp = P(c, stalkPts(1)[1]);
      over += K.label(b, 'sk', t, sp, A([sp[0] + 20, sp[1] - 120], [sp[0] + 20, sp[1] - 150]), 'start');
      return { level: 'L1', cam: c, ws: { sugar: 1, water: .7, lit: b.capUp(t) ? 'stalk' : '' }, over, cap: fruitCap(c) };
    },
  },
  /* 09 more phloem: the stalks of a giant carry more */
  more: {
    acc: 'power',
    text: 'Breeding gave giants more phloem in the stalks of their leaves and fruit, so more sugar can flow into the fruit.',
    short: 'Breeding gave giants more phloem in the stalks of their leaves and fruit, so more sugar can flow in.',
    shot: C.side, reveal: .7, push: 0,
    items: [NTS, { id: 'mk', text: 'STALKS COMPARED', phase: 'reveal', at: .5, until: 'read' }, { id: 'so', text: 'SMALLER', at: 1.2 }, { id: 'sgi', text: 'GIANT', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      BIG = false;
      let over = ntsTag(b, t) + magnifier(b, t, c, (() => { const L = LEAVES[3], n = nodeOf(L), q = leafBase(L); return [lerp(n[0], q[0], .5), lerp(n[1], q[1], .5), L.c[2] * .6] as V3; })(), 'stalks', '', 'mk') + magTag(b, 'mk', t);
      { // inside the magnifier in 16:9; beside it on a phone, where the tags are wider than the discs' spacing
        const B = BUB(), pl = A(BP(-.4, .46), [K.FR.safe.x0 + 4, B.c[1] + B.r * .1]), pr = A(BP(.4, .46), [B.c[0] + B.r + 14, B.c[1] + B.r * .1]);
        if (has(b, 'so')) over += K.tagItem(b, 'so', t, pl[0], pl[1], A('middle', 'start') as any);
        if (has(b, 'sgi')) over += K.tagItem(b, 'sgi', t, pr[0], pr[1], A('middle', 'start') as any);
      }
      return { level: 'L1', cam: c, ws: { sugar: .9 }, over, cap: capBub() };
    },
  },
  /* 10 one fruit: the grower removes the rest */
  one: {
    acc: 'power',
    text: 'Growers also let just one pumpkin grow on each plant, so no other fruit competes for that sugar.',
    short: 'Growers also let just one pumpkin grow on each plant, so no other fruit competes for that sugar.',
    shot: C.wide,
    items: [NTS, { id: 'of', text: 'ONE FRUIT', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), t0 = has(b, 'of') ? b.at('of') + GROW : b.settleEnd + 1, k = clamp((t - t0) / .9), small = 1 - inOut(k);
      if (t >= t0 - .1 && t <= t0 + 1) K.action('cull', c, SMALL.flatMap(q => [[q[0] - .25, q[1] - .25, 0], [q[0] + .25, q[1] + .25, .4]] as V3[]));
      let over = ntsTag(b, t);
      const fp = P(c, [PC[0] + .2, PC[1] + .5, PH]);
      over += K.label(b, 'of', t, fp, A([fp[0] + 30, fp[1] + 140], [fp[0] + 30, fp[1] + 150]), 'start');
      return { level: 'L1', cam: c, ws: { small, smallSugar: small, sugar: 1, water: .4, lit: k >= 1 ? 'fruit' : '' }, over, cap: wideCap(c) };
    },
  },
  /* the recap (long cut) */
  'r-pipes': {
    acc: 'water', text: 'Xylem carries water up from the roots; phloem carries the leaves’ sugar along the vine to the fruit.',
    shot: C.wide, push: 0, items: [NTS],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: { water: 1, sugar: 1, sun: .5 }, over: ntsTag(b, t), cap: leafCap(c) }; },
  },
  'r-flow': {
    acc: 'power', text: 'Sugar loaded in the leaves draws water in, and that pressure pushes the sap to the pumpkin.',
    shot: C.sideLow, reveal: .7, push: 0, items: [NTS],
    view: (b, t) => { BIG = true; const c = b.cam(t); return { level: 'L1', cam: c, ws: { sugar: .8 }, over: ntsTag(b, t) + magnifier(b, t, c, stalkPts(1)[1], 'flow', 'both', 'mr'), cap: capBub() }; },
  },
  'r-giant': {
    acc: 'power', text: 'A giant makes no extra sugar: more phloem, and one fruit to a plant, let it take more in.',
    shot: C.fruit, push: 0, items: [NTS],
    view: (b, t) => { const c = b.cam(t), lt = t - b.settleEnd, g = 1 - .07 * Math.sin(lt * .8) ** 2 * clamp(lt / 1.5) * clamp((b.b - t) / 1.5); K.moving('fruit', c, [[PC[0] - PR, PC[1] - PR, 0], [PC[0] + PR, PC[1] + PR, 0], [PC[0] - PR, PC[1] + PR, 0], [PC[0] + PR, PC[1] - PR, 0], [PC[0], PC[1], 2 * PH + .2]]); return { level: 'L1', cam: c, ws: { g, sugar: 1, water: .6, lit: 'fruit' }, over: ntsTag(b, t), cap: fruitCap(c) }; },
  },
  hold: {
    acc: 'power', text: '', shot: C.wide, items: [NTS],
    view: (b, t) => ({ level: 'L1', cam: b.cam(t), ws: { sugar: 1, water: .6 }, over: ntsTag(b, t) }),
  },
};

const world: K.World = { slug: 'giant-pumpkin', title: 'How a giant pumpkin gets so *heavy*', beats, draw, setup: (_T: Timeline) => {} };
export default world;
