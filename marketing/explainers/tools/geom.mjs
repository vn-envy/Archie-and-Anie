// Pure geometry checks for QA v4 (ruling Q2), Node only: no browser, no file. tools/qa.mjs runs them on the solids
// window.render(t).solids returns when window.__geom is set (kit/src/svg.ts regSolid, one per em() call or adapter
// body, in paint order); tools/geom.test.mjs proves each with a planted fault and a clean twin.
//
// A solid: { i, name?, role, box, hull, ground?, lit?, key?, noShape? }. i is its index in paint order; box the world
// box it fills, [[u0, v0, w0], [u1, v1, w1]] in metres (the union of its shapes' _w stamps; null, and noShape set,
// when nothing stamped one); hull the convex hull of its placed points in frame px, [[x, y], ...] (two points for a
// circ or a lone line); ground marks the stage; key is the painter's key the world sorted it by, when em() was given
// one. A name comes from em()'s { name } (the <g data-name>); a solid without one is reported as #i.
//
// depthOrder(solids, { margin = 1, eps = 1e-6, frame })
//   -> { problems: [{ a, b, ia, ib, axis, at, px, why, fix }], undecided, noShape, checked, offFrame, undecidedPairs }
//   For every pair whose screen hulls overlap (a convex intersection of positive area, or boundaries within `margin`
//   px; when a hull is not a polygon, its screen box with the margin), the separating-axis rule on the world boxes
//   under isogen's eye: the viewer looks along (-1, -1, -1), larger u + v + w is nearer (iso.ts depth()), so when the
//   boxes are disjoint along an axis the box farther along it (the greater min) is nearer and must have been painted
//   later: the greater key when both carry one, else the later index. A pair disjoint along two axes whose verdicts
//   disagree, or disjoint along none (interpenetrating), is undecided: counted and listed, never a problem. Solids
//   without a box are skipped and counted in noShape. In a problem `a` is the nearer part painted too early, `b` the
//   farther part painted over it, `at` the screen centre of their overlap and `px` its area; the fix is a split or a
//   ride, never a hand bias (ruling C3). With frame: [W, H] (or { w, h }) a pair whose overlap lies wholly outside
//   the frame is left out and counted in offFrame (the camera is elsewhere: a dive, a pan).
// supports(solids, { touch = .02, groundW = 0, groundEps = .005, sunk = touch })
//   -> { free: [name, ...], sunk: [[a, b], ...], ground, noShape }
//   A contact graph. A solid is grounded when it is the stage (ground) or its w-min sits at the ground plane (down to
//   groundEps below it, up to `touch` above it). Two solids touch when their boxes come within `touch` on every axis:
//   one resting on the other's top with their footprints overlapping, one against the other's side (a wall-mounted
//   part), or interpenetrating. Everything reachable from a grounded solid is supported; `free` lists the rest (a part
//   in flight says so in the world), `ground` counts the grounded, `sunk` lists box-box pairs that interpenetrate by
//   more than `sunk` on all three axes. A listing, not a verdict: QA prints it.
// boxHull(box, cam = { k: 150, sx: 960, sy: 540 }) and hullOf(points): the screen hull of a world box at isogen's
//   P(u, v, w) = ((u - v) cos 30°, (u + v) / 2 - w) for a camera focused on the origin (tests and hand-made solids),
//   and the convex hull of screen points (iso.ts hull()).

const AXES = ['u', 'v', 'w'];
export const FIX = 'split the longer part at its supports (K.boxRun) or move the rider\'s key to its carrier (K.depthKey)';
const nameOf = (s, i) => (s.name !== undefined && s.name !== null && s.name !== '' ? String(s.name) : `#${s.i ?? i}`);
const hasBox = s => !!(s && !s.noShape && Array.isArray(s.box) && s.box.length === 2 && s.box[0].length === 3 && s.box[1].length === 3 && s.box.every(c => c.every(Number.isFinite)));
const r1 = x => Math.round(x * 10) / 10;

/** the convex hull of screen points (monotone chain, counter-clockwise in the cross-product sense; iso.ts hull()) */
export function hullOf(pts) {
  const p = pts.map(q => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
/** the screen hull of a world box [[u0, v0, w0], [u1, v1, w1]] at isogen's P for a camera { k, sx, sy } on the origin */
export function boxHull(box, cam = {}) {
  const k = cam.k ?? 150, sx = cam.sx ?? 960, sy = cam.sy ?? 540, c30 = Math.cos(Math.PI / 6), S = [];
  for (const u of [box[0][0], box[1][0]]) for (const v of [box[0][1], box[1][1]]) for (const w of [box[0][2], box[1][2]]) S.push([r1(sx + k * (u - v) * c30), r1(sy + k * ((u + v) / 2 - w))]);
  return hullOf(S);
}

/* ---------- screen overlap of two hulls ---------- */
const signedArea = P => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
const centroidOf = P => { const n = P.length; let x = 0, y = 0; for (const p of P) { x += p[0]; y += p[1]; } return [r1(x / n), r1(y / n)]; };
const bboxOf = H => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of H) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; } return [x0, y0, x1, y1]; };
const boxesTouch = (A, B, m) => A[0] <= B[2] + m && B[0] <= A[2] + m && A[1] <= B[3] + m && B[1] <= A[3] + m;
/** a hull as a counter-clockwise polygon (positive signed area), or null when it is a point or a segment */
function polygonOf(H) {
  if (!Array.isArray(H) || H.length < 3) return null;
  const a = signedArea(H);
  if (Math.abs(a) < 1e-6) return null;
  return a > 0 ? H : H.slice().reverse();
}
/** Sutherland-Hodgman: the subject polygon clipped to a convex counter-clockwise polygon */
function clipPoly(subject, clip) {
  let out = subject;
  for (let i = 0; i < clip.length && out.length; i++) {
    const a = clip[i], b = clip[(i + 1) % clip.length], inp = out; out = [];
    const side = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    const cross = (p, q, sp, sq) => { const t = sp / (sp - sq); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
    for (let j = 0; j < inp.length; j++) {
      const p = inp[j], q = inp[(j + 1) % inp.length], sp = side(p), sq = side(q);
      if (sq >= 0) { if (sp < 0) out.push(cross(p, q, sp, sq)); out.push(q); }
      else if (sp >= 0) out.push(cross(p, q, sp, sq));
    }
  }
  return out;
}
/** the distance from p to segment ab and the foot of it */
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0;
  const f = [a[0] + dx * t, a[1] + dy * t];
  return { d: Math.hypot(p[0] - f[0], p[1] - f[1]), f };
}
/** the least distance between two polygons' boundaries and the closest pair of points */
function polyGap(A, B) {
  let best = { d: Infinity, at: null };
  const scan = (P, Q) => { for (const p of P) for (let i = 0; i < Q.length; i++) { const r = segDist(p, Q[i], Q[(i + 1) % Q.length]); if (r.d < best.d) best = { d: r.d, at: [(p[0] + r.f[0]) / 2, (p[1] + r.f[1]) / 2] }; } };
  scan(A, B); scan(B, A);
  return best;
}
/** whether two screen hulls overlap: a convex intersection of positive area, or boundaries within `margin` px; a
 *  hull that is not a polygon (a circ, a lone line) is judged by its screen box with the margin. Gives the centre of
 *  the overlap (or of the closest approach) and its area in px² */
export function screenOverlap(ha, hb, margin = 1) {
  if (!Array.isArray(ha) || !Array.isArray(hb) || !ha.length || !hb.length) return null;
  const A = bboxOf(ha), B = bboxOf(hb);
  if (!boxesTouch(A, B, margin)) return null;
  const pa = polygonOf(ha), pb = polygonOf(hb);
  if (!pa || !pb) {
    const x0 = Math.max(A[0], B[0]), y0 = Math.max(A[1], B[1]), x1 = Math.min(A[2], B[2]), y1 = Math.min(A[3], B[3]);
    return { at: [r1((x0 + x1) / 2), r1((y0 + y1) / 2)], px: Math.max(0, x1 - x0) * Math.max(0, y1 - y0), box: [x0, y0, x1, y1] };
  }
  const I = clipPoly(pa, pb), area = I.length >= 3 ? Math.abs(signedArea(I)) : 0;
  if (area > 1e-6) return { at: centroidOf(I), px: Math.round(area * 10) / 10, box: bboxOf(I) };
  const g = polyGap(pa, pb);
  return g.d <= margin ? { at: [r1(g.at[0]), r1(g.at[1])], px: 0, box: [g.at[0], g.at[1], g.at[0], g.at[1]] } : null;
}
/** the frame option as [W, H], or null */
const frameOf = f => (Array.isArray(f) && f.length >= 2 ? [+f[0], +f[1]] : f && Number.isFinite(f.w) && Number.isFinite(f.h) ? [f.w, f.h] : null);

/* ---------- the depth-order check ---------- */
/** the separating-axis verdicts of two world boxes: for each axis they are disjoint along, which box is nearer the
 *  eye (the one farther along it); a zero-thickness pair lying in one plane gives no verdict on that axis */
function verdictsOf(a, b, eps) {
  const out = [];
  for (let k = 0; k < 3; k++) {
    const aFirst = a[1][k] <= b[0][k] + eps, bFirst = b[1][k] <= a[0][k] + eps;
    if (aFirst === bFirst) continue;
    out.push({ k, near: aFirst ? 'b' : 'a' });
  }
  return out;
}
const painted = s => (typeof s.key === 'number' && Number.isFinite(s.key) ? s.key : undefined);
/** whether solid n (nearer) was painted after solid f: the greater key when both carry one and differ, else the
 *  later index in paint order */
function laterThan(n, f, iN, iF) {
  const kn = painted(n), kf = painted(f);
  if (kn !== undefined && kf !== undefined && kn !== kf) return kn > kf;
  return (n.i ?? iN) > (f.i ?? iF);
}
/** the depth-order check on the frame's solids (see the file header) */
export function depthOrder(solids, o = {}) {
  const margin = o.margin ?? 1, eps = o.eps ?? 1e-6, frame = frameOf(o.frame);
  const problems = [], undecidedPairs = [];
  let undecided = 0, noShape = 0, checked = 0, offFrame = 0;
  const S = [];
  (solids || []).forEach((s, i) => { if (hasBox(s)) S.push({ s, i }); else noShape++; });
  for (let x = 0; x < S.length; x++) for (let y = x + 1; y < S.length; y++) {
    const { s: a, i: ia } = S[x], { s: b, i: ib } = S[y];
    const ov = screenOverlap(a.hull, b.hull, margin);
    if (!ov) continue;
    if (frame && (ov.box[2] < 0 || ov.box[3] < 0 || ov.box[0] > frame[0] || ov.box[1] > frame[1])) { offFrame++; continue; }
    checked++;
    const V = verdictsOf(a.box, b.box, eps), na = nameOf(a, ia), nb = nameOf(b, ib);
    if (!V.length) { undecided++; undecidedPairs.push({ a: na, b: nb, at: ov.at, why: `${na} and ${nb} interpenetrate (disjoint along no axis)` }); continue; }
    if (V.some(v => v.near !== V[0].near)) { undecided++; undecidedPairs.push({ a: na, b: nb, at: ov.at, why: `${na} and ${nb} are disjoint along ${V.map(v => AXES[v.k]).join(' and ')} with opposite verdicts (they touch on screen within ${margin} px)` }); continue; }
    const near = V[0].near === 'a' ? a : b, far = V[0].near === 'a' ? b : a, iN = V[0].near === 'a' ? ia : ib, iF = V[0].near === 'a' ? ib : ia;
    if (laterThan(near, far, iN, iF)) continue;
    const k = V[0].k, ax = AXES[k], kn = painted(near), kf = painted(far);
    const keys = kn !== undefined && kf !== undefined ? ` (keys ${kn.toFixed(3)} and ${kf.toFixed(3)})` : '';
    const nN = nameOf(near, iN), nF = nameOf(far, iF);
    problems.push({
      a: nN, b: nF, ia: near.i ?? iN, ib: far.i ?? iF, axis: ax, at: ov.at, px: ov.px,
      why: `${nN} (#${near.i ?? iN}) is nearer than ${nF} (#${far.i ?? iF}) along ${ax} (its ${ax} starts at ${near.box[0][k].toFixed(3)} m, the other ends at ${far.box[1][k].toFixed(3)} m) but was painted first${keys}; ${ov.px ? `${ov.px} px² overlap` : 'they touch'} at ${ov.at[0]},${ov.at[1]}`,
      fix: FIX,
    });
  }
  return { problems, undecided, noShape, checked, offFrame, undecidedPairs };
}

/* ---------- the support listing ---------- */
/** the greatest separation of two world boxes over the three axes: negative when they interpenetrate on every axis */
const boxGap = (a, b) => Math.max(a[0][0] - b[1][0], b[0][0] - a[1][0], a[0][1] - b[1][1], b[0][1] - a[1][1], a[0][2] - b[1][2], b[0][2] - a[1][2]);
/** the least overlap of two world boxes over the three axes: how deep they interpenetrate when positive */
const boxSink = (a, b) => Math.min(Math.min(a[1][0], b[1][0]) - Math.max(a[0][0], b[0][0]), Math.min(a[1][1], b[1][1]) - Math.max(a[0][1], b[0][1]), Math.min(a[1][2], b[1][2]) - Math.max(a[0][2], b[0][2]));
/** the support listing on the frame's solids (see the file header) */
export function supports(solids, o = {}) {
  const touch = o.touch ?? .02, gW = o.groundW ?? 0, gEps = o.groundEps ?? .005, sunkBy = o.sunk ?? touch;
  const S = []; let noShape = 0;
  (solids || []).forEach((s, i) => { if (hasBox(s)) S.push({ s, i, name: nameOf(s, i) }); else noShape++; });
  const n = S.length, held = new Uint8Array(n), links = S.map(() => []), sunk = [], queue = [];
  for (let x = 0; x < n; x++) for (let y = x + 1; y < n; y++) {
    const a = S[x].s.box, b = S[y].s.box;
    if (boxGap(a, b) <= touch) { links[x].push(y); links[y].push(x); }
    if (boxSink(a, b) > sunkBy) sunk.push([S[x].name, S[y].name]);
  }
  let ground = 0;
  // grounded: the stage, or a w-min at or below the ground plane (w0 <= .005: the stage top is w = 0), or within touch above it
  S.forEach(({ s }, x) => { if (s.ground || s.box[0][2] <= gW + Math.max(touch, gEps)) { held[x] = 1; queue.push(x); ground++; } });
  while (queue.length) { const x = queue.pop(); for (const y of links[x]) if (!held[y]) { held[y] = 1; queue.push(y); } }
  const free = S.filter((_, x) => !held[x]).map(e => e.name);
  return { free, sunk, ground, noShape };
}
