import { env } from 'cloudflare:workers';
import { database, setting, ipLimit, rateLimit, challenge } from '../commerce/runtime';
import { HttpError, bodyJson, sameOrigin, randomToken, hash } from '../security/http';
import { walletFor, planFor } from '../commerce/ledger';
import { accountForWallet } from '../commerce/accounts';
import { tiers } from '../commerce/offer';
import { explainFor, explainMode } from '../explain/flag';
import { artIdsOf } from '../art/source';
import { withArt } from '../art/worker';
import { parseProject, type Project } from './project';
import { publicProject, presentationSvg, shareProblem, routesFor } from './presentation';
import { shareBody, type Artifact } from './share-page';
/** A share is drawn once and served from R2 after that: shares/<id>/source.json holds the public project and the
 *  edge routes its browser computed, shares/<id>/r<RENDER_VERSION>/ the page, embed and README image. Bump the
 *  version when any of those renderers changes; older renders are then redrawn on their next view. */
export const RENDER_VERSION = 1;
export type { Artifact };
const FILES: Record<Artifact, string> = { page: 'page.html', embed: 'embed.html', readme: 'animated.svg' };
const file = (id: string, kind: Artifact, version = RENDER_VERSION) => `shares/${id}/r${version}/${FILES[kind]}`;
/** Publishing ceilings (OPS-6): per network per hour for everyone; per account per day once signed in; per network
 *  per day and across all anonymous publishing per day otherwise; and everything stored at once. The totals are
 *  settings so the owner can raise them without a release; signed-in publishing keeps a quarter more room than
 *  anonymous, so an anonymous spam wave that fills the store never locks out people who signed in. */
const CAPS = { hour: 8, day: 20, account: 30, everyone: 1000 };
const totalsCap = (room: number) => ({ shares: (Number(setting('SHARE_MAX_COUNT')) || 20000) * room, bytes: (Number(setting('SHARE_MAX_MB')) || 4096) * 1048576 * room });
/** The plan behind the publishing browser decides the credit: Latte and Affogato shares carry none. */
async function publisher(db: D1Database, request: Request) {
    try { const wallet = await walletFor(db, request), [account, plan] = await Promise.all([accountForWallet(db, wallet.id), planFor(db, wallet.id)]); return { account: account?.id ?? null, badge: tiers[plan.tier].badge }; }
    catch { return { account: null, badge: true }; }
}
/** CSP source for the one inline script a stored page carries; '' when it has none. */
async function scriptHash(html: string) {
    const at = html.indexOf('<script>'); if (at < 0) return '';
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(html.slice(at + 8, html.indexOf('</script>', at)))));
    return `'sha256-${btoa(String.fromCharCode(...digest))}'`;
}
type Drawn = { body: string; script: string };
type Context = { id: string; origin: string; badge: boolean; routes?: Record<string, string> };
// The bytes come from share-page.ts, which Node can run too (the matrix and the staging smoke compare against it).
async function draw(p: Project, kind: Artifact, c: Context, svg?: string, still = false): Promise<Drawn> {
    const body = shareBody(p, kind, c, svg, still);
    return { body, script: kind === 'readme' || still ? '' : await scriptHash(body) };
}
/** D16: a version-2 project (kit shapes, a general subject) goes public only from a signed-in viewer the EXPLAIN
 *  switch lets in (lib/explain/flag.ts). Anything that cannot tell, an unknown wallet included, reads as no. */
async function mayPublishV2(db: D1Database, request: Request) {
    try { return explainFor(await accountForWallet(db, (await walletFor(db, request)).id), setting); }
    catch { return false; }
}
const store = (id: string, kind: Artifact, origin: string, d: Drawn, still = false) => env.BUCKET?.put(file(id, kind), d.body, { httpMetadata: { contentType: kind === 'readme' ? 'image/svg+xml; charset=utf-8' : 'text/html; charset=utf-8' }, customMetadata: { origin, script: d.script, still: still ? '1' : '' } }) ?? Promise.resolve(null);
const keepSource = (id: string, project: Project, routes: Record<string, string>) => env.BUCKET?.put(`shares/${id}/source.json`, JSON.stringify({ project, routes }), { httpMetadata: { contentType: 'application/json' } }) ?? Promise.resolve(null);
// Base64 by hand: Uint8Array.from(atob(...), fn) costs ~40 ms of CPU for a 300 KB card, more than a Free Worker gets.
function base64Bytes(b64: string) { const s = atob(b64), out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; }
export async function publishShare(request: Request) {
    sameOrigin(request, setting('SITE_ORIGIN'));
    // Per network (an IPv6 /64 counts once) before anything is read. Every other ceiling waits until the request is a
    // valid share, so junk can only ever use up its own network's hour.
    await ipLimit(request, 'share', CAPS.hour, 3600);
    const db = database();
    if (!env.BUCKET)
        throw new HttpError(503, 'Sharing is not connected yet. You can still download your animation.');
    const body = await bodyJson(request, 1400000);
    if (!body || typeof body !== 'object' || Array.isArray(body) || body.publish !== true || typeof body.project !== 'object' || typeof body.preview !== 'string')
        throw new HttpError(400, 'Confirm publication of this diagram.');
    // With the switch off nobody may publish version 2, and the raw version says so: no D1 query, no parse, and
    // today's answer to the same body.
    if (explainMode(setting) === 'off' && (body.project as { version?: unknown } | null)?.version === 2)
        throw new HttpError(400, 'This diagram is not a valid studio project.');
    let posted: Project;
    try {
        posted = parseProject(JSON.stringify(body.project));
    }
    catch {
        throw new HttpError(400, 'This diagram is not a valid studio project.');
    }
    // The rule reads the version that was posted, before publicProject: the public copy drops node.rep and so becomes
    // version 1 when rep was its only version-2 field, which must not let a viewer the switch keeps out publish it.
    if ((posted.version as number) === 2 && !await mayPublishV2(db, request))
        throw new HttpError(400, 'This diagram is not a valid studio project.');
    const p = publicProject(posted);
    if (!p.architecture.nodes.length)
        throw new HttpError(400, 'Add a component before sharing.');
    const problem = shareProblem(p);
    if (problem)
        throw new HttpError(413, problem);
    const routes = routesFor(p, body.routes);
    if (!routes)
        throw new HttpError(400, 'Reload the studio and publish again.');
    if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(body.preview) || body.preview.length > 900000)
        throw new HttpError(400, 'Use a PNG preview under 675 KB.');
    let data: Uint8Array;
    try {
        data = base64Bytes(body.preview.split(',')[1]);
    }
    catch {
        throw new HttpError(400, 'Invalid PNG encoding.');
    }
    const view = new DataView(data.buffer);
    if (data.length < 24 || view.getUint32(0) !== 0x89504e47 || view.getUint32(4) !== 0x0d0a1a0a || view.getUint32(16) !== 1200 || view.getUint32(20) !== 627)
        throw new HttpError(400, 'The preview must be a 1200 × 627 PNG.');
    // Require real PNG framing, including image data and a terminator, before storage.
    let offset = 8, imageData = false, ended = false, first = true;
    while (offset + 12 <= data.length) {
        const size = view.getUint32(offset);
        if (size > data.length - offset - 12)
            throw new HttpError(400, 'Invalid PNG data.');
        const type = String.fromCharCode(...data.slice(offset + 4, offset + 8));
        if (first && (type !== 'IHDR' || size !== 13))
            throw new HttpError(400, 'Invalid PNG header.');
        first = false;
        if (type === 'IDAT' && size > 0)
            imageData = true;
        offset += size + 12;
        if (type === 'IEND') {
            if (size !== 0 || offset !== data.length)
                throw new HttpError(400, 'Invalid PNG terminator.');
            ended = true;
            break;
        }
    }
    if (!imageData || !ended)
        throw new HttpError(400, 'Incomplete PNG preview.');
    // Signed in: the account's own daily budget, outside the anonymous pool. Anonymous: a Turnstile check, then the
    // network's day and the ceiling across all anonymous publishing, so only verified, valid shares count.
    const who = await publisher(db, request);
    if (who.account)
        await rateLimit(db, `share-account:${who.account}`, CAPS.account, 86400);
    else {
        await challenge(request, body.token, 'share');
        await ipLimit(request, 'share-day', CAPS.day, 86400);
        await rateLimit(db, 'share-everyone', CAPS.everyone, 86400);
    }
    const totals = await db.prepare('SELECT shares, bytes FROM share_totals WHERE id = 1').first<{ shares: number; bytes: number }>(), cap = totalsCap(who.account ? 1.25 : 1);
    if (totals && (totals.shares >= cap.shares || totals.bytes >= cap.bytes))
        throw new HttpError(503, 'Public sharing is paused for now. You can still download your animation.');
    const id = randomToken().slice(0, 32), token = randomToken(), now = Date.now();
    const origin = setting('SITE_ORIGIN') || new URL(request.url).origin, c: Context = { id, origin, badge: who.badge, routes };
    // Drawn here, once, from one diagram render: the page and the embed. The README image waits for its first request.
    // The Worker bundles no art: the icons this diagram draws are loaded from static assets first.
    const [page, embed] = await withArt(artIdsOf(p.architecture), env.ASSETS, () => { const svg = presentationSvg(p, routes); return Promise.all([draw(p, 'page', c, svg), draw(p, 'embed', c, svg)]); });
    const bytes = data.length + JSON.stringify(routes).length + JSON.stringify(p).length + page.body.length + embed.body.length;
    try {
        await Promise.all([env.BUCKET.put(`shares/${id}.png`, data, { httpMetadata: { contentType: 'image/png' } }), keepSource(id, p, routes), store(id, 'page', origin, page), store(id, 'embed', origin, embed)]);
        await db.batch([
            db.prepare("INSERT INTO diagram_shares (id, project, owner_hash, created_at, title, account_id, badge, bytes) VALUES (?, '', ?, ?, ?, ?, ?, ?)").bind(id, await hash(token), now, p.architecture.title, who.account, who.badge ? 1 : 0, bytes),
            db.prepare('INSERT INTO share_totals (id, shares, bytes) VALUES (1, 1, ?) ON CONFLICT(id) DO UPDATE SET shares = shares + 1, bytes = bytes + excluded.bytes').bind(bytes),
        ]);
    }
    catch (e) {
        await removeFiles(id).catch(() => { });
        throw e;
    }
    return { id, token, url: `${origin}/s/${id}` };
}
/** What every share route checks first, without reading the project: is it still published, and how to draw it. */
export async function readShare(id: string) { if (!/^[a-f0-9]{32}$/.test(id))
    return null; return database().prepare("SELECT title, badge, project = '' AS fresh FROM diagram_shares WHERE id = ?").bind(id).first<{
    title: string;
    badge: number;
    fresh: number;
}>(); }
/** The public project and its edge routes: from R2 for shares published since 0009 (and older ones whose routes were
 *  backfilled), else the project column of an older share, which has no routes yet. */
export async function shareSource(id: string, fresh: boolean): Promise<{ project: Project; routes?: Record<string, string> } | null> {
    const stored = await env.BUCKET?.get(`shares/${id}/source.json`);
    if (stored) { const s = await stored.json<{ project: unknown; routes: unknown }>(), project = parseProject(JSON.stringify(s.project)); return { project, routes: routesFor(project, s.routes) ?? undefined }; }
    if (fresh) return null;
    const row = await database().prepare('SELECT project FROM diagram_shares WHERE id = ?').bind(id).first<{ project: string }>();
    return row ? { project: parseProject(row.project) } : null;
}
/** Headers for a stored share page: its inline script is allowed by hash, nothing is fetched, `frame` says who may frame it. */
export const shareHeaders = (script: string, frame: string) => ({ 'Content-Type': 'text/html; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': `default-src 'none'; script-src ${script || "'none'"}; style-src 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors ${frame}` });
/** A share's page, embed or README image, from R2 when it was drawn for this renderer and origin. Otherwise it is
 *  drawn now, from the stored routes, and kept. null: not published. */
export async function shareArtifact(id: string, kind: Artifact, origin: string): Promise<{ body: ReadableStream | string; script: string; cached: boolean; still: boolean } | null> {
    const [row, stored] = await Promise.all([readShare(id), /^[a-f0-9]{32}$/.test(id) ? env.BUCKET?.get(file(id, kind)) : null]);
    if (!row) { await stored?.body.cancel(); return null; }
    if (stored && stored.customMetadata?.origin === origin) return { body: stored.body, script: stored.customMetadata.script || '', cached: true, still: stored.customMetadata.still === '1' };
    await stored?.body.cancel();
    const source = await shareSource(id, !!row.fresh);
    if (!source) return null;
    // The Worker never runs the route search: even a 15-component diagram can take 400 ms of CPU (the audit's
    // 100-component share pinned the runtime for minutes). A share published before routes were stored gets a still
    // page until scripts/backfill-share-routes.ts stores its routes; that script also clears the stored still.
    const still = !source.routes;
    if (still && kind === 'readme') return { body: '', script: '', cached: false, still };
    const d = await withArt(artIdsOf(source.project.architecture), env.ASSETS, () => draw(source.project, kind, { id, origin, badge: !!row.badge, routes: source.routes }, undefined, still));
    await store(id, kind, origin, d, still).catch(() => console.warn('Share render could not be stored; it will be drawn again.'));
    // Taken down while this was drawn: what was just stored must not outlive the row.
    if (!await readShare(id)) { await removeFiles(id).catch(() => { }); return null; }
    return { body: d.body, script: d.script, cached: false, still };
}
const fileKeys = (id: string) => [`shares/${id}.png`, `shares/${id}/source.json`, ...Array.from({ length: RENDER_VERSION }, (_, v) => (Object.keys(FILES) as Artifact[]).map(k => file(id, k, v + 1))).flat()];
async function removeFiles(id: string) { await env.BUCKET?.delete(fileKeys(id)); }
/** Takes a share down: the row first (with its part of the totals), so every route 404s at once, then its files. */
export async function removeShare(id: string, ownerHash?: string) {
    if (!/^[a-f0-9]{32}$/.test(id)) return false;
    const db = database(), row = await (ownerHash ? db.prepare('DELETE FROM diagram_shares WHERE id = ? AND owner_hash = ? RETURNING bytes').bind(id, ownerHash) : db.prepare('DELETE FROM diagram_shares WHERE id = ? RETURNING bytes').bind(id)).first<{ bytes: number }>();
    // A wrong removal key leaves a live share, and its files, exactly as they were.
    if (!row && ownerHash && await readShare(id)) return false;
    if (row) await db.prepare('UPDATE share_totals SET shares = MAX(0, shares - 1), bytes = MAX(0, bytes - ?) WHERE id = 1').bind(row.bytes).run();
    try {
        await removeFiles(id);
    }
    catch {
        console.warn('Shared files cleanup failed after removal.');
    }
    return !!row;
}
/** Takes down a spam wave in one action: every share one account published, or every anonymous share published in a
 *  time window. Only shares published since 0009 say whether they were anonymous (their project lives in R2, so the row's
 *  is empty): an older one has no account recorded even when someone signed in made it, so a window never takes it and it
 *  comes down one at a time. At most `limit` per call (R2 deletes go 1000 keys at a time); `more` says there may be others. */
export async function removeShares(by: { account: string } | { from: number; to: number }, limit = 200) {
    const db = database(), account = 'account' in by;
    const gone = (await db.prepare(`DELETE FROM diagram_shares WHERE id IN (SELECT id FROM diagram_shares WHERE ${account ? 'account_id = ?' : "account_id IS NULL AND project = '' AND created_at >= ? AND created_at < ?"} LIMIT ?) RETURNING id, bytes`).bind(...(account ? [by.account] : [by.from, by.to]), limit).all<{ id: string; bytes: number }>()).results;
    if (gone.length) await db.prepare('UPDATE share_totals SET shares = MAX(0, shares - ?), bytes = MAX(0, bytes - ?) WHERE id = 1').bind(gone.length, gone.reduce((n, r) => n + r.bytes, 0)).run();
    const keys = gone.flatMap(r => fileKeys(r.id));
    try {
        for (let i = 0; i < keys.length; i += 1000)
            await env.BUCKET?.delete(keys.slice(i, i + 1000));
    }
    catch {
        console.warn('Shared files cleanup failed after removal.');
    }
    return { ids: gone.map(r => r.id), more: gone.length === limit };
}
export async function revokeShare(request: Request, id: string) { sameOrigin(request, setting('SITE_ORIGIN')); await ipLimit(request, 'share-delete', 30); const b = await bodyJson(request); if (typeof b?.token !== 'string' || !/^[a-f0-9]{64}$/.test(b.token) || !/^[a-f0-9]{32}$/.test(id))
    throw new HttpError(403, 'This device does not have the removal key.'); if (!await removeShare(id, await hash(b.token)) && await readShare(id))
    throw new HttpError(403, 'The removal key is invalid.'); }
/** Report reasons, a closed set; free text goes in `detail`, at most 500 characters. */
export const REPORT_REASONS = ['phishing', 'spam', 'impersonation', 'illegal', 'other'] as const;
/** Open reports kept per share: enough to put it at the top of the queue. Further reports while those are open are
 *  accepted and dropped, so a flood against one share can neither bury the others nor fill the table, and there is
 *  no ceiling across everyone for anybody to use up. */
export const OPEN_REPORTS = 10;
export async function reportShare(request: Request, id: string) {
    sameOrigin(request, setting('SITE_ORIGIN'));
    await ipLimit(request, 'share-report', 5, 3600);
    const b = await bodyJson(request, 4096);
    if (!b || typeof b !== 'object' || !REPORT_REASONS.includes(b.reason as (typeof REPORT_REASONS)[number]) || (b.detail !== undefined && typeof b.detail !== 'string'))
        throw new HttpError(400, 'Choose what is wrong with this diagram.');
    if (!await readShare(id))
        throw new HttpError(404, 'This shared diagram is no longer available.');
    // Control characters out, length capped: the admin list shows it as plain text.
    const detail = String(b.detail || '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, 500);
    await database().prepare("INSERT INTO share_reports (id, share_id, reason, detail, status, created_at) SELECT ?, ?, ?, ?, 'open', ? WHERE (SELECT COUNT(*) FROM share_reports WHERE share_id = ? AND status = 'open') < ?").bind(crypto.randomUUID(), id, b.reason, detail, Date.now(), id, OPEN_REPORTS).run();
}
