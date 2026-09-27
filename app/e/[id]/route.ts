import { readShare } from '@/lib/studio/shares';
import { renderPresentation, escapeHtml } from '@/lib/studio/presentation';
import type { Project } from '@/lib/studio/project';
import { setting } from '@/lib/commerce/runtime';
/** Framable player for embeds (oEmbed, Notion, Medium, Ghost, WordPress). Everything stays as
 *  locked down as /s/{id} except who may frame it: any site, since embedding is the point. The
 *  page holds only the public snapshot, and its links open in a new tab, never inside the host. */
const headers = (csp: string) => ({ 'Content-Type': 'text/html; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': `default-src 'none'; ${csp}base-uri 'none'; form-action 'none'; frame-ancestors *` });
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const origin = setting('SITE_ORIGIN') || new URL(request.url).origin;
    try {
        const { id } = await params, row = await readShare(id);
        if (!row) {
            const home = escapeHtml(`${origin}/?ref=embed#studio`);
            return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Diagram removed · Archie &amp; Anie</title><style>body{margin:0;min-height:100dvh;display:grid;place-content:center;gap:8px;text-align:center;font:14px/1.5 system-ui,sans-serif;background:#f8f9fc;color:#1d2129}a{color:#8060c9}@media(prefers-color-scheme:dark){body{background:#171923;color:#f3f5f8}a{color:#b49aef}}</style></head><body><p>This diagram is no longer available.</p><a href="${home}" target="_blank" rel="noopener">Make your own with Archie &amp; Anie ↗</a></body></html>`, { status: 404, headers: { ...headers("style-src 'unsafe-inline'; "), 'Cache-Control': 'public, max-age=60' } });
        }
        const url = `${origin}/s/${id}`, nonce = crypto.randomUUID().replaceAll('-', '');
        const html = renderPresentation(JSON.parse(row.project) as Project, { url, origin, ref: 'embed', embed: true }).replace('<script>', `<script nonce="${nonce}">`);
        return new Response(html, { headers: { ...headers(`script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src 'self' data:; `), 'Cache-Control': 'no-store' } });
    }
    catch {
        return new Response('This presentation is temporarily unavailable.', { status: 503, headers: { 'Cache-Control': 'no-store' } });
    }
}
