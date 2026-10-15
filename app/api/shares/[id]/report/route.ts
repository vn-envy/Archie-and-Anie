import { reportShare } from '@/lib/studio/shares';
import { json, failure } from '@/lib/security/http';
/** Anyone may report a public share; reports are rate-limited per network and wait in /admin for review. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) { try {
    await reportShare(request, (await params).id);
    return json({ reported: true }, 201);
}
catch (e) {
    return failure(e);
} }
