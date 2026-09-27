import { escapeHtml } from './presentation';
/** oEmbed 1.0 for shared presentations, kept free of I/O so node can test every branch. The
 *  route looks up the title only after this has accepted the URL. */
export const EMBED = { width: 800, max: 1200, ratio: 627 / 1200 } as const;
export type OembedPlan = { status: 200; id: string; width: number; height: number; thumbnail: boolean } | { status: 400 | 404 | 501; error: string };
const size = (v: string | null) => { const n = v === null || v === '' ? NaN : Number(v); return Number.isFinite(n) && n > 0 ? Math.floor(n) : undefined; };
/** Accepts only this site's /s/{id} or /e/{id} (any query or fragment), sized to fit the
 *  consumer's box at the preview card's aspect ratio. */
export function planOembed(query: URLSearchParams, origin: string): OembedPlan {
    const format = query.get('format') || 'json';
    if (format !== 'json') return { status: 501, error: 'Only format=json is supported.' };
    const raw = query.get('url');
    if (!raw) return { status: 400, error: 'Missing url.' };
    let url: URL;
    try { url = new URL(raw); } catch { return { status: 404, error: 'Not an Archie & Anie presentation.' }; }
    const id = url.pathname.match(/^\/[se]\/([a-f0-9]{32})\/?$/)?.[1];
    if (url.origin !== new URL(origin).origin || url.username || url.password || !id) return { status: 404, error: 'Not an Archie & Anie presentation.' };
    const maxW = size(query.get('maxwidth')), maxH = size(query.get('maxheight'));
    // The spec says the resource must not exceed either bound, so the box shrinks to fit both.
    let width = Math.min(maxW ?? EMBED.width, EMBED.max), height = Math.round(width * EMBED.ratio);
    if (maxH !== undefined && height > maxH) { height = maxH; width = Math.min(width, Math.floor(height / EMBED.ratio)); }
    // The spec requires a thumbnail to respect maxwidth/maxheight too; the card has one fixed size.
    return { status: 200, id, width, height, thumbnail: (maxW === undefined || maxW >= 1200) && (maxH === undefined || maxH >= 627) };
}
export function oembedJson(plan: Extract<OembedPlan, { status: 200 }>, title: string, origin: string) {
    const base = origin.replace(/\/+$/, ''), page = `${base}/e/${plan.id}`, name = title.trim().slice(0, 120) || 'Architecture diagram';
    const body: Record<string, string | number> = {
        version: '1.0', type: 'rich', title: name, provider_name: 'Archie & Anie', provider_url: `${base}/`, cache_age: 3600,
        width: plan.width, height: plan.height,
        html: `<iframe src="${escapeHtml(page)}" width="${plan.width}" height="${plan.height}" title="${escapeHtml(name)} · Archie &amp; Anie" style="border:0;border-radius:12px;max-width:100%" loading="lazy" allow="fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>`,
    };
    if (plan.thumbnail) Object.assign(body, { thumbnail_url: `${base}/s/${plan.id}/preview.png`, thumbnail_width: 1200, thumbnail_height: 627 });
    return body;
}
