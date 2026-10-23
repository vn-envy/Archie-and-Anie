/* compile.ts: ExplainerSpec v0 -> a kit K.World and its cuts (split plan S12, C.2).
 *
 * The spec places parts by relation; this file is where geometry, anchors and cameras live, written once per part
 * kind and never per topic. Every drawing is a pure function of t through the CHANNELS: the spec's drives become keyed
 * tweens on the beat clocks of each cut (setup), exactly as a kit topic keys its physics, and every part's geometry is
 * a function of the channel state X, so a shot can frame a part through its whole range of motion.
 *
 *   solve()   parts -> solids: points (for framing), anchors, the level they live on
 *   draw()    a view's world: stage, sections, housings, shafts, rotors, props, then the phenomena
 *   beats     shots solved per aspect with K.shotFit, items (tags, labels, notes) scheduled by the kit, captions
 *             anchored on parts, labels placed beside their parts, the magnifier, dives and surfaces
 *   cuts      long, short and lesson (60-90 s; mounted as long + short of its own page: pilot/gaps.md G1)
 *
 * Coordinates are the kit's world units (spec.unit metres each): u across, v into the picture (the near face of a
 * stage is v = 0), w up. Nothing here names a colour: roles and tokens only. */
import * as K from '../src';
import type { V3, Cam, Clock, View, BeatDef, Timeline, CutSpec, ItemDef } from '../src';
import { parseSpec, canonicalJson, specIdOf, type ExplainerSpec, type Part, type Phen, type Beat } from './spec';

type X = Record<string, number>;
type Role = 'structure' | 'ground' | 'water' | 'air' | 'power' | 'signal';
type Solid = { p: Part; role: Role; level: string; pts: (x: X) => V3[]; anchor: (a: string, x: X) => V3 };
type Key = { t: number; v: number };
export type Compiled = { id: string | null; bytes: number; spec: ExplainerSpec; world: K.World; long: CutSpec; short: CutSpec; lesson: { h: CutSpec; v: CutSpec }; warnings: string[] };

const { A, seg, clamp, lerp, inOut, scr, col, live, accent, page, SW, f1 } = K;
const pathEl = K.path;
const gauss = (x: number) => Math.exp(-x * x);
const D2R = Math.PI / 180;
const REST = .35;
/** the first candidate keeping `min` contrast on every background (lava world.ts pick) */
function pick(cands: string[], bgs: string[], min = 3.4) {
  for (const c of cands) if (c && c.startsWith('#') && bgs.every(b => K.contrast(c, b) >= min)) return c;
  const worst = (c: string) => Math.min(...bgs.map(b => K.contrast(c, b)));
  return cands.reduce((a, b) => (worst(b) > worst(a) ? b : a));
}
const worstOf = (c: string, bgs: string[]) => bgs.reduce((a, b) => (K.contrast(c, b) < K.contrast(c, a) ? b : a));
const keyed = (keys: Key[], t: number) => {
  if (t <= keys[0].t) return keys[0].v;
  for (let i = 1; i < keys.length; i++) if (t < keys[i].t) { const a = keys[i - 1], b = keys[i]; return lerp(a.v, b.v, inOut(seg(t, a.t, b.t))); }
  return keys[keys.length - 1].v;
};
const boxPts = (a: V3, b: V3): V3[] => { const o: V3[] = []; for (const u of [a[0], b[0]]) for (const v of [a[1], b[1]]) for (const w of [a[2], b[2]]) o.push([u, v, w]); return o; };

/* ================= what this compiler draws (drawnIssues) =================
 * The grammar (spec.ts) is wider than the drawing: a phenomenon is drawn on some hosts only, a part in some placements
 * only, a device on some parts only, and some fields are read only in some placements. A spec asking for anything else
 * would compile and silently draw less than it says, and kit QA (which checks what is drawn) could not see the gap.
 * So compileSpec refuses it, every reason at once, and the static lint (S14: all the product can run at request time)
 * refuses it too: a part, a phenomenon or a device with no drawing, and a field written where its placement does not
 * read it (a part's in FIELDS, a note's and a label's in their own rules, a cut's xDrop). A field that a placement needs
 * and the grammar leaves optional (because another placement does not read it) is required here. Each rule below
 * mirrors the drawing code it names; pilot/tools/lint-cases.mjs keeps a case for each.
 * A family's declared additions (its card's section 3: drawn by its first pack, counted in that pack's S) carry an
 * `adds` key; a family preview (the compose arm before that pack exists) compiles them as stand-ins and lists them. */
export type Undrawn = { path: string; message: string; adds?: string };
/** each family's additions to the grammar that no pack draws yet (pilot/family/<family>.md, section 3) */
export const FAMILY_ADDS: Record<string, string[]> = {
  'body.organ': ['valve', 'membrane', 'cell', 'figure', 'side organ', 'squeeze', 'phenomenon on a body part', 'magnifier on a body part'],
};
const BODY_KINDS = new Set(['valve', 'membrane', 'cell']);
/** phenomena in the grammar that v0 draws on no host at all (the compose prompt names them, so a model does not spend
 *  its one repair on them) */
export const UNHOSTED_PHEN: readonly string[] = ['arcArrow', 'conductor', 'cone', 'waveArcs'];
/** parts with a body on screen that a label plate must not cover (a field, a stage, a pipe or a layer spans the scene) */
const COMPACT = new Set(['body', 'chamber', 'instrument', 'rotor', 'prop', 'mouth', 'gear', 'valve', 'membrane', 'cell']);
export function drawnIssues(spec: ExplainerSpec): Undrawn[] {
  const out: Undrawn[] = [], no = (path: string, message: string, adds?: string) => { out.push({ path, message, ...(adds ? { adds } : {}) }); };
  const P = new Map<string, any>(spec.parts.map(p => [p.id, p])), kindOf = (id?: string) => (id ? P.get(id)?.kind : undefined);
  // the compiler's stageOf: up through in, on, at, from to the stage a part stands in
  const stageOf = (id?: string): any => { let q = id ? P.get(id) : undefined; for (let n = 0; q && q.kind !== 'stage' && n < 64; n++) { const h = q.in || q.on || q.at || q.from; q = h ? P.get(h) : undefined; } return q?.kind === 'stage' ? q : null; };
  const dome = (g: any) => g?.top === 'dome', sea = (g: any) => g?.top === 'sea', sectioned = (g: any) => dome(g) && g.section === 'front';   // drawSection runs in drawDome only
  const sky = (g: any) => g?.kind === 'stage' && g.top === 'flat' && spec.parts.some(q => q.kind === 'field' && q.around === g.id);
  const housing = (id?: string) => kindOf(id) === 'chamber' && !!P.get(id!).on, lens = (id?: string) => kindOf(id) === 'chamber' && !!P.get(id!).in;
  const first = (pred: (q: any) => boolean) => spec.parts.find(pred)?.id;
  const planet = first(q => q.kind === 'body' && !q.at && q.form === 'globe'), star = planet && first(q => q.kind === 'body' && q.at === planet && q.form === 'globe');
  const magF = planet && first(q => q.kind === 'field' && q.around === planet && q.form === 'loops' && !q.dir), mpF = planet && first(q => q.kind === 'field' && q.around === planet && q.form === 'lines' && !q.dir);
  const atom = (q: any) => q?.kind === 'body' && !q.pos && kindOf(q.at) === 'stage';
  const curtain = (q: any) => q?.kind === 'field' && !q.dir && kindOf(q.around) === 'stage' && sky(P.get(q.around));
  const seaFlow = (q: any) => q?.kind === 'field' && kindOf(q.around) === 'stage' && sea(P.get(q.around));
  // a pipe in a stage's section (compile's `sec`): to or from a lens, its ends neither a housing, a gear nor a rotor
  const secPipe = (q: any) => q?.kind === 'pipe' && !!(stageOf(q.from) || stageOf(q.to)) && !q.in && ![q.from, q.to].some((e: string) => housing(e) || kindOf(e) === 'gear' || kindOf(e) === 'rotor') && (lens(q.to) || lens(q.from));
  const secDrawn = (q: any) => secPipe(q) && sectioned(stageOf(lens(q.to) ? q.to : q.from));
  const framed = new Set(Object.values(spec.shots).flatMap(sh => sh.frame.map(f => (typeof f === 'string' ? f : f.part))));
  const magnified = new Set(spec.beats.flatMap(b => [b.reveal?.magnify, b.reveal?.also]).filter(Boolean) as string[]);
  // the parts a beat or a shot points at (a pack's world may hold parts its lesson leaves out: those are not claims)
  const named = new Set([...framed, ...spec.beats.flatMap(b => [b.caption.part, b.hand?.along, ...(b.lit || []), ...(b.labels || []).map(l => l.part), ...(b.notes || []).map(n => n.part), ...(b.drive || []).map(d => d.action)])].filter(Boolean) as string[]);
  const bodyPart = (q: any) => BODY_KINDS.has(q?.kind) || (q?.kind === 'prop' && q.form === 'figure');
  spec.parts.forEach((p: any, i) => {
    const at = `parts.${i}`, g = p.kind === 'stage' ? p : stageOf(p.id);
    switch (p.kind) {
      case 'stage': if (p.dome && p.top !== 'dome') no(`${at}.dome`, 'only a domed top takes a dome'); break;
      case 'layer': if (sea(g)) { if (first(q => q.kind === 'layer' && q.in === p.in) !== p.id) no(at, `a sea draws one layer: ${p.id} is its second`); } else if (!sectioned(g)) no(at, 'a layer is drawn in a sea, or on the front section of a domed stage'); break;
      case 'recess': if (!dome(g)) no(at, 'a recess (a crater) is drawn on a domed stage'); else if (first(q => q.kind === 'recess' && q.on === p.on) !== p.id) no(at, `a stage draws one recess: ${p.id} is its second`); break;
      case 'mouth': if (kindOf(p.at) !== 'recess' || !dome(stageOf(p.at))) no(at, 'a mouth (a vent) is drawn at a recess on a domed stage'); break;
      case 'chamber':
        if (p.in) { if (!sectioned(g)) no(at, 'a chamber in a host is drawn in the front section of a domed stage'); if (p.shape !== 'lens' || (p.open && p.open !== 'section')) no(at, "a chamber in a host is drawn as a lens, open with its host's section"); }
        else if (kindOf(p.on) !== 'shaft' || P.get(p.on).in) no(at, 'a chamber on a host is a housing on a tower (a shaft standing on a stage)');
        else if (p.shape !== 'box' || (p.open && p.open !== 'lid')) no(at, 'a housing is drawn as a box, its lid off at its own level');
        break;
      case 'shaft': if (p.in ? !housing(p.in) : !g) no(at, 'a shaft is in a housing, or stands on a stage (a tower)'); break;
      case 'gear': if (!housing(p.in)) no(at, 'a gear train is drawn in a housing'); break;
      case 'rotor': if (p.form === 'blades' ? !housing(p.on) : !housing(p.in)) no(at, 'a rotor with blades is on a housing; a drum is in one'); break;
      case 'instrument':
        if (p.form === 'dial' && !dome(g)) no(at, 'a dial stands on a domed stage');
        if ((p.form === 'radar' || p.form === 'buoy') && !sea(g)) no(at, `a ${p.form} is drawn over or in a sea`);
        if (p.form === 'meter' && !framed.has(p.id)) no(at, 'a meter is drawn while a shot frames it, and no shot does');
        if (p.offset !== undefined && p.form !== 'radar' && p.form !== 'buoy') no(`${at}.offset`, 'only a radar or a buoy is placed by an offset');
        break;
      case 'prop':
        if (p.form === 'figure') { if (kindOf(p.on) !== 'stage') no(at, 'a figure stands on a stage'); else no(at, "a figure (the body outline) is drawn by the body family's first pack", 'figure'); }
        else if (p.in) { if (!housing(p.in) || (p.form !== 'box' && p.form !== 'cyl')) no(at, 'a prop in a host is a box or a cylinder in a housing'); }
        else if (p.form === 'cloud') { if (!(seaFlow(P.get(p.on)) || (kindOf(p.on) === 'stage' && sky(P.get(p.on))))) no(at, 'a cloud is drawn over a flow on a sea, or over a sky'); }
        else if (p.form === 'ridge') { if (!(kindOf(p.on) === 'stage' && sea(P.get(p.on)))) no(at, "a ridge is drawn at a sea's end"); }
        else if (kindOf(p.on) === 'stage') no(at, `a ${p.form} on a stage (a side organ) is drawn by the body family's first pack`, 'side organ');
        else no(at, 'a box or a cylinder is drawn in a housing');
        if (p.at && p.form !== 'ridge') no(`${at}.at`, 'only a ridge says which end it stands at');
        break;
      case 'field': {
        const h = P.get(p.around);
        if (h.kind === 'body' && h.id === planet) { if (p.dir || first(q => q.kind === 'field' && q.around === h.id && q.form === p.form && !q.dir) !== p.id) no(at, 'a planet draws one field of loops (its field) and one of lines (its magnetopause), neither with a dir'); }
        else if (h.kind === 'body' && h.id === star) { if (p.form !== 'lines' || !p.dir || first(q => q.kind === 'field' && q.around === h.id) !== p.id) no(at, 'a star draws one field, its wind: lines with a dir'); }
        else if (seaFlow(p)) { if (p.form === 'loops' ? !!p.dir : !(p.dir === '+u' || p.dir === '-u' || p.dir === '+w')) no(at, "a sea's flows are lines along it (+u, -u) or up its face (+w), or a loop with no dir"); }
        else if (curtain(p)) { if (p.form !== 'lines') no(at, 'a field over a sky is its curtain: lines with no dir'); }
        else if (curtain(h)) { if (p.dir !== '-w') no(at, "field lines over a curtain run down it (dir '-w')"); }
        else no(at, 'a field is drawn around a sea, a sky, a planet or its star, or over a curtain');
        if (p.pos && !(seaFlow(p) && p.form === 'loops')) no(`${at}.pos`, "only a sea's loop stands at a channel's place");
        if (p.at && !seaFlow(p)) no(`${at}.at`, "only a sea's flows say where on it they run");
        break;
      }
      case 'body':
        if (p.pos) { if (!planet) no(at, "a travelling body is drawn in a planet's space"); if (p.offset !== undefined) no(`${at}.offset`, 'a travelling body is placed by its channel, not an offset'); }
        else if (!p.at) { if (p.id !== planet) no(at, p.form === 'globe' ? 'a scene draws one planet' : 'a disc is placed at a stage (an atom) or travels (pos)'); }
        else if (atom(p)) { if (!magnified.has(p.id) && named.has(p.id)) no(at, `an atom is drawn in a magnifier, and no beat magnifies ${p.id}, which a beat or a shot names`); }
        else if (p.id !== star) no(at, "a body at another is its planet's star (a globe), or travels (pos)");
        if (p.to && !p.pos) no(`${at}.to`, 'only a travelling body (pos) goes to a part');
        break;
      case 'pipe':
        if (p.in && !housing(p.in)) no(at, "a pipe is a cable in a housing, or runs in a stage's section");
        else if (secPipe(p) && !secDrawn(p)) no(at, 'a pipe to a chamber in a host is drawn in the front section of a domed stage');
        if (p.path && !secPipe(p)) no(`${at}.path`, 'only a pipe in a section takes a path');
        break;
      case 'valve': case 'membrane': case 'cell': no(at, `a ${p.kind} is in the body family's grammar (pilot/family/body.organ.md); its drawing comes with the family's first pack`, p.kind); break;
    }
  });
  // a part's fields by placement: [the placement, fields its drawing does not read (refused; '=k': this value of k is not
  // drawn), fields it needs (the grammar leaves them optional), why]. A table every part of every spec is run through,
  // so no row is one topic's code
  const faceFlow = (q: any) => seaFlow(q) && (q.dir === '+w' || q.dir === '-w');
  // a part's role is drawn by a beat captioned on it with no acc of its own (accOf), a sea's flow along it, a ridge, the
  // planet, its star, a travelling body and a prop in a housing; the body family's additions take theirs (its card)
  const accless = new Set(spec.beats.filter(b => !b.acc).map(b => b.caption.part));
  const roleDrawn = (q: any) => accless.has(q.id) || (seaFlow(q) && !faceFlow(q)) || (q.kind === 'prop' && (q.form === 'ridge' || !!q.in || kindOf(q.on) === 'stage')) || q.id === planet || q.id === star || (q.kind === 'body' && !!q.pos) || BODY_KINDS.has(q.kind);
  const FIELDS: [(q: any) => boolean, string[], string[], string][] = [
    [q => q.kind === 'stage' && q.top === 'sea' && q.section !== 'front', ['=section'], [], "a sea is drawn opened along its near face (drawSea): its section is 'front'"],
    [q => q.kind === 'stage' && q.top === 'flat' && q.section === 'front', ['=section'], [], "a flat stage is drawn whole (no section): 'none'"],
    [q => q.kind === 'stage' && q.top === 'flat' && q.strata > 2, ['=strata'], [], 'a flat stage draws at most two strata'],
    [q => q.kind === 'layer' && sea(stageOf(q.id)), ['from'], [], 'a layer in a sea runs from the surface down to its bed (zBed)'],
    [q => q.kind === 'layer' && !sea(stageOf(q.id)), ['tilt'], ['from'], "a layer in a section runs from one depth to another; only a sea's layer tilts"],
    [q => q.kind === 'chamber' && !!q.on, ['offset', 'depth'], [], 'a housing sits on its tower; offset and depth place a lens in a section'],
    [q => q.kind === 'rotor' && q.form === 'drum', ['pitch', 'blades', 'faces'], [], 'a drum is drawn from its radius, its length (hub) and its spin (drum)'],
    [q => q.kind === 'shaft' && !q.in, ['spin', 'length'], ['height'], 'a tower is a still column to its height (shaftDraw)'],
    [q => q.kind === 'shaft' && !!q.in, ['height'], ['length'], 'a shaft in a housing runs its length'],
    [q => q.kind === 'shaft' && !!q.in && Array.isArray(q.radius), ['radius'], [], 'a shaft in a housing is a cylinder of one radius (only a tower tapers)'],
    [q => q.kind === 'instrument' && q.form === 'meter', ['height'], ['at'], 'a meter is drawn at one size, beside the anchor (at) of its host'],
    [q => q.kind === 'instrument' && q.form !== 'meter', ['at'], ['height'], 'a dial, a radar or a buoy stands where its stage puts it, to its height'],
    [q => q.kind === 'instrument' && (q.form === 'radar' || q.form === 'buoy'), ['dial'], [], 'a radar or a buoy reads no channel'],
    [q => q.kind === 'body' && !q.at, ['offset'], [], 'a planet is the centre of its space; offset places a body from the part it is at'],
    [q => atom(q), ['radius'], [], 'an atom is drawn at one size in its magnifier (atomIn)'],
    [q => q.kind === 'body' && !atom(q), [], ['radius'], 'a planet, a star or a travelling body is drawn to its radius'],
    [q => seaFlow(q) && q.form === 'loops', ['at'], [], "a sea's loop stands at its pos channel"],
    [q => q.kind === 'field' && curtain(P.get(q.around)) && q.form !== 'lines', ['=form'], [], 'field lines over a curtain are drawn as lines (drawSky)'],
    [q => q.kind === 'body' && (!!q.pos || atom(q)) && q.form !== 'disc', ['=form'], [], 'a travelling cloud or an atom is drawn as a disc'],
    [q => q.kind === 'pipe' && !secPipe(q), ['width'], [], 'a cable is drawn at one width (cableDraw)'],
    [q => q.kind === 'pipe' && secPipe(q), [], ['width'], 'a pipe in a section is drawn to its width'],
    [q => faceFlow(q), ['reach'], [], "water rising up a sea's face rises to its surface (flowOf)"],
    [q => q.kind === 'field' && !faceFlow(q), [], ['reach'], 'a field is drawn to its reach'],
    [q => q.kind === 'prop', ['shape'], [], "a cs_ shape is drawn by P4's shape compiler (pilot/gaps.md G4): v0 would draw the prop's form instead"],
    [q => !roleDrawn(q), ['role'], [], "it is drawn in its kind's own role (a part's role is drawn only by a beat captioned on it with no acc, a sea's flow, a ridge, the planet, its star, a travelling body or a prop in a housing)"],
  ];
  spec.parts.forEach((p: any, i) => FIELDS.forEach(([is, unread, needs, why]) => { if (!is(p)) return;
    unread.forEach(k => { const f = k.replace('=', ''); if (p[f] !== undefined) no(`parts.${i}.${f}`, `${p.id}'s ${f}${f === k ? ' is not read here' : ` ${JSON.stringify(p[f])} is not drawn`}: ${why}`); });
    needs.forEach(k => { if (p[k] === undefined) no(`parts.${i}.${k}`, `${p.id} needs its ${k}: ${why}`); }); }));
  // phenomena: [drawn on this host, entries it reads, its channel ('need' | 'may' | 'no'), reads size, reads pos]
  type Rule = [boolean, number, 'need' | 'may' | 'no', boolean, boolean];
  const count = new Map<string, number>();
  spec.phen.forEach((f, i) => {
    const at = `phen.${i}`, h = P.get(f.part), g = h.kind === 'stage' ? h : stageOf(h.id), key = `${f.kind}@${f.part}`;
    count.set(key, (count.get(key) || 0) + 1);
    if (UNHOSTED_PHEN.includes(f.kind)) { no(at, `${f.kind} is not drawn on ${/^[aeiou]/.test(h.kind) ? 'an' : 'a'} ${h.kind} or any other host in v0`); return; }
    if (bodyPart(h)) { no(at, `${f.kind} on a ${h.kind === 'prop' ? 'figure' : h.kind} is drawn by the body family's first pack`, 'phenomenon on a body part'); return; }
    if (f.kind === 'swell' && secPipe(h)) { no(at, "a swell along a pipe (a squeeze wave) is drawn by the body family's first pack", 'squeeze'); return; }
    const R: Partial<Record<string, Rule>> = {
      jet: [h.kind === 'mouth' && kindOf(h.at) === 'recess' && dome(g), 1, 'may', true, false],
      plume: h.kind === 'mouth' ? [kindOf(h.at) === 'recess' && dome(g), 1, 'no', false, false] : [h.kind === 'body' && !!h.pos, 1, 'may', false, false],
      swell: h.kind === 'stage' ? [dome(h), 1, 'need', true, false] : h.kind === 'layer' ? [sea(g), 1, 'need', true, true] : [lens(h.id) || h.id === mpF || atom(h), 1, 'need', false, false],
      stream: seaFlow(h) ? [h.form === 'lines', 1, 'may', false, false] : [secDrawn(h) || (h.kind === 'rotor' && h.form === 'blades') || h.id === mpF, 1, h.id === mpF ? 'need' : 'may', false, false],
      bubbles: h.kind === 'pipe' ? [secDrawn(h), 1, 'may', false, true] : [atom(h), 1, 'need', false, false],   // a pipe's show in a magnifier on it
      current: [h.kind === 'pipe' && !secPipe(h), 1, 'may', false, false],
      rings: [h.id === planet, 1, 'need', false, false],
      fieldLoop: [h.id === magF, 1, 'need', false, true],
      particles: [h.id === magF || curtain(P.get(h.around)) && h.dir === '-w' || atom(h), 1, 'need', false, false],
      force: [h.id === mpF || (h.kind === 'body' && !!h.pos), 1, 'need', false, false],
      rays: [curtain(h) || atom(h), curtain(h) ? 3 : 1, 'need', false, false],
      heat: [atom(h), 1, 'need', false, false],
    };
    const r = R[f.kind];
    if (!r || !r[0]) { no(at, `${f.kind} is not drawn on ${/^[aeiou]/.test(h.kind) ? 'an' : 'a'} ${h.kind}${h.form ? ` (${h.form})` : ''} here`); return; }
    if (f.kind === 'bubbles' && h.kind === 'pipe' && !magnified.has(h.id)) no(at, `bubbles in a pipe are drawn in a magnifier on it (magmaIn), and no beat magnifies ${h.id}`);
    if (count.get(key)! > r[1]) no(at, `a ${h.kind} draws ${r[1] === 1 ? 'one' : r[1]} ${f.kind}${r[1] === 1 ? '' : ' entries'}: this one is not drawn`);
    if (r[2] === 'need' && !f.ch) no(at, `${f.kind} on ${f.part} draws its channel, and has none`);
    if (r[2] === 'no' && f.ch) no(`${at}.ch`, `${f.kind} on a ${h.kind} follows its jet; its own channel is not read`);
    if (f.size !== undefined && !r[3]) no(`${at}.size`, `the size of ${f.kind} on a ${h.kind} is not drawn`);
    if (f.pos && !r[4]) no(`${at}.pos`, `the place of ${f.kind} on a ${h.kind} is not drawn`);
  });
  // a sea's flow reads its first phenomenon only
  spec.parts.forEach(q => { if (seaFlow(q) && spec.phen.filter(f => f.part === q.id).length > 1) no(`parts.${spec.parts.indexOf(q)}`, `a sea's flow draws one phenomenon, its stream: ${q.id} has more`); });
  // devices: what a section, a magnifier, an explode, a level and a hand-off are drawn on
  spec.beats.forEach((b, i) => {
    const at = `beats.${i}`, r = b.reveal;
    if (r?.section && !(kindOf(r.section) === 'stage' && sectioned(P.get(r.section)))) no(`${at}.reveal.section`, "a section opens on a domed stage's front face");
    if (r?.magnify) { const q = P.get(r.magnify);
      if (BODY_KINDS.has(q.kind)) no(`${at}.reveal.magnify`, `a magnifier on a ${q.kind} is drawn by the body family's first pack`, 'magnifier on a body part');
      else if (!(secDrawn(q) && spec.phen.some(f => f.kind === 'bubbles' && f.part === q.id)) && !(q.kind === 'rotor' && q.form === 'blades') && !atom(q)) no(`${at}.reveal.magnify`, "a magnifier shows a section pipe's bubbles, a blade's true section or an atom"); }
    if (r?.also && !(atom(P.get(r.also)) && atom(P.get(r.magnify!)))) no(`${at}.reveal.also`, 'a second magnifier shows a second atom beside the first');
    if (r?.explode && kindOf(r.explode) !== 'gear') no(`${at}.reveal.explode`, "an explode separates a gear train's stages");
    if (b.hand?.along) { const q = P.get(b.hand.along); if (!(q.kind === 'pipe' || seaFlow(q) || ['shaft', 'gear', 'rotor'].includes(q.kind))) no(`${at}.hand.along`, 'a hand-off runs along a pipe, a flow on a sea, a shaft, a gear or a rotor'); }
  });
  Object.entries(spec.shots).forEach(([k, sh]) => { if (sh.level) { const q = P.get(sh.level); if (!(q.kind === 'stage' || housing(q.id) || (q.kind === 'rotor' && q.form === 'drum') || q.id === planet)) no(`shots.${k}.level`, 'a level is a stage, a housing (opened), a drum (opened) or the planet (its polar view)'); } });
  // a note's axis and at, as notesOf reads them (its branches in order): a dimension on a sea or its layer reads at (its
  // end); one on a planet's field, over a stage, on a jet or on a rotor reads neither; any other dimension reads axis; a
  // note reads at; a quantity reads at unless it is on an atom, on an instrument while the shot frames a meter, or on a
  // cable. A label's at and side are not read on a dial the shot frames (its leader starts at the needle's scale) or on
  // the part the beat magnifies (it is placed in the bubble)
  spec.beats.forEach((b, i) => {
    const frame = new Set(spec.shots[b.shot].frame.map(f => (typeof f === 'string' ? f : f.part))), metered = [...frame].some(id => kindOf(id) === 'instrument' && P.get(id).form === 'meter');
    (b.notes || []).forEach((n: any, j) => {
      const q = P.get(n.part), k = q.kind, dim = n.form === 'dim', seaDim = dim && (sea(q) || (k === 'layer' && sea(P.get(q.in))));
      const fixed = dim && !seaDim && ((k === 'field' && ((!q.dir && kindOf(q.around) === 'body') || kindOf(q.around) === 'stage')) || (k === 'mouth' && spec.phen.some(f => f.kind === 'jet' && f.part === q.id)) || k === 'rotor');
      const reads: Record<string, boolean> = { axis: dim && !seaDim && !fixed, at: n.form === 'note' || seaDim || (n.form === 'qty' && !(k === 'body' && kindOf(q.at) === 'stage') && !(metered && k === 'instrument') && !(k === 'pipe' && !secPipe(q))) };
      for (const f of ['axis', 'at']) if (n[f] !== undefined && !reads[f]) no(`beats.${i}.notes.${j}.${f}`, `the ${n.form} ${n.id} on ${n.part} is placed without its ${f} (notesOf)`);
    });
    (b.labels || []).forEach((l: any, j) => {
      const fixed = (kindOf(l.part) === 'instrument' && P.get(l.part).form === 'dial' && frame.has(l.part)) || l.part === b.reveal?.magnify;
      for (const f of ['at', 'side']) if (fixed && l[f] !== undefined) no(`beats.${i}.labels.${j}.${f}`, `the label ${l.id} on ${l.part} is placed ${l.part === b.reveal?.magnify ? 'in the magnifier' : "at its dial's scale"}, without its ${f} (labelsOf)`);
    });
    // a magnifier beat's caption hangs from the bubble (capOf), a caption on a dial from the dial (its foot, its face)
    const dialCap = kindOf(b.caption.part) === 'instrument' && P.get(b.caption.part).form === 'dial';
    if ((b.reveal?.magnify || dialCap) && b.caption.at !== undefined) no(`beats.${i}.caption.at`, `the caption of ${b.id} hangs from its ${dialCap ? 'dial' : 'magnifier'}, without its part's anchor (capOf)`);
  });
  // an item the beat before it shows with until 'keep' (the same id) is one continuous item in the kit's timeline: it
  // keeps that beat's time, so its own t and phase are read only in a cut (long, short, its X trim, lesson) where the
  // beat before it does not carry it
  const cutRefs = (['long', 'short', 'lesson'] as const).flatMap(c => { const rs = spec.cuts[c].chapters.flatMap(ch => ch.beats.map(r => (typeof r === 'string' ? { id: r } : r) as { id: string; labels?: string[] })); const xd = spec.cuts[c].xDrop; return c === 'short' && xd ? [rs, rs.filter(r => !xd.includes(r.id))] : [rs]; });
  const itemsIn = (r: { id: string; labels?: string[] }) => { const b = spec.beats.find(x => x.id === r.id); return [...(b?.tags || []), ...(b?.labels || []), ...(b?.notes || [])].filter(it => !r.labels || r.labels.includes(it.id)) as any[]; };
  const timed = new Set<string>(), shown = new Set<string>();
  cutRefs.forEach(rs => rs.forEach((r, k) => { const kept = new Set(k ? itemsIn(rs[k - 1]).filter(it => it.until === 'keep').map(it => it.id) : []); itemsIn(r).forEach(it => { shown.add(`${r.id}|${it.id}`); if (!kept.has(it.id)) timed.add(`${r.id}|${it.id}`); }); }));
  spec.beats.forEach((b, i) => (['tags', 'labels', 'notes'] as const).forEach(g => ((b as any)[g] || []).forEach((it: any, j: number) => { const key = `${b.id}|${it.id}`;
    if (shown.has(key) && !timed.has(key)) for (const f of ['t', 'phase']) if (it[f] !== undefined) no(`beats.${i}.${g}.${j}.${f}`, `${it.id} in ${b.id} continues from the beat before it in every cut (until 'keep'): it keeps that beat's time, without its own ${f}`); })));
  // a part drawn from one point has one anchor (an atom, a star's wind, field lines over a curtain, a cloud over a sky, a
  // meter, a marker): a frame point's or a caption's at names nothing on it
  const onePoint = (q: any) => atom(q) || (q.kind === 'field' && (q.around === star || curtain(P.get(q.around)))) || (q.kind === 'prop' && q.form === 'cloud' && sky(P.get(q.on))) || (q.kind === 'instrument' && q.form === 'meter') || q.kind === 'marker';
  Object.entries(spec.shots).forEach(([k, sh]) => sh.frame.forEach((f, j) => { if (typeof f !== 'string' && f.at !== undefined && onePoint(P.get(f.part))) no(`shots.${k}.frame.${j}.at`, `${f.part} is drawn from one point: the anchor ${f.at} names nothing on it (frame it by its id)`); }));
  spec.beats.forEach((b, i) => { if (b.caption.at !== undefined && onePoint(P.get(b.caption.part))) no(`beats.${i}.caption.at`, `${b.caption.part} is drawn from one point: the caption's anchor ${b.caption.at} names nothing on it`); });
  // only the short cut is trimmed into the X cut (kit runtime xCut): the long and lesson cuts drop no beat
  (['long', 'lesson'] as const).forEach(c => { if (spec.cuts[c].xDrop) no(`cuts.${c}.xDrop`, 'only the short cut has an X trim (the kit trims the short cut); this xDrop is read by nothing'); });
  return out;
}

export function compileSpec(input: unknown, o: { sha256Hex?: (s: string) => string; familyPreview?: boolean } = {}): Compiled {
  const spec = parseSpec(input);
  const canonical = canonicalJson(spec), bytes = new TextEncoder().encode(canonical).length;
  const warnings: string[] = [];
  // refuse what is not drawn; in a family preview, the family's declared additions are stand-ins, listed as warnings
  const undrawn = drawnIssues(spec), adds = new Set(FAMILY_ADDS[spec.family] || []), shown = (u: Undrawn) => !!o.familyPreview && !!u.adds && adds.has(u.adds);
  const refused = undrawn.filter(u => !shown(u));
  if (refused.length) throw new Error(`the compiler does not draw what this spec asks for:\n${refused.map(u => `  ${u.path}: ${u.message}`).join('\n')}`);
  undrawn.filter(shown).forEach(u => warnings.push(`family preview, not drawn: ${u.path}: ${u.message}`));
  const M = spec.unit, m = (x: number) => x / M;
  const P = new Map<string, Part>(spec.parts.map(p => [p.id, p]));
  const phenOn = (id: string, kind?: string) => spec.phen.filter(f => f.part === id && (!kind || f.kind === kind));
  const roleOf = (p: Part): Role => (p.role as Role) || (p.kind === 'stage' || p.kind === 'recess' || p.kind === 'layer' ? 'ground' : p.kind === 'chamber' && p.in ? 'power' : p.kind === 'pipe' ? 'power' : 'structure');
  const CH = spec.channels;
  /** a channel normalised to 0..1 over its range */
  const nrm = (ch: string, x: X) => (x[ch] - CH[ch].min) / (CH[ch].max - CH[ch].min);
  const rest: X = Object.fromEntries(Object.entries(CH).map(([k, c]) => [k, c.init]));

  /* ================= solve: parts -> solids ================= */
  const S = new Map<string, Solid>();
  const stageOf = (id: string): Part & { kind: 'stage' } | null => { let q: Part | undefined = P.get(id); while (q && q.kind !== 'stage') { const h = (q as any).in || (q as any).on || (q as any).at || (q as any).from; q = h ? P.get(h) : undefined; } return (q as any) || null; };
  // ---- the stage: its tile, its top (flat or a dome, plus a swell), its crater
  type StageGeo = { U0: number; U1: number; V0: number; V1: number; D: number; cu: number; cv: number; HD: number; RD: number; SWA: number; RSW: number; swCh?: string;
    rec?: { RC: number; RF: number; CD: number }; section: boolean; flat: boolean; strata: number; id: string; sea?: Tilt; unit: number };
  type Tilt = { rest: [number, number]; to: [number, number]; ch: string };
  const SG = new Map<string, StageGeo>();
  for (const p of spec.parts) if (p.kind === 'stage') {
    const su = p.unit ?? M, U = p.size[0] / su, V = p.size[1] / su, sec = p.section === 'front';   // a stage may have its own unit (a sky tile in km)
    const sw = phenOn(p.id, 'swell')[0];
    const g: StageGeo = { U0: -U / 2, U1: U / 2, V0: -V, V1: 0, D: p.depth / su, unit: su, cu: 0, cv: sec ? 0 : -V / 2, HD: p.dome ? m(p.dome.height) : 0, RD: p.dome ? m(p.dome.radius) : 1,
      SWA: sw ? m(sw.size ?? .065 * p.size[0]) : 0, RSW: p.dome ? .41 * m(p.dome.radius) : U / 6, swCh: sw?.ch, section: sec, flat: p.top === 'flat', strata: p.strata, id: p.id, sea: p.surface };
    const rc = spec.parts.find(q => q.kind === 'recess' && q.on === p.id) as any;
    if (rc) g.rec = { RC: m(rc.radius), RF: m(rc.floor), CD: m(rc.depth) };
    SG.set(p.id, g);
  }
  const swOf = (g: StageGeo, x: X) => (g.swCh ? nrm(g.swCh, x) : 0);
  const zTopS = (g: StageGeo, u: number, v: number, sw: number) => g.flat ? 0 : g.HD * gauss(Math.hypot(u - g.cu, v - g.cv) / g.RD) + g.SWA * sw * gauss(Math.hypot(u - g.cu, v - g.cv) / g.RSW);
  const zTop = (g: StageGeo, u: number, v: number, x: X) => zTopS(g, u, v, swOf(g, x));
  const zRim = (g: StageGeo, x: X) => zTop(g, g.cu + (g.rec?.RC ?? 0), g.cv, x);
  const zFloor = (g: StageGeo, x: X) => zRim(g, x) - (g.rec?.CD ?? 0);
  /** the section's top edge at swell sw (the crater cut through: its wall a straight slope, its floor flat) */
  const profS = (g: StageGeo, u: number, sw: number) => {
    const a = Math.abs(u - g.cu), R = g.rec; if (!R) return zTopS(g, u, g.V1, sw);
    const zr = zTopS(g, g.cu + R.RC, g.cv, sw);
    return a >= R.RC ? zTopS(g, u, g.V1, sw) : a >= R.RF ? lerp(zr - R.CD, zr, (a - R.RF) / (R.RC - R.RF)) : zr - R.CD;
  };
  // ---- a sea (top 'sea', earth.ocean): its surface and its layers' beds tilt with their channels; a swell on a layer is
  // a bulge (its channel > 0) or a returning trough (< 0) at its pos along the sea, size = its depth in metres
  const tiltZ = (T: Tilt, k: number, x: X) => m(lerp(lerp(T.rest[0], T.rest[1], k), lerp(T.to[0], T.to[1], k), clamp(nrm(T.ch, x))));
  const kOf = (g: StageGeo, u: number) => clamp((u - g.U0) / (g.U1 - g.U0));
  const layersIn = (g: StageGeo) => spec.parts.filter(q => q.kind === 'layer' && q.in === g.id) as (Part & { kind: 'layer' })[];
  const bulge = (lid: string, g: StageGeo, u: number, x: X) => { const f = phenOn(lid, 'swell')[0]; if (!f?.ch) return 0; const d = m(f.size ?? 70); return x[f.ch] * d * gauss((kOf(g, u) - (f.pos ? clamp(nrm(f.pos, x)) : .5)) * (g.U1 - g.U0) / (2.5 * d)); };
  const zSea = (g: StageGeo, u: number, x: X) => (g.sea ? tiltZ(g.sea, kOf(g, u), x) : 0) + layersIn(g).reduce((z, ly) => z + .18 * Math.max(0, bulge(ly.id, g, u, x)), 0);
  const zBed = (ly: Part & { kind: 'layer' }, g: StageGeo, u: number, x: X) => { const b = bulge(ly.id, g, u, x); return Math.max(-(ly.tilt ? tiltZ(ly.tilt, kOf(g, u), x) : m(ly.to)) - (b > 0 ? b : .5 * b), -g.D + .8); };
  // flows over a sea: lines along it (a wind over its surface) or up its near face at an end (water welling up); a loop
  // in the near face's plane (a circulation cell) whose rising branch stands at its pos channel
  type FlowGeo = { g: StageGeo; lines: (x: X) => V3[][]; lx: (x: X) => number };
  const FLW = new Map<string, FlowGeo>();
  const flowOf = (q: any, g: StageGeo): FlowGeo => {
    const L = g.U1 - g.U0, Dv = g.V1 - g.V0, r = m(q.reach), lx = (x: X) => g.U0 + L * (q.pos ? clamp(nrm(q.pos, x)) : .2);
    if (q.form === 'loops') return { g, lx, lines: x => {
      const a = lx(x), vp = g.V1 + .4, zt = r, ue = g.U1 - L / 15, rc = r / 6, Q: [number, number][] = [], zb = (u: number) => zSea(g, u, x) + .113 * r;
      const corner = (cx: number, cz: number, a0: number, a1: number) => { for (let i = 1; i < 7; i++) { const t = a0 + (a1 - a0) * i / 7; Q.push([cx + rc * Math.cos(t), cz + rc * Math.sin(t)]); } };
      for (let u = ue - rc; u >= a + rc; u -= 2) Q.push([u, zb(u)]);
      corner(a + rc, zb(a) + rc, -Math.PI / 2, -Math.PI); for (let z = zb(a) + rc; z <= zt - rc; z += 1.5) Q.push([a, z]);
      corner(a + rc, zt - rc, Math.PI, Math.PI / 2); for (let u = a + rc; u <= ue - rc; u += 2) Q.push([u, zt]);
      corner(ue - rc, zt - rc, Math.PI / 2, 0); for (let z = zt - rc; z >= zb(ue) + rc; z -= 1.5) Q.push([ue, z]);
      corner(ue - rc, zb(ue) + rc, 0, -Math.PI / 2);
      return [Q.map(([u, z]) => [u, vp, z] as V3)];
    } };
    if (q.dir === '+w' || q.dir === '-w') return { g, lx, lines: x => [2.8, 4.1, 5.4].map(du => { const u = q.at === 'left' ? g.U0 + du : g.U1 - du; return [[u, g.V1 + .05, -g.D + 1], [u, g.V1 + .05, zSea(g, u, x) - .5]] as V3[]; }) };
    const [k0, k1] = q.at === 'left' ? [.033, .433] : q.at === 'right' ? [.567, .967] : [.033, .967], rows = q.at === 'left' || q.at === 'right' ? [.6] : [.2, .5, .8], n = rows.length > 1 ? 14 : 8;
    return { g, lx, lines: x => rows.map(fv => Array.from({ length: n + 1 }, (_, i) => { const u = g.U0 + L * lerp(q.dir === '+u' ? k0 : k1, q.dir === '+u' ? k1 : k0, i / n); return [u, g.V0 + Dv * fv, zSea(g, u, x) + r] as V3; })) };
  };
  /* ================= space.field (northern lights world.ts, space.ts and sky.ts, generalised) =================
   * L0: bodies in the noon-midnight plane (x toward the star, screen left; z north), a planet's dipole field and its
   * magnetopause, the star's wind bending round it, a travelling cloud. L1 (a shot whose level is the planet): the polar
   * view, its oval and the field lines rising out of it. L2: a flat stage at its own unit (a sky tile in km) with a
   * curtain of glowing air, field lines and falling electrons; L3: atoms on the curtain, magnified. */
  const XS: V3 = K.unit([-1, 1, 0]), YS: V3 = K.unit([-1, -1, 0]), ZN: V3 = [0, 0, 1], VU = K.unit(K.VIEW);
  const PL = (x: number, z: number): V3 => K.add(K.mul(XS, x), K.mul(ZN, z));
  const dep = (q: V3) => K.dot3(q, VU), liveQ = (op: number) => (op >= .995 ? 1 : Math.min(op, .89));
  const behind = (q: V3) => { const d = dep(q), pp = K.len3(K.sub(q, K.mul(VU, d))); return pp < 1 && d < Math.sqrt(1 - pp * pp) - .004; };
  const runsOf = (pts: V3[]) => { const rs: V3[][] = []; let cur: V3[] = []; pts.forEach(q => { if (!behind(q)) cur.push(q); else { if (cur.length > 1) rs.push(cur); cur = []; } }); if (cur.length > 1) rs.push(cur); return rs; };
  const geo = (lat: number, phi: number, r = 1): V3 => { const l = lat * D2R, p = phi * D2R; return K.mul(K.add(K.add(K.mul(XS, Math.cos(l) * Math.cos(p)), K.mul(YS, Math.cos(l) * Math.sin(p))), K.mul(ZN, Math.sin(l))), r); };
  const facing = (q: V3) => dep(K.unit(q)) > .02;
  const planet = spec.parts.find(p => p.kind === 'body' && !p.at && p.form === 'globe') as any;
  const fieldOf = (form: string) => spec.parts.find(p => p.kind === 'field' && p.form === form && p.around === planet?.id && !p.dir) as any;
  const mpF = () => fieldOf('lines'), magF = () => fieldOf('loops');
  /** the magnetopause stand-off (its reach, pressed in by a swell on it) and the Shue shape r0 (2 / (1 + cos th))^.58 */
  const r0Of = (x: X) => { const f = mpF(); if (!f) return 10; const sw = phenOn(f.id, 'swell')[0]; return m(f.reach) * (1 - .14 * (sw?.ch ? clamp(nrm(sw.ch, x)) : 0)); };
  const shue = (r0: number, th: number) => r0 * Math.pow(2 / (1 + Math.cos(th)), .58);
  const mpZ = (xq: number, r0: number) => { if (xq >= r0) return 0; let lo = 0, hi = 2.6; for (let i = 0; i < 30; i++) { const md = (lo + hi) / 2; if (shue(r0, md) * Math.cos(md) > xq) lo = md; else hi = md; } return shue(r0, lo) * Math.sin(lo); };
  const dipole = (L: number, side: 1 | -1, stretch = 0, n = 64): V3[] => { const l0 = Math.acos(Math.sqrt(1 / L)), o: V3[] = []; for (let i = 0; i <= n; i++) { const lam = -l0 + 2 * l0 * i / n, r = L * Math.cos(lam) ** 2; let xx = r * Math.cos(lam) * side, z = r * Math.sin(lam); if (side < 0) { const g = Math.pow(r / L, 3); xx *= 1 + stretch * g * L / 3; z *= 1 - .35 * Math.min(1, stretch / 2) * g; } o.push(PL(xx, z)); } return o; };
  const lobe = (latF: number, zl: number, hemi: 1 | -1, xEnd = -62, n = 56): V3[] => { const lf = latF * D2R, P0 = [Math.cos(lf), Math.sin(lf)], P1 = [Math.cos(lf) * 3.2, Math.sin(lf) * 3.2], P2 = [-5, zl], P3 = [xEnd, zl]; return Array.from({ length: n + 1 }, (_, i) => { const s = i / n, a = (1 - s) ** 3, b = 3 * (1 - s) ** 2 * s, c = 3 * (1 - s) * s * s, d = s ** 3; return PL(a * P0[0] + b * P1[0] + c * P2[0] + d * P3[0], hemi * (a * P0[1] + b * P1[1] + c * P2[1] + d * P3[1])); }); };
  /** the field's lines: closed shells (the outermost dayside one opens when the fields join), open lobe lines */
  const fieldLinesOf = (outer: number, stretch: number, open: number) => {
    const SH = [.31, .47, .69, 1].map(k => k * outer), L: { pts: V3[]; off: number }[] = [];
    SH.forEach((s, i) => { if (!(i === SH.length - 1 && open > .5)) L.push({ pts: dipole(s, 1), off: i * .21 }); L.push({ pts: dipole(s, -1, stretch * (i >= 2 ? 1 : .5)), off: i * .13 + .5 }); });
    [[78, 3.6], [83, 5.6], [88, 7.8]].forEach(([lat, zl], i) => { const pull = 1 - .25 * stretch; L.push({ pts: lobe(lat, zl * pull, 1).reverse(), off: i * .3 }); L.push({ pts: lobe(lat, zl * pull, -1), off: i * .3 + .1 }); });
    if (open > .5) { const k = clamp((open - .5) * 2); L.push({ pts: lobe(74, lerp(1.5, 2.6, k), 1, lerp(9, -62, k)).reverse(), off: .05 }); L.push({ pts: lobe(74, lerp(1.5, 2.6, k), -1, lerp(9, -62, k)), off: .55 }); }
    return L;
  };
  const magState = (x: X) => { const f = magF(), ph = f ? phenOn(f.id, 'fieldLoop')[0] : undefined; return { stretch: ph?.ch ? x[ph.ch] : .35, open: ph?.pos ? clamp(nrm(ph.pos, x)) : 0 }; };
  /** where a travelling body is: from its start body's near limb toward where it goes; it widens as it travels */
  const travel = (p: any, x: X) => { const a = S.get(p.at)!, A0 = a.anchor('centre', rest), Ra = m((P.get(p.at) as any).radius), e = S.get(p.to)!.anchor('centre', rest), st = K.sub(A0, K.mul(XS, Ra + .4)), k = p.pos ? clamp(nrm(p.pos, x)) : 0, L = K.len3(K.sub(st, e)); return { c: K.lerp3(st, e, k), r: m(p.radius) + .3 * (k * L + .4) }; };
  /* ---- space.field, L2: a sky tile; the curtain runs along (DU, DV) over its far side, folding slowly ---- */
  const CDU = .958, CDV = -.287;
  const baseOf = (g: StageGeo, s: number, t: number): V3 => { const w = 24 * Math.sin(2.4 * s + .2 * t) + 9 * Math.sin(5.7 * s - .3 * t + 1); return [g.cu - 6 + 140 * s * CDU - w * CDV, g.cv - 40 + 140 * s * CDV + w * CDU, 0]; };
  function curtainAt(g: StageGeo, s: number, z: number, t: number): V3 { const b = baseOf(g, s, t); return [b[0], b[1], z]; }
  const zBot = (s: number, t: number) => 96 + 5 * Math.sin(3.1 * s + .5 * t);
  const rulerOf = (g: StageGeo): V3 => [g.cu - 6 - 140 * 1.04 * CDU, g.cv - 40 - 140 * 1.04 * CDV, 0];
  const tOf = (_x: X) => 0;
  // ---- lens chambers in a stage's section (a reservoir): centre and half-axes, swelling with their channel
  type LensGeo = { u: number; z: number; RA: number; RB: number; swCh?: string; stage: StageGeo };
  const LG = new Map<string, LensGeo>();
  const lensAB = (L: LensGeo, x: X) => { const s = L.swCh ? nrm(L.swCh, x) : 0; return [L.RA * (1 + .1 * s), L.RB * (1 + .45 * s)]; };
  // ---- housings on a shaft, and what is inside them, laid out front to back along the rotor axis
  type BoxGeo = { a: V3; b: V3; axis: V3; zc: number; uc: number; front: number; cursor: number };
  const BG = new Map<string, BoxGeo>();
  type AxGeo = { p0: V3; p1: V3; r: number | [number, number] };
  const AX = new Map<string, AxGeo>();
  type PipeGeo = { cl: (k: number, x: X) => V3; w: number; section: boolean; pts3?: (x: X) => V3[] };
  const PG = new Map<string, PipeGeo>();

  const solid = (p: Part, pts: (x: X) => V3[], anchor: (a: string, x: X) => V3, level = '') => S.set(p.id, { p, role: roleOf(p), level, pts, anchor });
  const levelOf = (id?: string): string => { if (!id) return ''; const h = P.get(id); if (!h) return ''; if (h.kind === 'chamber' && h.on) return h.id; if (h.kind === 'rotor' && h.form === 'drum') return h.id; return S.get(id)?.level ?? ''; };

  for (const p of spec.parts) {
    switch (p.kind) {
      case 'stage': {
        const g = SG.get(p.id)!;
        // a sea: anchors on its surface (16:9 toward the back edge, so a caption's leader clears the near face; 9:16 the front)
        if (g.sea) { solid(p, x => [[g.U0, g.V0, -g.D * 1.125], [g.U1, g.V1, -g.D * 1.125], [g.U0, g.V1, zSea(g, g.U0, x)], [g.U1, g.V0, zSea(g, g.U1, x)]], (a, x) => { const Dv = g.V1 - g.V0, L = g.U1 - g.U0, q = (u: number, v: number): V3 => [u, v, zSea(g, u, x) + .1];
          return a === 'right' ? q(g.U1 - L / 15, A(g.V0 + .3 * Dv, g.V1 - .2 * Dv)) : a === 'left' ? q(g.U0 + L / 6, A(g.V0 + .55 * Dv, g.V0 + .2 * Dv)) : a === 'front' ? [g.cu, g.V1, -g.D / 2]
            : a === 'start' ? [g.U0 - 2, g.V1 + 2, zSea(g, g.U0, x) + .4] : a === 'end' ? [g.U1 + 2, g.V0 - 2, 2.4] : q(g.cu, (g.V0 + g.V1) / 2); }); break; }
        solid(p, x => [[g.U0, g.V0, -g.D], [g.U1, g.V1, -g.D], [g.U0, g.V1, zTop(g, g.U0, g.V1, x)], [g.U1, g.V0, zTop(g, g.U1, g.V0, x)], [g.cu, g.cv, zTop(g, g.cu, g.cv, x) + 0.01]],
          (a, x) => a === 'top' ? [g.cu + g.RSW * 1.08, g.V1 + .01, profS(g, g.cu + g.RSW * 1.08, 0)] : a === 'front' ? [g.cu, g.V1, -g.D / 2] : a === 'right' ? [g.U1, g.V1, 0] : a === 'left' ? [g.U0, g.V1, 0] : [g.cu, g.cv, zTop(g, g.cu, g.cv, x)]);
        break;
      }
      case 'layer': {
        const g = SG.get(p.in)!;
        if (g.sea) {
          const at = (k: number, f: number, x: X): V3 => { const u = g.U0 + (g.U1 - g.U0) * k; return [u, g.V1, zBed(p, g, u, x) * f]; };
          solid(p, x => [[g.U0, g.V1, zSea(g, g.U0, x)], [g.U1, g.V1, zSea(g, g.U1, x)], at(0, 1, x), at(1, 1, x)], (a, x) => { const f = phenOn(p.id, 'swell')[0];
            return a === 'bottom' ? at(.2, 1, x) : a === 'right' ? at(.95, .5, x) : a === 'mid' ? (q => [q[0], q[1], q[2] + .6] as V3)(at(f?.pos ? clamp(nrm(f.pos, x)) : .5, 1, x)) : at(.2, 1 / 3, x); });
          break;
        }
        solid(p, () => [[g.U0, g.V1, -m(p.from!)], [g.U1, g.V1, -m(p.to)]], a => [a === 'left' ? g.U0 + 2 : a === 'right' ? g.U1 - 2 : g.cu, g.V1, -(m(p.from!) + m(p.to)) / 2]);
        break;
      }
      case 'recess': {
        const g = SG.get(p.on)!, R = g.rec!;
        solid(p, x => [[g.cu - R.RC, g.cv - R.RC, zFloor(g, x)], [g.cu + R.RC, g.cv, zRim(g, x)]],
          (a, x) => a === 'rim' || a === 'right' ? [g.cu + R.RC, g.V1, zRim(g, x)] : a === 'left' ? [g.cu - R.RC, g.V1, zRim(g, x)] : [g.cu, g.cv - .4, zFloor(g, x)]);
        break;
      }
      case 'mouth': {
        const h = P.get(p.at)!, g = stageOf(p.at) ? SG.get(stageOf(p.at)!.id)! : null;
        if (h.kind === 'recess' && g) {
          const r = m(p.radius), jet = phenOn(p.id, 'jet')[0], plume = phenOn(p.id, 'plume')[0], HF = jet ? m(jet.size ?? 200) : 0;
          solid(p, x => { const z = zFloor(g, x), f = jet?.ch ? nrm(jet.ch, x) : 0; const out: V3[] = [[g.cu - r, g.cv - r, z], [g.cu + r, g.cv, z + .01]]; if (jet) out.push([g.cu - 1, -.3, z + HF * Math.max(f, .02)], [g.cu + 1.4, -.3, z + HF * Math.max(f, .02)]); if (plume) { const sc = HF / 2.2 || 1; out.push([g.cu + 4.6 * sc, -.8, z + 3 * sc], [g.cu + 4.6 * sc, -.8, z + 6.8 * sc], [g.cu - .6, -.8, z + 6.8 * sc]); } return out; },   // the plume's moving box (plume())
            (a, x) => { const z = zFloor(g, x), sc = HF / 2.2 || 1; return a === 'top' || a === 'tip' ? [g.cu - .45 * r * 2, -.25, z + HF * .6] : a === 'left' ? [g.cu - r * .6, -.2, z + .02] : a === 'right' && plume ? [g.cu + 1.2 * sc, -.9, z + 3.6 * sc] : [g.cu - .45 * r, -.25, z + .05]; });
        } else solid(p, () => [[0, 0, 0]], () => [0, 0, 0]);
        break;
      }
      case 'chamber': {
        if (p.in) {
          const g = SG.get(stageOf(p.in)!.id)!, sw = phenOn(p.id, 'swell')[0];
          const L: LensGeo = { u: g.cu + m(p.offset ?? 0), z: -m(p.depth!), RA: m(p.size[0]) / 2, RB: m(p.size[2]) / 2, swCh: sw?.ch, stage: g };
          LG.set(p.id, L);
          solid(p, x => { const [ra, rb] = lensAB(L, x).map(r => r * 1.35); return [[L.u - ra, g.V1, L.z - rb], [L.u + ra, g.V1, L.z + rb], [L.u - ra, g.V1, L.z + rb], [L.u + ra, g.V1, L.z - rb]]; },
            (a, x) => { const [ra, rb] = lensAB(L, x); return a === 'left' ? [L.u - ra, g.V1, L.z] : a === 'right' || a === 'rim' ? [L.u + ra, g.V1, L.z] : a === 'top' ? [L.u, g.V1, L.z + rb] : a === 'bottom' ? [L.u, g.V1, L.z - rb] : [L.u, g.V1, L.z]; });
        } else {
          // a housing on top of a shaft (a nacelle): 1/4 of it ahead of the shaft, 3/4 behind, its long side along v
          const ax = AX.get(p.on!)!, top = ax.p1, Lv = m(p.size[1]), Wu = m(p.size[0]), H = m(p.size[2]);
          const a: V3 = [top[0] - Wu / 2, top[1] - .76 * Lv, top[2] - .1], b: V3 = [top[0] + Wu / 2, top[1] + .24 * Lv, top[2] - .1 + H];
          const Bx: BoxGeo = { a, b, axis: [0, 1, 0], zc: (a[2] + b[2]) / 2, uc: top[0], front: b[1], cursor: b[1] - .25 };
          BG.set(p.id, Bx);
          solid(p, () => boxPts(a, b), an => an === 'top' ? [Bx.uc, (a[1] + b[1]) / 2, b[2]] : an === 'front' ? [Bx.uc, b[1], Bx.zc] : an === 'back' ? [Bx.uc, a[1], Bx.zc] : an === 'right' ? [b[0], (a[1] + b[1]) / 2, Bx.zc] : [Bx.uc, (a[1] + b[1]) / 2, Bx.zc]);
        }
        break;
      }
      case 'shaft': {
        const host = p.in ? BG.get(p.in) : undefined;
        if (host) {
          const L = m(p.length ?? 1), r = m(Array.isArray(p.radius) ? p.radius[0] : p.radius), z = host.zc - (P.get(p.from)?.kind === 'gear' ? .35 * (host.b[2] - host.a[2]) / 4.4 : 0);
          const p0: V3 = [host.uc, host.cursor, z], p1: V3 = [host.uc, host.cursor - L, z]; host.cursor -= L;
          AX.set(p.id, { p0, p1, r });
          solid(p, () => [[p0[0] - r, p1[1], p0[2] - r], [p0[0] + r, p0[1], p0[2] + r]], a => a === 'start' || a === 'front' ? p0 : a === 'end' || a === 'back' ? p1 : a === 'top' ? [p0[0], (p0[1] + p1[1]) / 2, z + r] : [p0[0], (p0[1] + p1[1]) / 2, z], p.in);
        } else {
          // a column standing on a stage (a tower)
          const g = SG.get(stageOf(p.from)!.id)!, base: V3 = [g.cu, g.flat ? -(g.V1 - g.V0) / 2 : g.cv, 0], H = m(p.height ?? 10);
          const r0 = m(Array.isArray(p.radius) ? p.radius[0] : p.radius), r1 = m(Array.isArray(p.radius) ? p.radius[1] : p.radius);
          AX.set(p.id, { p0: base, p1: [base[0], base[1], H], r: [r0, r1] });
          solid(p, () => [[base[0] - r0, base[1] - r0, 0], [base[0] + r0, base[1] + r0, H]], a => a === 'top' ? [base[0], base[1], H] : a === 'foot' || a === 'bottom' ? [base[0] + r0, base[1], 1] : a === 'mid' || a === 'centre' ? [base[0] + (r0 + r1) / 2, base[1], H * .24] : [base[0], base[1], H / 2]);
        }
        break;
      }
      case 'gear': {
        const host = BG.get(p.in)!, L = m(p.length), r = m(p.radius), z = host.zc - .1;
        const p0: V3 = [host.uc, host.cursor, z], p1: V3 = [host.uc, host.cursor - L, z]; host.cursor -= L;
        AX.set(p.id, { p0, p1, r });
        solid(p, () => [[p0[0] - r, p1[1], z - r], [p0[0] + r, p0[1], z + r]], a => a === 'top' ? [p0[0], (p0[1] + p1[1]) / 2, z + r] : a === 'bottom' ? [p0[0], (p0[1] + p1[1]) / 2, z - r] : a === 'front' || a === 'start' ? [p0[0], p0[1], z] : a === 'back' || a === 'end' ? [p0[0], p1[1], z] : [p0[0] + r, (p0[1] + p1[1]) / 2, z], p.in);
        break;
      }
      case 'rotor': {
        if (p.form === 'blades') {
          const host = BG.get(p.on!)!, R = m(p.radius), hub = m(p.hub);
          const C: V3 = [host.uc, host.front + hub, host.zc];
          AX.set(p.id, { p0: C, p1: [C[0], C[1] - .1, C[2]], r: hub });
          // with the air through it: the stream's reach upwind (1.4 R) and downwind (1.6 R) is part of what a shot frames
          const nv: V3 = p.faces === '+v' ? [0, 1, 0] : p.faces === '-v' ? [0, -1, 0] : p.faces === '+u' ? [1, 0, 0] : [-1, 0, 0], air = phenOn(p.id, 'stream').length > 0;
          solid(p, () => [[C[0] - R, C[1], C[2] - R], [C[0] + R, C[1], C[2] + R], [C[0] - R, C[1], C[2] + R], [C[0] + R, C[1], C[2] - R], ...(air ? [K.add(C, K.mul(nv, 1.4 * R)), K.add(C, K.mul(nv, -1.6 * R))] : [])], a => a === 'tip' || a === 'right' ? [C[0] + R, C[1], C[2]] : a === 'top' ? [C[0], C[1], C[2] + R] : a === 'bottom' ? [C[0], C[1], C[2] - R] : a === 'left' ? [C[0] - R, C[1], C[2]] : a === 'rim' ? [C[0] + R * .7, C[1], C[2] + R * .7] : C);
        } else {
          const host = BG.get(p.in!)!, R = m(p.radius), L = m(p.hub), z = host.zc - .15;
          const p0: V3 = [host.uc, host.cursor, z], p1: V3 = [host.uc, host.cursor - L, z]; host.cursor -= L + .1;
          AX.set(p.id, { p0, p1, r: R });
          solid(p, () => [[p0[0] - R, p1[1], z - R], [p0[0] + R, p0[1], z + R]], a => a === 'front' || a === 'centre' ? p0 : a === 'rim' || a === 'right' ? [p0[0] + R * .6, p0[1], z + R * .6] : a === 'top' ? [p0[0], (p0[1] + p1[1]) / 2, z + R] : [p0[0], p1[1], z], p.in);
        }
        break;
      }
      case 'prop': {
        const host = p.in ? BG.get(p.in) : undefined, sz = p.size.map(m) as V3, fl = p.on ? FLW.get(p.on) : undefined, sg = p.on ? SG.get(p.on) : undefined;
        if (p.form === 'cloud' && fl) {
          // a cloud tower over a loop's rising branch: puffs from its base (size[2] up) to about twice that
          const g = fl.g, v = g.V0 + .75 * (g.V1 - g.V0), sc = sz[2] / 7.2;
          solid(p, x => { const u = fl.lx(x); return [[u - 4 * sc, v, sz[2]], [u + 4 * sc, v, sz[2]], [u - 4 * sc, v, 15.5 * sc], [u + 4 * sc, v, 15.5 * sc]]; },
            (a, x) => { const u = fl.lx(x); return a === 'top' ? [u + .3 * sc, v, 15.2 * sc] : a === 'bottom' ? [u - 3 * sc, v + 1.2 * sc, 5 * sc] : a === 'right' ? [u + 3 * sc, v, 11 * sc] : [u - 2.6 * sc, v, 12.6 * sc]; });
          break;
        }
        if (p.form === 'cloud' && sg) { const kk = (sg.U1 - sg.U0) / 300, q: V3 = [sg.cu + 46 * kk, sg.cv + 18 * kk, 9 * sz[2] / 7.2]; solid(p, () => [q, K.add(q, [30 * kk, 14 * kk, 0])], () => q); break; }   // a cloud bank over a sky tile
        if (p.form === 'ridge' && sg) {
          // a low ridge across the stage at one end (a coast)
          const e = p.at === 'left' ? sg.U0 : sg.U1, sgn = p.at === 'left' ? -1 : 1;
          solid(p, () => boxPts([e - sgn * sz[0], sg.V0, 0], [e, sg.V1, sz[2]]), a => [e - sgn * sz[0] * (a === 'top' ? .35 : .8), sg.V1, a === 'top' ? sz[2] : sz[2] * .5]);
          break;
        }
        if (host) {
          const a: V3 = [host.uc + .1, host.a[1] + .3, host.a[2] + .25], b: V3 = [a[0] + sz[0], a[1] + sz[1], a[2] + sz[2]];
          solid(p, () => boxPts(a, b), an => an === 'top' ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, b[2]] : an === 'right' ? [b[0], (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] : [(a[0] + b[0]) / 2, b[1], (a[2] + b[2]) / 2], p.in);
        } else { const c = S.get(p.on!)!.anchor('top', rest); solid(p, () => boxPts([c[0] - sz[0] / 2, c[1] - sz[1] / 2, c[2]], [c[0] + sz[0] / 2, c[1] + sz[1] / 2, c[2] + sz[2]]), () => [c[0], c[1], c[2] + sz[2]]); }
        break;
      }
      case 'instrument': {
        const g = SG.get(stageOf(p.on)?.id ?? '') || null, h = m(p.height ?? 0);   // a meter has no height (drawnIssues)
        if ((p.form === 'radar' || p.form === 'buoy') && g) {
          // a radar altimeter high over the surface, or a moored buoy on the near edge, offset along u
          const u = g.cu + m(p.offset ?? 0), v = p.form === 'radar' ? g.V0 + .3 * (g.V1 - g.V0) : g.V1;
          if (p.form === 'radar') solid(p, () => [[u - 3, v - .6, h - .5], [u + 3, v + .6, h + .2]], a => a === 'top' ? [u, v, h + .5] : a === 'bottom' ? [u, v, h - .5] : [u - .6, v, h]);
          else solid(p, x => [[u - .6, v - .9, zSea(g, u, x) - .3], [u + .6, v, zSea(g, u, x) + h], [u, v, -g.D]], (a, x) => a === 'bottom' ? [u, v, -g.D / 2] : [u, v - .3, zSea(g, u, x) + .3]);
          break;
        }
        if (p.form === 'dial' && g) {
          const R = g.rec ? g.rec.RC * 1.14 : 4, TM: V3 = [g.cu + R * Math.cos(5 * Math.PI / 6), g.cv - R * Math.sin(5 * Math.PI / 6), 0];
          solid(p, x => { const z = zTop(g, TM[0], TM[1], x); return [[TM[0] - .2, TM[1] - .2, z], [TM[0] + .2, TM[1] + .2, z + h + 1.6]]; },
            (a, x) => { const z = zTop(g, TM[0], TM[1], x); return a === 'top' ? [TM[0], TM[1], z + h] : [TM[0] + .2, TM[1], z + .2]; });
        } else { const host = S.get(p.on)!; solid(p, x => [host.anchor(p.at!, x)], x => host.anchor(p.at!, rest)); }
        break;
      }
      case 'pipe': {
        const sec = !!(stageOf(p.from) || stageOf(p.to)) && !p.in && ![p.from, p.to].some(e => BG.has(e) || AX.has(e) && P.get(e)?.kind !== 'shaft');
        const w = m(p.width ?? 0);   // a cable has no width (drawnIssues)
        if (sec && (LG.has(p.from) || LG.has(p.to))) {
          // a pipe in a stage's section: from an edge or a lens to a lens or a mouth
          const L = (LG.get(p.to) || LG.get(p.from))!, g = L.stage;
          const top = () => L.z + L.RB * .6;
          const endPt = (e: string, up: boolean, x: X): [number, number] => {
            if (LG.has(e)) { const [ra, rb] = lensAB(LG.get(e)!, x), Le = LG.get(e)!; return up ? [Le.u, Le.z + rb * .6 - .3] : [Le.u - ra * .22, Le.z - rb * .55]; }
            if (P.get(e)?.kind === 'mouth') return [g.cu, zFloor(g, x) + .02];
            if (e === 'below') return [L.u - L.RA * 1.02, -g.D - 2.5];
            if (e === 'left') return [g.U0, L.z]; if (e === 'right') return [g.U1, L.z];
            return [L.u, top()];
          };
          const cl = (k: number, x: X): V3 => {
            const a = endPt(p.from, true, x), b = endPt(p.to, false, x);
            const kk = p.path === 'curve' ? Math.sqrt(k) : k;
            const u = lerp(a[0], b[0], kk) + (p.path === 'wiggle' ? .73 * w * Math.sin(Math.PI * k) : 0);
            return [u, g.V1, lerp(a[1], b[1], k)];
          };
          PG.set(p.id, { cl, w, section: true });
          solid(p, x => [cl(0, x), cl(.5, x), cl(1, x)].map(q => [q[0] + w, q[1], q[2]] as V3).concat([cl(0, x), cl(1, x)].map(q => [q[0] - w, q[1], q[2]] as V3)),
            (a, x) => a === 'start' || a === 'bottom' ? cl(.02, x) : a === 'end' || a === 'top' ? cl(.97, x) : a === 'left' ? (q => [q[0] - w / 2, q[1], q[2]] as V3)(cl(.55, x)) : cl(.5, x));
        } else {
          // a cable: between terminals inside a housing, or down a tower and under the ground to an edge
          const term = (e: string): V3 => { const s = S.get(e); return s ? s.anchor('top', rest) : [0, 0, 0]; };
          const route = (): V3[] => {
            const a = term(p.from);
            if ((EDGE as string[]).includes(p.to)) {
              const host = [...BG.entries()].find(([hid]) => S.get(p.from)?.level === hid || hid === p.from);
              const tower = host ? spec.parts.find(q => q.kind === 'chamber' && q.id === host[0]) as any : null;
              const ax = tower ? AX.get(tower.on) : null, g = SG.values().next().value as StageGeo;
              if (ax) { const x0 = ax.p0[0] + .4, y0 = ax.p0[1] + .5; return [a, [x0, y0, a[2]], [x0, y0, ax.p1[2] - .5], [x0, y0, 1.2], [x0 + .8, y0 - .3, -1.6], [g.U1, y0 - .3, -1.6]]; }
              return [a, [g.U1, a[1], a[2]]];
            }
            const b = term(p.to); return [a, [a[0], a[1], a[2] + .3], [b[0], b[1], a[2] + .3], b];
          };
          const pts3 = () => route();
          PG.set(p.id, { cl: k => K.along(pts3(), k), w, section: false, pts3 });
          const lv = p.in || levelOf(p.from);
          solid(p, () => pts3(), a => a === 'start' ? K.along(pts3(), .05) : a === 'end' ? K.along(pts3(), .95) : a === 'foot' || a === 'bottom' ? K.along(pts3(), .62) : K.along(pts3(), .5), lv);
        }
        break;
      }
      case 'body': {
        const R = m(p.radius ?? 0);   // an atom has no radius (drawnIssues)
        if (p.pos) { solid(p, x => { const q = travel(p, x); return [K.add(q.c, PL(q.r, q.r)), K.add(q.c, PL(-q.r, -q.r))]; }, (a, x) => { const q = travel(p, x); return a === 'bottom' ? K.add(q.c, PL(0, -.55 * q.r)) : a === 'top' ? K.add(q.c, PL(0, .55 * q.r)) : q.c; }); break; }
        if (p.at && SG.get(p.at)) {
          // an atom in the air over a stage: on the curtain at its height (offset, metres), in the stage's unit
          const g = SG.get(p.at)!, z = (p.offset ?? 0) / g.unit; solid(p, x => [curtainAt(g, .9, z, 0)], () => curtainAt(g, .9, z, 0)); break;
        }
        const c: V3 = p.at ? K.add(S.get(p.at)!.anchor('centre', rest), K.mul(XS, m(p.offset ?? 0))) : [0, 0, 0];
        if (!p.at) { const sh = (x: X) => { const f = phenOn(p.id, 'rings')[0]; return f?.ch ? x[f.ch] : 0; };   // a planet: its pole, and its oval's noon point and west edge
          solid(p, () => [[c[0] - R, c[1] - R, c[2] - R], [c[0] + R, c[1] + R, c[2] + R]], (a, x) => a === 'top' ? [0, 0, 1.06 * R] : a === 'right' ? geo(ovalLat(0, 0), 0, 1.012) : a === 'left' ? geo(ovalLat(270, sh(x)) - 2.6, 270, 1.012) : c); break; }
        // anchors: its limbs; rim the upper limb facing the planet (a star's), pole the north pole
        solid(p, () => [[c[0] - R, c[1] - R, c[2] - R], [c[0] + R, c[1] + R, c[2] + R]], a => a === 'top' ? [c[0], c[1], c[2] + 1.06 * R] : a === 'right' ? [c[0] + R, c[1], c[2]] : a === 'rim' ? K.add(c, K.add(K.mul(XS, -.64 * R), K.mul(ZN, .77 * R))) : a === 'left' ? K.add(c, K.mul(XS, -1.04 * R)) : c);
        break;
      }
      case 'marker': { const h = S.get(p.at)!, d = m(p.distance); solid(p, x => { const q = h.anchor(p.side, x); return [[q[0], q[1], q[2] + d]]; }, (a, x) => { const q = h.anchor(p.side, x); return [q[0], q[1], q[2] + d]; }); break; }
      // the body family's kinds, in a family preview only (drawnIssues refuses them otherwise): stand-ins a shot can frame
      // and a label or a caption can point at, at the join of their two parts or in their host, drawn by no code yet
      case 'valve': case 'membrane': { const [a, b] = p.between.map(e => S.get(e)!), q = (x: X) => K.lerp3(a.anchor('centre', x), b.anchor('centre', x), .5); solid(p, x => [q(x)], (_a, x) => q(x), a.level); break; }
      case 'cell': { const h = S.get(p.in)!; solid(p, x => [h.anchor('centre', x)], (_a, x) => h.anchor('centre', x), h.level); break; }
      case 'field': {
        const sg = SG.get(p.around);
        if (P.get(p.around)?.kind === 'body') {
          // a planet's field (loops), its magnetopause (lines), or a star's wind (lines with a direction)
          const r = m(p.reach!);
          if (p.form === 'loops') solid(p, x => { const st = magState(x); return [...dipole(r, 1), ...dipole(r, -1, st.stretch)]; }, (a, x) => a === 'left' ? PL(-.58 * r, .53 * r) : a === 'right' ? PL(.36 * r, -.44 * r) : a === 'end' ? A(PL(-3.3 * r, .86 * r), PL(-2.2 * r, -.78 * r)) : a === 'mid' ? PL(-1.25 * r, 0) : a === 'top' ? [0, 0, 1.06] : PL(0, r * .5));
          else if (!p.dir) solid(p, x => { const r0 = r0Of(x); return [PL(r0, 0), PL(-r0, 2 * r0), PL(-r0, -2 * r0)]; }, (a, x) => { const r0 = r0Of(x), th = (a === 'right' ? 35 : 20) * D2R, rr = shue(r0, th); return a === 'start' ? PL(r0, 0) : PL(rr * Math.cos(th), rr * Math.sin(th)); });
          else solid(p, () => [PL(m((P.get(p.around) as any).radius) * 4.8, 0), PL(0, 0)], () => PL(11, 8));
          break;
        }
        if (sg && !sg.sea) {
          // a curtain of glowing air over a stage, up to its reach (in the stage's unit); field lines over it ('-w')
          const top = p.reach! / sg.unit;
          if (p.dir) solid(p, () => [curtainAt(sg, -.86, top, 0), curtainAt(sg, .86, top, 0)], () => curtainAt(sg, 0, top, 0));
          else solid(p, x => [curtainAt(sg, -1, 96, 0), curtainAt(sg, 1, 96, 0), curtainAt(sg, -1, top, 0), curtainAt(sg, 1, top, 0)],
            (a, x) => a === 'left' ? curtainAt(sg, .9, 260, 0) : a === 'top' ? curtainAt(sg, 0, 440, 0) : a === 'bottom' ? curtainAt(sg, -.55, zBot(-.55, 0), 0) : a === 'right' ? curtainAt(sg, .62, zBot(.62, 0), 0) : a === 'start' ? K.add(rulerOf(sg), [0, 0, 0]) : curtainAt(sg, 0, 300, 0));
          break;
        }
        if (sg?.sea) {
          const F = flowOf(p, sg); FLW.set(p.id, F);
          solid(p, x => F.lines(x).flat(), (a, x) => { const L = F.lines(x), mid = L[L.length >> 1];
            if (p.form === 'loops') { const r = m(p.reach!), ue = sg.U1 - (sg.U1 - sg.U0) / 15, vp = sg.V1 + .4; return a === 'top' ? [ue - 4, vp, r] : a === 'right' ? [ue, vp, .56 * r] : a === 'left' ? [F.lx(x), vp, .63 * r] : [(F.lx(x) + ue) / 2, vp, r]; }
            return K.along(mid, a === 'start' ? .15 : a === 'end' ? .75 : .4); });
          break;
        }
        const h = S.get(p.around)!, r = m(p.reach!); solid(p, x => h.pts(x).concat(h.pts(x).map(q => [q[0], q[1], q[2] + r] as V3)), (a, x) => h.anchor(a, x)); break; }
    }
  }
  const EDGE_SET = EDGE;
  void EDGE_SET;

  /* ================= channels: keyed tweens, set per cut in setup() ================= */
  let KEYS: Record<string, Key[]> = Object.fromEntries(Object.entries(CH).map(([k, c]) => [k, [{ t: 0, v: c.init }]]));
  let SPIN: Record<string, (t: number) => number> = {};
  let ACT: { part: string; a: number; b: number }[] = [];
  const xAt = (t: number): X => { const o: X = {}; for (const k in KEYS) o[k] = keyed(KEYS[k], t); return o; };
  const spinParts = spec.parts.filter(p => (p.kind === 'rotor' || p.kind === 'shaft' || p.kind === 'gear') && (p as any).spin) as any[];

  /* ================= drawing ================= */
  type WS = { level: string; lit: Set<string>; open: Record<string, number>; rest: number; flow: number; magOn?: boolean; mag?: { part: string; p: number; leave: number } | null;
    live: Record<string, number>; ref?: { op: number; east: boolean } };
  const MAG = () => col('power', 'face', 'lit');
  const onMag = () => pick([col('power', 'face'), page().bg, page().ink, col('power', 'stroke')], [MAG()]);
  const st = (on: boolean) => (on ? 'lit' : 'normal');

  function comets(Sp: number[][], phase: number, colr: string, op: number, n = 3, len = .12, w = 2.2 * SW) {
    let s = '';
    for (let k = 0; k < n; k++) {
      const b = ((phase + k / n) % 1 + 1) % 1, a = Math.max(0, b - len), f = Math.min(1, b / .1, (1 - b) / .1);
      const Pp = K.subPath(Sp, a, b);
      if (Pp.length > 1 && f > 0) s += pathEl(Pp, colr, w, { op: op * f });
    }
    return s;
  }
  /* ---- a domed stage, opened along its near face (lava world.ts, generalised) ---- */
  function drawDome(g: StageGeo, c: Cam, t: number, x: X, ws: WS) {
    const Sx = (q: V3) => scr(c, q), N = 40;
    const zr = g.rec ? zRim(g, x) : 0, zf = g.rec ? zFloor(g, x) : 0, R = g.rec;
    const us = Array.from({ length: N + 1 }, (_, i) => g.U0 + (g.U1 - g.U0) * i / N);
    const prof = (u: number) => (R && Math.abs(u - g.cu) < R.RC ? zr : zTop(g, u, g.V1, x));
    let s = '';
    const top: V3[] = [];
    us.forEach(u => top.push([u, g.V1, prof(u)]));
    for (let i = 1; i <= 12; i++) { const vv = g.V1 + (g.V0 - g.V1) * i / 12; top.push([g.U1, vv, zTop(g, g.U1, vv, x)]); }
    us.slice().reverse().forEach(u => top.push([u, g.V0, zTop(g, u, g.V0, x)]));
    for (let i = 11; i >= 1; i--) { const vv = g.V1 + (g.V0 - g.V1) * i / 12; top.push([g.U0, vv, zTop(g, g.U0, vv, x)]); }
    s += K.em([K.poly(top.map(K.proj), 'face', 'stroke', 1.1)], c, 'ground');
    [g.HD / 3, g.HD * 2 / 3].forEach(h => {
      const pts: number[][] = [];
      for (let i = 0; i <= 48; i++) {
        const a = Math.PI * i / 48, dir = [Math.cos(a), -Math.sin(a)];
        let lo = (R?.RC ?? 0) + .1, hi = 40; for (let j = 0; j < 30; j++) { const mm = (lo + hi) / 2; if (zTop(g, g.cu + dir[0] * mm, g.cv + dir[1] * mm, x) > h) lo = mm; else hi = mm; }
        const u = g.cu + dir[0] * lo, vv = g.cv + dir[1] * lo; if (u < g.U0 || u > g.U1 || vv < g.V0) continue; pts.push(Sx([u, vv, h]));
      }
      s += pathEl(pts, col('ground', 'stroke'), 1.0 * SW, { dash: '4 7', op: .35 });
    });
    if (R) {
      const rim = (a: number): V3 => [g.cu + R.RC * Math.cos(a), g.cv - R.RC * Math.sin(a), zr], flo = (a: number): V3 => [g.cu + R.RF * Math.cos(a), g.cv - R.RF * Math.sin(a), zf];
      const AS = Array.from({ length: 37 }, (_, i) => Math.PI * i / 36);
      s += K.em([K.poly(AS.map(a => K.proj(rim(a))), 'mid', 'stroke', 1.1)], c, 'ground');
      s += K.em([K.poly(AS.map(a => K.proj(flo(a))), 'mid', 'stroke', .9)], c, 'ground');
      const vis = AS.filter(a => -Math.cos(a) * R.CD + Math.sin(a) * R.CD + (R.RC - R.RF) > 0);
      if (vis.length > 1) s += K.em([K.poly(vis.map(a => K.proj(rim(a))).concat(vis.slice().reverse().map(a => K.proj(flo(a)))), 'shade', 'stroke', 1.1)], c, 'ground');
      for (const mo of spec.parts) if (mo.kind === 'mouth' && mo.at === spec.parts.find(q => q.kind === 'recess' && q.on === g.id)?.id) {
        const r = m(mo.radius), ventPts = Array.from({ length: 25 }, (_, i) => { const a = Math.PI * i / 24; return K.proj([g.cu + r * Math.cos(a), g.cv - r * Math.sin(a), zf + .01]); });
        s += K.em([K.poly(ventPts, 'face', 'stroke', 1.1)], c, 'power', 'lit');
      }
    }
    // instruments standing on the dome (a post and its head; the dial is an overlay)
    for (const ins of spec.parts) if (ins.kind === 'instrument' && ins.form === 'dial' && stageOf(ins.on)?.id === g.id) {
      const q = S.get(ins.id)!.anchor('foot', x), h = m(ins.height!), tz = q[2] - .2, TM = [q[0] - .2, q[1]];
      s += K.em([...K.box(TM[0] - .09, TM[1] - .09, tz, .18, .18, h * .75, { top: 'face' }), ...K.box(TM[0] - .16, TM[1] - .16, tz + h * .75, .32, .32, h * .25, { top: 'face' })], c, 'structure', st(ws.lit.has(ins.id)));
    }
    if (g.section) {
      const face: [number, number][] = [[g.U0, -g.D], [g.U1, -g.D]];
      for (let i = N; i >= 0; i--) { const u = us[i]; if (!R || u >= g.cu + R.RC) face.push([u, zTop(g, u, g.V1, x)]); }
      if (R) face.push([g.cu + R.RC, zr], [g.cu + R.RF, zf], [g.cu - R.RF, zf], [g.cu - R.RC, zr]);
      for (let i = N; i >= 0; i--) { const u = g.U0 + (g.U1 - g.U0) * (N - i) / N; if (!R || u <= g.cu - R.RC) face.push([u, zTop(g, u, g.V1, x)]); }
      const endF: V3[] = [[g.U1, g.V1, -g.D], [g.U1, g.V0, -g.D]];
      for (let i = 12; i >= 0; i--) { const vv = g.V1 + (g.V0 - g.V1) * i / 12; endF.push([g.U1, vv, zTop(g, g.U1, vv, x)]); }
      s += K.em([K.poly(face.map(([u, w]) => K.proj([u, g.V1, w])), 'mid', 'stroke', 1.1), K.poly(endF.map(K.proj), 'shade', 'stroke', 1.1)], c, 'ground');
      const stc = col('ground', 'stroke'), depths = Array.from({ length: g.strata }, (_, i) => g.D * (.053 + .3 * Math.pow(i / Math.max(1, g.strata - 1), 1.4) * (g.strata > 1 ? 1 : 0)));
      depths.forEach(d => {
        let run: number[][] = [], prevU = -1e9;
        const flush = () => { if (run.length > 1) s += pathEl(run, stc, 1.0 * SW, { dash: '4 7', op: .32 }); run = []; };
        us.forEach(u => { const z = zTop(g, u, g.V1, x) - d; if (R && Math.abs(u - g.cu) <= R.RC + .2 && z >= zf - .25) { flush(); prevU = -1e9; return; } if (u - prevU > (g.U1 - g.U0) / N + .01) flush(); run.push(Sx([u, g.V1 + .01, z])); prevU = u; });
        flush();
        const e: number[][] = []; for (let i = 0; i <= 12; i++) { const vv = g.V1 + (g.V0 - g.V1) * i / 12; e.push(Sx([g.U1 + .01, vv, zTop(g, g.U1, vv, x) - d])); }
        s += pathEl(e, stc, 1.0 * SW, { dash: '4 7', op: .32 });
      });
      for (const ly of spec.parts) if (ly.kind === 'layer' && ly.in === g.id) [m(ly.from!), m(ly.to)].forEach(d => { s += pathEl([Sx([g.U0, g.V1 + .01, -d]), Sx([g.U1, g.V1 + .01, -d]), Sx([g.U1 + .01, g.V0, -d])], stc, 1.0 * SW, { dash: '4 7', op: .25 }); });
      // the ground at rest: a dashed line along the section's top edge, the lifted sliver above it tinted
      if (ws.rest > .003 && g.swCh) {
        const PGt = page(), sNow = swOf(g, x), uu: number[] = [];
        for (let u = g.cu - g.RSW * 1.7; u <= g.cu + g.RSW * 1.7 + .001; u += .25) uu.push(u);
        if (R) uu.push(g.cu - R.RC, g.cu - R.RF, g.cu + R.RF, g.cu + R.RC); uu.sort((a, b) => a - b);
        const cur = uu.map(u => Sx([u, g.V1 + .01, profS(g, u, sNow)])), rst = uu.map(u => Sx([u, g.V1 + .01, profS(g, u, 0)]));
        const restC = pick([PGt.ink, PGt.muted], [col('ground', 'mid'), col('ground', 'face'), col('ground', 'shade'), PGt.bg]);
        s += pathEl(cur.concat(rst.slice().reverse()), 'none', 1, { close: true, fill: PGt.muted, fop: .26, op: ws.rest });
        s += pathEl(rst, restC, 1.8 * SW, { dash: '8 6', op: ws.rest * .95 });
        K.mark('rest-level', restC, ws.rest * .95, worstOf(restC, [col('ground', 'mid'), col('ground', 'face'), col('ground', 'shade')]));
      }
      s += drawSection(g, c, t, x, ws);
    }
    return s;
  }
  /** the plumbing on a stage's near face (SCHEMATIC): lens chambers, their glow, pipes, flow comets */
  function drawSection(g: StageGeo, c: Cam, t: number, x: X, ws: WS) {
    const pop = ws.open[g.id] ?? 1; if (pop <= .003) return '';
    let s = '';
    const Sx = (q: V3) => scr(c, q), P2 = (u: number, w: number) => K.proj([u, g.V1 + .02, w]);
    const mag = MAG(), flowC = onMag();
    const band = (pts: V3[], hw: number) => { const Lp: number[][] = [], Rp: number[][] = []; pts.forEach(q => { Lp.push(P2(q[0] - hw, q[2])); Rp.push(P2(q[0] + hw, q[2])); }); return Lp.concat(Rp.reverse()); };
    for (const [id, L] of LG) if (L.stage === g) {
      const [ra, rb] = lensAB(L, x), ell = (k: number) => Array.from({ length: 64 }, (_, i) => { const a = 2 * Math.PI * i / 64; return P2(L.u + ra * k * Math.cos(a), L.z + rb * k * Math.sin(a)); });
      s += K.em([K.poly(ell(1.35), 'face', null as any)], c, 'power', 'lit', { op: pop * .22 });
      s += K.em([K.poly(ell(1.15), 'face', null as any)], c, 'power', 'lit', { op: pop * .3 });
      void id;
    }
    // pipes first (the feeder passes behind the lens' rim), lenses over them, then the upper pipes
    const pipes = spec.parts.filter(p => p.kind === 'pipe' && PG.get(p.id)?.section && (LG.get((p as any).to)?.stage === g || LG.get((p as any).from)?.stage === g)) as any[];
    const drawPipe = (p: any) => {
      const G = PG.get(p.id)!, n = 24, pts = Array.from({ length: n + 1 }, (_, i) => G.cl(i / n, x));
      const inSlab = pts.filter(q => q[2] >= -g.D), below = pts.filter(q => q[2] <= -g.D + .3), lit = ws.lit.has(p.id);
      s += K.em([K.poly(band(inSlab, G.w / 2), 'face', lit ? 'accent' : 'stroke', lit ? 2.4 : 1.2)], c, 'power', 'lit', { op: pop });
      if (below.length > 1) [-G.w / 2, G.w / 2].forEach(oo => { s += pathEl(below.map(q => Sx([q[0] + oo, g.V1, q[2]])), col('power', 'stroke'), 1.3 * SW, { dash: K.DASH, op: pop * .8 }); });
    };
    pipes.filter(p => !LG.has(p.from)).forEach(drawPipe);
    for (const [id, L] of LG) if (L.stage === g) {
      const [ra, rb] = lensAB(L, x), lit = ws.lit.has(id), ell = Array.from({ length: 64 }, (_, i) => { const a = 2 * Math.PI * i / 64; return P2(L.u + ra * Math.cos(a), L.z + rb * Math.sin(a)); });
      s += K.em([K.poly(ell, 'face', lit ? 'accent' : 'stroke', lit ? 2.6 : 1.4)], c, 'power', 'lit', { op: pop });
    }
    pipes.filter(p => LG.has(p.from)).forEach(drawPipe);
    // flow: dark dashes riding up the pipes (faster while their stream channel is up)
    if (pop > .5) for (const p of pipes) {
      const f = phenOn(p.id, 'stream')[0]; if (!f) continue;
      const G = PG.get(p.id)!, fl = f.ch ? nrm(f.ch, x) : REST, pts = Array.from({ length: 25 }, (_, i) => G.cl(i / 24, x)).filter(q => q[2] >= -g.D).map(q => Sx([q[0], g.V1 + .03, q[2]]));
      const phase = (SPIN['flow:' + p.id] || (() => t * .05))(t);
      const liveOn = ws.lit.has(p.id) || fl > .9;
      s += comets(pts, phase, flowC, Math.min(1, pop * (.45 + .55 * Math.max(fl, liveOn ? 1 : 0))), 3, .11, (LG.has(p.from) ? 1.6 : 2.0) * SW);
      if (liveOn && pop > .9) K.mark(`${p.id}-flow`, flowC, 1, mag);
    }
    return s;
  }
  /* ---- a sea opened along its near face (El Nino world.ts, generalised): the warm layer over the cold deep, the bed
   *      between them (a thermocline) bold, then what lives on and over the sea, back to front ---- */
  function drawSea(g: StageGeo, c: Cam, t: number, x: X, ws: WS) {
    const Sx = (q: V3) => scr(c, q), N = 48, us = Array.from({ length: N + 1 }, (_, i) => g.U0 + (g.U1 - g.U0) * i / N), { V0, V1, U0, U1, D } = g, PR = K.proj;
    const dark = K.isDark(), WARM = dark ? 'shade' : 'face', COLD = dark ? 'face' : 'shade', ly = layersIn(g)[0], PGt = page(), stc = col('water', 'stroke');
    const zS = (u: number) => zSea(g, u, x), zT = (u: number) => (ly ? zBed(ly, g, u, x) : -D / 2), on = (q: Part) => ws.live[q.id] ?? REST;
    let s = K.em(K.box(U0, V0, -D * 1.125, U1 - U0, V1 - V0, D / 8, { top: 'mid' }), c, 'ground');
    const pool = !!ly && ws.lit.has(ly.id), ls = pool ? 'accent' : 'stroke', lw = pool ? 2.2 : 1.1, ends = (z0: (u: number) => number, z1: (u: number) => number) => ([[U1, V0, z0(U1)], [U1, V1, z0(U1)], [U1, V1, z1(U1)], [U1, V0, z1(U1)]] as V3[]).map(PR);
    s += K.em([K.poly(us.map(u => PR([u, V1, zT(u)])).concat([PR([U1, V1, -D]), PR([U0, V1, -D])]), COLD, 'stroke', 1.1), K.poly(ends(zT, () => -D), COLD, 'stroke', 1.1),
      K.poly(us.map(u => PR([u, V0, zS(u)])).concat(us.slice().reverse().map(u => PR([u, V1, zS(u)]))), 'mid', 'stroke', 1.1),
      K.poly(us.map(u => PR([u, V1, zS(u)])).concat(us.slice().reverse().map(u => PR([u, V1, zT(u)]))), WARM, ls, lw), K.poly(ends(zS, zT), WARM, ls, lw)], c, 'water');
    // the cold deep keeps its difference by form too: faint strata under the bed
    for (let i = 0; i < g.strata; i++) { const fr = .36 + .68 * i / Math.max(1, g.strata), zz = (u: number) => zT(u) + (-D - zT(u)) * fr; s += pathEl(us.map(u => Sx([u, V1 + .01, zz(u)])), stc, SW, { dash: '4 7', op: .3 }) + pathEl([Sx([U1 + .01, V1, zz(U1)]), Sx([U1 + .01, V0, zz(U1)])], stc, SW, { dash: '4 7', op: .3 }); }
    if (ws.ref && ws.ref.op > 0) { const zr = zS(ws.ref.east ? U1 : U0); s += pathEl([Sx([U0, V1 + .02, zr]), Sx([U1, V1 + .02, zr])], PGt.muted, 1.3, { dash: '6 5', op: ws.ref.op }); }
    if (ly) { const th = spec.parts.some(q => q.kind === 'marker' && q.at === ly.id && ws.lit.has(q.id)); s += pathEl(us.map(u => Sx([u, V1 + .02, zT(u)])).concat([Sx([U1 + .02, V1, zT(U1)]), Sx([U1 + .02, V0, zT(U1)])]), th ? accent('water') : stc, (th ? 2.8 : 1.8) * SW); }
    const mine = spec.parts.filter(q => (q as any).around === g.id || (q as any).on === g.id || ((q as any).on && FLW.get((q as any).on)?.g === g)) as any[];
    const rank = (q: any) => q.kind === 'field' ? (q.dir === '+w' ? 0 : q.form === 'loops' ? 4 : 3) : q.form === 'buoy' ? 1 : q.form === 'ridge' ? 2 : q.form === 'cloud' ? 5 : 6;
    for (const q of mine.sort((a, b) => rank(a) - rank(b))) {
      const f = phenOn(q.id)[0], k = f?.ch ? clamp(nrm(f.ch, x)) : 1, lit = ws.lit.has(q.id), ph = (SPIN['flow:' + q.id] || ((tt: number) => tt * 7))(t);
      if (q.kind === 'field' && q.dir === '+w') {
        // water welling up the near face at an end: comets rising, fading with its channel (capped)
        const op = on(q) * k; if (op <= .003) continue;
        const cw = col('water', WARM), cc = col('water', COLD), colr = lit ? ([live('water'), stc, PGt.ink].find(y => K.contrast(y, cw) >= 3.4 && K.contrast(y, cc) >= 3.4) || PGt.ink) : PGt.muted;
        if (lit) K.mark(q.id, colr, op, K.contrast(colr, cw) < K.contrast(colr, cc) ? cw : cc);
        FLW.get(q.id)!.lines(x).forEach(([a, b], i) => { for (let j = 0; j < 2; j++) { const kk = ((t * .4 + i * .31 + j * .5) % 1 + 1) % 1, zh = lerp(a[2], b[2], kk), ztl = Math.max(a[2], zh - 1.6), fo = Math.sin(Math.PI * kk); s += pathEl([Sx([a[0] - .5 * (ztl - a[2]) / (b[2] - a[2]), a[1], ztl]), Sx([a[0] - .5 * kk, a[1], zh])], colr, 2.2 * SW, { op: Math.min(1, op * (lit ? 1 : 1.6)) * fo }); } });
      } else if (q.kind === 'field' && q.form === 'loops') {
        // a circulation cell: a dashed loop in the near face's plane with comets riding it
        const LP = FLW.get(q.id)!.lines(x)[0].map(Sx), op = on(q), cl = lit ? live(q.role || 'air') : PGt.muted, Sc = LP.concat([LP[0]]);
        s += pathEl(Sc, cl, 1.4 * SW, { dash: '7 5', op: op * .85 });
        for (let j = 0; j < 5; j++) { const b = ((t / 6 + j / 5) % 1 + 1) % 1, a = b - .07, sg = a >= 0 ? K.subPath(Sc, a, b) : K.subPath(Sc, a + 1, 1).concat(K.subPath(Sc, 0, b)); if (sg.length > 1) s += pathEl(sg, cl, 2.2 * SW, { op: Math.min(1, op * (lit ? 1 : 1.5)) }); }
        if (lit) K.mark(q.id, cl, op);
      } else if (q.kind === 'field') {
        // a wind along the surface: a flow at rest strength unless its channel starts at zero (a burst: only while it blows)
        const op = f?.ch && CH[f.ch].init <= CH[f.ch].min ? k : on(q) * (.3 + .7 * k); if (op <= .003) continue;
        FLW.get(q.id)!.lines(x).forEach((pts, i) => { s += K.stream(c, pts, ph + i * 9, { role: q.role || 'air', op, live: (lit && k > .6) || CH[f?.ch ?? '']?.init === 0, n: 4, len: (1.5 + 3.5 * k) * (q.at === 'top' || !q.at ? 1 : 1.2), spacing: q.at === 'top' || !q.at ? 14 : 8, base: false, on: col('water', 'mid') }); });
      } else if (q.form === 'buoy') {
        // a moored buoy, only in a beat that lights it: its float, its string of sensors down to the bed, the mooring
        if (ws.live[q.id] === undefined) continue;
        const u = S.get(q.id)!.anchor('top', x)[0], zb = zS(u), bop = clamp(on(q) * 1.6), sc = lit ? pick([live('signal'), col('signal', 'stroke'), PGt.ink], [col('water', WARM)], 3.2) : col('structure', 'mid');
        s += pathEl([Sx([u, V1 + .03, zb - .3]), Sx([u, V1 + .03, -D + .2])], col('structure', 'stroke'), 1.3 * SW, { op: bop });
        for (let z = zb - 1.5; z > zT(u) - .5; z -= 1.3) { const p2 = Sx([u, V1 + .03, z]); s += `<circle cx="${f1(p2[0])}" cy="${f1(p2[1])}" r="${f1(Math.max(3.5, .2 * c.k))}" fill="${sc}" stroke="${col('structure', 'stroke')}" stroke-width="1.4"${K.opAttr(bop)}/>`; }
        if (lit) K.mark('buoy-sensors', sc, bop, col('water', WARM));
        s += K.em(K.cylAxis([u, V1 - .3, zb - .3], [u, V1 - .3, zb + m(q.height)], .55), c, 'structure', st(lit), { op: bop });
      } else if (q.form === 'ridge') {
        const b = S.get(q.id)!.pts(rest), e = b[7], w = e[0] - b[0][0], h = e[2] - b[0][2], u0 = b[0][0];
        s += K.em(K.extrude([[0, 0], [w, 0], [w, .8 * h], [.65 * w, h], [.2 * w, .6 * h]].map(([a, z]) => [u0 + a, z] as K.V2), [0, V0, 0], [1, 0, 0], [0, 0, 1], [0, V1 - V0, 0], {}, { stroke: 'stroke', w: 1.1 }), c, q.role || 'ground', st(lit));
      } else if (q.form === 'cloud') {
        const fl = FLW.get(q.on)!, lx = fl.lx(x), v = V0 + .75 * (V1 - V0), sc = m(q.size[2]) / 7.2, rop = on(FLW.has(q.on) ? P.get(q.on)! : q);
        for (let i = 0; i < 5; i++) { const u = lx - 3 * sc + i * 1.5 * sc, vv = v + (i % 2 ? 1.2 : -1.2); s += pathEl([Sx([u, vv, 7.1 * sc]), Sx([u, vv, zS(u) + .4])], col('air', 'shade'), 1.6 * SW, { dash: '3 8', off: -((t * 28 + i * 3) % 11), op: rop }); }
        s += K.em(K.union(([[0, 0, 9.2, 3.1], [-2.4, .4, 8.4, 2.3], [2.5, -.3, 8.6, 2.4], [.3, 0, 11.6, 2.7], [-1.6, 0, 13.4, 2.0], [1.7, 0, 13.1, 1.9]] as number[][]).map(([du, dv, w, r]) => K.puff([lx + du * sc, v + dv * sc, w * sc], r * sc, 7.2 * sc)), 'face'), c, 'air', st(lit));
        if (Math.abs(lx - fl.lx(xAt(t + 1 / 30))) > 1e-4) K.moving(q.id, c, [[lx - 4 * sc, v, 7 * sc], [lx + 4 * sc, v, 7 * sc], [lx - 4 * sc, v, 15.5 * sc], [lx + 4 * sc, v, 15.5 * sc]]);
      } else if (q.form === 'radar') {
        // a radar altimeter: its body and panels; while it is lit in a beat, its pulse down to the sea and the echo back up
        const C = S.get(q.id)!.anchor('centre', x), [u, v, h] = [C[0] + .6, C[1], C[2]], SAT: V3 = [u, v, h];
        s += K.em([...K.box(u - 2.9, v - .35, h - .05, 2.3, .7, .12, { top: 'mid' }), ...K.box(u + .6, v - .35, h - .05, 2.3, .7, .12, { top: 'mid' }), ...K.box(u - .6, v - .6, h - .5, 1.2, 1.2, 1.0, { top: 'face' })], c, 'structure', st(lit));
        if (ws.live[q.id] !== undefined) {
          const foot: V3 = [u, v, zS(u)], L = h - foot[2] - .6, sop = on(q), pp = ((t / 3 % 1) + 1) % 1, d = (pp < .5 ? pp : pp - .5) * 2 * (L + 3);
          s += K.cone(c, SAT, [0, 0, -1], .07, .8, L, 'signal', sop * .8);
          s += pp < .5 ? K.waveArcs(c, SAT, [0, 0, -1], .07, 1.2, d, .8, L, live('signal'), { op: sop, packet: [d - 3.2, d], fadeIn: .3, fadeOut: .5 }) : K.waveArcs(c, foot, [0, 0, 1], .07, 1.2, d, .5, L - .3, live('signal'), { op: sop, packet: [d - 3.2, d], fadeIn: .3, fadeOut: .5 });
          if (pp > .47 && pp < .57) s += K.pulse(Sx(foot), seg(pp, .47, .57), live('signal'));
        }
      }
    }
    return s;
  }
  /* ---- space.field, L0 and L1 ---- */
  function sphereSVG(c: Cam, ctr: V3, r: number, role: string, op = 1) {
    const p = scr(c, ctr), R = 1.2247 * r * c.k, id = K.uid('gl'), hc = [p[0] - R * .38, p[1] - R * .42];
    return `<g${op < .999 ? ` opacity="${op.toFixed(3)}"` : ''}><defs><radialGradient id="${id}" cx="${f1(hc[0])}" cy="${f1(hc[1])}" r="${f1(R * .62)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${col(role as Role, 'glint')}" stop-opacity=".42"/><stop offset="1" stop-color="${col(role as Role, 'glint')}" stop-opacity="0"/></radialGradient></defs>` +
      `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(R)}" fill="${col(role as Role, 'body')}"/><circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(R)}" fill="url(#${id})" stroke="${col(role as Role, 'stroke')}" stroke-width="${f1(1.7 * SW)}"/></g>`;
  }
  const sphereCurve = (c: Cam, pts: V3[], colr: string, w: number, o: { op?: number; dash?: string } = {}) => { let out = '', run: number[][] = []; for (const q of pts) { if (facing(q)) run.push(scr(c, q)); else { if (run.length > 1) out += pathEl(run, colr, w, o); run = []; } } return run.length > 1 ? out + pathEl(run, colr, w, o) : out; };
  function nightPoly(c: Cam) {
    const dY = dep(YS), dZ = dep(ZN), a0 = Math.atan2(-dY, dZ), arc: number[][] = [];
    for (let i = 0; i <= 72; i++) { const a = a0 + Math.PI * i / 72; arc.push(scr(c, K.add(K.mul(YS, Math.cos(a)), K.mul(ZN, Math.sin(a))))); }
    if (dep(K.add(K.mul(YS, Math.cos(a0 + Math.PI / 2)), K.mul(ZN, Math.sin(a0 + Math.PI / 2)))) < 0) arc.reverse();
    const ctr = scr(c, [0, 0, 0]), R = 1.2247 * c.k, ang = (p: number[]) => Math.atan2(p[1] - ctr[1], p[0] - ctr[0]), ae = ang(arc[arc.length - 1]);
    let d = ang(arc[0]) - ae; while (d < 0) d += 2 * Math.PI; if (Math.cos(ae + d / 2) < 0) d -= 2 * Math.PI;
    return arc.concat(Array.from({ length: 47 }, (_, i) => { const a = ae + d * (i + 1) / 48; return [ctr[0] + R * Math.cos(a), ctr[1] + R * Math.sin(a)]; }));
  }
  const glowCol = (kind: 'green' | 'red' | 'blue', on: string) => { const c0 = kind === 'green' ? col('signal', 'go') : kind === 'red' ? col('signal', 'hot') : live('signal'); return K.contrast(c0, on) >= 3 ? c0 : K.markOn('signal', on); };
  const ovalLat = (phi: number, shift: number) => 70 + 5 * Math.cos(phi * D2R) - shift;
  function electrons(paths: number[][][], t: number, op: number, speed = .9, r = 4.6) {
    if (op <= .003 || !paths.length) return '';
    op = liveQ(op); const sf = page().surface, cE = K.markOn('power', sf, 3.4); K.mark('electrons', cE, op, sf);
    let s = '';
    paths.concat(paths).slice(0, 24).forEach((Pp, i) => { const k = (((t * speed * .25) + ((i * .618 + .37) % 1)) % 1 + 1) % 1, q = K.pointAt(Pp, k), a = op * Math.min(1, Math.sin(Math.PI * k) * 3); if (a > .003) s += `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(r)}" fill="${cE}" stroke="${sf}" stroke-width="1.8" opacity="${a.toFixed(3)}"/>`; });
    return s;
  }
  function drawSpace(c: Cam, t: number, x: X, ws: WS) {
    const polar = ws.level === planet.id, on = (id: string) => ws.live[id] ?? REST, r0 = r0Of(x), PGt = page();
    K.setLOD(Math.min(c.k, 60));
    let s = '';
    const star = spec.parts.find(q => q.kind === 'body' && q.at === planet.id && q.form === 'globe') as any;
    if (star && !polar) {
      const C = S.get(star.id)!.anchor('centre', x), R = m(star.radius), p = scr(c, C), RR = 1.2247 * R * c.k, st = col('power', 'shade');
      s += sphereSVG(c, C, R, star.role || 'power');
      for (let i = -2; i <= 2; i++) { const a = Math.PI + i * .22, k = .5 + .5 * Math.sin(t * 1.3 + i); s += pathEl([[p[0] + RR * 1.04 * Math.cos(a), p[1] + RR * 1.04 * Math.sin(a)], [p[0] + RR * (1.1 + .06 * k) * Math.cos(a), p[1] + RR * (1.1 + .06 * k) * Math.sin(a)]], st, 2.4 * SW, { op: .8 }); }
      // the line from the star to the planet, broken: the real gap is far larger (NOT TO SCALE)
      const sx = K.dot3(C, XS), a = scr(c, PL(sx - R - .3, 0)), mm = scr(c, PL(sx * .68, 0)), e = scr(c, PL(r0 + .3, 0)), mu = PGt.muted;
      s += pathEl([a, [mm[0] - 9, mm[1]]], mu, 1.4, { dash: '2 6' }) + pathEl([[mm[0] + 9, mm[1]], e], mu, 1.4, { dash: '2 6' }) + K.scaleBreak(mm, [1, 0], 13);
      // its wind: streamlines bending round the magnetopause, comets riding them
      const wf = spec.parts.find(q => q.kind === 'field' && q.around === star.id) as any;
      if (wf) [-15, -11.5, -8, -4.5, -1.2, 1.2, 4.5, 8, 11.5, 15].forEach((z0, i) => {
        const pts: V3[] = []; for (let xx = sx - R - 1; xx >= -50; xx -= 1) { const mz = mpZ(xx, r0) + 1.4; pts.push(PL(xx, Math.sign(z0) * Math.pow(Math.pow(Math.abs(z0), 5) + Math.pow(mz, 5), 1 / 5))); }
        const op = on(wf.id), lv = ws.lit.has(wf.id); s += K.stream(c, pts, t * 7 + i * 3.1, { role: 'power', op: lv ? liveQ(op) : op, live: lv, n: 4, len: 2.6, spacing: 22 });
      });
      const mp = mpF(); if (mp) { const n: number[][] = [], so: number[][] = []; for (let i = 0; i <= 80; i++) { const th = i / 80 * 2.2, rr = shue(r0, th); n.push(scr(c, PL(rr * Math.cos(th), rr * Math.sin(th)))); so.push(scr(c, PL(rr * Math.cos(th), -rr * Math.sin(th)))); } s += pathEl(n, PGt.muted, 1.5, { op: .7 }) + pathEl(so, PGt.muted, 1.5, { op: .7 }); }
    }
    // the planet: its body, the night side, the equator (and 60 degrees in the polar view), the pole, the oval
    const gS = col('ground', 'stroke'), gF = col('ground', 'face'), ref = K.contrast(gF, col('ground', 'body')) >= 1.6 ? gF : gS, rop = ref === gF ? .8 : .35;
    s += sphereSVG(c, [0, 0, 0], 1, planet.role || 'ground');
    const np = nightPoly(c); if (np.length > 2) s += `<path d="${K.pth(np, true)}" fill="${PGt.ink}" fill-opacity=".060"/>`;
    (polar ? [0, 60] : [0]).forEach(la => { s += sphereCurve(c, Array.from({ length: 121 }, (_, i) => geo(la, i * 3)), ref, 1.3 * SW, { op: rop, dash: la ? '5 6' : undefined }); });
    const ov = phenOn(planet.id, 'rings')[0], shift = ov?.ch ? x[ov.ch] : 0;
    if (polar) {
      const pp = scr(c, geo(90, 0)), op = liveQ(on(planet.id)), g = glowCol('green', PGt.surface), sf = PGt.surface, lo: number[][] = [], hi: number[][] = [];
      s += `<circle cx="${f1(pp[0])}" cy="${f1(pp[1])}" r="5" fill="${col('structure', 'face')}" stroke="${PGt.ink}" stroke-width="2"/>`;
      for (let i = 0; i <= 120; i++) { const ph = i * 3, la = ovalLat(ph, shift); lo.push(scr(c, geo(la - 2.6, ph, 1.012))); hi.push(scr(c, geo(la + 2.6, ph, 1.012))); }
      s += `<path d="${K.pth(lo, true)}${K.pth(hi.slice().reverse(), true)}" fill="${g}" fill-opacity="${(.3 * op).toFixed(3)}" fill-rule="evenodd"/>` + pathEl(lo, sf, 2.4 * SW + 5, { op: op * .9, close: true }) + pathEl(hi, sf, 2 * SW + 5, { op: op * .9, close: true }) + pathEl(lo, g, 2.4 * SW, { op, close: true }) + pathEl(hi, g, 2 * SW, { op, close: true });
      K.mark('oval', g, op, sf);
      // field lines rising out of the oval, electrons pouring down them
      const paths: number[][][] = [], fl = ws.lit.has(planet.id);
      for (let i = 0; i < 10; i++) { const ph = i * 36 + 18, la = ovalLat(ph, shift) * D2R, Ls = 1 / Math.cos(la) ** 2, pts: V3[] = []; for (let k = 0; k <= 40; k++) { const r = lerp(2, 1.01, k / 40); pts.push(geo(Math.acos(Math.sqrt(Math.min(1, r / Ls))) / D2R, ph, r)); } const Sv = pts.filter(q => !behind(q)).map(q => scr(c, q)); if (Sv.length > 1) { s += K.fieldLoop(Sv, t, { role: 'structure', op: liveQ(op * (fl ? 1 : .55)), period: 3.5, offset: i * .17 }); paths.push(Sv); } }
      s += electrons(paths, t, op, 1.2);
      return s;
    }
    const mf = magF();
    if (mf) {
      const st = magState(x), op = on(mf.id), lv = ws.lit.has(mf.id);
      fieldLinesOf(m(mf.reach), st.stretch, st.open).forEach(l => runsOf(l.pts).forEach(run => { const Sv = run.map(q => scr(c, q)).filter(p => p[0] > -400 && p[0] < K.FR.W + 400 && p[1] > -400 && p[1] < K.FR.H + 400); if (Sv.length > 1) s += K.fieldLoop(Sv, t, { role: 'structure', op: liveQ(op * (lv ? 1 : .55)), period: 4, offset: l.off }); }));
      const te = phenOn(mf.id, 'particles')[0], teo = te?.ch ? clamp(nrm(te.ch, x)) : 0;
      if (teo > .003) { const paths: number[][][] = []; [.69, 1].forEach(k => { const pts = dipole(m(mf.reach) * k, -1, st.stretch), md = pts.length >> 1; [pts.slice(md), pts.slice(0, md + 1).reverse()].forEach(h => { const v = h.filter(q => !behind(q)).map(q => scr(c, q)); if (v.length > 1) paths.push(v); }); }); s += electrons(paths, t, teo, 1.1); }
    }
    const mp = mpF();
    if (mp) {
      // energy pouring in where the fields join, over both poles; the planet's own field at the nose, pointing north
      const fl = phenOn(mp.id, 'stream')[0], flo = fl?.ch ? clamp(nrm(fl.ch, x)) : 0, na = phenOn(mp.id, 'force')[0], nao = na?.ch ? clamp(nrm(na.ch, x)) : 0;
      if (flo > .003) [1, -1].forEach((h, i) => { const pts: V3[] = []; for (let j = 0; j <= 70; j++) { const th = j / 70 * 2.25, r = shue(r0, th) * (.9 - .06 * th); pts.push(PL(r * Math.cos(th), h * r * Math.sin(th))); } s += K.stream(c, pts, t * 9 + i * 4, { role: 'power', op: liveQ(flo), live: true, n: 6, len: 2.4, spacing: 12 }); });
      if (nao > .003) { const colr = live('structure'); K.mark('earth-north', colr, liveQ(nao)); s += K.force(c, PL(r0 - 1.6, -1.8), [0, 0, 1], XS, 3.6, colr, nao, 1); }
    }
    // a travelling cloud of charged gas with its own field loop, and that field's direction (south) as an arrow
    for (const q of spec.parts) if (q.kind === 'body' && q.pos) {
      const pl = phenOn(q.id, 'plume')[0], op = pl?.ch ? clamp(nrm(pl.ch, x)) : 1; if (op <= .003) continue;
      const { c: ctr, r } = travel(q, x), parts: { c: V3; r: number }[] = [];
      for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * Math.PI, rr = r * (.62 + .08 * Math.sin(i * 2.3 + t * .8)); parts.push({ c: K.add(ctr, K.add(K.mul(XS, Math.cos(a) * r * .42), K.mul(ZN, Math.sin(a) * r * .42))), r: rr * .62 }); }
      parts.push({ c: ctr, r: r * .75 });
      s += K.em(K.union(parts, 'mid'), c, (q.role || 'power') as Role, 'normal', { op: op * .9 });
      const loop: number[][] = []; for (let i = 0; i <= 48; i++) { const a = -Math.PI / 2 + i / 48 * 2 * Math.PI; loop.push(scr(c, K.add(ctr, K.add(K.mul(XS, Math.cos(a) * r * .45), K.mul(ZN, Math.sin(a) * r * .55))))); }
      s += K.fieldLoop(loop, t, { role: 'structure', op: liveQ(op * (ws.lit.has(q.id) ? 1 : .6)), period: 3 });
      const so = phenOn(q.id, 'force')[0], soo = so?.ch ? clamp(nrm(so.ch, x)) : 0;
      if (soo > .003) { const colr = K.markOn('structure', col('power', 'mid')); s += K.force(c, K.add(ctr, K.mul(ZN, r * .55)), K.mul(ZN, -1), XS, r * 1.1, colr, soo, 1); K.mark('cme-south', colr, soo, col('power', 'mid')); }
      K.moving(q.id, c, [K.add(ctr, PL(r, r)), K.add(ctr, PL(-r, -r))]);
    }
    return s;
  }
  function drawSky(g: StageGeo, c: Cam, t: number, x: X, ws: WS) {
    K.setLOD(c.k);
    const PGt = page(), bg = PGt.bg, kk = (g.U1 - g.U0) / 300;
    let s = K.em(K.stage(g.U0, g.V0, g.U1, g.V1, g.D, [.4, .75].slice(0, g.strata)), c, 'ground');
    s += K.em(([[[30, 60], [62, 48], [80, 70], [70, 96], [40, 102], [24, 84]], [[-90, 20], [-60, 6], [-44, 28], [-62, 52], [-92, 44]], [[96, -40], [118, -52], [130, -30], [112, -12], [94, -20]], [[-20, 120], [6, 110], [14, 132], [-8, 140]]] as number[][][]).map(L => K.onW(L.map(([u, v]) => [g.cu + u * kk, g.cv + v * kk]), 0.02, 'mid', 'stroke', 1.1)), c, 'water');
    const R0p = rulerOf(g), mu = PGt.muted, ra = scr(c, R0p);
    s += pathEl([ra, scr(c, K.add(R0p, [0, 0, 500]))], mu, 1.4);
    for (let z = 100; z <= 500; z += 100) { const p = scr(c, K.add(R0p, [0, 0, z])); s += pathEl([[p[0] - 7, p[1]], [p[0] + 7, p[1]]], mu, 1.4); }
    for (const q of spec.parts) if (q.kind === 'field' && q.around === g.id && !q.dir) {
      // the curtain: a glow band behind rays (green low, red high, dashed), the fringe along its lowest edge
      const rs = phenOn(q.id, 'rays'), gl = (i: number) => (rs[i]?.ch ? clamp(nrm(rs[i].ch!, x)) : REST), G = gl(0), Rd = gl(1), Fr = gl(2);
      const cG = glowCol('green', bg), cR = glowCol('red', bg), cB = glowCol('blue', bg), bot: number[][] = [], gT: number[][] = [], rT: number[][] = [];
      for (let i = 0; i <= 48; i++) { const u = -1 + 2 * i / 48; bot.push(scr(c, curtainAt(g, u, zBot(u, t), t))); gT.push(scr(c, curtainAt(g, u, 300, t))); rT.push(scr(c, curtainAt(g, u, 440, t))); }
      s += `<path d="${K.pth(bot.concat(gT.slice().reverse()), true)}" fill="${cG}" fill-opacity="${(.13 * (.35 + .65 * G)).toFixed(3)}"/><path d="${K.pth(gT.concat(rT.slice().reverse()), true)}" fill="${cR}" fill-opacity="${(.08 * (.35 + .65 * Rd)).toFixed(3)}"/>`;
      for (let i = 0; i < 64; i++) {
        const u = -1 + 2 * (i + .5) / 64, band = .7 + .3 * Math.sin(i / 64 * 9.4 - t * .5), a0 = curtainAt(g, u - .01, 0, t), a1 = curtainAt(g, u + .01, 0, t), du = a1[0] - a0[0], dv = a1[1] - a0[1];
        const f = band * (.62 + .38 * Math.sin(t * (.9 + (i % 7) * .13) + i * 2.17) * Math.sin(t * .37 + i * .7)) * clamp(.55 / (Math.abs(du - dv) * .866 / (Math.hypot(du, dv) || 1) + .2), .5, 1.25);
        const zg = lerp(190, 290, .5 + .5 * Math.sin(i * 1.3 + t * .4)), gop = (.35 + .65 * G) * f, rop = (.35 + .65 * Rd) * f;
        s += pathEl([scr(c, curtainAt(g, u, zBot(u, t) + 8, t)), scr(c, curtainAt(g, u, 175, t))], cG, 2.2 * SW, { op: gop }) + pathEl([scr(c, curtainAt(g, u, 175, t)), scr(c, curtainAt(g, u, zg, t))], cG, 1.8 * SW, { op: gop * .6 });
        if (i % 2 === 0) s += pathEl([scr(c, curtainAt(g, u, 312, t)), scr(c, curtainAt(g, u, 440 - 20 * f, t))], cR, 1.8 * SW, { op: rop * .8, dash: '7 6' });
      }
      s += pathEl(bot, cB, (3.4 + 1.6 * Fr) * SW, { op: .4 + .6 * Fr });
      K.mark('aurora-green', cG, G); K.mark('aurora-red', cR, Rd); K.mark('aurora-fringe', cB, Fr);
      K.moving(q.id, c, [curtainAt(g, -1, 86, t), curtainAt(g, 1, 86, t), curtainAt(g, -1, 440, t), curtainAt(g, 1, 440, t)]);
    }
    for (const q of spec.parts) if (q.kind === 'field' && q.dir && P.get(q.around)?.kind === 'field' && (P.get(q.around) as any).around === g.id) {
      // field lines standing almost vertical over the curtain, electrons raining down them into it
      const op = ws.live[q.id] ?? REST, lv = ws.lit.has(q.id), top = q.reach! / g.unit;
      [-.86, -.43, 0, .43, .86].forEach((u, i) => { const b = baseOf(g, u, 0); s += K.fieldLoop([scr(c, [b[0] - 18, b[1] - 18, top]), scr(c, [b[0], b[1], 460])], t, { role: 'structure', op: op * (lv ? 1 : .55), period: 3, offset: i * .2 }); });
      const pe = phenOn(q.id, 'particles')[0], eo = pe?.ch ? clamp(nrm(pe.ch, x)) : op;
      s += electrons(Array.from({ length: 12 }, (_, i) => { const u = -.9 + 1.8 * ((i * .618) % 1), b = baseOf(g, u, 0); return [scr(c, [b[0] - 18, b[1] - 18, top]), scr(c, [b[0], b[1], lerp(100, 280, (i * .37) % 1)])]; }), t, eo, .8, 4.2);
    }
    for (const q of spec.parts) if (q.kind === 'prop' && q.form === 'cloud' && q.on === g.id) {
      const sc = (q.size[2] / g.unit) / 7.2, cs = [[46, 18, 4.2, 5.6], [60, 8, 3.8, 5], [32, 32, 4, 5.2], [72, 22, 3.4, 4.4], [-70, 96, 4, 5.2], [-56, 108, 3.6, 4.6]];
      s += K.em(K.union(cs.flatMap(([u, v, w, r]) => [K.puff([g.cu + u * kk, g.cv + v * kk, w * sc], r * sc, 2 * sc), K.puff([g.cu + (u + r * .8) * kk, g.cv + (v - r * .5) * kk, (w - 1) * sc], r * .75 * sc, 2 * sc)]), 'face'), c, 'air');
    }
    return s;
  }
  /* ---- space.field, L3: an atom on the curtain, drawn flat in a magnifier (SCHEMATIC). Its phenomena are its states:
   *      swell its outer electron's level (0 ground, 1 middle, 2 top), particles an electron hitting it (0-1 in, 1-2
   *      out), rays the light it gives off (0-1; red from high up, green below), bubbles the crowd of molecules round
   *      it, heat a molecule's bump that empties a level with no light (0-1 in, 1-2 away) ---- */
  const LV = [78, 104, 128], OA = -2.25;
  const isHigh = (q: any) => (q.offset ?? 0) / (SG.get(q.at)?.unit ?? 1) > 300;
  const atomBub = (part: string, pair: boolean) => isHigh(P.get(part)) ? A({ c: [860, 300], r: 148 }, { c: [760, 905], r: 112 }) : pair ? A({ c: [860, 660], r: 148 }, { c: [760, 1248], r: 112 }) : A({ c: [860, 480], r: 210 }, { c: [740, 1080], r: 160 });
  const atomPt = (q: any, bc: number[], R: number, x: X) => { const f = phenOn(q.id, 'swell')[0], lv = f?.ch ? x[f.ch] : 0, r6 = (lv <= 1 ? lerp(LV[0], LV[1], lv) : lerp(LV[1], LV[2], lv - 1)) * R / 172; return [bc[0] + r6 * Math.cos(OA), bc[1] + r6 * Math.sin(OA)]; };
  function atomIn(q: any, bc: number[], R: number, t: number, x: X) {
    const k = R / 172, PGt = page(), sf = PGt.surface, ink = col('structure', 'stroke'), mid = col('structure', 'mid'), mu = PGt.muted, red = isHigh(q);
    const ch = (kind: string) => { const f = phenOn(q.id, kind)[0]; return f?.ch ? x[f.ch] : 0; };
    const lv = ch('swell'), hit = ch('particles'), light = ch('rays'), bump = ch('heat'), crowd = ch('bubbles'), cP = glowCol(red ? 'red' : 'green', sf), cE = K.markOn('power', sf, 3.4), cL = live('signal');
    let s = K.circle(bc, 40 * k, 'none', { stroke: mu, w: 1.3, op: .7 });
    LV.forEach((r, i) => { s += K.circle(bc, r * k, 'none', { stroke: mu, w: 1.4, op: i ? .55 : .8, dash: i ? '5 5' : undefined }); });
    s += K.circle(bc, 15 * k, mid, { stroke: ink, w: 2 });
    for (let i = 0; i < 2; i++) { const a = t * .7 + i * Math.PI; s += K.circle([bc[0] + 40 * k * Math.cos(a), bc[1] + 40 * k * Math.sin(a)], 5.2 * k + 1.5, ink); }
    for (let i = 0; i < 5; i++) { const a = OA + (i + 1) * Math.PI / 3; s += K.circle([bc[0] + LV[0] * k * Math.cos(a), bc[1] + LV[0] * k * Math.sin(a)], 5.6 * k + 1.5, ink); }
    const pe = atomPt(q, bc, R, x), lit = lv > .5;
    if (lit) { s += K.circle(pe, 11 * k + 3, 'none', { stroke: cL, w: 2.2 }); K.mark('lifted', cL, 1, sf); }
    s += K.circle(pe, 6.2 * k + 1.8, lit ? cL : ink);
    if (hit > 0 && hit < 1) { const p = [lerp(bc[0] - R * .95, pe[0], hit), lerp(bc[1] - R * .55, pe[1], hit)]; s += pathEl([[p[0] - 26 * k, p[1] - 15 * k], p], cE, 2.4, { op: .6 }) + K.circle(p, 6 * k + 1.5, cE); K.mark('electron-in', cE, 1, sf); }
    if (hit > 1 && hit < 2) { const ok = hit - 1, p = [lerp(pe[0], bc[0] + R * .9, ok), lerp(pe[1], bc[1] - R * .2, ok)]; s += K.circle(p, 6 * k + 1.5, cE, { op: 1 - ok }) + K.pulse(pe, ok, cE); }
    if (light > 0 && light < 1) {
      // light leaves as a wave packet (red has the longer wave: 630 nm against 557.7 nm)
      const d = [Math.cos(-.6), Math.sin(-.6)], n = [-d[1], d[0]], r0 = lerp((LV[2] + 6) * k, R * .42, inOut(light)), fade = 1 - seg(light, .8, 1), lam = red ? 20 * 630 / 557.7 : 20, pts: number[][] = [];
      for (let j = 0; j <= 72; j++) { const xx = j / 72 * 130 * k, y = Math.sin(xx / (lam * k) * 2 * Math.PI) * 15 * k * Math.sin(Math.PI * j / 72) ** .7; pts.push([bc[0] + d[0] * (r0 + xx) + n[0] * y, bc[1] + d[1] * (r0 + xx) + n[1] * y]); }
      K.mark('light', cP, fade, sf);
      s += pathEl(pts, cP, 10, { op: .22 * fade }) + pathEl(pts, cP, 4, { op: fade, dash: red ? '10 6' : undefined }) + K.headAt(pts[pts.length - 1], -.6, 16, cP, fade);
    }
    if (crowd > 0) for (let i = 0; i < 5; i++) {
      const ph = i * 1.256 + .4, rr = R * (.66 + .1 * Math.sin(i * 2.1)), a = ph + t * .23 * (i % 2 ? 1 : -1), dd = [Math.cos(a * 1.7) * 8 * k, Math.sin(a * 1.7) * 8 * k], st = col('structure', 'stroke'), fc = col('structure', 'face');
      let p = [bc[0] + rr * Math.cos(a), bc[1] + rr * Math.sin(a)];
      if (i === 0 && bump > 0) { const w = inOut(clamp(bump)) * (1 - .8 * clamp(bump - 1)); p = [lerp(p[0], pe[0] + 16 * k, w), lerp(p[1], pe[1] - 10 * k, w)]; }
      s += `<g opacity="${clamp(crowd).toFixed(3)}">` + K.circle([p[0] - dd[0], p[1] - dd[1]], 9 * k + 1.5, fc, { stroke: st, w: 1.8 }) + K.circle([p[0] + dd[0], p[1] + dd[1]], 9 * k + 1.5, fc, { stroke: st, w: 1.8 }) + `</g>`;
    }
    if (bump > 1 && bump < 2) for (let i = 0; i < 3; i++) { const hk = bump - 1, xx = pe[0] + (i - 1) * 16 * k, y0 = pe[1] - 18 * k - hk * 30 * k; s += pathEl(Array.from({ length: 9 }, (_, j) => [xx + Math.sin(j / 8 * Math.PI * 2) * 4 * k, y0 - j * 3 * k]), mu, 2, { op: Math.sin(Math.PI * hk) }); }
    return s;
  }
  /* ---- a fountain of clots from a mouth, rebuilt from each clot's launch phase every frame (lava world.ts) ---- */
  const NC = 120;
  const CL = (() => { const r = K.rng(11); return Array.from({ length: NC }, (_, i) => ({ ph: (i + r() * .6) / NC, h: .5 + .5 * Math.sqrt(r()), du: r() - .5, dv: r(), sz: r() })); })();
  function jet(f: Phen, c: Cam, t: number) {
    const g = SG.get(stageOf(f.part)!.id)!, x = xAt(t), zf = zFloor(g, x), PGt = page(), hot = live('power');
    const HF = m(f.size ?? 200), G = .098 * 100 / M, PER = 2 * Math.sqrt(2 * G * HF) / G, JET: [number, number] = [g.cu, -.25];
    const fK = (tt: number) => (f.ch ? nrm(f.ch, xAt(tt)) : 1);
    const bgs = [PGt.bg, col('ground', 'mid'), col('ground', 'shade'), col('ground', 'face'), col('air', 'face')];
    const hotOk = bgs.every(b => K.contrast(hot, b) >= 3.4), rimC = hotOk ? '' : pick([col('power', 'stroke'), PGt.ink], bgs), cinder = pick([PGt.muted, col('ground', 'stroke'), PGt.ink], bgs);
    let s = '', nHot = 0, nCin = 0;
    const r0 = clamp(.08 * c.k, 2.4, 8) * A(1, 1.15), F = fK(t);
    if (F > .02) {
      const hc = HF * F * .97, core = (k: number) => { const pts: number[][] = [], wv = (h: number) => lerp(.34, .03, Math.pow(h / Math.max(.01, hc), 1.4)) * k; for (let i = 0; i <= 12; i++) { const h = hc * i / 12; pts.push(scr(c, [JET[0] - wv(h) + .08 * h * h, JET[1], zf + h])); } for (let i = 12; i >= 0; i--) { const h = hc * i / 12; pts.push(scr(c, [JET[0] + wv(h) + .08 * h * h, JET[1], zf + h])); } return pts; };
      const on = clamp(F * 4);
      s += pathEl(core(2.6), 'none', 1, { close: true, fill: MAG(), fop: .16, op: on * .9 }) + pathEl(core(1.7), 'none', 1, { close: true, fill: MAG(), fop: .3, op: on * .9 });
      s += pathEl(core(1), col('power', 'stroke'), 1.2 * SW, { close: true, fill: MAG(), op: on });
    }
    CL.forEach(cl => {
      const age = ((t - cl.ph * PER) % PER + PER) % PER, tl = t - age, Fl = fK(tl);
      if (Fl < .03) return;
      const v0 = Math.sqrt(2 * G * HF * Fl * cl.h), z = v0 * age - G * age * age / 2;
      if (z < 0) return;
      const ap = v0 / G, after = Math.max(0, age - ap);
      const q: V3 = [JET[0] + cl.du * .2 * v0 * age + .07 * after, JET[1] - cl.dv * .1 * v0 * age, zf + z];
      const p = scr(c, q), cool = age > ap * 1.25, r = r0 * (cool ? .75 : 1) * (.8 + .4 * cl.sz);
      if (cool) { s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(r)}" fill="${cinder}"/>`; nCin++; }
      else { s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(r)}" fill="${hot}"${rimC ? ` stroke="${rimC}" stroke-width="1.6"` : ''}/>`; nHot++; }
    });
    if (nHot > 3) K.mark('clots', hotOk ? hot : rimC, 1, worstOf(hotOk ? hot : rimC, bgs));
    if (nCin > 3) K.mark('cinders', cinder, 1, worstOf(cinder, bgs));
    if (nHot + nCin > 0 || F > .02) K.moving('fountain', c, [[JET[0] - 1.2, -.3, zf], [JET[0] + 1.8, -.3, zf], [JET[0] - 1.2, -.3, zf + HF + .2], [JET[0] + 1.8, -.3, zf + HF + .2]]);
    return s;
  }
  function plume(f: Phen, c: Cam, t: number) {
    const g = SG.get(stageOf(f.part)!.id)!, zf = zFloor(g, xAt(t)), jf = phenOn(f.part, 'jet')[0];
    const fK = (tt: number) => (jf?.ch ? nrm(jf.ch, xAt(tt)) : .3), PL = .3 + .7 * (fK(t - .4) + fK(t - 1.4) + fK(t - 2.8)) / 3;
    const n = 16, Pp = 12, haze = page().muted, sc = (jf ? m(jf.size ?? 200) : 2.2) / 2.2;
    let top = zf, s = '';
    for (let i = 0; i < n; i++) {
      const k = ((t / Pp + i / n) % 1 + 1) % 1, grow = Math.min(1, k / .1) * Math.min(1, (1 - k) / .35);
      if (grow <= .02) continue;
      const h = zf + (1.0 + (1.8 + 3.6 * PL) * k) * sc, r = (.35 + 1.3 * k) * (.45 + .55 * PL) * sc;
      const q: V3 = [g.cu + (.25 + (1.2 + 2.8 * PL) * Math.pow(k, 1.3)) * sc, -.7 - .4 * k, h], p = scr(c, q);
      s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(r * c.k * 1.2247)}" fill="${haze}"${K.opAttr((.06 + .09 * PL) * grow)}/>`;
      if (grow > .4) top = Math.max(top, h + r * .8);
    }
    if (!s) return '';
    K.moving('plume', c, [[g.cu - .6, -.8, zf + 1], [g.cu + 4.6 * sc, -.8, zf + 1], [g.cu - .6, -.8, top], [g.cu + 4.6 * sc, -.8, top]]);
    return s;
  }
  /* ---- machines: towers, housings, shafts, gears, rotors, props, cables ---- */
  function rotorAngle(p: any, t: number) { return SPIN[p.id] ? SPIN[p.id](t) : 0; }
  function blades(p: any, c: Cam, t: number, x: X, lit: boolean, sMax = 1) {
    const ax = AX.get(p.id)!, C = ax.p0, R = m(p.radius), hub = m(p.hub), th = rotorAngle(p, t), beta = p.pitch ? x[p.pitch] * D2R : 0;
    const out: string[] = [];
    const n: V3 = p.faces === '+v' ? [0, 1, 0] : p.faces === '-v' ? [0, -1, 0] : p.faces === '+u' ? [1, 0, 0] : [-1, 0, 0];
    const E: V3 = Math.abs(n[0]) > .5 ? [0, 1, 0] : [1, 0, 0], Wz: V3 = [0, 0, 1];
    const sh: any[] = [];
    for (let i = 0; i < p.blades; i++) {
      const a = th + i * 2 * Math.PI / p.blades, d = K.add(K.mul(Wz, Math.cos(a)), K.mul(E, Math.sin(a))), mo = K.add(K.mul(Wz, -Math.sin(a)), K.mul(E, Math.cos(a)));
      const stations = [0, .15, .35, .6, .85, 1].map(sp => {
        const chord = R * [.03, .062, .058, .042, .028, .006][[0, .15, .35, .6, .85, 1].indexOf(sp)], tw = [20, 14, 6, 1, -2, -4][[0, .15, .35, .6, .85, 1].indexOf(sp)] * D2R + beta;
        const le = K.add(K.mul(mo, Math.cos(tw)), K.mul(n, Math.sin(tw)));
        return { c: K.add(C, K.mul(d, hub + (R - hub) * sp * sMax)), le, chord, off: chord * .3 };
      });
      sh.push({ d: K.depth(K.add(C, K.mul(d, R / 2))), s: K.loft(stations, R * .004) });
    }
    sh.sort((a, b) => a.d - b.d);
    const back = sh.filter(b => b.d < K.depth(C)), front = sh.filter(b => b.d >= K.depth(C));
    back.forEach(b => out.push(K.em(b.s, c, 'structure', st(lit))));
    out.push(K.em(K.cylAxis(K.add(C, K.mul(n, -hub * .6)), K.add(C, K.mul(n, hub * .5)), hub * .7), c, 'structure', st(lit)));
    out.push(K.em(K.cylAxis(K.add(C, K.mul(n, hub * .5)), K.add(C, K.mul(n, hub * 1.1)), hub * .35), c, 'structure', st(lit)));
    front.forEach(b => out.push(K.em(b.s, c, 'structure', st(lit))));
    if (sMax >= 1 && Math.abs(rotorRate(p, t)) > .01 && x[p.spin] > .5) K.moving('rotor:' + p.id, c, [[C[0] - R, C[1], C[2] - R], [C[0] + R, C[1], C[2] + R], [C[0] - R, C[1], C[2] + R], [C[0] + R, C[1], C[2] - R]]);
    return out.join('');
  }
  const rotorRate = (p: any, t: number) => (p.spin ? keyed(KEYS[p.spin], t) : 0);
  function drum(p: any, c: Cam, t: number, x: X, ws: WS) {
    const ax = AX.get(p.id)!, R = m(p.radius), open = ws.level === p.id, lit = ws.lit.has(p.id);
    if (!open) return K.em(K.cylAxis(ax.p0, ax.p1, R), c, 'power', st(lit));
    // its end shield off: the stator ring with coils on teeth, the poles turning inside (SCHEMATIC)
    const F = ax.p0, ring = (r: number, n = 72) => Array.from({ length: n }, (_, i) => { const a = 2 * Math.PI * i / n; return scr(c, [F[0] + r * Math.cos(a), F[1], F[2] + r * Math.sin(a)]); });
    const PGt = page(), A0 = rotorAngle(p, t), nT = 9, nP = 6, Rt = R * .67, Rr = R * .39, coil = live('power');
    let s = K.em(K.cylAxis([F[0], F[1] - .02, F[2]], ax.p1, R), c, 'structure');
    s += pathEl(ring(R), col('structure', 'stroke'), 1.6 * SW, { close: true, fill: col('structure', 'mid') });
    s += pathEl(ring(Rt * 1.12), col('structure', 'stroke'), 1.2 * SW, { close: true, fill: PGt.bg });
    const fieldOp = ws.flow;
    for (let j = 0; j < nT; j++) {
      const a = Math.PI / 2 - (j + .5) * 2 * Math.PI / nT, near = Math.min(...Array.from({ length: nP }, (_, q) => Math.abs(((a - A0 - q * 2 * Math.PI / nP) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI)));
      const glow = clamp(1.3 - near / (14 * D2R)) * fieldOp;
      const tooth = [[Rt, -.06], [R * .98, -.09], [R * .98, .09], [Rt, .06]].map(([r, da]) => scr(c, [F[0] + r * Math.cos(a + da), F[1] + .01, F[2] + r * Math.sin(a + da)]));
      s += pathEl(tooth, col('structure', 'stroke'), 1.1 * SW, { close: true, fill: col('structure', 'shade') });
      const loop = [[Rt * 1.04, -.12], [R * .9, -.14], [R * .9, .14], [Rt * 1.04, .12]].map(([r, da]) => scr(c, [F[0] + r * Math.cos(a + da), F[1] + .02, F[2] + r * Math.sin(a + da)]));
      s += pathEl(loop, glow > .5 ? coil : col('power', 'stroke'), (glow > .5 ? 2.6 : 1.6) * SW, { close: true });
      if (glow > .9) K.mark('coil', coil, 1, PGt.bg);
    }
    for (let q = 0; q < nP; q++) {
      const a = A0 + q * 2 * Math.PI / nP, pole = [[Rr * .3, -.18], [Rr, -.22], [Rr, .22], [Rr * .3, .18]].map(([r, da]) => scr(c, [F[0] + r * Math.cos(a + da), F[1] + .03, F[2] + r * Math.sin(a + da)]));
      s += pathEl(pole, col('power', 'stroke'), 1.2 * SW, { close: true, fill: q % 2 ? col('power', 'mid') : col('power', 'face', 'lit') });
      if (fieldOp > .05) {
        const a2 = a + Math.PI / nP, Sp = [[Rr, a], [Rt * 1.02, a + .1], [Rt * 1.02, a2 - .1], [Rr, a2]].map(([r, aa]) => scr(c, [F[0] + r * Math.cos(aa), F[1] + .04, F[2] + r * Math.sin(aa)]));
        s += K.fieldLoop(Sp, t + q * .37, { role: 'structure', op: fieldOp });
      }
    }
    K.moving('drum:' + p.id, c, [[F[0] - Rt, F[1], F[2] - Rt], [F[0] + Rt, F[1], F[2] + Rt]]);
    return s;
  }
  function housing(p: any, c: Cam, t: number, ws: WS) {
    const B = BG.get(p.id)!, a = B.a, b = B.b, lit = ws.lit.has(p.id);
    if (ws.level !== p.id && !isInside(ws.level, p.id)) return K.em(K.box(a[0], a[1], a[2], b[0] - a[0], b[1] - a[1], b[2] - a[2], { top: 'face' }), c, 'structure', st(lit));
    // cut open: the floor and the two far walls; the lid and the near walls (+u, +v) are off
    const fl = K.box(a[0], a[1], a[2], b[0] - a[0], b[1] - a[1], .12, { top: 'mid' });
    const wu = [K.poly([[a[0], a[1], a[2]], [a[0], b[1], a[2]], [a[0], b[1], b[2]], [a[0], a[1], b[2]]].map(q => K.proj(q as V3)), 'shade', 'stroke', 1.1)];
    const wv = [K.poly([[a[0], a[1], a[2]], [b[0], a[1], a[2]], [b[0], a[1], b[2]], [a[0], a[1], b[2]]].map(q => K.proj(q as V3)), 'mid', 'stroke', 1.1)];
    let s = K.em([...wu, ...wv, ...fl], c, 'structure');
    s += pathEl([[a[0], b[1], b[2]], [b[0], b[1], b[2]], [b[0], a[1], b[2]]].map(q => scr(c, q as V3)), col('structure', 'stroke'), 1.2 * SW, { dash: K.DASH, op: .6 });
    return s;
  }
  const isInside = (level: string, host: string): boolean => { let q = level ? P.get(level) : undefined; while (q) { const h = (q as any).in; if (h === host) return true; q = h ? P.get(h) : undefined; } return false; };
  function shaftDraw(p: any, c: Cam, t: number, ws: WS) {
    const ax = AX.get(p.id)!, lit = ws.lit.has(p.id);
    if (!p.in) { const r = ax.r as [number, number]; return K.em(K.frustum(ax.p0, [[0, r[0]], [ax.p1[2] * .6, (r[0] + r[1]) / 2 * 1.02], [ax.p1[2], r[1]]], 'mid', 'face'), c, 'structure', st(lit)); }
    const r = ax.r as number, th = rotorAngle(p, t);
    let s = K.em(K.cylAxis(ax.p0, ax.p1, r), c, 'structure', st(lit));
    const k = Math.cos(th) > 0 ? 1 : 0, sp = (q: V3) => K.add(q, [r * Math.sin(th) * .9, 0, r * Math.cos(th) * .9]);
    if (k) s += pathEl([scr(c, sp(ax.p0)), scr(c, sp(ax.p1))], col('structure', 'stroke'), 1.6 * SW, { op: .8 });
    return s;
  }
  function gearDraw(p: any, c: Cam, t: number, x: X, ws: WS, ex: number) {
    const ax = AX.get(p.id)!, r = ax.r as number, lit = ws.lit.has(p.id), n = p.stages, L = ax.p0[1] - ax.p1[1];
    let s = '';
    for (let i = n - 1; i >= 0; i--) {
      const y0 = ax.p0[1] - L * i / n + ex * (n / 2 - i) * .25 * L / n, y1 = y0 - L / n * .9, rr = r * (1 - .18 * i);
      s += K.em(K.cylAxis([ax.p0[0], y0, ax.p0[2]], [ax.p0[0], y1, ax.p0[2]], rr), c, 'structure', st(lit));
      const th = rotorAngle(p, t) * (1 + i * 1.6);
      s += pathEl(K.arcPts(0, 0, 1, 0, 0, 1).length ? [scr(c, [ax.p0[0] + rr * .7 * Math.sin(th), y0 + .01, ax.p0[2] + rr * .7 * Math.cos(th)]), scr(c, [ax.p0[0], y0 + .01, ax.p0[2]])] : [], col('structure', 'stroke'), 1.4 * SW, { op: .7 });
    }
    return s;
  }
  function propDraw(p: any, c: Cam, ws: WS) {
    const s0 = S.get(p.id)!.pts(rest), a = s0[0], b = s0[7], lit = ws.lit.has(p.id);
    let s = K.em(p.form === 'cyl' ? K.cylAxis([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2]], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, b[2]], (b[0] - a[0]) / 2) : K.box(a[0], a[1], a[2], b[0] - a[0], b[1] - a[1], b[2] - a[2], { top: 'face' }), c, roleOf(p), st(lit));
    if (p.form === 'box') for (let i = 1; i < 4; i++) { const y = lerp(a[1], b[1], i / 4); s += pathEl([scr(c, [b[0] + .01, y, a[2] + .1]), scr(c, [b[0] + .01, y, b[2] - .1])], col(roleOf(p), 'stroke'), 1.2 * SW); }
    return s;
  }
  function cableDraw(p: any, c: Cam, t: number, x: X, ws: WS) {
    const G = PG.get(p.id)!, pts = G.pts3!(x).map(q => scr(c, q));
    const f = phenOn(p.id, 'current')[0], on = f?.ch ? nrm(f.ch, x) : REST, lit = ws.lit.has(p.id) || on > .5;
    let s = K.conductor(pts, 4.2, { role: 'power', lit, op: 1 });
    // the dashes take the first colour keeping 3:1 on the conductor's fill
    const fill = col(lit ? 'power' : 'structure', 'mid'), dc = pick([K.markOn('power', fill), col('power', 'stroke'), col('structure', 'stroke'), page().ink], [fill], 3.2);
    if (f) s += K.current(pts, (SPIN['flow:' + p.id] || (() => t))(t), { op: Math.max(REST, on), role: 'power', w: 2.6, dash: [9, 8], color: dc, on: fill });
    return s;
  }
  /* ---- the air through a rotor: stream lines, slowing and widening behind it ---- */
  function airStream(f: Phen, c: Cam, t: number, x: X, ws: WS) {
    const p: any = P.get(f.part)!, ax = AX.get(p.id)!, C = ax.p0, R = m(p.radius), on = f.ch ? nrm(f.ch, x) : REST;
    const liveOn = (ws.lit.has(f.part) || ws.lit.has('air:' + f.part)) && !ws.magOn;
    const ph = (SPIN['flow:' + f.part] || ((tt: number) => tt * 8))(t);
    let s = '';
    const lines = [[.95, 40], [.75, 130], [.9, 220], [.6, 300], [.85, 0]];
    lines.forEach(([rf, ang], i) => {
      const a = ang * D2R, off = (k: number) => R * rf * (1 + .28 * clamp((k - .45) / .4)), pts: V3[] = [];
      for (let k = 0; k <= 1.0001; k += .05) { const v = C[1] + R * 1.4 - k * R * 3.0; pts.push([C[0] + off(k) * Math.cos(a), v, C[2] + off(k) * Math.sin(a)]); }
      s += K.stream(c, pts, ph + i * 17, { role: 'air', op: Math.max(.35, on * (liveOn ? 1 : .6)), live: liveOn, n: 3, len: R * .18 });
    });
    // the air is not a moving region (the wind reference declares none): its thin comets may pass behind a caption
    return s;
  }
  function phenDraw(c: Cam, t: number, x: X, ws: WS, level: string) {
    let s = '';
    for (const f of spec.phen) {
      const hl = S.get(f.part)!.level || ''; if (hl !== level && !(hl && isInside(level, hl))) continue;
      if (f.kind === 'jet') s += jet(f, c, t);
      else if (f.kind === 'plume' && P.get(f.part)?.kind === 'mouth') s += plume(f, c, t);
      else if (f.kind === 'stream' && P.get(f.part)!.kind === 'rotor') s += airStream(f, c, t, x, ws);
    }
    return s;
  }
  const LEVELS = new Set(Object.values(spec.shots).map(sh => sh.level).filter(Boolean) as string[]);
  function draw(v: View, t: number) {
    const c = v.cam, ws: WS = v.ws, x = xAt(t);
    K.setLOD(c.k);
    let s = '';
    for (const [, g] of SG) {
      if (LEVELS.has(g.id) && ws.level !== g.id) continue;   // a stage that is a shot's level is drawn only there
      if (g.sea) s += drawSea(g, c, t, x, ws);
      else if (g.flat && spec.parts.some(q => q.kind === 'field' && q.around === g.id)) s += drawSky(g, c, t, x, ws);
      else if (g.flat) s += K.em(K.stage(g.U0, g.V0, g.U1, g.V1, g.D, g.strata ? [.3, .65].slice(0, g.strata) : []), c, 'ground');
      else s += drawDome(g, c, t, x, ws);
    }
    if (planet && (ws.level === '' || ws.level === planet.id)) s += drawSpace(c, t, x, ws);
    // machines, back to front: towers, cables on the outside, housings (open at their level), what is inside, rotors
    const lvl = ws.level;
    for (const p of spec.parts) if (p.kind === 'shaft' && !p.in) s += shaftDraw(p, c, t, ws);
    for (const p of spec.parts) if (p.kind === 'pipe' && !PG.get(p.id)!.section && !p.in && lvl === '') s += cableDraw(p, c, t, x, { ...ws, lit: ws.lit });
    for (const p of spec.parts) if (p.kind === 'chamber' && p.on) {
      s += housing(p, c, t, ws);
      if (lvl === p.id || isInside(lvl, p.id)) {
        const inside = spec.parts.filter(q => (q as any).in === p.id).sort((a, b) => K.depth(S.get(a.id)!.anchor('centre', x)) - K.depth(S.get(b.id)!.anchor('centre', x)));
        for (const q of spec.parts) if (q.kind === 'pipe' && (q.in === p.id || S.get(q.id)!.level === p.id)) s += cableDraw(q, c, t, x, ws);
        for (const q of inside) {
          if (q.kind === 'shaft') s += shaftDraw(q, c, t, ws);
          else if (q.kind === 'gear') s += gearDraw(q, c, t, x, ws, ws.open[q.id] ?? 0);
          else if (q.kind === 'rotor') s += drum(q, c, t, x, ws);
          else if (q.kind === 'prop') s += propDraw(q, c, ws);
        }
      }
    }
    for (const p of spec.parts) if (p.kind === 'rotor' && p.form === 'blades') s += blades(p, c, t, x, ws.lit.has(p.id), lvl === '' ? 1 : .05);
    s += phenDraw(c, t, x, ws, lvl);
    // the beat's action: the subject itself moving
    for (const a of ACT) if (t >= a.a - .05 && t <= a.b + .05) K.action(a.part, c, S.get(a.part)!.pts(x).concat(S.get(a.part)!.pts(rest)));
    return s;
  }

  /* ================= overlays: the dial, the magnifier, labels ================= */
  function dialAt(c: Cam, t: number, ins: any, big = false) {
    const q = S.get(ins.id)!.anchor('top', xAt(t)), p = scr(c, q), R = big ? A(66, 76) : A(50, 58);
    return { p, R, ctr: [p[0], p[1] - R - 10] as [number, number] };
  }
  function dial(c: Cam, t: number, ins: any, op: number, lit: boolean, big: boolean) {
    if (op <= .003) return { svg: '', ctr: [0, 0] as [number, number], R: 0, scale: [0, 0] as [number, number] };
    const PGt = page(), { p, R, ctr } = dialAt(c, t, ins, big), x = xAt(t);
    const ang = (v: number) => (-90 - 60 * v) * Math.PI / 180, pt = (a: number, r: number) => [ctr[0] + r * Math.cos(a), ctr[1] + r * Math.sin(a)];
    const needle = lit ? live('structure') : PGt.ink, ncol = K.contrast(needle, PGt.surface) >= 3.4 ? needle : PGt.ink;
    let s = `<g opacity="${op.toFixed(3)}">`;
    s += pathEl([p, [ctr[0], ctr[1] + R]], PGt.muted, 1.6);
    s += `<circle cx="${f1(ctr[0])}" cy="${f1(ctr[1])}" r="${f1(R)}" fill="${PGt.surface}" stroke="${accent('structure')}" stroke-width="2"/>`;
    s += pathEl(K.arcPts(ctr[0], ctr[1], R * .78, ang(1.05), ang(-.35), 32), PGt.muted, 1.6);
    for (let i = -1; i <= 4; i++) { const a = ang(i / 4), w = i === 0 ? 2.6 : 1.4; s += pathEl([pt(a, R * .66), pt(a, R * (i === 0 ? .92 : .86))], i === 0 ? PGt.ink : PGt.muted, w); }
    const a = ang(clamp(nrm(ins.dial, x), -.2, 1.05));
    s += pathEl([ctr, pt(a, R * .8)], ncol, 3.2) + `<circle cx="${f1(ctr[0])}" cy="${f1(ctr[1])}" r="4.5" fill="${ncol}"/>`;
    s += `</g>`;
    K.mark('dial-needle', ncol, op, PGt.surface);
    K.keepClear('dial', [[ctr[0] - R, ctr[1] - R], [ctr[0] + R, ctr[1] + R]], op, 2);
    return { svg: s, ctr, R, scale: pt(ang(.5), R * .78) as [number, number] };
  }
  function meter(c: Cam, t: number, ins: any, op: number) {
    if (op <= .003) return { svg: '', top: [0, 0], bot: [0, 0] };
    const PGt = page(), x = xAt(t), lv = clamp(nrm(ins.dial, x)), mx = A(1190, 820), my = A(440, 1440), mh = A(250, 300), mw = A(42, 46), lvC = live('air');
    const tick = (k: number) => `<path d="M${f1(mx - 8)} ${f1(my - mh * k)}H${f1(mx + mw + 8)}" stroke="${PGt.muted}" stroke-width="1.6"/>`;
    const svg = `<g opacity="${op.toFixed(3)}"><rect x="${f1(mx)}" y="${f1(my - mh)}" width="${mw}" height="${mh}" rx="3" fill="${PGt.surface}" stroke="${PGt.muted}" stroke-width="1.6"/>` +
      `<rect x="${f1(mx + 5)}" y="${f1(my - 5 - (mh - 10) * lv)}" width="${mw - 10}" height="${f1((mh - 10) * lv)}" rx="2" fill="${lvC}"/>` + tick(1 / 8) + tick(1) + `</g>`;
    K.mark('meter', lvC, op, PGt.surface);
    return { svg, top: [mx + mw + 20, my - mh], bot: [mx + mw + 20, my - mh / 8] };
  }
  /** the magnifier per aspect: a parcel in a pipe (lava's bubble), or a blade's true section (wind's, larger: it holds
   *  a velocity triangle and its four names) */
  const BUB = (part?: string) => (part && P.get(part)?.kind === 'body' ? atomBub(part, false) : part && P.get(part)?.kind === 'rotor' ? A({ c: [1420, 428], r: 255 }, { c: [560, 1000], r: 320 }) : A({ c: [1230, 380], r: 210 }, { c: [690, 1010], r: 200 }));
  /** the magnifier's content: a parcel of magma in a pipe (gas dissolved, bubbles, foam), or a blade's true section */
  const SITES = (() => { const r = K.rng(5), out: { x: number; y: number; n: number; g: number; dot: boolean }[] = []; for (let i = 0; i < 90; i++) out.push({ x: r() * 2 - 1, y: r() * 2 - 1, n: r() * .85, g: r(), dot: i >= 44 }); return out; })();
  function magmaIn(C: number[], R: number, t: number, f: Phen) {
    const x = xAt(t), g = f.ch ? x[f.ch] : 0, ph = (SPIN['rise:' + f.part] || ((tt: number) => tt * .03))(t), mag = MAG(), out = onMag(), gas = page().surface;
    let s = `<circle cx="${f1(C[0])}" cy="${f1(C[1])}" r="${f1(R + 2)}" fill="${mag}"/>`;
    const pos = (q: { x: number; y: number }, j: number) => { const y = ((q.y + 1 - ph * 2) % 2 + 2) % 2 - 1; return [C[0] + R * (q.x + .015 * Math.sin(t * 3 + j)), C[1] + R * (y + .015 * Math.cos(t * 2.6 + j * 1.7))]; };
    const dop = clamp(1 - g * 1.2);
    if (dop > .01) SITES.forEach((q, j) => { const p = pos(q, j); s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(R * .013 + 1.3)}" fill="${out}"${K.opAttr(dop)}/>`; });
    const bs: { p: number[]; r: number }[] = [];
    SITES.forEach((q, j) => { if (q.dot) return; const born = clamp((g - q.n) * 3), grow = clamp(g - 1), r = R * (born * (.055 + .03 * q.g) + grow * (.06 + .08 * q.g)); if (r > .5) bs.push({ p: pos(q, j), r }); });
    if (bs.length) { s += bs.map(b => `<circle cx="${f1(b.p[0])}" cy="${f1(b.p[1])}" r="${f1(b.r + 1.6)}" fill="${out}"/>`).join(''); s += bs.map(b => `<circle cx="${f1(b.p[0])}" cy="${f1(b.p[1])}" r="${f1(Math.max(.2, b.r - 1.2))}" fill="${gas}"/>`).join(''); }
    K.mark('gas', out, 1, mag);
    return s;
  }
  /** a blade's true section (A-A): the airfoil, the wind, the headwind of its own motion, the apparent wind, lift */
  function bladeSection(C: number[], R: number, t: number, op: number) {
    const PGt = page(), cD = live('structure'), cA = live('air'), sc = R / 210;
    const L = 250 * sc, th = 8 * D2R, cd = [-Math.cos(th), Math.sin(th)], cn = [Math.sin(th), Math.cos(th)];
    const yt = (u: number) => 1.05 * (.2969 * Math.sqrt(u) - .126 * u - .3516 * u * u + .2843 * u ** 3 - .1015 * u ** 4) * .5;
    const at = (u: number, y: number) => [C[0] + 40 * sc + (u - .35) * L * cd[0] * -1 + y * L * cn[0] * -1, C[1] + (u - .35) * L * cd[1] * -1 + y * L * cn[1] * -1];
    const up: number[][] = [], lo: number[][] = []; for (let i = 0; i <= 24; i++) { const u = (1 - Math.cos(Math.PI * i / 24)) / 2; up.push(at(u, yt(u) + .03 * Math.sin(Math.PI * u))); lo.unshift(at(u, -yt(u) + .03 * Math.sin(Math.PI * u))); }
    let s = `<path d="${K.pth(up.concat(lo), true)}" fill="${col('structure', 'mid')}" stroke="${col('structure', 'stroke')}" stroke-width="2"/>`;
    const P0 = [C[0] - 120 * sc, C[1] + 60 * sc], arr = (a: number[], b: number[], cc: string) => pathEl([a, b], cc, 3.2) + K.arrowHead(b, a, cc, 16);
    const wind = [P0[0], P0[1] - 130 * sc], head = [P0[0] + 150 * sc, P0[1] - 130 * sc];
    s += arr([P0[0], P0[1]], wind, cA);
    s += arr(head, [head[0] - 150 * sc, head[1]], cA);
    s += arr([head[0], head[1] + 0], [P0[0] - 0, P0[1] - 0], PGt.muted);
    const lc = [C[0] + 30 * sc, C[1] - 10 * sc], lt = [lc[0] - 60 * sc, lc[1] - 150 * sc];
    s += arr(lc, lt, cD);
    K.mark('section-arrows', cA, op, PGt.surface); K.mark('lift', cD, op, PGt.surface);
    K.keepClear('lift-head', [lt], op, 12);
    // where each quantity is named, inside the bubble beside its arrow: wind (left of it), headwind (above it), the
    // apparent wind (below its middle), lift (right of its head)
    const notes: { p: number[]; anchor: 'start' | 'middle' | 'end' }[] = [
      { p: [P0[0] + 12, P0[1] - 100 * sc], anchor: 'start' }, { p: [head[0] - 75 * sc, head[1] - 16], anchor: 'middle' },
      { p: [(head[0] + P0[0]) / 2 + 22, (head[1] + P0[1]) / 2 + 30], anchor: 'start' }, { p: [lt[0] + 14, lt[1] + 6], anchor: 'start' }];
    return { svg: s, pts: [wind, [head[0] - 75 * sc, head[1]], [(head[0] + P0[0]) / 2, (head[1] + P0[1]) / 2], lt], notes };
  }
  function magnifier(b: Clock, t: number, c: Cam, part: string, t0: number, leave: number, tagId: string | undefined) {
    const B = BUB(part), x = xAt(t), f = phenOn(part, 'bubbles')[0], pk = P.get(part)!;
    let srcW: V3, inner: () => string, pts: number[][] = [], notes: { p: number[]; anchor: 'start' | 'middle' | 'end' }[] = [];
    if (pk.kind === 'body') { srcW = S.get(part)!.anchor('centre', x); inner = () => atomIn(pk, B.c, B.r, t, x); pts = [atomPt(pk, B.c, B.r, x)]; }
    else if (pk.kind === 'pipe') {
      const k = f?.pos ? clamp(nrm(f.pos, x)) : .5, G = PG.get(part)!; srcW = G.cl(lerp(.08, .92, k), x); inner = () => (f ? magmaIn(B.c, B.r, t, f) : '');
      // labels on the magnified part start inside the bubble (on the parcel), never on the pipe the cone leaves
      pts = [[.1, .25], [.2, .1], [-.15, .3]].map(([a, bb]) => [B.c[0] + B.r * a, B.c[1] + B.r * bb]);
    }
    else if (BODY_KINDS.has(pk.kind)) { srcW = S.get(part)!.anchor('centre', x); inner = () => ''; pts = [B.c]; }   // a family preview's stand-in
    else { const S0 = S.get(part)!; srcW = S0.anchor('rim', x); const sec = bladeSection(B.c, B.r, t, 1 - leave); pts = sec.pts; notes = sec.notes; inner = () => sec.svg; }
    const src = scr(c, srcW);
    const tp = A([B.c[0] + B.r + 16, B.c[1] - B.r * .62], [B.c[0] + B.r * .9, B.c[1] - B.r * .95]);
    const chip = tagId && b.items[tagId] ? K.tagItem(b, tagId, t, tp[0], tp[1], A('start', 'middle') as any) : '';
    return { svg: K.bubble({ src, r1: 20, c: B.c, r2: B.r, acc: accent(b.acc), inner }, t - t0, leave) + chip, pts, notes };
  }

  /* ================= shots: solved per aspect inside the safe box ================= */
  const RECT: Record<string, { h: [number, number, number, number]; v: [number, number, number, number] }> = {
    'caption-side': { h: [.1, .14, .56, .8], v: [.25, .42, .98, .72] },
    // a caption plate beside the subject in 16:9 and a band above it in 9:16, the subject kept left of the platform's
    // buttons: as wide as the frame allows between the safe edge and the plate
    'band-top': { h: [.06, .14, .575, .8], v: [.1, .42, .86, .72] },
    magnifier: { h: [.05, .2, .44, .8], v: [.03, .45, .46, .76] },
  };
  const ranged = (): X[] => { const lo: X = { ...rest }, hi: X = { ...rest }; for (const k in CH) { lo[k] = CH[k].min; hi[k] = CH[k].max; } return [rest, lo, hi]; };
  const shotCam = (id: string) => () => {
    const sh = spec.shots[id], pts: V3[] = [];
    for (const xx of ranged()) for (const f of sh.frame) { const s0 = S.get(typeof f === 'string' ? f : f.part)!; if (typeof f === 'string') pts.push(...s0.pts(xx)); else pts.push(s0.anchor(f.at ?? 'centre', xx)); }
    const R = RECT[sh.room];
    return K.shotFit(pts, R.h, R.v, { pad: 8, kMax: Array.isArray(sh.kMax) ? A(sh.kMax[0], sh.kMax[1]) : sh.kMax });
  };

  /* ================= beats ================= */
  const lib = spec.beats, bIdx = new Map(lib.map((b, i) => [b.id, i]));
  const worldTagsFor = (bid: string) => (spec.tags || []).filter(tg => (bIdx.get(bid) ?? 1e9) >= (bIdx.get(tg.from) ?? 1e9));
  const itemsOf = (b: Beat | null, bid: string): ItemDef[] => {
    const its: ItemDef[] = worldTagsFor(bid).map(tg => ({ id: tg.id, text: tg.text, phase: 'reveal', at: .3, until: 'keep' }));
    if (!b) return its;
    // the kit schedules a beat's items one at a time in list order: tags, labels and notes are merged by their earliest
    // time (t; the kit's default when absent), reveal-phase items first, so the order on screen is the order of their t
    const mine: (ItemDef & { k: number })[] = [];
    (b.tags || []).forEach(tg => mine.push({ id: tg.id, text: tg.text, phase: tg.phase ?? 'reveal', ...(tg.t !== undefined ? { at: tg.t } : {}), ...(tg.until ? { until: tg.until } : {}), k: 0 }));
    (b.labels || []).forEach(l => mine.push({ id: l.id, text: l.text, ...(l.t !== undefined ? { at: l.t } : {}), ...(l.until ? { until: l.until } : {}), k: 0 }));
    (b.notes || []).forEach(n => mine.push({ id: n.id, text: n.text, ...(n.t !== undefined ? { at: n.t } : {}), ...(n.until ? { until: n.until } : {}), k: 0 }));
    mine.forEach((it, i) => { it.k = (it.phase === 'reveal' ? 0 : 1e3) + (it.at ?? (it.phase === 'reveal' ? .6 : 0)) + i * 1e-6; });
    mine.sort((a, c) => a.k - c.k).forEach(({ k, ...it }) => { void k; its.push(it); });
    return its;
  };
  const accOf = (b: Beat): Role => (b.acc as Role) || S.get(b.caption.part)!.role;
  const levelOfShot = (sid: string) => spec.shots[sid].level ?? '';
  const P_ = (c: Cam, q: V3) => scr(c, q) as [number, number];
  /** a beat's world state at t: its level, lit parts, open sections, the rest line, the magnifier */
  function wsOf(B: Beat | null, b: Clock, t: number, sid: string): WS {
    const lit = new Set<string>();
    if (B && b.capUp(t)) (B.lit || []).forEach(p => lit.add(p));
    // a label lights its part from its time until the next label's (one subject at a time)
    if (B?.labels?.length && t < b.readEnd) { const ls = B.labels.filter(l => b.items[l.id]); ls.forEach((l, i) => { const a0 = b.at(l.id) - .4, a1 = i + 1 < ls.length ? b.at(ls[i + 1].id) - .4 : b.readEnd; if (t > a0 && t < a1) lit.add(l.part); }); }
    const open: Record<string, number> = {};
    for (const [gid] of SG) open[gid] = sectionOpen(gid, b, t);
    if (B?.reveal?.explode) open[B.reveal.explode] = b.reveal(t) * (1 - b.unreveal(t, .8));
    const flow = B ? b.live(t, .4, .1) : REST;
    // the parts a beat lights run live: at rest strength (REST) elsewhere, ramping to full as the camera settles
    const lv: Record<string, number> = {}; (B?.lit || []).forEach(p => { lv[p] = REST + (1 - REST) * b.live(t); });
    // a note on a sea's level shows the other end's level as a dashed line while it is read
    const rn = (B?.notes || []).find(n => SG.get(n.part)?.sea && n.form !== 'note' && b.items[n.id]);
    const ref = rn ? { op: seg(t, b.at(rn.id) - 1, b.at(rn.id) - .5) * (1 - seg(t, b.readEnd, b.readEnd + .5)), east: rn.at !== 'right' && rn.at !== 'end' } : undefined;
    return { level: levelOfShot(sid), lit, open, rest: restOf(b, t), flow, magOn: !!B?.reveal?.magnify, live: lv, ...(ref ? { ref } : {}) };
  }
  // sections: closed before the beat that opens them (in this cut), opening during it, open after
  let OPENER: Record<string, number> = {};
  const sectionOpen = (gid: string, b: Clock, t: number) => {
    const at = OPENER[gid]; if (at === undefined) return 1;
    const i = (b as any).__i as number; if (i < at) return 0; if (i > at) return 1;
    return b.reveal(t);
  };
  // the swell's rest line: in beats that move the ground or read its gauge, fading in at the start
  const restBeats = new Set(lib.filter(B => (B.drive || []).some(d => [...SG.values()].some(g => g.swCh === d.ch)) || spec.shots[B.shot].frame.some(f => P.get(typeof f === 'string' ? f : f.part)?.kind === 'instrument')).map(B => B.id));
  if (spec.hold.drive?.some(d => [...SG.values()].some(g => g.swCh === d.ch)) || spec.shots[spec.hold.shot].frame.some(f => P.get(typeof f === 'string' ? f : f.part)?.kind === 'instrument')) restBeats.add('hold');
  const restOf = (b: Clock, t: number) => {
    if (!restBeats.has(b.id)) return 0;
    const inn = b.prev && restBeats.has(b.prev.id) ? 1 : seg(t, b.a, b.a + .8);
    return inn * (b.next && !restBeats.has(b.next.id) ? 1 - seg(t, b.b - .6, b.b) : 1);
  };
  /** label plates: beside their parts, away from the caption (16:9: left; 9:16: toward the middle), stacked */
  /** where each part's label plate sits this frame: a quantity on a labelled part goes under its name */
  let PLATE: Record<string, { at: number[]; anchor: 'start' | 'middle' | 'end' }> = {};
  const TAGGED = (text: string) => ['SCHEMATIC', 'NOT TO SCALE', 'TIME-LAPSE', 'SLOWED', 'EXAGGERATED', 'MAGNIFIED', 'SECTION'].some(k => text.toUpperCase().includes(k));
  function labelsOf(B: Beat, b: Clock, t: number, c: Cam, x: X, magPts: number[][], magPart: string | undefined, dials: Record<string, [number, number]>, magNotes: { p: number[]; anchor: 'start' | 'middle' | 'end' }[] = [], capX?: number, capAt?: K.CapPlaceLike) {
    let s = '';
    PLATE = {};
    const used: number[][] = [], plates: number[][] = [], h = 22 * K.FR.TS + 10;
    const free = (y: number) => { let yy = y; for (let k = 0; k < 8; k++) { if (!used.some(u => Math.abs(u[1] - yy) < h)) break; yy += h; } return yy; };
    let mi = 0;
    for (const l of B.labels || []) {
      if (!b.items[l.id]) continue;
      // a label on an instrument with a dial on screen names its scale: the leader starts at the needle's arc
      if (dials[l.part]) { const sp = dials[l.part]; s += K.label(b, l.id, t, sp, [sp[0] - A(120, 70), sp[1] - A(90, 120)], 'end'); continue; }
      if (magPart && l.part === magPart && magNotes.length) { const nn = magNotes[mi++ % magNotes.length]; s += K.noteItem(b, l.id, t, nn.p[0], nn.p[1], nn.anchor); continue; }
      if (magPart && l.part === magPart && magPts.length && P.get(magPart)?.kind === 'body') {
        // a label on a magnified atom: above its bubble, on a vertical leader from the electron it names
        const p = magPts[0], Q = atomBub(magPart, false), to: [number, number] = [p[0] - 20, Q.c[1] - Q.r - A(34, 44)]; PLATE[l.part] = { at: to, anchor: 'middle' };
        s += K.label(b, l.id, t, p, to, 'middle'); continue;
      }
      if (magPart && l.part === magPart && magPts.length) {
        const p = magPts[mi++ % magPts.length], Bb = BUB(magPart);
        const to = A([Bb.c[0] + Bb.r + 46, p[1]], [Bb.c[0] + Bb.r * .45, Bb.c[1] + Bb.r + 84 + 60 * (mi - 1)]);
        const yy = free(to[1]); used.push([to[0], yy]);
        s += K.label(b, l.id, t, p, [to[0], yy], A('start', 'middle') as any);
        continue;
      }
      // a plate stays where it appeared; its leader follows the part (a wave sliding along its layer)
      const from = P_(c, S.get(l.part)!.anchor(l.at ?? 'left', x)), pin = P_(c, S.get(l.part)!.anchor(l.at ?? 'left', xAt(Math.min(t, b.at(l.id)))));
      const T = l.text.toUpperCase(), w = K.monoWidth(T, 11 * K.FR.TS, 11 * K.FR.TS * .08) + 18 * K.FR.TS, L = A(140, 90), sf = K.FR.safe;
      let to: [number, number], side: number;
      if (K.FR.vertical && spec.shots[B.shot].room === 'band-top') {
        // 9:16 under a caption band: the plate hangs on a vertical leader under its subject, down to the honesty tags
        // stacked up from the safe floor (one plate higher when that place is taken), or above its subject; a label's
        // side ('up') is the first choice here, not the only one. Its x stays inside the safe area left of the buttons.
        // A place is taken when the plate would sit on the caption's own leader (from the band down to its anchor), on
        // another plate, or on another subject: a compact part the beat frames or lights, or a body drawn in this view
        // of space. When every place is taken, the plate takes the one it covers least of
        const cx = capX ?? -1e3, cy = capAt?.anchor[1] ?? -1e3, hh = h / 2, lo = sf.x0 + w / 2 + 4, hi = 950 - w / 2 - 4, rise = pin[1] - 130;
        const floor = 1457 - 60 * itemsOf(B, b.id).filter(it => b.items[it.id] && TAGGED(it.text)).length, down = free(pin[1] + 230), room = (y: number) => y - pin[1] >= 120;
        const downs = [down <= floor ? down : NaN, room(floor) ? floor : NaN, room(floor - h) ? floor - h : NaN].filter(Number.isFinite), ys = l.side === 'up' ? [rise, ...downs] : [...downs, rise];
        const lvl = levelOfShot(B.shot), inSpace = (q: Part) => q.kind === 'body' && !!planet && (q.id === planet.id ? lvl === '' || lvl === planet.id : lvl === '' && (q.at === planet.id || (!!q.pos && (phenOn(q.id, 'plume')[0]?.ch ? x[phenOn(q.id, 'plume')[0].ch!] > .003 : true))));
        const others = [...new Set([...spec.shots[B.shot].frame.map(f => (typeof f === 'string' ? f : f.part)), ...(B.lit || []), ...spec.parts.filter(inSpace).map(q => q.id)])]
          .filter(id => id !== l.part && COMPACT.has(P.get(id)!.kind) && !((P.get(id) as any).form === 'ridge'));
        // a part's screen box: the 8 corners of its points' world box, projected (two opposite corners of a globe's box
        // can project to one spot)
        const boxes = plates.concat(others.map(id => { const w3 = S.get(id)!.pts(x), lo3 = [0, 1, 2].map(k => Math.min(...w3.map(v => v[k]))) as V3, hi3 = [0, 1, 2].map(k => Math.max(...w3.map(v => v[k]))) as V3, q = boxPts(lo3, hi3).map(v => P_(c, v));
          return [Math.min(...q.map(v => v[0])), Math.min(...q.map(v => v[1])), Math.max(...q.map(v => v[0])), Math.max(...q.map(v => v[1]))]; }));
        const onLeader = (xx: number, yy: number) => Math.abs(xx - cx) < w / 2 + 14 && yy - hh < cy + 16;
        // the area a plate covers of the boxes (1 px in from each edge, so plates stacked flush do not overlap)
        const cover = (xx: number, yy: number) => boxes.reduce((a, bx) => a + Math.max(0, Math.min(xx + w / 2, bx[2] - 1) - Math.max(xx - w / 2, bx[0] + 1)) * Math.max(0, Math.min(yy + hh, bx[3] - 1) - Math.max(yy - hh, bx[1] + 1)), 0);
        const cands = ys.flatMap(yy => [clamp(pin[0], lo, hi), cx - w / 2 - 18, cx + w / 2 + 18, lo, hi].filter(xx => xx >= lo - .5 && xx <= hi + .5).map(xx => [xx, yy] as [number, number])), free2 = cands.filter(([xx, yy]) => !onLeader(xx, yy));
        to = free2.find(([xx, yy]) => cover(xx, yy) <= 0) ?? free2.slice().sort((a, b2) => cover(a[0], a[1]) - cover(b2[0], b2[1]))[0] ?? cands[0];
        used.push(to); plates.push([to[0] - w / 2, to[1] - hh, to[0] + w / 2, to[1] + hh]); PLATE[l.part] = { at: to, anchor: 'middle' };
        s += K.label(b, l.id, t, from, to, 'middle'); continue;
      }
      if (l.side === 'up' || l.side === 'down') {
        let dir = l.side === 'up' ? -1 : 1; const capY = capAt?.side === 'right' ? capAt.anchor[1] : null;
        if (capY !== null && Math.abs(pin[1] + dir * A(150, 230) - capY) < 40 && pin[0] + w / 2 > capAt!.anchor[0]) dir = -dir;   // clear of the caption's leader
        const yy = free(pin[1] + dir * A(150, 230)); to = [pin[0], yy]; used.push(to); PLATE[l.part] = { at: to, anchor: 'middle' }; s += K.label(b, l.id, t, from, to, 'middle'); continue; }
      if (K.FR.vertical) {
        // 9:16: a column of plates ending at x 440 left of the subject (the world sits right of it), or starting at
        // x 640 right of a subject on the left
        side = pin[0] > 470 ? -1 : 1; to = [side < 0 ? 440 : Math.max(640, pin[0] + L), pin[1]];
      } else {
        side = l.at === 'left' ? -1 : l.at === 'right' || l.at === 'rim' || l.at === 'end' ? 1 : -1;
        if (side > 0 && pin[0] + L + w > 1110) side = -1;
        // no room on the left at the full leader: a short leader up and to the left, as a hand-placed plate would sit
        if (side < 0 && pin[0] - L - w < sf.x0 + 4 && pin[0] - 60 - w >= sf.x0 + 4) { const yy = free(pin[1] - 70); used.push([pin[0] - 60, yy]); PLATE[l.part] = { at: [pin[0] - 60, yy], anchor: 'end' }; s += K.label(b, l.id, t, from, [pin[0] - 60, yy], 'end'); continue; }
        if (side < 0 && pin[0] - L - w < sf.x0 + 4) side = 1;
        to = [pin[0] + side * L, pin[1]];
      }
      const yy = free(to[1]); used.push([to[0], yy]); PLATE[l.part] = { at: [to[0], yy], anchor: side < 0 ? 'end' : 'start' };
      s += K.label(b, l.id, t, from, [to[0], yy], side < 0 ? 'end' : 'start');
    }
    return s;
  }
  function notesOf(B: Beat, b: Clock, t: number, c: Cam, x: X, met?: { top: number[]; bot: number[] }) {
    let s = '';
    (B.notes || []).forEach((n, i) => {
      if (!b.items[n.id]) return;
      const s0 = S.get(n.part)!;
      const jt = P.get(n.part)?.kind === 'mouth' ? phenOn(n.part, 'jet')[0] : undefined;
      const sg = SG.get(n.part)?.sea ? SG.get(n.part)! : P.get(n.part)?.kind === 'layer' && SG.get((P.get(n.part) as any).in)?.sea ? SG.get((P.get(n.part) as any).in)! : null;
      if (sg && n.form === 'dim') {
        // on a sea: the drop between its two ends' levels (at an end), or a layer's thickness near an end
        const end = n.at === 'right' ? 1 : -1, u = end > 0 ? sg.U1 - 3 : sg.U0 + 3, ly = P.get(n.part)?.kind === 'layer' ? P.get(n.part) as any : null;
        const a: V3 = ly ? [u, sg.V1 + .02, zSea(sg, u, x)] : [sg.U0 - 1.2, sg.V1 + 1.2, zSea(sg, sg.U1, x)], e: V3 = ly ? [u, sg.V1 + .02, zBed(ly, sg, u, x)] : [a[0], a[1], zSea(sg, sg.U0, x)];
        const inside = (ly && end < 0) || P_(c, a)[0] - 14 - K.monoWidth(n.text, 11 * K.FR.TS) < K.FR.safe.x0 + 4;   // the words go inside when the safe edge is near
        s += K.dimItem(b, n.id, t, a, e, [1, -1, 0], c, inside ? { anchor: 'start', lx: 14, ly: 7 } : { anchor: 'end', lx: ly ? -20 : -14, ly: 7 });
      } else if (n.form === 'dim' && P.get(n.part)?.kind === 'field' && !(P.get(n.part) as any).dir && P.get((P.get(n.part) as any).around)?.kind === 'body') {
        // a magnetopause's stand-off: from the planet's centre to the nose, under them
        const zd = A(-9.6, -9); s += K.dimItem(b, n.id, t, PL(0, zd), PL(r0Of(x), zd), [0, 0, 1], c, { ly: 34 });
      } else if (n.form === 'dim' && P.get(n.part)?.kind === 'field' && SG.get((P.get(n.part) as any).around)) {
        // a curtain's height: up the ruler at its west end, to its lowest edge (to the nearest 100 km)
        const g = SG.get((P.get(n.part) as any).around)!, a = rulerOf(g); s += K.dimItem(b, n.id, t, a, K.add(a, [0, 0, 100]), [1, -1, 0], c, { anchor: 'end', lx: -18, ly: 8 });
      } else if (n.form === 'note') {
        const p = P_(c, s0.anchor(n.at ?? 'centre', x)); s += K.noteItem(b, n.id, t, p[0], p[1] + A(40, 44) * (n.at === 'start' ? 1 : -.3), 'middle');
      } else if (n.form === 'dim' && jt) {
        // a jet's height: a dimension beside the column, from the vent floor to the jet's full height (to scale)
        const g = SG.get(stageOf(n.part)!.id)!, r = m((P.get(n.part) as any).radius), zf = zFloor(g, x), HF = m(jt.size ?? 200);
        const a: V3 = A([g.cu - 2.2 * r, 1.7 * r, zf] as V3, [g.cu - 1.5 * r, r, zf] as V3), e: V3 = [a[0], a[1], zf + HF];
        s += K.dimItem(b, n.id, t, a, e, [1, -1, 0], c, { anchor: 'end', lx: -16, ly: 7 });
      } else if (n.form === 'dim' && P.get(n.part)?.kind === 'rotor' && AX.has(n.part)) {
        const C = AX.get(n.part)!.p0, R = m((P.get(n.part) as any).radius) * .68, a: V3 = [C[0] - R, C[1] + R, 0], e: V3 = [C[0] - R, C[1] + R, C[2]];
        s += K.dimItem(b, n.id, t, a, e, [1, 0, 0], c, A({ anchor: 'start' as const, lx: 18, ly: 8 }, { anchor: 'end' as const, lx: -18, ly: 8 }));
      } else if (n.form === 'dim') {
        const bx = s0.pts(x), lo = bx.reduce((a, q) => [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.min(a[2], q[2])] as V3, [1e9, 1e9, 1e9] as V3), hi = bx.reduce((a, q) => [Math.max(a[0], q[0]), Math.max(a[1], q[1]), Math.max(a[2], q[2])] as V3, [-1e9, -1e9, -1e9] as V3);
        const ax = n.axis ?? 'w', span = (hi[0] - lo[0]) + (hi[1] - lo[1]);
        const a: V3 = ax === 'w' ? [lo[0] - .25 * span - .6, hi[1] + .25 * span + .3, lo[2]] : ax === 'u' ? [lo[0], hi[1], lo[2] - .2] : [hi[0], lo[1], lo[2] - .2];
        const e: V3 = ax === 'w' ? [a[0], a[1], hi[2]] : ax === 'u' ? [hi[0], hi[1], lo[2] - .2] : [hi[0], hi[1], lo[2] - .2];
        s += K.dimItem(b, n.id, t, a, e, ax === 'w' ? [1, -1, 0] : [0, 0, 1], c, { anchor: 'end', lx: -16, ly: 7 });
      } else if (n.form === 'qty' && P.get(n.part)?.kind === 'body' && SG.get((P.get(n.part) as any).at)) {
        // a quantity on a magnified atom: beside its bubble (16:9), under it (9:16)
        // (9:16: above the bubble when its part is labelled, the label's plate taking the space under it)
        const Q = atomBub(n.part, B.reveal?.also === n.part), hi = isHigh(P.get(n.part)), lab = !!PLATE[n.part];
        const q = lab ? A([Q.c[0] + Q.r * .42, Q.c[1] - Q.r * .86, 'start'], [Q.c[0] + Q.r * .58, Q.c[1] - Q.r - 128, 'end']) : hi ? A([Q.c[0] + Q.r + 40, Q.c[1] - Q.r * .44, 'start'], [Q.c[0] - 10, Q.c[1] - Q.r - 30, 'end']) : A([Q.c[0], Q.c[1] + Q.r + 42, 'middle'], [Q.c[0] + Q.r + 30, Q.c[1] + Q.r + 100, 'end']);   // 9:16: clear of the cones (above the high bubble, below the low one's)
        s += K.qtyItem(b, n.id, t, q[0] as number, q[1] as number, q[2] as any);
      } else if (n.form === 'qty' && PLATE[n.part] && !n.at) {
        // 16:9 above the name (its leader leaves level or downward), 9:16 under the hanging plate (its leader leaves upward)
        const q = PLATE[n.part]; s += K.qtyItem(b, n.id, t, q.at[0], q.at[1] + A(-58, 80), q.anchor);
      } else if (met && P.get(n.part)?.kind === 'instrument') {
        const p = i === 0 ? met.bot : met.top; s += K.qtyItem(b, n.id, t, p[0], p[1], 'start');
      } else if (PG.has(n.part) && !PG.get(n.part)!.section) {
        // a quantity on a cable: beside its far run (down the tower and out underground), clear of the subject's caption leader
        const p = P_(c, PG.get(n.part)!.cl(.85, x)); s += K.qtyItem(b, n.id, t, p[0] + 26, p[1] - 30 * (i + 1), 'start');
      } else { const p = P_(c, s0.anchor(n.at ?? 'right', x)); s += K.qtyItem(b, n.id, t, p[0] + 26, p[1] - 30 * i, 'start'); }
    });
    return s;
  }
  function tagsOf(B: Beat | null, b: Clock, t: number, magTag?: string) {
    let s = ''; let k = 0;
    const its = itemsOf(B, b.id).filter(it => !it.text.includes('MAGNIFIED') || it.id !== magTag);
    for (const it of its) {
      const isTag = worldTagsFor(b.id).some(w => w.id === it.id) || (B?.tags || []).some(tg => tg.id === it.id);
      if (!isTag || !b.items[it.id] || t >= b.b || it.id === magTag) continue;
      const p = A([K.FR.safe.x0 + 4 + 520 * k, 930], [K.FR.safe.x0 + 4, 1468 - 60 * k]);
      s += K.tagItem(b, it.id, t, p[0], p[1], 'start'); k++;
    }
    return s;
  }
  const capOf = (B: Beat, c: Cam, x: X, magOn: boolean) => {
    const an = P_(c, S.get(B.caption.part)!.anchor(B.caption.at ?? 'right', x));
    // under the bubble in 16:9; a long caption under the larger blade bubble starts its leader inside it (wind's
    // reference: 50 px in, a 92 px gap), so the plate never sits on the rim it names
    const big = P.get(B.reveal?.magnify ?? '')?.kind === 'rotor';
    // an atom's bubble: the plate beside it (16:9), the band's leader to its upper right rim (9:16)
    if (magOn && P.get(B.reveal?.magnify ?? '')?.kind === 'body') { const Q = atomBub(B.reveal!.magnify!, false), pair = !!B.reveal?.also; return A<K.CapPlaceLike>(pair ? { anchor: [Q.c[0] + Q.r * .73, Q.c[1] + Q.r * .68], side: 'right', x: 1110 } : { anchor: [Q.c[0] + Q.r, Q.c[1] + 40], side: 'right', gap: 40 }, { anchor: [Q.c[0] + Q.r * .72, Q.c[1] - Q.r * .7], band: 'top' }); }
    if (magOn) { const Bb = BUB(B.reveal?.magnify); return A<K.CapPlaceLike>(big ? { anchor: [Bb.c[0], Bb.c[1] + Bb.r - 50] as [number, number], side: 'down' as const, gap: 92, shift: -30 } : { anchor: [Bb.c[0], Bb.c[1] + Bb.r] as [number, number], side: 'down' as const, y: Bb.c[1] + Bb.r + 56 }, { anchor: [Bb.c[0], Bb.c[1] - Bb.r] as [number, number], band: 'top' as const }); }
    return A({ anchor: an, side: 'right' as const, x: 1180 }, { anchor: an, band: 'top' as const });
  };
  /** the hand-off path: along a part (a pipe, a stream line, a shaft), else from this caption's part to the next beat's */
  const payOf = (B: Beat, b: Clock, c: Cam, x: X) => {
    if (!B.hand) return null;
    const along = B.hand.along;
    if (along && PG.has(along)) { const G = PG.get(along)!; return { pts: Array.from({ length: 13 }, (_, i) => scr(c, G.cl(i / 12, x))), dy: 6 }; }
    if (along && P.get(along)?.kind === 'rotor' && phenOn(along, 'stream').length) {
      const C = AX.get(along)!.p0, R = m((P.get(along) as any).radius);
      return { pts: Array.from({ length: 9 }, (_, i) => scr(c, [C[0] + R * .55, C[1] + R * 1.3 * (1 - i / 8), C[2] + R * .3])), dy: 6 };
    }
    if (along && FLW.has(along)) { const L = FLW.get(along)!.lines(x), ln = L[L.length >> 1]; return { pts: [ln[0], ln[ln.length - 1], K.add(ln[ln.length - 1], [-5, 0, 4])].map(q => scr(c, q)), anchor: 'left' as const, dx: 24 }; }
    if (along && AX.has(along)) { const a = AX.get(along)!; return { pts: [scr(c, a.p0), scr(c, a.p1)], dy: -10 }; }
    const nx = b.next && bIdx.has(b.next.id) ? lib[bIdx.get(b.next.id)!] : null;
    const a = scr(c, S.get(B.caption.part)!.anchor('centre', x)), e = nx ? scr(c, S.get(nx.caption.part)!.anchor('centre', x)) : [a[0] + 200, a[1]];
    return { pts: [a, [(a[0] + e[0]) / 2, Math.min(a[1], e[1]) - 40], e], dy: 6 };
  };
  const magOf = (B: Beat | null) => B?.reveal?.magnify;
  const beatDefs: Record<string, BeatDef> = {};
  lib.forEach(B => {
    const tagMag = (B.tags || []).find(tg => tg.kind === 'MAGNIFIED')?.id;
    const def: BeatDef = {
      acc: accOf(B), text: B.text, ...(B.short ? { short: B.short } : {}), shot: shotCam(B.shot),
      ...(B.enter && typeof B.enter !== 'string' ? { enter: 'dive' in B.enter ? { dive: { src: S.get(B.enter.dive)!.anchor('centre', rest), r1: 42, m: B.enter.m ?? 6, c0: [.72, .44] } } : { surface: { src: S.get(B.enter.surface)!.anchor('centre', rest), r1: 42, m: B.enter.m ?? 6, c0: [.72, .44] } } } : {}),
      ...(B.reveal?.s !== undefined ? { reveal: B.reveal.s } : B.reveal ? { reveal: 1.0 } : {}),
      ...(B.holdCam ? { holdCam: true } : {}), ...(B.push !== undefined ? { push: B.push } : {}), ...(B.extra !== undefined ? { extra: B.extra } : {}),
      items: itemsOf(B, B.id), ...(B.hand ? { hand: { text: B.hand.text, ...(B.hand.travel ? { travel: B.hand.travel } : {}) } } : {}),
      view: (b, t) => {
        const c = b.cam(t), x = xAt(t), ws = wsOf(B, b, t, B.shot);
        let over = '';
        const mg = magOf(B);
        let magPts: number[][] = [], magNotes: { p: number[]; anchor: 'start' | 'middle' | 'end' }[] = [];
        if (mg) {
          const prevSame = b.prev && magOf(lib[bIdx.get(b.prev.id) ?? -1] ?? null) === mg, nextSame = b.next && magOf(lib[bIdx.get(b.next.id) ?? -1] ?? null) === mg;
          const leave = nextSame ? 0 : b.unreveal(t, .8);
          const r = magnifier(b, t, c, mg, prevSame ? -99 : b.revealStart, leave, tagMag);
          over += r.svg; magPts = r.pts; magNotes = r.notes;
          // a second magnified part beside the first (an atom lower down), already open
          const al = B.reveal?.also; if (al) { const Q = atomBub(al, true), q = P.get(al)!; over += K.bubble({ src: scr(c, S.get(al)!.anchor('centre', x)), r1: 20, c: Q.c, r2: Q.r, acc: accent(b.acc), inner: () => atomIn(q, Q.c, Q.r, t, x) }, 9, leave); }
        }
        // instruments framed by the shot show their dial or meter while the beat is live
        let met: { top: number[]; bot: number[] } | undefined;
        const dials: Record<string, [number, number]> = {};
        for (const f of spec.shots[B.shot].frame) {
          const ins: any = P.get(typeof f === 'string' ? f : f.part); if (ins?.kind !== 'instrument') continue;
          const hold = b.next && b.next.id === 'hold';
          const op = b.live(t, .5) * (hold ? 1 : 1 - seg(t, b.readEnd, b.readEnd + .5)), litD = b.capUp(t);
          if (ins.form === 'dial') { const big = B.caption.part === ins.id; const d = dial(c, t, ins, op, litD, big); over += d.svg; dials[ins.id] = d.scale; }
          else if (ins.form === 'meter') { const mt = meter(c, t, ins, op); over += mt.svg; met = mt; }
        }
        over += tagsOf(B, b, t, tagMag);
        const cp = capOf(B, c, x, !!mg) as K.CapPlaceLike;
        over += labelsOf(B, b, t, c, x, magPts, mg, dials, magNotes, cp.band ? cp.anchor[0] : undefined, cp);
        over += notesOf(B, b, t, c, x, met);
        // a dial's needle scale is where its label (urad) points when the caption is on the dial
        const view: View = { level: ws.level || 'L1', cam: c, ws, over, cap: capOf(B, c, x, !!mg) };
        const insCap: any = P.get(B.caption.part);
        if (insCap?.kind === 'instrument' && insCap.form === 'dial') { const d = dialAt(c, t, insCap, true); view.cap = A({ anchor: P_(c, S.get(insCap.id)!.anchor('foot', x)), side: 'right' as const, x: 1180 }, { anchor: [d.ctr[0] + d.R - 1, d.ctr[1]] as [number, number], band: 'top' as const }); }
        const pay = payOf(B, b, c, x); if (pay) view.pay = pay;
        return view;
      },
    };
    beatDefs[B.id] = def;
  });
  beatDefs.hold = {
    acc: (lib[lib.length - 1].acc as Role) || 'structure', text: '', shot: shotCam(spec.hold.shot), ...(spec.hold.holdCam ? { holdCam: true } : {}), items: itemsOf(null, 'hold'),
    view: (b, t) => {
      const c = b.cam(t), ws = wsOf(null, b, t, spec.hold.shot);
      let over = '';
      // the dials of the picture being held: with holdCam the camera stays on the beat before, so its shot's
      const held = spec.hold.holdCam && b.prev && bIdx.has(b.prev.id) ? lib[bIdx.get(b.prev.id)!].shot : spec.hold.shot;
      for (const f of spec.shots[held].frame) { const ins: any = P.get(typeof f === 'string' ? f : f.part); if (ins?.kind === 'instrument' && ins.form === 'dial') over += dial(c, t, ins, 1, false, false).svg; }
      over += tagsOf(null, b, t);
      return { level: ws.level || 'L1', cam: c, ws, over };
    },
  };

  // a cut's own closing hold: the world's hold under its id, keeping the last picture when it says so
  for (const c of Object.values(spec.cuts)) if (c.hold) beatDefs[c.hold.id] = { ...beatDefs.hold, ...(c.hold.holdCam ? { holdCam: true } : {}) };

  /* ================= setup: the drives become keyed tweens on this cut's clocks ================= */
  const markT = (b: Clock, mk: string) => {
    const r = /^([a-zA-Z]+)(?::([a-z0-9-]+?))?([+-][\d.]+)?$/.exec(mk)!, off = r[3] ? +r[3] : 0;   // the item id read as spec.ts MARK_ITEM_RE reads it
    const lastItem = () => Math.max(b.textAt, ...Object.values(b.items).filter(i => !i.carried && i.def.phase !== 'reveal').map(i => i.at));
    const base: Record<string, () => number> = { start: () => b.a, settle: () => b.settleEnd, reveal: () => b.revealEnd, text: () => b.textAt, typed: () => b.typedAt, items: lastItem, readEnd: () => b.readEnd, capOut: () => b.capOut, end: () => b.b, item: () => (b.items[r[2]!] ? b.at(r[2]!) : lastItem()) };
    return base[r[1]]() + off;
  };
  function setup(T: Timeline) {
    // a cut that opens mid-story starts its channels at its own values (spec.ts cut.start), from before its first frame
    const start = (spec.cuts as Record<string, { start?: Record<string, number> }>)[T.cut.name]?.start || {}, v0 = (k: string) => start[k] ?? CH[k].init;
    const keys: Record<string, Key[]> = Object.fromEntries(Object.keys(CH).map(k => [k, [{ t: 0, v: v0(k) }]]));
    const cur: X = Object.fromEntries(Object.keys(CH).map(k => [k, v0(k)]));
    const to = (ch: string, t0: number, t1: number, v: number) => { const ks = keys[ch], t0b = Math.max(t0, ks[ks.length - 1].t); ks.push({ t: t0b, v: cur[ch] }, { t: Math.max(t1, t0b + .05), v }); cur[ch] = v; };
    ACT = []; OPENER = {};
    T.beats.forEach((b, i) => {
      (b as any).__i = i;
      const B = b.id === 'hold' ? null : lib[bIdx.get(b.id)!];
      const drives = B ? B.drive || [] : spec.hold.drive || [];
      for (const d of drives) {
        const t0 = markT(b, d.from), t1 = Math.max(markT(b, d.until), t0 + (d.min ?? .05));
        to(d.ch, t0, t1, d.to);
        if (d.action) ACT.push({ part: d.action, a: t0, b: t1 });
      }
      if (B?.reveal?.section && OPENER[B.reveal.section] === undefined) OPENER[B.reveal.section] = i;
    });
    KEYS = keys;
    // spins (rpm channels -> angle), pipe flows and the magnified parcel's rise, integrated over the cut
    SPIN = {};
    const until = T.DURATION + 2;
    for (const p of spinParts) { const k = keys[p.spin]; SPIN[p.id] = K.integrator(t => keyed(k, t) / 60 * 2 * Math.PI, until); }
    for (const f of spec.phen) {
      if (f.kind === 'stream' && P.get(f.part)?.kind === 'pipe') { const k = f.ch ? keys[f.ch] : null; SPIN['flow:' + f.part] = K.integrator(t => .05 + .45 * (k ? nrm(f.ch!, { [f.ch!]: keyed(k, t) }) : 0), until); }
      if (f.kind === 'stream' && P.get(f.part)?.kind === 'rotor') { const k = f.ch ? keys[f.ch] : null; SPIN['flow:' + f.part] = K.integrator(t => (k ? keyed(k, t) : 8) * 1.0 / M, until); }
      if (f.kind === 'stream' && FLW.has(f.part)) { const k = f.ch ? keys[f.ch] : null; SPIN['flow:' + f.part] = K.integrator(t => 7 * (k ? clamp(nrm(f.ch!, { [f.ch!]: keyed(k, t) })) : 1), until); }
      if (f.kind === 'current') { const k = f.ch ? keys[f.ch] : null; SPIN['flow:' + f.part] = K.integrator(t => .4 + .8 * (k ? nrm(f.ch!, { [f.ch!]: keyed(k, t) }) : 0), until); }
      if (f.kind === 'bubbles') { const k = f.ch ? keys[f.ch] : null; SPIN['rise:' + f.part] = K.integrator(t => { const g = k ? keyed(k, t) : 0; return .03 + .03 * Math.min(1, g) + .29 * clamp(g - 1); }, until); }
    }
  }

  /* ================= cuts ================= */
  const cutOf = (name: string, aspect: '16x9' | '9x16', c: ExplainerSpec['cuts']['long'], o: Partial<CutSpec> = {}): CutSpec => ({
    name, aspect, ...(name !== 'long' ? { shortText: true } : {}), ...o, ...(c.headline ? { headline: c.headline } : {}), ...(c.xDrop ? { xDrop: c.xDrop } : {}), ...(c.hold ? { holdId: c.hold.id } : {}),
    chapters: c.chapters.map(ch => ({ title: ch.title, beats: ch.beats.map(r => (typeof r === 'string' ? r : { id: r.id, ...(r.hand === false ? { hand: false as const } : {}), ...(r.labels ? { items: r.labels } : {}) })) })),
  });
  const world: K.World = { slug: spec.id, title: spec.title, ...(spec.number ? { number: spec.number } : {}), beats: beatDefs, draw, setup };
  return {
    id: o.sha256Hex ? specIdOf(canonical, o.sha256Hex) : null, bytes, spec, world, warnings,
    long: cutOf('long', '16x9', spec.cuts.long), short: cutOf('short', '9x16', spec.cuts.short),
    lesson: { h: cutOf('lesson', '16x9', spec.cuts.lesson, { chapterCards: false }), v: cutOf('lesson', '9x16', spec.cuts.lesson, { chapterCards: false }) },
  };
}
const EDGE = ['below', 'left', 'right', 'beyond', 'above'];
