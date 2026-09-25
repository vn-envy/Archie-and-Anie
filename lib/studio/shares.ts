import { env } from 'cloudflare:workers';
import { database, setting, ipLimit } from '../commerce/runtime';
import { HttpError, bodyJson, sameOrigin, randomToken, hash } from '../security/http';
import { parseProject, type Project } from './project';
import { publicProject } from './presentation';
export async function publishShare(request: Request) {
    sameOrigin(request, setting('SITE_ORIGIN'));
    await ipLimit(request, 'share', 8, 3600);
    if (!env.BUCKET)
        throw new HttpError(503, 'Sharing is not connected yet. You can still download your animation.');
    const body = await bodyJson(request, 1400000);
    if (!body || typeof body !== 'object' || Array.isArray(body) || body.publish !== true || typeof body.project !== 'object' || typeof body.preview !== 'string')
        throw new HttpError(400, 'Confirm publication of this diagram.');
    let p: Project;
    try {
        p = publicProject(parseProject(JSON.stringify(body.project)));
    }
    catch {
        throw new HttpError(400, 'This diagram is not a valid studio project.');
    }
    if (!p.architecture.nodes.length)
        throw new HttpError(400, 'Add a component before sharing.');
    if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(body.preview) || body.preview.length > 900000)
        throw new HttpError(400, 'Use a PNG preview under 675 KB.');
    let data: Uint8Array;
    try {
        data = Uint8Array.from(atob(body.preview.split(',')[1]), c => c.charCodeAt(0));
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
    const id = randomToken().slice(0, 32), token = randomToken(), now = Date.now();
    await env.BUCKET.put(`shares/${id}.png`, data, { httpMetadata: { contentType: 'image/png' } });
    try {
        await database().prepare('INSERT INTO diagram_shares (id, project, owner_hash, created_at) VALUES (?, ?, ?, ?)').bind(id, JSON.stringify(p), await hash(token), now).run();
    }
    catch (e) {
        await env.BUCKET.delete(`shares/${id}.png`);
        throw e;
    }
    const origin = setting('SITE_ORIGIN') || new URL(request.url).origin;
    return { id, token, url: `${origin}/s/${id}` };
}
export async function readShare(id: string) { if (!/^[a-f0-9]{32}$/.test(id))
    return null; return database().prepare('SELECT project FROM diagram_shares WHERE id = ?').bind(id).first<{
    project: string;
}>(); }
export async function revokeShare(request: Request, id: string) { sameOrigin(request, setting('SITE_ORIGIN')); await ipLimit(request, 'share-delete', 30); const b = await bodyJson(request); if (typeof b.token !== 'string' || !/^[a-f0-9]{64}$/.test(b.token) || !/^[a-f0-9]{32}$/.test(id))
    throw new HttpError(403, 'This device does not have the removal key.'); const row = await database().prepare('DELETE FROM diagram_shares WHERE id = ? AND owner_hash = ? RETURNING id').bind(id, await hash(b.token)).first(); if (!row && await readShare(id))
    throw new HttpError(403, 'The removal key is invalid.'); try {
    await env.BUCKET?.delete(`shares/${id}.png`);
}
catch {
    console.warn('Shared preview cleanup failed after revocation.');
} }
