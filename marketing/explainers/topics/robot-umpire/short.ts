/* The short cut: 9:16 for Shorts, Reels, TikTok, X and LinkedIn, 2:00-2:50 (2:00-2:20 fits X too). The same world and
 * beats with the short pace profile and no chapter cards: the pitch, the cameras, triangulation, the tracked path, the
 * zone and its slice, the call, the challenge. Over X's 2:20 the X trim drops the slice. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true,
  chapters: [
    { title: 'A robot umpire', beats: ['hook'] },
    { title: 'Many cameras', beats: ['cams'] },
    { title: 'Where the ball is', beats: ['triangulate', 'track'] },
    { title: 'The strike zone', beats: ['zone', 'slice', 'call'] },
    { title: 'The challenge', beats: ['challenge'] },
  ],
  xDrop: ['slice'],
};
export default short;
