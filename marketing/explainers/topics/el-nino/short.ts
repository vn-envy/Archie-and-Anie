/* The short cut: 9:16 for Shorts, Reels, TikTok, X and LinkedIn, 2:00-2:50 (2:00-2:20 fits X too). The same world and
 * beats as the long cut with their tighter captions (def.short), the short pace profile and no chapter cards: a
 * tighter story (the trades, the pool, the thermocline, the trigger, the wave, the arrival, the feedback, the
 * measuring, the reset). Over X's 2:20 the X trim (cut x) drops the xDrop beats. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true,
  chapters: [
    { title: 'The widest ocean', beats: ['site'] },
    { title: 'The warm pool', beats: ['pile', { id: 'thermocline', items: ['thermo', 'de', 'upw'] }] },
    { title: 'The slip', beats: ['slacken', 'wave', 'arrive'] },
    { title: 'It feeds itself', beats: ['feedback'] },
    { title: 'Reading it', beats: ['measure'] },
    { title: 'The reset', beats: ['reset'] },
  ],
  xDrop: ['measure'],
};
export default short;
