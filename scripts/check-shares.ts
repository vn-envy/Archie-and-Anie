import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { createHash, randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { project } from '../lib/studio/project';
import { sample } from '../lib/architecture/sample';
import { edgeRoutes } from '../lib/architecture/render';
/** Sharing end to end on a local Worker: publication, the stored render every view is served from, privacy, embeds,
 *  oEmbed, the README image, rate limits per IPv6 /64, reports, owner removal, admin takedown and sweeps, the branded
 *  404, the credit per plan, shares from before 0009 (a still page until scripts/backfill-share-routes.ts stores their
 *  routes) and the sound switch. Usage:
 *    node --import tsx scripts/check-shares.ts http://127.0.0.1:8787 --state .wrangler/state [--sound licensed]
 *  --state is the runtime's --persist-to directory (start it with --var ADMIN_EMAILS:admin@example.test). It is
 *  required: anonymous publishing needs a Turnstile check a local runtime cannot pass, so the shares here are
 *  published by accounts seeded through wrangler (Espresso, Latte and an admin). --sound licensed: the runtime was
 *  started with --var SOUND_SOURCE:licensed, so the sprite must be served; otherwise it must answer 404. */
const base = process.argv[2] || 'http://localhost:5189', state = process.argv.includes('--state') ? process.argv[process.argv.indexOf('--state') + 1] : '', licensed = process.argv[process.argv.indexOf('--sound') + 1] === 'licensed' && process.argv.includes('--sound');
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname))
    throw Error('This test is restricted to a local Worker.');
if (!state)
    throw Error('Pass --state <the runtime\'s --persist-to directory>: shares are published by seeded accounts.');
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
const post = (data: unknown, origin = base, cookie?: string, from?: string) => send('/api/shares', data, { origin, cookie, ip: from });
// Seeding through wrangler takes seconds, long enough for the dev proxy to drop an idle pooled socket: retry once.
const get = (url: string, init?: RequestInit) => fetch(url, init).catch(() => fetch(url, init));
const sha = (s: string) => createHash('sha256').update(s).digest();
/** The CSP must allow exactly the page's one inline script, by hash. */
const scriptAllowed = (html: string, csp: string) => { const at = html.indexOf('<script>'), script = html.slice(at + 8, html.indexOf('</script>', at)); return csp.includes(`'sha256-${sha(script).toString('base64')}'`); };
const wrangler = (sql: string) => { const r = spawnSync(process.execPath, ['./node_modules/wrangler/bin/wrangler.js', 'd1', 'execute', 'DB', '--local', '--persist-to', state, '--config', 'dist/server/wrangler.json', '--json', '--command', sql], { encoding: 'utf8' }); if (r.status !== 0) throw Error(r.stderr || r.stdout); return JSON.parse(r.stdout)[0].results as Record<string, unknown>[]; };
// Accounts signed in by session cookie (only the token's hash is stored). An address the runtime treats specially (the
// admin) is given up by an earlier run's account first, since emails are unique.
const seed = (email: string, tier: string | null) => { const token = randomBytes(32).toString('hex'), wallet = crypto.randomUUID(), account = crypto.randomUUID(), now = Date.now(); wrangler(`UPDATE accounts SET email = NULL WHERE email = '${email}'; INSERT INTO wallets(id,session_hash,recovery_hash,session_expires,created_at) VALUES('${wallet}','${sha(token).toString('hex')}','${randomBytes(32).toString('hex')}',${now + 86400000},${now}); INSERT INTO accounts(id,wallet_id,email,name,bonus,created_at) VALUES('${account}','${wallet}','${email}','Seeded',0,${now})${tier ? `; INSERT INTO subscriptions(id,account_id,customer_id,product_id,tier,interval,status,anchor,paid_until,updated_at) VALUES('sub_${randomBytes(6).toString('hex')}','${account}','cus_x','p','${tier}','month','active',${now - 86400000},${now + 20 * 86400000},${now})` : ''}`); return { token, account }; };
const elsewhere = () => `192.0.2.${randomBytes(1)[0]}`;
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
// Anonymous publishing needs a Turnstile token; junk never reaches the pool across everyone.
const everyone = () => Number(wrangler("SELECT COALESCE(SUM(count), 0) AS n FROM limits WHERE substr(key, 1, 15) = 'share-everyone:'")[0].n);
const pool = everyone(), anonymous = await post(body, base, undefined, elsewhere());
assert.equal(anonymous.status, 403, await anonymous.clone().text());
assert.match(await anonymous.text(), /security check/);
assert.equal(everyone(), pool, 'refused and junk requests are not counted across everyone');
pass();
const espresso = seed(`espresso-${randomBytes(4).toString('hex')}@example.test`, null);
const published = await post(body, base, espresso.token);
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
assert(html.includes('Made with</small> Archie'), 'an Espresso share carries the credit');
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
assert.equal((await report(null, data.id)).status, 400, 'a JSON null body is a bad request');
assert.equal((await report({ reason: 'spam' }, 'f'.repeat(32))).status, 404);
assert.equal((await report({ reason: 'phishing', detail: 'Fake bank sign-in' }, data.id)).status, 201);
const reporter = `203.0.113.${randomBytes(1)[0]}`;
for (let i = 0; i < 5; i++) assert.equal((await report({ reason: 'spam' }, data.id, { ip: reporter })).status, 201);
assert.equal((await report({ reason: 'spam' }, data.id, { ip: reporter })).status, 429, 'five reports an hour per network');
// At most ten open reports per share: more are accepted and dropped, and there is no ceiling across everyone.
for (let i = 0; i < 5; i++) assert.equal((await report({ reason: 'other' }, data.id, { ip: elsewhere() })).status, 201);
assert.equal(wrangler(`SELECT COUNT(*) AS n FROM share_reports WHERE share_id = '${data.id}' AND status = 'open'`)[0].n, 10);
pass();
// The owner's removal key (kept in the browser that published): a wrong one changes nothing.
{
    const own = await (await post(body, base, espresso.token, elsewhere())).json() as typeof data, remove = (token: string) => send('/api/shares/' + own.id, { token }, { method: 'DELETE' });
    assert.equal((await remove('f'.repeat(64))).status, 403);
    const kept = await fetch(own.url);
    assert.deepEqual([kept.status, kept.headers.get('x-share-render')], [200, 'stored'], 'a wrong key leaves the share and its stored files alone');
    assert.equal((await remove(own.token)).status, 200);
    assert.equal((await fetch(own.url)).status, 404);
    assert.equal((await send('/api/shares/' + own.id, null, { method: 'DELETE' })).status, 403, 'a JSON null body is refused, not a 503');
    pass();
}
{
    const latte = seed('latte@example.test', 'latte').token;
    const totals = () => wrangler('SELECT shares, bytes FROM share_totals WHERE id = 1')[0] as { shares: number; bytes: number };
    const before = totals();
    const paid = await post(body, base, latte, elsewhere());
    assert.equal(paid.status, 201, await paid.clone().text());
    const paidShare = await paid.json() as typeof data, paidHtml = await (await fetch(paidShare.url)).text(), paidEmbed = await (await fetch(`${base}/e/${paidShare.id}`)).text(), paidSvg = await (await fetch(paidShare.url + '/animated.svg')).text();
    assert(!paidHtml.includes('Made with') && !paidEmbed.includes('Made with') && !paidSvg.includes('Made with'), 'a Latte share carries no credit on the page, the embed or the README image');
    const row = wrangler(`SELECT badge, account_id IS NOT NULL AS signed, project, bytes FROM diagram_shares WHERE id = '${paidShare.id}'`)[0];
    assert.deepEqual([row.badge, row.signed, row.project], [0, 1, ''], 'the project lives in R2, not D1');
    const after = totals();
    assert.equal(after.shares, before.shares + 1);
    assert.equal(after.bytes, before.bytes + Number(row.bytes));
    pass();
    // Shares published before 0009 (project in D1, no routes) are never routed on the Worker: a still page, and the
    // README image is the card, until the backfill script stores their routes; then they play. Over the caps, still.
    const legacy = (id: string, proj: unknown) => wrangler(`INSERT INTO diagram_shares (id, project, owner_hash, created_at, title, bytes) VALUES ('${id}', '${JSON.stringify(proj).replaceAll("'", "''")}', 'x', ${Date.now()}, 'Legacy', 0); UPDATE share_totals SET shares = shares + 1 WHERE id = 1`);
    const old = randomBytes(16).toString('hex'), huge = randomBytes(16).toString('hex');
    legacy(old, { ...p, architecture: { ...p.architecture, notes: [], nodes: p.architecture.nodes.map(n => ({ ...n, evidence: '' })) } });
    legacy(huge, big);
    for (const id of [old, huge]) {
        const still = await get(`${base}/s/${id}`), stillHtml = await still.text(), again = await get(`${base}/s/${id}`);
        assert.deepEqual([still.status, still.headers.get('x-share-render'), again.headers.get('x-share-render')], [200, 'drawn', 'stored']);
        assert(stillHtml.includes('Play it in the studio') && stillHtml.includes(`/s/${id}/preview.png`) && !stillHtml.includes('<script'), 'a still page');
        assert.match(still.headers.get('content-security-policy') || '', /script-src 'none'/);
        const stillSvg = await fetch(`${base}/s/${id}/animated.svg`, { redirect: 'manual' });
        assert.deepEqual([stillSvg.status, stillSvg.headers.get('location')], [302, `/s/${id}/preview.png`]);
    }
    const backfill = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/backfill-share-routes.ts', '--local', 'dist/server/wrangler.json', state, '--apply'], { encoding: 'utf8' });
    assert.equal(backfill.status, 0, backfill.stderr);
    assert(backfill.stdout.includes(`${old}  routes stored`) && backfill.stdout.includes(`${huge}  over the caps, stays still`), backfill.stdout);
    const played = await get(`${base}/s/${old}`), playedHtml = await played.text();
    assert.deepEqual([played.status, played.headers.get('x-share-render')], [200, 'drawn']);
    assert(scriptAllowed(playedHtml, played.headers.get('content-security-policy') || '') && playedHtml.includes('Made with</small>') && !playedHtml.includes('Play it in the studio'), 'animated from the stored routes');
    assert.equal((await get(`${base}/s/${old}`)).headers.get('x-share-render'), 'stored');
    assert.equal((await get(`${base}/s/${old}/animated.svg`)).status, 200);
    assert((await (await get(`${base}/s/${huge}`)).text()).includes('Play it in the studio'), 'over the caps stays still');
    const admin = seed('admin@example.test', null).token;
    for (const id of [old, huge]) assert.equal((await send('/api/admin/shares', { action: 'remove', id }, { cookie: admin })).status, 200);
    pass();
    // A sweep through the admin route: everything one account published, in one action.
    const spammer = seed(`spam-${randomBytes(4).toString('hex')}@example.test`, null), spam = [];
    for (let i = 0; i < 2; i++) spam.push(await (await post(body, base, spammer.token, elsewhere())).json() as typeof data);
    const swept = await send('/api/admin/shares', { action: 'sweep', account: spammer.account }, { cookie: admin });
    assert.deepEqual(await swept.json(), { removed: 2, closed: 0, more: false });
    for (const s of spam) assert.equal((await fetch(s.url)).status, 404);
    assert.equal((await send('/api/admin/shares', { action: 'sweep', account: spammer.account }, { cookie: latte })).status, 404, 'only an admin sweeps');
    assert.equal((await send('/api/admin/shares', null, { cookie: admin })).status, 400, 'a JSON null body is a bad request');
    pass();
    // Report → admin list → takedown → the branded 404 everywhere.
    const list = await get(`${base}/api/admin/shares`, { headers: { cookie: `aa-wallet-local=${admin}`, connection: 'close' } }), queue = await list.json() as { reported: { id: string; count: number }[] };
    assert.equal(list.status, 200, 'start the runtime with --var ADMIN_EMAILS:admin@example.test');
    assert(queue.reported.some(r => r.id === data.id && r.count === 10), 'the reports are in the admin queue');
    assert.equal((await get(`${base}/api/admin/shares`, { headers: { connection: 'close' } })).status, 404, 'signed out sees a 404');
    assert.equal((await get(`${base}/api/admin/shares`, { headers: { cookie: `aa-wallet-local=${latte}`, connection: 'close' } })).status, 404, 'a non-admin sees a 404');
    assert.equal((await send('/api/admin/shares', { action: 'remove', id: data.id }, { cookie: admin, origin: 'https://other.test' })).status, 403, 'takedown needs the site origin');
    const removed = await send('/api/admin/shares', { action: 'remove', id: data.id }, { cookie: admin });
    assert.equal(removed.status, 200, await removed.clone().text());
    assert.deepEqual(await removed.json(), { removed: true, closed: 10 });
    assert.equal(wrangler(`SELECT COUNT(*) AS n FROM share_reports WHERE share_id = '${data.id}' AND status = 'removed'`)[0].n, 10);
    assert.equal(totals().shares, after.shares - 1, 'a takedown frees its place in the totals');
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
// The sound switch: the Envato sprite is served only with SOUND_SOURCE=licensed, and no spelling of its path gets round it.
const sprite = await fetch(base + '/sfx/story.mp3');
if (licensed) assert.deepEqual([sprite.status, sprite.headers.get('content-type')], [200, 'audio/mpeg']);
else {
    assert.equal(sprite.status, 404);
    for (const path of ['/%73fx/story.mp3', '/sfx%2Fstory.mp3', '//sfx/story.mp3', '/sfx/story.mp3/', '/sfx/./story.mp3', '/sfx/x/../story.mp3', '/SFX/story.mp3', '/sfx/story.mp3?x=1']) { const r = await fetch(base + path); assert(!(r.status === 200 && /audio/.test(r.headers.get('content-type') || '')), `${path} served the sprite`); await r.body?.cancel(); }
}
pass();
console.log(`PASS: ${count} sharing checks (CSRF, malformed input, routes required, caps, PNG framing, Turnstile before anonymous publishing, publication drawn once and served stored, CSP hashes, privacy, card metadata, image storage, embed framing, oEmbed, README image cached, IPv6 /64 limits, reports capped per share, owner removal, credit per plan, storage totals, old shares still until backfilled, admin sweep and takedown, branded 404, idempotent removal, sound ${licensed ? 'served (licensed)' : 'withdrawn'}).`);
