import { shareArtifact, shareHeaders } from '@/lib/studio/shares';
import { removedPage } from '@/lib/studio/presentation';
import { setting } from '@/lib/commerce/runtime';
/** Framable player for embeds (oEmbed, Notion, Medium, Ghost, WordPress). Everything stays as
 *  locked down as /s/{id} except who may frame it: any site, since embedding is the point. The
 *  page holds only the public snapshot, and its links open in a new tab, never inside the host.
 *  Like /s/{id} it is drawn once and served from R2. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const origin = setting('SITE_ORIGIN') || new URL(request.url).origin;
    try {
        const { id } = await params, embed = await shareArtifact(id, 'embed', origin);
        if (!embed)
            return new Response(removedPage(origin, 'embed'), { status: 404, headers: { ...shareHeaders('', '*'), 'Cache-Control': 'public, max-age=60' } });
        return new Response(embed.body, { headers: { ...shareHeaders(embed.script, '*'), 'Cache-Control': 'public, max-age=60', 'X-Share-Render': embed.cached ? 'stored' : 'drawn' } });
    }
    catch {
        return new Response('This presentation is temporarily unavailable.', { status: 503, headers: { 'Cache-Control': 'no-store' } });
    }
}
