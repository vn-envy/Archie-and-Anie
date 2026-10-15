import { readShare, shareSource } from '@/lib/studio/shares';
/** The published copy behind a shared page, for "Remix this diagram". It is the same public
 *  snapshot the page already renders (source and evidence were stripped at publication). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params, row = await readShare(id), source = row && await shareSource(id, !!row.fresh);
        if (!source) return Response.json({ error: 'This shared diagram is no longer available.' }, { status: 404, headers: { 'Cache-Control': 'no-store' } });
        return Response.json(source.project, { headers: { 'Cache-Control': 'public, max-age=60', 'X-Content-Type-Options': 'nosniff' } });
    }
    catch {
        return Response.json({ error: 'This diagram is temporarily unavailable.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
    }
}
