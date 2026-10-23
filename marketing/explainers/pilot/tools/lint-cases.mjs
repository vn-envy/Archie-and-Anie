// The static lint's own cases: what G0 (kit/spec/spec.ts) and the compiler's drawn check (compile.ts drawnIssues) must
// refuse, and what they must pass. The product can run only this lint at request time (split plan S14), so each hole a
// review found is kept here as a negative case, built as a small change to one of the four hand-ported specs.
//   node pilot/tools/lint-cases.mjs [--out file.json]
// It prints one line per case and exits 1 if any case goes the wrong way. The four specs must give 0 issues; their
// content ids are printed. A family preview case (the compose arm before the body family's first pack) compiles a stub
// with the family's declared parts, then builds its lesson cut and draws frames, so the stand-ins are known to run.
// No browser, no network, no model.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { args, bundle, sha256, PILOT, SPECS, REPO } from './lib.mjs';
import { bodyStub } from './body-stub.mjs';

const entry = `import * as K from '../kit/src';
import { specIssues, canonicalJson } from '../kit/spec/spec';
import { compileSpec } from '../kit/spec/compile';
(globalThis as any).PILOT = { specIssues, canonicalJson, compileSpec,
  mount(spec: unknown, o: { familyPreview?: boolean }) { const c = compileSpec(spec, o); K.mount(c.world, { long: c.lesson.h, short: c.lesson.v }); return c.warnings; } };
`;
const { js } = await bundle(entry, PILOT);
const ctx = { font: '', measureText(t) { const m = /(\d+(?:\.\d+)?)px\s+(.*)$/.exec(this.font) || [0, 16, '']; return { width: [...t].length * +m[1] * (/Mono/.test(m[2]) ? .6 : .52) }; } };
const stage = { style: {}, innerHTML: '' };
const g = { console, TextEncoder, URL, setTimeout, navigator: { webdriver: true }, location: { search: '?still' }, performance,
  document: { createElement: () => ({ getContext: () => ctx }), getElementById: () => stage, documentElement: { style: {} }, fonts: { load: async () => [], ready: Promise.resolve() } }, URLSearchParams, requestAnimationFrame: () => 0 };
g.window = g; g.globalThis = g; g.self = g; vm.createContext(g);
vm.runInContext(fs.readFileSync(path.join(REPO, 'assets/isometry/source/isogen.js'), 'utf8'), g);
vm.runInContext(js, g);
const L = g.PILOT;

const read = n => JSON.parse(fs.readFileSync(path.join(SPECS, `${n}.spec.json`), 'utf8'));
const base = { lava: read('lava'), wind: read('wind'), elnino: read('elnino'), nl: read('northern-lights') };
const clone = n => JSON.parse(JSON.stringify(base[n]));
/** run the lint as the product would: G0, then the compiler (its drawn check included) */
function lintOf(spec, o = {}) {
  const r = L.specIssues(JSON.parse(JSON.stringify(spec)));
  if (r.issues.length) return { ok: false, where: 'G0', msgs: r.issues.map(i => `${i.path}: ${i.message}`) };
  try { const c = L.compileSpec(JSON.parse(JSON.stringify(spec)), o); return { ok: true, where: 'compile', msgs: c.warnings }; }
  catch (e) { return { ok: false, where: 'compile', msgs: e.message.split('\n').slice(1).map(s => s.trim()) }; }
}
const beat = (s, id) => s.beats.find(b => b.id === id);
const C = [];   // [name, base, mutate, expect: 'refuse' | 'accept', substring the refusal must hold, lint options]
const refuse = (name, n, f, want, o) => C.push({ name, n, f, expect: 'refuse', want, o });
const accept = (name, n, f, o) => C.push({ name, n, f, expect: 'accept', o });

/* ---- G0: references the grammar did not check (review 22-23 Oct, fidelity blocking 2) ---- */
refuse('reveal.also names no part', 'nl', s => { beat(s, 'red').reveal.also = 'nopart'; }, 'no part nopart');
refuse('reveal.also without a first magnifier', 'nl', s => { beat(s, 'link').reveal = { also: 'low', s: 1 }; }, 'second magnifier opens beside a first');
refuse("a cut's hold id is a beat's id", 'lava', s => { s.cuts.short.hold = { id: 'inside' }; }, "a cut's hold has its own");
refuse("a cut's hold id is the world hold's", 'lava', s => { s.cuts.short.hold = { id: 'hold' }; }, "a cut's hold has its own");
refuse('two cuts share a hold and differ on holdCam', 'nl', s => { s.cuts.long.hold = { id: 'hold-short' }; }, 'differ on holdCam');
refuse('shot.level names no part', 'wind', s => { s.shots.inshaft.level = 'nopart'; }, 'shots.inshaft.level: no part nopart');
refuse("a chapter ref's labels name an item the beat lacks", 'elnino', s => { s.cuts.long.chapters[1].beats[1].labels.push('nolabel'); }, 'has no label, tag or note nolabel');
refuse('the hold drives an unknown channel', 'lava', s => { s.hold.drive.push({ ch: 'ZZ', to: 1, from: 'start', until: 'end' }); }, 'no channel ZZ');
refuse('the hold keys a drive to an item', 'lava', s => { s.hold.drive.push({ ch: 'S', to: 1, from: 'item:x', until: 'end' }); }, 'the hold has no items');
refuse("a drive past its channel's range", 'lava', s => { beat(s, 'site').drive[0].to = 50; }, 'outside its range 0..1');
refuse("a hold drive past its channel's range", 'lava', s => { s.hold.drive[0].to = -1; }, 'outside its range');
refuse("a cut's start on an unknown channel", 'lava', s => { s.cuts.lesson.start = { ZZ: 0 }; }, 'no channel ZZ');
refuse("a cut's start past its range", 'lava', s => { s.cuts.lesson.start = { F: 2 }; }, 'outside its range');
refuse('hand.along names no part', 'wind', s => { beat(s, 'shaft').hand.along = 'nopart'; }, 'no part nopart');
refuse('a beat twice in one cut', 'lava', s => { s.cuts.lesson.chapters[3].beats.push('inside'); }, 'in the lesson cut twice');
refuse('an xDrop beat outside its cut', 'lava', s => { s.cuts.short.xDrop = ['record']; }, 'is not in the short cut');
/* ---- G0: numbers on screen (fidelity blocking 3) ---- */
refuse('a digit in a lesson chapter title', 'lava', s => { s.cuts.lesson.chapters[0].title = '3 km down'; }, 'cuts.lesson.chapters.0.title');
refuse('a digit in a cut headline', 'lava', s => { s.cuts.long.headline = 'Fountains 500 m high'; }, 'cuts.long.headline');
refuse('a digit in the title', 'lava', s => { s.title = 'How a 500 m lava fountain *fires*'; }, 'title: ');
refuse('a digit in a world tag', 'lava', s => { s.tags[0].text = 'SCHEMATIC · BULGE ×3'; }, 'tags.0');
refuse('full-width digits in a caption', 'lava', s => { beat(s, 'site').text += ' It rises １ to ９ km.'; }, 'is in no fact the beat cites');
refuse("'SLOWED ×999 km' is a claim, not a display factor", 'wind', s => { beat(s, 'gearbox').tags[0].text = 'SLOWED ×999 km'; }, 'the number 999');
accept("a display factor ending a tag part ('SLOWED ×20 · SECTION')", 'wind', s => { beat(s, 'lift').tags[0].text = 'ROTOR SLOWED ×20 · SECTION'; });
refuse('a javascript: source', 'lava', s => { s.sources[0].url = 'javascript:alert(1)'; }, 'an https address');
refuse('an http source', 'lava', s => { s.sources[0].url = 'http://example.org/a'; }, 'an https address');
/* ---- G0: fields the compiler reads nowhere are out of the vocabulary ---- */
refuse("a part's label", 'lava', s => { s.parts[0].label = 'GROUND'; }, "Unrecognized key(s) in object: 'label'");
refuse("a part's scale", 'lava', s => { s.parts[0].scale = 'schematic'; }, "Unrecognized key(s) in object: 'scale'");
refuse("a reveal's chip", 'lava', s => { beat(s, 'inside').reveal.chip = 'SECTION'; }, "Unrecognized key(s) in object: 'chip'");
refuse("a reveal's lid", 'lava', s => { beat(s, 'inside').reveal.open = 'ground'; }, "Unrecognized key(s) in object: 'open'");
refuse("a phenomenon's role", 'lava', s => { s.phen[0].role = 'ground'; }, "Unrecognized key(s) in object: 'role'");
refuse("a phenomenon's to", 'wind', s => { s.phen[1].to = 'transformer'; }, "Unrecognized key(s) in object: 'to'");
refuse("a shaft's to", 'wind', s => { s.parts.find(p => p.id === 'mainshaft').to = 'gearbox'; }, "Unrecognized key(s) in object: 'to'");
/* ---- the compiler refuses what it does not draw (fidelity blocking 2 (5), gates blocking 3) ---- */
for (const kind of ['arcArrow', 'conductor', 'cone', 'waveArcs', 'rays', 'rings', 'heat', 'force', 'particles', 'fieldLoop'])
  for (const part of ['ground', 'conduit']) refuse(`${kind} on lava's ${part}`, 'lava', s => { s.phen.push({ kind, part, ch: 'F' }); }, 'is not drawn on a');
refuse("El Nino's stream on its loop (walker)", 'elnino', s => { s.phen.push({ kind: 'stream', part: 'walker' }); }, 'stream is not drawn on a field');
refuse("El Nino's particles on its cloud tower", 'elnino', s => { s.phen.push({ kind: 'particles', part: 'tower' }); }, 'particles is not drawn on a prop');
refuse("El Nino's waveArcs on its radar", 'elnino', s => { s.phen.push({ kind: 'waveArcs', part: 'sat' }); }, 'waveArcs is not drawn');
refuse("northern lights' stream on the Sun's wind", 'nl', s => { s.phen.push({ kind: 'stream', part: 'wind' }); }, 'stream is not drawn on a field');
refuse("northern lights' particles on the sky's field lines, with no channel", 'nl', s => { s.phen.push({ kind: 'particles', part: 'skyfield' }); }, 'draws its channel, and has none');
refuse('a second swell on one stage', 'lava', s => { s.phen.push({ kind: 'swell', part: 'ground', ch: 'S' }); }, 'draws one swell');
refuse('a fourth rays entry on a curtain', 'nl', s => { s.phen.push({ kind: 'rays', part: 'curtain', ch: 'GR' }); }, 'draws 3 rays entries');
refuse('a swell with no channel', 'lava', s => { s.phen.find(f => f.kind === 'swell' && f.part === 'reservoir').ch = undefined; }, 'draws its channel, and has none');
refuse("a plume at a vent with its own channel", 'lava', s => { s.phen.find(f => f.kind === 'plume').ch = 'F'; }, 'follows its jet');
refuse("a stream's size", 'lava', s => { s.phen.find(f => f.kind === 'stream').size = 40; }, 'size of stream');
refuse("a jet's place", 'lava', s => { s.phen.find(f => f.kind === 'jet').pos = 'F'; }, 'place of jet');
refuse('a magnifier on a pipe without bubbles', 'lava', s => { beat(s, 'fizz').reveal.magnify = 'feeder'; }, "a magnifier shows a section pipe's bubbles");
refuse('a magnifier on a chamber', 'lava', s => { beat(s, 'fizz').reveal.magnify = 'reservoir'; }, "a magnifier shows");
refuse('a magnifier on a drum (it would draw a blade)', 'wind', s => { beat(s, 'lift').reveal.magnify = 'generator'; }, 'a magnifier shows');
refuse('an explode on a stage', 'lava', s => { beat(s, 'inside').reveal.explode = 'ground'; }, 'an explode separates');
refuse('a section on a sea', 'elnino', s => { beat(s, 'pile').reveal = { section: 'sea' }; }, "a section opens on a domed stage's front face");
refuse('a level on a pipe', 'lava', s => { s.shots.gas.level = 'conduit'; }, 'a level is a stage, a housing');
refuse('a hand-off along a chamber', 'lava', s => { beat(s, 'inside').hand = { text: 'GAS', along: 'reservoir' }; }, 'a hand-off runs along');
refuse('a box on a stage (no drawing outside a housing)', 'lava', s => { s.parts.push({ id: 'hut', kind: 'prop', on: 'ground', form: 'box', size: [10, 10, 10] }); }, 'side organ');
refuse('a field around a domed stage', 'lava', s => { s.parts.push({ id: 'air', kind: 'field', around: 'ground', form: 'lines', reach: 100 }); }, 'a field is drawn around a sea');
refuse('a chamber in a flat stage', 'wind', s => { s.parts.push({ id: 'pit', kind: 'chamber', shape: 'lens', size: [5, 5, 2], in: 'ground', depth: 3 }); }, 'front section of a domed stage');
refuse('a box-shaped chamber in a section', 'lava', s => { s.parts.find(p => p.id === 'reservoir').shape = 'box'; }, 'drawn as a lens');
refuse('a second recess', 'lava', s => { s.parts.push({ id: 'pit2', kind: 'recess', on: 'ground', radius: 100, floor: 50, depth: 20 }); }, 'draws one recess');
refuse('an atom a beat labels and no beat magnifies', 'nl', s => { s.parts.push({ id: 'mid', kind: 'body', form: 'disc', radius: 1, at: 'land', offset: 200000 }); beat(s, 'sky').labels.push({ id: 'midl', part: 'mid', text: 'AN ATOM' }); }, 'no beat magnifies mid');
accept("an atom the lesson leaves out (a pack's world holds more than one lesson uses)", 'nl', s => { s.beats = s.beats.filter(b => b.id !== 'red'); for (const c of Object.values(s.cuts)) c.chapters.forEach(ch => { ch.beats = ch.beats.filter(r => (typeof r === 'string' ? r : r.id) !== 'red'); }); });
refuse('a second planet', 'nl', s => { s.parts.push({ id: 'moon', kind: 'body', form: 'globe', radius: 1737000 }); }, 'one planet');
refuse('a radar on a dome', 'lava', s => { s.parts.push({ id: 'sat', kind: 'instrument', form: 'radar', on: 'ground', at: 'top', height: 500 }); }, 'a radar is drawn over or in a sea');
refuse('a meter no shot frames', 'wind', s => { Object.values(s.shots).forEach(sh => { sh.frame = sh.frame.filter(f => f !== 'meter'); }); }, 'no shot does');
/* ---- fields a placement does not read, and fields it needs (review 23 Oct, gates fixes 4-6: blocking 1) ---- */
const part = (s, id) => s.parts.find(p => p.id === id);
const note = (s, bid, nid) => beat(s, bid).notes.find(n => n.id === nid);
refuse("a drum's pitch", 'wind', s => { part(s, 'generator').pitch = 'PITCH'; }, "generator's pitch is not read here");
refuse("a drum's blade count", 'wind', s => { part(s, 'generator').blades = 3; }, "generator's blades is not read here");
refuse("a drum's faces", 'wind', s => { part(s, 'generator').faces = '+v'; }, "generator's faces is not read here");
refuse('a rotor with blades and no blade count', 'wind', s => { delete part(s, 'rotor').blades; }, 'says how many (blades)');
refuse("a housing's offset", 'wind', s => { part(s, 'nacelle').offset = 3; }, "nacelle's offset is not read here");
refuse("a housing's depth", 'wind', s => { part(s, 'nacelle').depth = 3; }, "nacelle's depth is not read here");
refuse("a planet's offset", 'nl', s => { part(s, 'earth').offset = 9000000; }, "earth's offset is not read here");
refuse("a tower's spin", 'wind', s => { part(s, 'tower').spin = 'RPM'; }, "tower's spin is not read here");
refuse("a tower's length (it stands to its height)", 'wind', s => { part(s, 'tower').length = 50; }, "tower's length is not read here");
refuse("a shaft in a housing's height", 'wind', s => { part(s, 'mainshaft').height = 4; }, "mainshaft's height is not read here");
refuse('a shaft in a housing with two radii', 'wind', s => { part(s, 'mainshaft').radius = [0.29, 0.2]; }, "mainshaft's radius is not read here");
refuse("a layer in a section's tilt", 'lava', s => { s.parts.push({ id: 'sill', kind: 'layer', in: 'ground', from: 100, to: 300, tilt: { rest: [100, 100], to: [200, 200], ch: 'S' } }); }, "sill's tilt is not read here");
refuse('a layer in a section with no top depth', 'lava', s => { s.parts.push({ id: 'sill', kind: 'layer', in: 'ground', to: 300 }); }, 'sill needs its from');
refuse("a layer in a sea's top depth", 'elnino', s => { part(s, 'warm').from = 0; }, "warm's from is not read here");
refuse("a radar's channel", 'elnino', s => { part(s, 'sat').dial = 'E'; }, "sat's dial is not read here");
refuse("a radar's anchor", 'elnino', s => { part(s, 'sat').at = 'top'; }, "sat's at is not read here");
refuse("a dial's anchor", 'lava', s => { part(s, 'tilt').at = 'rim'; }, "tilt's at is not read here");
refuse('a dial with no height', 'lava', s => { delete part(s, 'tilt').height; }, 'tilt needs its height');
refuse("a meter's height", 'wind', s => { part(s, 'meter').height = 1; }, "meter's height is not read here");
refuse('a meter with no anchor', 'wind', s => { delete part(s, 'meter').at; }, 'meter needs its at');
refuse("an atom's radius", 'nl', s => { part(s, 'low').radius = 1; }, "low's radius is not read here");
refuse('a star with no radius', 'nl', s => { delete part(s, 'sun').radius; }, 'sun needs its radius');
refuse("a sea's loop's anchor", 'elnino', s => { part(s, 'walker').at = 'top'; }, "walker's at is not read here");
refuse("water rising up a sea's face with a reach", 'elnino', s => { part(s, 'upwell').reach = 25; }, "upwell's reach is not read here");
refuse('a field with no reach', 'nl', s => { delete part(s, 'curtain').reach; }, 'curtain needs its reach');
refuse("a sea with no section", 'elnino', s => { part(s, 'sea').section = 'none'; }, "its section is 'front'");
refuse('a flat stage with a section', 'wind', s => { part(s, 'ground').section = 'front'; }, 'a flat stage is drawn whole');
refuse('a flat stage with three strata', 'wind', s => { part(s, 'ground').strata = 3; }, 'at most two strata');
refuse("a prop's cs_ shape", 'wind', s => { part(s, 'transformer').shape = 'cs_0123456789ab'; }, 'cs_ shape is drawn by');
refuse("a figure's cs_ shape, in a family preview", 'lava', s => { bodyStub(s); part(s, 'body').shape = 'cs_0123456789ab'; }, 'cs_ shape is drawn by', { familyPreview: true });
refuse("a jet's height dimension's axis", 'lava', s => { note(s, 'fountain', 'h220').axis = 'w'; }, 'placed without its axis');
refuse("a rotor's dimension's axis", 'wind', s => { note(s, 'site', 'hub110').axis = 'w'; }, 'placed without its axis');
refuse("the magnetopause's dimension's axis", 'nl', s => { note(s, 'shield', 'r60').axis = 'u'; }, 'placed without its axis');
refuse("a curtain's dimension's axis", 'nl', s => { note(s, 'sky', 'alt').axis = 'w'; }, 'placed without its axis');
refuse("a sea's dimension's axis", 'elnino', s => { note(s, 'pile', 'half').axis = 'u'; }, 'placed without its axis');
refuse("a quantity's axis", 'elnino', s => { note(s, 'wave', 'spd').axis = 'u'; }, 'placed without its axis');
refuse("a plain note's axis", 'elnino', s => { note(s, 'site', 'west').axis = 'u'; }, 'placed without its axis');
accept("a plain dimension's axis (the one placement that reads it)", 'lava', s => { beat(s, 'inside').notes = [{ id: 'wide', form: 'dim', part: 'reservoir', text: 'WIDE', axis: 'u' }]; });
refuse("a curtain's dimension's anchor", 'nl', s => { note(s, 'sky', 'alt').at = 'start'; }, 'placed without its at');
refuse("a jet's dimension's anchor", 'lava', s => { note(s, 'fountain', 'h220').at = 'top'; }, 'placed without its at');
refuse("an atom's quantity's anchor", 'nl', s => { note(s, 'atom', 'gl').at = 'left'; }, 'placed without its at');
refuse("a quantity's anchor beside a framed meter", 'wind', s => { note(s, 'cube', 'p5').at = 'top'; }, 'placed without its at');
refuse("a cable's quantity's anchor", 'wind', s => { note(s, 'tower', 'kv').at = 'top'; }, 'placed without its at');
refuse("a label's anchor on a framed dial", 'lava', s => { beat(s, 'tilt').labels[0].at = 'left'; }, "at its dial's scale");
refuse("a label's side on the magnified part", 'lava', s => { beat(s, 'fizz').labels[0].side = 'up'; }, 'in the magnifier');
refuse("a label's side 'left' (read by nothing: at says the side)", 'nl', s => { beat(s, 'shield').labels[0].side = 'left'; }, "Invalid enum value");
refuse("a cable's width", 'wind', s => { part(s, 'hvcable').width = 0.15; }, "hvcable's width is not read here");
refuse('a pipe in a section with no width', 'lava', s => { delete part(s, 'conduit').width; }, 'conduit needs its width');
refuse('field lines over a curtain as loops', 'nl', s => { part(s, 'skyfield').form = 'loops'; }, 'field lines over a curtain are drawn as lines');
refuse('an atom as a globe', 'nl', s => { part(s, 'low').form = 'globe'; }, 'an atom is drawn as a disc');
refuse('a travelling cloud as a globe', 'nl', s => { part(s, 'cme').form = 'globe'; }, 'a travelling cloud or an atom is drawn as a disc');
refuse("a magnifier beat's caption anchor", 'wind', s => { beat(s, 'lift').caption.at = 'right'; }, 'hangs from its magnifier');
refuse("a role nothing draws (El Nino's radar is drawn as structure)", 'elnino', s => { part(s, 'sat').role = 'signal'; }, "sat's role is not read here");
accept("a role a beat's accent reads (a beat captioned on the sea with no acc)", 'elnino', s => { part(s, 'sea').role = 'water'; delete beat(s, 'site').acc; beat(s, 'site').caption = { part: 'sea' }; });
accept("a role the drawing reads (the planet's)", 'nl', s => { part(s, 'earth').role = 'ground'; });
accept("a cell's role, in a family preview (its card: its colour is its role)", 'lava', s => { bodyStub(s); part(s, 'cells').role = 'power'; }, { familyPreview: true });
refuse("a dial caption's anchor", 'lava', s => { beat(s, 'tilt').caption.at = 'foot'; }, 'hangs from its dial');
refuse("a carried tag's own time (El Nino's TIME-LAPSE in arrive, kept from wave)", 'elnino', s => { beat(s, 'arrive').tags[0].t = 0.3; }, "continues from the beat before it in every cut");
refuse("a carried tag's own phase (northern lights' NOT TO SCALE in cross)", 'nl', s => { beat(s, 'cross').tags[0].phase = 'caption'; }, 'without its own phase');
accept("the same tag's time in a cut where the beat before does not carry it (tilt opening lava's lesson)", 'lava', s => { beat(s, 'tilt').tags[0].t = 0.3; s.cuts.lesson.chapters.unshift({ title: 'Tilt', beats: ['tilt'] }); });
refuse("a frame point's anchor on a part drawn from one point (the Sun's wind)", 'nl', s => { s.shots.space.frame[1] = { part: 'wind', at: 'centre' }; }, 'is drawn from one point');
refuse("a caption's anchor on a part drawn from one point (a cloud over the sky)", 'nl', s => { beat(s, 'sky').caption = { part: 'clouds', at: 'top' }; }, 'is drawn from one point');
refuse("the long cut's xDrop", 'lava', s => { s.cuts.long.xDrop = ['tilt']; }, 'only the short cut has an X trim');
refuse("the lesson cut's xDrop", 'lava', s => { s.cuts.lesson.xDrop = ['inside']; }, 'only the short cut has an X trim');
/* ---- bubbles in a pipe are drawn only in a magnifier on it (gates fixes 4-6: blocking 2) ---- */
refuse('bubbles on a section pipe no beat magnifies', 'lava', s => { s.phen.push({ kind: 'bubbles', part: 'feeder', ch: 'G' }); }, 'no beat magnifies feeder');
refuse('the same, with a place channel', 'lava', s => { s.phen.push({ kind: 'bubbles', part: 'feeder', ch: 'G', pos: 'SRC' }); }, 'no beat magnifies feeder');
/* ---- G0: ids a beat item shares with a world tag, and twice-used tag and fact ids (gates fixes 4-6) ---- */
refuse("a label with a world tag's id", 'lava', s => { beat(s, 'inside').labels[0].id = 'sch'; }, "has a world tag's id");
refuse('two world tags with one id', 'lava', s => { s.tags.push({ id: 'sch', kind: 'NOT TO SCALE', text: 'NOT TO SCALE', from: 'inside' }); }, 'world tag id sch is used twice');
refuse('two facts with one id', 'lava', s => { s.facts.push({ ...s.facts[0] }); }, 'is used twice');
/* ---- G0: numbers on screen in any script, and numbers not written in digits ---- */
refuse('Devanagari digits in the title', 'lava', s => { s.title = 'How a ५ km lava fountain *fires*'; }, 'title: ');
refuse('Arabic-Indic digits in a world tag', 'lava', s => { s.tags[0].text = 'SCHEMATIC · BULGE ٣'; }, 'tags.0');
refuse('Thai digits in a chapter title', 'lava', s => { s.cuts.long.chapters[0].title = 'Fire ๕ times'; }, 'cuts.long.chapters.0.title');
refuse('full-width digits in a headline', 'lava', s => { s.cuts.short.headline = 'A fountain ５ km high'; }, 'cuts.short.headline');
refuse('a circled number in a chapter title', 'lava', s => { s.cuts.lesson.chapters[0].title = 'Inside ①'; }, 'cuts.lesson.chapters.0.title');
refuse('a Roman numeral in the title', 'lava', s => { s.title = 'How a lava fountain *fires* Ⅲ'; }, 'title: ');
refuse('a fraction in a headline', 'lava', s => { s.cuts.short.headline = 'Half (½) of it is gas'; }, 'cuts.short.headline');
refuse("a superscript exponent in a caption whose fact holds the base ('60 000⁶ km')", 'nl', s => { beat(s, 'shield').text = beat(s, 'shield').text.replace('60 000 km', '60 000⁶ km'); }, 'not a digit');
/* ---- G0: edge words are a pipe's ends only ---- */
refuse("a field around an edge ('above')", 'elnino', s => { s.parts.push({ id: 'jet', kind: 'field', around: 'above', form: 'lines', reach: 10 }); }, 'is an edge of the stage');
refuse("a marker at an edge ('below')", 'lava', s => { s.parts.push({ id: 'deep', kind: 'marker', at: 'below', side: 'top', distance: 0 }); }, 'is an edge of the stage');
refuse("a membrane between an edge and a part, in a family preview", 'lava', s => { bodyStub(s); part(s, 'wall').between = ['below', 'conduit']; }, 'is an edge of the stage', { familyPreview: true });
refuse("cells in an edge, in a family preview", 'lava', s => { bodyStub(s); part(s, 'cells').in = 'left'; }, 'is an edge of the stage', { familyPreview: true });
/* ---- the body family: refused until its first pack draws it, compiled as stand-ins in a family preview ---- */
refuse('a valve, a membrane, cells and a figure, outside a family preview', 'lava', bodyStub, "body family's grammar");
accept('the same in a body.organ family preview (the compose arm)', 'lava', bodyStub, { familyPreview: true });
refuse('a family preview accepts only its family declared additions', 'lava', s => { bodyStub(s); s.phen.push({ kind: 'cone', part: 'conduit' }); }, 'cone is not drawn', { familyPreview: true });
refuse("a family preview of a family with no additions (earth.volcano)", 'lava', s => { bodyStub(s); s.family = 'earth.volcano'; }, "body family's grammar", { familyPreview: true });

const rows = [];
let bad = 0;
for (const [n, s] of Object.entries(base)) {
  const r = lintOf(s), id = 'xs_' + sha256(L.canonicalJson(s)).slice(0, 12);
  const ok = r.ok && !r.msgs.length; if (!ok) bad++;
  rows.push({ case: `${n} as written`, ok, id, msgs: r.msgs });
  console.log(`${ok ? 'ok  ' : 'BAD '} ${n} as written: ${r.ok ? '0 issues' : r.msgs.join(' | ')}, ${id}`);
}
for (const c of C) {
  const s = clone(c.n); c.f(s);
  const r = lintOf(s, c.o), text = r.msgs.join(' | ');
  const ok = c.expect === 'accept' ? r.ok : !r.ok && text.includes(c.want);
  if (!ok) bad++;
  rows.push({ case: c.name, expect: c.expect, ok, where: r.where, msgs: r.msgs });
  console.log(`${ok ? 'ok  ' : 'BAD '} ${c.expect} ${c.name}: ${r.ok ? `passes${r.msgs.length ? ` (${r.msgs.length} listed: ${r.msgs[0].slice(0, 90)} ...)` : ''}` : `${r.where}: ${text.slice(0, 160)}`}`);
}
// the family preview's stand-ins run: its lesson cut is built and drawn in both aspects
{
  const s = clone('lava'); bodyStub(s);
  let msg;
  try {
    const w = L.mount(s, { familyPreview: true }); let frames = 0;
    for (const cut of ['long', 'short']) { const info = await g.load({ cut, palette: 'colour-light' }); for (let i = 0; i < 80; i++) { await g.render(info.duration * ((i * .618034) % 1)); frames++; } }
    msg = `ok   the family preview stub builds its lesson cut and draws ${frames} frames (${w.length} items listed as not drawn)`;
  } catch (e) { bad++; msg = `BAD  the family preview stub throws while drawing: ${e.message.split('\n')[0]}`; }
  rows.push({ case: 'family preview stub draws', ok: msg.startsWith('ok') }); console.log(msg);
}
// a cut's start is read: lava's lesson opens with the fountain off (start F 0); without its start the same opening
// beats draw the fountain firing (F's init is 1). If the compiler ignored a cut's start, these frames would match
{
  const opening = async spec => { L.mount(spec, {}); const info = await g.load({ cut: 'long', palette: 'colour-light' }); const h = [];
    for (const t of [2, 6, 10, 14]) h.push(sha256(g.frameSVG(Math.min(t, info.duration)))); return h; };
  const s = clone('lava'), a = await opening(s); delete s.cuts.lesson.start; const b = await opening(s);
  const differ = a.filter((x, i) => x !== b[i]).length, ok = differ === a.length;
  if (!ok) bad++;
  const msg = `${ok ? 'ok  ' : 'BAD '} lava's lesson start (F 0) is drawn: ${differ} of ${a.length} opening frames differ without it`;
  rows.push({ case: "a cut's start is drawn", ok }); console.log(msg);
}
console.log(`${C.length + 6 - bad} of ${C.length + 6} as expected`);
const a = args(); if (a.out) fs.writeFileSync(a.out, JSON.stringify({ cases: rows.length, bad, rows }, null, 1) + '\n');
process.exitCode = bad ? 1 : 0;
