import { shareArtifact } from '@/lib/studio/shares';
import { setting } from '@/lib/commerce/runtime';
/** The shared diagram as a self-animating image for READMEs (GitHub fetches it through camo).
 *  SMIL/CSS only; the CSP forbids scripts and any fetch should the file be opened directly. Drawn on its
 *  first request and served from R2 after that; an old share too large to draw sends its card image instead. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params, image = await shareArtifact(id, 'readme', setting('SITE_ORIGIN') || new URL(request.url).origin);
        if (!image) return new Response(null, { status: 404, headers: { 'Cache-Control': 'public, max-age=60' } });
        if (image.still) return new Response(null, { status: 302, headers: { Location: `/s/${id}/preview.png`, 'Cache-Control': 'public, max-age=300' } });
        return new Response(image.body, { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=300, s-maxage=3600', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'", 'Cross-Origin-Resource-Policy': 'cross-origin', 'X-Share-Render': image.cached ? 'stored' : 'drawn' } });
    }
    catch {
        return new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store' } });
    }
}
