/* The short cut: 9:16 for Shorts, Reels, TikTok, X and LinkedIn, 2:00-2:50 (2:00-2:20 fits X too). The same world and
 * beats with the short pace profile and no chapter cards: a tighter story (the folding phone, thick and thin glass, ultra-thin
 * glass and its toughening, the stack and its neutral plane, the teardrop loop, the crease). Over X's 2:20 the X trim drops the stack. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true,
  chapters: [
    { title: 'A screen that folds', beats: ['hook'] },
    { title: 'Why glass cracks', beats: ['thick', 'thin'] },
    { title: 'Ultra-thin glass', beats: ['utg', 'tough'] },
    { title: 'The layers', beats: ['stack', 'neutral'] },
    { title: 'The hinge', beats: ['teardrop'] },
    { title: 'The crease', beats: ['crease'] },
  ],
  xDrop: ['stack'],
};
export default short;
