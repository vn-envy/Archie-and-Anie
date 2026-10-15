import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { project, parseProject, type Project } from '../lib/studio/project';
import { sample } from '../lib/architecture/sample';
import { edgeRoutes, layout } from '../lib/architecture/render';
import { renderPresentation, presentationSvg, publicProject, shareProblem, routesFor, renderStill, removedPage, reportPage, SHARE_LIMITS, DEFAULT_ORIGIN } from '../lib/studio/presentation';
import { readmeSvg, readmeSvgProblem } from '../lib/studio/readme-svg';
import { cardSvg, carouselPages } from '../lib/studio/card';
import { networkOf } from '../lib/security/limits';
/** Shares are drawn once on the Worker from routes the publishing browser computed. This checks that those routes
 *  draw exactly what the Worker's own route search would, that the Worker only accepts well-formed routes, the size
 *  caps, the badge per plan, and the CPU a publication costs at the caps. Run: node --import tsx scripts/check-share-render.ts */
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

// Hosted pages: report link and acceptable-use line, noindex, the one inline script, and the fallback origin.
assert.match(page(), /<meta name="robots" content="noindex">/);
assert.match(page(), /acceptable use terms<\/a>\. <a href="https:\/\/x\.test\/s\/a\/report"/);
assert.match(embed(), /class="embed-report" href="https:\/\/x\.test\/s\/a\/report"/);
assert.equal(page().match(/<script>/g)?.length, 1);
assert.equal(DEFAULT_ORIGIN, 'https://archieanie.app');
assert(renderPresentation(base).includes('href="https://archieanie.app/?ref=download#studio"'));
const still = renderStill(base, { url: 'https://x.test/s/a', origin: 'https://x.test', id: 'a'.repeat(32), badge: true, report: 'https://x.test/s/a/report' });
assert(!still.includes('<script') && still.includes('/preview.png') && still.includes('?remix=' + 'a'.repeat(32)));
assert(removedPage('https://x.test', 'embed').includes('no longer available') && !removedPage('https://x.test', 'embed').includes('<script'));
const report = reportPage('https://x.test', 'a'.repeat(32), '<b>Title</b>');
assert(report.includes('&lt;b&gt;Title') && report.match(/<script>/g)?.length === 1 && report.includes("fetch('/api/shares/" + 'a'.repeat(32) + "/report'"));
pass();

// Rate limits count an IPv6 /64 once; IPv4 addresses stay separate.
assert.equal(networkOf('2001:db8:1:2:aaaa::1'), networkOf('2001:0db8:0001:0002:ffff:1:2:3'));
assert.notEqual(networkOf('2001:db8:1:2::1'), networkOf('2001:db8:1:3::1'));
assert.equal(networkOf('2001:db8::1'), '2001:db8:0:0::/64');
assert.equal(networkOf('::1'), '0:0:0:0::/64');
assert.equal(networkOf('198.51.100.9'), '198.51.100.9');
pass();
console.log(`PASS: ${count} share render checks (browser routes match the route search, route validation, caps, CPU at the caps, badge per plan, report and acceptable-use links, IPv6 /64 limits).`);
