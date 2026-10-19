// Pure route checks for QA v4 (ruling Q4), Node only: the vendored Anatomy audit's folds, crowding and selfOverlaps
// (kit/vendor/anatomy/audit.mjs, MIT, copied unmodified) run on the pipe routes kit/src/svg.ts regRoute records and
// window.render(t).routes returns when window.__geom is set; tools/routes.test.mjs proves each with a planted fault
// and a clean twin. AUD.auditOrExit touches process and is never called here.
//
// A route: { name?, points, r, P }. points is the route the tube builder was given, in the builder's units (the
// skill's: centimetres, what K.anatRoute makes of metres), [[u, v, w], ...]; r its radius in the same units, one
// number or one per point (a list is read as its mean where one number is needed, and per point for the tube's own
// shape); P the Projection the chunks were built for ({ origin: [x, y] px, scale, azimuth: 45, elevation: 35.264 },
// what K.anatProj builds for the camera). Every check projects, so routes are grouped by their Projection and each
// group is checked on its own; a route without one takes o.P, or is skipped and counted. A route without a name is #k.
//
// routeChecks(routes, { gap = 2, clear = 2, allow = [], P, folds, crowd, self })
//   -> { folds, crowding, selfOverlaps, allowed, problems: [{ kind, name, other?, at, screen, why, fix }], skipped }
//   folds: AUD.folds per group (a leg that turns more than 140° on screen for under 110° in 3-D is a fold; a bend of
//   over 90° round a radius under twice the tube's screen width is a pinch); crowding: AUD.crowding with gap and clear
//   in screen px (a bend or an end of one route whose outline comes within `gap` px of another's, after `allow`);
//   selfOverlaps: AUD.selfOverlaps on each route as an A.tube (an outline that folds back on itself on screen at a
//   bend tighter than the tube's half-width). `allow` is a list of [nameA, nameB, reason] (names as the audit matches
//   them: exact, a prefix before . : or #, or a trailing *): their crowding is accepted and listed under `allowed`
//   with the reason, so the report can say what was kept and why. o.folds, o.crowd and o.self pass extra options to
//   the three audit functions ({ fold, turn, pinch }, { bend, rods, links }, { fold, least }). problems is the three
//   lists in one, each entry with the audit report's words and a fix in the routing checklist's terms; at is the
//   world point in route units, screen the frame px.
// projectionAt(k, sx, sy, unit = 100): the Projection K.anatProj builds for a camera of k px per metre focused on the
//   origin at screen (sx, sy), in units of a metre / unit (tests and hand-made routes).
import * as AUD from '../kit/vendor/anatomy/audit.mjs';
import { iso } from '../kit/vendor/anatomy/iso-kit.mjs';

/** the skill's elevation that makes its camera isogen's, and its scale for k px per unit (kit/src/anatomy.ts) */
export const ANAT_ELEVATION = Math.atan(1 / Math.SQRT2) * 180 / Math.PI;
export const ANAT_SCALE = Math.cos(Math.PI / 6) / (Math.SQRT1_2 * Math.sqrt(1.6));
export const projectionAt = (k = 150, sx = 960, sy = 540, unit = 100) => ({ origin: [sx, sy], scale: k * ANAT_SCALE / unit, azimuth: 45, elevation: ANAT_ELEVATION });

const f2 = v => (Math.round(v * 100) / 100).toFixed(2);
const p3 = p => p.map(v => +v.toFixed(1));
const p2 = p => p.map(v => +v.toFixed(1));
/** the group key of a Projection: its four numbers */
const projKey = P => `${(+P.origin[0]).toFixed(3)},${(+P.origin[1]).toFixed(3)}|${(+P.scale).toFixed(6)}|${P.azimuth ?? ''}|${P.elevation ?? ''}`;
/** an allow entry checked: [nameA, nameB, reason?] of strings */
function allowEntry(e, i) {
  if (!Array.isArray(e) || e.length < 2 || typeof e[0] !== 'string' || typeof e[1] !== 'string' || (e.length > 2 && e[2] !== undefined && typeof e[2] !== 'string')) throw new TypeError(`routeChecks: allow[${i}] must be [nameA, nameB, reason]`);
  return { a: e[0], b: e[1], reason: e[2] || '' };
}
/** a registered route as the audit reads it: a name, numeric points, a scalar r and the per-point radii */
function routeOf(r, k) {
  const points = r.points.map(p => [+p[0], +p[1], +p[2]]);
  const radii = AUD.tube(points, Array.isArray(r.r) && r.r.length === points.length ? r.r.map(Number) : (Array.isArray(r.r) ? r.r.reduce((s, v) => s + +v, 0) / r.r.length : r.r)).radii;
  const scalar = typeof r.r === 'number' ? r.r : radii.reduce((s, v) => s + v, 0) / radii.length;
  return { ...(r.bundle ? { bundle: r.bundle } : {}), name: r.name !== undefined && r.name !== null && r.name !== '' ? String(r.name) : `#${k}`, points, r: scalar, radii };
}
/** the route checks on the frame's routes (see the file header) */
export function routeChecks(routes, o = {}) {
  const gap = o.gap ?? 2, clear = o.clear ?? 2, allow = (o.allow ?? []).map(allowEntry);
  const groups = new Map(); let skipped = 0;
  (routes || []).forEach((r, k) => {
    const P = (r && r.P) || o.P;
    if (!r || !P || !Array.isArray(r.points) || r.points.length < 2 || !(typeof r.r === 'number' || (Array.isArray(r.r) && r.r.length))) { skipped++; return; }
    const key = projKey(P);
    if (!groups.has(key)) groups.set(key, { P, routes: [] });
    groups.get(key).routes.push(routeOf(r, k));
  });
  const folds = [], crowding = [], allowed = [], selfOverlaps = [], problems = [];
  for (const { P, routes: rs } of groups.values()) {
    const bends = AUD.folds(rs, P, { ...(o.folds || {}) });
    folds.push(...bends);
    for (const b of bends) problems.push(b.kind === 'pinch'
      ? { kind: 'pinch', name: b.name, at: p3(b.at), screen: p2(iso(b.at, P)), why: `${b.name} turns ${b.flatTurn.toFixed(0)}° on screen round a ${f2(b.radius)} px bend, under ${f2(b.width * 2)} px for a ${f2(b.width)} px tube`, fix: 'fillet the bend at 2.6 radii or turn inside a ball' }
      : { kind: 'fold', name: b.name, at: p3(b.at), screen: p2(iso(b.at, P)), why: `${b.name} turns ${b.flatTurn.toFixed(0)}° on screen for ${b.realTurn.toFixed(0)}° in 3D`, fix: 'route the leg across the screen (never along the eye) and turn inside a ball' });
    const crowdOpt = { gap, clear, ...(o.crowd || {}) };
    const kept = AUD.crowding(rs, P, { ...crowdOpt, allow: allow.map(e => [e.a, e.b]) });
    crowding.push(...kept);
    for (const c of kept) problems.push({ kind: 'crowding', name: c.a, other: c.b, where: c.where, at: p3(c.at), screen: p2(c.screen), gap: +c.gap.toFixed(2), why: `${c.a} ${c.where} × ${c.b}: outlines ${c.gap < 0 ? `overlap ${f2(-c.gap)}` : `${f2(c.gap)} apart`} px, ${f2(c.depth)} apart in depth`, fix: 'move the leg (skin + 1.5 r from structure, a visible gap at a crossing) or allow the pair with a one-line reason' });
    if (allow.length) {
      // the pairs the allow list took out: the same run without it, less what it kept (one entry per pair either way)
      const seen = new Set(kept.map(c => `${c.a}|${c.b}`));
      for (const c of AUD.crowding(rs, P, { ...crowdOpt, allow: [] })) if (!seen.has(`${c.a}|${c.b}`)) {
        const e = allow.find(x => (matches(x.a, c.a) && matches(x.b, c.b)) || (matches(x.b, c.a) && matches(x.a, c.b)));
        allowed.push({ ...c, reason: e ? e.reason : '' });
      }
    }
    const self = AUD.selfOverlaps(rs.map(r => ({ name: r.name, route: r.name, shapes: [AUD.tube(r.points, r.radii)] })), P, { ...(o.self || {}) });
    selfOverlaps.push(...self);
    for (const s of self) problems.push({ kind: 'self-overlap', name: s.name, at: p3(s.at), screen: p2(s.screen), why: `${s.name}: its outline folds back on screen, the line turns on a ${f2(s.radius)} px radius, under its ${f2(s.width)} px half-width`, fix: 'widen the bend (fillet at 2.6 radii) or route it across the screen' });
  }
  return { folds, crowding, selfOverlaps, allowed, problems, skipped };
}
/* matches: re-expressed from the Anatomy skill, kit/audit.mjs lines 804-809 (`matches`), commit 1482e84, MIT (licence
 * text in kit/vendor/anatomy/LICENSE): the audit's name match, so the `allowed` listing names the entry that took a
 * pair out exactly as the vendored crowding() applied it. */
/** whether a name matches an allow pattern: exact, a prefix before . : or #, or a trailing * */
const matches = (pat, name) => (pat.endsWith('*') ? name.startsWith(pat.slice(0, -1)) : name === pat || name.startsWith(pat + '.') || name.startsWith(pat + ':') || name.startsWith(pat + '#'));
