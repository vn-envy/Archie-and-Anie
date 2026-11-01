/* The short cut: 9:16 for Shorts, Reels, TikTok, X and LinkedIn, 2:00-2:50 (2:00-2:20 fits X too). The same world and
 * beats with the short pace profile and no chapter cards: the hook, the tilt and the orbit, the circle of latitude, June
 * and December, the slant, and the south. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true,
  chapters: [
    { title: 'Clocks fall back', beats: ['hook'] },
    { title: 'A tilted Earth', beats: ['tilt', 'orbit'] },
    { title: 'Day and night', beats: ['circle'] },
    { title: 'Leaning away', beats: ['june', 'december'] },
    { title: 'Why winter is cold', beats: ['slant', 'south'] },
  ],
};
export default short;
