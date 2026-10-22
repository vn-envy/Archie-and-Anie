/* The short cut: 9:16 for Shorts, Reels, TikTok, X and LinkedIn, 2:00-2:50 (2:00-2:20 fits X too). The same world and
 * beats with the short pace profile and no chapter cards: a tighter story (the fountain, the inside, the charging and
 * its gauge, the gas engine, the burst, the drain, the reset). Over X's 2:20 the X trim (cut x) drops the xDrop beats. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true,
  chapters: [
    { title: 'Fire, then stop', beats: ['site'] },
    { title: 'Inside', beats: ['inside'] },
    { title: 'Charging up', beats: ['recharge', 'tilt'] },
    { title: 'The gas engine', beats: ['fizz', 'foam'] },
    { title: 'The fountain', beats: ['fountain', 'drain'] },
    { title: 'The reset', beats: ['reset'] },
  ],
  xDrop: ['tilt'],
};
export default short;
