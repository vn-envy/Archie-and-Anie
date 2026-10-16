/* The runtime: a scene module calls defineExplainer({...}) and the kit does the rest of the page contract.
 *
 *   window.load({aspect: '16x9' | '9x16', palette: 'colour-light', fps: 30}) -> {duration, beats, cues, width, height}
 *   window.render(t, {layer?: 'world'}) -> draws frame t (a pure function of t) and returns {texts, moving} for qa.mjs
 *
 * Timeline: title card (2.5 s, over the established scene), the beats in causal order, a captionless final hold with
 * everything running, then the end card. A beat = {arrive, caption builds, live phenomenon, dwell, hand-off (the
 * quantity rides its real path to the next subject)}. Sound cues come from the same timeline (window.CUES). */
import { FR, setAspect, Aspect } from './frame';
import { clamp, seg, inOut } from './ease';
import { setPalette, page, accent, Role } from './palette';
import { Cam, camPush, camLerp, scr } from './cam';
import { V3 } from './iso';
import { REG, resetReg, resetIds, quiet } from './svg';
import { caption, capLayout, capRate, CapPlace } from './caption';
import { payload } from './labels';
import { transit } from './bubble';
import { layoutHeader, header, titleCard, endCard } from './cards';
import { resetMeasure, plainTitle } from './text';

export type BeatSpec = {
  id: string;
  /** seconds, including the dive and the hand-off */
  dur: number;
  /** the beat's accent role: caption rim, leader, progress, plate rims */
  acc: Role;
  /** the current level's name in the header ("THE TURBINE", "INSIDE THE NACELLE") */
  chapter: string;
  /** the caption: what happens and why, at most 22 words */
  text: string;
  /** seconds of dive / surface at the start of the beat (the chapter switches when it lands) */
  dive?: number;
  /** caption starts this many seconds after the beat starts (default: the dive length) */
  capDelay?: number;
  /** hand-off length (default 1.3 s) */
  hand?: number;
};
export type Beat = BeatSpec & { n: number; a: number; b: number; read: number; dwell: number; hold?: boolean };
export type Pay = { label: string; pts: number[][]; k: number; role?: Role; dx?: number; dy?: number; alpha?: number; anchor?: 'above' | 'below' | 'left' | 'right' | 'center'; decode?: number; landed?: boolean };
export type DiveSpec = {
  /** the outer view (the level we come from) */
  from: View;
  /** world point (outer world) that is magnified, the source circle radius px and the magnification */
  src: V3; r1: number; m?: number;
  /** where the bubble starts on screen (default: free sky on the far side) */
  c0?: [number, number];
  /** inner camera inside the starting bubble (default: the outer camera x m about src: the same world) */
  inA?: Cam;
  p: number; chip?: string;
};
export type View = {
  /** which world/level draw() should paint */
  level: string;
  cam: Cam;
  /** anything the scene's draw() needs (states, lit parts, phenomenon strengths) */
  ws?: any;
  /** overlay svg (labels, chips, arcs); hidden while a dive is in progress */
  over?: string;
  /** overlay drawn even during dives (bubbles) */
  overTop?: string;
  pay?: Pay | null;
  cap?: CapPlace;
  dive?: DiveSpec;
  /** a surface: the inner view we are leaving, shrinking back into its source (p: 1 -> 0) */
  surface?: Omit<DiveSpec, 'from'> & { inner: View };
};
export type Timeline = {
  beats: Beat[]; hold: Beat; all: Beat[]; TITLE: number; STORY_END: number; DURATION: number;
  byId: (id: string) => Beat; beatAt: (t: number) => Beat;
};
export type CuePush = (cue: string, at: number, n?: number, gain?: number, pan?: number) => void;
export type Explainer = {
  slug: string;
  /** headline with one *payoff* word: "How a wind turbine makes *electricity*" */
  title: string;
  /** episode number for the title card eyebrow ("HOW IT WORKS · 01") */
  number?: string;
  beats: BeatSpec[];
  /** title card, final hold, end card (s) */
  titleDur?: number; holdDur?: number; endDur?: number;
  /** chapter of the final hold */
  holdChapter?: string;
  /** called after load() sets aspect and palette: precompute tables, cameras (they may depend on the aspect) */
  setup?: (T: Timeline) => void;
  /** the view for beat b at time t (t is absolute; t - b.a is the time into the beat). b.hold for the final hold. */
  view: (b: Beat, t: number, T: Timeline) => View;
  /** paint a view's world */
  draw: (v: View, t: number) => string;
  /** extra sound cues for physics moments (the timeline's own cues are added by the kit) */
  cues?: (push: CuePush, T: Timeline) => void;
};

/* ---------- helpers scenes use ---------- */
/** the standard camera: micro push toward the subject during the dwell, then glide to `next` during the hand-off */
export function stdCam(b: Beat, t: number, base: Cam, subject?: V3 | null, next?: Cam | null, push = .045) {
  let c = subject ? camPush(base, subject, inOut(seg(t, b.a + .55, b.read)) * push) : base;
  if (next && t > b.read) c = camLerp(c, next, inOut(seg(t, b.read, b.b)));
  return c;
}
/** hand-off progress 0..1: the payload lands just before the next beat arrives */
export const handK = (b: Beat, t: number) => seg(t, b.read, b.b - .15);
/** time into the beat */
export const lt = (b: Beat, t: number) => t - b.a;

let DEF: Explainer | null = null, TL: Timeline | null = null, CUES: any[] = [];
const stage = () => document.getElementById('stage')!;

function timeline(d: Explainer): Timeline {
  const TITLE = d.titleDur ?? 2.5, HOLD = d.holdDur ?? 3, END = d.endDur ?? 3;
  let at = TITLE;
  const beats: Beat[] = d.beats.map((s, i) => {
    const hand = s.hand ?? 1.3, b: Beat = { ...s, hand, capDelay: s.capDelay ?? s.dive ?? 0, n: i + 1, a: at, b: at + s.dur, read: at + s.dur - hand, dwell: s.dur - hand };
    at = b.b; return b;
  });
  const last = beats[beats.length - 1];
  const hold: Beat = { id: 'hold', n: 0, a: at, b: at + HOLD, read: at + HOLD, dwell: HOLD, acc: last.acc, chapter: d.holdChapter || beats[0].chapter, text: '', dur: HOLD, hold: true };
  at += HOLD;
  const all = [...beats, hold];
  return { beats, hold, all, TITLE, STORY_END: at, DURATION: at + END, byId: (id: string) => all.find(b => b.id === id)!, beatAt: (t: number) => { for (const b of all) if (t < b.b) return b; return hold; } };
}
/** the chapter name switches when a level change lands (after a dive) and never overprints */
function chapterAt(T: Timeline, t: number) {
  let cur = T.beats[0].chapter, prev: string | null = null, sw = -1;
  for (const b of T.all) { const at = b.a + (b.dive || 0); if (t >= at && b.chapter !== cur) { prev = cur; cur = b.chapter; sw = at; } }
  return { cur, prev, k: sw < 0 ? 1 : seg(t, sw - .25, sw + .25) };
}
function buildCues(d: Explainer, T: Timeline) {
  const out: { cue: string; at: number; n: number; gain: number; pan: number }[] = [];
  const push: CuePush = (cue, at, n = 0, gain = 1, pan = 0) => { if (at >= 0 && at < T.DURATION) out.push({ cue, at: +at.toFixed(4), n, gain, pan }); };
  push('reveal', T.TITLE - .225 - 2.1, 0, .9);                                   // the riser peaks on the title card's fade
  T.beats.forEach((b, i) => {
    if (b.dive) { push('reveal', b.a + b.dive - 2.1, 100 + i, .45); push('land', b.a + b.dive + .05, 100 + i, .4); }
    push('arrive', b.a + (b.dive ? b.dive + .1 : .1), i, 1.0);
    const dl = b.capDelay || 0, L = capLayout(b.text), rate = capRate(L.total, b.dwell - dl);
    const pan = .35 * Math.sin(i * 1.7);
    L.words.forEach((k, j) => push('tick', b.a + dl + .9 + k / rate, i * 31 + j, .75, pan));
    push('depart', b.read, i, 1.0); push('land', b.read + (b.hand! - .15) * .92, i, .55);
  });
  d.cues?.(push, T);
  push('complete', T.hold.a, 99, .9);
  out.sort((x, y) => x.at - y.at);
  // >= 0.25 s between non-tick cues: in a clash the lower-priority cue goes (arrive > reveal > complete > depart > land)
  const PRI: Record<string, number> = { arrive: 5, reveal: 4, complete: 3, depart: 2, land: 1 };
  let last: any = null;
  for (const c of out) { if (c.cue === 'tick') continue; if (last && c.at - last.at < .25) { if ((PRI[c.cue] || 0) > (PRI[last.cue] || 0)) { last.drop = true; last = c; } else (c as any).drop = true; } else last = c; }
  return out.filter((c: any) => !c.drop);
}

function frame(t: number, layer?: string): string {
  const d = DEF!, T = TL!, PG = page();
  const b = T.beatAt(Math.max(t, T.TITLE + .001)), r = d.view(b, t, T);
  let s = `<rect width="${FR.W}" height="${FR.H}" fill="${PG.bg}"/>`;
  let diving = false;
  const dv = r.dive, sf = r.surface;
  if (dv && dv.p < 1) {
    const m = dv.m ?? 6, src = scr(dv.from.cam, dv.src), c0 = dv.c0 || [FR.W * (FR.vertical ? .5 : .72), FR.H * (FR.vertical ? .3 : .42)];
    const inA = dv.inA || { k: dv.from.cam.k * m, f: dv.src, sx: c0[0], sy: c0[1] };
    s += quiet(() => transit({ p: dv.p, src, r1: dv.r1, c0, r0: dv.r1 * m, inA, inB: r.cam, acc: accent(b.acc), chip: dv.chip ?? `×${m}` }, () => d.draw(dv.from, t), c => d.draw({ ...r, cam: c }, t)));
    diving = dv.p < .9;
  } else if (sf && sf.p > 0) {
    // surfacing: the inner world shrinks back into its bubble at the source, then the bubble undraws
    const m = sf.m ?? 6, src = scr(r.cam, sf.src), c0 = sf.c0 || [FR.W * (FR.vertical ? .5 : .72), FR.H * (FR.vertical ? .3 : .42)];
    const inA = sf.inA || { k: r.cam.k * m, f: sf.src, sx: c0[0], sy: c0[1] };
    const und = sf.p < .12 ? 1 - sf.p / .12 : 0;
    s += quiet(() => transit({ p: Math.max(0, (sf.p - .12) / .88), src, r1: sf.r1, c0, r0: sf.r1 * m, inA, inB: sf.inner.cam, acc: accent(b.acc), undraw: und }, () => d.draw(r, t), c => d.draw({ ...sf.inner, cam: c }, t)));
    diving = sf.p > .1;
  } else s += d.draw(r, t);
  if (layer === 'world') return wrap(s);
  if (r.over && !diving) s += r.over;
  if (r.overTop) s += r.overTop;
  if (t >= T.TITLE && !b.hold && r.cap) {
    const dl = b.capDelay || 0, tl = t - b.a - dl, leaving = seg(t, b.read, b.read + .5);
    if (tl > .08 && leaving < 1) s += caption({ text: b.text, n: b.n, of: T.beats.length, acc: accent(b.acc), place: r.cap, dwell: b.dwell - dl, time: t }, tl, leaving).svg;
  }
  if (r.pay && !diving) {
    const P = r.pay, pt = pointAtPay(P.pts, P.k);
    s += payload(P.label, pt, P.decode !== undefined ? (P.landed ? 1 : Math.min(.9, P.decode)) : P.k, accent(P.role || b.acc), t, { alpha: (P.alpha ?? 1) * seg(P.k, 0, .04), dx: P.dx, dy: P.dy, anchor: P.anchor });
  }
  const hk = clamp((t - (T.TITLE - .45)) / .45);
  const prog = clamp((t - T.TITLE) / (T.hold.a - T.TITLE)), acc = accent(b.acc);
  s += header(d.title, chapterAt(T, t), prog, acc, hk);
  if (t < T.TITLE) s += titleCard(d.title, `HOW IT WORKS${d.number ? ' · ' + d.number : ''}`, t, 1 - clamp((t - (T.TITLE - .45)) / .45));
  s += endCard(t - T.STORY_END);
  return wrap(s);
}
function pointAtPay(pts: number[][], k: number) {
  let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  let A = clamp(k) * L, i = 1;
  for (; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (A <= l) { const f = A / (l || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]; } A -= l; }
  return pts[pts.length - 1];
}
const wrap = (s: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${FR.W} ${FR.H}" width="${FR.W}" height="${FR.H}">${s}</svg>`;

export function defineExplainer(d: Explainer) {
  DEF = d;
  const w: any = window;
  w.load = async (o: { aspect?: Aspect; palette?: string; fps?: number } = {}) => {
    setAspect(o.aspect || '16x9'); setPalette(o.palette || 'colour-light');
    document.documentElement.style.background = page().bg;
    const st = stage(); st.style.width = FR.W + 'px'; st.style.height = FR.H + 'px';
    const faces = ['400 50px "Instrument Serif"', 'italic 400 50px "Instrument Serif"', '500 20px "IBM Plex Mono"', '400 28px Inter', '500 28px Inter'];
    await Promise.all(faces.map(f => document.fonts.load(f)));
    await document.fonts.ready;
    resetMeasure();
    TL = timeline(d);
    layoutHeader(d.title);
    d.setup?.(TL);
    CUES = buildCues(d, TL);
    w.DURATION = TL.DURATION; w.CUES = CUES;
    w.BEATS = TL.all.map(b => ({ n: b.n, id: b.id, a: b.a, b: b.b, read: b.read, dive: b.dive || 0, text: b.text, chapter: b.chapter, acc: b.acc }));
    return { slug: d.slug, title: plainTitle(d.title), duration: TL.DURATION, width: FR.W, height: FR.H, aspect: FR.aspect, palette: o.palette || 'colour-light', beats: w.BEATS, cues: CUES, safe: FR.safe, minText: FR.minText, capBody: 13 * FR.TS, bg: page().bg };
  };
  w.render = async (t: number, o: { layer?: string } = {}) => {
    if (!TL) await w.load({});
    resetReg(); resetIds();
    stage().innerHTML = frame(t, o.layer);
    return { texts: REG.texts.map(x => ({ ...x, x: +x.x.toFixed(1), y: +x.y.toFixed(1), w: +x.w.toFixed(1), h: +x.h.toFixed(1) })), moving: REG.moving };
  };
  w.frameSVG = (t: number) => { resetReg(); resetIds(); return frame(t); };
  // a live preview when the page is opened by hand (never under automation)
  if (!navigator.webdriver && !new URLSearchParams(location.search).has('still')) {
    const q = new URLSearchParams(location.search);
    w.load({ aspect: (q.get('aspect') as Aspect) || '16x9', palette: q.get('palette') || 'colour-light' }).then(() => {
      const t0 = performance.now(), from = Number(q.get('t') || 0);
      const loop = () => { w.render((from + (performance.now() - t0) / 1000) % w.DURATION); requestAnimationFrame(loop); };
      loop();
    });
  }
}
