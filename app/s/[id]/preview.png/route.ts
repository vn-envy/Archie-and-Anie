import { env } from 'cloudflare:workers';
import { readShare } from '@/lib/studio/shares';
export async function GET(_request: Request, { params }: {
    params: Promise<{
        id: string;
    }>;
}) { try {
    const { id } = await params;
    if (!await readShare(id))
        return new Response(null, { status: 404 });
    const image = await env.BUCKET?.get(`shares/${id}.png`);
    return image ? new Response(image.body, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public,max-age=60', 'X-Content-Type-Options': 'nosniff' } }) : new Response(null, { status: 404 });
}
catch {
    return new Response(null, { status: 503 });
} }
