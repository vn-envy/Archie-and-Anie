/* ExplainerSpec v0: the scene pilot's grammar (split plan S12 and Appendix C.2).
 *
 * A model (or a person) writes JSON, never code. compile.ts turns a parsed spec into a kit K.World and its cuts.
 * The rules follow lib/shapes/spec.ts:
 *  - the schema is strict: an unknown key anywhere is an error;
 *  - every vocabulary is closed (part kinds, phenomena, anchors, tags, time marks, rooms);
 *  - nothing has a default: an absent optional field means "the compiler decides", and it is never written in, so a
 *    parsed spec deep-equals what was written;
 *  - its id is xs_ + the first 12 hex digits of sha256(canonicalJson(spec)), the hash passed in by the caller.
 *
 * Parts are placed by RELATION (in, on, at, from, to), never by coordinates. Sizes are in metres; `unit` says how many
 * metres one world unit is. The world's axes are the kit's: u across, v into the picture (the near face is v = 0), w up.
 * Cameras are never written: a shot names the parts it frames and the room the caption needs, and the compiler solves
 * it per aspect with the kit's shotFit. Times are never written as seconds into the cut: a drive names marks on its
 * beat's clock (settle, text, typed, items, readEnd ...) with an offset, as the kit's topics key their physics.
 *
 * This file is the grammar (G0): the schema plus the cross-field rules. compile.ts checks the rest: it refuses any
 * part, phenomenon, device or field it has no drawing for, and any field a placement does not read (drawnIssues), so a
 * spec never lints clean while drawing less than it says. A field some placements read and others do not is optional
 * here, and drawnIssues says where it is needed and where it is refused. */
import { z } from 'zod';

export const SPEC_VERSION = 0;

/* ---------- closed vocabularies ---------- */
/** v0 part kinds (C.2), and the three the body family adds (pilot/family/body.organ.md): valve, membrane, cell */
export const PART_KINDS = ['stage', 'layer', 'chamber', 'pipe', 'recess', 'mouth', 'body', 'rotor', 'shaft', 'gear', 'instrument', 'prop', 'marker', 'field', 'valve', 'membrane', 'cell'] as const;
/** the kit's 12 phenomena (kit/src/phen.ts, less pulse) plus jet, plume, bubbles and swell lifted from lava world.ts */
export const PHEN_KINDS = ['stream', 'arcArrow', 'current', 'conductor', 'fieldLoop', 'waveArcs', 'cone', 'rings', 'rays', 'heat', 'particles', 'force', 'jet', 'plume', 'bubbles', 'swell'] as const;
/** the kit's roles (kit/src/palette.ts): a topic never names a colour */
export const ROLES = ['structure', 'ground', 'water', 'air', 'power', 'signal'] as const;
/** honesty tags: each tag's words must contain its kind */
export const TAG_KINDS = ['SCHEMATIC', 'NOT TO SCALE', 'TIME-LAPSE', 'SLOWED', 'EXAGGERATED', 'MAGNIFIED', 'SECTION'] as const;
/** where on a part a leader, a caption or a label ends */
export const ANCHORS = ['centre', 'top', 'bottom', 'left', 'right', 'front', 'back', 'rim', 'floor', 'tip', 'hub', 'foot', 'start', 'end', 'mid'] as const;
/** the room a shot leaves for words and devices (16:9 / 9:16) */
export const ROOMS = ['caption-side', 'band-top', 'magnifier'] as const;
/** scene families in v0 */
export const FAMILIES = ['earth.volcano', 'earth.ocean', 'space.field', 'machine.rotor', 'body.organ'] as const;
/** marks on a beat's clock (kit/src/timeline.ts Clock) a drive can be keyed to */
export const MARKS = ['start', 'settle', 'reveal', 'text', 'typed', 'items', 'readEnd', 'capOut', 'end'] as const;
export const MAX_PARTS = 24, MAX_BEATS = 32, MAX_SPEC_BYTES = 25 * 1024;

/* ---------- atoms ---------- */
const num = z.number().finite();
const pos = num.positive();
const nonneg = num.nonnegative();
const id = z.string().regex(/^[a-z][a-z0-9-]{0,23}$/, 'an id is a lower-case word of up to 24 letters, digits or -');
const chId = z.string().regex(/^[A-Z][A-Z0-9]{0,5}$/, 'a channel id is an upper-case word of up to 6 letters or digits');
/** words on screen: printable, no web address (the kit's URL rule is checked again by QA) */
const words = (max: number) => z.string().min(1).max(max).regex(/^[^\u0000-\u001f\u007f<>]*\S[^\u0000-\u001f\u007f<>]*$/, 'printable words, no < or >');
/** words on screen that cite no fact (a title, a chapter title, a headline, a world tag): no number character of any
 *  script, digits or not (a superscript ⁶, a circled ①, a Roman Ⅲ, a fraction ½) */
export const DIGIT = /\p{N}/u;
/** a number on screen that is not written in digits (⁶, ①, Ⅲ, ½): it cannot be matched against a fact, and a
 *  superscript changes a number by orders of magnitude, so words that cite facts write numbers in digits */
export const NOT_DIGITS = /[\p{No}\p{Nl}]/u;
const role = z.enum(ROLES);
const anchor = z.enum(ANCHORS);
/** a part and a point on it */
const at = z.object({ part: id, at: anchor.optional() }).strict();
/** a time on the beat's clock: a mark, or item:<id>, with an offset in seconds ("items+1.2", "readEnd-0.3") */
const MARK_RE = new RegExp(`^(${MARKS.join('|')}|item:[a-z][a-z0-9-]{0,23})([+-]\\d{1,2}(\\.\\d{1,2})?)?$`);
/** the item a mark names, parsed as the compiler parses it: item:p10-0.4 is item p10, 0.4 s before it */
export const MARK_ITEM_RE = /^item:([a-z][a-z0-9-]{0,23}?)(?:[+-]\d{1,2}(?:\.\d{1,2})?)?$/;
const mark = z.string().regex(MARK_RE, `a clock mark: ${MARKS.join(', ')} or item:<id>, with an optional +/- offset in seconds`);
/** an edge of the stage a pipe can come in from: reserved words, never a part's id */
export const EDGES = ['below', 'left', 'right', 'beyond', 'above'] as const;
const end = id;
/** a level that tilts: its height (or depth) in metres at the -u and +u ends at rest, and where it goes as its channel
 *  runs from min to max (a sea surface piled up in the west, a thermocline that flattens) */
const tilt = z.object({ rest: z.tuple([num, num]), to: z.tuple([num, num]), ch: chId }).strict();
/** a flow's direction in the world's axes */
const DIRS = ['+u', '-u', '+v', '-v', '+w', '-w'] as const;

/* ---------- parts ---------- */
/** every part: its id and its role (a part's name on screen is a beat's label; how true its scale is, a tag's words) */
const P = { id, role: role.optional() };
const stage = z.object({ ...P, kind: z.literal('stage'), size: z.tuple([pos, pos]), depth: pos, top: z.enum(['flat', 'dome', 'sea']),
  dome: z.object({ height: pos, radius: pos }).strict().optional(), surface: tilt.optional(), unit: pos.optional(), section: z.enum(['front', 'none']), strata: z.number().int().min(0).max(5) }).strict();
/** a layer: in a sea, from the surface down to its bed (to, or its tilt); on a domed stage's section, from one depth
 *  to another (from is read there only) */
const layer = z.object({ ...P, kind: z.literal('layer'), in: id, from: nonneg.optional(), to: pos, tilt: tilt.optional() }).strict();
const chamber = z.object({ ...P, kind: z.literal('chamber'), shape: z.enum(['lens', 'box']), size: z.tuple([pos, pos, pos]),
  in: id.optional(), on: id.optional(), depth: nonneg.optional(), offset: num.optional(), open: z.enum(['section', 'lid']).optional() }).strict();
/** a pipe: in a stage's section, drawn to its width; or a cable (in a housing, or down a tower to an edge), drawn at one
 *  width, so it gives none */
const pipe = z.object({ ...P, kind: z.literal('pipe'), from: end, to: end, width: pos.optional(), path: z.enum(['straight', 'wiggle', 'curve']).optional(), in: id.optional() }).strict();
const recess = z.object({ ...P, kind: z.literal('recess'), on: id, radius: pos, floor: pos, depth: pos }).strict();
const mouth = z.object({ ...P, kind: z.literal('mouth'), at: id, radius: pos }).strict();
/** a body: a globe (a planet, a star) or a disc (a cloud, an atom). `at` a part it is placed from, `offset` metres from
 *  it along the section's sunward axis (space.field: the noon-midnight plane, the Sun to the left), or `pos` a channel
 *  for where it is between `at` (0) and `to` (1), for a body that travels. An atom (a disc at a stage) is drawn at one
 *  size in its magnifier, so it gives no radius; every other body does */
const body = z.object({ ...P, kind: z.literal('body'), radius: pos.optional(), form: z.enum(['globe', 'disc']), at: id.optional(), to: id.optional(), offset: num.optional(), pos: chId.optional() }).strict();
/** a rotor: blades on a hub (hub = the hub's radius; blades = how many, faces = which way it faces), or a drum inside a
 *  housing (hub = its axial length; a drum has no blades, faces or pitch). spin: a channel in rpm as shown (a SLOWED
 *  tag says when that is not the true speed); pitch: a channel in degrees */
const rotor = z.object({ ...P, kind: z.literal('rotor'), on: id.optional(), in: id.optional(), radius: pos, form: z.enum(['blades', 'drum']), blades: z.number().int().min(1).max(8).optional(), hub: pos,
  faces: z.enum(['+u', '-u', '+v', '-v']).optional(), spin: chId.optional(), pitch: chId.optional() }).strict();
const shaft = z.object({ ...P, kind: z.literal('shaft'), radius: z.union([pos, z.tuple([pos, pos])]), from: id, height: pos.optional(), length: pos.optional(),
  in: id.optional(), spin: chId.optional() }).strict();
const gear = z.object({ ...P, kind: z.literal('gear'), in: id, radius: pos, length: pos, stages: z.number().int().min(1).max(3), spin: chId.optional() }).strict();
/** a dial on a post (a tiltmeter) or a bar meter beside its host; either reads its channel between min and max. A
 *  meter is placed at an anchor of its host (at) and drawn at one size; a dial, a radar and a buoy stand where their
 *  stage puts them, to their height */
const instrument = z.object({ ...P, kind: z.literal('instrument'), form: z.enum(['dial', 'meter', 'radar', 'buoy']), on: id, at: anchor.optional(), dial: chId.optional(), height: pos.optional(),
  offset: num.optional() }).strict();
/** a prop: a box or a cylinder in a housing, a cloud over a flow or a sky, a ridge at a sea's end; `figure` is the body
 *  family's neutral body outline on a stage (pilot/family/body.organ.md, drawn by the family's first pack) */
const prop = z.object({ ...P, kind: z.literal('prop'), in: id.optional(), on: id.optional(), at: anchor.optional(), form: z.enum(['box', 'cyl', 'cloud', 'ridge', 'figure']), size: z.tuple([pos, pos, pos]),
  shape: z.string().regex(/^cs_[0-9a-f]{12}$/).optional() }).strict();
const marker = z.object({ ...P, kind: z.literal('marker'), at: id, side: anchor, distance: nonneg }).strict();
/** a flow or a field around a part: lines (a wind along a surface, water rising at a coast) or loops (a circulation cell,
 *  field lines); at says over which part of the host, dir which way it flows, pos a channel for where a loop's near
 *  branch stands (0 at the host's -u end, 1 at its +u end), reach how far it reaches (water rising up a sea's face
 *  rises to the surface, so it gives none) */
const field = z.object({ ...P, kind: z.literal('field'), around: id, form: z.enum(['loops', 'lines']), reach: pos.optional(), at: anchor.optional(), dir: z.enum(DIRS).optional(),
  pos: chId.optional() }).strict();
/* the body family (its card, section 3): a one-way valve across a join, opened by its channel; a thin wall or filter
 * between two parts that particles cross; cells drawn as a group inside a part */
const valve = z.object({ ...P, kind: z.literal('valve'), between: z.tuple([id, id]), open: chId, way: z.enum(['+', '-']).optional() }).strict();
const membrane = z.object({ ...P, kind: z.literal('membrane'), between: z.tuple([id, id]), form: z.enum(['wall', 'filter']), area: pos.optional() }).strict();
const cell = z.object({ ...P, kind: z.literal('cell'), in: id, form: z.enum(['round', 'disc', 'immune', 'branched']), count: z.number().int().min(1).max(40), size: pos }).strict();
export const partSchema = z.discriminatedUnion('kind', [stage, layer, chamber, pipe, recess, mouth, body, rotor, shaft, gear, instrument, prop, marker, field, valve, membrane, cell]);
export type Part = z.infer<typeof partSchema>;
export type PartKind = Part['kind'];

/* ---------- channels and phenomena ---------- */
const channel = z.object({ init: num, min: num, max: num }).strict();
const phen = z.object({
  kind: z.enum(PHEN_KINDS),
  /** the part it lives on, in, from or through */
  part: id,
  /** the channel that drives its strength (0..1) or, for bubbles, its state (0 dissolved, 1 bubbles, 2 foam) */
  ch: chId.optional(),
  /** its size in metres where it has one: a jet's height, a swell's drawn rise, a stream's reach */
  size: pos.optional(),
  /** a channel for where it is along its part (a magnified parcel's place in a pipe, 0 to 1) */
  pos: chId.optional(),
}).strict();
export type Phen = z.infer<typeof phen>;

/* ---------- shots, beats, cuts ---------- */
/** a shot: the parts (or points on them) it frames, the room it leaves, and a cap on its zoom (one, or 16:9 and 9:16) */
const shot = z.object({ frame: z.array(z.union([id, at])).min(1).max(6), room: z.enum(ROOMS), kMax: z.union([pos, z.tuple([pos, pos])]).optional(), level: id.optional() }).strict();
/** a label on a part; side puts its plate above or below the part on a vertical leader (it sits left or right of the
 *  part by its anchor, at) */
const label = z.object({ id, part: id, text: words(28), at: anchor.optional(), side: z.enum(['up', 'down']).optional(), t: nonneg.optional(), until: z.enum(['read', 'beat', 'keep']).optional() }).strict();
const tag = z.object({ id, kind: z.enum(TAG_KINDS), text: words(40), phase: z.enum(['reveal', 'caption']).optional(), t: nonneg.optional(), until: z.enum(['read', 'beat', 'keep']).optional() }).strict();
/** a quantity on screen: a dimension along a part (dim) or a plate beside it (qty) */
const note = z.object({ id, form: z.enum(['dim', 'qty', 'note']), part: id, text: words(28), axis: z.enum(['u', 'v', 'w']).optional(), at: anchor.optional(), t: nonneg.optional(),
  until: z.enum(['read', 'beat', 'keep']).optional() }).strict();
const drive = z.object({ ch: chId, to: num, from: mark, until: mark, min: pos.optional(), action: id.optional() }).strict();
const enter = z.union([z.literal('glide'), z.object({ dive: id, m: pos.optional() }).strict(), z.object({ surface: id, m: pos.optional() }).strict()]);
/** a reveal opens a stage's section, a magnifier (and a second one beside it: also), or explodes a gear train; s is its
 *  seconds */
const reveal = z.object({ section: id.optional(), magnify: id.optional(), also: id.optional(), explode: id.optional(), s: pos.optional() }).strict();
const beat = z.object({
  id, text: words(170), short: words(170).optional(), acc: role.optional(),
  shot: id, enter: enter.optional(), reveal: reveal.optional(), holdCam: z.boolean().optional(), push: nonneg.max(.06).optional(), extra: nonneg.max(6).optional(),
  lit: z.array(id).max(6).optional(), labels: z.array(label).max(6).optional(), tags: z.array(tag).max(3).optional(), notes: z.array(note).max(4).optional(),
  caption: at, hand: z.object({ text: words(32), along: id.optional(), travel: pos.max(4).optional() }).strict().optional(),
  drive: z.array(drive).max(16).optional(), facts: z.array(id).max(6).optional(),
}).strict();
export type Beat = z.infer<typeof beat>;
const ref = z.union([id, z.object({ id, hand: z.literal(false).optional(), labels: z.array(id).optional() }).strict()]);
const chapter = z.object({ title: words(40), beats: z.array(ref).min(1).max(6) }).strict();
/** a cut may end on its own hold: a closing hold that keeps the last picture (holdCam) under its own id */
/** start: the channels' values as the cut opens, for a cut that starts mid-story (a lesson that opens on the inside of
 *  a volcano whose long cut opened on the fountain firing); a channel it does not name starts at its init */
const cut = z.object({ chapters: z.array(chapter).min(1).max(8), xDrop: z.array(id).optional(), headline: words(80).optional(), hold: z.object({ id, holdCam: z.boolean().optional() }).strict().optional(),
  start: z.record(chId, num).optional() }).strict();
const fact = z.object({ id, text: words(300), source: z.number().int().min(0) }).strict();
const source = z.object({ title: words(200), url: z.string().url().regex(/^https:\/\/[^\s]+$/, 'a source is an https address') }).strict();
const worldTag = z.object({ id, kind: z.enum(TAG_KINDS), text: words(40), from: id }).strict();

const raw = z.object({
  v: z.literal(0),
  id: z.string().regex(/^[a-z][a-z0-9-]{1,40}$/),
  title: words(80).refine(s => (s.match(/\*/g) || []).length === 2, 'the title marks one *payoff* word'),
  /** the episode number on the long cut's title card, only when the founder numbers the series (kit README) */
  number: z.string().regex(/^\d{2}$/).optional(),
  family: z.enum(FAMILIES),
  unit: pos,
  tags: z.array(worldTag).max(2).optional(),
  parts: z.array(partSchema).min(1).max(MAX_PARTS),
  channels: z.record(chId, channel),
  phen: z.array(phen).max(24),
  shots: z.record(id, shot),
  beats: z.array(beat).min(1).max(MAX_BEATS),
  hold: z.object({ shot: id, holdCam: z.boolean().optional(), drive: z.array(drive).max(4).optional() }).strict(),
  facts: z.array(fact).min(1).max(40),
  sources: z.array(source).min(3).max(20),
  cuts: z.object({ long: cut, short: cut, lesson: cut }).strict(),
}).strict();
export type ExplainerSpec = z.infer<typeof raw>;

/* ---------- the cross-field rules (G0) ---------- */
export type SpecIssue = { path: string; message: string };
const HOSTED_IN: Partial<Record<PartKind, PartKind[]>> = { layer: ['stage'], recess: ['stage'], instrument: ['stage', 'chamber'], gear: ['chamber'] };
/** the digit runs a text shows, in any script (a number on screen must come from a fact the beat cites; a full-width
 *  １ is a digit too, and matches only a fact that writes it the same way) */
export const numbersOf = (s: string) => (s.match(/\p{Nd}+(?:[.,]\p{Nd}+)?/gu) || []).map(x => x.replace(',', '.'));
/** a display factor in an honesty tag: ×20 after SLOWED, TIME-LAPSE, EXAGGERATED or MAGNIFIED, ending the tag or a
 *  part of it (before a · or a closing bracket), so "SLOWED ×999 km" is a claim, not a factor */
export const DISPLAY_FACTOR = /(?<=\b(?:SLOWED|TIME-LAPSE|EXAGGERATED|MAGNIFIED)\s*)×\s?\d+(?:[.,]\d+)?(?=\s*(?:$|·|\)))/g;
function grammar(s: ExplainerSpec): SpecIssue[] {
  const out: SpecIssue[] = [], issue = (path: string, message: string) => out.push({ path, message });
  const parts = new Map<string, Part>();
  s.parts.forEach((p, i) => {
    if (parts.has(p.id)) issue(`parts.${i}`, `part id ${p.id} is used twice`);
    if ((EDGES as readonly string[]).includes(p.id)) issue(`parts.${i}`, `${p.id} is an edge word, not a part id`);
    // every relation names an EARLIER part, so placement never loops; an edge word is a relation only for a pipe's ends
    const rel = (k: string, v: unknown, kinds?: PartKind[]) => {
      if (typeof v !== 'string') return;
      if ((EDGES as readonly string[]).includes(v)) { if (!(p.kind === 'pipe' && (k === 'from' || k === 'to'))) issue(`parts.${i}.${k}`, `${v} is an edge of the stage: only a pipe comes in from one or goes out to one`); return; }
      const h = parts.get(v);
      if (!h) issue(`parts.${i}.${k}`, `${k} names ${v}, which is not an earlier part`);
      else if (kinds && !kinds.includes(h.kind)) issue(`parts.${i}.${k}`, `a ${p.kind} sits in or on a ${kinds.join(' or ')}, not a ${h.kind}`);
    };
    const q = p as Record<string, unknown>;
    // `at` names a part for a mouth, a body or a marker; on an instrument, a field or a prop it is an anchor word
    for (const k of ['in', 'on', 'at', 'from', 'to', 'around']) if (k in q && !(k === 'at' && !['mouth', 'body', 'marker'].includes(p.kind))) rel(k, q[k], k === 'in' || k === 'on' ? HOSTED_IN[p.kind] : undefined);
    if (p.kind === 'chamber' && !!p.in === !!p.on) issue(`parts.${i}`, 'a chamber is either in a host (a section) or on one (a housing)');
    if (p.kind === 'chamber' && p.in && p.depth === undefined) issue(`parts.${i}.depth`, 'a chamber in a host says how deep its centre is');
    if (p.kind === 'shaft' && p.height === undefined && p.length === undefined) issue(`parts.${i}`, 'a shaft has a height (a tower) or a length (in a housing)');
    if (p.kind === 'prop' && !!p.in === !!p.on) issue(`parts.${i}`, 'a prop is in a host or on one');
    if (p.kind === 'rotor' && !!p.in === !!p.on) issue(`parts.${i}`, 'a rotor is on a host (blades) or in one (a drum)');
    if (p.kind === 'rotor' && p.form === 'blades' && (p.blades === undefined || !p.faces)) issue(`parts.${i}`, 'a rotor with blades says how many (blades) and which way it faces (faces)');
    if (p.kind === 'rotor' && p.pitch && !s.channels[p.pitch]) issue(`parts.${i}.pitch`, `no channel ${p.pitch}`);
    if ((p.kind === 'rotor' || p.kind === 'shaft' || p.kind === 'gear') && p.spin && !s.channels[p.spin]) issue(`parts.${i}.spin`, `no channel ${p.spin}`);
    if (p.kind === 'instrument' && (p.dial ? !s.channels[p.dial] : p.form === 'dial' || p.form === 'meter')) issue(`parts.${i}.dial`, `no channel ${p.dial ?? '(none)'}: a dial or a meter reads one`);
    if (p.kind === 'stage' && (p.top === 'sea') !== !!p.surface) issue(`parts.${i}.surface`, 'a sea top, and only a sea top, gives its surface');
    for (const tl of [p.kind === 'stage' ? p.surface : undefined, p.kind === 'layer' ? p.tilt : undefined]) if (tl && !s.channels[tl.ch]) issue(`parts.${i}`, `no channel ${tl.ch}`);
    if (p.kind === 'field' && p.pos && !s.channels[p.pos]) issue(`parts.${i}.pos`, `no channel ${p.pos}`);
    if (p.kind === 'valve' || p.kind === 'membrane') p.between.forEach((e, j) => rel(`between.${j}`, e));
    if (p.kind === 'valve' && !s.channels[p.open]) issue(`parts.${i}.open`, `no channel ${p.open}`);
    if (p.kind === 'body' && p.pos && (!s.channels[p.pos] || !p.at || !p.to)) issue(`parts.${i}.pos`, 'a travelling body names its channel, where it starts (at) and where it goes (to)');
    if (p.kind === 'layer' && p.from !== undefined && p.to <= p.from) issue(`parts.${i}`, 'a layer runs from its top depth down to a deeper one');
    if (p.kind === 'stage' && p.top === 'dome' && !p.dome) issue(`parts.${i}.dome`, 'a dome top gives its height and radius');
    if (p.kind === 'recess' && p.floor >= p.radius) issue(`parts.${i}`, 'a recess floor is narrower than its rim');
    parts.set(p.id, p);
  });
  Object.entries(s.channels).forEach(([k, c]) => { if (!(c.min <= c.init && c.init <= c.max && c.min < c.max)) issue(`channels.${k}`, 'min <= init <= max, and min < max'); });
  /** a value a drive (or a cut's start) sets on a channel: the channel exists and the value is in its range, so a shot
   *  (framed over min..max) still holds what the channel moves */
  const chValue = (path: string, ch: string, v: number) => { const c = s.channels[ch]; if (!c) issue(path, `no channel ${ch}`); else if (v < c.min || v > c.max) issue(path, `${ch} to ${v} is outside its range ${c.min}..${c.max}`); };
  s.phen.forEach((f, i) => {
    if (!parts.has(f.part)) issue(`phen.${i}.part`, `no part ${f.part}`);
    if (f.ch && !s.channels[f.ch]) issue(`phen.${i}.ch`, `no channel ${f.ch}`);
    if (f.pos && !s.channels[f.pos]) issue(`phen.${i}.pos`, `no channel ${f.pos}`);
  });
  const shotIds = new Set(Object.keys(s.shots));
  Object.entries(s.shots).forEach(([k, sh]) => {
    sh.frame.forEach((f, j) => { const pid = typeof f === 'string' ? f : f.part; if (!parts.has(pid)) issue(`shots.${k}.frame.${j}`, `no part ${pid}`); });
    if (sh.level && !parts.has(sh.level)) issue(`shots.${k}.level`, `no part ${sh.level}`);
  });
  const facts = new Map(s.facts.map(f => [f.id, f]));
  s.facts.forEach((f, i) => { if (f.source >= s.sources.length) issue(`facts.${i}.source`, `no source ${f.source}`); if (s.facts.findIndex(g => g.id === f.id) !== i) issue(`facts.${i}`, `fact id ${f.id} is used twice`); });
  // a world tag is one of every beat's items from its beat on: its id is no other tag's and no beat item's (the kit
  // finds an item by id, so a label sharing it would be drawn with the label's words)
  const worldTagIds = new Set((s.tags || []).map(t => t.id));
  (s.tags || []).forEach((t, i) => { if ((s.tags || []).findIndex(u => u.id === t.id) !== i) issue(`tags.${i}`, `world tag id ${t.id} is used twice`); });
  const beatIds = new Set<string>(), itemIds = new Map<string, string>();
  s.beats.forEach((b, i) => {
    const P0 = `beats.${i}`;
    if (beatIds.has(b.id) || b.id === 'hold') issue(P0, `beat id ${b.id} is used twice or is the hold's`);
    beatIds.add(b.id);
    if (!shotIds.has(b.shot)) issue(`${P0}.shot`, `no shot ${b.shot}`);
    if (!parts.has(b.caption.part)) issue(`${P0}.caption`, `no part ${b.caption.part}`);
    for (const k of ['section', 'magnify', 'also', 'explode'] as const) { const v = b.reveal?.[k]; if (v && !parts.has(v)) issue(`${P0}.reveal.${k}`, `no part ${v}`); }
    if (b.reveal?.also && (!b.reveal.magnify || b.reveal.also === b.reveal.magnify)) issue(`${P0}.reveal.also`, 'a second magnifier opens beside a first one, on another part');
    if (b.hand?.along && !parts.has(b.hand.along)) issue(`${P0}.hand.along`, `no part ${b.hand.along}`);
    // a reveal opens a section, a lid, a magnifier or an explode; with none it is only its seconds, the stretch before
    // the caption in which the beat's reveal-phase drives play (a cloud tower shifting east)
    if (b.reveal && !b.reveal.section && !b.reveal.magnify && !b.reveal.explode && b.reveal.s === undefined) issue(`${P0}.reveal`, 'a reveal opens a section, a magnifier or an explode, or gives its seconds');
    if (b.enter && typeof b.enter !== 'string') { const v = 'dive' in b.enter ? b.enter.dive : b.enter.surface; if (!parts.has(v)) issue(`${P0}.enter`, `no part ${v}`); }
    (b.lit || []).forEach(p => { if (!parts.has(p)) issue(`${P0}.lit`, `no part ${p}`); });
    const mine = new Set<string>();
    const item = (k: string, iid: string, part?: string) => {
      if (mine.has(iid)) issue(`${P0}.${k}`, `item ${iid} is used twice in the beat`); mine.add(iid);
      if (worldTagIds.has(iid)) issue(`${P0}.${k}`, `item ${iid} has a world tag's id`);
      if (part && !parts.has(part)) issue(`${P0}.${k}`, `no part ${part}`);
      itemIds.set(iid, b.id);
    };
    (b.labels || []).forEach(l => item('labels', l.id, l.part));
    (b.tags || []).forEach(t => { item('tags', t.id); if (!t.text.toUpperCase().includes(t.kind)) issue(`${P0}.tags`, `the tag "${t.text}" says ${t.kind}`); });
    (b.notes || []).forEach(n => item('notes', n.id, n.part));
    (b.drive || []).forEach((d, j) => {
      chValue(`${P0}.drive.${j}`, d.ch, d.to);
      for (const m of [d.from, d.until]) { const it = MARK_ITEM_RE.exec(m); if (it && !mine.has(it[1])) issue(`${P0}.drive.${j}`, `${m}: the beat has no item ${it[1]}`); }
      if (d.action && !parts.has(d.action)) issue(`${P0}.drive.${j}.action`, `no part ${d.action}`);
    });
    // every number on screen comes from a fact the beat cites (facts are ids only; the digits live in the fact)
    const cited = (b.facts || []).map(f => facts.get(f));
    (b.facts || []).forEach((f, j) => { if (!facts.has(f)) issue(`${P0}.facts.${j}`, `no fact ${f}`); });
    // an honesty tag's display factor (SLOWED ×20, TIME-LAPSE ×5) is how the video is drawn, not a claim: it needs no fact
    const shown = [b.text, b.short || '', ...(b.labels || []).map(l => l.text), ...(b.notes || []).map(n => n.text), b.hand?.text || '', ...(b.tags || []).map(t => t.text.replace(DISPLAY_FACTOR, ''))];
    const factNums = new Set(cited.flatMap(f => (f ? numbersOf(f.text) : [])));
    shown.forEach(x => numbersOf(x).forEach(n => { if (!factNums.has(n)) issue(`${P0}`, `the number ${n} ("${x.slice(0, 40)}") is in no fact the beat cites`); }));
    shown.forEach(x => { if (NOT_DIGITS.test(x)) issue(`${P0}`, `"${x.slice(0, 40)}" writes a number in a sign that is not a digit (${x.match(NOT_DIGITS)![0]}): write it in digits a cited fact holds`); });
  });
  if (!shotIds.has(s.hold.shot)) issue('hold.shot', `no shot ${s.hold.shot}`);
  (s.hold.drive || []).forEach((d, j) => {
    chValue(`hold.drive.${j}`, d.ch, d.to);
    for (const m of [d.from, d.until]) if (MARK_ITEM_RE.test(m)) issue(`hold.drive.${j}`, `${m}: the hold has no items`);
    if (d.action && !parts.has(d.action)) issue(`hold.drive.${j}.action`, `no part ${d.action}`);
  });
  (s.tags || []).forEach((t, i) => { if (!beatIds.has(t.from)) issue(`tags.${i}.from`, `no beat ${t.from}`); if (!t.text.toUpperCase().includes(t.kind)) issue(`tags.${i}`, `the tag "${t.text}" says ${t.kind}`); });
  // words on screen that cite no fact hold no digit: the title, each world tag (less its display factor), each cut's
  // chapter titles (the kit's header shows them in every cut) and headline
  const noDigits = (path: string, x: string) => { if (DIGIT.test(x)) issue(path, `"${x.slice(0, 40)}" shows a digit, and cites no fact: write it in a beat that cites one`); };
  noDigits('title', s.title);
  (s.tags || []).forEach((t, i) => noDigits(`tags.${i}`, t.text.replace(DISPLAY_FACTOR, '')));
  const itemsOfBeat = new Map(s.beats.map(b => [b.id, new Set([...(b.labels || []), ...(b.tags || []), ...(b.notes || [])].map(it => it.id).concat((s.tags || []).map(t => t.id)))]));
  const holds = new Map<string, boolean>();
  for (const [name, c] of Object.entries(s.cuts)) {
    const inCut = new Set<string>();
    c.chapters.forEach((ch, i) => {
      noDigits(`cuts.${name}.chapters.${i}.title`, ch.title);
      ch.beats.forEach((r, j) => {
        const bid = typeof r === 'string' ? r : r.id, at = `cuts.${name}.chapters.${i}.beats.${j}`;
        if (!beatIds.has(bid)) issue(at, `no beat ${bid}`);
        if (inCut.has(bid)) issue(at, `beat ${bid} is in the ${name} cut twice`); inCut.add(bid);
        // a ref's labels list the items this cut shows in the beat: each one is the beat's (or a world tag)
        if (typeof r !== 'string') (r.labels || []).forEach(l => { if (beatIds.has(bid) && !itemsOfBeat.get(bid)!.has(l)) issue(`${at}.labels`, `beat ${bid} has no label, tag or note ${l}`); });
      });
    });
    if (c.headline) noDigits(`cuts.${name}.headline`, c.headline);
    (c.xDrop || []).forEach(x => { if (!beatIds.has(x)) issue(`cuts.${name}.xDrop`, `no beat ${x}`); else if (!inCut.has(x)) issue(`cuts.${name}.xDrop`, `beat ${x} is not in the ${name} cut`); });
    // a cut's own closing hold is a new beat under its own id: never a beat's id or the world hold's
    if (c.hold) {
      if (beatIds.has(c.hold.id) || c.hold.id === 'hold') issue(`cuts.${name}.hold.id`, `${c.hold.id} is a beat's id or the world hold's: a cut's hold has its own`);
      if (holds.has(c.hold.id) && holds.get(c.hold.id) !== !!c.hold.holdCam) issue(`cuts.${name}.hold`, `two cuts share the hold ${c.hold.id} and differ on holdCam`);
      holds.set(c.hold.id, !!c.hold.holdCam);
    }
    Object.entries(c.start || {}).forEach(([ch, v]) => chValue(`cuts.${name}.start.${ch}`, ch, v));
  }
  return out;
}

/* ---------- canonical form and id ---------- */
/** keys sorted at every level, no whitespace, numbers as String(n); anything JSON would change or drop throws */
export function canonicalJson(v: unknown): string {
  const seen = new Set<object>();
  const write = (x: unknown, p: string): string => {
    if (x === null) return 'null';
    switch (typeof x) {
      case 'boolean': return x ? 'true' : 'false';
      case 'string': return JSON.stringify(x);
      case 'number': if (!Number.isFinite(x)) throw new TypeError(`canonicalJson: ${p} is not a finite number`); return String(x);
      case 'object': break;
      default: throw new TypeError(`canonicalJson: ${p} is ${typeof x}, which JSON cannot hold`);
    }
    const o = x as object;
    if (seen.has(o)) throw new TypeError(`canonicalJson: ${p} refers back to itself`);
    seen.add(o);
    let s: string;
    if (Array.isArray(o)) s = `[${o.map((y, i) => write(y, `${p}[${i}]`)).join(',')}]`;
    else {
      // a plain object of any realm (a page's, a vm's): its prototype is an Object.prototype (whose own is null) or null
      const proto = Object.getPrototypeOf(o), plain = proto === null || (Object.getPrototypeOf(proto) === null && Object.prototype.toString.call(o) === '[object Object]');
      if (!plain || Object.getOwnPropertySymbols(o).length) throw new TypeError(`canonicalJson: ${p} is not a plain object`);
      const r = o as Record<string, unknown>;
      s = `{${Object.keys(r).sort().map(k => `${JSON.stringify(k)}:${write(r[k], `${p}.${k}`)}`).join(',')}}`;
    }
    seen.delete(o);
    return s;
  };
  return write(v, 'spec');
}
/** xs_ + 12 hex digits of the canonical text's sha256 (the hash is passed in: Node's crypto in the tools, SubtleCrypto
 *  or a vendored hash in a page) */
export const specIdOf = (canonical: string, sha256Hex: (s: string) => string) => `xs_${sha256Hex(canonical).slice(0, 12)}`;

/** G0 for any value: the parsed spec and no issues, or the issues */
export function specIssues(v: unknown): { spec?: ExplainerSpec; issues: SpecIssue[]; bytes: number } {
  let text: string;
  try { text = canonicalJson(v); } catch (e) { return { issues: [{ path: '', message: (e as Error).message }], bytes: 0 }; }
  const bytes = new TextEncoder().encode(text).length;
  if (bytes > MAX_SPEC_BYTES) return { issues: [{ path: '', message: `the spec is ${bytes} B in canonical form, over ${MAX_SPEC_BYTES} B` }], bytes };
  const r = raw.safeParse(v);
  if (!r.success) return { issues: r.error.issues.map(i => ({ path: i.path.join('.'), message: i.message })), bytes };
  const issues = grammar(r.data);
  return issues.length ? { issues, bytes } : { spec: r.data, issues: [], bytes };
}
/** a parsed spec deep-equal to v, or a thrown error listing every issue */
export function parseSpec(v: unknown): ExplainerSpec {
  const { spec, issues } = specIssues(v);
  if (!spec) throw new Error(`not an ExplainerSpec v0:\n${issues.map(i => `  ${i.path || '(spec)'}: ${i.message}`).join('\n')}`);
  return spec;
}
