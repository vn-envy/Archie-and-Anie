/** Which surface a visitor came from. A closed set, so the counter never stores free text. It lives on its own so
 *  that /api/events (lib/studio/referrals.ts) does not pull in the render code; presentation.ts re-exports it. */
export const REFS = ['shared-diagram', 'download', 'embed', 'remix'] as const;
export type Ref = (typeof REFS)[number];
