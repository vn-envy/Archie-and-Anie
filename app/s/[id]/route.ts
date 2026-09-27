import { readShare } from '@/lib/studio/shares';
import { renderPresentation } from '@/lib/studio/presentation';
import type { Project } from '@/lib/studio/project';
import { setting } from '@/lib/commerce/runtime';
export async function GET(request: Request, { params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    try {
        const { id } = await params, row = await readShare(id);
        if (!row)
            return new Response('This shared diagram is no longer available.', { status: 404 });
        const url = `${setting('SITE_ORIGIN') || new URL(request.url).origin}/s/${id}`, nonce = crypto.randomUUID().replaceAll('-', '');
        const html = renderPresentation(JSON.parse(row.project) as Project, { url, preview: url + '/preview.png', origin: setting('SITE_ORIGIN') || new URL(request.url).origin, ref: 'shared-diagram', remixId: id }).replace('<script>', `<script nonce="${nonce}">`);
        return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'self'` } });
    }
    catch {
        return new Response('This presentation is temporarily unavailable.', { status: 503, headers: { 'Cache-Control': 'no-store' } });
    }
}
