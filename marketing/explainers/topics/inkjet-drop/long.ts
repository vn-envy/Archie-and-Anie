/* The long cut: 16:9 for YouTube, 4:40-5:20 (about 5 minutes), the SLOWER cut (pace profile 'long'). Five chapters: the
 * frozen drop, the print head, boil and fire (the chamber, the pulse, the bubble, the pinch, the refill),
 * onto the paper (the flight, the dots), the piezo alternative; then a recap that reopens the head, the whole machine and
 * the paper. The kit times every beat from its words. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'A frozen drop', beats: ['hook'] },
    { title: 'The print head', beats: ['head'] },
    { title: 'Boil and fire', beats: ['chamber', 'heat', 'bubble', 'pinch', 'refill'] },
    { title: 'Onto the paper', beats: ['flight', 'dot'] },
    { title: 'Another way', beats: ['piezo'] },
    { title: 'Recap', beats: ['r-fire', 'r-refill', 'r-dot'] },
  ],
};
export default long;
