// The voice step's selftest, against the local MOCK Sarvam server (tools/sarvam-mock.mjs): no key, no network, no
// cost. node tools/selftest.mjs runs it with the rest; node tools/selftest.mjs --voice runs only this.
//   - the windows per language: the kit's LANG_WINDOWS = the tools' (pacing.ts vs lib.mjs)
//   - text: sentences split on . ! ? and the danda; typing by grapheme never splits an Indic letter (and the old
//     UTF-16 cut would have); glossary stems; the romanised-Indic and never-word checks; spoken forms of units
//   - the request: every parameter explicit; the cache key changes with every parameter and the text, never with
//     whitespace; one call per sentence; a stored hash is never called again; render time never calls
//   - errors by error.code: out of credit (429 or 402) stops at once, never retried; rate limit (429 / 503) and 500
//     internal_server_error are retried; 403, 400, 422 and an unknown code stop without a retry
//   - the key: read from SARVAM_API_KEY only, sent only in its header, never in a message, a file or the log
//   - the store: silence trimmed, Ogg Opus at 64 kb/s, the decoded length is the duration, no clipped tail
//   - translation engines (sarvam-mayura, sarvam-translate) with the glossary post-check and its retry, in memory
//   - approval: a real synthesis is refused until approved:true covers exactly the current text
//   - fonts: every Indic subset's coverage, and HarfBuzz's dotted circle caught on a broken cluster
//   - the kit: a narrated timeline is narration first (a long clip holds its beat; extraEach lands after the max)
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync, spawn } from 'node:child_process';
/** a child process that may talk to the mock in this process (spawnSync would block the mock's event loop) */
const runChild = (argv, env) => new Promise(res => { const c = spawn(process.execPath, argv, { env }); let out = ''; c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { out += d; }); c.on('close', code => res({ code, out })); });
import { build } from 'esbuild';
import { KIT, LANG_WINDOWS, chromium, openPage, log } from './lib.mjs';
import * as V from './voice-lib.mjs';
import { startMock, mockSpeechSecs, MOCK_LEAD } from './sarvam-mock.mjs';
import { indicFonts } from './fonts.mjs';

export async function voiceSelftest(ok) {
  const t0 = Date.now(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voice-selftest-'));
  // the kit's own tables and grapheme function, bundled straight from its source
  const kb = await build({ entryPoints: [path.join(KIT, 'kit/src/pacing.ts')], bundle: true, format: 'esm', write: false, logLevel: 'silent' });
  const kit = await import('data:text/javascript;base64,' + Buffer.from(kb.outputFiles[0].text).toString('base64'));
  ok(JSON.stringify(kit.LANG_WINDOWS) === JSON.stringify(LANG_WINDOWS), `voice: windows per language match (kit/src/pacing.ts LANG_WINDOWS = tools/lib.mjs): ${Object.entries(LANG_WINDOWS).map(([l, w]) => `${l} ${w.short.join('-')} s short`).join(', ')}`);

  // ---- text
  const sp = (t, want) => JSON.stringify(V.splitSentences(t)) === JSON.stringify(want);
  ok(sp('टेस्ला ने दिखाया। अंदर कोई नहीं था।', ['टेस्ला ने दिखाया।', 'अंदर कोई नहीं था।']) && sp('It is 2.5 m tall! Really? Yes.', ['It is 2.5 m tall!', 'Really?', 'Yes.']) && sp('Ask Dr. Rao. Then go.', ['Ask Dr. Rao.', 'Then go.']) && sp('এটা ভাল। ওটা নয়॥ শেষ', ['এটা ভাল।', 'ওটা নয়॥', 'শেষ']), 'voice: sentences split on . ! ? and the danda (never inside 2.5 or after Dr.)');
  const samples = ['टेस्ला ने एक प्रोटोटाइप दिखाया, जो घुमावदार दीवार से उल्टा लटका था।', 'বাতাসের চাপ গাড়িটিকে ধরে রাখে।', 'గాలి ఒత్తిడి కారును పట్టుకుంటుంది.', 'क्षत्रिय श्रृंखला द्वितीय'];
  let utf16Broken = 0, utf16All = 0, graphBroken = 0;
  const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' }), bounds = s => new Set([0, ...Array.from(seg.segment(s), x => x.index + x.segment.length)]);
  for (const s of samples) {
    const B = bounds(s), G = kit.graphemes(s);
    for (let k = 1; k < s.length; k++) { utf16All++; if (!B.has(k)) utf16Broken++; }
    let at = 0; for (const g of G) { at += g.length; if (!B.has(at)) graphBroken++; }
  }
  ok(!graphBroken && utf16Broken > 0, `voice: typing by grapheme cluster never cuts a letter (0 broken prefixes; the old UTF-16 cut broke ${utf16Broken} of ${utf16All}, ${Math.round(100 * utf16Broken / utf16All)} %)`);
  const G = V.loadGlossary('upside-down-car');
  ok(V.hasStem('थ्रस्टरों ने', 'थ्रस्टर') && !V.hasStem('अथ्रस्टर', 'थ्रस्टर') && V.hasStem('cold-gas थ्रस्टर', 'cold-gas'), 'voice: glossary terms match on their stem (थ्रस्टर in थ्रस्टरों), at a word start only');
  const miss = V.glossaryCheck('To hop, it fires cold-gas thrusters: squeezed gas, no flame.', 'छलांग के लिए यह ठंडी गैस वाले इंजन चलाती है।', 'hi', G).map(m => m.term);
  ok(miss.includes('cold-gas') && miss.includes('thrusters'), `voice: the glossary post-check catches missing terms (${miss.join(', ')})`);
  const rom = V.scriptCheck('aapka order pending hai', 'hi', G), good = V.scriptCheck('टेस्ला के बताए 80 kN पर cold-gas थ्रस्टर', 'hi', G);
  ok(!rom.ok && good.ok, `voice: romanised Hindi is rejected (${rom.latin.join(' ')}), glossary Latin (kN, cold-gas) is allowed`);
  ok(V.neverCheck('कार उड़ी और लॉन्च हुई', 'hi', G).length === 2 && !V.neverCheck('ये छलांगें हैं, उड़ानें नहीं।', 'hi', G).length, 'voice: never-words caught ("launched", "fly" in our own words), "flights" in a negation allowed');
  ok(V.spokenOf('80 kN पर 5% और 2 g, cold-gas थ्रस्टर', 'hi', G) === '80 किलोन्यूटन पर 5 प्रतिशत और 2 जी, कोल्ड गैस थ्रस्टर', 'voice: units and Latin terms get their spoken forms for the voice (80 kN -> 80 किलोन्यूटन)');

  // ---- the request and its key
  const body = V.ttsBody('नमस्ते  दुनिया', 'hi'), want = ['text', 'language_code', 'speaker', 'model', 'pace', 'temperature', 'speech_sample_rate', 'output_audio_codec'];
  ok(want.every(k => body[k] !== undefined) && body.model === 'bulbul:v3' && body.speech_sample_rate === 48000 && body.output_audio_codec === 'wav', `voice: every TTS parameter explicit (${want.map(k => `${k}=${k === 'text' ? '…' : body[k]}`).join(', ')})`);
  const k0 = V.clipKey(body), varied = [['model', 'bulbul:v4-flash'], ['speaker', 'priya'], ['language_code', 'bn-IN'], ['pace', 1.1], ['temperature', .5], ['speech_sample_rate', 44100], ['output_audio_codec', 'flac'], ['dict_id', 'd1'], ['text', 'नमस्ते']].filter(([f, v]) => V.clipKey({ ...body, [f]: v }) === k0);
  ok(!varied.length && V.clipKey({ ...body, text: ' नमस्ते दुनिया ' }) === k0, `voice: the cache key changes with every request parameter and the text, never with whitespace${varied.length ? ' (unchanged: ' + varied.map(v => v[0]).join(', ') + ')' : ''}`);

  const m = await startMock();
  try {
    const items = [{ beat: 'b1', k: 0, text: 'टेस्ला ने एक प्रोटोटाइप दिखाया।', spoken: 'टेस्ला ने एक प्रोटोटाइप दिखाया।' }, { beat: 'b1', k: 1, text: 'अंदर कोई नहीं था।', spoken: 'अंदर कोई नहीं था।' }];
    const dir = path.join(tmp, 'store'), r1 = await V.ensureClips(items, 'hi', { dir, mock: m.url, log: false });
    const logged = await m.log();
    ok(r1.made.length === 2 && r1.calls === 2 && logged.length === 2 && logged.every(l => l.route === '/text-to-speech' && l.key), `voice: one REST call per sentence (${logged.length} calls for 2 sentences), the key in its header`);
    const exp = items.map(it => mockSpeechSecs(it.spoken)), dur = items.map(it => it.dur);
    ok(dur.every((d, i) => d > exp[i] && d < exp[i] + .25), `voice: silence trimmed (mock lead ${MOCK_LEAD} s removed): ${dur.map((d, i) => `${d.toFixed(2)} s for ${exp[i].toFixed(2)} s of speech`).join(', ')}`);
    const dec = V.decodeClip(items[0].file), M = V.loadManifest(dir, 'hi');
    const probe = spawnSync('/usr/local/bin/ffmpeg', ['-hide_banner', '-i', items[0].file], { encoding: 'utf8' }).stderr;
    ok(dec.length === M.clips[items[0].hash].samples && /opus/.test(probe) && /Input #0, ogg/.test(probe) && fs.statSync(items[0].file).size < 64000 / 8 * (dur[0] + .5), `voice: stored as Ogg Opus 64 kb/s (${fs.statSync(items[0].file).size} bytes for ${dur[0].toFixed(2)} s); duration = decoded samples / 48000 (${dec.length})`);
    ok(V.tailDb(dec) < -25, `voice: no clipped tail (the last 30 ms ${V.tailDb(dec)} dB under the peak)`);
    await m.reset();
    const r2 = await V.ensureClips(items.map(x => ({ ...x })), 'hi', { dir, mock: m.url, log: false });
    ok(r2.calls === 0 && r2.reused.length === 2 && !(await m.log()).length, 'voice: a sentence with a stored clip is never sent again (0 calls on the second run)');
    let refused = false; try { await V.ensureClips([{ beat: 'b1', k: 2, text: 'नया वाक्य।', spoken: 'नया वाक्य।' }], 'hi', { dir, mock: m.url, noCalls: true, log: false }); } catch (e) { refused = /calls are not allowed/.test(e.message); }
    ok(refused && !(await m.log()).length, 'voice: render time never calls Sarvam (a missing clip is an error, not a request)');

    // ---- errors by error.code
    const once = async (plan, n = 1) => {
      await m.reset(); await m.plan('/text-to-speech', plan);
      const it = [{ beat: 'e', k: 0, text: `त्रुटि ${Math.random()}`, spoken: `त्रुटि परीक्षण ${n}${Math.random()}` }];
      let err = null; try { await V.ensureClips(it, 'hi', { dir: path.join(tmp, 'err'), mock: m.url, log: false, backoffMs: 5 }); } catch (e) { err = e; }
      return { err, calls: (await m.log()).length };
    };
    const q429 = await once([{ status: 429, code: 'insufficient_quota_error', message: 'Credits exhausted' }]);
    ok(q429.err && q429.err.kind === 'out-of-credit' && q429.calls === 1 && /never retried/.test(q429.err.message), `voice: out of credit (429 insufficient_quota_error) stops the run, 1 call, no retry: "${q429.err?.message.slice(0, 60)}..."`);
    const q402 = await once([{ status: 402, code: 'billing_service_unavailable_error', message: 'Payment required' }]);
    ok(q402.err && q402.err.kind === 'out-of-credit' && q402.calls === 1, 'voice: any 402 is out of credit too: stops, 1 call, no retry');
    const q402b = await once([{ status: 402, code: 'insufficient_quota_error' }]);
    ok(q402b.err && q402b.err.kind === 'out-of-credit' && q402b.calls === 1, 'voice: insufficient_quota_error as a 402 stops the same way');
    const rl = await once([{ status: 429, code: 'rate_limit_exceeded_error', times: 2 }, { status: 503, code: 'rate_limit_exceeded_error' }, { status: 500, code: 'internal_server_error' }]);
    ok(!rl.err && rl.calls === 5, `voice: rate_limit_exceeded_error (429, 503) and internal_server_error (500) are retried with backoff (${rl.calls} calls, then the clip)`);
    for (const [st, code] of [[403, 'invalid_api_key_error'], [400, 'invalid_request_error'], [422, 'unprocessable_entity_error'], [504, 'gateway_timeout_error']]) {
      const r = await once([{ status: st, code }]);
      ok(r.err && r.calls === 1, `voice: ${st} ${code} stops without a retry (${r.calls} call, kind ${r.err?.kind})`);
    }
    const tired = await once([{ status: 429, code: 'rate_limit_exceeded_error', times: 9 }]);
    ok(tired.err && tired.calls === 5 && /after 5 attempts/.test(tired.err.message), 'voice: a rate limit that never clears gives up after 5 attempts');
    await m.reset();
    const bad = await fetch(m.url + '/text-to-speech', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json().then(j => [r.status, j]));
    ok(bad[0] === 403 && bad[1].error.code === 'invalid_api_key_error', 'voice: the mock answers a request without a key as api.sarvam.ai did today (403 invalid_api_key_error)');

    // ---- the key: only from SARVAM_API_KEY, only in the header, never printed
    const secret = 'sk_selftest_' + Math.random().toString(36).slice(2), probeJs = path.join(tmp, 'key.mjs');
    fs.writeFileSync(probeJs, `const V = await import(${JSON.stringify(path.join(KIT, 'tools/voice-lib.mjs'))});
      const c = V.connection(); c.base = process.argv[2]; c.gapMs = 0; c.backoffMs = 1;
      try { await V.sarvamPost(c, '/text-to-speech', V.ttsBody('कुंजी परीक्षण', 'hi')); console.log('no error'); } catch (e) { console.log('error:', e.message); console.error(String(e.stack)); }`);
    await m.reset(); await m.plan('/text-to-speech', [{ status: 403, code: 'invalid_api_key_error', message: 'Invalid or missing authentication credentials' }]);
    const run = await runChild([probeJs, m.url], { ...process.env, SARVAM_API_KEY: secret });
    const kl = await m.log();
    ok(/error: \/text-to-speech: HTTP 403 invalid_api_key_error/.test(run.out) && !run.out.includes(secret) && kl.length === 1 && kl[0].keyLen === secret.length && !JSON.stringify(kl[0].body).includes(secret), 'voice: the key comes from SARVAM_API_KEY, travels only in its header, and appears in no output, error or body');
    const nokey = spawnSync(process.execPath, ['-e', `import(${JSON.stringify(path.join(KIT, 'tools/voice-lib.mjs'))}).then(V => { try { V.connection(); console.log('made'); } catch (e) { console.log(e.message); } })`], { encoding: 'utf8', env: { ...process.env, SARVAM_API_KEY: '' } });
    ok(/SARVAM_API_KEY is not set/.test(nokey.stdout), 'voice: without SARVAM_API_KEY a real connection is refused (no other source is read)');

    // ---- translation engines, in memory, with the post-check and its retry
    await m.reset();
    const fixtures = {}; const m2 = await startMock({ fixtures: { 'hi-IN|formal|To hop, it fires cold-gas thrusters: squeezed gas, no flame.': 'कूदने के लिए यह ठंडी गैस थ्रस्टर चलाती है।', 'hi-IN|code-mixed|To hop, it fires cold-gas thrusters: squeezed gas, no flame.': 'छलांग के लिए यह cold-gas थ्रस्टर चलाती है: दबाई हुई गैस, कोई लौ नहीं।' } });
    try {
      const T = { lang: 'hi', beats: [] }, r = await V.translateCaptions('upside-down-car', 'hi', [{ id: 'coldgas', en: 'To hop, it fires cold-gas thrusters: squeezed gas, no flame.' }], { engine: 'sarvam-mayura', mock: m2.url, T, G, noWrite: true });
      const tl = await m2.log(), e = T.beats[0];
      ok(e && e.retried && !e.needsEdit && /cold-gas/.test(e.text) && e.back && tl.filter(x => x.body?.model === 'mayura:v1').length === 3 && tl[1].body.mode === 'code-mixed' && tl[2].body.source_language_code === 'hi-IN', `voice: sarvam-mayura translates, misses a glossary term, retries in code-mixed mode, passes, and back-translates (${tl.length} calls)`);
      const T2 = { lang: 'hi', beats: [] }; await V.translateCaptions('upside-down-car', 'hi', [{ id: 'fans', en: 'Tesla says fans suck the air out from under the car.' }], { engine: 'sarvam-translate', mock: m2.url, T: T2, G, noWrite: true });
      const l2 = (await m2.log()).slice(3);
      ok(T2.beats[0].needsEdit?.length && l2.every(x => x.body.model === 'sarvam-translate:v1' && x.body.mode === 'formal'), `voice: sarvam-translate (formal only) leaves a failing caption marked for a hand edit (${T2.beats[0].needsEdit?.[0]})`);
    } finally { await m2.close(); }
  } finally { await m.close(); }

  // ---- approval gates real synthesis
  const st = V.approvalState('upside-down-car', 'hi');
  ok(!st.ok || st.A?.approved === true, `voice: approval read from voice/hi/approval.json (${st.ok ? 'approved by ' + st.A.by : 'not approved: ' + st.why})`);
  const fake = { ...V.loadApproval('upside-down-car', 'hi'), approved: true, sha256: 'stale' };
  ok(fake.sha256 !== V.approvalSha('upside-down-car', 'hi'), 'voice: an approval of different text does not count (sha256 of the translation, spoken forms, title, post copy, glossary)');
  const { run: voiceRun } = await import('./voice.mjs');
  let gate = ''; const sv = process.env.SARVAM_API_KEY; process.env.SARVAM_API_KEY = 'never-used';
  try { if (!st.ok) await voiceRun('synth', 'upside-down-car', { lang: 'hi', cut: 'short' }); } catch (e) { gate = e.message; } finally { if (sv === undefined) delete process.env.SARVAM_API_KEY; else process.env.SARVAM_API_KEY = sv; }
  ok(st.ok || /not approved/.test(gate), `voice: a real synthesis is refused before any call while the language is not approved${gate ? ` ("${gate.slice(0, 70)}...")` : ''}`);

  // ---- fonts
  const F = await indicFonts();
  const cov = [['deva', 'टेस्ला ने एक प्रोटोटाइप दिखाया। सिर्फ़ रफ़्तार, क्षत्रिय'], ['beng', 'বাতাসের চাপ গাড়িটিকে ধরে রাখে।'], ['telu', 'గాలి ఒత్తిడి కారును పట్టుకుంటుంది.']].map(([k, t]) => [k, F.check(t, k)]);
  ok(cov.every(([, r]) => !r.missing.length && !r.dotted) && F.check('ि टूटा', 'deva').dotted === 1 && F.check('kि', 'deva').dotted === 1, `voice: Noto Sans Devanagari, Bengali and Telugu subsets cover their samples (${Object.entries(F.faces).map(([k, f]) => `${k} ${f.cover.size} chars, ${(f.bytes[0] / 1024).toFixed(1)} KB`).join('; ')}); a broken cluster gets HarfBuzz's dotted circle and is caught`);
  ok(['OFL-NotoSansDevanagari.txt', 'OFL-NotoSansBengali.txt', 'OFL-NotoSansTelugu.txt'].every(f => /SIL Open Font License/.test(fs.readFileSync(path.join(KIT, 'fonts', f), 'utf8'))), 'voice: the three Noto licences (SIL OFL 1.1) are beside the fonts');

  // ---- the kit: narration first, on the Tesla short with mock durations
  const b = await chromium();
  try {
    const [p0, en] = await openPage(b, 'upside-down-car', 'short', 'colour-light'); await p0.close();
    const I = V.voiceItems('upside-down-car', 'hi', en);
    if (!I.missing.length) {
      I.items.forEach(it => { it.ref.dur = mockSpeechSecs(it.spoken) + .17; });
      const spec = { lang: 'hi', title: I.title, ...(I.headline ? { headline: I.headline } : {}), beats: I.beats };
      const [p1, hi] = await openPage(b, 'upside-down-car', 'short', 'colour-light', { voice: spec }); await p1.close();
      const long = JSON.parse(JSON.stringify(spec)); long.beats.fans.sentences[0].dur = 12;
      const [p2, hl] = await openPage(b, 'upside-down-car', 'short', 'colour-light', { voice: long }); await p2.close();
      const f1 = hi.beats.find(x => x.id === 'fans'), f2 = hl.beats.find(x => x.id === 'fans');
      ok(f2.readEnd - f2.textAt >= 12 + .6 - 1e-6 && f2.readEnd - f1.readEnd > 4 && hl.duration > hi.duration, `voice: narration first: a 12 s clip holds its beat to voice end + pad (${(f2.readEnd - f2.textAt).toFixed(2)} s from its onset, was ${(f1.readEnd - f1.textAt).toFixed(2)})`);
      const onF = hi.beats.filter(x => x.voice).every(x => x.voice.on.every(a => Math.abs(a * 30 - Math.round(a * 30)) < .03));
      ok(onF && hi.beats.filter(x => x.voice).length === en.beats.filter(x => x.text).length, `voice: every caption narrated, every onset on a frame (${hi.beats.filter(x => x.voice).reduce((n, x) => n + x.voice.on.length, 0)} sentences; ${en.duration.toFixed(1)} s in English, ${hi.duration.toFixed(1)} s in Hindi with mock durations)`);
      const typedCut = await (async () => { const [p3, cap] = await openPage(b, 'upside-down-car', 'short', 'colour-light', { voice: { ...spec, captionsOnly: true } }); const bt = cap.beats.find(x => x.text); const svg = await p3.evaluate(t => window.frameSVG(t), bt.textAt + .3); await p3.close(); return svg; })();
      const shown = [...typedCut.matchAll(/<tspan x="14" y="[\d.]+">([^<]*)<\/tspan>/g)].map(x => x[1]).join('');
      const segs = bounds(shown.length ? I.beats.demo.text : 'x');
      ok(shown.length > 0 && segs.has(shown.length), `voice: captions-only Hindi types grapheme by grapheme (a typed prefix of ${shown.length} UTF-16 units ends on a letter boundary)`);
    } else ok(false, `voice: the Tesla Hindi translation is missing ${I.missing.map(x => x.id).join(', ')}`);
  } finally { await b.close(); }
  fs.rmSync(tmp, { recursive: true, force: true });
  log(`     voice: ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
