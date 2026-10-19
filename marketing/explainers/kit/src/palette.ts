/* Palettes. Scenes never write a hex value: they name a ROLE (structure, ground, water, air, power, signal) and a
 * STATE (normal, lit, cavity), and the current palette (palettes.json) resolves it to a token map that isogen's emit()
 * and the raw-SVG helpers use. The page tokens (bg, ink, muted, surface, track, halo, haloOp) come from the same
 * palette. The body tones follow one rule in both modes (the Anatomy skill's four-shade model, 19 Oct 2026): the top
 * of a part is its lightest body tone (`face`), the side turned to the light (+v, left on screen) next (`mid`), the
 * side turned away (+u, right) darkest (`shade`), with `shade1` and `shade2` between them for prisms. */
import DATA from '../../palettes.json';

export type Role = 'structure' | 'ground' | 'water' | 'air' | 'power' | 'signal';
/** normal; lit (the beat's subject: the top in `active`, the sides leaning toward it); cavity (the inside of a cutaway,
 *  a pit, a duct: the three body tones kept, nearer the page) */
export type State = 'normal' | 'lit' | 'cavity';
export type Tokens = Record<string, string>;
const D: any = DATA;

let NAME = 'colour-light';
let PAL: any = D.palettes[NAME];
let PAGE: Tokens = D.pages[PAL.page];
const cache = new Map<string, Tokens>();
const mixCache = new Map<string, Tokens>();

export const PALETTE_NAMES: string[] = Object.keys(D.palettes);
export function setPalette(name: string) {
  if (!D.palettes[name]) throw new Error(`unknown palette ${name}; one of ${PALETTE_NAMES.join(', ')}`);
  NAME = name; PAL = D.palettes[name]; PAGE = D.pages[PAL.page]; cache.clear(); mixCache.clear();
}
export const paletteName = () => NAME;
export const paletteKind = (): 'colour' | 'mono' | 'accent' => PAL.kind;
export const isDark = () => PAL.mode === 'dark';
export const markTheme = (): string => PAL.mark;
/** page tokens: bg, ink, muted, surface, track, halo, haloOp (the halo's colour and strength, K.halo) */
export const page = (): Tokens => PAGE;

/** the token map for a role in a state, ready for emit(): face mid shade shade1 shade2 stroke detail mark plate card
 *  active accent ink hot go gold body glint ... */
export function ramp(role: Role | string, state: State | string = 'normal'): Tokens {
  const key = role + '|' + state;
  let t = cache.get(key);
  if (t) return t;
  const fam = PAL.roles[role] || PAL.roles.structure;
  const base = D.ramps[PAL.mode][fam], common = D.common[PAL.common];
  const acc = PAL.accent ? D.ramps[PAL.mode][PAL.accent] : null;
  // accent-led palettes: the brand family takes every saturated job (detail, active, accent), bodies stay neutral
  const detail = acc ? acc.detail : base.detail, active = acc ? acc.active : base.active;
  const accent = acc ? acc.stroke : (fam === 'mono' ? base.stroke : base.stroke);
  const lit = state === 'lit' || state === 'light-active' || state === 'dark-active', cav = state === 'cavity', dark = PAL.mode === 'dark';
  // the body tones: the top of a part is its lightest body tone and the side turned away from the light its darkest in
  // BOTH modes. The dark ramps (palettes.json) run lighter toward `shade`, so there face and shade swap; plate, card,
  // body, rest and glint keep reading the ramp as written (body and glint take the tone that contrasts most with the page)
  const top = dark ? base.shade : base.face, low = dark ? base.face : base.shade;
  // a cavity keeps all three tones (so it has form) and sits nearer the page: toward the ink by .10 in light (teal, the
  // ground role, still keeps `detail` at 3.12:1 on its face; amber's detail falls back through markOn), toward the
  // page bg by .2 in dark (founder decision F3; the alternative is to inherit the normal tones, Anatomy's choice)
  const ck = cav ? (dark ? .2 : .1) : 0, cv = (h: string) => (ck ? mixHex(h, dark ? PAGE.bg : PAGE.ink, ck) : h);
  // lit: the top takes `active` and the sides lean .3 toward it, so a tall thin lit part (a post, a lever) reads as lit
  // from the side too (Anatomy's lit-shade)
  const mid = lit ? mixHex(base.mid, active, .3) : cv(base.mid), shade = lit ? mixHex(low, active, .3) : cv(low);
  t = {
    face: lit ? active : cv(top), mid, shade, shade1: mixHex(shade, mid, .35), shade2: mixHex(shade, mid, .7), stroke: base.stroke,
    detail: lit ? common.activeMark : detail, mark: detail, plate: base.face, card: base.card, active, accent,
    none: 'none', white: common.white, ink: common.ink,
    hot: acc ? detail : common.hot, go: acc ? detail : common.go, gold: common.gold, goldEdge: common.goldEdge,
    // a solid body (a planet): a light tone on a light page (like the slab), the shade tone on a dark page; its
    // highlight is drawn as a soft gradient of `glint`
    live: detail, rest: base.shade, body: base.shade, glint: dark ? base.stroke : base.face, surface: PAGE.surface, bg: PAGE.bg, text: PAGE.ink, muted: PAGE.muted,
  };
  cache.set(key, t);
  return t;
}
/** the token map of a role part way from normal to lit (k in 0..1, quantised to 1/32 so a cross-fade costs 33 maps,
 *  not one a frame): every token that differs between the two ramps (face, mid, shade, shade1, shade2, detail) is
 *  mixed; the rest is the normal ramp. em(shapes, c, role, k) takes k in place of a state */
export function rampMix(role: Role | string, k: number): Tokens {
  const q = Math.round(Math.max(0, Math.min(1, k)) * 32) / 32;
  if (q <= 0) return ramp(role, 'normal'); if (q >= 1) return ramp(role, 'lit');
  const key = role + '|' + q;
  let t = mixCache.get(key);
  if (t) return t;
  const a = ramp(role, 'normal'), b = ramp(role, 'lit');
  t = { ...a };
  for (const tok of Object.keys(a)) if (a[tok] !== b[tok] && a[tok].startsWith('#') && b[tok].startsWith('#')) t[tok] = mixHex(a[tok], b[tok], q);
  mixCache.set(key, t);
  return t;
}
/** one token of a role: col('power', 'detail'); col(role, 'face', 'cavity') is a cavity face, for a mark's `on:` */
export const col = (role: Role | string, token: string, state: State | string = 'normal') => ramp(role, state)[token];
/** outline levels (Anatomy's tone hierarchy is the OUTLINE's strength, never the fills): how far the stroke is mixed
 *  toward the face. hi = the subject and anything lit, mid = structure, lo = the base, feet and floor; while a beat
 *  lights a group, every other part of the same role draws one level down */
export const LEVELS = { hi: 0, mid: .25, lo: .45 } as const;
export type Level = keyof typeof LEVELS;
/** the outline colour of a token map at a level: em({ level }) and anatSolid({ level }) stroke in it */
export const levelStroke = (tok: Tokens, level: Level = 'hi') => (LEVELS[level] ? mixHex(tok.stroke, tok.face, LEVELS[level]) : tok.stroke);
/** the accent (caption rims, leaders, plate rims, progress) of a role */
export const accent = (role: Role | string) => ramp(role).accent;
/** the live colour of a role's phenomenon (comets, current dashes, wavefronts) */
export const live = (role: Role | string) => ramp(role).detail;

/* ---------- contrast (WCAG 2.x relative luminance) ---------- */
const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export function luminance(h: string) {
  const [r, g, b] = hex(h).map(c => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string) { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
/** the colour of a role's meaning-carrying mark drawn ON a given colour: its live colour when that keeps 3:1 against
 *  the colour beneath (WCAG 1.4.11), else the first of its stroke / card / the page ink that does */
export function markOn(role: Role | string, on: string, min = 3) {
  const r = ramp(role), cands = [r.detail, r.stroke, r.card, r.accent, PAGE.ink, PAGE.bg];
  return cands.find(c => c && c.startsWith('#') && contrast(c, on) >= min) || cands.reduce((a, b) => (contrast(b, on) > contrast(a, on) ? b : a));
}
/** text in an accent colour falls back to ink where the accent would read below WCAG AA (4.5:1) on its plate */
export function textOn(fg: string, bg: string, min = 4.5) { return contrast(fg, bg) >= min ? fg : PAGE.ink; }
/** a colour as text on bg: itself if it reads at AA, else mixed toward the page ink just until it does (keeps the hue:
 *  an Indic headline's payoff word, which has no italic, is set in this colour) */
export function inkTint(fg: string, bg: string, min = 4.5) { for (let k = 0; k <= 1.0001; k += .05) { const c = k ? mixHex(fg, PAGE.ink, k) : fg; if (contrast(c, bg) >= min) return c; } return PAGE.ink; }
export function mixHex(a: string, b: string, k: number) {
  if (k <= 0) return a; if (k >= 1) return b;
  const A = hex(a), B = hex(b);
  return '#' + A.map((v, i) => Math.round((v + (B[i] - v) * k) * 255).toString(16).padStart(2, '0')).join('');
}
/** greyscale by luminance (the brand mark in mono palettes) */
export function grey(h: string) { const l = luminance(h), s = l <= 0.0031308 ? l * 12.92 : 1.055 * Math.pow(l, 1 / 2.4) - .055, v = Math.round(s * 255).toString(16).padStart(2, '0'); return '#' + v + v + v; }
