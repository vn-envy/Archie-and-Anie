import { readShare } from '@/lib/studio/shares';
import { planOembed, oembedJson } from '@/lib/studio/oembed';
import type { Project } from '@/lib/studio/project';
import { setting } from '@/lib/commerce/runtime';
/** oEmbed discovery endpoint. Public and read-only like /s/{id} (which is not rate-limited
 *  either); responses are cacheable, and CORS is open because the data is the public page's. */
const headers = (cache: string) => ({ 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff', 'Access-Control-Allow-Origin': '*' });
export async function GET(request: Request) {
    const origin = setting('SITE_ORIGIN') || new URL(request.url).origin, plan = planOembed(new URL(request.url).searchParams, origin);
    if (plan.status !== 200) return Response.json({ error: plan.error }, { status: plan.status, headers: headers('public, max-age=300') });
    try {
        const row = await readShare(plan.id);
        if (!row) return Response.json({ error: 'This shared diagram is no longer available.' }, { status: 404, headers: headers('public, max-age=60') });
        const title = (JSON.parse(row.project) as Project).architecture?.title || '';
        return Response.json(oembedJson(plan, title, origin), { headers: headers('public, max-age=300') });
    }
    catch {
        return Response.json({ error: 'The service is temporarily unavailable.' }, { status: 503, headers: headers('no-store') });
    }
}
