/* The long cut: 16:9 for YouTube, 4:40-5:20 (about 5 minutes), the SLOWER cut (pace profile 'long'). Chapters: a lock
 * nobody could open (the hook, its parts), inside the rings (the notch and the tooth, a wrong ring, the code, open),
 * seeing inside (shut for centuries, the CT scanner, the slices, reading the code); then a recap. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'A lock from the sea', beats: ['hook', 'parts'] },
    { title: 'Inside the rings', beats: ['notch', 'locked', 'code', 'open'] },
    { title: 'Seeing inside', beats: ['stuck', 'ct', 'slices', 'read'] },
    { title: 'Recap', beats: ['r-rings', 'r-open', 'r-scan'] },
  ],
};
export default long;
