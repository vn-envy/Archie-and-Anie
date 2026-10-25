/* The long cut: 16:9 for YouTube, 4:40-5:20 (about 5 minutes), the SLOWER cut (pace profile 'long'). Six chapters: a
 * screen that folds, why glass cracks (thick against thin), ultra-thin glass (its thickness, its toughening), the layers
 * (the stack, the neutral plane), the hinge (the teardrop loop, the gears), the crease; then a recap that reopens the glass, the stack and the hinge. The kit times every
 * beat from its words. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'A screen that folds', beats: ['hook', 'sheet'] },
    { title: 'Why glass cracks', beats: ['thick', 'thin'] },
    { title: 'Ultra-thin glass', beats: ['utg', 'tough'] },
    { title: 'The layers', beats: ['stack', 'neutral'] },
    { title: 'The hinge', beats: ['teardrop', 'gears'] },
    { title: 'The crease', beats: ['crease'] },
    { title: 'Recap', beats: ['r-glass', 'r-plane', 'r-hinge'] },
  ],
};
export default long;
