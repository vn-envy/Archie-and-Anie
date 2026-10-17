import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';
import { randomBytes } from 'node:crypto';
import { build } from 'esbuild';
import { Miniflare } from 'miniflare';
import { project } from '../lib/studio/project';
import { sample } from '../lib/architecture/sample';
import { edgeRoutes } from '../lib/architecture/render';
import { createSession, walletCookie } from '../lib/commerce/ledger';
import { signIn } from '../lib/commerce/accounts';
/** Who may publish and what each publication counts against, on the real share module inside workerd with D1 and R2
 *  (Miniflare), Turnstile's siteverify answered by a stub. Signed in: the account's own daily budget, never the
 *  anonymous pool. Anonymous: a Turnstile check first; the network's day and the pool across everyone are only counted
 *  for verified, valid shares, so junk cannot pause publishing for anyone else. Also: the storage ceiling keeps room
 *  for signed-in people, reports have no global ceiling but at most ten open per share, a sweep takes down a spam wave,
 *  and shares from before 0009 are never routed on the Worker but play once their routes are backfilled.
 *  Run: node --import tsx scripts/check-share-publish.ts */
const entry = `import { publishShare, reportShare, removeShares, shareArtifact, removeShare } from './lib/studio/shares';
import { failure } from './lib/security/http';
export default { async fetch(request) { const url = new URL(request.url), m = url.pathname.split('/');
 try {
  if (m[1] === 'publish') return Response.json(await publishShare(request), { status: 201 });
  if (m[1] === 'report') { await reportShare(request, m[2]); return Response.json({ reported: true }, { status: 201 }); }
  if (m[1] === 'sweep') return Response.json(await removeShares(await request.json(), Number(url.searchParams.get('limit')) || 200));
  if (m[1] === 'remove') return Response.json({ removed: await removeShare(m[2]) });
  if (m[1] === 'view') { const a = await shareArtifact(m[2], m[3], 'https://x.test'); return a ? new Response(a.body, { headers: { 'x-still': String(a.still), 'x-cached': String(a.cached) } }) : new Response('gone', { status: 404 }); }
 } catch (e) { return failure(e); }
 return new Response('?', { status: 404 }); } };`;
const bundle = await build({ stdin: { contents: entry, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'esm', platform: 'neutral', target: 'es2022', mainFields: ['module', 'main'], conditions: ['workerd', 'worker', 'browser'], external: ['cloudflare:workers', 'node:*'], logLevel: 'silent' });
let verified = 0;
const mf = new Miniflare({ modules: true, script: bundle.outputFiles[0].text, compatibilityDate: '2026-05-01', compatibilityFlags: ['nodejs_compat'], d1Databases: { DB: 'share-publish-tests' }, r2Buckets: ['BUCKET'],
    bindings: { SITE_ORIGIN: 'https://x.test', RATE_LIMIT_SECRET: 'r'.repeat(64), TURNSTILE_SECRET_KEY: 'test-secret' },
    // Turnstile's siteverify: 'human' passes for this site and action, anything else fails the way the real one does.
    outboundService: async (request: Request) => { assert.equal(new URL(request.url).href, 'https://challenges.cloudflare.com/turnstile/v0/siteverify'); const b = await request.json() as { secret: string; response: string }; verified++; return Response.json(b.secret === 'test-secret' && b.response === 'human' ? { success: true, hostname: 'x.test', action: 'share' } : b.response === 'other-action' ? { success: true, hostname: 'x.test', action: 'signin' } : { success: false, 'error-codes': ['invalid-input-response'] }); } });
let count = 0;
const pass = () => count++;
try {
    const db = await mf.getD1Database('DB'), bucket = await mf.getR2Bucket('BUCKET');
    const journal = JSON.parse(await readFile('drizzle/meta/_journal.json', 'utf8'));
    for (const e of journal.entries) for (const sql of (await readFile(`drizzle/${e.tag}.sql`, 'utf8')).split('--> statement-breakpoint').filter((q: string) => q.trim())) await db.prepare(sql).run();
    const crc = (b: Buffer) => { let c = 0xffffffff; for (const n of b) { c ^= n; for (let i = 0; i < 8; i++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; } return (c ^ 0xffffffff) >>> 0; };
    const chunk = (type: string, data: Buffer) => { const t = Buffer.from(type), l = Buffer.alloc(4), s = Buffer.alloc(4); l.writeUInt32BE(data.length); s.writeUInt32BE(crc(Buffer.concat([t, data]))); return Buffer.concat([l, t, data, s]); };
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(1200); ihdr.writeUInt32BE(627, 4); ihdr[8] = 8; ihdr[9] = 2;
    const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(Buffer.alloc((1200 * 3 + 1) * 627, 240))), chunk('IEND', Buffer.alloc(0))]);
    const p = project(sample), body = { publish: true, project: p, routes: edgeRoutes(p.architecture, p.positions), preview: 'data:image/png;base64,' + png.toString('base64') };
    let ipN = 0;
    const freshIp = () => `198.51.100.${++ipN}`;
    const call = (path: string, data: unknown, o: { ip?: string; cookie?: string } = {}) => mf.dispatchFetch(`https://x.test${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', origin: 'https://x.test', 'cf-connecting-ip': o.ip || freshIp(), ...(o.cookie ? { cookie: o.cookie } : {}) }, body: JSON.stringify(data) });
    const publish = (o: { token?: string; ip?: string; cookie?: string; data?: unknown } = {}) => call('/publish', o.data ?? { ...body, ...(o.token ? { token: o.token } : {}) }, o);
    // D1 caps LIKE patterns at 50 bytes, so match the prefix by length.
    const counter = async (key: string) => Number((await db.prepare('SELECT COALESCE(SUM(count), 0) AS n FROM limits WHERE substr(key, 1, ?) = ?').bind(key.length + 1, `${key}:`).first<{ n: number }>())?.n);
    const day = (Math.floor(Date.now() / 1000 / 86400) + 1) * 86400;
    const status = async (r: Promise<{ status: number }>) => (await r).status;

    // --- anonymous: Turnstile first, and nothing global is counted until the share is valid and verified ----------
    assert.equal(await status(call('/publish', { junk: 1 })), 400);
    assert.equal(await status(call('/publish', null)), 400);
    assert.equal(await status(publish({ data: { ...body, routes: undefined } })), 400);
    assert.equal(await status(publish()), 403, 'no Turnstile token, no anonymous share');
    assert.equal(await status(publish({ token: 'bot' })), 403, 'a failed check');
    assert.equal(await status(publish({ token: 'other-action' })), 403, 'a token made for another action');
    assert.equal(await counter('share-everyone'), 0, 'junk and unverified requests never touch the pool across everyone');
    assert.equal(verified, 2, 'siteverify is only asked about requests that are otherwise valid shares');
    const anon = await publish({ token: 'human' });
    assert.equal(anon.status, 201, await anon.clone().text());
    const anonShare = await anon.json() as { id: string; token: string; url: string };
    assert.equal(await counter('share-everyone'), 1);
    assert.equal((await db.prepare('SELECT account_id, badge FROM diagram_shares WHERE id = ?').bind(anonShare.id).first())?.account_id, null);
    pass();
    // The pool across everyone, once full, stops anonymous publishing only.
    await db.prepare('INSERT INTO limits (key, count, expires) VALUES (?, 1000, ?) ON CONFLICT(key) DO UPDATE SET count = 1000').bind(`share-everyone:${day}`, day).run();
    assert.equal(await status(publish({ token: 'human' })), 429);
    // The hourly limit per network still comes first, junk or not: a ninth request from one network is refused.
    const busy = freshIp();
    for (let i = 0; i < 8; i++) assert.equal(await status(call('/publish', { junk: i }, { ip: busy })), 400);
    assert.equal(await status(call('/publish', { junk: 9 }, { ip: busy })), 429);
    pass();

    // --- signed in: the account's own budget, outside the anonymous pool, no Turnstile ------------------------------
    const ada = (await signIn(db, { email: 'ada@example.test' })).account, adaCookie = walletCookie(new Request('https://x.test'), await createSession(db, ada.wallet_id)).split(';')[0];
    const before = verified, pool = await counter('share-everyone'), mine = await publish({ cookie: adaCookie });
    assert.equal(mine.status, 201, await mine.clone().text());
    const adaShare = await mine.json() as { id: string };
    assert.equal(verified, before, 'no Turnstile check when signed in');
    assert.equal(await counter('share-everyone'), pool, 'the anonymous pool is not charged');
    assert.equal(await counter(`share-account:${ada.id}`), 1);
    assert.deepEqual({ ...await db.prepare('SELECT account_id, badge FROM diagram_shares WHERE id = ?').bind(adaShare.id).first() }, { account_id: ada.id, badge: 1 }, 'Espresso keeps the credit');
    await db.prepare('UPDATE limits SET count = 30 WHERE key = ?').bind(`share-account:${ada.id}:${day}`).run();
    assert.equal(await status(publish({ cookie: adaCookie })), 429, 'thirty a day per account');
    pass();
    // A Latte account publishes without the credit.
    const bea = (await signIn(db, { email: 'bea@example.test' })).account, beaCookie = walletCookie(new Request('https://x.test'), await createSession(db, bea.wallet_id)).split(';')[0], now = Date.now();
    await db.prepare("INSERT INTO subscriptions (id, account_id, customer_id, product_id, tier, interval, status, anchor, paid_until, updated_at) VALUES ('sub_bea', ?, 'cus_bea', 'p', 'latte', 'month', 'active', ?, ?, ?)").bind(bea.id, now - 86400000, now + 20 * 86400000, now).run();
    const paid = await publish({ cookie: beaCookie });
    assert.equal(paid.status, 201, await paid.clone().text());
    assert.equal((await db.prepare('SELECT badge FROM diagram_shares WHERE id = ?').bind((await paid.json() as { id: string }).id).first())?.badge, 0);
    pass();

    // --- D16: with EXPLAIN unset nobody publishes a version-2 project; the answer is today's and nothing is kept ---
    const kept = async () => [(await bucket.list()).objects.length, (await db.prepare('SELECT COUNT(*) AS n FROM diagram_shares').first<{ n: number }>())!.n, await counter('share-everyone'), verified];
    const invalid = await publish({ token: 'human', data: { ...body, project: { ...p, version: 'x' } } }), today = [invalid.status, await invalid.text()];
    assert.deepEqual(today, [400, JSON.stringify({ error: 'This diagram is not a valid studio project.' })]);
    const before2 = await kept();
    for (const who of [{ token: 'human' }, { cookie: beaCookie }] as { token?: string; cookie?: string }[]) {
        const v2 = await publish({ cookie: who.cookie, data: { ...body, ...(who.token ? { token: who.token } : {}), project: { ...p, version: 2 } } });
        assert.deepEqual([v2.status, await v2.text()], today, 'a version-2 body gets the answer an invalid project gets today');
    }
    assert.deepEqual(await kept(), before2, 'no R2 object, no share row, nothing counted and no Turnstile check');
    pass();

    // --- the storage ceiling keeps a quarter more room for people who signed in -----------------------------------
    await db.prepare('DELETE FROM limits WHERE key LIKE ?').bind('share-everyone:%').run();
    const totals = await db.prepare('SELECT shares FROM share_totals WHERE id = 1').first<{ shares: number }>();
    await db.prepare('UPDATE share_totals SET shares = 20000 WHERE id = 1').run();
    assert.equal(await status(publish({ token: 'human' })), 503, 'anonymous publishing pauses at the ceiling');
    assert.equal(await status(publish({ cookie: beaCookie })), 201, 'signed in still publishes');
    await db.prepare('UPDATE share_totals SET shares = 25000 WHERE id = 1').run();
    assert.equal(await status(publish({ cookie: beaCookie })), 503, 'until the hard ceiling');
    await db.prepare('UPDATE share_totals SET shares = ? WHERE id = 1').bind(totals!.shares + 1).run();
    pass();

    // --- reports: no ceiling across everyone to use up; at most ten open per share ---------------------------------
    assert.equal(await status(call(`/report/${anonShare.id}`, null)), 400, 'a JSON null body is a bad request, not a 503');
    for (let i = 0; i < 12; i++) assert.equal(await status(call(`/report/${anonShare.id}`, { reason: 'spam', detail: `r${i}` })), 201);
    assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM share_reports WHERE share_id = ? AND status = 'open'").bind(anonShare.id).first<{ n: number }>())?.n, 10);
    assert.equal(await counter('share-report-everyone'), 0);
    assert.equal(await status(call(`/report/${adaShare.id}`, { reason: 'phishing' })), 201, 'a flood on one share leaves the others reportable');
    const reporter = freshIp();
    for (let i = 0; i < 5; i++) await call(`/report/${adaShare.id}`, { reason: 'spam' }, { ip: reporter });
    assert.equal(await status(call(`/report/${adaShare.id}`, { reason: 'spam' }, { ip: reporter })), 429, 'five an hour per network');
    pass();

    // --- sweeps: one account's shares, or anonymous shares in a window -------------------------------------------
    const many = await Promise.all(Array.from({ length: 5 }, () => publish({ token: 'human' }).then(r => r.json() as Promise<{ id: string }>)));
    const stored = async (id: string) => !!(await bucket.head(`shares/${id}.png`)) || !!(await bucket.head(`shares/${id}/source.json`)) || !!(await bucket.head(`shares/${id}/r1/page.html`));
    assert(await stored(many[0].id));
    const live = async () => (await db.prepare('SELECT shares FROM share_totals WHERE id = 1').first<{ shares: number }>())!.shares;
    // A share from before 0009 inside the window: no account recorded (even if someone signed in made it), project in the row.
    const before0009 = randomBytes(16).toString('hex');
    await db.prepare("INSERT INTO diagram_shares (id, project, owner_hash, created_at) VALUES (?, ?, 'x', ?)").bind(before0009, JSON.stringify({ architecture: { title: 'Old' } }), Date.now() - 60000).run();
    const liveBefore = await live(), window = { from: Date.now() - 3600000, to: Date.now() + 60000 };
    const sweep = async (by: unknown, limit = 200) => (await mf.dispatchFetch(`https://x.test/sweep?limit=${limit}`, { method: 'POST', body: JSON.stringify(by) })).json() as Promise<{ ids: string[]; more: boolean }>;
    const firstPass = await sweep(window, 4);
    assert.deepEqual([firstPass.ids.length, firstPass.more], [4, true], 'at most `limit` a call');
    const secondPass = await sweep(window, 4);
    assert.deepEqual([secondPass.ids.length, secondPass.more], [2, false], 'the rest: six anonymous shares in all');
    assert.equal(await live(), liveBefore - 6);
    for (const s of many) { assert(!await stored(s.id), 'files go with the row'); assert.equal((await mf.dispatchFetch(`https://x.test/view/${s.id}/page`)).status, 404); }
    assert.deepEqual((await db.prepare('SELECT id FROM diagram_shares WHERE account_id IS NULL').all<{ id: string }>()).results.map(r => r.id), [before0009], 'a window sweep never takes a share from before 0009, whose maker is unknown');
    assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM diagram_shares WHERE account_id = ?').bind(ada.id).first<{ n: number }>())?.n, 1, 'a window sweep leaves signed-in shares alone');
    const byAccount = await sweep({ account: bea.id });
    assert.equal(byAccount.ids.length, 2);
    assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM diagram_shares WHERE account_id = ?').bind(bea.id).first<{ n: number }>())?.n, 0);
    pass();

    // --- shares from before 0009 are never routed on the Worker; they play once the backfill stores their routes ---
    const legacy = async (id: string) => db.prepare("INSERT INTO diagram_shares (id, project, owner_hash, created_at, title, bytes) VALUES (?, ?, 'x', ?, 'Legacy', 0)").bind(id, JSON.stringify(p), Date.now()).run();
    const old = 'b'.repeat(32);
    await legacy(old);
    const oldPage = await mf.dispatchFetch(`https://x.test/view/${old}/page`), oldHtml = await oldPage.text();
    assert.deepEqual([oldPage.status, oldPage.headers.get('x-still')], [200, 'true'], 'a still page, not a route search');
    assert(oldHtml.includes('Play it in the studio') && !oldHtml.includes('<script'));
    assert.equal((await mf.dispatchFetch(`https://x.test/view/${old}/readme`)).headers.get('x-still'), 'true');
    // What the backfill script writes: the routes beside the project, and the stored still cleared.
    await bucket.put(`shares/${old}/source.json`, JSON.stringify({ project: p, routes: edgeRoutes(p.architecture, p.positions) }));
    await bucket.delete(`shares/${old}/r1/page.html`);
    const drawn = await mf.dispatchFetch(`https://x.test/view/${old}/page`);
    assert.deepEqual([drawn.headers.get('x-still'), drawn.headers.get('x-cached')], ['false', 'false']);
    assert((await drawn.text()).includes('<script>'), 'animated once its routes are stored');
    pass();
}
finally {
    await mf.dispose();
}
console.log(`PASS: ${count} publishing checks (Turnstile before anonymous shares, global pools charged only for verified valid shares, per-account budget outside the pool, credit per plan, version 2 refused with EXPLAIN off, storage room for signed-in people, report caps per share, sweeps, no route search for old shares, backfilled routes).`);
