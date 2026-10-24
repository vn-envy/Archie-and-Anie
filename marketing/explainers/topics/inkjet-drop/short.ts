/* The short cut: 9:16 for Shorts, Reels, TikTok, X and LinkedIn, 2:00-2:50 (2:00-2:20 fits X too). The same world and
 * beats with the short pace profile and no chapter cards: a tighter story (the frozen drop, the head, the chamber, the
 * pulse, the bubble, the pinch, the refill, the dots, the piezo alternative). Over X's 2:20 the X trim (cut x) drops the
 * xDrop beats. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true,
  chapters: [
    { title: 'A frozen drop', beats: ['hook'] },
    { title: 'The print head', beats: ['head'] },
    { title: 'Boil and fire', beats: ['chamber', 'heat', 'bubble', 'pinch', 'refill'] },
    { title: 'Onto the paper', beats: ['dot'] },
    { title: 'Another way', beats: ['piezo'] },
  ],
  xDrop: ['head'],
};
export default short;
