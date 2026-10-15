import { shareArtifact, shareHeaders } from '@/lib/studio/shares';
import { removedPage } from '@/lib/studio/presentation';
import { setting } from '@/lib/commerce/runtime';
/** The hosted presentation. Drawn once (at publication, or on the first view of an older share) and served from R2,
 *  so a view costs a lookup, not a render. The page's one inline script is allowed by its hash, which is stored
 *  with it. A minute of browser caching keeps a takedown quick. */
export async function GET(request: Request, { params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    const origin = setting('SITE_ORIGIN') || new URL(request.url).origin;
    try {
        const { id } = await params, page = await shareArtifact(id, 'page', origin);
        if (!page)
            return new Response(removedPage(origin, 'shared-diagram'), { status: 404, headers: { ...shareHeaders('', "'self'"), 'Cache-Control': 'public, max-age=60' } });
        return new Response(page.body, { headers: { ...shareHeaders(page.script, "'self'"), 'Cache-Control': 'public, max-age=60', 'X-Share-Render': page.cached ? 'stored' : 'drawn' } });
    }
    catch {
        return new Response('This presentation is temporarily unavailable.', { status: 503, headers: { 'Cache-Control': 'no-store' } });
    }
}
