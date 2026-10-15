import { NextResponse } from 'next/server';
import { setting } from '@/lib/commerce/runtime';
/** The sound safety switch. /sfx/* reaches the Worker before the static files (assets.run_worker_first in
 *  vite.config.ts) and passes through here before public/ is served, so SOUND_SOURCE=synth withdraws the sprite:
 *  404, and the studio and video exports voice the synthesized set (lib/studio/story-synth.ts) instead. Unset or
 *  'licensed' serves the file as before. Nothing else runs through this proxy. */
export function proxy() {
    if (setting('SOUND_SOURCE') === 'synth')
        return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
    return NextResponse.next();
}
export const config = { matcher: ['/sfx/:path*'] };
