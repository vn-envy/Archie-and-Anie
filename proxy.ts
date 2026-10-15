import { NextResponse } from 'next/server';
import { setting } from '@/lib/commerce/runtime';
/** The sound safety switch. /sfx/* reaches the Worker before the static files (assets.run_worker_first in
 *  vite.config.ts) and passes through here before public/ is served. The sprite is served only with
 *  SOUND_SOURCE=licensed, set once Envato has confirmed in writing that its clips may sit inside customers' videos
 *  (LIC-1, LIC-2). Unset, 'synth' or anything else answers 404, and the studio and video exports voice the
 *  synthesized set (lib/studio/story-synth.ts) instead. Nothing else runs through this proxy. */
export function proxy() {
    if (setting('SOUND_SOURCE') !== 'licensed')
        return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
    return NextResponse.next();
}
export const config = { matcher: ['/sfx/:path*'] };
