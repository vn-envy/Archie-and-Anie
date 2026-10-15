import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { createHash, randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { project } from '../lib/studio/project';
import { sample } from '../lib/architecture/sample';
import { edgeRoutes } from '../lib/architecture/render';
/** Sharing end to end on a local Worker: publication, the stored render every view is served from, privacy, embeds,
 *  oEmbed, the README image, rate limits per IPv6 /64, reports, admin takedown and the branded 404, and the credit
 *  per plan. Usage: node --import tsx scripts/check-shares.ts http://127.0.0.1:8787 [--state .wrangler/state]
 *  With --state (the runtime's --persist-to directory, started with --var ADMIN_EMAILS:admin@example.test), it also
 *  seeds a Latte account and an admin to check the credit per plan and the takedown. */
const base = process.argv[2] || 'http://localhost:5189', state = process.argv.includes('--state') ? process.argv[process.argv.indexOf('--state') + 1] : '';
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname))
    throw Error('This test is restricted to a local Worker.');
let count = 0;
const pass = () => count++;
const crc = (b: Buffer) => { let c = 0xffffffff; for (const n of b) {
    c ^= n;
    for (let i = 0; i < 8; i++)
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
} return (c ^ 0xffffffff) >>> 0; };
function chunk(type: string, data: Buffer) { const t = Buffer.from(type), length = Buffer.alloc(4), sum = Buffer.alloc(4); length.writeUInt32BE(data.length); sum.writeUInt32BE(crc(Buffer.concat([t, data]))); return Buffer.concat([length, t, data, sum]); }
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(1200);
ihdr.writeUInt32BE(627, 4);
ihdr[8] = 8;
ihdr[9] = 2;
const pixels = Buffer.alloc((1200 * 3 + 1) * 627, 240);
for (let i = 0; i < 627; i++)
    pixels[i * (1200 * 3 + 1)] = 0;
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(pixels)), chunk('IEND', Buffer.alloc(0))]);
const p = project(sample);
p.architecture.nodes[0].evidence = 'PRIVATE_EVIDENCE_TEST';
p.architecture.notes = ['PRIVATE_NOTE_TEST'];
const routes = edgeRoutes(p.architecture, p.positions);
const body = { publish: true, project: p, routes, preview: 'data:image/png;base64,' + png.toString('base64') };
// Each run publishes from its own address, so limits left by an earlier run on a warm state never interfere.
const ip = `198.51.${randomBytes(1)[0]}.${randomBytes(1)[0]}`;
// Local wrangler answers the request after an early-rejected large upload with a synthetic 503
// ("worker restarted mid-request") and never retries POSTs itself; that is the dev proxy, not the
// Worker, so retry exactly that response once.
const send = async (path: string, data: unknown, o: { origin?: string; ip?: string; cookie?: string; method?: string } = {}): Promise<Response> => { for (let attempt = 0;; attempt++) { await new Promise(r => setTimeout(r, 300)); const r = await fetch(base + path, { method: o.method || 'POST', headers: { 'Content-Type': 'application/json', origin: o.origin || base, connection: 'close', 'cf-connecting-ip': o.ip || ip, ...(o.cookie ? { cookie: `aa-wallet-local=${o.cookie}` } : {}) }, body: JSON.stringify(data) }); const text = await r.text(); if (r.status === 503 && text.includes('restarted mid-request') && !attempt) continue; return new Response(text, { status: r.status, headers: r.headers }); } };
const post = (data: unknown, origin = base, cookie?: string) => send('/api/shares', data, { origin, cookie });
// Seeding through wrangler takes seconds, long enough for the dev proxy to drop an idle pooled socket: retry once.
const get = (url: string, init?: RequestInit) => fetch(url, init).catch(() => fetch(url, init));
const sha = (s: string) => createHash('sha256').update(s).digest();
/** The CSP must allow exactly the page's one inline script, by hash. */
const scriptAllowed = (html: string, csp: string) => { const at = html.indexOf('<script>'), script = html.slice(at + 8, html.indexOf('</script>', at)); return csp.includes(`'sha256-${sha(script).toString('base64')}'`); };
assert.equal((await post(body, 'https://other.test')).status, 403);
pass();
const invalid = await post(null);
assert.equal(invalid.status, 400, await invalid.text());
pass();
assert.equal((await post({ ...body, preview: 'data:image/png;base64,A===' })).status, 400);
pass();
assert.equal((await post({ ...body, preview: 'data:image/png;base64,' + png.subarray(0, 24).toString('base64') })).status, 400);
pass();
// The Worker never routes a new share: no routes, or routes for other edges, is refused.
const noRoutes = await post({ ...body, routes: undefined });
assert.equal(noRoutes.status, 400);
assert.match(await noRoutes.text(), /Reload the studio/);
assert.equal((await post({ ...body, routes: { ...routes, [p.architecture.edges[0].id]: 'M0 0 H1"><script>' } })).status, 400);
pass();
// Over the caps: a clear 413, before anything is stored.
const big = project({ ...sample, nodes: Array.from({ length: 31 }, (_, i) => ({ id: `n${i}`, label: `Node ${i}`, kind: 'service' as const, description: '', evidence: '' })), edges: Array.from({ length: 30 }, (_, i) => ({ id: `e${i}`, source: `n${i}`, target: `n${i + 1}`, label: '', kind: 'request' as const, evidence: '', inferred: false })), flows: [], boundaries: [] });
const tooBig = await post({ ...body, project: big, routes: Object.fromEntries(big.architecture.edges.map(e => [e.id, 'M0 0 H10'])) });
assert.equal(tooBig.status, 413);
assert.match(await tooBig.text(), /up to 30 components/);
pass();
const published = await post(body);
assert.equal(published.status, 201, await published.clone().text());
const data = await published.json() as {
    id: string;
    token: string;
    url: string;
};
pass();
// Drawn at publication: the very first view is already the stored copy, and so is every later one.
const page = await fetch(data.url), html = await page.text(), csp = page.headers.get('content-security-policy') || '';
assert.equal(page.status, 200);
assert.equal(page.headers.get('x-share-render'), 'stored', 'the page was drawn when it was published');
assert.match(html, /og:image/);
assert.match(csp, /script-src 'sha256-[A-Za-z0-9+/=]+'; /);
assert(scriptAllowed(html, csp), 'the CSP hash matches the inline script');
assert(!html.includes('PRIVATE_EVIDENCE_TEST'));
assert(!html.includes('PRIVATE_NOTE_TEST'));
assert.match(page.headers.get('cache-control') || '', /public, max-age=60/);
assert.match(html, /<meta name="robots" content="noindex">/);
assert.match(html, /acceptable use terms<\/a>\. <a href="[^"]+\/s\/[a-f0-9]{32}\/report"/);
assert(html.includes('Made with</small> Archie'), 'an anonymous share carries the credit');
const timings: number[] = [];
for (let i = 0; i < 5; i++) { const t = performance.now(), again = await fetch(data.url); assert.equal(again.headers.get('x-share-render'), 'stored'); assert.equal(await again.text(), html); timings.push(performance.now() - t); }
console.log(`stored page views: ${timings.map(t => t.toFixed(0)).join(', ')} ms wall (local runtime)`);
pass();
const preview = await fetch(data.url + '/preview.png');
assert.equal(preview.status, 200);
assert.equal(preview.headers.get('content-type'), 'image/png');
assert.deepEqual(Buffer.from(await preview.arrayBuffer()), png);
pass();
// The full page may only be framed by the site; the embed player by anyone, and it says so in CSP.
assert.match(page.headers.get('content-security-policy') || '', /frame-ancestors 'self'/);
assert.equal(page.headers.get('x-frame-options'), 'DENY');
// The /e exclusion in next.config.ts must not open the homepage (studio and wallet) to framing.
const home = await fetch(`${base}/`);
assert.equal(home.headers.get('x-frame-options'), 'DENY', 'homepage must not be frameable');
assert.match(home.headers.get('content-security-policy') || '', /frame-ancestors 'none'/);
assert.match(html, /<link rel="alternate" type="application\/json\+oembed" href="[^"]+\/api\/oembed\?url=/);
assert.match(html, /og:site_name/);
assert.match(html, /twitter:description/);
const embed = await fetch(base + '/e/' + data.id), embedCsp = embed.headers.get('content-security-policy') || '', embedHtml = await embed.text();
assert.equal(embed.status, 200);
assert.equal(embed.headers.get('x-share-render'), 'stored');
assert.equal(embed.headers.get('x-frame-options'), null, 'embed must not send X-Frame-Options');
assert.match(embedCsp, /^default-src 'none'; script-src 'sha256-[A-Za-z0-9+/=]+'; /);
assert(scriptAllowed(embedHtml, embedCsp));
assert.match(embedCsp, /frame-ancestors \*$/);
assert.match(embedHtml, /Open full view/);
assert.match(embedHtml, /\?ref=embed#studio/);
assert.match(embedHtml, /class="embed-report" href="[^"]+\/report"/);
assert(!embedHtml.includes('PRIVATE_EVIDENCE_TEST') && !embedHtml.includes('Remix this diagram'));
pass();
const oembed = await fetch(`${base}/api/oembed?url=${encodeURIComponent(data.url)}&maxwidth=600`), meta = await oembed.json() as Record<string, unknown>;
assert.equal(oembed.status, 200);
assert.equal(meta.type, 'rich');
assert.equal(meta.width, 600);
assert.equal(meta.title, p.architecture.title);
assert.match(String(meta.html), new RegExp(`<iframe src="[^"]+/e/${data.id}"`));
assert.equal((await fetch(`${base}/api/oembed?url=${encodeURIComponent('https://evil.test/s/' + data.id)}`)).status, 404);
assert.equal((await fetch(`${base}/api/oembed?url=${encodeURIComponent(data.url)}&format=xml`)).status, 501);
pass();
// The README image is drawn on its first request, then served from storage.
const animated = await fetch(data.url + '/animated.svg'), svg = await animated.text();
assert.equal(animated.status, 200);
assert.equal(animated.headers.get('x-share-render'), 'drawn');
assert.match(animated.headers.get('content-type') || '', /^image\/svg\+xml/);
assert.equal(animated.headers.get('content-security-policy'), "default-src 'none'; style-src 'unsafe-inline'");
assert.match(animated.headers.get('cache-control') || '', /public/);
assert(svg.includes('<animateMotion') && !svg.includes('<script') && !svg.includes('PRIVATE_EVIDENCE_TEST') && svg.includes('Made with Archie'));
const animated2 = await fetch(data.url + '/animated.svg');
assert.equal(animated2.headers.get('x-share-render'), 'stored');
assert.equal(await animated2.text(), svg);
const remix = await fetch(data.url + '/project.json'), remixed = await remix.json() as typeof p;
assert.equal(remix.status, 200);
assert.equal(remixed.architecture.title, p.architecture.title);
assert(!JSON.stringify(remixed).includes('PRIVATE_EVIDENCE_TEST'));
pass();
// Rate limits count an IPv6 /64 once: rotating the interface id does not reset them; another /64 is separate.
const net = `2001:db8:${randomBytes(2).toString('hex')}:${randomBytes(2).toString('hex')}`;
for (let i = 1; i <= 8; i++) assert.equal((await send('/api/shares', null, { ip: `${net}::${i.toString(16)}` })).status, 400, `publish ${i} within the hourly limit`);
assert.equal((await send('/api/shares', null, { ip: `${net}::ffff` })).status, 429, 'a ninth from the same /64 is limited');
assert.equal((await send('/api/shares', null, { ip: `2001:db8:${randomBytes(2).toString('hex')}:1::1` })).status, 400, 'another /64 is not');
pass();
// Reports: a closed reason, rate-limited, only for live shares; the form page is noindex and never framed.
const reportPage = await fetch(data.url + '/report'), reportHtml = await reportPage.text();
assert.equal(reportPage.status, 200);
assert.match(reportPage.headers.get('content-security-policy') || '', /script-src 'nonce-[a-f0-9]{32}'; .*connect-src 'self'; .*frame-ancestors 'none'/);
assert(reportHtml.includes(p.architecture.title) && reportHtml.includes('name="reason"'));
const report = (data: unknown, id = (data as { id?: string }).id || '', o: { origin?: string; ip?: string } = {}) => send(`/api/shares/${id}/report`, data, o);
assert.equal((await report({ reason: 'phishing' }, data.id, { origin: 'https://other.test' })).status, 403);
assert.equal((await report({ reason: 'bad' }, data.id)).status, 400);
assert.equal((await report({ reason: 'spam' }, 'f'.repeat(32))).status, 404);
assert.equal((await report({ reason: 'phishing', detail: 'Fake bank sign-in' }, data.id)).status, 201);
const reporter = `203.0.113.${randomBytes(1)[0]}`;
for (let i = 0; i < 5; i++) assert.equal((await report({ reason: 'spam' }, data.id, { ip: reporter })).status, 201);
assert.equal((await report({ reason: 'spam' }, data.id, { ip: reporter })).status, 429, 'five reports an hour per network');
pass();
const wrangler = (sql: string) => { const r = spawnSync(process.execPath, ['./node_modules/wrangler/bin/wrangler.js', 'd1', 'execute', 'DB', '--local', '--persist-to', state, '--config', 'dist/server/wrangler.json', '--json', '--command', sql], { encoding: 'utf8' }); if (r.status !== 0) throw Error(r.stderr || r.stdout); return JSON.parse(r.stdout)[0].results as Record<string, unknown>[]; };
if (state) {
    // A Latte account and an admin, signed in by session cookie (only the token's hash is stored).
    // The admin's address is the one the runtime allows, so an earlier run's admin gives it up first (emails are unique).
    const seed = (email: string, tier: string | null) => { const token = randomBytes(32).toString('hex'), wallet = crypto.randomUUID(), account = crypto.randomUUID(), now = Date.now(); wrangler(`UPDATE accounts SET email = NULL WHERE email = '${email}'; INSERT INTO wallets(id,session_hash,recovery_hash,session_expires,created_at) VALUES('${wallet}','${sha(token).toString('hex')}','${randomBytes(32).toString('hex')}',${now + 86400000},${now}); INSERT INTO accounts(id,wallet_id,email,name,bonus,created_at) VALUES('${account}','${wallet}','${email}','Seeded',0,${now})${tier ? `; INSERT INTO subscriptions(id,account_id,customer_id,product_id,tier,interval,status,anchor,paid_until,updated_at) VALUES('sub_${randomBytes(6).toString('hex')}','${account}','cus_x','p','${tier}','month','active',${now - 86400000},${now + 20 * 86400000},${now})` : ''}`); return token; };
    const latte = seed('latte@example.test', 'latte');
    const totals = () => wrangler('SELECT shares, bytes FROM share_totals WHERE id = 1')[0] as { shares: number; bytes: number };
    const before = totals();
    const paid = await post(body, base, latte);
    assert.equal(paid.status, 201, await paid.clone().text());
    const paidShare = await paid.json() as typeof data, paidHtml = await (await fetch(paidShare.url)).text(), paidEmbed = await (await fetch(`${base}/e/${paidShare.id}`)).text(), paidSvg = await (await fetch(paidShare.url + '/animated.svg')).text();
    assert(!paidHtml.includes('Made with') && !paidEmbed.includes('Made with') && !paidSvg.includes('Made with'), 'a Latte share carries no credit on the page, the embed or the README image');
    const row = wrangler(`SELECT badge, account_id IS NOT NULL AS signed, project, bytes FROM diagram_shares WHERE id = '${paidShare.id}'`)[0];
    assert.deepEqual([row.badge, row.signed, row.project], [0, 1, ''], 'the project lives in R2, not D1');
    const after = totals();
    assert.equal(after.shares, before.shares + 1);
    assert.equal(after.bytes, before.bytes + Number(row.bytes));
    pass();
    // Shares published before render caching (project in D1, nothing in R2) are drawn on their first view, once.
    const legacy = (id: string, proj: unknown) => wrangler(`INSERT INTO diagram_shares (id, project, owner_hash, created_at, title, bytes) VALUES ('${id}', '${JSON.stringify(proj).replaceAll("'", "''")}', 'x', ${Date.now()}, 'Legacy', 0); UPDATE share_totals SET shares = shares + 1 WHERE id = 1`);
    const old = randomBytes(16).toString('hex'), huge = randomBytes(16).toString('hex');
    legacy(old, { ...p, architecture: { ...p.architecture, notes: [], nodes: p.architecture.nodes.map(n => ({ ...n, evidence: '' })) } });
    const first = await get(`${base}/s/${old}`), firstHtml = await first.text(), second = await get(`${base}/s/${old}`);
    assert.deepEqual([first.status, first.headers.get('x-share-render'), second.headers.get('x-share-render')], [200, 'drawn', 'stored']);
    assert(scriptAllowed(firstHtml, first.headers.get('content-security-policy') || '') && firstHtml.includes('Made with</small>') && await second.text() === firstHtml);
    const oldEmbed = await get(`${base}/e/${old}`);
    assert.equal(oldEmbed.headers.get('x-share-render'), 'drawn');
    assert.equal(wrangler(`SELECT COUNT(*) AS n FROM diagram_shares WHERE id = '${old}'`)[0].n, 1);
    // An old share over today's caps is never routed on the Worker: a still page, and the README image is its card.
    legacy(huge, big);
    const still = await get(`${base}/s/${huge}`), stillHtml = await still.text();
    assert.equal(still.status, 200);
    assert(stillHtml.includes('too large to play here') && stillHtml.includes(`/s/${huge}/preview.png`) && !stillHtml.includes('<script'), 'a still page');
    assert.match(still.headers.get('content-security-policy') || '', /script-src 'none'/);
    const stillSvg = await fetch(`${base}/s/${huge}/animated.svg`, { redirect: 'manual' });
    assert.deepEqual([stillSvg.status, stillSvg.headers.get('location')], [302, `/s/${huge}/preview.png`]);
    for (const id of [old, huge]) assert.equal((await send('/api/admin/shares', { action: 'remove', id }, { cookie: seed('admin@example.test', null) })).status, 200);
    pass();
    // Report → admin list → takedown → the branded 404 everywhere.
    const admin = seed('admin@example.test', null);
    const list = await get(`${base}/api/admin/shares`, { headers: { cookie: `aa-wallet-local=${admin}`, connection: 'close' } }), queue = await list.json() as { reported: { id: string; count: number }[] };
    assert.equal(list.status, 200, 'start the runtime with --var ADMIN_EMAILS:admin@example.test');
    assert(queue.reported.some(r => r.id === data.id && r.count >= 6), 'the report is in the admin queue');
    assert.equal((await get(`${base}/api/admin/shares`, { headers: { connection: 'close' } })).status, 404, 'signed out sees a 404');
    assert.equal((await get(`${base}/api/admin/shares`, { headers: { cookie: `aa-wallet-local=${latte}`, connection: 'close' } })).status, 404, 'a non-admin sees a 404');
    assert.equal((await send('/api/admin/shares', { action: 'remove', id: data.id }, { cookie: admin, origin: 'https://other.test' })).status, 403, 'takedown needs the site origin');
    const removed = await send('/api/admin/shares', { action: 'remove', id: data.id }, { cookie: admin });
    assert.equal(removed.status, 200, await removed.clone().text());
    assert.deepEqual(await removed.json(), { removed: true, closed: 6 });
    assert.equal(wrangler(`SELECT COUNT(*) AS n FROM share_reports WHERE share_id = '${data.id}' AND status = 'removed'`)[0].n, 6);
    assert.equal(totals().shares, after.shares - 1, 'a takedown frees its place in the totals');
    pass();
}
else {
    const remove = (token: string) => send('/api/shares/' + data.id, { token }, { method: 'DELETE' });
    assert.equal((await remove('f'.repeat(64))).status, 403);
    const kept = await fetch(data.url);
    assert.deepEqual([kept.status, kept.headers.get('x-share-render')], [200, 'stored'], 'a wrong key leaves the share and its stored files alone');
    assert.equal((await fetch(data.url + '/preview.png')).status, 200);
    assert.equal((await remove(data.token)).status, 200);
    pass();
}
const gone = await fetch(data.url), goneHtml = await gone.text();
assert.equal(gone.status, 404);
assert.match(gone.headers.get('content-type') || '', /^text\/html/);
assert(goneHtml.includes('no longer available') && goneHtml.includes('Make your own'), 'removed shares get the branded page');
assert.equal((await fetch(data.url + '/preview.png')).status, 404);
assert.equal((await fetch(base + '/e/' + data.id)).status, 404);
assert.equal((await fetch(data.url + '/animated.svg')).status, 404);
assert.equal((await fetch(data.url + '/project.json')).status, 404);
assert.equal((await fetch(data.url + '/report')).status, 404);
assert.equal((await fetch(`${base}/api/oembed?url=${encodeURIComponent(data.url)}`)).status, 404);
pass();
assert.equal((await send('/api/shares/' + data.id, { token: data.token }, { method: 'DELETE' })).status, 200, 'removal is idempotent');
pass();
console.log(`PASS: ${count} sharing checks (CSRF, malformed input, routes required, caps, PNG framing, publication drawn once and served stored, CSP hashes, privacy, card metadata, image storage, embed framing, oEmbed, README image cached, IPv6 /64 limits, reports${state ? ', credit per plan, storage totals, admin takedown' : ', owner removal'}, branded 404 and idempotent removal).`);
