/* How a typhoon spins up: ONE world, opened in place, and its beat library (SCHEMATIC, NOT TO SCALE).
 * Level L1: a block of tropical SEA (its warm top layer on the section faces) and, standing on it, the storm CUT THROUGH
 * its centre: a slice of cloud showing the EYE (an open column), the EYEWALL (a ring of towering thunderstorms, cut on
 * both sides), the anvil CLOUD SHIELD on top and two spiral RAINBANDS further out. Dashed rings ghost the full storm's
 * extent. On the slice's face the in-up-out circulation runs: INFLOW along the sea, UP in the eyewall, OUTFLOW at the
 * top, sinking air in the eye. On the sea round it, spiral arms of inflowing air and arrows of the SPIN (anticlockwise,
 * seen from above, north of the equator). Magnifiers open a patch of sea surface (water evaporating), the rising air
 * (vapour condensing into a droplet, giving off heat) and the inflow seen from above (turned by Earth's rotation).
 * Every motion is a pure function of the beat clock; every number on screen is an item's or a caption's text
 * (script.md sources each). */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A, clamp, inOut, lerp, f1, col, live, page } = K;
const pathEl = K.path;
const has = (b: Clock, id: string) => !!b.items[id];
const frac = (x: number) => ((x % 1) + 1) % 1;

/* ================= the world (units: schematic; the storm is far wider than it is tall) ================= */
const SEA = { u0: -12, u1: 12, v0: -6, v1: 6, d: 2, warm: .8 };
const SL = .7;                                   // the slice's half-thickness (v)
const EYE0 = 1.4;                                // the eye's radius at the cloud base
type WS = { lit?: string; litK?: number; pw?: number; cool?: number; inflow?: number; up?: number; out?: number; sink?: number; evap?: number; spin?: number; arms?: number };
type P2 = [number, number];

/** the storm's right half in (u, z), anticlockwise; the left half is its mirror. pw (0..1) shrinks it as it weakens */
function halves(pw: number) {
  const hs = lerp(.55, 1, pw), wsc = lerp(.7, 1, pw), H = 8.6 * hs;
  const anvil: P2[] = [[3.4, 5.7 * hs], [9.6 * wsc, 7.0 * hs], [11.2 * wsc, 7.6 * hs], [10.4 * wsc, 8.2 * hs], [6.5 * wsc, 8.55 * hs], [3.0, H - .1]];
  const band1: P2[] = [[6.0 * wsc, .6], [7.3 * wsc, .6], [7.2 * wsc, 3.6 * hs], [6.8 * wsc, 4.1 * hs], [6.2 * wsc, 3.8 * hs]];
  const band2: P2[] = [[8.6 * wsc, .6], [9.6 * wsc, .6], [9.5 * wsc, 2.6 * hs], [9.1 * wsc, 3.0 * hs], [8.7 * wsc, 2.7 * hs]];
  const eyewall: P2[] = [[EYE0, .6], [3.5, .6], [3.8, 6.2 * hs], [2.9, H], [2.5, H - .3], [EYE0 + .12 * (H - .5), H - .5]];
  const mirror = (p: P2[]): P2[] => p.map(([u, z]) => [-u, z] as P2).reverse();
  return { parts: [anvil, band1, band2, mirror(anvil), mirror(band1), mirror(band2)].map(p => cloudify(p)), eyewalls: [eyewall, mirror(eyewall)].map(p => cloudify(p)), H, hs, wsc };
}
/** a cloud outline: every edge but the flat base bulges out in small scallops (puffs) */
function cloudify(poly: P2[], step = 1.05, amp = .32): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], du = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(du, dz) || 1;
    const nu = dz / len, nz = -du / len;
    out.push(a);
    if (nz < -.7 || len < .3) continue;          // the flat cloud base, and tiny edges, stay straight
    const m = Math.max(1, Math.round(len / step));
    for (let j = 0; j < m; j++) for (const f of [.2, .5, .8]) { const s0 = (j + f) / m, bump = amp * Math.sin(Math.PI * f); out.push([a[0] + du * s0 + nu * bump, a[1] + dz * s0 + nz * bump]); }
  }
  return out;
}
/** a slab of cloud: the back face, the walls the viewer sees, the front face (a slice of the storm, v in [-SL, SL]) */
function slab(c: Cam, poly: P2[], fill: string, fillLit: string, k: number) {
  const S = (u: number, v: number, z: number) => scr(c, [u, v, z]);
  const st = col('air', 'stroke');
  let s = pathEl(poly.map(([u, z]) => S(u, -SL, z)), st, 1.2, { close: true, fill: col('air', 'shade') });
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], nu = b[1] - a[1], nz = -(b[0] - a[0]);
    if (nu + nz <= 0) continue;                  // faces away from the viewer
    s += pathEl([S(a[0], -SL, a[1]), S(b[0], -SL, b[1]), S(b[0], SL, b[1]), S(a[0], SL, a[1])], col('air', 'mid'), .8, { close: true, fill: col('air', 'mid') });
  }
  const f = k <= .003 ? fill : k >= .999 ? fillLit : K.mixHex(fill, fillLit, k);
  return s + pathEl(poly.map(([u, z]) => S(u, SL, z)), st, 1.6, { close: true, fill: f });
}
/** the sea: the top, and the front and right section faces with the warm layer over the cooler deep */
function sea(c: Cam, ws: WS) {
  const S = (u: number, v: number, z: number) => scr(c, [u, v, z]);
  const { u0, u1, v0, v1, d, warm } = SEA, dark = K.isDark();
  const WARM = col('water', dark ? 'shade' : 'face'), COLD = col('water', dark ? 'face' : 'shade');
  const lit = ws.lit === 'warm' ? (ws.litK ?? 1) : 0, cool = ws.cool ?? 0;
  const warmF0 = cool > 0 ? K.mixHex(WARM, COLD, cool) : WARM, warmF = lit > 0 ? K.mixHex(warmF0, col('water', 'face', 'lit'), lit) : warmF0;
  const st = col('water', 'stroke'), stW = lit > .5 ? live('water') : st;
  let s = pathEl([S(u0, v0, 0), S(u1, v0, 0), S(u1, v1, 0), S(u0, v1, 0)], st, 1.3, { close: true, fill: cool > 0 ? K.mixHex(col('water', 'mid'), COLD, .55 * cool) : col('water', 'mid') });
  // the front face (v = v1) and the right face (u = u1): cool deep, warm layer on top
  s += pathEl([S(u0, v1, -warm), S(u1, v1, -warm), S(u1, v1, -d), S(u0, v1, -d)], st, 1.3, { close: true, fill: COLD });
  s += pathEl([S(u1, v0, -warm), S(u1, v1, -warm), S(u1, v1, -d), S(u1, v0, -d)], st, 1.3, { close: true, fill: COLD });
  s += pathEl([S(u0, v1, 0), S(u1, v1, 0), S(u1, v1, -warm), S(u0, v1, -warm)], stW, lit > .5 ? 2.4 : 1.3, { close: true, fill: warmF });
  s += pathEl([S(u1, v0, 0), S(u1, v1, 0), S(u1, v1, -warm), S(u1, v0, -warm)], stW, lit > .5 ? 2.4 : 1.3, { close: true, fill: warmF });
  // faint strata in the deep
  s += pathEl([S(u0, v1 + .01, -1.4), S(u1, v1 + .01, -1.4), S(u1 + .01, v0, -1.4)], st, 1, { dash: '4 7', op: .35 });
  return s;
}
/* the flows (comets on paths): each beat sets how strongly each runs; live = the beat's phenomenon */
const FL = (o: number) => ({ op: o, live: o > .85 });
/** comets on a world path: live ones in the air colour that keeps 3:1 on `on`, resting ones grey */
function comets(c: Cam, pts: V3[], phase: number, o: number, on: string, n = 3, len = 1.2) {
  if (o <= .003 || pts.length < 2) return '';
  const lv = o > .85, colr = lv ? K.markOn('air', on, 3.4) : col('air', 'shade');
  if (lv) K.mark('flow', colr, o, on);
  let L = 0; const acc = [0]; for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); acc.push(L); }
  const at = (d: number) => { for (let i = 1; i < acc.length; i++) if (d <= acc[i]) { const f = (d - acc[i - 1]) / ((acc[i] - acc[i - 1]) || 1); return scr(c, [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f), lerp(pts[i - 1][2], pts[i][2], f)]); } return scr(c, pts[pts.length - 1]); };
  let out = '';
  const fade = L * .12;
  for (let k = 0; k < n; k++) {
    const d = ((phase + k * L / n) % L + L) % L, f = clamp(d / fade) * clamp((L - d) / fade);
    if (f <= 0) continue;
    const a = at(Math.max(0, d - len)), b = at(d);
    out += `<path d="M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}" stroke="${colr}" stroke-width="${f1(2.6 * K.SW)}" stroke-linecap="round"${K.opAttr(Math.min(1, o * (lv ? 1 : 1.6)) * f)}/>`;
  }
  return out;
}
function flows(c: Cam, t: number, ws: WS) {
  let s = '';
  const y = SL + .03, litUp = ws.lit === 'eyewall' || ws.lit === 'core', onCloud = litUp && (ws.litK ?? 1) > .5 ? col('air', 'face', 'lit') : K.isDark() ? K.mixHex(col('air', 'face'), '#ffffff', .16) : col('air', 'face'), onSea = col('water', 'mid');
  const run = (pts: V3[], ph: number, o: number, on: string, n = 3, len = 1.2) => comets(c, pts, ph, o, on, n, len);
  const pw = ws.pw ?? 1;
  const { H, wsc } = halves(pw);
  for (const sg of [1, -1]) {
    if ((ws.inflow ?? 0) > .01) s += run([[sg * 11.5, y, .3], [sg * 7, y, .3], [sg * 3.2, y, .3]], t * 3.2 + (sg > 0 ? 0 : 2), (ws.inflow ?? 0) * pw, onSea, 4, 1.1);
    if ((ws.up ?? 0) > .01) s += run([[sg * 2.8, y, .9], [sg * 2.8, y, H * .5], [sg * 2.75, y, H - .9]], t * 3 + (sg > 0 ? 1 : 3), (ws.up ?? 0) * pw, onCloud, 3, 1.1);
    if ((ws.out ?? 0) > .01) s += run([[sg * 3.1, y, H - .6], [sg * 7, y, H - .75], [sg * 10.2 * wsc, y, 7.6 * lerp(.55, 1, pw) - .5]], t * 3 + (sg > 0 ? .5 : 2.5), (ws.out ?? 0) * pw, onCloud, 3, 1.1);
  }
  if ((ws.sink ?? 0) > .01) s += run([[0, y, H - .4], [0, y, 4], [0, y, 1.2]], t * 2.2, (ws.sink ?? 0) * pw, onSea, 3, 1.0);
  // evaporation: short comets rising off the warm sea, round the storm
  if ((ws.evap ?? 0) > .01) [[6, 3.5], [9, 1.5], [-5, 4], [-9, 2.5], [3, 5], [10, 4.5]].forEach(([u, v], i) => {
    s += run([[u, v, .05], [u, v, 1.6]], t * 1.1 + i * .37, ws.evap ?? 0, onSea, 2, .7);
  });
  // spiral arms of inflowing air on the sea, anticlockwise inward as seen from above (the projection mirrors +u/+v, so
  // turning from +u toward -v reads anticlockwise on screen)
  if ((ws.arms ?? 0) > .01) for (let k = 0; k < 3; k++) {
    const pts: V3[] = [];
    for (let i = 0; i <= 24; i++) { const f = i / 24, th = k * Math.PI * 2 / 3 + f * Math.PI * 1.25, r = lerp(10.5, 4.2, f); pts.push([r * Math.cos(th), -r * Math.sin(th) * .52, .12]); }
    s += run(pts, t * 3.4 + k * 2, (ws.arms ?? 0) * pw, onSea, 4, 1.2);
  }
  return s;
}
/** the spin: three arrows round the storm on the sea, anticlockwise as seen from above (on screen) */
function spinArrows(c: Cam, t: number, o: number, pw: number) {
  if (o <= .01) return '';
  const colr = o > .85 ? K.markOn('air', col('water', 'mid'), 3.6) : page().muted, ph = t * .35;
  let s = '';
  for (let k = 0; k < 3; k++) { const a0 = k * Math.PI * 2 / 3 + ph; s += K.arcArrow(c, [0, 0, .25], [1, 0, 0], [0, -.75, 0], 6.4 * lerp(.8, 1, pw), a0, a0 + 1.4, colr, 1, Math.min(1, o * (o > .85 ? 1 : 1.4)), col('water', 'mid')); }
  return s;
}
/** the ghosted full storm: dashed rings for its cloud-top edge and its base */
function ghost(c: Cam, pw: number) {
  const r = 11.2 * lerp(.7, 1, pw), h = 7.6 * lerp(.55, 1, pw), ring = (z: number, rr: number, f: number) => Array.from({ length: 73 }, (_, i) => scr(c, [rr * Math.cos(i / 72 * Math.PI * 2), rr * Math.sin(i / 72 * Math.PI * 2) * f, z]));
  return pathEl(ring(h, r, .9), page().muted, 1.2, { dash: '6 7', op: .55 }) + pathEl(ring(.6, r * .95, .52), page().muted, 1.1, { dash: '4 8', op: .4 });
}
function draw(v: View, t: number) {
  const c = v.cam, ws: WS = v.ws || {};
  K.setLOD(c.k);
  const pw = ws.pw ?? 1, { parts, eyewalls } = halves(pw);
  const lk = ws.litK ?? 1, face = K.isDark() ? K.mixHex(col('air', 'face'), '#ffffff', .16) : col('air', 'face'), litF = col('air', 'face', 'lit');
  let s = sea(c, ws) + ghost(c, pw);
  // the flows on the sea behind and round the slice, then the slice, then the flows on its face
  const back: WS = { ...ws, inflow: 0, up: 0, out: 0, sink: 0 }, front: WS = { ...ws, evap: 0, arms: 0 };
  s += flows(c, t, back) + spinArrows(c, t, ws.spin ?? 0, pw);
  const whole = ws.lit === 'cloud' ? lk : 0;
  parts.forEach(p => { s += slab(c, p, face, litF, whole); });
  const wallK = ws.lit === 'eyewall' || ws.lit === 'core' ? lk : whole;
  eyewalls.forEach(p => { s += slab(c, p, face, litF, wallK); });
  if ((ws.lit === 'eye' || ws.lit === 'core') && lk > .003) { const { H } = halves(pw); s += pathEl([[-EYE0 + .05, .6], [EYE0 - .05, .6], [EYE0 + .12 * (H - .5) - .05, H - .5], [-(EYE0 + .12 * (H - .5)) + .05, H - .5]].map(([u, z]) => scr(c, [u, SL + .01, z])), K.markOn('air', page().bg, 3.6), 2.4, { close: true, dash: '7 5', op: lk }); }
  s += flows(c, t, front);
  return s;
}

/* ================= the magnifiers (screen space) ================= */
/** a patch of sea surface: water molecules leaving the warm water as vapour */
function evapIn(C0: number[], R: number, t: number) {
  const X = (k: number) => C0[0] + k * R, Y = (k: number) => C0[1] + k * R;
  let s = pathEl([[X(-1.2), Y(.25)], [X(1.2), Y(.25)], [X(1.2), Y(1.2)], [X(-1.2), Y(1.2)]], col('water', 'stroke'), 0, { close: true, fill: col('water', K.isDark() ? 'shade' : 'face') });
  s += pathEl([[X(-1.1), Y(.25)], [X(1.1), Y(.25)]], col('water', 'stroke'), 2.4);
  const dot = (x: number, y: number, r: number, f: string, op = 1) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${f}"${K.opAttr(op)}/>`;
  // molecules jostling in the water; some leave and rise as vapour
  for (let i = 0; i < 14; i++) { const x = X(-.8 + (i % 7) * .27), y = Y(.45 + Math.floor(i / 7) * .22) + Math.sin(t * 3 + i) * R * .03; s += dot(x + Math.cos(t * 2.3 + i * 1.7) * R * .03, y, R * .045, col('water', 'stroke'), .7); }
  const vc = live('air');
  for (let i = 0; i < 6; i++) { const k = frac(t * .32 + i / 6), x = X(-.65 + i * .26 + Math.sin(k * 6 + i) * .05), y = lerp(Y(.25), Y(-.8), k); s += dot(x, y, R * .05, vc, Math.sin(Math.PI * k)); }
  K.mark('vapour', vc, 1, page().surface);
  return s;
}
/** the rising air: vapour gathering into a droplet, heat leaving it */
function condIn(C0: number[], R: number, t: number) {
  const X = (k: number) => C0[0] + k * R, Y = (k: number) => C0[1] + k * R, P = 5, k = frac(t / P);
  const dot = (x: number, y: number, r: number, f: string, op = 1, st = '') => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${f}"${st}${K.opAttr(op)}/>`;
  const vc = live('air'), hot = K.markOn('power', page().surface, 3.6);
  let s = '';
  // vapour drifting in toward the centre
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + .3, r = lerp(.75, .12, Math.min(1, k * 2.8 + (i % 3) * .05)); s += dot(X(r * Math.cos(a)), Y(r * Math.sin(a)), R * .045, vc, clamp(k / .06) * (1 - clamp((k - .3) / .06))); }
  // the droplet grows once they have gathered
  const g = clamp((k - .3) / .1) * (1 - clamp((k - .94) / .06));
  if (g > .01) s += dot(X(0), Y(0), R * .15 * g, K.markOn('water', page().surface, 3.2), 1, ` stroke="${col('water', 'stroke')}" stroke-width="2"`);
  // heat leaving the droplet: short wavy strokes moving outward
  const h = clamp((k - .38) / .08) * (1 - clamp((k - .92) / .08));
  if (h > .01) for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2, r0 = .2 + .35 * clamp((k - .38) / .54), pts: number[][] = [];
    for (let j = 0; j <= 8; j++) { const r = r0 + j * .03, w = Math.sin(j * 1.6) * .025; pts.push([X(r * Math.cos(a) - w * Math.sin(a)), Y(r * Math.sin(a) + w * Math.cos(a))]); }
    s += pathEl(pts, hot, 3, { op: h });
  }
  K.mark('vapour', vc, 1, page().surface); K.mark('heat', hot, 1, page().surface);
  return s;
}
/** the inflow seen from above: air heading straight for the low is turned (right, north of the equator) into an
 *  anticlockwise spiral */
function spinIn(C0: number[], R: number, t: number) {
  const X = (k: number) => C0[0] + k * R, Y = (k: number) => C0[1] + k * R;
  const lc = live('air'), mut = page().muted;
  let s = `<circle cx="${f1(X(0))}" cy="${f1(Y(0))}" r="${f1(R * .07)}" fill="${col('air', 'stroke')}"/>`;
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    // where the air was heading: straight in (dashed)
    s += pathEl([[X(.82 * Math.cos(a)), Y(.82 * Math.sin(a))], [X(.2 * Math.cos(a)), Y(.2 * Math.sin(a))]], mut, 2, { dash: '6 6', op: .8 });
    // where it goes: turned, spiralling in anticlockwise (screen angle decreasing)
    const pts: number[][] = [];
    for (let j = 0; j <= 20; j++) { const f = j / 20, r = lerp(.82, .22, f), ph = a - 1.3 * f; pts.push([X(r * Math.cos(ph)), Y(r * Math.sin(ph))]); }
    s += pathEl(pts.slice(0, -1), lc, 3.4) + pathEl(pts.slice(0, -1), page().surface, 1.4, { dash: '5 12', off: -t * 26 });
    const e = pts[pts.length - 1], p = pts[pts.length - 3];
    s += K.headAt(e, Math.atan2(e[1] - p[1], e[0] - p[0]), 16, lc);
    // a comet riding each turned path
    for (const off of [0, .5]) { const kk = frac(t * .35 + i * .25 + off), q = pts[Math.min(20, Math.floor(kk * 20))]; s += `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(R * .05)}" fill="${lc}"${K.opAttr(Math.sin(Math.PI * kk))}/>`; }
  }
  K.mark('turned', lc, 1, page().surface);
  return s;
}
function bubbleIn(C0: number[], R: number, t: number, mode: string) {
  let s = `<circle cx="${f1(C0[0])}" cy="${f1(C0[1])}" r="${f1(R + 2)}" fill="${page().surface}"/>`;
  if (mode === 'evap') s += evapIn(C0, R, t);
  else if (mode === 'cond') s += condIn(C0, R, t);
  else if (mode === 'spin') s += spinIn(C0, R, t);
  return s;
}
const BUB = () => A({ c: [1330, 410], r: 215 }, { c: [520, 955], r: 190 });
const BP = (kx: number, ky: number) => { const B = BUB(); return [B.c[0] + kx * B.r, B.c[1] + ky * B.r]; };
const magTag = (b: Clock, id: string, t: number) => { if (!has(b, id)) return ''; const B = BUB(); const p = A([B.c[0] + B.r * .7, B.c[1] - B.r - 26], [K.FR.safe.x0 + 4, B.c[1] - B.r - 22]); return K.tagItem(b, id, t, p[0], p[1], 'start'); };
/** just outside the ring in 16:9 (left or right of it); beside it on a phone */
const sideTag = (b: Clock, id: string, t: number, kx: number, ky: number) => {
  if (!has(b, id)) return '';
  const B = BUB(), w = [kx < 0 ? B.c[0] - B.r - 16 : B.c[0] + B.r + 16, B.c[1] + ky * B.r];
  const p = A(w, kx < 0 ? [K.FR.safe.x0 + 4, B.c[1] + B.r * .25] : [B.c[0] + B.r + 14, B.c[1] - B.r * .35]);
  return K.tagItem(b, id, t, p[0], p[1], A(kx < 0 ? 'end' : 'start', 'start') as any);
};
function magnifier(b: Clock, t: number, c: Cam, src: V3, mode: string, id: string) {
  const B = BUB(), leave = b.unreveal(t, .8), t0 = b.revealStart;
  const bb: K.Bubble = { src: scr(c, src), r1: A(28, 24), c: B.c, r2: B.r, acc: K.accent('air'), chipId: id, cone: 'apart', inner: () => bubbleIn(B.c, B.r, t, mode) };
  const inBeat = t >= b.a && t <= b.b;
  return (inBeat ? K.bubbleCone(bb, t - t0, leave) : '') + K.bubble(bb, t - t0, leave);
}

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const C = {
  /** the sea and the whole slice */
  wide: () => A(cam(31, [0, 0, 3], 590, 500), cam(22, [0, 0, 3], 500, 1200)),
  /** the eyewall and the eye, closer */
  close: () => A(cam(62, [1.2, 0, 4.4], 560, 560), cam(46, [1, 0, 4.4], 470, 1120)),
  /** the world on the left (16:9) or low (9:16) under a magnifier */
  side: () => A(cam(24, [0, 0, 3], 520, 640), cam(18, [0, 0, 3], 500, 1290)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
const P = (c: Cam, q: V3) => scr(c, q) as [number, number];
/** captions anchor on the sea's back edge, right of the storm (still) */
const seaCap = (c: Cam) => A(capH(P(c, [9, SEA.v0, 0]), 'right', { x: 1180 }), capV(P(c, [9, SEA.v0, 0]), 'top'));
const capBub = (): K.CapPlaceLike => { const B = BUB(); return A(capH([B.c[0], B.c[1] + B.r], 'down', { y: B.c[1] + B.r + 60 }), capV([B.c[0], B.c[1] - B.r], 'top')); };
const lab = (b: Clock, id: string, t: number, c: Cam, q: V3, h: number[], v: number[], ah: 'start' | 'end' = 'start', av: 'start' | 'end' = 'start') => {
  if (!has(b, id)) return '';
  const p = P(c, q);
  return K.label(b, id, t, p, A([p[0] + h[0], p[1] + h[1]], [p[0] + v[0], p[1] + v[1]]), A(ah, av) as any);
};

/* the tag: ONE, carried from the first beat to the end */
const NTS = { id: 'nts', text: 'SCHEMATIC · NOT TO SCALE', phase: 'reveal' as const, at: .3, until: 'keep' as const };
const ntsTag = (b: Clock, t: number) => { if (!has(b, 'nts')) return ''; const p = A([K.FR.safe.x0 + 4, 930], [K.FR.safe.x0 + 4, 1468]); return K.tagItem(b, 'nts', t, p[0], p[1], 'start'); };

/* continuity: each flow's strength in each beat; a beat starts from where the one before ended */
type Fl = { inflow: number; up: number; out: number; sink: number; evap: number; spin: number; arms: number };
const R = .45, L = 1;                            // at rest (grey) | live (the beat's phenomenon)
const FLOWS: Record<string, Fl> = {
  hook: { inflow: R, up: R, out: R, sink: R, evap: R, spin: L, arms: R },
  warm: { inflow: R, up: R, out: R, sink: R, evap: R, spin: R, arms: R },
  evap: { inflow: R, up: R, out: R, sink: R, evap: L, spin: R, arms: R },
  rise: { inflow: R, up: L, out: R, sink: R, evap: R, spin: R, arms: R },
  core: { inflow: R, up: L, out: R, sink: R, evap: R, spin: R, arms: R },
  inflow: { inflow: L, up: R, out: R, sink: R, evap: R, spin: R, arms: L },
  spin: { inflow: R, up: R, out: R, sink: R, evap: R, spin: L, arms: L },
  eyewall: { inflow: R, up: L, out: R, sink: R, evap: R, spin: R, arms: R },
  eye: { inflow: R, up: R, out: R, sink: L, evap: R, spin: R, arms: R },
  outflow: { inflow: R, up: R, out: L, sink: R, evap: R, spin: R, arms: R },
  fade: { inflow: R, up: R, out: R, sink: R, evap: R, spin: R, arms: R },
  'r-fuel': { inflow: R, up: R, out: R, sink: R, evap: L, spin: R, arms: R },
  'r-engine': { inflow: L, up: L, out: R, sink: R, evap: R, spin: R, arms: R },
  'r-spin': { inflow: R, up: R, out: R, sink: L, evap: R, spin: L, arms: L },
  hold: { inflow: R, up: R, out: R, sink: R, evap: R, spin: R, arms: R },
};
const into = (b: Clock, t: number, d = 1.2) => inOut(clamp((t - b.a) / Math.max(.6, Math.min(d, b.b - b.a))));
const litK = (b: Clock, t: number) => clamp((t - b.textAt + .35) / .35) * (1 - clamp((t - b.readEnd) / .35));
/** the flows for this beat at t, blended in from the beat before */
function fl(b: Clock, t: number): Fl {
  const to = FLOWS[b.id] || FLOWS.hold, from = (b.prev && FLOWS[b.prev.id]) || to, k = into(b, t), o: any = {};
  (Object.keys(to) as (keyof Fl)[]).forEach(key => { o[key] = lerp(from[key], to[key], k); });
  return o;
}
/* the weakening (the fade beat's ACTION, after its label) and its carry-over into the recap */
const FADE_T = 1.25, FADE_D = 6;
function fadeK(b: Clock, t: number) {
  const t0 = has(b, 'cw') ? b.at('cw') + FADE_T : b.settleEnd + 1;
  return inOut(clamp((t - t0) / FADE_D));
}
const ws0 = (b: Clock, t: number, extra: WS = {}): WS => ({ ...fl(b, t), pw: 1, ...extra });

/* ================= the beat library (captions are filled from the sources in script.md) ================= */
const beats: Record<string, BeatDef> = {
  /* 01 the hook: a super typhoon, and the question */
  hook: {
    acc: 'air',
    text: 'Last week Super Typhoon In-fa spun up over the western Pacific, with winds of about 240 km/h. What powers a storm like that?',
    short: 'Last week Super Typhoon In-fa spun up over the western Pacific, with winds of about 240 km/h. What powers it?',
    shot: C.wide,
    items: [NTS, { id: 'ct', text: 'THE STORM, CUT THROUGH', phase: 'reveal', at: .6, until: 'beat' }, { id: 'ey', text: 'EYE', at: 1.2 }, { id: 'ws', text: 'WARM SEA', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      let over = ntsTag(b, t) + ctTag(b, t);
      over += lab(b, 'ey', t, c, [0, SL, 6.5], [-110, -150], [-80, -120], 'end', 'end');
      over += lab(b, 'ws', t, c, [-6, SEA.v1, -.4], [-40, 110], [10, 110], 'end');
      return { level: 'L1', cam: c, ws: ws0(b, t), over, cap: seaCap(c) };
    },
  },
  /* 02 the fuel: warm sea, at least about 26.5 C through the top 50 m or so */
  warm: {
    acc: 'water',
    text: 'It needs a warm sea: water of at least about 26.5 °C, warm through its top 50 metres or so.',
    short: 'It needs a warm sea: at least about 26.5 °C, warm through its top 50 metres or so.',
    shot: C.wide,
    items: [NTS, { id: 'tc', text: 'AT LEAST 26.5 °C', at: 1.2 }, { id: 'wl', text: 'WARM TO ≈ 50 METRES DOWN', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      let over = ntsTag(b, t);
      over += lab(b, 'tc', t, c, A([SEA.u1, 2, -.4], [-4, SEA.v1, -.4]) as V3, [60, 80], [-20, 110], 'start', 'start');
      over += lab(b, 'wl', t, c, [-4, SEA.v1, -.4], [-60, 120], [-20, 110], 'end');
      return { level: 'L1', cam: c, ws: ws0(b, t, { lit: 'warm', litK: litK(b, t) }), over, cap: seaCap(c) };
    },
  },
  /* 03 the fuel: evaporation */
  evap: {
    acc: 'air',
    text: 'Warm water evaporates into the air above it. That warm, moist air is the storm’s fuel.',
    short: 'Warm water evaporates into the air above it. That warm, moist air is the storm’s fuel.',
    shot: C.side, reveal: .7, push: 0,
    items: [NTS, { id: 'me', text: 'THE SEA SURFACE', phase: 'reveal', at: .5, until: 'read' }, { id: 'vp', text: 'VAPOUR', at: 1.2 }, { id: 'wt', text: 'WARM WATER', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + magnifier(b, t, c, [6, 3.5, .05], 'evap', 'me') + magTag(b, 'me', t) + sideTag(b, 'vp', t, 1, -.45) + sideTag(b, 'wt', t, -1, .62);
      return { level: 'L1', cam: c, ws: ws0(b, t), over, cap: capBub() };
    },
  },
  /* 04 the engine: rising, condensing, giving off heat */
  rise: {
    acc: 'air',
    text: 'The moist air rises and cools. Its vapour condenses into cloud droplets, giving off the heat it carried up.',
    short: 'The moist air rises and cools. Its vapour condenses into cloud droplets, giving off heat.',
    shot: C.side, reveal: .7, push: 0,
    items: [NTS, { id: 'mr', text: 'IN THE RISING AIR', phase: 'reveal', at: .5, until: 'read' }, { id: 'dr', text: 'DROPLET', at: 1.2 }, { id: 'ht', text: 'HEAT', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + magnifier(b, t, c, [2.8, SL, 4.5], 'cond', 'mr') + magTag(b, 'mr', t) + sideTag(b, 'dr', t, -1, .3) + sideTag(b, 'ht', t, 1, -.45);
      return { level: 'L1', cam: c, ws: ws0(b, t), over, cap: capBub() };
    },
  },
  /* 05 the engine: a warm core, falling pressure */
  core: {
    acc: 'air',
    text: 'That heat warms the storm’s core, so the air keeps rising, and the pressure at the sea surface falls.',
    short: 'That heat warms the storm’s core, so the air keeps rising and pressure at the sea surface falls.',
    shot: C.wide,
    items: [NTS, { id: 'wc', text: 'WARM CORE', at: 1.2 }, { id: 'lp', text: 'LOW PRESSURE', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      let over = ntsTag(b, t);
      over += lab(b, 'wc', t, c, [-3, SL, 5], [-130, -90], [-90, -110], 'end', 'end');
      over += lab(b, 'lp', t, c, [0, SL, .6], [-40, 150], [-30, 95], 'end');
      return { level: 'L1', cam: c, ws: ws0(b, t, { lit: 'core', litK: litK(b, t) }), over, cap: seaCap(c) };
    },
  },
  /* 06 the spin: air rushes in */
  inflow: {
    acc: 'air',
    text: 'Air rushes in along the sea toward the low, picking up more heat and moisture as it comes.',
    short: 'Air rushes in along the sea toward the low, picking up more heat and moisture.',
    shot: C.wide,
    items: [NTS, { id: 'in', text: 'INFLOW', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'in', t, c, [8.5, SL, .3], [40, 110], [10, 120]);
      return { level: 'L1', cam: c, ws: ws0(b, t), over, cap: seaCap(c) };
    },
  },
  /* 07 the spin: Earth's rotation turns it */
  spin: {
    acc: 'air',
    text: 'Earth’s rotation turns the incoming air, so it spirals in: anticlockwise north of the equator.',
    short: 'Earth’s rotation turns the incoming air, so it spirals in: anticlockwise north of the equator.',
    shot: C.side, reveal: .7, push: 0,
    items: [NTS, { id: 'ms', text: 'SEEN FROM ABOVE', phase: 'reveal', at: .5, until: 'read' }, { id: 'sh', text: 'HEADING IN', at: 1.2 }, { id: 'tu', text: 'TURNED', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + magnifier(b, t, c, [0, 0, .25], 'spin', 'ms') + magTag(b, 'ms', t) + sideTag(b, 'sh', t, -1, .3) + sideTag(b, 'tu', t, 1, -.45);
      return { level: 'L1', cam: c, ws: ws0(b, t), over, cap: capBub() };
    },
  },
  /* 08 the eyewall */
  eyewall: {
    acc: 'air',
    text: 'Round the centre, a ring of towering thunderstorms forms the eyewall, with the heaviest rain and usually the strongest winds.',
    short: 'Round the centre, a ring of towering thunderstorms forms the eyewall: heavy rain, usually the strongest winds.',
    shot: C.close,
    items: [NTS, { id: 'ew', text: 'EYEWALL', at: 1.2 }, { id: 'tp', text: 'TOPS UP TO 18 KM', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      let over = ntsTag(b, t);
      over += lab(b, 'ew', t, c, [3.6, SL, 1.4], [60, 150], [40, 160]);
      over += lab(b, 'tp', t, c, [2.9, SL, 8.5], [110, -70], [-40, -90], 'start', 'end');
      return { level: 'L1', cam: c, ws: ws0(b, t, { lit: 'eyewall', litK: litK(b, t) }), over, cap: closeCap(c, [3.1, SL, 2.2]) };
    },
  },
  /* 09 the eye */
  eye: {
    acc: 'air',
    text: 'Inside is the eye, typically 20 to 50 km across. Winds there are light, and the air sinks and warms, so skies can be clear.',
    short: 'Inside is the eye, typically 20 to 50 km across: light winds, sinking air, often clear skies.',
    shot: C.close,
    items: [NTS, { id: 'ee', text: 'EYE', at: 1.2 }, { id: 'ed', text: 'TYPICALLY 20-50 KM', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t);
      let over = ntsTag(b, t);
      over += lab(b, 'ee', t, c, [0, SL, 7.2], [-40, -120], [-40, -110], 'end', 'end');
      over += lab(b, 'ed', t, c, [-EYE0, SL, .7], [-60, 110], [-60, 120], 'end', 'end');
      return { level: 'L1', cam: c, ws: ws0(b, t, { lit: 'eye', litK: litK(b, t) }), over, cap: closeCap(c, [0, SL, 2.4]) };
    },
  },
  /* 10 the outflow: the exhaust at the top */
  outflow: {
    acc: 'air',
    text: 'At the top, the air spreads out and away from the storm, which lets more air rise from below.',
    short: 'At the top, the air spreads out and away, which lets more air rise from below.',
    shot: C.wide,
    items: [NTS, { id: 'of', text: 'OUTFLOW', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t);
      const over = ntsTag(b, t) + lab(b, 'of', t, c, [7.5, SL, 7.8], [40, -110], [30, -120], 'start', 'end');
      return { level: 'L1', cam: c, ws: ws0(b, t), over, cap: seaCap(c) };
    },
  },
  /* 11 running out of fuel */
  fade: {
    acc: 'water',
    text: 'Over cooler water or land, the storm uses its fuel faster than it gets more, and it weakens.',
    short: 'Over cooler water or land, the storm uses its fuel faster than it gets more, and it weakens.',
    shot: C.wide,
    items: [NTS, { id: 'cw', text: 'COOLER WATER', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), k = fadeK(b, t);
      if (k > 0 && k < 1) K.action('weaken', c, [[-12, -1, 0], [12, -1, 0], [-12, 1, 9], [12, 1, 9]]);
      const over = ntsTag(b, t) + lab(b, 'cw', t, c, [-6, SEA.v1, -.4], [-40, 110], [10, 110], 'end');
      return { level: 'L1', cam: c, ws: ws0(b, t, { pw: 1 - .6 * k, cool: k }), over, cap: seaCap(c) };
    },
  },
  /* the recap (long cut) */
  'r-fuel': {
    acc: 'water', text: 'A warm sea gives off water vapour, and that warm, moist air is the typhoon’s fuel.',
    shot: C.wide, items: [NTS],
    view: (b, t) => { const c = b.cam(t), back = 1 - into(b, t, 1.6); return { level: 'L1', cam: c, ws: ws0(b, t, { pw: 1 - .6 * back, cool: back, lit: 'warm', litK: litK(b, t) }), over: ntsTag(b, t), cap: seaCap(c) }; },
  },
  'r-engine': {
    acc: 'air', text: 'Rising, its vapour condenses and releases heat, so pressure falls and more air rushes in.',
    shot: C.wide, items: [NTS],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: ws0(b, t, { lit: 'eyewall', litK: litK(b, t) }), over: ntsTag(b, t), cap: seaCap(c) }; },
  },
  'r-spin': {
    acc: 'air', text: 'Earth’s rotation spins that inflow round a calm eye, ringed by the eyewall’s storms.',
    shot: C.wide, items: [NTS],
    view: (b, t) => { const c = b.cam(t); return { level: 'L1', cam: c, ws: ws0(b, t, { lit: 'eye', litK: litK(b, t) }), over: ntsTag(b, t), cap: seaCap(c) }; },
  },
  hold: {
    acc: 'air', text: '', shot: C.wide, items: [NTS],
    view: (b, t) => ({ level: 'L1', cam: b.cam(t), ws: ws0(b, t), over: ntsTag(b, t) }),
  },
};
/** the cut-through tag, top left of the slice (16:9) or beside the back corner (9:16) */
function ctTag(b: Clock, t: number) { if (!has(b, 'ct')) return ''; const p = A([K.FR.safe.x0 + 4, 170], [K.FR.safe.x0 + 4, 760]); return K.tagItem(b, 'ct', t, p[0], p[1], 'start'); }
/** in the close shots the caption anchors on the beat's own subject (the eyewall's face, the eye: still in these beats) */
function closeCap(c: Cam, q: V3) { return A(capH(P(c, q), 'right', { x: 1180 }), capV(P(c, q), 'top')); }

const world: K.World = { slug: 'typhoon', title: 'How a typhoon *spins up*', beats, draw, setup: (_T: Timeline) => {} };
export default world;
