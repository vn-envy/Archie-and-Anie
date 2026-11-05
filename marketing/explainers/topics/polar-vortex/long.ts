/* The long cut: 16:9 for YouTube, 4:40-5:20 (about 5 minutes), the SLOWER cut (pace profile 'long'). Chapters: a ring
 * of wind (the hook, why it forms, where it is, the cold air it holds), waves from below (the waves, breaking against
 * the ring), a sudden warming (sinking and squeezed, the warming, the winds reversing), the split and after (the split,
 * the jet stream and the cold air below); then a recap that reopens the ring, the warming and the split. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'A ring of wind', beats: ['hook', 'night', 'high', 'cold'] },
    { title: 'Waves from below', beats: ['waves', 'break'] },
    { title: 'A sudden warming', beats: ['sink', 'warm', 'reverse'] },
    { title: 'The split', beats: ['split', 'spill', 'notalways'] },
    { title: 'Recap', beats: ['r-ring', 'r-warm', 'r-split'] },
  ],
};
export default long;
