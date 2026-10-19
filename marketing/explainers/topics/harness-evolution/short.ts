/* The short cut: 9:16 for Shorts, Reels, TikTok, X and LinkedIn, 2-3 minutes (2:00-2:50). The same world and beats as
 * the long cut with their tighter captions (def.short), the short pace profile and no chapter cards. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true,
  chapters: [
    { title: 'A sealed engine', beats: ['site'] },
    { title: 'The loop', beats: ['loop'] },
    { title: 'The harness', beats: ['harness', 'matters'] },
    { title: 'Harness²', beats: ['propose', 'probe', 'compose'] },
    { title: 'Lessons', beats: ['library', 'limits'] },
  ],
  holdId: 'hold-short',
  xDrop: ['matters'],
};
export default short;
