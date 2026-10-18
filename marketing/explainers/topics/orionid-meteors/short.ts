/* The short cut: 9:16 for Shorts, Reels, TikTok, X and LinkedIn, 2-3 minutes (2:00-2:50). The same world and beats as
 * the long cut with their tighter captions (def.short), the short pace profile and no chapter cards. Over X's 2:20
 * the X trim drops the xDrop beats. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true,
  chapters: [
    { title: 'A shooting star', beats: ['site'] },
    { title: 'Comet dust', beats: ['comet', 'cross'] },
    { title: 'Into the air', beats: ['entry', 'ram'] },
    { title: 'The glow', beats: ['glow', 'height'] },
    { title: 'The radiant', beats: ['radiant', 'orion'] },
  ],
  holdId: 'hold-short',
  xDrop: ['height'],
};
export default short;
