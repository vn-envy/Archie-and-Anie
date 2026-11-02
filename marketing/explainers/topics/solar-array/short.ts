/* The short cut: 9:16 for Shorts, Reels, TikTok, X and LinkedIn, 2:00-2:50 (2:00-2:20 fits X too). The same world and
 * beats with the short pace profile and no chapter cards: the hook and the power, mounted in front, rolled up on the
 * drum, the boom and its stored energy, the release, and no motor. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true,
  chapters: [
    { title: 'New wings', beats: ['hook', 'power'] },
    { title: 'Why new ones', beats: ['front'] },
    { title: 'Rolled up', beats: ['stowed', 'boom', 'energy'] },
    { title: 'Unrolling itself', beats: ['release', 'nomotor', 'tension'] },
  ],
};
export default short;
