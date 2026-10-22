import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { project, parseProject, withV2, type Project } from '../lib/studio/project';
import { KIT_SHAPES } from '../lib/shapes/registry';
import type { CsId } from '../lib/shapes/types';
import { sample } from '../lib/architecture/sample';
import { edgeRoutes, layout } from '../lib/architecture/render';
import { renderPresentation, presentationSvg, publicProject, shareProblem, routesFor, renderStill, removedPage, reportPage, SHARE_LIMITS, DEFAULT_ORIGIN } from '../lib/studio/presentation';
import { readmeSvg, readmeSvgProblem } from '../lib/studio/readme-svg';
import { cardSvg, carouselPages, CARD } from '../lib/studio/card';
import { networkOf } from '../lib/security/limits';
import { mountStory } from '../lib/studio/story-player';
import { pinPlayer } from './check-render-golden';
/** Shares are drawn once on the Worker from routes the publishing browser computed. This checks that those routes
 *  draw exactly what the Worker's own route search would, that the Worker only accepts well-formed routes, the size
 *  caps, the badge per plan, the link card's layout, the CPU a publication costs at the caps, and that a change to what
 *  stored renders contain comes with a new RENDER_VERSION. Run: node --import tsx scripts/check-share-render.ts
 *  (--update records the current renders for the RENDER_VERSION in lib/studio/shares.ts). */
let count = 0;
const pass = () => count++;
const base = project(sample);
const examples = readdirSync('public/examples').filter(f => f.endsWith('.json')).map(f => { const raw = JSON.parse(readFileSync(`public/examples/${f}`, 'utf8')); return { f, p: publicProject(parseProject(JSON.stringify(raw.version === 1 ? raw : project(raw.architecture || raw)))) }; });

// Browser routes draw the same diagram as the Worker's route search (data-fallback marks only how a path was found).
const same = (p: Project) => { const routes = edgeRoutes(p.architecture, p.positions); return presentationSvg(p).replace(/ data-fallback="1"/g, '') === presentationSvg(p, routes); };
assert(same(base), 'sample');
for (const { f, p } of examples) assert(same(p), f);
const moved = { ...base, positions: Object.fromEntries([...layout(base.architecture).points].map(([id, v], i) => [id, { x: v.x + (i % 2) * 30, y: v.y }])) };
assert(same(moved), 'hand-placed positions');
pass();

// Only well-formed routes for exactly this project's edges are accepted.
const routes = edgeRoutes(base.architecture, base.positions), first = base.architecture.edges[0].id;
assert.deepEqual(routesFor(base, routes), routes);
assert.equal(routesFor(base, null), null);
assert.equal(routesFor(base, []), null);
assert.equal(routesFor(base, { ...routes, extra: 'M0 0 H10' }), null, 'unknown edge');
const { [first]: _drop, ...missing } = routes; void _drop;
assert.equal(routesFor(base, missing), null, 'missing edge');
for (const bad of ['M0 0 H10" onload="x', 'M0 0 L10 10', 'M0 0 H10 <script>', 'M0 0 H99999', 'm0 0 H10', '', 'M0 0 ' + 'H1 '.repeat(70).trim()])
    assert.equal(routesFor(base, { ...routes, [first]: bad }), null, bad.slice(0, 30));
assert.equal(routesFor(base, JSON.parse(`{${Object.keys(routes).map(k => `"${k}":"M0 0 H1"`).join(',')},"__proto__":"M0 0"}`)), null, 'prototype keys');
pass();

// Caps: the largest public copy, and a clear message beyond it.
const synth = (nodes: number, edges: number): Project => {
    const ns = Array.from({ length: nodes }, (_, i) => ({ id: `n${i}`, label: `Component ${i}`, kind: 'service' as const, description: 'Does one job and hands the result on to the next component in the chain.', evidence: '' }));
    const pairs: [number, number][] = []; for (let i = 0; i < nodes - 1; i++) pairs.push([i, i + 1]);
    outer: for (let i = 0; i < nodes; i++) for (let j = i + 2; j < nodes; j++) { if (pairs.length >= edges) break outer; pairs.push([i, j]); }
    const es = pairs.map(([a, b], k) => ({ id: `e${k}`, source: `n${a}`, target: `n${b}`, label: 'sends work', kind: 'request' as const, evidence: '', inferred: false }));
    return { ...base, architecture: { title: 'Cap check', summary: 'A diagram at the share caps.', nodes: ns, edges: es, boundaries: [], flows: [{ id: 'main', label: 'Main', description: '', edgeIds: es.slice(0, nodes - 1).map(e => e.id) }], notes: [] }, positions: {}, nodePalettes: {}, presentation: { ...base.presentation, dwell: {} }, flowId: 'main' };
};
const atCap = synth(SHARE_LIMITS.components, SHARE_LIMITS.connections);
assert.equal(shareProblem(atCap), '');
assert.match(shareProblem(synth(SHARE_LIMITS.components + 1, SHARE_LIMITS.connections)), /up to 30 components and 60 connections/);
assert.match(shareProblem(synth(SHARE_LIMITS.components, SHARE_LIMITS.connections + 1)), /up to 30 components/);
for (const { f, p } of examples) assert.equal(shareProblem(p), '', `${f} fits a public copy`);
pass();

// CPU at the caps: one diagram render plus the page and embed wrappers, as the publish request does. Elbow routes stand
// in for the browser's (the route search is what the browser does and the Worker no longer does). Median of 7, warm.
const capRoutes = Object.fromEntries(atCap.architecture.edges.map(e => { const pts = layout(atCap.architecture).points, s = pts.get(e.source)!, t = pts.get(e.target)!; return [e.id, `M${s.x} ${s.y} H${t.x} V${t.y}`]; }));
const time = (fn: () => void) => { const runs: number[] = []; for (let i = 0; i < 8; i++) { const t = performance.now(); fn(); runs.push(performance.now() - t); } return runs.slice(1).sort((a, b) => a - b)[3]; };
const publishMs = time(() => { const p = publicProject(parseProject(JSON.stringify(atCap))), svg = presentationSvg(p, capRoutes); renderPresentation(p, { url: 'https://x.test/s/a', preview: 'https://x.test/s/a/preview.png', origin: 'https://x.test', ref: 'shared-diagram', svg, report: 'https://x.test/s/a/report' }); renderPresentation(p, { url: 'https://x.test/s/a', origin: 'https://x.test', ref: 'embed', embed: true, svg }); });
const readmeMs = time(() => readmeSvg(atCap, { routes: capRoutes }));
const heavy = examples.find(e => e.f === 'prometheus.json')!.p, routedMs = time(() => presentationSvg(JSON.parse(JSON.stringify(heavy)) as Project));
console.log(`publish render at the caps (${SHARE_LIMITS.components} components, ${SHARE_LIMITS.connections} connections): ${publishMs.toFixed(1)} ms; README image ${readmeMs.toFixed(1)} ms; for comparison the Prometheus example (15 components) with the route search, as every view used to cost: ${routedMs.toFixed(1)} ms`);
// Generous bounds so a busy machine does not fail the check; the printed numbers are what matters.
assert(publishMs < 40, `publish render ${publishMs.toFixed(1)} ms`);
assert(readmeMs < 60, `README render ${readmeMs.toFixed(1)} ms`);
pass();

// Badge per plan: Espresso keeps the credit everywhere; Latte and Affogato leave without it.
const page = (badge?: boolean) => renderPresentation(base, { url: 'https://x.test/s/a', preview: 'https://x.test/s/a/preview.png', origin: 'https://x.test', ref: 'shared-diagram', badge, report: 'https://x.test/s/a/report' });
const embed = (badge?: boolean) => renderPresentation(base, { url: 'https://x.test/s/a', origin: 'https://x.test', ref: 'embed', embed: true, badge, report: 'https://x.test/s/a/report' });
assert(page().includes('Made with</small> Archie') && !page(false).includes('Made with'));
assert(embed().includes('Made with Archie &amp; Anie</a>') && !embed(false).includes('Made with'));
assert(readmeSvg(base).includes('Made with Archie &amp; Anie') && !readmeSvg(base, { badge: false }).includes('Made with'));
assert.equal(readmeSvgProblem(readmeSvg(base, { badge: false })), '');
assert(cardSvg(base).includes('Anie</text>') && !cardSvg(base, { badge: false }).includes('Anie</text>'), 'card brand line');
assert(carouselPages(base, 'https://x.test/s/a').every(s => s.includes('Anie</text>')) && carouselPages(base, 'https://x.test/s/a', { badge: false }).every(s => !s.includes('Anie</text>')), 'carousel brand');
pass();

// The link card (every share's og:image): the title, the count line and the brand never touch each other, the diagram
// or the card's edge, with and without the brand, beside a tall diagram or above a wide one. Text boxes use a generous
// glyph width (capitals, arrows and other symbols wider) so they over- rather than under-estimate; Chromium agrees.
const cardClashes = (svg: string) => {
    type Box = { s: string; x: number; y: number; w: number; h: number };
    let depth = 0, top = '';
    for (const part of svg.split(/(?=<svg\b)|(?<=<\/svg>)/)) { if (part.startsWith('<svg')) depth++; if (depth === 1) top += part; else if (depth === 2 && /^<svg\b[^>]* width="\d{1,2}"/.test(part)) top += part.match(/^<svg\b[^>]*>/)![0].replace('<svg', '<mark'); if (part.endsWith('</svg>')) depth--; }
    const num = (a: string, k: string) => Number(a.match(new RegExp(` ${k}="([-\\d.]+)"`))?.[1] ?? NaN), plain = (t: string) => t.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
    const em = (t: string) => [...t].reduce((w, ch) => w + (/[MW]|[^\x00-\x7f]/.test(ch) ? 1 : /[mw]/.test(ch) ? .84 : /[A-Z0-9]/.test(ch) ? .72 : /[\sil.,:;'|!]/.test(ch) ? .3 : .58), 0);
    const boxes: Box[] = [];
    for (const [, attrs, inner] of top.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)) {
        const size = num(attrs, 'font-size'), end = attrs.includes('text-anchor="end"');
        const lines = inner.includes('<tspan x=') ? [...inner.matchAll(/<tspan x="([-\d.]+)" y="([-\d.]+)">([\s\S]*?)<\/tspan>/g)].map(m => ({ x: +m[1], y: +m[2], t: plain(m[3]) })) : [{ x: num(attrs, 'x'), y: num(attrs, 'y'), t: plain(inner) }];
        for (const l of lines) { const w = em(l.t) * size; boxes.push({ s: l.t, x: end ? l.x - w : l.x, y: l.y - .9 * size, w, h: 1.12 * size }); }
    }
    for (const [, attrs] of top.matchAll(/<mark\b([^>]*)>/g)) boxes.push({ s: 'brand mark', x: num(attrs, 'x'), y: num(attrs, 'y'), w: num(attrs, 'width'), h: num(attrs, 'height') });
    const pm = top.match(/<rect x="([-\d.]+)" y="([-\d.]+)" width="([-\d.]+)" height="([-\d.]+)" rx="18"/)!, panel = { s: 'diagram', x: +pm[1], y: +pm[2], w: +pm[3], h: +pm[4] };
    const hit = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, out: string[] = [];
    boxes.forEach((a, i) => { if (a.x < 0 || a.x + a.w > CARD.width) out.push(`"${a.s}" leaves the card`); if (hit(a, panel)) out.push(`"${a.s}" runs into the diagram`); boxes.slice(i + 1).forEach(b => { if (hit(a, b)) out.push(`"${a.s}" overlaps "${b.s}"`); }); });
    return out;
};
const shaped = (n: number, wide: boolean, title: string): Project => { const nodes = Array.from({ length: n }, (_, i) => ({ id: `n${i}`, label: `Service ${i}`, kind: 'service' as const, description: '', evidence: '' })), edges = nodes.slice(1).map((x, i) => ({ id: `e${i}`, source: `n${i}`, target: x.id, label: 'calls', kind: 'request' as const, evidence: '', inferred: false })); return { ...base, architecture: { ...base.architecture, title, nodes, edges, boundaries: [], flows: [{ id: 'f', label: 'Main', description: '', edgeIds: edges.map(e => e.id) }] }, positions: Object.fromEntries(nodes.map((x, i) => [x.id, wide ? { x: i * 260, y: 0 } : { x: 0, y: i * 200 }])), flowId: 'f' }; };
// The review's failing case first: a paid plan's card for a wide diagram whose title reached the count line.
const reviewCase = cardSvg(shaped(6, true, 'Order processing platform overview'), { badge: false });
assert.deepEqual(cardClashes(reviewCase), [], 'paid card, wide diagram');
assert.match(reviewCase, /<text x="56" y="70" font-family="[^"]+" font-size="20"[^>]*>6 components · 1 flow · press play<\/text>/, 'without the brand, the count line takes its place');
const cardTitles = ['Payments', 'Order processing overview ok', 'Order processing platform overview for EMEA', 'A very long architecture diagram title that wraps onto two lines for sure and then some more words', 'AWS ECS, RDS and S3 reference architecture', 'API Gateway → Lambda → DynamoDB → SQS → SNS', 'GDPR DATA FLOW FOR THE CRM SYSTEM', 'WWWWWWWWWW MMMMMMMMMM WWWWWWWWWW MMMM'];
for (const [shape, make] of [['wide', (t: string) => shaped(6, true, t)], ['tall', (t: string) => shaped(6, false, t)], ['square', (t: string) => shaped(4, true, t)], ['sample', (t: string) => ({ ...base, architecture: { ...base.architecture, title: t } })]] as const)
    for (const t of cardTitles) for (const badge of [true, false]) assert.deepEqual(cardClashes(cardSvg(make(t), { badge })), [], `${shape} card, ${badge ? 'with' : 'without'} the brand: ${t}`);
for (const { f, p } of examples) for (const badge of [true, false]) assert.deepEqual(cardClashes(cardSvg(p, { badge })), [], `${f} card`);
pass();

// Hosted pages: report link and acceptable-use line, noindex, the one inline script, and the fallback origin.
assert.match(page(), /<meta name="robots" content="noindex">/);
assert.match(page(), /<a href="https:\/\/x\.test\/terms#use" target="_blank" rel="noopener">acceptable use terms<\/a>\. <a href="https:\/\/x\.test\/s\/a\/report"/);
assert.match(embed(), /class="embed-report" href="https:\/\/x\.test\/s\/a\/report"/);
assert.equal(page().match(/<script>/g)?.length, 1);
assert.equal(DEFAULT_ORIGIN, 'https://archieanie.app');
assert(renderPresentation(base).includes('href="https://archieanie.app/?ref=download#studio"'));
const still = renderStill(base, { url: 'https://x.test/s/a', origin: 'https://x.test', id: 'a'.repeat(32), badge: true, report: 'https://x.test/s/a/report' });
assert(!still.includes('<script') && still.includes('/preview.png') && still.includes('?remix=' + 'a'.repeat(32)) && still.includes('Play it in the studio'));
assert(removedPage('https://x.test', 'embed').includes('no longer available') && !removedPage('https://x.test', 'embed').includes('<script'));
const report = reportPage('https://x.test', 'a'.repeat(32), '<b>Title</b>');
assert(report.includes('&lt;b&gt;Title') && report.match(/<script>/g)?.length === 1 && report.includes("fetch('/api/shares/" + 'a'.repeat(32) + "/report'") && report.includes('https://x.test/terms#use'));
pass();

// Rate limits count an IPv6 /64 once; IPv4 addresses stay separate.
assert.equal(networkOf('2001:db8:1:2:aaaa::1'), networkOf('2001:0db8:0001:0002:ffff:1:2:3'));
assert.notEqual(networkOf('2001:db8:1:2::1'), networkOf('2001:db8:1:3::1'));
assert.equal(networkOf('2001:db8::1'), '2001:db8:0:0::/64');
assert.equal(networkOf('::1'), '0:0:0:0::/64');
assert.equal(networkOf('198.51.100.9'), '198.51.100.9');
assert.equal(networkOf('::ffff:198.51.100.9'), '198.51.100.9', 'an IPv4 address written IPv6-style is that IPv4 address');
assert.notEqual(networkOf('::FFFF:198.51.100.9'), networkOf('::ffff:198.51.100.10'));
pass();

// Stored renders are served until RENDER_VERSION changes, so whatever changes them (the renderer, palette, player or
// page wrappers) must come with a new version. Their digest for a fixed set of shares is recorded per version.
// The P3 golden policy (docs/strategy/p3-explain-anything-plan.md D10): the page and the embed are digested with the
// player the renders were recorded with (render-golden/player-golden.txt) in place of today's, so a mountStory edit,
// which every new share inlines, never moves a stored render. While mountStory is that text, the substitution must
// change nothing.
const playerPin = readFileSync('scripts/fixtures/render-golden/player-golden.txt', 'utf8'), atPin = mountStory.toString() === playerPin;
let substituted = 0;
const pinned = (html: string) => { const out = pinPlayer(html, playerPin); if (atPin) assert.equal(out, html, 'at the pin the player substitution changes nothing'); substituted++; return out; };
const version = Number(readFileSync('lib/studio/shares.ts', 'utf8').match(/export const RENDER_VERSION = (\d+);/)![1]), fixture = 'scripts/fixtures/share-renders.json';
const renders = [base, ...examples.filter(e => ['prometheus.json', 'tauri.json', 'v3-01-plant-ai-quality.json'].includes(e.f)).map(e => e.p)].flatMap(p => [true, false].flatMap(badge => {
    const routes = edgeRoutes(p.architecture, p.positions), svg = presentationSvg(p, routes), url = 'https://x.test/s/' + 'a'.repeat(32), report = url + '/report';
    return [pinned(renderPresentation(p, { url, preview: url + '/preview.png', origin: 'https://x.test', ref: 'shared-diagram', remixId: 'a'.repeat(32), badge, routes, report, svg })), pinned(renderPresentation(p, { url, origin: 'https://x.test', ref: 'embed', embed: true, badge, routes, report, svg })), readmeSvg(p, { badge, routes, svg }), renderStill(p, { url, origin: 'https://x.test', id: 'a'.repeat(32), badge, report })];
}));
const digest = createHash('sha256').update(renders.join('\u0000')).digest('hex');
if (process.argv.includes('--update')) writeFileSync(fixture, JSON.stringify({ version, digest }, null, 1) + '\n');
const recorded = JSON.parse(readFileSync(fixture, 'utf8')) as { version: number; digest: string };
assert(recorded.version === version, `RENDER_VERSION is ${version} but ${fixture} records ${recorded.version}: run this check with --update to record the new renders.`);
assert(recorded.digest === digest, `Stored share renders changed without a new RENDER_VERSION: shares already published would keep the old render. Bump RENDER_VERSION in lib/studio/shares.ts, then run this check with --update.`);
pass();

// Kit shapes at the caps (D17): 30 components, every one drawn with one of the 6 P2 shapes, so every family they use
// (blue, teal and amber). Used by the version-2 digest below and by the CPU rows after it. The ids are listed here, not
// read from the registry, so registry growth (P3 D10) never moves the version-2 digest.
const kitIds = ['cs_4db69f1e87cc', 'cs_da0bcad3d85d', 'cs_6fe5e93cf48b', 'cs_d0d3627ea857', 'cs_af37c981c0a6', 'cs_0632e4100993'] as CsId[], kitCap = ((): Project => {
    const p = synth(SHARE_LIMITS.components, SHARE_LIMITS.connections);
    const nodes = p.architecture.nodes.map((n, i) => ({ ...n, shape: kitIds[i % kitIds.length] }));
    return withV2({ ...p, architecture: { ...p.architecture, nodes, shapes: Object.fromEntries(kitIds.map(id => [id, structuredClone(KIT_SHAPES[id])])) } });
})();
assert.equal(kitIds.length, 6);assert(kitIds.every(id => Object.hasOwn(KIT_SHAPES, id)), 'the P2 six stay in the registry');assert.equal(shareProblem(kitCap), '');assert.equal(Object.keys(kitCap.architecture.shapes!).length, 6);
assert(kitIds.length <= SHARE_LIMITS.shapes);
const kitPosted = JSON.stringify(kitCap), kitRoutes = Object.fromEntries(kitCap.architecture.edges.map(e => { const pts = layout(kitCap.architecture).points, s = pts.get(e.source)!, t = pts.get(e.target)!; return [e.id, `M${s.x} ${s.y} H${t.x} V${t.y}`]; }));

// The same rule for shares that hold kit shapes (D17), on two projects as a share stores them (the public copy, page,
// embed, README image and still, with and without the badge): cs-civic.v2, whose court is drawn with the registry
// gavel, and the 30-component project above, which draws all 6 registry shapes and so every family they use. A change
// to a shape's drawn bytes (lib/architecture/kit-art.json), to how a family is coloured, or to how a version-2 diagram
// renders changes this digest, so it too needs a new RENDER_VERSION. share-renders.json above never changes for it.
// --update records both files; --update-v2 records this one alone.
const fixtureV2 = 'scripts/fixtures/share-renders-v2.json', civic = publicProject(parseProject(readFileSync('scripts/fixtures/projects/cs-civic.v2.archie.json', 'utf8')));
assert.equal(civic.version, 2, 'cs-civic publishes as version 2');
const kitShare = publicProject(parseProject(kitPosted));
assert.equal(kitShare.version, 2, 'the kit-shape project publishes as version 2');
const rendersV2 = ([[civic, edgeRoutes(civic.architecture, civic.positions)], [kitShare, kitRoutes]] as const).flatMap(([p, routes]) => [true, false].flatMap(badge => {
    const svg = presentationSvg(p, routes), url = 'https://x.test/s/' + 'a'.repeat(32), report = url + '/report';
    return [JSON.stringify(p), pinned(renderPresentation(p, { url, preview: url + '/preview.png', origin: 'https://x.test', ref: 'shared-diagram', remixId: 'a'.repeat(32), badge, routes, report, svg })), pinned(renderPresentation(p, { url, origin: 'https://x.test', ref: 'embed', embed: true, badge, routes, report, svg })), readmeSvg(p, { badge, routes, svg }), renderStill(p, { url, origin: 'https://x.test', id: 'a'.repeat(32), badge, report })];
}));
assert(rendersV2.slice(1, 4).every(r => r.includes('data-icon="cs_da0bcad3d85d"')), 'cs-civic: the page, embed and README image draw the gavel');
assert(rendersV2.slice(11, 14).every(r => kitIds.every(id => r.includes(`data-icon="${id}"`))), 'the kit-shape project: the page, embed and README image draw all 6 shapes');
const digestV2 = createHash('sha256').update(rendersV2.join('\u0000')).digest('hex');
assert.equal(substituted, 24, 'every stored page and embed (16 version-1 and 8 version-2) was digested with the pinned player');
if (process.argv.includes('--update') || process.argv.includes('--update-v2')) writeFileSync(fixtureV2, JSON.stringify({ version, digest: digestV2 }, null, 1) + '\n');
const recordedV2 = JSON.parse(readFileSync(fixtureV2, 'utf8')) as { version: number; digest: string };
assert(recordedV2.version === version, `RENDER_VERSION is ${version} but ${fixtureV2} records ${recordedV2.version}: run this check with --update to record the new renders.`);
assert(recordedV2.digest === digestV2, `Stored renders of shares with kit shapes changed without a new RENDER_VERSION. Bump RENDER_VERSION in lib/studio/shares.ts, then run this check with --update.`);
pass();

// CPU with kit shapes at the caps: the publish render (the public copy of the posted project, its diagram, the page and
// the embed) stays under the same 40 ms as above, the README image under the same 60 ms, and reading a stored
// source.json back (the project.json path: parse and the route check) under 10 ms. Kit shapes are drawn from
// lib/architecture/kit-art.json, so no request compiles; reported beside them: the link card and carousel (drawn in
// the browser), what compiling the registry would cost in a fresh process, and a whole publish in a fresh process (an
// isolate's first share).
const publishKit = () => { const p = publicProject(parseProject(kitPosted)), svg = presentationSvg(p, kitRoutes); renderPresentation(p, { url: 'https://x.test/s/a', preview: 'https://x.test/s/a/preview.png', origin: 'https://x.test', ref: 'shared-diagram', svg, report: 'https://x.test/s/a/report' }); renderPresentation(p, { url: 'https://x.test/s/a', origin: 'https://x.test', ref: 'embed', embed: true, svg }); return svg; };
assert(kitIds.every(id => publishKit().includes(`data-icon="${id}"`)), 'every shape is drawn');
const kitPublishMs = time(publishKit);
const kitReadmeMs = time(() => readmeSvg(kitShare, { routes: kitRoutes }));
const kitCardMs = time(() => cardSvg(kitShare)), kitCarouselMs = time(() => carouselPages(kitShare, 'https://x.test/s/a'));
assert(kitIds.every(id => cardSvg(kitShare).includes(`data-icon="${id}"`)), 'the link card draws every shape');
const kitSource = JSON.stringify({ project: kitShare, routes: kitRoutes });
const kitSourceMs = time(() => { const s = JSON.parse(kitSource) as { project: unknown; routes: unknown }, p = parseProject(JSON.stringify(s.project)); assert(routesFor(p, s.routes)); });
// Fresh processes (median of 3): the registry compiled cold, and one whole publish of this project cold.
const fresh = (code: string) => { const runs = [0, 1, 2].map(() => { const r = spawnSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', code], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return Number(r.stdout.trim().split('\n').at(-1)); }); return runs.sort((a, b) => a - b)[1]; };
const coldCompileMs = fresh(`import {KIT_SHAPES} from './lib/shapes/registry.ts';import {compileShape} from './lib/shapes/compile.ts';const t=performance.now();for(const s of Object.values(KIT_SHAPES))compileShape(s);console.log(performance.now()-t);`);
const coldPublishMs = fresh(`import {readFileSync} from 'node:fs';import {parseProject} from './lib/studio/project.ts';import {publicProject,presentationSvg,renderPresentation} from './lib/studio/presentation.ts';const posted=readFileSync(0,'utf8'),routes=ROUTES;const t=performance.now();const p=publicProject(parseProject(posted)),svg=presentationSvg(p,routes);renderPresentation(p,{url:'https://x.test/s/a',preview:'https://x.test/s/a/preview.png',origin:'https://x.test',ref:'shared-diagram',svg,report:'https://x.test/s/a/report'});renderPresentation(p,{url:'https://x.test/s/a',origin:'https://x.test',ref:'embed',embed:true,svg,report:'https://x.test/s/a/report'});console.log(performance.now()-t);`.replace("readFileSync(0,'utf8')", JSON.stringify(kitPosted)).replace('ROUTES', JSON.stringify(kitRoutes)));
console.log(`kit shapes at the caps (${SHARE_LIMITS.components} components drawn with the ${kitIds.length} registry shapes): publish render ${kitPublishMs.toFixed(1)} ms, README image ${kitReadmeMs.toFixed(1)} ms, project.json read ${kitSourceMs.toFixed(1)} ms; reported only: link card ${kitCardMs.toFixed(1)} ms and carousel ${kitCarouselMs.toFixed(1)} ms (in the browser), a whole publish in a fresh process ${coldPublishMs.toFixed(1)} ms, compiling the registry cold ${coldCompileMs.toFixed(1)} ms, which no request does (kit-art.json)`);
assert(kitPublishMs < 40, `publish render with kit shapes ${kitPublishMs.toFixed(1)} ms`);
assert(kitReadmeMs < 60, `README render with kit shapes ${kitReadmeMs.toFixed(1)} ms`);
assert(kitSourceMs < 10, `project.json read with kit shapes ${kitSourceMs.toFixed(1)} ms`);
pass();
console.log(`PASS: ${count} share render checks (browser routes match the route search, route validation, caps, CPU at the caps, badge per plan, link card layout, report and acceptable-use links, IPv6 /64 limits, render version; kit shapes: the version-2 render digest and CPU at the caps); ${substituted} stored pages and embeds digested with the pinned player (D10)${atPin ? ', which at the pin changes nothing' : ''}.`);
