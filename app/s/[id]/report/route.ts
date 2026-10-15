import { readShare } from '@/lib/studio/shares';
import { removedPage, reportPage } from '@/lib/studio/presentation';
import { setting } from '@/lib/commerce/runtime';
/** Where every shared page's Report link leads: a small form whose one script posts to /api/shares/{id}/report.
 *  Never framed, never cached, and it may only talk to this site. */
const headers = (script: string) => ({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': `default-src 'none'; script-src ${script}; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'` });
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const origin = setting('SITE_ORIGIN') || new URL(request.url).origin;
    try {
        const { id } = await params, row = await readShare(id);
        if (!row) return new Response(removedPage(origin, 'shared-diagram'), { status: 404, headers: headers("'none'") });
        const nonce = crypto.randomUUID().replaceAll('-', '');
        return new Response(reportPage(origin, id, row.title).replace('<script>', `<script nonce="${nonce}">`), { headers: headers(`'nonce-${nonce}'`) });
    }
    catch {
        return new Response('Reporting is temporarily unavailable. Please try again.', { status: 503, headers: { 'Cache-Control': 'no-store' } });
    }
}
