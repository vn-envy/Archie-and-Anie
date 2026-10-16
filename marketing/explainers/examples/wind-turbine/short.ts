/* The short cut: 9:16 for Shorts, Reels, TikTok, X and LinkedIn, 2-3 minutes (this one aims at 2:00-2:20 so the same
 * file also fits X without Premium). The same world and the same beats as the long cut, with their tighter captions
 * (def.short), shorter camera moves and no chapter cards: a tighter story, not a sped-up copy. The hook is the
 * headline, on screen from 0.25 s over the turning rotor. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true, target: [120, 170],
  chapters: [
    { title: 'Wind in', beats: ['site', 'air'] },
    { title: 'Lift', beats: ['lift'] },
    { title: 'Speed up', beats: ['shaft', 'gearbox'] },
    { title: 'Electricity', beats: ['gen', 'trafo'] },
    { title: 'To the grid', beats: ['tower', 'pitch'] },
  ],
  xDrop: ['shaft'],
};
export default short;
