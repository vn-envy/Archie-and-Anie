import { revokeShare } from '@/lib/studio/shares';
import { json, failure } from '@/lib/security/http';
export async function DELETE(request: Request, { params }: {
    params: Promise<{
        id: string;
    }>;
}) { try {
    await revokeShare(request, (await params).id);
    return json({ removed: true });
}
catch (e) {
    return failure(e);
} }
