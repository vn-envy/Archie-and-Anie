import { publishShare } from '@/lib/studio/shares';
import { json, failure } from '@/lib/security/http';
export async function POST(request: Request) { try {
    return json(await publishShare(request), 201);
}
catch (e) {
    return failure(e);
} }
