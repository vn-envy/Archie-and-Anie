// node tools/check-tools.mjs
// The tools lane's checks (the T batch from the Anatomy skill, 19 Oct 2026); tools/selftest.mjs runs it:
//   - tools/session.mjs through its node:test file (the window's anchors, the idle cap, subagents, the null cases);
//   - crops.mjs: the partner palettes, cropBoxes on a synthetic frame (every anchor, two crop points 200 px apart, a
//     named part, the grid rule) and a crops.json written on the example page (a real render at DSF 4: the beat-mode
//     names, the times, the files, the grid, the sheet), and the same with a relative --out from another cwd (the ruled
//     per-round usage out/crops/<slug>/r<N>: the sheet's file:// URLs must be resolved);
//   - stills.mjs: the --at parser and resolver on a fixed timeline, the transition ranges and their sampling, and
//     --sheet with a relative --out from another cwd;
//   - parts.mjs: the summary, the problems and the table on a synthetic manifest;
//   - new-topic.mjs: the scaffold's three new headings and PROGRESS.md's sections, written to a temp folder, and that
//     rules.mjs still refuses the scaffold;
//   - ledger.mjs dayRecord and lib.mjs kitFingerprint (the shape of the day's cost and kit record);
//   - deliver.mjs: the BRIEF on a synthetic run (every line of DAILY.md step 9's list), its review line unticked on
//     the fresh scaffold PROGRESS.md (whose prose names the tags) and counting a filled section's list items once each.
// Prints one line per check (ok / FAIL) and exits 1 on any failure.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { KIT, log, kitFingerprint } from './lib.mjs';
import { partnerPalette, cropBoxes, crops, beatMid, holdMid } from './crops.mjs';
import { stills, parseAt, resolveAt, transitionRanges, transitionTimes } from './stills.mjs';
import { summarise, partsProblems, partsTable, GROUPS } from './parts.mjs';
import { scaffold } from './new-topic.mjs';
import { topicProblems } from './rules.mjs';
import { dayRecord } from './ledger.mjs';
import { brief } from './deliver.mjs';

const t0 = Date.now(), fails = [];
const ok = (cond, what) => { if (!cond) fails.push(what); log(`${cond ? 'ok  ' : 'FAIL'} tools: ${what}`); return cond; };
const throws = (fn, re) => { try { fn(); return false; } catch (e) { return re.test(e.message); } };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'check-tools-'));

// ---------- session.mjs: its own node:test file
{
  const r = spawnSync(process.execPath, ['--test', path.join(KIT, 'tools/session.test.mjs')], { encoding: 'utf8' });
  const pass = +(/^# pass (\d+)/m.exec(r.stdout) || [])[1] || 0, fail = +(/^# fail (\d+)/m.exec(r.stdout) || [])[1];
  ok(r.status === 0 && pass >= 4 && fail === 0, `session.mjs: node --test tools/session.test.mjs (${pass} passed, ${fail ?? '?'} failed${r.status ? `, exit ${r.status}: ${(r.stderr || r.stdout).trim().split('\n').slice(-3).join(' | ')}` : ''})`);
}

// ---------- crops.mjs
{
  const pairs = [['colour-light', 'colour-dark'], ['mono-light', 'mono-dark'], ['archie-light', 'archie-dark'], ['anie-light', 'anie-dark']];
  ok(pairs.every(([a, b]) => partnerPalette(a) === b && partnerPalette(b) === a), `partnerPalette: ${pairs.map(p => p.join(' <-> ')).join(', ')}`);
  // a synthetic 16:9 frame: a caption leader, a label leader, a cone and a part leader (never cropped), three crop
  // points of which two sit within 200 px of each other
  const r = { leaders: [{ id: 'cap:x', x0: 900, y0: 500, x1: 1200, y1: 600 }, { id: 'lab', x0: 300, y0: 300, x1: 500, y1: 200 }, { id: 'cone:z', x0: 700, y0: 700, x1: 800, y1: 800 }, { id: 'pl', x0: 1000, y0: 1000, x1: 1100, y1: 1050, part: 1 }],
    crops: [{ kind: 'disc', x: 1500, y: 300 }, { kind: 'pipe-end', x: 1500, y: 900 }, { kind: 'pipe-end', x: 1550, y: 950 }] };
  const B = cropBoxes(r, '16x9');
  ok(B.map(b => b.id).join(' ') === 'caption lab pipe-end-1 disc-1' && B[0].x === 660 && B[0].y === 365 && B.every(b => b.w === 480 && b.h === 270), `cropBoxes: the caption, every label, then two crop points >= 200 px apart (pipe end first): ${B.map(b => b.id).join(', ')}`);
  const C = cropBoxes({ leaders: [{ id: 'lab', x0: 10, y0: 10, x1: 50, y1: 50 }, { id: 'lab2', x0: 20, y0: 15, x1: 50, y1: 50 }] }, '9x16', { parts: [{ id: 'rail 1', x: 540, y: 960 }], grid: { top: 390, boxes: [[100, 500, 50, 50], [900, 1800, 300, 300]] } });
  ok(C.map(b => b.id).join(' ') === 'lab part-rail-1 g1x1' && C[0].x === 0 && C[0].y === 0 && C[2].x === 0 && C[2].y === 390, `cropBoxes: a window clamps to the frame, a second anchor within 24 px is the same window, --part gives part-<id>, the grid keeps a window holding half a box and skips one a box barely enters: ${C.map(b => b.id).join(', ')}`);
  ok(cropBoxes({ leaders: [] }, '16x9').map(b => b.id).join() === 'centre', 'cropBoxes: a frame with nothing to anchor on gets its centre');
  const info = { beats: [{ id: 'a', text: 'x', textAt: 10, readEnd: 20, a: 8, b: 21 }, { id: 'hold', hold: true, text: '', a: 30, b: 36 }] };
  ok(beatMid(info).join() === '15' && holdMid(info).join() === '33', 'beatMid / holdMid: the caption mid-hold and the hold\'s middle');
}
// a real render: one beat of the example at DSF 4 with the grid, into a temp folder; crops.json carries every crop
{
  const out = path.join(tmp, 'crops');
  let res = null, err = '';
  try { res = await crops('wind-turbine', 'short', 'colour-light', i => [beatMid(i)[2]], { out, grid: true }); } catch (e) { err = e.message; }
  const J = res && JSON.parse(fs.readFileSync(path.join(out, 'crops.json'), 'utf8'));
  const good = J && J.crops.length >= 2 && J.crops.every(c => typeof c.t === 'number' && c.beat && c.box && /^short-colour-light-[a-z0-9-]+-[a-z0-9-]+\.png$/.test(c.file) && !/-t\d/.test(c.file) && fs.existsSync(path.join(out, c.file)))
    && J.crops.some(c => c.box === 'caption') && J.crops.some(c => /^g\dx\d$/.test(c.box)) && fs.existsSync(res.sheet) && J.dsf === 4;
  ok(!!good, `crops.json on the example page: ${J ? `${J.crops.length} crops of beat ${J.crops[0].beat} at ${J.crops[0].t} s (${J.crops.map(c => c.box).join(', ')}), beat-mode names, every file written, the sheet` : 'no crops.json: ' + err}`);
}
// the ruled per-round usage, a relative --out (out/crops/<slug>/r<N>) from another cwd: the PNGs, crops.json and the
// sheet land under that cwd (a file:// URL takes no relative path: the sheet is written and shot from the resolved one)
{
  const cwd = process.cwd(); process.chdir(tmp);
  let res = null, err = '';
  try { res = await crops('wind-turbine', 'short', 'colour-light', i => [beatMid(i)[2]], { out: 'rel/crops/r1', noBuild: true }); } catch (e) { err = e.message; }
  process.chdir(cwd);
  const d = path.join(tmp, 'rel', 'crops', 'r1'), jf = path.join(d, 'crops.json');
  const J = fs.existsSync(jf) ? JSON.parse(fs.readFileSync(jf, 'utf8')) : null;
  ok(!!res && res.sheet === path.join(d, 'short-colour-light-crops.jpg') && fs.existsSync(res.sheet) && !!J && J.crops.length >= 1 && J.crops.every(c => fs.existsSync(path.join(d, c.file))), `crops: a relative --out from another cwd lands under it, sheet and crops.json included${res ? ` (${J ? J.crops.length : 0} crops in ${path.relative(tmp, d)})` : ': ' + err}`);
}
// stills --sheet with a relative --out from another cwd (the same file:// rule on its sheet)
{
  const cwd = process.cwd(); process.chdir(tmp);
  let res = null, err = '';
  try { res = await stills('wind-turbine', 'short', 'colour-light', [5], { out: 'rel/stills', sheet: true, sheetName: 'check', noBuild: true }); } catch (e) { err = e.message; }
  process.chdir(cwd);
  const d = path.join(tmp, 'rel', 'stills');
  ok(!!res && res.files.length === 1 && res.files[0].file === path.join(d, 'short-colour-light-t5.00.png') && fs.existsSync(res.files[0].file) && res.sheet === path.join(d, 'short-colour-light-sheet-check.jpg') && fs.existsSync(res.sheet), `stills: a relative --out from another cwd lands under it, the sheet included${err ? ': ' + err : ''}`);
}

// ---------- stills.mjs: --at and --transitions on a fixed timeline
{
  const info = { cut: 'long', duration: 200, titleCard: { at: .5, morphA: 7, morphB: 7.7 },
    chapters: [{ title: 'A', card: null }, { title: 'B', card: { a: 25.4, textAt: 25.85, out: 29.9, b: 30.35 } }],
    beats: [{ id: 'loop', a: 30.45, b: 50.95, M: 2.5, moveEnd: 32.95, textAt: 36.85, readEnd: 49.35, items: [{ id: 'th', at: 39.65, out: 49.75 }], hand: null },
      { id: 'library', a: 100, b: 120, M: 0, moveEnd: 100, textAt: 101, readEnd: 110, items: [{ id: 'lb', at: 101.2, out: 110 }], hand: { a: 105, land: 106, end: 107, out: 108 } }] };
  const P = parseAt('loop:textAt+1.5, library:at(lb)+1.8,library:hand.land-0.25');
  ok(P.length === 3 && P[0].beat === 'loop' && P[0].field === 'textAt' && P[0].offset === 1.5 && P[1].field === 'at' && P[1].arg === 'lb' && P[2].field === 'hand.land' && P[2].offset === -.25, '--at parses <beat>:<field>[(item)][+-secs], comma-separated');
  const R = resolveAt(info, 'loop:textAt+1.5,library:at(lb)+1.8,library:hand.land-0.25,loop:out(th)');
  ok(R.map(x => x.t).join() === '38.35,103,105.75,49.75', `--at resolves on the timeline: ${R.map(x => `${x.label} = ${x.t}`).join(', ')}`);
  ok(throws(() => resolveAt(info, 'nope:a'), /no beat "nope"/) && throws(() => resolveAt(info, 'loop:at(zz)'), /no item "zz"/) && throws(() => resolveAt(info, 'loop:bogus'), /no time bogus/) && throws(() => parseAt('loop textAt'), /is not <beat>/) && throws(() => resolveAt(info, 'loop:hand.land'), /no time hand.land/), '--at names an unknown beat, item or field (and a beat without a hand) in one line');
  const T = transitionRanges(info);
  ok(T.map(r => `${r.id} ${r.a}-${r.b}`).join(', ') === 'title-morph 6.7-8, card-2-in 25.1-26.15, card-2-out 29.6-30.65, loop-move 30.15-33.25, library-hand 104.7-107.3', `--transitions: the title morph, each card's in and out, every move and hand-off, padded 0.3 s: ${T.map(r => r.id).join(', ')}`);
  const N = transitionTimes(info), expect = T.reduce((k, r) => k + Math.floor((r.b - r.a) / .1 + 1e-6) + 1, 0);
  ok(N.length === expect && N[0] === 6.7 && N.every((t, i) => !i || t > N[i - 1]), `--transitions samples every 0.1 s: ${N.length} stills over ${T.length} ranges`);
}

// ---------- parts.mjs on a synthetic manifest
{
  const few = [{ beat: 'site', t: 12, parts: [{ id: 'slab', group: 'base' }, { id: 'post', group: 'structure', lit: true }, { id: 'odd', group: 'trim' }] }];
  const s = summarise(few[0].parts);
  ok(s.total === 3 && s.groups.base.join() === 'slab' && s.groups.trim.join() === 'odd' && s.lit.join() === 'post' && s.empty.join() === 'mechanism,controls,subject', 'parts: the summary by group, the lit ids, the empty groups');
  const P = partsProblems(few, 40);
  ok(P.length === 2 && /names 3 part\(s\), under the floor of 40/.test(P[0]) && /has no mechanism, controls, subject part/.test(P[1]), `parts: a thin manifest fails the floor and the empty groups (${P.length} problems)`);
  const many = [{ beat: 'a', t: 1, parts: GROUPS.flatMap(g => Array.from({ length: 9 }, (_, i) => ({ id: `${g}-${i}`, group: g }))) }];
  const tbl = partsTable(many);
  ok(!partsProblems(many, 40).length && /^\| Group \| Count \| Parts \|/.test(tbl) && /\| base \| 9 \| base-0, /.test(tbl) && /Total: 45 named parts/.test(tbl), 'parts: 45 parts over five groups pass, and the script.md table carries the counts');
}

// ---------- new-topic.mjs: the scaffold in a temp folder
{
  const dir = path.join(tmp, 'zz-scaffold-test');
  scaffold(dir, 'zz-scaffold-test', 'How a *test* scaffolds');
  const sm = fs.readFileSync(path.join(dir, 'script.md'), 'utf8'), pr = fs.readFileSync(path.join(dir, 'PROGRESS.md'), 'utf8');
  const H = ['## The world', '## Parts list', '## Size'], S = ['## size', '## timings', '## done', '## next', '## open decisions', '## review rounds', '## kit work made today'];
  ok(H.every(h => sm.includes(h)) && S.every(h => pr.includes(h)), `new-topic: script.md has ${H.join(', ')}; PROGRESS.md has ${S.length} sections`);
  const probs = topicProblems(dir);
  ok(probs.some(p => /still the scaffold/.test(p)) && /\|\s*\.\.\.\s*\|/.test(sm) && !/https?:\/\//.test(sm), 'new-topic: the parts table\'s unfilled rows keep rules.mjs refusing the scaffold; no URL in script.md');
  ok(!fs.existsSync(path.join(KIT, 'topics', 'zz-scaffold-test')), 'new-topic: the check wrote nothing under topics/');
}

// ---------- ledger.mjs dayRecord and lib.mjs kitFingerprint
{
  const fp = kitFingerprint();
  ok((fp.kit === null || /^[0-9a-f]{40}$/.test(fp.kit)) && Array.isArray(fp.changed) && Array.isArray(fp.kitFiles) && typeof fp.kitDirty === 'boolean' && fp.kitFiles.every(f => !f.startsWith('topics/') && f !== 'ledger.json'), `kitFingerprint: kit ${fp.kit ? fp.kit.slice(0, 10) : 'null'}, ${fp.changed.length} changed path(s), ${fp.kitFiles.length} outside topics/ and the ledger`);
  const d = dayRecord({ page: 'p1', kit: 'k1', kitDirty: false }, { session: null }), d2 = dayRecord({}, { session: { minutes: 95, tokens: 1240000 } });
  ok(d.minutes === null && d.tokens === null && d.page === 'p1' && d.kit === 'k1' && d.kitDirty === false && d2.minutes === 95 && d2.tokens === 1240000 && d2.page === null && (d2.kit === fp.kit), 'dayRecord: nulls without a transcript, the run\'s page / kit / kitDirty, else measured now');
}

// ---------- deliver.mjs: the BRIEF on a synthetic run
{
  const run = path.join(tmp, '2030-01-01-zz-brief');
  fs.mkdirSync(path.join(run, 'long'), { recursive: true }); fs.mkdirSync(path.join(run, 'short'), { recursive: true });
  fs.writeFileSync(path.join(run, 'long', 'timeline.json'), '{}'); fs.writeFileSync(path.join(run, 'short', 'timeline.json'), '{}');
  fs.writeFileSync(path.join(run, 'run.json'), JSON.stringify({ date: '2030-01-01', slug: 'zz-brief', qaVersion: 4, kit: 'abcdef0123456789', kitDirty: false, durations: { long: 300, short: 130 }, files: { short: '/x/zz-brief-vertical-9x16.mp4' }, timings: { build: 1, qa: 2 }, totalSeconds: 5 }));
  fs.writeFileSync(path.join(run, 'qa.json'), JSON.stringify({ ok: true, qaVersion: 4, held: 0, reports: [{ name: 'zz-brief long (16x9, colour-light) static', checks: [{ id: 'parts', ok: true, detail: 'at least 50 solids on screen under cap:site at 0:10.0 (floor 40)' }] }, { name: 'zz-brief short (9x16, mono-dark) static', checks: [{ id: 'parts', ok: true, detail: 'at least 44 solids on screen under cap:site at 0:05.0 (floor 40)' }] }] }));
  const L = brief(run, { session: null }), has = re => L.some(l => re.test(l));
  const want = [/^BRIEF zz-brief 2030-01-01/, /\[x\] QA GREEN at QA v4 \(2 reports\)/, /sync:/, /selftest passed today/, /review round: no PROGRESS\.md/, /frames and crops on record: long 0 stills, short 0 stills.*crops: long none, short none/, /\[x\] parts floor: long: at least 50 solids.*; short: at least 44 solids/, /size tier: \(write it/, /minutes and tokens: no session transcript/, /beats dropped/, /dated 2030-01-01, after today/, /push: after step 8/, /uncommitted/, /\[x\] X: zz-brief-vertical-9x16\.mp4 \(the vertical cut, 2:10, fits 2:20\)/];
  const missing = want.filter(re => !has(re));
  ok(L.length === 14 && !missing.length, `BRIEF: ${L.length} lines, every line of DAILY.md step 9's list${missing.length ? '; missing ' + missing.map(String).join(' ') : ''}`);
  // the review line reads only the list items under "## review rounds": the fresh scaffold (its prose names the three
  // tags) leaves it unticked; a filled section counts each tagged item once, a tag in prose never
  const sc = path.join(tmp, 'zz-scaffold-test'), pf = path.join(sc, 'PROGRESS.md'), rl = L2 => L2.find(l => /review round:/.test(l)) || '';
  const fresh = rl(brief(run, { session: null, topicDir: sc }));
  ok(/^\[ \] review round: no findings listed/.test(fresh), `BRIEF: the scaffold PROGRESS.md leaves the review line unticked: ${fresh.slice(0, 60)}`);
  const filled = '- FACTS 1: the 12 MW figure, long, 0:42 (r1/b03.png): BLOCKING, fixed\n- FRAMES 1: the hub spoke floats, short, 0:31 (r1/b05.png): NON-BLOCKING\n  - FRAMES 2: the leader on the nacelle, long, 1:10 (r1/b07.png): KEPT WITH REASON, it ends on the plate\n2. FRAMES 3: a bare face at 4x, long, 1:52 (r1/b09.png): BLOCKING, fixed\nThe round found four items, two BLOCKING and one KEPT WITH REASON, in prose.\n';
  fs.writeFileSync(pf, fs.readFileSync(pf, 'utf8').replace('## kit work made today', filled + '\n## kit work made today'));
  const done = rl(brief(run, { session: null, topicDir: sc }));
  ok(/^\[x\] review round: 4 item\(s\) in PROGRESS\.md \(2 BLOCKING, 1 NON-BLOCKING, 1 KEPT WITH REASON\)/.test(done), `BRIEF: a filled review section counts its list items once each, never its prose: ${done.slice(0, 80)}`);
}

fs.rmSync(tmp, { recursive: true, force: true });
log(`\ncheck-tools: ${fails.length ? fails.length + ' FAILED' : 'all passed'} in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
fails.forEach(f => log('  - ' + f));
process.exit(fails.length ? 1 : 0);
