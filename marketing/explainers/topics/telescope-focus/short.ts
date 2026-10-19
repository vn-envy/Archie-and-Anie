/* The short cut: 9:16 for Shorts, Reels, TikTok, X and LinkedIn, 2-3 minutes (2:00-2:50). The same world and beats as
 * the long cut with their tighter captions (def.short), the short pace profile and no chapter cards. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true,
  chapters: [
    { title: 'A light bucket', beats: ['site'] },
    { title: 'Two mirrors', beats: ['primary', 'secondary', 'fold'] },
    { title: 'Focus', beats: ['focus', 'stowed'] },
    { title: 'The final nudge', beats: ['nudge', 'scale'] },
    { title: 'How sharp', beats: ['goal', 'result'] },
  ],
  holdId: 'hold-short',
  xDrop: ['goal'],
};
export default short;
