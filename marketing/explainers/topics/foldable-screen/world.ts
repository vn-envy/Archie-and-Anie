/* How a folding phone bends: ONE world, opened in place, and its beat library (SCHEMATIC, NOT TO SCALE).
 * Level L1: a desk with a generic folding phone on it (no brand, no logo). Its near half lies flat; the far half swings
 * on the HINGE along u, rebuilt from its angle every frame. A MAGNIFIER BUBBLE opens a cross-section through the fold
 * and plays one idea per beat, drawn in the bubble's own screen space: a thick glass sheet bent until its outer face
 * cracks, a thin one bent as far with no harm, the display's layer stack, the stack bent with its NEUTRAL PLANE (the
 * glass on the inside of the fold squeezed, the back stretched, the pixels on the plane that does neither), the closed
 * phone's TEARDROP loop in the hinge, the gears that swing both halves together, and the faint crease that repeated
 * folding leaves in the soft layers. Every motion is a pure function of the beat clock; every number on screen is an
 * item's or a caption's text (script.md sources each). */
import * as K from '../../kit/src';
import type { V3, Cam, Clock, View, BeatDef, Timeline } from '../../kit/src';
const { scr, A, seg, clamp, inOut, lerp, f1, col, live, accent, page } = K;
const pathEl = K.path;
const has = (b: Clock, id: string) => !!b.items[id];
const frac = (x: number) => ((x % 1) + 1) % 1;

/* ================= the world (SCHEMATIC, 1 u = 1 cm) ================= */
const DK = { u0: -12, u1: 12, v0: -12, v1: 11 };                  // the desk
const L = 7.6, W = 6.6, T = .6;                                   // the phone: half-length along u, a half's width (v), a half's thickness
const BZ = .32;                                                   // the bezel around the screen

/** the far half's lift (radians): 0 = the phone lies open flat, PI = closed */
type WS = { beta?: number; lit?: string; calm?: boolean; swing?: [number, number] };

function pick(cands: string[], bgs: string[], min = 3.4) {
  const ok = cands.filter(c => c && c.startsWith('#'));
  for (const c of ok) if (bgs.every(b => K.contrast(c, b) >= min)) return c;
  const worst = (c: string) => Math.min(...bgs.map(b => K.contrast(c, b)));
  return ok.reduce((a, b) => (worst(b) > worst(a) ? b : a));
}
const SCREEN = (lit: boolean) => col('signal', 'face', lit ? 'lit' : 'normal');
const GLASS = () => col('air', 'face');
const INKL = () => page().ink;

/** the phone at lift beta: the near half A flat (v 0..W), the far half B swinging up about the hinge (v = 0, w = T) */
function phone(c: Cam, beta: number, ws: WS) {
  const S = (q: V3) => scr(c, q), lit = ws.lit === 'phone', slit = ws.lit === 'screen' || lit;
  const cb = Math.cos(beta), sb = Math.sin(beta);
  const dir: V3 = [0, -cb, sb], back: V3 = [0, -sb, -cb];
  const P = (x: number, y: number, z: number): V3 => [x, dir[1] * y + back[1] * z, T + dir[2] * y + back[2] * z];
  // the spine under the fold (a rounded hinge cover), then the halves in depth order
  const spine = K.em(K.cylAxis([-L, 0, T * .5], [L, 0, T * .5], T * .5), c, 'structure', ws.lit === 'hinge' ? 'lit' : 'normal');
  const halfA = K.em(K.box(-L, 0, 0, 2 * L, W, T, { top: 'face' }), c, 'structure', lit ? 'lit' : 'normal')
    + pathEl([[-L + BZ, 0], [L - BZ, 0], [L - BZ, W - BZ], [-L + BZ, W - BZ]].map(p => S([p[0], p[1], T + .004])), col('structure', 'stroke'), 1.2, { close: true, fill: SCREEN(slit) });
  const halfB = K.em(K.boxQ(P(-L, 0, 0), [2 * L, 0, 0], [0, dir[1] * W, dir[2] * W], [0, back[1] * T, back[2] * T]), c, 'structure', lit ? 'lit' : 'normal')
    + (sb + cb > .02 ? pathEl([[-L + BZ, 0], [L - BZ, 0], [L - BZ, W - BZ], [-L + BZ, W - BZ]].map(p => S(P(p[0], p[1], -.004))), col('structure', 'stroke'), 1.2, { close: true, fill: SCREEN(slit) }) : '');
  // the fold line across the screen (where the glass bends)
  const fold = beta > .05 && beta < 2.4 ? pathEl([S([-L + BZ, 0, T + .006]), S([L - BZ, 0, T + .006])], col('signal', 'stroke'), 1.4, { op: .7 }) : '';
  return beta <= Math.PI / 2 ? spine + halfB + halfA + fold : spine + halfA + halfB + fold;
}

function draw(v: View, t: number) {
  const c = v.cam, ws: WS = v.ws || {};
  K.setLOD(c.k);
  let s = K.em(K.stage(DK.u0, DK.v0, DK.u1, DK.v1, .8), c, 'ground');
  const beta = ws.beta ?? 0;
  s += phone(c, beta, ws);
  if (ws.swing) {
    // the far half swinging a few degrees: its sweep, from the hinge to its far edge at either end of the swing
    const e = (b: number, u: number): V3 => [u, -W * Math.cos(b), T + W * Math.sin(b)];
    K.moving('fold', c, [[-L, 0, T], [L, 0, T], e(ws.swing[0], -L), e(ws.swing[0], L), e(ws.swing[1], -L), e(ws.swing[1], L)]);
  } else if (!ws.calm) K.moving('fold', c, [[-L, -W, T], [L, -W, T], [-L, 0, T + W], [L, 0, T + W], [-L, W, T], [L, W, T]]);
  return s;
}

/* ================= the magnifier: a cross-section through the fold (screen space) ================= */
/** a bent sheet's midline: two straight arms joined by an arc of radius r over the fold angle phi (0 = flat), opening
 *  upward (the centre of the bend above), with the unit normal toward the centre at every point */
function bendLine(r: number, phi: number, arm: number) {
  const pts: { p: number[]; n: number[] }[] = [];
  const h = phi / 2, N = 18;
  const arcP = (th: number) => ({ p: [r * Math.sin(th), r - r * Math.cos(th)], n: [-Math.sin(th), Math.cos(th)] });
  const e = arcP(h), tan = [Math.cos(h), Math.sin(h)];
  for (let i = 6; i >= 1; i--) { const k = arm * i / 6; pts.push({ p: [-e.p[0] - tan[0] * k, e.p[1] + tan[1] * k], n: [Math.sin(h), Math.cos(h)] }); }
  for (let i = 0; i <= N; i++) pts.push(arcP(-h + 2 * h * i / N));
  for (let i = 1; i <= 6; i++) { const k = arm * i / 6; pts.push({ p: [e.p[0] + tan[0] * k, e.p[1] + tan[1] * k], n: e.n }); }
  return pts;
}
/** the band between offsets d0 and d1 (toward the centre) of a midline, in screen space (y down) about o */
function band(ml: { p: number[]; n: number[] }[], d0: number, d1: number, o: number[], fill: string, stroke = 'none', w = 1.4) {
  const at = (q: { p: number[]; n: number[] }, d: number) => [o[0] + q.p[0] + q.n[0] * d, o[1] - (q.p[1] + q.n[1] * d)];
  return pathEl(ml.map(q => at(q, d0)).concat(ml.slice().reverse().map(q => at(q, d1))), stroke, w, { close: true, fill });
}
const offAt = (ml: { p: number[]; n: number[] }[], i: number, d: number, o: number[]) => { const q = ml[i]; return [o[0] + q.p[0] + q.n[0] * d, o[1] - (q.p[1] + q.n[1] * d)]; };

/** the display stack, top (the screen side, inside the fold) to bottom, as the caption lists it: [id, thickness share, fill] */
const STACK = () => [
  ['glass', .16, GLASS()],
  ['pol', .16, col('structure', 'mid')],
  ['touch', .12, col('air', 'mid')],
  ['pix', .16, col('power', 'face')],
  ['circ', .16, col('structure', 'shade')],
  ['base', .24, col('ground', 'shade')],
] as [string, number, string][];

/** a stage [from, to, period]: the beat's motion runs from `from` to `to` over the first 40 % of each period, then holds */
const staged = (t: number, st: [number, number, number]) => st[0] + (st[1] - st[0]) * inOut(clamp(frac(t / st[2]) / .4));
/** a one-shot motion on the beat's own clock: 0 until `from`, eased to 1 over `dur`, then a gentle breath (never frozen) */
const once = (lt: number, from: number, dur: number, breath = .06) => { const k = inOut(clamp((lt - from) / dur)); return k * (1 - breath + breath * Math.cos((lt - from - dur) * 1.3)); };

function sectionIn(C: number[], R: number, t: number, lt: number, mode: string) {
  const PG = page(), ink = INKL();
  let s = `<circle cx="${f1(C[0])}" cy="${f1(C[1])}" r="${f1(R + 2)}" fill="${PG.surface}"/>`;
  const X = (k: number) => C[0] + k * R, Y = (k: number) => C[1] + k * R;
  const arrow = (a: number[], b: number[], c: string, w = 3) => pathEl([a, b], c, w) + K.arrowHead(b, a, c, 12);
  if (mode === 'thick' || mode === 'thin') {
    // a sheet of glass bent over the same radius: thick, its outer face stretches until it cracks; thin, it barely does
    const thick = mode === 'thick', h = thick ? R * .24 : R * .05, bendK = once(lt, .4, 2.6), phi = 1.45 * bendK, r = R * .3;
    const ml = bendLine(r, phi, R * 1.0), o = [C[0], C[1] - R * .05 + (thick ? h * .5 : 0)];
    s += band(ml, -h / 2, h / 2, o, GLASS(), col('air', 'stroke'), 1.6);
    const k = clamp(phi / 1.36), mid = 6 + 9;                      // the arc's middle sample
    const outer = (d: number) => offAt(ml, mid, -h / 2 - d, o);
    // the stretch on the outer face (the bottom here): two arrows pulling apart, longer for the thick sheet
    const sl = (thick ? R * .2 : R * .05) * k * (.85 + .15 * Math.sin(lt * 3));
    if (k > .05) { const p = outer(R * .09); s += arrow([p[0] - 6, p[1]], [p[0] - 6 - sl, p[1]], live('power')) + arrow([p[0] + 6, p[1]], [p[0] + 6 + sl, p[1]], live('power')); }
    // the crack, once the thick sheet is bent all the way
    if (thick && lt > 3.0) {
      const q = outer(0), g = clamp((lt - 3.0) / .8);
      s += pathEl([[q[0], q[1]], [q[0] - 6, q[1] - h * .3 * g], [q[0] + 5, q[1] - h * .55 * g], [q[0] - 3, q[1] - h * .85 * g]], ink, 2.6, { op: g });
    }
    K.mark('stretch', live('power'), 1, PG.surface);
  } else if (mode === 'stack' || mode === 'neutral') {
    // the display's layers: flat (stack), then bent with the screen inside the fold (neutral)
    const bent = mode === 'neutral', phi = bent ? 1.7 * once(lt, .4, 2.6, .04) : 0, r = R * .4, H = bent ? R * .4 : R * .5, gap = 0;
    const ml = bendLine(r, phi, R * 1.05), o = [C[0], C[1] + (bent ? R * .02 : (H + gap * 5) * .5)];
    const st = STACK();
    let d = H / 2;                                                  // offsets toward the centre: the top of the stack first
    const off: Record<string, [number, number]> = {};
    for (const [id, f, fill] of st) { const d1 = d - f * H; s += band(ml, d1, d, o, fill, col('structure', 'stroke'), 1.2); off[id] = [d1, d]; d = d1 - gap; }
    // the pixels: small emitters in their layer
    if (!bent) for (let i = -9; i <= 9; i++) { const x = X(i * .1), y = o[1] - (off.pix[0] + off.pix[1]) / 2, on = .55 + .45 * Math.sin(lt * 2.2 + i * 1.7); s += `<rect x="${f1(x - 5)}" y="${f1(y - 4)}" width="10" height="8" fill="${col('power', 'hot')}"${K.opAttr(on)}/>`; }
    if (bent) {
      const k = clamp(phi / 1.55), mid = 6 + 9;
      // the neutral plane through the pixels (dashed), the glass inside squeezed, the back plate outside stretched
      const nd = (off.circ[0] + off.circ[1]) / 2;
      s += pathEl(ml.map((q, i) => offAt(ml, i, nd, o)), ink, 2.4, { dash: '10 7', op: k });
      const top = offAt(ml, mid, H / 2 + R * .08, o), bot = offAt(ml, mid, -H / 2 - R * .08, o), L1 = R * .14 * k;
      if (k > .05) {
        s += arrow([top[0] - L1 - 8, top[1]], [top[0] - 8, top[1]], live('water')) + arrow([top[0] + L1 + 8, top[1]], [top[0] + 8, top[1]], live('water'));
        s += arrow([bot[0] - 8, bot[1]], [bot[0] - 8 - L1, bot[1]], live('power')) + arrow([bot[0] + 8, bot[1]], [bot[0] + 8 + L1, bot[1]], live('power'));
      }
      K.mark('squeeze', live('water'), 1, PG.surface); K.mark('stretch', live('power'), 1, PG.surface);
    }
  } else if (mode === 'teardrop') {
    // the closed phone, seen end-on: two halves, the screen looping into a teardrop inside the hinge
    const g = R * .06, n = X(.05), b = X(.42), r = R * .24, half = (y0: number, y1: number) => pathEl([[X(-1.05), y0], [X(.08), y0], [X(.08), y1], [X(-1.05), y1]], col('structure', 'stroke'), 1.6, { close: true, fill: col('structure', 'face') });
    const close = once(lt, .4, 2.6, .08);
    s += half(Y(-.36), Y(-g / R - .05)) + half(Y(g / R + .05), Y(.36));
    // the hinge housing around the loop
    s += pathEl([[X(.08), Y(-.36)], [X(.45), Y(-.36)], [X(.78), Y(-.2)], [X(.78), Y(.2)], [X(.45), Y(.36)], [X(.08), Y(.36)]], col('structure', 'stroke'), 1.6, { close: true, fill: col('structure', 'mid') });
    const gg = g * (.4 + .6 * close), rr = r * (.55 + .45 * close);
    const loop = `M ${f1(X(-1.05))} ${f1(C[1] - gg)} L ${f1(n)} ${f1(C[1] - gg)} C ${f1(n + R * .14)} ${f1(C[1] - gg)} ${f1(b - rr * .9)} ${f1(C[1] - rr)} ${f1(b)} ${f1(C[1] - rr)} A ${f1(rr)} ${f1(rr)} 0 1 1 ${f1(b)} ${f1(C[1] + rr)} C ${f1(b - rr * .9)} ${f1(C[1] + rr)} ${f1(n + R * .14)} ${f1(C[1] + gg)} ${f1(n)} ${f1(C[1] + gg)} L ${f1(X(-1.05))} ${f1(C[1] + gg)}`;
    s += `<path d="${loop}" fill="none" stroke="${col('structure', 'stroke')}" stroke-width="${f1(R * .05 + 3)}" stroke-linejoin="round"/>`;
    s += `<path d="${loop}" fill="none" stroke="${SCREEN(true)}" stroke-width="${f1(R * .05)}" stroke-linejoin="round"/>`;
    K.mark('screen-loop', SCREEN(true), 1, col('structure', 'mid'));
  } else if (mode === 'gears') {
    // the hinge's gears: two meshed gears turn opposite ways, each carrying one half, so the halves swing together
    const a = .2 + 1.0 * (.5 - .5 * Math.cos(lt * 1.0)), Rg = R * .25, N = 10;
    const gear = (cx: number, cy: number, rot: number, fill: string) => {
      const pts: number[][] = [];
      for (let i = 0; i < N * 4; i++) { const th = rot + i * Math.PI * 2 / (N * 4), rad = (i % 4 < 2) ? Rg : Rg * .78; pts.push([cx + rad * Math.cos(th), cy + rad * Math.sin(th)]); }
      return pathEl(pts, col('structure', 'stroke'), 1.6, { close: true, fill }) + `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(Rg * .22)}" fill="${col('structure', 'shade')}"/>`;
    };
    const gx = Rg * .89, cy = Y(.18);
    // the halves (arms) on each gear: open by the same angle either side
    const arm = (cx: number, ang: number) => { const ex = cx + Math.cos(ang) * R * .95, ey = cy - Math.sin(ang) * R * .95; return pathEl([[cx, cy], [ex, ey]], col('structure', 'stroke'), R * .12 + 3) + pathEl([[cx, cy], [ex, ey]], col('structure', 'mid'), R * .12); };
    const open = Math.PI / 2 - a * .62;
    s += arm(C[0] - gx, Math.PI - open) + arm(C[0] + gx, open);
    s += gear(C[0] - gx, cy, a, col('power', 'face')) + gear(C[0] + gx, cy, -a + Math.PI / N / 2, col('power', 'face'));
  } else if (mode === 'utg') {
    // the cover glass beside a human hair, both at the same (huge) magnification
    const th = R * .1, y0 = Y(-.05), hairR = th * 80 / 30 / 2, hx = X(.5), hy = Y(-.05) + th / 2;
    s += pathEl([[X(-1.05), y0], [X(.2), y0], [X(.2), y0 + th], [X(-1.05), y0 + th]], col('air', 'stroke'), 1.6, { close: true, fill: GLASS() });
    // its surfaces toughened: a squeezed skin on each face (small marks)
    for (let i = 0; i < 14; i++) { const x = X(-.98 + i * .085), w = 2 + 1.2 * Math.sin(lt * 1.8 + i); s += pathEl([[x - w, y0 + 3], [x + w, y0 + 3]], col('air', 'stroke'), 2) + pathEl([[x - w, y0 + th - 3], [x + w, y0 + th - 3]], col('air', 'stroke'), 2); }
    const sw = 1 + .04 * Math.sin(lt * 1.2);
    s += `<circle cx="${f1(hx)}" cy="${f1(hy)}" r="${f1(hairR * sw)}" fill="${col('ground', 'mid')}" stroke="${col('ground', 'stroke')}" stroke-width="1.6"/>`;
    // the thickness tick marks
    s += pathEl([[X(.05), y0 - 14], [X(.05), y0 + th + 14]], ink, 2) + pathEl([[X(.01), y0], [X(.09), y0]], ink, 2) + pathEl([[X(.01), y0 + th], [X(.09), y0 + th]], ink, 2);
  } else if (mode === 'tough') {
    // ion exchange: small ions (sodium) in the glass, bigger ones (potassium) from the bath take their places near
    // both faces, and the crowded surfaces are squeezed (arrows)
    const th = R * .36, y0 = Y(-.18), sw = once(lt, .4, 3.2, .04);
    s += pathEl([[X(-1.05), y0], [X(1.05), y0], [X(1.05), y0 + th], [X(-1.05), y0 + th]], col('air', 'stroke'), 1.6, { close: true, fill: GLASS() });
    for (let i = 0; i < 13; i++) for (let j = 0; j < 5; j++) {
      const x = X(-.9 + i * .15 + (j % 2) * .07), y = y0 + th * (.12 + j * .19), surf = j === 0 || j === 4;
      const k = surf ? clamp(sw * 1.4 - ((i * 7 + j * 3) % 10) / 25) : 0;
      const rr = lerp(R * .025, R * .045, k);
      s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr)}" fill="${k > .5 ? live('signal') : col('air', 'stroke')}"/>`;
    }
    if (sw > .6) { const a = clamp((sw - .6) / .4), L1 = R * .12 * a, yt = y0 - R * .07, yb = y0 + th + R * .07;
      s += arrow([X(-.55) - L1, yt], [X(-.55), yt], live('water')) + arrow([X(-.25) + L1, yt], [X(-.25), yt], live('water'));
      s += arrow([X(-.55) - L1, yb], [X(-.55), yb], live('water')) + arrow([X(-.25) + L1, yb], [X(-.25), yb], live('water')); }
    K.mark('ions', live('signal'), 1, GLASS()); K.mark('squeeze', live('water'), 1, PG.surface);
  } else if (mode === 'crease') {
    // the open screen, flat, after many folds: the soft layers keep a shallow dip over the fold
    const H = R * .44, o = [C[0], C[1] + H * .3], dip = clamp(lt / 9) * R * .08;
    const ml = bendLine(R * .4, 0, R * 1.05).map(q => ({ p: [q.p[0], q.p[1] - dip * Math.exp(-(q.p[0] * q.p[0]) / (2 * (R * .12) ** 2))], n: q.n }));
    let d = H / 2;
    for (const [, f, fill] of STACK()) { const d1 = d - f * H; s += band(ml, d1, d, o, fill, col('structure', 'stroke'), 1.2); d = d1; }
  }
  K.mark('section', col('structure', 'stroke'), 1, PG.surface);
  return s;
}

/* ================= cameras (16:9 | 9:16) ================= */
const cam = (k: number, f: V3, sx: number, sy: number): Cam => ({ k, f, sx, sy });
const C = {
  /** the desk and the whole phone */
  wide: () => A(cam(40, [0, 0, .3], 640, 600), cam(34, [0, 0, .3], 500, 1200)),
  /** the phone half-open, the magnifier beside it */
  hinge: () => A(cam(36, [0, 0, 1], 560, 640), cam(30, [0, 0, 1], 470, 1340)),
};
const capH = (anchor: [number, number], side: 'left' | 'right' | 'up' | 'down', o: { gap?: number; x?: number; y?: number; shift?: number } = {}): K.CapPlaceLike => ({ anchor, side, ...o });
const capV = (anchor: [number, number], band: 'top' | 'bottom', shift = 0): K.CapPlaceLike => ({ anchor, band, shift });
const P = (c: Cam, q: V3) => scr(c, q) as [number, number];

/* the tag: ONE, carried from the first beat to the end */
const NTS = { id: 'nts', text: 'SCHEMATIC · NOT TO SCALE', phase: 'reveal' as const, at: .3, until: 'keep' as const };
const ntsTag = (b: Clock, t: number) => { if (!has(b, 'nts')) return ''; const p = A([K.FR.safe.x0 + 4, 930], [K.FR.safe.x0 + 4, 1468]); return K.tagItem(b, 'nts', t, p[0], p[1], 'start'); };

/* the magnifier on the fold */
const BUB = () => A({ c: [1330, 385], r: 220 }, { c: [560, 985], r: 185 });
const SRC: V3 = [3, 0, T];
const magTag = (b: Clock, id: string, t: number) => { if (!has(b, id)) return ''; const B = BUB(); const p = A([B.c[0] - B.r - 10, B.c[1] - B.r * .9], [K.FR.safe.x0 + 4, B.c[1] + B.r * .55]); return K.tagItem(b, id, t, p[0], p[1], A('end', 'start') as any); };
function magnifier(b: Clock, t: number, lt: number, c: Cam, t0: number, leaving: number, mode: string, id: string) {
  const B = BUB(), bb: K.Bubble = { src: scr(c, SRC), r1: A(26, 22), c: B.c, r2: B.r, acc: accent('signal'), chipId: id, cone: 'apart', inner: () => sectionIn(B.c, B.r, t, lt, mode) };
  const inBeat = t >= b.a && t <= b.b;
  return (inBeat ? K.bubbleCone(bb, t - t0, leaving) : '') + K.bubble(bb, t - t0, leaving);
}
/** a plate beside the bubble (16:9: to its right; 9:16: as given), its hairline from a point inside it */
function bubLabel(b: Clock, id: string, t: number, from: number[], o: { dy?: number; v?: number[]; h?: number[] } = {}) {
  if (!has(b, id)) return '';
  const B = BUB(), to = A(o.h || [B.c[0] + B.r + 40, from[1] + (o.dy ?? 0)], o.v || [700, B.c[1] + B.r + 110]);
  return K.label(b, id, t, from, to, A(o.h ? 'end' : 'start', 'start') as any);
}
const capBub = (): K.CapPlaceLike => { const B = BUB(); return A(capH([B.c[0], B.c[1] + B.r], 'down', { y: B.c[1] + B.r + 60 }), capV([B.c[0], B.c[1] - B.r], 'top')); };
const BP = (kx: number, ky: number) => { const B = BUB(); return [B.c[0] + kx * B.r, B.c[1] + ky * B.r]; };
const OPEN = 1.75, SWING = .16;                                     // the far half's lift while the magnifier is open, and its slow swing

/** a bubble beat: the phone half-open and still, the section in the magnifier, up to two plates */
function bubBeat(o: { text: string; short: string; mode: string; acc: BeatDef['acc']; lift?: number; items: { id: string; text: string; from: () => number[]; dy?: number; v?: () => number[]; qty?: boolean }[]; first?: boolean; last?: boolean }): BeatDef {
  return {
    acc: o.acc, text: o.text, short: o.short, shot: C.hinge, push: 0, ...(o.first ? { reveal: .7 } : {}),
    items: [NTS, { id: 'mg', text: 'MAGNIFIED', phase: 'reveal', ...(o.first ? { at: .5 } : {}), until: o.last ? 'read' : 'keep' }, ...o.items.map((it, i) => ({ id: it.id, text: it.text, at: 1.2 + 1.2 * i }))],
    view: (b, t) => {
      const c = b.cam(t), B0 = o.lift ?? OPEN, ws: WS = { beta: B0 + SWING * Math.sin(2 * Math.PI * t / 5.5), lit: '', swing: [B0 - SWING, B0 + SWING] };
      const leave = o.last ? b.unreveal(t, .8) : 0;
      let over = ntsTag(b, t) + magnifier(b, t, t - b.settleEnd, c, o.first ? b.revealStart : -99, leave, o.mode, 'mg') + magTag(b, 'mg', t);
      for (const it of o.items) {
        if (!it.qty) { over += bubLabel(b, it.id, t, it.from(), { dy: it.dy, v: it.v ? it.v() : undefined }); continue; }
        if (!has(b, it.id)) continue;
        // a quantity keeps its case (µm): a hairline and a mono quantity
        const B = BUB(), f = it.from(), to = A([B.c[0] + B.r + 40, f[1] + (it.dy ?? 0)], it.v ? it.v() : [700, B.c[1] + B.r + 110]);
        over += K.hair(f, to, b.op(it.id, t), it.id) + K.qtyItem(b, it.id, t, to[0] + 6, to[1] + 10, 'start');
      }
      return { level: 'L1', cam: c, ws, over, cap: capBub() };
    },
  };
}

/* ================= the beat library ================= */
const beats: Record<string, BeatDef> = {
  /* 01 the hook: the phone opens and closes on the desk */
  hook: {
    acc: 'signal',
    text: 'Folding phones are the big gadget story right now, and many have a screen of real glass that bends in half.',
    short: 'Folding phones are the big gadget story right now, and many have a screen of real glass that bends in half.',
    shot: C.wide, push: 0,
    items: [NTS, { id: 'sc', text: 'GLASS', at: 1.2 }, { id: 'hg', text: 'HINGE', at: 2.4 }],
    view: (b, t) => {
      const c = b.cam(t), beta = Math.PI * .9 * (.5 - .5 * Math.cos(2 * Math.PI * t / 7));
      let over = ntsTag(b, t);
      const sp = P(c, [-3, W * .55, T]);
      over += K.label(b, 'sc', t, sp, A([sp[0] - 60, sp[1] + 170], [K.FR.safe.x0 + 4, sp[1] + 110]), A('end', 'start') as any);
      const hp = A(P(c, [-L, 0, T * .5]), P(c, [L, 0, T * .5]));
      over += K.label(b, 'hg', t, hp, A([hp[0] - 70, hp[1] - 130], [hp[0] + 60, hp[1] + 120]), A('end', 'start') as any);
      return { level: 'L1', cam: c, ws: { beta, lit: b.capUp(t) ? 'screen' : '' }, over, cap: A(capH(P(c, [L, W, 0]), 'right', { x: 1180 }), capV(P(c, [-L * .5, W * .5, T]), 'top')) };
    },
  },
  /* 02 one sheet: the screen runs across the hinge and bends around it as the phone shuts */
  sheet: {
    acc: 'signal',
    text: 'The screen is one sheet that runs across the hinge. Shut the phone and it bends around a curve only millimetres across.',
    short: 'The screen is one sheet across the hinge. Shut the phone and it bends around a curve millimetres across.',
    shot: C.wide, push: 0,
    items: [NTS, { id: 'fl', text: 'FOLD', at: 1.2 }],
    view: (b, t) => {
      const c = b.cam(t), lt = t - b.settleEnd, beta = Math.PI * .9 * (.5 - .5 * Math.cos(2 * Math.PI * Math.max(0, lt) / 7));
      let over = ntsTag(b, t);
      const fp = P(c, [L * .6, 0, T]);
      over += K.label(b, 'fl', t, fp, A([fp[0] + 140, fp[1] + 130], [fp[0] + 60, fp[1] + 220]), 'start');
      return { level: 'L1', cam: c, ws: { beta, lit: b.capUp(t) ? 'screen' : '' }, over, cap: A(capH(P(c, [L, W, 0]), 'right', { x: 1180 }), capV(P(c, [-L * .5, W * .5, T]), 'top')) };
    },
  },
  /* 02 thick glass: bent tight, its outer face stretches until it cracks */
  thick: bubBeat({
    acc: 'power', mode: 'thick', first: true,
    text: 'Ordinary glass cracks once its surface stretches about a thousandth. Bent that tight, a thick sheet stretches far more.',
    short: 'Ordinary glass cracks once its surface stretches about a thousandth. Bent that tight, a thick sheet does.',
    items: [{ id: 'st', text: 'STRETCHED', from: () => A(BP(.05, .19), BP(-.05, .19)), dy: 60, v: () => [K.FR.safe.x0 + 4, BUB().c[1] + BUB().r * .1] }],
  }),
  /* 03 thin glass: the same bend, the outer face hardly stretches */
  thin: bubBeat({
    acc: 'air', mode: 'thin',
    text: 'The stretch is about the thickness over twice the bend’s radius, so a thinner sheet stretches far less.',
    short: 'The stretch is about the thickness over twice the bend’s radius: a thinner sheet stretches far less.',
    items: [{ id: 'tg', text: 'THIN GLASS', from: () => A(BP(.3, -.215), BP(-.3, -.215)), dy: 40, v: () => [K.FR.safe.x0 + 4, BUB().c[1] - BUB().r * .35] }],
  }),
  /* 04 ultra-thin glass: the cover is thinner than a hair */
  utg: bubBeat({
    acc: 'air', mode: 'utg',
    text: 'So many folding screens use ultra-thin glass: about 30 micrometres in early ones, a third of the width of a hair.',
    short: 'So many folding screens use ultra-thin glass: about 30 micrometres in early ones, a third of a hair.',
    items: [
      { id: 'um', text: '30 µm', from: () => BP(.05, -.02), dy: -110, v: () => [790, BUB().c[1] - BUB().r * .62], qty: true },
      { id: 'hr', text: 'A HAIR', from: () => BP(.5, .02), dy: 50, v: () => [790, BUB().c[1] + BUB().r * .62] },
    ],
  }),
  /* 05 toughened: a hot salt bath swaps bigger ions into the surface, which squeezes it */
  tough: bubBeat({
    acc: 'air', mode: 'tough',
    text: 'A hot salt bath swaps bigger potassium ions into its surface for smaller sodium ones, squeezing the surface so it resists cracking.',
    short: 'A hot salt bath swaps bigger potassium ions into its surface, squeezing it so it resists cracking.',
    items: [{ id: 'io', text: 'BIGGER IONS', from: () => A(BP(.6, -.137), BP(-.6, -.137)), dy: -40, v: () => [K.FR.safe.x0 + 4, BUB().c[1] - BUB().r * .45] }],
  }),
  /* 06 the stack: the layers under the glass */
  stack: bubBeat({
    acc: 'structure', mode: 'stack',
    text: 'Under the glass, glued in a stack, sit a polariser, touch sensors, the glowing pixels and their circuits, on a thin plastic base.',
    short: 'Under the glass sit a polariser, touch sensors, the glowing pixels and their circuits, on a plastic base.',
    items: [
      { id: 'gl', text: 'GLASS', from: () => BP(.55, .04), dy: -70, v: () => [760, BUB().c[1] - BUB().r * .5] },
      { id: 'px', text: 'PIXELS', from: () => BP(.6, .26), dy: 30, v: () => [790, BUB().c[1] + BUB().r * .45] },
    ],
  }),
  /* 05 the neutral plane: bent, the inside squeezes, the outside stretches, one plane does neither */
  neutral: bubBeat({
    acc: 'signal', mode: 'neutral',
    text: 'Folded, the layers inside the bend squeeze and those outside stretch. A plane between does neither, and the fragile circuits are placed on it.',
    short: 'Folded, the inside of the bend squeezes and the outside stretches. The fragile circuits sit on the plane between.',
    items: [{ id: 'np', text: 'NEUTRAL PLANE', from: () => A(BP(.685, -.39), BP(-.685, -.39)), dy: -40, v: () => [K.FR.safe.x0 + 4, BUB().c[1] + BUB().r + 120] }],
  }),
  /* 06 the teardrop: closed, the screen loops in the hinge instead of folding flat */
  teardrop: bubBeat({
    acc: 'structure', mode: 'teardrop', lift: 2.95,
    text: 'Closed, many newer hinges leave a teardrop-shaped space, so the screen bends along a longer curve than a tight U, with less stress.',
    short: 'Closed, many newer hinges leave a teardrop-shaped space: the screen bends along a longer curve, with less stress.',
    items: [{ id: 'td', text: 'TEARDROP', from: () => BP(.62, -.1), dy: -80, v: () => [790, BUB().c[1] - BUB().r * .75] }],
  }),
  /* 07 the gears: both halves swing together */
  gears: bubBeat({
    acc: 'power', mode: 'gears',
    text: 'In some hinges, two meshed gears tie the halves together, so they fold in step and share the bend evenly.',
    short: 'In some hinges, two meshed gears tie the halves together, so they fold in step.',
    items: [{ id: 'gr', text: 'GEARS', from: () => BP(.18, .18), dy: 40, v: () => [790, BUB().c[1] + BUB().r * .62] }],
  }),
  /* 08 the crease: thousands of folds leave a shallow dip in the soft layers */
  crease: bubBeat({
    acc: 'structure', mode: 'crease', last: true,
    text: 'Fold after fold, soft layers like the glue may not fully spring back, and tiny leftovers can add up to a faint crease.',
    short: 'Fold after fold, soft layers may not fully spring back, and the leftovers can add up to a faint crease.',
    items: [{ id: 'cr', text: 'CREASE', from: () => BP(0, -.02), dy: -90, v: () => [790, BUB().c[1] - BUB().r * .55] }],
  }),
  /* the recap (long cut): each line reopens its part in the magnifier */
  'r-glass': bubBeat({
    acc: 'air', mode: 'thin', first: true, items: [],
    text: 'Thin glass stretches far less, and toughening lets its surface take that stretch without cracking.',
    short: 'Thin glass stretches far less, and toughening lets its surface take that stretch without cracking.',
  }),
  'r-plane': bubBeat({
    acc: 'signal', mode: 'neutral', items: [],
    text: 'The fragile circuits ride the neutral plane, where bending neither squeezes nor stretches.',
    short: 'The fragile circuits ride the neutral plane, where bending neither squeezes nor stretches.',
  }),
  'r-hinge': bubBeat({
    acc: 'structure', mode: 'teardrop', lift: 2.95, last: true, items: [],
    text: 'And a teardrop-shaped hinge spreads every fold along a longer, gentler curve.',
    short: 'And a teardrop-shaped hinge spreads every fold along a longer, gentler curve.',
  }),
  /* the final hold: the phone opening */
  hold: {
    acc: 'signal', text: '', shot: C.wide, items: [NTS],
    view: (b, t) => ({ level: 'L1', cam: b.cam(t), ws: { beta: Math.PI * .9 * (.5 - .5 * Math.cos(2 * Math.PI * t / 7)) }, over: ntsTag(b, t) }),
  },
};

const world: K.World = { slug: 'foldable-screen', title: 'How a folding phone *bends*', beats, draw, setup: (_T: Timeline) => {} };
export default world;
