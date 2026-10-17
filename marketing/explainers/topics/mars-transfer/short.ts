/* The short cut: 9:16 for Shorts, Reels, TikTok, X and LinkedIn, 2-3 minutes (2:00-2:50). The same world and beats as
 * the long cut with their tighter captions (def.short), the short pace profile and no chapter cards: the hook (aim
 * where Mars will be), the moving start, the oval and the burn, the timing, the trip. Over X's 2:20 the X trim drops
 * the xDrop beats. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true,
  chapters: [
    { title: 'Aim ahead', beats: ['site'] },
    { title: 'Already moving', beats: ['orbit'] },
    { title: 'The oval', beats: ['oval'] },
    { title: 'Timing', beats: ['lead', 'window'] },
    { title: 'The trip', beats: ['burn', 'coast', 'arrive', 'capture'] },
  ],
  holdId: 'hold-short',
  xDrop: ['window'],
};
export default short;
