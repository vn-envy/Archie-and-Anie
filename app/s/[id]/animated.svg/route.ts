import { readShare } from '@/lib/studio/shares';
import { parseProject } from '@/lib/studio/project';
import { readmeSvg } from '@/lib/studio/readme-svg';
/** The shared diagram as a self-animating image for READMEs (GitHub fetches it through camo).
 *  SMIL/CSS only; the CSP forbids scripts and any fetch should the file be opened directly. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params, row = await readShare(id);
        if (!row) return new Response(null, { status: 404, headers: { 'Cache-Control': 'public, max-age=60' } });
        return new Response(readmeSvg(parseProject(row.project)), { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=300, s-maxage=3600', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'", 'Cross-Origin-Resource-Policy': 'cross-origin' } });
    }
    catch {
        return new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store' } });
    }
}
