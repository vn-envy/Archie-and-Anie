/* The short cut: 9:16 for Shorts, Reels, TikTok, X and LinkedIn, 2:00-2:50 (2:00-2:20 fits X too). The same world and
 * beats with the short pace profile and no chapter cards: a tighter story (the hour that falls back, the atomic second,
 * UTC, the question and the round trip, the quartz and its drift, the count, the rulebook and the wall clock). Over X's 2:20 the X trim (cut x) drops
 * the xDrop beats. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true,
  chapters: [
    { title: 'Back an hour', beats: ['hook'] },
    { title: 'Counting waves', beats: ['atom'] },
    { title: 'One world time', beats: ['ensemble'] },
    { title: 'Asking the time', beats: ['ask', 'delay'] },
    { title: 'Between checks', beats: ['quartz', 'drift'] },
    { title: 'The hour', beats: ['utc', 'rule', 'wall'] },
  ],
  xDrop: ['ensemble'],
};
export default short;
